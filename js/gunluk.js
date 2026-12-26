// Günlük görev: aynı gün herkese aynı harita, görev, zorluk ve yerleşim. Puan ve paylaşım kartı.
const GUN=864e5,ILK=Date.UTC(2026,11,26);
export const tohum=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
// verilen işi sabit rastgelelikle yapar; oynanışın kalanı serbest kalır
export function sabit(t,f){const o=Math.random;Math.random=tohum(t);try{return f();}finally{Math.random=o;}}
const karis=(L,t)=>{const r=tohum(t),a=L.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
// n. turda her öğe bir kez gelir; tur başında bir öncekinin sonu tekrarlanmaz
const sira=(L,no,k)=>{const n=L.length,t=Math.floor(no/n),a=karis(L,k*7919+t*104729),b=karis(L,k*7919+(t-1)*104729);if(n>1&&a[0]===b[n-1])[a[0],a[1]]=[a[1],a[0]];return a[((no%n)+n)%n];};
export function bugun(haritalar,modlar,d=new Date()){const no=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-ILK)/GUN);
  return {no:no+1,ad:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,map:sira(haritalar,no,3),mode:sira(modlar,no,5),dif:[1,0,1,1,1,2,2][d.getDay()],gun:sira(['ak','m4','pompali','ak','m4'],no,11),tohum:(no+1)*2654435761|0};}
export function puan(win,st,dif){const is=st.shots?st.hits/st.shots:0,k=[1,1.25,1.6][dif]??1;let p=st.kills*40+st.heads*15+st.tutuklu*110+st.rehine*150+(st.delil||0)*80-st.silahsiz*250;if(win)p+=700+(st.kalan||0)+Math.max(0,600-st.t*1.5)+is*250+Math.max(0,300-st.dmg*2);return Math.max(0,Math.round(p*k/10)*10);}
// 1200x630 paylaşım görseli
export function kart(im,b){const c=document.createElement('canvas'),W=c.width=1200,H=c.height=630,x=c.getContext('2d'),con='"Avenir Next Condensed","Roboto Condensed","Arial Narrow","Helvetica Neue",sans-serif',mono='ui-monospace,"SF Mono",Menlo,Consolas,monospace';
  x.fillStyle='#0b0c0b';x.fillRect(0,0,W,H);if(im){const s=Math.max(W/im.width,H/im.height);x.drawImage(im,(W-im.width*s)/2,(H-im.height*s)/2,im.width*s,im.height*s);}
  let g=x.createLinearGradient(0,0,W*.8,0);g.addColorStop(0,'rgba(8,9,8,.93)');g.addColorStop(.55,'rgba(8,9,8,.62)');g.addColorStop(1,'rgba(8,9,8,0)');x.fillStyle=g;x.fillRect(0,0,W,H);g=x.createLinearGradient(0,H,0,H*.62);g.addColorStop(0,'rgba(8,9,8,.85)');g.addColorStop(1,'rgba(8,9,8,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
  const y=(t,X,Y,f,r='#f1ede3',a='left',mx)=>{x.font=f;x.fillStyle=r;x.textAlign=a;x.fillText(t,X,Y,mx);},dim='rgba(241,237,227,.78)';
  y(b.baslik,64,92,`600 34px ${con}`);y(b.alt,64,130,`500 27px ${con}`,dim,'left',760);
  y(b.puan,58,300,`700 176px ${con}`);const w=x.measureText(b.puan).width;y(b.birim,58+w+20,300,`600 44px ${con}`,dim);y(b.sonuc,64,362,`600 40px ${con}`,b.win?'#f1ede3':'#ff6a4d');
  let X=64;for(const [k,v] of b.satir){x.font=`700 46px ${con}`;const a=x.measureText(v).width;x.font=`500 23px ${con}`;const e=x.measureText(k).width;y(v,X,470,`700 46px ${con}`);y(k,X,503,`500 23px ${con}`,dim);X+=Math.max(a,e)+44;}
  y('kayitta.vercel.app',64,582,`600 25px ${mono}`);x.fillStyle='#ff4326';x.beginPath();x.arc(W-64-x.measureText(b.tarih).width-24,573,8,0,7);x.fill();y(b.tarih,W-64,582,`600 25px ${mono}`,'#f1ede3','right');return c;}
