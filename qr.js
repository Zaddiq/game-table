"use strict";
/* qr.js: a small QR code maker (byte mode, error correction M, versions 1 to 10: up to 212 characters), so the host can show a code
   that phones scan to open the join page. No libraries, no network. QR.matrix(text) -> array of rows of 0/1; QR.draw(canvas,text,size). */
(function(root){
const DATA=[0,16,28,44,64,86,108,124,154,182,216], ECC=[0,10,16,26,18,24,16,18,22,22,26], BLK=[0,[1,0],[1,0],[1,0],[2,0],[2,0],[4,0],[4,0],[2,2],[3,2],[4,1]];
const ALIGN=[0,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
const EXP=new Array(512), LOG=new Array(256);
(()=>{ let x=1; for(let i=0;i<255;i++){ EXP[i]=x; LOG[x]=i; x<<=1; if(x&256) x^=0x11D; } for(let i=255;i<512;i++) EXP[i]=EXP[i-255]; })();
const mul=(a,b)=>a&&b?EXP[LOG[a]+LOG[b]]:0;
function rs(data,n){   /* Reed-Solomon remainder of data with n check bytes */
  let g=[1]; for(let i=0;i<n;i++){ const h=new Array(g.length+1).fill(0); for(let j=0;j<g.length;j++){ h[j]^=g[j]; h[j+1]^=mul(g[j],EXP[i]); } g=h; }
  const r=new Array(n).fill(0);
  for(const d of data){ const f=d^r.shift(); r.push(0); for(let i=0;i<n;i++) r[i]^=mul(g[i+1],f); }
  return r;
}
const bch=(v,poly,bits)=>{ let r=v<<bits; const top=poly.toString(2).length; for(let i=r.toString(2).length;i>=top;i--) if(r>>(i-1)&1) r^=poly<<(i-top); return (v<<bits)|r; };
function bytes(text){ return Array.from(new TextEncoder().encode(text)); }
function codewords(text,ver){
  const b=bytes(text), bits=[]; const put=(v,n)=>{ for(let i=n-1;i>=0;i--) bits.push(v>>i&1); };
  put(4,4); put(b.length,ver<10?8:16); b.forEach(x=>put(x,8));
  const cap=DATA[ver]*8; put(0,Math.min(4,cap-bits.length)); while(bits.length%8) bits.push(0);
  const cw=[]; for(let i=0;i<bits.length;i+=8){ let v=0; for(let j=0;j<8;j++) v=v<<1|bits[i+j]; cw.push(v); }
  for(let p=0;cw.length<DATA[ver];p++) cw.push(p%2?0x11:0xEC);
  const [n1,n2]=BLK[ver], total=n1+n2, base=Math.floor(DATA[ver]/total), blocks=[]; let at=0;
  for(let i=0;i<total;i++){ const len=base+(i>=n1?1:0), d=cw.slice(at,at+len); at+=len; blocks.push({d,e:rs(d,ECC[ver])}); }
  const out=[]; for(let i=0;i<=base;i++) for(const k of blocks) if(i<k.d.length) out.push(k.d[i]);
  for(let i=0;i<ECC[ver];i++) for(const k of blocks) out.push(k.e[i]);
  return out;
}
const MASKS=[(r,c)=>(r+c)%2===0,(r,c)=>r%2===0,(r,c)=>c%3===0,(r,c)=>(r+c)%3===0,(r,c)=>(Math.floor(r/2)+Math.floor(c/3))%2===0,(r,c)=>r*c%2+r*c%3===0,(r,c)=>(r*c%2+r*c%3)%2===0,(r,c)=>((r+c)%2+r*c%3)%2===0];
function build(cw,ver,mask){
  const n=17+4*ver, m=[...Array(n)].map(()=>new Array(n).fill(0)), fn=[...Array(n)].map(()=>new Array(n).fill(false));
  const set=(r,c,v)=>{ if(r>=0&&c>=0&&r<n&&c<n){ m[r][c]=v?1:0; fn[r][c]=true; } };
  const finder=(r,c)=>{ for(let i=-1;i<=7;i++) for(let j=-1;j<=7;j++) set(r+i,c+j,i>=0&&i<=6&&j>=0&&j<=6&&(i===0||i===6||j===0||j===6||(i>=2&&i<=4&&j>=2&&j<=4))); };
  finder(0,0); finder(0,n-7); finder(n-7,0);
  for(let i=8;i<n-8;i++){ set(6,i,i%2===0); set(i,6,i%2===0); }
  const al=ALIGN[ver]; for(const r of al) for(const c of al){ if((r===6&&c===6)||(r===6&&c===al[al.length-1])||(c===6&&r===al[al.length-1])) continue; for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++) set(r+i,c+j,Math.max(Math.abs(i),Math.abs(j))!==1); }
  set(n-8,8,true);   /* the dark module */
  for(let i=0;i<9;i++){ if(!fn[8][i]) set(8,i,0); if(!fn[i][8]) set(i,8,0); } for(let i=0;i<8;i++){ if(!fn[8][n-1-i]) set(8,n-1-i,0); if(!fn[n-1-i][8]) set(n-1-i,8,0); }   /* reserve the format areas */
  if(ver>=7) for(let i=0;i<6;i++) for(let j=0;j<3;j++){ set(i,n-11+j,0); set(n-11+j,i,0); }
  let bit=0; const total=cw.length*8;
  /* zig-zag placement */
  let upward=true;
  for(let c=n-1;c>=1;c-=2){ if(c===6) c=5;
    for(let k=0;k<n;k++){ const r=upward?n-1-k:k;
      for(const cc of [c,c-1]){ if(fn[r][cc]) continue; const v=bit<total?(cw[bit>>3]>>(7-(bit&7)))&1:0; bit++; m[r][cc]=v^(MASKS[mask](r,cc)?1:0); } }
    upward=!upward; }
  const fmt=bch(0<<3|mask,0x537,10)^0x5412;   /* error correction M = 00 */
  const f=i=>fmt>>i&1;
  for(let i=0;i<=5;i++) m[i][8]=f(i); m[7][8]=f(6); m[8][8]=f(7); m[8][7]=f(8); for(let i=9;i<15;i++) m[8][14-i]=f(i);
  for(let i=0;i<8;i++) m[8][n-1-i]=f(i); for(let i=8;i<15;i++) m[n-15+i][8]=f(i);
  m[n-8][8]=1;
  if(ver>=7){ const v=bch(ver,0x1F25,12); for(let i=0;i<18;i++){ const b=v>>i&1, a=Math.floor(i/3), c=i%3+n-11; m[a][c]=b; m[c][a]=b; } }
  return m;
}
function penalty(m){
  const n=m.length; let p=0;
  for(let pass=0;pass<2;pass++) for(let i=0;i<n;i++){ let run=1; for(let j=1;j<n;j++){ const a=pass?m[j][i]:m[i][j], b=pass?m[j-1][i]:m[i][j-1]; if(a===b){ run++; if(run===5) p+=3; else if(run>5) p++; } else run=1; } }
  for(let i=0;i<n-1;i++) for(let j=0;j<n-1;j++){ const v=m[i][j]; if(v===m[i][j+1]&&v===m[i+1][j]&&v===m[i+1][j+1]) p+=3; }
  const pat=[1,0,1,1,1,0,1,0,0,0,0], pat2=pat.slice().reverse();
  for(let i=0;i<n;i++) for(let j=0;j<=n-11;j++){ let a=true,b=true,c=true,d=true; for(let k=0;k<11;k++){ if(m[i][j+k]!==pat[k]) a=false; if(m[i][j+k]!==pat2[k]) b=false; if(m[j+k][i]!==pat[k]) c=false; if(m[j+k][i]!==pat2[k]) d=false; } p+=40*(a+b+c+d); }
  let dark=0; for(const r of m) for(const v of r) dark+=v; p+=Math.floor(Math.abs(dark*100/(n*n)-50)/5)*10;
  return p;
}
function matrix(text){
  const len=bytes(text).length; let ver=0;
  for(let v=1;v<=10;v++) if(len+(v<10?3:4)<=DATA[v]){ ver=v; break; }
  if(!ver) throw new Error("That address is too long for a QR code.");
  const cw=codewords(text,ver); let best=null, bp=1e9;
  for(let mk=0;mk<8;mk++){ const m=build(cw,ver,mk), p=penalty(m); if(p<bp){ bp=p; best=m; } }
  return best;
}
function draw(canvas,text,size){
  const m=matrix(text), q=4, cells=m.length+2*q, px=Math.max(2,Math.floor(size/cells)), s=px*cells;
  canvas.width=canvas.height=s; const x=canvas.getContext("2d"); x.fillStyle="#fff"; x.fillRect(0,0,s,s); x.fillStyle="#000";
  for(let r=0;r<m.length;r++) for(let c=0;c<m.length;c++) if(m[r][c]) x.fillRect((c+q)*px,(r+q)*px,px,px);
  return s;
}
root.QR={matrix,draw};
if(typeof module!=="undefined") module.exports=root.QR;
})(typeof window!=="undefined"?window:globalThis);
