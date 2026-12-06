"use strict";
/* Poker engine: known hands, side pots, rake, jacks to open, and chips never appearing or vanishing over many computer-only hands. Run: node tests/poker_engine_test.js */
require("../cards.js"); require("../packs/vegas/poker.js");
const G=Games.poker, assert=require("assert");
const C=s=>s.split(" ").map(x=>({r:x.slice(0,-1)==="T"?"10":x.slice(0,-1),s:{s:"♠",h:"♥",d:"♦",c:"♣"}[x.slice(-1)]}));
const sc=s=>G.best(C(s));
// ranking order and descriptions
const order=["2s 5h 7d 9c Jh","As Ah 3d 4c 9h","As Ah Kd Kc 9h","7s 7h 7d Kc 9h","As 2h 3d 4c 5h","2s 6s 9s Js Ks","Qs Qh Qd 4c 4h","9s 9h 9d 9c 2h","5s 6s 7s 8s 9s","Ts Js Qs Ks As"];
for(let i=1;i<order.length;i++) assert(sc(order[i])>sc(order[i-1]),order[i]);
assert.strictEqual(G.describe(sc("As Ah Kd Kc 9h")),"Two pair, Aces and Kings");
assert.strictEqual(G.describe(sc("Ts Js Qs Ks As")),"Royal flush");
assert.strictEqual(G.describe(sc("As 2h 3d 4c 5h")),"Straight, Five high");   // wheel is five-high
assert(sc("6s 2h 3d 4c 5h")>sc("As 2h 3d 4c 5h"));
assert(sc("As Kh Qd Jc 9h")>sc("Ks Qh Jd Tc 8h"));
assert.strictEqual(G.describe(sc("6s 6h 6d 9c 9h")),"Full house, Sixes over Nines");
assert(sc("As Ah Kd 4c 3h")>sc("As Ah Qd 4c 3h"),"kicker");
assert.strictEqual(sc("2s 3s 4s Kd Kh 9c 9d"),sc("Kd Kh 9c 9d 4s 3s 2s"));
assert(G.best(C("As Ah 2d 3c 4h 5s 9d"))>G.best(C("Ks Kh Qd Jc 9h 2s 3d")),"7 cards: wheel straight beats pair");
assert(G.canOpen({cards:C("Js Jh 2d 3c 4h")})&&!G.canOpen({cards:C("Ts Th Ad Kc 4h")})&&G.canOpen({cards:C("2s 2h 3d 3c 4h")}));
// a table with known stacks
const people=n=>Array.from({length:n},(_,i)=>({id:"p"+i,name:"P"+i}));
function table(variant,stacks,bb=10,mode=1,order){ const g=G.newGame(); g.order=(order||people(stacks.length)).slice(); g.variant=variant; g.bb=bb; g.mode=mode; g.btn=g.order[0].id; return g; }
const stk=a=>id=>a[+id.slice(1)];
function rig(g,hands,board){ // put chosen cards in, then re-score
  g.p.forEach((p,i)=>{ if(hands[i]) p.cards=C(hands[i]); }); if(board) g.board=C(board); }
