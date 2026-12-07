"""Canasta: one person on a 375x667 phone plays hands against computers (draw, stage, meld, discard)."""
import functools, http.server, threading, pathlib
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w=375,h=667):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,760); t.fill("#code","cnt"); t.select_option("#pick","canasta"); t.click("#open"); t.select_option("[data-opt=cpus]","3")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","cnt"); p.click("#join"); p.wait_for_selector("#start"); p.click("#start")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-CNT')).game")
    p.wait_for_selector("#hand"); p.wait_for_timeout(300)
    def fits():
        r=p.evaluate("(()=>{const e=document.querySelector('#discard,#take');const b=e.getBoundingClientRect();return [b.bottom,document.documentElement.scrollWidth]})()"); assert r[0]<=667 and r[1]<=375,r
    turns=0; shot=False
    for step in range(200):
        g=st()
        if g["phase"]!="playing": break
        if g["turn"]==0 and g["stage"]=="draw" and p.evaluate("!!document.querySelector('#draw:not([disabled])')"):
            if not shot: fits(); p.screenshot(path=SHOTS+"cn-draw.png")
            n=g["n"]; p.click("#draw"); p.wait_for_function("(()=>{const d=document.querySelector('#discard');return !!d})()",timeout=6000)
        elif g["turn"]==0 and g["stage"]=="play" and p.evaluate("!!document.querySelector('#hand .cn')"):
            # select the first card, then discard it (a real player might meld; the engine tests cover melds)
            cards=p.locator("#hand .cn"); cards.nth(cards.count()-1).click()
            if not shot: fits(); p.screenshot(path=SHOTS+"cn-play.png"); shot=True
            n=g["n"]; p.click("#discard"); turns+=1
            p.wait_for_function("(()=>{const s=document.querySelector('#status');return !s||!/Meld, then/.test(s.textContent)})()",timeout=6000)
        p.wait_for_timeout(250)
    print("turns",turns,"phase",st()["phase"],"hands",st()["hands"],"errors",errors); assert turns>=3 and not errors
    t.screenshot(path=SHOTS+"cn-table.png")
