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
/* four 12x12 pieces painted in fiefmap.html, kept only in this browser; "mine" uses the saved order and turns, "shuffled" mixes them up each game */
function myBoard(how,rnd){ try{ const s=JSON.parse(root.localStorage&&root.localStorage.getItem("gt-fief-q")||"null"); if(!s||s.q.length!==4||!s.q.every(x=>/^[012]{144}$/.test(x))) return null;
    let A=(s.a&&s.a.length===4)?s.a.map(a=>({p:+a.p,r:+a.r})):[0,1,2,3].map(i=>({p:i,r:0}));
    if(how==="shuffled"){ const o=[0,1,2,3]; for(let i=3;i>0;i--){ const j=rnd(i+1); [o[i],o[j]]=[o[j],o[i]]; } A=o.map(p=>({p,r:rnd(4)})); }
    const t=Array(SQ).fill(OPEN); A.forEach((a,k)=>{ let q=s.q[a.p].split("").map(Number); for(let n=0;n<a.r%4;n++){ const y=Array(144); for(let r=0;r<12;r++) for(let c=0;c<12;c++) y[r*12+c]=q[(11-c)*12+r]; q=y; }
      const r0=(k>>1)*12, c0=(k&1)*12; for(let r=0;r<12;r++) for(let c=0;c<12;c++) t[(r0+r)*N+c0+c]=q[r*12+c]; }); return t; }catch(e){ return null; } }
