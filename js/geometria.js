// Mundo Hobbit - cálculo del mapa: proyección, países, puntos para países pequeños
// y cuadros punteados para las islas. No toca la página: solo devuelve datos.
(function (raiz) {
  'use strict';

  var ANCHO = 1000;

  function bordeExtension(ext) {
    var x0 = ext[0][0], y0 = ext[0][1], x1 = ext[1][0], y1 = ext[1][1];
    var pts = [], pasos = 40, i;
    for (i = 0; i <= pasos; i++) {
      var x = x0 + (x1 - x0) * i / pasos, y = y0 + (y1 - y0) * i / pasos;
      pts.push([x, y0], [x, y1], [x0, y], [x1, y]);
    }
    return { type: 'MultiPoint', coordinates: pts };
  }

  function poligonos(geom) {
    if (!geom) return [];
    if (geom.type === 'Polygon') return [{ type: 'Polygon', coordinates: geom.coordinates }];
    if (geom.type === 'MultiPolygon') return geom.coordinates.map(function (c) { return { type: 'Polygon', coordinates: c }; });
    return [];
  }

  // Recorta un polígono convexo a un rectángulo (Sutherland-Hodgman)
  function recortarARect(pol, r) {
    var lados = [
      function (p) { return p[0] >= r[0]; }, function (p) { return p[0] <= r[2]; },
      function (p) { return p[1] >= r[1]; }, function (p) { return p[1] <= r[3]; }
    ];
    var cortes = [
      function (a, b) { var t = (r[0] - a[0]) / (b[0] - a[0]); return [r[0], a[1] + t * (b[1] - a[1])]; },
      function (a, b) { var t = (r[2] - a[0]) / (b[0] - a[0]); return [r[2], a[1] + t * (b[1] - a[1])]; },
      function (a, b) { var t = (r[1] - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), r[1]]; },
      function (a, b) { var t = (r[3] - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), r[3]]; }
    ];
    var salida = pol.slice();
    for (var l = 0; l < 4 && salida.length; l++) {
      var entrada = salida; salida = [];
      for (var i = 0; i < entrada.length; i++) {
        var a = entrada[i], b = entrada[(i + 1) % entrada.length];
        var ain = lados[l](a), bin = lados[l](b);
        if (ain) salida.push(a);
        if (ain !== bin) salida.push(cortes[l](a, b));
      }
    }
    return salida;
  }

  function aTrazo(pol) {
    return 'M' + pol.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L') + 'Z';
  }

  // Calcula una zona del mapa (el mapa principal o un recuadro)
  // opciones: proyeccion (ya ajustada), rect [x0,y0,x1,y1], esJugable(id), conCajas, umbralCaja,
  //           umbralPunto, sinPunto (Set de ids), siempre (Set de ids)
  function calcularZona(d3, paises, o) {
    var ruta = d3.geoPath(o.proyeccion);
    var rect = o.rect;
    var zona = { paths: [], cajas: [], puntos: [] };
    var grupos = []; // grupos de islas que llevan caja
    var paisesConCaja = []; // por país: índices de sus grupos

    paises.forEach(function (f) {
      var d = ruta(f);
      if (!d) return;
      var b = ruta.bounds(f);
      if (!(b[1][0] >= rect[0] && b[0][0] <= rect[2] && b[1][1] >= rect[1] && b[0][1] <= rect[3])) return;
      var jugable = o.esJugable(f);
      zona.paths.push({ id: f.id, d: d, jugable: jugable });
      if (!jugable) return;

      // partes visibles del país
      var partes = poligonos(f.geometry).map(function (pg) {
        var dd = ruta(pg);
        if (!dd) return null;
        var bb = ruta.bounds(pg);
        if (!isFinite(bb[0][0])) return null;
        return { b: bb, area: ruta.area(pg), c: ruta.centroid(pg) };
      }).filter(Boolean);
      if (!partes.length) return;

      var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, area = 0;
      partes.forEach(function (p) {
        x0 = Math.min(x0, p.b[0][0]); y0 = Math.min(y0, p.b[0][1]);
        x1 = Math.max(x1, p.b[1][0]); y1 = Math.max(y1, p.b[1][1]);
        area += p.area;
      });
      var tam = Math.max(x1 - x0, y1 - y0);
      var mayor = partes.reduce(function (m, p) { return p.area > m.area ? p : m; }, partes[0]);
      // un grupo de islas puede ocupar mucho mar y aun así ser diminuto: cuenta su isla más grande
      var tamMayor = Math.max(mayor.b[1][0] - mayor.b[0][0], mayor.b[1][1] - mayor.b[0][1]);
      var centro = (mayor.area > 0.5 && isFinite(mayor.c[0])) ? mayor.c
        : [(mayor.b[0][0] + mayor.b[1][0]) / 2, (mayor.b[0][1] + mayor.b[1][1]) / 2];

      var p = f.properties;
      var lleva_caja = !o.sinPunto.has(f.id) && o.conCajas && (p.s === 'car' || p.s === 'pac') && area < o.umbralCaja;
      var lleva_punto = !o.sinPunto.has(f.id) && (lleva_caja || tam < o.umbralPunto || tamMayor < o.umbralPunto * 0.65 || o.siempre.has(f.id));

      if (lleva_caja) {
        // agrupar las islas cercanas del mismo país; cada grupo lleva su punto y su cuadro
        var hueco = o.hueco || 30;
        var grupo = partes.map(function (q) { return { r: [q.b[0][0], q.b[0][1], q.b[1][0], q.b[1][1]], partes: [q] }; });
        var cambio = true;
        while (cambio) {
          cambio = false;
          for (var i = 0; i < grupo.length && !cambio; i++) {
            for (var j = i + 1; j < grupo.length && !cambio; j++) {
              var A = grupo[i].r, B = grupo[j].r;
              if (A[0] - hueco <= B[2] && B[0] - hueco <= A[2] && A[1] - hueco <= B[3] && B[1] - hueco <= A[3]) {
                grupo[i] = { r: [Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[2], B[2]), Math.max(A[3], B[3])], partes: grupo[i].partes.concat(grupo[j].partes) };
                grupo.splice(j, 1);
                cambio = true;
              }
            }
          }
        }
        // Un país = un punto (en su grupo de islas más grande) y una sola figura que encierra todos sus grupos
        var principalG = null, areaMax = -1, indices = [];
        grupo.forEach(function (g) {
          var c = g.r, margen = 9, minimo = 15;
          var cx = (c[0] + c[2]) / 2, cy = (c[1] + c[3]) / 2;
          var mx = Math.max((c[2] - c[0]) / 2 + margen, minimo), my = Math.max((c[3] - c[1]) / 2 + margen, minimo);
          indices.push(grupos.length);
          grupos.push({ id: f.id, centro: [cx, cy], rect: [cx - mx, cy - my, cx + mx, cy + my] });
          var a = g.partes.reduce(function (s, p) { return s + p.area; }, 0);
          if (a > areaMax) { areaMax = a; principalG = g; }
        });
        var m = principalG.partes.reduce(function (a, p) { return p.area > a.area ? p : a; }, principalG.partes[0]);
        var pc = (m.area > 0.5 && isFinite(m.c[0])) ? m.c : [(m.b[0][0] + m.b[1][0]) / 2, (m.b[0][1] + m.b[1][1]) / 2];
        zona.puntos.push({ id: f.id, x: pc[0], y: pc[1] });
        paisesConCaja.push({ id: f.id, grupos: indices });
      } else if (lleva_punto) {
        zona.puntos.push({ id: f.id, x: centro[0], y: centro[1] });
      }
    });

    // Repartir el espacio entre cajas vecinas para que no se encimen
    if (grupos.length) {
      var sitios = grupos.map(function (g, i) { return [g.centro[0] + (i % 7) * 0.001, g.centro[1] + (i % 5) * 0.001]; });
      var celdas = null;
      if (grupos.length > 1) {
        var voronoi = d3.Delaunay.from(sitios).voronoi([rect[0] - 500, rect[1] - 500, rect[2] + 500, rect[3] + 500]);
        celdas = grupos.map(function (g, i) { return voronoi.cellPolygon(i); });
      }
      var piezas = grupos.map(function (g, i) {
        var r = [Math.max(g.rect[0], rect[0] + 2), Math.max(g.rect[1], rect[1] + 2), Math.min(g.rect[2], rect[2] - 2), Math.min(g.rect[3], rect[3] - 2)];
        var pol = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
        if (celdas && celdas[i]) pol = recortarARect(celdas[i].slice(0, -1), r);
        return pol;
      });
      var cajas = [];
      paisesConCaja.forEach(function (pc) {
        var pol;
        if (pc.grupos.length === 1) pol = piezas[pc.grupos[0]];
        else {
          // varios grupos de islas: una figura que los encierra a todos
          var pts = [];
          pc.grupos.forEach(function (i) { pts = pts.concat(piezas[i]); });
          pol = d3.polygonHull(pts) || [];
        }
        if (pol.length >= 3) cajas.push({ id: pc.id, d: aTrazo(pol), area: Math.abs(d3.polygonArea(pol)) });
      });
      // las figuras grandes van debajo, así las cajas pequeñas que quedan encima se pueden tocar
      cajas.sort(function (a, b) { return b.area - a.area; });
      zona.cajas = cajas.map(function (c) { return { id: c.id, d: c.d }; });
    }
    return zona;
  }

  // Arma todo lo que se dibuja para un mapa
  // fondo (opcional): { tierra, bordes } que se dibujan encima sin poder tocarse (para el modo del agua)
  function construirMapa(d3, coleccion, cfg, siempre, fondo) {
    var W = ANCHO;
    var proy = cfg.proyeccion(d3).fitWidth(W, bordeExtension(cfg.extension));
    var bb = d3.geoPath(proy).bounds(bordeExtension(cfg.extension));
    var Hmapa = Math.ceil(bb[1][1]);
    var banda = cfg.bandaInferior ? Math.round(W * cfg.bandaInferior) : 0;
    var H = Hmapa + banda;
    // Sin recuadros abajo, se dibuja también la tierra de alrededor, para que no se vea un corte
    // recto si la pantalla es más ancha o más alta que el mapa
    var rectPrincipal = banda ? [-60, -60, W + 60, Hmapa + 60] : [-W, -Hmapa, 2 * W, 2 * Hmapa];
    proy.clipExtent([[rectPrincipal[0], rectPrincipal[1]], [rectPrincipal[2], rectPrincipal[3]]]);

    var enMapa = {};
    coleccion.features.forEach(function (f) { if (f.properties.p && cfg.paises(f.properties)) enMapa[f.id] = true; });
    var esJugable = function (f) { return !!enMapa[f.id]; };
    var siempreSet = new Set(siempre || []);

    var recuadros = cfg.recuadros || [];
    var enRecuadro = new Set();
    var zonasRecuadro = recuadros.map(function (r) {
      var x = r.lugar[0] * W, w = r.lugar[1] * W;
      var p = r.proyeccion(d3).fitWidth(w - 16, bordeExtension(r.extension));
      var b2 = d3.geoPath(p).bounds(bordeExtension(r.extension));
      var h = b2[1][1] + 16;
      var y = Hmapa + 6;
      if (h > banda - 10) { // que quepa en la banda
        p = r.proyeccion(d3).fitHeight(banda - 26, bordeExtension(r.extension));
        b2 = d3.geoPath(p).bounds(bordeExtension(r.extension));
        w = b2[1][0] + 16; h = banda - 10;
      }
      var rect = [x, y, x + w, y + h];
      var t = p.translate();
      p.translate([t[0] + x + 8, t[1] + y + 8]).clipExtent([[rect[0], rect[1]], [rect[2], rect[3]]]);
      var zona = calcularZona(d3, coleccion.features, {
        proyeccion: p, rect: rect, esJugable: esJugable, conCajas: r.cajas, umbralCaja: r.umbralCaja, hueco: 22,
        umbralPunto: 0, sinPunto: new Set(), siempre: new Set()
      });
      zona.paths.forEach(function (q) {
        var f = coleccion.features.find(function (ff) { return ff.id === q.id; });
        if (q.jugable && (f.properties.s === 'car' || f.properties.s === 'pac')) enRecuadro.add(q.id);
      });
      zona.recuadro = { id: r.id, titulo: r.titulo, rect: rect };
      return zona;
    });

    var principal = calcularZona(d3, coleccion.features, {
      proyeccion: proy, rect: banda ? [0, 0, W, Hmapa] : rectPrincipal, esJugable: esJugable, conCajas: cfg.cajas,
      umbralCaja: cfg.umbralCaja || 0, umbralPunto: cfg.umbralPunto, sinPunto: enRecuadro, siempre: siempreSet
    });

    if (fondo) {
      var rutaFondo = d3.geoPath(proy);
      principal.tierra = fondo.tierra ? rutaFondo(fondo.tierra) : null;
      principal.bordes = fondo.bordes ? rutaFondo(fondo.bordes) : null;
    }

    return {
      W: W, H: H, Hmapa: Hmapa,
      zonas: [principal].concat(zonasRecuadro),
      jugables: Object.keys(enMapa),
      radioPunto: cfg.radioPunto
    };
  }

  var exportar = { construirMapa: construirMapa };
  if (typeof module === 'object' && module.exports) module.exports = exportar;
  else raiz.MundoGeometria = exportar;
})(this);
