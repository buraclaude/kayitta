import * as THREE from 'three';
import {Gfx} from './gfx.js';
import {makeMap,MAPS,INFO} from './maps.js';
import {loadBake,cekBake} from './bakeload.js';
import {loadProps,propLight,cekHarita,tamBoy} from './models.js';
import {Audio3} from './audio.js';
import {Bodies} from './enemies.js';
import {ViewModel} from './weapons.js';
import {Game} from './game.js';
const $=s=>document.querySelector(s),E=id=>document.getElementById(id);
const cev=DIL.t; // dil
const wait=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();r();};c.port2.postMessage(0);}); // setTimeout arka plandaki sekmede yavaşlar
// iPhone ve iPad 'any-pointer:fine' da bildirebiliyor; telefon ve tabletlerde yalnız ona güvenilmez.
const touch=navigator.maxTouchPoints>0&&/iPhone|iPod|iPad|Android|Macintosh/.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
// ---------- ayarlar
const S={q:'oto',sens:1,vol:.8,mos:true,gr:true,ar:true,map:'sanatoryum',mode:'temizle',dif:0,gun:'ak'};
try{Object.assign(S,JSON.parse(localStorage.getItem('kayitta')||'{}'));}catch(e){}
const save=()=>{try{localStorage.setItem('kayitta',JSON.stringify(S));}catch(e){}};
if(!MAPS[S.map])S.map='sanatoryum';S.dil=DIL.dil;
const Q={dusuk:{maxH:540,tex:512,sun:2048,fl:512,ssr:false},orta:{maxH:720,tex:1024,sun:2048,fl:1024,ssr:true},yuksek:{maxH:900,tex:1024,sun:4096,fl:1024,ssr:true},ultra:{maxH:1300,tex:2048,sun:4096,fl:2048,ssr:true}};
const qz=()=>S.q==='oto'?(touch?Q.dusuk:Q.yuksek):Q[S.q];
const hafif=()=>qz().tex<=512;let hazir=false,bekle=false;let G;try{G=new Gfx(E('c'),{scale:1,...qz()});}catch(e){for(const s of document.querySelectorAll('.scr'))s.classList.toggle('on',s.id==='load');E('ltx').textContent=cev('Bu tarayıcı oyunun ihtiyaç duyduğu WebGL2 özelliğini açamadı. Chrome, Edge ya da Safari ile dene.');throw e;}const A=new Audio3();A.vol=S.vol;
let sonuc=null,state='load',game,lv,T=0,last=0,ammoT=0,radioT=0;
const show=id=>{for(const s of document.querySelectorAll('.scr'))s.classList.toggle('on',s.id===id);};
const prog=(p,t)=>{const y=(p*100).toFixed(0)+'%';$('#bar i').style.width=y;if(t)E('ltx').textContent=t;E('yuk').textContent=p<1&&!hazir?cev('Hazırlanıyor %{0}',y.slice(0,-1)):'';};
const afis=id=>{const a=E('afis'),u='assets/afis-'+id+'.webp';a.classList.remove('yok');if(!a.src.endsWith(u))a.src=u;};
const fail=e=>{console.error(e);show('load');E('ltx').textContent=cev('Açılamadı: {0}. Sayfayı yenile; sorun sürerse WebGL2 destekleyen bir tarayıcı dene.',e&&e.message||e);};
// ---------- arayüz köprüsü
const ui={radio(w,t,d=0){setTimeout(()=>{if(state!=='play'&&state!=='menu')return;E('radio').innerHTML='';const b=document.createElement('b');b.textContent=cev(w);E('radio').append(b,t);E('radio').classList.add('show');radioT=4.6;A.play('squelch',{g:.4,rv:0});},d*1000);},
  soz(w,t){if(state!=='play')return;const b=document.createElement('b');b.textContent=cev(w);E('radio').replaceChildren(b,t);E('radio').classList.add('show');radioT=2.4;}, // yakındaki birinin sözü, telsiz cızırtısı yok
  is(v){E('is').classList.toggle('show',v&&!touch);const b=E('bag');b.classList.toggle('hot',v);b.textContent=cev(v?'Kelepçele':'Bağır');},
  kapi(h){const k=h===null||h===undefined,t=E('touch');t.classList.toggle('kapi',!k);t.classList.toggle('acik',h===2);E('ks').classList.toggle('show',!k&&!touch&&(S.kap|0)<8);E('ks').classList.toggle('acik',h===2);if(!k)for(const e of [E('ks1'),E('kb1')])e.textContent=cev(h===0?'Arala':'Kapat');if(h===0&&!S.kip){S.kip=1;save();ui.radio('Tuşlar',cev(touch?'Arala düğmesine dokun, kapı aralanır. Basılı tutarsan yavaşça açılır.':'Boşluk kapıyı aralar, basılı tutarsan yavaşça açar. X tekmeler.'),0);}},
  kapiOldu(){if((S.kap|0)<8){S.kap=(S.kap|0)+1;save();}},
  ammo(){const [a,b]=game.pl.ammoText();E('ammo').textContent=a;const s=document.createElement('span');s.textContent=b+' · '+game.pl.D.ad;E('ammo').append(s);E('ammo').classList.add('show');ammoT=1.9;},
  white(w){E('wh').style.opacity=w>.01?Math.min(1,w*1.25).toFixed(3):0;},
  debrief(win,st,mode){state='deb';unlock();G.state.dead=0;sonuc=[win,st,mode];ui.sonuc();E('osd').hidden=true;E('touch').classList.remove('on');E('ammo').classList.remove('show');E('radio').classList.remove('show');show('deb');},
  sonuc(){const [win,st,mode]=sonuc,wave=mode==='hayatta';E('dh').textContent=st.neden==='rehine'?cev('Rehine vuruldu'):win?cev('Bölge temiz'):wave?cev('{0} dalga dayandın',Math.max(0,st.wave-1)):cev('Sinyal kesildi');const acc=st.shots?Math.round(st.hits/st.shots*100):0;const f=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
    const R=[['Süre',f(st.t)],['Etkisiz hale getirilen',st.kills],['Baştan vurulan',st.heads],['Kelepçelenen',st.tutuklu],...(st.rehineN?[['Bulunan rehine',st.rehine+' / '+st.rehineN]]:[]),...(st.silahsiz?[['Teslim olmuşken vurulan',st.silahsiz]]:[]),['Atılan mermi',st.shots],['İsabet',cev('%{0}',acc)],['Seken mermi',st.ric],['Duvar delen mermi',st.pen]];E('ds').replaceChildren(...R.map(([a,b])=>{const d=document.createElement('div');d.className='row';const s=document.createElement('span'),k=document.createElement('b');s.textContent=cev(a);k.textContent=b;if(a==='Teslim olmuşken vurulan')k.style.color='var(--rec)';d.append(s,k);return d;}));
    E('ev').replaceChildren(...st.events.map(([t,...x])=>{const d=document.createElement('div'),s=document.createElement('span');s.textContent=f(t);d.append(s,cev(...x));return d;}));}};
