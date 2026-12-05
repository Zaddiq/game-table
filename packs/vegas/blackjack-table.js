"use strict";
/* Blackjack at the table: betting with chips around the rules in blackjack.js, and what the tablet and phones show.
   t = {game, bank}; people = [{id,name}] connected, in seat order. */
(function(root){
const G=root.Games.blackjack, B=root.Bank, $m=B.money;
const seats=people=>people.slice(0,G.maxPlayers);
const ready=(t,people)=>seats(people).filter(p=>{ const b=t.bank.bet[p.id]||0; return b>=t.bank.min&&b<=B.get(t.bank,p.id); }).map(p=>({id:p.id,name:p.name,bet:t.bank.bet[p.id]}));
function settle(t){ const g=t.game; if(g.phase!=="over"||g.paid) return; g.paid=true;
  for(const p of g.players){ const net=p.hands.reduce((s,h)=>s+h.pay,0); B.add(t.bank,p.id,net); B.houseTook(t.bank,"blackjack",net); p.net=net; if((t.bank.bet[p.id]||0)>B.get(t.bank,p.id)) t.bank.bet[p.id]=0; } }
function allowed(t,id){ const g=t.game, a=G.actions(g,id); if(!a.length) return a;
  const p=g.players[g.turn], free=B.get(t.bank,id)-p.hands.reduce((s,h)=>s+h.bet,0);
  return a.filter(x=>(x!=="double"&&x!=="split")||free>=p.hands[p.at].bet); }
function command(t,id,c,people){
  if(c.a==="bet"){ const x=+c.amt; if(!seats(people).some(p=>p.id===id)) return false;
    if(x!==0&&!(x>=t.bank.min&&x<=Math.min(B.MAX,B.get(t.bank,id)))) return false; t.bank.bet[id]=x; t.game.n++; return true; }
  if(c.n!==t.game.n||!allowed(t,id).includes(c.a)) return false;
  G.act(t.game,id,c.a); settle(t); return true;
}
const main={label:t=>t.game.phase==="over"?"Deal next hand":"Deal", can:(t,people)=>t.game.phase!=="playing"&&ready(t,people).length>0,
  run(t,people){ if(!this.can(t,people)) return false; t.game.paid=false; G.deal(t.game,ready(t,people)); settle(t); return true; },
  auto:(t,people)=>t.game.phase==="over"&&ready(t,people).length>0};
const skip={label:"Stand for this player", can:t=>t.game.phase==="playing", run:t=>{ const id=G.view(t.game).turn; if(!id||!G.act(t.game,id,"stand")) return false; settle(t); return true; }};
function view(t,people){
  const v=G.view(t.game); v.actions=v.turn?allowed(t,v.turn):[];
  v.seats=seats(people).map(p=>({id:p.id,name:p.name,chips:B.get(t.bank,p.id),bet:t.bank.bet[p.id]||0}));
  v.players.forEach((p,i)=>{ p.net=t.game.players[i].net; p.bet=t.game.players[i].hands.reduce((s,h)=>s+h.bet,0); });
  return v;
}
const net=x=>x>0?"won "+$m(x):x<0?"lost "+$m(-x):"even";
function tableHtml(v){
  const dealt=v.phase!=="waiting";
  return '<div class="seat"><b>Dealer</b> '+(dealt?v.dealer.total:"")+'<div class="cards">'+(dealt?v.dealer.cards.map(root.Cards.html).join(""):"")+'</div></div><div id="seats">'+
  v.seats.map(s=>{ const p=v.players.find(x=>x.id===s.id);
    return '<div class="seat'+(v.turn===s.id?" turn":"")+'"><b>'+B.esc(s.name)+'</b> <span class="dim">'+$m(s.chips)+' · '+(s.bet?"bets "+$m(s.bet):"sitting out")+'</span>'+(p?G.handsHtml(p,G.words)+(v.phase==="over"?"<b>"+net(p.net)+"</b>":"At risk "+$m(p.bet)):'<div class="cards"></div>')+'</div>'; }).join("")+'</div>';
}
const status=(t,v)=>{ if(v.phase==="playing") return v.players.find(p=>p.id===v.turn).name+" to play."; return (v.phase==="over"?"Hand over. ":"")+"Place bets on your phones."; };
function phoneHtml(v,id){
  const s=v.seats.find(x=>x.id===id), p=v.players.find(x=>x.id===id), dealt=v.phase!=="waiting", playing=v.phase==="playing", turn=v.players.find(x=>x.id===v.turn);
  if(!s&&!p) return '<h1 id="status">Table full: waiting for a seat</h1>';
  const head=playing?(!p?"You're in on a later hand":v.turn===id?"Your turn":"Waiting for "+B.esc(turn.name)):p&&v.phase==="over"?"You "+net(p.net):s.bet?"Waiting for the deal":"Place your bet";
  let h='<h1 id="status" role="status">'+head+'</h1><div class="seat"><b>Dealer</b> <span>'+(dealt?v.dealer.total:"")+'</span><div class="cards" id="dc">'+(dealt?v.dealer.cards.map(root.Cards.html).join(""):"")+'</div></div>'+
    '<div class="seat'+(v.turn===id?" turn":"")+'"><b>You</b> <span class="dim" id="bank">'+(s?$m(s.chips):"")+'</span><div id="hands">'+(p?G.handsHtml(p,G.mine):'<div class="cards"></div>')+'</div></div>';
  if(playing&&p) return h+'<div class="moves">'+["hit","stand","double","split"].map(a=>'<button id="'+a+'" '+B.cmd({a,n:v.n})+(v.turn===id&&v.actions.includes(a)?"":" disabled")+'>'+a[0].toUpperCase()+a.slice(1)+'</button>').join("")+'</div>';
  if(!s) return h;
  const most=Math.min(B.MAX,s.chips);
  h+='<div class="seat"><b>Bet each hand: <span id="mybet">'+(s.bet?$m(s.bet):"sitting out")+'</span></b><div class="row">'+
    [5,25,100].map(c=>{ const x=Math.min(most,Math.max(v.min,s.bet+c)); return B.chip(c,B.cmd({a:"bet",amt:x})+(most<v.min||x===s.bet?" disabled":"")); }).join("")+
    '<button class="plain" id="clear" '+B.cmd({a:"bet",amt:0})+'>Sit out</button></div><small class="dim">Table '+$m(v.min)+' to '+$m(B.MAX)+'. Your bet stays until you change it.</small></div>';
  return h;
}
G.table={autoLabel:"Deal automatically",next:"deal",newGame:old=>old&&old.v===2?old:G.newGame({hitSoft17:true}),command,main,skip,view,tableHtml,status,phoneHtml,
  leave:t=>t.game.phase!=="playing",
  options:[{key:"hitSoft17",label:"Dealer on soft 17",choices:[["true","hits"],["false","stands"]]},{key:"pays",label:"Blackjack pays",choices:[["1.5","3 to 2"],["1.2","6 to 5"]]}]};
})(typeof window!=="undefined"?window:globalThis);
