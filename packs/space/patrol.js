"use strict";
/* Star Patrol: clear the galaxy of raiders before time runs out. 8x8 quadrants of 10x10 sectors.
   In the spirit of the mainframe space games of the 1970s; names and code are our own. */
(function(root){
const LEVELS={1:{name:"Cadet",raiders:10,leaders:1,time:36,bite:.7},2:{name:"Captain",raiders:16,leaders:2,time:32,bite:1},3:{name:"Admiral",raiders:24,leaders:4,time:30,bite:1.3}};
const MAX={energy:5000,shields:2500,torps:10};
const SYS={srs:"Short sensors",lrs:"Long scanner",beam:"Beams",tube:"Torpedo tubes",warp:"Warp drive",shd:"Shield control"};
const KIND={K:{name:"Korsair",hp:400,hit:260},C:{name:"Commander",hp:900,hit:420},R:{name:"Revenant",hp:550,hit:320}};
const xy=i=>[i%10,Math.floor(i/10)], qxy=i=>[i%8,Math.floor(i/8)];
const sname=i=>(Math.floor(i/10)+1)+"-"+(i%10+1), qname=i=>(Math.floor(i/8)+1)+"-"+(i%8+1);
const far=(a,b)=>Math.hypot(xy(a)[0]-xy(b)[0],xy(a)[1]-xy(b)[1]);
const qfar=(a,b)=>Math.hypot(qxy(a)[0]-qxy(b)[0],qxy(a)[1]-qxy(b)[1]);
const near=(a,b)=>Math.abs(xy(a)[0]-xy(b)[0])<=1&&Math.abs(xy(a)[1]-xy(b)[1])<=1;
const newGame=()=>({v:1,n:0,phase:"waiting",opts:{level:1},fx:null});
function say(g,text){ g.log.push(text); if(g.log.length>8) g.log.shift(); }
function ring(g,k){ if(!g.fx||g.fx.s!==g.n) g.fx={s:g.n,k:[]}; g.fx.k.push(k); }
const left=g=>g.quads.reduce((a,q)=>a+q.K+q.C,0);
function start(g,rnd){
  const L=LEVELS[g.opts.level]||LEVELS[1];
  const quads=Array.from({length:64},()=>({K:0,C:0,R:0,B:0,stars:1+rnd(8),P:rnd(5)===0?1:0,crystals:true,hole:rnd(12)===0?1:0}));
  const drop=(key,count,max)=>{ while(count>0){ const q=quads[rnd(64)]; if(q[key]<max){ const k=Math.min(count,max-q[key],1+(key==="K"?rnd(3):0)); q[key]+=k; count-=k; } } };
  drop("K",L.raiders,4); drop("C",L.leaders,1); drop("R",1+rnd(3),1); drop("B",3,1);
  Object.assign(g,{phase:"playing",level:g.opts.level,n:g.n+1,quads,chart:Array(64).fill(null),at:rnd(64),sec:0,date:0,limit:L.time,energy:MAX.energy,shields:1500,torps:MAX.torps,
    hurt:{},log:[],objs:{},total:L.raiders+L.leaders,kills:0,siege:null,why:"",fx:null});
  enter(g,rnd);
  say(g,"Orders: destroy all "+g.total+" raiders within "+g.limit+" days.");
  return true;
}
/* lay out the quadrant we have just arrived in */
function enter(g,rnd){
  const q=g.quads[g.at], free=()=>{ let i; do{ i=rnd(100); }while(g.objs[i]); return i; };
  g.objs={}; g.sec=rnd(100); g.objs[g.sec]={t:"E"};
  for(const t of ["K","C","R"]) for(let k=0;k<q[t];k++) g.objs[free()]={t,hp:KIND[t].hp*(.8+rnd(41)/100)|0};
  if(q.B) g.objs[free()]={t:"B"};
  if(q.P) g.objs[free()]={t:"P"};
  for(let k=0;k<q.stars;k++) g.objs[free()]={t:"*"};
  if(q.hole) g.objs[free()]={t:"@"};
  look(g,g.at);
}
function look(g,i){ const q=g.quads[i]; g.chart[i]=[q.K+q.C,q.B,q.stars]; }
const foes=g=>Object.keys(g.objs).map(Number).filter(i=>KIND[g.objs[i].t]);
const beside=(g,t)=>Object.keys(g.objs).map(Number).find(i=>g.objs[i].t===t&&near(i,g.sec));
const broken=(g,s)=>(g.hurt[s]||0)>0;
function damage(g,rnd){ const keys=Object.keys(SYS), s=keys[rnd(keys.length)]; g.hurt[s]=(g.hurt[s]||0)+1+rnd(3); say(g,"Damage: "+SYS[s].toLowerCase()+" hit."); }
function end(g,won,why){ g.phase="done"; g.won=won; g.why=why; say(g,why); ring(g,won?"win":"hole"); }
/* every raider in the quadrant gets its shot */
function attack(g,rnd){
  const L=LEVELS[g.level];
  for(const i of foes(g)){ if(g.phase!=="playing") return;
    const o=g.objs[i], k=KIND[o.t];
    if(o.t==="C"&&rnd(3)===0) creep(g,i,rnd);
    if(rnd(5)===0) continue;
    const from=Number(Object.keys(g.objs).find(j=>g.objs[j]===o)), power=Math.round(k.hit*L.bite*(.6+rnd(81)/100)/(1+far(from,g.sec)/7));
    const soak=broken(g,"shd")?Math.min(power,g.shields>>1):Math.min(power,g.shields);
    g.shields-=soak; g.energy-=power-soak;
    say(g,k.name+" at "+sname(from)+" hits for "+power+(soak<power?", through the shields!":"."));
    ring(g,"boom");
    if(power-soak>60||(power>200&&rnd(5)===0)) damage(g,rnd);
    if(g.energy<=0) end(g,false,"Your ship was destroyed.");
  }
}
function creep(g,i,rnd){ const [x,y]=xy(i), [ex,ey]=xy(g.sec), to=(y+Math.sign(ey-y))*10+x+Math.sign(ex-x); if(!g.objs[to]){ g.objs[to]=g.objs[i]; delete g.objs[i]; } }
function pass(g,days,rnd){
  g.date=Math.round((g.date+days)*10)/10;
  for(const s in g.hurt){ g.hurt[s]=Math.round((g.hurt[s]-days*2)*10)/10; if(g.hurt[s]<=0){ delete g.hurt[s]; say(g,SYS[s]+" repaired."); } }
  if(g.siege&&g.date>=g.siege.by){ const q=g.quads[g.siege.at]; if(q.C+q.K>0&&q.B){ q.B=0; if(g.siege.at===g.at) for(const i in g.objs) if(g.objs[i].t==="B") delete g.objs[i]; say(g,"The starbase in quadrant "+qname(g.siege.at)+" has been destroyed."); if(g.chart[g.siege.at]) look(g,g.siege.at); } g.siege=null; }
  /* now and then a commander moves on a starbase */
  if(!g.siege&&days>=.2&&rnd(14)===0){ const bases=g.quads.map((q,i)=>q.B&&i!==g.at?i:-1).filter(i=>i>=0), boss=g.quads.findIndex((q,i)=>q.C&&i!==g.at);
    if(bases.length&&boss>=0){ const to=bases[rnd(bases.length)]; if(!g.quads[to].C){ g.quads[boss].C--; g.quads[to].C++; if(g.chart[boss]) look(g,boss); look(g,to); g.siege={at:to,by:g.date+4}; say(g,"Distress call: starbase in quadrant "+qname(to)+" is under attack! 4 days."); ring(g,"alert"); } } }
  if(g.phase==="playing"&&g.date>=g.limit) end(g,false,"Time has run out. The raiders hold the galaxy.");
}
function kill(g,i){
  const o=g.objs[i], q=g.quads[g.at]; delete g.objs[i]; q[o.t]--; if(o.t!=="R") g.kills++;
  say(g,KIND[o.t].name+" at "+sname(i)+" destroyed!"); look(g,g.at);
  if(g.siege&&g.siege.at===g.at&&q.C+q.K===0){ g.siege=null; say(g,"The starbase is saved."); }
  if(!left(g)) end(g,true,"The last raider is gone. You saved the galaxy!");
}
/* the squares on a straight line from one sector toward another, optionally carrying on to the edge */
function line(from,to,onward){
  const [x,y]=xy(from), [tx,ty]=xy(to), dx=tx-x, dy=ty-y, steps=Math.max(Math.abs(dx),Math.abs(dy)), out=[];
  for(let s=1;steps&&(onward||s<=steps);s++){ const px=Math.round(x+dx*s/steps), py=Math.round(y+dy*s/steps); if(px<0||px>9||py<0||py>9) break; out.push(py*10+px); }
  return out;
}
const warpCost=(g,to)=>Math.round(qfar(g.at,to)*130*(g.shields>0?1.5:1));
function act(g,c,rnd){
  if(g.phase!=="playing") return false;
  g.n++;
  const no=text=>{ say(g,text); return true; };
  if(c.a==="move"){
    const to=c.to; if(!(to>=0&&to<100)||to===g.sec) return false;
    let at=g.sec, blocked=false;
    for(const s of line(g.sec,to)){ if(g.objs[s]&&!(s===to&&g.objs[s].t==="@")){ blocked=true; break; } at=s; if(g.objs[s]) break; }
    if(at===g.sec) return no("Something is in the way.");
    const cost=Math.round(far(g.sec,at)*15);
    if(g.energy<=cost) return no("Not enough energy to move.");
    g.energy-=cost; ring(g,"move");
    if(g.objs[at]&&g.objs[at].t==="@"){ end(g,false,"Your ship fell into a black hole."); return true; }
    delete g.objs[g.sec]; g.sec=at; g.objs[at]={t:"E"};
    say(g,(blocked?"Stopped short at ":"Moved to ")+sname(at)+".");
    pass(g,.1,rnd); if(g.phase==="playing") attack(g,rnd); return true;
  }
  if(c.a==="warp"){
    const to=c.to; if(!(to>=0&&to<64)||to===g.at) return false;
    if(broken(g,"warp")&&qfar(g.at,to)>1.5) return no("Warp drive is damaged: one quadrant at a time.");
    const cost=warpCost(g,to); if(g.energy<=cost) return no("Not enough energy to warp that far.");
    g.energy-=cost; ring(g,"worm"); const days=Math.max(.3,Math.round(qfar(g.at,to)*3.5)/10);
    g.at=to; say(g,"Warped to quadrant "+qname(to)+"."); pass(g,days,rnd);
    if(g.phase==="playing"){ enter(g,rnd); if(foes(g).length){ say(g,"Red alert! Raiders here."); ring(g,"alert"); } }
    return true;
  }
  if(c.a==="torp"){
    const to=c.to; if(!(to>=0&&to<100)||to===g.sec) return false;
    if(broken(g,"tube")) return no("Torpedo tubes are damaged.");
    if(!g.torps) return no("No torpedoes left.");
    g.torps--; ring(g,"fire");
    let aim=to; if(rnd(100)<12){ const [x,y]=xy(to), nx=Math.max(0,Math.min(9,x+(rnd(2)?1:-1))); aim=y*10+nx; if(aim===g.sec) aim=to; if(aim!==to) say(g,"The torpedo drifts."); }
    const hit=line(g.sec,aim,true).find(s=>g.objs[s]);
    if(hit===undefined) say(g,"Torpedo missed.");
    else { const o=g.objs[hit];
      if(KIND[o.t]){ ring(g,"boom"); o.hp-=550+rnd(250); if(o.hp<=0) kill(g,hit); else say(g,"Torpedo hits the "+KIND[o.t].name+", but it survives."); }
      else if(o.t==="*") say(g,"Torpedo absorbed by a star at "+sname(hit)+".");
      else if(o.t==="@") say(g,"Torpedo swallowed by a black hole.");
      else if(o.t==="B"){ ring(g,"boom"); delete g.objs[hit]; g.quads[g.at].B=0; look(g,g.at); g.date+=3; say(g,"You destroyed a starbase! Headquarters takes 3 days from you."); }
      else { ring(g,"boom"); delete g.objs[hit]; g.quads[g.at].P=0; say(g,"You destroyed a planet."); } }
    if(g.phase==="playing") pass(g,.1,rnd); if(g.phase==="playing") attack(g,rnd); return true;
  }
  if(c.a==="beam"){
    const e=c.e; if(![200,500,1000,2000].includes(e)) return false;
    if(broken(g,"beam")) return no("Beam banks are damaged.");
    const list=foes(g); if(!list.length) return no("Nothing here to fire at.");
    if(g.energy<=e) return no("Not enough energy for that.");
    g.energy-=e; ring(g,"screen");
    for(const i of list){ if(g.phase!=="playing") break; const o=g.objs[i], power=Math.round(e/list.length*(.8+rnd(41)/100)/(1+far(g.sec,i)/9)); o.hp-=power;
      if(o.hp<=0) kill(g,i); else say(g,"Beams hit the "+KIND[o.t].name+" at "+sname(i)+" for "+power+"."); }
    if(g.phase==="playing") pass(g,.1,rnd); if(g.phase==="playing") attack(g,rnd); return true;
  }
  if(c.a==="shields"){
    if(![500,-500].includes(c.d)) return false;
    const d=c.d>0?Math.min(c.d,MAX.shields-g.shields,g.energy-1):-Math.min(-c.d,g.shields,MAX.energy-g.energy);
    if(c.d>0&&broken(g,"shd")) return no("Shield control is damaged.");
    if(!d) return no(c.d>0?"Shields can't take more.":"Nothing to move back.");
    g.shields+=d; g.energy-=d; return no("Shields now "+g.shields+".");
  }
  if(c.a==="scan"){
    if(broken(g,"lrs")) return no("Long range scanner is damaged.");
    const [x,y]=qxy(g.at); for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){ const a=x+dx,b=y+dy; if(a>=0&&a<8&&b>=0&&b<8) look(g,b*8+a); }
    ring(g,"scan"); return no("Long range scan added to your chart.");
  }
  if(c.a==="dock"){
    if(beside(g,"B")===undefined) return no("Move next to a starbase to dock.");
    g.energy=MAX.energy; g.torps=MAX.torps; g.shields=Math.max(g.shields,1500); g.hurt={}; g.chart.forEach((v,i)=>{ if(g.quads[i].B) look(g,i); });
    ring(g,"power"); say(g,"Docked: energy, torpedoes and repairs complete."); pass(g,.5,rnd); return true;
  }
  if(c.a==="mine"){
    const p=beside(g,"P"), q=g.quads[g.at];
    if(p===undefined) return no("Move next to a planet to mine it.");
    if(!q.crystals) return no("This planet is mined out.");
    q.crystals=false; const got=1200+rnd(1300); g.energy=Math.min(MAX.energy,g.energy+got); ring(g,"power"); say(g,"Landing party brings back crystals: +"+got+" energy.");
    pass(g,.4,rnd); if(g.phase==="playing") attack(g,rnd); return true;
  }
  if(c.a==="rest"){ say(g,"Resting a day."); pass(g,1,rnd); if(g.phase==="playing") attack(g,rnd); return true; }
  g.n--; return false;
}
(root.Games=root.Games||{}).patrol={id:"patrol",name:"Star Patrol",maxPlayers:4,LEVELS,MAX,SYS,KIND,newGame,start,act,line,left,foes,beside,warpCost,sname,qname};
})(typeof window!=="undefined"?window:globalThis);
