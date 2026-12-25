// Önceden hesaplanmış ışığı (ışık haritası + yön + sondalar) yükler
import * as THREE from 'three';
const tex=async url=>{const im=new Image();im.src=url;await im.decode();const t=new THREE.Texture(im);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.premultiplyAlpha=false;t.needsUpdate=true;return t;};
export function probesFrom(j){const s=atob(j.d),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const q=new Uint16Array(u.buffer),d=new Float32Array(q.length);for(let i=0;i<q.length;i++){d[i]=q[i]===65535?-1:(q[i]/65000)**2*j.pr;}return {o:j.o,s:j.s,n:j.n,d};}
export async function loadBake(G,id,base='assets/'){
  const [j,a,b]=await Promise.all([fetch(base+id+'.json').then(r=>{if(!r.ok)throw Error('json');return r.json();}),tex(base+id+'-isik.webp'),tex(base+id+'-yon.webp')]);
  G.setBake(a,b,j.range,probesFrom(j));return j;
}
