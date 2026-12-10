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
function scoreMove(vb,side,m,level,rnd){
  const p=vb[m.from], q=vb[m.to]; let s=rnd(100)/100*(level>=3?0.5:2);
  const [r]=rc(m.to), fwd=side?r-rc(m.from)[0]:rc(m.from)[0]-r; s+=fwd*0.6;
  if(q){ if(q.k!==null){ const w=battle(p.k,q.k); s+=w==="a"?20+q.k*2:w==="both"?(q.k>=p.k?5:-3):-25-p.k*2; }
    else { /* unknown: probe with cheap pieces; keep big pieces off unmoved ones (may be bombs) */
      const cheap=p.k===SCOUT?6:p.k===MINER?(q.m?1:4):p.k<=5?3:p.k>=9?-8:-2; s+=cheap+(q.m?0:-1); } }
  /* danger: a known stronger enemy next to the target square */
  const [tr,tc]=rc(m.to);
  for(const [dr,dc] of DIRS){ const t=at(tr+dr,tc+dc); if(t<0||t===m.from) continue; const e=vb[t]; if(!e||e.s===side) continue;
    if(e.k!==null&&mobile(e.k)&&battle(e.k,p.k)==="a") s-=8+p.k; else if(e.k===null&&e.m&&p.k>=8) s-=2; }
  if(p.k===MARSHAL||p.k===9) s-=1; /* keep the big pieces back a little */
  /* close in: nearer to the nearest enemy piece (unmoved ones may hide the Flag) is better */
  const near=t=>{ const [a,c]=rc(t); let d=99; for(let i=0;i<100;i++){ const e=vb[i]; if(e&&e.s!==side){ const [er,ec]=rc(i); d=Math.min(d,Math.abs(er-a)+Math.abs(ec-c)+(e.m?1:0)); } } return d; };
  if(mobile(p.k)&&p.k<=7) s+=(near(m.from)-near(m.to))*1.5;
  return s;
}
G.choose=(g,side,rnd)=>{ const vb=G.boardFor(g,side), mv=genMoves(g.board,side,g.hist[side]); if(!mv.length) return null;
  let best=null, bv=-Infinity; for(const m of mv){ const v=scoreMove(vb,side,m,g.opts.level,rnd); if(v>bv){ bv=v; best=m; } } return best; };
G.think=(g,rnd)=>{
  if(g.phase==="setup"){ const s=g.seats.findIndex((id,i)=>isCpu(id)&&!g.ready[i]); return s>=0&&G.setReady(g,s); }
  if(g.phase!=="playing"||!isCpu(g.seats[g.turn])) return false;
  const m=G.choose(g,g.turn,rnd); return !!m&&G.move(g,g.turn,m.from,m.to); };

(root.Games=root.Games||{}).army=G;
})(typeof window!=="undefined"?window:globalThis);
