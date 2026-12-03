"use strict";
/* Blackjack module. The table only uses: id, name, maxPlayers, newGame, deal, actions, act, view, privateView.
   State is plain data so the tablet can save it and resume. This step: deal, hit, stand, automatic dealer. No betting yet. */
(function(root){
const OPTS={decks:6, hitSoft17:false};
function total(cards){ let t=0,aces=0; for(const c of cards){ if(c.r==="A"){ aces++; t+=1; } else t+=["J","Q","K"].includes(c.r)?10:+c.r; }
  const soft=aces>0&&t+10<=21; return {t:soft?t+10:t, soft}; }
const natural=h=>h.length===2&&total(h).t===21;
const newGame=opts=>({opts:Object.assign({},OPTS,opts), shoe:[], phase:"waiting", players:[], dealer:[], turn:-1, n:0, tally:{}});
function draw(g){ if(!g.shoe.length) g.shoe=root.Cards.shoe(g.opts.decks); return g.shoe.pop(); }
/* seats: [{id,name}] in table order */
function deal(g,seats){
  if(g.phase==="playing"||!seats.length) return false;
  if(g.shoe.length<g.opts.decks*13) g.shoe=root.Cards.shoe(g.opts.decks);   /* reshuffle under a quarter left */
  g.players=seats.slice(0,7).map(s=>({id:s.id,name:s.name,hand:[],done:false,result:null}));
  g.dealer=[];
  for(let k=0;k<2;k++){ for(const p of g.players) p.hand.push(draw(g)); g.dealer.push(draw(g)); }
  g.phase="playing"; g.turn=-1; g.n++;
  for(const p of g.players) if(natural(p.hand)) p.done=true;
  if(natural(g.dealer)) finish(g); else advance(g);
  return true;
}
function advance(g){ do{ g.turn++; }while(g.turn<g.players.length&&g.players[g.turn].done); if(g.turn>=g.players.length) finish(g); }
function finish(g){
  const live=g.players.some(p=>total(p.hand).t<=21&&!natural(p.hand));
  if(live) for(;;){ const d=total(g.dealer); if(d.t<17||(d.t===17&&d.soft&&g.opts.hitSoft17)) g.dealer.push(draw(g)); else break; }
  const d=total(g.dealer).t, dn=natural(g.dealer);
  for(const p of g.players){ const t=total(p.hand).t, pn=natural(p.hand);
    let r; if(t>21) r="lose"; else if(pn||dn) r=pn&&dn?"push":pn?"blackjack":"lose"; else if(d>21||t>d) r="win"; else r=t<d?"lose":"push";
    p.result=r; p.done=true;
    const s=g.tally[p.id]||(g.tally[p.id]={w:0,l:0,p:0}); s[r==="push"?"p":r==="lose"?"l":"w"]++; }
  g.phase="over"; g.turn=-1;
}
const actions=(g,id)=>g.phase==="playing"&&g.players[g.turn]&&g.players[g.turn].id===id?["hit","stand"]:[];
function act(g,id,a){
  if(!actions(g,id).includes(a)) return false;
  const p=g.players[g.turn]; g.n++;
  if(a==="hit"){ p.hand.push(draw(g)); if(total(p.hand).t>=21){ p.done=true; advance(g); } }
  else { p.done=true; advance(g); }
  return true;
}
/* what everyone may see: the shoe never leaves the tablet, and the dealer's second card stays hidden until the end */
function view(g){
  const hide=g.phase==="playing";
  return {game:"blackjack", phase:g.phase, n:g.n,
    turn:g.phase==="playing"?g.players[g.turn].id:null,
    dealer:{cards:hide?[g.dealer[0],null]:g.dealer, total:g.dealer.length?total(hide?[g.dealer[0]]:g.dealer).t:null},
    players:g.players.map(p=>({id:p.id,name:p.name,cards:p.hand,total:total(p.hand).t,soft:total(p.hand).soft,result:p.result,tally:g.tally[p.id]||{w:0,l:0,p:0}}))};
}
const privateView=(g,id)=>({n:g.n, actions:actions(g,id)});
const words={win:"Wins",lose:"Loses",push:"Push",blackjack:"Blackjack!"};
const api={id:"blackjack",name:"Blackjack",maxPlayers:7,newGame,deal,actions,act,view,privateView,total,words};
(root.Games=root.Games||{}).blackjack=api;
})(typeof window!=="undefined"?window:globalThis);
