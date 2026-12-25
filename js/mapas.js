// Mundo Hobbit - definición de los mapas que se pueden jugar.
// Cada mapa dice qué países se preguntan, qué proyección usa y qué zona del mundo muestra.
//   extension: [[lon oeste, lat sur], [lon este, lat norte]]
//   paises(p): recibe las propiedades de un país y dice si entra en este mapa
//   vertical: cambios para cuando hay más alto que ancho (el celular de pie). El mundo usa ahí la proyección
//             de Mercator, que es más alta: Europa y otras zonas apretadas se ven casi el doble de grandes.
//             desde: a partir de qué alto/ancho del espacio se usa
//   cajas: dibuja cuadros punteados alrededor de las islas pequeñas del Caribe y el Pacífico
(function (raiz) {
  'use strict';

  // Países que siempre llevan punto, aunque se vean en el mapa
  var SIEMPRE_PUNTO = ['LUX', 'AND', 'MCO', 'SMR', 'VAT', 'LIE', 'MLT'];

  function enContinente(lista) {
    return function (p) { return lista.indexOf(p.c) !== -1; };
  }

  var MAPAS = [
    {
      id: 'mundo',
      nombre: 'El mundo entero',
      descripcion: 'Todos los países',
      paises: function () { return true; },
      proyeccion: function (d3) { return d3.geoNaturalEarth1().rotate([-11, 0]); },
      extension: [[-168.99, -60], [190.99, 84]],
      bandaInferior: 0.30, // espacio extra abajo para los recuadros del Caribe y el Pacífico
      umbralPunto: 9,
      radioPunto: 6,
      cajas: false,
      recuadros: [
        {
          id: 'caribe',
          titulo: 'El Caribe',
          proyeccion: function (d3) { return d3.geoMercator(); },
          extension: [[-86, 9.5], [-58.5, 27.5]],
          lugar: [0.01, 0.5], // x, ancho (fracción del ancho del mapa)
          cajas: true,
          umbralCaja: 400
        },
        {
          id: 'pacifico',
          titulo: 'Islas del Pacífico',
          proyeccion: function (d3) { return d3.geoMercator().rotate([-165, 0]); },
          extension: [[130, -23.5], [193, 14.5]],
          lugar: [0.52, 0.47],
          cajas: true,
          umbralCaja: 1000
        }
      ],
      vertical: {
        desde: 0.95,
        proyeccion: function (d3) { return d3.geoMercator().rotate([-11, 0]); },
        extension: [[-168.99, -56], [190.99, 80]],
        bandaInferior: 0.37,
        recuadros: [
          {
            id: 'caribe',
            titulo: 'El Caribe',
            proyeccion: function (d3) { return d3.geoMercator(); },
            extension: [[-86, 9.5], [-58.5, 27.5]],
            lugar: [0.005, 0.49],
            cajas: true,
            umbralCaja: 560
          },
          {
            id: 'pacifico',
            titulo: 'Islas del Pacífico',
            proyeccion: function (d3) { return d3.geoMercator().rotate([-165, 0]); },
            extension: [[130, -23.5], [193, 14.5]],
            lugar: [0.505, 0.49],
            cajas: true,
            umbralCaja: 1120
          }
        ]
      }
    },
    {
      id: 'africa',
      nombre: 'África',
      descripcion: 'Incluye sus islas',
      paises: enContinente(['af']),
      proyeccion: function (d3) { return d3.geoMercator(); },
      extension: [[-26, -36], [60, 38]],
      umbralPunto: 14,
      radioPunto: 8,
      cajas: false
    },
    {
      id: 'america',
      nombre: 'América',
      descripcion: 'Todo el continente, de Canadá a Argentina',
      paises: enContinente(['na', 'sa']),
      proyeccion: function (d3) { return d3.geoConicEqualArea().rotate([82, 0]).parallels([-20, 40]); },
      extension: [[-168, -56], [-32, 72]],
      umbralPunto: 14,
      radioPunto: 8,
      cajas: true,
      umbralCaja: 450
    },
    {
      id: 'america-norte',
      nombre: 'América del Norte y Central',
      descripcion: 'Con Centroamérica y el Caribe',
      paises: enContinente(['na']),
      proyeccion: function (d3) { return d3.geoConicConformal().rotate([100, 0]).parallels([20, 55]); },
      extension: [[-168, 7], [-52, 72]],
      umbralPunto: 14,
      radioPunto: 8,
      cajas: true,
      umbralCaja: 500
    },
    {
      id: 'america-sur',
      nombre: 'América del Sur',
      descripcion: 'De Colombia a la Patagonia',
      paises: enContinente(['sa']),
      proyeccion: function (d3) { return d3.geoMercator(); },
      extension: [[-82, -56], [-34, 13]],
      umbralPunto: 14,
      radioPunto: 8,
      cajas: false
    },
    {
      id: 'europa',
      nombre: 'Europa',
      descripcion: 'Con los países pequeñitos',
      paises: enContinente(['eu']),
      proyeccion: function (d3) { return d3.geoConicConformal().rotate([-12, 0]).parallels([40, 64]); },
      extension: [[-25, 34], [45, 71]],
      umbralPunto: 14,
      radioPunto: 8,
      cajas: false
    },
    {
      id: 'asia',
      nombre: 'Asia',
      descripcion: 'Del Medio Oriente a Japón',
      paises: enContinente(['as']),
      proyeccion: function (d3) { return d3.geoMercator(); },
      extension: [[25, -11], [148, 55]],
      umbralPunto: 14,
      radioPunto: 8,
      cajas: false
    },
    {
      id: 'oceania',
      nombre: 'Oceanía',
      descripcion: 'Australia y las islas del Pacífico',
      paises: enContinente(['oc']),
      proyeccion: function (d3) { return d3.geoMercator().rotate([-165, 0]); },
      extension: [[110, -48], [211, 22]],
      umbralPunto: 14,
      radioPunto: 8,
      cajas: true,
      umbralCaja: 2500
    }
  ];

  // Mapas de "Agua del mundo": paises(p) aquí recibe las propiedades de una masa de agua
  function enRegion(id) {
    return function (p) { return p.r.indexOf(id) !== -1; };
  }
  var MUNDO_AGUA = function (d3) { return d3.geoNaturalEarth1().rotate([-11, 0]); };
  var MUNDO_AGUA_VERTICAL = {
    desde: 0.75,
    proyeccion: function (d3) { return d3.geoMercator().rotate([-11, 0]); },
    extension: [[-168.99, -74], [190.99, 82]]
  };

  var MAPAS_AGUA = [
    {
      id: 'oceanos',
      nombre: 'Los cinco océanos',
      descripcion: 'Para empezar: el mundo entero, solo los océanos',
      unidad: 'océanos',
      paises: enRegion('oceanos'),
      proyeccion: MUNDO_AGUA,
      antartida: true,
      extension: [[-168.99, -80], [190.99, 84]],
      vertical: MUNDO_AGUA_VERTICAL,
      umbralPunto: 0,
      radioPunto: 6
    },
    {
      id: 'mundo',
      nombre: 'El mundo entero',
      descripcion: 'Todos los océanos, mares y golfos',
      paises: function () { return true; },
      proyeccion: MUNDO_AGUA,
      antartida: true,
      extension: [[-168.99, -80], [190.99, 84]],
      vertical: MUNDO_AGUA_VERTICAL,
      umbralPunto: 9,
      radioPunto: 6
    },
    {
      id: 'america',
      nombre: 'América',
      descripcion: 'Del océano Ártico al Río de la Plata',
      paises: enRegion('america'),
      proyeccion: function (d3) { return d3.geoConicEqualArea().rotate([82, 0]).parallels([-20, 40]); },
      extension: [[-172, -58], [-28, 76]],
      umbralPunto: 12,
      radioPunto: 8
    },
    {
      id: 'europa-africa',
      nombre: 'Europa y África',
      descripcion: 'Del mar del Norte al golfo de Guinea',
      paises: enRegion('europa-africa'),
      proyeccion: function (d3) { return d3.geoConicEqualArea().rotate([-15, 0]).parallels([0, 50]); },
      extension: [[-32, -38], [64, 74]],
      umbralPunto: 12,
      radioPunto: 8
    },
    {
      id: 'asia-oceania',
      nombre: 'Asia y Oceanía',
      descripcion: 'Del golfo Pérsico al mar de Tasmania',
      paises: enRegion('asia-oceania'),
      proyeccion: function (d3) { return d3.geoMercator().rotate([-115, 0]); },
      extension: [[40, -50], [192, 64]],
      umbralPunto: 12,
      radioPunto: 8
    }
  ];

  var exportar = { MAPAS: MAPAS, MAPAS_AGUA: MAPAS_AGUA, SIEMPRE_PUNTO: SIEMPRE_PUNTO };
  if (typeof module === 'object' && module.exports) module.exports = exportar;
  else raiz.MundoMapas = exportar;
})(this);
