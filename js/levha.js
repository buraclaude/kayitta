// Haritaya özgü levha ve afişler: yazılar tuvale çizilir, altındaki yüzeyi çarpar; ışığı yüzeyden alır
import * as THREE from 'three';
const kur=new Map(); // tuval harita başına bir kez çizilir
function resim(id,L){if(!kur.has(id)){const c=document.createElement('canvas');c.width=L.W;c.height=L.H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,L.W,L.H);L.ciz(x);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=8;kur.set(id,{t,K:L.K});}return kur.get(id);}
export function levhaAgi(lv){const l=lv.levhalar;if(!l||!l.length)return null;const {t,K}=resim(lv.id,lv.levha),W=lv.levha.W,H=lv.levha.H,P=[],U=[],I=[];
  for(const q of l){const k=K[q.key];if(!k){console.warn('levha',q.key);continue;}const v=P.length/3,[x,y,w,h]=k;for(const p of q.p)P.push(p.x,p.y,p.z);const a=(x+w*q.u0+.5)/W,b=(x+w*q.u1-.5)/W,c=1-(y+h-.5)/H,d=1-(y+.5)/H;U.push(a,c,b,c,b,d,a,d);I.push(v,v+1,v+2,v,v+2,v+3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  const m=new THREE.Mesh(g,new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:THREE.CustomBlending,blendSrc:THREE.DstColorFactor,blendDst:THREE.ZeroFactor,uniforms:{t:{value:t}},
    vertexShader:'in vec3 position;in vec2 uv;uniform mat4 viewMatrix,projectionMatrix;out vec2 u;void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:'precision highp float;in vec2 u;uniform sampler2D t;out vec4 o;void main(){vec3 c=texture(t,u).rgb;o=vec4(c*c*.96+.012,1.);}'}));
  m.frustumCulled=false;m.renderOrder=-1;return m;}
