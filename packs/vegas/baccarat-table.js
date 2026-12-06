"use strict";
/* Baccarat at the table: each player bets on Player, Banker or Tie with the shared chips; the tablet deals. */
(function(root){
const G=root.Games.baccarat, B=root.Bank, $m=B.money;
const seats=people=>people.slice(0,G.maxPlayers);
const betOf=(t,id)=>t.game.bets&&t.game.bets[id]||{side:"P",amt:0};
const ready=(t,people)=>seats(people).filter(p=>{ const b=betOf(t,p.id); return b.amt>=t.bank.min&&b.amt<=B.get(t.bank,p.id); });
function settle(t,people){ const g=t.game; g.nets={};
  for(const p of ready(t,people)){ const b=betOf(t,p.id), x=G.net(b.side,g.winner,b.amt); g.nets[p.id]={side:b.side,amt:b.amt,net:x}; B.add(t.bank,p.id,x); B.houseTook(t.bank,"baccarat",x);
    if(b.amt>B.get(t.bank,p.id)) g.bets[p.id].amt=0; } }
function command(t,id,c,people){
  if(c.a!=="bet"||!seats(people).some(p=>p.id===id)||!G.SIDES[c.side]) return false;
  const x=+c.amt; if(x!==0&&!(x>=t.bank.min&&x<=Math.min(B.MAX,B.get(t.bank,id)))) return false;
  (t.game.bets||(t.game.bets={}))[id]={side:c.side,amt:x}; t.game.n++; return true;
}
const main={label:t=>t.game.phase==="over"?"Deal next hand":"Deal",can:(t,people)=>ready(t,people).length>0,
  run(t,people){ if(!this.can(t,people)) return false; G.deal(t.game,root.Cards.randInt); settle(t,people); return true; },
  auto:(t,people)=>t.game.phase==="over"&&ready(t,people).length>0};
function view(t,people){ const g=t.game, over=g.phase==="over";
  return {game:"baccarat",n:g.n,phase:g.phase,turn:null,player:g.player,banker:g.banker,winner:g.winner,pt:G.total(g.player),bt:G.total(g.banker),tally:g.tally,trail:g.trail,hands:g.hands,min:t.bank.min,
    seats:seats(people).map(p=>({id:p.id,name:p.name,chips:B.get(t.bank,p.id),bet:betOf(t,p.id),net:over&&g.nets[p.id]?g.nets[p.id].net:null,paid:over&&!!g.nets[p.id]}))}; }
/* the reveal: cards come out one at a time (player, banker, player, banker, then any third cards), then the result fades in.
   Each page works out how far into the reveal it is, so a redraw in the middle carries on instead of starting over. */
let began={hand:-1,at:0};
function clock(v){ if(began.hand!==v.hands) began={hand:v.hands,at:Date.now()}; return Date.now()-began.at; }
function script(v){ const s=[0,700,1400,2100]; let t=2100; const pl=[s[0],s[2]], bk=[s[1],s[3]];
  if(v.player.length>2){ t+=1100; pl.push(t); } if(v.banker.length>2){ t+=1100; bk.push(t); }
  return {P:pl,B:bk,end:t+900}; }
function hand(label,cards,tot,win,v,side){
  const when=v.phase==="over"?script(v):null, el=v.phase==="over"?clock(v):0;
  const face=cards.map((c,i)=>when?'<span class="deal" style="animation-delay:'+(when[side][i]-el)+'ms">'+root.Cards.html(c)+'</span>':root.Cards.html(c)).join("");
  const done=when?' style="animation-delay:'+(when[side][cards.length-1]+500-el)+'ms"':"";
  return '<div class="seat'+(win?" lit":"")+'"'+(win&&when?' style="--at:'+(when.end-el)+'ms"':"")+'><b>'+label+'</b> <span class="'+(when?"late":"")+'"'+done+'>'+(cards.length?tot:"")+'</span><div class="cards">'+face+'</div></div>';
}
const hold=v=>v.phase==="over"?' class="late" style="animation-delay:'+(script(v).end-clock(v))+'ms"':"";
const say=v=>v.winner==="T"?"Tie":G.SIDES[v.winner]+" wins";
const signed=x=>x>0?"won "+$m(x):x<0?"lost "+$m(-x):"pushed";
const trail=v=>v.trail.length?'<p class="dim" id="trail">Last: '+v.trail.map(w=>'<b class="tr '+w+'">'+w+'</b>').join("")+'</p>':"";
function tableHtml(v){
  const over=v.phase==="over";
  return hand("Player",v.player,v.pt,over&&v.winner==="P",v,"P")+hand("Banker",v.banker,v.bt,over&&v.winner==="B",v,"B")+(over?'<h2 id="said"'+hold(v)+'>'+say(v)+'</h2>':"")+'<div'+(over?hold(v):"")+'>'+trail(v)+'</div>'+
    '<div id="seats">'+v.seats.map(s=>'<div class="seat"><b>'+B.esc(s.name)+'</b> <span class="dim'+(v.phase==="over"?" late":"")+'"'+hold(v).replace(' class="late"',"")+'>'+$m(s.chips)+' · '+(s.bet.amt?G.SIDES[s.bet.side]+" "+$m(s.bet.amt):"sitting out")+'</span>'+(s.paid?" <b"+hold(v)+">"+signed(s.net)+"</b>":"")+'</div>').join("")+'</div>';
}
const status=(t,v)=>v.phase==="over"?"Place bets for the next hand.":"Place bets on your phones.";
function phoneHtml(v,id){
  const s=v.seats.find(x=>x.id===id); if(!s) return '<h1 id="status">Table full: waiting for a seat</h1>';
  const over=v.phase==="over", most=Math.min(B.MAX,s.chips);
  let h='<h1 id="status" role="status" class="tight'+(over?" late":"")+'"'+(over?hold(v).replace(' class="late"',""):"")+'>'+(over?say(v)+(s.paid?": you "+signed(s.net):""):s.bet.amt?"Waiting for the deal":"Place your bet")+'</h1>'+
    hand("Player",v.player,v.pt,over&&v.winner==="P",v,"P")+hand("Banker",v.banker,v.bt,over&&v.winner==="B",v,"B")+'<div'+(over?hold(v):"")+'>'+trail(v)+'</div>'+
    '<p class="purse">Chips <b id="bank"'+(over?hold(v):"")+'>'+$m(s.chips)+'</b></p><div class="sides">'+Object.keys(G.SIDES).map(k=>'<button id="side'+k+'" class="'+(s.bet.side===k?"":"plain")+'" '+B.cmd({a:"bet",side:k,amt:s.bet.amt})+'>'+G.SIDES[k]+'<small>'+(k==="P"?"pays 1 to 1":k==="B"?"pays 19 to 20":"pays 8 to 1")+'</small></button>').join("")+'</div>'+
    '<div class="seat"><b>Bet: <span id="mybet">'+(s.bet.amt?G.SIDES[s.bet.side]+" "+$m(s.bet.amt):"sitting out")+'</span></b><div class="row">'+
    [5,25,100].map(c=>{ const x=Math.min(most,Math.max(v.min,s.bet.amt+c)); return B.chip(c,B.cmd({a:"bet",side:s.bet.side,amt:x})+(most<v.min||x===s.bet.amt?" disabled":"")); }).join("")+
    '<button class="plain" id="clear" '+B.cmd({a:"bet",side:s.bet.side,amt:0})+'>Sit out</button></div><small class="dim">Table '+$m(v.min)+' to '+$m(B.MAX)+'. A tie returns Player and Banker bets. Your bet stays until you change it.</small></div>';
  return h;
}
G.table={autoLabel:"Deal automatically",next:"deal",newGame:old=>old&&old.v===1&&old.shoe?old:G.newGame(),command,main,skip:null,view,tableHtml,status,phoneHtml,leave:()=>true,options:[]};
})(typeof window!=="undefined"?window:globalThis);
