// Mundo Hobbit - sección Espacio: astros, fotos reales y datos curiosos.
// Las fotos se cargan desde Wikimedia Commons (dominio público o licencia libre); los créditos están en el README.
(function () {
  'use strict';

  var COMMONS = 'https://thumb.wikimedia.org/wikipedia/commons/';

  // Foto de Commons: ruta (carpeta/archivo) y ancho de la miniatura. Ancho 0 = el archivo original (es pequeño).
  function foto(ruta, ancho) {
    var archivo = ruta.split('/').pop();
    return ancho ? COMMONS + 'thumb/' + ruta + '/' + ancho + 'px-' + archivo : COMMONS.replace('thumb.', 'upload.') + ruta;
  }

  // ---------- Sistema solar ----------
  // x, y, r: lugar y radio del disco en la escena (no está a escala).
  // f: qué parte del ancho de la foto ocupa el disco. ar: alto/ancho de la foto.
  // anillo: Saturno se toca en una elipse que incluye sus anillos.
  var ASTROS = [
    { id: 'sol', n: 'Sol', a: 'el', x: -330, y: 400, r: 470, f: 0.80, ar: 3860 / 4044,
      img: foto('b/b4/The_Sun_by_the_Atmospheric_Imaging_Assembly_of_NASA%27s_Solar_Dynamics_Observatory_-_20100819.jpg', 1280) },
    { id: 'mercurio', n: 'Mercurio', x: 232, y: 400, r: 20, f: 0.93, img: foto('d/d9/Mercury_in_color_-_Prockter07-edit1.jpg', 500) },
    { id: 'venus', n: 'Venus', x: 306, y: 400, r: 31, f: 0.90, img: foto('a/a9/PIA23791-Venus-NewlyProcessedView-20200608.jpg', 500) },
    { id: 'tierra', n: 'Tierra', a: 'la', x: 400, y: 400, r: 33, f: 0.94, img: foto('9/97/The_Earth_seen_from_Apollo_17.jpg', 500) },
    { id: 'marte', n: 'Marte', x: 488, y: 400, r: 25, f: 0.92, img: foto('5/56/Mars_Valles_Marineris.jpeg', 500) },
    { id: 'jupiter', n: 'Júpiter', x: 668, y: 400, r: 100, f: 0.88, img: foto('2/2b/Jupiter_and_its_shrunken_Great_Red_Spot.jpg', 0) },
    { id: 'saturno', n: 'Saturno', x: 985, y: 400, r: 74, f: 0.40, ar: 2233 / 4613, anillo: 0.47,
      img: foto('c/c7/Saturn_during_Equinox.jpg', 1280) },
    { id: 'urano', n: 'Urano', x: 1262, y: 400, r: 50, f: 0.80, img: foto('3/3d/Uranus2.jpg', 500) },
    { id: 'neptuno', n: 'Neptuno', x: 1392, y: 400, r: 47, f: 0.86, img: foto('5/56/Neptune_Full.jpg', 500) },
    { id: 'pluton', n: 'Plutón', x: 1500, y: 400, r: 15, f: 0.92, img: foto('e/ef/Pluto_in_True_Color_-_High-Res.jpg', 500) },
    { id: 'luna', n: 'Luna', a: 'la', x: 430, y: 520, r: 13, f: 0.86, img: foto('d/d2/Full_Moon_%285836482263%29.jpg', 500) },
    { id: 'io', n: 'Ío', x: 590, y: 580, r: 15, f: 0.98, img: foto('7/7b/Io_highest_resolution_true_color.jpg', 500) },
    { id: 'europa', n: 'Europa', x: 668, y: 600, r: 14, f: 0.80, img: foto('e/e4/Europa-moon-with-margins.jpg', 500) },
    { id: 'ganimedes', n: 'Ganímedes', x: 752, y: 580, r: 19, f: 0.95, img: foto('f/f2/Ganymede_g1_true-edit1.jpg', 500) },
    { id: 'titan', n: 'Titán', x: 985, y: 560, r: 18, f: 0.95, img: foto('4/45/Titan_in_true_color.jpg', 500) }
  ];
  var porAstro = {};
  ASTROS.forEach(function (a) { porAstro[a.id] = a; });

  var NOTAS = {
    sol: 'Es una estrella, y dentro de él cabrían más de un millón de Tierras.',
    mercurio: 'Es el planeta más pequeño y el más cercano al Sol. Allí un año dura solo 88 días.',
    venus: 'Es el planeta más caliente, aunque Mercurio está más cerca del Sol: sus nubes atrapan el calor.',
    tierra: 'Es nuestro hogar y el único planeta donde sabemos que hay vida. Casi tres cuartas partes son agua.',
    marte: 'Le dicen el planeta rojo por el óxido de hierro de su suelo. Ahí está el volcán más alto del sistema solar.',
    jupiter: 'Es el planeta más grande. Su Gran Mancha Roja es una tormenta más grande que la Tierra.',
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

  function escenaSolar(cfg) {
    var W = 1600, H = 800;
    var lista = cfg.ids.map(function (id) { return porAstro[id]; });
    var sol = porAstro.sol;
    var formas = [], etiquetas = [];
    lista.forEach(function (a) {
      var rx = a.anillo ? a.r / a.f * a.anillo : a.r + 6;
      var ry = a.anillo ? a.r + 6 : a.r + 6;
      if (a.id === 'sol') { rx = a.r; ry = a.r; }
      formas.push({ id: a.id, d: circulo(a.x, a.y, Math.max(rx, 18), Math.max(ry, 18)), clase: 'astro' });
      var ey = a.id === 'sol' ? a.y + 8 : a.y + Math.max(ry, 18) + 24;
      etiquetas.push({ id: a.id, x: a.id === 'sol' ? 70 : a.x, y: ey, texto: a.n });
    });
    return {
      W: W, H: H, jugables: cfg.ids.slice(), radioPunto: 6, zoomMax: 6,
      zonas: [{ paths: [], cajas: [], puntos: [], formas: formas, etiquetas: etiquetas }],
      decoracion: function (capa, crear) {
        estrellasDeFondo(capa, crear, W, H, 420, 7);
        // órbitas de los planetas alrededor del Sol
        lista.forEach(function (a) {
          if (a.y !== sol.y || a.id === 'sol') return;
          crear('circle', { cx: sol.x, cy: sol.y, r: a.x - sol.x, 'class': 'orbita' }, capa);
        });
        // cada foto se recorta en su disco, para que no se vea el cuadro de la foto
        var defs = crear('defs', {}, capa);
        var grad = crear('radialGradient', { id: 'grad-sol' }, defs);
        crear('stop', { offset: '0.85', 'stop-color': '#fff' }, grad);
        crear('stop', { offset: '1', 'stop-color': '#000' }, grad);
        lista.forEach(function (a) {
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
          var img = crear('image', { href: a.img, x: a.x - ancho / 2, y: a.y - alto / 2, width: ancho, height: alto, 'class': 'foto-astro' }, capa);
          img.setAttribute(a.id === 'sol' ? 'mask' : 'clip-path', 'url(#recorte-' + a.id + ')');
        });
      }
    };
  }

  window.MundoEspacio = {
    ASTROS: porAstro,
    NOTAS: NOTAS,
    MAPAS_SOLAR: MAPAS_SOLAR,
    escenaSolar: escenaSolar,
    CREDITO_SOLAR: 'Fotos: NASA, JPL, ESA, Hubble, SDO, Apolo 17, MESSENGER, New Horizons, Cassini y Voyager (dominio público)'
  };
})();
