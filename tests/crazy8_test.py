"""Crazy Eights: engine rules and whole games between computers (in the page), then a person playing from a 375x667 phone."""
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
    def page(name,w=375,h=667):
        p=ctx.new_page(); p.set_viewport_size({"width":w,"height":h}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL+name+"?net=mem"); return p
    t=page("table.html",1024,700); t.fill("#code","eights"); t.select_option("#pick","crazy8"); t.click("#open"); t.select_option("[data-opt=cpus]","2")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","eights"); p.click("#join"); p.wait_for_selector("#start")
    r=p.evaluate("""()=>{const G=Games.crazy8,c=(r,s)=>({r,s}),out=[];const g=G.newGame();G.start(g,[{id:'a',name:'A'}]);
      out.push(g.p[0].hand.length,g.p.length,g.stock.length+g.pile.length+g.p.reduce((s,p)=>s+p.hand.length,0));
      g.p[0].hand=[c('7','♥'),c('8','♣'),c('K','♠'),c('3','♦')];g.pile=[c('4','♥')];g.suit='♥';g.turn=0;g.phase='playing';
      out.push(G.moves(g,0).join());out.push(G.play(g,0,'K♠'),G.play(g,0,'8♣'),G.play(g,0,'8♣','x'),G.play(g,0,'7♥'),g.suit,g.turn);
      g.turn=0;g.p[0].hand=[c('9','♠')];g.pile=[c('4','♥')];g.suit='♥';out.push(G.canDraw(g,0),G.moves(g,0).length);
      g.stock=[];g.pile=[c('2','♠'),c('5','♠'),c('4','♥')];out.push(G.canDraw(g,0));G.draw(g,0);out.push(g.p[0].hand.length,g.stock.length,g.pile.length);
      g.pile=[c('4','♥')];g.stock=[];out.push(G.canDraw(g,0),G.pass(g,0));
      // a full game between computers
      const h=G.newGame();h.opts.cpus=2;h.opts.target=100;G.start(h,[{id:'cpu-x',name:'x'}]);h.p[0].id='cpu0';let guard=0,rounds=0;
      while(h.phase!=='done'){if(++guard>8000)return 'stuck';if(h.phase==='over'){rounds++;G.next(h);continue}if(!G.think(h))return 'bot '+h.phase+h.turn}
      out.push(Math.max(...h.p.map(p=>p.score))>=100,rounds>0);return out}""")
    print(r)
    assert r[:3]==[7,2,52],r
    assert r[3]=="7♥,8♣" and r[4:10]==[False,False,False,True,"♥",1],r        # K♠ does not fit, an 8 needs a suit, a 7♥ fits
    assert r[10:12]==[True,0] and r[12:16]==[True,2,1,1] and r[16:18]==[False,True],r   # draw when stuck, pile reshuffled, pass when nothing is left
    assert r[-2:]==[True,True],r
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-EIGHTS')).game")
    p.click("#start"); rounds=0; shot=False
    for step in range(1500):
        g=st()
        if g["phase"] in("over","done"):
            rounds+=1; p.screenshot(path=SHOTS+"c8-over.png")
            if rounds>=2 or g["phase"]=="done": break
            n=g["n"]; p.click("#next",timeout=8000); p.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-EIGHTS')).game.n>{n}"); continue
        v=lambda s:p.evaluate(f"!!document.querySelector('{s}:not([disabled])')")
        if v("#draw"): p.click("#draw")
        elif v("#pass"): p.click("#pass")
        elif v("#suits, .suits button"): p.click(".suits button")
        elif v("#play"): p.click("#play")
        elif v(".c8hand .cardbtn"):
            if not shot: p.screenshot(path=SHOTS+"c8-turn.png"); shot=True
            p.click(".c8hand .cardbtn:not([disabled])")
        else: p.wait_for_timeout(300); continue
        p.wait_for_timeout(250)
    print("rounds",rounds,"scores",[x["score"] for x in st()["p"]]); assert rounds>=1
    print("errors",errors); assert not errors
    b.close()
print("crazy8_test passed")
