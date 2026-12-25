import * as THREE from 'three';
import {Gfx} from './gfx.js';
import {makeMap,MAPS,INFO} from './maps.js';
import {loadBake} from './bakeload.js';
import {CFG,loadProps,propLight} from './models.js';
import {Audio3} from './audio.js';
import {Bodies} from './enemies.js';
import {ViewModel} from './weapons.js';
import {Game} from './game.js';
const $=s=>document.querySelector(s),E=id=>document.getElementById(id);
const wait=()=>new Promise(r=>setTimeout(r,0));
const touch=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
// ---------- ayarlar
const S={q:'oto',sens:1,vol:.8,mos:true,gr:true,ar:true,map:'sanatoryum',mode:'temizle',dif:0,gun:'ak'};
try{Object.assign(S,JSON.parse(localStorage.getItem('kayitta')||'{}'));}catch(e){}
const save=()=>{try{localStorage.setItem('kayitta',JSON.stringify(S));}catch(e){}};
if(!MAPS[S.map])S.map='sanatoryum';
const Q={dusuk:{maxH:540,tex:512,sun:2048,fl:512,ssr:false},orta:{maxH:720,tex:1024,sun:2048,fl:1024,ssr:true},yuksek:{maxH:900,tex:1024,sun:4096,fl:1024,ssr:true},ultra:{maxH:1300,tex:2048,sun:4096,fl:2048,ssr:true}};
const qz=()=>S.q==='oto'?(touch?Q.dusuk:Q.yuksek):Q[S.q];
CFG.k=qz().tex<=512?2:1;const G=new Gfx(E('c'),{scale:1,...qz()});const A=new Audio3();A.vol=S.vol;
let state='load',game,lv,T=0,last=0,ammoT=0,radioT=0;
const show=id=>{for(const s of document.querySelectorAll('.scr'))s.classList.toggle('on',s.id===id);};
const prog=(p,t)=>{$('#bar i').style.width=(p*100).toFixed(0)+'%';if(t)E('ltx').textContent=t;};
const fail=e=>{console.error(e);show('load');E('ltx').textContent='Açılamadı: '+(e&&e.message||e)+'. Sayfayı yenile; sorun sürerse WebGL2 destekleyen bir tarayıcı dene.';};
// ---------- arayüz köprüsü
const ui={radio(w,t,d=0){setTimeout(()=>{if(state!=='play'&&state!=='menu')return;E('radio').innerHTML='';const b=document.createElement('b');b.textContent=w;E('radio').append(b,t);E('radio').classList.add('show');radioT=4.6;A.play('squelch',{g:.4,rv:0});},d*1000);},
  ammo(){const [a,b]=game.pl.ammoText();E('ammo').textContent=a;const s=document.createElement('span');s.textContent=b+' · '+game.pl.D.ad;E('ammo').append(s);E('ammo').classList.add('show');ammoT=1.9;},
  white(w){E('wh').style.opacity=w>.01?Math.min(1,w*1.25).toFixed(3):0;},
  debrief(win,st,mode){state='deb';unlock();G.state.dead=0;const wave=mode==='hayatta';E('dh').textContent=win?'Bölge temiz':wave?`${Math.max(0,st.wave-1)} dalga dayandın`:'Sinyal kesildi';const acc=st.shots?Math.round(st.hits/st.shots*100):0;const f=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
    const R=[['Süre',f(st.t)],['Etkisiz hale getirilen',st.kills],['Baştan vurulan',st.heads],['Atılan mermi',st.shots],['İsabet','%'+acc],['Seken mermi',st.ric],['Duvar delen mermi',st.pen]];E('ds').replaceChildren(...R.map(([a,b])=>{const d=document.createElement('div');d.className='row';const s=document.createElement('span'),k=document.createElement('b');s.textContent=a;k.textContent=b;d.append(s,k);return d;}));
    E('ev').replaceChildren(...st.events.map(([t,x])=>{const d=document.createElement('div'),s=document.createElement('span');s.textContent=f(t);d.append(s,x);return d;}));E('osd').hidden=true;E('touch').classList.remove('on');E('ammo').classList.remove('show');E('radio').classList.remove('show');show('deb');}};
