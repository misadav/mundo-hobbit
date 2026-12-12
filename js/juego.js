// Mundo Hobbit - lógica del juego: pantallas, mapa con zoom, preguntas, puntaje y récords.
(function () {
  'use strict';

  var MAPAS = window.MundoMapas.MAPAS;
  var SIEMPRE_PUNTO = window.MundoMapas.SIEMPRE_PUNTO;
  var construirMapa = window.MundoGeometria.construirMapa;
  var CLAVE_RECORDS = 'mundoHobbit.records.v1';
  var INTENTOS = 3;
  var NS = 'http://www.w3.org/2000/svg';

  var $ = function (id) { return document.getElementById(id); };

  // ---------- Datos del mapa ----------
  var coleccion = null;     // países (GeoJSON)
  var nombres = {};         // id -> nombre en español
  var cargaDatos = null;

  function cargarDatos() {
    if (!cargaDatos) {
      cargaDatos = fetch('data/mundo.json')
        .then(function (r) { if (!r.ok) throw new Error('No se pudo cargar el mapa'); return r.json(); })
        .then(function (topo) {
          coleccion = topojson.feature(topo, topo.objects.paises);
          coleccion.features.forEach(function (f) { nombres[f.id] = f.properties.n; });
          return coleccion;
        });
    }
    return cargaDatos;
  }

  // ---------- Récords (se guardan en este navegador) ----------
  function leerRecords() {
    try { return JSON.parse(localStorage.getItem(CLAVE_RECORDS)) || {}; } catch (e) { return {}; }
  }
  function guardarRecord(mapaId, pct, seg) {
    var r = leerRecords();
    var antes = r[mapaId];
    var mejor = !antes || pct > antes.pct || (pct === antes.pct && seg < antes.seg);
    if (mejor) {
      r[mapaId] = { pct: pct, seg: seg, fecha: fechaLocal() };
      try { localStorage.setItem(CLAVE_RECORDS, JSON.stringify(r)); } catch (e) { /* sin espacio */ }
    }
    return { mejor: mejor, antes: antes };
  }

  function fechaLocal() {
    var d = new Date(), m = d.getMonth() + 1, dia = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dia < 10 ? '0' : '') + dia;
  }

  function formatoTiempo(seg) {
    var m = Math.floor(seg / 60), s = seg % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  // ---------- Pantalla de inicio ----------
  function contarPaises(cfg) {
    if (!coleccion) return null;
    return coleccion.features.filter(function (f) { return f.properties.p && cfg.paises(f.properties); }).length;
  }

  function pintarInicio() {
    var lista = $('lista-mapas');
    var records = leerRecords();
    lista.innerHTML = '';
    MAPAS.forEach(function (cfg) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tarjeta-mapa';
      var n = contarPaises(cfg);
      var rec = records[cfg.id];
      b.innerHTML =
        '<span class="nombre"></span>' +
        '<span class="detalle"></span>' +
        '<span class="record' + (rec ? '' : ' vacio') + '"></span>';
      b.querySelector('.nombre').textContent = cfg.nombre;
      b.querySelector('.detalle').textContent = (n ? n + ' países · ' : '') + cfg.descripcion;
      b.querySelector('.record').textContent = rec
        ? 'Mejor resultado: ' + rec.pct + '% en ' + formatoTiempo(rec.seg)
        : 'Todavía sin jugar';
      b.addEventListener('click', function () { empezar(cfg); });
      lista.appendChild(b);
    });
  }

  function mostrarPantalla(id) {
    ['inicio', 'juego'].forEach(function (p) { $(p).classList.toggle('oculto', p !== id); });
  }

  // ---------- Dibujo del mapa ----------
  var svg = $('mapa');
  var d3svg = d3.select(svg);
  var capaZoom = null;
  var porId = {};           // id -> elementos del país (tierra, punto, caja)
  var puntos = [];          // círculos que mantienen su tamaño al acercar
  var mapaActual = null;    // resultado de construirMapa
  var cfgActual = null;
  var transformacion = d3.zoomIdentity;
  var zoom = null;

  function crear(tag, attrs, padre) {
    var el = document.createElementNS(NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    if (padre) padre.appendChild(el);
    return el;
  }
  function registrar(id, el) { (porId[id] = porId[id] || []).push(el); }

  function dibujarMapa(m) {
    svg.innerHTML = '';
    porId = {}; puntos = [];
    svg.setAttribute('viewBox', '0 0 ' + m.W + ' ' + m.H);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    crear('rect', { x: -5000, y: -5000, width: 10000 + m.W, height: 10000 + m.H, 'class': 'fondo-mar' }, svg);
    capaZoom = crear('g', { 'class': 'capa-zoom' }, svg);
    var capaPuntos = null;

    m.zonas.forEach(function (z) {
      var g = crear('g', {}, capaZoom);
      if (z.recuadro) {
        var r = z.recuadro.rect;
        crear('rect', { x: r[0], y: r[1], width: r[2] - r[0], height: r[3] - r[1], rx: 6, 'class': 'recuadro-fondo' }, g);
      }
      var gCajas = crear('g', {}, g);
      z.cajas.forEach(function (c) {
        var el = crear('path', { d: c.d, 'class': 'caja', 'data-id': c.id }, gCajas);
        registrar(c.id, el);
      });
      var gTierra = crear('g', {}, g);
      z.paths.forEach(function (p) {
        var el = crear('path', { d: p.d, 'class': 'pais' + (p.jugable ? ' jugable' : ''), 'data-id': p.id }, gTierra);
        if (p.jugable) registrar(p.id, el);
      });
      if (z.recuadro) {
        var rr = z.recuadro.rect;
        var tf = crear('rect', { x: rr[0] + 6, y: rr[1] + 6, height: 24, rx: 5, 'class': 'recuadro-titulo-fondo' }, g);
        var t = crear('text', { x: rr[0] + 14, y: rr[1] + 23, 'class': 'recuadro-titulo' }, g);
        t.textContent = z.recuadro.titulo;
        tf.setAttribute('width', t.textContent.length * 8.6 + 16);
      }
    });

    capaPuntos = crear('g', { 'class': 'capa-puntos' }, capaZoom);
    m.zonas.forEach(function (z) {
      z.puntos.forEach(function (p) {
        var toque = crear('circle', { cx: p.x, cy: p.y, r: 10, 'class': 'punto-toque', 'data-id': p.id }, capaPuntos);
        var c = crear('circle', { cx: p.x, cy: p.y, r: 6, 'class': 'punto', 'data-id': p.id }, capaPuntos);
        registrar(p.id, c);
        puntos.push({ visible: c, toque: toque });
      });
    });
  }

  // Tamaño de los puntos: se mantiene igual en la pantalla aunque se acerque el mapa
  function escalaPantalla() {
    if (!mapaActual) return 1;
    var r = svg.getBoundingClientRect();
    return Math.min(r.width / mapaActual.W, r.height / mapaActual.H) || 1;
  }
  function ajustarPuntos() {
    var k = transformacion.k;
    var s = escalaPantalla() * k;
    var radio = mapaActual.radioPunto;
    // crecen un poco al acercar, para que sean fáciles de ver
    var px = Math.min(radio * (1 + 0.18 * Math.log2(k)), radio * 1.7);
    puntos.forEach(function (p) {
      var encima = p.visible.classList.contains('encima');
      p.visible.setAttribute('r', ((encima ? px * 1.3 : px) / s).toFixed(3));
      p.toque.setAttribute('r', ((px + 7) / s).toFixed(3));
    });
    var anillo = svg.querySelector('.anillo');
    if (anillo) anillo.setAttribute('r', (px * 2.6 / s).toFixed(3));
  }

  function prepararZoom(m) {
    zoom = d3.zoom()
      .scaleExtent([1, m.W > 0 && cfgActual.id === 'mundo' ? 60 : 30])
      .translateExtent([[-m.W * 0.5, -m.H * 0.5], [m.W * 1.5, m.H * 1.5]]) // se puede arrastrar aunque no se haya acercado
      .extent([[0, 0], [m.W, m.H]])
      .clickDistance(8)
      .on('zoom', function (ev) {
        transformacion = ev.transform;
        capaZoom.setAttribute('transform', ev.transform.toString());
        ajustarPuntos();
      });
    d3svg.call(zoom).on('dblclick.zoom', null);
    d3svg.call(zoom.transform, d3.zoomIdentity);
  }

  $('btn-acercar').addEventListener('click', function () { d3svg.transition().duration(300).call(zoom.scaleBy, 1.7); });
  $('btn-alejar').addEventListener('click', function () { d3svg.transition().duration(300).call(zoom.scaleBy, 1 / 1.7); });
  $('btn-centrar').addEventListener('click', function () { d3svg.transition().duration(400).call(zoom.transform, d3.zoomIdentity); });
  window.addEventListener('resize', function () { if (mapaActual) ajustarPuntos(); });

  // ---------- Resaltar al pasar el mouse ----------
  var idEncima = null;
  function marcarEncima(id) {
    if (id === idEncima) return;
    if (idEncima && porId[idEncima]) porId[idEncima].forEach(function (el) { el.classList.remove('encima'); });
    idEncima = id && porId[id] ? id : null;
    if (idEncima) porId[idEncima].forEach(function (el) { el.classList.add('encima'); });
    ajustarPuntos();
  }
  svg.addEventListener('pointerover', function (ev) {
    var el = ev.target.closest ? ev.target.closest('[data-id]') : null;
    marcarEncima(el ? el.getAttribute('data-id') : null);
  });
  svg.addEventListener('pointerleave', function () { marcarEncima(null); });

  // ---------- El juego ----------
  var estado = null;
  var reloj = null;

  function mezclar(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function empezar(cfg) {
    cfgActual = cfg;
    mostrarPantalla('juego');
    $('fin').classList.add('oculto');
    $('cargando').classList.remove('oculto');
    avisar('', '');
    // dejar que la pantalla se dibuje antes de calcular el mapa
    setTimeout(function () {
      cargarDatos().then(function () {
        mapaActual = construirMapa(d3, coleccion, cfg, SIEMPRE_PUNTO);
        dibujarMapa(mapaActual);
        prepararZoom(mapaActual);
        $('cargando').classList.add('oculto');
        nuevaPartida();
      }).catch(function (e) {
        $('cargando').textContent = 'No se pudo cargar el mapa. Revisa la conexión a internet y vuelve a intentarlo.';
        console.error(e);
      });
    }, 30);
  }

  function nuevaPartida() {
    // limpiar colores de una partida anterior
    Object.keys(porId).forEach(function (id) {
      porId[id].forEach(function (el) { el.classList.remove('e1', 'e2', 'e3', 'ex', 'mostrar', 'toque-mal'); });
    });
    var a = svg.querySelector('.anillo'); if (a) a.remove();
    estado = {
      preguntas: mezclar(mapaActual.jugables.slice()),
      indice: 0,
      intentos: 0,
      clics: 0,
      correctos: 0,
      fallados: 0,
      segundos: 0,
      bloqueado: false
    };
    clearInterval(reloj);
    $('reloj').textContent = '00:00';
    reloj = setInterval(function () {
      if (!estado || estado.terminado) return;
      estado.segundos++;
      $('reloj').textContent = formatoTiempo(estado.segundos);
    }, 1000);
    d3svg.call(zoom.transform, d3.zoomIdentity);
    mostrarPregunta();
  }

  function idActual() { return estado.preguntas[estado.indice]; }

  function mostrarPregunta() {
    var total = estado.preguntas.length;
    $('progreso').textContent = estado.indice + ' / ' + total;
    $('porcentaje').textContent = (estado.clics ? Math.round(estado.correctos / estado.clics * 100) : 100) + '%';
    var etiqueta = $('pais-buscado');
    etiqueta.classList.remove('bien', 'mal');
    etiqueta.textContent = nombres[idActual()];
    pintarIntentos();
  }

  function pintarIntentos() {
    var cont = $('intentos');
    cont.innerHTML = '';
    for (var i = 0; i < INTENTOS; i++) {
      var punto = document.createElement('i');
      if (i < estado.intentos) punto.className = 'gastado';
      cont.appendChild(punto);
    }
  }

  var temporizadorAviso = null;
  function avisar(html, tipo) {
    var a = $('aviso');
    a.innerHTML = '<span>' + html + '</span>'; // un solo bloque, para que flex no se coma los espacios
    a.className = 'aviso' + (tipo ? ' ' + tipo : '');
    clearTimeout(temporizadorAviso);
  }
  function nombreSeguro(id) {
    var s = document.createElement('span');
    s.textContent = nombres[id] || '';
    return '<strong>' + s.innerHTML + '</strong>';
  }

  svg.addEventListener('click', function (ev) {
    if (!estado || estado.bloqueado || estado.terminado) return;
    var el = ev.target.closest ? ev.target.closest('[data-id]') : null;
    if (!el) return;
    var id = el.getAttribute('data-id');
    if (!porId[id]) {
      avisar('Eso es ' + nombreSeguro(id) + ', que no está en este mapa.', '');
      return;
    }
    responder(id);
  });

  function marcar(id, clase) {
    (porId[id] || []).forEach(function (el) { el.classList.add(clase); });
  }

  function responder(id) {
    var buscado = idActual();
    estado.clics++;
    estado.intentos++;
    if (id === buscado) {
      estado.correctos++;
      marcar(buscado, 'e' + estado.intentos);
      $('pais-buscado').classList.add('bien');
      avisar('¡Muy bien! Eso es ' + nombreSeguro(buscado) + '.', 'bien');
      siguiente(650);
      return;
    }
    // equivocado
    marcar(id, 'toque-mal');
    setTimeout(function () { (porId[id] || []).forEach(function (el) { el.classList.remove('toque-mal'); }); }, 700);
    var etiqueta = $('pais-buscado');
    etiqueta.classList.remove('mal'); void etiqueta.offsetWidth; etiqueta.classList.add('mal');
    pintarIntentos();
    if (estado.intentos >= INTENTOS) {
      estado.fallados++;
      mostrarCorrecto(buscado, id);
    } else {
      var quedan = INTENTOS - estado.intentos;
      avisar('Eso es ' + nombreSeguro(id) + '. Te ' + (quedan === 1 ? 'queda 1 intento' : 'quedan ' + quedan + ' intentos') + '.', 'error');
      $('porcentaje').textContent = Math.round(estado.correctos / estado.clics * 100) + '%';
    }
  }

  function mostrarCorrecto(buscado, ultimo) {
    estado.bloqueado = true;
    marcar(buscado, 'mostrar');
    avisar('Eso es ' + nombreSeguro(ultimo) + '. ' + nombreSeguro(buscado) + ' está aquí, donde parpadea en rojo.', 'error');
    // un anillo alrededor del punto, si lo tiene
    var punto = (porId[buscado] || []).find(function (el) { return el.tagName === 'circle'; });
    if (punto) {
      var anillo = crear('circle', { cx: punto.getAttribute('cx'), cy: punto.getAttribute('cy'), r: 1, 'class': 'anillo' }, capaZoom);
      ajustarPuntos();
    }
    llevarALaVista(buscado);
    setTimeout(function () {
      porId[buscado].forEach(function (el) { el.classList.remove('mostrar'); el.classList.add('ex'); });
      var a = svg.querySelector('.anillo'); if (a) a.remove();
      siguiente(0);
    }, 3200);
  }

  // Si el país está fuera de la vista (por el zoom), mover el mapa hacia él
  function llevarALaVista(id) {
    if (transformacion.k <= 1.01) return;
    var els = porId[id] || [];
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    els.forEach(function (el) {
      var b = el.getBBox();
      x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
    });
    if (!isFinite(x0)) return;
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    var p = transformacion.apply([cx, cy]);
    if (p[0] < 0 || p[1] < 0 || p[0] > mapaActual.W || p[1] > mapaActual.H) {
      d3svg.transition().duration(600).call(zoom.translateTo, cx, cy);
    }
  }

  function siguiente(espera) {
    estado.bloqueado = true;
    setTimeout(function () {
      estado.indice++;
      estado.intentos = 0;
      estado.bloqueado = false;
      if (estado.indice >= estado.preguntas.length) terminar();
      else mostrarPregunta();
    }, espera);
  }

  function terminar() {
    estado.terminado = true;
    clearInterval(reloj);
    var total = estado.preguntas.length;
    var pct = estado.clics ? Math.round(estado.correctos / estado.clics * 100) : 0;
    $('progreso').textContent = total + ' / ' + total;
    $('porcentaje').textContent = pct + '%';
    $('pais-buscado').textContent = '¡Listo!';
    $('intentos').innerHTML = '';
    avisar('Terminaste el mapa. Mira los colores: verde es al primer intento y rojo los que no encontraste.', '');
    var r = guardarRecord(cfgActual.id, pct, estado.segundos);
    $('fin-mapa').textContent = cfgActual.nombre;
    $('fin-porcentaje').textContent = pct + '%';
    $('fin-tiempo').textContent = formatoTiempo(estado.segundos);
    var encontrados = total - estado.fallados;
    $('fin-detalle').textContent = 'Encontraste ' + encontrados + ' de ' + total + ' países' +
      (estado.fallados ? ' (' + estado.fallados + ' con ayuda).' : '. ¡Todos!');
    $('fin-record').textContent = r.mejor
      ? (r.antes ? '¡Nuevo récord en este mapa!' : 'Primer resultado guardado en este mapa.')
      : 'Tu mejor resultado aquí: ' + r.antes.pct + '% en ' + formatoTiempo(r.antes.seg) + '.';
    setTimeout(function () { $('fin').classList.remove('oculto'); $('btn-otra-vez').focus(); }, 700);
  }

  $('btn-otra-vez').addEventListener('click', function () { $('fin').classList.add('oculto'); avisar('', ''); nuevaPartida(); });
  $('btn-menu').addEventListener('click', salirAlMenu);
  // Salir: si la partida va a la mitad, se pide un segundo clic para confirmar
  var confirmarSalida = null;
  $('btn-salir').addEventListener('click', function () {
    var b = $('btn-salir');
    if (estado && !estado.terminado && estado.indice > 0 && !confirmarSalida) {
      b.textContent = '¿Salir? Clic otra vez';
      confirmarSalida = setTimeout(function () { b.textContent = 'Salir'; confirmarSalida = null; }, 3500);
      return;
    }
    clearTimeout(confirmarSalida); confirmarSalida = null; b.textContent = 'Salir';
    salirAlMenu();
  });

  function salirAlMenu() {
    clearInterval(reloj);
    estado = null;
    $('fin').classList.add('oculto');
    pintarInicio();
    mostrarPantalla('inicio');
  }

  // ---------- Arranque ----------
  pintarInicio();
  cargarDatos().then(pintarInicio).catch(function () { /* se avisa al empezar */ });

  // Para pruebas desde la consola del navegador
  window.MundoHobbit = {
    estado: function () { return estado; },
    responder: function (id) { if (estado && !estado.bloqueado) responder(id); },
    actual: function () { return estado && idActual(); }
  };
})();
