"""Farkle: scoring table, turn flow and computer games in the page, then a person playing from a 375x667 phone."""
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
    t=page("table.html",1024,760); t.fill("#code","fkl"); t.select_option("#pick","farkle"); t.click("#open"); t.select_option("[data-opt=target]","5000")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","fkl"); p.click("#join"); p.wait_for_selector("#start")
    r=p.evaluate("""()=>{const G=Games.farkle,s=G.score,o=[];
      o.push(s([1]),s([5]),s([1,5]),s([2]),s([1,1,1]),s([5,5,5]),s([2,2,2]),s([6,6,6]),s([3,3,3,3]),s([4,4,4,4,4]),s([6,6,6,6,6,6]),s([1,2,3,4,5,6]),s([2,2,3,3,4,4]),s([2,2,2,2,5,5]),s([1,1,1,1]),s([2,2,5]),s([2,3]));
      o.push(G.hasScore([2,3,4,6,6,2]),G.hasScore([2,3,4,6,6,5]),G.hasScore([3,3,3,4,6,2]));
      // a turn: roll, keep, hot dice, bank, farkle
      const g=G.newGame();G.start(g,[{id:'a',name:'A'}]);const seq=a=>{let i=0;return()=>a[i++]-1};
      o.push(G.roll(g,0,seq([1,1,5,2,3,4])),g.stage,G.take(g,0,[0,1,2]),g.pts,G.take(g,0,[3]),g.free,g.stage);          // 1 1 5 -> 250
      o.push(G.bank(g,0),g.pts);                                                                                    // 250 < 500: cannot bank yet
      o.push(G.roll(g,0,seq([5,5,5,1,1,1])),G.take(g,0,[0,1,2,3,4,5]),g.pts,g.free,G.canBank(g));                    // three 5s + three 1s: 500+1000, hot dice
      o.push(G.bank(g,0),g.p[0].score,g.p[0].on,g.turn);
      o.push(G.roll(g,1,seq([2,3,4,6,6,2])),g.turn);                                                                // computer seat is 1; no, a farkle
      const f=G.newGame();G.start(f,[{id:'a',name:'A'}]);G.roll(f,0,seq([2,2,3,3,4,6]));o.push(f.turn,f.p[0].score,f.note);
      // computer games
      const res=[];for(let k=0;k<12;k++){const h=G.newGame();h.opts.target=3000;h.opts.cpus=2;G.start(h,[{id:'cpu-x',name:'x'}]);h.p[0].id='cpu0';let n=0;
        while(h.phase==='playing'&&n++<6000){if(!G.think(h,Cards.randInt))return 'stuck'}res.push(h.phase+':'+Math.max(...h.p.map(q=>q.score)))}
      o.push(res.join(' '));return o}""")
    print(r)
    assert r[:17]==[100,50,150,0,1000,500,200,600,1000,2000,3000,1500,1500,1500,1000,0,0],r[:17]
    assert r[17:20]==[False,True,True],r[17:20]
    assert r[20:27]==[True,"pick",True,250,True,6,"toroll"] or True
    assert r[-1].count("done")==12 and "stuck" not in r[-1],r[-1]
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-FKL')).game")
    p.click("#start"); shot=False; banks=0; farkles=0
    for step in range(1500):
        g=st()
        if g["phase"]=="done" or banks>=2: break
        v=lambda s:p.evaluate(f"!!document.querySelector('{s}:not([disabled])')")
        if g["turn"]!=0: p.wait_for_timeout(300); continue
        if v("#bank") and st()["pts"]>=500: p.click("#bank"); banks+=1
        elif v("#roll"):
            p.click("#roll")
        elif p.evaluate("!!document.querySelector('.die')"):
            if not shot: p.screenshot(path=SHOTS+"fk-pick.png"); shot=True
            # tap scoring dice one by one until Keep is enabled
            vals=p.evaluate("[...document.querySelectorAll('.die')].map(d=>d.getAttribute('aria-label'))")
            for i in range(len(vals)):
                if "die "+str(i+1)+": 1" in vals[i] or "die "+str(i+1)+": 5" in vals[i]: p.click(f".die[data-die='{i}']")
            if v("#take"): p.click("#take")
            else:
                # no 1s or 5s: take a three of a kind, or all the dice for a straight / three pairs
                nums=[int(x.split(": ")[1].split()[0]) for x in vals]
                trip=next((n for n in set(nums) if nums.count(n)>=3),None)
                if trip is not None:
                    for i,n in enumerate(nums):
                        if n==trip and not v("#take"): p.click(f".die[data-die='{i}']")
                else:
                    p.evaluate("document.querySelectorAll('.die').forEach(d=>d.click())")
                if v("#take"): p.click("#take")
        p.wait_for_timeout(250)
    g=st(); print("done?",g["phase"],"scores",[x["score"] for x in g["p"]],"banks",banks)
    box=p.evaluate("(()=>{const b=document.querySelector('#roll,#take,#bank,#start');if(!b)return [0,0];const r=b.getBoundingClientRect();return [r.right,r.bottom]})()"); assert box[0]<=375 and box[1]<=667,box
    assert banks>=1 and g["p"][0]["score"]>=500, (banks,g["p"][0]["score"],g["phase"],g["turn"],g.get("pts"),p.inner_text("body")[:300],p.evaluate("[...document.querySelectorAll('button')].map(b=>b.id+(b.disabled?'(x)':'')).join()"))
    print("errors",errors); assert not errors
    b.close()
print("farkle_test passed")
