// Mundo Hobbit - lógica del juego: pantallas, mapa con zoom, preguntas, puntaje y récords.
(function () {
  'use strict';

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
      cargaDatos = fetch('data/mundo.json?v=26')
        .then(function (r) { if (!r.ok) throw new Error('No se pudo cargar el mapa'); return r.json(); })
        .then(function (topo) {
          topoMundo = topo;
          coleccion = topojson.feature(topo, topo.objects.paises);
          coleccion.features.forEach(function (f) { nombres[f.id] = f.properties.n; continente[f.id] = f.properties.c; });
          return coleccion;
        });
    }
    return cargaDatos;
  }

  function cargarAgua() {
    if (!cargaAgua) {
      cargaAgua = Promise.all([cargarDatos(), fetch('data/agua.json').then(function (r) {
        if (!r.ok) throw new Error('No se pudo cargar el mapa del agua');
        return r.json();
      })]).then(function (res) {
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
      cargaAgua.catch(function () { cargaAgua = null; });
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
        return esoEs(ultimo) + lugarNegrita(ultimo) + '. ' + mayuscula(lugarNegrita(buscado)) + esta + ' aquí, donde parpadea en rojo.';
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
        return esEse(ultimo) + '. ' + mayuscula(elLugar) + ' ' + negrita(nombreCR(buscado)) + ' está aquí, donde parpadea en rojo.';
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
        return 'Eso es ' + negrita(nombreDe(ultimo)) + '. ' + negrita(nombreDe(buscado)) + ' está aquí, donde parpadea en rojo.';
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
          negrita(nombreDe(buscado)) + ', que parpadea en rojo.';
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
        return 'Esa es la bandera de ' + negrita(nombreDe(ultimo)) + '. La de ' + negrita(nombreDe(buscado)) + ' es la que parpadea.';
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
          negrita(nombreDe(buscado)) + ' está aquí, donde parpadea en rojo.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todos!');
      }
    },
    'sistema-solar': {
      titulo: 'Sistema solar', respuesta: 'mapa', etiqueta: 'Busca:', unidad: 'astros',
      mapas: ESP.MAPAS_SOLAR, escena: ESP.escenaSolar, credito: ESP.CREDITO_SOLAR, clase: 'modo-espacio',
      pregunta: function (id) { return mayuscula(astroCon(id)); },
      dato: notaEspacio,
      acierto: function (id) { return '¡Muy bien! Eso es ' + astroNegrita(id) + '.'; },
      fallo: function (id, buscado, quedan) { return 'Eso es ' + astroNegrita(id) + '. ' + quedanTexto(quedan); },
      revelar: function (buscado, ultimo) {
        return 'Eso es ' + astroNegrita(ultimo) + '. ' + mayuscula(astroNegrita(buscado)) + ' está aquí, donde parpadea en rojo.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todos!');
      }
    },
    'luna': {
      titulo: 'La Luna', respuesta: 'mapa', etiqueta: 'Busca:', unidad: 'lugares',
      mapas: LUNA.MAPAS, escena: LUNA.escena, credito: LUNA.CREDITO, clase: 'modo-espacio',
      pregunta: function (id) { return mayuscula(astroCon(id)); },
      dato: notaEspacio,
      acierto: function (id) { return '¡Muy bien! Eso es ' + astroNegrita(id) + '.'; },
      fallo: function (id, buscado, quedan) { return 'Eso es ' + astroNegrita(id) + '. ' + quedanTexto(quedan); },
      revelar: function (buscado, ultimo) {
        return 'Eso es ' + astroNegrita(ultimo) + '. ' + mayuscula(astroNegrita(buscado)) + ' está aquí, donde parpadea en rojo.';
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
        return 'Eso es ' + astroNegrita(ultimo) + '. ' + mayuscula(astroNegrita(buscado)) + ' está aquí, donde parpadea en rojo.';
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
        return 'Eso es ' + astroNegrita(ultimo) + '. ' + mayuscula(astroNegrita(buscado)) + ' está aquí, donde parpadea en rojo.';
      },
      detalleFin: function (bien, total, ayuda) {
        return 'Encontraste ' + bien + ' de ' + total + (ayuda ? ' (' + ayuda + ' con ayuda).' : '. ¡Todas!');
      }
    },
    'galaxias': {
      titulo: 'Galaxias y nebulosas', respuesta: 'botones', etiqueta: 'Mira la foto:', unidad: 'fotos',
      opcionesArriba: true,
      mapas: ESP.MAPAS_GALAXIAS, escena: ESP.escenaGalaxias, esperaRevelar: 5500, clase: 'modo-espacio',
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

  function tarjetaOpcion(nombre, descripcion, elegida, alTocar) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tarjeta-modo' + (elegida ? ' elegida' : '');
    b.setAttribute('aria-pressed', elegida ? 'true' : 'false');
    b.innerHTML = '<span class="nombre"></span><span class="detalle"></span><span class="marca">✓ Elegido</span>';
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
        eleccion.modo = m.id; guardarEleccion(); pintarInicio();
        bajarA(m.variantes ? 'bloque-variantes' : 'titulo-mapas');
      }));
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
          eleccion.variantes[modo.id] = v.id; guardarEleccion(); pintarInicio();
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
    var juegoId = juegoElegido();
    var juego = JUEGOS[juegoId];
    var lista = $('lista-mapas');
    var records = leerRecords();
    lista.innerHTML = '';
    var esAgua = juego.datos === 'agua';
    if (esAgua && !aguas) cargarAgua().then(pintarInicio).catch(function () { /* se avisa al empezar */ });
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

  // Celular (de pie o acostado): el lado corto de la pantalla mide menos de 600 px
  function pantallaChica() { return Math.min(window.innerWidth, window.innerHeight) < 600; }

  function mostrarPantalla(id) {
    ['inicio', 'juego'].forEach(function (p) { $(p).classList.toggle('oculto', p !== id); });
    // mientras se juega, la página se queda quieta: solo se mueve el mapa (o la lista de banderas)
    document.documentElement.classList.toggle('jugando', id === 'juego');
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
    svg.innerHTML = '';
    porId = {}; puntos = []; etiquetas = []; medidas = {};
    svg.setAttribute('viewBox', '0 0 ' + m.W + ' ' + m.H);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    crear('rect', { x: -5000, y: -5000, width: 10000 + m.W, height: 10000 + m.H, 'class': 'fondo-mar' }, svg);
    capaZoom = crear('g', { 'class': 'capa-zoom' }, svg);
    var capaPuntos = null;
    if (m.decoracion) m.decoracion(crear('g', { 'class': 'decoracion' }, capaZoom), crear);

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
        transformacion = ev.transform;
        capaZoom.setAttribute('transform', ev.transform.toString());
        if (m.alAcercar) m.alAcercar(m.W * escalaPantalla() * ev.transform.k); // fotos con más detalle al acercar
        ajustarPuntos();
      });
    d3svg.call(zoom).on('dblclick.zoom', null);
    d3svg.call(zoom.transform, d3.zoomIdentity);
  }

  $('btn-acercar').addEventListener('click', function () { d3svg.transition().duration(300).call(zoom.scaleBy, 1.7); });
  $('btn-alejar').addEventListener('click', function () { d3svg.transition().duration(300).call(zoom.scaleBy, 1 / 1.7); });
  $('btn-centrar').addEventListener('click', function () { vistaAntes = null; d3svg.transition().duration(400).call(zoom.transform, d3.zoomIdentity); });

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
  var esperaGiro = null;
  window.addEventListener('resize', function () {
    if (mapaActual) ajustarPuntos();
    clearTimeout(esperaGiro);
    esperaGiro = setTimeout(function () {
      var ahora = window.innerWidth > window.innerHeight;
      if (ahora === acostada) return;
      acostada = ahora;
      redibujar();
    }, 250);
  });
  // Al girar el celular se vuelve a dibujar el mapa para la nueva forma, sin perder la partida
  function redibujar() {
    if (!estado || !juegoActual || !mapaActual || juegoActual.rejilla) return;
    mapaActual = calcularMapa();
    vistaAntes = null;
    dibujarMapa(mapaActual);
    prepararZoom(mapaActual);
    Object.keys(estado.resultado).forEach(function (id) {
      var r = estado.resultado[id];
      marcar(id, estado.mostrando === id ? 'mostrar' : r ? 'e' + r : 'ex');
    });
    if (estado.mostrando) ponerAnillo(estado.mostrando, '');
    if (juegoActual.respuesta === 'botones' && !estado.terminado) {
      if (!estado.bloqueado) { marcar(idActual(), 'objetivo'); ponerAnillo(idActual(), 'anillo-objetivo'); }
      if (juegoActual.alPreguntar) juegoActual.alPreguntar(idActual(), estado.preguntas[estado.indice + 1]);
      else enfocar(idActual());
    }
  }

  // ---------- Acercarse solo a un lugar (en el celular) ----------
  var vistaAntes = null;    // vista que había antes de que el juego acercara el mapa por su cuenta
  var medidas = {};         // id -> medida(id), para no calcularla en cada toque
  var quietoHasta = 0;      // mientras el mapa se acerca solo, los toques no cuentan (evita errores con un doble toque)
  function irA(x, y, k) {
    if (!vistaAntes) vistaAntes = transformacion;
    quietoHasta = Date.now() + 700;
    var t = d3.zoomIdentity.translate(mapaActual.W / 2, mapaActual.H / 2).scale(k).translate(-x, -y);
    d3svg.transition().duration(600).call(zoom.transform, t);
  }
  function volverALaVista() {
    if (!vistaAntes) return;
    var v = vistaAntes;
    vistaAntes = null;
    quietoHasta = Date.now() + 450;
    d3svg.transition().duration(400).call(zoom.transform, v);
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
    if (id === idEncima) return;
    if (idEncima && porId[idEncima]) porId[idEncima].forEach(function (el) { el.classList.remove('encima'); });
    idEncima = id && porId[id] ? id : null;
    if (idEncima) porId[idEncima].forEach(function (el) { el.classList.add('encima'); });
    ajustarPuntos();
  }
  svg.addEventListener('pointerover', function (ev) {
    if (svg.classList.contains('solo-ver')) { marcarEncima(null); return; } // en este modo el mapa solo se mira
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

  var juegoActual = null;
  var juegoIdActual = null;

  function empezar(cfg, juegoId) {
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
    svg.classList.toggle('modo-espacio', juegoActual.clase === 'modo-espacio');
    svg.classList.toggle('modo-relieve', juegoActual.clase === 'modo-relieve');
    $('credito').textContent = juegoActual.credito || '';
    $('credito').classList.toggle('oculto', (!juegoActual.credito && !juegoActual.alPreguntar) || !!juegoActual.rejilla);
    $('juego').classList.toggle('con-credito-foto', !!juegoActual.alPreguntar);
    mostrarPantalla('juego');
    $('fin').classList.add('oculto');
    $('cargando').classList.remove('oculto');
    avisar('', '');
    // dejar que la pantalla se dibuje antes de calcular el mapa
    setTimeout(function () {
      (juegoActual.cargar ? juegoActual.cargar() : juegoActual.escena ? Promise.resolve() : esAgua ? cargarAgua() : cargarDatos()).then(function () {
        acostada = window.innerWidth > window.innerHeight;
        vistaAntes = null;
        // cuatro botones vacíos mientras tanto, para medir el lugar que de verdad le queda al mapa
        if (juegoActual.respuesta === 'botones' && !juegoActual.rejilla) $('opciones').innerHTML = '<span class="opcion"></span>'.repeat(4);
        mapaActual = calcularMapa();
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

  // Los botones de respuesta van debajo del título (opcionesArriba) o debajo del mapa
  function colocarOpciones() {
    var op = $('opciones'), arriba = !!juegoActual.opcionesArriba;
    op.classList.toggle('arriba', arriba);
    $('juego').classList.toggle('con-opciones', juegoActual.respuesta === 'botones' && !juegoActual.rejilla);
    if (arriba) $('aviso').insertAdjacentElement('afterend', op);
    else $('contenedor-mapa').insertAdjacentElement('afterend', op);
  }

  function nuevaPartida() {
    // limpiar colores de una partida anterior
    Object.keys(porId).forEach(function (id) {
      porId[id].forEach(function (el) { el.classList.remove('e1', 'e2', 'e3', 'ex', 'mostrar', 'toque-mal', 'objetivo'); });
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
      if (!estado || estado.terminado) return;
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
    if (!estado || estado.bloqueado || estado.terminado || b.disabled) return;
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
    img.src = BAN.imagen(id);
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
      estado.grupo = g;
      cont.innerHTML = '';
      cont.classList.remove('repaso');
      cont.classList.toggle('muchas', estado.grupos[g].length > 30);
      mezclar(estado.grupos[g].slice()).forEach(function (id) {
        cont.appendChild(botonBandera(id, function (ev) {
          var b = ev.currentTarget;
          if (!estado || estado.bloqueado || estado.terminado || estado.repaso || b.disabled) return;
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
    var total = estado.preguntas.length;
    $('progreso').textContent = estado.indice + ' / ' + total;
    $('porcentaje').textContent = (estado.clics ? Math.round(estado.correctos / estado.clics * 100) : 100) + '%';
    var etiqueta = $('pais-buscado');
    etiqueta.classList.remove('bien', 'mal');
    var id = idActual();
    etiqueta.textContent = juegoActual.pregunta(id);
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
        var cred = juegoActual.alPreguntar(id, estado.preguntas[estado.indice + 1]);
        if (cred) $('credito').textContent = cred;
      }
    }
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
  // html: mensaje principal; dato (opcional): dato curioso del lugar que se busca, en su propia línea
  function avisar(html, tipo, dato) {
    var a = $('aviso');
    // cada línea es un solo bloque, para que flex no se coma los espacios
    a.innerHTML = (html ? '<span class="aviso-texto">' + html + '</span>' : '') +
      (dato ? '<span class="aviso-dato"><strong>Dato curioso:</strong> ' + dato + '</span>' : '');
    a.className = 'aviso' + (tipo ? ' ' + tipo : '') + (dato && !html ? ' solo-dato' : '');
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

  svg.addEventListener('click', function (ev) {
    if (Date.now() - ultimoToque < 800) return; // ya se atendió como toque del dedo
    var el = ev.target.closest ? ev.target.closest('[data-id]') : null;
    if (el) elegirEnMapa(el.getAttribute('data-id'));
  });

  // ---------- Toque con el dedo ----------
  // El dedo es mucho más ancho que un país pequeño. Por eso, al tocar:
  //  - si cae en el agua pero hay un lugar al lado, cuenta como ese lugar;
  //  - si debajo del dedo hay varios lugares juntos, el mapa se acerca y se toca otra vez, sin gastar un intento.
  var dedos = {};           // dedos apoyados en el mapa
  var varios = false;       // hubo más de un dedo en este gesto (pellizco)
  var ultimoToque = 0;
  svg.addEventListener('pointerdown', function (ev) {
    if (ev.pointerType === 'mouse') return;
    dedos[ev.pointerId] = { x: ev.clientX, y: ev.clientY, t: Date.now(), movido: false };
    if (Object.keys(dedos).length > 1) varios = true;
  });
  svg.addEventListener('pointermove', function (ev) {
    var d = dedos[ev.pointerId];
    if (d && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 12) d.movido = true;
  });
  function soltar(ev) {
    var d = dedos[ev.pointerId];
    if (!d) return;
    delete dedos[ev.pointerId];
    ultimoToque = Date.now();
    var esToque = ev.type === 'pointerup' && !varios && !d.movido && Date.now() - d.t < 1200;
    if (!Object.keys(dedos).length) varios = false;
    if (esToque) tocar(d.x, d.y);
  }
  // en window, por si el dedo se levanta fuera del mapa
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', soltar);

  function lugarEn(x, y) {
    var el = document.elementFromPoint(x, y);
    el = el && svg.contains(el) ? el.closest('[data-id]') : null;
    return el ? { id: el.getAttribute('data-id'), el: el } : null;
  }
  function lugaresAlrededor(x, y, radio, cuantos) {
    var lista = [];
    for (var i = 0; i < cuantos; i++) {
      var ang = i * 2 * Math.PI / cuantos;
      var l = lugarEn(x + radio * Math.cos(ang), y + radio * Math.sin(ang));
      lista.push(l && porId[l.id] ? l.id : null);
    }
    return lista;
  }
  function distintos(lista) { return lista.filter(function (x, i) { return x && lista.indexOf(x) === i; }); }
  // Se ve más chico que la yema del dedo
  function esDiminuto(id) {
    if (!(id in medidas)) medidas[id] = medida(id);
    var m = medidas[id];
    return !!m && Math.min(m.t, 2.2 * m.fino) * escalaPantalla() * transformacion.k < 26;
  }
  function puntoEnPantalla(p) {
    var m = capaZoom.getScreenCTM();
    return { x: p.x * m.a + m.e, y: p.y * m.d + m.f };
  }

  function tocar(x, y) {
    if (Date.now() < quietoHasta) return;
    if (!estado || !mapaActual || (!estado.repaso && (estado.bloqueado || estado.terminado || juegoActual.respuesta !== 'mapa'))) return;
    var centro = lugarEn(x, y);
    var cerca = [lugaresAlrededor(x, y, 7, 8), lugaresAlrededor(x, y, 14, 16)];
    var id = null, dudoso = false;
    if (centro && porId[centro.id]) {
      id = centro.id;
      var muestra = cerca[0].concat(cerca[1]);
      var iguales = muestra.filter(function (z) { return z === id; }).length;
      var juntos = distintos(muestra.concat(id));
      var otroDiminuto = juntos.some(function (z) { return z !== id && esDiminuto(z); });
      var esPunto = centro.el.tagName === 'circle';
      if (esPunto) {
        // tocó un punto blanco: hay duda si otro punto está casi encima, o si el dedo cayó afuera, sobre otro país
        var radio = Math.max(radioEnPantalla(), (puntos.reduce(function (r, p) { return p.id === id ? p.visible.radioMinimo : r; }, 0)) * escalaPantalla() * transformacion.k);
        var lejos = Infinity, otros = 0;
        puntos.forEach(function (p) {
          var q = puntoEnPantalla(p), dist = Math.hypot(q.x - x, q.y - y);
          if (p.id === id) lejos = Math.min(lejos, dist);
          else if (dist < 15) otros++;
        });
        var debajo = (document.elementsFromPoint(x, y) || []).some(function (el) {
          var otro = el.getAttribute && el.getAttribute('data-id');
          return otro && otro !== id && porId[otro] && svg.contains(el) && !el.classList.contains('caja');
        });
        dudoso = otros > 0 || otroDiminuto || (debajo && lejos > radio + 3);
      } else {
        // hay duda si hay tres o más, o si uno es tan pequeño que el dedo lo tapa
        dudoso = otroDiminuto || (iguales < 13 && (juntos.length >= 3 || (juntos.length === 2 && esDiminuto(id))));
      }
    } else {
      cerca.push(lugaresAlrededor(x, y, 21, 16));
      for (var i = 0; i < cerca.length && !id; i++) {
        var ids = distintos(cerca[i]);
        if (ids.length) {
          id = ids[0];
          dudoso = ids.length > 1 || distintos(cerca[0].concat(cerca[1])).some(function (z) { return z !== id && esDiminuto(z); });
        }
      }
      if (!id && centro) id = centro.id; // un lugar que no es de este mapa: solo se dice cuál es
    }
    if (!id) return;
    if (dudoso && !estado.repaso && transformacion.k < Math.min((mapaActual.zoomMax || 60) * 0.6, 16)) {
      var c = transformacion.invert(d3.pointer({ clientX: x, clientY: y }, svg));
      irA(c[0], c[1], Math.min(transformacion.k * 3, mapaActual.zoomMax || 60));
      avisar('Aquí hay varios lugares muy juntos. Te acerqué el mapa: toca otra vez.', '', datoPregunta(idActual()));
      return;
    }
    elegirEnMapa(id);
  }

  function elegirEnMapa(id) {
    if (!estado) return;
    if (estado.repaso) { repasarLugar(id); return; }
    if (estado.bloqueado || estado.terminado) return;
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

  var ESPERA_ACIERTO = 2000; // ms entre acertar y la siguiente pregunta, igual en todos los modos

  function responder(id) {
    var buscado = idActual();
    estado.clics++;
    estado.intentos++;
    var boton = juegoActual.respuesta === 'botones' ? botonDe(id) : null;
    if (id === buscado) {
      estado.correctos++;
      estado.resultado[buscado] = estado.intentos;
      quitarAnillos();
      (porId[buscado] || []).forEach(function (el) { el.classList.remove('objetivo'); });
      marcar(buscado, 'e' + estado.intentos);
      $('pais-buscado').classList.add('bien');
      if (boton && juegoActual.rejilla) { boton.classList.add('hallada', 'r' + estado.intentos); boton.disabled = true; }
      else if (boton) { boton.classList.add('correcta'); bloquearOpciones(); }
      avisar(juegoActual.acierto(buscado), 'bien', datoRespuesta(buscado));
      siguiente(ESPERA_ACIERTO);
      return;
    }
    if (boton) { boton.classList.add('incorrecta'); boton.disabled = true; }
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
      avisar(juegoActual.fallo(id, buscado, quedan), 'error', datoPregunta(buscado));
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
    avisar(juegoActual.revelar(buscado, ultimo), 'error', dato);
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
    $('progreso').textContent = total + ' / ' + total;
    $('porcentaje').textContent = pct + '%';
    $('pais-buscado').textContent = '¡Listo!';
    $('intentos').innerHTML = '';
    $('opciones').innerHTML = '';
    quitarAnillos();
    avisar('Terminaste el mapa. Con «Repasar el mapa» puedes ver cómo te fue en cada lugar.', '');
    var r = guardarRecord(claveRecord(juegoIdActual, cfgActual.id), pct, estado.segundos);
    $('fin-mapa').textContent = juegoActual.titulo + ' · ' + cfgActual.nombre;
    $('fin-porcentaje').textContent = pct + '%';
    $('fin-tiempo').textContent = formatoTiempo(estado.segundos);
    var encontrados = total - estado.fallados;
    $('fin-detalle').textContent = juegoActual.detalleFin(encontrados, total, estado.fallados);
    $('fin-record').textContent = r.mejor
      ? (r.antes ? '¡Nuevo récord en este mapa!' : 'Primer resultado guardado en este mapa.')
      : 'Tu mejor resultado aquí: ' + r.antes.pct + '% en ' + formatoTiempo(r.antes.seg) + '.';
    // Países en el mundo entero sin que falte ninguno: primero el festejo, luego el resultado
    var festejar = juegoIdActual === 'paises' && cfgActual.id === 'mundo' && estado.fallados === 0;
    var partida = estado;
    setTimeout(function () {
      if (estado !== partida) return;
      if (festejar) mostrarFestejo();
      else { $('fin').classList.remove('oculto'); $('btn-otra-vez').focus(); }
    }, 700);
  }

  var COLORES_CONFETI = ['#d1495b', '#ffb703', '#4f9d69', '#3d72d9', '#f0a04b', '#a8c545', '#9b5de5', '#ffffff'];
  function mostrarFestejo() {
    var c = $('confeti');
    c.innerHTML = '';
    for (var i = 0; i < 140; i++) {
      var p = document.createElement('i');
      p.style.left = (Math.random() * 100).toFixed(1) + '%';
      p.style.background = COLORES_CONFETI[i % COLORES_CONFETI.length];
      p.style.animationDelay = (Math.random() * 4).toFixed(2) + 's';
      p.style.animationDuration = (3 + Math.random() * 3).toFixed(2) + 's';
      p.style.width = (8 + Math.random() * 8).toFixed(0) + 'px';
      p.style.height = (12 + Math.random() * 10).toFixed(0) + 'px';
      c.appendChild(p);
    }
    $('festejo').classList.remove('oculto');
    $('btn-festejo').focus();
  }
  // ---------- Repaso del mapa al terminar ----------
  var MUESTRAS = '<span class="leyenda"><span><i class="m1"></i>a la primera</span> <span><i class="m2"></i>al segundo intento</span> ' +
    '<span><i class="m3"></i>al tercero</span> <span><i class="m0"></i>con ayuda</span></span>';
  var COMO_TE_FUE = ['Aquí necesitaste ayuda.', 'A la primera.', 'Al segundo intento.', 'Al tercer intento.'];

  function repasar() {
    if (!estado || !estado.terminado) return;
    $('fin').classList.add('oculto');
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
      var cred = juegoActual.alPreguntar(id);
      if (cred) $('credito').textContent = cred;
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
    $('fin').classList.remove('oculto');
    $('btn-repasar').focus();
  });

  function cerrarFestejo() {
    if ($('festejo').classList.contains('oculto')) return;
    $('festejo').classList.add('oculto');
    $('confeti').innerHTML = '';
    if (estado) { $('fin').classList.remove('oculto'); $('btn-otra-vez').focus(); }
  }
  $('btn-festejo').addEventListener('click', cerrarFestejo);

  $('btn-otra-vez').addEventListener('click', function () { $('fin').classList.add('oculto'); avisar('', ''); nuevaPartida(); });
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
    clearInterval(reloj);
    estado = null;
    salirDelRepaso();
    juegoActual = null;
    $('fin').classList.add('oculto');
    pintarInicio();
    mostrarPantalla('inicio');
  }

  // ---------- Arranque ----------
  pintarInicio();
  // Para ver el festejo sin jugar todo el mapa: abrir la página con #festejo al final
  if (location.hash === '#festejo') mostrarFestejo();
  cargarDatos().then(pintarInicio).catch(function () { /* se avisa al empezar */ });

  // Para pruebas desde la consola del navegador
  window.MundoHobbit = {
    estado: function () { return estado; },
    responder: function (id) { if (estado && !estado.bloqueado) responder(id); },
    opciones: function () { return Array.prototype.map.call($('opciones').querySelectorAll('.opcion'), function (b) { return b.getAttribute('data-id'); }); },
    juego: function () { return juegoIdActual; },
    actual: function () { return estado && idActual(); }
  };
})();
