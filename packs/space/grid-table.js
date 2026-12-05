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
  return G.act(g,id,c,rnd);
}
const main={label:t=>t.game.phase==="done"?"Play again":"Start the game",quiet:true,
  onPhone:()=>true,
  can:(t,people)=>t.game.phase!=="playing"&&people.length>0,run:(t,people)=>G.start(t.game,people,rnd),auto:()=>false};
const skip={label:"Let the computer take this ship",confirm:"Hand this player's ship to the computer?",
  can:t=>t.game.phase==="playing"&&!G.isCpu(t.game.players[t.game.turn].id),run:t=>G.takeOver(t.game)};
function view(t,people){
  const g=t.game, p=g.phase==="playing"?g.players[g.turn]:null;
  return {game:"grid",n:g.n,phase:g.phase,level:g.level,next:G.levelOf(g.opts.level),ships:g.players.map(q=>({id:q.id,name:q.name,out:q.energy<=0,energy:g.phase==="done"?Math.max(0,q.energy):null})),
    turn:p?p.id:null,who:p?p.name:"",log:g.log,winner:g.winner,seats:people.map(q=>({id:q.id,name:q.name}))};
}
function privateView(t,id){
  const g=t.game, p=g.players.find(q=>q.id===id); if(!p) return {n:g.n,in:false};
  const mine=g.phase==="playing"&&g.players[g.turn]===p, alive=p.energy>0;
  /* off turn you keep what you saw when you finished; once you are hit, only your own ship */
  const seen=mine?G.lights(g,p):p.after||(G.fighting(g,p)||g.level==="basic"?{combat:true,me:p.cell,lit:[],sector:p.sector}:{combat:false,me:p.sector,lit:[],sector:p.sector});
  return {n:g.n,in:true,energy:Math.max(0,p.energy),alive,mine,lights:alive?seen:null,note:p.note,scan:mine?p.scan:null,screen:p.screen,
    red:alive&&mine&&G.redAlert(g,p),near:alive&&mine&&G.nearAlert(g,p),can:mine?G.can(g,p):null};
}
function board(m){
  const L=m.lights; let h='<div class="gridcmd"><div class="leds"><i class="corner"></i>'+[1,2,3,4].map(n=>"<b>"+n+"</b>").join("");
  for(let i=0;i<16;i++){ if(i%4===0) h+="<b>"+"ABCD"[i>>2]+"</b>";
    const me=L&&L.me===i, on=L&&L.lit.includes(i), mark=m.scan&&m.scan.sector===i;
    h+='<span id="led'+i+'" class="led'+(me?" me":on?" on":"")+(mark?" scan":"")+'" role="img" aria-label="'+G.cellName(i)+(me?" your ship":on?" lit":mark?" scan mark":"")+'"></span>'; }
  return h+'</div><div class="dash"><span class="lamp'+(m.red?" hot":m.near?" warn":"")+'">'+(m.red?"RED ALERT":"ALERT")+'</span><span class="num" id="energy" aria-label="energy">'+String(m.energy).padStart(2,"0")+'</span><span class="lamp'+(L&&L.combat?" hot":"")+'">COMBAT</span></div></div>';
}
const head=text=>'<h1 id="status" role="status" class="tight">'+text+'</h1>';
const news=v=>'<ul class="shiplog">'+v.log.slice(-3).map(l=>"<li>"+esc(l)+"</li>").join("")+'</ul>';
const roster=v=>'<p class="roster">'+v.ships.map(s=>'<span class="'+(s.out?"out":s.id===v.turn?"turn":"")+'">'+esc(s.name)+(s.energy!==null?" · "+s.energy:"")+'</span>').join("")+'</p>';
function tableHtml(v){
  if(v.phase==="waiting") return '<p>Join on your phones. Every ship\'s lights show only on its own phone.</p><p class="dim">Level: '+G.LEVELS[v.next].name+' (change it in the table settings).</p>';
  return roster(v)+news(v)+'<p class="dim">'+G.LEVELS[v.level].name+' level. No peeking at the other phones.</p>';
}
function status(t,v){ if(v.phase==="waiting") return ""; if(v.phase==="done") return v.log[v.log.length-1]; return v.who==="You"?"Your turn.":v.who+"'s turn."; }
function phoneHtml(v,id,ui,mine){
  const here=v.seats.some(s=>s.id===id), startBtn=here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>'+(v.phase==="done"?"Play again":"Start the game")+'</button>':"";
  if(v.phase==="waiting") return head("Grid Command")+'<p>'+v.seats.map(s=>esc(s.name)).join(", ")+' ready. Up to 4 ships; the computer flies against a lone player.</p><p class="dim">'+G.LEVELS[v.next].name+' level.</p>'+startBtn;
  const ship=v.ships.find(s=>s.id===id);
  if(v.phase==="done") return head(v.winner===id?"You win!":esc(v.ships.find(s=>s.id===v.winner).name)+" wins")+roster(v)+news(v)+startBtn;
  if(!ship) return head("Watching")+roster(v)+news(v);
  if(!mine||mine.n!==v.n||!mine.in) return head("…");
  if(ui.ng!==v.n){ ui.ng=v.n; ui.fire=false; }
  const c=mine.can, turn=mine.mine;
  let h=head(!mine.alive?"Your ship is gone":turn?"Your turn":esc(v.who)+"'s turn")+board(mine);
  const where=mine.lights?(mine.lights.combat?"Sector "+G.cellName(mine.lights.sector)+", close up":"Galaxy: you are in "+G.cellName(mine.lights.me)):"";
  const lines=mine.note.concat(mine.scan?[(mine.scan.what==="star"?"Power-up":"Nearest ship")+" scanned in sector "+G.cellName(mine.scan.sector)+"."]:[]);
  h+='<p class="where">'+where+'</p>'+(lines.length?'<p id="news">'+lines.map(esc).join(" ")+'</p>':"");
  if(!turn) return h+news(v);
  if(c.stations) return h+'<div class="two"><button id="stations" '+cmd({a:"stations",n:v.n})+'>Battle stations</button><button id="evade" '+(c.evade?cmd({a:"evade",n:v.n}):"disabled")+'>Evade (2)</button></div>'+news(v);
  const firing=ui.fire&&c.fire.length, dirs=firing?c.fire:c.move;
  const arrow=(d,s)=>'<button id="go-'+d+'" class="pad '+d+(firing?" firing":"")+'" aria-label="'+(firing?"Fire ":"Move ")+d+'" '+(dirs.includes(d)?cmd({a:firing?"fire":"move",dir:d,n:v.n}):"disabled")+'>'+s+'</button>';
  const fight=mine.lights.combat;
  h+='<div class="controls"><div class="dpad">'+arrow("up","▲")+arrow("left","◀")+'<span class="hub">'+(firing?"FIRE":"MOVE")+'</span>'+arrow("right","▶")+arrow("down","▼")+'</div><div class="side">';
  if(fight) h+='<button id="mode-move" class="'+(firing?"plain":"")+'" data-fire="0">Move</button><button id="mode-fire" class="'+(firing?"":"plain")+'" '+(c.fire.length?'data-fire="1"':"disabled")+'>Fire (1)</button>';
  else h+='<p class="dim">A move costs 1.</p>';
  if(v.level==="adv") h+=fight?'<button id="screenup" class="plain" '+(c.screen?cmd({a:"screen",n:v.n}):"disabled")+'>Screen up (1)</button>':
    '<button id="scanship" class="plain" '+(c.scan?cmd({a:"scan",what:"ship",n:v.n}):"disabled")+'>Scan ships (1)</button><button id="scanstar" class="plain" '+(c.scan?cmd({a:"scan",what:"star",n:v.n}):"disabled")+'>Scan power-up (1)</button>';
  return h+'</div></div>'+news(v)+'<p class="dim">Blinking is you. Steady lights are planets or ships.</p>';
}
function tap(d,ui){ if(d.fire!==undefined) ui.fire=d.fire==="1"; }
G.table={newGame:old=>old&&old.v===1&&old.players&&old.planets?old:G.newGame(),command,main,skip,view,privateView,tableHtml,status,phoneHtml,tap,
  autoLabel:null,next:"game",bot:t=>G.think(t.game,rnd),botsAlways:true,botDelay:()=>1500,
  options:[{key:"level",label:"Level",choices:[["1","basic (10 energy)"],["2","intermediate (20)"],["3","advanced (40)"]]},{key:"cpus",label:"Computer ships",choices:[["1","1"],["2","2"],["3","3"],["0","none"]]},{key:"orbit",label:"Power-up",choices:[["1","learnable habit (one player only)"],["2","always random"]]}],
  leave:()=>true};
})(typeof window!=="undefined"?window:globalThis);
