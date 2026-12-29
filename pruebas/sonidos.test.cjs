const test = require('node:test'), assert = require('node:assert/strict');
const crear = require('../js/sonidos.js');
function fixture(search='', fail=false) {
  const eventos = {}, fuentes = [], pedidos = [];
  class AudioCtx {
    constructor() {this.state='suspended';this.currentTime=1;this.destination={};}
    resume(){this.state='running';return Promise.resolve();}
    decodeAudioData(data,ok){ok({duration:1});return Promise.resolve();}
    createBufferSource(){const s={connect(){},disconnect(){},start(){s.started=true;},stop(){s.stopped=true;if(s.onended)s.onended();}};fuentes.push(s);return s;}
    createGain(){return {connect(){},disconnect(){},gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){}}};}
  }
  const doc={hidden:false,addEventListener:(k,f)=>{eventos[k]=f;}};
  const win={location:{search},AudioContext:AudioCtx,addEventListener:(k,f)=>{eventos[k]=f;},fetch(url){pedidos.push(url);return fail?Promise.reject(Error('offline')):Promise.resolve({ok:true,arrayBuffer:()=>Promise.resolve(new ArrayBuffer(16))});}};
  return {api:crear(win,doc),eventos,fuentes,pedidos,doc};
}
const tick=()=>new Promise(r=>setImmediate(r));
test('precarga todos los sonidos una sola vez y no crea audio sin gesto real',async()=>{
  const f=fixture(); f.eventos['mundo-hobbit:precarga']();f.eventos['mundo-hobbit:precarga']();
  assert.equal(f.pedidos.length,4); assert.equal(f.api.estado().contexto,null);
  f.eventos.click({isTrusted:false});assert.equal(f.api.reproducir('acierto'),false);
  f.eventos.pointerup({isTrusted:true});await tick();
  assert.equal(f.api.estado().listos.length,4); assert.equal(f.api.reproducir('acierto'),true);
});
test('las señales no se acumulan y se interrumpen al ocultar o salir',async()=>{
  const f=fixture();f.eventos.click({isTrusted:true});await tick();
  assert.equal(f.api.reproducir('acierto'),true);assert.equal(f.api.reproducir('error'),true);
  assert.equal(f.fuentes[0].stopped,true);assert.equal(f.api.estado().ultimo,'error');
  f.doc.hidden=true;f.eventos.visibilitychange();assert.equal(f.fuentes[1].stopped,true);
  assert.equal(f.api.reproducir('perfecta'),false);f.doc.hidden=false;
  assert.equal(f.api.reproducir('perfecta'),true);f.api.detener();assert.equal(f.api.estado().sonando,false);
});
test('modo de comparación sin sonidos no descarga ni reproduce nada',()=>{
  const f=fixture('?sin-sonidos=1');assert.equal(f.api.estado().habilitado,false);
  assert.equal(f.pedidos.length,0);assert.equal(f.api.reproducir('acierto'),false);
});
test('si falla la descarga, no lanza error ni reproduce sonidos tardíos',async()=>{
  const f=fixture('',true);f.eventos.click({isTrusted:true});await tick();
  assert.equal(f.api.reproducir('acierto'),false);assert.equal(f.api.estado().reproducciones,0);
});
