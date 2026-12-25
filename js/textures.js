// Prosedürel PBR doku üretici: her malzeme GPU'da bir kez çizilir, iki doku dizisine yazılır.
// tAlb: rgb = sqrt(albedo), a = pürüzlülük   |   tNrm: rg = normal, b = yükseklik, a = boya/ton maskesi
import * as THREE from 'three';

export const LAYERS = ['CONCRETE','FLOOR','PAINT','BRICK','TILE','PLANK','WOOD','METALP','STEEL','CEIL','DIRT','FABRIC','CARD','WALLP','RUBBER','LINO','LEATHER','KILIM'];
export const L = Object.fromEntries(LAYERS.map((n,i)=>[n,i]));
// bir döşemenin kaç metre kapladığı
export const TILE_M = {CONCRETE:3,FLOOR:3.2,PAINT:2.6,BRICK:2,TILE:1.2,PLANK:2,WOOD:1.1,METALP:1.2,STEEL:.8,CEIL:3,DIRT:2.6,FABRIC:.3,CARD:.7,WALLP:1.06,RUBBER:.3,LINO:2.4,LEATHER:.22,KILIM:2};

export const NOISE_GLSL = /*glsl*/`
uvec3 pcg3(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(ivec2 p,int s){return vec3(pcg3(uvec3(uint(p.x+4096),uint(p.y+4096),uint(s+17))))/4294967295.;}
float pn(vec2 p,int per,int s){ivec2 i=ivec2(floor(p));vec2 f=p-vec2(i),u=f*f*f*(f*(f*6.-15.)+10.);
 #define GR(o) dot(h3(ivec2(((i.x+o.x)%per+per)%per,((i.y+o.y)%per+per)%per),s).xy*2.-1.,f-vec2(o))
 float a=GR(ivec2(0,0)),b=GR(ivec2(1,0)),c=GR(ivec2(0,1)),d=GR(ivec2(1,1));return mix(mix(a,b,u.x),mix(c,d,u.x),u.y)*1.5;}
float pn2(vec2 p,ivec2 per,int s){ivec2 i=ivec2(floor(p));vec2 f=p-vec2(i),u=f*f*(3.-2.*f);
 #define VR(o) h3(ivec2(((i.x+o.x)%per.x+per.x)%per.x,((i.y+o.y)%per.y+per.y)%per.y),s).x
 return mix(mix(VR(ivec2(0,0)),VR(ivec2(1,0)),u.x),mix(VR(ivec2(0,1)),VR(ivec2(1,1)),u.x),u.y)*2.-1.;}
float fbm(vec2 p,int per,int oct,int s){float a=.5,r=0.;for(int k=0;k<oct;k++){r+=a*pn(p*float(per),per,s+k*7);per*=2;a*=.5;}return r;}
float fbm2(vec2 p,ivec2 per,int oct,int s){float a=.5,r=0.;for(int k=0;k<oct;k++){r+=a*pn2(p*vec2(per),per,s+k*7);per*=2;a*=.5;}return r;}
// x=F1 y=F2-F1 (kenar) z=kimlik
vec3 vor(vec2 p,int per,int s){p*=float(per);ivec2 i=ivec2(floor(p));vec2 f=p-vec2(i);float a=9.,b=9.;float id=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 c=i+ivec2(x,y);vec3 r=h3(ivec2((c.x%per+per)%per,(c.y%per+per)%per),s);float d=length(vec2(x,y)+r.xy-f);if(d<a){b=a;a=d;id=r.z;}else if(d<b)b=d;}
 return vec3(a,b-a,id);}
float sat(float x){return clamp(x,0.,1.);}
`;

