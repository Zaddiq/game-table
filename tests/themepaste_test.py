"""theme.html: paste a names file as text, see it applied, and show names as text."""
import http.server, threading, functools, pathlib, json
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page(); p.set_viewport_size({"width":375,"height":667}); errors=[]; p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto(URL+"theme.html"); names=p.evaluate("(()=>{const d=Theme.defs.drag.lists; const o={title:'Drag Racing'}; for(const l of d) o[l.key]=l.defaults.slice(); o.bodies[0]='Lotus Elan'; return {gtThemes:1,modules:{drag:o}}})()")
    p.click("#loadpaste"); assert "first" in p.inner_text("#msg")
    p.fill("#paste",json.dumps(names)); p.click("#loadpaste"); assert p.inner_text("#msg")=="Names loaded.",p.inner_text("#msg")
    p.select_option("#mod","drag"); assert p.input_value("input[data-k=bodies][data-i='0']")=="Lotus Elan"
    p.fill("#paste","not json"); p.click("#loadpaste"); assert "not valid" in p.inner_text("#msg")
    p.click("#showtext"); assert "Lotus Elan" in p.input_value("#paste")
    p.screenshot(path="/tmp/themepaste.png"); b.close()
print("errors",errors); assert not errors; print("themepaste_test passed")
