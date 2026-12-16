"use strict";
/* Hidden Army: an original game on the classic hidden-rank rules. 10x10 board, two 2x2 lakes in the middle, 40 pieces a side set up in your
   own four rows. Move one piece a turn one square straight (Scouts run any distance in a straight line and may attack at the end). Moving onto an
   enemy is a battle: both ranks are shown, the lower rank is removed, equal ranks both go. Bombs and the Flag never move; a Bomb removes any
   attacker but a Miner; the Spy beats the Marshal only when the Spy attacks. Take the enemy Flag, or leave them with no move, to win.
   Two-square rule: a piece may not go back and forth between the same two squares more than three moves in a row.
   Side 0 (Red) sets up in rows 6-9 (bottom) and moves first; side 1 (Blue) in rows 0-3. Board squares are r*10+c. */
(function(root){
const FLAG=0, SPY=1, SCOUT=2, MINER=3, MARSHAL=10, BOMB=11;
const RANKS=[[FLAG,1],[SPY,1],[SCOUT,8],[MINER,5],[4,4],[5,4],[6,4],[7,3],[8,2],[9,1],[MARSHAL,1],[BOMB,6]];
const NAMES={0:"Flag",1:"Spy",2:"Scout",3:"Miner",4:"Sergeant",5:"Lieutenant",6:"Captain",7:"Major",8:"Colonel",9:"General",10:"Marshal",11:"Bomb"};
const SHORT={0:"F",1:"S",2:"2",3:"3",4:"4",5:"5",6:"6",7:"7",8:"8",9:"9",10:"10",11:"B"};
const SIDES=["Red","Blue"];
const LAKE=new Set([42,43,46,47,52,53,56,57]);
const rc=i=>[Math.floor(i/10),i%10], at=(r,c)=>r<0||r>9||c<0||c>9?-1:r*10+c;
const zone=side=>{ const z=[]; for(let r=side?0:6;r<(side?4:10);r++) for(let c=0;c<10;c++) z.push(r*10+c); return z; };
const inZone=(side,i)=>side?i<40:i>=60;
const mobile=k=>k!==FLAG&&k!==BOMB;
const DIRS=[[-1,0],[1,0],[0,-1],[0,1]];

/* a sensible random setup: Flag on the back row, bombs next to it where they fit, the rest shuffled */
function randomSetup(side,rnd){
  const z=zone(side), back=z.filter(i=>Math.floor(i/10)===(side?0:9)), out={};
  const flag=back[rnd(back.length)]; out[flag]=FLAG;
  const [fr,fc]=rc(flag), around=DIRS.map(([dr,dc])=>at(fr+dr,fc+dc)).filter(i=>i>=0&&inZone(side,i));
  let bombs=6; for(const i of around){ out[i]=BOMB; bombs--; }
  const rest=[]; for(const [k,n] of RANKS) if(k!==FLAG) for(let j=0;j<(k===BOMB?bombs:n);j++) rest.push(k);
  const free=z.filter(i=>out[i]===undefined); root.Cards.shuffle(rest,rnd);
  free.forEach((i,j)=>out[i]=rest[j]);
  return out; /* square -> rank */
}
function place(b,side,setup){ let id=side*40; for(const i of zone(side)) b[i]={s:side,k:setup[i],id:id++,seen:false,moved:false}; }

/* every legal move for side: {from,to} */
function genMoves(b,side,hist){
  const out=[], h=(hist||[]).slice(-3);
  for(let i=0;i<100;i++){ const p=b[i]; if(!p||p.s!==side||!mobile(p.k)) continue; const [r,c]=rc(i);
    for(const [dr,dc] of DIRS){ let n=1;
      for(;;){ const t=at(r+dr*n,c+dc*n); if(t<0||LAKE.has(t)) break; const q=b[t];
        if(q&&q.s===side) break;
        out.push({from:i,to:t});
        if(q||p.k!==SCOUT) break; n++; } } }
  /* two-square rule: after A>B, B>A, A>B by one piece, B>A is not allowed */
  if(h.length===3&&h[0].from===h[2].from&&h[0].to===h[2].to&&h[1].from===h[0].to&&h[1].to===h[0].from)
    return out.filter(m=>!(m.from===h[2].to&&m.to===h[2].from));
  return out;
}
/* who wins a battle: "a" attacker, "d" defender, "both" */
function battle(a,d){
  if(d===FLAG) return "a";
  if(d===BOMB) return a===MINER?"a":"d";
  if(a===SPY&&d===MARSHAL) return "a";
  return a>d?"a":a<d?"d":"both";
}

const G={id:"army",name:"Hidden Army",maxPlayers:2,FLAG,SPY,SCOUT,MINER,MARSHAL,BOMB,RANKS,NAMES,SHORT,SIDES,LAKE,zone,randomSetup,genMoves,battle};
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{level:2},seats:[null,null],names:["",""],board:Array(100).fill(null),ready:[false,false],
  turn:0,hist:[[],[]],last:null,fight:null,winner:null,note:"",moves:0,lost:[[],[]]});
