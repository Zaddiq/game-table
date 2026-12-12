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
const symbol=t=>t%3; /* 0,1,2 */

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
    deck:shuffle([...Array(N).keys()],rnd),discard:[],n:g.n+1});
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
const isSet=(cs)=>cs.length===3&&(cs.every(c=>symbol(c)===symbol(cs[0]))||new Set(cs.map(symbol)).size===3);
G.findSet=hand=>{ for(let a=0;a<hand.length;a++) for(let b=a+1;b<hand.length;b++) for(let c=b+1;c<hand.length;c++) if(isSet([hand[a],hand[b],hand[c]])) return [hand[a],hand[b],hand[c]]; return null; };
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
  g.armies[from]-=al; g.armies[to]-=dl; g.roll={from,to,a:ar,d:dr,al,dl,by:s}; g.last=[from,to];
  g.note=NAMES[from]+" attacks "+NAMES[to]+": "+ar.join(" ")+" vs "+dr.join(" ")+" - attacker loses "+al+", defender loses "+dl+".";
  if(g.armies[to]<=0){ const prev=g.owner[to]; g.owner[to]=s; g.conquered=true; g.conq={from,to,min:a}; g.armies[to]=0; g.note+=" "+NAMES[to]+" falls!";
    if(!owned(g,prev).length){ g.alive[prev]=false; const taken=g.hands[prev]; g.hands[s].push(...taken); g.hands[prev]=[]; g.note+=" "+g.names[prev]+" is eliminated"+(taken.length?" and "+g.names[s]+" takes "+taken.length+" cards":"")+".";
      if(g.alive.filter(Boolean).length===1){ g.armies[to]=Math.max(1,g.armies[from]-1); g.armies[from]-=g.armies[to]; g.conq=null; g.phase="done"; g.winner=s; g.note=g.names[s]+" conquers the realm!"; g.n++; return true; } } }
  g.n++; return true; };
/* after a win: move armies in (between the dice rolled and all but one) */
G.occupy=(g,s,k)=>{ const c=g.conq; if(g.phase!=="playing"||g.turn!==s||!c) return false; k=Math.floor(+k); const max=g.armies[c.from]-1; if(!(k>=Math.min(c.min,max)&&k<=max)) return false;
  g.armies[c.from]-=k; g.armies[c.to]=k; g.conq=null; g.n++; return true; };
/* blitz: keep attacking with the most dice until the target falls or the attacker cannot attack */
G.blitz=(g,s,from,to,rnd)=>{ let any=false; while(g.armies[from]>=2&&g.owner[to]!==s&&!g.conq&&g.phase==="playing"){ if(!G.attack(g,s,from,to,3,rnd)) break; any=true; if(g.armies[from]<=1) break; } return any; };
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
function cpuReinforce(g,s,rnd){ /* put armies where they are most useful: borders next to weak enemy targets and threatened territories */
  let best=-1,bv=-Infinity; for(const t of owned(g,s)){ const en=enemyNb(g,t); if(!en.length) continue; let v=rnd(100)/100;
    const weakest=Math.min(...en.map(y=>g.armies[y])); v+=g.armies[t]*0.2+(threat(g,t)-g.armies[t])*0.6+(g.armies[t]>weakest?3:0)-weakest*0.3;
    /* finishing a region */ const r=REG[t]; const mine=TERR.filter((x,k)=>x[1]===r&&g.owner[k]===s).length, tot=TERR.filter(x=>x[1]===r).length; if(mine>=tot-2) v+=3; if(v>bv){ bv=v; best=t; } }
  if(best<0) best=owned(g,s)[0]; return best; }
function cpuAttack(g,s){ let best=null,bv=0; const lvl=+g.opts.level||2;
  for(const f of owned(g,s)){ if(g.armies[f]<2) continue; for(const t of NB[f]){ if(g.owner[t]===s) continue; const a=g.armies[f]-1, d=g.armies[t]; let v=(a-d)+ (a>=d*1.5?2:0);
      const r=REG[t]; if(TERR.every((x,k)=>x[1]!==r||g.owner[k]===s||k===t)) v+=6; if(!g.owner.some((o,k)=>o===g.owner[t]&&k!==t)) v+=5;
      const need=lvl>=2?1:3; if(a-d>=need&&v>bv){ bv=v; best=[f,t]; } } }
  return best; }
G.think=(g,rnd)=>{
  if(g.phase!=="place"&&g.phase!=="playing") return false; const s=g.turn; if(!isCpu(g.seats[s])) return false;
  if(g.phase==="place"){ return G.place(g,s,cpuReinforce(g,s,rnd),1); }
  if(g.conq){ return G.occupy(g,s,g.armies[g.conq.from]-1>=3&&enemyNb(g,g.conq.from).length===0?g.armies[g.conq.from]-1:Math.max(g.conq.min,Math.floor((g.armies[g.conq.from]-1)*0.7))); }
  if(g.stage==="reinforce"){ if(g.hands[s].length>=3){ const set=G.findSet(g.hands[s]); if(set&&(g.hands[s].length>=5||g.pool<6)&&G.trade(g,s,set)) return true; }
    if(g.pool>0) return G.place(g,s,cpuReinforce(g,s,rnd),Math.min(g.pool,2)); g.stage="attack"; return true; }
  if(g.stage==="attack"){ const a=cpuAttack(g,s); if(a) return G.blitz(g,s,a[0],a[1],rnd); return G.endAttack(g,s); }
  if(g.stage==="fortify"){ /* move spare armies from a safe territory toward the front */
    let from=-1,fv=1; for(const t of owned(g,s)){ if(!enemyNb(g,t).length&&g.armies[t]-1>fv){ fv=g.armies[t]-1; from=t; } }
    if(from>=0){ let to=-1,tv=-1; for(const t of owned(g,s)) if(enemyNb(g,t).length&&G.connected(g,s,from,t)){ const v=threat(g,t)-g.armies[t]+rnd(3); if(v>tv){ tv=v; to=t; } }
      if(to>=0) return G.fortify(g,s,from,to,fv); }
    return G.endTurn(g,s,true); }
  return false; };

(root.Games=root.Games||{}).realm=G;
})(typeof window!=="undefined"?window:globalThis);
