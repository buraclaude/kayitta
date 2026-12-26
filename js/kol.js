// Oyun kolu (Xbox, PlayStation): okuma, menüde gezinme, titreşim ve tuş adları
const E=id=>document.getElementById(id),cl=(x,a,b)=>Math.max(a,Math.min(b,x));
const NO={a:0,b:1,x:2,y:3,l1:4,r1:5,l2:6,r2:7,view:8,menu:9,l3:10,r3:11,ust:12,alt:13,sol:14,sag:15}; // "standard" dizilim
const AD={xbox:{a:'A',b:'B',x:'X',y:'Y',l1:'LB',r1:'RB',l2:'LT',r2:'RT',l3:'LS',r3:'RS',view:'View',menu:'Menü'},ps:{a:'✕',b:'○',x:'□',y:'△',l1:'L1',r1:'R1',l2:'L2',r2:'R2',l3:'L3',r3:'R3',view:'Create',menu:'Options'}};
const cubuk=(x=0,y=0,olu)=>{const m=Math.hypot(x,y);if(m<=olu)return {x:0,y:0,m:0};const k=Math.min(1,(m-olu)/(.96-olu));return {x:x/m*k,y:y/m*k,m:k};};
// PlayStation simgeleri yazının yanında küçük kalır; ayrı parçada büyütülür
export const yaz=(e,t)=>e.replaceChildren(...String(t).split(/([✕○□△])/).filter(Boolean).map(x=>{if(!/^[✕○□△]$/.test(x))return x;const i=document.createElement('i');i.className='sm';i.textContent=x;return i;}));
export class Kol{
  // h: bas(k), birak(k), geri(), mod(açık), tak(), kopar(kullanılıyordu), oyunda(), yan(), S
  constructor(h){this.h=h;this.no=-1;this.var=false;this.on=false;this.tip='xbox';this.b={};this.l=cubuk();this.r=cubuk();this.son=-9;this.t=0;this.dis=false;this.yT=0;this.tT=0;
    addEventListener('gamepadconnected',e=>{if(e.gamepad.mapping!=='standard'){if(!this.var)h.tanimsiz();return;}this.tara();if(!this.don){this.don=n=>{if(this.dis||!this.var){this.don=null;return;}requestAnimationFrame(this.don);this.adim(n);};requestAnimationFrame(this.don);}});
    addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===this.no){const v=this.on;this.no=-1;this.tara();if(!this.var)h.kopar(v);}});
    // fare, klavye ya da dokunma gelince kol kipinden çıkar
    let fx=0;const cik=()=>{if(this.on&&this.t-this.son>.35)this.kip(false);};for(const o of ['keydown','pointerdown'])addEventListener(o,cik,true);addEventListener('mousemove',e=>{if(!this.on)return;fx=fx*.9+Math.hypot(e.movementX,e.movementY);if(fx>14){fx=0;cik();}},true);}
  get ad(){return AD[this.tip];}
  liste(){try{return [...navigator.getGamepads()].filter(p=>p&&p.connected&&p.mapping==='standard');}catch(e){return [];}}
  // son kullanılan kolu seçer
  tara(){const L=this.liste();let p=L.find(q=>q.index===this.no);const bk=q=>q.buttons.some(b=>b.pressed);if(!p||!bk(p)){const y=L.find(q=>q!==p&&bk(q));if(y)p=y;}p=p||L[0]||null;const v=!!p;if(v&&p.index!==this.no){this.no=p.index;this.tip=/054c|sony|playstation|dual ?shock|dualsense|^wireless controller/i.test(p.id)?'ps':'xbox';this.b={};this.var=true;this.h.tak();}if(v!==this.var){this.var=v;if(!v){this.kip(false);this.l=this.r=cubuk();this.b={};}this.h.tak();}return p;}
  kip(v){if(this.on===v)return;this.on=v;document.documentElement.classList.toggle('kol',v);if(!v){this.l=cubuk();this.r=cubuk();}this.h.mod(v);if(v&&!this.h.oyunda())this.odak();}
  adim(now){const dt=cl((now-(this.sn??now))/1000,0,.1);this.sn=now;this.t+=dt;if(!this.var)return;const p=this.tara();if(!p)return;const old=this.b,b={};
    for(const k in NO){const q=p.buttons[NO[k]];b[k]=!!q&&(k==='l2'||k==='r2'?Math.max(q.value,q.pressed&&!q.value?1:0)>(old[k]?.18:.32):q.pressed);}
    if(!document.hasFocus()&&!window.TEST){this.b=b;this.l=this.r=cubuk();return;} // başka bir pencere öndeyken kol oraya aittir
    this.b=b;this.l=cubuk(p.axes[0],p.axes[1],.17);this.r=cubuk(p.axes[2],p.axes[3],.12);
    let yeni=false;for(const k in NO)if(b[k]&&!old[k])yeni=true;if(yeni||this.l.m>.3||this.r.m>.3){this.son=this.t;if(!this.on){this.kip(true);if(!this.h.oyunda()){this.uyku=true;return;}}}
    if(this.uyku){if(this.h.oyunda()||!yeni&&!(this.l.m>.3)&&!Object.values(b).some(v=>v))this.uyku=false;else return;} // ilk basış menüde yalnız seçimi gösterir
    for(const k in NO){if(b[k]&&!old[k]){if(this.h.oyunda())this.h.bas(k);else this.menuBas(k);}else if(!b[k]&&old[k])this.h.birak(k);}
    if(!this.h.oyunda())this.menu(dt);else this.yy=null;}
  // ---------- menü
  ekran(){return document.querySelector('.scr.on');}
  ogeler(s){return [...s.querySelectorAll('button,input,summary')].filter(e=>!e.disabled&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');}
  odak(){const s=this.ekran();if(!s)return;if(s.contains(document.activeElement)&&document.activeElement!==s)return;const L=this.ogeler(s),a=this.acan;if(a&&s.id!=='set'){this.acan=null;if(L.includes(a))return this.git(a);}this.git(s.id==='set'?L.find(e=>e.classList.contains('on'))||L[0]:L.find(e=>e.classList.contains('go'))||L[0]);}
  git(e){if(!e)return;e.focus({preventScroll:true});e.scrollIntoView({block:'nearest',inline:'nearest'});}
  menuBas(k){const s=this.ekran();if(!s)return;if(k==='b')return this.h.geri(s.id);if(k==='menu')return this.h.menuTus(s.id);if(k!=='a')return;if(s.id==='load')return this.h.menuTus('load');
    const e=document.activeElement;if(!e||!s.contains(e)||e===s)return this.odak();if(e.type==='range')return;
    const u=e.parentElement,i=[...u.children].indexOf(e),id=u.id;e.click();const n=this.ekran(); // tıklanınca yeniden çizilen düğmelerde odağı korur
    if(this.h.oyunda())return;if(n===s&&!e.isConnected&&id)this.git(E(id)?.children[i]);else if(n!==s){if(n.id==='set')this.acan=e;this.odak();}}
  menu(dt){const b=this.b,l=this.l,s=this.ekran();if(!s)return;let y=b.ust?'u':b.alt?'a':b.sol?'s':b.sag?'g':l.m>.55?(Math.abs(l.y)>Math.abs(l.x)?(l.y<0?'u':'a'):(l.x<0?'s':'g')):null;
    if(y!==this.yy){this.yy=y;this.tT=.36;if(y)this.gez(y,s);}else if(y&&(this.tT-=dt)<=0){this.tT=.11;this.gez(y,s);}
    if(Math.abs(this.r.y)>0){const k=s.scrollHeight>s.clientHeight+2?s:E('ev');k.scrollTop+=this.r.y*Math.abs(this.r.y)*1100*dt;}}
  // o yöndeki en yakın öğeye gider
  gez(y,s){const L=this.ogeler(s),e=document.activeElement;if(!L.includes(e))return this.odak();const dik=y==='u'||y==='a',w=y==='a'||y==='g'?1:-1;
    if(!dik&&e.type==='range'){e.value=+e.value+w*(e.max-e.min)/20;e.dispatchEvent(new Event('input',{bubbles:true}));return;}
    const K=q=>{const r=q.getBoundingClientRect();return this.h.yan()?{l:r.top,r:r.bottom,t:innerWidth-r.right,b:innerWidth-r.left}:{l:r.left,r:r.right,t:r.top,b:r.bottom};};const c=K(e);let n=null,en=1e9;
    for(const q of L){if(q===e)continue;const r=K(q);const ara=dik?(w>0?r.t-c.b:c.t-r.b):(w>0?r.l-c.r:c.l-r.r);if(ara<-6)continue;const yan=dik?Math.max(0,r.l-c.r,c.l-r.r):Math.max(0,r.t-c.b,c.t-r.b);if(!dik&&yan>0)continue;const m=dik?Math.abs(r.l+r.r-c.l-c.r)*.02:0,p=Math.max(0,ara)+yan*.55+m;if(p<en){en=p;n=q;}}
    if(n)this.git(n);}
  // ---------- titreşim: g kalın, z ince motor, tet Xbox tetik motoru
  titre(g,z,ms,tet=0){if(!this.on||!this.h.S.tit)return;const p=this.liste().find(q=>q.index===this.no),v=p&&p.vibrationActuator;if(!v||!v.playEffect)return;const o={startDelay:0,duration:ms,strongMagnitude:cl(g,0,1),weakMagnitude:cl(z,0,1)};try{const t=tet&&v.effects&&v.effects.includes('trigger-rumble');if(t)o.rightTrigger=cl(tet,0,1);const s=v.playEffect(t?'trigger-rumble':'dual-rumble',o);s&&s.catch&&s.catch(()=>{});}catch(e){}}
  sus(){const p=this.liste().find(q=>q.index===this.no),v=p&&p.vibrationActuator;try{const s=v&&v.reset&&v.reset();s&&s.catch&&s.catch(()=>{});}catch(e){}}
}
