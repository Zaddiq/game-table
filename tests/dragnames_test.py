"""Drag racing private names: real car and engine names show on this device only; the saved game keeps the generic ones."""
import http.server, threading, functools, pathlib, subprocess
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent)
# the defaults in theme.js must match the catalogue, in order
out=subprocess.check_output(["node","-e","globalThis.window=undefined;require('./packs/racing/drag.js');require('./packs/roadtrip/theme.js');const C=Games.drag.CAT;console.log(JSON.stringify(Theme.defs.drag.lists.map(l=>l.defaults.join('|')===C[l.key].map(x=>x.name).join('|'))))"],cwd=ROOT,text=True)
assert out.strip()=="["+",".join(["true"]*8)+"]",out
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w=375,h=667):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,900); t.fill("#code","drn"); t.select_option("#pick","drag"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","drn"); p.click("#join"); p.wait_for_selector("#start")
    names=p.evaluate("(()=>{const d=Theme.defs.drag; const th={title:'Drag Racing',bodies:d.lists[0].defaults.slice(),engines:d.lists[1].defaults.slice()}; th.bodies[0]='Lotus Elan'; th.engines[Theme.defs.drag.lists[1].defaults.indexOf('302 V8, high-winder')]='Boss 302'; th.intakes=Theme.defs.drag.lists[3].defaults.slice(); th.intakes[1]='Holley 4150 four-barrel'; localStorage.setItem('gt-theme-drag',JSON.stringify(th)); return th.engines.indexOf('Boss 302')})()")
    assert names>=0
    p.click("#start"); p.wait_for_selector("#testpass"); p.click("#tab-body"); p.click("#p-body-roadster"); p.click("#tab-engine"); p.click("#p-engine-v302"); p.wait_for_timeout(500)
    txt=p.inner_text("#screen"); assert "Lotus Elan" in txt and "Boss 302" in txt,txt[:300]
    assert "Featherweight roadster" not in txt
    p.click("#tab-intake"); p.wait_for_selector("#p-intake-perf"); assert "Holley 4150" in p.inner_text("#p-intake-perf"),"intake renamed"
    raw=t.evaluate("localStorage.getItem('gt-table-DRN')"); assert "Lotus" not in raw and "Boss" not in raw,"saved game stays generic"
    p.click("#lock"); p.wait_for_selector("#skiprace",timeout=20000); p.click("#skiprace"); p.wait_for_selector("#again"); p.wait_for_timeout(600)
    assert "Lotus Elan" in p.inner_text("#slip"),"slip uses the real names"
    b.close()
print("errors",errors); assert not errors; print("dragnames_test passed")
