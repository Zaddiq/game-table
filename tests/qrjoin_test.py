"""The join QR code on the table page: decode it from a screenshot, open what it says, and the table name is already typed in."""
import functools, http.server, threading, pathlib, cv2
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    for size,tab in [((375,667),"QRTAB7"),((1024,768),"QRTAB8")]:
        h=ctx.new_page(); h.set_viewport_size({"width":size[0],"height":size[1]}); h.on("pageerror",lambda e:errors.append(str(e)))
        h.goto(URL+"table.html?net=mem"); h.fill("#code",tab); h.select_option("#pick","war"); h.click("#open"); h.wait_for_selector("#game:visible")
        assert h.is_visible("#qrmini"); import base64,numpy as np
        raw=base64.b64decode(h.evaluate("document.getElementById('qrsmall').toDataURL().split(',')[1]")); im=cv2.imdecode(np.frombuffer(raw,np.uint8),cv2.IMREAD_COLOR)
        mini,_,_=cv2.QRCodeDetector().detectAndDecode(im); assert mini.endswith("phone.html?code="+tab+"&net=mem"),mini
        h.screenshot(path=SHOTS+f"qr-main-{size[0]}.png")
        h.click("#qrmini")
        h.wait_for_selector("#qrbig:visible",timeout=5000)
        box=h.locator(".qrcard").bounding_box(); assert box["x"]>=0 and box["y"]>=0 and box["x"]+box["width"]<=size[0] and box["y"]+box["height"]<=size[1],box
        path=SHOTS+f"qr-{size[0]}.png"; h.locator("#qrcanvas").screenshot(path=path)
        got,_,_=cv2.QRCodeDetector().detectAndDecode(cv2.imread(path)); print(size,got)
        assert got.endswith("phone.html?code="+tab+"&net=mem"),got
        h.screenshot(path=SHOTS+f"qr-page-{size[0]}.png")
        h.click("#qrclose"); assert h.is_hidden("#qrbig"); h.close()
    p=ctx.new_page(); p.goto(got); assert p.input_value("#code")=="QRTAB8"; assert p.evaluate("document.activeElement.id")=="name"
    # Menu buttons: phone and host both land on the menu page
    for who in ("phone.html?net=mem","table.html?net=mem"):
        m=ctx.new_page(); m.goto(URL+who); m.click("#menulink" if "table" in who else "a:has-text('Menu')"); m.wait_for_url("**/index.html*"); m.close()
    h2=ctx.new_page(); h2.goto(URL+"table.html?net=mem"); h2.fill("#code","MENU77"); h2.select_option("#pick","war"); h2.click("#open"); h2.wait_for_selector("#game:visible")
    h2.on("dialog",lambda d:d.accept()); h2.click("#tomenu"); h2.wait_for_url("**/index.html*")
    ph=ctx.new_page(); ph.goto(URL+"phone.html?net=mem&code=NOPE12"); 
    # solo has no code to show
    s=ctx.new_page(); s.goto(URL+"table.html?solo=1&net=mem"); assert s.is_hidden("#showqr")
    assert not errors,errors; print("qr join ok")
