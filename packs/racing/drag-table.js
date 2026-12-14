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
function problems(g,b){ const out=G.problems(b,opt(g,"year")); const bud=opt(g,"budget"); if(bud&&G.price(b)>bud) out.push("Over budget by "+money(G.price(b)-bud)+"."); return out; }
function tune(p){ if(p.manual) return; p.build.shift=0; p.build.shift=G.bestShift(p.build); Object.assign(p.build,G.bestLaunch(p.build)); }
function legalStart(g,rnd){ const o={year:opt(g,"year"),budget:opt(g,"budget")||1e9}, b=G.startBuild(); if(!G.problems(b,o.year).length&&G.price(b)<=o.budget) return b; return G.cpuBuild(o,rnd,4); }
function mk(g,id,name,cpu,level,rnd){ const o={year:opt(g,"year"),budget:opt(g,"budget")||1e9}; const p={id,name,cpu,manual:false,locked:false,build:null};
  if(cpu){ p.build=G.cpuBuild(o,rnd,LEVEL[level]||25); p.locked=true; p.manual=true; } else { p.build=legalStart(g,rnd); tune(p); } return p; }
G.startGame=(g,people,rnd)=>{ if(g.phase==="garage"||!people.length) return false; const hs=people.slice(0,4), nc=Math.min(Math.max(opt(g,"cpus"),hs.length===1?1:0),4-hs.length);
  g.ps=hs.map(h=>mk(g,h.id,h.name,false,0,rnd)); for(let i=0;i<nc;i++) g.ps.push(mk(g,"cpu"+(i+1),"Computer "+(i+1)+" ("+LNAME[opt(g,"level")||2]+")",true,opt(g,"level")||2,rnd));
  g.phase="garage"; g.results=null; g.n++; return true; };
G.finish=g=>{ const row=p=>{ const s=G.sim(p.build); return {id:p.id,name:p.name,et:s.et,mph:s.mph,t60:s.t60,t330:s.t330,t660:s.t660,mph660:s.mph660,weight:s.weight,hp:s.hp,price:Math.round(G.price(p.build)),
    body:by(CAT.bodies,p.build.body).name,engine:by(CAT.engines,p.build.engine).name,build:p.build}; };
  const rows={}; g.ps.forEach(p=>rows[p.id]=row(p)); const win=(a,b)=>rows[a].et<=rows[b].et?a:b, rounds=[], ids=g.ps.map(p=>p.id);
  if(+g.opts.format===1&&ids.length>=3){ const o=ids.slice(); for(let i=o.length-1;i>0;i--){ const j=root.Cards.randInt(i+1); [o[i],o[j]]=[o[j],o[i]]; }
    if(o.length===3){ const w=win(o[0],o[1]); rounds.push({name:"Round 1",pairs:[[o[0],o[1]]],ids:[o[0],o[1]]}); rounds.push({name:"Final",pairs:[[w,o[2]]],ids:[w,o[2]]}); }
    else { const w1=win(o[0],o[1]), w2=win(o[2],o[3]); rounds.push({name:"Semi-final 1",pairs:[[o[0],o[1]]],ids:[o[0],o[1]]}); rounds.push({name:"Semi-final 2",pairs:[[o[2],o[3]]],ids:[o[2],o[3]]}); rounds.push({name:"Final",pairs:[[w1,w2]],ids:[w1,w2]}); } }
  else rounds.push({name:"Race",pairs:null,ids:ids});
  for(const r of rounds){ r.results=r.ids.map(i=>rows[i]).sort((a,b)=>a.et-b.et); if(r.pairs) r.winners=r.pairs.map(pr=>win(pr[0],pr[1])); }
  g.rounds=rounds; g.results=rounds[rounds.length-1].results; g.phase="done"; g.n++; };
