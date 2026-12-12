"use strict";
/* The dice game at the table: rolling and holding on a phone, the scorecard, and the shared scores. */
(function(root){
const G=root.Games.yacht, BOXES=G.BOXES;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const PIPS=["","\u2680","\u2681","\u2682","\u2683","\u2684","\u2685"];
const N=()=>root.Theme?root.Theme.names("yacht"):{title:"Yacht Sea Dice",boxes:BOXES.map(b=>b[1])};
const bname=k=>N().boxes[BOXES.findIndex(b=>b[0]===k)];
const label=k=>esc(bname(k));
const seats=people=>people.slice(0,G.maxPlayers);
function command(t,id,c,people){
  const g=t.game;
  { const r=root.Theme&&root.Theme.command(g,"yacht",id,c,people); if(r!==undefined) return r; }
  if(c.n!==g.n) return false;
  if(c.a==="start") return seats(people).some(p=>p.id===id)&&G.start(g,seats(people));
  if(c.a==="roll") return G.roll(g,id,c.hold,root.Cards.randInt);
  if(c.a==="score") return G.score(g,id,c.box);
  return false;
}
const main={label:t=>t.game.phase==="over"?"Play again":"Start game",quiet:true,can:(t,people)=>t.game.phase!=="playing"&&people.length>0,run:(t,people)=>G.start(t.game,seats(people)),auto:()=>false};
const skip={label:"Remove the player on turn",confirm:"Take the player whose turn it is out of this game?",can:t=>t.game.phase==="playing",run:t=>G.drop(t.game)};
function view(t,people){
  const g=t.game, p=G.current(g);
  return Object.assign(root.Theme?root.Theme.fields(g):{},{game:"yacht",n:g.n,phase:g.phase,turn:p?p.id:null,dice:g.dice,held:g.held,rolls:g.rolls,last:g.last,winners:g.winners,best:g.best,
    seats:seats(people).map(x=>({id:x.id,name:x.name})),
    players:g.players.map(x=>Object.assign({id:x.id,name:x.name,card:x.card,wins:g.wins[x.id]||0},G.totals(x)))});
}
const news=v=>v.last?esc(v.last.name)+" put "+v.last.points+" in "+label(v.last.box)+".":"";
const winners=v=>v.players.filter(p=>v.winners.includes(p.id)).map(p=>esc(p.name)).join(" and ");
const scores=v=>v.players.map(p=>'<div class="seat'+(v.turn===p.id?" turn":"")+'"><b>'+esc(p.name)+'</b> <span class="total">'+p.total+'</span><div class="dim">top '+p.upper+(p.bonus?" +35 bonus":"")+(p.extra?" · extra "+esc(bname("y"))+"s +"+p.extra:"")+(v.players.length>1?" · games won "+p.wins:"")+'</div></div>').join("");
const best=v=>v.best?'<p class="dim">Best score at this table: '+v.best.total+' by '+esc(v.best.name)+'</p>':"";
function tableHtml(v){
  if(root.Theme) root.Theme.use("yacht",v);
  if(v.phase==="waiting") return '<p>Waiting to start.</p>';
  const p=v.players.find(x=>x.id===v.turn);
  return (p&&v.dice.length?'<div class="seat"><div class="dice">'+v.dice.map((d,i)=>{ const a=v.held[i]?{c:"",s:""}:root.Cards.spin("yacht",v.turn+":"+v.rolls+":"+v.dice.join("")); return '<span class="'+a.c.trim()+'"'+a.s+">"+PIPS[d]+"</span>"; }).join("")+'</div></div>':"")+'<div id="seats">'+scores(v)+'</div>'+best(v);
}
function status(t,v){ if(v.phase==="waiting") return "Tap Start game when everyone has joined."; if(v.phase==="over") return winners(v)+(v.winners.length>1?" tie.":" wins."); return v.players.find(p=>p.id===v.turn).name+" is rolling."; }
const head=text=>'<h1 id="status" role="status" class="tight">'+text+'</h1>';
function card(p,open,pick,mine){
  const cell=([k])=>{ const name=esc(bname(k)), used=p.card[k]!==undefined, may=!used&&k in open;
    return '<button class="cat'+(used?" used":may?" may":"")+(pick===k?" on":"")+'" data-box="'+k+'"'+(may&&mine?"":" disabled")+'><span>'+name+'</span><b>'+(used?p.card[k]:may?open[k]:"")+'</b></button>'; };
  return '<div class="card2"><div>'+BOXES.slice(0,6).map(cell).join("")+'<div class="sub">Top '+p.upper+' / 63'+(p.bonus?" · +35":"")+'</div></div><div>'+BOXES.slice(6).map(cell).join("")+'</div></div>';
}
function phoneHtml(v,id,ui){
  if(root.Theme) root.Theme.use("yacht",v);
  const me=v.players.find(p=>p.id===id), seated=v.seats.some(s=>s.id===id);
  const startBtn=text=>seated?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>'+text+'</button>':"";
  if(v.phase==="waiting") return '<p class="dim" id="gametitle">'+esc(N().title)+'</p>'+head("Ready to roll")+'<p>At the table: '+v.seats.map(s=>esc(s.name)).join(", ")+'</p>'+startBtn("Start game")+(root.Theme?root.Theme.block(v,id,"yacht"):"");
  const p=v.players.find(x=>x.id===v.turn), turn=v.turn===id;
  const key=v.turn+":"+(me?Object.keys(me.card).length:0)+":"+v.players.length;
  if(ui.key!==key){ ui.key=key; ui.hold=[]; ui.box=null; }
  if(!turn||v.rolls===0){ ui.hold=[]; ui.box=null; }
  const open=turn&&v.rolls?G.choices(me.card,v.dice):{};
  if(ui.box&&!(ui.box in open)) ui.box=null;
  if(v.phase==="over") return head(v.winners.includes(id)?(v.winners.length>1?"You tie!":v.players.length>1?"You win!":"Final score "+me.total):winners(v)+" wins")+'<p>'+news(v)+'</p>'+scores(v)+best(v)+startBtn("Play again")+(me?card(me,{},null,false):"");
  const held=i=>turn?!!ui.hold[i]:!!v.held[i];
  const dice='<div class="five">'+[0,1,2,3,4].map(i=>{ const a=v.held[i]||!v.dice.length?{c:"",s:""}:root.Cards.spin("yachtp",v.turn+":"+v.rolls+":"+v.dice.join("")); return '<button class="die'+(held(i)?" held":"")+a.c+'"'+a.s+' data-die="'+i+'" aria-pressed="'+held(i)+'" aria-label="die '+(i+1)+(v.dice.length?" showing "+v.dice[i]:"")+'"'+(turn&&v.rolls>0&&v.rolls<3?"":" disabled")+'>'+(v.dice.length?PIPS[v.dice[i]]:"")+'</button>'; }).join("")+'</div>';
  let h=head(!me?"You're in on the next game":turn?(v.rolls===0?"Your turn":v.rolls<3?"Tap dice to hold":"Pick a box"):esc(p.name)+"'s turn")+'<p id="news">'+news(v)+'&nbsp;</p>'+dice;
  if(!me) return h+scores(v);
  if(turn) h+='<div class="row two"><button id="roll" '+(v.rolls<3?cmd({a:"roll",hold:[0,1,2,3,4].map(i=>!!ui.hold[i]),n:v.n}):"disabled")+'>'+(v.rolls<3?"Roll ("+(3-v.rolls)+" left)":"No rolls left")+'</button>'+
    '<button id="score" '+(ui.box?cmd({a:"score",box:ui.box,n:v.n}):"disabled")+'>'+(ui.box?"Score "+open[ui.box]:"Pick a box")+'</button></div>';
  else h+='<p class="dim">Your total: '+me.total+'</p>';
  return h+card(me,open,ui.box,turn)+scores(v)+best(v);
}
function tap(d,ui){ if(d.die!==undefined){ ui.hold[+d.die]=!ui.hold[+d.die]; } else if(d.box) ui.box=d.box; }
G.table={autoLabel:null,next:"",newGame:old=>old&&old.v===1&&old.players&&old.dice?Object.assign(old,{opts:old.opts||{names:1}}):G.newGame(),command,main,skip,view,tableHtml,status,phoneHtml,tap,options:root.Theme?[root.Theme.NAMES_OPTION]:[],leave:()=>true};
})(typeof window!=="undefined"?window:globalThis);
