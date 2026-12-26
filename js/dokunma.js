// Telefon kontrolleri: yürüme çubuğu, bakış, düğmeler ve jiroskop
const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),RAD=Math.PI/180;

export class Dokun{
  // h: S, inp, c (tuval), joy, kok (düğmelerin kabı), yer(e), boyut(), oyunda(), yavas(), bas(k), birak(k), ipucu(k)
  constructor(h){this.h=h;this.j=null;this.p=new Map();this.kos=false;this.atT=-9;
    const c=h.c,yak=(el,e)=>{try{el.setPointerCapture(e.pointerId);}catch(x){}};
    const bas=e=>{const [x,y]=h.yer(e),[W,H]=h.boyut();if(x<W*.42&&!this.j){this.j={id:e.pointerId,x,y};this.cubuk(x,y,H);}else this.p.set(e.pointerId,{x,y,t:e.timeStamp,v:0,sur:true});};let sonB=null;
    c.addEventListener('pointerdown',e=>{sonB=null;if(!h.oyunda())return;yak(c,e);bas(e);sonB=e;});
    // Sistem bir parmağın kalktığını bildirmeyebilir (izin penceresi, ekran dönmesi). Ekranda tek parmak varken eskiler bırakılır, yoksa çubuk takılı kalır.
    addEventListener('touchstart',e=>{if(e.touches.length===1&&this.p.size+(this.j?1:0)>1){this.sifirla();if(sonB)bas(sonB);}},{capture:true,passive:true});
    c.addEventListener('pointermove',e=>this.oynat(e));for(const o of ['pointerup','pointercancel'])c.addEventListener(o,e=>this.kalk(e));
    for(const b of h.kok.querySelectorAll('button')){const k=b.dataset.k,hemen=k==='fire'||k==='ads'||k==='door';if(k==='pause'||k==='jiro'){b.addEventListener('click',()=>h.oyunda()&&h.bas(k));continue;}
      // Parmak düğmenin üstünden kayarsa bakış döner; ateş, nişan ve kapı dışındakiler ancak kaydırmadan bırakınca çalışır.
      b.addEventListener('pointerdown',e=>{e.preventDefault();if(!h.oyunda())return;yak(b,e);const [x,y]=h.yer(e);this.p.set(e.pointerId,{x,y,x0:x,y0:y,t:e.timeStamp,v:0,k,sur:false});sonB=null;if(hemen)h.bas(k);});
      b.addEventListener('pointermove',e=>this.oynat(e));b.addEventListener('pointerup',e=>{const q=this.p.get(e.pointerId);if(q&&!hemen&&!q.sur&&h.oyunda())h.bas(k);this.kalk(e);});b.addEventListener('pointercancel',e=>this.kalk(e));}
    // Safari'de sol kenardan başlayan sürükleme sayfayı geri götürür
    document.addEventListener('touchstart',e=>{if(h.oyunda()&&(e.target===c||e.target.closest?.('#touch button:not([data-k=pause],[data-k=jiro])')))e.preventDefault();},{passive:false});}
  get bakan(){return this.p.size>0;}
  cubuk(x,y,H){const s=this.h.joy.style;s.left=Math.max(4,x-64)+'px';s.top=Math.min(H-132,Math.max(4,y-64))+'px';s.bottom='auto';}
  oynat(e){const h=this.h,[x,y]=h.yer(e),j=this.j,I=h.inp;
    if(j&&e.pointerId===j.id){let dx=x-j.x,dy=y-j.y,q=Math.hypot(dx,dy)||1;const m=cl((q-6)/44,0,1);I.x=dx/q*m;I.y=-dy/q*m;h.joy.firstElementChild.style.transform=`translate(${dx/q*m*39}px,${dy/q*m*39}px)`;
      // çubuk çok uzağa çekilirse tabanı arkadan gelir; yön değiştirmek için uzun yol gitmek gerekmez
      if(q>100){const k=(q-100)/q;j.x+=dx*k;j.y+=dy*k;this.cubuk(j.x,j.y,h.boyut()[1]);}
      this.kos=this.kos?I.y>.45&&q>40:q>76&&I.y>.7;if(q>30)h.ipucu('ip1');return;}
    const p=this.p.get(e.pointerId);if(!p)return;
    if(!p.sur){if(Math.hypot(x-p.x0,y-p.y0)<(p.k==='fire'?5:10))return;p.sur=true;p.x=x;p.y=y;p.t=e.timeStamp;return;}
    const dx=x-p.x,dy=y-p.y,dt=cl(e.timeStamp-p.t,4,60);p.x=x;p.y=y;p.t=e.timeStamp;p.v+=(Math.hypot(dx,dy)/dt-p.v)*.5;
    // yavaş sürükleme ince ayar, hızlı savurma geniş dönüş
    const g=.0056*h.S.sens*(.70+.30*Math.min(1,p.v/.25)+.95*cl((p.v-.55)/1.7,0,1))*(1-.42*h.yavas());I.mx+=dx*g;I.my+=dy*g*.86;if(!p.k)h.ipucu('ip2');}
  kalk(e){if(this.j&&e.pointerId===this.j.id)this.birakCubuk();const p=this.p.get(e.pointerId);if(p){this.p.delete(e.pointerId);if(p.k)this.h.birak(p.k);}}
  birakCubuk(){const o=this.h.joy,s=o.style;this.j=null;this.kos=false;this.h.inp.x=this.h.inp.y=0;o.firstElementChild.style.transform='';s.left=s.top=s.bottom='';}
  sifirla(){if(this.j)this.birakCubuk();for(const p of this.p.values())if(p.k)this.h.birak(p.k);this.p.clear();}
  // ateş koşuyu keser, yoksa koşarken basılan ateş boşa gider
  tik(T){const I=this.h.inp;if(I.fire)this.atT=T;I.sprint=this.kos&&T-this.atT>.35;this.h.joy.classList.toggle('kos',I.sprint);}
}

