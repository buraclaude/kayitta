import * as THREE from 'three';
import {Gfx} from './gfx.js';
import {makeMap,MAPS,INFO} from './maps.js';
import {loadBake,cekBake,loadGece} from './bakeload.js';
import {loadProps,propLight,propOku,cekHarita,tamBoy} from './models.js';
import {Audio3} from './audio.js';
import {Bodies} from './enemies.js';
import {ViewModel} from './weapons.js';
import {Game} from './game.js';
import {Kol,yaz} from './kol.js';
import {Dokun,Jiro} from './dokunma.js';
import {Klip} from './klip.js';
import {bugun,puan,kart} from './gunluk.js';
import {GOREV} from './gorev.js';
const $=s=>document.querySelector(s),E=id=>document.getElementById(id);
const cev=DIL.t; // dil
const wait=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();r();};c.port2.postMessage(0);}); // setTimeout arka plandaki sekmede yavaşlar
// iPhone ve iPad 'any-pointer:fine' da bildirebiliyor; telefon ve tabletlerde yalnız ona güvenilmez.
const touch=navigator.maxTouchPoints>0&&/iPhone|iPod|iPad|Android|Macintosh/.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
// ---------- ayarlar
const S={q:'oto',sens:1,vol:.8,mos:true,gr:true,ar:true,map:'sanatoryum',mode:'temizle',dif:0,gun:'ak',ks:1,ters:false,tit:true,yar:true,jiro:'kapali',jh:1};
try{Object.assign(S,JSON.parse(localStorage.getItem('kayitta')||'{}'));}catch(e){}
const save=()=>{try{localStorage.setItem('kayitta',JSON.stringify(S));}catch(e){}};
if(S.klip===undefined)S.klip=!touch;const BIT={rehine:'Rehine vuruldu',bomba:'Bomba patladı',hedef:'Aranan kişi öldü'},KAZ={bomba:'Bomba etkisiz',delil:'Deliller çıkarıldı',yakala:'Aranan kişi yakalandı'};
if(!['temizle','bomba','delil','yakala','hayatta'].includes(S.mode))S.mode='temizle';if(!MAPS[S.map])S.map='sanatoryum';S.dil=DIL.dil;
const Q={dusuk:{maxH:540,tex:512,sun:2048,fl:512,ssr:false},orta:{maxH:720,tex:1024,sun:2048,fl:1024,ssr:true},yuksek:{maxH:900,tex:1024,sun:4096,fl:1024,ssr:true},ultra:{maxH:1300,tex:2048,sun:4096,fl:2048,ssr:true}};
const qz=()=>S.q==='oto'?(touch?Q.dusuk:Q.yuksek):Q[S.q];
const hafif=()=>qz().tex<=512;let hazir=false,bekle=false;let G;try{G=new Gfx(E('c'),{scale:1,...qz()});}catch(e){for(const s of document.querySelectorAll('.scr'))s.classList.toggle('on',s.id==='load');E('ltx').textContent=cev('Bu tarayıcı oyunun ihtiyaç duyduğu WebGL2 özelliğini açamadı. Chrome, Edge ya da Safari ile dene.');throw e;}const A=new Audio3();A.vol=S.vol;
let sonuc=null,state='load',game,lv,T=0,last=0,ammoT=0,radioT=0;
const show=id=>{for(const s of document.querySelectorAll('.scr'))s.classList.toggle('on',s.id===id);if(kol.on&&id)kol.odak();};
const prog=(p,t)=>{const y=(p*100).toFixed(0)+'%';$('#bar i').style.width=y;if(t)E('ltx').textContent=t;E('yuk').textContent=p<1&&!hazir?cev('Hazırlanıyor %{0}',y.slice(0,-1)):'';};
const afis=id=>{const a=E('afis'),u='assets/afis-'+id+'.webp';a.classList.remove('yok');if(!a.src.endsWith(u))a.src=u;};
const fail=e=>{console.error(e);show('load');E('ltx').textContent=cev('Açılamadı: {0}. Sayfayı yenile; sorun sürerse WebGL2 destekleyen bir tarayıcı dene.',e&&e.message||e);};
// ---------- arayüz köprüsü
const ui={radio(w,t,d=0){setTimeout(()=>{if(state!=='play'&&state!=='menu')return;E('radio').innerHTML='';const b=document.createElement('b');b.textContent=cev(w);const y=document.createElement('span');yaz(y,t);E('radio').append(b,y);E('radio').classList.add('show');radioT=4.6;A.play('squelch',{g:.4,rv:0});},d*1000);},
  soz(w,t){if(state!=='play')return;const b=document.createElement('b');b.textContent=cev(w);E('radio').replaceChildren(b,t);E('radio').classList.add('show');radioT=2.4;}, // yakındaki birinin sözü, telsiz cızırtısı yok
  is(v,ad){E('is').classList.toggle('show',v&&!parmak());if(v)E('ist').textContent=cev(ad||'Kelepçele');const b=E('bag');b.classList.toggle('hot',v);b.textContent=cev(!v?'Bağır':!ad||ad==='Kelepçele'?'Kelepçele':'Kullan');},
  ilerle(k){E('isi').style.width=(k*100).toFixed(1)+'%';E('isb').classList.toggle('show',k>0);},
  gece(v){const b=$('#touch [data-k=night]');if(b)b.classList.toggle('hot',v);},
  isikGitti(){if((S.gg|0)<3&&!game.kip){S.gg=(S.gg|0)+1;save();ui.radio('Merkez',cev('Işıklar gitti. Gece görüşünü tak: {0}.',kol.on?cev('yön tuşu sol, basılı'):touch?cev('Gece düğmesi'):'N'),1.4);}},
  kapi(h){const k=h===null||h===undefined,t=E('touch');t.classList.toggle('kapi',!k);t.classList.toggle('acik',h===2);t.classList.toggle('kapali',h===0);E('ks').classList.toggle('kapali',h===0);sonKapi=h;E('ks').classList.toggle('show',!k&&!parmak()&&(S[kapS()]|0)<8);E('ks').classList.toggle('acik',h===2);if(!k)for(const e of [E('ks1'),E('kb1')])e.textContent=cev(h===0?'Arala':'Kapat');if(h===0&&!S.kip){S.kip=1;save();ui.radio('Tuşlar',kol.on?cev('{0} kapıyı aralar, basılı tutarsan yavaşça açar. {1} tekmeler.',kol.ad.a,kol.ad.r3):cev(touch?'Arala düğmesine dokun, kapı aralanır. Basılı tutarsan yavaşça açılır.':'Boşluk kapıyı aralar, basılı tutarsan yavaşça açar. X tekmeler.'),0);}},
  kamera(v){E('km').classList.toggle('show',v&&!parmak());E('touch').classList.toggle('kam',v);},
  gorev(s,k){const e=E('hdf');e.textContent=s;e.hidden=!s;e.classList.toggle('az',!!k);},
  kapiOldu(){const k=kapS();if((S[k]|0)<8){S[k]=(S[k]|0)+1;save();}},
  titre(...a){kol.titre(...a);},
  ammo(){const [a,b]=game.pl.ammoText();E('ammo').textContent=a;const s=document.createElement('span');s.textContent=b+' · '+game.pl.D.ad;E('ammo').append(s);E('ammo').classList.add('show');ammoT=1.9;},
  white(w){E('wh').style.opacity=w>.01?Math.min(1,w*1.25).toFixed(3):0;},
  debrief(win,st,mode){state='deb';unlock();G.state.dead=0;sonuc=[win,st,mode];if(tur)gunlukBitti(win,st);ui.sonuc();kartGoster();E('osd').hidden=true;E('touch').classList.remove('on');E('ammo').classList.remove('show');E('radio').classList.remove('show');show('deb');E('deb').scrollTop=0;klipGoster();},
  // paylaşım kartının görseli: son önemli an
  an(m){if(tur&&state==='play'&&/etkisiz|kelepçelendi|bulundu|kırılarak|numarası/.test(m))anT=.09;},
  sonuc(){const [win,st,mode]=sonuc,wave=mode==='hayatta';E('dh').textContent=BIT[st.neden]?cev(BIT[st.neden]):win?cev(KAZ[st.gorev]||'Bölge temiz'):wave?cev('{0} dalga dayandın',Math.max(0,st.wave-1)):cev('Sinyal kesildi');const acc=st.shots?Math.round(st.hits/st.shots*100):0;const f=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
    const R=[...(tur?[['Puan',st.puan]]:[]),['Süre',f(st.t)],...game.gorev.satir(st),['Etkisiz hale getirilen',st.kills],['Baştan vurulan',st.heads],['Kelepçelenen',st.tutuklu],...(st.rehineN?[['Bulunan rehine',st.rehine+' / '+st.rehineN]]:[]),...(st.silahsiz?[['Teslim olmuşken vurulan',st.silahsiz]]:[]),['Atılan mermi',st.shots],['İsabet',cev('%{0}',acc)],['Seken mermi',st.ric],['Duvar delen mermi',st.pen]];E('ds').replaceChildren(...R.map(([a,b])=>{const d=document.createElement('div');d.className='row';const s=document.createElement('span'),k=document.createElement('b');s.textContent=cev(a);k.textContent=b;if(a==='Teslim olmuşken vurulan')k.style.color='var(--rec)';d.append(s,k);return d;}));
    E('ev').replaceChildren(...st.events.map(([t,...x])=>{const d=document.createElement('div'),s=document.createElement('span');s.textContent=f(t);d.append(s,cev(...x));return d;}));}};
