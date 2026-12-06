"use strict";
/* Punto banco baccarat: eight decks, the usual third-card rules, banker pays 19 to 20 (5% commission), tie pays 8 to 1. */
(function(root){
const val=c=>c.r==="A"?1:["10","J","Q","K"].includes(c.r)?0:+c.r;
const total=h=>h.reduce((s,c)=>s+val(c),0)%10;
function bankerDraws(b,p3){ if(p3===null) return b<=5; if(b<=2) return true; if(b===7) return false;
  return b===3?p3!==8:b===4?p3>=2&&p3<=7:b===5?p3>=4&&p3<=7:p3===6||p3===7; }
const newGame=()=>({v:1,n:0,phase:"waiting",shoe:[],player:[],banker:[],winner:null,nets:{},hands:0,tally:{P:0,B:0,T:0},trail:[]});
/* one round from a shoe; returns the hands and who won ("P", "B" or "T") */
function round(shoe){
  const p=[shoe.pop(),shoe.pop()], b=[shoe.pop(),shoe.pop()];
  let pt=total(p), bt=total(b);
  if(pt<8&&bt<8){ let p3=null; if(pt<=5){ p.push(shoe.pop()); p3=val(p[2]); } if(bankerDraws(bt,p3)) b.push(shoe.pop()); }
  pt=total(p); bt=total(b); return {player:p,banker:b,winner:pt>bt?"P":bt>pt?"B":"T"};
}
const NET={P:(w,x)=>w==="P"?x:w==="T"?0:-x,B:(w,x)=>w==="B"?Math.round(x*95)/100:w==="T"?0:-x,T:(w,x)=>w==="T"?x*8:-x};
const net=(side,w,x)=>NET[side](w,x);
function deal(g,rnd){
  if(g.shoe.length<24){ g.shoe=root.Cards.shoe(8); }
  Object.assign(g,round(g.shoe)); g.phase="over"; g.hands++; g.tally[g.winner]++; g.trail=g.trail.concat(g.winner).slice(-24); g.n++;
}
(root.Games=root.Games||{}).baccarat={id:"baccarat",name:"Baccarat",maxPlayers:8,val,total,bankerDraws,round,net,newGame,deal,SIDES:{P:"Player",B:"Banker",T:"Tie"}};
})(typeof window!=="undefined"?window:globalThis);
