"""42 play advisor: bid, trump and play advice on a phone, and the advice always names a legal move."""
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
    t=page("table.html",1024,700); t.fill("#code","bones"); t.select_option("#pick","forty2"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","bones"); p.click("#join"); p.wait_for_selector("#sit0")
    p.click("#start"); got={"bid":0,"call":0,"play":0}; plays=0
    def vis(s): return p.evaluate(f"!!document.querySelector('{s}:not([disabled])')")
    for step in range(600):
        if vis("#bid5") or vis("#bid0") or p.evaluate("!!document.querySelector('.bids')"):
            p.click("#advise"); p.wait_for_selector("#advice"); txt=p.inner_text("#advice"); got["bid"]+=1; assert txt.startswith(("Bid","Pass")),txt
            if got["bid"]==1: p.screenshot(path=SHOTS+"adv-bid.png")
            if not vis("#bid"): p.click("#bid0")
            p.click("#bid"); p.wait_for_timeout(500)
        elif p.evaluate("!!document.querySelector('#call0')"):
            p.click("#advise"); p.wait_for_selector("#advice"); assert p.inner_text("#advice").startswith("Call"); got["call"]+=1; p.click("#call"+str(p.evaluate("(()=>{const b=[...document.querySelectorAll('.calls button:not(.plain)')][0];return b?b.id.replace('call',''):3})()"))); p.wait_for_timeout(500)
        elif p.evaluate("!!document.querySelector('#play')"):
            p.click("#advise"); p.wait_for_selector("#advice"); txt=p.inner_text("#advice"); assert txt.startswith(("Play","Only")),txt; got["play"]+=1
            if got["play"]==2: p.screenshot(path=SHOTS+"adv-play.png")
            assert vis("#play"),"the advised domino is selected and legal"; p.click("#play"); plays+=1; p.wait_for_timeout(500)
            if plays>=8: break
        elif vis("#next"): p.click("#next"); p.wait_for_timeout(600)
        else: p.wait_for_timeout(500)
    print(got); assert got["play"]>=3 and got["bid"]>=1
    print("errors",errors); assert not errors
    b.close()
print("advisor42_test passed")
