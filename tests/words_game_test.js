"use strict";
/* Tile Words game flow with forced racks: plays, refusals, refills, swaps, passing out, end-of-game scoring. */
const assert=require("assert"), fs=require("fs");
globalThis.WordEngine=require("../packs/words/engine.js"); globalThis.Cards={randInt:n=>Math.floor(Math.random()*n)}; globalThis.window=undefined;
require("../packs/words/tiles.js"); const G=Games.tiles; G.setDict(fs.readFileSync(__dirname+"/../packs/words/words.txt","utf8").split("\n").filter(Boolean));
const people=[{id:"a",name:"Ann"},{id:"b",name:"Bob"}], T=G.table;
const mk=(check=1)=>{ const t={game:T.newGame()}; t.game.opts.check=String(check); assert(T.command(t,"a",{a:"start",n:0},people)); const g=t.game; g.turn=0; g.ps[0].rack=list("CATZQ?E"); g.ps[1].rack=list("DOGSSER"); return t; };
const list=s=>[...s];
let t=mk(), g=t.game; assert.strictEqual(g.ps.length,2); assert.strictEqual(g.bag.length,100-14);
// only the player whose turn it is can act
assert(!T.command(t,"b",{a:"pass",n:g.n},people));
// a word that is not on the list is refused with a reason, and nothing changes
assert(T.command(t,"a",{a:"play",n:g.n,pl:[{r:7,c:7,ch:"Z"},{r:7,c:8,ch:"Q"}]},people)); assert(/not in the word list/.test(g.ps[0].msg),g.ps[0].msg); assert.strictEqual(g.board[7][7],null); assert.strictEqual(g.turn,0);
// tiles not on the rack are refused
T.command(t,"a",{a:"play",n:g.n,pl:[{r:7,c:7,ch:"Y"},{r:7,c:8,ch:"Y"}]},people); assert(/not on your rack/.test(g.ps[0].msg));
// a real play: CAT through the centre scores 10, the rack refills, play passes to Bob
assert(T.command(t,"a",{a:"play",n:g.n,pl:[{r:7,c:6,ch:"C"},{r:7,c:7,ch:"A"},{r:7,c:8,ch:"T"}]},people)); assert.strictEqual(g.ps[0].score,10); assert.strictEqual(g.ps[0].rack.length,7); assert.strictEqual(g.turn,1); assert.strictEqual(g.board[7][7].ch,"A");
// a blank tile: played as a letter, scores zero, uses the ? from the rack
g.ps[1].rack=list("DO?SSER"); assert(T.command(t,"b",{a:"play",n:g.n,pl:[{r:6,c:7,ch:"S"},{r:8,c:7,ch:"D",blank:true}]},people)===true); assert.strictEqual(g.ps[1].score,2,"SAD: S1 + A1 + blank 0");
assert.strictEqual(g.ps[1].rack.includes("?"),false,"the blank was used"); assert.strictEqual(g.board[8][7].blank,true);
// swapping returns tiles to the bag; not allowed when the bag is short
g.turn=0; const bag0=g.bag.length; g.ps[0].rack=list("QZXJKVW"); assert(T.command(t,"a",{a:"swap",n:g.n,idx:[0,1,2]},people)); assert.strictEqual(g.bag.length,bag0); assert.strictEqual(g.ps[0].rack.length,7); assert.strictEqual(g.turn,1);
g.turn=0; g.bag=g.bag.slice(0,3); T.command(t,"a",{a:"swap",n:g.n,idx:[0]},people); assert(/fewer than 7/.test(g.ps[0].msg));
// going out: empty bag and empty rack ends the game, the player gets the others' racks, others lose them
t=mk(0); g=t.game; g.bag=[]; g.ps[0].rack=list("AB"); g.ps[1].rack=list("QZ"); g.turn=0; assert(T.command(t,"a",{a:"play",n:g.n,pl:[{r:7,c:7,ch:"A"},{r:7,c:8,ch:"B"}]},people));
assert.strictEqual(g.phase,"done"); const before=2*0; assert.strictEqual(g.ps[1].score,-20); assert(g.ps[0].score>=(1+3)*2+20); assert.deepStrictEqual(g.winner,["a"]);
// everyone passes twice in a row: game ends, racks come off the scores
t=mk(); g=t.game; for(let i=0;i<4;i++){ assert(T.command(t,g.ps[g.turn].id,{a:"pass",n:g.n},people)); } assert.strictEqual(g.phase,"done");
// free play skips the dictionary
t=mk(0); g=t.game; assert(T.command(t,"a",{a:"play",n:g.n,pl:[{r:7,c:7,ch:"Z"},{r:7,c:8,ch:"Q"}]},people)); assert.strictEqual(g.board[7][7].ch,"Z");
// the public view never shows racks
const v=T.view(t,people); assert(!JSON.stringify(v).includes("rack\":["));
console.log("words game ok");
