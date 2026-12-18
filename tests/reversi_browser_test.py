"""Reversi on a 320px phone against the computer, and the table screen."""
import functools, http.server, threading, pathlib, os
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS=os.environ.get("SHOTS","/tmp/")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
FIT="document.documentElement.scrollWidth<=document.documentElement.clientWidth"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w,h):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,900); t.fill("#code","rev"); t.select_option("#pick","reversi"); t.click("#open")
    p=page("phone.html",320,640); p.fill("#name","Ann"); p.fill("#code","rev"); p.click("#join"); p.wait_for_selector("#start",timeout=20000)
    p.click("#start"); p.wait_for_selector("#r19",timeout=20000)
    assert p.locator(".rvb .hint").count()==4, "four opening moves shown"
    assert p.is_disabled("#play"); assert p.evaluate(FIT)
    p.click("#r19"); p.wait_for_timeout(150); assert not p.is_disabled("#play"); p.screenshot(path=SHOTS+"reversi-phone.png"); p.click("#play")
    p.wait_for_function("document.querySelectorAll('.rvb .dc.d1').length>=4",timeout=5000)
    p.wait_for_function("document.querySelector('#status').textContent.includes('Your move')",timeout=10000)
    for _ in range(6):
        h=p.locator(".rvb .rc[data-sq]")
        if not h.count(): break
        h.first.click(); p.wait_for_timeout(100); p.click("#play"); p.wait_for_timeout(300)
        try: p.wait_for_function("document.querySelector('#status').textContent.includes('Your move')||document.querySelector('#news')",timeout=8000)
        except Exception: break
    assert p.evaluate(FIT); t.screenshot(path=SHOTS+"reversi-table.png")
    assert t.locator("#board .rc").count()==64 and t.locator("#board button").count()==0
    assert not errors, errors
print("reversi browser ok")
