"""Pioneer Wagon on a phone: outfit the wagon, travel, face the first river, and see the table screen."""
import functools, http.server, threading, pathlib, os
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS=os.environ.get("SHOTS","/tmp/")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w=375,h=800,fixed=False):
        p=ctx.new_page(); 
        if fixed: p.add_init_script("Math.random=()=>0.5")
        p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,900,fixed=True); t.fill("#code","wag"); t.select_option("#pick","trail"); t.click("#open")
    a=page("phone.html",320,640); a.fill("#name","Ann"); a.fill("#code","wag"); a.click("#join"); a.wait_for_selector("#start",timeout=20000)
    a.click("#start"); a.wait_for_selector("#shop",timeout=20000)
    def buy(item_idx,times):
        for _ in range(times):
            a.locator("#shop .tr").nth(item_idx).locator("button").nth(1).click(); a.wait_for_timeout(250)
    assert a.locator("#ready[disabled]").count()==1, "cannot leave with nothing"
    buy(0,6); buy(1,9); buy(2,4); buy(3,2); buy(4,2); buy(5,2)
    a.screenshot(path=SHOTS+"trail-shop.png"); assert a.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), "shop fits a 320px screen"
    assert "Food 900 lb" in a.inner_text("#supplies"), a.inner_text("#supplies")
    a.click("#ready"); a.wait_for_selector("#go",timeout=10000)
    a.click("#hunt"); a.wait_for_selector("#hgrid"); assert a.locator(".hc").count()==16
    a.screenshot(path=SHOTS+"trail-hunt.png"); assert a.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), "hunt fits 320px"
    for _ in range(3):
        a.locator(".hc").nth(0).click(); a.wait_for_timeout(300)
    assert "Shots left: 5" in a.inner_text("body")
    a.click("#stophunt"); a.wait_for_selector("#go"); assert a.locator("#huntdone").count()==1; assert a.locator("#hunt").count()==0, "once a turn"
    a.click("#go"); a.wait_for_function("document.querySelector('#status').textContent.includes('Day 14')",timeout=10000)
    # the first turn ends at the first river
    assert a.locator(".tcross").count()==1, "river choices show"
    a.click("#fish"); a.wait_for_selector("#hgrid.fish"); assert a.locator(".hc").count()==9
    a.screenshot(path=SHOTS+"trail-fish.png"); a.locator(".hc").nth(4).click(); a.wait_for_timeout(300); assert "Casts left: 5" in a.inner_text("body")
    a.click("#stophunt"); a.wait_for_selector("#go"); assert a.locator("#fish").count()==0
    a.click("button[data-cross=ferry]"); assert a.locator("button.sel[data-cross=ferry]").count()==1
    a.screenshot(path=SHOTS+"trail-river.png"); assert a.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), "river fits 320px"
    a.click("#go"); a.wait_for_function("document.querySelector('#status').textContent.includes('Day 28')",timeout=10000)
    assert a.locator(".tcross").count()==0
    a.click("button[data-pace=rest]"); a.click("button[data-rations=half]"); assert a.locator("button.sel[data-pace=rest]").count()==1
    a.click("#helpbtn"); assert a.locator("#help li").count()>=4
    a.screenshot(path=SHOTS+"trail-phone.png"); t.screenshot(path=SHOTS+"trail-table.png")
    assert "Day 28" in t.inner_text("body")
    print("errors",errors); assert not errors
    b.close()
print("trail_test passed")
