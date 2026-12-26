// Oyuncu: göğüs kamerası, serbest nişan, geri tepme, hareket, silah ve şarjörler
import * as THREE from 'three';
import {GUNS,ViewModel} from './weapons.js';
import {Human} from './enemies.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),R=(a,b)=>a+(b-a)*Math.random();
export class Player{
  constructor(game){this.game=game;this.G=game.G;this.vm=new ViewModel(this.G);this.vm.init();this.pos=V();this.vel=V();this.inv=['ak','m4','pompali','tabanca'];
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3));this.lz=new THREE.Points(g,new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{s:{value:6},k:{value:8}},vertexShader:'in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform float s;void main(){vec4 p=viewMatrix*modelMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(s*.02/max(.3,-p.z)+3.,3.,16.);}',fragmentShader:'precision highp float;uniform float k;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);o=vec4(vec3(1.,.05,.03)*(exp(-r*7.)*k+exp(-r*2.5)*k*.12)*step(r,1.),0.);}'}));this.lz.frustumCulled=false;this.lz.visible=false;this.G.sFx.add(this.lz);}
  reset(st,load='ak'){this.pos.set(st.p[0],0,st.p[2]);this.vel.set(0,0,0);this.aY=this.cY=st.yaw;this.aP=this.cP=0;this.hp=100;this.dead=false;this.dt=0;this.h=1.46;this.crouch=0;this.crT=false;this.lean=0;this.ph=0;this.ads=false;this.fl=false;this.laser=false;this.flick=1;this.stam=1;this.speed=0;this.hurtT=0;this.recP=0;this.kp=V();this.kv=V();this.sh=V();this.sv=V();this.fireT=0;this.t=0;this.lit=1;this.hot=0;this.blood=0;this.sup=0;this.stepD=0;this.nades=3;this.mesgul=0;this.tekme=0;
    this.am={};for(const k in GUNS){const D=GUNS[k];this.am[k]=D.pump?{n:D.mag,res:D.res}:{n:D.mag+1,mags:Array(Math.round(D.res/D.mag)).fill(D.mag)};}
    this.equip(load,true);if(!this.fig){this.fig=new Human(this.G,0,'ak',true);const b=this.fig;this.G.selfShadow={get visible(){return b.sh.visible;},set visible(v){b.sh.visible=b.gs.visible=v;}};}
    this.angP=[this.cY,this.cP];this.G.first=true;}
  get D(){return GUNS[this.id];}
  get a(){return this.am[this.id];}
  eye(o=V()){return o.copy(this.G.cam.position);}
  body(o=V()){return o.set(this.pos.x,this.h-.30,this.pos.z);}
  equip(id,now){if(this.id===id&&!now)return;this.id=id;this.vm.equip(id);if(now)this.vm.low=.9;this.wantR=false;this.sw=.45;if(!now)this.game.audio.play('cloth',{g:.8,rv:.1});}
  reload(){const a=this.a,D=this.D;if(this.vm.rl||this.dead||this.mesgul>0)return;if(D.pump){if(a.n<D.mag&&a.res>0){this.vm.startReload('shell');this.wantR=true;}return;}if(!a.mags.length||a.n>D.mag)return;this.vm.startReload(a.n?'tac':'empty');this.game.audio.play('cloth',{g:.6,rv:.1});}
  ammoText(){const a=this.a,D=this.D,f=a.n/D.mag;const w=a.n<=0?'BOŞ':f>=.97?'DOLU':f>.6?'YARIDAN FAZLA':f>.4?'YARISI':f>.17?'YARIDAN AZ':'BİTMEK ÜZERE';return D.pump?[DIL.t(w),DIL.t('{0} fişek',a.res)]:[DIL.t(w),DIL.t('{0} şarjör',a.mags.length)];}
  kickCam(p,y,r){this.kv.x+=p;this.kv.y+=y;this.kv.z+=r;}
  hurt(d,dir,big){if(this.dead)return;this.hp-=d;this.game.ui.titre(this.hp<=0?1:.8,.45,this.hp<=0?600:190);this.hurtT=0;this.blood=Math.min(1,this.blood+d*.013);const y=Math.atan2(-dir.x,-dir.z)-this.cY;this.kickCam(R(2,4)*(1+d*.02),Math.sin(y)*4,Math.cos(y)*R(-5,5)+Math.sin(y)*5);this.aP+=R(-.03,.05);this.aY+=R(-.05,.05);this.G.state.glitch=Math.min(1,this.G.state.glitch+.45);this.game.audio.play('flesh',{g:1.4,rv:.1});this.game.audio.play('grunt',{g:.55,rv:.2});this.game.audio.deafen(.10);if(this.hp<=0){this.dead=true;this.dt=0;this.dvy=0;this.dy=this.h;this.dr=Math.random()<.5?-1:1;this.dy0=this.cY;this.game.onDeath();}}
  fire(){const D=this.D,a=this.a,g=this.game,vm=this.vm;if(vm.rl){if(D.pump&&a.n>0)this.wantR=false;return;}if(a.n<=0){g.audio.play('dry',{g:.7,rv:.15});this.fireT=.25;if(this.game.autoR&&(D.pump?a.res:a.mags.length))this.reload();return;}
    a.n--;g.ui.titre(...(D.pellets?[1,.8,190,.9]:D.snd==='ak'?[.6,.8,80,.7]:D.snd==='m4'?[.42,.7,70,.55]:[.5,.7,90,.6]));this.fireT=60/D.rpm;this.hot=1;const m=vm.world(D.muzzle),d=vm.dir();const e=this.eye();const back=m.clone().sub(e);const bl=back.length();back.multiplyScalar(1/bl);const w=g.W.cast(e,back,bl);const o=w?w.p.clone().addScaledVector(back,-.05):m;
    g.playerShot(o,d,D,m);vm.kick(Math.random);if(D.pump){vm.pumpT=-.35;}
    const k=D.kick,ac=vm.aim*.25;const cr=(1-this.crouch*.25)*(this.siki?.72:1);this.aP+=k.climb*(1-ac)*cr*R(.8,1.25);this.aY+=k.side*R(-1,1)*cr;this.recP+=k.climb*.55;this.kickCam(k.cam*1.35*cr,R(-.5,.5)*k.cam,R(-1,1)*k.cam*1.3);
    if(!D.pump){const p=vm.world(D.eject),q=vm.cur.G.getWorldQuaternion(new THREE.Quaternion());g.fx.eject(p,V(R(1.6,2.8),R(1.0,2.0),R(-.2,.9)).applyQuaternion(q).add(this.vel),false,0);}
    g.audio.shot(D.snd);}
  update(dt,inp){const G=this.G,g=this.game,c=G.cam,W=g.W,vm=this.vm,D=this.D;this.t+=dt;const st=G.state;
    if(this.dead)return this.deadUp(dt);
    if(this.mesgul>0){this.mesgul-=dt;vm.low=Math.max(vm.low,cl((1.1-this.mesgul)*6,0,1));inp.fireP=false;}
    if(this.tekme>0){this.tekme-=dt;const u=1-this.tekme/.62;vm.low=Math.max(vm.low,.55*Math.sin(Math.min(1,u*1.15)*3.1416));this.vel.multiplyScalar(Math.exp(-dt*6));}
    this.hurtT+=dt;if(this.hurtT>6&&this.hp<100)this.hp=Math.min(100,this.hp+dt*7);this.blood=Math.max(0,Math.min(this.blood,1)-dt*(this.hurtT>4?.09:.02));this.hot=Math.max(0,this.hot-dt*.6);this.sup=Math.max(0,this.sup-dt*.7);
    // bakış
    const ads=this.ads=inp.ads&&!vm.rl&&!this.sprint&&this.sw<=0;this.sw-=dt;const z=1-.42*vm.aim;this.aY-=inp.mx*z;this.aP=cl(this.aP-inp.my*z,-1.32,1.32);inp.mx=inp.my=0;
    if(this.recP>0&&this.fireT<-.02){const k=this.recP*(1-Math.exp(-dt*5));this.recP-=k;this.aP-=k*.8;}
    const kf=this.siki?(ads?22:17):ads?17:8.5,mxd=this.siki?(ads?.035:.07):ads?.045:.185;let dy=this.aY-this.cY,dp=this.aP-this.cP;this.cY+=dy*(1-Math.exp(-dt*kf));this.cP+=dp*(1-Math.exp(-dt*kf));dy=this.aY-this.cY;dp=this.aP-this.cP;if(Math.abs(dy)>mxd)this.cY=this.aY-Math.sign(dy)*mxd;if(Math.abs(dp)>mxd*.7)this.cP=this.aP-Math.sign(dp)*mxd*.7;
    // hareket
    let ix=inp.x,iz=inp.y;const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il;}this.sprint=inp.sprint&&iz>.3&&!inp.ads&&this.stam>.04&&!vm.rl&&this.fireT<-.15;if(this.sprint&&this.crT)this.crT=inp.crouchT=false;this.crT=inp.crouch||!!g.km;
    this.stam=cl(this.stam+dt*(this.sprint?-.095:il>.1?.07:.14),0,1);const cr=this.crouch;const sp=(this.sprint?4.7:ads?1.45:2.35)*(1-cr*.45)*(vm.rl?.82:1);const s=Math.sin(this.cY),o=Math.cos(this.cY);const wx=(ix*o-iz*s)*sp,wz=(-ix*s-iz*o)*sp;const k=1-Math.exp(-dt*(il>.05?9:12));this.vel.x+=(wx-this.vel.x)*k;this.vel.z+=(wz-this.vel.z)*k;
    const px=this.pos.x,pz=this.pos.z;this.pos.x+=this.vel.x*dt;this.pos.z+=this.vel.z*dt;W.slide(this.pos,.27,cr>.5?1.1:1.62);const rx=(this.pos.x-px)/Math.max(dt,1e-4),rz=(this.pos.z-pz)/Math.max(dt,1e-4);const v=this.speed=Math.min(6,Math.hypot(rx,rz));
    this.crouch+=((this.crT?1:0)-this.crouch)*(1-Math.exp(-dt*8));const hT=1.46-.50*this.crouch;this.h=hT;
    this.lean+=(inp.lean-this.lean)*(1-Math.exp(-dt*8));
    // adımlar
    const st1=this.sprint?1.28:cr>.5?.72:.86;this.stepD+=v*dt;this.ph+=v*dt/st1*Math.PI;if(this.stepD>st1){this.stepD-=st1;this.foot=!this.foot;g.audio.play('step',{g:(this.sprint?.75:cr>.5?.16:.38),rv:.18,r:this.foot?1:.95});g.squad.noise(this.pos,this.sprint?11:cr>.5?1.4:4.6);this.sv.y-=this.sprint?.55:.16;this.sv.z+=(this.foot?1:-1)*(this.sprint?.55:.13);if(this.sprint&&Math.random()<.5)g.audio.play('cloth',{g:.35,rv:.05});if(Math.random()<.4)g.fx.puff(V(this.pos.x,.02,this.pos.z),V(0,1,0),[.55,.52,.47],1,.10,1.6,.22);}
    if(this.stam<.45||this.hp<45){this.brT=(this.brT||0)-dt;if(this.brT<=0){this.brT=R(1.25,1.6)*(1.1-(1-this.stam)*.25);g.audio.play('breath',{g:(this.hp<45?.55:.0)+(1-this.stam)*.55,rv:.02});}}if(this.hp<35){this.hbT=(this.hbT||0)-dt;if(this.hbT<=0){this.hbT=.85;this.game.ui.titre(.28,0,90);g.audio.play('heart',{g:.9,rv:0});}}
    // kamera yayları
    const n=Math.max(1,Math.ceil(dt/.005)),h=dt/n;for(let i=0;i<n;i++){for(const [p,q,K,Q] of [[this.kp,this.kv,260,19],[this.sh,this.sv,190,17]]){q.x+=(-K*p.x-Q*q.x)*h;q.y+=(-K*p.y-Q*q.y)*h;q.z+=(-K*p.z-Q*q.z)*h;p.addScaledVector(q,h);}}
    const T=this.t,mv=cl(v/2.3,0,1.8),A=mv*(ads?.45:1),bs=Math.sin(this.ph),b2=Math.sin(this.ph*2);const run=this.sprint?1:0;
    const nz=f=>Math.sin(T*f)*.6+Math.sin(T*f*2.17+1.3)*.4;const tired=1+(1-this.stam)*1.6+(this.hp<45?1:0);
    const lx=this.lean*.34;const side=V(o,0,-s);const lc=lx?W.cast(V(this.pos.x,this.h,this.pos.z),side.clone().multiplyScalar(Math.sign(lx)),Math.abs(lx)+.2):null;const lm=lc?Math.sign(lx)*Math.max(0,lc.d-.2):lx;
    c.position.set(this.pos.x,this.h-Math.abs(this.lean)*.07+b2*.013*A*(1+run*1.3)+this.sh.y*.06+nz(1.9)*.0025*tired,this.pos.z).addScaledVector(side,lm+bs*.016*A*(1+run)).addScaledVector(V(-s,0,-o),.02+this.kp.x*-.012);
    c.rotation.set(this.cP+this.kp.x*.030+b2*.0055*A*(1+run*1.6)+nz(1.35)*.0032*tired+this.sh.y*.05,this.cY+this.kp.y*.022+bs*.0085*A*(1+run*.8)+nz(1.1)*.0036*tired,-this.lean*.17+this.kp.z*.020+bs*.010*A*(1+run*1.2)+nz(.83)*.0045+this.sh.z*.035-ix*.012*mv);
    G.cam.fov=G.baseFov*(1-.13*vm.aim);
    const ax=wrap(c.rotation.y-this.angP[0])/Math.max(dt,.004),ay=(c.rotation.x-this.angP[1])/Math.max(dt,.004);this.angP=[c.rotation.y,c.rotation.x];G.angV.set(cl(ax*.012,-.05,.05),cl(ay*.010,-.04,.04));
    c.updateMatrixWorld();
    // duvara yakınlık
    const gd=V(0,0,-1).applyEuler(new THREE.Euler(this.aP,this.aY,0,'YXZ'));const wd=W.cast(c.position,gd,1.2);const need=this.id==='tabanca'?.66:1.02;const wall=wd?cl((need-wd.d)/.55,0,1):0;
    const ev=vm.update(dt,c,wrap(this.aY-c.rotation.y),cl(this.aP-c.rotation.x,-.3,.3),{bob:{x:bs*.018*A*(1+run*1.2),y:b2*.012*A*(1+run)},ads,sprint:this.sprint,wall,lean:this.lean,empty:this.a.n<=0,ev:g.ev});
    if(ev)this.event(ev);
    // ateş
    this.fireT-=dt;const can=!this.sprint&&this.sw<=0&&wall<.8;if(can&&this.fireT<=0&&(D.auto?inp.fire||inp.fireP:inp.fireP)){this.fire();inp.fireP=false;}if(inp.fireP&&this.fireT<=0)inp.fireP=false;else if(this.fireT>.12)inp.fireP=false;
    // ışık
    if(this.fl){this.flick+=(1-this.flick)*(1-Math.exp(-dt*30));if(Math.random()<dt*(this.hurtT<1?5:.05))this.flick=R(.1,.5);}
    const U=G.U;const lp=vm.world(D.light),ld=vm.dir();if(g.kip===1&&!this.fl){U.flOn.value=2+g.kr.ir;U.flP.value.copy(c.position).add(V(0,.05,0));U.flD.value.set(0,0,-1).applyQuaternion(c.quaternion);}else{U.flOn.value=this.fl?this.flick:0;U.flP.value.copy(lp);U.flD.value.copy(ld);}const P0=U.ptP.value[0],C0=U.ptC.value[0];if(this.fl){const q=W.cast(c.position,ld,16);if(q){const e=lp.distanceTo(q.p);P0.set(q.p.x+q.n.x*.35,q.p.y+q.n.y*.35,q.p.z+q.n.z*.35,7.5);const kk=this.flick*.62*Math.min(1,2.2/(1+e*.35));C0.copy(U.flC.value).multiplyScalar(kk*.10);}else P0.w=0;}else P0.w=0;
    this.lz.visible=this.laser&&!vm.rl;if(this.lz.visible){const a=vm.world(D.laser),q=W.cast(a,ld,60);let e=null;for(const en of g.squad.list){const h=en.hitTest(a,q?q.p:a.clone().addScaledVector(ld,60));if(h&&(!e||h.t<e.t))e=h;}if(e||q){this.lz.position.copy(e?e.p:q.p).addScaledVector(ld,-.02);this.lz.material.uniforms.s.value=G.h;this.lz.material.uniforms.k.value=6*(g.ev||1);}else this.lz.visible=false;}
    G.ambient(c.position,vm.amb);vm.mat.uniforms.pk.value=G.probeIdx(c.position);let L=0;for(const a of vm.amb)L+=a.y/6;this.lit=cl(L/.10+(this.fl?.5:0)+this.hot,.12,1);
    // gölge gövdesi
    const b=this.fig;b.pos.copy(this.pos);b.vel.set(rx,0,rz);if(v>8)b.vel.set(0,0,0);b.aimY=this.aY;b.aimP=this.aP;b.crT=this.crouch;b.aimT=this.sprint?0:1;b.pose(dt);b.skin();
    st.dmg=cl((55-this.hp)/55,0,1);st.blood=this.blood;st.crack=this.hp<30?1:0;st.dead=0;st.glitch=Math.max(0,st.glitch-dt*2.2);
  }
  event(ev){const a=this.a,D=this.D,A=this.game.audio;if(ev==='magout'){A.play('magout',{g:.8,rv:.15});if(!D.pump){const keep=a.n>0?1:0;if(a.n-keep>0)a.mags.push(a.n-keep);a.n=keep;a.hold=true;}}
    else if(ev==='magin'){A.play('magin',{g:.9,rv:.15});}else if(ev==='rack')A.play('rack',{g:.9,rv:.2});else if(ev==='pumpback'){A.play('pumpback',{g:.95,rv:.2});const p=this.vm.world(D.eject);this.game.fx.eject(p,V(R(1.4,2.2),R(1,1.8),0).applyQuaternion(this.G.cam.quaternion),true,0);}else if(ev==='pumpfwd')A.play('pumpfwd',{g:.95,rv:.2});
    else if(ev==='shell'){A.play('shell',{g:.8,rv:.12});if(a.res>0){a.res--;a.n++;}}
    else if(ev==='done'){if(D.pump){if(this.wantR&&a.n<D.mag&&a.res>0)this.vm.startReload('shell');else{this.wantR=false;}}else{a.mags.sort((x,y)=>y-x);const m=a.mags.shift()||0;a.n+=m;a.hold=false;this.game.ui.ammo();}}}
  deadUp(dt){const G=this.G,c=G.cam,st=G.state;this.dt+=dt;const t=this.dt;this.dvy-=9.8*dt;this.dy+=this.dvy*dt;if(this.dy<.15){this.dy=.15;if(this.dvy<-1.2){this.game.audio.play('fall',{g:1.6,rv:.3});G.state.glitch=1;}this.dvy*=-.22;}
    const f=1-Math.exp(-t*4.2);const s=Math.sin(this.dy0),o=Math.cos(this.dy0);if(this.dy>.16)this.pos.add(V(o*this.dr*.5*dt,0,-s*this.dr*.5*dt));this.game.W.slide(this.pos,.2,.6);c.position.set(this.pos.x,this.dy,this.pos.z);c.rotation.set(this.cP*(1-f)+.10*f+Math.sin(t*1.1)*.004,this.dy0+this.dr*.35*f,-this.dr*1.42*f);G.angV.set(0,0);G.cam.fov=G.baseFov;
    this.vm.update(dt,c,0,0,{bob:{x:0,y:0},ads:false,sprint:true,wall:0,lean:0,ev:1});if(t>.12&&this.vm.cur)this.vm.root.visible=false;this.lz.visible=false;G.U.flOn.value=this.fl&&t<2.4&&Math.random()>.1?.8:0;const d=V(0,0,-1).applyQuaternion(c.quaternion);G.U.flP.value.copy(c.position).add(V(0,.03,0));G.U.flD.value.copy(d);G.U.ptP.value[0].w=0;
    this.fig.sh.visible=this.fig.gs.visible=false;st.dmg=1;st.blood=Math.min(1,this.blood+.35);st.crack=1;st.dead=cl((t-1.2)/3,0,1);st.glitch=Math.max(Math.max(0,st.glitch-dt*1.4),t>2.6?cl((t-2.6)/1.2,0,1):0);}
  revive(){this.vm.root.visible=true;if(this.fig)this.fig.sh.visible=this.fig.gs.visible=true;}
}
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
