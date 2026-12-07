"""Tank Duel: a person on a 375x667 phone aims, fires, shops, and the computer answers."""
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
    t=page("table.html",1024,760); t.fill("#code","tnk"); t.select_option("#pick","tanks"); t.click("#open"); t.select_option("[data-opt=rounds]","3")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","tnk"); p.click("#join"); p.wait_for_selector("#start")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-TNK')).game")
    p.click("#start"); p.wait_for_selector("#buy-big")
    p.screenshot(path=SHOTS+"tk-shop.png"); p.click("#buy-big"); p.wait_for_function("document.querySelector('#cash').textContent.includes('$2500')"); p.click("#ready")
    p.wait_for_selector("#field"); p.wait_for_timeout(500)
    def fits():
        box=p.evaluate("(()=>{const b=document.querySelector('#fire');const r=b.getBoundingClientRect();return [r.right,r.bottom,document.documentElement.scrollWidth]})()"); assert box[0]<=375 and box[1]<=667 and box[2]<=375,box
    shots=0; fired=False
    for step in range(120):
        g=st()
        if g["phase"]=="shop" or shots>=4: break
        if g["turn"]==0 and p.evaluate("!!document.querySelector('#fire:not([disabled])')"):
            if not fired: fits(); p.click("#anglep5"); p.click("#powerm5"); p.wait_for_function("document.querySelector('#anglev').textContent!=='%s'"%g["t"][0]["angle"]); p.screenshot(path=SHOTS+"tk-aim.png"); fired=True
            n=g["shotN"]; p.click("#wp-big" if g["t"][0]["ammo"]["big"] else "#fire") if False else None
            p.click("#fire"); shots+=1; p.wait_for_function("(()=>{const f=document.querySelector('#fire');return !f||f.disabled})()",timeout=5000)
            if shots==1: p.wait_for_timeout(700); p.screenshot(path=SHOTS+"tk-boom.png")
        p.wait_for_timeout(300)
    print("shots",shots,"phase",st()["phase"],"round",st()["round"],"errors",errors)
    assert fired and shots>=1 and not errors
    assert t.evaluate("!!document.querySelector('canvas.tk')") or st()["phase"]!="aim"
    t.screenshot(path=SHOTS+"tk-table.png")
