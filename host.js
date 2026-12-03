"use strict";
/* host.js: the tablet. Holds the real game state, publishes what may be seen, applies what phones ask for. */
(function(){
const $=id=>document.getElementById(id), G=Games.blackjack;
const store={get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let code=null, game=null, joins={}, offs=[];
const fail=e=>{ $("err").textContent=e&&e.message||String(e); };
const seated=()=>Object.entries(joins).filter(([,j])=>j&&j.name).sort((a,b)=>(a[1].t||0)-(b[1].t||0)).map(([id,j])=>({id,name:j.name,on:j.on!==false}));
function sync(){
  store.set("gt-game-"+code,JSON.stringify(game));
  render();
  const v=G.view(game);
  Net.publish(code,v).catch(fail);
  for(const s of seated()) Net.sendPriv(code,s.id,G.privateView(game,s.id)).catch(fail);
}
function render(){
  const v=G.view(game), all=seated(), here=all.filter(s=>s.on);
  $("who").textContent=all.length?"At the table: "+all.map(s=>s.name+(s.on?"":" (away)")).join(", "):"Waiting for phones. Choose Join with phone and type the table name.";
  $("dc").innerHTML=v.dealer.cards.filter(c=>c!==undefined&&v.phase!=="waiting").map(Cards.html).join("");
  $("dt").textContent=v.phase==="waiting"?"":v.dealer.total;
  $("seats").innerHTML=v.players.map(p=>'<div class="seat'+(v.turn===p.id?" turn":"")+'"><b>'+esc(p.name)+'</b> '+p.total+'<div class="cards">'+p.cards.map(Cards.html).join("")+'</div><div>'+(p.result?"<b>"+G.words[p.result]+"</b>":v.turn===p.id?"Your turn":"&nbsp;")+'</div><small class="dim">Won '+p.tally.w+' · Lost '+p.tally.l+' · Push '+p.tally.p+'</small></div>').join("");
  const t=v.players.find(p=>p.id===v.turn);
  $("msg").textContent=v.phase==="playing"?t.name+" to play.":v.phase==="over"?"Hand over.":"";
  $("deal").disabled=v.phase==="playing"||!here.length;
  $("deal").textContent=v.phase==="over"?"Deal next hand":"Deal";
  $("skip").hidden=v.phase!=="playing";
  if(here.length>G.maxPlayers) $("msg").textContent+=" Only the first "+G.maxPlayers+" players are dealt in.";
}
async function open(){
  $("err").textContent=""; $("open").disabled=true;
  try{
    await Net.start(); code=await Net.openRoom($("code").value);
    store.set("gt-host-code",code);
    game=null; try{ game=JSON.parse(store.get("gt-game-"+code)); }catch(e){}
    if(!game) game=G.newGame();
    $("tn").textContent=code; $("setup").hidden=true; $("game").hidden=false;
    await Net.publish(code,G.view(game));
    offs=[Net.watchJoins(code,j=>{ joins=j||{}; sync(); }),
      Net.watchCmds(code,all=>{ for(const [id,c] of Object.entries(all||{})) if(c&&c.n===game.n&&G.act(game,id,c.a)){ sync(); break; } })];
  }catch(e){ fail(e); }
  $("open").disabled=false;
}
$("code").value=store.get("gt-host-code")||"";
$("open").onclick=open;
$("deal").onclick=()=>{ if(G.deal(game,seated().filter(s=>s.on))) sync(); };
$("skip").onclick=()=>{ const t=G.view(game).turn; if(t&&G.act(game,t,"stand")) sync(); };
$("close").onclick=async()=>{ if(!confirm("Close the table? Scores are cleared.")) return; offs.forEach(f=>f()); try{ await Net.closeRoom(code); }catch(e){ fail(e); } store.set("gt-game-"+code,"null"); $("game").hidden=true; $("setup").hidden=false; };
})();
