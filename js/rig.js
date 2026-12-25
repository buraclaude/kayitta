// İskelet: eklem konumlarından kemik matrisleri, iki kemikli IK, verlet ragdoll
import * as THREE from 'three';
import {ArmRig} from './arms.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const S2=(n,x,y,z)=>({[n+'L']:[-x,y,z],[n+'R']:[x,y,z]});
export const J={pelvis:[0,.935,.002],spine:[0,1.075,.005],chest:[0,1.255,.014],neck:[0,1.50,.013],head:[0,1.60,-.004],top:[0,1.80,-.004],...S2('sh',.2104,1.428,.0254),...S2('el',.4162,1.2299,.0192),...S2('wr',.5876,1.0456,-.0809),...S2('fi',.6456,.9768,-.1111),...S2('hi',.0884,.895,0),...S2('kn',.1095,.497,-.0163),...S2('an',.1170,.1016,.0145),...S2('to',.1435,.030,-.105)};
export const SEG=[['pelvis','spine'],['spine','chest'],['chest','neck'],['neck','head'],['head','top'],['shL','elL'],['elL','wrL'],['wrL','fiL'],['shR','elR'],['elR','wrR'],['wrR','fiR'],['hiL','knL'],['knL','anL'],['anL','toL'],['hiR','knR'],['knR','anR'],['anR','toR']];
export const JN=Object.keys(J);
const B0=SEG.map(([a,b])=>({a,b,p:V(...J[a]),d:V(...J[b]).sub(V(...J[a])).normalize()}));
const PAR=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15];
const LAT0=V(1,0,0);
const basis=(up,lat,m)=>{const x=lat.clone().addScaledVector(up,-lat.dot(up)).normalize(),z=x.clone().cross(up);return m.makeBasis(x,up,z);};
const T0=B0.map((b,i)=>i<5?basis(b.d,LAT0,new THREE.Matrix4()).invert():null);
const qa=new THREE.Quaternion(),m1=new THREE.Matrix4(),m2=new THREE.Matrix4(),v1=V(),v2=V(),v3=V();
export function boneMatrices(P,face,out,off){ // P: eklem -> Vector3, face: başın baktığı yön, off: kol kemiklerinin ek burulması
  const Q=boneMatrices.q||(boneMatrices.q=B0.map(()=>new THREE.Quaternion()));
  const hip=v1.copy(P.hiR).sub(P.hiL).normalize().clone(),sh=v2.copy(P.shR).sub(P.shL).normalize().clone(),mid=hip.clone().add(sh).normalize();
  for(let i=0;i<17;i++){const b=B0[i],d=v3.copy(P[b.b]).sub(P[b.a]).normalize();
    if(i<5){let lat=i===0?hip:i===1?mid:sh;if(i===4&&face){lat=face.clone().cross(d).normalize();}basis(d.clone(),lat,m1).multiply(T0[i]);Q[i].setFromRotationMatrix(m1);}
    else{const p=Q[PAR[i]];const w=b.d.clone().applyQuaternion(p);qa.setFromUnitVectors(w,d);Q[i].copy(qa).multiply(p);}
    const o=off&&off[i];if(o)qa.copy(Q[i]).multiply(o);else qa.copy(Q[i]);
    m1.makeRotationFromQuaternion(qa);m1.setPosition(P[b.a]);m2.makeTranslation(-b.p.x,-b.p.y,-b.p.z);m1.multiply(m2);out.set(m1.elements,i*16);
    if(i===6||i===9){const k=i===6?17:18,w=off&&off[k];if(w){m1.makeRotationFromQuaternion(qa.copy(Q[i]).multiply(w));const bb=v1.set(...J[b.b]);m1.setPosition(P[b.b]);m1.multiply(m2.makeTranslation(-bb.x,-bb.y,-bb.z));}out.set(m1.elements,k*16);}}
}
// ölüm anında kolların burulmasını sakla: ragdoll'a geçişte bilek dönmesin
export function armOffsets(P,face,bones){const o=boneMatrices.t||(boneMatrices.t=new Float32Array(19*16));boneMatrices(P,face,o);const Q=boneMatrices.q,r={},m=new THREE.Matrix4();for(const [i,p] of [[5,5],[6,6],[7,7],[8,8],[9,9],[10,10],[17,6],[18,9]]){m.fromArray(bones,i*16);r[i]=Q[p].clone().invert().multiply(new THREE.Quaternion().setFromRotationMatrix(m1.extractRotation(m)));}return r;}
export const rest=()=>{const o={};for(const k of JN)o[k]=V(...J[k]);return o;};
export function ik(a,t,l1,l2,pole,mid,end){const d=v1.copy(t).sub(a);let L=d.length();const mx=(l1+l2)*.998;if(L>mx)L=mx;if(L<Math.abs(l1-l2)+.01)L=Math.abs(l1-l2)+.01;d.normalize();const c=(l1*l1+L*L-l2*l2)/(2*l1*L),s=Math.sqrt(Math.max(0,1-c*c));const n=v2.copy(pole).addScaledVector(d,-pole.dot(d));if(n.lengthSq()<1e-6)n.set(0,0,-1);n.normalize();mid.copy(a).addScaledVector(d,c*l1).addScaledVector(n,s*l1);end.copy(a).addScaledVector(d,L);}
const len=(a,b)=>V(...J[a]).distanceTo(V(...J[b]));
export const LEN={ua:len('shL','elL'),la:len('elL','wrL'),ha:len('wrL','fiL'),th:len('hiL','knL'),sh:len('knL','anL'),ft:len('anL','toL')};
const ST=[...SEG.map(([a,b])=>[a,b,1]),['shL','shR',1],['hiL','hiR',1],['shL','chest',1],['shR','chest',1],['shL','neck',1],['shR','neck',1],['hiL','pelvis',1],['hiR','pelvis',1],['shL','hiL',.9],['shR','hiR',.9],['shL','hiR',.9],['shR','hiL',.9],['chest','pelvis',.8],['head','shL',.35],['head','shR',.35],['top','neck',.6],['spine','hiL',.8],['spine','hiR',.8],['spine','shL',.7],['spine','shR',.7],['knL','toL',.3],['knR','toR',.3]].map(([a,b,k])=>[a,b,len(a,b),k]);
const MIN=[['knL','knR',.13],['anL','anR',.12],['elL','elR',.30],['elL','pelvis',.17],['elR','pelvis',.17],['wrL','pelvis',.15],['wrR','pelvis',.15],['knL','shL',.42],['knR','shR',.42],['wrL','spine',.17],['wrR','spine',.17],['wrL','shL',.16],['wrR','shR',.16],['anL','hiL',.28],['anR','hiR',.28],['top','chest',.36]];
const RAD={pelvis:.13,spine:.12,chest:.13,neck:.07,head:.10,top:.05,shL:.075,shR:.075,elL:.05,elR:.05,wrL:.04,wrR:.04,fiL:.03,fiR:.03,hiL:.10,hiR:.10,knL:.07,knR:.07,anL:.055,anR:.055,toL:.040,toR:.040};
const MASS={pelvis:3,spine:3,chest:3,hiL:2,hiR:2,shL:2,shR:2,head:1.6};
export class Ragdoll{
  constructor(P,vel,W){this.W=W;this.p={};this.o={};this.t=0;this.still=0;this.on=true;for(const k of JN){this.p[k]=P[k].clone();this.o[k]=P[k].clone().addScaledVector(vel,-1/90);}this.acc=0;}
  hit(joint,imp){for(const k of JN){const d=this.p[k].distanceTo(this.p[joint]);const w=Math.exp(-d*d*9)/(MASS[k]||1);this.o[k].addScaledVector(imp,-w/90);}this.on=true;this.still=0;}
  step(dt){if(!this.on)return;this.acc=Math.min(.05,this.acc+dt);while(this.acc>=1/90){this.acc-=1/90;this.sub(1/90);}}
  sub(h){this.t+=h;const {p,o,W}=this;let mv=0;for(const k of JN){const a=p[k],b=o[k];const vx=(a.x-b.x)*.992,vy=(a.y-b.y)*.992,vz=(a.z-b.z)*.992;b.copy(a);a.x+=vx;a.y+=vy-9.8*h*h;a.z+=vz;mv=Math.max(mv,Math.abs(vx)+Math.abs(vy)+Math.abs(vz));}
    for(let it=0;it<7;it++){for(const [a,b,l,s] of ST){const A=p[a],B=p[b];const dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z,d=Math.hypot(dx,dy,dz)||1e-6;const ma=1/(MASS[a]||1),mb=1/(MASS[b]||1);const k=(d-l)/d*s/(ma+mb);A.x+=dx*k*ma;A.y+=dy*k*ma;A.z+=dz*k*ma;B.x-=dx*k*mb;B.y-=dy*k*mb;B.z-=dz*k*mb;}
      for(const [a,b,l] of MIN){const A=p[a],B=p[b];const dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z,d=Math.hypot(dx,dy,dz)||1e-6;if(d<l){const k=(d-l)/d*.4;A.x+=dx*k;A.y+=dy*k;A.z+=dz*k;B.x-=dx*k;B.y-=dy*k;B.z-=dz*k;}}
      // diz ve dirsek ters bükülmesin
      for(const s of ['L','R']){const h0=p['hi'+s],k0=p['kn'+s],a0=p['an'+s];const f=v1.copy(p.hiR).sub(p.hiL).cross(v2.copy(p.chest).sub(p.pelvis)).normalize().negate();const m=v3.copy(h0).add(a0).multiplyScalar(.5);const q=(k0.x-m.x)*f.x+(k0.y-m.y)*f.y+(k0.z-m.z)*f.z;if(q<.0){k0.addScaledVector(f,-q*.5);}}
      if(it%3===2)for(const k of JN)W.ball(p[k],RAD[k],.45,o[k]);}
    if(mv<.0016)this.still+=h;else this.still=0;if((this.still>.5&&this.t>1.2)||this.t>9)this.on=false;}
}
