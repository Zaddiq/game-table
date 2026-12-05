"""Tablet plus phones in one browser, using the fake network (?net=mem)."""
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
    def state(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-STEVE'))")
    t=page("table.html",1000,800)
    assert t.evaluate("typeof Bank")=="undefined" and t.locator("script[src^='packs/']").count()==0,"nothing from a pack loads before a game is picked"
    t.fill("#code","steve"); t.click("#open"); t.wait_for_selector("#game:visible")
    phones=[]
    for n in "ABCDE":
        p=page("phone.html"); p.fill("#name",n); p.fill("#code","steve"); p.click("#join"); p.wait_for_selector("#game:visible"); phones.append(p); p.wait_for_timeout(60)
    t.wait_for_function("document.querySelector('#who').textContent.includes('E')")
    assert not t.is_enabled("#main"),"no bets, no deal"
    for p in phones[:4]:
        p.click(".chip.c5"); p.wait_for_function("document.querySelector('#mybet').textContent=='$15'")
    assert "Table full" in phones[4].inner_text("#status")
    # blackjack: play hands, chips must follow the results
    for hand in range(8):
        t.click("#main")
        for _ in range(60):
            t.wait_for_timeout(60)
            if state()["game"]["phase"]=="over": break
            live=[p for p in phones[:4] if p.locator("#stand").count() and p.is_enabled("#stand")]
            assert len(live)<=1
            if live:
                assert live[0].locator("#dc").bounding_box()["y"]<live[0].locator("#hands").bounding_box()["y"]
                live[0].click("#stand")
        s=state(); assert s["game"]["phase"]=="over"
        if hand==0:
            for pl in s["game"]["players"]: assert s["bank"]["chips"][pl["id"]]==1000+sum(h["pay"] for h in pl["hands"])
    # the house has what the players lost
    def balanced():
        s=state(); bk=s["bank"]; onfelt=sum(b["amt"]+b["odds"] for b in s["games"].get("craps",{}).get("bets",[]))
        players=sum(c-1000-1000*bk["rebuys"].get(k,0) for k,c in bk["chips"].items())+onfelt
        assert abs(sum(bk["house"].values())+players)<0.001,(bk["house"],players)
    balanced(); assert "House:" in t.inner_text("#footer")
    t.screenshot(path=SHOTS+"bj-table.png")
    # automatic dealing
    t.select_option("#wait","5"); n=state()["game"]["n"]; t.check("#auto"); t.wait_for_timeout(6200); assert state()["game"]["n"]>n; t.uncheck("#auto")
    while t.is_visible("#skip"): t.click("#skip"); t.wait_for_timeout(50)
    # craps rules
    r=t.evaluate("""()=>{const G=Games.craps,B=Bank,out=[];
      const mk=()=>{const g=G.newGame(),k=B.fresh();k.min=5;return[g,k]}; let [g,k]=mk(); const c=()=>B.get(k,'x');
      G.place(g,k,'x','pass',null,10); G.roll(g,k,2,2); G.odds(g,k,'x',g.bets[0].id,999); out.push(g.bets[0].odds,G.remove(g,k,'x',g.bets[0].id),g.bets[0].odds); G.odds(g,k,'x',g.bets[0].id,30); G.roll(g,k,1,3); out.push(c(),g.point);
      [g,k]=mk(); G.place(g,k,'x','dont',null,10); G.roll(g,k,3,3); G.odds(g,k,'x',g.bets[0].id,60); G.roll(g,k,3,4); out.push(c());
      [g,k]=mk(); out.push(G.place(g,k,'x','come',null,10)); G.roll(g,k,3,2); G.place(g,k,'x','come',null,10); G.roll(g,k,4,4); out.push(g.bets[0].num); G.odds(g,k,'x',g.bets[0].id,50); G.roll(g,k,6,2); out.push(c(),g.bets.length);
      [g,k]=mk(); G.place(g,k,'x','place',6,5); out.push(g.bets[0].amt); G.roll(g,k,3,3); out.push(c(),g.point); G.roll(g,k,3,3); out.push(c(),g.point); G.roll(g,k,3,2); G.roll(g,k,4,3); out.push(c(),g.bets.length);
      [g,k]=mk(); G.place(g,k,'x','field',null,10); G.roll(g,k,6,6); out.push(c());
      [g,k]=mk(); G.place(g,k,'x','dont',null,10); G.roll(g,k,6,6); out.push(c(),g.bets.length);
      /* come odds are handed back on a come-out seven */
      [g,k]=mk(); G.roll(g,k,2,2); G.place(g,k,'x','come',null,10); G.roll(g,k,3,3); G.odds(g,k,'x',g.bets[0].id,20); G.roll(g,k,2,2); G.roll(g,k,3,4); out.push(c());
      return out}""")
    # worked by hand: pass with 3x odds, don't pass laying 6x, come with 5x odds, place 6, field 12, bar 12, come odds off on the come-out
    assert r==[30,True,0,1070,None,1060,False,8,1070,0,6,994,6,1001,None,1001,0,1030,990,1,990],r
    # split, double, payouts, strategy advice and the practice page
    r=t.evaluate("""()=>{const G=Games.blackjack,c=r=>({r,s:'♠'});
      const run=(order,moves,opts)=>{const g=G.newGame(opts); g.shoe=Array(100).fill(c('2')).concat(order.map(c).reverse()); G.deal(g,[{id:'x',name:'x',bet:10}]); for(const m of moves) if(!G.act(g,'x',m)) throw m; return g;};
      const a=run(['8','10','8','7','3','10','10'],['split','double','stand']), n=run(['A','9','K','7'],[],{pays:1.2});
      return [a.players[0].hands.map(h=>h.pay), n.players[0].hands[0].pay, G.advice([c('A'),c('7')],c('9'),['hit','stand','double'],true)]}""")
    assert r==[[20,10],12,"hit"],r
    q=page("packs/vegas/practice.html")
    for i in range(10):
        q.click("#deal")
        while q.is_enabled("#hint"): q.click("#hint"); q.click("#"+q.inner_text("#coach").split()[1].strip(".").lower())
    assert "(100%)" in q.inner_text("#score")
    # switch to craps: same chips
    chips=state()["bank"]["chips"]
    t.click("#change"); t.select_option("#pick","craps"); t.click("#open"); t.wait_for_selector("#game:visible")
    a=phones[0]; a.wait_for_selector("#z-pass"); uid=a.evaluate("sessionStorage.getItem('gt-netmem-uid')")
    assert all(state()["bank"]["chips"][k]==v for k,v in chips.items()),"chips carry over"
    assert not a.is_enabled("#z-pass"),"nothing in hand yet"
    a.click(".chip.c5"); a.click(".chip.c5"); assert a.inner_text("#hand")=="$10"
    assert not a.is_enabled("#z-pass"),"below the minimum"
    a.click(".chip.c5"); assert a.inner_text("#hand")=="$15"
    a.click("#clear"); assert a.inner_text("#hand")=="$0"
    for _ in range(3): a.click(".chip.c5")
    a.click("#z-pass"); a.wait_for_selector("#mybets .bet")
    a.wait_for_function("document.querySelector('#hand').textContent=='$0'"); assert a.inner_text("#total")=="$15" and a.inner_text("#z-pass .stk")=="15"
    assert state()["bank"]["chips"][uid]==chips[uid]-15
    for i in range(25):
        n=state()["game"]["n"]; who=t.evaluate("JSON.parse(JSON.parse(localStorage.getItem('gt-netmem-tree')).rooms.GT_STEVE.pub.v).shooter")
        sh=[p for p in phones if p.evaluate("sessionStorage.getItem('gt-netmem-uid')")==who][0]
        sh.wait_for_selector("#roll:enabled"); sh.click("#roll"); t.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-STEVE')).game.n>{n}")
        a.wait_for_timeout(80)
        if i==2:
            for z in ("#z-place6","#z-field"):
                for _ in range(3): a.click(".chip.c5")
                a.wait_for_selector(z+":enabled"); a.click(z); a.wait_for_timeout(150)
            for _ in range(2): a.click(".chip.c5")
            a.screenshot(path=SHOTS+"craps-view.png")
            a.screenshot(path=SHOTS+"craps-phone.png",full_page=True); t.screenshot(path=SHOTS+"craps-table.png")
    # a come bet's chip moves to its number, and tapping the pass line with a point on adds odds
    G="'gt-table-STEVE'"
    def force(d1,d2): t.evaluate(f"()=>{{Cards.randInt=(()=>{{const q=[{d1-1},{d2-1}];let i=0;return ()=>q[i++%2]}})()}}")
    def roll(d1,d2):
        force(d1,d2); n=state()["game"]["n"]; t.click("#main"); t.wait_for_function(f"JSON.parse(localStorage.getItem({G})).game.n>{n}"); a.wait_for_timeout(120)
    def put(spot):
        a.click("#clear") if a.is_enabled("#clear") else None
        for _ in range(3): a.click(".chip.c5")
        a.click(spot); a.wait_for_function("document.querySelector('#hand').textContent=='$0'")
    if state()["game"]["point"]: roll(3,4)
    if not any(x["type"]=="pass" and x["p"]==uid for x in state()["game"]["bets"]): put("#z-pass")
    roll(2,2); put("#z-pass")
    assert [x["odds"] for x in state()["game"]["bets"] if x["type"]=="pass" and x["p"]==uid]==[15]
    put("#z-come"); roll(4,4); assert "C" in a.inner_text(".box:nth-child(4) .moved")
    put("#z-place6"); a.screenshot(path=SHOTS+"craps-view.png"); a.screenshot(path=SHOTS+"craps-phone.png",full_page=True)
    assert a.evaluate("document.documentElement.scrollWidth")<=390
    # on a short phone screen the pass line is not hidden under the chip bar
    a.set_viewport_size({"width":375,"height":667}); a.evaluate("scrollTo(0,0)")
    p=a.locator("#z-pass").bounding_box(); bar=a.locator(".betbar").bounding_box(); print("pass line bottom",p["y"]+p["height"],"bar top",bar["y"])
    assert p["y"]+p["height"]<=bar["y"]+1
    a.screenshot(path=SHOTS+"craps-view.png")
    a.click("#view"); a.wait_for_selector(".places"); a.reload(); a.click("#join"); a.wait_for_selector(".places"); a.click("#view"); a.wait_for_selector(".felt")
    balanced()
    # buying back in and the table minimum still work through the pack
    t.evaluate(f"()=>0"); t.select_option("select[data-pack=min]","25"); a.wait_for_function("document.body.textContent.includes('Table minimum $25')")
    assert t.locator("#seats .seat").count()==5
    # one phone hosts and plays, a second joins; no tablet
    h=page("table.html",375,667); h.goto(URL+"table.html?me=1&net=mem"); h.fill("#name","Dad"); h.fill("#code","solo"); h.select_option("#pick","blackjack"); h.click("#open"); h.wait_for_selector("#screen .chip")
    g=page("phone.html"); g.fill("#name","Kim"); g.fill("#code","solo"); g.click("#join"); g.wait_for_selector(".chip.c5")
    assert h.is_hidden("#board") and h.is_hidden("#auto")
    h.click("#screen .chip.c5"); h.wait_for_function("document.querySelector('#mybet').textContent=='$15'")
    g.click(".chip.c25"); g.wait_for_function("document.querySelector('#mybet').textContent=='$25'")
    def solo(): return h.evaluate("JSON.parse(localStorage.getItem('gt-table-SOLO'))")
    for hand in range(4):
        h.click("#main")
        for _ in range(40):
            h.wait_for_timeout(80)
            if solo()["game"]["phase"]=="over": break
            if h.locator("#screen #stand:enabled").count(): assert h.is_hidden("#skip"); h.click("#screen #stand")
            elif g.locator("#stand:enabled").count(): g.click("#stand")
        s=solo(); assert s["game"]["phase"]=="over" and len(s["game"]["players"])==2 and s["game"]["players"][0]["name"]=="Dad"
    h.screenshot(path=SHOTS+"solo-bj.png",full_page=True)
    h.click("#others summary"); assert "Kim" in h.inner_text("#board")
    # countdown leaves the player's buttons in place
    h.click("#settings summary"); h.select_option("#wait","8"); h.check("#auto")
    h.evaluate("window.mark=document.querySelector('#screen button')"); h.wait_for_timeout(2300); assert h.evaluate("window.mark.isConnected"); h.uncheck("#auto")
    # reload keeps the host's chips; then craps with the felt
    before=solo()["bank"]["chips"]; h.reload(); h.click("#open"); h.wait_for_selector("#screen .chip"); assert solo()["bank"]["chips"]==before
    h.click("#settings summary"); h.click("#change"); h.select_option("#pick","craps"); h.click("#open"); h.wait_for_selector("#screen .felt")
    for _ in range(3): h.click("#screen .chip.c5")
    h.click("#screen #z-pass"); h.wait_for_function("document.querySelector('#hand').textContent=='$0'")
    assert h.is_hidden("#main"),"host is shooter: only one roll button"
    h.evaluate("scrollTo(0,0)"); pl=h.locator("#z-pass").bounding_box(); bar=h.locator(".betbar").bounding_box(); assert pl["y"]+pl["height"]<=bar["y"]+1,(pl,bar)
    h.screenshot(path=SHOTS+"solo-craps.png")
    h.click("#screen #roll"); h.wait_for_function("JSON.parse(localStorage.getItem('gt-table-SOLO')).game.n==1")
    g.wait_for_selector(".felt")
    # Sea Battle: one phone hosts and plays, a second joins, a third only watches
    h=page("table.html",375,667); h.goto(URL+"table.html?me=1&net=mem"); h.fill("#name","Ann"); h.fill("#code","sea"); h.select_option("#pick","seabattle"); h.click("#open"); h.wait_for_selector("#screen .sea")
    k=page("phone.html",375,667); k.fill("#name","Ben"); k.fill("#code","sea"); k.click("#join"); k.wait_for_selector(".sea")
    h.wait_for_function("document.querySelector('#who').textContent.includes('Ben')")
    assert h.is_hidden("#main") and h.is_hidden("#autorow")
    h.click("#screen [data-put='0']"); h.click("#screen #turn"); h.click("#screen [data-put='20']"); h.click("#screen [data-lift='20']")
    assert "Cruiser" in h.inner_text("#screen #status")
    h.click("#screen #auto-place"); h.screenshot(path=SHOTS+"sea-place.png"); h.click("#screen #ready")
    k.click("#auto-place"); k.click("#ready")
    def sea(): return h.evaluate("JSON.parse(localStorage.getItem('gt-table-SEA'))")["game"]
    h.wait_for_function("JSON.parse(localStorage.getItem('gt-table-SEA')).game.phase=='playing'")
    pub=h.evaluate("JSON.parse(localStorage.getItem('gt-netmem-tree')).rooms.GT_SEA.pub.v")
    assert '"fleet":null' in pub and '"fleets"' not in pub,"ships leaked"
    z=page("phone.html",375,667); z.fill("#name","Cy"); z.fill("#code","sea"); z.click("#join"); z.wait_for_function("document.body.textContent.includes('already playing')")
    s=sea(); ids=s["sides"]; hid=h.evaluate("sessionStorage.getItem('gt-netmem-uid')"); kid=[i for i in ids if i!=hid][0]
    plan=[c for f in s["fleets"][kid] for c in f]   # the host aims true, the other phone fires from the top
    for turn in range(200):
        s=sea()
        if s["phase"]=="over": break
        who=s["turn"]; p,root=(h,"#screen ") if who==hid else (k,"")
        c=plan[len(s["shots"][hid])] if who==hid else len(s["shots"][kid])
        p.wait_for_selector(root+f"[data-aim='{c}']:enabled"); p.click(root+f"[data-aim='{c}']"); p.click(root+"#fire:enabled"); n=s["n"]
        h.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-SEA')).game.n>{n}")
        if turn==12:
            h.wait_for_timeout(100); h.evaluate("scrollTo(0,0)")
            h.screenshot(path=SHOTS+"sea-play.png"); h.screenshot(path=SHOTS+"sea-full.png",full_page=True)
    s=sea(); assert s["phase"]=="over" and s["winner"]==hid and s["wins"][hid]==1,s["phase"]
    k.wait_for_function("document.querySelector('#status').textContent.includes('Ann wins')")
    k.click("#again"); k.wait_for_selector("#auto-place"); h.wait_for_selector("#screen #auto-place")
    assert sea()["first"]==kid
    r=h.evaluate("async()=>{const G=Games.seabattle;let bad=0;for(let i=0;i<500;i++)if(!G.legal(G.scatter(n=>Cards.randInt(n))))bad++;const f=G.scatter(n=>Cards.randInt(n));f[1]=f[0].slice(0,4);return [bad,G.legal(f),G.span(8,3,false),G.span(85,3,true),G.cellName(32)]}")
    assert r==[0,False,None,None,"D3"],r
    assert not errors,errors
    print("table_test passed"); b.close()
srv.shutdown()
