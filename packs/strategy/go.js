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
  if(g.passes>=2){ g.phase="scoring"; g.dead=[]; g.agree=[false,false]; g.note="Both passed. Tap groups that are dead, then both press Agree."; g.seats.forEach((id,k)=>{ if(isCpu(id)) g.agree[k]=true; }); if(g.agree[0]&&g.agree[1]){ if(+g.opts.level>=2) g.dead=G.suggestDead(g); return finish(g); } } g.n++; return true; };
G.resign=(g,s)=>{ if(g.phase!=="playing"&&g.phase!=="scoring") return false; g.phase="done"; g.winner=1-s; g.result=SIDES[1-s]+" wins by resignation."; g.note=g.result; g.n++; return true; };
/* scoring: toggle a whole group dead or alive; changing the marks clears agreement */
G.mark=(g,s,i)=>{ if(g.phase!=="scoring"||!g.board[i]) return false; const grp=group(g.board,g.size,i).stones, dead=new Set(g.dead), all=grp.every(x=>dead.has(x));
  for(const x of grp) all?dead.delete(x):dead.add(x); g.dead=[...dead]; g.agree=[false,false]; g.seats.forEach((id,k)=>{ if(isCpu(id)) g.agree[k]=true; }); g.n++; return true; };
G.agree=(g,s)=>{ if(g.phase!=="scoring"||g.agree[s]) return false; g.agree[s]=true; if(g.agree[0]&&g.agree[1]) return finish(g); g.n++; return true; };
G.resume=(g,s)=>{ if(g.phase!=="scoring") return false; g.phase="playing"; g.passes=0; g.turn=s; g.dead=[]; g.agree=[false,false]; g.note="Play resumes. "+SIDES[g.turn]+" to move."; g.n++; return true; };
function finish(g){ const sc=score(g.board,g.size,g.dead,g.komi); g.phase="done"; g.winner=sc.diff>0?0:1;
  g.result=(sc.diff>0?"Black":"White")+" wins by "+Math.abs(sc.diff)+" (Black "+sc.black+", White "+sc.white+").";
  g.note=g.result; g.n++; return true; }
G.autoMark=(g,s)=>{ if(g.phase!=="scoring") return false; g.dead=G.suggestDead(g); g.agree=[false,false]; g.seats.forEach((id,k)=>{ if(isCpu(id)) g.agree[k]=true; }); g.n++; return true; };
G.takeOver=(g,s)=>{ if(isCpu(g.seats[s])||g.phase==="done"||g.phase==="waiting") return false; g.seats[s]="cpu1"; g.names[s]+=" (computer)"; if(g.phase==="scoring") g.agree[s]=true; g.n++; return true; };

