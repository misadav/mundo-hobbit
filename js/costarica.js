// Mundo Hobbit · Costa Rica: provincias, cantones, volcanes y parques nacionales.
// Los límites están en data/costarica.json (ver herramientas/construir-costarica.js y el README).
// Solo llevan dato curioso los lugares que tienen algo realmente distintivo.
(function (raiz) {
  'use strict';

  var EXTENSION = [[-86.05, 8.0], [-82.5, 11.3]];
  var NOMBRES_PROV = { 1: 'San José', 2: 'Alajuela', 3: 'Cartago', 4: 'Heredia', 5: 'Guanacaste', 6: 'Puntarenas', 7: 'Limón' };
  var CANTONES_PROV = { 1: 20, 2: 16, 3: 8, 4: 10, 5: 11, 6: 13, 7: 6 };

  var NOTAS = {
    // provincias
    P1: 'Es la provincia de la capital y la que tiene más habitantes.',
    P2: 'Aquí nació Juan Santamaría, el héroe nacional, y aquí está el aeropuerto que lleva su nombre.',
    P3: 'Su ciudad principal fue la capital de Costa Rica hasta 1823.',
    P4: 'A su ciudad principal la llaman la Ciudad de las Flores.',
    P5: 'Se unió a Costa Rica en 1824; por eso cada 25 de julio se celebra la Anexión del Partido de Nicoya.',
    P6: 'Es la provincia más grande del país, y a ella pertenece la isla del Coco.',
    P7: 'A sus costas llegó Cristóbal Colón en 1502, en su cuarto viaje.',
    // cantones
    C101: 'Aquí está el Teatro Nacional, que se abrió en 1897 y se pagó con un impuesto al café.',
    C102: 'Lo llaman la Ciudad de las Brujas, y su escudo tiene una bruja en escoba.',
    C106: 'Aquí está una piedra enorme donde, según la leyenda, vivía la bruja Zárate.',
    C110: 'En su cerro hay una cruz de hierro de 26 metros que se ve desde casi todo el Valle Central.',
    C202: 'Lo llaman la Tierra de los Poetas.',
    C203: 'Su iglesia está hecha toda de láminas de metal traídas de Bélgica.',
    C205: 'Dicen que tiene el mejor clima del mundo; así lo publicó la revista National Geographic.',
    C210: 'Es el cantón más grande de Costa Rica: mide más de 3300 kilómetros cuadrados.',
    C211: 'Su parque tiene arbustos podados a mano con forma de animales, personas y túneles verdes.',
    C214: 'Aquí está casi todo el refugio Caño Negro, un humedal adonde llegan más de 230 tipos de aves.',
    C215: 'Aquí vive el pueblo maleku, que todavía habla su propia lengua.',
    C302: 'Aquí están las ruinas de la iglesia de Ujarrás, construida entre 1686 y 1693.',
    C307: 'Aquí está el volcán Irazú, el más alto del país.',
    C402: 'Su centro todavía tiene casas de adobe de estilo colonial.',
    C501: 'La llaman la Ciudad Blanca por sus casas encaladas y sus viejas calles de lastre blanco.',
    C508: 'Rodea casi todo el lago Arenal, el más grande del país.',
    C601: 'La isla del Coco, en medio del océano Pacífico, es uno de sus distritos.',
    C603: 'Aquí vive el pueblo boruca, famoso por sus máscaras de diablitos talladas en madera de balsa.',
    C605: 'Aquí están las esferas de piedra del Diquís, Patrimonio de la Humanidad desde 2014; algunas pesan hasta 15 toneladas.',
    C607: 'Aquí está el Depósito Libre, donde se compra sin impuestos.',
    C608: 'Su ciudad, San Vito, la fundaron familias italianas en la década de 1950.',
    C610: 'Aquí está Paso Canoas, un pueblo que la frontera con Panamá parte por la mitad.',
    C704: 'Aquí vive la mayor población indígena del país, sobre todo bribris y cabécares.',
    C103: 'Lo llaman «Madre de Pueblos», porque de aquí salieron familias que fundaron otros pueblos, como Dota y Alajuelita.',
    C104: 'Su nombre viene de «purisco», el frijol en flor: quiere decir algo así como «abundancia de frijoles en flor».',
    C107: 'En Ciudad Colón crece un jícaro de más de 400 años, que es el símbolo de la ciudad.',
    C108: 'En Mata de Plátano se encontró un cementerio indígena de entre los años 300 y 800.',
    C109: 'A sus vecinos les dicen «cebolleros», porque los primeros agricultores sembraban cebollas. En 1931 aquí se abrió el primer aeropuerto internacional del país.',
    C111: 'Su iglesia es de estilo neogótico, única en el país, y su techo es de madera porque los vecinos temían que uno de concreto se cayera en un temblor.',
    C112: 'Lo llaman la «Tierra de músicos» por la gran cantidad de músicos y bandas que tiene.',
    C114: 'Es famoso por su leche: en San Vicente hay una «calle de la leche» con tiendas de lácteos y artesanías.',
    C116: 'Es el cantón con la esperanza de vida más alta del país: unos 85 años.',
    C117: 'Aquí se produjo el primer café del mundo certificado como carbono neutral.',
    C118: 'Aquí se construyó en 1575 una pequeña iglesia de madera, uno de los primeros templos católicos del interior del país.',
    C120: 'Su café, de la Zona de los Santos, tiene Denominación de Origen Protegida.',
    C204: 'Desde 1820 se sacó oro de sus Montes del Aguacate.',
    C206: 'Su basílica de Nuestra Señora de las Piedades está declarada patrimonio histórico del país.',
    C207: 'Sus fiestas de enero son el evento masivo más grande de Costa Rica: llega cerca de millón y medio de personas.',
    C208: 'Lo llaman el «cantón hídrico» por la gran cantidad de nacientes de agua que salen de las faldas de su volcán.',
    C209: 'Es famoso por sus frutas, y cada año hace una Feria Internacional de las Frutas.',
    C213: 'Limita con Nicaragua, y desde aquí se entra al parque del volcán Tenorio, con su famoso río Celeste.',
    C303: 'Cerca de San Diego se juntan tres ríos: el Tiribí, el Chiquito y La Cruz. Es el cantón más pequeño de su provincia.',
    C304: 'Es famoso por su gran producción de caña de azúcar.',
    C306: 'Aquí se produce gran parte de la electricidad que usa su provincia, en la planta hidroeléctrica de Birrís.',
    C308: 'El boxeo olímpico es su deporte más destacado.',
    C401: 'Aquí está la sede central de la Universidad Nacional, y su Fortín es monumento nacional.',
    C403: 'En 2019 lo declararon la cuna de la cimarrona, las bandas de viento y tambores que recorren las calles en las fiestas.',
    C404: 'Cuenta una leyenda que la devoción a su santa patrona empezó con una imagen pequeña que una vecina guardaba en su casa; la gente iba allí a rezar durante las tormentas.',
    C405: 'Su gran iglesia neogótica se ve desde muchos puntos del Valle Central, y a sus vecinos les dicen «barracos».',
    C406: 'Es famoso por sus desfiles de boyeros, y el agua de sus mantos subterráneos llega hasta partes de San José.',
    C407: 'Aquí está la planta de Intel, que lo hizo el cantón más competitivo del país en 2011.',
    C408: 'Es el cantón más pequeño del país, con menos de 7 kilómetros cuadrados, y es famoso por sus helados de sorbetera.',
    C409: 'Su nombre salió de una rifa con estampas de santos en 1818; antes se llamaba Sabanilla de Villalobos. Es de los cantones más pequeños del país.',
    C410: 'En 1856 los filibusteros de William Walker entraron al país por su río principal, y aquí se peleó la batalla de Sardinal.',
    C504: 'Aquí está el volcán Miravalles, y en sus faldas se produce electricidad con el calor de la tierra.',
    C505: 'Su ciudad principal, Filadelfia, antes se llamaba Siete Cueros. Lo llaman el «cantón arqueológico» por todas las piezas antiguas halladas aquí.',
    C506: 'Su iglesia la diseñó el artista Otto Apuy, y aquí se crían muchísimas tilapias.',
    C509: 'Su nombre recuerda a una princesa chorotega. Nació como colonia agrícola en 1910, con familias que llegaron de Atenas, San Ramón y Palmares.',
    C510: 'Aquí está Peñas Blancas, el principal paso de frontera con Nicaragua.',
    C511: 'Lo llaman el «cantón forestal» por sus plantaciones de árboles, y es el más joven de Guanacaste: nació en 1971.',
    C602: 'Es de los pueblos españoles más antiguos del país, y aquí está Caldera, el puerto más importante del Pacífico.',
    C604: 'Antes se llamaba Los Quemados, porque sus minas se trabajaban quemando el terreno.',
    C609: 'Desde 1956 casi solo se cultiva palma africana, y tiene playas como Esterillos.',
    C611: 'Aquí está Jacó, su playa más visitada, y al sur el refugio de playa Hermosa, creado en 1999 para proteger a las tortugas lora.',
    C703: 'Nació gracias a los trabajos del ferrocarril al Caribe, y su iglesia es redonda, distinta a las del resto del país.',
    C705: 'Hacia 1690 ya tenía unas 44 haciendas con más de 90 000 árboles de cacao.',
    C706: 'Aquí está la Universidad EARTH, que tiene hasta su propio hotel, y el sitio arqueológico Las Mercedes, antigua capital de un cacicazgo indígena.',
    C105: 'Es famoso por su café, uno de los mejores del país.',
    C113: 'Aquí está el estadio Ricardo Saprissa.',
    C115: 'Aquí está la Universidad de Costa Rica, en San Pedro.',
    C119: 'Desde aquí se sube al cerro Chirripó, el más alto del país.',
    C201: 'Aquí está el aeropuerto Juan Santamaría.',
    C212: 'Es la cuna de la carreta típica pintada, símbolo nacional del trabajo.',
    C216: 'Se convirtió en cantón en 2017.',
    C301: 'Aquí está la Basílica de los Ángeles, a donde llegan los romeros cada 2 de agosto.',
    C305: 'Es famoso por su queso, y aquí está el monumento arqueológico Guayabo.',
    C502: 'Se hizo famoso como «zona azul» por su gente que pasa de los 100 años, aunque esa ventaja se está perdiendo.',
    C503: 'La llaman la Ciudad Folclórica de Costa Rica.',
    C507: 'Es famoso por sus antiguas minas de oro.',
    C606: 'Aquí está el parque nacional Manuel Antonio.',
    C612: 'Es famoso por su bosque nuboso, y es uno de los cantones más nuevos del país; antes era parte de Puntarenas.',
    C613: 'Es uno de los cantones más nuevos del país; antes era parte de Golfito.',
    C701: 'Aquí se celebra cada octubre un famoso carnaval, con comparsas y música.',
    C702: 'Aquí está Tortuguero, adonde llegan las tortugas a poner sus huevos.'
  };

  // Volcanes y parques: n nombre corto, t tipo, ll [longitud, latitud]
  var LUGARES = {
    'v-arenal': { n: 'Arenal', t: 'volcán', ll: [-84.703, 10.463],
      nota: 'Despertó de sorpresa en 1968, después de siglos dormido, y estuvo activo hasta 2010.' },
    'v-poas': { n: 'Poás', t: 'volcán', ll: [-84.233, 10.2],
      nota: 'Su laguna es una de las más ácidas del mundo; crece y a veces casi desaparece. Hizo erupción en 2025 y en 2026.' },
    'v-irazu': { n: 'Irazú', t: 'volcán', ll: [-83.852, 9.979],
      nota: 'Es el volcán más alto de Costa Rica; en días despejados, desde la cima se ven los dos océanos.' },
    'v-turrialba': { n: 'Turrialba', t: 'volcán', ll: [-83.767, 10.025],
      nota: 'Despertó en 2010 y desde entonces su ceniza ha llegado varias veces hasta el Valle Central.' },
    'v-rincon': { n: 'Rincón de la Vieja', t: 'volcán', ll: [-85.324, 10.83],
      nota: 'Es de los más activos del país: en 2026 hizo cientos de erupciones pequeñas. A sus pies hay pailas de barro que hierven.' },
    'v-miravalles': { n: 'Miravalles', t: 'volcán', ll: [-85.153, 10.748],
      nota: 'Con su calor se produce electricidad en una planta geotérmica.' },
    'v-barva': { n: 'Barva', t: 'volcán', ll: [-84.1, 10.135],
      nota: 'En su cráter hay una laguna rodeada de bosque nuboso.' },
    'v-tenorio': { n: 'Tenorio', t: 'volcán', ll: [-85.015, 10.673],
      nota: 'A sus pies corre el río Celeste, de agua color celeste.' },
    'v-orosi': { n: 'Orosí', t: 'volcán', ll: [-85.473, 10.98],
      nota: 'Está casi en la frontera con Nicaragua.' },

    'pn-manuel-antonio': { n: 'Manuel Antonio', t: 'parque', ll: [-84.142, 9.383],
      nota: 'Es de los parques más visitados del país, con playas y monos cariblancos.' },
    'pn-corcovado': { n: 'Corcovado', t: 'parque', ll: [-83.58, 8.54],
      nota: 'National Geographic lo llamó «el lugar biológicamente más intenso del planeta».' },
    'pn-tortuguero': { n: 'Tortuguero', t: 'parque', ll: [-83.52, 10.5],
      nota: 'Es el lugar más importante del Caribe donde la tortuga verde llega a poner sus huevos.' },
    'pn-chirripo': { n: 'Chirripó', t: 'parque', ll: [-83.488, 9.484],
      nota: 'Tiene la montaña más alta de Costa Rica, de unos 3820 metros.' },
    'pn-cahuita': { n: 'Cahuita', t: 'parque', ll: [-82.82, 9.738],
      nota: 'Protege uno de los arrecifes de coral más importantes del país.' },
    'pn-santa-rosa': { n: 'Santa Rosa', t: 'parque', ll: [-85.615, 10.837],
      nota: 'Allí se ganó en 1856 una batalla contra los filibusteros de William Walker.' },
    'pn-braulio': { n: 'Braulio Carrillo', t: 'parque', ll: [-83.95, 10.17],
      nota: 'La carretera de San José a Limón lo atraviesa por el medio.' },
    'pn-carara': { n: 'Carara', t: 'parque', ll: [-84.6, 9.78],
      nota: 'Es famoso por sus lapas rojas, y muy cerca, en el río Tárcoles, se ven cocodrilos enormes.' },
    'pn-palo-verde': { n: 'Palo Verde', t: 'parque', ll: [-85.35, 10.35],
      nota: 'En la época seca llegan miles de aves acuáticas.' },
    'pn-ballena': { n: 'Marino Ballena', t: 'parque', ll: [-83.745, 9.14],
      nota: 'Cuando baja la marea, su playa forma una cola de ballena.' },
    'pn-tapanti': { n: 'Tapantí', t: 'parque', ll: [-83.78, 9.7],
      nota: 'Es uno de los lugares más lluviosos del país.' },
    'pn-barra-honda': { n: 'Barra Honda', t: 'parque', ll: [-85.35, 10.18],
      nota: 'Tiene cavernas de piedra caliza bajo tierra.' },
    'pn-piedras-blancas': { n: 'Piedras Blancas', t: 'parque', ll: [-83.25, 8.69],
      nota: 'Está junto al golfo Dulce, en la zona sur.' },
    'pn-rincon': { n: 'Rincón de la Vieja', t: 'parque', ll: [-85.35, 10.77],
      nota: 'Tiene pailas de barro hirviendo, aguas termales y cataratas.' }
  };

  var VOLCANES = Object.keys(LUGARES).filter(function (k) { return LUGARES[k].t === 'volcán'; });
  var PARQUES = Object.keys(LUGARES).filter(function (k) { return LUGARES[k].t === 'parque'; });

  function proyeccion(d3) { return d3.geoMercator(); }

  var MAPAS_PROVINCIAS = [
    { id: 'provincias', nombre: 'Las 7 provincias', descripcion: 'Todo Costa Rica', cuenta: 7, objeto: 'provincias',
      paises: function () { return true; }, proyeccion: proyeccion, extension: EXTENSION, umbralPunto: 0, radioPunto: 8, cajas: false }
  ];

  var MAPAS_CANTONES = [
    { id: 'todos', nombre: 'Todos los cantones', descripcion: 'Los 84 de todo el país. En el Valle Central conviene acercar el mapa.',
      cuenta: 84, objeto: 'cantones', paises: function () { return true; }, proyeccion: proyeccion, extension: EXTENSION,
      umbralPunto: 0, radioPunto: 6, cajas: false, zoomMax: 40 }
  ];
  [1, 2, 3, 4, 5, 6, 7].forEach(function (pv) {
    MAPAS_CANTONES.push({
      id: 'prov-' + pv, nombre: NOMBRES_PROV[pv], descripcion: 'Los cantones de la provincia de ' + NOMBRES_PROV[pv],
      pv: pv, cuenta: CANTONES_PROV[pv], objeto: 'cantones', paises: function (p) { return p.pv === pv; }, proyeccion: proyeccion,
      extension: EXTENSION, umbralPunto: 14, radioPunto: 8, cajas: false, zoomMax: 30
    });
  });

  var MAPAS_VOLCANES = [
    { id: 'todos', nombre: 'Volcanes de Costa Rica', descripcion: 'Los más conocidos del país', ids: VOLCANES }
  ];
  var MAPAS_PARQUES = [
    { id: 'todos', nombre: 'Parques nacionales', descripcion: 'Los más conocidos del país', ids: PARQUES }
  ];

  // ---------- Datos ----------
  var colecciones = null, nombres = {}, carga = null, provinciasGeo = null, vecinosGeo = null;
  function cargar() {
    if (!carga) {
      carga = fetch('data/costarica.json?v=20').then(function (r) {
        if (!r.ok) throw new Error('costarica');
        return r.json();
      }).then(function (topo) {
        var tj = raiz.topojson, d3 = raiz.d3;
        var vec = tj.feature(topo, topo.objects.vecinos).features;
        var cant = tj.feature(topo, topo.objects.cantones).features;
        var prov = tj.feature(topo, topo.objects.provincias).features;
        vec.concat(cant, prov).forEach(function (f) { nombres[f.id] = f.properties.n; });
        colecciones = {
          cantones: { type: 'FeatureCollection', features: vec.concat(cant) },
          provincias: { type: 'FeatureCollection', features: vec.concat(prov) }
        };
        provinciasGeo = { type: 'FeatureCollection', features: prov };
        vecinosGeo = { type: 'FeatureCollection', features: vec };
        // cada provincia se ve con un margen alrededor (sin la isla del Coco, que queda muy lejos)
        MAPAS_CANTONES.forEach(function (m) {
          if (!m.pv) return;
          var x0 = 180, y0 = 90, x1 = -180, y1 = -90;
          cant.filter(function (f) { return f.properties.pv === m.pv; }).forEach(function (f) {
            var pols = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
            pols.forEach(function (pol) {
              var b = d3.geoBounds({ type: 'Polygon', coordinates: pol });
              if (b[0][0] < -86.2) return; // isla del Coco
              x0 = Math.min(x0, b[0][0]); y0 = Math.min(y0, b[0][1]); x1 = Math.max(x1, b[1][0]); y1 = Math.max(y1, b[1][1]);
            });
          });
          var mx = (x1 - x0) * 0.08, my = (y1 - y0) * 0.08;
          m.extension = [[x0 - mx, y0 - my], [x1 + mx, y1 + my]];
        });
      });
      carga.catch(function () { carga = null; });
    }
    return carga;
  }

  function escenaZonas(cfg) {
    var m = raiz.MundoGeometria.construirMapa(raiz.d3, colecciones[cfg.objeto], cfg, []);
    m.zoomMax = cfg.zoomMax;
    return m;
  }

  // Volcanes y parques: el país de fondo con sus provincias, y un punto por lugar
  function escenaPuntos(cfg) {
    var d3 = raiz.d3;
    var W = 1200, margen = 20;
    var area = { type: 'MultiPoint', coordinates: EXTENSION };
    var prueba = d3.geoMercator().fitWidth(1000, area);
    var b = d3.geoPath(prueba).bounds(area);
    var H = Math.round(W * (b[1][1] - b[0][1]) / (b[1][0] - b[0][0]));
    var proy = d3.geoMercator().fitExtent([[margen, margen], [W - margen, H - margen]], area);
    var ruta = d3.geoPath(proy);
    var puntos = [], etiquetas = [];
    cfg.ids.forEach(function (id) {
      var p = proy(LUGARES[id].ll);
      puntos.push({ id: id, x: p[0], y: p[1] });
      etiquetas.push({ id: id, x: p[0], y: p[1] - 15, py: p[1], texto: LUGARES[id].n });
    });
    return {
      W: W, H: H, jugables: cfg.ids.slice(), radioPunto: 8, zoomMax: 12,
      zonas: [{ paths: [], cajas: [], puntos: puntos, etiquetas: etiquetas }],
      decoracion: function (capa, crear) {
        crear('path', { d: ruta(vecinosGeo), 'class': 'tierra-relieve vecino-cr' }, capa);
        crear('path', { d: ruta(provinciasGeo), 'class': 'tierra-relieve' }, capa);
        provinciasGeo.features.forEach(function (f) {
          crear('path', { d: ruta(f), 'class': 'fronteras-relieve' }, capa);
        });
      }
    };
  }

  raiz.MundoCostaRica = {
    NOTAS: NOTAS, LUGARES: LUGARES, nombres: nombres,
    MAPAS_PROVINCIAS: MAPAS_PROVINCIAS, MAPAS_CANTONES: MAPAS_CANTONES,
    MAPAS_VOLCANES: MAPAS_VOLCANES, MAPAS_PARQUES: MAPAS_PARQUES,
    cargar: cargar, escenaZonas: escenaZonas, escenaPuntos: escenaPuntos,
    CREDITO: 'Límites: distritos de Costa Rica de datos abiertos (daticos-geotec), vía CR_distritos_geojson'
  };
})(window);
