"use strict";
/* Regular dominoes at the table. On a phone the chain would run off the screen, so it is drawn as small numbered tiles that wrap into rows,
   and the two open ends are shown large above it: you never need to read the whole chain to play. */
(function(root){
const G=root.Games.domino, F=root.Games.forty2, esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'", rnd=n=>root.Cards.randInt(n), seats=people=>people.slice(0,4);
function command(t,id,c,people){
  const g=t.game; if(!seats(people).some(p=>p.id===id)||c.n!==g.n) return false;
  if(c.a==="start") return G.start(g,seats(people),rnd);
  if(c.a==="next") return G.next(g,rnd);
  const pi=g.p.findIndex(p=>p.id===id); if(pi<0) return false;
  if(c.a==="play") return G.place(g,pi,c.d,c.side);
  if(c.a==="draw") return G.draw(g,pi);
  if(c.a==="pass") return G.pass(g,pi);
  return false;
}
const main={label:t=>t.game.phase==="over"?"Next round":t.game.phase==="done"?"New game":"Start the game",quiet:true,onPhone:(v,id)=>v.phase==="waiting"||v.p.some(p=>p.id===id),
  can:(t,people)=>t.game.phase!=="playing"&&people.length>0,run:(t,people)=>t.game.phase==="over"?G.next(t.game,rnd):G.start(t.game,seats(people),rnd),auto:t=>t.game.phase==="over"};
const skip={label:"Let the computer take this seat",confirm:"Hand this player's seat to the computer?",can:t=>t.game.phase==="playing"&&!G.isCpu(t.game.p[t.game.turn].id),run:t=>G.takeOver(t.game,t.game.turn)};
function view(t,people){ const g=t.game, o=g.opts;
  return {game:"domino",n:g.n,phase:g.phase,round:g.round,block:o.block,fives:o.fives,target:o.target,cpus:o.cpus,chain:g.chain,yard:g.yard.length,turn:g.turn===null||!g.p[g.turn]?null:g.p[g.turn].id,
    p:g.p.map(p=>({id:p.id,name:p.name,count:p.hand.length,score:p.score})),gain:g.gain,note:g.note,log:g.log,seats:seats(people).map(p=>({id:p.id,name:p.name}))}; }
function privateView(t,id){ const g=t.game, pi=g.p.findIndex(p=>p.id===id); if(pi<0) return {n:g.n,in:false};
  return {n:g.n,in:true,hand:g.p[pi].hand,moves:G.moves(g,pi),draw:G.canDraw(g,pi)}; }
const ends=v=>v.chain.length?[v.chain[0].a,v.chain[v.chain.length-1].b]:[null,null];
const chainHtml=v=>'<div class="chain" id="chain">'+v.chain.map((c,i)=>'<span class="ct'+(c.a===c.b?" dbl":"")+(i===0||i===v.chain.length-1?" end":"")+'">'+c.a+'<i></i>'+c.b+'</span>').join("")+'</div>';
const endsHtml=v=>{ const [l,r]=ends(v); return v.chain.length?'<div class="ends"><span>Left end <b id="endL">'+l+'</b></span><span>Right end <b id="endR">'+r+'</b></span></div>':""; };
const scores=v=>'<div class="score'+(v.p.length>2?" three":"")+'" style="grid-template-columns:repeat('+v.p.length+',1fr)">'+v.p.map(p=>'<span'+(v.turn===p.id?' class="turnp"':"")+'><small>'+esc(p.name)+' · '+p.count+' tiles</small><b>'+p.score+'</b>'+(v.gain&&v.gain[v.p.indexOf(p)]?'<small>+'+v.gain[v.p.indexOf(p)]+'</small>':"")+'</span>').join("")+'</div>';
const head=text=>'<h1 id="status" role="status" class="tight">'+text+'</h1>';
const rules=v=>(v.block?"Block: pass when you cannot play.":"Draw: take from the boneyard when you cannot play.")+(v.fives?" All Fives: ends adding to a multiple of 5 score.":"")+" First to "+v.target+".";
function tableHtml(v){
  if(v.phase==="waiting") return '<p>Dominoes for 2 to 4. Computers fill empty chairs.</p><p class="dim">'+v.seats.map(s=>esc(s.name)).join(", ")+'</p>';
  return '<div class="big">'+scores(v)+endsHtml(v)+chainHtml(v)+'<p class="dim">'+(v.block?"":"Boneyard: "+v.yard+" · ")+'Round '+v.round+'</p><ul class="shiplog">'+v.log.slice(-3).map(l=>"<li>"+esc(l)+"</li>").join("")+'</ul></div>'; }
function status(t,v){ if(v.phase==="waiting") return ""; if(v.phase==="over"||v.phase==="done") return v.note; const p=v.p.find(x=>x.id===v.turn); return p?p.name+" to play.":""; }
function phoneHtml(v,id,ui,mine){
  const here=v.seats.some(s=>s.id===id);
  if(v.phase==="waiting") return head("Dominoes")+'<p class="dim">'+rules(v)+'</p><p class="dim">At the table: '+v.seats.map(s=>esc(s.name)).join(", ")+'. Computers: '+(v.cpus||0)+'.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>');
  const me=v.p.findIndex(p=>p.id===id); if(me<0) return head("Watching")+scores(v)+endsHtml(v)+chainHtml(v);
  const ready=mine&&mine.in&&mine.n===v.n, hand=ready?mine.hand:[], turn=v.turn===id, mv=ready?mine.moves:[];
  if(ui.nd!==v.n){ ui.nd=v.n; if(!mv.some(m=>m.d===ui.d)) ui.d=null; if(mv.length===1&&turn) ui.d=mv[0].d; }
  const top=Math.max(...v.p.map(p=>p.score)), who=(v.p.find(p=>p.id===v.turn)||{}).name;
  const title=v.phase==="done"?(v.p[me].score===top?"You won the game!":esc(v.p.find(p=>p.score===top).name)+" wins"):v.phase==="over"?"Round over":turn?"Your play":esc(who||"…")+" is playing";
  let h=head(title)+scores(v)+(v.note?'<p id="news">'+esc(v.note)+'</p>':"")+endsHtml(v)+chainHtml(v);
  h+='<div class="hand7 dom">'+hand.map(d=>{ const m=mv.find(x=>x.d===d); return '<button class="bone'+(ui.d===d?" on":"")+(turn&&!m?" no":"")+'" data-d="'+d+'" aria-label="'+F.tile(d)+'" '+(turn&&m?"":"disabled")+'>'+F.face(d)+'</button>'; }).join("")+'</div>';
  if(v.phase==="playing"&&turn){
    const sel=mv.find(m=>m.d===ui.d), [l,r]=ends(v);
    if(sel) h+='<div class="two">'+sel.sides.map(s=>'<button id="side'+s+'" '+cmd({a:"play",d:sel.d,side:s,n:v.n})+'>'+(sel.sides.length>1?(s==="L"?"Left ("+l+")":"Right ("+r+")"):"Play "+F.tile(sel.d))+'</button>').join("")+'</div>';
    else if(mv.length) h+='<button id="hint" class="wide" disabled>Tap a domino to play</button>';
    else if(mine&&mine.draw) h+='<button id="draw" class="wide" '+cmd({a:"draw",n:v.n})+'>Nothing fits: draw from the boneyard ('+v.yard+')</button>';
    else h+='<button id="pass" class="wide" '+cmd({a:"pass",n:v.n})+'>Nothing fits: pass</button>';
  }
  if(v.phase==="over") h+='<button id="next" class="wide" '+cmd({a:"next",n:v.n})+'>Next round</button>';
  if(v.phase==="done") h+='<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>New game</button>';
  return h+'<p class="dim">'+(v.block?"":"Boneyard "+v.yard+" · ")+'First to '+v.target+(v.fives?" · All Fives":"")+'</p>';
}
const tap=(d,ui)=>{ if(d.d!==undefined) ui.d=+d.d; };
G.table={newGame:old=>old&&old.v===1&&old.p&&old.chain?old:G.newGame(),command,main,skip,view,privateView,tableHtml,status,phoneHtml,tap,autoLabel:"Start the next round automatically",next:"round",
  bot:t=>G.think(t.game),botsAlways:true,botDelay:()=>1000,leave:()=>true,
  options:[{key:"cpus",label:"Computer players",choices:[["0","none (people only)"],["1","1"],["2","2"],["3","3"]]},
    {key:"block",label:"Game",choices:[["0","Draw (boneyard)"],["1","Block (pass)"]]},
    {key:"fives",label:"Scoring",choices:[["0","Pips only"],["1","All Fives"]]},
    {key:"target",label:"Game to",choices:[["50","50"],["100","100"],["150","150"]]}]};
})(typeof window!=="undefined"?window:globalThis);
