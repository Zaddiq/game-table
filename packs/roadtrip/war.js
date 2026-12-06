"use strict";
/* War: flip, high card takes both, ties go to war (three face down, one face up). Two players; a computer fills the second seat. */
(function(root){
const RANKS=["2","3","4","5","6","7","8","9","10","J","Q","K","A"], rank=c=>RANKS.indexOf(c.r);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const G={id:"war",name:"War",maxPlayers:2};
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{rounds:0},p:[],round:0,last:null,winner:null,why:""});
G.start=(g,people)=>{
  if(g.phase==="playing"||!people.length) return false;
  const humans=people.slice(0,2).map(p=>({id:p.id,name:p.name})), who=humans.length<2?humans.concat({id:"cpu1",name:"Computer"}):humans;
  const deck=root.Cards.shoe(1); g.p=who.map((p,i)=>Object.assign(p,{deck:deck.filter((c,k)=>k%2===i),ready:isCpu(p.id)}));
  Object.assign(g,{phase:"playing",round:0,last:null,winner:null,why:"",n:g.n+1}); return true;
};
const total=g=>g.p.map(p=>p.deck.length);
/* one flip by both players, including any wars; the cards are recorded so the screens can show them */
G.resolve=g=>{
  const [a,b]=g.p, pile=[], stages=[]; let up=[a.deck.shift(),b.deck.shift()]; pile.push(...up); stages.push({up,down:[0,0]});
  let tie=rank(up[0])===rank(up[1]), over=false;
  while(tie){
    if(!a.deck.length||!b.deck.length){ over=true; break; }
    const down=g.p.map(p=>Math.min(3,p.deck.length-1)); g.p.forEach((p,i)=>pile.push(...p.deck.splice(0,down[i])));
    up=[a.deck.shift(),b.deck.shift()]; pile.push(...up); stages.push({up,down}); tie=rank(up[0])===rank(up[1]);
  }
  let w=tie?(a.deck.length?0:b.deck.length?1:-1):rank(up[0])>rank(up[1])?0:1;
  if(w>=0) g.p[w].deck.push(...root.Cards.shuffle(pile));
  g.last={stages,winner:w,count:pile.length}; g.round++; g.n++;
  g.p.forEach(p=>{ p.ready=isCpu(p.id); });
  const [x,y]=total(g), cap=g.opts.rounds>0&&g.round>=g.opts.rounds||g.round>=800;
  if(!x||!y||cap){ g.phase="done"; g.winner=x===y?-1:x>y?0:1; g.why=!x||!y?"":"time"; }
  return true;
};
G.flip=(g,id)=>{ const p=g.p.find(q=>q.id===id); if(g.phase!=="playing"||!p||p.ready) return false;
  p.ready=true; if(g.p.every(q=>q.ready)) G.resolve(g); else g.n++; return true; };
(root.Games=root.Games||{}).war=G;
/* ---- screens ---- */
const T={};
T.newGame=old=>old&&old.v===1&&old.opts&&old.p?old:G.newGame();
T.command=(t,id,c,people)=>{ const g=t.game;
  if(c.a==="start") return c.n===g.n&&G.start(g,people);
  if(c.a==="rounds"){ if(g.phase==="playing"||![0,30,60].includes(c.v)) return false; g.opts.rounds=c.v; g.n++; return true; }
  return c.a==="flip"&&c.n===g.n&&G.flip(g,id); };
T.main={label:t=>t.game.phase==="done"?"Play again":"Deal the cards",quiet:true,onPhone:()=>true,can:(t,people)=>t.game.phase!=="playing"&&people.length>0,run:(t,people)=>G.start(t.game,people),auto:()=>false};
T.skip={label:"Flip for a player who is away",can:t=>t.game.phase==="playing"&&!t.game.p.some(p=>isCpu(p.id))&&t.game.p.some(p=>!p.ready),run:t=>{ const p=t.game.p.find(q=>!q.ready); return G.flip(t.game,p.id); }};
T.view=(t,people)=>{ const g=t.game; return {game:"war",n:g.n,phase:g.phase,rounds:g.opts.rounds,round:g.round,turn:null,winner:g.winner,why:g.why,last:g.last,
  seats:people.map(p=>({id:p.id,name:p.name})),p:g.p.map(p=>({id:p.id,name:p.name,count:p.deck.length,ready:p.ready}))}; };
T.bot=()=>false; T.autoLabel=null; T.next="deal"; T.leave=()=>true; T.status=()=>""; T.tap=()=>{};
T.options=[{key:"rounds",label:"Game length",choices:[["0","play until someone has everything"],["30","30 flips"],["60","60 flips"]]}];
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
function side(v,i){
  const p=v.p[i], L=v.last; let k=0, cards="";
  if(L) L.stages.forEach((s,si)=>{ if(si){ cards+='<span class="downs deal" style="animation-delay:'+(k++*650)+'ms">'+s.down[i]+'<small>down</small></span>'; }
    cards+='<span class="deal" style="animation-delay:'+(k++*650)+'ms">'+root.Cards.html(s.up[i])+'</span>'; });
  const won=L&&L.winner===i;
  return '<div class="warside'+(won?" lit":"")+'"'+(won?' style="--at:'+(k*650)+'ms"':"")+'><b>'+esc(p.name)+'</b> <span class="dim">'+p.count+' cards</span><div class="cards war">'+(cards||'<span class="card back"></span>')+'</div></div>';
}
function outcome(v){ const L=v.last; if(!L) return "Flip a card!"; const wars=L.stages.length-1;
  return (wars?"War"+(wars>1?" ×"+wars:"")+"! ":"")+(L.winner<0?"Nobody wins that one.":esc(v.p[L.winner].name)+" takes "+L.count+" cards."); }
const board=v=>'<div class="warboard">'+side(v,0)+side(v,1)+'</div>'+(v.last?'<p id="outcome" class="late" style="animation-delay:'+((v.last.stages.length*2-1)*650)+'ms">'+outcome(v)+'</p>':"");
T.tableHtml=v=>v.phase==="waiting"?'<p>Two players flip a card each. Highest card wins both. A tie is war!</p>':board(v);
T.phoneHtml=(v,id)=>{
  const here=v.seats.some(s=>s.id===id), me=v.p.findIndex(p=>p.id===id);
  if(v.phase==="waiting") return head("War")+'<p>Flip a card each: the higher card takes both. If they match, it is war!</p><p class="dim">'+v.seats.map(s=>esc(s.name)).join(", ")+' here.</p>'+
    '<div class="two">'+[[0,"To the end"],[30,"30 flips"],[60,"60 flips"]].map(([k,l])=>'<button id="len'+k+'" class="'+(v.rounds===k?"":"plain")+'" '+(here?cmd({a:"rounds",v:k,n:v.n}):"disabled")+'>'+l+'</button>').join("")+'</div>'+
    (here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Deal the cards</button>':"");
  if(v.phase==="done"){ const w=v.winner; return head(w<0?"A draw":me===w?"You win the war!":esc(v.p[w].name)+" wins")+board(v)+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Play again</button>':""); }
  const mine=v.p[me], other=v.p[1-me];
  return head(mine&&mine.ready?"Waiting for "+esc(other.name):"Flip!")+board(v)+
    (mine?'<button id="flip" class="wide big" '+(mine.ready?"disabled":cmd({a:"flip",n:v.n}))+'>'+(mine.ready?"Waiting…":"Flip")+'</button>':"")+
    (v.rounds?'<p class="dim">Flip '+(v.round+1)+' of '+v.rounds+'</p>':"");
};
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
