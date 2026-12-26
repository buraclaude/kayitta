// Prop kütüphanesi — hepsi parametrik geometri
import {L} from './textures.js';
import {hex,Builder} from './geo.js';
const T=hex;
export const mat={
  steel:{l:L.STEEL,t:[.55,.55,.56]},dark:{l:L.STEEL,t:[.16,.16,.17]},chrome:{l:L.STEEL,t:[1.2,1.2,1.2]},
  wood:{l:L.WOOD},black:{l:L.RUBBER,t:[.07,.07,.075]},grey:{l:L.RUBBER,t:[.4,.4,.38]},conc:{l:L.CONCRETE},card:{l:L.CARD},
};
const pm=(c,o={})=>({l:L.METALP,t:T(c),...o});
export const paint=pm;

export function door(b,w,h,{open=0,color='#6f7f73',frame='#5a6358',metal=false,side=1,win=false,n=1}={}){
  const F=metal?pm(frame):{l:L.WOOD,t:wt(frame,2.2)};const t=.21;
  b.box(-w/2-.03,h/2+.03,0,.07,h+.06,t,{...F,b:.008,c:1});b.box(w/2+.03,h/2+.03,0,.07,h+.06,t,{...F,b:.008,c:1});b.box(0,h+.035,0,w+.12,.07,t,{...F,b:.008});
  if(open===null)return;
  const D=metal?pm(color):{l:L.PAINT,t:T(color).map(x=>x*1.3),us:.7};
  // kanat haritaya katılmaz: menteşe köşesi sıfırda duran ayrı bir ağ olur, kapi.js döndürür
  const leaf=(sx,lw)=>{const c=-sx*lw/2,K=[],t=.045,W=lw-.01,y0=.015,y1=h-.005;let tohum=0;for(let i=0;i<(win?12:14);i++)tohum=(tohum*31+b.r()*1e6)|0; // haritanın rastgele sırası değişmesin
    const q=new Builder(tohum),kt=(x,y,w,h)=>K.push([x-w/2,y-h/2,x+w/2,y+h/2]),g=(x,y,w,h,d=t,o={})=>q.box(x,y,0,w,h,d,{...D,b:.003,...o}),iki=f=>{for(const z of [-1,1])f(z);};
    const ST={...mat.steel,b:.002};
    if(win){const s=lw*.26,wy=[.99,h-.35];kt(c,.5,W,.98);kt(c,h-.18,W,.34);kt(c-lw*.36,1.42,s,.9);kt(c+lw*.36,1.42,s,.9);g(c,.5,W,.97);g(c,h-.18,W,.345);for(const e of [-1,1])g(c+e*lw*.36,(wy[0]+wy[1])/2,s,wy[1]-wy[0]);
      const ww=lw*.46,my=(wy[0]+wy[1])/2,wh=wy[1]-wy[0];iki(z=>{for(const e of [-1,1]){q.box(c+e*(ww/2+.009),my,z*.0245,.018,wh+.036,.012,{...D,b:.004});q.box(c,my+e*(wh/2+.009),z*.0245,ww,.018,.012,{...D,b:.004});}q.box(c,.17,z*.0235,W-.06,.26,.003,ST);});}
    else{kt(c,(y0+y1)/2,W,y1-y0);const s=Math.min(.115,lw*.13),x0=c-W/2,x1=c+W/2,al=.21,or=[.93,1.09],us=.125;
      if(metal){g(c,(y0+y1)/2,W,y1-y0);iki(z=>{for(const [a,e] of [[.32,.92],[1.16,h-.20]])q.box(c,(a+e)/2,z*.0235,W-.24,e-a,.006,{...D,b:.005});q.box(c,.15,z*.0235,W-.05,.22,.003,ST);for(let i=0;i<6;i++)q.box(c,.45+i*.055,z*.0285,W-.40,.016,.010,{...D,b:.004});});}
      else{for(const e of [-1,1])g(c+e*(W/2-s/2),(y0+y1)/2,s,y1-y0);const iw=W-2*s;g(c,y0+al/2,iw,al);g(c,(or[0]+or[1])/2,iw,or[1]-or[0]);g(c,y1-us/2,iw,us);const n=lw>.75?2:1,ms=.085;
        for(const [a,e] of [[y0+al,or[0]],[or[1],y1-us]]){if(n>1)g(c,(a+e)/2,ms,e-a);const pw=(iw-(n-1)*ms)/n;for(let k=0;k<n;k++){const px=c-iw/2+pw/2+k*(pw+ms);g(px,(a+e)/2,pw,e-a,.016,{b:0});g(px,(a+e)/2,pw-.075,e-a-.075,.030,{b:.011});iki(z=>{const r=.012;for(const d of [-1,1]){q.box(px+d*(pw/2-r/2),(a+e)/2,z*.0155,r,e-a,.010,{...D,b:.004});q.box(px,(a+e)/2+d*((e-a)/2-r/2),z*.0155,pw,r,.010,{...D,b:.004});}});}}}}
    // kol, ayna, kilit göbeği ve menteşeler
    const hx=-sx*(lw-.065);iki(z=>{q.box(hx,1.0,z*.0245,.038,.215,.005,ST);q.tube([[hx,1.045,z*.026],[hx,1.045,z*.078],[hx+sx*.118,1.040,z*.078]],.0085,{...mat.steel,sg:8,rb:.018});q.at(hx,1.045,z*.027,0,()=>q.cyl(0,0,0,.016,.014,.008,12,{...mat.steel,b:.002}),z*Math.PI/2);q.at(hx,.945,z*.027,0,()=>q.cyl(0,0,0,.0085,.0085,.006,10,{...mat.dark,b:.001}),z*Math.PI/2);});
    q.box(-sx*(lw-.0055),1.0,0,.002,.20,.022,ST);for(const y of [.22,h/2,h-.24])q.cyl(-sx*.002,y,side*.027,.0085,.0085,.10,8,{...mat.steel,b:.002});
    return {sx,L:lw,x:sx*w/2,z:.05*side,kutu:K,b:q};};
  b.kapilar.push({m:b.m.clone(),w,h,ac:open,side,metal,win,kanat:n===2?[leaf(-1,w/2),leaf(1,w/2)]:[leaf(-1,w)]});
}
export function windowFrame(b,w,h,{th=.35,color='#b9b7a8',nx=3,ny=2,broken=.4,glass=true,bars=false,sill=true}={}){
  const F={l:L.METALP,t:T(color),b:.004,res:.8},f=.05;
  b.box(0,f/2,0,w,f,.07,F);b.box(0,h-f/2,0,w,f,.07,F);b.box(-w/2+f/2,h/2,0,f,h,.07,F);b.box(w/2-f/2,h/2,0,f,h,.07,F);
  for(let i=1;i<nx;i++)b.box(-w/2+w*i/nx,h/2,0,.035,h-2*f,.05,F);
  const yy=[f];for(let j=1;j<ny;j++){const y=j===ny-1&&ny>1?h*.72:h*j/ny;yy.push(y);b.box(0,y,0,w-2*f,.035,.05,F);}yy.push(h-f);
  if(sill)b.box(0,-.02,th*.5+.03,w+.12,.045,.2,{l:L.CONCRETE,t:[1.3,1.3,1.25],b:.008});
  if(glass)for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x0=-w/2+w*i/nx+.02,x1=-w/2+w*(i+1)/nx-.02,y0=yy[j]+.015,y1=yy[j+1]-.015,k=b.r();if(k<broken*.5)continue;
    b.pane(x0,y0,x1,y1,k<broken?b.r()+.01:0);}
  if(bars)for(let i=0;i<Math.round(w/.13);i++)b.cyl(-w/2+.065+i*.13,.02,-.1,.008,.008,h-.04,6,{...pm('#3c3f3c'),b:0});
}
export function radiator(b,w,{c='#c9c4b2'}={}){const n=Math.round(w/.075);const o={...pm(c),b:.012,res:.7};for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.075;b.box(x,.42,0,.055,.56,.11,o);}b.tube([[-w/2-.03,.2,0],[w/2+.03,.2,0]],.02,pm(c));b.tube([[-w/2-.03,.64,0],[w/2+.03,.64,0]],.02,pm(c));b.tube([[w/2+.02,.2,0],[w/2+.12,.2,0],[w/2+.12,-.0,0]],.013,pm(c));b.solid(0,.42,0,w,.6,.13,L.METALP);}
export function lampBox(b,len,{on=true,w=.16,c=[1,.95,.82],e=9,hang=0,ax='x'}={}){const X=ax==='x';const B=(l,h,d)=>X?[l,h,d]:[d,h,l];
  b.box(0,-.03-hang,0,...B(len,.06,w),{...pm('#cfd0c8'),b:.006});for(const s of [-1,1]){const p=s*w*.25;const [x,z]=X?[0,p]:[p,0];
    b.box(x,-.075-hang,z,...B(len*.94,.026,.026),{l:L.RUBBER,t:on?c:[.5,.5,.48],e:on?e/16:0,f:on?1:0,b:.008,res:.6});}
  if(hang)for(const s of [-1,1]){const p=s*len*.38;b.tube([[X?p:0,0,X?0:p],[X?p:0,-hang,X?0:p]],.004,{...mat.dark,sg:4});}
  if(on)b.lamp(0,-.095-hang,0,X?len*.94:w*.8,X?w*.8:len*.94,c.map(x=>x*e*(.026*2)/(w*.8)*1.3));}
