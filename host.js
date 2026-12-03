"use strict";
/* host.js: the tablet. Holds the real game state, publishes what may be seen, applies what phones ask for. */
(function(){
const $=id=>document.getElementById(id), G=Games.blackjack;
const store={get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let code=null, game=null, joins={}, offs=[], timer=null, left=0;
const fail=e=>{ $("err").textContent=e&&e.message||String(e); };
const seated=()=>Object.entries(joins).filter(([,j])=>j&&j.name).sort((a,b)=>(a[1].t||0)-(b[1].t||0)).map(([id,j])=>({id,name:j.name,on:j.on!==false}));
const players=()=>seated().filter(s=>s.on).slice(0,G.maxPlayers);   /* first come, first seated */
function dealNow(){ stopTimer(); if(G.deal(game,players())) sync(); }
function stopTimer(){ clearInterval(timer); timer=null; }
/* with automatic dealing on, count down after a finished hand; the first hand is always dealt by hand */
function autoDeal(){
  if(!$("auto").checked||!game||game.phase!=="over"||!players().length) return stopTimer();
  if(timer) return;
  left=+$("wait").value;
  timer=setInterval(()=>{ if(--left<=0) dealNow(); else render(); },1000);
}
function sync(){
  autoDeal();
  store.set("gt-game-"+code,JSON.stringify(game));
  render();
  Net.publish(code,shared()).catch(fail);
  for(const s of seated()) Net.sendPriv(code,s.id,G.privateView(game,s.id)).catch(fail);
}
const shared=()=>Object.assign(G.view(game),{seats:players().map(s=>s.id)});
function render(){
  const v=G.view(game), all=seated(), here=all.filter(s=>s.on);
  $("who").textContent=all.length?"At the table: "+all.map(s=>s.name+(s.on?"":" (away)")).join(", "):"Waiting for phones. Choose Join with phone and type the table name.";
  $("dc").innerHTML=v.dealer.cards.filter(c=>c!==undefined&&v.phase!=="waiting").map(Cards.html).join("");
  $("dt").textContent=v.phase==="waiting"?"":v.dealer.total;
  $("seats").innerHTML=v.players.map(p=>'<div class="seat'+(v.turn===p.id?" turn":"")+'"><b>'+esc(p.name)+'</b>'+G.handsHtml(p,G.words)+'<div>'+(v.turn===p.id?"Your turn":"&nbsp;")+'</div><small class="dim">Won '+p.tally.w+' · Lost '+p.tally.l+' · Push '+p.tally.p+'</small></div>').join("");
  const t=v.players.find(p=>p.id===v.turn);
  $("msg").textContent=v.phase==="playing"?t.name+" to play.":v.phase==="over"?"Hand over."+(timer?" Next deal in "+left+"…":""):"";
  $("deal").disabled=v.phase==="playing"||!here.length;
  $("deal").textContent=v.phase==="over"?"Deal next hand":"Deal";
  $("skip").hidden=v.phase!=="playing";
  if(here.length>G.maxPlayers) $("msg").textContent+=" The table seats "+G.maxPlayers+"; others wait for an open seat.";
}
async function open(){
  $("err").textContent=""; $("open").disabled=true;
  try{
    await Net.start(); code=await Net.openRoom($("code").value);
    store.set("gt-host-code",code);
    game=null; try{ game=JSON.parse(store.get("gt-game-"+code)); }catch(e){}
    if(!game||game.v!==2) game=Object.assign(G.newGame(),game?{tally:game.tally,n:game.n+1}:{});
    $("tn").textContent=code; $("setup").hidden=true; $("game").hidden=false;
    await Net.publish(code,shared());
    offs=[Net.watchJoins(code,j=>{ joins=j||{}; sync(); }),
      Net.watchCmds(code,all=>{ for(const [id,c] of Object.entries(all||{})) if(c&&c.n===game.n&&G.act(game,id,c.a)){ sync(); break; } })];
  }catch(e){ fail(e); }
  $("open").disabled=false;
}
$("code").value=store.get("gt-host-code")||"";
$("open").onclick=open;
$("deal").onclick=dealNow;
$("auto").checked=store.get("gt-auto")==="1"; $("wait").value=store.get("gt-wait")||"8";
$("auto").onchange=$("wait").onchange=()=>{ store.set("gt-auto",$("auto").checked?"1":"0"); store.set("gt-wait",$("wait").value); stopTimer(); autoDeal(); render(); };
$("skip").onclick=()=>{ const t=G.view(game).turn; if(t&&G.act(game,t,"stand")) sync(); };
$("close").onclick=async()=>{ if(!confirm("Close the table? Scores are cleared.")) return; stopTimer(); offs.forEach(f=>f()); try{ await Net.closeRoom(code); }catch(e){ fail(e); } store.set("gt-game-"+code,"null"); $("game").hidden=true; $("setup").hidden=false; };
})();
