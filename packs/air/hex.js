"use strict";
/* Aces Over Europe, hex rules. Planes sit on a hex grid (axial q,r) with a heading 0..5: 0 up, then clockwise in 60 degree steps (up, up-right, down-right, down, down-left, up-left).
   What a pilot sees: the hex dead ahead and the two beside it (medium range), then straight ahead only at 2 (long) and 3 (very long, out of range) hexes. The same hex is short range.
   Hexes behind are never drawn, but an indicator says rear-left, rear-right or directly behind. Anything else is lost track.
   A turn: both pilots pick a maneuver; both planes turn then fly (a few maneuvers fly then turn), passing through each other freely; then shots are resolved. */
(function(root){
const H={};
H.HP=6; H.TURN_LIMIT=40; H.ACE_KILLS=5;
H.D=[[0,-1],[1,-1],[1,0],[0,1],[-1,1],[-1,0]];
H.DAMAGE={short:3,medium:2,long:1,verylong:0};   /* short = same hex, medium = next to you, long = 2 hexes, very long = 3 hexes (out of range: no shots) */
H.FACINGS=["tail","rear_right","front_right","head_on","front_left","rear_left"];   /* the enemy's heading minus mine, 0..5 */
const man=(id,band,label,dir,speed,turn,x)=>Object.assign({id,band,label,dir,speed,turn},x||{});
H.MANEUVERS=[
  man("s_l","Slow","Turn left","L",1,-1),man("s_s","Slow","Slow ahead","S",1,0),man("s_r","Slow","Turn right","R",1,1),
  man("c_l","Cruise","Bank left","L",2,-1),man("c_s","Cruise","Cruise","S",2,0),man("c_r","Cruise","Bank right","R",2,1),
  man("f_l","Fast","Sharp left","L",2,-2),man("f_s","Fast","Dash ahead","S",3,0),man("f_r","Fast","Sharp right","R",2,2),
  /* specials: the rotary torque turn (hard U-turn to the right), Immelmann (fly, then reverse), split-S (reverse, then fly away), loop (stay in your hex), barrel roll (shield yourself, cannot fire) */
  man("torque","Special","Torque turn","R",1,3),man("imm","Special","Immelmann","S",2,3,{after:true}),man("splits","Special","Split-S","S",2,3),
  man("loop","Special","Loop","S",0,0),man("barrel","Special","Barrel roll","S",2,0,{evade:true})];
H.byId=id=>H.MANEUVERS.find(m=>m.id===id)||null;
H.BASIC=H.MANEUVERS.slice(0,9);
H.DIRNAME={L:"LEFT",S:"STRAIGHT",R:"RIGHT"};
const mod6=n=>((n%6)+6)%6, key=p=>p.q+","+p.r;
H.dist=(a,b)=>{ const dq=a.q-b.q, dr=a.r-b.r; return (Math.abs(dq)+Math.abs(dr)+Math.abs(dq+dr))/2; };
function axis(dq,dr){ for(let d=0;d<6;d++){ const [ux,uy]=H.D[d]; const k=ux!==0?dq/ux:dr/uy; if(k>0&&Number.isInteger(k)&&dq===k*ux&&dr===k*uy) return {d,k}; } return null; }
/* where `you` appear to `me`: kind is point, short, medium, long, rear (with side), or lost */
H.zone=(me,you)=>{ const dq=you.q-me.q, dr=you.r-me.r, facing=H.FACINGS[mod6(you.h-me.h)];
  if(dq===0&&dr===0) return {kind:"short",dist:0,facing,visible:true};
  const ax=axis(dq,dr); if(!ax||ax.k>3) return {kind:"lost",visible:false}; const rd=mod6(ax.d-me.h), k=ax.k;
  if(rd===0) return {kind:k===1?"medium":k===2?"long":"verylong",slot:0,dist:k,facing,visible:true};
  if(k===1&&(rd===1||rd===5)) return {kind:"medium",slot:rd,dist:1,facing,visible:true};
  if(rd===3) return {kind:"rear",side:"behind",dist:k,facing,visible:false};
  if(rd===2) return {kind:"rear",side:"rear-right",dist:k,facing,visible:false};
  if(rd===4) return {kind:"rear",side:"rear-left",dist:k,facing,visible:false};
  return {kind:"lost",visible:false}; };
/* 0 or 1: that plane is tailing the other (the other is straight ahead in line, 1 to 3 hexes, flying the same way), else null */
H.tailer=(a,b)=>{ const ta=(x,y)=>{ const z=H.zone(x,y); return z.kind!=="lost"&&z.visible&&z.slot===0&&z.dist>=1&&y.h===x.h; }; return ta(a,b)?0:ta(b,a)?1:null; };
H.start=()=>[{q:0,r:3,h:0,hp:H.HP},{q:0,r:0,h:3,hp:H.HP}];
H.hexAt=(p,h,n)=>({q:p.q+H.D[h][0]*n,r:p.r+H.D[h][1]*n});
/* the hexes a plane crosses this turn, in order, ending where it stops */
H.path=(p,m)=>{ const out=[]; let h=m.after?p.h:mod6(p.h+m.turn); for(let i=1;i<=m.speed;i++){ const c=H.hexAt(p,h,i); out.push(c); } return out; };
H.move=(p,m)=>{ const pre=m.after?p.h:mod6(p.h+m.turn), e=H.hexAt(p,pre,m.speed), h=m.after?mod6(p.h+m.turn):pre; return {q:e.q,r:e.r,h,hp:p.hp}; };
/* resolve one turn. planes: [seat0, seat1]. Returns the new planes, the shots, and whether the planes flew past each other. */
H.turn=(planes,ma,mb)=>{ const ms=[ma,mb], start=planes, end=[H.move(planes[0],ma),H.move(planes[1],mb)];
  const hits=[null,null], saw=[H.zone(start[0],start[1]).visible, H.zone(start[1],start[0]).visible], out=end.map(p=>({...p}));
  [0,1].forEach(s=>{ const z=H.zone(end[s],end[1-s]), me=ms[s]; if(me.evade) return;
    let fire=false; if(z.kind==="short") fire=saw[s]; else if(z.kind==="medium"||z.kind==="long") fire=true;
    if(!fire) return; let dmg=H.DAMAGE[z.kind]; if(ms[1-s].evade) dmg=dmg/2; hits[s]={range:z.kind,damage:dmg}; });
  [0,1].forEach(s=>{ if(hits[s]) out[1-s].hp=Math.max(0,out[1-s].hp-hits[s].damage); });
  const paths=[H.path(start[0],ma),H.path(start[1],mb)].map(a=>a.map(key)), startsK=start.map(key), endsK=end.map(key);
  const passed=(paths[0].slice(0,-1).includes(endsK[1])||paths[0].includes(startsK[1]))&&endsK[0]!==endsK[1]||(paths[1].slice(0,-1).includes(endsK[0])||paths[1].includes(startsK[0]))&&endsK[0]!==endsK[1];
  return {planes:out,hits,passed,saw}; };
if(typeof module!=="undefined"&&module.exports) module.exports=H; root.AirHex=H;
})(typeof window!=="undefined"?window:globalThis);
