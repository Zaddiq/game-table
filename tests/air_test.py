"""Aces Over Europe: two phones fly a fight (cockpit view, tailing order, 320px fit), then one phone against the computer; and the table map."""
import functools, http.server, threading, pathlib, os
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS=os.environ.get("SHOTS","/tmp/")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
FIT="document.documentElement.scrollWidth<=document.documentElement.clientWidth"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w,h):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,900); t.fill("#code","ace"); t.select_option("#pick","aces"); t.click("#open")
    a=page("phone.html",320,700); a.fill("#name","Ann"); a.fill("#code","ace"); a.click("#join")
    c=page("phone.html",320,700); c.fill("#name","Bo"); c.fill("#code","ace"); c.click("#join")
    a.wait_for_selector("#start",timeout=20000); a.click("#start"); a.wait_for_selector("#cockpit",timeout=20000); c.wait_for_selector("#cockpit",timeout=20000)
    assert a.is_disabled("#fly") and a.locator(".mv").count()==14
    assert a.evaluate(FIT) and c.evaluate(FIT)
    a.click("#m_c_s"); a.wait_for_timeout(100); assert not a.is_disabled("#fly"); a.screenshot(path=SHOTS+"air-phone.png"); a.click("#fly")
    a.wait_for_function("document.querySelector('#status').textContent.includes('Locked in')",timeout=5000)
    assert c.locator("#m_c_s:not([disabled])").count()==1, "the other pilot can still choose"
    c.click("#m_c_s"); c.click("#fly")
    a.wait_for_function("document.querySelector('#status').textContent.includes('Choose')||document.querySelector('#status').textContent.includes('TAIL')",timeout=8000)
    assert a.locator(".pgmid").count()==1 and a.locator(".pgres").count()==1, "middle page and final page after the first turn"
    a.locator(".pgstack").screenshot(path=SHOTS+"air-mid.png"); a.wait_for_timeout(1900); a.locator(".pgstack").screenshot(path=SHOTS+"air-final.png"); a.wait_for_timeout(2600); a.locator(".pgstack").screenshot(path=SHOTS+"air-quiet.png")
    t.screenshot(path=SHOTS+"air-table.png"); assert t.locator("#airmap").count()==1
    for _ in range(30):
        done=False
        for p in (a,c):
            if p.locator("#news").count(): done=True; break
            if p.locator(".mv:not([disabled])").count():
                p.locator(".mv:not([disabled])").nth(4).click(); p.click("#fly")
                try: p.wait_for_function("document.querySelectorAll('.mv:not([disabled])').length==0||document.querySelector('#news')",timeout=4000)
                except Exception: pass
        if done: break
    assert a.evaluate(FIT) and c.evaluate(FIT)
    # one phone against the computer
    t2=page("table.html",1024,900); t2.fill("#code","cpu"); t2.select_option("#pick","aces"); t2.click("#open")
    d=page("phone.html",320,700); d.fill("#name","Cy"); d.fill("#code","cpu"); d.click("#join"); d.wait_for_selector("#start",timeout=20000); d.click("#start"); d.wait_for_selector("#cockpit",timeout=20000)
    for _ in range(12):
        if d.locator("#news").count(): break
        d.wait_for_function("document.querySelectorAll('.mv:not([disabled])').length>0||document.querySelector('#news')",timeout=10000)
        if d.locator("#news").count(): break
        d.locator(".mv:not([disabled])").nth(4).click(); d.click("#fly"); d.wait_for_timeout(200)
    assert d.evaluate(FIT)
    assert not errors, errors
print("air browser ok")
