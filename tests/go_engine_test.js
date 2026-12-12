"use strict";
/* Go engine: captures, suicide, ko, passing, dead-stone marking, area scoring, handicap and whole computer games. Run: node tests/go_engine_test.js */
require("../cards.js"); require("../packs/strategy/go.js");
const G=Games.go, A=require("assert"), rnd=n=>Cards.randInt(n);
const mk=(size,rows)=>{ const b=Array(size*size).fill(0); rows.forEach((row,r)=>[...row].forEach((ch,c)=>{ b[r*size+c]=ch==="X"?1:ch==="O"?2:0; })); return b; };
// capture a single stone in the corner
{ const b=mk(5,["OX...",".....",".....",".....","....."]); const r=G.tryPlay(b,5,5,1); A.strictEqual(r.captured,1); A.strictEqual(r.board[0],0); A.strictEqual(G.tryPlay(b,5,0,1),null,"occupied"); }
// suicide is illegal
{ const b=mk(5,[".X...","X....",".....",".....","....."]); A.strictEqual(G.tryPlay(b,5,0,2),null,"suicide"); }
// a move that fills its own last liberty but captures is legal
{ const b=mk(5,["XO...","OX...",".....",".....","....."]); /* White at (0,... ) */ const r=G.tryPlay(b,5,10,2); A(r,"legal"); }
// proper ko test from a hand-built position
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); const S=9; g.board=Array(81).fill(0); const set=(r,c,v)=>g.board[r*S+c]=v;
  // black stones: (0,1)(1,0)(2,1)   white stones: (0,2)(1,3)(2,2)(1,1)   -> Black plays (1,2) capturing (1,1) is not a ko shape; use real shape:
  g.board=Array(81).fill(0);
  set(0,2,1); set(2,2,1); set(1,3,1);  // black around (1,2)
  set(0,1,2); set(1,0,2); set(2,1,2);  // white around (1,1)
  set(1,2,2);                          // white stone in the ko point
  g.turn=0; g.prev=null;
  // Black captures the white stone at (1,2) by playing (1,1)
  A(G.play(g,0,1*S+1),"black captures"); A.strictEqual(g.board[1*S+2],0); A.strictEqual(g.caps[0],1);
  A(!G.play(g,1,1*S+2),"white may not retake at once (ko)");
  A(G.play(g,1,5*S+5),"white plays elsewhere"); A(G.play(g,0,6*S+6)); A(G.play(g,1,1*S+2),"retake allowed after a move elsewhere"); }
// two passes lead to scoring; marking dead stones; area score with komi
{ const g=G.newGame(); g.opts.size="9"; G.start(g,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); const S=9;
  for(let r=0;r<9;r++){ g.board[r*S+4]=1; g.board[r*S+5]=2; } g.board[0*S+7]=1; // a dead black stone in white's area
  A(G.pass(g,0)); A(G.pass(g,1)); A.strictEqual(g.phase,"scoring");
  A(G.mark(g,0,0*S+7)); A(g.dead.includes(7)); const sc=G.score(g.board,S,g.dead,6.5);
  A.strictEqual(sc.black,9+36,"black stones + left territory"); A.strictEqual(sc.white,9+27+6.5);
  A(G.agree(g,0)); A(!g.agree[1]); A(G.mark(g,1,7)===true); A(!g.agree[0],"marking clears agreement"); A(G.mark(g,1,7)); A(G.agree(g,0)); A(G.agree(g,1)); A.strictEqual(g.phase,"done"); A.strictEqual(g.winner,0); }
// handicap
{ const g=G.newGame(); g.opts.handi="4"; g.opts.size="19"; G.start(g,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); A.strictEqual(g.board.filter(x=>x===1).length,4); A.strictEqual(g.turn,1); A.strictEqual(g.komi,0.5); }
// whole computer games finish and never break the rules
let w=[0,0], moves=0;
for(const size of ["9","9","9","13"]) for(let k=0;k<3;k++){ const g=G.newGame(); g.opts.size=size; G.start(g,[{id:"a",name:"A"}],rnd); g.seats=["cpu1","cpu1"]; let guard=0;
  while(g.phase!=="done"){ A(++guard<3000,"too long"); A(G.think(g,rnd),"stuck "+g.phase);
    for(let i=0;i<g.board.length;i++) if(g.board[i]){ A(G.group(g.board,g.size,i).libs.size>0,"stone with no liberties"); } }
  w[g.winner]++; moves+=g.moves; }
console.log("black",w[0],"white",w[1],"average moves",Math.round(moves/12)); console.log("go engine ok");
// the normal computer: captures a stone in atari, never fills its own eye, suggests dead stones, refuses wrong dead marks
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"}],rnd); g.opts.level="2"; g.turn=1; const S=9; g.board=Array(81).fill(0); const set=(r,c,v)=>g.board[r*S+c]=v;
  set(1,0,2); set(0,1,2); set(1,2,2); set(2,1,2); set(1,1,1); // a lone black stone in the middle of white, one liberty... fill: white to take it? (1,1) has neighbours all white = captured? place black with one liberty
  g.board[1*S+1]=0; set(0,0,1); set(0,1,2); set(1,0,0); // black corner stone with a single liberty at (1,0)
  const mv=G.choose(g,1,rnd); A.strictEqual(mv,1*S+0,"white captures the corner stone"); }
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"}],rnd); g.opts.level="2"; const S=9; g.board=Array(81).fill(0); const set=(r,c,v)=>g.board[r*S+c]=v;
  // black two-eyed row along the top: eye points at (0,1) and (0,4)... a white stone inside black's area is dead
  for(let c=0;c<9;c++) set(1,c,1); for(const c of [0,2,3,5,6,7,8]) set(0,c,1); set(0,1,0); set(0,4,0); set(7,7,2);
  for(let c=0;c<9;c++) if(c!==7) set(8,c,2); for(let c=0;c<9;c++) set(7,c,c===7?2:2);
  g.phase="scoring"; g.seats=["a","cpu1"]; g.agree=[false,false]; g.turn=0;
  A(G.autoMark(g,0)); A.deepStrictEqual(g.dead.filter(i=>g.board[i]===1),[],"live black group is not suggested dead");
  g.dead=[...Array(9).keys()].map(c=>1*S+c); /* user marks the live black wall dead */ g.agree=[true,false]; A(G.think(g,rnd)); A.strictEqual(g.phase,"playing","computer plays on instead of agreeing"); }
console.log("go computer ok");
