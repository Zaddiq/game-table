"use strict";
/* Reversi. 8x8. Black (side 0) moves first; the centre starts with two discs of each colour on the diagonals. A move places a disc so that it brackets
   one or more straight lines of rival discs (any of the 8 directions) between the new disc and one of your own; all bracketed discs flip. A player
   with no legal move passes; when neither can move the game ends and the colour with more discs wins. Squares are r*8+c. Values: 0 empty, 1 Black, 2 White. */
(function(root){
const SIDES=["Black","White"], DIRS=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
function flips(b,i,col){ if(b[i]) return []; const r=i>>3, c=i&7, out=[];
  for(const [dr,dc] of DIRS){ let y=r+dr, x=c+dc; const line=[]; while(y>=0&&y<8&&x>=0&&x<8&&b[y*8+x]===3-col){ line.push(y*8+x); y+=dr; x+=dc; }
    if(line.length&&y>=0&&y<8&&x>=0&&x<8&&b[y*8+x]===col) for(const q of line) out.push(q); }
  return out; }
function legal(b,col){ const o=[]; for(let i=0;i<64;i++) if(!b[i]&&flips(b,i,col).length) o.push(i); return o; }
function apply(b,i,col){ const n=b.slice(), f=flips(b,i,col); n[i]=col; for(const q of f) n[q]=col; return n; }
function count(b){ let k=0,w=0; for(const x of b){ if(x===1) k++; else if(x===2) w++; } return [k,w]; }
const start=()=>{ const b=Array(64).fill(0); b[27]=2; b[36]=2; b[28]=1; b[35]=1; return b; };
/* the computer */
const W=[100,-20,10,5,5,10,-20,100, -20,-50,-2,-2,-2,-2,-50,-20, 10,-2,1,1,1,1,-2,10, 5,-2,1,0,0,1,-2,5, 5,-2,1,0,0,1,-2,5, 10,-2,1,1,1,1,-2,10, -20,-50,-2,-2,-2,-2,-50,-20, 100,-20,10,5,5,10,-20,100];
function evalPos(b,col){ let v=0, e=0; for(let i=0;i<64;i++){ if(b[i]===col) v+=W[i]; else if(b[i]===3-col) v-=W[i]; else e++; }
  /* corners next to an empty corner are weaker when the corner is empty only; keep it simple: positional table plus mobility */
  v+=6*(legal(b,col).length-legal(b,3-col).length); return v; }
function search(b,col,depth,alpha,beta,passed){ const mv=legal(b,col);
  if(!mv.length){ if(passed){ const [k,w]=count(b), d=(col===1?k-w:w-k); return d*1000; } return -search(b,3-col,depth,-beta,-alpha,true); }
  if(depth<=0) return evalPos(b,col);
  mv.sort((a,c)=>W[c]-W[a]); let best=-Infinity;
  for(const i of mv){ const s=-search(apply(b,i,col),3-col,depth-1,-beta,-alpha,false); if(s>best) best=s; if(s>alpha) alpha=s; if(alpha>=beta) break; }
  return best; }
function choose(b,col,level,rnd){ const mv=legal(b,col); if(!mv.length) return -1; let best=mv[0], bv=-Infinity; const empties=b.filter(x=>!x).length;
  for(const i of mv){ let v;
    if(level===1) v=flips(b,i,col).length+rnd(300)/100;
    else if(level===2){ const n=apply(b,i,col); v=W[i]+evalPos(n,col)*0.3+rnd(400)/100; }
    else v=-search(apply(b,i,col),3-col,empties<=9?empties:4,-Infinity,Infinity,false)+rnd(100)/1000;
    if(v>bv){ bv=v; best=i; } }
  return best; }
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const G={id:"reversi",name:"Reversi",maxPlayers:2,SIDES,flips,legal,apply,count,startBoard:start,choose,isCpu};
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{level:"2",side:"0"},seats:[null,null],names:["",""],board:start(),turn:0,last:null,flipped:[],counts:[2,2],winner:null,result:null,note:"",moves:0});
G.start=(g,people)=>{ if(g.phase==="playing"||!people.length) return false; const h=people.slice(0,2), white=+g.opts.side===1;
  if(h.length===2){ g.seats=[h[0].id,h[1].id]; g.names=[h[0].name,h[1].name]; } else { g.seats=white?["cpu1",h[0].id]:[h[0].id,"cpu1"]; g.names=white?["Computer",h[0].name]:[h[0].name,"Computer"]; }
  Object.assign(g,{phase:"playing",board:start(),turn:0,last:null,flipped:[],counts:[2,2],winner:null,result:null,note:"",moves:0,n:g.n+1}); return true; };
