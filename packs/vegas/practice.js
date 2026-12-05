"use strict";
/* practice.js: one player against the dealer on one device, with play chips and a basic strategy coach. No network. */
(function(){
const $=id=>document.getElementById(id), G=Games.blackjack, MOVES=["hit","stand","double","split"], KEY="gt-practice";
const fresh=()=>({game:G.newGame({hitSoft17:true}),chips:1000,right:0,asked:0,bet:"15"});
let s=null; try{ s=JSON.parse(localStorage.getItem(KEY)); }catch(e){}
if(!s||!s.game||s.game.v!==2) s=fresh();
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(s)); }catch(e){} };
let note="";
const me=()=>s.game.players[0];
/* chips not already riding on the table */
const free=()=>s.chips-(s.game.phase==="playing"?me().hands.reduce((t,h)=>t+h.bet,0):0);
function allowed(){ const a=G.actions(s.game,"me"); if(!a.length) return a; const need=me().hands[me().at].bet; return a.filter(x=>(x!=="double"&&x!=="split")||free()>=need); }
const best=()=>G.advice(me().hands[me().at].cards,s.game.dealer[0],allowed(),s.game.opts.hitSoft17);
function settle(){ if(s.game.phase==="over"&&!s.game.paid){ s.game.paid=true; s.last=me().hands.reduce((t,h)=>t+h.pay,0); s.chips+=s.last; } }
function render(){
  const g=s.game, v=G.view(g), p=v.players[0], playing=g.phase==="playing", a=allowed();
  $("dc").innerHTML=p?v.dealer.cards.map(Cards.html).join(""):""; $("dt").textContent=p?v.dealer.total:"";
  $("hands").innerHTML=p?G.handsHtml(p,G.mine):'<div class="cards"></div>';
  $("bank").textContent="· "+s.chips+" chips";
  $("status").textContent=playing?"Your turn":g.phase==="over"?(s.last>0?"You won "+s.last:s.last<0?"You lost "+(-s.last):"Even"):"Place your bet";
  $("coach").textContent=note;
  $("betting").hidden=playing; $("deal").disabled=s.chips<+$("bet").value;
  for(const m of MOVES) $(m).disabled=!a.includes(m);
  $("hint").disabled=!playing;
  $("score").textContent=s.asked?"Right plays: "+s.right+" of "+s.asked+" ("+Math.round(100*s.right/s.asked)+"%)":"";
  $("s17").value=g.opts.hitSoft17?"1":"0"; $("pays").value=String(g.opts.pays); $("s17").disabled=$("pays").disabled=playing;
}
function move(m){
  if(!allowed().includes(m)) return;
  const b=best(), c=me().hands[me().at].cards, what=(G.total(c).soft?"soft ":"")+G.total(c).t, up=s.game.dealer[0].r;
  s.asked++; if(m===b){ s.right++; note="✓ Right: "+m+"."; } else note="✗ Basic strategy says "+b.toUpperCase()+" on "+(b==="split"?"a pair of "+c[0].r+"s":what)+" against a dealer "+up+".";
  G.act(s.game,"me",m); settle(); save(); render();
}
for(const m of MOVES) $(m).onclick=()=>move(m);
$("deal").onclick=()=>{ const bet=+$("bet").value; if(s.chips<bet) return; s.bet=String(bet); note=""; s.game.paid=false; G.deal(s.game,[{id:"me",name:"You",bet}]); settle(); save(); render(); };
$("bet").value=s.bet; $("bet").onchange=render;
$("hint").onclick=()=>{ note="Hint: "+best().toUpperCase()+"."; render(); };
$("s17").onchange=()=>{ s.game.opts.hitSoft17=$("s17").value==="1"; save(); render(); };
$("pays").onchange=()=>{ s.game.opts.pays=+$("pays").value; save(); render(); };
$("reset").onclick=()=>{ if(confirm("Reset chips and score?")){ s=fresh(); note=""; $("bet").value=s.bet; save(); render(); } };
render();
})();
