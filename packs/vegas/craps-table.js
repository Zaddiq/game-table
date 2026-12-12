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
const dice=v=>'<div class="dice" aria-label="'+(v.dice?"dice "+v.dice.join(" and "):"no roll yet")+'">'+(v.dice?v.dice.map(d=>{ const a=root.Cards.spin("craps",v.n); return '<span class="'+a.c.trim()+'"'+a.s+">"+PIPS[d]+"</span>"; }).join(""):"")+'</div><b>'+(v.call||"Come-out roll")+'</b>';
const puck=v=>v.point?'<span class="puck on">ON '+v.point+'</span>':'<span class="puck">OFF</span>';
const netText=x=>x>0?"+"+$m(x):x<0?"\u2212"+$m(-x):"";
function tableHtml(v){
  return '<div class="seat">'+puck(v)+dice(v)+'<p class="dim">Last rolls: '+(v.log.join(" · ")||"none")+'</p></div><div id="seats">'+
    v.seats.map(s=>'<div class="seat'+(v.shooter===s.id?" turn":"")+'"><b>'+B.esc(s.name)+'</b>'+(v.shooter===s.id?" (shooter)":"")+'<div class="dim">'+$m(s.chips)+' <b>'+netText(s.net)+'</b></div>'+
      v.bets.filter(b=>b.p===s.id).map(b=>'<div>'+label(b)+' '+$m(b.amt)+(b.odds?" + odds "+$m(b.odds):"")+'</div>').join("")+'</div>').join("")+'</div>';
}
const status=(t,v)=>{ const s=v.seats.find(x=>x.id===v.shooter); return s?s.name+" is shooting.":""; };
/* a chip stack drawn on the felt, colored like the biggest chip in it */
const stack=(x,tag)=>'<span class="stk s'+(x>=100?100:x>=25?25:x>=5?5:1)+'">'+(tag?"<i>"+tag+"</i>":"")+Math.round(x*100)/100+'</span>';
/* one end of a craps table, drawn for a phone held upright */
function feltHtml(v,id,hand,me){
  const mine=v.bets.filter(b=>b.p===id), game={point:v.point,bets:v.bets};
  const sum=(list,k)=>list.reduce((t,b)=>t+b[k],0);
  const chips=(list,tag)=>list.length?stack(sum(list,"amt"),tag)+(sum(list,"odds")?stack(sum(list,"odds"),"odds"):""):"";
  function spot(type,num,cls,text,extra){
    const line=type==="pass"||type==="dont", bet=line&&v.point&&mine.find(b=>b.type===type);
    let ok=false, c=null, note="";
    if(bet){   /* point is on: tapping your line bet adds odds to it */
      const room=Math.min(bet.max-bet.odds,Math.floor(me.chips)); ok=hand>0&&room>0; c={a:"odds",id:bet.id,amt:hand,n:v.n};
      note=ok?"tap: add "+$m(Math.min(hand,room))+" odds":room>0?"odds up to "+$m(bet.max):"full odds";
    } else {
      const open=type==="place"||type==="field"||(line?!v.point:!!v.point), s=G.sizing(game,v.min,me.chips,id,type,num,hand);
      ok=open&&hand>0&&!!(s.bet||hand>=v.min)&&s.amt>0; c={a:"place",type,num,amt:hand,n:v.n};
      if(ok&&s.amt!==hand) note="bets "+$m(s.amt);
    }
    const here=mine.filter(b=>b.type===type&&(type!=="place"||b.num===num)&&((type!=="come"&&type!=="dontcome")||b.num===null));
    return '<button id="z-'+type+(num||"")+'" class="spot '+cls+(ok?" open":"")+'" '+B.cmd(c)+(ok?"":" disabled")+'><span class="name">'+text+'</span>'+(note?"<small>"+note+"</small>":"")+'<span class="pile">'+chips(here)+(extra||"")+'</span></button>';
  }
  const box=n=>'<div class="box">'+(v.point===n?'<span class="puck on">ON</span>':"")+
    '<div class="moved">'+chips(mine.filter(b=>b.type==="dontcome"&&b.num===n),"DC")+chips(mine.filter(b=>b.type==="come"&&b.num===n),"C")+'</div>'+
    spot("place",n,"num",n===6?"SIX":n===9?"NINE":String(n))+'</div>';
  return '<div class="felt">'+(v.point?"":'<span class="puck">OFF</span>')+'<div class="boxes">'+G.NUMS.map(box).join("")+'</div>'+
    spot("dontcome",null,"bar","Don\u2019t come bar")+spot("come",null,"come","COME")+spot("field",null,"field","FIELD<em>2 \u00b7 3 \u00b7 4 \u00b7 9 \u00b7 10 \u00b7 11 \u00b7 12</em>")+
    spot("dont",null,"bar","Don\u2019t pass bar")+spot("pass",null,"pass","PASS LINE")+'</div>';
}
/* chips add up into the bet in hand (ui.bet); tapping a spot puts that much on it */
function phoneHtml(v,id,ui){
  const me=v.seats.find(x=>x.id===id); if(!me) return '<h1 id="status">Table full: waiting for a seat</h1>';
  const mine=v.bets.filter(b=>b.p===id), shoot=v.shooter===id, hand=ui.bet=Math.min(ui.bet||0,B.MAX,Math.floor(me.chips));
  const game={point:v.point,bets:v.bets};
  const zone=(type,num,text)=>{
    const open=type==="place"||type==="field"||((type==="pass"||type==="dont")?!v.point:!!v.point);
    const down=mine.filter(b=>b.type===type&&(type!=="place"||b.num===num)).reduce((t,b)=>t+b.amt+b.odds,0);
    const s=G.sizing(game,v.min,me.chips,id,type,num,hand), ok=open&&hand>0&&(s.bet||hand>=v.min)&&s.amt>0;
    const note=ok&&s.amt!==hand?"bets "+$m(s.amt):down?$m(down)+" on":"";
    return '<button id="z-'+type+(num||"")+'" class="zone'+(down?" has":"")+'" '+B.cmd({a:"place",type,num,amt:hand,n:v.n})+(ok?"":" disabled")+'>'+text+(note?'<small>'+note+'</small>':"")+'</button>'; };
  const total=mine.reduce((t,b)=>t+b.amt+b.odds,0);
  if(ui.view===undefined){ try{ ui.view=localStorage.getItem("gt-view"); }catch(e){ ui.view=null; } }
  const felt=ui.view!=="buttons";
  const rollBtn=cls=>shoot?'<button id="roll" class="'+cls+'" '+B.cmd({a:"roll",n:v.n})+'>Roll the dice</button>':"";
  const head='<h1 id="status" role="status"'+(felt?' class="tight"':"")+'>'+(shoot?"You're the shooter":"Craps")+(me.net?" · "+netText(me.net):"")+'</h1><div class="seat roll'+(felt?" short":"")+'">'+(felt?"":puck(v))+dice(v)+(felt?rollBtn("go"):"")+'</div>';
  const bar='<div class="betbar'+(felt?" low":"")+'"><div class="row"><span>Chips <b id="bank">'+$m(me.chips)+'</b></span><span>On the table <b id="total">'+$m(total)+'</b></span></div>'+
    '<div class="row">'+[1,5,25,100].map(c=>B.chip(c,'data-chip="'+c+'"'+(hand+c>Math.min(B.MAX,me.chips)?" disabled":""))).join("")+'</div>'+
    '<div class="row"><span class="inhand">Your bet: <b id="hand">'+$m(hand)+'</b>'+(felt&&hand&&hand<v.min?' <small class="dim">new bets need '+$m(v.min)+'</small>':"")+'</span><button class="plain" id="clear" data-clear="1"'+(hand?"":" disabled")+'>Clear</button></div>'+
    (felt?"":'<small class="dim">'+(!hand?"Tap chips to build a bet.":hand<v.min?"A new bet needs "+$m(v.min)+" or more.":"Now tap where to put it.")+'</small>')+
    (felt?"":rollBtn("wide"))+'</div>';
  const buttons='<div class="moves flat">'+zone("pass",null,"Pass line")+zone("dont",null,"Don't pass")+zone("come",null,"Come")+zone("dontcome",null,"Don't come")+'</div>'+
    zone("field",null,"Field: 2, 3, 4, 9, 10, 11, 12")+'<p class="dim">Place a number</p><div class="places">'+G.NUMS.map(n=>zone("place",n,String(n))).join("")+'</div>';
  const list='<div id="mybets">'+mine.map(b=>'<div class="seat bet"><span><b>'+label(b)+'</b> '+$m(b.amt)+(b.odds?" + odds "+$m(b.odds):"")+'</span><span>'+
      (b.max>b.odds?'<button class="odds" '+B.cmd({a:"odds",id:b.id,amt:hand,n:v.n})+(hand?"":" disabled")+'>'+(hand?"Add "+$m(Math.min(hand,b.max-b.odds))+" odds":"Odds (to "+$m(b.max)+")")+'</button> ':"")+
      (b.removable||b.odds?'<button class="plain" '+B.cmd({a:"down",id:b.id,n:v.n})+'>'+(b.removable?"Take down":"Take odds down")+'</button>':"")+'</span></div>').join("")+'</div>';
  const foot='<p class="dim">Table minimum '+$m(v.min)+'. Place 6 and 8 go in multiples of $6.'+(felt?" Tap a number box to place it. C and DC mark your come bets.":"")+'</p>'+
    '<button class="plain" id="view" data-view="'+(felt?"buttons":"felt")+'">'+(felt?"Switch to plain buttons":"Switch to table layout")+'</button>';
  return head+(felt?feltHtml(v,id,hand,me)+bar+list:bar+buttons+list)+foot;
}
/* taps that only change this phone's screen */
function tap(d,ui){ if(d.chip) ui.bet=(ui.bet||0)+ +d.chip; else if(d.clear) ui.bet=0; else if(d.view){ ui.view=d.view; try{ localStorage.setItem("gt-view",d.view); }catch(e){} } }
/* the bet in hand is used up once the tablet accepts it */
function answered(c,ok,ui){ if(ok&&(c.a==="place"||c.a==="odds")) ui.bet=0; }
G.table={autoLabel:"Roll automatically",next:"roll",tap,answered,newGame:old=>old&&old.v===1&&old.bets?old:G.newGame(),command,main,skip:null,view,tableHtml,status,phoneHtml,options:[],
  leave:t=>{ for(const b of t.game.bets) B.add(t.bank,b.p,b.amt+b.odds); t.game.bets=[]; t.game.point=null; return true; }};
})(typeof window!=="undefined"?window:globalThis);