function finish(g){ const [k,w]=count(g.board); g.counts=[k,w]; g.phase="done"; g.winner=k===w?-1:k>w?0:1;
  g.result=k===w?"A draw, "+k+" to "+w+".":SIDES[g.winner]+" wins, "+Math.max(k,w)+" to "+Math.min(k,w)+"."; g.note=g.result; g.n++; return true; }
G.play=(g,s,i)=>{ if(g.phase!=="playing"||g.turn!==s) return false; const f=flips(g.board,i,s+1); if(!f.length) return false;
  g.board=apply(g.board,i,s+1); g.last=i; g.flipped=f; g.moves++; g.counts=count(g.board); g.note=SIDES[s]+" flipped "+f.length+".";
  if(legal(g.board,2-s).length) g.turn=1-s;
  else if(legal(g.board,s+1).length) g.note+=" "+SIDES[1-s]+" has no move and passes.";
  else return finish(g);
  g.n++; return true; };
G.resign=(g,s)=>{ if(g.phase!=="playing") return false; g.phase="done"; g.winner=1-s; g.result=SIDES[1-s]+" wins by resignation."; g.note=g.result; g.n++; return true; };
G.takeOver=(g,s)=>{ if(isCpu(g.seats[s])||g.phase!=="playing") return false; g.seats[s]="cpu1"; g.names[s]+=" (computer)"; g.n++; return true; };
G.think=(g,rnd)=>{ if(g.phase!=="playing"||!isCpu(g.seats[g.turn])) return false; const i=choose(g.board,g.turn+1,+g.opts.level||2,rnd); return i<0?false:G.play(g,g.turn,i); };

/* ---------------- screens ---------------- */
if(!root.document){ (root.Games=root.Games||{}).reversi=G; return; }
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const title=()=>{ try{ const t=root.Theme&&root.Theme.get&&root.Theme.get("reversi"); return t&&t.title?t.title:"Reversi"; }catch(e){ return "Reversi"; } };
const T={}, rnd=n=>root.Cards.randInt(n), seats=p=>p.slice(0,2);
T.command=(t,id,c,people)=>{ const g=t.game; if(!seats(people).some(p=>p.id===id)) return false;
  if(c.a==="start") return c.n===g.n&&G.start(g,seats(people));
  const s=g.seats.indexOf(id); if(s<0||c.n!==g.n) return false;
  if(c.a==="play") return G.play(g,s,+c.i); if(c.a==="resign") return G.resign(g,s); return false; };
T.main={label:t=>t.game.phase==="done"?"Play again":"Start the game",quiet:true,onPhone:()=>true,can:(t,people)=>(t.game.phase==="waiting"||t.game.phase==="done")&&people.length>0,run:(t,people)=>G.start(t.game,seats(people)),auto:()=>false};
T.skip={label:"Let the computer take this seat",confirm:"Hand this player's discs to the computer?",can:t=>t.game.phase==="playing"&&!isCpu(t.game.seats[t.game.turn]),run:t=>G.takeOver(t.game,t.game.turn)};
T.view=(t,people)=>{ const g=t.game; return {game:"reversi",n:g.n,phase:g.phase,board:g.board,turn:g.turn,last:g.last,flipped:g.flipped||[],counts:g.counts,winner:g.winner,result:g.result,note:g.note,
  names:g.names,ids:g.seats,turnId:g.phase==="playing"?g.seats[g.turn]:null,seatsHere:seats(people).map(p=>({id:p.id,name:p.name})),moves:g.moves}; };
