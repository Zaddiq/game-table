"use strict";
/* Our own one-bit beeps: every sound is a square wave that is either on or off, built on the spot. */
(function(root){
const RATE=22050;
/* each part: [from Hz, to Hz, seconds]; 0 Hz is silence; "n" is crackle */
const warble=(a,b,t,n)=>Array.from({length:n},(_,i)=>[i%2?b:a,i%2?b:a,t]);
const SOUNDS={
  key:[[1250,1250,.03]],
  turn:[[620,620,.09],[0,0,.04],[930,930,.13]],
  end:[[420,420,.12],[0,0,.03],[280,280,.2]],
  move:[[260,620,.16]],
  fire:[[1900,260,.34]],
  boom:[["n",420,.25],["n",190,.3],["n",80,.45]],
  alert:warble(520,880,.14,8),
  near:[[920,920,.07],[0,0,.07],[920,920,.07]],
  hole:[[700,55,.95]],
  power:[[520,520,.07],[660,660,.07],[780,780,.07],[1040,1040,.07],[1320,1320,.2]],
  worm:warble(300,1200,.035,18),
  scan:Array.from({length:14},(_,i)=>i%2?[0,0,.06]:[700+i*60,700+i*60,.05]),
  screen:[[500,1500,.3]],
  robot:[340,910,510,1210,420,760,1020,300].map(f=>[f,f,.055]),
  win:[[523,523,.13],[659,659,.13],[784,784,.13],[0,0,.05],[784,784,.1],[1046,1046,.45]]
};
let ctx=null, free=0;
const log=[];
function audio(){ if(!ctx){ const A=root.AudioContext||root.webkitAudioContext; if(A) ctx=new A(); } if(ctx&&ctx.state==="suspended") ctx.resume().catch(()=>{}); return ctx; }
function samples(name){
  const out=[]; let phase=0, bit=1, seed=7;
  for(const [a,b,t] of SOUNDS[name]){ const n=Math.round(t*RATE);
    for(let i=0;i<n;i++){
      if(a==="n"){ phase+=b/RATE; if(phase>=1){ phase=0; seed=(seed*109+89)%251; bit=seed&1?1:-1; phase=(seed%7)/20; } out.push(bit); }
      else { const f=a+(b-a)*i/n; if(!f){ out.push(0); continue; } phase=(phase+f/RATE)%1; out.push(phase<.5?1:-1); }
    } }
  return out;
}
/* sounds queue up behind one another, the way a single little speaker would */
function play(name){
  if(!SOUNDS[name]) return; log.push(name); if(log.length>60) log.shift();
  try{ const c=audio(); if(!c) return; const s=samples(name), buf=c.createBuffer(1,s.length,RATE), d=buf.getChannelData(0);
    for(let i=0;i<s.length;i++) d[i]=s[i]*.11;
    const src=c.createBufferSource(); src.buffer=buf; src.connect(c.destination);
    const at=Math.max(c.currentTime,Math.min(free,c.currentTime+2)); src.start(at); free=at+buf.duration+.04;
  }catch(e){}
}
/* browsers only allow sound after a touch */
if(root.document) root.document.addEventListener("pointerdown",()=>audio(),{capture:true});
root.Sfx={play,samples,SOUNDS,log};
})(window);
