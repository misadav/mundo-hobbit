// Construye data/costarica.json (TopoJSON) para la sección Costa Rica: 84 cantones, 7 provincias
// y, de fondo, Nicaragua y Panamá.
// Fuente de los límites: distritos de Costa Rica en GeoJSON de https://github.com/schweini/CR_distritos_geojson
// (licencia Apache-2.0), convertidos del mapa de distritos publicado en datos abiertos de geotecnologías
// (daticos-geotec). Esos datos son de antes de 2017, así que los tres cantones nuevos se arman con el
// distrito del que salieron: Río Cuarto (2017, antes distrito de Grecia), Monteverde (2021, antes distrito
// de Puntarenas) y Puerto Jiménez (2022, antes distrito de Golfito).
// Uso: cd herramientas && npm install && node construir-costarica.js <carpeta geojson de los distritos> ../data/mundo.json ../data/costarica.json
const fs = require('fs');
const path = require('path');
const { topology } = require('topojson-server');
const { presimplify, simplify, quantile } = require('topojson-simplify');
const { mergeArcs, feature, quantize } = require('topojson-client');

const carpeta = process.argv[2];
const mundo = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const salida = process.argv[4];

const PROVINCIAS = { 1: 'San José', 2: 'Alajuela', 3: 'Cartago', 4: 'Heredia', 5: 'Guanacaste', 6: 'Puntarenas', 7: 'Limón' };
const CANTONES = {
  101: 'San José', 102: 'Escazú', 103: 'Desamparados', 104: 'Puriscal', 105: 'Tarrazú', 106: 'Aserrí', 107: 'Mora',
  108: 'Goicoechea', 109: 'Santa Ana', 110: 'Alajuelita', 111: 'Vázquez de Coronado', 112: 'Acosta', 113: 'Tibás',
  114: 'Moravia', 115: 'Montes de Oca', 116: 'Turrubares', 117: 'Dota', 118: 'Curridabat', 119: 'Pérez Zeledón',
  120: 'León Cortés',
  201: 'Alajuela', 202: 'San Ramón', 203: 'Grecia', 204: 'San Mateo', 205: 'Atenas', 206: 'Naranjo', 207: 'Palmares',
  208: 'Poás', 209: 'Orotina', 210: 'San Carlos', 211: 'Zarcero', 212: 'Sarchí', 213: 'Upala', 214: 'Los Chiles',
  215: 'Guatuso', 216: 'Río Cuarto',
  301: 'Cartago', 302: 'Paraíso', 303: 'La Unión', 304: 'Jiménez', 305: 'Turrialba', 306: 'Alvarado', 307: 'Oreamuno',
  308: 'El Guarco',
  401: 'Heredia', 402: 'Barva', 403: 'Santo Domingo', 404: 'Santa Bárbara', 405: 'San Rafael', 406: 'San Isidro',
  407: 'Belén', 408: 'Flores', 409: 'San Pablo', 410: 'Sarapiquí',
  501: 'Liberia', 502: 'Nicoya', 503: 'Santa Cruz', 504: 'Bagaces', 505: 'Carrillo', 506: 'Cañas', 507: 'Abangares',
  508: 'Tilarán', 509: 'Nandayure', 510: 'La Cruz', 511: 'Hojancha',
  601: 'Puntarenas', 602: 'Esparza', 603: 'Buenos Aires', 604: 'Montes de Oro', 605: 'Osa', 606: 'Quepos',
  607: 'Golfito', 608: 'Coto Brus', 609: 'Parrita', 610: 'Corredores', 611: 'Garabito', 612: 'Monteverde',
  613: 'Puerto Jiménez',
  701: 'Limón', 702: 'Pococí', 703: 'Siquirres', 704: 'Talamanca', 705: 'Matina', 706: 'Guácimo'
};
// distritos que hoy son cantones
const NUEVOS = { 20306: 216, 60109: 612, 60702: 613 };

function leer(f) {
  const b = fs.readFileSync(f);
  try { return JSON.parse(b.toString('utf8')); } catch (e) { return JSON.parse(b.toString('latin1')); }
}

// quitar anillos vacíos o de menos de 4 puntos que vienen en algunos archivos
function limpiar(g) {
  const pols = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
    .map((pol) => pol.filter((anillo) => anillo && anillo.length >= 4))
    .filter((pol) => pol.length);
  return { type: 'MultiPolygon', coordinates: pols };
}

