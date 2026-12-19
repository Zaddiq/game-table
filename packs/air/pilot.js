"use strict";
/* The computer pilots for the hex rules. Easy flies roughly forward and takes what it is given, Normal assumes the enemy cruises straight on,
   Strong averages over everything the enemy might do (and hedges when it is tailed). `known` is the enemy's declared direction when this pilot is the tailer. */
(function(root){
const H=root.AirHex||(typeof require!=="undefined"?require("./hex.js"):null), P={};
P.value=(planes,seat,m,e)=>{ const pair=seat===0?[m,e]:[e,m], r=H.turn(planes,pair[0],pair[1]), me=r.planes[seat], you=r.planes[1-seat], out=r.hits[seat], inn=r.hits[1-seat];
  let v=(out?out.damage:0)*9-(inn?inn.damage:0)*7; if(you.hp<=0) v+=25; if(me.hp<=0) v-=25;
  const zy=H.zone(me,you), zi=H.zone(you,me), tl=H.tailer(me,you);
  if(zy.visible) v+=2.5; if(zi.visible&&!zy.visible) v-=2.5; if(zy.kind==="rear") v-=3; if(tl===0) v+=4; if(tl===1) v-=5;
  v-=.5*Math.max(0,H.dist(me,you)-2); return v; };
P.choose=(planes,seat,level,rnd,known)=>{ const all=H.MANEUVERS, ref=H.byId("c_s"), foes=known?all.filter(m=>m.dir===known):all, tailed=H.tailer(planes[0],planes[1])===1-seat, vals=[];
  for(const m of all){ let v;
    if(level===1) v=P.value(planes,seat,m,ref)*.5+rnd(1000)/100;
    else if(level===2) v=P.value(planes,seat,m,ref)+rnd(300)/100;
    else { const vs=foes.map(e=>P.value(planes,seat,m,e)), avg=vs.reduce((a,c)=>a+c,0)/vs.length; v=tailed&&!known?Math.min(...vs)*.5+avg*.5:avg; }
    vals.push(v); }
  if(level===2&&rnd(100)<30) return all[rnd(all.length)];   /* Normal slips up now and then */
  if(level<3){ let bi=0; vals.forEach((v,i)=>{ if(v>vals[bi]) bi=i; }); return all[bi]; }
  const mx=Math.max(...vals), w=vals.map(v=>Math.exp((v-mx)/.8)), tot=w.reduce((a,c)=>a+c,0); let r=rnd(100000)/100000*tot;
  for(let i=0;i<all.length;i++){ r-=w[i]; if(r<=0) return all[i]; } return all[all.length-1]; };
/* play a whole game between two computer levels (for tests) */
P.play=(l0,l1,rnd,limit)=>{ let pl=H.start(), t=0; while(t++<(limit||H.TURN_LIMIT)){ const tl=H.tailer(pl[0],pl[1]); let m0,m1;
    if(tl===null){ m0=P.choose(pl,0,l0,rnd); m1=P.choose(pl,1,l1,rnd); }
    else { const td=1-tl, mt=P.choose(pl,td,td?l1:l0,rnd), mr=P.choose(pl,tl,tl?l1:l0,rnd,mt.dir); m0=td===0?mt:mr; m1=td===1?mt:mr; }
    pl=H.turn(pl,m0,m1).planes; if(pl[0].hp<=0||pl[1].hp<=0) break; }
  return {hp:pl.map(p=>p.hp),turns:t,ended:pl[0].hp<=0||pl[1].hp<=0}; };
if(typeof module!=="undefined"&&module.exports) module.exports=P; root.AirPilot=P;
})(typeof window!=="undefined"?window:globalThis);
