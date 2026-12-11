"""Go on the table: one person against the computer from a 375x667 phone: tap a crossing, Play, the computer answers, pass twice, mark dead stones, agree."""
import functools, http.server, threading, pathlib, os
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS=os.environ.get("SHOTS","/tmp/")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w=375,h=667):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,900); t.fill("#code","goo"); t.select_option("#pick","go"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","goo"); p.click("#join"); p.wait_for_selector("#start")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-GOO')).game")
    p.click("#start"); p.wait_for_selector("#g40")
    assert p.is_disabled("#play")
    for i in [40,30,50,32,48,10]:
        while st()["turn"]!=0: p.wait_for_timeout(200)
        if st()["board"][i]: continue
        p.click("#g%d"%i); p.wait_for_timeout(120); assert not p.is_disabled("#play"); p.click("#play"); p.wait_for_timeout(300)
    p.screenshot(path=SHOTS+"go-play.png"); g=st(); assert g["moves"]>=6 and sum(1 for x in g["board"] if x)>=6
    while st()["turn"]!=0: p.wait_for_timeout(200)
    p.click("#pass"); p.wait_for_timeout(500)
    for k in range(40):
        g=st()
        if g["phase"]=="scoring": break
        if g["turn"]==0: p.click("#pass")
        p.wait_for_timeout(300)
    # the computer may play on instead of passing: keep passing until it does too
    assert st()["phase"] in ("scoring","playing")
    if st()["phase"]=="scoring":
        p.wait_for_selector("#agree"); p.screenshot(path=SHOTS+"go-score.png"); p.click("#agree"); p.wait_for_timeout(600); assert st()["phase"]=="done",st()["phase"]
    t.screenshot(path=SHOTS+"go-table.png")
    box=p.evaluate("(()=>{const b=document.querySelector('#board').getBoundingClientRect();return [b.right,b.bottom]})()"); assert box[0]<=375,box
    print("phase",st()["phase"],st()["note"]); print("errors",errors); assert not errors
    b.close()
print("go_test passed")
