"""Feedback: a phone saves a note, the host receives it under the player's name, feedback.html lists, filters and copies it."""
import functools, http.server, threading, pathlib, os
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS=os.environ.get("SHOTS","/tmp/")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(permissions=["clipboard-read","clipboard-write"]); errors=[]
    def page(name,w=375,h=667):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name); return p
    t=page("table.html?net=mem",1024,800); t.fill("#code","fbk"); t.select_option("#pick","go"); t.click("#open")
    p=page("phone.html?net=mem"); p.fill("#name","Zed"); p.fill("#code","fbk"); p.click("#join"); p.wait_for_selector("#start")
    p.click("#fbfab"); p.click("[data-cat=confusing]"); p.fill("#fbtext","I could not find the Pass button"); p.click("#fbsave"); p.wait_for_timeout(1500)
    assert p.is_hidden("#fbbox")
    mine=p.evaluate("JSON.parse(localStorage.getItem('gt-feedback'))")
    # same browser context shares localStorage between tabs, so the host's copy lands in the same list: expect the phone's own note and the host's copy under the name
    assert any(n["text"]=="I could not find the Pass button" and n["cat"]=="confusing" and n["game"]=="go" for n in mine),mine
    assert any(n["who"]=="Zed" for n in mine),mine
    f=page("feedback.html"); f.wait_for_selector(".fnote"); assert f.locator(".fnote").count()>=1
    f.select_option("#fcat","bug"); assert f.locator(".fnote").count()==0; f.select_option("#fcat","")
    f.click("#fcopy"); f.wait_for_timeout(300); txt=f.evaluate("navigator.clipboard.readText()"); assert "Pass button" in txt and "Confusing" in txt,txt
    assert "mailto:" in f.get_attribute("#fmail","href")
    f.screenshot(path=SHOTS+"feedback.png")
    f.once("dialog",lambda d:d.accept()); f.click("#fclear"); f.wait_for_timeout(200); assert f.locator(".fnote").count()==0
    print("errors",errors); assert not errors
    b.close()
print("feedback_test passed")
