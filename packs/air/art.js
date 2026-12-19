"use strict";
/* Aces Over Europe: pages and pictures. A "page" is one situation as a pilot sees it (where the enemy is and how it faces), numbered by us.
   Everything here is drawn in code as placeholders; real Gemini pictures slot in through AirArt.IMG (see docs/AIR-PLAN.md). */
(function(root){
const H=root.AirHex||(typeof require!=="undefined"?require("./hex.js"):null), A={};
const PAL=[{body:"#d8c7a0",wing:"#ad8d5b",top:"#b49a69",ink:"#3b3327"},{body:"#6d382b",wing:"#9c6445",top:"#9c6445",ink:"#342b21"}];
A.PAL=PAL; A.COL=["#a9863f","#8e3429"];
/* ---- pages ---- */
const SCENES=[]; const keyOf=z=>z.kind==="lost"?"lost":z.kind==="rear"?"rear:"+z.side:z.kind+":"+(z.slot!==undefined?z.slot:"")+":"+z.facing;
for(const f of H.FACINGS) SCENES.push("short::"+f);
for(const slot of [5,0,1]) for(const f of H.FACINGS) SCENES.push("medium:"+slot+":"+f);
for(const f of H.FACINGS) SCENES.push("long:0:"+f);
for(const f of H.FACINGS) SCENES.push("verylong:0:"+f);
SCENES.push("rear:rear-left","rear:rear-right","rear:behind","lost");
A.sceneIndex=z=>SCENES.indexOf(keyOf(z));
A.finalNo=(z,fire,hit)=>101+A.sceneIndex(z)*4+(fire?1:0)+(hit?2:0);   /* 101 to 260 */
A.midNo=(z,mi)=>400+A.sceneIndex(z)*H.MANEUVERS.length+mi;            /* 400 to 959 */
A.zoneText=(z,tailMe)=>z.kind==="short"?"SHORT RANGE (3)":z.kind==="medium"?"MEDIUM RANGE, "+(z.slot===0?"AHEAD":z.slot===1?"FRONT-RIGHT":"FRONT-LEFT")+" (2)":z.kind==="long"?"LONG RANGE, AHEAD (1)":z.kind==="verylong"?"VERY LONG RANGE: OUT OF RANGE":z.kind==="rear"?(z.side==="behind"?(tailMe?"ON YOUR TAIL!":"ENEMY BEHIND YOU"):"ENEMY "+z.side.toUpperCase().replace("-"," ")):"LOST SIGHT OF THE ENEMY";
/* ---- placeholder planes (drawn in code) ---- */
const INK=s=>' stroke="'+PAL[s].ink+'" stroke-width="2" stroke-linejoin="round"';
function planeEnd(s){ const P=PAL[s], k=INK(s); return '<path d="M-70 2L-18 -3L-7 -13L8 -13L20 -3L72 2L72 8L18 7L8 17L-7 17L-17 7L-70 8Z" fill="'+P.body+'"'+k+'/><path d="M-40 -5L-32 -30L32 -30L40 -5Z" fill="'+P.wing+'"'+k+'/><path d="M-26 -29L-20 -48L20 -48L26 -29Z" fill="'+P.top+'"'+k+'/><path d="M-8 -12L-8 -45M8 -12L8 -45" stroke="'+P.ink+'" stroke-width="2"/><circle cx="0" cy="1" r="8" fill="#d2bd8e"'+k+'/>'; }
function planeSide(s,side){ const P=PAL[s], k=INK(s), L=44+58*side; return '<path d="M'+(-L)+' 2l-14 -18v22z" fill="'+P.wing+'"'+k+'/><path d="M'+(-L)+' 0Q'+(-L*.4)+' -12 '+L+' -4L'+L+' 8Q'+(-L*.3)+' 12 '+(-L)+' 6Z" fill="'+P.body+'"'+k+'/><path d="M'+(-L*.5)+' -9L'+(-L*.38)+' -34H'+(L*.42)+'L'+(L*.5)+' -9Z" fill="'+P.top+'"'+k+'/><path d="M'+(-L*.5)+' 9L'+(-L*.4)+' 24H'+(L*.4)+'L'+(L*.5)+' 9Z" fill="'+P.wing+'"'+k+'/><path d="M'+(-L*.22)+' -9V12M'+(L*.22)+' -9V12" stroke="'+P.ink+'" stroke-width="2"/><circle cx="'+(L*.1)+'" cy="-5" r="6" fill="#d2bd8e"'+k+'/><path d="M'+(L+4)+' -12V12" stroke="'+P.ink+'" stroke-width="3"/>'; }
/* real pictures: AirArt.IMG.sprite[side][facing] and friends are set when the files load (see art loader below); otherwise the drawn placeholders are used */
A.IMG={};
function sprite(s,facing){ const im=A.IMG["enemy_"+(s?"imperial":"allied")+"_"+facing]; if(im) return '<image href="'+im+'" x="-100" y="-70" width="200" height="140"/>';
  if(facing==="tail"||facing==="head_on") return planeEnd(s); const dir=facing.endsWith("right")?1:-1, side=facing.startsWith("rear")?.7:.55; return '<g transform="scale('+dir+' 1)">'+planeSide(s,side)+'</g>'; }
const PLACE={short:{x:160,y:96,sc:1.9},medium0:{x:160,y:92,sc:1.1},medium1:{x:252,y:98,sc:1.0},medium5:{x:68,y:98,sc:1.0},long:{x:160,y:88,sc:.62},verylong:{x:160,y:86,sc:.36}};
/* the cockpit as seen by `me` looking at `you`. opt: fire (my guns firing), hit (I took hits), tail (the enemy is on my tail), id */
/* cheap drawn stand-ins for the three looking-back views (replaced by cockpit_rear_left / rear_right / tail pictures) */
function rearFore(view,s,id){ const P=PAL[s]; const k=' stroke="#211d18" stroke-width="2" stroke-linejoin="round"', fus='<path d="M130 190L146 140H174L190 190Z" fill="#28231c"'+k+'/>', fin='<path d="M154 140L160 108L166 140Z" fill="#3a3226"'+k+'/><path d="M118 150H202L196 158H124Z" fill="#33291f"'+k+'/>';
  const wing=(x0,flip)=>'<g transform="'+(flip?'translate(320 0) scale(-1 1)':'')+'"><path d="M0 190V128Q60 120 100 134L116 190Z" fill="#3a3226"'+k+'/><path d="M8 190V140M52 190V132" stroke="#b58a45" stroke-width="2"/><path d="M0 128Q60 118 100 132" stroke="#b58a45" stroke-width="3" fill="none"/></g>';
  const frame='<rect width="320" height="190" fill="url(#'+id+'gr)"/>';
  if(view==="behind") return fus+fin+'<path d="M0 190V160Q160 140 320 160V190Z" fill="#28231c" opacity=".9"/><path d="M0 160Q160 140 320 160" stroke="#b58a45" stroke-width="3" fill="none"/>'+frame;
  return wing(0,view==="rear-right")+'<path d="'+(view==="rear-left"?"M200 190L214 146H246L260 190Z":"M60 190L74 146H106L120 190Z")+'" fill="#28231c"'+k+'/>'+'<path d="M0 190V170Q160 156 320 170V190Z" fill="#28231c" opacity=".9"/>'+frame; }
A.cockpit=(me,you,seat,opt)=>{ opt=opt||{}; const z=H.zone(me,you), es=1-seat, id=opt.id||"c", back=A.IMG.cockpit_quiet, firing=A.IMG.cockpit_firing; let enemy="", note="", pl=null, view="fwd";
  if(z.visible){ pl=z.kind==="medium"?PLACE["medium"+z.slot]:PLACE[z.kind]; enemy='<g transform="translate('+pl.x+' '+pl.y+') scale('+(pl.sc*.62).toFixed(3)+')">'+sprite(es,z.facing)+'</g>'; }
  else if(z.kind==="rear"){ const rf=H.FACINGS[(H.FACINGS.indexOf(z.facing)+3)%6], x=z.side==="behind"?160:z.side==="rear-left"?96:224, sc=z.dist===1?1.1:z.dist===2?.62:.36;
    enemy='<g transform="translate('+x+' '+(z.dist===1?94:z.dist===2?88:84)+') scale('+(sc*.62).toFixed(3)+')">'+sprite(es,rf)+'</g>'; view=z.side; }
  else note='<text x="160" y="70" font-size="12" text-anchor="middle" fill="#302d25" opacity=".8">NO ENEMY IN SIGHT</text>';
  let fx=""; if(opt.fire){ const tx=pl?pl.x:160, ty=pl?pl.y:80; fx='<g stroke="#ffd400" stroke-width="2" opacity=".9"><path d="M110 150L'+tx+' '+ty+'M210 150L'+tx+' '+ty+'" stroke-dasharray="6 5"/></g><g fill="#fff3a8" stroke="#ff8c1a" stroke-width="1.5"><path d="M110 146l5 -10l4 8l9 -4l-4 9l9 4l-10 3l2 9l-8 -5l-5 8l-3 -9l-10 0l7 -6l-8 -6z"/><path d="M210 146l5 -10l4 8l9 -4l-4 9l9 4l-10 3l2 9l-8 -5l-5 8l-3 -9l-10 0l7 -6l-8 -6z"/></g>'; }
  if(opt.hit) fx+='<g><circle cx="76" cy="118" r="4" fill="#211d18"/><circle cx="244" cy="126" r="4" fill="#211d18"/><circle cx="202" cy="170" r="3" fill="#211d18"/><path d="M60 40q-14 -10 -4 -24q14 -2 18 10q12 -8 22 4q-8 12 -22 12q-10 6 -14 -2z" fill="#4d493c" opacity=".55"/><path d="M0 0H320V190H0Z" fill="none" stroke="#8e3429" stroke-width="10" opacity=".35"/></g>';
  const bg=(opt.fire&&firing)?firing:view==='rear-left'?A.IMG.cockpit_rear_left:view==='rear-right'?A.IMG.cockpit_rear_right:view==='behind'?A.IMG.cockpit_tail:back;
  return '<svg class="airview" id="'+id+'" viewBox="0 0 320 190" role="img" aria-label="Cockpit view"><defs><linearGradient id="'+id+'sk" x2="0" y2="1"><stop offset="0" stop-color="#c9c1a8"/><stop offset="1" stop-color="#8f9a8b"/></linearGradient><pattern id="'+id+'gr" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".7" fill="#514a3d" opacity=".17"/><path d="M7 9l2-1" stroke="#514a3d" opacity=".12"/></pattern></defs>'+
    (bg?'<image href="'+bg+'" x="0" y="0" width="320" height="190" preserveAspectRatio="xMidYMid slice"/>':'<rect width="320" height="190" fill="url(#'+id+'sk)"/><path d="M0 112Q48 96 90 112T180 108T320 111V190H0Z" fill="#7d8068"/><path d="M0 138Q50 122 100 140T200 132T320 138V190H0Z" fill="#646b55"/><g fill="#e8ddc3" opacity=".72"><path d="M30 40q14 -10 27 0q9 -9 20 1q10 0 12 8H22q-2 -6 8 -9"/><path d="M215 28q10 -7 19 0q8 -9 17 1q11 -1 13 6H209q0 -5 6 -7"/></g>')+enemy+
    (bg?'':view!=='fwd'?rearFore(view,es,id):'<path d="M0 190V152Q160 132 320 152V190Z" fill="#28231c"/><path d="M0 152Q160 132 320 152" stroke="#b58a45" stroke-width="3" fill="none"/><circle cx="160" cy="88" r="26" fill="none" stroke="#342b21" stroke-width="2" opacity=".9"/><path d="M160 54v14M160 108v14M126 88h14M180 88h14" stroke="#342b21" stroke-width="2" opacity=".7"/><rect width="320" height="190" fill="url(#'+id+'gr)"/>')+fx+note+'</svg>'; };
/* ---- maneuver symbols of our own ---- */
const ICON={straight:{s:"M18 28V12M18 12l-4 5M18 12l4 5",c:"M18 32V8M18 8l-5 6M18 8l5 6",f:"M18 34V3M18 3l-6 7M18 3l6 7M8 30v-8M28 30v-8"},
  gentle:"M26 32V22Q26 14 14 14M14 14l5 -5M14 14l5 5",bank:"M26 32V24Q26 10 10 10M10 10l6 -5M10 10l6 5",sharp:"M28 32V12H10M10 12l6 -5M10 12l6 5",
  torque:"M10 32V16Q10 6 20 6Q30 6 30 16V26M30 26l-4 -5M30 26l4 -5M7 34a3 3 0 1 1 6 0a3 3 0 1 1 -6 0",imm:"M10 32V18A9 9 0 0 1 28 18V28M28 28l-4 -5M28 28l4 -5M14 4q2 -3 4 0t4 0",splits:"M10 6V18A9 9 0 0 0 28 18V8M28 8l-4 5M28 8l4 5M14 33q2 3 4 0t4 0",
  loop:"M18 10A8 8 0 1 1 10 18M10 18l-4 -5M10 18l5 -3",barrel:"M18 34V6M18 6l-5 6M18 6l5 6M12 28Q18 24 24 28M12 20Q18 16 24 20M12 12Q18 8 24 12"};
A.icon=id=>{ const m=H.byId(id), im=A.IMG["icon_"+id]; if(im) return '<img class="mvicon" src="'+im+'" alt="">'; let d, flip=false;
  if(id==="s_s") d=ICON.straight.s; else if(id==="c_s") d=ICON.straight.c; else if(id==="f_s") d=ICON.straight.f;
  else if(id[0]==="s"&&id.length===3) {d=ICON.gentle; flip=id==="s_r";} else if(id[0]==="c") {d=ICON.bank; flip=id==="c_r";} else if(id[0]==="f") {d=ICON.sharp; flip=id==="f_r";} else d=ICON[id];
  return '<svg class="mvicon" viewBox="0 0 36 36" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"'+(flip?' transform="translate(36 0) scale(-1 1)"':"")+'><path d="'+d+'"/></g></svg>'; };
/* ---- the table's hex map ---- */
const px=(q,r)=>({x:1.5*q,y:Math.sqrt(3)*(r+q/2)});
A.hexMap=(planes,names)=>{ const pts=planes.map(p=>px(p.q,p.r)), minx=Math.min(pts[0].x,pts[1].x), maxx=Math.max(pts[0].x,pts[1].x), miny=Math.min(pts[0].y,pts[1].y), maxy=Math.max(pts[0].y,pts[1].y);
  let cx=(minx+maxx)/2, cy=(miny+maxy)/2, hw=Math.max(7,(maxx-minx)/2+3.5), hh=Math.max(5.2,(maxy-miny)/2+3); if(hw/hh<18/13) hw=hh*18/13; else hh=hw*13/18;
  const vx=cx-hw, vy=cy-hh; let g='';
  const tint=new Map(); planes.forEach((p,s)=>{ [[0,1],[1,1],[5,1],[0,2],[0,3]].forEach(([rd,k])=>{ const d=H.D[(p.h+rd)%6], c={q:p.q+d[0]*k,r:p.r+d[1]*k}; tint.set(c.q+","+c.r,(tint.get(c.q+","+c.r)||[]).concat(s)); }); });
  for(let q=-60;q<=60;q++) for(let r=-60;r<=60;r++){ const c=px(q,r); if(c.x<vx-1||c.x>vx+2*hw+1||c.y<vy-1||c.y>vy+2*hh+1) continue;
    const t=tint.get(q+","+r), fill=t?(t.length>1?"#c9a86a":A.COL[t[0]]):"none", op=t?(t.length>1?.5:.28):0, pts6=[0,1,2,3,4,5].map(i=>(c.x+Math.cos(i*Math.PI/3)).toFixed(2)+","+(c.y+Math.sin(i*Math.PI/3)).toFixed(2)).join(" ");
    g+='<polygon points="'+pts6+'" fill="'+fill+'" fill-opacity="'+op+'" stroke="#5e513b" stroke-width=".03" stroke-opacity=".35"/>'; }
  planes.forEach((p,s)=>{ const c=px(p.q,p.r), P=PAL[s]; g+='<g transform="translate('+c.x.toFixed(2)+' '+c.y.toFixed(2)+') rotate('+(p.h*60)+') scale(.02)" stroke="'+P.ink+'" stroke-width="2.4" stroke-linejoin="round"><rect x="-34" y="-9" width="68" height="12" fill="'+P.wing+'"/><rect x="-30" y="5" width="60" height="9" fill="'+P.top+'"/><path d="M-6 -16Q0 -26 6 -16L8 22L-8 22Z" fill="'+P.body+'"/><path d="M-13 28H13L10 22H-10Z" fill="'+P.wing+'"/><circle cx="0" cy="-17" r="3.5" fill="#d2bd8e"/></g>'; });
  return '<svg class="airmap" id="airmap" viewBox="'+vx.toFixed(2)+' '+vy.toFixed(2)+' '+(2*hw).toFixed(2)+' '+(2*hh).toFixed(2)+'" role="img" aria-label="Hex map of the two planes"><rect x="'+vx.toFixed(2)+'" y="'+vy.toFixed(2)+'" width="'+(2*hw).toFixed(2)+'" height="'+(2*hh).toFixed(2)+'" fill="#c9bf9f"/>'+g+'</svg>'; };
/* ---- real pictures: if a file exists in packs/air/img it is used in place of the drawn placeholder ---- */
const FILES=["cockpit_quiet","cockpit_firing","cockpit_rear_left","cockpit_rear_right","cockpit_tail"].concat(["allied","imperial"].reduce((a,s)=>a.concat(H.FACINGS.map(f=>"enemy_"+s+"_"+f)),[])).concat(H.MANEUVERS.map(m=>"icon_"+m.id));
A.load=(base)=>{ if(typeof Image==="undefined") return; FILES.forEach(n=>{ ["webp","png"].forEach(ext=>{ const im=new Image(); im.onload=()=>{ if(!A.IMG[n]) A.IMG[n]=base+n+"."+ext; }; im.src=base+n+"."+ext; }); }); };
if(typeof module!=="undefined"&&module.exports) module.exports=A; root.AirArt=A;
})(typeof window!=="undefined"?window:globalThis);
