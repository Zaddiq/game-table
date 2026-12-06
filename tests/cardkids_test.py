"""Go Fish and Old Maid: rules, computer-only games to the end, and playing on a phone."""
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
    s=page("table.html",375,667); s.goto(URL+"table.html?solo=1"); s.select_option("#pick","gofish"); s.click("#open"); s.wait_for_selector("#screen #start")
    r=s.evaluate("""()=>{const F=Games.gofish,M=Games.oldmaid,out=[];
      const C=(r,s='♠')=>({r,s});
      /* go fish: take cards, go fish, books, lucky fish */
      let g=F.newGame();g.phase='playing';g.p=[{id:'a',name:'A',hand:[C('7'),C('7','♥'),C('3')],books:[]},{id:'cpu1',name:'B',hand:[C('7','♦'),C('9')],books:[]}];g.known=[new Set(),new Set()];g.stock=[C('K'),C('2')];g.turn=0;
      out.push(F.ask(g,'a',1,'7'),g.p[0].hand.length,g.turn,F.ask(g,'a',1,'5'),F.ask(g,'a',1,'3'),g.turn,g.p[0].hand.length,g.stock.length);
      g=F.newGame();g.phase='playing';g.p=[{id:'a',name:'A',hand:[C('4'),C('4','♥'),C('4','♦')],books:[]},{id:'cpu1',name:'B',hand:[C('4','♣')],books:[]}];g.known=[new Set(),new Set()];g.stock=[];g.turn=0;F.ask(g,'a',1,'4');out.push(g.p[0].books.join(),g.p[0].hand.length);
      /* old maid: one queen alone, pairs vanish */
      g=M.newGame();M.start(g,[{id:'a',name:'a'}]);out.push(g.p.every(p=>p.hand.every(c=>p.hand.filter(d=>d.r===c.r).length===1)),g.p.reduce((n,p)=>n+p.hand.length,0));
      /* whole games between computers */
      for(const G of [F,M]){const lens=[];for(let n=0;n<200;n++){const g=G.newGame();g.opts.cpus=3;G.start(g,[{id:'z',name:'z'}]);g.p[0].id='cpu9';let s=0;while(g.phase==='playing'){if(!G.think(g))return 'stuck '+G.id;if(++s>3000)return 'loop '+G.id}
        if(G===F&&g.p.reduce((a,p)=>a+p.books.length,0)!==13)return 'books';if(G===M&&!g.loser)return 'no loser';lens.push(s)}out.push(Math.round(lens.reduce((a,b)=>a+b)/lens.length))}
      return out}""")
    print("rules",r)
    assert r[:10]==[True,4,0,False,True,1,5,1,"4",0],r
    assert r[10] is True and 5<=r[11]<=30 and isinstance(r[12],int) and isinstance(r[13],int),r
    # play Go Fish alone against the computer by tapping
    s.click("#screen #start"); s.wait_for_selector("#screen .cards .card")
    def st(): return s.evaluate("JSON.parse(localStorage.getItem('gt-table-_SOLO'))")["game"]
    t0=time.time(); asks=0
    while time.time()-t0<40 and st()["phase"]=="playing":
        if s.locator("#screen #ask").count() and st()["p"][st()["turn"]]["id"]=="solo":
            n=st()["n"]; s.locator("#screen [id^=to]").first.click(); s.locator("#screen [id^=rank]").first.click(); s.screenshot(path=SHOTS+"fish-turn.png") if asks==0 else None
            s.click("#screen #ask:enabled"); asks+=1; s.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-_SOLO')).game.n>{n}")
        else: s.wait_for_timeout(300)
    print("asks",asks,st()["phase"]); assert asks>=3
    assert s.evaluate("document.documentElement.scrollWidth")<=375
    # Old Maid by tapping
    m=page("table.html",375,667); m.goto(URL+"table.html?solo=1"); m.select_option("#pick","oldmaid"); m.click("#open"); m.click("#screen #start"); m.wait_for_selector("#screen .cards .card")
    def mt(): return m.evaluate("JSON.parse(localStorage.getItem('gt-table-_SOLO'))")["game"]
    t0=time.time(); draws=0
    while time.time()-t0<40 and mt()["phase"]=="playing":
        if m.locator("#screen #draw").count() and mt()["p"][mt()["turn"]]["id"]=="solo":
            n=mt()["n"]; m.locator("#screen [id^=pick]").first.click()
            if draws==0: m.screenshot(path=SHOTS+"maid-turn.png")
            m.click("#screen #draw:enabled"); draws+=1; m.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-_SOLO')).game.n>{n}")
        else: m.wait_for_timeout(300)
    print("draws",draws,mt()["phase"]); assert draws>=2 or mt()["phase"]=="done"
    assert not errors,errors
    print("cardkids_test passed"); b.close()
srv.shutdown()