// ---------- girdi
const inp={mx:0,my:0,x:0,y:0,fire:false,fireP:false,ads:false,sprint:false,crouch:false,lean:0};const K={};let free=false,rT=0;
const locked=()=>document.pointerLockElement===E('c');
async function lock(){if(touch)return;try{const p=E('c').requestPointerLock({unadjustedMovement:true});if(p&&p.then)await p.catch(async e=>{if(e.name==='NotSupportedError'){await E('c').requestPointerLock();}else throw e;});setTimeout(()=>{if(!locked())free=true;},350);}catch(e){free=true;}}
function unlock(){if(document.pointerLockElement)document.exitPointerLock();}
const sens=()=>.0021*S.sens;
addEventListener('mousemove',e=>{if(state!=='play'||touch)return;if(!locked()&&!free)return;const c=x=>Math.max(-250,Math.min(250,x));inp.mx+=c(e.movementX)*sens();inp.my+=c(e.movementY)*sens();if(free&&!locked()){inp.ex=(e.clientX/innerWidth-.5)*2;}});
addEventListener('mousedown',e=>{if(state!=='play'||touch)return;if(e.target.closest('button'))return;if(!locked()&&!free){lock();return;}if(e.button===0){inp.fire=inp.fireP=true;}if(e.button===2)inp.ads=true;});
addEventListener('mouseup',e=>{if(e.button===0)inp.fire=false;if(e.button===2)inp.ads=false;});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(state!=='play'||game.pl.dead)return;swap(e.deltaY>0?1:-1);},{passive:true});
let swT=0;function swap(d){if(T-swT<.28)return;swT=T;const p=game.pl,i=p.inv.indexOf(p.id);p.equip(p.inv[(i+d+p.inv.length)%p.inv.length]);}
const act={KeyR:()=>{rT=T;},KeyF:()=>light(),KeyL:()=>{game.pl.laser=!game.pl.laser;A.play('click',{g:.6,rv:.1});},KeyC:()=>{inp.crouch=!inp.crouch;A.play('cloth',{g:.6,rv:.1});},KeyG:()=>game.throwFlash(),Digit1:()=>game.pl.equip('ak'),Digit2:()=>game.pl.equip('m4'),Digit3:()=>game.pl.equip('pompali'),Digit4:()=>game.pl.equip('tabanca')};
const light=()=>{game.pl.fl=!game.pl.fl;A.play('click',{g:.8,rv:.15});};
addEventListener('keydown',e=>{if(e.code==='Escape'&&E('set').classList.contains('on')){closeSet();return;}if(state!=='play')return;if(e.code==='Escape'||e.code==='KeyP'){pause();return;}if(['Space','Tab','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.repeat)return;K[e.code]=1;if(!game.pl.dead&&act[e.code])act[e.code]();});
addEventListener('keyup',e=>{K[e.code]=0;if(e.code==='KeyR'&&state==='play'&&!game.pl.dead){if(T-rT<.32)game.pl.reload();}});
addEventListener('blur',()=>{for(const k in K)K[k]=0;inp.fire=inp.ads=false;if(state==='play'&&!window.TEST)pause();});
document.addEventListener('pointerlockchange',()=>{if(!locked()&&state==='play'&&!free&&!window.TEST)pause();});
function readKeys(){if(!touch){inp.x=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0);inp.y=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0);inp.sprint=!!(K.ShiftLeft||K.ShiftRight);inp.lean=(K.KeyE?1:0)-(K.KeyQ?1:0);if(K.KeyR&&T-rT>.36&&rT>0){ui.ammo();ammoT=.4;}}if(free&&!locked()&&Math.abs(inp.ex||0)>.86)inp.mx+=Math.sign(inp.ex)*(Math.abs(inp.ex)-.86)*.16;}
// dokunmatik
if(touch){let j=null,l=null;const c=E('c'),jo=E('joy');c.addEventListener('pointerdown',e=>{if(state!=='play')return;c.setPointerCapture(e.pointerId);if(e.clientX<innerWidth*.42&&!j)j={id:e.pointerId,x:e.clientX,y:e.clientY};else if(!l)l={id:e.pointerId,x:e.clientX,y:e.clientY};});
  c.addEventListener('pointermove',e=>{if(j&&e.pointerId===j.id){const dx=e.clientX-j.x,dy=e.clientY-j.y,q=Math.hypot(dx,dy)||1,m=Math.min(1,q/52);inp.x=dx/q*m;inp.y=-dy/q*m;inp.sprint=q>84&&inp.y>.7;jo.firstElementChild.style.transform=`translate(${dx/q*m*39}px,${dy/q*m*39}px)`;}else if(l&&e.pointerId===l.id){inp.mx+=(e.clientX-l.x)*.0052*S.sens;inp.my+=(e.clientY-l.y)*.0052*S.sens;l.x=e.clientX;l.y=e.clientY;}});
  const up=e=>{if(j&&e.pointerId===j.id){j=null;inp.x=inp.y=0;inp.sprint=false;jo.firstElementChild.style.transform='';}if(l&&e.pointerId===l.id)l=null;};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  for(const b of E('touch').querySelectorAll('button')){const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();if(state!=='play')return;const p=game.pl;if(k==='fire'){inp.fire=inp.fireP=true;b.setPointerCapture(e.pointerId);}else if(k==='ads'){inp.ads=!inp.ads;b.classList.toggle('hot',inp.ads);}else if(k==='reload')p.reload();else if(k==='crouch'){inp.crouch=!inp.crouch;b.classList.toggle('hot',inp.crouch);}else if(k==='light')light();else if(k==='next')swap(1);else if(k==='nade')game.throwFlash();else pause();});if(k==='fire'){b.addEventListener('pointermove',e=>{if(b.lx!==undefined){inp.mx+=(e.clientX-b.lx)*.005*S.sens;inp.my+=(e.clientY-b.ly)*.005*S.sens;}b.lx=e.clientX;b.ly=e.clientY;});const u=()=>{inp.fire=false;b.lx=undefined;};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);}}}
