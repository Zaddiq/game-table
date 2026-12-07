"use strict";
/* Crazy Eights: match the top card's suit or rank; an 8 is wild and you name the suit. Can't play? Draw until you can (or pass if the pile is gone).
   First out wins the round and scores the cards left in the others' hands (8 is 50, K Q J 10 are 10 each, A is 1, the rest face value). First to the target wins.
   2 to 5 players; computers fill the chairs. */
(function(root){
const RANKS=["A","2","3","4","5","6","7","8","9","10","J","Q","K"], SUITS=["♠","♥","♦","♣"];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'", rnd=n=>root.Cards.randInt(n);
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const key=c=>c.r+c.s, pts=c=>c.r==="8"?50:["K","Q","J","10"].includes(c.r)?10:c.r==="A"?1:+c.r;
const sortHand=h=>h.sort((a,b)=>SUITS.indexOf(a.s)-SUITS.indexOf(b.s)||RANKS.indexOf(a.r)-RANKS.indexOf(b.r));
const say=(g,s)=>{ g.log=g.log.concat(s).slice(-6); };
const G={id:"crazy8",name:"Crazy Eights",maxPlayers:5,pts,key};
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{cpus:1,target:100},p:[],stock:[],pile:[],suit:null,turn:0,passes:0,round:0,log:[],note:"",gain:null});
G.start=(g,people)=>{
  if(g.phase==="playing"||!people.length) return false;
  const humans=people.slice(0,5).map(p=>({id:p.id,name:p.name,hand:[],score:0})), total=Math.min(5,Math.max(2,humans.length+(g.opts.cpus|0)));
  const cpus=Array.from({length:total-humans.length},(_,i)=>({id:"cpu"+(i+1),name:total-humans.length>1?"Computer "+(i+1):"Computer",hand:[],score:0}));
  g.p=humans.concat(cpus); g.round=0; return G.deal(g);
};
G.deal=g=>{
  g.stock=root.Cards.shoe(1); g.round++; g.p.forEach(p=>{ p.hand=[]; }); const each=g.p.length===2?7:5;
  for(let i=0;i<each;i++) for(const p of g.p) p.hand.push(g.stock.pop());
  g.p.forEach(p=>sortHand(p.hand));
  let top=g.stock.pop(); while(top.r==="8"){ g.stock.unshift(top); top=g.stock.pop(); }   /* an 8 cannot start the pile */
  g.pile=[top]; g.suit=top.s; g.turn=(g.round-1)%g.p.length; g.passes=0; g.phase="playing"; g.log=[]; g.note=""; g.gain=null; g.n++; say(g,"The top card is "+top.r+top.s+"."); return true;
};
const top=g=>g.pile[g.pile.length-1];
const playable=(g,c)=>c.r==="8"||c.s===g.suit||c.r===top(g).r;
G.moves=(g,pi)=>g.phase==="playing"&&g.turn===pi?g.p[pi].hand.filter(c=>playable(g,c)).map(key):[];
G.canDraw=(g,pi)=>g.phase==="playing"&&g.turn===pi&&!G.moves(g,pi).length&&(g.stock.length>0||g.pile.length>1);
function refill(g){ if(!g.stock.length&&g.pile.length>1){ const keep=g.pile.pop(); g.stock=root.Cards.shuffle(g.pile); g.pile=[keep]; say(g,"The pile was shuffled into the stock."); } }
G.play=(g,pi,k,suit)=>{
  const p=g.p[pi], c=p&&p.hand.find(x=>key(x)===k); if(!c||!G.moves(g,pi).includes(k)) return false;
  if(c.r==="8"&&!SUITS.includes(suit)) return false;
  p.hand.splice(p.hand.indexOf(c),1); g.pile.push(c); g.suit=c.r==="8"?suit:c.s; g.passes=0; say(g,p.name+" plays "+c.r+c.s+(c.r==="8"?" and calls "+suit:"")+".");
  if(!p.hand.length) return finish(g,pi,false);
  g.turn=(pi+1)%g.p.length; g.n++; return true;
};
G.draw=(g,pi)=>{ if(!G.canDraw(g,pi)) return false; refill(g); const p=g.p[pi]; p.hand.push(g.stock.pop()); sortHand(p.hand); say(g,p.name+" draws."); g.n++; return true; };
G.pass=(g,pi)=>{
  if(g.phase!=="playing"||g.turn!==pi||G.moves(g,pi).length||G.canDraw(g,pi)) return false;
  g.passes++; say(g,g.p[pi].name+" passes."); if(g.passes>=g.p.length) return finish(g,null,true);
  g.turn=(pi+1)%g.p.length; g.n++; return true;
};
function finish(g,out,blocked){
  const tot=g.p.map(p=>p.hand.reduce((s,c)=>s+pts(c),0)); let w=out;
  if(w===null){ const low=Math.min(...tot), who=tot.map((x,i)=>x===low?i:-1).filter(i=>i>=0); w=who.length===1?who[0]:null; }
  const gain=g.p.map(()=>0); if(w!==null){ gain[w]=tot.reduce((a,b)=>a+b,0)-tot[w]; g.p[w].score+=gain[w]; }
  g.gain=gain; g.turn=null; g.n++;
  g.note=w===null?"Blocked and tied: no one scores.":g.p[w].name+(blocked?" has the fewest points":" is out of cards")+" and scores "+gain[w]+".";
  const topS=Math.max(...g.p.map(p=>p.score)); g.phase=topS>=g.opts.target&&g.p.filter(p=>p.score===topS).length===1?"done":"over"; return true;
}
G.next=g=>g.phase==="over"&&G.deal(g);
G.think=g=>{
  const pi=g.turn; if(g.phase!=="playing"||pi===null||!isCpu(g.p[pi].id)) return false; const p=g.p[pi], mv=G.moves(g,pi);
  if(!mv.length) return G.draw(g,pi)||G.pass(g,pi);
  const cards=mv.map(k=>p.hand.find(c=>key(c)===k)), plain=cards.filter(c=>c.r!=="8"), pool=plain.length?plain:cards;
  const held=s=>p.hand.filter(c=>c.s===s&&c.r!=="8").length;
  const best=pool.reduce((a,c)=>(pts(c)+held(c.s)*3>pts(a)+held(a.s)*3?c:a));
  const suit=SUITS.reduce((a,s)=>held(s)>held(a)?s:a,SUITS[0]);
  return G.play(g,pi,key(best),suit);
};
G.takeOver=(g,pi)=>{ const p=g.p[pi]; if(!p||isCpu(p.id)) return false; p.id="cpu-"+pi; p.name+=" (computer)"; g.n++; return true; };
(root.Games=root.Games||{}).crazy8=G;
/* ---------------- screens ---------------- */
const T={};
T.command=(t,id,c,people)=>{
  const g=t.game; if(!people.slice(0,5).some(p=>p.id===id)||c.n!==g.n) return false;
  if(c.a==="start") return G.start(g,people);
  if(c.a==="next") return G.next(g);
  const pi=g.p.findIndex(p=>p.id===id); if(pi<0) return false;
  if(c.a==="play") return G.play(g,pi,c.card,c.suit);
  if(c.a==="draw") return G.draw(g,pi);
  if(c.a==="pass") return G.pass(g,pi);
  return false;
};
T.main={label:t=>t.game.phase==="over"?"Next round":t.game.phase==="done"?"New game":"Deal the cards",quiet:true,onPhone:()=>true,can:(t,people)=>t.game.phase!=="playing"&&people.length>0,
  run:(t,people)=>t.game.phase==="over"?G.next(t.game):G.start(t.game,people),auto:()=>false};
