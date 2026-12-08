"use strict";
/* Manor Mystery: an original deduction game. A suspect, a weapon and a room are hidden; the rest of the cards are dealt out.
   On your turn roll and move, then make a suggestion in your room: the next player who holds one of the three cards must show you one, privately.
   Work out the hidden three and make your accusation; a wrong accusation puts you out (you still show cards). 3 to 6 players; computers fill chairs.
   Names are numbers inside the game; each device shows them with its own private names (see theme.js and theme.html). */
(function(root){
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'", rnd=n=>root.Cards.randInt(n);
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const NS=6,NW=6,NR=9,CARDS=21, START=[0,2,6,8,1,7], PASS={0:8,8:0,2:6,6:2}, STEP=3;
const cat=c=>c<6?0:c<12?1:2, rows=[[0,6],[6,12],[12,21]];
const dist=(a,b)=>STEP*(Math.abs(Math.floor(a/3)-Math.floor(b/3))+Math.abs(a%3-b%3));
const G={id:"mystery",name:"Manor Mystery",maxPlayers:6,NS,NW,NR,PASS,START,dist};
G.reach=(room,roll)=>Array.from({length:NR},(_,i)=>i).filter(i=>dist(room,i)<=roll);
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{cpus:2,names:1},theme:null,themeBy:null,p:[],sol:[0,6,12],open:[],pos:START.slice(),moved:[],turn:0,stage:"roll",roll:null,sug:null,seen:[],shown:{},sure:[],ev:[],winner:null,turns:0});
const ev=(g,e)=>{ g.ev=g.ev.concat([e]).slice(-10); };
G.start=(g,people,rng)=>{
  rng=rng||rnd; if(g.phase==="playing"||!people.length) return false;
  const hs=people.slice(0,6), total=Math.min(6,Math.max(3,hs.length+(g.opts.cpus|0))); let c=0;
  g.p=hs.map(p=>({id:p.id,name:p.name,hand:[],alive:true}));
  while(g.p.length<total){ c++; g.p.push({id:"cpu"+c,name:"Computer "+c,hand:[],alive:true}); }
  if(c===1) g.p[g.p.length-1].name="Computer";
  g.sol=[rng(NS),NS+rng(NW),NS+NW+rng(NR)];
  const rest=[]; for(let i=0;i<CARDS;i++) if(!g.sol.includes(i)) rest.push(i); root.Cards.shuffle(rest,rng);
  rest.forEach((card,i)=>{ if(i<rest.length-rest.length%total) g.p[i%total].hand.push(card); else (g.open=g.open||[]).push(card); });
  g.open=rest.slice(rest.length-rest.length%total); g.p.forEach(p=>p.hand.sort((a,b)=>a-b));
  g.pos=START.slice(); g.moved=Array(NS).fill(false); g.turn=0; g.stage="roll"; g.roll=null; g.sug=null; g.seen=g.p.map(()=>[]); g.shown={}; g.sure=g.p.map(()=>[]); g.ev=[]; g.winner=null; g.turns=0; g.phase="playing"; g.n++; return true;
};
const myRoom=(g,seat)=>g.pos[seat];
const ok=(g,seat,...stages)=>g.phase==="playing"&&g.turn===seat&&g.p[seat]&&g.p[seat].alive&&stages.includes(g.stage);
G.roll=(g,seat,rng)=>{ if(!ok(g,seat,"roll")) return false; const r=rng||rnd; g.roll=r(6)+r(6)+2; g.stage="move"; ev(g,{k:"roll",by:seat,v:g.roll}); g.n++; return true; };
G.move=(g,seat,room)=>{
  if(!Number.isInteger(room)||room<0||room>=NR) return false; const cur=g.pos[seat];
  if(ok(g,seat,"roll")){ const pass=PASS[cur]===room, stay=room===cur&&g.moved[seat]; if(!pass&&!stay) return false; g.roll=null; ev(g,{k:pass?"pass":"stay",by:seat,room}); }
  else if(ok(g,seat,"move")){ if(dist(cur,room)>g.roll) return false; ev(g,{k:room===cur?"stay":"move",by:seat,room}); }
  else return false;
  g.pos[seat]=room; g.moved[seat]=false; g.stage="act"; g.n++; return true;
};
G.knows=(g,seat)=>{ const k=new Set(g.p[seat].hand); g.open.forEach(c=>k.add(c)); g.seen[seat].forEach(s=>k.add(s.card)); return k; };
function pickShow(g,asker,by,cards){ if(!isCpu(g.p[asker].id)) return cards[0]; const was=g.shown[by+"-"+asker]||[]; const old=cards.filter(c=>was.includes(c)); const pool=old.length?old:cards; return pool[rnd(pool.length)]; }
function resolve(g,by,asker,card){ g.seen[by].push({card,from:asker}); (g.shown[by+"-"+asker]=g.shown[by+"-"+asker]||[]).push(card); ev(g,{k:"ref",by:asker,to:by}); g.sug=null; g.stage="act2"; g.n++; return true; }
G.suggest=(g,seat,s,w)=>{
  if(!ok(g,seat,"act")||!Number.isInteger(s)||!Number.isInteger(w)||cat(s)!==0||cat(w)!==1) return false;
  const room=g.pos[seat], r=NS+NW+room; g.pos[s]=room; if(s<g.p.length&&s!==seat) g.moved[s]=true;
  ev(g,{k:"sug",by:seat,s,w,r}); g.turns++;
  const n=g.p.length; for(let k=1;k<n;k++){ const q=(seat+k)%n, m=[s,w,r].filter(c=>g.p[q].hand.includes(c));
    if(m.length){ if(m.length===1||isCpu(g.p[q].id)) return resolve(g,seat,q,pickShow(g,q,seat,m)); g.sug={by:seat,ask:q,cards:m}; g.stage="refute"; g.n++; return true; } }
  ev(g,{k:"none",by:seat}); const kn=G.knows(g,seat); g.sure[seat]=g.sure[seat].concat([s,w,r].filter(c=>!kn.has(c))); g.stage="act2"; g.n++; return true;
};
G.show=(g,seat,card)=>{ if(g.phase!=="playing"||g.stage!=="refute"||!g.sug||g.sug.ask!==seat||!g.sug.cards.includes(card)) return false; return resolve(g,g.sug.by,seat,card); };
G.accuse=(g,seat,s,w,r)=>{
  if(!ok(g,seat,"roll","move","act","act2")||cat(s)!==0||cat(w)!==1||cat(r)!==2) return false;
  const win=s===g.sol[0]&&w===g.sol[1]&&r===g.sol[2]; ev(g,{k:"acc",by:seat,s,w,r,ok:win});
  if(win){ g.phase="done"; g.winner=seat; g.n++; return true; }
  g.p[seat].alive=false; if(!g.p.some(p=>p.alive)){ g.phase="done"; g.winner=-1; g.n++; return true; }
  return next(g);
};
G.end=(g,seat)=>{ if(!ok(g,seat,"act","act2")) return false; return next(g); };
function next(g){ const n=g.p.length; do{ g.turn=(g.turn+1)%n; }while(!g.p[g.turn].alive); g.stage="roll"; g.roll=null; g.sug=null; g.n++; return true; }
G.takeOver=(g,seat)=>{ const p=g.p[seat]; if(!p||isCpu(p.id)) return false; p.id="cpu-"+seat; p.name+=" (computer)"; g.n++; return true; };
/* ---- the computer: remembers every card it has seen; accuses only when sure ---- */
function unknown(g,seat){ const k=G.knows(g,seat), out=[[],[],[]]; for(let c=0;c<CARDS;c++) if(!k.has(c)) out[cat(c)].push(c); return out; }
function certain(g,seat){ const u=unknown(g,seat), sure=g.sure[seat];
  const pick=i=>{ const s=sure.filter(c=>cat(c)===i); if(s.length) return s[0]; return u[i].length===1?u[i][0]:null; }; const a=pick(0),b=pick(1),c=pick(2);
  if(a!==null&&b!==null&&c!==null) return [a,b,c];
  if(g.turns>60*g.p.length&&u[0].length*u[1].length*u[2].length<=6) return [u[0][rnd(u[0].length)],u[1][rnd(u[1].length)],u[2][rnd(u[2].length)]];  /* a long game: take the odds */
  return null; }
