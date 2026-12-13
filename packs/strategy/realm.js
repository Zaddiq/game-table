"use strict";
/* Realmwar: an original conquest game on the classic dice-and-armies rules, with its own map of 30 territories in 6 regions.
   2 to 4 players (computer fills empty seats). Territories are dealt at random, each with 1 army; then everyone places the rest (3 at a time in turn).
   A turn: 1 reinforce (territories / 3, at least 3, plus region bonuses, plus any card set), 2 attack as often as you like (attacker rolls up to 3 dice,
   needs one more army than dice; defender up to 2; compare highest to highest, then next; ties go to the defender), move armies in after a win,
   3 fortify once (move armies between two of your territories joined by your own territories), 4 end the turn: one card if you took a territory.
   Cards: three alike or one of each symbol. Sets are worth 4, 6, 8, 10, 12, 15 then 5 more each. Hold 5+ cards and you must trade. Take a player's last
   territory and you take their cards. Last player standing wins. */
(function(root){
const REGIONS=[{name:"Frostmark",bonus:3,color:"#9fc3e6"},{name:"Emberlands",bonus:2,color:"#e59a6b"},{name:"Sunreach",bonus:3,color:"#e8d36b"},
  {name:"Verdant",bonus:3,color:"#8fcf8a"},{name:"Stormcoast",bonus:3,color:"#8ea6d8"},{name:"Highcrags",bonus:4,color:"#c3a1d9"}];
/* name, region, x, y (map is 100 wide, 60 high) */
const TERR=[["Icefall",0,8,6],["Snowhold",0,22,5],["Greywatch",0,14,16],["Whitepass",0,28,15],["Northwatch",0,6,24],
  ["Cinder Bay",1,42,6],["Ashfield",1,56,5],["Magma Reach",1,48,16],["Smoke Hollow",1,62,16],["Slagport",1,40,25],
  ["Goldcoast",2,74,6],["Dunes End",2,88,5],["Oasis",2,80,15],["Sandspire",2,94,16],["Mirage",2,72,25],
  ["Mossglen",3,8,36],["Fernhollow",3,22,35],["Oakmere",3,14,46],["Thornwood",3,28,45],["Rootbridge",3,8,55],
  ["Gale Point",4,42,36],["Tidehaven",4,56,35],["Reefwatch",4,48,46],["Squall Isle",4,62,46],["Anchorage",4,42,55],
  ["Peaktop",5,74,36],["Eaglenest",5,88,35],["Scree",5,80,46],["Granite Hold",5,94,46],["Cloudgate",5,74,55]];
const EDGES=[[0,1],[0,2],[1,2],[1,3],[2,3],[2,4],[5,6],[5,7],[6,7],[6,8],[7,8],[7,9],[10,11],[10,12],[11,12],[11,13],[12,13],[12,14],
  [15,16],[15,17],[16,17],[16,18],[17,18],[17,19],[20,21],[20,22],[21,22],[21,23],[22,23],[22,24],[25,26],[25,27],[26,27],[26,28],[27,28],[27,29],
  [3,5],[4,15],[9,20],[8,10],[8,14],[14,25],[18,20],[23,25],[19,24],[23,29]];
const NB=TERR.map(()=>[]); for(const [a,b] of EDGES){ NB[a].push(b); NB[b].push(a); }
const N=TERR.length, NAMES=TERR.map(t=>t[0]), REG=TERR.map(t=>t[1]);
const COLORS=["#d9473d","#3f7fd9","#3fae5a","#e0a82e"], PNAMES=["Red","Blue","Green","Gold"];
const SETVAL=[4,6,8,10,12,15];
const setValue=k=>k<SETVAL.length?SETVAL[k]:15+5*(k-5);
const symbol=t=>t>=N?3:t%3; /* 0,1,2; 3 = wild (cards 30 and 31) */

const G={id:"realm",name:"Realmwar",maxPlayers:4,REGIONS,TERR,EDGES,NB,NAMES,REG,COLORS,PNAMES,setValue,symbol};
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu"); G.isCpu=isCpu;
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{players:"3",level:"2"},seats:[],names:[],owner:Array(N).fill(-1),armies:Array(N).fill(0),hands:[],alive:[],turn:0,stage:"reinforce",
  pool:0,conquered:false,conq:null,fortified:false,sets:0,round:0,roll:null,last:null,log:[],winner:null,note:"",deck:[],discard:[]});
