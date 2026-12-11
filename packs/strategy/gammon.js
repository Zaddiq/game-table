"use strict";
/* Backgammon, standard rules. Points 0-23. White (side 0) moves 23 -> 0 and bears off from its home, points 0-5; Black (side 1) moves 0 -> 23,
   home 18-23. pts[i] > 0 = that many White checkers, < 0 = Black. A step is {from,to,die}: from BAR (-1) when entering, to OFF (-2) when bearing off.
   You must use both dice if you can (four moves on doubles); if only one can be used, the larger when possible. One checker of the enemy alone
   on a point is hit and goes to the bar; two or more block. Doubling cube: before rolling you may double; the other player takes (cube doubles,
   they own it) or drops (loses the current value). Win = 1 x cube, gammon (loser bore off none) 2x, backgammon (and still on the bar or in the
   winner's home) 3x. */
(function(root){
const BAR=-1, OFF=-2, SIDES=["White","Black"];
const START=()=>{ const p=Array(24).fill(0); p[23]=2; p[12]=5; p[7]=3; p[5]=5; p[0]=-2; p[11]=-5; p[16]=-3; p[18]=-5; return p; };
const sgn=s=>s?-1:1, own=(p,s,i)=>p[i]*sgn(s)>0?Math.abs(p[i]):0, foe=(p,s,i)=>p[i]*sgn(s)<0?Math.abs(p[i]):0;
const homeOf=s=>s?[18,23]:[0,5];
/* distance still to travel for one checker: pip count */
const pips=(st,s)=>{ let n=st.bar[s]*25; for(let i=0;i<24;i++) n+=own(st.pts,s,i)*(s?24-i:i+1); return n; };
function allHome(st,s){ if(st.bar[s]) return false; const [a,b]=homeOf(s); for(let i=0;i<24;i++) if((i<a||i>b)&&own(st.pts,s,i)) return false; return true; }
/* single steps with one die from a position */
function stepsFor(st,s,die){
  const out=[], p=st.pts;
  if(st.bar[s]){ const t=s?die-1:24-die; if(foe(p,s,t)<2) out.push({from:BAR,to:t,die}); return out; }
  const home=allHome(st,s);
  for(let i=0;i<24;i++){ if(!own(p,s,i)) continue; const t=s?i+die:i-die;
    if(t>=0&&t<=23){ if(foe(p,s,t)<2) out.push({from:i,to:t,die}); continue; }
    if(!home) continue;
    const dist=s?24-i:i+1; if(dist===die){ out.push({from:i,to:OFF,die}); continue; }
    /* a larger die may bear off the farthest checker only */
    let farther=false; if(s){ for(let j=18;j<i;j++) if(own(p,s,j)) farther=true; } else { for(let j=i+1;j<=5;j++) if(own(p,s,j)) farther=true; }
    if(!farther) out.push({from:i,to:OFF,die}); }
  return out;
}
function apply(st,s,m){ /* returns new state */
  const n={pts:st.pts.slice(),bar:st.bar.slice(),off:st.off.slice()}, d=sgn(s); let hit=false;
  if(m.from===BAR) n.bar[s]--; else n.pts[m.from]-=d;
  if(m.to===OFF) n.off[s]++; else { if(foe(n.pts,s,m.to)===1){ n.pts[m.to]=0; n.bar[1-s]++; hit=true; } n.pts[m.to]+=d; }
  n.hit=hit; return n;
}
const key=st=>st.pts.join(",")+"|"+st.bar+"|"+st.off;
/* every legal full play for a roll: arrays of steps, after the must-use-most-dice and larger-die rules; duplicates by end position removed */
function plays(st,s,dice){
  const seqs=dice[0]===dice[1]?[[dice[0],dice[0],dice[0],dice[0]]]:[[dice[0],dice[1]],[dice[1],dice[0]]];
  let all=[], best=0;
  const go=(cur,rest,done)=>{ if(done.length>best){ best=done.length; all=[]; }
    let any=false;
    if(rest.length&&cur.off[s]<15) for(const m of stepsFor(cur,s,rest[0])){ any=true; go(apply(cur,s,m),rest.slice(1),done.concat([m])); }
    if(!any&&done.length===best) all.push({steps:done,end:cur}); };
  for(const q of seqs) go(st,q,[]);
  if(best===1&&dice[0]!==dice[1]){ const big=Math.max(...dice); if(all.some(x=>x.steps[0].die===big)) all=all.filter(x=>x.steps[0].die===big); }
  const seen=new Map(); for(const x of all){ const k=key(x.end)+"#"+x.steps.map(m=>m.from+">"+m.to).join(); if(!seen.has(k)) seen.set(k,x); }
  return [...seen.values()];
}

const G={id:"gammon",name:"Backgammon",maxPlayers:2,BAR,OFF,SIDES,START,pips,plays,stepsFor,apply,allHome};
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu"); G.isCpu=isCpu;
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{cube:"on",to:"0"},seats:[null,null],names:["",""],score:[0,0],games:0,
  pts:START(),bar:[0,0],off:[0,0],turn:0,dice:null,stage:"roll",legal:[],done:[],start:null,cube:1,cubeOwner:null,offer:null,winner:null,won:0,note:"",last:[]});