G.think=g=>{
  const seat=g.turn; if(g.phase!=="playing"||!g.p[seat]||!isCpu(g.p[seat].id)||g.stage==="refute") return false;
  const sure=certain(g,seat); if(sure&&g.stage!=="move") return G.accuse(g,seat,...sure);
  const u=unknown(g,seat);
  if(g.stage==="roll"){ if(g.moved[seat]&&u[2].includes(NS+NW+g.pos[seat])) return G.move(g,seat,g.pos[seat]); return G.roll(g,seat); }
  if(g.stage==="move"){ const cur=g.pos[seat], reach=G.reach(cur,g.roll), want=u[2].map(c=>c-NS-NW);
    if(!want.length) return G.move(g,seat,reach[rnd(reach.length)]);
    const best=reach.reduce((a,r)=>{ const d=Math.min(...want.map(x=>dist(r,x))); return !a||d<a.d?{r,d}:a; },null); return G.move(g,seat,best.r); }
  if(g.stage==="act"){ const roomUnknown=u[2].includes(NS+NW+g.pos[seat]);
    if(roomUnknown||rnd(10)<3){ const s=(u[0].length?u[0]:[0,1,2,3,4,5]), w=(u[1].length?u[1]:[6,7,8,9,10,11]); return G.suggest(g,seat,s[rnd(s.length)],w[rnd(w.length)]); }
    return G.end(g,seat); }
  return G.end(g,seat);
};
(root.Games=root.Games||{}).mystery=G;
/* ---------------- screens ---------------- */
const T={}, COL=["#d14b4b","#e0a32e","#4aa66a","#3b8fd6","#9a5bd0","#e0e0e0"];
/* which names this screen uses: the table's safe mode (original names), names the table's owner shared for this session, or this device's own private names */
let CUR=null; const setCur=v=>{ CUR=v&&v.safe?"safe":v&&v.theme?v.theme:null; };
const names=()=>{ const T=root.Theme; if(!T) return {title:"Manor Mystery",suspects:["S1","S2","S3","S4","S5","S6"],weapons:["W1","W2","W3","W4","W5","W6"],rooms:["R1","R2","R3","R4","R5","R6","R7","R8","R9"]};
  if(CUR==="safe") return T.defaultsOf("mystery"); if(CUR) return T.build("mystery",CUR)||T.defaultsOf("mystery"); return T.get("mystery"); };
