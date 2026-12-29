/* node --test pruebas/carga.test.cjs */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../js/carga.js'), 'utf8');
function cargar(fetch, Image = class {}) {
  const ctx = { fetch, Image, AbortController, setTimeout: (fn, ms) => setTimeout(fn, ms > 5000 ? 3000 : 1), clearTimeout, console };
  vm.createContext(ctx);
  vm.runInContext(source, ctx);
  return ctx.MundoCarga;
}
const ok = () => ({ok:true,json: async () => ({valido:true})});
const unavailable = () => ({ok:false,status:503});
test('reintenta dos fallos temporales y comparte una única carga', async () => {
  let calls=0;
  const api=cargar(async () => ++calls < 3 ? unavailable() : ok());
  const a=api.json('mapa.json'), b=api.json('mapa.json');
  assert.equal(a,b);
  assert.equal((await a).valido,true);
  assert.equal(calls,3);
  await api.json('mapa.json');
  assert.equal(calls,3);
});
test('un fallo agotado no queda bloqueado en cache; se puede reintentar', async () => {
  let online=false, calls=0;
  const api=cargar(async () => {calls++; return online ? ok() : unavailable()});
  await assert.rejects(api.json('mapa.json'));
  assert.equal(calls,3);
  online=true;
  assert.equal((await api.json('mapa.json')).valido,true);
  assert.equal(calls,4);
});
test('error permanente no provoca descargas repetidas', async () => {
  let calls=0;
  const api=cargar(async () => {calls++; return {ok:false,status:404}});
  await assert.rejects(api.json('no-existe.json'));
  assert.equal(calls,1);
});
test('JSON no válido puede recuperarse', async () => {
  let calls=0;
  const api=cargar(async () => ++calls < 2 ? {ok:true,json:()=>Promise.reject(new SyntaxError('JSON incompleto'))} : ok());
  assert.equal((await api.json('mapa.json')).valido,true);
  assert.equal(calls,2);
});
test('la cola de imágenes deduplica, limita a tres descargas y recoge errores', async () => {
  let activas=0, max=0, llamadas=0, falla=true;
  class Imagen {
    set src(url) {
      activas++; llamadas++; max=Math.max(max,activas);
      setTimeout(()=>{activas--; if(url==='d' && falla) this.onerror?.(); else this.onload?.()},3);
    }
    removeAttribute(){}
  }
  const api=cargar(async()=>ok(),Imagen);
  await assert.rejects(api.grupo(['a','b','a','c','d','e','f']));
  assert.equal(max,3);
  falla=false;
  await api.grupo(['a','b','c','d','e','f']);
  assert.equal(activas,0);
  assert.equal(llamadas,9);
});
test('la carga del SVG espera el evento real y descarta una imagen sustituida', async () => {
  class Svg extends EventTarget {
    setAttribute(k,v){this[k]=v;}
    removeAttribute(k){delete this[k];}
  }
  const api=cargar(async()=>ok());
  const svg=new Svg();
  let lista=false;
  const anterior=api.svgImagen(svg,'primera.webp');
  const rechazo=assert.rejects(anterior,/sustituida/);
  const nueva=api.svgImagen(svg,'segunda.webp').then(()=>{lista=true});
  await rechazo;
  assert.equal(lista,false);
  assert.equal(svg.href,'segunda.webp');
  svg.dispatchEvent(new Event('load'));
  await nueva;
  assert.equal(lista,true);
});
test('un fallo del SVG puede recuperarse con la misma URL',async()=>{
  class Svg extends EventTarget{
    setAttribute(k,v){this[k]=v;}
    removeAttribute(k){delete this[k];}
  }
  const api=cargar(async()=>ok());
  const svg=new Svg();
  const a=api.svgImagen(svg,'foto.webp');
  svg.dispatchEvent(new Event('error'));
  await assert.rejects(a,/mostrar/);
  const b=api.svgImagen(svg,'foto.webp');
  svg.dispatchEvent(new Event('load'));
  assert.equal(await b,'foto.webp');
});
test('la precarga deja una plaza libre y promociona en cola un recurso seleccionado',async()=>{
  const empezadas=[], resolver={};
  const api=cargar(url=>new Promise(r=>{empezadas.push(url);resolver[url]=r}));
  const fondo=api.precargar(['a','b','c','d'],true);
  await new Promise(r=>setImmediate(r));
  assert.deepEqual(empezadas,['a','b']);
  const urgente=api.json('d');
  await new Promise(r=>setImmediate(r));
  assert.deepEqual(empezadas,['a','b','d']);
  resolver.d(ok()); await urgente;
  resolver.a(ok()); await new Promise(r=>setImmediate(r));
  assert.ok(empezadas.includes('c'));
  resolver.b(ok()); resolver.c(ok()); await fondo;
  assert.equal(empezadas.filter(x=>x==='d').length,1);
});
test('la foto precargada en bytes se usa en el SVG sin otro fetch',async()=>{
  let llamadas=0;
  const ctx={fetch:async()=>{llamadas++;return {ok:true,blob:async()=>new Blob(['foto'],{type:'image/webp'})}},AbortController,setTimeout,clearTimeout,URL,Blob,console};
  vm.createContext(ctx);vm.runInContext(source,ctx);
  const api=ctx.MundoCarga;
  await api.precargar(['foto.webp']);
  assert.match(api.srcLista('foto.webp'),/^blob:/);
  await api.imagen('foto.webp');
  class Svg extends EventTarget{setAttribute(k,v){this[k]=v;}removeAttribute(k){delete this[k];}}
  const svg=new Svg();
  const listo=api.svgImagen(svg,'foto.webp');
  assert.equal(svg.href,api.srcLista('foto.webp'));
  svg.dispatchEvent(new Event('load')); await listo;
  assert.equal(llamadas,1);
  URL.revokeObjectURL(svg.href);
});