// ---------- akış
let cur=null,busy=false;
async function loadMap(id){if(cur===id)return;show('load');state='load';prog(.05,'Harita kuruluyor: '+INFO[id].ad);await wait();await wait();if(game)game.squad.clear();const old=G.lv;lv=makeMap(id);prog(.3,'Eşyalar yerleştiriliyor');await wait();await loadProps(G,lv,p=>prog(.3+p*.28));G.setLevel(lv);prog(.6,'Işık yükleniyor');await loadBake(G,id);await propLight(lv,id);prog(.8,'Yansımalar alınıyor');await wait();G.captureEnv();if(game)game.setMap(lv);cur=id;prog(.95);await wait();}
let camI=0,camT=0;
function menuCam(dt){camT+=dt;const C=lv.cams;if(camT>11){camT=0;camI=(camI+1)%C.length;G.state.glitch=1;G.first=true;}const k=C[camI%C.length],c=G.cam;const s=Math.sin(camT*.28)*.5;c.position.set(k[0]+Math.sin(T*.7)*.004,k[1]+Math.sin(T*1.1)*.005,k[2]);c.rotation.set(k[4]+Math.sin(T*.9)*.003,k[3]+s*.10,Math.sin(T*.6)*.004);c.fov=G.baseFov;G.angV.set(0,0);G.state.glitch=Math.max(0,G.state.glitch-dt*2.5);const U=G.U;U.flOn.value=lv.menuLight?.8:0;if(lv.menuLight){U.flP.value.copy(c.position).add(new THREE.Vector3(0,-.12,0));U.flD.value.set(0,0,-1).applyQuaternion(c.quaternion);}U.ptP.value[0].w=0;}
function toMenu(){state='menu';unlock();free=false;G.state.dead=G.state.dmg=G.state.blood=G.state.crack=0;ui.white(0);E('osd').hidden=true;E('touch').classList.remove('on');E('ammo').classList.remove('show');E('radio').classList.remove('show');game.on=false;game.pl.dead=true;game.pl.vm.root.visible=false;game.pl.lz.visible=false;if(game.pl.fig)game.pl.fig.sh.visible=game.pl.fig.gs.visible=false;game.squad.clear();game.fx.clear();camT=0;camI=0;const C=lv.cams;G.cam.position.set(C[0][0],C[0][1],C[0][2]);game.pl.pos.set(-50,0,-50);
  const near=C.flatMap(k=>game.W.spots.map(s=>[Math.hypot(s.x-k[0],s.z-k[2]),s]).sort((a,b)=>a[0]-b[0]).slice(1,3).map(q=>q[1]));for(const s of [...new Set(near)].slice(0,5))game.squad.spawn(s.clone());G.first=true;show('menu');}
