"use strict";
const assert=require("assert"); globalThis.window=undefined; require("../packs/air/engine.js"); require("../packs/air/aces.js"); const G=Games.aces, E=AirEngine;
let seed=11; const rnd=n=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed%n; };
const two=()=>{ const g=G.newGame(); assert(G.start(g,[{id:"a",name:"Ann"},{id:"b",name:"Bo"}])); return g; };
let g=two(); assert.deepStrictEqual(g.seats,["a","b"]); assert(!G.start(g,[{id:"a",name:"Ann"}]),"cannot restart mid-game");
assert(!G.pick(g,0,"nope")); assert(G.pick(g,0,"c_s")); assert(!G.pick(g,0,"c_l"),"locked in once chosen"); assert.strictEqual(g.turn,1,"waits for the other pilot"); assert(G.pick(g,1,"c_s")); assert.strictEqual(g.turn,2); assert.deepStrictEqual(g.sel,[null,null]);
// tailing order: put plane 0 right behind plane 1
g=two(); g.planes=[{x:0,y:0,h:0,hp:6},{x:0,y:-3,h:0,hp:6}]; g.tailer=E.tailer(g.planes[0],g.planes[1]); assert.strictEqual(g.tailer,0);
assert(!G.canPick(g,0),"the tailer waits"); assert(!G.pick(g,0,"c_s")); assert(G.canPick(g,1)); assert(G.pick(g,1,"c_l")); assert.strictEqual(g.declared,"L"); assert(G.canPick(g,0)); assert(G.pick(g,0,"c_s")); assert.strictEqual(g.declared,null);
// a kill ends the game and counts; fly again keeps the tally for the same pilots
g=two(); g.planes=[{x:0,y:0,h:0,hp:6},{x:0,y:-3,h:3,hp:1}]; g.tailer=null; G.pick(g,0,"s_s"); G.pick(g,1,"s_s"); assert.strictEqual(g.phase,"done"); assert.strictEqual(g.winner,0); assert.strictEqual(g.kills[0],1);
assert(G.start(g,[{id:"a",name:"Ann"},{id:"b",name:"Bo"}])); assert.strictEqual(g.kills[0],1); assert.strictEqual(g.planes[1].hp,g.maxhp);
// one person against the computer, either side; the computer never picks before it is allowed to
for(const side of ["0","1"]){ g=G.newGame(); g.opts.side=side; assert(G.start(g,[{id:"a",name:"Ann"}])); assert.strictEqual(g.seats[+side],"a"); const me=+side;
  let n=0; while(g.phase==="playing"&&n++<300){ G.think(g,rnd); if(G.canPick(g,me)){ const m=E.choose(g.planes,me,2,rnd,g.tailer===me?g.declared:null); assert(G.pick(g,me,m.id)); } } assert.strictEqual(g.phase,"done"); assert(g.result); }
// the turn limit ends a game on damage
g=two(); g.turn=E.TURN_LIMIT; g.planes=[{x:-6,y:0,h:3,hp:5},{x:6,y:0,h:1,hp:3}]; g.tailer=null; G.pick(g,0,"c_s"); G.pick(g,1,"c_s"); assert.strictEqual(g.phase,"done"); assert.strictEqual(g.winner,0);
console.log("air game ok");
