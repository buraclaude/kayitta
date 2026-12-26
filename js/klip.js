// Son 15 saniyeyi bellekte tutar, görev bitince MP4 yapar. Donanım kodlayıcısı yoksa kendini kapatır.
const SURE=15e6,TS=90000;
// ---------- MP4 kutuları
const u8=(...a)=>{const p=a.map(x=>x instanceof Uint8Array?x:typeof x==='string'?new TextEncoder().encode(x):Uint8Array.from(x));const o=new Uint8Array(p.reduce((s,x)=>s+x.length,0));let i=0;for(const x of p){o.set(x,i);i+=x.length;}return o;};
const n4=(...a)=>{const o=new Uint8Array(a.length*4),d=new DataView(o.buffer);a.forEach((x,i)=>d.setUint32(i*4,x>>>0));return o;};
const n2=(...a)=>{const o=new Uint8Array(a.length*2),d=new DataView(o.buffer);a.forEach((x,i)=>d.setUint16(i*2,x&65535));return o;};
const kutu=(ad,...ic)=>{const g=u8(...ic);return u8(n4(g.length+8),ad,g);},tam=(ad,v,f,...ic)=>kutu(ad,n4(v<<24|f),...ic);
const MAT=n4(65536,0,0,0,65536,0,0,0,0x40000000);
const esds=c=>{const b=(t,...x)=>{const g=u8(...x);return u8([t,0x80,0x80,0x80,g.length],g);};return tam('esds',0,0,b(3,n2(2),[0],b(4,[0x40,0x15,0,0,0],n4(160000,128000),b(5,c)),b(6,[2])));};
// iz: {tip,ts,ornek:[{v,sure,anahtar}],w,h,desc,sr,ka}
export function mp4(izler){
  const parca=[];for(const z of izler){let t=0,k=null;z.boy=0;z.ornek.forEach((o,i)=>{if(!k||t-k.t>=z.ts*.5&&(z.tip!=='v'||o.anahtar||t-k.t>=z.ts)){k={z,t,bas:t/z.ts,o:[]};parca.push(k);}k.o.push(o);t+=o.sure;});z.boy=t;}
  parca.sort((a,b)=>a.bas-b.bas||(a.z.tip==='v'?-1:1));
  const ftyp=kutu('ftyp','isom',n4(512),'isomiso2avc1mp41');
  const moov=yer=>{let o=yer;const co=new Map(izler.map(z=>[z,[]]));for(const p of parca){co.get(p.z).push(o);for(const q of p.o)o+=q.v.byteLength;}
    const MT=1000,top=Math.max(...izler.map(z=>z.boy/z.ts*MT))|0;
    const trak=(z,no)=>{const vd=z.tip==='v',S=[];for(const q of z.ornek){const s=S[S.length-1];if(s&&s[1]===q.sure)s[0]++;else S.push([1,q.sure]);}
      const C=[];parca.filter(p=>p.z===z).forEach((p,i)=>{const s=C[C.length-1];if(!s||s[1]!==p.o.length)C.push([i+1,p.o.length,1]);});
      const giris=vd?kutu('avc1',n4(0),n2(0,1),n4(0,0,0,0),n2(z.w,z.h),n4(0x480000,0x480000,0),n2(1),new Uint8Array(32),n2(24,65535),kutu('avcC',z.desc)):kutu('mp4a',n4(0),n2(0,1),n4(0,0),n2(z.ka,16,0,0),n4(z.sr<<16),esds(z.desc));
      return kutu('trak',tam('tkhd',0,3,n4(0,0,no,0,z.boy/z.ts*MT|0,0,0),n2(0,0,vd?0:256,0),MAT,n4(vd?z.w<<16:0,vd?z.h<<16:0)),
        kutu('mdia',tam('mdhd',0,0,n4(0,0,z.ts,z.boy),n2(0x55c4,0)),tam('hdlr',0,0,n4(0),vd?'vide':'soun',n4(0,0,0),[75,0]),
          kutu('minf',vd?tam('vmhd',0,1,n2(0,0,0,0)):tam('smhd',0,0,n4(0)),kutu('dinf',tam('dref',0,0,n4(1),tam('url ',0,1))),
            kutu('stbl',tam('stsd',0,0,n4(1),giris),tam('stts',0,0,n4(S.length,...S.flat())),...(vd?[tam('stss',0,0,(a=>n4(a.length,...a))(z.ornek.flatMap((q,i)=>q.anahtar?[i+1]:[])))]:[]),tam('stsc',0,0,n4(C.length,...C.flat())),tam('stsz',0,0,n4(0,z.ornek.length,...z.ornek.map(q=>q.v.byteLength))),tam('stco',0,0,n4(co.get(z).length,...co.get(z)))))));};
    return kutu('moov',tam('mvhd',0,0,n4(0,0,MT,top,65536),n2(256,0),n4(0,0),MAT,n4(0,0,0,0,0,0,izler.length+1)),...izler.map((z,i)=>trak(z,i+1)));};
  const m=moov(ftyp.length+moov(0).length+8),veri=parca.flatMap(p=>p.o.map(q=>q.v)),L=veri.reduce((s,x)=>s+x.byteLength,0);
  return new Blob([ftyp,m,n4(L+8),'mdat',...veri],{type:'video/mp4'});}
