"use strict";
const assert=require("assert"); global.window=undefined; require("../packs/strategy/reversi.js"); const G=globalThis.Games.reversi;
const perft=(b,col,d,passed)=>{ if(!d) return 1; const mv=G.legal(b,col); if(!mv.length){ if(passed) return 0; return perft(b,3-col,d,true); } let n=0; for(const i of mv) n+=perft(G.apply(b,i,col),3-col,d-1,false); return n; };
const want=[4,12,56,244,1396,8200]; want.forEach((w,k)=>assert.strictEqual(perft(G.startBoard(),1,k+1,false),w,"perft "+(k+1)));
// game flow
let seed=7; const rnd=n=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed%n; };
const g=G.newGame(); g.opts={level:"2",side:"1"}; assert(G.start(g,[{id:"a",name:"Ann"}])); assert.deepStrictEqual(g.seats,["cpu1","a"]);
assert(!G.play(g,1,19),"not white's turn"); assert(G.think(g,rnd)); assert.strictEqual(g.moves,1);
assert(!G.play(g,1,0),"corner is not legal"); 
let guard=0; while(g.phase==="playing"&&guard++<200){ const s=g.turn; if(G.isCpu(g.seats[s])) assert(G.think(g,rnd)); else { const mv=G.legal(g.board,s+1); assert(mv.length); assert(G.play(g,s,mv[rnd(mv.length)])); } }
assert.strictEqual(g.phase,"done"); assert(g.result);
// strength
const play=(b,w,games)=>{ let wins=0; for(let k=0;k<games;k++){ const gg=G.newGame(); const blackLvl=k%2?w:b, whiteLvl=k%2?b:w; gg.opts.level="2"; G.start(gg,[{id:"a",name:"A"},{id:"b",name:"B"}]); let n=0;
  while(gg.phase==="playing"&&n++<200){ const lvl=gg.turn?whiteLvl:blackLvl; const i=G.choose(gg.board,gg.turn+1,lvl,rnd); G.play(gg,gg.turn,i); }
  const [bk,wh]=G.count(gg.board); const strongBlack=blackLvl===b; if((strongBlack&&bk>wh)||(!strongBlack&&wh>bk)) wins++; } return wins; };
const s=play(3,1,30), nn=play(2,1,30); console.log("strong beat easy",s,"of 30; normal beat easy",nn,"of 30");
assert(s>=24,"strong beats easy"); assert(nn>=19,"normal beats easy");
const sn=play(3,2,20); console.log("strong beat normal",sn,"of 20"); assert(sn>=12);
console.log("reversi ok");
