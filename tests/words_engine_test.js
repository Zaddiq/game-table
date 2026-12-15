"use strict";
const assert=require("assert"), fs=require("fs"), W=require("../packs/words/engine.js");
const dict=new Set(fs.readFileSync(__dirname+"/../packs/words/words.txt","utf8").split("\n").filter(Boolean)), isWord=w=>dict.has(w);
// layout is mirror-symmetric and has the right number of premium squares
const cnt={}; for(let r=0;r<15;r++) for(let c=0;c<15;c++){ const k=W.PREM[r][c]; cnt[k]=(cnt[k]||0)+1; assert.strictEqual(W.PREM[r][c],W.PREM[c][r]); assert.strictEqual(W.PREM[r][c],W.PREM[14-r][c]); assert.strictEqual(W.PREM[r][c],W.PREM[r][14-c]); }
assert.deepStrictEqual([cnt.W3,cnt.W2,cnt.L3,cnt.L2],[8,17,12,24]);
// bag: 100 tiles with the right values
const bag=W.newBag(n=>Math.floor(Math.random()*n)); assert.strictEqual(bag.length,100); assert.strictEqual(bag.filter(x=>x==="?").length,2); assert.strictEqual(bag.reduce((a,c)=>a+W.value(c),0),187);
const L=(word,r,c,dr,dc,blanks=[])=>[...word].map((ch,i)=>({r:r+dr*i,c:c+dc*i,ch,blank:blanks.includes(i)}));
const put=(b,pl)=>{ for(const p of pl) b[p.r][p.c]={ch:p.ch,blank:!!p.blank}; };
let b=W.newBoard();
// first move: must cover the centre, and doubles on the centre square: C3 A1 T1 = 5, doubled = 10
let m=W.checkMove(b,L("CAT",7,6,0,1),isWord); assert(m.ok,m.error); assert.strictEqual(m.score,10);
assert(!W.checkMove(b,L("CAT",0,0,0,1),isWord).ok,"first word off centre");
assert(!W.checkMove(b,L("C",7,7,0,1),isWord).ok,"one letter first");
assert(!W.checkMove(b,L("ZZZ",7,6,0,1),isWord).ok,"not a word");
assert.strictEqual(W.checkMove(b,L("ZZZ",7,6,0,1),null).ok,true,"free play skips the list");
put(b,L("CAT",7,6,0,1));
// must join existing tiles, and cross words count
assert(!W.checkMove(b,L("DOG",0,0,0,1),isWord).ok,"floating word");
m=W.checkMove(b,L("ART",7,7,1,0),isWord); assert(!m.ok,"covering an occupied square");
// a down word through the A of CAT: "SAT"? S at (6,7), A existing (7,7), T at (8,7)
m=W.checkMove(b,[{r:6,c:7,ch:"S"},{r:8,c:7,ch:"T"}],isWord); assert(m.ok,m.error); assert.strictEqual(m.words[0].w,"SAT"); assert.strictEqual(m.score,1+1+1 +0,"S on 6,7 is plain, centre premium already used");
// letter premiums count for new tiles only; blanks are worth zero
b=W.newBoard(); m=W.checkMove(b,L("JOY",7,5,0,1),isWord); assert(m.ok); // J(7,5) Y(7,7 centre DW) -> (8+1+4)*2
assert.strictEqual(m.score,(8+1+4)*2);
m=W.checkMove(b,L("JOY",7,5,0,1,[0]),isWord); assert.strictEqual(m.score,(0+1+4)*2,"blank J scores 0");
// all seven tiles earn the 50 point bonus
m=W.checkMove(b,L("EXAMPLE",7,1,0,1),isWord); assert(m.ok,m.error); assert(m.bingo&&m.score>=50);
// gaps, two lines, and the cross word rule
b=W.newBoard(); put(b,L("CAT",7,6,0,1));
assert(!W.checkMove(b,[{r:6,c:6,ch:"A"},{r:9,c:6,ch:"T"}],isWord).ok,"gap");
assert(!W.checkMove(b,[{r:6,c:6,ch:"A"},{r:6,c:9,ch:"T"},{r:8,c:6,ch:"T"}],isWord).ok,"not in a line");
m=W.checkMove(b,[{r:6,c:6,ch:"X"}],isWord); assert(!m.ok,"XC is not a word");
m=W.checkMove(b,[{r:8,c:6,ch:"Q"}],isWord); assert(!m.ok&&m.words.some(x=>x.w==="CQ"),"CQ is not a word");
assert.strictEqual(W.rackValue(["Q","?","E"]),11);
console.log("words engine ok");
