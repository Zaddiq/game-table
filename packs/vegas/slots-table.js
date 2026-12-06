"use strict";
/* Slots at the table: everyone has a machine on their phone and shares the chips; the tablet shows the latest spins. */
(function(root){
const G=root.Games.slots, B=root.Bank, $m=B.money;
function command(t,id,c,people){
  if(c.a!=="spin"||!G.BETS.includes(c.bet)||!people.slice(0,G.maxPlayers).some(p=>p.id===id)||c.bet>B.get(t.bank,id)) return false;
  const net=G.spin(t.game,id,c.bet,root.Cards.randInt); B.add(t.bank,id,net); B.houseTook(t.bank,"slots",net); return true;
}
const main={label:()=>"Spin from the phones",quiet:true,can:()=>false,run:()=>false,auto:()=>false};
function view(t,people){
  return {game:"slots",n:t.game.n,phase:"open",last:t.game.last,seats:people.slice(0,G.maxPlayers).map(p=>({id:p.id,name:p.name,chips:B.get(t.bank,p.id),spin:t.game.mine[p.id]||null}))};
}
const reels=r=>'<div class="slot">'+(r||["seven","seven","seven"]).map(k=>'<span class="reel '+k+'" role="img" aria-label="'+G.SYM[k].name+'">'+G.SYM[k].face+'</span>').join("")+'</div>';
const result=s=>!s?"Pick a bet to spin":s.win>s.bet?"Winner! "+$m(s.win)+" back":s.win===s.bet&&s.win?"Your "+$m(s.bet)+" back":"No win";
const signed=x=>(x<0?"−":x>0?"+":"")+$m(Math.abs(x));
function paytable(){
  const o=G.odds(), row=(a,b)=>'<tr><td>'+a+'</td><td>'+b+'×</td></tr>', f=k=>G.SYM[k].face;
  return '<details class="pays"><summary>Pays and odds</summary><table>'+Object.keys(G.PAYS).map(k=>row((f(k)+" ").repeat(3),G.PAYS[k])).join("")+
    row("two "+f("cherry"),G.CHERRIES[2])+row("one "+f("cherry"),G.CHERRIES[1])+'</table><p>Pays include your bet. Over the long run this machine returns '+(o.back*100).toFixed(1)+' cents per dollar and pays something on '+Math.round(o.hit*100)+'% of spins. Every spin is independent: it is never "due".</p></details>';
}
function phoneHtml(v,id){
  const s=v.seats.find(x=>x.id===id); if(!s) return '<h1 id="status">All machines are taken</h1>';
  const p=s.spin;
  return '<h1 id="status" role="status" class="tight">Slot machine</h1><div class="cabinet'+(p&&p.win>p.bet?" won":"")+'">'+reels(p&&p.reels)+'<p id="result">'+result(p)+'</p></div>'+
    '<p class="purse">Chips <b id="bank">'+$m(s.chips)+'</b>'+(p?' <span class="dim">'+p.count+' spins, '+signed(p.net)+'</span>':"")+'</p>'+
    '<div class="spins">'+G.BETS.map(b=>'<button id="spin'+b+'" '+(b<=s.chips?B.cmd({a:"spin",bet:b}):"disabled")+'>Spin '+$m(b)+'</button>').join("")+'</div>'+paytable();
}
function tableHtml(v){
  if(!v.seats.length) return '<p>Join on your phones to take a machine.</p>';
  return v.seats.map(s=>'<div class="seat'+(v.last===s.id?" turn":"")+'"><b>'+B.esc(s.name)+'</b> <span class="dim">'+$m(s.chips)+'</span>'+(s.spin?reels(s.spin.reels)+result(s.spin)+' <span class="dim">(bet '+$m(s.spin.bet)+')</span>':" has not spun yet")+'</div>').join("");
}
/* the reels tumble for a moment before showing where they stopped */
let rolling=null;
function drawn(v,id,ui,mine,el){
  if(!el) return;
  const s=v.seats.find(x=>x.id===id), n=s&&s.spin?s.spin.s:0;
  if(ui.spin!==undefined&&n&&n!==ui.spin){
    clearInterval(rolling); let tick=0; const end=s.spin.reels;
    const step=()=>{ const box=el.querySelector(".cabinet"); if(!box) return clearInterval(rolling);
      const done=++tick>=14;
      box.classList.toggle("rolling",!done);
      box.querySelectorAll(".reel").forEach((r,i)=>{ const k=tick>=8+i*3?end[i]:G.KEYS[(tick+i*2)%G.KEYS.length]; r.className="reel "+k; r.textContent=G.SYM[k].face; });
      if(done) clearInterval(rolling); };
    rolling=setInterval(step,70); step();
  }
  ui.spin=n;
}
G.table={newGame:old=>old&&old.v===1&&old.mine?old:G.newGame(),command,main,skip:null,view,tableHtml,status:()=>"",phoneHtml,drawn,autoLabel:null,next:"spin",options:[],leave:()=>true};
})(typeof window!=="undefined"?window:globalThis);
