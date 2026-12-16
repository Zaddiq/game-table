"""Every game has a How to play (its own, or the one in help.js), and the phone button opens and closes it."""
import functools, http.server, threading, pathlib, re, json, os
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
own={"bluff","army","fief"}
ids=re.findall(r'\{id:"([a-z0-9]+)",name:"[^"]*"\}',(ROOT/"packs.js").read_text().split("games:")[1] and " ".join(re.findall(r'games:\[(.*?)\]\}',(ROOT/"packs.js").read_text(),re.S)))
helptxt=(ROOT/"help.js").read_text()
missing=[i for i in ids if i not in own and not re.search(r'^'+i+r':\[',helptxt,re.M)]
print(len(ids),"games; missing help:",missing); assert not missing
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=str(ROOT))); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w=375,h=800):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    for n,game in enumerate(["war","blackjack"]):
        code="hlp"+str(n)
        t=page("table.html",1024,900); t.fill("#code",code); t.select_option("#pick",game); t.click("#open")
        a=page("phone.html"); a.fill("#name","Ann"); a.fill("#code",code); a.click("#join"); a.wait_for_selector("#helpbtn",timeout=20000)
        assert a.locator("#help").count()==0
        a.click("#helpbtn"); assert a.locator("#help li").count()>=2; a.wait_for_timeout(1500); assert a.locator("#help").count()==1
        a.click("#helpbtn"); assert a.locator("#help").count()==0
        a.screenshot(path=os.environ.get("SHOTS","/tmp/")+"help-"+game+".png")
    print("errors",errors); assert not errors
    b.close()
print("help_test passed")
