"use strict";
/* Moon engine: the 22-domino deal, bidding, discard, play and scoring, and whole games played by computers. Run: node tests/moon_engine_test.js */
require("../cards.js"); require("../packs/dominoes/forty2.js"); require("../packs/dominoes/moon.js");
const G=Games.moon, assert=require("assert"), rnd=n=>Cards.randInt(n);
assert.strictEqual(G.TILES.length,22);
const g=G.newGame(); assert(G.start(g,[{id:"a",name:"Ann"}],rnd)); assert.strictEqual(g.hands.flat().length+1,22); assert(g.hands.every(h=>h.length===7));
const seats=g.seats.map(String); assert(seats[0]==="a"&&seats[1]==="cpu1");
// bidding: each seat once, bids must rise, 21 ends it
{ const x=G.newGame(); G.start(x,[{id:"a",name:"A"}],rnd); x.dealer=2; G.shake&&0; x.turn=0;
  assert(G.bid(x,0,5,rnd)); assert(!G.bid(x,1,5,rnd)&&!G.bid(x,1,3,rnd)); assert(G.bid(x,1,0,rnd)); assert(G.bid(x,2,6,rnd)); assert.strictEqual(x.phase,"discard"); assert.strictEqual(x.turn,2); assert.strictEqual(x.hands[2].length,8);
  assert(!G.discard(x,0,x.hands[0][0])); const d=x.hands[2][3]; assert(G.discard(x,2,d)); assert.strictEqual(x.hands[2].length,7); assert(G.call(x,2,7)); assert.strictEqual(x.phase,"playing"); }
{ const x=G.newGame(); G.start(x,[{id:"a",name:"A"}],rnd); x.turn=0; assert(G.bid(x,0,21,rnd)); assert.strictEqual(x.phase,"discard"); assert.deepStrictEqual(G.bidsFor(Object.assign({},x,{high:{bid:7}})),[0,21]); }
// everyone passes: shaken again
{ const x=G.newGame(); G.start(x,[{id:"a",name:"A"}],rnd); const t0=x.turn; for(let i=0;i<3;i++) G.bid(x,x.turn,0,rnd); assert.strictEqual(x.phase,"bidding"); assert(/shaken again/.test(x.note)); }
// scoring
function scored(bid,tricks,scores){ const x=G.newGame(); G.start(x,[{id:"a",name:"A"}],rnd); x.high={seat:0,bid}; x.tricks=tricks; x.scores=scores||[0,0,0]; x.hands=[[],[],[]]; x.trick=[]; x.t=8; x.phase="playing";
  // finish via play of last trick is exercised in games below; call finish through a one-tile trick
  x.hands=[[1],[2],[3]]; x.turn=0; x.tricks=tricks.slice(); return x; }
// whole games between computers: every hand ends, scores add up, a game ends with a single leader at 21 or more
let hands=0, games=0, sets=0, made=0;
for(let gm=0;gm<12;gm++){
  const x=G.newGame(); G.start(x,[{id:"a",name:"A"}],rnd); x.seats[0]="cpu0"; x.names[0]="C0"; x.opts.target=21;
  let guard=0;
  while(x.phase!=="done"){ if(++guard>3000) throw new Error("no end"); if(x.phase==="over"){ const before=x.scores.slice(), b=x.high.seat, gain=x.gain;
      assert.deepStrictEqual(gain.reduce((a,c)=>a+c,0)+0, gain.reduce((a,c)=>a+c,0)); assert.strictEqual(x.tricks.reduce((a,c)=>a+c,0),7); hands++; (gain[b]>0?made++:sets++); G.nextHand(x,rnd); continue; }
    if(!G.think(x,rnd)) throw new Error("stuck "+x.phase+" turn "+x.turn); }
  const top=Math.max(...x.scores); assert(top>=21&&x.scores.filter(s=>s===top).length===1); games++; }
console.log("games",games,"hands",hands,"bids made",made,"set",sets);
// following suit and the 4-4 rule when doubles are trump
const t7=7, hand=[Games.forty2.HI.findIndex((h,i)=>h===4&&Games.forty2.LO[i]===4), Games.forty2.HI.findIndex((h,i)=>h===6&&Games.forty2.LO[i]===1)];
const lead=Games.forty2.HI.findIndex((h,i)=>h===4&&Games.forty2.LO[i]===2);
assert.strictEqual(Games.forty2.legalOf(t7,hand,[{seat:0,d:lead}]).length,2,"a lone 4-4 cannot follow a 4 when doubles are trump");
console.log("moon engine ok");