G.setPart=(g,id,f,v)=>{ const p=g.ps.find(x=>x.id===id); if(!p||g.phase!=="garage"||p.locked) return false; const b=p.build, year=opt(g,"year");
  if(f==="axle"){ v=+v; if(!AX.includes(v)) return false; b.axle=v; }
  else if(f==="shift"){ v=Math.round(+v/50)*50; if(!(v>=2500&&v<=9500)) return false; b.shift=v; p.manual=true; }
  else if(f==="launch"){ v=Math.round(+v/100)*100; if(!(v>=1000&&v<=8000)) return false; b.launch=v; p.manual=true; }
  else if(f==="stall"){ v=+v; if(!CAT.stalls.includes(v)) return false; b.stall=v; p.manual=true; }
  else { const F=FIELDS.find(x=>x[0]===f); if(!F) return false; const x=by(F[2],v); if(!x||(year&&x.y>year)) return false; b[f]=v; tune(p); }
  return true; };
G.lock=(g,id)=>{ const p=g.ps.find(x=>x.id===id); if(!p||g.phase!=="garage"||p.locked||problems(g,p.build).length) return false; p.locked=true; if(g.ps.every(q=>q.locked)) G.finish(g); else g.n++; return true; };
G.unlock=(g,id)=>{ const p=g.ps.find(x=>x.id===id); if(!p||g.phase!=="garage"||!p.locked||p.cpu) return false; p.locked=false; return true; };

const T={};
T.command=(t,id,c,people)=>{ const g=t.game; if(c.a==="start") return people.some(p=>p.id===id)&&c.n===g.n&&G.startGame(g,people,rnd); if(c.n!==g.n&&c.a!=="set"&&c.a!=="auto") return false;
  if(c.a==="set") return G.setPart(g,id,c.f,c.v); if(c.a==="auto"){ const p=g.ps&&g.ps.find(x=>x.id===id); if(!p||p.locked||g.phase!=="garage") return false; p.manual=false; tune(p); return true; }
  if(c.a==="lock") return G.lock(g,id); if(c.a==="unlock") return G.unlock(g,id); if(c.a==="again"){ g.phase="waiting"; g.results=null; g.n++; return true; } return false; };
T.main={label:t=>t.game.phase==="done"?"New race":"Start the garage",quiet:true,onPhone:()=>true,can:(t,people)=>(t.game.phase==="waiting"||t.game.phase==="done")&&people.length>0,run:(t,people)=>G.startGame(t.game,people,rnd),auto:()=>false};
T.skip={label:"Let the computer finish a build",confirm:"Lock in builds for players who are not ready?",can:t=>t.game.phase==="garage",run:t=>{ const g=t.game; for(const p of g.ps) if(!p.locked){ const o={year:opt(g,"year"),budget:opt(g,"budget")||1e9}; if(problems(g,p.build).length) p.build=G.cpuBuild(o,rnd,10); p.locked=true; } G.finish(g); return true; }};
const summary=(g,b)=>{ const s=G.sim(b); return {et:s.et,mph:s.mph,weight:s.weight,hp:s.hp,hpRpm:s.hpRpm,price:Math.round(G.price(b)),probs:problems(g,b)}; };
T.view=(t,people)=>{ const g=t.game; return {game:"drag",n:g.n,phase:g.phase,year:opt(g,"year"),budget:opt(g,"budget"),
  names:(g.ps||[]).map(p=>p.name),ids:(g.ps||[]).map(p=>p.id),locked:(g.ps||[]).map(p=>p.locked),results:g.results?g.results.map(r=>({id:r.id,name:r.name,et:r.et,mph:r.mph,t60:r.t60,t330:r.t330,t660:r.t660,mph660:r.mph660,weight:r.weight,hp:r.hp,price:r.price,body:r.body,engine:r.engine,build:r.build})):null,rounds:g.rounds?g.rounds.map(r=>({name:r.name,pairs:r.pairs,winners:r.winners,results:r.results})):null,
  seatsHere:people.slice(0,4).map(p=>({id:p.id,name:p.name}))}; };
