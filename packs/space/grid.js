"use strict";
/* Grid Command: hide and hunt on a 4x4 grid of lights, 2 to 4 ships, computers if wanted.
   Rules follow the handheld battle games of 1979 (US patent 4270755, long expired); names, art and code are our own.
   A galaxy of 16 sectors; each sector magnifies into 16 spots where the fighting happens. */
(function(root){
const LEVELS={basic:{name:"Basic",energy:10},inter:{name:"Intermediate",energy:20},adv:{name:"Advanced",energy:40}};
const DIRS={up:[-1,0],down:[1,0],left:[0,-1],right:[0,1]};
const cellName=i=>"ABCD"[i>>2]+(i%4+1);
const step=(i,d)=>{ const r=(i>>2)+DIRS[d][0], c=i%4+DIRS[d][1]; return r<0||r>3||c<0||c>3?-1:r*4+c; };
const dist=(a,b)=>Math.abs((a>>2)-(b>>2))+Math.abs(a%4-b%4);
const all16=[...Array(16).keys()];
/* the power-up's habit: with one human playing (and unless set to random) it travels this circuit, so it can be learned;
   with two or more humans it is always random, so nobody has an edge */
const ORBIT=[0,6,13,11,2,4,15,9,3,5,14,8,1,7,12,10];
function nextStar(g,rnd){
  const free=i=>i!==g.star&&i!==g.hole&&!g.warps.includes(i);
  if(!g.habit) return pick(all16.filter(free),rnd);
  let k=ORBIT.indexOf(g.star); do{ k=(k+1)%16; }while(!free(ORBIT[k])); return ORBIT[k];
}
const pick=(list,rnd)=>list[rnd(list.length)];
const levelOf=n=>["basic","inter","adv"][n-1]||"basic";
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const newGame=()=>({v:1,n:0,phase:"waiting",opts:{level:1,cpus:1,orbit:1},level:"basic",players:[],turn:0,planets:[],star:-1,hole:-1,warps:[],log:[],winner:null});
const living=g=>g.players.filter(p=>p.energy>0);
const combat=g=>g.level==="basic";
const sharing=(g,p)=>living(g).filter(q=>q!==p&&q.sector===p.sector);
const redAlert=(g,p)=>!combat(g)&&sharing(g,p).length>0;
const nearAlert=(g,p)=>!combat(g)&&living(g).some(q=>q!==p&&dist(q.sector,p.sector)===1);
const fighting=(g,p)=>combat(g)||p.stations;
const say=(g,text)=>{ g.log.push(text); if(g.log.length>5) g.log.shift(); };
/* a spot in the sector that no other ship holds and that is not a planet */
function freeSpot(g,p,rnd,not){
  const taken=new Set(sharing(g,p).map(q=>q.cell).concat(g.planets[p.sector],not===undefined?[]:[not]));
  return pick(all16.filter(i=>!taken.has(i)),rnd);
}
function start(g,people,rnd){
  if(g.phase==="playing"||!people.length) return false;
  const humans=people.slice(0,4), want=Math.min(4-humans.length,Math.max(g.opts.cpus,humans.length<2?1:0));
  const who=humans.map(p=>({id:p.id,name:p.name})).concat(Array.from({length:want},(_,i)=>({id:"cpu"+(i+1),name:want>1?"Computer "+(i+1):"Computer"})));
  g.level=levelOf(g.opts.level);
  g.habit=humans.length===1&&g.opts.orbit!==2;
  g.planets=all16.map(()=>{ const spots=all16.slice(), out=[], k=1+rnd(4); while(out.length<k) out.push(spots.splice(rnd(spots.length),1)[0]); return out; });
  const sectors=all16.slice(), draw=()=>sectors.splice(rnd(sectors.length),1)[0];
  const home=g.level==="basic"?rnd(16):-1;
  g.players=who.map(p=>Object.assign(p,{energy:LEVELS[g.level].energy,sector:home>=0?home:draw(),cell:-1,stations:false,screen:false,scanned:false,note:[],after:null,scan:null,memory:{}}));
  for(const p of g.players) p.cell=freeSpot(g,p,rnd);
  g.star=g.hole=-1; g.warps=[];
  if(g.level!=="basic"){ g.hole=draw(); g.star=draw(); }
  if(g.level==="adv") g.warps=[draw(),draw()];
  Object.assign(g,{phase:"playing",turn:rnd(g.players.length),log:[],winner:null,n:g.n+1});
  begin(g);
  return true;
}
function begin(g){ const p=g.players[g.turn]; p.stations=false; p.screen=false; p.scanned=false; p.scan=null; p.after=null; }
/* what one ship's lights show right now */
function lights(g,p){
  if(fighting(g,p)){ const steady=g.planets[p.sector].concat(sharing(g,p).filter(q=>!q.screen).map(q=>q.cell));
    return {combat:true,me:p.cell,lit:[...new Set(steady)].filter(i=>i!==p.cell).sort((a,b)=>a-b),sector:p.sector}; }
  return {combat:false,me:p.sector,lit:[],sector:p.sector};
}
function finish(g,p){
  p.after=p.energy>0?lights(g,p):null;
  for(const q of g.players) if(q.energy<=0&&!q.gone){ q.gone=true; say(g,q.name+" is out of energy."); }
  const left=living(g);
  if(left.length<2){ g.phase="done"; g.winner=(left[0]||p).id; say(g,(left[0]||p).name+" wins!"); }
  else { do{ g.turn=(g.turn+1)%g.players.length; }while(g.players[g.turn].energy<=0); begin(g); }
  g.n++; return true;
}
/* arriving in a new sector of the galaxy */
function arrive(g,p,to,rnd){
  if(g.warps.includes(to)){ to=pick(all16.filter(i=>i!==to&&i!==p.sector&&!g.warps.includes(i)),rnd); p.note.push("A wormhole threw you off course."); }
  p.sector=to;
  if(g.planets[to].includes(p.cell)||sharing(g,p).some(q=>q.cell===p.cell)) p.cell=freeSpot(g,p,rnd);
  if(to===g.hole){ p.energy-=3; p.note.push("Black hole! You lose 3."); }
  if(to===g.star){ p.energy+=5; p.note.push("You found the power-up: +5. It has moved on."); g.star=nextStar(g,rnd); }
}
/* the actions the ship on turn may take */
function can(g,p){
  const moves=Object.keys(DIRS), red=redAlert(g,p);
  if(red&&!p.stations) return {stations:true,evade:p.energy>2,move:[],fire:[],scan:false,screen:false};
  const fight=fighting(g,p), at=fight?p.cell:p.sector;
  return {stations:false,evade:false,move:moves.filter(d=>step(at,d)>=0),
    fire:fight&&!p.screen?moves.filter(d=>step(p.cell,d)>=0):[],
    scan:g.level==="adv"&&!fight&&!p.scanned&&p.energy>1,
    screen:g.level==="adv"&&fight&&!p.screen&&p.energy>1};
}
function act(g,id,c,rnd){
  const p=g.players[g.turn];
  if(g.phase!=="playing"||!p||p.id!==id) return false;
  const ok=can(g,p);
  const clear=()=>{ p.note=[]; };
  if(c.a==="stations"){ if(!ok.stations) return false; p.stations=true; clear(); g.n++; return true; }
  if(c.a==="evade"){ if(!ok.evade) return false; clear(); p.energy-=2;
    const near=all16.filter(i=>dist(i,p.sector)===1), quiet=near.filter(i=>!living(g).some(q=>q!==p&&q.sector===i));
    if(p.energy>0) arrive(g,p,pick(quiet.length?quiet:near,rnd),rnd);
    p.note.unshift("Evasive maneuvers: you slipped away."); say(g,p.name+" took evasive action."); return finish(g,p); }
  if(c.a==="scan"){ if(!ok.scan) return false; clear(); p.energy-=1; p.scanned=true;
    const foes=living(g).filter(q=>q!==p), near=foes.reduce((a,q)=>dist(q.sector,p.sector)<dist(a.sector,p.sector)?q:a,foes[0]);
    p.scan={what:c.what==="star"?"star":"ship",sector:c.what==="star"?g.star:near.sector}; say(g,p.name+" ran a scan."); g.n++; return true; }
  if(c.a==="screen"){ if(!ok.screen) return false; clear(); p.energy-=1; p.screen=true; p.note.push("Screen up: you can't be seen until your next turn. Now move."); g.n++; return true; }
  if(c.a==="move"){ if(!ok.move.includes(c.dir)) return false; clear();
    if(fighting(g,p)){ const to=step(p.cell,c.dir);
      if(sharing(g,p).some(q=>q.cell===to)){ p.cell=freeSpot(g,p,rnd,to); p.note.push("You bumped into a ship and were thrown to "+cellName(p.cell)+"."); }
      else p.cell=to;
    } else { p.energy-=1; if(p.energy>0) arrive(g,p,step(p.sector,c.dir),rnd); }
    say(g,p.name+" moved."); return finish(g,p); }
  if(c.a==="fire"){ if(!ok.fire.includes(c.dir)) return false; clear(); p.energy-=1;
    let at=step(p.cell,c.dir), hit=null;
    while(at>=0&&!hit){ hit=sharing(g,p).find(q=>q.cell===at)||null; if(g.planets[p.sector].includes(at)) break; at=step(at,c.dir); }
    if(hit){ hit.energy-=3; hit.cell=freeSpot(g,hit,rnd,hit.cell); hit.after=null; hit.note=["You were hit by "+p.name+": -3. You were thrown to "+cellName(hit.cell)+"."];
      p.note.push("Direct hit!"); say(g,p.name+" fired and hit "+hit.name+"!"); }
    else { p.note.push("Your shot missed."); say(g,p.name+" fired and missed."); }
    return finish(g,p); }
  return false;
}
function takeOver(g){ const p=g.players[g.turn]; if(g.phase!=="playing"||!p||isCpu(p.id)) return false; p.id="cpu-"+g.turn; p.name+=" (computer)"; g.n++; return true; }
/* the computer ship: it knows only its own lights, scans and what it remembers seeing */
function think(g,rnd){
  const p=g.players[g.turn];
  if(g.phase!=="playing"||!p||!isCpu(p.id)) return false;
  const ok=can(g,p), go=c=>act(g,p.id,c,rnd);
  if(ok.stations) return ok.evade&&p.energy<=4&&rnd(3)>0?go({a:"evade"}):go({a:"stations"});
  if(!fighting(g,p)){
    if(ok.scan&&p.energy>8&&rnd(3)===0){ go({a:"scan",what:"ship"}); p.hunt=p.scan.sector; return true; }
    if(p.hunt===p.sector) p.hunt=undefined;
    const toward=p.hunt===undefined?[]:ok.move.filter(d=>dist(step(p.sector,d),p.hunt)<dist(p.sector,p.hunt));
    return go({a:"move",dir:pick(toward.length?toward:ok.move,rnd)});
  }
  const view=lights(g,p), m=p.memory[p.sector]||(p.memory[p.sector]={dark:[],looks:0});
  /* a light where it once saw darkness has to be a ship */
  const ships=view.lit.filter(i=>m.dark.includes(i)), unsure=m.looks<2?view.lit.filter(i=>!ships.includes(i)):[];
  m.dark=[...new Set(m.dark.concat(all16.filter(i=>!view.lit.includes(i)&&i!==p.cell)))]; m.looks++;
  const first=(from,d)=>{ let at=step(from,d); while(at>=0&&!view.lit.includes(at)) at=step(at,d); return at; };
  const sure=ok.fire.filter(d=>ships.includes(first(p.cell,d)));
  if(sure.length&&rnd(10)>0) return go({a:"fire",dir:pick(sure,rnd)});
  const guess=ok.fire.filter(d=>unsure.includes(first(p.cell,d)));
  if(guess.length&&p.energy>3&&rnd(2)===0) return go({a:"fire",dir:pick(guess,rnd)});
  const aim=ok.move.filter(d=>{ const to=step(p.cell,d); return !view.lit.includes(to)&&Object.keys(DIRS).some(e=>ships.includes(first(to,e))); });
  return go({a:"move",dir:pick(aim.length&&rnd(4)>0?aim:ok.move,rnd)});
}
(root.Games=root.Games||{}).grid={id:"grid",name:"Grid Command",maxPlayers:4,ORBIT,LEVELS,levelOf,DIRS,cellName,step,dist,isCpu,newGame,start,act,can,lights,fighting,redAlert,nearAlert,takeOver,think};
})(typeof window!=="undefined"?window:globalThis);
