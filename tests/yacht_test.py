"""The dice game: rules, then a whole game with one phone hosting and one joining (fake network)."""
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
    h=page("table.html",375,667); h.goto(URL+"table.html?me=1&net=mem"); h.fill("#name","Ann"); h.fill("#code","dice"); h.select_option("#pick","yacht"); h.click("#open"); h.wait_for_selector("#screen #start")
    r=h.evaluate("""()=>{const G=Games.yacht,f=(d,card)=>G.choices(card||{},d);
      const a=f([2,2,3,3,3]), b=f([1,2,3,4,6]), c=f([2,3,4,5,6]), d=f([4,4,4,4,4],{y:50}), e=f([4,4,4,4,4],{y:0,n4:12}), x=f([4,4,4,4,4],{y:50,n4:1,k3:1,k4:1,fh:1,ss:1,ls:1,ch:1});
      const g=G.newGame(); G.start(g,[{id:'p',name:'p'}]); const five=()=>0; g.players[0].card={y:50}; G.roll(g,'p',[],five); G.score(g,'p','n1');
      return [a.fh,a.k3,a.k4,a.n3,b.ss,b.ls,c.ls,c.ss,d,e.fh,e.ls,e.y===undefined,Object.keys(x).sort().join(),x.n1,g.players[0].extra,G.totals({card:{n6:30,n5:25,n4:8},extra:0}).total,G.name]}""")
    assert r==[25,13,0,9,30,0,40,30,{"n4":20},25,40,True,"n1,n2,n3,n5,n6",0,100,98,"Yacht Sea Dice"],r
    k=page("phone.html",375,667); k.fill("#name","Ben"); k.fill("#code","dice"); k.click("#join"); k.wait_for_selector("#start")
    h.wait_for_function("document.querySelector('#screen').textContent.includes('Ben')")
    k.click("#start"); h.wait_for_selector("#screen .five")
    def st(): return h.evaluate("JSON.parse(localStorage.getItem('gt-table-DICE'))")["game"]
    def after(n): h.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-DICE')).game.n>{n}")
    hid=h.evaluate("sessionStorage.getItem('gt-netmem-uid')")
    for turn in range(26):
        s=st(); who=s["players"][s["turn"]]["id"]; p,root=(h,"#screen ") if who==hid else (k,"")
        p.wait_for_selector(root+"#roll:enabled"); n=s["n"]; p.click(root+"#roll"); after(n)
        if turn<3:
            kept=st()["dice"][:2]; p.wait_for_selector(root+"[data-die='0']:enabled"); p.click(root+"[data-die='0']"); p.click(root+"[data-die='1']")
            n=st()["n"]; p.click(root+"#roll:enabled"); after(n); assert st()["dice"][:2]==kept,"held dice moved"
        p.wait_for_selector(root+".cat.may:enabled"); p.locator(root+".cat.may:enabled").first.click()
        if turn==2:
            p.wait_for_timeout(100); p.evaluate("scrollTo(0,0)"); p.screenshot(path=SHOTS+"dice.png")
            box=p.locator(root+"#score").bounding_box(); assert box["y"]+box["height"]<=667
        n=st()["n"]; p.click(root+"#score:enabled"); after(n)
    s=st(); assert s["phase"]=="over" and all(len(x["card"])==13 for x in s["players"]) and s["winners"] and s["best"]
    k.wait_for_selector("#start"); k.click("#start"); h.wait_for_selector("#screen #roll, #screen .five")
    assert st()["phase"]=="playing"
    assert not errors,errors
    print("yacht_test passed"); b.close()
srv.shutdown()