/* begin: each side gets a random setup it may then rearrange */
G.start=(g,people,rnd)=>{
  if(g.phase==="setup"||g.phase==="playing"||!people.length) return false; const h=people.slice(0,2);
  g.seats=h.length===2?[h[0].id,h[1].id]:[h[0].id,"cpu1"]; g.names=h.length===2?[h[0].name,h[1].name]:[h[0].name,"Computer"];
  const b=Array(100).fill(null); place(b,0,randomSetup(0,rnd)); place(b,1,randomSetup(1,rnd));
  Object.assign(g,{phase:"setup",board:b,ready:[false,false],turn:0,hist:[[],[]],last:null,fight:null,winner:null,note:"",moves:0,lost:[[],[]],n:g.n+1});
  g.seats.forEach((s,i)=>{ if(isCpu(s)) g.ready[i]=true; }); return true;
};
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
G.isCpu=isCpu;
/* setup: swap two of your own pieces, deal a fresh random setup, or say you are ready */
G.swap=(g,side,a,b)=>{ if(g.phase!=="setup"||g.ready[side]||!inZone(side,a)||!inZone(side,b)||a===b) return false;
  [g.board[a],g.board[b]]=[g.board[b],g.board[a]]; g.n++; return true; };
G.shuffle=(g,side,rnd)=>{ if(g.phase!=="setup"||g.ready[side]) return false; const s=randomSetup(side,rnd);
  place(g.board,side,s); g.n++; return true; };
/* a saved setup: 40 ranks in the order of zone(side) as seen from that player's own side (back row first) */
G.loadSetup=(g,side,ranks)=>{ if(g.phase!=="setup"||g.ready[side]||!Array.isArray(ranks)||ranks.length!==40) return false;
  const want=RANKS.map(([k,n])=>n).join(), got=RANKS.map(([k])=>ranks.filter(x=>x===k).length).join(); if(want!==got) return false;
  const order=G.ownOrder(side), set={}; order.forEach((i,j)=>set[i]=ranks[j]); place(g.board,side,set); g.n++; return true; };
G.ownOrder=side=>{ const z=zone(side); return side?z.slice():z.slice().sort((a,b)=>b-a); }; /* as each player sees it, bottom right first, so a saved setup fits either colour */
G.setReady=(g,side)=>{ if(g.phase!=="setup"||g.ready[side]) return false; g.ready[side]=true;
  if(g.ready[0]&&g.ready[1]){ g.phase="playing"; g.note=SIDES[0]+" moves first."; } g.n++; return true; };

