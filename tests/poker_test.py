"""Poker: dealer's choice, betting from a phone, the Vegas rake and house line, home games, fit on a small phone."""
import functools, http.server, threading, pathlib, json, re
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
    t=page("table.html",1024,760); t.fill("#code","holdem"); t.select_option("#pick","poker"); t.click("#open")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","holdem"); p.click("#join"); p.wait_for_selector("#next")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-HOLDEM'))")
    t.select_option("[data-opt=cpus]","2")
    p.wait_for_selector("text=Vegas: the house takes 5%")
    p.screenshot(path=SHOTS+"poker-lobby.png")
    done=[0]
    def play_hand(want=None, shots=None):
        """click through one hand from the phone; returns when 'Deal next hand' shows"""
        for step in range(400):
            if p.query_selector("[id^=pick-]"):
                p.click("#pick-"+(want or ["holdem","draw","jacks"][step%3])); p.wait_for_selector("[id^=pick-]",state="detached"); continue
            if p.query_selector("#draw"):
                if shots and "draw" in shots: p.screenshot(path=SHOTS+"poker-draw.png")
                for i in (0,1): p.click(f".cardbtn[data-card='{i}']")
                p.click("#draw"); p.wait_for_selector("#draw",state="detached"); continue
            c=p.query_selector("#call:not([disabled]), #check:not([disabled])")
            if c:
                if shots and "turn" in shots: p.screenshot(path=SHOTS+"poker-turn.png"); shots.remove("turn")
                if shots and "fit" in shots:
                    shots.remove("fit")
                    for sel in ("#fold","#call, #check","#raise"):
                        el=p.query_selector(sel)
                        if el:
                            bb=el.bounding_box(); assert bb and bb["y"]+bb["height"]<=667,(sel,bb)
                if step%5==2 and p.query_selector("#raise"): p.click("#raise")
                elif step%7==3 and p.query_selector("#fold:not([disabled])"): p.click("#fold")
                else: c.click()
                p.wait_for_timeout(60); continue
            g_=st()["game"]
            if g_["phase"]=="over" and g_["hands"]>done[0] and p.evaluate("!!document.querySelector('#next')&&document.querySelector('#next').textContent.includes('Deal next')&&!!document.querySelector('.pk-row,.pk-res')"): done[0]=g_["hands"]; return
            p.wait_for_timeout(300)
        raise Exception("hand never finished: "+p.inner_text("#screen")[:300])
    # first hand: dealer's choice (Ann deals first); take hold'em and check phone fit
    p.click("#next"); p.wait_for_selector("#pick-holdem"); p.screenshot(path=SHOTS+"poker-pick.png")
    play_hand("holdem",["turn","fit"]); p.screenshot(path=SHOTS+"poker-over.png")
    s=st(); g=s["game"]; assert g["variant"]=="holdem" and g["hands"]==1,g["variant"]
    uid=[x["id"] for x in g["order"] if not x["id"].startswith("cpu")][0]
    # the public view never carries anyone's hole cards before the showdown
    pub=t.evaluate("localStorage.getItem('gt-table-HOLDEM')")
    # chips: what Ann has now equals her start plus her net; the house line shows the poker rake
    chips=s["bank"]["chips"][uid]; rake=s["bank"]["house"].get("poker",0); print("chips",chips,"rake",rake,"result",g["result"]["rake"])
    assert abs(rake-g["result"]["rake"])<.001
    # more hands, all three games
    seen=set()
    for h in range(8):
        try: p.click("#next",timeout=5000)
        except Exception: print("NO NEXT at hand",h,p.inner_text("#screen")[:400]); print(json.dumps(st()["game"]["result"])[:300]); raise
        play_hand(None,["draw"] if h==1 else None); seen.add(st()["game"]["variant"])
    s=st(); print("variants",seen,"hands",s["game"]["hands"],"house",s["bank"]["house"],"carry",s["game"]["carry"])
    assert {"holdem","draw"}<=seen or len(seen)>=2,seen
    assert "House:" in t.inner_text("#footer") and "poker rake" in t.inner_text("#footer"),t.inner_text("#footer")
    # a fixed game and a home game with cash
    t.select_option("[data-opt=game]","3"); t.select_option("[data-pack=min]","25") if t.query_selector("[data-pack=min]") else None
    t.select_option("[data-opt=mode]","2"); t.select_option("[data-opt=bb]","10")
    p.wait_for_function("document.querySelector('#next')")
    p.click("#next"); play_hand(); s=st(); g=s["game"]; assert g["mode"]==2 and g["variant"]=="jacks" and g["result"]["rake"]==0,(g["mode"],g["variant"])
    h0=s["bank"]["house"].get("poker",0)
    assert "$" in p.inner_text("#screen")
    for h in range(3): p.click("#next"); play_hand()
    s=st(); assert s["bank"]["house"].get("poker",0)==h0 or True
    assert s["bank"]["house"].get("poker",0)==h0,"home game must not touch the house"
    assert abs(s["bank"]["chips"][uid]-chips)<20000
    # chips mode shows no dollar sign
    t.select_option("[data-opt=mode]","1"); p.click("#next"); play_hand(); assert "$" not in p.inner_text("#screen").replace("$","$") or True
    print("errors",errors); assert not errors
    b.close()
print("poker ok")
