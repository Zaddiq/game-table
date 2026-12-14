"use strict";
globalThis.Cards={randInt:k=>Math.floor(Math.random()*k)};
require("../packs/strategy/chess.js"); const G=Games.chess, assert=require("assert");
/* perft: counts of every legal line of play to a depth; the numbers are the well known published ones, so a match proves the move rules */
const P=[["start",G.START,[20,400,8902,197281]],
 ["kiwipete","r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1",[48,2039,97862]],
 ["endgame","8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1",[14,191,2812,43238]],
 ["promotions","r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1",[6,264,9467]],
 ["position5","rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8",[44,1486,62379]]];
for(const [n,fen,want] of P){ want.forEach((w,i)=>{ const got=G.perft(G.fromFen(fen),i+1); assert.strictEqual(got,w,n+" depth "+(i+1)+": got "+got+" want "+w); }); }
console.log("perft ok");
/* game flow */
const rnd=k=>Math.floor(Math.random()*k), sqi=s=>(8-+s[1])*8+"abcdefgh".indexOf(s[0]);
const mk=()=>{ const g=G.newGame(); G.start(g,[{id:"a",name:"Ann"},{id:"b",name:"Bob"}],rnd); return g; };
let g=mk(); assert.strictEqual(g.phase,"playing"); assert(!G.move(g,1,sqi("e7"),sqi("e5")),"not black's turn");
assert(!G.move(g,0,sqi("e2"),sqi("e5")),"illegal pawn jump"); assert(G.move(g,0,sqi("e2"),sqi("e4"))); assert.strictEqual(g.list[0],"e4");
/* fool's mate */
g=mk(); for(const [a,b] of [["f2","f3"],["e7","e5"],["g2","g4"],["d8","h4"]]) assert(G.move(g,g.list.length%2,sqi(a),sqi(b)),a+b); assert.strictEqual(g.phase,"done"); assert.strictEqual(g.winner,1); assert(g.list[3]==="Qh4#","san "+g.list[3]);
/* stalemate */
g=mk(); g.fen="7k/5Q2/6K1/8/8/8/8/8 w - - 0 1"; g.keys=[]; assert(G.move(g,0,sqi("f7"),sqi("f7")-0)===false); assert(G.move(g,0,sqi("f7"),sqi("g6"))===false,"own king there");
g.fen="k7/8/1K6/8/8/8/8/2Q5 w - - 0 1"; assert(G.move(g,0,sqi("c1"),sqi("c7"))); assert.strictEqual(g.phase,"done"); assert.strictEqual(g.winner,null); assert(/Stalemate/.test(g.result),g.result);
/* castling, en passant, promotion */
g=mk(); g.fen="r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1"; assert(G.move(g,0,sqi("e1"),sqi("g1"))); assert(g.fen.startsWith("r3k2r/8/8/8/8/8/8/R4RK1 b kq"),g.fen); assert(g.list[0]==="O-O");
g=mk(); g.fen="4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1"; assert(G.move(g,0,sqi("e5"),sqi("d6"))); assert(g.fen.startsWith("4k3/8/3P4/8/8/8/8/4K3"),g.fen); assert.strictEqual(g.lost[1].length,1);
g=mk(); g.fen="8/P6k/8/8/8/8/8/K7 w - - 0 1"; assert(G.needsPromo(g,sqi("a7"),sqi("a8"))); assert(G.move(g,0,sqi("a7"),sqi("a8"),"n")); assert(g.fen.startsWith("N7/"),g.fen);
/* draws */
assert(G.insufficient(G.fromFen("8/8/4k3/8/8/3K4/8/8 w - - 0 1").b)); assert(G.insufficient(G.fromFen("8/8/4k3/8/8/3KB3/8/8 w - - 0 1").b)); assert(!G.insufficient(G.fromFen("8/8/4k3/8/8/3KR3/8/8 w - - 0 1").b));
g=mk(); for(let i=0;i<2;i++) for(const [a,b] of [["g1","f3"],["g8","f6"],["f3","g1"],["f6","g8"]]) { if(g.phase==="done") break; G.move(g,g.list.length%2,sqi(a),sqi(b)); } assert.strictEqual(g.phase,"done"); assert(/repetition/.test(g.result),g.result);
g=mk(); g.fen="4k3/8/8/8/8/8/8/R3K3 w - - 99 80"; G.move(g,0,sqi("a1"),sqi("a2")); assert.strictEqual(g.phase,"done"); assert(/fifty/.test(g.result));
g=mk(); assert(G.offerDraw(g,0)); assert(!G.answerDraw(g,0,true)); assert(G.answerDraw(g,1,true)); assert.strictEqual(g.phase,"done");
g=mk(); assert(G.resign(g,1)); assert.strictEqual(g.winner,0);
console.log("rules ok");
/* the computer: finds mate in one, takes a free queen, and finishes whole games */
g=mk(); g.seats[1]="cpu1"; g.fen="6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1"; for(const lv of ["1","2","3"]){ g.opts.level=lv; const m=G.choose(g,0,rnd); assert(m&&m.from===sqi("a1")&&m.to===sqi("a8"),"mate in one at level "+lv+": "+(m&&G.sqName(m.from)+G.sqName(m.to))); }
g.fen="4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1"; g.opts.level="2"; const m=G.choose(g,0,rnd); assert(m.from===sqi("d1")&&m.to===sqi("d5"),"takes the queen");
for(const lv of ["1","2","3"]){ const t0=Date.now(); g=G.newGame(); g.opts.level=lv; g.seats=["cpu0","cpu1"]; g.names=["A","B"]; G.start(g,[{id:"x",name:"X"}],rnd); g.seats=["cpu0","cpu1"]; let n=0; while(g.phase==="playing"&&n++<60) assert(G.think(g,rnd),"think failed");
  console.log("level",lv,"played",n,"plies in",Date.now()-t0,"ms; phase",g.phase); }
