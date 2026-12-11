"use strict";
/* Go. Board 9, 13 or 19. Black (side 0) plays first; White (side 1) gets komi. Stones with no liberties are captured; a move that would leave your own
   group with no liberties (and captures nothing) is not allowed; a move may not recreate the position before your opponent's last move (simple ko).
   Two passes in a row end play; then both players mark dead stones and agree, and area scoring counts stones plus empty points only one colour touches.
   Handicap: Black starts with 0, 2, 3, 4 or 5 stones and White moves first. Squares are r*size+c. Board values: 0 empty, 1 Black, 2 White. */
(function(root){
const SIDES=["Black","White"], STAR={9:[2,4,6],13:[3,6,9],19:[3,9,15]};
const nb=(size,i)=>{ const r=Math.floor(i/size), c=i%size, o=[]; if(r>0)o.push(i-size); if(r<size-1)o.push(i+size); if(c>0)o.push(i-1); if(c<size-1)o.push(i+1); return o; };
/* the group containing i and its liberties */
function group(b,size,i){ const col=b[i], seen=new Set([i]), libs=new Set(), st=[i];
  while(st.length){ const x=st.pop(); for(const y of nb(size,x)){ if(b[y]===0) libs.add(y); else if(b[y]===col&&!seen.has(y)){ seen.add(y); st.push(y); } } }
  return {stones:[...seen],libs}; }
/* play col at i on a copy: returns {board,captured} or null if illegal (occupied or suicide) */
function tryPlay(b,size,i,col){ if(b[i]!==0) return null; const n=b.slice(); n[i]=col; let cap=0;
  for(const y of nb(size,i)) if(n[y]===3-col){ const g=group(n,size,y); if(!g.libs.size){ for(const s of g.stones) n[s]=0; cap+=g.stones.length; } }
  if(!group(n,size,i).libs.size) return null; return {board:n,captured:cap}; }
const keyOf=b=>b.join("");
/* area score: stones plus empty regions that touch only one colour; dead = Set of squares to remove first */
function score(b,size,dead,komi){
  const n=b.slice(); for(const d of dead||[]) n[d]=0; const t=[0,0], seen=new Set();
  for(let i=0;i<n.length;i++){ if(n[i]){ t[n[i]-1]++; continue; } if(seen.has(i)) continue;
    const reg=[i], touch=new Set(); seen.add(i); for(let k=0;k<reg.length;k++) for(const y of nb(size,reg[k])){ if(n[y]===0){ if(!seen.has(y)){ seen.add(y); reg.push(y); } } else touch.add(n[y]); }
    if(touch.size===1) t[[...touch][0]-1]+=reg.length; }
  return {black:t[0],white:t[1]+komi,diff:t[0]-t[1]-komi}; }
/* groups that are dead in a quick guess: groups with at most one liberty region that the computer would also remove? keep simple: none */

const G={id:"go",name:"Go",maxPlayers:2,SIDES,STAR,group,tryPlay,score,nb};
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu"); G.isCpu=isCpu;
const HANDI={9:{2:[[6,2],[2,6]],3:[[6,2],[2,6],[6,6]],4:[[6,2],[2,6],[6,6],[2,2]],5:[[6,2],[2,6],[6,6],[2,2],[4,4]]},
  13:{2:[[9,3],[3,9]],3:[[9,3],[3,9],[9,9]],4:[[9,3],[3,9],[9,9],[3,3]],5:[[9,3],[3,9],[9,9],[3,3],[6,6]]},
  19:{2:[[15,3],[3,15]],3:[[15,3],[3,15],[15,15]],4:[[15,3],[3,15],[15,15],[3,3]],5:[[15,3],[3,15],[15,15],[3,3],[9,9]]}};
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{size:"9",handi:"0",komi:"6.5",level:"2"},size:9,komi:6.5,seats:[null,null],names:["",""],board:Array(81).fill(0),turn:0,prev:null,
  last:null,passes:0,caps:[0,0],dead:[],agree:[false,false],winner:null,result:null,note:"",moves:0});
G.start=(g,people,rnd)=>{
  if(g.phase==="playing"||g.phase==="scoring"||!people.length) return false; const h=people.slice(0,2), size=+g.opts.size||9, hc=+g.opts.handi||0;
  g.seats=h.length===2?[h[0].id,h[1].id]:[h[0].id,"cpu1"]; g.names=h.length===2?[h[0].name,h[1].name]:[h[0].name,"Computer"];
  g.size=size; g.komi=hc?0.5:+g.opts.komi; g.board=Array(size*size).fill(0);
  if(hc&&HANDI[size][hc]) for(const [r,c] of HANDI[size][hc]) g.board[r*size+c]=1;
  Object.assign(g,{phase:"playing",turn:hc?1:0,prev:null,last:null,passes:0,caps:[0,0],dead:[],agree:[false,false],winner:null,result:null,moves:0,note:hc?"Handicap stones placed. White moves first.":"",n:g.n+1});
  return true; };
G.play=(g,s,i)=>{ if(g.phase!=="playing"||g.turn!==s||!(i>=0&&i<g.board.length)) return false; const col=s+1, r=tryPlay(g.board,g.size,i,col); if(!r) return false;
  if(g.prev!==null&&keyOf(r.board)===g.prev) return false; /* ko */
  g.prev=keyOf(g.board); g.board=r.board; g.caps[s]+=r.captured; g.last=i; g.passes=0; g.turn=1-s; g.moves++; g.note=r.captured?SIDES[s]+" captured "+r.captured+".":""; g.n++; return true; };
