"""Realmwar on the table: one person with two computers from a 375x667 phone: place armies, reinforce, attack, occupy, fortify/end turn."""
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
    t=page("table.html",1100,900); t.fill("#code","rlm"); t.select_option("#pick","realm"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","rlm"); p.click("#join"); p.wait_for_selector("#start")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-RLM')).game")
    p.click("#start"); p.wait_for_timeout(500)
    for k in range(200):
        g=st()
        if g["phase"]=="playing" and g["turn"]==0: break
        if g["phase"]=="place" and g["turn"]==0:
            p.click("#amtall") if p.query_selector("#amtall") else None; p.wait_for_timeout(100)
            c=p.query_selector_all(".rt.can")
            if c: c[0].click()
        p.wait_for_timeout(250)
    assert st()["phase"]=="playing",st()["phase"]; p.screenshot(path=SHOTS+"realm-play.png")
    # reinforce
    while st()["stage"]=="reinforce" and st()["turn"]==0:
        c=p.query_selector_all(".rt.can"); c[0].click(); p.wait_for_timeout(250)
    assert st()["stage"]=="attack"
    # attack from the biggest border land
    did=False
    for f in p.query_selector_all(".rt.can"):
        f.click(); p.wait_for_timeout(150); tg=p.query_selector_all(".rt.tgt")
        if tg:
            tg[0].click(); p.wait_for_timeout(150); p.click("#blitz"); p.wait_for_timeout(500); did=True; break
    assert did
    if st()["conq"]:
        print("OCC",p.inner_html("#game .row")[:300] if p.query_selector("#game .row") else "norow",st()["armies"][st()["conq"]["from"]]); p.click("#occ0"); p.wait_for_timeout(1500); print("AFTER",st()["conq"],st()["n"],p.inner_text("#status"))
    p.screenshot(path=SHOTS+"realm-attack.png")
    print("STATE",st()["stage"],st()["turn"],st()["conq"],p.inner_text("#status")); p.click("#endattack"); p.wait_for_timeout(300); assert st()["stage"]=="fortify"
    p.click("#end"); p.wait_for_timeout(500)
    for k in range(60):
        g=st()
        if g["turn"]==0 or g["phase"]=="done": break
        p.wait_for_timeout(300)
    print("round",st()["round"],"turn",st()["turn"],st()["phase"])
    t.screenshot(path=SHOTS+"realm-table.png")
    box=p.evaluate("(()=>{const b=document.querySelector('#board').getBoundingClientRect();return [b.right,b.bottom]})()"); assert box[0]<=375,box
    print("errors",errors); assert not errors
    b.close()
print("realm_test passed")