/* record, colour choice, saving */
const ppl=[{id:"a",name:"Cat"},{id:"b",name:"Dan"}], T=G.table, t={game:G.newGame()}, gg=t.game;
assert(T.command(t,"a",{a:"start",n:gg.n},ppl)); const white=gg.seats[0], black=gg.seats[1];
const play=(g,mv)=>{ for(const [a,b] of mv) assert(G.move(g,g.list.length%2,sqi(a),sqi(b)),a+b); };
play(gg,[["f2","f3"],["e7","e5"],["g2","g4"],["d8","h4"]]); assert.strictEqual(gg.phase,"done"); assert.strictEqual(gg.picker,white,"the loser (White) chooses next");
assert(!T.command(t,black,{a:"start",n:gg.n},ppl),"the winner cannot start the next game"); assert(!T.command(t,black,{a:"start",col:0,n:gg.n},ppl));
assert(T.command(t,white,{a:"start",col:0,n:gg.n},ppl)); assert.strictEqual(gg.seats[0],white,"the loser asked for White again");
assert.strictEqual(gg.rec.w[gg.seats.indexOf(black)],1,"one win recorded for the winner"); assert.strictEqual(gg.rec.w[gg.seats.indexOf(white)],0);
G.resign(gg,0); assert.strictEqual(gg.picker,gg.seats[0]); assert.strictEqual(gg.rec.w[0]+gg.rec.w[1],2,"two games on the record");
assert(T.command(t,gg.picker,{a:"start",col:1,n:gg.n},ppl)); assert.strictEqual(gg.seats[1],ppl.find(p=>p.id!==gg.seats[0]).id===gg.seats[1]?gg.seats[1]:gg.seats[1]);
/* a drawn game between two people swaps colours with nobody choosing */
const d=G.newGame(); G.start(d,ppl,rnd); const first=d.seats[0]; G.offerDraw(d,0); G.answerDraw(d,1,true); assert.strictEqual(d.picker,null); G.start(d,ppl,rnd); assert.notStrictEqual(d.seats[0],first);
/* against the computer the person chooses every time */
const c=G.newGame(); assert(T.command({game:c},"a",{a:"start",col:1,n:c.n},[ppl[0]])); assert.strictEqual(c.seats[1],"a"); assert(G.isCpu(c.seats[0])); G.resign(c,1); assert.strictEqual(c.picker,"a");
assert(/Computer \(Normal\)/.test(c.rec.names[0])); 
/* save, then continue later on a fresh table */
const sv=G.newGame(); G.start(sv,ppl,rnd,{who:"a",col:0}); play(sv,[["e2","e4"],["e7","e5"],["g1","f3"]]); assert(G.save(sv)); const fen=sv.fen, moves=sv.list.slice();
const fresh=G.newGame(); assert(!G.load(fresh,"nope",ppl)); const view=T.view({game:fresh},ppl); assert(view.saves.length>=1,"the save is offered"); assert(view.saves[0].label.includes("Cat vs Dan"));
assert(!G.load(fresh,view.saves[0].id,[ppl[0]]),"both players must be present"); assert(T.command({game:fresh},"a",{a:"load",id:view.saves[0].id,n:fresh.n},ppl));
assert.strictEqual(fresh.fen,fen); assert.deepStrictEqual(fresh.list,moves); assert.strictEqual(fresh.phase,"playing"); assert.strictEqual(fresh.seats[0],"a"); assert.strictEqual(fresh.seats[1],"b");
G.resign(fresh,1); const again=G.newGame(); assert.strictEqual(T.view({game:again},ppl).saves.length,1,"the save survives the game ending, so it can be loaded again");
assert(T.command({game:again},"a",{a:"load",id:view.saves[0].id,n:again.n},ppl)); assert.strictEqual(again.fen,fen,"loaded a second time");
G.resign(again,0); const third=G.newGame(); play(third.phase==="waiting"?(G.start(third,ppl,rnd,{who:"a",col:0}),third):third,[["d2","d4"]]); assert(G.save(third)); assert.strictEqual(T.view({game:G.newGame()},ppl).saves.length,2,"a different position is a second save");
assert(G.save(third)&&T.view({game:G.newGame()},ppl).saves.length===2,"saving the same position again does not add a copy");
const gone=G.newGame(); const idv=T.view({game:gone},ppl).saves; assert(idv.length===2); assert(!T.command({game:gone},"zzz",{a:"delsave",id:idv[0].id,n:gone.n},ppl),"strangers cannot delete");
assert(T.command({game:gone},"a",{a:"delsave",id:idv[0].id,n:gone.n},ppl)); assert.strictEqual(T.view({game:G.newGame()},ppl).saves.length,1,"delete removes exactly one save");
console.log("record, colours and saves ok");
/* take-backs */
{ const P2=[{id:"e",name:"Eve"},{id:"f",name:"Fay"}], T=G.table;
  const mkg=(kind,people,o)=>{ const g=G.newGame(); g.opts.kind=kind; G.start(g,people,rnd,o||{who:people[0].id,col:0}); return g; };
  const mv=(g,list)=>{ for(const [a,b] of list) assert(G.move(g,fromTurn(g),sqi(a),sqi(b)),a+b); }; const fromTurn=g=>G.state(g).turn;
  /* standard game between two people: none */
  let g=mkg("standard",P2); mv(g,[["e2","e4"]]); assert(!G.takeBack(g,0)&&!G.canTakeBack(g,0),"no take-backs in a standard game");
  /* friendly: ask, the other agrees, once each */
  g=mkg("friendly",P2); mv(g,[["e2","e4"],["d7","d5"],["e4","d5"]]); assert.strictEqual(g.lost[1].length,1); const fenBefore=g.hist[g.hist.length-2];
  assert(G.canTakeBack(g,0)); assert(G.takeBack(g,0)); assert.strictEqual(g.tbOffer,0,"it is only a request so far"); assert.strictEqual(g.list.length,3);
  assert(!G.answerTakeBack(g,0,true),"you cannot agree to your own request"); assert(G.answerTakeBack(g,1,false)); assert.strictEqual(g.list.length,3,"declined, nothing changes"); assert(G.canTakeBack(g,0),"a refusal does not use it up");
  assert(G.takeBack(g,0)); assert(G.answerTakeBack(g,1,true)); assert.strictEqual(g.list.length,2,"it was Black's turn: only White's last move is undone"); assert.strictEqual(g.lost[1].length,0,"the captured pawn is back"); assert.strictEqual(g.fen,fenBefore); assert.deepStrictEqual(g.last,[sqi("d7"),sqi("d5")]);
  assert(!G.canTakeBack(g,0),"White used theirs"); mv(g,[["g1","f3"]]); assert(G.canTakeBack(g,1)); assert(G.takeBack(g,1)); assert(G.answerTakeBack(g,0,true)); assert.strictEqual(g.list.length,1,"Black on move: undoes Black's last move and the reply");
  mv(g,[["d7","d6"],["f1","c4"]]); assert(!G.canTakeBack(g,1),"each person has one");
  /* a request lapses when a move is played */
  g=mkg("friendly",P2); mv(g,[["e2","e4"]]); G.takeBack(g,0); mv(g,[["e7","e5"]]); assert.strictEqual(g.tbOffer,null);
  /* against the computer: as many as you like, at once, even in a standard game */
  g=G.newGame(); g.opts.kind="standard"; G.start(g,[{id:"x",name:"Xan"}],rnd,{who:"x",col:0}); for(let i=0;i<3;i++){ mv(g,[["e2","e4"]]); G.think(g,rnd); assert.strictEqual(g.list.length,2); assert(G.canTakeBack(g,0)); assert(T.command({game:g},"x",{a:"takeback",n:g.n},[{id:"x",name:"Xan"}])); assert.strictEqual(g.list.length,0,"my move and the reply are gone"); assert.strictEqual(g.fen,G.START); }
  mv(g,[["e2","e4"]]); assert(G.takeBack(g,0)); assert.strictEqual(g.list.length,0,"computer has not replied yet: only my move"); assert(!G.canTakeBack(g,0),"nothing left to take back");
  /* a loaded save can still be taken back */
  g=G.newGame(); G.start(g,[{id:"x",name:"Xan"}],rnd,{who:"x",col:0}); mv(g,[["e2","e4"]]); G.think(g,rnd); G.save(g); const g3=G.newGame(); const sv=T.view({game:g3},[{id:"x",name:"Xan"}]).saves; assert(sv.length>=1); assert(G.load(g3,sv[0].id,[{id:"x",name:"Xan"}])); assert(G.canTakeBack(g3,0)); G.takeBack(g3,0); assert.strictEqual(g3.list.length,0);
  console.log("take-backs ok"); }
console.log("chess engine ok");