const M = {
CONCRETE:`float a=fbm(p,3,7,1),b=fbm(p,14,5,31),c=fbm2(p,ivec2(40,3),3,50);
 vec3 v=vor(p+.004*b,70,5);float pore=smoothstep(.2,.06,v.x)*step(.72,v.z);
 float cr=smoothstep(.012,.0,abs(fbm(p+.03*b,4,5,77)))*smoothstep(.05,.25,fbm(p,2,3,90));
 float seam=smoothstep(.0035,.0008,abs(p.y-.5))+smoothstep(.0035,.0008,min(p.x,1.-p.x));
 alb=vec3(.40,.385,.36)*(1.+.42*a+.22*b+.12*c);alb*=1.-.45*pore-.55*cr-.3*seam;alb=mix(alb,alb*vec3(.9,.82,.7),sat(a*1.6));
 h=.0012*a+.0008*b-.0022*pore-.003*cr-.003*seam;r=.82+.12*b;`,
FLOOR:`float a=fbm(p,3,7,3),b=fbm(p,20,5,33);vec3 v=vor(p+.02*fbm(p,8,3,8),3,9);
 float cr=smoothstep(.02,.0,v.y)*smoothstep(-.05,.12,fbm(p,3,3,91));
 float cr2=smoothstep(.009,.0,abs(fbm(p,5,6,17)))*smoothstep(.0,.2,fbm(p,3,2,55));cr=max(cr,cr2*.8);
 float sp=smoothstep(.12,.03,vor(p,90,4).x)*step(.6,vor(p,90,4).z);float dust=sat(.5+1.6*fbm(p,4,6,60));
 alb=vec3(.30,.285,.265)*(1.+.5*a+.25*b);alb=mix(alb,vec3(.43,.40,.35),dust*.45);alb*=1.-.7*cr-.3*sp;
 h=.0012*a+.0006*b-.004*cr-.001*sp;r=mix(.42,.9,dust)+.1*b;`,
PAINT:`float w=fbm(p,6,4,2);float n=fbm(p+.05*w,4,7,12)+.10*fbm(p,30,3,40);float t=-.17;float pm=smoothstep(t,t+.012,n);
 float edge=smoothstep(t+.09,t+.012,n)*pm;float deep=smoothstep(t-.13,t-.145,n);
 vec3 cv=vor(p+.012*w,34,21);float crk=smoothstep(.05,.0,cv.y)*smoothstep(.16,-.02,n-t)*pm;float b=fbm(p,24,5,70),a=fbm(p,3,5,80);
 vec3 paint=vec3(.70,.69,.64)*(1.+.10*a+.05*b);vec3 pl=vec3(.52,.47,.39)*(1.+.3*b+.25*a);vec3 un=vec3(.33,.30,.27)*(1.+.5*b);
 float rust=sat(fbm2(p,ivec2(26,2),4,5)*1.2+fbm(p,3,3,9)-.25);
 alb=mix(mix(pl,un,deep),paint,pm);alb*=1.-.55*crk-.22*edge*sat(b*3.+.5);alb=mix(alb,alb*vec3(.72,.55,.36),rust*.6);
 h=pm*.0011+edge*.0016+crk*-.0009-deep*.006+.0005*b*(1.-pm)+.0002*a;r=mix(.92,.52+.2*sat(b+.4),pm);m=pm*(1.-crk*.6);`,
BRICK:`vec2 g=vec2(p.x*8.,p.y*24.);float ro=floor(g.y);g.x+=.5*mod(ro,2.);ivec2 id=ivec2(int(floor(g.x))%8,int(ro));vec2 f=fract(g);vec3 rr=h3(id,3);
 float b=fbm(p,40,4,2),a=fbm(p,4,5,6);vec2 q=min(f,1.-f)*vec2(.25,.0833);q+=.0025*b;float d=min(q.x,q.y);float br=smoothstep(.0035,.0075,d);
 float chip=smoothstep(.15,.3,fbm(p,16,4,66))*.7;br*=1.-chip*step(.6,rr.y);
 vec3 c=mix(vec3(.36,.15,.09),vec3(.46,.24,.15),rr.x);c=mix(c,vec3(.2,.12,.1),step(.86,rr.z));c*=1.+.6*b+.3*a;
 vec3 mo=vec3(.42,.39,.34)*(1.+.5*b);alb=mix(mo,c,br);alb=mix(alb,vec3(.55,.52,.47),sat(fbm(p,5,5,44)*2.2-.35)*.6);h=br*.006+.0018*b*br+.0008*rr.x*br;r=.9;`,
TILE:`vec2 g=p*8.;ivec2 id=ivec2(floor(g));vec2 f=fract(g);vec3 rr=h3(id,5);float b=fbm(p,24,4,2),a=fbm(p,3,5,3);
 float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float t=smoothstep(.012,.03,d);float miss=step(rr.x,.035);
 float cr=smoothstep(.02,.0,abs(fbm(p+rr.xy*.1,9,4,60+id.x)))*step(.82,rr.y);
 vec3 c=vec3(.72,.73,.69)*(1.-.12*rr.z);vec3 g2=vec3(.24,.22,.18)*(1.+.5*b);float gr=sat(.25+a*1.8+b*.6);
 alb=mix(g2,c,t);alb=mix(alb,vec3(.40,.37,.31)*(1.+.6*b),miss);alb*=1.-.55*cr;alb=mix(alb,alb*vec3(.62,.54,.40),gr*.7);
 h=t*.0022*(1.-miss)+(rr.z-.5)*.0007*t-cr*.001+miss*b*.002+smoothstep(.0,.12,d)*.0006;r=mix(.85,.13+.35*gr,t*(1.-miss));m=t*(1.-miss);`,
PLANK:`float g=p.x*14.;int id=int(floor(g));float f=fract(g);vec3 r0=h3(ivec2(id,0),8);float yy=p.y*2.+floor(r0.x*8.)/8.;int seg=int(floor(yy))%2;float fy=fract(yy);vec3 rr=h3(ivec2(id,seg+1),9);
 float gr=fbm2(p+vec2(0,rr.x),ivec2(110,4),4,3+id%5),b=fbm(p,30,4,8),a=fbm(p,3,4,5);
 float d=min(min(f,1.-f)/14.,min(fy,1.-fy)/2.);float t=smoothstep(.0006,.0022,d);
 vec3 c=mix(vec3(.30,.165,.08),vec3(.42,.27,.15),rr.y)*(1.+.55*gr+.25*b);float wear=sat(.3+1.8*fbm(p,4,6,30));c=mix(c,vec3(.34,.29,.23)*(1.+.4*gr),wear*.65);
 alb=c*mix(.18,1.,t);h=t*.0022+(rr.z-.5)*.0014*t+.0004*gr;r=mix(.38,.8,wear)+.1*b;`,
WOOD:`float w=fbm(p,3,3,4);float gr=fbm2(p+vec2(.03*w,0),ivec2(70,3),5,3);float rg=sin((p.x*18.+w*5.+pn2(p*vec2(6.,2.),ivec2(6,2),7)*2.)*6.2831);
 vec3 kv=vor(p*vec2(1.,1.),3,12);float kn=smoothstep(.10,.03,kv.x)*step(.45,kv.z);float b=fbm(p,24,4,61);
 alb=vec3(.40,.27,.155)*(1.+.45*gr+.10*rg+.2*b);alb=mix(alb,vec3(.13,.07,.035),kn*.8);float cr=smoothstep(.05,.0,abs(gr-.32))*smoothstep(.0,.2,w);alb*=1.-.5*cr;
 h=.0006*gr+.0002*rg-.0015*cr;r=.68+.15*gr;`,
METALP:`float n=fbm(p,5,7,3)+.12*fbm(p,40,3,9);float t=-.24;float pm=smoothstep(t,t+.015,n);float hal=smoothstep(t+.07,t,n)*pm;float b=fbm(p,30,5,2),a=fbm(p,3,4,7);
 float scr=smoothstep(.985,1.,1.-abs(pn2(p*vec2(9.,160.)+vec2(b,0),ivec2(9,160),3)))*step(.1,fbm(p,6,3,71));
 vec3 ru=mix(vec3(.20,.075,.03),vec3(.36,.17,.07),sat(b*1.6+.5));vec3 pa=vec3(.62)*(1.+.12*a+.08*b);pa=mix(pa,pa*vec3(.75,.5,.32),hal*.7);
 float st=sat(fbm2(p,ivec2(30,2),4,15)-.15);pa=mix(pa,pa*vec3(.6,.45,.32),st);
 alb=mix(ru,pa,pm);alb=mix(alb,vec3(.45),scr*.4*pm);h=pm*.0005+.0007*b*(1.-pm)+hal*.0003-scr*.0002;r=mix(.92,.40+.15*b+.25*st,pm);m=pm;`,
STEEL:`float a=fbm(p,4,6,3),b=fbm2(p,ivec2(5,180),3,9),c=fbm(p,40,4,5);float sc=0.;for(int k=0;k<5;k++){vec2 d=normalize(h3(ivec2(k,3),2).xy-.5);ivec2 pr=ivec2(3+k,2);float q=abs(fract(dot(floor(d*6.),p)+h3(ivec2(k,1),4).x+.02*a)-.5);sc=max(sc,smoothstep(.0014,.0003,q)*step(.12,fbm(p,7,3,k*9)));}
 alb=vec3(.56,.55,.53)*(1.+.14*a+.10*b+.08*c)+sc*.12;h=.00006*b+.00008*c-sc*.00015;r=.36+.24*a+.10*b+.10*c-sc*.1;`,
CEIL:`float w=fbm(p,5,4,2),b=fbm(p,26,5,3),a=fbm(p,3,6,9);float s=fbm(p+.06*w,3,5,14);float ring=smoothstep(.03,.0,abs(s-.12))+.6*smoothstep(.02,.0,abs(s-.2));float wet=smoothstep(.10,.16,s);
 float n=fbm(p+.03*w,5,6,41);float pm=smoothstep(-.27,-.255,n);float ed=smoothstep(-.17,-.255,n)*pm;
 alb=vec3(.66,.64,.59)*(1.+.08*a+.06*b);alb=mix(alb,alb*vec3(.72,.56,.36),sat(wet*.55+ring*.7));alb=mix(vec3(.42,.38,.33)*(1.+.4*b),alb,pm);alb*=1.-.2*ed*sat(b*3.+.6);
 h=.0008*b+pm*.0012+ed*.0022;r=.93;m=pm;`,
DIRT:`float a=fbm(p,3,7,2),b=fbm(p,24,5,8);vec3 v=vor(p+.01*b,34,3),v2=vor(p,13,31);float st=smoothstep(.42,.18,v.x)*step(.55,v.z),s2=smoothstep(.36,.14,v2.x)*step(.8,v2.z);
 alb=vec3(.21,.175,.13)*(1.+.7*a+.4*b);alb=mix(alb,vec3(.36,.34,.31)*(.6+.7*fract(v.z*7.)),st*.85);alb=mix(alb,vec3(.40,.38,.35)*(.6+.8*fract(v2.z*9.)),s2);h=.010*a+.003*b+.007*st+.016*s2;r=.95;`,
FABRIC:`vec2 g=p*72.;float wx=abs(sin(g.x*3.14159)),wy=abs(sin(g.y*3.14159));float ch=mod(floor(g.x)+floor(g.y),2.);float th=mix(wx,wy,ch);float b=fbm(p,6,5,2),c=fbm(p,60,2,5);
 alb=vec3(.5)*(1.+.22*b+.18*c)*(.62+.38*th);h=.00035*th+.0004*b;r=.95;`,
CARD:`float a=fbm(p,3,5,2),b=fbm2(p,ivec2(30,120),3,4),c=fbm(p,60,3,9);alb=vec3(.44,.31,.19)*(1.+.18*a+.10*b+.1*c);float cr=smoothstep(.01,.0,abs(fbm(p,4,4,19)))*.5;alb*=1.-.25*cr;h=.0002*sin(p.y*6.2831*90.)+.0003*b-.0008*cr;r=.88;`,
WALLP:`vec2 q=p*vec2(4.,2.);q.x=abs(fract(q.x)-.5);float yy=fract(q.y+.5*floor(p.x*4.)*0.);vec2 c=vec2(q.x,yy-.5);float R=length(c*vec2(1.7,1.)),A=atan(c.y,c.x*1.7);
 float pt=smoothstep(.03,.0,abs(R-.30-.09*cos(A*6.))-.012)+smoothstep(.02,.0,R-.12-.05*cos(A*8.));pt+=smoothstep(.02,.0,abs(q.x-.47)-.008);pt=sat(pt);
 float w=fbm(p,5,4,2),n=fbm(p+.04*w,3,6,12);float pm=smoothstep(-.30,-.292,n);float ed=smoothstep(-.21,-.292,n)*pm;float a=fbm(p,3,5,31),b=fbm(p,40,4,3);float st=sat(fbm2(p,ivec2(16,2),4,9)-.1+a);
 alb=mix(vec3(.60,.55,.44),vec3(.38,.31,.22),pt)*(1.+.12*a+.05*b);alb=mix(alb,alb*vec3(.7,.56,.38),st*.6);alb=mix(vec3(.50,.46,.40)*(1.+.3*b),alb,pm);h=pm*.0006+ed*.003+pt*.00012;r=mix(.92,.7-.12*pt,pm);m=pm;`,
RUBBER:`vec3 v=vor(p,110,3);float b=fbm(p,8,5,2),c=fbm(p,60,3,7);alb=vec3(.5)*(1.+.15*b+.1*c);h=.00022*smoothstep(.5,.1,v.x)+.0001*b;r=.62+.18*b+.08*c;`,
LINO:`vec2 g=p*8.;ivec2 id=ivec2(floor(g));vec2 f=fract(g);vec3 rr=h3(id,5);float ck=mod(float(id.x+id.y),2.);float a=fbm(p,3,6,3),b=fbm(p,28,5,2),s=fbm2(p,ivec2(14,60),3,8);
 float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float t=smoothstep(.002,.010,d);float miss=smoothstep(.02,.0,rr.x-.05+.02*b);
 vec3 c=mix(vec3(.50,.47,.40),vec3(.24,.27,.25),ck)*(1.+.12*(rr.y-.5)+.18*fbm(p,90,2,6));float di=sat(.42+1.5*a+.5*b);
 alb=mix(vec3(.12,.10,.08),c,t);alb=mix(alb,vec3(.27,.24,.20)*(1.+.7*b),miss);alb=mix(alb,vec3(.36,.32,.26)*(1.+.3*b),di*.55);alb*=1.-.12*sat(s*2.);
 h=t*.0014*(1.-miss)+(rr.z-.5)*.0010*t+.0004*b*di;r=mix(.26,.88,sat(di+miss))+.05*b;`,
LEATHER:`vec3 v=vor(p+.01*fbm(p,12,3,4),46,3);float b=fbm(p,6,5,2),c=fbm(p,70,2,9);float cr=smoothstep(.14,.0,v.y);alb=vec3(.5)*(1.+.25*b+.1*c)*(1.-.35*cr);h=-.00022*cr+.0003*b;r=.60+.18*b+.12*cr;`,
KILIM:`vec2 q=p*vec2(1.,1.);vec2 u=floor(q*96.)/96.;vec2 c=abs(fract(u*vec2(2.,2.))-.5);float d=c.x+c.y;float bd=min(min(u.x,1.-u.x),min(u.y,1.-u.y));
 vec3 R=vec3(.26,.035,.03),N=vec3(.035,.05,.10),C=vec3(.52,.44,.31),O=vec3(.42,.17,.05);
 alb=R;alb=mix(alb,N,step(d,.44));alb=mix(alb,C,step(d,.36));alb=mix(alb,R,step(d,.32));alb=mix(alb,O,step(d,.20));alb=mix(alb,N,step(d,.12));alb=mix(alb,C,step(d,.05));
 float z=abs(fract(u.x*12.+u.y*0.)-.5)+abs(fract(u.y*12.)-.5);if(bd<.13){alb=mix(N,C,step(z,.42));alb=mix(alb,O,step(z,.2));}if(bd<.03)alb=C*.8;
 float th=abs(sin(p.y*3.14159*220.)),b=fbm(p,6,6,2);alb*=(.65+.35*th)*(1.+.35*b);alb=mix(alb,vec3(.27,.23,.18),sat(b*1.5+.25)*.45);h=.0006*th+.001*b;r=.96;`
};

