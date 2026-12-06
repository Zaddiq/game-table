"use strict";
/* bank.js: play chips, kept by the tablet and shared by every game at a table. */
(function(root){
const START=1000, MAX=500;
const fresh=()=>({chips:{},bet:{},rebuys:{},min:15,house:{}});
const get=(b,id)=>b.chips[id]===undefined?(b.chips[id]=START):b.chips[id];
const add=(b,id,x)=>{ b.chips[id]=Math.round((get(b,id)+x)*100)/100; };
/* what the house has won (negative: lost) at each game: the opposite of what the players netted */
function houseTook(b,game,playersNet){ const h=b.house||(b.house={}); h[game]=Math.round(((h[game]||0)-playersNet)*100)/100; }
function houseLine(b){ const h=b.house||{}, total=(h.blackjack||0)+(h.craps||0)+(h.slots||0)+(h.baccarat||0)+(h.poker||0)+(h.roulette||0), say=x=>(x<0?"\u2212":x>0?"+":"")+money(Math.abs(x));
  return "House: "+say(total)+" (blackjack "+say(h.blackjack||0)+", craps "+say(h.craps||0)+(h.slots===undefined?"":", slots "+say(h.slots))+(h.baccarat===undefined?"":", baccarat "+say(h.baccarat))+(h.poker===undefined?"":", poker rake "+say(h.poker))+(h.roulette===undefined?"":", roulette "+say(h.roulette))+")"; }
function rebuy(b,id){ if(get(b,id)>=b.min) return false; add(b,id,START); b.rebuys[id]=(b.rebuys[id]||0)+1; return true; }
const money=x=>{ const v=Math.round(x*100)/100; return "$"+v.toLocaleString("en-US",{minimumFractionDigits:v%1?2:0}); };
/* buttons in casino chip colors; extra is the HTML attribute that says what a tap does */
const chip=(v,extra,on)=>'<button class="chip c'+v+(on?" on":"")+'" '+extra+'>'+v+'</button>';
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
root.Bank={START,MAX,fresh,get,add,rebuy,houseTook,houseLine,money,chip,cmd,esc};
})(typeof window!=="undefined"?window:globalThis);
