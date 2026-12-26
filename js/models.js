// Gerçek modeller: sıkıştırılmış ağ + doku çiftleri, haritaya yerleştirme
import * as THREE from 'three';
import {L} from './textures.js';
export const CFG={base:'assets/'};
const V='?v=2',VI='?v=3';
const geos=new Map(),texs=new Map(),esya=new Map();
const al=async(u,d='m/')=>{const r=await fetch(CFG.base+d+u+V);if(!r.ok)throw Error('model '+u);return r;};
export async function geo(id){if(!geos.has(id))geos.set(id,(async()=>{const {H,p,n,u,B,W,I:f}=await (await al(id+'.json')).json(),V=H.v;
    const P=new Float32Array(V*3),N=new Int8Array(V*4),U=new Float32Array(V*2),I=new (H.big?Uint32Array:Uint16Array)(H.i);const [mn,mx]=H.b,[um,ux]=H.u;for(let i=0;i<V;i++){for(let k=0;k<3;k++){P[i*3+k]=mn[k]+(mx[k]-mn[k])*p[i*3+k]/65535;N[i*4+k]=n[i*3+k];}for(let k=0;k<2;k++)U[i*2+k]=um[k]+(ux[k]-um[k])*u[i*2+k]/65535;}
    for(let i=0,c=0;i<f.length;i++)I[i]=c+=f[i];return {H,P,N,U,B:B?new Uint8Array(B):null,W:W?new Uint8Array(W):null,I};})());return geos.get(id);}
const bmp=async r=>createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
export async function tex(G,id){if(!texs.has(id))texs.set(id,(async()=>{const [a,y]=await Promise.all(['-r','-y'].map(async s=>bmp(await al(id+s+'.webp','h/'))));const t=G.packTex(a,y);a.close();y.close();return t;})());return texs.get(id);}
// Hafif dokuyu yerinde tam boyuyla değiştirir. bosta(): takılma hissedilmeyecek bir anı bekler.
export async function tamBoy(G,id,bosta){const p=texs.get(id);if(!p)return;const t=await p;if(t.tam)return;t.tam=true;try{const [r,s]=await Promise.all(['-r','-y'].map(async s=>(await al(id+s+'.webp')).blob()));await bosta();const o={colorSpaceConversion:'none',premultiplyAlpha:'none'},[a,y]=await Promise.all([createImageBitmap(r,o),createImageBitmap(s,o)]);await bosta();if(texs.get(id)===p)G.packTex(a,y,1,t);a.close();y.close();}catch(e){t.tam=false;}}
// parça -> BufferGeometry (öznitelikler ortak)
export function part(g,names){const b=new THREE.BufferGeometry();const at=g.at||(g.at={position:new THREE.BufferAttribute(g.P,3),normal:new THREE.BufferAttribute(g.N,4,true),uv:new THREE.BufferAttribute(g.U,2),...(g.B?{skI:new THREE.BufferAttribute(g.B,4,false),skW:new THREE.BufferAttribute(g.W,4,true)}:{})});for(const k in at)b.setAttribute(k,at[k]);
  const l=names||Object.keys(g.H.parts);let c=0;for(const n of l)c+=g.H.parts[n][1];const I=new g.I.constructor(c);let o=0;for(const n of l){const [s,m]=g.H.parts[n];I.set(g.I.subarray(s,s+m),o);o+=m;}b.setIndex(new THREE.BufferAttribute(I,1));return b;}
