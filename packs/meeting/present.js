"use strict";
/* Present: share a window (and your voice) from a laptop to phones the host has let in. Peer to peer (WebRTC); the table only carries the handshake.
   Host: Share screen -> Admit each phone -> an offer is made for it. Phone: answers the offer, then plays the stream. Nothing is saved or uploaded. */
(function(root){
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ICE=()=>root.PRESENT_ICE||[{urls:"stun:stun.l.google.com:19302"}];   /* add a TURN server in firebase-config.js (PRESENT_ICE) if phones on mobile data cannot connect */
const G={id:"present",name:"Present: share your screen and voice",maxPlayers:12};
const R={live:false,blank:false,mute:false,stream:null,src:null,ac:null,mixTrack:null,pcs:{},people:[],err:"",starting:false,last:{}};
const sync=()=>{ if(root.TableSync) root.TableSync(); };
const gathered=(pc,ms)=>new Promise(ok=>{ if(pc.iceGatheringState==="complete") return ok(); const f=()=>{ if(pc.iceGatheringState==="complete"){ pc.removeEventListener("icegatheringstatechange",f); ok(); } }; pc.addEventListener("icegatheringstatechange",f); setTimeout(ok,ms); });
const rid=()=>Math.random().toString(36).slice(2,10);

async function realSource(){
  const d=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:15},audio:true});
  let mic=null; try{ mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}); }catch(e){}
  return {video:d.getVideoTracks()[0], audios:[d.getAudioTracks().length?new MediaStream(d.getAudioTracks()):null,mic].filter(Boolean)};
}
/* hiding the screen swaps the picture for a plain card (a disabled track would send nothing, so late phones would see nothing) */
function cardTrack(){ if(R.card) return R.card.track; const c=document.createElement("canvas"); c.width=640; c.height=360; const x=c.getContext("2d"); const draw=()=>{ x.fillStyle="#000"; x.fillRect(0,0,640,360); x.fillStyle="#bbb"; x.font="28px sans-serif"; x.textAlign="center"; x.fillText("The presenter has paused the picture",320,185); };
  draw(); const tr=c.captureStream(2).getVideoTracks()[0]; const iv=setInterval(draw,500); R.card={track:tr,iv}; return tr; }
const picture=()=>R.blank?cardTrack():R.src.video;
function setBlank(on){ R.blank=on; if(!R.src) return; const tr=picture(); for(const e of Object.values(R.pcs)){ const sn=e.pc.getSenders().find(x=>x.track&&x.track.kind==="video"||x.vsender); if(sn) sn.replaceTrack(tr).catch(()=>{}); } }
function closeOne(id){ const e=R.pcs[id]; if(e){ try{ e.pc.close(); }catch(x){} delete R.pcs[id]; } }
function closeAll(){ Object.keys(R.pcs).forEach(closeOne); }
async function offerFor(id){
  closeOne(id); if(!R.live) return;
  const pc=new RTCPeerConnection({iceServers:ICE()}), e={pc,offerId:rid(),offer:null};
  R.pcs[id]=e;
  pc.onconnectionstatechange=()=>{ sync(); };
  const vs=pc.addTrack(picture(),R.stream); vs.vsender=true; pc.addTrack(R.mixTrack,R.stream);
  try{
    await pc.setLocalDescription(await pc.createOffer()); await gathered(pc,3000);
    if(R.pcs[id]!==e) return;
    e.offer=pc.localDescription.sdp;
  }catch(x){ R.err="Could not prepare a connection: "+(x.message||x); closeOne(id); }
  sync();
}
function startShare(t){
  if(R.live||R.starting) return; R.err=""; R.starting=true;
  const get=root.__presentSource||realSource;
  if(!root.__presentSource&&!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia)){ R.starting=false; R.err="This device cannot share its screen. Host from a laptop or desktop browser."; sync(); return; }
  Promise.resolve().then(get).then(src=>{
    R.src=src; const ac=new (root.AudioContext||root.webkitAudioContext)(), dest=ac.createMediaStreamDestination();
    for(const s of src.audios) ac.createMediaStreamSource(s).connect(dest);
    R.ac=ac; R.mixTrack=dest.stream.getAudioTracks()[0]; R.mixTrack.enabled=!R.mute;
    try{ src.video.contentHint="text"; }catch(e){}
    R.stream=new MediaStream([src.video,R.mixTrack]);
    src.video.addEventListener("ended",()=>stopShare());
    R.live=true; R.starting=false;
    for(const p of R.people) if(t.game.admitted[p.id]) offerFor(p.id);
    sync();
  }).catch(e=>{ R.starting=false; R.err=e&&e.name==="NotAllowedError"?"Sharing was cancelled.":"Could not start sharing: "+(e&&e.message||e); sync(); });
}
function stopShare(){
  closeAll(); R.live=false; R.blank=false;
  if(R.src){ try{ R.src.video.stop(); }catch(e){} for(const s of R.src.audios) s.getTracks().forEach(x=>{ try{ x.stop(); }catch(e){} }); }
  if(R.ac){ try{ R.ac.close(); }catch(e){} }
  if(R.card){ clearInterval(R.card.iv); try{ R.card.track.stop(); }catch(e){} R.card=null; }
  R.src=R.stream=R.ac=R.mixTrack=null; sync();
}
const stateOf=(t,id)=>{ if(!t.game.admitted[id]) return "waiting"; const e=R.pcs[id]; if(!R.live||!e) return "admitted"; const s=e.pc.connectionState; return s==="connected"?"watching":s==="failed"||s==="disconnected"||s==="closed"?"lost":"connecting"; };

