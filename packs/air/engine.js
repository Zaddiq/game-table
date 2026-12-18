"use strict";
/* Aces Over Europe engine: two biplanes on a flat sky, no screens and no dice.
   A plane is {x,y,h,hp}. h is a heading 0..5 (0 = up the map, then clockwise in 60 degree steps). Positions are map units; y grows downward.
   Each turn both pilots pick one of nine maneuvers (a speed band and a turn). Both planes move, then each plane that has the other in its sights hits it,
   harder at close range. A pilot who sits on the other's tail is "tailing": the tailed pilot must pick first and the tailer then sees which way they went. */
(function(root){
const E={};
E.MANEUVERS=[
  {id:"s_l",band:"Slow",label:"Turn left",dir:"L",speed:1,turn:-1},{id:"s_s",band:"Slow",label:"Slow ahead",dir:"S",speed:1,turn:0},{id:"s_r",band:"Slow",label:"Turn right",dir:"R",speed:1,turn:1},
  {id:"c_l",band:"Cruise",label:"Bank left",dir:"L",speed:2,turn:-1},{id:"c_s",band:"Cruise",label:"Cruise",dir:"S",speed:2,turn:0},{id:"c_r",band:"Cruise",label:"Bank right",dir:"R",speed:2,turn:1},
  {id:"f_l",band:"Fast",label:"Sharp left",dir:"L",speed:2,turn:-2},{id:"f_s",band:"Fast",label:"Dash ahead",dir:"S",speed:3,turn:0},{id:"f_r",band:"Fast",label:"Sharp right",dir:"R",speed:2,turn:2}];
E.byId=id=>E.MANEUVERS.find(m=>m.id===id)||null;
E.DIRNAME={L:"LEFT",S:"STRAIGHT",R:"RIGHT"};
E.RANGE={close:2.35,mid:4.65,long:7.25}; E.DAMAGE={Close:2,Mid:1,Long:.5}; E.SIGHT=.56; E.TAIL_DIST=5.2; E.TAIL_ASPECT=.72; E.TURN_LIMIT=40;
E.ACE_KILLS=5; E.HP=6; /* every plane starts with 6 hits, whatever the computer level */
const ang=h=>-Math.PI/2+(((h%6)+6)%6)*(Math.PI/3);
E.vec=h=>({dx:Math.cos(ang(h)),dy:Math.sin(ang(h))});
const norm=a=>{ while(a>Math.PI) a-=2*Math.PI; while(a<-Math.PI) a+=2*Math.PI; return a; };
E.start=hp=>[{x:-2.6,y:.4,h:1,hp},{x:2.6,y:-.4,h:4,hp}];
E.move=(p,m)=>{ const h=(((p.h+m.turn)%6)+6)%6, v=E.vec(h); return {x:p.x+v.dx*m.speed,y:p.y+v.dy*m.speed,h,hp:p.hp}; };
/* what `me` sees of `you`: distance, bearing (radians, 0 = dead ahead, positive = to the right), aspect (how their heading differs from mine), range name and whether they are in the sights */
E.look=(me,you)=>{ const dx=you.x-me.x, dy=you.y-me.y, dist=Math.hypot(dx,dy), bearing=norm(Math.atan2(dy,dx)-ang(me.h)), aspect=norm(ang(you.h)-ang(me.h));
  const range=dist<=E.RANGE.close?"Close":dist<=E.RANGE.mid?"Mid":dist<=E.RANGE.long?"Long":"Out";
  return {dist,bearing,aspect,range,damage:E.DAMAGE[range]||0,inSights:range!=="Out"&&Math.abs(bearing)<=E.SIGHT}; };
/* 0 or 1 if that plane is tailing the other (in its sights, near, nose pointing the same way), else null */
E.tailer=(a,b)=>{ const ab=E.look(a,b), ba=E.look(b,a), at=ab.inSights&&ab.dist<=E.TAIL_DIST&&Math.abs(ab.aspect)<=E.TAIL_ASPECT, bt=ba.inSights&&ba.dist<=E.TAIL_DIST&&Math.abs(ba.aspect)<=E.TAIL_ASPECT;
  return at&&!bt?0:bt&&!at?1:null; };
/* play one turn: both planes move and fire. Returns the new planes plus what happened. The pair is re-centred so the map never drifts away. */
E.turn=(planes,ma,mb)=>{ let a=E.move(planes[0],ma), b=E.move(planes[1],mb); const cx=(a.x+b.x)/2, cy=(a.y+b.y)/2; a={...a,x:a.x-cx,y:a.y-cy}; b={...b,x:b.x-cx,y:b.y-cy};
  const la=E.look(a,b), lb=E.look(b,a), hits=[null,null];
  if(la.inSights){ b.hp=Math.max(0,b.hp-la.damage); hits[0]={range:la.range,damage:la.damage}; }
  if(lb.inSights){ a.hp=Math.max(0,a.hp-lb.damage); hits[1]={range:lb.range,damage:lb.damage}; }
  return {planes:[a,b],hits}; };
/* ---- the computer ---- */
const score=(me,you,dmgOut,dmgIn)=>{ const l=E.look(me,you), back=E.look(you,me), tl=E.tailer(me,you); let v=dmgOut*9-dmgIn*7+Math.cos(l.bearing)*3-Math.abs(l.dist-3)*.6;
  if(l.inSights) v+=2; if(back.inSights&&!l.inSights) v-=3; if(tl===0) v+=2; if(tl===1) v-=3; return v; };
/* value of me picking m against enemy move e (me and you are seat planes: seat 0 is planes[0]) */
E.value=(planes,seat,m,e)=>{ const mm=seat===0?[m,e]:[e,m], r=E.turn(planes,mm[0],mm[1]), me=r.planes[seat], you=r.planes[1-seat];
  return score(me,you,r.hits[seat]?r.hits[seat].damage:0,r.hits[1-seat]?r.hits[1-seat].damage:0); };
/* choose a maneuver. level 1 random-ish, 2 assumes the enemy flies straight on, 3 averages over what the enemy might do (and hedges when tailed).
   known: the declared direction of the enemy (when this pilot is the tailer) */
E.choose=(planes,seat,level,rnd,known)=>{ const all=E.MANEUVERS, foes=known?all.filter(m=>m.dir===known):all, tailed=E.tailer(planes[0],planes[1])===1-seat, vals=[];
  for(const m of all){ let v;
    if(level===1) v=E.value(planes,seat,m,all[4])*.5+rnd(1000)/100;
    else if(level===2) v=E.value(planes,seat,m,all[4])+rnd(100)/100;
    else { const vs=foes.map(e=>E.value(planes,seat,m,e)); v=tailed&&!known?Math.min(...vs)*.5+vs.reduce((a,c)=>a+c,0)/vs.length*.5:vs.reduce((a,c)=>a+c,0)/vs.length; }
    vals.push(v); }
  if(level<3){ let bi=0; vals.forEach((v,i)=>{ if(v>vals[bi]) bi=i; }); return all[bi]; }
  /* the strong pilot mixes its choices (softmax) so a rival cannot simply predict it */
  const mx=Math.max(...vals), w=vals.map(v=>Math.exp((v-mx)/.8)), tot=w.reduce((a,c)=>a+c,0); let r=rnd(100000)/100000*tot;
  for(let i=0;i<all.length;i++){ r-=w[i]; if(r<=0) return all[i]; } return all[all.length-1]; };
if(typeof module!=="undefined"&&module.exports) module.exports=E; root.AirEngine=E;
})(typeof window!=="undefined"?window:globalThis);
