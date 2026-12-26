// Çarpışma, mermi yolu (delme + sekme), görüş hattı, yürüme ızgarası + A*
import * as THREE from 'three';
import {MeshBVH,CENTER} from 'three-mesh-bvh';
import {L} from './textures.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
// delme direnci (1 = beton metre başına), sekme eşiği (cos), sekme olasılığı
const HARD={[L.CONCRETE]:[1,.30,.65],[L.FLOOR]:[1,.34,.75],[L.PAINT]:[.9,.24,.5],[L.WALLP]:[.8,.22,.4],[L.BRICK]:[.85,.24,.5],[L.TILE]:[.9,.32,.6],[L.CEIL]:[.8,.24,.5],[L.LINO]:[1,.28,.6],[L.STEEL]:[2.4,.55,.9],[L.METALP]:[1.5,.48,.85],[L.DIRT]:[1.4,.12,.2],[L.WOOD]:[.35,.10,.2],[L.PLANK]:[.4,.12,.3],[L.CARD]:[.08,0,0],[L.FABRIC]:[.12,0,0],[L.LEATHER]:[.15,0,0],[L.RUBBER]:[.4,.12,.3],[L.KILIM]:[.12,0,0]};
export class World{
  constructor(lv){
    this.lv=lv;const g0=lv.built.geo;const g=new THREE.BufferGeometry();let P=g0.attributes.position,I=new Uint32Array(g0.index.array);const n0=P.count,ml=g0.attributes.matl,pr=lv.props;this.lay=i=>i<n0?ml.getX(i):pr.K[i-n0];
    if(pr&&pr.nv){const p=new Float32Array((n0+pr.nv)*3);for(let i=0;i<n0;i++){p[i*3]=P.getX(i);p[i*3+1]=P.getY(i);p[i*3+2]=P.getZ(i);}p.set(pr.P,n0*3);let k=I.length;for(const h of pr.list)k+=h.idx.length;const J=new Uint32Array(k);J.set(I);k=I.length;for(const h of pr.list)for(let i=0;i<h.idx.length;i++)J[k++]=h.idx[i]+n0;P=new THREE.BufferAttribute(p,3);I=J;}
    g.setAttribute('position',P);g.setIndex(new THREE.BufferAttribute(I,1));this.bvh=new MeshBVH(g,{maxLeafTris:6,strategy:CENTER});this.rg=g;
    this.col=new MeshBVH(lv.built.colGeo,{maxLeafTris:4});
    let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const b of lv.boxes){x0=Math.min(x0,b.min[0]);z0=Math.min(z0,b.min[2]);x1=Math.max(x1,b.max[0]);z1=Math.max(z1,b.max[2]);}this.min=[x0,z0];this.max=[x1,z1];
    this.K=null;this.ray=new THREE.Ray();this._t=V();this._c=V();this._b=new THREE.Box3();this._s=new THREE.Line3();this.nav();
  }
  // en yakın çarpma: {p,n,d,layer}
  cast(o,d,far=200,side=THREE.DoubleSide,kapisiz=false){this.ray.origin.copy(o);this.ray.direction.copy(d);const h=this.bvh.raycastFirst(this.ray,side,0,far);if(this.K&&!kapisiz&&side!==THREE.BackSide){const k=this.K.kes(o,d,h?Math.min(far,h.distance):far);if(k)return k;}if(!h||h.distance>far)return null;const n=h.face.normal.clone();if(n.dot(d)>0)n.negate();return {p:h.point.clone(),n,d:h.distance,layer:this.lay(h.face.a),face:h.face.normal};}
  los(a,b,kapisiz=false){const d=this._t.copy(b).sub(a);const l=d.length();if(l<.05)return true;d.multiplyScalar(1/l);if(this.K&&!kapisiz&&this.K.isin(a,d,l-.03))return false;this.ray.origin.copy(a);this.ray.direction.copy(d);const h=this.bvh.raycastFirst(this.ray,THREE.DoubleSide,0,l-.03);return !h||h.distance>l-.03;}
  // mermi yolu: parçalar ve çarpmalar. pen: delme gücü (m beton)
  bullet(o,d,pen,rnd){const segs=[],hits=[];let p=o.clone(),q=d.clone(),en=1,left=90,ric=0;
    for(let i=0;i<7&&en>.12&&left>0;i++){const h=this.cast(p,q,left);if(!h){segs.push({a:p.clone(),b:p.clone().addScaledVector(q,Math.min(left,60)),en,d:q.clone()});break;}
      segs.push({a:p.clone(),b:h.p,en,d:q.clone()});left-=h.d;const H=HARD[h.layer]||[1,.25,.5];const c=-q.dot(h.n);const hit={...h,en,dir:q.clone(),kind:'in'};hits.push(hit);
      if(c<H[1]&&rnd()<H[2]&&ric<2){ric++;hit.kind='ric';q.reflect(h.n);q.addScaledVector(h.n,rnd()*.10);q.x+=(rnd()-.5)*.14;q.y+=(rnd()-.5)*.14;q.z+=(rnd()-.5)*.14;q.normalize();if(q.dot(h.n)<.02)q.addScaledVector(h.n,.08).normalize();en*=.62;p.copy(h.p).addScaledVector(h.n,.004);continue;}
      // delme: arka yüzü ara
      if(h.kapi){const H1=h.kapi.D.metal?.75:.35,cost=h.cik*H1/Math.max(.001,pen);if(cost<en*.98){en-=cost;q.x+=(rnd()-.5)*.03;q.y+=(rnd()-.5)*.03;q.z+=(rnd()-.5)*.03;q.normalize();const xp=h.p.clone().addScaledVector(hit.dir,h.cik);hits.push({p:xp,n:h.n.clone().negate(),d:0,layer:h.layer,en,dir:q.clone(),kind:'out',kapi:h.kapi});p.copy(xp).addScaledVector(q,.004);left-=h.cik;continue;}break;}
      const e=this.cast(h.p.clone().addScaledVector(q,.004),q,.8,THREE.BackSide);let th=e?e.d+.004:.02;const cost=th*H[0]/Math.max(.001,pen);if(e&&cost<en*.98){en-=cost;const xp=e.p;q.x+=(rnd()-.5)*.05;q.y+=(rnd()-.5)*.05;q.z+=(rnd()-.5)*.05;q.normalize();hits.push({p:xp,n:q.clone().multiplyScalar(-1).dot(e.n)>0?e.n.clone().negate():e.n,d:0,layer:e.layer,en,dir:q.clone(),kind:'out'});p.copy(xp).addScaledVector(q,.006);left-=th;continue;}
      if(!e){const thin=.012*H[0]/Math.max(.001,pen);if(thin<en&&H[0]<.6){en-=thin;p.copy(h.p).addScaledVector(q,.01);continue;}}
      break;}
    return {segs,hits};}
  // dikey kapsülü yatay düzlemde duvarlardan iter (p: ayak noktası)
  slide(p,r,h,kapisiz=false){for(let tur=0;tur<2;tur++){for(let it=0;it<4;it++){let mx=0,bx=0,bz=0;const b=this._b;b.min.set(p.x-r,p.y+.22,p.z-r);b.max.set(p.x+r,p.y+h,p.z+r);const s=this._s;s.start.set(p.x,p.y+.22+r,p.z);s.end.set(p.x,p.y+Math.max(h-r,.23+r),p.z);const A=V(),B=V();
      this.col.shapecast({intersectsBounds:q=>q.intersectsBox(b),intersectsTriangle:t=>{const d=t.closestPointToSegment(s,A,B);if(d<r){const dx=B.x-A.x,dz=B.z-A.z,l=Math.hypot(dx,dz);const k=r-d;if(k>mx){mx=k;if(l>1e-5){bx=dx/l*k;bz=dz/l*k;}else{const n=t.getNormal(this._t);const m=Math.hypot(n.x,n.z)||1;bx=n.x/m*k;bz=n.z/m*k;}}}return false;}});
      if(mx<1e-4)break;p.x+=bx*1.001;p.z+=bz*1.001;}
      if(!this.K||kapisiz||tur||!this.K.kisi(p,r,h))break;}
    p.x=Math.max(this.min[0]+r,Math.min(this.max[0]-r,p.x));p.z=Math.max(this.min[1]+r,Math.min(this.max[1]-r,p.z));return p;}
  // küre itme (ragdoll): önce taban
  // çukur (ray hattı): taban sıfırın altında
  taban(p){const C=this.lv.cukur;if(C)for(const c of C)if(p.x>c[0]&&p.z>c[1]&&p.x<c[2]&&p.z<c[3])return c[4];return 0;}
  ball(p,r,f=.6,old){let hit=false;if(p.y<r){const t=this.taban(p);if(p.y<r+t){p.y=r+t;hit=true;}}const b=this._b;b.min.set(p.x-r,p.y-r,p.z-r);b.max.set(p.x+r,p.y+r,p.z+r);const c=this._c,o=this._t;let best=0,nx=0,ny=0,nz=0;this.col.shapecast({intersectsBounds:q=>q.intersectsBox(b),intersectsTriangle:t=>{t.closestPointToPoint(p,c);const d=c.distanceTo(p);if(d<r&&r-d>best){best=r-d;const k=d>1e-5?1/d:0;nx=(p.x-c.x)*k;ny=(p.y-c.y)*k;nz=(p.z-c.z)*k;}return false;}});if(best>0){p.x+=nx*best;p.y+=ny*best;p.z+=nz*best;hit=true;}if(this.K&&this.K.kure(p,r))hit=true;if(hit&&old){old.x+=(p.x-old.x)*f;old.z+=(p.z-old.z)*f;old.y+=(p.y-old.y)*.35;}return hit;}
  // ---------- yürüme ızgarası
  nav(){const S=this.cs=.35,[x0,z0]=this.min,nx=this.nx=Math.floor((this.max[0]-x0)/S),nz=this.nz=Math.floor((this.max[1]-z0)/S);const B=this.block=new Uint8Array(nx*nz);const b=new THREE.Box3(),I=new THREE.Matrix4();
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+(i+.5)*S,z=z0+(j+.5)*S,r=.27;b.min.set(x-r,.22,z-r);b.max.set(x+r,1.7,z+r);if(this.col.intersectsBox(b,I)||this.lv.cukur&&this.taban({x,z})<0)B[j*nx+i]=1;}
    // oyuncunun ulaşabildiği bileşen
    const st=this.lv.start.p;this.reach=new Uint8Array(nx*nz);let s=this.cell(st[0],st[2]);s=this.freeNear(s,true);const q=[s];this.reach[s]=1;while(q.length){const c=q.pop(),i=c%nx,j=c/nx|0;for(const [a,e] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+e;if(u<0||v<0||u>=nx||v>=nz)continue;const k=v*nx+u;if(!B[k]&&!this.reach[k]){this.reach[k]=1;q.push(k);}}}
    this.cost=new Float32Array(nx*nz);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){let c=0;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const a=i+u,e=j+v;if(a<0||e<0||a>=nx||e>=nz||B[e*nx+a])c+=.18;}this.cost[j*nx+i]=c;}
    this.G=new Float32Array(nx*nz);this.F=new Int32Array(nx*nz);this.gen=new Int32Array(nx*nz);this.gn=0;this.free=[];for(let k=0;k<nx*nz;k++)if(this.reach[k]&&this.cost[k]<.6)this.free.push(k);
    this.spots=this.lv.spots.map(s=>this.center(this.freeNear(this.cell(s[0],s[1]))));}
  cell(x,z){const i=Math.max(0,Math.min(this.nx-1,Math.floor((x-this.min[0])/this.cs))),j=Math.max(0,Math.min(this.nz-1,Math.floor((z-this.min[1])/this.cs)));return j*this.nx+i;}
  center(c,o=V()){return o.set(this.min[0]+(c%this.nx+.5)*this.cs,0,this.min[1]+((c/this.nx|0)+.5)*this.cs);}
  ok(c,any){return any?!this.block[c]:!!this.reach[c];}
  freeNear(c,any){if(this.ok(c,any))return c;const i=c%this.nx,j=c/this.nx|0;for(let r=1;r<14;r++){let best=-1,bd=1e9;for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){if(Math.max(Math.abs(u),Math.abs(v))!==r)continue;const a=i+u,e=j+v;if(a<0||e<0||a>=this.nx||e>=this.nz)continue;const k=e*this.nx+a;if(this.ok(k,any)&&u*u+v*v<bd){bd=u*u+v*v;best=k;}}if(best>=0)return best;}return c;}
  path(a,b,avoid){const nx=this.nx,s=this.freeNear(this.cell(a.x,a.z)),e=this.freeNear(this.cell(b.x,b.z));if(s===e)return [b.clone()];const gn=++this.gn,{G,F,gen,reach,cost}=this,ag=this.K&&this.K.agir;const ex=e%nx,ez=e/nx|0;const H=k=>{const x=Math.abs(k%nx-ex),z=Math.abs((k/nx|0)-ez);return Math.max(x,z)+.414*Math.min(x,z);};
    const hk=[],hv=[];const push=(k,v)=>{let i=hk.length;hk.push(k);hv.push(v);while(i){const p=(i-1)>>1;if(hv[p]<=v)break;hk[i]=hk[p];hv[i]=hv[p];i=p;}hk[i]=k;hv[i]=v;};const pop=()=>{const r=hk[0],k=hk.pop(),v=hv.pop();const n=hk.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&hv[c+1]<hv[c])c++;if(hv[c]>=v)break;hk[i]=hk[c];hv[i]=hv[c];i=c;}hk[i]=k;hv[i]=v;}return r;};
    G[s]=0;F[s]=-1;gen[s]=gn;push(s,H(s));let ok=false,it=0;while(hk.length&&it++<9000){const c=pop();if(c===e){ok=true;break;}const i=c%nx,j=c/nx|0;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){if(!u&&!v)continue;const a1=i+u,b1=j+v;if(a1<0||b1<0||a1>=nx||b1>=this.nz)continue;const k=b1*nx+a1;if(!reach[k])continue;if(u&&v&&(!reach[j*nx+a1]||!reach[b1*nx+i]))continue;const g=G[c]+(u&&v?1.414:1)*(1+cost[k]+(ag?ag[k]:0)+(avoid?avoid(k):0));if(gen[k]!==gn||g<G[k]-1e-5){gen[k]=gn;G[k]=g;F[k]=c;push(k,g+H(k));}}}
    if(!ok)return null;const P=[];for(let c=e;c!==-1;c=F[c])P.push(c);P.reverse();
    const out=[];let i=0;while(i<P.length-1){let j=Math.min(P.length-1,i+26);while(j>i+1&&!this.walk(P[i],P[j]))j--;out.push(this.center(P[j]));i=j;}return out;}
  walk(a,b){const ag=this.K&&this.K.agir,nx=this.nx,x0=a%nx,y0=a/nx|0,x1=b%nx,y1=b/nx|0;const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))*2;for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;for(const [u,v] of [[Math.floor(x),Math.floor(y)],[Math.ceil(x),Math.ceil(y)]])if(!this.reach[v*nx+u]||ag&&ag[v*nx+u])return false;}return true;}
}
