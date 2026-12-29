// Mundo Hobbit - Espacio > La Luna: foto real, cráteres, mares y datos curiosos.
// Foto: mosaico de la sonda LRO de la NASA, vista de frente (latitud 0, longitud 0, norte arriba) en proyección
// ortográfica: el disco toca los cuatro lados de la foto, así que cada lugar se ubica con su latitud y longitud.
// Posiciones y diámetros: nomenclatura oficial de la IAU (planetarynames.wr.usgs.gov). Créditos en el README.
(function () {
  'use strict';

  var ESP = window.MundoEspacio;
  var LADO = 1000;                 // la escena es un cuadrado con el disco de la Luna
  var R = LADO / 2;
  var KM = R / 1737.4;             // unidades de la escena por kilómetro (radio de la Luna: 1737,4 km)

  // Misma foto en varios anchos: primero la liviana, y al acercar se cambia por una con más detalle
  var RUTA = 'assets/espacio/luna-mapa-';
  var ANCHOS = [1280, 1920, 3840];
  function foto(ancho) { return RUTA + ancho + '.webp'; }

  // lat, lon: centro (norte y este positivos). km: diámetro. arriba: el nombre va encima del aro.
  var CRATERES = [
    { id: 'l-tycho', n: 'Tycho', arriba: true, lat: -43.30, lon: -11.22, km: 85.3,
      nota: 'Tiene unos 108 millones de años: se formó cuando había dinosaurios, y para la Luna eso es ser joven. Sus rayos claros llegan a 1500 kilómetros.' },
    { id: 'l-copernico', n: 'Copérnico', lat: 9.62, lon: -20.08, km: 96.1,
      nota: 'Se ve con binoculares. En 1966 una sonda lo fotografió de lado, y un científico de la NASA dijo que era una de las grandes fotos del siglo.' },
    { id: 'l-kepler', n: 'Kepler', arriba: true, lat: 8.12, lon: -38.01, km: 29.5,
      nota: 'Lleva el nombre del astrónomo que descubrió que los planetas giran en óvalos y no en círculos. Es pequeño, pero sus rayos claros pasan de 300 kilómetros.' },
    { id: 'l-aristarco', n: 'Aristarco', lat: 23.73, lon: -47.49, km: 40.0,
      nota: 'Es el más brillante de los cráteres grandes: se alcanza a ver sin telescopio, incluso cuando esa parte de la Luna está en sombra.' },
    { id: 'l-platon', n: 'Platón', lat: 51.62, lon: -9.38, km: 100.7,
      nota: 'Su piso es tan oscuro y tan liso que en el siglo XVII el astrónomo Hevelius lo llamó el Gran Lago Negro.' },
    { id: 'l-clavius', n: 'Clavius', lat: -58.62, lon: -14.73, km: 230.8,
      nota: 'Es uno de los cráteres más grandes de esta cara: mide 231 kilómetros de ancho. En 2020 la NASA confirmó que cerca de ahí hay moléculas de agua.' },
    { id: 'l-grimaldi', n: 'Grimaldi', arriba: true, lat: -5.38, lon: -68.36, km: 173.5,
      nota: 'Es una de las manchas más oscuras de la Luna. Lleva el nombre de un sacerdote italiano que en el siglo XVII dibujó un mapa muy exacto de la Luna.' },
    { id: 'l-ptolomeo', n: 'Ptolomeo', lat: -9.16, lon: -1.84, km: 153.7,
      nota: 'Es antiquísimo, y en su piso quedan cráteres fantasma, tan cubiertos que apenas se notan. Lleva el nombre del sabio que creía que todo giraba alrededor de la Tierra.' },
    { id: 'l-arquimedes', n: 'Arquímedes', arriba: true, lat: 29.72, lon: -3.99, km: 81.0,
      nota: 'Lleva el nombre del sabio griego que, según la leyenda, salió de la bañera gritando «¡Eureka!». Cerca de ahí cayó en 1959 la Luna 2, la primera nave que llegó a la Luna.' },
    { id: 'l-eratostenes', n: 'Eratóstenes', arriba: true, lat: 14.47, lon: -11.32, km: 58.8,
      nota: 'Hace unos cien años el astrónomo William Pickering vio cambiar sus manchas y creyó que eran plantas y enjambres de insectos. Casi nadie le creyó.' },
    { id: 'l-aristoteles', n: 'Aristóteles', lat: 50.24, lon: 17.32, km: 87.6,
      nota: 'Lleva el nombre del filósofo griego que fue maestro de Alejandro Magno. Su borde no es del todo redondo: parece un hexágono.' },
    { id: 'l-teofilo', n: 'Teófilo', arriba: true, lat: -11.45, lon: 26.28, km: 98.6,
      nota: 'Mide más de 4 kilómetros de hondo y en el centro tiene una montaña con varias cumbres. Su borde se comió un pedazo del cráter vecino.' },
    { id: 'l-gassendi', n: 'Gassendi', arriba: true, lat: -17.55, lon: -39.96, km: 111.4,
      nota: 'Con el cráter pequeño que tiene pegado parece un anillo de diamantes. Su piso está lleno de grietas, y la NASA pensó en mandar astronautas ahí.' },
    { id: 'l-langrenus', n: 'Langrenus', arriba: true, lat: -8.86, lon: 61.04, km: 132.0,
      nota: 'En 1645 un astrónomo flamenco publicó uno de los primeros mapas de la Luna, y a este cráter le puso su propio nombre.' },
    { id: 'l-petavius', n: 'Petavius', lat: -25.39, lon: 60.78, km: 184.1,
      nota: 'Una grieta enorme cruza su piso, desde las montañas del centro hasta el borde. Esas montañas suben 1700 metros.' }
  ];

  // borde: contorno aproximado [longitud, latitud], trazado sobre la foto.
  // corto: nombre que se escribe en la foto al responder. et: dónde se escribe, si no es en el centro.
  var MARES = [
    { id: 'l-tranquilidad', n: 'mar de la Tranquilidad', a: 'el', corto: 'Tranquilidad', et: [31, 13.5], lat: 8.35, lon: 30.83,
      borde: [[18, 13], [22, 16], [27, 18], [33, 18], [37, 19], [38.5, 14.5], [41, 12], [45, 10.5], [44, 7], [40, 5], [40, 1], [35, 2], [32, 0], [29, -3], [24, -2], [21, 0], [20, 4], [18, 8]],
      nota: 'Ahí llegaron los primeros seres humanos a la Luna, el 20 de julio de 1969. No tiene agua: los mares de la Luna son llanuras de lava seca.' },
    { id: 'l-serenidad', n: 'mar de la Serenidad', a: 'el', corto: 'Serenidad', lat: 27.29, lon: 18.36,
      borde: [[9, 35], [13, 37.5], [18, 38], [24, 37], [28.5, 33.5], [30.5, 28], [30.5, 23], [28, 19], [23, 17], [17, 16.5], [12, 19], [9, 23], [8, 28], [8, 32]],
      nota: 'En su orilla bajó el Apolo 17 en diciembre de 1972, la última misión del programa Apolo. Ahí los astronautas encontraron suelo de color naranja.' },
    { id: 'l-lluvias', n: 'mar de las Lluvias', a: 'el', corto: 'Lluvias', et: [-22, 28], lat: 34.72, lon: -14.91,
      borde: [[-9, 49], [-2, 46.5], [1, 42], [3, 36], [2, 30], [-0.5, 25.5], [-3.5, 21.5], [-7.5, 18.3], [-13, 16], [-20, 15.5], [-26, 16.5], [-31, 19], [-35, 25], [-36.5, 32], [-34.5, 40.5], [-30, 43.5], [-25.5, 46.5], [-21, 49], [-15, 49.5]],
      nota: 'Nació hace unos 3900 millones de años, cuando chocó contra la Luna una roca de unos 250 kilómetros de ancho. Después el hueco se llenó de lava.' },
    { id: 'l-crisis', n: 'mar de la Crisis', a: 'el', corto: 'Crisis', lat: 16.18, lon: 59.10,
      borde: [[50.5, 19], [54, 22.5], [60, 23.5], [66, 21.5], [69.5, 17], [67.5, 13], [62.5, 10.7], [57, 10.5], [53, 13], [50.5, 16]],
      nota: 'Se alcanza a ver sin telescopio como una manchita oscura cerca del borde. En marzo de 2025 bajó ahí la nave Blue Ghost, de una empresa privada.' },
    { id: 'l-fecundidad', n: 'mar de la Fecundidad', a: 'el', corto: 'Fecundidad', et: [51.5, 1], lat: -7.83, lon: 53.67,
      borde: [[42, 1], [46, 4], [51, 5], [56, 2.5], [60, -1], [60, -5.5], [56, -9], [56.5, -14], [57, -18], [53, -19.5], [50, -17], [49, -12], [46, -9], [42, -6], [41, -2]],
      nota: 'De ahí salió el primer suelo que un robot trajo de la Luna: lo recogió la nave soviética Luna 16 en 1970.' },
    { id: 'l-nectar', n: 'mar del Néctar', a: 'el', corto: 'Néctar', lat: -15.19, lon: 34.60,
      borde: [[30, -11.5], [34, -11], [38, -12], [39.5, -15.5], [37.5, -19], [33.5, -20], [30, -18.5], [28.8, -15]],
      nota: 'Mucha gente ve un conejo en la Luna llena, y esta mancha pequeña es parte de una de sus orejas. Los aztecas contaban que el conejo llegó ahí por el dios Quetzalcóatl.' },
    { id: 'l-nubes', n: 'mar de las Nubes', a: 'el', corto: 'Nubes', lat: -20.59, lon: -17.29,
      borde: [[-24, -14], [-18, -13], [-12, -13], [-8.5, -15.5], [-7.5, -20], [-7, -25], [-9, -28.5], [-15, -29.5], [-20, -27.5], [-24, -24.5], [-28, -22], [-28, -17]],
      nota: 'Tiene la Pared Recta, una falla de unos 110 kilómetros de largo que parece una línea trazada con regla.' },
    { id: 'l-humedad', n: 'mar de la Humedad', a: 'el', corto: 'Humedad', et: [-38.6, -25.5], lat: -24.48, lon: -38.57,
      borde: [[-43, -20], [-38, -19.8], [-33, -20.5], [-31, -24], [-33, -28], [-38, -29.7], [-43, -28], [-45.5, -24]],
      nota: 'La lava que lo llenó tiene más de 3 kilómetros de grosor en el centro, y justo ahí la Luna jala con un poquito más de fuerza.' },
    { id: 'l-frio', n: 'mar del Frío', a: 'el', corto: 'Frío', lat: 57.59, lon: 0,
      borde: [[-45, 57], [-35, 60], [-20, 62], [0, 62], [15, 61], [30, 60], [40, 57], [41, 52.5], [34, 51], [28, 54], [18, 55.5], [8, 56], [0, 55.5], [-10, 55.8], [-22, 55.5], [-35, 54.5], [-45, 54]],
      nota: 'Es larguísimo: mide unos 1400 kilómetros de punta a punta. Las arrugas de su suelo muestran que la Luna se fue encogiendo al enfriarse.' },
    { id: 'l-tormentas', n: 'océano de las Tormentas', a: 'el', corto: 'Tormentas', et: [-41, -5], lat: 18.4, lon: -57.4,
      borde: [[-55, 46], [-62, 38], [-67, 30], [-68, 20], [-66, 10], [-63, 0], [-60, -8], [-52, -13], [-44, -13], [-36, -12], [-31, -6], [-30, 2], [-32, 10], [-33, 16], [-38, 22], [-40, 30], [-43, 36], [-48, 42]],
      nota: 'Es la mancha oscura más grande de la Luna: mide más de 2500 kilómetros de norte a sur. En 1969 el Apolo 12 bajó ahí, a unos 165 metros de una sonda que había llegado dos años antes.' },
    { id: 'l-arcoiris', n: 'bahía del Arcoíris', a: 'la', corto: 'Arcoíris', et: [-43, 50.5], lat: 45.01, lon: -31.67,
      borde: [[-26.3, 46.8], [-28.5, 48], [-32, 48.4], [-35.5, 47], [-36.7, 44.5], [-34.8, 41.2], [-30, 43.8]],
      nota: 'Es la mitad de un cráter enorme que se llenó de lava. En un mapa de 1679, una de sus puntas aparece dibujada como la cara de una mujer.' }
  ];

  var OTROS = [
    { id: 'l-apeninos', n: 'cordillera de los Apeninos', a: 'la', corto: 'Apeninos', et: [6, 15], lat: 20.5, lon: -1,
      borde: [[-10, 16.8], [-6, 18.3], [-2.5, 21.3], [0, 24.8], [2.5, 27.5], [5, 29.5], [7, 27], [5, 23], [2, 19.5], [-2, 16.5], [-6, 14.8], [-9.3, 14.8]],
      nota: 'Algunas de sus montañas llegan a 5 kilómetros de altura. A sus pies bajó el Apolo 15 en 1971, con el primer carro que se manejó en la Luna.' },
    { id: 'l-apolo11', n: 'sitio del Apolo 11', a: 'el', corto: 'Apolo 11', arriba: true, lat: 0.6875, lon: 23.4333, km: 0,
      nota: 'Ahí siguen las huellas de Neil Armstrong y Buzz Aldrin, y también un reflector que dejaron para medir la distancia a la Tierra.' }
  ];

  var LUGARES = {};
  CRATERES.concat(MARES, OTROS).forEach(function (l) {
    if (!l.a) l.a = 'el cráter';
    LUGARES[l.id] = l;
    ESP.ASTROS[l.id] = l;      // para los nombres y los avisos, igual que los demás astros
    ESP.NOTAS[l.id] = l.nota;
  });

  var ids = function (lista) { return lista.map(function (l) { return l.id; }); };
  var MAPAS = [
    { id: 'famosos', nombre: 'Lo más famoso', descripcion: 'Seis cráteres, tres mares y el sitio del Apolo 11.',
      ids: ['l-tycho', 'l-copernico', 'l-kepler', 'l-aristarco', 'l-platon', 'l-clavius', 'l-tranquilidad', 'l-lluvias', 'l-crisis', 'l-apolo11'] },
    { id: 'crateres', nombre: 'Cráteres', descripcion: 'Tycho, Copérnico, Platón y otros.', ids: ids(CRATERES) },
    { id: 'mares', nombre: 'Mares', descripcion: 'Las manchas oscuras que se ven desde la Tierra.', ids: ids(MARES) },
    { id: 'todo', nombre: 'Toda la Luna', descripcion: 'Cráteres, mares, una cordillera y el sitio del Apolo 11.', ids: Object.keys(LUGARES) }
  ];

  // latitud y longitud -> lugar en la foto
  function proyectar(lon, lat) {
    var f = lat * Math.PI / 180, l = lon * Math.PI / 180;
    return [R + R * Math.cos(f) * Math.sin(l), R - R * Math.sin(f)];
  }

  function escena(cfg) {
    var formas = [], puntos = [], etiquetas = [];
    // x, y: centro del lugar; r: radio del aro (null en los mares, donde el nombre va en el centro)
    function etiquetar(l, x, y, r) {
      etiquetas.push({ id: l.id, x: x, y: y, texto: l.corto || l.n, cx: x, cy: y, aro: r, arriba: l.arriba });
    }
    // Los nombres se leen igual de bien con cualquier zoom: miden de 13 a 18 píxeles en la pantalla.
    // escala: píxeles de pantalla por unidad de la escena
    function acomodarNombres(escala) {
      var letra = Math.max(13, Math.min(18, 22 * escala)) / escala;
      document.querySelectorAll('#mapa .capa-etiquetas .etiqueta-astro').forEach(function (t, i) {
        var e = etiquetas[i];
        if (!e) return;
        var medio = Math.min(e.texto.length * letra * 0.31 + letra * 0.4, R); // para que no se salga de la foto
        var lejos = Math.max(e.aro, 11 / escala);
        t.setAttribute('x', Math.max(medio, Math.min(LADO - medio, e.cx)).toFixed(1));
        t.setAttribute('y', (e.aro === null ? e.cy + letra * 0.35 : e.arriba ? e.cy - lejos - letra * 0.35 : e.cy + lejos + letra * 0.95).toFixed(1));
        t.style.fontSize = letra.toFixed(2) + 'px';
        t.style.strokeWidth = (letra * 0.24).toFixed(2) + 'px';
      });
    }
    var suave = d3.line().curve(d3.curveCatmullRomClosed);
    cfg.ids.forEach(function (id) {
      var l = LUGARES[id], c = proyectar(l.lon, l.lat);
      if (l.borde) {
        var pts = l.borde.map(function (q) { return proyectar(q[0], q[1]); });
        formas.push({ id: id, d: suave(pts), clase: 'zona-luna', area: Math.abs(d3.polygonArea(pts)) });
        var e = l.et ? proyectar(l.et[0], l.et[1]) : c;
        etiquetar(l, e[0], e[1], null);
      } else {
        // aro alrededor del cráter: del tamaño del cráter, o un tamaño mínimo en la pantalla si es muy pequeño
        var r = l.km / 2 * KM * 1.12;
        puntos.push({ id: id, x: c[0], y: c[1], r: r, clase: l.km ? 'crater-luna' : 'sitio-luna' });
        etiquetar(l, c[0], c[1], r);
      }
    });
    formas.sort(function (a, b) { return b.area - a.area; }); // las pequeñas encima
    var capaFoto = null, crearEl = null, anchoActual = 0, anchoListo = 0;

    function ponerFoto(ancho) {
      if (!capaFoto || ancho <= anchoActual) return Promise.resolve();
      anchoActual = ancho;
      var img = crearEl('image', { x: 0, y: 0, width: LADO, height: LADO, 'class': 'foto-luna' });
      capaFoto.appendChild(img);
      return window.MundoCarga.imagen(foto(ancho)).then(function () { return window.MundoCarga.svgImagen(img, foto(ancho)); }).then(function () {
        if (ancho < anchoListo) { img.remove(); return; }
        anchoListo = ancho;
        img.classList.add('lista');
        // Mantiene la foto anterior hasta que llegue la nueva, sin acumular capas de alta resolución.
        Array.from(capaFoto.querySelectorAll('image.lista')).forEach(function (i) {
          if (i !== img) i.remove();
        });
      }).catch(function (error) {
        img.remove();
        if (anchoActual === ancho) anchoActual = anchoListo;
        throw error;
      });
    }

    return {
      W: LADO, H: LADO, jugables: cfg.ids.slice(), radioPunto: 8, zoomMax: 8,
      zonas: [{ paths: [], cajas: [], puntos: puntos, formas: formas, etiquetas: etiquetas }],
      decoracion: function (capa, crear) {
        crearEl = crear;
        ESP.estrellasDeFondo(crear('g', { transform: 'translate(-400 0)' }, capa), crear, 1800, LADO, 420, 11);
        var recorte = crear('clipPath', { id: 'recorte-foto-luna' }, crear('defs', {}, capa));
        crear('circle', { cx: R, cy: R, r: R - 1 }, recorte);
        capaFoto = crear('g', { 'clip-path': 'url(#recorte-foto-luna)' }, capa);
        crear('circle', { cx: R, cy: R, r: R, 'class': 'luna-cargando' }, capaFoto);
        return ponerFoto(ANCHOS[0]);
      },
      // px: ancho del disco en la pantalla, con el zoom de ahora
      alAcercar: function (px) {
        var falta = px * (window.devicePixelRatio || 1) * 0.8;
        var ancho = ANCHOS.find(function (a) { return a >= falta; }) || ANCHOS[ANCHOS.length - 1];
        if (anchoListo) ponerFoto(ancho).catch(function () { /* conserva la última foto disponible */ });
        acomodarNombres(px / LADO);
      }
    };
  }
  function mayuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  window.MundoLuna = {
    LUGARES: LUGARES, MAPAS: MAPAS, escena: escena, cargarFoto: function () { return window.MundoCarga.imagen(foto(ANCHOS[0])); }, fotos: ANCHOS.map(foto),
    CREDITO: 'Foto: NASA/GSFC/Universidad Estatal de Arizona, sonda LRO (dominio público)'
  };
})();