export function bed(b,{mattress=true,t}={}){ // demir karyola; baş ucu -x
  b.model('karyola',{ry:Math.PI/2,t:t||[1,1,1]});
  if(mattress){const q=b.r()*9,m={l:L.FABRIC,t:[1.02,.95,.78],ox:0,oy:0};b.at(b.r.r(-.05,.02),.50,b.r.r(-.04,.04),b.r.r(-.05,.05),()=>{pillow(b,1.84,.15,.80,m,q);if(b.r()<.6)b.at(-.70,.135,b.r.r(-.05,.05),Math.PI/2+b.r.r(-.2,.2),()=>pillow(b,.62,.12,.38,{l:L.FABRIC,t:[1.15,1.1,.98]},q+3));});}
  b.solid(0,.3,0,2.0,.6,.88,L.METALP);}
export function pillow(b,w,h,d,m,q=1,sq=6){ // yumuşak kutu
  const f=(u,v)=>{const a=u*Math.PI*2,p=(v-.5)*Math.PI;const se=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e),e=2/sq;const cp=se(Math.cos(p),e*1.6),x=se(Math.cos(a),e)*cp,z=-se(Math.sin(a),e)*cp,y=se(Math.sin(p),e*1.6);
    const dn=.10*Math.sin(x*5+q)*Math.sin(z*4+q*2)*Math.max(0,y);return [x*w/2,h/2+y*h/2*(1-.12*Math.sin(x*7+q*3)*.5-dn*2)+Math.sin(x*3+q)*h*.06,z*d/2];};b.surf(28,12,(w+d)*2,h+d,f,{...m});}
