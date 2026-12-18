"use strict";
/* Wagon Trail game flow through the host commands: start, shop, ready, orders resolve a turn when everyone has ordered, race with computers. */
const assert=require("assert"); globalThis.window=undefined;
require("../packs/trail/engine.js"); require("../packs/trail/trail.js"); const G=Games.trail, T=G.table, E=TrailEngine;
const people=[{id:"a",name:"Ann"},{id:"b",name:"Bob"}];
const mk=(o={})=>{ const t={game:T.newGame()}; Object.assign(t.game.opts,o); assert(T.command(t,"a",{a:"start",n:0},people)); return t; };
// together: one wagon, either person can shop; ready needs supplies
let t=mk(), g=t.game; assert.strictEqual(g.e.wagons.length,1); let v=T.view(t,people); assert.strictEqual(v.wagons[0].owners.length,2);
T.command(t,"a",{a:"ready",n:g.n},people); assert(/at least 2 oxen/.test(g.e.wagons[0].msg)); assert.strictEqual(g.e.phase,"shop");
T.command(t,"a",{a:"buy",i:"oxen",q:6},people); T.command(t,"b",{a:"buy",i:"food",q:8},people); assert.strictEqual(g.e.wagons[0].oxen,6);
assert(!T.command(t,"c",{a:"buy",i:"oxen",q:1},people),"strangers cannot shop");
T.command(t,"b",{a:"ready",n:g.n},people); assert.strictEqual(g.e.phase,"trail");
// a turn resolves when the wagon orders
v=T.view(t,people); T.command(t,"a",{a:"order",n:g.n,pace:"steady",rations:"full"},people); assert.strictEqual(g.e.turn,1); assert(g.e.wagons[0].miles>0); assert(T.view(t,people).last.length>=0);
// phone html renders every stage without throwing and has the key buttons
const ui={}; let h=T.phoneHtml(T.view(t,people),"a",ui,{}); assert(/id="go"/.test(h)); assert(/Pace/.test(h)); T.tap({pace:"hard"},ui); assert.strictEqual(ui.pace,"hard");
assert(/Day /.test(T.tableHtml(T.view(t,people))));
// a bad order is refused with a message
t=mk(); g=t.game; T.command(t,"a",{a:"buy",i:"oxen",q:6},people); T.command(t,"a",{a:"buy",i:"food",q:8},people); T.command(t,"a",{a:"ready",n:g.n},people); T.command(t,"a",{a:"order",n:g.n,pace:"sprint"},people); assert(/Bad pace/.test(g.e.wagons[0].msg)); assert.strictEqual(g.e.turn,0);
// race: two humans and two computers wait for both humans before a turn is taken
t=mk({mode:"1",cpus:"2",driver:"1"}); g=t.game; assert.strictEqual(g.e.wagons.length,4);
for(const id of ["a","b"]){ T.command(t,id,{a:"buy",i:"oxen",q:6},people); T.command(t,id,{a:"buy",i:"food",q:8},people); T.command(t,id,{a:"ready",n:g.n},people); } assert.strictEqual(g.e.phase,"trail");
T.command(t,"a",{a:"order",n:g.n,pace:"steady",rations:"full"},people); assert.strictEqual(g.e.turn,0,"waits for Bob"); assert.strictEqual(T.view(t,people).waiting.join(),"w1");
T.command(t,"b",{a:"order",n:g.n,pace:"steady",rations:"full"},people); assert.strictEqual(g.e.turn,1,"now the turn is taken");
// play it to the end; every screen renders each turn
let n=0; while(g.stage==="play"&&n++<40){ for(const id of ["a","b"]){ const w=g.e.wagons.find(x=>x.owners.includes(id)); if(w.arrived||w.failed) continue; const al=E.alive(w).length; if(E.canShop(w)) while(w.food<al*3*14*5&&E.price(w,"food")<=w.cash) T.command(t,id,{a:"buy",i:"food",q:1},people);
    T.command(t,id,{a:"order",n:g.n,pace:"steady",rations:"full",cross:"caulk"},people); } const vv=T.view(t,people); for(const id of ["a","b","z"]) T.phoneHtml(vv,id,{},{}); T.tableHtml(vv); }
assert.strictEqual(g.stage,"done"); h=T.phoneHtml(T.view(t,people),"a",{},{}); assert(/New game|Trip over|reached|ended/.test(h)); assert(T.command(t,"a",{a:"again",n:g.n},people)); assert.strictEqual(g.stage,"waiting");
// hunting and offers through the commands
t=mk(); g=t.game; const ww=g.e.wagons[0]; T.command(t,"a",{a:"buy",i:"oxen",q:6},people); T.command(t,"a",{a:"buy",i:"food",q:8},people); T.command(t,"a",{a:"buy",i:"ammo",q:2},people); T.command(t,"a",{a:"ready",n:g.n},people);
T.command(t,"a",{a:"hunt"},people); assert(ww.hunt); let vh=T.view(t,people); assert(vh.wagons[0].hunt.field.length>=1); h=T.phoneHtml(vh,"a",{},{}); assert(/id="hgrid"/.test(h)&&/id="stophunt"/.test(h));
T.command(t,"a",{a:"shoot",c:vh.wagons[0].hunt.field[0].c},people); T.command(t,"a",{a:"stophunt"},people); assert.strictEqual(ww.hunt,null); assert(/id="huntdone"/.test(T.phoneHtml(T.view(t,people),"a",{},{})));
ww.offer={give:["medicine",0],get:["food",10]}; assert(/id="offer"/.test(T.phoneHtml(T.view(t,people),"a",{},{}))); T.command(t,"a",{a:"trade",y:0},people); assert.strictEqual(ww.offer,null);
// fishing through the commands
t=mk(); g=t.game; T.command(t,"a",{a:"buy",i:"oxen",q:6},people); T.command(t,"a",{a:"buy",i:"food",q:8},people); T.command(t,"a",{a:"ready",n:g.n},people); g.e.wagons[0].miles=130; g.e.wagons[0].cross=false;
assert(/id="fish"/.test(T.phoneHtml(T.view(t,people),"a",{},{}))); T.command(t,"a",{a:"fish"},people); assert(g.e.wagons[0].hunt); h=T.phoneHtml(T.view(t,people),"a",{},{}); assert(/Fishing/.test(h)&&/hgrid fish/.test(h)); T.command(t,"a",{a:"stophunt"},people); assert.strictEqual(g.e.turn,1,"fishing used the turn"); assert.strictEqual(g.e.wagons[0].miles,130); assert(/id="fish"/.test(T.phoneHtml(T.view(t,people),"a",{},{})),"can fish again next turn");
// solo race adds a computer; solo together has a four-person party
t={game:T.newGame()}; t.game.opts.mode="1"; T.command(t,"a",{a:"start",n:0},people.slice(0,1)); assert.strictEqual(t.game.e.wagons.length,2);
console.log("trail game ok");
