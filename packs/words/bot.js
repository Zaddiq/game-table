"use strict";
/* Tile Words computer player: finds every legal play from a rack (anchor squares, cross-checks, a letter tree), then picks one by level. */
(function(root){
const W=root.WordEngine||(typeof require!=="undefined"?require("./engine.js"):null); if(!W) return;
const N=W.N, A="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
W.buildTrie=words=>{ const t={}; for(const w of words){ let n=t; for(let i=0;i<w.length;i++){ const c=w[i].toUpperCase(); n=n[c]||(n[c]={}); } n.$=1; } return t; };
const walk=(trie,s)=>{ let n=trie; for(const ch of s){ n=n[ch]; if(!n) return null; } return n; };
const transpose=b=>b[0].map((_,c)=>b.map(row=>row[c]));
/* every legal play, as {place:[{r,c,ch,blank}], score, words} */
W.moves=(board,rack,trie,limit)=>{ const out=new Map(), empty=board.every(r=>r.every(x=>!x)), counts={}; for(const ch of rack) counts[ch]=(counts[ch]||0)+1;
  const gen=(bd,flip)=>{
    const occ=(r,c)=>r>=0&&c>=0&&r<N&&c<N&&bd[r][c];
    const cross=Array.from({length:N},()=>Array(N).fill(null));        /* null: any letter; else a Set of letters that fit the vertical word */
    for(let r=0;r<N;r++) for(let c=0;c<N;c++){ if(bd[r][c]) continue; let up="",dn=""; for(let k=r-1;occ(k,c);k--) up=bd[k][c].ch+up; for(let k=r+1;occ(k,c);k++) dn+=bd[k][c].ch;
      if(!up&&!dn) continue; const ok=new Set(); for(const L of A){ const n=walk(trie,up+L+dn); if(n&&n.$) ok.add(L); } cross[r][c]=ok; }
    const anchor=(r,c)=>!bd[r][c]&&(occ(r-1,c)||occ(r+1,c)||occ(r,c-1)||occ(r,c+1)||(empty&&r===W.C&&c===W.C));
    const record=(placed)=>{ if(!placed.length) return; const place=placed.map(p=>flip?{r:p.c,c:p.r,ch:p.ch,blank:p.blank}:p); const key=place.map(p=>p.r+","+p.c+p.ch).sort().join("|"); if(!out.has(key)) out.set(key,place); };
    const tryLetters=(node,r,c,cb)=>{ for(const ch of Object.keys(counts)){ if(!counts[ch]) continue; const letters=ch==="?"?A:ch; for(const L of letters){ const nx=node[L]; if(!nx) continue; if(cross[r][c]&&!cross[r][c].has(L)) continue; cb(L,nx,ch); } } };
    const extend=(node,r,c,placed)=>{ if(c>=N){ if(node.$) record(placed); return; }
      if(!bd[r][c]){ if(node.$&&placed.length) record(placed);
        tryLetters(node,r,c,(L,nx,rk)=>{ counts[rk]--; placed.push({r,c,ch:L,blank:rk==="?"}); extend(nx,r,c+1,placed); placed.pop(); counts[rk]++; }); }
      else { const nx=node[bd[r][c].ch]; if(nx) extend(nx,r,c+1,placed); } };
    for(let r=0;r<N;r++) for(let c=0;c<N;c++){ if(!anchor(r,c)) continue;
      if(c>0&&bd[r][c-1]){ let s="",k=c-1; while(k>=0&&bd[r][k]){ s=bd[r][k].ch+s; k--; } const n=walk(trie,s); if(n) extend(n,r,c,[]); continue; }
      let lim=0; for(let k=c-1;k>=0&&!bd[r][k]&&!anchor(r,k)&&lim<rackLen-1;k--) lim++;
      for(let len=0;len<=lim;len++){ const left=(node,pos,placed)=>{ if(pos===c){ extend(node,r,c,placed); return; } tryLetters(node,r,pos,(L,nx,rk)=>{ counts[rk]--; placed.push({r,c:pos,ch:L,blank:rk==="?"}); left(nx,pos+1,placed); placed.pop(); counts[rk]++; }); };
        left(trie,c-len,[]); } } };
  const rackLen=rack.length; gen(board,false); gen(transpose(board),true);
  const res=[]; for(const place of out.values()){ const m=W.checkMove(board,place,null); if(m.ok) res.push({place,score:m.score,words:m.words.map(x=>x.w),bingo:m.bingo}); if(limit&&res.length>=limit) break; }
  return res; };
/* choose a play by level: 1 easy keeps to short words and does not look for the best, 2 normal, 3 strong */
W.choose=(moves,level,rnd,ctx)=>{ ctx=ctx||{}; const pick=a=>a[rnd(a.length)];
  const blanks=m=>m.place.filter(p=>p.blank).length;
  if(level===1){ const small=moves.filter(m=>m.place.length<=3&&m.words.every(w=>w.length<=4)); return small.length?pick(small):null; }
  if(!moves.length) return null; const sorted=moves.slice().sort((a,b)=>b.score-a.score);
  if(level===2){ const mid=sorted.filter(m=>m.place.length<=5&&!blanks(m)); const pool=(mid.length?mid:sorted).slice(0,6); return pick(pool); }
  const val=m=>m.score-blanks(m)*25+(m.bingo?0:0); let best=sorted[0],bv=val(best); for(const m of sorted){ const v=val(m); if(v>bv){ best=m; bv=v; } } return best; };
if(typeof module!=="undefined"&&module.exports) module.exports=W;
})(typeof window!=="undefined"?window:globalThis);