export function gurney(b){const P=mat.steel;b.tube([[-.95,.72,-.3],[.95,.72,-.3],[.95,.72,.3],[-.95,.72,.3],[-.95,.72,-.29]],.016,P);for(const x of [-.7,.7]){b.tube([[x,.1,-.28],[-x*.5,.7,-.28]],.013,P);b.tube([[x,.1,.28],[-x*.5,.7,.28]],.013,P);for(const z of [-.28,.28])b.at(x,.06,z,0,()=>b.torus(.045,.018,12,6,mat.black),Math.PI/2);b.tube([[x,.1,-.28],[x,.1,.28]],.012,P);}
  b.at(0,.73,0,0,()=>pillow(b,1.86,.09,.58,{l:L.LEATHER,t:[.12,.17,.2]},3));b.solid(0,.4,0,1.9,.8,.6,L.STEEL);}
export function wheelchair(b){b.model('tekerlekli',{ry:-Math.PI/2,s:.92});b.solid(0,.45,0,.75,.9,.62,L.STEEL);}
export function ivStand(b){const P=mat.steel;for(let i=0;i<5;i++){const a=i*1.2566;b.tube([[0,.1,0],[Math.cos(a)*.26,.05,Math.sin(a)*.26]],.01,{...P,sg:6});b.at(Math.cos(a)*.26,.03,Math.sin(a)*.26,a,()=>b.torus(.02,.01,8,5,mat.black),Math.PI/2);}b.cyl(0,.08,0,.011,.011,1.75,8,P);b.tube([[-.12,1.78,0],[-.1,1.82,0],[.1,1.82,0],[.12,1.78,0]],.006,P);}
function wt(c,k){const t=T(c),l=t[0]*.3+t[1]*.6+t[2]*.1;return t.map(x=>(x*.32+l*.68)*k);}
const hsh=b=>{const e=b.m.elements;const x=Math.sin(e[12]*12.9898+e[14]*78.233)*43758.5453;return x-Math.floor(x);};
// k: 0 okul sandalyesi, 1 ahşap, 2 plastik
export function chair(b,{k,t}={}){const h=hsh(b);k=k??(h<.62?0:2);const T0=[[1.7,1.3,.75],[.8,1.05,1.3],[1.5,.75,.6]][Math.floor(h*97)%3];b.model(['sandalye1','sandalye2','sandalye3'][k],{ry:Math.PI/2,s:k===0?.92:.95,t:t||(k===0?T0:k===1?[.85,.72,.55]:[.8,.8,.78])});b.solid(0,.3,0,.42,.6,.42,L.WOOD);}
export function desk(b,{w=1.4,d=.7}={}){if(w<1.28){b.model('sira',{s:[w/.72,.86,d/.55*.95],t:[1.5,1.4,1.2]});b.solid(0,.38,0,w,.76,d,L.WOOD);}else{b.model('masa',{s:[w/2.0,.95,Math.max(.78,d/.95)]});b.solid(0,.38,0,w,.76,.76,L.METALP);}}
export function locker(b,n=3,{c='#5d6f73',open=.3}={}){const P=pm(c);const w=.38,h=1.85,d=.48;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w;const op=b.r()<open;if(!op)b.box(x,h/2+.05,0,w-.004,h,d,{...P,b:.005});else{b.box(x-w/2+.01,h/2+.05,0,.014,h,d,P);b.box(x+w/2-.01,h/2+.05,0,.014,h,d,P);b.box(x,h/2+.05,-d/2+.01,w-.03,h,.014,P);b.box(x,.06,0,w-.03,.016,d,P);b.box(x,h+.04,0,w-.004,.016,d,P);b.box(x,1.5,0,w-.03,.012,d-.03,P);}
    b.at(x-w/2+.01,.05,d/2+.008,op?-b.r.r(.8,2.1):0,()=>{b.box(w/2-.008,h/2,0,w-.025,h-.03,.014,{...P,b:.004});for(let k=0;k<5;k++)b.box(w/2-.008,h-.2-k*.03,.008,w*.5,.008,.006,{...P,b:.002,res:.5});b.box(w-.07,h*.52,.012,.02,.1,.014,{...mat.steel,b:.003});});}
  b.solid(0,h/2,0,n*w,h+.1,d,L.METALP);}
