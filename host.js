"use strict";
/* host.js: the table keeper, for any game: a shared tablet, or (with ?me=1) a phone that hosts and plays. It knows no game: a pack (see packs.js) is loaded when its game is picked. */
(function(){
const $=id=>document.getElementById(id);
const SOLO=/[?&]solo=1\b/.test(location.search);   /* one player, no network at all */
const MINE=SOLO||/[?&]me=1\b/.test(location.search);   /* this device is also a player */
const ui={}; let myName="", shown={}, lock=null;
const store={get(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }, set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }};
let code=null, t=null, G=null, P=null, joins={}, offs=[], timer=null, left=0, thinking=null;
const fail=e=>{ $("err").textContent=e&&e.message||String(e); };
const seated=()=>Object.entries(Object.assign({},joins,MINE&&Net.uid?{[Net.uid]:{name:myName,on:true,t:0}}:null)).filter(([,j])=>j&&j.name).sort((a,b)=>(a[1].t||0)-(b[1].t||0)).map(([id,j])=>({id,name:j.name,on:j.on!==false}));
const people=()=>seated().filter(s=>s.on);   /* first come, first seated */
const shared=()=>{ window.gtCtx={game:t.id,phase:t.game&&t.game.phase,n:t.game&&t.game.n}; return P.extend(t,G.table.view(t,people())); };
function stopTimer(){ clearInterval(timer); timer=null; }
function runMain(){ stopTimer(); if(G.table.main.run(t,people())) sync(); }
/* with automatic play on, count down to the next deal or roll; the first one is always started by hand */
function autoPlay(){
  if(!$("auto").checked||!G.table.main.auto(t,people())) return stopTimer();
  if(timer) return;
  left=+$("wait").value; timer=setInterval(()=>{ if(--left<=0) runMain(); else render(); },1000);
}
/* a game with computer players lets them move after a short pause: always if it says so, otherwise only when playing alone */
function computer(){ if(!G.table.bot||thinking) return; thinking=setTimeout(()=>{ thinking=null; if(G.table.bot(t)){ keep(); sync(); } },G.table.botDelay?G.table.botDelay(t):1200); }
const secret=id=>G.table.privateView?G.table.privateView(t,id):null;   /* what only that player may see */
function sync(){
  autoPlay();
  const v=shared(); store.set("gt-table-"+code,t); render(v);
  if(SOLO||G.table.botsAlways) computer();
  if(SOLO) return;
  Net.publish(code,v).catch(fail);
  for(const s of people()) if(!(MINE&&s.id===Net.uid)) Net.sendPriv(code,s.id,{ack:t.seen[s.id]||null,ok:t.ok[s.id],mine:secret(s.id)}).catch(fail);
}
/* only redraw what changed, so a countdown tick cannot swallow a tap */
function put(id,html){ if(shown[id]!==html){ shown[id]=html; $(id).innerHTML=html; } }
function render(v){
  v=v||shared(); const all=seated(), M=G.table.main, K=G.table.skip;
  $("who").textContent=all.length?"At the table: "+all.map(s=>s.name+(s.on?"":" (away)")).join(", "):"Waiting for phones. Choose Join with phone and type the table name.";
  put("board",G.table.tableHtml(v));
  if(MINE){ const own=secret(Net.uid); put("screen",G.table.phoneHtml(v,Net.uid,ui,own)); put("extra",P.phoneExtra(v,Net.uid)); if(G.table.drawn) G.table.drawn(v,Net.uid,ui,own,$("screen")); }
  else if(G.table.drawn) G.table.drawn(v,null,ui,null,null);   /* the shared screen may make noises too */
  $("footer").textContent=P.footer(t);
  $("msg").textContent=G.table.status(t,v)+(timer?" Next "+G.table.next+" in "+left+"…":"")+(people().length>G.maxPlayers?" The table seats "+G.maxPlayers+"; others wait for an open seat.":"");
  $("main").textContent=M.label(t); $("main").disabled=!M.can(t,people());
  $("skip").hidden=!K||!K.can(t)||(MINE&&v.turn===Net.uid); if(K) $("skip").textContent=K.label;
  $("main").hidden=(MINE&&(v.shooter===Net.uid||(!!M.onPhone&&M.onPhone(v,Net.uid))))||(!!M.quiet&&$("main").disabled);   /* your own screen already has that button */
}
const select=(attr,key,label,choices,now)=>'<label>'+label+' <select '+attr+'="'+key+'">'+choices.map(c=>'<option value="'+c[0]+'"'+(String(now)===c[0]?" selected":"")+'>'+c[1]+'</option>').join("")+'</select></label>';
function start(id){
  G=Games[id]; P=Packs.api[Packs.of(id).id]; P.init(t); t.id=id; t.game=G.table.newGame(t.games[id]); store.set("gt-pick",id);
  $("gname").textContent=G.name; $("autolabel").textContent=G.table.autoLabel; $("autorow").hidden=!G.table.autoLabel;
  $("opts").innerHTML=P.options.map(o=>select("data-pack",o.key,o.label,o.choices,o.get(t))).join("")+G.table.options.map(o=>select("data-opt",o.key,o.label,o.choices,t.game.opts[o.key])).join("");
}
const keep=()=>{ t.games[t.id]=t.game; };
function apply(id,c){
  t.seen[id]=c.k;
  if(c.a==="feedback"){ const n=c.note||{}, who=(seated().find(p=>p.id===id)||{}).name||"";
    if(window.GTFeedback&&n.text) GTFeedback.add({cat:String(n.cat||"idea").slice(0,12),text:String(n.text).slice(0,600),game:String(n.game||"").slice(0,20),phase:String(n.phase||"").slice(0,12),device:String(n.device||"").slice(0,30),who});
    t.ok[id]=true; return true; }
  const own=P.command(t,id,c); t.ok[id]=own!==undefined?own:G.table.command(t,id,c,people());
  return t.ok[id];
}
function onCmds(all){
  let changed=false;
  for(const [id,c] of Object.entries(all||{})){
    if(!c||!c.k||t.seen[id]===c.k||(MINE&&id===Net.uid)) continue;
    apply(id,c); changed=true;
  }
  if(changed){ keep(); sync(); }
}
/* the host's own taps go straight into the table */
function press(e){
  const b=e.target.closest("button"); if(!b||b.disabled) return;
  if(b.dataset.cmd){ const c=Object.assign(JSON.parse(b.dataset.cmd),{k:"me"+Date.now()+Math.random()}), ok=apply(Net.uid,c); if(G.table.answered) G.table.answered(c,ok,ui); keep(); sync(); }
  else if(G.table.tap){ G.table.tap(b.dataset,ui); render(); }
}
/* a phone that is the table should not doze off; not every browser allows this */
async function stayAwake(){ if(!MINE||document.hidden||$("game").hidden) return; try{ lock=await navigator.wakeLock.request("screen"); }catch(e){} }
async function open(){
  $("err").textContent=""; $("open").disabled=true;
  try{
    if(SOLO) myName="You";
    else if(MINE){ myName=$("name").value.trim(); if(!myName) throw new Error("Type your name first."); store.set("gt-myname",myName); }
    const id=$("pick").value; await Packs.load(id);
    if(SOLO){ Net.uid="solo"; code="_SOLO"; }
    else { await Net.start(); code=await Net.openRoom($("code").value); store.set("gt-host-code",code); }
    t=Object.assign({games:{},seen:{},ok:{}},store.get("gt-table-"+code));
    start(id); keep();
    if(!SOLO&&!MINE){ try{ QR.draw($("qrsmall"),joinUrl(),150); $("qrmt").textContent=code; $("qrmini").hidden=false; }catch(e){} }
    $("tn").textContent=code; $("setup").hidden=true; $("game").hidden=false; shown={};
    if(SOLO){ $("settingsname").textContent="Settings"; keep(); sync(); }
    else if(MINE){ $("settingsname").textContent="Host settings · table "+code; stayAwake(); }
    if(!SOLO){
      await Net.publish(code,shared());
      offs.forEach(f=>f());
      offs=[Net.watchJoins(code,j=>{ joins=j||{}; sync(); }), Net.watchCmds(code,onCmds)];
    }
  }catch(e){ fail(e); }
  $("open").disabled=false;
}
function toSetup(){ if(G&&G.table.stop) G.table.stop(); if(lock){ lock.release().catch(()=>{}); lock=null; } stopTimer(); clearTimeout(thinking); thinking=null; offs.forEach(f=>f()); offs=[]; $("game").hidden=true; $("setup").hidden=false; }
$("code").value=store.get("gt-host-code")||"";
$("pick").innerHTML=Packs.list.map(p=>'<optgroup label="'+p.name+'">'+p.games.map(g=>'<option value="'+g.id+'">'+g.name+'</option>').join("")+'</optgroup>').join("");
if(Packs.of(store.get("gt-pick"))) $("pick").value=store.get("gt-pick");
$("auto").checked=!!store.get("gt-auto"); if(store.get("gt-wait")) $("wait").value=store.get("gt-wait");
$("open").onclick=open;
if(MINE){   /* your own hand or felt on top, the shared view and the host's controls folded underneath */
  document.title="Game Table: Host and play"; $("setuptitle").textContent="Host and play on this phone";
  $("mine").hidden=false; $("name").value=store.get("gt-myname")||"";
  $("title").hidden=$("who").hidden=true; $("player").hidden=$("others").hidden=false; $("settings").open=false;
  $("others").appendChild($("board")); $("settings").insertBefore($("who"),$("settings").children[1]); $("who").hidden=false;
  $("screen").onclick=$("extra").onclick=press;
  document.addEventListener("visibilitychange",stayAwake);
}
if(SOLO){   /* no table name, nobody else to list */
  document.title="Game Table: Play by myself"; $("setuptitle").textContent="Play by myself";
  $("mine").hidden=$("codebox").hidden=$("others").hidden=$("who").hidden=true; $("open").textContent="Play";
  $("close").textContent="Reset everything"; $("showqr").hidden=true;
}
/* a QR code for the join page: scan it with a phone camera to open phone.html with this table's name already typed in */
function joinUrl(){ const u=new URL("phone.html",location.href); u.search="?code="+encodeURIComponent(code)+(/[?&]net=mem\b/.test(location.search)?"&net=mem":""); u.hash=""; return u.href; }
$("showqr").onclick=()=>{ if(!code||SOLO) return; const url=joinUrl(); try{ QR.draw($("qrcanvas"),url,Math.min(560,Math.floor(Math.min(innerWidth,innerHeight)*0.8))); }catch(e){ return fail(e); } $("qrtable").textContent=code; $("qrurl").textContent=url; $("qrbig").hidden=false; };
$("qrclose").onclick=$("qrbig").onclick=e=>{ if(e.target===$("qrbig")||e.target===$("qrclose")) $("qrbig").hidden=true; };
$("tomenu").onclick=async()=>{ if(!SOLO&&!confirm("Go back to the menu? This table closes and phones are disconnected.")) return; const c=code; toSetup(); try{ if(!SOLO&&c) await Net.closeRoom(c); }catch(e){} location.href="index.html"+(/[?&]net=mem\b/.test(location.search)?"?net=mem":""); };
$("menulink").href+=/[?&]net=mem\b/.test(location.search)?"?net=mem":"";
$("qrmini").onclick=()=>$("showqr").onclick();
$("main").onclick=runMain;
window.TableSync=()=>{ if(t&&G) sync(); };   /* a game that finishes something later (a stream, a download) asks for a redraw */
$("board").addEventListener("click",e=>{ const b=e.target.closest("button"); if(b&&!b.disabled&&G&&G.table.boardTap) G.table.boardTap(b.dataset,{t,code,kick:id=>Net.kick(code,id).catch(fail)}); });
$("skip").onclick=()=>{ const K=G.table.skip; if(K.confirm&&!confirm(K.confirm)) return; if(K.run(t)){ keep(); sync(); } };
$("auto").onchange=$("wait").onchange=()=>{ store.set("gt-auto",$("auto").checked); store.set("gt-wait",$("wait").value); stopTimer(); sync(); };
$("opts").onchange=e=>{ const d=e.target.dataset;
  if(d.pack){ P.options.find(o=>o.key===d.pack).set(t,e.target.value); stopTimer(); sync(); }
  else if(d.opt){ t.game.opts[d.opt]=JSON.parse(e.target.value); keep(); sync(); } };
$("change").onclick=()=>{ if(!G.table.leave(t)) return fail(new Error("Finish this hand first.")); $("err").textContent=""; keep(); sync(); toSetup(); };
$("close").onclick=async()=>{ if(!confirm("Close the table? "+P.closeWarning)) return; toSetup(); try{ if(!SOLO) await Net.closeRoom(code); }catch(e){ fail(e); } store.set("gt-table-"+code,null); };
})();