function end(g,w,note){ g.phase="done"; g.winner=w; g.note=note; for(const p of g.board) if(p) p.seen=true; g.n++; return true; }
G.move=(g,side,from,to)=>{
  if(g.phase!=="playing"||g.turn!==side) return false; from=+from; to=+to;
  if(!genMoves(g.board,side,g.hist[side]).some(m=>m.from===from&&m.to===to)) return false;
  const b=g.board, p=b[from], q=b[to]; p.moved=true; g.fight=null;
  { const [fr,fc]=rc(from), [tr,tc]=rc(to); if(Math.abs(fr-tr)+Math.abs(fc-tc)>1) p.seen=true; } /* a long run shows it is a Scout */
  if(q){ const r=battle(p.k,q.k); p.seen=q.seen=true; g.fight={a:{s:p.s,k:p.k},d:{s:q.s,k:q.k},win:r,at:to};
    b[from]=null;
    if(r==="a"){ g.lost[q.s].push(q.k); b[to]=p; }
    else if(r==="d"){ g.lost[p.s].push(p.k); }
    else { g.lost[p.s].push(p.k); g.lost[q.s].push(q.k); b[to]=null; }
    if(q.k===FLAG&&r==="a"){ g.last={from,to}; g.moves++; return end(g,side,SIDES[side]+" captured the Flag. "+g.names[side]+" wins!"); }
  } else { b[to]=p; b[from]=null; }
  g.hist[side].push({from,to}); if(g.hist[side].length>3) g.hist[side].shift();
  g.last={from,to}; g.moves++; g.turn=1-side; g.n++;
  if(!genMoves(b,g.turn,g.hist[g.turn]).length){
    if(!genMoves(b,side,g.hist[side]).length) return end(g,null,"Draw: neither army can move.");
    return end(g,side,SIDES[g.turn]+" has no piece that can move. "+g.names[side]+" wins!"); }
  if(g.moves>=2000) return end(g,null,"Draw: 2000 moves.");
  return true;
};
G.resign=(g,side)=>(g.phase==="playing"||g.phase==="setup")&&end(g,1-side,g.names[side]+" resigned. "+g.names[1-side]+" wins!");
G.takeOver=(g,side)=>{ if(isCpu(g.seats[side])||g.phase==="done"||g.phase==="waiting") return false; g.seats[side]="cpu1"; g.names[side]+=" (computer)"; if(g.phase==="setup") G.setReady(g,side); g.n++; return true; };

/* what one side may see: its own ranks, and enemy ranks only once shown in a battle (or everything when the game is over). side -1 = onlooker */
G.boardFor=(g,side)=>g.board.map(p=>!p?null:(p.s===side||p.seen||g.phase==="done")?{s:p.s,k:p.k,m:p.moved?1:0,v:p.seen?1:0}:{s:p.s,k:null,m:p.moved?1:0,v:0});

/* the computer: sees only what a player sees. Scores each move: sure wins, likely wins against unknown pieces, safety, and advance. */
function scoreMove(vb,side,m,level,rnd,hist){
  const p=vb[m.from], q=vb[m.to]; let s=rnd(100)/100*(level>=3?0.5:2);
  const [r]=rc(m.to), fwd=side?r-rc(m.from)[0]:rc(m.from)[0]-r; s+=fwd*0.6;
  if(q){ if(q.k!==null){ const w=battle(p.k,q.k); s+=w==="a"?20+q.k*2:w==="both"?(q.k>=p.k?5:-3):-25-p.k*2; }
    else { /* unknown: probe with cheap pieces; keep big pieces off unmoved ones (may be bombs) */
      const cheap=p.k===SCOUT?6:p.k===MINER?(q.m?1:4):p.k<=5?3:p.k>=9?-8:-2; s+=cheap+(q.m?0:-1); } }
  /* danger: a known stronger enemy next to the target square */
  const [tr,tc]=rc(m.to);
  for(const [dr,dc] of DIRS){ const t=at(tr+dr,tc+dc); if(t<0||t===m.from) continue; const e=vb[t]; if(!e||e.s===side) continue;
    if(e.k!==null&&mobile(e.k)&&battle(e.k,p.k)==="a") s-=8+p.k; else if(e.k===null&&e.m&&p.k>=8) s-=2; }
  if(hist&&hist.length&&hist[hist.length-1].to===m.from&&hist[hist.length-1].from===m.to) s-=4; /* no shuffling back and forth */
  if(p.k===MARSHAL||p.k===9) s-=1; /* keep the big pieces back a little */
  /* close in: nearer to the nearest enemy piece (unmoved ones may hide the Flag) is better */
  const near=t=>{ const [a,c]=rc(t); let d=99; for(let i=0;i<100;i++){ const e=vb[i]; if(e&&e.s!==side){ const [er,ec]=rc(i); d=Math.min(d,Math.abs(er-a)+Math.abs(ec-c)+(e.m?1:0)); } } return d; };
  if(mobile(p.k)&&p.k<=7) s+=(near(m.from)-near(m.to))*1.5;
  return s;
}
G.chooseOld=(g,side,rnd)=>{ const vb=G.boardFor(g,side), mv=genMoves(g.board,side,g.hist[side]); if(!mv.length) return null;
  let best=null, bv=-Infinity; for(const m of mv){ const v=scoreMove(vb,side,m,g.opts.level,rnd,g.hist[side]); if(v>bv){ bv=v; best=m; } } return best; };

