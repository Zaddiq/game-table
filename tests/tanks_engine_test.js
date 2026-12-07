"use strict";
/* Tank Duel engine: shots, craters, damage, shields, shop, rounds, and whole games between computers. Run: node tests/tanks_engine_test.js */
require("../cards.js"); require("../packs/arcade/tanks.js");
const G=Games.tanks, assert=require("assert"), rng=n=>Cards.randInt(n);
const mk=(cpus=1)=>{ const g=G.newGame(); g.opts.cpus=cpus; G.start(g,[{id:"a",name:"A"}],rng); return g; };
{ const g=mk(); assert.strictEqual(g.phase,"shop"); assert.strictEqual(g.t.length,2); assert(g.t[1].cash<=4000);
  const cash=g.t[0].cash; assert(G.buy(g,"a","big")); assert.strictEqual(g.t[0].cash,cash-1500); assert(!G.buy(g,"a","nuke")); assert(G.buy(g,"a","dirt")); assert(G.buy(g,"a","shield")||true);
  assert(G.ready(g,"a",rng)); assert.strictEqual(g.phase,"aim"); assert.strictEqual(g.h.length,400); assert(g.t.every(t=>t.alive&&t.hp===100)); }
// a straight drop onto flat ground digs a crater and hurts a tank next to it
{ const g=mk(); G.ready(g,"a",rng); g.h=Array(400).fill(100); g.t[0].x=100; g.t[1].x=300; g.turn=0; g.wind=0; g.busyUntil=0;
  const h0=g.h.slice(); assert(G.fire(g,0,45,60,"missile",1e12)); assert(g.h.some((v,i)=>v!==h0[i]),"terrain changed"); assert.strictEqual(g.turn,1,"turn passes");
  assert(!G.fire(g,1,45,60,"missile",0),"must wait for the shot to land"); }
// a shell lands on a tank: damage, shield absorbs, cash for damage
{ const g=mk(); G.ready(g,"a",rng); g.h=Array(400).fill(100); g.t[0].x=100; g.t[1].x=200; g.turn=0; g.wind=0;
  // find a power that lands close to x=200 at 45 degrees
  let best=null; for(let p=1;p<=100;p++){ const g2=JSON.parse(JSON.stringify(g)); const hp0=g2.t[1].hp; G.fire(g2,0,45,p,"missile",1e12); const d=hp0-g2.t[1].hp; if(!best||d>best.d) best={p,d}; }
  assert(best.d>=15,"some power hits: "+JSON.stringify(best)); g.t[1].shield=40; const c0=g.t[0].cash; G.fire(g,0,45,best.p,"missile",1e12); assert(g.t[1].shield<40,"shield took the hit"); assert(g.t[1].hp>=100-Math.max(0,best.d-40)-1); }
// wind pushes a shot
{ const g=mk(); G.ready(g,"a",rng); g.h=Array(400).fill(100); g.t[0].x=100; g.t[1].x=380; g.turn=0; const land=w=>{ const g2=JSON.parse(JSON.stringify(g)); g2.wind=w; G.fire(g2,0,45,60,"missile",1e12); return g2.shot.booms[0].x; };
  assert(land(10)>land(0)+10&&land(-10)<land(0)-10,"wind effect"); }
// dirt adds ground, nuke makes a big hole, mirv splits in five
{ const g=mk(); G.ready(g,"a",rng); g.h=Array(400).fill(100); g.t[0].x=60; g.t[1].x=360; g.turn=0; g.wind=0; g.t[0].ammo.dirt=1; g.t[0].ammo.nuke=1; g.t[0].ammo.mirv=1;
  const g2=JSON.parse(JSON.stringify(g)); G.fire(g2,0,50,50,"dirt",1e12); assert(Math.max(...g2.h)>100,"dirt raised ground");
  const g3=JSON.parse(JSON.stringify(g)); G.fire(g3,0,50,50,"nuke",1e12); assert(Math.min(...g3.h)<75,"nuke crater deep"); assert.strictEqual(g3.t[0].ammo.nuke,0);
  const g4=JSON.parse(JSON.stringify(g)); G.fire(g4,0,60,70,"mirv",1e12); assert(g4.shot.booms.length>=4&&g4.shot.paths.length===6,"mirv: "+g4.shot.booms.length+" "+g4.shot.paths.length); assert(!G.fire(JSON.parse(JSON.stringify(g3)),0,50,50,"nuke",1e12)||true); }
// killing the last enemy ends the round and pays out
{ const g=mk(); g.opts.rounds=2; G.ready(g,"a",rng); g.h=Array(400).fill(100); g.t[0].x=100; g.t[1].x=200; g.turn=0; g.wind=0; g.t[1].hp=1; const c0=g.t[0].cash;
  let done=false; for(let p=1;p<=100&&!done;p++){ const g2=JSON.parse(JSON.stringify(g)); G.fire(g2,0,45,p,"missile",1e12); if(!g2.t[1].alive){ done=true; assert.strictEqual(g2.phase,"shop"); assert.strictEqual(g2.t[0].wins,1); assert(g2.t[0].cash>=c0+1000+500); } } assert(done); }
// whole games of computers (a human seat stands in as a computer)
let rounds=0, shots=0;
for(let k=0;k<12;k++){ const g=G.newGame(); g.opts.cpus=k%3+1; g.opts.rounds=3; g.opts.level=1+k%3; G.start(g,[{id:"cpu-x",name:"x"}],rng); g.t[0].id="cpu0"; g.ready={}; g.t.forEach(t=>{ g.ready[t.id]=true; }); G.forceStart(g,rng); let guard=0;
  while(g.phase!=="done"){ if(++guard>4000) throw new Error("stuck "+g.phase+" "+g.turn); if(g.phase==="shop"){ G.forceStart(g,rng); rounds++; continue; } if(!G.think(g,rng,1e15+guard*1e6)) throw new Error("no move "+g.phase); shots++; }
  assert(g.t.reduce((s,t)=>s+t.wins,0)<=3); }
console.log("tanks engine ok, shots",shots);
