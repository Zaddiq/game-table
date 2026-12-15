"""Tile Words on two phones and a table: tap tiles onto the board, the preview and refusals, play passes the turn, a pass-out ends the game."""
import functools, http.server, threading, pathlib, os
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS=os.environ.get("SHOTS","/tmp/")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w=375,h=800):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,900); t.fill("#code","wrd"); t.select_option("#pick","tiles"); t.click("#open")
    a=page("phone.html"); a.fill("#name","Ann"); a.fill("#code","wrd"); a.click("#join"); a.wait_for_selector("#start")
    c=page("phone.html"); c.fill("#name","Bob"); c.fill("#code","wrd"); c.click("#join"); c.wait_for_timeout(600)
    t.select_option("select[data-opt=check]","0"); a.wait_for_timeout(500)   # free play, so any letters make a word
    a.click("#start"); a.wait_for_selector("#rack",timeout=20000); c.wait_for_selector("#rack",timeout=20000); a.wait_for_timeout(500)
    assert a.locator("#rack button").count()==7 and a.locator(".wboard .wc").count()==225
    first,second=(a,c) if "Your turn" in a.inner_text("#status") else (c,a)
    assert first.query_selector("#play") is not None and second.query_selector("#play") is None,"only the player up gets Play"
    def put(ph,i,r,cc):
        ph.click(f"#r{i}")
        if ph.query_selector(f"[data-cell='{r},{cc}']") is None: raise Exception("no cell")
        ph.click(f"[data-cell='{r},{cc}']")
        if ph.query_selector("[data-letter='E']"): ph.click("[data-letter='E']")     # a blank asks which letter
    # off the centre: the preview refuses, Play stays off; recall clears the board
    put(first,0,3,3); put(first,1,3,4); assert first.is_disabled("#play") and "centre" in first.inner_text("#pre"),first.inner_text("#pre")
    first.click("#recall"); assert first.query_selector(".pendc") is None
    put(first,0,7,7); put(first,1,7,8); first.screenshot(path=SHOTS+"words-mid.png")
    assert first.is_enabled("#play"),first.inner_text("#pre"); first.click("#play"); first.wait_for_timeout(800)
    second.wait_for_timeout(500); assert "Your turn" in second.inner_text("#status")
    assert "for" in t.inner_text(".wlog"),t.inner_text(".wlog")
    assert t.locator("#wordboard .wt").count()==2,"two tiles are on the table board"
    # zoom toggles a larger scrollable board
    second.click("#zoom"); assert second.evaluate("document.querySelector('.wboard').classList.contains('zoom')"); second.click("#zoom")
    # swap flow: pick two tiles, swap, the turn passes
    second.click("#swapbtn"); second.click("#r0"); second.click("#r1"); second.click("#doswap"); second.wait_for_timeout(700); assert "Your turn" in first.inner_text("#status")
    # pass out: two passes each ends the game; a winner is shown
    order=[first,second]
    for i in range(4):
        ph=order[i%2] if i>0 else first; ph=first if i%2==0 else second
        if a.query_selector('#winner'): break
        ph.wait_for_selector("#pass"); ph.once("dialog",lambda d:d.accept()); ph.click("#pass"); ph.wait_for_timeout(600)
    a.wait_for_selector("#winner",timeout=8000); t.wait_for_selector("#winner"); print("winner:",a.inner_text("#winner"))
    t.screenshot(path=SHOTS+"words-table.png"); a.screenshot(path=SHOTS+"words-end.png")
    print("errors",errors); assert not errors
    b.close()
print("words_test passed")
