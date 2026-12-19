"use strict";
/* packs.js: the list of game packs, and loading one when it is wanted. To add a pack, make packs/NAME/ and add it here.
   A pack's scripts load in the order listed. They put each game in Games.ID (with its screens in Games.ID.table)
   and the pack's shared hooks in Packs.api.NAME (see packs/vegas/pack.js). */
(function(root){
const list=[
  {id:"vegas",name:"Vegas games",css:["pack.css"],js:["bank.js","pack.js","blackjack.js","blackjack-table.js","craps.js","craps-table.js","slots.js","slots-table.js","baccarat.js","baccarat-table.js","poker.js","poker-table.js","roulette.js","roulette-table.js"],
   games:[{id:"blackjack",name:"Blackjack"},{id:"craps",name:"Craps"},{id:"slots",name:"Slot machine"},{id:"baccarat",name:"Baccarat"},{id:"poker",name:"Poker"},{id:"roulette",name:"Roulette"}]},
  {id:"roadtrip",name:"Road trip games",css:["pack.css"],js:["pack.js","theme.js","seabattle.js","seabattle-table.js","yacht.js","yacht-table.js","cardkids.js","war.js","crazy8.js","checkers.js","farkle.js","canasta.js","mystery.js","bluff.js"],
   games:[{id:"seabattle",name:"Sea Battle"},{id:"yacht",name:"Yacht Sea Dice"},{id:"gofish",name:"Go Fish"},{id:"oldmaid",name:"Old Maid"},{id:"war",name:"War"},{id:"crazy8",name:"Crazy Eights"},{id:"checkers",name:"Checkers"},{id:"farkle",name:"Farkle"},{id:"canasta",name:"Canasta"},{id:"mystery",name:"Manor Mystery"},{id:"bluff",name:"Bluff"}]},
  {id:"dominoes",name:"Domino games",css:["pack.css"],js:["pack.js","forty2.js","forty2-table.js","moon.js","moon-table.js","domino.js","domino-table.js"],
   games:[{id:"forty2",name:"Dominoes 42"},{id:"moon",name:"Moon (3-player 42)"},{id:"domino",name:"Dominoes: draw or block"}]},
  {id:"air",name:"Air games",css:["pack.css"],js:["pack.js","../roadtrip/theme.js","hex.js","pilot.js","art.js","aces.js"],
   games:[{id:"aces",name:"Aces Over Europe"}]},
  {id:"space",name:"Space games",css:["pack.css"],js:["pack.js","sfx.js","grid.js","grid-table.js","patrol.js","patrol-table.js"],
   games:[{id:"grid",name:"Grid Command"},{id:"patrol",name:"Star Patrol"}]},
  {id:"arcade",name:"Arcade games",css:["pack.css"],js:["pack.js","tanks.js","tanks-table.js"],
   games:[{id:"tanks",name:"Tank Duel"}]},
  {id:"strategy",name:"Strategy games",css:["pack.css"],js:["pack.js","../roadtrip/theme.js","army.js","fief.js","gammon.js","go.js","realm.js","chess.js","reversi.js"],
   games:[{id:"army",name:"Hidden Army"},{id:"fief",name:"Fiefdom"},{id:"gammon",name:"Backgammon"},{id:"go",name:"Go"},{id:"realm",name:"Realmwar"},{id:"chess",name:"Chess"},{id:"reversi",name:"Reversi"}]},
  {id:"space",name:"Space games",css:["pack.css"],js:["pack.js","../roadtrip/theme.js","engine.js","starrun.js"],
   games:[{id:"starrun",name:"Starship Run"}]},
  {id:"trail",name:"Trail games",css:["pack.css"],js:["pack.js","engine.js","trail.js"],
   games:[{id:"trail",name:"Pioneer Wagon"}]},
  {id:"words",name:"Word games",css:["pack.css"],js:["pack.js","engine.js","bot.js","tiles.js"],
   games:[{id:"tiles",name:"Tile Words"}]},
  {id:"racing",name:"Racing games",css:["pack.css"],js:["pack.js","../roadtrip/theme.js","drag.js","drag-table.js"],
   games:[{id:"drag",name:"Drag Racing"}]},
  {id:"meeting",name:"Meeting",css:["pack.css"],js:["pack.js","present.js"],
   games:[{id:"present",name:"Present: share your screen and voice"}]}
];
const loading={}, done={};
const of=game=>list.find(p=>p.games.some(g=>g.id===game));
const add=(tag,props)=>new Promise((ok,bad)=>{ const el=Object.assign(document.createElement(tag),props); el.onload=ok; el.onerror=()=>{ el.remove(); bad(new Error("Could not load "+(props.src||props.href)+". Check the connection and try again.")); }; document.head.appendChild(el); });
/* load the pack that holds this game; asking again is free */
function load(game){
  const p=of(game); if(!p) return Promise.reject(new Error("This page does not know the game "+game+". Reload it."));
  return loading[p.id]||(loading[p.id]=(async()=>{ const dir="packs/"+p.id+"/";
    for(const f of p.css) await add("link",{rel:"stylesheet",href:dir+f});
    for(const f of p.js) await add("script",{src:dir+f});
    done[p.id]=true; })().catch(e=>{ delete loading[p.id]; throw e; }));
}
root.Packs={list,of,load,api:{},ready:game=>!!(of(game)&&done[of(game).id])};
root.Games={};
})(window);