G.start=(g,people,rnd)=>{
  if(g.phase==="setup"||g.phase==="playing"||!people.length) return false; const h=people.slice(0,2);
  g.seats=h.length===2?[h[0].id,h[1].id]:[h[0].id,"cpu1"]; g.names=h.length===2?[h[0].name,h[1].name]:[h[0].name,"Computer"];
  Object.assign(g,{phase:"setup",terrain:((g.opts.map==="mine"||g.opts.map==="shuffled")&&myBoard(g.opts.map,rnd))||makeTerrain(rnd),board:Array(SQ).fill(null),castle:[null,null],ready:[false,false],turn:0,turnNo:1,used:[],log:[],taken:[[],[]],winner:null,note:"",last:[],n:g.n+1});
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
/* can men of side `by` reach square sq next turn (as if an enemy stood there)? */
function reaches(g,by,sq){ const keep=g.board[sq]; g.board[sq]={s:1-by,k:"I",id:-1}; let n=0;
  for(let i=0;i<SQ&&!n;i++){ const p=g.board[i]; if(!p||p.s!==by) continue; const sv=p.greenTurn; p.greenTurn=-1;
    if(movesFrom(g,i).some(m=>m.to===sq)||shotsFrom(g,i).some(m=>m.shoot===sq)) n++; p.greenTurn=sv; }
  g.board[sq]=keep; return n>0; }
/* try the action, then ask: can the enemy reach our green with nobody to throw them off? can we reach theirs unopposed? */
function safety(g,side,a){
  const home=g.castle[side].gr, goal=g.castle[1-side].gr, b=g.board, p=b[a.from], q=a.shoot!=null?b[a.shoot]:b[a.to];
  if(a.shoot!=null) b[a.shoot]=null; else { b[a.to]=p; b[a.from]=null; }
  let v=0; const enemyThere=b[home]&&b[home].s!==side;
  if((enemyThere||reaches(g,1-side,home))&&!reaches(g,side,home)) v-=40;
  if(a.to===goal&&!reaches(g,1-side,goal)) v+=25;
  if(a.shoot!=null) b[a.shoot]=q; else { b[a.from]=p; b[a.to]=q; }
  return v; }
const FC={acts:8,adv:.5,guard:3,hang:1,safe:1.2,goal:12,royalAdv:0,pressure:0,edge:0};
G.FC=FC;
function pick(g,side,rnd){
  const acts=actions(g,side); if(!acts.length) return null; const danger=threatened(g,side), goal=g.castle[1-side].gr, home=g.castle[side].gr;
  const guards=g.board.filter((p,i)=>p&&p.s===side&&dist(i,home)<=3).length;
  let best=null, bv=-Infinity;
  for(const a of acts){ const p=g.board[a.from]; let v=rnd(100)/100;
    if(a.win) v+=1000;
    if(a.shoot!=null) v+=VALUE[g.board[a.shoot].k]*2+(a.shoot===home?500:0);
    else { const q=g.board[a.to]; if(q) v+=VALUE[q.k]*2+(a.to===home?500:0); /* clear an invader off our green first */
      if(dist(a.from,home)<=3&&dist(a.to,home)>3&&guards<=FC.guard) v-=10; /* keep a few men home */
      if(a.from===home&&!q) v-=30; /* the green's guard stays */
      if(danger.has(a.to)) v-=VALUE[p.k]*FC.hang; if(danger.has(a.from)&&!danger.has(a.to)) v+=VALUE[p.k]*FC.safe;
      if(ROYAL.has(p.k)) v-=1+(dist(a.to,home)>dist(a.from,home)?2:0)-FC.royalAdv*(dist(a.from,goal)-dist(a.to,goal));
      else v+=(dist(a.from,goal)-dist(a.to,goal))*(g.opts.level>=2?FC.adv:0.2);
      if(a.to===goal) v+=FC.goal;
      if(FC.pressure&&g.opts.level>=2&&p.k!=="A"){ const e=g.castle[1-side]; if(e&&dist(a.to,e.gr)<=3&&dist(a.from,e.gr)>3) v+=FC.pressure; } }
    if(g.opts.level>=2) v+=safety(g,side,a);
    if(v>bv){ bv=v; best=a; } }
  return bv>0.5||!g.used.length?best:null;
}
G.think=(g,rnd)=>{
  if(g.phase==="setup"){ const s=g.seats.findIndex((id,i)=>isCpu(id)&&!g.ready[i]); return s>=0&&G.setReady(g,s); }
  if(g.phase!=="playing"||!isCpu(g.seats[g.turn])) return false;
  const side=g.turn; if(g.used.length<FC.acts){ const a=pick(g,side,rnd); if(a) return G.act(g,side,a); }
  return G.endTurn(g,side); };

/* ---------------- screens ---------------- */
if(!root.document){ (root.Games=root.Games||{}).fief=G; return; }
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const T={}, rnd=n=>root.Cards.randInt(n), seats=p=>p.slice(0,2), CLS=["gold","silver"];
const LAB={K:"K",P:"Pr",D:"Du",N:"Kn",A:"Ar",S:"Se",I:"Pk",Q:"Sq"};
T.command=(t,id,c,people)=>{ const g=t.game; if(!seats(people).some(p=>p.id===id)) return false;
  if(c.a==="start") return c.n===g.n&&G.start(g,seats(people),rnd);
  const s=g.seats.indexOf(id); if(s<0) return false;
  if(c.a==="place") return G.place(g,s,+c.x,+c.y); if(c.a==="castle") return G.moveCastle(g,s,+c.c,+c.gr);
  if(c.a==="shuffle") return G.shuffle(g,s,rnd); if(c.a==="ready") return G.setReady(g,s);
  if(c.n!==g.n) return false;
  if(c.a==="act") return G.act(g,s,c.shoot!=null?{from:c.from,shoot:c.shoot}:{from:c.from,to:c.to}); if(c.a==="end") return G.endTurn(g,s);
  if(c.a==="resign") return G.resign(g,s); return false; };
T.main={label:t=>t.game.phase==="done"?"Play again":"Start the game",quiet:true,onPhone:()=>true,can:(t,people)=>(t.game.phase==="waiting"||t.game.phase==="done")&&people.length>0,run:(t,people)=>G.start(t.game,seats(people),rnd),auto:()=>false};
T.skip={label:"Let the computer take this seat",confirm:"Hand this player's army to the computer?",can:t=>t.game.phase==="playing"&&!isCpu(t.game.seats[t.game.turn]),run:t=>G.takeOver(t.game,t.game.turn)};
const slim=b=>b.map(p=>p?{s:p.s,k:p.k,id:p.id}:null);
T.view=(t,people)=>{ const g=t.game; return {game:"fief",n:g.n,phase:g.phase,terrain:g.terrain,board:slim(G.boardFor(g,-1)),castle:G.castleFor(g,-1),turn:g.turn,turnNo:g.turnNo,ids:g.seats,names:g.names,
  ready:g.ready,used:g.used,last:g.last,log:g.log,taken:g.taken,winner:g.winner,note:g.note,turnId:g.phase==="playing"?g.seats[g.turn]:null,seatsHere:seats(people).map(p=>({id:p.id,name:p.name}))}; };
T.privateView=(t,id)=>{ const g=t.game, s=g.seats.indexOf(id); if(s<0||g.phase==="waiting") return null;
  return {side:s,board:slim(G.boardFor(g,s)),castle:G.castleFor(g,s),acts:g.phase==="playing"&&g.turn===s?actions(g,s):[]}; };
/* the board, or a window of it: rows r0..r0+h-1, cols c0..c0+w-1, flipped for Silver */
function boardHtml(v,b,castle,o){
  o=o||{}; const r0=o.r0||0, c0=o.c0||0, h=o.h||N, w=o.w||N, flip=!!o.flip, last=new Set(v.last||[]), used=new Set(v.used||[]);
  let out='<div class="fb'+(w>12?" wide":"")+'" id="board" style="grid-template-columns:repeat('+w+',1fr);grid-template-rows:repeat('+h+',1fr)">';
  for(let rr=0;rr<h;rr++) for(let cc=0;cc<w;cc++){ const r=flip?N-1-(r0+rr):r0+rr, c=flip?N-1-(c0+cc):c0+cc, i=r*N+c, p=b[i];
    let cls="fs t"+v.terrain[i], attr="", txt="";
    castle.forEach((k,s)=>{ if(k&&k.c===i) cls+=" keep "+CLS[s]+"k"; if(k&&k.gr===i) cls+=" green "+CLS[s]+"g"; });
    if(last.has(i)) cls+=" lastm"; if(o.sel===i) cls+=" sel";
    if(p){ cls+=" pc "+CLS[p.s]+(used.has(p.id)?" done":""); txt=LAB[p.k]; }
    const tg=o.tgt&&o.tgt.get(i);
    if(tg){ cls+=tg.shoot!=null?" shoot":" tgt"; attr=tg.cmd; }
    else if(o.can&&o.can.has(i)){ cls+=" can"; attr=' data-sq="'+i+'"'; }
    out+='<button class="'+cls+'" id="f'+i+'" '+(attr||"disabled")+' aria-label="'+(p?SIDES[p.s]+" "+KINDS[p.k]:"square")+'">'+txt+'</button>'; }
  return out+'</div>';
}
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
const takenHtml=v=>'<p class="dim" id="lost">Taken: '+[0,1].map(s=>SIDES[s]+" "+(v.taken[s].length?v.taken[s].map(k=>LAB[k]).join(" "):"none")).join(" · ")+'</p>';
const logHtml=v=>'<p id="fight">'+esc((v.log||[]).slice(-2).join(" "))+'</p>';
const PIECES=[["K",1,"1 or 2 squares in any direction. Royalty."],["P",1,"Mounted: any distance in any of 8 directions. Royalty."],["D",1,"Mounted: same as the Prince. Royalty."],
  ["N",2,"Mounted: any distance in any of 8 directions."],["A",1,"Moves up to 3 squares any direction, or instead shoots the first enemy within 3 in a straight line (stays put)."],
  ["S",2,"Up to 12 squares diagonally, or 1 square straight."],["I",4,"Up to 12 squares straight, or 1 square diagonally."],["Q",1,"Jumps like a chess knight (2 then 1), over other men."]];
const keyHtml=open=>'<details class="amkey"'+(open?" open":"")+'><summary>Piece key and how to play</summary><div class="amgrid">'+
  PIECES.map(([k,n,t])=>'<div class="fs key pc gold">'+LAB[k]+'</div><div><b>'+KINDS[k]+'</b> ×'+n+'<br><span class="dim">'+t+'</span></div>').join("")+
  '<div class="fs key t1"></div><div><b>Rough ground</b><br><span class="dim">Mounted men (Prince, Duke, Knights) cannot enter or cross it. Men on foot can.</span></div>'+
  '<div class="fs key t2"></div><div><b>Mountain</b><br><span class="dim">Nobody enters or crosses it; arrows cannot pass it.</span></div>'+
  '<div class="fs key keep goldk"></div><div><b>Castle</b><br><span class="dim">Walled. The only way in is from its green. Your own men (not Archer or Squire) may wait inside.</span></div>'+
  '<div class="fs key green"></div><div><b>Green</b> (light edge, in front of the castle)<br><span class="dim">Any man stepping onto a green stops there.</span></div>'+
  '</div><ul class="dim"><li>On your turn move as many of your men as you like, each once (at least one), then press End turn. Faded men have already moved.</li>'+
  '<li>Men slide only over empty squares (the Squire jumps). End a move on an enemy to capture it.</li>'+
  '<li>Win: stop a man (not the Squire) on the enemy green, then next turn move into the castle; or capture the enemy King, Prince and Duke.</li>'+
  '<li>Deploy in secret in your own half. Gold moves first. Tap a man, then a gold dot to move it; a red ring means an Archer shot.</li>'+
  '<li>Phone: the arrows move your view around the board; Whole board shows all of it.</li></ul></details>';
T.tableHtml=v=>v.phase==="waiting"?'<p>Fiefdom for two, or one against the computer. Each side deploys in secret on their own phone; then take the enemy castle, or capture King, Prince and Duke.</p><p><a href="fiefmap.html" target="_blank" rel="noopener">Paint my own board (private to this device)</a></p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :'<div class="big">'+boardHtml(v,v.board,v.castle,{})+logHtml(v)+takenHtml(v)+keyHtml(true)+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="setup"?"Deploying: "+[0,1].map(s=>esc(v.names[s])+(v.ready[s]?" ready":" arranging")).join(", ")+".":v.phase==="done"?v.note:"Turn "+v.turnNo+": "+esc(v.names[v.turn])+" ("+SIDES[v.turn]+") is moving.";
/* the phone shows a 12x12 window (pan with the arrows) or the whole board */
function view(ui,side){ if(ui.whole) return {r0:0,c0:0,h:N,w:N,flip:side===1};
  if(ui.vr==null){ ui.vr=12; ui.vc=6; } return {r0:ui.vr,c0:ui.vc,h:12,w:12,flip:side===1}; }
const panHtml=ui=>'<div class="row pan"><button class="plain" data-pan="up" id="pu">▲</button><button class="plain" data-pan="down" id="pd">▼</button><button class="plain" data-pan="left" id="pl">◀</button><button class="plain" data-pan="right" id="pr">▶</button><button class="plain" data-pan="whole" id="pw">'+(ui.whole?"Zoom in":"Whole board")+'</button></div>';
T.phoneHtml=(v,id,ui,mine)=>{
  const here=v.seatsHere.some(s=>s.id===id);
  if(v.phase==="waiting") return head("Fiefdom")+'<p class="dim">Each turn move as many of your men as you like, each once. Stop on the enemy green, enter the castle next turn and you win, or capture King, Prince and Duke.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>');
  if(!mine) return head("Watching")+boardHtml(v,v.board,v.castle,view(ui,0))+panHtml(ui)+logHtml(v)+takenHtml(v)+keyHtml(false);
  const me=mine.side, o=view(ui,me);
  if(ui.nc!==v.n){ ui.nc=v.n; ui.sel=null; }
  if(v.phase==="setup"){
    if(v.ready[me]) return head("Ready. Waiting for "+esc(v.names[1-me])+"…")+boardHtml(v,mine.board,mine.castle,o)+panHtml(ui);
    const own=new Set(G.zone(me)), sel=ui.sel!=null&&mine.board[ui.sel]&&mine.board[ui.sel].s===me?ui.sel:null;
    let tgt=null, can=new Set([...own].filter(i=>mine.board[i]));
    if(ui.castleMode){ tgt=new Map(); can=null; const fwd=me?N:-N;
      for(const i of own){ const gr=i+fwd; if(own.has(gr)&&v.terrain[gr]!==MOUNT&&!mine.board[i]&&(!mine.board[gr]||gr===mine.castle[me].gr)) tgt.set(i,{cmd:cmd({a:"castle",c:i,gr})}); } }
    else if(sel!=null){ tgt=new Map(); for(const i of own) if(i!==sel&&i!==mine.castle[me].c&&canStand({terrain:v.terrain},mine.board[sel].k,i)) tgt.set(i,{cmd:cmd({a:"place",x:sel,y:i})}); }
    return head(ui.castleMode?"Tap where the castle goes (its green is in front)":sel==null?"Deploy: tap one of your men":"Tap where it goes")+boardHtml(v,mine.board,mine.castle,Object.assign({sel,tgt,can},o))+panHtml(ui)+
      '<div class="row two"><button id="castle" class="plain" data-castle="1">'+(ui.castleMode?"Cancel castle move":"Move castle")+'</button><button id="shuffle" class="plain" '+cmd({a:"shuffle"})+'>Random</button><button id="ready" '+cmd({a:"ready"})+'>Ready</button></div>'+keyHtml(true);
  }
  const turn=v.phase==="playing"&&v.turn===me, from=new Set(mine.acts.map(a=>a.from)), sel=turn&&from.has(ui.sel)?ui.sel:null;
  let tgt=null; if(sel!=null){ tgt=new Map(); for(const a of mine.acts) if(a.from===sel){ const t=a.shoot!=null?a.shoot:a.to;
    tgt.set(t,{shoot:a.shoot,cmd:cmd(a.shoot!=null?{a:"act",from:sel,shoot:a.shoot,n:v.n}:{a:"act",from:sel,to:a.to,n:v.n})}); } }
  const title=v.phase==="done"?(v.winner===me?"You win!":v.winner===null?"Draw":"You lose"):turn?(sel==null?"Your turn: tap a man to move (any number, each once)":"Tap where it goes"+(tgt&&[...tgt.values()].some(x=>x.shoot!=null)?" (red ring = shoot)":"")):esc(v.names[v.turn])+" is moving…";
  let h=head(title)+boardHtml(v,mine.board,mine.castle,Object.assign({sel,tgt,can:turn?from:null},o))+panHtml(ui)+logHtml(v)+takenHtml(v)+keyHtml(false);
  if(v.phase==="done") h+='<p id="news">'+esc(v.note)+'</p><button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Play again</button>';
  else { if(turn) h+='<button id="end" class="wide" '+(v.used.length||!mine.acts.length?cmd({a:"end",n:v.n}):"disabled")+'>End turn'+(v.used.length?" ("+v.used.length+" moved)":"")+'</button>';
    h+='<button id="resign" class="plain" data-confirm="Resign this game?" '+cmd({a:"resign",n:v.n})+'>Resign</button>'; }
  return h+keyHtml(false);
};
T.tap=(d,ui)=>{
  if(d.pan){ if(d.pan==="whole"){ ui.whole=!ui.whole; return; } if(ui.vr==null){ ui.vr=12; ui.vc=6; }
    const st=6; /* arrows move the window as you see it */
    if(d.pan==="up") ui.vr=Math.max(0,ui.vr-st); if(d.pan==="down") ui.vr=Math.min(N-12,ui.vr+st);
    if(d.pan==="left") ui.vc=Math.max(0,ui.vc-st); if(d.pan==="right") ui.vc=Math.min(N-12,ui.vc+st); return; }
  if(d.castle){ ui.castleMode=!ui.castleMode; ui.sel=null; return; }
  const i=+d.sq; ui.sel=ui.sel===i?null:i; };
