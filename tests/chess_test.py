"""Chess on the table: one person against the computer from a 375x667 phone: tap a pawn, tap its dot, the computer answers, resign."""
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
    t=page("table.html",1024,900); t.fill("#code","chs"); t.select_option("#pick","chess"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","chs"); p.click("#join"); p.wait_for_selector("#start")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-CHS')).game")
    p.click("#start"); p.wait_for_selector("#s52")
    for _ in range(40):
        g=st()
        if g["seats"][0]=="cpu1" or g["phase"]=="playing": break
        p.wait_for_timeout(100)
    me=st()["seats"].index(next(s for s in st()["seats"] if not s.startswith("cpu"))); assert me==0, "the person plays White first"
    assert p.is_disabled("#s12") and not p.is_disabled("#s52"), "only my pieces can be picked"
    p.click("#s52"); p.wait_for_selector("#s36 .dot"); assert p.locator(".dot").count()==2, "two dots for the e2 pawn"; p.screenshot(path=SHOTS+"chess-play.png")
    p.click("#s36")
    for _ in range(60):
        if st()["list"][1:]: break
        p.wait_for_timeout(200)
    g=st(); assert g["list"][0]=="e4" and len(g["list"])>=2, g["list"]
    while len(st()["list"])%2==1: p.wait_for_timeout(200)
    p.click("#s62"); p.click("#s45"); p.wait_for_timeout(300)   # knight g1-f3
    assert st()["list"][2]=="Nf3", st()["list"]
    p.click("#draw"); p.wait_for_timeout(1500); g=st(); assert g["phase"]=="playing" and g["drawOffer"] is None, "the computer declines an even draw offer"
    p.once("dialog",lambda d:d.accept()); p.click("#resign"); p.wait_for_selector("#start"); assert st()["phase"]=="done" and st()["winner"]==1
    p.screenshot(path=SHOTS+"chess-done.png"); t.screenshot(path=SHOTS+"chess-table.png")
    box=p.evaluate("(()=>{const b=document.querySelector('#board').getBoundingClientRect();return [b.right,b.bottom]})()"); assert box[0]<=375,box
    print("errors",errors); assert not errors
    b.close()
print("chess_test passed")
