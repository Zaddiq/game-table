"use strict";
/* Pioneer Wagon: a journey game. Together (one shared wagon) or Race (a wagon each, computers fill empty ones). The rules are in engine.js. */
(function(root){
const E=root.TrailEngine, G={id:"trail",name:"Pioneer Wagon",maxPlayers:4}; (root.Games=root.Games||{}).trail=G;
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const cmd=o=>"data-cmd='"+JSON.stringify(o).replace(/'/g,"&#39;")+"'";
const money=x=>"$"+(Math.round(x*100)/100).toFixed(x%1?2:0);
G.start=(g,people)=>{ if(g.stage==="play"||!people.length) return false; const o=g.opts, race=String(o.mode)==="1"; let cpus=+o.cpus||0; if(race&&people.length===1&&cpus<1) cpus=1;
  g.e=E.newGame({mode:race?"race":"together",cpus,driver:+o.driver||2},people.slice(0,4)); g.stage="play"; g.msg=""; g.last=[]; g.n++; return true; };
const mine=(g,id)=>g.e&&g.e.wagons.find(w=>w.owners&&w.owners.includes(id));
const resolve=g=>{ const e=g.e; if(E.needsOrder(e).length) return; E.cpuOrders(e,Math.random); E.step(e,Math.random); g.last=[].concat(e.log,...e.wagons.map(w=>w.log.map(x=>(e.wagons.length>1?w.name+": ":"")+x))); if(e.over) g.stage="done"; };
const T={};
T.command=(t,id,c,people)=>{ const g=t.game; g.msg="";
  if(c.a==="start") return c.n===g.n&&people.some(p=>p.id===id)&&G.start(g,people);
  if(c.a==="again"){ if(g.stage!=="done") return false; g.stage="waiting"; g.n++; return true; }
  if(g.stage!=="play"||!g.e) return false; const e=g.e, w=mine(g,id); if(!w) return false; let r;
  if(c.a==="trade"&&c.t){ r={ok:E.setTrade(e,w.id,c.t)}; }
  else if(c.a==="buy") r=E.buy(e,w.id,c.i,+c.q||1); else if(c.a==="sell") r=E.sell(e,w.id,c.i,+c.q||1);
  else if(c.a==="hunt") r=E.hunt(e,w.id,Math.random); else if(c.a==="fish") r=E.fish(e,w.id,Math.random); else if(c.a==="shoot") r=E.shoot(e,w.id,+c.c,Math.random); else if(c.a==="stophunt") r=E.stopHunt(e,w.id); else if(c.a==="trade"&&c.y!==undefined) r=E.trade(e,w.id,!!c.y);
  else if(c.a==="ready"){ if(c.n!==g.n) return false; r=E.ready(e,w.id); }
  else if(c.a==="order"){ if(c.n!==g.n) return false; r=E.order(e,w.id,{pace:c.pace,rations:c.rations,cross:c.cross}); if(r.ok){ resolve(g); } }
  else return false;
  if(r&&r.error) w.msg=r.error; else w.msg=""; g.n++; return true; };
T.main={label:t=>t.game.stage==="done"?"New game":"Start the trip",quiet:true,onPhone:()=>true,can:(t,people)=>t.game.stage!=="play"&&people.length>0,run:(t,people)=>{ if(t.game.stage==="done") t.game.stage="waiting"; return G.start(t.game,people); },auto:()=>false};
T.skip=null;
const wview=(w,e)=>{ const l=E.landmarkAt(w), nx=E.nextLandmark(w); return {id:w.id,name:w.name,cpu:!!w.cpu,miles:w.miles,food:w.food,oxen:w.oxen,clothes:w.clothes,parts:w.parts,medicine:w.medicine,ammo:w.ammo,offer:w.offer,canHunt:E.canHunt(e,w),canFish:E.canFish(e,w),hunt:w.hunt?{kind:w.hunt.kind,shots:w.hunt.shots,got:w.hunt.got,field:w.hunt.field.map(a=>({c:a.c,k:a.k})),msg:w.hunt.msg}:null,huntMsg:w.huntMsg||"",cash:Math.round(w.cash*100)/100,pace:w.pace,rations:w.rations,trade:w.trade,ready:w.ready,
  ordered:!!(w.orders&&w.orders.done),arrived:w.arrived,failed:w.failed,party:w.party.map(p=>({name:p.name,hp:Math.max(0,p.hp),ill:p.ill})),at:l?l.n:null,here:l?l.t:null,river:E.atRiver(w),depth:w.depth||(l&&l.d)||0,shop:E.canShop(w),
  next:nx?{n:nx.n,d:nx.m-w.miles}:null,log:w.log||[],score:w.score||0,msg:w.msg||"",owners:w.owners||[],shopOk:E.shopOk(w),prices:Object.fromEntries(Object.keys(E.ITEMS).map(k=>[k,E.price(w,k)]))}; };
T.view=(t,people)=>{ const g=t.game, e=g.e; return {game:"trail",n:g.n,stage:g.stage,seatsHere:people.slice(0,4).map(p=>({id:p.id,name:p.name})),opts:g.opts,
  mode:e?e.mode:String(g.opts.mode)==="1"?"race":"together",phase:e?e.phase:"waiting",turn:e?e.turn:0,weather:e?e.weather:"clear",day:e?e.turn*E.DAYS:0,last:g.last||[],
  wagons:e?e.wagons.map(w=>wview(w,e)):[],rank:e?e.rank:[],winner:e&&e.winnerId||null,over:!!(e&&e.over),waiting:e?E.needsOrder(e):[]}; };
T.privateView=()=>({});
const bar=(w)=>'<div class="tbar"><div class="tfill" style="width:'+Math.round(100*w.miles/E.MILES)+'%"></div></div>';
const LM=E.LANDMARKS;
const partyHtml=w=>'<ul class="tparty">'+w.party.map(p=>'<li class="'+(p.hp<=0?"dead":p.hp<40?"low":"")+'"><b>'+esc(p.name)+'</b> '+(p.hp<=0?"died":p.hp+" health"+(p.ill?", "+esc(p.ill):""))+'</li>').join("")+'</ul>';
const supplies=w=>'<p class="tsup" id="supplies">Food '+w.food+' lb · Oxen '+w.oxen+' · Clothes '+w.clothes+' · Parts '+w.parts+' · Medicine '+w.medicine+' · Ammo '+w.ammo+' · Cash '+money(w.cash)+'</p>';
const head=h=>'<h1 id="status" role="status" class="tight">'+h+'</h1>';
const ITEMS=[["oxen","Oxen (pull the wagon)"],["food","Food, 100 lb"],["clothes","Clothes (one set each)"],["parts","Spare wagon parts"],["medicine","Medicine"],["ammo","Ammunition, 10 shots"]];
const shopHtml=(v,w,open)=>'<div class="tshop" id="shop">'+ITEMS.map(([k,l])=>'<div class="tr"><span>'+l+'<br><i>'+money(w.prices[k])+' each · you have '+(k==="food"?w.food:w[k])+'</i></span><span><button '+cmd({a:"sell",i:k,q:1})+'>−</button><button '+cmd({a:"buy",i:k,q:1})+'>+</button></span></div>').join("")+'</div>';
const standings=v=>v.wagons.length>1?'<div class="tstand">'+v.wagons.map(w=>'<div><span>'+esc(w.name)+(w.arrived?" ✓":w.failed?" ✗":"")+'</span>'+bar(w)+'</div>').join("")+'</div>':"";
T.tableHtml=v=>{ if(v.stage==="waiting") return '<p>Pioneer Wagon: cross the country with your wagon, 2,000 miles to Green Valley. Pick supplies, pace and rations, ford the rivers and keep your party alive. Race mode: a wagon each.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>';
  return '<div class="big"><p>Day <b>'+v.day+'</b> · Weather: <b>'+v.weather+'</b>'+(v.phase==="shop"?" · Outfitting at Riverbend":"")+'</p>'+
   v.wagons.map(w=>'<div class="twagon"><b>'+esc(w.name)+'</b> '+(w.arrived?"arrived!":w.failed?"did not make it":(w.at?"at "+esc(w.at):w.miles+" miles"))+(v.phase==="trail"&&!w.arrived&&!w.failed&&!w.cpu?(w.ordered?" · ready":" · deciding…"):"")+bar(w)+'<div class="dim">'+w.party.filter(p=>p.hp>0).length+' alive · food '+w.food+' lb · oxen '+w.oxen+'</div></div>').join("")+
   '<ul class="wlog">'+v.last.slice(0,8).map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>'+(v.over?'<h2 id="winner">'+(v.winner?esc((v.wagons.find(x=>x.id===v.winner)||{}).name)+" wins":"Trip over")+'</h2><ul>'+v.wagons.slice().sort((a,b)=>b.score-a.score).map(w=>'<li>'+esc(w.name)+': '+w.score+(w.arrived?"":" (did not arrive)")+'</li>').join("")+'</ul>':"")+'</div>'; };
T.status=(t,v)=>v.stage==="waiting"?"":v.over?"Trip over":"Day "+v.day;
T.phoneHtml=(v,id,ui,own)=>{
  const here=v.seatsHere.some(s=>s.id===id), w=v.wagons.find(x=>x.owners.includes(id));
  if(v.stage==="waiting") return head("Pioneer Wagon")+'<p class="dim">Take your wagon 2,000 miles to Green Valley before winter. Choose a trade, buy supplies, then each turn (two weeks) pick your pace and rations. Rivers need a decision. Keep your travellers healthy.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the trip</button>':'<p>The table is full.</p>');
  if(!w) return head("Pioneer Wagon")+'<p class="dim">You are watching.</p>'+standings(v);
  ui.pace=ui.pace||w.pace; ui.rations=ui.rations||w.rations; ui.cross=ui.cross||"caulk";
  const sel=(k,val,label,extra)=>'<button class="'+(ui[k]===val?"sel":"")+'" data-'+k+'="'+val+'">'+label+'</button>';
  const hunting=w.hunt&&v.phase==="trail"; const msg=w.msg?'<p class="dwarn" id="tmsg">'+esc(w.msg)+'</p>':"";
  if(v.phase==="shop"){ let h=head(w.ready?"Ready. Waiting for the others":"Outfit your wagon at Riverbend")+supplies(w);
    if(!w.ready){ h+='<p class="dim">Your trade sets your money and your final score multiplier.</p><div class="row ttrade">'+Object.entries(E.TRADES).map(([k,t])=>'<button class="'+(w.trade===k?"sel":"")+'" '+cmd({a:"trade",t:k})+'>'+t.name+'<br><i>$'+t.cash+' · ×'+t.mult+'</i></button>').join("")+'</div>'+shopHtml(v,w)+msg+
      '<button class="wide" id="ready" '+(w.shopOk?cmd({a:"ready",n:v.n}):"disabled")+'>Ready to go</button>'+(w.shopOk?"":'<p class="dim">You need at least 2 oxen and 100 lb of food.</p>'); }
    return h+partyHtml(w)+standings(v); }
  if(w.arrived||w.failed||v.over){ const place=v.rank.indexOf(w.id);
    let h=head(v.over&&v.winner===w.id?"You win!":w.arrived?"You reached Green Valley!":v.over?"The trip is over":"The trail ended for you")+'<p>'+(w.arrived?"Score: <b>"+w.score+"</b>"+(v.mode==="race"&&place>=0?" · arrived "+(place+1)+(["st","nd","rd","th"][Math.min(place,3)])+(place<3?" (bonus "+E.PLACE[place]+")":""):""):"Your wagon got as far as mile "+w.miles+".")+'</p>'+partyHtml(w);
    if(v.over) h+='<ul>'+v.wagons.slice().sort((a,b)=>b.score-a.score).map(x=>'<li>'+esc(x.name)+': '+x.score+'</li>').join("")+'</ul>'+(here?'<button id="again" class="wide" '+cmd({a:"again",n:v.n})+'>New game</button>':"");
    else h+='<p class="dim">Waiting for the others to finish.</p>';
    return h+standings(v)+'<ul class="wlog">'+w.log.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>'; }
  if(hunting){ const H=w.hunt, fish=H.kind==="fish", E2={rabbit:"🐇",deer:"🦌",bison:"🦬",minnow:"🐟",trout:"🐟",catfish:"🐟"}, N=fish?9:16, carry=fish?E.FISH.carry:E.HUNT.carry; let cells=""; for(let c=0;c<N;c++){ const a=H.field.find(x=>x.c===c); cells+='<button class="hc" '+cmd({a:"shoot",c})+'>'+(a?E2[a.k]:fish?"≈":"·")+'</button>'; }
    return head(fish?"Fishing":"Hunting")+'<p id="hmsg">'+esc(H.msg)+'</p><p class="dim">'+(fish?"Casts":"Shots")+' left: '+H.shots+' · '+(fish?"fish":"meat")+' so far: '+H.got+' lb (you can carry back '+carry+')</p><div class="hgrid'+(fish?" fish":"")+'" id="hgrid">'+cells+'</div>'+msg+'<button class="wide" id="stophunt" '+cmd({a:"stophunt"})+'>'+(fish?"Stop fishing":"Stop hunting")+'</button>'; }
  let h=head(w.ordered?"Waiting for the others":"Day "+v.day+" · "+v.weather+(w.at?" · at "+esc(w.at):""))+bar(w)+'<p class="dim">'+w.miles+' of '+E.MILES+' miles'+(w.next?" · "+esc(w.next.n)+" in "+w.next.d+" miles":"")+'</p>'+supplies(w)+partyHtml(w);
  if(v.last.length) h+='<ul class="wlog" id="last">'+v.last.slice(0,6).map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>';
  h+=msg;
  if(w.huntMsg&&!w.ordered) h+='<p class="dim" id="huntdone">'+esc(w.huntMsg)+'</p>';
  if(w.offer&&!w.ordered){ const O=w.offer, nm=k=>k==="cash"?"$":(E.ITEMS[k].name.replace(/ \(.*\)/,"")), amt=(k,q)=>k==="cash"?"$"+q:q+" "+nm(k).toLowerCase(); h+='<div class="toffer" id="offer"><p>A trader offers <b>'+amt(O.get[0],O.get[1])+'</b> for your <b>'+amt(O.give[0],O.give[1])+'</b>.</p><div class="row"><button '+cmd({a:"trade",y:1})+'>Accept</button><button class="plain" '+cmd({a:"trade",y:0})+'>No thanks</button></div></div>'; }
  if(!w.ordered){
    if(w.canFish) h+='<button class="wide" id="fish" '+cmd({a:"fish"})+'>Go fishing while you decide</button>';
    if(w.canHunt) h+='<button class="wide" id="hunt" '+cmd({a:"hunt"})+'>Go hunting (uses ammunition)</button>';
    if(w.shop) h+='<h2 class="tight">Buy supplies at '+esc(w.at)+'</h2>'+shopHtml(v,w);
    if(w.river) h+='<h2 class="tight">River crossing</h2><p class="dim">'+esc(w.at)+' is about '+w.depth+' feet deep. Fording is risky, caulking the wagon is safer, the ferry costs $'+E.FERRY+', or wait a turn for the water to drop.</p><div class="row tcross">'+sel("cross","ford","Ford")+sel("cross","caulk","Caulk")+sel("cross","ferry","Ferry")+sel("cross","wait","Wait")+'</div>';
    h+='<h2 class="tight">Pace</h2><div class="row tpace">'+sel("pace","rest","Rest")+sel("pace","steady","Steady")+sel("pace","hard","Hard")+'</div><h2 class="tight">Rations</h2><div class="row trations">'+sel("rations","full","Full")+sel("rations","half","Half")+sel("rations","bare","Bare")+'</div>'+
      '<button class="wide" id="go" '+cmd({a:"order",n:v.n,pace:ui.pace,rations:ui.rations,cross:w.river?ui.cross:undefined})+'>'+(ui.pace==="rest"?"Rest two weeks":"Travel two weeks")+'</button>'; }
  return h+standings(v); };
T.tap=(d,ui)=>{ for(const k of ["pace","rations","cross"]) if(d[k]!==undefined) ui[k]=d[k]; };
T.next="game"; T.leave=()=>true;
T.newGame=old=>old&&old.v===1&&old.stage!==undefined?old:{v:1,n:0,stage:"waiting",opts:{mode:"0",cpus:"0",driver:"2"},e:null,last:[]};
T.options=[{key:"mode",label:"Mode",choices:[["0","Together: one wagon"],["1","Race: a wagon each"]]},{key:"cpus",label:"Computer wagons (race)",choices:[["0","None"],["1","1"],["2","2"],["3","3"]]},{key:"driver",label:"Computer drivers",choices:[["1","Careful"],["2","Balanced"],["3","Reckless"]]}];
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