/* ---- the better computer: it counts which enemy ranks are still unseen and plays the odds ---- */
const VAL={0:300,1:22,2:4,3:12,4:6,5:9,6:14,7:22,8:35,9:60,10:100,11:8};
function enemyOdds(g,side){ /* how many of each rank the enemy still has hidden from us */
  const me=1-side, left={}; for(const [k,n] of RANKS) left[k]=n; for(const k of g.lost[me]) left[k]--;
  const vb=G.boardFor(g,side); let unk=0, unkMoved=0; for(let i=0;i<100;i++){ const p=vb[i]; if(!p||p.s!==me) continue; if(p.k!==null) left[p.k]--; else{ unk++; if(p.m) unkMoved++; } }
  for(const k in left) if(left[k]<0) left[k]=0; return {left,unk,unkMoved}; }
function dist(left,moved){ /* probability of each rank for one unknown piece */
  const w={}; let tot=0; for(const k in left){ let x=left[k]; if(moved&&(+k===FLAG||+k===BOMB)) x=0; else if(!moved&&(+k===FLAG||+k===BOMB)) x*=1.6; w[k]=x; tot+=x; }
  if(!tot) return {[SCOUT]:1}; for(const k in w) w[k]/=tot; return w; }
const valOf=(k,odds)=>k===SPY?(odds.left[MARSHAL]>0?22:2):VAL[k];
/* expected material gain of attacking an unknown piece with rank a */
function evAttack(a,d,odds){ let ev=0; for(const k in d){ const r=+k, w=d[k]; if(!w) continue; const res=battle(a,r); const gain=res==="a"?valOf(r,odds):res==="d"?-valOf(a,odds):valOf(r,odds)-valOf(a,odds); ev+=w*gain; } return ev; }
function pLose(a,d){ let p=0; for(const k in d){ const r=+k; if(battle(r,a)==="a") p+=d[k]; } return p; } /* chance an unknown piece beats a rank a that it attacks */
function scoreMove2(g,vb,side,m,odds,rnd,hist,flagGuess){
  const p=vb[m.from], q=vb[m.to], level=+g.opts.level; let s=rnd(100)/100*(level>=3?0.4:1.2);
  const [fr,fc]=rc(m.from), [tr,tc]=rc(m.to), fwd=side?tr-fr:fr-tr; s+=fwd*0.35;
  const late=g.moves>400?(g.moves-400)/150:0; /* the longer the game, the more it takes chances */
  if(q){ if(q.k!==null){ const w=battle(p.k,q.k); s+=w==="a"?valOf(q.k,odds)+8:w==="both"?valOf(q.k,odds)-valOf(p.k,odds):-valOf(p.k,odds)-4; }
    else { const d=dist(odds.left,q.m); let ev=evAttack(p.k,d,odds); ev+=p.k===SCOUT?5:p.k<=4?2:0; /* information is worth something */
      if(!q.m){ const flagP=odds.left[FLAG]>0?(d[FLAG]||0):0; ev+=flagP*valOf(FLAG,odds)*0.5; if(p.k===MINER) ev+=3; if(p.k>=8) ev-=4; }
      s+=ev*(1+late*0.3); } }
  /* danger on the target square from neighbours: known stronger, or likely stronger unknown movers */
  for(const [dr,dc] of DIRS){ const t=at(tr+dr,tc+dc); if(t<0||t===m.from) continue; const e=vb[t]; if(!e||e.s===side) continue;
    if(e.k!==null){ if(mobile(e.k)&&battle(e.k,p.k)==="a") s-=valOf(p.k,odds)*0.8; else if(mobile(e.k)&&battle(p.k,e.k)==="a"&&!q) s+=valOf(e.k,odds)*0.25; }
    else if(e.m){ const pl=pLose(p.k,dist(odds.left,true)); s-=pl*valOf(p.k,odds)*0.5; } }
  if(hist&&hist.length&&hist[hist.length-1].to===m.from&&hist[hist.length-1].from===m.to) s-=5;
  /* hunt: a strong piece heads for the nearest enemy it can beat; Miners for unmoved pieces; Scouts toward unknowns */
  if(mobile(p.k)){ const goal=i=>{ const e=vb[i]; if(!e||e.s===side) return -1; if(e.k!==null) return mobile(e.k)&&battle(p.k,e.k)==="a"?valOf(e.k,odds):-1;
        if(p.k===MINER) return e.m?0:6; if(p.k===SCOUT) return 4; return e.m&&p.k>=5?8:p.k>=7?2:1; };
    const bestD=sq=>{ const [a,c]=rc(sq); let bd=99; for(let i=0;i<100;i++){ const w=goal(i); if(w<0) continue; const [er,ec]=rc(i); const d=Math.abs(er-a)+Math.abs(ec-c)-w*0.12; if(d<bd) bd=d; } return bd; };
    if(p.k!==SCOUT) s+=(bestD(m.from)-bestD(m.to))*1.4; else s+=(bestD(m.from)-bestD(m.to))*0.8+(Math.abs(tr-fr)+Math.abs(tc-fc)>2?1:0); }
  if(p.k===MARSHAL||p.k===9) s-=0.8;
  /* guard: keep a piece or two near the Flag if we know where our Flag is */
  return s; }
