"use strict";
/* bank.js: play chips, kept by the tablet and shared by every game at a table. */
(function(root){
const START=1000, MAX=500;
const fresh=()=>({chips:{},bet:{},rebuys:{},min:15});
const get=(b,id)=>b.chips[id]===undefined?(b.chips[id]=START):b.chips[id];
const add=(b,id,x)=>{ b.chips[id]=Math.round((get(b,id)+x)*100)/100; };
function rebuy(b,id){ if(get(b,id)>=b.min) return false; add(b,id,START); b.rebuys[id]=(b.rebuys[id]||0)+1; return true; }
const money=x=>{ const v=Math.round(x*100)/100; return "$"+v.toLocaleString("en-US",{minimumFractionDigits:v%1?2:0}); };
/* buttons in casino chip colors; extra is the HTML attribute that says what a tap does */
const chip=(v,extra,on)=>'<button class="chip c'+v+(on?" on":"")+'" '+extra+'>'+v+'</button>';
const cmd=o=>"data-cmd='"+JSON.stringify(o)+"'";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
root.Bank={START,MAX,fresh,get,add,rebuy,money,chip,cmd,esc};
})(typeof window!=="undefined"?window:globalThis);
