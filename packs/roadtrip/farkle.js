"use strict";
/* Farkle (I took "forkle" to mean this): six dice, set aside scoring dice and roll the rest, or bank the turn's points. Roll nothing that scores and you Farkle: the
   turn's points are lost. Score all six and you roll all six again. Scoring: a 1 is 100, a 5 is 50; three of a kind is 100 times the number (three 1s: 1000);
   four, five, six of a kind 1000, 2000, 3000; straight 1-6 or three pairs 1500. Optional 500 to get on the board. When someone reaches the target, everyone else gets one last turn. */
(function(root){
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'", rnd=n=>root.Cards.randInt(n);
const isCpu=id=>typeof id==="string"&&id.startsWith("cpu");
const say=(g,s)=>{ g.log=g.log.concat(s).slice(-6); };
const G={id:"farkle",name:"Farkle",maxPlayers:6};
/* points for exactly these dice, or 0 if any die in the group does not score */
G.score=dice=>{
  const c=[0,0,0,0,0,0,0]; dice.forEach(d=>{ c[d]++; }); const k=dice.length; if(!k) return 0;
  if(k===6&&c.slice(1).every(x=>x===1)) return 1500;
  if(k===6&&c.slice(1).filter(x=>x===2).length===3) return 1500;
  if(k===6&&c.slice(1).includes(4)&&c.slice(1).includes(2)) return 1500;
  let pts=0;
  for(let f=1;f<=6;f++){ const n=c[f]; if(!n) continue;
    if(n>=4) pts+=1000*(n-3); else if(n===3) pts+=f===1?1000:f*100; else if(f===1) pts+=100*n; else if(f===5) pts+=50*n; else return 0; }
  return pts;
};
G.hasScore=dice=>{ for(let m=1;m<(1<<dice.length);m++) if(G.score(dice.filter((_,i)=>m>>i&1))>0) return true; return false; };
G.newGame=()=>({v:1,n:0,phase:"waiting",opts:{cpus:1,target:10000,open:500},p:[],turn:0,stage:"toroll",dice:[],aside:[],free:6,pts:0,rolls:0,final:null,log:[],note:"",winner:null});
G.start=(g,people)=>{
  if(g.phase==="playing"||!people.length) return false; const hs=people.slice(0,6).map(p=>({id:p.id,name:p.name,score:0,on:false}));
  const total=Math.min(6,Math.max(2,hs.length+(g.opts.cpus|0))), cp=total-hs.length;
  for(let i=1;i<=cp;i++) hs.push({id:"cpu"+i,name:cp>1?"Computer "+i:"Computer",score:0,on:false});
  Object.assign(g,{p:hs,phase:"playing",turn:0,final:null,log:[],note:"",winner:null,n:g.n+1}); freshTurn(g); say(g,hs[0].name+" starts."); return true;
};
function freshTurn(g){ Object.assign(g,{stage:"toroll",dice:[],aside:[],free:6,pts:0}); }
function nextTurn(g){
  g.turn=(g.turn+1)%g.p.length;
  if(g.final!==null&&g.turn===g.final){ const top=Math.max(...g.p.map(p=>p.score)), w=g.p.filter(p=>p.score===top); g.phase="done"; g.winner=w.length===1?g.p.indexOf(w[0]):null;
    g.note=w.length===1?w[0].name+" wins with "+top+"!":"A tie at "+top+"."; g.turn=null; g.n++; return; }
  freshTurn(g); g.n++;
}
const canBankNow=g=>{ const p=g.p[g.turn]; return g.stage==="toroll"&&g.pts>0&&(p.on||g.opts.open===0||g.pts>=g.opts.open); };
G.canBank=canBankNow;
G.roll=(g,seat,rng)=>{
  if(g.phase!=="playing"||g.turn!==seat||g.stage!=="toroll") return false; const p=g.p[seat];
  g.dice=Array.from({length:g.free},()=>1+rng(6)); g.rolls++; g.n++;
  if(!G.hasScore(g.dice)){ say(g,p.name+" rolled "+g.dice.join(" ")+": Farkle!"); g.note=p.name+" Farkled and lost "+g.pts+"."; nextTurn(g); return true; }
  g.stage="pick"; g.note=""; return true;
};
G.take=(g,seat,idx)=>{
  if(g.phase!=="playing"||g.turn!==seat||g.stage!=="pick"||!Array.isArray(idx)) return false;
  idx=[...new Set(idx.map(Number))]; if(!idx.length||idx.some(i=>!(i>=0&&i<g.dice.length))) return false;
  const chosen=idx.map(i=>g.dice[i]), pts=G.score(chosen); if(!pts) return false;
  g.pts+=pts; g.aside=g.aside.concat(chosen); g.dice=g.dice.filter((_,i)=>!idx.includes(i)); g.free=g.dice.length;
  say(g,g.p[seat].name+" sets aside "+chosen.join(" ")+" for "+pts+".");
  if(g.free===0){ g.free=6; g.aside=[]; say(g,"Hot dice! "+g.p[seat].name+" rolls all six again."); }
  g.stage="toroll"; g.dice=[]; g.n++; return true;
};
G.bank=(g,seat)=>{
  if(g.phase!=="playing"||g.turn!==seat||!canBankNow(g)) return false; const p=g.p[seat];
  p.score+=g.pts; p.on=true; say(g,p.name+" banks "+g.pts+" (total "+p.score+")."); g.note=p.name+" banked "+g.pts+".";
  if(g.final===null&&p.score>=g.opts.target){ g.final=seat; say(g,p.name+" reached "+g.opts.target+": everyone else gets one more turn."); }
  nextTurn(g); return true;
};
/* the computer */
function bestTake(dice,pts,free){
  let best=null;
  for(let m=1;m<(1<<dice.length);m++){ const idx=[]; dice.forEach((_,i)=>{ if(m>>i&1) idx.push(i); }); const s=G.score(idx.map(i=>dice[i])); if(!s) continue;
    const left=dice.length-idx.length, val=s+(left===0?500:left*35); if(!best||val>best.val) best={idx,s,val,left}; }
  return best;
}
G.think=(g,rng)=>{
  const seat=g.turn; if(g.phase!=="playing"||seat===null||!isCpu(g.p[seat].id)) return false; const p=g.p[seat];
  if(g.stage==="toroll"){
    if(g.pts>0&&canBankNow(g)){ const free=g.free, behind=g.final!==null&&p.score+g.pts<Math.max(...g.p.map(q=>q.score)), need=free>=6?99999:free===5?2000:free===4?1000:free===3?500:300;
      if(g.pts>=need&&!behind) return G.bank(g,seat); if(g.final!==null&&p.score+g.pts>=Math.max(...g.p.filter(q=>q!==p).map(q=>q.score))+50&&g.pts>=300) return G.bank(g,seat); }
    return G.roll(g,seat,rng); }
  const t=bestTake(g.dice,g.pts,g.free); return G.take(g,seat,t.idx);
};
G.takeOver=(g,seat)=>{ const p=g.p[seat]; if(!p||isCpu(p.id)) return false; p.id="cpu-"+seat; p.name+=" (computer)"; g.n++; return true; };
(root.Games=root.Games||{}).farkle=G;
/* ---------------- screens ---------------- */
const T={}, seats=p=>p.slice(0,6);
T.command=(t,id,c,people)=>{ const g=t.game; if(!seats(people).some(p=>p.id===id)||c.n!==g.n) return false;
  if(c.a==="start") return G.start(g,seats(people));
  const s=g.p.findIndex(p=>p.id===id); if(s<0) return false;
  if(c.a==="roll") return G.roll(g,s,rnd); if(c.a==="take") return G.take(g,s,c.idx); if(c.a==="bank") return G.bank(g,s); return false; };
T.main={label:t=>t.game.phase==="done"?"Play again":"Start the game",quiet:true,onPhone:()=>true,can:(t,people)=>t.game.phase!=="playing"&&people.length>0,run:(t,people)=>G.start(t.game,seats(people)),auto:()=>false};
T.skip={label:"Let the computer take this turn's seat",confirm:"Hand this player's seat to the computer?",can:t=>t.game.phase==="playing"&&!isCpu(t.game.p[t.game.turn].id),run:t=>G.takeOver(t.game,t.game.turn)};
T.view=(t,people)=>{ const g=t.game;
  return {game:"farkle",n:g.n,phase:g.phase,target:g.opts.target,open:g.opts.open,cpus:g.opts.cpus,turn:g.turn,turnId:g.turn===null||!g.p[g.turn]?null:g.p[g.turn].id,stage:g.stage,dice:g.dice,aside:g.aside,free:g.free,pts:g.pts,rolls:g.rolls,
    bank:g.phase==="playing"&&G.canBank(g),final:g.final,p:g.p.map(p=>({id:p.id,name:p.name,score:p.score,on:p.on})),log:g.log,note:g.note,winner:g.winner,seats:seats(people).map(p=>({id:p.id,name:p.name}))}; };
T.privateView=()=>({});
const FACE=["","⚀","⚁","⚂","⚃","⚄","⚅"];
let began={rolls:-1,at:0};
const clock=v=>{ if(began.rolls!==v.rolls) began={rolls:v.rolls,at:Date.now()}; return Date.now()-began.at; };
const head=t=>'<h1 id="status" role="status" class="tight">'+t+'</h1>';
const board=v=>'<div class="kids">'+v.p.map((p,i)=>'<div class="kid'+(v.turn===i?" turn":"")+'"><b>'+esc(p.name)+'</b><span>'+p.score+(p.on?"":" · not on the board")+'</span></div>').join("")+'</div>';
function diceHtml(v,sel){
  const el=clock(v), fresh=el<600; let h='<div class="fdice" id="dice">';
  v.dice.forEach((d,i)=>{ const on=sel&&sel.includes(i); h+=(sel?'<button class="die'+(on?" on":"")+(fresh?" roll":"")+'" data-die="'+i+'" aria-label="die '+(i+1)+': '+d+'"'+(fresh?' style="animation-delay:-'+el+'ms"':"")+'>':'<span class="die'+(fresh?" roll":"")+'"'+(fresh?' style="animation-delay:-'+el+'ms"':"")+'>')+FACE[d]+(sel?'</button>':'</span>'); });
  return h+'</div>';
}
const asideHtml=v=>v.aside.length?'<p class="dim">Set aside: '+v.aside.map(d=>'<b class="aside">'+FACE[d]+'</b>').join("")+'</p>':"";
T.tableHtml=v=>v.phase==="waiting"?'<p>Farkle for 2 to 6. Roll the dice, keep what scores, bank before you Farkle.</p>':board(v)+'<div class="big"><p>Turn points <b id="tpts">'+v.pts+'</b> · '+v.free+' dice to roll</p>'+diceHtml(v,null)+asideHtml(v)+'</div><ul class="shiplog" id="log">'+v.log.slice(-4).map(l=>"<li>"+esc(l)+"</li>").join("")+'</ul>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?v.note:((v.p[v.turn]||{}).name||"")+" to roll.";
T.phoneHtml=(v,id,ui,mine)=>{
  const here=v.seats.some(s=>s.id===id), me=v.p.findIndex(p=>p.id===id);
  if(v.phase==="waiting") return head("Farkle")+'<p class="dim">Set aside scoring dice and roll the rest, or bank. 1 = 100, 5 = 50, three of a kind = 100 × the number (three 1s = 1000), four = 1000, five = 2000, six = 3000, straight or three pairs = 1500. First to '+v.target+'; '+(v.open?v.open+' to get on the board.':"no minimum to get on the board.")+'</p><p class="dim">At the table: '+v.seats.map(s=>esc(s.name)).join(", ")+'.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>');
  if(ui.nf!==v.n){ ui.nf=v.n; ui.sel=[]; }
  if(me<0) return head("Watching")+board(v)+diceHtml(v,null);
  const turn=v.phase==="playing"&&v.turn===me, pick=turn&&v.stage==="pick", pts=pick&&ui.sel.length?G.score(ui.sel.map(i=>v.dice[i])):0;
  const title=v.phase==="done"?(v.winner===me?"You won!":v.winner===null?"A tie":esc(v.p[v.winner].name)+" wins"):turn?(pick?"Pick the dice that score":"Your turn"):esc((v.p[v.turn]||{}).name||"")+" is rolling";
  let h=head(title)+board(v)+(v.note?'<p id="news">'+esc(v.note)+'</p>':"");
  if(v.phase==="playing") h+='<p class="fpts">Turn points <b id="tpts">'+v.pts+'</b>'+(v.final!==null?' · <span class="dim">last round</span>':"")+'</p>'+diceHtml(v,pick?ui.sel:null)+asideHtml(v);
  if(pick) h+='<button id="take" class="wide" '+(pts?cmd({a:"take",idx:ui.sel,n:v.n}):"disabled")+'>'+(pts?"Keep selected: +"+pts:"Tap the scoring dice")+'</button>';
  else if(turn){ h+='<div class="two"><button id="roll" '+cmd({a:"roll",n:v.n})+'>Roll '+v.free+' dice</button><button id="bank" class="plain" '+(v.bank?cmd({a:"bank",n:v.n}):"disabled")+'>Bank '+v.pts+'</button></div>';
    if(v.pts>0&&!v.bank) h+='<p class="dim">You need '+v.open+' in one turn to get on the board.</p>'; }
  if(v.phase==="done") h+='<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Play again</button>';
  return h;
};
T.tap=(d,ui)=>{ if(d.die!==undefined){ const i=+d.die, k=ui.sel.indexOf(i); if(k>=0) ui.sel.splice(k,1); else ui.sel.push(i); } };
T.autoLabel=null; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=t=>t.game.stage==="pick"?900:1100; T.bot=t=>G.think(t.game,rnd);
T.newGame=old=>old&&old.v===1&&old.p&&old.stage?old:G.newGame();
T.options=[{key:"cpus",label:"Computer players",choices:[["0","none (people only)"],["1","1"],["2","2"],["3","3"],["4","4"]]},{key:"target",label:"Game to",choices:[["5000","5000"],["10000","10000"]]},{key:"open",label:"To get on the board",choices:[["500","500 in one turn"],["0","no minimum"]]}];
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
