// Construye data/mundo.json (TopoJSON) desde Natural Earth 50m (dominio público).
// Uso: cd herramientas && npm install && node construir-datos.js ne_50m_admin_0_countries.geojson ../data/mundo.json
const fs = require('fs');
const T = ''; // usa las dependencias de herramientas/package.json
const { topology } = require(T + 'topojson-server');
const { presimplify, simplify, quantile } = require(T + 'topojson-simplify');
const { mergeArcs, feature } = require(T + 'topojson-client');

const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = process.argv[3];

const CONT = { 'Africa': 'af', 'Asia': 'as', 'Europe': 'eu', 'North America': 'na', 'South America': 'sa', 'Oceania': 'oc' };
const contOverride = { SYC: 'af', MUS: 'af', MDV: 'as', CYP: 'eu', CYN: 'eu', IOA: 'as' };
const nameFix = {
  SWZ: 'Esuatini', NRU: 'Naoero (Nauru)', TWN: 'Taiwán', MMR: 'Myanmar (Birmania)', FSM: 'Micronesia', VAT: 'Vaticano',
  PSX: 'Palestina', CZE: 'República Checa', COG: 'República del Congo', SDS: 'Sudán del Sur',
  GNB: 'Guinea-Bisáu', TLS: 'Timor Oriental', BHS: 'Bahamas', NLD: 'Países Bajos',
};
// Se unen a otro país (misma geometría, sin frontera interna)
const mergeInto = { SOL: 'SOM', CYN: 'CYP' };
const notCountry = new Set(['SOL', 'CYN', 'KAS']);
const extraPlayable = new Set(['USA', 'GBR', 'NLD', 'NZL', 'FRA', 'FIN', 'DNK', 'CHN', 'AUS', 'ISR', 'PSX', 'KOS', 'KAZ', 'CUB']);

const feats = [];
for (const f of src.features) {
  const p = f.properties;
  const a3 = p.ADM0_A3;
  if (a3 === 'ATA') continue;
  let c = contOverride[a3] || CONT[p.CONTINENT] || null;
  const playable = !notCountry.has(a3) && (p.TYPE === 'Sovereign country' || p.TYPE === 'Sovereignty' || extraPlayable.has(a3));
  // territorios que NE marca como "Country" pero no son estados (Groenlandia, Aruba, etc.) quedan sin jugar
  let s = '';
  if (p.SUBREGION === 'Caribbean') s = 'car';
  else if (p.SUBREGION === 'Central America') s = 'cam';
  else if (['Melanesia', 'Micronesia', 'Polynesia'].includes(p.SUBREGION)) s = 'pac';
  feats.push({ type: 'Feature', id: a3, properties: { n: nameFix[a3] || p.NAME_ES, c, s, p: playable ? 1 : 0 }, geometry: f.geometry });
}
let topo = topology({ paises: { type: 'FeatureCollection', features: feats } });
topo = presimplify(topo);
topo = simplify(topo, quantile(topo, 0.6));

// unir geometrías
const geoms = topo.objects.paises.geometries;
const byId = Object.fromEntries(geoms.map(g => [g.id, g]));
const result = [];
for (const g of geoms) {
  if (mergeInto[g.id]) continue;
  const extra = Object.entries(mergeInto).filter(([k, v]) => v === g.id).map(([k]) => byId[k]);
  if (extra.length) {
    const m = mergeArcs(topo, [g, ...extra]);
    result.push(Object.assign(m, { id: g.id, properties: g.properties }));
  } else result.push(g);
}
topo.objects.paises.geometries = result;
// quitar propiedades de bbox innecesarias
const fc = feature(topo, topo.objects.paises);
// los países muy pequeños conservan su forma original (la simplificación los borraría)
const orig = Object.fromEntries(feats.map(f => [f.id, f]));
function dims(g) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  JSON.stringify(g.coordinates, (k, v) => { if (Array.isArray(v) && typeof v[0] === 'number') { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]); } return v; });
  return Math.max(x1 - x0, y1 - y0);
}
let kept = 0;
for (const f of fc.features) {
  const o = orig[f.id];
  if (o && !mergeInto[f.id] && !Object.values(mergeInto).includes(f.id) && (dims(o.geometry) < 2 || f.properties.s === 'car' || f.properties.s === 'pac')) { f.geometry = o.geometry; kept++; }
}
console.log('sin simplificar:', kept);
const { quantize } = require(T + 'topojson-client');
let topo2 = topology({ paises: fc });
topo2 = quantize(topo2, 1e5);
// conservar id
fs.writeFileSync(out, JSON.stringify(topo2));
const play = result.filter(g => g.properties.p);
console.log('features', result.length, 'jugables', play.length, 'bytes', fs.statSync(out).size);
const byC = {};
for (const g of play) (byC[g.properties.c] ||= []).push(g.properties.n);
for (const [k, v] of Object.entries(byC)) console.log(k, v.length, v.sort().join(', '));
console.log('NO jugables:', result.filter(g => !g.properties.p).map(g => g.id + ':' + g.properties.n).join(', '));
