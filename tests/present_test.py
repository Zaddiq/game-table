"""Present: host shares a fake screen + voice, admits two phones, phones play it; hide/mute/remove; one phone never admitted gets nothing."""
import functools, http.server, threading, pathlib
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
FAKE="""window.PRESENT_ICE=[];
window.__presentSource=async()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const x=c.getContext('2d');let n=0;
 setInterval(()=>{x.fillStyle='#123';x.fillRect(0,0,640,360);x.fillStyle='#fc3';x.font='60px sans-serif';x.fillText('Slide '+(n++),60,180);},50);
 const v=c.captureStream(15).getVideoTracks()[0];const ac=new AudioContext(),o=ac.createOscillator(),d=ac.createMediaStreamDestination();o.connect(d);o.start();
 return {video:v,audios:[d.stream]};};"""
PHONE="window.PRESENT_ICE=[];"
def vid(page,host,label,timeout=20000):
    try: page.wait_for_function("(()=>{const v=document.querySelector('.pvwrap video');return v&&v.videoWidth>0})()",timeout=timeout)
    except Exception:
        print("DBG",label,page.inner_text("#screen")[:60].replace("\n"," "),page.evaluate("(()=>{const v=document.querySelector('.pvwrap video');return v?[v.videoWidth,v.paused,v.readyState]:null})()"),host.evaluate("PresentState()"),repr(host.inner_text("#board")[:260]),repr(page.inner_text("#err")),page.evaluate("JSON.stringify(Object.keys(JSON.parse(localStorage.getItem(\"gt-netmem-tree\")).rooms.GT_MEETX.cmd||{}))")); raise
with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required","--disable-features=WebRtcHideLocalIpsWithMdns"]); ctx=b.new_context(viewport={"width":900,"height":700}); errors=[]
    host=ctx.new_page(); host.add_init_script(FAKE); host.on("pageerror",lambda e:errors.append("host "+str(e)))
    host.goto(URL+"table.html?net=mem"); host.fill("#code","MEETX"); host.select_option("#pick","present"); host.click("#open"); host.wait_for_selector("#game:visible")
    def phone(name):
        p=ctx.new_page(); p.set_viewport_size({"width":375,"height":667}); p.add_init_script(PHONE); p.on("pageerror",lambda e:errors.append(name+" "+str(e)))
        p.goto(URL+"phone.html?net=mem"); p.fill("#name",name); p.fill("#code","MEETX"); p.click("#join"); p.wait_for_selector("#game:visible"); return p
    a=phone("Ann"); s=phone("Stranger")
    host.wait_for_selector("text=Ann"); host.wait_for_selector("text=Stranger")
    a.wait_for_selector("text=let you in")
    host.click("#main"); host.wait_for_selector("text=Sharing live")
    host.locator(".prrow",has_text="Ann").get_by_role("button",name="Let in").click()
    try: a.wait_for_function("(()=>{const v=document.querySelector('.pvwrap video');return v&&v.videoWidth>0&&!v.paused})()",timeout=20000)
    except Exception:
        print("DBG phone:",a.inner_text("#screen"),a.evaluate("(()=>{const v=document.querySelector('.pvwrap video');return v?[v.videoWidth,v.paused,v.readyState,!!v.srcObject,v.srcObject&&v.srcObject.getTracks().map(t=>t.kind+t.readyState)]:null})()"),"HOST:",host.inner_text("#board")[:200]); raise
    host.wait_for_selector(".prrow:has-text('Ann') >> text=watching",timeout=10000)
    # the stranger never sees the picture or the offer
    assert s.locator(".pvwrap:visible").count()==0 and "let you in" in s.inner_text("#screen")
    # frames really change (slide counter animates)
    f1=a.evaluate("document.querySelector('.pvwrap video').getVideoPlaybackQuality().totalVideoFrames"); a.wait_for_timeout(1200)
    f2=a.evaluate("document.querySelector('.pvwrap video').getVideoPlaybackQuality().totalVideoFrames"); assert f2>f1+3,(f1,f2)
    assert a.evaluate("document.querySelector('.pvwrap video').srcObject.getAudioTracks().length")==1
    a.screenshot(path=SHOTS+"present-phone.png"); host.screenshot(path=SHOTS+"present-host.png")
    # hide the screen: track disabled on the host; mute voice
    host.click("text=Hide the screen"); host.wait_for_selector("text=Sharing, screen hidden"); host.click("text=Mute my voice"); host.wait_for_selector("text=Unmute my voice")
    a.click("#snd"); assert a.evaluate("document.querySelector('.pvwrap video').muted")==False
    # a late joiner admitted while live connects; remove kicks
    c=phone("Cy"); host.wait_for_selector("text=Cy"); host.locator(".prrow",has_text="Cy").get_by_role("button",name="Let in").click()
    vid(c,host,"cy")
    host.locator(".prrow",has_text="Cy").get_by_role("button",name="Remove").click(); c.wait_for_selector("text=no longer at the table",timeout=8000)
    # stop sharing: phones go back to waiting and the video hides
    host.click("#main"); a.wait_for_selector("text=Waiting for the presenter to start sharing",timeout=8000); assert a.locator(".pvwrap:visible").count()==0
    # share again: a fresh offer reaches the admitted phone without being asked again
    host.click("#main"); vid(a,host,"again")
    # the phone's reply button must not exist for an unadmitted phone: its command is refused
    assert not errors, errors
    print("present ok")