// ---------- girdi
const inp={mx:0,my:0,x:0,y:0,fire:false,fireP:false,ads:false,sprint:false,crouch:false,lean:0};const K={};let free=false,rT=0;
const locked=()=>document.pointerLockElement===E('c');
async function lock(){if(touch||locked())return;try{const p=E('c').requestPointerLock({unadjustedMovement:true});if(p&&p.then)await p.catch(async e=>{if(e.name==='NotSupportedError'){await E('c').requestPointerLock();}else throw e;});setTimeout(()=>{if(!locked())free=true;},350);}catch(e){free=true;}}
const tamEkran=()=>{const d=document.documentElement;if(!touch||document.fullscreenElement||!d.requestFullscreen)return;d.requestFullscreen({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});};
function unlock(){if(document.pointerLockElement)document.exitPointerLock();}
const sens=()=>.0021*S.sens;
addEventListener('mousemove',e=>{if(state!=='play'||touch)return;if(!locked()&&!free)return;const c=x=>Math.max(-250,Math.min(250,x));inp.mx+=c(e.movementX)*sens();inp.my+=c(e.movementY)*sens();if(free&&!locked()){inp.ex=(e.clientX/innerWidth-.5)*2;}});
addEventListener('mousedown',e=>{if(state!=='play'||touch)return;if(e.target.closest('button'))return;if(!locked()&&!free){lock();return;}if(e.button===0){inp.fire=inp.fireP=true;}if(e.button===2)inp.ads=true;});
addEventListener('mouseup',e=>{if(e.button===0)inp.fire=false;if(e.button===2)inp.ads=false;});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(state!=='play'||game.pl.dead)return;swap(e.deltaY>0?1:-1);},{passive:true});
let swT=0;function swap(d){if(T-swT<.28)return;swT=T;const p=game.pl,i=p.inv.indexOf(p.id);p.equip(p.inv[(i+d+p.inv.length)%p.inv.length]);}
const act={KeyR:()=>{rT=T;},KeyF:()=>light(),KeyL:()=>{game.pl.laser=!game.pl.laser;A.play('click',{g:.6,rv:.1});},KeyC:()=>{inp.crouch=!inp.crouch;A.play('cloth',{g:.6,rv:.1});},KeyG:()=>game.throwFlash(),KeyV:()=>game.bagir(),Space:()=>game.kapiBas(),KeyX:()=>game.tekme(),Digit1:()=>game.pl.equip('ak'),Digit2:()=>game.pl.equip('m4'),Digit3:()=>game.pl.equip('pompali'),Digit4:()=>game.pl.equip('tabanca')};
const light=()=>{game.pl.fl=!game.pl.fl;A.play('click',{g:.8,rv:.15});};
addEventListener('keydown',e=>{if(e.code==='Escape'&&E('set').classList.contains('on')){closeSet();return;}if(state!=='play')return;if(e.code==='Escape'||e.code==='KeyP'){pause();return;}if(['Space','Tab','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.repeat)return;K[e.code]=1;if(!game.pl.dead&&act[e.code])act[e.code]();});
addEventListener('keyup',e=>{K[e.code]=0;if(e.code==='Space'&&state==='play')game.kapiBirak();if(e.code==='KeyR'&&state==='play'&&!game.pl.dead){if(T-rT<.32)game.pl.reload();}});
addEventListener('blur',()=>{for(const k in K)K[k]=0;if(game)game.kapiBirak();inp.fire=inp.ads=false;if(state==='play'&&!window.TEST)pause();});
document.addEventListener('pointerlockchange',()=>{if(!locked()&&bekle&&!hazir){bekle=false;show('menu');return;}if(!locked()&&state==='play'&&!free&&!window.TEST)pause();});
function readKeys(){if(!touch){inp.x=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0);inp.y=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0);inp.sprint=!!(K.ShiftLeft||K.ShiftRight);inp.lean=(K.KeyE?1:0)-(K.KeyQ?1:0);if(K.KeyR&&T-rT>.36&&rT>0){ui.ammo();ammoT=.4;}}if(free&&!locked()&&Math.abs(inp.ex||0)>.86)inp.mx+=Math.sign(inp.ex)*(Math.abs(inp.ex)-.86)*.16;}
// dokunmatik
// Telefon dik tutuluyorsa oyun yan çizilir; dokunma noktaları da ona göre çevrilir.
let yan=false;const yer=e=>yan?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
function yon(){const v=touch&&innerHeight>innerWidth&&(state==='play'||state==='pause'||state==='deb'),d=document.documentElement;if(v){d.style.setProperty('--yw',innerHeight+'px');d.style.setProperty('--yh',innerWidth+'px');}if(v!==yan){yan=G.yan=v;d.classList.toggle('yanli',v);}G.resize();}
if(touch){document.documentElement.classList.add('dok');E('snt').textContent='Bakış hassasiyeti';document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('contextmenu',e=>e.preventDefault());
  let j=null,l=null;const c=E('c'),jo=E('joy'),ipucu=k=>{const t=E('touch');if(!t.classList.contains('ilk'))return;E(k).classList.add('tamam');if(t.querySelectorAll('.tamam').length===2&&!S.seen){S.seen=1;save();}};
  c.addEventListener('pointerdown',e=>{if(state!=='play')return;c.setPointerCapture(e.pointerId);const [x,y]=yer(e),W=yan?innerHeight:innerWidth,H=yan?innerWidth:innerHeight;if(x<W*.42&&!j){j={id:e.pointerId,x,y};jo.style.left=Math.max(4,x-64)+'px';jo.style.top=Math.min(H-132,Math.max(4,y-64))+'px';jo.style.bottom='auto';}else if(!l)l={id:e.pointerId,x,y};});
  c.addEventListener('pointermove',e=>{const [x,y]=yer(e);if(j&&e.pointerId===j.id){const dx=x-j.x,dy=y-j.y,q=Math.hypot(dx,dy)||1,m=Math.min(1,q/52);inp.x=dx/q*m;inp.y=-dy/q*m;inp.sprint=q>84&&inp.y>.7;jo.firstElementChild.style.transform=`translate(${dx/q*m*39}px,${dy/q*m*39}px)`;if(q>30)ipucu('ip1');}else if(l&&e.pointerId===l.id){inp.mx+=(x-l.x)*.0052*S.sens;inp.my+=(y-l.y)*.0052*S.sens;l.x=x;l.y=y;ipucu('ip2');}});
  const up=e=>{if(j&&e.pointerId===j.id){j=null;inp.x=inp.y=0;inp.sprint=false;jo.firstElementChild.style.transform='';jo.style.left=jo.style.top=jo.style.bottom='';}if(l&&e.pointerId===l.id)l=null;};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  for(const b of E('touch').querySelectorAll('button')){const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();if(state!=='play')return;const p=game.pl;if(k==='fire'){inp.fire=inp.fireP=true;b.setPointerCapture(e.pointerId);}else if(k==='ads'){inp.ads=!inp.ads;b.classList.toggle('hot',inp.ads);}else if(k==='reload')p.reload();else if(k==='crouch'){inp.crouch=!inp.crouch;b.classList.toggle('hot',inp.crouch);}else if(k==='light')light();else if(k==='next')swap(1);else if(k==='nade')game.throwFlash();else if(k==='shout')game.bagir();else if(k==='door'){b.setPointerCapture(e.pointerId);game.kapiBas();}else if(k==='kick')game.tekme();else pause();});if(k==='door'){const u=()=>game&&game.kapiBirak();b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);}if(k==='fire'){b.addEventListener('pointermove',e=>{const [x,y]=yer(e);if(b.lx!==undefined){inp.mx+=(x-b.lx)*.005*S.sens;inp.my+=(y-b.ly)*.005*S.sens;}b.lx=x;b.ly=y;});const u=()=>{inp.fire=false;b.lx=undefined;};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);}}}
