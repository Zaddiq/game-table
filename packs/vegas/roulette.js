"use strict";
/* Roulette rules: European (one zero) or American (zero and double zero) wheel, inside bets on single numbers and the usual outside bets.
   Numbers are 0 to 36; 37 stands for 00. No surrender, no en prison: zero takes the outside bets. */
(function(root){
const RED=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
const WHEELS=[
  [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26],
  [0,28,9,26,30,11,7,20,32,17,5,22,34,15,3,24,36,13,1,37,27,10,25,29,12,8,19,31,18,6,21,33,16,4,23,35,14,2]];
const color=n=>n===0||n===37?"green":RED.includes(n)?"red":"black";
const face=n=>n===37?"00":String(n);
/* spots: "n:17" is one number; the rest are outside bets */
const OUTSIDE={red:1,black:1,odd:1,even:1,low:1,high:1,d1:2,d2:2,d3:2,c1:2,c2:2,c3:2};
const NAMES={red:"Red",black:"Black",odd:"Odd",even:"Even",low:"1 to 18",high:"19 to 36",d1:"1st 12",d2:"2nd 12",d3:"3rd 12",c1:"Column 1",c2:"Column 2",c3:"Column 3"};
const valid=key=>OUTSIDE[key]!==undefined||/^n:(?:[0-9]|[12][0-9]|3[0-7])$/.test(key);
const label=key=>key.startsWith("n:")?face(+key.slice(2)):NAMES[key];
/* the profit of one bet on a spin that landed on n (negative: the stake is lost) */
function pay(key,n,amt){
  if(key.startsWith("n:")) return +key.slice(2)===n?amt*35:-amt;
  let win=false; if(n>=1&&n<=36){
    win={red:color(n)==="red",black:color(n)==="black",odd:n%2===1,even:n%2===0,low:n<=18,high:n>=19,d1:n<=12,d2:n>12&&n<=24,d3:n>24,c1:n%3===1,c2:n%3===2,c3:n%3===0}[key]; }
  return win?amt*OUTSIDE[key]:-amt;
}
const newGame=()=>({v:1,n:0,phase:"waiting",opts:{wheel:0},bets:{},wheel:0,last:null,hands:0,hist:[],nets:{},paid:{}});
const total=b=>Object.values(b||{}).reduce((s,x)=>s+x,0);
function spin(g,rnd){ g.wheel=g.opts.wheel?1:0; const w=WHEELS[g.wheel]; g.last=w[rnd(w.length)]; g.hands++; g.hist=[g.last].concat(g.hist).slice(0,14); g.phase="over"; g.n++; return g.last; }
(root.Games=root.Games||{}).roulette={id:"roulette",name:"Roulette",maxPlayers:8,WHEELS,RED,color,face,OUTSIDE,NAMES,valid,label,pay,newGame,total,spin};
})(typeof window!=="undefined"?window:globalThis);
