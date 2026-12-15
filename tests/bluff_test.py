"""Bluff on a phone: one person with two computers. Select cards, play, answer calls, and see both back colours."""
import functools, http.server, threading, pathlib, os
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS=os.environ.get("SHOTS","/tmp/")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w=375,h=800):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,900); t.fill("#code","blf"); t.select_option("#pick","bluff"); t.click("#open")
    a=page("phone.html"); a.fill("#name","Ann"); a.fill("#code","blf"); a.click("#join"); a.wait_for_timeout(2000); print(a.inner_text("body")[:300]); a.wait_for_selector("#start")
    t.select_option("select[data-opt=window]","4"); a.wait_for_timeout(400)
    a.click("#start"); a.wait_for_selector("#hand",timeout=20000)
    assert "Computer 1" in a.inner_text(".bplayers") and "Computer 2" in a.inner_text(".bplayers")
    assert a.locator(".bh .bb.r").count()>0 and a.locator(".bh .bb.b").count()>0, "both back colours show in hand"
    a.click("#helpbtn"); assert "picks the new rank" in a.inner_text("#help"); a.wait_for_timeout(1500); assert a.locator("#help").count()==1, "help stays open"; a.click("#helpbtn"); assert a.locator("#help").count()==0
    plays=0; answered=0
    for _ in range(120):
        if plays>=3 and answered>=1: break
        if a.locator("#fine").count():
            a.click("#fine"); answered+=1
        elif a.locator("#play:not([disabled])").count()==0 and a.locator("#play").count():
            a.locator(".bh").first.click(); a.locator(".bh.sel").first.wait_for(timeout=2000)
            assert a.locator("#play:not([disabled])").count()==1
            a.click("#play"); plays+=1
        a.wait_for_timeout(500)
    print("plays",plays,"answered",answered); assert plays>=3
    a.screenshot(path=SHOTS+"bluff-phone.png"); t.screenshot(path=SHOTS+"bluff-table.png")
    print("errors",errors); assert not errors
    b.close()
print("bluff_test passed")
