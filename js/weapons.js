// Silahlar: gerçek modeller, kemikli kollar, tutuş/geri tepme/şarjör animasyonları
// Silah uzayı: kök = tetiğin hemen arkası, namlu -z, yukarı +y
import * as THREE from 'three';
import {Builder} from './geo.js';
import {L} from './textures.js';
import {geo,tex,part as cut} from './models.js';
import {ArmRig,mixP} from './arms.js';
import {GRIP} from './grips.js';
const ST=(k=.11,w=1)=>({l:L.STEEL,t:[k,k,k*1.03],e:w}),PO=(k=.055)=>({l:L.RUBBER,t:[k,k,k*1.05],e:0}),WD=(a=1)=>({l:L.WOOD,t:[.30*a,.29*a,.27*a],e:0});
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

function creased(g,ang=.72){ // yumuşak normaller
  const p=g.attributes.position,n=p.count,fn=[],map=new Map(),a=V(),b=V(),c=V();for(let i=0;i<n;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);const q=b.clone().sub(a).cross(c.clone().sub(a));const ar=q.length();q.normalize();q.ar=ar;for(let k=0;k<3;k++){fn.push(q);const key=[p.getX(i+k),p.getY(i+k),p.getZ(i+k)].map(v=>Math.round(v*2e4)).join();(map.get(key)||map.set(key,[]).get(key)).push(q);}}
  const N=[];for(let i=0;i<n;i++){const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*2e4)).join();const s=V();for(const q of map.get(key))if(q.dot(fn[i])>ang)s.addScaledVector(q,q.ar);s.normalize();N.push(s.x,s.y,s.z);}return N;}
// yan silüet [z,y] -> kalınlık
function ext(b,pts,th,o={},bv=.0016,x=0,holes=[]){
  const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));for(const h of holes)sh.holes.push(new THREE.Path(h.map(p=>new THREE.Vector2(p[0],p[1]))));
  let g=new THREE.ExtrudeGeometry(sh,{depth:Math.max(.0004,th-2*bv),bevelEnabled:bv>0,bevelThickness:bv,bevelSize:bv,bevelOffset:-bv,bevelSegments:2,steps:1,curveSegments:6});if(g.index)g=g.toNonIndexed();
  const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getZ(i)-th/2+bv+x,p.getY(i),p.getX(i));const N=creased(g).map(v=>-v);(b.X=b.X||[]).push({P:p.array,N,o});
}
const arc=(cx,cy,r,a0,a1,n)=>[...Array(n+1)].map((_,i)=>{const a=a0+(a1-a0)*i/n;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r];});
export function toDyn(b){ // Builder -> hareketli ağ
  const P=b.P.slice(),N=b.N.slice(),T=b.T.slice(),La=[],I=[];for(let i=0;i<P.length/3;i++)La.push(b.K[i*4]);
  const tri=(i,j,k)=>{const a=V(P[i*3],P[i*3+1],P[i*3+2]),u=V(P[j*3],P[j*3+1],P[j*3+2]).sub(a),v=V(P[k*3],P[k*3+1],P[k*3+2]).sub(a).applyMatrix3(new THREE.Matrix3());u.cross(v);if(u.lengthSq()<1e-18)return;const d=u.x*(N[i*3]+N[j*3]+N[k*3])+u.y*(N[i*3+1]+N[j*3+1]+N[k*3+1])+u.z*(N[i*3+2]+N[j*3+2]+N[k*3+2]);if(d>=0)I.push(i,j,k);else I.push(i,k,j);};
  for(const c of b.C)for(let j=0;j<c.nv-1;j++)for(let i=0;i<c.nu-1;i++){const a=c.v0+j*c.nu+i;tri(a,a+1,a+c.nu);tri(a+1,a+c.nu+1,a+c.nu);}
  for(const x of b.X||[]){const v0=P.length/3;for(let i=0;i<x.P.length/3;i++){P.push(x.P[i*3],x.P[i*3+1],x.P[i*3+2]);N.push(x.N[i*3],x.N[i*3+1],x.N[i*3+2]);T.push(...(x.o.t||[1,1,1]),x.o.e||0);La.push(x.o.l||0);}for(let i=0;i<x.P.length/3;i+=3)tri(v0+i,v0+i+1,v0+i+2);}
  for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('tint',new THREE.Float32BufferAttribute(T,4));g.setAttribute('layer',new THREE.Float32BufferAttribute(La,1));g.setIndex(I);g.computeBoundingSphere();return g;
}
const part=f=>{const b=new Builder(7);f(b);return toDyn(b);};
const zcyl=(b,z0,z1,r0,r1,y,x,o,sg=16)=>b.at(x,y,z0,0,()=>b.cyl(0,0,0,r0,r1,Math.abs(z1-z0),sg,o),-Math.PI/2); // z0'dan ileri (-z)
const rail=(b,z0,z1,y,o)=>{b.box(0,y-.002,(z0+z1)/2,.0155,.004,Math.abs(z1-z0),{...o,b:.0008});for(let z=z0-.004;z>z1+.004;z-=.0101)b.box(0,y+.0024,z,.0212,.0046,.0052,{...o,b:.0009});};
const light=(b,x,y,z)=>{const o=ST(.075);b.at(x,y,z,0,()=>{b.at(0,0,0,0,()=>b.lathe([[0,0],[.0125,0],[.0125,.052],[.0165,.064],[.0165,.092],[.0150,.0935],[.0138,.090],[0,.089]],18,o),-Math.PI/2);b.box(0,0,-.03,.027,.010,.02,{...o,b:.001});});b.at(x,y,z-.0893,0,()=>b.cyl(0,0,0,.0134,.0134,.0006,16,{l:L.STEEL,t:[1.6,1.6,1.7],b:0}),-Math.PI/2);};