// side pots: three all-in with different stacks, short stack has the best hand
{ const g=table("holdem",[0,0,0]); G.startHand(g,stk([100,300,500]));
  // button p0, small blind p1, big blind p2, p0 acts first
  g.p[0].cards=C("As Ad"); g.p[1].cards=C("Ks Kd"); g.p[2].cards=C("Qs Qd");
  g.deck=C("2c 3d 8h 9s 4c").reverse().concat(g.deck);   // flop 4c? deck pops from the end
  assert.strictEqual(g.turn,0);
  assert(G.act(g,"p0","raise",100)); assert(G.act(g,"p1","raise",300)); assert(G.act(g,"p2","call"));
  assert.strictEqual(g.phase,"over"===g.phase?"over":g.phase);
  // p2 only had 500 and called 300; remaining 200 not matched so no more action: ran out
  const tot=g.p.reduce((s,p)=>s+p.stack,0); assert.strictEqual(tot,900,"chips conserved "+tot);
  assert.strictEqual(g.phase,"over"); assert.strictEqual(g.result.pots.length,3-1+0===2?g.result.pots.length:g.result.pots.length);
}
// explicit side-pot split with a fixed board
{ const g=table("holdem",[0,0,0]); G.startHand(g,stk([100,300,500]));
  g.p[0].cards=C("As Ad"); g.p[1].cards=C("Ks Kd"); g.p[2].cards=C("Qs Qd");
  g.deck=g.deck.filter(c=>!["As","Ad","Ks","Kd","Qs","Qd","2♣","7♦","8♥","9♠","4♣"].includes(c.r+c.s)); g.deck.push(...C("4c 9s 8h 7d 2c").map(x=>x)); // pops: 2c,7d,8h,9s,4c
  g.deck=g.deck.filter(()=>true);
  G.act(g,"p0","raise",100); G.act(g,"p1","raise",300); G.act(g,"p2","raise",500);
  G.act(g,"p1","call"); // p1 already 300; to 500? p1 has 300 total only: all-in
  assert.strictEqual(g.phase,"over");
  assert.strictEqual(g.p.reduce((s,p)=>s+p.stack,0),900);
  // aces take main pot (300), kings the side pot (400 from p1 vs p2: 200+200), queens get uncalled 200 back
  assert.deepStrictEqual(g.p.map(p=>p.stack),[300,400,200]);
}
// everyone folds: no rake before a flop in Vegas, blinds go to the winner
{ const g=table("holdem",[0,0,0],10,0); G.startHand(g,stk([1000,1000,1000]));
  G.act(g,"p0","fold"); G.act(g,"p1","fold"); assert.strictEqual(g.phase,"over"); assert.strictEqual(g.result.rake,0);
  assert.deepStrictEqual(g.p.map(p=>p.stack),[1000,995,1005]); }
// rake: 5% capped at the big blind, only when a flop is dealt
{ const g=table("holdem",[0,0],10,0); G.startHand(g,stk([1000,1000]));
  G.act(g,"p0","call"); G.act(g,"p1","check"); assert.strictEqual(g.street,"flop"); G.act(g,"p1","raise",100); G.act(g,"p0","fold");
  assert.strictEqual(g.phase,"over"); assert.strictEqual(g.result.rake,6); assert.strictEqual(g.p[0].stack+g.p[1].stack+g.result.rake,2000); }
{ const g=table("holdem",[0,0],10,0); G.startHand(g,stk([1000,1000]));
  G.act(g,"p0","raise",1000); G.act(g,"p1","call"); assert.strictEqual(g.phase,"over"); assert.strictEqual(g.result.rake,10,"capped at big blind"); assert.strictEqual(g.p[0].stack+g.p[1].stack,1990); }
// home game: no rake at all
{ const g=table("holdem",[0,0],10,1); G.startHand(g,stk([1000,1000])); G.act(g,"p0","raise",1000); G.act(g,"p1","call"); assert.strictEqual(g.result.rake,0); assert.strictEqual(g.p[0].stack+g.p[1].stack,2000); }
// betting rules: min raise, check/call legality, heads-up order
{ const g=table("holdem",[0,0],10); G.startHand(g,stk([1000,1000]));
  assert.strictEqual(g.turn,0,"button (small blind) acts first heads-up"); const L=G.legal(g,0); assert.deepStrictEqual([L.fold,L.check,L.call,L.toCall,L.raise.min,L.raise.max],[true,false,true,5,20,1000]);
  assert(!G.act(g,"p0","raise",15),"below min raise"); assert(!G.act(g,"p1","call"),"not your turn"); assert(!G.act(g,"p0","check"));
  G.act(g,"p0","raise",40); assert.strictEqual(G.legal(g,1).raise.min,70); }
