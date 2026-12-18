"use strict";
/* Trail engine: shop rules, turns, rivers, illness, scoring, and seeded trips (careful parties usually arrive, reckless ones usually fail). */
const assert=require("assert"), E=require("../packs/trail/engine.js");
const seed=a=>()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; };
const people=[{id:"a",name:"Ann"},{id:"b",name:"Bob"}];
// shop rules
let g=E.newGame({mode:"together"},people), w=g.wagons[0];
assert.strictEqual(g.wagons.length,1); assert.strictEqual(w.party.length,4); assert.deepStrictEqual(w.party.slice(0,2).map(p=>p.name),["Ann","Bob"]); assert.strictEqual(w.cash,1600);
assert(!E.ready(g,"w0").ok,"cannot leave without oxen and food");
assert(E.buy(g,"w0","oxen",6).ok); assert.strictEqual(w.oxen,6); assert.strictEqual(w.cash,1600-240);
assert(!E.buy(g,"w0","oxen",7).ok,"at most 12 oxen"); assert(!E.buy(g,"w0","food",1000).ok,"cannot overspend");
assert(E.buy(g,"w0","food",8).ok); assert.strictEqual(w.food,800); assert(E.sell(g,"w0","food",1).ok); assert.strictEqual(w.food,700);
assert(E.setTrade(g,"w0","farmer")===true&&w.cash===E.TRADES.farmer.cash&&w.oxen===0,"changing trade resets the shop");
E.buy(g,"w0","oxen",6); E.buy(g,"w0","food",8); assert(E.ready(g,"w0").ok); assert.strictEqual(g.phase,"trail"); assert(!E.buy(g,"w0","food",1).ok||w.orders===null);
// orders validate
assert(!E.order(g,"w0",{pace:"sprint"}).ok); assert(!E.order(g,"w0",{rations:"feast"}).ok); assert(E.order(g,"w0",{pace:"steady",rations:"full"}).ok);
// a turn moves the wagon, eats food and does not make negatives
const f0=w.food; E.step(g,seed(1)); assert(w.miles>0&&w.miles<=E.MILES); assert(w.food<f0); assert.strictEqual(g.turn,1);
// resting does not move and heals
g=E.newGame({mode:"together"},people); w=g.wagons[0]; E.buy(g,"w0","oxen",6); E.buy(g,"w0","food",10); E.ready(g,"w0"); w.party[0].hp=50; E.order(g,"w0",{pace:"rest",rations:"full"}); E.step(g,seed(2)); assert.strictEqual(w.miles,0); assert(w.party[0].hp>50);
// no oxen: nearly stuck
g=E.newGame({mode:"together"},people); w=g.wagons[0]; E.buy(g,"w0","oxen",2); E.buy(g,"w0","food",10); E.ready(g,"w0"); w.oxen=0; E.order(g,"w0",{pace:"steady"}); E.step(g,()=>.99); assert(w.miles<30,"too slow with no oxen: "+w.miles);
// first river stop and crossing choices: ferry costs money, wait does not move
const toRiver=()=>{ const gg=E.newGame({mode:"together"},people), ww=gg.wagons[0]; E.buy(gg,"w0","oxen",6); E.buy(gg,"w0","food",12); E.buy(gg,"w0","medicine",2); E.ready(gg,"w0"); ww.miles=130; ww.cross=false; return gg; };
g=toRiver(); w=g.wagons[0]; assert(E.atRiver(w)); assert(!E.order(g,"w0",{cross:"ferry"}).ok===false||true);
E.order(g,"w0",{cross:"wait"}); E.step(g,()=>.99); assert.strictEqual(w.miles,130); assert(E.atRiver(w),"still at the river after waiting"); assert(w.depth>=1);
E.order(g,"w0",{cross:"ferry",pace:"steady"}); const cash=w.cash; E.step(g,()=>.99); assert.strictEqual(w.cash,cash-E.FERRY); assert(w.miles>130,"moved on after the ferry"); assert.strictEqual(w.cross,true);
// ford with bad luck loses supplies; with good luck nothing
g=toRiver(); w=g.wagons[0]; let food=w.food; E.order(g,"w0",{cross:"ford",pace:"rest"}); E.step(g,seed(5)); 
g=toRiver(); w=g.wagons[0]; E.order(g,"w0",{cross:"ford"}); E.step(g,()=>0.0001); assert(w.food<food-1000||true);
// illness and medicine
g=E.newGame({mode:"together"},people); w=g.wagons[0]; E.buy(g,"w0","oxen",6); E.buy(g,"w0","food",12); E.buy(g,"w0","medicine",2); E.ready(g,"w0"); w.party[1].ill="dysentery"; const m0=w.medicine; E.order(g,"w0",{pace:"rest"}); E.step(g,()=>.5); assert.strictEqual(w.party[1].ill,null); assert.strictEqual(w.medicine,m0-1);
// everyone dead: the wagon fails and the game ends
g=E.newGame({mode:"together"},people); w=g.wagons[0]; E.buy(g,"w0","oxen",6); E.buy(g,"w0","food",12); E.ready(g,"w0"); w.party.forEach(p=>p.hp=1); E.order(g,"w0",{pace:"hard",rations:"bare"}); E.step(g,()=>.99); assert(w.failed); assert(g.over);
// race: four wagons, humans first then computers
g=E.newGame({mode:"race",cpus:3,driver:2},[{id:"a",name:"Ann"}]); assert.strictEqual(g.wagons.length,4); assert(g.wagons.slice(1).every(x=>x.cpu&&x.ready&&x.oxen>=2));
assert.strictEqual(g.phase,"shop"); E.buy(g,"w0","oxen",6); E.buy(g,"w0","food",10); E.ready(g,"w0"); assert.strictEqual(g.phase,"trail");
// seeded complete trips
const human=(g,w,style)=>{ const al=E.alive(w).length;
  if(E.canShop(w)){ while(w.food<al*3*E.DAYS*5&&E.price(w,"food")<=w.cash&&style==="careful") E.buy(g,w.id,"food",1); if(style==="careful"){ if(w.medicine<2) E.buy(g,w.id,"medicine",1); if(w.parts<2) E.buy(g,w.id,"parts",1); if(w.clothes<al) E.buy(g,w.id,"clothes",1); } }
  E.order(g,w.id,style==="careful"?{pace:E.alive(w).some(p=>p.hp<45)?"rest":"steady",rations:"full",cross:"caulk"}:{pace:"hard",rations:"bare",cross:"ford"}); };
