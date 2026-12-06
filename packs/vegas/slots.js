"use strict";
/* Three-reel, one-line slot machine. Each reel stops independently; nothing is rigged or "due". */
(function(root){
const SYM={seven:{w:1,face:"7",name:"Seven"},gem:{w:2,face:"💎",name:"Diamond"},bar:{w:3,face:"BAR",name:"Bar"},bell:{w:4,face:"🔔",name:"Bell"},
  lemon:{w:5,face:"🍋",name:"Lemon"},cherry:{w:3,face:"🍒",name:"Cherry"},blank:{w:6,face:"—",name:"Blank"}};
const KEYS=Object.keys(SYM), TOTAL=KEYS.reduce((a,k)=>a+SYM[k].w,0);
/* what comes back for each $1 bet, the bet included */
const PAYS={seven:300,gem:100,bar:50,bell:25,cherry:20,lemon:15}, CHERRIES={1:1,2:5};
const BETS=[1,5,25];
function reel(rnd){ let x=rnd(TOTAL); for(const k of KEYS){ x-=SYM[k].w; if(x<0) return k; } }
function pays(r){ if(r[0]===r[1]&&r[1]===r[2]&&PAYS[r[0]]) return PAYS[r[0]]; return CHERRIES[r.filter(k=>k==="cherry").length]||0; }
/* exact long-run return, from every possible stop */
function odds(){ let back=0, hit=0; for(const a of KEYS) for(const b of KEYS) for(const c of KEYS){ const p=SYM[a].w*SYM[b].w*SYM[c].w/TOTAL**3, m=pays([a,b,c]); back+=p*m; if(m) hit+=p; } return {back,hit}; }
const newGame=()=>({v:1,n:0,spins:0,mine:{},last:null});
function spin(g,id,bet,rnd){
  const r=[reel(rnd),reel(rnd),reel(rnd)], win=pays(r)*bet, m=g.mine[id]||(g.mine[id]={count:0,net:0});
  m.count++; m.net+=win-bet; m.reels=r; m.bet=bet; m.win=win; m.s=++g.spins; g.last=id; g.n++;
  return win-bet;
}
(root.Games=root.Games||{}).slots={id:"slots",name:"Slot machine",maxPlayers:8,SYM,KEYS,PAYS,CHERRIES,BETS,pays,odds,newGame,spin};
})(typeof window!=="undefined"?window:globalThis);
