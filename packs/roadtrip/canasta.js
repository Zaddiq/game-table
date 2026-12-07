"use strict";
/* Canasta (classic rules). Two decks and four jokers; 2s and jokers are wild; red 3s score 100 and are replaced at once; black 3s block the pile and only meld when going out.
   Make melds of 3+ cards of one rank (never more wilds than naturals, at most 3 wilds); seven cards is a canasta (500 natural, 300 mixed).
   Each turn: draw (or take the discard pile), meld, discard. The first meld of a hand must reach a minimum that depends on your team's score. Go out once your side has a canasta.
   2 players (15 cards, draw 2), 3 players (13 each, no partners), 4 players (11 each, partners sit across). Computers fill the chairs. */
(function(root){
const RANKS=["A","2","3","4","5","6","7","8","9","10","J","Q","K"], SUITS=["♠","♥","♦","♣"];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'", rnd=n=>root.Cards.randInt(n);
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const isWild=c=>c.r==="2"||c.r==="JK", isRed3=c=>c.r==="3"&&(c.s==="♥"||c.s==="♦");
const pts=c=>c.r==="JK"?50:c.r==="2"||c.r==="A"?20:["8","9","10","J","Q","K"].includes(c.r)?10:5;   /* red 3s never sit in a hand or meld */
const order=c=>isWild(c)?99:RANKS.indexOf(c.r)*4+SUITS.indexOf(c.s);
const sortHand=h=>h.sort((a,b)=>order(a)-order(b)||a.i-b.i);
const wilds=m=>m.filter(isWild).length, isCanasta=m=>m.length>=7;
const hasCanasta=melds=>Object.values(melds).some(isCanasta);
const minFor=s=>s<0?15:s<1500?50:s<3000?90:120;
const say=(g,s)=>{ g.log=g.log.concat(s).slice(-8); };
const G={id:"canasta",name:"Canasta",maxPlayers:4,pts,isWild,isRed3,minFor,hasCanasta};
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{cpus:1,target:5000},p:[],teams:[],tOf:[],stock:[],pile:[],frozen:false,turn:0,stage:"draw",dealer:0,hands:0,log:[],note:"",last:null,startMelded:false});
const team=(g,seat)=>g.teams[g.tOf[seat]];
const top=g=>g.pile[g.pile.length-1]||null;
G.start=(g,people)=>{
  if(g.phase==="playing"||!people.length) return false;
  const hs=people.slice(0,4), total=Math.min(4,Math.max(2,hs.length+(g.opts.cpus|0))), slots=total===4?[0,2,1,3]:[0,1,2];
  const seats=Array(total).fill(null); hs.forEach((p,k)=>{ seats[slots[k]]={id:p.id,name:p.name,hand:[]}; });
  let c=0; for(let s=0;s<total;s++) if(!seats[s]){ c++; seats[s]={id:"cpu"+c,name:"Computer "+c,hand:[]}; }
  if(c===1) seats.find(p=>p.id==="cpu1").name="Computer";
  g.p=seats; g.tOf=total===4?[0,1,0,1]:seats.map((_,i)=>i);
  g.teams=Array.from({length:Math.max(...g.tOf)+1},(_,k)=>({score:0,melds:{},red:[],melded:false,base:0,seats:g.tOf.map((t,s)=>t===k?s:-1).filter(s=>s>=0)}));
  g.hands=0; g.dealer=total-1; return G.deal(g);
};
G.teamName=(g,k)=>g.teams[k].seats.map(s=>g.p[s].name).join(" & ");
G.deal=g=>{
  const deck=[]; let i=0; for(let d=0;d<2;d++) for(const s of SUITS) for(const r of RANKS) deck.push({i:i++,r,s}); for(let k=0;k<4;k++) deck.push({i:i++,r:"JK",s:"★"});
  g.stock=root.Cards.shuffle(deck); g.pile=[]; g.frozen=false; g.hands++; g.dealer=(g.dealer+1)%g.p.length; g.last=null; g.note=""; g.log=[];
  g.teams.forEach(t=>{ t.melds={}; t.red=[]; t.melded=false; t.base=t.score; }); const each=g.p.length===2?15:g.p.length===3?13:11;
  g.p.forEach(p=>{ p.hand=[]; }); for(let k=0;k<each;k++) for(const p of g.p) p.hand.push(g.stock.pop());
  g.p.forEach((p,s)=>{ let again=true; while(again){ again=false; for(const c of p.hand.slice()) if(isRed3(c)){ p.hand.splice(p.hand.indexOf(c),1); team(g,s).red.push(c); p.hand.push(g.stock.pop()); again=true; } } sortHand(p.hand); });
  g.turn=(g.dealer+1)%g.p.length;
  let c=g.stock.pop(); while(isRed3(c)){ team(g,g.turn).red.push(c); c=g.stock.pop(); }
  g.pile=[c]; g.frozen=isWild(c); g.stage="draw"; g.phase="playing"; g.startMelded=team(g,g.turn).melded; g.n++;
  say(g,"Hand "+g.hands+". The top card is "+c.r+c.s+(g.frozen?" (a wild card: the pile is frozen)":"")+"."); return true;
};
const find=(hand,id)=>hand.find(c=>c.i===id);
/* check a set of groups against a copy of the team's melds; returns {ok,err,melds,used,total} without changing the game */
function lay(g,seat,groups,topCard){
  const t=team(g,seat), hand=g.p[seat].hand, melds={}; for(const r in t.melds) melds[r]=t.melds[r].slice();
  const used=[], seen=new Set(); let total=0, black3=false;
  for(let gi=0;gi<groups.length;gi++){
    const gr=groups[gi]; if(!gr||!Array.isArray(gr.ids)) return {ok:false,err:"Bad group."};
    const cards=[]; for(const id of gr.ids){ const c=find(hand,id); if(!c||seen.has(id)) return {ok:false,err:"Those cards are not in your hand."}; seen.add(id); cards.push(c); used.push(c); }
    if(gi===0&&topCard) cards.push(topCard);
    if(!cards.length) return {ok:false,err:"Empty group."};
    const nat=cards.filter(c=>!isWild(c)); let r;
    if(nat.length&&nat.every(c=>c.r==="3"&&!isRed3(c))&&nat.length===cards.length){ if(cards.length<3) return {ok:false,err:"Black 3s need three cards."}; r="3"; black3=true; }
    else { const rs=[...new Set(nat.map(c=>c.r))]; if(rs.length>1) return {ok:false,err:"A meld is one rank."}; r=rs[0]; if(!nat.length){ r=gr.to; if(!r||!melds[r]) return {ok:false,err:"Wild cards need a meld to join."}; } if(r==="3") return {ok:false,err:"3s cannot be melded this way."}; }
    if(gr.to&&gr.to!==r) return {ok:false,err:"Those cards do not match that meld."};
    const have=melds[r]; if(have&&have.length>=7&&!wilds(have)&&cards.some(isWild)) return {ok:false,err:"No wild cards on a natural canasta."};
    const cand=have?have.concat(cards):cards; if(cand.length<3) return {ok:false,err:"A meld needs three cards."};
    const w=wilds(cand); if(w>3||w>cand.length-w) return {ok:false,err:"Too many wild cards in that meld."};
    melds[r]=cand; total+=cards.reduce((s,c)=>s+pts(c),0);
  }
  const remain=hand.length-used.length;
  if(!t.melded&&total<minFor(t.base)) return {ok:false,err:"Your first meld needs "+minFor(t.base)+" points (this one has "+total+").",need:true};
  if(black3&&remain>0) return {ok:false,err:"Black 3s can only be melded when you go out."};
  if(!hasCanasta(melds)&&remain<2&&!(remain===0&&false)) return {ok:false,err:"You need a canasta before you can go out, so keep at least two cards."};
  return {ok:true,melds,used,total,remain};
}
G.lay=lay;
function commit(g,seat,res){ const t=team(g,seat), hand=g.p[seat].hand; t.melds=res.melds; t.melded=true; for(const c of res.used) hand.splice(hand.indexOf(c),1); }
const need=(g,seat,stage)=>g.phase==="playing"&&g.turn===seat&&g.stage===stage;
G.draw=(g,seat)=>{
  if(!need(g,seat,"draw")||!g.stock.length) return false; const p=g.p[seat], n=g.p.length===2?2:1; let got=0;
  while(got<n&&g.stock.length){ const c=g.stock.pop(); if(isRed3(c)){ team(g,seat).red.push(c); say(g,p.name+" draws a red 3 (+100)."); continue; } p.hand.push(c); got++; }
  sortHand(p.hand); g.stage="play"; g.startMelded=team(g,seat).melded; say(g,p.name+" draws."); g.n++; return true;
};
G.frozenFor=(g,seat)=>g.frozen||!team(g,seat).melded;
G.take=(g,seat,ids,groups)=>{
  if(!need(g,seat,"draw")) return false; const c=top(g), p=g.p[seat], t=team(g,seat); if(!c||isWild(c)||c.r==="3"){ g.note="That card cannot be taken."; return false; }
  const cards=(ids||[]).map(i=>find(p.hand,i)); if(cards.some(x=>!x)) return false; const nat=cards.filter(x=>!isWild(x)), fz=G.frozenFor(g,seat);
  if(nat.some(x=>x.r!==c.r)){ g.note="Use cards of the top card's rank."; return false; }
  if(fz){ if(cards.length&&(cards.length!==nat.length||nat.length<2)){ g.note="A frozen pile needs two natural cards of that rank."; return false; } if(!cards.length){ g.note="The pile is frozen: you need two natural cards of that rank."; return false; } }
  else { if(!cards.length&&!t.melds[c.r]){ g.note="You need cards of that rank, or a meld to add it to."; return false; } if(cards.length===1&&!t.melds[c.r]){ g.note="Use at least two cards from your hand."; return false; } }
  const res=lay(g,seat,[{ids:cards.map(x=>x.i),to:t.melds[c.r]?c.r:undefined}].concat(groups||[]),c); if(!res.ok){ g.note=res.err; return false; }
  const pick=g.pile.slice(0,-1); g.pile=[]; g.frozen=false; commit(g,seat,res); p.hand.push(...pick); sortHand(p.hand);
  g.stage="play"; g.startMelded=false; g.note=""; say(g,p.name+" takes the pile ("+(pick.length+1)+" cards)."); g.n++; return true;
};
G.meld=(g,seat,groups)=>{
  if(!need(g,seat,"play")||!groups||!groups.length) return false; const res=lay(g,seat,groups); if(!res.ok){ g.note=res.err; return false; }
  const wasCan=hasCanasta(team(g,seat).melds); commit(g,seat,res); g.note=""; const t=team(g,seat);
  say(g,g.p[seat].name+" melds "+res.used.length+" card"+(res.used.length===1?"":"s")+(!wasCan&&hasCanasta(t.melds)?" and makes a canasta!":"."));
  g.n++; if(!g.p[seat].hand.length) return finish(g,seat); return true;
};
G.discard=(g,seat,id)=>{
  if(!need(g,seat,"play")) return false; const p=g.p[seat], c=find(p.hand,id); if(!c) return false;
  if(p.hand.length===1&&!hasCanasta(team(g,seat).melds)){ g.note="You cannot go out without a canasta."; return false; }
  p.hand.splice(p.hand.indexOf(c),1); g.pile.push(c); if(isWild(c)) g.frozen=true; g.note=""; say(g,p.name+" discards "+c.r+c.s+".");
  if(!p.hand.length) return finish(g,seat);
  g.turn=(g.turn+1)%g.p.length; g.stage="draw"; g.startMelded=team(g,g.turn).melded; g.n++; return true;
};
G.pass=(g,seat)=>{ if(!need(g,seat,"draw")||g.stock.length) return false; say(g,"The stock is empty."); return finish(g,null); };
function finish(g,out){
  const outTeam=out===null?-1:g.tOf[out], rows=[];
  g.teams.forEach((t,k)=>{
    let meldPts=0, can=0; for(const r in t.melds){ const m=t.melds[r]; meldPts+=m.reduce((s,c)=>s+pts(c),0); if(isCanasta(m)) can+=wilds(m)?300:500; }
    const reds=t.red.length, red=(reds===4?800:reds*100)*(t.melded?1:-1), goOut=k===outTeam?(g.startMelded?100:200):0;
    const left=t.seats.reduce((s,seat)=>s+g.p[seat].hand.reduce((a,c)=>a+pts(c),0),0), gain=meldPts+can+red+goOut-left;
    rows.push({team:k,meld:meldPts,canasta:can,red,out:goOut,left:-left,gain,total:t.score+gain}); t.score+=gain; });
  g.last={out,rows}; g.turn=null; g.n++;
  const best=Math.max(...g.teams.map(t=>t.score)), win=g.teams.map((t,k)=>t.score===best?k:-1).filter(k=>k>=0);
  g.note=(out===null?"The stock ran out. ":g.p[out].name+" goes out. ")+g.teams.map((t,k)=>G.teamName(g,k)+" "+(rows[k].gain>=0?"+":"")+rows[k].gain).join(", ")+".";
  g.phase=best>=g.opts.target&&win.length===1?"done":"over"; return true;
}
G.next=g=>g.phase==="over"&&G.deal(g);
/* ---- the computer ---- */
const clone=g=>JSON.parse(JSON.stringify(g));
function botGroups(g,seat,skip){
  const t=team(g,seat), hand=g.p[seat].hand.filter(c=>!(skip||[]).includes(c.i)), nat={}, spare=hand.filter(isWild);
  for(const c of hand) if(!isWild(c)&&c.r!=="3") (nat[c.r]=nat[c.r]||[]).push(c);
  const groups=[]; let wl=spare.slice();
  for(const r in t.melds){ const add=nat[r]||[]; delete nat[r]; const m=t.melds[r]; const len=m.length+add.length;
    const ids=add.map(c=>c.i); const needW=7-len;   /* a wild or two to finish a canasta */
    if(len>=5&&len<7&&needW<=wl.length&&wilds(m)+needW<=3&&!(wilds(m)+needW>m.length+add.length-wilds(m)-needW)){ for(let k=0;k<needW;k++) ids.push(wl.pop().i); }
    if(ids.length) groups.push({ids,to:r}); }
  for(const r of Object.keys(nat)) if(nat[r].length>=3){ groups.push({ids:nat[r].map(c=>c.i)}); delete nat[r]; }
  const sum=gs=>gs.reduce((s,gr)=>s+gr.ids.reduce((a,i)=>a+pts(find(hand,i)),0),0);
  const pairs=Object.keys(nat).filter(r=>nat[r].length===2).sort((a,b)=>pts(nat[b][0])-pts(nat[a][0]));
  const useWild=(r)=>{ if(!wl.length) return false; groups.push({ids:[nat[r][0].i,nat[r][1].i,wl.pop().i]}); return true; };
  if(!t.melded){ for(const r of pairs){ if(sum(groups)>=minFor(t.base)) break; useWild(r); } if(sum(groups)<minFor(t.base)) return []; }
  else for(const r of pairs) if(wl.length>1) useWild(r);
  /* never leave a hand that cannot discard */
  let guard=0; while(groups.length&&guard++<10){ const res=lay(g,seat,groups); if(res.ok) break; if(res.need) return []; groups.pop(); }
  return groups;
}
function botTake(g,seat){
  const c=top(g); if(!c||isWild(c)||c.r==="3") return null; const p=g.p[seat], t=team(g,seat), fz=G.frozenFor(g,seat);
  const mine=p.hand.filter(x=>!isWild(x)&&x.r===c.r), ws=p.hand.filter(isWild), tries=[];
  if(t.melds[c.r]&&!fz) tries.push([]);
  if(mine.length>=2&&(g.pile.length>=3||t.melds[c.r])) tries.push([mine[0].i,mine[1].i]);
  if(!fz&&mine.length>=1&&ws.length>=1&&g.pile.length>=5&&!t.melds[c.r]) tries.push([mine[0].i,ws[0].i]);
  for(const ids of tries){
    for(const extras of [[],botGroups(g,seat,ids)]){
      const h=clone(g); if(G.take(h,seat,ids,extras)) return {ids,groups:extras}; }
  }
  return null;
}
function discardPick(g,seat){
  const p=g.p[seat], t=team(g,seat), oppMelds=new Set(); g.teams.forEach((q,k)=>{ if(k!==g.tOf[seat]) for(const r in q.melds) oppMelds.add(r); });
  const cnt={}; for(const c of p.hand) cnt[c.r]=(cnt[c.r]||0)+1;
  const cost=c=>{ if(isWild(c)) return 1000; let k=pts(c); if(c.r==="3") k=-20; else { if(cnt[c.r]>=2) k+=40; if(cnt[c.r]>=3) k+=40; if(t.melds[c.r]) k+=200; if(oppMelds.has(c.r)) k-=25; if(g.pile.length>6&&oppMelds.has(c.r)) k-=10; } return k; };
  const hand=p.hand.slice().sort((a,b)=>cost(a)-cost(b)); return hand[0];
}
G.think=g=>{
  const seat=g.turn; if(g.phase!=="playing"||seat===null||!isCpu(g.p[seat].id)) return false;
  if(g.stage==="draw"){ const tk=botTake(g,seat); if(tk) return G.take(g,seat,tk.ids,tk.groups); if(!g.stock.length) return G.pass(g,seat); return G.draw(g,seat); }
  const groups=botGroups(g,seat); if(groups.length&&G.meld(g,seat,groups)) return true;
  const c=discardPick(g,seat); return G.discard(g,seat,c.i);
};
G.takeOver=(g,seat)=>{ const p=g.p[seat]; if(!p||isCpu(p.id)) return false; p.id="cpu-"+seat; p.name+=" (computer)"; g.n++; return true; };
(root.Games=root.Games||{}).canasta=G;
G._ui={esc,cmd,rnd,isCpu,sortHand,top,team};
/* ---------------- screens ---------------- */
const T={}, red=c=>c.s==="♥"||c.s==="♦", face=c=>c.r==="JK"?"JK":c.r;
T.command=(t,id,c,people)=>{
  const g=t.game; if(!people.slice(0,4).some(p=>p.id===id)||c.n!==g.n) return false;
  if(c.a==="start") return G.start(g,people);
  if(c.a==="next") return G.next(g);
  const seat=g.p.findIndex(p=>p.id===id); if(seat<0) return false; g.note="";
  let ok=false;
  if(c.a==="draw") ok=G.draw(g,seat); else if(c.a==="take") ok=G.take(g,seat,c.ids,c.groups); else if(c.a==="meld") ok=G.meld(g,seat,c.groups);
  else if(c.a==="discard") ok=G.discard(g,seat,c.id); else if(c.a==="pass") ok=G.pass(g,seat);
  if(ok){ g.acts=(g.acts|0)+1; return true; } if(g.note){ g.n++; return true; } return false;
};
T.main={label:t=>t.game.phase==="over"?"Next hand":t.game.phase==="done"?"New game":"Deal the cards",quiet:true,onPhone:()=>true,can:(t,people)=>t.game.phase!=="playing"&&people.length>0,
  run:(t,people)=>t.game.phase==="over"?G.next(t.game):G.start(t.game,people),auto:()=>false};
