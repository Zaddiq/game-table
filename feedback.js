"use strict";
/* feedback.js: a small Feedback button on every screen. Notes are kept in this browser (localStorage "gt-feedback"); a phone also sends each note to the table's host, which keeps it
   under the player's name. feedback.html lists them, and copies, downloads or emails the lot. No network needed. */
(function(){
const KEY="gt-feedback", CATS=[["bug","Bug"],["confusing","Confusing"],["idea","Idea"],["liked","Liked it"]];
const load=()=>{ try{ const a=JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a)?a:[]; }catch(e){ return []; } };
const save=a=>{ try{ localStorage.setItem(KEY,JSON.stringify(a.slice(-300))); }catch(e){} };
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const device=()=>innerWidth+"x"+innerHeight+" "+(/iPhone|iPad/.test(navigator.userAgent)?"iOS":/Android/.test(navigator.userAgent)?"Android":"other");
/* used by feedback.html and by the host when a phone's note arrives */
const add=n=>{ const a=load(); a.push(Object.assign({t:Date.now(),cat:"idea",game:"",phase:"",who:"",device:"",text:""},n)); save(a); return a.length; };
window.GTFeedback={KEY,CATS,load,save,add,device};
if(document.body&&document.body.dataset.nofab!==undefined) return;
const css=document.createElement("style");
css.textContent="body{padding-bottom:64px}#fbfab{position:fixed;right:10px;bottom:10px;z-index:50;opacity:.85;padding:6px 12px;min-height:0;font-size:.8rem;border-radius:16px}#fbbox{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px}#fbbox[hidden]{display:none}#fbcard{background:var(--card,#17301f);color:inherit;border-radius:12px;padding:14px;width:min(100%,420px);max-height:92vh;overflow:auto;box-shadow:0 4px 20px #000}#fbcard textarea{width:100%;min-height:110px;box-sizing:border-box;margin:6px 0}#fbcard .chips{display:flex;gap:6px;flex-wrap:wrap}#fbcard .chips button.on{background:var(--gold,#ffd45c);color:#222}";
document.head.appendChild(css);
const fab=document.createElement("button"); fab.id="fbfab"; fab.className="plain"; fab.textContent="Feedback"; fab.type="button";
const box=document.createElement("div"); box.id="fbbox"; box.hidden=true; box.setAttribute("role","dialog"); box.setAttribute("aria-label","Send feedback");
box.innerHTML='<div id="fbcard"><h2 class="tight">What happened?</h2><p class="dim" id="fbctx"></p><div class="chips" id="fbcats">'+CATS.map(([k,l])=>'<button type="button" class="plain'+(k==="bug"?" on":"")+'" data-cat="'+k+'">'+l+'</button>').join("")+'</div>'+
  '<textarea id="fbtext" maxlength="600" placeholder="What were you doing, and what did you expect? (600 letters)"></textarea><div class="row"><button type="button" id="fbsave">Save note</button><button type="button" id="fbcancel" class="plain">Cancel</button><a class="btn plain" id="fblist" href="feedback.html">All notes</a></div><p class="dim" id="fbdone" role="status"></p></div>';
document.addEventListener("DOMContentLoaded",()=>{ document.body.appendChild(fab); document.body.appendChild(box); wire(); });
if(document.readyState!=="loading"){ document.body.appendChild(fab); document.body.appendChild(box); wire(); }
function wire(){
  let cat="bug"; const $=id=>box.querySelector("#"+id), ctx=()=>window.gtCtx||{};
  const open=()=>{ const c=ctx(); $("fbctx").textContent=c.game?"About: "+c.game+(c.phase?" ("+c.phase+")":""):"About: this page"; $("fbdone").textContent=""; box.hidden=false; $("fbtext").focus(); };
  fab.onclick=open; $("fbcancel").onclick=()=>{ box.hidden=true; };
  $("fbcats").onclick=e=>{ const b=e.target.closest("button"); if(!b) return; cat=b.dataset.cat; for(const x of $("fbcats").children) x.classList.toggle("on",x===b); };
  $("fbsave").onclick=()=>{ const text=$("fbtext").value.trim(); if(!text){ $("fbdone").textContent="Type a few words first."; return; }
    const c=ctx(), name=(document.getElementById("name")||{}).value||(localStorage.getItem("gt-name")||""), note={cat,text,game:c.game||"",phase:c.phase||"",who:name,device:device()};
    add(note); if(window.gtSendFeedback) window.gtSendFeedback(note);
    $("fbtext").value=""; $("fbdone").textContent="Saved. Thank you!"; setTimeout(()=>{ box.hidden=true; },900); };
  document.addEventListener("keydown",e=>{ if(e.key==="Escape") box.hidden=true; });
}
})();
