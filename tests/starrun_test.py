"""Starship Run: a 3-person game without computers on phones, the table board, 320px fit."""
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
    t=page("table.html",1024,900); t.fill("#code","str"); t.select_option("#pick","starrun"); t.click("#open")
    ph=[]
    for n in ["Ann","Bo","Cy"]:
        p=page("phone.html",320,700); p.fill("#name",n); p.fill("#code","str"); p.click("#join"); ph.append(p)
    ph[0].wait_for_selector("#start",timeout=20000); ph[0].click("#start")
    t.wait_for_selector("#sboard",timeout=20000)
    assert t.locator("#sboard .cell, #sboard div").count()>=84, "ring squares drawn"
    t.screenshot(path=SHOTS+"starrun-table.png")
    for step in range(250):
        if t.locator("#winner").count(): break
        acted=False
        for p in ph:
            if p.locator("#roll").count(): p.click("#roll"); acted=True; p.wait_for_timeout(60); break
            if p.locator("#moves button").count(): p.locator("#moves button").first.click(); acted=True; p.wait_for_timeout(60); break
        if step==3: ph[0].screenshot(path=SHOTS+"starrun-phone.png"); assert ph[0].evaluate(FIT), "phone fits 320px"
        if not acted: t.wait_for_timeout(100)
    assert t.locator("#sboard").count()==1 and ph[0].locator("#myships").count()==1, "game is still on screen"
    t.screenshot(path=SHOTS+"starrun-later.png"); assert ph[0].evaluate(FIT)
    assert not errors, errors
print("starrun browser ok")
