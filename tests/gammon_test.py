"""Backgammon on the table: one person against the computer from a 375x667 phone: roll, move checkers by tapping, undo, done, double/take."""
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
    t=page("table.html",1024,900); t.fill("#code","bgm"); t.select_option("#pick","gammon"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","bgm"); p.click("#join"); p.wait_for_selector("#start")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-BGM')).game")
    p.click("#start"); p.wait_for_timeout(500)
    turns=0; undone=False; shot=False
    for step in range(300):
        g=st()
        if g["phase"]!="playing" or turns>=4: break
        me_turn=g["turn"]==0 and g["offer"] is None
        if g["offer"] is not None and g["offer"]==1: p.click("#take"); p.wait_for_timeout(300); continue
        if not me_turn: p.wait_for_timeout(300); continue
        if g["stage"]=="roll": p.click("#roll"); p.wait_for_timeout(300); continue
        if p.query_selector("#done"):
            if not shot: p.screenshot(path=SHOTS+"gammon-play.png"); shot=True
            p.click("#done"); p.wait_for_timeout(300); turns+=1; continue
        can=p.query_selector_all(".bgb .can")
        if not can: p.wait_for_timeout(200); continue
        can[0].click(); p.wait_for_timeout(120); tg=p.query_selector_all(".bgb .tgt"); assert tg,"targets shown"; tg[0].click(); p.wait_for_timeout(250)
        if not undone and p.query_selector("#undo"): p.click("#undo"); p.wait_for_timeout(250); assert st()["done"]==[]; undone=True
    g=st(); print("turns",turns,g["phase"],g["note"]); assert turns>=3 or g["phase"]=="done"
    t.screenshot(path=SHOTS+"gammon-table.png")
    box=p.evaluate("(()=>{const b=document.querySelector('#board').getBoundingClientRect();return [b.right,b.bottom]})()"); assert box[0]<=375,box
    print("errors",errors); assert not errors
    b.close()
print("gammon_test passed")