G.start=(g,people,rnd)=>{
  if(g.phase==="playing"||!people.length) return false; const h=people.slice(0,2);
  const seatsNow=h.length===2?[h[0].id,h[1].id]:[h[0].id,"cpu1"];
  if(g.seats.join()!==seatsNow.join()){ g.score=[0,0]; g.games=0; }
  g.seats=seatsNow; g.names=h.length===2?[h[0].name,h[1].name]:[h[0].name,"Computer"];
  /* opening roll: one die each, higher goes first and plays both */
  let a,b; do{ a=1+rnd(6); b=1+rnd(6); }while(a===b);
  Object.assign(g,{phase:"playing",pts:START(),bar:[0,0],off:[0,0],turn:a>b?0:1,cube:1,cubeOwner:null,offer:null,winner:null,won:0,last:[],n:g.n+1});
  g.note=SIDES[0]+" rolled "+a+", "+SIDES[1]+" rolled "+b+". "+SIDES[g.turn]+" starts.";
  setRoll(g,[a,b]); return true;
};
const state=g=>({pts:g.pts,bar:g.bar,off:g.off});
function setRoll(g,d){ g.dice=d; g.stage="move"; g.start=JSON.parse(JSON.stringify(state(g))); g.done=[]; g.legal=plays(state(g),g.turn,d).map(x=>x.steps);
  if(!g.legal.length||!g.legal[0].length){ g.legal=[]; g.stage="none"; g.note+=(g.note?" ":"")+SIDES[g.turn]+" rolled "+d.join("-")+" and cannot move."; } }
/* steps the player may make next, given what they have already played this turn */
G.nextSteps=g=>{ if(g.stage!=="move") return []; const k=g.done.length, pre=g.done.map(m=>m.from+">"+m.to+">"+m.die).join(), out=new Map();
  for(const seq of g.legal){ if(seq.length<=k) continue; if(seq.slice(0,k).map(m=>m.from+">"+m.to+">"+m.die).join()!==pre) continue; const m=seq[k]; out.set(m.from+">"+m.to+">"+m.die,m); }
  return [...out.values()]; };
G.turnDone=g=>g.stage==="none"||(g.stage==="move"&&g.legal.length&&g.done.length===g.legal[0].length);
G.canDouble=(g,s)=>g.phase==="playing"&&g.opts.cube!=="off"&&g.turn===s&&g.stage==="roll"&&g.offer===null&&(g.cubeOwner===null||g.cubeOwner===s)&&g.cube<64;
G.roll=(g,s,rnd)=>{ if(g.phase!=="playing"||g.turn!==s||g.stage!=="roll"||g.offer!==null) return false; g.note=""; g.last=[]; setRoll(g,[1+rnd(6),1+rnd(6)]); g.n++; return true; };
G.double=(g,s)=>{ if(!G.canDouble(g,s)) return false; g.offer=s; g.note=g.names[s]+" doubles to "+g.cube*2+"."; g.n++; return true; };
G.answer=(g,s,take)=>{ if(g.phase!=="playing"||g.offer===null||g.offer===s) return false;
  if(!take) return finish(g,g.offer,g.cube,g.names[s]+" dropped the double.");
  g.cube*=2; g.cubeOwner=s; g.offer=null; g.note=g.names[s]+" took. The cube is at "+g.cube+"."; g.n++; return true; };
G.step=(g,s,from,to,die)=>{ if(g.phase!=="playing"||g.turn!==s) return false;
  const m=G.nextSteps(g).find(x=>x.from===+from&&x.to===+to&&(die==null||x.die===+die)); if(!m) return false;
  const n=apply(state(g),s,m); g.pts=n.pts; g.bar=n.bar; g.off=n.off; g.done.push(m); g.n++; return true; };
