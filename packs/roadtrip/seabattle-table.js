"use strict";
/* Sea Battle at the table: placing a fleet, aiming and firing on a phone, and the shared view of both waters. */
(function(root){
const G=root.Games.seabattle, SHIPS=G.SHIPS;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const rnd=n=>root.Cards.randInt(n);
const seats=people=>people.slice(0,2);
const N=()=>root.Theme?root.Theme.names("seabattle"):{title:"Sea Battle",ships:SHIPS.map(s=>s[0]),terms:["HIT!","miss.","sunk the"]};
function command(t,id,c,people){
  const g=t.game, p=seats(people).find(x=>x.id===id);
  { const r=root.Theme&&root.Theme.command(g,"seabattle",id,c,people); if(r!==undefined) return r; }
  if(c.a==="ready") return !!p&&c.round===g.round&&G.ready(g,id,p.name,c.fleet,rnd);
  if(c.a==="fire") return c.n===g.n&&(Array.isArray(c.cs)?G.salvo(g,id,c.cs):G.fire(g,id,c.c));
  if(c.a==="again"){ if(g.phase!=="over"||c.round!==g.round||!g.sides.includes(id)) return false; G.again(g,true); return true; }
  return false;
}
const main={label:()=>"New game",quiet:true,can:t=>t.game.phase==="over",run(t){ if(!this.can(t)) return false; G.again(t.game,true); return true; },auto:()=>false};
const skip={label:"Start over",confirm:"Throw this game away and start over?",can:t=>t.game.sides.length>0&&t.game.phase!=="over",run:t=>{ G.again(t.game,false); return true; }};
const view=(t,people)=>Object.assign(G.view(t.game),root.Theme?root.Theme.fields(t.game):{},{game:"seabattle",seats:seats(people).map(p=>({id:p.id,name:p.name}))});
const privateView=(t,id)=>({round:t.game.round,fleet:t.game.fleets[id]||null});
/* one 10 by 10 grid; look(cell) gives {cls, text, attrs} */
function grid(label,cls,look){
  let h='<div class="sea '+cls+'" role="group" aria-label="'+label+'"><span></span>';
  for(let k=1;k<=G.SIZE;k++) h+="<b>"+k+"</b>";
  for(let r=0;r<G.SIZE;r++){ h+="<b>"+"ABCDEFGHIJ"[r]+"</b>";
    for(let k=0;k<G.SIZE;k++){ const c=r*G.SIZE+k, x=look(c);
      h+=x.attrs!==undefined?'<button class="w '+x.cls+'" data-c="'+c+'" aria-label="'+G.cellName(c)+'" '+x.attrs+'>'+(x.text||"")+'</button>':'<span class="w '+x.cls+'" data-c="'+c+'">'+(x.text||"")+'</span>'; } }
  return h+"</div>";
}
/* a side's shots, as marks on the other side's water */
function marks(side){ const hit={}, down=new Set(side?side.sunk.flatMap(s=>s.cells):[]); for(const s of side?side.shots:[]) hit[s.c]=s.hit;
  return c=>hit[c]===undefined?null:{cls:down.has(c)?"sunk":hit[c]?"hit":"miss",text:hit[c]?"\u2716":"\u2022"}; }
const afloat=side=>SHIPS.length-(side?side.sunk.length:0);
function news(v,id){
  const l=v.last; if(!l) return "";
  const by=v.sides.find(s=>s.id===l.by), who=l.by===id?"You":esc(by.name);
  const run=[]; for(let i=v.log.length-1;i>=0&&v.log[i].by===l.by;i--) run.unshift(v.log[i]);
  if(v.salvo!==1&&run.length>1){ const hits=run.filter(r=>r.hit).length, sunkNames=run.filter(r=>r.sunk).map(r=>esc(N().ships[r.ship]));
    return who+" fired "+run.length+" shots: "+(hits?hits+" "+(hits===1?"hit":"hits"):esc(N().terms[1]))+(sunkNames.length?", "+esc(N().terms[2])+" "+sunkNames.join(" and ")+"!":"."); }
  return who+" fired at "+G.cellName(l.c)+": "+(l.sunk?esc(N().terms[2])+" "+esc(l.ship>=0?N().ships[l.ship]:l.sunk)+"!":l.hit?esc(N().terms[0]):esc(N().terms[1]));
}
function tableHtml(v){
  if(root.Theme) root.Theme.use("seabattle",v);
  if(!v.sides.length) return '<p>Waiting for two players to place their ships.</p>';
  return '<div id="seats">'+v.sides.map(s=>{ const m=marks(s), foe=v.sides.find(x=>x.id!==s.id);
    return '<div class="seat'+(v.turn===s.id?" turn":"")+'"><b>'+esc(s.name)+'</b> <span class="dim">won '+s.wins+'</span>'+
      (v.phase==="setup"?"<p>"+(s.ready?"Ready":"Placing ships")+"</p>":'<p class="dim">Shots at '+esc(foe.name)+' · '+(SHIPS.length-afloat(s))+' of '+SHIPS.length+' sunk</p>'+grid("Shots by "+esc(s.name),"small",c=>m(c)||{cls:foe.fleet&&foe.fleet.some(f=>f.includes(c))?"ship":""}))+'</div>'; }).join("")+'</div>';
}
function status(t,v){ if(v.phase==="setup") return "Place your ships on your phones."; const s=v.sides.find(x=>x.id===(v.winner||v.turn)); return s.name+(v.winner?" wins!":" to fire.")+(v.last?" "+news(v,null):""); }
const head=text=>'<h1 id="status" role="status" class="tight">'+text+'</h1>';
function placing(v,ui){
  if(ui.round!==v.round){ ui.round=v.round; ui.fleet=SHIPS.map(()=>null); ui.down=false; ui.aim=null; ui.pick=null; }
  const next=ui.pick!==null&&!ui.fleet[ui.pick]?ui.pick:ui.fleet.findIndex(f=>!f), done=next<0, used=new Set(ui.fleet.flatMap(f=>f||[]));
  return '<p class="dim" id="gametitle">'+esc(N().title)+'</p>'+head(done?"Ready when you are":"Place your "+esc(N().ships[next])+" ("+SHIPS[next][1]+")")+
    '<p class="dim">Tap where it starts. Tap a ship to pick it up.</p>'+
    grid("Your water","",c=>{ if(used.has(c)) return {cls:"ship",attrs:'data-lift="'+c+'"'};
      const s=!done&&G.span(c,SHIPS[next][1],ui.down); return {cls:"",attrs:s&&s.every(x=>!used.has(x))?'data-put="'+c+'" data-ship="'+next+'"':"disabled"}; })+
    '<div class="row"><button class="plain" id="turn" data-turn="1">Pointing: '+(ui.down?"down":"across")+'</button><button class="plain" id="auto-place" data-auto="1"'+(done?"":"")+'>Place for me</button><button class="plain" id="wipe" data-wipe="1">Clear</button></div>'+
    '<button id="ready" class="wide" '+(done?cmd({a:"ready",fleet:ui.fleet,round:v.round}):"disabled")+'>Ready</button>';
}
function phoneHtml(v,id,ui,mine){
  if(root.Theme) root.Theme.use("seabattle",v);
  const me=v.sides.find(s=>s.id===id), seated=v.seats.some(s=>s.id===id), foe=v.sides.find(s=>s.id!==id);
  if(!me&&(!seated||v.sides.length>=2)) return head("Two are already playing")+tableHtml(v);
  if(v.phase==="setup"){
    if(me&&me.ready) return head("Waiting for "+(foe?esc(foe.name):"another player"))+'<p class="dim">Your ships are set.</p>'+own(mine,null);
    return placing(v,ui)+(root.Theme?root.Theme.block(v,id,"seabattle"):"");
  }
  if(!me) return head("Watching")+tableHtml(v);
  const mineMarks=marks(me), turn=v.turn===id, over=v.phase==="over";
  ui.limit=v.left||1; ui.aims=turn&&!over?(ui.aims||[]).filter(c=>!mineMarks(c)).slice(0,ui.limit):[];
  const aims=ui.aims, full=aims.length===v.left;
  return head(over?(v.winner===id?"You win!":esc(foe.name)+" wins"):turn?"Your shot":esc(foe.name)+" is aiming")+
    '<p id="news">'+news(v,id)+'&nbsp;</p>'+
    '<p class="dim">'+esc(foe.name)+"\u2019s water · "+afloat(me)+' ships left to sink</p>'+
    grid("Target","target",c=>mineMarks(c)||{cls:(aims.includes(c)?"aim":"")+(over&&foe.fleet.some(f=>f.includes(c))?" ship":""),attrs:over?undefined:turn?'data-aim="'+c+'"':"disabled"})+
    (over?'<button id="again" class="wide" '+cmd({a:"again",round:v.round})+'>Play again</button>'
         :'<button id="fire" class="wide" '+(turn&&full?cmd({a:"fire",cs:aims,n:v.n}):"disabled")+'>'+(!turn?"Wait":v.left>1?(full?"Fire the salvo!":"Pick "+(v.left-aims.length)+" more square"+(v.left-aims.length===1?"":"s")):(full?"Fire at "+G.cellName(aims[0]):"Pick a square"))+'</button>')+
    '<p class="dim">Your water · '+afloat(foe)+' of your ships afloat · wins: you '+me.wins+', '+esc(foe.name)+' '+foe.wins+'</p>'+own(mine,foe)+'<button class="plain" id="mute" data-mute="1">Sound: '+(SND.mute?"off":"on")+'</button>';
}
function own(mine,foe){
  const used=new Set(mine&&mine.fleet?mine.fleet.flat():[]), m=marks(foe);
  return grid("Your ships","small",c=>{ const x=m(c); return x?{cls:x.cls+(used.has(c)?" ship":""),text:x.text}:{cls:used.has(c)?"ship":""}; });
}
/* ---- sound: a cannon, a splash, a POW, a sinking and a short fanfare, made on the spot ---- */
const SND={ac:null,mute:false};
try{ SND.mute=localStorage.getItem("gt-sea-mute")==="1"; }catch(e){}
function unlock(){ try{ if(!SND.ac) SND.ac=new (root.AudioContext||root.webkitAudioContext)(); if(SND.ac.state==="suspended") SND.ac.resume(); }catch(e){} }
function noise(at,dur,vol,type,f0,f1){ const ac=SND.ac; if(!ac) return; const n=Math.max(1,Math.floor(ac.sampleRate*dur)), b=ac.createBuffer(1,n,ac.sampleRate), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/n,1.6);
  const s=ac.createBufferSource(), f=ac.createBiquadFilter(), v=ac.createGain(); s.buffer=b; f.type=type; f.frequency.setValueAtTime(f0,at); f.frequency.exponentialRampToValueAtTime(Math.max(40,f1),at+dur); v.gain.value=vol; s.connect(f); f.connect(v); v.connect(ac.destination); s.start(at); }
function tone(at,f0,f1,dur,vol,type){ const ac=SND.ac; if(!ac) return; const o=ac.createOscillator(), v=ac.createGain(); o.type=type||"sine"; o.frequency.setValueAtTime(f0,at); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),at+dur); v.gain.setValueAtTime(vol,at); v.gain.exponentialRampToValueAtTime(.001,at+dur); o.connect(v); v.connect(ac.destination); o.start(at); o.stop(at+dur+.02); }
const FX={
  fire:at=>{ noise(at,.5,.5,"lowpass",1400,120); tone(at,150,40,.45,.5,"sine"); },                              /* the cannon */
  miss:at=>{ noise(at,.7,.35,"bandpass",2600,500); tone(at+.05,420,160,.25,.08,"sine"); },                          /* a splash */
  hit:at=>{ noise(at,.45,.7,"lowpass",3000,200); tone(at,220,50,.35,.6,"square"); tone(at,900,300,.12,.25,"sawtooth"); }, /* POW */
  sunk:at=>{ FX.hit(at); noise(at+.12,1.1,.6,"lowpass",900,60); tone(at+.1,300,35,1,.5,"sawtooth"); },
  win:at=>{ [523,659,784,1046].forEach((f,i)=>tone(at+i*.14,f,f,.3,.2,"triangle")); },
  lose:at=>{ [392,330,262,196].forEach((f,i)=>tone(at+i*.2,f,f*.97,.35,.18,"triangle")); }
};
/* runs after each phone screen is drawn: plays every shot it has not heard yet, in order (the first draw on a page stays quiet) */
function drawn(v,id,ui){
  if(id===null||!v.log) return; const top=v.log.length?v.log[v.log.length-1].k:0;
  if(ui.heard===undefined){ ui.heard=top; ui.heardRound=v.round; return; }
  if(ui.heardRound!==v.round){ ui.heardRound=v.round; ui.heard=top; ui.endPlayed=false; }
  const fresh=v.log.filter(r=>r.k>ui.heard); ui.heard=top;
  if(SND.mute) return; unlock(); const ac=SND.ac; if(!ac||ac.state!=="running") return; let at=ac.currentTime+.05;
  for(const r of fresh){ FX.fire(at); const kind=r.sunk?"sunk":r.hit?"hit":"miss"; FX[kind](at+.55); at+=.95; }
  if(v.phase==="over"&&!ui.endPlayed){ ui.endPlayed=true; FX[v.winner===id?"win":"lose"](at+.4); }
}
/* taps that only change this phone's screen */
function tap(d,ui){
  unlock();
  if(d.put!==undefined){ const i=+d.ship; ui.fleet[i]=G.span(+d.put,SHIPS[i][1],ui.down); ui.pick=null; }
  else if(d.lift!==undefined){ const i=ui.fleet.findIndex(f=>f&&f.includes(+d.lift)); if(i>=0){ ui.fleet[i]=null; ui.pick=i; } }
  else if(d.turn) ui.down=!ui.down;
  else if(d.auto) ui.fleet=G.scatter(rnd,ui.fleet.every(f=>f)?null:ui.fleet);
  else if(d.wipe){ ui.fleet=SHIPS.map(()=>null); ui.pick=null; }
  else if(d.aim!==undefined){ unlock(); const c=+d.aim; ui.aims=ui.aims||[]; const k=ui.aims.indexOf(c); if(k>=0) ui.aims.splice(k,1); else if(ui.aims.length<(ui.limit||1)) ui.aims.push(c); else if((ui.limit||1)===1) ui.aims=[c]; }
  else if(d.mute){ SND.mute=!SND.mute; try{ localStorage.setItem("gt-sea-mute",SND.mute?"1":"0"); }catch(e){} }
}
function answered(c,ok,ui){ if(c.a==="fire") ui.aims=[]; }
/* playing alone: the computer takes the other side. Returns true if it did something. */
function bot(t){
  const g=t.game, CPU="cpu";
  if(g.phase==="setup"&&g.sides.some(s=>s!==CPU&&g.fleets[s])&&!g.fleets[CPU]) return G.ready(g,CPU,"Computer",G.scatter(rnd),rnd);
  return g.phase==="playing"&&g.turn===CPU&&G.fire(g,CPU,G.aim(g,CPU,rnd));
}
G.table={drawn,bot,autoLabel:null,next:"",newGame:old=>old&&old.v===1&&old.fleets?Object.assign(old,{opts:Object.assign({names:1,salvo:1},old.opts)}):G.newGame(),command,main,skip,view,privateView,tableHtml,status,phoneHtml,tap,answered,options:(root.Theme?[root.Theme.NAMES_OPTION]:[]).concat([{key:"salvo",label:"Shots per turn",choices:[["1","One shot (classic)"],["5","Salvo: 5 shots"],["0","Salvo: one shot per ship you have afloat"]]}]),
  leave:()=>true};
})(typeof window!=="undefined"?window:globalThis);