export function buildTextures(renderer, size=1024, onStep){
  const mk=()=>{const t=new THREE.WebGLArrayRenderTarget(size,size,LAYERS.length,{type:THREE.UnsignedByteType,format:THREE.RGBAFormat,depthBuffer:false});
    const x=t.texture;x.wrapS=x.wrapT=THREE.RepeatWrapping;x.minFilter=THREE.LinearMipmapLinearFilter;x.magFilter=THREE.LinearFilter;x.generateMipmaps=false;x.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());x.colorSpace=THREE.NoColorSpace;return t;};
  const A=mk(),N=mk();
  const cam=new THREE.Camera(),scene=new THREE.Scene(),geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const mesh=new THREE.Mesh(geo);mesh.frustumCulled=false;scene.add(mesh);
  const gl=renderer.getContext();
  const step=i=>{
    const name=LAYERS[i];
    {const m=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,uniforms:{px:{value:1/size},ps:{value:0}},
        vertexShader:`in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0,1);}`,
        fragmentShader:`precision highp float;precision highp int;in vec2 v;out vec4 o;uniform float px;uniform int ps;${NOISE_GLSL}
        void mat(vec2 p,out vec3 alb,out float r,out float h,out float m){m=1.;${M[name]}}
        void main(){vec3 a;float r,h,m;mat(v,a,r,h,m);
        if(ps==0){o=vec4(sqrt(clamp(a,0.,1.)),clamp(r,.04,1.));return;}
        vec3 b;float r2,hx,hy,m2;mat(v+vec2(px,0),b,r2,hx,m2);mat(v+vec2(0,px),b,r2,hy,m2);vec2 g=-vec2(hx-h,hy-h)/(px*${TILE_M[name].toFixed(3)});vec3 n=normalize(vec3(g,1.));o=vec4(n.xy*.5+.5,clamp(.5+h*90.,0.,1.),m);}`});
      mesh.material=m;for(const pass of [0,1]){m.uniforms.ps.value=pass;renderer.setRenderTarget(pass?N:A,i);renderer.render(scene,cam);}m.dispose();
    }
  };
  return {A,N,step,count:LAYERS.length,finish(){
    renderer.setRenderTarget(null);
    for(const rt of [A,N]){const p=renderer.properties.get(rt.texture).__webglTexture;renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,p);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);}
    renderer.state.unbindTexture();geo.dispose();
  }};
}

// Büyük ölçekli leke/kir için 4 kanallı periyodik gürültü
export function buildNoise(renderer,size=512){
  const t=new THREE.WebGLRenderTarget(size,size,{type:THREE.UnsignedByteType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping});
  const cam=new THREE.Camera(),scene=new THREE.Scene(),geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const m=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,vertexShader:`in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0,1);}`,
    fragmentShader:`precision highp float;precision highp int;in vec2 v;out vec4 o;${NOISE_GLSL}void main(){o=vec4(.5+.75*fbm(v,3,7,1),.5+.75*fbm(v,6,6,40),.5+.75*fbm(v+.05*fbm(v,5,3,8),4,7,90),.5+.75*fbm2(v,ivec2(24,24),4,77));}`});
  const mesh=new THREE.Mesh(geo,m);mesh.frustumCulled=false;scene.add(mesh);renderer.setRenderTarget(t);renderer.render(scene,cam);renderer.setRenderTarget(null);m.dispose();geo.dispose();return t.texture;
}
