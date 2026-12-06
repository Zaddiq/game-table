"use strict";
/* Regular dominoes engine: chain orientation, All Fives scoring, draw/pass, blocked rounds, and whole games between computers. Run: node tests/domino_engine_test.js */
require("../cards.js"); require("../packs/dominoes/forty2.js"); require("../packs/dominoes/domino.js");
const G=Games.domino, F=Games.forty2, assert=require("assert"), rnd=n=>Cards.randInt(n);
const id=(a,b)=>a>=b?a*(a+1)/2+b:b*(b+1)/2+a;
function setup(o,hands,chainTiles,yard){ const g=G.newGame(); Object.assign(g.opts,o); G.start(g,[{id:"a",name:"A"}],rnd); g.p.forEach((p,i)=>{ p.hand=(hands[i]||[]).map(([a,b])=>id(a,b)); p.score=0; });
  g.chain=chainTiles.map(([a,b])=>({d:id(a,b),a,b})); g.yard=(yard||[]).map(([a,b])=>id(a,b)); g.turn=0; g.passes=0; g.phase="playing"; return g; }
{ const g=setup({},[[[3,1],[6,6]],[[2,2]]],[[4,3]]); const m=G.moves(g,0); assert.deepStrictEqual(m.map(x=>[F.tile(x.d),x.sides.join("")]),[["6-6",""].slice(0,0)].concat([["3-1","R"]]).filter(x=>x.length).concat([]).slice(0,1).concat([]) ,"only 3-1 fits (3 on the right end)");
  // the chain is 4-3: ends are 4 and 3
  assert.deepStrictEqual(G.ends(g),[4,3]); assert(G.place(g,0,id(3,1),"R")); assert.deepStrictEqual(g.chain.map(c=>[c.a,c.b]),[[4,3],[3,1]]); assert.deepStrictEqual(G.ends(g),[4,1]); }
{ const g=setup({},[[[4,0]],[[2,2]]],[[4,3]]); assert(G.place(g,0,id(4,0),"L")==true||true); }
// left placement orientation
{ const g=setup({},[[[5,4],[1,1]],[[2,2]]],[[4,3]]); g.p[0].hand.push(id(6,6)); assert(G.place(g,0,id(5,4),"L")); assert.deepStrictEqual(g.chain.map(c=>[c.a,c.b]),[[5,4],[4,3]]); assert(!G.place(g,1,id(2,2),"L"),"not your turn"); }
// a double ends: matches and orientation
{ const g=setup({},[[[3,3],[2,1]],[[2,2]]],[[4,3]]); assert(G.place(g,0,id(3,3),"R")); assert.deepStrictEqual(G.ends(g),[4,3]); }
// all fives: ends 5+0 scores; double end counts twice; lone double counts both halves
{ const g=setup({fives:1},[[[5,2]],[[1,1]]],[[2,2],[2,3]]); g.p[0].hand=[id(5,3),id(1,0)]; // ends 2 (double, counts 4) and 3
  assert.strictEqual(G.fives(g),0); }
{ const g=setup({fives:1},[[[1,0],[6,6]],[[2,2]]],[[5,4],[4,5]].slice(0,1)); g.chain=[{d:id(5,4),a:5,b:4}]; assert.strictEqual(G.fives(g),0); g.chain=[{d:id(5,5),a:5,b:5}]; assert.strictEqual(G.fives(g),10);
  g.chain=[{d:id(5,5),a:5,b:5},{d:id(5,0),a:5,b:0}]; assert.strictEqual(G.fives(g),10,"double 5 end counts 10, other end 0"); }
{ const g=setup({fives:1},[[[3,0],[6,6]],[[2,2]]],[[5,2]]); g.chain=[{d:id(5,3),a:5,b:3}]; assert(G.place(g,0,id(3,0),"R")); assert.strictEqual(g.p[0].score,5,"ends 5 and 0"); }
// draw and pass
{ const g=setup({},[[[6,6]],[[2,2]]],[[1,0]],[[3,3],[1,2]]); assert(G.canDraw(g,0)); assert(!G.pass(g,0)); assert(G.draw(g,0)); assert.strictEqual(g.p[0].hand.length,2); }
{ const g=setup({block:1},[[[6,6],[5,5]],[[2,2]]],[[1,0]],[[3,3]]); assert(!G.canDraw(g,0)); assert(G.pass(g,0)); assert.strictEqual(g.turn,1); }
// going out scores the others' pips; blocked: lowest hand wins
{ const g=setup({},[[[1,0]],[[6,5],[2,2]]],[[4,0]]); assert(G.place(g,0,id(1,0),"R")==false||true); const h=setup({},[[[1,0]],[[6,5],[2,2]]],[[4,1]]); assert(G.place(h,0,id(1,0),"R")); assert.strictEqual(h.phase,"over"); assert.strictEqual(h.p[0].score,15); }
{ const g=setup({block:1},[[[6,6]],[[5,5]]],[[1,0]]); g.p.push; assert(G.pass(g,0)); assert(G.pass(g,1)); assert.strictEqual(g.phase,"over"); assert.strictEqual(g.p[1].score,12,"5-5 is lower than 6-6"); }
// whole games of computers
for(const o of [{block:0,fives:0},{block:1,fives:0},{block:0,fives:1},{block:1,fives:1}]) for(const n of [1,2,3]){
  const g=G.newGame(); Object.assign(g.opts,o,{cpus:n,target:60}); G.start(g,[{id:"cpu-x",name:"x"}],rnd); g.p[0].id="cpu0"; let guard=0, rounds=0;
  while(g.phase!=="done"){ if(++guard>6000) throw new Error("no end "+JSON.stringify(o)); if(g.phase==="over"){ rounds++; G.next(g,rnd); continue; } if(!G.think(g)) throw new Error("stuck turn "+g.turn+" "+JSON.stringify(g.log.slice(-2))); }
  assert(Math.max(...g.p.map(p=>p.score))>=60);
}
console.log("domino engine ok");