/* the computer: a simple player. Take a capture, save a group in atari, otherwise play near stones on good points and keep its own eyes. */
function eyeLike(b,size,i,col){ return nb(size,i).every(y=>b[y]===col); }
G.chooseEasy=(g,s,rnd)=>{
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

/* ---- the normal computer: influence-based territory estimate plus tactics ---- */
/* Bouzy-style influence: stones push +-128 outward (dilation x5) then erode (x21). > 0 Black, < 0 White */
function influence(b,size){
  const N=b.length, nbs=Array.from({length:N},(_,i)=>nb(size,i)); let v=b.map(x=>x===1?128:x===2?-128:0);
  const dilate=()=>{ const o=v.slice(); for(let i=0;i<N;i++){ let pos=0,neg=0; for(const j of nbs[i]){ if(v[j]>0) pos++; else if(v[j]<0) neg++; }
      if(v[i]>=0&&neg===0) o[i]=v[i]+pos; else if(v[i]<=0&&pos===0) o[i]=v[i]-neg; } v=o; };
  const erode=()=>{ const o=v.slice(); for(let i=0;i<N;i++){ if(v[i]>0){ let n=0; for(const j of nbs[i]) if(v[j]<=0) n++; o[i]=Math.max(0,v[i]-n); } else if(v[i]<0){ let n=0; for(const j of nbs[i]) if(v[j]>=0) n++; o[i]=Math.min(0,v[i]+n); } } v=o; };
  for(let k=0;k<5;k++) dilate(); for(let k=0;k<21;k++) erode(); return v; }
const terrDiff=(v)=>{ let d=0; for(const x of v) d+=x>0?1:x<0?-1:0; return d; }; /* Black minus White */
/* a point that is a real eye for col: every neighbour is col and (inside the board) at most one diagonal is not */
function trueEye(b,size,i,col){ const r=Math.floor(i/size), c=i%size; if(!nb(size,i).every(y=>b[y]===col)) return false; let bad=0, tot=0;
  for(const [dr,dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]){ const y=r+dr, x=c+dc; if(y<0||y>=size||x<0||x>=size){ bad+=0; continue; } tot++; if(b[y*size+x]!==col) bad++; }
  const edge=tot<4; return edge?bad===0:bad<=1; }
/* groups that look dead: mostly inside enemy influence, or squeezed to 2 or fewer liberties with no eyes */
G.suggestDead=(g)=>{ const b=g.board, size=g.size, v=influence(b,size), seen=new Set(), dead=[];
  for(let i=0;i<b.length;i++){ if(!b[i]||seen.has(i)) continue; const gr=group(b,size,i); gr.stones.forEach(x=>seen.add(x)); const col=b[i], sgn=col===1?1:-1;
    let against=0; for(const x of gr.stones) if(v[x]*sgn<0) against++; let eyes=0; for(const l of gr.libs) if(trueEye(b,size,l,col)) eyes++;
    const dying=eyes<2&&(against*2>gr.stones.length||(gr.libs.size<=2&&gr.stones.length<=3&&against>0)); if(dying) dead.push(...gr.stones); }
  return dead; };
const safeStones=(b,size,i)=>group(b,size,i).libs.size;
G.choose=(g,s,rnd)=>{
  if(+g.opts.level===1) return G.chooseEasy(g,s,rnd);
  const b=g.board, size=g.size, col=s+1, N=size*size, sgn=s?-1:1, stones=b.filter(x=>x).length;
  const base=terrDiff(influence(b,size))*sgn, star=new Set(); for(const r of STAR[size]) for(const c of STAR[size]) star.add(r*size+c);
  const near=new Set(); for(let i=0;i<N;i++) if(b[i]) for(let dr=-3;dr<=3;dr++) for(let dc=-3;dc<=3;dc++){ const r=Math.floor(i/size)+dr, c=i%size+dc; if(r>=0&&r<size&&c>=0&&c<size) near.add(r*size+c); }
  let best=-1, bv=-Infinity, bestTactical=0;
  for(let i=0;i<N;i++){ if(b[i]) continue; if(stones>=4&&!near.has(i)) continue; const r=tryPlay(b,size,i,col); if(!r) continue; if(g.prev!==null&&keyOf(r.board)===g.prev) continue;
    if(trueEye(b,size,i,col)&&!r.captured) continue; /* never fill our own eye */
    let v=0, tactical=0; const own=group(r.board,size,i);
    if(own.libs.size===1&&!r.captured){ v-=40; } /* self-atari */
    tactical+=r.captured*12;
    /* rescue our groups in atari; attack enemy groups */
    const adj=new Set(); for(const y of nb(size,i)) if(b[y]===col){ const g0=group(b,size,y); if(!adj.has(g0.stones[0])){ adj.add(g0.stones[0]); if(g0.libs.size===1&&own.libs.size>=2) tactical+=8+g0.stones.length*2; else if(g0.libs.size===2&&own.libs.size>=3) tactical+=2; } }
    for(const y of nb(size,i)) if(b[y]===3-col){ const g1=group(r.board,size,y); if(g1.libs.size===1) tactical+=5+g1.stones.length*2; else if(g1.libs.size===2) tactical+=1.5; }
    /* connect two of our groups */
    if(adj.size>=2) tactical+=2;
    v+=tactical;
    v+=Math.min(own.libs.size,5)*0.6;
    /* territory estimate after the move (the heart of the evaluation) */
    const after=terrDiff(influence(r.board,size))*sgn; v+=(after-base)*1.0;
    const rr=Math.floor(i/size), cc=i%size, edge=Math.min(rr,cc,size-1-rr,size-1-cc);
    if(stones<10){ if(star.has(i)) v+=3; if(edge<2) v-=4; } else if(edge===0) v-=1.5;
    v+=rnd(100)/100*0.5;
    if(v>bv){ bv=v; best=i; bestTactical=tactical; } }
  g._cpuValue=bv; /* the thinker passes when nothing is worth playing */
  if(best<0) return -1; if(stones>12&&bv<0.6&&bestTactical<1) return -1; return best; };
/* the computer passes when the opponent passed and it is not behind on area, or nothing useful is left */
G.think=(g,rnd)=>{
  if(g.phase==="scoring"){ const s=g.seats.findIndex((id,k)=>isCpu(id)&&!g.agree[k]); if(s<0) return false;
    if(+g.opts.level>=2&&g.dead.length){ const sug=new Set(G.suggestDead(g)); const grp=new Set(); let bad=false;
      for(const d of g.dead){ if(grp.has(d)) continue; const gs=group(g.board,g.size,d).stones; gs.forEach(x=>grp.add(x)); if(!gs.some(x=>sug.has(x))){ bad=true; break; } }
      if(bad){ g.dead=[]; g.agree=[false,false]; g.seats.forEach((id,k)=>{ if(isCpu(id)) g.agree[k]=false; }); g.note="The computer does not think those stones are dead. Play on."; return G.resume(g,s)&&(g.note="The computer does not think those stones are dead. Play on.",true); } }
    return G.agree(g,s); }
  if(g.phase!=="playing"||!isCpu(g.seats[g.turn])) return false; const s=g.turn;
  if(g.passes>=1){ const sc=score(g.board,g.size,[],g.komi); if((s===0&&sc.diff>0)||(s===1&&sc.diff<0)) return G.pass(g,s); }
  const i=g.moves>g.size*g.size*1.2?-1:G.choose(g,s,rnd);
  return i<0?G.pass(g,s):G.play(g,s,i); };

/* ---------------- screens ---------------- */
if(!root.document){ (root.Games=root.Games||{}).go=G; return; }
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const T={}, rnd=n=>root.Cards.randInt(n), seats=p=>p.slice(0,2);
T.command=(t,id,c,people)=>{ const g=t.game; if(!seats(people).some(p=>p.id===id)) return false;
  if(c.a==="start") return c.n===g.n&&G.start(g,seats(people),rnd);
  const s=g.seats.indexOf(id); if(s<0||c.n!==g.n) return false;
  if(c.a==="play") return G.play(g,s,+c.i); if(c.a==="pass") return G.pass(g,s); if(c.a==="suggest") return G.autoMark(g,s); if(c.a==="mark") return G.mark(g,s,+c.i); if(c.a==="agree") return G.agree(g,s);
  if(c.a==="resume") return G.resume(g,s); if(c.a==="resign") return G.resign(g,s); return false; };
T.main={label:t=>t.game.phase==="done"?"Play again":"Start the game",quiet:true,onPhone:()=>true,can:(t,people)=>(t.game.phase==="waiting"||t.game.phase==="done")&&people.length>0,run:(t,people)=>G.start(t.game,seats(people),rnd),auto:()=>false};
T.skip={label:"Let the computer take this seat",confirm:"Hand this player's stones to the computer?",can:t=>(t.game.phase==="playing"&&!isCpu(t.game.seats[t.game.turn]))||t.game.phase==="scoring",run:t=>G.takeOver(t.game,t.game.phase==="scoring"?(t.game.agree[0]?1:0):t.game.turn)};
T.view=(t,people)=>{ const g=t.game, sc=g.phase==="scoring"||g.phase==="done"?G.score(g.board,g.size,g.dead,g.komi):null;
  return {game:"go",n:g.n,phase:g.phase,size:g.size,komi:g.komi,board:g.board,turn:g.turn,last:g.last,passes:g.passes,caps:g.caps,dead:g.dead,agree:g.agree,winner:g.winner,result:g.result,note:g.note,score:sc,
  names:g.names,ids:g.seats,turnId:g.phase==="playing"?g.seats[g.turn]:null,seatsHere:seats(people).map(p=>({id:p.id,name:p.name}))}; };
function boardHtml(v,o){
  o=o||{}; const S=v.size, stars=new Set(); for(const r of STAR[S]) for(const c of STAR[S]) stars.add(r*S+c); const dead=new Set(v.dead||[]);
  let h='<div class="gob" id="board" style="grid-template-columns:repeat('+S+',1fr);grid-template-rows:repeat('+S+',1fr)">';
  for(let i=0;i<S*S;i++){ const r=Math.floor(i/S), c=i%S, x=v.board[i]; let cls="gp"+(r===0?" et":"")+(r===S-1?" eb":"")+(c===0?" el":"")+(c===S-1?" er":"")+(stars.has(i)?" star":""), attr="";
    if(o.sel===i) cls+=" sel"; if(v.last===i) cls+=" lastm";
    if(o.mark&&x) attr=cmd({a:"mark",i,n:v.n}); else if(o.tap&&!x) attr=' data-sq="'+i+'"';
    h+='<button class="'+cls+'" id="g'+i+'" '+(attr||"disabled")+' aria-label="'+(x?SIDES[x-1]+" stone":"empty")+' '+(r+1)+','+(c+1)+'">'+(x?'<span class="st s'+x+(dead.has(i)?" dead":"")+'"></span>':o.sel===i?'<span class="st s'+(o.me+1)+' ghost"></span>':"")+'</button>'; }
  return h+'</div>';
}
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
const capsHtml=v=>'<p class="dim" id="score">'+[0,1].map(s=>esc(v.names[s])+" ("+SIDES[s]+") captured "+v.caps[s]).join(" — ")+(v.komi?" · komi "+v.komi:"")+'</p>';
const scoreHtml=v=>v.score?'<p id="news">Black '+v.score.black+' · White '+v.score.white+(v.phase==="scoring"?" (counting stones and surrounded empty points, dim stones removed)":"")+'</p>':"";
const KEY='<details class="amkey"><summary>How to play</summary><ul class="dim">'+
  '<li>Black and White take turns placing a stone on an empty crossing. Tap the crossing, check the faint stone, then press Play.</li>'+
  '<li>Stones in a connected group need an empty crossing next to the group (a liberty). A group with none is captured and removed.</li>'+
  '<li>You may not play a stone that leaves your own group with no liberties, unless it captures. Ko: you may not retake at once and repeat the position before; play elsewhere first.</li>'+
  '<li>Pass when there is nothing useful left. Two passes in a row end the game.</li>'+
  '<li>Then tap each group that cannot live to mark it dead, and both press Agree. If you disagree, Play on resumes the game.</li>'+
  '<li>Score: your stones plus empty crossings only you surround. White gets komi (6.5) for moving second. More points wins.</li></ul></details>';
T.tableHtml=v=>v.phase==="waiting"?'<p>Go for two, or one against the computer. Choose the board size in the options.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :'<div class="big">'+boardHtml(v,{})+capsHtml(v)+scoreHtml(v)+'<p id="fight">'+esc(v.note)+'</p>'+KEY+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?v.result:v.phase==="scoring"?"Both passed: mark dead stones and agree.":esc(v.names[v.turn])+" ("+SIDES[v.turn]+") to play.";
T.phoneHtml=(v,id,ui)=>{
  const here=v.seatsHere.some(s=>s.id===id), me=v.ids?v.ids.indexOf(id):-1;
  if(v.phase==="waiting") return head("Go")+'<p class="dim">Surround more of the board than your opponent.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>')+KEY;
  if(me<0) return head("Watching")+boardHtml(v,{})+capsHtml(v)+scoreHtml(v)+KEY;
  if(ui.nc!==v.n){ ui.nc=v.n; ui.sel=null; }
  if(v.phase==="done") return head(v.winner===me?"You win!":"You lose")+boardHtml(v,{})+capsHtml(v)+'<p id="news">'+esc(v.result)+'</p><button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Play again</button>'+KEY;
  if(v.phase==="scoring"){
    return head("Mark dead stones")+boardHtml(v,{mark:true})+scoreHtml(v)+'<p class="dim">Tap a group to mark it dead (or bring it back). '+[0,1].map(s=>esc(v.names[s])+(v.agree[s]?" agreed":" has not agreed")).join(", ")+'.</p>'+
      '<button id="suggest" class="plain" '+cmd({a:"suggest",n:v.n})+'>Suggest dead stones</button><div class="row two"><button id="agree" '+(v.agree[me]?"disabled":cmd({a:"agree",n:v.n}))+'>Agree</button><button id="resume" class="plain" '+cmd({a:"resume",n:v.n})+'>Play on</button></div>'+KEY; }
  const mine=v.turn===me, sel=mine&&ui.sel!=null&&v.board[ui.sel]===0?ui.sel:null;
  const title=mine?(sel==null?"Your move: tap a crossing":"Press Play to place it"):esc(v.names[v.turn])+" is thinking…";
  let h=head(title)+boardHtml(v,{tap:mine,sel,me})+capsHtml(v)+'<p id="fight" class="dim">'+esc(v.note)+'</p>';
  if(mine) h+='<div class="row two"><button id="play" '+(sel==null?"disabled":cmd({a:"play",i:sel,n:v.n}))+'>Play</button><button id="pass" class="plain" '+cmd({a:"pass",n:v.n})+'>Pass</button></div>';
  h+='<button id="resign" class="plain" data-confirm="Resign this game?" '+cmd({a:"resign",n:v.n})+'>Resign</button>';
  return h+KEY;
};
T.tap=(d,ui)=>{ const i=+d.sq; ui.sel=ui.sel===i?null:i; };
T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>600; T.bot=t=>G.think(t.game,rnd);
T.newGame=old=>old&&old.v===1&&old.board&&old.caps?old:G.newGame();
T.options=[{key:"size",label:"Board",choices:[["9","9×9"],["13","13×13"],["19","19×19"]]},{key:"handi",label:"Handicap",choices:[["0","None"],["2","2 stones"],["3","3"],["4","4"],["5","5"]]},{key:"level",label:"Computer",choices:[["1","Easy"],["2","Normal"]]}];
G.table=T;
(root.Games=root.Games||{}).go=G;
})(typeof window!=="undefined"?window:globalThis);
