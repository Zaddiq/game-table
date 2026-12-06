"""Roulette: payouts and house edge from the rules, then betting from a phone with the animated wheel."""
import functools, http.server, threading, pathlib, json
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w=375,h=667):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,700); t.fill("#code","wheel"); t.select_option("#pick","roulette"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","wheel"); p.click("#join"); p.wait_for_selector("#s-red")
    r=p.evaluate("""()=>{const G=Games.roulette,o=[];
      o.push(G.WHEELS.map(w=>[w.length,new Set(w).size,Math.max(...w)]));
      o.push(G.pay('n:17',17,5),G.pay('n:17',18,5),G.pay('red',1,10),G.pay('red',2,10),G.pay('red',0,10),G.pay('black',37,10),G.pay('odd',0,10),G.pay('low',18,10),G.pay('high',18,10),G.pay('d2',13,10),G.pay('d2',12,10),G.pay('c3',36,10),G.pay('c1',1,10),G.pay('c2',2,10),G.pay('n:37',37,1),G.pay('n:0',0,1));
      const edge=[];for(const w of G.WHEELS){const keys=[...Object.keys(G.OUTSIDE),'n:5'];edge.push(keys.map(k=>+(w.reduce((s,n)=>s+G.pay(k,n,1),0)/w.length*100).toFixed(2)));}
      o.push(edge,G.valid('n:37'),G.valid('n:38'),G.valid('red'),G.valid('zzz'),G.color(0),G.color(36),G.color(37));return o}""")
    print(r)
    assert r[0]==[[37,37,36],[38,38,37]],r[0]
    assert r[1:17]==[175,-5,10,-10,-10,-10,-10,10,-10,20,-10,20,20,20,35,35],r[1:17]
    e=r[17]; assert all(abs(x+2.70)<.01 for x in e[0]) and all(abs(x+5.26)<.01 for x in e[1]),e
    assert r[18:25]==[True,False,True,False,"green","red","green"],r[18:]
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-WHEEL'))")
    # betting: chips, outside and number spots, clear
    p.click("#s-red"); p.wait_for_function("document.querySelector('#mybet').textContent=='$5'")
    p.click("[data-chip='25']"); p.click("#s-d2"); p.wait_for_function("document.querySelector('#mybet').textContent=='$30'")
    p.click("[data-tab=num]"); p.click("#s-n17"); p.wait_for_function("document.querySelector('#mybet').textContent=='$55'")
    assert p.query_selector("#s-n37") is None
    p.screenshot(path=SHOTS+"roulette-bet.png")
    p.click("#clear"); p.wait_for_function("document.querySelector('#mybet').textContent=='$0'")
    assert t.inner_text("#main")=="Spin the wheel" and t.is_disabled("#main")
    p.click("[data-chip='25']"); p.click("#s-n17"); p.click("[data-tab=out]"); p.click("#s-black"); p.wait_for_function("document.querySelector('#mybet').textContent=='$50'")
    # spin: the strip rolls, the result shows after the roll and the bank follows the payouts
    n0=st()["game"]["n"]; t.click("#main"); t.wait_for_selector("#said",state="attached")
    assert float(t.evaluate("getComputedStyle(document.querySelector('#said')).opacity"))<.5
    assert t.evaluate("document.querySelector('.rstrip').classList.contains('go')")
    t.wait_for_timeout(1500); p.screenshot(path=SHOTS+"roulette-mid.png"); t.wait_for_timeout(3500)
    assert float(t.evaluate("getComputedStyle(document.querySelector('#said')).opacity"))==1
    s=st(); g=s["game"]; uid=next(iter(g["bets"])); n=g["last"]
    exp=(875 if n==17 else -25)+(25 if n in [2,4,6,8,10,11,13,15,17,20,22,24,26,28,29,31,33,35] else -25)
    assert abs(g["nets"][uid]-exp)<.01,(n,g["nets"],exp)
    assert abs(s["bank"]["chips"][uid]-1000-exp)<.01 and abs(s["bank"]["house"]["roulette"]+exp)<.01,s["bank"]
    assert "roulette" in t.inner_text("#footer"),t.inner_text("#footer")
    p.wait_for_selector("h1:has-text('you')"); p.screenshot(path=SHOTS+"roulette-over.png")
    # bets stay for the next spin; many spins keep the bank and house totals in step
    for i in range(6):
        k=st()["game"]["n"]; t.click("#main"); t.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-WHEEL')).game.n>{k}")
    s=st(); uid=next(iter(s["bank"]["chips"])); assert abs((s["bank"]["chips"][uid]-1000)+s["bank"]["house"]["roulette"])<.01
    # American wheel
    t.select_option("[data-opt=wheel]","1"); k=st()["game"]["n"]; t.click("#main"); t.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-WHEEL')).game.n>{k}")
    assert st()["game"]["wheel"]==1; p.click("[data-tab=num]"); assert p.query_selector("#s-n37")
    print("errors",errors); assert not errors
    b.close()
print("roulette_test passed")
