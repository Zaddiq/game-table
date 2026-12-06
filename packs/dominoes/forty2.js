"use strict";
/* Dominoes 42: rules with the house switches, and computer players that see only what a player at the table sees.
   The engine and bots carry on from the 42 Bid Advisor page. */
(function(root){
const HI=[], LO=[], PTS=[];
for(let h=0;h<=6;h++) for(let l=0;l<=h;l++){ HI.push(h); LO.push(l); PTS.push(h+l===5?5:h+l===10?10:0); }
const name=d=>HI[d]+"-"+LO[d];
/* trump keys: 0..6 that number, 7 doubles, 8 follow me (no trump; also what low boy is played with) */
const TRUMPS=["Blanks","Ones","Twos","Threes","Fours","Fives","Sixes","Doubles","Follow me"];
const SUIT=[], RANK=[];   /* suit 7 means trump; a plain domino belongs to its higher end and the double is highest there */
for(let t=0;t<9;t++){ SUIT[t]=[]; RANK[t]=[];
  for(let d=0;d<28;d++){ const h=HI[d], l=LO[d];
    if(t<7&&(h===t||l===t)){ SUIT[t][d]=7; RANK[t][d]=h===l?7:h===t?l:h; }
    else if(t===7&&h===l){ SUIT[t][d]=7; RANK[t][d]=h; }
    else { SUIT[t][d]=h; RANK[t][d]=l; } } }
const strength=(t,lead,d)=>SUIT[t][d]===7?100+RANK[t][d]:SUIT[t][d]===lead?RANK[t][d]:-1;
const legalOf=(t,hand,trick)=>{ if(!trick.length) return hand.slice(); const lead=SUIT[t][trick[0].d], f=hand.filter(d=>SUIT[t][d]===lead); return f.length?f:hand.slice(); };
function winnerOf(t,trick){ const lead=SUIT[t][trick[0].d]; return trick.reduce((a,p)=>strength(t,lead,p.d)>strength(t,lead,a.d)?p:a); }

/* ---- computer play. k = {t, low, bidder, seat, hand, trick, played:Set} ---- */
const value=(k,d)=>PTS[d]*8+(SUIT[k.t][d]===7?40:0)+RANK[k.t][d];
const least=(list,f)=>list.reduce((a,d)=>f(d)<f(a)?d:a);
const most=(list,f)=>list.reduce((a,d)=>f(d)>f(a)?d:a);
function unseen(k){ const out=[]; for(let d=0;d<28;d++) if(!k.played.has(d)&&!k.hand.includes(d)) out.push(d); return out; }
function isMaster(k,d,rest){ const s=SUIT[k.t][d], r=RANK[k.t][d]; return !rest.some(x=>(SUIT[k.t][x]===s&&RANK[k.t][x]>r)||(s!==7&&SUIT[k.t][x]===7)); }
function chooseRegular(k){
  const t=k.t, rest=unseen(k), mine=(k.seat&1)===(k.bidder&1);
  if(!k.trick.length){
    const sure=k.hand.filter(d=>isMaster(k,d,rest)), top=sure.filter(d=>SUIT[t][d]===7);
    if(top.length) return most(top,d=>RANK[t][d]);   /* the double of the trump goes first */
    if(sure.length) return most(sure,d=>PTS[d]);
    const trumps=k.hand.filter(d=>SUIT[t][d]===7);
    if(mine&&trumps.length&&rest.some(d=>SUIT[t][d]===7)) return most(trumps,d=>RANK[t][d]);
    return least(k.hand,d=>value(k,d));
  }
  const legal=legalOf(t,k.hand,k.trick), lead=SUIT[t][k.trick[0].d], best=winnerOf(t,k.trick), top=strength(t,lead,best.d);
  const last=k.trick.length===(k.low?2:3);
  if((best.seat&1)===(k.seat&1)){
    if(last||isMaster(k,best.d,rest)) return most(legal,d=>PTS[d]*100-(SUIT[t][d]===7?40:0)-RANK[t][d]);   /* feed count to partner */
    return least(legal,d=>value(k,d));
  }
  const wins=legal.filter(d=>strength(t,lead,d)>top);
  return wins.length?least(wins,d=>strength(t,lead,d)):least(legal,d=>value(k,d));
}
function chooseLow(k){
  const t=k.t, rest=unseen(k), me=k.seat===k.bidder;
  const danger=d=>{ const same=rest.filter(x=>SUIT[t][x]===SUIT[t][d]), up=same.filter(x=>RANK[t][x]>RANK[t][d]).length; return (up===0?100:0)+10*(same.length-up)-0.5*up; };
  if(!k.trick.length) return me?least(k.hand,danger):least(k.hand,d=>RANK[t][d]*10+HI[d]);
  const legal=legalOf(t,k.hand,k.trick), lead=SUIT[t][k.trick[0].d], best=winnerOf(t,k.trick), top=strength(t,lead,best.d), str=d=>strength(t,lead,d);
  if(me){
    if(SUIT[t][legal[0]]!==lead) return most(legal,danger);
    const under=legal.filter(d=>RANK[t][d]<top); return under.length?most(under,str):most(legal,str);
  }
  if(!k.trick.some(p=>p.seat===k.bidder)) return least(legal,str);
  if(best.seat===k.bidder){ const under=legal.filter(d=>str(d)<top); return under.length?most(under,str):least(legal,str); }
  return most(legal,str);
}
const choose=k=>k.low?chooseLow(k):chooseRegular(k);

/* ---- bidding by imagining deals ---- */
function mix(list,rnd){ for(let i=list.length-1;i>0;i--){ const j=rnd(i+1); [list[i],list[j]]=[list[j],list[i]]; } return list; }
function playOut(hands,t,low){   /* seat 0 bid and leads; returns bidding side's points, or 1/0 for low boy */
  const h=hands.map(x=>x.slice()), played=new Set(); let leader=0, pts=0;
  for(let n=0;n<7;n++){ const trick=[];
    for(let i=0;i<4;i++){ const seat=(leader+i)%4; if(low&&seat===2) continue;
      const d=choose({t,low,bidder:0,seat,hand:h[seat],trick,played}); h[seat].splice(h[seat].indexOf(d),1); played.add(d); trick.push({seat,d}); }
    const w=winnerOf(t,trick).seat; leader=w;
    if(low){ if(w===0) return 0; } else if(!(w&1)) pts+=1+trick.reduce((a,p)=>a+PTS[p.d],0);
  }
  return low?1:pts;
}
function appraise(hand,rnd,sims,allowLow){
  const rest=[]; for(let d=0;d<28;d++) if(!hand.includes(d)) rest.push(d);
  const deals=Array.from({length:sims},()=>{ mix(rest,rnd); return [hand,rest.slice(0,7),rest.slice(7,14),rest.slice(14,21)]; });
  let best={t:0,bid:0,odds:0,mean:-1};
  for(let t=0;t<9;t++){ const got=deals.map(h=>playOut(h,t,false)), mean=got.reduce((a,b)=>a+b,0)/sims;
    let bid=0, odds=0; for(let b=42;b>=30;b--){ const p=got.filter(x=>x>=b).length/sims; if(p>=0.6){ bid=b; odds=p; break; } }
    if(bid>best.bid||(bid===best.bid&&mean>best.mean)) best={t,bid,odds,mean}; }
  best.low=allowLow?deals.reduce((a,h)=>a+playOut(h,8,true),0)/sims:0;
  return best;
}


/* ---- the play advisor: from what a player at the table can see, deal the unseen dominoes out at random (respecting suits others have shown they lack),
   play every legal choice through to the end with the computer's own play, and report how often each choice makes the player's side win. ---- */
function rollout(S){
  const sits=seat=>S.low&&seat===(S.bidder+2)%4, per=S.low?3:4;
  const next=seat=>{ do{ seat=(seat+1)%4; }while(sits(seat)); return seat; };
  while(true){
    if(S.trick.length===per){ const w=winnerOf(S.t,S.trick).seat; if(!S.low) S.points[w&1]+=1+S.trick.reduce((a,p)=>a+PTS[p.d],0); S.trick=[]; S.turn=w; if(S.low&&w===S.bidder) return {made:false,pts:0}; }
    if(!S.trick.length&&S.hands.every(h=>!h.length)) break;
    const seat=S.turn, d=choose({t:S.t,low:S.low,bidder:S.bidder,seat,hand:S.hands[seat],trick:S.trick,played:S.played});
    S.hands[seat].splice(S.hands[seat].indexOf(d),1); S.played.add(d); S.trick.push({seat,d}); if(S.trick.length<per) S.turn=next(seat);
  }
  const us=S.bidder&1; return S.low?{made:true,pts:0}:{made:S.points[us]>=Math.min(S.bid,42),pts:S.points[us]};
}
/* v: the public view (phase,t,low,high,trick,played,voids,count,points,turnSeat), mine: {hand,legal}, seat: whose turn it is for */
function advisePlay(v,mine,seat,rnd,sims){
  const hand=mine.hand, legal=mine.legal, played=new Set(v.played), trickTiles=new Set(v.trick.map(p=>p.d));
  const unseen=[]; for(let d=0;d<28;d++) if(!played.has(d)&&!hand.includes(d)) unseen.push(d);
  const need=[0,1,2,3].map(i=>i===seat||(v.low&&i===(v.high.seat+2)%4)?0:v.count[i]);
  const deals=[];
  for(let k=0;k<sims;k++){
    let hands=null;
    for(let tries=0;tries<40&&!hands;tries++){ mix(unseen,rnd); let at=0; const h=[0,1,2,3].map(i=>{ const x=unseen.slice(at,at+need[i]); at+=need[i]; return x; });
      if([0,1,2,3].every(i=>!h[i].some(d=>(v.voids[i]||[]).includes(SUIT[v.t][d])))) hands=h; else if(tries===39) hands=h; }
    hands[seat]=hand.slice(); deals.push(hands);
  }
  const us=v.high.seat&1, mySide=seat&1, res=[];
  for(const c of legal){ let wins=0, pts=0;
    for(const dl of deals){ const hands=dl.map(x=>x.slice()); hands[seat].splice(hands[seat].indexOf(c),1);
      const S={t:v.t,low:v.low,bidder:v.high.seat,bid:v.high.bid,hands,trick:v.trick.concat({seat,d:c}),turn:0,played:new Set([...played,c]),points:v.points.slice()};
      const per=v.low?3:4; if(S.trick.length<per){ let s2=seat; do{ s2=(s2+1)%4; }while(v.low&&s2===(v.high.seat+2)%4); S.turn=s2; } else S.turn=seat;
      const r=rollout(S), good=v.low?(mySide===us?r.made:!r.made):(mySide===us?r.made:!r.made); if(good) wins++; pts+=r.pts; }
    res.push({d:c,p:wins/sims,pts:pts/sims}); }
  res.sort((a,b)=>b.p-a.p||(mySide===us?b.pts-a.pts:a.pts-b.pts)); return res;
}

/* ---- the game ---- */
const newGame=()=>({v:1,n:0,phase:"waiting",opts:{stick:false,lowboy:true,marks:7},seats:[null,null,null,null],names:["","","",""],marks:[0,0],dealer:3,hands:[[],[],[],[]],bids:[],high:null,turn:0,t:null,low:false,trick:[],last:null,played:[],points:[0,0],voids:[[],[],[],[]],note:""});
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const cpu=i=>({id:"cpu"+i,name:"Computer "+(i+1)});
function sit(g,seat,who){
  if(![0,1,2,3].includes(seat)) return false;
  const open=g.phase==="waiting"||g.phase==="done", held=g.seats[seat], mine=g.seats.indexOf(who.id);
  if(open?held&&!isCpu(held)&&held!==who.id:!isCpu(held)||mine>=0) return false;
  if(open&&mine>=0){ g.seats[mine]=null; g.names[mine]=""; }
  g.seats[seat]=who.id; g.names[seat]=who.name; g.n++; return true;
}
function takeOver(g,seat){ const c=cpu(seat); if(!g.seats[seat]||isCpu(g.seats[seat])) return false; g.seats[seat]=c.id; g.names[seat]=c.name; g.n++; return true; }
/* people: who is at the table now; anyone not seated gets a free chair, computers take the rest */
function start(g,people,rnd){
  if(g.phase!=="waiting"&&g.phase!=="done") return false;
  const here=new Set(people.map(p=>p.id));
  g.seats.forEach((id,i)=>{ if(id&&!here.has(id)){ g.seats[i]=null; } });
  for(const p of people) if(!g.seats.includes(p.id)){ const i=g.seats.indexOf(null); if(i>=0){ g.seats[i]=p.id; g.names[i]=p.name; } }
  if(g.seats.every(id=>!id||isCpu(id))) return false;
  g.seats.forEach((id,i)=>{ if(!id){ g.seats[i]=cpu(i).id; g.names[i]=cpu(i).name; } });
  g.marks=[0,0]; g.dealer=rnd(4); return shake(g,rnd);
}
function shake(g,rnd){
  const all=mix(Array.from({length:28},(_,d)=>d),rnd);
  Object.assign(g,{phase:"bidding",hands:[0,1,2,3].map(i=>all.slice(i*7,i*7+7).sort((a,b)=>b-a)),bids:[],high:null,turn:(g.dealer+1)%4,t:null,low:false,trick:[],last:null,played:[],points:[0,0],voids:[[],[],[],[]],note:"",n:g.n+1});
  return true;
}
function nextHand(g,rnd){ if(g.phase!=="over") return false; g.dealer=(g.dealer+1)%4; return shake(g,rnd); }
/* the bids the player on turn may make; 0 is pass */
function bidsFor(g){
  const min=g.high?g.high.bid+1:30, out=[];
  if(!(g.opts.stick&&!g.high&&g.turn===g.dealer)) out.push(0);
  for(let b=min;b<=42;b++) out.push(b);
  if(!g.high||g.high.bid<84) out.push(84);
  return out;
}
function bid(g,seat,b,rnd){
  if(g.phase!=="bidding"||g.turn!==seat||!bidsFor(g).includes(b)) return false;
  g.bids.push({seat,bid:b}); if(b) g.high={seat,bid:b}; g.n++;
  if(g.bids.length<4){ g.turn=(g.turn+1)%4; return true; }
  if(!g.high){ g.dealer=(g.dealer+1)%4; shake(g,rnd); g.note="Everyone passed, so the dominoes were shaken again."; return true; }
  g.phase="calling"; g.turn=g.high.seat; return true;
}
const mayLow=g=>g.opts.lowboy&&!!g.high&&g.high.bid<84;
function call(g,seat,t,low){
  if(g.phase!=="calling"||g.turn!==seat) return false;
  if(low){ if(!mayLow(g)) return false; t=8; } else if(!Number.isInteger(t)||t<0||t>8) return false;
  Object.assign(g,{t,low:!!low,phase:"playing",turn:seat,n:g.n+1,note:""}); return true;
}
const sitsOut=(g,seat)=>g.low&&seat===(g.high.seat+2)%4;
const legal=(g,seat)=>g.phase==="playing"&&g.turn===seat?legalOf(g.t,g.hands[seat],g.trick):[];
function play(g,seat,d){
  if(!legal(g,seat).includes(d)) return false;
  if(g.trick.length){ const lead=SUIT[g.t][g.trick[0].d]; if(SUIT[g.t][d]!==lead&&!g.voids[seat].includes(lead)) g.voids[seat].push(lead); }
  g.hands[seat].splice(g.hands[seat].indexOf(d),1); g.played.push(d); g.trick.push({seat,d}); g.n++;
  if(g.trick.length<(g.low?3:4)){ do{ g.turn=(g.turn+1)%4; }while(sitsOut(g,g.turn)); return true; }
  const w=winnerOf(g.t,g.trick).seat, worth=1+g.trick.reduce((a,p)=>a+PTS[p.d],0);
  g.points[w&1]+=worth; g.last={plays:g.trick,winner:w,worth}; g.trick=[]; g.turn=w;
  const us=g.high.seat&1, need=Math.min(g.high.bid,42);
  if(g.low){ if(w===g.high.seat) finish(g,false); else if(!g.hands[g.high.seat].length) finish(g,true); }
  else if(g.points[us]>=need) finish(g,true);
  else if(42-g.points[1-us]<need) finish(g,false);
  return true;
}
function finish(g,made){
  const us=g.high.seat&1, side=made?us:1-us, marks=g.low?1:g.high.bid===84?2:1;
  g.marks[side]+=marks; g.turn=null;
  g.note=g.names[g.high.seat]+(g.low?(made?" made low boy":" was caught in low boy"):(made?" made the ":" was set on the ")+g.high.bid)+". "+marks+(marks>1?" marks":" mark")+" to "+sideName(g,side)+".";
  g.phase=g.marks[side]>=g.opts.marks?"done":"over";
}
const sideName=(g,s)=>g.names[s]+" and "+g.names[s+2];
/* one move by whichever computer is on turn */
function think(g,rnd){
  const seat=g.turn;
  if(!["bidding","calling","playing"].includes(g.phase)||!isCpu(g.seats[seat])) return false;
  if(g.phase==="playing") return play(g,seat,choose({t:g.t,low:g.low,bidder:g.high.seat,seat,hand:g.hands[seat],trick:g.trick,played:new Set(g.played)}));
  const a=appraise(g.hands[seat],rnd,120,g.opts.lowboy), lowGood=a.low>=0.75&&a.bid<32;
  if(g.phase==="calling") return call(g,seat,a.t,mayLow(g)&&(lowGood||(a.low>a.odds&&a.low>=0.7)));
  const allowed=bidsFor(g), partnerHas=g.high&&(g.high.seat&1)===(seat&1);
  let want=a.bid===42?42:a.bid; if(!want&&lowGood) want=30;
  const min=g.high?g.high.bid+1:30;
  let b=0; if(want>=min&&(!partnerHas||want>=g.high.bid+6)) b=a.bid>=36?Math.min(a.bid,Math.max(min,a.bid-2)):min;
  if(!allowed.includes(b)) b=allowed[0];
  return bid(g,seat,b,rnd);
}
(root.Games=root.Games||{}).forty2={id:"forty2",name:"Dominoes 42",maxPlayers:4,HI,LO,PTS,TRUMPS,tile:name,newGame,isCpu,sit,takeOver,start,nextHand,bidsFor,bid,mayLow,call,legal,play,think,sitsOut,sideName,legalOf,winnerOf,appraise,SUIT,RANK,strength,mix,advisePlay};
})(typeof window!=="undefined"?window:globalThis);
