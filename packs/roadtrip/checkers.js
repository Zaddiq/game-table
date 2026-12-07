"use strict";
/* Checkers (American draughts): 8x8, men step and jump forward, kings both ways, jumping is required, multi-jumps continue, a man that reaches the far row
   becomes a king and stops. Red moves first, from the bottom. Two people, or one against the computer (easy, medium, hard). 40 moves without a capture
   or a man moving is a draw. */
(function(root){
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const NAMES=["Red","White"], rc=i=>[i>>3,i&7], at=(r,c)=>r<0||r>7||c<0||c>7?-1:r*8+c;
const sideOf=p=>p==="r"||p==="R"?0:p==="w"||p==="W"?1:-1, isKing=p=>p==="R"||p==="W";
const startBoard=()=>{ const b=Array(64).fill(""); for(let r=0;r<8;r++) for(let c=0;c<8;c++) if((r+c)%2===1){ if(r<3) b[r*8+c]="w"; else if(r>4) b[r*8+c]="r"; } return b; };
const dirs=(p)=>isKing(p)?[[-1,-1],[-1,1],[1,-1],[1,1]]:sideOf(p)===0?[[-1,-1],[-1,1]]:[[1,-1],[1,1]];
const crown=(p,r)=>(p==="r"&&r===0)||(p==="w"&&r===7);
/* every complete jump sequence for the piece on square i */
function jumpsFrom(b,i){
  const out=[], p=b[i], side=sideOf(p);
  (function go(pos,king,path,caps){
    let more=false; const [r,c]=rc(pos), pc=king?(side?"W":"R"):p;
    for(const [dr,dc] of dirs(king?(side?"W":"R"):p)){
      const o=at(r+dr,c+dc), l=at(r+2*dr,c+2*dc); if(o<0||l<0||caps.includes(o)) continue;
      if(sideOf(b[o])!==1-side||(b[l]&&l!==i)) continue;
      more=true; const k2=king||crown(p,rc(l)[0]); const np=path.concat(l), nc=caps.concat(o);
      if(!king&&k2) out.push({path:np,caps:nc}); else go(l,k2,np,nc);
    }
    if(!more&&caps.length) out.push({path:path.slice(),caps:caps.slice()});
  })(i,isKing(p),[i],[]);
  return out;
}
function genMoves(b,side){
  const jumps=[], steps=[];
  for(let i=0;i<64;i++){ const p=b[i]; if(sideOf(p)!==side) continue; jumps.push(...jumpsFrom(b,i));
    const [r,c]=rc(i); for(const [dr,dc] of dirs(p)){ const t=at(r+dr,c+dc); if(t>=0&&!b[t]) steps.push({path:[i,t],caps:[]}); } }
  return jumps.length?jumps:steps;
}
function applyMove(b,m){ const n=b.slice(), from=m.path[0], to=m.path[m.path.length-1]; let p=n[from]; n[from]=""; for(const x of m.caps) n[x]=""; if(crown(p,rc(to)[0])) p=p.toUpperCase(); n[to]=p; return n; }
/* the computer: negamax with alpha-beta; material, kings, advancement, the centre and the back row */
function evaluate(b,side){ let s=0;
  for(let i=0;i<64;i++){ const p=b[i]; if(!p) continue; const q=sideOf(p), [r,c]=rc(i); let v=isKing(p)?165:100;
    if(!isKing(p)) v+=(q===0?7-r:r)*4+((q===0&&r===7)||(q===1&&r===0)?6:0); v+=(3.5-Math.abs(c-3.5))*1.5+(3.5-Math.abs(r-3.5))*1.5; s+=q===side?v:-v; }
  return s; }
function search(b,side,depth,alpha,beta,ext){
  const mv=genMoves(b,side); if(!mv.length) return -10000-depth;
  if(depth<=0&&!(mv[0].caps.length&&ext<4)) return evaluate(b,side);
  let best=-Infinity;
  for(const m of mv){ const v=-search(applyMove(b,m),1-side,depth-1,-beta,-alpha,depth<=0?ext+1:ext); if(v>best) best=v; if(v>alpha) alpha=v; if(alpha>=beta) break; }
  return best;
}
function choose(b,side,depth,rnd){
  const mv=genMoves(b,side); if(mv.length<2) return mv[0]; let best=[], bv=-Infinity;
  for(const m of mv){ const v=-search(applyMove(b,m),1-side,depth-1,-Infinity,-bv+1,0); if(v>bv+0.001){ bv=v; best=[m]; } else if(Math.abs(v-bv)<=0.001) best.push(m); }
  return best[rnd(best.length)];
}
const G={id:"checkers",name:"Checkers",maxPlayers:2,genMoves,applyMove,choose,startBoard};
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{level:4,side:0},seats:[null,null],names:["",""],board:startBoard(),turn:0,last:null,still:0,winner:null,note:"",moves:0});
G.start=(g,people)=>{
  if(g.phase==="playing"||!people.length) return false; const h=people.slice(0,2);
  if(h.length===2){ g.seats=[h[0].id,h[1].id]; g.names=[h[0].name,h[1].name]; }
  else { const me=g.opts.side===1?1:0; g.seats=["cpu1","cpu1"]; g.seats[me]=h[0].id; g.names=["Computer","Computer"]; g.names[me]=h[0].name; g.seats[1-me]="cpu1"; }
  Object.assign(g,{phase:"playing",board:startBoard(),turn:0,last:null,still:0,winner:null,note:"",moves:0,n:g.n+1}); return true;
};
G.moves=g=>g.phase==="playing"?genMoves(g.board,g.turn):[];
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
function end(g,w,note){ g.phase="done"; g.winner=w; g.note=note; g.n++; return true; }
G.move=(g,seat,path)=>{
  if(g.phase!=="playing"||g.turn!==seat||!Array.isArray(path)) return false;
  const m=genMoves(g.board,seat).find(x=>same(x.path,path.map(Number))); if(!m) return false;
  const man=!isKing(g.board[m.path[0]]); g.board=applyMove(g.board,m); g.last=m; g.moves++; g.still=m.caps.length||man?0:g.still+1; g.turn=1-seat; g.n++;
  if(!genMoves(g.board,g.turn).length) return end(g,seat,NAMES[seat]+" wins: "+NAMES[g.turn]+" cannot move.");
  if(g.still>=40) return end(g,null,"Draw: 40 moves without a capture or a man moving."); return true;
};
G.resign=(g,seat)=>g.phase==="playing"&&end(g,1-seat,NAMES[1-seat]+" wins: "+NAMES[seat]+" resigned.");
G.think=(g,rnd)=>{ if(g.phase!=="playing"||!isCpu(g.seats[g.turn])) return false; return G.move(g,g.turn,choose(g.board,g.turn,g.opts.level,rnd).path); };
G.takeOver=(g,seat)=>{ if(isCpu(g.seats[seat])||g.phase!=="playing") return false; g.seats[seat]="cpu1"; g.names[seat]+=" (computer)"; g.n++; return true; };
(root.Games=root.Games||{}).checkers=G;
/* ---------------- screens ---------------- */
const T={}, rnd=n=>root.Cards.randInt(n), seats=p=>p.slice(0,2);
T.command=(t,id,c,people)=>{ const g=t.game; if(!seats(people).some(p=>p.id===id)) return false;
  if(c.a==="start") return c.n===g.n&&G.start(g,seats(people));
  const s=g.seats.indexOf(id); if(s<0||c.n!==g.n) return false;
  if(c.a==="move") return G.move(g,s,c.path); if(c.a==="resign") return G.resign(g,s); return false; };