// ---------- akış
let cur=null,busy=false;
async function loadMap(id){if(cur===id)return;afis(id);show('load');state='load';prog(.05,cev('Harita kuruluyor: {0}',cev(INFO[id].ad)));await wait();await wait();if(game)game.squad.clear();const old=G.lv;lv=makeMap(id);cekHarita(G,lv,id);cekBake(id).catch(()=>{});prog(.3,cev('Eşyalar yerleştiriliyor'));await wait();await loadProps(G,lv,p=>prog(.3+p*.28));G.setLevel(lv);prog(.6,cev('Işık yükleniyor'));await loadBake(G,id);await propLight(lv,id);prog(.8,cev('Yansımalar alınıyor'));await wait();G.captureEnv();if(game)game.setMap(lv);cur=id;prog(.95);await wait();buyut();}
let camI=0,camT=0;
function menuCam(dt){camT+=dt;const C=lv.cams;if(camT>11){camT=0;camI=(camI+1)%C.length;G.state.glitch=1;G.first=true;}const k=C[camI%C.length],c=G.cam;const s=Math.sin(camT*.28)*.5;c.position.set(k[0]+Math.sin(T*.7)*.004,k[1]+Math.sin(T*1.1)*.005,k[2]);c.rotation.set(k[4]+Math.sin(T*.9)*.003,k[3]+s*.10,Math.sin(T*.6)*.004);c.fov=G.baseFov;G.angV.set(0,0);G.state.glitch=Math.max(0,G.state.glitch-dt*2.5);const U=G.U;U.flOn.value=lv.menuLight?.8:0;if(lv.menuLight){U.flP.value.copy(c.position).add(new THREE.Vector3(0,-.12,0));U.flD.value.set(0,0,-1).applyQuaternion(c.quaternion);}U.ptP.value[0].w=0;}
function toMenu(sessiz){state='menu';if(!sessiz)unlock();free=false;G.state.dead=G.state.dmg=G.state.blood=G.state.crack=0;ui.white(0);E('osd').hidden=true;E('touch').classList.remove('on');E('ammo').classList.remove('show');E('radio').classList.remove('show');game.on=false;game.pl.dead=true;game.pl.vm.root.visible=false;game.pl.lz.visible=false;if(game.pl.fig)game.pl.fig.sh.visible=game.pl.fig.gs.visible=false;game.squad.clear();game.fx.clear();game.W.K.menu();camT=0;camI=0;const C=lv.cams;G.cam.position.set(C[0][0],C[0][1],C[0][2]);game.pl.pos.set(-50,0,-50);
  const near=C.flatMap(k=>game.W.spots.map(s=>[Math.hypot(s.x-k[0],s.z-k[2]),s]).sort((a,b)=>a[0]-b[0]).slice(1,3).map(q=>q[1]));for(const s of [...new Set(near)].slice(0,5))game.squad.spawn(s.clone());G.first=true;yon();if(!sessiz)show('menu');}
