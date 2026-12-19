"use strict";
/* Aces Over Europe: a two-pilot dogfight on a hex grid. Rules are in hex.js, the computer pilots in pilot.js, pages and pictures in art.js.
   This file is the table, the phones and the order of play: both pilots pick in secret (the tailed pilot first when there is a tail), the planes move, shots are resolved,
   and each phone shows its pilot's middle page for a moment and then the final page. */
(function(root){
const H=root.AirHex||require("./hex.js"), PL=root.AirPilot||require("./pilot.js"), SIDES=["Allied","Imperial"];
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const G={id:"aces",name:"Aces Over Europe",maxPlayers:2,SIDES,isCpu};
G.newGame=()=>({v:2,n:0,phase:"waiting",opts:{level:"1",side:"0"},seats:[null,null],names:["",""],planes:H.start(),prev:null,turn:1,sel:[null,null],lastMv:[null,null],tailer:null,declared:null,log:[],last:null,kills:[0,0],killIds:null,winner:null,result:null});
G.start=(g,people)=>{ if(g.phase==="playing"||!people.length) return false; const h=people.slice(0,2), white=+g.opts.side===1;
  if(h.length===2){ g.seats=[h[0].id,h[1].id]; g.names=[h[0].name,h[1].name]; } else { g.seats=white?["cpu1",h[0].id]:[h[0].id,"cpu1"]; g.names=white?["Computer",h[0].name]:[h[0].name,"Computer"]; }
  const key=g.seats.join("|"); if(g.killIds!==key){ g.killIds=key; g.kills=[0,0]; }
  Object.assign(g,{phase:"playing",planes:H.start(),prev:null,turn:1,sel:[null,null],lastMv:[null,null],tailer:null,declared:null,log:["Two pilots sight each other over the lines. Close in."],last:null,winner:null,result:null,n:g.n+1}); return true; };
G.canPick=(g,s)=>g.phase==="playing"&&g.sel[s]===null&&(g.tailer===null||s!==g.tailer||g.sel[1-g.tailer]!==null);
/* the Immelmann needs speed: not right after a slow turn or a loop */
G.noImm=(g,s)=>{ const l=H.byId((g.lastMv||[])[s]); return !!l&&l.speed<2; };
G.pick=(g,s,id)=>{ const m=H.byId(id); if(!m||!G.canPick(g,s)) return false; if(id==="imm"&&G.noImm(g,s)) return false; g.sel[s]=id; if(g.tailer!==null&&s===1-g.tailer) g.declared=m.dir;
  if(g.sel[0]!==null&&g.sel[1]!==null) resolve(g); g.n++; return true; };
const RN={short:"short range",medium:"medium range",long:"long range"};
function resolve(g){ const ma=H.byId(g.sel[0]), mb=H.byId(g.sel[1]), prev=g.planes, r=H.turn(prev,ma,mb); g.prev=prev; g.planes=r.planes; const bits=[];
  [0,1].forEach(s=>{ if(r.hits[s]) bits.push(SIDES[s]+" hits "+SIDES[1-s]+" at "+RN[r.hits[s].range]+" ("+r.hits[s].damage+")."); });
  if(r.passed&&!bits.length) bits.push("The planes fly past each other.");
  g.last={turn:g.turn,moves:[ma.id,mb.id],hits:r.hits,passed:r.passed};
  g.log.unshift("Turn "+g.turn+": Allied "+ma.label.toLowerCase()+", Imperial "+mb.label.toLowerCase()+". "+(bits.join(" ")||"No shots.")); g.log=g.log.slice(0,10);
  g.lastMv=[ma.id,mb.id]; g.sel=[null,null]; g.declared=null; g.turn++; g.tailer=H.tailer(g.planes[0],g.planes[1]);
  const d0=g.planes[0].hp<=0, d1=g.planes[1].hp<=0;
  if(d0||d1){ g.phase="done"; if(d0&&d1){ g.winner=-1; g.result="Both aircraft go down together."; } else { g.winner=d1?0:1; g.kills[g.winner]++; g.result=SIDES[g.winner]+" ("+g.names[g.winner]+") shoots down the "+SIDES[1-g.winner]+" plane."+(g.kills[g.winner]===H.ACE_KILLS?" That is "+H.ACE_KILLS+" kills: an ace!":""); } }
  else if(g.turn>H.TURN_LIMIT){ g.phase="done"; const a=g.planes[0].hp, b=g.planes[1].hp; g.winner=a===b?-1:a>b?0:1; g.result=a===b?"Out of fuel: both pilots break off. A draw.":"Out of fuel: "+SIDES[g.winner]+" ("+g.names[g.winner]+") wins on damage."; } }
G.resign=(g,s)=>{ if(g.phase!=="playing") return false; g.phase="done"; g.winner=1-s; g.result=SIDES[s]+" pilot bails out. "+SIDES[1-s]+" wins."; g.n++; return true; };
G.takeOver=(g,s)=>{ if(isCpu(g.seats[s])||g.phase!=="playing") return false; g.seats[s]="cpu1"; g.names[s]+=" (computer)"; g.n++; return true; };
G.think=(g,rnd)=>{ if(g.phase!=="playing") return false; for(const s of [0,1]){ if(!isCpu(g.seats[s])||!G.canPick(g,s)) continue;
    const known=g.tailer===s?g.declared:null; let m=PL.choose(g.planes,s,+g.opts.level||2,rnd,known); if(m.id==="imm"&&G.noImm(g,s)) m=H.byId("c_s"); return G.pick(g,s,m.id); } return false; };

/* ---------------- screens ---------------- */
if(!root.document){ (root.Games=root.Games||{}).aces=G; return; }
const AR=root.AirArt, esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o).replace(/'/g,"&#39;")+"'";
const title=()=>{ try{ const t=root.Theme&&root.Theme.get&&root.Theme.get("aces"); return t&&t.title?t.title:"Aces Over Europe"; }catch(e){ return "Aces Over Europe"; } };
const T={}, rnd=n=>root.Cards.randInt(n), seats=p=>p.slice(0,2);
if(AR&&AR.load){ try{ AR.load(new URL("packs/air/img/",root.location.href).href.replace(/\/packs\/air\/img\/$/,"/packs/air/img/")); }catch(e){} }
T.command=(t,id,c,people)=>{ const g=t.game; if(!seats(people).some(p=>p.id===id)) return false;
  if(c.a==="start") return c.n===g.n&&G.start(g,seats(people));
  const s=g.seats.indexOf(id); if(s<0||c.n!==g.n) return false;
  if(c.a==="fly") return G.pick(g,s,c.m); if(c.a==="resign") return G.resign(g,s); return false; };
T.main={label:t=>t.game.phase==="done"?"Fly again":"Start the dogfight",quiet:true,onPhone:()=>true,can:(t,people)=>(t.game.phase==="waiting"||t.game.phase==="done")&&people.length>0,run:(t,people)=>G.start(t.game,seats(people)),auto:()=>false};
T.skip={label:"Let the computer fly this seat",confirm:"Hand this plane to the computer?",can:t=>t.game.phase==="playing"&&t.game.seats.some(id=>!isCpu(id)),run:t=>{ const g=t.game, s=[0,1].find(k=>!isCpu(g.seats[k])&&G.canPick(g,k)); return G.takeOver(g,s!==undefined?s:[0,1].find(k=>!isCpu(g.seats[k]))); }};
T.view=(t,people)=>{ const g=t.game; return {game:"aces",n:g.n,phase:g.phase,planes:g.planes,prev:g.prev,last:g.last,hp:H.HP,turn:g.turn,picked:g.sel.map(x=>x!==null),noimm:[G.noImm(g,0),G.noImm(g,1)],tailer:g.tailer,declared:g.declared,log:g.log,kills:g.kills,winner:g.winner,result:g.result,
  names:g.names,ids:g.seats,can:[G.canPick(g,0),G.canPick(g,1)],seatsHere:seats(people).map(p=>({id:p.id,name:p.name}))}; };
const bar=(v,s)=>{ const p=v.planes[s], pct=Math.round(100*p.hp/v.hp); return '<div class="hpbar" id="hp'+s+'"><span style="width:'+pct+'%;background:'+AR.COL[s]+'"></span></div><span class="dim">'+(Number.isInteger(p.hp)?p.hp:Math.floor(p.hp)+"½")+" / "+v.hp+"</span>"; };
const kills=v=>[0,1].map(s=>esc(v.names[s]||SIDES[s])+": "+v.kills[s]+" kill"+(v.kills[s]===1?"":"s")+(v.kills[s]>=H.ACE_KILLS?" ★ ace":"")).join(" · ");
const KEY='<details class="amkey"><summary>How to play</summary><ul class="dim">'+
  '<li>Each turn both pilots secretly pick a maneuver (the number under it is the page you turn to), then the planes move at once. You turn first, then fly 1, 2 or 3 hexes.</li>'+
  '<li>You see the hex ahead and the two beside it, and straight ahead at 2 and 3 hexes. Behind you only an indicator shows (rear-left, rear-right, on your tail). Beyond 3 hexes you lose sight.</li>'+
  '<li>Anyone with the other in sight at the end of the turn fires: medium range (next to you) 2, long range (2 hexes) 1. Very long range (3 hexes) is out of range, no shots. In the same hex (short range) it is 3, but only for a pilot who had the other in sight at the start of the turn.</li>'+
  '<li>Tailing: a plane close behind the other and flying the same way. The tailed pilot picks first and the tailer is told the direction.</li><li>Six hits knock a plane down. After 40 turns the plane with more hits left wins. Five kills makes you an ace.</li></ul></details>';
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
const logHtml=(v,n)=>'<ul class="dim airlog" id="airlog">'+v.log.slice(0,n).map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>';
T.tableHtml=v=>v.phase==="waiting"?'<p>'+esc(title())+': a dogfight for two, or one against the computer. Each pilot flies from their own phone.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :'<div class="big">'+AR.hexMap(v.planes)+'<div class="airhud">'+[0,1].map(s=>'<div class="airpilot"><b style="color:'+AR.COL[s]+'">'+SIDES[s]+'</b> '+esc(v.names[s])+(v.tailer===s?' <span class="tailtag">TAILING</span>':v.tailer===1-s?' <span class="tailtag hit">TAILED</span>':"")+'<br>'+bar(v,s)+'<br><span class="dim">'+(v.phase==="done"?"":v.picked[s]?"locked in":"choosing…")+'</span></div>').join("")+'</div><p class="dim">'+kills(v)+'</p>'+(v.result?'<p id="news">'+esc(v.result)+'</p>':"")+logHtml(v,6)+KEY+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?v.result:"Turn "+v.turn+(v.tailer!==null?": "+SIDES[v.tailer]+" is tailing":"");
/* a book page: frame, badge, cockpit picture and a caption */
function page(me,seat,you,no,opt){ const z=H.zone(me,you); return '<div class="pgframe'+(opt.cls?" "+opt.cls:"")+'"'+(opt.style?' style="'+opt.style+'"':"")+'><div class="pgban pgtop">'+esc(opt.top)+'</div><div class="pgbadge"><small>PAGE</small><b>'+no+'</b></div>'+AR.cockpit(me,you,seat,{fire:opt.fire,hit:opt.hit,tail:opt.tail,id:opt.id})+(opt.extra||"")+'<div class="pgban pgbot">'+esc(opt.cap||AR.zoneText(z,opt.tail))+'</div></div>'; }
function pageStack(v,seat,ui){ const mp=v.planes[seat], yp=v.planes[1-seat], top=title().toUpperCase()+" • "+SIDES[seat].toUpperCase()+" SQUADRON", z=H.zone(mp,yp), tail=v.tailer===1-seat;
  const base=page(mp,seat,yp,AR.finalNo(z,false,false),{top,id:"cockpit",tail,cls:"pgbase"});
  if(!v.last||v.turn<2) return '<div class="pgstack">'+base+'</div>';
  if(ui.rt!==v.turn){ ui.rt=v.turn; ui.t0=Date.now(); } const el=Date.now()-ui.t0, MID=1500, RES=4300; let layers="";
  const L=v.last, fire=!!L.hits[seat], hit=!!L.hits[1-seat], myMove=H.byId(L.moves[seat]), mi=H.MANEUVERS.indexOf(myMove);
  if(el<RES){ const zr=H.zone(mp,yp); layers+=page(mp,seat,yp,AR.finalNo(zr,fire,hit),{top,id:"cres",tail,fire,hit,cls:"pglayer pgres",style:"animation-delay:"+(RES-el)+"ms",cap:(fire&&hit?"EXCHANGE OF FIRE":fire?"YOUR GUNS FIND THEM":hit?"YOU ARE HIT!":AR.zoneText(zr,tail))}); }
  if(el<MID&&v.prev){ const pm=v.prev[seat], py=v.prev[1-seat], zp=H.zone(pm,py); layers+=page(pm,seat,py,AR.midNo(zp,mi),{top,id:"cmid",cls:"pglayer pgmid",style:"animation-delay:"+(MID-el)+"ms",cap:"YOU FLY: "+myMove.label.toUpperCase(),extra:'<div class="pgchose">'+AR.icon(myMove.id)+'</div>'}); }
  return '<div class="pgstack">'+base+layers+'</div>'; }
function matrix(v,me,sel){ const z=H.zone(v.planes[me],v.planes[1-me]), ok=v.can[me]; let h='<div class="mvgrid" id="moves">';
  const cell=m=>{ const mi=H.MANEUVERS.indexOf(m); return '<button class="mv'+(sel===m.id?" sel":"")+'" id="m_'+m.id+'" '+(ok&&!(m.id==="imm"&&v.noimm&&v.noimm[me])?'data-mv="'+m.id+'"':"disabled")+'>'+AR.icon(m.id)+'<span>'+esc(m.label)+(m.id==="imm"?'<br><small>needs speed</small>':'')+'</span><i class="pgn">p.'+AR.midNo(z,mi)+'</i></button>'; };
  for(const b of ["Slow","Cruise","Fast"]){ h+='<div class="mvband">'+b+'</div>'; for(const m of H.MANEUVERS.filter(x=>x.band===b)) h+=cell(m); }
  h+='<div class="mvband">Special</div>'; for(const m of H.MANEUVERS.filter(x=>x.band==="Special")) h+=cell(m); return h+'</div>'; }
T.phoneHtml=(v,id,ui)=>{ const here=v.seatsHere.some(s=>s.id===id), me=v.ids?v.ids.indexOf(id):-1;
  if(v.phase==="waiting") return head(esc(title()))+'<p class="dim">Sit in the cockpit and shoot the other pilot down.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the dogfight</button>':'<p>The table is full.</p>')+KEY;
  if(me<0) return head("Watching")+AR.hexMap(v.planes)+'<p class="dim">'+kills(v)+'</p>'+KEY;
  if(ui.tn!==v.turn){ ui.tn=v.turn; ui.mv=null; } if(v.picked[me]) ui.mv=null;
  if(v.phase==="done") return head(v.winner===-1?"A draw":v.winner===me?"You win!":"You lose")+pageStack(v,me,ui)+bar(v,me)+'<p id="news">'+esc(v.result)+'</p><p class="dim">'+kills(v)+'</p><button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Fly again</button>'+KEY;
  const tl=v.tailer, mine=v.can[me]; let msg;
  if(v.picked[me]) msg="Locked in. Waiting for "+esc(v.names[1-me])+"…";
  else if(tl===me&&!mine) msg="You are on their tail! Waiting for them to declare a direction…";
  else if(tl===me) msg="You are TAILING. They are going "+H.DIRNAME[v.declared]+". Choose your maneuver.";
  else if(tl===1-me) msg="You are TAILED. Pick first: your direction will be shown to them.";
  else msg="Choose your maneuver.";
  const sel=mine&&ui.mv&&H.byId(ui.mv)?ui.mv:null;
  return head(msg)+pageStack(v,me,ui)+'<div class="airhp">'+bar(v,me)+' <span class="dim">enemy:</span> '+bar(v,1-me)+'</div>'+matrix(v,me,sel)+
    '<button id="fly" class="wide" '+(sel&&mine?cmd({a:"fly",m:sel,n:v.n}):"disabled")+'>'+(sel?"Fly: "+esc(H.byId(sel).label):"Pick a maneuver")+'</button>'+logHtml(v,3)+
    '<button id="resign" class="plain" data-confirm="Bail out and give up this fight?" '+cmd({a:"resign",n:v.n})+'>Bail out</button>'+KEY; };
T.tap=(d,ui)=>{ if(d.mv) ui.mv=ui.mv===d.mv?null:d.mv; };
T.hasHelp=true; T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>900; T.bot=t=>G.think(t.game,rnd);
T.newGame=old=>old&&old.v===2&&old.planes&&old.kills?old:G.newGame();
T.options=[{key:"level",label:"Computer pilot",choices:[["1","Easy"],["2","Normal"],["3","Enemy ace"]]},{key:"side",label:"You fly (against the computer)",choices:[["0","Allied (blue)"],["1","Imperial (red)"]]}];
G.table=T;
(root.Games=root.Games||{}).aces=G;
})(typeof window!=="undefined"?window:globalThis);