T.main={label:t=>t.game.phase==="done"?"Play again":"Start the game",quiet:true,onPhone:()=>true,can:(t,people)=>t.game.phase!=="playing"&&people.length>0,run:(t,people)=>G.start(t.game,seats(people)),auto:()=>false};
T.skip={label:"Let the computer take this seat",confirm:"Hand this player's seat to the computer?",can:t=>t.game.phase==="playing"&&!isCpu(t.game.seats[t.game.turn]),run:t=>G.takeOver(t.game,t.game.turn)};
T.view=(t,people)=>{ const g=t.game; return {game:"checkers",n:g.n,phase:g.phase,board:g.board,turn:g.turn,ids:g.seats,names:g.names,last:g.last,winner:g.winner,note:g.note,level:g.opts.level,side:g.opts.side,
  moves:G.moves(g),turnId:g.phase==="playing"?g.seats[g.turn]:null,turn_:g.turn,seatsHere:seats(people).map(p=>({id:p.id,name:p.name}))}; };
T.privateView=()=>({});
const piece=p=>p?'<i class="pc '+(sideOf(p)?"white":"red")+(isKing(p)?" king":"")+'"></i>':"";
/* flip the board for White so your own pieces are at the bottom */
function boardHtml(v,flip,ui,mine){
  const sel=ui&&ui.path&&ui.path.length?ui.path:[], cand=mine?v.moves.filter(m=>sel.every((x,i)=>m.path[i]===x)):[];
  const next=new Map(); if(mine&&sel.length) for(const m of cand) if(m.path.length>sel.length) next.set(m.path[sel.length],m);
  const movable=new Set(mine&&!sel.length?v.moves.map(m=>m.path[0]):[]), lastSq=new Set(v.last?v.last.path:[]);
  let h='<div class="ckb" id="board">';
  for(let rr=0;rr<8;rr++) for(let cc=0;cc<8;cc++){ const r=flip?7-rr:rr, c=flip?7-cc:cc, i=r*8+c, dark=(r+c)%2===1, p=v.board[i]; let attr="", cls="sq"+(dark?" dk":"");
    if(lastSq.has(i)) cls+=" lastm"; if(sel[0]===i||sel.includes(i)) cls+=" sel";
    if(mine&&dark){ if(next.has(i)){ const p2=sel.concat(i), full=v.moves.filter(m=>p2.every((x,k)=>m.path[k]===x)), done=full.length===1&&full[0].path.length===p2.length;
        cls+=" tgt"; attr=done?cmd({a:"move",path:p2,n:v.n}):' data-sq="'+i+'"'; }
      else if(movable.has(i)) { cls+=" can"; attr=' data-sq="'+i+'"'; }
      else if(sel.length&&sel[0]===i) attr=' data-sq="'+i+'"'; }
    h+='<button class="'+cls+'" id="q'+i+'" '+(attr||"disabled")+' aria-label="'+(dark?"square "+r+","+c:"")+'">'+piece(p)+'</button>'; }
  return h+'</div>';
}
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
const count=(v,s)=>v.board.filter(p=>sideOf(p)===s).length;
const bar=v=>'<p class="dim" id="count">Red '+count(v,0)+' · White '+count(v,1)+'</p>';
T.tableHtml=v=>v.phase==="waiting"?'<p>Checkers for two, or one against the computer.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>':'<div class="big">'+boardHtml(v,false,null,false)+bar(v)+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?v.note:v.names[v.turn]+" ("+NAMES[v.turn]+") to move.";
T.phoneHtml=(v,id,ui,mine)=>{
  const me=v.ids.indexOf(id), here=v.seatsHere.some(s=>s.id===id);
  if(v.phase==="waiting") return head("Checkers")+'<p class="dim">Red moves first. Jumping is required. Computer strength and which side you play are table settings.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>');
  if(ui.nc!==v.n){ ui.nc=v.n; ui.path=[]; }
  if(me<0) return head("Watching")+boardHtml(v,false,null,false)+bar(v);
  const turn=v.phase==="playing"&&v.turn===me, jump=turn&&v.moves.some(m=>m.caps.length);
  const title=v.phase==="done"?(v.winner===me?"You win!":v.winner===null?"Draw":"You lose"):turn?(jump?"Your move: you must jump":"Your move"):esc(v.names[v.turn])+" is thinking…";
  let h=head(title)+boardHtml(v,me===1,ui,turn)+bar(v)+(v.phase==="done"?'<p id="news">'+esc(v.note)+'</p>':"");
  if(turn&&ui.path.length) h+='<button id="cancel" class="plain wide" data-sq="'+ui.path[0]+'">Choose a different piece</button>';
  if(v.phase==="playing"&&!turn&&!ui.path.length) h+='<p class="dim">You are '+NAMES[me]+(me===0?" (bottom, moving up)":" (bottom, moving up)")+'.</p>';
  if(v.phase==="done") h+='<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Play again</button>';
  else if(v.phase==="playing") h+='<button id="resign" class="plain" '+cmd({a:"resign",n:v.n})+'>Resign</button>';
  return h;
};
T.tap=(d,ui)=>{ const i=+d.sq; if(!ui.path) ui.path=[]; if(!ui.path.length||(ui.path.length===1&&ui.path[0]===i)){ ui.path=ui.path.length?[]:[i]; } else ui.path=ui.path.concat(i); };
T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>900; T.bot=t=>G.think(t.game,rnd);
T.newGame=old=>old&&old.v===1&&old.board&&old.seats?old:G.newGame();
T.options=[{key:"level",label:"Computer strength",choices:[["2","Easy"],["4","Medium"],["6","Hard"]]},{key:"side",label:"One player: you play",choices:[["0","Red (moves first)"],["1","White"]]}];
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
