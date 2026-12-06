"use strict";
/* 42 at the table: seats and partners, bidding, calling and playing on a phone, and the shared view. */
(function(root){
const G=root.Games.forty2;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const rnd=n=>root.Cards.randInt(n);
const seats=people=>people.slice(0,G.maxPlayers);
const CELLS=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
const half=n=>'<span class="half">'+[0,1,2,3,4,5,6,7,8].map(i=>'<i'+(CELLS[n].includes(i)?' class="p"':"")+'></i>').join("")+'</span>';
const face=d=>half(G.HI[d])+'<span class="bar"></span>'+half(G.LO[d]);
const bone=d=>'<span class="bone" role="img" aria-label="'+G.tile(d)+'">'+face(d)+'</span>';
G.face=face; G.bone=bone; G.half=half;
function command(t,id,c,people){
  const g=t.game, p=seats(people).find(x=>x.id===id); if(!p) return false;
  const seat=g.seats.indexOf(id);
  if(c.a==="sit") return G.sit(g,c.seat,p);
  if(c.n!==g.n) return false;
  if(c.a==="start") return G.start(g,seats(people),rnd);
  if(seat<0) return false;
  if(c.a==="bid") return G.bid(g,seat,c.bid,rnd);
  if(c.a==="call") return G.call(g,seat,c.t,c.low);
  if(c.a==="play") return G.play(g,seat,c.d);
  if(c.a==="next") return G.nextHand(g,rnd);
  return false;
}
const main={label:t=>t.game.phase==="over"?"Shake the next hand":t.game.phase==="done"?"New game":"Start (computers fill empty seats)",quiet:true,onPhone:(v,id)=>v.phase==="waiting"||v.ids.includes(id),
  can:(t,people)=>t.game.phase!=="playing"&&t.game.phase!=="bidding"&&t.game.phase!=="calling"&&people.length>0,
  run:(t,people)=>t.game.phase==="over"?G.nextHand(t.game,rnd):G.start(t.game,seats(people),rnd),auto:t=>t.game.phase==="over"};
const skip={label:"Let the computer take this seat",confirm:"Hand this player's seat to the computer?",
  can:t=>["bidding","calling","playing"].includes(t.game.phase)&&!G.isCpu(t.game.seats[t.game.turn]),run:t=>G.takeOver(t.game,t.game.turn)};
function view(t,people){
  const g=t.game;
  return {game:"forty2",n:g.n,phase:g.phase,names:g.names,ids:g.seats,cpu:g.seats.map(G.isCpu),count:g.hands.map(h=>h.length),turnSeat:g.turn,turn:g.turn===null?null:g.seats[g.turn],
    dealer:g.dealer,played:g.played,voids:g.voids||[[],[],[],[]],bids:g.bids,high:g.high,t:g.t,low:g.low,out:g.low&&g.high?(g.high.seat+2)%4:null,trick:g.trick,last:g.last,points:g.points,marks:g.marks,target:g.opts.marks,note:g.note,
    seats:seats(people).map(p=>({id:p.id,name:p.name}))};
}
function privateView(t,id){ const g=t.game, s=g.seats.indexOf(id); if(s<0) return {n:g.n,seat:-1};
  return {n:g.n,seat:s,hand:g.hands[s],legal:G.legal(g,s),bids:g.phase==="bidding"&&g.turn===s?G.bidsFor(g):[],low:g.phase==="calling"&&g.turn===s&&G.mayLow(g)}; }
const bidText=b=>b===0?"pass":String(b);
const called=v=>v.low?"Low boy":v.t===null?"":G.TRUMPS[v.t]+(v.t===8?"":" are trump");
/* the four chairs around the table, seen from seat "me" */
function felt(v,me){
  const shown=v.trick.length?v.trick:v.last&&v.phase!=="bidding"&&v.phase!=="calling"?v.last.plays:[];
  const old=!v.trick.length&&shown.length;
  const chair=(s,where)=>{ const p=shown.find(x=>x.seat===s), b=v.bids.find(x=>x.seat===s);
    return '<div class="chair '+where+(v.turnSeat===s?" turn":"")+'"><b>'+esc(v.names[s]||"Empty")+'</b><small>'+
      [v.out===s?"sits out":v.phase==="bidding"?(b?bidText(b.bid):v.turnSeat===s?"bidding…":""):v.high&&v.high.seat===s?(v.low?"low boy":"bid "+v.high.bid):"",v.dealer===s&&v.phase==="bidding"?"shook":""].filter(Boolean).join(" · ")+'</small>'+
      (p?'<span class="'+(old?"old":"")+(old&&v.last.winner===s?" took":"")+'">'+bone(p.d)+'</span>':v.phase==="playing"||shown.length?'<span class="gap"></span>':"")+'</div>'; };
  return '<div class="ring">'+chair((me+2)%4,"n")+chair((me+1)%4,"w")+chair((me+3)%4,"e")+chair(me,"s")+'<div class="mid">'+(called(v)?"<b>"+called(v)+"</b>":"")+(old?"<small>"+esc(v.names[v.last.winner])+" took "+v.last.worth+"</small>":"")+'</div></div>';
}
function score(v,me){
  const a=me&1, side=(i,label)=>'<span><small>'+label+'</small><b>'+v.marks[i]+'</b> '+(v.marks[i]===1?"mark":"marks")+(v.high&&!v.low?' · '+v.points[i]+' pts':"")+'</span>';
  return '<div class="score">'+side(a,"Your side")+side(1-a,"Other side")+'</div>';
}
function chairs(v,id){
  const waiting=v.phase==="waiting"||v.phase==="done";
  return '<div class="sit">'+[0,2,1,3].map(s=>{ const mine=v.ids[s]===id, open=waiting?!v.ids[s]||v.cpu[s]:v.cpu[s]&&!v.ids.includes(id);
    return '<button id="sit'+s+'" class="plain'+(mine?" mine":"")+'" '+(open?cmd({a:"sit",seat:s}):"disabled")+'><small>Team '+(s%2?"B":"A")+'</small>'+esc(v.names[s]||"Open seat")+(open&&v.ids[s]?" (take over)":"")+'</button>'; }).join("")+'</div>';
}
function tableHtml(v){
  if(v.phase==="waiting") return '<p>Players pick seats on their phones. Partners share a team letter.</p><p class="dim">'+[0,1,2,3].map(s=>"Team "+(s%2?"B":"A")+": "+esc(v.names[s]||"open")).join(" · ")+'</p>';
  return '<div class="big"><div class="score"><span><small>'+esc(v.names[0]+" and "+v.names[2])+'</small><b>'+v.marks[0]+'</b> marks · '+v.points[0]+' pts</span><span><small>'+esc(v.names[1]+" and "+v.names[3])+'</small><b>'+v.marks[1]+'</b> marks · '+v.points[1]+' pts</span></div>'+felt(v,0)+'</div>';
}
function status(t,v){ if(v.phase==="waiting") return ""; if(v.phase==="over"||v.phase==="done") return v.note; return v.note+" "+v.names[v.turnSeat]+(v.phase==="bidding"?" to bid.":v.phase==="calling"?" to call.":" to play."); }
const head=text=>'<h1 id="status" role="status" class="tight">'+text+'</h1>';
/* the advisor: works only from what this player can see; the thinking happens on the phone */
function advise(v,mine,seat,ui){
  const hand=mine.hand, name=G.tile;
  if(v.phase==="bidding"){ const a=G.appraise(hand,rnd,240,true), min=v.high?v.high.bid+1:30, ok=mine.bids.filter(b=>b>0&&b<=a.bid);
    if(ok.length&&a.bid>=min){ const b=ok.includes(min)?min:ok[0]; ui.bid=b; ui.adv="Bid "+b+(a.bid>b?" (this hand is good up to "+a.bid+")":"")+": about "+Math.round(a.odds*100)+"% to make "+a.bid+" with "+G.TRUMPS[a.t].toLowerCase()+" trump."; }
    else { ui.bid=0; ui.adv="Pass. No bid from here reaches a 60% chance"+(a.low>=0.7?", though low boy looks good ("+Math.round(a.low*100)+"%) if you win it":"")+"."; } return; }
  if(v.phase==="calling"){ const a=G.appraise(hand,rnd,240,mine.low); const low=mine.low&&a.low>=0.7&&a.low>a.odds; ui.sug=low?"low":a.t;
    ui.adv=low?"Call low boy: about "+Math.round(a.low*100)+"% to take no tricks.":"Call "+G.TRUMPS[a.t].toLowerCase()+": about "+Math.round(a.odds*100)+"% to make "+(v.high?v.high.bid:"it")+"."; return; }
  const r=G.advisePlay(v,mine,seat,rnd,260); ui.d=r[0].d;
  ui.adv=r.length===1?"Only one play: "+name(r[0].d)+".":"Play "+name(r[0].d)+": wins "+Math.round(r[0].p*100)+"% of tried deals. Next: "+name(r[1].d)+" "+Math.round(r[1].p*100)+"%."; }
function phoneHtml(v,id,ui,mine){
  const here=v.seats.some(s=>s.id===id), seat=v.ids.indexOf(id);
  if(v.phase==="waiting") return head("Pick your seat")+'<p class="dim">Seats side by side here are partners. Computers take any left empty.</p>'+chairs(v,id)+
    (here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>');
  if(seat<0) return head("Watching")+felt(v,0)+'<p class="dim">Take over a computer to play.</p>'+chairs(v,id);
  const ready=mine&&mine.n===v.n&&mine.seat===seat, hand=mine&&mine.hand||[], turn=v.turnSeat===seat;
  if(ui.n42!==v.n){ ui.n42=v.n; ui.d=null; ui.bid=null; ui.want=false; ui.adv=null; ui.sug=null; }
  if(ui.want&&ready&&turn&&ui.adv===null) advise(v,mine,seat,ui);
  const who=v.turnSeat===null?"":esc(v.names[v.turnSeat]);
  const title=v.phase==="done"?(v.marks[seat&1]>=v.target?"You won the game!":"The other side wins"):v.phase==="over"?"Hand over":
    v.phase==="bidding"?(turn?"Your bid":who+" is bidding"):v.phase==="calling"?(turn?"You won the bid: call it":who+" is calling"):turn?"Your play":v.out===seat?"You sit this one out":who+" is playing";
  let h=head(title)+score(v,seat)+(v.note?'<p id="news">'+esc(v.note)+'</p>':"")+felt(v,seat);
  const may=d=>ready&&v.phase==="playing"&&turn&&mine.legal.includes(d);
  h+='<div class="hand7">'+hand.map(d=>'<button class="bone'+(ui.d===d?" on":"")+(v.phase==="playing"&&turn&&!may(d)?" no":"")+'" data-d="'+d+'" aria-label="'+G.tile(d)+'" '+(may(d)?(ui.d===d?cmd({a:"play",d,n:v.n}):""):"disabled")+'>'+face(d)+'</button>').join("")+'</div>';
  if(v.phase==="playing"&&turn) h+='<button id="play" class="wide" '+(ui.d!==null&&may(ui.d)?cmd({a:"play",d:ui.d,n:v.n}):"disabled")+'>'+(ui.d!==null?"Play "+G.tile(ui.d):"Tap a domino")+'</button>';
  if(v.phase==="bidding"&&turn&&ready) h+='<div class="bids">'+mine.bids.map(b=>'<button id="bid'+b+'" '+(ui.bid===b?'class="on" ':'class="plain" ')+'data-bid="'+b+'">'+(b?b:"Pass")+'</button>').join("")+'</div>'+
    '<button id="bid" class="wide" '+(ui.bid!==null?cmd({a:"bid",bid:ui.bid,n:v.n}):"disabled")+'>'+(ui.bid===null?"Choose a bid":ui.bid?"Bid "+ui.bid:"Pass")+'</button>';
  if(v.phase==="calling"&&turn&&ready) h+='<div class="calls">'+G.TRUMPS.map((n,i)=>'<button id="call'+i+'" class="'+(ui.sug===i?"":"plain")+'" '+cmd({a:"call",t:i,low:false,n:v.n})+'>'+n+'</button>').join("")+(mine.low?'<button id="low" class="lowboy" '+cmd({a:"call",t:8,low:true,n:v.n})+'>Low boy</button>':"")+'</div>';
  if(v.phase==="over") h+='<button id="next" class="wide" '+cmd({a:"next",n:v.n})+'>Shake the next hand</button>';
  if(v.phase==="done") h+=chairs(v,id)+'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>New game</button>';
  if(ready&&turn&&["bidding","calling","playing"].includes(v.phase)) h+='<button id="advise" class="plain wide" data-advise="1">'+(ui.adv?"Advice":"Ask the advisor")+'</button>'+(ui.adv?'<p id="advice">'+esc(ui.adv)+'</p>':"");
  return h+'<p class="dim">First to '+v.target+' marks.</p>';
}
function tap(d,ui){ if(d.advise){ ui.want=true; ui.adv=null; } if(d.d!==undefined) ui.d=+d.d; else if(d.bid!==undefined) ui.bid=+d.bid; }
G.table={newGame:old=>old&&old.v===1&&old.seats&&old.marks?old:G.newGame(),command,main,skip,view,privateView,tableHtml,status,phoneHtml,tap,
  autoLabel:"Shake the next hand automatically",next:"hand",
  bot:t=>G.think(t.game,rnd),botsAlways:true,botDelay:t=>t.game.phase==="playing"&&!t.game.trick.length&&t.game.last?2600:1100,
  options:[{key:"stick",label:"If all pass",choices:[["false","shake again"],["true","shaker must bid"]]},{key:"lowboy",label:"Low boy",choices:[["true","allowed"],["false","off"]]},{key:"marks",label:"Game to",choices:[["7","7 marks"],["5","5 marks"],["3","3 marks"]]}],
  leave:()=>true};
})(typeof window!=="undefined"?window:globalThis);
