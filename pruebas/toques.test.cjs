const test=require('node:test');
const assert=require('node:assert/strict');
const {MundoToques:T}=require('../js/toques.js');
const punto=(id,distancia,radio=5)=>({id,distancia,radio});
const lleno=(id,n)=>Array(n).fill(id);
function decidir(o){return T.resolver({interior:[],exterior:[],puntos:[],...o});}

test('punto visible de microestado tiene prioridad sobre país que lo rodea',()=>{
  assert.deepEqual(decidir({centro:'VAT',esPunto:true,puntos:[punto('VAT',1)],interior:lleno('ITA',8)}),{tipo:'elegir',id:'VAT'});
});
test('dos puntos superpuestos son ambiguos aunque el dibujo muestre uno encima',()=>{
  assert.deepEqual(decidir({centro:'MCO',esPunto:true,puntos:[punto('MCO',3),punto('SMR',4)]}),{tipo:'acercar'});
});
test('puntos distintos separados: tocar el centro elige con seguridad',()=>{
  assert.deepEqual(decidir({centro:'MCO',esPunto:true,puntos:[punto('MCO',2),punto('SMR',17)]}),{tipo:'elegir',id:'MCO'});
});
test('dos representaciones del mismo país no se confunden',()=>{
  assert.deepEqual(decidir({centro:'FJI',esPunto:true,puntos:[punto('FJI',1),punto('FJI',4)]}),{tipo:'elegir',id:'FJI'});
});
test('frontera entre dos países: ampliar sin decidir arbitrariamente',()=>{
  assert.deepEqual(decidir({centro:'CRI',interior:['CRI','CRI','CRI','PAN','PAN','PAN','CRI','PAN']}),{tipo:'acercar'});
});
test('toque firme dentro de un país con vecino próximo',()=>{
  assert.deepEqual(decidir({centro:'CRI',interior:[...lleno('CRI',6),'PAN','PAN'],exterior:lleno('PAN',12)}),{tipo:'elegir',id:'CRI'});
});
test('un país con microestado cercano no roba la selección',()=>{
  assert.deepEqual(decidir({centro:'ITA',interior:lleno('ITA',8),puntos:[punto('VAT',9)]}),{tipo:'acercar'});
});
test('costa cercana a una única isla o cuadro punteado',()=>{
  assert.deepEqual(decidir({centro:null,interior:['FJI',null,null,null],exterior:['FJI',null]}),{tipo:'elegir',id:'FJI'});
});
test('mar vacío y dos islas cercanas no gastan intentos',()=>{
  assert.equal(decidir({interior:[null,null]}).tipo,'nada');
  assert.equal(decidir({interior:['FJI','TON',null]}).tipo,'acercar');
});
test('un país que no forma parte de la modalidad no selecciona al vecino',()=>{
  assert.equal(decidir({fuera:true,interior:['CRI','CRI'],exterior:['CRI']} ).tipo,'nada');
});
test('un cráter visible conserva una zona de toque amplia al hacer zoom',()=>{
  assert.deepEqual(decidir({centro:'l-tycho',esPunto:true,puntos:[punto('l-tycho',22,25)],interior:lleno('l-nubes',8)}),{tipo:'elegir',id:'l-tycho'});
});
const e=(id,x=50,y=50,t=0)=>({id,x,y,t});
test('un gesto breve y quieto se resuelve en la coordenada de suelta',()=>{
  const g=T.crearGestos();g.abajo(e(1));g.mover(e(1,53,50,30));
  assert.deepEqual(g.arriba(e(1,53,50,50),false,true),{x:53,y:50});
});
test('arrastre de 8px, vuelta al origen o movimiento final nunca responden',()=>{
  const g=T.crearGestos();g.abajo(e(1));g.mover(e(1,58,50,30));g.mover(e(1,50,50,50));
  assert.equal(g.arriba(e(1,50,50,80),false,true),null);
  g.abajo(e(1));assert.equal(g.arriba(e(1,59,50,80),false,true),null);
});
test('pellizco: ninguno de los dos dedos responde al finalizar',()=>{
  const g=T.crearGestos();g.abajo(e(1));g.abajo(e(2,80,50,10));
  assert.equal(g.arriba(e(2,80,50,50),false,true),null);
  assert.equal(g.arriba(e(1,50,50,70),false,true),null);
  g.abajo(e(3));assert.ok(g.arriba(e(3,50,50,90),false,true));
});
test('cancelación, toque largo, soltar fuera y pulsar durante animación',()=>{
  const g=T.crearGestos();g.abajo(e(1));assert.equal(g.arriba(e(1,50,50,100),true,true),null);
  g.abajo(e(1));assert.equal(g.arriba(e(1,50,50,1000),false,true),null);
  g.abajo(e(1));assert.equal(g.arriba(e(1,50,50,100),false,false),null);
  g.abajo(e(1),true);assert.equal(g.arriba(e(1,50,50,100),false,true),null);
  g.abajo(e(1));g.reiniciar();assert.equal(g.arriba(e(1,50,50,100),false,true),null);
});