// ---------- girdi
const inp={mx:0,my:0,x:0,y:0,fire:false,fireP:false,ads:false,sprint:false,crouch:false,lean:0};const K={};let free=false,rT=0;
const locked=()=>document.pointerLockElement===E('c');
async function lock(){if(touch||kol.on||locked())return;try{const p=E('c').requestPointerLock({unadjustedMovement:true});if(p&&p.then)await p.catch(async e=>{if(e.name==='NotSupportedError'){await E('c').requestPointerLock();}else throw e;});setTimeout(()=>{if(!locked())free=true;},350);}catch(e){free=true;}}
const tamEkran=()=>{const d=document.documentElement;if(!touch||document.fullscreenElement||!d.requestFullscreen)return;d.requestFullscreen({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});};
function unlock(){if(document.pointerLockElement)document.exitPointerLock();}
const sens=()=>.0021*S.sens;
addEventListener('mousemove',e=>{if(state!=='play'||touch)return;if(!locked()&&!free)return;const c=x=>Math.max(-250,Math.min(250,x));inp.mx+=c(e.movementX)*sens();inp.my+=c(e.movementY)*sens();if(free&&!locked()){inp.ex=(e.clientX/innerWidth-.5)*2;}});
addEventListener('mousedown',e=>{if(state!=='play'||touch)return;if(e.target.closest('button'))return;if(!locked()&&!free){lock();return;}if(e.button===0){inp.fire=inp.fireP=true;}if(e.button===2)inp.ads=true;});
addEventListener('mouseup',e=>{if(e.button===0)inp.fire=false;if(e.button===2)inp.ads=false;});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(state!=='play'||game.pl.dead)return;swap(e.deltaY>0?1:-1);},{passive:true});
let swT=0;function swap(d){if(T-swT<.28)return;swT=T;const p=game.pl,i=p.inv.indexOf(p.id);p.equip(p.inv[(i+d+p.inv.length)%p.inv.length]);}
const act={KeyR:()=>{rT=T;},KeyF:()=>light(),KeyL:()=>{game.pl.laser=!game.pl.laser;A.play('click',{g:.6,rv:.1});},KeyC:()=>{inp.crouch=!inp.crouch;A.play('cloth',{g:.6,rv:.1});},KeyG:()=>game.throwFlash(),KeyV:()=>game.bagir(),Space:()=>game.kapiBas(),KeyX:()=>game.tekme(),KeyT:()=>game.kameraBas(),KeyN:()=>game.kr.gozluk(),Digit1:()=>game.pl.equip('ak'),Digit2:()=>game.pl.equip('m4'),Digit3:()=>game.pl.equip('pompali'),Digit4:()=>game.pl.equip('tabanca')};
const light=()=>{game.pl.fl=!game.pl.fl;A.play('click',{g:.8,rv:.15});};
addEventListener('keydown',e=>{if(e.code==='Escape'&&E('set').classList.contains('on')){closeSet();return;}if(state!=='play')return;if(e.code==='Escape'||e.code==='KeyP'){pause();return;}if(['Space','Tab','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.repeat)return;K[e.code]=1;if(!game.pl.dead&&act[e.code])act[e.code]();});
const doldur=()=>{K.KeyR=0;if(state==='play'&&!game.pl.dead&&T-rT<.32)game.pl.reload();};
addEventListener('keyup',e=>{K[e.code]=0;if(e.code==='Space'&&state==='play')game.kapiBirak();if(e.code==='KeyR')doldur();});
addEventListener('blur',()=>{for(const k in K)K[k]=0;if(game)game.kapiBirak();inp.fire=inp.ads=false;if(jiro&&jiro.sorar)return;if(state==='play'&&!window.TEST)pause();});
document.addEventListener('pointerlockchange',()=>{if(!locked()&&bekle&&!hazir){bekle=false;show('menu');return;}if(!locked()&&state==='play'&&!free&&!window.TEST)pause();});
function readKeys(){if(!touch){inp.x=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0);inp.y=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0);inp.sprint=!!(K.ShiftLeft||K.ShiftRight);inp.lean=(K.KeyE?1:0)-(K.KeyQ?1:0);}if(K.KeyR&&T-rT>.36&&rT>0){ui.ammo();ammoT=.4;}if(free&&!locked()&&!kol.on&&Math.abs(inp.ex||0)>.86)inp.mx+=Math.sign(inp.ex)*(Math.abs(inp.ex)-.86)*.16;}
// son 15 saniye
const klip=new Klip({canvas:E('c'),ses:A,telefon:touch,beyaz:()=>game?game.white||0:0,yazi:()=>[E('clk').textContent,'NOKTA GK-3  X60A31782',E('hdf').textContent]});let klU=null;
async function klipGoster(){const v=E('klv');E('kl').hidden=true;E('kln').textContent='';E('klac').hidden=S.klip||!Klip.var();if(klU){v.removeAttribute('src');v.load();URL.revokeObjectURL(klU);klU=null;}const r=await klip.bitir();if(!r||state!=='deb')return;klU=URL.createObjectURL(r.blob);const d=new Date(),ad=`kayitta-${cur}-${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.mp4`,f=new File([r.blob],ad,{type:'video/mp4'});v.src=klU;v.style.aspectRatio=r.w+'/'+r.h;v.play().catch(()=>{});E('kl').hidden=false;window.sonKlip=r;
  E('klin').onclick=()=>{const a=document.createElement('a');a.href=klU;a.download=ad;a.click();};const p=E('klpay');p.hidden=!(navigator.canShare&&navigator.canShare({files:[f]}));p.onclick=()=>navigator.share({files:[f],text:'kayitta.vercel.app'}).catch(()=>{});}
// ---------- günlük görev
const MOD={temizle:'Binayı temizle',...GOREV,hayatta:'Hayatta kal'},GMOD=['temizle','bomba','yakala','delil'],DIF=['Çaylak','Tecrübeli','Gerçekçi'];let tur=null,anT=0,anC=null,krU=null;
const gunun=()=>bugun(Object.keys(MAPS),GMOD),gunAd=g=>[INFO[g.map].ad,MOD[g.mode],DIF[g.dif]].map(x=>cev(x)).join(', ');
const enIyi=ad=>S.gl&&S.gl.ad===ad?S.gl:null;
function gunlukBitti(win,st){st.puan=puan(win,st,tur.dif);const e=enIyi(tur.ad),dun=new Date(tur.ad+'T12:00');dun.setDate(dun.getDate()-1);const d=`${dun.getFullYear()}-${pad(dun.getMonth()+1)}-${pad(dun.getDate())}`;S.gl=e?{...e,p:Math.max(e.p,st.puan),n:e.n+1}:{ad:tur.ad,p:st.puan,n:1,seri:S.gl&&S.gl.ad===d?S.gl.seri+1:1};st.yeni=!e||st.puan>e.p;save();}
const an=()=>{anC||(anC=document.createElement('canvas'));const c=E('c'),s=Math.min(1,1200/c.width);anC.width=c.width*s;anC.height=c.height*s;anC.getContext('2d',{alpha:false}).drawImage(c,0,0,anC.width,anC.height);};
function kartGoster(){const p=E('pk');p.hidden=!tur;if(!tur||!sonuc)return;const [win,st]=sonuc,g=tur,s=S.gl||{n:1,seri:1},f=t=>`${Math.floor(t/60)}:${pad(Math.floor(t%60))}`,no=krNo=(krNo||0)+1;
  E('pn2').textContent=(st.yeni?cev('Bugünkü en iyi puanın.'):cev('Bugünkü en iyi puanın {0}.',s.p))+(s.seri>1?' '+cev('{0} gündür üst üste oynuyorsun.',s.seri):'');
  const c=kart(anC,{baslik:cev('Kayıtta, günlük görev {0}',g.no),alt:gunAd(g),puan:String(st.puan),birim:cev('puan'),sonuc:E('dh').textContent,win,tarih:g.ad,satir:[[cev('Süre'),f(st.t)],[cev('Etkisiz'),String(st.kills)],[cev('Kelepçe'),String(st.tutuklu)],[cev('İsabet'),cev('%{0}',st.shots?Math.round(st.hits/st.shots*100):0)]]});
  c.toBlob(b=>{if(!b||no!==krNo)return;if(krU)URL.revokeObjectURL(krU);krU=URL.createObjectURL(b);E('pki').src=krU;const ad=`kayitta-${g.ad}.jpg`,F=new File([b],ad,{type:'image/jpeg'}),y=cev('Kayıtta, günlük görev {0}: {1} puan',g.no,st.puan)+'\nhttps://kayitta.vercel.app';E('pkin').onclick=()=>{const a=document.createElement('a');a.href=krU;a.download=ad;a.click();};
    const q=E('pkpay'),v=navigator.canShare&&navigator.canShare({files:[F]});q.textContent=cev(v?'Kartı paylaş':'Yazıyı kopyala');q.onclick=()=>v?navigator.share({files:[F],text:y}).catch(()=>{}):navigator.clipboard.writeText(y).then(()=>{q.textContent=cev('Kopyalandı');}).catch(()=>{});},'image/jpeg',.9);}
let krNo=0;
function gunlukDugme(){const g=gunun(),e=enIyi(g.ad);E('gb').textContent=cev('Günün görevi');E('gs').textContent=gunAd(g)+(e?'. '+cev('En iyi {0}',e.p):'');}
// oyun kolu
let solT=0,kos=false,kosT=0,yavas=0,donT=0,sonKapi=null,kopuk=false;const parmak=()=>touch&&!kol.on,kapS=()=>kol.on?'kkap':'kap';
const kolBas={a:()=>game.yk?game.bagir():game.kapiBas(),b:()=>game.km?game.kamCek():act.KeyC(),view:()=>game.kameraBas(),x:()=>{K.KeyR=1;act.KeyR();},y:()=>swap(1),l2:()=>{inp.ads=true;kos=false;},r2:()=>{inp.fire=inp.fireP=true;kos=false;},l3:()=>{kos=!kos;kosT=0;},r3:()=>game.tekme(),ust:()=>game.bagir(),sag:()=>game.throwFlash(),sol:()=>{solT=T;},alt:()=>act.KeyL()};
const kol=new Kol({S,yan:()=>yan,oyunda:()=>state==='play',
  bas(k){if(k==='menu')pause();else if(!game.pl.dead&&kolBas[k])kolBas[k]();},
  birak(k){if(k==='r2')inp.fire=false;else if(k==='l2')inp.ads=false;else if(k==='x')doldur();else if(k==='sol'&&solT>0&&state==='play'){solT=0;light();}else if(k==='a'&&state==='play')game.kapiBirak();},
  geri(id){if(id==='set')closeSet();else if(id==='pause')resume();else if(id==='deb')E('quit2').click();},
  menuTus(id){if(id==='pause')resume();else if(id==='menu'||id==='load'&&hazir&&state==='menu')begin();},
  mod(v){kos=false;inp.fire=inp.ads=false;if(!v||touch){inp.x=inp.y=0;inp.sprint=false;inp.lean=0;}if(game&&state==='play')game.kapiBirak();tusYaz();if(game&&state==='play'){ui.kapi(sonKapi);ui.is(!!game.yk,game.yka);}if(!v&&touch)for(const b of E('touch').querySelectorAll('.hot:not([data-k=jiro])'))b.classList.remove('hot');},
  tak(){kopuk=false;tusYaz();tuslar();},
  kopar(v){if(v&&state==='play'){pause();kopuk=true;}tusYaz();tuslar();},
  tanimsiz(){E('kn').textContent=cev('Bu kol tanınmadı. Chrome, Edge ya da Safari ile dene.');}});
// çubuklar her karede okunur; bakış dolu basınca hızlanır, görünen birinin üstünde yavaşlar
function kolTik(dt){if(solT>0&&T-solT>.32){solT=0;if(!game.pl.dead)game.kr.gozluk();}const [l,r]=[kol.l,kol.r],b=kol.b;if(!kol.on){if(!touch)yavas=0;return;}if(touch||l.m>0){inp.x=l.x;inp.y=-l.y;}if(touch){inp.sprint=false;inp.lean=0;}
  if(kos){if(inp.y>.3)kosT=0;else if((kosT+=dt)>.2)kos=false;}if(kos)inp.sprint=true;inp.lean=Math.max(-1,Math.min(1,inp.lean+(b.r1?1:0)-(b.l1?1:0)));
  const y=S.yar&&!game.pl.dead&&uzerinde();yavas+=((y?1:0)-yavas)*(1-Math.exp(-dt*(y?16:9)));donT=r.m>.94?donT+dt:0;
  if(r.m>0){const e=.42+.58*r.m*r.m,h=2.9*S.ks*(1+.6*Math.min(1,Math.max(0,donT-.12)/.3))*(1-.42*game.pl.vm.aim)*(1-.5*yavas)*dt;inp.mx+=r.x*e*h;inp.my+=r.y*e*h*.62*(S.ters?-1:1);}}
// nişan yardımı: rehine, şüpheli, teslim olan ayırt etmez ki kimin kim olduğunu ele vermesin
function uzerinde(){const p=game.pl,c=G.cam.position;for(const e of game.squad.list){if(e.dead||e.vis===false)continue;const q=e.P.chest,x=q.x-c.x,y=q.y-c.y,z=q.z-c.z,d=Math.hypot(x,z);if(d>24||d<.4)continue;let a=Math.atan2(-x,-z)-p.aY;a=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));if(a>.34/d+.022||Math.abs(Math.atan2(y,d)-p.aP)>.6/d+.022)continue;if(game.W.los(c,q)||game.W.los(c,e.P.head))return true;}return false;}
const adK=k=>{const a=kol.ad[k];return a==='Menü'?cev(a):a;};
function tusYaz(){const v=kol.on;yaz($('#ks kbd'),v?kol.ad.a:cev('Boşluk'));$('#ks kbd.tk').textContent=v?kol.ad.r3:'X';$('#ks kbd.tb').textContent=$('#km kbd').textContent=v?kol.ad.view:'T';yaz($('#is kbd'),v?kol.ad.a:'V');E('kn').textContent=kol.var?cev(kol.tip==='ps'?'PlayStation kolu bağlı':'Xbox kolu bağlı'):'';E('pn').textContent=kopuk?cev('Kolun bağlantısı koptu. Yeniden bağla ya da klavyeyle devam et.'):'';for(const e of document.querySelectorAll('.kl'))e.hidden=!kol.var;E('yars').hidden=!kol.var&&!touch;yaz($('#yars span'),cev(touch?'Nişan yardımı':'Kolda nişan yardımı'));}
// dokunmatik
// Telefon dik tutuluyorsa oyun yan çizilir; dokunma noktaları da ona göre çevrilir.
let yan=false;const yer=e=>yan?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
function yon(){const v=touch&&innerHeight>innerWidth&&(state==='play'||state==='pause'||state==='deb'),d=document.documentElement;if(v){d.style.setProperty('--yw',innerHeight+'px');d.style.setProperty('--yh',innerWidth+'px');}if(v!==yan){yan=G.yan=v;d.classList.toggle('yanli',v);}G.resize();}
let dok=null,jiro=null;
if(touch){document.documentElement.classList.add('dok');E('snt').textContent='Bakış hassasiyeti';document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('contextmenu',e=>e.preventDefault());
  const D=(k,v)=>{const b=$(`#touch [data-k=${k}]`);b.classList.toggle('hot',v);};
  const bas={fire(){inp.fire=inp.fireP=true;},ads(){inp.ads=!inp.ads;D('ads',inp.ads);},reload:()=>game.pl.reload(),crouch(){inp.crouch=!inp.crouch;D('crouch',inp.crouch);},light:()=>light(),next:()=>swap(1),nade:()=>game.throwFlash(),shout:()=>game.bagir(),door:()=>game.kapiBas(),kick:()=>game.tekme(),peek:()=>game.kameraBas(),night:()=>game.kr.gozluk(),jiro:()=>jiroAc(S.jiro==='kapali'?S.jk||'hep':'kapali'),pause:()=>pause()};
  dok=new Dokun({S,inp,c:E('c'),joy:E('joy'),kok:E('touch'),yer,boyut:()=>yan?[innerHeight,innerWidth]:[innerWidth,innerHeight],oyunda:()=>state==='play',yavas:()=>yavas,bas:k=>bas[k](),birak(k){if(k==='fire')inp.fire=false;else if(k==='door')game&&game.kapiBirak();},
    ipucu(k){const t=E('touch');if(!t.classList.contains('ilk'))return;E(k).classList.add('tamam');if(t.querySelectorAll('.tamam').length===2&&!S.seen){S.seen=1;save();}}});
  jiro=new Jiro({aci:()=>(screen.orientation?.angle??window.orientation??0)+(yan?90:0),acik:()=>state==='play'&&!kol.on&&!game.pl.dead&&(S.jiro==='hep'||S.jiro==='nisan'&&inp.ads),cevir(y,p){const k=2*S.jh*(1-.35*yavas);inp.mx-=y*k;inp.my-=p*k;}});
  // iPhone izni her açılışta yeniden ister; ayar açıksa ilk dokunuşta alınır
  document.addEventListener('touchend',()=>{if(S.jiro!=='kapali'&&!jiro.on&&!jiro.sorar)jiroAc(S.jiro,true);});}
