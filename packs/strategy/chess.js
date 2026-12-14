"use strict";
/* Chess, standard rules: check, checkmate, stalemate, castling, en passant, promotion, draws by the fifty-move rule, threefold repetition and too little material.
   Board: array of 64, index = rank-from-top * 8 + file, so index 0 is a8 and 63 is h1. Pieces are letters: white PNBRQK, black pnbrqk, 0 = empty. Side 0 = White (moves first), 1 = Black.
   Castling rights: bit 1 = White king side, 2 = White queen side, 4 = Black king side, 8 = Black queen side. ep = the square a pawn may capture onto en passant, or -1. */
(function(root){
const SIDES=["White","Black"], START="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const isW=p=>p>="A"&&p<="Z", colorOf=p=>isW(p)?0:1, GL={P:"♙",N:"♘",B:"♗",R:"♖",Q:"♕",K:"♔",p:"♟",n:"♞",b:"♝",r:"♜",q:"♛",k:"♚"};
const sq=(r,f)=>r*8+f, fileOf=i=>i&7, rankOf=i=>i>>3, name=i=>"abcdefgh"[fileOf(i)]+(8-rankOf(i));
const KN=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]], KG=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const DB=[[-1,-1],[-1,1],[1,-1],[1,1]], DR=[[-1,0],[1,0],[0,-1],[0,1]];
function fromFen(fen){ const [pl,tn,cs,ep,hm,fm]=fen.split(" "), b=Array(64).fill(0); let i=0;
  for(const ch of pl){ if(ch==="/") continue; if(ch>="1"&&ch<="8") i+=+ch; else b[i++]=ch; }
  let cr=0; if(cs&&cs!=="-"){ if(cs.includes("K")) cr|=1; if(cs.includes("Q")) cr|=2; if(cs.includes("k")) cr|=4; if(cs.includes("q")) cr|=8; }
  return {b,turn:tn==="b"?1:0,cr,ep:ep&&ep!=="-"?sq(8-+ep[1],"abcdefgh".indexOf(ep[0])):-1,half:+hm||0,full:+fm||1}; }
function toFen(st){ let out=""; for(let r=0;r<8;r++){ let e=0; for(let f=0;f<8;f++){ const p=st.b[sq(r,f)]; if(!p) e++; else{ if(e){ out+=e; e=0; } out+=p; } } if(e) out+=e; if(r<7) out+="/"; }
  const cs=(st.cr&1?"K":"")+(st.cr&2?"Q":"")+(st.cr&4?"k":"")+(st.cr&8?"q":"");
  return out+" "+(st.turn?"b":"w")+" "+(cs||"-")+" "+(st.ep>=0?name(st.ep):"-")+" "+st.half+" "+st.full; }
const posKey=st=>toFen(st).split(" ").slice(0,4).join(" ");
/* is square s attacked by side `by`? */
function attacked(b,s,by){
  const r=rankOf(s), f=fileOf(s), P=by?"p":"P", N=by?"n":"N", B=by?"b":"B", R=by?"r":"R", Q=by?"q":"Q", K=by?"k":"K";
  const pr=by?r-1:r+1; if(pr>=0&&pr<8){ if(f>0&&b[sq(pr,f-1)]===P) return true; if(f<7&&b[sq(pr,f+1)]===P) return true; }
  for(const [dr,df] of KN){ const y=r+dr, x=f+df; if(y>=0&&y<8&&x>=0&&x<8&&b[sq(y,x)]===N) return true; }
  for(const [dr,df] of KG){ const y=r+dr, x=f+df; if(y>=0&&y<8&&x>=0&&x<8&&b[sq(y,x)]===K) return true; }
  for(const [dr,df] of DB){ let y=r+dr, x=f+df; while(y>=0&&y<8&&x>=0&&x<8){ const p=b[sq(y,x)]; if(p){ if(p===B||p===Q) return true; break; } y+=dr; x+=df; } }
  for(const [dr,df] of DR){ let y=r+dr, x=f+df; while(y>=0&&y<8&&x>=0&&x<8){ const p=b[sq(y,x)]; if(p){ if(p===R||p===Q) return true; break; } y+=dr; x+=df; } }
  return false; }
