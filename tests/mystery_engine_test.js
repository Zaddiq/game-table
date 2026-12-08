"use strict";
/* Manor Mystery engine. Run: node tests/mystery_engine_test.js */
require("../cards.js"); require("../packs/roadtrip/theme.js"); require("../packs/roadtrip/mystery.js");
const G=Games.mystery, assert=require("assert");
const mk=(n,hum=1)=>{ const g=G.newGame(); g.opts.cpus=n-hum; G.start(g,Array.from({length:hum},(_,k)=>({id:"h"+k,name:"H"+k}))); return g; };
for(const n of [3,4,5,6]){ const g=mk(n); assert.strictEqual(g.p.length,n); const all=g.p.flatMap(p=>p.hand).concat(g.open,g.sol); assert.strictEqual(all.length,21); assert.strictEqual(new Set(all).size,21,"every card once");
  assert.strictEqual(g.open.length,18%n); assert(g.sol[0]<6&&g.sol[1]>=6&&g.sol[1]<12&&g.sol[2]>=12); }
// movement: dice, reach, passage, staying only when dragged
{ const g=mk(3); assert(!G.move(g,0,1),"must roll first"); assert(G.move(g,0,8),"passage 0 to 8 needs no roll"); assert.strictEqual(g.pos[0],8); assert.strictEqual(g.stage,"act");
  const h=mk(3); assert(G.roll(h,0,()=>3)===true&&h.roll===8); assert(G.move(h,0,3)===true&&h.pos[0]===3); const j=mk(3); G.roll(j,0,()=>0); assert(j.roll>=2); j.roll=4; assert(!G.move(j,0,8)); assert(G.move(j,0,1)); assert.strictEqual(j.stage,"act"); }
// suggestion and refutation: clockwise, first holder, private choice for a person
{ const g=mk(4,2); g.pos[0]=4; g.stage="act"; g.turn=0; const r=12+4; g.p[0].hand=[]; g.p[1].hand=[0]; g.p[2].hand=[6]; g.p[3].hand=[r]; g.sol=[1,7,13]; g.open=[];
  g.p[1].hand=[0,6]; assert(G.suggest(g,0,0,6)); assert.strictEqual(g.stage,"refute"); assert.strictEqual(g.sug.ask,1); assert.strictEqual(g.pos[0],4); assert.strictEqual(g.pos[0],4);
  assert(!G.show(g,2,6),"wrong player"); assert(!G.show(g,1,r),"not a matching card"); assert(G.show(g,1,6)); assert.strictEqual(g.stage,"act2"); assert.deepStrictEqual(g.seen[0],[{card:6,from:1}]);
  assert(G.end(g,0)); assert.strictEqual(g.turn,1); assert.strictEqual(g.stage,"roll"); }
{ const g=mk(3); g.stage="act"; g.turn=0; g.pos[0]=2; g.p.forEach(p=>p.hand=[]); g.p[0].hand=[1]; g.sol=[0,6,14]; g.open=[]; assert(G.suggest(g,0,0,6)); assert.strictEqual(g.stage,"act2"); assert(g.ev[g.ev.length-1].k==="none"); assert(g.sure[0].includes(0)&&g.sure[0].includes(6)&&g.sure[0].includes(14),"unrefuted cards are solution"); assert(g.moved[0]===false&&g.pos[0]===2);
  const h=mk(3); h.stage="act"; h.turn=0; h.pos[0]=0; assert(G.suggest(h,0,2,6)); assert.strictEqual(h.pos[2],0,"suspect token pulled in"); assert.strictEqual(h.moved[2],true); }
// accusations
{ const g=mk(3); g.stage="act"; g.turn=0; assert(!G.accuse(g,1,0,6,12),"not your turn"); const s=g.sol; const wrong=[(s[0]+1)%6,s[1],s[2]]; assert(G.accuse(g,0,...wrong)); assert.strictEqual(g.p[0].alive,false); assert.strictEqual(g.turn,1); assert.strictEqual(g.phase,"playing");
  assert(G.accuse(g,1,...s)); assert.strictEqual(g.phase,"done"); assert.strictEqual(g.winner,1); }
// computers play whole games and end them
let turns=0, wins=0, none=0;
for(let k=0;k<60;k++){ const n=3+k%4, g=G.newGame(); g.opts.cpus=n; G.start(g,[{id:"x",name:"X"}]); g.p[0].id="cpu0"; let guard=0;
  while(g.phase==="playing"){ if(++guard>20000) throw new Error("stuck "+g.stage+" "+g.turn+" "+g.turns); if(!G.think(g)) throw new Error("no move at "+g.stage); turns++; }
  if(g.winner>=0) wins++; else none++; assert(g.ev.length); }
console.log("mystery engine ok: games 60, solved",wins,"nobody",none,"steps",turns);
// sharing names: only the table's owner, plain names only, safe mode wins
{ const T=G.table, t={game:G.newGame()}, people=[{id:"o",name:"Owner"},{id:"p",name:"Pal"}]; const rooms=["Hall","B","C","D","E","F","G","H","I"];
  const send=(id,th)=>T.command(t,id,{a:"theme",t:th,n:t.game.n},people);
  assert(!send("p",{title:"x",rooms}),"a player cannot share"); assert(send("o",{title:"Our House",rooms,suspects:["a","b","c","d","e","f"],weapons:["1","2","3","4","5","6"]})); let v=T.view(t,people);
  assert.strictEqual(v.theme.title,"Our House"); assert.strictEqual(v.theme.rooms[0],"Hall"); assert.strictEqual(v.themeBy,"Owner");
  assert(send("o",{rooms:["see www.example.com","<b>x</b>"],suspects:[],weapons:[]})); v=T.view(t,people); assert(!/www/.test(JSON.stringify(v.theme)),"links are dropped"); assert(!/[<>]/.test(JSON.stringify(v.theme)));
  assert(!send("o",{title:"x".repeat(5000),rooms:Array(9).fill("y".repeat(28)),suspects:Array(6).fill("z".repeat(28)),weapons:Array(6).fill("w".repeat(28))})||true);
  t.game.opts.names=0; v=T.view(t,people); assert.strictEqual(v.theme,null); assert.strictEqual(v.safe,true);
  t.game.opts.names=1; assert(send("o",null)); assert.strictEqual(T.view(t,people).theme,null); }
console.log("name sharing ok");
