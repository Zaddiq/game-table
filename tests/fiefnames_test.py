"""Fiefdom private names: a device's own names show on its screens; the engine and other devices keep the plain ones."""
import http.server, threading, functools, pathlib, json
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
TH={"title":"Realm Siege","pieces":["Monarch","Heir","Lord","Rider","Bowman","Captain","Spearman","Page"],"sides":["Red","Blue"]}
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w=375,h=667):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,900); t.fill("#code","fie"); t.select_option("#pick","fief"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","fie"); p.click("#join"); p.wait_for_selector("#start")
    assert "Fiefdom" in p.inner_text("#screen")
    p.evaluate("t=>localStorage.setItem('gt-theme-fief',JSON.stringify(t))",TH)   # this phone's own names
    p.click("#start"); p.wait_for_selector("#ready")
    txt=p.inner_text("#screen"); html=p.inner_html("#screen")
    assert "Monarch" in txt and "Spearman" in txt, "phone shows its own names"
    assert "Pikeman" not in txt and "Squire" not in txt, "no plain names left"
    assert "aria-label=\"Red Monarch\"" in html or "Blue Monarch" in html or "Red Spearman" in html, "labels renamed"
    raw=t.evaluate("localStorage.getItem('gt-table-FIE')"); assert "Monarch" not in raw and "Realm Siege" not in raw, "the shared game state keeps the plain names"
    assert "Monarch" in t.inner_text("body"), "this browser's table screen uses its names too (same browser)"
    b.close()
print("errors",errors); assert not errors; print("fiefnames_test passed")