// küçük aparatlar (fener, kırmızı nokta) — kodla
const EK={
  ak:b=>{light(b,-.0315,.0300,-.300);b.at(-.0185,.0300,-.318,0,()=>b.box(0,0,0,.018,.018,.022,{...ST(.05,.2),b:.002}));},
  m4:b=>{light(b,-.0430,.0625,-.275);b.box(-.0335,.0625,-.295,.010,.018,.030,{...ST(.05,.2),b:.0015});
    // kırmızı nokta: tüp gövde
    const S={l:L.RUBBER,t:[.075,.075,.08],e:.12},y=.1275,z=-.030;b.box(0,.0965,z-.010,.0300,.0090,.046,{...S,b:.0016});b.box(0,.1045,z-.010,.0210,.0100,.038,{...S,b:.0016});for(const s of [-1,1])b.at(s*.0150,.0965,z-.010,0,()=>b.cyl(0,0,0,.0048,.0044,.0046,14,{...ST(.10,.4),b:.0006}),0,s>0?-Math.PI/2:Math.PI/2);
    b.at(0,y,z+.024,0,()=>{b.lathe([[.0158,.0005],[.0190,.0005],[.0200,.002],[.0200,.012],[.0182,.0145],[.0176,.030],[.0176,.044],[.0186,.047],[.0205,.049],[.0205,.066],[.0196,.068],[.0160,.068]],32,S);b.lathe([[.0160,.068],[.0156,.060],[.0156,.008],[.0158,.0005]],32,{...ST(.012,0)});},-Math.PI/2);
    b.at(0,y+.0165,z-.012,0,()=>b.lathe([[.0085,0],[.0085,.004],[.0078,.0055],[.0078,.0090],[.0070,.0098],[0,.0098]],18,S));b.at(.0165,y,z-.012,0,()=>b.lathe([[.0092,0],[.0092,.0045],[.0084,.0055],[.0084,.0125],[.0076,.0132],[0,.0132]],20,S),0,-Math.PI/2);for(let i=0;i<14;i++){const a=i/14*Math.PI*2;b.at(.0255,y+Math.cos(a)*.0083,z-.012+Math.sin(a)*.0083,0,()=>b.box(0,0,0,.0062,.0011,.0011,{...S,b:.0002}));}},
  pompali:b=>{light(b,-.0270,.0400,-.520);b.box(-.0165,.0400,-.540,.014,.016,.020,{...ST(.05,.2),b:.001});b.cyl(0,.0762,-.655,.0022,.0019,.0052,10,{l:L.STEEL,t:[1.1,.8,.35],b:.0004});b.box(0,.0772,.0,.0165,.0050,.010,{...ST(.05,.2),b:.0008});for(const s of [-1,1])b.box(s*.0060,.0815,.0,.0042,.0050,.008,{...ST(.05,.2),b:.0006});},
};
export const GUNS={
  ak:{ad:'KR-47',ton:.78,cal:'7.62×39',mag:30,res:90,rpm:600,auto:true,dmg:46,vel:715,pen:.36,muzzle:[0,.0445,-.600],eject:[.028,.062,-.115],sight:[.0915,.34],hip:[.092,-.168,-.315],light:[-.0315,.030,-.40],laser:[-.018,.046,-.33],fore:[0,.034,-.250],r:.0235,trav:.078,
    kick:{z:2.5,p:7.8,y:3.0,r:7,climb:.0145,side:.0085,cam:1.15},k:[230,17],kr:[170,14],spread:.0016,snd:'ak',reload:2.9},
  m4:{ad:'M-15',cal:'5.56×45',mag:30,res:90,rpm:780,auto:true,dmg:36,vel:900,pen:.24,muzzle:[0,.0630,-.570],eject:[.028,.066,-.072],sight:[.1275,.30],hip:[.090,-.188,-.315],light:[-.043,.0625,-.375],laser:[.034,.0625,-.32],fore:[0,.0625,-.235],r:.031,dot:[0,.1275,-.052],trav:.055,
    kick:{z:1.7,p:4.8,y:2.1,r:4.6,climb:.0092,side:.0052,cam:.85},k:[270,19],kr:[210,17],spread:.0010,snd:'m4',reload:2.55},
  tabanca:{ad:'PX-38',cal:'9×19',mag:8,res:56,rpm:430,auto:false,dmg:34,vel:360,pen:.09,muzzle:[0,.0375,-.132],eject:[.012,.052,-.015],sight:[.0535,.47],hip:[.050,-.130,-.420],light:[0,.0375,-.130],laser:[0,.020,-.080],support:true,fore:[0,0,0],r:.02,trav:.034,
    kick:{z:1.5,p:13.5,y:3.6,r:6,climb:.0125,side:.006,cam:.75},k:[260,17],kr:[165,13.5],spread:.0022,snd:'pistol',reload:1.95},
  pompali:{ad:'SG-12',cal:'12 kalibre',mag:7,res:28,rpm:66,auto:false,dmg:15,pellets:9,vel:400,pen:.05,muzzle:[0,.0605,-.685],eject:[.024,.056,-.115],sight:[.0845,.36],hip:[.092,-.165,-.275],light:[-.027,.040,-.62],laser:[-.015,.030,-.55],fore:[0,.024,-.380],r:.0225,pump:true,trav:.060,
    kick:{z:4.2,p:19,y:4.5,r:11,climb:.030,side:.013,cam:2.1},k:[150,13.5],kr:[110,11],spread:.021,snd:'shotgun',reload:.62},
};
const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const keys=(K,t)=>{let i=0;while(i<K.length-1&&t>K[i+1][0])i++;if(i>=K.length-1)return K.at(-1).slice(1);const a=K[i],b=K[i+1],s=sm((t-a[0])/(b[0]-a[0]));return a.slice(1).map((v,k)=>v+(b[k+1]-v)*s);};