export function shelf(b,{w=1.8,fill=.7}={}){const n=Math.max(1,Math.round(w/.95)),u=w/n;for(let i=0;i<n;i++){const X=(i-(n-1)/2)*u;b.model('raf',{x:X,s:[u/.93,1,.86]});for(const y of [.415,.915,1.40]){let x=X-u/2+.08;while(x<X+u/2-.26){if(b.r()<fill){const q=b.r.r(.22,.38),g=b.r.r(.18,.36),k=b.r();if(k<.86)b.at(x+q/2,y+g/2,b.r.r(-.04,.04),b.r.r(-.15,.15),()=>carton(b,q,g,b.r.r(.28,.42)));else b.model('sandik1',{x:x+.2,y:y,z:0,s:.5,ry:b.r.r(-.2,.2)});x+=q+.05;}else x+=.3;}}}b.solid(0,.95,0,w,1.9,.5,L.STEEL);}
export function carton(b,w,h,d){const t=b.r.r(.72,1.1),f=b.r()<.5;b.model('koli',{y:-h/2,ry:f?Math.PI:0,s:[w/.385,h/.345,d/.52],t:[t,t*.98,t*.95]});}
export function crate(b,s=.8,{c=[1,1,1],h}={}){h=h||s;const M={l:L.WOOD,t:c,b:.005};b.box(0,h/2,0,s-.05,h-.05,s-.05,{...M,t:c.map(x=>x*.75)});const e=.085;for(const x of [-1,1])for(const z of [-1,1]){b.box(x*(s/2-e/2),h/2,z*(s/2-.012),e,h,.024,M);b.box(x*(s/2-.012),h/2,z*(s/2-e/2-.024),.024,h,e,M);}for(const y of [e/2,h-e/2])for(const z of [-1,1]){b.box(0,y,z*(s/2-.012),s-2*e,e,.022,{...M,rot:1});b.box(z*(s/2-.012),y,0,.022,e,s-2*e-.04,{...M,rot:1});}
  for(let i=0;i<5;i++)b.box((i-2)*(s/5),h+.008,0,s/5-.008,.02,s,M);b.solid(0,h/2,0,s,h,s,L.WOOD);}