const nm=c=>{ const N=names(); return c<6?N.suspects[c]:c<12?N.weapons[c-6]:N.rooms[c-12]; };
const room=i=>names().rooms[i];
T.command=(t,id,c,people)=>{
  const g=t.game; if(!people.slice(0,6).some(p=>p.id===id)||c.n!==g.n) return false;
  if(c.a==="theme"){ /* only the first player (the table's owner) can share names, and only plain names go through */
    if(people[0].id!==id) return false; if(c.t===null){ g.theme=null; g.themeBy=null; g.n++; return true; }
    const th=root.Theme&&root.Theme.build("mystery",c.t); if(!th) return false; g.theme=th; g.themeBy=people[0].name; g.n++; return true; }
  if(c.a==="start") return G.start(g,people);
  const seat=g.p.findIndex(p=>p.id===id); if(seat<0) return false;
  switch(c.a){ case"roll":return G.roll(g,seat); case"move":return G.move(g,seat,c.room); case"sug":return G.suggest(g,seat,c.s,c.w); case"show":return G.show(g,seat,c.card); case"acc":return G.accuse(g,seat,c.s,c.w,c.r); case"end":return G.end(g,seat); }
  return false;
};
T.main={label:t=>t.game.phase==="done"?"New game":"Deal the cards",quiet:true,onPhone:()=>true,can:(t,people)=>t.game.phase!=="playing"&&people.length>0,run:(t,people)=>G.start(t.game,people),auto:()=>false};
T.skip={label:"Let the computer take this seat",confirm:"Hand this player's seat to the computer?",can:t=>t.game.phase==="playing"&&!isCpu(t.game.p[t.game.sug?t.game.sug.ask:t.game.turn].id),run:t=>G.takeOver(t.game,t.game.sug?t.game.sug.ask:t.game.turn)};
T.view=(t,people)=>{ const g=t.game; return {game:"mystery",safe:g.opts.names===0,theme:g.opts.names===0?null:g.theme,themeBy:g.themeBy,n:g.n,phase:g.phase,stage:g.stage,roll:g.roll,turn:g.turn===null||!g.p[g.turn]?null:g.p[g.turn].id,asking:g.sug?g.p[g.sug.ask].id:null,cpus:g.opts.cpus,
  p:g.p.map(p=>({id:p.id,name:p.name,count:p.hand.length,alive:p.alive})),pos:g.pos,moved:g.moved,open:g.open,ev:g.ev,winner:g.winner,sol:g.phase==="done"?g.sol:null,seats:people.slice(0,6).map(p=>({id:p.id,name:p.name}))}; };