T.privateView=(t,id)=>{ const g=t.game, p=g.ps&&g.ps.find(x=>x.id===id); if(!p) return {n:g.n,in:false}; return {n:g.n,in:true,build:p.build,manual:p.manual,sum:summary(g,p.build)}; };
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
T.tableHtml=v=>v.phase==="waiting"?'<p>Build a car from period parts, then race it down the quarter mile. Lowest time wins.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :v.phase==="garage"?'<p>In the garage: '+v.names.map((n,i)=>esc(n)+(v.locked[i]?" ✓":"…")).join(" · ")+'</p><p class="dim">'+rule(v)+'</p>'
  :'<div class="big">'+raceHtml(v)+slipWrap(v,null)+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="garage"?"Building cars. "+v.locked.filter(x=>x).length+" of "+v.locked.length+" ready.":(skipped[v.n]||(started[v.n]&&raceD[v.n]&&(Date.now()-started[v.n])/1000>raceD[v.n])?"Winner: "+esc(v.results[0].name)+" in "+v.results[0].et.toFixed(2)+" s":"Racing…");
function listHtml(v,own,ui){ const F=FIELDS.find(f=>f[0]===ui.tab); const b=own.build;
  if(ui.tab==="tune"){ const tr=by(CAT.trans,b.trans), pm=(f,d,lab)=>'<button class="plain" '+cmd({a:"set",f,v:(b[f]||0)+d})+'>'+lab+'</button>';
    return '<div class="dtune"><p>Shift at <b id="vshift">'+b.shift+'</b> rpm</p><div class="row two">'+pm("shift",-250,"−250")+pm("shift",250,"+250")+'</div>'+
      (tr.auto?'<p>Converter stall <b>'+b.stall+'</b> rpm</p><div class="row">'+CAT.stalls.map(s=>'<button class="'+(s===b.stall?"":"plain")+'" '+cmd({a:"set",f:"stall",v:s})+'>'+s+'</button>').join("")+'</div>'
        :'<p>Launch at <b id="vlaunch">'+b.launch+'</b> rpm</p><div class="row two">'+pm("launch",-250,"−250")+pm("launch",250,"+250")+'</div>')+
      '<button id="auto" class="plain" '+cmd({a:"auto"})+'>Auto-tune shift and launch</button><p class="dim">'+(own.manual?"Tuned by hand.":"Auto-tuned for this build.")+'</p></div>'; }
  if(ui.tab==="axle") return '<div class="row dax">'+AX.map(a=>'<button class="'+(a===b.axle?"":"plain")+'" '+cmd({a:"set",f:"axle",v:a})+'>'+a.toFixed(2)+'</button>').join("")+'</div><p class="dim">Low numbers: relaxed cruising, high top speed. High numbers: quicker off the line but you run out of speed before the end.</p>';
  return '<div class="dparts">'+F[2].map(x=>{ const ok=!v.year||x.y<=v.year, on=b[F[0]]===x.id; return '<button class="dp '+(on?"on":"plain")+'" id="p-'+F[0]+'-'+x.id+'" '+(ok?cmd({a:"set",f:F[0],v:x.id}):"disabled")+'><b>'+esc(x.name)+'</b>'+
    '<span class="dim">'+(x.note?esc(x.note)+' · ':"")+(ok?(x.price?money(x.price):"included"):"not built until "+x.y)+'</span></button>'; }).join("")+'</div>'; }
