"use strict";
/* Domino games: the score lives in the game itself, so the pack hooks do very little. */
(function(root){
root.Packs.api.dominoes={init(){}, options:[], extend:(t,v)=>v, command:()=>undefined, footer:()=>"", phoneExtra:()=>"", closeWarning:"The marks are cleared."};
})(window);
