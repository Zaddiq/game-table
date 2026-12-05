"use strict";
/* Star Patrol on the phone: tap a square, then tap a command. Anyone at the table may give orders, as a bridge crew. */
(function(root){
const G=root.Games.patrol;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const rnd=n=>root.Cards.randInt(n);
function command(t,id,c,people){
  const g=t.game; if(c.n!==g.n||!people.some(p=>p.id===id)) return false;
  if(c.a==="start") return g.phase!=="playing"&&G.start(g,rnd);
  if(c.a==="level"){ if(g.phase==="playing"||!G.LEVELS[c.v]) return false; g.opts.level=c.v; g.n++; return true; }
  return G.act(g,c,rnd);
}
const main={label:t=>t.game.phase==="done"?"New mission":"Start the mission",quiet:true,onPhone:()=>true,
  can:(t,people)=>t.game.phase!=="playing"&&people.length>0,run:t=>G.start(t.game,rnd),auto:()=>false};
const NAMES={E:"your ship",K:"Korsair",C:"Commander",R:"Revenant",B:"starbase",P:"planet","*":"star","@":"black hole"};
/* only what the captain knows goes out: the chart as scanned, and the quadrant around the ship */
function view(t,people){
  const g=t.game, seats=people.map(p=>({id:p.id,name:p.name}));
  if(g.phase==="waiting") return {game:"patrol",n:g.n,phase:g.phase,level:g.opts.level,seats,turn:null};
  const objs={}; for(const i in g.objs) objs[i]=g.objs[i].t;
  return {game:"patrol",n:g.n,phase:g.phase,level:g.opts.level,seats,turn:null,at:g.at,sec:g.sec,objs,chart:g.chart,date:g.date,limit:g.limit,
    energy:Math.max(0,g.energy),shields:g.shields,torps:g.torps,left:G.left(g),total:g.total,hurt:Object.keys(g.hurt),siege:g.siege,log:g.log,won:!!g.won,fx:g.fx,
    bays:{base:G.beside(g,"B")!==undefined,planet:G.beside(g,"P")!==undefined&&g.quads[g.at].crystals},warp:g.quads.map((q,i)=>G.warpCost(g,i))};
}
const day=v=>(Math.round((v.limit-v.date)*10)/10);
function sector(v,ui,live){
  let h='<div class="sector">';
  for(let i=0;i<100;i++){ const t=v.hurt.includes("srs")&&Math.abs(i%10-v.sec%10)+Math.abs((i/10|0)-(v.sec/10|0))>2?undefined:v.objs[i];
    h+='<button id="s'+i+'" class="sq'+(t?" t"+({"*":"star","@":"hole"}[t]||t):"")+(ui.sec===i?" sel":"")+'" aria-label="sector '+G.sname(i)+(t?" "+NAMES[t]:"")+'" '+(live?'data-sec="'+i+'"':"disabled")+'>'+(t==="*"?"✦":t==="@"?"●":t||"·")+'</button>'; }
  return h+'</div>';
}
function chart(v,ui,live){
  let h='<div class="chart">';
  for(let i=0;i<64;i++){ const c=v.chart[i];
    h+='<button id="q'+i+'" class="qd'+(i===v.at?" here":"")+(ui.quad===i?" sel":"")+(c&&c[0]?" bad":"")+(c&&c[1]?" base":"")+(v.siege&&v.siege.at===i?" siege":"")+'" aria-label="quadrant '+G.qname(i)+'" '+(live?'data-quad="'+i+'"':"disabled")+'>'+(c?""+c[0]+c[1]+c[2]:"···")+'</button>'; }
  return h+'</div>';
}
const stats=v=>'<div class="stats"><span><small>Energy</small><b id="energy">'+v.energy+'</b></span><span><small>Shields</small><b id="shields">'+v.shields+'</b></span><span><small>Torps</small><b id="torps">'+v.torps+'</b></span><span><small>Raiders</small><b id="left">'+v.left+'</b></span><span><small>Days</small><b id="days">'+day(v)+'</b></span></div>';
const logbox=(v,k)=>'<div class="log" id="log" role="status">'+v.log.slice(-k).map(l=>"<div>"+esc(l)+"</div>").join("")+'</div>';
function levels(v,here){ return '<div class="levels">'+Object.keys(G.LEVELS).map(k=>'<button id="level'+k+'" class="'+(+v.level===+k?"":"plain")+'" '+(here?cmd({a:"level",v:+k,n:v.n}):"disabled")+'>'+G.LEVELS[k].name+'</button>').join("")+'</div>'; }
const HELP='<details class="help"><summary>How to play</summary><p>Tap a square, then Move or Torpedo. Beams hit every raider here. Open the Chart, tap a quadrant, then Warp.</p><p>E you · K Korsair · C Commander · R Revenant (never shows on the chart) · B starbase · P planet · ✦ star · ● black hole.</p><p>Chart numbers: raiders, starbases, stars. Move next to B and Dock to refit, or next to P and Mine for energy. Shields soak up hits; warping costs more with shields up.</p></details>';
function phoneHtml(v,id,ui){
  const here=v.seats.some(s=>s.id===id);
  if(v.phase==="waiting") return '<div class="patrol"><h1 id="status">Star Patrol</h1><p>Hunt down every raider before time runs out.</p>'+levels(v,here)+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the mission</button>':"")+HELP+'</div>';
  const live=here&&v.phase==="playing";
  if(ui.at!==v.at){ ui.at=v.at; ui.sec=null; ui.quad=null; ui.map=false; ui.menu=null; }
  let h='<div class="patrol">'+stats(v);
  if(v.phase==="done") return h+'<h1 id="status">'+(v.won?"Mission complete":"Mission over")+'</h1>'+logbox(v,5)+levels(v,here)+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>New mission</button>':"")+'</div>';
  h+='<p class="where">'+(ui.map?"Galaxy chart":"Quadrant "+G.qname(v.at))+(v.hurt.length?' · <b>damaged: '+v.hurt.map(s=>G.SYS[s].toLowerCase()).join(", ")+'</b>':"")+'</p>'+(ui.map?chart(v,ui,live):sector(v,ui,live));
  h+=logbox(v,2);
  const b=(id2,label,on,x)=>'<button id="'+id2+'" class="'+(x||"")+'" '+(live&&on?on:"disabled")+'>'+label+'</button>';
  const n=v.n;
  if(ui.menu==="beam") h+='<div class="cmds">'+[200,500,1000,2000].map(e=>b("beam"+e,e,v.energy>e&&cmd({a:"beam",e,n}))).join("")+'</div>';
  else if(ui.menu==="shields") h+='<div class="cmds two">'+b("up","Raise 500",cmd({a:"shields",d:500,n}))+b("down","Lower 500",cmd({a:"shields",d:-500,n}))+'</div>';
  else if(ui.map){ const q=ui.quad; h+='<div class="cmds one">'+b("warp",q===null||q===v.at?"Tap a quadrant":"Warp to "+G.qname(q)+" ("+v.warp[q]+" energy)",q!==null&&q!==v.at&&cmd({a:"warp",to:q,n}))+'</div>'; }
  else { const s=ui.sec, t=s!==null&&s!==v.sec; h+='<div class="cmds two">'+b("move",t?"Move to "+G.sname(s):"Move",t&&cmd({a:"move",to:s,n}))+b("torp",t?"Torpedo "+G.sname(s):"Torpedo",t&&v.torps>0&&cmd({a:"torp",to:s,n}))+'</div>'; }
  h+='<div class="cmds">'+b("beams",ui.menu==="beam"?"Back":"Beams",'data-menu="beam"',"plain")+b("shieldmenu",ui.menu==="shields"?"Back":"Shields",'data-menu="shields"',"plain")+
    b("map",ui.map?"Sector":"Chart",'data-map="1"',"plain")+b("scan","Scan",cmd({a:"scan",n}),"plain")+'</div><div class="cmds three">'+
    b("dock","Dock",v.bays.base&&cmd({a:"dock",n}),"plain")+b("mine","Mine",v.bays.planet&&cmd({a:"mine",n}),"plain")+b("rest","Rest a day",cmd({a:"rest",n}),"plain")+'</div>';
  return h+HELP+'</div>';
}
function tap(d,ui){
  if(d.sec!==undefined) ui.sec=+d.sec;
  else if(d.quad!==undefined) ui.quad=+d.quad;
  else if(d.menu) ui.menu=ui.menu===d.menu?null:d.menu;
  else if(d.map){ ui.map=!ui.map; ui.menu=null; }
  root.Sfx.play("key");
}
function drawn(v,id,ui){
  const s=v.fx?v.fx.s:0;
  if(ui.pfx!==undefined&&s&&s!==ui.pfx) [...new Set(v.fx.k)].forEach(root.Sfx.play);
  ui.pfx=s;
}
function tableHtml(v){
  if(v.phase==="waiting") return '<p>Join on a phone to take command. Everyone who joins is on the bridge crew.</p>';
  return '<div class="patrol big">'+stats(v)+'<div class="both">'+sector(v,{},false)+chart(v,{},false)+'</div>'+logbox(v,5)+'</div>';
}
G.table={newGame:old=>old&&old.v===1&&old.opts?old:G.newGame(),command,main,skip:null,view,tableHtml,status:()=>"",phoneHtml,tap,drawn,autoLabel:null,next:"mission",
  options:[{key:"level",label:"Rank",choices:[["1","Cadet"],["2","Captain"],["3","Admiral"]]}],leave:()=>true};
})(typeof window!=="undefined"?window:globalThis);