G.choose=(g,side,rnd)=>{ if(+g.opts.level===1) return G.chooseOld(g,side,rnd);
  const vb=G.boardFor(g,side), mv=genMoves(g.board,side,g.hist[side]); if(!mv.length) return null; const odds=enemyOdds(g,side);
  let best=null,bv=-Infinity; for(const m of mv){ const v=scoreMove2(g,vb,side,m,odds,rnd,g.hist[side]); if(v>bv){ bv=v; best=m; } } return best; };
G.think=(g,rnd)=>{
  if(g.phase==="setup"){ const s=g.seats.findIndex((id,i)=>isCpu(id)&&!g.ready[i]); return s>=0&&G.setReady(g,s); }
  if(g.phase!=="playing"||!isCpu(g.seats[g.turn])) return false;
  const m=G.choose(g,g.turn,rnd); return !!m&&G.move(g,g.turn,m.from,m.to); };

/* ---------------- screens ---------------- */
if(!root.document) { (root.Games=root.Games||{}).army=G; return; }
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const T={}, rnd=n=>root.Cards.randInt(n), seats=p=>p.slice(0,2), CLS=["red","blue"];
T.command=(t,id,c,people)=>{ const g=t.game; if(!seats(people).some(p=>p.id===id)) return false;
  if(c.a==="start") return c.n===g.n&&G.start(g,seats(people),rnd);
  const s=g.seats.indexOf(id); if(s<0) return false;
  if(c.a==="swap") return G.swap(g,s,+c.x,+c.y); if(c.a==="shuffle") return G.shuffle(g,s,rnd); if(c.a==="load") return G.loadSetup(g,s,c.r); if(c.a==="ready") return G.setReady(g,s);
  if(c.n!==g.n) return false;
  if(c.a==="move") return G.move(g,s,c.from,c.to); if(c.a==="resign") return G.resign(g,s); return false; };
T.main={label:t=>t.game.phase==="done"?"Play again":"Start the game",quiet:true,onPhone:()=>true,can:(t,people)=>(t.game.phase==="waiting"||t.game.phase==="done")&&people.length>0,run:(t,people)=>G.start(t.game,seats(people),rnd),auto:()=>false};
T.skip={label:"Let the computer take this seat",confirm:"Hand this player's army to the computer?",
  can:t=>t.game.phase==="playing"&&!isCpu(t.game.seats[t.game.turn]),run:t=>G.takeOver(t.game,t.game.turn)};
/* the shared view never holds a hidden rank */
T.view=(t,people)=>{ const g=t.game; return {game:"army",n:g.n,phase:g.phase,board:G.boardFor(g,-1),turn:g.turn,ids:g.seats,names:g.names,ready:g.ready,last:g.last,fight:g.fight,
  winner:g.winner,note:g.note,lost:g.lost,moves:g.moves,turnId:g.phase==="playing"?g.seats[g.turn]:null,seatsHere:seats(people).map(p=>({id:p.id,name:p.name}))}; };
T.privateView=(t,id)=>{ const g=t.game, s=g.seats.indexOf(id); if(s<0||g.phase==="waiting") return null;
  return {side:s,board:G.boardFor(g,s),moves:g.phase==="playing"&&g.turn===s?genMoves(g.board,s,g.hist[s]):[]}; };