const ISCI=`registerProcessor('klip',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.n=0;this.t=0;}process(g){const a=g[0];if(!this.n)this.t=currentTime;const l=a[0],r=a[1]||l;for(let i=0;i<128;i++){this.b[this.n+i]=l?l[i]:0;this.b[2048+this.n+i]=r?r[i]:0;}this.n+=128;if(this.n===2048){this.port.postMessage([this.t,this.b.slice(0)]);this.n=0;}return true;}});`;
export class Klip{
  constructor(h){this.h=h;this.durum='yok';this.v=[];this.s=[];} // h: {canvas, ses, yazi(), beyaz(), telefon}
  static var(){return typeof VideoEncoder==='function'&&typeof VideoFrame==='function';}
  async bul(w,h,fps){const T=this.h.telefon;for(const codec of ['avc1.640028','avc1.4d0028','avc1.42e028'])for(const hw of T?['prefer-hardware']:(this.hata||0)>1?['prefer-software','no-preference']:['prefer-hardware','no-preference']){const c={codec,width:w,height:h,framerate:fps,bitrate:T?3.6e6:7e6,avc:{format:'avc'},latencyMode:'realtime',hardwareAcceleration:hw};try{const r=await VideoEncoder.isConfigSupported(c);if(r.supported)return c;}catch(e){}}return null;}
  // yeni görev
  async basla(yine){this.kapat();if(!yine){this.hata=0;this.mola=0;}this.molaT=0;const no=this.no=(this.no||0)+1;if(!Klip.var())return;const c=this.h.canvas,T=this.h.telefon,a=c.width/c.height;let H=T?540:720,W=H*a;const mx=T?960:1280;if(W>mx){W=mx;H=W/a;}W=Math.round(W/2)*2;H=Math.round(H/2)*2;this.fps=T?24:30;
    const ay=await this.bul(W,H,this.fps);if(no!==this.no)return;if(!ay)return;this.W=W;this.H=H;const k=this.k||(this.k=document.createElement('canvas'));k.width=W;k.height=H;this.x=k.getContext('2d',{alpha:false});
    this.v=[];this.s=[];this.desc=null;this.sdesc=null;this.saat=0;this.son=-1;this.akt=-1e9;this.tik=0;this.ga=0;
    try{this.e=new VideoEncoder({output:(p,m)=>{if(no!==this.no)return;if(m&&m.decoderConfig&&m.decoderConfig.description)this.desc=new Uint8Array(m.decoderConfig.description.slice?m.decoderConfig.description.slice(0):m.decoderConfig.description);const b=new Uint8Array(p.byteLength);p.copyTo(b);this.v.push({v:b,t:p.timestamp,anahtar:p.type==='key'});this.at();},error:e=>{if(no===this.no)this.boz(e);}});this.e.configure(ay);}catch(e){this.boz(e);return;}
    this.durum='kayit';await this.sesBasla(no).catch(()=>{});}
  // kodlayıcı bozuldu: görev sürüyorsa kayda baştan başlar (en çok üç kez)
  boz(e){this.neden=String(e&&e.message||e);if(this.durum==='son')return;this.kapat();if(++this.hata<4)this.basla(true).catch(()=>{});}
  async sesBasla(no){const A=this.h.ses,C=A.c;if(!C||typeof AudioEncoder!=='function'||!C.audioWorklet)return;const ay={codec:'mp4a.40.2',sampleRate:C.sampleRate,numberOfChannels:2,bitrate:128000};if(!(await AudioEncoder.isConfigSupported(ay)).supported)return;
    if(!this.dugum){const u=URL.createObjectURL(new Blob([ISCI],{type:'text/javascript'}));await C.audioWorklet.addModule(u);URL.revokeObjectURL(u);const n=this.dugum=new AudioWorkletNode(C,'klip',{numberOfInputs:1,numberOfOutputs:1,channelCount:2,channelCountMode:'explicit'});const g=C.createGain(),z=C.createGain();g.gain.value=.56;z.gain.value=0;A.lp.connect(g);A.ringG.connect(g);g.connect(n);n.connect(z);z.connect(C.destination);n.port.onmessage=e=>this.pcm(e.data);}
    if(no!==this.no)return;const sr=C.sampleRate;const se=new AudioEncoder({output:(p,m)=>{if(no!==this.no)return;if(m&&m.decoderConfig&&m.decoderConfig.description)this.sdesc=new Uint8Array(m.decoderConfig.description.slice?m.decoderConfig.description.slice(0):m.decoderConfig.description);const b=new Uint8Array(p.byteLength);p.copyTo(b);this.s.push({v:b,t:p.timestamp});},error:()=>{this.se=null;}});se.configure(ay);this.se=se;this.sr=sr;}
  pcm([t,b]){if(this.durum!=='kayit'||!this.se||!this.acik)return;const q=Math.round((t-this.ga)*1e6);if(q<0||q<=(this.sq??-1))return;this.sq=q;try{const d=new AudioData({format:'f32-planar',sampleRate:this.sr,numberOfFrames:2048,numberOfChannels:2,timestamp:q,data:b});this.se.encode(d);d.close();}catch(e){this.se=null;}}
  // 15 saniyeden eskiyi, anahtar karelere bölünmüş parçalar hâlinde atar
  at(){const v=this.v,z=v[v.length-1].t-SURE;let i=-1;for(let j=1;j<v.length;j++){if(v[j].anahtar&&v[j].t<=z)i=j;else if(v[j].t>z)break;}if(i>0){const t=v[i].t;v.splice(0,i);let k=0;while(k<this.s.length&&this.s[k].t<t-1e5)k++;if(k)this.s.splice(0,k);}}
  // oynanış durunca zaman da durur
  dur(){this.acik=false;}
  kare(dt){if(this.durum!=='kayit')return;if(!this.acik){this.acik=true;const C=this.h.ses.c;this.ga=(C?C.currentTime:0)-this.saat/1e6;}this.saat+=dt*1e6;const t=Math.round(this.saat);if(t-this.son<1e6/this.fps-4000)return;
    if(t<this.molaT)return;if(this.e.encodeQueueSize>5){if(++this.tik>90){this.tik=0;this.molaT=t+3e6;if(++this.mola>4)this.kapat();}return;}this.tik=Math.max(0,this.tik-1);this.son=t;const x=this.x,W=this.W,H=this.H;try{x.drawImage(this.h.canvas,0,0,W,H);this.ustu(x,W,H);const f=new VideoFrame(this.k,{timestamp:t});const an=t-this.akt>=1e6;if(an)this.akt=t;this.e.encode(f,{keyFrame:an});f.close();}catch(e){this.boz(e);}}
  ustu(x,W,H){const b=this.h.beyaz();if(b>.01){x.fillStyle=`rgba(255,255,255,${Math.min(1,b*1.25)})`;x.fillRect(0,0,W,H);}
    const s=H/720,[a,c,q]=this.h.yazi();x.font=`600 ${Math.round(21*s)}px ui-monospace,"SF Mono",Menlo,Consolas,monospace`;x.textAlign='right';x.shadowColor='rgba(0,0,0,.8)';x.shadowBlur=4*s;x.fillStyle='#f1ede3';x.fillText(a,W-30*s,44*s);x.fillText(c,W-30*s,71*s);if(q)x.fillText(q,W-30*s,98*s);if((this.saat/7e5|0)%2===0){const w=x.measureText(a).width;x.fillStyle='#ff4326';x.beginPath();x.arc(W-30*s-w-16*s,37*s,7*s,0,7);x.fill();}
    x.textAlign='left';x.globalAlpha=.8;x.fillStyle='#f1ede3';x.font=`600 ${Math.round(19*s)}px ui-monospace,"SF Mono",Menlo,Consolas,monospace`;x.fillText('kayitta.vercel.app',30*s,H-30*s);x.globalAlpha=1;x.shadowBlur=0;}
  // görev bitti: dosyayı hazırlar
  async bitir(){if(this.durum!=='kayit')return null;this.durum='son';this.acik=false;const no=this.no;try{await this.e.flush().catch(()=>{});if(this.se)await this.se.flush().catch(()=>{});if(no!==this.no||!this.desc)return null;
      const i=this.v.findIndex(q=>q.anahtar),v=this.v.slice(i);if(i<0||v.length<20)return null;const t0=v[0].t,son=v[v.length-1].t+1e6/this.fps,R=t=>Math.round((t-t0)*TS/1e6);
      const izler=[{tip:'v',ts:TS,w:this.W,h:this.H,desc:this.desc,ornek:v.map((q,j)=>({v:q.v,anahtar:q.anahtar,sure:R(j+1<v.length?v[j+1].t:son)-R(q.t)}))}];
      const s=this.s.filter(q=>q.t>=t0-12000&&q.t<son);if(s.length>10&&this.sdesc)izler.push({tip:'s',ts:this.sr,sr:this.sr,ka:2,desc:this.sdesc,ornek:s.map(q=>({v:q.v,sure:1024}))});
      return {blob:mp4(izler),sn:(son-t0)/1e6,w:this.W,h:this.H,sesli:izler.length>1};}catch(e){console.warn(e);return null;}finally{if(no===this.no)this.kapat();}}
  kapat(){this.durum='yok';this.acik=false;this.v=[];this.s=[];this.sq=-1;for(const k of ['e','se']){try{if(this[k]&&this[k].state!=='closed')this[k].close();}catch(e){}this[k]=null;}}
}
