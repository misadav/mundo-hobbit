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

// ---------- Países pequeños tapados por un punto o por el dedo ----------
const medidas=m=>id=>m[id]||null;
const cerca=o=>T.pequenosCerca({bajo:[],anillo:[],desvio:0,...o});
test('Israel bajo el punto de Palestina: ampliar en vez de elegir el punto',()=>{
  const p=cerca({esPunto:true,dueno:'PSX',desvio:4,bajo:['ISR'],anillo:['ISR','JOR'],medir:medidas({ISR:{t:15,fino:5},JOR:{t:16,fino:14}})});
  assert.equal(p.tapado,'ISR');
  assert.deepEqual(decidir({centro:'PSX',esPunto:true,puntos:[punto('PSX',4)],...p}),{tipo:'acercar'});
});
test('el centro de un punto sigue eligiendo el punto: Vaticano y Luxemburgo',()=>{
  const m=medidas({ITA:{t:65,fino:40},BEL:{t:15,fino:11},DEU:{t:45,fino:38}});
  for(const [dueno,bajo] of [['VAT',['ITA']],['LUX',['LUX']]]){
    const p=cerca({esPunto:true,dueno,desvio:1,bajo,anillo:['ITA','BEL','DEU'],medir:m});
    assert.equal(p.tapado,null);
    assert.deepEqual(decidir({centro:dueno,esPunto:true,puntos:[punto(dueno,1)],...p}),{tipo:'elegir',id:dueno});
  }
});
test('Esuatini y Lesoto junto al dedo: ampliar aunque casi todo alrededor sea Sudáfrica',()=>{
  const p=cerca({esPunto:false,dueno:'ZAF',anillo:['ZAF','SWZ'],medir:medidas({SWZ:{t:8,fino:6},ZAF:{t:80,fino:70}})});
  assert.deepEqual(p,{tapado:null,diminutos:['SWZ']});
  assert.deepEqual(decidir({centro:'ZAF',interior:[...lleno('ZAF',7),'SWZ'],...p}),{tipo:'acercar'});
  assert.deepEqual(decidir({centro:'SWZ',interior:lleno('SWZ',8),diminutos:['SWZ']}),{tipo:'elegir',id:'SWZ'});
});
test('sin otros vecinos a la vista, un país diminuto también hace ampliar (salida directa de resolver)',()=>{
  assert.deepEqual(decidir({centro:'ZAF',interior:lleno('ZAF',8),exterior:lleno('ZAF',12),diminutos:['SWZ']}),{tipo:'acercar'});
  assert.deepEqual(decidir({centro:'ZAF',interior:lleno('ZAF',8),exterior:lleno('ZAF',12),diminutos:[]}),{tipo:'elegir',id:'ZAF'});
});
test('la ayuda solo actúa en Países y Capitales > Busca el país, nunca en el repaso',()=>{
  const con=(juego,mas)=>T.ayudaPequenos({juego,repaso:false,zoom:1,zoomMaximo:30,...mas});
  assert.equal(con('paises'),true);assert.equal(con('capitales-buscar'),true);
  for(const juego of ['capitales-elegir','banderas','cr-provincias','cr-cantones','cr-volcanes','cr-parques','mares-oceanos','cordilleras','desiertos','montanas','volcanes','sistema-solar','luna','constelaciones','estrellas','galaxias',null])
    assert.equal(con(juego),false,String(juego));
  assert.equal(con('paises',{repaso:true}),false);
});
test('con el zoom al máximo la ayuda se apaga y ningún país queda bloqueado',()=>{
  for(const zoomMaximo of [30,60]){
    assert.equal(T.ayudaPequenos({juego:'paises',zoom:zoomMaximo,zoomMaximo}),false);
    assert.equal(T.ayudaPequenos({juego:'paises',zoom:zoomMaximo*.9,zoomMaximo}),true);
  }
  assert.deepEqual(decidir({centro:'PSX',esPunto:true,puntos:[punto('PSX',2)],interior:lleno('PSX',8)}),{tipo:'elegir',id:'PSX'});
});
test('ampliar de 2,5 en 2,5 siempre llega al máximo',()=>{
  for(const maximo of [30,60]){let k=1,pasos=0;while(T.ayudaPequenos({juego:'paises',zoom:k,zoomMaximo:maximo})){k=Math.min(maximo,k*2.5);pasos++;assert.ok(pasos<=5);}}
});
// Datos tomados de El mundo entero a 393 px: el dato largo achica el mapa y mueve el dedo de "ampliar" a "elegir".
// Pasa igual con la ayuda y sin ella; estas pruebas fijan que la ayuda no lo empeora.
test('Chile a 5 px: con el mapa alto amplía y con el mapa bajo elige Argentina, con o sin ayuda',()=>{
  const alto={centro:'ARG',interior:['ARG','ARG','ARG','CHL','CHL','CHL','ARG','ARG'],exterior:['ARG','CHL']};
  const bajo={centro:'ARG',interior:['ARG','ARG','ARG','ARG','CHL','CHL','ARG','ARG'],exterior:['ARG','CHL','URY']};
  for(const ayuda of [{},cerca({esPunto:false,dueno:'ARG',anillo:['ARG','CHL'],medir:medidas({CHL:{t:58,fino:14},ARG:{t:50,fino:30}})})]){
    assert.deepEqual(decidir({...alto,...ayuda}),{tipo:'acercar'});
    assert.deepEqual(decidir({...bajo,...ayuda}),{tipo:'elegir',id:'ARG'});
  }
});
test('Madagascar a 5 px: sobre el punto de Comoras elige Comoras; apenas fuera, amplía, con o sin ayuda',()=>{
  const comun={centro:'COM',esPunto:true,interior:['MDG','COM','COM','COM'],exterior:['MUS','TZA','SYC']};
  for(const ayuda of [{},{tapado:null,diminutos:[]}]){
    assert.deepEqual(decidir({...comun,puntos:[punto('COM',4.4,4),punto('MUS',12.3,4),punto('SYC',13.4,4)],...ayuda}),{tipo:'elegir',id:'COM'});
    assert.deepEqual(decidir({...comun,puntos:[punto('COM',5.3,4.2),punto('MUS',13.4,4.2),punto('SYC',15.3,4.2)],...ayuda}),{tipo:'acercar'});
  }
});
