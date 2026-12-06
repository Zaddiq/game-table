"use strict";
/* Moon, the three-player cousin of 42 (pagat.com's rules): 22 dominoes (every zero is out except the double blank), seven each and one left in the middle.
   One bid each (4, 5, 6, 7 or 21 tricks); the winner takes the middle domino, discards one, names trump and leads. Bidder scores the bid or loses it;
   the other two score a point for each trick they take. First to 21. Trump choices and following suit work as in 42 (see forty2.js). */
(function(root){
const F=root.Games.forty2, {HI,LO,SUIT,RANK,strength,legalOf,winnerOf,mix,isCpu}=F;
const TILES=[]; for(let d=0;d<28;d++) if(LO[d]>=1||d===0) TILES.push(d);
const BIDS=[4,5,6,7,21];
const cpu=i=>({id:"cpu"+i,name:"Computer "+(i+1)});
const newGame=()=>({v:1,n:0,phase:"waiting",opts:{target:21},seats:[null,null,null],names:["","",""],scores:[0,0,0],dealer:2,hands:[[],[],[]],widow:null,bids:[],high:null,turn:0,t:null,trick:[],last:null,tricks:[0,0,0],played:[],note:"",plan:null});
const need=b=>b===21?7:b;
function start(g,people,rnd){
  if(g.phase!=="waiting"&&g.phase!=="done") return false;
  const here=new Set(people.map(p=>p.id)); g.seats.forEach((id,i)=>{ if(id&&!here.has(id)){ g.seats[i]=null; g.names[i]=""; } });
  for(const p of people){ if(g.seats.includes(p.id)) continue; const i=g.seats.indexOf(null); if(i>=0){ g.seats[i]=p.id; g.names[i]=p.name; } }
  if(g.seats.every(id=>!id||isCpu(id))) return false;
  g.seats.forEach((id,i)=>{ if(!id||isCpu(id)){ g.seats[i]=cpu(i).id; g.names[i]=cpu(i).name; } });
  g.scores=[0,0,0]; g.dealer=rnd(3); return shake(g,rnd);
}
function shake(g,rnd){
  const all=mix(TILES.slice(),rnd);
  Object.assign(g,{phase:"bidding",hands:[0,1,2].map(i=>all.slice(i*7,i*7+7).sort((a,b)=>b-a)),widow:all[21],bids:[],high:null,turn:(g.dealer+1)%3,t:null,trick:[],last:null,tricks:[0,0,0],played:[],plan:null,n:g.n+1});
  return true;
}
const nextHand=(g,rnd)=>{ if(g.phase!=="over") return false; g.dealer=(g.dealer+1)%3; g.note=""; return shake(g,rnd); };
const bidsFor=g=>[0].concat(BIDS.filter(b=>!g.high||b>g.high.bid));
function bid(g,seat,b,rnd){
  if(g.phase!=="bidding"||g.turn!==seat||!bidsFor(g).includes(b)) return false;
  g.bids.push({seat,bid:b}); if(b) g.high={seat,bid:b}; g.n++;
  if(b!==21&&g.bids.length<3){ g.turn=(g.turn+1)%3; return true; }
  if(!g.high){ g.dealer=(g.dealer+1)%3; shake(g,rnd); g.note="Everyone passed, so the dominoes were shaken again."; return true; }
  const h=g.hands[g.high.seat]; h.push(g.widow); h.sort((a,c)=>c-a); g.widow=null; g.phase="discard"; g.turn=g.high.seat; return true;
}
function discard(g,seat,d){
  if(g.phase!=="discard"||g.turn!==seat||!g.hands[seat].includes(d)) return false;
  g.hands[seat].splice(g.hands[seat].indexOf(d),1); g.phase="calling"; g.n++; return true;
}
function call(g,seat,t){
  if(g.phase!=="calling"||g.turn!==seat||!Number.isInteger(t)||t<0||t>8) return false;
  Object.assign(g,{t,phase:"playing",turn:seat,n:g.n+1,note:""}); return true;
}
const legal=(g,seat)=>g.phase==="playing"&&g.turn===seat?legalOf(g.t,g.hands[seat],g.trick):[];
function play(g,seat,d){
  if(!legal(g,seat).includes(d)) return false;
  g.hands[seat].splice(g.hands[seat].indexOf(d),1); g.played.push(d); g.trick.push({seat,d}); g.n++;
  if(g.trick.length<3){ g.turn=(g.turn+1)%3; return true; }
  const w=winnerOf(g.t,g.trick).seat; g.tricks[w]++; g.last={plays:g.trick,winner:w}; g.trick=[]; g.turn=w;
  if(!g.hands[w].length) finish(g); return true;
}
function finish(g){
  const b=g.high.seat, made=g.tricks[b]>=need(g.high.bid), gain=[0,1,2].map(i=>i===b?(made?g.high.bid:-g.high.bid):g.tricks[i]);
  gain.forEach((x,i)=>{ g.scores[i]+=x; }); g.turn=null;
  const top=Math.max(...g.scores), lead=g.scores.filter(x=>x===top).length===1;
  g.note=g.names[b]+(made?" made the ":" was set on the ")+(g.high.bid===21?"moon":g.high.bid)+" ("+g.tricks[b]+" trick"+(g.tricks[b]===1?"":"s")+")."; g.gain=gain;
  g.phase=top>=g.opts.target&&lead?"done":"over";
}
/* ---- computer play ---- */
const value=(k,d)=>(SUIT[k.t][d]===7?40:0)+RANK[k.t][d];
const least=(l,f)=>l.reduce((a,d)=>f(d)<f(a)?d:a), most=(l,f)=>l.reduce((a,d)=>f(d)>f(a)?d:a);
function isMaster(k,d,rest){ const s=SUIT[k.t][d], r=RANK[k.t][d]; return !rest.some(x=>(SUIT[k.t][x]===s&&RANK[k.t][x]>r)||(s!==7&&SUIT[k.t][x]===7)); }
function choose(k){
  const t=k.t, rest=TILES.filter(d=>!k.played.has(d)&&!k.hand.includes(d)), me=k.seat===k.bidder;
  if(!k.trick.length){
    const sure=k.hand.filter(d=>isMaster(k,d,rest)), top=sure.filter(d=>SUIT[t][d]===7);
    if(top.length) return most(top,d=>RANK[t][d]);
    if(sure.length) return most(sure,d=>RANK[t][d]+(SUIT[t][d]===7?40:0));
    const trumps=k.hand.filter(d=>SUIT[t][d]===7);
    if(me&&trumps.length&&rest.some(d=>SUIT[t][d]===7)) return most(trumps,d=>RANK[t][d]);
    return least(k.hand,d=>value(k,d));
  }
  const legal=legalOf(t,k.hand,k.trick), lead=SUIT[t][k.trick[0].d], best=winnerOf(t,k.trick), top=strength(t,lead,best.d);
  const wins=legal.filter(d=>strength(t,lead,d)>top);
  if(wins.length&&(me||best.seat===k.bidder||k.trick.length===2)) return least(wins,d=>strength(t,lead,d));
  if(wins.length&&!me&&isMaster(k,wins[0],rest)) return least(wins,d=>strength(t,lead,d));
  return least(legal,d=>value(k,d));
}
function playOut(hands,t){   /* seat 0 is the bidder and leads; returns the bidder's tricks */
  const h=hands.map(x=>x.slice()), played=new Set(); let leader=0, got=0;
  for(let n=0;n<7;n++){ const trick=[];
    for(let i=0;i<3;i++){ const seat=(leader+i)%3, d=choose({t,bidder:0,seat,hand:h[seat],trick,played}); h[seat].splice(h[seat].indexOf(d),1); played.add(d); trick.push({seat,d}); }
    leader=winnerOf(t,trick).seat; if(leader===0) got++; }
  return got;
}
/* from a hand of seven (the unseen dominoes dealt at random to the others), the best trump and how often each bid would have been made */
function appraise(hand,rnd,sims,widow){
  const rest=TILES.filter(d=>!hand.includes(d)); let best={t:0,mean:-1,p:{}};
  const deals=Array.from({length:sims},()=>{ mix(rest,rnd); return [hand,rest.slice(0,7),rest.slice(7,14)]; });
  for(let t=0;t<9;t++){ const got=deals.map(h=>playOut(h,t)), mean=got.reduce((a,b)=>a+b,0)/sims;
    if(mean>best.mean){ const p={}; for(const b of BIDS) p[b]=got.filter(x=>x>=need(b)).length/sims; best={t,mean,p}; } }
  return best;
}
function think(g,rnd){
  const seat=g.turn; if(!["bidding","discard","calling","playing"].includes(g.phase)||!isCpu(g.seats[seat])) return false;
  const hand=g.hands[seat];
  if(g.phase==="playing") return play(g,seat,choose({t:g.t,bidder:g.high.seat,seat,hand,trick:g.trick,played:new Set(g.played)}));
  if(g.phase==="bidding"){ const a=appraise(hand,rnd,50), ok=bidsFor(g).filter(b=>b&&a.p[b]>=(b===21?0.85:0.6));
    return bid(g,seat,ok.length?Math.max(...ok):0,rnd); }
  if(g.phase==="discard"){ let best=null;   /* try each discard with the best trump for what is left */
    for(const d of hand){ const rest=hand.filter(x=>x!==d), a=appraise(rest,rnd,24); if(!best||a.mean>best.mean) best={d,t:a.t,mean:a.mean}; }
    g.plan=best.t; return discard(g,seat,best.d); }
  return call(g,seat,g.plan===null?appraise(hand,rnd,40).t:g.plan);
}
const takeOver=(g,seat)=>{ if(!g.seats[seat]||isCpu(g.seats[seat])) return false; g.seats[seat]=cpu(seat).id; g.names[seat]=cpu(seat).name; g.n++; return true; };
(root.Games=root.Games||{}).moon={id:"moon",name:"Moon (3-player 42)",maxPlayers:3,TILES,BIDS,need,newGame,start,nextHand,bidsFor,bid,discard,call,legal,play,think,takeOver,choose,playOut,appraise,isCpu};
})(typeof window!=="undefined"?window:globalThis);
