"""Hidden Army on the table: one person against the computer from a 375x667 phone: arrange (swap, random), ready, then move pieces; the tablet never shows a hidden rank."""
import functools, http.server, threading, pathlib, json, os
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
    t=page("table.html",1024,760); t.fill("#code","arm"); t.select_option("#pick","army"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","arm"); p.click("#join"); p.wait_for_selector("#start")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-ARM')).game")
    p.click("#start"); p.wait_for_selector("#ready")
    g=st(); assert g["phase"]=="setup" and g["ready"]==[False,True],g["ready"]
    k60,k61=g["board"][60]["k"],g["board"][61]["k"]
    p.click("#q60"); p.wait_for_timeout(150); p.click("#q61"); p.wait_for_timeout(400)
    g=st(); assert g["board"][60]["k"]==k61 and g["board"][61]["k"]==k60,"swap"
    p.click("#save"); p.wait_for_selector("#load"); saved=[st()["board"][i]["k"] for i in range(99,59,-1)]
    p.click("#shuffle"); p.wait_for_timeout(300); p.click("#load"); p.wait_for_timeout(300)
    assert [st()["board"][i]["k"] for i in range(99,59,-1)]==saved,"saved setup comes back"
    p.screenshot(path=SHOTS+"army-setup.png",full_page=True)
    p.click("#ready"); p.wait_for_timeout(500); assert st()["phase"]=="playing"
    # the shared screen shows no hidden ranks
    hidden=t.evaluate("[...document.querySelectorAll('.as.hid')].length"); assert hidden>=70,hidden
    labels=t.evaluate("[...document.querySelectorAll('.as.hid b')].length"); assert labels==0
    moves=0
    for step in range(200):
        g=st()
        if g["phase"]=="done" or g["moves"]>=12: break
        if g["turn"]!=0: p.wait_for_timeout(300); continue
        can=p.query_selector_all(".as.can")
        if not can: p.wait_for_timeout(250); continue
        can[step%len(can)].click(); p.wait_for_timeout(150)
        tg=p.query_selector_all(".as.tgt")
        if tg: tg[0].click()
        p.wait_for_timeout(350)
    g=st(); print("moves",g["moves"],g["phase"]); assert g["moves"]>=6
    p.screenshot(path=SHOTS+"army-play.png"); t.screenshot(path=SHOTS+"army-table.png")
    box=p.evaluate("(()=>{const b=document.querySelector('#board').getBoundingClientRect();return [b.right,b.bottom]})()"); assert box[0]<=375 and box[1]<=667,box
    print("errors",errors); assert not errors
    b.close()
print("army_test passed")
