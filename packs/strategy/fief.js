"use strict";
/* Fiefdom: an original game on the classic 1967 siege-and-conquest rules (see docs/STRATEGY-PLAN.md step 4). 24x24 board, our own generated
   terrain (open, rough, mountain). Each side: King, Prince, Duke, 2 Knights, Archer, 2 Sergeants, 4 Pikemen, Squire, and a Castle with its Green.
   Side 0 deploys in rows 12-23 (bottom), side 1 in rows 0-11, in secret. Then each turn move any of your men, each once (at least one), End turn.
   Take the enemy castle (stop on its green, enter next turn) or capture King, Prince and Duke to win. Squares are r*24+c. */
(function(root){
const N=24, SQ=N*N, OPEN=0, ROUGH=1, MOUNT=2;
const KINDS={K:"King",P:"Prince",D:"Duke",N:"Knight",A:"Archer",S:"Sergeant",I:"Pikeman",Q:"Squire"};
const ARMY=["K","P","D","N","N","A","S","S","I","I","I","I","Q"];
const ROYAL=new Set(["K","P","D"]), MOUNTED=new Set(["P","D","N"]);
const VALUE={K:40,P:30,D:30,N:12,A:8,S:7,I:5,Q:5};
const SIDES=["Gold","Silver"];
const rc=i=>[Math.floor(i/N),i%N], at=(r,c)=>r<0||r>=N||c<0||c>=N?-1:r*N+c;
const ORTH=[[-1,0],[1,0],[0,-1],[0,1]], DIAG=[[-1,-1],[-1,1],[1,-1],[1,1]], ALL=ORTH.concat(DIAG);
const JUMPS=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
const inZone=(side,i)=>side?i<SQ/2:i>=SQ/2;
const zone=side=>{ const z=[]; for(let i=0;i<SQ;i++) if(inZone(side,i)) z.push(i); return z; };

/* terrain: clusters of mountains and rough in each quarter, never touching the middle two rows so armies can meet */
function makeTerrain(rnd){
  const t=Array(SQ).fill(OPEN);
  for(let q=0;q<4;q++){ const r0=q<2?0:12, c0=q%2?12:0;
    for(const [kind,clusters] of [[MOUNT,3],[ROUGH,4]]) for(let k=0;k<clusters;k++){
      let r=r0+1+rnd(10), c=c0+1+rnd(10); const size=3+rnd(4);
      for(let j=0;j<size;j++){ if(r!==11&&r!==12){ const i=at(r,c); if(i>=0&&t[i]===OPEN) t[i]=kind; }
        const d=ORTH[rnd(4)]; r=Math.min(r0+11,Math.max(r0,r+d[0])); c=Math.min(c0+11,Math.max(c0,c+d[1])); } } }
  return t;
}
const canStand=(g,k,i)=>g.terrain[i]!==MOUNT&&!(MOUNTED.has(k)&&g.terrain[i]===ROUGH);
const castleAt=(g,i)=>g.castle.findIndex(c=>c&&c.c===i);
const greenAt=(g,i)=>g.castle.findIndex(c=>c&&c.gr===i);

/* deployment: castle in the back rows with its green toward the front, men in the front rows */
function deploy(g,side,rnd){
  for(const i of zone(side)) g.board[i]=null;
  let c,gr; do{ const r=side?rnd(4):N-1-rnd(4), col=1+rnd(N-2); c=at(r,col); gr=at(r+(side?1:-1),col); }while(g.terrain[gr]===MOUNT);
  g.castle[side]={c,gr};
  let id=side*20; const rows=side?[5,11]:[12,18];
  for(const k of ARMY){ let i, tries=0; do{ const near=ROYAL.has(k)&&tries++<200; i=near?at(Math.min(N-1,Math.max(0,rc(gr)[0]+rnd(5)-2)),Math.min(N-1,Math.max(0,rc(gr)[1]+rnd(7)-3))):at(rows[0]+rnd(7),rnd(N)); }while(!inZone(side,i)||g.board[i]||i===c||i===gr||!canStand(g,k,i));
    g.board[i]={s:side,k,id:id++}; }
  /* a Pikeman guards the green */ const p=Object.keys(g.board).find(i=>g.board[i]&&g.board[i].s===side&&g.board[i].k==="I"); if(p!==undefined){ g.board[gr]=g.board[p]; g.board[p]=null; }
}

/* all moves for the man on i: {from,to} (to may be the enemy castle, which wins) */
function movesFrom(g,i){
  const p=g.board[i]; if(!p) return []; const out=[], s=p.s, [r,c]=rc(i), mounted=MOUNTED.has(p.k);
  const own=g.castle[s], foe=g.castle[1-s];
  if(own&&i===own.c){ const q=g.board[own.gr]; if(!q||q.s!==s) out.push({from:i,to:own.gr}); return out; } /* the only way out is the green */
  if(foe&&i===foe.gr&&p.k!=="Q"&&p.greenTurn<g.turnNo) out.push({from:i,to:foe.c,win:1});
  if(own&&i===own.gr&&p.k!=="A"&&p.k!=="Q"&&!g.board[own.c]) out.push({from:i,to:own.c});
  const add=t=>{ const q=g.board[t]; if(q&&q.s===s) return false; out.push({from:i,to:t}); return !q&&greenAt(g,t)<0; };
  if(p.k==="Q"){ for(const [dr,dc] of JUMPS){ const t=at(r+dr,c+dc); if(t<0||g.terrain[t]===MOUNT||castleAt(g,t)>=0) continue;
      /* not over the castle: neither square the jump crosses may be a castle */
      const a=at(r+Math.trunc(dr/2),c+Math.trunc(dc/2)), b=at(r+(Math.abs(dr)===2?dr/2:0),c+(Math.abs(dc)===2?dc/2:0));
      if(castleAt(g,a)>=0||castleAt(g,b)>=0) continue; add(t); } return out; }
  const slide=(dirs,max)=>{ for(const [dr,dc] of dirs) for(let n=1;n<=max;n++){ const t=at(r+dr*n,c+dc*n);
      if(t<0||g.terrain[t]===MOUNT||castleAt(g,t)>=0||(mounted&&g.terrain[t]===ROUGH)) break; if(!add(t)) break; } };
  if(p.k==="K") slide(ALL,2); else if(mounted) slide(ALL,N); else if(p.k==="A") slide(ALL,3);
  else if(p.k==="S"){ slide(DIAG,12); slide(ORTH,1); } else if(p.k==="I"){ slide(ORTH,12); slide(DIAG,1); }
  return out;
}
/* archer shots: the first man in each of 8 lines within 3, if an enemy; not over mountains or a castle */
function shotsFrom(g,i){
  const p=g.board[i]; if(!p||p.k!=="A") return []; const out=[], [r,c]=rc(i);
  for(const [dr,dc] of ALL) for(let n=1;n<=3;n++){ const t=at(r+dr*n,c+dc*n); if(t<0||g.terrain[t]===MOUNT||castleAt(g,t)>=0) break;
    const q=g.board[t]; if(q){ if(q.s!==p.s) out.push({from:i,shoot:t}); break; } }
  return out;
}
/* everything side may still do this turn */
function actions(g,side){
  const out=[]; for(let i=0;i<SQ;i++){ const p=g.board[i]; if(!p||p.s!==side||g.used.includes(p.id)) continue; out.push(...movesFrom(g,i),...shotsFrom(g,i)); }
  return out;
}

const G={id:"fief",name:"Fiefdom",maxPlayers:2,N,OPEN,ROUGH,MOUNT,KINDS,ARMY,SIDES,VALUE,makeTerrain,movesFrom,shotsFrom,actions,zone,canStand};
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu"); G.isCpu=isCpu;
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{level:2},seats:[null,null],names:["",""],terrain:Array(SQ).fill(OPEN),board:Array(SQ).fill(null),castle:[null,null],
  ready:[false,false],turn:0,turnNo:0,used:[],log:[],taken:[[],[]],winner:null,note:"",last:[]});
