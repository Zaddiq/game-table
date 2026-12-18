"use strict";
/* Balance across trade x play style. The hand-playing bot (tests/trail_bot.js) hunts, fishes, takes trades and sets pace and rations like a person.
   Careful and risky play on each of the three trades are put in 4-wagon races; every combination should win a fair share, so luck gives each a real chance. */
const assert=require("assert"), {E,seed,race,solo}=require("./trail_bot.js");
const T=["banker","carpenter","farmer"], S=["careful","risky"], combos=[]; for(const t of T) for(const s of S) combos.push({t,s});
const N=+process.env.N||100, key=c=>c.t+c.s;
const solos={}; for(const c of combos){ let sc=0,a=0,M=100; for(let i=0;i<M;i++){ const {w}=solo(c,seed(i*13+7)); sc+=w.score; if(w.arrived) a++; } solos[key(c)]={score:sc/M,arrive:a/M}; }
const wins={},seen={}; combos.forEach(c=>{ wins[key(c)]=0; seen[key(c)]=0; }); const R0=seed(99);
for(let i=0;i<N*4;i++){ const pool=combos.slice(),pick=[]; while(pick.length<4) pick.push(pool.splice(Math.floor(R0()*pool.length),1)[0]); const g=race(pick,seed(i*7+3)); const w=g.wagons.find(x=>x.id===g.winnerId); pick.forEach(c=>seen[key(c)]++); wins[w.name.replace(" ","")]++; }
const mean=combos.reduce((s,c)=>s+solos[key(c)].score,0)/combos.length;
for(const c of combos){ const k=key(c), wr=wins[k]/seen[k]; console.log(k.padEnd(16),"solo score",Math.round(solos[k].score),"arrive",solos[k].arrive.toFixed(2),"race win rate",wr.toFixed(2));
  assert(wr>=.13&&wr<=.40,k+" should have a fair chance in a race: "+wr.toFixed(2)); assert(Math.abs(solos[k].score/mean-1)<.2,k+" solo score is far from the others"); assert(solos[k].arrive>=.8,k+" should usually arrive"); }
console.log("trail balance ok");
