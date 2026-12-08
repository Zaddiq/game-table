"use strict";
/* Manor Mystery: an original deduction game (my own names, map and art; the idea of a hidden culprit, weapon and room is a general game mechanic).
   One suspect, one weapon and one room are sealed in the envelope; the other 18 cards are dealt out. Roll, move through the manor, and from a room
   make a suggestion (suspect + weapon, in the room you stand in). The next player who holds one of the three cards must show you one, privately.
   When you are sure, make an accusation: right wins, wrong and you are out (but you still show cards). 3 to 6 players; computers fill the chairs. */
(function(root){
const SUSPECTS=[{id:"vale",name:"Lady Vale",color:"#d9453a"},{id:"rook",name:"Captain Rook",color:"#3b7be0"},{id:"quill",name:"Professor Quill",color:"#a557d0"},{id:"zora",name:"Madame Zora",color:"#e8b422"},{id:"thorne",name:"Reverend Thorne",color:"#35a862"},{id:"bruno",name:"Chef Bruno",color:"#e6e6e6"}];
const WEAPONS=[{id:"opener",name:"Letter opener",ic:"🗡️"},{id:"shears",name:"Garden shears",ic:"✂️"},{id:"bust",name:"Bronze bust",ic:"🗿"},{id:"tea",name:"Poisoned tea",ic:"🍵"},{id:"bow",name:"Crossbow",ic:"🏹"},{id:"scarf",name:"Silk scarf",ic:"🧣"}];
const ROOMS=[{name:"Greenhouse",ic:"🌿"},{name:"Wine cellar",ic:"🍷"},{name:"Observatory",ic:"🔭"},{name:"Chapel",ic:"⛪"},{name:"Gallery",ic:"🖼️"},{name:"Armory",ic:"🛡️"},{name:"Boathouse",ic:"⛵"},{name:"Attic",ic:"🏚️"},{name:"Parlor",ic:"🛋️"}];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'", rnd=n=>root.Cards.randInt(n);
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const CARDS=SUSPECTS.map(s=>"s:"+s.id).concat(WEAPONS.map(w=>"w:"+w.id),ROOMS.map((_,i)=>"r:"+i));
const cat=c=>c[0], idOf=c=>c.slice(2);
const cardName=c=>cat(c)==="s"?SUSPECTS.find(s=>s.id===idOf(c)).name:cat(c)==="w"?WEAPONS.find(w=>w.id===idOf(c)).name:ROOMS[+idOf(c)].name;
/* the map: nine rooms in a 3x3 block joined by corridors of three spaces; secret passages join opposite corners */
const adj={}, link=(a,b)=>{ (adj[a]=adj[a]||[]).push(b); (adj[b]=adj[b]||[]).push(a); };
const hall=(a,b,k)=>"h"+a+"_"+b+"_"+k, room=i=>"R"+i, isRoom=n=>n[0]==="R", roomOf=n=>+n.slice(1);
const CORR=[]; for(let r=0;r<3;r++) for(let c=0;c<3;c++){ const a=r*3+c; if(c<2) CORR.push([a,a+1]); if(r<2) CORR.push([a,a+3]); }
for(const [a,b] of CORR){ link(room(a),hall(a,b,0)); link(hall(a,b,0),hall(a,b,1)); link(hall(a,b,1),hall(a,b,2)); link(hall(a,b,2),room(b)); }
const PASSAGE={0:8,8:0,2:6,6:2};
const STARTS=[hall(0,1,1),hall(2,5,1),hall(6,7,1),hall(5,8,1),hall(3,6,1),hall(1,4,1)];
const say=(g,s)=>{ g.log=g.log.concat(s).slice(-8); };
const G={id:"mystery",name:"Manor Mystery",maxPlayers:6,SUSPECTS,WEAPONS,ROOMS,CARDS,cardName,adj,CORR,hall,isRoom,roomOf,PASSAGE};
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{cpus:2},p:[],case:[],pos:{},wpos:{},turn:0,stage:"roll",roll:0,reach:[],sug:null,reveal:null,seen:[],kb:[],log:[],note:"",winner:null});
G.start=(g,people)=>{
  if(g.phase==="play"||!people.length) return false;
  const hs=people.slice(0,6).map(p=>({id:p.id,name:p.name})), total=Math.min(6,Math.max(3,hs.length+(g.opts.cpus|0)));
  let c=0; while(hs.length<total){ c++; hs.push({id:"cpu"+c,name:"Computer "+c}); } if(c===1) hs[hs.length-1].name="Computer";
  g.p=hs.map((p,i)=>({id:p.id,name:p.name,sus:SUSPECTS[i].id,hand:[],out:false,pulled:false}));
  const pick=pre=>{ const l=CARDS.filter(x=>x[0]===pre); return l[rnd(l.length)]; }; g.case=[pick("s"),pick("w"),pick("r")];
  const rest=root.Cards.shuffle(CARDS.filter(x=>!g.case.includes(x))); rest.forEach((x,k)=>g.p[k%total].hand.push(x)); g.p.forEach(p=>p.hand.sort((a,b)=>CARDS.indexOf(a)-CARDS.indexOf(b)));
  g.pos={}; SUSPECTS.forEach((s,i)=>{ g.pos[s.id]=STARTS[i]; });
  const rooms=root.Cards.shuffle(ROOMS.map((_,i)=>i)); g.wpos={}; WEAPONS.forEach((w,i)=>{ g.wpos[w.id]=rooms[i]; });
  g.seen=g.p.map(()=>[]); g.kb=g.p.map((p,i)=>isCpu(p.id)?{none:g.p.map(()=>[]),clauses:[]}:null);
  g.turn=0; g.stage="roll"; g.roll=0; g.reach=[]; g.sug=null; g.reveal=null; g.log=[]; g.note=""; g.winner=null; g.phase="play"; g.n++;
  say(g,"A crime has been committed at the manor. "+g.p[0].name+" begins."); return true;
};
const me=(g,seat)=>g.pos[g.p[seat].sus];
const occupied=(g)=>new Set(Object.values(g.pos).filter(n=>!isRoom(n)));
function reachFrom(g,seat,roll){
  const start=me(g,seat), occ=occupied(g), seen=new Map([[start,0]]), out=[], q=[start];
  while(q.length){ const n=q.shift(), d=seen.get(n); if(d>=roll||(isRoom(n)&&n!==start)) continue;
    for(const m of adj[n]) if(!seen.has(m)&&(isRoom(m)||!occ.has(m))){ seen.set(m,d+1); out.push(m); q.push(m); } }
  return out.filter(m=>m!==start);
}
G.distance=(from,to)=>{ const seen=new Map([[from,0]]), q=[from]; while(q.length){ const n=q.shift(); if(n===to) return seen.get(n); for(const m of adj[n]) if(!seen.has(m)){ seen.set(m,seen.get(n)+1); q.push(m); } } return 99; };
const need=(g,seat,...stages)=>g.phase==="play"&&g.turn===seat&&stages.includes(g.stage)&&!g.p[seat].out;
G.roll=(g,seat)=>{ if(!need(g,seat,"roll")) return false; g.roll=rnd(6)+1; g.reach=reachFrom(g,seat,g.roll); g.stage="move"; g.reveal=null; say(g,g.p[seat].name+" rolls a "+g.roll+"."); g.n++; return true; };
G.go=(g,seat,to)=>{
  if(!need(g,seat,"move")) return false; const here=me(g,seat);
  if(to!==here&&!g.reach.includes(to)) return false; if(to===here&&!isRoom(here)) return false;
  g.pos[g.p[seat].sus]=to; g.p[seat].pulled=false; g.reach=[]; g.stage="act"; if(to!==here&&isRoom(to)) say(g,g.p[seat].name+" enters the "+ROOMS[roomOf(to)].name+"."); g.n++; return true;
};
G.passage=(g,seat)=>{ if(!need(g,seat,"roll")) return false; const here=me(g,seat); if(!isRoom(here)||PASSAGE[roomOf(here)]===undefined) return false;
  g.pos[g.p[seat].sus]=room(PASSAGE[roomOf(here)]); g.p[seat].pulled=false; g.stage="act"; g.reveal=null; say(g,g.p[seat].name+" slips through a secret passage."); g.n++; return true; };