export class Jiro{
  // h: aci() ekranın dönüklüğü (derece), acik() şu an bakışı çevirsin mi, cevir(sola, yukarı) radyan
  constructor(h){this.h=h;this.on=false;this.geldi=false;this.sorar=false;this.t=0;this.u=null;}
  static var(){return 'DeviceMotionEvent' in window&&isSecureContext;}
  // iPhone izni yalnız bir dokunuşun içinden sorulabilir. Dönen: 'tamam', 'red', 'dokun' (dokunuş gerekli), 'yok'
  async ac(){if(this.on)return this.geldi?'tamam':'yok';if(!Jiro.var())return 'yok';const D=DeviceMotionEvent;
    if(D.requestPermission){if(this.sorar)return 'dokun';this.sorar=this.pencere=true;try{if(await D.requestPermission()!=='granted')return 'red';}catch(e){return 'dokun';}finally{this.pencere=false;setTimeout(()=>this.sorar=false,400);}}
    this.on=true;addEventListener('devicemotion',e=>this.hareket(e));
    // yerçekiminin ekrana göre yönü
    addEventListener('deviceorientation',e=>{if(e.beta==null||e.gamma==null)return;const b=e.beta*RAD,g=e.gamma*RAD;this.u=[-Math.cos(b)*Math.sin(g),Math.sin(b),Math.cos(b)*Math.cos(g)];});
    for(let i=0;i<15&&!this.geldi;i++)await new Promise(r=>setTimeout(r,100));if(this.geldi)return 'tamam';this.on=false;return 'yok';}
  // tarayıcılar dönüş hızını aygıtın x, y, z eksenlerinde, derece/saniye verir
  hareket(e){const r=e.rotationRate;if(!r||r.alpha==null||Number.isNaN(r.alpha))return;this.geldi=true;const dt=cl((e.timeStamp-this.t)/1000,0,.05);this.t=e.timeStamp;if(!dt||!this.h.acik())return;
    const a=this.h.aci()*RAD,s=Math.sin(a),c=Math.cos(a),x=r.alpha*RAD,y=r.beta*RAD,z=r.gamma*RAD;let yaw=s*x+c*y,pit=c*x-s*y;
    // Telefon yatık tutulurken gövdeyle dönmek de sağa sola baktırsın
    if(this.u){const [ux,uy,uz]=this.u,w=yaw*(s*ux+c*uy)+z*uz;yaw=Math.sign(w)*Math.min(Math.abs(w)*1.41,Math.hypot(yaw,z));}
    const m=Math.hypot(yaw,pit),k=m<.014?m/.014:1; // el titremesi
    this.h.cevir(yaw*k*dt,pit*k*dt);}
}