const kingSq=(b,side)=>b.indexOf(side?"k":"K");
const inCheck=(st,side)=>attacked(st.b,kingSq(st.b,side),1-side);
/* pseudo-legal moves {from,to,promo,flag,cap}: flag "c" castle, "e" en passant, "d" double pawn step */
function pseudo(st,side,capturesOnly){
  const b=st.b, out=[]; const add=(from,to,extra)=>{ const m={from,to,cap:b[to]||0}; if(extra) Object.assign(m,extra); out.push(m); };
  for(let i=0;i<64;i++){ const p=b[i]; if(!p||colorOf(p)!==side) continue; const t=p.toLowerCase(), r=rankOf(i), f=fileOf(i);
    if(t==="p"){ const dir=side?1:-1, start=side?1:6, last=side?7:0, nr=r+dir;
      const push=(to,extra)=>{ if(rankOf(to)===last) for(const pr of "qrbn") add(i,to,Object.assign({promo:side?pr:pr.toUpperCase()},extra)); else add(i,to,extra); };
      if(!capturesOnly&&nr>=0&&nr<8&&!b[sq(nr,f)]){ push(sq(nr,f)); if(r===start&&!b[sq(r+2*dir,f)]) add(i,sq(r+2*dir,f),{flag:"d"}); }
      else if(capturesOnly&&nr>=0&&nr<8&&!b[sq(nr,f)]&&rankOf(sq(nr,f))===last){ push(sq(nr,f)); }
      for(const df of [-1,1]){ const x=f+df; if(x<0||x>7||nr<0||nr>7) continue; const to=sq(nr,x);
        if(b[to]&&colorOf(b[to])!==side) push(to); else if(to===st.ep&&!b[to]) add(i,to,{flag:"e",cap:side?"P":"p"}); } continue; }
    if(t==="n"||t==="k"){ for(const [dr,df] of (t==="n"?KN:KG)){ const y=r+dr, x=f+df; if(y<0||y>7||x<0||x>7) continue; const to=sq(y,x); if(b[to]&&colorOf(b[to])===side) continue; if(capturesOnly&&!b[to]) continue; add(i,to); }
      if(t==="k"&&!capturesOnly){ const home=side?0:7, k1=side?4:1, q1=side?8:2; if(i===sq(home,4)&&!attacked(b,i,1-side)){
          if((st.cr&k1)&&!b[sq(home,5)]&&!b[sq(home,6)]&&b[sq(home,7)]===(side?"r":"R")&&!attacked(b,sq(home,5),1-side)&&!attacked(b,sq(home,6),1-side)) add(i,sq(home,6),{flag:"c"});
          if((st.cr&q1)&&!b[sq(home,3)]&&!b[sq(home,2)]&&!b[sq(home,1)]&&b[sq(home,0)]===(side?"r":"R")&&!attacked(b,sq(home,3),1-side)&&!attacked(b,sq(home,2),1-side)) add(i,sq(home,2),{flag:"c"}); } }
      continue; }
    const dirs=t==="b"?DB:t==="r"?DR:DB.concat(DR);
    for(const [dr,df] of dirs){ let y=r+dr, x=f+df; while(y>=0&&y<8&&x>=0&&x<8){ const to=sq(y,x), q=b[to]; if(q){ if(colorOf(q)!==side) add(i,to); break; } if(!capturesOnly) add(i,to); y+=dr; x+=df; } } }
  return out; }
/* make a move in place, returns an undo record */
function make(st,m){
  const b=st.b, p=b[m.from], side=colorOf(p), u={from:m.from,to:m.to,p,cap:b[m.to],cr:st.cr,ep:st.ep,half:st.half,full:st.full,flag:m.flag,promo:m.promo};
  b[m.to]=m.promo||p; b[m.from]=0;
  if(m.flag==="e"){ const cs=sq(rankOf(m.from),fileOf(m.to)); u.capSq=cs; u.cap=b[cs]; b[cs]=0; }
  if(m.flag==="c"){ const home=rankOf(m.from); if(fileOf(m.to)===6){ b[sq(home,5)]=b[sq(home,7)]; b[sq(home,7)]=0; } else { b[sq(home,3)]=b[sq(home,0)]; b[sq(home,0)]=0; } }
  st.ep=m.flag==="d"?(m.from+m.to)>>1:-1;
  const lose=(s)=>{ if(s===60) st.cr&=~3; else if(s===4) st.cr&=~12; else if(s===63) st.cr&=~1; else if(s===56) st.cr&=~2; else if(s===7) st.cr&=~4; else if(s===0) st.cr&=~8; };
  lose(m.from); lose(m.to);
  st.half=(p.toLowerCase()==="p"||u.cap)?0:st.half+1; if(side===1) st.full++; st.turn=1-side; return u; }
function unmake(st,u){ const b=st.b; b[u.from]=u.p; b[u.to]=0; if(u.flag==="e"){ b[u.capSq]=u.cap; } else b[u.to]=u.cap;
  if(u.flag==="c"){ const home=rankOf(u.from); if(fileOf(u.to)===6){ b[sq(home,7)]=b[sq(home,5)]; b[sq(home,5)]=0; } else { b[sq(home,0)]=b[sq(home,3)]; b[sq(home,3)]=0; } }
  st.cr=u.cr; st.ep=u.ep; st.half=u.half; st.full=u.full; st.turn=colorOf(u.p); }
function legal(st,side){ side=side===undefined?st.turn:side; const out=[]; for(const m of pseudo(st,side)){ const u=make(st,m); const ok=!attacked(st.b,kingSq(st.b,side),1-side); unmake(st,u); if(ok) out.push(m); } return out; }
function perft(st,d){ if(d===0) return 1; let n=0; for(const m of legal(st)){ const u=make(st,m); n+=d===1?1:perft(st,d-1); unmake(st,u); } return n; }
function insufficient(b){ const pcs=b.filter(p=>p&&p.toLowerCase()!=="k"); if(!pcs.length) return true; if(pcs.length===1&&"bBnN".includes(pcs[0])) return true;
  if(pcs.every(p=>p.toLowerCase()==="b")){ const cols=new Set(); b.forEach((p,i)=>{ if(p&&p.toLowerCase()==="b") cols.add((rankOf(i)+fileOf(i))&1); }); return cols.size===1; } return false; }

