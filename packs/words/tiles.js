"use strict";
/* Tile Words: the game itself. Racks are private, the host checks every word, phones place tiles by tapping. */
(function(root){
const W=root.WordEngine; if(!W) return;
const G={id:"tiles",name:"Tile Words",maxPlayers:4}; (root.Games=root.Games||{}).tiles=G;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cmd=o=>"data-cmd='"+JSON.stringify(o).replace(/'/g,"&#39;")+"'", rnd=n=>root.Cards.randInt(n);
const opt=(g,k)=>+g.opts[k]||0;
/* the word list: fetched once on the host, the first time a move needs checking */
let dict=null, loading=null;
function loadDict(){ if(dict||loading||!root.fetch) return; loading=root.fetch("packs/words/words.txt").then(r=>r.text()).then(t=>{ dict=new Set(t.split("\n").filter(Boolean)); }).catch(()=>{ loading=null; }); }
G.setDict=list=>{ dict=new Set(list); };
const isWord=w=>dict.has(w);
const refill=(g,p)=>{ while(p.rack.length<W.RACK&&g.bag.length) p.rack.push(g.bag.pop()); };
const LN={1:"Easy",2:"Normal",3:"Strong"};
G.start=(g,people)=>{ if(g.phase==="play"||!people.length) return false; loadDict(); const hs=people.slice(0,4); g.board=W.newBoard(); g.bag=W.newBag(rnd);
  let nc=Math.min(opt(g,"cpus"),4-hs.length); if(hs.length===1&&nc<1) nc=1; const lv=opt(g,"level")||2;
  g.ps=hs.map(h=>({id:h.id,name:h.name,rack:[],score:0,msg:""})); for(let i=1;i<=nc;i++) g.ps.push({id:"cpu"+i,name:"Computer "+i+" ("+LN[lv]+")",cpu:lv,rack:[],score:0,msg:""}); g.ps.forEach(p=>refill(g,p)); g.turn=rnd(g.ps.length); g.passes=0; g.log=[]; g.last=[]; g.pend=null; g.phase="play"; g.winner=null; g.n++; return true; };
const cur=g=>g.ps[g.turn];
function finish(g,outId){ let pool=0; for(const p of g.ps){ const v=W.rackValue(p.rack); p.score-=v; pool+=v; } if(outId){ g.ps.find(p=>p.id===outId).score+=pool; }
  const top=Math.max(...g.ps.map(p=>p.score)); g.winner=g.ps.filter(p=>p.score===top).map(p=>p.id); g.phase="done"; }
const nextTurn=g=>{ g.turn=(g.turn+1)%g.ps.length; };
function takeFromRack(rack,place){ const r=rack.slice(); for(const t of place){ const need=t.blank?"?":t.ch, i=r.indexOf(need); if(i<0) return null; r.splice(i,1); } return r; }
G.play=(g,id,place)=>{ const p=cur(g); if(g.phase!=="play"||p.id!==id) return false; p.msg="";
  if(!Array.isArray(place)||!place.length||place.length>W.RACK) { p.msg="Place some tiles first."; return true; }
  place=place.map(t=>({r:+t.r,c:+t.c,ch:String(t.ch).toUpperCase(),blank:!!t.blank}));
  const left=takeFromRack(p.rack,place); if(!left){ p.msg="Those tiles are not on your rack."; return true; }
  const mode=opt(g,"check"); if(mode===1&&!dict){ loadDict(); p.msg="The word list is still loading. Try again in a moment."; return true; }
  const m=W.checkMove(g.board,place,mode===1?isWord:null); if(!m.ok){ p.msg=m.error; return true; }
  if(g.pend){ settle(g); if(g.phase!=="play"){ g.n++; return true; } }
  for(const t of place) g.board[t.r][t.c]={ch:t.ch,blank:t.blank}; p.rack=left; p.score+=m.score; g.passes=0; g.last=place.map(t=>[t.r,t.c]);
  g.log.unshift({name:p.name,words:m.words.map(x=>x.w),score:m.score,bingo:m.bingo}); g.log=g.log.slice(0,8);
  if(mode===2){ g.pend={pid:p.id,place,score:m.score,words:m.words.map(x=>x.w),out:!p.rack.length&&!g.bag.length,drawn:false}; nextTurn(g); g.n++; return true; }
  refill(g,p); if(!p.rack.length&&!g.bag.length){ finish(g,p.id); } else nextTurn(g); g.n++; return true; };
/* challenge mode: the move stands, but its player draws new tiles only once the next player has had the chance to challenge */
function settle(g){ const pd=g.pend; if(!pd) return; g.pend=null; const p=g.ps.find(x=>x.id===pd.pid); refill(g,p); if(!p.rack.length&&!g.bag.length) finish(g,p.id); }
G.challenge=(g,id)=>{ const p=cur(g), pd=g.pend; if(g.phase!=="play"||!pd||p.id!==id||pd.pid===id) return false; p.msg="";
  if(!dict){ loadDict(); p.msg="The word list is still loading. Try again in a moment."; return true; }
  const bad=pd.words.filter(w=>!isWord(w.toLowerCase())), owner=g.ps.find(x=>x.id===pd.pid);
  if(bad.length){ for(const t of pd.place){ g.board[t.r][t.c]=null; owner.rack.push(t.blank?"?":t.ch); } owner.score-=pd.score; g.pend=null; g.last=[];
    g.log.unshift({name:p.name,challenge:"won",against:owner.name,bad,score:pd.score}); }
  else { g.log.unshift({name:p.name,challenge:"lost",words:pd.words}); settle(g); if(g.phase==="play") nextTurn(g); }
  g.log=g.log.slice(0,8); g.n++; return true; };
G.accept=(g,id)=>{ const p=cur(g); if(g.phase!=="play"||!g.pend||p.id!==id) return false; settle(g); g.n++; return true; };
G.pass=(g,id)=>{ const p=cur(g); if(g.phase!=="play"||p.id!==id) return false; p.msg=""; if(g.pend){ settle(g); if(g.phase!=="play"){ g.n++; return true; } } g.passes++; g.last=[]; g.log.unshift({name:p.name,pass:true}); g.log=g.log.slice(0,8);
  if(g.passes>=2*g.ps.length) finish(g,null); else nextTurn(g); g.n++; return true; };
G.swap=(g,id,idx)=>{ const p=cur(g); if(g.phase!=="play"||p.id!==id) return false; p.msg=""; if(g.bag.length<W.RACK){ p.msg="The bag has fewer than 7 tiles, so you cannot swap."; return true; }
  if(g.pend){ settle(g); if(g.phase!=="play"){ g.n++; return true; } if(g.bag.length<W.RACK){ p.msg="The bag has fewer than 7 tiles, so you cannot swap."; return true; } }
  const ix=[...new Set((idx||[]).map(Number))].filter(i=>i>=0&&i<p.rack.length); if(!ix.length){ p.msg="Pick the tiles to swap."; return true; }
  const out=ix.map(i=>p.rack[i]); p.rack=p.rack.filter((_,i)=>!ix.includes(i)); refill(g,p); for(const ch of out) g.bag.push(ch);
  for(let i=g.bag.length-1;i>0;i--){ const j=rnd(i+1); [g.bag[i],g.bag[j]]=[g.bag[j],g.bag[i]]; }
  g.passes++; g.last=[]; g.log.unshift({name:p.name,swap:ix.length}); g.log=g.log.slice(0,8); if(g.passes>=2*g.ps.length) finish(g,null); else nextTurn(g); g.n++; return true; };

/* the computer: finds every legal play, then chooses by level. It only plays words from the list, and (normal and strong) challenges bad words. */
let trie=null; const getTrie=()=>{ if(!trie&&dict) trie=W.buildTrie([...dict]); return trie; };
G.botTurn=g=>{ if(g.phase!=="play"||!cur(g).cpu) return false; const p=cur(g), lv=p.cpu;
  if(!dict){ loadDict(); return true; } const tr=getTrie();
  if(g.pend&&lv>=2&&opt(g,"check")===2&&g.pend.pid!==p.id&&g.pend.words.some(w=>!isWord(w.toLowerCase()))) return G.challenge(g,p.id);
  const mv=W.moves(g.board,p.rack,tr), m=W.choose(mv,lv,rnd);
  if(m&&(lv<3||m.score>=6||g.bag.length<W.RACK)){ return G.play(g,p.id,m.place); }
  if(g.bag.length>=W.RACK){ const keep="ERSTA?"; let idx=p.rack.map((c,i)=>i); if(lv>=3){ const k=[]; idx=idx.filter(i=>{ if(keep.includes(p.rack[i])&&k.length<4){ k.push(i); return false; } return true; }); } else idx=idx.filter(()=>rnd(2)===0);
    if(!idx.length) idx=[0]; return G.swap(g,p.id,idx); }
  return G.pass(g,p.id); };
const T={};
T.command=(t,id,c,people)=>{ const g=t.game;
  if(c.a==="start") return c.n===g.n&&people.some(p=>p.id===id)&&G.start(g,people);
  if(c.a==="again"){ if(g.phase!=="done") return false; g.phase="waiting"; g.n++; return true; }
  if(c.n!==g.n) return false;
  if(c.a==="challenge") return G.challenge(g,id); if(c.a==="accept") return G.accept(g,id); if(c.a==="play") return G.play(g,id,c.pl); if(c.a==="pass") return G.pass(g,id); if(c.a==="swap") return G.swap(g,id,c.idx); return false; };
T.main={label:t=>t.game.phase==="done"?"New game":"Start the game",quiet:true,onPhone:()=>true,can:(t,people)=>t.game.phase!=="play"&&people.length>0,run:(t,people)=>{ if(t.game.phase==="done") t.game.phase="waiting"; return G.start(t.game,people); },auto:()=>false};
T.skip=null;
T.view=(t,people)=>{ const g=t.game; return {game:"tiles",n:g.n,phase:g.phase,board:g.board||null,names:(g.ps||[]).map(p=>p.name),ids:(g.ps||[]).map(p=>p.id),scores:(g.ps||[]).map(p=>p.score),
  turnId:g.phase==="play"?cur(g).id:null,bag:(g.bag||[]).length,racks:(g.ps||[]).map(p=>p.rack.length),last:g.last||[],log:g.log||[],winner:g.winner||[],check:opt(g,"check"),pend:g.pend?{name:(g.ps.find(x=>x.id===g.pend.pid)||{}).name,words:g.pend.words,score:g.pend.score,out:g.pend.out}:null,seatsHere:people.slice(0,4).map(p=>({id:p.id,name:p.name}))}; };
T.privateView=(t,id)=>{ const g=t.game, p=g.ps&&g.ps.find(x=>x.id===id); return p?{in:true,rack:p.rack,msg:p.msg}:{in:false}; };
const logLine=e=>e.challenge==="won"?esc(e.name)+" challenged "+esc(e.against)+": "+e.bad.map(esc).join(", ")+" is not a word, so the tiles come back and "+e.score+" points come off.":e.challenge==="lost"?esc(e.name)+" challenged "+e.words.map(esc).join(", ")+" and lost: those words are good, so "+esc(e.name)+" misses a turn.":e.pass?esc(e.name)+" passed.":e.swap?esc(e.name)+" swapped "+e.swap+" tile"+(e.swap>1?"s":"")+".":esc(e.name)+": "+e.words.map(esc).join(", ")+" for "+e.score+(e.bingo?" (all seven tiles, +"+W.BINGO+")":"");
const tile=(cell,extra)=>'<span class="wt'+(cell.blank?" blank":"")+(extra||"")+'"><b>'+esc(cell.ch)+'</b>'+(cell.blank?"":'<i>'+W.value(cell.ch)+'</i>')+'</span>';
const PL={W3:"3W",W2:"2W",L3:"3L",L2:"2L"};
function boardHtml(v,pending,ui){ const lastSet=new Set((v.last||[]).map(x=>x.join(",")));
  let h='<div class="wboard'+(ui&&ui.zoom?" zoom":"")+'" id="wordboard">';
  for(let r=0;r<W.N;r++) for(let c=0;c<W.N;c++){ const cell=v.board[r][c], pm=W.PREM[r][c], pend=pending&&pending.find(x=>x.r===r&&x.c===c);
    const cls="wc"+(pm?" p"+pm:"")+(r===W.C&&c===W.C?" ctr":"")+(lastSet.has(r+","+c)?" lastm":"");
    const inner=cell?tile(cell):pend?tile({ch:pend.ch,blank:pend.blank},pend.blank?"":" pend"):(r===W.C&&c===W.C?"◆":(PL[pm]||""));
    const tag=ui?"button":"div"; h+='<'+tag+' class="'+cls+(pend?" pendc":"")+'"'+(ui?' data-cell="'+r+','+c+'" aria-label="row '+(r+1)+' column '+(c+1)+'"'+(cell?" disabled":""):"")+'>'+inner+'</'+tag+'>'; }
  return h+'</div>'; }
const scoresHtml=v=>'<div class="wscores">'+v.names.map((n,i)=>'<span class="'+(v.ids[i]===v.turnId?"turn":"")+'"><b>'+esc(n)+'</b> '+v.scores[i]+'</span>').join("")+'<span class="dim">Bag '+v.bag+'</span></div>';
const head=h=>'<h1 id="status" role="status" class="tight">'+h+'</h1>';
T.tableHtml=v=>v.phase==="waiting"?'<p>Build words on the board with lettered tiles. Every word is checked.</p><p class="dim">'+v.seatsHere.map(s=>esc(s.name)).join(", ")+'</p>'
  :'<div class="big">'+scoresHtml(v)+boardHtml(v,null,null)+'<ul class="wlog">'+v.log.slice(0,5).map(e=>'<li>'+logLine(e)+'</li>').join("")+'</ul>'+(v.phase==="done"?'<h2 id="winner">'+v.winner.map(id=>esc(v.names[v.ids.indexOf(id)])).join(" and ")+' won</h2>':"")+'</div>';
T.status=(t,v)=>v.phase==="waiting"?"":v.phase==="done"?"Game over":"Turn: "+esc(v.names[v.ids.indexOf(v.turnId)]);
/* the phone: tap a rack tile, then a square. The pending tiles live only on this phone until Play is pressed. */
const pendList=(own,ui)=>(ui.placed||[]).map(x=>({r:x.r,c:x.c,ch:x.ch,blank:x.blank,ri:x.ri}));
T.phoneHtml=(v,id,ui,own)=>{
  const here=v.seatsHere.some(s=>s.id===id);
  if(v.phase==="waiting") return head("Tile Words")+'<p class="dim">Build words on the board with lettered tiles. Highest score wins.</p>'+(here?'<button id="start" class="wide" '+cmd({a:"start",n:v.n})+'>Start the game</button>':'<p>The table is full.</p>');
  if(ui.gn!==v.n&&ui.gn!==undefined&&ui.turnSeen!==v.turnId){ ui.placed=[]; ui.sel=null; ui.xch=false; ui.xset=[]; }
  ui.gn=v.n; ui.placed=ui.placed||[]; ui.xset=ui.xset||[];
  const mine=own&&own.in, myTurn=mine&&v.turnId===id, rack=mine?own.rack:[];
  ui.rackNow=rack; const used=new Set(ui.placed.map(x=>x.ri)); const pend=pendList(own,ui);
  const turnName=esc(v.names[v.ids.indexOf(v.turnId)]||"");
  let h=head(v.phase==="done"?"Game over":myTurn?"Your turn":turnName+"'s turn")+scoresHtml(v);
  if(v.phase==="done") h+='<h2 id="winner">'+v.winner.map(w=>esc(v.names[v.ids.indexOf(w)])).join(" and ")+' won</h2>';
  h+=boardHtml(v,pend,ui)+'<button id="zoom" class="plain" data-zoom="1">'+(ui.zoom?"Fit the whole board":"Zoom in")+'</button>';
  if(mine){ if(ui.xch) h+='<p class="dim">Tap the tiles to swap, then press Swap.</p>';
    h+='<div class="wrack" id="rack">'+rack.map((ch,i)=>{ const on=ui.sel===i, xs=ui.xset.includes(i); return '<button class="wr'+(on?" sel":"")+(xs?" xs":"")+'" id="r'+i+'" data-rack="'+i+'"'+(used.has(i)?" disabled":"")+'>'+(used.has(i)?"":tile({ch:ch==="?"?" ":ch,blank:ch==="?"}))+'</button>'; }).join("")+'</div>';
    if(ui.blankAt!=null) h+='<p>Which letter should the blank be?</p><div class="wletters">'+"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(c=>'<button class="plain" data-letter="'+c+'">'+c+'</button>').join("")+'</div>';
    if(own.msg) h+='<p class="dwarn" id="wmsg">'+esc(own.msg)+'</p>';
    if(myTurn&&v.phase==="play"&&v.pend){ h+='<p id="pend" class="dwarn">'+esc(v.pend.name)+' played '+v.pend.words.map(esc).join(", ")+' for '+v.pend.score+'. Challenge it, or just play on.</p><div class="row"><button id="challenge" '+cmd({a:"challenge",n:v.n})+' data-confirm="Challenge? If every word is good you miss your turn.">Challenge</button>'+(v.pend.out?'<button id="accept" class="plain" '+cmd({a:"accept",n:v.n})+'>Accept and end the game</button>':"")+'</div>'; }
    if(myTurn&&v.phase==="play"&&!(v.pend&&v.pend.out)){ const pl=ui.placed.map(x=>({r:x.r,c:x.c,ch:x.ch,blank:x.blank}));
      const m=pl.length?W.checkMove(v.board,pl,null):null; if(m) h+='<p class="dim" id="pre">'+(m.ok?"Worth "+m.score+" if all the words are good.":esc(m.error))+'</p>';
      h+='<div class="row">'+(ui.xch?'<button id="doswap" '+(ui.xset.length?cmd({a:"swap",n:v.n,idx:ui.xset}):"disabled")+'>Swap '+ui.xset.length+'</button><button class="plain" data-xch="0">Cancel</button>'
        :'<button id="play" '+(m&&m.ok?cmd({a:"play",n:v.n,pl}):"disabled")+'>Play</button><button class="plain" id="recall" data-recall="1">Recall</button>')+'</div>';
      if(!ui.xch) h+='<div class="row"><button class="plain" id="pass" '+cmd({a:"pass",n:v.n})+' data-confirm="Pass your turn?">Pass</button><button class="plain" id="swapbtn" data-xch="1"'+(v.bag<W.RACK?" disabled":"")+'>Swap tiles</button></div>'; }
    else if(v.phase==="play") h+='<div class="row"></div>'; }
  if(v.phase==="done"&&here) h+='<button id="again" class="wide" '+cmd({a:"again",n:v.n})+'>New game</button>';
  h+='<ul class="wlog">'+v.log.slice(0,4).map(e=>'<li>'+logLine(e)+'</li>').join("")+'</ul>'; return h; };
T.tap=(d,ui)=>{ ui.placed=ui.placed||[]; ui.xset=ui.xset||[];
  if(d.zoom) ui.zoom=!ui.zoom;
  if(d.rack!==undefined){ const i=+d.rack; if(ui.xch){ ui.xset=ui.xset.includes(i)?ui.xset.filter(x=>x!==i):ui.xset.concat(i); } else ui.sel=ui.sel===i?null:i; }
  if(d.xch!==undefined){ ui.xch=d.xch==="1"; ui.xset=[]; ui.sel=null; }
  if(d.recall){ ui.placed=[]; ui.sel=null; ui.blankAt=null; }
  if(d.letter&&ui.blankAt){ const b=ui.blankAt; ui.placed.push({r:b.r,c:b.c,ch:d.letter,blank:true,ri:b.ri}); ui.blankAt=null; ui.sel=null; }
  if(d.cell){ const [r,c]=d.cell.split(",").map(Number); const k=ui.placed.findIndex(x=>x.r===r&&x.c===c);
    if(k>=0){ ui.placed.splice(k,1); }
    else if(ui.sel!=null&&ui.rackNow){ const ch=ui.rackNow[ui.sel]; if(ch==="?"){ ui.blankAt={r,c,ri:ui.sel}; } else { ui.placed.push({r,c,ch,blank:false,ri:ui.sel}); ui.sel=null; } } } };
T.drawn=null;
T.next="game"; T.leave=()=>true; T.botsAlways=true; T.botDelay=()=>1000; T.bot=t=>G.botTurn(t.game);
T.newGame=old=>old&&old.v===1&&old.ps!==undefined?old:{v:1,n:0,phase:"waiting",opts:{check:"2",cpus:"0",level:"2"},ps:[],bag:[],board:null,log:[],last:[]};
T.options=[{key:"cpus",label:"Computer players",choices:[["0","None (one person plays a computer)"],["1","1 computer"],["2","2 computers"],["3","3 computers"]]},{key:"level",label:"Computer level",choices:[["1","Easy: short words only"],["2","Normal"],["3","Strong: best scoring play"]]},{key:"check",label:"Word checking",choices:[["2","Challenge: words are checked only if challenged"],["1","Every word is checked automatically"],["0","Free play: no checking"]]}];
G.table=T;
})(typeof window!=="undefined"?window:globalThis);
