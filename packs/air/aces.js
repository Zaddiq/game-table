"use strict";
/* Aces Over Europe: a two-pilot dogfight. Each turn both pilots secretly pick one of nine maneuvers; both biplanes move and anyone with the other in their gun sights hits.
   A pilot on the other's tail forces the tailed pilot to pick first. The maths is in engine.js; this file is the table, the phones and the computer pilot's turn. */
(function(root){
const E=root.AirEngine||(typeof require!=="undefined"?require("./engine.js"):null), SIDES=["Allied","Imperial"], PAL=[{body:"#d8c7a0",wing:"#ad8d5b",top:"#b49a69",ink:"#3b3327"},{body:"#6d382b",wing:"#9c6445",top:"#9c6445",ink:"#342b21"}], COL=["#a9863f","#8e3429"];
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const G={id:"aces",name:"Aces Over Europe",maxPlayers:2,SIDES,isCpu};
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{level:"2",side:"0"},seats:[null,null],names:["",""],planes:E.start(6),maxhp:6,turn:1,sel:[null,null],tailer:null,declared:null,log:[],kills:[0,0],killIds:null,winner:null,result:null,last:null});
G.start=(g,people)=>{ if(g.phase==="playing"||!people.length) return false; const h=people.slice(0,2), white=+g.opts.side===1;
  if(h.length===2){ g.seats=[h[0].id,h[1].id]; g.names=[h[0].name,h[1].name]; } else { g.seats=white?["cpu1",h[0].id]:[h[0].id,"cpu1"]; g.names=white?["Computer",h[0].name]:[h[0].name,"Computer"]; }
  const key=g.seats.join("|"); if(g.killIds!==key){ g.killIds=key; g.kills=[0,0]; }
  g.maxhp=E.HP; Object.assign(g,{phase:"playing",planes:E.start(g.maxhp),turn:1,sel:[null,null],tailer:null,declared:null,log:["Two pilots sight each other over the lines. Close in."],winner:null,result:null,last:null,n:g.n+1}); return true; };
G.canPick=(g,s)=>g.phase==="playing"&&g.sel[s]===null&&(g.tailer===null||s!==g.tailer||g.sel[1-g.tailer]!==null);
G.pick=(g,s,id)=>{ const m=E.byId(id); if(!m||!G.canPick(g,s)) return false; g.sel[s]=id; if(g.tailer!==null&&s===1-g.tailer) g.declared=m.dir;
  if(g.sel[0]!==null&&g.sel[1]!==null) resolve(g); g.n++; return true; };
function resolve(g){ const ma=E.byId(g.sel[0]), mb=E.byId(g.sel[1]), r=E.turn(g.planes,ma,mb); g.planes=r.planes; const bits=[];
  [0,1].forEach(s=>{ if(r.hits[s]) bits.push(SIDES[s]+" hits "+SIDES[1-s]+" at "+r.hits[s].range+" range ("+r.hits[s].damage+")."); });
  g.last={turn:g.turn,moves:[ma.label,mb.label],hits:r.hits};
  g.log.unshift("Turn "+g.turn+": Allied "+ma.label.toLowerCase()+", Imperial "+mb.label.toLowerCase()+". "+(bits.join(" ")||"No shots.")); g.log=g.log.slice(0,10);
  g.sel=[null,null]; g.declared=null; g.turn++; g.tailer=E.tailer(g.planes[0],g.planes[1]);
  const d0=g.planes[0].hp<=0, d1=g.planes[1].hp<=0;
  if(d0||d1){ g.phase="done"; if(d0&&d1){ g.winner=-1; g.result="Both aircraft go down together."; } else { g.winner=d1?0:1; g.kills[g.winner]++; g.result=SIDES[g.winner]+" ("+g.names[g.winner]+") shoots down the "+SIDES[1-g.winner]+" plane."+(g.kills[g.winner]===E.ACE_KILLS?" That is "+E.ACE_KILLS+" kills: an ace!":""); } }
  else if(g.turn>E.TURN_LIMIT){ g.phase="done"; const a=g.planes[0].hp, b=g.planes[1].hp; g.winner=a===b?-1:a>b?0:1; g.result=a===b?"Out of fuel: both pilots break off. A draw.":"Out of fuel: "+SIDES[g.winner]+" ("+g.names[g.winner]+") wins on damage."; } }
