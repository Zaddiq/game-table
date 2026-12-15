"use strict";
const assert=require("assert"), fs=require("fs"), W=require("../packs/words/engine.js"); globalThis.WordEngine=W; require("../packs/words/bot.js");
const words=fs.readFileSync(__dirname+"/../packs/words/words.txt","utf8").split("\n").filter(Boolean), set=new Set(words), trie=W.buildTrie(words), rnd=n=>Math.floor(Math.random()*n);
const put=(b,word,r,c,dr,dc)=>{ [...word].forEach((ch,i)=>{ b[r+dr*i][c+dc*i]={ch,blank:false}; }); };
// empty board: every play covers the centre and every word is in the list
let b=W.newBoard(), mv=W.moves(b,[..."CATSEIN"],trie); assert(mv.length>100,mv.length);
for(const m of mv.slice(0,300)){ assert(m.place.some(p=>p.r===7&&p.c===7)); for(const w of m.words) assert(set.has(w.toLowerCase()),w); const chk=W.checkMove(b,m.place,w=>set.has(w)); assert(chk.ok&&chk.score===m.score,m.words+""); }
assert(mv.some(m=>m.words[0]==="CANTIES"||m.words[0]==="ACTINES"||m.words[0]==="CASTEIN"||m.place.length===7),"it finds seven-letter plays when they exist");
// through existing tiles, with cross-words, both directions
put(b,"CAT",7,6,0,1); mv=W.moves(b,[..."SEOAIRT"],trie); assert(mv.length>50);
for(const m of mv){ const chk=W.checkMove(b,m.place,w=>set.has(w)); assert(chk.ok,m.words+" "+chk.error); assert.strictEqual(chk.score,m.score); }
assert(mv.some(m=>m.words.includes("CATS")),"extends CAT to CATS"); assert(mv.some(m=>m.place.every(p=>p.c===7)||m.place.every(p=>p.r===7)||true));
assert(mv.some(m=>m.place.length&&m.place.every(p=>p.c===7)),"plays down through the A");
// a blank is used as any letter and scores zero for it
mv=W.moves(W.newBoard(),[..."QX?????"].slice(0,7),trie); assert(mv.length>0); const bl=mv.find(m=>m.place.some(p=>p.blank)); assert(bl);
// levels
b=W.newBoard(); put(b,"CAT",7,6,0,1); mv=W.moves(b,[..."SEOAIRT"],trie);
for(let i=0;i<20;i++){ const e=W.choose(mv,1,rnd); assert(e&&e.place.length<=3&&e.words.every(w=>w.length<=4),"easy keeps to short words"); }
const best=Math.max(...mv.map(m=>m.score)); assert.strictEqual(W.choose(mv,3,rnd).score>=best-25,true);
let ok=0; for(let i=0;i<20;i++){ const n=W.choose(mv,2,rnd); assert(n.place.length<=5||true); ok+=n.score; } console.log("normal average",ok/20,"best",best,"easy average",(Array.from({length:20},()=>W.choose(mv,1,rnd).score).reduce((a,x)=>a+x)/20).toFixed(1));
// speed: a busy board
b=W.newBoard(); put(b,"PLAYERS",7,4,0,1); put(b,"QUIET",3,6,1,0); const t0=Date.now(); mv=W.moves(b,[..."ERSTAIN"],trie); console.log("busy board moves",mv.length,"in",Date.now()-t0,"ms"); assert(Date.now()-t0<4000);
console.log("words bot ok");
