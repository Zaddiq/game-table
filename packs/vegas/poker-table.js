"use strict";
/* Poker at the table: where the chips come from (the shared Vegas bank with a house rake, or a home game's own stacks),
   dealer's choice of game, and what the tablet and phones show. Rules are in poker.js. */
(function(root){
const G=root.Games.poker, B=root.Bank, esc=B.esc, cmd=B.cmd, isCpu=G.isCpu, r2=G.r2, Cards=root.Cards;
const MODES=["vegas","chips","cash"], GAMES=[null,"holdem","draw","jacks"];
const seated=(t,people)=>people.slice(0,G.maxPlayers);
const mode=t=>t.game.opts.mode|0, bbNow=t=>mode(t)===0?t.bank.min:t.game.opts.bb;
const buyin=bb=>bb*50;
/* what each player brings to the hand: Vegas players their shared chips; everyone else (and always the computers) a stack of their own */
function stackOf(t,peek){ const g=t.game; return id=>{ if(g.mode===0&&!isCpu(id)) return B.get(t.bank,id);
  let s=g.stacks[id]; if(s===undefined||(isCpu(id)&&s<g.bb)){ s=buyin(g.bb); if(!peek) g.stacks[id]=s; } return s; }; }
function seatUp(t,people){
  const g=t.game, humans=seated(t,people), ids=humans.map(p=>p.id); let want=Math.min(g.opts.cpus|0,G.maxPlayers-humans.length); if(humans.length+want<2) want=2-humans.length;
  const keep=g.order.filter(s=>isCpu(s.id)?true:ids.includes(s.id)).map(s=>isCpu(s.id)?s:{id:s.id,name:humans.find(h=>h.id===s.id).name});
  const cpus=keep.filter(s=>isCpu(s.id)).slice(0,want), out=keep.filter(s=>!isCpu(s.id));
  for(const h of humans) if(!out.some(s=>s.id===h.id)) out.push({id:h.id,name:h.name});
  for(let i=1;cpus.length<want;i++) if(!cpus.some(c=>c.id==="cpu"+i)) cpus.push({id:"cpu"+i,name:"Computer "+i});
  cpus.forEach((c,i)=>{ c.name=want>1?"Computer "+c.id.slice(3):"Computer"; });
  g.order=out.concat(cpus);
}
function pay(t){ const g=t.game; if(g.paid) return; g.paid=true;
  for(const p of g.p){ if(p.out) continue; if(g.mode===0&&!isCpu(p.id)) B.add(t.bank,p.id,r2(p.stack-p.start)); else g.stacks[p.id]=p.stack; }
  if(g.mode===0&&g.result&&g.result.rake) B.houseTook(t.bank,"poker",-g.result.rake); }
const finish=t=>{ if(t.game.phase==="over") pay(t); return true; };
function begin(t){ const g=t.game; g.paid=false; const ok=G.startHand(g,stackOf(t)); if(!ok){ g.paid=true; g.phase=g.hands?"over":"waiting"; return false; } return true; }
/* next hand: the deal moves one seat along, and the dealer picks the game unless the table fixed one */
function nextHand(t,people){
  const g=t.game; seatUp(t,people); g.mode=mode(t); g.bb=bbNow(t); const sof=stackOf(t), able=s=>sof(s.id)>=g.bb;
  if(g.order.filter(able).length<2) return false;
  const at=g.order.findIndex(s=>s.id===g.btn), n=g.order.length; let pick=null;
  for(let k=1;k<=n&&!pick;k++){ const s=g.order[(Math.max(at,-1)+k+n)%n]; if(able(s)) pick=s; }
  g.btn=pick.id; g.chooser=null; g.n++;
  if(g.carry>0){ g.variant="jacks"; return begin(t); }
  if(g.opts.game>0){ g.variant=GAMES[g.opts.game]; return begin(t); }
  g.phase="choosing"; g.chooser=g.btn; g.variant=null; return true;
}
function command(t,id,c,people){
  const g=t.game; if(!seated(t,people).some(p=>p.id===id)) return false;
  if(c.a==="topup"){ if(mode(t)===0||g.phase==="playing") return false; const bb=bbNow(t), s=stackOf({game:Object.assign({},g,{mode:mode(t),bb}),bank:t.bank},true)(id);
    if(s>=bb*10) return false; g.stacks[id]=buyin(bb); g.rebuys[id]=(g.rebuys[id]|0)+1; g.n++; return true; }
  if(c.n!==g.n) return false;
  if(c.a==="next"){ if(g.phase!=="waiting"&&g.phase!=="over") return false; return nextHand(t,people)&&finish(t); }
  if(c.a==="choose"){ if(g.phase!=="choosing"||g.chooser!==id||!G.VARIANTS[c.v]) return false; g.variant=c.v; return begin(t)&&finish(t); }
  if(c.a==="act") return G.act(g,id,c.w,c.to)&&finish(t);
  if(c.a==="draw") return G.draw(g,id,c.idx)&&finish(t);
  return false;
}
const main={label:t=>t.game.phase==="waiting"?"Deal the first hand":"Deal next hand",quiet:true,onPhone:()=>true,
  can:(t,people)=>(t.game.phase==="waiting"||t.game.phase==="over")&&people.length>0,
  run(t,people){ return nextHand(t,people)&&finish(t); }, auto:()=>false};
/* an absent player: a computer picks the game for the dealer, checks or folds for whoever's turn it is, stands pat on the draw */
const absent=g=>g.phase==="choosing"?g.chooser:g.phase==="playing"?(g.street==="draw"?(g.p.find(p=>!p.folded&&!isCpu(p.id)&&g.drawn[p.id]===undefined)||{}).id:g.turn>=0?g.p[g.turn].id:null):null;
const skip={label:"Play safe for this player",confirm:"Check or fold for this player?",can:t=>{ const id=absent(t.game); return !!id&&!isCpu(id); },
  run(t){ const g=t.game, id=absent(g); if(!id) return false;
    if(g.phase==="choosing"){ g.variant=Object.keys(G.VARIANTS)[Cards.randInt(3)]; return begin(t)&&finish(t); }
    return G.safe(g,id)&&finish(t); }};
function bot(t){ const g=t.game;
  if(g.phase==="choosing"&&isCpu(g.chooser)){ g.variant=Object.keys(G.VARIANTS)[Cards.randInt(3)]; return begin(t)&&finish(t); }
  return G.think(g)&&finish(t); }
function view(t,people){
  const g=t.game, over=g.phase==="over"&&g.result, m=g.mode===undefined?mode(t):g.mode, sof=stackOf({game:Object.assign({},g,{mode:mode(t),bb:bbNow(t)}),bank:t.bank},true);
  const hand=g.phase==="playing"||g.phase==="over";
  return {game:"poker",n:g.n,phase:g.phase,mode:hand?g.mode:mode(t),variant:g.variant,vname:g.variant?G.VARIANTS[g.variant]:"",street:g.street,bb:hand?g.bb:bbNow(t),sb:hand?g.sb:r2(bbNow(t)/2),
    pot:hand?G.pot(g):0,board:g.board,btn:g.btn,chooser:g.chooser,turn:g.phase==="choosing"?g.chooser:g.phase==="playing"&&g.street!=="draw"&&g.turn>=0?g.p[g.turn].id:null,
    cur:g.cur,carry:g.carry,hands:g.hands,rake:mode(t)===0?5:0,opened:g.opened,log:g.log,cpus:g.opts.cpus,choice:g.opts.game===0,
    p:hand?g.p.map(p=>({id:p.id,name:p.name,stack:p.stack,bet:p.bet,folded:p.folded&&!p.out,out:p.out,allin:p.allin,cards:p.cards.length,drawn:g.drawn[p.id]===undefined?null:g.drawn[p.id]})):[],
    result:over?{showdown:g.result.showdown,nobody:g.result.nobody,rake:g.result.rake,carry:g.result.carry||0,won:g.result.won,pots:g.result.pots,shown:g.result.shown}:null,
    seats:seated(t,people).map(p=>({id:p.id,name:p.name,chips:mode(t)===0?B.get(t.bank,p.id):1e9,stack:sof(p.id)})),min:bbNow(t),buyin:buyin(bbNow(t))};
}
function privateView(t,id){
  const g=t.game, i=g.p.findIndex(p=>p.id===id); if(i<0||(g.phase!=="playing"&&g.phase!=="over")) return {n:g.n,in:false};
  const p=g.p[i], cards=p.cards, all=g.variant==="holdem"?cards.concat(g.board):cards;
  return {n:g.n,in:!p.out,folded:p.folded,cards,desc:all.length>=5?G.describe(G.best(all)):"",legal:G.legal(g,i),needDraw:g.phase==="playing"&&g.street==="draw"&&!p.folded&&g.drawn[id]===undefined,canOpen:g.variant==="jacks"&&G.canOpen(p)};
}
/* ---------------- screens ---------------- */
const m$=(v,x)=>G.money(v.mode,x);
const faces=(cs,cls)=>'<div class="cards pk-'+(cls||"cards")+'">'+cs.map(c=>Cards.html(c)).join("")+'</div>';
const tag=v=>({holdem:"Hold'em",draw:"Five-card draw",jacks:"Jacks or better to open"}[v.variant]||"");
const rules=v=>v.mode===0?"Vegas: the house takes "+v.rake+"% of the pot (up to "+m$(v,v.bb)+") when a flop is dealt or the draw is played. Table minimum "+m$(v,v.bb)+".":"Home game: no house, no rake. Everyone buys in for "+m$(v,v.buyin)+". Blinds "+m$(v,v.sb)+" / "+m$(v,v.bb)+".";
function roster(v){ return '<div class="pk-roster">'+v.p.map(p=>'<div class="pk-p'+(v.turn===p.id?" turn":"")+(p.folded||p.out?" fold":"")+'"><span class="nm">'+(v.btn===p.id?'<i class="dlr">D</i>':"")+esc(p.name)+'</span><b>'+m$(v,p.stack)+'</b><small>'+
  (p.out?"out of chips":p.folded?"folded":p.allin?"all in":p.bet?"bet "+m$(v,p.bet):p.drawn!==null&&v.street==="draw"?(p.drawn?"drew "+p.drawn:"stood pat"):"")+'</small></div>').join("")+'</div>'; }
const feltline=v=>'<p class="pk-pot">'+esc(tag(v))+' · Pot <b>'+m$(v,v.pot)+'</b>'+(v.variant==="holdem"?"":v.carry&&v.street==="bet1"?"":"")+'</p>';
const board=v=>v.variant==="holdem"?'<div class="cards pk-board">'+Array.from({length:5},(_,i)=>v.board[i]?Cards.html(v.board[i]):'<span class="card slot"></span>').join("")+'</div>':"";
function results(v,id){
  const r=v.result; if(r.nobody) return '<p class="pk-res">Nobody opened. '+m$(v,r.carry)+' carries over; everyone antes again for the next hand.</p>';
  const rows=v.p.filter(p=>!p.out&&(r.shown[p.id]||r.won[p.id])).map(p=>{ const s=r.shown[p.id], w=r.won[p.id];
    return '<div class="pk-row'+(w?" win":"")+'"><b>'+esc(p.name)+'</b>'+(s?faces(s.cards,"mini"):"")+'<span>'+(s?s.desc:"takes the pot")+(w?' <b>+'+m$(v,w)+'</b>':"")+'</span></div>'; }).join("");
  return rows+(r.rake?'<p class="dim">House rake '+m$(v,r.rake)+'.</p>':""); }
function lobby(v,id,seat){
  const names=v.seats.map(s=>esc(s.name)).join(", ");
  return '<h1 id="status" class="tight">Poker</h1><p>'+rules(v)+'</p><p class="dim">At the table: '+names+(v.cpus?" + "+v.cpus+" computer"+(v.cpus>1?"s":""):"")+'. '+(v.choice?"The dealer picks the game each hand (the deal moves around the table).":"")+'</p>'+
    '<button id="next" class="wide" '+cmd({a:"next",n:v.n})+'>'+(v.hands?"Deal next hand":"Deal the first hand")+'</button>'; }
function phoneHtml(v,id,ui,mine){
  const seat=v.seats.find(s=>s.id===id); if(!seat) return '<h1 id="status">Table full: waiting for a seat</h1>';
  if(ui.n!==v.n){ ui.n=v.n; ui.sel=[]; ui.to=null; }
  if(v.phase==="waiting") return lobby(v,id,seat);
  if(v.phase==="choosing"){ const mine_=v.chooser===id, who=(v.seats.find(s=>s.id===v.chooser)||{}).name||"The dealer";
    return '<h1 id="status" class="tight">'+(mine_?"You deal: pick the game":esc(who)+" is picking the game")+'</h1>'+(mine_?
      '<div class="pk-pick">'+Object.keys(G.VARIANTS).map(k=>'<button id="pick-'+k+'" class="wide" '+cmd({a:"choose",v:k,n:v.n})+'>'+G.VARIANTS[k]+'<small>'+({holdem:"two cards each, five shared; blinds",draw:"five cards, one draw of up to three; antes",jacks:"draw, but you need a pair of jacks or better to open"}[k])+'</small></button>').join("")+'</div>':'<p class="dim">'+rules(v)+'</p>'); }
  const me=v.p.find(p=>p.id===id), over=v.phase==="over", legal=mine&&mine.n===v.n?mine.legal:null, hasCards=mine&&mine.n===v.n&&mine.in&&mine.cards.length;
  let head;
  if(over){ const r=v.result, w=r.won[id]; head=r.nobody?"No one opened":w?"You win "+m$(v,w):(Object.keys(r.won).map(k=>(v.p.find(p=>p.id===k)||{}).name).map(esc).join(", ")||"")+" wins"; }
  else if(!me||me.out) head=me&&me.out?"Sitting out: not enough chips":"You join the next hand";
  else if(me.folded) head="You folded";
  else if(v.street==="draw") head=mine&&mine.needDraw?"Tap cards to throw away, then draw":"Waiting for the others to draw";
  else head=v.turn===id?"Your turn":"Waiting for "+esc((v.p.find(p=>p.id===v.turn)||{}).name||"…");
  let h='<h1 id="status" role="status" class="tight">'+head+'</h1>'+feltline(v)+board(v)+roster(v);
  if(hasCards){ const draw=mine.needDraw;
    h+='<div class="pk-mine"><div class="cards pk-hand">'+mine.cards.map((c,i)=>draw?'<button class="cardbtn'+(ui.sel.includes(i)?" out":"")+'" data-card="'+i+'" aria-label="card '+(i+1)+'">'+Cards.html(c)+'</button>':Cards.html(c)).join("")+'</div><small class="dim">'+esc(mine.desc)+(mine.canOpen&&v.street==="bet1"&&!v.opened?" (you can open)":"")+'</small></div>'; }
  if(over){ h+=results(v,id)+'<button id="next" class="wide" '+cmd({a:"next",n:v.n})+'>Deal next hand</button>';
    if(v.mode!==0&&seat.stack<v.bb*10) h+='<button id="topup" class="wide plain" '+cmd({a:"topup",n:v.n})+'>Buy in again ('+m$(v,v.buyin)+')</button>'; return h; }
  if(mine&&mine.needDraw){ const k=ui.sel.length; h+='<button id="draw" class="wide" '+cmd({a:"draw",idx:ui.sel,n:v.n})+'>'+(k?"Draw "+k+" card"+(k>1?"s":""):"Stand pat")+'</button>'; return h; }
  if(legal){ const L=legal, step=v.bb; let raise="";
    if(L.raise){ ui.min=L.raise.min; ui.max=L.raise.max; ui.step=step; const to=Math.max(L.raise.min,Math.min(L.raise.max,ui.to===null||ui.to===undefined?L.raise.min:ui.to)), pot=v.pot+L.toCall;
      const pre=(f)=>Math.max(L.raise.min,Math.min(L.raise.max,r2(Math.round(v.cur+pot*f))));
      raise='<div class="pk-pre">'+[["Min",L.raise.min],["½ pot",pre(.5)],["Pot",pre(1)],["All in",L.raise.max]].map(([n,x])=>'<button class="plain'+(x===to?" on":"")+'" data-to="'+x+'">'+n+'</button>').join("")+'</div>'+
        '<div class="pk-raise"><button class="plain" data-step="-1" aria-label="less">−</button><button id="raise" '+cmd({a:"act",w:"raise",to,n:v.n})+'>'+(L.open||v.cur===0?"Bet ":"Raise to ")+m$(v,to)+(to===L.raise.max?" (all in)":"")+'</button><button class="plain" data-step="1" aria-label="more">+</button></div>'; }
    h+='<div class="two"><button id="fold" class="plain" '+(L.fold?cmd({a:"act",w:"fold",n:v.n}):"disabled")+'>Fold</button>'+(L.check?'<button id="check" '+cmd({a:"act",w:"check",n:v.n})+'>Check</button>':'<button id="call" '+cmd({a:"act",w:"call",n:v.n})+'>Call '+m$(v,L.toCall)+(L.toCall>=seat.stack&&v.mode===0?"":"")+'</button>')+'</div>'+raise+
      (L.open&&!L.raise?'<p class="dim">You need a pair of jacks or better to open: check.</p>':""); }
  return h;
}
function tableHtml(v){
  if(v.phase==="waiting") return '<p>'+rules(v)+'</p><p class="dim">Join on your phones, then choose Deal the first hand.</p>';
  if(v.phase==="choosing"){ const who=(v.seats.find(s=>s.id===v.chooser)||{}).name||"The dealer"; return '<h2>'+esc(who)+' is picking the game</h2><p class="dim">'+rules(v)+'</p>'; }
  const r=v.result;
  return '<div class="seat"><b>'+esc(tag(v))+'</b> · Pot <b>'+m$(v,v.pot)+'</b>'+(v.carry?" (includes "+m$(v,v.carry)+" carried)":"")+' · '+(v.variant==="holdem"?"blinds "+m$(v,v.sb)+" / "+m$(v,v.bb):"ante "+m$(v,v.sb)+(v.variant==="jacks"?", jacks or better to open":""))+
    (v.mode===0?' · house rake '+v.rake+'%':'')+(v.variant==="holdem"?faces(v.board,"board"):"")+'</div><div id="seats">'+
    v.p.map(p=>{ const s=r&&r.shown[p.id], w=r&&r.won[p.id];
      return '<div class="seat'+(v.turn===p.id?" turn":"")+(w?" lit":"")+'"><b>'+(v.btn===p.id?'<i class="dlr">D</i> ':"")+esc(p.name)+'</b> <span class="dim">'+m$(v,p.stack)+' · '+(p.out?"out of chips":p.folded?"folded":p.allin?"all in":p.bet?"bet "+m$(v,p.bet):"")+'</span>'+
        (s?faces(s.cards,"mini")+'<small>'+s.desc+'</small>':p.out||p.folded?"":faces(Array(p.cards).fill(null),"mini"))+(w?' <b>wins '+m$(v,w)+'</b>':"")+'</div>'; }).join("")+'</div>'+
    (r&&r.rake?'<p class="dim">House rake '+m$(v,r.rake)+'</p>':"")+'<ul class="shiplog" id="log">'+v.log.slice(-4).map(l=>"<li>"+esc(l)+"</li>").join("")+'</ul>';
}
function status(t,v){
  if(v.phase==="waiting") return mode(t)===0?"Vegas poker: the house takes a rake.":"Home game: no rake, no house.";
  if(v.phase==="choosing") return ((t.game.order.find(s=>s.id===v.chooser)||{}).name||"The dealer")+" picks the game.";
  if(v.phase==="over") return v.result.nobody?"Nobody opened. The pot carries over.":"Hand over.";
  const p=v.turn&&v.p.find(q=>q.id===v.turn); return v.street==="draw"?"Everyone draws.":p?p.name+" to act.":""; }
function tap(d,ui){
  if(d.card!==undefined){ const i=+d.card, k=ui.sel.indexOf(i); if(k>=0) ui.sel.splice(k,1); else if(ui.sel.length<3) ui.sel.push(i); }
  if(d.to!==undefined) ui.to=+d.to;
  if(d.step!==undefined){ const cur=ui.to===null||ui.to===undefined?ui.min:ui.to; ui.to=Math.max(ui.min,Math.min(ui.max,r2(cur+(+d.step)*ui.step))); }
}
G.table={autoLabel:null,next:"hand",newGame:old=>old&&old.v===1&&old.order?old:G.newGame(),command,main,skip,bot,botsAlways:true,botDelay:()=>1100,view,privateView,tableHtml,status,phoneHtml,tap,leave:()=>true,
  options:[
    {key:"mode",label:"Money",choices:[["0","Vegas: shared chips, house rake"],["1","Home game: chips"],["2","Home game: cash"]]},
    {key:"game",label:"Game",choices:[["0","Dealer's choice"],["1","Texas Hold'em"],["2","Five-card draw"],["3","Jacks or better to open"]]},
    {key:"bb",label:"Home blinds",choices:[["2","1 / 2"],["10","5 / 10"],["50","25 / 50"]]},
    {key:"cpus",label:"Computer players",choices:[["0","none (people only)"],["1","1"],["2","2"],["3","3"],["4","4"]]}]};
})(typeof window!=="undefined"?window:globalThis);
