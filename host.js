"use strict";
/* host.js: the tablet, for any game. It knows no game: a pack (see packs.js) is loaded when its game is picked. */
(function(){
const $=id=>document.getElementById(id);
const store={get(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }, set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }};
let code=null, t=null, G=null, P=null, joins={}, offs=[], timer=null, left=0;
const fail=e=>{ $("err").textContent=e&&e.message||String(e); };
const seated=()=>Object.entries(joins).filter(([,j])=>j&&j.name).sort((a,b)=>(a[1].t||0)-(b[1].t||0)).map(([id,j])=>({id,name:j.name,on:j.on!==false}));
const people=()=>seated().filter(s=>s.on);   /* first come, first seated */
const shared=()=>P.extend(t,G.table.view(t,people()));
function stopTimer(){ clearInterval(timer); timer=null; }
function runMain(){ stopTimer(); if(G.table.main.run(t,people())) sync(); }
/* with automatic play on, count down to the next deal or roll; the first one is always started by hand */
function autoPlay(){
  if(!$("auto").checked||!G.table.main.auto(t,people())) return stopTimer();
  if(timer) return;
  left=+$("wait").value; timer=setInterval(()=>{ if(--left<=0) runMain(); else render(); },1000);
}
function sync(){
  autoPlay();
  const v=shared(); store.set("gt-table-"+code,t); render(v);
  Net.publish(code,v).catch(fail);
  for(const s of people()) Net.sendPriv(code,s.id,{ack:t.seen[s.id]||null,ok:t.ok[s.id]}).catch(fail);
}
function render(v){
  v=v||shared(); const all=seated(), M=G.table.main, K=G.table.skip;
  $("who").textContent=all.length?"At the table: "+all.map(s=>s.name+(s.on?"":" (away)")).join(", "):"Waiting for phones. Choose Join with phone and type the table name.";
  $("board").innerHTML=G.table.tableHtml(v);
  $("footer").textContent=P.footer(t);
  $("msg").textContent=G.table.status(t,v)+(timer?" Next "+G.table.next+" in "+left+"…":"")+(people().length>G.maxPlayers?" The table seats "+G.maxPlayers+"; others wait for an open seat.":"");
  $("main").textContent=M.label(t); $("main").disabled=!M.can(t,people());
  $("skip").hidden=!K||!K.can(t); if(K) $("skip").textContent=K.label;
}
const select=(attr,key,label,choices,now)=>'<label>'+label+' <select '+attr+'="'+key+'">'+choices.map(c=>'<option value="'+c[0]+'"'+(String(now)===c[0]?" selected":"")+'>'+c[1]+'</option>').join("")+'</select></label>';
function start(id){
  G=Games[id]; P=Packs.api[Packs.of(id).id]; P.init(t); t.id=id; t.game=G.table.newGame(t.games[id]); store.set("gt-pick",id);
  $("gname").textContent=G.name; $("autolabel").textContent=G.table.autoLabel;
  $("opts").innerHTML=P.options.map(o=>select("data-pack",o.key,o.label,o.choices,o.get(t))).join("")+G.table.options.map(o=>select("data-opt",o.key,o.label,o.choices,t.game.opts[o.key])).join("");
}
const keep=()=>{ t.games[t.id]=t.game; };
function onCmds(all){
  let changed=false;
  for(const [id,c] of Object.entries(all||{})){
    if(!c||!c.k||t.seen[id]===c.k) continue;
    t.seen[id]=c.k; changed=true;
    const own=P.command(t,id,c); t.ok[id]=own!==undefined?own:G.table.command(t,id,c,people());
  }
  if(changed){ keep(); sync(); }
}
async function open(){
  $("err").textContent=""; $("open").disabled=true;
  try{
    const id=$("pick").value; await Packs.load(id);
    await Net.start(); code=await Net.openRoom($("code").value);
    store.set("gt-host-code",code);
    t=Object.assign({games:{},seen:{},ok:{}},store.get("gt-table-"+code));
    start(id); keep();
    $("tn").textContent=code; $("setup").hidden=true; $("game").hidden=false;
    await Net.publish(code,shared());
    offs.forEach(f=>f());
    offs=[Net.watchJoins(code,j=>{ joins=j||{}; sync(); }), Net.watchCmds(code,onCmds)];
  }catch(e){ fail(e); }
  $("open").disabled=false;
}
function toSetup(){ stopTimer(); offs.forEach(f=>f()); offs=[]; $("game").hidden=true; $("setup").hidden=false; }
$("code").value=store.get("gt-host-code")||"";
$("pick").innerHTML=Packs.list.map(p=>'<optgroup label="'+p.name+'">'+p.games.map(g=>'<option value="'+g.id+'">'+g.name+'</option>').join("")+'</optgroup>').join("");
if(Packs.of(store.get("gt-pick"))) $("pick").value=store.get("gt-pick");
$("auto").checked=!!store.get("gt-auto"); if(store.get("gt-wait")) $("wait").value=store.get("gt-wait");
$("open").onclick=open;
$("main").onclick=runMain;
$("skip").onclick=()=>{ if(G.table.skip.run(t)){ keep(); sync(); } };
$("auto").onchange=$("wait").onchange=()=>{ store.set("gt-auto",$("auto").checked); store.set("gt-wait",$("wait").value); stopTimer(); sync(); };
$("opts").onchange=e=>{ const d=e.target.dataset;
  if(d.pack){ P.options.find(o=>o.key===d.pack).set(t,e.target.value); stopTimer(); sync(); }
  else if(d.opt){ t.game.opts[d.opt]=JSON.parse(e.target.value); keep(); sync(); } };
$("change").onclick=()=>{ if(!G.table.leave(t)) return fail(new Error("Finish this hand first.")); $("err").textContent=""; keep(); sync(); toSetup(); };
$("close").onclick=async()=>{ if(!confirm("Close the table? "+P.closeWarning)) return; toSetup(); try{ await Net.closeRoom(code); }catch(e){ fail(e); } store.set("gt-table-"+code,null); };
})();
