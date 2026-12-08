"""Manor Mystery: a person on a 375x667 phone plays against computers; private names editor works."""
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
    # the private names editor: set a name, see it in the game, nothing about it in the table's saved state
    ed=page("theme.html"); ed.fill("[data-k=rooms][data-i='0']","Test Hall"); ed.click("#save"); ed.wait_for_function("document.getElementById('msg').textContent.includes('Saved')")
    t=page("table.html",1024,760); t.fill("#code","mys"); t.select_option("#pick","mystery"); t.click("#open"); t.select_option("[data-opt=cpus]","2")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","mys"); p.click("#join"); p.wait_for_selector("#start"); p.wait_for_selector("#share"); p.screenshot(path=SHOTS+"my-wait.png"); p.click("#share"); p.wait_for_selector("#unshare")
    ed.click("#reset"); ed.wait_for_function("document.getElementById('msg').textContent.includes('restored')")   # this device forgets its names; the table still shares them
    p.wait_for_selector("#themenote"); assert "shared by Ann" in p.inner_text("#themenote"); assert "Test Hall" not in p.evaluate("localStorage.getItem('gt-theme-mystery')||''")
    p.click("#start")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-MYS')).game")
    p.wait_for_selector("#board"); assert "Test Hall" in p.inner_text("#board"); print("phone shows the shared name without keeping it")
    def fits(sel):
        r=p.evaluate("(s=>{const e=document.querySelector(s);const b=e.getBoundingClientRect();return [b.bottom,document.documentElement.scrollWidth]})(%r)"%sel); assert r[0]<=667 and r[1]<=375,r
    done_turns=0; shot=False
    for step in range(260):
        g=st()
        if g["phase"]!="playing": break
        mine=g["p"][0]["id"]
        if g["stage"]=="refute" and g["sug"] and g["sug"]["ask"]==0:
            p.click("[id^=show]"); p.wait_for_timeout(300); continue
        if g["turn"]==0:
            if g["stage"]=="roll" and p.evaluate("!!document.querySelector('#roll')"): p.click("#roll"); p.wait_for_selector("#rolled")
            elif g["stage"]=="move": p.click("#stay"); p.wait_for_selector("#sug,#end",timeout=5000)
            elif g["stage"]=="act":
                if not shot: p.click("[data-s='0']"); p.click("[data-w='6']"); fits("#sug"); p.screenshot(path=SHOTS+"my-act.png"); shot=True
                p.click("#end"); done_turns+=1
            elif g["stage"]=="act2": p.click("#end"); done_turns+=1
        p.wait_for_timeout(250)
    p.click("#tabnotes"); p.wait_for_selector("#notes"); p.screenshot(path=SHOTS+"my-notes.png")
    print("turns",done_turns,"errors",errors); assert done_turns>=2 and not errors
