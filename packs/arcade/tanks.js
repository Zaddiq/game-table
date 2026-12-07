"use strict";
/* Tank Duel: a turn-based artillery game (my own game in the classic "angle, power, wind, craters" style). 2 to 4 tanks, people and computers.
   Set the angle and power, pick a weapon, fire; shots dig craters, so tanks can slide, bury or fall. Win rounds, earn money for damage, buy better weapons between rounds. */
(function(root){
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'", rnd=n=>root.Cards.randInt(n);
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const W=400, H=260, G0=0.05, WINDK=0.0008;
const WEAPONS={missile:{name:"Missile",r:15,dmg:32,price:0},big:{name:"Big missile",r:24,dmg:55,price:1500},nuke:{name:"Baby nuke",r:40,dmg:90,price:5000},mirv:{name:"Splitter",r:15,dmg:32,price:3000},dirt:{name:"Dirt ball",r:28,dmg:0,price:800}};
const SHIELD={name:"Shield",price:2500,hp:40};
const COLORS=["#e5483b","#4aa3ff","#4fd06a","#ffd34d"];
const G={id:"tanks",name:"Tank Duel",maxPlayers:4,W,H,WEAPONS,SHIELD,COLORS};
const say=(g,s)=>{ g.log=g.log.concat(s).slice(-6); };
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{cpus:1,rounds:3,level:2},t:[],h:[],turn:0,wind:0,round:0,shotN:0,shot:null,busyUntil:0,log:[],note:"",ready:{}});
function terrain(rng){
  const ph=[0,1,2].map(()=>rng(628)/100), cy=[1.3,3.1,7.2], am=[42,22,11], base=100+rng(30);
  return Array.from({length:W},(_,x)=>Math.max(30,Math.min(200,Math.round(base+am.reduce((s,a,k)=>s+a*Math.sin(x/W*Math.PI*2*cy[k]+ph[k]),0)))));
}
G.start=(g,people,rng)=>{
  if(!people.length||(g.phase!=="waiting"&&g.phase!=="done")) return false; const hs=people.slice(0,4); const total=Math.min(4,Math.max(2,hs.length+(g.opts.cpus|0)));
  const mk=(id,name)=>({id,name,x:0,hp:100,alive:true,cash:4000,wins:0,angle:45,power:55,weapon:"missile",ammo:{big:0,nuke:0,mirv:0,dirt:0},shield:0});
  g.t=hs.map(p=>mk(p.id,p.name)); for(let i=1;g.t.length<total;i++) g.t.push(mk("cpu"+i,total-hs.length>1?"Computer "+i:"Computer"));
  Object.assign(g,{round:0,log:[],note:"",shot:null,shotN:g.shotN,ready:{}}); return openShop(g,rng,"Buy weapons for the first round.");
};
function openShop(g,rng,note){ g.phase="shop"; g.ready={}; g.note=note; g.t.forEach(t=>{ if(isCpu(t.id)){ autoBuy(g,t,rng); g.ready[t.id]=true; } }); g.n++; return true; }
function autoBuy(g,t,rng){
  const want=["shield","mirv","big","nuke","big","dirt"]; for(const w of want){ if(rng(3)===0) continue; const price=w==="shield"?SHIELD.price:WEAPONS[w].price; if(t.cash<price) continue;
    t.cash-=price; if(w==="shield") t.shield+=SHIELD.hp; else t.ammo[w]++; }
}
G.buy=(g,id,w)=>{
  const t=g.t.find(x=>x.id===id); if(g.phase!=="shop"||!t||g.ready[id]) return false;
  const price=w==="shield"?SHIELD.price:WEAPONS[w]&&WEAPONS[w].price; if(!price||t.cash<price) return false; t.cash-=price; if(w==="shield") t.shield+=SHIELD.hp; else t.ammo[w]++; g.n++; return true;
};
G.ready=(g,id,rng)=>{ if(g.phase!=="shop"||g.ready[id]===undefined&&!g.t.some(t=>t.id===id)) return false; g.ready[id]=true; g.n++; if(g.t.every(t=>g.ready[t.id])) return startRound(g,rng); return true; };
G.forceStart=(g,rng)=>g.phase==="shop"&&startRound(g,rng);
function startRound(g,rng){
  g.h=terrain(rng); g.round++; g.shot=null; const n=g.t.length, slots=Array.from({length:n},(_,i)=>i); for(let i=n-1;i>0;i--){ const j=rng(i+1); [slots[i],slots[j]]=[slots[j],slots[i]]; }
  g.t.forEach((t,i)=>{ t.x=Math.round(W*(slots[i]+.5)/n+rng(31)-15); t.hp=100; t.alive=true; t.weapon="missile"; t.angle=t.x<W/2?55:125; t.power=55;
    let s=0,c=0; for(let x=t.x-9;x<=t.x+9;x++){ s+=g.h[x]; c++; } const lv=Math.round(s/c); for(let x=t.x-9;x<=t.x+9;x++) g.h[x]=lv; });
  g.wind=rng(21)-10; g.turn=(g.round-1)%n; g.phase="aim"; g.busyUntil=0; g.note=""; g.n++; say(g,"Round "+g.round+" of "+g.opts.rounds+"."); return true;
}
const ground=(g,x)=>g.h[Math.max(0,Math.min(W-1,Math.floor(x)))];
const tankY=(g,t)=>g.h[t.x];
/* fly one projectile from (x,y) with velocity (vx,vy) until it lands; sampled path for the screens */
function flight(g,x,y,vx,vy,wind,mirv,skip){
  const path=[[x,y]]; let i=0;
  for(;i<5000;i++){
    vx+=wind*WINDK; vy-=G0; x+=vx; y+=vy; if(i%2===0) path.push([x,y]);
    if(mirv&&vy<=0) return {path,x,y,vx,vy,split:true};
    if(x<0||x>=W) return {path,x,y,out:true};
    if(y<=ground(g,x)) return {path,x,y:ground(g,x),hit:"ground"};
    if(y>600||y<-50) return {path,x,y,out:true};
    for(const t of g.t) if(t.alive&&!(skip===t&&i<8)&&Math.abs(x-t.x)<=8&&y<=tankY(g,t)+9&&y>=tankY(g,t)-3) return {path,x,y,hit:"tank",who:t};
  }
  return {path,x,y,out:true};
}
const launch=(t,angle,power)=>{ const a=angle*Math.PI/180, v=power*0.051; return {x:t.x+Math.cos(a)*10,y:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v,a}; };
function crater(g,x,y,r,dirt){
  for(let dx=-r;dx<=r;dx++){ const col=Math.round(x)+dx; if(col<0||col>=W) continue; const s=Math.sqrt(r*r-dx*dx), bottom=y-s, top=y+s;
    if(dirt){ if(g.h[col]>=bottom&&g.h[col]<top) g.h[col]=Math.min(H-20,Math.round(top)); }
    else if(g.h[col]>bottom) g.h[col]=g.h[col]>top?Math.round(g.h[col]-2*s):Math.max(0,Math.floor(bottom)); }
}
function explode(g,by,x,y,w){
  const wp=WEAPONS[w], dealt=[]; 
  for(const t of g.t){ if(!t.alive) continue; const d=Math.hypot(x-t.x,y-(tankY(g,t)+4)); if(d>=wp.r+10||!wp.dmg) continue;
    let raw=wp.dmg*(1-d/(wp.r+10)); if(d<6) raw=wp.dmg; const ab=Math.min(t.shield,raw); t.shield=Math.round((t.shield-ab)*10)/10; raw-=ab; dealt.push([t,Math.max(0,raw)]); }
  const before=g.t.map(t=>tankY(g,t)); crater(g,x,y,wp.r,w==="dirt");
  for(const [t,raw] of dealt){ const dmg=Math.min(t.hp,Math.round(raw)); t.hp-=dmg; if(t!==by) by.cash+=dmg*20; if(t.hp<=0){ t.alive=false; if(t!==by) by.cash+=500; say(g,t.name+" is destroyed"+(t===by?" by their own shot!":" by "+by.name+".")); } }
  g.t.forEach((t,i)=>{ if(!t.alive) return; const drop=before[i]-tankY(g,t); if(drop>14){ const fd=Math.min(t.hp-1,Math.round((drop-14)*.8)); if(fd>0) t.hp-=fd; } if(tankY(g,t)>before[i]+0) {} });
  return dealt.length;
}
G.fire=(g,seat,angle,power,w,now)=>{
  const t=g.t[seat]; if(g.phase!=="aim"||g.turn!==seat||!t||!t.alive||now<g.busyUntil) return false;
  angle=Math.round(+angle); power=Math.round(+power); if(!(angle>=0&&angle<=180&&power>=1&&power<=100)||!WEAPONS[w]) return false;
  if(w!=="missile"){ if(!t.ammo[w]) return false; t.ammo[w]--; } t.angle=angle; t.power=power; t.weapon=w;
  const pre={h:g.h.slice(),t:g.t.map(q=>({x:q.x,hp:q.hp,alive:q.alive,shield:q.shield}))};
  const L=launch(t,angle,power); L.y=tankY(g,t)+6+Math.sin(L.a)*10;
  const paths=[], booms=[]; let off=0;
  const land=(res,t0)=>{ paths.push({p:res.path,t0}); if(!res.out) booms.push({x:res.x,y:res.y,r:WEAPONS[w].r,w,at:t0+res.path.length}); return res; };
  const first=flight(g,L.x,L.y,L.vx,L.vy,g.wind,w==="mirv",t);
  if(first.split){ paths.push({p:first.path,t0:0}); const t0=first.path.length;
    for(const dv of [-1.2,-.6,0,.6,1.2]) land(flight(g,first.x,first.y,first.vx+dv,first.vy,g.wind,false,null),t0); }
  else land(first,0);
  const bw=w==="mirv"?"missile":w; let hits=0; booms.sort((a,b)=>a.at-b.at);
  for(const b of booms){ hits+=explode(g,t,b.x,b.y,bw); b.w=bw; }
  const total=Math.max(...paths.map(p=>p.t0+p.p.length))+30; g.shotN++; g.shot={n:g.shotN,by:seat,weapon:w,paths,booms,pre,total};
  g.busyUntil=now+total*1000/45+900;
  say(g,t.name+" fires the "+WEAPONS[w].name.toLowerCase()+(hits?"":": a miss")+"."); g.wind=Math.max(-10,Math.min(10,g.wind+rng3()));
  const alive=g.t.filter(q=>q.alive);
  if(alive.length<=1){ endRound(g,alive[0]||null); } else { let k=g.turn; do{ k=(k+1)%g.t.length; }while(!g.t[k].alive); g.turn=k; }
  g.n++; return true;
};
const rng3=()=>rnd(5)-2;
function endRound(g,w){
  if(w){ w.wins++; w.cash+=1000; g.note=w.name+" wins round "+g.round+"."; } else g.note="Round "+g.round+": everyone was destroyed.";
  say(g,g.note);
  if(g.round>=g.opts.rounds){ g.phase="done"; const top=g.t.reduce((a,b)=>b.wins>a.wins||(b.wins===a.wins&&b.cash>a.cash)?b:a); g.note=top.name+" wins the game with "+top.wins+" round"+(top.wins===1?"":"s")+"!"; }
  else openShop(g,rnd,g.note+" Spend your money, then ready up.");
}
/* the computer: try a grid of angles and powers, keep the one landing closest to the target, then add error by level */
G.think=(g,rng,now)=>{
  if(g.phase!=="aim"||now<g.busyUntil) return false; const seat=g.turn, t=g.t[seat]; if(!isCpu(t.id)) return false;
  const foes=g.t.filter(q=>q.alive&&q!==t); if(!foes.length) return false;
  const tgt=foes.reduce((a,b)=>Math.abs(b.x-t.x)+b.hp<Math.abs(a.x-t.x)+a.hp?b:a);
  let best=null;
  for(let a=0;a<=180;a+=3) for(let p=8;p<=100;p+=4){ const L=launch(t,a,p); const r=flight(g,L.x,tankY(g,t)+6+Math.sin(L.a)*10,L.vx,L.vy,g.wind,false,t);
    if(r.out) continue; const d=Math.hypot(r.x-tgt.x,r.y-(tankY(g,tgt)+4)), self=Math.hypot(r.x-t.x,r.y-tankY(g,t)); if(self<28) continue; if(!best||d<best.d) best={a,p,d}; }
  if(!best) best={a:t.x<tgt.x?45:135,p:60,d:99};
  const sd=[0,9,3.5,1][g.opts.level]||3.5, sp=[0,.1,.04,.012][g.opts.level]||.04, gs=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.6;
  const angle=Math.max(1,Math.min(179,Math.round(best.a+gs()*sd))), power=Math.max(5,Math.min(100,Math.round(best.p*(1+gs()*sp))));
  const dist=Math.abs(tgt.x-t.x); let w="missile";
  if(t.ammo.nuke&&dist>90&&tgt.hp>40) w="nuke"; else if(t.ammo.mirv&&dist>120) w="mirv"; else if(t.ammo.big&&(dist>40)) w="big";
  return G.fire(g,seat,angle,power,w,now);
};
G.takeOver=(g,seat)=>{ const t=g.t[seat]; if(!t||isCpu(t.id)) return false; t.id="cpu-"+seat; t.name+=" (computer)"; g.n++; return true; };
(root.Games=root.Games||{}).tanks=G;
})(typeof window!=="undefined"?window:globalThis);
