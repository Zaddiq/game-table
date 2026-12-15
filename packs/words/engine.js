"use strict";
/* Word tile game: board, tile bag, move checking and scoring. Pure functions, no screen code. */
(function(root){
const N=15, C=7;
/* premium squares: one eighth of the board, mirrored. 3W triple word, 2W double word, 3L triple letter, 2L double letter */
const OCT={W3:[[0,0],[0,7]],W2:[[1,1],[2,2],[3,3],[4,4]],L3:[[1,5],[5,5]],L2:[[0,3],[2,6],[3,7],[6,6],[6,2],[7,3]]};
const PREM=Array.from({length:N},()=>Array(N).fill(""));
const mirrors=(r,c)=>{ const s=new Set(); for(const [a,b] of [[r,c],[c,r]]) for(const x of [a,N-1-a]) for(const y of [b,N-1-b]) s.add(x+","+y); return [...s].map(k=>k.split(",").map(Number)); };
for(const [kind,list] of Object.entries(OCT)) for(const [r,c] of list) for(const [x,y] of mirrors(r,c)) PREM[x][y]=kind;
/* the layout also has these squares that the eighth above does not reach */
for(const [r,c] of [[1,9],[5,1],[5,9],[9,1],[9,5],[9,9],[13,5],[13,9],[5,13],[1,5]]) PREM[r][c]="L3";
for(const [r,c] of [[7,0],[7,14],[0,7],[14,7]]) PREM[r][c]="W3";
for(const [r,c] of [[0,11],[3,0],[3,14],[11,0],[11,14],[14,3],[14,11],[2,8],[6,8],[6,12],[7,11],[8,2],[8,6],[8,8],[8,12],[11,7],[12,6],[12,8],[14,3],[3,7],[7,3],[7,11]]) PREM[r][c]="L2";
PREM[C][C]="W2";
const DIST={A:9,B:2,C:2,D:4,E:12,F:2,G:3,H:2,I:9,J:1,K:1,L:4,M:2,N:6,O:8,P:2,Q:1,R:6,S:4,T:6,U:4,V:2,W:2,X:1,Y:2,Z:1,"?":2};
const VAL={A:1,B:3,C:3,D:2,E:1,F:4,G:2,H:4,I:1,J:8,K:5,L:1,M:3,N:1,O:1,P:3,Q:10,R:1,S:1,T:1,U:1,V:4,W:4,X:8,Y:4,Z:10,"?":0};
const BINGO=50, RACK=7;
const W={N,C,PREM,DIST,VAL,BINGO,RACK};
W.newBoard=()=>Array.from({length:N},()=>Array(N).fill(null));   /* a cell is null or {ch:"A", blank:true|false} */
W.newBag=rnd=>{ const bag=[]; for(const [ch,n] of Object.entries(DIST)) for(let i=0;i<n;i++) bag.push(ch); for(let i=bag.length-1;i>0;i--){ const j=rnd(i+1); [bag[i],bag[j]]=[bag[j],bag[i]]; } return bag; };
W.value=ch=>VAL[ch]||0;
const inb=(r,c)=>r>=0&&c>=0&&r<N&&c<N;
/* check and score a move. place: [{r,c,ch,blank}] tiles laid this turn. Returns {ok,error,score,words:[{w,score}]} */
W.checkMove=(board,place,isWord)=>{
  if(!place.length) return {ok:false,error:"Place at least one tile."};
  for(const p of place){ if(!inb(p.r,p.c)) return {ok:false,error:"Off the board."}; if(board[p.r][p.c]) return {ok:false,error:"That square is taken."}; if(!/^[A-Z]$/.test(p.ch)) return {ok:false,error:"Bad letter."}; }
  const key=p=>p.r+","+p.c; if(new Set(place.map(key)).size!==place.length) return {ok:false,error:"Two tiles on one square."};
  const rows=new Set(place.map(p=>p.r)), cols=new Set(place.map(p=>p.c)); if(rows.size>1&&cols.size>1) return {ok:false,error:"Tiles must be in one row or one column."};
  const empty=board.every(r=>r.every(x=>!x)); const get=new Map(place.map(p=>[key(p),p]));
  const at=(r,c)=>get.get(r+","+c)||(inb(r,c)?board[r][c]:null);
  const horiz=rows.size===1&&(cols.size>1||false); const dir=place.length>1?(horiz?[0,1]:[1,0]):null;
  if(dir){ const [dr,dc]=dir; const first=place.reduce((a,p)=>(p.r*dr+p.c*dc)<(a.r*dr+a.c*dc)?p:a), last=place.reduce((a,p)=>(p.r*dr+p.c*dc)>(a.r*dr+a.c*dc)?p:a);
    for(let r=first.r,c=first.c; r<=last.r&&c<=last.c; r+=dr,c+=dc) if(!at(r,c)) return {ok:false,error:"There is a gap in your tiles."}; }
  if(empty){ if(!get.has(C+","+C)) return {ok:false,error:"The first word must cover the centre square."}; if(place.length<2) return {ok:false,error:"The first word needs two or more letters."}; }
  else { const touch=place.some(p=>[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>inb(p.r+a,p.c+b)&&board[p.r+a][p.c+b])); if(!touch) return {ok:false,error:"Your word must join the tiles already on the board."}; }
  const words=[]; let total=0;
  const wordAt=(r,c,dr,dc)=>{ while(inb(r-dr,c-dc)&&at(r-dr,c-dc)){ r-=dr; c-=dc; } let s="", sum=0, mult=1, cells=0, newCells=0;
    while(inb(r,c)&&at(r,c)){ const t=at(r,c), isNew=get.has(r+","+c), v=t.blank?0:VAL[t.ch]; s+=t.ch; cells++; let lm=1;
      if(isNew){ newCells++; const pm=PREM[r][c]; if(pm==="L2") lm=2; else if(pm==="L3") lm=3; else if(pm==="W2") mult*=2; else if(pm==="W3") mult*=3; }
      sum+=v*lm; r+=dr; c+=dc; }
    return {w:s,len:cells,score:sum*mult,newCells}; };
  const lines=[]; if(dir){ const [dr,dc]=dir; lines.push(wordAt(place[0].r,place[0].c,dr,dc)); for(const p of place) lines.push(wordAt(p.r,p.c,dc,dr)); }
  else { lines.push(wordAt(place[0].r,place[0].c,0,1)); lines.push(wordAt(place[0].r,place[0].c,1,0)); }
  for(const l of lines) if(l.len>1&&l.newCells>0){ words.push({w:l.w,score:l.score}); total+=l.score; }
  if(!words.length) return {ok:false,error:"That does not make a word."};
  if(isWord) for(const x of words) if(!isWord(x.w.toLowerCase())) return {ok:false,error:"\""+x.w+"\" is not in the word list.",words};
  if(place.length===RACK){ total+=BINGO; }
  return {ok:true,score:total,words,bingo:place.length===RACK};
};
/* the value of the tiles left on a rack, used at the end of the game */
W.rackValue=rack=>rack.reduce((a,ch)=>a+VAL[ch],0);
if(typeof module!=="undefined"&&module.exports) module.exports=W; else root.WordEngine=W;
})(typeof window!=="undefined"?window:globalThis);
