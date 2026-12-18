"use strict";
/* Starship Run through the host commands: start with and without computers, rolls, forced and chosen moves, computers play whole games, strength order. */
const assert=require("assert"); globalThis.window=undefined; globalThis.Cards={randInt:n=>Math.floor(Math.random()*n)};
require("../packs/space/engine.js"); require("../packs/space/starrun.js"); const G=Games.starrun, T=G.table, S=StarEngine;
const people=n=>Array.from({length:n},(_,i)=>({id:"p"+i,name:"P"+i}));
const mk=(n,o={})=>{ const t={game:T.newGame()}; Object.assign(t.game.opts,o); assert(T.command(t,"p0",{a:"start",n:0},people(n))); return t; };
// three people, no computers
let t=mk(3), g=t.game; assert.strictEqual(g.ps.length,3); assert.deepStrictEqual(g.ps.map(p=>p.arm),[0,2,4]); assert(g.ps.every(p=>!p.cpu));
// one person gets a computer; six people fill the board; cpus are capped at six fleets
t=mk(1); assert.strictEqual(t.game.ps.length,2); t=mk(4,{cpus:"5"}); assert.strictEqual(t.game.ps.length,6); t=mk(6,{cpus:"3"}); assert.strictEqual(t.game.ps.length,6); t=mk(2,{cpus:"1"}); assert.strictEqual(t.game.ps.length,3);
// the player to move rolls; others cannot; a stale n is refused
t=mk(3); g=t.game; const me=g.ps[g.turn].id, other=g.ps[(g.turn+1)%3].id; assert(!T.command(t,other,{a:"roll",n:g.n},people(3))); assert(!T.command(t,me,{a:"roll",n:g.n-1},people(3)));
// force a roll through the engine pieces: 6 with all ships at base = one move, auto-applied, and the same player rolls again
g.roll=null; const realRand=Cards.randInt; Cards.randInt=()=>5; assert(T.command(t,me,{a:"roll",n:g.n},people(3))); Cards.randInt=realRand; assert.strictEqual(g.ps[g.turn].id,me,"a 6 rolls again"); assert.strictEqual(g.roll,null); assert(g.ps[g.turn].ships.includes(0));
// two choices: the game waits and shows buttons
g.ps[g.turn].ships=[10,20,-1,-1]; Cards.randInt=()=>2; T.command(t,me,{a:"roll",n:g.n},people(3)); Cards.randInt=realRand; assert.strictEqual(g.roll,3); assert.strictEqual(g.moves.length,2); let h=T.phoneHtml(T.view(t,people(3)),me,{},{}); assert(/id="mv0"/.test(h)&&/id="mv1"/.test(h)); assert(/Ship 1/.test(h));
assert(!T.command(t,me,{a:"move",n:g.n,i:5},people(3))); assert(T.command(t,me,{a:"move",n:g.n,i:1},people(3))); assert.strictEqual(g.ps[(g.turn+2)%3].ships.length,4); assert.notStrictEqual(g.ps[g.turn].id,me,"turn passed on");
// no move: three tries with every ship at the base, and a table screen renders at each stage
t=mk(2); g=t.game; const id=g.ps[g.turn].id; Cards.randInt=()=>1; T.command(t,id,{a:"roll",n:g.n},people(2)); assert.strictEqual(g.tries,1); assert.strictEqual(g.ps[g.turn].id,id); T.command(t,id,{a:"roll",n:g.n},people(2)); T.command(t,id,{a:"roll",n:g.n},people(2)); assert.notStrictEqual(g.ps[g.turn].id,id,"after three misses the turn passes"); Cards.randInt=realRand;
assert(/id="sboard"/.test(T.tableHtml(T.view(t,people(2))))); assert(/Roll the die|is rolling/.test(T.phoneHtml(T.view(t,people(2)),"p0",{},{})+T.phoneHtml(T.view(t,people(2)),"p1",{},{})));
// computers play whole games at every size, and a win is a real win
for(const [n,cpus] of [[0,2],[0,3],[0,4],[0,5],[0,6]]){ for(let k=0;k<4;k++){ const tt={game:T.newGame()}; tt.game.opts.cpus=String(cpus); tt.game.opts.level=String(1+k%3); assert(T.command(tt,"p0",{a:"start",n:0},people(1))); tt.game.ps.forEach(p=>{ if(!p.cpu) p.cpu=1+k%3; }); let s=0; while(tt.game.phase==="play"&&s++<30000) assert(G.botTurn(tt.game)); assert.strictEqual(tt.game.phase,"done","cpu game ends: "+cpus); const w=tt.game.ps.find(p=>p.id===tt.game.winner); assert.deepStrictEqual(w.ships.slice().sort(),[84,85,86,87]); } }
// strength: Strong beats Easy clearly, head to head with seats alternating
{ let strong=0,N=60; for(let k=0;k<N;k++){ const tt={game:T.newGame()}; tt.game.opts.cpus="2"; assert(T.command(tt,"p0",{a:"start",n:0},people(1))); const g2=tt.game; g2.ps[0].cpu=3; g2.ps[0].id="cpuA"; g2.ps[1].cpu=1; g2.ps[1].id="cpuB"; g2.ps=g2.ps.slice(0,2); if(k%2) g2.ps.reverse(); g2.turn=0; g2.ps.forEach((p,i)=>{ p.arm=[0,3][i]; }); let s=0; while(g2.phase==="play"&&s++<30000) G.botTurn(g2); if(g2.winner==="cpuA") strong++; } console.log("strong beat easy",strong,"of",N); assert(strong>=N*.7,"Strong should beat Easy clearly: "+strong); }
{ let norm=0,N=60; for(let k=0;k<N;k++){ const tt={game:T.newGame()}; tt.game.opts.cpus="2"; assert(T.command(tt,"p0",{a:"start",n:0},people(1))); const g2=tt.game; g2.ps=g2.ps.slice(0,2); g2.ps[0].cpu=2; g2.ps[0].id="cpuA"; g2.ps[1].cpu=1; g2.ps[1].id="cpuB"; if(k%2) g2.ps.reverse(); g2.turn=0; g2.ps.forEach((p,i)=>{ p.arm=[0,3][i]; }); let s=0; while(g2.phase==="play"&&s++<30000) G.botTurn(g2); if(g2.winner==="cpuA") norm++; } console.log("normal beat easy",norm,"of",N); assert(norm>=N*.6,"Normal should beat Easy: "+norm); }
console.log("starrun game ok");
