"""Drag racing season: shop (buy, fit, sell), a race against the ladder, try again, odd jobs; then a match race between two season cars with a stake."""
import functools, http.server, threading, pathlib, os, json
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS=os.environ.get("SHOTS","/tmp/")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
def money(t): return int(t.replace("$","").replace(",",""))
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w=375,h=667):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,900); t.fill("#code","sea"); t.select_option("#pick","drag"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","sea"); p.click("#join"); p.wait_for_selector("#start")
    t.select_option("select[data-opt=mode]","1"); t.select_option("select[data-opt=year]","1970"); p.wait_for_timeout(400)
    assert "Start the season" in p.inner_text("#start")
    p.click("#start"); p.wait_for_selector("#cash",timeout=60000)
    assert money(p.inner_text("#cash"))==2500
    p.screenshot(path=SHOTS+"season-garage.png")
    p.click("#tab-cam"); p.click("#p-cams-hot"); p.wait_for_timeout(500)
    cash1=money(p.inner_text("#cash")); assert cash1<2500,cash1
    p.click("#testpass"); p.wait_for_selector("#tests"); assert money(p.inner_text("#cash"))==cash1-20,"a test pass costs $20 in season"
    assert p.is_disabled("#p-cams-hot") and "On car" in p.inner_text("#p-cams-hot")
    p.click("#p-cams-mild"); p.wait_for_timeout(400); cash2=money(p.inner_text("#cash"))   # buy and fit the mild cam, so the hot one is a spare
    p.click("#s-cams-hot"); p.wait_for_timeout(400); assert money(p.inner_text("#cash"))>cash2,"selling a spare part pays cash"
    assert p.query_selector("#s-cams-mild") is None, "the fitted part cannot be sold"
    p.screenshot(path=SHOTS+"season-shop.png")
    c=json.loads(t.evaluate("localStorage.getItem('gt-drag-careers')"))["ann"]; assert "hot" not in c["owned"]["cams"] and c["build"]["cam"]=="mild"
    # race, lose or win, the car is kept
    p.click("#race"); p.wait_for_selector("#skiprace",timeout=30000); t.screenshot(path=SHOTS+"season-table.png"); p.click("#skiprace"); p.wait_for_selector("#outcome"); p.wait_for_timeout(600); out=p.inner_text("#outcome"); print("race:",out)
    p.click("#back"); p.wait_for_selector("#race"); c=json.loads(t.evaluate("localStorage.getItem('gt-drag-careers')"))["ann"]
    assert c["build"]["cam"]=="mild" and c["wins"]+c["losses"]==1
    assert (c["week"]==2)==(c["wins"]==1)
    # broke: the odd-jobs way out
    t.evaluate("(()=>{const k='gt-table-SEA',g=JSON.parse(localStorage.getItem(k)); g.game.ps[0].c.cash=10; localStorage.setItem(k,JSON.stringify(g));})()")
    p.reload(); p.fill("#name","Ann"); p.fill("#code","sea"); p.click("#join"); p.wait_for_timeout(1500)
    if p.query_selector("#jobs"): p.click("#jobs"); p.wait_for_timeout(400); assert money(p.inner_text("#cash"))>=100
    print("errors",errors); assert not errors
    # match race between season cars: two people, a $100 stake
    t2=page("table.html",1024,900); t2.fill("#code","mat"); t2.select_option("#pick","drag"); t2.click("#open")
    pa=page("phone.html"); pa.fill("#name","Ann"); pa.fill("#code","mat"); pa.click("#join"); pa.wait_for_selector("#start")
    t2.select_option("select[data-opt=mode]","2"); t2.select_option("select[data-opt=stake]","100"); pa.wait_for_timeout(400)
    pa.click("#start"); pa.wait_for_timeout(600); assert "at least two" in pa.inner_text("#note")
    pb=page("phone.html"); pb.fill("#name","Bob"); pb.fill("#code","mat"); pb.click("#join"); pb.wait_for_timeout(800)
    pa.click("#start"); pa.wait_for_selector("#race",timeout=60000); pa.click("#skiprace"); pa.wait_for_selector("#stakenote",timeout=5000); pa.wait_for_timeout(700)
    note=pa.inner_text("#stakenote"); print(note); assert "$100" in note
    allc=json.loads(t2.evaluate("localStorage.getItem('gt-drag-careers')")); assert allc["bob"]["cash"]!=allc["ann"]["cash"]
    pa.screenshot(path=SHOTS+"season-match.png")
    print("errors",errors); assert not errors
    b.close()
print("dragseason_test passed")