function jiroYaz(){const b=$('#touch [data-k=jiro]');b.classList.toggle('hot',S.jiro!=='kapali');if(E('jiro').segCiz)E('jiro').segCiz();E('jhr').hidden=S.jiro==='kapali';}
async function jiroAc(v,sessiz){const soz=t=>{if(state==='play')ui.radio('Jiroskop',cev(t),0);E('jn').textContent=cev(t);};S.jiro=v;if(v!=='kapali')S.jk=v;E('jn').textContent='';jiroYaz();save();if(v==='kapali')return;const r=await jiro.ac();if(r==='dokun')return;
  if(r==='tamam'){if(!sessiz&&state==='play')soz(S.jiro==='nisan'?'Açık. Nişan alınca telefonu çevirerek bak.':'Açık. Telefonu çevirerek bak.');return;}S.jiro='kapali';jiroYaz();save();soz(r==='red'?'Hareket izni verilmedi. Sayfayı kapatıp yeniden açınca tekrar sorulur.':'Bu telefonda ya da tarayıcıda jiroskop okunamadı.');}
// Telefonda nişan yardımı: birinin üstünden geçerken bakış yavaşlar, hedef kaydıkça bakış onu biraz izler. Rehineye ve teslim olana çekmez.
const NY={e:null,y:0,p:0};
function yardim(dt){if(!touch||kol.on)return;const p=game.pl,c=G.cam.position,I=NY;let b=null,bs=1,by=0,bp=0,bd=1;if(S.yar&&!p.dead&&!game.km)for(const e of game.squad.list){if(e.dead||e.vis===false)continue;const q=e.P.chest,x=q.x-c.x,y=q.y-c.y,z=q.z-c.z,d=Math.hypot(x,z);if(d>32||d<.5)continue;let a=Math.atan2(-x,-z)-p.aY;a=Math.atan2(Math.sin(a),Math.cos(a));const v=Math.atan2(y,d)-p.aP,dv=Math.sign(v)*Math.max(0,Math.abs(v)-.32/d),s=Math.hypot(a,dv)/(.75/d+.05);if(s<bs&&(game.W.los(c,q)||game.W.los(c,e.P.head))){bs=s;b=e;by=a;bp=dv;bd=d;}}
  yavas+=((b?cl01(1.25-bs):0)-yavas)*(1-Math.exp(-dt*(b?16:9)));const el=dok.bakan||Math.hypot(inp.x,inp.y)>.1||inp.fire||inp.ads;
  if(b){const Y=by+p.aY,P=bp+p.aP;if(I.e===b&&el){const w=.55*(1-bs*.6);let dy=Y-I.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));if(Math.abs(dy)<.12)p.aY+=dy*w;}
    if((inp.fire||inp.ads)&&!b.rehin&&!b.teslim){const r=.13/bd,k=1-Math.exp(-dt*(inp.ads?4.2:2.6)*(1-bs*.5));p.aY+=Math.sign(by)*Math.max(0,Math.abs(by)-r)*k;p.aP+=bp*k;}I.y=Y;I.p=P;}I.e=b;}
