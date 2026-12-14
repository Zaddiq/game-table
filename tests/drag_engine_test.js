"use strict";
require("../packs/racing/drag.js"); const G=Games.drag, assert=require("assert"), C=G.CAT, by=G.by;
/* catalogue is complete and consistent */
for(const [k,l] of Object.entries(C)){ if(k==="axles"||k==="stalls") continue; const ids=new Set(); for(const x of l){ assert(x.id&&x.name&&x.y>=1950&&x.y<=1999&&x.price>=0,k+" "+x.id); assert(!ids.has(x.id),"duplicate "+x.id); ids.add(x.id); } }
for(const e of C.engines) assert(e.hp>0&&e.hpRpm<e.red&&e.tqRpm<e.hpRpm&&e.wt>100,"engine "+e.id);
console.log("catalogue ok");
const B=o=>Object.assign(G.startBuild(),o), run=o=>{ const b=B(o); b.shift=G.bestShift(b); Object.assign(b,G.bestLaunch(b)); b.shift=G.bestShift(b); return G.sim(b); };
/* what the user asked for: a light roadster with the high-winding 302 */
const dream=B({body:"roadster",engine:"v302",trans:"m4c",axle:3.91,tires:"wide"}); assert.deepStrictEqual(G.problems(dream,1969),[]); assert(G.problems(dream,1965).some(s=>/did not exist/.test(s)),"the 302 did not exist in 1965");
/* rules */
assert(G.problems(B({body:"roadster",engine:"v426"}),0).some(s=>/too big/.test(s))); assert(G.problems(B({body:"mini",engine:"v302"}),0).length>0); assert(G.problems(B({body:"rail",engine:"v426",tires:"bias"}),0).some(s=>/slicks/.test(s)));
assert(G.problems(B({fuel:"nitro"}),0).some(s=>/blown/.test(s))); assert.deepStrictEqual(G.problems(B({body:"rail",engine:"blown",tires:"slick32",fuel:"nitro",trans:"a2"}),0),[]);
assert(G.price(dream)>0&&G.price(B({body:"rail",engine:"blown",tires:"slick32",cam:"race"}))>G.price(dream));
console.log("rules ok");
/* real-world sanity: each lands near what the magazines measured (generous windows: these are models) */
const ref=[["beetle",{body:"beetle",engine:"flat16",trans:"m4w",axle:4.30},[20,25],[58,70]],["boss pony",{body:"pony",engine:"v302",trans:"m4c",axle:3.91,tires:"wide"},[13.6,16],[92,103]],
 ["hemi",{body:"muscle",engine:"v426",trans:"m4w",axle:4.10,tires:"wide"},[12.8,14.6],[100,112]],["big block",{body:"muscle",engine:"v454",trans:"m4c",axle:3.55,tires:"wide"},[12.8,14.6],[102,113]],
 ["late coupe",{body:"modern",engine:"v57",trans:"m4c",axle:3.42,tires:"radial"},[12.5,14.5],[104,118]],["roadster 427",{body:"cobra",engine:"v427",trans:"m4c",axle:3.55,tires:"wide"},[11.8,13.6],[108,124]],
 ["emissions era",{body:"muscle",engine:"v350e",trans:"a3",axle:3.08,tires:"radial"},[15.5,18.5],[76,90]],["dragster",{body:"rail",engine:"blown",trans:"a2",axle:4.56,tires:"slick32",fuel:"meth",cam:"race",stall:4800},[6.5,9.5],[140,190]]];