/* piece faces: a picture for the special pieces, the rank number (strength) for the rest */
const ICON={0:"🚩",1:"🕵️",2:"🏃",3:"⛏️",11:"💣"};
const face=k=>ICON[k]?'<b class="ic">'+ICON[k]+'</b>'+(k>=1&&k<=3?'<i>'+k+'</i>':""):'<b>'+k+'</b>';
const lab=p=>p.k===null?"":face(p.k);
/* the key and the rules, under the board */
const COUNT={}; RANKS.forEach(([k,n])=>COUNT[k]=n);
const NOTE={0:"Capture it to win. Cannot move.",11:"Cannot move. Removes any attacker except a Miner.",1:"Weakest, but wins if it attacks the Marshal.",2:"Moves any distance in a straight line.",3:"The only piece that can remove a Bomb.",10:"Strongest. Loses only to a Bomb, or to the Spy attacking it."};
const ORDER=[10,9,8,7,6,5,4,3,2,1,11,0];
const keyHtml=open=>'<details class="amkey"'+(open?" open":"")+'><summary>Piece key and how to play</summary><div class="amgrid">'+
  ORDER.map(k=>'<div class="as red key">'+face(k)+'</div><div><b>'+NAMES[k]+'</b> ×'+COUNT[k]+(k>=1&&k<=10?' · strength '+k:"")+(NOTE[k]?'<br><span class="dim">'+NOTE[k]+'</span>':"")+'</div>').join("")+
  '</div><ul class="dim"><li>Move one piece a turn, one square up, down, left or right (Scouts farther). Not into the lakes, not diagonally.</li>'+
  '<li>Move onto an enemy piece to attack: both ranks are shown, the higher number wins, equal ranks are both removed.</li>'+
  '<li>Dark pieces are hidden enemies. A small gold dot marks one of yours the enemy has seen.</li>'+
  '<li>A piece may not go back and forth between the same two squares more than three moves in a row.</li>'+
  '<li>Win by taking the enemy Flag, or when the enemy has no piece that can move.</li></ul></details>';
/* flip for Blue so your own army is at the bottom */
function boardHtml(b,flip,o){
  o=o||{}; let h='<div class="amb" id="board">';
  const last=new Set(o.last?[o.last.from,o.last.to]:[]);
  for(let rr=0;rr<10;rr++) for(let cc=0;cc<10;cc++){ const r=flip?9-rr:rr, c=flip?9-cc:cc, i=r*10+c, p=b[i]; let cls="as", attr="";
    if(LAKE.has(i)) cls+=" lake"; if(last.has(i)) cls+=" lastm"; if(o.sel===i) cls+=" sel"; if(o.fight===i) cls+=" fightsq";
    if(o.tgt&&o.tgt.has(i)){ cls+=" tgt"; attr=cmd({a:"move",from:o.sel,to:i,n:o.n}); }
    else if(o.can&&o.can.has(i)){ cls+=" can"; attr=' data-sq="'+i+'"'; }
    if(p){ cls+=" "+CLS[p.s]+(p.k===null?" hid":"")+(p.v&&p.s===o.me?" shown":""); }
    h+='<button class="'+cls+'" id="q'+i+'" '+(attr||"disabled")+' aria-label="'+(p?SIDES[p.s]+" "+(p.k===null?"piece":NAMES[p.k]):LAKE.has(i)?"lake":"square")+'">'+(p?lab(p):"")+'</button>'; }
  return h+'</div>';
}
const fightText=f=>{ if(!f) return ""; const a=SIDES[f.a.s]+" "+NAMES[f.a.k], d=SIDES[f.d.s]+" "+NAMES[f.d.k];
  return a+" attacked "+d+": "+(f.win==="a"?a+" wins.":f.win==="d"?d+" holds.":"both are lost."); };
