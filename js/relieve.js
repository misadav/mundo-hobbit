// Mundo Hobbit - Relieve: cordilleras, desiertos, montañas más altas y volcanes famosos.
// Las cordilleras y los desiertos son zonas de Natural Earth (data/relieve.json, dominio público);
// las montañas y los volcanes son puntos con su longitud y latitud.
(function (raiz) {
  'use strict';

  // n: nombre, a: artículo, pl: plural, e: nombre corto que aparece en el mapa al responder,
  // ll: [longitud, latitud] para montañas y volcanes
  var LUGARES = {
    // ---------- Cordilleras ----------
    andes: { n: 'Andes', a: 'los', pl: true,
      nota: 'Son la cordillera más larga del mundo: recorren unos 7000 kilómetros por siete países de América del Sur.' },
    rocosas: { n: 'montañas Rocosas', a: 'las', pl: true, e: 'Rocosas',
      nota: 'Van desde Canadá hasta Nuevo México, en Estados Unidos, por casi 5000 kilómetros.' },
    apalaches: { n: 'Apalaches', a: 'los', pl: true,
      nota: 'Son montañas muy antiguas: se formaron hace más de 400 millones de años, antes que los dinosaurios.' },
    'sierra-madre-occ': { n: 'Sierra Madre Occidental', a: 'la', e: 'S. M. Occidental',
      nota: 'Recorre el oeste de México. En ella está la Barranca del Cobre, un sistema de cañones más grande que el Gran Cañón.' },
    'sierra-madre-or': { n: 'Sierra Madre Oriental', a: 'la', e: 'S. M. Oriental',
      nota: 'Recorre el este de México. Al pie de ella está la ciudad de Monterrey.' },
    alpes: { n: 'Alpes', a: 'los', pl: true,
      nota: 'Son las montañas más famosas de Europa. Pasan por ocho países, entre ellos Francia, Suiza, Italia y Austria.' },
    pirineos: { n: 'Pirineos', a: 'los', pl: true,
      nota: 'Separan España de Francia, y en medio de ellos está el pequeño país de Andorra.' },
    carpatos: { n: 'Cárpatos', a: 'los', pl: true,
      nota: 'Forman un gran arco en el centro de Europa. En su parte de Rumanía está Transilvania, la tierra de la leyenda de Drácula.' },
    urales: { n: 'montes Urales', a: 'los', pl: true, e: 'Urales',
      nota: 'Marcan la frontera entre Europa y Asia, en Rusia.' },
    caucaso: { n: 'Cáucaso', a: 'el',
      nota: 'Ahí está el Elbrus, la montaña más alta de Europa.' },
    escandinavos: { n: 'Alpes escandinavos', a: 'los', pl: true, e: 'Alpes escandinavos',
      nota: 'Recorren Noruega y Suecia. Junto a ellos están los famosos fiordos de Noruega.' },
    himalaya: { n: 'Himalaya', a: 'el',
      nota: 'Ahí están las montañas más altas del mundo, con el Everest a la cabeza. Su nombre quiere decir "morada de la nieve".' },
    karakorum: { n: 'Karakórum', a: 'el',
      nota: 'Ahí está el K2, la segunda montaña más alta del mundo.' },
    'tian-shan': { n: 'Tian Shan', a: 'el',
      nota: 'Su nombre quiere decir "montañas celestiales" en chino. Pasa por China, Kirguistán y Kazajistán.' },
    'hindu-kush': { n: 'Hindú Kush', a: 'el',
      nota: 'Recorre Afganistán y Pakistán, y tiene picos de más de 7000 metros.' },
    zagros: { n: 'montes Zagros', a: 'los', pl: true, e: 'Zagros',
      nota: 'Recorren Irán de norte a sur, por casi 1600 kilómetros.' },
    altai: { n: 'montes Altái', a: 'los', pl: true, e: 'Altái',
      nota: 'Ahí se juntan cuatro países: Rusia, China, Mongolia y Kazajistán.' },
    atlas: { n: 'Atlas', a: 'el',
      nota: 'Recorre Marruecos, Argelia y Túnez, y separa el mar Mediterráneo del desierto del Sahara.' },
    drakensberg: { n: 'Drakensberg', a: 'el',
      nota: 'Su nombre quiere decir "montaña del dragón". Está en Sudáfrica y Lesoto.' },
    'gran-divisoria': { n: 'Gran Cordillera Divisoria', a: 'la', e: 'Gran Cordillera Divisoria',
      nota: 'Es la cordillera más larga de Australia: recorre todo el este del país, por unos 3500 kilómetros.' },
    'alpes-sur': { n: 'Alpes del Sur', a: 'los', pl: true,
      nota: 'Están en Nueva Zelanda. Ahí se filmaron muchas escenas de El Señor de los Anillos y El Hobbit.' },

    // ---------- Desiertos ----------
    sahara: { n: 'Sahara', a: 'el',
      nota: 'Es el desierto cálido más grande del mundo: casi tan grande como todo Estados Unidos.' },
    gobi: { n: 'desierto de Gobi', a: 'el', e: 'Gobi',
      nota: 'Está en China y Mongolia. Es un desierto frío, y ahí se hallaron en 1923 los primeros huevos que se reconocieron como de dinosaurio.' },
    kalahari: { n: 'desierto de Kalahari', a: 'el', e: 'Kalahari',
      nota: 'Está en el sur de África, sobre todo en Botsuana. Ahí viven leones, jirafas y suricatos.' },
    namib: { n: 'desierto de Namib', a: 'el', e: 'Namib',
      nota: 'Está junto al mar, en Namibia. Se cree que es el desierto más antiguo del mundo, y tiene dunas de más de 300 metros.' },
    arabia: { n: 'desierto de Rub al-Jali', a: 'el', e: 'Rub al-Jali',
      nota: 'Está en la península arábiga. Su nombre quiere decir "el cuarto vacío" y es el mar de arena más grande del mundo.' },
    atacama: { n: 'desierto de Atacama', a: 'el', e: 'Atacama',
      nota: 'Está en Chile y es el desierto más seco del mundo: hay lugares donde pasan años sin una gota de lluvia.' },
    'gran-arenoso': { n: 'Gran Desierto Arenoso', a: 'el', e: 'Gran Desierto Arenoso',
      nota: 'Está en el noroeste de Australia y está cubierto de dunas rojas.' },
    'gran-victoria': { n: 'Gran Desierto de Victoria', a: 'el', e: 'Gran Desierto de Victoria',
      nota: 'Es el desierto más grande de Australia.' },
    thar: { n: 'desierto de Thar', a: 'el', e: 'Thar',
      nota: 'Está entre la India y Pakistán, y es uno de los desiertos donde vive más gente en el mundo.' },
    sirio: { n: 'desierto de Siria', a: 'el', e: 'Desierto de Siria',
      nota: 'Ocupa partes de Siria, Jordania, Irak y Arabia Saudita.' },
    karakum: { n: 'desierto de Karakum', a: 'el', e: 'Karakum',
      nota: 'Está en Turkmenistán. Ahí está la Puerta del Infierno, un cráter de gas que arde desde hace décadas, aunque hoy sus llamas ya son pequeñas.' },
    taklamakan: { n: 'desierto de Taklamakán', a: 'el', e: 'Taklamakán',
      nota: 'Está en el oeste de China. Por sus orillas pasaba la antigua Ruta de la Seda.' },
    sonora: { n: 'desierto de Sonora', a: 'el', e: 'Sonora',
      nota: 'Está entre México y Estados Unidos. Ahí vive el sahuaro, el cactus gigante que puede vivir más de 150 años.' },
    chihuahua: { n: 'desierto de Chihuahua', a: 'el', e: 'Chihuahua',
      nota: 'Está entre México y Estados Unidos, y es el desierto más grande de México.' },

    // ---------- Montañas más altas ----------
    everest: { n: 'Everest', a: 'el', ll: [86.925, 27.988],
      nota: 'Mide 8849 metros: es la montaña más alta del mundo. Está entre Nepal y China, en el Himalaya.' },
    k2: { n: 'K2', a: 'el', ll: [76.513, 35.881],
      nota: 'Mide 8611 metros y es la segunda más alta del mundo. Muchos alpinistas dicen que es más difícil de subir que el Everest.' },
    aconcagua: { n: 'Aconcagua', a: 'el', ll: [-70.011, -32.653],
      nota: 'Mide 6961 metros: es la montaña más alta de América y de todo el hemisferio sur. Está en Argentina.' },
    denali: { n: 'Denali', a: 'el', ll: [-151.007, 63.069],
      nota: 'Mide 6190 metros y es la más alta de América del Norte. Está en Alaska. En 2025 el gobierno de Estados Unidos volvió a llamarlo monte McKinley.' },
    kilimanjaro: { n: 'Kilimanjaro', a: 'el', ll: [37.356, -3.067],
      nota: 'Mide 5895 metros y es la más alta de África. Está en Tanzania y, aunque está cerca del ecuador, tiene nieve en la cima.' },
    elbrus: { n: 'Elbrus', a: 'el', ll: [42.439, 43.355],
      nota: 'Mide 5642 metros: es la montaña más alta de Europa. Está en Rusia, en el Cáucaso.' },
    'mont-blanc': { n: 'Mont Blanc', a: 'el', ll: [6.865, 45.833],
      nota: 'Mide unos 4800 metros y es la más alta de los Alpes. Su nombre quiere decir "monte blanco" en francés.' },
    kosciuszko: { n: 'monte Kosciuszko', a: 'el', ll: [148.263, -36.456], e: 'Kosciuszko',
      nota: 'Mide 2228 metros y es la montaña más alta de la Australia continental.' },
    chimborazo: { n: 'Chimborazo', a: 'el', ll: [-78.817, -1.469],
      nota: 'Está en Ecuador. Como la Tierra es más ancha en el ecuador, su cima es el punto más lejos del centro de la Tierra, más que el Everest.' },
    huascaran: { n: 'Huascarán', a: 'el', ll: [-77.604, -9.122],
      nota: 'Mide 6768 metros y es la montaña más alta de Perú.' },
    orizaba: { n: 'Pico de Orizaba', a: 'el', ll: [-97.268, 19.030],
      nota: 'Mide 5636 metros y es la montaña más alta de México. También es un volcán dormido.' },
    'mauna-kea': { n: 'Mauna Kea', a: 'el', ll: [-155.468, 19.821],
      nota: 'Está en Hawái. Si se mide desde el fondo del mar, llega a unos 10 000 metros: más que el Everest.' },

    // ---------- Volcanes famosos ----------
    fuji: { n: 'monte Fuji', a: 'el', ll: [138.727, 35.361], e: 'Fuji',
      nota: 'Es la montaña más alta de Japón y un volcán activo, pero tranquilo: su última erupción fue en 1707.' },
    vesubio: { n: 'Vesubio', a: 'el', ll: [14.426, 40.821],
      nota: 'Está junto a Nápoles, en Italia. En el año 79 hizo erupción y sepultó la ciudad de Pompeya.' },
    etna: { n: 'Etna', a: 'el', ll: [14.995, 37.751],
      nota: 'Está en la isla de Sicilia, en Italia. Es uno de los volcanes más activos del mundo: hizo erupción otra vez en 2026.' },
    kilauea: { n: 'Kilauea', a: 'el', ll: [-155.287, 19.421],
      nota: 'Está en Hawái y es uno de los volcanes más activos del mundo. En 2025 lanzó chorros de lava de más de 400 metros de alto.' },
    krakatoa: { n: 'Krakatoa', a: 'el', ll: [105.423, -6.102],
      nota: 'Está en Indonesia. Su gran erupción de 1883 se escuchó a casi 5000 kilómetros de distancia.' },
    popocatepetl: { n: 'Popocatépetl', a: 'el', ll: [-98.622, 19.023],
      nota: 'Está cerca de la Ciudad de México. Su nombre quiere decir "montaña que humea" en náhuatl.' },
    'santa-helena': { n: 'monte Santa Helena', a: 'el', ll: [-122.18, 46.191], e: 'Santa Helena',
      nota: 'Está en Estados Unidos. En 1980 explotó y perdió toda la punta de la montaña.' },
    cotopaxi: { n: 'Cotopaxi', a: 'el', ll: [-78.437, -0.677],
      nota: 'Está en Ecuador y es uno de los volcanes activos más altos del mundo, con nieve en la cima.' },
    arenal: { n: 'volcán Arenal', a: 'el', ll: [-84.703, 10.463], e: 'Arenal',
      nota: 'Está en Costa Rica y tiene forma de cono casi perfecto. Estuvo activo desde 1968 hasta 2010.' },
    teide: { n: 'Teide', a: 'el', ll: [-16.642, 28.272],
      nota: 'Está en la isla de Tenerife, en las islas Canarias. Es la montaña más alta de España.' },
    eyjafjallajokull: { n: 'Eyjafjallajökull', a: 'el', ll: [-19.613, 63.633],
      nota: 'Está en Islandia. En 2010 su nube de ceniza dejó sin vuelos a media Europa durante días.' },
    pinatubo: { n: 'monte Pinatubo', a: 'el', ll: [120.35, 15.13], e: 'Pinatubo',
      nota: 'Está en Filipinas. Su erupción de 1991 fue tan grande que enfrió un poco todo el planeta.' },
    tambora: { n: 'Tambora', a: 'el', ll: [118.0, -8.25],
      nota: 'Está en Indonesia. Su erupción de 1815 fue la más grande de la historia: al año siguiente casi no hubo verano.' },
    paricutin: { n: 'Paricutín', a: 'el', ll: [-102.251, 19.493],
      nota: 'Está en Michoacán, México. Nació en 1943 en medio de un campo de maíz, frente a un campesino.' },
    yellowstone: { n: 'supervolcán de Yellowstone', a: 'el', ll: [-110.59, 44.43], e: 'Yellowstone',
      nota: 'Está en Estados Unidos, debajo de un parque nacional. Su calor hace brotar géiseres como el Old Faithful.' },
    'ojos-salado': { n: 'Ojos del Salado', a: 'el', ll: [-68.541, -27.109],
      nota: 'Está entre Chile y Argentina. Es el volcán más alto del mundo: mide 6893 metros.' },
    villarrica: { n: 'volcán Villarrica', a: 'el', ll: [-71.939, -39.42], e: 'Villarrica',
      nota: 'Está en Chile, y a veces se ve un lago de lava dentro de su cráter.' }
  };
  Object.keys(LUGARES).forEach(function (id) {
    var l = LUGARES[id];
    l.id = id;
    if (!l.e) l.e = l.n.charAt(0).toUpperCase() + l.n.slice(1);
  });

  // ---------- Mapas de cada juego ----------
  // centro: longitud del centro; extension: [[lon oeste, lat sur], [lon este, lat norte]]
  var MUNDO = { centro: 11, extension: [[-169, -57], [191, 80]] };
  function mapa(id, nombre, descripcion, ids, zona) {
    var z = zona || MUNDO;
    return { id: id, nombre: nombre, descripcion: descripcion, ids: ids, centro: z.centro, extension: z.extension };
  }

  var TODAS_CORDILLERAS = ['andes', 'rocosas', 'apalaches', 'sierra-madre-occ', 'sierra-madre-or', 'alpes', 'pirineos',
    'carpatos', 'urales', 'caucaso', 'escandinavos', 'himalaya', 'karakorum', 'tian-shan', 'hindu-kush', 'zagros', 'altai',
    'atlas', 'drakensberg', 'gran-divisoria', 'alpes-sur'];
  var MAPAS_CORDILLERAS = [
    mapa('famosas', 'Las más famosas', 'Por todo el mundo',
      ['andes', 'rocosas', 'apalaches', 'alpes', 'urales', 'himalaya', 'atlas', 'gran-divisoria', 'caucaso', 'alpes-sur']),
    mapa('america', 'América', 'De Alaska a la Patagonia',
      ['andes', 'rocosas', 'apalaches', 'sierra-madre-occ', 'sierra-madre-or'],
      { centro: -90, extension: [[-168, -56], [-34, 70]] }),
    mapa('europa', 'Europa', 'Con los Urales y el Cáucaso',
      ['alpes', 'pirineos', 'carpatos', 'urales', 'caucaso', 'escandinavos'],
      { centro: 25, extension: [[-12, 34], [66, 71]] }),
    mapa('asia', 'Asia', 'Las montañas más altas del mundo',
      ['himalaya', 'karakorum', 'tian-shan', 'hindu-kush', 'zagros', 'altai', 'urales', 'caucaso'],
      { centro: 72, extension: [[36, 18], [108, 62]] }),
    mapa('todas', 'Todas', 'Por todo el mundo', TODAS_CORDILLERAS)
  ];

  var MAPAS_DESIERTOS = [
    mapa('famosos', 'Los más famosos', 'Por todo el mundo',
      ['sahara', 'gobi', 'atacama', 'kalahari', 'namib', 'arabia', 'gran-victoria', 'sonora']),
    mapa('todos', 'Todos', 'Por todo el mundo',
      ['sahara', 'gobi', 'kalahari', 'namib', 'arabia', 'atacama', 'gran-arenoso', 'gran-victoria', 'thar', 'sirio',
        'karakum', 'taklamakan', 'sonora', 'chihuahua'])
  ];

  var MAPAS_MONTANAS = [
    mapa('continentes', 'La más alta de cada continente', 'Una por continente, menos la Antártida',
      ['everest', 'aconcagua', 'denali', 'kilimanjaro', 'elbrus', 'kosciuszko']),
    mapa('todas', 'Todas', 'Las más altas y las más famosas',
      ['everest', 'k2', 'aconcagua', 'denali', 'kilimanjaro', 'elbrus', 'mont-blanc', 'kosciuszko', 'chimborazo',
        'huascaran', 'orizaba', 'mauna-kea'])
  ];

  var MAPAS_VOLCANES = [
    mapa('famosos', 'Los más famosos', 'Por todo el mundo',
      ['fuji', 'vesubio', 'kilauea', 'krakatoa', 'popocatepetl', 'santa-helena', 'cotopaxi', 'arenal', 'teide',
        'eyjafjallajokull']),
    mapa('todos', 'Todos', 'Por todo el mundo',
      ['fuji', 'vesubio', 'etna', 'kilauea', 'krakatoa', 'popocatepetl', 'santa-helena', 'cotopaxi', 'arenal', 'teide',
        'eyjafjallajokull', 'pinatubo', 'tambora', 'paricutin', 'yellowstone', 'ojos-salado', 'villarrica'])
  ];

  // ---------- Datos ----------
  var tierra = null, fronteras = null, zonas = {}, carga = null;
  function cargar() {
    if (!carga) {
      carga = Promise.all([
        fetch('data/mundo.json?v=26').then(function (r) { if (!r.ok) throw new Error('mundo'); return r.json(); }),
        fetch('data/relieve.json?v=18').then(function (r) { if (!r.ok) throw new Error('relieve'); return r.json(); })
      ]).then(function (res) {
        var topo = res[0];
        tierra = topojson.merge(topo, topo.objects.paises.geometries);
        fronteras = topojson.mesh(topo, topo.objects.paises, function (a, b) { return a !== b; });
        res[1].features.forEach(function (f) { zonas[f.id] = f; });
      });
      carga.catch(function () { carga = null; });
    }
    return carga;
  }

  // Borde de la zona que se muestra, con puntos cada 2 grados para que la proyección curva quepa entera
  function borde(ext) {
    var o = ext[0][0], s = ext[0][1], e = ext[1][0], n = ext[1][1], pts = [], x, y;
    for (x = o; x <= e; x += 2) { pts.push([x, s]); pts.push([x, n]); }
    for (y = s; y <= n; y += 2) { pts.push([o, y]); pts.push([e, y]); }
    pts.push([e, s], [e, n]);
    return { type: 'MultiPoint', coordinates: pts };
  }

  // razon: alto / ancho del espacio para el mapa (mayor que 1 con el celular de pie)
  function escena(cfg, razon) {
    var d3 = raiz.d3;
    var W = 1600, margen = 18;
    var area = borde(cfg.extension);
    // con el celular de pie se usa Mercator, que es más alto y deja ver más grandes las zonas apretadas
    var alto = razon >= 0.8;
    var base = function () { return (alto ? d3.geoMercator() : d3.geoNaturalEarth1()).rotate([-cfg.centro, 0]); };
    var prueba = base().fitWidth(1000, area);
    var b = d3.geoPath(prueba).bounds(area);
    var H = Math.round(Math.min(alto ? 2000 : 1000, Math.max(560, W * (b[1][1] - b[0][1]) / (b[1][0] - b[0][0]))));
    var proy = base().fitExtent([[margen, margen], [W - margen, H - margen]], area);
    proy.clipExtent([[-W, -H], [2 * W, 2 * H]]); // se dibuja también lo de alrededor, para que no se vea un corte recto
    var ruta = d3.geoPath(proy);

    var formas = [], toques = [], puntos = [], etiquetas = [];
    cfg.ids.forEach(function (id) {
      var l = LUGARES[id];
      if (l.ll) {
        var p = proy(l.ll);
        puntos.push({ id: id, x: p[0], y: p[1] });
        etiquetas.push({ id: id, x: p[0], y: p[1] - 15, py: p[1], texto: l.e });
        return;
      }
      var f = zonas[id];
      var tipo = TODAS_CORDILLERAS.indexOf(id) !== -1 ? 'cordillera' : 'desierto';
      var d = ruta(f);
      toques.push({ id: id, d: d, clase: 'toque-relieve' });
      formas.push({ id: id, d: d, clase: 'zona-relieve ' + tipo });
      // el nombre va en el centro de su parte más grande
      var mayor = f.geometry.coordinates.map(function (pol) { return { type: 'Polygon', coordinates: pol }; })
        .reduce(function (m, g) { return ruta.area(g) > ruta.area(m) ? g : m; });
      var c = ruta.centroid(mayor), bb = ruta.bounds(f);
      // las zonas muy chicas llevan además un punto, para poder tocarlas
      if ((bb[1][0] - bb[0][0]) * (bb[1][1] - bb[0][1]) < 600) {
        puntos.push({ id: id, x: c[0], y: c[1] });
        etiquetas.push({ id: id, x: c[0], y: c[1] - 15, py: c[1], texto: l.e });
      } else {
        etiquetas.push({ id: id, x: c[0], y: c[1] + 7, texto: l.e });
      }
    });

    var esDePuntos = cfg.ids.some(function (id) { return LUGARES[id].ll; });
    return {
      W: W, H: H, jugables: cfg.ids.slice(), radioPunto: 7, zoomMax: 12,
      zonas: [{ paths: [], cajas: [], puntos: puntos, formas: toques.concat(formas), etiquetas: etiquetas }],
      decoracion: function (capa, crear) {
        crear('path', { d: ruta(tierra), 'class': 'tierra-relieve' }, capa);
        crear('path', { d: ruta(fronteras), 'class': 'fronteras-relieve' }, capa);
        // en montañas y volcanes se ven las cordilleras de fondo, como guía
        if (esDePuntos) {
          TODAS_CORDILLERAS.forEach(function (id) {
            if (zonas[id]) crear('path', { d: ruta(zonas[id]), 'class': 'cordillera-fondo' }, capa);
          });
        }
      }
    };
  }

  raiz.MundoRelieve = {
    LUGARES: LUGARES,
    MAPAS_CORDILLERAS: MAPAS_CORDILLERAS,
    MAPAS_DESIERTOS: MAPAS_DESIERTOS,
    MAPAS_MONTANAS: MAPAS_MONTANAS,
    MAPAS_VOLCANES: MAPAS_VOLCANES,
    cargar: cargar,
    escena: escena,
    CREDITO: 'Mapa: Natural Earth (dominio público)'
  };
})(window);