const cl01=x=>Math.max(0,Math.min(1,x));
// ---------- akış
let cur=null,busy=false;
async function loadMap(id){if(cur===id)return;afis(id);show('load');state='load';prog(.05,cev('Harita kuruluyor: {0}',cev(INFO[id].ad)));await wait();await wait();if(game)game.squad.clear();const old=G.lv;lv=makeMap(id);cekHarita(G,lv,id);cekBake(id).catch(()=>{});prog(.3,cev('Eşyalar yerleştiriliyor'));await wait();await loadProps(G,lv,p=>prog(.3+p*.28));G.setLevel(lv);prog(.6,cev('Işık yükleniyor'));await loadBake(G,id);await propLight(lv,id);prog(.8,cev('Yansımalar alınıyor'));await wait();G.captureEnv();if(game)game.setMap(lv);cur=id;prog(.95);await wait();geceYukle();buyut();}
let camI=0,camT=0;
function menuCam(dt){camT+=dt;const C=lv.cams;if(camT>11){camT=0;camI=(camI+1)%C.length;G.state.glitch=1;G.first=true;}const k=C[camI%C.length],c=G.cam;const s=Math.sin(camT*.28)*.5;c.position.set(k[0]+Math.sin(T*.7)*.004,k[1]+Math.sin(T*1.1)*.005,k[2]);c.rotation.set(k[4]+Math.sin(T*.9)*.003,k[3]+s*.10,Math.sin(T*.6)*.004);c.fov=G.baseFov;G.angV.set(0,0);G.state.glitch=Math.max(0,G.state.glitch-dt*2.5);const U=G.U;U.flOn.value=lv.menuLight?.8:0;if(lv.menuLight){U.flP.value.copy(c.position).add(new THREE.Vector3(0,-.12,0));U.flD.value.set(0,0,-1).applyQuaternion(c.quaternion);}U.ptP.value[0].w=0;}
function toMenu(sessiz){state='menu';klip.kapat();if(!sessiz)unlock();free=false;G.state.dead=G.state.dmg=G.state.blood=G.state.crack=0;ui.white(0);E('osd').hidden=true;E('touch').classList.remove('on');E('ammo').classList.remove('show');E('radio').classList.remove('show');if(game.km)game.kamCek();if(game.kr.kesik||game.kr.gecis||game.kip)game.kr.basla();G.state.kip=0;game.on=false;game.pl.dead=true;game.pl.vm.root.visible=false;game.pl.lz.visible=false;if(game.pl.fig)game.pl.fig.sh.visible=game.pl.fig.gs.visible=false;game.squad.clear();game.fx.clear();game.W.K.menu();camT=0;camI=0;const C=lv.cams;G.cam.position.set(C[0][0],C[0][1],C[0][2]);game.pl.pos.set(-50,0,-50);
  const near=C.flatMap(k=>game.W.spots.map(s=>[Math.hypot(s.x-k[0],s.z-k[2]),s]).sort((a,b)=>a[0]-b[0]).slice(1,3).map(q=>q[1]));for(const s of [...new Set(near)].slice(0,5))game.squad.spawn(s.clone());G.first=true;yon();if(!sessiz){gunlukDugme();show('menu');}}
