"""Regular dominoes: a person plays rounds against computers from a 375x667 phone; the chain stays inside the screen."""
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
    t=page("table.html",1024,700); t.fill("#code","bones"); t.select_option("#pick","domino"); t.click("#open")
    t.select_option("[data-opt=cpus]","2"); t.select_option("[data-opt=fives]","1")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","bones"); p.click("#join"); p.wait_for_selector("#start")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-BONES')).game")
    p.click("#start"); rounds=0; longest=0; shot=False
    for step in range(1200):
        g=st()
        if g["phase"] in("over","done"):
            rounds+=1; p.screenshot(path=SHOTS+"dom-over.png")
            if rounds==2 or g["phase"]=="done": break
            n=g["n"]; p.click("#next",timeout=8000); p.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-BONES')).game.n>{n}"); continue
        longest=max(longest,len(g["chain"]))
        if len(g["chain"])>=9 and not shot:
            shot=True; p.screenshot(path=SHOTS+"dom-long.png")
            box=p.evaluate("(()=>{const c=document.querySelector('#chain').getBoundingClientRect();return [c.right,c.bottom]})()"); assert box[0]<=375 and box[1]<=667,box
        v=lambda s:p.evaluate(f"!!document.querySelector('{s}:not([disabled])')")
        if v("#draw"): p.click("#draw")
        elif v("#pass"): p.click("#pass")
        elif v("#sideL") or v("#sideR"): p.click("#sideR" if v("#sideR") else "#sideL")
        elif v(".hand7 button.bone"): p.click(".hand7 button.bone:not([disabled])")
        else: p.wait_for_timeout(300); continue
        p.wait_for_timeout(250)
    print("rounds",rounds,"longest chain",longest,"scores",[x["score"] for x in st()["p"]]); assert rounds>=1
    print("errors",errors); assert not errors
    b.close()
print("domino_test passed")