const T={};
T.newGame=old=>old&&old.v===1&&old.admitted?old:{v:1,n:0,admitted:{},opts:{}};
T.command=(t,id,c,people)=>{
  if(!people.some(p=>p.id===id)||!t.game.admitted[id]) return false;
  if(c.a==="answer"){ const e=R.pcs[id]; if(e&&e.offerId===c.o&&e.pc.signalingState==="have-local-offer"){ e.pc.setRemoteDescription({type:"answer",sdp:String(c.sdp)}).then(sync).catch(()=>{ R.err="A phone's reply could not be used. Tap Reconnect on it."; sync(); }); } return true; }
  if(c.a==="again"){ offerFor(id); return true; }
  return false; };
T.main={label:t=>R.live?"Stop sharing":(R.starting?"Choose a window…":"Share screen and voice"),can:()=>!R.starting,auto:()=>false,
  run:t=>{ if(R.live){ stopShare(); return false; } startShare(t); return false; }};
T.view=(t,people)=>{
  R.people=people;
  /* every admitted phone that is here while sharing has an offer; one that dropped out and came back gets a fresh one (at most one try every 3 seconds) */
  for(const p of people) if(R.live&&t.game.admitted[p.id]&&!R.pcs[p.id]&&Date.now()-(R.last[p.id]||0)>3000){ R.last[p.id]=Date.now(); offerFor(p.id); }
  for(const id of Object.keys(R.pcs)) if(!people.some(p=>p.id===id)||!t.game.admitted[id]) closeOne(id);
  return {game:"present",live:R.live,blank:R.blank,mute:R.mute,err:R.err,people:people.map(p=>({id:p.id,name:p.name,on:p.on,st:stateOf(t,p.id)}))};
};
T.privateView=(t,id)=>{ const e=R.pcs[id]; return {adm:!!t.game.admitted[id],live:R.live,o:e&&e.offer?{id:e.offerId,sdp:e.offer}:null}; };
const ST={waiting:"waiting to be let in",admitted:"let in",connecting:"connecting…",watching:"watching",lost:"connection lost"};
T.tableHtml=v=>{
  let h='<div class="pr"><h2>'+(v.live?(v.blank?"Sharing, screen hidden":"Sharing live"):"Not sharing")+'</h2>';
  if(v.err) h+='<p role="alert">'+esc(v.err)+'</p>';
  if(v.live) h+='<div class="prctl"><button class="plain" data-act="blank">'+(v.blank?"Show the screen":"Hide the screen")+'</button><button class="plain" data-act="mute">'+(v.mute?"Unmute my voice":"Mute my voice")+'</button></div>';
  else h+='<p class="dim">Press the big button, pick the window (PowerPoint, slideshow) and tick “share audio” if you want its sound. Your microphone is added automatically.</p>';
  h+=v.people.length?v.people.map(p=>'<div class="prrow"><b>'+esc(p.name)+(p.on?"":" (away)")+'</b><span>'+ST[p.st]+'</span>'+(p.st==="waiting"?'<button data-act="admit" data-id="'+esc(p.id)+'">Let in</button>':"")+(p.st==="lost"?'<button class="plain" data-act="again" data-id="'+esc(p.id)+'">Reconnect</button>':"")+'<button class="plain" data-act="remove" data-id="'+esc(p.id)+'">Remove</button></div>').join(""):'<p class="dim">Nobody has joined yet. On a phone, open the Join page and type this table’s name.</p>';
  return h+'</div>'; };
T.boardTap=(d,ctx)=>{ const t=ctx.t;
  if(d.act==="blank")setBlank(!R.blank);
  else if(d.act==="mute"){ R.mute=!R.mute; if(R.mixTrack) R.mixTrack.enabled=!R.mute; }
  else if(d.act==="admit"){ t.game.admitted[d.id]=true; t.games.present=t.game; if(R.live) offerFor(d.id); }
  else if(d.act==="again"){ offerFor(d.id); }
  else if(d.act==="remove"){ delete t.game.admitted[d.id]; t.games.present=t.game; closeOne(d.id); ctx.kick(d.id); }
  sync(); };
T.stop=()=>{ if(R.live) stopShare(); R.err=""; };
T.status=(t,v)=>v.live?"Sharing. "+v.people.filter(p=>p.st==="watching").length+" watching.":"Not sharing yet.";
T.autoLabel=null; T.next="talk"; T.leave=()=>true;