const lostHtml=v=>'<p class="dim" id="lost">Lost: '+[0,1].map(s=>SIDES[s]+" "+(v.lost[s].length?v.lost[s].map(k=>ICON[k]||k).join(" "):"none")).join(" · ")+'</p>';
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
T.tableHtml=v=>v.phase==="waiting"?'<p>Hidden Army for two, or one against the computer. Each player sets up on their own phone; the table shows only ranks revealed in battle.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :'<div class="big">'+boardHtml(v.board,false,{last:v.last,fight:v.fight&&v.fight.at})+'<p id="fight">'+esc(fightText(v.fight))+'</p>'+lostHtml(v)+keyHtml(true)+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="setup"?"Setting up: "+[0,1].map(s=>esc(v.names[s])+(v.ready[s]?" ready":" arranging")).join(", ")+".":v.phase==="done"?v.note:esc(v.names[v.turn])+" ("+SIDES[v.turn]+") to move.";
T.phoneHtml=(v,id,ui,mine)=>{
  const here=v.seatsHere.some(s=>s.id===id);
  if(v.phase==="waiting") return head("Hidden Army")+'<p class="dim">Each side has 40 pieces. Higher rank wins a battle; Bombs stop all but Miners; the Spy beats the Marshal when it attacks. Take the enemy Flag to win.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>');
  if(!mine) return head("Watching")+boardHtml(v.board,false,{last:v.last,fight:v.fight&&v.fight.at})+'<p id="fight">'+esc(fightText(v.fight))+'</p>'+lostHtml(v);
  const me=mine.side, flip=me===1, b=mine.board;
  if(ui.nc!==v.n){ ui.nc=v.n; ui.sel=null; }
  if(v.phase==="setup"){
    if(v.ready[me]) return head("Ready. Waiting for "+esc(v.names[1-me])+"…")+boardHtml(b,flip,{me});
    ui.mine=mine;
    const own=new Set(zone(me)), sel=ui.sel!=null&&own.has(ui.sel)?ui.sel:null;
    let h=boardHtml(b,flip,{me,sel,can:own});
    if(sel!=null) h=h.replace(/data-sq="(\d+)"/g,(m,x)=>+x===sel?m:cmd({a:"swap",x:sel,y:+x}));
    return head(sel==null?"Arrange your army: tap a piece":"Now tap the piece to swap with")+h+
      '<div class="row two"><button id="shuffle" class="plain" '+cmd({a:"shuffle"})+'>Random setup</button><button id="ready" '+cmd({a:"ready"})+'>Ready</button></div>'+
      '<div class="row two"><button id="save" class="plain" data-save="1">Save this setup</button>'+(saved()?'<button id="load" class="plain" '+cmd({a:"load",r:saved()})+'>Use saved setup</button>':"")+'</div>'+
      (ui.savedNote?'<p class="dim" id="saved">'+ui.savedNote+'</p>':"")+
      keyHtml(true);
  }
  const turn=v.phase==="playing"&&v.turn===me, from=new Set(mine.moves.map(m=>m.from)), sel=turn&&from.has(ui.sel)?ui.sel:null;
  const tgt=sel==null?null:new Set(mine.moves.filter(m=>m.from===sel).map(m=>m.to));
  const title=v.phase==="done"?(v.winner===me?"You win!":v.winner===null?"Draw":"You lose"):turn?(sel==null?"Your move: tap a piece":"Tap where it goes"):esc(v.names[v.turn])+" is moving…";
  let h=head(title)+boardHtml(b,flip,{me,last:v.last,fight:v.fight&&v.fight.at,sel,tgt,can:turn?from:null,n:v.n})+'<p id="fight">'+esc(fightText(v.fight))+'</p>'+lostHtml(v);
  if(v.phase==="done") h+='<p id="news">'+esc(v.note)+'</p><button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Play again</button>';
  else h+='<button id="resign" class="plain" data-confirm="Resign this game?" '+cmd({a:"resign",n:v.n})+'>Resign</button>';
  return h+keyHtml(false);
};
/* saved setup lives only in this phone's browser */
const saved=()=>{ try{ const r=JSON.parse(root.localStorage.getItem("gt-army-setup")); return Array.isArray(r)&&r.length===40?r:null; }catch(e){ return null; } };
T.tap=(d,ui)=>{
  if(d.save){ const m=ui.mine; if(!m) return; try{ root.localStorage.setItem("gt-army-setup",JSON.stringify(G.ownOrder(m.side).map(i=>m.board[i].k))); ui.savedNote="Saved on this phone."; }catch(e){ ui.savedNote="This browser would not save it."; } return; }
  const i=+d.sq; ui.sel=ui.sel===i?null:i; };
T.hasHelp=true; T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>800; T.bot=t=>G.think(t.game,rnd);
T.newGame=old=>old&&old.v===1&&old.board&&old.hist?old:G.newGame();
T.options=[{key:"level",label:"Computer",choices:[["1","Wild"],["2","Normal"],["3","Careful"]]}];
G.table=T;
(root.Games=root.Games||{}).army=G;
})(typeof window!=="undefined"?window:globalThis);