G.undo=(g,s)=>{ if(g.phase!=="playing"||g.turn!==s||g.stage!=="move"||!g.done.length) return false; const st=JSON.parse(JSON.stringify(g.start));
  g.pts=st.pts; g.bar=st.bar; g.off=st.off; g.done=[]; g.n++; return true; };
/* end the turn: all dice used (or none could be) */
G.finishTurn=(g,s)=>{ if(g.phase!=="playing"||g.turn!==s||!G.turnDone(g)) return false;
  g.last=g.done.map(m=>[m.from,m.to]).flat(); const stuck=g.stage==="none";
  if(g.off[s]===15){ const lo=1-s, inHome=(()=>{ const [a,b]=homeOf(s); for(let i=a;i<=b;i++) if(own(g.pts,lo,i)) return true; return false; })();
    const mult=g.off[lo]?1:(g.bar[lo]||inHome)?3:2; return finish(g,s,g.cube*mult,mult===3?"Backgammon!":mult===2?"Gammon!":""); }
  g.turn=1-s; g.stage="roll"; g.dice=null; g.done=[]; g.legal=[]; if(!stuck) g.note=""; g.n++; return true; };
function finish(g,w,pts,how){ g.phase="done"; g.winner=w; g.won=pts; g.score[w]+=pts; g.games++; g.offer=null;
  g.note=(how?how+" ":"")+g.names[w]+" wins "+pts+" point"+(pts>1?"s":"")+". Score "+g.names[0]+" "+g.score[0]+", "+g.names[1]+" "+g.score[1]+".";
  const to=+g.opts.to; if(to&&g.score[w]>=to) g.note+=" "+g.names[w]+" wins the match to "+to+"!"; g.n++; return true; }
G.resign=(g,s)=>g.phase==="playing"&&finish(g,1-s,g.cube,g.names[s]+" resigned.");
G.takeOver=(g,s)=>{ if(isCpu(g.seats[s])||g.phase!=="playing") return false; g.seats[s]="cpu1"; g.names[s]+=" (computer)"; g.n++; return true; };

/* the computer: score every full play by where its checkers end up */
function evalPos(st,s){
  let v=-pips(st,s)+pips(st,1-s)*1.0+st.off[s]*2;
  const enemyBack=[]; for(let i=0;i<24;i++) if(foe(st.pts,s,i)) enemyBack.push(i);
  const [ha,hb]=homeOf(s);
  for(let i=0;i<24;i++){ const n=own(st.pts,s,i); if(!n) continue;
    if(n>=2){ v+=i>=ha&&i<=hb?4:2; if(n>=5) v-=(n-4); }
    else { /* a blot: how many enemy checkers could reach it (behind it from their side) */
      let shots=st.bar[1-s]?2:0; for(const e of enemyBack){ const d=s?i-e:e-i; if(d<0&&-d<=12) shots+=(-d<=6?2:1); }
      const race=pips(st,s)<70&&!enemyBack.some(e=>s?e>i:e<i); if(!race) v-=shots*1.5+(i>=ha&&i<=hb?2:0); } }
  v+=st.bar[1-s]*8;
  return v; }
G.choose=(g,s)=>{ const all=plays(state(g),s,g.dice); let best=null,bv=-Infinity; for(const x of all){ const v=evalPos(x.end,s); if(v>bv){ bv=v; best=x; } } return best&&best.steps; };
G.think=(g,rnd)=>{
  if(g.phase!=="playing") return false;
  if(g.offer!==null&&isCpu(g.seats[1-g.offer])){ const s=1-g.offer, lead=pips(state(g),g.offer)-pips(state(g),s); return G.answer(g,s,lead>-20); }
  const s=g.turn; if(!isCpu(g.seats[s])||g.offer!==null) return false;
  if(g.stage==="roll"){ const lead=pips(state(g),1-s)-pips(state(g),s), total=pips(state(g),s);
    if(G.canDouble(g,s)&&lead>total*0.12&&lead<total*0.3&&!g.bar[s]) return G.double(g,s);
    return G.roll(g,s,rnd); }
  if(G.turnDone(g)) return G.finishTurn(g,s);
  if(!g.cpuPlan||g.cpuPlanN!==g.n){ g.cpuPlan=G.choose(g,s)||[]; }
  const m=g.cpuPlan[g.done.length]; if(!m) return G.finishTurn(g,s);
  const ok=G.step(g,s,m.from,m.to,m.die); g.cpuPlanN=g.n; return ok; };

(root.Games=root.Games||{}).gammon=G;
})(typeof window!=="undefined"?window:globalThis);
