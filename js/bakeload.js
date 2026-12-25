// Önceden hesaplanmış ışığı (ışık haritası + yön + sondalar) yükler
import * as THREE from 'three';
const V='?v=2';
const tex=async url=>{const r=await fetch(url);if(!r.ok)throw Error('ışık '+url);const im=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});const t=new THREE.Texture(im);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.premultiplyAlpha=false;t.needsUpdate=true;return t;};
export function probesFrom(j){const s=atob(j.d),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const q=new Uint16Array(u.buffer),d=new Float32Array(q.length);for(let i=0;i<q.length;i++){d[i]=q[i]===65535?-1:(q[i]/65000)**2*j.pr;}return {o:j.o,s:j.s,n:j.n,d};}
const hazir=new Map();
export function cekBake(id,base='assets/'){if(!hazir.has(id)){const p=Promise.all([fetch(base+id+'.json'+V).then(r=>{if(!r.ok)throw Error('json');return r.json();}),tex(base+id+'-isik.webp'+V),tex(base+id+'-yon.webp'+V)]);p.catch(()=>hazir.delete(id));hazir.set(id,p);}return hazir.get(id);}
export async function loadBake(G,id){
  const [j,a,b]=await cekBake(id);hazir.delete(id);
  G.setBake(a,b,j.range,probesFrom(j));return j;
}
