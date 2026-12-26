// Elle kullanılan nesneler: küçük ağlar, yaklaşınca çıkan işlem ve ilerlemesi
import * as THREE from 'three';
import {Builder} from './geo.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
// haritanın yapı araçlarıyla kurulan, ışığını sondalardan alan bağımsız ağ
export function esyaAg(G,fn){const b=new Builder(77);fn(b);const g=b.finish(128,4).geo,n=g.attributes.position.count,l=new Float32Array(n),k=g.attributes.matl;for(let i=0;i<n;i++)l[i]=k.getX(i);g.setAttribute('layer',new THREE.BufferAttribute(l,1));g.deleteAttribute('matl');g.deleteAttribute('uv1');const m=new THREE.Mesh(g,G.dynMat(false));m.frustumCulled=false;return m;}
export class Nesneler{
  constructor(game){this.g=game;this.L=[];this.is=null;}
  temizle(tum){this.birak();for(const o of this.L)if(tum||!o.kal){for(const m of o.ag||[]){this.g.G.sDyn.remove(m);this.g.G.sShadow.remove(m);m.geometry.dispose();m.material.dispose();}o.sil=true;}this.L=this.L.filter(o=>!o.sil);}
  // o: p, ad (yazı), sure, uz, ok(), basla(), up(k), iptal(), bitir(), ag:[ağlar], kal: görevler arasında durur
  ekle(o){o.nesne=true;o.uz??=1.5;o.sure??=.5;this.L.push(o);for(const m of o.ag||[])this.g.G.sDyn.add(m);this.isikla(o);return o;}
  cikar(o){if(this.is&&this.is.o===o)this.is=null;for(const m of o.ag||[])this.g.G.sDyn.remove(m);this.L=this.L.filter(q=>q!==o);}
  isikla(o){const G=this.g.G,q=(o.isikP||o.p).clone();for(const m of o.ag||[]){if(m.isikli)continue;G.ambient(q,m.material.uniforms.amb.value);m.material.uniforms.pk.value=G.probeIdx(q);}}
  hepsi(){for(const o of this.L)this.isikla(o);}
  yakin(){const g=this.g,c=g.G.cam,f=V(0,0,-1).applyQuaternion(c.quaternion);let b=null,bs=-1;for(const o of this.L){if(o.kapali||o.ok&&!o.ok())continue;const q=o.p.clone().sub(c.position),d=q.length(),y=Math.hypot(o.p.x-g.pl.pos.x,o.p.z-g.pl.pos.z);if(y>o.uz||d>o.uz+1.3)continue;const k=q.dot(f)/(d||1);if(k<(o.bak??.70)||k<=bs)continue;const h=q.multiplyScalar(1/d);if(!g.W.los(c.position,o.p.clone().addScaledVector(h,-.16)))continue;bs=k;b=o;}return b;}
  bas(o){const g=this.g,pl=g.pl;if(this.is){this.birak();return;}this.is={o,t:0,hp:pl.hp};pl.mesgul=Math.max(pl.mesgul,.2);o.basla&&o.basla();g.ui.ilerle(.001);}
  birak(){const i=this.is;if(!i)return;this.is=null;i.o.iptal&&i.o.iptal(i.t/i.o.sure);this.g.ui.ilerle(0);}
  up(dt,inp){const i=this.is,g=this.g,pl=g.pl;if(!i)return;i.t+=dt;pl.mesgul=Math.max(pl.mesgul,.16);if(pl.dead||g.over&&!g.win||i.t>.2&&(Math.hypot(inp.x,inp.y)>.45||inp.fireP||inp.ads)||pl.hp<i.hp-1){this.birak();return;}i.hp=pl.hp;i.o.up&&i.o.up(i.t/i.o.sure,dt);g.ui.ilerle(Math.min(1,i.t/i.o.sure));if(i.t>=i.o.sure){this.is=null;g.ui.ilerle(0);i.o.bitir();}}
}
