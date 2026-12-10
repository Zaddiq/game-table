"use strict";
/* net.js: the table transport (host tablet <-> player phones), borrowed from the owner's melee project.
   Two backends with the same small API:
   - "firebase": Firebase Realtime Database + anonymous sign-in (config in firebase-config.js)
   - "mem": a fake kept in localStorage so several tabs of one browser can play together (add ?net=mem)
   Room layout (database rules are the ones already set for the melee project):
     rooms/GT_NAME/host       uid of the tablet
     rooms/GT_NAME/pub        what everybody at the table may read (host writes): {open, t, v: JSON string}
     rooms/GT_NAME/join/UID   a phone sits down: {name, on, t}
     rooms/GT_NAME/priv/UID   host -> one phone: {v: JSON string}, what only that player may see
     rooms/GT_NAME/cmd/UID    one phone -> host: {a: action, n: move number} */
(function(){
const SDK="https://www.gstatic.com/firebasejs/10.12.2/";
const ALPHA="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   /* no I, O, 0, 1: easy to read out loud */
const loadScript=src=>new Promise((ok,bad)=>{ const s=document.createElement("script"); s.src=src; s.onload=ok; s.onerror=()=>bad(new Error("Could not load "+src+" (no internet?)")); document.head.appendChild(s); });
const parts=p=>String(p).split("/").filter(Boolean);

function firebaseBackend(cfg){
  let db,auth;
  const ref=p=>db.ref(parts(p).join("/"));
  return {
    kind:"firebase", uid:null,
    async init(){
      if(!cfg||!cfg.apiKey) throw new Error("firebase-config.js is missing or empty.");
      if(!window.firebase) for(const f of ["app","auth","database"]) await loadScript(SDK+"firebase-"+f+"-compat.js");
      if(!firebase.apps.length) firebase.initializeApp(cfg);
      auth=firebase.auth(); db=firebase.database();
      let u=await new Promise(r=>{ const off=auth.onAuthStateChanged(x=>{ off(); r(x); }); });   /* a returning phone keeps its old identity */
      if(!u){ try{ u=(await auth.signInAnonymously()).user; }catch(e){ throw new Error("Anonymous sign-in failed ("+(e.code||e.message)+"). In the Firebase console, turn on Authentication > Sign-in method > Anonymous."); } }
      this.uid=u.uid;
    },
    get:async p=>(await ref(p).once("value")).val(),
    set:(p,v)=>ref(p).set(v),
    update:(p,v)=>ref(p).update(v),
    remove:p=>ref(p).remove(),
    on(p,cb){ const r=ref(p), h=r.on("value",s=>cb(s.val()),e=>cb(undefined,e)); return ()=>r.off("value",h); },
    async create(p,v){ const res=await ref(p).transaction(cur=>cur===null?v:undefined); return !!res.committed; },   /* write only if empty */
    onDisc:(p,v)=>ref(p).onDisconnect().set(v),
    cancelDisc:p=>ref(p).onDisconnect().cancel()
  };
}

function memBackend(){
  const K="gt-netmem-tree", subs=new Set(), disc=[];
  let uid; try{ uid=sessionStorage.getItem("gt-netmem-uid"); if(!uid){ uid="m"+Math.random().toString(36).slice(2,12); sessionStorage.setItem("gt-netmem-uid",uid); } }catch(e){ uid="m"+Math.random().toString(36).slice(2,12); }
  const load=()=>{ try{ return JSON.parse(localStorage.getItem(K)||"{}")||{}; }catch(e){ return {}; } };
  const save=t=>localStorage.setItem(K,JSON.stringify(t));
  const getIn=(t,ps)=>{ for(const k of ps){ if(t==null||typeof t!=="object") return null; t=t[k]; } return t===undefined?null:t; };
  const setIn=(t,ps,v)=>{ if(!ps.length) return v==null?{}:v; let o=t; for(let i=0;i<ps.length-1;i++){ if(o[ps[i]]==null||typeof o[ps[i]]!=="object") o[ps[i]]={}; o=o[ps[i]]; } if(v==null) delete o[ps[ps.length-1]]; else o[ps[ps.length-1]]=v; return t; };
  const clone=v=>v==null?null:JSON.parse(JSON.stringify(v));
  /* two tabs must not overwrite each other's writes (the real database is atomic per path; localStorage is not) */
  const locked=f=>navigator.locks?navigator.locks.request("gt-netmem",f):Promise.resolve().then(f);
  const fire=()=>{ const t=load(); for(const s of [...subs]){ const v=clone(getIn(t,s.ps)), j=JSON.stringify(v); if(j!==s.last){ s.last=j; s.cb(v); } } };
  window.addEventListener("storage",e=>{ if(e.key===K) fire(); });
  window.addEventListener("pagehide",()=>{ for(const d of disc){ const t=load(); setIn(t,d.ps,d.v); save(t); } });
  return {
    kind:"mem", uid,
    async init(){ this.uid=uid; },
    async get(p){ return clone(getIn(load(),parts(p))); },
    async set(p,v){ await locked(()=>{ const t=load(); setIn(t,parts(p),clone(v)); save(t); }); fire(); },
    async update(p,v){ for(const k of Object.keys(v)) await this.set(p+"/"+k,v[k]); },
    async remove(p){ await this.set(p,null); },
    on(p,cb){ const s={ps:parts(p),cb,last:undefined}; subs.add(s); setTimeout(()=>{ const v=clone(getIn(load(),s.ps)); s.last=JSON.stringify(v); cb(v); },0); return ()=>subs.delete(s); },
    async create(p,v){ const ok=await locked(()=>{ const t=load(); if(getIn(t,parts(p))!=null) return false; setIn(t,parts(p),clone(v)); save(t); return true; }); if(ok) fire(); return ok; },
    onDisc(p,v){ disc.push({ps:parts(p),v:clone(v)}); },
    cancelDisc(p){ const k=parts(p).join("/"); for(let i=disc.length-1;i>=0;i--) if(disc[i].ps.join("/")===k) disc.splice(i,1); }
  };
}

const room=c=>"rooms/GT_"+c;
const Net={
  b:null, uid:null,
  async start(){ if(this.b) return this.uid; const b=/[?&]net=mem\b/.test(location.search)?memBackend():firebaseBackend(window.FIREBASE_CONFIG); await b.init(); this.b=b; this.uid=b.uid; return this.uid; },
  clean(c){ return String(c||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,12); },
  STALE:24*3600*1000,   /* a table nobody has touched for a day can be taken over */
  /* host side */
  async openRoom(name){
    const c=this.clean(name); if(c.length<3) throw new Error("A table name needs 3 to 12 letters or digits.");
    if(await this.b.create(room(c)+"/host",this.uid)) return c;
    if(await this.b.get(room(c)+"/host")===this.uid) return c;
    const pub=await this.b.get(room(c)+"/pub");
    if(!pub||!pub.t||Date.now()-pub.t>this.STALE){
      await this.b.set(room(c)+"/host",this.uid);
      for(const k of ["join","priv","cmd"]) await this.b.remove(room(c)+"/"+k);
      return c;
    }
    throw new Error("The name "+c+" is in use by another tablet. Pick a different table name.");
  },
  publish(c,view){ return this.b.set(room(c)+"/pub",{open:true,t:Date.now(),v:JSON.stringify(view)}); },
  sendPriv(c,uid,view){ return this.b.set(room(c)+"/priv/"+uid,{v:JSON.stringify(view)}); },
  watchJoins(c,cb){ return this.b.on(room(c)+"/join",cb); },
  watchCmds(c,cb){ return this.b.on(room(c)+"/cmd",cb); },
  kick(c,uid){ return this.b.remove(room(c)+"/join/"+uid); },
  async closeRoom(c){ for(const k of ["pub","join","priv","cmd","host"]) await this.b.remove(room(c)+"/"+k); },
  /* phone side */
  async joinRoom(c,name){
    if(!await this.b.get(room(c)+"/host")) throw new Error("There is no table called "+c+".");
    const pub=await this.b.get(room(c)+"/pub"); if(!pub||!pub.open) throw new Error("That table is not open yet.");
    const old=await this.b.get(room(c)+"/join/"+this.uid);   /* sitting back down keeps your place in line */
    await this.b.set(room(c)+"/join/"+this.uid,{name:String(name).slice(0,20),on:true,t:old&&old.t||Date.now()});
    this.b.onDisc(room(c)+"/join/"+this.uid+"/on",false);
  },
  async leaveRoom(c){ try{ await this.b.cancelDisc(room(c)+"/join/"+this.uid+"/on"); }catch(e){} return this.b.remove(room(c)+"/join/"+this.uid); },
  watchPub(c,cb){ return this.b.on(room(c)+"/pub",p=>cb(p&&p.v?JSON.parse(p.v):null)); },
  watchPriv(c,cb){ return this.b.on(room(c)+"/priv/"+this.uid,p=>cb(p&&p.v?JSON.parse(p.v):null)); },
  watchMe(c,cb){ return this.b.on(room(c)+"/join/"+this.uid,cb); },
  sendCmd(c,obj){ return this.b.set(room(c)+"/cmd/"+this.uid,obj); }
};
window.Net=Net;
})();
