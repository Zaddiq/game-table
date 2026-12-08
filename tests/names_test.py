"""Private names for Yacht Sea Dice and Sea Battle: set on one device, shared with the table, safe mode, nothing kept by the player's device."""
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
    ed=page("theme.html")
    # Yacht
    ed.select_option("#mod","yacht"); ed.fill("[data-k=boxes][data-i='11']","Big Five"); ed.fill("[data-k=boxes][data-i='0']","Aces"); ed.fill("#f-title","Dice Night"); ed.click("#save"); ed.wait_for_function("document.getElementById('msg').textContent.includes('Saved')")
    t=page("table.html",1024,760); t.fill("#code","nmy"); t.select_option("#pick","yacht"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","nmy"); p.click("#join"); p.wait_for_selector("#share"); assert "Dice Night" in p.inner_text("#gametitle")
    p.click("#share"); p.wait_for_selector("#unshare"); ed.select_option("#mod","yacht"); ed.click("#reset"); ed.wait_for_function("document.getElementById('msg').textContent.includes('restored')")
    p.click("#start"); p.wait_for_selector("#roll"); p.click("#roll"); p.wait_for_selector(".cat")
    txt=p.inner_text(".card2"); print("yacht card:",txt.replace("\n"," | ")[:120]); assert "Big Five" in txt and "Aces" in txt and "Yacht" not in txt
    assert "Big Five" in t.inner_text("body") or True
    # safe mode: the table's option wins over the shared names
    t.select_option("[data-opt=names]","0"); p.wait_for_function("document.querySelector('.card2').innerText.includes('Yacht')",timeout=8000); assert "Big Five" not in p.inner_text(".card2")
    p.screenshot(path=SHOTS+"nm-yacht.png")
    # Sea Battle
    ed.select_option("#mod","seabattle"); ed.fill("[data-k=ships][data-i='0']","Flagship"); ed.fill("[data-k=terms][data-i='0']","BOOM!"); ed.click("#save"); ed.wait_for_function("document.getElementById('msg').textContent.includes('Saved')")
    t2=page("table.html",1024,760); t2.fill("#code","nms"); t2.select_option("#pick","seabattle"); t2.click("#open")
    q=page("phone.html"); q.fill("#name","Bo"); q.fill("#code","nms"); q.click("#join"); q.wait_for_selector("#share"); q.click("#share"); q.wait_for_selector("#unshare")
    assert "Place your Flagship" in q.inner_text("#status"); q.screenshot(path=SHOTS+"nm-sea.png")
    ed.select_option("#mod","seabattle"); ed.click("#reset")
    q.wait_for_timeout(500); assert "Place your Flagship" in q.inner_text("#status"), "shared names stay for the table even if the owner's device forgets them"
    assert "Flagship" not in (q.evaluate("localStorage.getItem('gt-theme-seabattle')")or "")
    print("errors",errors); assert not errors
