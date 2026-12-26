import {Builder,hex} from './geo.js';
import {L} from './textures.js';
import * as P from './props.js';
import {otopark,daire} from './maps2.js';
import {metro} from './maps3.js';
const {mat,paint}=P;

const at=(b,x,y,z,ry,f)=>b.at(x,y,z,ry,f);

// ---------------------------------------------------------------- 1) SANATORYUM (gündüz)
function sanatoryum(){
  const b=new Builder(4711),r=b.r,H=3.3,W=44,D=26,TH=.38,th=.18;
  const PT={l:L.PAINT,t:[1.02,1.0,.93],f:2},PL={l:L.PAINT,t:[.98,.97,.92]},TL={l:L.TILE,t:[.98,1,.97]},OUT={l:L.CONCRETE,t:[1.2,1.15,1.05]},BR={l:L.BRICK};
  // zeminler
  b.quadY(-60,-60,104,-.2,-.35,true,{l:L.DIRT,res:.04,t:[1.1,1.25,.8]});b.quadY(-60,26.2,104,86,-.35,true,{l:L.DIRT,res:.04,t:[1.1,1.25,.8]});b.quadY(-60,-.2,-.2,26.2,-.35,true,{l:L.DIRT,res:.05,t:[1.1,1.25,.8]});b.quadY(44.2,-.2,104,26.2,-.35,true,{l:L.DIRT,res:.05,t:[1.1,1.25,.8]});
  const fl=(x0,z0,x1,z1,l,o={})=>{const n=Math.max(1,Math.round((x1-x0)/8));for(let i=0;i<n;i++)b.quadY(x0+(x1-x0)*i/n,z0,x0+(x1-x0)*(i+1)/n,z1,0,true,{l,...o});};
  const ce=(x0,z0,x1,z1,o={})=>{const n=Math.max(1,Math.round((x1-x0)/8));for(let i=0;i<n;i++)b.quadY(x0+(x1-x0)*i/n,z0,x0+(x1-x0)*(i+1)/n,z1,H,false,{l:L.CEIL,res:.7,...o});};
  fl(0,0,9,11,L.LINO);fl(9,0,17,11,L.LINO);fl(17,0,27,11,L.FLOOR,{t:[1.1,1.05,.98]});fl(27,0,35,11,L.PLANK);fl(35,0,44,11,L.TILE,{t:[.66,.72,.70]});
  fl(0,11,44,14.2,L.LINO,{t:[1.05,1.02,.95]});
  fl(0,14.2,8,26,L.PLANK);fl(8,14.2,14,26,L.FLOOR);fl(14,14.2,20,26,L.FLOOR);fl(20,14.2,28,26,L.TILE,{t:[.7,.72,.7]});fl(28,14.2,44,26,L.LINO,{t:[1.1,1.0,.86]});
  ce(0,0,17,11);ce(17,0,27,14.2);ce(27,0,44,11);ce(0,11,17,14.2);ce(27,11,44,14.2);ce(0,14.2,14,26);ce(20,14.2,44,26);
  // N3 tavanı çökmüş: kenarlarda parçalar, üstte açık gökyüzü
  ce(14,14.2,20,17.2);ce(14,17.2,15.1,23.4);ce(18.9,17.2,20,23.4);ce(14,23.4,20,26);
  for(const [x,z,w,d] of [[17,17.15,3.9,.14],[17,23.45,3.9,.14],[15.05,20.3,.14,6.2],[18.95,20.3,.14,6.2]])b.box(x,H+.14,z,w,.3,d,{l:L.CONCRETE,b:.01});
  for(let i=0;i<13;i++){const s=i%2;b.tube([[15.3+i*.29,H+.1,s?17.2:23.4],[15.3+i*.29+r.r(-.1,.1),H-r.r(.05,.5),(s?17.2:23.4)+(s?1:-1)*r.r(.3,.9)]],.008,{...paint('#6b3a22'),sg:5});}
  // çatı kütlesi (ışık sızmasın)
  const roof=(x0,z0,x1,z1)=>b.quadY(x0,z0,x1,z1,H+.42,true,{l:L.CONCRETE,res:.05});roof(-.4,-.4,14,26.4);roof(20,-.4,44.4,26.4);roof(14,-.4,20,17.1);roof(14,23.5,20,26.4);
  // dış duvarlar
  const win=(c,w=1.9,y0=.92,y1=2.75)=>({a:c-w/2,b:c+w/2,y0,y1});
  const S=[win(1.9),win(4.5),win(7.1),win(10.9),win(13),win(15.1),{a:20,b:24,y0:0,y1:2.7},win(18.4,1.3),win(25.6,1.3),win(29),win(31),win(33),win(37.2),win(39.6),win(42)];
  b.wall(0,-TH/2,W,-TH/2,TH,-.35,H+.5,S,{n:OUT,p:{...PT},j:PL});
  const N=[win(2.2),win(5.6),win(11,1.2,1.5,2.6),win(17,1.6),win(22,1,1.7,2.6),win(24,1,1.7,2.6),win(26,1,1.7,2.6),win(30.2),win(33.2),win(36.2),win(39.2),win(42)];
  b.wall(0,D+TH/2,W,D+TH/2,TH,-.35,H+.5,N,{n:{...PT},p:OUT,j:PL});
  b.wall(-TH/2,0,-TH/2,D,TH,-.35,H+.5,[win(12.6,1.8,.7,2.8),win(20,2)],{n:PT,p:OUT,j:PL});
  b.wall(W+TH/2,0,W+TH/2,D,TH,-.35,H+.5,[win(5.5,1.9),win(12.6,2.1,.35,2.9),win(18,2),win(22.5,2)],{n:OUT,p:PT,j:PL});
  // pencere çerçeveleri
  const put=(list,z,ry,fx)=>list.forEach((o,i)=>{if(o.y0<.1)return;const c=(o.a+o.b)/2;fx?at(b,z,o.y0,c,ry,()=>P.windowFrame(b,o.b-o.a,o.y1-o.y0,{broken:.55,nx:o.b-o.a>1.5?3:2})):at(b,c,o.y0,z,ry,()=>P.windowFrame(b,o.b-o.a,o.y1-o.y0,{broken:.55,nx:o.b-o.a>1.5?3:2}));});
  put(S,-TH*.55,0);put(N,D+TH*.55,Math.PI);
  put([win(12.6,1.8,.7,2.8),win(20,2)],-TH*.55,Math.PI/2,1);put([win(5.5,1.9),win(12.6,2.1,.35,2.9),win(18,2),win(22.5,2)],W+TH*.55,-Math.PI/2,1);
  // iç duvarlar
  const dr=(c,w=1.1,h=2.2)=>({a:c-w/2,b:c+w/2,y0:0,y1:h});
  const br=(c,w,h,y0=0)=>({a:c-w/2,b:c+w/2,y0,y1:h});
  b.wall(0,11,17,11,th,0,H,[dr(4.5,1.5),dr(13,1.5)],{n:PT,p:PT,j:PL});b.wall(27,11,44,11,th,0,H,[dr(4,1.5),dr(12.5,1.6)],{n:PT,p:PT,j:PL});
  b.wall(0,14.2,14,14.2,th,0,H,[dr(4),dr(11)],{n:PT,p:PT,j:PL});b.wall(20,14.2,44,14.2,th,0,H,[dr(4),dr(12,1.6),dr(20,1.6)],{n:PT,p:PT,j:PL});b.wall(14,14.2,20,14.2,th,0,H,[br(3,2.6,2.75)],{n:PT,p:PT,j:PL});
  b.wall(9,0,9,11,th,0,H,[br(5.4,1.35,2.05)],{n:PT,p:PT,j:BR});b.wall(17,0,17,11,th,0,H,[br(7.2,1.5,2.15)],{n:PT,p:PT,j:BR});b.wall(27,0,27,11,th,0,H,[dr(4,1.1)],{n:PT,p:PT,j:PL});b.wall(35,0,35,11,th,0,H,[dr(3,1.1)],{n:TL,p:PT,j:PL});
  b.wall(8,14.2,8,26,th,0,H,[dr(8)],{n:PT,p:PL,j:PL});b.wall(14,14.2,14,26,th,0,H,[br(4.2,1.5,2.1)],{n:{l:L.BRICK},p:PL,j:BR});b.wall(20,14.2,20,26,th,0,H,[],{n:TL,p:PL,j:PL});b.wall(28,14.2,28,26,th,0,H,[dr(9.8)],{n:PT,p:TL,j:PL});
  // N4 ve S5'in fayans kaplaması (ince panel, 2.1 m)
  const til=(x0,z0,x1,z1,ry,y1=2.1)=>{};
  // kapılar
  at(b,4.5,0,11,0,()=>P.door(b,1.5,2.2,{open:1.25,n:2,color:'#8a9a8c',win:true,side:-1}));at(b,13,0,11,0,()=>P.door(b,1.5,2.2,{open:1.9,n:2,color:'#8a9a8c',win:true,side:1}));
  at(b,31,0,11,0,()=>P.door(b,1.5,2.2,{open:.9,n:2,color:'#93876a',win:true,side:-1}));at(b,39.5,0,11,0,()=>P.door(b,1.6,2.2,{open:1.6,n:2,color:'#a9b0a4',win:true,side:-1}));
  at(b,4,0,14.2,0,()=>P.door(b,1.1,2.2,{open:1.7,color:'#7c5b3b'}));at(b,11,0,14.2,0,()=>P.door(b,1.1,2.2,{open:.75,color:'#59636b',metal:true}));at(b,24,0,14.2,0,()=>P.door(b,1.1,2.2,{open:1.35,color:'#9fa79b'}));
  at(b,32,0,14.2,0,()=>P.door(b,1.6,2.2,{open:1.7,n:2,color:'#8b9a80',win:true}));at(b,40,0,14.2,0,()=>P.door(b,1.6,2.2,{open:null,color:'#8b9a80'}));
  at(b,27,0,4,-Math.PI/2,()=>P.door(b,1.1,2.2,{open:1.5,color:'#7c5b3b'}));at(b,35,0,3,-Math.PI/2,()=>P.door(b,1.1,2.2,{open:null}));at(b,8,0,22.2,-Math.PI/2,()=>P.door(b,1.1,2.2,{open:1.1,color:'#7c5b3b'}));at(b,28,0,24,-Math.PI/2,()=>P.door(b,1.1,2.2,{open:1.6,color:'#9fa79b'}));
  // kırık geçitlerin tuğla dişleri
  for(const [x,z,w,h] of [[9,5.4,1.35,2.05],[17,7.2,1.5,2.15],[14,18.4,1.5,2.1]])for(let i=0;i<34;i++){const s=r()<.5?-1:1,top=r()<.32;b.at(x+r.r(-.02,.02),top?h-r.r(-.02,.05):r()*h,top?z+r.r(-w/2,w/2):z+s*(w/2+r.r(-.09,.03)),Math.PI/2+r.r(-.08,.08),()=>b.box(0,0,0,.2,.066,.15,{l:L.BRICK,t:[1.15,1.1,1.05],b:.008,us:3,res:.7}),0,r.r(-.08,.08));}
  // lobi kolonları ve kiriş
  for(const x of [20,24])for(const z of [6.2,11])b.box(x,H/2,z,.42,H,.42,{l:L.PAINT,t:[1.02,1,.93],f:2,b:.02,c:1,skip:'py ny'});
  for(const z of [6.2,11])b.box(22,H-.16,z,10,.34,.32,{...PL,b:.012,skip:'py'});for(let i=0;i<6;i++){const x=[4.5,9,13,31,35,39.5][i];b.box(x,H-.09,12.6,.24,.2,3.0,{...PL,b:.012,skip:'py'});}
  // süpürgelikler (koridor)
  for(const [x0,x1] of [[0,3.7],[5.3,12.2],[13.8,17],[27,30.2],[31.8,38.6],[40.4,44]])b.box((x0+x1)/2,.055,11.105,x1-x0,.11,.024,{l:L.WOOD,t:[.35,.28,.22],b:.004,rot:1});
  for(const [x0,x1] of [[0,3.4],[4.6,10.4],[11.6,14],[20,23.4],[24.6,31.1],[32.9,39.1],[40.9,44]])b.box((x0+x1)/2,.055,14.095,x1-x0,.11,.024,{l:L.WOOD,t:[.35,.28,.22],b:.004,rot:1});
  // lobi girişi: çift kapı kasası + kırık camlar
  at(b,22,0,-TH*.5,0,()=>{const F=paint('#7d8a86');for(const x of [-2,-1,0,1,2])b.box(x,1.35,0,.07,2.7,.09,{...F,c:Math.abs(x)===2?1:0});b.box(0,2.66,0,4,.08,.09,F);b.box(0,2.15,0,4,.06,.08,F);for(const x of [-1.5,1.5]){b.box(x,.12,0,.93,.24,.05,{...F,c:1});b.box(x,1.0,0,.93,.05,.05,F);b.pane(x-.46,.26,x+.46,.97,r());b.pane(x-.46,1.03,x+.46,2.1,r());b.solid(x,1,0,1,2,.1,L.METALP);}for(const x of [-1.5,-.5,.5,1.5])b.pane(x-.46,2.2,x+.46,2.6,r()<.5?0:r());});
  // --- koridor donanımı
  at(b,8.5,H-.28,13.62,0,()=>P.pipes(b,17,[.045,.03,.03]));at(b,35.5,H-.28,13.62,0,()=>P.pipes(b,17,[.045,.03,.03]));at(b,22,H-.62,13.62,0,()=>P.pipes(b,10,[.045,.03,.03]));
  for(const [x,h,on] of [[2.5,0],[7,0],[15.4,0],[29.2,0],[37,0],[41.8,0]])at(b,x,H,12.4,h===0?0:.1,()=>P.lampBox(b,1.2,{on:false,hang:.02}));
  at(b,10.9,H-.42,12.4,0,()=>b.at(0,0,0,0,()=>P.lampBox(b,1.2,{on:false}),0,.42));P.cable(b,[10.3,H,12.4],[10.4,H-.2,12.4],.0);P.cable(b,[2,H-.05,11.5],[14,H-.05,11.4],.22);P.cable(b,[28,H-.05,11.4],[43,H-.05,11.6],.3);
  for(const [x,z,l] of [[6.1,12.8,.9],[15.9,12.1,1.3],[33.3,12.9,.8],[26,8,1.1],[19,3,.7],[37,6,1.2],[30,20,1]])at(b,x,H,z,0,()=>P.hanging(b,l));
  at(b,1.6,0,13.5,.3,()=>P.gurney(b));at(b,16.2,0,11.75,1.4,()=>P.wheelchair(b));at(b,29.0,0,13.5,-.1,()=>P.locker(b,3,{open:.5}));at(b,36.4,0,11.55,.0,()=>P.radiator(b,1.2));at(b,8.2,0,13.95,0,()=>P.radiator(b,1.4));at(b,34.4,0,12.9,2.1,()=>P.chair(b));at(b,42.6,0,13.4,.7,()=>P.crate(b,.7));
  at(b,8.8,0,12.6,0,()=>{P.paper(b,46,17,2.9);P.debris(b,60,17,2.9,{kinds:'pprw'});});at(b,35.5,0,12.6,0,()=>{P.paper(b,40,16.5,2.9);P.debris(b,60,16.5,2.9,{kinds:'pprw'});});
  // --- S1 koğuş
  for(let i=0;i<3;i++)at(b,1.55+i*2.75,0,2.1,Math.PI/2+r.r(-.1,.1),()=>P.bed(b,{mattress:i!==1}));at(b,1.5,0,8.6,Math.PI/2+.08,()=>P.bed(b,{}));at(b,7.3,0,8.8,.5,()=>P.bed(b,{mattress:true}));
  for(const x of [1.9,4.5,7.1])at(b,x,0,.13,0,()=>P.radiator(b,1.35));at(b,3.1,0,1.0,0,()=>P.ivStand(b));at(b,5.8,0,4.9,.8,()=>P.ivStand(b));at(b,3.3,0,9.9,2.4,()=>P.chair(b));at(b,.45,0,5.4,Math.PI/2,()=>P.cabinet(b));
  at(b,4.5,0,5.5,0,()=>{P.paper(b,22,8,10);P.debris(b,56,8.4,10.4,{kinds:'pppr'});});at(b,9.5,0,5.6,0,()=>P.debris(b,34,1.7,1.7,{kinds:'bbr'}));at(b,2.9,.95,.18,0,()=>P.curtain(b,.55,1.95,{q:2}));at(b,8.35,.95,.18,0,()=>P.curtain(b,.5,1.95,{q:4}));
  // --- S2 koğuş (barikatlı)
  at(b,10.4,0,2.4,.25,()=>P.bed(b,{mattress:false}));at(b,15.2,0,2.2,Math.PI/2,()=>P.bed(b));b.at(12.6,.46,8.2,.1,()=>{b.model('karyola',{ry:Math.PI/2});b.solid(0,.35,0,2,.7,.88,L.METALP);},Math.PI/2);at(b,16.1,0,9.6,Math.PI,()=>P.locker(b,3,{c:'#7d8a86',open:.6}));at(b,10,0,9.9,.1,()=>P.crate(b,.85));at(b,10.1,.87,9.85,.35,()=>P.crate(b,.55));
  at(b,13,.95,-.02,0,()=>P.barricade(b,2.0,1.7,4));at(b,15.1,.95,-.02,0,()=>P.barricade(b,2.0,1.7,3));for(const x of [10.9,13,15.1])at(b,x,0,.13,0,()=>P.radiator(b,1.35));at(b,13,0,5.5,0,()=>{P.paper(b,26,7.4,10);P.debris(b,60,7.6,10.4,{kinds:'pprw'});});at(b,17.4,0,7.2,0,()=>P.debris(b,34,1.7,1.9,{kinds:'bbr'}));
  // --- S3 lobi
  at(b,24.9,0,8.6,-Math.PI/2,()=>{b.box(0,.55,0,3,1.1,.12,{l:L.WOOD,t:[.62,.5,.4],b:.006,c:1});b.box(0,1.12,-.18,3.1,.05,.6,{l:L.WOOD,t:[.45,.34,.26],b:.008,rot:1,c:1});b.box(0,.74,-.35,2.9,.04,.6,{l:L.WOOD,t:[.6,.48,.38],b:.004,rot:1});for(const x of [-1.4,0,1.4])b.box(x,.36,-.35,.04,.72,.6,{l:L.WOOD,t:[.6,.48,.38],b:.004});b.solid(0,.4,-.3,3,.8,.7,L.WOOD);});
  for(const [x,z,a] of [[18,2.6,Math.PI/2],[18,3.2,Math.PI/2],[18,3.8,Math.PI/2],[19.6,5.1,.4],[25.6,3.2,-1.8],[21.2,8.6,2.6]])at(b,x,0,z,a,()=>P.chair(b,{c:'#4d6b66'}));at(b,22.4,0,3.6,-.9,()=>P.wheelchair(b));at(b,18.2,0,9.4,0,()=>P.barrel(b,'#8c3b1f'));at(b,26.2,0,1.0,0,()=>P.crate(b,.75));at(b,18.0,0,1.5,1.2,()=>P.suitcase(b));at(b,17.75,0,10.3,.4,()=>P.bags(b,3));
  at(b,22,0,7,0,()=>{P.paper(b,58,9,13);P.debris(b,90,9.4,13.6,{kinds:'pprrw'});});at(b,22,0,.7,0,()=>P.debris(b,30,3.6,1.0,{kinds:'rrp',s:.7}));at(b,26.7,1.1,7.2,-Math.PI/2,()=>P.fuseBox(b));
  // --- S4 gündüz odası
  at(b,27.7,0,8.9,Math.PI/2,()=>P.sofa(b));at(b,30.6,0,6.4,.3,()=>P.table(b,{w:1.3,d:.8}));for(const [x,z,a] of [[31.7,6.9,Math.PI],[30.1,5.4,-1.2],[33.8,2,.5]])at(b,x,0,z,a,()=>P.chair(b,{c:'#6b3a22'}));at(b,34.55,0,8,-Math.PI/2,()=>P.bookcase(b,{w:1.4}));at(b,34.55,0,6.2,-Math.PI/2,()=>P.bookcase(b,{w:1.4}));for(const x of [29,31,33])at(b,x,0,.13,0,()=>P.radiator(b,1.35));at(b,30.05,.95,.18,0,()=>P.curtain(b,.6,1.95,{c:[.75,.45,.3],q:1}));at(b,32,.95,.18,0,()=>P.curtain(b,.55,1.95,{c:[.75,.45,.3],q:6}));at(b,31,0,5.5,0,()=>{P.paper(b,50,7.4,10);P.debris(b,44,7.6,10,{kinds:'ppr'});});
  // --- S5 ameliyathane
  at(b,39.6,0,5.4,.2,()=>P.gurney(b));at(b,39.6,H,5.4,0,()=>{b.tube([[0,0,0],[0,-.55,0],[.25,-.75,0],[.25,-.95,0]],.03,mat.steel);b.at(.25,-1.1,0,0,()=>{b.lathe([[0,.16],[.1,.16],[.42,.06],[.45,0],[.43,-.01],[.4,.02],[0,.06]],24,paint('#cfd6cf'));for(let i=0;i<6;i++){const a=i*Math.PI/3;b.cyl(Math.cos(a)*.27,-.012,Math.sin(a)*.27,.075,.075,.03,12,{l:L.RUBBER,t:[.9,.95,1]});}},.25,.1);});
  at(b,43.6,0,8.4,-Math.PI/2,()=>P.cabinet(b,{c:'#c9d2cc'}));at(b,43.6,0,9.6,-Math.PI/2,()=>P.cabinet(b,{c:'#c9d2cc'}));at(b,36,0,8.9,Math.PI/2,()=>P.sink(b));at(b,43.7,0,10.4,-Math.PI/2,()=>P.extinguisher(b));at(b,35.4,0,8.2,Math.PI/2,()=>P.sink(b));at(b,35.4,0,9.2,Math.PI/2,()=>P.sink(b));at(b,38.4,0,4.2,0,()=>P.ivStand(b));at(b,41.4,0,3.6,1,()=>P.ivStand(b));at(b,42.4,0,2,.4,()=>P.crate(b,.7));for(const x of [37.2,42])at(b,x,0,.13,0,()=>P.radiator(b,1.35));at(b,39.5,0,5.5,0,()=>{P.paper(b,16,8,10);P.debris(b,50,8.4,10,{kinds:'ppr'});});at(b,36.2,0,6.2,1.5,()=>P.cabinet(b,{w:.9,h:.9,c:'#b8c2bb',glass:false}));
  // --- N1 ofis
  at(b,3.2,0,22.6,.12,()=>P.desk(b,{w:1.6}));at(b,3.2,0,23.6,Math.PI+.5,()=>P.chair(b));at(b,.35,0,17,Math.PI/2,()=>P.bookcase(b,{w:1.3}));at(b,.35,0,18.4,Math.PI/2,()=>P.bookcase(b,{w:1.3}));at(b,6.9,0,25.6,Math.PI,()=>P.locker(b,4,{c:'#6b6f60',open:.4}));at(b,6.6,0,17.2,1.2,()=>P.desk(b,{w:1.3}));at(b,2.2,0,25.85,Math.PI,()=>P.radiator(b,1.3));at(b,5.6,0,25.85,Math.PI,()=>P.radiator(b,1.0));at(b,4,0,20,0,()=>{P.paper(b,80,7.4,11);P.debris(b,40,7.4,11,{kinds:'ppr'});});
  // --- N2 depo
  for(const [x,z,a] of [[8.4,17.2,Math.PI/2],[8.4,19.3,Math.PI/2],[11.4,20,Math.PI/2],[11.4,17.8,Math.PI/2],[10.4,25.6,Math.PI]])at(b,x,0,z,a,()=>P.shelf(b));for(const [x,z] of [[13.3,24.9],[12.5,25.3],[13.2,15.2]])at(b,x,0,z,0,()=>P.barrel(b,r.pick(['#3d5c78','#8c3b1f','#77722c'])));at(b,9.3,0,23.6,.2,()=>P.crate(b,.9));at(b,13.4,0,17.0,-Math.PI/2,()=>P.chest(b));at(b,8.9,0,24.6,.6,()=>P.chest(b,{k:2}));at(b,13.2,0,22,0,()=>P.pallet(b));at(b,11,0,20,0,()=>{P.paper(b,20,5.6,11);P.debris(b,50,5.6,11,{kinds:'pprb'});});at(b,13.7,0,18.4,0,()=>P.debris(b,30,1.8,1.7,{kinds:'bbr'}));
  // --- N3 çöküntü
  at(b,17,0,20.6,0,()=>P.rubble(b,2.3,1.15,120));for(let i=0;i<5;i++)b.at(r.r(15.6,18.4),r.r(.7,1.2),r.r(18.8,22.4),r()*6,()=>b.box(0,0,0,r.r(.8,1.7),.16,r.r(.6,1.1),{l:L.CONCRETE,b:.02}),r.r(-.7,.7),r.r(-.7,.7));for(let i=0;i<4;i++)b.at(r.r(15.6,18.4),r.r(.9,1.4),r.r(19,22),r()*6,()=>b.box(0,0,0,2.4,.09,.14,{l:L.WOOD,t:[.7,.65,.6],rot:1}),r.r(-.5,.5),r.r(-.6,.6));at(b,17,0,20,0,()=>P.debris(b,150,5.6,11,{kinds:'bbrrpw',s:1.2}));at(b,14.5,0,25,.4,()=>P.barrel(b,'#77722c'));
  // --- N4 banyo
  for(let i=0;i<4;i++)at(b,20.35,0,16.2+i*1.0,Math.PI/2,()=>P.sink(b));for(let i=0;i<4;i++){const z=19.6+i*1.45;at(b,27.55,0,z,-Math.PI/2,()=>P.toilet(b));if(i<4)b.box(26.9,1.1,z-.72,1.9,1.9,.04,{...paint('#8fa39a'),b:.006,c:1});if(i!==1)b.at(25.95,.2,z-.68,Math.PI/2-(i===2?2.2:.35),()=>b.box(-.32,.9,0,.62,1.75,.03,{...paint('#8fa39a'),b:.006}));}b.box(26.9,1.1,25.35,1.9,1.9,.04,{...paint('#8fa39a'),b:.006,c:1});
  at(b,21.5,0,23.9,0,()=>{b.surf(26,14,4,1.4,(u,v)=>{const a=u*Math.PI*2,k=v<.5?v*2:(1-v)*2,s=v<.5?1:.9;const e=(x)=>Math.sign(x)*Math.pow(Math.abs(x),.55);return [e(Math.cos(a))*.82*s*(.8+.2*k),.12+k*.48,-e(Math.sin(a))*.38*s*(.8+.2*k)];},{l:L.TILE,us:30,t:[1.1,1.1,1.05]});b.solid(0,.3,0,1.6,.6,.76,L.TILE);});at(b,24,0,20,0,()=>P.debris(b,60,7,11,{kinds:'ppr'}));at(b,22.6,H-.2,15.2,Math.PI/2,()=>P.pipes(b,1.6,[.05,.03]));at(b,20.4,H-.3,20,0,()=>P.pipes(b,11,[.05,.03],'z'));
  // --- N5 yemekhane
  for(const [x,z,a] of [[31,18,0],[31,21.6,.05],[35,18.1,-.04],[35.4,21.8,.5],[39,18,.02],[39.2,21.4,0]]){at(b,x,0,z,a,()=>{P.table(b,{w:1.9,d:.8,c:'#7a6a4a'});});for(let i=0;i<3;i++){if(r()<.8)at(b,x-.6+i*.6+r.r(-.1,.1),0,z+.75+r.r(0,.25),Math.PI/2+r.r(-.5,.5),()=>P.chair(b,{c:'#59624a'}));if(r()<.7)at(b,x-.6+i*.6+r.r(-.1,.1),0,z-.75-r.r(0,.25),-Math.PI/2+r.r(-.5,.5),()=>P.chair(b,{c:'#59624a'}));}}
  b.at(33.2,.26,24.2,.9,()=>P.chair(b,{k:0}),0,1.57);at(b,41.6,0,15.2,0,()=>P.kitchen(b,3.6));at(b,29.0,0,14.95,0,()=>P.fridge(b));at(b,30.4,0,25.85,Math.PI,()=>P.radiator(b,1.35));for(const x of [33.2,36.2,39.2,42])at(b,x,0,25.85,Math.PI,()=>P.radiator(b,1.35));for(const x of [34.8,37.7])at(b,x,.95,25.8,Math.PI,()=>P.curtain(b,.5,1.95,{c:[.6,.66,.5],q:x}));at(b,36,0,20,0,()=>{P.paper(b,60,15,11);P.debris(b,100,15,11,{kinds:'pprw'});});
  for(const x of [31,36,41])at(b,x,H,20,0,()=>P.lampBox(b,1.5,{on:false,hang:.5,ax:'z'}));at(b,36,H-.35,15,0,()=>P.duct(b,15.6,.5,.4));
  for(const [x,z] of [[4.5,5.5],[13,5.5],[22,3.2],[31,5.5],[4,20]])at(b,x,H,z,0,()=>P.lampBox(b,1.2,{on:false,hang:.35}));
  // duvar yazıları
  const D2=b;D2.at(8.2,1.55,11.092,0,()=>b.decal(0,0,.004,2.6,1.3,'g0'));D2.at(34.6,1.5,11.092,0,()=>b.decal(-1.6,0,.004,1.6,.8,'g3'));b.at(17.5,1.7,14.105,Math.PI,()=>b.decal(3.1,0,.004,1.5,1.5,'g2'));b.at(26.905,1.6,8.9,-Math.PI/2,()=>b.decal(-1.4,.2,.004,1.7,.85,'g1'));b.at(5.8,2.0,11.092,0,()=>b.decal(0,0,.004,.75,.38,'s0'));b.at(21.6,2.3,14.105,Math.PI,()=>b.decal(0,0,.004,.75,.38,'s1'));b.at(9.09,1.6,2.6,Math.PI/2,()=>b.decal(0,0,.004,1.7,1.7,'g2'));b.at(43.99,1.7,16,-Math.PI/2,()=>b.decal(0,0,.004,1.9,.95,'g4'));
  for(let i=0;i<26;i++)b.decal(r.r(1,43),.006,r.r(11.6,13.8),r.r(.5,1.6),r.r(.5,1.6),'st',{up:1,a:r()*6});
  const boxes=[{min:[0,0,0],max:[9,H,11]},{min:[9,0,0],max:[17,H,11]},{min:[17,0,0],max:[27,H,14.2],pos:[22,1.6,8]},{min:[27,0,0],max:[35,H,11]},{min:[35,0,0],max:[44,H,11],pos:[38,1.7,7.5]},{min:[0,0,11],max:[17,H,14.2]},{min:[27,0,11],max:[44,H,14.2]},{min:[0,0,14.2],max:[8,H,26]},{min:[8,0,14.2],max:[14,H,26],pos:[12.8,1.6,20.5]},{min:[14,0,14.2],max:[20,H,26],pos:[17,2.2,17]},{min:[20,0,14.2],max:[28,H,26]},{min:[28,0,14.2],max:[44,H,26]}];
  return {id:'sanatoryum',b,boxes,H,size:2048,dens:24,bounds:[[-1,-.4,-1],[45,4,27]],
    sun:{dir:[-.42,.50,-.80],col:[15.5,12.6,8.8]},sky:{z:[1.3,2.0,3.3],h:[4.6,4.8,4.7],g:[.55,.53,.44],cloud:.8,trees:1},wain:[.19,.30,.265,1.42],dirt:1.15,wet:.30,
    fog:{a:[.012,.013,.013],d:.05,g:.55,sun:.10,fl:.25},exposure:[.20,-3.2,4.4,3.4],wb:[1.0,1.0,1.0],
    probes:{o:[.6,.45,.6],s:[1.2,1.1,1.2],n:[37,3,22]},start:{p:[22,0,1.4],yaw:Math.PI},cams:[[28.6,2.3,25.2,-.95,-.22],[1.0,1.5,12.6,-Math.PI/2,-.04],[18.0,2.55,11.0,-1.95,-.28],[16.4,1.7,15.2,2.5,.02]],ambient:'gunduz',
    spots:[[2,4.5],[6.5,6.5],[11,6.5],[15.8,4.5],[14,9.8],[19,8.8],[24,9.8],[29,3],[33,9.5],[32.6,4],[37,3],[42,6.5],[40.5,9.8],[3,12.8],[12,12.4],[33,13],[41,12],[2,16],[5,24.5],[9.8,21.8],[12.6,16.5],[15.4,16],[17,24.8],[23,17],[23.5,22.5],[30,16.2],[33,20],[37,24],[42,20],[41.8,24.5],[37,16.3]]};
}

export const MAPS={sanatoryum,otopark,daire,metro};
export const INFO={sanatoryum:{ad:'Sanatoryum',alt:'Terk edilmiş hastane, öğleden sonra',saat:'15:42'},otopark:{ad:'Otopark −2',alt:'Yeraltı katı, sodyum ışığı, ıslak beton',saat:'23:17'},daire:{ad:'Blok 9',alt:'Elektriği kesik daire, gece baskını',saat:'03:08'},metro:{ad:'Söğütdere',alt:'Kapalı metro istasyonu, son trenden sonra',saat:'00:47'}};
export function makeMap(id){const m=MAPS[id]();m.built=m.b.finish(m.size,m.dens,m.boxes);m.glass=m.b.glass;m.lamps=m.b.lamps;m.decals=m.b.decals;m.kapilar=m.b.kapilar;for(const k of m.kapilar)for(const l of k.kanat){l.geo=l.b.finish(256,8).geo;l.b=null;}return m;}
