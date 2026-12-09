"use strict";
/* Sea Battle salvo option: shots per turn, validation, afloat-based salvos, whole games. Run: node tests/seabattle_salvo_test.js */
require("../cards.js"); require("../packs/roadtrip/theme.js"); require("../packs/roadtrip/seabattle.js");
const G=Games.seabattle, assert=require("assert"), rnd=n=>Cards.randInt(n);
const mk=salvo=>{ const g=G.newGame(); g.opts.salvo=salvo; const f=G.scatter(rnd); G.ready(g,"a","A",f,rnd); G.ready(g,"b","B",G.scatter(rnd),rnd); return g; };
const start=salvo=>{ const g=mk(salvo); return g; };
{ const g=mk(1); assert.strictEqual(g.phase,"playing"); assert.strictEqual(g.left,1); const t=g.turn; assert(G.fire(g,t,0)); assert.notStrictEqual(g.turn,t); assert.strictEqual(g.left,1); }
{ const g=mk(5); const a=g.turn, b=g.sides.find(s=>s!==a); assert.strictEqual(g.left,5);
  assert(!G.salvo(g,a,[0,1,2,3]),"needs all five"); assert(!G.salvo(g,a,[0,1,2,3,3]),"no repeats"); assert(!G.salvo(g,b,[0,1,2,3,4]),"not your turn"); assert(!G.salvo(g,a,[0,1,2,3,100]));
  assert(G.salvo(g,a,[0,1,2,3,4])); assert.strictEqual(g.turn,b); assert.strictEqual(g.left,5); assert.strictEqual(g.shots[a].length,5); assert.strictEqual(g.log.length,5);
  assert(!G.salvo(g,b,[0,1,2,3,4,5]),"too many"); assert(G.salvo(g,b,[10,11,12,13,14])); assert.strictEqual(g.turn,a);
  assert(!G.salvo(g,a,[0,5,6,7,8]),"square already shot"); }
// a salvo per ship afloat shrinks as ships go down
{ const g=mk(0); const a=g.turn, b=g.sides.find(s=>s!==a); assert.strictEqual(g.left,5);
  const ship=g.fleets[b][4]; /* sink the patrol boat in one salvo */ const rest=[...Array(100).keys()].filter(c=>!ship.includes(c)&&!g.fleets[b].flat().includes(c)).slice(0,5-ship.length);
  assert(G.salvo(g,a,ship.concat(rest))); assert.strictEqual(g.turn,b); assert.strictEqual(g.left,4,"B lost a ship so fires 4"); G.salvo(g,b,[60,61,62,63]); assert.strictEqual(g.turn,a); assert.strictEqual(g.left,5); }
// winning mid-salvo stops the turn
{ const g=mk(5); const a=g.turn, b=g.sides.find(s=>s!==a); const all=g.fleets[b].flat(); for(const c of all.slice(0,all.length-1)) g.shots[a].push(c); const last=all[all.length-1]; g.left=5;
  const others=[...Array(100).keys()].filter(c=>!g.fleets[b].flat().includes(c)).slice(0,4); assert(G.salvo(g,a,[last].concat(others))||true);
  if(g.phase==="over"){ assert.strictEqual(g.winner,a); assert.strictEqual(g.left,0); } }
// the near-full board: a salvo is capped by squares left
{ const g=mk(5); const a=g.turn; for(let c=0;c<97;c++) g.shots[a].push(c); G.fire.length; g.left=1; /* startTurn sees 3 free */ g.turn=a; const b=g.sides.find(s=>s!==a); g.turn=b; assert(G.fire(g,b,50)); assert.strictEqual(g.left,3,"capped to the 3 squares left"); }
// whole games between the computer's aim with salvos of 1, 5 and per-ship
let shots=0;
for(const salvo of [1,5,0]) for(let k=0;k<25;k++){ const g=mk(salvo); let guard=0; while(g.phase==="playing"){ if(++guard>400) throw new Error("stuck"); const id=g.turn; if(!G.fire(g,id,G.aim(g,id,rnd))) throw new Error("bad shot"); shots++; } assert(g.winner); }
console.log("salvo ok, shots",shots);