/* phone side: one persistent video element, never rebuilt, so playback does not stop when the screen redraws */
T.phoneHtml=(v,id,ui,mine)=>{
  if(!mine) return '<h1 id="status">Joining…</h1>';
  if(!mine.adm) return '<h1 id="status">Waiting for the presenter to let you in…</h1>';
  if(!mine.o) return '<h1 id="status">'+(mine.live?"Connecting…":"Waiting for the presenter to start sharing…")+'</h1>';
  const s=ui.conn||"connecting";
  return '<p class="dim" id="status">'+(s==="connected"?(ui.vid&&ui.vid.muted?"Sound is off.":"Watching live."):"Connecting…")+'</p><div class="row">'+(ui.vid&&ui.vid.muted?'<button id="snd" data-tap="sound">Tap for sound</button>':"")+'<button class="plain" id="fs" data-tap="full">Full screen</button>'+(s==="failed"||s==="disconnected"?"<button id=\"again\" data-cmd='"+JSON.stringify({a:"again"})+"'>Reconnect</button>":"")+'</div>';
};
T.tap=(d,ui)=>{ if(d.tap==="sound"||d.sound!==undefined){ if(ui.vid){ ui.vid.muted=false; ui.vid.play().catch(()=>{}); } } if(d.full!==undefined&&ui.wrap){ const w=ui.wrap; (w.requestFullscreen||w.webkitRequestFullscreen||function(){}).call(w); } };
function wrapOf(ui,el){
  if(ui.wrap) return ui.wrap;
  const w=document.createElement("div"); w.className="pvwrap"; w.hidden=true;
  const v=document.createElement("video"); v.autoplay=true; v.muted=true; v.playsInline=true; v.setAttribute("playsinline",""); w.appendChild(v);
  const m=document.createElement("div"); m.className="pvmark"; w.appendChild(m);
  el.parentNode.insertBefore(w,el); ui.wrap=w; ui.vid=v; ui.mark=m;
  const spots=[["8%","10%"],["62%","30%"],["12%","60%"],["58%","82%"]]; let k=0;
  const upd=()=>{ const nm=(document.getElementById("name")||{}).value||"", d=new Date(); m.textContent=nm+" · "+String(Net.uid||"").slice(-4)+" · "+d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}); const s=spots[k++%spots.length]; m.style.left=s[0]; m.style.top=s[1]; };
  upd(); setInterval(upd,15000);
  return w;
}
T.drawn=(v,id,ui,mine,el)=>{
  if(id===null||!el) return;
  const w=wrapOf(ui,el), o=mine&&mine.o;
  w.hidden=!o;
  if(!o){ if(ui.pc){ try{ ui.pc.close(); }catch(e){} ui.pc=null; ui.oid=null; ui.vid.srcObject=null; ui.conn=null; } return; }
  if(o.id===ui.oid) return;
  ui.oid=o.id; if(ui.pc){ try{ ui.pc.close(); }catch(e){} }
  const pc=new RTCPeerConnection({iceServers:ICE()}); ui.pc=pc; ui.conn="new";
  pc.ontrack=e=>{ if(ui.pc===pc){ ui.vid.srcObject=e.streams[0]; ui.vid.play().catch(()=>{}); } };
  pc.onconnectionstatechange=()=>{ if(ui.pc!==pc) return; ui.conn=pc.connectionState; const s=document.getElementById("status"); if(s&&s.tagName==="P") s.textContent=ui.conn==="connected"?"Watching live.":"Connecting…"; if(ui.conn==="failed"||ui.conn==="disconnected"){ const st=document.getElementById("status"); if(st) st.textContent="Connection lost. Tap Reconnect."; } };
  const press=cmd=>{ const b=document.createElement("button"); b.hidden=true; b.dataset.cmd=JSON.stringify(cmd); el.appendChild(b); b.click(); b.remove(); };   /* goes out like any button press */
  setTimeout(()=>{ if(ui.pc===pc&&pc.connectionState!=="connected"&&ui.tried!==o.id){ ui.tried=o.id; press({a:"again"}); } },12000);   /* one automatic second try */
  (async()=>{
    try{
      await pc.setRemoteDescription({type:"offer",sdp:o.sdp}); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc,3000);
      if(ui.pc!==pc) return;
      press({a:"answer",o:o.id,sdp:pc.localDescription.sdp});
    }catch(e){ const s=document.getElementById("status"); if(s) s.textContent="Could not connect: "+(e.message||e); }
  })();
};
T.options=[];
G.table=T;
root.PresentState=()=>Object.fromEntries(Object.entries(R.pcs).map(([k,e])=>[k.slice(-4),[e.pc.connectionState,e.pc.signalingState,!!e.offer]]));   /* for tests and troubleshooting */
(root.Games=root.Games||{}).present=G;
})(typeof window!=="undefined"?window:globalThis);
