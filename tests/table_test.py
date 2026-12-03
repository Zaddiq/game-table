"""Tablet plus two phones in one browser, using the fake network (?net=mem)."""
import functools, http.server, threading, pathlib
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,w,h):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1000,700); t.fill("#code","steve"); t.click("#open"); t.wait_for_selector("#game:visible")
    phones=[]
    for n in ("Ann","Bob"):
        p=page("phone.html",390,800); p.fill("#name",n); p.fill("#code","Steve"); p.click("#join"); p.wait_for_selector("#game:visible"); phones.append(p)
    t.wait_for_function("document.querySelector('#who').textContent.includes('Bob')")
    for hand in range(25):
        t.click("#deal")
        for _ in range(30):
            t.wait_for_timeout(60)
            if t.is_enabled("#deal"): break
            live=[p for p in phones if p.is_enabled("#stand")]
            assert len(live)<=1,"only one player may act"
            if live:
                pub=live[0].evaluate("JSON.parse(JSON.parse(localStorage.getItem('gt-netmem-tree')).rooms.GT_STEVE.pub.v)")
                assert pub["dealer"]["cards"][1] is None and "shoe" not in pub,"hole card or shoe leaked"
                me=int(live[0].inner_text("#total").split()[-1])
                live[0].click("#hit" if me<15 else "#stand")
        assert t.is_enabled("#deal"),"hand did not finish"
        if hand==3: t.screenshot(path="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/gt-table.png"); phones[0].wait_for_timeout(100); phones[0].screenshot(path="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/gt-phone.png")
    for p in phones:
        p.wait_for_timeout(100); w=p.inner_text("#tally"); assert sum(int(x) for x in w.split() if x.isdigit())==25,w
    # rules: totals, soft 17, natural
    r=t.evaluate("""()=>{const G=Games.blackjack,c=r=>({r,s:'♠'});
      const g=G.newGame(); g.shoe=Array(100).fill(c('2')).concat(['9','K','7','A'].map(c));  /* pop order: A,7,K,9 */
      G.deal(g,[{id:'x',name:'x'}]);
      return [G.total([c('A'),c('A'),c('9')]).t, G.total([c('A'),c('6'),c('K')]).t, G.view(g).players[0].result]}""")
    assert r==[21,17,"blackjack"],r
    # tablet reload keeps the scores
    t.reload(); t.click("#open"); t.wait_for_selector("#seats .seat"); assert "Won" in t.inner_text("#seats")
    phones[1].click("#leave"); t.wait_for_function("!document.querySelector('#who').textContent.includes('Bob')")
    assert not errors,errors
    print("table_test passed: 25 hands")
    b.close()
srv.shutdown()