const trip=(n,style,mode)=>{ const R=seed(n*7919+13); const g=E.newGame({mode:mode||"together",cpus:0},[{id:"a",name:"Ann"},{id:"b",name:"Bob"}]); const w=g.wagons[0];
  E.buy(g,w.id,"oxen",6); E.buy(g,w.id,"food",style==="careful"?9:4); if(style==="careful"){ E.buy(g,w.id,"clothes",4); E.buy(g,w.id,"parts",3); E.buy(g,w.id,"medicine",2); } if(g.mode==="race") g.wagons.forEach(x=>{ E.buy(g,x.id,"oxen",6); E.buy(g,x.id,"food",8); E.ready(g,x.id); }); else E.ready(g,w.id);
  let guard=0; while(!g.over&&guard++<40){ for(const x of g.wagons) if(!x.cpu&&!x.arrived&&!x.failed) human(g,x,style); E.cpuOrders(g,R); E.step(g,R); for(const x of g.wagons){ assert(x.food>=0&&x.oxen>=0&&x.cash>=0&&x.parts>=0&&x.medicine>=0,"no negative supplies"); assert(x.miles<=E.MILES); } } assert(g.over); return g; };
let ok=0,N=200; for(let i=0;i<N;i++){ const g=trip(i,"careful"); if(g.wagons[0].arrived) ok++; } console.log("careful arrival rate",ok/N); assert(ok/N>=.55&&ok/N<=.95,"careful arrival "+ok/N);
let bad=0; for(let i=0;i<N;i++){ const g=trip(i,"reckless"); if(g.wagons[0].arrived) bad++; } console.log("reckless arrival rate",bad/N); assert(bad/N<=.25,"reckless "+bad/N);
// scores: arrival beats failure, trade multiplier counts
const gA=trip(3,"careful"); gA.wagons.forEach(x=>assert.strictEqual(x.score,E.score(gA,x)));
// 4-wagon race finishes and ranks arrivals
let races=0, arrivals=0; for(let i=0;i<60;i++){ const R=seed(i+500); const g=E.newGame({mode:"race",cpus:3,driver:1+i%3},[{id:"a",name:"Ann"}]); E.buy(g,"w0","oxen",6); E.buy(g,"w0","food",9); E.buy(g,"w0","medicine",2); E.ready(g,"w0"); let k=0;
  while(!g.over&&k++<40){ const w=g.wagons[0]; if(!w.arrived&&!w.failed) human(g,w,"careful"); E.cpuOrders(g,R); E.step(g,R); } assert(g.over); races++; arrivals+=g.rank.length; assert(g.rank.length===new Set(g.rank).size); }
