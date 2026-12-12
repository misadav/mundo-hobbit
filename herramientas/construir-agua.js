// Construye data/agua.json (TopoJSON) para "Agua del mundo": océanos, mares, golfos y bahías.
// Fuente: Natural Earth 50m (dominio público): ne_50m_geography_marine_polys y, solo para la Antártida,
// ne_50m_admin_0_countries.
// Uso: cd herramientas && npm install && node construir-agua.js ne_50m_geography_marine_polys.geojson ne_50m_admin_0_countries.geojson ../data/agua.json
//
// Cada polígono de Natural Earth se asigna a una masa de agua del juego. Los mares pequeños o poco
// conocidos se unen al océano (o al mar) que los contiene, para que cada pieza del mapa tenga dueño.
const fs = require('fs');
const { topology } = require('topojson-server');
const { presimplify, simplify, quantile } = require('topojson-simplify');
const { mergeArcs, feature, quantize } = require('topojson-client');

const marinos = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const paises = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const salida = process.argv[4];

// Masas de agua que se preguntan.
//   n: nombre, a: artículo, t: tipo, r: mapas donde se pregunta
const AGUAS = {
  pacifico: { n: 'océano Pacífico', a: 'el', t: 'oceano', r: ['oceanos', 'america', 'asia-oceania'] },
  atlantico: { n: 'océano Atlántico', a: 'el', t: 'oceano', r: ['oceanos', 'america', 'europa-africa'] },
  indico: { n: 'océano Índico', a: 'el', t: 'oceano', r: ['oceanos', 'europa-africa', 'asia-oceania'] },
  artico: { n: 'océano Ártico', a: 'el', t: 'oceano', r: ['oceanos', 'america', 'europa-africa'] },
  antartico: { n: 'océano Antártico', a: 'el', t: 'oceano', r: ['oceanos'] },

  mediterraneo: { n: 'mar Mediterráneo', a: 'el', t: 'mar', r: ['europa-africa'] },
  caribe: { n: 'mar Caribe', a: 'el', t: 'mar', r: ['america'] },
  rojo: { n: 'mar Rojo', a: 'el', t: 'mar', r: ['europa-africa'] },
  negro: { n: 'mar Negro', a: 'el', t: 'mar', r: ['europa-africa'] },
  baltico: { n: 'mar Báltico', a: 'el', t: 'mar', r: ['europa-africa'] },
  norte: { n: 'mar del Norte', a: 'el', t: 'mar', r: ['europa-africa'] },
  caspio: { n: 'mar Caspio', a: 'el', t: 'mar', r: ['europa-africa', 'asia-oceania'] },
  arabigo: { n: 'mar Arábigo', a: 'el', t: 'mar', r: ['asia-oceania'] },
  'china-meridional': { n: 'mar de China Meridional', a: 'el', t: 'mar', r: ['asia-oceania'] },
  'china-oriental': { n: 'mar de China Oriental', a: 'el', t: 'mar', r: ['asia-oceania'] },
  japon: { n: 'mar del Japón', a: 'el', t: 'mar', r: ['asia-oceania'] },
  amarillo: { n: 'mar Amarillo', a: 'el', t: 'mar', r: ['asia-oceania'] },
  bering: { n: 'mar de Bering', a: 'el', t: 'mar', r: ['america'] },
  ojotsk: { n: 'mar de Ojotsk', a: 'el', t: 'mar', r: ['asia-oceania'] },
  coral: { n: 'mar del Coral', a: 'el', t: 'mar', r: ['asia-oceania'] },
  tasmania: { n: 'mar de Tasmania', a: 'el', t: 'mar', r: ['asia-oceania'] },

  mexico: { n: 'golfo de México', a: 'el', t: 'golfo', r: ['america'] },
  persico: { n: 'golfo Pérsico', a: 'el', t: 'golfo', r: ['asia-oceania'] },
  alaska: { n: 'golfo de Alaska', a: 'el', t: 'golfo', r: ['america'] },
  california: { n: 'golfo de California', a: 'el', t: 'golfo', r: ['america'] },
  guinea: { n: 'golfo de Guinea', a: 'el', t: 'golfo', r: ['europa-africa'] },
  aden: { n: 'golfo de Adén', a: 'el', t: 'golfo', r: ['europa-africa'] },
  vizcaya: { n: 'golfo de Vizcaya', a: 'el', t: 'golfo', r: ['europa-africa'] },
  bengala: { n: 'bahía de Bengala', a: 'la', t: 'bahia', r: ['asia-oceania'] },
  hudson: { n: 'bahía de Hudson', a: 'la', t: 'bahia', r: ['america'] },
  plata: { n: 'Río de la Plata', a: 'el', t: 'estuario', r: ['america'] },
};

