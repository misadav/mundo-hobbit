'use strict';
(() => {
 const $=id=>document.getElementById(id); const whole=$('intro'),scene=$('scenery'),space=$('space'),stars=$('stars'),shell=$('globeShell'),landmark=$('landmark'),diorama=landmark.firstElementChild,hero=$('hero'),info=$('flightInfo'),loc=$('introLocation'),final=$('final'),wordmark=$('wordmark'),progress=$('progress').firstElementChild,smokeCanvas=$('smokeCanvas'),smokeCtx=smokeCanvas.getContext('2d');
 const stops=[
  {name:'Volcán Arenal',region:'Costa Rica',ll:[-84.70,10.46]},
  {name:'Gran Cañón',region:'Estados Unidos · Norteamérica',ll:[-112.14,36.06]},
  {name:'Cataratas del Iguazú',region:'Argentina y Brasil · Sudamérica',ll:[-54.44,-25.69]},
  {name:'Aurora boreal',region:'Paisaje nórdico · Europa',ll:[18.95,69.65]},
  {name:'Pirámides de Egipto',region:'Guiza · África',ll:[31.13,29.98]},
  {name:'Gran Muralla China',region:'China · Asia',ll:[116.57,40.43]}
 ];
 const OPEN_END=2.20, STOP_DUR=1.05, GLOBE_END=8.50, WRITE_START=8.75, WRITE_END=11.1, END=12.0;
 const ns='http://www.w3.org/2000/svg';
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t)}, easeOut=t=>1-Math.pow(1-clamp(t),3);
 const mobile=()=>innerHeight>innerWidth;
 let idleRaf=0, idleStart=0, idleLast=0;
 let currentStop=-1, start=0, elapsed=0, raf=0, playing=false, paused=false, completed=false, globeLoaded=false, land=null, boundaries=null, lastDraw=-1000, lastMatrix=null, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const proj=d3.geoOrthographic().translate([480,480]).scale(416).clipAngle(90).precision(.65);
 const path=d3.geoPath(proj), grat=d3.geoGraticule10();
 let seed=57; function rand(){seed=(seed*16807)%2147483647;return seed/2147483647;}
 for(let i=0;i<115;i++){const s=document.createElement('i'),size=rand()*2+1;s.style.cssText='width:'+size+'px;height:'+size+'px;left:'+(rand()*100)+'%;top:'+(rand()*100)+'%;opacity:'+(rand()*.45+.08);stars.appendChild(s)}
 // Rosa de los vientos en el borde del globo.
 const dial=$('dial');
 for(let i=0;i<120;i++){
   const tick=document.createElementNS(ns,'path');
   tick.setAttribute('transform','rotate('+3*i+' 480 480)');
   tick.setAttribute('d',i%30===0?'M480 5L488 31L480 48L472 31Z':'M480 43v-'+(i%5===0?18:7));
   tick.setAttribute('opacity',i%5===0?'.95':'.46');
   dial.appendChild(tick);
 }
 const earthVisited=$('visited');
 const markerEls=stops.map(()=>{const c=document.createElementNS(ns,'circle');c.setAttribute('r','5.5');c.setAttribute('fill','#ffe2a1');c.setAttribute('stroke','#145148');c.setAttribute('stroke-width','2');earthVisited.appendChild(c);return c});
 function buildLetters(){
   const title='Mundo Hobbit';const font='bold 111px Georgia, "Times New Roman", serif';const ctx=document.createElement('canvas').getContext('2d');ctx.font=font;
  const widths=[...title].map(c=>ctx.measureText(c).width-1.1);const total=widths.reduce((a,b)=>a+b,0);const ratio=Math.min(1,910/total);const g=document.createElementNS(ns,'g');g.setAttribute('transform','translate('+((1000-total*ratio)/2)+',0) scale('+ratio+',1)');wordmark.appendChild(g);
  let x=0,index=0,chars=[];for(let j=0;j<title.length;j++){const char=title[j];if(char!==' '){const el=document.createElementNS(ns,'text');el.setAttribute('x',x);el.setAttribute('y','116');el.setAttribute('class','letter');el.textContent=char;el.style.strokeDasharray='340';el.style.strokeDashoffset='340';el.style.fillOpacity='0';g.appendChild(el);chars.push({el,index:index++,x:(1000-total*ratio)/2+x*ratio,width:widths[j]*ratio})}x+=widths[j]}
  return chars;
 }
 const letters=buildLetters();
 // Each target is sampled from the actual title glyphs. The particles originate in the
 // passing helicopter's wake, drift down in turbulent curls, and coalesce into those targets.
 // No text is visible until the smoke has already made the words.
 const smokeMask=document.createElement('canvas');smokeMask.width=1000;smokeMask.height=145;
 const maskCtx=smokeMask.getContext('2d',{willReadFrequently:true});
 maskCtx.fillStyle='#fff';maskCtx.font='bold 111px Georgia, "Times New Roman", serif';
 for(const letter of letters)maskCtx.fillText(letter.el.textContent,letter.x,116);
 const pixels=maskCtx.getImageData(0,0,1000,145).data;
 let smokeseed=9137;const sr=()=>{smokeseed=smokeseed*16807%2147483647;return smokeseed/2147483647;};
 const targets=[];let minWord=1000,maxWord=0;
 for(let y=6;y<140;y+=3)for(let x=0;x<1000;x+=3){
   if(pixels[(y*1000+x)*4+3]>105){targets.push({x:x+(sr()-.5)*1.4,y:y+(sr()-.5)*1.4,r:sr(),noise:sr()*Math.PI*2,drift:sr()-.5});minWord=Math.min(minWord,x);maxWord=Math.max(maxWord,x)}
 }
 function inverseEase(v){let a=0,b=1;for(let i=0;i<12;i++){let m=(a+b)/2;if(ease(m)<v)a=m;else b=m}return (a+b)/2}
 for(const p of targets){
   const u=clamp((p.x-minWord)/Math.max(1,maxWord-minWord));
   p.birth=WRITE_START+.035+(WRITE_END-WRITE_START-.50)*inverseEase(u)+(sr()-.5)*.13;
   p.life=.52+sr()*.26; p.swirl=sr()*2-1;
 }
 // A low-cost procedural plume texture: irregular soft billows, not points or confetti.
 const puff=document.createElement('canvas');puff.width=puff.height=96;const pc=puff.getContext('2d');
 const cloudsPuff=[[48,48,39,.88],[35,40,23,.35],[60,35,25,.35],[54,66,21,.28],[28,58,18,.3]];
 for(const [x,y,r,a] of cloudsPuff){
   const g=pc.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'rgba(255,242,192,'+a+')');g.addColorStop(.32,'rgba(251,220,151,'+(a*.65)+')');
   g.addColorStop(.64,'rgba(236,174,84,'+(a*.21)+')');g.addColorStop(1,'rgba(222,147,58,0)');
   pc.fillStyle=g;pc.fillRect(x-r,y-r,r*2,r*2);
 }
 const wisps=[];
 for(let j=0;j<96;j++)wisps.push({birth:WRITE_START+j*.024,life:.56+sr()*.45,angle:sr()*Math.PI*2,bias:sr()-.5,bill:sr()});
 let smokeDims=[0,0,0],lastSmoke=-10000,wasSmoke=false;
 function resizeSmoke(W,H){const dpr=Math.min(devicePixelRatio||1,1.5);if(smokeDims[0]!==W||smokeDims[1]!==H||smokeDims[2]!==dpr){smokeCanvas.width=Math.round(W*dpr);smokeCanvas.height=Math.round(H*dpr);smokeCtx.setTransform(dpr,0,0,dpr,0,0);smokeDims=[W,H,dpr];lastSmoke=-10000}}
 function sourceAt(t,W,H,mob,landscape){
   const q=clamp((t-WRITE_START)/(WRITE_END-WRITE_START)),w=mob?Math.min(W*.54,248):Math.min(W*.30,H*.37,340);
   const craftW=w*.48;const cx=lerp(W*.19,W*.82,ease(q)), cy=H*(mob?.43:.425)-Math.sin(q*Math.PI)*H*.024;
   return {x:cx-craftW*.43,y:cy-craftW*.015,w:craftW};
 }
 function renderSmoke(t,W,H,mob,landscape,force){
   resizeSmoke(W,H);
   if(t<WRITE_START||t>END+.15){if(wasSmoke){smokeCtx.clearRect(0,0,W,H);wasSmoke=false}return}
   if(!force&&t>=lastSmoke&&t-lastSmoke<1/32)return;lastSmoke=t;wasSmoke=true;
   smokeCtx.clearRect(0,0,W,H);const rect=wordmark.getBoundingClientRect(),ratio=rect.width/1000;
   const tx=p=>rect.left+p.x*ratio,ty=p=>rect.top+p.y*(rect.height/145);
   const fade=1-ease((t-11.38)/.65);
   // Broad, translucent eddies billow out of the tail while the smaller smoke curls
   // travel into the outline of the letters. The origin follows the actual aircraft.
   for(const f of wisps){
    const d=t-f.birth;if(d<0||d>f.life)continue;const u=d/f.life,o=sourceAt(f.birth,W,H,mob,landscape),sz=(12+f.bill*20+u*27)*(mob?.65:1);
    const x=o.x-(12+f.bill*23)*u+Math.sin(u*6+f.angle)*(7+13*u);
    const y=o.y+lerp(0,H*.078,u*u)+Math.cos(u*7+f.angle)*9*u;
    smokeCtx.globalAlpha=.29*Math.sin(Math.PI*clamp(u+.06))*(1-u*.35);
    smokeCtx.drawImage(puff,x-sz/2,y-sz/2,sz,sz);
   }
   // Advect each sampled bit of smoke from the wake, through a curled descending path,
   // then softly settle it into its place on the title. The target is never a mask wipe.
   for(const f of targets){
    if(t<f.birth)continue;const u=clamp((t-f.birth)/f.life),e=easeOut(u),o=sourceAt(f.birth,W,H,mob,landscape),x1=tx(f),y1=ty(f);
    const curl=Math.sin((u*2.2+f.noise)*Math.PI)*Math.sin(Math.PI*u);
    const curl2=Math.cos(u*7.8+f.noise)*Math.sin(Math.PI*u);
    const drift=(mob?12:24)*f.swirl;
    const x=lerp(o.x,x1,e)+curl*drift;
    const y=lerp(o.y,y1,ease(u))+curl2*(mob?9:18)+Math.sin(Math.PI*u)*Math.max(0,(y1-o.y)*.12);
    const radius=lerp((4+f.r*5)*(mob?.67:1),Math.max(1.45,5.3*ratio),ease(u));
    smokeCtx.globalAlpha=clamp((.18+.45*ease(u))*Math.min(1,(t-f.birth)/.08)*fade,0,.8);
    smokeCtx.drawImage(puff,x-radius,y-radius,radius*2,radius*2);
   }
   smokeCtx.globalAlpha=1;
 }
 function revealWord(t){
   // Fade in the fully formed word only once the particle cloud already occupies it.
   // This consolidates the final title for readability without drawing each letter separately.
   const settled=ease((t-11.35)/.52);
   for(const l of letters){l.el.style.strokeDashoffset='0';l.el.style.strokeOpacity=String(settled*.62);l.el.style.fillOpacity=String(settled);}
 }
 function showStop(i){
  if(currentStop===i)return;currentStop=i;const stop=stops[i];
  $('stopName').textContent=stop.name;$('stopRegion').textContent=stop.region;$('stopCounter').textContent=String(i+1).padStart(2,'0')+' / 06';
  $('flightDots').querySelectorAll('i').forEach((el,j)=>el.classList.toggle('seen',j<=i));
  diorama.style.backgroundPosition=(i%3)*50+'% '+Math.floor(i/3)*100+'%';
  $('status').textContent=stop.name+', '+stop.region;
 }
 function getSegment(t){
  const q=clamp((t-OPEN_END)/STOP_DUR,0,5.99999),i=Math.floor(q),f=q-i;
  const prev=stops[Math.max(0,i-1)].ll,to=stops[i].ll;
  const interp=d3.geoInterpolate(prev,to);const center=interp(ease(clamp(f/.50)));
  return {i,f,center};
 }
 function projectRoute(seg,extraSpin){
  const rot=[-seg.center[0]+extraSpin,-seg.center[1],0];proj.rotate(rot);
  $('graticule').setAttribute('d',path(grat)||'');
  if(land){$('landPath').setAttribute('d',path(land)||'');$('countries').setAttribute('d',path(boundaries)||'');}
  let coords=[];for(let j=1;j<=seg.i;j++){
   const a=stops[j-1].ll,b=stops[j].ll,ip=d3.geoInterpolate(a,b);const fraction=j===seg.i?ease(clamp(seg.f/.75)):1;
   for(let k=0;k<=24;k++)coords.push(ip(k/24*fraction));
  }
  $('routePath').setAttribute('d',coords.length>1?(path({type:'LineString',coordinates:coords})||''):'');
  const center=[-rot[0],-rot[1]];
  markerEls.forEach((p,i)=>{const v=proj(stops[i].ll),visible=i<=seg.i&&d3.geoDistance(stops[i].ll,center)<Math.PI/2-.005;p.setAttribute('cx',v[0]);p.setAttribute('cy',v[1]);p.style.display=visible?'':'none'});
  return {p:proj(stops[seg.i].ll),visible:d3.geoDistance(stops[seg.i].ll,center)<1.32};
 }
 let rotorRate, lowpass, pan, audioCtx=null,noise=null,mainGain=null,amp=null,audioOn=true,audioDisponible=true;
 function initSound(){
  if(audioCtx && audioCtx.state!=='closed')return;
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio){audioDisponible=false;return;}
  audioCtx=new Audio();const n=audioCtx.sampleRate*2,buf=audioCtx.createBuffer(1,n,audioCtx.sampleRate),arr=buf.getChannelData(0);
  let last=0;for(let k=0;k<n;k++){last=(last+.07*(Math.random()*2-1))/1.07;arr[k]=last*2.8}
  noise=audioCtx.createBufferSource();noise.buffer=buf;noise.loop=true;const filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=290;lowpass=filter;const trem=audioCtx.createOscillator();trem.frequency.value=12;rotorRate=trem;const depth=audioCtx.createGain();depth.gain.value=.42;const center=audioCtx.createConstantSource?audioCtx.createConstantSource():null;if(center)center.offset.value=.55;amp=audioCtx.createGain();amp.gain.value=center?0:.55;mainGain=audioCtx.createGain();mainGain.gain.value=0;
  noise.connect(filter).connect(amp).connect(mainGain);
  pan=audioCtx.createStereoPanner?.();
  if(pan)mainGain.connect(pan).connect(audioCtx.destination);
  else mainGain.connect(audioCtx.destination);
  // Brisa suave en el despegue. Comparte el control de volumen con el rotor.
  const wind=audioCtx.createBiquadFilter(),air=audioCtx.createGain();
  wind.type='bandpass';wind.frequency.value=790;wind.Q.value=.58;air.gain.value=.105;
  noise.connect(wind).connect(air).connect(mainGain);trem.connect(depth).connect(amp.gain);if(center)center.connect(amp.gain);noise.start();trem.start();if(center)center.start();
 }
 function startSound(){
  if(!audioOn||!audioDisponible||completed||reduced)return;
  try{
   initSound();
   if(!audioCtx){audioDisponible=false;return;}
   if(audioCtx.state!=='running')audioCtx.resume().then(()=>{soundLevel()}).catch(()=>{});
   soundLevel();
  }catch(e){
   // Si la creación quedó a mitad, no se reutiliza un grafo inválido.
   if(audioCtx&&audioCtx.state!=='closed')audioCtx.close().catch(()=>{});
   audioCtx=null;mainGain=null;rotorRate=null;lowpass=null;pan=null;

  }
 }
 function soundLevel(t=elapsed){if(mainGain&&audioCtx){const fade=1-ease((t-10.7)/1.1);const close=1-ease((t-1.05)/1.35), now=audioCtx.currentTime;
  rotorRate.frequency.setTargetAtTime(11.2+2.2*Math.sin(Math.PI*ease(t/2.65))+.35*Math.sin(t*2),now,.09);
  lowpass.frequency.setTargetAtTime(215+close*155,now,.12);
  if(pan)pan.pan.setTargetAtTime(clamp((parseFloat(hero.style.left)/innerWidth-.5)*1.2,-.55,.55)||0,now,.1);
  const vol=audioOn&&playing&&!paused&&!completed&&!document.hidden?(.115+.052*close)*fade:0;mainGain.gain.setTargetAtTime(vol,audioCtx.currentTime,.12)}}
 function heroStyle(x,y,w,rot=0,opacity=1){
  hero.style.left=x+'px';hero.style.top=y+'px';hero.style.width=w+'px';hero.style.transform='translate(-50%,-50%) rotate('+rot+'deg)';hero.style.opacity=String(opacity);
 }
 function setOpacity(el,v){el.style.opacity=String(clamp(v));}
 function setFinalPos(p){
  final.style.visibility='visible';final.classList.toggle('ready',p>.1);final.style.opacity=String(p);
 }
 function frame(t,force=false){
  const W=innerWidth,H=whole.clientHeight||innerHeight,mob=mobile(),landscape=innerHeight<=510&&!mob;
  progress.style.width=100*clamp(t>=END?1:segundos/DURACION)+'%';const a=ease(t/1.9);
  const big=mob?Math.min(W*.94,H*.49):Math.min(W*.59,H*.89,790);
  const small=mob?Math.min(W*.40,H*.205,210):Math.min(W*.28,H*.40,300);
  const initial={x:W*(mob?.5:.66),y:H*(mob?.673:.58),w:big};
  const fly={x:W*(mob?.67:.72),y:H*(mob?.21:.31),w:small};
  const cross=ease((t-1.78)/.62),finalTrans=ease((t-GLOBE_END)/.65);
  setOpacity(scene,1-cross);setOpacity($('dawn'),1-cross);
  // Ancla la cima y el sol dentro del encuadre móvil, incluso durante el acercamiento.
  if(mob){
    const width=H*1672/941;
    const offset=Math.min(width-W,Math.max(0,width*.21-W*.46));
    scene.style.backgroundPosition=-offset+'px center';
  }else scene.style.backgroundPosition='';
  scene.style.transform='scale('+lerp(1.015,mob?1.084:1.14,a)+') translateX('+(-a*1.1)+'%)';
  setOpacity(loc,1-ease((t-1.5)/.42));loc.setAttribute('aria-hidden',String(t>=1.95));setOpacity(space,cross);setOpacity(stars,cross*.9);
  setOpacity(shell,cross*(1-finalTrans*.69));
  shell.style.transform='translate(-50%,-50%) scale('+lerp(.68,1,cross)*(1-finalTrans*.10)+')';
  shell.style.top=lerp(mob?42:48,mob?28.5:36,finalTrans)+'%';
  setOpacity($('clouds'),cross*(1-finalTrans)*.85);
  let seg=getSegment(Math.min(t,GLOBE_END-.00001));
  info.setAttribute('aria-hidden',String(t<OPEN_END-.1 || t>=GLOBE_END+.15));
  if(t>=OPEN_END-.1 && t<GLOBE_END+.15){showStop(seg.i);const arrive=ease(seg.f/.23);
    info.style.transform='translateY('+(1-arrive)*10+'px)';
    setOpacity(info,cross*(1-finalTrans)*(.38+.62*arrive));}else{setOpacity(info,0);}
  const markerAlpha=cross*(1-finalTrans)*ease(clamp((seg.f-.12)/.31))*ease(clamp((1-seg.f)/.15));
  if((t>=1.6&&t<GLOBE_END+.6)||t>=GLOBE_END){
    if(force||t-lastDraw>1/30||t<lastDraw){
      lastDraw=t;lastMatrix=projectRoute(seg,t>GLOBE_END?-(t-GLOBE_END)*2.5:0);
    }
    const v=lastMatrix;if(v){landmark.style.left=(v.p[0]/9.6)+'%';landmark.style.top=(v.p[1]/9.6)+'%';landmark.style.transform='translate(-50%,-56%) scale('+lerp(.80,1,ease(seg.f/.35))+')';setOpacity(landmark,v.visible?markerAlpha:0);}
  }else setOpacity(landmark,0);
  if(t<OPEN_END){
    const u=ease(t/2.2),q=ease(clamp((t-1.12)/1.08));
    heroStyle(lerp(initial.x+Math.sin(t*2)*W*.009,fly.x,q),lerp(initial.y-H*.035*u,fly.y,q),lerp(initial.w,fly.w,q),lerp(-1.5,-5,q),Math.min(1,.72+ease(t/.26)*.28));
  }else if(t<GLOBE_END){
    const p=(t-OPEN_END)/(GLOBE_END-OPEN_END),theta=p*Math.PI*2;
    const x=W*(mob?.67:.72)+Math.sin(theta)*W*(mob?.099:.10);
    const y=H*(mob?.21:.31)+Math.sin(theta*1.5)*H*(mob?.021:.075);
    heroStyle(x,y,small*(1+.07*Math.sin(theta*2)),-5*Math.cos(theta)+Math.sin(theta)*2);
  }else{
    const k=ease((t-GLOBE_END)/(WRITE_START-GLOBE_END)),q=clamp((t-WRITE_START)/(WRITE_END-WRITE_START));const w=mob?Math.min(W*.54,248):Math.min(W*.30,H*.37,340);
    const heroEnd={x:W*.50,y:H*(mob?.282:landscape?.23:.255),w};
    const bx=W*.19,ex=W*.82;
    let x,y,ww,rot;
    if(t<WRITE_START){x=lerp(fly.x,bx,k);y=lerp(fly.y,H*(mob?.43:.425),k);ww=lerp(small,w*.48,k);rot=lerp(-5,3,k)}
    else if(t<WRITE_END){x=lerp(bx,ex,ease(q));y=H*(mob?.43:.425)-Math.sin(q*Math.PI)*H*.024;ww=w*.48;rot=3;}
    else {const f=ease((t-WRITE_END)/(END-WRITE_END));x=lerp(ex,heroEnd.x,f);y=lerp(H*(mob?.43:.425),heroEnd.y,f);ww=lerp(w*.48,w,f);rot=lerp(3,0,f);}
    heroStyle(x,y+Math.sin(t*3)*2,ww,rot);
  }
  if(t>=GLOBE_END){
    setFinalPos(finalTrans);const q=clamp((t-WRITE_START)/(WRITE_END-WRITE_START));revealWord(t);
    setOpacity(final.querySelector('.title-ornament'),ease((q-.5)/.4));const ft=ease((t-10.75)/.9);setOpacity($('tagline'),ft);setOpacity($('begin'),ease((t-11.08)/.64));setOpacity($('again'),ease((t-11.15)/.72));$('begin').disabled=t<11.5;$('again').disabled=t<11.5;
  } else {final.style.opacity='0';final.style.visibility='hidden';final.classList.remove('ready');revealWord(0);}
  renderSmoke(t,W,H,mob,landscape,force);
  soundLevel(t);
 }
 // Tiempo de vuelo real (16.8 s) y tiempo interno del efecto de escritura.
 // Cada destino permanece 1.65 s. Pausar conserva el instante exacto.
 const DURACION=16.8;
 let segundos=0;
 function tiempoEscena(s){
   if(s<2.8)return s*OPEN_END/2.8;
   if(s<12.7)return OPEN_END+(s-2.8)*STOP_DUR/1.65;
   if(s<13.35)return GLOBE_END+(s-12.7)*(WRITE_START-GLOBE_END)/.65;
   return WRITE_START+(s-13.35)*(END-WRITE_START)/(DURACION-13.35);
 }
 function tick(now){if(!playing||paused)return;segundos=Math.min(DURACION,(now-start)/1000);elapsed=segundos>=DURACION?END:tiempoEscena(segundos);frame(elapsed);if(elapsed>=END){finish();return;}raf=requestAnimationFrame(tick)}
 function idle(now){if(!completed||whole.hidden||document.hidden||reduced)return;if(now-idleLast>=66){idleLast=now;const delta=(now-idleStart)/1000;hero.style.marginTop=3*Math.sin(delta*1.8)+'px';}if(now-idleStart<40000)idleRaf=requestAnimationFrame(idle)}
 function finish(){playing=false;paused=false;completed=true;elapsed=END;cancelAnimationFrame(raf);frame(END,true);$('pause').hidden=true;$('skip').textContent='Ir al menú';$('status').textContent='Mundo Hobbit. El mundo está esperando que lo descubras.';soundLevel();progress.style.width='100%';idleStart=performance.now();idleLast=idleStart;cancelAnimationFrame(idleRaf);if(!reduced)idleRaf=requestAnimationFrame(idle)}
 function play(){cancelAnimationFrame(raf);cancelAnimationFrame(idleRaf);hero.style.marginTop='';whole.classList.remove('paused');whole.hidden=false;$('pause').hidden=false;$('pause').textContent='Pausar';$('skip').textContent='Saltar intro';currentStop=-1;showStop(0);$('status').textContent='Comienza el vuelo desde Costa Rica.';completed=false;lastDraw=-1000;elapsed=0;segundos=0;paused=false;playing=true;start=performance.now();frame(0,true);if(audioOn&&!reduced)startSound();if(reduced){finish();return;}raf=requestAnimationFrame(tick)}
 function pause(){if(completed||!playing)return;paused=!paused;whole.classList.toggle('paused',paused);if(paused){cancelAnimationFrame(raf);$('pause').textContent='Continuar';soundLevel();}else{start=performance.now()-segundos*1000;$('pause').textContent='Pausar';if(audioOn)startSound();raf=requestAnimationFrame(tick);soundLevel()}}
 function menu(){cancelAnimationFrame(raf);cancelAnimationFrame(idleRaf);playing=false;paused=false;completed=true;soundLevel();whole.hidden=true;if(window.parent!==window){window.parent.postMessage({type:'mundo-hobbit:menu'},location.origin)}else{location.replace('../index.html?sin-bienvenida=1')}}
 // Algunos navegadores requieren un gesto antes de desbloquear Web Audio.
 function desbloquearAudio(evento){
   // Se respeta la política del navegador: si el autoplay está permitido, no hace falta tocar nada.
   // Si está bloqueado, un gesto real cualquiera durante el vuelo lo activa, sin botones extra.
   if(evento && !evento.isTrusted)return;
   if(!completed && (!audioCtx || audioCtx.state!=='running')) startSound();
 }
 for(const tipo of ['pointerup','touchend','click','keydown']){
   document.addEventListener(tipo,desbloquearAudio,{capture:true,passive:true});
 }
 $('pause').addEventListener('click',pause);$('skip').addEventListener('click',menu);$('begin').addEventListener('click',menu);$('again').addEventListener('click',play);window.addEventListener('resize',()=>{if(!whole.hidden)frame(elapsed,true)});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(playing&&!paused)pause();soundLevel();cancelAnimationFrame(idleRaf);}
  else {if(completed&&!reduced){idleStart=performance.now();idleLast=idleStart;idleRaf=requestAnimationFrame(idle);}else if(!paused){desbloquearAudio();}}
 });
 window.addEventListener('pagehide',()=>{if(playing&&!paused)pause();cancelAnimationFrame(raf);cancelAnimationFrame(idleRaf);if(mainGain&&audioCtx&&audioCtx.state!=='closed')mainGain.gain.setValueAtTime(0,audioCtx.currentTime);});
 window.addEventListener('focus',()=>{if(!document.hidden&&!paused)desbloquearAudio()});
 // Pedir permiso de reproducción desde el inicio, incluso mientras se cargan las imágenes.
 // La ganancia es cero hasta que empieza realmente el vuelo; si el navegador la suspende,
 // no se retrasa la cinemática ni se insiste con temporizadores.
 if(!reduced&&!document.hidden)startSound();
 if(window.parent!==window)window.parent.postMessage({type:'mundo-hobbit:ready'},location.origin);
 // Await the local map and all visual resources before starting, so no black flashes are shown.
 const preload=p=>new Promise(resolve=>{const img=new Image();img.onload=img.onerror=resolve;img.src=p});
 Promise.all([fetch('../data/mundo.json?v=26').then(r=>r.json()).then(topo=>{land={type:'Feature',geometry:topojson.merge(topo,topo.objects.paises.geometries)};boundaries=topojson.mesh(topo,topo.objects.paises,(a,b)=>a!==b);globeLoaded=true;}).catch(()=>{}),preload('assets/arenal.webp'),preload('assets/landmarks.webp'),preload('assets/helicopter.webp')]).then(()=>{play();if(window.parent!==window)window.parent.postMessage({type:'mundo-hobbit:recursos-listos'},location.origin)});
 frame(0,true);
})();
