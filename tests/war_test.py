"""War: rules, whole games to the end, and flipping on a phone."""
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
    s=page("table.html",375,667); s.goto(URL+"table.html?solo=1"); s.select_option("#pick","war"); s.click("#open"); s.wait_for_selector("#screen #start")
    r=s.evaluate("""()=>{const G=Games.war,out=[];const C=(r,s='♠')=>({r,s});
      let g=G.newGame();g.phase='playing';g.p=[{id:'a',name:'A',deck:[C('K'),C('2')],ready:false},{id:'cpu1',name:'B',deck:[C('5'),C('9')],ready:true}];
      G.flip(g,'a');out.push(g.p[0].deck.length,g.p[1].deck.length,g.last.winner,g.last.count);
      /* a tie goes to war: three down and one up each, winner takes everything */
      g=G.newGame();g.phase='playing';const d=(...r)=>r.map(x=>C(x));
      g.p=[{id:'a',name:'A',deck:d('7','2','3','4','K','9'),ready:false},{id:'cpu1',name:'B',deck:d('7','5','6','8','Q','3'),ready:true}];
      G.flip(g,'a');out.push(g.last.stages.length,g.last.stages[1].down.join(),g.last.winner,g.last.count,g.p[0].deck.length,g.p[1].deck.length);
      /* games between two computers always finish, and no card is ever lost */
      const lens=[];for(let n=0;n<150;n++){const g=G.newGame();G.start(g,[{id:'z',name:'z'}]);g.p[0].id='cpu9';g.p.forEach(p=>p.ready=true);let s=0;while(g.phase==='playing'){G.resolve(g);if(g.p.reduce((a,p)=>a+p.deck.length,0)+0>52)return 'extra cards';if(++s>2000)return 'loop'}lens.push(g.round)}
      out.push(Math.round(lens.reduce((a,b)=>a+b)/lens.length));return out}""")
    print("rules",r)
    assert r[:4]==[3,1,0,2] and r[4:10]==[2,"3,3",0,10,11,1],r
    s.click("#screen #start"); s.wait_for_selector("#screen #flip")
    def st(): return s.evaluate("JSON.parse(localStorage.getItem('gt-table-_SOLO'))")["game"]
    for i in range(4):
        n=st()["n"]; s.click("#screen #flip:enabled"); s.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-_SOLO')).game.n>{n}")
        s.wait_for_timeout(300 if i==0 else 50)
    assert st()["round"]==4 and sum(len(p["deck"]) for p in st()["p"])==52
    s.wait_for_timeout(1800); s.screenshot(path=SHOTS+"war-phone.png")
    box=s.locator("#screen #flip").bounding_box(); assert box["y"]+box["height"]<=667 and s.evaluate("document.documentElement.scrollWidth")<=375,box
    assert float(s.evaluate("getComputedStyle(document.querySelector('#outcome')).opacity"))==1
    # a short game ends by itself
    q=page("table.html",375,667); q.goto(URL+"table.html?solo=1"); q.evaluate("localStorage.clear()"); q.goto(URL+"table.html?solo=1"); q.select_option("#pick","war"); q.click("#open"); q.wait_for_selector("#screen #start"); q.click("#screen #len30"); q.click("#screen #start"); q.wait_for_selector("#screen #flip")
    for i in range(120):
        if q.locator("#screen #flip:enabled").count(): q.click("#screen #flip:enabled",timeout=5000)
        elif q.locator("#screen #start").count(): break
        q.wait_for_timeout(100)
    g=q.evaluate("JSON.parse(localStorage.getItem('gt-table-_SOLO'))")["game"]; print("state",g["phase"],g["round"],g["opts"])
    q.wait_for_selector("#screen #start",timeout=8000); print(q.inner_text("#screen #status"))
    assert not errors,errors
    print("war_test passed"); b.close()
srv.shutdown()
