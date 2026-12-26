import * as THREE from 'three';
import * as S from './shaders.js';
import {levhaAgi} from './levha.js';
import {buildTextures,buildNoise,TILE_M,LAYERS,NOISE_GLSL} from './textures.js';

const V3=THREE.Vector3,M4=THREE.Matrix4;
const BIAS=new M4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
const RAW=(vs,fs,u,o={})=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:vs,fragmentShader:fs,uniforms:u,...o});

export class Gfx{
  constructor(canvas,q){
    this.q=q; // kalite: {scale,tex,sun,msaa,maxH}
    const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:!!q.keep});
    r.autoClear=false;r.debug.checkShaderErrors=!!window.HATA;r.shadowMap.autoUpdate=false;r.sortObjects=true;r.info.autoReset=false;
    this.cam=new THREE.PerspectiveCamera(78,16/9,.035,220);this.cam.rotation.order='YXZ';
    this.sStatic=new THREE.Scene();this.sSky=new THREE.Scene();this.sDyn=new THREE.Scene();this.sView=new THREE.Scene();this.sGlass=new THREE.Scene();this.sFx=new THREE.Scene();this.sDecal=new THREE.Scene();this.sKapi=new THREE.Scene();this.sShadow=new THREE.Scene();
    for(const s of [this.sStatic,this.sSky,this.sGlass,this.sDecal,this.sKapi,this.sFx])s.matrixWorldAutoUpdate=true;
    const v=x=>({value:x}),arr=(n,f)=>Array.from({length:n},f);
    this.U={tAlb:v(null),tNrm:v(null),tNoise:v(null),tLM:v(null),tLD:v(null),lmR:v(1),hasLM:v(0),tKR:v(null),tKA:v(null),kaO:v(new THREE.Vector4(0,0,1,1)),kaOn:v(0),wain:v(new THREE.Vector4(.1,.2,.18,1.4)),gr:v(new THREE.Vector4(1,0,3.3,0)),
      skyZ:v(new V3()),skyH:v(new V3()),skyG:v(new V3()),skyP:v(new THREE.Vector4()),tSun:v(null),tSun2:v(null),tFl:v(null),sunM:v(new M4()),sunM2:v(new M4()),flM:v(new M4()),sunDir:v(new V3(0,1,0)),sunCol:v(new V3()),
      flP:v(new V3()),flD:v(new V3(0,0,-1)),flC:v(new V3(9,9.3,10)),flOn:v(0),camPos:v(new V3()),ptP:v(arr(4,()=>new THREE.Vector4())),ptC:v(arr(4,()=>new V3())),dfP:v(arr(2,()=>new THREE.Vector4(0,0,0,0))),dfD:v(arr(2,()=>new THREE.Vector4(0,0,-1,0))),dfM:v(arr(2,()=>new THREE.Vector2())),elk:v(1),time:v(0),tEnv:v(null),
      pPos:v(arr(12,()=>new THREE.Vector4())),pMin:v(arr(12,()=>new THREE.Vector4(-50,-50,-50,0))),pMax:v(arr(12,()=>new THREE.Vector4(50,50,50,0))),envAvg:v(new Float32Array(12).fill(1)),
      tPrev:v(null),tPrevD:v(null),prevVP:v(new M4()),VP:v(new M4()),iVP:v(new M4()),res:v(new THREE.Vector2()),ssrOn:v(1),nf:v(new THREE.Vector2(.035,220)),
      tm:v(new Float32Array(LAYERS.map(n=>TILE_M[n]))),fr:v(0),fogA:v(new V3()),fog:v(new THREE.Vector4(.02,.6,1,1))};
    // tam ekran geçişi
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));this.tri=g;
    this.fsS=new THREE.Scene();this.fsM=new THREE.Mesh(g);this.fsM.frustumCulled=false;this.fsS.add(this.fsM);this.fsC=new THREE.Camera();
    const U=this.U;const P=(fs,u)=>RAW(S.FS_V,fs,{...u,fr:U.fr},{depthTest:false,depthWrite:false});
    this.P={ao:P(S.AO_F,{tD:v(null),nf:U.nf,px:v(new THREE.Vector2()),pj:v(new THREE.Vector4())}),
      aob:P(S.AOB_F,{tA:v(null),tD:v(null),px:v(new THREE.Vector2()),nf:U.nf}),
      vol:P(S.VOL_F,{tD:v(null),...this.pick(['tNoise','iVP','camPos','fogA','fog','nf','time','ptP','ptC','dfP','dfD','dfM','tSun','tSun2','tFl','sunM','sunM2','flM','sunDir','sunCol','flP','flD','flC','flOn'])}),
      comp:P(S.COMP_F,{tC:v(null),tD:v(null),tA:v(null),tV:v(null),tH:v(null),nf:U.nf,px:v(new THREE.Vector2()),pxV:v(new THREE.Vector2()),jt:v(new THREE.Vector2()),iVP:U.iVP,prevVP:v(new M4()),camPos:U.camPos,aoK:v(.85),reset:v(1)}),mb:P(S.MB_F,{tC:v(null),tD:v(null),nf:U.nf,px:v(new THREE.Vector2()),iVP:U.iVP,prevVP:v(new M4()),mb:v(.55)}),
      down:P(S.DOWN_F,{t:v(null),px:v(new THREE.Vector2()),first:v(0)}),up:P(S.UP_F,{t:v(null),b:v(null),px:v(new THREE.Vector2()),k:v(.62)}),
      exp:P(S.EXP_F,{t:v(null),pv:v(null),dt:v(.016),reset:v(1),ex:v(new THREE.Vector4(.16,-3,6,3))}),
      lens:P(S.LENS_F,{tC:v(null),tB:v(null),tE:v(null),tNoise:U.tNoise,tDirt:v(null),lens:v(new THREE.Vector4(.90,1.10,.85,.075)),rs:v(new THREE.Vector2()),asp:v(new THREE.Vector2(16/9,1)),ca:v(.010),time:U.time,dmg:v(0),grain:v(1),blood:v(0),mos:v(1),flashy:v(0),heads:v(arr(8,()=>new THREE.Vector4())),wb:v(new V3(1,1,1)),hal:v(new V3()),dead:v(0),crack:v(0),kip:v(0),tD:v(null),nf:U.nf}),
      isp:P(S.ISP_F,{t:v(null),tE:v(null),px:v(new THREE.Vector2()),time:U.time,grain:v(1),comp:v(1),sharp:v(1),glitch:v(0)})};
    // malzemeler
    const su=this.pick(['elk','tAlb','tNrm','tNoise','tLM','tLD','lmR','hasLM','tKR','tKA','kaO','kaOn','wain','gr','skyZ','skyH','skyG','skyP','tSun','tSun2','tFl','sunM','sunM2','flM','sunDir','sunCol','flP','flD','flC','flOn','camPos','ptP','ptC','dfP','dfD','dfM','time','fr','tEnv','pPos','pMin','pMax','envAvg','tPrev','tPrevD','prevVP','VP','res','ssrOn','nf']);
    this.mStatic=RAW(S.STATIC_V,S.STATIC_F,su,{side:THREE.FrontSide});
    this.dynU=this.pick(['tAlb','tNrm','tNoise','skyZ','skyH','skyG','skyP','tSun','tSun2','tFl','sunM','sunM2','flM','sunDir','sunCol','flP','flD','flC','flOn','camPos','ptP','ptC','dfP','dfD','dfM','time','fr','tEnv','pPos','pMin','pMax','envAvg','tm']);
    this.mDepth=RAW(S.DEPTH_V(false),S.DEPTH_F,{},{side:THREE.DoubleSide,colorWrite:false});
    this.skyMesh=new THREE.Mesh(g,RAW(S.SKY_V,S.SKY_F,this.pick(['skyZ','skyH','skyG','skyP','tNoise','iVP','camPos','sunDir','sunCol']),{depthWrite:false,depthFunc:THREE.LessEqualDepth}));this.skyMesh.frustumCulled=false;this.sSky.add(this.skyMesh);
    this.mGlass=RAW(S.GLASS_V,S.GLASS_F,this.pick(['elk','tNoise','skyZ','skyH','skyG','skyP','tSun','tSun2','tFl','sunM','sunM2','flM','sunDir','sunCol','flP','flD','flC','flOn','camPos','ptP','ptC','dfP','dfD','dfM','time','tEnv','pPos','pMin','pMax','envAvg']),{transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
    const dt=(w,cmp,type)=>{const t=new THREE.WebGLRenderTarget(w,w,{format:THREE.RedFormat,type:THREE.UnsignedByteType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});t.depthTexture=new THREE.DepthTexture(w,w,type||THREE.UnsignedIntType);t.depthTexture.compareFunction=THREE.LessEqualCompare;t.depthTexture.minFilter=t.depthTexture.magFilter=THREE.LinearFilter;return t;};
    this.rtSun=dt(q.sun);this.rtSun2=dt(1024);this.rtFl=dt(q.fl||1024);U.tSun.value=this.rtSun.depthTexture;U.tSun2.value=this.rtSun2.depthTexture;U.tFl.value=this.rtFl.depthTexture;
    this.sunCam=new THREE.OrthographicCamera(-1,1,1,-1,.1,200);this.sunCam2=new THREE.OrthographicCamera(-9,9,9,-9,.1,80);this.flCam=new THREE.PerspectiveCamera(74,1,.12,45);
    this.flFrame=0;this.first=true;this.pvp=new M4();this.par=0;this.angV=new THREE.Vector2();
    this.state={dmg:0,blood:0,crack:0,dead:0,glitch:0,mos:1,grain:1,comp:1,heads:[],flash:0,kip:0};
  }
  pick(k){const o={};for(const n of k)o[n]=this.U[n];return o;}
  dynMat(skin,extra={}){return RAW(S.DYN_V(skin),S.DYN_F,{...this.dynU,amb:{value:Array.from({length:6},()=>new V3(.2,.2,.2))},pk:{value:0},vm:{value:0},heat:{value:0},wetB:{value:0},tints:{value:Array.from({length:6},()=>new V3(1,1,1))},...(skin?{bones:{value:new Float32Array(S.NB*16)}}:{}),...extra},{side:THREE.DoubleSide});}
  // UV dokulu malzeme. kind: 0 silah, 1 insan, 2 kol
  texMat(tx,kind,skin,extra={}){return RAW(S.TEX_V(skin),S.TEX_F(kind),{...this.dynU,tA:{value:tx.tA},tB:{value:tx.tB},amb:{value:Array.from({length:6},()=>new V3(.2,.2,.2))},pk:{value:0},vm:{value:0},heat:{value:0},tints:{value:Array.from({length:3},()=>new V3(1,1,1))},...(skin?{bones:{value:new Float32Array(S.NB*16)}}:{}),...extra},{side:THREE.DoubleSide});}
  propMat(tx,dust=1){return RAW(S.PROP_V,S.PROP_F,{...this.pick(['tNoise','lmR','hasLM','tKA','kaO','kaOn','gr','skyZ','skyH','skyG','skyP','tSun','tSun2','tFl','sunM','sunM2','flM','sunDir','sunCol','flP','flD','flC','flOn','camPos','ptP','ptC','dfP','dfD','dfM','time','fr','tEnv','pPos','pMin','pMax','envAvg']),tA:{value:tx.tA},tB:{value:tx.tB},dust:{value:dust}},{side:THREE.DoubleSide});}
  // webp çifti -> tA (renk+pürüz), tB (normal+metal), mip zinciriyle
  packTex(im,sh,k=1,ust=null){const r=this.r,w=Math.round(im.width/k),h=Math.round(im.height/k);this.pkM||=RAW(S.FS_V,`precision highp float;precision highp int;uniform sampler2D a,y;uniform int k,m;out vec4 o;void main(){ivec2 q=ivec2(gl_FragCoord.xy)*k;ivec2 z=textureSize(a,0);vec4 s=vec4(0.);for(int i=0;i<k*k;i++){ivec2 p=q+ivec2(i%k,i/k);if(m==0)s+=vec4(texelFetch(a,p,0).rgb,texelFetch(y,p+ivec2(0,z.y),0).r);else s+=vec4(texelFetch(y,p,0).r,texelFetch(y,p+ivec2(z.x,0),0).r,texelFetch(y,p+z,0).r,1.);}o=s/float(k*k);}`,{a:{value:null},y:{value:null},k:{value:1},m:{value:0}},{depthTest:false,depthWrite:false});
    const up=b=>{const t=new THREE.Texture(b);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.NearestFilter;t.premultiplyAlpha=false;t.needsUpdate=true;return t;};const ta=up(im),ty=up(sh),u=this.pkM.uniforms;u.a.value=ta;u.y.value=ty;u.k.value=k;const out=[];
    for(const m of [0,1]){let t=ust&&ust.rt[m];if(t)t.setSize(w,h);else t=new THREE.WebGLRenderTarget(w,h,{type:THREE.UnsignedByteType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:8});u.m.value=m;this.fs(this.pkM,t);out.push(t);}
    r.setRenderTarget(null);ta.dispose();ty.dispose();return ust||{rt:out,tA:out[0].texture,tB:out[1].texture,dispose(){out[0].dispose();out[1].dispose();}};}
  depthMat(bones){return RAW(S.DEPTH_V(true),S.DEPTH_F,{bones},{side:THREE.DoubleSide});}
  fs(m,rt){this.fsM.material=m;this.r.setRenderTarget(rt);this.r.render(this.fsS,this.fsC);}
  // Gölgelendiricileri aynı anda derletir; yoksa ilk karede tek tek beklenir ve ekran saniyelerce donar.
  async derle(ms){const son=[];for(let i=0;i<ms.length;i+=4){const s=new THREE.Scene();for(const m of ms.slice(i,i+4)){const k=new THREE.Mesh(this.tri,m);k.frustumCulled=false;s.add(k);}son.push(this.r.compileAsync(s,this.fsC));await new Promise(r=>setTimeout(r));}await Promise.all(son);}
  derleSahneler(){return Promise.all([this.sFx,this.sDecal,this.sView,this.sDyn,this.sKapi].map(s=>this.r.compileAsync(s,this.cam)));}
  async init(progress){
    const T=buildTextures(this.r,this.q.tex),bos={tA:null,tB:null};this.ornek=[this.propMat(bos),this.texMat(bos,0,false),this.texMat(bos,1,true),this.texMat(bos,2,true),this.dynMat(false),this.depthMat({value:new Float32Array(S.NB*16)})];
    this.derleme=this.derle([this.mStatic,this.mDepth,this.skyMesh.material,this.mGlass,...this.ornek,...Object.values(this.P)]);await this.derle(T.mats);
    let t0=performance.now();for(let i=0;i<T.count;i++){T.step(i);if(progress)progress((i+1)/T.count);if(performance.now()-t0>12){await new Promise(r=>setTimeout(r));t0=performance.now();}}T.finish();
    this.U.tAlb.value=T.A.texture;this.U.tNrm.value=T.N.texture;this.U.tNoise.value=buildNoise(this.r);
    // lens kiri / kan / çatlak haritası
    const d=new THREE.WebGLRenderTarget(1024,576,{type:THREE.UnsignedByteType,depthBuffer:false});
    const m=RAW(S.FS_V,`precision highp float;precision highp int;in vec2 v;out vec4 o;${NOISE_GLSL}
      void main(){vec2 p=v*vec2(1.78,1.);float a=fbm(p*.5,4,5,3);float sm=smoothstep(.02,.35,a)*.7+smoothstep(.0,.0,0.);for(int i=0;i<26;i++){vec3 r=h3(ivec2(i,3),5);vec2 c=r.xy*vec2(1.78,1.);float R=.008+.055*r.z*r.z*r.z;float q=length((p-c)*vec2(1.,.85+.3*r.y));sm+=smoothstep(R,R*.6,q)*(.25+.35*r.x);}
      for(int i=0;i<3;i++){vec3 r=h3(ivec2(i,8),6);float an=r.x*3.;vec2 q=p-r.yz*vec2(1.78,1.);float s=dot(q,vec2(cos(an),sin(an)));float t=dot(q,vec2(-sin(an),cos(an)));sm+=.35*smoothstep(.09,.0,abs(t+.05*s*s))*smoothstep(.5,.0,abs(s))*(.6+.8*fbm(vec2(t*6.,s*.3),8,3,i));}
      float e=length((v-.5)*vec2(1.25,1.45));float bl=0.;for(int i=0;i<60;i++){vec3 r=h3(ivec2(i,30),7);vec2 c=r.xy*vec2(1.78,1.);float R=.006+.07*pow(r.z,6.);float q=length(p-c)+.012*fbm(p*.5,20,3,4);bl=max(bl,smoothstep(R,R*.85,q)*(.35+.65*fract(r.z*37.)));}bl=max(bl*.95,smoothstep(.45,1.0,e+.35*fbm(p*.5,7,5,40)));
      vec2 cc=vec2(1.32,.36);vec2 q=p-cc;float an=atan(q.y,q.x),L=length(q);float cr=0.;float id=floor((an+3.1416)/6.2832*13.+.6*sin(L*9.));for(int i=0;i<13;i++){float A=float(i)/13.*6.2832-3.1416+.35*(h3(ivec2(i,2),3).x-.5);float d=abs(sin(an-A-.18*sin(L*(7.+float(i))+float(i))))*L;if(cos(an-A)>0.)cr=max(cr,smoothstep(.0032,.0006,d)*step(L,.18+.8*h3(ivec2(i,5),3).y));}
      float ring=smoothstep(.003,.0,abs(L-.09-.02*sin(an*6.)))+smoothstep(.003,.0,abs(L-.22-.03*sin(an*5.+1.)))*step(.2,sin(an*3.));cr=max(cr,ring);cr=max(cr,smoothstep(.02,.008,L));
      o=vec4(clamp(sm,0.,1.),clamp(bl,0.,.995),cr,L<.95?fract(id*.377+floor(L*7.)*.21):.5);}`,{},{depthTest:false});
    this.fs(m,d);m.dispose();this.P.lens.uniforms.tDirt.value=d.texture;
    this.resize();
  }
  resize(){
    const W=this.yan?innerHeight:innerWidth,H=this.yan?innerWidth:innerHeight,q=this.q;const dpr=Math.min(devicePixelRatio||1,2);let h=Math.min(H*dpr,q.maxH)*q.scale;h=Math.round(h/2)*2;const w=Math.round(h*W/H/2)*2;if(w===this.w&&h===this.h)return;this.w=w;this.h=h;
    this.r.setPixelRatio(1);this.r.setSize(w,h,false);
    for(const t of this.rts||[])t.dispose();const hf={type:THREE.HalfFloatType,depthBuffer:false};const mk=(a,b,o)=>new THREE.WebGLRenderTarget(Math.max(1,a|0),Math.max(1,b|0),o);
    const scn=()=>{const t=mk(w,h,{type:THREE.HalfFloatType,samples:0,depthBuffer:true});t.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);return t;};
    this.rtS=[scn(),scn()];this.rtAO=mk(w/2,h/2,{type:THREE.UnsignedByteType,format:THREE.RedFormat,depthBuffer:false});this.rtAO2=mk(w/2,h/2,{type:THREE.UnsignedByteType,format:THREE.RedFormat,depthBuffer:false});
    this.rtV=mk(w/3,h/3,hf);this.rtC=mk(w,h,hf);this.rtH=[mk(w,h,hf),mk(w,h,hf)];this.rtB=[];for(let i=1;i<=6;i++)this.rtB.push(mk(w>>i,h>>i,hf));this.rtU=[];for(let i=1;i<=5;i++)this.rtU.push(mk(w>>i,h>>i,hf));
    this.rtE=[0,1].map(()=>mk(1,1,{type:q.tex<=512?THREE.HalfFloatType:THREE.FloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false}));
    this.rtL=mk(w,h,{type:THREE.UnsignedByteType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
    this.rts=[...this.rtS,this.rtAO,this.rtAO2,this.rtV,this.rtC,...this.rtH,...this.rtB,...this.rtU,...this.rtE,this.rtL];this.first=true;
    this.U.res.value.set(w,h);this.asp=w/h;const L=this.P.lens.uniforms;L.asp.value.set(w/h,1);const K=L.lens.value.x,ov=L.lens.value.y;this.tanX=Math.tan(K)*ov;this.cam.aspect=w/h;this.cam.fov=2*Math.atan(this.tanX/this.cam.aspect)*180/Math.PI;this.baseFov=this.cam.fov;this.cam.updateProjectionMatrix();
  }
  setLevel(lv){ // lv: maps.js çıktısı
    this.U.kaOn.value=0;this.kapiK=null;
    for(const s of [this.sStatic,this.sGlass])while(s.children.length){const c=s.children[0];s.remove(c);if(c.geometry)c.geometry.dispose();}
    if(this.lv&&this.lv!==lv){this.lv.built.geo.dispose();}this.lv=lv;const U=this.U,b=lv.built;
    for(const [st,ct] of b.groups){const g=new THREE.BufferGeometry();for(const k in b.geo.attributes)g.setAttribute(k,b.geo.attributes[k]);g.setIndex(new THREE.BufferAttribute(b.geo.index.array.slice(st,st+ct),1));
      const bx=new THREE.Box3(),p=b.geo.attributes.position,ix=g.index.array,t=new V3();for(let i=0;i<ix.length;i++){t.fromBufferAttribute(p,ix[i]);bx.expandByPoint(t);}g.boundingBox=bx;g.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());
      const m=new THREE.Mesh(g,this.mStatic);this.sStatic.add(m);}
    if(lv.props)for(const p of lv.props.list){const g=new THREE.BufferGeometry();for(const k in lv.props.at)g.setAttribute(k,lv.props.at[k]);g.setIndex(new THREE.BufferAttribute(p.idx,1));g.boundingBox=p.box;g.boundingSphere=p.box.getBoundingSphere(new THREE.Sphere());const m=new THREE.Mesh(g,p.mat||(p.mat=this.propMat(p.tex,lv.tozluluk??1)));this.sStatic.add(m);}
    if(lv.glass.length){const P=[],N=[],Gu=[],I=[];lv.glass.forEach((q,i)=>{const n=q.p[1].clone().sub(q.p[0]).cross(q.p[3].clone().sub(q.p[0])).normalize();const v0=P.length/3;q.p.forEach((c,k)=>{P.push(c.x,c.y,c.z);N.push(n.x,n.y,n.z);Gu.push(k===1||k===2?q.w:0,k>1?q.h:0,q.brk);});I.push(v0,v0+1,v0+2,v0,v0+2,v0+3);});
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('gu',new THREE.Float32BufferAttribute(Gu,3));g.setIndex(I);this.glassMesh=new THREE.Mesh(g,this.mGlass);this.glassMesh.frustumCulled=false;this.sGlass.add(this.glassMesh);}
    if(this.levha){this.sDecal.remove(this.levha);this.levha.geometry.dispose();this.levha.material.dispose();}this.levha=levhaAgi(lv);if(this.levha)this.sDecal.add(this.levha);
    const s=lv.sky;U.skyZ.value.set(...s.z);U.skyH.value.set(...s.h);U.skyG.value.set(...s.g);U.skyP.value.set(s.cloud??.6,s.trees??1,0,0);U.sunDir.value.set(...lv.sun.dir).normalize();U.sunCol.value.set(...lv.sun.col);
    U.wain.value.set(...lv.wain);U.gr.value.set(lv.dirt??1,lv.wet??0,lv.H??3.3,0);U.fogA.value.set(...lv.fog.a);U.fog.value.set(lv.fog.d,lv.fog.g??.6,lv.fog.sun??1,lv.fog.fl??1);
    this.lk=lv.lk??1;U.flC.value.set(9,9.3,10).multiplyScalar(this.lk);this.poz=lv.exposure;this.P.lens.uniforms.wb.value.set(...(lv.wb||[1,1,1]));
    lv.boxes.forEach((q,i)=>{U.pMin.value[i].set(...q.min,0);U.pMax.value[i].set(...q.max,0);U.pPos.value[i].set(...(q.pos||[(q.min[0]+q.max[0])/2,(q.min[1]+q.max[1])/2,(q.min[2]+q.max[2])/2]),0);});
    // statik güneş gölgesi
    const c=this.sunCam,bb=new THREE.Box3(new V3(...lv.bounds[0]),new V3(...lv.bounds[1])),ctr=bb.getCenter(new V3());c.position.copy(ctr).addScaledVector(U.sunDir.value,70);c.up.set(0,1,0);c.lookAt(ctr);c.updateMatrixWorld();const inv=c.matrixWorld.clone().invert(),t=new V3();let X=0,Y=0,Z0=1e9,Z1=-1e9;for(let i=0;i<8;i++){t.set(i&1?bb.max.x:bb.min.x,i&2?bb.max.y:bb.min.y,i&4?bb.max.z:bb.min.z).applyMatrix4(inv);X=Math.max(X,Math.abs(t.x));Y=Math.max(Y,Math.abs(t.y));Z0=Math.min(Z0,-t.z);Z1=Math.max(Z1,-t.z);}
    c.left=-X;c.right=X;c.top=Y;c.bottom=-Y;c.near=Math.max(.1,Z0-2);c.far=Z1+2;c.updateProjectionMatrix();U.sunM.value.copy(BIAS).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    this.gunesCiz();
    this.r.setRenderTarget(this.rtSun2);this.r.clear();this.r.setRenderTarget(this.rtFl);this.r.clear();this.first=true;
  }
  // sabit güneş gölgesi; ek: duran kapı kanatları
  gunesCiz(ek=[]){const r=this.r;r.setRenderTarget(this.rtSun);r.clear();if(this.lv.sun.col[1]>0){this.sStatic.overrideMaterial=this.mDepth;r.render(this.sStatic,this.sunCam);this.sStatic.overrideMaterial=null;if(ek.length){const P=ek.map(m=>m.parent),s=this.sEk||(this.sEk=new THREE.Scene());ek.forEach(m=>s.add(m));r.render(s,this.sunCam);ek.forEach((m,i)=>P[i].add(m));}}r.setRenderTarget(null);}
  // ikinci ışık takımı: şebeke kesikken. İki takım yer değiştirir, ikisi de bellekte kalır
  setGece(g){this.geceSil();this.gece=g;for(const t of [g.tLM,g.tLD,g.tKR])if(t)this.r.initTexture(t);}
  geceSil(){const g=this.gece;this.gece=null;if(g)for(const t of [g.tLM,g.tLD,g.tKR])if(t)t.dispose();}
  isikK(k){this.U.lmR.value=(this.rng||1)*k;if(this.acik!==false)this.U.elk.value=k;}
  elektrik(ac){const g=this.gece,U=this.U,at=this.lv.props&&this.lv.props.at;if(!g||(this.acik!==false)===ac)return false;const e={tLM:U.tLM.value,tLD:U.tLD.value,tKR:U.tKR.value,range:this.rng,probes:this.probes,fog:U.fogA.value.toArray(),E:at&&at.bE.array,D:at&&at.bD.array};
    U.tLM.value=g.tLM;U.tLD.value=g.tLD;U.tKR.value=g.tKR;this.rng=U.lmR.value=g.range;this.probes=g.probes;U.fogA.value.set(...g.fog);if(at&&g.E){at.bE.array=g.E;at.bD.array=g.D;at.bE.needsUpdate=at.bD.needsUpdate=true;}this.gece=e;this.acik=ac;U.elk.value=ac?1:0;this.captureEnv();return true;}
  setBake(lm,ld,range,probes,kr){this.geceSil();this.acik=true;this.rng=range;this.kapiVar=!!kr;const U=this.U;U.elk.value=1;for(const [k,v] of [['tLM',lm],['tLD',ld],['tKR',kr||null]]){const o=U[k].value;if(o&&o!==v)o.dispose();}U.tLM.value=lm;U.tLD.value=ld;U.lmR.value=range;U.hasLM.value=1;this.probes=probes;}
  // ışık sondası ızgarasından 6 yönlü ortam
  ambient(p,out){const g=this.probes;if(!g){for(const a of out)a.set(.25,.25,.25);return;}const kk=g.k&&this.kapiK?this.kapiK(p):0;const f=(x,o,s,n)=>Math.max(0,Math.min(n-1.001,(x-o)/s));const x=f(p.x,g.o[0],g.s[0],g.n[0]),y=f(p.y,g.o[1],g.s[1],g.n[1]),z=f(p.z,g.o[2],g.s[2],g.n[2]);const ix=x|0,iy=y|0,iz=z|0,fx=x-ix,fy=y-iy,fz=z-iz;
    for(let k=0;k<6;k++)out[k].set(0,0,0);let W=0;for(let i=0;i<8;i++){const a=ix+(i&1),b=iy+(i>>1&1),c=iz+(i>>2);const id=(a+g.n[0]*(b+g.n[1]*c))*6*3;let w=(i&1?fx:1-fx)*(i&2?fy:1-fy)*(i&4?fz:1-fz)+1e-4;const d=g.d;if(d[id]<0)continue;W+=w;const ku=id/3;for(let k=0;k<6;k++){const q=kk>0?w*(1+(Math.max(.2,g.k[ku+k])-1)*kk):w;out[k].x+=d[id+k*3]*q;out[k].y+=d[id+k*3+1]*q;out[k].z+=d[id+k*3+2]*q;}}
    if(W>0)for(let k=0;k<6;k++)out[k].multiplyScalar(1/W);}
  probeIdx(p){const b=this.lv.boxes;const k=b.findIndex(q=>p.x>q.min[0]&&p.z>q.min[2]&&p.x<q.max[0]&&p.z<q.max[2]);return k<0?0:k;}
  captureEnv(){ // her oda için sekizyüzlü yansıma haritası
    const n=128,U=this.U,r=this.r;if(!this.env){this.env=new THREE.WebGLArrayRenderTarget(n,n,12,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,depthBuffer:false});const t=this.env.texture;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;this.cubeRT=new THREE.WebGLCubeRenderTarget(n,{type:THREE.HalfFloatType,generateMipmaps:false});
      this.cube=new THREE.CubeCamera(.05,150,this.cubeRT);this.octM=RAW(S.FS_V,`precision highp float;uniform samplerCube t;in vec2 v;out vec4 o;void main(){vec2 p=(v-.008)/.984*2.-1.;vec3 d=vec3(p.x,1.-abs(p.x)-abs(p.y),p.y);if(d.y<0.)d.xz=(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.);o=vec4(min(texture(t,normalize(d)).rgb,vec3(40.)),1.);}`,{t:{value:this.cubeRT.texture}},{depthTest:false});}
    U.tEnv.value=null;U.ssrOn.value=0;U.flOn.value=0;for(const p of U.ptP.value)p.w=0;const amb=Array.from({length:6},()=>new V3());
    this.lv.boxes.forEach((b,i)=>{const p=U.pPos.value[i];this.ambient(p,amb);let s=0;for(const a of amb)s+=a.x*.2126+a.y*.7152+a.z*.0722;U.envAvg.value[i]=Math.max(1e-4,s/6);
      this.cube.position.set(p.x,p.y,p.z);this.cube.updateMatrixWorld();U.camPos.value.set(p.x,p.y,p.z);
      if(this.cube.coordinateSystem!==r.coordinateSystem){this.cube.coordinateSystem=r.coordinateSystem;this.cube.updateCoordinateSystem();}
      this.cube.children.forEach((c,f)=>{r.setRenderTarget(this.cubeRT,f);r.clear();c.updateMatrixWorld();U.iVP.value.copy(c.projectionMatrix).multiply(c.matrixWorldInverse).invert();r.render(this.sStatic,c);r.render(this.sSky,c);});
      this.fsM.material=this.octM;r.setRenderTarget(this.env,i);r.render(this.fsS,this.fsC);});
    r.setRenderTarget(null);const gl=r.getContext(),t=r.properties.get(this.env.texture).__webglTexture;r.state.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);r.state.unbindTexture();U.tEnv.value=this.env.texture;U.ssrOn.value=this.q.ssr?1:0;this.first=true;
  }
  render(dt,time){
    const r=this.r,U=this.U,c=this.cam,st=this.state;c.updateMatrixWorld();U.camPos.value.setFromMatrixPosition(c.matrixWorld);U.time.value=time;
    U.fr.value=(U.fr.value+1)%16;const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};const fi=U.fr.value+1,jx=(hal(fi,2)-.5)/this.w,jy=(hal(fi,3)-.5)/this.h;
    c.updateProjectionMatrix();const vp=U.VP.value.copy(c.projectionMatrix).multiply(c.matrixWorldInverse);if(this.first)this.pvp.copy(vp);U.prevVP.value.copy(this.pvp);c.projectionMatrix.elements[8]-=jx*2;c.projectionMatrix.elements[9]-=jy*2;U.iVP.value.copy(c.projectionMatrix).multiply(c.matrixWorldInverse).invert();
    const ss=this.sShadow;
    if(this.lv.sun.col[1]>0&&ss.children.length){const s=this.sunCam2,p=U.camPos.value;s.position.copy(p).addScaledVector(U.sunDir.value,38);s.lookAt(p);s.updateMatrixWorld();U.sunM2.value.copy(BIAS).multiply(s.projectionMatrix).multiply(s.matrixWorldInverse);r.setRenderTarget(this.rtSun2);r.clear();r.render(ss,s);}
    if(U.flOn.value>.01){const f=this.flCam;f.position.copy(U.flP.value);const t=U.flP.value.clone().add(U.flD.value);f.lookAt(t);f.updateMatrixWorld();U.flM.value.copy(BIAS).multiply(f.projectionMatrix).multiply(f.matrixWorldInverse);r.setRenderTarget(this.rtFl);r.clear();this.sStatic.overrideMaterial=this.mDepth;r.render(this.sStatic,f);this.sStatic.overrideMaterial=null;const hs=this.selfShadow;if(hs)hs.visible=false;r.render(ss,f);if(hs)hs.visible=true;}
    const A=this.rtS[this.par],B=this.rtS[1-this.par];U.tPrev.value=B.texture;U.tPrevD.value=B.depthTexture;U.ssrOn.value=this.first||!this.q.ssr?0:1;
    r.setRenderTarget(A);r.setClearColor(0,1);r.clear();r.render(this.sStatic,c);r.render(this.sKapi,c);r.render(this.sDecal,c);if(this.sDyn.children.length)r.render(this.sDyn,c);r.render(this.sView,c);r.render(this.sSky,c);r.render(this.sGlass,c);r.render(this.sFx,c);
    const P=this.P,D=A.depthTexture,w=this.w,h=this.h;
    P.ao.uniforms.tD.value=D;P.ao.uniforms.px.value.set(1/w,1/h);P.ao.uniforms.pj.value.set(this.tanX,this.tanX/this.asp,0,0);this.fs(P.ao,this.rtAO);P.aob.uniforms.tA.value=this.rtAO.texture;P.aob.uniforms.tD.value=D;P.aob.uniforms.px.value.set(2/w,2/h);this.fs(P.aob,this.rtAO2);
    P.vol.uniforms.tD.value=D;this.fs(P.vol,this.rtV);
    const cu=P.comp.uniforms;cu.tC.value=A.texture;cu.tD.value=D;cu.tA.value=this.rtAO2.texture;cu.tV.value=this.rtV.texture;cu.px.value.set(1/w,1/h);cu.pxV.value.set(3/w,3/h);cu.prevVP.value.copy(this.pvp);cu.tH.value=this.rtH[1-this.par].texture;cu.jt.value.set(jx,jy);cu.reset.value=this.first?1:0;const HH=this.rtH[this.par];this.fs(P.comp,HH);
    const mu=P.mb.uniforms;mu.tC.value=HH.texture;mu.tD.value=D;mu.px.value.set(1/w,1/h);mu.prevVP.value.copy(this.pvp);this.fs(P.mb,this.rtC);
    let src=this.rtC;for(let i=0;i<6;i++){P.down.uniforms.t.value=src.texture;P.down.uniforms.px.value.set(1/src.width,1/src.height);P.down.uniforms.first.value=i?0:1;this.fs(P.down,this.rtB[i]);src=this.rtB[i];}
    const e=P.exp.uniforms;e.ex.value.set(this.poz[0]*(st.kip===1?1.5:st.kip===2?.5:1),this.poz[1],this.poz[2]+(st.kip===1?2.6:st.kip===2?1.4:this.acik===false?.6:0),this.poz[3]*(st.kip===1?1.8:1));e.t.value=this.rtB[4].texture;e.pv.value=this.rtE[1-this.par].texture;this.hold=Math.max(0,(this.hold||0)-dt);e.dt.value=dt*(this.hold>0?.10:1);e.reset.value=this.first?1:0;this.fs(P.exp,this.rtE[this.par]);
    let up=this.rtB[5];for(let i=4;i>=0;i--){P.up.uniforms.t.value=up.texture;P.up.uniforms.b.value=this.rtB[i].texture;P.up.uniforms.px.value.set(1/up.width,1/up.height);this.fs(P.up,this.rtU[i]);up=this.rtU[i];}
    const l=P.lens.uniforms;l.tC.value=this.rtC.texture;l.tD.value=D;l.tB.value=up.texture;l.tE.value=this.rtE[this.par].texture;l.rs.value.copy(this.angV);l.dmg.value=st.dmg;l.blood.value=st.blood;l.crack.value=st.crack;l.dead.value=st.dead;l.mos.value=st.mos;l.kip.value=st.kip;for(let i=0;i<8;i++){const q=st.heads[i];if(q&&st.mos>0)l.heads.value[i].copy(q);else l.heads.value[i].z=0;}this.fs(P.lens,this.rtL);
    const s=P.isp.uniforms;s.t.value=this.rtL.texture;s.tE.value=this.rtE[this.par].texture;s.px.value.set(1/w,1/h);s.glitch.value=st.glitch;s.grain.value=st.grain;s.comp.value=st.comp;this.fs(P.isp,null);
    this.pvp.copy(vp);this.par=1-this.par;this.first=false;this.calls=r.info.render.calls;this.trisN=r.info.render.triangles;r.info.reset();
  }
}
