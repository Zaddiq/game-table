"use strict";
/* phone.js: one player's screen. Shows what the tablet sends and asks the tablet to make moves. */
(function(){
const $=id=>document.getElementById(id), G=Games.blackjack;
const store={get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }};
let code=null, pub=null, priv=null, offs=[], sent=-1;
const fail=e=>{ $("err").textContent=e&&e.message||String(e); };
function render(){
  if(!pub){ $("status").textContent="The table is closed"; $("hit").disabled=$("stand").disabled=true; return; }
  const me=pub.players.find(p=>p.id===Net.uid), turn=pub.players.find(p=>p.id===pub.turn);
  $("me").textContent=$("name").value;
  $("total").textContent=me?(me.soft&&me.total<21?"soft ":"")+me.total:"";
  $("hand").innerHTML=me?me.cards.map(Cards.html).join(""):"";
  const dealt=pub.phase!=="waiting";
  $("dc").innerHTML=dealt?pub.dealer.cards.map(Cards.html).join(""):""; $("dt").textContent=dealt?pub.dealer.total:"";
  $("tally").textContent=me?"Won "+me.tally.w+" · Lost "+me.tally.l+" · Push "+me.tally.p:"";
  $("status").textContent=!dealt?"Waiting for the deal":!me?"You're in on the next hand":me.result?{win:"You win",lose:"You lose",push:"Push",blackjack:"Blackjack!"}[me.result]:turn===me?"Your turn":"Waiting for "+turn.name;
  $("mine").classList.toggle("turn",!!me&&turn===me);
  /* buttons work only when the private note matches the public move number and that move has not been sent yet */
  const ok=a=>priv&&priv.n===pub.n&&sent!==pub.n&&priv.actions.includes(a);
  $("hit").disabled=!ok("hit"); $("stand").disabled=!ok("stand");
}
function send(a){ sent=pub.n; render(); Net.sendCmd(code,{a,n:pub.n}).catch(e=>{ sent=-1; render(); fail(e); }); }
function leaveScreen(){ offs.forEach(f=>f()); offs=[]; $("game").hidden=true; $("setup").hidden=false; }
async function join(){
  $("err").textContent=""; $("join").disabled=true;
  try{
    const name=$("name").value.trim(); if(!name) throw new Error("Type your name first.");
    await Net.start(); code=Net.clean($("code").value);
    await Net.joinRoom(code,name);
    store.set("gt-name",name); store.set("gt-code",code);
    $("setup").hidden=true; $("game").hidden=false; sent=-1;
    let was=false;
    offs=[Net.watchPub(code,v=>{ pub=v; render(); }), Net.watchPriv(code,v=>{ priv=v; if(pub) render(); }),
      Net.watchMe(code,m=>{ if(m&&m.name) was=true; else if(was){ leaveScreen(); fail(new Error("You are no longer at the table.")); } })];
  }catch(e){ fail(e); }
  $("join").disabled=false;
}
$("name").value=store.get("gt-name")||""; $("code").value=store.get("gt-code")||"";
$("join").onclick=join; $("hit").onclick=()=>send("hit"); $("stand").onclick=()=>send("stand");
$("leave").onclick=async()=>{ leaveScreen(); try{ await Net.leaveRoom(code); }catch(e){ fail(e); } };
/* a phone that slept or lost signal sits back down when it wakes */
const back=()=>{ if(!document.hidden&&!$("game").hidden) Net.joinRoom(code,$("name").value.trim()).catch(fail); };
document.addEventListener("visibilitychange",back); window.addEventListener("online",back);
})();
