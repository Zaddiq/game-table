"""Fiefdom on the table: one person against the computer from a 375x667 phone: deploy (move a man, move the castle, pan), ready, move several men, end turn; the tablet hides both armies during deployment."""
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
    t=page("table.html",1024,900); t.fill("#code","fie"); t.select_option("#pick","fief"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","fie"); p.click("#join"); p.wait_for_selector("#start")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-FIE')).game")
    p.click("#start"); p.wait_for_selector("#ready")
    assert t.evaluate("document.querySelectorAll('.fb .pc').length")==0,"deployment hidden on the tablet"
    # move a man
    can=p.query_selector_all(".fs.can"); assert can; src=int(can[0].get_attribute("id")[1:]); can[0].click(); p.wait_for_timeout(150)
    p.click(".fs.tgt"); p.wait_for_timeout(300); g=st(); assert g["board"][src] is None or g["board"][src]["k"]!=None
    # move the castle
    old=st()["castle"][0]["c"]; p.click("#castle"); p.wait_for_timeout(150); p.click(".fs.tgt"); p.wait_for_timeout(300); assert st()["castle"][0]["c"]!=old,"castle moved"
    p.click("#pd"); p.click("#pu"); p.click("#pw"); p.wait_for_timeout(150); assert len(p.query_selector_all(".fb .fs"))==576; p.click("#pw")
    p.screenshot(path=SHOTS+"fief-setup.png",full_page=True)
    p.click("#ready"); p.wait_for_timeout(500); assert st()["phase"]=="playing"
    turns=0
    for step in range(120):
        g=st()
        if g["phase"]!="playing" or g["turnNo"]>=4: break
        if g["turn"]!=0: p.wait_for_timeout(300); continue
        moved=len(g["used"])
        if moved>=2: p.click("#end"); p.wait_for_timeout(400); turns+=1; continue
        can=p.query_selector_all(".fs.can")
        if not can: p.click("#pw"); p.wait_for_timeout(200); continue
        can[step%len(can)].click(); p.wait_for_timeout(150)
        tg=p.query_selector_all(".fs.tgt,.fs.shoot")
        if tg: tg[-1].click(); p.wait_for_timeout(300)
        else: p.wait_for_timeout(100)
    g=st(); print("turns",turns,"turnNo",g["turnNo"],g["phase"],g["note"]); assert turns>=2 or g["phase"]=="done"
    p.screenshot(path=SHOTS+"fief-play.png"); t.screenshot(path=SHOTS+"fief-table.png")
    box=p.evaluate("(()=>{const b=document.querySelector('#board').getBoundingClientRect();return [b.right,b.bottom]})()"); assert box[0]<=375,box
    print("errors",errors); assert not errors
    b.close()
print("fief_test passed")
