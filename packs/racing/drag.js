"use strict";
/* Drag racing: build a car from period parts, then race it down a quarter mile. The shortest time wins.
   Parts have the year they first appeared; choose a year and only parts that existed by then are on offer. Numbers are modelled on real 1950s to 1990s cars and engines
   (approximate: magazine figures, gross horsepower before 1972 and net after), but the names here are generic. Real names can be set privately in theme.html.
   build = {body, engine, cam, intake, exhaust, adder, fuel, trans, stall, launch, axle, tires, shift}  (ids into the catalogue below; stall/launch/shift in rpm; axle is the ratio) */
(function(root){
const g0=32.174;
/* ---- catalogue ---- */
/* bodies: wt = shell with driver and fuel but without engine and gearbox (lb); cd, area (sq ft); load = share of weight on the driven wheels; hl = centre-of-gravity height / wheelbase;
   drive rwd or fwd; max = largest engine size that fits (1 small four, 2 six or small V8, 3 big block); y = first year; slicks: must run slicks */
const BODIES=[
 {id:"roadster",name:"Featherweight roadster",note:"British, 1960s: a 1,500 lb sports car",wt:1350,cd:.38,area:16.5,load:.50,hl:.20,drive:"rwd",max:2,y:1962,price:2800},
 {id:"beetle",name:"Rear-engine economy sedan",note:"air-cooled and slow, but the engine sits over the drive wheels",wt:1680,cd:.48,area:19.5,load:.60,hl:.24,drive:"rwd",max:1,y:1950,price:1600},
 {id:"mini",name:"Front-drive mini hatch",note:"tiny and light, driven by the front wheels",wt:1250,cd:.50,area:17,load:.62,hl:.22,drive:"fwd",max:1,y:1959,price:1900},
 {id:"pony",name:"Pony coupe",note:"American compact sporty coupe, mid-1960s",wt:2450,cd:.45,area:20.5,load:.53,hl:.23,drive:"rwd",max:3,y:1964,price:2700},
 {id:"compact",name:"Compact coupe",note:"light American two-door, 1960s and 70s",wt:2550,cd:.47,area:21,load:.52,hl:.24,drive:"rwd",max:3,y:1962,price:2200},
 {id:"muscle",name:"Mid-size muscle coupe",note:"the classic big-engine two-door",wt:2900,cd:.48,area:22,load:.52,hl:.24,drive:"rwd",max:3,y:1964,price:3000},
 {id:"fullsize",name:"Full-size sedan",note:"big and heavy, room for a big block",wt:3200,cd:.50,area:24,load:.51,hl:.25,drive:"rwd",max:3,y:1955,price:2600},
 {id:"vette",name:"Fibreglass sports coupe",note:"American two-seater, low and aerodynamic",wt:2650,cd:.38,area:19,load:.50,hl:.21,drive:"rwd",max:3,y:1963,price:4200},
 {id:"cobra",name:"Roadster with a big engine bay",note:"light British-style roadster built for American V8s",wt:1750,cd:.45,area:17.5,load:.52,hl:.22,drive:"rwd",max:3,y:1962,price:4800},
 {id:"gasser",name:"Hot-rod gasser coupe",note:"1930s coupe on a stiff-legged stance",wt:1850,cd:.55,area:20,load:.55,hl:.27,drive:"rwd",max:3,y:1950,price:1800},
 {id:"pickup",name:"Compact pickup",note:"light truck; little weight on the back when empty",wt:2350,cd:.52,area:23,load:.43,hl:.30,drive:"rwd",max:2,y:1960,price:1700},
 {id:"fox",name:"Light 1980s coupe",note:"lightweight rear-drive coupe, fuel-injection era",wt:2550,cd:.36,area:20,load:.52,hl:.22,drive:"rwd",max:2,y:1979,price:3200},
 {id:"modern",name:"Late-1990s sports coupe",note:"aluminium and composites, very slippery",wt:2500,cd:.29,area:20.5,load:.52,hl:.20,drive:"rwd",max:2,y:1997,price:7500},
 {id:"rail",name:"Front-engine dragster",note:"a slingshot rail: 1,400 lb of engine, wheels and driver; slicks only",wt:700,cd:.60,area:9,load:.76,hl:.10,drive:"rwd",max:3,y:1960,price:5500,slicks:true}
];
/* engines: hp at hpRpm, torque at tqRpm, weight, redline, size, net = rated net (else gross, which flatters by about 15%), lim = how much extra power it tolerates before it is at risk */
const ENGINES=[
 {id:"four16",name:"1.6 L twin-cam four",note:"small, high-revving",hp:105,hpRpm:5500,tq:108,tqRpm:4000,wt:215,red:6800,size:1,y:1962,price:450,lim:1.35},
 {id:"flat16",name:"1.6 L air-cooled flat-four",note:"economy engine",hp:60,hpRpm:4400,tq:85,tqRpm:2600,wt:190,red:5200,size:1,y:1950,price:250,lim:1.3},
 {id:"four12",name:"1.3 L transverse four",note:"tuned small engine for a tiny front-drive car",hp:76,hpRpm:5800,tq:79,tqRpm:3000,wt:215,red:7000,size:1,y:1960,price:420,lim:1.35},
 {id:"six225",name:"225 cu in slant six",note:"tough and torquey, not fast",hp:145,hpRpm:4000,tq:215,tqRpm:2400,wt:410,red:5000,size:2,y:1960,price:320,lim:1.4},
 {id:"v289",name:"289 V8, two-barrel",note:"mild small-block",hp:200,hpRpm:4400,tq:282,tqRpm:2400,wt:460,red:5500,size:2,y:1963,price:380,lim:1.4},
 {id:"v289h",name:"289 V8, high performance",note:"solid-lifter small-block",hp:271,hpRpm:6000,tq:312,tqRpm:3400,wt:470,red:6800,size:2,y:1963,price:750,lim:1.5},
 {id:"v302",name:"302 V8, high-winder",note:"solid-lifter small-block that loves 7,000 rpm",hp:290,hpRpm:5800,tq:290,tqRpm:4300,wt:510,red:7000,size:2,y:1969,price:900,lim:1.5},
 {id:"v327",name:"327 V8, hot",note:"1960s small-block with a big cam",hp:350,hpRpm:5800,tq:360,tqRpm:3600,wt:500,red:6500,size:2,y:1965,price:800,lim:1.5},
 {id:"v350s",name:"350 V8, solid-lifter",note:"the peak small-block, 1970",hp:370,hpRpm:6000,tq:380,tqRpm:4000,wt:520,red:6800,size:2,y:1970,price:900,lim:1.5},
 {id:"v350e",name:"350 V8, emissions era",note:"1970s strangled small-block",hp:165,hpRpm:3800,tq:255,tqRpm:2400,wt:520,red:5000,size:2,y:1973,price:300,net:true,lim:1.4},
 {id:"v50",name:"5.0 L V8, fuel-injected",note:"1980s small V8",hp:225,hpRpm:4200,tq:300,tqRpm:3200,wt:460,red:5500,size:2,y:1987,price:600,net:true,lim:1.45},
 {id:"v57",name:"5.7 L aluminium V8",note:"late-1990s all-aluminium small V8",hp:345,hpRpm:5600,tq:350,tqRpm:4400,wt:440,red:6200,size:2,y:1997,price:1500,net:true,lim:1.5},
 {id:"v428",name:"428 V8, street big-block",note:"torquey big-block",hp:335,hpRpm:5200,tq:445,tqRpm:3400,wt:650,red:5800,size:3,y:1966,price:950,lim:1.45},
 {id:"v429",name:"429 V8, ram-air",note:"late-60s big-block",hp:370,hpRpm:5400,tq:450,tqRpm:3400,wt:650,red:6000,size:3,y:1968,price:1000,lim:1.45},
 {id:"v440",name:"440 V8, triple two-barrel",note:"big-block with three carburettors",hp:390,hpRpm:4700,tq:490,tqRpm:3200,wt:700,red:5800,size:3,y:1969,price:1000,lim:1.45},
 {id:"v426",name:"426 V8, hemispherical heads",note:"the legend, dual four-barrels",hp:425,hpRpm:5000,tq:490,tqRpm:4000,wt:765,red:6200,size:3,y:1964,price:1500,lim:1.6},
 {id:"v427",name:"427 V8, competition",note:"high-compression big-block, solid lifters",hp:425,hpRpm:6000,tq:480,tqRpm:3700,wt:680,red:6800,size:3,y:1963,price:1400,lim:1.6},
 {id:"v454",name:"454 V8, high-compression",note:"1970 big-block",hp:450,hpRpm:5600,tq:500,tqRpm:3600,wt:685,red:6200,size:3,y:1970,price:1200,lim:1.5},
 {id:"blown",name:"Blown race V8, alcohol",note:"supercharged hemi for dragsters",hp:650,hpRpm:6200,tq:560,tqRpm:4800,wt:650,red:7500,size:3,y:1960,price:3200,lim:1.9}
];
/* engine upgrades: gain = extra power at high rpm, low = torque lost at low rpm, up = extra redline, y first year */
const CAMS=[{id:"stock",name:"Stock camshaft",gain:0,low:0,up:0,y:1950,price:0},{id:"mild",name:"Mild performance cam",gain:.05,low:.03,up:200,y:1955,price:90},{id:"hot",name:"Hot street cam",gain:.10,low:.08,up:400,y:1955,price:160},{id:"race",name:"Full race cam",gain:.18,low:.20,up:700,y:1958,price:300}];
const INTAKES=[{id:"stock",name:"Stock carburettor and manifold",gain:0,hi:0,y:1950,price:0},{id:"perf",name:"Performance four-barrel and manifold",gain:.05,hi:0,y:1955,price:140},{id:"dual",name:"Dual carbs or tunnel-ram",gain:.09,hi:.15,y:1957,price:420},{id:"efi",name:"Fuel injection",gain:.07,hi:.05,y:1957,price:650}];
const EXHAUSTS=[{id:"stock",name:"Stock exhaust",gain:0,y:1950,price:0},{id:"free",name:"Free-flow mufflers",gain:.02,y:1950,price:60},{id:"headers",name:"Headers and dual pipes",gain:.05,y:1955,price:180},{id:"open",name:"Open race headers",gain:.07,y:1955,price:220}];
const ADDERS=[{id:"none",name:"Naturally aspirated",y:1950,price:0,wt:0},{id:"blower",name:"Roots supercharger",y:1955,price:1100,wt:95},{id:"turbo",name:"Turbocharger",y:1962,price:1300,wt:70},{id:"nitrous",name:"Nitrous oxide (+125 hp)",y:1966,price:350,wt:35}];
const FUELS=[{id:"pump",name:"Pump gasoline",gain:0,y:1950,price:0},{id:"race",name:"Racing gasoline",gain:.03,y:1950,price:80},{id:"meth",name:"Methanol",gain:.08,y:1956,price:200},{id:"nitro",name:"Nitromethane mix",gain:.40,y:1958,price:600,only:["blown"]}];
/* gearboxes: ratios per gear, shift time (s), efficiency, auto = torque converter (uses stall speed) */
const TRANS=[
 {id:"m3",name:"Three-speed manual",r:[2.54,1.50,1.0],shift:.30,eff:.87,auto:false,wt:110,y:1950,price:100},
 {id:"m4w",name:"Four-speed manual, wide ratio",r:[2.52,1.88,1.46,1.0],shift:.25,eff:.87,auto:false,wt:130,y:1955,price:180},
 {id:"m4c",name:"Four-speed manual, close ratio",r:[2.20,1.64,1.27,1.0],shift:.22,eff:.87,auto:false,wt:130,y:1962,price:230},
 {id:"m5",name:"Five-speed manual, overdrive",r:[3.35,1.93,1.29,1.0,.68],shift:.25,eff:.87,auto:false,wt:140,y:1982,price:320},
 {id:"a2",name:"Two-speed automatic",r:[1.82,1.0],shift:.12,eff:.83,auto:true,wt:120,y:1950,price:150},
 {id:"a3",name:"Three-speed automatic",r:[2.48,1.48,1.0],shift:.12,eff:.83,auto:true,wt:150,y:1964,price:240},
 {id:"a4",name:"Four-speed automatic, overdrive",r:[2.74,1.57,1.0,.69],shift:.14,eff:.82,auto:true,wt:160,y:1982,price:340}
];
const AXLES=[2.56,2.73,3.08,3.23,3.42,3.55,3.73,3.91,4.10,4.30,4.56,4.88,5.13,5.57];
const STALLS=[1600,2200,3000,3800,4800];
/* rear tyres: mu = grip on a prepped strip, dia = diameter (in) */
const TIRES=[
 {id:"bias",name:"Bias-ply street tyres",mu:.80,dia:27,y:1950,price:120},
 {id:"wide",name:"Wide performance tyres",mu:.95,dia:27.5,y:1966,price:240},
 {id:"radial",name:"Performance radials",mu:.92,dia:26.5,y:1972,price:220},
 {id:"cheater",name:"Cheater slicks",mu:1.20,dia:28,y:1963,price:350},
 {id:"dragrad",name:"Drag radials",mu:1.30,dia:27,y:1995,price:450},
 {id:"slick28",name:"Drag slicks, 28 in",mu:1.65,dia:28,y:1960,price:480},
 {id:"slick32",name:"Drag slicks, 32 in",mu:1.75,dia:32,y:1960,price:650}
];
const SLICKS=new Set(["slick28","slick32","cheater","dragrad"]);
const CAT={bodies:BODIES,engines:ENGINES,cams:CAMS,intakes:INTAKES,exhausts:EXHAUSTS,adders:ADDERS,fuels:FUELS,trans:TRANS,axles:AXLES,stalls:STALLS,tires:TIRES};
const by=(list,id)=>list.find(x=>x.id===id);
const G={id:"drag",name:"Drag Racing",maxPlayers:4,CAT,by,YEARS:[1955,1960,1965,1970,1975,1980,1985,1990,1999]};

/* ---- the engine's power ---- */
const NETF=.88; /* what the old gross ratings were worth at the flywheel */
function powerFactor(b){ const eng=by(ENGINES,b.engine), cam=by(CAMS,b.cam), it=by(INTAKES,b.intake), ex=by(EXHAUSTS,b.exhaust), fu=by(FUELS,b.fuel);
  return {eng,cam,it,ex,fu,gain:(cam.gain+it.gain+ex.gain+fu.gain),redline:eng.red+cam.up}; }
/* torque (lb-ft) at an engine speed: a smooth curve through peak torque and peak power, then shaped by the cam, intake and fuel, then the power adder */
function torqueAt(b,rpm,pf){ pf=pf||powerFactor(b); const e=pf.eng, x=Math.max(rpm,900); const tqPeak=e.tq, hpT=e.hp*5252/e.hpRpm;
  let ratio=hpT/tqPeak; if(ratio>1) ratio=1; const dx=(e.hpRpm-e.tqRpm)/e.tqRpm, bq=dx>0?Math.max(0,(1-ratio)/(dx*dx)):.3; /* falls off above the torque peak so power peaks near hpRpm */
  let t; if(x<=e.tqRpm){ const d=(x-e.tqRpm)/e.tqRpm; t=tqPeak*(1-.62*d*d); } else { const d=(x-e.tqRpm)/e.tqRpm; t=tqPeak*(1-bq*d*d); }
  t=Math.max(t,tqPeak*.25);
  const red=pf.redline, h=Math.min(1,Math.max(0,(x-1000)/(red-1000))); /* 0 at idle, 1 at the redline */
  const hi=by(INTAKES,b.intake).hi||0;
  const mult=1-pf.cam.low*(1-h)*(1-h)+pf.gain*Math.pow(h,1.4)+hi*Math.pow(h,2)-(pf.it.id==="dual"?.05*(1-h)*(1-h):0);
  t*=mult*(e.net?1:NETF);
  const ad=b.adder||"none";
  if(ad==="blower") t*=1+.38*Math.min(1,(x-1500)/2500)*(x<red?1:.8);
  else if(ad==="turbo"){ t*=1+.30*Math.min(1,Math.max(0,(x-2800)/1800)); }
  else if(ad==="nitrous"&&x>3000) t+=125*5252/x*(e.net?1:NETF);
  return t; }
G.torqueAt=torqueAt;
G.peakPower=b=>{ const pf=powerFactor(b); let best=0,at=0; for(let r=1500;r<=pf.redline;r+=100){ const hp=torqueAt(b,r,pf)*r/5252; if(hp>best){ best=hp; at=r; } } return {hp:best,rpm:at,redline:pf.redline}; };
G.weight=b=>{ const body=by(BODIES,b.body), eng=by(ENGINES,b.engine), tr=by(TRANS,b.trans), ad=by(ADDERS,b.adder||"none"); return body.wt+eng.wt+tr.wt+ad.wt+100; /* axle and wheels */ };
G.price=b=>{ let p=0; for(const [list,key] of [[BODIES,"body"],[ENGINES,"engine"],[CAMS,"cam"],[INTAKES,"intake"],[EXHAUSTS,"exhaust"],[ADDERS,"adder"],[FUELS,"fuel"],[TRANS,"trans"],[TIRES,"tires"]]){ const x=by(list,b[key]||(key==="adder"?"none":null)); if(x) p+=x.price; }
  p+=(STALLS.indexOf(b.stall)>0&&by(TRANS,b.trans).auto?150*(STALLS.indexOf(b.stall)):0)+60+G.gearCost(b); return Math.round(p); };

/* ---- gear ratios and shift points, one per gear ---- */
const GSTEP=[.88,.92,.96,1,1.04,1.08,1.12];
G.GSTEP=GSTEP;
G.gearsOf=b=>{ const tr=by(TRANS,b.trans); return (!tr.auto&&b.gears&&b.gears.length===tr.r.length)?b.gears:tr.r; };
G.gearCost=b=>{ const tr=by(TRANS,b.trans); if(!tr||tr.auto||!b.gears||b.gears.length!==tr.r.length) return 0; let n=0; b.gears.forEach((g,i)=>{ if(g!==tr.r[i]) n++; }); return 40*n; };
G.redline=b=>powerFactor(b).redline;
G.defaultShift=b=>{ const pf=powerFactor(b), hp=G.peakPower(b); return Math.min(pf.redline-50,b.shift||Math.round(hp.rpm*1.06/100)*100); };
G.shiftsOf=b=>{ const N=by(TRANS,b.trans).r.length, d=G.defaultShift(b), top=powerFactor(b).redline-50, o=[]; for(let i=0;i<N-1;i++) o.push(Math.min(top,(b.shifts&&b.shifts[i])||d)); return o; };
G.setShift=(b,i,rpm)=>{ const N=by(TRANS,b.trans).r.length; if(!(i>=0&&i<N-1)) return false; rpm=Math.round(+rpm/50)*50; if(!(rpm>=3000&&rpm<=9500)) return false; const a=G.shiftsOf(b); a[i]=rpm; b.shifts=a; return true; };
G.setGear=(b,i,dir)=>{ const tr=by(TRANS,b.trans); if(tr.auto||!(i>=0&&i<tr.r.length-1)) return false; const g=G.gearsOf(b).slice(); let k=GSTEP.findIndex(f=>+(tr.r[i]*f).toFixed(2)===g[i]); if(k<0) k=3; k+=dir; if(k<0||k>=GSTEP.length) return false;
  const nv=+(tr.r[i]*GSTEP[k]).toFixed(2), prev=i>0?g[i-1]:Infinity, next=g[i+1]; if(!(nv<prev&&nv>next)) return false; g[i]=nv; b.gears=g; return true; };
/* where the engine lands after each shift */
G.shiftDrops=b=>{ const g=G.gearsOf(b), sh=G.shiftsOf(b); return sh.map((at,i)=>({from:i+1,to:i+2,at,drop:Math.round(at*g[i+1]/g[i])})); };

/* ---- is this build allowed? ---- */
G.problems=(b,year)=>{ const out=[], body=by(BODIES,b.body), eng=by(ENGINES,b.engine), tr=by(TRANS,b.trans), tire=by(TIRES,b.tires), fu=by(FUELS,b.fuel);
  if(!body||!eng||!tr||!tire||!by(CAMS,b.cam)||!by(INTAKES,b.intake)||!by(EXHAUSTS,b.exhaust)||!by(ADDERS,b.adder||"none")||!fu) return ["This build is missing a part."];
  if(eng.size>body.max) out.push("The "+eng.name+" is too big for the "+body.name+".");
  if(body.drive==="fwd"&&eng.size>1) out.push("A front-drive car needs a small engine.");
  if(body.slicks&&!SLICKS.has(tire.id)) out.push("A dragster must run slicks.");
  if(fu.only&&!fu.only.includes(eng.id)) out.push(fu.name+" is only for the blown race engine.");
  if(year){ for(const [x,what] of [[body,"body"],[eng,"engine"],[by(CAMS,b.cam),"cam"],[by(INTAKES,b.intake),"intake"],[by(EXHAUSTS,b.exhaust),"exhaust"],[by(ADDERS,b.adder||"none"),"power adder"],[fu,"fuel"],[tr,"gearbox"],[tire,"tyres"]]) if(x.y>year) out.push("The "+x.name+" ("+what+") did not exist in "+year+"."); }
  if(!AXLES.includes(+b.axle)) out.push("Pick a rear axle ratio.");
  return out; };

/* ---- the race ---- */
const RHO=.00231, CRR=.015, ROTA=.0025;
G.sim=(b,o)=>{ o=o||{}; const pf=powerFactor(b), body=pf&&by(BODIES,b.body), tr=by(TRANS,b.trans), tire=by(TIRES,b.tires), ax=+b.axle;
  const W=G.weight(b), m=W/g0, rt=tire.dia/24, cda=body.cd*body.area, fwd=body.drive==="fwd", red=pf.redline, hp=G.peakPower(b);
  const shiftRpm=Math.min(red-50,b.shift||Math.round(hp.rpm*1.06/100)*100), launch=Math.max(1000,Math.min(red-500,b.launch||3500)), stall=b.stall||2200;
  const conv=Math.max(1.15,2.2-.2*stall/1000), N=tr.r.length, dt=.004, trace=[], mark={}; const mu=tire.mu*(o.grip||1), power=o.power||1;
  const ratios=(!tr.auto&&b.gears&&b.gears.length===N)?b.gears:tr.r, shiftAt=b.shifts||[];
  let t=0,x=0,v=0,gear=0,shifting=0,rpm=launch,spin=0, nextSample=0, blown=false;
  const take=(key,dist)=>{ if(mark[key]===undefined&&x>=dist){ mark[key]=t; mark[key+"v"]=v*.681818; } };
  while(x<1320&&t<40){ const G1=ratios[gear]*ax, kin=v/rt*60/(2*Math.PI)*G1; let mult=1, rp;
    if(tr.auto){ rp=Math.max(kin,stall); mult=1+(conv-1)*Math.max(0,1-kin/stall); } else { rp=Math.max(kin,launch); }
    rpm=rp; let Fe=0;
    if(shifting>0){ shifting-=dt; if(shifting<=0){ gear=Math.min(gear+1,N-1); } }
    else { if(rp<=red) Fe=torqueAt(b,rp,pf)*power*mult*G1*tr.eff/rt; if(rp>=Math.min(red-50,shiftAt[gear]||shiftRpm)&&gear<N-1){ shifting=tr.shift; } }
    const D=.5*RHO*cda*v*v+CRR*W, rot=1.04+ROTA*G1*G1; let aEng=(Fe-D)/(m*rot);
    const load=body.load, aTrac=fwd?(mu*W*load-D)/(m*(1+mu*body.hl)):(mu*W*load-D)/(m*(1-mu*body.hl));
    let a=aEng; spin=0; if(Fe>0&&aEng>aTrac&&aTrac>0){ const over=Math.min(1,aEng/aTrac-1); a=aTrac*(1-.14*over); spin=over; } else if(Fe===0) a=-D/m;
    if(a<0&&v<=0) a=0; v=Math.max(0,v+a*dt); x+=v*dt; t+=dt;
    take("t60",60); take("t330",330); take("t660",660); take("t1000",1000);
    if(t>=nextSample){ trace.push({t:+t.toFixed(3),x:+x.toFixed(1),v:+(v*.681818).toFixed(1),rpm:Math.round(rpm),gear:gear+1,spin:+spin.toFixed(2)}); nextSample+=.05; } }
  const done=x>=1320; if(done){ mark.et=t; mark.mph=v*.681818; } else { mark.et=99.99; mark.mph=v*.681818; }
  trace.push({t:+t.toFixed(3),x:+Math.min(x,1320).toFixed(1),v:+(v*.681818).toFixed(1),rpm:Math.round(rpm),gear:gear+1,spin:0});
  return {et:+mark.et.toFixed(3),mph:+mark.mph.toFixed(1),t60:+(mark.t60||0).toFixed(3),t330:+(mark.t330||0).toFixed(3),t660:+(mark.t660||0).toFixed(3),mph660:+(mark.t660v||0).toFixed(1),t1000:+(mark.t1000||0).toFixed(3),trace,weight:W,hp:Math.round(hp.hp),hpRpm:hp.rpm,blown,finished:done}; };
/* the best shift point for this build, found by trying a few */
G.bestShift=b=>{ const pf=powerFactor(b), top=pf.redline-50; let best=null; for(let r=Math.max(3500,top-3000);r<=top;r+=250){ const q=Object.assign({},b,{shift:r}), et=G.sim(q).et; if(!best||et<best.et) best={et,shift:r}; } return best.shift; };
G.bestLaunch=b=>{ const tr=by(TRANS,b.trans); if(tr.auto){ let best=null; for(const s of STALLS){ const q=Object.assign({},b,{stall:s}), et=G.sim(q).et; if(!best||et<best.et) best={et,s}; } return {stall:best.s}; }
  const pf=powerFactor(b); let best=null; for(let r=1500;r<=pf.redline-500;r+=250){ const q=Object.assign({},b,{launch:r}), et=G.sim(q).et; if(!best||et<best.et) best={et,r}; } return {launch:best.r}; };
G.startBuild=()=>({body:"pony",engine:"v289",cam:"stock",intake:"stock",exhaust:"stock",adder:"none",fuel:"pump",trans:"m4w",stall:2200,launch:3500,axle:3.55,tires:"bias",shift:6000});

/* ---- the computer's builder: start from something sensible and improve it one part at a time inside the budget ---- */
G.cpuBuild=(opts,rnd,effort)=>{ opts=opts||{}; const year=opts.year||0, budget=opts.budget||1e9, pick=l=>l[rnd(l.length)];
  const ok=(b)=>G.problems(b,year).length===0&&G.price(b)<=budget;
  const avail=l=>l.filter(x=>!year||x.y<=year);
  let best=null, tries=0; while(!best&&tries++<400){ const body=pick(avail(BODIES)), eng=pick(avail(ENGINES).filter(e=>e.size<=body.max&&(body.drive!=="fwd"||e.size===1))), tr=pick(avail(TRANS)),
      tire=pick(avail(TIRES).filter(t=>!body.slicks||SLICKS.has(t.id)));
    if(!eng||!tr||!tire) continue; const cand={body:body.id,engine:eng.id,cam:"stock",intake:"stock",exhaust:"stock",adder:"none",fuel:"pump",trans:tr.id,stall:2200,launch:3500,axle:pick(AXLES.slice(3,10)),tires:tire.id,shift:0}; if(ok(cand)) best=cand; }
  if(!best){ best=G.starterBuild(year); if(G.price(best)>budget) return best; } best.shift=G.bestShift(best); let bt=G.sim(best).et; const keys=[["cam",CAMS],["intake",INTAKES],["exhaust",EXHAUSTS],["adder",ADDERS],["fuel",FUELS],["trans",TRANS],["tires",TIRES],["engine",ENGINES],["body",BODIES]];
  for(let i=0;i<(effort||40);i++){ const c=Object.assign({},best); const r=rnd(10);
    if(r<2) c.axle=pick(AXLES); else if(r<3&&by(TRANS,c.trans).auto) c.stall=pick(STALLS); else if(r<4&&!by(TRANS,c.trans).auto) c.launch=1500+250*rnd(16); else { const [k,l]=pick(keys); const x=pick(avail(l)); c[k]=x.id; }
    if(!ok(c)) continue; c.shift=0; c.shift=G.bestShift(c); const et=G.sim(c).et; if(et<bt){ best=c; bt=et; } }
  const bl=G.bestLaunch(best); Object.assign(best,bl); if(G.sim(best).et>bt) return best; return best; };

/* ---- season mode: a career with cash, owned parts, upgrades, resale and a ladder of opponents ---- */
const OWN=[["bodies","body",BODIES],["engines","engine",ENGINES],["cams","cam",CAMS],["intakes","intake",INTAKES],["exhausts","exhaust",EXHAUSTS],["adders","adder",ADDERS],["fuels","fuel",FUELS],["trans","trans",TRANS],["tires","tires",TIRES]];
const SEASON={weeks:10,fee:100,resale:.6,jobs:100,start:2500};
G.SEASON=SEASON;
/* the starter car: the quickest legal car that is cheap, so every career begins modestly */
G.starterBuild=(year)=>{ let best=null; for(const body of BODIES) for(const eng of ENGINES) for(const tr of TRANS) for(const ti of TIRES){
  const b={body:body.id,engine:eng.id,cam:"stock",intake:"stock",exhaust:"stock",adder:"none",fuel:"pump",trans:tr.id,stall:2200,launch:3500,axle:3.55,tires:ti.id,shift:5500};
  if(G.price(b)>2800||G.problems(b,year).length) continue; const et=G.sim(b).et; if(!best||et<best.et) best={et,b}; }
  const b=best.b; b.shift=G.bestShift(b); Object.assign(b,G.bestLaunch(b)); return b; };
G.careerNew=(year,cash)=>{ const build=G.starterBuild(year||0), owned={}; build.shift=0; build.launch=3500; build.stall=2200; for(const [cat,key,list] of OWN){ owned[cat]=list.filter(x=>x.price===0&&(!year||x.y<=year)).map(x=>x.id); if(!owned[cat].includes(build[key])) owned[cat].push(build[key]); }
  return {v:1,year:year||0,cash:cash==null?SEASON.start:cash,week:1,wins:0,losses:0,earned:0,owned,build,log:[]}; };
const catOf=cat=>OWN.find(o=>o[0]===cat);
G.partPrice=(cat,id)=>{ const o=catOf(cat); const x=o&&by(o[2],id); return x?x.price:null; };
G.buy=(c,cat,id)=>{ const o=catOf(cat), x=o&&by(o[2],id); if(!x||c.owned[cat].includes(id)||(c.year&&x.y>c.year)||x.price>c.cash) return false; c.cash-=x.price; c.owned[cat].push(id); return true; };
/* selling gets back a share of the price; a part on the car, or one that came free, cannot be sold */
G.sellValue=(cat,id)=>Math.round(G.partPrice(cat,id)*SEASON.resale);
G.sell=(c,cat,id)=>{ const o=catOf(cat); if(!o||!c.owned[cat].includes(id)||c.build[o[1]]===id||!G.partPrice(cat,id)) return false; c.cash+=G.sellValue(cat,id); c.owned[cat]=c.owned[cat].filter(x=>x!==id); return true; };
G.equip=(c,cat,id)=>{ const o=catOf(cat); if(!o||!c.owned[cat].includes(id)) return false; c.build[o[1]]=id; if(o[1]==='trans'){ delete c.build.gears; delete c.build.shifts; } return true; };
G.carValue=c=>Math.round(G.price(c.build)*SEASON.resale);
G.canEnter=c=>c.cash>=SEASON.fee&&G.problems(c.build,c.year).length===0;
G.oddJobs=c=>{ if(c.cash>=SEASON.fee) return false; c.cash+=SEASON.jobs; return true; };
/* the opponent is built to a price near the player's car, so races stay close; harder levels spend more and search harder */
G.opponent=(c,level,rnd)=>{ const f={1:.9,2:1.08,3:1.25}[level]||1, eff={1:8,2:30,3:70}[level]||30, week=1+(c.week-1)*.04;
  const budget=Math.max(2800,Math.round(G.price(c.build)*f*week)); return {budget,build:G.cpuBuild({year:c.year,budget},rnd,eff)}; };
G.prize=c=>400+60*c.week;
/* one race: pays the prize for a win; a loss costs only the entry fee and the car stays as it is */
G.settle=(c,won)=>{ c.cash-=SEASON.fee; if(won){ const p=G.prize(c); c.cash+=p; c.earned+=p; c.wins++; c.week++; } else c.losses++; return won?G.prize(c)-(0):0; };
G.seasonOver=c=>c.week>SEASON.weeks;
G.score=c=>c.cash+G.carValue(c);
(root.Games=root.Games||{}).drag=G;
})(typeof window!=="undefined"?window:globalThis);
