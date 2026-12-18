/* tests/trail_bot.js: a hand-playing bot: buys, hunts, fishes, trades and sets pace/rations the way a thoughtful person would. style: "careful" | "risky" */
const E=require("../packs/trail/engine.js");
const seed=a=>()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; };
function shop(g,w,style){ const al=w.party.length, keep=w.cash*(style==="careful"?.35:.15);
  const plan=style==="careful"?[["oxen",6],["food",9],["clothes",al],["parts",2],["medicine",2],["ammo",3],["food",4],["parts",1],["medicine",1],["ammo",2]]:[["oxen",5],["food",7],["ammo",5],["clothes",al],["oxen",1],["food",4],["ammo",3]];
  for(const [item,q] of plan) for(let i=0;i<q;i++){ const c=E.price(w,item); if(w.cash-c<keep&&(w.oxen>=4&&w.food>=700)) break; if(c>w.cash) break; E.buy(g,w.id,item,1); } }
function hunt(g,w,R){ if(!E.canHunt(g,w)) return; E.hunt(g,w.id,R); let n=0; while(w.hunt&&n++<12){ const f=w.hunt.field.slice().sort((a,b)=>b.f-a.f)[0]; E.shoot(g,w.id,f?f.c:0,R); } }
function fish(g,w,R){ if(!E.canFish(g,w)) return; E.fish(g,w.id,R); let n=0; while(w.hunt&&n++<12){ const f=w.hunt.field.slice().sort((a,b)=>b.f-a.f)[0]; E.shoot(g,w.id,f?f.c:0,R); } }
function turn(g,w,style,R){ const al=E.alive(w).length, need=al*({full:3,half:2,bare:1})[style==="careful"?"full":"half"]*E.DAYS;
  if(E.canShop(w)){ const target=style==="careful"?need*3:need*1.8; let n=0; while(w.food<target&&E.price(w,"food")<=w.cash&&n++<12) E.buy(g,w.id,"food",1);
    if(style==="careful"){ if(w.medicine<2) E.buy(g,w.id,"medicine",1); if(w.parts<2) E.buy(g,w.id,"parts",1); if(w.oxen<6) E.buy(g,w.id,"oxen",1); } else { if(w.oxen<4) E.buy(g,w.id,"oxen",1); } if(w.ammo<10) E.buy(g,w.id,"ammo",1); }
  if(w.offer){ const o=w.offer, good=(o.get[0]==="food"&&o.get[1]>=80&&o.give[0]!=="food")||(o.get[0]==="medicine")||(o.get[0]==="oxen"&&w.oxen<8&&o.give[0]!=="oxen"&&w.cash>150); E.trade(g,w.id,!!good); }
  const low=w.food<need*2; if(low){ fish(g,w,R); hunt(g,w,R); } else if(w.food<need*3&&style==="risky") hunt(g,w,R);
  const sick=E.alive(w).some(p=>p.hp<(style==="careful"?45:25)); const pace=sick&&w.food>need?"rest":style==="careful"?"steady":"hard";
  const rations=w.food<need*.8?"half":(style==="careful"?"full":"half");
  const cross=style==="careful"?(w.cash>=E.FERRY+20?"ferry":"caulk"):"ford";
  E.order(g,w.id,{pace,rations:w.food<need*.5?"bare":rations,cross}); }
function race(combos,R){ const g=E.newGame({mode:"race",cpus:0},[{id:"a",name:"Ann"}]); g.wagons=combos.map((c,i)=>{ const w=E.newWagon("w"+i,c.t+" "+c.s,"Ann",{trade:c.t}); w.owners=[]; w.style=c.s; return w; }); g.wagons.forEach(w=>{ shop(g,w,w.style); w.ready=true; }); g.phase="trail";
  let k=0; while(!g.over&&k++<40){ for(const w of g.wagons) if(!w.arrived&&!w.failed) turn(g,w,w.style,R); E.step(g,R); } return g; }
function solo(c,R){ const g=E.newGame({mode:"together"},[{id:"a",name:"Ann"}]); const w=E.newWagon("w0","x","Ann",{trade:c.t}); w.owners=[]; g.wagons=[w]; shop(g,w,c.s); w.ready=true; g.phase="trail"; let k=0; while(!g.over&&k++<40){ if(!w.arrived&&!w.failed) turn(g,w,c.s,R); E.step(g,R); } w.score=E.score(g,w); return {w,g}; }
module.exports={E,seed,race,solo};
