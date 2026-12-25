// Tamamı kodla sentezlenen ses: silahlar, yankı, adımlar, çarpmalar, ortam, beden mikrofonu zinciri
const rnd=()=>Math.random()*2-1;
export class Audio3{
  constructor(){this.ok=false;this.vol=.8;}
  start(){if(this.c)this.c.resume();return this.p||(this.p=this.kur());}
  async kur(){
    const C=this.c=new (window.AudioContext||window.webkitAudioContext)();const sr=C.sampleRate;this.ok=true;
    // ana zincir: mikrofon karakteri -> sıkıştırma -> kulak çınlaması filtresi
    this.master=C.createGain();this.master.gain.value=this.vol*.8;this.duck=C.createGain();this.lp=C.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=19000;
    const hp=C.createBiquadFilter();hp.type='highpass';hp.frequency.value=70;const pk=C.createBiquadFilter();pk.type='peaking';pk.frequency.value=2600;pk.gain.value=3.5;pk.Q.value=.8;const ws=C.createWaveShaper();const cu=new Float32Array(1025);for(let i=0;i<1025;i++){const x=(i/512-1)*1.6;cu[i]=Math.tanh(x)*.96;}ws.curve=cu;ws.oversample='2x';
    const cp=C.createDynamicsCompressor();cp.threshold.value=-20;cp.ratio.value=5;cp.attack.value=.002;cp.release.value=.22;
    this.in=C.createGain();this.in.connect(hp);hp.connect(pk);pk.connect(ws);ws.connect(cp);cp.connect(this.duck);this.duck.connect(this.lp);this.lp.connect(this.master);this.master.connect(C.destination);
    this.ring=C.createOscillator();this.ring.frequency.value=5400;this.ringG=C.createGain();this.ringG.gain.value=0;this.ring.connect(this.ringG);this.ringG.connect(this.master);this.ring.start();
    this.rev=C.createConvolver();this.revG=C.createGain();this.revG.gain.value=.55;this.rev.connect(this.revG);this.revG.connect(this.in);
    const mk=(d,f)=>{const n=Math.floor(d*sr),b=C.createBuffer(1,n,sr),x=b.getChannelData(0);f(x,n,sr);return b;};this.mk=mk;
    const shot=(d,o)=>mk(d,(x,n)=>{let l1=0,l2=0,l3=0,bp=0,bv=0,ph=0;for(let i=0;i<n;i++){const t=i/sr,w=rnd();l1+=(w-l1)*o.f1;l2+=(w-l2)*o.f2;l3+=(l1-l3)*.02;bv+=(w-bp*.22-bv*.35)*o.bf;bp+=bv*o.bf;
        const crack=(w-l1)*Math.exp(-t*o.dc)*o.crack;const blast=(l1-l3)*1.9*Math.exp(-t*o.db)*o.blast;const boom=l2*5*Math.exp(-t*o.dl)*o.boom;ph+=(o.th*Math.exp(-t*26)+34)/sr*6.283;const th=Math.sin(ph)*Math.exp(-t*o.dt)*o.thump;const mech=t>o.mt&&t<o.mt+.05?bp*.5*Math.exp(-(t-o.mt)*95)*o.mech:0;
        x[i]=Math.tanh((crack+blast+boom+th+mech)*o.g)*Math.min(1,i/14);}const m=Math.max(...[...Array(200)].map((_,k)=>Math.abs(x[k*20]||0)))||1;for(let i=0;i<n;i++)x[i]*=.95*Math.min(1,(n-i)/800);});
    this.b={
      ak:shot(.9,{f1:.42,f2:.035,bf:.35,dc:55,db:17,dl:8,dt:13,crack:1.2,blast:1.9,boom:1.5,thump:1.3,th:135,mt:.052,mech:.7,g:1.7}),
      m4:shot(.8,{f1:.58,f2:.05,bf:.5,dc:48,db:21,dl:10,dt:17,crack:1.6,blast:1.7,boom:1.1,thump:.9,th:160,mt:.042,mech:.6,g:1.7}),
      pistol:shot(.6,{f1:.50,f2:.06,bf:.5,dc:62,db:27,dl:14,dt:20,crack:1.4,blast:1.7,boom:.8,thump:.9,th:185,mt:.05,mech:.8,g:1.6}),
      shotgun:shot(1.2,{f1:.34,f2:.026,bf:.3,dc:42,db:12,dl:6,dt:9,crack:1.1,blast:2.2,boom:2.1,thump:1.8,th:105,mt:.2,mech:0,g:1.8}),
      tail:mk(2.6,(x,n)=>{let l=0,k=0;for(let i=0;i<n;i++){const t=i/sr;l+=(rnd()-l)*(.10*Math.exp(-t*1.4)+.012);k+=(l-k)*.004;x[i]=(l-k)*2.6*Math.exp(-t*2.3)*Math.min(1,t*30)*(1+.3*Math.sin(t*23)*Math.exp(-t*3));}}),
      click:this.metal(.09,[2100,3400,5200],90,.5),dry:this.metal(.06,[1500,2600],140,.35),magout:this.metal(.22,[620,1250,2300],38,.8,1),magin:this.metal(.20,[480,1100,2700],42,1.1,1),rack:mk(.34,(x,n)=>{const a=this.metal(.16,[900,1900,3300],55,.9,1).getChannelData(0),b=this.metal(.16,[700,1500,2900],50,1.1,1).getChannelData(0);for(let i=0;i<a.length;i++)x[i]+=a[i];const o=Math.floor(.13*sr);for(let i=0;i<b.length&&i+o<n;i++)x[i+o]+=b[i];}),
      pumpback:this.metal(.17,[420,980,2100],40,1.1,1),pumpfwd:this.metal(.17,[520,1300,2700],44,1.2,1),shell:this.metal(.13,[380,900,1800],55,.8,1),
      brass:mk(.5,(x,n)=>{const F=[4100,5700,7900,9300];for(let h=0;h<4;h++){const o=Math.floor([0,.11,.19,.24][h]*sr),g=[1,.6,.35,.2][h];for(let i=o;i<n;i++){const t=(i-o)/sr;let s=0;F.forEach((f,k)=>s+=Math.sin(6.283*f*(1+h*.013)*t+k)*Math.exp(-t*(34+k*13)));x[i]+=s*.09*g;}}}),hull:this.metal(.12,[700,1300],70,.35),
      concrete:mk(.28,(x,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/sr;l+=(rnd()-l)*.45;x[i]=l*(Math.exp(-t*48)*1.7+Math.exp(-t*12)*.22*(Math.random()<.04?4:.5));}}),
      wood:mk(.2,(x,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/sr;l+=(rnd()-l)*.22;x[i]=l*Math.exp(-t*60)*2+Math.sin(t*6.283*(240+300*Math.exp(-t*50)))*Math.exp(-t*38)*.8;}}),
      metal:mk(.6,(x,n)=>{const F=[520,1180,1910,2870,4300];for(let i=0;i<n;i++){const t=i/sr;let s=0;F.forEach((f,k)=>s+=Math.sin(6.283*f*t+k*2)*Math.exp(-t*(9+k*6))/(k+1));x[i]=s*.42+rnd()*Math.exp(-t*110)*.9;}}),
      glass:mk(.5,(x,n)=>{for(let h=0;h<16;h++){const o=Math.floor(Math.random()*.22*sr*(h?1:0)),f=2600+Math.random()*6000,g=h?Math.random()*.3:.6;for(let i=o;i<n;i++){const t=(i-o)/sr;x[i]+=Math.sin(6.283*f*t)*Math.exp(-t*(40+h*4))*g;}}for(let i=0;i<n;i++)x[i]+=rnd()*Math.exp(-i/sr*70)*.6;}),
      flesh:mk(.22,(x,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/sr;l+=(rnd()-l)*.10;x[i]=l*Math.exp(-t*34)*4+Math.sin(6.283*(70+70*Math.exp(-t*60))*t)*Math.exp(-t*30)*.9;}}),
      ric:mk(.7,(x,n)=>{const f0=2500+Math.random()*1500;let ph=0;for(let i=0;i<n;i++){const t=i/sr;ph+=6.283*(f0*Math.exp(-t*2.6)+Math.sin(t*90)*60)/sr;x[i]=(Math.sin(ph)*.45+Math.sin(ph*2.01)*.12)*Math.exp(-t*6.5)*Math.min(1,t*300)+rnd()*Math.exp(-t*120)*.7;}}),
      whiz:mk(.32,(x,n)=>{let l=0,p=0;for(let i=0;i<n;i++){const t=i/sr,u=t/.32;const w=rnd();l+=(w-l)*(.55-.42*u);p+=(l-p)*.06;x[i]=(l-p)*1.6*Math.exp(-Math.pow((u-.18)/.16,2))+((i<60)?w*.9:0);}}),
      step:[0,1,2,3].map(k=>mk(.20,(x,n)=>{let l=0,h=0;const g=.13+.05*k;for(let i=0;i<n;i++){const t=i/sr;l+=(rnd()-l)*g;h+=(l-h)*.02;x[i]=(l-h)*(Math.exp(-t*52)*1.6+Math.exp(-Math.pow((t-.065)/.022,2))*.55)+Math.sin(6.283*62*t)*Math.exp(-t*42)*.45+(Math.random()<.012?rnd()*.35*Math.exp(-t*16):0);}})),
      cloth:mk(.24,(x,n)=>{let l=0,h=0;for(let i=0;i<n;i++){const u=i/n;l+=(rnd()-l)*.36;h+=(l-h)*.12;x[i]=(l-h)*Math.sin(u*3.14)*.34*(.6+.4*Math.sin(u*31));}}),
      fall:mk(.6,(x,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/sr;l+=(rnd()-l)*.06;x[i]=l*(Math.exp(-t*16)+.7*Math.exp(-Math.pow((t-.22)/.05,2))+.4*Math.exp(-Math.pow((t-.36)/.05,2)))*4.5;}}),
      breath:mk(1.5,(x,n)=>{let l=0,h=0;for(let i=0;i<n;i++){const u=i/n;l+=(rnd()-l)*.20;h+=(l-h)*.06;x[i]=(l-h)*(Math.exp(-Math.pow((u-.2)/.10,2))+.75*Math.exp(-Math.pow((u-.62)/.14,2)))*.42;}}),
      squelch:mk(.34,(x,n)=>{let h=0;for(let i=0;i<n;i++){const t=i/sr,w=rnd();h+=(w-h)*.5;x[i]=(t<.05?Math.sin(6.283*1350*t)*.35:0)+(w-h)*.30*(t>.05&&t<.30?1:0);}}),
      beep:mk(.55,(x,n)=>{for(let i=0;i<n;i++){const t=i/sr;const g=(t<.12||t>.22&&t<.34)?1:0;x[i]=Math.sin(6.283*2050*t)*.35*g;}}),
      drip:mk(.3,(x,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/sr;p+=6.283*(900+1500*t*4)/sr;x[i]=Math.sin(p)*Math.exp(-t*32)*.5;}}),
      heart:mk(.5,(x,n)=>{for(let i=0;i<n;i++){const t=i/sr;x[i]=Math.sin(6.283*48*t)*Math.exp(-t*20)*1.1+(t>.17?Math.sin(6.283*42*(t-.17))*Math.exp(-(t-.17)*22)*.8:0);}}),
      grunt:[0,1,2].map(k=>mk(.42,(x,n)=>{let ph=0,l=0,b1=0,v1=0,b2=0,v2=0;const f0=[118,104,132][k];for(let i=0;i<n;i++){const t=i/sr,u=i/n;const f=f0*(1+.35*Math.exp(-t*9)-.25*u);ph+=f/sr;const s=((ph%1)<.42?1:-.55)*.7+rnd()*.35;const env=Math.min(1,t*45)*Math.exp(-t*7.5);const F1=(620-150*u)/sr*6.283,F2=(1120-200*u)/sr*6.283;v1+=(s-b1-v1*.16)*F1;b1+=v1*F1;v2+=(s-b2-v2*.14)*F2;b2+=v2*F2;l=b1*.55+b2*.35;x[i]=Math.tanh(l*env*1.1)*.7;}})),
      wind:mk(8,(x,n)=>{let l=0,h=0,b=0;for(let i=0;i<n;i++){const t=i/n;const w=rnd();b+=(w-b)*(.010+.008*Math.sin(t*6.283*2)+.004*Math.sin(t*6.283*5));h+=(b-h)*.0008;x[i]=(b-h)*2.2;}const f=sr*.5|0;for(let i=0;i<f;i++){const k=i/f;x[i]=x[i]*k+x[n-f+i]*(1-k);}}),
      hum:mk(4,(x,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/sr;l+=(rnd()-l)*.02;x[i]=(Math.sin(6.283*50*t)*.30+Math.sin(6.283*100*t)*.34+Math.sin(6.283*200*t+1)*.10+Math.sin(6.283*300*t)*.05)*.45+l*.35;}}),
    };
    // sözler: ünlü dizisi (sesli kaynak + üç formant), kayıt değil sentez
    const UN={a:[780,1260,2600],e:[500,1900,2600],i:[310,2250,2950],y:[360,1380,2400],o:[490,880,2500],u:[340,820,2400],E:[540,1480,2500],A:[700,1220,2550]};
    const soz=(hece,f0,g=1)=>{const T=hece.reduce((a,h)=>a+h[2],0),fx=f=>2*Math.sin(3.1416*Math.min(f,sr/7)/sr);return mk(T+.06,(x,n)=>{let ph=0,b1=0,v1=0,b2=0,v2=0,b3=0,v3=0,nb=0,A=0,N=0,F=UN[hece[0][1]].slice(),k=0,s0=0,jt=0;const ks=1-Math.exp(-1/(sr*.016)),ka=1-Math.exp(-1/(sr*.007));for(let i=0;i<n;i++){const t=i/sr;while(k<hece.length-1&&t>=s0+hece[k][2]){s0+=hece[k][2];k++;}const [c,u,d]=hece[k],q=(t-s0)/d,U=UN[u];for(let j=0;j<3;j++)F[j]+=(U[j]-F[j])*ks;
        const on=q<.26;let av=q>.90?.25:1,an=.05;if(on&&c){if(c==='s'||c==='c'||c==='h'){av=c==='h'?.25:0;an=c==='h'?.3:.75;}else if('tdkgb'.includes(c)){av=q<.17?('dgb'.includes(c)?.12:0):.7;an=q>.15?.55:0;}else av=.42;}if(t>T)av=an=0;A+=(av-A)*ka;N+=(an-N)*ka;
        jt+=(rnd()-jt)*.004;const f=f0*(1+.20*Math.sin(3.1416*Math.min(1,t/T))-.20*t/T+jt*.5);ph=(ph+f/sr)%1;const gl=ph<.38?1-ph*1.4:-.42+ph*.1,w=rnd();nb+=(w-nb)*.35;const s=gl*A+(w-nb)*N*.55+w*A*.10;
        const a1=fx(F[0]),a2=fx(F[1]),a3=fx(F[2]);v1+=(s-b1-v1*.17)*a1;b1+=v1*a1;v2+=(s-b2-v2*.11)*a2;b2+=v2*a2;v3+=(s-b3-v3*.10)*a3;b3+=v3*a3;x[i]=Math.tanh((b1*.42+v2*.34+v3*.22+(w-nb)*N*.5)*g)*.8;}const m=x.reduce((a,v)=>Math.max(a,Math.abs(v)),0)||1;for(let i=0;i<n;i++)x[i]*=.92/m;});};
    // 'Silahını at!' · 'Yere yat! Hemen!' · 'Drop the gun!' · 'Get on the ground!'
    this.b.bagir_tr=[soz([['s','i',.13],['l','a',.17],['h','y',.12],['n','y',.13],['','a',.30],['t','a',.05]],188,2.4),soz([['y','e',.15],['r','e',.12],['y','a',.24],['t','a',.10],['h','e',.13],['m','e',.26]],182,2.4)];
    this.b.bagir_en=[soz([['d','o',.24],['b','E',.10],['g','A',.34],['n','A',.06]],186,2.4),soz([['g','e',.15],['','o',.13],['n','E',.09],['g','a',.32],['d','u',.06]],180,2.4)];
    this.b.yalvar_tr=[soz([['t','a',.10],['m','a',.13],['t','a',.10],['m','a',.16],['','a',.10],['t','e',.10],['s','e',.10],['t','e',.10],['m','e',.18]],148,1.5)];
    this.b.yalvar_en=[soz([['','o',.12],['k','e',.16],['','o',.10],['k','e',.16],['d','o',.16],['s','u',.24]],148,1.5)];
    this.setRoom('gunduz');
  }
  metal(d,F,k,g,n=0){return this.mk(d,(x,N,sr)=>{let l=0;const p=F.map(()=>Math.random()*6);for(let i=0;i<N;i++){const t=i/sr;let s=0;F.forEach((f,q)=>s+=Math.sin(6.283*f*t+p[q])*Math.exp(-t*(k+q*16))/(1+q*.5));l+=(rnd()-l)*.5;x[i]=(s*.30+l*Math.exp(-t*k*1.5)*(.7+n*.6)+(n&&t>.05?l*.5*Math.exp(-(t-.05)*k*1.4):0))*g*.75;}});}
  setRoom(a){if(!this.ok)return;const C=this.c,sr=C.sampleRate;const P={gunduz:[1.5,3.4,.40],otopark:[3.2,1.7,.26],gece:[.7,7.2,.30]}[a]||[1.4,3.5,.4];const n=P[0]*sr|0,b=C.createBuffer(2,n,sr);for(let c=0;c<2;c++){const x=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){const t=i/sr;l+=(rnd()-l)*(P[2]*Math.exp(-t*1.1)+.03);x[i]=l*Math.exp(-t*P[1])*(t<.012?.2:1);}for(let k=0;k<9;k++){const i=(.008+Math.random()*.075)*sr|0;x[i]+=(Math.random()<.5?-1:1)*(.7-k*.06);}}this.rev.buffer=b;
    for(const s of this.amb||[])s.stop();this.amb=[];const lp=(buf,g,r=1)=>{const s=C.createBufferSource();s.buffer=buf;s.loop=true;s.playbackRate.value=r;const v=C.createGain();v.gain.value=g;s.connect(v);v.connect(this.in);s.start();this.amb.push(s);};
    if(a==='gunduz')lp(this.b.wind,.55);else if(a==='otopark'){lp(this.b.hum,.10);lp(this.b.wind,.22,.6);}else{lp(this.b.hum,.028);lp(this.b.wind,.16,.8);}this.room=a;}
  listener(p,f){if(!this.ok)return;const l=this.c.listener;this.lpz=p;if(l.positionX){l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=p.z;l.forwardX.value=f.x;l.forwardY.value=f.y;l.forwardZ.value=f.z;l.upX.value=0;l.upY.value=1;l.upZ.value=0;}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(f.x,f.y,f.z,0,1,0);}}
  play(b,{g=1,r=1,p=null,rv=.25,occ=0,d=0,ref=2.2,i=-1}={}){if(!this.ok)return;let B=this.b[b];if(Array.isArray(B))B=B[i>=0?i:Math.random()*B.length|0];const C=this.c,s=C.createBufferSource();s.buffer=B;s.playbackRate.value=r*(.97+Math.random()*.06);const v=C.createGain();v.gain.value=g;let o=s;if(occ>0){const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=6000-5200*occ;o.connect(f);o=f;}o.connect(v);
    if(p){const n=C.createPanner();n.panningModel='HRTF';n.distanceModel='inverse';n.refDistance=ref;n.rolloffFactor=1.1;if(n.positionX){n.positionX.value=p.x;n.positionY.value=p.y;n.positionZ.value=p.z;}else n.setPosition(p.x,p.y,p.z);v.connect(n);n.connect(this.in);}else v.connect(this.in);
    if(rv>0){const w=C.createGain();const ds=p&&this.lpz?Math.min(1,3.5/(1+p.distanceTo(this.lpz)*.35)):1;w.gain.value=rv*ds;v.connect(w);w.connect(this.rev);}s.start(C.currentTime+d);return s;}
  shot(t,p=null,occ=0){if(!this.ok)return;if(p){this.play(t,{g:1.5,p,rv:1.1,occ,ref:5});this.play('tail',{g:.55,p,rv:.3,occ:occ*.6,ref:8});}else{this.play(t,{g:t==='shotgun'?1.5:1.25,rv:.85});this.play('tail',{g:t==='shotgun'?.9:.6,rv:.2});this.deafen(t==='shotgun'?.075:.032);}}
  deafen(k){this.df=Math.min(1,(this.df||0)+k);}
  tick(dt,hurt=0){if(!this.ok)return;this.df=Math.max(0,(this.df||0)-dt*.11);const d=Math.max(this.df,hurt*.8),t=this.c.currentTime;this.lp.frequency.setTargetAtTime(19000*Math.pow(.045,d),t,.08);this.ringG.gain.setTargetAtTime(Math.max(0,d-.22)*.030,t,.15);}
  setVol(v){this.vol=v;if(this.ok)this.master.gain.value=v*.8;}
}