G.start=(g,people,rnd)=>{
  if(g.phase==="setup"||g.phase==="playing"||!people.length) return false; const h=people.slice(0,2);
  g.seats=h.length===2?[h[0].id,h[1].id]:[h[0].id,"cpu1"]; g.names=h.length===2?[h[0].name,h[1].name]:[h[0].name,"Computer"];
  Object.assign(g,{phase:"setup",terrain:makeTerrain(rnd),board:Array(SQ).fill(null),castle:[null,null],ready:[false,false],turn:0,turnNo:1,used:[],log:[],taken:[[],[]],winner:null,note:"",last:[],n:g.n+1});
  deploy(g,0,rnd); deploy(g,1,rnd); g.seats.forEach((s,i)=>{ if(isCpu(s)) g.ready[i]=true; }); return true;
};
/* setup: move one of your men to another square of your half (swapping with a man there), move the castle, a new random layout, ready */
G.place=(g,side,a,b)=>{ if(g.phase!=="setup"||g.ready[side]||!inZone(side,a)||!inZone(side,b)||a===b) return false;
  const p=g.board[a], q=g.board[b], cs=g.castle[side]; if(!p||b===cs.c||a===cs.c) return false;
  if(!canStand(g,p.k,b)||(q&&!canStand(g,q.k,a))) return false; g.board[a]=q; g.board[b]=p; g.n++; return true; };
