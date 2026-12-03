"use strict";
/* Craps at the table: who shoots, and what the tablet and phones show. */
(function(root){
const G=root.Games.craps, B=root.Bank, $m=B.money;
const seats=people=>people.slice(0,G.maxPlayers);
function shooter(t,people){ const s=seats(people); if(!s.length) return null; if(!s.some(p=>p.id===t.game.shooter)) t.game.shooter=s[0].id; return t.game.shooter; }
const die=()=>1+root.Cards.randInt(6);
function throwDice(t,people){
  const id=shooter(t,people); if(!id) return false;
  const res=G.roll(t.game,t.bank,die(),die());
  B.houseTook(t.bank,"craps",Object.values(t.game.net).reduce((a,x)=>a+x,0));
  if(res.sevenOut){ const s=seats(people); t.game.shooter=s[(s.findIndex(p=>p.id===id)+1)%s.length].id; }
  return true;
}
function command(t,id,c,people){
  if(!seats(people).some(p=>p.id===id)) return false;
  const g=t.game;
  if(c.a==="roll") return c.n===g.n&&shooter(t,people)===id&&throwDice(t,people);
  /* a bet tapped before the dice landed does not slide onto the next roll */
  if(c.n!==g.n) return false;
  if(c.a==="place") return G.place(g,t.bank,id,c.type,c.num,+c.amt);
  if(c.a==="odds") return G.odds(g,t.bank,id,c.id,+c.amt);
  if(c.a==="down") return G.remove(g,t.bank,id,c.id);
  return false;
}
const main={label:()=>"Roll the dice", can:(t,people)=>people.length>0, run:throwDice, auto:(t,people)=>t.game.n>0&&people.length>0&&t.game.bets.length>0};
function view(t,people){
  const g=t.game, who=shooter(t,people);
  return {game:"craps",n:g.n,point:g.point,dice:g.dice,call:g.call||"",log:g.log,shooter:who,
    seats:seats(people).map(p=>({id:p.id,name:p.name,chips:B.get(t.bank,p.id),net:g.net&&g.net[p.id]||0})),
    bets:g.bets.map(b=>Object.assign({on:G.numOf(g,b),max:G.maxOdds(g,b),removable:G.canRemove(g,b)},b))};
}
const PIPS=["","\u2680","\u2681","\u2682","\u2683","\u2684","\u2685"];
const names={pass:"Pass line",dont:"Don't pass",come:"Come",dontcome:"Don't come",field:"Field",place:"Place"};
const label=b=>names[b.type]+(b.type==="place"?" "+b.num:(b.type==="come"||b.type==="dontcome")&&b.num?" on "+b.num:"");
const dice=v=>'<div class="dice" aria-label="'+(v.dice?"dice "+v.dice.join(" and "):"no roll yet")+'">'+(v.dice?v.dice.map(d=>"<span>"+PIPS[d]+"</span>").join(""):"")+'</div><b>'+(v.call||"Come-out roll")+'</b>';
const puck=v=>v.point?'<span class="puck on">ON '+v.point+'</span>':'<span class="puck">OFF</span>';
const netText=x=>x>0?"+"+$m(x):x<0?"\u2212"+$m(-x):"";
function tableHtml(v){
  return '<div class="seat">'+puck(v)+dice(v)+'<p class="dim">Last rolls: '+(v.log.join(" · ")||"none")+'</p></div><div id="seats">'+
    v.seats.map(s=>'<div class="seat'+(v.shooter===s.id?" turn":"")+'"><b>'+B.esc(s.name)+'</b>'+(v.shooter===s.id?" (shooter)":"")+'<div class="dim">'+$m(s.chips)+' <b>'+netText(s.net)+'</b></div>'+
      v.bets.filter(b=>b.p===s.id).map(b=>'<div>'+label(b)+' '+$m(b.amt)+(b.odds?" + odds "+$m(b.odds):"")+'</div>').join("")+'</div>').join("")+'</div>';
}
const status=(t,v)=>{ const s=v.seats.find(x=>x.id===v.shooter); return s?s.name+" is shooting.":""; };
function phoneHtml(v,id,ui){
  const me=v.seats.find(x=>x.id===id); if(!me) return '<h1 id="status">Table full: waiting for a seat</h1>';
  const sel=ui.chip||5, mine=v.bets.filter(b=>b.p===id), shoot=v.shooter===id;
  const zone=(type,num,text)=>{ const open=type==="place"||type==="field"||((type==="pass"||type==="dont")?!v.point:!!v.point);
    return '<button id="z-'+type+(num||"")+'" class="zone" '+B.cmd({a:"place",type,num,amt:sel,n:v.n})+(open&&me.chips>0?"":" disabled")+'>'+text+'</button>'; };
  return '<h1 id="status" role="status">'+(shoot?"You're the shooter":"Craps")+(me.net?" · "+netText(me.net):"")+'</h1><div class="seat">'+puck(v)+dice(v)+'</div>'+
    '<div class="row"><b id="bank">'+$m(me.chips)+'</b>'+[1,5,25,100].map(c=>B.chip(c,'data-chip="'+c+'"',c===sel)).join("")+'</div>'+
    (shoot?'<button id="roll" class="wide" '+B.cmd({a:"roll",n:v.n})+'>Roll the dice</button>':"")+
    '<div class="moves flat">'+zone("pass",null,"Pass line")+zone("dont",null,"Don't pass")+zone("come",null,"Come")+zone("dontcome",null,"Don't come")+'</div>'+
    zone("field",null,"Field: 2, 3, 4, 9, 10, 11, 12")+'<p class="dim">Place a number</p><div class="places">'+G.NUMS.map(n=>zone("place",n,String(n))).join("")+'</div>'+
    '<div id="mybets">'+mine.map(b=>'<div class="seat bet"><span><b>'+label(b)+'</b> '+$m(b.amt)+(b.odds?" + odds "+$m(b.odds):"")+'</span><span>'+
      (b.max>b.odds?'<button class="odds" '+B.cmd({a:"odds",id:b.id,amt:sel,n:v.n})+'>Odds (to '+$m(b.max)+')</button> ':"")+
      (b.removable||b.odds?'<button class="plain" '+B.cmd({a:"down",id:b.id,n:v.n})+'>'+(b.removable?"Take down":"Take odds down")+'</button>':"")+'</span></div>').join("")+'</div>'+
    '<p class="dim">Table minimum '+$m(v.min)+'. Tap a chip, then a bet. Place 6 and 8 go in multiples of $6.</p>';
}
G.table={newGame:old=>old&&old.v===1&&old.bets?old:G.newGame(),command,main,skip:null,view,tableHtml,status,phoneHtml,options:[],
  leave:t=>{ for(const b of t.game.bets) B.add(t.bank,b.p,b.amt+b.odds); t.game.bets=[]; t.game.point=null; return true; }};
})(typeof window!=="undefined"?window:globalThis);