const G={id:"chess",name:"Chess",maxPlayers:2,SIDES,START,GL,fromFen,toFen,legal,perft,make,unmake,attacked,inCheck,name_:name,sqName:name,insufficient};
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu"); G.isCpu=isCpu;
const san=(st,m)=>{ const p=st.b[m.from], t=p.toUpperCase(); if(m.flag==="c") return fileOf(m.to)===6?"O-O":"O-O-O"; const cap=m.cap||m.flag==="e";
  let s=t==="P"?(cap?"abcdefgh"[fileOf(m.from)]:""):t; if(t!=="P"){ const same=legal(st).filter(x=>x!==m&&x.to===m.to&&st.b[x.from]===p&&x.from!==m.from); if(same.length){ s+=same.some(x=>fileOf(x.from)===fileOf(m.from))?(same.some(x=>rankOf(x.from)===rankOf(m.from))?name(m.from):String(8-rankOf(m.from))):"abcdefgh"[fileOf(m.from)]; } }
  s+=(cap?"x":"")+name(m.to)+(m.promo?"="+m.promo.toUpperCase():""); const u=make(st,m); const chk=inCheck(st,st.turn), any=legal(st).length; unmake(st,u); return s+(chk?(any?"+":"#"):""); };
G.san=san;
/* what is kept on the host device between games: the head-to-head record and saved games (the browser's own storage; nothing leaves the device) */
const mem={}; const store={ get:k=>{ try{ const t=root.localStorage&&root.localStorage.getItem(k); return t?JSON.parse(t):(mem[k]||null); }catch(e){ return mem[k]||null; } },
  set:(k,v)=>{ mem[k]=v; try{ if(root.localStorage) root.localStorage.setItem(k,JSON.stringify(v)); }catch(e){} } };
const RECKEY="gt-chess-rec", SAVEKEY="gt-chess-saves", LV={"1":"Easy","2":"Normal","3":"Strong"};
const recName=(g,s)=>isCpu(g.seats[s])?"Computer ("+LV[g.opts.level||"2"]+")":g.names[s];
const recKey=g=>[recName(g,0),recName(g,1)].sort().join(" | ");
function recView(g){ const r=(store.get(RECKEY)||{})[recKey(g)]||{w:{},d:0}; return {names:[recName(g,0),recName(g,1)],w:[r.w[recName(g,0)]||0,r.w[recName(g,1)]||0],d:r.d||0}; }
function recAdd(g,winner){ const all=store.get(RECKEY)||{}, k=recKey(g), r=all[k]||(all[k]={w:{},d:0}); if(winner===null) r.d=(r.d||0)+1; else r.w[recName(g,winner)]=(r.w[recName(g,winner)]||0)+1; store.set(RECKEY,all); }
G.newGame=()=>({v:1,n:0,picker:null,rec:null,phase:"waiting",opts:{level:"2",kind:"standard"},seats:[null,null],names:["",""],fen:START,keys:[],list:[],last:null,winner:null,result:null,note:"",drawOffer:null,lost:[[],[]],check:false});
const stOf=g=>fromFen(g.fen);
G.state=stOf;
G.start=(g,people,rnd,o)=>{
  if(g.phase==="playing"||!people.length) return false; o=o||{}; const a=people[0], b=people[1]||{id:"cpu1",name:"Computer"}; let two;
  if(o.who&&(o.who===a.id||o.who===b.id)&&(o.col===0||o.col===1)){ const me=o.who===a.id?a:b, other=me===a?b:a; two=o.col===0?[me,other]:[other,me]; } /* the player asked for a colour */
  else if(g.phase==="done") two=g.seats[0]===a.id?[b,a]:[a,b]; /* otherwise a rematch swaps colours */
  else two=rnd&&rnd(2)?[b,a]:[a,b]; /* the first game is a coin toss */
  g.seats=two.map(x=>x.id); g.names=two.map(x=>x.name);
  Object.assign(g,{phase:"playing",fen:START,keys:[posKey(fromFen(START))],list:[],last:null,winner:null,result:null,note:"",drawOffer:null,picker:null,lost:[[],[]],check:false,n:g.n+1,kind:g.opts.kind==="friendly"?"friendly":"standard",hist:[START],caps:[],lasts:[],tbUsed:[false,false],tbOffer:null}); g.rec=recView(g); return true; };
function finish(g,w,res){ g.phase="done"; g.winner=w; g.result=res; g.note=res; g.drawOffer=null; g.n++;
  recAdd(g,w); g.rec=recView(g); const humans=g.seats.filter(x=>!isCpu(x));
  g.picker=humans.length===1?humans[0]:(w!==null?g.seats[1-w]:null); /* the player who lost chooses colours next; against the computer the person does; a drawn game between two people swaps */
  return true; } /* saves are kept after a game ends, so a position can be loaded again and again */