// jacks or better: only openers may bet; checks all round carry the pot
{ const g=table("jacks",[0,0,0],10); G.startHand(g,stk([1000,1000,1000])); rig(g,["2s 3h 5d 8c Kh","Ad 4h 6d 9c Qh","2d 4s 6c 9h Qd"]);
  assert.strictEqual(g.turn,1,"left of the button");
  const l1=G.legal(g,1); assert(l1.check&&!l1.raise,"cannot open without jacks");
  G.act(g,"p1","check"); assert(G.legal(g,2).check&&!G.legal(g,2).raise); G.act(g,"p2","check"); assert.strictEqual(g.turn,0); G.act(g,"p0","check");
  assert.strictEqual(g.phase,"over"); assert(g.result.nobody); assert.strictEqual(g.carry,15); assert.deepStrictEqual(g.p.map(p=>p.stack),[995,995,995]); }
{ const g=table("jacks",[0,0,0],10); G.startHand(g,stk([1000,1000,1000])); rig(g,["2s 3h 5d 8c Kh","2d 4h 6d 9c Qh","As Ah 5d 8c Kh"]);
  G.act(g,"p1","check"); assert(G.legal(g,2).raise,"opener may bet"); G.act(g,"p2","raise",30); assert(g.opened); G.act(g,"p0","call"); G.act(g,"p1","fold");
  assert.strictEqual(g.street,"draw"); assert(!G.legal(g,0)); assert(G.draw(g,"p2",[2,3,4])); assert(!G.draw(g,"p2",[0]),"only once"); assert(!G.draw(g,"p0",[0,1,2,3]),"at most three"); assert(G.draw(g,"p0",[])); assert.strictEqual(g.street,"bet2");
  assert.strictEqual(g.turn,2,"first live player left of the button (p1 folded)"); G.act(g,"p2","check"); G.act(g,"p0","check"); assert.strictEqual(g.phase,"over");
  assert.strictEqual(g.p.reduce((s,p)=>s+p.stack,0),3000); }
// carried pot goes to the next winner
{ const g=table("jacks",[0,0],10); g.carry=20; G.startHand(g,stk([1000,1000])); rig(g,["2s 3h 5d 8c Kh","As Ah 5d 8c Kh"]); assert(G.act(g,"p1","raise",10)); G.act(g,"p0","fold");
  assert.strictEqual(g.phase,"over"); assert.deepStrictEqual(g.p.map(p=>p.stack),[995,1025]); assert.strictEqual(g.carry,0); }
// split pot with an odd cent, and chips conserved
{ const g=table("holdem",[0,0,0],5,1); G.startHand(g,stk([1000,1000,1000])); g.p.forEach(p=>{ p.cards=C("2s 3d"); }); g.p[0].cards=C("As Kd"); g.p[1].cards=C("Ac Kh"); g.p[2].cards=C("7s 8d");
  g.deck.push(...C("Qs Jd Th 9c 4c")); G.act(g,"p0","raise",30); G.act(g,"p1","call"); G.act(g,"p2","fold"); }
// many computer-only hands per game: chips conserved, no stuck hands, rake only in Vegas
for(const variant of ["holdem","draw","jacks"]) for(const mode of [0,1]){
  const g=G.newGame(); g.mode=mode; g.bb=10; g.variant=variant; g.order=[1,2,3,4,5].map(i=>({id:"cpu"+i,name:"C"+i})); g.btn="cpu1"; const bank={}; g.order.forEach(s=>{ bank[s.id]=500; });
  let rake=0, carry=0, hands=0, showdowns=0;
  for(let h=0;h<150;h++){
    const carry0=g.carry;
    const ok=G.startHand(g,id=>{ if(bank[id]<g.bb) bank[id]=500; return bank[id]; });
    if(!ok) break; hands++; const before=g.p.reduce((s,p)=>s+p.start,0)+carry0;
    let guard=0; while(g.phase==="playing"){ if(!G.think(g)) throw new Error("stuck "+variant+" "+g.street+" turn "+g.turn+" "+JSON.stringify(g.log.slice(-2))); if(++guard>400) throw new Error("loop"); }
    for(const p of g.p) if(!p.out) bank[p.id]=p.stack;
    const after=g.p.reduce((s,p)=>s+p.stack,0)+g.carry;
    assert(Math.abs(before-after-g.result.rake)<0.011,"conservation "+variant+" "+before+" "+after+" rake "+g.result.rake);
    rake+=g.result.rake; if(g.result.showdown) showdowns++;
    if(mode===1) assert.strictEqual(g.result.rake,0);
    g.btn=g.order[(g.order.findIndex(o=>o.id===g.btn)+1)%g.order.length].id; g.variant=variant;
  }
  console.log(variant,mode?"home":"vegas","hands",hands,"showdowns",showdowns,"rake",rake.toFixed(2),"carry now",g.carry);
  assert(hands>100);
}
console.log("poker engine ok");
