"use strict";
/* Canasta engine: dealing, melds, take-the-pile rules, scoring, and whole games between computers. Run: node tests/canasta_engine_test.js */
require("../cards.js"); require("../packs/roadtrip/canasta.js");
const SUITS=["♠","♥","♦","♣"];
const G=Games.canasta, assert=require("assert");
const C=(r,s,i)=>({i,r,s}); let ids=1000; const card=(r,s="♠")=>C(r,s,ids++);
const mk=(n,cpus)=>{ const g=G.newGame(); g.opts.cpus=cpus; G.start(g,Array.from({length:n-cpus},(_,k)=>({id:"h"+k,name:"H"+k})).slice(0,4)); return g; };
const total=g=>g.stock.length+g.pile.length+g.p.reduce((s,p)=>s+p.hand.length,0)+g.teams.reduce((s,t)=>s+t.red.length+Object.values(t.melds).reduce((a,m)=>a+m.length,0),0);
// deal
for(const n of [2,3,4]){ const g=mk(n,n-1); assert.strictEqual(g.p.length,n); assert.strictEqual(total(g),108,"108 cards in "+n); const each=n===2?15:n===3?13:11; assert(g.p.every(p=>p.hand.length===each)); assert(g.p.every(p=>!p.hand.some(G.isRed3)),"red 3s laid"); assert.strictEqual(g.teams.length,n===4?2:n); }
{ const g=mk(4,3); assert.deepStrictEqual(g.tOf,[0,1,0,1]); }
// scenario helper: a clean table
const scene=(n=2)=>{ const g=mk(n,n-1); g.pile=[card("9","♦")]; g.frozen=false; g.turn=0; g.stage="play"; g.p[0].hand=[]; g.teams.forEach(t=>{ t.melds={}; t.melded=false; t.base=0; t.red=[]; }); g.phase="playing"; return g; };
const give=(g,seat,list)=>{ g.p[seat].hand=list.slice(); return list.map(c=>c.i); };
// first meld minimum, then a valid meld
{ const g=scene(); const h=[card("5"),card("5","♥"),card("5","♦"),card("K"),card("K","♥"),card("K","♦"),card("7"),card("8")]; give(g,0,h);
  assert(!G.meld(g,0,[{ids:[h[0].i,h[1].i,h[2].i]}]),"15 points is not 50"); assert(/50/.test(g.note));
  assert(!G.meld(g,0,[{ids:[h[0].i,h[1].i,h[2].i]},{ids:[h[3].i,h[4].i,h[5].i]}]),"15+30 is still under 50"); }
{ const g=scene(); const h=[card("K"),card("K","♥"),card("K","♦"),card("Q"),card("Q","♥"),card("Q","♦"),card("A"),card("A","♥"),card("A","♦"),card("7"),card("8")]; give(g,0,h);
  assert(G.meld(g,0,[{ids:h.slice(0,3).map(c=>c.i)},{ids:h.slice(3,6).map(c=>c.i)},{ids:h.slice(6,9).map(c=>c.i)}]),g.note); assert.strictEqual(g.teams[0].melded,true); assert.strictEqual(g.p[0].hand.length,2);
  assert(!G.discard(g,0,999999)); assert(G.discard(g,0,h[9].i)); assert.strictEqual(g.turn,1); assert.strictEqual(g.stage,"draw"); }
// wild rules: wilds may not outnumber naturals; no wild-only meld; max three wilds; no wild on a natural canasta
{ const g=scene(); g.teams[0].melded=true; const h=[card("9"),card("9","♥"),card("2"),card("2","♥"),card("JK","★"),card("4"),card("4","♥"),card("4","♦"),card("6")]; give(g,0,h);
  assert(!G.meld(g,0,[{ids:[h[0].i,h[2].i,h[3].i]}]),"two wilds one natural"); assert(/wild/i.test(g.note));
  assert(!G.meld(g,0,[{ids:[h[2].i,h[3].i,h[4].i]}]),"all wild"); assert(G.meld(g,0,[{ids:[h[0].i,h[1].i,h[2].i]}]),g.note); }
{ const g=scene(); g.teams[0].melded=true; const nat=["K","K","K","K","K","K","K"].map((r,k)=>card(r,SUITS[k%4])); g.teams[0].melds={K:nat}; const w=card("2"); give(g,0,[w,card("5"),card("6")]);
  assert(!G.meld(g,0,[{ids:[w.i],to:"K"}]),"no wild on natural canasta"); assert(/natural/i.test(g.note)); }
