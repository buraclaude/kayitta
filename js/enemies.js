// Düşmanlar: yürüyüş/nişan pozu, algı, taktik, isabet bölgeleri, ragdoll
import * as THREE from 'three';
import {boneMatrices,armOffsets,rest,ik,LEN,JN,Ragdoll} from './rig.js';
import {GUNS} from './weapons.js';
import {geo,tex,part} from './models.js';
import {ArmRig} from './arms.js';
import {GRIP} from './grips.js';
import {L} from './textures.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=(a,b)=>a+(b-a)*Math.random(),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),pick=a=>a[Math.random()*a.length|0];
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
const UP=V(0,1,0);
const ZONES=[['head','top',.105,'bas'],['neck','head',.075,'bas'],['spine','neck',.165,'govde'],['pelvis','spine',.155,'govde'],['shL','elL',.06,'uzuv'],['elL','wrL',.05,'uzuv'],['shR','elR',.06,'uzuv'],['elR','wrR',.05,'uzuv'],['hiL','knL',.09,'uzuv'],['knL','anL',.07,'uzuv'],['hiR','knR',.09,'uzuv'],['knR','anR',.07,'uzuv']];
const OUTFIT=[ // askeri: üniforma, yelek   |   sivil: gömlek, pantolon
  [[[.085,.090,.062],[.045,.048,.036]],[[.060,.062,.066],[.036,.037,.040]],[[.135,.112,.080],[.095,.078,.054]],[[.070,.078,.052],[.100,.084,.058]],[[.105,.100,.088],[.050,.050,.046]],[[.050,.056,.070],[.030,.032,.036]]],
  [[[.120,.040,.034],[.045,.058,.090]],[[.055,.075,.110],[.090,.080,.064]],[[.095,.098,.102],[.036,.042,.056]],[[.070,.080,.052],[.050,.060,.085]],[[.150,.140,.120],[.045,.046,.050]],[[.040,.042,.046],[.060,.075,.110]]]];
const KIM=['insan-1','insan-2','insan-3'];
// Serbest el pozları, gövde çerçevesinde (x sağ, y yukarı, z ileri; kök boyun). p avuç merkezi, F parmak yönü, D avucun baktığı yön, k dirsek yönü; q: sağ 1, sol -1
const EL={
  kaldir:q=>({p:[q*.335,.27,.13],F:[q*.16,1,.02],D:[-q*.22,.04,1],k:[q*.75,-1,-.05]}),
  ense:q=>({p:[q*.050,.135,-.118],F:[-q*.93,.36,-.06],D:[0,.02,1],k:[q*1,.12,.25]}),
  arka:q=>({p:[q*.030,-.505,-.165],F:[-q*.42,-.90,.05],D:[q*.12,-.10,-1],k:[q*.72,.05,-.75]})};