T.privateView=(t,id)=>{ const g=t.game, seat=g.p.findIndex(p=>p.id===id); if(seat<0) return {n:g.n,in:false};
  return {n:g.n,in:true,seat,hand:g.p[seat].hand,seen:g.seen[seat],must:g.stage==="refute"&&g.sug&&g.sug.ask===seat?g.sug.cards:[]}; };
const head=text=>'<h1 id="status" role="status" class="tight">'+text+'</h1>';
const pname=(v,s)=>esc((v.p[s]||{name:"?"}).name);
function evText(v,e){ const by=pname(v,e.by);
  switch(e.k){ case"roll":return by+" rolls "+e.v+"."; case"move":return by+" moves to the "+esc(room(e.room))+"."; case"pass":return by+" takes the secret passage to the "+esc(room(e.room))+"."; case"stay":return by+" stays in the "+esc(room(e.room))+".";
    case"sug":return by+" suggests: "+esc(nm(e.s))+", "+esc(nm(e.w))+", "+esc(nm(e.r))+"."; case"ref":return by+" shows a card to "+pname(v,e.to)+"."; case"none":return "Nobody could show "+by+" a card.";
    case"acc":return by+" accuses: "+esc(nm(e.s))+", "+esc(nm(e.w))+", "+esc(nm(e.r))+(e.ok?" and is right!":" and is wrong, out of the game."); } return ""; }
const tokens=(v,i)=>v.pos.map((r,s)=>r===i?'<i class="mtok" style="background:'+COL[s]+'" title="'+esc(nm(s))+'">'+esc((nm(s)||"?")[0])+'</i>':"").join("");
function board(v,id,mine,pickable,reach){
  let h='<div class="mboard" id="board">'; for(let i=0;i<NR;i++){ const can=pickable&&reach.includes(i), cur=mine&&v.pos[mine.seat]===i;
    h+=(can?'<button id="room'+i+'" '+cmd({a:"move",room:i,n:v.n}):'<div id="room'+i+'"')+' class="mroom'+(cur?" here":"")+(can?" can":"")+'"><b>'+esc(room(i))+'</b><span>'+tokens(v,i)+'</span>'+(can?"</button>":"</div>"); } return h+"</div>"; }