export function pallet(b){const M={l:L.WOOD,t:[.85,.82,.78],b:.004};for(let i=0;i<7;i++)b.box((i-3)*.17,.125,0,.12,.02,1.0,M);for(const z of [-.44,0,.44]){b.box(0,.065,z,1.18,.09,.1,{...M,rot:1});}for(const x of [-.5,0,.5])b.box(x,.012,0,.1,.02,1,M);b.solid(0,.07,0,1.2,.14,1,L.WOOD);}
export function barrel(b,c='#3d5c78'){const h=hsh(b),ry=h*40;if(c==='#8c3b1f')b.model('varil1',{ry,t:[.9,.9,.9]});else if(c==='#77722c')b.model('varil3',{ry,s:[.92,.95,.92],t:[2,1.25,.32]});else if(h<.45)b.model('varil2',{ry});else b.model('varil3',{ry,s:[.92,.95,.92]});b.solid(0,.44,0,.52,.88,.52,L.METALP);}
export function tire(b){b.torus(.25,.085,26,10,{...mat.black,sq:1.15});}
export function tires(b,n=4){for(let i=0;i<n;i++)b.model('lastik',{x:b.r.r(-.04,.04),y:.09+i*.165,z:b.r.r(-.04,.04),ry:b.r()*6,rx:Math.PI/2,s:1.08,t:[1.6,1.6,1.6]});b.solid(0,n*.083,0,.6,n*.165,.6,L.RUBBER);}
export function extinguisher(b){b.model('yanginsondur',{ry:hsh(b)*6});b.solid(0,.3,0,.26,.6,.26,L.STEEL);}
export function duct(b,Ln,w,h,ax='x'){const n=Math.round(Ln/1.2);for(let i=0;i<n;i++){const p=-Ln/2+Ln*(i+.5)/n,l=Ln/n;const S=ax==='x'?[l-.01,h,w]:[w,h,l-.01],F=ax==='x'?[.035,h+.05,w+.05]:[w+.05,h+.05,.035];b.box(ax==='x'?p:0,0,ax==='x'?0:p,...S,{l:L.STEEL,t:[.72,.74,.76],b:.006,res:.8});b.box(ax==='x'?p+l/2:0,0,ax==='x'?0:p+l/2,...F,{l:L.STEEL,t:[.6,.62,.64],b:.004,res:.5});}}
export function pipes(b,Ln,rs,ax='x',cols=['#8d3b2c','#8a8a80','#54666e']){let o=0;rs.forEach((r,i)=>{const p=o+r;o+=r*2+.06;const P=ax==='x'?[[-Ln/2,0,p],[Ln/2,0,p]]:[[p,0,-Ln/2],[p,0,Ln/2]];b.tube(P,r,{...pm(cols[i%cols.length]),sg:12,res:.8});const n=Math.floor(Ln/2.4);for(let k=0;k<n;k++){const q=-Ln/2+Ln*(k+.5)/n;b.at(ax==='x'?q:p,0,ax==='x'?p:q,ax==='x'?0:Math.PI/2,()=>{b.at(0,0,0,0,()=>b.cyl(0,-.012,0,r+.012,r+.012,.024,12,{...mat.dark,b:.002,res:.5}),0,Math.PI/2);b.box(0,r+.15,0,.012,.3,.012,{...mat.dark,b:0,res:.5});});}});}
export function paper(b,n,w,d,y=0){for(let i=0;i<n;i++){const x=b.r.r(-w/2,w/2),z=b.r.r(-d/2,d/2),c=b.r.r(.95,1.75),q=b.r()*9,k=b.r.r(.004,.03);const S=b.r()<.25?1.4:1;b.at(x,y+.004,z,b.r()*6.28,()=>b.surf(3,4,.21*S,.297*S,(u,v)=>[(u-.5)*.21*S,Math.max(0,Math.sin(u*4+q)*Math.sin(v*4+q*2))*k+.001*i%.004,(v-.5)*.297*S],{l:L.CARD,t:[c*1.0,c*1.35,c*2.1],inv:1,us:1.5}));}}
export function debris(b,n,w,d,{kinds='pbw',s=1}={}){for(let i=0;i<n;i++){const x=b.r.r(-w/2,w/2),z=b.r.r(-d/2,d/2),k=b.r.pick(kinds.split(''));const a=b.r()*6.28;
    if(k==='p'){const q=b.r.r(.02,.09)*s;b.at(x,q*.12,z,a,()=>b.box(0,0,0,q*2,q*.35,q*1.5,{l:L.CEIL,b:q*.08,res:.7}),b.r.r(-.3,.3),b.r.r(-.3,.3));}
    else if(k==='b')b.at(x,.035,z,a,()=>b.box(0,0,0,b.r()<.5?.21:.12,.068,.1,{l:L.BRICK,t:[1.1,1.1,1.1],b:.007,res:.7,us:3}),b.r()<.3?b.r.r(-.6,.6):0,b.r.r(-.12,.12));
    else if(k==='r')b.at(x,.02*s,z,a,()=>b.rock(b.r.r(.02,.07)*s,{l:L.CONCRETE,res:.7,t:[1.1,1.1,1.1]}));
    else if(k==='w')b.at(x,.014,z,a,()=>b.box(0,0,0,b.r.r(.3,1.1)*s,.02,b.r.r(.04,.09),{l:L.WOOD,t:[.8,.78,.75],b:.003,rot:1,res:.7}),0,b.r.r(-.03,.03));}}
