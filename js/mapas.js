// Mundo Hobbit - definición de los mapas que se pueden jugar.
// Cada mapa dice qué países se preguntan, qué proyección usa y qué zona del mundo muestra.
//   extension: [[lon oeste, lat sur], [lon este, lat norte]]
//   paises(p): recibe las propiedades de un país y dice si entra en este mapa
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
      ]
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
      id: 'caribe',
      nombre: 'Centroamérica y el Caribe',
      descripcion: 'Más de cerca',
      paises: function (p) { return p.s === 'car' || p.s === 'cam'; },
      proyeccion: function (d3) { return d3.geoMercator(); },
      extension: [[-118, 6], [-58.5, 32.8]],
      umbralPunto: 14,
      radioPunto: 8,
      cajas: true,
      umbralCaja: 450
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

  var exportar = { MAPAS: MAPAS, SIEMPRE_PUNTO: SIEMPRE_PUNTO };
  if (typeof module === 'object' && module.exports) module.exports = exportar;
  else raiz.MundoMapas = exportar;
})(this);
