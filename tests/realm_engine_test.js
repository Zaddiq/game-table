"use strict";
/* Realmwar engine: the map, dealing, reinforcements, dice, conquest, fortify, cards, elimination and whole computer games. Run: node tests/realm_engine_test.js */
require("../cards.js"); require("../packs/strategy/realm.js");
const G=Games.realm, A=require("assert"), rnd=n=>Cards.randInt(n);
// the map: 30 territories, symmetric links, connected, 6 regions of 5
A.strictEqual(G.TERR.length,30); for(let r=0;r<6;r++) A.strictEqual(G.REG.filter(x=>x===r).length,5);
G.NB.forEach((l,a)=>{ A(l.length>=2); for(const b of l) A(G.NB[b].includes(a)); });
{ const seen=new Set([0]), st=[0]; while(st.length){ const x=st.pop(); for(const y of G.NB[x]) if(!seen.has(y)){ seen.add(y); st.push(y); } } A.strictEqual(seen.size,30); }
// set values
A.deepStrictEqual([0,1,2,3,4,5,6,7].map(G.setValue),[4,6,8,10,12,15,20,25]);
// dealing for 3: 35 armies each, all territories owned
{ const g=G.newGame(); A(G.start(g,[{id:"a",name:"Ann"}],rnd)); A.strictEqual(g.seats.length,3); A.strictEqual(g.phase,"place");
  for(let p=0;p<3;p++) A.strictEqual(g.owner.filter(o=>o===p).length,10);
  A(g.owner.every(o=>o>=0)); A.strictEqual(g.armies.reduce((a,b)=>a+b),30);
  // place everything by computer logic for others and by hand for seat 0
  let guard=0; while(g.phase==="place"){ A(++guard<500); const s=g.turn; if(s===0){ const t=G.owned(g,0)[0]; A(G.place(g,0,t,g.pool)); } else A(G.think(g,rnd)); }
  A.strictEqual(g.phase,"playing"); A.strictEqual(g.armies.reduce((a,b)=>a+b),105); A.strictEqual(g.stage,"reinforce"); A.strictEqual(g.pool,G.baseArmies(g,0)); }
// a controlled fight
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); g.opts.players="2"; g.phase="playing"; g.turn=0; g.stage="attack"; g.pool=0;
  g.owner.fill(1); g.armies.fill(1); g.owner[0]=0; g.armies[0]=10; g.owner[1]=1; g.armies[1]=1; g.owner[2]=0; g.armies[2]=1; g.owner[3]=0; g.armies[3]=1;
  A(!G.attack(g,0,0,3,3,rnd),"not adjacent"); A(!G.attack(g,0,0,2,3,rnd),"own territory"); A(!G.attack(g,2,0,1,3,rnd)); A(!G.attack(g,0,2,1,3,rnd),"needs 2 armies");
  const before=g.armies[0]; A(G.attack(g,0,0,1,3,rnd)); A.strictEqual(g.armies[0]+g.roll.al,before); 
  if(g.armies[1]<=0){ A(g.conq); A(!G.endAttack(g,0),"must move in"); A(!G.occupy(g,0,100)); A(G.occupy(g,0,g.conq.min)); A.strictEqual(g.owner[1],0); A(g.armies[1]>=1); }
  else A(G.blitz(g,0,0,1,rnd)); }
// forced win: 3 dice against 1 army until it falls, region bonus, elimination takes cards, card awarded at end of turn
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); g.seats=["a","b"]; g.names=["A","B"]; g.alive=[true,true]; g.hands=[[3,4],[0]];
  g.owner.fill(0); g.armies.fill(1); g.owner[29]=1; g.armies[29]=1; g.armies[27]=30; g.phase="playing"; g.turn=0; g.stage="attack"; g.pool=0;
  let n=0; while(!g.conq&&g.phase==="playing"&&n++<50) G.attack(g,0,27,29,3,rnd);
  A.strictEqual(g.phase,"done"); A.strictEqual(g.winner,0); A.strictEqual(g.hands[0].length,3,"took the cards"); }
// bonus and reinforcements
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); g.owner.fill(1); for(let t=0;t<5;t++) g.owner[t]=0; A.strictEqual(G.regionBonus(g,0),3); A.strictEqual(G.baseArmies(g,0),6); }
// cards: trade needs a set; endTurn gives a card after a conquest; 5 cards force a trade
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); g.phase="playing"; g.turn=0; g.stage="reinforce"; g.pool=3; g.hands=[[0,3,6,1,2],[]]; g.owner.fill(1); g.owner[0]=0; g.owner[3]=0;
  A(!G.place(g,0,0,1),"must trade first"); A(!G.trade(g,0,[0,3,1]),"not a set"); A(G.trade(g,0,[0,3,6])); A.strictEqual(g.pool,3+4); A.strictEqual(g.hands[0].length,2); A.strictEqual(g.armies[0],3,"+2 on a matching territory");
  A(G.place(g,0,0,7)); A.strictEqual(g.stage,"attack"); g.conquered=true; const before=g.hands[0].length; A(G.endTurn(g,0)); A.strictEqual(g.hands[0].length,before+1); }
// fortify: connected only, once
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"},{id:"b",name:"B"}],rnd); g.phase="playing"; g.turn=0; g.stage="fortify"; g.owner.fill(1); g.armies.fill(1);
  for(const t of [0,1,2]) g.owner[t]=0; g.armies[0]=5; A(!G.fortify(g,0,0,10,2),"not connected"); A(!G.fortify(g,0,0,1,5),"leave one"); A(G.fortify(g,0,0,1,4)); A.strictEqual(g.armies[1],5); A.strictEqual(g.turn,1); }
// whole computer games finish, armies stay positive, nobody loses territories to nowhere
let w=[0,0,0,0], rounds=0, draws=0;
for(const pl of ["2","3","4","3","4","2"]) for(let k=0;k<3;k++){ const g=G.newGame(); g.opts.players=pl; G.start(g,[{id:"x",name:"X"}],rnd); g.seats=g.seats.map((s,i)=>"cpu"+i); let guard=0;
  while(g.phase!=="done"){ if(++guard>12000||g.round>250){ draws++; break; } A(G.think(g,rnd),"stuck "+g.phase+" "+g.stage+" "+g.turn);
    for(let t=0;t<30;t++) A(g.armies[t]>=0&&g.owner[t]>=0&&(g.armies[t]>=1||g.conq),"bad army "+t); }
  if(g.phase==="done"){ w[g.winner]++; rounds+=g.round; } }
console.log("wins",w.join(","),"draws/timeouts",draws,"average rounds",Math.round(rounds/Math.max(1,18-draws)));
console.log("realm engine ok");
// wild cards: a wild plus any two cards is a set; the deck has 32 cards
{ const g=G.newGame(); G.start(g,[{id:"a",name:"A"}],rnd); A.strictEqual(g.deck.length,32);
  g.phase="playing"; g.turn=0; g.stage="reinforce"; g.pool=3; g.hands=[[0,1,30],[],[]]; A.deepStrictEqual(G.findSet(g.hands[0]).sort((a,b)=>a-b),[0,1,30]); A(G.trade(g,0,[0,1,30])); A.strictEqual(G.findSet([0,3,6,30]).includes(30),false,"prefers no wild"); }
console.log("wild cards ok");
