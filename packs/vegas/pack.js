"use strict";
/* What the Vegas games share on top of the plain table: play chips, the table minimum, buying back in and the house total.
   The table calls these without knowing what they are. */
(function(root){
const B=root.Bank;
root.Packs.api.vegas={
  /* set up (or keep) what is shared between this pack's games at a table */
  init(t){ t.bank=Object.assign(B.fresh(),t.bank); },
  options:[{key:"min",label:"Table minimum",choices:[["5","$5"],["10","$10"],["15","$15"],["25","$25"]],get:t=>t.bank.min,set:(t,v)=>{ t.bank.min=+v; }}],
  extend:(t,v)=>Object.assign(v,{min:t.bank.min}),
  /* true or false for a command that belongs to the pack, undefined to pass it on to the game */
  command:(t,id,c)=>c.a==="rebuy"?B.rebuy(t.bank,id):undefined,
  footer:t=>B.houseLine(t.bank),
  phoneExtra(v,id){ const me=v.seats.find(s=>s.id===id);
    if(!me||me.chips>=v.min||(v.bets&&v.bets.some(b=>b.p===id))||v.phase==="playing") return "";
    return '<button id="rebuy" '+B.cmd({a:"rebuy"})+'>Buy back in ('+B.money(B.START)+')</button>'; },
  closeWarning:"Chips and scores are cleared."
};
})(window);
