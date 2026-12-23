// Mundo Hobbit - capitales de los 197 países, en español.
//   CAPITALES: código del país -> capital
//   NOTAS: aclaración que se muestra al responder, para países con más de una capital
//   REGIONES: grupos de países vecinos; las opciones falsas salen primero de la misma región
(function (raiz) {
  'use strict';

  var CAPITALES = {
    // América del Norte y Central
    USA: 'Washington D. C.', CAN: 'Ottawa', MEX: 'Ciudad de México',
    GTM: 'Ciudad de Guatemala', BLZ: 'Belmopán', HND: 'Tegucigalpa', SLV: 'San Salvador',
    NIC: 'Managua', CRI: 'San José', PAN: 'Ciudad de Panamá',
    // El Caribe
    CUB: 'La Habana', JAM: 'Kingston', HTI: 'Puerto Príncipe', DOM: 'Santo Domingo',
    BHS: 'Nasáu', TTO: 'Puerto España', BRB: 'Bridgetown', DMA: 'Roseau', GRD: "Saint George's",
    LCA: 'Castries', VCT: 'Kingstown', KNA: 'Basseterre', ATG: "Saint John's",
    // América del Sur
    COL: 'Bogotá', VEN: 'Caracas', ECU: 'Quito', PER: 'Lima', BOL: 'Sucre', CHL: 'Santiago',
    ARG: 'Buenos Aires', URY: 'Montevideo', PRY: 'Asunción', BRA: 'Brasilia', GUY: 'Georgetown',
    SUR: 'Paramaribo',
    // Europa
    GBR: 'Londres', IRL: 'Dublín', FRA: 'París', BEL: 'Bruselas', NLD: 'Ámsterdam', LUX: 'Luxemburgo',
    DEU: 'Berlín', CHE: 'Berna', AUT: 'Viena', LIE: 'Vaduz', MCO: 'Mónaco', AND: 'Andorra la Vieja',
    ESP: 'Madrid', PRT: 'Lisboa', ITA: 'Roma', SMR: 'San Marino', VAT: 'Ciudad del Vaticano',
    MLT: 'La Valeta', GRC: 'Atenas', CYP: 'Nicosia', NOR: 'Oslo', SWE: 'Estocolmo', FIN: 'Helsinki',
    DNK: 'Copenhague', ISL: 'Reikiavik', EST: 'Tallin', LVA: 'Riga', LTU: 'Vilna', POL: 'Varsovia',
    CZE: 'Praga', SVK: 'Bratislava', HUN: 'Budapest', ROU: 'Bucarest', BGR: 'Sofía', MDA: 'Chisináu',
    UKR: 'Kiev', BLR: 'Minsk', RUS: 'Moscú', SVN: 'Liubliana', HRV: 'Zagreb', BIH: 'Sarajevo',
    SRB: 'Belgrado', MNE: 'Podgorica', MKD: 'Skopie', ALB: 'Tirana', KOS: 'Pristina',
    // Asia
    TUR: 'Ankara', SYR: 'Damasco', LBN: 'Beirut', ISR: 'Jerusalén', PSX: 'Ramala', JOR: 'Amán',
    IRQ: 'Bagdad', IRN: 'Teherán', SAU: 'Riad', YEM: 'Saná', OMN: 'Mascate', ARE: 'Abu Dabi',
    QAT: 'Doha', BHR: 'Manama', KWT: 'Kuwait', GEO: 'Tiflis', ARM: 'Ereván', AZE: 'Bakú',
    KAZ: 'Astaná', UZB: 'Taskent', TKM: 'Asjabad', KGZ: 'Biskek', TJK: 'Dusambé', AFG: 'Kabul',
    PAK: 'Islamabad', IND: 'Nueva Delhi', NPL: 'Katmandú', BTN: 'Timbu', BGD: 'Daca',
    LKA: 'Sri Jayawardenepura Kotte', MDV: 'Malé', CHN: 'Pekín', MNG: 'Ulán Bator', PRK: 'Pionyang',
    KOR: 'Seúl', JPN: 'Tokio', TWN: 'Taipéi', MMR: 'Naipyidó', THA: 'Bangkok', LAO: 'Vientián',
    KHM: 'Nom Pen', VNM: 'Hanói', MYS: 'Kuala Lumpur', SGP: 'Singapur', IDN: 'Yakarta', PHL: 'Manila',
    BRN: 'Bandar Seri Begawan', TLS: 'Dili',
    // África
    MAR: 'Rabat', DZA: 'Argel', TUN: 'Túnez', LBY: 'Trípoli', EGY: 'El Cairo', SDN: 'Jartum',
    MRT: 'Nuakchot', SEN: 'Dakar', GMB: 'Banjul', GNB: 'Bisáu', GIN: 'Conakri', SLE: 'Freetown',
    LBR: 'Monrovia', CIV: 'Yamusukro', GHA: 'Acra', TGO: 'Lomé', BEN: 'Porto Novo', NGA: 'Abuya',
    NER: 'Niamey', MLI: 'Bamako', BFA: 'Uagadugú', CPV: 'Praia', CMR: 'Yaundé', TCD: 'Yamena',
    CAF: 'Bangui', GNQ: 'Ciudad de la Paz', GAB: 'Libreville', COG: 'Brazzaville', COD: 'Kinsasa',
    STP: 'Santo Tomé', AGO: 'Luanda', ETH: 'Adís Abeba', ERI: 'Asmara', DJI: 'Yibuti',
    SOM: 'Mogadiscio', KEN: 'Nairobi', UGA: 'Kampala', RWA: 'Kigali', BDI: 'Gitega', TZA: 'Dodoma',
    SDS: 'Yuba', COM: 'Moroni', SYC: 'Victoria', MUS: 'Port Louis', MDG: 'Antananarivo',
    ZAF: 'Pretoria', NAM: 'Windhoek', BWA: 'Gaborone', ZWE: 'Harare', ZMB: 'Lusaka', MOZ: 'Maputo',
    MWI: 'Lilongüe', LSO: 'Maseru', SWZ: 'Mbabane',
    // Oceanía
    AUS: 'Canberra', NZL: 'Wellington', PNG: 'Port Moresby', SLB: 'Honiara', VUT: 'Port Vila',
    FJI: 'Suva', WSM: 'Apia', TON: 'Nukualofa', TUV: 'Funafuti', KIR: 'Tarawa', NRU: 'Yaren',
    MHL: 'Majuro', FSM: 'Palikir', PLW: 'Ngerulmud'
  };

  var NOTAS = {
    BOL: 'el gobierno está en La Paz',
    ZAF: 'también Ciudad del Cabo y Bloemfontein son capitales',
    NLD: 'el gobierno está en La Haya',
    LKA: 'la ciudad más grande es Colombo',
    CIV: 'la ciudad más grande es Abiyán',
    BDI: 'antes era Buyumbura',
    GNQ: 'desde enero de 2026; antes era Malabo',
    TZA: 'la ciudad más grande es Dar es-Salam',
    BEN: 'el gobierno está en Cotonú',
    SWZ: 'el parlamento está en Lobamba',
    NGA: 'la ciudad más grande es Lagos',
    MMR: 'la ciudad más grande es Rangún',
    KAZ: 'la ciudad más grande es Almatý',
    NRU: 'no tiene capital oficial; el gobierno está en Yaren',
    PSX: 'Palestina reclama Jerusalén Este; el gobierno está en Ramala'
  };

  // Regiones pequeñas, para que las opciones falsas sean de países vecinos
  var REGIONES = {
    norteamerica: 'USA CAN MEX',
    centroamerica: 'MEX GTM BLZ HND SLV NIC CRI PAN',
    caribe: 'CUB JAM HTI DOM BHS TTO BRB DMA GRD LCA VCT KNA ATG',
    sudamerica: 'COL VEN ECU PER BOL CHL ARG URY PRY BRA GUY SUR',
    europaOeste: 'GBR IRL FRA BEL NLD LUX DEU CHE AUT LIE MCO AND ESP PRT',
    europaNorte: 'NOR SWE FIN DNK ISL EST LVA LTU',
    europaSur: 'ITA SMR VAT MLT GRC CYP',
    europaEste: 'POL CZE SVK HUN ROU BGR MDA UKR BLR RUS',
    balcanes: 'SVN HRV BIH SRB MNE MKD ALB KOS',
    medioOriente: 'TUR SYR LBN ISR PSX JOR IRQ IRN SAU YEM OMN ARE QAT BHR KWT',
    asiaCentral: 'GEO ARM AZE KAZ UZB TKM KGZ TJK AFG',
    asiaSur: 'PAK IND NPL BTN BGD LKA MDV',
    asiaEste: 'CHN MNG PRK KOR JPN TWN',
    sudesteAsiatico: 'MMR THA LAO KHM VNM MYS SGP IDN PHL BRN TLS',
    africaNorte: 'MAR DZA TUN LBY EGY SDN MRT',
    africaOeste: 'SEN GMB GNB GIN SLE LBR CIV GHA TGO BEN NGA NER MLI BFA CPV',
    africaCentro: 'CMR TCD CAF GNQ GAB COG COD STP AGO',
    africaEste: 'ETH ERI DJI SOM KEN UGA RWA BDI TZA SDS COM SYC MUS MDG',
    africaSur: 'ZAF NAM BWA ZWE ZMB MOZ MWI LSO SWZ',
    australasia: 'AUS NZL PNG',
    melanesia: 'PNG SLB VUT FJI',
    pacifico: 'WSM TON TUV KIR NRU MHL FSM PLW FJI'
  };

  // país -> lista de vecinos de región (sin repetir)
  var VECINOS = {};
  Object.keys(REGIONES).forEach(function (r) {
    var lista = REGIONES[r].split(' ');
    lista.forEach(function (id) {
      var v = VECINOS[id] = VECINOS[id] || [];
      lista.forEach(function (otro) { if (otro !== id && v.indexOf(otro) === -1) v.push(otro); });
    });
  });

  var exportar = { CAPITALES: CAPITALES, NOTAS: NOTAS, REGIONES: REGIONES, VECINOS: VECINOS };
  if (typeof module === 'object' && module.exports) module.exports = exportar;
  else raiz.MundoCapitales = exportar;
})(this);
