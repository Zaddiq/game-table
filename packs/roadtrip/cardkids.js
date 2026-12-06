"use strict";
/* Go Fish and Old Maid for two to four players; computers fill empty seats so one child can play alone. */
(function(root){
const RANKS=["A","2","3","4","5","6","7","8","9","10","J","Q","K"], ORDER=r=>RANKS.indexOf(r);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const rnd=n=>root.Cards.randInt(n);
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const plural=r=>r==="6"?"sixes":r==="A"?"aces":r==="J"?"jacks":r==="Q"?"queens":r==="K"?"kings":r+"s";
const sortHand=h=>h.sort((a,b)=>ORDER(a.r)-ORDER(b.r)||a.s.localeCompare(b.s));
const say=(g,t)=>{ g.log.push(t); if(g.log.length>6) g.log.shift(); };
function seatUp(g,people){
  const humans=people.slice(0,4).map(p=>({id:p.id,name:p.name}));
  const total=Math.min(4,Math.max(2,humans.length+(g.opts.cpus|0)));
  const cpus=Array.from({length:total-humans.length},(_,i)=>({id:"cpu"+(i+1),name:total-humans.length>1?"Computer "+(i+1):"Computer"}));
  return humans.concat(cpus).slice(0,4).map(p=>Object.assign(p,{hand:[],books:[]}));
}
const turnId=g=>g.phase==="playing"?g.p[g.turn].id:null;
/* ---------------- Go Fish ---------------- */
const fish={id:"gofish",name:"Go Fish",maxPlayers:4};
fish.newGame=()=>({v:1,n:0,phase:"waiting",opts:{cpus:1},p:[],stock:[],turn:0,log:[],known:[]});
fish.layBooks=(g,p)=>{ for(const r of RANKS){ if(p.hand.filter(c=>c.r===r).length===4){ p.hand=p.hand.filter(c=>c.r!==r); p.books.push(r); say(g,p.name+" made a book of "+plural(r)+"!"); g.known.forEach(k=>{ k.delete(r); }); } } };
fish.start=(g,people)=>{
  if(g.phase==="playing"||!people.length) return false;
  g.p=seatUp(g,people); g.stock=root.Cards.shoe(1); g.log=[]; g.known=g.p.map(()=>new Set());
  const each=g.p.length>=4?5:7; for(let i=0;i<each;i++) for(const p of g.p) p.hand.push(g.stock.pop());
  for(const p of g.p){ sortHand(p.hand); fish.layBooks(g,p); }
  Object.assign(g,{phase:"playing",turn:0,n:g.n+1}); say(g,"The cards are dealt."); fish.settle(g); return true;
};
const books=g=>g.p.reduce((a,p)=>a+p.books.length,0);
/* make sure the player on turn can play: an empty hand draws one card, or the turn moves on; and end the game when all 13 books are made */
fish.settle=g=>{
  for(let guard=0;guard<12;guard++){
    if(books(g)>=13){ g.phase="done"; const top=Math.max(...g.p.map(p=>p.books.length)), w=g.p.filter(p=>p.books.length===top); say(g,w.length>1?"A tie: "+w.map(p=>p.name).join(" and ")+"!":w[0].name+" wins!"); return; }
    const p=g.p[g.turn];
    if(p.hand.length&&!g.p.some(q=>q!==p&&q.hand.length)){   /* everyone else is out of cards: draw and pass */
      if(g.stock.length){ p.hand.push(g.stock.pop()); sortHand(p.hand); say(g,p.name+" has no one to ask and drew a card."); fish.layBooks(g,p); }
      g.turn=(g.turn+1)%g.p.length; continue; }
    if(p.hand.length) return;
    if(g.stock.length){ p.hand.push(g.stock.pop()); say(g,p.name+" had no cards and drew one."); fish.layBooks(g,p); if(p.hand.length) return; }
    else g.turn=(g.turn+1)%g.p.length;
  }
};
fish.ask=(g,id,to,rank)=>{
  const me=g.p[g.turn], t=g.p[to];
  if(g.phase!=="playing"||!me||me.id!==id||!t||t===me||!t.hand.length||!me.hand.some(c=>c.r===rank)) return false;
  g.known[g.turn].add(rank);
  const got=t.hand.filter(c=>c.r===rank);
  g.known[to].delete(rank);   /* what the others remember about this player is out of date now */
  if(got.length){ t.hand=t.hand.filter(c=>c.r!==rank); me.hand.push(...got); sortHand(me.hand); say(g,me.name+" asked "+t.name+" for "+plural(rank)+" and got "+got.length+"."); fish.layBooks(g,me); }
  else { say(g,me.name+" asked "+t.name+" for "+plural(rank)+". Go fish!");
    if(g.stock.length){ const c=g.stock.pop(); me.hand.push(c); sortHand(me.hand);
      if(c.r===rank){ say(g,me.name+" fished up a "+rank+" and goes again!"); fish.layBooks(g,me); } else { g.turn=(g.turn+1)%g.p.length; } fish.layBooks(g,me); }
    else g.turn=(g.turn+1)%g.p.length; }
  g.n++; fish.settle(g); return true;
};
fish.think=g=>{
  const me=g.p[g.turn]; if(g.phase!=="playing"||!isCpu(me.id)) return false;
  const others=g.p.map((p,i)=>i).filter(i=>i!==g.turn&&g.p[i].hand.length);
  const count=r=>me.hand.filter(c=>c.r===r).length;
  let pick=null;
  for(const i of others) for(const r of g.known[i]) if(count(r)&&(!pick||count(r)>count(pick.r))) pick={i,r};
  if(!pick){ const ranks=[...new Set(me.hand.map(c=>c.r))].sort((a,b)=>count(b)-count(a)||rnd(3)-1), r=ranks[rnd(Math.min(2,ranks.length))]; pick={i:others[rnd(others.length)],r}; }
  return fish.ask(g,me.id,pick.i,pick.r);
};
/* ---------------- Old Maid ---------------- */
const maid={id:"oldmaid",name:"Old Maid",maxPlayers:4};
maid.newGame=()=>({v:1,n:0,phase:"waiting",opts:{cpus:1},p:[],turn:0,log:[],loser:null});
const pairUp=h=>{ const out=[]; for(const r of RANKS){ const same=h.filter(c=>c.r===r); out.push(...same.slice(0,same.length%2)); } return out; };
const mixed=h=>root.Cards.shuffle(h);
const alive=g=>g.p.map((p,i)=>p.hand.length?i:-1).filter(i=>i>=0);
const nextWith=(g,from)=>{ for(let k=1;k<=g.p.length;k++){ const i=(from+k)%g.p.length; if(g.p[i].hand.length) return i; } return from; };
maid.start=(g,people)=>{
  if(g.phase==="playing"||!people.length) return false;
  g.p=seatUp(g,people); g.log=[]; g.loser=null;
  const deck=root.Cards.shoe(1).filter(c=>!(c.r==="Q"&&c.s==="♣")); deck.forEach((c,i)=>g.p[i%g.p.length].hand.push(c));
  for(const p of g.p) p.hand=mixed(pairUp(p.hand));
  g.phase="playing"; g.n++; say(g,"Pairs are laid down. Don't be left with the lone queen!");
  g.turn=g.p.findIndex(p=>p.hand.length); maid.settle(g); return true;
};
maid.settle=g=>{ const a=alive(g); if(a.length>1) return;
  g.phase="done"; g.loser=a.length?g.p[a[0]].id:null; say(g,a.length?g.p[a[0]].name+" is the Old Maid!":"No one is left."); };
maid.target=g=>nextWith(g,g.turn);
maid.draw=(g,id,pos)=>{
  const me=g.p[g.turn]; if(g.phase!=="playing"||!me||me.id!==id) return false;
  const ti=maid.target(g), t=g.p[ti]; if(ti===g.turn||!(pos>=0&&pos<t.hand.length)) return false;
  const [card]=t.hand.splice(pos,1), pair=me.hand.findIndex(c=>c.r===card.r);
  say(g,me.name+" drew from "+t.name+(pair>=0?" and made a pair of "+plural(card.r)+".":"."));
  if(pair>=0) me.hand.splice(pair,1); else me.hand.push(card);
  me.hand=mixed(me.hand); t.hand=mixed(t.hand);
  if(!t.hand.length) say(g,t.name+" is out!"); if(!me.hand.length) say(g,me.name+" is out!");
  g.turn=nextWith(g,g.turn); if(!g.p[g.turn].hand.length) g.turn=nextWith(g,g.turn);
  g.n++; maid.settle(g); return true;
};
maid.think=g=>{ const me=g.p[g.turn]; if(g.phase!=="playing"||!isCpu(me.id)) return false; return maid.draw(g,me.id,rnd(g.p[maid.target(g)].hand.length)); };
(root.Games=root.Games||{}).gofish=fish; root.Games.oldmaid=maid;
/* ---------------- screens ---------------- */
const faces=h=>h.map(root.Cards.html).join("");
function common(G,rules){
  const T={};
  T.command=(t,id,c,people)=>{ const g=t.game; if(c.a==="start") return c.n===g.n&&G.start(g,people);
    if(c.a==="cpus"){ if(g.phase==="playing"||![0,1,2,3].includes(c.v)) return false; g.opts.cpus=c.v; g.n++; return true; }
    if(c.n!==g.n||!people.some(p=>p.id===id)) return false; return rules.act(g,id,c); };
  T.main={label:t=>t.game.phase==="done"?"Play again":"Deal the cards",quiet:true,onPhone:()=>true,can:(t,people)=>t.game.phase!=="playing"&&people.length>0,run:(t,people)=>G.start(t.game,people),auto:()=>false};
  T.skip={label:"Let the computer take this seat",confirm:"Hand this player's seat to the computer?",can:t=>t.game.phase==="playing"&&!isCpu(t.game.p[t.game.turn].id),
    run:t=>{ const p=t.game.p[t.game.turn]; p.id="cpu-"+t.game.turn; p.name+=" (computer)"; t.game.n++; return true; }};
  T.view=(t,people)=>{ const g=t.game; return {game:G.id,n:g.n,phase:g.phase,cpus:g.opts.cpus,turn:turnId(g),turnIdx:g.phase==="playing"?g.turn:-1,loser:g.loser||null,stock:g.stock?g.stock.length:0,log:g.log,
    seats:people.map(p=>({id:p.id,name:p.name})),p:g.p.map(p=>({id:p.id,name:p.name,count:p.hand.length,books:p.books}))}; };
  T.privateView=(t,id)=>{ const p=t.game.p.find(q=>q.id===id); return {n:t.game.n,in:!!p,hand:p?p.hand:[]}; };
  T.bot=t=>G.think(t.game); T.botsAlways=true; T.botDelay=()=>1600;
  T.autoLabel=null; T.next="deal"; T.leave=()=>true;
  T.options=[{key:"cpus",label:"Computer players",choices:[["0","none (people only)"],["1","1"],["2","2"],["3","3"]]}];
  T.status=()=>""; T.tap=(d,ui)=>{ if(d.rank!==undefined) ui.rank=d.rank; if(d.to!==undefined) ui.to=+d.to; if(d.pick!==undefined) ui.pick=+d.pick; };
  return T;
}
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
const log=v=>'<ul class="shiplog" id="log">'+v.log.slice(-4).map(l=>"<li>"+esc(l)+"</li>").join("")+'</ul>';
const lobby=(v,id,name,blurb)=>{ const here=v.seats.some(s=>s.id===id);
  return head(name)+'<p>'+blurb+'</p><p class="dim">'+v.seats.map(s=>esc(s.name)).join(", ")+' here. Computers: '+v.cpus+'.</p>'+
    '<div class="two">'+[0,1,2].map(k=>'<button id="cpus'+k+'" class="'+(v.cpus===k?"":"plain")+'" '+(here?cmd({a:"cpus",v:k,n:v.n}):"disabled")+'>'+(k?k+" computer"+(k>1?"s":""):"No computer")+'</button>').join("")+'</div>'+
    (here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Deal the cards</button>':""); };
const roster=v=>'<div class="kids">'+v.p.map((p,i)=>'<div class="kid'+(i===v.turnIdx?" turn":"")+(v.phase==="done"&&v.loser===p.id?" loser":"")+'"><b>'+esc(p.name)+'</b><span>'+p.count+' cards'+(p.books&&p.books.length?" · "+p.books.length+" books":"")+'</span>'+
  (p.books&&p.books.length?'<small>'+p.books.join(" ")+'</small>':"")+'</div>').join("")+'</div>';
/* Go Fish screens */
fish.rules={act:(g,id,c)=>c.a==="ask"&&fish.ask(g,id,c.to,c.rank)};
fish.table=Object.assign(common(fish,fish.rules),{
  newGame:old=>old&&old.v===1&&old.known?old:fish.newGame(),
  tableHtml:v=>v.phase==="waiting"?'<p>Join on your phones. Ask others for cards to make books of four.</p>':roster(v)+'<p class="dim">'+v.stock+' cards in the pond.</p>'+log(v),
  phoneHtml(v,id,ui,mine){
    if(v.phase==="waiting") return lobby(v,id,"Go Fish","Ask for a rank you hold. Collect all four of a kind to make a book. Most books wins.");
    const me=v.p.findIndex(p=>p.id===id), hand=mine&&mine.in&&mine.n===v.n?mine.hand:[];
    if(me<0) return head("Watching")+roster(v)+log(v);
    if(v.phase==="done"){ const top=Math.max(...v.p.map(p=>p.books.length)); return head(v.p[me].books.length===top?"You win!":"Game over")+roster(v)+log(v)+(v.seats.some(s=>s.id===id)?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Play again</button>':""); }
    const turn=v.turnIdx===me;
    if(ui.n!==v.n){ ui.n=v.n; if(!hand.some(c=>c.r===ui.rank)) ui.rank=null; if(ui.to===me||ui.to===undefined||!v.p[ui.to]||!v.p[ui.to].count) ui.to=null; }
    const ranks=[...new Set(hand.map(c=>c.r))], targets=v.p.map((p,i)=>i).filter(i=>i!==me&&v.p[i].count);
    let h=head(turn?"Your turn: ask for a card":esc(v.p[v.turnIdx].name)+"'s turn")+roster(v);
    if(turn){ h+='<p class="dim">Ask who?</p><div class="two">'+targets.map(i=>'<button id="to'+i+'" class="'+(ui.to===i?"":"plain")+'" data-to="'+i+'">'+esc(v.p[i].name)+'</button>').join("")+'</div>'+
      '<p class="dim">For which card?</p><div class="ranks">'+ranks.map(r=>'<button id="rank'+r+'" class="'+(ui.rank===r?"":"plain")+'" data-rank="'+r+'">'+r+' ×'+hand.filter(c=>c.r===r).length+'</button>').join("")+'</div>'+
      '<button id="ask" class="wide" '+(ui.rank&&ui.to!==null?cmd({a:"ask",to:ui.to,rank:ui.rank,n:v.n}):"disabled")+'>'+(ui.rank&&ui.to!==null?"Ask "+esc(v.p[ui.to].name)+" for "+ui.rank+"s":"Pick a player and a card")+'</button>'; }
    return h+log(v)+'<div class="cards">'+faces(hand)+'</div><p class="dim">'+v.stock+' in the pond.</p>'; }
});
/* Old Maid screens */
maid.rules={act:(g,id,c)=>c.a==="draw"&&maid.draw(g,id,c.pos)};
maid.table=Object.assign(common(maid,maid.rules),{
  newGame:old=>old&&old.v===1&&old.loser!==undefined?old:maid.newGame(),
  tableHtml:v=>v.phase==="waiting"?'<p>Join on your phones. Pair up your cards and never get stuck with the lone queen.</p>':roster(v)+log(v),
  phoneHtml(v,id,ui,mine){
    if(v.phase==="waiting") return lobby(v,id,"Old Maid","Match pairs and lay them down. Draw a card from the next player. Whoever is left holding the lone queen is the Old Maid!");
    const me=v.p.findIndex(p=>p.id===id), hand=mine&&mine.in&&mine.n===v.n?mine.hand:[];
    if(me<0) return head("Watching")+roster(v)+log(v);
    if(v.phase==="done") return head(v.loser===id?"You are the Old Maid!":v.loser?esc(v.p.find(p=>p.id===v.loser).name)+" is the Old Maid":"Game over")+roster(v)+log(v)+(v.seats.some(s=>s.id===id)?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Play again</button>':"");
    const turn=v.turnIdx===me; let target=-1;
    if(turn){ for(let k=1;k<=v.p.length;k++){ const i=(me+k)%v.p.length; if(v.p[i].count){ target=i; break; } } }
    if(ui.n!==v.n){ ui.n=v.n; ui.pick=null; }
    let h=head(turn?"Your turn: draw from "+esc(v.p[target].name):v.p[me].count?esc(v.p[v.turnIdx].name)+"'s turn":"You're out: you're safe!")+roster(v);
    if(turn) h+='<p class="dim">Tap a card to draw it:</p><div class="cards backs">'+Array.from({length:v.p[target].count},(_,i)=>'<button id="pick'+i+'" class="cardbtn'+(ui.pick===i?" on":"")+'" data-pick="'+i+'" aria-label="card '+(i+1)+'">'+root.Cards.html(null)+'</button>').join("")+'</div>'+
      '<button id="draw" class="wide" '+(ui.pick!==null&&ui.pick<v.p[target].count?cmd({a:"draw",pos:ui.pick,n:v.n}):"disabled")+'>'+(ui.pick===null?"Pick a card":"Draw this card")+'</button>';
    return h+log(v)+'<p class="dim">Your cards:</p><div class="cards">'+faces(hand)+'</div>'; }
});
})(typeof window!=="undefined"?window:globalThis);
