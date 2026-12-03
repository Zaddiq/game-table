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
                me=int(live[0].inner_text("#hands .hand.now b").split()[-1])
                dealer_top=live[0].locator("#dc").bounding_box()["y"]; assert dealer_top<live[0].locator("#hands").bounding_box()["y"],"dealer belongs above"
                live[0].click("#hit" if me<15 else "#stand")
        assert t.is_enabled("#deal"),"hand did not finish"
        if hand==3: t.screenshot(path="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/gt-table.png"); phones[0].wait_for_timeout(100); phones[0].screenshot(path="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/gt-phone.png")
    for p in phones:
        p.wait_for_timeout(100); w=p.inner_text("#tally"); assert sum(int(x) for x in w.split() if x.isdigit())>=25,w
    # rules: totals, soft 17, natural
    r=t.evaluate("""()=>{const G=Games.blackjack,c=r=>({r,s:'♠'});
      const g=G.newGame(); g.shoe=Array(100).fill(c('2')).concat(['9','K','7','A'].map(c));  /* pop order: A,7,K,9 */
      G.deal(g,[{id:'x',name:'x'}]);
      return [G.total([c('A'),c('A'),c('9')]).t, G.total([c('A'),c('6'),c('K')]).t, G.view(g).players[0].hands[0].result]}""")
    assert r==[21,17,"blackjack"],r
    # split, double, payouts and the coach
    r=t.evaluate("""()=>{const G=Games.blackjack,c=r=>({r,s:'♠'});
      const run=(order,moves,opts)=>{const g=G.newGame(opts); g.shoe=Array(100).fill(c('2')).concat(order.map(c).reverse()); G.deal(g,[{id:'x',name:'x',bet:10}]); for(const m of moves) if(!G.act(g,'x',m)) throw m; return g;};
      const a=run(['8','10','8','7','3','10','10'],['split','double','stand']);      /* 8,8 v 17: 8+3 double 10 = 21, 8+10 = 18 */
      const b=run(['A','9','A','8','K','5'],['split']);                              /* split aces: one card each, 21 is not blackjack */
      const n=run(['A','9','K','7'],[],{pays:1.2});
      const adv=(h,u,h17,al=['hit','stand','double','split'])=>G.advice(h.map(c),c(u),h[0]===h[1]?al:al.filter(x=>x!=='split'),h17);
      return [a.players[0].hands.map(h=>h.pay), b.phase, b.players[0].hands.map(h=>h.result), n.players[0].hands[0].pay,
        [adv(['8','8'],'10',1),adv(['5','5'],'6',1),adv(['6','5'],'A',1),adv(['6','5'],'A',0),adv(['A','7'],'2',0),adv(['A','7'],'9',1),adv(['10','6'],'7',1),adv(['10','2'],'4',1),adv(['A','A'],'6',1),adv(['9','9'],'7',1)]]}""")
    assert r==[[20,10],"over",["win","lose"],12,["split","double","double","hit","stand","hit","hit","stand","split","stand"]],r
    # practice page: play 40 hands by the coach; chips and score stay consistent
    q=page("practice.html",390,740)
    for i in range(40):
        q.click("#deal")
        while q.is_enabled("#hint"):
            q.click("#hint"); q.click("#"+q.inner_text("#coach").split()[1].strip(".").lower())
        if i==0: pass
    sc=q.inner_text("#score"); assert "(100%)" in sc,sc
    q.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('gt-practice')),c=r=>({r,s:'♥'});s.game.shoe=Array(200).fill(c('2')).concat(['8','6','8','10','8','3'].map(c).reverse());s.chips=1000;localStorage.setItem('gt-practice',JSON.stringify(s));}""")
    q.reload(); q.click("#deal"); q.click("#split"); q.click("#split")
    assert q.locator("#hands .hand").count()==3
    box=q.locator("#split").bounding_box(); assert box["y"]+box["height"]<=740,"buttons must be on screen"
    q.screenshot(path="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/gt-practice.png")
    # four seats, a fifth waits; automatic dealing carries on by itself
    t2=page("table.html",1000,800); t2.fill("#code","four"); t2.click("#open"); t2.wait_for_selector("#game:visible")
    five=[]
    for n in ("A","B","C","D","E"):
        p=page("phone.html",390,740); p.fill("#name",n); p.fill("#code","four"); p.click("#join"); p.wait_for_selector("#game:visible"); five.append(p); p.wait_for_timeout(50)
    t2.wait_for_function("document.querySelector('#who').textContent.includes('E')")
    t2.select_option("#wait","5"); t2.check("#auto"); t2.wait_for_timeout(300)
    assert t2.locator("#seats .seat").count()==0,"first hand waits for the button"
    t2.click("#deal")
    def finish():
        for _ in range(40):
            if t2.is_enabled("#deal"): return
            t2.click("#skip"); t2.wait_for_timeout(80)
        raise AssertionError("stuck")
    finish(); assert t2.locator("#seats .seat").count()==4
    five[4].wait_for_function("document.querySelector('#status').textContent.includes('Table full')")
    assert "Next deal in" in t2.inner_text("#msg")
    first=t2.inner_text("#seats"); n=lambda: t2.evaluate("JSON.parse(localStorage.getItem('gt-game-FOUR')).n")
    before=n(); t2.wait_for_timeout(6000); assert n()>before,"did not deal by itself"
    finish(); t2.uncheck("#auto"); before=n(); t2.wait_for_timeout(6000); assert n()==before,"kept dealing after being turned off"
    t2.screenshot(path="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/gt-four.png")
    five[0].click("#leave"); five[4].wait_for_function("!document.querySelector('#status').textContent.includes('Table full')")
    # tablet reload keeps the scores
    t.reload(); t.fill("#code","steve"); t.click("#open"); t.wait_for_selector("#seats .seat"); assert "Won" in t.inner_text("#seats")
    phones[1].click("#leave"); t.wait_for_function("!document.querySelector('#who').textContent.includes('Bob')")
    assert not errors,errors
    print("table_test passed: 25 hands")
    b.close()
srv.shutdown()
