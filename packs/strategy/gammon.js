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
let curLevel=2;
const GC={blot:1,point:1,prime:1.4,attack:.9,anchor:2.5,bar:14,extra:14};
G.GC=GC;
function evalOld(st,s){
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

/* ---- the better computer: shots, made points, primes ---- */
/* chance (out of 36) that side `by` hits a blot of side `s` at point i next turn */
function hitRolls(st,by,i){
  const p=st.pts; const dir=by?1:-1; /* by moves toward higher points if Black */
  const reach=(from)=>{ /* distance from `from` (bar = entry) to i */ return by? i-from : from-i; };
  const srcs=[]; if(st.bar[by]) srcs.push(by?-1:24); else for(let j=0;j<24;j++) if(own(p,by,j)) srcs.push(j);
  let n=0;
  for(let a=1;a<=6;a++) for(let b=1;b<=6;b++){ let hit=false;
    for(const f of srcs){ const d=reach(f); if(d<=0) continue;
      if(d===a||d===b){ hit=true; break; }
      const step=by?1:-1, open=(x)=>foe(p,by,x)<2; /* can a stack of ours land there: not blocked by the owner of the blot's friends */
      if(a+b===d){ const m1=f+step*a, m2=f+step*b; if((m1>=0&&m1<=23&&open(m1))||(m2>=0&&m2<=23&&open(m2))){ hit=true; break; } }
      if(a===b&&d%a===0&&d/a<=4){ let ok=true; for(let q=1;q<d/a;q++){ const m=f+step*a*q; if(m<0||m>23||!open(m)){ ok=false; break; } } if(ok){ hit=true; break; } } }
    if(hit) n++; }
  return n; }
function evalPos(st,s){
  if(curLevel<2) return evalOld(st,s);
  const o=1-s, p=st.pts, [ha,hb]=homeOf(s), [oa,ob]=homeOf(o);
  const myPips=pips(st,s), opPips=pips(st,o); let v=(opPips-myPips)+st.off[s]*1.5-st.off[o]*1.5;
  /* contact left? White at a higher point than some Black checker, or anyone on the bar */
  let contact=st.bar[0]||st.bar[1]; if(!contact){ let hiW=-1, loB=99; for(let i=0;i<24;i++){ if(p[i]>0) hiW=Math.max(hiW,i); if(p[i]<0) loB=Math.min(loB,i); } contact=hiW>loB; }
  if(!contact) return v;
  v-=st.bar[s]*GC.bar; v+=st.bar[o]*GC.bar;
  let run=0, bestRun=0, made=0;
  for(let i=0;i<24;i++){ const mine=own(p,s,i), theirs=foe(p,s,i), dist=s?24-i:i+1; /* my pip distance of this point */
    if(mine>=2){ made++; v+=(dist<=6?3.2:dist<=12?2.2:1.2)*GC.point; if(mine>=5) v-=(mine-4)*1.2; }
    if(mine===1){ const rolls=hitRolls(st,o,i); v-=rolls/36*(dist+GC.extra)*GC.blot; }
    if(theirs===1){ const rolls=hitRolls(st,s,i), odist=o?24-i:i+1; v+=rolls/36*(odist+GC.extra)*GC.attack; } }
  /* primes: consecutive made points */
  const pts=[...Array(24).keys()]; const seq=s?pts:pts.slice().reverse(); let cur=0; for(const i of seq){ if(own(p,s,i)>=2){ cur++; bestRun=Math.max(bestRun,cur); } else cur=0; } v+=bestRun>=3?(bestRun-2)*(bestRun-2)*GC.prime:0;
  /* anchors in their home, and a closed-out checker on the bar facing a strong board */
  for(let i=oa;i<=ob;i++) if(own(p,s,i)>=2) v+=GC.anchor;
  return v; }
G.choose=(g,s)=>{ curLevel=+g.opts.level||2; const all=plays(state(g),s,g.dice); let best=null,bv=-Infinity; for(const x of all){ const v=evalPos(x.end,s); if(v>bv){ bv=v; best=x; } } return best&&best.steps; };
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

/* ---------------- screens ---------------- */
if(!root.document){ (root.Games=root.Games||{}).gammon=G; return; }
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const T={}, rnd=n=>root.Cards.randInt(n), seats=p=>p.slice(0,2), CLS=["wh","bk"], PIPS="⚀⚁⚂⚃⚄⚅";
T.command=(t,id,c,people)=>{ const g=t.game; if(!seats(people).some(p=>p.id===id)) return false;
  if(c.a==="start") return c.n===g.n&&G.start(g,seats(people),rnd);
  const s=g.seats.indexOf(id); if(s<0||c.n!==g.n) return false;
  if(c.a==="roll") return G.roll(g,s,rnd); if(c.a==="double") return G.double(g,s); if(c.a==="take") return G.answer(g,s,true); if(c.a==="drop") return G.answer(g,s,false);
  if(c.a==="step") return G.step(g,s,c.from,c.to,c.die); if(c.a==="undo") return G.undo(g,s); if(c.a==="done") return G.finishTurn(g,s);
  if(c.a==="resign") return G.resign(g,s); return false; };
T.main={label:t=>t.game.phase==="done"?"Next game":"Start the game",quiet:true,onPhone:()=>true,can:(t,people)=>t.game.phase!=="playing"&&people.length>0,run:(t,people)=>G.start(t.game,seats(people),rnd),auto:()=>false};
T.skip={label:"Let the computer take this seat",confirm:"Hand this player's checkers to the computer?",can:t=>t.game.phase==="playing"&&!isCpu(t.game.seats[t.game.turn]),run:t=>G.takeOver(t.game,t.game.turn)};
T.view=(t,people)=>{ const g=t.game; return {game:"gammon",n:g.n,phase:g.phase,pts:g.pts,bar:g.bar,off:g.off,turn:g.turn,dice:g.dice,stage:g.stage,used:g.done.map(m=>m.die),
  next:g.phase==="playing"?G.nextSteps(g):[],turnDone:g.phase==="playing"&&G.turnDone(g),canDouble:[0,1].map(s=>G.canDouble(g,s)),offer:g.offer,cube:g.cube,cubeOwner:g.cubeOwner,cubeOn:g.opts.cube!=="off",
  score:g.score,names:g.names,ids:g.seats,note:g.note,last:g.last,winner:g.winner,pip:[0,1].map(s=>pips(g,s)),turnId:g.phase==="playing"?g.seats[g.offer!==null?1-g.offer:g.turn]:null,
  seatsHere:seats(people).map(p=>({id:p.id,name:p.name}))}; };
/* one point: up to 5 checkers drawn, then a number */
function stack(n,cls,top){ if(!n) return ""; let h=""; const show=Math.min(n,5); for(let j=0;j<show;j++) h+='<span class="ck '+cls+'">'+(j===show-1&&n>5?n:"")+'</span>'; return h; }
/* the board as `me` sees it: own home bottom right. Columns: 6 points, bar, 6 points, off tray */
function boardHtml(v,me,o){
  o=o||{}; const abs=r=>me?23-r:r, last=new Set(v.last||[]);
  const cell=(i,top)=>{ const n=v.pts[i], side=n>0?0:1, cnt=Math.abs(n); let cls="pt "+(top?"top":"bot")+((i%2)?" pa":" pb"), attr="";
    if(last.has(i)) cls+=" lastm"; if(o.sel===i) cls+=" sel";
    if(o.tgt&&o.tgt.has(i)){ cls+=" tgt"; attr=o.tgt.get(i); } else if(o.can&&o.can.has(i)){ cls+=" can"; attr=' data-sq="'+i+'"'; }
    return '<button class="'+cls+'" id="p'+i+'" '+(attr||"disabled")+' aria-label="point '+((me?23-i:i)+1)+(cnt?", "+cnt+" "+SIDES[side]:"")+'"><span class="pn">'+((me?23-i:i)+1)+'</span>'+stack(cnt,CLS[side],top)+'</button>'; };
  const bar=(s,top)=>{ let cls="barc "+(top?"top":"bot"), attr=""; if(o.sel===BAR&&s===me) cls+=" sel"; if(s===me&&o.can&&o.can.has(BAR)){ cls+=" can"; attr=' data-sq="-1"'; }
    return '<button class="'+cls+'" id="bar'+s+'" '+(attr||"disabled")+' aria-label="bar, '+v.bar[s]+' '+SIDES[s]+'">'+stack(v.bar[s],CLS[s],top)+'</button>'; };
  const off=(s,top)=>{ let cls="offc "+(top?"top":"bot"), attr=""; if(s===me&&o.tgt&&o.tgt.has(OFF)){ cls+=" tgt"; attr=o.tgt.get(OFF); }
    return '<button class="'+cls+'" id="off'+s+'" '+(attr||"disabled")+' aria-label="borne off, '+v.off[s]+' '+SIDES[s]+'"><span class="offn">'+(v.off[s]||"")+'</span></button>'; };
  let h='<div class="bgb" id="board">';
  for(let r=12;r<=17;r++) h+=cell(abs(r),true); h+=bar(1-me,true); for(let r=18;r<=23;r++) h+=cell(abs(r),true); h+=off(1-me,true);
  h+='<div class="mid">'+(o.mid||"")+'</div>';
  for(let r=11;r>=6;r--) h+=cell(abs(r),false); h+=bar(me,false); for(let r=5;r>=0;r--) h+=cell(abs(r),false); h+=off(me,false);
  return h+'</div>';
}
function diceHtml(v){ if(!v.dice) return ""; const d=v.dice[0]===v.dice[1]?[v.dice[0],v.dice[0],v.dice[0],v.dice[0]]:v.dice.slice(), used=v.used.slice();
  const a=root.Cards.spin("gammon",v.turn+":"+v.dice.join("")+":"+(v.stage||""));
  return d.map(x=>{ const j=used.indexOf(x); const u=j>=0; if(u) used.splice(j,1); return '<span class="die '+CLS[v.turn]+(u?" used":"")+a.c+'"'+a.s+'>'+PIPS[x-1]+'</span>'; }).join(""); }
const cubeHtml=v=>v.cubeOn?'<span class="cube" title="doubling cube">'+(v.cube===1?64:v.cube)+'</span>':"";
const midHtml=v=>diceHtml(v)+cubeHtml(v);
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
const scoreHtml=v=>'<p class="dim" id="score">'+[0,1].map(s=>esc(v.names[s])+" ("+SIDES[s]+") "+v.score[s]+" · pips "+v.pip[s]).join(" — ")+(v.cubeOn&&v.cube>1?" · cube "+v.cube+(v.cubeOwner!==null?" ("+esc(v.names[v.cubeOwner])+")":""):"")+'</p>';
const KEY='<details class="amkey"><summary>How to play</summary><ul class="dim">'+
  '<li>White moves its checkers toward its home (bottom right on your phone) and bears them off; Black goes the other way. First to bear off all 15 wins.</li>'+
  '<li>Roll, then move one checker the number on each die (the same checker may use both). Doubles move four times. You must use both dice if you can; if only one can be used, the larger.</li>'+
  '<li>You may land on an empty point, your own, or a point with one enemy checker (a blot): that hits it to the bar. Two or more enemy checkers block a point.</li>'+
  '<li>A checker on the bar must come back in, in the enemy home, before anything else moves.</li>'+
  '<li>When all 15 are in your home you bear off: a die takes a checker off from that point, or from the farthest point if the die is bigger.</li>'+
  '<li>Doubling cube: before rolling you may double the stakes. The other player takes (and then owns the cube) or drops and loses the current stake. Win by a gammon (loser bore off none) for double, a backgammon (and still on the bar or in your home) for triple.</li>'+
  '<li>Tap a checker, then a gold dot. Undo takes back this turn; Done hands over the dice. Pips = how far you still have to go.</li></ul></details>';
T.tableHtml=v=>v.phase==="waiting"?'<p>Backgammon for two, or one against the computer.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :'<div class="big">'+boardHtml(v,0,{mid:midHtml(v)})+scoreHtml(v)+'<p id="news">'+esc(v.note)+'</p>'+KEY+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?v.note:v.offer!==null?esc(v.names[v.offer])+" doubles. "+esc(v.names[1-v.offer])+" to answer.":esc(v.names[v.turn])+" ("+SIDES[v.turn]+") "+(v.stage==="roll"?"to roll.":"is moving.");
T.phoneHtml=(v,id,ui)=>{
  const here=v.seatsHere.some(s=>s.id===id), me=v.ids?v.ids.indexOf(id):-1;
  if(v.phase==="waiting") return head("Backgammon")+'<p class="dim">Race your 15 checkers home and off the board, hitting lone enemy checkers on the way.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>')+KEY;
  if(me<0) return head("Watching")+boardHtml(v,0,{mid:midHtml(v)})+scoreHtml(v)+KEY;
  if(ui.nc!==v.n){ ui.nc=v.n; ui.sel=null; }
  const mine=v.phase==="playing"&&v.turn===me&&v.offer===null, froms=new Set(mine?v.next.map(m=>m.from):[]), sel=froms.has(ui.sel)?ui.sel:null;
  let tgt=null; if(sel!==null){ tgt=new Map(); for(const m of v.next) if(m.from===sel&&!tgt.has(m.to)) tgt.set(m.to,cmd({a:"step",from:m.from,to:m.to,die:m.die,n:v.n})); }
  let title, btns="";
  if(v.phase==="done"){ title=v.winner===me?"You win!":"You lose"; btns='<p id="news">'+esc(v.note)+'</p><button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Next game</button>'; }
  else if(v.offer!==null&&v.offer!==me){ title=esc(v.names[v.offer])+" doubles to "+v.cube*2+"!"; btns='<div class="row two"><button id="take" '+cmd({a:"take",n:v.n})+'>Take</button><button id="drop" class="plain" '+cmd({a:"drop",n:v.n})+'>Drop (lose '+v.cube+')</button></div>'; }
  else if(v.offer===me) title="Waiting for "+esc(v.names[1-me])+" to take or drop…";
  else if(v.turn!==me) title=esc(v.names[v.turn])+" is "+(v.stage==="roll"?"rolling":"moving")+"…";
  else if(v.stage==="roll"){ title="Your roll"; btns='<div class="row two"><button id="roll" '+cmd({a:"roll",n:v.n})+'>Roll</button>'+(v.canDouble[me]?'<button id="double" class="plain" '+cmd({a:"double",n:v.n})+'>Double to '+v.cube*2+'</button>':"")+'</div>'; }
  else { title=v.turnDone?(v.stage==="none"?"No move possible":"Done?"):sel===null?"Tap a checker to move":"Tap where it goes";
    btns='<div class="row two">'+(v.used.length?'<button id="undo" class="plain" '+cmd({a:"undo",n:v.n})+'>Undo</button>':"")+(v.turnDone?'<button id="done" '+cmd({a:"done",n:v.n})+'>'+(v.stage==="none"?"Pass":"Done")+'</button>':"")+'</div>'; }
  let h=head(title)+boardHtml(v,me,{sel,tgt,can:sel===null?froms:new Set([...froms]),mid:midHtml(v)})+btns+scoreHtml(v);
  if(v.phase==="playing"&&v.note) h+='<p class="dim" id="news">'+esc(v.note)+'</p>';
  if(v.phase==="playing") h+='<button id="resign" class="plain" data-confirm="Resign this game and lose the stake?" '+cmd({a:"resign",n:v.n})+'>Resign (lose '+v.cube+')</button>';
  return h+KEY;
};
T.tap=(d,ui)=>{ const i=+d.sq; ui.sel=ui.sel===i?null:i; };
T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>700; T.bot=t=>G.think(t.game,rnd);
T.newGame=old=>old&&old.v===1&&old.pts&&old.score?old:G.newGame();
T.options=[{key:"cube",label:"Doubling cube",choices:[["on","On"],["off","Off"]]},{key:"to",label:"Match",choices:[["0","Money play"],["5","to 5"],["7","to 7"]]}];
G.table=T;
(root.Games=root.Games||{}).gammon=G;
})(typeof window!=="undefined"?window:globalThis);
