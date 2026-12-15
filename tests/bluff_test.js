"use strict";
/* Bluff engine: deal, play, claim windows, calls, colour-impossible claims, computers. */
const assert=require("assert");
globalThis.window=undefined; globalThis.Cards={randInt:n=>Math.floor(Math.random()*n)};
require("../packs/roadtrip/bluff.js"); const G=Games.bluff, T=G.table;
const people=[{id:"a",name:"Ann"},{id:"b",name:"Bob"},{id:"c",name:"Cy"}];
const mk=(o={})=>{ const t={game:T.newGame()}; Object.assign(t.game.opts,o); assert(T.command(t,"a",{a:"start",n:0},people)); return t; };
let t=mk(), g=t.game;
assert.strictEqual(g.ps.length,3); assert.strictEqual(g.ps.reduce((s,p)=>s+p.hand.length,0),104);
assert.strictEqual(new Set(g.ps.flatMap(p=>p.hand)).size,104);
// forced hands
const cur_=g=>g.ps[g.turn].id; const force=()=>{ g.turn=0; g.rank=12; g.ps[0].hand=["R12H","R12S","B12H","B1C","R5D"]; g.ps[1].hand=["R2C","B3C"]; g.ps[2].hand=["B7C","B8C","B9C"]; g.pile=[]; g.win=null; g.choose=false; g.passes=0; g.last=null; g.phase="play"; };
force();
// wrong player, bad cards
assert(!G.play(g,"b",["R2C"])); G.play(g,"a",["R3S"]); assert.strictEqual(g.pile.length,0); G.play(g,"a",[]); assert.strictEqual(g.pile.length,0);
// truthful play, then a false call: caller picks up the pile
assert(G.play(g,"a",["R12H","B12H"])); assert.strictEqual(g.rank,13); assert.strictEqual(g.turn,1);
G.play(g,"b",["R2C"]); assert.strictEqual(g.pile.length,2,"no play during the call window");
assert(G.bluff(g,"b")); assert.strictEqual(g.ps[1].hand.length,4); assert.strictEqual(g.pile.length,0); assert.strictEqual(g.reveal.truth,true); assert.strictEqual(g.turn,0,"winner of call leads");
// a lie, caught: the liar takes the pile
force(); assert(G.play(g,"a",["B1C"])); assert(G.bluff(g,"c")); assert.strictEqual(g.ps[0].hand.length,5); assert.strictEqual(g.reveal.truth,false); assert.strictEqual(g.turn,2);
// everyone says fine closes the window
force(); G.play(g,"a",["R5D"]); G.ok(g,"b"); assert(g.win); G.ok(g,"c"); assert.strictEqual(g.win,null); assert.strictEqual(g.pile.length,1);
// the last card wins when nobody calls, and loses if called
force(); g.ps[0].hand=["R12H"]; G.play(g,"a",["R12H"]); G.ok(g,"b"); G.ok(g,"c"); assert.strictEqual(g.winner,"a"); assert.strictEqual(g.phase,"done");
force(); g.ps[0].hand=["R2H"]; G.play(g,"a",["R2H"]); G.bluff(g,"b"); assert.strictEqual(g.phase,"play"); assert.strictEqual(g.ps[0].hand.length,1);
// colour-impossible claims: five of one back colour can never be queens
assert(G.impossible(["R12H","R12S","R12D","R12C","R12H"],12,[]));
assert(!G.impossible(["R12H","R12S","B12D","B12C","B12H"],12,[]));
assert(G.impossible(["R12H","R12S","R12D"],12,["R12C","R12H"]),"own cards count");
// passing: everyone else passes, then the last player to play picks the rank
force(); G.play(g,"a",["R5D"]); G.ok(g,"b"); G.ok(g,"c"); assert(!G.pass(g,"a")); assert(G.pass(g,"b")); assert(!g.choose); assert(G.pass(g,"c")); assert(g.choose); assert.strictEqual(cur_(g),"a");
G.play(g,"a",["R12H"]); assert.strictEqual(g.pile.length,1,"cannot play before picking"); assert(!G.pick(g,"b",3)); assert(G.pick(g,"a",3)); assert.strictEqual(g.rank,3); assert.strictEqual(g.last,null); assert(!G.pass(g,"a"),"leader cannot pass");
// call window timing
force(); G.play(g,"a",["R5D"]); g.win.until=Date.now()-1; assert(G.tick(g)); assert.strictEqual(g.win,null);
// computers: they catch impossible claims, and a mixed game plays through to a winner
t=mk({cpus:"2",level:"3"}); g=t.game; g.ps[1].cpu=3; g.ps[1].id="cpu1"; g.ps[2].cpu=3; g.ps[2].id="cpu2";
g.ps[0].hand=["R1C"]; g.ps[1].hand=["B2C","R3C","B4C"]; g.ps[2].hand=["R6C","B6D"]; g.turn=0; g.rank=12; g.pile=[]; g.phase="play";
g.last={pid:"a",name:"Ann",rank:12,n:5,cards:["R1H","R1S","R1D","R1C","R5H"],backs:["R","R","R","R","R"]}; g.win={until:Date.now()+9999,ok:[]}; g.pile=g.last.cards.slice(); g.ps[0].hand=["R1C"];
assert(G.botTurn(g)); assert.strictEqual(g.win,null,"computer called the impossible claim"); assert.strictEqual(g.ps[0].hand.length,6);
for(const lv of [1,2,3]){ let games=0; for(let k=0;k<5;k++){ t=mk({cpus:"3",level:String(lv),window:"0"}); g=t.game; g.ps=g.ps.filter(p=>p.cpu); g.turn=0; let n=0; while(g.phase==="play"&&n++<20000){ if(g.win) g.win.until=0; G.botTurn(g); } if(g.phase==="done") games++; } assert.strictEqual(games,5,"level "+lv+" finishes"); }
console.log("bluff ok");