const elQ=(F,D)=>{const f=V(...F).normalize(),d=V(...D);d.addScaledVector(f,-d.dot(f)).normalize();return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f,d,f.clone().cross(d)));};
const sm=x=>{x=cl(x,0,1);return x*x*(3-2*x);};
export class Bodies{ // paylaşılan geometriler ve dokular
  static async load(G,progress){if(this.g)return;let n=0;const st=()=>progress&&progress(++n/9);this.g=[];this.s=[];this.t=[];this.gun={};this.gt={};await Promise.all([...KIM.map(async(k,i)=>{const [g,t]=await Promise.all([geo(k).then(x=>{st();return x;}),tex(G,k).then(x=>{st();return x;})]);this.g[i]=part(g,['a']);this.s[i]=part(g,['golge']);this.t[i]=t;if(i===0)this.arm={R:new ArmRig(g.H.arm.R,'R'),L:new ArmRig(g.H.arm.L,'L')};}),...['ak','m4','tabanca'].map(async k=>{this.gun[k]=part(await geo('silah-'+k+'-d'));this.gt[k]=await tex(G,'silah-'+k);st();})]);
    this.hand={};for(const k of ['ak','m4','tabanca']){const h=(s,q)=>this.arm[s].hand(V(...q.p),V(...q.F),V(...q.D));this.hand[k]={R:h('R',GRIP[k].r),L:h('L',GRIP[k].l)};}}
}
export class Human{ // düşman ve oyuncunun gölgesi için ortak gövde
  constructor(G,v,gun,shadowOnly){this.G=G;this.P=rest();this.gunId=gun;this.D=GUNS[gun];this.bones=new Float32Array(19*16);this.ab={R:new Float32Array(19*16),L:new Float32Array(19*16)};const U={value:this.bones};
    this.dm=G.depthMat(U);this.sh=new THREE.Mesh(Bodies.s[v],this.dm);this.sh.frustumCulled=false;G.sShadow.add(this.sh);this.gs=new THREE.Mesh(Bodies.gun[gun],G.mDepth);this.gs.frustumCulled=false;G.sShadow.add(this.gs);
    this.dz=this.dzT=0;this.elK=0;this.poz=null;this.eg=this.egT=0;this.sn=this.snT=0;this.tit=0;
    if(!shadowOnly){this.mat=G.texMat(Bodies.t[v],1,true);this.mat.uniforms.bones=U;this.mesh=new THREE.Mesh(Bodies.g[v],this.mat);this.mesh.frustumCulled=false;G.sDyn.add(this.mesh);this.silahAg(gun);const o=pick(OUTFIT[v===2?1:0]);for(let i=0;i<2;i++)this.mat.uniforms.tints.value[i].set(...o[i]).multiplyScalar(4.5*R(.85,1.15));}
    this.pos=V();this.vel=V();this.yaw=0;this.hy=0;this.aimY=0;this.aimP=0;this.cr=0;this.crT=0;this.aimK=0;this.aimT=0;this.ph=R(0,6);this.mv=0;this.kick=0;this.rel=0;this.fl=V();this.flv=V();this.gq=new THREE.Quaternion();this.gp=V();this.t=R(0,20);}
  silahAg(gun){const G=this.G;this.gm=G.texMat(Bodies.gt[gun],0,false);this.gm.uniforms.amb=this.mat.uniforms.amb;this.gm.uniforms.pk=this.mat.uniforms.pk;if(this.D.ton)this.gm.uniforms.tints.value[0].setScalar(this.D.ton);this.gun=new THREE.Mesh(Bodies.gun[gun],this.gm);this.gun.frustumCulled=false;G.sDyn.add(this.gun);}
  // yere atılan silah orada kalır, elde yenisi belirir
  silahTak(gun){this.yerde=[this.gun,this.gs,this.gm];this.gunId=gun;this.D=GUNS[gun];this.silahAg(gun);this.gs=new THREE.Mesh(Bodies.gun[gun],this.G.mDepth);this.gs.frustumCulled=false;this.G.sShadow.add(this.gs);this.dropped=this.gone=false;}
  dispose(){const G=this.G;G.sShadow.remove(this.sh,this.gs);this.dm.dispose();if(this.mesh){G.sDyn.remove(this.mesh,this.gun);this.mat.dispose();this.gm.dispose();}if(this.yerde){G.sDyn.remove(this.yerde[0]);G.sShadow.remove(this.yerde[1]);this.yerde[2].dispose();}if(this.bag)G.sDyn.remove(...this.bag);}
  pose(dt){const P=this.P,sp=Math.hypot(this.vel.x,this.vel.z);this.t+=dt;this.cr+=(this.crT-this.cr)*(1-Math.exp(-dt*7));this.aimK+=(this.aimT-this.aimK)*(1-Math.exp(-dt*8));const mv=this.mv+=(cl(sp/1.2,0,1)-this.mv)*(1-Math.exp(-dt*9));const run=cl((sp-2.2)/1.6,0,1);
    this.dz+=cl(this.dzT-this.dz,-dt*1.1,dt*1.1);this.eg+=(this.egT-this.eg)*(1-Math.exp(-dt*5));this.sn+=(this.snT-this.sn)*(1-Math.exp(-dt*6));const w1=sm(this.dz*1.7),w2=sm(this.dz*1.7-.7),sn=this.sn,tt=this.tit?(Math.sin(this.t*27)*.6+Math.sin(this.t*41)*.4)*.006*this.tit:0;
    this.ph+=dt*sp*(4.1-run*.9);const ph=this.ph,cr=this.cr,ak=this.aimK;
    // kalça yönü: hareket ve nişana göre
    let want=this.aimY-.42*ak*(1-mv*.6);if(sp>.4){const my=Math.atan2(-this.vel.x,-this.vel.z);let d=wrap(my-this.aimY);if(Math.abs(d)>1.9)d=wrap(d+Math.PI);want=this.aimY+cl(d,-.9,.9)*(ak>.5?.55:.9);}this.hy+=wrap(want-this.hy)*(1-Math.exp(-dt*8));
    const hy=this.hy,ay=this.aimY,ap=this.aimP*ak+this.eg;const F=V(-Math.sin(hy),0,-Math.cos(hy)),Rt=V(Math.cos(hy),0,-Math.sin(hy)),ty=hy+wrap(ay-hy)*.82-.18*ak,TF=V(-Math.sin(ty),0,-Math.cos(ty)),TR=V(Math.cos(ty),0,-Math.sin(ty)),AF=V(-Math.sin(ay)*Math.cos(ap),Math.sin(ap),-Math.cos(ay)*Math.cos(ap)),AR=V(Math.cos(ay),0,-Math.sin(ay));
    this.flv.addScaledVector(this.fl,-150*dt).multiplyScalar(Math.exp(-dt*13));this.fl.addScaledVector(this.flv,dt);
    const bob=Math.cos(ph*2)*.018*mv*(1+run),br=Math.sin(this.t*1.7)*.004;const o=this.pos;
    P.pelvis.set(o.x,o.y+(.912-cr*.34-run*.04+bob)*(1-w1)+(.505-.075*sn)*w1,o.z).addScaledVector(F,-.10*sn*w1).addScaledVector(Rt,Math.sin(ph)*.018*mv).addScaledVector(this.fl,.35);
    const ln=.07+ak*.10+cr*.20+run*.20+sn*.62-w1*.05*(1-ak);const up1=UP.clone().addScaledVector(TF,ln*.7).addScaledVector(this.fl,.8).normalize(),up2=UP.clone().addScaledVector(TF,ln*1.3).addScaledVector(TR,.03*Math.sin(ph)*mv+tt).addScaledVector(this.fl,1.6).normalize();
    P.spine.copy(P.pelvis).addScaledVector(up1,.14);P.chest.copy(P.spine).addScaledVector(up2,.18+br);P.neck.copy(P.chest).addScaledVector(up2,.245).addScaledVector(TF,.004);
    const hu=UP.clone().addScaledVector(AF,.20+.12*ak-this.eg*.7+sn*.5).addScaledVector(TR,tt*2).addScaledVector(AR,.16*ak).addScaledVector(this.fl,1.2).normalize();P.head.copy(P.neck).addScaledVector(hu,.10).addScaledVector(AF,.016+.02*ak);P.top.copy(P.head).addScaledVector(hu,.20);this.face=AF.clone().setY(AF.y*.6).normalize();
    const lat=TR;P.shL.copy(P.chest).addScaledVector(lat,-.2104+.03*ak).addScaledVector(up2,.170).addScaledVector(TF,-.010+.06*ak);P.shR.copy(P.chest).addScaledVector(lat,.2104-.02*ak).addScaledVector(up2,.170).addScaledVector(TF,-.012-.02*ak);
    P.hiL.copy(P.pelvis).addScaledVector(Rt,-.0884).addScaledVector(up1,-.04);P.hiR.copy(P.pelvis).addScaledVector(Rt,.0884).addScaledVector(up1,-.04);
    // bacaklar
    const A=Math.min(.46,sp*.21+.06),vd=sp>.05?V(this.vel.x/sp,0,this.vel.z/sp):F;
    for(const s of ['L','R']){const q=s==='L'?-1:1;const u=(((ph/6.2832)+(q>0?.5:0))%1+1)%1;const du=.6-run*.16;let k,y=0;if(u<du)k=1-2*u/du;else{const w=(u-du)/(1-du);k=-1+2*(w*w*(3-2*w));y=Math.sin(w*3.1416)*(.10+.13*run);}
      const st=q<0?.17+.10*cr:-.15-.12*cr;const f=V(o.x,o.y,o.z).addScaledVector(Rt,q*(.115+.03*cr)*(1-.35*mv)).addScaledVector(F,st*(1-mv)*(.35+.65*ak)).addScaledVector(vd,k*A*mv);f.y=o.y+.1016+y*mv;if(cr>.5&&q>0&&mv<.3)f.y+=.05*(cr-.5);
      const w=q>0?w1:w2,yk=w1*(1-w2);if(w1>0){if(q<0)f.addScaledVector(F,.24*yk);const hp=P['hi'+s];f.lerp(_k.set(hp.x,o.y+.085,hp.z).addScaledVector(F,-.372+.10*sn).addScaledVector(Rt,q*.015),w);}
      ik(P['hi'+s],f,LEN.th,LEN.sh,F.clone().addScaledVector(Rt,q*(.12+.35*cr)*(1-w*.7)).addScaledVector(UP,q<0?.6*yk-.9*w:-.9*w),P['kn'+s],P['an'+s]);if(w>0)P['kn'+s].y=Math.max(P['kn'+s].y,o.y+.062);const lift=y*mv;P['to'+s].copy(P['an'+s]).addScaledVector(F.clone().addScaledVector(Rt,q*.16).normalize(),.123*(1-lift*1.2)).setY(Math.max(o.y+.022,P['an'+s].y-.0716-lift*.55+(k>0&&u<.12?.03*mv:0)));if(w>0)P['to'+s].lerp(_k.copy(P['an'+s]).addScaledVector(F,-.105).setY(o.y+.034),w);}
    // silah
    const yr=this.dropped?[this.gp.clone(),this.gq.clone()]:null; // yerdeki silahın yeri korunur
    const D=this.D,pis=this.gunId==='tabanca';const ld=TF.clone().multiplyScalar(run>.3?.55:.42).addScaledVector(UP,-.80).addScaledVector(TR,-.42).normalize();const qa=lookQ(AF,.0),ql=lookQ(ld,-.25);this.gq.copy(ql).slerp(qa,ak);if(this.rel>0){const w=Math.sin(Math.min(1,this.rel)*Math.PI);this.gq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.35*w,.15*w,-.45*w)));}
    const pa=pis?P.neck.clone().addScaledVector(AF,.47).addScaledVector(UP,.035).addScaledVector(AR,.02):P.shR.clone().addScaledVector(TR,-.055).addScaledVector(UP,.035).add(V(0,.004,-.342).applyQuaternion(this.gq));
    const pl=P.chest.clone().addScaledVector(TR,.10).addScaledVector(UP,-.10-.02*mv*Math.cos(ph*2)).addScaledVector(TF,.235);this.gp.copy(pl).lerp(pa,ak);this.kick*=Math.exp(-dt*16);this.gp.addScaledVector(AF,-this.kick*.03);
    // eller silahın üstünde: el matrisi silah uzayından gelir, dirsekler IK ile
    const G4=_g.compose(this.gp,this.gq,_one),H=Bodies.hand[this.gunId],A2=Bodies.arm;const hr=_h1.multiplyMatrices(G4,H.R),hl=_h2.multiplyMatrices(G4,H.L);
    if(this.rel>0){const w=Math.sin(Math.min(1,this.rel)*Math.PI);const off=P.pelvis.clone().addScaledVector(TR,-.16).addScaledVector(TF,.20).addScaledVector(UP,.12).sub(V().copy(A2.L.pc).applyMatrix4(hl)).multiplyScalar(w);hl.elements[12]+=off.x;hl.elements[13]+=off.y;hl.elements[14]+=off.z;}
    // serbest eller: hedef poz gövdeye göre yumuşatılır, silahtaki elle karışır
    if(this.poz||this.elK>0){this.elK=cl(this.elK+(this.poz?dt/.30:-dt/.32),0,1);const f2=TF.clone().addScaledVector(up2,-TF.dot(up2)).normalize(),r2=f2.clone().cross(up2).normalize();_b.makeBasis(r2,up2,f2.clone().negate());_bq.setFromRotationMatrix(_b);const e=this.elH||(this.elH={}),kk=1-Math.exp(-dt*6.5);
      if(this.poz)for(const s of ['R','L']){const t=EL[this.poz](s==='R'?1:-1),z=a=>[a[0],a[1],-a[2]],p=V(...z(t.p)),qq=elQ(z(t.F),z(t.D)),k=V(...z(t.k));if(!e[s])e[s]={p,q:qq,k};else{e[s].p.lerp(p,kk);e[s].q.slerp(qq,kk);e[s].k.lerp(k,kk);}}
      if(this.poz&&this.poz!=='arka')for(const s of ['L','R'])P['sh'+s].addScaledVector(up2,.022*this.elK);}
    for(const s of ['R','L']){const q=s==='R'?1:-1,rg=A2[s],h=s==='R'?hr:hl;const po=TR.clone().multiplyScalar(q*(.55+.25*ak)).addScaledVector(UP,-.92).addScaledVector(TF,-.30);
      if(this.elK>0){const e=this.elH[s],w=sm(this.elK);const p1=e.p.clone().applyMatrix4(_b).add(P.neck),q1=_bq.clone().multiply(e.q);const F1=V(1,0,0).applyQuaternion(q1),D1=V(0,1,0).applyQuaternion(q1);const h1=rg.hand(p1,F1,D1);if(w<1){const a=_e1.copy(rg.pc).applyMatrix4(h),b=new THREE.Quaternion().setFromRotationMatrix(_h3.extractRotation(h));b.slerp(_e2.setFromRotationMatrix(_h3.extractRotation(h1)),w);a.lerp(p1,w);h.makeRotationFromQuaternion(b);const c=_k.copy(rg.pc).applyMatrix4(h);h.setPosition(a.x-c.x,a.y-c.y,a.z-c.z);}else h.copy(h1);po.lerp(e.k.clone().applyQuaternion(_bq),w);}
      rg.solve(P['sh'+s],h,po,NOF,this.ab[s]);P['el'+s].copy(rg.E);P['wr'+s].copy(rg.wr).applyMatrix4(h);P['fi'+s].copy(rg.f[2][0]).applyMatrix4(h);const m=this.ab[s];P['sh'+s].copy(rg.sh).applyMatrix4(_h3.fromArray(m,0));}
    if(yr){this.gp.copy(yr[0]);this.gq.copy(yr[1]);}
  }
  skin(){boneMatrices(this.P,this.face,this.bones,this.off);if(!this.off){const B=this.bones,cp=(s,a,b)=>{for(let i=0;i<16;i++)B[b*16+i]=this.ab[s][a*16+i];};cp('L',0,5);cp('L',1,6);cp('L',2,17);cp('L',3,7);cp('R',0,8);cp('R',1,9);cp('R',2,18);cp('R',3,10);}this.dm.uniforms.bones.needsUpdate=true;for(const m of [this.gun,this.gs])if(m&&!this.dropped){m.position.copy(this.gp);m.quaternion.copy(this.gq);}if(this.bag)for(const m of this.bag){const w=this.P['wr'+m.s],e=this.P['el'+m.s];_k.copy(e).sub(w).normalize();m.position.copy(w).addScaledVector(_k,.012);m.quaternion.setFromUnitVectors(UP,_k);}}
  // plastik kelepçe: iki bilekte ince beyaz bant
  bagla(){if(this.bag)return;const G=this.G;if(!Human.bG){const g=Human.bG=new THREE.TorusGeometry(.034,.0036,6,20);g.rotateX(Math.PI/2);const n=g.attributes.position.count,t=new Float32Array(n*4),l=new Float32Array(n).fill(L.RUBBER);for(let i=0;i<n;i++)t.set([.62,.62,.58,0],i*4);g.setAttribute('tint',new THREE.BufferAttribute(t,4));g.setAttribute('layer',new THREE.BufferAttribute(l,1));}this.bag=['L','R'].map(s=>{const m=new THREE.Mesh(Human.bG,this.sq.game.fx.cM);m.frustumCulled=false;m.s=s;G.sDyn.add(m);return m;});}
  lightAt(){const p=V(this.P.chest.x,this.P.chest.y,this.P.chest.z);this.G.ambient(p,this.mat.uniforms.amb.value);const k=this.G.probeIdx(p);this.mat.uniforms.pk.value=k;}
  muzzle(o=V()){return o.set(...this.D.muzzle).applyQuaternion(this.gq).add(this.gp);}
  // mermi parçası a->b: en yakın bölge
  hitTest(a,b){const d=V().copy(b).sub(a),L=d.length();if(L<1e-4)return null;d.multiplyScalar(1/L);const c=this.P.chest;const t0=cl(V().copy(c).sub(a).dot(d),0,L);if(V().copy(a).addScaledVector(d,t0).distanceTo(c)>1.25)return null;let best=null;
    for(const [i,j,r,z] of ZONES){const h=segseg(a,d,L,this.P[i],this.P[j]);if(h.d<r){const t=h.t-Math.sqrt(r*r-h.d*h.d);if(!best||t<best.t)best={t:Math.max(0,t),z,j:h.s<.5?i:j,p:V().copy(a).addScaledVector(d,Math.max(0,t))};}}return best;}
}
function fixLen(a,b,l){const d=b.clone().sub(a);const k=d.length()||1;b.copy(a).addScaledVector(d,l/k);}
const _k=V(),_b=new THREE.Matrix4(),_bq=new THREE.Quaternion(),_e1=V(),_e2=new THREE.Quaternion();const _m=new THREE.Matrix4(),_g=new THREE.Matrix4(),_h1=new THREE.Matrix4(),_h2=new THREE.Matrix4(),_h3=new THREE.Matrix4(),_one=V(1,1,1),NOF=Array.from({length:5},()=>[0,0,0,0,0]);function lookQ(d,roll){const z=d.clone().negate(),x=V(0,1,0).cross(z).normalize(),y=z.clone().cross(x);const q=new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(x,y,z));if(roll)q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),roll));return q;}
function segseg(a,d,L,p,q){const u=q.clone().sub(p),w=a.clone().sub(p);const B=d.dot(u),C=u.dot(u),D=d.dot(w),E=u.dot(w);const den=C-B*B;let t=den>1e-7?(B*E-C*D)/den:0;t=cl(t,0,L);let s=cl((B*t+E)/C,0,1);t=cl(B*s-D,0,L);const x=a.clone().addScaledVector(d,t),y=p.clone().addScaledVector(u,s);return {d:x.distanceTo(y),t,s};}