/* tag "div" on the table (buttons are distorted there); "button" on phones */
function boardHtml(v,o){ o=o||{}; const tag=o.tap?"button":"div", leg=o.tap?new Set(legal(v.board,o.me+1)):new Set(), fl=new Set(v.flipped||[]);
  let h='<div class="rvb" id="board">';
  for(let i=0;i<64;i++){ const x=v.board[i]; let cls="rc"+(v.last===i?" lastm":"")+(fl.has(i)?" flipd":"")+(o.sel===i?" sel":""), attr="";
    if(o.tap&&leg.has(i)) attr=' data-sq="'+i+'"'; else if(o.tap) attr=" disabled";
    h+='<'+tag+' class="'+cls+'" id="r'+i+'"'+attr+'>'+(x?'<span class="dc d'+x+'"></span>':o.sel===i?'<span class="dc d'+(o.me+1)+' ghost"></span>':leg.has(i)?'<span class="hint"></span>':"")+'</'+tag+'>'; }
  return h+'</div>'; }
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
const countsHtml=v=>'<p class="dim" id="score">'+[0,1].map(s=>'<span class="rvk d'+(s+1)+'"></span> '+esc(v.names[s]||SIDES[s])+' '+v.counts[s]).join(" · ")+'</p>';
const KEY='<details class="amkey"><summary>How to play</summary><ul class="dim">'+
  '<li>Black moves first. On your turn, place a disc on an empty square so that it brackets a straight line of rival discs (sideways, up and down, or diagonally) against another of your discs.</li>'+
  '<li>Every bracketed disc flips to your colour. The dots show where you may play. Tap a dot, check the faint disc, then press Play.</li>'+
  '<li>If you have no legal move you pass. When neither player can move, the game ends.</li>'+
  '<li>The colour with more discs wins. Corners cannot be flipped, so they are worth a lot.</li></ul></details>';
T.tableHtml=v=>v.phase==="waiting"?'<p>'+esc(title())+' for two, or one against the computer.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :'<div class="big">'+boardHtml(v,{})+countsHtml(v)+'<p id="fight">'+esc(v.note)+'</p>'+KEY+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?v.result:esc(v.names[v.turn])+" ("+SIDES[v.turn]+") to play.";
T.phoneHtml=(v,id,ui)=>{ const here=v.seatsHere.some(s=>s.id===id), me=v.ids?v.ids.indexOf(id):-1;
  if(v.phase==="waiting") return head(esc(title()))+'<p class="dim">Flip more discs to your colour than your opponent.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>')+KEY;
  if(me<0) return head("Watching")+boardHtml(v,{})+countsHtml(v)+KEY;
  if(ui.nc!==v.n){ ui.nc=v.n; ui.sel=null; }
  if(v.phase==="done") return head(v.winner===-1?"A draw":v.winner===me?"You win!":"You lose")+boardHtml(v,{})+countsHtml(v)+'<p id="news">'+esc(v.result)+'</p><button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Play again</button>'+KEY;
  const mine=v.turn===me, sel=mine&&ui.sel!=null&&v.board[ui.sel]===0?ui.sel:null;
  let h=head(mine?(sel==null?"Your move: tap a dot":"Press Play to place it"):esc(v.names[v.turn])+" is thinking…")+boardHtml(v,{tap:mine,sel,me})+countsHtml(v)+'<p id="fight" class="dim">'+esc(v.note)+'</p>';
  if(mine) h+='<button id="play" class="wide" '+(sel==null?"disabled":cmd({a:"play",i:sel,n:v.n}))+'>Play</button>';
  return h+'<button id="resign" class="plain" data-confirm="Resign this game?" '+cmd({a:"resign",n:v.n})+'>Resign</button>'+KEY; };
T.tap=(d,ui)=>{ const i=+d.sq; ui.sel=ui.sel===i?null:i; };
T.hasHelp=true; T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>700; T.bot=t=>G.think(t.game,rnd);
T.newGame=old=>old&&old.v===1&&old.board&&old.counts?old:G.newGame();
T.options=[{key:"level",label:"Computer",choices:[["1","Easy"],["2","Normal"],["3","Strong"]]},{key:"side",label:"You play (against the computer)",choices:[["0","Black (first)"],["1","White (second)"]]}];
G.table=T;
(root.Games=root.Games||{}).reversi=G;
})(typeof window!=="undefined"?window:globalThis);