function afterMove(g,st){
  g.fen=toFen(st); g.keys.push(posKey(st)); if(g.keys.length>400) g.keys.shift(); const side=st.turn, moves=legal(st); g.check=inCheck(st,side);
  const mover=1-side; if(!moves.length){ if(g.check) return finish(g,mover,"Checkmate. "+g.names[mover]+" ("+SIDES[mover]+") wins!"); return finish(g,null,"Stalemate: a draw."); }
  if(st.half>=100) return finish(g,null,"Draw by the fifty-move rule."); if(insufficient(st.b)) return finish(g,null,"Draw: not enough pieces to checkmate.");
  if(g.keys.filter(k=>k===g.keys[g.keys.length-1]).length>=3) return finish(g,null,"Draw by threefold repetition.");
  g.note=g.check?SIDES[side]+" is in check.":""; g.n++; return true; }
G.move=(g,s,from,to,promo)=>{ if(g.phase!=="playing") return false; const st=stOf(g); if(st.turn!==s) return false; from=+from; to=+to;
  const cand=legal(st).filter(m=>m.from===from&&m.to===to); if(!cand.length) return false; let m=cand[0];
  if(cand.length>1){ const want=(promo||"q").toLowerCase(); m=cand.find(x=>x.promo&&x.promo.toLowerCase()===want); if(!m) return false; }
  const text=san(st,m); if(m.cap) g.lost[1-s].push(m.cap); g.list.push(text); g.last=[from,to]; g.drawOffer=null; g.tbOffer=null; if(g.hist){ g.caps.push(m.cap?[1-s,m.cap]:0); g.lasts.push([from,to]); } make(st,m); const r=afterMove(g,st); if(g.hist) g.hist.push(g.fen); return r; };
G.needsPromo=(g,from,to)=>{ const st=stOf(g); return legal(st).some(m=>m.from===+from&&m.to===+to&&m.promo); };
G.resign=(g,s)=>g.phase==="playing"&&finish(g,1-s,g.names[s]+" resigned. "+g.names[1-s]+" wins!");
G.offerDraw=(g,s)=>{ if(g.phase!=="playing"||g.drawOffer!==null) return false; g.drawOffer=s; g.note=g.names[s]+" offers a draw."; g.n++; return true; };
G.answerDraw=(g,s,yes)=>{ if(g.phase!=="playing"||g.drawOffer===null||g.drawOffer===s) return false; if(yes) return finish(g,null,"Draw agreed."); g.drawOffer=null; g.note=g.names[s]+" declined the draw."; g.n++; return true; };
G.save=(g)=>{ if(g.phase!=="playing") return false; const hn=g.names.join("|"), list=(store.get(SAVEKEY)||[]).filter(x=>!(x.names.join("|")===hn&&x.fen===g.fen)); /* saving the same position again just refreshes it */
  list.unshift({id:Date.now().toString(36),at:Date.now(),names:g.names.slice(),cpu:g.seats.map(isCpu),fen:g.fen,keys:g.keys.slice(),list:g.list.slice(),lost:g.lost.map(x=>x.slice()),last:g.last,check:g.check,level:g.opts.level,kind:g.kind,hist:g.hist&&g.hist.slice(),caps:g.caps&&g.caps.slice(),lasts:g.lasts&&g.lasts.slice(),tbUsed:g.tbUsed&&g.tbUsed.slice()});
  store.set(SAVEKEY,list.slice(0,16)); g.note="Game saved. You can load it again from the start screen, as often as you like."; g.n++; return true; };
const mySaves=people=>(store.get(SAVEKEY)||[]).filter(x=>{ const humans=x.names.filter((n,i)=>!x.cpu[i]); return humans.length&&humans.every(n=>people.some(p=>p.name===n)); });
G.load=(g,id,people)=>{ if(g.phase==="playing") return false; const sv=mySaves(people).find(x=>x.id===id); if(!sv) return false; const seats=[null,null];
  for(let i=0;i<2;i++){ if(sv.cpu[i]) seats[i]="cpu"+i; else { const p=people.find(p=>p.name===sv.names[i]&&!seats.includes(p.id)); if(!p) return false; seats[i]=p.id; } }
  g.opts.level=sv.level||g.opts.level;
  Object.assign(g,{phase:"playing",seats,names:sv.names.slice(),fen:sv.fen,keys:sv.keys.slice(),list:sv.list.slice(),lost:sv.lost.map(x=>x.slice()),last:sv.last,check:sv.check,winner:null,result:null,note:"Continuing a saved game.",drawOffer:null,picker:null,n:g.n+1,kind:sv.kind||"standard",hist:sv.hist?sv.hist.slice():null,caps:sv.caps?sv.caps.slice():[],lasts:sv.lasts?sv.lasts.slice():[],tbUsed:sv.tbUsed?sv.tbUsed.slice():[false,false],tbOffer:null}); g.rec=recView(g); return true; };
