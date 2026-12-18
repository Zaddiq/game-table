"use strict";
/* Trail engine: wagons on a long trail, two-week turns, supplies, weather, illness, rivers, forts and scoring. No screens here.
   All chance comes from the rnd() passed in (0 up to 1), so a test can replay a trip. State is plain data. */
(function(root){
const E={};
E.MILES=2000; E.DAYS=14; E.LAST_TURN=22; E.COLD_TURN=18; E.GRACE=3; E.PARTY=4;
/* the trail: rivers and forts stop a wagon; the rest are passed on the way */
E.LANDMARKS=[
  {n:"Riverbend",m:0,t:"town"},{n:"Cedar Creek",m:130,t:"river",d:2},{n:"Fort Harmon",m:330,t:"fort"},{n:"Broad River",m:520,t:"river",d:4},
  {n:"Stone Bluff",m:700,t:"sight"},{n:"Fort Ledger",m:900,t:"fort"},{n:"Snake Crossing",m:1100,t:"river",d:3},{n:"High Pass",m:1300,t:"sight"},
  {n:"Fort Aldridge",m:1500,t:"fort"},{n:"Wide Rapids",m:1750,t:"river",d:5},{n:"Green Valley",m:2000,t:"end"}];
E.TRADES={banker:{name:"Banker",cash:1600,mult:1},carpenter:{name:"Carpenter",cash:1200,mult:1.15},farmer:{name:"Farmer",cash:900,mult:1.22}};
E.ITEMS={oxen:{name:"Oxen",price:40,unit:1},food:{name:"Food (100 lb)",price:20,unit:100},clothes:{name:"Clothes (set)",price:12,unit:1},parts:{name:"Wagon parts",price:20,unit:1},medicine:{name:"Medicine",price:15,unit:1},ammo:{name:"Ammunition (10 shots)",price:3,unit:10}};
E.PACE={rest:0,steady:1,hard:1.4}; E.PACEHP={rest:6,steady:0,hard:-6}; E.BANK=.6; E.SC={alive:300,hp:1}; E.PLACE=[300,200,100,0]; /* bonus points for arriving first, second, third */ /* share of unspent miles kept when a stop ends the move */ E.RATIONS={full:3,half:2,bare:1};
E.ILLNESS=[["dysentery",.4],["cholera",.2],["typhoid",.2],["measles",.2]];
E.FERRY=15; E.EARLY=100; E.LUCK=1; /* scales the unavoidable good and bad events */ /* points for each turn you arrive before winter */
const NAMES=["Ruth","Amos","Clara","Eli","Nora","Silas","Hattie","Jonah"];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), pick=(rnd,a)=>a[Math.floor(rnd()*a.length)%a.length];
E.fortIndex=m=>E.LANDMARKS.filter(l=>l.m<=m&&(l.t==="fort"||l.t==="town")).length-1;
E.price=(w,item)=>Math.round(E.ITEMS[item].price*(1+.15*Math.max(0,E.fortIndex(w.miles)))*100)/100;
E.alive=w=>w.party.filter(p=>p.hp>0);
E.landmarkAt=w=>E.LANDMARKS.find(l=>l.m===w.miles);
E.nextLandmark=w=>E.LANDMARKS.find(l=>l.m>w.miles);
E.newWagon=(id,name,owner,opts)=>{ opts=opts||{}; const tr=E.TRADES[opts.trade||"banker"];
  const names=[owner].concat(NAMES.filter(n=>n!==owner)).slice(0,opts.size||E.PARTY);
  return {id,name,cpu:opts.cpu||0,driver:opts.driver||0,trade:opts.trade||"banker",cash:tr.cash,food:0,oxen:0,clothes:0,parts:0,medicine:0,ammo:0,miles:0,hunt:null,huntTurn:-1,fishTurn:-1,offer:null,
    party:names.map(n=>({name:n,hp:100,ill:null})),pace:"steady",rations:"full",cross:null,depth:0,ready:false,arrived:null,failed:null,orders:null,log:[]}; };
/* people: [{id,name}]. mode "together": one wagon for everyone; "race": a wagon each, then computers (cpus) */
E.newGame=(o,people)=>{ const g={v:1,mode:o.mode==="race"?"race":"together",phase:"shop",turn:0,weather:"clear",wagons:[],first:null,over:false,rank:[],log:[]};
  if(g.mode==="together"){ const names=people.map(p=>p.name); const w=E.newWagon("w0","The wagon",names[0],{trade:o.trade||"banker"});
    w.party=names.concat(NAMES.filter(n=>!names.includes(n))).slice(0,Math.max(E.PARTY,names.length)).map(n=>({name:n,hp:100,ill:null})); w.owners=people.map(p=>p.id); g.wagons.push(w); }
  else{ people.forEach((p,i)=>{ const w=E.newWagon("w"+i,p.name+"'s wagon",p.name,{trade:o.trade||"banker"}); w.owners=[p.id]; g.wagons.push(w); });
    const nc=Math.max(0,Math.min(o.cpus|0,4-g.wagons.length)); for(let i=0;i<nc;i++){ const d=+o.driver||2, w=E.newWagon("c"+i,"Computer "+(i+1)+" ("+["","Careful","Balanced","Reckless"][d]+")",NAMES[(i+3)%NAMES.length],{trade:"banker",cpu:1,driver:d}); w.owners=[]; g.wagons.push(w); E.autoShop(w); w.ready=true; } }
  return g; };
E.wagon=(g,id)=>g.wagons.find(w=>w.id===id);
E.setTrade=(g,id,trade)=>{ const w=E.wagon(g,id); if(g.phase!=="shop"||!w||!E.TRADES[trade]||w.ready) return false; w.trade=trade; w.cash=E.TRADES[trade].cash; w.food=w.oxen=w.clothes=w.parts=w.medicine=w.ammo=0; return true; };
E.canShop=w=>!w.arrived&&!w.failed&&!!E.landmarkAt(w)&&["town","fort"].includes(E.landmarkAt(w).t);
E.buy=(g,id,item,qty)=>{ const w=E.wagon(g,id), it=E.ITEMS[item]; qty=Math.floor(qty);
  if(!w||!it||!(qty>0)) return {ok:false,error:"Nothing to buy."}; if(w.ready&&g.phase==="shop") return {ok:false,error:"You are ready already."}; if(!E.canShop(w)) return {ok:false,error:"You can only buy at a town or fort."};
  if(g.phase==="trail"&&w.orders&&w.orders.done) return {ok:false,error:"Orders are in."}; if(w.hunt) return {ok:false,error:"Finish hunting first."};
  const cost=Math.round(E.price(w,item)*qty*100)/100; if(cost>w.cash+1e-9) return {ok:false,error:"Not enough money."};
  if(item==="oxen"&&w.oxen+qty>12) return {ok:false,error:"A wagon can pull at most 12 oxen."};
  w.cash=Math.round((w.cash-cost)*100)/100; w[item]+=qty*it.unit; return {ok:true,cost}; };
E.sell=(g,id,item,qty)=>{ const w=E.wagon(g,id), it=E.ITEMS[item]; qty=Math.floor(qty); if(!w||!it||!(qty>0)||w.ready&&g.phase==="shop"||!E.canShop(w)) return {ok:false,error:"Cannot sell."};
  if(w[item]<qty*it.unit) return {ok:false,error:"You do not have that many."}; const gain=Math.round(E.price(w,item)*qty*.5*100)/100; w[item]-=qty*it.unit; w.cash=Math.round((w.cash+gain)*100)/100; return {ok:true,gain}; };
E.shopOk=w=>w.oxen>=2&&w.food>=100;
E.ready=(g,id)=>{ const w=E.wagon(g,id); if(g.phase!=="shop"||!w||w.ready) return {ok:false,error:"Not now."}; if(!E.shopOk(w)) return {ok:false,error:"You need at least 2 oxen and 100 lb of food to leave."}; w.ready=true;
  if(g.wagons.every(x=>x.ready)){ g.phase="trail"; g.wagons.forEach(x=>{ x.orders=null; }); } return {ok:true}; };
/* what a computer buys: oxen first, then food, clothes, parts, medicine, in proportion, until the money is spent */
E.autoShop=w=>{ const keep=w.cash*(w.driver===3?.55:.4); const plan0=[["oxen",6],["food",8],["clothes",w.party.length],["parts",3],["medicine",2],["food",4],["oxen",2],["parts",1],["medicine",1],["food",4]];
  const plan=w.driver===3?plan0.filter(x=>!["parts","medicine","clothes"].includes(x[0])):plan0;
  for(const [item,q] of plan){ for(let i=0;i<q;i++){ const c=E.price(w,item); if(c>w.cash||w.cash-c<keep&&w.oxen>=6&&w.food>=800) break; w.cash=Math.round((w.cash-c)*100)/100; w[item]+=E.ITEMS[item].unit; } } };
/* orders for the coming turn: pace, rations and what to do at a river. A wagon with no orders keeps its last pace and rations. */
E.order=(g,id,o)=>{ const w=E.wagon(g,id); if(g.phase!=="trail"||!w||w.arrived||w.failed) return {ok:false,error:"Not now."};
  if(w.hunt) return {ok:false,error:"Finish hunting first."}; if(o.pace!==undefined&&!(o.pace in E.PACE)) return {ok:false,error:"Bad pace."}; if(o.rations!==undefined&&!(o.rations in E.RATIONS)) return {ok:false,error:"Bad rations."};
  if(o.cross!==undefined&&!["ford","caulk","ferry","wait"].includes(o.cross)) return {ok:false,error:"Bad crossing."};
  if(o.cross==="ferry"&&w.cash<E.FERRY) return {ok:false,error:"The ferry costs $"+E.FERRY+"."};
  if(o.pace) w.pace=o.pace; if(o.rations) w.rations=o.rations; w.orders={done:true,cross:o.cross||"caulk"}; return {ok:true}; };
E.needsOrder=(g)=>g.wagons.filter(w=>!w.arrived&&!w.failed&&!w.cpu&&!(w.orders&&w.orders.done)).map(w=>w.id);
E.atRiver=w=>{ const l=E.landmarkAt(w); return !!l&&l.t==="river"&&w.cross===false; };
E.cpuOrders=(g,rnd)=>{ for(const w of g.wagons){ if(!w.cpu||w.arrived||w.failed||w.orders&&w.orders.done) continue; const d=w.driver||2, al=E.alive(w).length, need=al*3*E.DAYS;
  if(E.canShop(w)){ const l=E.landmarkAt(w); if(l.t==="fort"||l.t==="town"){ let guard=0; const target=d===1?need*3:d===2?need*2:need*1.2; while(w.food<target&&E.price(w,"food")<=w.cash&&guard++<10) E.buy(g,w.id,"food",1);
    if(d<3&&w.medicine<1) E.buy(g,w.id,"medicine",1); if(w.oxen<4) E.buy(g,w.id,"oxen",1); if(d===1&&w.parts<3) E.buy(g,w.id,"parts",1); } }
  const o={pace:d===1?"steady":d===2?"steady":"hard",rations:d===1?"full":d===2?(w.food<need*1.2?"half":"full"):(w.food<need*1.5?"bare":"half"),cross:d===1?(w.cash>=E.FERRY?"ferry":"caulk"):d===2?"caulk":"ford"};
  if(d===3&&w.food<need) o.rations="bare"; if(E.alive(w).some(p=>p.hp<40)&&d<3) o.pace="rest"; E.order(g,w.id,o); } };
/* hunting: a 4x4 field with one or two animals. Each shot uses a round of ammunition; an animal can bolt before you fire. At most 150 lb come back to the wagon. */
E.HUNT={cells:16,maxShots:8,carry:150,bolt:.3,kinds:[["rabbit",.5,8],["deer",.35,60],["bison",.15,180]]};
E.FISH={cells:9,maxShots:6,carry:60,bolt:.4,kinds:[["minnow",.5,4],["trout",.35,12],["catfish",.15,30]]};
const cfgOf=h=>h&&h.kind==="fish"?E.FISH:E.HUNT;
const field=(rnd,C)=>{ C=C||E.HUNT; const n=1+(rnd()<.4?1:0), a=[]; for(let i=0;i<n;i++){ let c; let tries=0; do{ c=(Math.floor(rnd()*C.cells)+tries)%C.cells; tries++; }while(a.some(x=>x.c===c)&&tries<40); let r=rnd(),acc=0,k=C.kinds[0]; for(const kk of C.kinds){ acc+=kk[1]; if(r<acc){ k=kk; break; } } a.push({c,k:k[0],f:k[2]}); } return a; };
E.canHunt=(g,w)=>g.phase==="trail"&&!w.arrived&&!w.failed&&!w.hunt&&w.ammo>0&&w.huntTurn!==g.turn&&!E.atRiver(w)&&!(w.orders&&w.orders.done);
E.hunt=(g,id,rnd)=>{ const w=E.wagon(g,id); if(!w||g.phase!=="trail") return {ok:false,error:"Not now."}; if(w.ammo<1) return {ok:false,error:"You have no ammunition."}; if(!E.canHunt(g,w)) return {ok:false,error:"You can hunt once each turn, and not at a river."};
  w.hunt={kind:"hunt",shots:Math.min(E.HUNT.maxShots,w.ammo),got:0,field:field(rnd),msg:"Tap a square to shoot."}; w.huntTurn=g.turn; return {ok:true}; };
E.canFish=(g,w)=>g.phase==="trail"&&!w.arrived&&!w.failed&&!w.hunt&&w.fishTurn!==g.turn&&E.atRiver(w)&&!(w.orders&&w.orders.done);
E.fish=(g,id,rnd)=>{ const w=E.wagon(g,id); if(!w||g.phase!=="trail") return {ok:false,error:"Not now."}; if(!E.canFish(g,w)) return {ok:false,error:"You can fish once each turn, at a river."};
  w.hunt={kind:"fish",shots:E.FISH.maxShots,got:0,field:field(rnd,E.FISH),msg:"Tap a ripple to cast."}; w.fishTurn=g.turn; return {ok:true}; };
const endHunt=(w)=>{ const fish=w.hunt.kind==="fish", gain=Math.min(cfgOf(w.hunt).carry,w.hunt.got); w.food+=gain; w.log=[gain?"You brought back "+gain+" lb of "+(fish?"fish":"meat")+".":"You came back with nothing."]; w.hunt=null; return gain; };
E.shoot=(g,id,cell,rnd)=>{ const w=E.wagon(g,id); if(!w||!w.hunt||g.phase!=="trail") return {ok:false,error:"You are not hunting."}; const h=w.hunt; const C=cfgOf(h), fish=h.kind==="fish"; cell=Math.floor(cell); if(!(cell>=0&&cell<C.cells)) return {ok:false,error:"Tap a square."};
  if(!fish) w.ammo--; h.shots--; const a=h.field.find(x=>x.c===cell);
  if(!a) h.msg=fish?"Nothing bit.":"You fired at empty ground."; else if(rnd()<C.bolt) h.msg=fish?"The "+a.k+" got away.":"The "+a.k+" bolted before you fired."; else{ h.got+=a.f; h.msg=fish?"You caught a "+a.k+" ("+a.f+" lb).":"You shot a "+a.k+" ("+a.f+" lb)."; }
  if(h.shots<=0||(!fish&&w.ammo<=0)){ const m=h.msg; endHunt(w); w.huntMsg=m+" "+w.log[0]; } else h.field=field(rnd,C); return {ok:true}; };
E.stopHunt=(g,id)=>{ const w=E.wagon(g,id); if(!w||!w.hunt) return {ok:false,error:"You are not hunting."}; endHunt(w); w.huntMsg=w.log[0]; return {ok:true}; };
/* a trader at a fort sometimes offers a swap */
E.OFFERS=[{give:["medicine",1],get:["food",120]},{give:["food",100],get:["parts",1]},{give:["clothes",1],get:["food",80]},{give:["parts",1],get:["oxen",1]},{give:["cash",30],get:["oxen",1]},{give:["food",150],get:["medicine",1]},{give:["oxen",1],get:["cash",70]}];
const have=(w,k)=>k==="cash"?w.cash:w[k];
E.trade=(g,id,accept)=>{ const w=E.wagon(g,id); if(!w||!w.offer) return {ok:false,error:"There is no offer."}; const o=w.offer; if(!accept){ w.offer=null; return {ok:true}; }
  if(have(w,o.give[0])<o.give[1]) return {ok:false,error:"You do not have that to give."}; if(o.get[0]==="oxen"&&w.oxen>=12) return {ok:false,error:"You have all the oxen you can use."};
  w[o.give[0]]-=o.give[1]; w[o.get[0]]=(o.get[0]==="cash"?Math.round((w.cash+o.get[1])*100)/100:w[o.get[0]]+o.get[1]); if(o.give[0]==="cash") w.cash=Math.round(w.cash*100)/100; w.offer=null; return {ok:true}; };
const pickIll=rnd=>{ let r=rnd(), a=0; for(const [n,p] of E.ILLNESS){ a+=p; if(r<a) return n; } return E.ILLNESS[0][0]; };
const kill=(w,p,why,g,turn)=>{ p.hp=0; p.ill=null; w.log.push(p.name+" died: "+why+"."); };
const WEATHER=(turn,rnd)=>{ const r=rnd(); if(turn>=E.COLD_TURN) return r<.45?"snow":r<.75?"rain":"clear"; return r<.6?"clear":r<.9?"rain":"storm"; };
const WSPEED={clear:1,rain:.8,storm:.6,snow:.5};
function crossRiver(w,rnd,how,depth){ const out=[];
  if(how==="ferry"){ w.cash-=E.FERRY; if(rnd()<.02){ const lose=.1; w.food=Math.floor(w.food*(1-lose)); out.push("The ferry tipped a little: some food was lost."); } else out.push("You crossed on the ferry."); return out; }
  const risk=how==="ford"?depth*.07:depth*.04; if(rnd()<risk){ const lose=.15+rnd()*.25; w.food=Math.floor(w.food*(1-lose)); w.medicine=Math.floor(w.medicine*(1-lose)); if(rnd()<.5&&w.parts>0) w.parts--; out.push("The wagon was swamped in the river: supplies were lost.");
    const al=E.alive(w); if(depth>=4&&al.length&&rnd()<.25){ const p=pick(rnd,al); kill(w,p,"drowned in the river"); out.push(p.name+" drowned."); } if(rnd()<.3&&w.oxen>0){ w.oxen--; out.push("An ox was swept away."); } }
  else out.push("You crossed safely."); return out; }
/* one two-week turn for every wagon that is still going */
E.step=(g,rnd)=>{ if(g.phase!=="trail"||g.over) return false; g.turn++; g.weather=WEATHER(g.turn,rnd); g.log=[g.weather==="clear"?"":"Weather: "+g.weather+"."].filter(Boolean);
  for(const w of g.wagons){ if(w.arrived||w.failed) continue; if(w.hunt) endHunt(w); w.log=[]; const o=w.orders||{cross:"caulk"}; const al=E.alive(w);
    /* rivers first */
    let moveScale=1;
    if(E.atRiver(w)){ const l=E.landmarkAt(w); if(!w.depth) w.depth=l.d+(g.weather==="rain"||g.weather==="storm"?1:0);
      if(o.cross==="wait"){ w.depth=Math.max(1,w.depth-1); moveScale=0; w.log.push("You waited at "+l.n+" for the water to drop."); } else { crossRiver(w,rnd,o.cross,w.depth).forEach(x=>w.log.push(x)); w.cross=true; w.depth=0; } }
    const alive=E.alive(w); if(!alive.length){ w.failed=g.turn; w.log.push("Everyone is gone."); continue; }
    /* distance */
    const resting=w.pace==="rest"; let events=resting?.5:1; let mf=E.PACE[w.pace]*WSPEED[g.weather]*(w.oxen>=6?1:w.oxen<=0?.1:Math.max(.2,w.oxen/6))*moveScale;
    /* eating */
    const per=E.RATIONS[w.rations]*E.DAYS, eat=per*alive.length, short=w.food<eat; w.food=Math.max(0,w.food-eat);
    const ev=(p)=>rnd()<p*events;
    if(ev(.14)){ const p=pick(rnd,alive.filter(x=>!x.ill)); if(p){ p.ill=pickIll(rnd); w.log.push(p.name+" has "+p.ill+" (bad water)."); } }
    if(ev(.08)){ const f=.15+rnd()*.15; w.food=Math.floor(w.food*(1-f)); w.log.push("Some food spoiled."); }
    if(ev(.08)){ if(w.parts>0){ w.parts--; w.log.push("An axle broke. You used a spare part."); } else{ mf*=.3; w.log.push("An axle broke and you had no spare: a slow week."); } }
    if(ev(.07)&&w.oxen>0){ w.oxen--; w.log.push("An ox died."); }
    if(ev(.05)){ const f=.1+rnd()*.15; w.food=Math.floor(w.food*(1-f)); w.cash=Math.floor(w.cash*.9); w.log.push("Thieves took food and money in the night."); }
    if(ev(.04)){ const p=pick(rnd,alive); p.hp-=25; w.log.push(p.name+" was bitten by a snake."); }
    if(ev(.08)){ w.food+=60; w.log.push("You found wild fruit and berries."); }
    if(ev(.05)){ w.medicine++; w.log.push("Helpful travellers gave you medicine."); }
    if(ev(.06)){ mf*=.5; w.log.push("You lost the trail for a while."); }
    if(ev(E.LUCK*.07)){ const c=Math.round(60+rnd()*140); w.cash+=c; w.log.push("A settler paid you $"+c+" for a day's work."); }
    if(ev(E.LUCK*.04)){ w.food=Math.floor(w.food*.65); w.parts=Math.max(0,w.parts-1); w.log.push("A fire in the night burned part of your supplies."); }
    if(ev(E.LUCK*.04)){ let n=0; for(const p of alive.filter(x=>!x.ill)){ if(n<2&&rnd()<.6){ p.ill=pickIll(rnd); n++; w.log.push(p.name+" caught "+p.ill+" in an outbreak."); } } }
    /* health */
    const cold=g.turn>=E.COLD_TURN&&w.clothes<alive.length;
    for(const p of alive){ if(p.hp<=0) continue; let d=({full:3,half:0,bare:-8})[w.rations]; if(short) d=-12; d+=E.PACEHP[w.pace];
      if(p.ill){ d-=10; if(w.medicine>0&&rnd()<.9){ w.medicine--; w.log.push(p.name+" took medicine and got over the "+p.ill+"."); p.ill=null; } else if(rnd()<(resting?.5:.25)){ w.log.push(p.name+" got over the "+p.ill+"."); p.ill=null; } }
      if(cold) d-=6; p.hp=clamp(p.hp+d,-1,100);
      if(p.hp<=0){ kill(w,p,p.ill?"of "+p.ill:short?"hunger":cold?"the cold":"exhaustion"); }
      else if(p.ill&&p.hp<30&&rnd()<.25) kill(w,p,"of "+p.ill); }
    if(!E.alive(w).length){ w.failed=g.turn; continue; }
    /* travel to the next stop: a river or a fort ends the move */
    let go=Math.round(15*E.DAYS*mf)+(w.bank||0), at=w.miles; w.bank=0;
    const stops=E.LANDMARKS.filter(l=>l.m>at&&(l.t==="river"||l.t==="fort"||l.t==="end")), nx=stops[0];
    if(go>0){ if(w.pace!=="rest"&&at+go>=nx.m){ w.bank=Math.round((at+go-nx.m)*E.BANK); w.miles=nx.m; if(nx.t==="river") w.cross=false; w.log.push("You reached "+nx.n+"."); } else w.miles=at+go;
      for(const l of E.LANDMARKS) if(l.t==="sight"&&l.m>at&&l.m<=w.miles) w.log.push("You passed "+l.n+"."); }
    if(w.miles>=E.MILES){ w.miles=E.MILES; w.arrived=g.turn; g.rank.push(w.id); if(g.first===null) g.first=g.turn; w.log.push("You made it to Green Valley!"); }
    w.orders=null; w.offer=null; w.huntMsg=""; const here=E.landmarkAt(w); if(here&&here.t==="fort"&&rnd()<.7&&!w.arrived) w.offer=JSON.parse(JSON.stringify(pick(rnd,E.OFFERS))); }
  for(const w of g.wagons) if(!w.arrived&&!w.failed&&g.turn>=E.LAST_TURN){ w.failed=g.turn; w.log.push("Winter closed the trail."); }
  const open=g.wagons.filter(w=>!w.arrived&&!w.failed);
  if(!open.length||g.mode==="together"&&g.first!==null||g.mode==="race"&&g.first!==null&&g.turn>=g.first+E.GRACE){ g.over=true; g.phase="done"; g.wagons.forEach(w=>{ if(!w.arrived&&!w.failed) w.failed=g.turn; }); g.wagons.forEach(w=>{ w.score=E.score(g,w); }); g.winnerId=E.winner(g); }
  return true; };
/* in a race the best score wins; arriving first only earns a bonus (in the score) */
E.winner=g=>{ if(g.mode!=="race") return null; const r=w=>g.rank.indexOf(w.id)<0?99:g.rank.indexOf(w.id); return g.wagons.slice().sort((a,b)=>(b.score||0)-(a.score||0)||r(a)-r(b))[0].id; };
E.score=(g,w)=>{ if(!w.arrived) return Math.floor(w.miles/20); const al=E.alive(w), t=E.TRADES[w.trade];
  const base=Math.max(0,E.LAST_TURN-w.arrived)*E.EARLY+al.length*E.SC.alive+al.reduce((s,p)=>s+p.hp*E.SC.hp,0)+Math.floor(w.cash)+w.oxen*10+Math.floor(w.food/10)+w.parts*5+w.medicine*5;
  const bonus=g.mode==="race"?E.PLACE[Math.min(3,g.rank.indexOf(w.id))]:0; return Math.round(base*t.mult)+bonus; };
if(typeof module!=="undefined"&&module.exports) module.exports=E; root.TrailEngine=E;
})(typeof window!=="undefined"?window:globalThis);
