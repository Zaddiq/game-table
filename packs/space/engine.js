"use strict";
/* Starship Run engine: a six-sided marble-race board with ships. No screens here.
   Positions of a ship: -1 = at the star base, 0..83 = squares along the ring counted from its own start square, 84..87 = home lane (87 is the deepest), 100 = in the wormhole.
   Ring square of a ship = (14 * arm + progress) % 84. Warp squares are the ring squares 14*j+7. */
(function(root){
const S={};
S.RING=84; S.ARM=14; S.HOME0=84; S.HOME3=87; S.WORM=100; S.SHIPS=4;
S.warpSquares=[0,1,2,3,4,5].map(j=>14*j+7);
S.isWarp=sq=>sq%14===7;
S.armsFor=n=>({2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,3,4],6:[0,1,2,3,4,5]})[n]||[0,3];
S.sq=(arm,p)=>(14*arm+p)%S.RING;
S.progressAt=(arm,sq)=>((sq-14*arm)%S.RING+S.RING)%S.RING;
S.newPlayers=(list)=>{ const arms=S.armsFor(list.length); return list.map((p,i)=>Object.assign({},p,{arm:arms[i],ships:[-1,-1,-1,-1]})); };
const onRing=(ps,sq,exclude)=>{ for(let s=0;s<ps.length;s++) for(let i=0;i<4;i++){ const q=ps[s].ships[i]; if(q>=0&&q<=83&&S.sq(ps[s].arm,q)===sq&&!(exclude&&exclude[0]===s&&exclude[1]===i)) return [s,i]; } return null; };
S.occupant=(ps,sq)=>onRing(ps,sq);
S.wormOccupant=ps=>{ for(let s=0;s<ps.length;s++) for(let i=0;i<4;i++) if(ps[s].ships[i]===S.WORM) return [s,i]; return null; };
/* every legal move for this roll: {ship, from, to, kind, bump:[[seat,ship]]}. Rules: a 1 or a 6 leaves the base; you may jump over ships on the ring but not on the home lane; no landing on your own ship; exact count into the home lane; a 1 on a warp square enters the wormhole; a 1 in the wormhole leaves to any warp square. */
S.legal=(ps,seat,roll)=>{ const me=ps[seat], out=[]; const own=q=>me.ships.includes(q);
  const add=(i,to,kind)=>{ const bump=[]; if(to>=0&&to<=83){ const o=onRing(ps,S.sq(me.arm,to)); if(o&&o[0]!==seat) bump.push(o); } if(to===S.WORM){ const w=S.wormOccupant(ps); if(w&&w[0]!==seat) bump.push(w); } out.push({ship:i,from:me.ships[i],to,kind,bump}); };
  for(let i=0;i<4;i++){ const p=me.ships[i];
    if(p===-1){ if((roll===1||roll===6)&&!own(0)&&!out.some(x=>x.kind==="leave")) add(i,0,"leave"); continue; }
    if(p===S.WORM){ if(roll===1) for(const w of S.warpSquares){ const to=S.progressAt(me.arm,w); if(!own(to)) add(i,to,"exit"); } continue; }
    if(p>=S.HOME0){ const to=p+roll; if(to<=S.HOME3&&![...Array(roll)].some((_,k)=>own(p+1+k))) add(i,to,"home"); continue; }
    if(roll===1&&S.isWarp(S.sq(me.arm,p))&&!own(S.WORM)) add(i,S.WORM,"enter");
    const to=p+roll; if(to<=83){ if(!own(to)) add(i,to,"move"); }
    else if(to<=S.HOME3){ let blocked=false; for(let q=S.HOME0;q<=to;q++) if(own(q)) blocked=true; if(!blocked) add(i,to,"home"); } }
  return out; };
S.apply=(ps,seat,mv)=>{ const me=ps[seat]; me.ships[mv.ship]=mv.to; const bumped=[]; for(const [s,i] of mv.bump){ ps[s].ships[i]=-1; bumped.push([s,i]); } return bumped; };
S.won=(ps,seat)=>ps[seat].ships.every(p=>p>=S.HOME0&&p<=S.HOME3);
S.inPlay=(ps,seat)=>ps[seat].ships.some(p=>p>=0&&p<=83||p===S.WORM);
/* squares to the home lane for a ship on the ring */
S.toHome=p=>p>=0&&p<=83?S.HOME0-p:0;
if(typeof module!=="undefined"&&module.exports) module.exports=S; root.StarEngine=S;
})(typeof window!=="undefined"?window:globalThis);