G.delSave=(id,people)=>{ if(!mySaves(people).some(x=>x.id===id)) return false; store.set(SAVEKEY,(store.get(SAVEKEY)||[]).filter(x=>x.id!==id)); return true; };
/* take-backs. Against the computer: as many as you like, at once, in any game. Between two people: Friendly games only, one each, and the other player must agree. */
const bothHuman=g=>!isCpu(g.seats[0])&&!isCpu(g.seats[1]);
function tbPlies(g,s){ if(g.phase!=="playing"||!g.hist||g.hist.length!==g.list.length+1) return 0; if(bothHuman(g)&&(g.kind!=="friendly"||g.tbUsed[s])) return 0; const turn=fromFen(g.fen).turn; const n=turn===s?2:1; return g.list.length>=n?n:0; }
G.canTakeBack=(g,s)=>tbPlies(g,s)>0&&g.tbOffer===null;
function undo(g,n){ for(let i=0;i<n;i++){ g.hist.pop(); g.keys.pop(); g.list.pop(); g.lasts.pop(); const c=g.caps.pop(); if(c){ const a=g.lost[c[0]], k=a.lastIndexOf(c[1]); if(k>=0) a.splice(k,1); } }
  g.fen=g.hist[g.hist.length-1]; g.last=g.lasts.length?g.lasts[g.lasts.length-1]:null; const st=fromFen(g.fen); g.check=inCheck(st,st.turn); g.drawOffer=null; g.tbOffer=null; }
G.takeBack=(g,s)=>{ const n=tbPlies(g,s); if(!n||g.tbOffer!==null) return false;
  if(bothHuman(g)){ g.tbOffer=s; g.note=g.names[s]+" asks to take back "+(n===2?"a move (and the reply)":"a move")+"."; g.n++; return true; }
  undo(g,n); g.note=g.names[s]+" took a move back."; g.n++; return true; };
G.answerTakeBack=(g,s,yes)=>{ if(g.phase!=="playing"||g.tbOffer===null||g.tbOffer===s) return false; const by=g.tbOffer;
  if(!yes){ g.tbOffer=null; g.note=g.names[s]+" said no to the take-back."; g.n++; return true; }
  const n=tbPlies(g,by); if(!n){ g.tbOffer=null; g.n++; return true; } undo(g,n); g.tbUsed[by]=true; g.note=g.names[by]+" took a move back."; g.n++; return true; };
G.takeOver=(g,s)=>{ if(isCpu(g.seats[s])||g.phase!=="playing") return false; g.seats[s]="cpu"+s; g.names[s]+=" (computer)"; g.n++; return true; };