export function rubble(b,R,H,n=60,{brick=.5}={}){ // yığın
  const q=b.r()*9;b.surf(18,18,R*2,R*2,(u,v)=>{const x=(u-.5)*2,z=(v-.5)*2,r=Math.min(1,Math.hypot(x,z));return [x*R,H*Math.pow(1-r*r,1.5)*(1+.35*Math.sin(x*5+q)*Math.sin(z*6+q))-.01,z*R];},{l:L.DIRT,inv:1,t:[1.5,1.45,1.4]});
  for(let i=0;i<n;i++){const a=b.r()*6.28,r=Math.sqrt(b.r())*R*.98,x=Math.cos(a)*r,z=Math.sin(a)*r,k=r/R,y=H*Math.pow(1-k*k,1.5);b.at(x,y+.02,z,b.r()*6.28,()=>{if(b.r()<brick)b.box(0,0,0,.21*b.r.r(.5,1),.068,.1,{l:L.BRICK,t:[1.1,1.1,1.1],b:.007,res:.7,us:3});else b.rock(b.r.r(.05,.16),{l:L.CONCRETE,res:.7});},b.r.r(-.7,.7),b.r.r(-.7,.7));}
  b.solid(0,H*.25,0,R*1.0,H*.5,R*1.0,L.CONCRETE);}
export function cable(b,p0,p1,sag,r=.007){const P=[];for(let i=0;i<=6;i++){const t=i/6;P.push([p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t-sag*4*t*(1-t),p0[2]+(p1[2]-p0[2])*t]);}b.tube(P,r,{...mat.black,sg:5,spline:14,res:.6});}
export function hanging(b,Ln,{c=mat.black}={}){const q=b.r()*6;b.tube([[0,0,0],[.02,-Ln*.35,.03],[.08*Math.sin(q),-Ln*.7,.08*Math.cos(q)],[.03,-Ln,0]],.006,{...c,sg:5,spline:10,res:.6});}
export function curtain(b,w,h,{c=[.7,.72,.6],q=0}={}){const f=s=>(u,v)=>{const g=1-.25*v*v;return [(u-.5)*w*g+.03*Math.sin(v*4+q),h*(1-v),(.045+.035*v)*Math.sin(u*w*32+Math.sin(v*3+q)*1.4)+.03*Math.sin(v*5+u*3+q)+s*.003];};const m={l:L.FABRIC,t:c};b.surf(Math.round(w*34),8,w,h,f(1),{...m,inv:1});b.surf(Math.round(w*34),8,w,h,f(-1),{...m});}
export function sink(b){const C={l:L.TILE,t:[1.15,1.15,1.12],us:30};b.lathe([[.0,.70],[.10,.70],[.2,.76],[.235,.86],[.24,.875],[.225,.88],[.2,.85],[.12,.77],[.03,.755],[0,.755]],20,C);b.tube([[0,.7,0],[0,.5,0],[0,.45,-.2]],.022,mat.steel);b.tube([[0,.87,-.2],[0,1.02,-.2],[0,1.02,-.06],[0,.99,-.06]],.012,mat.steel);b.box(0,.8,-.24,.3,.1,.06,{...C,b:.01});b.solid(0,.7,0,.46,.4,.46,L.TILE);}
export function toilet(b){const C={l:L.TILE,t:[1.15,1.15,1.12],us:30};b.lathe([[0,0],[.12,0],[.115,.05],[.09,.16],[.14,.3],[.19,.38],[.195,.4],[.17,.41],[.14,.38],[.06,.25],[0,.24]],20,C);b.box(0,.58,-.27,.4,.36,.18,{...C,b:.02});b.box(0,.2,-.17,.16,.36,.14,{...C,b:.02});b.solid(0,.3,-.08,.4,.6,.5,L.TILE);}
export function cabinet(b,{w=.9,h=1.8,d=.42,c='#c8c8ba',glass=true}={}){const P=pm(c);b.box(0,h/2,-d/2+.01,w,h,.018,P);for(const s of [-1,1])b.box(s*(w/2-.01),h/2,0,.02,h,d,P);for(let i=0;i<5;i++)b.box(0,.05+i*(h-.07)/4,0,w-.04,.016,d-.02,P);b.box(0,.42,d/2,w-.02,.78,.018,{...P,b:.004});if(glass)for(const s of [-1,1]){b.pane2(s*w/4-w/4+.03,.86,s*w/4+w/4-.03,h-.04,d/2);}
  for(let i=0;i<14;i++){const l=2+b.r.i(0,1),x=b.r.r(-w/2+.08,w/2-.08),y=.058+l*(h-.07)/4,r=b.r.r(.018,.035),q=b.r.r(.07,.16);b.at(x,y,b.r.r(-.1,.08),0,()=>b.lathe([[0,0],[r,0],[r,q*.75],[r*.5,q*.85],[r*.5,q],[0,q]],8,{l:L.RUBBER,t:b.r.pick([[.25,.1,.03],[.9,.9,.85],[.1,.2,.12],[.5,.5,.55]]),res:.5}));}b.solid(0,h/2,0,w,h,d,L.METALP);}