T.skip={label:"Let the computer take this seat",confirm:"Hand this player's seat to the computer?",can:t=>t.game.phase==="playing"&&!isCpu(t.game.p[t.game.turn].id),run:t=>G.takeOver(t.game,t.game.turn)};
T.view=(t,people)=>{ const g=t.game;
  return {game:"canasta",n:g.n,acts:g.acts|0,phase:g.phase,hands:g.hands,target:g.opts.target,cpus:g.opts.cpus,stage:g.stage,turn:g.turn===null||!g.p[g.turn]?null:g.p[g.turn].id,
    top:top(g),pile:g.pile.length,frozen:g.frozen,stock:g.stock.length,dealer:g.dealer,
    p:g.p.map(p=>({id:p.id,name:p.name,count:p.hand.length})),tOf:g.tOf,
    teams:g.teams.map((q,k)=>({name:G.teamName(g,k),score:q.score,red:q.red.length,melded:q.melded,min:G.minFor(q.base),seats:q.seats,melds:Object.keys(q.melds).map(r=>({r,cards:q.melds[r]}))})),
    last:g.last,note:g.note,log:g.log,seats:people.slice(0,4).map(p=>({id:p.id,name:p.name}))}; };
T.privateView=(t,id)=>{ const g=t.game, seat=g.p.findIndex(p=>p.id===id); return seat<0?{n:g.n,in:false}:{n:g.n,in:true,hand:g.p[seat].hand}; };
const head=text=>'<h1 id="status" role="status" class="tight">'+text+'</h1>';
const mini=c=>'<i class="mc'+(red(c)?" r":"")+'">'+face(c)+c.s+'</i>';
const meldChip=(m,tap)=>{ const w=m.cards.filter(isWild).length, can=m.cards.length>=7; return '<'+(tap?'button data-meld="'+m.r+'"':'span')+' class="cm'+(can?(w?" mix":" nat"):"")+'" id="meld-'+m.r+'">'+m.r+'×'+m.cards.length+(can?(w?" ◐":" ★"):"")+(w&&!can?"+"+w+"w":"")+'</'+(tap?'button':'span')+'>'; };
const scoreStrip=(v,me)=>'<div class="cnscore">'+v.teams.map((q,k)=>'<div class="'+(me!==null&&v.tOf[me]===k?"mine":"")+'"><b>'+esc(q.name)+'</b> '+q.score+(q.red?' · 3♥×'+q.red:"")+(!q.melded&&v.phase==="playing"?' · needs '+q.min:"")+'</div>').join("")+'</div>';
const pileBox=v=>'<div class="cnpile"><div><small>Pile</small>'+(v.top?mini(v.top):'<i class="mc">–</i>')+'<small id="pilen">'+v.pile+' cards'+(v.frozen?" ❄":"")+'</small></div><div><small>Stock</small><i class="mc back">'+v.stock+'</i></div></div>';
const allMelds=(v,me,tap)=>v.teams.map((q,k)=>'<div class="cnmelds"><small>'+(me!==null&&v.tOf[me]===k?"Your melds":esc(q.name))+'</small> '+(q.melds.map(m=>meldChip(m,tap&&me!==null&&v.tOf[me]===k)).join("")||'<span class="dim">none</span>')+'</div>').join("");
const result=v=>{ if(!v.last) return ""; return '<div class="cnres">'+v.last.rows.map(r=>'<div><b>'+esc(v.teams[r.team].name)+'</b>: melds '+r.meld+', canastas '+r.canasta+', red 3s '+r.red+(r.out?', out '+r.out:"")+', hand '+r.left+' = <b>'+(r.gain>=0?"+":"")+r.gain+'</b> → '+r.total+'</div>').join("")+'</div>'; };
T.tableHtml=v=>v.phase==="waiting"?'<p>Join on your phones. Classic Canasta: meld, take the pile, go out.</p>':scoreStrip(v,null)+pileBox(v)+allMelds(v,null,false)+(v.last?result(v):"")+'<ul class="shiplog" id="log">'+v.log.slice(-5).map(l=>"<li>"+esc(l)+"</li>").join("")+'</ul>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="over"||v.phase==="done"?v.note:((v.p.find(p=>p.id===v.turn)||{}).name||"")+(v.stage==="draw"?" to draw.":" to meld or discard.");
T.phoneHtml=(v,id,ui,mine)=>{
  const here=v.seats.some(s=>s.id===id);
  if(v.phase==="waiting") return head("Canasta")+'<p class="dim">Make melds of 3 or more of a rank (2s and jokers are wild), take the discard pile when you can, make a canasta (7 cards) and go out. First meld needs 50 points to start. Game to '+v.target+'. Partners sit across in a four-player game.</p><p class="dim">At the table: '+v.seats.map(s=>esc(s.name)).join(", ")+'. Computers: '+v.cpus+'.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Deal the cards</button>':'<p>The table is full.</p>');
  const me=v.p.findIndex(p=>p.id===id); if(me<0) return head("Watching")+scoreStrip(v,null)+pileBox(v)+allMelds(v,null,false);
  const ready=mine&&mine.in&&mine.n===v.n, my=v.turn===id&&v.phase==="playing";
  if(ui.acts!==v.acts||ui.hands!==v.hands){ ui.acts=v.acts; ui.hands=v.hands; ui.sel=[]; ui.groups=[]; }
  ui.sel=ui.sel||[]; ui.groups=ui.groups||[];
  const hand=ready?mine.hand:[], staged=new Set(ui.groups.flatMap(g=>g.ids)); ui.sel=ui.sel.filter(i=>hand.some(c=>c.i===i)&&!staged.has(i));
  const best=Math.max(...v.teams.map(t=>t.score)), mt=v.teams[v.tOf[me]];
  const title=v.phase==="done"?(mt.score===best?"Your side won the game!":esc(v.teams.find(t=>t.score===best).name)+" win"):v.phase==="over"?"Hand over":my?(v.stage==="draw"?"Your turn: draw or take the pile":"Meld, then discard"):esc((v.p.find(p=>p.id===v.turn)||{}).name||"…")+" is playing";
  let h=head(title)+scoreStrip(v,me)+pileBox(v)+allMelds(v,me,my&&v.stage==="play"||my&&v.stage==="draw");
  if(v.note&&v.phase==="playing"&&!result(v)) h+='<p id="news" class="warn">'+esc(v.note)+'</p>'; if(v.phase!=="playing") h+=result(v)+'<p id="news">'+esc(v.note)+'</p>';
  const nameOf=ids=>ids.map(i=>{ const c=hand.find(x=>x.i===i); return c?face(c)+c.s:"?"; }).join(" ");
  if(ui.groups.length) h+='<div class="cnstage" id="staged"><b>Staged:</b> '+ui.groups.map(g=>nameOf(g.ids)+(g.to?" → "+g.to:"")).join(" | ")+' <button data-clear="1" class="plain" id="clear">Clear</button></div>';
  h+='<div class="cnhand" id="hand">'+hand.filter(c=>!staged.has(c.i)).map(c=>'<button class="cn'+(red(c)?" r":"")+(ui.sel.includes(c.i)?" on":"")+'" data-card="'+c.i+'" aria-label="'+face(c)+c.s+'">'+face(c)+'<small>'+c.s+'</small></button>').join("")+'</div>';
  if(my&&v.phase==="playing"){
    const sel=ui.sel, gs=ui.groups;
    if(v.stage==="draw"){
      h+='<div class="cnbtns"><button id="draw" '+(v.stock?cmd({a:"draw",n:v.n}):"disabled")+'>Draw</button><button id="take" '+(v.pile&&v.top?cmd({a:"take",ids:sel,groups:gs,n:v.n}):"disabled")+'>Take pile'+(sel.length?" with "+sel.length:"")+'</button></div>';
      h+='<div class="cnbtns"><button id="newm" class="plain" data-newm="1" '+(sel.length?"":"disabled")+'>Stage a meld</button>'+(v.stock?"":'<button id="pass" '+cmd({a:"pass",n:v.n})+'>Stock empty: end hand</button>')+'</div>';
    } else {
      h+='<div class="cnbtns"><button id="newm" class="plain" data-newm="1" '+(sel.length?"":"disabled")+'>Stage a new meld</button><button id="lay" '+(gs.length?cmd({a:"meld",groups:gs,n:v.n}):"disabled")+'>Lay down'+(gs.length?" ("+gs.length+")":"")+'</button></div>';
      h+='<button id="discard" class="wide" '+(sel.length===1?cmd({a:"discard",id:sel[0],n:v.n}):"disabled")+'>'+(sel.length===1?"Discard the selected card":"Select one card to discard")+'</button>';
    }
  }
  if(v.phase==="over") h+='<button id="next" class="wide" '+cmd({a:"next",n:v.n})+'>Next hand</button>';
  if(v.phase==="done") h+='<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>New game</button>';
  return h;
};
T.tap=(d,ui)=>{ ui.sel=ui.sel||[]; ui.groups=ui.groups||[];
  if(d.card!==undefined){ const i=+d.card, k=ui.sel.indexOf(i); if(k>=0) ui.sel.splice(k,1); else ui.sel.push(i); }
  else if(d.meld){ if(ui.sel.length){ ui.groups.push({ids:ui.sel.slice(),to:d.meld}); ui.sel=[]; } }
  else if(d.newm){ if(ui.sel.length){ ui.groups.push({ids:ui.sel.slice()}); ui.sel=[]; } }
  else if(d.clear){ ui.groups=[]; ui.sel=[]; } };
T.autoLabel=null; T.next="hand"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>900; T.bot=t=>G.think(t.game);
T.newGame=old=>old&&old.v===1&&old.teams&&old.stock?old:G.newGame();
T.options=[{key:"cpus",label:"Computer players",choices:[["0","none (people only)"],["1","1"],["2","2"],["3","3"]]},{key:"target",label:"Game to",choices:[["3000","3000 points"],["5000","5000 points"],["7500","7500 points"]]}];
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
