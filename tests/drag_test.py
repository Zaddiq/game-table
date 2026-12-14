"""Drag racing garage: one person plus a computer car on a 375x667 phone: change parts, see the estimate move, lock in, read the time slip."""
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
    t=page("table.html",1024,900); t.fill("#code","drg"); t.select_option("#pick","drag"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","drg"); p.click("#join"); p.wait_for_selector("#start")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-DRG')).game")
    p.click("#start"); p.wait_for_selector("#testpass")
    assert p.query_selector("#est") is None,"the garage does not show the time"
    p.click("#testpass"); p.wait_for_selector("#tests"); e0=float(p.inner_text("#tests tr:nth-child(2) td:nth-child(4)")); assert 10<e0<30,e0
    p.screenshot(path=SHOTS+"drag-garage.png")
    p.click("#tab-body"); p.click("#p-body-roadster"); p.wait_for_timeout(400)
    p.click("#tab-engine"); p.wait_for_selector("#p-engine-v302")
    assert p.is_enabled("#p-engine-v302")
    p.click("#p-engine-v302"); p.wait_for_timeout(500)
    p.click("#testpass"); p.wait_for_timeout(300); e1=float(p.inner_text("#tests tr:nth-child(2) td:nth-child(4)")); assert e1<e0-0.5,(e0,e1)
    assert "Featherweight" in p.inner_text("#stats")
    p.click("#tab-tune"); p.wait_for_selector("#sh0"); s0=int(p.inner_text("#sh0")); p.click("#shp0"); p.wait_for_timeout(300); assert int(p.inner_text("#sh0"))==s0+250
    d0=p.inner_text("#drop0"); p.click("#shp0"); p.wait_for_timeout(300); assert p.inner_text("#drop0")!=d0,"landing rpm changes with the shift point"
    g0=float(p.inner_text("#gr0")); p.click("#grp0"); p.wait_for_timeout(300); assert float(p.inner_text("#gr0"))>g0,"lower gear"
    assert p.query_selector("#auto") is None
    p.click("#tab-axle"); p.click("button:has-text('4.10')"); p.wait_for_timeout(300)
    p.click("#tab-tires"); p.click("#p-tires-slick28"); p.wait_for_timeout(300)
    p.screenshot(path=SHOTS+"drag-parts.png")
    # the year gate: a later engine is greyed out in 1970 options
    assert p.is_disabled("#p-tires-dragrad"), "1995 tyres should be locked in 1970"
    # make it illegal: fwd body with a big engine shows a warning and blocks lock-in
    p.click("#tab-body"); p.click("#p-body-mini"); p.wait_for_timeout(300)
    assert p.is_disabled("#lock") and p.query_selector("#warn"), "fwd mini with the 302 should be refused"
    p.click("#p-body-roadster"); p.wait_for_timeout(300); assert p.is_enabled("#lock")
    p.click("#lock"); p.wait_for_selector("#race",timeout=20000); p.wait_for_timeout(3500)
    p.screenshot(path=SHOTS+"drag-race-mid.png"); t.screenshot(path=SHOTS+"drag-race-table.png")
    assert p.is_visible("#skiprace"); assert p.evaluate("getComputedStyle(document.querySelector('.dslipwrap')).opacity")=="0"
    p.click("#skiprace"); p.wait_for_selector("#again",timeout=5000); p.wait_for_timeout(600)
    assert p.evaluate("getComputedStyle(document.querySelector('.dslipwrap')).opacity")=="1"
    g=st(); assert g["phase"]=="done" and len(g["results"])==2,g["phase"]
    p.screenshot(path=SHOTS+"drag-slip.png"); t.screenshot(path=SHOTS+"drag-table.png")
    # bracket: one person plus two computers = semi-final then final
    p.click("#again"); p.wait_for_selector("#start"); t.select_option("select[data-opt=format]","1"); t.select_option("select[data-opt=cpus]","2"); p.wait_for_timeout(300)
    p.click("#start"); p.wait_for_selector("#lock"); p.click("#lock"); p.wait_for_selector("#roundname",timeout=30000)
    assert p.inner_text("#roundname")=="Round 1",p.inner_text("#roundname"); p.screenshot(path=SHOTS+"drag-bracket.png")
    g=st(); assert len(g["rounds"])==2 and g["rounds"][1]["name"]=="Final"
    assert all(len(r["results"])==2 for r in g["rounds"]),"two lanes only"
    p.wait_for_function("document.querySelector('#roundname').textContent==='Final'",timeout=40000)
    p.click("#skiprace"); p.wait_for_selector("#again"); p.wait_for_timeout(600); assert p.locator(".dslip").count()==2
    ets=[r["et"] for r in g["results"]]; assert ets==sorted(ets) and all(5<x<40 for x in ets),ets
    print("results",[(r["name"],r["et"]) for r in g["results"]]); print("errors",errors); assert not errors
    b.close()
print("drag_test passed")