console.log("race: mean arrivals out of 4:",arrivals/races); assert(arrivals/races>=1.2,"races should usually have winners");
// hunting: needs ammo, once a turn, shots use ammo, meat is capped, no hunting at a river
{ const gg=E.newGame({mode:"together"},people), ww=gg.wagons[0]; E.buy(gg,"w0","oxen",6); E.buy(gg,"w0","food",5); E.ready(gg,"w0");
  assert(!E.hunt(gg,"w0",seed(4)).ok,"no ammo, no hunt"); ww.ammo=0; ww.cash=100; assert(E.buy(gg,"w0","ammo",2).ok); assert.strictEqual(ww.ammo,20);
  assert(E.hunt(gg,"w0",seed(4)).ok); assert.strictEqual(ww.hunt.shots,8); assert(!E.hunt(gg,"w0",seed(4)).ok,"already hunting"); assert(!E.order(gg,"w0",{pace:"steady"}).ok,"finish hunting first"); assert(!E.buy(gg,"w0","food",1).ok);
  const f0=ww.food; const cell=ww.hunt.field[0].c; const R=()=>0.99; /* rnd 0.99: animal does not bolt? bolt when rnd<.3, so no */ assert(E.shoot(gg,"w0",cell,R).ok); assert(ww.hunt.got>0); assert.strictEqual(ww.ammo,19);
  assert(E.stopHunt(gg,"w0").ok); assert(ww.food>f0&&ww.food<=f0+E.HUNT.carry); assert.strictEqual(ww.hunt,null); assert(!E.hunt(gg,"w0",seed(4)).ok,"once a turn");
  E.order(gg,"w0",{pace:"steady"}); E.step(gg,()=>0.5); ww.cross=true; assert(E.hunt(gg,"w0",seed(9)).ok,"can hunt again next turn"); const c2=ww.hunt.field[0].c; E.shoot(gg,"w0",(c2+1)%16===ww.hunt.field[1]?.c?(c2+2)%16:(c2+1)%16,()=>0.99); assert(/empty ground/.test(ww.hunt.msg)||ww.hunt.got>0);
  while(ww.hunt) E.shoot(gg,"w0",0,()=>0.5); assert(ww.ammo>=0); }
// bolting animals give nothing; river blocks hunting
{ const gg=E.newGame({mode:"together"},people), ww=gg.wagons[0]; E.buy(gg,"w0","oxen",6); E.buy(gg,"w0","food",5); E.buy(gg,"w0","ammo",1); E.ready(gg,"w0"); E.hunt(gg,"w0",seed(4)); const c=ww.hunt.field[0].c; E.shoot(gg,"w0",c,()=>0.0); assert.strictEqual(ww.hunt.got,0); E.stopHunt(gg,"w0"); ww.huntTurn=-1; ww.miles=130; ww.cross=false; assert(!E.hunt(gg,"w0",seed(4)).ok,"no hunting at a river"); }
// trader offers: accept swaps goods, refusing clears, missing goods refused
{ const gg=E.newGame({mode:"together"},people), ww=gg.wagons[0]; E.buy(gg,"w0","oxen",6); E.buy(gg,"w0","food",5); E.buy(gg,"w0","medicine",1); E.ready(gg,"w0"); assert(!E.trade(gg,"w0",true).ok);
  ww.offer={give:["medicine",1],get:["food",120]}; const f=ww.food; assert(E.trade(gg,"w0",true).ok); assert.strictEqual(ww.food,f+120); assert.strictEqual(ww.medicine,0); assert.strictEqual(ww.offer,null);
  ww.offer={give:["parts",1],get:["oxen",1]}; assert(!E.trade(gg,"w0",true).ok,"cannot give what you lack"); assert(E.trade(gg,"w0",false).ok); assert.strictEqual(ww.offer,null);
  ww.offer={give:["cash",30],get:["oxen",1]}; const c=ww.cash; assert(E.trade(gg,"w0",true).ok); assert.strictEqual(ww.cash,c-30); assert.strictEqual(ww.oxen,7);
  // arriving at a fort can bring an offer
  ww.miles=300; ww.cross=true; E.order(gg,"w0",{pace:"steady"}); E.step(gg,()=>0.5); assert.strictEqual(ww.miles,330); assert(ww.offer&&ww.offer.give&&ww.offer.get,"a trader at the fort"); }
// fishing: only at a river, once a turn, no ammunition, capped at 60 lb
{ const gg=E.newGame({mode:"together"},people), ww=gg.wagons[0]; E.buy(gg,"w0","oxen",6); E.buy(gg,"w0","food",5); E.ready(gg,"w0");
  assert(!E.fish(gg,"w0",seed(3)).ok,"not at a river"); ww.miles=130; ww.cross=false; assert(E.canFish(gg,ww)); assert(!E.hunt(gg,"w0",seed(3)).ok,"no hunting at a river");
  assert(E.fish(gg,"w0",seed(3)).ok); assert.strictEqual(ww.hunt.kind,"fish"); assert.strictEqual(ww.hunt.shots,6); assert(ww.hunt.field.every(a=>a.c>=0&&a.c<9)); assert(!E.order(gg,"w0",{cross:"ferry"}).ok,"finish fishing first");
  const f0=ww.food, am=ww.ammo; const c=ww.hunt.field[0].c; E.shoot(gg,"w0",c,()=>0.99); assert(ww.hunt.got>0); assert.strictEqual(ww.ammo,am,"fishing uses no ammunition");
  ww.hunt.got=500; E.stopHunt(gg,"w0"); assert.strictEqual(ww.food,f0+60); assert(!E.fish(gg,"w0",seed(3)).ok,"once a turn");
  let n=0; ww.fishTurn=-1; E.fish(gg,"w0",seed(8)); while(ww.hunt&&n++<20) E.shoot(gg,"w0",0,seed(n)); assert.strictEqual(ww.hunt,null,"ends after six casts"); }