// Nombre en inglés de Natural Earth -> masa de agua del juego
const ASIGNAR = {
  'North Pacific Ocean': 'pacifico', 'South Pacific Ocean': 'pacifico',
  'North Atlantic Ocean': 'atlantico', 'South Atlantic Ocean': 'atlantico',
  'INDIAN OCEAN': 'indico', 'Arctic Ocean': 'artico', 'SOUTHERN OCEAN': 'antartico',

  'Mediterranean Sea': 'mediterraneo', 'Adriatic Sea': 'mediterraneo', 'Aegean Sea': 'mediterraneo',
  'Balearic Sea': 'mediterraneo', 'Tyrrhenian Sea': 'mediterraneo', 'Ionian Sea': 'mediterraneo',
  'Golfe du Lion': 'mediterraneo',
  'Caribbean Sea': 'caribe', 'Gulf of Honduras': 'caribe',
  'Red Sea': 'rojo', 'Black Sea': 'negro',
  'Baltic Sea': 'baltico', 'Gulf of Bothnia': 'baltico', 'Gulf of Finland': 'baltico',
  'North Sea': 'norte', 'Caspian Sea': 'caspio',
  'Arabian Sea': 'arabigo', 'Gulf of Oman': 'arabigo', 'Gulf of Kutch': 'arabigo',
  'South China Sea': 'china-meridional', 'Gulf of Thailand': 'china-meridional', 'Gulf of Tonkin': 'china-meridional',
  'East China Sea': 'china-oriental', 'Yangtze River': 'china-oriental',
  'Sea of Japan': 'japon', 'Yellow Sea': 'amarillo', 'Bo Hai': 'amarillo',
  'Bering Sea': 'bering', 'Bristol Bay': 'bering',
  'Sea of Okhotsk': 'ojotsk', 'Shelikhova Gulf': 'ojotsk',
  'Coral Sea': 'coral', 'Great Barrier Reef': 'coral', 'Tasman Sea': 'tasmania',

  'Gulf of Mexico': 'mexico', 'Bahía de Campeche': 'mexico',
  'Persian Gulf': 'persico', 'Gulf of Alaska': 'alaska', 'Golfo de California': 'california',
  'Gulf of Guinea': 'guinea', 'Gulf of Aden': 'aden', 'Bay of Biscay': 'vizcaya',
  'Bay of Bengal': 'bengala', 'Hudson Bay': 'hudson', 'James Bay': 'hudson',
  'Río de la Plata': 'plata',

  // Lo demás se une a su océano
  'Golfo de Panamá': 'pacifico', 'Philippine Sea': 'pacifico', 'Celebes Sea': 'pacifico', 'Sulu Sea': 'pacifico',
  'Molucca Sea': 'pacifico', 'Ceram Sea': 'pacifico', 'Banda Sea': 'pacifico', 'Bismarck Sea': 'pacifico',
  'Solomon Sea': 'pacifico', 'Inner Sea': 'pacifico', 'Makassar Strait': 'pacifico', 'Luzon Strait': 'pacifico',
  'Taiwan Strait': 'pacifico', 'Korea Strait': 'pacifico', 'Bay of Plenty': 'pacifico', 'Cook Inlet': 'pacifico',
  'Columbia River': 'pacifico', 'Java Sea': 'pacifico',
  'Andaman Sea': 'indico', 'Laccadive Sea': 'indico', 'Gulf of Mannar': 'indico', 'Timor Sea': 'indico',
  'Arafura Sea': 'indico', 'Gulf of Carpentaria': 'indico', 'Mozambique Channel': 'indico',
  'Great Australian Bight': 'indico', 'Strait of Malacca': 'indico', 'Strait of Singapore': 'indico',
  'Labrador Sea': 'atlantico', 'Sargasso Sea': 'atlantico', 'Irish Sea': 'atlantico', 'Inner Seas': 'atlantico',
  'English Channel': 'atlantico', 'Bristol Channel': 'atlantico', 'Strait of Gibraltar': 'atlantico',
  'Straits of Florida': 'atlantico', 'Gulf of Saint Lawrence': 'atlantico', 'Gulf of Maine': 'atlantico',
  'Bay of Fundy': 'atlantico', 'Chesapeake Bay': 'atlantico', 'Ungava Bay': 'atlantico', 'Hudson Strait': 'atlantico',
  'Davis Strait': 'atlantico', 'Golfo San Jorge': 'atlantico', 'Amazon River': 'atlantico',
  'Norwegian Sea': 'artico', 'Greenland Sea': 'artico', 'Barents Sea': 'artico', 'White Sea': 'artico',
  'Kara Sea': 'artico', 'Laptev Sea': 'artico', 'Chukchi Sea': 'artico', 'Beaufort Sea': 'artico',
  'Baffin Bay': 'artico', 'Melville Bay': 'artico', 'Amundsen Gulf': 'artico', 'Viscount Melville Sound': 'artico',
  'The North Western Passages': 'artico',
  'Weddell Sea': 'antartico', 'Ross Sea': 'antartico', 'Amundsen Sea': 'antartico',
  'Bellingshausen Sea': 'antartico', 'Scotia Sea': 'antartico', 'Drake Passage': 'antartico',
};