// taking the pile: frozen needs a natural pair; unfrozen can add to a meld; wilds and 3s on top block it
{ const g=scene(); g.phase="playing"; g.stage="draw"; g.teams[0].melded=true; g.teams[0].melds={9:[card("9"),card("9","♥"),card("9","♣")]}; g.pile=[card("J"),card("4"),card("9","♦")];
  give(g,0,[card("Q"),card("Q","♥"),card("5")]); assert(G.take(g,0,[],[]),g.note); assert.strictEqual(g.teams[0].melds[9].length,4); assert.strictEqual(g.p[0].hand.length,5); assert.strictEqual(g.stage,"play"); assert.strictEqual(g.pile.length,0); }
{ const g=scene(); g.stage="draw"; g.teams[0].melded=true; g.frozen=true; g.pile=[card("J"),card("Q","♦")]; const a=card("Q"),b=card("Q","♥"),w=card("2"); give(g,0,[a,b,w,card("5"),card("5","♥")]);
  assert(!G.take(g,0,[a.i,w.i],[]),"frozen: no wild"); assert(G.take(g,0,[a.i,b.i],[]),g.note); }
{ const g=scene(); g.stage="draw"; g.pile=[card("2")]; give(g,0,[card("2","♥"),card("5")]); assert(!G.take(g,0,[],[])); g.pile=[card("3")]; assert(!G.take(g,0,[],[])); }
{ const g=scene(); g.stage="draw"; g.pile=[card("Q","♦"),card("4")]; /* team has not melded: frozen for them; the 4 is on top */ give(g,0,[card("4","♥"),card("4","♣"),card("9")]); assert(!G.take(g,0,[g.p[0].hand[0].i,g.p[0].hand[1].i],[]),"4+4+4 is 15, needs 50"); }
// going out needs a canasta; red threes score; scoring arithmetic
{ const g=scene(); g.stage="play"; g.teams[0].melded=true; give(g,0,[card("5")]); assert(!G.discard(g,0,g.p[0].hand[0].i)); assert(/canasta/.test(g.note));
  g.teams[0].melds={K:Array.from({length:7},(_,k)=>card("K",SUITS[k%4]))}; g.teams[0].red=[card("3","♥"),card("3","♦")]; g.startMelded=true; g.p[1].hand=[card("A"),card("5")];
  assert(G.discard(g,0,g.p[0].hand[0].i)); assert.strictEqual(g.phase,"over"); const r=g.last.rows;
  assert.strictEqual(r[0].canasta,500); assert.strictEqual(r[0].meld,70); assert.strictEqual(r[0].red,200); assert.strictEqual(r[0].out,100); assert.strictEqual(r[1].left,-25); assert.strictEqual(r[0].gain,870); }
// concealed going out: 200
{ const g=scene(); g.stage="play"; g.startMelded=false; const k=Array.from({length:7},(_,j)=>card("K",SUITS[j%4])); give(g,0,k); assert(G.meld(g,0,[{ids:k.map(c=>c.i)}]),g.note); assert.strictEqual(g.phase,"over"); assert.strictEqual(g.last.rows[0].out,200); assert.strictEqual(g.last.rows[0].canasta,500); }
// computers play whole games without getting stuck, and the deck stays whole
let hands=0, turns=0;
for(let k=0;k<30;k++){ const n=2+k%3, g=G.newGame(); g.opts.cpus=n-1; g.opts.target=[1500,3000,5000][k%3]; G.start(g,[{id:"h",name:"H"}]); g.p[0].id="cpu0"; g.p[0].name="X"; if(n===2) g.opts.cpus=1;
  let guard=0; while(g.phase!=="done"){ if(++guard>40000) throw new Error("stuck "+g.phase+" "+g.stage+" seat "+g.turn+" stock "+g.stock.length); if(g.phase==="over"){ G.next(g); hands++; continue; }
    const before=total(g); if(!G.think(g)) throw new Error("no move "+g.stage+" seat "+g.turn+" note "+g.note+" hand "+g.p[g.turn].hand.map(c=>c.r+c.s)); turns++; assert.strictEqual(total(g),before===108?108:total(g)); if(g.phase==="playing") assert.strictEqual(total(g),108,"cards conserved"); }
  assert(g.teams.some(t=>t.score>=g.opts.target)); }
console.log("canasta engine ok: hands",hands,"turns",turns);
