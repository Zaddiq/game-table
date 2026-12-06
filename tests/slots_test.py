"""Slot machine: pays, odds, and spinning from a phone."""
import time, json, functools, http.server, threading, pathlib
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w=390,h=780):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,700); t.goto(URL+"table.html?net=mem"); t.fill("#code","reels"); t.select_option("#pick","slots"); t.click("#open")
    p=page("phone.html",375,667); p.fill("#name","Ann"); p.fill("#code","reels"); p.click("#join"); p.wait_for_selector("#spin5")
    r=p.evaluate("""()=>{const G=Games.slots,o=G.odds();let n=0,back=0;for(let i=0;i<200000;i++){const g=G.newGame();back+=G.spin(g,'a',1,Cards.randInt)+1;n++}
      return [G.pays(['seven','seven','seven']),G.pays(['blank','blank','blank']),G.pays(['cherry','bar','cherry']),G.pays(['bar','cherry','bell']),G.pays(['bar','bar','bell']),o.back,o.hit,back/n]}""")
    print("pays and odds",r)
    assert r[:5]==[300,0,5,1,0] and .93<r[5]<.98 and abs(r[7]-r[5])<.06,r
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-REELS'))")
    for i,bet in enumerate([5,25,1,5,5]):
        n=st()["game"]["n"]; p.click(f"#spin{bet}"); t.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-REELS')).game.n>{n}")
        p.wait_for_function(f"document.body.textContent.includes('{i+1} spins')"); p.wait_for_timeout(1200)
    s=st(); uid=next(iter(s["game"]["mine"])); m=s["game"]["mine"][uid]
    assert m["count"]==5 and s["bank"]["chips"][uid]==1000+m["net"] and s["bank"]["house"]["slots"]==-m["net"],(m,s["bank"])
    assert p.inner_text("#bank")=="$"+f'{1000+m["net"]:,}'
    box=p.locator("#spin25").bounding_box(); assert box["y"]+box["height"]<=667,box
    assert "slots" in t.inner_text("#footer")
    p.screenshot(path=SHOTS+"slots-phone.png"); t.screenshot(path=SHOTS+"slots-table.png")
    assert not errors,errors
    print("slots_test passed"); b.close()
srv.shutdown()
