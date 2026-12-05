"use strict";
/* Craps rules: pass, don't pass, come, don't come, odds (3-4-5x), place bets and the field.
   Chips leave the bank when a bet goes down and come back, with winnings, when it pays. Winnings round down to whole dollars. */
(function(root){
const B=root.Bank, NUMS=[4,5,6,8,9,10], MAXPLAYERS=8;
const TRUE={4:2,5:1.5,6:1.2,8:1.2,9:1.5,10:2}, PLACE={4:9/5,5:7/5,6:7/6,8:7/6,9:7/5,10:9/5}, MULT={4:3,5:4,6:5,8:5,9:4,10:3};
const newGame=()=>({v:1,point:null,bets:[],shooter:null,dice:null,n:0,next:1,log:[]});
const dark=b=>b.type==="dont"||b.type==="dontcome";
/* the number a line or come bet is working against, or null if it has none yet */
const numOf=(g,b)=>b.type==="pass"||b.type==="dont"?g.point:b.num;
const maxOdds=(g,b)=>{ const n=numOf(g,b); return !n||b.type==="place"||b.type==="field"?0:b.amt*(dark(b)?6:MULT[n]); };
const unit=(type,num)=>type==="place"&&(num===6||num===8)?6:1;
/* what one tap would add: at least the table minimum for a new bet, and 6s and 8s go up in sixes */
function sizing(g,min,chips,p,type,num,sel){
  const b=g.bets.find(x=>x.p===p&&x.type===type&&(type!=="place"||x.num===num)&&((type!=="come"&&type!=="dontcome")||x.num===null));
  const u=unit(type,num); let x=Math.ceil(Math.max(sel,b?0:min)/u)*u;
  x=Math.min(x,B.MAX-(b?b.amt:0),chips); x=Math.floor(x/u)*u;
  return {bet:b,amt:x>0&&(b||x>=min)?x:0};
}
function canOpen(g,type,num){ if(type==="pass"||type==="dont") return g.point===null; if(type==="come"||type==="dontcome") return g.point!==null; if(type==="place") return NUMS.includes(num); return type==="field"; }
function place(g,bank,p,type,num,sel){
  num=type==="place"?num:null;
  if(!canOpen(g,type,num)||!(sel>0)) return false;
  const s=sizing(g,bank.min,B.get(bank,p),p,type,num,sel); if(!s.amt) return false;
  B.add(bank,p,-s.amt); if(s.bet) s.bet.amt+=s.amt; else g.bets.push({id:g.next++,p,type,num,amt:s.amt,odds:0});
  return true;
}
function odds(g,bank,p,id,sel){
  const b=g.bets.find(x=>x.id===id&&x.p===p); if(!b||!(sel>0)) return false;
  const x=Math.floor(Math.min(sel,maxOdds(g,b)-b.odds,B.get(bank,p))); if(x<=0) return false;
  B.add(bank,p,-x); b.odds+=x; return true;
}
const canRemove=(g,b)=>b.type==="place"||b.type==="field"||dark(b)||numOf(g,b)===null;
/* take a bet down; a pass or come bet with a number stays, but its odds can come back */
function remove(g,bank,p,id){
  const b=g.bets.find(x=>x.id===id&&x.p===p); if(!b) return false;
  if(canRemove(g,b)){ B.add(bank,p,b.amt+b.odds); g.bets.splice(g.bets.indexOf(b),1); return true; }
  if(!b.odds) return false; B.add(bank,p,b.odds); b.odds=0; return true;
}
function roll(g,bank,d1,d2){
  const s=d1+d2, out=g.point===null, keep=[], net={};
  const tally=(p,x)=>{ net[p]=(net[p]||0)+x; };
  for(const b of g.bets){
    const n=numOf(g,b); let r=null;   /* "win", "lose" or null for no decision */
    if(b.type==="field"){ const m=s===2?2:s===12?3:[3,4,9,10,11].includes(s)?1:0; if(m){ B.add(bank,b.p,b.amt*(m+1)); tally(b.p,b.amt*m); } else tally(b.p,-b.amt); continue; }
    if(b.type==="place"){ if(!out&&s===b.num){ const w=Math.floor(b.amt*PLACE[s]+1e-9); B.add(bank,b.p,w); tally(b.p,w); } if(!out&&s===7) tally(b.p,-b.amt); else keep.push(b); continue; }
    if(n===null){   /* first roll for a line or come bet */
      if(dark(b)) r=s===2||s===3?"win":s===7||s===11?"lose":null; else r=s===7||s===11?"win":s===2||s===3||s===12?"lose":null;
      if(!r&&(b.type==="come"||b.type==="dontcome")&&NUMS.includes(s)) b.num=s;
    } else if(dark(b)) r=s===7?"win":s===n?"lose":null;
    else r=s===n?"win":s===7?"lose":null;
    if(!r){ keep.push(b); continue; }
    const off=b.type==="come"&&out&&b.odds>0;   /* come odds do not work on the come-out roll: they are handed back */
    if(off) B.add(bank,b.p,b.odds);
    const o=off?0:b.odds;
    if(r==="win"){ const w=b.amt+(o?Math.floor(o*(dark(b)?1/TRUE[n]:TRUE[n])+1e-9):0); B.add(bank,b.p,b.amt+o+w); tally(b.p,w); }
    else tally(b.p,-(b.amt+o));
  }
  g.bets=keep;
  let call=String(s), sevenOut=false;
  if(out){ if(NUMS.includes(s)){ g.point=s; call+=": the point is "+s; } else call+=s===7||s===11?": winner on the come-out":": craps"; }
  else if(s===g.point){ g.point=null; call+=": point made"; }
  else if(s===7){ g.point=null; sevenOut=true; call+=": seven out"; }
  g.dice=[d1,d2]; g.n++; g.net=net; g.call=call; g.log=[s,...g.log].slice(0,12);
  return {sevenOut};
}
(root.Games=root.Games||{}).craps={id:"craps",name:"Craps",maxPlayers:MAXPLAYERS,NUMS,newGame,place,odds,remove,roll,numOf,maxOdds,canRemove,canOpen,sizing};
})(typeof window!=="undefined"?window:globalThis);