for(const [n,o,et,mph] of ref){ const r=run(o); console.log(n.padEnd(14),r.et.toFixed(2),"@",r.mph.toFixed(1)); assert(r.et>=et[0]&&r.et<=et[1],n+" ET "+r.et); assert(r.mph>=mph[0]&&r.mph<=mph[1],n+" mph "+r.mph); assert(r.finished); }
const d=run(dream.constructor===Object?{body:"roadster",engine:"v302",trans:"m4c",axle:3.91,tires:"wide"}:{}); assert(d.et<14.8,"the light roadster with the 302 is quicker than the heavy pony car with it: "+d.et);
console.log("sanity ok");
/* the sim behaves like physics */
const base={body:"muscle",engine:"v427",trans:"m4c",axle:3.55,tires:"wide"};
const t0=run(base), tHot=run(Object.assign({},base,{cam:"hot",intake:"perf",exhaust:"headers"})); assert(tHot.et<t0.et&&tHot.hp>t0.hp,"bolt-ons help");
assert(run(Object.assign({},base,{body:"fullsize"})).et>t0.et,"a heavier car is slower");
const bestAxle=tire=>Math.min(...[3.55,4.10,4.56,4.88,5.13].map(ax=>run(Object.assign({},base,{tires:tire,axle:ax})).et)); assert(bestAxle("slick28")<bestAxle("wide")-.05,"with the right gearing slicks beat street tyres on a strong car: "+[bestAxle("slick28"),bestAxle("wide")]);
assert(run(Object.assign({},base,{adder:"nitrous"})).hp>t0.hp,"nitrous adds power");
const e256=run(Object.assign({},base,{axle:2.56})).et, e355=run(base).et, e513=run(Object.assign({},base,{axle:5.13})).et; assert(e355<e256&&e355<e513+.4,"a middling axle ratio is best: "+[e256,e355,e513]); 
assert.strictEqual(G.sim(B({shift:6000})).et,G.sim(B({shift:6000})).et,"deterministic"); const s=G.sim(B()); assert(s.trace.length>40&&s.trace[0].x===0&&Math.abs(s.trace[s.trace.length-1].x-1320)<80,"trace runs the whole strip"); assert(s.t60<s.t330&&s.t330<s.t660&&s.t660<s.et);
const b0=B({body:"pony",engine:"v302",trans:"m4c"}); b0.shift=3500; const bs=G.bestShift(b0); b0.shift=bs; assert(G.sim(b0).et<G.sim(Object.assign({},b0,{shift:3500})).et,"the best shift point beats a silly one");
console.log("physics ok");
/* the computer builds a legal car inside the budget and gets quicker with effort */
let seed=7; const rnd=k=>(seed=(seed*1103515245+12345)%2147483648)%k, avg=effort=>{ let tot=0; for(let i=0;i<6;i++){ const b=G.cpuBuild({year:1969,budget:6000},rnd,effort); assert.deepStrictEqual(G.problems(b,1969),[],JSON.stringify(b)); assert(G.price(b)<=6000,"price "+G.price(b)); tot+=G.sim(b).et; } return tot/6; };
const lo=avg(0), hi=avg(60); console.log("computer builder: effort 0 ->",lo.toFixed(2),"effort 60 ->",hi.toFixed(2)); assert(hi<lo+.1,"more effort should not be slower");
console.log("drag engine ok");
/* gear ratios and per-gear shift points */
{ const b={body:"roadster",engine:"v302",cam:"stock",intake:"stock",exhaust:"stock",adder:"none",fuel:"pump",trans:"m4c",stall:2200,launch:3500,axle:4.10,tires:"slick28",shift:0};
  const et0=G.sim(b).et, d0=G.shiftDrops(b); assert.strictEqual(d0.length,3); assert(d0[0].drop<d0[0].at);
  assert.strictEqual(G.gearCost(b),0); const c=JSON.parse(JSON.stringify(b)); assert(G.setGear(c,0,1)); assert(c.gears[0]>G.CAT.trans.find(x=>x.id==="m4c").r[0]); assert.strictEqual(G.gearCost(c),40); assert(G.price(c)===G.price(b)+40);
  assert(G.sim(c).et!==et0,"gear change alters time"); assert(!G.setGear(c,3,1),"top gear is fixed"); const a=JSON.parse(JSON.stringify(b)); a.trans="a3"; assert(!G.setGear(a,0,1),"autos have fixed gears");
  const s=JSON.parse(JSON.stringify(b)); assert(G.setShift(s,0,5000)); assert.strictEqual(G.shiftsOf(s)[0],5000); assert(G.shiftsOf(s)[1]===G.shiftsOf(b)[1]); assert(G.sim(s).et>et0,"an early 1-2 shift is slower"); assert(!G.setShift(s,3,5000)&&!G.setShift(s,0,500));
  let best=Infinity; for(let r=5500;r<=7000;r+=250){ const q=JSON.parse(JSON.stringify(b)); G.setShift(q,0,r); best=Math.min(best,G.sim(q).et); } assert(best<=et0+1e-9,"some first shift point is at least as good as the default");
  console.log("gears ok"); }