export function tarpCar(b,{t=[1.6,1.6,1.6],flip=0}={}){ // brandalı araba
  b.model('brandaliaraba',{ry:flip?Math.PI:0,s:[1,1.02,1.02],t});
  b.solid(0,.45,0,1.75,.9,4.3,L.METALP);b.solid(0,1.1,flip?-.1:.1,1.3,.6,2.2,L.METALP);}
export function sofa(b,{big=0,t}={}){if(big){b.model('kanepe3',{s:.86,t});b.solid(0,.25,0,2.3,.5,.78,L.LEATHER);b.solid(0,.55,-.28,2.2,.7,.2,L.LEATHER);}else{b.model('kanepe2',{s:1.06,t:t||[1.6,1.6,1.6]});b.solid(0,.25,-.06,1.9,.5,.84,L.LEATHER);b.solid(0,.5,-.38,1.8,.5,.2,L.LEATHER);}}
export function tv(b,{on=false,c=[.4,.6,1]}={}){b.model('televizyon',{});if(on){b.box(-.082,.238,.2135,.335,.262,.003,{l:L.RUBBER,t:c,e:.12,f:1,b:0});b.lampV(-.082,.238,.24,.33,.26,c.map(x=>x*7.5));}b.solid(0,.22,0,.58,.44,.4,L.WOOD);}
export function table(b,{w=1.2,d=.7,h=.74,t}={}){b.model('bank',{s:[w/1.8,h/.553,d/.66],t:t||[1.25,1.2,1.1]});b.solid(0,h/2,0,w,h,d,L.WOOD);}
export function kitchen(b,w,{c='#b9ae92'}={}){const P={l:L.PAINT,t:T(c).map(x=>x*1.3),us:.5};const n=Math.round(w/.6);for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.6;if(i===n-1){b.model('ocak',{x,z:-.02,s:[1.14,1.04,.95],t:[.9,.88,.82]});b.box(x,1.75,-.12,.594,.64,.32,{...P,b:.004});b.box(x,1.75,.05,.575,.6,.018,{...P,b:.005});continue;}b.box(x,.44,0,.594,.84,.56,{...P,b:.004});const op=b.r()<.25;b.at(x-.29,.46,.29,op?-1.2:0,()=>{b.box(.29,0,.012,.57,.74,.018,{...P,b:.005});b.box(.52,.25,.03,.014,.12,.014,mat.steel);});b.box(x,1.75,-.12,.594,.64,.32,{...P,b:.004});b.box(x,1.75,.05,.575,.6,.018,{...P,b:.005});}
  b.box(-.3,.885,.01,w-.6,.04,.62,{l:L.CONCRETE,t:[1.1,1.05,1],b:.006});b.box(-.3,.9,.02,.55,.015,.42,{...mat.steel,b:.004});b.tube([[-.3,.9,-.2],[-.3,1.12,-.2],[-.3,1.15,-.05],[-.3,1.1,0]],.011,{...mat.steel,rb:.08});b.solid(0,.45,0,w,.92,.62,L.WOOD);b.solid(0,1.75,-.12,w,.64,.34,L.WOOD);}
