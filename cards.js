"use strict";
/* cards.js: decks, shuffling and drawing card faces. Knows no game rules. */
(function(root){
const RANKS=["A","2","3","4","5","6","7","8","9","10","J","Q","K"], SUITS=["♠","♥","♦","♣"];
function randInt(n){ const a=new Uint32Array(1), lim=Math.floor(4294967296/n)*n; do{ root.crypto.getRandomValues(a); }while(a[0]>=lim); return a[0]%n; }
function shuffle(list,rnd=randInt){ for(let i=list.length-1;i>0;i--){ const j=rnd(i+1); [list[i],list[j]]=[list[j],list[i]]; } return list; }
function shoe(decks){ const out=[]; for(let d=0;d<decks;d++) for(const s of SUITS) for(const r of RANKS) out.push({r,s}); return shuffle(out); }
/* one card as HTML; null is a face-down card */
function html(c){ if(!c) return '<span class="card back" aria-label="face-down card"></span>';
  return '<span class="card'+(c.s==="♥"||c.s==="♦"?" red":"")+'"><b>'+c.r+'</b><i>'+c.s+'</i></span>'; }
root.Cards={shoe,shuffle,html,randInt};
})(typeof window!=="undefined"?window:globalThis);