/* ---- the computer: alpha-beta search over material and piece-square tables ---- */
const VAL={p:100,n:320,b:330,r:500,q:900,k:0};
const PST={p:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
 n:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
 b:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
 r:[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
 q:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
 k:[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]};
const KEG=[-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50];
function evaluate(st){ let v=0, mat=0; for(let i=0;i<64;i++){ const p=st.b[i]; if(p&&p.toLowerCase()!=="k"&&p.toLowerCase()!=="p") mat+=VAL[p.toLowerCase()]; }
  const end=mat<2600; for(let i=0;i<64;i++){ const p=st.b[i]; if(!p) continue; const t=p.toLowerCase(), w=isW(p), idx=w?i:63-i; let x=VAL[t]+(t==="k"&&end?KEG[idx]:PST[t][idx]); v+=w?x:-x; }
  return st.turn?-v:v; } /* from the side to move */
const order=(st,ms)=>{ for(const m of ms){ let s=0; if(m.cap) s=10*VAL[String(m.cap).toLowerCase()]-VAL[st.b[m.from].toLowerCase()]/10+1000; if(m.promo) s+=800; m.o=s; } return ms.sort((a,b)=>b.o-a.o); };
let nodes=0, limit=0, stop=false;
function quiesce(st,alpha,beta,ply){ nodes++; const stand=evaluate(st); if(stand>=beta) return beta; if(alpha<stand) alpha=stand; if(ply>6) return alpha;
  const side=st.turn; for(const m of order(st,pseudo(st,side,true))){ const u=make(st,m); if(attacked(st.b,kingSq(st.b,side),1-side)){ unmake(st,u); continue; } const sc=-quiesce(st,-beta,-alpha,ply+1); unmake(st,u); if(sc>=beta) return beta; if(sc>alpha) alpha=sc; }
  return alpha; }
function search(st,depth,alpha,beta,ply){ nodes++; if(nodes>limit){ stop=true; return 0; } const side=st.turn;
  if(depth<=0) return quiesce(st,alpha,beta,0); const ms=order(st,legal(st)); if(!ms.length) return inCheck(st,side)?-30000+ply:0; if(st.half>=100) return 0;
  for(const m of ms){ const u=make(st,m); const sc=-search(st,depth-1,-beta,-alpha,ply+1); unmake(st,u); if(stop) return 0; if(sc>=beta) return beta; if(sc>alpha) alpha=sc; }
  return alpha; }
G.choose=(g,s,rnd)=>{ const st=stOf(g), ms=legal(st); if(!ms.length) return null; const lvl=+g.opts.level||2; const depth=lvl===1?1:lvl===2?3:4; limit=lvl===1?2e4:lvl===2?6e4:2.5e5; nodes=0; stop=false;
  let best=null, prev=null;
  for(let d=1;d<=depth;d++){ let bv=-Infinity, bm=null; const list=order(st,ms.slice()); if(prev) list.sort((a,b)=>(b===prev?1:0)-(a===prev?1:0)); stop=false;
    for(const m of list){ const u=make(st,m); const noReply=legal(st).length===0; let sc=(noReply?(inCheck(st,st.turn)?30000:0):-search(st,d-1,-Infinity,Infinity,1))+(lvl===1?rnd(60)-30:rnd(8)-4); unmake(st,u); if(stop) break; if(sc>bv){ bv=sc; bm=m; } }
    if(stop&&d>1) break; if(bm){ best=bm; prev=bm; } }
  return best||ms[0]; };
G.think=(g,rnd)=>{ if(g.phase!=="playing") return false;
  if(g.drawOffer!==null&&isCpu(g.seats[1-g.drawOffer])){ const st=stOf(g); return G.answerDraw(g,1-g.drawOffer,evaluate(st)*(st.turn===1-g.drawOffer?1:-1)<-150); }
  const s=stOf(g).turn; if(!isCpu(g.seats[s])) return false; const m=G.choose(g,s,rnd); return !!m&&G.move(g,s,m.from,m.to,m.promo); };


/* ---- screens ---- */
const esc=t=>String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const FILLED={p:"♟",n:"♞",b:"♝",r:"♜",q:"♛",k:"♚"}, PNAME={p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"};
const glyph=p=>FILLED[p.toLowerCase()]+"︎";
const seats2=p=>p.slice(0,2), rnd=k=>root.Cards.randInt(k);
const T={};
T.command=(t,id,c,people)=>{ const g=t.game; if(!seats2(people).some(p=>p.id===id)) return false;
  if(c.a==="start"){ if(c.n!==g.n) return false; if(g.phase==="done"&&g.picker&&g.picker!==id) return false; return G.start(g,seats2(people),rnd,(c.col===0||c.col===1)?{who:id,col:c.col}:{}); }
  if(c.a==="load") return c.n===g.n&&G.load(g,c.id,seats2(people));
  if(c.a==="delsave"&&c.n===g.n&&g.phase!=="playing"){ if(!G.delSave(c.id,seats2(people))) return false; g.n++; return true; }
  const s=g.seats.indexOf(id); if(s<0||c.n!==g.n) return false; if(c.a==="save") return G.save(g);
  if(c.a==="move") return G.move(g,s,c.from,c.to,c.p); if(c.a==="resign") return G.resign(g,s); if(c.a==="offerdraw") return G.offerDraw(g,s);
  if(c.a==="takeback") return G.takeBack(g,s); if(c.a==="tbyes") return G.answerTakeBack(g,s,true); if(c.a==="tbno") return G.answerTakeBack(g,s,false); if(c.a==="yes") return G.answerDraw(g,s,true); if(c.a==="no") return G.answerDraw(g,s,false); return false; };
T.main={label:t=>t.game.phase==="done"?"Play again (swap colours)":"Start the game",quiet:true,onPhone:()=>true,can:(t,people)=>(t.game.phase==="waiting"||t.game.phase==="done")&&people.length>0,run:(t,people)=>G.start(t.game,seats2(people),rnd),auto:()=>false};
T.skip={label:"Let the computer take this seat",confirm:"Hand this player's pieces to the computer?",can:t=>t.game.phase==="playing"&&!isCpu(t.game.seats[stOf(t.game).turn]),run:t=>G.takeOver(t.game,stOf(t.game).turn)};
T.view=(t,people)=>{ const g=t.game; return {game:"chess",n:g.n,phase:g.phase,fen:g.fen,last:g.last,check:g.check,list:g.list.slice(-40),total:g.list.length,lost:g.lost,names:g.names,ids:g.seats,winner:g.winner,result:g.result,note:g.note,drawOffer:g.drawOffer,kind:g.kind||"standard",vsCpu:g.seats.some(isCpu),tbOffer:g.tbOffer===undefined?null:g.tbOffer,tbOk:[0,1].map(s=>G.canTakeBack(g,s)),tbUsed:g.tbUsed||[true,true],rec:g.rec,picker:g.picker,saves:g.phase==="playing"?[]:mySaves(seats2(people)).slice(0,8).map(x=>({id:x.id,label:x.names[0]+" vs "+x.names[1]+" · move "+x.list.length+" · "+new Date(x.at).toLocaleString([],{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})})),
  turn:fromFen(g.fen).turn,turnId:g.phase==="playing"?g.seats[fromFen(g.fen).turn]:null,seatsHere:seats2(people).map(p=>({id:p.id,name:p.name}))}; };
const VALS={p:1,n:3,b:3,r:5,q:9}, ORDER="qrbnp";
function boardHtml(v,o){ o=o||{}; const st=fromFen(v.fen), flip=!!o.flip; let h='<div class="chb'+(flip?" flip":"")+'" id="board">';
  const king=v.check?kingSq(st.b,st.turn):-1, targets=o.targets||{};
  for(let k=0;k<64;k++){ const i=flip?63-k:k, r=rankOf(i), f=fileOf(i), p=st.b[i], dark=(r+f)%2===1; let cls="cs "+(dark?"dk":"lt"), attr="";
    if(v.last&&(v.last[0]===i||v.last[1]===i)) cls+=" lastm"; if(o.sel===i) cls+=" sel"; if(i===king) cls+=" chk";
    const tg=targets[i]; if(tg) cls+=" tgt"+(p?" cap":"");
    if(o.tap){ if(tg&&tg.promo) attr=' data-sq="'+i+'" data-pro="1" data-from="'+o.sel+'"'; else if(tg) attr=cmd({a:"move",from:o.sel,to:i,n:v.n}); else if(p&&colorOf(p)===o.me) attr=' data-sq="'+i+'"'; else if(o.sel!=null) attr=' data-cancel="1"'; }
    const lab=(p?SIDES[colorOf(p)]+" "+PNAME[p.toLowerCase()]+" ":"empty ")+name(i);
    h+='<button class="'+cls+'" id="s'+i+'" '+(attr||"disabled")+' aria-label="'+lab+'">'+(p?'<span class="pc '+(isW(p)?"pw":"pb")+'">'+glyph(p)+'</span>':"")+(tg&&!p?'<span class="dot"></span>':"")+(f===(flip?7:0)?'<b class="rk">'+(8-r)+'</b>':"")+(r===(flip?0:7)?'<b class="fl">'+"abcdefgh"[f]+'</b>':"")+'</button>'; }
  return h+'</div>'; }
const kindHtml=v=>'<p class="dim" id="kind">'+(v.vsCpu?"Against the computer: take back as many moves as you like.":v.kind==="friendly"?"Friendly game: one take-back each, if the other player agrees.":"Standard game: no take-backs.")+'</p>';
const recHtml=v=>{ const r=v.rec; if(!r||r.w[0]+r.w[1]+r.d===0) return ""; const lead=r.w[0]===r.w[1]?"all square":(r.w[0]>r.w[1]?r.names[0]:r.names[1])+" leads";
  return '<p class="dim" id="rec">All games between you: '+esc(r.names[0])+" "+r.w[0]+" – "+r.w[1]+" "+esc(r.names[1])+(r.d?", "+r.d+" draw"+(r.d>1?"s":""):"")+". "+esc(lead.charAt(0).toUpperCase()+lead.slice(1))+".</p>"; };
const savesHtml=v=>v.saves&&v.saves.length?'<h2 class="tight">Saved games</h2>'+v.saves.map(x=>'<div class="svrow"><button class="plain wide" '+cmd({a:"load",id:x.id,n:v.n})+'>Continue: '+esc(x.label)+'</button><button class="plain del" data-confirm="Delete this saved game?" '+cmd({a:"delsave",id:x.id,n:v.n})+' aria-label="Delete saved game">✕</button></div>').join(""):"";
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
function lostHtml(v){ return '<p class="dim cap" id="score">'+[0,1].map(s=>{ const l=v.lost[s].slice().sort((a,b)=>ORDER.indexOf(a.toLowerCase())-ORDER.indexOf(b.toLowerCase())); return esc(v.names[s])+" ("+SIDES[s]+") lost: "+(l.length?l.map(glyph).join(" "):"none"); }).join(" — ")+'</p>'; }
const movesHtml=v=>{ const l=v.list, base=v.total-l.length; let t=""; for(let i=0;i<l.length;i++){ const n=base+i; t+=(n%2===0?(Math.floor(n/2)+1)+". ":"")+l[i]+" "; } return '<p class="dim moves" id="moves">'+(t?esc(t.trim()):"No moves yet.")+'</p>'; };
const KEY='<details class="amkey"><summary>How to play</summary><ul class="dim">'+
  '<li>White moves first. Tap one of your pieces, then tap a dot (or a ringed enemy piece) to move it there.</li>'+
  '<li>Pawn: one square forward (two from its start), captures one square diagonally. Reaching the far side turns it into a queen, rook, bishop or knight.</li>'+
  '<li>Knight jumps in an L. Bishop slides diagonally, rook straight, queen both. King moves one square.</li>'+
  '<li>Castling: the king moves two squares toward a rook and the rook hops over, if neither has moved, nothing is in between, and the king is not in check or crossing an attacked square.</li>'+
  '<li>Check: your king is attacked and you must get out of it. Checkmate (no way out) wins. No legal move and not in check is a draw (stalemate).</li>'+
  '<li>Take-backs: against the computer, as many as you like. Between two people, only in a Friendly game, once each, and the other player must agree. The host picks the game type.</li><li>Also drawn: the same position three times, 50 moves with no pawn move or capture, or too few pieces to mate.</li></ul></details>';
T.tableHtml=v=>v.phase==="waiting"?'<p>Chess for two, or one against the computer. Choose its strength in the options.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :'<div class="big">'+boardHtml(v,{})+lostHtml(v)+kindHtml(v)+recHtml(v)+movesHtml(v)+'<p id="fight">'+esc(v.note)+'</p>'+KEY+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?v.result:esc(v.names[v.turn])+" ("+SIDES[v.turn]+") to move"+(v.check?" — check!":".");
T.phoneHtml=(v,id,ui)=>{
  const here=v.seatsHere.some(s=>s.id===id), me=v.ids?v.ids.indexOf(id):-1;
  if(v.phase==="waiting") return head("Chess")+'<p class="dim">Checkmate the other king.</p>'+(here?(v.seatsHere.length===1?'<p class="dim">Play as:</p><div class="row four three"><button id="startW" '+cmd({a:"start",col:0,n:v.n})+'>White</button><button id="startB" '+cmd({a:"start",col:1,n:v.n})+'>Black</button><button id="start" class="plain" '+cmd({a:"start",n:v.n})+'>Either</button></div>':'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game (colours drawn by lot)</button>')+savesHtml(v):'<p>The table is full.</p>')+KEY;
  if(me<0) return head("Watching")+boardHtml(v,{})+lostHtml(v)+movesHtml(v)+KEY;
  if(ui.nc!==v.n){ ui.nc=v.n; ui.sel=null; ui.pro=null; }
  if(v.phase==="done") return head(v.winner===me?"You win!":v.winner===null?"Draw":"You lose")+boardHtml(v,{flip:me===1})+lostHtml(v)+'<p id="news">'+esc(v.result)+'</p>'+recHtml(v)+movesHtml(v)+
    (v.picker===null?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Play again (swap colours)</button>':v.picker===id?'<p>'+(v.ids.filter(x=>x&&!x.startsWith("cpu")).length===1?"Choose your colour:":"You lost last, so you choose colours:")+'</p><div class="row four three"><button id="startW" '+cmd({a:"start",col:0,n:v.n})+'>White</button><button id="startB" '+cmd({a:"start",col:1,n:v.n})+'>Black</button><button id="start" class="plain" '+cmd({a:"start",n:v.n})+'>Swap</button></div>':'<p class="dim">'+esc(v.names[v.ids.indexOf(v.picker)])+' lost last and chooses colours.</p>')+savesHtml(v)+KEY;
  const mine=v.turn===me, st=fromFen(v.fen); let targets={}, sel=null;
  if(mine&&ui.sel!=null&&st.b[ui.sel]&&colorOf(st.b[ui.sel])===me){ sel=ui.sel; for(const m of legal(st)) if(m.from===sel) targets[m.to]={promo:!!m.promo}; } else ui.sel=null;
  const offerAgainstMe=v.drawOffer!==null&&v.drawOffer!==me;
  if(mine&&ui.pro&&sel===ui.pro.from){ const to=ui.pro.to; return head("Promote to…")+boardHtml(v,{flip:me===1,me,sel,targets:{[to]:{}}})+'<div class="row four">'+["q","r","b","n"].map(x=>'<button class="pick" '+cmd({a:"move",from:sel,to,p:x,n:v.n})+' aria-label="'+PNAME[x]+'"><span class="pc '+(me?"pb":"pw")+'">'+glyph(x)+'</span></button>').join("")+'</div><button class="plain" data-cancel="1">Cancel</button>'+KEY; }
  const title=offerAgainstMe?esc(v.names[v.drawOffer])+" offers a draw":mine?(v.check?"Check! Your move":sel==null?"Your move":"Tap a dot to move"):esc(v.names[v.turn])+" is thinking…";
  let h=head(title)+boardHtml(v,{tap:mine,sel,me,flip:me===1,targets})+lostHtml(v)+'<p id="fight" class="dim">'+esc(v.note)+'</p>'+kindHtml(v)+recHtml(v)+movesHtml(v);
  const tbAgainstMe=v.tbOffer!==null&&v.tbOffer!==me;
  if(tbAgainstMe) h+='<div class="row two"><button id="tbyes" '+cmd({a:"tbyes",n:v.n})+'>Allow take-back</button><button id="tbno" class="plain" '+cmd({a:"tbno",n:v.n})+'>No thanks</button></div>';
  else if(v.vsCpu||v.kind==="friendly") h+='<button id="takeback" class="plain wide" '+(v.tbOffer===me?"disabled":v.tbOk[me]?cmd({a:"takeback",n:v.n}):"disabled")+'>'+(v.tbOffer===me?"Asked for a take-back…":v.vsCpu?"Take back my last move":v.tbUsed[me]?"Take-back used":"Take back my last move (once)")+'</button>';
  if(offerAgainstMe) h+='<div class="row two"><button id="yes" '+cmd({a:"yes",n:v.n})+'>Accept draw</button><button id="no" class="plain" '+cmd({a:"no",n:v.n})+'>Decline</button></div>';
  else h+='<div class="row two"><button id="draw" class="plain" '+(v.drawOffer===me?"disabled":cmd({a:"offerdraw",n:v.n}))+'>'+(v.drawOffer===me?"Draw offered":"Offer a draw")+'</button><button id="resign" class="plain" data-confirm="Resign this game?" '+cmd({a:"resign",n:v.n})+'>Resign</button></div>';
  h+='<button id="save" class="plain wide" '+cmd({a:"save",n:v.n})+'>Save to continue later</button>';
  return h+KEY; };
T.tap=(d,ui)=>{ if(d.cancel){ ui.sel=null; ui.pro=null; return; } const i=+d.sq; if(d.pro){ ui.pro={from:+d.from,to:i}; return; } ui.pro=null; ui.sel=ui.sel===i?null:i; };
T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>700; T.bot=t=>G.think(t.game,k=>root.Cards.randInt(k));
T.newGame=old=>old&&old.v===1&&old.fen&&old.lost?old:G.newGame();
T.options=[{key:"level",label:"Computer",choices:[["1","Easy"],["2","Normal"],["3","Strong"]]},{key:"kind",label:"Game between two people",choices:[["standard","Standard (no take-backs)"],["friendly","Friendly (one take-back each)"]]}];
G.table=T;
(root.Games=root.Games||{}).chess=G;
})(typeof window!=="undefined"?window:globalThis);
