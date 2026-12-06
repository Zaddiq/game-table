"use strict";
/* Roulette at the table: everyone bets with the shared chips on their phone; the tablet spins and the wheel strip rolls to the result. */
(function(root){
const G=root.Games.roulette, B=root.Bank, $m=B.money, esc=B.esc;
const seats=people=>people.slice(0,G.maxPlayers);
const mine=(t,id)=>t.game.bets[id]||{};
const ready=(t,people)=>seats(people).filter(p=>{ const x=G.total(mine(t,p.id)); return x>=t.bank.min&&x<=B.get(t.bank,p.id); });
function settle(t,people){ const g=t.game; g.nets={};
  for(const p of ready(t,people)){ let net=0; for(const [k,a] of Object.entries(mine(t,p.id))) net+=G.pay(k,g.last,a);
    g.nets[p.id]=net; B.add(t.bank,p.id,net); B.houseTook(t.bank,"roulette",net); if(G.total(mine(t,p.id))>B.get(t.bank,p.id)) g.bets[p.id]={}; } }
function command(t,id,c,people){
  if(!seats(people).some(p=>p.id===id)) return false; const g=t.game, b=g.bets[id]||(g.bets[id]={});
  if(c.a==="clear"){ g.bets[id]={}; g.n++; return true; }
  if(c.a!=="place"||!G.valid(c.key)) return false;
  const x=+c.amt; if(!(x>0)||G.total(b)+x>B.get(t.bank,id)) return false;
  b[c.key]=Math.round(((b[c.key]||0)+x)*100)/100; g.n++; return true;
}
const main={label:t=>t.game.phase==="over"?"Spin again":"Spin the wheel",can:(t,people)=>ready(t,people).length>0,
  run(t,people){ if(!this.can(t,people)) return false; t.game.paid={}; G.spin(t.game,root.Cards.randInt); settle(t,people); return true; },
  auto:(t,people)=>t.game.phase==="over"&&ready(t,people).length>0};
function view(t,people){ const g=t.game, over=g.phase==="over";
  return {game:"roulette",n:g.n,phase:g.phase,turn:null,last:over?g.last:null,wheel:g.phase==="waiting"?(g.opts.wheel?1:0):g.wheel,hands:g.hands,hist:g.hist,min:t.bank.min,
    bets:seats(people).filter(p=>G.total(mine(t,p.id))>0).map(p=>({p:p.id,spots:mine(t,p.id),amt:G.total(mine(t,p.id))})),
    seats:seats(people).map(p=>({id:p.id,name:p.name,chips:B.get(t.bank,p.id),bet:G.total(mine(t,p.id)),spots:mine(t,p.id),net:over&&g.nets[p.id]!==undefined?g.nets[p.id]:null}))}; }
/* the wheel strip: numbers in wheel order roll past a marker and slow down onto the result. Each page works out how far into the roll it is,
   so a redraw in the middle carries on instead of starting over. */
const CELL=38, WIN=300, REPS=7, SPIN=4200;
let began={hand:-1,at:0};
const clock=v=>{ if(began.hand!==v.hands) began={hand:v.hands,at:Date.now()}; return Date.now()-began.at; };
function strip(v){
  const w=G.WHEELS[v.wheel], L=w.length, idx=v.last===null?0:w.indexOf(v.last), end=L*(REPS-2)+idx, x=n=>WIN/2-(n+.5)*CELL;
  const cells=[]; for(let r=0;r<REPS;r++) for(const n of w) cells.push('<i class="rc '+G.color(n)+'">'+G.face(n)+'</i>');
  const over=v.last!==null, run=over&&clock(v)<SPIN+200;
  return '<div class="rwin" aria-label="'+(over?"the ball landed on "+G.face(v.last):"wheel")+'"><div class="rstrip'+(run?" go":"")+'" style="--x0:'+x(L)+'px;--x1:'+x(over?end:L)+'px;'+(run?'animation-delay:-'+clock(v)+'ms':"")+'">'+cells.join("")+'</div><b class="rmark"></b></div>';
}
const hold=v=>v.last!==null&&clock(v)<SPIN+200?' class="late" style="animation-delay:'+(SPIN-clock(v))+'ms"':"";
const holdStyle=v=>hold(v).replace(' class="late"',"");
const say=v=>v.last===null?"":G.face(v.last)+" "+G.color(v.last);
const signed=x=>x>0?"won "+$m(x):x<0?"lost "+$m(-x):"broke even";
const spotsText=s=>Object.entries(s).map(([k,a])=>G.label(k)+" "+$m(a)).join(", ");
const hist=v=>v.hist.length?'<p class="dim" id="trail">Last: '+v.hist.map(n=>'<b class="rn '+G.color(n)+'">'+G.face(n)+'</b>').join("")+'</p>':"";
function tableHtml(v){
  const over=v.last!==null;
  return '<div class="seat">'+strip(v)+(over?'<h2 id="said"'+hold(v)+'>'+say(v)+'</h2>':'<p class="dim">'+(v.wheel?"American wheel (0 and 00)":"European wheel (one zero)")+'</p>')+'<div'+(over?hold(v):"")+'>'+hist(v)+'</div></div><div id="seats">'+
    v.seats.map(s=>'<div class="seat"><b>'+esc(s.name)+'</b> <span class="dim'+(over?" late":"")+'"'+holdStyle(v)+'>'+$m(s.chips)+'</span>'+(s.bet?'<div class="dim">'+spotsText(s.spots)+'</div>':'<div class="dim">sitting out</div>')+(s.net!==null?' <b'+hold(v)+'>'+signed(s.net)+'</b>':"")+'</div>').join("")+'</div>'; }
const status=(t,v)=>v.last===null?"Place bets on your phones.":"The ball landed on "+say(v)+". Bets stay until cleared.";
function phoneHtml(v,id,ui,mineView){
  const s=v.seats.find(x=>x.id===id); if(!s) return '<h1 id="status">Table full: waiting for a seat</h1>';
  if(!ui.chip) ui.chip=5; if(!ui.tab) ui.tab="out"; const over=v.last!==null, left=Math.round((s.chips-s.bet)*100)/100, any=ui.chip<=left;
  const spot=(k,cls,text)=>{ const a=s.spots[k]; return '<button class="spot '+cls+'" id="s-'+k.replace(":","")+'" '+(any?B.cmd({a:"place",key:k,amt:ui.chip}):"disabled")+'>'+text+(a?'<em>'+a+'</em>':"")+'</button>'; };
  let h='<h1 id="status" role="status" class="tight'+(over?" late":"")+'"'+(over?holdStyle(v).replace(/^/,""):"")+'>'+(over?say(v)+(s.net!==null?": you "+signed(s.net):""):s.bet?"Ready to spin":"Place your bets")+'</h1>'+strip(v)+
    '<p class="purse">Chips <b id="bank"'+(over?hold(v):"")+'>'+$m(s.chips)+'</b> · Betting <b id="mybet">'+$m(s.bet)+'</b></p>'+
    '<div class="row rctl">'+[5,25,100].map(c=>B.chip(c,'data-chip="'+c+'"',ui.chip===c)).join("")+'<button class="plain" id="clear" '+B.cmd({a:"clear"})+(s.bet?"":" disabled")+'>Clear</button></div>'+
    '<div class="tabs2"><button class="'+(ui.tab==="out"?"":"plain")+'" data-tab="out">Outside</button><button class="'+(ui.tab==="num"?"":"plain")+'" data-tab="num">Numbers</button></div>';
  if(ui.tab==="out") h+='<div class="rout">'+["red","black","odd","even","low","high","d1","d2","d3","c1","c2","c3"].map(k=>spot(k,(k==="red"||k==="black"?k:"")+" w"+(["red","black","odd","even"].includes(k)?"3":["low","high"].includes(k)?"6":"4"),G.NAMES[k])).join("")+'</div>';
  else h+='<div class="rnum">'+[0].concat(v.wheel?[37]:[],Array.from({length:36},(_,i)=>i+1)).map(n=>spot("n:"+n,G.color(n),G.face(n))).join("")+'</div>';
  return h+'<small class="dim">Table '+$m(v.min)+' or more in all. Numbers pay 35 to 1, dozens and columns 2 to 1, the rest 1 to 1. Bets stay until you clear them.</small>';
}
const tap=(d,ui)=>{ if(d.chip) ui.chip=+d.chip; if(d.tab) ui.tab=d.tab; };
G.table={autoLabel:"Spin automatically",next:"spin",newGame:old=>old&&old.v===1&&old.bets?old:G.newGame(),command,main,skip:null,view,tableHtml,status,phoneHtml,tap,leave:()=>true,
  options:[{key:"wheel",label:"Wheel",choices:[["0","European (one zero)"],["1","American (0 and 00)"]]}]};
})(typeof window!=="undefined"?window:globalThis);
