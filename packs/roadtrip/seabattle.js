"use strict";
/* Sea Battle rules for two players. A cell is 0 to 99: row A to J, column 1 to 10. Ships may touch but not overlap. */
(function(root){
const SIZE=10, SHIPS=[["Carrier",5],["Cruiser",4],["Submarine",3],["Destroyer",3],["Patrol boat",2]];
const name=c=>"ABCDEFGHIJ"[Math.floor(c/SIZE)]+(c%SIZE+1);
/* the cells a ship of this length would cover from a start cell, or null if it would hang off the grid */
function span(start,len,down){ const r=Math.floor(start/SIZE), k=start%SIZE; if((down?r:k)+len>SIZE) return null; return Array.from({length:len},(_,i)=>start+i*(down?SIZE:1)); }
/* fleet: one list of cells per ship, in SHIPS order */
function legal(fleet){
  if(!Array.isArray(fleet)||fleet.length!==SHIPS.length) return false;
  const used=new Set();
  return fleet.every((cells,i)=>{ if(!Array.isArray(cells)||cells.length!==SHIPS[i][1]||!cells.every(c=>Number.isInteger(c)&&c>=0&&c<SIZE*SIZE&&!used.has(c))) return false;
    const want=[false,true].some(d=>{ const s=span(cells[0],cells.length,d); return s&&s.every((c,k)=>c===cells[k]); });
    cells.forEach(c=>used.add(c)); return want; });
}
/* fill in whatever is not yet placed (null entries) at random */
function scatter(rnd,have){
  for(;;){ const fleet=SHIPS.map((s,i)=>have&&have[i]||null), used=new Set(fleet.flatMap(f=>f||[])); let ok=true;
    for(let i=0;i<SHIPS.length&&ok;i++){ if(fleet[i]) continue; let put=null;
      for(let tries=0;tries<200&&!put;tries++){ const s=span(rnd(SIZE*SIZE),SHIPS[i][1],rnd(2)===1); if(s&&s.every(c=>!used.has(c))) put=s; }
      if(put){ fleet[i]=put; put.forEach(c=>used.add(c)); } else ok=false; }
    if(ok) return fleet;
    have=null; }
}
const newGame=()=>({v:1,round:1,n:0,opts:{names:1,salvo:1},left:0,seq:0,log:[],theme:null,themeBy:null,phase:"setup",sides:[],names:{},fleets:{},shots:{},wins:{},turn:null,first:null,winner:null,last:null});
function ready(g,id,who,fleet,rnd){
  if(g.phase!=="setup"||g.fleets[id]||!legal(fleet)) return false;
  if(!g.sides.includes(id)){ if(g.sides.length>=2) return false; g.sides.push(id); }
  g.names[id]=who; g.fleets[id]=fleet.map(c=>c.slice()); g.shots[id]=[]; g.n++;
  if(g.sides.length===2&&g.sides.every(s=>g.fleets[s])){ g.phase="playing"; g.turn=g.sides.includes(g.first)?g.first:g.sides[rnd(2)]; startTurn(g); }
  return true;
}
const other=(g,id)=>g.sides.find(s=>s!==id);
const hitShip=(g,target,c)=>g.fleets[target].findIndex(s=>s.includes(c));
const sunk=(g,shooter,i)=>g.fleets[other(g,shooter)][i].every(c=>g.shots[shooter].includes(c));
/* shots in a turn: 1 (classic), a fixed salvo, or (salvo 0) one for every ship you still have afloat */
const afloat=(g,id)=>g.fleets[id].filter((s,i)=>!sunk(g,other(g,id),i)).length;
function startTurn(g){ const id=g.turn, salvo=g.opts&&g.opts.salvo!==undefined?g.opts.salvo:1, want=salvo===0?afloat(g,id):salvo, free=SIZE*SIZE-g.shots[id].length; g.left=Math.max(1,Math.min(want,free)); }
function fire(g,id,c){
  if(g.phase!=="playing"||g.turn!==id||!Number.isInteger(c)||c<0||c>=SIZE*SIZE||g.shots[id].includes(c)) return false;
  g.shots[id].push(c); g.n++;
  const foe=other(g,id), i=hitShip(g,foe,c), down=i>=0&&sunk(g,id,i);
  g.last={by:id,c,hit:i>=0,sunk:down?SHIPS[i][0]:null,ship:down?i:-1};
  g.log=(g.log||[]).concat({k:++g.seq,by:id,c,hit:i>=0,sunk:down,ship:down?i:-1}).slice(-14);
  if(g.fleets[foe].every((s,k)=>sunk(g,id,k))){ g.phase="over"; g.winner=id; g.turn=null; g.left=0; g.wins[id]=(g.wins[id]||0)+1; }
  else if(--g.left<=0){ g.turn=foe; startTurn(g); }
  return true;
}
/* a whole salvo at once: all the squares are checked first, then fired in order */
function salvo(g,id,cells){
  if(g.phase!=="playing"||g.turn!==id||!Array.isArray(cells)||cells.length!==g.left||new Set(cells).size!==cells.length) return false;
  if(!cells.every(c=>Number.isInteger(c)&&c>=0&&c<SIZE*SIZE&&!g.shots[id].includes(c))) return false;
  for(const c of cells) if(!fire(g,id,c)) return false; return true;
}
/* clear the water for another game; the loser of the last one shoots first */
function again(g,keepSides){
  g.first=g.winner?other(g,g.winner):null;
  Object.assign(g,{round:g.round+1,n:g.n+1,phase:"setup",fleets:{},shots:{},turn:null,winner:null,last:null,left:0,log:[]});
  if(!keepSides){ g.sides=[]; g.first=null; }
}
/* the computer's aim. It uses only what a player would know: its own hits, misses and which ships have gone down. */
function aim(g,id,rnd){
  const foe=other(g,id), shot=new Set(g.shots[id]);
  const open=g.fleets[foe].map((s,i)=>i).filter(i=>!sunk(g,id,i));
  const wounded=g.shots[id].filter(c=>{ const i=hitShip(g,foe,c); return i>=0&&open.includes(i); });
  const step=(c,d)=>{ const r=Math.floor(c/SIZE)+(d===SIZE?1:d===-SIZE?-1:0), k=c%SIZE+(d===1?1:d===-1?-1:0); return r>=0&&r<SIZE&&k>=0&&k<SIZE?r*SIZE+k:null; };
  const pick=list=>list[rnd(list.length)];
  const inLine=[], near=[];
  for(const c of wounded) for(const d of [1,-1,SIZE,-SIZE]){ const n=step(c,d); if(n===null||shot.has(n)) continue; near.push(n); const back=step(c,-d); if(back!==null&&wounded.includes(back)) inLine.push(n); }
  if(inLine.length) return pick(inLine);
  if(near.length) return pick(near);
  const all=Array.from({length:SIZE*SIZE},(_,c)=>c).filter(c=>!shot.has(c)), checker=all.filter(c=>(Math.floor(c/SIZE)+c%SIZE)%2===0);
  return pick(checker.length?checker:all);
}
/* what everyone may see: shots and what they struck, never where the unhit ships are (until the game is over) */
function view(g){
  return {phase:g.phase,n:g.n,round:g.round,turn:g.turn,winner:g.winner,last:g.last,left:g.left||0,salvo:g.opts&&g.opts.salvo!==undefined?g.opts.salvo:1,log:g.log||[],
    sides:g.sides.map(id=>{ const foe=other(g,id), live=!!(g.shots[id]&&foe&&g.fleets[foe]);
      return {id,name:g.names[id],ready:!!g.fleets[id],wins:g.wins[id]||0,
        shots:live?g.shots[id].map(c=>({c,hit:hitShip(g,foe,c)>=0})):[],
        sunk:live?SHIPS.map((s,i)=>i).filter(i=>sunk(g,id,i)).map(i=>({name:SHIPS[i][0],cells:g.fleets[foe][i]})):[],
        fleet:g.phase==="over"&&g.fleets[id]?g.fleets[id]:null}; })};
}
(root.Games=root.Games||{}).seabattle={id:"seabattle",name:"Sea Battle",maxPlayers:2,SIZE,SHIPS,cellName:name,span,legal,scatter,newGame,ready,fire,salvo,aim,again,view};
})(typeof window!=="undefined"?window:globalThis);