const KAT={varil1:L.METALP,varil2:L.RUBBER,varil3:L.METALP,sandalye1:L.RUBBER,sandalye2:L.WOOD,sandalye3:L.RUBBER,sira:L.WOOD,tekerlekli:L.STEEL,masa:L.METALP,televizyon:L.WOOD,bank:L.WOOD,lastik:L.RUBBER,kanepe2:L.LEATHER,kanepe3:L.LEATHER,copposeti:L.FABRIC,pano:L.METALP,valiz:L.LEATHER,kitaplik:L.WOOD,sandik1:L.WOOD,sandik2:L.WOOD,raf:L.STEEL,koli:L.CARD,bariyer:L.CONCRETE,ocak:L.METALP,yanginsondur:L.STEEL,karyola:L.STEEL,sigorta:L.METALP,brandaliaraba:L.METALP};
const esyaAdlari=lv=>[...new Set(lv.b.models.map(m=>m.n))];
const cekEsya=id=>{if(!esya.has(id)){const p=fetch(CFG.base+id+'-esya.webp'+VI).then(r=>r.ok?r.blob():null);p.catch(()=>esya.delete(id));esya.set(id,p);}return esya.get(id);};
// haritanın dosyalarını önceden indirmeye başlatır
export function cekHarita(G,lv,id){cekEsya(id);for(const n of esyaAdlari(lv)){geo(n).catch(()=>{});tex(G,n).catch(()=>{});}}
// lv.b.models -> dünya uzayında birleşik ağlar (oda parçalarına bölünmüş)
export async function loadProps(G,lv,prog){
  const M=lv.b.models,names=lv.adlar=esyaAdlari(lv);for(const [id,t] of texs)if(KAT[id]!==undefined&&!names.includes(id)){texs.delete(id);t.then(x=>x.dispose());}
  let done=0;const gs={},ts={};await Promise.all(names.map(async n=>{[gs[n],ts[n]]=await Promise.all([geo(n),tex(G,n)]);prog&&prog(++done/names.length);}));
  let nv=0;for(const m of M)nv+=gs[m.n].H.v;const P=new Float32Array(nv*3),N=new Int8Array(nv*4),U=new Float32Array(nv*2),T=new Uint8Array(nv*4),K=new Uint8Array(nv),A=new Float32Array(nv*3);const v=new THREE.Vector3(),nm=new THREE.Matrix3(),ch=new Map();let o=0;
  for(const n of names)for(const m of M){if(m.n!==n)continue;const g=gs[n],V=g.H.v,e=m.m;nm.getNormalMatrix(e);const c=new THREE.Vector3(0,.4,0).applyMatrix4(e);let k=lv.boxes.findIndex(q=>c.x>q.min[0]&&c.z>q.min[2]&&c.x<q.max[0]&&c.z<q.max[2]);if(k<0)k=0;const t=m.t||[1,1,1],av=g.H.avg||[.3,.3,.3];
    for(let i=0;i<V;i++){v.set(g.P[i*3],g.P[i*3+1],g.P[i*3+2]).applyMatrix4(e);const j=o+i;P[j*3]=v.x;P[j*3+1]=v.y;P[j*3+2]=v.z;v.set(g.N[i*4],g.N[i*4+1],g.N[i*4+2]).applyMatrix3(nm).normalize().multiplyScalar(127);N[j*4]=v.x;N[j*4+1]=v.y;N[j*4+2]=v.z;U[j*2]=g.U[i*2];U[j*2+1]=g.U[i*2+1];for(let q=0;q<3;q++){T[j*4+q]=Math.min(255,t[q]*127.5);A[j*3+q]=av[q]*t[q];}T[j*4+3]=k;K[j]=KAT[n]??L.METALP;}
    const key=n+'|'+Math.floor(c.x/12)+'|'+Math.floor(c.z/12);let h=ch.get(key);if(!h)ch.set(key,h={n,I:[],box:new THREE.Box3()});for(let i=0;i<g.I.length;i++){const j=g.I[i]+o;h.I.push(j);h.box.expandByPoint(v.set(P[j*3],P[j*3+1],P[j*3+2]));}o+=V;}
  const E=new Uint8Array(nv*4).fill(128),D=new Uint8Array(nv*4).fill(128);
  lv.props={nv,P,N,K,A,at:{position:new THREE.BufferAttribute(P,3),normal:new THREE.BufferAttribute(N,4,true),uv:new THREE.BufferAttribute(U,2),tint:new THREE.BufferAttribute(T,4,true),bE:new THREE.BufferAttribute(E,4,true),bD:new THREE.BufferAttribute(D,4,true)},list:[...ch.values()].map(h=>({n:h.n,idx:new Uint32Array(h.I),box:h.box,tex:ts[h.n]}))};lv.props.tris=lv.props.list.reduce((a,h)=>a+h.idx.length/3,0);return lv;}
// köşe ışığı: kayıpsız webp; üstte E, ortada D, altta kapı oranı, piksel başına bir köşe
export async function propLight(lv,id){const r=await propOku(lv,id);if(!r)return false;const {bE,bD}=lv.props.at;bE.array.set(r[0]);bD.array.set(r[1]);bE.needsUpdate=bD.needsUpdate=true;return true;}
export async function propOku(lv,id){if(!lv.props||!lv.props.nv)return null;try{const bl=await cekEsya(id);if(!bl)return null;const im=await createImageBitmap(bl,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),n=lv.props.nv,w=im.width,h=im.height/3;if(w*h<n||w*(h-1)>=n)return null;const c=new OffscreenCanvas(w,h*3),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);im.close();const b=g.getImageData(0,0,w,h*3).data,E=new Uint8Array(n*4).fill(128),D=new Uint8Array(n*4).fill(128),o=w*h*4;for(let i=0;i<n*4;i+=4)for(let k=0;k<3;k++){E[i+k]=b[i+k];D[i+k]=b[o+i+k];if(k===0)E[i+3]=Math.min(255,b[2*o+i]*255/248+.5);}return [E,D];}catch(e){return null;}}
