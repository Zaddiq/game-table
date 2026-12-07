"use strict";
/* Tank Duel screens: a canvas battlefield, angle and power buttons, weapon chips, a shop between rounds. */
(function(root){
const G=root.Games.tanks, {W,H,WEAPONS,SHIELD,COLORS}=G;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'", rnd=n=>root.Cards.randInt(n);
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const T={}, SPS=45;
T.command=(t,id,c,people)=>{ const g=t.game, here=people.slice(0,4).some(p=>p.id===id); if(!here||c.n!==g.n) return false;
  if(c.a==="start") return G.start(g,people.slice(0,4),rnd);
  const s=g.t.findIndex(p=>p.id===id); if(s<0) return false;
  if(c.a==="fire") return G.fire(g,s,c.angle,c.power,c.w,Date.now());
  if(c.a==="buy") return G.buy(g,id,c.w);
  if(c.a==="ready") return G.ready(g,id,rnd); return false; };
T.main={label:t=>t.game.phase==="done"?"Play again":"Start the battle",quiet:true,onPhone:()=>true,can:(t,people)=>(t.game.phase==="waiting"||t.game.phase==="done")&&people.length>0,run:(t,people)=>G.start(t.game,people.slice(0,4),rnd),auto:()=>false};
T.skip={label:"Let the computer take this turn's seat",confirm:"Hand this player's tank to the computer?",can:t=>t.game.phase==="aim"&&!isCpu(t.game.t[t.game.turn].id),run:t=>G.takeOver(t.game,t.game.turn)};
T.view=(t,people)=>{ const g=t.game;
  return {game:"tanks",n:g.n,phase:g.phase,rounds:g.opts.rounds,round:g.round,turn:g.turn,wind:g.wind,note:g.note,log:g.log,h:g.h,ready:g.ready,
    t:g.t.map(q=>({id:q.id,name:q.name,x:q.x,hp:q.hp,alive:q.alive,cash:q.cash,wins:q.wins,shield:Math.round(q.shield),ammo:q.ammo,angle:q.angle,power:q.power,weapon:q.weapon})),
    shot:g.shot,seats:people.slice(0,4).map(p=>({id:p.id,name:p.name})),cpus:g.opts.cpus}; };
T.privateView=()=>({});
/* animation clock: a shot seen for the first time plays; one already on screen at load is shown finished */
let began={n:-1,at:0}, seen=false;
const clock=v=>{ const n=v.shot?v.shot.n:0; if(began.n!==n){ began={n,at:seen?Date.now():-1e12}; } seen=true; return Date.now()-began.at; };
function paint(cv,v,e){
  const c=cv.getContext("2d"), s=v.shot, f=e*SPS/1000, post=!s||f>=Math.min(...s.booms.map(b=>b.at),s.total);
  const hs=post||!s?v.h:s.pre.h, tk=post||!s?v.t:v.t.map((q,i)=>Object.assign({},q,s.pre.t[i]));
  const gr=c.createLinearGradient(0,0,0,H); gr.addColorStop(0,"#1c2a52"); gr.addColorStop(1,"#6fa7d8"); c.fillStyle=gr; c.fillRect(0,0,W,H);
  c.fillStyle="#5a7a3a"; c.beginPath(); c.moveTo(0,H); for(let x=0;x<W;x++) c.lineTo(x,H-hs[x]); c.lineTo(W,H); c.fill();
  c.fillStyle="#7a5a3a"; c.beginPath(); c.moveTo(0,H); for(let x=0;x<W;x++) c.lineTo(x,H-hs[x]+5); c.lineTo(W,H); c.fill();
  tk.forEach((q,i)=>{ if(!q.alive) return; const y=H-hs[q.x], col=COLORS[i%4]; c.fillStyle=col; c.fillRect(q.x-7,y-6,14,6); c.beginPath(); c.arc(q.x,y-6,5,Math.PI,0); c.fill();
    const src=v.t[i], a=(src.angle||45)*Math.PI/180; c.strokeStyle=col; c.lineWidth=2; c.beginPath(); c.moveTo(q.x,y-8); c.lineTo(q.x+Math.cos(a)*11,y-8-Math.sin(a)*11); c.stroke();
    if(q.shield>0){ c.strokeStyle="rgba(120,220,255,.8)"; c.lineWidth=1.5; c.beginPath(); c.arc(q.x,y-5,11,0,Math.PI*2); c.stroke(); }
    if(v.phase==="aim"&&v.turn===i){ c.fillStyle="#fff"; c.beginPath(); c.moveTo(q.x,y-26); c.lineTo(q.x-4,y-32); c.lineTo(q.x+4,y-32); c.fill(); } });
  if(s&&f<s.total) for(const p of s.paths){ const k=Math.floor(f-p.t0); if(k>=0&&k<p.p.length){ const q=p.p[k]; c.fillStyle="#fff"; c.fillRect(q[0]-1.5,H-q[1]-1.5,3,3); c.strokeStyle="rgba(255,255,255,.35)"; c.lineWidth=1; c.beginPath(); p.p.slice(Math.max(0,k-12),k+1).forEach((r,j)=>j?c.lineTo(r[0],H-r[1]):c.moveTo(r[0],H-r[1])); c.stroke(); } }
  if(s) for(const b of s.booms){ const k=f-b.at; if(k>=0&&k<14){ const r=b.r*Math.min(1,(k+2)/8); c.fillStyle="rgba(255,"+Math.round(220-k*12)+",60,"+(1-k/14)+")"; c.beginPath(); c.arc(b.x,H-b.y,r,0,Math.PI*2); c.fill(); } }
  return !s||f<s.total+16;
}
function drawn(v){
  if(v.phase==="waiting"||!v.h.length) return;
  document.querySelectorAll("canvas.tk").forEach(cv=>{ const e=clock(v), mine=cv; if(cv.dataset.on==="1") return; cv.dataset.on="1";
    const loop=()=>{ if(!cv.isConnected) return; const more=paint(cv,v,Date.now()-began.at); if(more) requestAnimationFrame(loop); }; loop(); });
}
const field=v=>'<canvas class="tk" id="field" width="'+W+'" height="'+H+'" data-s="'+v.n+'" role="img" aria-label="battlefield"></canvas>';
const hpbar=v=>'<div class="tkbar">'+v.t.map((q,i)=>'<span class="'+(q.alive?"":"dead")+(v.phase==="aim"&&v.turn===i?" turn":"")+'" style="border-color:'+COLORS[i%4]+'"><b>'+esc(q.name)+'</b> '+(q.alive?q.hp+(q.shield?"+"+q.shield:""):"out")+' · '+q.wins+'W · $'+q.cash+'</span>').join("")+'</div>';
const windTxt=w=>"Wind "+(w===0?"calm":(w<0?"← ":"→ ")+Math.abs(w));
const logbox=v=>'<ul class="shiplog" id="log">'+v.log.slice(-3).map(l=>"<li>"+esc(l)+"</li>").join("")+'</ul>';
function shop(v,id,me){
  const q=v.t[me]; let h='<div class="tkshop"><p>Cash <b id="cash">$'+q.cash+'</b> · '+(v.round?"Round "+v.round+" done":"Before round 1")+'</p>';
  const items=[["shield","Shield (+"+SHIELD.hp+")",SHIELD.price,q.shield?q.shield+" on":""]].concat(Object.keys(WEAPONS).filter(k=>k!=="missile").map(k=>[k,WEAPONS[k].name,WEAPONS[k].price,q.ammo[k]?"×"+q.ammo[k]:""]));
  const done=v.ready[id];
  items.forEach(it=>{ h+='<button id="buy-'+it[0]+'" class="plain" '+(!done&&q.cash>=it[2]?cmd({a:"buy",w:it[0],n:v.n}):"disabled")+'>'+it[1]+' $'+it[2]+' '+it[3]+'</button>'; });
  return h+'<button id="ready" class="wide" '+(done?"disabled":cmd({a:"ready",n:v.n}))+'>'+(done?"Waiting for others":"Ready")+'</button></div>';
}
T.phoneHtml=(v,id,ui)=>{
  const me=v.t.findIndex(p=>p.id===id), here=v.seats.some(s=>s.id===id);
  if(v.phase==="waiting") return '<h1 id="status">Tank Duel</h1><p class="dim">Set angle and power, fire, and watch the wind. Shots dig craters. Win rounds, earn money for damage, buy bigger weapons.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the battle</button>':"");
  if(ui.rd!==v.round&&me>=0){ ui.rd=v.round; ui.angle=v.t[me].angle; ui.power=v.t[me].power; ui.w="missile"; }
  if(v.phase==="shop") return '<h1 id="status" class="tight">'+(v.note?esc(v.note):"Shop")+'</h1>'+(me>=0?shop(v,id,me):"<p>Watching.</p>")+hpbar(v);
  const my=me>=0&&v.phase==="aim"&&v.turn===me&&v.t[me].alive;
  const title=v.phase==="done"?esc(v.note):my?"Your shot":esc(v.t[v.turn].name)+" is aiming";
  let h='<h1 id="status" class="tight">'+title+'</h1>'+field(v)+'<p class="tkinfo" id="wind">'+windTxt(v.wind)+' · Round '+v.round+'/'+v.rounds+'</p>'+hpbar(v);
  if(v.phase==="done"){ if(here) h+='<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Play again</button>'; return h; }
  if(me<0) return h;
  const ad=(k,l,d)=>'<button class="plain adj" id="'+k+(d<0?"m":"p")+Math.abs(d)+'" data-adj="'+k+':'+d+'">'+l+'</button>';
  const row=(k,name,val)=>'<div class="tkrow"><span>'+name+' <b id="'+k+'v">'+val+'</b></span>'+ad(k,"−5",-5)+ad(k,"−1",-1)+ad(k,"+1",1)+ad(k,"+5",5)+'</div>';
  const q=v.t[me];
  h+=row("angle","Angle",ui.angle)+row("power","Power",ui.power)+'<div class="tkw">'+["missile","big","nuke","mirv","dirt"].map(k=>{ const n=k==="missile"?"∞":q.ammo[k]; return '<button id="wp-'+k+'" class="'+(ui.w===k?"":"plain")+'" '+(k==="missile"||q.ammo[k]?'data-wp="'+k+'"':"disabled")+'>'+WEAPONS[k].name.replace("Big missile","Big").replace("Baby nuke","Nuke")+' '+n+'</button>'; }).join("")+'</div>';
  return h+'<button id="fire" class="wide" '+(my?cmd({a:"fire",angle:ui.angle,power:ui.power,w:ui.w,n:v.n}):"disabled")+'>'+(my?"FIRE!":"Wait for your turn")+'</button>';
};
T.tap=(d,ui)=>{ if(d.adj){ const [k,s]=d.adj.split(":"); const lim=k==="angle"?[0,180]:[1,100]; ui[k]=Math.max(lim[0],Math.min(lim[1],ui[k]+(+s))); } else if(d.wp) ui.w=d.wp; };
T.drawn=drawn;
T.tableHtml=v=>{ if(v.phase==="waiting") return '<p>Tank Duel for 1 to 4 players, with computer tanks. Join on a phone and aim from there.</p>';
  if(v.phase==="shop") return '<h2>'+esc(v.note)+'</h2>'+hpbar(v);
  return field(v)+'<p class="tkinfo">'+windTxt(v.wind)+' · Round '+v.round+'/'+v.rounds+'</p>'+hpbar(v)+logbox(v); };
T.status=(t,v)=>v.phase==="aim"?(v.t[v.turn]||{}).name+" to fire.":v.phase==="done"?v.note:"";
T.autoLabel=null; T.next="battle"; T.leave=()=>true; T.botsAlways=true;
T.botDelay=t=>Math.max(1000,t.game.busyUntil-Date.now()+900); T.bot=t=>G.think(t.game,rnd,Date.now());
T.newGame=old=>old&&old.v===1&&old.t&&old.opts?old:G.newGame();
T.options=[{key:"cpus",label:"Computer tanks",choices:[["0","none"],["1","1"],["2","2"],["3","3"]]},{key:"rounds",label:"Rounds",choices:[["3","3"],["5","5"],["10","10"]]},{key:"level",label:"Computer skill",choices:[["1","Easy"],["2","Medium"],["3","Hard"]]}];
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
