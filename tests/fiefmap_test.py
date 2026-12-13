"""Fiefdom board editor: paint a piece, arrange and turn, save; then the engine builds the board from it."""
import pathlib, subprocess, json
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent)
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page(viewport={"width":600,"height":1000}); errs=[]; p.on("pageerror",lambda e:errs.append(str(e)))
    p.goto("file://"+ROOT+"/fiefmap.html"); p.click("#b2")
    box=p.locator("#grid").bounding_box(); cw=box["width"]/12
    p.mouse.move(box["x"]+cw*0.5,box["y"]+cw*0.5); p.mouse.down(); p.mouse.move(box["x"]+cw*3.5,box["y"]+cw*0.5,steps=6); p.mouse.up()
    q=p.evaluate("Q[0].join('')"); assert q[:4]=="2222" and q[4]=="0", q[:6]
    p.select_option('select[data-s="3"][data-f="p"]',"0"); p.select_option('select[data-s="3"][data-f="r"]',"2")   # piece 1 bottom right, upside down
    p.click("#save"); s=json.loads(p.evaluate("localStorage.getItem('gt-fief-q')")); assert len(s["q"])==4 and s["a"][3]=={"p":0,"r":2}
    w=p.evaluate("whole().join('')"); assert w[:4]=="2222" and w[575]=="2" and w[575-3]=="2" and w[575-4]=="0", "arrangement"   # top left upright; bottom right turned half a turn
    blk="\n".join(["m"+"."*11]+["."*12]*11); p.fill("#all","\n\n".join([blk]*4)); p.click("#loadall"); assert p.evaluate("Q.every(q=>q[0]===2&&q.filter(x=>x).length===1)"),"load all four"
    p.fill("#all","nope"); p.click("#loadall"); assert "four blocks" in p.inner_text("#msg")
    p.fill("#txt","x"); p.click("#load"); assert "12 lines" in p.inner_text("#msg")
    s["raw"]=json.dumps({"q":s["q"],"a":s["a"]}); b.close(); print("errors",errs); assert not errs
js="""globalThis.localStorage={getItem:()=>@@S}; require("@@R/packs/strategy/fief.js"); const G=Games.fief; const g=G.newGame(); let n=7; const rnd=k=>(n=(n*1103515245+12345)%2147483648)%k;
for(const how of ["mine","shuffled","rand"]){ g.opts.map=how; g.phase="waiting"; G.start(g,[{id:"x",name:"X"}],rnd); const m=g.terrain.filter(x=>x===2).length; console.log(how,m); if(how==="mine"){ if(g.terrain[0]!==2||g.terrain[575]!==2) throw new Error("mine layout"); } if(how==="shuffled"&&m<4) throw new Error("shuffled lost pieces"); }
console.log("fiefmap engine ok");""".replace("@@S",json.dumps(json.dumps({"q":s["q"],"a":s["a"]}))).replace("@@R",ROOT)
r=subprocess.run(["node","-e",js],capture_output=True,text=True); print(r.stdout,r.stderr[-400:]); assert "ok" in r.stdout
print("fiefmap_test passed")
