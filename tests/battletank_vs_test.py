"""Wire Tank versus: a host and 1-3 players over the fake network (?net=mem), driving, shooting, scoring, leaving."""
import functools, http.server, threading, pathlib, math
from playwright.sync_api import sync_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent); SHOTS="/tmp/claude-0/-home-claude/dc24395b-32cf-5657-80e4-9faad827ef33/scratchpad/"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/battletank.html?net=mem"
with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(); errors=[]
    def page(name,table="duel",host=False):
        p=ctx.new_page(); p.set_viewport_size({"width":667,"height":375}); p.on("pageerror",lambda e:errors.append(str(e))); p.goto(URL)
        p.fill("#nm",name); p.fill("#tb",table); p.click("#bHost" if host else "#bJoin"); return p
    h=page("Hana",host=True); h.wait_for_function("V.on&&V.ready")
    c=page("Cal"); c.wait_for_function("V.ready&&Object.keys(V.players).length>=2",timeout=8000)
    h.wait_for_function("Object.keys(V.players).length===2",timeout=8000)
    print("players",h.evaluate("Object.values(V.players).map(p=>p.name)"))
    # the client drives: the host must see the tank move
    z0=h.evaluate("Object.values(V.players).find(p=>p.name==='Cal').z"); x0=h.evaluate("Object.values(V.players).find(p=>p.name==='Cal').x")
    c.evaluate("keys.F=1"); c.wait_for_timeout(900); c.evaluate("keys.F=0")
    moved=h.evaluate("(()=>{const p=Object.values(V.players).find(p=>p.name==='Cal');return Math.hypot(p.x-(%f),p.z-(%f))})()"%(x0,z0)); print("host sees Cal move",moved); assert moved>3
    # line up a shot: Cal points straight at Hana from 25 units away, no props in the way
    h.evaluate("props=props.filter(p=>Math.hypot(p.x,p.z)>90)"); c.evaluate("props=props.filter(p=>Math.hypot(p.x,p.z)>90)")
    c.wait_for_timeout(300)
    hid=h.evaluate("V.id"); cid=c.evaluate("V.id")
    h.evaluate("me.x=0;me.z=0;me.h=0"); c.evaluate("me.x=0;me.z=25;me.h=Math.PI"); c.wait_for_timeout(500)
    c.evaluate("keys.X=1"); c.wait_for_timeout(120); c.evaluate("keys.X=0"); c.wait_for_timeout(1200)
    sc=h.evaluate("Object.values(V.players).map(p=>p.name+':'+p.score+':'+p.dead)"); print("after shot",sc)
    assert "Cal:1" in " ".join(sc), sc
    c.wait_for_function("(()=>{const p=V.players[V.lastRs>0&&Object.keys(V.players)[0]];return true})()")
    assert h.evaluate("V.players[V.id].dead>0||V.players[V.id].rs>1")
    # the victim comes back and Hana's phone moves to the new spawn
    h.wait_for_function("V.players[V.id].rs>1&&V.players[V.id].dead===0",timeout=6000)
    # win: Cal needs 10
    h.evaluate("V.goal=2"); 
    for i in range(2):
        h.wait_for_function("V.players[V.id].dead===0",timeout=6000)
        h.evaluate("me.x=0;me.z=0;me.h=0"); c.evaluate("me.x=0;me.z=25;me.h=Math.PI"); c.wait_for_timeout(600)
        c.evaluate("keys.X=1"); c.wait_for_timeout(120); c.evaluate("keys.X=0"); c.wait_for_timeout(1000)
    print("win",h.evaluate("V.win"),c.evaluate("V.win")); assert c.evaluate("V.win")=="Cal"
    c.screenshot(path=SHOTS+"vs-client.png")
    # a third and fourth player; a fifth finds the table full
    d=page("Dee"); e=page("Eli"); f=page("Fay")
    h.wait_for_function("Object.keys(V.players).length===4",timeout=8000); f.wait_for_timeout(1500)
    print("four players",h.evaluate("Object.keys(V.players).length"),"fay sees",f.evaluate("!!V.players[V.id]"))
    assert not f.evaluate("!!V.players[V.id]")
    # leaving removes the tank
    e.click("#menuBtn"); h.wait_for_function("!Object.values(V.players).some(p=>p.name==='Eli')&&Object.values(V.players).some(p=>p.name==='Fay')",timeout=8000)
    f.wait_for_function("!!V.players[V.id]",timeout=8000); print("Fay took the free seat")
    h.screenshot(path=SHOTS+"vs-host.png"); print("errors",errors); assert not errors
