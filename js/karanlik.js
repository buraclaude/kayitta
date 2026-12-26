// Şalter, karanlık, gece görüşü ve düşman fenerleri
import * as THREE from 'three';
import {esyaAg} from './nesne.js';
import {mat,paint} from './props.js';
import {L} from './textures.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=(a,b)=>a+(b-a)*Math.random(),cl=(x,a,b)=>Math.max(a,Math.min(b,x));
const N=12;
export class Karanlik{
  constructor(game){this.g=game;this.G=game.G;this.kesik=false;this.ir=.27;this.sl=[{e:null,k:0},{e:null,k:0}];this.sal=null;this.gecis=null;
    const g=new THREE.BufferGeometry();this.pp=new THREE.BufferAttribute(new Float32Array(N*4),4);g.setAttribute('position',this.pp);g.setDrawRange(0,0);
    this.pt=new THREE.Points(g,new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{h:{value:800},k:{value:1}},
      vertexShader:'in vec4 position;uniform mat4 viewMatrix,projectionMatrix;uniform float h;out float vK;void main(){vec4 p=viewMatrix*vec4(position.xyz,1.);p.z+=.05;gl_Position=projectionMatrix*p;vK=position.w;gl_PointSize=clamp(h*(.018+.075*min(1.,vK))/max(.35,-p.z)+3.,3.,90.);}',
      fragmentShader:'precision highp float;in float vK;uniform float k;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float c=exp(-r*26.)*3.+exp(-r*5.)*.20*(1.-r);float s=exp(-abs(q.y)*34.)*exp(-abs(q.x)*3.2)*.35*(1.-r);o=vec4(vec3(1.,.97,.90)*(c+s*min(1.,vK))*vK*k,0.);}'}));
    this.pt.frustumCulled=false;this.G.sFx.add(this.pt);}
  // harita değişince: şalter kutusu ve kolu
  kur(lv){this.kesik=false;this.gecis=null;this.sal=null;if(!lv.salter)return;const s=lv.salter,G=this.G,cy=Math.cos(s.ry),sy=Math.sin(s.ry);
    const govde=esyaAg(G,b=>{b.box(0,0,.035,.19,.34,.07,{...paint('#6d7678'),b:.008});b.box(0,.06,.074,.09,.16,.012,{...mat.black,b:.004});b.box(0,-.125,.072,.13,.045,.004,{l:L.RUBBER,t:[1.0,.78,.10],b:0});for(const x of [-.075,.075])for(const y of [-.15,.15])b.cyl(x,y,.07,.007,.007,.004,8,{...mat.steel,b:.001});b.tube([[-.05,.17,.035],[-.05,.95,.035]],.011,mat.grey);b.tube([[.05,.17,.035],[.05,.95,.035]],.011,mat.grey);});
    const kol=esyaAg(G,b=>{b.box(0,.055,.02,.018,.12,.014,{...mat.steel,b:.003});b.box(0,.118,.032,.05,.030,.030,{l:L.RUBBER,t:[1.15,.06,.03],b:.009});});
    const p=V(...s.p);for(const m of [govde,kol]){m.position.copy(p);m.rotation.set(0,s.ry,0);}kol.position.add(V(.08*sy,.06,.08*cy));kol.rotation.order='YXZ';
    this.kol=kol;this.kA=this.kT=-.35;this.sP=p.clone().add(V(sy*.8,0,cy*.8));this.sP.y=0;
    this.sal=this.g.nesne.ekle({p:p.clone().add(V(.09*sy,.05,.09*cy)),ad:'Şalteri indir',sure:.55,uz:1.35,ag:[govde,kol],kal:true,isikP:p.clone().add(V(.5*sy,0,.5*cy)),basla:()=>this.g.audio.play('cloth',{g:.8,rv:.1}),bitir:()=>this.elektrik(this.kesik,true)});this.kolKoy();}
  // eşyalar ve kapılar ışığını yeniden okur
  yenile(){const g=this.g;g.nesne.hepsi();if(g.W&&g.W.K)for(const l of g.W.K.K)l.yeni=true;}
  kolKoy(){if(this.kol)this.kol.rotation.x=this.kA;}
  // görev başı: ışıklar açık, gözlük çıkarılmış
  basla(){if(this.kesik){this.kesik=false;this.G.elektrik(true);this.yenile();}this.gecis=null;this.G.isikK(1);this.kT=this.kA=-.35;this.kolKoy();if(this.sal)this.sal.ad='Şalteri indir';this.g.kip=0;this.flE=false;for(const s of this.sl){s.e=null;s.k=0;}this.gidT=0;this.gorT=0;this.g.audio.elektrik(true);this.g.ui.gece(false);}
  elektrik(ac,ben){const g=this.g,sq=g.squad;if(this.gecis||ac===!this.kesik)return;if(!ac&&!this.G.gece){g.audio.play('salter',{p:this.sal.p,g:1,rv:.4});return;} // karanlık hali henüz inmedi
    this.kT=ac?-.35:2.1;g.audio.play('salter',{p:this.sal.p,g:1.5,rv:.7,ref:3});if(!ac)g.audio.play('sonus',{g:.55,rv:.6});g.audio.elektrik(ac);this.gecis={t:0,ac};this.sal.ad=ac?'Şalteri indir':'Şalteri kaldır';
    g.log(ac?(ben?'Işıklar geri açıldı':'Biri ışıkları geri açtı'):'Şalter indirildi, ışıklar gitti');
    if(!ac){this.kesik=true;for(const e of sq.list)if(!e.dead&&!e.rehin&&!e.teslim){e.fnD=R(.7,2.8);e.fnR=Math.random();}const L=sq.list.filter(e=>!e.dead&&!e.rehin&&!e.teslim),u=e=>e.pos.distanceTo(this.sP);L.sort((a,b)=>u(a)-u(b));L.forEach((e,i)=>{if(e.state==='savas'){e.state='ara';e.see=false;e.det=0;e.path=null;e.chk=0;e.wait=R(1.2,2.6);e.post=false;}else e.hear(this.sP,R(1,3),true);e.sigorta=false;});this.gorT=R(15,24);if(ben)g.ui.isikGitti();}
    else{this.kesik=false;if(!ben)g.ui.radio('Merkez',DIL.t('Işıklar geri geldi. Şalterin başında biri var.'),1);}}
  gozluk(v=!this.g.kip){const g=this.g,pl=g.pl;if(!g.on||pl.dead||g.km)return;v=!!v;if(v===!!g.kip)return;g.kip=v?1:0;if(v){this.flE=pl.fl;pl.fl=false;}else if(this.flE){pl.fl=true;}this.G.state.glitch=Math.max(this.G.state.glitch,.35);g.audio.play('click',{g:.8,r:.8,rv:.1});if(v)g.audio.play('gozluk',{g:.30,rv:0,d:.05});pl.sw=Math.max(pl.sw,.25);g.ui.gece(v);}
  fenerli(e){if(e.dead)return e.fener;if(e.rehin||e.teslim>.18)return false;if(this.kesik)return !(e.fnD>0)&&e.fnR<.88;if(!this.g.lv.karanlik)return false;e.fnR??=Math.random();return e.state==='devriye'?e.fnR<.34:e.fnR<.72;}
  up(dt){const g=this.g,G=this.G,U=G.U,W=g.W,cam=G.cam.position;
    if(this.kol&&Math.abs(this.kA-this.kT)>.001){this.kA+=cl(this.kT-this.kA,-dt*14,dt*14);this.kolKoy();}
    // ışıkların sönüşü ve yanışı
    const q=this.gecis;if(q){q.t+=dt;if(!q.ac){if(q.t<.42)G.isikK(q.t<.10?.55:q.t<.17?1:q.t<.27?.25:q.t<.33?.6:.06);else{G.isikK(1);G.elektrik(false);this.yenile();this.gecis=null;}}
      else{if(!q.d){q.d=true;G.elektrik(true);this.yenile();}if(q.t<1.05)G.isikK(q.t<.22?.04:q.t<.30?.6:q.t<.46?.08:q.t<.54?.75:q.t<.80?.35:.9);else{G.isikK(1);this.gecis=null;}}}
    // bir süre sonra en yakın iki kişi şaltere bakmaya gider
    if(this.kesik&&!this.gecis&&!g.over&&this.gorT>0&&(this.gorT-=dt)<=0){const L=g.squad.list.filter(e=>!e.dead&&!e.rehin&&!e.teslim&&!e.hedef&&!e.cek&&e.state!=='savas');L.sort((a,b)=>(a.pusu||a.nobet?40:0)+a.pos.distanceTo(this.sP)-(b.pusu||b.nobet?40:0)-b.pos.distanceTo(this.sP));for(const e of L.slice(0,2)){e.pusu=null;e.hear(this.sP,R(.5,2));e.sigorta=true;}if(!L.length)this.gorT=5;}
    // şaltere gelen onu geri kaldırır
    if(this.kesik&&!this.gecis&&!g.over){let v=false;for(const e of g.squad.list)if(e.sigorta&&!e.dead&&!e.teslim&&e.state==='ara'&&e.pos.distanceTo(this.sP)<1.5){v=true;e.path=null;e.wait=Math.max(e.wait,.4);e.lsp.copy(this.sal.p);}if(v){if((this.gidT+=dt)>1.8){this.gidT=0;this.elektrik(true,false);for(const e of g.squad.list)e.sigorta=false;}}else this.gidT=0;}
    // fenerler
    const L=[];for(const e of g.squad.list){if(e.fnD>0)e.fnD-=dt;e.fener=this.fenerli(e);e.fnK=(e.fnK||0)+((e.fener?1:0)-(e.fnK||0))*(1-Math.exp(-dt*22));if(e.fnK>.02&&!e.rehin)L.push(e);}
    const P=this.pp.array;let n=0;const u=V(),d=V();for(const e of L){this.isin(e,u,d);const c=cam.clone().sub(u),l=c.length();c.multiplyScalar(1/l);const f=d.dot(c);if(f<-.1||n>=N||e.vis===false)continue;const s=(.05+.12*Math.max(0,f)+1.5*Math.exp(-(1-f)*34)+.35*Math.exp(-(1-f)*7))*e.fnK;P.set([u.x,u.y,u.z,s],n*4);n++;}this.pp.needsUpdate=true;this.pt.geometry.setDrawRange(0,n);this.pt.visible=n>0;this.pt.material.uniforms.h.value=G.h;this.pt.material.uniforms.k.value=30*(G.lk||1);
    // en önemli ikisi gerçekten aydınlatır
    const puan=e=>e.P.chest.distanceTo(cam)+(W.los(cam,e.P.chest)?0:5)+(e.dead?3:0)-(this.sl.some(s=>s.e===e)?1.2:0);L.sort((a,b)=>(a._p=puan(a))-(b._p=puan(b)));const iyi=L.filter(e=>e._p<30).slice(0,2);
    this.sl.forEach((s,i)=>{const kal=s.e&&iyi.includes(s.e)&&s.e.fener;s.k=cl(s.k+(kal?dt*9:-dt*9),0,1);if(!s.e||s.k<=0){s.e=iyi.find(e=>!this.sl.some(o=>o.e===e))||null;s.k=0;}
      const A=U.dfP.value[i],D=U.dfD.value[i],M=U.dfM.value[i];if(!s.e||!g.squad.list.includes(s.e)){s.e=null;A.w=0;return;}this.isin(s.e,u,d);A.set(u.x,u.y,u.z,s.k*.62*s.e.fnK);const m=q=>{const h=W.cast(u,q,24);return h?h.d:24;};const rx=-d.z,rz=d.x,l=Math.hypot(rx,rz)||1,k=.36;D.set(d.x,d.y,d.z,m(d));M.set(m(d.clone().add(V(-rx/l*k,0,-rz/l*k)).normalize()),m(d.clone().add(V(rx/l*k,0,rz/l*k)).normalize()));});}
  // fener namlunun yanında, silahla aynı yöne bakar
  isin(e,p,d){d.set(0,.02,-1).applyQuaternion(e.gq).normalize();e.muzzle(p).addScaledVector(d,-.10);p.y-=.03;if(p.y<.05)p.y=.05;}
}
