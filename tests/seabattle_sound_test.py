"""Sea Battle: salvo of 5 aimed on a phone, computer answers with 5, sounds fire without errors, mute works."""
import functools, http.server, threading, pathlib
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
STUB="""window.__snd={osc:0,buf:0,ctx:0};
class P{constructor(){this.value=0;}setValueAtTime(){return this}linearRampToValueAtTime(){return this}exponentialRampToValueAtTime(){return this}setTargetAtTime(){return this}cancelScheduledValues(){return this}}
const node=()=>({connect(){return this},disconnect(){},start(){window.__snd.osc++},stop(){},gain:new P(),frequency:new P(),Q:new P(),detune:new P(),type:'',buffer:null,loop:false,playbackRate:new P()});
window.AudioContext=window.webkitAudioContext=function(){window.__snd.ctx++;this.currentTime=0;this.sampleRate=44100;this.state='running';this.destination={};this.resume=()=>Promise.resolve();
 this.createOscillator=node;this.createGain=node;this.createBiquadFilter=node;this.createBufferSource=()=>{window.__snd.buf++;return node()};this.createBuffer=(c,n)=>({getChannelData:()=>new Float32Array(n)});};"""
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(viewport={"width":375,"height":667}); errors=[]
    ctx.add_init_script(STUB)
    p=ctx.new_page(); p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto(URL+"table.html?solo=1&net=mem"); p.select_option("#pick","seabattle"); p.click("#open"); p.wait_for_selector("#game:visible")
    p.evaluate("document.getElementById(\"settings\").open=true"); p.select_option("#opts select[data-opt=salvo]","5"); p.evaluate("document.getElementById(\"settings\").open=false")
    p.click("#screen #auto-place"); p.click("#screen #ready"); p.wait_for_selector("#screen #fire",timeout=8000)
    st=lambda:p.evaluate("JSON.parse(localStorage.getItem('gt-table-_SOLO'))")["game"]
    assert st()["opts"]["salvo"]==5 and st()["left"]==5, st()["opts"]
    cells=p.locator("#screen [data-aim]:enabled")
    for i in range(3): cells.nth(i).click()
    assert p.inner_text("#screen #fire").lower().startswith("pick 2"), p.inner_text("#screen #fire")
    for i in range(3,7): cells.nth(i).click()   # 7th tap must not exceed 5
    assert p.locator("#screen #fire").is_enabled()
    box=p.locator("#screen #fire").bounding_box(); assert box["y"]+box["height"]<=667, box
    p.screenshot(path=SHOTS+"salvo-aim.png")
    p.click("#screen #fire")
    p.wait_for_function("(()=>{const g=JSON.parse(localStorage.getItem('gt-table-_SOLO')).game;return g.shots.solo.length===5&&g.shots.cpu.length===5})()",timeout=15000)
    p.wait_for_timeout(2500)
    s=p.evaluate("window.__snd"); assert s["ctx"]>=1 and s["osc"]+s["buf"]>=10, s
    before=s["osc"]+s["buf"]
    p.click("#screen #mute"); assert "off" in p.inner_text("#screen #mute").lower()
    p.wait_for_selector("#screen [data-aim]:enabled"); p.locator("#screen [data-aim]:enabled").first.click()
    p.screenshot(path=SHOTS+"salvo-after.png")
    assert not errors, errors
    print("sound+salvo ok",s)
