"use strict";
/* Bluff (also called Cheat or I Doubt It) with two decks, one with red backs and one with blue. Every card played face down shows its back colour, so a claim of five queens in one colour cannot be true. */
(function(root){
const G={id:"bluff",name:"Bluff",maxPlayers:8}; (root.Games=root.Games||{}).bluff=G;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o).replace(/'/g,"&#39;")+"'", rnd=n=>root.Cards.randInt(n), opt=(g,k)=>+g.opts[k]||0;
const RL=["","A","2","3","4","5","6","7","8","9","10","J","Q","K"], RLONG=["","Aces","Twos","Threes","Fours","Fives","Sixes","Sevens","Eights","Nines","Tens","Jacks","Queens","Kings"];
const SUITS="SHDC", SYM={S:"♠",H:"♥",D:"♦",C:"♣"}, LN={1:"Easy",2:"Normal",3:"Strong"};
const rank=c=>+c.slice(1,-1), back=c=>c[0], suit=c=>c.slice(-1);
G.rank=rank; G.back=back;
const newDeck=()=>{ const out=[]; for(const d of "RB") for(const s of SUITS) for(let r=1;r<=13;r++) out.push(d+r+s); return out; };
const sortHand=h=>h.sort((a,b)=>rank(a)-rank(b)||SUITS.indexOf(suit(a))-SUITS.indexOf(suit(b))||(a[0]<b[0]?-1:1));
const cur=g=>g.ps[g.turn], nextRank=r=>r%13+1;
const seat=(g,id)=>g.ps.find(p=>p.id===id);
const note=(g,t)=>{ g.log.unshift(t); g.log=g.log.slice(0,8); };
G.start=(g,people,rnd2)=>{ if(g.phase==="play"||!people.length) return false; const R=rnd2||rnd, hs=people.slice(0,8);
  let nc=Math.min(opt(g,"cpus"),8-hs.length); if(hs.length===1&&nc<2) nc=2; const lv=opt(g,"level")||2;
  g.ps=hs.map(h=>({id:h.id,name:h.name,hand:[]})); for(let i=1;i<=nc;i++) g.ps.push({id:"cpu"+i,name:"Computer "+i+" ("+LN[lv]+")",cpu:lv,hand:[]});
  const d=newDeck(); for(let i=d.length-1;i>0;i--){ const j=R(i+1); [d[i],d[j]]=[d[j],d[i]]; } d.forEach((c,i)=>g.ps[i%g.ps.length].hand.push(c)); g.ps.forEach(p=>sortHand(p.hand));
  g.pile=[]; g.turn=R(g.ps.length); g.rank=1; g.last=null; g.win=null; g.reveal=null; g.passes=0; g.choose=false; g.log=[]; g.winner=null; g.phase="play"; g.n++; return true; };
/* the window after a play: the others may call Bluff. It ends when everyone has answered, or when time is up. */
const windowMs=(g,pid)=>{ const humans=g.ps.filter(p=>!p.cpu&&p.id!==pid).length; return humans?Math.max(0,opt(g,"window"))*1000:1200; };
function closeWindow(g){ g.win=null; const lp=seat(g,g.last.pid); if(!lp.hand.length){ g.winner=lp.id; g.phase="done"; note(g,lp.name+" played the last card and nobody called."); } g.n++; }
G.tick=g=>{ if(g.phase==="play"&&g.win&&Date.now()>=g.win.until){ closeWindow(g); return true; } return false; };
G.play=(g,id,cards)=>{ const p=cur(g); if(g.phase!=="play"||p.id!==id) return false; p.msg=""; if(g.choose){ p.msg="Pick the new rank first."; return true; } if(g.win){ p.msg="Wait a moment: the others may call Bluff."; return true; }
  cards=[...new Set(Array.isArray(cards)?cards:[])]; const max=opt(g,"max")||8;
  if(!cards.length||cards.length>max||!cards.every(c=>p.hand.includes(c))){ p.msg=!cards.length?"Pick the cards to play.":cards.length>max?"You can play at most "+max+" cards.":"Those cards are not in your hand."; return true; }
  p.hand=p.hand.filter(c=>!cards.includes(c)); g.pile.push(...cards); g.reveal=null;
  g.last={pid:p.id,name:p.name,rank:g.rank,n:cards.length,cards,backs:cards.map(back)}; note(g,p.name+" played "+cards.length+" card"+(cards.length>1?"s":"")+" as "+RLONG[g.rank]+".");
  g.passes=0; g.rank=nextRank(g.rank); g.turn=(g.turn+1)%g.ps.length; g.win={until:Date.now()+windowMs(g,p.id),ok:[]}; g.n++; return true; };
G.ok=(g,id)=>{ if(g.phase!=="play"||!g.win||!g.last||id===g.last.pid||!seat(g,id)) return false; if(!g.win.ok.includes(id)) g.win.ok.push(id);
  if(g.ps.every(p=>p.id===g.last.pid||g.win.ok.includes(p.id))) closeWindow(g); else g.n++; return true; };
G.bluff=(g,id)=>{ if(g.phase!=="play"||!g.win||!g.last||id===g.last.pid||!seat(g,id)) return false; const L=g.last, liar=seat(g,L.pid), caller=seat(g,id), truth=L.cards.every(c=>rank(c)===L.rank);
  const loser=truth?caller:liar, winner=truth?liar:caller; loser.hand.push(...g.pile); sortHand(loser.hand); const took=g.pile.length; g.pile=[];
  g.reveal={caller:caller.name,player:liar.name,rank:L.rank,cards:L.cards,truth,loser:loser.name,took}; g.win=null; g.last=null;
  note(g,caller.name+" called Bluff: "+(truth?liar.name+" told the truth, so "+caller.name:liar.name+" lied, so "+liar.name)+" takes the pile ("+took+" cards).");
  g.turn=g.ps.indexOf(winner); g.passes=0; g.choose=false; const out=g.ps.find(p=>!p.hand.length); if(out){ g.winner=out.id; g.phase="done"; } g.n++; return true; };

/* pass: allowed after someone has played. When everyone else has passed, the last player to play picks the new rank. */
G.pass=(g,id)=>{ const p=cur(g); if(g.phase!=="play"||p.id!==id||g.win||g.choose||!g.last||g.last.pid===id) return false;
  g.passes=(g.passes||0)+1; note(g,p.name+" passed."); g.turn=(g.turn+1)%g.ps.length;
  if(g.passes>=g.ps.length-1){ g.choose=true; g.turn=g.ps.indexOf(seat(g,g.last.pid)); note(g,"Everyone passed: "+cur(g).name+" picks the next rank."); } g.n++; return true; };
G.pick=(g,id,r)=>{ if(g.phase!=="play"||!g.choose||cur(g).id!==id||!(r>=1&&r<=13)) return false; g.rank=Math.floor(r); g.choose=false; g.passes=0; g.last=null; note(g,cur(g).name+" chose "+RLONG[g.rank]+"."); g.n++; return true; };
/* ---- computer players ---- */
const C=(n,k)=>{ if(k<0||k>n) return 0; let r=1; for(let i=1;i<=k;i++) r=r*(n-k+i)/i; return r; };
const pHas=(U,uR,H,n)=>{ let p=0; for(let k=n;k<=Math.min(uR,H);k++) p+=C(uR,k)*C(U-uR,H-k)/C(U,H); return p; };
/* a claim is certainly false when it needs more cards of one back colour than can exist: four of each rank per deck */
G.impossible=(cards,rk,myHand)=>{ for(const d of "RB"){ const claimed=cards.filter(c=>back(c)===d).length, mine=myHand.filter(c=>back(c)===d&&rank(c)===rk).length; if(claimed+mine>4) return true; } return false; };
function decideCall(g,c){ const L=g.last, lv=c.cpu, R=L.rank, lp=seat(g,L.pid), out=!lp.hand.length;
  if(G.impossible(L.cards,R,c.hand)) return lv===1?rnd(2)===0:true;
  if(lv===1) return rnd(20)===0;
  if(out) return rnd(20)>0;
  if(lv===2) return L.n>=4?rnd(100)<35:rnd(100)<8;
  const mineR=c.hand.filter(x=>rank(x)===R).length, U=104-c.hand.length, has=pHas(U,8-mineR,lp.hand.length+L.n,L.n), q=.65, truth=has*q/(has*q+(1-has));
  return truth<.45; }
function cpuPlay(g,p){ const lv=p.cpu, R=g.rank, max=opt(g,"max")||8, real=p.hand.filter(c=>rank(c)===R);
  if(real.length) return G.play(g,p.id,real.slice(0,max));
  const n=lv===1?1:(rnd(3)===0?2:1); let pool=p.hand.slice();
  if(lv===3){ const seats=g.ps.length, need=new Set(); for(let i=0;i<6;i++) need.add(((R-1+i*seats)%13)+1); const dump=pool.filter(c=>!need.has(rank(c))); if(dump.length>=n) pool=dump; }
  const pick=[]; while(pick.length<n&&pool.length){ const i=rnd(pool.length); pick.push(pool.splice(i,1)[0]); }
  return G.play(g,p.id,pick); }
G.botTurn=g=>{ if(g.phase!=="play") return false;
  if(g.win){ if(G.tick(g)) return true; let changed=false;
    for(const c of g.ps.filter(x=>x.cpu&&x.id!==g.last.pid&&!g.win.ok.includes(x.id))){ if(decideCall(g,c)) return G.bluff(g,c.id); G.ok(g,c.id); changed=true; if(!g.win) return true; }
    return true; }
  const p=cur(g); if(!p.cpu) return false;
  if(g.choose){ const cnt={}; p.hand.forEach(c=>cnt[rank(c)]=(cnt[rank(c)]||0)+1); let best=0,bn=-1; for(const r in cnt) if(cnt[r]>bn){ bn=cnt[r]; best=+r; } return G.pick(g,p.id,p.cpu===1||!best?1+rnd(13):best); }
  if(g.last&&p.cpu>=2&&!p.hand.some(c=>rank(c)===g.rank)&&rnd(100)<40) return G.pass(g,p.id);
  return cpuPlay(g,p); };

/* ---- screens ---- */
const T={};
T.command=(t,id,c,people)=>{ const g=t.game;
  if(c.a==="start") return c.n===g.n&&people.some(p=>p.id===id)&&G.start(g,people);
  if(c.a==="again"){ if(g.phase!=="done") return false; g.phase="waiting"; g.n++; return true; }
  if(c.n!==g.n) return false;
  if(c.a==="pass") return G.pass(g,id); if(c.a==="rank") return G.pick(g,id,+c.r); if(c.a==="play") return G.play(g,id,c.cards); if(c.a==="bluff") return G.bluff(g,id); if(c.a==="ok") return G.ok(g,id); return false; };
T.main={label:t=>t.game.phase==="done"?"New game":"Start the game",quiet:true,onPhone:()=>true,can:(t,people)=>t.game.phase!=="play"&&people.length>0,run:(t,people)=>{ if(t.game.phase==="done") t.game.phase="waiting"; return G.start(t.game,people); },auto:()=>false};
T.skip=null;
T.view=(t,people)=>{ const g=t.game, L=g.last; return {game:"bluff",n:g.n,phase:g.phase,ids:(g.ps||[]).map(p=>p.id),names:(g.ps||[]).map(p=>p.name),counts:(g.ps||[]).map(p=>p.hand.length),turnId:g.phase==="play"?cur(g).id:null,choose:!!g.choose,
  rank:g.rank||1,pile:(g.pile||[]).length,last:L?{pid:L.pid,name:L.name,rank:L.rank,n:L.n,backs:L.backs}:null,
  win:g.win?{secs:Math.max(0,Math.ceil((g.win.until-Date.now())/1000)),ok:g.win.ok}:null,reveal:g.reveal||null,log:g.log||[],winner:g.winner||null,max:opt(g,"max")||8,seatsHere:people.slice(0,8).map(p=>({id:p.id,name:p.name}))}; };
T.privateView=(t,id)=>{ const p=t.game.ps&&t.game.ps.find(x=>x.id===id); return p?{in:true,hand:p.hand,msg:p.msg||""}:{in:false}; };
const cardHtml=(c,cls)=>'<span class="bk '+(suit(c)==="H"||suit(c)==="D"?"redsuit ":"")+(cls||"")+'"><b>'+RL[rank(c)]+SYM[suit(c)]+'</b><i class="bb '+(back(c)==="R"?"r":"b")+'">'+back(c)+'</i></span>';
const backsHtml=b=>'<span class="bbacks">'+b.map(d=>'<i class="bc '+(d==="R"?"r":"b")+'">'+d+'</i>').join("")+'</span>';
const head=h=>'<h1 id="status" role="status" class="tight">'+h+'</h1>';
const playersHtml=v=>'<div class="bplayers">'+v.names.map((n,i)=>'<span class="'+(v.ids[i]===v.turnId?"turn":"")+'"><b>'+esc(n)+'</b> '+v.counts[i]+'</span>').join("")+'</div>';
function revealHtml(v){ const r=v.reveal; if(!r) return ""; return '<div class="breveal" id="reveal"><p><b>'+esc(r.caller)+'</b> called Bluff on '+esc(r.player)+'. The cards were:</p><div class="bcards">'+r.cards.map(c=>cardHtml(c,rank(c)===r.rank?"ok":"bad")).join("")+'</div><p>'+(r.truth?'It was <b>true</b>':'It was a <b>lie</b>')+' ('+RLONG[r.rank]+' were claimed). '+esc(r.loser)+' takes '+r.took+' cards.</p></div>'; }
function lastHtml(v){ const L=v.last; if(!L) return v.phase==="play"?'<p class="dim">The pile is empty.</p>':""; return '<div class="blast" id="last"><p><b>'+esc(L.name)+'</b> played '+L.n+' card'+(L.n>1?"s":"")+' as <b>'+RLONG[L.rank]+'</b>'+'</p>'+backsHtml(L.backs)+'</div>'; }
T.tableHtml=v=>v.phase==="waiting"?'<p>Bluff: play cards face down and say what they are. Two decks, one with red backs and one with blue, so the backs give liars away.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :'<div class="big">'+playersHtml(v)+'<p>Pile: <b>'+v.pile+'</b> cards'+(v.phase==="play"&&v.choose?" · "+esc(v.names[v.ids.indexOf(v.turnId)])+" picks a new rank":v.phase==="play"?' · next: <b>'+esc(v.names[v.ids.indexOf(v.turnId)])+'</b> plays <b>'+RLONG[v.rank]+'</b>':"")+'</p>'+lastHtml(v)+(v.win?'<p class="bwin">Call Bluff on your phone! '+v.win.secs+'s</p>':"")+revealHtml(v)+(v.phase==="done"?'<h2 id="winner">'+esc(v.names[v.ids.indexOf(v.winner)])+' wins</h2>':"")+'<ul class="wlog">'+v.log.slice(0,5).map(esc).map(x=>'<li>'+x+'</li>').join("")+'</ul></div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?"Game over":"Turn: "+esc(v.names[v.ids.indexOf(v.turnId)]);
const cnt=(cards,d)=>cards.filter(c=>back(c)===d).length;
const HELP=['Get rid of all your cards first.','Cards go face down. The rank to match goes Aces, Twos … Kings, one step per play. Play 1 to "+"MAX cards and say they are that rank. You may lie.','Everyone sees the back colour (red or blue) of the cards you play. There are only four of each rank in each colour, so five queens with the same colour back is a lie.','After a play, anyone else can press Bluff! before the timer runs out. If the cards really were that rank, the caller takes the whole pile. If not, the player takes it. Whoever won the call leads next.','You can Pass instead of playing (not when you lead). If everyone else passes, the last player to play picks the new rank to match. The pile stays and keeps growing.','Play your last card and survive the call window to win.'];
const help=(ui,v)=>'<button class="plain wide" id="helpbtn" data-help="1">'+(ui.help?"Hide how to play":"How to play")+'</button>'+(ui.help?'<div class="bhelp" id="help"><ol>'+HELP.map(x=>'<li>'+esc(x.replace('"+"MAX',v.max))+'</li>').join("")+'</ol></div>':"");
T.phoneHtml=(v,id,ui,own)=>{
  const here=v.seatsHere.some(s=>s.id===id);
  if(v.phase==="waiting") return head("Bluff")+'<p class="dim">Play cards face down and say what they are. Others can call Bluff. Two decks with red and blue backs: five queens all with red backs cannot be true. First to get rid of every card wins.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>')+help(ui,v);
  const mine=own&&own.in, hand=mine?own.hand:[], myTurn=mine&&v.phase==="play"&&v.turnId===id&&!v.win&&!v.choose;
  ui.sel=(ui.sel||[]).filter(c=>hand.includes(c)); if(!myTurn&&!(v.turnId===id)) ui.sel=ui.sel;
  let h=head(v.phase==="done"?"Game over":v.choose&&v.turnId===id?"Everyone passed: pick the next rank":myTurn?"Your turn: play "+RLONG[v.rank]:v.turnId===id?"Wait: others may call":esc(v.names[v.ids.indexOf(v.turnId)])+" plays "+RLONG[v.rank])+playersHtml(v)+'<p class="dim">Pile: '+v.pile+' cards</p>'+lastHtml(v);
  if(v.win&&mine&&v.last&&v.last.pid!==id){ const answered=v.win.ok.includes(id);
    h+='<div class="row"><button id="bluff" '+cmd({a:"bluff",n:v.n})+'>Bluff! ('+v.win.secs+'s)</button>'+(answered?"":'<button class="plain" id="fine" '+cmd({a:"ok",n:v.n})+'>Fine</button>')+'</div>'; }
  else if(v.win) h+='<p class="dim" id="waitcall">Waiting for calls… '+v.win.secs+'s</p>';
  h+=revealHtml(v);
  if(v.phase==="done") h+='<h2 id="winner">'+esc(v.names[v.ids.indexOf(v.winner)])+' wins</h2>'+(here?'<button id="again" class="wide" '+cmd({a:"again",n:v.n})+'>New game</button>':"");
  if(mine){ if(own.msg) h+='<p class="dwarn" id="bmsg">'+esc(own.msg)+'</p>';
    const sel=ui.sel, bad=sel.length&&G.impossible(sel,v.rank,hand.filter(c=>!sel.includes(c)));
    if(v.choose&&v.turnId===id) h+='<div class="bpick" id="pick">'+RL.slice(1).map((l,i)=>'<button '+cmd({a:"rank",n:v.n,r:i+1})+'>'+l+'</button>').join("")+'</div>';
    if(myTurn){ h+='<p id="selinfo" class="dim">'+(sel.length?sel.length+" selected: "+cnt(sel,"R")+" red back, "+cnt(sel,"B")+" blue back":"Tap the cards to play.")+(sel.length>v.max?" (at most "+v.max+")":"")+'</p>'+(bad?'<p class="dwarn" id="tell">Careful: that claim is impossible. Only four '+RLONG[v.rank].toLowerCase()+' exist in each colour.</p>':"")+
      '<button id="play" class="wide" '+(sel.length&&sel.length<=v.max?cmd({a:"play",n:v.n,cards:sel}):"disabled")+'>Play '+sel.length+' as '+RLONG[v.rank]+'</button>'+(v.last?'<button class="plain wide" id="pass" '+cmd({a:"pass",n:v.n})+'>Pass</button>':""); }
    h+='<div class="bhand" id="hand">'+hand.map(c=>'<button class="bh'+(ui.sel.includes(c)?" sel":"")+'" data-card="'+c+'"'+(myTurn?"":" disabled")+'>'+cardHtml(c)+'</button>').join("")+'</div>'; }
  h+='<ul class="wlog">'+v.log.slice(0,4).map(esc).map(x=>'<li>'+x+'</li>').join("")+'</ul>'; return h+help(ui,v); };
T.tap=(d,ui)=>{ ui.sel=ui.sel||[]; if(d.help!==undefined) ui.help=!ui.help; if(d.card){ ui.sel=ui.sel.includes(d.card)?ui.sel.filter(c=>c!==d.card):ui.sel.concat(d.card); } };
T.hasHelp=true; T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>1000; T.bot=t=>G.botTurn(t.game);
T.newGame=old=>old&&old.v===1&&old.ps!==undefined?old:{v:1,n:0,phase:"waiting",opts:{cpus:"0",level:"2",max:"8",window:"8"},ps:[],pile:[],log:[]};
T.options=[{key:"cpus",label:"Computer players",choices:[["0","None (one person plays two computers)"],["1","1 computer"],["2","2 computers"],["3","3 computers"],["4","4 computers"],["5","5 computers"]]},{key:"level",label:"Computer level",choices:[["1","Easy"],["2","Normal"],["3","Strong"]]},
  {key:"max",label:"Cards per turn",choices:[["8","Up to 8"],["4","Up to 4"]]},{key:"window",label:"Time to call Bluff",choices:[["8","8 seconds"],["4","4 seconds"],["15","15 seconds"]]}];
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
