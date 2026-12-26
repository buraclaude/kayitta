// Önceden hesaplanmış ışığı (ışık haritası + yön + sondalar) yükler
import * as THREE from 'three';
const V='?v=3';
const tex=async url=>{const r=await fetch(url);if(!r.ok)throw Error('ışık '+url);const im=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});const t=new THREE.Texture(im);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.premultiplyAlpha=false;t.needsUpdate=true;t.onUpdate=()=>{t.onUpdate=null;im.close();};return t;}; // ekran kartına geçince bellekteki kopya bırakılır
// tek kanal: kapılar kapanınca ışığın ne kadarı kalıyor
const tek=async url=>{const t=await tex(url);t.format=THREE.RedFormat;return t;};
export function probesFrom(j){const s=atob(j.d),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const q=new Uint16Array(u.buffer),d=new Float32Array(q.length);for(let i=0;i<q.length;i++){d[i]=q[i]===65535?-1:(q[i]/65000)**2*j.pr;}let k=null;if(j.k){const b=atob(j.k);k=new Float32Array(b.length);for(let i=0;i<b.length;i++)k[i]=(b.charCodeAt(i)/255)**2*1.5;}return {o:j.o,s:j.s,n:j.n,d,k};}
const hazir=new Map();
export function cekBake(id,base='assets/'){if(!hazir.has(id)){const p=Promise.all([fetch(base+id+'.json'+V).then(r=>{if(!r.ok)throw Error('json');return r.json();}),tex(base+id+'-isik.webp'+V),tex(base+id+'-yon.webp'+V),tek(base+id+'-kapi.webp'+V)]);p.catch(()=>hazir.delete(id));hazir.set(id,p);}return hazir.get(id);}
// şebeke kesikken: aynı harita, yalnız pilli ışıklar
export async function loadGece(G,lv,id,esya,bosta){const ad=id+'-gece',[j,a,b,k]=await cekBake(ad);hazir.delete(ad);const [E,D]=await esya(lv,ad)||[];await bosta();if(G.lv!==lv){for(const t of [a,b,k])t.dispose();return;}G.setGece({tLM:a,tLD:b,tKR:k,range:j.range,probes:probesFrom(j),fog:lv.fog.a.map(x=>x*.04),E,D});}
export async function loadBake(G,id){
  const [j,a,b,k]=await cekBake(id);hazir.delete(id);
  G.setBake(a,b,j.range,probesFrom(j),k);return j;
}