async function begin(t){if(busy)return;if(jiro&&S.jiro!=='kapali')jiroAc(S.jiro,true);if(dok)dok.sifirla();if(t!==undefined)tur=t;const B=tur||S;tamEkran();if(!hazir){bekle=true;A.start().catch(()=>{});lock();show('load');return;}bekle=false;busy=true;try{await A.start();A.c.resume();if(kol.on)setTimeout(()=>{if(state==='play'&&A.c.state==='suspended'){A.sessiz=true;ui.radio('Ses',cev('Sesi açmak için bir kez tıkla ya da bir tuşa bas.'),0);}},700);lock();if(cur!==B.map){await loadMap(B.map);}for(const k in K)K[k]=0;Object.assign(inp,{mx:0,my:0,x:0,y:0,fire:false,fireP:false,ads:false,sprint:false,crouch:false,lean:0});for(const b of E('touch').querySelectorAll('.hot:not([data-k=jiro])'))b.classList.remove('hot');G.state.dead=G.state.dmg=G.state.blood=G.state.crack=0;ui.white(0);game.white=0;game.nextW=undefined;anT=2.5;anC=null;game.start({mode:B.mode,dif:B.dif,gun:B.gun,tohum:tur?tur.tohum:0});if(tur)E('radio').classList.remove('show');if(lv.dark){game.pl.fl=true;}show('');E('afis').classList.add('yok');E('osd').hidden=false;E('touch').classList.toggle('on',touch);E('touch').classList.toggle('karanlik',!!lv.dark);E('c').focus();state='play';if(lv.salter&&(S.sal|0)<3){S.sal=(S.sal|0)+1;save();setTimeout(()=>{if(state==='play'&&!game.kr.kesik)ui.radio('Merkez',cev(lv.salter.soz),0);},19000);}last=0;yon();if(S.klip)klip.basla();else klip.kapat();E('touch').classList.toggle('ilk',touch&&!kol.on&&!S.seen);kos=false;kopuk=false;if(kol.on&&!S.kseen){S.kseen=1;save();const k=kol.ad;setTimeout(()=>ui.radio('Tuşlar',cev('{0} nişan, {1} ateş, {2} koş, {3} ve {4} eğil, {5} çömel, {6} doldur, {7} silah',k.l2,k.r2,k.l3,k.l1,k.r1,k.b,k.x,k.y),0),6500);setTimeout(()=>ui.radio('Tuşlar',cev('Yön tuşları: yukarı bağır, sağ flaş, sol fener, aşağı lazer. Teslim olanın yanında {0} kelepçeler.',k.a),0),12500);}
  else if(!kol.on&&!touch&&!S.seen){S.seen=1;save();setTimeout(()=>ui.radio('Tuşlar',cev('WASD yürü, Shift koş, sağ tık nişan, Q/E eğil, C çömel, R doldur, F fener, L lazer, G flaş'),0),6500);}if(!kol.on&&!S.bag){S.bag=1;save();setTimeout(()=>ui.radio('Tuşlar',cev(touch?'Bağır düğmesi silahını attırır. Teslim olanın yanında aynı düğme kelepçeler.':'V ile bağır, silahını attır. Teslim olanın yanında V kelepçeler.'),0),touch?7000:12500);}if(touch&&!kol.on&&Jiro.var()&&S.jiro==='kapali'&&(S.ji|0)<2){S.ji=(S.ji|0)+1;save();setTimeout(()=>{if(state==='play'&&S.jiro==='kapali')ui.radio('Tuşlar',cev('Sol üstteki Jiro düğmesi: telefonu çevirerek nişan al.'),0);},S.ji===1?14500:7000);}}catch(e){fail(e);}busy=false;}
