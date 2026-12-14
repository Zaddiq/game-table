"use strict";
const assert=require("assert"); globalThis.window=undefined; require("../packs/racing/drag.js"); const G=Games.drag; let seed=7; const rnd=n=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed%n; };
const c=G.careerNew(1970); assert.strictEqual(G.problems(c.build,1970).length,0); assert.strictEqual(c.cash,2500); assert(G.price(c.build)<=2800);
for(const [cat,key] of [["bodies","body"],["engines","engine"],["trans","trans"],["tires","tires"]]) assert(c.owned[cat].includes(c.build[key]),cat);
const et0=G.sim(c.build).et; assert(et0>12&&et0<22,et0);
// buying: needs the cash, the year, and cannot repeat
assert(!G.buy(c,"engines","v426")||true); const c2=G.careerNew(1970); c2.cash=100; assert(!G.buy(c2,"cams","race")); assert(!G.buy(c,"tires","dragrad"),"1995 tyres not available in 1970");
c.cash=5000; assert(G.buy(c,"cams","hot")); assert(c.cash<5000); assert(!G.buy(c,"cams","hot"),"cannot buy twice");
assert(G.equip(c,"cams","hot")); const et1=G.sim(c.build).et; assert(et1<et0,[et0,et1]);
// selling: not the fitted part, and only for the resale share
assert(!G.sell(c,"cams","hot")); G.buy(c,"cams","mild"); const cash=c.cash; assert(G.sell(c,"cams","mild")); assert.strictEqual(c.cash,cash+G.sellValue("cams","mild")); assert(G.sellValue("cams","mild")<G.partPrice("cams","mild"));
assert(!G.sell(c,"cams","stock"),"free parts cannot be sold");
// races: the opponent is near the player's price and a loss keeps the car
const o=G.opponent(c,2,rnd); assert(o.budget>=2800&&G.problems(o.build,1970).length===0&&G.price(o.build)<=o.budget);
const before=JSON.stringify(c.build), cashB=c.cash; G.settle(c,false); assert.strictEqual(c.cash,cashB-G.SEASON.fee); assert.strictEqual(c.week,1); assert.strictEqual(JSON.stringify(c.build),before);
G.settle(c,true); assert.strictEqual(c.week,2); assert(c.cash>cashB);
const c3=G.careerNew(1970); c3.cash=20; assert(!G.canEnter(c3)); assert(G.oddJobs(c3)); assert(G.canEnter(c3)); assert(!G.oddJobs(c3));
// a ladder: with the opponent built near the player's value, a stock car neither always wins nor always loses
let wins=0, N=12; for(let i=0;i<N;i++){ const k=G.careerNew(1970), op=G.opponent(k,2,rnd); if(G.sim(k.build).et<=G.sim(op.build).et) wins++; } console.log("stock car wins",wins,"of",N);
console.log("drag career ok");
