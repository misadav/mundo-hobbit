// Mundo Hobbit - sección Espacio: astros, fotos reales y datos curiosos.
// Fotografías locales optimizadas; fuente, autor y licencia de cada una en assets/espacio/CREDITOS.md.
(function () {
  'use strict';

  function foto(id) { return 'assets/espacio/' + id + '.webp'; }

  // ---------- Sistema solar ----------
  // x, y, r: lugar y radio del disco en la escena (no está a escala).
  // f: qué parte del ancho de la foto ocupa el disco. ar: alto/ancho de la foto.
  // anillo: Saturno se toca en una elipse que incluye sus anillos.
  var ASTROS = [
    { id: 'sol', n: 'Sol', a: 'el', x: -330, y: 400, r: 470, f: 0.80, ar: 3860 / 4044,
      img: foto('sol') },
    { id: 'mercurio', n: 'Mercurio', x: 232, y: 400, r: 20, f: 0.93, img: foto('mercurio') },
    { id: 'venus', n: 'Venus', x: 306, y: 400, r: 31, f: 0.90, img: foto('venus') },
    { id: 'tierra', n: 'Tierra', a: 'la', x: 400, y: 400, r: 33, f: 0.94, img: foto('tierra') },
    { id: 'marte', n: 'Marte', x: 488, y: 400, r: 25, f: 0.92, img: foto('marte') },
    { id: 'jupiter', n: 'Júpiter', x: 668, y: 400, r: 100, f: 0.88, img: foto('jupiter') },
    { id: 'saturno', n: 'Saturno', x: 985, y: 400, r: 74, f: 0.40, ar: 2233 / 4613, anillo: 0.47,
      img: foto('saturno') },
    { id: 'urano', n: 'Urano', x: 1262, y: 400, r: 50, f: 0.80, img: foto('urano') },
    { id: 'neptuno', n: 'Neptuno', x: 1392, y: 400, r: 47, f: 0.86, img: foto('neptuno') },
    { id: 'pluton', n: 'Plutón', x: 1500, y: 400, r: 15, f: 0.92, img: foto('pluton') },
    { id: 'luna', n: 'Luna', a: 'la', x: 430, y: 520, r: 13, f: 0.86, img: foto('luna') },
    { id: 'io', n: 'Ío', x: 590, y: 580, r: 15, f: 0.98, img: foto('io') },
    { id: 'europa', n: 'Europa', x: 668, y: 600, r: 14, f: 0.80, img: foto('europa') },
    { id: 'ganimedes', n: 'Ganímedes', x: 752, y: 580, r: 19, f: 0.95, img: foto('ganimedes') },
    { id: 'titan', n: 'Titán', x: 985, y: 560, r: 18, f: 0.95, img: foto('titan') }
  ];
  var porAstro = {};
  ASTROS.forEach(function (a) { porAstro[a.id] = a; });

  var NOTAS = {
    sol: 'Es una estrella, y dentro de él cabrían más de un millón de Tierras.',
    mercurio: 'Es el planeta más pequeño y el más cercano al Sol. Allí un año dura solo 88 días.',
    venus: 'Es el planeta más caliente, aunque Mercurio está más cerca del Sol: sus nubes atrapan el calor.',
    tierra: 'Es nuestro hogar y el único planeta donde sabemos que hay vida. Casi tres cuartas partes son agua.',
    marte: 'Le dicen el planeta rojo por el óxido de hierro de su suelo. Ahí está el volcán más alto del sistema solar.',
    jupiter: 'Es el planeta más grande. Su Gran Mancha Roja es una tormenta más ancha que la Tierra, aunque se va encogiendo.',
    saturno: 'Sus anillos son de hielo y roca. Es tan ligero que flotaría en el agua si hubiera una bañera gigante.',
    urano: 'Gira acostado, como una pelota que rueda. Su color azul verdoso viene del gas metano.',
    neptuno: 'Es el planeta más lejano del Sol y tiene los vientos más fuertes del sistema solar.',
    pluton: 'Desde 2006 se le llama planeta enano. Tiene una gran llanura de hielo en forma de corazón.',
    luna: 'Siempre nos muestra la misma cara. En 1969 llegaron a ella los primeros astronautas.',
    io: 'Es una luna de Júpiter y el lugar con más volcanes activos del sistema solar.',
    europa: 'Es una luna de Júpiter. Bajo su hielo hay un océano de agua salada.',
    ganimedes: 'Es una luna de Júpiter y la más grande del sistema solar: es más grande que Mercurio.',
    titan: 'Es la luna más grande de Saturno, la única con una atmósfera gruesa, y tiene lagos de metano.'
  };

  var MAPAS_SOLAR = [
    { id: 'planetas', nombre: 'Los planetas', descripcion: 'El Sol y los ocho planetas.',
      ids: ['sol', 'mercurio', 'venus', 'tierra', 'marte', 'jupiter', 'saturno', 'urano', 'neptuno'] },
    { id: 'planetas-lunas', nombre: 'Planetas, lunas y Plutón', descripcion: 'Además, la Luna, Plutón y cinco lunas famosas.',
      ids: ASTROS.map(function (a) { return a.id; }) }
  ];

  // Estrellas de fondo, siempre en el mismo lugar
  function estrellasDeFondo(capa, crear, W, H, cuantas, semilla) {
    var s = semilla;
    function azar() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < cuantas; i++) {
      var x = -W * 0.5 + azar() * W * 2, y = -H * 0.5 + azar() * H * 2, b = azar();
      crear('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (0.5 + b * b * 1.6).toFixed(2), 'class': 'estrella-fondo', opacity: (0.35 + b * 0.6).toFixed(2) }, capa);
    }
  }

  function circulo(x, y, rx, ry) {
    return 'M' + (x - rx) + ',' + y + 'a' + rx + ',' + ry + ' 0 1,0 ' + (2 * rx) + ',0a' + rx + ',' + ry + ' 0 1,0 ' + (-2 * rx) + ',0Z';
  }

  // Con el celular de pie: el Sol en la esquina y los planetas bajando, cada uno más lejos que el anterior
  var SOLAR_VERTICAL = {
    sol: { x: -100, y: -100, r: 330 }, mercurio: { x: 100, y: 246, r: 34 }, venus: { x: 333, y: 150, r: 48 },
    tierra: { x: 200, y: 465, r: 54 }, luna: { x: 292, y: 420, r: 22 }, marte: { x: 558, y: 139, r: 42 },
    jupiter: { x: 565, y: 420, r: 122 }, io: { x: 455, y: 590, r: 24 }, europa: { x: 560, y: 625, r: 23 }, ganimedes: { x: 668, y: 600, r: 30 },
    saturno: { x: 270, y: 800, r: 92 }, titan: { x: 440, y: 885, r: 28 },
    urano: { x: 812, y: 575, r: 68 }, neptuno: { x: 800, y: 770, r: 66 }, pluton: { x: 690, y: 960, r: 24 }
  };

  function escenaSolar(cfg, razon) {
    var alto = razon >= 0.75;
    var W = alto ? 900 : 1600, H = alto ? 1040 : 800;
    var ASTRO = {};
    ASTROS.forEach(function (a) { ASTRO[a.id] = alto ? Object.assign({}, a, SOLAR_VERTICAL[a.id]) : a; });
    var lista = cfg.ids.map(function (id) { return ASTRO[id]; });
    var sol = ASTRO.sol;
    var LUNAS = ['luna', 'io', 'europa', 'ganimedes', 'titan'];
    var formas = [], etiquetas = [];
    lista.forEach(function (a) {
      var rx = a.anillo ? a.r / a.f * a.anillo : a.r + 6;
      var ry = a.anillo ? a.r + 6 : a.r + 6;
      if (a.id === 'sol') { rx = a.r; ry = a.r; }
      formas.push({ id: a.id, d: circulo(a.x, a.y, Math.max(rx, 18), Math.max(ry, 18)), clase: 'astro' });
      var ey = a.id === 'sol' ? a.y + 8 : a.y + Math.max(ry, 18) + 24;
      etiquetas.push({ id: a.id, x: a.id === 'sol' ? 70 : a.x, y: a.id === 'sol' && alto ? 90 : ey, texto: a.n });
    });
    return {
      W: W, H: H, jugables: cfg.ids.slice(), radioPunto: 6, zoomMax: 6,
      zonas: [{ paths: [], cajas: [], puntos: [], formas: formas, etiquetas: etiquetas }],
      decoracion: function (capa, crear) {
        estrellasDeFondo(capa, crear, W, H, 420, 7);
        // órbitas de los planetas alrededor del Sol
        lista.forEach(function (a) {
          if (a.id === 'sol' || LUNAS.indexOf(a.id) !== -1) return;
          crear('circle', { cx: sol.x, cy: sol.y, r: Math.hypot(a.x - sol.x, a.y - sol.y).toFixed(1), 'class': 'orbita' }, capa);
        });
        // cada foto se recorta en su disco, para que no se vea el cuadro de la foto
        var defs = crear('defs', {}, capa);
        var grad = crear('radialGradient', { id: 'grad-sol' }, defs);
        crear('stop', { offset: '0.85', 'stop-color': '#fff' }, grad);
        crear('stop', { offset: '1', 'stop-color': '#000' }, grad);
        var fotos = lista.map(function (a) {
          var ancho = a.r * 2 / a.f, alto = ancho * (a.ar || 1);
          var recorte;
          if (a.id === 'sol') {
            recorte = crear('mask', { id: 'recorte-sol', maskUnits: 'userSpaceOnUse', x: a.x - ancho, y: a.y - ancho, width: ancho * 2, height: ancho * 2 }, defs);
            crear('circle', { cx: a.x, cy: a.y, r: Math.min(a.r * 1.25, alto / 2), fill: 'url(#grad-sol)' }, recorte);
          } else {
            recorte = crear('clipPath', { id: 'recorte-' + a.id }, defs);
            if (a.anillo) crear('ellipse', { cx: a.x, cy: a.y, rx: ancho * 0.495, ry: alto * 0.48 }, recorte);
            else crear('circle', { cx: a.x, cy: a.y, r: a.r * 1.03 }, recorte);
          }
          var img = crear('image', { x: a.x - ancho / 2, y: a.y - alto / 2, width: ancho, height: alto, 'class': 'foto-astro' }, capa);
          img.setAttribute(a.id === 'sol' ? 'mask' : 'clip-path', 'url(#recorte-' + a.id + ')');
          return window.MundoCarga.svgImagen(img, a.img);
        });
        return Promise.all(fotos);
      }
    };
  }

  // ---------- El cielo: constelaciones y estrellas brillantes ----------
  // Datos en data/cielo.json (de d3-celestial, Olaf Frohn, BSD-3; ver README).
  var CONSTELACIONES = [
    { id: 'Ori', n: 'Orión' }, { id: 'UMa', n: 'Osa Mayor', a: 'la' }, { id: 'UMi', n: 'Osa Menor', a: 'la' },
    { id: 'Cas', n: 'Casiopea' }, { id: 'Cru', n: 'Cruz del Sur', a: 'la' }, { id: 'Sco', n: 'Escorpio' },
    { id: 'Leo', n: 'Leo' }, { id: 'Gem', n: 'Géminis' }, { id: 'Tau', n: 'Tauro' }, { id: 'Cyg', n: 'Cisne', a: 'el' },
    { id: 'Lyr', n: 'Lira', a: 'la' }, { id: 'Sgr', n: 'Sagitario' }, { id: 'Peg', n: 'Pegaso' },
    { id: 'CMa', n: 'Can Mayor', a: 'el' }, { id: 'Cen', n: 'Centauro' }
  ];
  var ESTRELLAS = [
    { id: 'sirio', n: 'Sirio' }, { id: 'canopo', n: 'Canopo' }, { id: 'arturo', n: 'Arturo' }, { id: 'vega', n: 'Vega' },
    { id: 'capella', n: 'Capella' }, { id: 'rigel', n: 'Rigel' }, { id: 'betelgeuse', n: 'Betelgeuse' },
    { id: 'procion', n: 'Proción' }, { id: 'aldebaran', n: 'Aldebarán' }, { id: 'antares', n: 'Antares' },
    { id: 'espiga', n: 'Espiga' }, { id: 'polar', n: 'Estrella Polar', a: 'la' }, { id: 'altair', n: 'Altair' },
    { id: 'deneb', n: 'Deneb' }, { id: 'regulo', n: 'Régulo' }, { id: 'alfa-centauri', n: 'Alfa Centauri' },
    { id: 'polux', n: 'Pólux' }, { id: 'fomalhaut', n: 'Fomalhaut' }
  ];
  CONSTELACIONES.concat(ESTRELLAS).forEach(function (c) { porAstro[c.id] = c; });

  var NOTAS_CIELO = {
    Ori: 'Las tres estrellas en fila del centro forman su cinturón, muy fácil de ver.',
    UMa: 'Siete de sus estrellas forman el Carro. Las dos del borde apuntan a la Estrella Polar.',
    UMi: 'La Estrella Polar está en la punta de su cola.',
    Cas: 'Se reconoce por su forma de W, o de M según cómo la mires.',
    Cru: 'Es la constelación más pequeña y aparece en las banderas de Australia, Nueva Zelanda, Brasil, Samoa y Papúa Nueva Guinea.',
    Sco: 'Antares, la estrella roja, es su corazón.',
    Leo: 'Su cabeza parece un signo de interrogación al revés, y Régulo es su corazón.',
    Gem: 'Sus dos estrellas más brillantes, Cástor y Pólux, son las cabezas de los gemelos.',
    Tau: 'Aldebarán es el ojo del toro, y en su lomo están las Pléyades.',
    Cyg: 'También le dicen la Cruz del Norte. Su estrella Deneb está lejísimos.',
    Lyr: 'Es pequeña, pero tiene a Vega, una de las estrellas más brillantes del cielo.',
    Sgr: 'Parece una tetera, y apunta hacia el centro de nuestra galaxia.',
    Peg: 'Es un caballo con alas. Cuatro de sus estrellas forman un gran cuadrado.',
    CMa: 'Es el perro grande de Orión, y ahí brilla Sirio.',
    Cen: 'Ahí está Alfa Centauri, el sistema de estrellas más cercano al Sol.',
    sirio: 'Es la estrella más brillante del cielo nocturno. Su luz tarda 8,6 años en llegar a la Tierra.',
    canopo: 'Es la segunda estrella más brillante del cielo nocturno.',
    arturo: 'Es una estrella naranja y la más brillante del norte del cielo.',
    vega: 'Hace unos 14 000 años era la estrella polar, y lo volverá a ser dentro de unos 12 000 años.',
    capella: 'Parece una sola estrella, pero en realidad son cuatro.',
    rigel: 'Es el pie azul de Orión, una estrella muchísimo más brillante que el Sol.',
    betelgeuse: 'Es una supergigante roja, el hombro de Orión. Algún día explotará como supernova.',
    procion: 'Su nombre quiere decir antes del perro, porque sale un poco antes que Sirio.',
    aldebaran: 'Es el ojo rojo de Tauro, el toro.',
    antares: 'Su nombre quiere decir rival de Marte, por su color rojo.',
    espiga: 'Es la estrella más brillante de Virgo, y es de color azul.',
    polar: 'Marca casi exactamente el norte, y por eso la usaban los navegantes para orientarse.',
    altair: 'Gira tan rápido que está achatada, como una pelota aplastada.',
    deneb: 'Está tan lejos que su luz tarda más de mil años en llegar a la Tierra.',
    regulo: 'Es el corazón de Leo, el león.',
    'alfa-centauri': 'Es el sistema de estrellas más cercano al Sol: su luz tarda un poco más de 4 años en llegar.',
    polux: 'Es el gemelo más brillante de Géminis, al lado de Cástor.',
    fomalhaut: 'La llaman la estrella solitaria del otoño, porque brilla sola en su parte del cielo.'
  };
  Object.keys(NOTAS_CIELO).forEach(function (k) { NOTAS[k] = NOTAS_CIELO[k]; });

  var ids = function (lista) { return lista.map(function (c) { return c.id; }); };
  var MAPAS_CONST = [
    { id: 'famosas', nombre: 'Las más famosas', descripcion: 'Orión, las osas, Casiopea, la Cruz del Sur y otras.',
      ids: ['Ori', 'UMa', 'UMi', 'Cas', 'Cru', 'Sco', 'Leo', 'Cyg'] },
    { id: 'todas', nombre: 'Todas', descripcion: 'Las 15 constelaciones más conocidas.', ids: ids(CONSTELACIONES) }
  ];
  var MAPAS_ESTRELLAS = [
    { id: 'famosas', nombre: 'Las más famosas', descripcion: 'Sirio, la Estrella Polar, Betelgeuse y otras.',
      ids: ['sirio', 'betelgeuse', 'rigel', 'polar', 'vega', 'antares', 'aldebaran', 'alfa-centauri'] },
    { id: 'todas', nombre: 'Todas', descripcion: 'Las 18 estrellas más famosas del cielo.', ids: ids(ESTRELLAS) }
  ];

  var cielo = null;
  function cargarCielo() {
    if (cielo) return Promise.resolve(cielo);
    return window.MundoCarga.json('data/cielo.json?v=18').then(function (d) { cielo = d; return d; });
  }

  // Todo el cielo en un óvalo, girado para que ninguna de las 15 constelaciones quede cortada en el borde
  function escenaCielo(cfg, tipo) {
    var W = 1600, H = 800;
    var proy = d3.geoNaturalEarth1().reflectX(true).rotate([315, -30]).fitExtent([[10, 10], [W - 10, H - 10]], { type: 'Sphere' });
    var camino = d3.geoPath(proy);
    var jugables = cfg.ids.slice();
    var formas = [], puntos = [], etiquetas = [];

    if (tipo === 'constelaciones') {
      jugables.forEach(function (id) {
        var tramos = cielo.lineas[id];
        var pts = [];
        tramos.forEach(function (t) { t.forEach(function (q) { pts.push(proy(q)); }); });
        // zona que se toca: el contorno de la constelación con un margen alrededor de cada estrella
        var alrededor = [];
        pts.forEach(function (p) {
          for (var k = 0; k < 12; k++) {
            var ang = k * Math.PI / 6;
            alrededor.push([p[0] + 22 * Math.cos(ang), p[1] + 22 * Math.sin(ang)]);
          }
        });
        var casco = d3.polygonHull(alrededor);
        formas.push({ id: id, d: 'M' + casco.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L') + 'Z',
          clase: 'zona-const', area: Math.abs(d3.polygonArea(casco)),
          trazo: camino({ type: 'MultiLineString', coordinates: tramos }) });
        var abajo = d3.max(casco, function (p) { return p[1]; });
        var cx = d3.mean(pts, function (p) { return p[0]; });
        etiquetas.push({ id: id, x: cx, y: Math.min(abajo + 26, H - 8), texto: porAstro[id].n });
      });
      formas.sort(function (a, b) { return b.area - a.area; }); // las pequeñas encima
    } else {
      jugables.forEach(function (id) {
        var p = proy(cielo.brillantes[id]);
        puntos.push({ id: id, x: p[0], y: p[1] });
        etiquetas.push({ id: id, x: p[0], y: p[1] + 30, py: p[1], texto: porAstro[id].n });
      });
    }

    return {
      W: W, H: H, jugables: jugables, radioPunto: 7, zoomMax: 8,
      zonas: [{ paths: [], cajas: [], puntos: puntos, formas: formas, etiquetas: etiquetas }],
      decoracion: function (capa, crear) {
        crear('path', { d: camino({ type: 'Sphere' }), 'class': 'cielo-fondo' }, capa);
        crear('path', { d: camino(d3.geoGraticule().step([30, 30])()), 'class': 'cielo-reticula' }, capa);
        crear('path', { d: camino({ type: 'MultiPolygon', coordinates: cielo.via }), 'class': 'via-lactea' }, capa);
        var todas = [];
        Object.keys(cielo.lineas).forEach(function (id) {
          if (tipo === 'constelaciones' && jugables.indexOf(id) >= 0) return;
          todas = todas.concat(cielo.lineas[id]);
        });
        crear('path', { d: camino({ type: 'MultiLineString', coordinates: todas }), 'class': 'linea-const' + (tipo === 'estrellas' ? ' guia' : '') }, capa);
        var gE = crear('g', { 'class': 'estrellas-cielo' }, capa);
        cielo.estrellas.forEach(function (e) {
          var p = proy([e[0], e[1]]);
          if (!p) return;
          crear('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: Math.max(0.7, (5.8 - e[2]) * 0.62).toFixed(2) }, gE);
        });
      }
    };
  }
  function escenaConstelaciones(cfg) { return escenaCielo(cfg, 'constelaciones'); }
  function escenaEstrellas(cfg) { return escenaCielo(cfg, 'estrellas'); }

  // ---------- Galaxias y nebulosas: foto real y cuatro botones ----------
  // w: ancho de la miniatura de Commons (0 = el archivo original, que es pequeño)
  var GALAXIAS = [
    { id: 'andromeda', n: 'Galaxia de Andrómeda', a: 'la',
      credito: 'Adam Evans (CC BY 2.0)' },
    { id: 'orion', n: 'Nebulosa de Orión', a: 'la',
      credito: 'NASA, ESA, M. Robberto y el equipo del telescopio Hubble (dominio público)' },
    { id: 'pilares', n: 'Pilares de la Creación', a: 'los', pl: true,
      credito: 'NASA, ESA, CSA, STScI, telescopio James Webb (dominio público)' },
    { id: 'cangrejo', n: 'Nebulosa del Cangrejo', a: 'la',
      credito: 'NASA, ESA, J. Hester y A. Loll, telescopio Hubble (dominio público)' },
    { id: 'remolino', n: 'Galaxia del Remolino', a: 'la',
      credito: 'NASA y ESA, telescopio Hubble (dominio público)' },
    { id: 'sombrero', n: 'Galaxia del Sombrero', a: 'la',
      credito: 'NASA, ESA y Hubble Heritage Team (dominio público)' },
    { id: 'ojo-gato', n: 'Nebulosa Ojo de Gato', a: 'la',
      credito: 'J. P. Harrington, K. J. Borkowski y NASA, telescopio Hubble (dominio público)' },
    { id: 'anillo', n: 'Nebulosa del Anillo', a: 'la',
      credito: 'Hubble Heritage Team (AURA, STScI, NASA) (dominio público)' },
    { id: 'pleyades', n: 'Pléyades', a: 'las', pl: true,
      credito: 'NASA, ESA, AURA/Caltech y Observatorio Palomar (dominio público)' },
    { id: 'via-lactea', n: 'Vía Láctea', a: 'la',
      credito: 'ESO/S. Brunier (CC BY 4.0)' },
    { id: 'agujero-negro', n: 'Agujero negro de M87', a: 'el',
      credito: 'Event Horizon Telescope (CC BY 4.0)' },
    { id: 'quinteto', n: 'Quinteto de Stephan', a: 'el',
      credito: 'NASA, ESA, CSA, STScI, telescopio James Webb (dominio público)' },
    { id: 'caballo', n: 'Nebulosa Cabeza de Caballo', a: 'la',
      credito: 'Ken Crawford (CC BY-SA 3.0)' }
  ];
  GALAXIAS.forEach(function (g) { g.img = foto(g.id); porAstro[g.id] = g; });

  var NOTAS_GALAXIAS = {
    andromeda: 'Es la galaxia grande más cercana a la nuestra. Su luz viaja 2,5 millones de años para llegar hasta ti.',
    orion: 'Es una guardería de estrellas: ahí están naciendo miles. Está a unos 1300 años luz y en noches oscuras se ve a simple vista.',
    pilares: 'Están dentro de la nebulosa del Águila, a unos 6500 años luz. El Hubble los hizo famosos en 1995, y esta foto la tomó el James Webb en 2022.',
    cangrejo: 'Es lo que quedó de una estrella que explotó. En el año 1054 se vio brillar incluso de día.',
    remolino: 'Es una galaxia en espiral que está chocando con otra más pequeña, la que se ve en una punta.',
    sombrero: 'Está a unos 31 millones de años luz, y en su centro hay un agujero negro que pesa como mil millones de soles.',
    'ojo-gato': 'Es el gas que una estrella fue soltando, capa tras capa, al final de su vida.',
    anillo: 'Está en la constelación de la Lira y la descubrió Charles Messier en 1779. En el centro queda una enana blanca, lo que sobró de su estrella.',
    pleyades: 'Las llaman las Siete Hermanas. Son estrellas jóvenes y se ven a simple vista en Tauro.',
    'via-lactea': 'Tiene más de 100 000 millones de estrellas, y la luz tarda unos 100 000 años en cruzarla de lado a lado.',
    'agujero-negro': 'Es la primera foto de su tipo, publicada en 2019. Pesa como 6500 millones de soles y está a 55 millones de años luz.',
    quinteto: 'Cuatro de estas galaxias están chocando entre sí, a unos 290 millones de años luz. La otra está muchísimo más cerca de nosotros.',
    caballo: 'Es una nube de polvo oscuro, a unos 1375 años luz. La descubrió Williamina Fleming en 1888, en una foto del cielo.'
  };
  Object.keys(NOTAS_GALAXIAS).forEach(function (k) { NOTAS[k] = NOTAS_GALAXIAS[k]; });

  var MAPAS_GALAXIAS = [
    { id: 'famosas', nombre: 'Las más famosas', descripcion: 'Andrómeda, Orión, la Vía Láctea y otras.',
      ids: ['andromeda', 'orion', 'pilares', 'via-lactea', 'pleyades', 'agujero-negro'] },
    { id: 'todas', nombre: 'Todas', descripcion: 'Trece galaxias y nebulosas, con fotos del Hubble y del James Webb.', ids: ids(GALAXIAS) }
  ];

  var fotoGalaxia = null;
  function escenaGalaxias(cfg, razon) {
    var W = 1600, H = Math.round(W * Math.max(0.5, Math.min(1.6, razon || 0.5))); // con el celular de pie, la foto usa todo el alto
    return {
      W: W, H: H, jugables: cfg.ids.slice(), radioPunto: 6, zoomMax: 5,
      zonas: [{ paths: [], cajas: [], puntos: [], formas: [], etiquetas: [] }],
      decoracion: function (capa, crear) {
        fotoGalaxia = crear('image', { x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'xMidYMid meet', 'class': 'foto-galaxia' }, capa);
        fotoGalaxia.addEventListener('load', function () { fotoGalaxia.classList.add('lista'); });
      }
    };
  }
  // La pregunta no se habilita hasta que su foto se haya cargado en el SVG.
  function mostrarGalaxia(id) {
    var g = porAstro[id];
    if (!fotoGalaxia || !g) return { credito: '', lista: Promise.resolve() };
    var actual = fotoGalaxia.getAttribute('href');
    if (actual !== g.img && actual !== window.MundoCarga.srcLista(g.img)) fotoGalaxia.classList.remove('lista');
    var el = fotoGalaxia;
    var lista = window.MundoCarga.svgImagen(el, g.img);
    return { credito: 'Foto: ' + g.credito, lista: lista };
  }
  function cargarFotos(cfg) {
    return window.MundoCarga.grupo(cfg.ids.map(function (id) { return porAstro[id].img; }));
  }
  // Tres opciones falsas, al azar entre las del mapa
  function opcionesGalaxia(id, lista) {
    var otras = lista.filter(function (x) { return x !== id; });
    for (var i = otras.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = otras[i]; otras[i] = otras[j]; otras[j] = t; }
    var ops = [id].concat(otras.slice(0, 3));
    for (var k = ops.length - 1; k > 0; k--) { var m = Math.floor(Math.random() * (k + 1)), u = ops[k]; ops[k] = ops[m]; ops[m] = u; }
    return ops;
  }

  window.MundoEspacio = {
    ASTROS: porAstro,
    NOTAS: NOTAS,
    MAPAS_SOLAR: MAPAS_SOLAR,
    escenaSolar: escenaSolar, estrellasDeFondo: estrellasDeFondo, cargarFotos: cargarFotos,
    MAPAS_CONST: MAPAS_CONST, MAPAS_ESTRELLAS: MAPAS_ESTRELLAS, cargarCielo: cargarCielo,
    escenaConstelaciones: escenaConstelaciones, escenaEstrellas: escenaEstrellas,
    MAPAS_GALAXIAS: MAPAS_GALAXIAS, escenaGalaxias: escenaGalaxias, mostrarGalaxia: mostrarGalaxia, opcionesGalaxia: opcionesGalaxia,
    CREDITO_CIELO: 'Cielo: catálogo Hipparcos y d3-celestial de Olaf Frohn (licencia BSD)',
    CREDITO_SOLAR: 'Fotos: NASA/JPL-Caltech, ESA, Hubble, SDO, Apolo 17, MESSENGER, New Horizons, Cassini y Voyager.'
  };
})();
