// Bütün GLSL kodu burada
export const NB=19;
export const COMMON=/*glsl*/`
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;
const float PI=3.14159265;
float sat(float x){return clamp(x,0.,1.);} float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
uniform float fr;float ign(vec2 p){p+=5.588238*fr;return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 vogel(int i,int n,float ph){float r=sqrt((float(i)+.5)/float(n)),t=float(i)*2.39996+ph;return r*vec2(cos(t),sin(t));}
`;
export const SKY=/*glsl*/`
uniform vec3 skyZ,skyH,skyG;uniform vec4 skyP; // skyP: x bulut, y ağaç hattı, z yıldız
uniform sampler2D tNoise;
vec3 sky(vec3 d){float h=d.y;vec3 c=mix(skyH,skyZ,pow(sat(h*1.15),.55));
 if(h>.02){vec2 q=d.xz/(h+.18);float n=texture(tNoise,q*.055).r*.65+texture(tNoise,q*.17).b*.35;c=mix(c,skyH*1.25,smoothstep(.45,.75,n)*skyP.x*sat(h*5.));}
 float az=atan(d.z,d.x);float tr=texture(tNoise,vec2(az*.9,.13)).g*.13+texture(tNoise,vec2(az*4.,.5)).r*.05+texture(tNoise,vec2(az*17.,.8)).a*.018-.03;
 float t=smoothstep(.006,-.004,h-tr)*skyP.y;c=mix(c,skyH*.16+skyG*.25,t*.86);
 return mix(c,skyG,smoothstep(.0,-.05,h));}
`;
export const SHADOW=/*glsl*/`
uniform sampler2DShadow tSun,tSun2,tFl;uniform mat4 sunM,sunM2,flM;uniform vec3 sunDir,sunCol;
uniform vec3 flP,flD,flC;uniform float flOn;
float sunVis(vec3 w,vec3 n,float ph,int taps){vec3 q=(sunM*vec4(w+n*.03,1.)).xyz;float s=0.;float R=.0007;if(any(lessThan(q.xy,vec2(0.)))||any(greaterThan(q.xy,vec2(1.))))return 1.;
 for(int i=0;i<taps;i++)s+=texture(tSun,vec3(q.xy+vogel(i,taps,ph)*R,q.z-.0004));s/=float(taps);
 if(s>0.){vec3 r=(sunM2*vec4(w+n*.02,1.)).xyz;if(all(greaterThan(r.xy,vec2(.01)))&&all(lessThan(r.xy,vec2(.99)))){float k=0.;for(int i=0;i<4;i++)k+=texture(tSun2,vec3(r.xy+vogel(i,4,ph)*.0013,r.z-.0006));s*=k*.25;}}
 return s;}
float beam(float c){ // fener profili: sıcak nokta + saçılma + halka
 float a=acos(clamp(c,-1.,1.));return 1.35*exp(-a*a*95.)+.42*smoothstep(.46,.30,a)*(1.+.12*sin(a*60.))+.10*smoothstep(.62,.40,a);}
float feI(float c){if(flOn<1.5)return flOn*beam(c);float a=acos(clamp(c,-1.,1.));return (flOn-2.)*smoothstep(.63,.22,a);} // 2 ve üstü: geniş açılı kızılötesi
uniform vec4 dfP[2],dfD[2];uniform vec2 dfM[2]; // düşman fenerleri: yer+güç, yön+menzil, sol/sağ menzil
float dfK(int i,vec3 p,out vec3 Ld){vec3 d=dfP[i].xyz-p;float r2=dot(d,d),r=sqrt(r2);Ld=d/r;vec3 D=dfD[i].xyz;float c=-dot(Ld,D);if(c<.84)return 0.;float t=clamp(dot(-Ld,normalize(vec3(-D.z,1e-5,D.x)))/.34,-1.,1.);float m=mix(dfD[i].w,t<0.?dfM[i].x:dfM[i].y,abs(t));return dfP[i].w*beam(c)*(1.-smoothstep(m+.30,m+1.1,r))/(r2+.06);}
float flVis(vec3 w,float ph,int taps){vec4 q=flM*vec4(w,1.);if(q.w<=0.)return 0.;q.xyz/=q.w;float s=0.;for(int i=0;i<taps;i++)s+=texture(tFl,vec3(q.xy+vogel(i,taps,ph)*.0022,q.z-.00035));return s/float(taps);}
vec3 flash(vec3 w,vec3 n,float ph,int taps,out vec3 Ld){vec3 d=flP-w;float r2=dot(d,d);Ld=d/sqrt(r2);float c=dot(-Ld,flD);if(flOn<.01||c<.8||dot(n,Ld)<=0.)return vec3(0.);
 return flC*(feI(c)*(flOn<1.5?1./(r2+.06):1./(r2*.30+5.))*flVis(w+n*.012,ph,taps));}
`;
const LIGHT=/*glsl*/`
uniform vec3 camPos;uniform vec4 ptP[4];uniform vec3 ptC[4];uniform float time;
uniform sampler2DArray tEnv;uniform vec4 pPos[12],pMin[12],pMax[12];uniform float envAvg[12];
vec2 octa(vec3 d){d/=abs(d.x)+abs(d.y)+abs(d.z);vec2 p=d.y>=0.?d.xz:(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.);return p*.5+.5;}
vec3 envS(int k,vec3 w,vec3 R,float rough){vec3 a=(pMin[k].xyz-w)/R,b=(pMax[k].xyz-w)/R;vec3 m=max(a,b);float t=min(min(m.x,m.y),m.z);vec3 q=t>0.?w+R*t-pPos[k].xyz:R;
 return textureLod(tEnv,vec3(octa(normalize(mix(R,normalize(q),.85)))*.984+.008,float(k)),rough*(7.-2.6*rough)).rgb;}
vec2 envB(float r,float nv){vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04);vec4 q=r*c0+c1;float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;return vec2(-1.04,1.04)*a+q.zw;}
float ggx(vec3 N,vec3 V,vec3 Ld,float a){vec3 H=normalize(V+Ld);float nh=sat(dot(N,H)),nl=sat(dot(N,Ld)),nv=sat(dot(N,V))+1e-3;float a2=a*a;float d=nh*nh*(a2-1.)+1.;float k=a*.5;return min(40.,a2/(d*d)*.25/(mix(nv,1.,k)*mix(nl,1.,k)))*nl;}
vec3 fres(vec3 f0,float c){return f0+(1.-f0)*pow(1.-c,5.);}
void direct(vec3 Lc,vec3 Ld,vec3 N,vec3 V,float a,vec3 f0,inout vec3 D,inout vec3 S){float nl=dot(N,Ld);if(nl<=0.)return;D+=Lc*nl;S+=Lc*ggx(N,V,Ld,a)*fres(f0,sat(dot(V,normalize(V+Ld))));}
void points(vec3 w,vec3 N,vec3 V,float a,vec3 f0,inout vec3 D,inout vec3 S){for(int i=0;i<4;i++){if(ptP[i].w<=0.)continue;vec3 d=ptP[i].xyz-w;float r2=dot(d,d);float f=sat(1.-r2/(ptP[i].w*ptP[i].w));if(f<=0.)continue;
  vec3 Ld=d/sqrt(r2);if(i==0){float nl=dot(N,Ld)*.5+.5;D+=ptC[0]*f*f/(r2+.5)*nl*nl;continue;}direct(ptC[i]*f*f/(r2+.03),Ld,N,V,a,f0,D,S);}
 for(int i=0;i<2;i++)if(dfP[i].w>0.){vec3 Ld;float k=dfK(i,w,Ld);if(k>0.)direct(flC*k,Ld,N,V,a,f0,D,S);}}
`;
export const STATIC_V=/*glsl*/`
in vec3 position;in vec3 normal;in vec2 uv,uv1;in vec4 tint;in vec4 matl;uniform mat4 viewMatrix,projectionMatrix;
out vec3 vW,vN;out vec2 vU,vL;out vec4 vT;flat out ivec4 vK;
void main(){vW=position;vN=normal;vU=uv;vL=uv1;vT=tint;vK=ivec4(matl+.5);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const STATIC_F=COMMON+SKY+SHADOW+LIGHT+/*glsl*/`
in vec3 vW,vN;in vec2 vU,vL;in vec4 vT;flat in ivec4 vK;out vec4 o;uniform float elk;
uniform sampler2DArray tAlb,tNrm;uniform sampler2D tLM,tLD,tKR,tKA;uniform float lmR,hasLM,kaOn;uniform vec4 wain,kaO;uniform vec4 gr; // gr: kir, ıslaklık, tavan yüksekliği, -
uniform sampler2D tPrev,tPrevD;uniform mat4 prevVP,VP;uniform vec2 res;uniform float ssrOn;uniform vec2 nf;
float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
vec4 ssr(vec3 w,vec3 R,float ph){float t=.12*(1.+ph);vec3 pw=w;for(int i=0;i<22;i++){vec3 q=w+R*t;vec4 c=prevVP*vec4(q,1.);if(c.w<=0.05)break;vec2 u=c.xy/c.w*.5+.5;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))break;
  float zd=lin(textureLod(tPrevD,u,0.).r),z=c.w;if(z>zd+.02){if(z-zd<.35+t*.28){float a=t*.5,b=t;vec3 lo=pw,hi=q;for(int k=0;k<4;k++){vec3 m=(lo+hi)*.5;vec4 cc=prevVP*vec4(m,1.);vec2 uu=cc.xy/cc.w*.5+.5;if(cc.w>lin(textureLod(tPrevD,uu,0.).r))hi=m;else lo=m;u=uu;}
   vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u);vec2 k=2.6/res;vec3 s=vec3(0.);for(int j=0;j<4;j++){vec3 g=textureLod(tPrev,u+k*vec2(j<2?-1.:1.,(j&1)==0?-1.7:1.7),0.).rgb;s+=g/(1.+.22*max(g.r,max(g.g,g.b)));}return vec4(s*.25,e.x*e.y);}}
  pw=q;t*=1.27;}return vec4(0.);}
