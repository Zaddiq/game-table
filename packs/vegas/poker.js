"use strict";
/* Poker rules: hand ranking, no-limit betting with side pots, three games (Texas Hold'em, five-card draw, and draw where you
   need jacks or better to open), the house rake, and the computer player. Money here is plain numbers; the table screen
   (poker-table.js) decides where stacks come from (shared Vegas chips, or a home game's own). */
(function(root){
const r2=x=>Math.round(x*100)/100;
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const rank=c=>c.r==="A"?14:c.r==="K"?13:c.r==="Q"?12:c.r==="J"?11:+c.r;
const P4=15**4, P5=15**5, JACKS=P5+11*P4;   /* the lowest score that is a pair of jacks */
const RN={14:"Ace",13:"King",12:"Queen",11:"Jack",10:"Ten",9:"Nine",8:"Eight",7:"Seven",6:"Six",5:"Five",4:"Four",3:"Three",2:"Two"};
const plural=n=>n===6?"Sixes":RN[n]+"s";
const VARIANTS={holdem:"Texas Hold'em",draw:"Five-card draw",jacks:"Jacks or better to open"};
const money=(m,x)=>{ const v=r2(x), s=v.toLocaleString("en-US",{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2}); return m===1?s:"$"+s; };
/* a hand's score: category (0 high card … 8 straight flush) then five tie-break digits, so bigger always wins */
function eval5(h){
  const r=h.map(rank).sort((a,b)=>b-a), flush=h.every(c=>c.s===h[0].s); let st=0;
  if(new Set(r).size===5){ if(r[0]-r[4]===4) st=r[0]; else if(r[0]===14&&r[1]===5&&r[4]===2) st=5; }
  const cnt={}; r.forEach(x=>{ cnt[x]=(cnt[x]||0)+1; });
  const g=Object.keys(cnt).map(Number).sort((a,b)=>cnt[b]-cnt[a]||b-a), sh=g.map(x=>cnt[x]).join("");
  let cat,tb;
  if(st&&flush){ cat=8; tb=[st]; } else if(sh==="41"){ cat=7; tb=g; } else if(sh==="32"){ cat=6; tb=g; } else if(flush){ cat=5; tb=r; }
  else if(st){ cat=4; tb=[st]; } else if(sh==="311"){ cat=3; tb=g; } else if(sh==="221"){ cat=2; tb=g; } else if(sh==="2111"){ cat=1; tb=g; } else { cat=0; tb=r; }
  let s=cat; for(let i=0;i<5;i++) s=s*15+(tb[i]||0); return s;
}
function combos(a,k){ const out=[], cur=[]; (function go(s){ if(cur.length===k){ out.push(cur.slice()); return; } for(let i=s;i<a.length;i++){ cur.push(a[i]); go(i+1); cur.pop(); } })(0); return out; }
const CB={5:[[0,1,2,3,4]],6:combos([0,1,2,3,4,5],5),7:combos([0,1,2,3,4,5,6],5)};
function best(cards){ if(cards.length===5) return eval5(cards); let b=-1; for(const c of CB[cards.length]){ const s=eval5(c.map(i=>cards[i])); if(s>b) b=s; } return b; }
function describe(s){
  const cat=Math.floor(s/P5), d0=Math.floor(s/P4)%15, d1=Math.floor(s/15**3)%15;
  return [()=>"High card "+RN[d0],()=>"Pair of "+plural(d0),()=>"Two pair, "+plural(d0)+" and "+plural(d1),()=>"Three "+plural(d0),()=>"Straight, "+RN[d0]+" high",
    ()=>"Flush, "+RN[d0]+" high",()=>"Full house, "+plural(d0)+" over "+plural(d1),()=>"Four "+plural(d0),()=>d0===14?"Royal flush":"Straight flush, "+RN[d0]+" high"][cat]();
}
const newGame=()=>({v:1,n:0,phase:"waiting",opts:{mode:0,game:0,bb:10,cpus:2},order:[],stacks:{},rebuys:{},btn:null,hands:0,carry:0,log:[],p:[],board:[],deck:[],variant:null,street:null,turn:-1,cur:0,last:0,bb:10,sb:5,
  opened:false,sawFlop:false,result:null,chooser:null,drawn:{},paid:true,taken:0});
const pot=g=>r2(g.carry+g.p.reduce((s,p)=>s+p.total,0));
const say=(g,s)=>{ g.log=g.log.concat(s).slice(-8); };
const canOpen=p=>p.cards.length===5&&eval5(p.cards)>=JACKS;
const btnIdx=g=>g.p.findIndex(p=>p.id===g.btn);
function nextIn(g,i,ok){ const n=g.p.length; for(let k=1;k<=n;k++){ const j=(i+k)%n; if(ok(g.p[j])) return j; } return -1; }
function post(p,x,asBet){ const a=r2(Math.min(x,p.stack)); p.stack=r2(p.stack-a); p.total=r2(p.total+a); if(asBet) p.bet=r2(p.bet+a); if(p.stack<=0) p.allin=true; return a; }
/* deal a new hand. stackOf(id) says what each seated player brings; g.variant, g.btn, g.bb and g.mode are already set. */
function startHand(g,stackOf){
  const bb=g.bb, sb=r2(bb/2);
  g.p=g.order.map(s=>{ const st=r2(stackOf(s.id)); return {id:s.id,name:s.name,stack:st,start:st,bet:0,total:0,cards:[],folded:st<bb,out:st<bb,allin:false,acted:false,score:0}; });
  const able=p=>!p.out; if(g.p.filter(able).length<2) return false;
  g.sb=sb; g.deck=root.Cards.shoe(1); g.board=[]; g.result=null; g.sawFlop=false; g.opened=false; g.drawn={}; g.log=[]; g.hands++; g.phase="playing"; g.cur=0; g.last=bb; g.n++;
  const b=btnIdx(g), cards=g.variant==="holdem"?2:5;
  for(let k=1;k<=g.p.length;k++){ const p=g.p[(b+k)%g.p.length]; if(!p.out) for(let i=0;i<cards;i++) p.cards.push(g.deck.pop()); }
  if(g.variant==="holdem"){
    const heads=g.p.filter(able).length===2, sbI=heads?b:nextIn(g,b,able), bbI=nextIn(g,sbI,able);
    post(g.p[sbI],sb,true); post(g.p[bbI],bb,true); g.cur=bb; g.street="pre"; g.turn=bbI;
    say(g,g.p[sbI].name+" posts "+money(g.mode,sb)+", "+g.p[bbI].name+" posts "+money(g.mode,bb)+".");
  } else { g.p.forEach(p=>{ if(!p.out) post(p,sb,false); }); g.street="bet1"; g.turn=b; say(g,"Everyone antes "+money(g.mode,sb)+(g.carry?" and the "+money(g.mode,g.carry)+" carried over is in the pot.":".")); }
  g.p.forEach(p=>{ if(!p.out) p.score=g.variant==="holdem"?0:eval5(p.cards); });
  advance(g); return true;
}
/* what the player whose turn it is may do */
function legal(g,i){
  const p=g.p[i]; if(!p||g.phase!=="playing"||g.turn!==i||g.street==="draw") return null;
  const toCall=r2(Math.min(g.cur-p.bet,p.stack)), canCheck=g.cur-p.bet<=1e-9, max=r2(p.bet+p.stack);
  let raise=null; if(p.stack>toCall+1e-9) raise={min:Math.min(r2(g.cur+Math.max(g.last,g.bb)),max),max};
  if(g.variant==="jacks"&&g.street==="bet1"&&!g.opened&&!canOpen(p)) raise=null;
  return {fold:!canCheck,check:canCheck,call:!canCheck,toCall,raise,open:g.variant==="jacks"&&g.street==="bet1"&&!g.opened};
}
function act(g,id,kind,to){
  const i=g.p.findIndex(p=>p.id===id), L=legal(g,i); if(!L) return false; const p=g.p[i], m=g.mode;
  if(kind==="fold"){ if(!L.fold) return false; p.folded=true; say(g,p.name+" folds."); }
  else if(kind==="check"){ if(!L.check) return false; p.acted=true; say(g,p.name+" checks."); }
  else if(kind==="call"){ if(!L.call) return false; post(p,L.toCall,true); p.acted=true; say(g,p.name+" calls "+money(m,L.toCall)+(p.allin?" and is all in":"")+"."); }
  else if(kind==="raise"){ to=r2(+to); if(!L.raise||!(to>=L.raise.min-1e-9&&to<=L.raise.max+1e-9)) return false;
    const opening=g.cur<=1e-9; post(p,to-p.bet,true); const inc=r2(p.bet-g.cur); if(inc>=Math.max(g.last,g.bb)-1e-9) g.last=inc; g.cur=p.bet;
    g.p.forEach(q=>{ if(q!==p) q.acted=false; }); p.acted=true; if(g.street==="bet1") g.opened=true;
    say(g,p.name+(opening?" bets ":" raises to ")+money(m,p.bet)+(p.allin?" and is all in":"")+"."); }
  else return false;
  g.n++; advance(g); return true;
}
function advance(g){
  const live=g.p.filter(p=>!p.folded), act=live.filter(p=>!p.allin);
  if(live.length===1) return settle(g);
  const need=p=>!p.acted||p.bet<g.cur-1e-9;
  if(act.length===0||(act.length===1&&act[0].bet>=g.cur-1e-9)||act.every(p=>!need(p))) return endRound(g);
  const n=g.p.length; for(let k=1;k<=n;k++){ const j=(g.turn+k)%n, p=g.p[j]; if(!p.folded&&!p.allin&&need(p)){ g.turn=j; return; } }
}
function endRound(g){
  g.p.forEach(p=>{ p.bet=0; p.acted=false; }); g.cur=0; g.last=g.bb; const b=btnIdx(g), st=g.street;
  if(g.variant==="holdem"){ const nx={pre:"flop",flop:"turn",turn:"river"}[st]; if(!nx) return settle(g);
    g.street=nx; g.sawFlop=true; for(let i=0;i<(nx==="flop"?3:1);i++) g.board.push(g.deck.pop()); g.turn=b; return advance(g); }
  if(st==="bet1"){
    if(g.variant==="jacks"&&!g.opened){ g.carry=pot(g); g.result={nobody:true,carry:g.carry,rake:0,won:{},pots:[],shown:{}}; g.phase="over"; g.turn=-1; g.n++; say(g,"Nobody opened. The pot carries over."); return; }
    g.street="draw"; g.sawFlop=true; g.drawn={}; g.turn=-1; return; }
  if(st==="draw"){ g.street="bet2"; g.turn=b; return advance(g); }
  return settle(g);
}
/* swap the cards at these positions for new ones (up to three) */
function draw(g,id,idx){
  const p=g.p.find(q=>q.id===id); if(!p||g.phase!=="playing"||g.street!=="draw"||p.folded||g.drawn[id]!==undefined) return false;
  idx=[...new Set((Array.isArray(idx)?idx:[]).map(Number))]; if(idx.length>3||idx.some(i=>!(i>=0&&i<5))) return false;
  for(const i of idx) p.cards[i]=g.deck.pop(); p.score=eval5(p.cards); g.drawn[id]=idx.length;
  say(g,p.name+(idx.length?" draws "+idx.length+".":" stands pat.")); g.n++;
  if(g.p.every(q=>q.folded||g.drawn[q.id]!==undefined)) endRound(g); return true;
}
/* the showdown (or everyone else folding): side pots, the house rake, who wins what */
function settle(g){
  const live=g.p.filter(p=>!p.folded), total=pot(g), shown={}, won={};
  const rake=g.mode===0&&g.sawFlop?Math.min(Math.floor(total*5)/100,g.bb):0;
  const levels=[...new Set(g.p.filter(p=>p.total>0).map(p=>p.total))].sort((a,b)=>a-b); let prev=0; const pots=[];
  for(const L of levels){ const amt=r2(g.p.reduce((s,p)=>s+Math.max(0,Math.min(p.total,L)-prev),0)), elig=live.filter(p=>p.total>=L-1e-9);
    if(!elig.length&&pots.length) pots[pots.length-1].amt=r2(pots[pots.length-1].amt+amt); else pots.push({amt,elig}); prev=L; }
  if(!pots.length) pots.push({amt:0,elig:live});
  pots[0].amt=r2(pots[0].amt+g.carry-rake);
  const showdown=live.length>1;
  if(showdown) for(const p of live){ p.score=g.variant==="holdem"?best(p.cards.concat(g.board)):eval5(p.cards); shown[p.id]={cards:p.cards,desc:describe(p.score)}; }
  const b=btnIdx(g), seatOrder=p=>(g.p.indexOf(p)-b+g.p.length-1)%g.p.length;   /* left of the button first */
  const out=pots.map(pt=>{ const top=showdown?Math.max(...pt.elig.map(p=>p.score)):0, ws=pt.elig.filter(p=>!showdown||p.score===top).sort((a,c)=>seatOrder(a)-seatOrder(c));
    const cents=Math.round(pt.amt*100), each=Math.floor(cents/ws.length), rem=cents-each*ws.length;
    ws.forEach((p,k)=>{ const x=(each+(k<rem?1:0))/100; p.stack=r2(p.stack+x); won[p.id]=r2((won[p.id]||0)+x); });
    return {amt:pt.amt,winners:ws.map(p=>p.id)}; });
  g.carry=0; g.taken=r2(g.taken+rake); g.result={showdown,rake,pots:out,won,shown,nobody:false}; g.phase="over"; g.turn=-1; g.n++;
  for(const id of Object.keys(won)){ const p=g.p.find(q=>q.id===id); say(g,p.name+" wins "+money(g.mode,won[id])+(showdown?" with "+shown[id].desc:"")+"."); }
}
/* ---------------- the computer player ---------------- */
function plan(h){
  const sc=eval5(h), cat=Math.floor(sc/P5), rs=h.map(rank), cnt={}; rs.forEach(x=>{ cnt[x]=(cnt[x]||0)+1; });
  const idx=[...h.keys()]; if(cat>=4) return [];
  if(cat>=1) return idx.filter(i=>cnt[rs[i]]===1&&!(cat===1&&false));
  const suits={}; h.forEach(c=>{ suits[c.s]=(suits[c.s]||0)+1; });
  const fs=Object.keys(suits).find(s=>suits[s]===4); if(fs) return idx.filter(i=>h[i].s!==fs);
  for(const i of idx){ const rest=rs.filter((x,j)=>j!==i).sort((a,b)=>a-b); if(new Set(rest).size===4&&rest[3]-rest[0]===3) return [i]; }
  return idx.sort((a,b)=>rs[b]-rs[a]).slice(2);
}
/* chance to win against random hands (Monte Carlo) */
function equity(g,i,sims){
  const me=g.p[i], opps=g.p.filter((p,j)=>j!==i&&!p.folded).length, seen=me.cards.concat(g.board), key=c=>c.r+c.s;
  const have=new Set(seen.map(key)), rest=[]; for(const s of ["♠","♥","♦","♣"]) for(const r of ["A","2","3","4","5","6","7","8","9","10","J","Q","K"]) if(!have.has(r+s)) rest.push({r,s});
  let w=0;
  for(let k=0;k<sims;k++){
    const d=rest.slice(); for(let j=0;j<Math.min(d.length,25);j++){ const x=j+Math.floor(Math.random()*(d.length-j)); [d[j],d[x]]=[d[x],d[j]]; }
    let at=0, mine, theirs=[];
    if(g.variant==="holdem"){ const board=g.board.concat(d.slice(at,at+5-g.board.length)); at+=5-g.board.length; mine=best(me.cards.concat(board));
      for(let o=0;o<opps;o++){ theirs.push(best(d.slice(at,at+2).concat(board))); at+=2; } }
    else { const fix=h=>{ if(h===me.cards&&g.street==="bet2") return h; const hh=h.slice(); for(const x of plan(h)) hh[x]=d[at++]; return hh; };
      mine=eval5(fix(me.cards)); for(let o=0;o<opps;o++){ const h=d.slice(at,at+5); at+=5; theirs.push(eval5(fix(h))); } }
    const top=Math.max(...theirs); w+=mine>top?1:mine===top?1/(1+theirs.filter(x=>x===mine).length):0;
  }
  return w/sims;
}
function decide(g,i){
  const p=g.p[i], L=legal(g,i), eq=equity(g,i,36), pt=pot(g), r=Math.random(), need=L.toCall/(pt+L.toCall||1);
  const size=()=>{ const to=r2(Math.round(g.cur+Math.max(g.last,pt*(0.4+r*0.4)))); return Math.max(L.raise.min,Math.min(L.raise.max,to)); };
  if(L.check){ if(L.raise&&((eq>0.62&&r<0.8)||(eq>0.3&&r<0.06))) return act(g,p.id,"raise",size()); return act(g,p.id,"check"); }
  if(L.raise&&eq>0.8&&r<0.7) return act(g,p.id,"raise",size());
  if(eq>need+0.04||(r<0.04&&eq>need*0.6)) return act(g,p.id,"call");
  return act(g,p.id,"fold");
}
function think(g){
  if(g.phase!=="playing") return false;
  if(g.street==="draw"){ const p=g.p.find(q=>!q.folded&&isCpu(q.id)&&g.drawn[q.id]===undefined); return p?draw(g,p.id,plan(p.cards)):false; }
  const i=g.turn; if(i<0||!isCpu(g.p[i].id)) return false; return decide(g,i);
}
/* an absent player's move: check if free, otherwise fold; stand pat on the draw */
function safe(g,id){ if(g.street==="draw") return draw(g,id,[]); const i=g.p.findIndex(p=>p.id===id), L=legal(g,i); return !!L&&act(g,id,L.check?"check":"fold"); }
(root.Games=root.Games||{}).poker={id:"poker",name:"Poker",maxPlayers:6,VARIANTS,eval5,best,describe,newGame,startHand,legal,act,draw,settle,think,safe,plan,pot,canOpen,money,isCpu,r2,JACKS,equity};
})(typeof window!=="undefined"?window:globalThis);