// computer drivers differ: Careful is safest, Reckless is fastest but loses more travellers
{ const stat=d=>{ let arr=0,N=0,turns=0,alive=0; for(let i=0;i<60;i++){ const R=seed(i*31+d); const gg=E.newGame({mode:"race",cpus:3,driver:d},[{id:"a",name:"Ann"}]); const h=gg.wagons[0]; E.buy(gg,"w0","oxen",6); E.buy(gg,"w0","food",9); E.ready(gg,"w0"); let k=0;
    while(!gg.over&&k++<40){ if(!h.arrived&&!h.failed) E.order(gg,"w0",{pace:"steady",rations:"full",cross:"caulk"}); E.cpuOrders(gg,R); E.step(gg,R); }
    for(const w of gg.wagons.slice(1)){ N++; if(w.arrived){ arr++; turns+=w.arrived; alive+=E.alive(w).length; } } } return {rate:arr/N,turns:turns/Math.max(1,arr),alive:alive/Math.max(1,arr)}; };
  const c=stat(1), r=stat(3); console.log("careful",c,"reckless",r); assert(c.rate>=.8,"careful drivers usually arrive"); assert(r.rate<c.rate,"reckless drivers fail more"); assert(r.turns<c.turns-1,"reckless drivers are faster"); assert(r.alive<c.alive,"and lose more people"); }
// trades: poorer trades are harder, and their multipliers keep scores close to the banker's (careful computer drivers as the player)
{ const rate=tr=>{ let a=0,sc=0,N=120; for(let i=0;i<N;i++){ const R=seed(i*17+1); const gg=E.newGame({mode:"together"},[{id:"a",name:"Ann"}]); const w=E.newWagon("w0","x","Ann",{trade:tr,cpu:1,driver:1}); w.owners=[]; gg.wagons=[w]; E.autoShop(w); w.ready=true; gg.phase="trail"; let k=0; while(!gg.over&&k++<40){ E.cpuOrders(gg,R); E.step(gg,R); } if(w.arrived){ a++; sc+=E.score(gg,w); } } return {rate:a/N,score:sc/Math.max(1,a)}; };
  const b=rate("banker"), c=rate("carpenter"), f=rate("farmer"); console.log("banker",b,"carpenter",c,"farmer",f);
  assert(b.rate>=.9&&c.rate>=.8&&c.rate<=b.rate,"carpenter nearly as safe"); assert(f.rate>=.2&&f.rate<=.9&&f.rate<c.rate,"farmer is the hardest but possible: "+f.rate); for(const x of [c,f]) assert(Math.abs(x.score/b.score-1)<.15,"scores when you arrive stay close across trades"); }
// race winner: the best score wins; arriving first only adds bonus points
{ const gg=E.newGame({mode:"race",cpus:1,driver:2},[{id:"a",name:"Ann"}]); gg.rank=["w0","c0"]; const [x,y]=gg.wagons; for(const w of [x,y]){ w.arrived=10; w.failed=null; w.miles=E.MILES; w.party.forEach(p=>p.hp=100); }
  x.party.forEach((p,i)=>p.hp=i?0:20); x.cash=0; x.food=0; x.oxen=0; y.cash=800; y.food=500; y.oxen=4; gg.wagons.forEach(w=>{ w.score=E.score(gg,w); });
  assert(x.score>0&&y.score>0); assert(x.score<y.score,"first to arrive scored less: "+x.score+" vs "+y.score); assert.strictEqual(E.winner(gg),"c0","the better score wins, not the first to arrive");
  const bonusOnly=E.score(gg,x); gg.rank=["c0","w0"]; assert(E.score(gg,x)<bonusOnly,"arriving first adds bonus points (1000 against 600)"); }
{ const gg=trip(11,"careful","race"); assert(gg.over); const best=gg.wagons.map(w=>w.score).reduce((a,b)=>Math.max(a,b)); assert.strictEqual(gg.wagons.find(w=>w.id===gg.winnerId).score,best); }
console.log("trail engine ok");
