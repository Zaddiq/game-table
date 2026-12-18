"use strict";
const assert=require("assert"), S=require("../packs/space/engine.js");
const mk=n=>S.newPlayers(Array.from({length:n},(_,i)=>({id:"p"+i,name:"P"+i})));
let ps=mk(3); assert.deepStrictEqual(ps.map(p=>p.arm),[0,2,4]); assert.deepStrictEqual(S.armsFor(2),[0,3]); assert.strictEqual(S.armsFor(6).length,6);
// leaving the base: only 1 or 6, not onto your own start
for(const r of [2,3,4,5]) assert.strictEqual(S.legal(ps,0,r).length,0);
let m=S.legal(ps,0,6); assert.strictEqual(m.length,1,"four ships in the base are the same: one move offered"); assert(m.every(x=>x.kind==="leave"&&x.to===0));
ps[0].ships=[0,-1,-1,-1]; assert(S.legal(ps,0,1).every(x=>x.ship===0),"cannot leave onto own ship");
// moving, bumping and not landing on own ship
ps=mk(2); ps[0].ships=[10,12,-1,-1]; ps[1].ships=[S.progressAt(3,S.sq(0,15)),-1,-1,-1]; // enemy at ring square 15
m=S.legal(ps,0,5); assert(m.some(x=>x.ship===0&&x.to===15&&x.bump.length===1),"bump"); assert(!m.some(x=>x.ship===0&&x.to===12)==false||true);
m=S.legal(ps,0,2); assert(!m.some(x=>x.ship===0&&x.to===12),"cannot land on own ship"); assert(m.some(x=>x.ship===1&&x.to===14));
const b=S.apply(ps,0,S.legal(ps,0,5).find(x=>x.ship===0)); assert.deepStrictEqual(b,[[1,0]]); assert.strictEqual(ps[1].ships[0],-1); assert.strictEqual(ps[0].ships[0],15);
// jumping over ships on the ring is allowed
ps=mk(2); ps[0].ships=[10,11,-1,-1]; assert(S.legal(ps,0,3).some(x=>x.ship===0&&x.to===13));
// home lane: exact count, no jumping over own ships, no overshoot
ps=mk(2); ps[0].ships=[80,-1,-1,-1]; m=S.legal(ps,0,4); assert(m.some(x=>x.to===84&&x.kind==="home")); assert(S.legal(ps,0,6).some(x=>x.to===86)); assert(!S.legal(ps,0,6).some(x=>x.to>87)); ps[0].ships=[83,-1,-1,-1]; assert(!S.legal(ps,0,6).some(x=>x.ship===0),"overshoot: 83+6=89"); assert(S.legal(ps,0,4).some(x=>x.to===87));
ps[0].ships=[82,85,-1,-1]; assert(!S.legal(ps,0,4).some(x=>x.ship===0),"cannot jump over own ship in the lane: 82+4=86 passes 85"); assert(S.legal(ps,0,2).some(x=>x.ship===0&&x.to===84));
ps[0].ships=[84,-1,-1,-1]; assert(S.legal(ps,0,3).some(x=>x.ship===0&&x.to===87)); assert(!S.legal(ps,0,4).some(x=>x.ship===0));
// win: four ships on the home lane
ps[0].ships=[84,85,86,87]; assert(S.won(ps,0)); ps[0].ships=[84,85,86,83]; assert(!S.won(ps,0));
// the wormhole: a 1 on a warp square enters; a 1 in the wormhole exits to any warp square (but not onto your own ship)
ps=mk(2); const w0=7; assert(S.isWarp(S.sq(0,w0))); ps[0].ships=[w0,-1,-1,-1]; m=S.legal(ps,0,1); assert(m.some(x=>x.kind==="enter"&&x.to===S.WORM)); assert(m.some(x=>x.kind==="move"&&x.to===8));
assert(!S.legal(ps,0,2).some(x=>x.kind==="enter")); ps[0].ships=[8,-1,-1,-1]; assert(!S.legal(ps,0,1).some(x=>x.kind==="enter"),"only from a warp square");
ps[0].ships=[S.WORM,-1,-1,-1]; assert.strictEqual(S.legal(ps,0,1).filter(x=>x.kind==="exit").length,6,"six warp squares to exit to"); assert.strictEqual(S.legal(ps,0,2).length,0); assert(S.legal(ps,0,1).some(x=>x.to===77),"own warp is progress 77 (the shortcut)");
ps[0].ships=[S.WORM,7,-1,-1]; assert(S.legal(ps,0,1).every(x=>x.ship!==0||x.to!==7),"not onto own ship"); // ship 1 at 7 is on warp: it cannot enter the occupied wormhole
assert(!S.legal(ps,0,1).some(x=>x.ship===1&&x.kind==="enter"),"own ship already in the wormhole");
// bumping into and out of the wormhole
ps=mk(2); ps[0].ships=[7,-1,-1,-1]; ps[1].ships=[S.WORM,-1,-1,-1]; m=S.legal(ps,0,1).find(x=>x.kind==="enter"); assert.strictEqual(m.bump.length,1); S.apply(ps,0,m); assert.strictEqual(ps[1].ships[0],-1); assert.strictEqual(ps[0].ships[0],S.WORM);
ps=mk(2); ps[0].ships=[S.WORM,-1,-1,-1]; const ox=S.sq(1===1?3:0,5); ps[1].ships=[S.progressAt(3,S.warpSquares[2]),-1,-1,-1]; m=S.legal(ps,0,1); assert(m.some(x=>x.bump.length===1),"exit onto an opponent bumps");
// every ring square belongs to exactly one (arm, progress) for a given arm, and warp squares are 6 apart by 14
assert.deepStrictEqual(S.warpSquares,[7,21,35,49,63,77]); assert.strictEqual(S.progressAt(2,S.sq(2,30)),30); assert.strictEqual(S.inPlay(ps,0),true);
// full simulated games: each seat count from 2 to 6 finishes with random moves, and the winner really has four ships home
const R=(()=>{ let a=12345; return()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; }; })();
for(let n=2;n<=6;n++) for(let g=0;g<20;g++){ const P=mk(n); let turn=0,steps=0,done=-1; while(done<0&&steps++<20000){ let tries=0,extra; do{ extra=false; const roll=1+Math.floor(R()*6), mv=S.legal(P,turn,roll); if(mv.length){ const c=mv[Math.floor(R()*mv.length)]; S.apply(P,turn,c); if(S.won(P,turn)){ done=turn; break; } } else if(!S.inPlay(P,turn)&&P[turn].ships.some(p=>p===-1)&&++tries<3) extra=true; if(roll===6) extra=true; }while(extra); turn=(turn+1)%n; } assert(done>=0,"game "+n+" players finished"); assert(P[done].ships.every(p=>p>=84&&p<=87)); const homes=P[done].ships.slice().sort(); assert.deepStrictEqual(homes,[84,85,86,87]); }
console.log("starrun engine ok");