const m4x=()=>new THREE.Matrix4(),RX=new THREE.Euler(),_q=new THREE.Quaternion(),_s=V(1,1,1);
const mixM=(A,B,t)=>{if(t<=0)return A.clone();if(t>=1)return B.clone();const p=V(),q=new THREE.Quaternion(),s=V(),p2=V(),q2=new THREE.Quaternion();A.decompose(p,q,s);B.decompose(p2,q2,s);return m4x().compose(p.lerp(p2,t),q.slerp(q2,t),_s);};
export class ViewModel{
  // ortak model ve doku verisi (oyun başlamadan yüklenir)
  static async load(G,prog){if(this.D)return;const D={g:{},t:{}};let n=0;const st=()=>prog&&prog(++n/9);await Promise.all([...Object.keys(GUNS).flatMap(id=>[geo('silah-'+id).then(x=>{D.g[id]=x;st();}),tex(G,'silah-'+id).then(x=>{D.t[id]=x;st();})]),Promise.all([geo('kol'),tex(G,'kol')]).then(([a,b])=>{D.kg=a;D.kt=b;st();})]);this.D=D;}
  constructor(gfx){this.g=gfx;this.mat=gfx.dynMat(false);this.mat.uniforms.vm.value=1;this.amb=this.mat.uniforms.amb.value;this.root=new THREE.Group();gfx.sView.add(this.root);this.guns={};this.pos=V(0,0,0);this.vp=V();this.vr=V();this.pr=V();this.rr=V();this.aim=0;this.t=0;this.bolt=0;this.low=0;
    this.reticle=new THREE.Mesh(new THREE.CircleGeometry(.0158,32),new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{f:{value:V()},on:{value:1},ev:{value:1}},
      vertexShader:`in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 w;out vec2 q;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;q=position.xy/.0158;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:`precision highp float;in vec3 w;in vec2 q;out vec4 o;uniform vec3 f,cameraPosition;uniform float on,ev;void main(){vec3 d=normalize(w-cameraPosition);float a=acos(clamp(dot(d,f),-1.,1.));float k=smoothstep(.0050,.0022,a)+.05*exp(-a*a*1e4);k*=on;float r=dot(q,q),e=smoothstep(.72,1.,r);vec3 tint=mix(vec3(.05,.10,.13),vec3(.16,.07,.05),smoothstep(-.6,.9,q.y))*.05;o=vec4(vec3(1.,.040,.018)*k*ev*2.4+tint*ev,.12+.55*e+.33*min(1.,k*1.2));}`}));}
  init(){const D=ViewModel.D,sh=(m)=>{m.uniforms.amb=this.mat.uniforms.amb;m.uniforms.pk=this.mat.uniforms.pk;m.uniforms.vm.value=1;return m;};this.arm={};for(const s of ['R','L']){const mt=sh(this.g.texMat(D.kt,2,true)),me=new THREE.Mesh(cut(D.kg,[s]),mt);me.frustumCulled=false;me.visible=false;this.root.add(me);const rig=new ArmRig(D.kg.H.arm[s],s);rig.out=mt.uniforms.bones.value;this.arm[s]={me,rig};}
    for(const id in GUNS)this.build(id,sh);}
  build(id,sh){const D=GUNS[id],S=ViewModel.D,g=S.g[id],mt=sh(this.g.texMat(S.t[id],0,false)),G=new THREE.Group(),o={G,D,mt};if(D.ton)mt.uniforms.tints.value[0].setScalar(D.ton);const add=(n)=>{const l=n.filter(k=>g.H.parts[k]);if(!l.length)return null;const k=new THREE.Mesh(cut(g,l),mt);k.frustumCulled=false;G.add(k);return k;};
    o.body=add(['govde','kapak','gez']);o.bolt=add(['surgu']);o.mag=add(['sarjor']);o.pump=add(['pompa']);o.trig=add(['tetik']);o.ham=add(['horoz']);o.ch=add(['kurma']);if(EK[id]){o.ek=new THREE.Mesh(part(EK[id]),this.mat);o.ek.frustumCulled=false;G.add(o.ek);}
    const R=GRIP[id],hm=(s,q)=>this.arm[s].rig.hand(V(...q.p),V(...q.F),V(...q.D));o.hr=hm('R',R.r);o.hl=hm('L',R.l);o.hm=R.m?hm('L',R.m):null;o.gr=R;
    if(D.dot){const r=this.reticle;r.position.set(...D.dot);G.add(r);}this.root.add(G);G.visible=false;this.guns[id]=o;}
  equip(id){if(this.cur)this.cur.G.visible=false;this.cur=this.guns[id];this.id=id;this.cur.G.visible=this.arm.R.me.visible=this.arm.L.me.visible=true;this.low=1;this.vp.set(0,0,0);this.vr.set(0,0,0);this.pr.set(0,0,0);this.rr.set(0,0,0);this.rl=null;}
  kick(rnd){const k=this.cur.D.kick,a=1-.42*this.aim;this.vp.z+=k.z*a*(.9+.2*rnd());this.vp.y+=k.z*.16*a;this.vp.x+=(rnd()-.5)*k.z*.10;this.vr.x+=k.p*a*(.85+.3*rnd());this.vr.y+=(rnd()-.45)*k.y*2*a;this.vr.z+=(rnd()-.5)*k.r*2*a;this.bolt=1;this.tr=1;this.heat=Math.min(1,(this.heat||0)+.035);}
  startReload(kind){this.rl={t:0,kind,done:false,d:this.cur.D.reload};}
  // yo/po: silahın kameraya göre sapması; st: {bob,ads,sprint,wall,lean,moving,...}
  update(dt,cam,yo,po,st){
    const c=this.cur,D=c.D,G=c.G;this.t+=dt;const n=Math.max(1,Math.ceil(dt/.004)),h=dt/n;
    for(let i=0;i<n;i++){for(const [p,v,K] of [[this.pr,this.vp,D.k],[this.rr,this.vr,D.kr]]){v.x+=(-K[0]*p.x-K[1]*v.x)*h;v.y+=(-K[0]*p.y-K[1]*v.y)*h;v.z+=(-K[0]*p.z-K[1]*v.z)*h;p.x+=v.x*h;p.y+=v.y*h;p.z+=v.z*h;}}
    this.aim+=((st.ads?1:0)-this.aim)*(1-Math.exp(-dt*(st.ads?11:13)));const a=sm(this.aim);this.low+=(0-this.low)*(1-Math.exp(-dt*7));this.wall=(this.wall||0)+((st.wall||0)-(this.wall||0))*(1-Math.exp(-dt*12));this.spr=(this.spr||0)+((st.sprint?1:0)-(this.spr||0))*(1-Math.exp(-dt*8));this.bolt=Math.max(0,this.bolt-dt*(D.auto?22:15));this.tr=Math.max(0,(this.tr||0)-dt*9);this.heat=Math.max(0,(this.heat||0)-dt*.03);
    const T=this.t,w=1-a*.85,s=this.spr*(1-a);
    // konum
    const ads=[0,-D.sight[0],-D.sight[1]],hp=D.hip;const P=V(hp[0]+(ads[0]-hp[0])*a,hp[1]+(ads[1]-hp[1])*a,hp[2]+(ads[2]-hp[2])*a);
    const bx=st.bob.x*w,by=st.bob.y*w;P.x+=bx*.55+Math.sin(T*.9)*.0022*w;P.y+=by*.6+Math.sin(T*1.7)*.0026*(1-a*.8);
    let rx=.012*Math.sin(T*1.3)*w+by*.6,ry=.05*w*(D.support?.4:1)+bx*.7+.010*Math.sin(T*.8)*w,rz=-.05*w+bx*1.5+(st.lean||0)*-.15;
    // koşu: silah aşağı ve çapraz; duvara yakın: yukarı/geri; kuşanma
    P.x-=s*.03;P.y-=s*.05;P.z+=s*.05;rx-=s*.42;ry+=s*.62;rz+=s*.28;const wl=this.wall;P.z+=wl*.15;P.y-=wl*.06;rx+=wl*.62*(1-a*.3);ry+=wl*.22;P.y-=this.low*.30;rx-=this.low*.75;
    // sol el: tutuş <-> şarjör
    const g=c.gr;let Hl=c.hl.clone(),Pl=g.l.f,Hr=c.hr,Pr=g.r.f;if(c.mag){c.mag.visible=true;c.mag.matrixAutoUpdate=true;c.mag.position.set(0,0,0);c.mag.quaternion.identity();}if(c.ch)c.ch.position.z=0;let ev=null;
    if(this.rl){const R=this.rl;const pt=R.t;R.t+=dt/R.d;const t=R.t;const cross=x=>pt<x&&t>=x;
      if(D.pump){const q=Math.sin(Math.min(1,t)*Math.PI);rx+=q*.22;rz+=q*.42;P.y+=q*.02;const k=keys([[0,0,0,0,0],[.30,.0,-.15,.25,.8],[.62,.0,-.060,.27,.9],[.72,.0,-.035,.25,.9],[1,0,0,0,0]],t);Hl.premultiply(m4x().makeTranslation(k[0],k[1],k[2]));Pl=mixP(Pl,g.x||Pl,k[3]);if(cross(.68))ev='shell';}
      else{const k=keys([[0,0,0,0,0,0,0],[.13,1,0,0,0,0,0],[.18,1,0,0,0,0,0],[.22,1,0,-.03,0,.05,0],[.33,1,-.10,-.36,.16,.5,.4],[.50,1,-.09,-.35,.15,.5,.4],[.63,1,0,-.055,.012,.10,0],[.69,1,0,0,0,0,0],[.74,.9,0,.004,0,0,0],[.84,.25,-.02,-.02,.02,0,0],[1,0,0,0,0,0,0]],t);
        const Of=m4x().makeRotationFromEuler(RX.set(k[4]*-.8,0,k[5]*.6));Of.setPosition(k[1],k[2],k[3]);const pv=V(...g.m.p);const O=m4x().makeTranslation(pv.x,pv.y,pv.z).multiply(Of).multiply(m4x().makeTranslation(-pv.x,-pv.y,-pv.z));
        const Hm=O.clone().multiply(c.hm);Hl=mixM(c.hl,Hm,k[0]);Pl=mixP(g.l.f,g.m.f,Math.min(1,k[0]*1.1));if(k[0]>.05&&k[0]<.95){const o=Math.sin(k[0]*Math.PI);Hl.premultiply(m4x().makeTranslation(-.035*o,-.035*o,.01*o));Pl=Pl.map((f,i)=>f.map((v,j)=>i&&j?v*(1-.45*o):v));}
        const q=keys([[0,0,0,0,0],[.12,.20,.10,-.38,.02],[.30,.30,.16,-.50,.03],[.62,.26,.14,-.46,.03],[.69,.34,.13,-.42,.045],[.76,.16,.05,-.22,.01],[.85,.10,-.05,.12,.0],[1,0,0,0,0]],t);const m=1-a*.2;rx+=q[0]*m;ry+=q[1]*m;rz+=q[2]*m;P.y+=q[3];P.x-=q[0]*.10;
        // şarjör elde
        if(t>.18&&t<.69){O.decompose(c.mag.position,c.mag.quaternion,_s);_s.set(1,1,1);if(t>.36&&t<.47)c.mag.visible=false;}
        if(cross(.18))ev='magout';if(cross(.685))ev='magin';if(cross(.82)&&R.kind==='empty')ev='rack';if(t>.80&&t<.90&&R.kind==='empty'){const z=Math.sin((t-.80)/.10*Math.PI);this.bolt=Math.max(this.bolt,z);if(c.ch)c.ch.position.z=z*.06;}}
      if(t>=1){this.rl=null;ev='done';}}
    if(this.pumpT!==undefined&&this.pumpT<1){const pt=this.pumpT;this.pumpT+=dt/.46;const q=Math.sin(Math.min(1,Math.max(0,this.pumpT))*Math.PI);if(c.pump){c.pump.position.z=q*.085;Hl.premultiply(m4x().makeTranslation(0,0,q*.085));}this.bolt=Math.max(this.bolt,q);rx+=q*.05;rz-=q*.07;P.z+=q*.012;if(pt<.02&&this.pumpT>=.02)ev=ev||'pumpback';if(pt<.5&&this.pumpT>=.5)ev=ev||'pumpfwd';}else if(c.pump)c.pump.position.z=0;
    // sapma: omuz çevresinde dönme
    const E=new THREE.Euler(po,yo,0,'YXZ');P.applyEuler(E);
    P.x+=this.pr.x*.03;P.y+=this.pr.y*.04;P.z+=Math.min(.075,this.pr.z*.55);
    rx+=this.rr.x*.105;ry+=this.rr.y*.05;rz+=this.rr.z*.055;
    this.root.position.copy(cam.position);this.root.quaternion.copy(cam.quaternion);G.position.copy(P);G.quaternion.setFromEuler(E).multiply(_q.setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')));
    let bz=this.bolt*D.trav;if(st.empty&&!this.rl&&D===GUNS.tabanca)bz=.032;if(c.bolt)c.bolt.position.z=bz;if(c.trig){const q=this.tr*.20;c.trig.rotation.x=-q;c.trig.position.set(0,.012*(1-Math.cos(q)),.012*Math.sin(q));}if(c.ham){const q=Math.min(1,bz/.03);c.ham.position.y=0;}
    this.root.updateMatrixWorld(true);
    // kollar (kamera uzayı)
    G.updateMatrix();const A=this.arm,lo=this.low;Hr=G.matrix.clone().multiply(Hr);Hl.premultiply(G.matrix);if(this.tr>0)Pr=Pr.map((f,i)=>i===1?[f[0],f[1],f[2]+this.tr*.10,f[3]+this.tr*.12]:f);
    const sy=-.15-lo*.12-(D.support?.34:.06)*a-(D.support?.10:0);A.R.rig.solve(V(.215+bx*.4,sy,.10+a*.02),Hr,V(.62,-.78,.10),Pr);A.L.rig.solve(V(-.215+bx*.4,sy,D.support?.08:.03),Hl,V(-.55,-.83,.05),Pl);
    if(D.dot){this.reticle.material.uniforms.f.value.set(0,0,-1).applyQuaternion(G.getWorldQuaternion(new THREE.Quaternion()));this.reticle.material.uniforms.ev.value=st.ev||1;}
    return ev;
  }
  world(p,out=V()){return out.set(...p).applyMatrix4(this.cur.G.matrixWorld);}
  dir(out=V()){return out.set(0,0,-1).transformDirection(this.cur.G.matrixWorld);}
}
export const casing=()=>({p:part(b=>{b.at(0,0,0,0,()=>b.lathe([[0,-.0195],[.0056,-.0195],[.0056,-.017],[.0048,-.0165],[.0056,-.0155],[.0052,.009],[.0038,.0125],[.0038,.0195],[.003,.0195],[.003,.01],[0,.01]],10,{l:L.STEEL,t:[1.55,1.08,.46],e:0}));}),s:part(b=>{b.lathe([[0,-.032],[.0108,-.032],[.0104,-.018],[0,-.0179]],10,{l:L.STEEL,t:[1.5,1.05,.45]});b.lathe([[.0101,-.018],[.0101,.032],[.0088,.032],[.0088,-.016]],10,{l:L.RUBBER,t:[.75,.06,.04]});})});
