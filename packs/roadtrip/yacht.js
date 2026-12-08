"use strict";
/* Five dice, three rolls, thirteen boxes. The game's name is set in packs.js only. */
(function(root){
const BOXES=[["n1","Ones"],["n2","Twos"],["n3","Threes"],["n4","Fours"],["n5","Fives"],["n6","Sixes"],
  ["k3","3 of a kind"],["k4","4 of a kind"],["fh","Full house"],["ss","Small straight"],["ls","Large straight"],["y","Yacht"],["ch","Chance"]];
const sum=d=>d.reduce((a,b)=>a+b,0);
const counts=d=>{ const c=[0,0,0,0,0,0,0]; for(const x of d) c[x]++; return c; };
const run=(c,len)=>{ let n=0; for(let i=1;i<=6;i++){ n=c[i]?n+1:0; if(n>=len) return true; } return false; };
/* what each box this player may still use would score with these dice */
function choices(card,dice){
  const c=counts(dice), most=Math.max(...c), five=most===5;
  const joker=five&&card.y!==undefined;   /* another five of a kind after the Yacht box is used */
  const worth=k=>k[0]==="n"?c[+k[1]]*+k[1]:k==="k3"?(most>=3?sum(dice):0):k==="k4"?(most>=4?sum(dice):0):
    k==="fh"?(joker||(c.includes(3)&&c.includes(2))?25:0):k==="ss"?(joker||run(c,4)?30:0):k==="ls"?(joker||run(c,5)?40:0):k==="y"?(five?50:0):sum(dice);
  let open=BOXES.map(b=>b[0]).filter(k=>card[k]===undefined);
  if(joker){ const own="n"+dice[0], low=open.filter(k=>k[0]!=="n"); if(open.includes(own)) open=[own]; else if(low.length) open=low; }
  return Object.fromEntries(open.map(k=>[k,worth(k)]));
}
function totals(p){
  const upper=sum(BOXES.slice(0,6).map(b=>p.card[b[0]]||0)), bonus=upper>=63?35:0;
  const lower=sum(BOXES.slice(6).map(b=>p.card[b[0]]||0));
  return {upper,bonus,extra:p.extra,total:upper+bonus+lower+p.extra};
}
const newGame=()=>({v:1,n:0,opts:{names:1},theme:null,themeBy:null,phase:"waiting",players:[],turn:0,dice:[],held:[],rolls:0,last:null,winners:[],wins:{},best:null});
const fresh=g=>{ g.dice=[]; g.held=[]; g.rolls=0; };
function start(g,seats){
  if(g.phase==="playing"||!seats.length) return false;
  g.players=seats.slice(0,api.maxPlayers).map(s=>({id:s.id,name:s.name,card:{},extra:0}));
  Object.assign(g,{phase:"playing",turn:0,last:null,winners:[],n:g.n+1}); fresh(g); return true;
}
const current=g=>g.phase==="playing"?g.players[g.turn]:null;
function roll(g,id,hold,rnd){
  const p=current(g); if(!p||p.id!==id||g.rolls>=3) return false;
  g.held=[0,1,2,3,4].map(i=>g.rolls>0&&!!(hold&&hold[i]));
  g.dice=[0,1,2,3,4].map(i=>g.held[i]?g.dice[i]:1+rnd(6)); g.rolls++; g.n++; return true;
}
const done=p=>BOXES.every(b=>p.card[b[0]]!==undefined);
function finish(g){
  g.phase="over"; fresh(g);
  const top=Math.max(...g.players.map(p=>totals(p).total));
  g.winners=g.players.filter(p=>totals(p).total===top).map(p=>p.id);
  if(g.players.length>1) for(const id of g.winners) g.wins[id]=(g.wins[id]||0)+1;
  if(!g.best||top>g.best.total) g.best={total:top,name:g.players.find(p=>p.id===g.winners[0]).name};
}
function next(g){
  if(g.players.every(done)) return finish(g);
  do{ g.turn=(g.turn+1)%g.players.length; }while(done(g.players[g.turn]));
  fresh(g);
}
function score(g,id,box){
  const p=current(g); if(!p||p.id!==id||!g.rolls) return false;
  const open=choices(p.card,g.dice); if(!(box in open)) return false;
  if(p.card.y===50&&Math.max(...counts(g.dice))===5) p.extra+=100;
  p.card[box]=open[box]; g.last={by:id,name:p.name,box,points:open[box]}; g.n++; next(g); return true;
}
/* take the player on turn out of the game (gone home, phone died) */
function drop(g){
  if(!current(g)) return false;
  g.players.splice(g.turn,1); g.n++; fresh(g);
  if(!g.players.length){ g.phase="waiting"; g.turn=0; return true; }
  if(g.players.every(done)){ finish(g); return true; }
  g.turn%=g.players.length; while(done(g.players[g.turn])) g.turn=(g.turn+1)%g.players.length;
  return true;
}
const name=root.Packs?root.Packs.list.flatMap(p=>p.games).find(x=>x.id==="yacht").name:"yacht";
const api={id:"yacht",name,maxPlayers:6,BOXES,choices,totals,newGame,start,roll,score,drop,current};
(root.Games=root.Games||{}).yacht=api;
})(typeof window!=="undefined"?window:globalThis);
