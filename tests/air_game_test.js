"use strict";
const assert=require("assert"); globalThis.window=undefined; globalThis.AirHex=require("../packs/air/hex.js"); globalThis.AirPilot=require("../packs/air/pilot.js"); require("../packs/air/aces.js"); const G=Games.aces, H=AirHex, A=require("../packs/air/art.js");
let seed=11; const rnd=n=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed%n; };
const two=()=>{ const g=G.newGame(); assert(G.start(g,[{id:"a",name:"Ann"},{id:"b",name:"Bo"}])); return g; };
let g=two(); assert.deepStrictEqual(g.seats,["a","b"]); assert(!G.start(g,[{id:"a",name:"Ann"}]),"cannot restart mid-game");
assert(!G.pick(g,0,"nope")); assert(G.pick(g,0,"loop")); assert(!G.pick(g,0,"c_l"),"locked in once chosen"); assert.strictEqual(g.turn,1,"waits for the other pilot"); assert(G.pick(g,1,"loop")); assert.strictEqual(g.turn,2); assert.deepStrictEqual(g.sel,[null,null]); assert(g.prev&&g.last);
// tailing order
g=two(); g.planes=[{q:0,r:0,h:0,hp:6},{q:0,r:-2,h:0,hp:6}]; g.tailer=H.tailer(g.planes[0],g.planes[1]); assert.strictEqual(g.tailer,0);
assert(!G.canPick(g,0)); assert(!G.pick(g,0,"c_s")); assert(G.canPick(g,1)); assert(G.pick(g,1,"c_l")); assert.strictEqual(g.declared,"L"); assert(G.canPick(g,0)); assert(G.pick(g,0,"c_s")); assert.strictEqual(g.declared,null);
// a kill ends the game and counts; fly again keeps the tally for the same pilots
g=two(); g.planes=[{q:0,r:3,h:0,hp:6},{q:0,r:0,h:3,hp:1}]; g.tailer=null; G.pick(g,0,"s_s"); G.pick(g,1,"s_s"); assert.strictEqual(g.phase,"done"); assert.strictEqual(g.winner,0); assert.strictEqual(g.kills[0],1);
assert(G.start(g,[{id:"a",name:"Ann"},{id:"b",name:"Bo"}])); assert.strictEqual(g.kills[0],1); assert.strictEqual(g.planes[1].hp,H.HP);
// one person against the computer, either side
for(const side of ["0","1"]){ g=G.newGame(); g.opts.side=side; g.opts.level="3"; assert(G.start(g,[{id:"a",name:"Ann"}])); assert.strictEqual(g.seats[+side],"a"); const me=+side;
  let n=0; while(g.phase==="playing"&&n++<300){ G.think(g,rnd); if(G.canPick(g,me)){ const m=AirPilot.choose(g.planes,me,1,rnd,g.tailer===me?g.declared:null); assert(G.pick(g,me,m.id)); } } assert.strictEqual(g.phase,"done"); assert(g.result); }
// the turn limit ends a game on damage
g=two(); g.turn=H.TURN_LIMIT; g.planes=[{q:-9,r:0,h:3,hp:5},{q:9,r:0,h:1,hp:3}]; g.tailer=null; G.pick(g,0,"loop"); G.pick(g,1,"loop"); assert.strictEqual(g.phase,"done"); assert.strictEqual(g.winner,0);
// pages: every scene has its own number, fire states differ, middle pages differ by maneuver
const seen=new Set(); let count=0; for(const q of [-3,-2,-1,0,1,2,3]) for(const r of [-4,-3,-2,-1,0,1,2,3,4]) for(const h of [0,1,2,3,4,5]){ const z=H.zone({q:0,r:0,h:0},{q,r,h}); const no=A.finalNo(z,false,false); const key=A.sceneIndex(z)+":"+no; if(!seen.has(key)){ seen.add(key); count++; } assert(no>=101&&no<=260,"page "+no); }
const z0=H.zone({q:0,r:0,h:0},{q:0,r:-1,h:3}); assert.strictEqual(A.finalNo(z0,true,false),A.finalNo(z0,false,false)+1); assert.strictEqual(A.finalNo(z0,false,true),A.finalNo(z0,false,false)+2); assert.notStrictEqual(A.midNo(z0,0),A.midNo(z0,1)); assert(A.midNo(z0,13)<=959); assert(A.hexMap(H.start()).includes("<svg")); assert(A.cockpit(H.start()[0],H.start()[1],0,{fire:true}).includes("<svg"));
console.log("air game ok, distinct pages seen:",seen.size);