for(const o of ['pointerdown','keydown'])addEventListener(o,()=>{if(A.sessiz&&A.c)A.c.resume().then(()=>{A.sessiz=false;});},true);
function pause(){if(state!=='play')return;state='pause';klip.dur();kos=false;K.KeyR=0;kopuk=false;kol.sus();tusYaz();unlock();E('touch').classList.remove('on');inp.fire=inp.ads=false;if(dok){dok.sifirla();$('#touch [data-k=ads]').classList.remove('hot');}game.kapiBirak();show('pause');if(A.ok)A.c.suspend();}
function resume(){if(state!=='pause')return;if(A.ok)A.c.resume();lock();show('');E('touch').classList.toggle('on',touch);state='play';last=0;}
let back='menu';const openSet=()=>{back=state==='pause'?'pause':state==='deb'?'deb':'menu';show('set');};const closeSet=()=>{save();show(back);};
// ---------- kurulum
const seg=(id,items,key,cb,ad=cev)=>{const el=E(id);const dr=()=>{el.replaceChildren(...items.map(([v,t])=>{const b=document.createElement('button');b.textContent=ad(t);b.className=S[key]===v?'on':'';b.setAttribute('aria-pressed',S[key]===v);b.onclick=()=>{S[key]=v;save();dr();cb&&cb(v);};return b;}));};dr();el.segCiz=dr;};
// ayarlardaki tuş listesi; kol bağlıyken onunkiler üstte durur
function tuslar(){const sat=(a,b,c)=>{const d=document.createElement('div');d.className='row';const s=document.createElement('span'),k=document.createElement('kbd');s.textContent=cev(a);yaz(k,c||/^(W A S D|Shift|Q  E|[CFLGVXTNB])$/.test(b)?b:cev(b));d.append(s,k);return d;},bas=t=>{const h=document.createElement('h3');h.textContent=cev(t);return h;},L=[],A=adK;
  if(kol.var)L.push(bas(kol.tip==='ps'?'PlayStation kolu':'Xbox kolu'),...[['Yürü',cev('Sol çubuk')],['Bak',cev('Sağ çubuk')],['Koş',A('l3')],['Ateş / nişan',A('r2')+' / '+A('l2')],['Doldur / şarjöre bak',cev('{0} / {0} basılı',A('x'))],['Eğil',A('l1')+'  '+A('r1')],['Çömel',A('b')],['Silah değiştir',A('y')],['Kapıyı arala / kapat',A('a')],['Kapıyı yavaşça aç',cev('{0} basılı',A('a'))],['Kapıyı tekmele',A('r3')],['Kapının altından bak',A('view')],['Teslim olanı kelepçele',A('a')],['Bağır',cev('Yön tuşu yukarı')],['Flaş bombası',cev('Yön tuşu sağ')],['Fener',cev('Yön tuşu sol')],['Gece görüşü',cev('Yön tuşu sol basılı')],['Lazer',cev('Yön tuşu aşağı')],['Duraklat',A('menu')]].map(([a,b])=>sat(a,b,1)),bas(touch?'Dokunmatik ekran':'Klavye ve fare'));
  L.push(...(touch?[['Yürü','Sol yarıyı sürükle'],['Koş','Çubuğu sonuna kadar it'],['Bak','Sağ yarıyı sürükle'],['Ateş ederken bak','Ateş tuşunu sürükle'],['Telefonu çevirerek bak','Sol üstteki Jiro'],['Nişan, çömel, fener','Dokun: aç, dokun: kapat'],['Teslim olanı kelepçele','Yanında Bağır tuşu'],['Kapıyı arala / kapat','Yanında Arala tuşu'],['Kapıyı yavaşça aç','Arala tuşunu basılı tut'],['Kapının altından bak','Kapalı kapıda Altı tuşu'],['Gece görüşü','Karanlık haritada Gece tuşu'],['Duraklat','Sol üstteki Dur']]:[['Yürü','W A S D'],['Koş','Shift'],['Ateş / nişan','Sol tık / sağ tık'],['Doldur / şarjöre bak','R / R basılı'],['Eğil','Q  E'],['Çömel','C'],['Fener','F'],['Gece görüşü','N'],['Lazer','L'],['Flaş bombası','G'],['Bağır / kelepçele','V'],['Kapıyı arala / kapat','Boşluk'],['Kapıyı yavaşça aç','Boşluk basılı'],['Kapıyı tekmele','X'],['Kapının altından bak','T'],['Silah değiştir','1–4 veya tekerlek'],['Duraklat','Esc veya P']]).map(([a,b])=>sat(a,b)));if(!kol.var)L.push(sat('Xbox ya da PlayStation kolu','Bağla, bir tuşa bas'));E('keys').replaceChildren(...L);}