T.hasHelp=true; T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>500; T.bot=t=>G.think(t.game,rnd);
T.newGame=old=>old&&old.v===1&&old.terrain&&old.castle?old:G.newGame();
T.options=[{key:"level",label:"Computer",choices:[["1","Easy"],["2","Normal"]]},{key:"map",label:"Board",choices:[["rand","Random board"],["mine","My pieces, as arranged"],["shuffled","My pieces, shuffled"]]}];
/* private names: this device's own names for the game, the men and the two sides (set in theme.html, kept only in this browser).
   The engine keeps the plain names; only what is drawn on this screen is changed. */
const CANON=["Fiefdom","King","Prince","Duke","Knight","Archer","Sergeant","Pikeman","Squire","Gold","Silver"], LAB0=Object.assign({},LAB), KEYS="KPDNASIQ";
let nameMap=null;
function prepNames(){ nameMap=null; Object.assign(LAB,LAB0); const th=root.Theme&&root.Theme.get&&root.Theme.get("fief"); if(!th) return;
  const mine=[th.title].concat(th.pieces,th.sides), m={}; let any=false; CANON.forEach((o,i)=>{ if(mine[i]&&mine[i]!==o){ m[o]=mine[i]; any=true; } });
  th.pieces.forEach((n,i)=>{ if(n!==CANON[i+1]) LAB[KEYS[i]]=n.slice(0,2).replace(/^./,c=>c.toUpperCase()); }); if(any) nameMap=m; }
const loc=h=>nameMap&&typeof h==="string"?h.replace(new RegExp("\\b("+CANON.join("|")+")(s?)\\b","g"),(x,w,pl)=>nameMap[w]?nameMap[w]+pl:x):h;
for(const f of ["tableHtml","phoneHtml","status"]){ const inner=T[f]; T[f]=(...a)=>{ prepNames(); return loc(inner(...a)); }; }
G.table=T;
(root.Games=root.Games||{}).fief=G;
})(typeof window!=="undefined"?window:globalThis);