T.skip={label:"Let the computer take this seat",confirm:"Hand this player's seat to the computer?",can:t=>t.game.phase==="playing"&&!isCpu(t.game.p[t.game.turn].id),run:t=>G.takeOver(t.game,t.game.turn)};
T.view=(t,people)=>{ const g=t.game;
  return {game:"crazy8",n:g.n,phase:g.phase,round:g.round,target:g.opts.target,cpus:g.opts.cpus,top:g.pile.length?top(g):null,suit:g.suit,stock:g.stock.length,turn:g.turn===null||!g.p[g.turn]?null:g.p[g.turn].id,
    p:g.p.map(p=>({id:p.id,name:p.name,count:p.hand.length,score:p.score})),gain:g.gain,note:g.note,log:g.log,seats:people.slice(0,5).map(p=>({id:p.id,name:p.name}))}; };
T.privateView=(t,id)=>{ const g=t.game, pi=g.p.findIndex(p=>p.id===id); return pi<0?{n:g.n,in:false}:{n:g.n,in:true,hand:g.p[pi].hand,moves:G.moves(g,pi),draw:G.canDraw(g,pi)}; };
const head=text=>'<h1 id="status" role="status" class="tight">'+text+'</h1>';
const scores=v=>'<div class="kids">'+v.p.map(p=>'<div class="kid'+(v.turn===p.id?" turn":"")+'"><b>'+esc(p.name)+'</b><span>'+p.count+' cards · '+p.score+' pts'+(v.gain&&v.gain[v.p.indexOf(p)]?" (+"+v.gain[v.p.indexOf(p)]+")":"")+'</span></div>').join("")+'</div>';
const middle=v=>v.top?'<div class="c8mid"><div class="cards">'+root.Cards.html(v.top)+'</div><div><b>Suit: <span class="'+(v.suit==="♥"||v.suit==="♦"?"redsuit":"")+'" id="suit">'+v.suit+'</span></b><br><small class="dim">'+v.stock+' in the stock</small></div></div>':"";
T.tableHtml=v=>v.phase==="waiting"?'<p>Join on your phones. Match the suit or number; 8s are wild.</p>':scores(v)+middle(v)+'<ul class="shiplog" id="log">'+v.log.slice(-4).map(l=>"<li>"+esc(l)+"</li>").join("")+'</ul>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="over"||v.phase==="done"?v.note:((v.p.find(p=>p.id===v.turn)||{}).name||"")+" to play.";
T.phoneHtml=(v,id,ui,mine)=>{
  const here=v.seats.some(s=>s.id===id);
  if(v.phase==="waiting") return head("Crazy Eights")+'<p class="dim">Match the top card\'s suit or number. An 8 is wild: name the suit. First out scores the cards left in the others\' hands; first to '+v.target+' wins.</p><p class="dim">At the table: '+v.seats.map(s=>esc(s.name)).join(", ")+'. Computers: '+v.cpus+'.</p>'+
    (here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Deal the cards</button>':'<p>The table is full.</p>');
  const me=v.p.findIndex(p=>p.id===id); if(me<0) return head("Watching")+scores(v)+middle(v);
  const ready=mine&&mine.in&&mine.n===v.n, hand=ready?mine.hand:[], turn=v.turn===id, mv=ready?mine.moves:[];
  if(ui.n8!==v.n){ ui.n8=v.n; if(!mv.includes(ui.card)) ui.card=null; }
  const top=Math.max(...v.p.map(p=>p.score));
  const title=v.phase==="done"?(v.p[me].score===top?"You won the game!":esc(v.p.find(p=>p.score===top).name)+" wins"):v.phase==="over"?"Round over":turn?"Your play":esc((v.p.find(p=>p.id===v.turn)||{}).name||"…")+" is playing";
  let h=head(title)+scores(v)+(v.note?'<p id="news">'+esc(v.note)+'</p>':"")+middle(v);
  h+='<div class="cards c8hand">'+hand.map(c=>{ const k=G.key(c), ok=turn&&mv.includes(k); return '<button class="cardbtn'+(ui.card===k?" out":"")+(turn&&!ok?" dim":"")+'" data-card="'+esc(k)+'" aria-label="'+k+'" '+(ok?"":"disabled")+'>'+root.Cards.html(c)+'</button>'; }).join("")+'</div>';
  if(v.phase==="playing"&&turn){
    const sel=hand.find(c=>G.key(c)===ui.card);
    if(sel&&sel.r==="8") h+='<p class="dim">Play the 8 and call a suit:</p><div class="suits">'+["♠","♥","♦","♣"].map(s=>'<button id="suit'+"shdc"["♠♥♦♣".indexOf(s)]+'" class="'+(s==="♥"||s==="♦"?"redbtn":"")+'" '+cmd({a:"play",card:ui.card,suit:s,n:v.n})+'>'+s+'</button>').join("")+'</div>';
    else if(sel) h+='<button id="play" class="wide" '+cmd({a:"play",card:ui.card,n:v.n})+'>Play '+esc(ui.card)+'</button>';
    else if(mv.length) h+='<button id="hint" class="wide" disabled>Tap a card to play</button>';
    else if(mine&&mine.draw) h+='<button id="draw" class="wide" '+cmd({a:"draw",n:v.n})+'>Nothing fits: draw a card</button>';
    else h+='<button id="pass" class="wide" '+cmd({a:"pass",n:v.n})+'>Nothing fits: pass</button>';
  }
  if(v.phase==="over") h+='<button id="next" class="wide" '+cmd({a:"next",n:v.n})+'>Next round</button>';
  if(v.phase==="done") h+='<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>New game</button>';
  return h;
};
T.tap=(d,ui)=>{ if(d.card!==undefined) ui.card=d.card; };
T.autoLabel=null; T.next="round"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>1000; T.bot=t=>G.think(t.game);
T.newGame=old=>old&&old.v===1&&old.pile?old:G.newGame();
T.options=[{key:"cpus",label:"Computer players",choices:[["0","none (people only)"],["1","1"],["2","2"],["3","3"],["4","4"]]},{key:"target",label:"Game to",choices:[["50","50 points"],["100","100 points"],["200","200 points"]]}];
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
