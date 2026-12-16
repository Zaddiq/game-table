"use strict";
/* phone.js: one player's screen, for any game. Loads the pack for the game the tablet is running, shows what it draws and sends the player's taps back.
   One command is in flight at a time: buttons wait until the tablet says it got the last one. */
(function(){
const $=id=>document.getElementById(id);
const store={get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }};
let code=null, pub=null, priv=null, offs=[], wait=null, timer=null;
const ui={}; let asked=null;   /* ui: whatever a game wants to remember on this phone */
const fail=e=>{ $("err").textContent=e&&e.message||String(e); };
const say=text=>{ $("screen").innerHTML='<h1 id="status">'+text+'</h1>'; $("extra").innerHTML=""; };
function render(){
  if(!pub) return say("The table is closed");
  if(!Packs.ready(pub.game)){ say("Loading the game…"); Packs.load(pub.game).then(()=>{ if(!$("game").hidden) render(); }).catch(fail); return; }
  window.gtCtx={game:pub.game,phase:pub.phase,n:pub.n};
  const G=Games[pub.game].table;
  if(wait&&priv&&priv.ack===wait){ wait=null; clearTimeout(timer); if(G.answered) G.answered(asked,priv.ok,ui); }
  $("screen").innerHTML=G.phoneHtml(pub,Net.uid,ui,priv&&priv.mine);
  $("extra").innerHTML=Packs.api[Packs.of(pub.game).id].phoneExtra(pub,Net.uid);
  if(G.drawn) G.drawn(pub,Net.uid,ui,priv&&priv.mine,$("screen"));
  if(wait) for(const b of $("game").querySelectorAll("[data-cmd]")) b.disabled=true;
  howto(G);
  turnAlert();
}
/* How to play: a button under every game that has no help of its own (a game that does sets T.hasHelp) */
let helpOpen=false, helpGame=null;
function howto(G){ const el=$("howto"), lines=window.Help&&Help[pub.game];
  if(G.hasHelp||!lines){ el.innerHTML=""; return; }
  if(helpGame!==pub.game){ helpGame=pub.game; helpOpen=false; }
  const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");
  el.innerHTML='<button class="plain wide" id="helpbtn" data-help="1">'+(helpOpen?"Hide how to play":"How to play")+'</button>'+(helpOpen?'<div class="howto" id="help"><ol>'+lines.map(x=>"<li>"+esc(x)+"</li>").join("")+"</ol></div>":""); }
$("howto").onclick=e=>{ const b=e.target.closest("button"); if(!b) return; helpOpen=!helpOpen; if(pub&&Packs.ready(pub.game)) howto(Games[pub.game].table); };
/* a gentle nudge when the turn comes round to you: a short buzz (where the phone allows) and a marked tab title */
const baseTitle=document.title; let wasMine=false;
function turnAlert(){ const mine=!!pub&&pub.phase==="playing"&&pub.turnId===Net.uid; document.title=mine?"\u25CF Your turn - "+baseTitle:baseTitle;
  if(mine&&!wasMine&&document.hidden!==undefined){ try{ if(navigator.vibrate) navigator.vibrate(120); }catch(e){} } wasMine=mine; }
function send(c){
  wait=Date.now().toString(36)+Math.random().toString(36).slice(2,6); asked=c;
  clearTimeout(timer); timer=setTimeout(()=>{ wait=null; fail(new Error("The tablet did not answer. Try again.")); render(); },6000);
  $("err").textContent=""; render();
  Net.sendCmd(code,Object.assign({},c,{k:wait})).catch(e=>{ wait=null; render(); fail(e); });
}
function leaveScreen(){ offs.forEach(f=>f()); offs=[]; wait=null; clearTimeout(timer); $("game").hidden=true; $("setup").hidden=false; }
async function join(){
  $("err").textContent=""; $("join").disabled=true;
  try{
    const name=$("name").value.trim(); if(!name) throw new Error("Type your name first.");
    await Net.start(); code=Net.clean($("code").value);
    await Net.joinRoom(code,name);
    store.set("gt-name",name); store.set("gt-code",code);
    $("setup").hidden=true; $("game").hidden=false;
    let was=false;
    offs=[Net.watchPub(code,v=>{ pub=v; render(); }), Net.watchPriv(code,v=>{ priv=v; if(pub) render(); }),
      Net.watchMe(code,m=>{ if(m&&m.name) was=true; else if(was){ leaveScreen(); fail(new Error("You are no longer at the table.")); } })];
  }catch(e){ fail(e); }
  $("join").disabled=false;
}
$("name").value=store.get("gt-name")||""; $("code").value=store.get("gt-code")||"";
{ const q=Net.clean(new URLSearchParams(location.search).get("code")); if(q){ $("code").value=q; if(!$("name").value) $("name").focus(); } }   /* a scanned QR code brings the table name along */
$("join").onclick=join;
/* a button either asks the tablet for something (data-cmd) or only changes this screen (the game's tap) */
const press=e=>{ const b=e.target.closest("button"); if(!b||b.disabled) return; if(b.dataset.confirm&&!confirm(b.dataset.confirm)) return; if(b.dataset.cmd) return send(JSON.parse(b.dataset.cmd)); const G=pub&&Games[pub.game]; if(G&&G.table.tap){ G.table.tap(b.dataset,ui); render(); } };
$("screen").onclick=$("extra").onclick=press;
/* a feedback note also goes to the table's host (when no other command is waiting) */
window.gtSendFeedback=note=>{ if(!wait&&code&&!$("game").hidden) send({a:"feedback",note:{cat:note.cat,text:String(note.text).slice(0,600),game:note.game,phase:note.phase,device:note.device}}); };
$("tomenu").onclick=async()=>{ leaveScreen(); try{ await Net.leaveRoom(code); }catch(e){} location.href="index.html"+(/[?&]net=mem\b/.test(location.search)?"?net=mem":""); };
$("leave").onclick=async()=>{ leaveScreen(); try{ await Net.leaveRoom(code); }catch(e){ fail(e); } };
/* a phone that slept or lost signal sits back down when it wakes */
const back=()=>{ if(!document.hidden&&!$("game").hidden) Net.joinRoom(code,$("name").value.trim()).catch(fail); };
document.addEventListener("visibilitychange",back); window.addEventListener("online",back);
})();
