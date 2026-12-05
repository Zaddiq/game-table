"use strict";
/* Grid Command at the table: the tablet only hears what everyone would hear; each phone has its own lights. */
(function(root){
const G=root.Games.grid;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const rnd=n=>root.Cards.randInt(n);
function command(t,id,c,people){
  const g=t.game;
  if(c.n!==g.n||!people.some(p=>p.id===id)) return false;
  if(c.a==="start") return G.start(g,people,rnd);
  if(c.a==="level"||c.a==="players") return G.setup(g,c,Math.min(4,people.length));
  return G.act(g,id,c,rnd);
}
const main={label:t=>t.game.phase==="done"?"Play again":"Start the game",quiet:true,
  onPhone:()=>true,
  can:(t,people)=>t.game.phase!=="playing"&&people.length>0,run:(t,people)=>G.start(t.game,people,rnd),auto:()=>false};
const skip={label:"Let the computer take this ship",confirm:"Hand this player's ship to the computer?",
  can:t=>t.game.phase==="playing"&&!G.isCpu(t.game.players[t.game.turn].id),run:t=>G.takeOver(t.game)};
function view(t,people){
  const g=t.game, p=g.phase==="playing"?g.players[g.turn]:null, w=g.players.findIndex(q=>q.id===g.winner);
  return {game:"grid",n:g.n,phase:g.phase,level:g.opts.level,count:G.shipCount(g,Math.min(4,people.length)),
    ships:g.players.map(q=>({id:q.id,name:q.name,out:q.energy<=0})),
    turn:p?p.id:null,num:p?g.turn+1:0,won:g.phase==="done"?w+1:0,winner:g.winner,fx:g.fx,seats:people.map(q=>({id:q.id,name:q.name}))};
}
function privateView(t,id){
  const g=t.game, i=g.players.findIndex(q=>q.id===id), p=g.players[i]; if(!p) return {n:g.n,in:false};
  const mine=g.phase==="playing"&&g.turn===i, alive=p.energy>0;
  /* after your turn you keep what you saw when you finished; once you are hit, only your own ship */
  const alone={combat:G.levelOf(t.game.opts.level)==="basic"||p.stations,me:null,lit:[],sector:p.sector}; alone.me=alone.combat?p.cell:p.sector;
  return {n:g.n,in:true,num:i+1,energy:Math.max(0,p.energy),alive,mine,turns:p.turns,moves:p.moves,fx:p.fx,
    after:alive?p.after||alone:null,now:alive&&mine?G.lights(g,p):null,scan:mine&&p.scan?{sector:p.scan.sector,s:g.seq}:null,
    red:alive&&mine&&G.redAlert(g,p),near:alive&&mine&&G.nearAlert(g,p),can:mine?G.can(g,p):null};
}
/* ---- the handheld itself: lights, two digits and seventeen keys ---- */
function unit(d){
  const L=d.lights; let h='<div class="gridcmd'+(d.victory?" victory":"")+'" data-state="'+d.state+'"><div class="leds">';
  for(let i=0;i<16;i++){ const me=L&&L.me===i, on=L&&L.lit.includes(i);
    h+='<span id="led'+i+'" class="led'+(me?" me":on?" on":"")+'" style="--i:'+((i>>2)+i%4)+'" role="img" aria-label="'+G.cellName(i)+(me?" your ship":on?" lit":"")+'"></span>'; }
  h+='</div><div class="dash"><span id="alert" class="lamp'+(d.red?" hot":d.near?" warn":"")+'">ALERT</span><span class="num'+(d.flash?" flash":"")+'" id="energy" aria-label="readout">'+(d.digits===null?"&nbsp;&nbsp;":String(d.digits).padStart(2,"0"))+'</span><span id="combat" class="lamp'+(L&&L.combat?" hot":"")+'">COMBAT</span></div><div class="keys">';
  const k=(id,label,colour,place,x,aria)=>'<button id="'+id+'" class="key '+colour+(x&&x.sel?" sel":"")+'" style="grid-area:'+place+'"'+(aria?' aria-label="'+aria+'"':"")+" "+(x&&x.cmd?cmd(x.cmd):x&&x.ui?'data-key="'+x.ui+'"':"disabled")+'>'+label+'</button>';
  const K=d.keys;
  h+=k("scanstar","POWER","yellow","1/1",K.scanstar)+k("scanship","ENEMY","yellow","1/2",K.scanship)+
    k("evade","EM","green","1/4",K.evade)+k("stations","BS","green","1/5",K.stations)+k("screenup","SCR","green","1/6",K.screenup)+
    k("basic","BASIC","blue","2/1",K.basic)+k("inter","INTER","blue","2/2",K.inter)+
    k("startturn","START<br>TURN","red","2/3",K.start)+k("endturn","END<br>TURN","red","2/4",K.end)+
    k("mode-move","MOVE","red","2/5",K.move)+k("mode-fire","FIRE","red","2/6",K.fire)+
    k("adv","ADV","blue","3/1",K.adv)+k("players","P#","blue","3/2",K.players)+
    ["left","up","right","down"].map((dir,i)=>k("go-"+dir,"◀▲▶▼"[i],"red","3/"+(3+i),K[dir],dir)).join("");
  return h+'</div></div>';
}
function phoneHtml(v,id,ui,mine){
  const here=v.seats.some(s=>s.id===id), d={lights:null,digits:null,flash:false,keys:{},state:"dark"}, K=d.keys, n=v.n;
  const setupKeys=()=>{ if(!here) return;
    ["basic","inter","adv"].forEach((key,i)=>K[key]={cmd:{a:"level",v:i+1,n},sel:v.level===i+1});
    K.players={cmd:{a:"players",n}}; K.start={cmd:{a:"start",n}}; };
  if(v.phase==="waiting"){ d.state="setup"; d.digits=v.count; d.flash=true; setupKeys(); return unit(d); }
  const me=mine&&mine.in?mine:null, fresh=me&&me.n===v.n;
  const result=me&&me.moves>0&&ui.ended!==me.moves;
  if(v.phase==="done"&&!result){ d.state="victory"; d.victory=true; d.digits=v.won; d.flash=true; setupKeys(); return unit(d); }
  if(!me) return unit(d);
  if(result){ d.state="result"; d.lights=me.after; d.digits=me.energy; d.flash=true; K.end={ui:"end"}; return unit(d); }
  if(!me.alive){ d.digits=0; return unit(d); }
  if(!me.mine||v.phase!=="playing") return unit(d);
  if(ui.turns!==me.turns){ d.state="call"; d.digits=me.num; d.flash=true; K.start={ui:"start"}; return unit(d); }
  if(ui.modeTurn!==me.turns){ ui.modeTurn=me.turns; ui.mode=null; }
  const c=me.can; d.state="turn"; d.lights=me.now; d.digits=me.energy; d.red=me.red; d.near=me.near;
  if(!fresh) return unit(d);
  if(c.stations){ K.stations={cmd:{a:"stations",n}}; if(c.evade) K.evade={cmd:{a:"evade",n}}; return unit(d); }
  if(c.scan){ K.scanship={cmd:{a:"scan",what:"ship",n}}; K.scanstar={cmd:{a:"scan",what:"star",n}}; }
  if(c.screen) K.screenup={cmd:{a:"screen",n}};
  const mode=ui.mode==="fire"&&!c.fire.length?null:ui.mode;
  if(c.move.length) K.move={ui:"move",sel:mode==="move"};
  if(c.fire.length) K.fire={ui:"fire",sel:mode==="fire"};
  if(mode) for(const dir of c[mode]) K[dir]={cmd:{a:mode,dir,n}};
  return unit(d);
}
function tap(d,ui){
  root.Sfx.play("key");
  if(d.key==="start") ui.turns=ui.mine&&ui.mine.turns;
  else if(d.key==="end"){ ui.ended=ui.mine&&ui.mine.moves; root.Sfx.play("end"); }
  else if(d.key) ui.mode=d.key;
}
/* crosshairs wander, then settle on what was scanned for a few seconds */
let sweep=null;
function crosshairs(el,target){
  clearInterval(sweep); let tick=0;
  sweep=setInterval(()=>{ tick++;
    const spot=tick<12?(tick*7)%16:target, done=tick>=60;
    el.querySelectorAll(".led").forEach((led,i)=>{ led.classList.toggle("cross",!done&&((i>>2)===(spot>>2)||i%4===spot%4)); led.classList.toggle("target",!done&&tick>=12&&i===target); });
    if(done) clearInterval(sweep); },110);
}
function drawn(v,id,ui,mine,el){
  const play=root.Sfx.play;
  if(!el){ if(v.fx&&ui.loud!==undefined&&v.fx.s!==ui.loud) v.fx.k.forEach(play); ui.loud=v.fx?v.fx.s:0; return; }
  const me=mine&&mine.in?mine:null; ui.mine=me;
  const box=el.querySelector(".gridcmd"); if(!box) return;
  const state=box.dataset.state, seq=me&&me.fx?me.fx.s:0;
  if(ui.heard===undefined) ui.heard=seq;
  if(seq!==ui.heard){ ui.heard=seq;
    if(seq){ me.fx.k.forEach(play);
      if(me.fx.k.includes("boom")){ ui.blast=Date.now()+900; setTimeout(()=>{ const b=el.querySelector(".gridcmd"); if(b) b.classList.remove("blast"); },950); }
      if(me.fx.k.includes("scan")&&me.scan) crosshairs(el,me.scan.sector); } }
  if(ui.blast>Date.now()) box.classList.add("blast");
  const call=state+":"+(me?me.turns:0);
  if(call!==ui.call){ ui.call=call;
    if(state==="call") play("turn");
    if(state==="turn"&&me.red) play("alert"); else if(state==="turn"&&me.near) play("near"); }
  /* ten seconds after your move the lights put themselves out */
  if(state==="result"&&ui.timing!==me.moves){ ui.timing=me.moves; const moves=me.moves;
    setTimeout(()=>{ const b=el.querySelector("#endturn"); if(b&&!b.disabled&&ui.mine&&ui.mine.moves===moves) b.click(); },10000); }
}
function tableHtml(v){
  const list=v.phase==="waiting"?v.seats.map((s,i)=>({name:s.name,id:s.id})):v.ships;
  return '<p class="roster">'+list.map((s,i)=>'<span class="'+(s.out?"out":s.id===v.turn?"turn":v.winner===s.id&&v.phase==="done"?"turn":"")+'"><b>'+(i+1)+'</b> '+esc(s.name)+'</span>').join("")+'</p>';
}
const status=()=>"";
G.table={newGame:old=>old&&old.v===1&&old.players&&old.planets&&old.opts.ships!==undefined?old:G.newGame(),command,main,skip,view,privateView,tableHtml,status,phoneHtml,tap,drawn,
  autoLabel:null,next:"game",bot:t=>G.think(t.game,rnd),botsAlways:true,botDelay:()=>2600,
  options:[{key:"level",label:"Level",choices:[["1","basic (10 energy)"],["2","intermediate (20)"],["3","advanced (40)"]]},{key:"orbit",label:"Power-up",choices:[["1","learnable habit (one player only)"],["2","always random"]]}],
  leave:()=>true};
})(typeof window!=="undefined"?window:globalThis);