const log=(v,k)=>'<ul class="shiplog" id="log">'+v.ev.slice(-k).map(e=>"<li>"+evText(v,e)+"</li>").join("")+'</ul>';
T.tableHtml=v=>(setCur(v),false)||v.phase==="waiting"?'<p>Join on your phones. Find the hidden suspect, weapon and room.</p>':head(v.phase==="done"?(v.winner<0?"Nobody solved it":esc(v.p[v.winner].name)+" solved it!"):esc((v.p.find(p=>p.id===v.turn)||{}).name||"")+"'s turn")+board(v,null,null,false,[])+'<div class="kids">'+v.p.map(p=>'<div class="kid'+(v.turn===p.id?" turn":"")+'"><b>'+esc(p.name)+'</b><span>'+p.count+' cards'+(p.alive?"":" · out")+'</span></div>').join("")+'</div>'+(v.open.length?'<p class="dim">Face up for all: '+v.open.map(c=>esc(nm(c))).join(", ")+'</p>':"")+log(v,6)+(v.sol?'<p id="answer">The answer: <b>'+v.sol.map(c=>esc(nm(c))).join(", ")+'</b></p>':"");
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?(v.winner<0?"Nobody solved it.":v.p[v.winner].name+" solved it."):((v.p.find(p=>p.id===v.turn)||{}).name||"")+" to play.";
const chips=(list,sel,key,from,disable)=>'<div class="mpick" data-for="'+key+'">'+list.map((n,i)=>'<button class="mchip'+(sel===from+i?" on":"")+'" data-'+key+'="'+(from+i)+'">'+esc(n)+'</button>').join("")+'</div>';
function notes(v,mine,ui){
  const N=names(), mark=ui.marks||(ui.marks={}), have={}; if(mine&&mine.in){ mine.hand.forEach(c=>have[c]="yours"); v.open.forEach(c=>have[c]="face up"); mine.seen.forEach(s=>{ have[s.card]="shown by "+((v.p[s.from]||{}).name||"?"); }); }
  const tab=ui.tab|0, lists=[N.suspects,N.weapons,N.rooms], from=[0,6,12][tab], sym=["","✗","?","✓"];
  let h='<div class="mtabs">'+["Characters","Weapons","Rooms"].map((l,i)=>'<button data-tab="'+i+'" class="'+(tab===i?"on":"plain")+'">'+l+'</button>').join("")+'</div><div class="mnotes" id="notes">';
  lists[tab].forEach((n,i)=>{ const c=from+i, auto=have[c]; h+='<div class="mrow"><span>'+esc(n)+(auto?' <small>('+esc(auto)+')</small>':"")+'</span>'+(auto?'<b class="mk auto">✗</b>':'<button class="mk" data-mark="'+c+'">'+(sym[mark[c]|0]||"·")+'</button>')+'</div>'; });
  return h+'</div><p class="dim">✗ not it · ? maybe · ✓ it. Cards you hold or were shown are marked for you.</p>';
}
const thArg=o=>'data-cmd="'+esc(JSON.stringify(o))+'"';
function nameBlock(v,id){ const own=v.seats[0]&&v.seats[0].id===id, T=root.Theme; let h="";
  if(v.safe) return '<p class="dim" id="themenote">Safe mode: the original names for everyone.</p>';
  if(v.theme) return '<p class="dim" id="themenote">Names shared by '+esc(v.themeBy||"the host")+' for this table only. They are not saved on your device.</p>'+(own?'<button id="unshare" class="plain" '+thArg({a:"theme",t:null,n:v.n})+'>Stop sharing my names</button>':"");
  if(own&&T&&T.hasCustom("mystery")) h+='<button id="share" class="plain" '+thArg({a:"theme",t:T.exportOne("mystery"),n:v.n})+'>Share my names with this table</button><p class="dim">Everyone at this table sees them, only while the table is open. They are not saved on their devices and cannot be exported from here.</p>';
  return h+'<p><a href="theme.html" target="_blank" rel="noopener">Change the names (private to this device)</a></p>'; }