const shuffle=(a,rnd)=>{ for(let i=a.length-1;i>0;i--){ const j=rnd(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; };
G.start=(g,people,rnd)=>{
  if(g.phase==="place"||g.phase==="playing"||!people.length) return false; const want=Math.max(2,Math.min(4,+g.opts.players||3));
  const seats=people.slice(0,4).map(p=>({id:p.id,name:p.name})); while(seats.length<want) seats.push({id:"cpu"+(seats.length),name:"Computer "+PNAMES[seats.length]});
  const P=seats.length; g.seats=seats.map(s=>s.id); g.names=seats.map(s=>s.name);
  const start=P===2?40:P===3?35:30, order=shuffle([...Array(N).keys()],rnd);
  Object.assign(g,{owner:Array(N).fill(-1),armies:Array(N).fill(0),hands:seats.map(()=>[]),alive:seats.map(()=>true),sets:0,round:1,roll:null,last:null,log:[],winner:null,note:"",conq:null,conquered:false,fortified:false,
    deck:shuffle([...Array(N+2).keys()],rnd),discard:[],n:g.n+1});
  order.forEach((t,k)=>{ g.owner[t]=k%P; g.armies[t]=1; });
  const left=[...Array(P).keys()].map(p=>start-g.owner.filter(o=>o===p).length); g.left=left;
  g.phase="place"; g.turn=0; g.stage="place"; g.pool=Math.min(3,left[0]); g.note="Place your armies, 3 at a time."; return true; };
const owned=(g,p)=>{ const o=[]; for(let t=0;t<N;t++) if(g.owner[t]===p) o.push(t); return o; };
function regionBonus(g,p){ let b=0; REGIONS.forEach((r,i)=>{ if(TERR.every((t,k)=>t[1]!==i||g.owner[k]===p)) b+=r.bonus; }); return b; }
const baseArmies=(g,p)=>Math.max(3,Math.floor(owned(g,p).length/3))+regionBonus(g,p);
G.owned=owned; G.regionBonus=regionBonus; G.baseArmies=baseArmies;
/* the initial placement rounds */
function nextPlacer(g){ const P=g.seats.length; for(let k=1;k<=P;k++){ const p=(g.turn+k)%P; if(g.left[p]>0){ g.turn=p; g.pool=Math.min(3,g.left[p]); return true; } } return false; }
G.place=(g,s,t,k)=>{ k=k||1; if(!(g.phase==="place"||(g.phase==="playing"&&g.stage==="reinforce"))||g.turn!==s||g.owner[t]!==s||k<1||k>g.pool) return false;
  if(g.phase==="playing"&&g.hands[s].length>=5) return false; /* trade first */
  g.armies[t]+=k; g.pool-=k;
  if(g.phase==="place"){ g.left[s]-=k; if(g.pool===0){ if(!nextPlacer(g)){ g.phase="playing"; g.turn=0; startTurn(g); } } }
  else if(g.pool===0&&g.stage==="reinforce"){ g.stage="attack"; g.note=""; }
  g.n++; return true; };
function startTurn(g){ const p=g.turn; g.stage="reinforce"; g.conquered=false; g.fortified=false; g.conq=null; g.roll=null; g.pool=baseArmies(g,p); g.note=g.hands[p].length>=5?"You hold 5 cards: trade a set first.":""; }
/* cards: indices into hand; returns armies gained */
const isSet=(cs)=>{ if(cs.length!==3) return false; const r=cs.filter(c=>c<N); return r.length<=2||r.every(c=>symbol(c)===symbol(r[0]))||new Set(r.map(symbol)).size===3; };
G.findSet=hand=>{ let best=null; for(let a=0;a<hand.length;a++) for(let b=a+1;b<hand.length;b++) for(let c=b+1;c<hand.length;c++){ const t=[hand[a],hand[b],hand[c]]; if(isSet(t)&&(!best||t.filter(x=>x>=N).length<best.filter(x=>x>=N).length)) best=t; } return best; };
G.trade=(g,s,cards)=>{ if(g.phase!=="playing"||g.turn!==s||g.stage!=="reinforce") return false; const h=g.hands[s];
  if(!Array.isArray(cards)||cards.length!==3||new Set(cards).size!==3||!cards.every(c=>h.includes(c))||!isSet(cards)) return false;
  g.hands[s]=h.filter(c=>!cards.includes(c)); g.discard.push(...cards); const v=setValue(g.sets++); g.pool+=v;
  const mine=cards.find(c=>g.owner[c]===s); if(mine!==undefined){ g.armies[mine]+=2; }
  g.note=g.names[s]+" traded cards for "+v+" armies"+(mine!==undefined?" (+2 on "+NAMES[mine]+")":"")+"."; g.n++; return true; };
const d6=rnd=>1+rnd(6);
/* attack once with `dice` dice; returns true if the action was legal */
G.attack=(g,s,from,to,dice,rnd)=>{ if(g.phase!=="playing"||g.turn!==s||g.stage!=="attack"||g.conq) return false;
  if(g.owner[from]!==s||g.owner[to]===s||g.owner[to]<0||!NB[from].includes(to)||g.armies[from]<2) return false;
  const a=Math.min(+dice||3,3,g.armies[from]-1); if(a<1) return false; const d=Math.min(2,g.armies[to]);
  const ar=Array.from({length:a},()=>d6(rnd)).sort((x,y)=>y-x), dr=Array.from({length:d},()=>d6(rnd)).sort((x,y)=>y-x); let al=0, dl=0;
  for(let i=0;i<Math.min(a,d);i++){ if(ar[i]>dr[i]) dl++; else al++; }
  g.armies[from]-=al; g.armies[to]-=dl; g.roll={from,to,a:ar,d:dr,al,dl,by:s,q:(g.rollSeq=(g.rollSeq||0)+1)}; g.last=[from,to];
  g.note=NAMES[from]+" attacks "+NAMES[to]+": "+ar.join(" ")+" vs "+dr.join(" ")+" - attacker loses "+al+", defender loses "+dl+".";
  if(g.armies[to]<=0){ const prev=g.owner[to]; g.owner[to]=s; g.conquered=true; g.conq={from,to,min:a}; g.armies[to]=0; g.note+=" "+NAMES[to]+" falls!";
    if(!owned(g,prev).length){ g.alive[prev]=false; const taken=g.hands[prev]; g.hands[s].push(...taken); g.hands[prev]=[]; g.note+=" "+g.names[prev]+" is eliminated"+(taken.length?" and "+g.names[s]+" takes "+taken.length+" cards":"")+".";
      if(g.alive.filter(Boolean).length===1){ g.armies[to]=Math.max(1,g.armies[from]-1); g.armies[from]-=g.armies[to]; g.conq=null; g.phase="done"; g.winner=s; g.note=g.names[s]+" conquers the realm!"; g.n++; return true; } } }
  g.n++; return true; };
/* after a win: move armies in (between the dice rolled and all but one) */
G.occupy=(g,s,k)=>{ const c=g.conq; if(g.phase!=="playing"||g.turn!==s||!c) return false; k=Math.floor(+k); const max=g.armies[c.from]-1; if(!(k>=Math.min(c.min,max)&&k<=max)) return false;
  g.armies[c.from]-=k; g.armies[c.to]=k; g.conq=null; g.n++; return true; };
/* blitz: keep attacking with the most dice until the target falls or the attacker cannot attack */
G.blitz=(g,s,from,to,rnd,keep)=>{ keep=keep||1; let any=false; while(g.armies[from]>keep&&g.owner[to]!==s&&!g.conq&&g.phase==="playing"){ if(!G.attack(g,s,from,to,3,rnd)) break; any=true; } return any; };
G.endAttack=(g,s)=>{ if(g.phase!=="playing"||g.turn!==s||g.stage!=="attack"||g.conq) return false; g.stage="fortify"; g.roll=null; g.note=""; g.n++; return true; };
/* a fortify move needs a path of your own territories */
G.connected=(g,s,from,to)=>{ if(from===to||g.owner[from]!==s||g.owner[to]!==s) return false; const seen=new Set([from]), st=[from];
  while(st.length){ const x=st.pop(); if(x===to) return true; for(const y of NB[x]) if(g.owner[y]===s&&!seen.has(y)){ seen.add(y); st.push(y); } } return false; };
G.fortify=(g,s,from,to,k)=>{ if(g.phase!=="playing"||g.turn!==s||g.stage!=="fortify"||g.fortified) return false; k=Math.floor(+k);
  if(!G.connected(g,s,from,to)||!(k>=1&&k<=g.armies[from]-1)) return false; g.armies[from]-=k; g.armies[to]+=k; g.fortified=true; g.last=[from,to]; g.note=g.names[s]+" moved "+k+" armies.";
  return G.endTurn(g,s,true); };
G.endTurn=(g,s,force)=>{ if(g.phase!=="playing"||g.turn!==s||g.conq||(g.stage==="reinforce"&&g.pool>0)||(!force&&g.stage==="reinforce")) return false;
  if(g.conquered&&g.deck.length+g.discard.length){ if(!g.deck.length){ g.deck=g.discard; g.discard=[]; } g.hands[s].push(g.deck.pop()); }
  const P=g.seats.length; let p=s; do{ p=(p+1)%P; }while(!g.alive[p]); if(p<=s) g.round++; g.turn=p; startTurn(g); g.roll=null; g.last=null; g.n++; return true; };
G.resign=(g,s)=>{ if(g.phase!=="playing"&&g.phase!=="place") return false; G.takeOver(g,s); return true; };
G.takeOver=(g,s)=>{ if(isCpu(g.seats[s])||g.phase==="done"||g.phase==="waiting") return false; g.seats[s]="cpu"+s; g.names[s]+=" (computer)"; g.n++; return true; };

/* the computer */
const enemyNb=(g,t)=>NB[t].filter(y=>g.owner[y]!==g.owner[t]);
function threat(g,t){ let m=0; for(const y of enemyNb(g,t)) m=Math.max(m,g.armies[y]); return m; }
const CFG={front:.6,keep:1,margin:0.2,minA:3,occ:0.5,expo:0.5,elim:8,plan:6};
const cfgOf=g=>g.cfg||CFG;
const lvlOf=(g,s)=>g.cpuLevel&&g.cpuLevel[s]!=null?g.cpuLevel[s]:(+g.opts.level||2);
function cpuReinforceOld(g,s,rnd){ /* put armies where they are most useful: borders next to weak enemy targets and threatened territories */
  let best=-1,bv=-Infinity; for(const t of owned(g,s)){ const en=enemyNb(g,t); if(!en.length) continue; let v=rnd(100)/100;
    const weakest=Math.min(...en.map(y=>g.armies[y])); v+=g.armies[t]*0.2+(threat(g,t)-g.armies[t])*0.6+(g.armies[t]>weakest?3:0)-weakest*0.3;
    /* finishing a region */ const r=REG[t]; const mine=TERR.filter((x,k)=>x[1]===r&&g.owner[k]===s).length, tot=TERR.filter(x=>x[1]===r).length; if(mine>=tot-2) v+=3; if(v>bv){ bv=v; best=t; } }
  if(best<0) best=owned(g,s)[0]; return best; }

/* ---- the better computer: pick one front and stack it ---- */
function planRegion(g,s){ let best=-1,bv=-Infinity; REGIONS.forEach((R,i)=>{ let own=0,en=0,miss=0; TERR.forEach((x,k)=>{ if(x[1]!==i) return; if(g.owner[k]===s) own++; else{ miss++; en+=g.armies[k]; } });
    const v=R.bonus*3+own*1.5-miss*0.8-en*0.25; if(v>bv){ bv=v; best=i; } }); return best; }
function attackValue(g,s,f,t,armiesF){
  const a=armiesF-1, d=g.armies[t]; if(a<1) return -99; let v=(a-d)*1.0;
  const r=REG[t], left=TERR.filter((x,k)=>x[1]===r&&g.owner[k]!==s).length;
  if(left===1) v+=8+REGIONS[r].bonus*2; else if(left===2) v+=3+REGIONS[r].bonus;
  const prev=g.owner[t], theirs=owned(g,prev).length; if(theirs===1) v+=cfgOf(g).elim+g.hands[prev].length*2;
  /* breaking another player's region is worth something too */
  if(TERR.every((x,k)=>x[1]!==r||g.owner[k]===prev)) v+=REGIONS[r].bonus*1.5;
  v-=Math.max(0,enemyNb(g,t).length-1)*0.4; /* a target with few enemy neighbours is easier to hold */
  if(cfgOf(g).plan&&REG[t]===(g._plan&&g._plan.s===s&&g._plan.n===g.round?g._plan.r:(g._plan={s,n:g.round,r:planRegion(g,s)}).r)) v+=cfgOf(g).plan;
  return v; }
function planFront(g,s,pool,rnd){ let best=null,bv=-Infinity;
  for(const f of owned(g,s)){ const en=enemyNb(g,f); if(!en.length) continue;
    for(const t of en){ let v=attackValue(g,s,f,t,g.armies[f]+pool); v+=rnd(100)/200; const exposed=threat(g,f)-g.armies[f]; if(exposed>0) v-=Math.min(exposed,6)*cfgOf(g).expo; if(v>bv){ bv=v; best=f; } } }
  return best; }
function cpuReinforce(g,s,rnd){ if(lvlOf(g,s)<2) return cpuReinforceOld(g,s,rnd); const f=planFront(g,s,g.pool,rnd); return f==null?owned(g,s)[0]:f; }
function cpuAttack(g,s){ const lvl=lvlOf(g,s); let best=null,bv=lvl>=2?0.5:0;
  for(const f of owned(g,s)){ if(g.armies[f]<2) continue; if(lvl>=2&&g.armies[f]<cfgOf(g).minA) continue; for(const t of NB[f]){ if(g.owner[t]===s) continue; const a=g.armies[f]-1, d=g.armies[t];
      if(lvl>=2){ const margin=Math.max(1,Math.ceil(d*cfgOf(g).margin)); if(a-d<margin) continue; const v=attackValue(g,s,f,t,g.armies[f]); if(v>bv){ bv=v; best=[f,t]; } continue; }
      let v=(a-d)+(a>=d*1.5?2:0); const r=REG[t]; if(TERR.every((x,k)=>x[1]!==r||g.owner[k]===s||k===t)) v+=6; if(!g.owner.some((o,k)=>o===g.owner[t]&&k!==t)) v+=5;
      const need=lvl>=2?1:3; if(a-d>=need&&v>bv){ bv=v; best=[f,t]; } } }
  return best; }
G.think=(g,rnd)=>{
  if(g.phase!=="place"&&g.phase!=="playing") return false; const s=g.turn; if(!isCpu(g.seats[s])) return false;
  if(g.phase==="place"){ let ok=false; while(g.phase==="place"&&g.turn===s&&g.pool>0){ if(!G.place(g,s,cpuReinforce(g,s,rnd),1)) break; ok=true; } return ok; }
  if(g.conq){ return G.occupy(g,s,g.armies[g.conq.from]-1>=3&&enemyNb(g,g.conq.from).length===0?g.armies[g.conq.from]-1:Math.max(g.conq.min,Math.floor((g.armies[g.conq.from]-1)*cfgOf(g).occ))); }
  if(g.stage==="reinforce"){ if(g.hands[s].length>=3){ const set=G.findSet(g.hands[s]); if(set&&(g.hands[s].length>=5||g.pool<6)&&G.trade(g,s,set)) return true; }
    if(g.pool>0){ if(lvlOf(g,s)>=2){ const fr=cfgOf(g).front, k=fr>=1?g.pool:Math.max(1,Math.ceil(g.pool*fr)); return G.place(g,s,cpuReinforce(g,s,rnd),k); } return G.place(g,s,cpuReinforce(g,s,rnd),Math.min(g.pool,2)); } g.stage="attack"; return true; }
  if(g.stage==="attack"){ const a=cpuAttack(g,s); if(a){ const last=!g.owner.some((o,k)=>o===g.owner[a[1]]&&k!==a[1]); return G.blitz(g,s,a[0],a[1],rnd,(lvlOf(g,s)>=2&&!last)?cfgOf(g).keep:1); } return G.endAttack(g,s); }
  if(g.stage==="fortify"){ /* move spare armies from a safe territory toward the front */
    let from=-1,fv=1; for(const t of owned(g,s)){ if(!enemyNb(g,t).length&&g.armies[t]-1>fv){ fv=g.armies[t]-1; from=t; } }
    if(from>=0){ let to=-1,tv=-1; for(const t of owned(g,s)) if(enemyNb(g,t).length&&G.connected(g,s,from,t)){ const v=threat(g,t)-g.armies[t]+rnd(3); if(v>tv){ tv=v; to=t; } }
      if(to>=0) return G.fortify(g,s,from,to,fv); }
    return G.endTurn(g,s,true); }
  return false; };

/* ---------------- screens ---------------- */
if(!root.document){ (root.Games=root.Games||{}).realm=G; return; }
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const T={}, rnd=n=>root.Cards.randInt(n), seats=p=>p.slice(0,4), SYM=["▲","●","■","★"], DICE="⚀⚁⚂⚃⚄⚅";
T.command=(t,id,c,people)=>{ const g=t.game; if(!seats(people).some(p=>p.id===id)) return false;
  if(c.a==="start") return c.n===g.n&&G.start(g,seats(people),rnd);
  const s=g.seats.indexOf(id); if(s<0||c.n!==g.n) return false;
  if(c.a==="place") return G.place(g,s,+c.t,+c.m); if(c.a==="trade") return G.trade(g,s,c.cards);
  if(c.a==="attack") return G.attack(g,s,+c.from,+c.to,3,rnd); if(c.a==="blitz") return G.blitz(g,s,+c.from,+c.to,rnd);
  if(c.a==="occupy") return G.occupy(g,s,+c.m); if(c.a==="endattack") return G.endAttack(g,s); if(c.a==="fortify") return G.fortify(g,s,+c.from,+c.to,+c.m);
  if(c.a==="end") return G.endTurn(g,s,true); if(c.a==="resign") return G.resign(g,s); return false; };
T.main={label:t=>t.game.phase==="done"?"Play again":"Start the game",quiet:true,onPhone:()=>true,can:(t,people)=>(t.game.phase==="waiting"||t.game.phase==="done")&&people.length>0,run:(t,people)=>G.start(t.game,seats(people),rnd),auto:()=>false};
T.skip={label:"Let the computer take this seat",confirm:"Hand this player's armies to the computer?",can:t=>(t.game.phase==="playing"||t.game.phase==="place")&&!isCpu(t.game.seats[t.game.turn]),run:t=>G.takeOver(t.game,t.game.turn)};
T.view=(t,people)=>{ const g=t.game; return {game:"realm",n:g.n,phase:g.phase,owner:g.owner,armies:g.armies,turn:g.turn,stage:g.stage,pool:g.pool,conq:g.conq,fortified:g.fortified,round:g.round,roll:g.roll,last:g.last,
  names:g.names,ids:g.seats,alive:g.alive,cards:g.hands.map(h=>h.length),sets:g.sets,left:g.left||[],winner:g.winner,note:g.note,players:g.seats.length,
  turnId:g.phase==="playing"||g.phase==="place"?g.seats[g.turn]:null,seatsHere:seats(people).map(p=>({id:p.id,name:p.name}))}; };
T.privateView=(t,id)=>{ const g=t.game, s=g.seats.indexOf(id); if(s<0||g.phase==="waiting") return null; return {side:s,hand:g.hands[s],set:G.findSet(g.hands[s])}; };
/* the map: links drawn in an svg, territories as round buttons laid over it */
function mapHtml(v,o){
  o=o||{}; const last=new Set(v.last||[]); const links=G.EDGES.map(([a,b])=>{ const A=TERR[a],B=TERR[b]; return '<line x1="'+A[2]+'" y1="'+A[3]+'" x2="'+B[2]+'" y2="'+B[3]+'" class="'+(A[1]===B[1]?"in":"x")+'"/>'; }).join("");
  const halos=REGIONS.map((r,i)=>{ const m=TERR.filter(t=>t[1]===i); const cx=m.reduce((a,t)=>a+t[2],0)/5, cy=m.reduce((a,t)=>a+t[3],0)/5; return '<circle cx="'+cx+'" cy="'+cy+'" r="11" fill="'+r.color+'" opacity=".28"/>'; }).join("");
  let h='<div class="rmap" id="board"><svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">'+halos+links+'</svg>';
  for(let t=0;t<N;t++){ const [nm,r,x,y]=TERR[t], ow=v.owner[t]; let cls="rt"+(last.has(t)?" lastm":"")+(o.sel===t?" sel":"")+(o.sel2===t?" sel2":""), attr="";
    const act=o.act&&o.act(t); if(act){ cls+=" "+(act.cls||"can"); attr=act.attr; }
    h+='<button class="'+cls+'" id="t'+t+'" style="left:'+x+'%;top:'+(y/60*100)+'%;background:'+COLORS[ow]+';border-color:'+REGIONS[r].color+'" '+(attr||"disabled")+' aria-label="'+esc(nm)+", "+PNAMES[ow]+", "+v.armies[t]+' armies">'+v.armies[t]+'<i class="rn">'+esc(nm)+'</i></button>'; }
  return h+'</div>';
}
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
const legend=v=>'<p class="dim" id="score">'+v.names.map((n,i)=>'<span class="pd" style="background:'+COLORS[i]+'"></span> '+esc(n)+(v.alive[i]?" "+v.owner.filter(o=>o===i).length+" land, "+v.armies.reduce((a,x,t)=>a+(v.owner[t]===i?x:0),0)+" armies, "+v.cards[i]+(v.cards[i]===1?" card":" cards"):" (out)")).join(" · ")+'</p>';
const diceHtml=v=>{ const r=v.roll, a=r?root.Cards.spin("realm",r.q+":"+r.from+":"+r.to):{c:"",s:""}; return r?'<p id="fight" class="rolls">'+r.a.map(x=>'<span class="rd at'+a.c+'"'+a.s+'>'+DICE[x-1]+'</span>').join("")+' <i>vs</i> '+r.d.map(x=>'<span class="rd df'+a.c+'"'+a.s+'>'+DICE[x-1]+'</span>').join("")+'</p>':'<p id="fight"></p>'; };
const REG_KEY=REGIONS.map((r,i)=>'<span class="pd" style="background:'+r.color+'"></span> '+r.name+' +'+r.bonus).join(" · ");
const KEY='<details class="amkey"><summary>How to play</summary><ul class="dim">'+
  '<li>Each region you hold completely gives bonus armies: '+REG_KEY+'.</li>'+
  '<li>Turn: 1 Reinforce: place new armies on your lands (territories ÷ 3, at least 3, plus bonuses and any card set). 2 Attack: pick your land with 2+ armies, then a neighbour you want. Attacker rolls up to 3 dice, defender 2; highest vs highest, ties to the defender. 3 Fortify: once, move armies between two of your lands joined by your own lands. That ends the turn.</li>'+
  '<li>After you win a land, move armies in (at least as many as dice you rolled). Take a land this turn and you draw a card.</li>'+
  '<li>Cards: three alike, one of each symbol, or any set with a ★ wild card (two in the deck) trade for armies (4, 6, 8, 10, 12, 15, then +5). With 5 cards you must trade. If your card matches a land you own, it gets +2.</li>'+
  '<li>Knock a player out and you take their cards. Last player standing wins.</li></ul></details>';
T.tableHtml=v=>v.phase==="waiting"?'<p>Realmwar for 2 to 4 players. Computers fill empty seats. Pick the number of players in the options.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :'<div class="big">'+mapHtml(v,{})+diceHtml(v)+'<p id="news">'+esc(v.note)+'</p>'+legend(v)+KEY+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?v.note:v.phase==="place"?"Placing armies: "+esc(v.names[v.turn])+" ("+v.pool+" to place)":"Round "+v.round+": "+esc(v.names[v.turn])+" is in the "+v.stage+" stage.";
T.phoneHtml=(v,id,ui,mine)=>{
  const here=v.seatsHere.some(s=>s.id===id), me=v.ids?v.ids.indexOf(id):-1;
  if(v.phase==="waiting") return head("Realmwar")+'<p class="dim">Conquer the whole map: reinforce, attack with dice, fortify.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>')+KEY;
  if(me<0||!mine) return head("Watching")+mapHtml(v,{})+diceHtml(v)+'<p id="news">'+esc(v.note)+'</p>'+legend(v)+KEY;
  const key=v.turn+"/"+v.stage+"/"+v.round+"/"+v.phase; if(ui.key!==key){ ui.key=key; ui.sel=null; ui.sel2=null; } if(!ui.amt) ui.amt=1;
  if(v.phase==="done") return head(v.winner===me?"You conquered the realm!":esc(v.names[v.winner])+" wins")+mapHtml(v,{})+'<p id="news">'+esc(v.note)+'</p><button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Play again</button>'+KEY;
  const myTurn=v.turn===me, own=t=>v.owner[t]===me;
  let title="", ctl="", act=null, sel=null, sel2=null;
  if(!myTurn) title=esc(v.names[v.turn])+" is playing…";
  else if(v.phase==="place"||v.stage==="reinforce"){
    const need=mine.hand.length>=5&&v.phase==="playing"; const amtBtns=[1,3,"all"].map(a=>'<button class="plain'+(ui.amt===a?" on":"")+'" data-amt="'+a+'" id="amt'+a+'">'+(a==="all"?"All":a)+'</button>').join("");
    title=need?"Trade a card set first":"Place armies: "+v.pool+" left";
    if(!need) act=t=>own(t)?{attr:cmd({a:"place",t,m:ui.amt==="all"?v.pool:Math.min(ui.amt,v.pool),n:v.n})}:null;
    ctl='<div class="row amtrow"><span class="dim">Armies per tap</span>'+amtBtns+'</div>';
    if(v.phase==="playing"&&mine.set) ctl+='<button id="trade" class="'+(need?"":"plain")+'" '+cmd({a:"trade",cards:mine.set,n:v.n})+'>Trade a set for '+G.setValue(v.sets)+' armies</button>';
  } else if(v.conq){ const c=v.conq, max=v.armies[c.from]-1, mn=Math.min(c.min,max); title="Move armies into "+esc(NAMES[c.to]); sel=c.from; sel2=c.to;
    const opts=[...new Set([mn,Math.max(mn,Math.floor(max/2)),max])].sort((a,b)=>a-b);
    ctl='<div class="row">'+opts.map((k,i)=>'<button id="occ'+i+'" '+cmd({a:"occupy",m:k,n:v.n})+'>Move '+k+(k===max?" (all)":k===mn?" (min)":"")+'</button>').join("")+'</div>';
  } else if(v.stage==="attack"){
    if(ui.sel!=null&&(!own(ui.sel)||v.armies[ui.sel]<2)){ ui.sel=null; ui.sel2=null; } if(ui.sel2!=null&&(own(ui.sel2)||!G.NB[ui.sel||0].includes(ui.sel2))) ui.sel2=null;
    sel=ui.sel; sel2=ui.sel2;
    act=t=>{ if(ui.sel==null) return own(t)&&v.armies[t]>=2&&G.NB[t].some(y=>!own(y))?{attr:' data-sq="'+t+'" data-role="from"'}:null;
      if(own(t)) return v.armies[t]>=2&&G.NB[t].some(y=>!own(y))?{attr:' data-sq="'+t+'" data-role="from"'}:null; return G.NB[ui.sel].includes(t)?{cls:"tgt",attr:' data-sq="'+t+'" data-role="to"'}:null; };
    title=sel==null?"Attack: tap your land (2+ armies)":sel2==null?"Tap the neighbour to attack from "+esc(NAMES[sel]):esc(NAMES[sel])+" ("+v.armies[sel]+") attacks "+esc(NAMES[sel2])+" ("+v.armies[sel2]+")";
    ctl='<div class="row">'+(sel2!=null?'<button id="roll" '+cmd({a:"attack",from:sel,to:sel2,n:v.n})+'>Roll once</button><button id="blitz" '+cmd({a:"blitz",from:sel,to:sel2,n:v.n})+'>Blitz</button>':"")+'<button id="endattack" class="plain" '+cmd({a:"endattack",n:v.n})+'>Done attacking</button></div>';
  } else if(v.stage==="fortify"){
    if(ui.sel!=null&&(!own(ui.sel)||v.armies[ui.sel]<2)){ ui.sel=null; ui.sel2=null; }
    sel=ui.sel; sel2=ui.sel2;
    act=t=>{ if(!own(t)) return null; if(ui.sel==null) return v.armies[t]>=2?{attr:' data-sq="'+t+'" data-role="from"'}:null; if(t===ui.sel) return {attr:' data-sq="'+t+'" data-role="from"'}; return G.connected(v,me,ui.sel,t)?{cls:"tgt",attr:' data-sq="'+t+'" data-role="to"'}:(v.armies[t]>=2?{attr:' data-sq="'+t+'" data-role="from"'}:null); };
    title=sel==null?"Fortify: tap a land to move armies from, or skip":sel2==null?"Tap where "+esc(NAMES[sel])+" sends them":"Move from "+esc(NAMES[sel])+" to "+esc(NAMES[sel2]);
    if(sel!=null&&sel2!=null){ const max=v.armies[sel]-1, opts=[...new Set([1,Math.max(1,Math.floor(max/2)),max])].sort((a,b)=>a-b);
      ctl='<div class="row">'+opts.map((k,i)=>'<button id="fort'+i+'" '+cmd({a:"fortify",from:sel,to:sel2,m:k,n:v.n})+'>Move '+k+(k===max?" (all)":"")+'</button>').join("")+'</div>'; }
    ctl+='<button id="end" class="plain" '+cmd({a:"end",n:v.n})+'>End turn (no move)</button>';
  }
  if(!ui.cardsOpen&&false) ctl+="";
  const hand=mine.hand.length?'<p class="dim" id="hand">Your cards: '+mine.hand.map(c=>SYM[G.symbol(c)]+" "+(c>=N?"Wild":esc(NAMES[c]))).join(" · ")+'</p>':"";
  return head(title)+mapHtml(v,{sel,sel2,act})+diceHtml(v)+ctl+'<p class="dim" id="news">'+esc(v.note)+'</p>'+hand+legend(v)+KEY;
};
T.tap=(d,ui)=>{ if(d.amt){ ui.amt=d.amt==="all"?"all":+d.amt; return; } const i=+d.sq; if(d.role==="from"){ ui.sel=i; ui.sel2=null; } else if(d.role==="to"){ ui.sel2=i; } };
T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>450; T.bot=t=>G.think(t.game,rnd);
T.newGame=old=>old&&old.v===1&&old.owner&&old.hands?old:G.newGame();
T.options=[{key:"players",label:"Players",choices:[["2","2"],["3","3"],["4","4"]]},{key:"level",label:"Computer",choices:[["1","Easy"],["2","Normal"]]}];
G.table=T;
(root.Games=root.Games||{}).realm=G;
})(typeof window!=="undefined"?window:globalThis);
