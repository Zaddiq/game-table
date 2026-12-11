"use strict";
/* Fiefdom engine: terrain, deployment, every piece's moves, archery, the castle, turns and whole computer games. Run: node tests/fief_engine_test.js */
require("../cards.js"); require("../packs/strategy/fief.js");
const G=Games.fief, A=require("assert"), rnd=n=>Cards.randInt(n), N=24, at=(r,c)=>r*N+c;
const g=G.newGame(); A(G.start(g,[{id:"a",name:"Ann"},{id:"b",name:"Bo"}],rnd)); A.strictEqual(g.phase,"setup");
for(const s of [0,1]){ const men=g.board.filter(p=>p&&p.s===s); A.strictEqual(men.length,13);
  A(g.board.every((p,i)=>!p||p.s!==s||(s?i<288:i>=288)),"men in own half"); A(g.board.every((p,i)=>!p||G.canStand(g,p.k,i)),"terrain allowed");
  const c=g.castle[s]; A(c&&(s?c.c<288:c.c>=288)); }
A(G.boardFor(g,0).every((p,i)=>!p||p.s===0),"setup hides the other half");
// an empty test board: open terrain, castles far away
function blank(){ const x=G.newGame(); G.start(x,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); x.terrain.fill(0); x.board.fill(null);
  x.castle=[{c:at(23,0),gr:at(22,0)},{c:at(0,23),gr:at(1,23)}]; x.phase="playing"; x.ready=[true,true]; x.turn=0; x.used=[]; return x; }
const P=(s,k)=>({s,k,id:Math.random()});
const tos=(x,i)=>G.movesFrom(x,i).map(m=>m.to).sort((a,b)=>a-b);
{ const x=blank(); x.board[at(12,12)]=P(0,"K"); A.strictEqual(tos(x,at(12,12)).length,16,"king: 1 or 2 any way");
  x.board[at(12,12)]=P(0,"I"); A.strictEqual(tos(x,at(12,12)).length,12+11+12+11+4,"pikeman: long straight, 1 diagonal");
  x.board[at(12,12)]=P(0,"S"); A.strictEqual(tos(x,at(12,12)).length,4+ (11+11+11+12),"sergeant: long diagonal, 1 straight");
  x.board[at(12,12)]=P(0,"Q"); A.strictEqual(tos(x,at(12,12)).length,8,"squire jumps");
  x.board[at(12,12)]=P(0,"A"); A.strictEqual(tos(x,at(12,12)).length,24,"archer moves up to 3");
  x.board[at(12,12)]=P(0,"N"); x.terrain[at(12,14)]=1; A(!tos(x,at(12,12)).includes(at(12,14))&&!tos(x,at(12,12)).includes(at(12,15)),"mounted stopped by rough");
  x.board[at(12,12)]=P(0,"I"); A(tos(x,at(12,12)).includes(at(12,15)),"footmen cross rough");
  x.terrain[at(13,12)]=2; A(!tos(x,at(12,12)).includes(at(13,12)),"no mountains");
  x.board[at(11,12)]=P(1,"I"); x.board[at(10,12)]=P(1,"K"); A(tos(x,at(12,12)).includes(at(11,12))&&!tos(x,at(12,12)).includes(at(10,12)),"capture the first, no passing over");
  x.board[at(12,12)]=P(0,"Q"); x.board[at(11,12)]=P(1,"I"); x.board[at(11,13)]=P(0,"I"); A(tos(x,at(12,12)).includes(at(10,13)),"squire passes over men"); }
// archery: first man in line within 3, not over mountains
{ const x=blank(); x.board[at(12,12)]=P(0,"A"); x.board[at(9,12)]=P(1,"N"); x.board[at(12,15)]=P(1,"I"); x.board[at(12,9)]=P(1,"I"); x.terrain[at(12,10)]=2; x.board[at(15,15)]=P(0,"I");
  const sh=G.shotsFrom(x,at(12,12)).map(s=>s.shoot).sort((a,b)=>a-b); A.deepStrictEqual(sh,[at(9,12),at(12,15)]);
  A(G.act(x,0,{from:at(12,12),shoot:at(9,12)})); A(!x.board[at(9,12)]&&x.board[at(12,12)],"archer stays put"); A(!G.act(x,0,{from:at(12,12),shoot:at(12,15)}),"each man once a turn"); }
// the castle: stop on the green, enter next turn and win
{ const x=blank(); x.turnNo=1; x.board[at(5,23)]=P(0,"I"); x.board[at(1,20)]=P(1,"K"); x.board[at(2,0)]=P(1,"P"); x.board[at(2,1)]=P(1,"D"); x.board[at(20,20)]=P(0,"K"); x.board[at(20,20)]=P(0,"K");
  A(!G.movesFrom(x,at(5,23)).some(m=>m.to===at(0,23)),"no walking straight in");
  A(G.act(x,0,{from:at(5,23),to:at(1,23)})); A(G.endTurn(x,0)); A(G.act(x,1,{from:at(2,0),to:at(3,0)})); const e=G.endTurn(x,1); A(e,x.phase+" "+x.note);
  A(G.act(x,0,{from:at(1,23),to:at(0,23)})); A.strictEqual(x.phase,"done"); A.strictEqual(x.winner,0); }
// capture all three royals
{ const x=blank(); x.board[at(12,12)]=P(0,"N"); x.board[at(5,12)]=P(1,"K"); x.board[at(2,2)]=P(0,"N"); x.board[at(3,3)]=P(1,"P"); x.board[at(20,20)]=P(0,"N"); x.board[at(19,19)]=P(1,"D");
  A(G.act(x,0,{from:at(12,12),to:at(5,12)})); A(G.act(x,0,{from:at(2,2),to:at(3,3)})); A.strictEqual(x.phase,"playing"); A(G.act(x,0,{from:at(20,20),to:at(19,19)})); A.strictEqual(x.winner,0); }
// must move at least one man
{ const x=blank(); x.board[at(12,12)]=P(0,"K"); x.board[at(5,5)]=P(1,"K"); A(!G.endTurn(x,0)); }
// setup tools
{ const x=G.newGame(); G.start(x,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); const from=x.board.findIndex(p=>p&&p.s===0&&p.k==="I");
  const to=x.board.findIndex((p,i)=>i>=288&&!p&&x.terrain[i]===0&&i!==x.castle[0].c&&i!==x.castle[0].gr); A(G.place(x,0,from,to)); A.strictEqual(x.board[to].k,"I");
  A(!G.place(x,0,to,10),"own half only"); }
// whole computer games end
let w=[0,0,0], turns=0;
for(let k=0;k<12;k++){ const x=G.newGame(); G.start(x,[{id:"a",name:"A"}],rnd); x.seats=["cpu1","cpu1"]; x.ready=[true,false]; G.think(x,rnd); A.strictEqual(x.phase,"playing");
  let guard=0; while(x.phase==="playing"){ A(++guard<20000,"too long"); A(G.think(x,rnd),"stuck"); }
  w[x.winner===null?2:x.winner]++; turns+=x.turnNo; }
console.log("gold",w[0],"silver",w[1],"draws",w[2],"average turns",Math.round(turns/12));
console.log("fief engine ok");
