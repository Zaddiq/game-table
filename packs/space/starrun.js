"use strict";
/* Starship Run: a six-sided race. Four ships each; 1 or 6 leaves the star base; 6 rolls again; bump rivals home; warps and a wormhole shortcut. Rules are in engine.js. */
(function(root){
const title=()=>{ try{ const x=root.Theme&&root.Theme.get&&root.Theme.get("starrun"); return x&&x.title?x.title:"Starship Run"; }catch(e){ return "Starship Run"; } };
const S=root.StarEngine, G={id:"starrun",name:"Starship Run",maxPlayers:6}; (root.Games=root.Games||{}).starrun=G;
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const cmd=o=>"data-cmd='"+JSON.stringify(o).replace(/'/g,"&#39;")+"'";
const rnd=n=>Math.floor((root.Cards&&root.Cards.randInt?root.Cards.randInt(n):Math.random()*n));
const FLEET=["Vega","Orion","Lyra","Rigel","Deneb","Altair"], COLOR=["#2ec4ff","#ff8c1a","#7ed321","#e040fb","#ffd400","#e8e8e8"], MARK=["●","▲","■","◆","★","✚"], LV={1:"Easy",2:"Normal",3:"Strong"};
const DIE="⚀⚁⚂⚃⚄⚅";
const note=(g,t)=>{ g.log.unshift(t); g.log=g.log.slice(0,8); };
const cur=g=>g.ps[g.turn];
G.start=(g,people)=>{ if(g.phase==="play"||!people.length) return false; const hs=people.slice(0,6); let nc=Math.max(0,Math.min(+g.opts.cpus||0,6-hs.length)); if(hs.length+nc<2) nc=2-hs.length; const lv=+g.opts.level||2;
  const list=hs.map(h=>({id:h.id,name:h.name})); for(let i=1;i<=nc;i++) list.push({id:"cpu"+i,name:"Computer "+i+" ("+LV[lv]+")",cpu:lv});
  g.ps=S.newPlayers(list); g.turn=rnd(g.ps.length); g.roll=null; g.moves=[]; g.tries=0; g.log=[]; g.winner=null; g.msg=""; g.phase="play"; g.n++; return true; };
const shipName=i=>"Ship "+(i+1);
const describe=(g,mv)=>{ const me=cur(g), p=mv.from, t=mv.to; let x=shipName(mv.ship)+": ";
  if(mv.kind==="leave") x+="leave the star base"; else if(mv.kind==="enter") x+="enter the wormhole"; else if(mv.kind==="exit") x+="leave the wormhole at the warp "+(S.warpSquares.indexOf(S.sq(me.arm,t))+1)+(t===77?" (your own, next to home)":"");
  else if(mv.kind==="home") x+="into the home lane"+(t===S.HOME3?" (deepest slot)":""); else x+="move "+(t-p)+(t-p===1?" square":" squares");
  if(mv.bump.length) x+=" and bump "+mv.bump.map(([s,i])=>g.ps[s].name+"'s "+shipName(i).toLowerCase()).join(", "); return x; };
function endTurn(g){ g.turn=(g.turn+1)%g.ps.length; g.roll=null; g.moves=[]; g.tries=0; }
function doMove(g,i){ const me=cur(g), mv=g.moves[i], r=g.roll; const bumped=S.apply(g.ps,g.turn,mv); note(g,me.name+" rolled "+r+": "+describe(g,mv).replace(/^Ship (\d)/,"ship $1")+".");
  if(S.won(g.ps,g.turn)){ g.winner=me.id; g.phase="done"; g.roll=null; g.moves=[]; g.n++; return true; }
  if(r===6){ g.roll=null; g.moves=[]; g.tries=0; } else endTurn(g); g.n++; return true; }
G.roll=(g,id)=>{ if(g.phase!=="play"||g.roll!==null||cur(g).id!==id) return false; const r=1+rnd(6); g.roll=r; g.moves=S.legal(g.ps,g.turn,r); g.msg="";
  if(!g.moves.length){ const me=cur(g); const stuck=!S.inPlay(g.ps,g.turn)&&me.ships.some(p=>p===-1);
    if(r===6){ note(g,me.name+" rolled a 6 with no move and rolls again."); g.roll=null; g.moves=[]; }
    else if(stuck&&g.tries<2){ g.tries++; note(g,me.name+" rolled "+r+": no ship can leave. Try "+(g.tries+1)+" of 3."); g.roll=null; g.moves=[]; }
    else { note(g,me.name+" rolled "+r+": no move."); endTurn(g); } g.n++; return true; }
  if(g.moves.length===1) return doMove(g,0); g.n++; return true; };
G.move=(g,id,i)=>{ if(g.phase!=="play"||g.roll===null||cur(g).id!==id||!(i>=0&&i<g.moves.length)) return false; return doMove(g,i); };
/* ---- computers ---- */
const danger=(g,sq,seat,prog)=>{ let p=0; for(let s=0;s<g.ps.length;s++){ if(s===seat) continue; for(const q of g.ps[s].ships){ if(q>=0&&q<=83){ const d=((sq-S.sq(g.ps[s].arm,q))%84+84)%84; if(d>=1&&d<=6) p+=1/6; } else if(q===-1&&sq===S.sq(g.ps[s].arm,0)) p+=1/3; } } return p*(prog+20); };
G.choose=(g,level,R)=>{ const seat=g.turn, me=cur(g), mv=g.moves; if(level<=1) return R(mv.length);
  let best=-1e9,bi=0; mv.forEach((m,i)=>{ let sc=R(100)/100; const prog=m.to>=0&&m.to<=83?m.to:m.to>=84&&m.to<=87?84:0;
    for(const [s,k] of m.bump){ const q=g.ps[s].ships[k]; sc+=25+(q>=0&&q<=83?q:q===S.WORM?40:0); }
    if(m.kind==="leave") sc+=30; else if(m.kind==="home") sc+=60+(m.to-84)*8-(m.to===84&&me.ships.some(p=>p>=0&&p<=83)?30:0);
    else if(m.kind==="enter"){ sc+=m.from<=63?(77-m.from)*.6:-20; } else if(m.kind==="exit") sc+=m.to*.5; else sc+=(m.to-m.from);
    const sqTo=m.to>=0&&m.to<=83?S.sq(me.arm,m.to):-1; const w=level>=3?1:.6;
    if(sqTo>=0) sc-=w*danger(g,sqTo,seat,m.to);
    if(level>=3){ if(m.from>=0&&m.from<=83) sc+=danger(g,S.sq(me.arm,m.from),seat,m.from)*.8; if(m.from===0&&me.ships.some(p=>p===-1)) sc+=10; }
    if(sc>best){ best=sc; bi=i; } }); return bi; };
G.botTurn=(g,R)=>{ R=R||rnd; if(g.phase!=="play") return false; const p=cur(g); if(!p.cpu) return false; if(g.roll===null) return G.roll(g,p.id); return G.move(g,p.id,G.choose(g,p.cpu,R)); };
/* ---- screens ---- */
const T={};
T.command=(t,id,c,people)=>{ const g=t.game;
  if(c.a==="start") return c.n===g.n&&people.some(p=>p.id===id)&&G.start(g,people);
  if(c.a==="again"){ if(g.phase!=="done") return false; g.phase="waiting"; g.n++; return true; }
  if(c.n!==g.n) return false; if(c.a==="roll") return G.roll(g,id); if(c.a==="move") return G.move(g,id,+c.i); return false; };
T.main={label:t=>t.game.phase==="done"?"New game":"Start the race",quiet:true,onPhone:()=>true,can:(t,people)=>t.game.phase!=="play"&&people.length>0,run:(t,people)=>{ if(t.game.phase==="done") t.game.phase="waiting"; return G.start(t.game,people); },auto:()=>false};
T.skip=null;
T.view=(t,people)=>{ const g=t.game; return {game:"starrun",n:g.n,phase:g.phase,seatsHere:people.slice(0,6).map(p=>({id:p.id,name:p.name})),
  ps:(g.ps||[]).map(p=>({id:p.id,name:p.name,cpu:!!p.cpu,arm:p.arm,ships:p.ships.slice()})),turnId:g.phase==="play"?cur(g).id:null,roll:g.roll||null,
  moves:(g.moves||[]).map((m,i)=>({i,text:describe(g,m),ship:m.ship})),log:g.log||[],winner:g.winner||null,tries:g.tries||0}; };
T.privateView=()=>({});
/* the board: a zigzag ring of 84 squares (start squares on the outer tips, warp squares on the inner peaks), four home squares in from each start, and a wormhole in the middle. Drawn with absolutely placed divs. */
const R0=.36, VX=j=>.5+R0*Math.cos((-90+60*j)*Math.PI/180), VY=j=>.5+R0*Math.sin((-90+60*j)*Math.PI/180);
const ringXY=sq=>{ const j=Math.floor(sq/14), i=sq%14, k=(j+1)%6, x=VX(j)+(VX(k)-VX(j))*i/14, y=VY(j)+(VY(k)-VY(j))*i/14, f=1-.16*(1-Math.abs(i-7)/7); /* starts sit on the outer tips, warps on the inner peaks */ return [.5+(x-.5)*f, .5+(y-.5)*f]; };
const homeXY=(arm,k)=>{ const f=.13+.11*k; return [VX(arm)+(.5-VX(arm))*f, VY(arm)+(.5-VY(arm))*f]; };
const baseXY=(arm,i)=>{ const bx=.5+(VX(arm)-.5)*1.26, by=.5+(VY(arm)-.5)*1.26; return [bx+(i%2?.035:-.035), by+(i>1?.035:-.035)]; };
const posXY=(arm,pos,i,seatIdx)=>pos===-1?baseXY(arm,i):pos<=83?ringXY(S.sq(arm,pos)):pos<=87?homeXY(arm,pos-84):[.5+(seatIdx%3-1)*.035,.5+(seatIdx<3?-.03:.03)];
const cell=(x,y,cls,w)=>'<div class="sq '+cls+'" style="left:'+(x*100).toFixed(2)+'%;top:'+(y*100).toFixed(2)+'%;'+(w?'width:'+w+'%;height:'+w+'%':'')+'"></div>';
function boardHtml(v){ let h='<div class="sboard" id="sboard">'; for(let q=0;q<84;q++){ const [x,y]=ringXY(q); h+=cell(x,y,S.isWarp(q)?"warp":"",S.isWarp(q)?3.6:0); }
  h+=cell(.5,.5,"worm",9);
  for(const p of v.ps){ for(let k=0;k<4;k++){ const [x,y]=homeXY(p.arm,k); h+=cell(x,y,"lane",3.4); const [bx,by]=baseXY(p.arm,k); h+=cell(bx,by,"basecell",3.4); } }
  v.ps.forEach((p,si)=>{ p.ships.forEach((pos,i)=>{ const [x,y]=posXY(p.arm,pos,i,si); h+='<div class="ship" style="left:'+(x*100).toFixed(2)+'%;top:'+(y*100).toFixed(2)+'%;background:'+COLOR[p.arm]+'" title="'+esc(p.name)+'">'+MARK[p.arm]+'</div>'; }); });
  v.ps.forEach(p=>{ const [x,y]=ringXY(14*p.arm); h+='<div class="startmark" style="left:'+(x*100).toFixed(2)+'%;top:'+(y*100).toFixed(2)+'%;border-color:'+COLOR[p.arm]+'"></div>'; });
  return h+'</div>'; }
const fleet=p=>'<span class="fl" style="color:'+COLOR[p.arm]+'">'+MARK[p.arm]+' '+esc(p.name)+'</span>';
const counts=p=>{ const home=p.ships.filter(q=>q>=84&&q<=87).length, base=p.ships.filter(q=>q===-1).length; return home+" home · "+(4-home-base)+" racing · "+base+" at the base"; };
T.tableHtml=v=>{ if(v.phase==="waiting") return '<p>'+esc(title())+': four ships each race around the six-sided track and into the home lane. Roll a 1 or 6 to leave the star base, a 6 rolls again, bump rivals back to base, and use the wormhole shortcut from a warp square with a 1.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>';
  const cur=v.ps.find(p=>p.id===v.turnId);
  return '<div class="big">'+boardHtml(v)+'<div class="slist">'+v.ps.map(p=>'<div class="'+(p.id===v.turnId?"turn":"")+'">'+fleet(p)+' <span class="dim">'+counts(p)+'</span></div>').join("")+'</div>'+
    (v.roll?'<p class="sdie" id="sdie">'+DIE[v.roll-1]+' '+v.roll+'</p>':"")+(v.phase==="done"?'<h2 id="winner">'+esc(v.ps.find(p=>p.id===v.winner).name)+' wins</h2>':cur?'<p>'+esc(cur.name)+' to '+(v.roll?"move":"roll")+'</p>':"")+
    '<ul class="wlog">'+v.log.slice(0,5).map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul></div>'; };
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?"Race over":"Turn: "+esc((v.ps.find(p=>p.id===v.turnId)||{}).name||"");
const where=(arm,pos)=>pos===-1?"at the star base":pos===100?"in the wormhole":pos>=84?"in the home lane":pos+" squares from your start, "+(84-pos)+" to the home lane"+(S.isWarp(S.sq(arm,pos))?" (on a warp)":"");
const head=h=>'<h1 id="status" role="status" class="tight">'+h+'</h1>';
T.phoneHtml=(v,id,ui,own)=>{ const here=v.seatsHere.some(s=>s.id===id);
  if(v.phase==="waiting") return head(esc(title()))+'<p class="dim">Four ships each race around the track to the home lane. Two to six can play; computers are optional.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the race</button>':'<p>The table is full.</p>');
  const me=v.ps.find(p=>p.id===id), mine=!!me&&v.turnId===id, curP=v.ps.find(p=>p.id===v.turnId);
  let h=head(v.phase==="done"?"Race over":mine?(v.roll?"Choose a move":"Your turn"):esc(curP.name)+(v.roll?" is choosing":" is rolling"));
  if(v.roll) h+='<p class="sdie" id="sdie">'+DIE[v.roll-1]+' '+v.roll+'</p>';
  if(v.phase==="done") h+='<h2 id="winner">'+esc(v.ps.find(p=>p.id===v.winner).name)+' wins</h2>'+(here?'<button id="again" class="wide" '+cmd({a:"again",n:v.n})+'>New game</button>':"");
  if(mine&&v.phase==="play"){ if(!v.roll) h+='<button id="roll" class="wide" '+cmd({a:"roll",n:v.n})+'>Roll the die'+(v.tries?" (try "+(v.tries+1)+" of 3)":"")+'</button>';
    else h+='<div class="smoves" id="moves">'+v.moves.map(m=>'<button class="wide" id="mv'+m.i+'" '+cmd({a:"move",n:v.n,i:m.i})+'>'+esc(m.text)+'</button>').join("")+'</div>'; }
  if(me) h+='<h2 class="tight">Your fleet '+fleet(me)+'</h2><ul class="sships" id="myships">'+me.ships.map((q,i)=>'<li><b>Ship '+(i+1)+'</b> '+where(me.arm,q)+'</li>').join("")+'</ul>';
  h+='<ul class="slist2">'+v.ps.filter(p=>p.id!==id).map(p=>'<li>'+fleet(p)+' <span class="dim">'+counts(p)+'</span></li>').join("")+'</ul><ul class="wlog">'+v.log.slice(0,5).map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>'; return h; };
T.tap=()=>{}; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>900; T.bot=t=>G.botTurn(t.game);
T.newGame=old=>old&&old.v===1&&old.ps!==undefined?old:{v:1,n:0,phase:"waiting",opts:{cpus:"0",level:"2"},ps:[],roll:null,moves:[],tries:0,log:[],turn:0,winner:null};
T.options=[{key:"cpus",label:"Computer fleets (optional)",choices:[["0","None"],["1","1 computer"],["2","2 computers"],["3","3 computers"],["4","4 computers"],["5","5 computers"]]},{key:"level",label:"Computer level",choices:[["1","Easy"],["2","Normal"],["3","Strong"]]}];
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
