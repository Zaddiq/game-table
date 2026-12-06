"use strict";
/* Regular dominoes: Draw (take from the boneyard when you cannot play) or Block (pass), 2 to 4 players, double-six set. The highest double goes first.
   Scoring: the winner of a round gets the pips left in the others' hands, first to the target wins. Option "All Fives": after each play, if the two open
   ends add up to a multiple of five you score that many points, and round pips are rounded to the nearest five. */
(function(root){
const F=root.Games.forty2, {HI,LO,mix,isCpu}=F;
const pips=d=>HI[d]+LO[d];
const newGame=()=>({v:1,n:0,phase:"waiting",opts:{cpus:1,block:0,fives:0,target:100},p:[],yard:[],chain:[],turn:0,passes:0,round:0,log:[],note:"",gain:null});
const cpu=i=>({id:"cpu"+i,name:"Computer "+i});
const say=(g,s)=>{ g.log=g.log.concat(s).slice(-6); };
function start(g,people,rnd){
  if(g.phase!=="waiting"&&g.phase!=="done") return false; const humans=people.slice(0,4); if(!humans.length) return false;
  const total=Math.min(4,Math.max(2,humans.length+(g.opts.cpus|0))), cpus=Array.from({length:total-humans.length},(_,i)=>cpu(i+1));
  if(cpus.length===1) cpus[0].name="Computer";
  g.p=humans.map(p=>({id:p.id,name:p.name,hand:[],score:0})).concat(cpus.map(c=>({id:c.id,name:c.name,hand:[],score:0}))); g.round=0; return deal(g,rnd);
}
function deal(g,rnd){
  const all=mix(Array.from({length:28},(_,i)=>i),rnd), per=g.p.length===2?7:5;
  g.p.forEach((p,i)=>{ p.hand=all.slice(i*per,(i+1)*per).sort((a,b)=>b-a); }); g.yard=all.slice(per*g.p.length); g.chain=[]; g.passes=0; g.round++; g.phase="playing"; g.log=[]; g.gain=null; g.note="";
  let bi=0, bd=-1; g.p.forEach((p,i)=>p.hand.forEach(d=>{ const k=(HI[d]===LO[d]?100:0)+HI[d]*10+LO[d]; if(k>bd){ bd=k; bi=i; } }));
  g.chain=[{d:bd>=0?g.p[bi].hand.find(d=>(HI[d]===LO[d]?100:0)+HI[d]*10+LO[d]===bd):0}]; const d=g.chain[0].d;
  g.chain=[{d,a:HI[d],b:LO[d]}]; g.p[bi].hand.splice(g.p[bi].hand.indexOf(d),1);
  say(g,g.p[bi].name+" leads "+F.tile(d)+"."); const pts=fives(g); if(pts) award(g,bi,pts); g.turn=(bi+1)%g.p.length; g.n++; return true;
}
const ends=g=>[g.chain[0].a,g.chain[g.chain.length-1].b];
function fives(g){ if(!g.opts.fives) return 0; const c=g.chain; let s;
  if(c.length===1) s=pips(c[0].d); else s=(c[0].a===c[0].b?2:1)*c[0].a+(c[c.length-1].a===c[c.length-1].b?2:1)*c[c.length-1].b;
  return s>0&&s%5===0?s:0; }
function award(g,pi,pts){ g.p[pi].score+=pts; say(g,g.p[pi].name+" scores "+pts+"."); }
/* every tile in the hand that fits, and which ends it can go on */
function moves(g,pi){
  if(g.phase!=="playing"||g.turn!==pi) return []; const [l,r]=ends(g);
  return g.p[pi].hand.map(d=>({d,sides:[].concat(HI[d]===l||LO[d]===l?"L":[],HI[d]===r||LO[d]===r?"R":[])})).filter(m=>m.sides.length);
}
function place(g,pi,d,side){
  const m=moves(g,pi).find(x=>x.d===d); if(!m||!m.sides.includes(side)) return false; const [l,r]=ends(g), p=g.p[pi];
  if(side==="R"){ const a=HI[d]===r?HI[d]:LO[d]; g.chain.push({d,a,b:a===HI[d]?LO[d]:HI[d]}); }
  else { const b=HI[d]===l?HI[d]:LO[d]; g.chain.unshift({d,a:b===HI[d]?LO[d]:HI[d],b}); }
  p.hand.splice(p.hand.indexOf(d),1); g.passes=0; say(g,p.name+" plays "+F.tile(d)+".");
  const pts=fives(g); if(pts) award(g,pi,pts);
  if(!p.hand.length) return endRound(g,pi);
  g.turn=(pi+1)%g.p.length; g.n++; return true;
}
const canDraw=(g,pi)=>g.phase==="playing"&&g.turn===pi&&!g.opts.block&&g.yard.length>0&&!moves(g,pi).length;
function draw(g,pi){ if(!canDraw(g,pi)) return false; g.p[pi].hand.push(g.yard.pop()); g.p[pi].hand.sort((a,b)=>b-a); say(g,g.p[pi].name+" draws."); g.n++; return true; }
function pass(g,pi){
  if(g.phase!=="playing"||g.turn!==pi||moves(g,pi).length||canDraw(g,pi)) return false;
  g.passes++; say(g,g.p[pi].name+" passes."); if(g.passes>=g.p.length) return endRound(g,null);
  g.turn=(pi+1)%g.p.length; g.n++; return true;
}
function endRound(g,out){
  const tot=g.p.map(p=>p.hand.reduce((s,d)=>s+pips(d),0)); let w=out;
  if(w===null){ const low=Math.min(...tot); const who=tot.map((x,i)=>x===low?i:-1).filter(i=>i>=0); w=who.length===1?who[0]:null; }
  const gain=g.p.map(()=>0);
  if(w!==null){ let s=tot.reduce((a,b)=>a+b,0)-tot[w]; if(g.opts.fives) s=Math.round(s/5)*5; gain[w]=s; g.p[w].score+=s; }
  g.gain=gain; g.turn=null; g.n++;
  g.note=w===null?"Blocked and tied: no one scores.":g.p[w].name+(out===null?" wins the blocked round":" goes out")+" and scores "+gain[w]+".";
  const top=Math.max(...g.p.map(p=>p.score)); g.phase=top>=g.opts.target&&g.p.filter(p=>p.score===top).length===1?"done":"over"; return true;
}
const next=(g,rnd)=>g.phase==="over"&&deal(g,rnd);
/* ---- computer: dump the heaviest tile, and take any points on offer ---- */
function think(g){
  const pi=g.turn; if(g.phase!=="playing"||pi===null||!isCpu(g.p[pi].id)) return false;
  const mv=moves(g,pi); if(!mv.length) return draw(g,pi)||pass(g,pi);
  let best=null;
  for(const m of mv) for(const side of m.sides){ let pts=0;
    if(g.opts.fives){ const save=JSON.stringify(g.chain); const c=g.chain; const t=JSON.parse(save);
      const [l,r]=ends(g); if(side==="R"){ const a=HI[m.d]===r?HI[m.d]:LO[m.d]; t.push({d:m.d,a,b:a===HI[m.d]?LO[m.d]:HI[m.d]}); } else { const b=HI[m.d]===l?HI[m.d]:LO[m.d]; t.unshift({d:m.d,a:b===HI[m.d]?LO[m.d]:HI[m.d],b}); }
      const s=(t[0].a===t[0].b?2:1)*t[0].a+(t[t.length-1].a===t[t.length-1].b?2:1)*t[t.length-1].b; if(s%5===0) pts=s; }
    const score=pts*10+pips(m.d)+(HI[m.d]===LO[m.d]?1:0); if(!best||score>best.score) best={d:m.d,side,score}; }
  return place(g,pi,best.d,best.side);
}
const takeOver=(g,pi)=>{ const p=g.p[pi]; if(!p||isCpu(p.id)) return false; p.id="cpu-"+pi; p.name+=" (computer)"; g.n++; return true; };
(root.Games=root.Games||{}).domino={id:"domino",name:"Dominoes: draw or block",maxPlayers:4,pips,newGame,start,next,moves,place,draw,pass,canDraw,think,takeOver,ends,fives,isCpu};
})(typeof window!=="undefined"?window:globalThis);