async function begin(){if(busy)return;busy=true;try{await A.start();A.c.resume();lock();if(cur!==S.map){await loadMap(S.map);}for(const k in K)K[k]=0;Object.assign(inp,{mx:0,my:0,x:0,y:0,fire:false,fireP:false,ads:false,sprint:false,crouch:false,lean:0});for(const b of E('touch').querySelectorAll('.hot'))b.classList.remove('hot');G.state.dead=G.state.dmg=G.state.blood=G.state.crack=0;ui.white(0);game.white=0;game.nextW=undefined;game.start({mode:S.mode,dif:S.dif,gun:S.gun});if(lv.dark){game.pl.fl=true;}show('');E('osd').hidden=false;E('touch').classList.toggle('on',touch);E('c').focus();state='play';last=0;if(!touch&&!S.seen){S.seen=1;save();setTimeout(()=>ui.radio('Tuşlar','WASD yürü, Shift koş, sağ tık nişan, Q/E eğil, C çömel, R doldur, F fener, L lazer, G flaş',0),6500);}}catch(e){fail(e);}busy=false;}
function pause(){if(state!=='play')return;state='pause';unlock();E('touch').classList.remove('on');inp.fire=inp.ads=false;show('pause');if(A.ok)A.c.suspend();}
function resume(){if(A.ok)A.c.resume();lock();show('');E('touch').classList.toggle('on',touch);state='play';last=0;}
let back='menu';const openSet=()=>{back=state==='pause'?'pause':state==='deb'?'deb':'menu';show('set');};const closeSet=()=>{save();show(back);};
// ---------- kurulum
const seg=(id,items,key,cb)=>{const el=E(id);const dr=()=>{el.replaceChildren(...items.map(([v,t])=>{const b=document.createElement('button');b.textContent=t;b.className=S[key]===v?'on':'';b.setAttribute('aria-pressed',S[key]===v);b.onclick=()=>{S[key]=v;save();dr();cb&&cb(v);};return b;}));};dr();};
function buildUI(){
  const draw=()=>E('maps').replaceChildren(...Object.keys(MAPS).map((id,i)=>{const b=document.createElement('button');b.className='clip'+(S.map===id?' on':'');b.setAttribute('aria-pressed',S.map===id);const im=document.createElement('img');im.alt='';im.src='assets/'+id+'.webp';const em=document.createElement('em');em.textContent=INFO[id].saat;const n=document.createElement('b');n.textContent=INFO[id].ad;const s=document.createElement('small');s.textContent=INFO[id].alt;b.append(im,em,n,s);b.onclick=()=>{S.map=id;save();draw();};return b;}));draw();
  seg('mode',[['temizle','Binayı temizle'],['hayatta','Hayatta kal']],'mode');seg('dif',[[0,'Çaylak'],[1,'Tecrübeli'],[2,'Gerçekçi']],'dif');seg('gun',[['ak','KR-47'],['m4','M-15'],['pompali','SG-12'],['tabanca','PX-38']],'gun');
  seg('q',[['oto','Oto'],['dusuk','Düşük'],['orta','Orta'],['yuksek','Yüksek'],['ultra','Ultra']],'q',()=>{G.q={...G.q,maxH:qz().maxH,ssr:qz().ssr,scale:1};G.resize();});
  const rg=(id,k,cb)=>{const e=E(id);e.value=S[k];e.oninput=()=>{S[k]=+e.value;cb&&cb(S[k]);save();};};rg('sens','sens');rg('vol','vol',v=>A.setVol(v));const ck=(id,k,cb)=>{const e=E(id);e.checked=S[k];e.onchange=()=>{S[k]=e.checked;cb();save();};};const ap=()=>{G.state.mos=S.mos?1:0;G.state.grain=S.gr?1:.25;G.state.comp=S.gr?1:0;if(game)game.autoR=S.ar;};ck('mos','mos',ap);ck('gr','gr',ap);ck('ar','ar',ap);ap();ui.apply=ap;
  E('keys').replaceChildren(...[['Yürü','W A S D'],['Koş','Shift'],['Ateş / nişan','Sol tık / sağ tık'],['Doldur / şarjöre bak','R / R basılı'],['Eğil','Q  E'],['Çömel','C'],['Fener','F'],['Lazer','L'],['Flaş bombası','G'],['Silah değiştir','1–4 veya tekerlek'],['Duraklat','Esc veya P']].map(([a,b])=>{const d=document.createElement('div');d.className='row';const s=document.createElement('span'),k=document.createElement('kbd');s.textContent=a;k.textContent=b;d.append(s,k);return d;}));
  E('go').onclick=begin;E('again').onclick=begin;E('again2').onclick=()=>{begin();};E('res').onclick=resume;E('quit').onclick=E('quit2').onclick=()=>{if(A.ok)A.c.resume();toMenu();};E('setx').onclick=closeSet;for(const b of document.querySelectorAll('[data-open]'))b.onclick=openSet;
}
// ---------- döngü
const pad=n=>String(n).padStart(2,'0');let clkT=0,fA=0,fN=0,cool=3;
function clock(){const d=new Date(),z=-d.getTimezoneOffset()/60;E('clk').textContent=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${z<0?'-':'+'}${pad(Math.abs(z)|0)}00`;}
function frame(now){requestAnimationFrame(frame);if(state==='load'||!game||window.MAN)return;const raw=last?(now-last)/1000:.016;last=now;const dt=Math.min(.05,raw);
  if(state==='pause'||state==='deb'&&!document.hasFocus())return;tick(dt);
  // uyarlanır çözünürlük
  if(S.q==='oto'&&state==='play'&&raw<.2){fA+=raw;fN++;cool-=raw;if(fN>=70){const m=fA/fN;fA=fN=0;if(cool<0){const s=G.q.scale;let n=s;if(m>1/47)n=Math.max(.55,s*.87);else if(m<1/59&&s<1&&G.upOK!==false)n=Math.min(1,s*1.08);if(n!==s){if(n<s&&G.lastUp)G.upOK=false;G.lastUp=n>s;G.q.scale=n;G.resize();cool=n<s?2.5:8;}}}}}
function tick(dt){T+=dt;if((clkT-=dt)<=0){clkT=.25;clock();}if(ammoT>0&&(ammoT-=dt)<=0)E('ammo').classList.remove('show');if(radioT>0&&(radioT-=dt)<=0)E('radio').classList.remove('show');
  if(state==='play'){readKeys();game.update(dt,inp);}else{if(state==='menu')menuCam(dt);game.squad.update(dt,game.pl);game.heads();if(state==='deb'){G.state.glitch=Math.max(0,G.state.glitch-dt);}}
  game.render(dt,T);}
addEventListener('resize',()=>{G.resize();});
E('c').addEventListener('webglcontextlost',e=>{e.preventDefault();fail('Ekran kartı bağlantısı koptu');state='load';});
(async()=>{try{buildUI();prog(.03,'Yüzeyler üretiliyor');await wait();await G.init(p=>prog(.03+p*.37));prog(.42,'Harita kuruluyor: '+INFO[S.map].ad);await wait();lv=makeMap(S.map);prog(.44,'Eşyalar yerleştiriliyor');await loadProps(G,lv,p=>prog(.44+p*.12));G.setLevel(lv);prog(.57,'Işık yükleniyor');await loadBake(G,S.map);await propLight(lv,S.map);prog(.66,'Yansımalar alınıyor');await wait();G.captureEnv();cur=S.map;prog(.7,'Kişiler ve silahlar hazırlanıyor');await wait();await Promise.all([Bodies.load(G,p=>prog(.7+p*.2)),ViewModel.load(G)]);game=new Game(G,A,ui);game.setMap(lv);prog(.96);ui.apply();await wait();toMenu();window.K={G,game,A,inp,S,tick,begin,ui,keys:K,THREE,get state(){return state;},set state(v){state=v;}};requestAnimationFrame(frame);document.documentElement.dataset.ready='1';}catch(e){fail(e);}})();