const sinDueno = [];
const piezas = [];
for (const f of marinos.features) {
  const nombre = f.properties.name;
  const id = ASIGNAR[nombre];
  if (!id) { sinDueno.push(nombre); continue; }
  piezas.push({ type: 'Feature', id, properties: {}, geometry: f.geometry });
}
if (sinDueno.length) {
  console.error('Polígonos sin asignar:', sinDueno);
  process.exit(1);
}
const faltan = Object.keys(AGUAS).filter(id => !piezas.some(p => p.id === id));
if (faltan.length) { console.error('Masas de agua sin polígono:', faltan); process.exit(1); }

const antartida = paises.features.filter(f => f.properties.ADM0_A3 === 'ATA')
  .map(f => ({ type: 'Feature', id: 'ATA', properties: {}, geometry: f.geometry }));

let topo = topology({
  aguas: { type: 'FeatureCollection', features: piezas },
  antartida: { type: 'FeatureCollection', features: antartida },
});
topo = presimplify(topo);
topo = simplify(topo, quantile(topo, 0.3));

// Unir las piezas de cada masa de agua en una sola figura
const porId = {};
topo.objects.aguas.geometries.forEach(g => { (porId[g.id] = porId[g.id] || []).push(g); });
topo.objects.aguas.geometries = Object.keys(AGUAS).map(id => {
  const m = mergeArcs(topo, porId[id]);
  const a = AGUAS[id];
  return Object.assign(m, { id, properties: { n: a.n, a: a.a, t: a.t, r: a.r, p: 1 } });
});
const g0 = topo.objects.antartida.geometries;
topo.objects.antartida.geometries = [Object.assign(mergeArcs(topo, g0), { id: 'ATA' })];

// Volver a armar la topología ya simplificada (sin los pesos de la simplificación) y cuantizarla
const final = topology({
  aguas: feature(topo, topo.objects.aguas),
  antartida: feature(topo, topo.objects.antartida),
});
fs.writeFileSync(salida, JSON.stringify(quantize(final, 2e4)));
console.log('Listo:', salida, (fs.statSync(salida).size / 1024).toFixed(0) + ' KB', Object.keys(AGUAS).length, 'masas de agua');
