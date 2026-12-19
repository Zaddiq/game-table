"use strict";
const assert=require("assert"), H=require("../packs/air/hex.js");
const P=(q,r,h,hp=6)=>({q,r,h,hp}), M=id=>H.byId(id);
assert.strictEqual(new Set(H.MANEUVERS.map(m=>m.id)).size,H.MANEUVERS.length);
// hex distance and heading vectors
assert.strictEqual(H.dist(P(0,0),P(0,3)),3); assert.strictEqual(H.dist(P(0,0),P(2,-1)),2); assert.strictEqual(H.dist(P(0,0),P(1,1)),2);
for(let d=0;d<6;d++) assert.strictEqual(H.dist(P(0,0),{q:H.D[d][0],r:H.D[d][1]}),1);
// the zone table, with my heading 0 (up): dead ahead 1, 2 and 3 are short, medium and long
const me=P(0,0,0), z=(q,r,h=3)=>H.zone(me,P(q,r,h));
assert.strictEqual(z(0,-1).kind,"short"); assert.strictEqual(z(0,-1).slot,0); assert.strictEqual(z(0,-2).kind,"medium"); assert.strictEqual(z(0,-3).kind,"long"); assert.strictEqual(z(0,-4).kind,"lost");
assert.strictEqual(z(1,-1).kind,"short"); assert.strictEqual(z(1,-1).slot,1); assert.strictEqual(z(-1,0).slot,5); assert.strictEqual(z(2,-2).kind,"lost","front-right at 2 is not visible");
assert.strictEqual(z(1,-2).kind,"lost","off-axis"); assert.strictEqual(z(0,0).kind,"point");
assert.deepStrictEqual([z(0,1).kind,z(0,1).side,z(1,0).side,z(-1,1).side,z(0,3).side],["rear","behind","rear-right","rear-left","behind"]); assert(!z(0,1).visible);
// the enemy's facing relative to me
assert.strictEqual(z(0,-1,0).facing,"tail"); assert.strictEqual(z(0,-1,3).facing,"head_on"); assert.strictEqual(z(0,-1,1).facing,"rear_right"); assert.strictEqual(z(0,-1,5).facing,"rear_left"); assert.strictEqual(z(0,-1,2).facing,"front_right"); assert.strictEqual(z(0,-1,4).facing,"front_left");
// my heading rotates the picture
assert.strictEqual(H.zone(P(0,0,3),P(0,1,0)).kind,"short"); assert.strictEqual(H.zone(P(0,0,2),P(1,0,0)).slot,0);
// moves: turn then fly; Immelmann flies then reverses; torque is a U-turn
let p=H.move(P(0,0,0),M("c_s")); assert.deepStrictEqual([p.q,p.r,p.h],[0,-2,0]);
p=H.move(P(0,0,0),M("c_r")); assert.deepStrictEqual([p.q,p.r,p.h],[2,-2,1]);
p=H.move(P(0,0,0),M("imm")); assert.deepStrictEqual([p.q,p.r,p.h],[0,-2,3]);
p=H.move(P(0,0,0),M("torque")); assert.deepStrictEqual([p.q,p.r,p.h],[0,1,3]);
p=H.move(P(0,0,0),M("loop")); assert.deepStrictEqual([p.q,p.r,p.h],[0,0,0]);
assert.strictEqual(H.move(P(0,0,5),M("s_l")).h,4); assert.strictEqual(H.move(P(0,0,5),M("s_r")).h,0);
// start: 3 apart facing each other
const s=H.start(); assert.strictEqual(H.zone(s[0],s[1]).kind,"long"); assert.strictEqual(H.zone(s[1],s[0]).kind,"long"); assert.strictEqual(H.tailer(s[0],s[1]),null);
// tailing
assert.strictEqual(H.tailer(P(0,0,0),P(0,-2,0)),0); assert.strictEqual(H.tailer(P(0,-2,0),P(0,0,0)),1); assert.strictEqual(H.tailer(P(0,0,0),P(0,-2,3)),null); assert.strictEqual(H.tailer(P(0,0,0),P(0,-4,0)),null);
// shots at the end of the turn: head-on, mutual, damage by range
let r=H.turn([P(0,3,0),P(0,0,3)],M("s_s"),M("s_s")); assert.deepStrictEqual(r.hits.map(x=>x&&x.range),["short","short"]); assert.strictEqual(r.planes[0].hp,4); assert.strictEqual(r.planes[1].hp,4);
r=H.turn([P(0,3,0),P(0,0,3)],M("loop"),M("loop")); assert.deepStrictEqual(r.hits.map(x=>x&&x.range),["long","long"]); assert.strictEqual(r.planes[0].hp,5.5);
// fast dash through: enemy 2 ahead, I dash 3 and end beyond; the enemy is now behind me, so I cannot hit and they cannot be seen
r=H.turn([P(0,0,0),P(0,-2,0)],M("f_s"),M("loop")); assert.strictEqual(r.planes[0].r,-3); assert.strictEqual(H.zone(r.planes[0],r.planes[1]).kind,"rear"); assert.strictEqual(r.hits[0],null); assert(r.passed);
// the enemy I overshot is now tailing me
assert.strictEqual(H.tailer(r.planes[0],r.planes[1]),1);
// point blank: both ended in the same hex. The one who saw the other at the start fires; the one who did not cannot
r=H.turn([P(0,3,0),P(0,0,3)],M("c_s"),M("s_s")); /* A: 2 up to (0,1); B: 1 down to (0,1) */ assert.deepStrictEqual(r.planes.map(x=>[x.q,x.r]),[[0,1],[0,1]]);
assert.deepStrictEqual(r.hits.map(x=>x&&x.range),["point","point"]); assert.strictEqual(r.planes[0].hp,3); assert.strictEqual(r.planes[1].hp,3);
r=H.turn([P(0,1,0),P(0,2,0)],M("c_s"),M("loop")); /* A is ahead of B? B is below A, A flies up: not same hex */ assert.strictEqual(r.hits[0],null);
// B came from A's blind spot (behind A) and ends in A's hex: only B fires
r=H.turn([P(0,0,0),P(0,2,0)],M("loop"),M("c_s")); assert.deepStrictEqual(r.planes.map(x=>[x.q,x.r]),[[0,0],[0,0]]); assert.strictEqual(r.saw[0],false); assert.strictEqual(r.saw[1],true); assert.strictEqual(r.hits[0],null); assert.strictEqual(r.hits[1].range,"point"); assert.strictEqual(r.planes[0].hp,3); assert.strictEqual(r.planes[1].hp,6);
// neither could see the other at the start (5 apart): nobody fires, but they flew past
r=H.turn([P(0,0,0),P(0,-5,3)],M("f_s"),M("f_s")); assert.deepStrictEqual(r.planes.map(x=>x.hp),[6,6]); assert(r.passed);
// barrel roll: halves damage taken and cannot fire
r=H.turn([P(0,3,0),P(0,0,3)],M("barrel"),M("s_s")); assert.strictEqual(r.hits[0],null); assert(r.hits[1]);
// hit points never go below zero
r=H.turn([P(0,3,0,1),P(0,0,3,1)],M("s_s"),M("s_s")); assert.deepStrictEqual(r.planes.map(x=>x.hp),[0,0]);
console.log("air hex ok");
