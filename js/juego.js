// Mundo Hobbit - lógica del juego: pantallas, mapa con zoom, preguntas, puntaje y récords.
(function () {
  'use strict';

  var CARGA = window.MundoCarga;
  var TOQUES = window.MundoToques;
  var SONIDO = window.MundoSonido || { reproducir: function () {}, detener: function () {} };
  var MAPAS = window.MundoMapas.MAPAS;
  var MAPAS_AGUA = window.MundoMapas.MAPAS_AGUA;
  var SIEMPRE_PUNTO = window.MundoMapas.SIEMPRE_PUNTO;
  var construirMapa = window.MundoGeometria.construirMapa;
  var CAP = window.MundoCapitales;
  var ESP = window.MundoEspacio;
  var LUNA = window.MundoLuna;
  var REL = window.MundoRelieve;
  var BAN = window.MundoBanderas;
  var CR = window.MundoCostaRica;
  var CLAVE_RECORDS = 'mundoHobbit.records.v1';
  var CLAVE_MODO = 'mundoHobbit.modo.v1';
  var INTENTOS = 3;
  var NS = 'http://www.w3.org/2000/svg';

  var $ = function (id) { return document.getElementById(id); };

  // ---------- Datos del mapa ----------
  var coleccion = null;     // países (GeoJSON)
  var topoMundo = null;     // países (TopoJSON), para armar la tierra del modo del agua
  var nombres = {};         // id -> nombre en español
  var articulos = {};       // id -> 'el' o 'la' (solo para el agua)
  var cargaDatos = null;
  var aguas = null;         // océanos, mares y golfos (GeoJSON)
  var fondoAgua = null;     // tierra y líneas entre mares, que se dibujan encima
  var cargaAgua = null;

  function cargarDatos() {
    if (!cargaDatos) {
      cargaDatos = CARGA.json('data/mundo.json?v=26')
        .then(function (topo) {
          topoMundo = topo;
          coleccion = topojson.feature(topo, topo.objects.paises);
          coleccion.features.forEach(function (f) { nombres[f.id] = f.properties.n; continente[f.id] = f.properties.c; });
          return coleccion;
        }).catch(function (error) { cargaDatos = null; throw error; });
    }
    return cargaDatos;
  }

  function cargarAgua() {
    if (!cargaAgua) {
      cargaAgua = Promise.all([cargarDatos(), CARGA.json('data/agua.json')]).then(function (res) {
        var topo = res[1];
        aguas = topojson.feature(topo, topo.objects.aguas);
        aguas.features.forEach(function (f) { nombres[f.id] = f.properties.n; articulos[f.id] = f.properties.a; });
        var tierra = { type: 'Feature', properties: {}, geometry: topojson.merge(topoMundo, topoMundo.objects.paises.geometries) };
        var bordes = topojson.mesh(topo, topo.objects.aguas, function (a, b) { return a !== b; });
        // la Antártida solo se dibuja en los mapas del mundo (en los otros se deforma en la orilla)
        fondoAgua = {
          conAntartida: { tierra: { type: 'FeatureCollection', features: [tierra].concat(topojson.feature(topo, topo.objects.antartida).features) }, bordes: bordes },
          sinAntartida: { tierra: tierra, bordes: bordes }
        };
        return aguas;
      });
      cargaAgua = cargaAgua.catch(function (error) { cargaAgua = null; throw error; });
    }
    return cargaAgua;
  }

  var continente = {};       // id -> continente
  function nombreDe(id) { return nombres[id] || CR.nombres[id] || ''; }
  function capitalDe(id) { return CAP.CAPITALES[id] || ''; }

  // ---------- Modos de juego ----------
  // Cada juego usa el mismo mapa, zoom, 3 intentos y récords; solo cambian la pregunta y cómo se responde.
  //   respuesta: 'mapa' (se toca el país) o 'botones' (se elige entre cuatro opciones)
  var MODOS = [
    { id: 'paises', nombre: 'Países', descripcion: 'Te digo un país y lo buscas en el mapa.', juego: 'paises' },
    {
      id: 'capitales', nombre: 'Capitales', descripcion: 'Aprende la capital de cada país.',
      pregunta: '¿Cómo quieres jugar las capitales?',
      variantes: [
        { id: 'capitales-buscar', nombre: 'Busca el país', descripcion: 'Te digo una capital y tocas su país en el mapa.' },
        { id: 'capitales-elegir', nombre: 'Elige la capital', descripcion: 'Te marco un país en azul y eliges su capital entre cuatro botones.' }
      ]
    },
    { id: 'banderas', nombre: 'Banderas', descripcion: 'Te digo un país y tocas su bandera entre muchas.', juego: 'banderas' },
    {
      id: 'costarica', nombre: 'Costa Rica', descripcion: 'Provincias, cantones, volcanes y parques nacionales.',
      pregunta: '¿Qué quieres buscar?',
      variantes: [
        { id: 'cr-provincias', nombre: 'Provincias', descripcion: 'Te digo una provincia y la tocas en el mapa.' },
        { id: 'cr-cantones', nombre: 'Cantones', descripcion: 'Te digo un cantón y lo tocas en el mapa: los 84 juntos o por provincia.' },
        { id: 'cr-volcanes', nombre: 'Volcanes', descripcion: 'Te digo un volcán y tocas su punto en el mapa.' },
        { id: 'cr-parques', nombre: 'Parques nacionales', descripcion: 'Te digo un parque nacional y tocas su punto en el mapa.' }
      ]
    },
    {
      id: 'agua', nombre: 'Agua del mundo', descripcion: 'Océanos, mares y golfos. Pronto, más.',
      pregunta: '¿Qué quieres buscar?',
      variantes: [
        { id: 'mares-oceanos', nombre: 'Mares y océanos', descripcion: 'Te digo un océano, un mar o un golfo y lo tocas en el mapa.' }
      ]
    },
    {
      id: 'relieve', nombre: 'Relieve', descripcion: 'Cordilleras, desiertos, las montañas más altas y volcanes famosos.',
      pregunta: '¿Qué quieres buscar?',
      variantes: [
        { id: 'cordilleras', nombre: 'Cordilleras', descripcion: 'Te digo una cordillera y la tocas en el mapa.' },
        { id: 'desiertos', nombre: 'Desiertos', descripcion: 'Te digo un desierto y lo tocas en el mapa.' },
        { id: 'montanas', nombre: 'Montañas más altas', descripcion: 'Te digo una montaña y tocas su punto en el mapa.' },
        { id: 'volcanes', nombre: 'Volcanes famosos', descripcion: 'Te digo un volcán y tocas su punto en el mapa.' }
      ]
    },
    {
      id: 'espacio', nombre: 'Espacio', descripcion: 'Planetas, estrellas, constelaciones y galaxias, con fotos reales.',
      pregunta: '¿Qué quieres buscar?',
      variantes: [
        { id: 'sistema-solar', nombre: 'Sistema solar', descripcion: 'Te digo un planeta o una luna y lo tocas en la foto.' },
        { id: 'luna', nombre: 'La Luna', descripcion: 'Te digo un cráter o un mar de la Luna y lo tocas en la foto.' },
        { id: 'constelaciones', nombre: 'Constelaciones', descripcion: 'Te digo una constelación y la tocas en el cielo.' },
        { id: 'estrellas', nombre: 'Estrellas brillantes', descripcion: 'Te digo una estrella famosa y la tocas en el cielo.' },
        { id: 'galaxias', nombre: 'Galaxias y nebulosas', descripcion: 'Te muestro una foto real y eliges qué es entre cuatro botones.' }
      ]
    }
  ];

  // Espacio: nombre con artículo ("el Sol", "Júpiter") y dato curioso al acertar
  function astroCon(id) { var a = ESP.ASTROS[id]; return a ? (a.a ? a.a + ' ' : '') + a.n : ''; }
  function astroNegrita(id) { var a = ESP.ASTROS[id]; return a ? (a.a ? a.a + ' ' : '') + negrita(a.n) : ''; }
  function esSon(id) { var a = ESP.ASTROS[id]; return a && a.pl ? 'son' : 'es'; }
  function notaEspacio(id) { return ESP.NOTAS[id] ? texto(ESP.NOTAS[id]) : ''; }

  // Relieve: nombre con artículo ("los Andes", "el Everest") y dato curioso al acertar
  function lugarCon(id) { var l = REL.LUGARES[id]; return l ? l.a + ' ' + l.n : ''; }
  function lugarNegrita(id) { var l = REL.LUGARES[id]; return l ? l.a + ' ' + negrita(l.n) : ''; }
  function esoEs(id) { return REL.LUGARES[id] && REL.LUGARES[id].pl ? 'Esos son ' : 'Eso es '; }
  function notaRelieve(id) { return REL.LUGARES[id] && REL.LUGARES[id].nota ? texto(REL.LUGARES[id].nota) : ''; }
  function juegoRelieve(titulo, unidad, mapas, todos) {
    return {
      titulo: titulo, respuesta: 'mapa', etiqueta: 'Busca:', unidad: unidad,
      mapas: mapas, escena: REL.escena, cargar: REL.cargar, credito: REL.CREDITO, clase: 'modo-relieve',
      pregunta: function (id) { return mayuscula(lugarCon(id)); },
      dato: notaRelieve,
      acierto: function (id) { return '¡Muy bien! ' + esoEs(id) + lugarNegrita(id) + '.'; },
      fallo: function (id, buscado, quedan) { return esoEs(id) + lugarNegrita(id) + '. ' + quedanTexto(quedan); },
      revelar: function (buscado, ultimo) {
        var esta = REL.LUGARES[buscado].pl ? ' están' : ' está';
        return esoEs(ultimo) + lugarNegrita(ultimo) + '. ' + mayuscula(lugarNegrita(buscado)) + esta + ' aquí, en rojo.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ' + todos);
      }
    };
  }

  // Datos curiosos que se muestran al acertar en el modo del agua
  var NOTAS_AGUA = {
    pacifico: 'es el océano más grande y más profundo del mundo',
    atlantico: 'es el segundo océano más grande; Colón lo cruzó en 1492',
    indico: 'es el océano más cálido del mundo',
    artico: 'es el océano más pequeño, y siempre tiene una parte cubierta de hielo',
    antartico: 'también se llama océano Austral, y rodea el continente más frío del mundo',
    mediterraneo: 'debe su nombre a que está «en medio de las tierras»',
    caribe: 'debe su nombre a un pueblo indígena de la región',
    rojo: 'es uno de los mares más salados del mundo',
    negro: 'casi no tiene oxígeno en lo profundo, y por eso allí se conservan barcos de hace miles de años',
    baltico: 'tiene agua poco salada porque le llegan muchísimos ríos',
    caspio: 'no se conecta con ningún océano: muchos lo consideran el lago más grande del mundo',
    amarillo: 'debe su nombre al color de la arena que le traen los ríos',
    bering: 'separa Asia de América; en la era del hielo aquí había un puente de tierra entre los dos',
    coral: 'tiene el arrecife más grande del mundo, en la costa de Australia',
    mexico: 'guarda bajo su fondo parte del cráter del asteroide que acabó con los dinosaurios',
    persico: 'tiene bajo sus aguas y sus orillas una de las mayores reservas de petróleo del mundo',
    california: 'es tan rico en vida marina que Jacques Cousteau lo llamó «el acuario del mundo»',
    guinea: 'es donde se cruzan la línea del ecuador y el meridiano de Greenwich',
    vizcaya: 'es famoso por sus olas grandes y sus tormentas',
    bengala: 'es la bahía más grande del mundo',
    hudson: 'lleva el nombre de un explorador inglés y pasa gran parte del año congelada',
    plata: 'llega a medir unos 220 kilómetros de ancho; muchos lo consideran el río más ancho del mundo',
    norte: 'cubre una tierra hundida donde hace miles de años vivía gente; los barcos de pesca todavía sacan huesos de mamut',
    arabigo: 'es el mar de los monzones: sus vientos cambian de rumbo cada medio año, y los antiguos marineros los usaban para ir y volver',
    'china-meridional': 'tiene el Hoyo del Dragón, un pozo submarino de 300 metros, uno de los más profundos del mundo',
    'china-oriental': 'tiene medusas gigantes, que llegan a medir 2 metros y a pesar 200 kilos',
    japon: 'casi no tiene mareas, y en primavera miles de calamares luciérnaga iluminan de azul una de sus bahías',
    ojotsk: 'es el mar más cercano al ecuador que se cubre de hielo cada invierno',
    tasmania: 'es el que sus vecinos llaman en broma «la Zanja», aunque mide unos 2000 kilómetros de ancho',
    alaska: 'tuvo la ola más alta que se ha registrado: en 1958 arrasó árboles hasta 524 metros de altura',
    aden: 'se ensancha cerca de un centímetro y medio cada año, porque dos placas de la Tierra se están separando'
  };
  var DATOS = window.MundoDatos || { PAISES: {}, CAPITALES: {} };
  function notaPais(id) { return DATOS.PAISES[id] ? texto(DATOS.PAISES[id]) : ''; }
  function notaCapital(id) { return DATOS.CAPITALES[id] ? texto(DATOS.CAPITALES[id]) : ''; }
  function notaBandera(id) { return BAN.NOTAS[id] ? texto(BAN.NOTAS[id]) : ''; }
  function notaCR(id) { return CR.NOTAS[id] ? texto(CR.NOTAS[id]) : CR.LUGARES[id] && CR.LUGARES[id].nota ? texto(CR.LUGARES[id].nota) : ''; }
  function conArticulo(id) { return articulos[id] ? articulos[id] + ' ' : ''; }
  function mayuscula(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; }
  // sin el nombre del lugar, porque el dato sale mientras se busca
  function notaAgua(id) { return NOTAS_AGUA[id] ? mayuscula(texto(NOTAS_AGUA[id])) + '.' : ''; }

  function conNota(id) {
    var n = CAP.NOTAS[id];
    return n ? ' (' + texto(n) + ')' : '';
  }
  function quedanTexto(quedan) {
    return 'Te ' + (quedan === 1 ? 'queda 1 intento' : 'quedan ' + quedan + ' intentos') + '.';
  }

  function nombreCR(id) { return CR.LUGARES[id] ? CR.LUGARES[id].n : nombreDe(id); }
  function juegoCR(titulo, unidad, etiqueta, mapas, escena, esEse, elLugar, todos) {
    return {
      titulo: titulo, respuesta: 'mapa', etiqueta: etiqueta, unidad: unidad, mapas: mapas,
      cargar: CR.cargar, escena: escena, clase: escena === CR.escenaPuntos ? 'modo-relieve' : '',
      pregunta: nombreCR,
      dato: notaCR,
      acierto: function (id) { return '¡Muy bien! ' + esEse(id) + '.'; },
      fallo: function (id, buscado, quedan) { return esEse(id) + '. ' + quedanTexto(quedan); },
      revelar: function (buscado, ultimo) {
        return esEse(ultimo) + '. ' + mayuscula(elLugar) + ' ' + negrita(nombreCR(buscado)) + ' está aquí, en rojo.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + ' ' + unidad + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ' + todos);
      }
    };
  }

  var JUEGOS = {
    cordilleras: juegoRelieve('Cordilleras', 'cordilleras', REL.MAPAS_CORDILLERAS, '¡Todas!'),
    desiertos: juegoRelieve('Desiertos', 'desiertos', REL.MAPAS_DESIERTOS, '¡Todos!'),
    montanas: juegoRelieve('Montañas más altas', 'montañas', REL.MAPAS_MONTANAS, '¡Todas!'),
    volcanes: juegoRelieve('Volcanes famosos', 'volcanes', REL.MAPAS_VOLCANES, '¡Todos!'),
    paises: {
      titulo: 'Países', respuesta: 'mapa', etiqueta: 'Busca:', unidad: 'países',
      pregunta: function (id) { return nombreDe(id); },
      dato: notaPais,
      acierto: function (id) { return '¡Muy bien! Eso es ' + negrita(nombreDe(id)) + '.'; },
      fallo: function (id, buscado, quedan) { return 'Eso es ' + negrita(nombreDe(id)) + '. ' + quedanTexto(quedan); },
      revelar: function (buscado, ultimo) {
        return 'Eso es ' + negrita(nombreDe(ultimo)) + '. ' + negrita(nombreDe(buscado)) + ' está aquí, en rojo.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + ' países' + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todos!');
      }
    },
    'capitales-buscar': {
      titulo: 'Capitales: busca el país', respuesta: 'mapa', etiqueta: 'Busca el país de:', unidad: 'capitales',
      pregunta: function (id) { return capitalDe(id); },
      dato: notaCapital, respuestaTexto: nombreDe, // el dato no se muestra antes si dice el nombre del país
      acierto: function (id) {
        return '¡Muy bien! ' + negrita(capitalDe(id)) + ' es la capital de ' + negrita(nombreDe(id)) + conNota(id) + '.';
      },
      fallo: function (id, buscado, quedan) {
        return 'Eso es ' + negrita(nombreDe(id)) + ', su capital es ' + texto(capitalDe(id)) + '. ' + quedanTexto(quedan);
      },
      revelar: function (buscado, ultimo) {
        return 'Eso es ' + negrita(nombreDe(ultimo)) + '. ' + negrita(capitalDe(buscado)) + ' es la capital de ' +
          negrita(nombreDe(buscado)) + ', marcado en rojo.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + ' países' + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todos!');
      }
    },
    'capitales-elegir': {
      titulo: 'Capitales: elige la capital', respuesta: 'botones', etiqueta: 'Elige la capital de:', unidad: 'capitales',
      opcionesArriba: true, // los botones van arriba del mapa, justo debajo del título, para que se vean
      pregunta: function (id) { return nombreDe(id); },
      // el dato de la capital sale desde que se pregunta (sin decir su nombre); si no hay, el del país
      dato: function (id) {
        var c = notaCapital(id);
        return c && sinAcentos(c).indexOf(sinAcentos(capitalDe(id))) === -1 ? c : notaPais(id);
      },
      respuestaTexto: capitalDe,
      acierto: function (id) {
        return '¡Muy bien! ' + negrita(capitalDe(id)) + ' es la capital de ' + negrita(nombreDe(id)) + conNota(id) + '.';
      },
      fallo: function (id, buscado, quedan) {
        return 'No, ' + texto(capitalDe(id)) + ' es la capital de ' + negrita(nombreDe(id)) + '. ' + quedanTexto(quedan);
      },
      revelar: function (buscado, ultimo) {
        return 'No, ' + texto(capitalDe(ultimo)) + ' es la capital de ' + texto(nombreDe(ultimo)) + '. La capital de ' +
          negrita(nombreDe(buscado)) + ' es ' + negrita(capitalDe(buscado)) + conNota(buscado) + '.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Acertaste ' + bien + ' de ' + total + ' capitales' + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todas!');
      }
    },
    'banderas': {
      titulo: 'Banderas', respuesta: 'botones', rejilla: true, etiqueta: 'Busca la bandera de:', unidad: 'banderas',
      cargar: cargarDatos, esperaRevelar: 3600, credito: BAN.CREDITO,
      escena: function (cfg) {
        var ids = coleccion.features.filter(function (f) { return f.properties.p && cfg.paises(f.properties); }).map(function (f) { return f.id; });
        return { W: 100, H: 100, zonas: [], jugables: ids, radioPunto: 6 };
      },
      descripcionMapa: function (cfg) { return cfg.id === 'mundo' ? 'Todos los países, en grupos de unas 30 banderas' : cfg.descripcion; },
      pregunta: function (id) { return nombreDe(id); },
      // el dato de la bandera sale desde el inicio; da pistas, y está bien así (pedido de Misa)
      dato: notaBandera,
      acierto: function (id) { return '¡Muy bien! Esa es la bandera de ' + negrita(nombreDe(id)) + '.'; },
      fallo: function (id, buscado, quedan) { return 'Esa es la bandera de ' + negrita(nombreDe(id)) + '. ' + quedanTexto(quedan); },
      revelar: function (buscado, ultimo) {
        return 'Esa es la bandera de ' + negrita(nombreDe(ultimo)) + '. La de ' + negrita(nombreDe(buscado)) + ' es la que está resaltada.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + ' banderas' + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todas!');
      }
    },
    'cr-provincias': juegoCR('Costa Rica: provincias', 'provincias', 'Busca la provincia:', CR.MAPAS_PROVINCIAS, CR.escenaZonas,
      function (id) { return 'Esa es la provincia de ' + negrita(nombreDe(id)); }, 'la provincia', '¡Todas!'),
    'cr-cantones': juegoCR('Costa Rica: cantones', 'cantones', 'Busca el cantón:', CR.MAPAS_CANTONES, CR.escenaZonas,
      function (id) { return 'Ese es el cantón de ' + negrita(nombreDe(id)); }, 'el cantón', '¡Todos!'),
    'cr-volcanes': juegoCR('Costa Rica: volcanes', 'volcanes', 'Busca el volcán:', CR.MAPAS_VOLCANES, CR.escenaPuntos,
      function (id) { return 'Ese es el volcán ' + negrita(CR.LUGARES[id].n); }, 'el volcán', '¡Todos!'),
    'cr-parques': juegoCR('Costa Rica: parques nacionales', 'parques', 'Busca el parque nacional:', CR.MAPAS_PARQUES, CR.escenaPuntos,
      function (id) { return 'Ese es el parque nacional ' + negrita(CR.LUGARES[id].n); }, 'el parque', '¡Todos!'),
    'mares-oceanos': {
      titulo: 'Mares y océanos', respuesta: 'mapa', etiqueta: 'Busca:', unidad: 'mares y océanos',
      datos: 'agua', mapas: MAPAS_AGUA,
      pregunta: function (id) { return mayuscula(nombreDe(id)); },
      dato: notaAgua, respuestaTexto: nombreDe,
      acierto: function (id) { return '¡Muy bien! Eso es ' + conArticulo(id) + negrita(nombreDe(id)) + '.'; },
      fallo: function (id, buscado, quedan) { return 'Eso es ' + conArticulo(id) + negrita(nombreDe(id)) + '. ' + quedanTexto(quedan); },
      revelar: function (buscado, ultimo) {
        return 'Eso es ' + conArticulo(ultimo) + negrita(nombreDe(ultimo)) + '. ' + mayuscula(conArticulo(buscado)) +
          negrita(nombreDe(buscado)) + ' está aquí, en rojo.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todos!');
      }
    },
    'sistema-solar': {
      titulo: 'Sistema solar', respuesta: 'mapa', etiqueta: 'Busca:', unidad: 'astros',
      mapas: ESP.MAPAS_SOLAR, escena: ESP.escenaSolar, cargarFotos: ESP.cargarFotos, credito: ESP.CREDITO_SOLAR, clase: 'modo-espacio',
      pregunta: function (id) { return mayuscula(astroCon(id)); },
      dato: notaEspacio,
      acierto: function (id) { return '¡Muy bien! Eso es ' + astroNegrita(id) + '.'; },
      fallo: function (id, buscado, quedan) { return 'Eso es ' + astroNegrita(id) + '. ' + quedanTexto(quedan); },
      revelar: function (buscado, ultimo) {
        return 'Eso es ' + astroNegrita(ultimo) + '. ' + mayuscula(astroNegrita(buscado)) + ' está aquí, en rojo.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todos!');
      }
    },
    'luna': {
      titulo: 'La Luna', respuesta: 'mapa', etiqueta: 'Busca:', unidad: 'lugares',
      mapas: LUNA.MAPAS, escena: LUNA.escena, cargarFotos: LUNA.cargarFoto, credito: LUNA.CREDITO, clase: 'modo-espacio',
      pregunta: function (id) { return mayuscula(astroCon(id)); },
      dato: notaEspacio,
      acierto: function (id) { return '¡Muy bien! Eso es ' + astroNegrita(id) + '.'; },
      fallo: function (id, buscado, quedan) { return 'Eso es ' + astroNegrita(id) + '. ' + quedanTexto(quedan); },
      revelar: function (buscado, ultimo) {
        return 'Eso es ' + astroNegrita(ultimo) + '. ' + mayuscula(astroNegrita(buscado)) + ' está aquí, en rojo.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todos!');
      }
    },
    'constelaciones': {
      titulo: 'Constelaciones', respuesta: 'mapa', etiqueta: 'Busca:', unidad: 'constelaciones',
      mapas: ESP.MAPAS_CONST, escena: ESP.escenaConstelaciones, cargar: ESP.cargarCielo, credito: ESP.CREDITO_CIELO, clase: 'modo-espacio',
      pregunta: function (id) { return mayuscula(astroCon(id)); },
      dato: notaEspacio,
      acierto: function (id) { return '¡Muy bien! Eso es ' + astroNegrita(id) + '.'; },
      fallo: function (id, buscado, quedan) { return 'Eso es ' + astroNegrita(id) + '. ' + quedanTexto(quedan); },
      revelar: function (buscado, ultimo) {
        return 'Eso es ' + astroNegrita(ultimo) + '. ' + mayuscula(astroNegrita(buscado)) + ' está aquí, en rojo.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todas!');
      }
    },
    'estrellas': {
      titulo: 'Estrellas brillantes', respuesta: 'mapa', etiqueta: 'Busca:', unidad: 'estrellas',
      mapas: ESP.MAPAS_ESTRELLAS, escena: ESP.escenaEstrellas, cargar: ESP.cargarCielo, credito: ESP.CREDITO_CIELO, clase: 'modo-espacio',
      pregunta: function (id) { return mayuscula(astroCon(id)); },
      dato: notaEspacio,
      acierto: function (id) { return '¡Muy bien! Eso es ' + astroNegrita(id) + '.'; },
      fallo: function (id, buscado, quedan) { return 'Eso es ' + astroNegrita(id) + '. ' + quedanTexto(quedan); },
      revelar: function (buscado, ultimo) {
        return 'Eso es ' + astroNegrita(ultimo) + '. ' + mayuscula(astroNegrita(buscado)) + ' está aquí, en rojo.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todas!');
      }
    },
    'galaxias': {
      titulo: 'Galaxias y nebulosas', respuesta: 'botones', etiqueta: 'Mira la foto:', unidad: 'fotos',
      opcionesArriba: true,
      mapas: ESP.MAPAS_GALAXIAS, escena: ESP.escenaGalaxias, cargarFotos: ESP.cargarFotos, esperaRevelar: 5500, clase: 'modo-espacio',
      repasoEnLista: true,
      opciones: ESP.opcionesGalaxia, textoOpcion: function (id) { return ESP.ASTROS[id].n; }, alPreguntar: ESP.mostrarGalaxia,
      pregunta: function () { return '¿Qué es?'; },
      // el dato de cada foto está escrito para no decir qué es, así que sale desde el inicio
      dato: notaEspacio, respuestaTexto: function (id) { return ESP.ASTROS[id].n; },
      acierto: function (id) { return '¡Muy bien! ' + mayuscula(esSon(id)) + ' ' + astroNegrita(id) + '.'; },
      fallo: function (id, buscado, quedan) { return 'No, no ' + esSon(id) + ' ' + texto(astroCon(id)) + '. ' + quedanTexto(quedan); },
      revelar: function (buscado, ultimo) {
        return 'No, no ' + esSon(ultimo) + ' ' + texto(astroCon(ultimo)) + '. ' + mayuscula(esSon(buscado)) + ' ' + astroNegrita(buscado) + '.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Acertaste ' + bien + ' de ' + total + ' fotos' + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todas!');
      }
    }
  };

  // modo elegido en la pantalla de inicio (se recuerda en este navegador)
  var eleccion = leerEleccion();
  function leerEleccion() {
    var e = null;
    try { e = JSON.parse(localStorage.getItem(CLAVE_MODO)); } catch (err) { /* nada */ }
    if (!e || !buscarModo(e.modo)) e = { modo: 'paises' };
    if (!e.variantes) e.variantes = {};
    if (e.variante && !e.variantes.capitales) e.variantes.capitales = e.variante; // versión anterior
    return e;
  }
  function guardarEleccion() {
    try { localStorage.setItem(CLAVE_MODO, JSON.stringify(eleccion)); } catch (err) { /* nada */ }
  }
  function buscarModo(id) { return MODOS.find(function (m) { return m.id === id; }); }
  function juegoElegido() {
    var m = buscarModo(eleccion.modo);
    if (!m.variantes) return m.juego;
    var v = eleccion.variantes[m.id];
    return m.variantes.some(function (x) { return x.id === v; }) ? v : m.variantes[0].id;
  }
  function claveRecord(juegoId, mapaId) { return juegoId === 'paises' ? mapaId : juegoId + ':' + mapaId; }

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
  function contarPaises(cfg, col) {
    if (!col) return null;
    return col.features.filter(function (f) { return f.properties.p && cfg.paises(f.properties); }).length;
  }

  function tarjetaOpcion(nombre, descripcion, elegida, alTocar, icono) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tarjeta-modo' + (elegida ? ' elegida' : '');
    b.setAttribute('aria-pressed', elegida ? 'true' : 'false');
    b.innerHTML = '<span class="nombre"></span><span class="detalle"></span><span class="marca">✓ Elegido</span>';
    if (icono) {
      var insignia = document.createElement('span');
      insignia.className = 'modo-icono';
      insignia.setAttribute('aria-hidden', 'true');
      insignia.classList.add('arte-' + icono);
      b.insertBefore(insignia, b.firstChild);
    }
    b.querySelector('.nombre').textContent = nombre;
    b.querySelector('.detalle').textContent = descripcion;
    b.addEventListener('click', alTocar);
    return b;
  }

  // En el celular el paso siguiente queda más abajo: al elegir, la página baja sola hasta él
  function bajarA(id) {
    if (!pantallaChica()) return;
    var y = $(id).getBoundingClientRect().top + window.pageYOffset - 8;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }

  function pintarModos() {
    var lista = $('lista-modos');
    lista.innerHTML = '';
    MODOS.forEach(function (m) {
      lista.appendChild(tarjetaOpcion(m.nombre, m.descripcion, eleccion.modo === m.id, function () {
        eleccion.modo = m.id; guardarEleccion(); pintarInicio(); precargarSeleccion();
        bajarA(m.variantes ? 'bloque-variantes' : 'titulo-mapas');
      }, m.id));
    });
    var modo = buscarModo(eleccion.modo);
    var bloque = $('bloque-variantes');
    var listaV = $('lista-variantes');
    listaV.innerHTML = '';
    if (modo.variantes) {
      bloque.classList.remove('oculto');
      $('titulo-variantes').textContent = '2. ' + modo.pregunta;
      var actual = juegoElegido();
      modo.variantes.forEach(function (v) {
        listaV.appendChild(tarjetaOpcion(v.nombre, v.descripcion, actual === v.id, function () {
          eleccion.variantes[modo.id] = v.id; guardarEleccion(); pintarInicio(); precargarSeleccion();
          bajarA('titulo-mapas');
        }));
      });
      var variante = modo.variantes.find(function (v) { return v.id === actual; });
      $('titulo-mapas').textContent = '3. ' + variante.nombre + ': ¿qué mapa quieres jugar?';
    } else {
      bloque.classList.add('oculto');
      $('titulo-mapas').textContent = '2. ' + modo.nombre + ': ¿qué mapa quieres jugar?';
    }
  }

  function pintarInicio() {
    pintarModos();
    pintarMapas();
  }

  function pintarMapas() {
    var juegoId = juegoElegido();
    var juego = JUEGOS[juegoId];
    var lista = $('lista-mapas');
    var records = leerRecords();
    lista.innerHTML = '';
    var esAgua = juego.datos === 'agua';
    (juego.mapas || MAPAS).forEach(function (cfg) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tarjeta-mapa';
      var n = cfg.ids ? cfg.ids.length : cfg.cuenta || contarPaises(cfg, esAgua ? aguas : coleccion);
      var rec = records[claveRecord(juegoId, cfg.id)];
      b.innerHTML =
        '<span class="nombre"></span>' +
        '<span class="detalle"></span>' +
        '<span class="record' + (rec ? '' : ' vacio') + '"></span>';
      b.querySelector('.nombre').textContent = cfg.nombre;
      b.querySelector('.detalle').textContent = (n ? n + ' ' + (cfg.unidad || juego.unidad) + ' · ' : '') +
        (juego.descripcionMapa ? juego.descripcionMapa(cfg) : cfg.descripcion);
      b.querySelector('.record').textContent = rec
        ? 'Mejor resultado: ' + rec.pct + '% en ' + formatoTiempo(rec.seg)
        : 'Todavía sin jugar';
      b.addEventListener('click', function () { empezar(cfg, juegoId); });
      lista.appendChild(b);
    });
  }

  // La cinemática obtiene primero sus propios recursos. Al iniciar la animación,
  // se precarga el resto del juego en segundo plano, sin impedir entrar de inmediato.
  var esperaPrecarga;
  function cargarParaJuego(juego, cfg) {
    var datos = juego.cargar ? juego.cargar() : juego.escena ? Promise.resolve() :
      juego.datos === 'agua' ? cargarAgua() : cargarDatos();
    return Promise.resolve(datos).then(function () {
      return cfg && juego.cargarFotos ? juego.cargarFotos(cfg) : undefined;
    });
  }
  function precargarSeleccion(retardo) {
    clearTimeout(esperaPrecarga);
    var id = juegoElegido(), juego = JUEGOS[id];
    var faltanContadores = juego.datos === 'agua' ? !aguas : !juego.escena && !coleccion;
    esperaPrecarga = setTimeout(function () {
      if ($('inicio').classList.contains('oculto') || juegoElegido() !== id) return;
      // Prepara el primer mapa de fotos al seleccionar la variante, incluso si
      // el usuario todavía no ha elegido el mapa. Su carga ya estaba en cola.
      var primero = juego.cargarFotos && juego.mapas && juego.mapas[0];
      cargarParaJuego(juego, primero || null).then(function () {
        if (!$('inicio').classList.contains('oculto') && juegoElegido() === id) {
          if (faltanContadores) pintarMapas();
        }
      }).catch(function () { /* al comenzar se reintenta y se informa al usuario */ });
    }, retardo == null ? 250 : retardo);
  }

  var precargaIniciada = false;
  function precargarTodo() {
    if (precargaIniciada) return;
    precargaIniciada = true;
    // Decoración en segundo plano, sin bloquear el inicio de una partida.
    ['papel'].concat(MODOS.map(function (m) { return m.id; })).forEach(function (id) {
      var imagen = new Image();
      imagen.fetchPriority = 'low';
      imagen.src = 'assets/pergamino/' + id + '.webp';
    });
    // Compartir estos mismos URL con las cargas normales evita duplicar descargas.
    var jsons = ['data/mundo.json?v=26', 'data/costarica.json?v=20', 'data/agua.json',
      'data/relieve.json?v=18', 'data/cielo.json?v=18'];
    CARGA.precargar(jsons, true);
    function fotosDe(cfg) { return cfg.ids.map(function (id) { return ESP.ASTROS[id].img; }); }
    var solar = fotosDe(ESP.MAPAS_SOLAR[1]), galaxias = fotosDe(ESP.MAPAS_GALAXIAS[1]);
    var luna = LUNA.fotos.slice();
    // Primero las imágenes de uso inmediato, luego las dos resoluciones de zoom lunar.
    var actual = juegoElegido();
    var fotos = actual === 'galaxias' ? galaxias.concat(solar, luna) :
      actual === 'luna' ? luna.slice(0,1).concat(solar, galaxias, luna.slice(1)) :
      solar.concat(luna.slice(0,1), galaxias, luna.slice(1));
    CARGA.precargar(fotos);
    // Las banderas también se descargan, sin ocupar la plaza reservada para acciones del jugador.
    CARGA.json(jsons[0], true).then(function (topo) {
      var banderas = topo.objects.paises.geometries.filter(function (g) { return g.properties.p; })
        .map(function (g) { return BAN.imagen(g.id); });
      return CARGA.precargar(banderas);
    }).catch(function () { /* los grupos necesarios se vuelven a pedir cuando se juega */ });
    precargarSeleccion(0);
  }
  window.addEventListener('mundo-hobbit:precarga', precargarTodo);

  // Celular (de pie o acostado): el lado corto de la pantalla mide menos de 600 px
  function pantallaChica() { return Math.min(window.innerWidth, window.innerHeight) < 600; }

  function mostrarPantalla(id) {
    ['inicio', 'juego'].forEach(function (p) { $(p).classList.toggle('oculto', p !== id); });
    // mientras se juega, la página se queda quieta: solo se mueve el mapa (o la lista de banderas)
    var jugando = id === 'juego';
    var nocturno = jugando && $('juego').classList.contains('nocturno');
    document.documentElement.classList.toggle('jugando', jugando);
    document.documentElement.classList.toggle('jugando-espacio', nocturno);
    document.querySelector('meta[name="theme-color"]').content = nocturno ? '#0c1934' : '#123e35';
    window.scrollTo(0, 0); // cada pantalla abre desde arriba, aunque el menú estuviera bajado
  }

  // ---------- Dibujo del mapa ----------
  var svg = $('mapa');
  var d3svg = d3.select(svg);
  var capaZoom = null;
  var porId = {};           // id -> elementos del país (tierra, punto, caja)
  var puntos = [];          // círculos que mantienen su tamaño al acercar
  var etiquetas = [];       // nombres sobre el mapa, con un tamaño mínimo de letra en la pantalla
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
    reiniciarToques();
    d3svg.interrupt();
    idEncima = null;
    svg.innerHTML = '';
    porId = {}; puntos = []; etiquetas = []; medidas = {};
    svg.setAttribute('viewBox', '0 0 ' + m.W + ' ' + m.H);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    crear('rect', { x: -5000, y: -5000, width: 10000 + m.W, height: 10000 + m.H, 'class': 'fondo-mar' }, svg);
    capaZoom = crear('g', { 'class': 'capa-zoom' }, svg);
    var capaPuntos = null;
    var imagenesListas = m.decoracion && m.decoracion(crear('g', { 'class': 'decoracion' }, capaZoom), crear);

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
      // figuras que se tocan (astros, constelaciones)
      if (z.formas) {
        var gF = crear('g', {}, g);
        z.formas.forEach(function (f) {
          // trazo: dibujo que cambia de color con la respuesta (líneas de una constelación)
          if (f.trazo) registrar(f.id, crear('path', { d: f.trazo, 'class': 'linea-jugable' }, gF));
          registrar(f.id, crear('path', { d: f.d, 'class': f.clase, 'data-id': f.id }, gF));
        });
      }
      // modo del agua: líneas entre mares y la tierra encima (no se tocan)
      if (z.bordes) crear('path', { d: z.bordes, 'class': 'bordes-agua' }, g);
      if (z.tierra) crear('path', { d: z.tierra, 'class': 'tierra-fondo' }, g);
      if (z.recuadro) {
        var rr = z.recuadro.rect;
        var letra = Math.max(15, 11.5 / escalaPantalla()), prop = letra / 15; // que se lea también en el celular
        var tf = crear('rect', { x: rr[0] + 6, y: rr[1] + 6, height: 24 * prop, rx: 5, 'class': 'recuadro-titulo-fondo' }, g);
        var t = crear('text', { x: rr[0] + 6 + 8 * prop, y: rr[1] + 6 + 17 * prop, 'class': 'recuadro-titulo' }, g);
        t.style.fontSize = letra.toFixed(1) + 'px';
        t.textContent = z.recuadro.titulo;
        tf.setAttribute('width', (t.textContent.length * 8.6 + 16) * prop);
      }
    });

    capaPuntos = crear('g', { 'class': 'capa-puntos' }, capaZoom);
    m.zonas.forEach(function (z) {
      z.puntos.forEach(function (p) {
        var toque = crear('circle', { cx: p.x, cy: p.y, r: 10, 'class': 'punto-toque', 'data-id': p.id }, capaPuntos);
        var c = crear('circle', { cx: p.x, cy: p.y, r: 6, 'class': 'punto' + (p.clase ? ' ' + p.clase : ''), 'data-id': p.id }, capaPuntos);
        c.radioMinimo = p.r || 0; // en unidades del mapa: el punto nunca se ve más pequeño que el lugar (cráteres de la Luna)
        registrar(p.id, c);
        puntos.push({ id: p.id, x: p.x, y: p.y, visible: c, toque: toque });
      });
    });
    // nombres que aparecen cuando ya se respondió
    var capaEtiquetas = crear('g', { 'class': 'capa-etiquetas' }, capaZoom);
    m.zonas.forEach(function (z) {
      (z.etiquetas || []).forEach(function (e) {
        var t = crear('text', { x: e.x, y: e.y, 'class': 'etiqueta-astro', 'text-anchor': 'middle' }, capaEtiquetas);
        t.textContent = e.texto;
        registrar(e.id, t);
        etiquetas.push({ id: e.id, el: t, y: e.y, py: e.py, largo: e.texto.length });
      });
    });
    return imagenesListas;
  }

  // Tamaño de los puntos: se mantiene igual en la pantalla aunque se acerque el mapa
  function escalaPantalla() {
    if (!mapaActual) return 1;
    var r = svg.getBoundingClientRect();
    return Math.min(r.width / mapaActual.W, r.height / mapaActual.H) || 1;
  }
  function radioEnPantalla() {
    var k = transformacion.k;
    var radio = mapaActual.radioPunto;
    // en un mapa angosto (celular) empiezan más chicos, para que no tapen los países
    var chico = Math.max(0.65, Math.min(1, Math.sqrt(escalaPantalla() * mapaActual.W / 800)));
    // crecen un poco al acercar, para que sean fáciles de ver
    return Math.min(radio * chico * (1 + (chico < 1 ? 0.28 : 0.18) * Math.log2(k)), radio * 1.7);
  }
  function ajustarPuntos() {
    var s = escalaPantalla() * transformacion.k;
    var px = radioEnPantalla();
    var margen = pantallaChica() ? 2 : 7; // en el celular, tocar() ya busca lo que queda cerca del dedo
    puntos.forEach(function (p) {
      var encima = p.visible.classList.contains('encima');
      p.visible.setAttribute('r', Math.max((encima ? px * 1.3 : px) / s, p.visible.radioMinimo).toFixed(3));
      p.toque.setAttribute('r', Math.max((px + margen) / s, p.visible.radioMinimo).toFixed(3));
    });
    svg.querySelectorAll('.anillo').forEach(function (a) { a.setAttribute('r', Math.max(Math.max(px * 2.6, 14) / s, (a.radioMinimo || 0) * 1.4).toFixed(3)); });
    if (mapaActual.alAcercar) { despejarNombres(); return; } // la Luna acomoda sus propios nombres
    // los nombres nunca se ven más chicos que 13 px
    var natural = juegoActual && juegoActual.clase === 'modo-relieve' ? 19 : 22;
    var letra = Math.max(natural, 13 / s);
    etiquetas.forEach(function (e) {
      e.el.style.fontSize = letra.toFixed(2) + 'px';
      e.el.style.strokeWidth = (letra * 0.24).toFixed(2) + 'px';
      var y = e.py === undefined ? e.y // py: altura del punto al que acompaña el nombre
        : e.y < e.py ? Math.min(e.y, e.py - (px + 5) / s) : Math.max(e.y, e.py + (px + 3) / s + letra * 0.8);
      e.el.setAttribute('y', y.toFixed(2));
    });
    despejarNombres();
  }
  // Si dos nombres quedan uno encima del otro, solo se ve uno (primero el del lugar de ahora); al acercar salen todos
  function despejarNombres() {
    var ahora = estado && !estado.terminado ? idActual() : null;
    var puestos = [];
    etiquetas.filter(function (e) { return /\b(e1|e2|e3|ex|mostrar)\b/.test(e.el.getAttribute('class')); })
      .map(function (e) { return { e: e, primero: e.id === ahora || /mostrar|repaso-sel/.test(e.el.getAttribute('class')) }; })
      .sort(function (a, b) { return b.primero - a.primero; })
      .forEach(function (o) {
        var e = o.e, letra = parseFloat(e.el.style.fontSize) || 22, w = e.largo * letra * 0.3;
        var x = +e.el.getAttribute('x'), y = +e.el.getAttribute('y');
        var c = [x - w, y - letra * 0.8, x + w, y + letra * 0.2];
        var choca = puestos.some(function (p) { return c[0] < p[2] && p[0] < c[2] && c[1] < p[3] && p[1] < c[3]; });
        e.el.style.visibility = choca ? 'hidden' : '';
        if (!choca) puestos.push(c);
      });
  }

  function prepararZoom(m) {
    zoom = d3.zoom()
      .scaleExtent([1, m.zoomMax || (cfgActual.id === 'mundo' ? 60 : 30)])
      .translateExtent([[-m.W * 0.5, -m.H * 0.5], [m.W * 1.5, m.H * 1.5]]) // se puede arrastrar aunque no se haya acercado
      .extent([[0, 0], [m.W, m.H]])
      .clickDistance(8)
      .on('zoom', function (ev) {
        // Una vista que el jugador ajusta a mano ya no es un acercamiento automático.
        if (ev.sourceEvent) { vistaAntes = null; ocultarAyudaToque(); }
        var cambiaEscala = transformacion.k !== ev.transform.k;
        transformacion = ev.transform;
        capaZoom.setAttribute('transform', ev.transform.toString());
        // Trasladar no cambia radios, tamaños ni colisiones entre etiquetas.
        if (cambiaEscala) {
          if (m.alAcercar) m.alAcercar(m.W * escalaPantalla() * ev.transform.k);
          ajustarPuntos();
        }
      });
    d3svg.call(zoom).on('dblclick.zoom', null);
    d3svg.call(zoom.transform, d3.zoomIdentity);
    if (m.alAcercar) m.alAcercar(m.W * escalaPantalla());
    ajustarPuntos();
  }

  function zoomManual(multiplicador) {
    if (!estado || !mapaActual) return;
    vistaAntes = null; ocultarAyudaToque();
    d3svg.interrupt();
    quietoHasta = Date.now() + 350;
    if (multiplicador === null) d3svg.transition().duration(280).call(zoom.transform, d3.zoomIdentity);
    else d3svg.transition().duration(280).call(zoom.scaleBy, multiplicador);
  }
  $('btn-acercar').addEventListener('click', function () { zoomManual(1.7); });
  $('btn-alejar').addEventListener('click', function () { zoomManual(1 / 1.7); });
  $('btn-centrar').addEventListener('click', function () { zoomManual(null); });

  // ---------- Mapa según la forma de la pantalla ----------
  // razon: alto / ancho del lugar que tiene el mapa. Con el celular de pie es mayor que 1, y varios mapas
  // anchos (el mundo, el sistema solar) tienen un dibujo más alto que aprovecha mejor ese espacio.
  function razonPantalla() {
    var r = svg.getBoundingClientRect();
    return r.width && r.height ? r.height / r.width : 0.5;
  }
  function calcularMapa() {
    var razon = razonPantalla(), cfg = cfgActual;
    if (juegoActual.escena) return juegoActual.escena(cfg, razon);
    if (cfg.vertical && razon >= cfg.vertical.desde) cfg = Object.assign({}, cfg, cfg.vertical);
    if (juegoActual.datos === 'agua') return construirMapa(d3, aguas, cfg, [], cfg.antartida ? fondoAgua.conAntartida : fondoAgua.sinAntartida);
    return construirMapa(d3, coleccion, cfg, SIEMPRE_PUNTO);
  }
  var acostada = window.innerWidth > window.innerHeight;
  var esperaGiro = null, cuadroAjuste = 0;
  // Los cambios de tamaño de las barras de Safari/Chrome pueden emitir muchos eventos.
  // Solo recalculamos una vez por cuadro, después del nuevo layout.
  function solicitarAjuste() {
    if (cuadroAjuste) return;
    cuadroAjuste = requestAnimationFrame(function () {
      cuadroAjuste = 0;
      if (mapaActual && estado && !juegoActual.rejilla) {
        if (mapaActual.alAcercar) mapaActual.alAcercar(mapaActual.W * escalaPantalla() * transformacion.k);
        ajustarPuntos();
      }
    });
  }
  window.addEventListener('resize', function () {
    solicitarAjuste();
    clearTimeout(esperaGiro);
    esperaGiro = setTimeout(function () {
      var ahora = window.innerWidth > window.innerHeight;
      if (ahora === acostada) return;
      acostada = ahora;
      redibujar();
    }, 250);
  });
  // También cambia el espacio del SVG al mostrar un dato largo o la barra de opciones.
  // ResizeObserver no es imprescindible: resize y el zoom siguen funcionando sin él.
  if (typeof ResizeObserver === 'function') {
    var observarMapa = new ResizeObserver(solicitarAjuste);
    observarMapa.observe(svg);
  }
  // Al girar el celular se vuelve a dibujar el mapa para la nueva forma, sin perder la partida
  function redibujar() {
    if (!estado || !juegoActual || !mapaActual || juegoActual.rejilla) return;
    mapaActual = calcularMapa();
    vistaAntes = null;
    var lista = dibujarMapa(mapaActual);
    prepararZoom(mapaActual);
    if (lista) esperarImagenes(lista, redibujar);
    Object.keys(estado.resultado).forEach(function (id) {
      var r = estado.resultado[id];
      marcar(id, estado.mostrando === id ? 'mostrar' : r ? 'e' + r : 'ex');
    });
    if (estado.mostrando) ponerAnillo(estado.mostrando, '');
    if (juegoActual.respuesta === 'botones' && !estado.terminado) {
      if (!estado.bloqueado) { marcar(idActual(), 'objetivo'); ponerAnillo(idActual(), 'anillo-objetivo'); }
      if (juegoActual.alPreguntar) mostrarFoto(idActual());
      else enfocar(idActual());
    } else if (juegoActual.alPreguntar && estado.repaso && estado.fotoRepaso) mostrarFoto(estado.fotoRepaso);
  }

  // ---------- Acercarse solo a un lugar (en el celular) ----------
  var vistaAntes = null;    // vista que había antes de que el juego acercara el mapa por su cuenta
  var quietoHasta = 0;      // mientras el mapa se acerca solo, los toques no cuentan (evita errores con un doble toque)
  function irA(x, y, k) {
    if (!vistaAntes) vistaAntes = transformacion;
    d3svg.interrupt();
    quietoHasta = Date.now() + 440;
    k = Math.max(1, Math.min(k, zoom.scaleExtent()[1]));
    var t = d3.zoomIdentity.translate(mapaActual.W / 2, mapaActual.H / 2).scale(k).translate(-x, -y);
    d3svg.transition().duration(350).call(zoom.transform, t);
  }
  function volverALaVista() {
    if (!vistaAntes) return;
    var v = vistaAntes;
    vistaAntes = null;
    d3svg.interrupt();
    quietoHasta = Date.now() + 400;
    d3svg.transition().duration(300).call(zoom.transform, v);
  }
  // Centro y tamaño de un lugar en el mapa: su punto, si tiene, o su pedazo de tierra más grande
  function medida(id) {
    var punto = puntos.find(function (p) { return p.id === id; });
    if (punto) return { x: punto.x, y: punto.y, t: 1, fino: 1 };
    var mejor = null;
    (porId[id] || []).forEach(function (el) {
      if (el.tagName !== 'path') return;
      el.getAttribute('d').split('M').forEach(function (trozo) {
        var n = trozo.match(/-?\d+(\.\d+)?/g);
        if (!n || n.length < 6 || /[ac]/i.test(trozo)) return;
        var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (var i = 0; i + 1 < n.length; i += 2) {
          x0 = Math.min(x0, +n[i]); x1 = Math.max(x1, +n[i]); y0 = Math.min(y0, +n[i + 1]); y1 = Math.max(y1, +n[i + 1]);
        }
        var area = (x1 - x0) * (y1 - y0);
        if (!mejor || area > mejor.area) mejor = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, t: Math.max(x1 - x0, y1 - y0), fino: Math.min(x1 - x0, y1 - y0), area: area };
      });
    });
    return mejor;
  }
  // En el celular, acerca el mapa a un lugar que se ve muy pequeño, dejando a la vista lo que lo rodea
  function enfocar(id) {
    if (!pantallaChica()) return false;
    var m = medida(id);
    if (!m) return false;
    var tope = cfgActual.id === 'mundo' ? 4.5 : 2.5;
    var k = Math.max(1, Math.min(tope, mapaActual.zoomMax || 30, 0.3 * mapaActual.W / Math.max(m.t, 1)));
    if (k < 1.25) { if (transformacion.k > 1.01) llevarALaVista(id); return false; }
    irA(m.x, m.y, k);
    return true;
  }

  // ---------- Resaltar al pasar el mouse ----------
  var idEncima = null;
  function marcarEncima(id) {
    if (!mapaActual) return;
    if (id === idEncima) return;
    if (idEncima && porId[idEncima]) porId[idEncima].forEach(function (el) { el.classList.remove('encima'); });
    idEncima = id && porId[id] ? id : null;
    if (idEncima) porId[idEncima].forEach(function (el) { el.classList.add('encima'); });
    ajustarPuntos();
  }
  svg.addEventListener('pointerover', function (ev) {
    if (ev.pointerType !== 'mouse') return;
    if (svg.classList.contains('solo-ver')) { marcarEncima(null); return; } // en este modo el mapa solo se mira
    var el = ev.target.closest ? ev.target.closest('[data-id]') : null;
    marcarEncima(el ? el.getAttribute('data-id') : null);
  });
  svg.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') marcarEncima(null); });

  // ---------- El juego ----------
  var estado = null;
  var reloj = null;

  function mezclar(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  var juegoActual = null;
  var juegoIdActual = null;

  var sesionCarga = 0, tokenFoto = 0, accionReintentar = null, esperaPanel = null;

  function panelCarga(mensaje, error, reintentar) {
    $('mensaje-carga').textContent = mensaje;
    $('indicador-carga').classList.toggle('oculto', !!error);
    $('btn-reintentar').classList.toggle('oculto', !error);
    accionReintentar = reintentar || null;
    $('cargando').classList.remove('oculto');
    Array.from($('juego').children).forEach(function (el) {
      if (el.id !== 'cargando') el.inert = true;
    });
    if (error) $('btn-reintentar').focus({ preventScroll: true });
  }
  function ocultarCarga() {
    clearTimeout(esperaPanel);
    accionReintentar = null;
    $('cargando').classList.add('oculto');
    Array.from($('juego').children).forEach(function (el) { el.inert = false; });
  }
  $('btn-reintentar').addEventListener('click', function () {
    var accion = accionReintentar;
    accionReintentar = null;
    if (accion) accion();
  });
  $('btn-carga-menu').addEventListener('click', salirAlMenu);

  function empezar(cfg, juegoId) {
    var grabado = new URL('assets/pergamino/' + buscarModo(eleccion.modo).id + '.webp', document.baseURI);
    $('juego').style.setProperty('--grabado', 'url("' + grabado.href + '")');
    $('fin').style.setProperty('--grabado-fin', 'url("' + grabado.href + '")');
    $("juego").style.setProperty('--avance', '0%');
    // Los resultados de una descarga anterior jamás pueden iniciar o modificar otra partida.
    var sesion = ++sesionCarga, juego = JUEGOS[juegoId];
    ++tokenFoto;
    ocultarCarga();
    clearTimeout(esperaPrecarga);
    clearInterval(reloj);
    estado = null;
    mapaActual = null;
    d3svg.interrupt(); reiniciarToques();
    svg.innerHTML = '';
    $('progreso').textContent = '0 / 0';
    $('porcentaje').textContent = '100%';
    $('reloj').textContent = '00:00';
    $('pais-buscado').textContent = '…';
    $('pais-buscado').classList.remove('bien', 'mal');
    $('intentos').innerHTML = '';
    cfgActual = cfg;
    juegoIdActual = juegoId;
    juegoActual = JUEGOS[juegoId];
    $('busque').textContent = juegoActual.etiqueta;
    $('opciones').classList.toggle('oculto', juegoActual.respuesta !== 'botones' || !!juegoActual.rejilla);
    $('opciones').innerHTML = '';
    colocarOpciones();
    $('rejilla').innerHTML = '';
    $('rejilla').classList.toggle('oculto', !juegoActual.rejilla);
    $('contenedor-mapa').classList.toggle('oculto', !!juegoActual.rejilla);
    svg.classList.toggle('solo-ver', juegoActual.respuesta !== 'mapa');
    var esAgua = juegoActual.datos === 'agua';
    svg.classList.toggle('modo-agua', esAgua);
    $('juego').classList.toggle('nocturno', juegoActual.clase === 'modo-espacio');
    svg.classList.toggle('modo-espacio', juegoActual.clase === 'modo-espacio');
    svg.classList.toggle('modo-relieve', juegoActual.clase === 'modo-relieve');
    // Evita depender de :has(), que no reconoce Safari anterior a 15.4.
    $('contenedor-mapa').classList.toggle('modo-espacio', juegoActual.clase === 'modo-espacio');
    $('contenedor-mapa').classList.toggle('modo-relieve', juegoActual.clase === 'modo-relieve');
    $('credito').textContent = juegoActual.credito || '';
    $('credito').classList.toggle('oculto', (!juegoActual.credito && !juegoActual.alPreguntar) || !!juegoActual.rejilla);
    $('juego').classList.toggle('con-credito-foto', !!juegoActual.alPreguntar);
    mostrarPantalla('juego');
    ocultarResultado();
    // No mostrar el panel si la partida queda lista casi de inmediato.
    esperaPanel = setTimeout(function () {
      if (sesion === sesionCarga) panelCarga('Preparando la partida…', false);
    }, 200);
    avisar('', '');
    // Deja que la interfaz móvil se dibuje antes del trabajo del mapa.
    setTimeout(function () {
      if (sesion !== sesionCarga) return;
      Promise.resolve().then(function () {
        return cargarParaJuego(juego, cfg);
      }).then(function () {
        if (sesion !== sesionCarga) return;
        acostada = window.innerWidth > window.innerHeight;
        vistaAntes = null;
        if (juego.respuesta === 'botones' && !juego.rejilla) $('opciones').innerHTML = '<span class="opcion"></span>'.repeat(4);
        mapaActual = calcularMapa();
        var lista = dibujarMapa(mapaActual);
        prepararZoom(mapaActual);
        return Promise.resolve(lista).then(function () {
          if (sesion !== sesionCarga) return;
          ocultarCarga();
          nuevaPartida();
        });
      }).catch(function (error) {
        if (sesion !== sesionCarga) return;
        clearTimeout(esperaPanel);
        panelCarga('No pudimos preparar la partida. Comprueba tu conexión a internet e inténtalo nuevamente.', true, function () { empezar(cfg, juegoId); });
        console.warn('Mundo Hobbit: carga de partida', error);
      });
    }, 30);
  }

  // Tanto el reloj como las respuestas se detienen mientras la fotografía de la
  // pregunta (o el mapa recién girado) todavía no está disponible.
  function esperarImagenes(lista, reintentar) {
    var partida = estado, token = ++tokenFoto;
    if (!partida) return;
    partida.cargandoFoto = true;
    clearTimeout(esperaPanel);
    esperaPanel = setTimeout(function () {
      if (estado === partida && token === tokenFoto) panelCarga('Cargando las imágenes…', false);
    }, 180);
    Promise.resolve(lista).then(function () {
      if (estado !== partida || token !== tokenFoto) return;
      partida.cargandoFoto = false;
      ocultarCarga();
    }).catch(function () {
      if (estado !== partida || token !== tokenFoto) return;
      clearTimeout(esperaPanel);
      panelCarga('No pudimos mostrar la imagen. Inténtalo nuevamente.', true, function () {
        panelCarga('Cargando las imágenes…', false);
        reintentar();
      });
    });
  }

  function mostrarFoto(id) {
    var foto = juegoActual.alPreguntar(id);
    if (foto.credito) $('credito').textContent = foto.credito;
    esperarImagenes(foto.lista, function () { mostrarFoto(id); });
  }

  // Los botones de respuesta van debajo del título (opcionesArriba) o debajo del mapa
  function colocarOpciones() {
    var op = $('opciones'), arriba = !!juegoActual.opcionesArriba;
    op.classList.toggle('arriba', arriba);
    $('juego').classList.toggle('con-opciones', juegoActual.respuesta === 'botones' && !juegoActual.rejilla);
    if (arriba) $('aviso').insertAdjacentElement('afterend', op);
    else $('contenedor-mapa').insertAdjacentElement('afterend', op);
  }

  function nuevaPartida() {
    SONIDO.detener();
    ++tokenFoto;
    ocultarCarga();
    d3svg.interrupt(); reiniciarToques();
    // limpiar colores de una partida anterior
    Object.keys(porId).forEach(function (id) {
      porId[id].forEach(function (el) { el.classList.remove('e1', 'e2', 'e3', 'ex', 'mostrar', 'toque-mal', 'destello-acierto', 'objetivo'); });
    });
    quitarAnillos();
    estado = {
      preguntas: mezclar(mapaActual.jugables.slice()),
      indice: 0,
      intentos: 0,
      clics: 0,
      correctos: 0,
      fallados: 0,
      segundos: 0,
      bloqueado: false,
      cargandoFoto: false,
      resultado: {},   // id -> intento en que acertó (1, 2 o 3), o 0 si se lo mostró el juego
      repaso: false
    };
    if (juegoActual.rejilla) {
      // banderas: se juegan por grupos; cada grupo es una rejilla fija mientras se responden sus banderas
      // en los continentes se ven todas sus banderas juntas; en el mundo entero, de a unas 30
      estado.grupos = cfgActual.id === 'mundo' ? BAN.grupos(estado.preguntas) : [estado.preguntas.slice()];
      estado.grupo = -1;
    }
    salirDelRepaso();
    clearInterval(reloj);
    $('reloj').textContent = '00:00';
    reloj = setInterval(function () {
      if (!estado || estado.terminado || estado.cargandoFoto || document.hidden) return;
      estado.segundos++;
      $('reloj').textContent = formatoTiempo(estado.segundos);
    }, 1000);
    vistaAntes = null;
    d3svg.call(zoom.transform, d3.zoomIdentity);
    mostrarPregunta();
  }

  function idActual() { return estado.preguntas[estado.indice]; }

  function quitarAnillos() { svg.querySelectorAll('.anillo').forEach(function (a) { a.remove(); }); }
  function ponerAnillo(id, clase) {
    var punto = (porId[id] || []).find(function (el) { return el.tagName === 'circle'; });
    if (!punto) return;
    var anillo = crear('circle', { cx: punto.getAttribute('cx'), cy: punto.getAttribute('cy'), r: 1, 'class': 'anillo' + (clase ? ' ' + clase : '') }, capaZoom);
    anillo.radioMinimo = punto.radioMinimo;
    ajustarPuntos();
  }

  // Tres opciones falsas: primero capitales de países vecinos, luego del mismo continente, luego del resto del mapa
  function opcionesPara(id) {
    var enMapa = mapaActual.jugables;
    var usados = {}; usados[id] = true;
    var vecinos = (CAP.VECINOS[id] || []).filter(function (x) { return enMapa.indexOf(x) !== -1; });
    vecinos.forEach(function (x) { usados[x] = true; });
    var mismo = enMapa.filter(function (x) { return !usados[x] && continente[x] === continente[id]; });
    mismo.forEach(function (x) { usados[x] = true; });
    var resto = enMapa.filter(function (x) { return !usados[x]; });
    var orden = mezclar(vecinos).concat(mezclar(mismo), mezclar(resto));
    return mezclar([id].concat(orden.slice(0, 3)));
  }

  function pintarOpciones(id) {
    var cont = $('opciones');
    cont.innerHTML = '';
    (juegoActual.opciones ? juegoActual.opciones(id, mapaActual.jugables) : opcionesPara(id)).forEach(function (op, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'opcion';
      b.setAttribute('data-id', op);
      b.innerHTML = '<span class="tecla"></span><span class="texto"></span>';
      b.querySelector('.tecla').textContent = String(i + 1);
      b.querySelector('.texto').textContent = juegoActual.textoOpcion ? juegoActual.textoOpcion(op) : capitalDe(op);
      b.addEventListener('click', function () { elegirOpcion(b); });
      cont.appendChild(b);
    });
  }

  function elegirOpcion(b) {
    if (!estado || estado.bloqueado || estado.cargandoFoto || estado.terminado || b.disabled) return;
    responder(b.getAttribute('data-id'));
  }

  function botonDe(id) {
    if (juegoActual && juegoActual.rejilla) return $('rejilla').querySelector('.bandera[data-id="' + id + '"]');
    return $('opciones').querySelector('.opcion[data-id="' + id + '"]');
  }

  // ---------- Rejilla de banderas ----------
  function botonBandera(id, alTocar) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'bandera';
    b.setAttribute('data-id', id);
    var img = document.createElement('img');
    var url = BAN.imagen(id);
    img.onerror = function () {
      if (img.getAttribute('src') !== url) img.src = url;
      else img.onerror = null;
    };
    img.src = CARGA.srcLista(url) || url;
    img.alt = 'Bandera'; // sin el nombre del país, para no dar la respuesta
    img.draggable = false;
    b.appendChild(img);
    b.addEventListener('click', alTocar);
    return b;
  }
  function grupoDe(indice) {
    var cuenta = 0;
    for (var g = 0; g < estado.grupos.length; g++) {
      cuenta += estado.grupos[g].length;
      if (indice < cuenta) return g;
    }
    return estado.grupos.length - 1;
  }
  function prepararRejilla() {
    var cont = $('rejilla');
    var g = grupoDe(estado.indice);
    if (g !== estado.grupo) {
      var partida = estado, urls = partida.grupos[g].map(BAN.imagen);
      if (urls.some(function (url) { return !CARGA.srcLista(url); })) {
        cont.innerHTML = '';
        function cargarGrupo() {
          var lista = CARGA.grupo(urls).then(function () {
            if (estado === partida && grupoDe(estado.indice) === g) prepararRejilla();
          });
          esperarImagenes(lista, cargarGrupo);
        }
        cargarGrupo();
        return;
      }
      estado.grupo = g;
      cont.innerHTML = '';
      cont.classList.remove('repaso');
      cont.classList.toggle('muchas', estado.grupos[g].length > 30);
      mezclar(estado.grupos[g].slice()).forEach(function (id) {
        cont.appendChild(botonBandera(id, function (ev) {
          var b = ev.currentTarget;
          if (!estado || estado.bloqueado || estado.cargandoFoto || estado.terminado || estado.repaso || b.disabled) return;
          responder(id);
        }));
      });
      cont.scrollTop = 0;
    }
    // las banderas tocadas mal en la pregunta anterior se pueden volver a tocar
    cont.querySelectorAll('.bandera').forEach(function (b) {
      b.classList.remove('incorrecta');
      if (!b.classList.contains('hallada')) b.disabled = false;
    });
    if (estado.grupos.length > 1) {
      avisar('Grupo ' + (g + 1) + ' de ' + estado.grupos.length, '', datoPregunta(idActual()));
    }
  }

  document.addEventListener('keydown', function (ev) {
    if (!juegoActual || juegoActual.respuesta !== 'botones' || juegoActual.rejilla || !estado || $('juego').classList.contains('oculto')) return;
    var n = parseInt(ev.key, 10);
    if (n >= 1 && n <= 4) {
      var b = $('opciones').querySelectorAll('.opcion')[n - 1];
      if (b) elegirOpcion(b);
    }
  });

  function mostrarPregunta() {
    ocultarAyudaToque();
    var total = estado.preguntas.length;
    $('juego').style.setProperty('--avance', (100 * estado.indice / total) + '%');
    $('progreso').textContent = estado.indice + ' / ' + total;
    $('porcentaje').textContent = (estado.clics ? Math.round(estado.correctos / estado.clics * 100) : 100) + '%';
    var etiqueta = $('pais-buscado');
    etiqueta.classList.remove('bien', 'mal');
    var id = idActual();
    etiqueta.textContent = juegoActual.pregunta(id);
    efectoBreve([etiqueta.parentElement], 'pregunta-entra', 180);
    pintarIntentos();
    // el dato curioso es siempre del lugar que se está buscando, y cambia junto con el título
    avisar('', '', datoPregunta(id));
    if (juegoActual.rejilla) {
      prepararRejilla();
      return;
    }
    if (juegoActual.respuesta === 'mapa') volverALaVista(); // si el juego había acercado el mapa, lo deja como estaba
    if (juegoActual.respuesta === 'botones') {
      quitarAnillos();
      marcar(id, 'objetivo');
      ponerAnillo(id, 'anillo-objetivo');
      if (!enfocar(id)) { if (vistaAntes) volverALaVista(); else llevarALaVista(id); }
      pintarOpciones(id);
      if (juegoActual.alPreguntar) {
        mostrarFoto(id);
      }
    }
  }

  function pintarIntentos(perdido) {
    var cont = $('intentos');
    cont.setAttribute('aria-label', 'Intentos disponibles: ' + (INTENTOS - estado.intentos) + ' de ' + INTENTOS);
    cont.innerHTML = '';
    for (var i = 0; i < INTENTOS; i++) {
      var punto = document.createElement('i');
      if (i < estado.intentos) punto.className = 'gastado';
      if (perdido && i === estado.intentos - 1) punto.classList.add('intento-perdido');
      cont.appendChild(punto);
    }
  }

  var temporizadorAviso = null;
  // html: mensaje principal; dato (opcional): dato curioso del lugar que se busca, en su propia línea
  function avisar(html, tipo, dato, realce) {
    var a = $('aviso');
    // cada línea es un solo bloque, para que flex no se coma los espacios
    a.innerHTML = (html ? '<span class="aviso-texto">' +
      (realce ? '<span class="sello-respuesta" aria-hidden="true"></span>' : '') + html + '</span>' : '') +
      (dato ? '<span class="aviso-dato">' +
        '<strong>Dato curioso</strong><span class="dato-cuerpo">' + dato + '</span></span>' : '');
    a.className = 'aviso' + (tipo ? ' ' + tipo : '') + (dato ? (html ? ' con-dato' : ' con-dato solo-dato') : '') + (realce ? ' respuesta-' + realce : '');
    a.scrollTop = 0;
    clearTimeout(temporizadorAviso);
  }
  // Dato que se ve mientras se busca un lugar. Si el dato dijera la respuesta, no se muestra todavía.
  function sinAcentos(t) { return (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function datoPregunta(id) {
    var d = juegoActual.dato ? juegoActual.dato(id) : '';
    if (d && juegoActual.respuestaTexto) {
      var r = sinAcentos(juegoActual.respuestaTexto(id));
      if (r && sinAcentos(d).indexOf(r) !== -1) return '';
    }
    return d;
  }
  // Dato que se ve después de responder (puede ser otro, por ejemplo el de la capital)
  function datoRespuesta(id) {
    return juegoActual.datoAcierto ? juegoActual.datoAcierto(id) : juegoActual.dato ? juegoActual.dato(id) : '';
  }
  function texto(t) {
    var s = document.createElement('span');
    s.textContent = t || '';
    return s.innerHTML;
  }
  function negrita(t) { return '<strong>' + texto(t) + '</strong>'; }
  function nombreSeguro(id) { return conArticulo(id) + negrita(nombreDe(id)); }

  // El clic del mouse sigue siendo preciso. En pantallas táctiles se procesa
  // únicamente al levantar el dedo, sin repetir el clic de compatibilidad.
  var gestos = TOQUES.crearGestos();
  var ultimoToque = null, temporizadorAyuda = null;
  function ocultarAyudaToque() {
    clearTimeout(temporizadorAyuda);
    $('ayuda-toque').classList.add('oculto');
    $('ayuda-toque').textContent = '';
  }
  function ayudaToque(texto) {
    clearTimeout(temporizadorAyuda);
    var el = $('ayuda-toque');
    el.textContent = texto;
    el.classList.remove('oculto');
    temporizadorAyuda = setTimeout(ocultarAyudaToque, 4200);
  }
  function reiniciarToques() {
    gestos.reiniciar();
    ultimoToque = null;
    quietoHasta = 0;
    ocultarAyudaToque();
  }
  function dentroMapa(x,y) {
    var r=svg.getBoundingClientRect();
    return x>=r.left && x<r.right && y>=r.top && y<r.bottom;
  }
  function puntoEvento(ev) { return {id:ev.pointerId,x:ev.clientX,y:ev.clientY,t:Date.now()}; }
  svg.addEventListener('click', function (ev) {
    if (ev.pointerType === 'touch' || ev.pointerType === 'pen' || ev.sourceCapabilities && ev.sourceCapabilities.firesTouchEvents) return;
    if (ultimoToque && Date.now()-ultimoToque.t < 650 && Math.hypot(ev.clientX-ultimoToque.x,ev.clientY-ultimoToque.y)<24) return;
    if (Date.now()<quietoHasta) return;
    var el=ev.target.closest ? ev.target.closest('[data-id]') : null;
    if (el) elegirEnMapa(el.getAttribute('data-id'));
  });
  svg.addEventListener('pointerdown', function (ev) {
    if (ev.pointerType === 'mouse') return;
    if (idEncima) marcarEncima(null);
    gestos.abajo(puntoEvento(ev), Date.now()<quietoHasta || !estado || estado.cargandoFoto || (!estado.repaso && estado.bloqueado));
  });
  window.addEventListener('pointerdown',function(ev){
    if(ev.pointerType!=='mouse' && gestos.activo() && !svg.contains(ev.target))gestos.abajo(puntoEvento(ev),true);
  });
  window.addEventListener('pointermove', function (ev) { if(ev.pointerType!=='mouse')gestos.mover(puntoEvento(ev)); });
  function soltar(ev) {
    if (ev.pointerType === 'mouse') return;
    if (!gestos.activo()) return;
    var p=puntoEvento(ev);
    ultimoToque=p;
    var toque=gestos.arriba(p,ev.type==='pointercancel',dentroMapa(p.x,p.y));
    if (toque) tocar(toque.x,toque.y);
  }
  window.addEventListener('pointerup',soltar);
  window.addEventListener('pointercancel',soltar);
  window.addEventListener('blur',function(){gestos.reiniciar();});
  document.addEventListener('visibilitychange',function(){if(document.hidden)gestos.reiniciar();});

  function lugarEn(x,y) {
    if (!dentroMapa(x,y)) return null;
    var el=document.elementFromPoint(x,y);
    el=el&&svg.contains(el)?el.closest('[data-id]'):null;
    return el?{id:el.getAttribute('data-id'),el:el}:null;
  }
  function lugaresAlrededor(x,y,radio,cuantos) {
    var lista=[];
    for(var i=0;i<cuantos;i++){
      var a=i*2*Math.PI/cuantos;
      var l=lugarEn(x+radio*Math.cos(a),y+radio*Math.sin(a));
      lista.push(l&&porId[l.id]?l.id:null);
    }
    return lista;
  }
  function puntosCerca(x,y) {
    var m=capaZoom.getScreenCTM();
    if(!m)return [];
    var s=Math.hypot(m.a,m.b);
    return puntos.map(function(p){
      var px=p.x*m.a+p.y*m.c+m.e,py=p.x*m.b+p.y*m.d+m.f;
      return {id:p.id,distancia:Math.hypot(px-x,py-y),radio:+p.visible.getAttribute('r')*s,visible:dentroMapa(px,py)};
    }).filter(function(p){return (p.visible || p.distancia<=p.radio) && p.distancia<=Math.max(19,p.radio+6);});
  }
  // Países con forma en un punto de la pantalla, también los que quedan debajo de un punto blanco.
  function formasEn(x,y) {
    if(!dentroMapa(x,y))return [];
    return document.elementsFromPoint(x,y).filter(function(el){
      return el.tagName==='path'&&svg.contains(el)&&porId[el.getAttribute('data-id')];
    }).map(function(el){return el.getAttribute('data-id');});
  }
  var medidas = {}; // id -> medida sin zoom, o null si tiene punto; se vacía al dibujar otro mapa
  function pequenosBajoElDedo(x,y,centro,cercanos) {
    if(!TOQUES.ayudaPequenos({juego:juegoIdActual,repaso:estado.repaso,zoom:transformacion.k,zoomMaximo:zoom.scaleExtent()[1]}))return {};
    var esPunto=centro.el.classList.contains('punto-toque'), radio=esPunto?4:6, anillo=[];
    for(var i=0;i<8;i++)anillo=anillo.concat(formasEn(x+radio*Math.cos(i*Math.PI/4),y+radio*Math.sin(i*Math.PI/4)));
    var escala=escalaPantalla()*transformacion.k;
    return TOQUES.pequenosCerca({
      esPunto:esPunto, dueno:centro.id,
      desvio:cercanos.reduce(function(d,p){return p.id===centro.id?Math.min(d,p.distancia):d;},Infinity),
      bajo:esPunto?formasEn(x,y):[], anillo:Array.from(new Set(anillo)),
      medir:function(id){
        if(!(id in medidas))medidas[id]=puntos.some(function(p){return p.id===id;})?null:medida(id);
        var m=medidas[id];
        return m&&{t:m.t*escala,fino:m.fino*escala};
      }
    });
  }
  function tocar(x,y) {
    if(Date.now()<quietoHasta || !estado || !mapaActual || estado.cargandoFoto ||
        (!estado.repaso && (estado.bloqueado || estado.terminado || juegoActual.respuesta!=='mapa')))return;
    ocultarAyudaToque();
    var centro=lugarEn(x,y);
    var entrada={
      centro:centro&&porId[centro.id]?centro.id:null,
      esPunto:!!(centro&&centro.el.classList.contains('punto-toque')),
      fuera:!!(centro&&!porId[centro.id]),
      interior:lugaresAlrededor(x,y,6,8),
      exterior:lugaresAlrededor(x,y,13,12),
      puntos:puntosCerca(x,y)
    };
    var decision=TOQUES.resolver(entrada);
    // Antes de dar por bueno un país, mirar si tapa a otro más pequeño. Los demás toques no pagan ese trabajo.
    if(decision.tipo==='elegir' && centro && decision.id===centro.id)
      decision=TOQUES.resolver(Object.assign(entrada,pequenosBajoElDedo(x,y,centro,entrada.puntos)));
    if(decision.tipo==='elegir'){elegirEnMapa(decision.id);return;}
    if(decision.tipo==='acercar'){
      var limite=zoom.scaleExtent()[1];
      if(transformacion.k<limite*.995){
        var c=transformacion.invert(d3.pointer({clientX:x,clientY:y},svg));
        irA(c[0],c[1],Math.min(limite,transformacion.k*2.5));
        ayudaToque('Mapa ampliado. Toca de nuevo.');
      }else{
        ayudaToque('Lugares muy juntos. Toca el centro del lugar.');
      }
      return; // Nunca cuenta como incorrecto un toque ambiguo.
    }
    if(centro&&!porId[centro.id])elegirEnMapa(centro.id);
  }

  function elegirEnMapa(id) {
    if (!estado) return;
    if (estado.repaso) { repasarLugar(id); return; }
    if (estado.bloqueado || estado.cargandoFoto || estado.terminado) return;
    if (juegoActual.respuesta !== 'mapa') return;
    if (!porId[id]) {
      avisar('Eso es ' + nombreSeguro(id) + ', que no está en este mapa.', '', datoPregunta(idActual()));
      return;
    }
    responder(id);
  }

  function marcar(id, clase) {
    (porId[id] || []).forEach(function (el) { el.classList.add(clase); });
    if (etiquetas.length) ajustarPuntos();
  }

  // Los destellos duran menos que la espera de respuesta. Cada temporizador
  // pertenece al nodo concreto, incluso si se gira la pantalla o cambia de partida.
  var efectosRespuesta = new WeakMap();
  function efectoBreve(nodos, clase, duracion) {
    nodos.forEach(function (el) {
      var timers = efectosRespuesta.get(el);
      if (!timers) { timers = {}; efectosRespuesta.set(el, timers); }
      clearTimeout(timers[clase]);
      if (el.classList.contains(clase)) {
        el.classList.remove(clase);
        // Reiniciar solo si se volvió a pulsar ese mismo lugar.
        el.getBoundingClientRect();
      }
      el.classList.add(clase);
      timers[clase] = setTimeout(function () {
        el.classList.remove(clase);
        delete timers[clase];
      }, duracion);
    });
  }

  var ESPERA_ACIERTO = 1000; // ms entre acertar y la siguiente pregunta, igual en todos los modos

  function responder(id) {
    if (!estado || estado.cargandoFoto) return;
    var buscado = idActual();
    estado.clics++;
    estado.intentos++;
    var boton = juegoActual.respuesta === 'botones' ? botonDe(id) : null;
    if (id === buscado) {
      SONIDO.reproducir('acierto');
      estado.correctos++;
      estado.resultado[buscado] = estado.intentos;
      quitarAnillos();
      (porId[buscado] || []).forEach(function (el) { el.classList.remove('objetivo'); });
      marcar(buscado, 'e' + estado.intentos);
      $('pais-buscado').classList.remove('mal');
      $('pais-buscado').classList.add('bien');
      if (boton && juegoActual.rejilla) { boton.classList.add('hallada', 'r' + estado.intentos); boton.disabled = true; }
      else if (boton) { boton.classList.add('correcta'); bloquearOpciones(); }
      efectoBreve((porId[buscado] || []).concat(boton ? [boton] : []), 'destello-acierto', 780);
      avisar(juegoActual.acierto(buscado), 'bien', datoRespuesta(buscado), 'acierto');
      siguiente(ESPERA_ACIERTO);
      return;
    }
    SONIDO.reproducir('error');
    if (boton) {
      boton.classList.add('incorrecta'); boton.disabled = true;
      efectoBreve([boton], 'fallo-amable', 430);
    }
    // Señalar suavemente el lugar tocado sin alterar sus hitboxes.
    efectoBreve(porId[id] || [], 'toque-mal', 700);
    var etiqueta = $('pais-buscado');
    etiqueta.classList.remove('mal'); void etiqueta.offsetWidth; etiqueta.classList.add('mal');
    pintarIntentos(true);
    if (estado.intentos >= INTENTOS) {
      estado.fallados++;
      mostrarCorrecto(buscado, id);
    } else {
      var quedan = INTENTOS - estado.intentos;
      avisar(juegoActual.fallo(id, buscado, quedan), 'error', datoPregunta(buscado), 'fallo');
      $('porcentaje').textContent = Math.round(estado.correctos / estado.clics * 100) + '%';
    }
  }

  function mostrarCorrecto(buscado, ultimo) {
    estado.bloqueado = true;
    estado.resultado[buscado] = 0;
    quitarAnillos();
    (porId[buscado] || []).forEach(function (el) { el.classList.remove('objetivo'); });
    marcar(buscado, 'mostrar');
    var dato = datoRespuesta(buscado);
    avisar(juegoActual.revelar(buscado, ultimo), 'error', dato, 'pista');
    var boton = juegoActual.respuesta === 'botones' ? botonDe(buscado) : null;
    if (boton) { boton.classList.add('revelada'); if (!juegoActual.rejilla) bloquearOpciones(); }
    // un anillo alrededor del punto, si lo tiene
    ponerAnillo(buscado, '');
    estado.mostrando = buscado;
    if (juegoActual.rejilla || !enfocar(buscado)) llevarALaVista(buscado);
    var esperaRevelar = boton ? (juegoActual.esperaRevelar || 3800) : 3200;
    if (dato && dato !== datoPregunta(buscado)) esperaRevelar = Math.max(esperaRevelar, 5000);
    var partida = estado;
    setTimeout(function () {
      if (estado !== partida) return;
      (porId[buscado] || []).forEach(function (el) { el.classList.remove('mostrar'); el.classList.add('ex'); });
      if (boton && juegoActual.rejilla) { boton.classList.remove('revelada'); boton.classList.add('hallada', 'r0'); boton.disabled = true; }
      quitarAnillos();
      estado.mostrando = null;
      siguiente(0);
    }, esperaRevelar);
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

  function bloquearOpciones() {
    $('opciones').querySelectorAll('.opcion').forEach(function (b) { b.disabled = true; });
  }

  function siguiente(espera) {
    var partida = estado;
    estado.bloqueado = true;
    setTimeout(function () {
      if (estado !== partida) return; // salió o empezó otra partida mientras tanto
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
    $('juego').style.setProperty('--avance', '100%');
    $('progreso').textContent = total + ' / ' + total;
    $('porcentaje').textContent = pct + '%';
    $('intentos').innerHTML = '';
    $('opciones').innerHTML = '';
    quitarAnillos();
    var repasoTexto = juegoActual.rejilla ? 'Repasar banderas' : juegoActual.repasoEnLista ? 'Repasar fotos' : 'Repasar el mapa';
    $('btn-repasar').textContent = repasoTexto;
    var r = guardarRecord(claveRecord(juegoIdActual, cfgActual.id), pct, estado.segundos);
    var cantidades = [0, 0, 0, 0];
    estado.preguntas.forEach(function (id) { cantidades[estado.resultado[id] || 0]++; });
    // Una expedición perfecta es exacta, no depende del porcentaje redondeado ni de la modalidad.
    var perfecta = total > 0 && cantidades[1] === total && estado.clics === total && estado.correctos === total && estado.fallados === 0;
    $('fin-titulo').textContent = perfecta ? '¡Expedición perfecta!' : '¡Expedición completada!';
    cantidades.forEach(function (cantidad, intento) {
      $('fin-cantidad-' + intento).textContent = cantidad;
      var tramo = $('fin-ruta-' + intento);
      tramo.style.flexGrow = cantidad;
      tramo.hidden = cantidad === 0;
    });
    $('fin-record').classList.toggle('nuevo-record', !!(r.mejor && r.antes));
    $('fin-mapa').textContent = juegoActual.titulo + ' · ' + cfgActual.nombre;
    $('fin-porcentaje').textContent = pct + '%';
    $('fin-tiempo').textContent = formatoTiempo(estado.segundos);
    var encontrados = total - estado.fallados;
    $('fin-detalle').textContent = juegoActual.detalleFin(encontrados, total, estado.fallados);
    $('fin-record').textContent = r.mejor
      ? (r.antes ? '¡Nuevo récord en este mapa!' : 'Primer resultado guardado en este mapa.')
      : 'Tu mejor resultado aquí: ' + r.antes.pct + '% en ' + formatoTiempo(r.antes.seg) + '.';
    // La última respuesta ya tuvo su pausa de feedback. Cerrar sin una pantalla intermedia.
    // Toda expedición perfecta, en cualquier modalidad: primero el festejo, luego el resultado.
    if (perfecta) { SONIDO.reproducir('perfecta'); mostrarFestejo(); }
    else { SONIDO.reproducir('fin'); mostrarResultado(); }
  }

  // Abrir desde el encabezado para que las pantallas pequeñas no salten al pie.
  function mostrarResultado() {
    $('juego').inert = true;
    $('fin').classList.remove('oculto');
    $('fin').querySelector('.modal').scrollTop = 0;
    $('fin-titulo').focus({ preventScroll: true });
  }
  function ocultarResultado() {
    $('fin').classList.add('oculto');
    $('juego').inert = false;
  }

  var COLORES_CONFETI = ['#d5ad61', '#f9e3a6', '#b58b43', '#f1d492', '#fff4d5', '#7da38d'];
  function mostrarFestejo() {
    var c = $('confeti');
    c.innerHTML = '';
    var pocoMovimiento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Una única lluvia de partículas livianas. La celebración permanece hasta pulsar el botón.
    if (!pocoMovimiento) for (var i = 0; i < 44; i++) {
      var p = document.createElement('i');
      p.style.left = (Math.random() * 100).toFixed(1) + '%';
      p.style.background = COLORES_CONFETI[i % COLORES_CONFETI.length];
      p.style.animationDelay = (Math.random() * 2).toFixed(2) + 's';
      p.style.animationDuration = (3.8 + Math.random() * 2).toFixed(2) + 's';
      p.style.width = (5 + Math.random() * 6).toFixed(0) + 'px';
      p.style.height = (7 + Math.random() * 8).toFixed(0) + 'px';
      c.appendChild(p);
    }
    $('juego').inert = true;
    $('inicio').inert = true;
    $('festejo').classList.remove('oculto');
    $('festejo-frase').focus({ preventScroll: true });
  }
  // ---------- Repaso del mapa al terminar ----------
  var MUESTRAS = '<span class="leyenda"><span><i class="m1"></i>a la primera</span> <span><i class="m2"></i>al segundo intento</span> ' +
    '<span><i class="m3"></i>al tercero</span> <span><i class="m0"></i>con ayuda</span></span>';
  var COMO_TE_FUE = ['Aquí necesitaste ayuda.', 'A la primera.', 'Al segundo intento.', 'Al tercer intento.'];

  function repasar() {
    if (!estado || !estado.terminado) return;
    SONIDO.detener();
    ocultarResultado();
    estado.repaso = true;
    $('btn-ver-resultado').classList.remove('oculto');
    $('busque').textContent = 'Repaso:';
    $('pais-buscado').textContent = cfgActual.nombre;
    svg.classList.add('en-repaso');
    $('juego').classList.add('repasando');
    if (!juegoActual.rejilla) { vistaAntes = null; d3svg.call(zoom.transform, d3.zoomIdentity); }
    svg.classList.remove('solo-ver');
    if (juegoActual.rejilla) {
      pintarRepasoRejilla();
      avisar('Toca una bandera para ver de qué país es y cómo te fue. ' + MUESTRAS, '');
    } else if (juegoActual.repasoEnLista) {
      pintarRepasoEnLista();
      avisar('Toca una foto de la lista para verla otra vez. ' + MUESTRAS, '');
    } else {
      $('opciones').classList.add('oculto');
      avisar('Toca cualquier lugar para ver qué es y cómo te fue. ' + MUESTRAS, '');
    }
    $('btn-ver-resultado').focus({ preventScroll: true });
  }

  function salirDelRepaso() {
    $('btn-ver-resultado').classList.add('oculto');
    svg.classList.remove('en-repaso');
    $('juego').classList.remove('repasando');
    svg.querySelectorAll('.repaso-sel').forEach(function (el) { el.classList.remove('repaso-sel'); });
    if (juegoActual) {
      $('busque').textContent = juegoActual.etiqueta;
      svg.classList.toggle('solo-ver', juegoActual.respuesta !== 'mapa');
      $('opciones').classList.toggle('oculto', juegoActual.respuesta !== 'botones' || !!juegoActual.rejilla);
    }
    $('opciones').classList.remove('repaso');
    $('rejilla').querySelectorAll('.elegida').forEach(function (b) { b.classList.remove('elegida'); });
  }

  function repasarLugar(id) {
    if (!(id in estado.resultado)) {
      if (!porId[id] && nombreDe(id)) avisar('Eso es ' + nombreSeguro(id) + ', que no está en este mapa.', '');
      return;
    }
    var r = estado.resultado[id];
    var info = juegoActual.acierto(id).replace(/^¡Muy bien! /, '');
    avisar('<strong>' + COMO_TE_FUE[r] + '</strong> ' + info, r ? 'bien' : 'error', datoRespuesta(id));
    $('rejilla').querySelectorAll('.bandera').forEach(function (b) {
      b.classList.toggle('elegida', b.getAttribute('data-id') === id);
    });
    svg.querySelectorAll('.repaso-sel').forEach(function (el) { el.classList.remove('repaso-sel'); });
    marcar(id, 'repaso-sel');
    quitarAnillos();
    ponerAnillo(id, 'anillo-repaso');
    if (juegoActual.alPreguntar) {
      estado.fotoRepaso = id;
      mostrarFoto(id);
    }
    $('opciones').querySelectorAll('.opcion').forEach(function (b) {
      b.classList.toggle('elegida', b.getAttribute('data-id') === id);
    });
  }

  // Banderas: todas las banderas del mapa, con el color de cómo te fue
  function pintarRepasoRejilla() {
    var cont = $('rejilla');
    cont.innerHTML = '';
    cont.classList.add('repaso');
    cont.classList.toggle('muchas', estado.preguntas.length > 30);
    estado.preguntas.slice().sort(function (a, b) { return nombreDe(a).localeCompare(nombreDe(b), 'es'); }).forEach(function (id) {
      var b = botonBandera(id, function () { repasarLugar(id); });
      b.classList.add('rep-' + (estado.resultado[id] || 0));
      cont.appendChild(b);
    });
    cont.scrollTop = 0;
  }

  // Para los juegos sin mapa (fotos): un botón por pregunta, con el color de cómo te fue
  function pintarRepasoEnLista() {
    var cont = $('opciones');
    cont.innerHTML = '';
    cont.classList.remove('oculto');
    cont.classList.add('repaso');
    estado.preguntas.forEach(function (id) {
      var r = estado.resultado[id] || 0;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'opcion rep-' + r;
      b.setAttribute('data-id', id);
      b.innerHTML = '<span class="tecla"></span><span class="texto"></span>';
      b.querySelector('.tecla').textContent = r ? '✓' : '✗';
      b.querySelector('.texto').textContent = juegoActual.textoOpcion ? juegoActual.textoOpcion(id) : capitalDe(id);
      b.addEventListener('click', function () { repasarLugar(id); });
      cont.appendChild(b);
    });
  }

  $('btn-repasar').addEventListener('click', repasar);
  $('btn-ver-resultado').addEventListener('click', function () {
    if (!estado) return;
    mostrarResultado();
  });

  function cerrarFestejo() {
    if ($('festejo').classList.contains('oculto')) return;
    SONIDO.detener();
    $('festejo').classList.add('oculto');
    $('confeti').innerHTML = '';
    $('inicio').inert = false;
    $('juego').inert = false;
    if (estado) mostrarResultado();
    else $('titulo-inicio').focus({ preventScroll: true });
  }
  $('btn-festejo').addEventListener('click', cerrarFestejo);

  $('btn-otra-vez').addEventListener('click', function () { ocultarResultado(); avisar('', ''); nuevaPartida(); $('btn-salir').focus({ preventScroll: true }); });
  $('btn-menu').addEventListener('click', salirAlMenu);
  // Salir: si la partida va a la mitad, se pide un segundo clic para confirmar
  var confirmarSalida = null;
  $('btn-salir').addEventListener('click', function () {
    var b = $('btn-salir');
    if (estado && !estado.terminado && estado.indice > 0 && !confirmarSalida) {
      b.textContent = '¿Salir? Toca otra vez';
      $('juego').classList.add('confirmando');
      confirmarSalida = setTimeout(function () { b.textContent = 'Salir'; $('juego').classList.remove('confirmando'); confirmarSalida = null; }, 3500);
      return;
    }
    clearTimeout(confirmarSalida); confirmarSalida = null; b.textContent = 'Salir'; $('juego').classList.remove('confirmando');
    salirAlMenu();
  });

  function salirAlMenu() {
    SONIDO.detener();
    ++sesionCarga; ++tokenFoto;
    ocultarCarga();
    clearInterval(reloj);
    d3svg.interrupt(); reiniciarToques();
    estado = null;
    salirDelRepaso();
    juegoActual = null;
    mapaActual = null;
    ocultarResultado();
    pintarInicio();
    mostrarPantalla('inicio');
  }

  // ---------- Arranque ----------
  pintarInicio();
  // Para ver el festejo sin jugar todo el mapa: abrir la página con #festejo al final
  if (location.hash === '#festejo') mostrarFestejo();
  // La bienvenida emite la señal de precarga cuando sus recursos están preparados.
  // Si se omite, la misma señal se emite al entrar directamente al menú.

  // Para pruebas desde la consola del navegador
  window.MundoHobbit = {
    estado: function () { return estado; },
    responder: function (id) { if (estado && !estado.bloqueado) responder(id); },
    opciones: function () { return Array.prototype.map.call($('opciones').querySelectorAll('.opcion'), function (b) { return b.getAttribute('data-id'); }); },
    juego: function () { return juegoIdActual; },
    actual: function () { return estado && idActual(); }
  };
})();
