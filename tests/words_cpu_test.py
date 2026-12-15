"""Tile Words against the computer: one phone, one easy computer; it takes its turns by itself and only plays short words."""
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
    t=page("table.html",1024,900); t.fill("#code","cpu"); t.select_option("#pick","tiles"); t.click("#open")
    a=page("phone.html"); a.fill("#name","Ann"); a.fill("#code","cpu"); a.click("#join"); a.wait_for_selector("#start")
    t.select_option("select[data-opt=level]","1"); t.select_option("select[data-opt=check]","1"); a.wait_for_timeout(400)
    a.click("#start"); a.wait_for_selector("#rack",timeout=20000)
    # the computer is the only other seat, so it is on the scoreboard
    assert "Computer 1 (Easy)" in a.inner_text(".wscores")
    # if the computer starts, it moves by itself
    a.wait_for_function("document.querySelector('#status').textContent.includes('Your turn')",timeout=30000)
    log=t.inner_text(".wlog"); print(log.split("\n")[0])
    if log.strip():
        words=[w.strip() for w in log.split("\n")[0].split(":")[1].split(" for ")[0].split(",")]
        assert all(len(w)<=4 for w in words),words
    # the person passes; the computer answers
    a.once("dialog",lambda d:d.accept()); a.click("#pass")
    t.wait_for_function("document.querySelector('.wlog li').textContent.startsWith('Computer')",timeout=30000)
    print(t.inner_text(".wlog").split("\n")[0]); a.screenshot(path=SHOTS+"words-cpu.png")
    print("errors",errors); assert not errors
    b.close()
print("words_cpu_test passed")