export function fridge(b,{open=0}={}){const P=pm('#d2d2c8');b.box(0,.86,0,.62,1.7,.6,{...P,b:.02});b.box(0,1.45,.32,.61,.48,.05,{...P,b:.015});b.box(0,.6,.32,.61,1.14,.05,{...P,b:.015});b.tube([[.24,1.26,.34],[.24,1.26,.38],[.24,1.42,.38],[.24,1.42,.34]],.009,mat.steel);b.tube([[.24,.9,.34],[.24,.9,.38],[.24,1.12,.38],[.24,1.12,.34]],.009,mat.steel);b.solid(0,.86,0,.64,1.72,.68,L.METALP);}
export function bookcase(b,{w=1.1,t=[.72,.62,.55],kitap={b:.003}}={}){const sx=w/1.37,sz=.62;b.model('kitaplik',{s:[sx,.98,sz],t});
  for(const [y0,hh] of [[.115,.25],[.39,.23],[.67,.25],[.955,.27],[1.275,.34],[1.655,.34]]){let x=-w/2+.09;const e=w/2-.10;while(x<e){const t=b.r.r(.018,.05),q=Math.min(hh-.02,b.r.r(.17,.27));if(b.r()<.70){const k=b.r()<.12?.22:0;b.at(x+t/2,y0*.98+q/2,b.r.r(-.01,.04),0,()=>b.box(0,0,0,t*.94,q,.17,{l:L.CARD,t:b.r.pick([[.5,.15,.12],[.2,.3,.5],[.9,.95,1],[.15,.15,.18],[.25,.45,.3],[.9,.6,.3]]).map(z=>z*b.r.r(.6,1.2)),res:.5,...kitap}),0,k);x+=t+k*.24;}else x+=.09;}}
  b.solid(0,1,0,w,2,.36,L.WOOD);}
export function doubleBed(b){const W={l:L.WOOD,t:[.5,.36,.26],b:.01};b.box(0,.2,0,1.6,.22,2.05,W);b.box(0,.6,-1.02,1.7,1.0,.06,W);b.at(0,.3,.0,0,()=>pillow(b,1.56,.24,1.98,{l:L.FABRIC,t:[1.1,1.05,.95]},4,7));b.at(-.38,.5,-.72,.1,()=>pillow(b,.62,.14,.4,{l:L.FABRIC,t:[1.3,1.25,1.15]},2,4));b.at(.4,.5,-.68,-.25,()=>pillow(b,.62,.14,.4,{l:L.FABRIC,t:[1.3,1.25,1.15]},5,4));
  b.surf(30,26,1.9,1.5,(u,v)=>{const x=(u-.5)*1.9,z=.1+v*1.1;const e=Math.max(0,Math.abs(x)-.78)/.17;return [Math.sign(x)*Math.min(Math.abs(x),.80+.02*e),.565-e*e*.32+.03*Math.sin(x*7+z*5)*Math.sin(z*9)+.02*Math.sin(x*15+z*3),z+.05*Math.sin(x*4)];},{l:L.FABRIC,t:[.45,.2,.18],inv:1});b.solid(0,.28,0,1.65,.56,2.05,L.FABRIC);}
export function barricade(b,w,h,n=4){for(let i=0;i<n;i++)b.at(b.r.r(-.05,.05),h*(i+.5)/n+b.r.r(-.05,.05),b.r.r(0,.03),0,()=>b.box(0,0,0,w+b.r.r(.1,.4),.15,.025,{l:L.WOOD,t:[.85,.8,.74],b:.004,rot:1,c:1}),0,b.r.r(-.14,.14));}
export function fuseBox(b){b.model('sigorta',{z:.055,s:1.25});b.tube([[-.1,.30,.05],[-.1,1.3,.05]],.018,mat.grey);b.tube([[.08,.30,.05],[.08,1.3,.05]],.012,mat.grey);}
export function jersey(b,w=2){b.model('bariyer',{s:[w/1.55,1,.92]});b.solid(0,.4,0,w,.8,.5,L.CONCRETE);}
export function bags(b,n=3){for(let i=0;i<n;i++){const a=b.r()*6.28,q=i?.42:0;b.model('copposeti',{x:Math.cos(a)*q,z:Math.sin(a)*q,ry:b.r()*6.28,s:b.r.r(.9,1.2),t:[1.8,1.8,1.8]});}b.solid(0,.2,0,.7,.4,.7,L.FABRIC);}
export function suitcase(b,{flat=0}={}){if(flat)b.model('valiz',{y:.13,rx:-Math.PI/2,z:.25});else b.model('valiz',{});b.solid(0,flat?.12:.28,0,.66,flat?.24:.56,flat?.55:.22,L.LEATHER);}
export function chest(b,{k=1,s=1}={}){b.model(k===1?'sandik1':'sandik2',{s});b.solid(0,.19*s,0,k===1?.8*s:.5*s,.38*s,k===1?.38*s:1.1*s,L.WOOD);}
export function cabinetBox(b){b.model('pano',{});b.solid(0,.56,0,.5,1.12,.42,L.METALP);}