T.phoneHtml=(v,id,ui,mine)=>{
  setCur(v); const here=v.seats.some(s=>s.id===id), N=names();
  if(v.phase==="waiting") return head(esc(N.title))+'<p class="dim">One suspect, one weapon and one room are hidden. Roll, move, and suggest in your room; the next player holding one of the three must show you a card privately. Solve it and accuse. 3 to 6 players.</p><p class="dim">At the table: '+v.seats.map(s=>esc(s.name)).join(", ")+'. Computers: '+v.cpus+'.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Deal the cards</button>':'<p>The table is full.</p>')+nameBlock(v,id);
  const me=v.p.findIndex(p=>p.id===id); if(me<0) return head("Watching")+board(v,null,null,false,[])+log(v,4);
  const ready=mine&&mine.in&&mine.n===v.n, turn=v.turn===id&&v.phase==="playing", asked=v.asking===id&&v.phase==="playing", alive=v.p[me].alive;
  ui.mode=ui.mode||"play";
  const title=v.phase==="done"?(v.winner<0?"Nobody solved it":v.winner===me?"You solved it!":esc(v.p[v.winner].name)+" solved it"):asked?"Show a card":turn?(v.stage==="roll"?"Your turn: roll":v.stage==="move"?"Pick a room":"In the "+esc(room(v.pos[me]))):esc((v.p.find(p=>p.id===v.turn)||{}).name||"…")+" is playing";
  let h=head(title)+'<div class="mtabs"><button data-mode="play" id="tabplay" class="'+(ui.mode==="notes"?"plain":"on")+'">Play</button><button data-mode="notes" id="tabnotes" class="'+(ui.mode==="notes"?"on":"plain")+'">Notes</button></div>';
  if(ui.mode==="notes") return h+notes(v,mine,ui);
  const hand=ready?mine.hand:[], reach=turn&&v.stage==="move"?G.reach(v.pos[me],v.roll):[];
  h+=board(v,{seat:me},turn&&v.stage==="move",true,reach)+'<p class="dim" id="you">You: <b style="color:'+COL[me]+'">'+esc(nm(me))+'</b> · hand: '+hand.map(c=>esc(nm(c))).join(", ")+(v.open.length?' · face up: '+v.open.map(c=>esc(nm(c))).join(", "):"")+'</p>';
  if(asked&&ready){ h+='<p>Show '+esc(pname(v,v.p.findIndex(p=>p.id===v.turn)))+' one card:</p><div class="mpick">'+mine.must.map(c=>'<button class="mchip" id="show'+c+'" '+cmd({a:"show",card:c,n:v.n})+'>'+esc(nm(c))+'</button>').join("")+'</div>'; return h; }
  if(v.phase==="done") return h+(v.sol?'<p id="answer">The answer: <b>'+v.sol.map(c=>esc(nm(c))).join(", ")+'</b></p>':"")+log(v,4)+'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>New game</button>';
  if(turn&&alive){
    if(ui.mode==="accuse"){ h+='<p><b>Accuse</b> (a wrong accusation puts you out):</p>'+chips(N.suspects,ui.s,"s",0)+chips(N.weapons,ui.w,"w",6)+chips(N.rooms,ui.r,"r",12)+
      '<div class="cnbtns"><button id="accgo" '+(ui.s!==undefined&&ui.w!==undefined&&ui.r!==undefined?cmd({a:"acc",s:ui.s,w:ui.w,r:ui.r,n:v.n}):"disabled")+'>Accuse</button><button class="plain" data-mode="play" id="accback">Back</button></div>'; return h+log(v,2); }
    if(v.stage==="roll"){ const pass=PASS[v.pos[me]]; h+='<div class="cnbtns"><button id="roll" '+cmd({a:"roll",n:v.n})+'>Roll the dice</button>'+(pass!==undefined?'<button class="plain" id="pass" '+cmd({a:"move",room:pass,n:v.n})+'>Passage to '+esc(room(pass))+'</button>':"")+'</div>'+(v.moved[me]?'<button class="plain wide" id="stay" '+cmd({a:"move",room:v.pos[me],n:v.n})+'>You were called here: stay and suggest</button>':""); }
    if(v.stage==="move") h+='<p id="rolled">You rolled '+v.roll+'. Tap a lit room.</p><button id="stay" class="plain" '+cmd({a:"move",room:v.pos[me],n:v.n})+'>Stay here</button>';
    if(v.stage==="act"){ h+='<p>Suggest who and what, in the '+esc(room(v.pos[me]))+':</p>'+chips(N.suspects,ui.s,"s",0)+chips(N.weapons,ui.w,"w",6)+'<div class="cnbtns"><button id="sug" '+(ui.s!==undefined&&ui.w!==undefined?cmd({a:"sug",s:ui.s,w:ui.w,n:v.n}):"disabled")+'>Make the suggestion</button><button id="end" class="plain" '+cmd({a:"end",n:v.n})+'>End turn</button></div>'; }
    if(v.stage==="act2") h+='<div class="cnbtns"><button id="end" '+cmd({a:"end",n:v.n})+'>End turn</button></div>';
    h+='<button id="accuse" class="plain wide" data-mode="accuse">Make an accusation…</button>';
  }
  return h+log(v,3);
};
T.tap=(d,ui)=>{ if(d.mode) { ui.mode=d.mode; if(d.mode==="accuse"){ ui.s=ui.w=ui.r=undefined; } } else if(d.tab!==undefined) ui.tab=+d.tab; else if(d.mark!==undefined){ ui.marks=ui.marks||{}; ui.marks[+d.mark]=((ui.marks[+d.mark]|0)+1)%4; }
  else if(d.s!==undefined) ui.s=+d.s; else if(d.w!==undefined) ui.w=+d.w; else if(d.r!==undefined) ui.r=+d.r; };
T.drawn=()=>{};
T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>1100; T.bot=t=>G.think(t.game);
T.newGame=old=>old&&old.v===1&&old.sol&&old.seen?old:G.newGame();
T.options=[{key:"cpus",label:"Computer players",choices:[["0","none (people only)"],["1","1"],["2","2"],["3","3"],["4","4"],["5","5"]]},{key:"names",label:"Names",choices:[["1","Shared or private names"],["0","Safe mode (original names for everyone)"]]}];
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