G.moveCastle=(g,side,c,gr)=>{ if(g.phase!=="setup"||g.ready[side]||!inZone(side,c)||!inZone(side,gr)) return false;
  const [r1,c1]=rc(c), [r2,c2]=rc(gr); if(Math.abs(r1-r2)+Math.abs(c1-c2)!==1||g.terrain[gr]===MOUNT) return false;
  if(g.board[c]) return false; const old=g.castle[side]; if(g.board[gr]&&gr!==old.gr&&gr!==old.c) return false;
  g.castle[side]={c,gr}; g.n++; return true; };
G.shuffle=(g,side,rnd)=>{ if(g.phase!=="setup"||g.ready[side]) return false; deploy(g,side,rnd); g.n++; return true; };
G.setReady=(g,side)=>{ if(g.phase!=="setup"||g.ready[side]) return false; g.ready[side]=true;
  if(g.ready[0]&&g.ready[1]){ g.phase="playing"; g.note=SIDES[0]+" moves first."; } g.n++; return true; };

function end(g,w,note){ g.phase="done"; g.winner=w; g.note=note; g.n++; return true; }
const royalsLeft=(g,s)=>g.board.filter(p=>p&&p.s===s&&ROYAL.has(p.k)).length;
function take(g,side,q,how){ g.taken[side].push(q.k); g.log.push(SIDES[side]+" "+how+" the "+SIDES[q.s]+" "+KINDS[q.k]+"."); }
/* one action: {from,to} or {from,shoot} */
G.act=(g,side,a)=>{
  if(g.phase!=="playing"||g.turn!==side||!a) return false; const from=+a.from;
  const ok=actions(g,side).find(x=>x.from===from&&(a.shoot!=null?x.shoot===+a.shoot:x.to===+a.to)); if(!ok) return false;
  const p=g.board[from]; g.used.push(p.id);
  if(ok.shoot!=null){ const q=g.board[ok.shoot]; g.board[ok.shoot]=null; take(g,side,q,"Archer shot"); g.last.push(from,ok.shoot); }
  else { const q=g.board[ok.to]; if(q) take(g,side,q,KINDS[p.k]+" took"); g.board[ok.to]=p; g.board[from]=null; g.last.push(from,ok.to);
    if(greenAt(g,ok.to)>=0) p.greenTurn=g.turnNo;
    if(ok.win) return end(g,side,g.names[side]+" ("+SIDES[side]+") took the "+SIDES[1-side]+" castle and wins!"); }
  if(!royalsLeft(g,1-side)) return end(g,side,g.names[side]+" ("+SIDES[side]+") captured all the "+SIDES[1-side]+" royalty and wins!");
  g.n++; return true;
};
G.endTurn=(g,side)=>{ if(g.phase!=="playing"||g.turn!==side||(!g.used.length&&actions(g,side).length)) return false;
  g.turn=1-side; g.used=[]; g.last=[]; g.log=g.log.slice(-6); if(side===1) g.turnNo++;
  if(!actions(g,g.turn).length) return end(g,side,SIDES[g.turn]+" cannot move. "+g.names[side]+" wins!");
  if(g.turnNo>400) return end(g,null,"Draw: 400 turns.");
  g.n++; return true; };
