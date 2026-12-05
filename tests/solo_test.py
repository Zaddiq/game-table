"""Playing alone: every game, with the browser offline once it is open."""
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
    def page(name,w=390,h=780):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    def solo(game):
        ctx.set_offline(False)
        p=page("index.html",375,667); p.goto(URL+"table.html?solo=1"); assert p.is_hidden("#code") and p.is_hidden("#name")
        p.select_option("#pick",game); p.click("#open"); p.wait_for_selector("#game:visible"); p.wait_for_selector("#screen button"); ctx.set_offline(True); return p
    def st(p): return p.evaluate("JSON.parse(localStorage.getItem('gt-table-_SOLO'))")
    p=solo("blackjack"); p.click("#screen .chip.c5"); p.click("#main"); 
    for _ in range(5):
        if p.locator("#screen #stand:enabled").count(): p.click("#screen #stand")
    assert st(p)["game"]["phase"]=="over"; p.close()
    p=solo("craps")
    for _ in range(3): p.click("#screen .chip.c5")
    p.click("#screen #z-pass"); p.click("#screen #roll"); assert st(p)["game"]["n"]>=1; p.close()
    p=solo("yacht"); p.click("#screen #start")
    for _ in range(13): p.click("#screen #roll"); p.locator("#screen .cat.may:enabled").first.click(); p.click("#screen #score")
    assert st(p)["game"]["phase"]=="over"; p.close()
    p=solo("seabattle"); p.click("#screen #auto-place"); p.click("#screen #ready")
    p.wait_for_selector("#screen #fire",timeout=8000)
    for i in range(6):
        p.wait_for_selector("#screen [data-aim]:enabled",timeout=8000); p.locator("#screen [data-aim]:enabled").nth(i).click(); p.click("#screen #fire")
    p.wait_for_selector("#screen [data-aim]:enabled",timeout=8000)
    g=st(p)["game"]; assert len(g["shots"]["solo"])==6 and len(g["shots"]["cpu"])>=6 and g["names"]["cpu"]=="Computer"
    p.screenshot(path=SHOTS+"solo-sea.png")
    # the computer always finishes, never repeats a shot, and does far better than blind guessing
    r=p.evaluate("""()=>{const G=Games.seabattle,rnd=n=>Cards.randInt(n);let tot=0,worst=0;
      for(let k=0;k<300;k++){const g=G.newGame();G.ready(g,'a','a',G.scatter(rnd),rnd);G.ready(g,'cpu','c',G.scatter(rnd),rnd);let n=0;
        while(g.phase==='playing'){const id=g.turn;if(!G.fire(g,id,G.aim(g,id,rnd)))return 'bad shot';if(++n>200)return 'stuck';}
        const s=g.shots[g.winner].length;tot+=s;worst=Math.max(worst,s);}
      return [tot/300,worst]}""")
    print("computer shots to win (average, worst):",r); assert r[0]<70 and r[1]<=100
    assert not errors,errors
    print("solo_test passed"); b.close()
srv.shutdown()