void main(){
 vec3 Ng=normalize(vN),V=normalize(camPos-vW);int layer=vK.x,pk=vK.y,fl=vK.z;float ph=ign(gl_FragCoord.xy)*6.2831;
 vec2 gx=dFdx(vU),gy=dFdy(vU);float kn=texture(tNoise,vU*.083+float(layer)*.37).r*8.,kf=fract(kn),ki=floor(kn);vec2 o1=sin(vec2(3.,7.)*ki),o2=sin(vec2(3.,7.)*(ki+1.));
 if(layer==4||layer==15){o1=floor(o1*8.)/8.;o2=floor(o2*8.)/8.;}else if(layer==3){o1=floor(o1*8.)/vec2(8.,12.);o2=floor(o2*8.)/vec2(8.,12.);}else if(layer==5||layer==17||layer==13||layer==6){o1=o2=vec2(0.);}
 vec4 A=textureGrad(tAlb,vec3(vU+o1,float(layer)),gx,gy),A2=textureGrad(tAlb,vec3(vU+o2,float(layer)),gx,gy);float kb=smoothstep(.25,.75,kf-.12*dot(A-A2,vec4(1.)));A=mix(A,A2,kb);
 vec4 B=mix(textureGrad(tNrm,vec3(vU+o1,float(layer)),gx,gy),textureGrad(tNrm,vec3(vU+o2,float(layer)),gx,gy),kb);vec3 alb=A.rgb*A.rgb;float rough=A.a,hgt=B.b;
 vec3 tc=vT.rgb;if(fl==2&&vW.y<wain.w){float ln=smoothstep(wain.w-.035,wain.w-.032,vW.y);tc=mix(wain.rgb,vec3(.18,.16,.14),ln);rough=mix(rough,.34,B.a);}
 alb*=mix(vec3(1.),tc,(layer==8||layer==6||layer==16||layer==14||layer==11||layer==12)?1.:B.a);
 float metal=layer==8?1.:(layer==7?(1.-B.a)*.35:0.);
 // teğet uzayı
 vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 d1=gx,d2=gy;vec3 p2=cross(dp2,Ng),p1=cross(Ng,dp1);vec3 Tg=p2*d1.x+p1*d2.x,Bt=p2*d1.y+p1*d2.y;float iv=inversesqrt(max(max(dot(Tg,Tg),dot(Bt,Bt)),1e-20));
 vec2 nx=B.xy*2.-1.;
 // dünya ölçeğinde kir
 vec3 an=abs(Ng);vec2 wp=an.y>.6?vW.xz:(an.x>an.z?vW.zy:vW.xy);vec4 n1=texture(tNoise,wp*.083),n2=texture(tNoise,wp*.31+.37);
 float wall=1.-smoothstep(.4,.7,an.y);float foot=wall*exp(-max(vW.y,0.)*2.6)*(.35+1.1*n1.g);
 float leak=wall*smoothstep(.52,.80,texture(tNoise,vec2(wp.x*.55,wp.y*.035)).a*.6+n1.r*.45)*smoothstep(0.,gr.z,vW.y);
 float dirt=sat(gr.x*(foot+.75*leak+.6*smoothstep(.48,.75,n1.b)));
 alb*=mix(vec3(1.),vec3(.40,.31,.21),dirt*.85);alb*=.82+.36*n2.r;rough=mix(rough,.95,dirt*.5);
 float wet=0.;if(Ng.y>.7&&vW.y<.25&&gr.y>0.){float q=texture(tNoise,vW.xz*.047+.21).b*.75+n1.r*.25;float th=1.-gr.y;wet=smoothstep(th,th+.05,q+(.5-hgt)*.05);float damp=smoothstep(th-.16,th,q);alb*=mix(1.,.42,damp);rough=mix(rough,rough*.5,damp);rough=mix(rough,.025,wet);nx*=1.-.97*wet;}
 vec3 N=normalize(Tg*iv*nx.x+Bt*iv*nx.y+Ng*sqrt(max(0.,1.-dot(nx,nx))));if(dot(N,V)<0.)N=normalize(N-1.02*dot(N,V)*V);
 float a=max(rough*rough,.002);float nv=sat(dot(N,V));vec3 f0=mix(vec3(.04),alb,metal);vec3 dif=alb*(1.-metal);float cav=mix(1.,smoothstep(.0,.5,hgt)*.55+.45,1.-wet);
 // önceden hesaplanmış dolaylı ışık
 vec3 E;vec3 Dd=vec3(0.);float dl=0.;if(hasLM>.5){vec3 q=texture(tLM,vL).rgb;E=q*q*q*lmR;Dd=texture(tLD,vL).rgb*2.-1.;float w=(dot(N,Dd)*.5+.5)/max(.25,dot(Ng,Dd)*.5+.5);E*=clamp(w,.25,1.9);dl=length(Dd);if(kaOn>.5){float kr=texture(tKR,vL).r;E*=mix(1.,max(kr*kr*1.5,.2),texture(tKA,(vW.xz+Ng.xz*.28-kaO.xy)*kaO.zw).r);}}else E=vec3(.25)*(Ng.y*.3+.7);
 E*=cav;vec3 D=E,S=vec3(0.);
 if(dl>.3){vec3 Ld=Dd/dl;S+=E*.55*dl*ggx(N,V,Ld,max(a,.12))*fres(f0,.6);}
 float nl=dot(N,sunDir);if(dot(Ng,sunDir)>0.&&nl>0.&&sunCol.g>0.)direct(sunCol*sunVis(vW,Ng,ph,7),sunDir,N,V,a,f0,D,S);
 vec3 Lf;vec3 fc=flash(vW,Ng,ph,5,Lf);if(fc.g>0.)direct(fc,Lf,N,V,a,f0,D,S);
 points(vW,N,V,a,f0,D,S);
 vec2 eb=envB(rough,nv);vec3 R=reflect(-V,N);if(wet>0.){vec2 rp=vec2(texture(tNoise,vW.xz*.6+time*.004).r-.5,texture(tNoise,vW.xz*.6+.4-time*.003).g-.5)*.02;R=normalize(R+vec3(rp.x,0.,rp.y));}R.y=wet>0.?abs(R.y):R.y;
 vec3 en=envS(pk,vW,R,rough);en*=mix(1.,clamp(lum(E)/max(envAvg[pk],1e-4),.05,2.2),.35+.6*rough);
 if(ssrOn>.5&&rough<.22&&Ng.y>.7){vec4 q=ssr(vW+Ng*.01,R,ph/6.2831);en=mix(en,q.rgb,q.a*(1.-smoothstep(.1,.22,rough)));}
 S+=en*(f0*eb.x+eb.y)*cav;
 vec3 c=dif*D+S;if(fl==1)c+=vT.rgb*vT.a*16.*(vK.w>0?1.:elk);
 o=vec4(max(c,0.),1.);}`;
// hareketli nesneler: nesne uzayında üç düzlemli doku + ışık sondası
export const DYN_V=(skin)=>/*glsl*/`
in vec3 position;in vec3 normal;in vec4 tint;in float layer;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
${skin?`in vec4 skI,skW;uniform mat4 bones[${NB}];`:''}
out vec3 vW,vN,vO,vNo;out vec4 vT;flat out float vKl;
void main(){vO=position;vNo=normal;vT=tint;vKl=layer;
${skin?'mat4 m=bones[int(skI.x)]*skW.x+bones[int(skI.y)]*skW.y+bones[int(skI.z)]*skW.z+bones[int(skI.w)]*skW.w;':'mat4 m=modelMatrix;'}
vec4 w=m*vec4(position,1.);vW=w.xyz;vN=mat3(m)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const DYN_F=COMMON+SKY+SHADOW+LIGHT+/*glsl*/`
in vec3 vW,vN,vO,vNo;in vec4 vT;flat in float vKl;out vec4 o;
uniform sampler2DArray tAlb,tNrm;uniform float tm[18];uniform vec3 amb[6];uniform int pk;uniform float vm,heat,wetB;uniform vec3 tints[6];
void main(){vec3 Ng=normalize(vN);if(!gl_FrontFacing)Ng=-Ng;vec3 V=normalize(camPos-vW),No=normalize(vNo);float ph=ign(gl_FragCoord.xy)*6.2831;int layer=int(vKl+.5);float s=1./tm[layer];
 vec3 b=pow(abs(No),vec3(6.));b/=b.x+b.y+b.z;vec4 Ax=texture(tAlb,vec3(vO.zy*s,layer)),Ay=texture(tAlb,vec3(vO.xz*s,layer)),Az=texture(tAlb,vec3(vO.xy*s,layer));vec4 A=Ax*b.x+Ay*b.y+Az*b.z;
 vec4 Bx=texture(tNrm,vec3(vO.zy*s,layer)),By=texture(tNrm,vec3(vO.xz*s,layer)),Bz=texture(tNrm,vec3(vO.xy*s,layer));float hgt=Bx.b*b.x+By.b*b.y+Bz.b*b.z;
 vec3 gO=vec3(0.,Bx.y*2.-1.,Bx.x*2.-1.)*b.x+vec3(By.x*2.-1.,0.,By.y*2.-1.)*b.y+vec3(Bz.xy*2.-1.,0.)*b.z;
 // nesne->dünya normal dönüşümü (Ng ile No arasındaki dönme)
 vec3 ax=cross(No,Ng);float cs=dot(No,Ng);vec3 gW=gO*cs+cross(ax,gO)+ax*dot(ax,gO)/(1.+cs+1e-3);
 vec3 N=normalize(Ng+gW*(vm>.5?(layer==14?.28:.8):1.1));float nv=sat(dot(N,V));
 vec3 alb=A.rgb*A.rgb;float rough=A.a;vec3 tc=vT.rgb;if(vT.a>1.5){int ti=int(vT.a-1.5);tc*=tints[ti];}
 alb*=tc;float metal=layer==8?1.:0.;
 if(vm>.5){float ed=1.-max(max(abs(No.x),abs(No.y)),abs(No.z));float nz=texture(tNoise,vO.xy*3.1+vO.z*2.).a,nz2=texture(tNoise,vO.zy*1.3).r;if(layer==8&&vT.a>.5){float wr=smoothstep(.14,.28,ed)*smoothstep(.40,.66,nz);alb=mix(alb,vec3(.42,.41,.39),wr*.7);rough=mix(rough+.10*(nz2-.5),.30,wr);}
  rough=clamp(rough+(nz2-.5)*.22,.12,1.);alb*=.8+.4*nz2;}
 if(wetB>0.){}
 float a=max(rough*rough,.02);vec3 f0=mix(vec3(.04),alb,metal),dif=alb*(1.-metal);float cav=smoothstep(.0,.5,hgt)*.5+.5;
 vec3 n2=N*N;vec3 E=(N.x>0.?amb[0]:amb[1])*n2.x+(N.y>0.?amb[2]:amb[3])*n2.y+(N.z>0.?amb[4]:amb[5])*n2.z;E*=cav;vec3 D=E,S=vec3(0.);
 if(sunCol.g>0.&&dot(N,sunDir)>0.)direct(sunCol*sunVis(vW,Ng,ph,vm>.5?4:4),sunDir,N,V,a,f0,D,S);
 if(vm<.5){vec3 Lf;vec3 fc=flash(vW,Ng,ph,3,Lf);if(fc.g>0.)direct(fc,Lf,N,V,a,f0,D,S);}
 points(vW,N,V,a,f0,D,S);
 vec2 eb=envB(rough,nv);vec3 R=reflect(-V,N);vec3 en=envS(pk,vW,R,rough);float la=lum(amb[0]+amb[1]+amb[2]+amb[3]+amb[4]+amb[5])/6.;en*=clamp(la/max(envAvg[pk],1e-4),.05,2.5);
 S+=en*(f0*eb.x+eb.y)*cav;vec3 c=dif*D+S;if(heat>0.&&layer==8)c+=vec3(1.,.12,.01)*heat;
 o=vec4(max(c,0.),1.);}`;
// ---- gerçek modeller: UV dokulu (tA: renk+pürüz, tB: normal.xy + metal/maske)
const TANG=/*glsl*/`
vec3 tangN(vec3 Ng,vec3 w,vec2 u,vec2 nx){vec3 dp1=dFdx(w),dp2=dFdy(w);vec2 d1=dFdx(u),d2=dFdy(u);vec3 p2=cross(dp2,Ng),p1=cross(Ng,dp1);vec3 T=p2*d1.x+p1*d2.x,B=p2*d1.y+p1*d2.y;float m=max(dot(T,T),dot(B,B));if(m<1e-24)return Ng;float iv=inversesqrt(m);nx.y=-nx.y;return normalize(T*iv*nx.x+B*iv*nx.y+Ng*sqrt(max(.04,1.-dot(nx,nx))));}
`;
// haritadaki eşyalar: köşe başına önceden hesaplanmış ışık
export const PROP_V=/*glsl*/`
in vec3 position;in vec3 normal;in vec2 uv;in vec4 tint,bE,bD;uniform mat4 viewMatrix,projectionMatrix;uniform highp sampler2D tKA;uniform vec4 kaO;uniform float kaOn;out vec3 vW,vN,vE,vD,vT;out vec2 vU;out float vKf;flat out int vK;
void main(){vW=position;vN=normal;vU=uv;vE=bE.rgb;vKf=1.;if(kaOn>.5)vKf=mix(1.,max(bE.a*bE.a*1.5,.2),textureLod(tKA,(position.xz+normal.xz*.2-kaO.xy)*kaO.zw,0.).r);vD=bD.rgb;vT=tint.rgb*2.;vK=int(tint.a*255.+.5);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const PROP_F=COMMON+SKY+SHADOW+LIGHT+TANG+/*glsl*/`
in vec3 vW,vN,vE,vD,vT;in vec2 vU;in float vKf;flat in int vK;out vec4 o;uniform sampler2D tA,tB;uniform float lmR,hasLM,dust;uniform vec4 gr;
void main(){vec3 Ng=normalize(vN);if(!gl_FrontFacing)Ng=-Ng;vec3 V=normalize(camPos-vW);float ph=ign(gl_FragCoord.xy)*6.2831;
 vec4 A=texture(tA,vU),B=texture(tB,vU);vec3 alb=pow(A.rgb,vec3(2.2))*vT;float rough=clamp(A.a,.06,1.),metal=B.b;
 vec3 N=tangN(Ng,vW,vU,B.xy*2.-1.);if(dot(N,V)<0.)N=normalize(N-1.02*dot(N,V)*V);
 // ortamın tozu ve kiri
 vec3 an=abs(Ng);vec2 wp=an.y>.6?vW.xz:(an.x>an.z?vW.zy:vW.xy);vec4 n1=texture(tNoise,wp*.21),n2=texture(tNoise,wp*1.3+.37);float up=smoothstep(.35,.95,N.y);
 float du=dust*sat(up*(.35+.9*n1.r)*(.55+.9*n2.g)+.22*exp(-max(vW.y,0.)*5.)*n1.g);alb=mix(alb,vec3(.33,.30,.25),du*.62);rough=mix(rough,.95,du*.8);metal*=1.-du*.8;alb*=.86+.28*n2.r;
 float a=max(rough*rough,.004);float nv=sat(dot(N,V));vec3 f0=mix(vec3(.04),alb,metal);vec3 dif=alb*(1.-metal);
 vec3 E,Dd=vec3(0.);float dl=0.;if(hasLM>.5){E=vE*vE*vE*lmR*vKf;Dd=vD*2.-1.;float w=(dot(N,Dd)*.5+.5)/max(.25,dot(Ng,Dd)*.5+.5);E*=clamp(w,.25,1.9);dl=length(Dd);}else E=vec3(.25)*(Ng.y*.3+.7);
 vec3 D=E,S=vec3(0.);if(dl>.3){vec3 Ld=Dd/dl;S+=E*.55*dl*ggx(N,V,Ld,max(a,.12))*fres(f0,.6);}
 float nl=dot(N,sunDir);if(dot(Ng,sunDir)>0.&&nl>0.&&sunCol.g>0.)direct(sunCol*sunVis(vW,Ng,ph,6),sunDir,N,V,a,f0,D,S);
 vec3 Lf;vec3 fc=flash(vW,Ng,ph,4,Lf);if(fc.g>0.)direct(fc,Lf,N,V,a,f0,D,S);points(vW,N,V,a,f0,D,S);
 vec2 eb=envB(rough,nv);vec3 R=reflect(-V,N);vec3 en=envS(vK,vW,R,rough);en*=mix(1.,clamp(lum(E)/max(envAvg[vK],1e-4),.05,2.2),.45+.5*rough);S+=en*(f0*eb.x+eb.y);
 o=vec4(max(dif*D+S,0.),1.);}`;
// açılan kapı kanadı: UV dokulu, ışığı dört köşedeki sondalardan alır
export const KAPI_V=/*glsl*/`
in vec3 position;in vec3 normal;in vec2 uv;in vec4 tint;in vec4 matl;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 vW,vN,vO;out vec2 vU;out vec4 vT;flat out ivec2 vK;
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vO=position;vN=mat3(modelMatrix)*normal;vU=uv;vT=tint;vK=ivec2(int(matl.x+.5),normal.z>=0.?0:1);gl_Position=projectionMatrix*viewMatrix*w;}`;
export const KAPI_F=COMMON+SKY+SHADOW+LIGHT+/*glsl*/`
in vec3 vW,vN,vO;in vec2 vU;in vec4 vT;flat in ivec2 vK;out vec4 o;uniform sampler2DArray tAlb,tNrm;uniform vec3 amb[24];uniform int pk2[2];uniform vec2 boy;uniform vec4 gr;
vec3 E6(int c,vec3 N,vec3 n2){return (N.x>0.?amb[c]:amb[c+1])*n2.x+(N.y>0.?amb[c+2]:amb[c+3])*n2.y+(N.z>0.?amb[c+4]:amb[c+5])*n2.z;}
void main(){vec3 Ng=normalize(vN),V=normalize(camPos-vW);int layer=vK.x,pk=pk2[vK.y];float ph=ign(gl_FragCoord.xy)*6.2831;
 vec4 A=texture(tAlb,vec3(vU,float(layer))),B=texture(tNrm,vec3(vU,float(layer)));vec3 alb=A.rgb*A.rgb;float rough=A.a,hgt=B.b;
 if(layer==2){ // boyalı ahşap: boya yer yer kalkmış, altından ahşap görünür
  float mk=texture(tNoise,vO.xy*.31+float(vK.y)*.41+boy.x*3.).g*.75+texture(tNoise,vO.xy*1.7+.2).r*.25,ed=min(min(abs(vO.x),boy.x-abs(vO.x)),min(vO.y,boy.y-vO.y));float ky=max(B.a,1.-smoothstep(.60,.66,mk+.10*exp(-ed*18.)));vec4 W=texture(tAlb,vec3(vO.yx*.55,6.));alb=mix(W.rgb*W.rgb*vec3(.62,.50,.40),mix(alb,vec3(.62,.60,.56)*(.85+.3*hgt),smoothstep(.0,.4,1.-B.a))*vT.rgb,ky);rough=mix(W.a,mix(rough,.55,.5),ky);hgt=mix(hgt,.5,.5);
 }else alb*=mix(vec3(1.),vT.rgb,(layer==8||layer==6||layer==16||layer==14||layer==11||layer==12)?1.:B.a);float metal=layer==8?1.:(layer==7?(1.-B.a)*.35:0.);
 vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 d1=dFdx(vU),d2=dFdy(vU);vec3 p2=cross(dp2,Ng),p1=cross(Ng,dp1);vec3 Tg=p2*d1.x+p1*d2.x,Bt=p2*d1.y+p1*d2.y;float iv=inversesqrt(max(max(dot(Tg,Tg),dot(Bt,Bt)),1e-20));vec2 nx=B.xy*2.-1.;
 // kir: dipte, kolun çevresinde ve kenarlarda
 vec2 wp=vO.xy+boy*float(vK.y)*3.1;vec4 n1=texture(tNoise,wp*.083+boy.x),n2=texture(tNoise,wp*.31+.37);float foot=exp(-max(vO.y,0.)*2.6)*(.35+1.1*n1.g),leak=smoothstep(.52,.80,texture(tNoise,vec2(wp.x*.55,wp.y*.035)).a*.6+n1.r*.45)*smoothstep(0.,boy.y,vO.y);
 float el=exp(-dot((vec2(abs(vO.x),vO.y)-vec2(boy.x-.12,1.08))*vec2(3.2,2.4),(vec2(abs(vO.x),vO.y)-vec2(boy.x-.12,1.08))*vec2(3.2,2.4)))*(.3+.9*n2.g);
 float dirt=sat(gr.x*(foot+.75*leak+.6*smoothstep(.48,.75,n1.b)+.55*el));alb*=mix(vec3(1.),vec3(.40,.31,.21),dirt*.85);alb*=.82+.36*n2.r;rough=mix(rough,.95,dirt*.5);
 vec3 N=normalize(Tg*iv*nx.x+Bt*iv*nx.y+Ng*sqrt(max(0.,1.-dot(nx,nx))));if(dot(N,V)<0.)N=normalize(N-1.02*dot(N,V)*V);
 float a=max(rough*rough,.002);float nv=sat(dot(N,V));vec3 f0=mix(vec3(.04),alb,metal),dif=alb*(1.-metal);float cav=smoothstep(.0,.5,hgt)*.55+.45;
 vec3 q=N*N;float u=smoothstep(.1,.95,abs(vO.x)/boy.x),v=smoothstep(.3,1.9,vO.y);vec3 E=mix(mix(E6(0,N,q),E6(6,N,q),u),mix(E6(12,N,q),E6(18,N,q),u),v);
 E*=cav*mix(.62,1.,smoothstep(.0,.30,vO.y))*mix(.70,1.,smoothstep(.0,.10,abs(vO.x)));vec3 D=E,S=vec3(0.);
 if(sunCol.g>0.&&dot(Ng,sunDir)>0.&&dot(N,sunDir)>0.)direct(sunCol*sunVis(vW,Ng,ph,6),sunDir,N,V,a,f0,D,S);
 vec3 Lf;vec3 fc=flash(vW,Ng,ph,5,Lf);if(fc.g>0.)direct(fc,Lf,N,V,a,f0,D,S);points(vW,N,V,a,f0,D,S);
 vec2 eb=envB(rough,nv);vec3 en=envS(pk,vW,reflect(-V,N),rough);en*=mix(1.,clamp(lum(E)/max(envAvg[pk],1e-4),.05,2.2),.35+.6*rough);S+=en*(f0*eb.x+eb.y)*cav;
 o=vec4(max(dif*D+S,0.),1.);}`;
// silah, kol ve insan
export const TEX_V=(skin)=>/*glsl*/`
in vec3 position;in vec3 normal;in vec2 uv;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;${skin?`in vec4 skI,skW;uniform mat4 bones[${NB}];`:''}
out vec3 vW,vN,vO;out vec2 vU;
void main(){vO=position;vU=uv;${skin?'mat4 m=bones[int(skI.x)]*skW.x+bones[int(skI.y)]*skW.y+bones[int(skI.z)]*skW.z+bones[int(skI.w)]*skW.w;m=modelMatrix*m;':'mat4 m=modelMatrix;'}vec4 w=m*vec4(position,1.);vW=w.xyz;vN=mat3(m)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const TEX_F=(kind)=>COMMON+SKY+SHADOW+LIGHT+TANG+/*glsl*/`
#define KIND ${kind}
in vec3 vW,vN,vO;in vec2 vU;out vec4 o;uniform sampler2D tA,tB;uniform sampler2DArray tAlb,tNrm;uniform vec3 amb[6];uniform int pk;uniform float vm,heat;uniform vec3 tints[3];
void main(){vec3 Ng=normalize(vN);if(!gl_FrontFacing)Ng=-Ng;vec3 V=normalize(camPos-vW);float ph=ign(gl_FragCoord.xy)*6.2831;
 vec4 A=texture(tA,vU),B=texture(tB,vU);vec3 alb=pow(A.rgb,vec3(2.2));float rough=clamp(A.a,.10,1.),metal=0.;vec2 nx=B.xy*2.-1.;
#if KIND==0
 metal=B.b;float n0=texture(tNoise,vO.zy*2.7+vO.x).r,n3=texture(tNoise,vO.zy*9.+vO.x*3.).a;rough=clamp(rough+.04+(n0-.5)*.18+(n3-.5)*.08,.16,1.);alb*=(.88+.24*n0)*mix(tints[0],vec3(1.),smoothstep(.07,.17,A.r-A.b));alb=mix(alb,mix(vec3(lum(alb)),alb,.6)*.72,metal);
#elif KIND==1
 { float m=B.b;vec3 t=mix(vec3(1.),tints[0],smoothstep(.2,.45,m));t=mix(t,tints[1],smoothstep(.6,.9,m));alb*=t; }
#else
 { float k=1.-smoothstep(.25,.9,distance(camPos,vW));float cl=smoothstep(.3,.5,B.b);vec2 u2=vU*vec2(17.,15.3);vec4 d=texture(tNrm,vec3(u2,11.)),q=texture(tAlb,vec3(u2,11.));nx+=(d.xy*2.-1.)*mix(.30,.62,cl)*k;alb*=mix(1.,.62+.76*q.g*q.g/.5,k*.5);rough=mix(rough,min(1.,rough+.05),k);float n0=texture(tNoise,vU*2.3).r;alb*=.78+.40*n0; }
#endif
 vec3 N=tangN(Ng,vW,vU,nx);if(dot(N,V)<0.)N=normalize(N-1.02*dot(N,V)*V);float nv=sat(dot(N,V));
 float a=max(rough*rough,.012);vec3 f0=mix(vec3(.04),alb,metal),dif=alb*(1.-metal);
 vec3 n2=N*N;vec3 E=(N.x>0.?amb[0]:amb[1])*n2.x+(N.y>0.?amb[2]:amb[3])*n2.y+(N.z>0.?amb[4]:amb[5])*n2.z;vec3 D=E,S=vec3(0.);
 if(sunCol.g>0.&&dot(N,sunDir)>0.)direct(sunCol*sunVis(vW,Ng,ph,4),sunDir,N,V,a,f0,D,S);
 if(vm<.5){vec3 Lf;vec3 fc=flash(vW,Ng,ph,3,Lf);if(fc.g>0.)direct(fc,Lf,N,V,a,f0,D,S);}
 points(vW,N,V,a,f0,D,S);
 vec2 eb=envB(rough,nv);vec3 R=reflect(-V,N);vec3 en=envS(pk,vW,R,rough);float la=lum(amb[0]+amb[1]+amb[2]+amb[3]+amb[4]+amb[5])/6.;en*=clamp(la/max(envAvg[pk],1e-4),.05,2.5);S+=en*(f0*eb.x+eb.y);
#if KIND!=0
 S+=E*.05*pow(1.-nv,3.)*dif*4.; // kumaş tüyü
#endif
 vec3 c=dif*D+S;if(heat>0.)c+=vec3(1.,.12,.01)*heat*metal;o=vec4(max(c,0.),1.);}`;
export const DEPTH_V=skin=>/*glsl*/`in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;${skin?`in vec4 skI,skW;uniform mat4 bones[${NB}];`:''}
void main(){${skin?'mat4 m=bones[int(skI.x)]*skW.x+bones[int(skI.y)]*skW.y+bones[int(skI.z)]*skW.z+bones[int(skI.w)]*skW.w;':'mat4 m=modelMatrix;'}gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.);}`;
export const DEPTH_F=`precision mediump float;out vec4 o;void main(){o=vec4(1.);}`;
export const SKY_V=`in vec3 position;out vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}`;
export const SKY_F=COMMON+SKY+`in vec2 v;out vec4 o;uniform mat4 iVP;uniform vec3 camPos,sunDir,sunCol;void main(){vec4 a=iVP*vec4(v,1.,1.);vec3 d=normalize(a.xyz/a.w-camPos);vec3 c=sky(d);float s=dot(d,sunDir);c+=sunCol*(smoothstep(.99985,.99995,s)*40.+pow(sat(s),900.)*.6+pow(sat(s),24.)*.10);o=vec4(c,1.);}`;
export const GLASS_F=COMMON+SKY+SHADOW+LIGHT+`in vec3 vW,vN;in vec3 vU;out vec4 o;uniform float elk;void main(){vec2 u=vU.xy;float bk=vU.z,gk=mix(.05,1.,elk);vec3 V=normalize(camPos-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;
 vec4 n=texture(tNoise,u*.9+bk*3.);float edge=0.;if(bk>0.){vec2 c=vec2(fract(bk*7.3),fract(bk*3.7))*.5+.25;vec2 d=u/vec2(.6)-c;float a=atan(d.y,d.x);float k=floor(a*2.4+bk*40.);float r=.16+.32*fract(sin(k*91.7+bk*77.)*437.5)+.07*sin(a*11.+bk*20.);float q=length(d)-r;if(q<0.)discard;edge=smoothstep(.016,.0,q);}
 float dirt=smoothstep(.35,.8,n.r)*.55+.12+.25*smoothstep(.12,.0,u.y);float s=sunCol.g>0.?sunVis(vW,vec3(0.),0.,3):0.;
 vec3 R=reflect(-V,N);vec3 c=envS(0,vW,R,.08)*(.04+.96*pow(1.-sat(dot(N,V)),5.));float fwd=pow(sat(dot(-V,sunDir)),5.);
 vec3 L=skyH*gk*.35*dirt+sunCol*s*dirt*(.05+.45*fwd)+sunCol*s*edge*.4;o=vec4(c+L*vec3(.93,.96,.88)+edge*skyH*gk*.3,min(.92,dirt*.5+edge*.5));}`;
export const GLASS_V=`in vec3 position,normal,gu;uniform mat4 viewMatrix,projectionMatrix;out vec3 vW,vN,vU;void main(){vW=position;vN=normal;vU=gu;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;

// ---- son işleme ----
export const FS_V=`in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0,1);}`;
const H=COMMON+`in vec2 v;out vec4 o;`;
export const AO_F=H+`uniform sampler2D tD;uniform vec2 nf,px;uniform vec4 pj;float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
vec3 vp(vec2 u){float z=lin(textureLod(tD,u,0.).r);return vec3((u*2.-1.)*pj.xy*z,z);}
void main(){vec3 p=vp(v);if(p.z>60.){o=vec4(1.);return;}vec3 r=vp(v+vec2(px.x,0)),l=vp(v-vec2(px.x,0)),u=vp(v+vec2(0,px.y)),d=vp(v-vec2(0,px.y));vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(u.z-p.z)<abs(d.z-p.z)?u-p:p-d;vec3 n=normalize(cross(dy,dx));if(n.z>0.)n=-n;
 float R=clamp(p.z*.22,.035,.42);float ph=ign(gl_FragCoord.xy)*6.2831,s=0.;const int K=11;for(int i=0;i<K;i++){vec2 q=vogel(i,K,ph)*R/(p.z*pj.xy)*.5;vec3 e=vp(v+q)-p;float d2=dot(e,e);float f=sat(1.-d2/(R*R*1.6));s+=max(0.,dot(e,n)/sqrt(d2+1e-6)-.10)*f;}
 o=vec4(sat(1.-s*2.1/float(K)),0,0,1);}`;
export const AOB_F=H+`uniform sampler2D tA,tD;uniform vec2 px,nf;float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}void main(){float z=lin(textureLod(tD,v,0.).r),s=0.,w=0.;for(int y=-2;y<=1;y++)for(int x=-2;x<=1;x++){vec2 u=v+(vec2(x,y)+.5)*px;float k=exp(-abs(lin(textureLod(tD,u,0.).r)-z)*12./(z*.3+.1));s+=textureLod(tA,u,0.).r*k;w+=k;}o=vec4(s/max(w,1e-4));}`;
export const VOL_F=H+SHADOW+`uniform sampler2D tD,tNoise;uniform mat4 iVP;uniform vec3 camPos,fogA;uniform vec4 fog;uniform vec2 nf;uniform float time;uniform vec4 ptP[4];uniform vec3 ptC[4]; // fog: yoğunluk, hg, güneş çarpanı, fener çarpanı
void main(){float z=textureLod(tD,v,0.).r;vec4 a=iVP*vec4(v*2.-1.,z*2.-1.,1.);vec3 w=a.xyz/a.w-camPos;float L=min(length(w),34.);vec3 d=normalize(w);float j=ign(gl_FragCoord.xy);
 const int N=20;float t0=0.;vec3 c=vec3(0.);float T=1.;float cs=dot(d,sunDir),g=fog.y;float hg=(1.-g*g)/pow(1.+g*g-2.*g*cs,1.5)*.25;
 for(int i=0;i<N;i++){float f=(float(i)+j)/float(N);float t=L*f*f*.85+L*f*.15;float dt=L*((2.*f*.85+.15)/float(N));vec3 p=camPos+d*t;float n=textureLod(tNoise,p.xz*.06+vec2(time*.004,p.y*.09),0.).r*.7+textureLod(tNoise,p.xy*.17+time*.006,0.).g*.5;float den=fog.x*max(.15,n*1.7-.25);
  vec3 s=fogA;if(sunCol.g>0.){vec3 q=(sunM*vec4(p,1.)).xyz;s+=sunCol*fog.z*hg*texture(tSun,vec3(q.xy,q.z-.0004));}
  if(flOn>.01){vec3 e=p-flP;float r2=dot(e,e);float cc=dot(e,flD)/sqrt(r2);if(cc>.86)s+=flC*fog.w*feI(cc)*(flOn<1.5?1./(r2+.25):.012)*flVis(p,0.,1);}
  for(int k=1;k<4;k++)if(ptP[k].w>0.){vec3 e=p-ptP[k].xyz;float r2=dot(e,e);s+=ptC[k]*.10/(r2+.15)*sat(1.-r2/(ptP[k].w*ptP[k].w));}
  for(int k=0;k<2;k++)if(dfP[k].w>0.){vec3 q;s+=flC*fog.w*dfK(k,p,q);}
  c+=T*s*den*dt;T*=exp(-den*dt*.8);}
 o=vec4(c,T);}`;
export const COMP_F=H+`uniform sampler2D tC,tD,tA,tV,tH;uniform vec2 nf,px,pxV,jt;uniform mat4 iVP,prevVP;uniform vec3 camPos;uniform float aoK,reset;float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
vec3 cvt(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 icv(vec3 c){return c/max(1e-3,1.-max(c.r,max(c.g,c.b)));}
vec3 yco(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 iyc(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
void main(){float z=textureLod(tD,v,0.).r,lz=lin(z);
 vec4 s=vec4(0.);float ws=0.;for(int i=0;i<4;i++){vec2 u=v+(vec2(i&1,i>>1)-.5)*pxV*1.6;float k=1./(.02+abs(lin(textureLod(tD,u,0.).r)-lz)/lz);s+=textureLod(tV,u,0.)*k;ws+=k;}s/=ws;
 float ao=mix(1.,textureLod(tA,v,0.).r,aoK);vec3 c=vec3(0.),m1=vec3(0.),m2=vec3(0.);float bz=z;vec2 bo=vec2(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 e=vec2(x,y)*px;vec3 q=yco(cvt(min(textureLod(tC,v+e,0.).rgb,vec3(200.))*ao*s.a+s.rgb));m1+=q;m2+=q*q;if(x==0&&y==0)c=q;if((x==0)!=(y==0)){float zz=textureLod(tD,v+e,0.).r;if(zz<bz){bz=zz;bo=e;}}}
 m1/=9.;m2=sqrt(max(vec3(0.),m2/9.-m1*m1));
 vec4 a=iVP*vec4((v+bo)*2.-1.,bz*2.-1.,1.);vec4 q=prevVP*vec4(a.xyz/a.w,1.);vec2 hu=q.xy/q.w*.5+.5-bo+jt;if(lin(bz)<.95)hu=v;
 float al=.10;if(reset>.5||any(lessThan(hu,vec2(0.)))||any(greaterThan(hu,vec2(1.))))al=1.;
 vec3 h=yco(cvt(textureLod(tH,hu,0.).rgb));vec3 g=m2*1.35;vec3 hc=clamp(h,m1-g,m1+g);al=mix(al,min(1.,al*2.4),clamp(length((v-hu)/px)*.12,0.,1.));
 c=mix(hc,c,al);o=vec4(max(icv(iyc(c)),0.),1.);}`;
export const MB_F=H+`uniform sampler2D tC,tD;uniform vec2 nf,px;uniform mat4 iVP,prevVP;uniform float mb;float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
void main(){float z=textureLod(tD,v,0.).r,lz=lin(z);vec4 a=iVP*vec4(v*2.-1.,z*2.-1.,1.);vec4 q=prevVP*vec4(a.xyz/a.w,1.);vec2 ve=(v-(q.xy/q.w*.5+.5))*mb*smoothstep(.55,1.1,lz);float l=length(ve);ve*=min(1.,.06/max(l,1e-5));
 vec3 c;if(l<px.x*1.5)c=textureLod(tC,v,0.).rgb;else{float j=ign(gl_FragCoord.xy)-.5;c=vec3(0.);for(int i=0;i<8;i++)c+=textureLod(tC,v+ve*((float(i)+j+.5)/8.-.5),0.).rgb;c/=8.;}o=vec4(c,1.);}`;
export const DOWN_F=H+`uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 c=vec3(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 s=textureLod(t,v+vec2(x,y)*px*1.1,0.).rgb;float k=(2.-abs(float(x)))*(2.-abs(float(y)));if(first>.5)k/=1.+lum(s)*.15;c+=s*k;w+=k;}o=vec4(c/w,1.);}`;
export const UP_F=H+`uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=textureLod(t,v+vec2(x,y)*px*1.2,0.).rgb*(2.-abs(float(x)))*(2.-abs(float(y)));o=vec4(mix(textureLod(b,v,0.).rgb,c/16.,k),1.);}`;
export const EXP_F=H+`uniform sampler2D t,pv;uniform float dt,reset;uniform vec4 ex;void main(){float s=0.,w=0.;for(int y=0;y<7;y++)for(int x=0;x<11;x++){vec2 u=(vec2(x,y)+.5)/vec2(11.,7.);vec2 c=(u-vec2(.5,.52))*vec2(1.3,1.6);float k=exp(-dot(c,c)*3.2)+.08;s+=log2(max(lum(textureLod(t,u,0.).rgb),1e-4))*k;w+=k;}
 float tg=clamp(log2(ex.x)-s/w,ex.y,ex.z);vec2 p=texelFetch(pv,ivec2(0),0).rg;if(reset>.5||p.x!=p.x){o=vec4(tg,0,0,1);return;}float om=tg<p.x?ex.w*1.7:ex.w;float ac=om*om*(tg-p.x)-2.*.78*om*p.y;float d=min(dt,.04);p.y+=ac*d;p.x+=p.y*d;o=vec4(p,0,1);}`;
export const LENS_F=H+`uniform sampler2D tC,tB,tE,tNoise,tDirt;uniform vec4 lens;uniform vec2 rs,asp;uniform float ca,time,dmg,grain,blood,mos,flashy;uniform vec4 heads[8];uniform vec3 wb,hal;uniform float dead,crack,kip;uniform sampler2D tD;float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}uniform vec2 nf;
// lens: K, taşma, balıkgözü, bloom
vec2 toSrc(vec2 p,float k){float r=length(p)+1e-6;float t=tan(min(r*k,1.45))/tan(k);return p/r*mix(r,t,lens.z)/lens.y;}
vec3 fetch(vec2 s){vec2 u=vec2(s.x,s.y*asp.x)*.5+.5;for(int i=0;i<8;i++){if(heads[i].z<=0.)continue;vec2 d=(u-heads[i].xy)*vec2(asp.x,1.);if(length(d)<heads[i].z*1.12*mos){float dz=textureLod(tD,u,0.).r;if(nf.x*nf.y/(nf.y-dz*(nf.y-nf.x))<heads[i].w-.45)continue;float b=max(heads[i].z*.36,.006);vec2 q=heads[i].xy*vec2(asp.x,1.)+(floor(d/b)+.5)*b;if(length((q-heads[i].xy*vec2(asp.x,1.)))<heads[i].z*1.05){vec2 c=q/vec2(asp.x,1.);vec2 e=vec2(b*.25/asp.x,b*.25);return (textureLod(tC,c+e,0.).rgb+textureLod(tC,c-e,0.).rgb+textureLod(tC,c+vec2(e.x,-e.y),0.).rgb+textureLod(tC,c-vec2(e.x,-e.y),0.).rgb)*.25;}}}return textureLod(tC,clamp(u,0.,1.),0.).rgb;}
vec3 tm(vec3 x){x=max(x,0.);vec3 a=x*(x*2.40+.045)/(x*(x*2.36+.62)+.155);return clamp(a,0.,1.);}
void main(){vec2 p=(v*2.-1.)*vec2(1.,1./asp.x);p.x+=rs.x*(v.y-.5);p.y+=rs.y*(v.y-.5);
 vec2 cr=vec2(0.);if(crack>0.){vec4 n=textureLod(tDirt,v,0.);cr=(vec2(n.a,fract(n.a*7.31))-.5)*.07*crack;}
 float r2=dot(p,p);vec3 c=vec3(0.);vec3 w=vec3(0.);for(int i=0;i<5;i++){float t=(float(i)-2.)*.5;vec3 k=max(vec3(0.),vec3(1.-abs(t-.8)*1.1,1.-abs(t)*1.1,1.-abs(t+.8)*1.1));c+=fetch(toSrc(p*(1.+t*ca*(.25+r2))+cr,lens.x))*k;w+=k;}c/=w;
 vec2 s=toSrc(p+cr,lens.x);vec2 su=vec2(s.x,s.y*asp.x)*.5+.5;vec3 bl=textureLod(tB,clamp(su,0.,1.),0.).rgb;vec4 dt=textureLod(tDirt,v,0.);
 float smud=dt.r;c=mix(c,bl,lens.w+smud*.16)+bl*(smud*smud*.20);
 float ev=exp2(texelFetch(tE,ivec2(0),0).r);c*=ev*wb;
 // 1: gece görüşü (yeşil fosfor, parıldayan gren) 2: kapı altı kamerası
 if(kip>.5){vec2 g=floor(v*vec2(620.*asp.x,620.));float y=dot(c,vec3(.42,.42,.16));if(kip<1.5){y+=lum(bl)*ev*.16;y=y*1.25+.012;float q=h1(vec3(g,floor(time*24.))),q2=h1(vec3(g+31.,floor(time*24.)));y*=.80+.40*q;y+=step(.9975,q2)*.35*exp(-y*3.);c=vec3(.20,1.,.34)*y*.92+vec3(.55,.35,.45)*smoothstep(.8,3.,y);}else{y*=.86+.28*h1(vec3(g*.5,floor(time*15.)));c=vec3(.90,1.,.97)*y*1.12+.004;}}
 float L=lum(c);if(kip<.5||kip>1.5)c=mix(c,vec3(L),.10+.22*smoothstep(1.2,6.,L));
 c=tm(c*.92);
 // kan / hasar
 if(blood>0.){vec2 bw=(textureLod(tNoise,v*vec2(1.7,1.13),0.).rg-.5)*.075+(textureLod(tNoise,v*vec2(7.,4.7),0.).gr-.5)*.020;bw.y+=.030*textureLod(tNoise,v*vec2(3.1,.4),0.).r;float bg=textureLod(tDirt,v+bw,0.).g;float m=smoothstep(1.-blood,1.-blood+.20,bg);float th=smoothstep(1.-blood+.05,1.05,bg);c=mix(c,c*mix(vec3(.62,.10,.07),vec3(.22,.012,.010),th)+vec3(.035,.001,.0)*min(L,1.),m*.94);}
 c=clamp(c,0.,1.);float Y=lum(c);c=mix(vec3(Y),c,.86);c=mix(c,vec3(Y)*vec3(1.05,.93,.90),dmg*.75);
 c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.26);c=c*vec3(.965,.985,.955)+vec3(.012,.020,.020);
 if(crack>0.)c+=dt.b*crack*.10*(.3+Y);
 vec2 e=abs(vec2(s.x,s.y*asp.x));float vg=smoothstep(1.02,.90,max(e.x,e.y*.98))*(1.-.42*smoothstep(.45,1.25,r2));float rr=length(max(abs(v*2.-1.)-vec2(.80,.72),0.)/vec2(.20,.28));vg*=smoothstep(1.06,.80,rr);
 if(kip>1.5)vg*=smoothstep(1.02,.86,length((v*2.-1.)*vec2(asp.x*.62,1.)));
 c*=vg*(1.-dead);o=vec4(c,Y);}`;
export const ISP_F=H+`uniform sampler2D t,tE;uniform vec2 px;uniform float time,grain,comp,sharp,glitch;
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.299,.587,.114)),dot(c,vec3(-.169,-.331,.5)),dot(c,vec3(.5,-.419,-.081)));}
vec3 rg(vec3 y){return vec3(y.x+1.402*y.z,y.x-.344*y.y-.714*y.z,y.x+1.772*y.y);}
void main(){vec2 u=v;if(glitch>0.){float b=floor(v.y*28.);float g=step(1.-glitch*.35,h1(vec3(b,floor(time*18.),3.)));u.x+=g*(h1(vec3(b,floor(time*24.),9.))-.5)*.10*glitch;vec2 bk=floor(v*vec2(40.,24.));if(h1(vec3(bk,floor(time*12.)))>1.-glitch*.12)u=(bk+.5)/vec2(40.,24.);}
 vec3 c=textureLod(t,u,0.).rgb;vec3 a=textureLod(t,u+vec2(px.x,0),0.).rgb+textureLod(t,u-vec2(px.x,0),0.).rgb+textureLod(t,u+vec2(0,px.y),0.).rgb+textureLod(t,u-vec2(0,px.y),0.).rgb;vec3 a2=textureLod(t,u+px*vec2(2,1.5),0.).rgb+textureLod(t,u-px*vec2(2,1.5),0.).rgb+textureLod(t,u+px*vec2(2,-1.5),0.).rgb+textureLod(t,u-px*vec2(2,-1.5),0.).rgb;
 float gain=sat((texelFetch(tE,ivec2(0),0).r-1.)*.17);float Y=yc(c).x;float dY=Y-yc(a*.25).x,dY2=Y-yc(a2*.25).x;Y+=clamp(dY*1.15+dY2*.75,-.13,.13)*sharp;
 vec3 ch=yc(textureLod(t,u,2.).rgb);vec3 b8=yc(textureLod(t,(floor(u/px/8.)+.5)*8.*px,3.).rgb);
 float act=abs(dY)+abs(dY2);float flat_=smoothstep(.028,.004,act);float k=comp*flat_*(.30+.45*smoothstep(.5,.05,Y));Y=mix(Y,b8.x+floor((Y-b8.x)*64.+.5)/64.,k);ch.yz=mix(ch.yz,b8.yz,comp*.45);ch.yz=mix(ch.yz,floor(ch.yz*110.+.5)/110.,comp*.5);
 vec2 q=floor(v/px);float f=floor(time*30.);float n=h1(vec3(q,f))+h1(vec3(q+17.,f+3.))-1.;vec2 qq=floor(q/2.);float n2=h1(vec3(qq,f+9.))-.5,n3=h1(vec3(qq+5.,f+13.))-.5;float am=grain*(.018+.085*gain)*mix(1.,.35,smoothstep(.2,.9,Y));
 Y+=n*am+(h1(vec3(q.y,f,1.))-.5)*am*.16;ch.y+=n2*am*.75;ch.z+=n3*am*.75;
 o=vec4(clamp(rg(vec3(Y,ch.yz)),0.,1.),1.);}`;
