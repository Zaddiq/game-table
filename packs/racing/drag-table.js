"use strict";
/* Drag racing: the table and phone screens. Garage first (everyone builds a car in secret), then the race. */
(function(root){
const G=root.Games&&root.Games.drag; if(!G||!root.document) return;
const {CAT,by}=G, esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'", rnd=n=>root.Cards.randInt(n), isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const FIELDS=[["body","Body",CAT.bodies],["engine","Engine",CAT.engines],["cam","Cam",CAT.cams],["intake","Intake",CAT.intakes],["exhaust","Exhaust",CAT.exhausts],["adder","Power adder",CAT.adders],
  ["fuel","Fuel",CAT.fuels],["trans","Gearbox",CAT.trans],["axle","Rear axle",CAT.axles||null],["tires","Tyres",CAT.tires]];
const AX=CAT.axles||[2.56,2.73,3.08,3.23,3.42,3.55,3.73,3.91,4.10,4.30,4.56,4.88,5.13,5.57];
const LEVEL={1:3,2:25,3:80}, LNAME={1:"Easy",2:"Normal",3:"Strong"};
const money=n=>"$"+Math.round(n).toLocaleString("en-US");
const opt=(g,k)=>+g.opts[k]||0;
function problems(g,b,year){ const out=G.problems(b,year==null?opt(g,"year"):year); const bud=opt(g,"mode")?0:opt(g,"budget"); if(bud&&G.price(b)>bud) out.push("Over budget by "+money(G.price(b)-bud)+"."); return out; }
function tune(p){ /* no auto-tuning: players find their own shift points and gears */ p.build.shift=0; delete p.build.shifts; delete p.build.gears; }
function legalStart(g,rnd){ const o={year:opt(g,"year"),budget:opt(g,"budget")||1e9}, b=G.startBuild(); if(!G.problems(b,o.year).length&&G.price(b)<=o.budget) return b; return G.cpuBuild(o,rnd,4); }
function mk(g,id,name,cpu,level,rnd){ const o={year:opt(g,"year"),budget:opt(g,"budget")||1e9}; const p={id,name,cpu,manual:false,locked:false,build:null};
  if(cpu){ p.build=G.cpuBuild(o,rnd,LEVEL[level]||25); p.locked=true; p.manual=true; } else { p.build=legalStart(g,rnd); tune(p); } return p; }
/* season careers are kept on the host device under each player's name, so a season can be carried on at another table session */
const CKEY="gt-drag-careers", ckey=n=>String(n).trim().toLowerCase().slice(0,40);
const cStore=()=>{ try{ return JSON.parse(root.localStorage.getItem(CKEY)||"{}")||{}; }catch(e){ return {}; } };
const saveCareer=p=>{ try{ const all=cStore(); all[ckey(p.name)]=p.c; root.localStorage.setItem(CKEY,JSON.stringify(all)); }catch(e){} };
function loadCareer(name,year){ const c=cStore()[ckey(name)]; return c&&c.v===1&&c.build&&c.owned?c:G.careerNew(year); }
const rowOf=p=>{ const s=G.sim(p.build); return {id:p.id,name:p.name,et:s.et,mph:s.mph,t60:s.t60,t330:s.t330,t660:s.t660,mph660:s.mph660,weight:s.weight,hp:s.hp,price:Math.round(G.price(p.build)),
  body:by(CAT.bodies,p.build.body).name,engine:by(CAT.engines,p.build.engine).name,build:p.build}; };
const CATOF={body:"bodies",engine:"engines",cam:"cams",intake:"intakes",exhaust:"exhausts",adder:"adders",fuel:"fuels",trans:"trans",tires:"tires"};
/* a match race between season cars: the winner may take a stake from each loser (never more than the loser has) */
function settleStake(g){ const stake=opt(g,"stake"), win=g.results[0].id; g.note=""; if(!stake) return;
  const w=g.ps.find(p=>p.id===win); let got=0; for(const p of g.ps){ if(p.id===win) continue; const amt=Math.min(stake,p.c.cash); p.c.cash-=amt; w.c.cash+=amt; got+=amt; saveCareer(p); } saveCareer(w);
  g.note=w.name+" won "+money(got)+" from the other car"+(g.ps.length>2?"s":"")+"."; }
G.startGame=(g,people,rnd)=>{ if(g.phase==="garage"||g.phase==="season"||!people.length) return false; g.note=""; g.lastRace=null; const mode=opt(g,"mode");
  if(mode===1){ g.ps=people.slice(0,4).map(h=>({id:h.id,name:h.name,cpu:false,locked:false,manual:false,c:loadCareer(h.name,opt(g,"year"))})); g.ps.forEach(saveCareer); g.phase="season"; g.results=null; g.rounds=null; g.n++; return true; }
  if(mode===2){ if(people.length<2){ g.note="A match race needs at least two people, each with a season car."; g.n++; return true; }
    g.ps=people.slice(0,4).map(h=>{ const c=loadCareer(h.name,opt(g,"year")); return {id:h.id,name:h.name,cpu:false,locked:true,manual:true,c,build:c.build}; }); g.ps.forEach(saveCareer); G.finish(g); settleStake(g); return true; } const hs=people.slice(0,4), nc=Math.min(Math.max(opt(g,"cpus"),hs.length===1?1:0),4-hs.length);
  g.ps=hs.map(h=>mk(g,h.id,h.name,false,0,rnd)); for(let i=0;i<nc;i++) g.ps.push(mk(g,"cpu"+(i+1),"Computer "+(i+1)+" ("+LNAME[opt(g,"level")||2]+")",true,opt(g,"level")||2,rnd));
  g.phase="garage"; g.results=null; g.n++; return true; };
G.finish=g=>{ const row=rowOf;
  const rows={}; g.ps.forEach(p=>rows[p.id]=row(p)); const win=(a,b)=>rows[a].et<=rows[b].et?a:b, rounds=[], ids=g.ps.map(p=>p.id);
  if(+g.opts.format===1&&ids.length>=3){ const o=ids.slice(); for(let i=o.length-1;i>0;i--){ const j=root.Cards.randInt(i+1); [o[i],o[j]]=[o[j],o[i]]; }
    if(o.length===3){ const w=win(o[0],o[1]); rounds.push({name:"Round 1",pairs:[[o[0],o[1]]],ids:[o[0],o[1]]}); rounds.push({name:"Final",pairs:[[w,o[2]]],ids:[w,o[2]]}); }
    else { const w1=win(o[0],o[1]), w2=win(o[2],o[3]); rounds.push({name:"Semi-final 1",pairs:[[o[0],o[1]]],ids:[o[0],o[1]]}); rounds.push({name:"Semi-final 2",pairs:[[o[2],o[3]]],ids:[o[2],o[3]]}); rounds.push({name:"Final",pairs:[[w1,w2]],ids:[w1,w2]}); } }
  else rounds.push({name:"Race",pairs:null,ids:ids});
  for(const r of rounds){ r.results=r.ids.map(i=>rows[i]).sort((a,b)=>a.et-b.et); if(r.pairs) r.winners=r.pairs.map(pr=>win(pr[0],pr[1])); }
  g.rounds=rounds; g.results=rounds[rounds.length-1].results; g.phase="done"; g.n++; };
G.setPart=(g,id,f,v,i)=>{ const p=g.ps.find(x=>x.id===id); if(!p||g.phase!=="garage"||p.locked) return false; const b=p.build, year=opt(g,"year");
  if(f==="axle"){ v=+v; if(!AX.includes(v)) return false; b.axle=v; }
  else if(f==="shiftat"){ if(!G.setShift(b,+i,v)) return false; }
  else if(f==="gear"){ if(!G.setGear(b,+i,+v)) return false; }
  else if(f==="launch"){ v=Math.round(+v/100)*100; if(!(v>=1000&&v<=8000)) return false; b.launch=v; }
  else if(f==="stall"){ v=+v; if(!CAT.stalls.includes(v)) return false; b.stall=v; }
  else { const F=FIELDS.find(x=>x[0]===f); if(!F) return false; const x=by(F[2],v); if(!x||(year&&x.y>year)) return false; b[f]=v; if(f==="trans"){ delete b.gears; delete b.shifts; } }
  return true; };
G.lock=(g,id)=>{ const p=g.ps.find(x=>x.id===id); if(!p||g.phase!=="garage"||p.locked||problems(g,p.build).length) return false; p.locked=true; if(g.ps.every(q=>q.locked)) G.finish(g); else g.n++; return true; };
G.unlock=(g,id)=>{ const p=g.ps.find(x=>x.id===id); if(!p||g.phase!=="garage"||!p.locked||p.cpu) return false; p.locked=false; return true; };

const T={};
/* ---- season commands: shop, tuning and racing a ladder opponent ---- */
function seasonCmd(g,id,c){ const p=g.ps.find(x=>x.id===id); if(!p) return false; const cr=p.c, b=cr.build;
  if(c.a==="buy"){ if(!G.buy(cr,c.cat,c.id)) return false; G.equip(cr,c.cat,c.id); saveCareer(p); return true; }
  if(c.a==="fit"){ if(!G.equip(cr,c.cat,c.id)) return false; saveCareer(p); return true; }
  if(c.a==="sellp"){ if(!G.sell(cr,c.cat,c.id)) return false; saveCareer(p); return true; }
  if(c.a==="jobs"){ if(!G.oddJobs(cr)) return false; saveCareer(p); return true; }
  if(c.a==="set"){ const f=c.f, v=+c.v; if(f==="axle"&&AX.includes(v)) b.axle=v; else if(f==="shiftat"&&G.setShift(b,+c.i,v)){} else if(f==="gear"&&G.setGear(b,+c.i,v)){} else if(f==="launch"&&v>=1000&&v<=8000) b.launch=Math.round(v/100)*100; else if(f==="stall"&&CAT.stalls.includes(v)) b.stall=v; else return false; saveCareer(p); return true; }
  if(c.a==="restart"){ if(c.n!==g.n||!G.seasonOver(cr)) return false; p.c=G.careerNew(cr.year||opt(g,"year")); saveCareer(p); return true; }
  if(c.a==="race"){ if(c.n!==g.n||G.seasonOver(cr)||!G.canEnter(cr)) return false;
    const op=G.opponent(cr,opt(g,"level")||2,rnd), wk=cr.week, me={id:p.id,name:p.name,build:b}, rv={id:"opp",name:"Rival "+wk,build:op.build}, A=rowOf(me), B=rowOf(rv), won=A.et<B.et, prize=won?G.prize(cr):0;
    G.settle(cr,won); saveCareer(p); g.n++;
    g.lastRace={n:"s"+g.n,pid:id,ids:[id,"opp"],won,prize,fee:G.SEASON.fee,week:wk,rounds:[{name:"Week "+wk,pairs:null,ids:[id,"opp"],results:[A,B].sort((x,y)=>x.et-y.et)}]}; return true; }
  if(c.a==="again"){ g.phase="waiting"; g.results=null; g.lastRace=null; g.n++; return true; }
  return undefined; }
T.command=(t,id,c,people)=>{ const g=t.game; if(c.a==="start") return people.some(p=>p.id===id)&&c.n===g.n&&G.startGame(g,people,rnd); if(c.a==="test") return testPass(g,id);
  if(g.phase==="season"){ const r=seasonCmd(g,id,c); if(r!==undefined) return r; }
  if(c.a==="test") return testPass(g,id);
  if(c.n!==g.n&&c.a!=="set") return false;
  if(c.a==="set") return G.setPart(g,id,c.f,c.v,c.i);
  if(c.a==="lock") return G.lock(g,id); if(c.a==="unlock") return G.unlock(g,id); if(c.a==="again"){ g.phase="waiting"; g.results=null; g.n++; return true; } return false; };
T.main={label:t=>t.game.phase==="done"?"New race":"Start the garage",quiet:true,onPhone:()=>true,can:(t,people)=>(t.game.phase==="waiting"||t.game.phase==="done")&&people.length>0,run:(t,people)=>G.startGame(t.game,people,rnd),auto:()=>false};
T.skip={label:"Let the computer finish a build",confirm:"Lock in builds for players who are not ready?",can:t=>t.game.phase==="garage",run:t=>{ const g=t.game; for(const p of g.ps) if(!p.locked){ const o={year:opt(g,"year"),budget:opt(g,"budget")||1e9}; if(problems(g,p.build).length) p.build=G.cpuBuild(o,rnd,10); p.locked=true; } G.finish(g); return true; }};
const TESTFEE=20;
/* a test pass tells you the time, but the garage never does: tinkering is how you find the best settings */
function testPass(g,id){ const p=g.ps&&g.ps.find(x=>x.id===id); if(!p) return false; const season=g.phase==="season"&&p.c; if(!season&&(g.phase!=="garage"||p.locked)) return false;
  const b=season?p.c.build:p.build; if(season&&p.c.cash<TESTFEE) return false; if(problems(g,b,season?(p.c.year||0):undefined).length) return false;
  if(season){ p.c.cash-=TESTFEE; saveCareer(p); } const s=G.sim(b); p.tests=[{et:s.et,mph:s.mph,t60:s.t60,t660:s.t660,mph660:s.mph660}].concat(p.tests||[]).slice(0,6); return true; }
const summary=(g,b,year)=>{ const pk=G.peakPower(b); return {weight:G.weight(b),hp:Math.round(pk.hp),hpRpm:pk.rpm,price:Math.round(G.price(b)),probs:problems(g,b,year)}; };
const tuning=b=>{ const tr=by(CAT.trans,b.trans); return {drops:G.shiftDrops(b),gears:G.gearsOf(b),stock:tr.r,auto:tr.auto,redline:G.redline(b),peak:G.peakPower(b).rpm}; };
T.view=(t,people)=>{ const g=t.game; return {game:"drag",n:g.n,phase:g.phase,mode:opt(g,"mode"),stake:opt(g,"stake"),note:g.note||"",lastRace:g.lastRace||null,standings:(g.ps||[]).map(p=>p.c?{name:p.name,week:Math.min(p.c.week,G.SEASON.weeks),cash:p.c.cash,wins:p.c.wins,losses:p.c.losses,value:G.carValue(p.c)}:null),year:opt(g,"year"),budget:opt(g,"budget"),
  names:(g.ps||[]).map(p=>p.name),ids:(g.ps||[]).map(p=>p.id),locked:(g.ps||[]).map(p=>p.locked),results:g.results?g.results.map(r=>({id:r.id,name:r.name,et:r.et,mph:r.mph,t60:r.t60,t330:r.t330,t660:r.t660,mph660:r.mph660,weight:r.weight,hp:r.hp,price:r.price,body:r.body,engine:r.engine,build:r.build})):null,rounds:g.rounds?g.rounds.map(r=>({name:r.name,pairs:r.pairs,winners:r.winners,results:r.results})):null,
  seatsHere:people.slice(0,4).map(p=>({id:p.id,name:p.name}))}; };
T.privateView=(t,id)=>{ const g=t.game, p=g.ps&&g.ps.find(x=>x.id===id); if(!p) return {n:g.n,in:false}; if(g.phase==="season"&&p.c) return {n:g.n,in:true,season:true,c:p.c,tests:p.tests||[],tuning:tuning(p.c.build),sum:summary(g,p.c.build,p.c.year||0),canEnter:G.canEnter(p.c),prize:G.prize(p.c),carValue:G.carValue(p.c),over:G.seasonOver(p.c)}; return {n:g.n,in:true,build:p.build,tests:p.tests||[],tuning:tuning(p.build),sum:summary(g,p.build)}; };
const head=h=>'<h1 id="status" role="status" class="tight">'+h+'</h1>';
const rule=v=>(v.year?'Parts from '+v.year+' or earlier. ':'')+(v.budget?'Budget '+money(v.budget)+'.':'No budget limit.');
const started={}, skipped={}, raceD={}, COL=["#d9402b","#2f7de1","#e8b923","#35a853"];
/* the animated race: lights, then every car runs its own simulated trace. CSS animations with a negative delay pick up where they were if the screen redraws. */
const GAP=3, RD=rd=>2.0+Math.max(...rd.results.map(r=>r.et))+0.5;
function sched(v){ let t=0; const offs=[]; v.rounds.forEach((rd,i)=>{ offs.push(t); t+=RD(rd)+(i<v.rounds.length-1?GAP:0); }); return {offs,total:t}; }
const elapsed=v=>{ if(skipped[v.n]) return 9999; if(!started[v.n]) started[v.n]=Date.now(); return (Date.now()-started[v.n])/1000; };
function raceHtml(v){ const S=2.0, n=v.n, sc=sched(v), el0=elapsed(v); raceD[n]=sc.total; let r=0; sc.offs.forEach((o,i)=>{ if(el0>=o) r=i; });
  const rd=v.rounds[r], D=RD(rd), el=Math.min(el0-sc.offs[r],D+1), skip=el0>=9999;
  const runs=rd.results.slice().sort((a,b)=>v.ids.indexOf(a.id)-v.ids.indexOf(b.id)).map(x=>({r:x,tr:G.sim(x.build).trace}));
  let css="", lanes="";
  runs.forEach((x,i)=>{ const name="d"+n+"_"+r+"_"+i; let k="0%{left:0}"+(S/D*100).toFixed(2)+"%{left:0}"; const tr=x.tr;
    for(let j=5;j<tr.length-1;j+=5) k+=((S+tr[j].t)/D*100).toFixed(2)+"%{left:"+(Math.min(tr[j].x,1320)/1320*100).toFixed(2)+"%}";
    k+=((S+x.r.et)/D*100).toFixed(2)+"%{left:100%}100%{left:100%}"; css+="@keyframes "+name+"{"+k+"}";
    const c=COL[Math.max(0,v.ids.indexOf(x.r.id))%4];
    lanes+='<div class="dlane"><div class="dcar" style="background:'+c+';animation:'+name+' '+D+'s linear '+(-el)+'s both"><i></i><i></i></div><span class="dwho">'+esc(x.r.name)+'</span>'+
      '<span class="dfin" style="animation:dshow .01s linear '+(S+x.r.et-el).toFixed(2)+'s both">'+x.r.et.toFixed(2)+' s · '+x.r.mph.toFixed(0)+' mph</span></div>'; });
  const lights=[.3,.8,1.3].map(d=>'<b class="lt am" style="animation:dlit .01s linear '+(d-el).toFixed(2)+'s both"></b>').join("")+'<b class="lt gr" style="animation:dlit .01s linear '+(1.8-el).toFixed(2)+'s both"></b>';
  const prev=v.rounds.slice(0,r).map(q=>'<p class="dim">'+esc(q.name)+': '+q.pairs.map((pr,i)=>esc(nm(v,q.winners[i]))+' beat '+esc(nm(v,pr[0]===q.winners[i]?pr[1]:pr[0]))).join("; ")+'</p>').join("");
  const pairs=rd.pairs?'<p class="dim">'+rd.pairs.map(pr=>esc(nm(v,pr[0]))+' vs '+esc(nm(v,pr[1]))).join(" · ")+'</p>':"";
  return '<style>'+css+'</style><div class="drace" id="race">'+(v.rounds.length>1?'<h3 id="roundname">'+esc(rd.name)+'</h3>'+pairs:"")+'<div class="dtree">'+lights+'</div><div class="dtrack"><span class="dmk" style="left:50%">1/8</span>'+lanes+'</div>'+prev+(skip?"":'<button id="skiprace" class="plain" data-skip="'+n+'">Skip to results</button>')+'</div>'; }
const nm=(v,id)=>{ for(const q of v.rounds){ const r=q.results.find(x=>x.id===id); if(r) return r.name; } return "?"; };
const slipWrap=(v,me)=>'<div class="dslipwrap" style="animation:dshow .4s linear '+(sched(v).total-elapsed(v)).toFixed(2)+'s both">'+v.rounds.map(q=>(v.rounds.length>1?'<h3>'+esc(q.name)+'</h3>':"")+resultsHtml(q.results,me)).join("")+'</div>';
/* a round change on a screen that is already showing: redraw just the race */
function resultsHtml(res,me){ const best=res[0].et; return '<table class="dslip" id="slip"><tr><th></th><th>Driver</th><th>Car</th><th>60 ft</th><th>1/8</th><th>1/4</th><th>mph</th></tr>'+res.map((r,i)=>
  '<tr class="'+(r.id===me?"me":"")+'"><td>'+(i+1)+'</td><td>'+esc(r.name)+'</td><td class="dim">'+esc(r.body)+', '+esc(r.engine)+'<br>'+r.weight+' lb, '+r.hp+' hp, '+money(r.price)+'</td><td>'+r.t60.toFixed(2)+'</td><td>'+r.t660.toFixed(2)+'</td><td><b>'+r.et.toFixed(2)+'</b>'+(i?' <span class="dim">+'+(r.et-best).toFixed(2)+'</span>':'')+'</td><td>'+r.mph.toFixed(1)+'</td></tr>').join("")+'</table>'; }
const MODETXT=["Build a car from period parts, then race it down the quarter mile. Lowest time wins.","Season: start with $2,500 and a starter car. Win races to earn cash, upgrade, sell spare parts, and try again after a loss. Each person's season is saved under their name.","Match race: bring your season cars and race head to head. The winner can take a stake from the others (set in the options)."];
const standings=v=>'<table class="dslip" id="stand"><tr><th>Driver</th><th>Week</th><th>Cash</th><th>Car worth</th><th>W-L</th></tr>'+v.standings.map(r=>r?'<tr><td>'+esc(r.name)+'</td><td>'+r.week+'</td><td>'+money(r.cash)+'</td><td>'+money(r.value)+'</td><td>'+r.wins+'-'+r.losses+'</td></tr>':"").join("")+'</table>';
const reveal=(o,inner)=>'<div class="dslipwrap" style="animation:dshow .4s linear '+(sched(o).total-elapsed(o)).toFixed(2)+'s both">'+inner+'</div>';
const outcome=r=>'<p id="outcome"><b>'+(r.won?"Won "+money(r.prize):"Lost")+'</b>'+(r.won?"":". The car is kept: change it or try again.")+'</p>';
T.tableHtml=v=>v.phase==="waiting"?'<p>'+MODETXT[v.mode||0]+'</p>'+(v.note?'<p id="note">'+esc(v.note)+'</p>':"")+'<p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :v.phase==="season"?'<div class="big">'+(v.lastRace?'<h3>Latest race: '+esc(v.names[v.ids.indexOf(v.lastRace.pid)]||"")+'</h3>'+raceHtml(v.lastRace)+reveal(v.lastRace,outcome(v.lastRace)):"")+'<h2>Season standings</h2>'+standings(v)+'</div>'
  :v.phase==="garage"?'<p>In the garage: '+v.names.map((n,i)=>esc(n)+(v.locked[i]?" ✓":"…")).join(" · ")+'</p><p class="dim">'+rule(v)+'</p>'
  :'<div class="big">'+raceHtml(v)+slipWrap(v,null)+(v.note?reveal(v,'<p id="stakenote">'+esc(v.note)+'</p>'):"")+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="season"?"Season. "+v.standings.filter(x=>x).map(r=>esc(r.name)+" week "+r.week+", "+money(r.cash)).join(" · "):v.phase==="garage"?"Building cars. "+v.locked.filter(x=>x).length+" of "+v.locked.length+" ready.":(skipped[v.n]||(started[v.n]&&raceD[v.n]&&(Date.now()-started[v.n])/1000>raceD[v.n])?"Winner: "+esc(v.results[0].name)+" in "+v.results[0].et.toFixed(2)+" s":"Racing…");
function listHtml(v,own,ui){ const F=FIELDS.find(f=>f[0]===ui.tab); const b=own.build;
  if(ui.tab==="tune"){ const t=own.tuning, pm=(f,d,lab,id)=>'<button class="plain" id="'+id+'" '+cmd({a:"set",f,v:(b[f]||0)+d})+'>'+lab+'</button>', ord=["1st","2nd","3rd","4th","5th"];
    const shifts='<h3>Shift points</h3>'+t.drops.map((d,i)=>'<div class="drow"><span>'+ord[i]+' to '+ord[i+1]+' at <b id="sh'+i+'">'+d.at+'</b> rpm</span><span class="dpb2"><button class="plain" id="shm'+i+'" '+cmd({a:"set",f:"shiftat",i,v:d.at-250})+'>−250</button><button class="plain" id="shp'+i+'" '+cmd({a:"set",f:"shiftat",i,v:d.at+250})+'>+250</button></span></div>'+
      '<p class="dim" id="drop'+i+'">Lands at '+d.drop+' rpm in '+ord[i+1]+'.</p>').join("")+'<p class="dim">This engine makes its peak power near '+t.peak+' rpm and stops at '+t.redline+'.</p>';
    const gears=t.auto?'<p class="dim">An automatic has fixed gears.</p>':'<h3>Gear ratios</h3>'+t.gears.slice(0,-1).map((g,i)=>'<div class="drow"><span>'+ord[i]+': <b id="gr'+i+'">'+g.toFixed(2)+'</b> <span class="dim">(box '+t.stock[i].toFixed(2)+')</span></span><span class="dpb2"><button class="plain" id="grm'+i+'" '+cmd({a:"set",f:"gear",i,v:-1})+'>Taller</button><button class="plain" id="grp'+i+'" '+cmd({a:"set",f:"gear",i,v:1})+'>Lower</button></span></div>').join("")+'<p class="dim">A lower gear (bigger number) pulls harder but the engine reaches the shift point sooner. Each changed gear costs $40. The last gear is fixed.</p>';
    return '<div class="dtune">'+shifts+gears+(t.auto?'<h3>Converter stall</h3><div class="row">'+CAT.stalls.map(s=>'<button class="'+(s===b.stall?"":"plain")+'" '+cmd({a:"set",f:"stall",v:s})+'>'+s+'</button>').join("")+'</div>'
      :'<h3>Launch</h3><p>Launch at <b id="vlaunch">'+(b.launch||3500)+'</b> rpm</p><div class="row two">'+pm("launch",-250,"−250","lm")+pm("launch",250,"+250","lp")+'</div>')+'</div>'; }
  if(ui.tab==="axle") return '<div class="row dax">'+AX.map(a=>'<button class="'+(a===b.axle?"":"plain")+'" '+cmd({a:"set",f:"axle",v:a})+'>'+a.toFixed(2)+'</button>').join("")+'</div><p class="dim">Low numbers: relaxed cruising, high top speed. High numbers: quicker off the line but you run out of speed before the end.</p>';
  return '<div class="dparts">'+F[2].map(x=>{ const ok=!v.year||x.y<=v.year, on=b[F[0]]===x.id; return '<button class="dp '+(on?"on":"plain")+'" id="p-'+F[0]+'-'+x.id+'" '+(ok?cmd({a:"set",f:F[0],v:x.id}):"disabled")+'><b>'+esc(x.name)+'</b>'+
    '<span class="dim">'+(x.note?esc(x.note)+' · ':"")+(ok?(x.price?money(x.price):"included"):"not built until "+x.y)+'</span></button>'; }).join("")+'</div>'; }
const testHtml=(own,fee)=>'<div class="dtest"><button id="testpass" class="plain" '+cmd({a:"test"})+(own.sum.probs.length||(fee&&own.c.cash<fee)?" disabled":"")+'>Test pass'+(fee?' ('+money(fee)+')':"")+'</button>'+(own.tests.length?'<table class="dslip" id="tests"><tr><th>Last passes</th><th>60 ft</th><th>1/8</th><th>1/4</th><th>mph</th></tr>'+own.tests.map((t,i)=>'<tr><td>'+(i?"":"latest")+'</td><td>'+t.t60.toFixed(2)+'</td><td>'+t.t660.toFixed(2)+'</td><td><b>'+t.et.toFixed(2)+'</b></td><td>'+t.mph.toFixed(0)+'</td></tr>').join("")+'</table>':'<p class="dim">Run a test pass to see how the car does. Change a gear or a shift point and run it again.</p>')+'</div>';
function shopList(v,own,ui){ const c=own.c, F=FIELDS.find(f=>f[0]===ui.tab);
  if(ui.tab==="tune"||ui.tab==="axle") return listHtml(v,{build:c.build,tuning:own.tuning},ui);
  const cat=CATOF[F[0]], on=c.build[F[0]];
  return '<div class="dparts">'+F[2].map(x=>{ const owned=c.owned[cat].includes(x.id), fitted=on===x.id, avail=!c.year||x.y<=c.year, base=cat+"-"+x.id; let btn, sell="";
    if(fitted) btn='<button class="on" id="p-'+base+'" disabled>On car</button>';
    else if(owned) btn='<button id="p-'+base+'" '+cmd({a:"fit",cat,id:x.id})+'>Fit</button>';
    else if(avail) btn='<button id="p-'+base+'" '+(x.price>c.cash?"disabled":cmd({a:"buy",cat,id:x.id}))+'>Buy '+money(x.price)+'</button>';
    else btn='<button id="p-'+base+'" disabled>from '+x.y+'</button>';
    if(owned&&!fitted&&x.price>0) sell='<button class="plain" id="s-'+base+'" '+cmd({a:"sellp",cat,id:x.id})+'>Sell '+money(G.sellValue(cat,x.id))+'</button>';
    return '<div class="dp2"><div class="dpi"><b>'+esc(x.name)+'</b><span class="dim">'+(x.note?esc(x.note)+' · ':"")+(x.price?'list '+money(x.price):"included")+'</span></div><div class="dpb">'+btn+sell+'</div></div>'; }).join("")+'</div>'; }
function seasonPhone(v,id,ui,own){
  if(!own||!own.in||!own.season) return head("Watching")+standings(v)+(v.lastRace?raceHtml(v.lastRace)+reveal(v.lastRace,outcome(v.lastRace)):"");
  const c=own.c, s=own.sum, r=v.lastRace;
  if(r&&r.pid===id&&ui.hide!==r.n) return head("Race day")+raceHtml(r)+reveal(r,outcome(r)+resultsHtml(r.rounds[0].results,id)+'<button id="back" class="wide" data-hide="'+r.n+'">Back to the garage</button>');
  const bar='<p id="cashbar"><b>Week '+Math.min(c.week,G.SEASON.weeks)+' of '+G.SEASON.weeks+'</b> · Cash <b id="cash">'+money(c.cash)+'</b> · '+c.wins+' won, '+c.losses+' lost</p>';
  if(own.over) return head("Season complete")+'<p id="seasonend">'+c.wins+' wins, '+c.losses+' losses. Cash '+money(c.cash)+' plus car resale '+money(own.carValue)+' = <b>'+money(c.cash+own.carValue)+'</b>.</p>'+standings(v)+'<button id="restart" class="wide" '+cmd({a:"restart",n:v.n})+'>Start a new season</button>';
  if(ui.tab==null) ui.tab="engine";
  const b=c.build, carName=esc(by(CAT.bodies,b.body).name)+" · "+esc(by(CAT.engines,b.engine).name);
  const stats='<div class="dstats" id="stats"><b>'+carName+'</b><br>'+s.weight+' lb · '+s.hp+' hp at '+s.hpRpm+' rpm · resale '+money(own.carValue)+'</div>';
  const warn=s.probs.length?'<ul class="dwarn" id="warn">'+s.probs.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>':"";
  const tabs=FIELDS.concat([["tune","Tuning"]]).map(f=>'<button class="dt '+(ui.tab===f[0]?"on":"plain")+'" id="tab-'+f[0]+'" data-tab="'+f[0]+'">'+f[1]+'</button>').join("");
  const go=own.canEnter?'<button id="race" class="wide" '+cmd({a:"race",n:v.n})+'>Race week '+c.week+': entry '+money(G.SEASON.fee)+', win '+money(own.prize)+'</button>'
    :c.cash<G.SEASON.fee?'<p class="dim">Not enough for the entry fee. Sell a spare part, or:</p><button id="jobs" class="plain" '+cmd({a:"jobs",n:v.n})+'>Odd jobs: earn '+money(G.SEASON.jobs)+'</button>':'<button id="race" class="wide" disabled>Fix the car to race</button>';
  return head("Season garage")+bar+stats+warn+go+testHtml(own,TESTFEE)+'<div class="dtabs">'+tabs+'</div>'+shopList(v,own,ui); }
T.phoneHtml=(v,id,ui,own)=>{
  const here=v.seatsHere.some(s=>s.id===id);
  if(v.phase==="season") return seasonPhone(v,id,ui,own);
  if(v.phase==="waiting") return head("Drag Racing")+'<p class="dim">'+MODETXT[v.mode||0]+'</p>'+(v.note?'<p id="note">'+esc(v.note)+'</p>':"")+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>'+["Open the garage","Start the season","Race the season cars"][v.mode||0]+'</button>':'<p>The table is full.</p>')+'<p class="dim"><a href="theme.html" target="_blank" rel="noopener">Use real names for cars, engines and parts (private to this device)</a></p>';
  if(v.phase==="done") return head("The race")+raceHtml(v)+slipWrap(v,id)+(v.note?reveal(v,'<p id="stakenote">'+esc(v.note)+'</p>'):"")+(here?'<button id="again" class="wide" '+cmd({a:"again",n:v.n})+'>New race</button>':"");
  if(!own||!own.in) return head("Watching")+'<p>'+v.names.map((n,i)=>esc(n)+(v.locked[i]?" ✓":"…")).join(" · ")+'</p>';
  if(ui.tab==null) ui.tab="engine";
  const s=own.sum, locked=v.locked[v.ids.indexOf(id)];
  const tabs=FIELDS.concat([["tune","Tuning"]]).map(f=>'<button class="dt '+(ui.tab===f[0]?"on":"plain")+'" id="tab-'+f[0]+'" data-tab="'+f[0]+'">'+f[1]+'</button>').join("");
  const b=own.build, carName=esc(by(CAT.bodies,b.body).name)+" · "+esc(by(CAT.engines,b.engine).name);
  const stats='<div class="dstats" id="stats"><b>'+carName+'</b><br>'+s.weight+' lb · '+s.hp+' hp at '+s.hpRpm+' rpm · '+money(s.price)+(v.budget?' of '+money(v.budget):"")+'</div>';
  const warn=s.probs.length?'<ul class="dwarn" id="warn">'+s.probs.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>':"";
  if(locked) return head("Ready")+stats+'<p>Waiting for: '+(v.names.filter((n,i)=>!v.locked[i]).map(esc).join(", ")||"nobody")+'</p><button id="unlock" class="plain" '+cmd({a:"unlock",n:v.n})+'>Back to the garage</button>';
  return head("Build your car")+'<p class="dim">'+rule(v)+'</p>'+stats+warn+testHtml(own,0)+'<div class="dtabs">'+tabs+'</div>'+listHtml(v,own,ui)+
    '<button id="lock" class="wide" '+(s.probs.length?"disabled":cmd({a:"lock",n:v.n}))+'>Lock in and race</button>'; };
T.tap=(d,ui)=>{ if(d.tab) ui.tab=d.tab; if(d.hide) ui.hide=d.hide; if(d.skip) skipped[d.skip]=true; };
T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=false; T.bot=()=>false;
T.newGame=old=>old&&old.v===1&&old.ps!==undefined?old:{v:1,n:0,phase:"waiting",opts:{mode:"0",stake:"0",format:"1",year:"1970",budget:"0",cpus:"1",level:"2"},ps:[],results:null};
T.options=[{key:"mode",label:"Mode",choices:[["0","Single race: build a car"],["1","Season: earn and upgrade"],["2","Match race: season cars"]]},{key:"stake",label:"Match stake",choices:[["0","None"],["100","$100"],["250","$250"],["500","$500"]]},{key:"year",label:"Year",choices:[["1960","1960"],["1965","1965"],["1970","1970"],["1975","1975"],["1985","1985"],["1999","1999"]]},
  {key:"budget",label:"Budget",choices:[["0","No limit"],["3000","$3,000"],["5000","$5,000"],["8000","$8,000"],["15000","$15,000"]]},
  {key:"format",label:"Format",choices:[["1","Two lanes: pairs race, winners advance"],["0","All cars together (up to 4 lanes)"]]},{key:"cpus",label:"Computer cars",choices:[["0","None"],["1","1"],["2","2"],["3","3"]]},{key:"level",label:"Computer",choices:[["1","Easy"],["2","Normal"],["3","Strong"]]}];
let tmr=null;
T.drawn=(v,id,ui,own,el)=>{ clearTimeout(tmr); if(v.phase!=="done"||v.rounds.length<2||skipped[v.n]) return; const sc=sched(v), e=elapsed(v);
  const next=sc.offs.find(o=>o>e); if(next===undefined) return;
  tmr=setTimeout(()=>{ const r=document.getElementById("race"); if(r) r.outerHTML=raceHtml(v); T.drawn(v,id,ui,own,el); },(next-e)*1000+50); };
/* private names: this device swaps the generic part names for the ones saved in theme.html, only in what it draws */
function swapNames(){ const Th=root.Theme; if(!Th||!Th.hasCustom||!Th.hasCustom("drag")) return null; const th=Th.get("drag"), pairs=[];
  for(const k of ["bodies","engines","cams","intakes","exhausts","adders","trans","tires"]) CAT[k].forEach((x,i)=>{ if(th[k]&&th[k][i]&&th[k][i]!==x.name) pairs.push([esc(x.name),esc(th[k][i])]); });
  pairs.sort((a,b)=>b[0].length-a[0].length); return pairs; }
const loc=h=>{ const m=swapNames(); if(!m||typeof h!=="string") return h; for(const [a,b] of m) h=h.split(a).join(b); return h; };
for(const f of ["tableHtml","phoneHtml","status"]){ const inner=T[f]; T[f]=(...a)=>loc(inner(...a)); }
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