G.resign=(g,s)=>{ if(g.phase!=="playing") return false; g.phase="done"; g.winner=1-s; g.result=SIDES[s]+" pilot bails out. "+SIDES[1-s]+" wins."; g.n++; return true; };
G.takeOver=(g,s)=>{ if(isCpu(g.seats[s])||g.phase!=="playing") return false; g.seats[s]="cpu1"; g.names[s]+=" (computer)"; g.n++; return true; };
G.think=(g,rnd)=>{ if(g.phase!=="playing") return false; for(const s of [0,1]){ if(!isCpu(g.seats[s])||!G.canPick(g,s)) continue;
    const known=g.tailer===s?g.declared:null, m=E.choose(g.planes,s,+g.opts.level||2,rnd,known); return G.pick(g,s,m.id); } return false; };

/* ---------------- screens ---------------- */
if(!root.document){ (root.Games=root.Games||{}).aces=G; return; }
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o).replace(/'/g,"&#39;")+"'";
const title=()=>{ try{ const t=root.Theme&&root.Theme.get&&root.Theme.get("aces"); return t&&t.title?t.title:"Aces Over Europe"; }catch(e){ return "Aces Over Europe"; } };
const T={}, rnd=n=>root.Cards.randInt(n), seats=p=>p.slice(0,2), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
T.command=(t,id,c,people)=>{ const g=t.game; if(!seats(people).some(p=>p.id===id)) return false;
  if(c.a==="start") return c.n===g.n&&G.start(g,seats(people));
  const s=g.seats.indexOf(id); if(s<0||c.n!==g.n) return false;
  if(c.a==="fly") return G.pick(g,s,c.m); if(c.a==="resign") return G.resign(g,s); return false; };
T.main={label:t=>t.game.phase==="done"?"Fly again":"Start the dogfight",quiet:true,onPhone:()=>true,can:(t,people)=>(t.game.phase==="waiting"||t.game.phase==="done")&&people.length>0,run:(t,people)=>G.start(t.game,seats(people)),auto:()=>false};
T.skip={label:"Let the computer fly this seat",confirm:"Hand this plane to the computer?",can:t=>t.game.phase==="playing"&&t.game.seats.some(id=>!isCpu(id)),run:t=>{ const g=t.game, s=[0,1].find(k=>!isCpu(g.seats[k])&&G.canPick(g,k)); return G.takeOver(g,s!==undefined?s:[0,1].find(k=>!isCpu(g.seats[k]))); }};
T.view=(t,people)=>{ const g=t.game; return {game:"aces",n:g.n,phase:g.phase,planes:g.planes,maxhp:g.maxhp,turn:g.turn,picked:g.sel.map(x=>x!==null),tailer:g.tailer,declared:g.declared,log:g.log,kills:g.kills,winner:g.winner,result:g.result,
  names:g.names,ids:g.seats,can:[G.canPick(g,0),G.canPick(g,1)],seatsHere:seats(people).map(p=>({id:p.id,name:p.name}))}; };
/* ---- pictures ---- */
const ang=h=>-Math.PI/2+(((h%6)+6)%6)*(Math.PI/3);
/* the sepia, hand-inked look: warm paper sky, soft hills, grain and a gold-edged dashboard */
const INK=s=>' stroke="'+PAL[s].ink+'" stroke-width="2" stroke-linejoin="round"';
/* the plane seen nearly head-on or tail-on (from the first prototype's art) */
function planeEnd(s){ const P=PAL[s], k=INK(s); return '<path d="M-70 2L-18 -3L-7 -13L8 -13L20 -3L72 2L72 8L18 7L8 17L-7 17L-17 7L-70 8Z" fill="'+P.body+'"'+k+'/><path d="M-40 -5L-32 -30L32 -30L40 -5Z" fill="'+P.wing+'"'+k+'/><path d="M-26 -29L-20 -48L20 -48L26 -29Z" fill="'+P.top+'"'+k+'/><path d="M-8 -12L-8 -45M8 -12L8 -45" stroke="'+P.ink+'" stroke-width="2"/><circle cx="0" cy="1" r="8" fill="#d2bd8e"'+k+'/>'; }
/* the plane seen from the side: side runs 0..1 (how side-on it is) */
function planeSide(s,side){ const P=PAL[s], k=INK(s), L=44+58*side; return '<path d="M'+(-L)+' 2l-14 -18v22z" fill="'+P.wing+'"'+k+'/><path d="M'+(-L)+' 0Q'+(-L*.4)+' -12 '+L+' -4L'+L+' 8Q'+(-L*.3)+' 12 '+(-L)+' 6Z" fill="'+P.body+'"'+k+'/><path d="M'+(-L*.5)+' -9L'+(-L*.38)+' -34H'+(L*.42)+'L'+(L*.5)+' -9Z" fill="'+P.top+'"'+k+'/><path d="M'+(-L*.5)+' 9L'+(-L*.4)+' 24H'+(L*.4)+'L'+(L*.5)+' 9Z" fill="'+P.wing+'"'+k+'/><path d="M'+(-L*.22)+' -9V12M'+(L*.22)+' -9V12" stroke="'+P.ink+'" stroke-width="2"/><circle cx="'+(L*.1)+'" cy="-5" r="6" fill="#d2bd8e"'+k+'/><path d="M'+(L+4)+' -12V12" stroke="'+P.ink+'" stroke-width="3"/>'; }
function cockpit(v,me){ const A=v.planes[me], B=v.planes[1-me], L=E.look(A,B), es=1-me; let enemy="";
  if(Math.abs(L.bearing)<=1.45){ const x=160+L.bearing/1.45*140, sc=L.range==="Out"?.2:clamp(1.9-L.dist*.19,.3,1.25), f=Math.sin(L.aspect), dir=f>=0?1:-1, side=Math.abs(f);
    enemy='<g transform="translate('+x.toFixed(1)+' 88) scale('+(sc*dir*.62).toFixed(2)+' '+(sc*.62).toFixed(2)+')">'+(side<.5?planeEnd(es):planeSide(es,side))+'</g>'; }
  else { const right=L.bearing>0, P=PAL[es]; enemy='<path d="'+(right?'M312 88l-18 -12v24z':'M8 88l18 -12v24z')+'" fill="'+P.wing+'" stroke="'+P.ink+'" stroke-width="2"/><text x="'+(right?300:20)+'" y="116" font-size="11" text-anchor="'+(right?"end":"start")+'" fill="#302d25">ENEMY '+(Math.abs(L.bearing)>2.2?"BEHIND ":"")+(right?"RIGHT":"LEFT")+'</text>'; }
  return '<svg class="airview" id="cockpit" viewBox="0 0 320 190" role="img" aria-label="Cockpit view"><defs><linearGradient id="sk" x2="0" y2="1"><stop offset="0" stop-color="#c9c1a8"/><stop offset="1" stop-color="#8f9a8b"/></linearGradient><pattern id="gr" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".7" fill="#514a3d" opacity=".17"/><path d="M7 9l2-1" stroke="#514a3d" opacity=".12"/></pattern></defs>'+
    '<rect width="320" height="190" fill="url(#sk)"/><path d="M0 112Q48 96 90 112T180 108T320 111V190H0Z" fill="#7d8068"/><path d="M0 138Q50 122 100 140T200 132T320 138V190H0Z" fill="#646b55"/><g fill="#e8ddc3" opacity=".72"><path d="M30 40q14 -10 27 0q9 -9 20 1q10 0 12 8H22q-2 -6 8 -9"/><path d="M215 28q10 -7 19 0q8 -9 17 1q11 -1 13 6H209q0 -5 6 -7"/></g>'+enemy+
    '<path d="M0 190V152Q160 132 320 152V190Z" fill="#28231c"/><path d="M0 152Q160 132 320 152" stroke="#b58a45" stroke-width="3" fill="none"/><circle cx="160" cy="88" r="26" fill="none" stroke="'+(L.inSights?"#ffd400":"#342b21")+'" stroke-width="2" opacity=".9"/><path d="M160 54v14M160 108v14M126 88h14M180 88h14" stroke="#342b21" stroke-width="2" opacity=".7"/>'+
    '<rect width="320" height="190" fill="url(#gr)"/><path d="M0 0H320V190H0Z" fill="none" stroke="#5e513b" stroke-width="8" opacity=".4"/>'+
    '<text x="8" y="16" font-size="11" fill="#302d25">RANGE: '+L.range.toUpperCase()+'</text><text x="312" y="16" font-size="11" text-anchor="end" fill="#302d25">TURN '+v.turn+'</text>'+(L.inSights?'<text x="160" y="176" font-size="13" font-weight="bold" text-anchor="middle" fill="#ffd400">IN YOUR SIGHTS</text>':"")+'</svg>'; }
function mapSvg(v){ const ext=Math.max(6.5,...v.planes.map(p=>Math.abs(p.x)+1.5),...v.planes.map(p=>Math.abs(p.y)*1.4+1.5)), W=ext, H=ext*13/18;
  let h='<svg class="airmap" id="airmap" viewBox="'+(-W)+' '+(-H)+' '+(2*W)+' '+(2*H)+'" role="img" aria-label="Map of the two planes"><defs><pattern id="mg" width="1.2" height="1.2" patternUnits="userSpaceOnUse"><circle cx=".2" cy=".3" r=".04" fill="#514a3d" opacity=".25"/><path d="M.7 .9l.2-.1" stroke="#514a3d" stroke-width=".02" opacity=".2"/></pattern></defs><rect x="'+(-W)+'" y="'+(-H)+'" width="'+(2*W)+'" height="'+(2*H)+'" fill="#c9bf9f"/><rect x="'+(-W)+'" y="'+(-H)+'" width="'+(2*W)+'" height="'+(2*H)+'" fill="url(#mg)"/>';
  [E.RANGE.close,E.RANGE.mid,E.RANGE.long].forEach(r=>{ v.planes.forEach(p=>{ h+='<circle cx="'+p.x.toFixed(2)+'" cy="'+p.y.toFixed(2)+'" r="'+r+'" fill="none" stroke="#5e513b" stroke-width=".04" stroke-dasharray=".25 .25" opacity="'+(r===E.RANGE.long?.35:.2)+'"/>'; }); });
  v.planes.forEach((p,s)=>{ const a=ang(p.h), r=E.RANGE.long, x1=p.x+Math.cos(a-E.SIGHT)*r, y1=p.y+Math.sin(a-E.SIGHT)*r, x2=p.x+Math.cos(a+E.SIGHT)*r, y2=p.y+Math.sin(a+E.SIGHT)*r;
    h+='<path d="M'+p.x.toFixed(2)+' '+p.y.toFixed(2)+'L'+x1.toFixed(2)+' '+y1.toFixed(2)+'A'+r+' '+r+' 0 0 1 '+x2.toFixed(2)+' '+y2.toFixed(2)+'Z" fill="'+COL[s]+'" opacity=".16"/>'; });
  /* top-down biplanes: fuselage, upper and lower wings, tail */
  v.planes.forEach((p,s)=>{ const P=PAL[s]; h+='<g transform="translate('+p.x.toFixed(2)+' '+p.y.toFixed(2)+') rotate('+(p.h*60)+') scale(.021)" stroke="'+P.ink+'" stroke-width="2.4" stroke-linejoin="round"><rect x="-34" y="-9" width="68" height="12" fill="'+P.wing+'"/><rect x="-30" y="5" width="60" height="9" fill="'+P.top+'"/><path d="M-6 -16Q0 -26 6 -16L8 22L-8 22Z" fill="'+P.body+'"/><path d="M-13 28H13L10 22H-10Z" fill="'+P.wing+'"/><circle cx="0" cy="-17" r="3.5" fill="#d2bd8e"/></g>'; });
  return h+'<rect x="'+(-W+.08)+'" y="'+(-H+.08)+'" width="'+(2*W-.16)+'" height="'+(2*H-.16)+'" fill="none" stroke="#5e513b" stroke-width=".16" opacity=".45"/></svg>'; }
const bar=(v,s)=>{ const p=v.planes[s], pct=Math.round(100*p.hp/v.maxhp); return '<div class="hpbar" id="hp'+s+'"><span style="width:'+pct+'%;background:'+COL[s]+'"></span></div><span class="dim">'+(Number.isInteger(p.hp)?p.hp:Math.floor(p.hp)+"½")+" / "+v.maxhp+" hits left</span>"; };
const kills=v=>[0,1].map(s=>esc(v.names[s]||SIDES[s])+": "+v.kills[s]+" kill"+(v.kills[s]===1?"":"s")+(v.kills[s]>=E.ACE_KILLS?" ★ ace":"")).join(" · ");
const KEY='<details class="amkey"><summary>How to play</summary><ul class="dim">'+
  '<li>Each turn both pilots secretly pick a maneuver: a speed (slow, cruise or fast) and a turn (left, straight or right). Fast is farther; sharp turns bend more.</li>'+
  '<li>Both planes move at once. Then any plane with the other inside its gun sights (the circle in the cockpit view) fires: Close range hits for 2, Mid 1, Long ½.</li>'+
  '<li>Tailing: a plane close behind the other, both flying the same way, is tailing. The tailed pilot must pick first, and the tailer sees which way (left, straight or right) before choosing.</li>'+
  '<li>Fly the other plane to zero hits left to win. After 40 turns the plane with more hits left wins. Five kills makes you an ace.</li></ul></details>';
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
const logHtml=(v,n)=>'<ul class="dim airlog" id="airlog">'+v.log.slice(0,n).map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>';
T.tableHtml=v=>v.phase==="waiting"?'<p>'+esc(title())+': a dogfight for two, or one against the computer. Each pilot flies from their own phone.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :'<div class="big">'+mapSvg(v)+'<div class="airhud">'+[0,1].map(s=>'<div class="airpilot"><b style="color:'+COL[s]+'">'+SIDES[s]+'</b> '+esc(v.names[s])+(v.tailer===s?' <span class="tailtag">TAILING</span>':v.tailer===1-s?' <span class="tailtag hit">TAILED</span>':"")+'<br>'+bar(v,s)+'<br><span class="dim">'+(v.phase==="done"?"":v.picked[s]?"locked in":"choosing…")+'</span></div>').join("")+'</div><p class="dim">'+kills(v)+'</p>'+(v.result?'<p id="news">'+esc(v.result)+'</p>':"")+logHtml(v,6)+KEY+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?v.result:"Turn "+v.turn+(v.tailer!==null?": "+SIDES[v.tailer]+" is tailing":"");
const GRID=E.MANEUVERS;
function maneuverGrid(v,me,ui){ const ok=v.can[me]; let h='<div class="mvgrid" id="moves">';
  for(const b of ["Slow","Cruise","Fast"]){ h+='<div class="mvband">'+b+'</div>'; for(const m of GRID.filter(x=>x.band===b)) h+='<button class="mv'+(ui.mv===m.id?" sel":"")+'" id="m_'+m.id+'" '+(ok?'data-mv="'+m.id+'"':"disabled")+'><span class="arrow">'+(m.dir==="L"?(m.turn===-2?"⮢":"↰"):m.dir==="R"?(m.turn===2?"⮣":"↱"):"↑")+'</span>'+esc(m.label)+'</button>'; }
  return h+'</div>'; }
T.phoneHtml=(v,id,ui)=>{ const here=v.seatsHere.some(s=>s.id===id), me=v.ids?v.ids.indexOf(id):-1;
  if(v.phase==="waiting") return head(esc(title()))+'<p class="dim">Sit in the cockpit and shoot the other pilot down.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the dogfight</button>':'<p>The table is full.</p>')+KEY;
  if(me<0) return head("Watching")+mapSvg(v)+'<p class="dim">'+kills(v)+'</p>'+KEY;
  if(ui.tn!==v.turn){ ui.tn=v.turn; ui.mv=null; } if(v.picked[me]) ui.mv=null;
  if(v.phase==="done") return head(v.winner===-1?"A draw":v.winner===me?"You win!":"You lose")+cockpit(v,me)+bar(v,me)+'<p id="news">'+esc(v.result)+'</p><p class="dim">'+kills(v)+'</p><button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Fly again</button>'+KEY;
  const tl=v.tailer, mine=v.can[me]; let msg;
  if(v.picked[me]) msg="Locked in. Waiting for "+esc(v.names[1-me])+"…";
  else if(tl===me&&!mine) msg="You are on their tail! Waiting for them to declare a direction…";
  else if(tl===me) msg="You are TAILING. They are going "+E.DIRNAME[v.declared]+". Choose your maneuver.";
  else if(tl===1-me) msg="You are TAILED. Pick first: your direction will be shown to them.";
  else msg="Choose your maneuver.";
  const sel=mine&&ui.mv&&E.byId(ui.mv)?ui.mv:null;
  return head(msg)+cockpit(v,me)+'<div class="airhp">'+bar(v,me)+' <span class="dim">enemy:</span> '+bar(v,1-me)+'</div>'+maneuverGrid(v,me,{mv:sel})+
    '<button id="fly" class="wide" '+(sel&&mine?cmd({a:"fly",m:sel,n:v.n}):"disabled")+'>'+(sel?"Fly: "+esc(E.byId(sel).label):"Pick a maneuver")+'</button>'+logHtml(v,3)+
    '<button id="resign" class="plain" data-confirm="Bail out and give up this fight?" '+cmd({a:"resign",n:v.n})+'>Bail out</button>'+KEY; };
T.tap=(d,ui)=>{ if(d.mv) ui.mv=ui.mv===d.mv?null:d.mv; };
T.hasHelp=true; T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>900; T.bot=t=>G.think(t.game,rnd);
T.newGame=old=>old&&old.v===1&&old.planes&&old.kills?old:G.newGame();
T.options=[{key:"level",label:"Computer pilot",choices:[["1","Easy"],["2","Normal"],["3","Strong"]]},{key:"side",label:"You fly (against the computer)",choices:[["0","Allied (blue)"],["1","Imperial (red)"]]}];
G.table=T;
(root.Games=root.Games||{}).aces=G;
})(typeof window!=="undefined"?window:globalThis);