T.phoneHtml=(v,id,ui,own)=>{
  const here=v.seatsHere.some(s=>s.id===id);
  if(v.phase==="waiting") return head("Drag Racing")+'<p class="dim">Build a car from period parts and race it down the quarter mile. Shortest time wins.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Open the garage</button>':'<p>The table is full.</p>')+'<p class="dim"><a href="theme.html" target="_blank" rel="noopener">Use real car and engine names (private to this device)</a></p>';
  if(v.phase==="done") return head("The race")+raceHtml(v)+slipWrap(v,id)+(here?'<button id="again" class="wide" '+cmd({a:"again",n:v.n})+'>New race</button>':"");
  if(!own||!own.in) return head("Watching")+'<p>'+v.names.map((n,i)=>esc(n)+(v.locked[i]?" ✓":"…")).join(" · ")+'</p>';
  if(ui.tab==null) ui.tab="engine";
  const s=own.sum, locked=v.locked[v.ids.indexOf(id)];
  const tabs=FIELDS.concat([["tune","Tuning"]]).map(f=>'<button class="dt '+(ui.tab===f[0]?"on":"plain")+'" id="tab-'+f[0]+'" data-tab="'+f[0]+'">'+f[1]+'</button>').join("");
  const b=own.build, carName=esc(by(CAT.bodies,b.body).name)+" · "+esc(by(CAT.engines,b.engine).name);
  const stats='<div class="dstats" id="stats"><b>'+carName+'</b><br>'+s.weight+' lb · '+s.hp+' hp at '+s.hpRpm+' rpm · '+money(s.price)+(v.budget?' of '+money(v.budget):"")+'<br>Quarter mile about <b id="est">'+s.et.toFixed(2)+'</b> s at '+s.mph.toFixed(0)+' mph</div>';
  const warn=s.probs.length?'<ul class="dwarn" id="warn">'+s.probs.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>':"";
  if(locked) return head("Ready")+stats+'<p>Waiting for: '+(v.names.filter((n,i)=>!v.locked[i]).map(esc).join(", ")||"nobody")+'</p><button id="unlock" class="plain" '+cmd({a:"unlock",n:v.n})+'>Back to the garage</button>';
  return head("Build your car")+'<p class="dim">'+rule(v)+'</p>'+stats+warn+'<div class="dtabs">'+tabs+'</div>'+listHtml(v,own,ui)+
    '<button id="lock" class="wide" '+(s.probs.length?"disabled":cmd({a:"lock",n:v.n}))+'>Lock in and race</button>'; };
T.tap=(d,ui)=>{ if(d.tab) ui.tab=d.tab; if(d.skip) skipped[d.skip]=true; };
T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=false; T.bot=()=>false;
T.newGame=old=>old&&old.v===1&&old.ps!==undefined?old:{v:1,n:0,phase:"waiting",opts:{format:"1",year:"1970",budget:"0",cpus:"1",level:"2"},ps:[],results:null};
T.options=[{key:"year",label:"Year",choices:[["1960","1960"],["1965","1965"],["1970","1970"],["1975","1975"],["1985","1985"],["1999","1999"]]},
  {key:"budget",label:"Budget",choices:[["0","No limit"],["3000","$3,000"],["5000","$5,000"],["8000","$8,000"],["15000","$15,000"]]},
  {key:"format",label:"Format",choices:[["1","Two lanes: pairs race, winners advance"],["0","All cars together (up to 4 lanes)"]]},{key:"cpus",label:"Computer cars",choices:[["0","None"],["1","1"],["2","2"],["3","3"]]},{key:"level",label:"Computer",choices:[["1","Easy"],["2","Normal"],["3","Strong"]]}];
let tmr=null;
T.drawn=(v,id,ui,own,el)=>{ clearTimeout(tmr); if(v.phase!=="done"||v.rounds.length<2||skipped[v.n]) return; const sc=sched(v), e=elapsed(v);
  const next=sc.offs.find(o=>o>e); if(next===undefined) return;
  tmr=setTimeout(()=>{ const r=document.getElementById("race"); if(r) r.outerHTML=raceHtml(v); T.drawn(v,id,ui,own,el); },(next-e)*1000+50); };
/* private names: this device swaps the generic part names for the ones saved in theme.html, only in what it draws */
function swapNames(){ const Th=root.Theme; if(!Th||!Th.hasCustom||!Th.hasCustom("drag")) return null; const th=Th.get("drag"), pairs=[];
  CAT.bodies.forEach((x,i)=>{ if(th.bodies[i]&&th.bodies[i]!==x.name) pairs.push([esc(x.name),esc(th.bodies[i])]); }); CAT.engines.forEach((x,i)=>{ if(th.engines[i]&&th.engines[i]!==x.name) pairs.push([esc(x.name),esc(th.engines[i])]); });
  pairs.sort((a,b)=>b[0].length-a[0].length); return pairs; }
const loc=h=>{ const m=swapNames(); if(!m||typeof h!=="string") return h; for(const [a,b] of m) h=h.split(a).join(b); return h; };
for(const f of ["tableHtml","phoneHtml","status"]){ const inner=T[f]; T[f]=(...a)=>loc(inner(...a)); }
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
