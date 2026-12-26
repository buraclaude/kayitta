// Açılan kapılar: menteşe hareketi, itme ve çarpma, mermi ve görüş, ışığa etkisi
import * as THREE from 'three';
import {L} from './textures.js';
import * as S from './shaders.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=(a,b)=>a+(b-a)*Math.random(),cl=(x,a,b)=>Math.max(a,Math.min(b,x));
const KAL=.0225,CS=.2,PI2=Math.PI/2; // yarı kalınlık, ışık alanı hücresi
const acik=a=>{a=Math.min(PI2,Math.abs(a));return .5*(1-Math.cos(a))+.5*Math.sin(a);}; // açıya göre ışığın geçtiği pay
export class Kapilar{
  constructor(G,lv,W,game){this.G=G;this.lv=lv;this.W=W;this.game=game;this.K=[];this.D=lv.kapilar.map((k,i)=>this.kur(k,i));this.agir=new Float32Array(W.nx*W.nz);W.K=this;this.sinirlar();this.alanKur();this.gunesBak();this.menu();}
  kur(k,i){const e=k.m.elements,c=V(e[12],0,e[14]),yaw=Math.atan2(-e[2],e[0]),sd=k.side;
    const D={i,c,w:k.w,h:k.h,yaw,side:sd,ac0:k.ac,metal:k.metal,win:k.win,t:V(Math.cos(yaw),0,-Math.sin(yaw)),n:V(Math.sin(yaw)*sd,0,Math.cos(yaw)*sd),a:0,v:0,hedef:null,hiz:0,iten:null,kilit:true,hizli:0,ses:0,durT:0,kan:[]}; // n: artı açının açıldığı yön
    for(const q of k.kanat){const m=new THREE.Mesh(q.geo,this.malzeme(q.L,k.h)),sh=new THREE.Mesh(q.geo,this.G.mDepth),p=V(q.x,0,q.z).applyMatrix4(k.m);m.position.copy(p);sh.position.copy(p);this.G.sKapi.add(m);this.G.sShadow.add(sh);
      const l={D,m,sh,hx:p.x,hz:p.z,sx:q.sx,L:q.L,h:k.h,kutu:q.kutu,f:0,cf:1,sf:0,layer:k.metal?L.METALP:L.WOOD,iz:[],x0:q.sx<0?.005:-q.L+.005,x1:q.sx<0?q.L-.005:-.005};D.kan.push(l);this.K.push(l);}
    return D;}
  malzeme(L,h){const U=this.G.U,u={};for(const k of ['tAlb','tNrm','tNoise','skyZ','skyH','skyG','skyP','tSun','tSun2','tFl','sunM','sunM2','flM','sunDir','sunCol','flP','flD','flC','flOn','camPos','ptP','ptC','dfP','dfD','dfM','time','fr','tEnv','pPos','pMin','pMax','envAvg','gr'])u[k]=U[k];
    return new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:S.KAPI_V,fragmentShader:S.KAPI_F,side:THREE.FrontSide,uniforms:{...u,amb:{value:Array.from({length:24},()=>V(.2,.2,.2))},pk2:{value:[0,0]},boy:{value:new THREE.Vector2(L,h)}}});}
  sok(){for(const l of this.K){this.G.sKapi.remove(l.m);this.G.sShadow.remove(l.sh);l.m.material.dispose();l.m.geometry.dispose();}this.K=[];this.D=[];this.W.K=null;if(this.dok)this.dok.dispose();this.G.U.kaOn.value=0;}
  // kanadı açısına göre yerleştir
  yer(l,a=l.D.a){const f=l.D.yaw+(l.sx<0?-a:a)*l.D.side;l.f=f;l.cf=Math.cos(f);l.sf=Math.sin(f);}
  koy(D){for(const l of D.kan){this.yer(l);l.m.rotation.y=l.sh.rotation.y=l.f;if(l.iz.length)this.izKoy(l);}D.isik=true;}
  X(l,x,z){return (x-l.hx)*l.cf-(z-l.hz)*l.sf;} Z(l,x,z){return (x-l.hx)*l.sf+(z-l.hz)*l.cf;}
  // ---------- sınırlar: kanat iki yöne ne kadar açılabiliyor (duvar ve eşyaya değene dek)
  sinirlar(){const W=this.W,o=V(),d=V();for(const D of this.D){const bak=yon=>{const en=yon>0?2.15:1.72;for(let a=.12;a<en;a+=.06)for(const l of D.kan){this.yer(l,yon*a);const s=-l.sx;d.set(l.cf*s,0,-l.sf*s);for(const y of [.12,.45,.9,1.4,1.9])for(const n of [-.045,.045]){o.set(l.hx+l.sf*n,y,l.hz+l.cf*n).addScaledVector(d,.16);const h=W.cast(o,d,l.L-.17,undefined,true);if(h)return Math.max(0,a-.09);}}return en;};D.max=bak(1);D.min=-bak(-1);if(D.max<.3)D.max=0;if(D.min>-.3)D.min=0;if(D.max<.8&&-D.min>D.max+.3)D.ac0=-D.ac0;D.a=0;for(const l of D.kan)this.yer(l);}}
  // ---------- ışın: en yakın kanat {d,cik,n,l}
  isin(o,d,far){let B=null;for(const l of this.K){const mx=(l.x0+l.x1)/2,cx=l.hx+mx*l.cf-o.x,cz=l.hz-mx*l.sf-o.z,rr=l.L/2+.05;const hd=d.x*d.x+d.z*d.z;if(hd<1e-8)continue;const t=(cx*d.x+cz*d.z)/hd,qx=cx-d.x*t,qz=cz-d.z*t;if(qx*qx+qz*qz>rr*rr)continue;
      const X=this.X(l,o.x,o.z),Z=this.Z(l,o.x,o.z),dx=d.x*l.cf-d.z*l.sf,dz=d.x*l.sf+d.z*l.cf;let z0,z1;if(Math.abs(dz)<1e-7){if(Math.abs(Z)>KAL)continue;z0=-1e9;z1=1e9;}else{z0=(-KAL-Z)/dz;z1=(KAL-Z)/dz;if(z0>z1){const q=z0;z0=z1;z1=q;}}if(z1<0||z0>far)continue;
      for(const k of l.kutu){let a=z0,b=z1,e=0;if(Math.abs(dx)<1e-7){if(X<k[0]||X>k[2])continue;}else{let u=(k[0]-X)/dx,v=(k[2]-X)/dx;if(u>v){const q=u;u=v;v=q;}if(u>a){a=u;e=1;}b=Math.min(b,v);}if(Math.abs(d.y)<1e-7){if(o.y<k[1]||o.y>k[3])continue;}else{let u=(k[1]-o.y)/d.y,v=(k[3]-o.y)/d.y;if(u>v){const q=u;u=v;v=q;}if(u>a){a=u;e=2;}b=Math.min(b,v);}
        if(b<=Math.max(a,0)||a>far||a<0)continue;if(!B||a<B.d)B={d:a,cik:b-a,l,e,s:e===0?-Math.sign(dz):e===1?-Math.sign(dx):-Math.sign(d.y)};}}
    return B;}
  kes(o,d,far){const h=this.isin(o,d,far);if(!h)return null;const l=h.l,s=h.s;const n=h.e===0?V(l.sf*s,0,l.cf*s):h.e===1?V(l.cf*s,0,-l.sf*s):V(0,s,0);return {p:o.clone().addScaledVector(d,h.d),n,d:h.d,layer:l.layer,face:n,kapi:l,cik:h.cik};}
  // ---------- kişi: kanadı iter ya da ondan geri çekilir. true: yeri değişti
  kisi(p,r,h=1.6){let oy=false;for(const D of this.D){const dx=p.x-D.c.x,dz=p.z-D.c.z,m=D.w+r+.2;if(dx*dx+dz*dz>m*m)continue;for(const l of D.kan){const q=this.deg(l,p,r);if(!q)continue;
        if(!D.kilit&&D.hedef===null&&this.game){ // bedeniyle iter
          const da=(q.Z>=0?-1:1)*D.side*Math.min(.2,q.k*1.05/Math.max(.22,Math.abs(q.x))),es=D.a;D.a=cl(D.a+da,D.min,D.max);if(Math.abs(D.a-es)>1e-5){D.itT=.2;D.v=cl(D.v+(D.a-es)*7,-1.6,1.6);this.koy(D);}}
        const q2=this.deg(l,p,r);if(q2){p.x+=q2.nx*q2.k;p.z+=q2.nz*q2.k;oy=true;}}}
    return oy;}
  // kanatla daire örtüşmesi
  deg(l,p,r){const X=this.X(l,p.x,p.z),Z=this.Z(l,p.x,p.z);if(X<l.x0-r||X>l.x1+r||Math.abs(Z)>KAL+r)return null;const x=cl(X,l.x0,l.x1),z=cl(Z,-KAL,KAL);let ex=X-x,ez=Z-z,d=Math.hypot(ex,ez);if(d>=r)return null;if(d<1e-4){ex=0;ez=Z>=0?1:-1;d=1;const k=r+KAL-Math.abs(Z);return {x,Z,k,nx:ez*l.sf,nz:ez*l.cf};}ex/=d;ez/=d;return {x,Z,k:r-d,nx:ex*l.cf+ez*l.sf,nz:-ex*l.sf+ez*l.cf};}
  // ragdoll ve düşen parçalar
  kure(p,r){let hit=false;for(const l of this.K){if(p.y>l.h+r||Math.abs(p.x-l.hx)>l.L+r||Math.abs(p.z-l.hz)>l.L+r)continue;const q=this.deg(l,p,r);if(q){p.x+=q.nx*q.k;p.z+=q.nz*q.k;hit=true;}}return hit;}
  // ---------- komutlar
  taraf(D,p){return (p.x-D.c.x)*D.n.x+(p.z-D.c.z)*D.n.z>=0?1:-1;}
  // kişiden uzağa açılan yön; o yön kapalıysa öbürü
  uzak(D,p){const s=-this.taraf(D,p),u=s>0?D.max:-D.min;return u>=.95||u>=(s>0?-D.min:D.max)?s:-s;}
  sur(D,hedef,hiz,iten=null){if(D.kilit&&Math.abs(hedef)>.01){D.kilit=false;this.cal(D,'mandal',.5);}D.hedef=cl(hedef,D.min,D.max);D.hiz=hiz;D.iten=iten;D.durT=0;}
  birak(D){D.hedef=null;D.v*=.3;D.iten=null;}
  cal(D,ad,g,o={}){if(!this.game)return;const l=D.kan[0],p=V(l.hx+l.cf*l.L*-l.sx*.8,1.05,l.hz-l.sf*l.L*-l.sx*.8),cam=this.G.cam.position,q=cam.clone().sub(p);p.addScaledVector(q.normalize(),.06);this.game.audio.play(ad,{p,g,rv:.35,ref:2.4,r:D.metal?.92:1,occ:this.W.los(cam,p)?0:.55,...o});}
  // ---------- adım
  adim(dt,L){let kip=false;for(const D of this.D){const es=D.a;let v=D.v;if(D.itT>0)D.itT-=dt;if(D.hedef!==null){const f=D.hedef-D.a;v+=(Math.sign(f)*D.hiz-v)*(1-Math.exp(-dt*11));if(Math.abs(f)<=Math.abs(v)*dt+.002&&Math.sign(v)===Math.sign(f)||Math.abs(f)<.002){D.a=D.hedef;const b=D.hedef===0;D.hedef=null;D.iten=null;if(b){D.kilit=true;v=0;this.cal(D,'mandal',.42+Math.min(.5,D.hiz*.25),{r:.9});}else v*=.2;}else D.a+=v*dt;}
      else if(Math.abs(v)>.01&&!(D.itT>0)){v*=Math.exp(-dt*(D.hizli>0?.7:3.2));D.a+=v*dt;}else if(!(D.itT>0))v=0;
      if(D.hizli>0)D.hizli-=dt;
      if(D.a>D.max||D.a<D.min){const u=D.a>D.max?D.max:D.min;D.a=u;if(Math.abs(v)>2.2){this.cal(D,'kapivur',Math.min(1.2,Math.abs(v)*.12));v*=-.12;D.hizli=0;}else v=0;if(D.hedef!==null&&Math.abs(D.hedef-u)<.02){D.hedef=null;D.iten=null;}}
      if(D.a!==es){for(const l of D.kan)this.yer(l);
        // önündekine dayan
        for(const p of L){if(p===D.iten&&D.hizli<=0)continue;for(const l of D.kan){const q=this.deg(l,p.pos,.24);if(!q)continue;if(D.hizli>0&&Math.abs(v)>3&&p!==D.iten){v*=.35;this.game.kapiCarpti(p,D,v,q);}
            const o=p.pos.x,z=p.pos.z;if(!p.rehin&&!p.teslim){p.pos.x+=q.nx*(q.k+.004);p.pos.z+=q.nz*(q.k+.004);this.W.slide(p.pos,.24,1.6,true);}const k=this.deg(l,p.pos,.22);if(k){p.pos.x=o;p.pos.z=z;D.a=es;v=0;for(const m of D.kan)this.yer(m);D.durT+=dt;if(D.durT>.7){D.hedef=null;D.iten=null;}break;}}}
        if(D.a!==es){this.koy(D);kip=true;}}
      D.v=v;const hz=Math.abs(D.a-(D.ona??D.a))/Math.max(dt,1e-4);D.ona=D.a;D.don=hz;
      // gıcırtı
      if(hz>.05&&this.game){D.ses-=dt*(.5+hz);if(D.ses<=0){D.ses=R(.5,1.1);const u=D.gic*(hz<1?.55:1);if(u>.10&&!(D.hizli>0))this.cal(D,'gicir',u*.55,{r:R(.85,1.2)*(D.metal?1.15:1)*(.8+Math.min(.5,hz*.25))});}}
      const dur=hz<.02&&D.hedef===null;if(dur!==D.dur){D.dur=dur;if(D.gunes)this.G.gunesCiz(D.gunes&&this.gunesKanat());if(dur)this.agirKur();}}
    if(this.D.some(D=>D.isik))this.alan();
    return kip;}
  // ---------- açık kanadın önünü kestiği yol hücreleri
  agirKur(){const W=this.W,A=this.agir;A.fill(0);for(const D of this.D){if(Math.abs(D.a)<.5)continue;for(const l of D.kan)for(let x=.12;x<l.L+.1;x+=.12){const s=-l.sx*x,px=l.hx+s*l.cf,pz=l.hz-s*l.sf;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const k=W.cell(px+i*.2,pz+j*.2);A[k]=3;}}
      // kapının eşiği hep geçilebilir kalsın
      for(let s=-1;s<=1;s+=.5){const k=W.cell(D.c.x+D.n.x*s*.45,D.c.z+D.n.z*s*.45);A[k]=0;}}}
  // yürüyenin önündeki kanat: a->b parçasını kesen
  engel(p,dx,dz,uz){let B=null,bd=uz;for(const D of this.D){const ex=p.x-D.c.x,ez=p.z-D.c.z;if(ex*ex+ez*ez>(D.w+uz+.3)**2)continue;for(const l of D.kan)for(const of of [-.16,0,.16]){const X=this.X(l,p.x-dz*of,p.z+dx*of),Z=this.Z(l,p.x-dz*of,p.z+dx*of),u=dx*l.cf-dz*l.sf,w=dx*l.sf+dz*l.cf;if(Math.abs(w)<1e-5)continue;const t=-Z/w;if(t<0||t>bd)continue;const x=X+u*t;if(x<l.x0-.02||x>l.x1+.02)continue;bd=t;B={D,l,d:t,Z};}}return B;}
  // o kanadı yürüyenden uzağa iten açı yönü
  itYon(b){return b.Z*b.D.side>=0?-1:1;}
  // bakılan kapı
  bak(p,cam,f){let B=null,bs=1e9;const hl=Math.hypot(f.x,f.z)||1;for(const D of this.D){const dx=D.c.x-p.x,dz=D.c.z-p.z;if(dx*dx+dz*dz>9)continue;{const d=Math.hypot(dx,dz),c=d<.25?1:(dx*f.x+dz*f.z)/d/hl;if(d<1.6&&c>.72&&d+(1-c)*2+.25<bs){bs=d+(1-c)*2+.25;B=D;}}for(const l of D.kan)for(const k of [.45,.85]){const s=-l.sx*l.L*k,x=l.hx+s*l.cf-p.x,z=l.hz-s*l.sf-p.z,d=Math.hypot(x,z);if(d>1.8)continue;const c=d<.2?1:(x*f.x+z*f.z)/d/hl;if(c<.55)continue;const q=d+(1-c)*2;if(q<bs){bs=q;B=D;}}}
    if(B&&!this.W.los(cam,V(B.c.x,1.2,B.c.z),true)&&!B.kan.some(l=>this.W.los(cam,V(l.hx-l.sx*l.L*.8*l.cf,1.2,l.hz+l.sx*l.L*.8*l.sf),true)))return null;return B;}
  // aralık duran kapının boşluğunda atış hedefi: serbest kenarla kasa arasının ortası
  aralik(D,o){const a=Math.abs(D.a);if(a<.14||a>1.15)return null;let B=null;for(const l of D.kan){const s=-l.sx*l.L,ux=l.hx+s*l.cf,uz=l.hz-s*l.sf;const k0=D.yaw,jx=l.hx+s*Math.cos(k0),jz=l.hz-s*Math.sin(k0);const m=V(ux*.45+jx*.55,1.22,uz*.45+jz*.55);if(!B||m.distanceTo(o)<B.distanceTo(o))B=m;}return B;}
  vur(l,x,g){const D=l.D;if(D.kilit||D.hedef!==null)return;D.v=cl(D.v+(g>0?1:-1)*D.side*Math.abs(x)*1.3,-3,3);}
  // ---------- kurşun izleri kanatla döner
  izEkle(l,i,fx){if(l.iz.length>40)l.iz.shift();const P=fx.dP,N=fx.dN,U=fx.dU;const y=(x,z)=>[x*l.cf-z*l.sf,x*l.sf+z*l.cf];const p=[P.getX(i)-l.hx,P.getZ(i)-l.hz];l.iz.push({i,g:fx.dGen[i],p:y(...p),n:y(N.getX(i),N.getZ(i)),u:y(U.getX(i),U.getZ(i))});this.fx=fx;}
  izKoy(l){const fx=this.fx,g=q=>[q[0]*l.cf+q[1]*l.sf,-q[0]*l.sf+q[1]*l.cf];l.iz=l.iz.filter(q=>{if(fx.dGen[q.i]!==q.g||q.i>=fx.dG.instanceCount)return false;const a=g(q.p),b=g(q.n),c=g(q.u);fx.dP.setX(q.i,a[0]+l.hx);fx.dP.setZ(q.i,a[1]+l.hz);fx.dN.setX(q.i,b[0]);fx.dN.setZ(q.i,b[1]);fx.dU.setX(q.i,c[0]);fx.dU.setZ(q.i,c[1]);return true;});fx.dP.needsUpdate=fx.dN.needsUpdate=fx.dU.needsUpdate=true;}
  // ---------- ışık alanı: her noktada çevredeki kapıların ne kadar kapalı olduğu
  alanKur(){const W=this.W,x0=W.min[0],z0=W.min[1],nx=this.ax=Math.ceil((W.max[0]-x0)/CS),nz=this.az=Math.ceil((W.max[1]-z0)/CS),n=nx*nz,B=new Uint8Array(n),C=this.lv.built.colGeo.attributes.position.array;
    const dik=(cx,cz,ux,uz,a,vx,vz,b,f)=>{const e=Math.abs(ux)*a+Math.abs(vx)*b,g=Math.abs(uz)*a+Math.abs(vz)*b;for(let j=Math.max(0,Math.floor((cz-g-z0)/CS-.5));j<=Math.min(nz-1,Math.ceil((cz+g-z0)/CS));j++)for(let i=Math.max(0,Math.floor((cx-e-x0)/CS-.5));i<=Math.min(nx-1,Math.ceil((cx+e-x0)/CS));i++){const x=x0+(i+.5)*CS-cx,z=z0+(j+.5)*CS-cz;if(Math.abs(x*ux+z*uz)<=a&&Math.abs(x*vx+z*vz)<=b)f(j*nx+i);}};
    for(let s=0;s<C.length;s+=108){let y0=1e9,y1=-1e9;for(let i=1;i<108;i+=3){y0=Math.min(y0,C[s+i]);y1=Math.max(y1,C[s+i]);}if(y0>1.87||y1<1.9)continue;const P=k=>[C[s+k*3],C[s+k*3+2]],a=P(0),b=P(5),c=P(6),d=P(7);const ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-a[0],vz=c[1]-a[1],U=Math.hypot(ux,uz)||1,Q=Math.hypot(vx,vz)||1;dik((a[0]+d[0])/2,(a[1]+d[1])/2,ux/U,uz/U,U/2+.06,vx/Q,vz/Q,Q/2+.06,k=>B[k]=1);}
    for(const D of this.D)dik(D.c.x,D.c.z,D.t.x,D.t.z,D.w/2+.1,D.n.x,D.n.z,.11,k=>{B[k]=2;});
    const T=new Float32Array(n);for(const D of this.D){const u=new Int16Array(n).fill(-1),q=[];for(const s of [-1,1])for(let t=-D.w/2+.1;t<D.w/2;t+=.15){const i=Math.floor((D.c.x+D.t.x*t+D.n.x*s*.3-x0)/CS),j=Math.floor((D.c.z+D.t.z*t+D.n.z*s*.3-z0)/CS),k=j*nx+i;if(k>=0&&k<n&&!B[k]&&u[k]<0){u[k]=0;q.push(k);}}
      for(let h=0;h<q.length;h++){const k=q[h],i=k%nx,j=k/nx|0,d=u[k]+1;if(i>0&&!B[k-1]&&u[k-1]<0){u[k-1]=d;q.push(k-1);}if(i<nx-1&&!B[k+1]&&u[k+1]<0){u[k+1]=d;q.push(k+1);}if(j>0&&!B[k-nx]&&u[k-nx]<0){u[k-nx]=d;q.push(k-nx);}if(j<nz-1&&!B[k+nx]&&u[k+nx]<0){u[k+nx]=d;q.push(k+nx);}}
      const A=D.A=new Float32Array(n);for(const k of q){A[k]=1/(1+u[k]*CS*.8)**2;T[k]+=A[k];}dik(D.c.x,D.c.z,D.t.x,D.t.z,D.w/2+.1,D.n.x,D.n.z,.11,k=>{A[k]=1;T[k]=1;});D.et=0;}
    // duvar içleri komşularından dolar, yoksa kenarda sızar
    const F=new Uint8Array(n);for(let k=0;k<n;k++)F[k]=T[k]>0?1:0;for(const D of this.D)for(let k=0;k<n;k++)if(T[k]>0)D.A[k]/=T[k];for(let it=0;it<2;it++){const y=[];for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;if(F[k]||B[k]!==1)continue;const c=[k-1,k+1,k-nx,k+nx,k-nx-1,k-nx+1,k+nx-1,k+nx+1].filter(q=>F[q]);if(c.length)y.push([k,c]);}for(const [k,c] of y){for(const D of this.D){let s=0;for(const q of c)s+=D.A[q];D.A[k]=s/c.length;}}for(const [k] of y)F[k]=1;}
    this.F=new Float32Array(n);this.F8=new Uint8Array(n);const t=this.dok=new THREE.DataTexture(this.F8,nx,nz,THREE.RedFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;const U=this.G.U;U.tKA.value=t;U.kaO.value.set(x0,z0,1/(nx*CS),1/(nz*CS));U.kaOn.value=this.G.kapiVar?1:0;this.G.kapiK=p=>this.k(p.x,p.z);}
  k(x,z){const W=this.W,u=cl((x-W.min[0])/CS-.5,0,this.ax-1.001),v=cl((z-W.min[1])/CS-.5,0,this.az-1.001),i=u|0,j=v|0,a=u-i,b=v-j,F=this.F,k=j*this.ax+i;return (F[k]*(1-a)+F[k+1]*a)*(1-b)+(F[k+this.ax]*(1-a)+F[k+this.ax+1]*a)*b;}
  alan(){const F=this.F,Q=this.F8;let d=false;for(const D of this.D){if(!D.isik)continue;D.isik=false;for(const l of D.kan)l.yeni=true;this.tur=this.K.length;const e=1-acik(D.a),f=e-D.et;if(Math.abs(f)<.004&&e!==0&&e!==1){continue;}if(f){D.et=e;d=true;const A=D.A;for(let k=0;k<F.length;k++)if(A[k])F[k]+=A[k]*f;}}if(d){for(let k=0;k<F.length;k++)Q[k]=F[k]<=0?0:F[k]>=1?255:F[k]*255+.5;this.dok.needsUpdate=true;}}
  // kanadın iki yüzü iki ayrı odadan ışık alır; dört köşede sonda
  isikla(){if(this.tur>0)this.K[--this.tur].yeni=true;const o=this.o6||(this.o6=Array.from({length:6},()=>V())),p=V();for(const l of this.K){if(!l.yeni)continue;l.yeni=false;const A=l.m.material.uniforms.amb.value;for(let c=0;c<4;c++){const s=-l.sx*l.L*(c&1?.85:.2),y=c&2?1.75:.45,x=l.hx+s*l.cf,z=l.hz-s*l.sf;for(let k=0;k<6;k++){const e=k&1?-.34:.34;p.set(x+(k<2?e:0),y+(k===2||k===3?e*.5:0),z+(k>3?e:0));this.G.ambient(p,o);A[c*6+k].copy(o[k]);}}
      const mx=l.hx-l.sx*l.L*.5*l.cf,mz=l.hz+l.sx*l.L*.5*l.sf,q=l.m.material.uniforms.pk2.value;q[0]=this.G.probeIdx(p.set(mx+l.sf*.3,1.2,mz+l.cf*.3));q[1]=this.G.probeIdx(p.set(mx-l.sf*.3,1.2,mz-l.cf*.3));}}
  // ---------- güneş alan kapılar durunca sabit gölge haritasına girer
  gunesBak(){const G=this.G,s=G.U.sunDir.value;for(const D of this.D){D.gunes=false;if(!(G.U.sunCol.value.y>0))continue;for(const a of [D.min,D.min/2,0,D.max/2,D.max])for(const l of D.kan){this.yer(l,a);for(const k of [.3,.9])for(const y of [.4,1.1,1.8])if(!this.W.cast(V(l.hx-l.sx*l.L*k*l.cf+s.x*.1,y,l.hz+l.sx*l.L*k*l.sf+s.z*.1),s,80,undefined,true))D.gunes=true;}for(const l of D.kan)this.yer(l);}}
  gunesKanat(){return this.K.filter(l=>l.D.gunes&&l.D.dur!==false).map(l=>l.sh);}
  // ---------- başlangıç durumları
  hepsi(f){for(const D of this.D){D.a=cl(f(D),D.min,D.max);if(Math.abs(D.a)<.02)D.a=0;D.kilit=D.a===0;D.v=0;D.hedef=null;D.iten=null;D.hizli=0;D.itT=0;D.dur=true;D.ses=0;D.ona=D.a;D.don=0;D.gic=R(0,1)**1.3;for(const l of D.kan)l.iz=[];this.koy(D);}this.agirKur();this.alan();for(const l of this.K)l.yeni=true;if(this.D.some(D=>D.gunes))this.G.gunesCiz(this.gunesKanat());}
  menu(){this.hepsi(D=>D.ac0);}
  yeni(kapali=.55){this.hepsi(D=>{const q=Math.random();return q<kapali?0:q<kapali+.22?R(.16,.55)*(D.max<.6||Math.random()<.5&&D.min<-.6?-1:1):D.ac0*R(.8,1.05);});}
}
