// Seviye geometrisi: her yüzey dikdörtgen bir ışık haritası parçası alır, tek ağda birleşir.
import * as THREE from 'three';
import {L,TILE_M,LAYERS} from './textures.js';

export function rng(a){a>>>=0;const f=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  f.r=(x,y)=>x+(y-x)*f();f.i=(x,y)=>Math.floor(f.r(x,y+1));f.pick=a=>a[Math.floor(f()*a.length)];return f;}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const hex=h=>{const c=new THREE.Color(h);return [c.r,c.g,c.b];};
export {hex};

export class Builder{
  constructor(seed){this.r=rng(seed);this.m=new THREE.Matrix4();this.st=[];this.P=[];this.N=[];this.U=[];this.S=[];this.T=[];this.K=[];this.C=[];this.col=[];this.colK=[];this.glass=[];this.lamps=[];this.decals=[];this.probe=0;this.nm=new THREE.Matrix3();this.models=[];this.kapilar=[];this.lev=[];}
  // gerçek model yerleştir (yükleme models.js)
  model(n,{x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1,t}={}){const S=Array.isArray(s)?s:[s,s,s];const m=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),V(...S));this.models.push({n,m:this.m.clone().multiply(m),t});}
  push(m){this.st.push(this.m.clone());this.m.multiply(m);return this;}
  pop(){this.m=this.st.pop();return this;}
  at(x,y,z,ry,fn,rx=0,rz=0){const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry||0,rz,'YXZ'));m.setPosition(x,y,z);this.push(m);fn();this.pop();}
  // us,vs: parametre dizileri (0..1); fn(u,v,i,j)->[x,y,z,nx,ny,nz,uvx,uvy]
  patch(us,vs,w,h,fn,o={}){
    const nu=us.length,nv=vs.length,v0=this.P.length/3,e=this.m.elements,p=V(),n=V();this.nm.setFromMatrix4(this.m);
    const layer=o.l??0,t=o.t||[1,1,1],fl=o.f||0,sc=1/(TILE_M[LAYERS[layer]]*(o.us||1)),ox=o.ox??0,oy=o.oy??0;
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=fn(us[i],vs[j],i,j);p.set(a[0],a[1],a[2]).applyMatrix4(this.m);n.set(a[3],a[4],a[5]).applyMatrix3(this.nm).normalize();
      this.P.push(p.x,p.y,p.z);this.N.push(n.x,n.y,n.z);if(o.rot)this.U.push(a[7]*sc+oy,a[6]*sc+ox);else this.U.push(a[6]*sc+ox,a[7]*sc+oy);this.S.push(a[8]??us[i],a[9]??vs[j]);
      this.T.push(t[0],t[1],t[2],o.e||0);this.K.push(layer,this.probe,fl,this.acil?1:0);}
    this.C.push({v0,nu,nv,w:Math.max(w,.001),h:Math.max(h,.001),s:o.res||1,flip:!!o.flip});
  }
  // merkez + tam boyut. o: l (katman) t (ton) b (pah) skip:'px nx py ny pz nz' m:{px:{...}} c:çarpışma
  box(cx,cy,cz,w,h,d,o={}){
    const b=Math.min(o.b??.006,w*.45,h*.45,d*.45),H=[w/2,h/2,d/2],C=[cx,cy,cz],skip=o.skip||'';
    const ox=o.ox??this.r(),oy=o.oy??this.r();
    const F=[['px',0,1,2,1],['nx',0,-1,2,1],['py',1,1,0,2],['ny',1,-1,0,2],['pz',2,1,0,1],['nz',2,-1,0,1]];
    for(const [nm,ax,sg,ua,va] of F){if(skip.includes(nm))continue;const mo={...o,ox,oy,...(o.m&&o.m[nm]||{})};
      const W=2*H[ua],Hh=2*H[va],eu=b/W,ev=b/Hh;const us=b>0?[0,eu,1-eu,1]:[0,1],vs=b>0?[0,ev,1-ev,1]:[0,1];
      const right=(ax===0?-sg:ax===2?sg:1),flip=(ax===0?1:ax===1?-sg:1)*(ax===1?1:1);
      this.patch(us,vs,W,Hh,(u,v,i,j)=>{const q=[0,0,0],n=[0,0,0];const uu=(u-.5)*W*right,vv=(v-.5)*Hh;q[ax]=sg*H[ax];n[ax]=1;q[ua]=uu;q[va]=vv;
        if(b>0){const eI=(i===0||i===3),eJ=(j===0||j===3);const k=b*.30;if(eI||eJ){q[ax]-=sg*k;}if(eI){q[ua]-=Math.sign(uu)*k*.0;n[ua]=Math.sign(uu)*sg;}if(eJ){n[va]=Math.sign(vv)*sg;}
          if(eI)q[ua]=Math.sign(uu)*(H[ua]-k);if(eJ)q[va]=Math.sign(vv)*(H[va]-k);}
        const uvx=ax===0?(q[2]+cz):(q[0]+cx),uvy=ax===1?(q[2]+cz):(q[1]+cy);
        return [q[0]+cx,q[1]+cy,q[2]+cz,n[0]*sg,n[1]*sg,n[2]*sg,uvx,uvy];},{...mo,flip:ax===1?sg>0:false});}
    if(o.c)this.solid(cx,cy,cz,w,h,d,o.l??0);
  }
  solid(cx,cy,cz,w,h,d,k=0){const p=[];for(let i=0;i<8;i++){p.push(V(cx+(i&1?w:-w)/2,cy+(i&2?h:-h)/2,cz+(i&4?d:-d)/2).applyMatrix4(this.m));}
    for(const q of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])for(const t of [[0,1,2],[0,2,3]]){for(const i of t){const v=p[q[i]];this.col.push(v.x,v.y,v.z);}this.colK.push(k);}}
  quadY(x0,z0,x1,z1,y,up,o={}){const w=x1-x0,d=z1-z0;this.patch([0,1],[0,1],w,d,(u,v)=>[x0+u*w,y,z0+v*d,0,up?1:-1,0,x0+u*w,z0+v*d],{...o,flip:up});
    if(o.c)this.solid((x0+x1)/2,y+(up?-.1:.1),(z0+z1)/2,w,.2,d,o.l);}
  // A->B doğrultusunda duvar; openings: {a,b,y0,y1} (A'dan mesafe). o.n / o.p: iki yüzün malzemesi
  wall(x0,z0,x1,z1,th,y0,y1,ops=[],o={}){
    const Ln=Math.hypot(x1-x0,z1-z0),ry=Math.atan2(-(z1-z0),x1-x0);ops=[...ops].sort((a,b)=>a.a-b.a);
    const M={nz:o.n||{},pz:o.p||{},px:o.j||o.n||{},nx:o.j||o.n||{},py:o.j||o.n||{},ny:o.j||o.n||{}};const ox=this.r(),oy=0;
    this.at(x0,0,z0,ry,()=>{const seg=(a,b,ya,yb,sk)=>{if(b-a<.001||yb-ya<.001)return;const n=Math.max(1,Math.round((b-a)/4));for(let i=0;i<n;i++){const s=a+(b-a)*i/n,e=a+(b-a)*(i+1)/n;
        this.box((s+e)/2,(ya+yb)/2,0,e-s,yb-ya,th,{b:0,m:M,ox,oy,l:M.nz.l,skip:sk+(i>0?' nx':'')+(i<n-1?' px':'')+(ya<=y0+.001?' ny':'')+(yb>=y1-.001?' py':'')});}
        this.solid((a+b)/2,(ya+yb)/2,0,b-a,yb-ya,th,M.nz.l);};
      let c=0;for(const p of ops){seg(c,p.a,y0,y1,c===0&&!o.ends?'nx':'');seg(p.a,p.b,y0,p.y0,'px nx');seg(p.a,p.b,p.y1,y1,'px nx');c=p.b;}
      seg(c,Ln,y0,y1,(c===0&&!o.ends?'nx ':'')+(o.ends?'':'px'));});
  }
  cyl(cx,cy,cz,r1,r2,h,sg=14,o={}){ // cy taban
    const us=[...Array(sg+1)].map((_,i)=>i/sg),b=Math.min(o.b??.004,h*.3),R=Math.max(r1,r2);const sl=(r1-r2)/h;
    this.patch(us,b?[0,b/h,1-b/h,1]:[0,1],2*Math.PI*R,h,(u,v,i,j)=>{const a=u*Math.PI*2,c=Math.cos(a),s=Math.sin(a),e=(b&&(j===0||j===3));const r=r1+(r2-r1)*v-(e?b*.5:0);return [cx+c*r,cy+v*h,cz-s*r,c,sl+(e?(j?1:-1):0),-s,u*Math.round(2*Math.PI*R/TILE_M[LAYERS[o.l??0]]*4)/4*TILE_M[LAYERS[o.l??0]],v*h];},o);
    if(!o.open)for(const t of [0,1]){if(o.cap===0&&!t)continue;const r=(t?r2:r1)-b*.5;if(r<.002)continue;this.patch(us,[0,1],2*r,2*r,(u,v)=>{const a=u*Math.PI*2,x=Math.cos(a)*r*v,z=-Math.sin(a)*r*v;return [cx+x,cy+t*h,cz+z,0,t?1:-1,0,x,z,.5+x/r*.5,.5+z/r*.5];},{...o,...(o.mc||{}),flip:!t});}
    if(o.c)this.solid(cx,cy+h/2,cz,R*1.8,h,R*1.8,o.l);
  }
  lathe(prof,sg=16,o={}){ // prof:[[r,y],...]
    const us=[...Array(sg+1)].map((_,i)=>i/sg);let len=[0],mr=0;for(let i=1;i<prof.length;i++)len.push(len[i-1]+Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]));for(const p of prof)mr=Math.max(mr,p[0]);const T=len.at(-1);
    this.patch(us,len.map(l=>l/T),2*Math.PI*mr*.8,T,(u,v,i,j)=>{const a=u*Math.PI*2,c=Math.cos(a),s=Math.sin(a),p=prof[j],q0=prof[Math.max(0,j-1)],q1=prof[Math.min(prof.length-1,j+1)];let tx=q1[0]-q0[0],ty=q1[1]-q0[1];const k=Math.hypot(tx,ty)||1;tx/=k;ty/=k;return [c*p[0],p[1],-s*p[0],c*ty,-tx,-s*ty,u*2*Math.PI*mr,v*T];},o);
  }
  // çoklu çizgi boyunca boru; köşeler yuvarlanır
  tube(pts,r,o={}){
    const sg=o.sg||8,P=[];const p=pts.map(q=>V(...q)),rb=o.rb??r*3;
    if(o.spline){const c=new THREE.CatmullRomCurve3(p);for(let i=0;i<=o.spline;i++)P.push(c.getPoint(i/o.spline));}
    else p.forEach((q,i)=>{if(i===0||i===p.length-1){P.push(q);return;}const a=p[i-1].clone().sub(q),b=p[i+1].clone().sub(q),k=Math.min(rb,a.length()*.45,b.length()*.45);a.setLength(k).add(q);b.setLength(k).add(q);for(let t=0;t<=4;t++){const s=t/4;P.push(a.clone().multiplyScalar((1-s)*(1-s)).addScaledVector(q,2*s*(1-s)).addScaledVector(b,s*s));}});
    let len=[0];for(let i=1;i<P.length;i++)len.push(len[i-1]+P[i].distanceTo(P[i-1]));const T=len.at(-1);
    const fr=[];let up=V(0,1,0);const t0=P[1].clone().sub(P[0]).normalize();if(Math.abs(t0.y)>.9)up.set(1,0,0);let nn=up.clone().cross(t0).normalize();
    for(let i=0;i<P.length;i++){const t=P[Math.min(i+1,P.length-1)].clone().sub(P[Math.max(i-1,0)]).normalize();nn=nn.sub(t.clone().multiplyScalar(nn.dot(t))).normalize();fr.push([nn.clone(),t.clone().cross(nn)]);}
    this.patch([...Array(sg+1)].map((_,i)=>i/sg),len.map(l=>l/T),2*Math.PI*r,T,(u,v,i,j)=>{const a=u*Math.PI*2,[x,y]=fr[j],n=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y,Math.sin(a)),q=P[j];return [q.x+n.x*r,q.y+n.y*r,q.z+n.z*r,n.x,n.y,n.z,u*2*Math.PI*r,v*T];},{...o,flip:!o.flip});
  }
  torus(R,r,sg=20,sr=8,o={}){const us=[...Array(sr+1)].map((_,i)=>i/sr),vs=[...Array(sg+1)].map((_,i)=>i/sg);const sq=o.sq||1;this.patch(us,vs,2*Math.PI*r,2*Math.PI*R,(u,v)=>{const a=u*Math.PI*2,b=v*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),k=R+r*ca;return [k*Math.cos(b),r*sq*sa,k*Math.sin(b),ca*Math.cos(b),sa,ca*Math.sin(b),u*2*Math.PI*r,v*2*Math.PI*R];},{...o,flip:!o.flip});}
  // serbest yüzey: f(u,v)->[x,y,z]; normaller sonlu farkla
  surf(nu,nv,w,h,f,o={}){const e=.002,us=[...Array(nu+1)].map((_,i)=>i/nu),vs=[...Array(nv+1)].map((_,i)=>i/nv),sg=o.inv?-1:1;
    this.patch(us,vs,w,h,(u,v)=>{const p=f(u,v),a=f(Math.min(1,u+e),v),a0=f(Math.max(0,u-e),v),b=f(u,Math.min(1,v+e)),b0=f(u,Math.max(0,v-e));const n=V(a[0]-a0[0],a[1]-a0[1],a[2]-a0[2]).cross(V(b[0]-b0[0],b[1]-b0[1],b[2]-b0[2])).normalize().multiplyScalar(sg);return [p[0],p[1],p[2],n.x,n.y,n.z,u*w,v*h];},{...o,flip:!!o.inv});}
  rock(s,o={}){const q=this.r()*99,sy=o.sy||.6;const f=(u,v)=>{const a=u*Math.PI*2,b=v*Math.PI;const x=Math.sin(b)*Math.cos(a),y=-Math.cos(b),z=-Math.sin(b)*Math.sin(a);const k=.72+.28*Math.sin(x*3.1+q)*Math.sin(y*2.7+q*1.3)+.16*Math.sin(z*5.3+q*2.1+x*2.);const m=Math.max(Math.abs(x),Math.abs(y),Math.abs(z));const g=k/(.55+.45*m*1.3);return [x*s*g,y*s*sy*g,z*s*g];};
    const n=o.n||7;this.surf(n,Math.max(3,n-2),s*5,s*2.6,f,{...o});}
  _w(x,y,z){return V(x,y,z).applyMatrix4(this.m);}
  pane(x0,y0,x1,y1,brk=0,z=0){this.glass.push({p:[this._w(x0,y0,z),this._w(x1,y0,z),this._w(x1,y1,z),this._w(x0,y1,z)],brk,w:x1-x0,h:y1-y0});}
  pane2(x0,y0,x1,y1,z){this.pane(x0,y0,x1,y1,0,z);}
  _d(x,y,z){return V(x,y,z).transformDirection(this.m);}
  lamp(x,y,z,w,d,c){this.lamps.push({p:this._w(x,y,z),u:this._d(1,0,0).multiplyScalar(w/2),v:this._d(0,0,1).multiplyScalar(d/2),n:this._d(0,-1,0),c,ac:!!this.acil});}
  lampV(x,y,z,w,h,c){this.lamps.push({p:this._w(x,y,z),u:this._d(1,0,0).multiplyScalar(w/2),v:this._d(0,1,0).multiplyScalar(h/2),n:this._d(0,0,1),c,ac:!!this.acil});}
  // çıkartma: yerel z yönüne bakan dörtgen
  decal(x,y,z,w,h,cell,o={}){const n=this._d(o.up?0:0,o.up?1:0,o.up?0:1),u=o.up?this._d(Math.cos(o.a||0),0,Math.sin(o.a||0)):this._d(Math.cos(o.a||0),Math.sin(o.a||0),0);this.decals.push({p:this._w(x,y,z),n,u,w,h,cell});}
  // levha.js resmi: yerel xy düzleminde, +z'ye bakar
  levha(x,y,w,h,key,z=0,u0=0,u1=1){this.lev.push({p:[this._w(x-w/2,y-h/2,z),this._w(x+w/2,y-h/2,z),this._w(x+w/2,y+h/2,z),this._w(x-w/2,y+h/2,z)],key,u0,u1});}
  levhaP(x,y,w,h,key,z,u0,u1){this.levha(x,y,w,h,key,z,u0,u1);}
  finish(size=2048,dens=17,boxes=[]){
    if(boxes.length)for(let i=0;i<this.P.length/3;i++){const x=this.P[i*3]+this.N[i*3]*.15,y=this.P[i*3+1]+this.N[i*3+1]*.15,z=this.P[i*3+2]+this.N[i*3+2]*.15;let k=boxes.findIndex(q=>x>q.min[0]&&y>q.min[1]&&z>q.min[2]&&x<q.max[0]&&y<q.max[1]&&z<q.max[2]);this.K[i*4+1]=k<0?0:k;}
    // ışık haritası paketleme
    let d=dens,H;const C=this.C;for(;;){for(const c of C){c.tw=Math.max(2,Math.min(size-4,Math.round(c.w*d*c.s+.0137)+1));c.th=Math.max(2,Math.min(size-4,Math.round(c.h*d*c.s+.0137)+1));c.r=c.th>c.tw;if(c.r){const t=c.tw;c.tw=c.th;c.th=t;}}
      const o=C.map((c,i)=>i).sort((a,b)=>C[b].th-C[a].th||C[b].tw-C[a].tw||a-b);let x=1,y=1,sh=0;for(const i of o){const c=C[i];if(x+c.tw+2>size){x=1;y+=sh+2;sh=0;}c.x=x;c.y=y;x+=c.tw+2;sh=Math.max(sh,c.th);}H=y+sh+1;if(H<=size)break;d*=.97;}
    this.density=d;this.used=H/size;
    const nV=this.P.length/3,uv1=new Float32Array(nV*2),idx=[],chunks=new Map();
    const Q=this.P,W=this.N;const tri=(a,i,j,k)=>{const ux=Q[j*3]-Q[i*3],uy=Q[j*3+1]-Q[i*3+1],uz=Q[j*3+2]-Q[i*3+2],vx=Q[k*3]-Q[i*3],vy=Q[k*3+1]-Q[i*3+1],vz=Q[k*3+2]-Q[i*3+2];
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;if(x*x+y*y+z*z<1e-16)return;const d=x*(W[i*3]+W[j*3]+W[k*3])+y*(W[i*3+1]+W[j*3+1]+W[k*3+1])+z*(W[i*3+2]+W[j*3+2]+W[k*3+2]);if(d>=0)a.push(i,j,k);else a.push(i,k,j);};
    for(const c of C){const n=c.nu*c.nv;let ax=0,az=0;for(let i=0;i<n;i++){const k=c.v0+i;let s=this.S[k*2],t=this.S[k*2+1];if(c.r){const q=s;s=t;t=q;}uv1[k*2]=(c.x+.5+s*(c.tw-1))/size;uv1[k*2+1]=(c.y+.5+t*(c.th-1))/size;ax+=this.P[k*3];az+=this.P[k*3+2];}
      const key=Math.floor(ax/n/12)+','+Math.floor(az/n/12);let a=chunks.get(key);if(!a)chunks.set(key,a=[]);
      for(let j=0;j<c.nv-1;j++)for(let i=0;i<c.nu-1;i++){const a0=c.v0+j*c.nu+i,b0=a0+1,c0=a0+c.nu,d0=c0+1;tri(a,a0,b0,c0);tri(a,b0,d0,c0);}}
    const groups=[];for(const a of chunks.values()){groups.push([idx.length,a.length]);for(let i=0;i<a.length;i++)idx.push(a[i]);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));
    const n8=new Int8Array(nV*4);for(let i=0;i<nV;i++)for(let k=0;k<3;k++)n8[i*4+k]=Math.round(this.N[i*3+k]*127);
    g.setAttribute('normal',new THREE.BufferAttribute(n8,4,true));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.U,2));g.setAttribute('uv1',new THREE.BufferAttribute(uv1,2));
    g.setAttribute('tint',new THREE.Float32BufferAttribute(this.T,4));g.setAttribute('matl',new THREE.BufferAttribute(new Uint8Array(this.K),4,false));g.setIndex(idx);
    const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.Float32BufferAttribute(this.col,3));
    return {geo:g,groups,colGeo:cg,colK:this.colK,tris:idx.length/3};
  }
}
