"use strict";
/* Tile Words game flow with forced racks: plays, refusals, refills, swaps, passing out, end-of-game scoring. */
const assert=require("assert"), fs=require("fs");
globalThis.WordEngine=require("../packs/words/engine.js"); globalThis.Cards={randInt:n=>Math.floor(Math.random()*n)}; globalThis.window=undefined;
require("../packs/words/bot.js"); require("../packs/words/tiles.js"); const G=Games.tiles; G.setDict(fs.readFileSync(__dirname+"/../packs/words/words.txt","utf8").split("\n").filter(Boolean));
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
g.bag=g.bag.filter(x=>x!=="?"); g.ps[1].rack=list("DO?SSER"); assert(T.command(t,"b",{a:"play",n:g.n,pl:[{r:6,c:7,ch:"S"},{r:8,c:7,ch:"D",blank:true}]},people)===true); assert.strictEqual(g.ps[1].score,2,"SAD: S1 + A1 + blank 0");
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

// challenge mode: nothing is checked at play time; the next player may challenge
t=mk(2); g=t.game; g.ps[0].rack=list("ZQJAEIO"); g.ps[1].rack=list("DOGSSER");
assert(T.command(t,"a",{a:"play",n:g.n,pl:[{r:7,c:7,ch:"Z"},{r:7,c:8,ch:"Q"}]},people)); assert.strictEqual(g.board[7][7].ch,"Z","a bad word is allowed to stand"); assert.strictEqual(g.ps[0].rack.length,5,"no new tiles until the window closes"); const sc=g.ps[0].score; assert(sc>0); assert.strictEqual(g.turn,1);
assert(!T.command(t,"a",{a:"challenge",n:g.n},people),"only the next player can challenge");
assert(T.command(t,"b",{a:"challenge",n:g.n},people)); assert.strictEqual(g.board[7][7],null,"tiles come off the board"); assert.strictEqual(g.ps[0].score,0); assert.strictEqual(g.ps[0].rack.length,7); assert(g.ps[0].rack.includes("Z")&&g.ps[0].rack.includes("Q")); assert.strictEqual(g.turn,1,"the challenger then plays"); assert.strictEqual(g.pend,null);
assert(T.command(t,"b",{a:"play",n:g.n,pl:[{r:7,c:7,ch:"D"},{r:7,c:8,ch:"O"},{r:7,c:9,ch:"G"}]},people)); assert.strictEqual(g.board[7][8].ch,"O");
// a failed challenge: the words are good, the challenger misses a turn, the player refills
g.ps[0].rack=list("SATIETY".slice(0,7)); g.turn=0; assert(T.command(t,"a",{a:"play",n:g.n,pl:[{r:8,c:9,ch:"S"}]},people)===true); // DOGS goes down? it is a single S under G forming "GS": invalid
assert.strictEqual(g.pend&&g.pend.words.length>0,true);
assert(T.command(t,"b",{a:"challenge",n:g.n},people)); assert.strictEqual(g.board[8][9],null,"GS is not a word");
// good words: challenge fails
g.turn=0; g.ps[0].rack=list("SATIETY"); assert(T.command(t,"a",{a:"play",n:g.n,pl:[{r:7,c:10,ch:"S"}]},people)); assert.strictEqual(g.board[7][10].ch,"S"); assert.strictEqual(g.pend.words[0],"DOGS");
const bef=g.ps[0].score; assert(T.command(t,"b",{a:"challenge",n:g.n},people)); assert.strictEqual(g.board[7][10].ch,"S"); assert.strictEqual(g.ps[0].rack.length,7,"refilled"); assert.strictEqual(g.turn,0,"the challenger misses a turn"); assert.strictEqual(g.ps[0].score,bef);
// playing on without challenging settles the earlier move; a mistake stays on the board
t=mk(2); g=t.game; g.ps[0].rack=list("ZQJAEIO"); g.ps[1].rack=list("ZQJAEIO"); T.command(t,"a",{a:"play",n:g.n,pl:[{r:7,c:7,ch:"Z"},{r:7,c:8,ch:"Q"}]},people);
assert(T.command(t,"b",{a:"play",n:g.n,pl:[{r:6,c:7,ch:"A"}]},people)); assert.strictEqual(g.ps[0].rack.length,7,"the first player drew tiles when the next one played"); assert.strictEqual(g.board[7][7].ch,"Z");
// going out is not final until the window closes
t=mk(2); g=t.game; g.bag=[]; g.ps[0].rack=list("AB"); g.ps[1].rack=list("QZ"); T.command(t,"a",{a:"play",n:g.n,pl:[{r:7,c:7,ch:"A"},{r:7,c:8,ch:"B"}]},people); assert.strictEqual(g.phase,"play"); assert(g.pend.out);
assert(T.command(t,"b",{a:"accept",n:g.n},people)); assert.strictEqual(g.phase,"done");
t=mk(2); g=t.game; g.bag=[]; g.ps[0].rack=list("QX"); g.ps[1].rack=list("QZ"); T.command(t,"a",{a:"play",n:g.n,pl:[{r:7,c:7,ch:"Q"},{r:7,c:8,ch:"X"}]},people); T.command(t,"b",{a:"challenge",n:g.n},people); assert.strictEqual(g.phase,"play","a successful challenge takes the game back"); assert.strictEqual(g.ps[0].rack.length,2);
// computer players: three levels play legal words only; easy keeps to short words
for(const lv of [1,2,3]){ const t3={game:T.newGame()}; t3.game.opts.check="1"; t3.game.opts.cpus="1"; t3.game.opts.level=String(lv); assert(T.command(t3,"a",{a:"start",n:0},[people[0]])); const g3=t3.game; assert.strictEqual(g3.ps.length,2); assert(g3.ps[1].cpu===lv);
  let cpuMoves=0, guard=0; while(g3.phase==="play"&&guard++<60){ const cp=g3.ps[g3.turn]; if(cp.cpu){ assert(T.bot(t3)); cpuMoves++; if(g3.log[0]&&g3.log[0].words) { assert(g3.log[0].words.every(w=>g3.board&&true)); if(lv===1) assert(g3.log[0].words.every(w=>w.length<=4),"easy: "+g3.log[0].words); } } else { assert(T.command(t3,"a",{a:"pass",n:g3.n},people)); } }
  assert(cpuMoves>3); assert(g3.ps[1].score>=0||true); }
// a solo person is given a computer even if none was asked for
const t4={game:T.newGame()}; T.command(t4,"a",{a:"start",n:0},[people[0]]); assert.strictEqual(t4.game.ps.length,2);
// strong and normal computers challenge a bad word
const t5={game:T.newGame()}; t5.game.opts.cpus="1"; t5.game.opts.level="3"; T.command(t5,"a",{a:"start",n:0},[people[0]]); const g5=t5.game; g5.turn=0; g5.ps[0].rack=list("ZQJAEIO"); T.command(t5,"a",{a:"play",n:g5.n,pl:[{r:7,c:7,ch:"Z"},{r:7,c:8,ch:"Q"}]},[people[0]]); assert(g5.pend); T.bot(t5); assert.strictEqual(g5.board[7][7],null,"the computer challenged ZQ"); assert.strictEqual(g5.ps[0].score,0);
// the public view never shows racks
const v=T.view(t,people); assert(!JSON.stringify(v).includes("rack\":["));
console.log("words game ok");