G.resign=(g,side)=>(g.phase==="playing"||g.phase==="setup")&&end(g,1-side,g.names[side]+" resigned. "+g.names[1-side]+" wins!");
G.takeOver=(g,side)=>{ if(isCpu(g.seats[side])||g.phase==="done"||g.phase==="waiting") return false; g.seats[side]="cpu1"; g.names[side]+=" (computer)"; if(g.phase==="setup") G.setReady(g,side); g.n++; return true; };
/* during setup each side sees only its own half; afterwards everything is open, as in the original */
G.boardFor=(g,side)=>g.phase!=="setup"?g.board:g.board.map(p=>p&&p.s===side?p:null);
G.castleFor=(g,side)=>g.phase!=="setup"?g.castle:g.castle.map((c,s)=>s===side?c:null);

/* the computer: a few greedy actions a turn. Take the castle if it can; capture the most valuable man not left hanging; otherwise march on the enemy green. */
function threatened(g,side){ const t=new Set(); for(let i=0;i<SQ;i++){ const p=g.board[i]; if(!p||p.s===side) continue;
  for(const m of movesFrom(g,i)) if(m.to!=null) t.add(m.to); for(const s of shotsFrom(g,i)) t.add(s.shoot); } return t; }
const dist=(a,b)=>{ const [r1,c1]=rc(a), [r2,c2]=rc(b); return Math.max(Math.abs(r1-r2),Math.abs(c1-c2)); };
function pick(g,side,rnd){
  const acts=actions(g,side); if(!acts.length) return null; const danger=threatened(g,side), goal=g.castle[1-side].gr, home=g.castle[side].gr;
  const guards=g.board.filter((p,i)=>p&&p.s===side&&dist(i,home)<=3).length;
  let best=null, bv=-Infinity;
  for(const a of acts){ const p=g.board[a.from]; let v=rnd(100)/100;
    if(a.win) v+=1000;
    if(a.shoot!=null) v+=VALUE[g.board[a.shoot].k]*2+(a.shoot===home?500:0);
    else { const q=g.board[a.to]; if(q) v+=VALUE[q.k]*2+(a.to===home?500:0); /* clear an invader off our green first */
      if(dist(a.from,home)<=3&&dist(a.to,home)>3&&guards<=3) v-=10; /* keep a few men home */
      if(a.from===home&&!q) v-=30; /* the green's guard stays */
      if(danger.has(a.to)) v-=VALUE[p.k]*1.6; if(danger.has(a.from)&&!danger.has(a.to)) v+=VALUE[p.k]*0.8;
      if(ROYAL.has(p.k)) v-=1+(dist(a.to,home)>dist(a.from,home)?2:0);
      else v+=(dist(a.from,goal)-dist(a.to,goal))*(g.opts.level>=2?0.5:0.2);
      if(a.to===goal) v+=6; }
    if(v>bv){ bv=v; best=a; } }
  return bv>0.5||!g.used.length?best:null;
}
G.think=(g,rnd)=>{
  if(g.phase==="setup"){ const s=g.seats.findIndex((id,i)=>isCpu(id)&&!g.ready[i]); return s>=0&&G.setReady(g,s); }
  if(g.phase!=="playing"||!isCpu(g.seats[g.turn])) return false;
  const side=g.turn; if(g.used.length<4){ const a=pick(g,side,rnd); if(a) return G.act(g,side,a); }
  return G.endTurn(g,side); };

(root.Games=root.Games||{}).fief=G;
})(typeof window!=="undefined"?window:globalThis);