G.pass=(g,s)=>{ if(g.phase!=="playing"||g.turn!==s) return false; g.passes++; g.last=null; g.prev=keyOf(g.board); g.turn=1-s; g.moves++; g.note=SIDES[s]+" passed.";
  if(g.passes>=2){ g.phase="scoring"; g.dead=[]; g.agree=[false,false]; g.note="Both passed. Tap groups that are dead, then both press Agree."; g.seats.forEach((id,k)=>{ if(isCpu(id)) g.agree[k]=true; }); if(g.agree[0]&&g.agree[1]) return finish(g); } g.n++; return true; };
G.resign=(g,s)=>{ if(g.phase!=="playing"&&g.phase!=="scoring") return false; g.phase="done"; g.winner=1-s; g.result=SIDES[1-s]+" wins by resignation."; g.note=g.result; g.n++; return true; };
/* scoring: toggle a whole group dead or alive; changing the marks clears agreement */
G.mark=(g,s,i)=>{ if(g.phase!=="scoring"||!g.board[i]) return false; const grp=group(g.board,g.size,i).stones, dead=new Set(g.dead), all=grp.every(x=>dead.has(x));
  for(const x of grp) all?dead.delete(x):dead.add(x); g.dead=[...dead]; g.agree=[false,false]; g.seats.forEach((id,k)=>{ if(isCpu(id)) g.agree[k]=true; }); g.n++; return true; };
G.agree=(g,s)=>{ if(g.phase!=="scoring"||g.agree[s]) return false; g.agree[s]=true; if(g.agree[0]&&g.agree[1]) return finish(g); g.n++; return true; };
G.resume=(g,s)=>{ if(g.phase!=="scoring") return false; g.phase="playing"; g.passes=0; g.turn=s; g.dead=[]; g.agree=[false,false]; g.note="Play resumes. "+SIDES[g.turn]+" to move."; g.n++; return true; };
function finish(g){ const sc=score(g.board,g.size,g.dead,g.komi); g.phase="done"; g.winner=sc.diff>0?0:1;
  g.result=(sc.diff>0?"Black":"White")+" wins by "+Math.abs(sc.diff)+" (Black "+sc.black+", White "+sc.white+").";
  g.note=g.result; g.n++; return true; }
G.takeOver=(g,s)=>{ if(isCpu(g.seats[s])||g.phase==="done"||g.phase==="waiting") return false; g.seats[s]="cpu1"; g.names[s]+=" (computer)"; if(g.phase==="scoring") g.agree[s]=true; g.n++; return true; };

/* the computer: a simple player. Take a capture, save a group in atari, otherwise play near stones on good points and keep its own eyes. */
function eyeLike(b,size,i,col){ return nb(size,i).every(y=>b[y]===col); }
G.choose=(g,s,rnd)=>{
  const b=g.board, size=g.size, col=s+1, N=size*size, lvl=+g.opts.level||2; let best=-1, bv=-Infinity;
  const star=new Set(); for(const r of STAR[size]) for(const c of STAR[size]) star.add(r*size+c);
  const stones=b.filter(x=>x).length;
  for(let i=0;i<N;i++){ if(b[i]) continue; const r=tryPlay(b,size,i,col); if(!r) continue; if(g.prev!==null&&keyOf(r.board)===g.prev) continue;
    let v=rnd(100)/100*(lvl>=2?0.6:3);
    if(eyeLike(b,size,i,col)&&nb(size,i).length>2) { /* filling our own eye point: only if it is not an eye of ours */ const me=group(b,size,nb(size,i)[0]); if(me.libs.size>2) continue; }
    v+=r.captured*10;
    /* rescue: our groups in atari that gain liberties */
    for(const y of nb(size,i)) if(b[y]===col){ const g0=group(b,size,y); if(g0.libs.size===1&&g0.libs.has(i)){ const g1=group(r.board,size,i); v+=6+g1.libs.size; } }
    /* attack: enemy groups put in atari */
    for(const y of nb(size,i)) if(b[y]===3-col){ const g1=group(r.board,size,y); if(g1.libs.size===1) v+=4; else if(g1.libs.size===2) v+=1; }
    const own=group(r.board,size,i); v+=Math.min(own.libs.size,4)*0.8; if(own.libs.size===1) v-=12;
    /* position: stars early, edges late, near other stones */
    const rr=Math.floor(i/size), cc=i%size, edge=Math.min(rr,cc,size-1-rr,size-1-cc);
    if(stones<8){ if(star.has(i)) v+=3; v+=Math.min(edge,3)*0.7; } else v+=Math.min(edge,2)*0.5;
    let near=0; for(let dr=-2;dr<=2;dr++) for(let dc=-2;dc<=2;dc++){ const y=rr+dr, x=cc+dc; if(y>=0&&y<size&&x>=0&&x<size&&b[y*size+x]) near++; } v+=Math.min(near,4)*0.5;
    if(v>bv){ bv=v; best=i; } }
  return best; };
/* the computer passes when the opponent passed and it is not behind on area, or nothing useful is left */
G.think=(g,rnd)=>{
  if(g.phase==="scoring"){ const s=g.seats.findIndex((id,k)=>isCpu(id)&&!g.agree[k]); return s>=0&&G.agree(g,s); }
  if(g.phase!=="playing"||!isCpu(g.seats[g.turn])) return false; const s=g.turn;
  if(g.passes>=1){ const sc=score(g.board,g.size,[],g.komi); if((s===0&&sc.diff>0)||(s===1&&sc.diff<0)) return G.pass(g,s); }
  const i=g.moves>g.size*g.size*1.2?-1:G.choose(g,s,rnd);
  return i<0?G.pass(g,s):G.play(g,s,i); };

(root.Games=root.Games||{}).go=G;
})(typeof window!=="undefined"?window:globalThis);
