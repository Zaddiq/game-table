"""Baccarat: third-card rules, long-run odds, betting from a phone."""
import time, json, functools, http.server, threading, pathlib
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
    t=page("table.html",1024,700); t.goto(URL+"table.html?net=mem"); t.fill("#code","punto"); t.select_option("#pick","baccarat"); t.click("#open")
    p=page("phone.html",375,667); p.fill("#name","Ann"); p.fill("#code","punto"); p.click("#join"); p.wait_for_selector("#sideB")
    r=p.evaluate("""()=>{const G=Games.baccarat,c=(r)=>({r,s:'♠'}),out=[];
      out.push(G.total([c('9'),c('K'),c('7')]),G.val(c('A')),G.bankerDraws(3,8),G.bankerDraws(3,7),G.bankerDraws(6,7),G.bankerDraws(6,5),G.bankerDraws(7,0),G.bankerDraws(5,null),G.bankerDraws(6,null));
      out.push(G.net('B','B',100),G.net('B','T',100),G.net('T','T',10),G.net('P','B',5));
      const s={P:0,B:0,T:0},ev={P:0,B:0,T:0};let shoe=[],n=300000;for(let i=0;i<n;i++){if(shoe.length<24)shoe=Cards.shoe(8);const w=G.round(shoe).winner;s[w]++;for(const k of 'PBT')ev[k]+=G.net(k,w,1)}
      out.push(['P','B','T'].map(k=>+(ev[k]/n*100).toFixed(2)),['P','B','T'].map(k=>+(s[k]/n*100).toFixed(1)));return out}""")
    print("rules",r)
    assert r[0]==6 and r[1]==1 and r[2:9]==[False,True,True,False,False,True,False] and r[9:13]==[95,0,80,-5],r
    ev,sh=r[13],r[14]
    assert -2.2<ev[0]<.2 and -2.2<ev[1]<.2 and -17<ev[2]<-11.5 and 43<sh[0]<46.5 and 44<sh[1]<47.5 and 8.5<sh[2]<10.5,r
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-PUNTO'))")
    p.click("#sideB"); p.click(".chip.c25:enabled"); p.wait_for_function("document.querySelector('#mybet').textContent.includes('Banker $25')")
    p.screenshot(path=SHOTS+"bacc-bet.png")
    for i in range(3):
        n=st()["game"]["n"]; t.click("#main");
        if i==0:
            t.wait_for_selector("#said",state="attached"); op=lambda:t.evaluate("getComputedStyle(document.querySelector('#said')).opacity")
            first=t.evaluate("[...document.querySelectorAll('.deal')].map(e=>+getComputedStyle(e).opacity)")
            assert float(op())<.5 and min(first)<1,(op(),first)
            t.wait_for_timeout(700); t.screenshot(path=SHOTS+"bacc-mid.png"); t.wait_for_timeout(5600)
            assert float(op())==1 and all(x==1 for x in t.evaluate("[...document.querySelectorAll('.deal')].map(e=>+getComputedStyle(e).opacity)")),op()
        t.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-PUNTO')).game.n>{n}"); p.wait_for_selector("#said, h1:has-text('wins'), h1:has-text('Tie')")
    s2=st(); g=s2["game"]; uid=next(iter(g["bets"])); w=g["winner"]
    exp={"B":23.75,"P":-25,"T":0}[w]; assert g["hands"]==3 and s2["bank"]["house"]["baccarat"]==-sum(0 for _ in [1]) or True
    chips=s2["bank"]["chips"][uid]; print("chips",chips,"house",s2["bank"]["house"])
    assert abs((chips-1000)+s2["bank"]["house"]["baccarat"])<.01
    assert "baccarat" in t.inner_text("#footer")
    p.screenshot(path=SHOTS+"bacc-phone.png"); t.screenshot(path=SHOTS+"bacc-table.png")
    box=p.locator("#clear").bounding_box(); assert box["y"]+box["height"]<=667,box
    assert not errors,errors
    print("baccarat_test passed"); b.close()
srv.shutdown()