G.stay=(g,seat)=>{ if(!need(g,seat,"roll")||!g.p[seat].pulled||!isRoom(me(g,seat))) return false; g.stage="act"; g.reveal=null; g.n++; return true; };
G.canSuggest=(g,seat)=>need(g,seat,"act")&&isRoom(me(g,seat));
G.suggest=(g,seat,s,w)=>{
  if(!G.canSuggest(g,seat)||!SUSPECTS.some(x=>x.id===s)||!WEAPONS.some(x=>x.id===w)) return false; const r=roomOf(me(g,seat)), who=g.p[seat];
  g.pos[s]=room(r); g.wpos[w]=r; const other=g.p.find(p=>p.sus===s); if(other&&other!==who) other.pulled=true;
  g.sug={by:seat,s,w,r,at:0,done:false,resp:null,passed:[],shownBy:null}; say(g,who.name+" suggests: "+SUSPECTS.find(x=>x.id===s).name+", "+WEAPONS.find(x=>x.id===w).name+", "+ROOMS[r].name+".");
  g.stage="show"; g.reveal=null; advance(g); g.n++; return true;
};
const triple=sg=>["s:"+sg.s,"w:"+sg.w,"r:"+sg.r];
/* walk clockwise from the suggester until someone can disprove; a person with several matching cards must choose */
function advance(g){
  const sg=g.sug, N=g.p.length;
  while(sg.at<N-1){ const i=(sg.by+1+sg.at)%N, m=g.p[i].hand.filter(c=>triple(sg).includes(c));
    if(!m.length){ sg.passed.push(i); say(g,g.p[i].name+" cannot disprove."); sg.at++; continue; }
    if(m.length>1&&!isCpu(g.p[i].id)){ sg.resp=i; return; }
    return reveal(g,i,m.length===1?m[0]:pickShow(g,i,m)); }
  sg.done=true; sg.resp=null; g.stage="end"; observe(g);
}
function reveal(g,i,card){
  const sg=g.sug; sg.shownBy=i; sg.resp=null; sg.done=true; g.reveal={to:sg.by,from:i,card}; g.seen[sg.by].push({card,from:i});
  say(g,g.p[i].name+" shows a card to "+g.p[sg.by].name+"."); g.stage="end"; observe(g);
}
G.show=(g,seat,card)=>{ const sg=g.sug; if(g.phase!=="play"||g.stage!=="show"||!sg||sg.resp!==seat) return false; if(!g.p[seat].hand.includes(card)||!triple(sg).includes(card)) return false; reveal(g,seat,card); g.n++; return true; };
G.accuse=(g,seat,s,w,r)=>{
  if(!need(g,seat,"roll","move","act","end")||!SUSPECTS.some(x=>x.id===s)||!WEAPONS.some(x=>x.id===w)||!(r>=0&&r<9)) return false; const who=g.p[seat];
  const ok=g.case[0]==="s:"+s&&g.case[1]==="w:"+w&&g.case[2]==="r:"+r;
  say(g,who.name+" accuses: "+SUSPECTS.find(x=>x.id===s).name+", "+WEAPONS.find(x=>x.id===w).name+", "+ROOMS[r].name+".");
  if(ok){ g.phase="done"; g.winner=seat; g.turn=null; g.note=who.name+" solved the case!"; g.n++; return true; }
  who.out=true; g.reach=[]; say(g,who.name+" is wrong and is out of the game (but still shows cards).");
  const left=g.p.map((p,i)=>p.out?-1:i).filter(i=>i>=0);
  if(left.length===1){ g.phase="done"; g.winner=left[0]; g.turn=null; g.note=g.p[left[0]].name+" is the last detective standing."; g.n++; return true; }
  return nextTurn(g);
};
G.end=(g,seat)=>{ if(!need(g,seat,"move","act","end")) return false; return nextTurn(g); };
function nextTurn(g){ let k=g.turn; do{ k=(k+1)%g.p.length; }while(g.p[k].out); g.turn=k; g.stage="roll"; g.roll=0; g.reach=[]; g.sug=null; g.n++; say(g,g.p[k].name+"'s turn."); return true; }
/* ---- what the computers know ---- */
function observe(g){
  const sg=g.sug, t=triple(sg); g.kb.forEach((kb,i)=>{ if(!kb) return; for(const p of sg.passed) kb.none[p]=[...new Set(kb.none[p].concat(t))];
    if(sg.shownBy!==null&&i!==sg.shownBy&&i!==sg.by) kb.clauses.push({p:sg.shownBy,cards:t}); });
}
function infer(g,i){
  const kb=g.kb[i], N=g.p.length, owner={}; const poss={}; for(const c of CARDS) poss[c]=new Set([...g.p.keys(),"case"]);
  for(const c of g.p[i].hand){ poss[c]=new Set([i]); }
  for(const c of CARDS) if(!g.p[i].hand.includes(c)) poss[c].delete(i);
  for(const s of g.seen[i]) poss[s.card]=new Set([s.from]);
  for(let p=0;p<N;p++) for(const c of kb.none[p]) poss[c].delete(p);
  for(let loop=0;loop<30;loop++){ let ch=false;
    for(const c of CARDS) if(poss[c].size===1){ const o=[...poss[c]][0]; for(const d of CARDS) if(d!==c&&poss[d].delete&&false){} owner[c]=o; }
    for(const cl of kb.clauses){ const cand=cl.cards.filter(c=>poss[c].has(cl.p)); if(cand.length===1&&poss[cand[0]].size>1){ poss[cand[0]]=new Set([cl.p]); ch=true; } }
    for(let p=0;p<N;p++){ const fixed=CARDS.filter(c=>poss[c].size===1&&poss[c].has(p)); if(fixed.length===g.p[p].hand.length) for(const c of CARDS) if(poss[c].size>1&&poss[c].has(p)){ poss[c].delete(p); ch=true; } }
    for(const pre of ["s","w","r"]){ const l=CARDS.filter(c=>c[0]===pre), undecided=l.filter(c=>poss[c].has("case")); if(undecided.length===1&&poss[undecided[0]].size>1){ poss[undecided[0]]=new Set(["case"]); ch=true; }
      for(const c of l) if(poss[c].size===1&&!poss[c].has("case")){} }
    for(const c of CARDS) if(poss[c].size===1&&![...poss[c]].includes("case")) for(const d of CARDS) if(d!==c&&poss[d].size>1&&false){}
    /* a card known to be in someone's hand cannot be in the envelope */
    for(const c of CARDS) if(poss[c].size===1&&!poss[c].has("case")) {}
    for(const c of CARDS) if(poss[c].has("case")&&poss[c].size>1){ /* if every other owner has been ruled out it is the envelope */ }
    if(!ch) break; }
  return poss;
}
G.caseKnown=(g,i)=>{ const poss=infer(g,i), out=[]; for(const pre of ["s","w","r"]){ const l=CARDS.filter(c=>c[0]===pre&&poss[c].has("case")); if(l.length!==1) return null; out.push(l[0]); } return out; };
const possiblyCase=(poss,c)=>poss[c].has("case");
function pickShow(g,i,m){ const sg=g.sug, prev=g.seen[sg.by].map(s=>s.card), old=m.filter(c=>prev.includes(c)); const l=old.length?old:m; return l[rnd(l.length)]; }
function botTarget(g,seat,poss){
  const goals=ROOMS.map((_,r)=>r).filter(r=>possiblyCase(poss,"r:"+r)); const l=goals.length?goals:ROOMS.map((_,r)=>r);
  const from=me(g,seat); let best=null; for(const r of l){ const d=G.distance(from,room(r)); if(!best||d<best.d) best={r,d}; } return best.r;
}
G.think=g=>{
  const seat=g.turn; if(g.phase!=="play") return false;
  if(g.stage==="show"){ return false; }
  if(seat===null||!isCpu(g.p[seat].id)) return false; const poss=infer(g,seat), known=G.caseKnown(g,seat);
  if(known&&["roll","move","act","end"].includes(g.stage)) return G.accuse(g,seat,idOf(known[0]),idOf(known[1]),+idOf(known[2]));
  if(g.stage==="roll"){ if(g.p[seat].pulled&&isRoom(me(g,seat))&&g.p[seat].pulled) return G.stay(g,seat);
    const here=me(g,seat), tr=botTarget(g,seat,poss); if(isRoom(here)&&PASSAGE[roomOf(here)]!==undefined&&G.distance(here,room(PASSAGE[roomOf(here)]))>0&&room(PASSAGE[roomOf(here)])===room(tr)) return G.passage(g,seat);
    return G.roll(g,seat); }
  if(g.stage==="move"){ if(!g.reach.length) return G.end(g,seat); const tr=room(botTarget(g,seat,poss)); let best=null; for(const n of g.reach){ const d=G.distance(n,tr); if(!best||d<best.d||(d===best.d&&rnd(2))) best={n,d}; }
    const here=me(g,seat); if(isRoom(here)&&possiblyCase(poss,"r:"+roomOf(here))&&G.distance(here,tr)===0) return G.go(g,seat,here); return G.go(g,seat,best.n); }
  if(g.stage==="act"){ if(!isRoom(me(g,seat))) return G.end(g,seat);
    const ss=SUSPECTS.filter(s=>possiblyCase(poss,"s:"+s.id)), ws=WEAPONS.filter(w=>possiblyCase(poss,"w:"+w.id)), sl=ss.length?ss:SUSPECTS, wl=ws.length?ws:WEAPONS;
    return G.suggest(g,seat,sl[rnd(sl.length)].id,wl[rnd(wl.length)].id); }
  if(g.stage==="end") return G.end(g,seat);
  return false;
};
G.thinkShow=g=>{ const sg=g.sug; if(g.phase!=="play"||g.stage!=="show"||!sg||sg.resp===null||!isCpu(g.p[sg.resp].id)) return false; return G.show(g,sg.resp,pickShow(g,sg.resp,g.p[sg.resp].hand.filter(c=>triple(sg).includes(c)))); };
G.takeOver=(g,seat)=>{ const p=g.p[seat]; if(!p||isCpu(p.id)) return false; p.id="cpu-"+seat; p.name+=" (computer)"; g.kb[seat]={none:g.p.map(()=>[]),clauses:[]}; g.n++; return true; };
(root.Games=root.Games||{}).mystery=G;
G._ui={esc,cmd,rnd,isCpu,room,CORR};
})(typeof window!=="undefined"?window:globalThis);
