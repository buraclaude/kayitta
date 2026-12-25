// Kol iskeleti: omuz-dirsek-bilek IK, önkol burulması, 15 parmak eklemi
// kemik sırası: 0 üst kol, 1 önkol, 2 önkol ucu, 3 el, 4.. parmaklar (baş, işaret, orta, yüzük, serçe × 3)
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),M=()=>new THREE.Matrix4(),Q=()=>new THREE.Quaternion();
const bas=(d,n)=>{const y=d.clone().normalize(),x=n.clone().addScaledVector(y,-n.dot(y)).normalize(),z=x.clone().cross(y);return M().makeBasis(x,y,z);};
const rot=(p,ax,a)=>M().makeTranslation(p.x,p.y,p.z).multiply(M().makeRotationAxis(ax,a)).multiply(M().makeTranslation(-p.x,-p.y,-p.z));
export class ArmRig{
  constructor(j,side){const v=a=>V(...a);this.side=side;this.sh=v(j.sh);this.el=v(j.el);this.wr=v(j.wr);this.f=j.f.map(a=>a.map(v));this.l1=this.sh.distanceTo(this.el);this.l2=this.el.distanceTo(this.wr);
    const du=this.el.clone().sub(this.sh),df=this.wr.clone().sub(this.el),n=du.clone().cross(df).normalize();this.bn=n;this.Bu=bas(du,n).invert();this.Bf=bas(df,n).invert();this.df=df.clone().normalize();
    // el çerçevesi: F ileri (bilek->orta parmak), L işaret->serçe, D avuç içi
    const F=this.F=this.f[2][0].clone().sub(this.wr).normalize();const L=this.f[4][0].clone().sub(this.f[1][0]);L.addScaledVector(F,-L.dot(F)).normalize();this.L=L;this.D=side==='R'?L.clone().cross(F):F.clone().cross(L);
    // avuç yönü: parmaklar doğal olarak avuca bükülür
    const tip=this.f[2][2].clone().sub(this.f[2][0]);if(tip.dot(this.D)<0)this.D.negate();this.pc=this.wr.clone().lerp(this.f[2][0],.62).addScaledVector(this.D,.012);
    this.ax=this.f.map((q,i)=>{const d=q[1].clone().sub(q[0]).normalize();if(i===0){const to=this.f[1][0].clone().addScaledVector(this.D,.05).sub(q[0]).normalize();return d.clone().cross(to).normalize();}return d.cross(this.D).normalize();});
    this.H=M().makeBasis(this.F,this.D,this.L);this.out=new Float32Array(19*16);}
  // hedef çerçeveden el matrisi: p avuç merkezi, F ve D yönleri
  hand(p,F,D){const f=F.clone().normalize(),d=D.clone().addScaledVector(f,-D.dot(f)).normalize();let l=f.clone().cross(d);if(this.F.clone().cross(this.D).dot(this.L)<0)l.negate();const R=M().makeBasis(f,d,l).multiply(this.H.clone().transpose());const q=this.pc.clone().applyMatrix4(R);R.setPosition(p.x-q.x,p.y-q.y,p.z-q.z);return R;}
  fingers(P){const r=[];for(let i=0;i<5;i++){const a=P[i],j=this.f[i];let m=rot(j[0],this.D,a[0]*(this.side==='R'?1:-1));m.multiply(rot(j[0],this.ax[i],a[1]));if(i===0&&a[4])m.multiply(rot(j[0],j[1].clone().sub(j[0]).normalize(),a[4]*(this.side==='R'?1:-1)));const m1=m.clone().multiply(rot(j[1],this.ax[i],a[2])),m2=m1.clone().multiply(rot(j[2],this.ax[i],a[3]));r.push(m,m1,m2);}return r;}
  // S omuz, H el matrisi, pole dirsek yönü, P parmaklar -> kemik matrisleri
  solve(S,H,pole,P,out=this.out){const W=this.wr.clone().applyMatrix4(H);const d=W.clone().sub(S);let L=d.length();const mx=(this.l1+this.l2)*.999;let S0=S;if(L>mx){S0=W.clone().addScaledVector(d.normalize(),-mx);L=mx;}const dn=W.clone().sub(S0).normalize();const c=(this.l1**2+L*L-this.l2**2)/(2*this.l1*L),s=Math.sqrt(Math.max(0,1-c*c));const n=pole.clone().addScaledVector(dn,-pole.dot(dn)).normalize();const E=S0.clone().addScaledVector(dn,c*this.l1).addScaledVector(n,s*this.l1);this.E=E;
    const du=E.clone().sub(S0),df=W.clone().sub(E);let hn=du.clone().cross(df);if(hn.lengthSq()<1e-8)hn=n.clone().cross(dn);hn.normalize();
    const Ru=bas(du,hn).multiply(this.Bu),Rf=bas(df,hn).multiply(this.Bf);
    // el ile önkol arasındaki burulma
    const qf=Q().setFromRotationMatrix(Rf),qh=Q().setFromRotationMatrix(M().extractRotation(H)),r=qf.clone().invert().multiply(qh);const t=r.x*this.df.x+r.y*this.df.y+r.z*this.df.z;let tw=2*Math.atan2(t,r.w);if(tw>Math.PI)tw-=2*Math.PI;if(tw<-Math.PI)tw+=2*Math.PI;this.tw=tw;
    const pl=(R,a,A)=>{const q=a.clone().applyMatrix4(R);R.setPosition(A.x-q.x,A.y-q.y,A.z-q.z);return R;};
    const Mu=pl(Ru,this.sh,S0);const f0=Rf.clone().multiply(M().makeRotationAxis(this.df,tw*.25)),f1=Rf.clone().multiply(M().makeRotationAxis(this.df,tw*.80));
    const set=(m,i)=>out.set(m.elements,i*16);set(Mu,0);set(pl(f0,this.el,E),1);set(pl(f1,this.wr,W),2);set(H,3);const F=this.fingers(P);for(let i=0;i<15;i++)set(H.clone().multiply(F[i]),4+i);return out;}
}
export const mixP=(a,b,t)=>a.map((f,i)=>f.map((v,k)=>v+((b[i][k]??0)-v)*t));
export const OPEN=[[.0,.05,.10,.05,0],[.06,.12,.12,.08],[0,.12,.14,.08],[-.04,.14,.16,.10],[-.10,.16,.18,.10]];
