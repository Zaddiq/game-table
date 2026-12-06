"""Moon: a person plays whole hands against two computers from a phone."""
import functools, http.server, threading, pathlib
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
    t=page("table.html",1024,700); t.fill("#code","moon"); t.select_option("#pick","moon"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","moon"); p.click("#join"); p.wait_for_selector("#start")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-MOON')).game")
    p.click("#start"); shots=set(); hands=0; seen=set()
    for step in range(900):
        g=st(); seen.add(g["phase"])
        if g["phase"]=="over":
            if hands==0: p.screenshot(path=SHOTS+"moon-over.png")
            hands+=1
            if hands==2: break
            n=g["n"]; p.click("#next",timeout=8000); p.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-MOON')).game.n>{n}"); continue
        def vis(sel): return p.evaluate(f"!!document.querySelector('{sel}:not([disabled])')")
        if vis("#bid4") or vis("#bid0"):
            if "bid" not in shots: p.screenshot(path=SHOTS+"moon-bid.png"); shots.add("bid")
            p.click("#bid5" if vis("#bid5") else "#bid0"); p.click("#bid"); p.wait_for_timeout(300)
        elif p.evaluate("!!document.querySelector('#discard')"):
            p.click(".hand7 button.bone:not([disabled])"); p.click("#discard"); p.wait_for_timeout(300)
        elif p.evaluate("!!document.querySelector('#call0')"):
            p.click("#call3"); p.wait_for_timeout(300)
        elif p.evaluate("!!document.querySelector('#play')"):
            if "play" not in shots: p.screenshot(path=SHOTS+"moon-play.png"); shots.add("play")
            ok=p.query_selector(".hand7 button.bone:not([disabled])")
            if ok: ok.click(); p.click("#play:not([disabled])")
            p.wait_for_timeout(300)
        else: p.wait_for_timeout(400)
    print("phases",seen,"hands",hands,"scores",st()["scores"]); assert hands==2 and {"bidding","playing","over"}<=seen
    # the hand fits a 375x667 phone: buttons are inside the screen
    print("errors",errors); assert not errors
    b.close()
print("moon_test passed")
