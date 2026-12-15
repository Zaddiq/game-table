"""Tile Words, challenge mode on phones: a play stands unchecked, the next player sees Challenge, and the outcome is logged on the table."""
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
    t=page("table.html",1024,900); t.fill("#code","chl"); t.select_option("#pick","tiles"); t.click("#open")
    a=page("phone.html"); a.fill("#name","Ann"); a.fill("#code","chl"); a.click("#join"); a.wait_for_selector("#start")
    c=page("phone.html"); c.fill("#name","Bob"); c.fill("#code","chl"); c.click("#join"); c.wait_for_timeout(600)
    assert t.input_value("select[data-opt=check]")=="2","challenge is the default"
    a.click("#start"); a.wait_for_selector("#rack",timeout=20000); c.wait_for_selector("#rack",timeout=20000); a.wait_for_timeout(500)
    first,second=(a,c) if "Your turn" in a.inner_text("#status") else (c,a)
    def put(ph,i,r,cc):
        ph.click(f"#r{i}"); ph.click(f"[data-cell='{r},{cc}']")
        if ph.query_selector("[data-letter='Q']"): ph.click("[data-letter='Q']")
    put(first,0,7,7); put(first,1,7,8); first.click("#play"); first.wait_for_timeout(800)
    second.wait_for_selector("#pend",timeout=5000); assert second.query_selector("#challenge") is not None
    assert first.query_selector("#challenge") is None
    second.screenshot(path=SHOTS+"words-challenge.png")
    second.once("dialog",lambda d:d.accept()); second.click("#challenge"); second.wait_for_timeout(800)
    log=t.inner_text(".wlog"); print(log.split("\n")[0]); assert "challenged" in log
    print("errors",errors); assert not errors
    b.close()
print("words_challenge_test passed")