function buildUI(){
  DIL.sayfa();tusYaz();for(const id of ['dil','dil2'])seg(id,[['tr','Türkçe'],['en','English']],'dil',v=>{DIL.dil=v;const u=new URL(location);if(u.searchParams.has('lang')){u.searchParams.delete('lang');history.replaceState(null,'',u);}buildUI();if(sonuc){ui.sonuc();kartGoster();}},x=>x);
  const draw=()=>E('maps').replaceChildren(...Object.keys(MAPS).map((id,i)=>{const b=document.createElement('button');b.className='clip'+(S.map===id?' on':'');b.setAttribute('aria-pressed',S.map===id);const im=document.createElement('img');im.alt='';im.src='assets/'+id+'.webp';const em=document.createElement('em');em.textContent=INFO[id].saat;const n=document.createElement('b');n.textContent=cev(INFO[id].ad);const s=document.createElement('small');s.textContent=cev(INFO[id].alt);b.append(im,em,n,s);b.onclick=()=>{S.map=id;save();draw();afis(id);if(hazir&&cur===id)E('afis').classList.add('yok');};return b;}));draw();{const m=E('maps'),b=m.querySelector('.on');if(b)m.scrollLeft=b.offsetLeft-m.firstChild.offsetLeft;} // telefonda seçili harita görünür başlasın
  seg('mode',Object.entries(MOD),'mode');seg('dif',[[0,'Çaylak'],[1,'Tecrübeli'],[2,'Gerçekçi']],'dif');seg('gun',[['ak','KR-47'],['m4','M-15'],['pompali','SG-12'],['tabanca','PX-38']],'gun',null,x=>x);
  seg('q',[['oto','Oto'],['dusuk','Düşük'],['orta','Orta'],['yuksek','Yüksek'],['ultra','Ultra']],'q',()=>{G.q={...G.q,maxH:qz().maxH,ssr:qz().ssr,scale:1};G.resize();if(hazir)buyut();});
  const rg=(id,k,cb)=>{const e=E(id);e.value=S[k];e.oninput=()=>{S[k]=+e.value;cb&&cb(S[k]);save();};};rg('sens','sens');if(touch){seg('jiro',[['kapali','Kapalı'],['nisan','Nişan alırken'],['hep','Her zaman']],'jiro',v=>jiroAc(v));rg('jh','jh');jiroYaz();}for(const e of document.querySelectorAll('.dk'))e.hidden=!touch;rg('khas','ks');rg('vol','vol',v=>A.setVol(v));const ck=(id,k,cb)=>{const e=E(id);e.checked=S[k];e.onchange=()=>{S[k]=e.checked;cb();save();};};const ap=()=>{G.state.mos=S.mos?1:0;G.state.grain=S.gr?1:.25;G.state.comp=S.gr?1:0;if(game)game.autoR=S.ar;};ck('mos','mos',ap);ck('gr','gr',ap);ck('ar','ar',ap);ck('klip','klip',()=>{});E('klac').onclick=()=>{S.klip=true;save();E('klac').hidden=true;E('kln').textContent=cev('Sonraki görevin son 15 saniyesi kaydedilecek.');buildUI();};for(const k of ['ters','tit','yar'])ck(k,k,()=>{if(k==='tit'&&S.tit)kol.titre(.6,.4,160);});ap();ui.apply=ap;
  tuslar();
  gunlukDugme();E('go').onclick=()=>begin(null);E('gg').onclick=()=>begin(gunun());E('again').onclick=E('again2').onclick=()=>begin();E('res').onclick=resume;E('quit').onclick=E('quit2').onclick=()=>{E('afis').classList.add('yok');if(A.ok)A.c.resume();toMenu();};E('setx').onclick=closeSet;for(const b of document.querySelectorAll('[data-open]'))b.onclick=openSet;
}
// ---------- döngü
const pad=n=>String(n).padStart(2,'0');let clkT=0,fA=0,fN=0,cool=3;
function clock(){const d=new Date(),z=-d.getTimezoneOffset()/60;E('clk').textContent=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${z<0?'-':'+'}${pad(Math.abs(z)|0)}00`;}
// kol hareketi sistemde etkinlik sayılmaz; oynarken ekran kararmasın
let uy=null,uyT=0;async function uyanik(v){try{if(v&&!uy&&navigator.wakeLock){uy=await navigator.wakeLock.request('screen');uy.addEventListener('release',()=>{uy=null;});}else if(!v&&uy)await uy.release();}catch(e){}}
function frame(now){requestAnimationFrame(frame);kol.dis=true;if(!window.MAN)kol.adim(now);if(now-uyT>2000){uyT=now;uyanik(kol.on&&state==='play');}if(state==='load'||!game||window.MAN)return;if(jiro&&jiro.pencere&&state==='play'){last=now;return;} // izin penceresi açıkken oyun bekler
  const raw=last?(now-last)/1000:.016;last=now;const dt=Math.min(.05,raw);
  if(state==='pause'||state==='deb'&&!document.hasFocus())return;tick(dt);if(state==='play'){klip.kare(Math.min(.5,raw));if(tur&&anT>0&&(anT-=dt)<=0)an();}
  // uyarlanır çözünürlük
  if(S.q==='oto'&&state==='play'&&raw<.2){fA+=raw;fN++;cool-=raw;if(fN>=70){const m=fA/fN;fA=fN=0;if(cool<0){const s=G.q.scale;let n=s;if(m>1/47)n=Math.max(touch?.42:.55,s*(m>1/30?.76:.87));else if(m<1/59&&s<1&&G.upOK!==false)n=Math.min(1,s*1.08);if(n!==s){if(n<s&&G.lastUp)G.upOK=false;G.lastUp=n>s;G.q.scale=n;G.resize();cool=n<s?2.5:8;}}}}}
function tick(dt){T+=dt;if((clkT-=dt)<=0){clkT=.25;clock();}if(ammoT>0&&(ammoT-=dt)<=0)E('ammo').classList.remove('show');if(radioT>0&&(radioT-=dt)<=0)E('radio').classList.remove('show');
  if(state==='play'){readKeys();kolTik(dt);if(touch&&!kol.on){dok.tik(T);yardim(dt);}game.pl.siki=touch&&!kol.on;game.update(dt,inp);}else{if(state==='menu')menuCam(dt);game.squad.update(dt,game.pl);game.kapiAdim(dt);game.heads();if(state==='deb'){G.state.glitch=Math.max(0,G.state.glitch-dt);}}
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
async function geceYukle(){const l=lv;if(!l.salter||G.gece)return;try{await loadGece(G,l,l.id,propOku,wait);}catch(e){console.warn(e);}}
async function buyut(){const n=navigator.connection;if(buyuyor||hafif()||n&&(n.saveData||/2g|3g/.test(n.effectiveType||'')))return;buyuyor=true;const bu=lv;for(const id of ['silah-'+S.gun,'kol','insan-1','insan-2','insan-3',...['ak','m4','pompali','tabanca'].filter(k=>k!==S.gun).map(k=>'silah-'+k),...lv.adlar])await tamBoy(G,id,bosta);buyuyor=false;if(lv!==bu)buyut();}
async function acilis(){
  const id=S.map,w={doku:[.14,0,'Yüzeyler üretiliyor'],harita:[.32,0,'Eşyalar yerleştiriliyor'],isik:[.14,0,'Işık yükleniyor'],kisi:[.24,0,'Kişiler ve silahlar hazırlanıyor'],son:[.16,0,'Yansımalar alınıyor']};const p=(k,f)=>{w[k][1]=Math.max(w[k][1],f);let s=0,t='';for(const q in w){s+=w[q][0]*w[q][1];if(!t&&w[q][1]<1)t=w[q][2];}prog(s,t&&cev(t));};
  lv=makeMap(id);await wait();cekHarita(G,lv,id);A.indir();const isik=cekBake(id).then(()=>p('isik',1));let a=0,b=0;const kisi=Promise.all([Bodies.load(G,f=>p('kisi',((a=f)+b)/2)),ViewModel.load(G,f=>p('kisi',(a+(b=f))/2))]);isik.catch(()=>{});kisi.catch(()=>{});await wait();
  await G.init(f=>p('doku',f));await loadProps(G,lv,f=>p('harita',f));await isik;await G.derleme;p('son',.25);await wait();
  G.setLevel(lv);await loadBake(G,id);await propLight(lv,id);await wait();G.captureEnv();cur=id;p('son',.5);await kisi;await wait();
  game=new Game(G,A,ui);game.setMap(lv);ui.apply();await G.derleSahneler();p('son',.8);await wait();isit();p('son',1);
  if(window.DEV)window.JIRO=jiro,window.K={G,game,klip,A,inp,S,kol,tick,begin,ui,keys:K,THREE,get state(){return state;},set state(v){state=v;}};
  if(bekle&&!hafif()){const son=new Promise(r=>setTimeout(r,2500)),hemen=async()=>{};await Promise.race([son,Promise.all([tamBoy(G,'silah-'+S.gun,hemen),tamBoy(G,'kol',hemen)])]);}
  hazir=true;const acik=document.querySelector('.scr.on')?.id;toMenu(bekle);if(acik==='set')show('set');requestAnimationFrame(frame);document.documentElement.dataset.ready='1';
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!bekle)E('afis').classList.add('yok');}));
  if(bekle){if((touch||kol.on)&&!document.hidden||locked()||navigator.userActivation?.isActive&&!document.hidden)await begin();else{show('load');prog(1,cev('Hazır. Başlamak için tıkla'));addEventListener('pointerdown',()=>{if($('.scr.on')?.id==='load')begin();},{once:true});}}
  geceYukle();buyut();}
(async()=>{try{buildUI();afis(S.map);if(window.erken)begin();await wait();await acilis();}catch(e){fail(e);}})();
