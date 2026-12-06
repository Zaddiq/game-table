"use strict";
/* Moon at the table: three players (computers fill empty chairs), one bid each, a discard, trump, and tricks; seen on a phone or the shared screen. */
(function(root){
const G=root.Games.moon, F=root.Games.forty2, esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'", rnd=n=>root.Cards.randInt(n), seats=people=>people.slice(0,3);
function command(t,id,c,people){
  const g=t.game; if(!seats(people).some(p=>p.id===id)||c.n!==g.n) return false; const seat=g.seats.indexOf(id);
  if(c.a==="start") return G.start(g,seats(people),rnd);
  if(seat<0) return false;
  if(c.a==="bid") return G.bid(g,seat,c.bid,rnd);
  if(c.a==="discard") return G.discard(g,seat,c.d);
  if(c.a==="call") return G.call(g,seat,c.t);
  if(c.a==="play") return G.play(g,seat,c.d);
  if(c.a==="next") return G.nextHand(g,rnd);
  return false;
}
const live=g=>["bidding","discard","calling","playing"].includes(g.phase);
const main={label:t=>t.game.phase==="over"?"Shake the next hand":t.game.phase==="done"?"New game":"Start (computers fill empty chairs)",quiet:true,onPhone:(v,id)=>v.phase==="waiting"||v.ids.includes(id),
  can:(t,people)=>!live(t.game)&&people.length>0,run:(t,people)=>t.game.phase==="over"?G.nextHand(t.game,rnd):G.start(t.game,seats(people),rnd),auto:t=>t.game.phase==="over"};
const skip={label:"Let the computer take this seat",confirm:"Hand this player's seat to the computer?",can:t=>live(t.game)&&!G.isCpu(t.game.seats[t.game.turn]),run:t=>G.takeOver(t.game,t.game.turn)};
function view(t,people){ const g=t.game;
  return {game:"moon",n:g.n,phase:g.phase,names:g.names,ids:g.seats,count:g.hands.map(h=>h.length),turnSeat:g.turn,turn:g.turn===null?null:g.seats[g.turn],dealer:g.dealer,bids:g.bids,high:g.high,t:g.t,
    trick:g.trick,last:g.last,tricks:g.tricks,scores:g.scores,target:g.opts.target,note:g.note,gain:g.phase==="over"||g.phase==="done"?g.gain:null,seats:seats(people).map(p=>({id:p.id,name:p.name}))}; }
function privateView(t,id){ const g=t.game, s=g.seats.indexOf(id); if(s<0) return {n:g.n,seat:-1};
  return {n:g.n,seat:s,hand:g.hands[s],legal:G.legal(g,s),bids:g.phase==="bidding"&&g.turn===s?G.bidsFor(g):[]}; }
const bidText=b=>b===0?"pass":b===21?"the moon":String(b);
const called=v=>v.t===null?"":F.TRUMPS[v.t]+(v.t===8?"":" are trump");
function felt(v,me){
  const shown=v.trick.length?v.trick:v.last&&v.phase==="playing"?v.last.plays:[], old=!v.trick.length&&shown.length;
  const chair=(s,where)=>{ const p=shown.find(x=>x.seat===s), b=v.bids.find(x=>x.seat===s);
    return '<div class="chair '+where+(v.turnSeat===s?" turn":"")+'"><b>'+esc(v.names[s]||"Empty")+'</b><small>'+
      [v.phase==="bidding"?(b?bidText(b.bid):v.turnSeat===s?"bidding…":""):v.high&&v.high.seat===s?"bid "+bidText(v.high.bid)+" · "+v.tricks[s]+" tricks":v.tricks[s]+" tricks"].filter(Boolean).join(" · ")+'</small>'+
      (p?'<span class="'+(old?"old":"")+(old&&v.last.winner===s?" took":"")+'">'+F.bone(p.d)+'</span>':v.phase==="playing"?'<span class="gap"></span>':"")+'</div>'; };
  return '<div class="ring">'+chair((me+1)%3,"w")+chair((me+2)%3,"e")+chair(me,"s")+'<div class="mid">'+(called(v)?"<b>"+called(v)+"</b>":"")+(old?"<small>"+esc(v.names[v.last.winner])+" took it</small>":"")+'</div></div>'; }
const scoreBar=v=>'<div class="score three">'+[0,1,2].map(i=>'<span><small>'+esc(v.names[i]||"–")+'</small><b>'+v.scores[i]+'</b>'+(v.gain?'<small>'+(v.gain[i]>0?"+":"")+v.gain[i]+'</small>':"")+'</span>').join("")+'</div>';
const head=text=>'<h1 id="status" role="status" class="tight">'+text+'</h1>';
function tableHtml(v){
  if(v.phase==="waiting") return '<p>Three play Moon: you each get one bid, the winner takes the extra domino and names trump. Computers fill empty chairs.</p><p class="dim">'+v.seats.map(s=>esc(s.name)).join(", ")+'</p>';
  return '<div class="big">'+scoreBar(v)+felt(v,0)+'</div>'; }
function status(t,v){ if(v.phase==="waiting") return ""; if(v.phase==="over"||v.phase==="done") return v.note; const w={bidding:" to bid.",discard:" to discard.",calling:" to call trump.",playing:" to play."}[v.phase]; return v.note+" "+v.names[v.turnSeat]+w; }
function phoneHtml(v,id,ui,mine){
  const here=v.seats.some(s=>s.id===id), seat=v.ids.indexOf(id);
  if(v.phase==="waiting") return head("Moon")+'<p class="dim">Three-player 42: one bid each, the winner takes the extra domino. First to '+v.target+' points. Computers fill empty chairs.</p><p class="dim">At the table: '+v.seats.map(s=>esc(s.name)).join(", ")+'</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>');
  if(seat<0) return head("Watching")+scoreBar(v)+felt(v,0);
  const ready=mine&&mine.n===v.n&&mine.seat===seat, hand=mine&&mine.hand||[], turn=v.turnSeat===seat;
  if(ui.nm!==v.n){ ui.nm=v.n; ui.d=null; ui.bid=null; }
  const who=v.turnSeat===null?"":esc(v.names[v.turnSeat]);
  const top=Math.max(...v.scores), title=v.phase==="done"?(v.scores[seat]===top?"You won the game!":esc(v.names[v.scores.indexOf(top)])+" wins"):v.phase==="over"?"Hand over":
    v.phase==="bidding"?(turn?"Your bid":who+" is bidding"):v.phase==="discard"?(turn?"You took the extra domino: discard one":who+" is discarding"):v.phase==="calling"?(turn?"Call trump":who+" is calling"):turn?"Your play":who+" is playing";
  let h=head(title)+scoreBar(v)+(v.note?'<p id="news">'+esc(v.note)+'</p>':"")+felt(v,seat);
  const may=d=>ready&&turn&&(v.phase==="discard"||(v.phase==="playing"&&mine.legal.includes(d)));
  h+='<div class="hand7 moon">'+hand.map(d=>'<button class="bone'+(ui.d===d?" on":"")+(v.phase==="playing"&&turn&&!may(d)?" no":"")+'" data-d="'+d+'" aria-label="'+F.tile(d)+'" '+(may(d)?"":"disabled")+'>'+F.face(d)+'</button>').join("")+'</div>';
  if(v.phase==="playing"&&turn) h+='<button id="play" class="wide" '+(ui.d!==null&&may(ui.d)?cmd({a:"play",d:ui.d,n:v.n}):"disabled")+'>'+(ui.d!==null?"Play "+F.tile(ui.d):"Tap a domino")+'</button>';
  if(v.phase==="discard"&&turn) h+='<button id="discard" class="wide" '+(ui.d!==null?cmd({a:"discard",d:ui.d,n:v.n}):"disabled")+'>'+(ui.d!==null?"Discard "+F.tile(ui.d):"Tap the domino to throw away")+'</button>';
  if(v.phase==="bidding"&&turn&&ready) h+='<div class="bids">'+mine.bids.map(b=>'<button id="bid'+b+'" '+(ui.bid===b?'class="on" ':'class="plain" ')+'data-bid="'+b+'">'+(b===0?"Pass":b===21?"Moon":b)+'</button>').join("")+'</div>'+
    '<button id="bid" class="wide" '+(ui.bid!==null?cmd({a:"bid",bid:ui.bid,n:v.n}):"disabled")+'>'+(ui.bid===null?"Choose a bid":ui.bid?"Bid "+bidText(ui.bid):"Pass")+'</button>';
  if(v.phase==="calling"&&turn&&ready) h+='<div class="calls">'+F.TRUMPS.map((n,i)=>'<button id="call'+i+'" class="plain" '+cmd({a:"call",t:i,n:v.n})+'>'+n+'</button>').join("")+'</div>';
  if(v.phase==="over") h+='<button id="next" class="wide" '+cmd({a:"next",n:v.n})+'>Shake the next hand</button>';
  if(v.phase==="done") h+='<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>New game</button>';
  return h;
}
const tap=(d,ui)=>{ if(d.d!==undefined) ui.d=+d.d; else if(d.bid!==undefined) ui.bid=+d.bid; };
G.table={newGame:old=>old&&old.v===1&&old.seats&&old.scores?old:G.newGame(),command,main,skip,view,privateView,tableHtml,status,phoneHtml,tap,autoLabel:"Shake the next hand automatically",next:"hand",
  bot:t=>G.think(t.game,rnd),botsAlways:true,botDelay:t=>t.game.phase==="playing"&&!t.game.trick.length&&t.game.last?2600:1100,
  options:[{key:"target",label:"Game to",choices:[["21","21 points"],["11","11 points"]]}],leave:()=>true};
})(typeof window!=="undefined"?window:globalThis);
