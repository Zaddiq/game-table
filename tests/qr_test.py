"""qr.js: generate codes for many lengths (versions 1 to 10), render them, and decode with OpenCV's reader."""
import json, subprocess, pathlib, cv2, numpy as np
ROOT=pathlib.Path(__file__).resolve().parent.parent
texts=["A","MEETX","https://zaddiq.github.io/game-table/phone.html?code=MEETX","https://example.com/"+"x"*40,"https://zaddiq.github.io/game-table/phone.html?code=ABCDEFGHJK&net=mem","é ü 日本"]+["u"*n for n in (14,26,42,62,84,106,122,152,180,190,200,212)]
out=subprocess.run(["node","-e","const Q=require('./qr.js');const t=JSON.parse(process.argv[1]);console.log(JSON.stringify(t.map(x=>Q.matrix(x))))",json.dumps(texts)],cwd=ROOT,capture_output=True,text=True,check=True).stdout
d=cv2.QRCodeDetector(); bad=[]
for t,m in zip(texts,json.loads(out)):
    a=np.array(m,dtype=np.uint8); a=np.pad(a,4,constant_values=0); img=(1-np.kron(a,np.ones((8,8),dtype=np.uint8)))*255
    got,_,_=d.detectAndDecode(img.astype(np.uint8))
    if got!=t: bad.append((len(t),len(m),got[:30]))
print("versions ok" if not bad else "BAD",bad)
assert not bad
try:
    texts2=["x"*213]; subprocess.run(["node","-e","require('./qr.js').matrix('x'.repeat(213))"],cwd=ROOT,capture_output=True,text=True,check=True); raise SystemExit("too long should throw")
except subprocess.CalledProcessError: print("too long refused ok")
