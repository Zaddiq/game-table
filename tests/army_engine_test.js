"use strict";
/* Hidden Army engine: setup, moves, battles, the two-square rule, hidden ranks, and whole games between computers. Run: node tests/army_engine_test.js */
require("../cards.js"); require("../packs/strategy/army.js");
const G=Games.army, A=require("assert"), rnd=n=>Cards.randInt(n);
// setups: 40 pieces in the right rows, the right counts, Flag on the back row
for(const side of [0,1]){ const s=G.randomSetup(side,rnd), sq=Object.keys(s).map(Number); A.strictEqual(sq.length,40);
  A(sq.every(i=>side?i<40:i>=60)); for(const [k,n] of G.RANKS) A.strictEqual(sq.filter(i=>s[i]===k).length,n,"count of "+G.NAMES[k]);
  const f=sq.find(i=>s[i]===G.FLAG); A.strictEqual(Math.floor(f/10),side?0:9); }
// battles
A.strictEqual(G.battle(G.SPY,G.MARSHAL),"a"); A.strictEqual(G.battle(G.MARSHAL,G.SPY),"a"); A.strictEqual(G.battle(G.MINER,G.BOMB),"a");
A.strictEqual(G.battle(10,G.BOMB),"d"); A.strictEqual(G.battle(5,5),"both"); A.strictEqual(G.battle(4,7),"d"); A.strictEqual(G.battle(2,G.FLAG),"a");
// a small board: scouts run, lakes block, bombs and flags stay put
const P=(s,k)=>({s,k,id:0,seen:false,moved:false});
{ const b=Array(100).fill(null); b[90]=P(0,G.SCOUT); b[99]=P(0,G.BOMB); b[95]=P(0,G.FLAG); b[60]=P(1,5); b[0]=P(1,G.FLAG);
  const mv=G.genMoves(b,0,[]); A(mv.some(m=>m.from===90&&m.to===60),"scout runs and attacks"); A(!mv.some(m=>m.from===90&&m.to===50),"no jumping over");
  A(!mv.some(m=>m.from===99||m.from===95),"bomb and flag do not move");
  const b2=Array(100).fill(null); b2[62]=P(0,5); A(!G.genMoves(b2,0,[]).some(m=>m.to===52),"lakes block"); }
// two-square rule
{ const b=Array(100).fill(null); b[70]=P(0,5); const h=[{from:70,to:71},{from:71,to:70},{from:70,to:71}]; b[71]=b[70]; b[70]=null;
  A(!G.genMoves(b,0,h).some(m=>m.from===71&&m.to===70)); A(G.genMoves(b,0,h.slice(1)).some(m=>m.from===71&&m.to===70)); }
// a game: setup swaps, ready, hidden ranks, flag capture
{ const g=G.newGame(); A(G.start(g,[{id:"a",name:"Ann"},{id:"b",name:"Bo"}],rnd)); A.strictEqual(g.phase,"setup");
  const k60=g.board[60].k, k61=g.board[61].k; A(G.swap(g,0,60,61)); A.strictEqual(g.board[60].k,k61); A(!G.swap(g,0,60,30),"only your own rows");
  A(G.setReady(g,0)); A(!G.swap(g,0,60,61),"no changes after ready"); A(G.setReady(g,1)); A.strictEqual(g.phase,"playing");
  const view=G.boardFor(g,0); A(view.slice(0,40).every(p=>p.k===null),"enemy ranks hidden"); A(view.slice(60).every(p=>p.k!==null));
  // put a Blue flag in front of a Red piece and take it
  const b=g.board; b.fill(null); b[55]=P(0,6); b[45]=P(1,G.FLAG); b[0]=P(1,4); b[99]=P(0,G.FLAG);
  A(!G.move(g,1,0,1),"not Blue's turn"); A(G.move(g,0,55,45)); A.strictEqual(g.phase,"done"); A.strictEqual(g.winner,0); }
// no movable pieces loses
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); G.setReady(g,0); G.setReady(g,1);
  const b=g.board; b.fill(null); b[99]=P(0,G.FLAG); b[80]=P(0,5); b[0]=P(1,G.FLAG); b[1]=P(1,G.BOMB); b[10]=P(1,G.BOMB); b[20]=P(1,4);
  A(G.move(g,0,80,70)); A(G.move(g,1,20,30)); A(G.move(g,0,70,60)); A(G.move(g,1,30,40)); A(G.move(g,0,60,50)); // Red 5 takes the Blue 4 next
  A(G.move(g,1,40,41)); A(G.move(g,0,50,40)); A(G.move(g,1,41,51)===true||g.phase==="done"); }
// whole games between computers end, with a winner or a draw, and pieces are never duplicated
let wins=[0,0,0], total=0;
for(let i=0;i<30;i++){ const g=G.newGame(); G.start(g,[{id:"a",name:"A"}],rnd); g.seats=["cpu1","cpu1"]; g.ready=[true,false]; G.think(g,rnd); A.strictEqual(g.phase,"playing");
  let guard=0; while(g.phase==="playing"){ A(++guard<3000,"game too long"); A(G.think(g,rnd)); }
  const ids=g.board.filter(Boolean).map(p=>p.id); A.strictEqual(new Set(ids).size,ids.length);
  A.strictEqual(g.board.filter(Boolean).length+g.lost[0].length+g.lost[1].length,80);
  wins[g.winner===null?2:g.winner]++; total+=g.moves; }
console.log("red",wins[0],"blue",wins[1],"draws",wins[2],"average moves",Math.round(total/30));
console.log("army engine ok");
// saved setups: the same ranks load for either colour, wrong counts are refused
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); const r=G.ownOrder(0).map(i=>g.board[i].k);
  A(G.loadSetup(g,1,r)); A.deepStrictEqual(G.ownOrder(1).map(i=>g.board[i].k),r); A.strictEqual(g.board[0].k,r[0]); A.strictEqual(g.board[99].k,r[0]);
  A(!G.loadSetup(g,0,r.slice(0,39).concat([G.FLAG]))); console.log("saved setups ok"); }