const distritos = {};
fs.readdirSync(carpeta).filter((f) => /^\d{5}\.geojson$/.test(f)).forEach((f) => {
  const d = leer(path.join(carpeta, f));
  const cod = parseInt(f, 10);
  const canton = NUEVOS[cod] || Math.floor(cod / 100);
  distritos['d' + cod] = { type: 'Feature', id: 'd' + cod, properties: { canton }, geometry: limpiar(d.geometry) };
});
console.log('distritos:', Object.keys(distritos).length);

// fondo: Nicaragua y Panamá del mapa del mundo
const vecinos = feature(mundo, mundo.objects.paises).features
  .filter((f) => f.id === 'NIC' || f.id === 'PAN')
  .map((f) => ({ type: 'Feature', id: f.id, properties: {}, geometry: f.geometry }));

let topo = topology({ distritos: { type: 'FeatureCollection', features: Object.values(distritos) },
  vecinos: { type: 'FeatureCollection', features: vecinos } }, 1e6);
topo = presimplify(topo);
topo = simplify(topo, quantile(topo, 0.12));

const geoms = topo.objects.distritos.geometries;
const porCanton = {};
geoms.forEach((g) => { (porCanton[g.properties.canton] = porCanton[g.properties.canton] || []).push(g); });
const faltan = Object.keys(CANTONES).filter((c) => !porCanton[c]);
const sobran = Object.keys(porCanton).filter((c) => !CANTONES[c]);
if (faltan.length || sobran.length) throw new Error('Cantones que no cuadran: ' + faltan + ' / ' + sobran);

const cantones = Object.keys(CANTONES).map((c) => {
  const g = mergeArcs(topo, porCanton[c]);
  g.id = 'C' + c;
  g.properties = { n: CANTONES[c], pv: Math.floor(c / 100), p: 1 };
  return g;
});
const provincias = Object.keys(PROVINCIAS).map((p) => {
  const g = mergeArcs(topo, geoms.filter((x) => Math.floor(x.properties.canton / 100) === +p));
  g.id = 'P' + p;
  g.properties = { n: PROVINCIAS[p], pv: +p, p: 1 };
  return g;
});
topo.objects = {
  vecinos: { type: 'GeometryCollection', geometries: topo.objects.vecinos.geometries.map((g) => Object.assign(g, { properties: { n: g.id === 'NIC' ? 'Nicaragua' : 'Panamá', p: 0 } })) },
  cantones: { type: 'GeometryCollection', geometries: cantones },
  provincias: { type: 'GeometryCollection', geometries: provincias }
};
// quitar los arcos que ya no usa nadie y bajar la precisión
const usados = new Set();
function marcar(arcs) { arcs.forEach((a) => (Array.isArray(a) ? marcar(a) : usados.add(a < 0 ? ~a : a))); }
Object.values(topo.objects).forEach((o) => o.geometries.forEach((g) => marcar(g.arcs || [])));
const nuevoIndice = {};
const arcos = [];
topo.arcs.forEach((a, i) => { if (usados.has(i)) { nuevoIndice[i] = arcos.length; arcos.push(a); } });
function renumerar(arcs) { return arcs.map((a) => (Array.isArray(a) ? renumerar(a) : (a < 0 ? ~nuevoIndice[~a] : nuevoIndice[a]))); }
Object.values(topo.objects).forEach((o) => o.geometries.forEach((g) => { if (g.arcs) g.arcs = renumerar(g.arcs); }));
topo.arcs = arcos;
// los arcos de topojson-server ya vienen cuantizados; se pasan a coordenadas y se vuelven a cuantizar más fino
const t = topo.transform;
if (t) {
  topo.arcs = topo.arcs.map((arc) => { let x = 0, y = 0; return arc.map((p) => { x += p[0]; y += p[1]; return [x * t.scale[0] + t.translate[0], y * t.scale[1] + t.translate[1]]; }); });
  delete topo.transform;
}
topo = quantize(topo, 2e5);
fs.writeFileSync(salida, JSON.stringify(topo));
console.log('cantones:', cantones.length, 'provincias:', provincias.length, 'bytes:', fs.statSync(salida).size);
