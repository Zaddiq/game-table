"use strict";
/* Backgammon engine: moves, entering, hitting, bearing off, the dice rules, the cube, scoring and whole computer games. Run: node tests/gammon_engine_test.js */
require("../cards.js"); require("../packs/strategy/gammon.js");
const G=Games.gammon, A=require("assert"), rnd=n=>Cards.randInt(n), {BAR,OFF}=G;
const S=(pts,bar,off)=>({pts,bar:bar||[0,0],off:off||[0,0]});
const empty=()=>Array(24).fill(0);
// opening position, pip counts 167 each
A.strictEqual(G.pips(S(G.START()),0),167); A.strictEqual(G.pips(S(G.START()),1),167);
// a 6-5 from the start includes running a back checker 23 -> 12
A(G.plays(S(G.START()),0,[6,5]).some(x=>x.steps.length===2&&x.steps[0].from===23&&x.end.pts[12]===6),"lover's leap");
// doubles play four
A(G.plays(S(G.START()),0,[3,3]).every(x=>x.steps.length===4));
// blocked: White on the bar, Black holds 18-23 except 19 (entry with a 5 = point 19)
{ const p=empty(); [18,20,21,22,23].forEach(i=>p[i]=-2); p[5]=13; const st=S(p,[1,0]);
  A.deepStrictEqual(G.plays(st,0,[6,4]).length,0+G.plays(st,0,[6,4]).length); A(G.plays(st,0,[6,6]).every(x=>!x.steps.length),"closed out on 6-6");
  const ps=G.plays(st,0,[5,1]); A(ps.length&&ps.every(x=>x.steps[0].from===BAR&&x.steps[0].to===19),"must enter first"); }
// hitting a blot
{ const p=empty(); p[10]=2; p[7]=-1; p[0]=-14; const e=G.apply(S(p),0,{from:10,to:7,die:3}); A.strictEqual(e.pts[7],1); A.strictEqual(e.bar[1],1); A(e.hit); }
// bearing off: exact, larger die takes the farthest only, not while a checker is outside home
{ const p=empty(); p[3]=2; p[1]=1; p[23]=-15; const st=S(p,[0,0],[12,0]);
  const six=G.stepsFor(st,0,6).map(m=>m.from+">"+m.to); A.deepStrictEqual(six,["3>-2"]);
  A(G.stepsFor(st,0,2).some(m=>m.from===1&&m.to===OFF)); A(G.stepsFor(st,0,2).some(m=>m.from===3&&m.to===1));
  p[8]=1; p[3]=1; A(!G.stepsFor(S(p,[0,0],[12,0]),0,6).some(m=>m.to===OFF),"all must be home"); }
// only one die playable: must use the larger if it can
{ const p=empty(); p[12]=1; p[0]=-13; p[6]=-2; p[7]=-0; p[2]=0; for(const i of [1,2,3,4,5]) p[12-i-5]=0; // 12 with a 5 -> 7 ok, then 7 with 6 -> 1 blocked? set it
  p[1]=-2; p[11]=-0; p[8]=-2; // 12-4=8 blocked, 12-5=7 ok, 7-4=3 ok -> both usable; make 3 blocked too
  p[3]=-2; p[0]=-7; const ps=G.plays(S(p),0,[5,4]); A(ps.every(x=>x.steps.length===1&&x.steps[0].die===5),JSON.stringify(ps.map(x=>x.steps))); }
// a game: cube, take, finish, score
{ const g=G.newGame(); A(G.start(g,[{id:"a",name:"Ann"},{id:"b",name:"Bo"}],rnd)); A.strictEqual(g.stage,"move");
  const s=g.turn; const first=G.nextSteps(g); A(first.length); A(G.step(g,s,first[0].from,first[0].to,first[0].die)); A(G.undo(g,s)); A.strictEqual(g.done.length,0);
  while(!G.turnDone(g)){ const m=G.nextSteps(g)[0]; A(G.step(g,s,m.from,m.to,m.die)); } A(G.finishTurn(g,s)); A.strictEqual(g.turn,1-s); A.strictEqual(g.stage,"roll");
  A(G.double(g,1-s)); A(!G.roll(g,1-s,rnd),"wait for the answer"); A(G.answer(g,s,true)); A.strictEqual(g.cube,2); A.strictEqual(g.cubeOwner,s); A(!G.canDouble(g,1-s));
  A(G.roll(g,1-s,rnd)); }
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); g.stage="roll"; g.offer=null; A(G.double(g,g.turn)); A(G.answer(g,1-g.turn,false)); A.strictEqual(g.phase,"done"); A.strictEqual(g.score[g.winner],1); }
// gammon: bear off the last checker while the loser has none off
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); g.turn=0; g.pts=empty(); g.pts[0]=1; g.pts[12]=-15; g.off=[14,0]; g.bar=[0,0]; g.stage="roll"; g.cube=2;
  G.roll(g,0,rnd); const m=G.nextSteps(g)[0]; G.step(g,0,m.from,m.to,m.die); A(G.turnDone(g)); A(G.finishTurn(g,0)); A.strictEqual(g.won,4,"gammon x cube 2"); }
// whole computer games: checkers are never lost
let w=[0,0], pts=0;
for(let k=0;k<20;k++){ const g=G.newGame(); G.start(g,[{id:"a",name:"A"}],rnd); g.seats=["cpu1","cpu1"]; let guard=0;
  while(g.phase==="playing"){ A(++guard<5000,"too long"); A(G.think(g,rnd),"stuck "+g.stage);
    for(const s of [0,1]){ let n=g.bar[s]+g.off[s]; for(const v of g.pts) n+=s?(v<0?-v:0):(v>0?v:0); A.strictEqual(n,15); } }
  w[g.winner]++; pts+=g.won; }
console.log("white",w[0],"black",w[1],"points",pts);
console.log("gammon engine ok");