async function begin(){if(busy)return;tamEkran();if(!hazir){bekle=true;A.start().catch(()=>{});lock();show('load');return;}bekle=false;busy=true;try{await A.start();A.c.resume();lock();if(cur!==S.map){await loadMap(S.map);}for(const k in K)K[k]=0;Object.assign(inp,{mx:0,my:0,x:0,y:0,fire:false,fireP:false,ads:false,sprint:false,crouch:false,lean:0});for(const b of E('touch').querySelectorAll('.hot'))b.classList.remove('hot');G.state.dead=G.state.dmg=G.state.blood=G.state.crack=0;ui.white(0);game.white=0;game.nextW=undefined;game.start({mode:S.mode,dif:S.dif,gun:S.gun});if(lv.dark){game.pl.fl=true;}show('');E('afis').classList.add('yok');E('osd').hidden=false;E('touch').classList.toggle('on',touch);E('c').focus();state='play';last=0;yon();E('touch').classList.toggle('ilk',touch&&!S.seen);if(!touch&&!S.seen){S.seen=1;save();setTimeout(()=>ui.radio('Tuşlar',cev('WASD yürü, Shift koş, sağ tık nişan, Q/E eğil, C çömel, R doldur, F fener, L lazer, G flaş'),0),6500);}if(!S.bag){S.bag=1;save();setTimeout(()=>ui.radio('Tuşlar',cev(touch?'Bağır düğmesi silahını attırır. Teslim olanın yanında aynı düğme kelepçeler.':'V ile bağır, silahını attır. Teslim olanın yanında V kelepçeler.'),0),touch?7000:12500);}}catch(e){fail(e);}busy=false;}
function pause(){if(state!=='play')return;state='pause';unlock();E('touch').classList.remove('on');inp.fire=inp.ads=false;game.kapiBirak();show('pause');if(A.ok)A.c.suspend();}
function resume(){if(A.ok)A.c.resume();lock();show('');E('touch').classList.toggle('on',touch);state='play';last=0;}
let back='menu';const openSet=()=>{back=state==='pause'?'pause':state==='deb'?'deb':'menu';show('set');};const closeSet=()=>{save();show(back);};
// ---------- kurulum
const seg=(id,items,key,cb,ad=cev)=>{const el=E(id);const dr=()=>{el.replaceChildren(...items.map(([v,t])=>{const b=document.createElement('button');b.textContent=ad(t);b.className=S[key]===v?'on':'';b.setAttribute('aria-pressed',S[key]===v);b.onclick=()=>{S[key]=v;save();dr();cb&&cb(v);};return b;}));};dr();};
function buildUI(){
  DIL.sayfa();for(const id of ['dil','dil2'])seg(id,[['tr','Türkçe'],['en','English']],'dil',v=>{DIL.dil=v;const u=new URL(location);if(u.searchParams.has('lang')){u.searchParams.delete('lang');history.replaceState(null,'',u);}buildUI();if(sonuc)ui.sonuc();},x=>x);
  const draw=()=>E('maps').replaceChildren(...Object.keys(MAPS).map((id,i)=>{const b=document.createElement('button');b.className='clip'+(S.map===id?' on':'');b.setAttribute('aria-pressed',S.map===id);const im=document.createElement('img');im.alt='';im.src='assets/'+id+'.webp';const em=document.createElement('em');em.textContent=INFO[id].saat;const n=document.createElement('b');n.textContent=cev(INFO[id].ad);const s=document.createElement('small');s.textContent=cev(INFO[id].alt);b.append(im,em,n,s);b.onclick=()=>{S.map=id;save();draw();afis(id);if(hazir&&cur===id)E('afis').classList.add('yok');};return b;}));draw();
  seg('mode',[['temizle','Binayı temizle'],['hayatta','Hayatta kal']],'mode');seg('dif',[[0,'Çaylak'],[1,'Tecrübeli'],[2,'Gerçekçi']],'dif');seg('gun',[['ak','KR-47'],['m4','M-15'],['pompali','SG-12'],['tabanca','PX-38']],'gun',null,x=>x);
  seg('q',[['oto','Oto'],['dusuk','Düşük'],['orta','Orta'],['yuksek','Yüksek'],['ultra','Ultra']],'q',()=>{G.q={...G.q,maxH:qz().maxH,ssr:qz().ssr,scale:1};G.resize();if(hazir)buyut();});
  const rg=(id,k,cb)=>{const e=E(id);e.value=S[k];e.oninput=()=>{S[k]=+e.value;cb&&cb(S[k]);save();};};rg('sens','sens');rg('vol','vol',v=>A.setVol(v));const ck=(id,k,cb)=>{const e=E(id);e.checked=S[k];e.onchange=()=>{S[k]=e.checked;cb();save();};};const ap=()=>{G.state.mos=S.mos?1:0;G.state.grain=S.gr?1:.25;G.state.comp=S.gr?1:0;if(game)game.autoR=S.ar;};ck('mos','mos',ap);ck('gr','gr',ap);ck('ar','ar',ap);ap();ui.apply=ap;
  E('keys').replaceChildren(...(touch?[['Yürü','Sol yarıyı sürükle'],['Koş','Çubuğu sonuna kadar it'],['Bak','Sağ yarıyı sürükle'],['Ateş ederken bak','Ateş tuşunu sürükle'],['Nişan, çömel, fener','Dokun: aç, dokun: kapat'],['Teslim olanı kelepçele','Yanında Bağır tuşu'],['Kapıyı arala / kapat','Yanında Arala tuşu'],['Kapıyı yavaşça aç','Arala tuşunu basılı tut'],['Duraklat','Sol üstteki Dur']]:[['Yürü','W A S D'],['Koş','Shift'],['Ateş / nişan','Sol tık / sağ tık'],['Doldur / şarjöre bak','R / R basılı'],['Eğil','Q  E'],['Çömel','C'],['Fener','F'],['Lazer','L'],['Flaş bombası','G'],['Bağır / kelepçele','V'],['Kapıyı arala / kapat','Boşluk'],['Kapıyı yavaşça aç','Boşluk basılı'],['Kapıyı tekmele','X'],['Silah değiştir','1–4 veya tekerlek'],['Duraklat','Esc veya P']]).map(([a,b])=>{const d=document.createElement('div');d.className='row';const s=document.createElement('span'),k=document.createElement('kbd');s.textContent=cev(a);k.textContent=/^(W A S D|Shift|Q  E|[CFLGVX])$/.test(b)?b:cev(b);d.append(s,k);return d;}));
  E('go').onclick=begin;E('again').onclick=begin;E('again2').onclick=()=>{begin();};E('res').onclick=resume;E('quit').onclick=E('quit2').onclick=()=>{E('afis').classList.add('yok');if(A.ok)A.c.resume();toMenu();};E('setx').onclick=closeSet;for(const b of document.querySelectorAll('[data-open]'))b.onclick=openSet;
}
// ---------- döngü
const pad=n=>String(n).padStart(2,'0');let clkT=0,fA=0,fN=0,cool=3;
function clock(){const d=new Date(),z=-d.getTimezoneOffset()/60;E('clk').textContent=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${z<0?'-':'+'}${pad(Math.abs(z)|0)}00`;}
function frame(now){requestAnimationFrame(frame);if(state==='load'||!game||window.MAN)return;const raw=last?(now-last)/1000:.016;last=now;const dt=Math.min(.05,raw);
  if(state==='pause'||state==='deb'&&!document.hasFocus())return;tick(dt);
  // uyarlanır çözünürlük
  if(S.q==='oto'&&state==='play'&&raw<.2){fA+=raw;fN++;cool-=raw;if(fN>=70){const m=fA/fN;fA=fN=0;if(cool<0){const s=G.q.scale;let n=s;if(m>1/47)n=Math.max(.55,s*.87);else if(m<1/59&&s<1&&G.upOK!==false)n=Math.min(1,s*1.08);if(n!==s){if(n<s&&G.lastUp)G.upOK=false;G.lastUp=n>s;G.q.scale=n;G.resize();cool=n<s?2.5:8;}}}}}
function tick(dt){T+=dt;if((clkT-=dt)<=0){clkT=.25;clock();}if(ammoT>0&&(ammoT-=dt)<=0)E('ammo').classList.remove('show');if(radioT>0&&(radioT-=dt)<=0)E('radio').classList.remove('show');
  if(state==='play'){readKeys();game.update(dt,inp);}else{if(state==='menu')menuCam(dt);game.squad.update(dt,game.pl);game.kapiAdim(dt);game.heads();if(state==='deb'){G.state.glitch=Math.max(0,G.state.glitch-dt);}}
  game.render(dt,T);}
addEventListener('resize',yon);document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play'&&!window.TEST)pause();});
E('c').addEventListener('webglcontextlost',e=>{e.preventDefault();state='load';show('load');E('ltx').textContent=cev('Görüntü koptu. Yenilemek için ekrana dokun ya da tıkla.');addEventListener('pointerdown',()=>location.reload(),{once:true});});
// ---------- açılış: menü hemen gelir; indirme, derleme ve sahne arkada hazırlanır
// ilk ateşte takılmasın diye silah, insan, iz ve parçacıkları afişin arkasında bir kez çizer
function isit(){const p=game.pl,vm=p.vm,U=G.U,g=[],on=(o,k='visible')=>{g.push([o,k,o[k]]);o[k]=true;};const C=lv.cams[0],d=new THREE.Vector3(0,0,-1);G.cam.position.set(C[0],C[1],C[2]);G.cam.rotation.set(C[4],C[3],0);d.applyQuaternion(G.cam.quaternion);const q=G.cam.position.clone().addScaledVector(d,2.2);
  on(vm.root);for(const k in vm.guns)on(vm.guns[k].G);for(const k in vm.arm)on(vm.arm[k].me);on(p.lz);on(game.fx.cs[0].m);const e=game.squad.spawn(new THREE.Vector3(q.x,0,q.z));e.mesh.visible=e.gun.visible=e.sh.visible=e.gs.visible=true;
  game.fx.puff(q,d,[.5,.5,.5],3,.1,1);game.fx.decal(q,d.clone().negate(),null,.2,0);game.fx.update(.016,G.cam.position,game.W,A);U.flOn.value=1;U.flP.value.copy(G.cam.position);U.flD.value.copy(d);
  for(let i=0;i<2;i++)G.render(.016,i*.016);U.flOn.value=0;for(const [o,k,v] of g)o[k]=v;game.squad.clear();game.fx.clear();G.first=true;}
const bosta=()=>new Promise(r=>{const k=()=>state!=='play'&&state!=='load'&&!busy?setTimeout(r,60):setTimeout(k,700);k();});
let buyuyor=false;
async function buyut(){const n=navigator.connection;if(buyuyor||hafif()||n&&(n.saveData||/2g|3g/.test(n.effectiveType||'')))return;buyuyor=true;const bu=lv;for(const id of ['silah-'+S.gun,'kol','insan-1','insan-2','insan-3',...['ak','m4','pompali','tabanca'].filter(k=>k!==S.gun).map(k=>'silah-'+k),...lv.adlar])await tamBoy(G,id,bosta);buyuyor=false;if(lv!==bu)buyut();}
async function acilis(){
  const id=S.map,w={doku:[.14,0,'Yüzeyler üretiliyor'],harita:[.32,0,'Eşyalar yerleştiriliyor'],isik:[.14,0,'Işık yükleniyor'],kisi:[.24,0,'Kişiler ve silahlar hazırlanıyor'],son:[.16,0,'Yansımalar alınıyor']};const p=(k,f)=>{w[k][1]=Math.max(w[k][1],f);let s=0,t='';for(const q in w){s+=w[q][0]*w[q][1];if(!t&&w[q][1]<1)t=w[q][2];}prog(s,t&&cev(t));};
  lv=makeMap(id);await wait();cekHarita(G,lv,id);const isik=cekBake(id).then(()=>p('isik',1));let a=0,b=0;const kisi=Promise.all([Bodies.load(G,f=>p('kisi',((a=f)+b)/2)),ViewModel.load(G,f=>p('kisi',(a+(b=f))/2))]);isik.catch(()=>{});kisi.catch(()=>{});await wait();
  await G.init(f=>p('doku',f));await loadProps(G,lv,f=>p('harita',f));await isik;await G.derleme;p('son',.25);await wait();
  G.setLevel(lv);await loadBake(G,id);await propLight(lv,id);await wait();G.captureEnv();cur=id;p('son',.5);await kisi;await wait();
  game=new Game(G,A,ui);game.setMap(lv);ui.apply();await G.derleSahneler();p('son',.8);await wait();isit();p('son',1);
  if(window.DEV)window.K={G,game,A,inp,S,tick,begin,ui,keys:K,THREE,get state(){return state;},set state(v){state=v;}};
  if(bekle&&!hafif()){const son=new Promise(r=>setTimeout(r,2500)),hemen=async()=>{};await Promise.race([son,Promise.all([tamBoy(G,'silah-'+S.gun,hemen),tamBoy(G,'kol',hemen)])]);}
  hazir=true;const acik=document.querySelector('.scr.on')?.id;toMenu(bekle);if(acik==='set')show('set');requestAnimationFrame(frame);document.documentElement.dataset.ready='1';
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!bekle)E('afis').classList.add('yok');}));
  if(bekle){if(touch&&!document.hidden||locked()||navigator.userActivation?.isActive&&!document.hidden)await begin();else{show('load');prog(1,cev('Hazır. Başlamak için tıkla'));addEventListener('pointerdown',begin,{once:true});}}
  buyut();}
(async()=>{try{buildUI();afis(S.map);if(window.erken)begin();await wait();await acilis();}catch(e){fail(e);}})();