export class Enemy extends Human{
  constructor(sq,v,gun,p){super(sq.G,v,gun);this.sq=sq;this.v=v;this.pos.copy(p);this.yaw=this.aimY=this.hy=R(-3,3);this.hp=100;this.state='devriye';this.path=null;this.wait=R(0,4);this.see=false;this.det=-.5;this.lsp=V();this.lst=-99;this.tk=R(0,.1);this.err=V(R(-1,1),R(-1,1),R(-1,1));this.em=1;this.ammo=this.D.mag;this.burst=0;this.fireT=R(.2,.5);this.dec=0;this.stepD=0;this.ready=0;this.cesur=R(.15,1.1);this.tesB=0;this.teslim=0;this.kelepce=0;this.flas=0;this.kalk=0;this.pose(.016);}
  eye(o=V()){return o.copy(this.P.head).setY(this.P.head.y+.05);}
  go(t,run){const p=this.sq.W.path(this.pos,t,this.state==='savas'?this.sq.avoid:null);this.path=p;this.pi=0;this.spd=run;return !!p;}
  think(dt,pl){const W=this.sq.W,D=this.sq.dif;
    const e=this.eye(),t=pl.body(),d=t.clone().sub(e),dist=d.length();d.multiplyScalar(1/dist);const f=V(-Math.sin(this.aimY),0,-Math.cos(this.aimY));const c=(f.x*d.x+f.z*d.z)/Math.max(.2,Math.hypot(d.x,d.z));
    const fov=this.state==='devriye'?.42:.05;let s=!pl.dead&&(c>fov||dist<1.5)&&dist<45&&(W.los(e,t)||W.los(e,pl.eye()));
    if(s){const li=cl(pl.lit,.05,1);this.det+=dt*(this.state==='devriye'?1:3)*D.per*li*(dist<4?5:dist<10?2.6:1.5)*(pl.crouch>.5?.65:1)*(c>.8?1.3:.8);if(this.det<1&&this.state!=='savas')s=false;}else this.det=Math.max(0,this.det-dt*.35);
    if(s){if(this.state!=='savas'){this.state='savas';this.ready=R(.28,.55)*D.rea;this.em=1;this.dec=0;this.path=null;this.sq.call(this);}else if(!this.see&&this.sq.t-this.lst>1.2){this.ready=Math.max(this.ready,R(.16,.36)*D.rea);this.em=Math.max(this.em,.7);}this.lsp.copy(pl.pos);this.lst=this.sq.t;}
    this.see=s;}
  hear(p,delay,post=false){if(this.dead||this.teslim||this.rehin||this.state==='savas'&&this.sq.t-this.lst<3)return;if(this.state==='ara'&&!this.post&&post)return;this.lsp.copy(p);if(this.state!=='savas'){this.state='ara';this.post=post;this.wait=post?delay+R(14,30):delay;this.path=null;this.chk=0;this.aimT=1;}}
  update(dt,pl){const sq=this.sq,W=sq.W;if(this.dead){this.deadUp(dt);return;}if(this.rehin)return this.rehinUp(dt,pl);if(this.tesB>0){this.tesB-=dt;this.ready=Math.max(this.ready,.3);if(this.tesB<=0)this.teslimOl();}if(this.teslim)return this.teslimUp(dt,pl);if(this.flas>0)this.flas-=dt;
    this.tk-=dt;if(this.tk<=0){this.think(.1,pl);this.tk=.1;}
    let vx=0,vz=0,want=null,ta=this.aimY,tp=0;this.crT=0;
    const face=(p,h=1.25)=>{const dx=p.x-this.pos.x,dz=p.z-this.pos.z;ta=Math.atan2(-dx,-dz);tp=Math.atan2(p.y+h-1.40+this.cr*.4+this.dz*.41,Math.hypot(dx,dz));};
    if(this.state==='devriye'){this.aimT=0;this.spd=1.05;if(!this.path){this.wait-=dt;if(this.wait<=0){const nb=this.nobet&&!this.nobet.dead?this.nobet.pos:null,c=W.spots.filter(s=>s.distanceTo(this.pos)<14&&s.distanceTo(this.pos)>2&&(!nb||s.distanceTo(nb)<6.5));if(nb&&!c.length)this.wait=R(3,8);else if(!this.go(pick(c.length?c:W.spots),1.05))this.wait=1;}else if(Math.sin(this.t*.5)>.6)this.scan=(this.scan||this.aimY)+dt*.5;if(this.scan)ta=this.scan;}else this.scan=0;}
    else if(this.state==='ara'){this.aimT=1;if(this.wait>0){this.wait-=dt;face(this.lsp);}else if(!this.path){if(this.chk===0){this.go(this.lsp,2.0*sq.dif.agg);this.chk=1;if(!this.path)this.chk=2;}else if(this.chk<4){this.chk++;this.wait=0;const c=W.spots.filter(s=>s.distanceTo(this.pos)<9&&s.distanceTo(this.pos)>1.5);if(c.length)this.go(pick(c),1.6);}else{this.state='devriye';this.wait=R(1,3);}}}
    else{ // çatışma
      this.aimT=1;const lost=sq.t-this.lst;this.dec-=dt;
      if(this.rel>0||this.ammo<=0){if(this.rel<=0){this.rel=.001;sq.game.audio.play('magout',{p:this.pos.clone().setY(1.2),g:.8});this.cover();}this.rel+=dt/(2.5*sq.dif.rea);if(this.rel>=1){this.rel=0;this.ammo=this.D.mag;sq.game.audio.play('magin',{p:this.pos.clone().setY(1.2),g:.8});}}
      if(this.see){face(pl.pos,pl.h-.28);if(this.dec<=0){this.dec=R(1.3,2.8);const q=Math.random();if(q<.28)this.cover();else if(q<.62){const a=ta+(Math.random()<.5?1:-1)*R(1.2,1.8),l=R(.9,2.4);const t=this.pos.clone().add(V(-Math.sin(a)*l,0,-Math.cos(a)*l));if(W.reach[W.cell(t.x,t.z)])this.go(t,1.7);}else if(q<.80&&pl.pos.distanceTo(this.pos)>7)this.go(pl.pos,1.8);else{this.path=null;this.duck=Math.random()<.5;}}
        if(this.duck&&!this.path)this.crT=1;}
      else{face(this.lsp);if(lost>sq.dif.hold+this.v*.8&&this.dec<=0){if(!this.path){const q=Math.random();if(q<.55*sq.dif.agg)this.go(this.lsp,2.3);else if(q<.8){const c=W.spots.filter(s=>s.distanceTo(this.lsp)<8);if(c.length)this.go(pick(c),2.4);}this.dec=R(2,4);}if(lost>14){this.state='ara';this.chk=1;this.wait=0;}}else if(this.duck&&!this.path)this.crT=1;}
    }
    // yol izle
    if(this.path){const p=this.path[this.pi];if(!p){this.path=null;if(this.state==='devriye')this.wait=R(2,7);if(this.state==='ara')this.wait=R(.8,2);}else{const dx=p.x-this.pos.x,dz=p.z-this.pos.z,l=Math.hypot(dx,dz);if(l<.22){this.pi++;}else{vx=dx/l*this.spd;vz=dz/l*this.spd;if(this.kapidan(dt,dx/l,dz/l,l))vx=vz=0;if(this.state==='devriye'||(this.state==='ara'&&!(this.wait>0))){ta=Math.atan2(-dx,-dz);tp=0;const n=this.path[this.pi+1];if(l<1.3&&n&&this.state==='ara')ta=Math.atan2(-(n.x-this.pos.x),-(n.z-this.pos.z));}else if(this.spd>3.1&&!this.see){ta=Math.atan2(-dx,-dz);this.aimT=0;}}}}
    // arkadaşlardan uzak dur
    for(const o of sq.list)if(o!==this&&!o.dead){const dx=this.pos.x-o.pos.x,dz=this.pos.z-o.pos.z,l=dx*dx+dz*dz;if(l<.5&&l>1e-4){vx+=dx/l*.35;vz+=dz/l*.35;}}{const dx=this.pos.x-pl.pos.x,dz=this.pos.z-pl.pos.z,l=dx*dx+dz*dz;if(l<.55&&l>1e-4){vx+=dx/l*.6;vz+=dz/l*.6;}}
    if(this.stun>0){this.stun-=dt;vx*=.25;vz*=.25;}
    if(this.dzT>0&&(this.kalk-=dt)<=0)this.dzT=0;if(this.dz>.12)vx=vz=0;
    const k=1-Math.exp(-dt*8);this.vel.x+=(vx-this.vel.x)*k;this.vel.z+=(vz-this.vel.z)*k;const sp=Math.hypot(this.vel.x,this.vel.z);if(sp>.03){this.pos.addScaledVector(this.vel,dt);W.slide(this.pos,.24,1.6);}
    this.stepD+=sp*dt;if(this.stepD>(sp>2.6?1.15:.78)){this.stepD=0;sq.game.audio.play('step',{p:this.pos.clone(),g:sp>2?1.1:.6,r:.92,occ:sq.occ(this)});}
    const tr=this.state==='savas'?sq.dif.turn:3.6;const da=wrap(ta-this.aimY);this.aimY+=cl(da*(1-Math.exp(-dt*tr*1.4)),-dt*tr*1.6,dt*tr*1.6);this.aimP+=(tp-this.aimP)*(1-Math.exp(-dt*9));
    // ateş
    this.ready-=dt;this.fireT-=dt;this.em=Math.max(sq.dif.err,this.em-dt*(this.see?.9:-.1)*sq.dif.lrn+(pl.speed>3?dt*.35:0));this.em=Math.min(1.2,this.em);
    if(this.state==='savas'&&this.rel<=0&&this.ammo>0&&this.ready<0&&this.fireT<=0&&this.aimK>.85&&this.elK<.15&&Math.abs(da)<.16&&!pl.dead&&(this.see||(sq.t-this.lst<1.4&&Math.random()<.5))&&!sq.blocked(this,pl)&&sq.token(this)){
      if(this.burst<=0)this.burst=this.D.auto?(Math.random()*4+2|0):(Math.random()*2+1|0);
      const m=this.muzzle(),t=pl.eye().lerp(pl.body(),R(.15,1.1));if(!this.see)t.set(this.lsp.x,1.2,this.lsp.z);const L=t.distanceTo(m);const e=this.em*(.055+.030*L)+.02;this.em=Math.min(1.3,this.em+.10);t.x+=gauss()*e;t.y+=gauss()*e*.8;t.z+=gauss()*e;const d=t.sub(m).normalize();sq.game.enemyShot(this,m,d);this.kick=1;this.aimP+=.010;this.ammo--;this.burst--;this.fireT=this.burst>0?60/this.D.rpm*(this.D.auto?1:1.25):R(.30,.95)*sq.dif.rea;}
    this.pose(dt);this.skin();this.lightAt();
  }
  // yolunu kesen kapıyı açar; açılana dek bekler. Devriyedeyken bazen arkasından kapatır
  kapidan(dt,dx,dz,l){const K=this.sq.W.K;if(!K)return false;const g=this.sq.game,sv=this.state==='savas',ko=this.spd>2.2;if(this.kapT){const D=this.kapT;if(K.taraf(D,this.pos)!==this.kapS&&Math.hypot(this.pos.x-D.c.x,this.pos.z-D.c.z)>.85){this.kapT=null;if(this.state==='devriye'&&Math.random()<.5&&D.hedef===null)K.sur(D,0,1.3,this);}}
    const b=K.engel(this.pos,dx,dz,Math.min(l+.1,sv||ko?1.0:.82));if(!b){this.kapB=0;return false;}const D=b.D;this.kapB=(this.kapB||0)+dt;let y=K.itYon(b);const pay=y>0?D.max-D.a:D.a-D.min;if(pay<.12||(y>0?D.max:-D.min)<.8&&D.kilit)y=-y; // o yana açılmıyorsa kendine çeker
    if(D.hedef===null||D.iten!==this&&this.kapB>.5||D.iten===this&&Math.sign(D.hedef-D.a)!==y&&this.kapB>1.2){const kap=D.kilit;K.sur(D,y>0?D.max:D.min,sv?R(4.6,6):ko?3:R(1.5,2),this);this.kapT=D;this.kapS=K.taraf(D,this.pos);this.kapB=0;if(kap&&sv){K.cal(D,'kapivur',.75);}}
    return b.d<(sv||ko?.62:.5)||Math.abs(D.a)<.5&&b.d<.8;}
  cover(){const W=this.sq.W,pl=this.sq.game.pl,e=pl.eye();let best=null,bs=1e9;for(let i=0;i<26;i++){const a=R(0,6.283),r=R(1.2,7);const x=this.pos.x+Math.cos(a)*r,z=this.pos.z+Math.sin(a)*r;const c=W.cell(x,z);if(!W.reach[c])continue;const p=W.center(c);if(W.los(e,V(p.x,1.25,p.z)))continue;const s=p.distanceTo(this.pos)+Math.max(0,4-p.distanceTo(pl.pos))*2;if(s<bs){bs=s;best=p;}}if(best){this.go(best,3.0);this.dec=R(1.8,3.2);this.duck=Math.random()<.4;return true;}return false;}
  damage(z,dmg,dir,j,p){if(this.dead){if(this.rd)this.rd.hit(j,dir.clone().multiplyScalar(2.2));return false;}const arm=z==='govde'&&this.v!==2?.72:1;const k=z==='bas'?(this.v!==2?3.4:5):z==='uzuv'?.55:arm;this.hp-=dmg*k;this.flv.addScaledVector(dir,cl(dmg*.055,.6,3.2));this.stun=.28;this.em=Math.min(1.3,this.em+.55);this.ready=Math.max(this.ready,.14);
    if(this.hp<=0){this.die(dir,j,dmg,z);return true;}if(this.teslim||this.rehin){this.sinT=9;return false;}if(this.hp<60&&Math.random()<.5&&this.korku()*.8>this.cesur)this.tesB=R(.3,.8);this.det=1;if(this.state!=='savas'){this.state='savas';this.lsp.copy(this.sq.game.pl.pos);this.lst=this.sq.t;this.ready=R(.35,.6)*this.sq.dif.rea;this.sq.call(this);}if(Math.random()<.35)this.dec=0;return false;}
  die(dir,j,dmg,z){this.dead=true;this.dt=0;this.wasHead=z==='bas';this.pose(.001);this.skin();this.off=armOffsets(this.P,this.face,this.bones);this.rd=new Ragdoll(this.P,this.vel,this.sq.W);const k=cl(dmg*.055,1.3,4.6);this.rd.hit(j,dir.clone().multiplyScalar(k*2.1).add(V(0,.25,0)));this.birak(V(R(-.6,.6),.7,R(-.6,.6)));this.see=false;}
  // ---------- silahı bırakma
  birak(v){if(this.dropped)return;this.dropped=true;this.dsT=0;this.dv=this.vel.clone().add(v);this.dw=R(-3,3);}
  silahDus(dt){if(this.dropped&&!this.gone){this.dsT+=dt;this.dv.y-=9.8*dt;this.gp.addScaledVector(this.dv,dt);const fl=.022;const e=new THREE.Euler().setFromQuaternion(this.gq,'YXZ');e.y+=this.dw*dt;const g=this.gp.y<.25?1-Math.exp(-dt*16):1-Math.exp(-dt*3);e.x+=(0-e.x)*g;const tz=e.z<0?-1.5:1.5;e.z+=(tz-e.z)*g;this.gq.setFromEuler(e);if(this.gp.y<fl){this.gp.y=fl;if(this.dv.y<-1)this.sq.game.audio.play('magout',{p:this.gp.clone(),g:.9,r:.8});this.dv.set(this.dv.x*.4,this.dv.y<-1?-this.dv.y*.18:0,this.dv.z*.4);this.dw*=.4;if(this.dsT>1.6)this.gone=true;}else this.sq.W.ball(this.gp,.06);for(const m of [this.gun,this.gs]){m.position.copy(this.gp);m.quaternion.copy(this.gq);}}}
  // ---------- teslim: korku() ne kadar yakın olduğunu, cesur bu kişinin eşiğini söyler
  korku(gor=false,nisan=false){const sq=this.sq,g=sq.game,L=sq.list;let s=[.40,.30,.22][g.dif]??.3;if(this.flas>0)s+=.35;s+=(1-this.hp/100)*.45;if(!L.some(e=>e!==this&&!e.dead&&!e.teslim&&!e.rehin&&e.pos.distanceTo(this.pos)<9))s+=.12;if(nisan)s+=.15;if(gor&&!this.see&&this.state!=='savas')s+=.35;if(this.rel>0||this.ammo<=0)s+=.2;s+=Math.min(.24,L.filter(e=>e.dead&&!e.rehin).length*.06);if(this.see&&this.hp>70&&!(this.flas>0))s-=.15;if(this.pos.distanceTo(g.pl.pos)>12)s-=.15;return g.mode==='hayatta'?s*.75:s;}
  teslimOl(){const g=this.sq.game;this.tesB=0;this.teslim=.001;this.state='teslim';this.numara=Math.random()<([.10,.20,.30][g.dif]??0);this.nT=R(4,9);this.yT=R(1.2,2.1);this.path=null;this.see=false;this.rel=0;this.burst=0;this.duck=false;this.scan=0;this.sq.tok?.delete(this);g.teslimOldu(this);}
  teslimUp(dt,pl){const g=this.sq.game,W=this.sq.W;this.teslim+=dt;const t=this.teslim;this.vel.multiplyScalar(Math.exp(-dt*10));this.aimT=0;this.crT=0;if(this.stun>0)this.stun-=dt;
    if(t>.12&&!this.poz)this.poz='kaldir';if(t>.18&&!this.dropped)this.birak(V(-Math.sin(this.aimY)*.7+R(-.4,.4),.5,-Math.cos(this.aimY)*.7+R(-.4,.4)));this.silahDus(dt);
    const dx=pl.pos.x-this.pos.x,dz=pl.pos.z-this.pos.z,d=Math.hypot(dx,dz);if(!this.kelepce&&this.dz<.3){const da=wrap(Math.atan2(-dx,-dz)-this.aimY);this.aimY+=cl(da*(1-Math.exp(-dt*5)),-dt*4,dt*4);}
    if(t>this.yT)this.dzT=1;this.egT=this.kelepce?-.38:this.dz>.9?-.14:0;
    if(this.kelepce){this.kelepce=Math.min(1,this.kelepce+dt/1.15);if(this.kelepce>.12)this.poz='arka';if(this.kelepce>.62)this.bagla();if(this.kelepce>=1&&!this.bitti){this.bitti=true;g.kelepcelendi(this);}}
    else if(this.dz>.95){this.poz='ense';
      // numara yapan, gözünü ondan ayırmanı bekler
      if(this.numara){const c=g.G.cam,f=V(0,0,-1).applyQuaternion(c.quaternion);const bak=d<14&&-(f.x*dx+f.z*dz)/(d||1)>.74&&W.los(c.position,this.P.chest);this.nT-=dt*(bak?.22:1);if(this.nT<=0&&d>1.2&&!pl.dead)this.cay(pl);}}
    this.pose(dt);this.skin();this.lightAt();}
  cay(pl){const sq=this.sq,g=sq.game;this.teslim=0;this.numara=false;this.cesur=9;this.poz=null;this.egT=0;this.silahTak('tabanca');this.ammo=this.D.mag;this.kalk=R(1.3,2.2);this.det=1;this.em=1;this.dec=1.5;this.ready=R(.75,1.15)*sq.dif.rea;this.aimT=1;this.lsp.copy(pl.pos);if(this.pos.distanceTo(pl.pos)<18&&sq.W.los(this.eye(),pl.eye())){this.state='savas';this.lst=sq.t;}else{this.state='ara';this.post=false;this.wait=R(1,2);this.chk=0;}g.log('Teslim numarası yaptı, silah çekti');g.audio.play('cloth',{p:this.P.chest.clone(),g:1.6,rv:.2,ref:3});}
  // ---------- rehine: silahsız, görevin parçası
  rehinYap(tip,yaw){this.rehin=true;this.tip=tip;this.state='rehin';this.dropped=this.gone=true;this.gun.visible=this.gs.visible=false;this.aimY=this.hy=this.yaw0=yaw;this.tit=1;this.sinT=0;this.gT=0;if(tip==='bagli'){this.dz=this.dzT=1;this.poz='arka';this.eg=this.egT=-.42;this.bagla();}else this.poz='ense';this.elK=1;for(let i=0;i<3;i++)this.pose(.05);return this;}
  rehinUp(dt,pl){const g=this.sq.game,W=this.sq.W;this.vel.set(0,0,0);const c=g.G.cam.position,dx=c.x-this.pos.x,dz=c.z-this.pos.z,d=Math.hypot(dx,dz);this.sinT-=dt;if((this.tk-=dt)<=0){this.tk=.12;this.gor=g.on&&!pl.dead&&d<11&&W.los(this.eye(),c);}
    if(this.tip==='ayakta'){if((this.gor&&d<9)||this.duydu)this.gT+=dt;if(this.gT>.22){this.poz=this.dz>.95&&this.gT>4?'ense':'kaldir';if(!this.dedi){this.dedi=true;g.rehineDer(this);}}if(this.gT>1.9)this.dzT=1;}
    if((this.gT>.22||this.bulundu)&&this.dz<.6){const da=wrap(Math.atan2(-dx,-dz)-this.aimY);this.aimY+=cl(da*(1-Math.exp(-dt*7)),-dt*6,dt*6);}
    if(!this.bulundu&&this.gor&&d<3.4){const f=V(0,0,-1).applyQuaternion(g.G.cam.quaternion);if(-(f.x*dx+f.z*dz)/(d||1)>.3){this.bulundu=true;g.rehineBul(this);}}
    this.snT=this.sinT>0&&this.dz>.9?1:0;this.egT=this.sinT>0?-.5:this.gor?.06:this.tip==='bagli'?-.42:-.1;this.tit=this.bulundu&&this.sinT<=0?.35:1;this.pose(dt);this.skin();this.lightAt();}
  deadUp(dt){this.dt+=dt;const rd=this.rd;if(rd.on){rd.step(dt);for(const k of JN)this.P[k].copy(rd.p[k]);const u=this.P.top.clone().sub(this.P.neck).normalize();const l=this.P.shR.clone().sub(this.P.shL);this.face=u.cross(l).normalize();if(!isFinite(this.face.x))this.face=V(0,0,-1);this.skin();this.lightAt();}
    this.silahDus(dt);
    if(!this.pool&&this.dt>1.3&&!rd.on||this.dt>3&&!this.pool){this.pool=true;const c=this.P.chest.clone().lerp(this.P.pelvis,R(0,.6));this.sq.game.fx.decal(V(c.x,.004,c.z),V(0,1,0),null,R(.8,1.25),7,1,1);}
    if(!this.thud&&this.P.chest.y<.35){this.thud=true;this.sq.game.audio.play('fall',{p:this.P.chest.clone(),g:1.5});}}
}
const gauss=()=>{let u=0;for(let i=0;i<6;i++)u+=Math.random();return (u-3)*.82;};
export const DIFS=[{ad:'Çaylak',per:.55,rea:1.7,err:.70,lrn:.36,turn:3.0,agg:.65,hold:4.5,dmg:.52},{ad:'Tecrübeli',per:.85,rea:1.28,err:.50,lrn:.52,turn:4.0,agg:.85,hold:3.4,dmg:.78},{ad:'Gerçekçi',per:1.25,rea:1.0,err:.42,lrn:.80,turn:5.2,agg:1,hold:2.2,dmg:1.15}];
export class Squad{
  constructor(game){this.game=game;this.G=game.G;this.list=[];this.t=0;this.dif=DIFS[1];}
  get W(){return this.game.W;}
  clear(){for(const e of this.list)e.dispose();this.list=[];}
  spawn(p,state){const v=pick([0,0,1,2]),g=Math.random()<.62?'ak':Math.random()<.5?'m4':'tabanca';const e=new Enemy(this,v,g,p);if(state)e.state=state;this.list.push(e);return e;}
  // oyuncudan uzak noktalara dağıt
  place(n,far=9){const pl=this.game.pl.pos,W=this.W,e=V(pl.x,1.45,pl.z);const len=s=>{const q=W.path(pl,s);if(!q)return 0;let l=0,a=pl;for(const b of q){l+=Math.hypot(b.x-a.x,b.z-a.z);a=b;}return l;};let c=W.spots.filter(s=>s.distanceTo(pl)>far&&len(s)>12&&!W.los(e,V(s.x,1.3,s.z)));if(c.length<n)c=c.concat(W.spots.filter(s=>!c.includes(s)&&s.distanceTo(pl)>far));else c.sort(()=>Math.random()-.5);const used=[];for(const s of c){if(used.length>=n)break;if(used.every(u=>u.distanceTo(s)>3.2))used.push(s);}for(const s of c)if(used.length<n&&!used.includes(s))used.push(s);for(const s of used)this.spawn(s.clone());}
  hidden(n,min=11){const pl=this.game.pl,e=pl.eye();const r=[];for(let i=0;i<260&&r.length<n;i++){const p=this.W.center(pick(this.W.free));if(p.distanceTo(pl.pos)<min||this.W.los(e,V(p.x,1.3,p.z)))continue;if(r.every(q=>q.distanceTo(p)>2))r.push(p);}return r;}
  token(e){const T=this.tok||(this.tok=new Map());for(const [k,t] of T)if(t<this.t||k.dead)T.delete(k);if(!T.has(e)&&T.size>=[2,3,9][this.game.dif]){e.ready=.25;return false;}T.set(e,this.t+1.1);return true;}
  // görünmeyenleri çizme: kadraj + birkaç noktadan görüş testi
  cull(dt){const c=this.G.cam,W=this.W;if(!this.fr){this.fr=new THREE.Frustum();this.fm=new THREE.Matrix4();this.fs=new THREE.Sphere();}c.updateMatrixWorld();this.fr.setFromProjectionMatrix(this.fm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));const o=c.position,q=V();
    for(const e of this.list){const P=e.P,d=P.chest.distanceTo(o);this.fs.center.copy(P.chest).lerp(P.pelvis,.4);this.fs.radius=1.35;let v=this.fr.intersectsSphere(this.fs);if(v&&d>2.5&&W){const lx=-(P.chest.z-o.z)/d*.45,lz=(P.chest.x-o.x)/d*.45;v=false;for(const [p,k,y] of [[P.head,0,.1],[P.chest,1,0],[P.chest,-1,0],[P.pelvis,0,0],[P.anL,0,0],[P.anR,0,0],[P.knL,1,0],[P.knR,-1,0],[e.gp,0,.05]]){if(W.los(o,q.set(p.x+lx*k,p.y+y,p.z+lz*k))){v=true;break;}}if(v)e.vt=.35;else{e.vt=(e.vt||0)-dt;v=e.vt>0;}}
      e.vis=v;e.mesh.visible=v;e.gun.visible=v&&!e.rehin;e.sh.visible=d<11||v;e.gs.visible=!e.rehin&&(d<11||v);if(e.yerde)e.yerde[0].visible=v;if(e.bag)for(const m of e.bag)m.visible=v;}}
  alive(){let n=0;for(const e of this.list)if(!e.dead&&!e.teslim&&!e.rehin)n++;return n;} // hâlâ tehdit olanlar
  bekleyen(){return this.list.filter(e=>!e.dead&&e.teslim&&!e.bitti).length;}
  kayip(){return this.list.filter(e=>!e.dead&&e.rehin&&!e.bulundu).length;}
  // duvar dibinde, sırtı duvara dönük diz çökülecek yer
  kose(s){const W=this.W,o=V(s.x,.5,s.z);let best=null;for(let i=0;i<20;i++){const a=i/20*6.283,d=V(Math.sin(a),0,Math.cos(a)),h=W.cast(o,d,3.4);if(!h||h.d<.78||h.n.dot(d)>-.9)continue;const p=o.clone().addScaledVector(d,h.d-.76).setY(0);if(!W.reach[W.cell(p.x,p.z)]||(best&&h.d>=best.d)||h.kapi||W.K&&W.K.D.some(D=>Math.hypot(p.x-D.c.x,p.z-D.c.z)<D.w+.35))continue;const y=V(d.z,0,-d.x),b=p.clone().setY(.5);if(W.cast(b,y,.42)||W.cast(b,y.negate(),.42)||W.cast(b.clone().setY(1.2),d,.3))continue;best={p,yaw:a,d:h.d};}return best;}
  rehineler(n){const W=this.W,pl=this.game.pl.pos,e=V(pl.x,1.45,pl.z),L=[];for(const far of [11,7]){for(const s of W.spots.slice().sort(()=>Math.random()-.5)){if(L.length>=n)break;if(s.distanceTo(pl)<far||W.los(e,V(s.x,1,s.z)))continue;const q=this.kose(s);if(!q||W.los(e,q.p.clone().setY(1))||this.list.some(o=>o.pos.distanceTo(q.p)<1.3)||L.some(o=>o.pos.distanceTo(q.p)<9))continue;const r=new Enemy(this,2,'tabanca',q.p).rehinYap(Math.random()<.5?'bagli':'ayakta',q.yaw);this.list.push(r);L.push(r);
      const k=this.list.filter(o=>!o.rehin&&!o.nobet).sort((a,b)=>a.pos.distanceTo(q.p)-b.pos.distanceTo(q.p))[0];if(k&&k.pos.distanceTo(q.p)<16){k.nobet=r;const c=W.spots.filter(t=>t.distanceTo(q.p)<5.5&&t.distanceTo(q.p)>1.4&&t.distanceTo(pl)>8&&!W.los(e,V(t.x,1.3,t.z))&&!this.list.some(o=>o!==k&&o.pos.distanceTo(t)<1.2));if(c.length)k.pos.copy(pick(c));}}}return L.length;}
  // dalga arası: kelepçelenip gözden uzak kalanları kaldır
  topla(){const c=this.G.cam.position;this.list=this.list.filter(e=>{if(e.dead||!e.bitti||this.W.los(c,e.P.chest))return true;e.dispose();return false;});}
  noise(p,r){let go=this.list.filter(e=>!e.dead&&(e.state==='savas'||e.state==='ara'&&!e.post)).length;for(const e of this.list){if(e.dead||e.teslim)continue;const d=e.pos.distanceTo(p);if(e.rehin){if(r>14&&d<13)e.sinT=R(1.6,3.2);continue;}const l=d<r*.45||this.W.los(e.eye(),V(p.x,1.4,p.z));if(d<(l?r:r*.72)){const j=1+d*.10;e.hear(this.W.center(this.W.freeNear(this.W.cell(p.x+R(-j,j),p.z+R(-j,j)))),R(.35,1.6)*this.dif.rea,d>7&&go>=2+this.game.dif&&e.state!=='savas');go++;}}}
  call(src){for(const e of this.list)if(e!==src&&!e.dead&&e.state!=='savas'&&e.pos.distanceTo(src.pos)<15)e.hear(src.lsp,R(.8,3),e.pos.distanceTo(src.pos)>8);if(Math.random()<.6)this.game.audio.play('squelch',{p:src.P.chest.clone(),g:.5,rv:.3,ref:1.4});}
  occ(e){return this.W.los(this.game.pl.eye(),e.P.chest)?0:.65;}
  blocked(e,pl){const a=e.muzzle(),b=pl.body(),d=b.clone().sub(a);const L=d.length();d.multiplyScalar(1/L);for(const o of this.list)if(o!==e&&!o.dead){const t=o.P.chest.clone().sub(a).dot(d);if(t>.3&&t<L&&a.clone().addScaledVector(d,t).distanceTo(o.P.chest)<.36)return true;}return false;}
  update(dt,pl){this.t+=dt;for(const e of this.list)e.update(dt,pl);const D=this.list.filter(e=>e.dead&&!e.rehin);if(D.length>10){const e=D[0];if(!e.rd.on){e.dispose();this.list.splice(this.list.indexOf(e),1);}}}
}
