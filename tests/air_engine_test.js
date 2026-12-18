"use strict";
const assert=require("assert"), E=require("../packs/air/engine.js");
assert.strictEqual(E.MANEUVERS.length,9); assert.strictEqual(new Set(E.MANEUVERS.map(m=>m.id)).size,9);
// geometry: heading 0 is up the map, 1 is up-right
assert(Math.abs(E.vec(0).dy+1)<1e-9&&Math.abs(E.vec(0).dx)<1e-9); assert(E.vec(1).dx>0&&E.vec(1).dy<0);
// starting positions face each other, both out of range of damage
let p=E.start(8); assert.strictEqual(E.look(p[0],p[1]).range,"Long");
// a plane directly ahead at close range is in the sights; behind is not
const a={x:0,y:0,h:0,hp:8}; assert(E.look(a,{x:0,y:-1.5,h:3,hp:8}).inSights); assert(E.look(a,{x:0,y:-1.5,h:3,hp:8}).range==="Close"); assert(!E.look(a,{x:0,y:1.5,h:3,hp:8}).inSights);
assert(!E.look(a,{x:0,y:-9,h:3,hp:8}).inSights,"out of range"); assert(E.look(a,{x:2,y:0,h:0,hp:8}).bearing>0,"right of me is positive");
// tailing: right behind someone who flies the same way
assert.strictEqual(E.tailer(a,{x:0,y:-3,h:0,hp:8}),0); assert.strictEqual(E.tailer({x:0,y:-3,h:0,hp:8},a),1); assert.strictEqual(E.tailer(a,{x:0,y:-3,h:3,hp:8}),null,"head-on is nobody's tail");
// a turn: damage by range, mutual fire, clamp at zero, recentring
let r=E.turn([{x:0,y:0,h:0,hp:8},{x:0,y:-3,h:3,hp:8}],E.byId("s_s"),E.byId("s_s")); assert(r.hits[0]&&r.hits[1]); assert.strictEqual(Math.round((r.planes[0].x+r.planes[1].x)*1000),0);
r=E.turn([{x:0,y:0,h:0,hp:1},{x:0,y:-1.5,h:0,hp:1}],E.byId("s_s"),E.byId("s_s")); assert.strictEqual(r.planes[1].hp,0);
// turning in a full circle comes home
let q={x:0,y:0,h:0,hp:8}; for(let i=0;i<6;i++) q=E.move(q,E.byId("s_r")); assert.strictEqual(q.h,0);
// computers: every level returns a legal maneuver; level 3 knows the tailer's advantage; whole games end
let seed=3; const rnd=n=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed%n; };
for(const lv of [1,2,3]) assert(E.byId(E.choose(E.start(8),0,lv,rnd).id));
const play=(l0,l1,hp)=>{ let pl=E.start(hp), t=0, ow=null; while(t++<E.TURN_LIMIT){ const tl=E.tailer(pl[0],pl[1]); let m0,m1;
    if(tl===null){ m0=E.choose(pl,0,l0,rnd); m1=E.choose(pl,1,l1,rnd); } else { const tailed=1-tl, mt=E.choose(pl,tailed,tailed?l1:l0,rnd), mr=E.choose(pl,tl,tl?l1:l0,rnd,mt.dir); m0=tailed===0?mt:mr; m1=tailed===1?mt:mr; }
    const r=E.turn(pl,m0,m1); pl=r.planes; if(pl[0].hp<=0||pl[1].hp<=0) break; }
  return pl[0].hp===pl[1].hp?0.5:pl[0].hp>pl[1].hp?1:0; };
const vs=(a,b,n,hp)=>{ let w=0; for(let k=0;k<n;k++) w+=k%2?1-play(b,a,hp):play(a,b,hp); return w/n; };
const s=vs(3,1,60,6), nn=vs(2,1,60,6), sn=vs(3,2,100,6); console.log("strong v easy",s.toFixed(2),"normal v easy",nn.toFixed(2),"strong v normal",sn.toFixed(2));
assert(s>=.7,"strong beats easy"); assert(nn>=.6,"normal beats easy"); assert(sn>=.52,"strong beats normal");
// game length with equal computers
let ended=0; for(let k=0;k<40;k++){ let pl=E.start(6), t=0; while(t++<E.TURN_LIMIT){ const tl=E.tailer(pl[0],pl[1]); let m0,m1; if(tl===null){ m0=E.choose(pl,0,3,rnd); m1=E.choose(pl,1,1,rnd);} else { const td=1-tl, mt=E.choose(pl,td,td?1:3,rnd), mr=E.choose(pl,tl,tl?1:3,rnd,mt.dir); m0=td===0?mt:mr; m1=td===1?mt:mr; } pl=E.turn(pl,m0,m1).planes; if(pl[0].hp<=0||pl[1].hp<=0){ ended++; break; } } }
console.log("strong v easy ended before the turn limit:",ended,"of 40"); assert(ended>=25);
console.log("air engine ok");
