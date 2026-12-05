"use strict";
/* Blackjack module. The tablet uses: id, name, maxPlayers, newGame, deal, actions, act, view, privateView.
   State is plain data so the tablet can save it and resume. Hit, stand, double, split, automatic dealer. A seat may carry a bet (default 1). */
(function(root){
const OPTS={decks:6, hitSoft17:false, pays:1.5};
function total(cards){ let t=0,aces=0; for(const c of cards){ if(c.r==="A"){ aces++; t+=1; } else t+=["J","Q","K"].includes(c.r)?10:+c.r; }
  const soft=aces>0&&t+10<=21; return {t:soft?t+10:t, soft}; }
const natural=h=>h.length===2&&total(h).t===21;
const newGame=opts=>({v:2, opts:Object.assign({},OPTS,opts), shoe:[], phase:"waiting", players:[], dealer:[], turn:-1, n:0, tally:{}});
function draw(g){ if(!g.shoe.length) g.shoe=root.Cards.shoe(g.opts.decks); return g.shoe.pop(); }
const hand=(cards,bet,split)=>({cards,bet,split:!!split,doubled:false,done:false,result:null,pay:0});
/* seats: [{id,name,bet}] in table order */
function deal(g,seats){
  if(g.phase==="playing"||!seats.length) return false;
  if(g.shoe.length<g.opts.decks*13) g.shoe=root.Cards.shoe(g.opts.decks);   /* reshuffle under a quarter left */
  g.players=seats.slice(0,api.maxPlayers).map(s=>({id:s.id,name:s.name,hands:[hand([],s.bet||1)],at:0}));
  g.dealer=[];
  for(let k=0;k<2;k++){ for(const p of g.players) p.hands[0].cards.push(draw(g)); g.dealer.push(draw(g)); }
  g.phase="playing"; g.turn=0; g.n++;
  for(const p of g.players) if(natural(p.hands[0].cards)) p.hands[0].done=true;
  if(natural(g.dealer)) finish(g); else advance(g);
  return true;
}
/* move to the first unfinished hand, or let the dealer play */
function advance(g){
  for(;g.turn<g.players.length;g.turn++){ const p=g.players[g.turn], i=p.hands.findIndex(h=>!h.done); if(i>=0){ p.at=i; return; } }
  finish(g);
}
function finish(g){
  const nat=h=>!h.split&&natural(h.cards);
  const live=g.players.some(p=>p.hands.some(h=>total(h.cards).t<=21&&!nat(h)));
  if(live&&!natural(g.dealer)) for(;;){ const d=total(g.dealer); if(d.t<17||(d.t===17&&d.soft&&g.opts.hitSoft17)) g.dealer.push(draw(g)); else break; }
  const d=total(g.dealer).t, dn=natural(g.dealer);
  for(const p of g.players) for(const h of p.hands){ const t=total(h.cards).t, pn=nat(h);
    let r; if(t>21) r="lose"; else if(pn||dn) r=pn&&dn?"push":pn?"blackjack":"lose"; else if(d>21||t>d) r="win"; else r=t<d?"lose":"push";
    h.result=r; h.done=true; h.pay=r==="win"?h.bet:r==="blackjack"?h.bet*g.opts.pays:r==="lose"?-h.bet:0;
    const s=g.tally[p.id]||(g.tally[p.id]={w:0,l:0,p:0}); s[r==="push"?"p":r==="lose"?"l":"w"]++; }
  g.phase="over"; g.turn=-1;
}
function actions(g,id){
  const p=g.phase==="playing"&&g.players[g.turn]; if(!p||p.id!==id) return [];
  const c=p.hands[p.at].cards, out=["hit","stand"];
  if(c.length===2){ out.push("double"); if(c[0].r===c[1].r&&p.hands.length<4) out.push("split"); }
  return out;
}
function act(g,id,a){
  if(!actions(g,id).includes(a)) return false;
  const p=g.players[g.turn], h=p.hands[p.at]; g.n++;
  if(a==="hit"){ h.cards.push(draw(g)); if(total(h.cards).t>=21) h.done=true; }
  else if(a==="stand") h.done=true;
  else if(a==="double"){ h.bet*=2; h.doubled=true; h.cards.push(draw(g)); h.done=true; }
  else {   /* split: two hands, a second card to each; split aces get that one card only */
    const aces=h.cards[0].r==="A";
    const two=h.cards.map(c=>hand([c,draw(g)],h.bet,true));
    for(const x of two) x.done=aces||total(x.cards).t===21;
    p.hands.splice(p.at,1,...two);
  }
  advance(g);
  return true;
}
/* basic strategy for a multi-deck shoe, double after split allowed, no surrender: the best of the allowed moves */
function advice(cards,up,allowed,hitSoft17){
  const u=up.r==="A"?11:total([up]).t, {t,soft}=total(cards), can=a=>allowed.includes(a), in_=(a,b)=>u>=a&&u<=b;
  const dbl=other=>can("double")?"double":other;
  if(can("split")){ const r=cards[0].r, v=r==="A"?11:total([cards[0]]).t;
    if(v===11||v===8||(v===9&&u!==7&&u<10)||((v===7||v===3||v===2)&&in_(2,7))||(v===6&&in_(2,6))||(v===4&&in_(5,6))) return "split"; }
  if(soft){
    if(t>=20) return "stand";
    if(t===19) return u===6&&hitSoft17?dbl("stand"):"stand";
    if(t===18){ if(in_(3,6)||(u===2&&hitSoft17)) return dbl("stand"); return u<=8?"stand":"hit"; }
    if(t===17) return in_(3,6)?dbl("hit"):"hit";
    if(t>=15) return in_(4,6)?dbl("hit"):"hit";
    if(t>=13) return in_(5,6)?dbl("hit"):"hit";
    return "hit";
  }
  if(t>=17) return "stand";
  if(t>=13) return u<=6?"stand":"hit";
  if(t===12) return in_(4,6)?"stand":"hit";
  if(t===11) return u<11||hitSoft17?dbl("hit"):"hit";
  if(t===10) return u<=9?dbl("hit"):"hit";
  if(t===9) return in_(3,6)?dbl("hit"):"hit";
  return "hit";
}
/* what everyone may see: the shoe never leaves the tablet, and the dealer's second card stays hidden until the end */
function view(g){
  const hide=g.phase==="playing";
  return {game:"blackjack", phase:g.phase, n:g.n,
    turn:hide?g.players[g.turn].id:null,
    dealer:{cards:hide?[g.dealer[0],null]:g.dealer, total:g.dealer.length?total(hide?[g.dealer[0]]:g.dealer).t:null},
    players:g.players.map((p,i)=>({id:p.id,name:p.name,at:hide&&i===g.turn?p.at:-1,tally:g.tally[p.id]||{w:0,l:0,p:0},
      hands:p.hands.map(h=>({cards:h.cards,total:total(h.cards).t,soft:total(h.cards).soft,doubled:h.doubled,result:h.result}))}))};
}
const privateView=(g,id)=>({n:g.n, actions:actions(g,id)});
const words={win:"Wins",lose:"Loses",push:"Push",blackjack:"Blackjack!"};
const mine={win:"You win",lose:"You lose",push:"Push",blackjack:"Blackjack!"};
/* a player's hands as HTML (used by tablet, phone and practice) */
function handsHtml(p,words_){ return p.hands.map((h,i)=>'<div class="hand'+(p.at===i?" now":"")+'"><div>'+(p.hands.length>1?"Hand "+(i+1)+": ":"")+'<b>'+(h.soft&&h.total<21?"soft ":"")+h.total+'</b>'+(h.doubled?" · doubled":"")+(h.result?' · <b>'+words_[h.result]+'</b>':"")+'</div><div class="cards">'+h.cards.map(root.Cards.html).join("")+'</div></div>').join(""); }
const api={id:"blackjack",name:"Blackjack",maxPlayers:4,newGame,deal,actions,act,advice,view,privateView,total,words,mine,handsHtml};
(root.Games=root.Games||{}).blackjack=api;
})(typeof window!=="undefined"?window:globalThis);
