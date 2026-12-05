"""Star Patrol: rules, random games to the end, then playing by tapping on a phone."""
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
    s=page("table.html",375,667); s.goto(URL+"table.html?solo=1"); s.select_option("#pick","patrol"); s.click("#open"); s.wait_for_selector("#screen #start")
    r=s.evaluate("""()=>{const G=Games.patrol,rnd=n=>Cards.randInt(n),out=[];
      const fresh=()=>{const g=G.newGame();G.start(g,rnd);return g};
      let g=fresh();out.push(G.left(g)===g.total,g.quads.filter(q=>q.B).length);
      /* clear the room: move, torpedo, dock, mine, shields */
      g.objs={0:{t:'E'}};g.sec=0;g.quads[g.at]=Object.assign(g.quads[g.at],{K:1,C:0,R:0,B:1,P:1,crystals:true});
      g.objs[5]={t:'*'};G.act(g,{a:'move',to:9},rnd);out.push(g.sec);
      g.objs[44]={t:'K',hp:1};const k=g.kills;for(let i=0;i<8&&g.objs[44];i++){g.torps=10;g.energy=5000;g.shields=2500;G.act(g,{a:'torp',to:44},rnd)}out.push(g.kills-k);
      g.energy=100;g.objs[g.sec+10]={t:'B'};G.act(g,{a:'dock'},rnd);out.push(g.energy,g.torps);
      delete g.objs[g.sec+10];g.objs[g.sec+10]={t:'P'};g.energy=1000;G.act(g,{a:'mine'},rnd);out.push(g.energy>2000,G.act(g,{a:'mine'},rnd)&&g.log.at(-1));
      g.energy=3000;g.shields=0;G.act(g,{a:'shields',d:500},rnd);out.push(g.shields,g.energy);
      /* many games of random taps must always end without breaking */
      const ends={};for(let n=0;n<150;n++){const g=fresh();let steps=0;while(g.phase==='playing'){
        const f=G.foes(g),pick=rnd(10);
        const c=g.energy<900&&pick<5?{a:'rest'}:f.length&&pick<6?(rnd(2)?{a:'torp',to:f[0]}:{a:'beam',e:500}):pick<7?{a:'warp',to:(()=>{const w=g.quads.findIndex(q=>q.K+q.C);return w===g.at?rnd(64):w})()}:pick<8?{a:'move',to:rnd(100)}:pick<9?{a:'dock'}:{a:'rest'};
        G.act(g,c,rnd);if(g.shields<0||g.torps<0)return 'negative';if(++steps>3000)return 'loop'}ends[g.why]=(ends[g.why]||0)+1}
      out.push(ends);return out}""")
    print("rules:",r)
    assert r[:6]==[True,3,4,1,5000,10] and r[6] is True and "mined out" in r[7] and r[8:10]==[500,2500],r
    s.click("#screen #start"); s.wait_for_selector("#screen .sector")
    box=s.locator("#screen #rest").bounding_box(); s.screenshot(path=SHOTS+"patrol-sector.png"); print("rest button bottom",box["y"]+box["height"])
    assert box["y"]+box["height"]<=667 and s.evaluate("document.documentElement.scrollWidth")<=375,box
    def st(): return s.evaluate("JSON.parse(localStorage.getItem('gt-table-_SOLO'))")["game"]
    def after(fn):
        n=st()["n"]; fn(); s.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-_SOLO')).game.n>{n}")
    g=st(); free=next(i for i in (g["sec"]+1,g["sec"]-1,g["sec"]+10,g["sec"]-10) if 0<=i<100 and str(i) not in g["objs"] and abs(i%10-g["sec"]%10)<2)
    s.click(f"#screen #s{free}"); after(lambda:s.click("#screen #move")); assert st()["sec"]==free
    after(lambda:s.click("#screen #scan")); s.click("#screen #map"); target=next(i for i,c in enumerate(st()["chart"]) if c and i!=st()["at"]); s.click(f"#screen #q{target}")
    s.screenshot(path=SHOTS+"patrol-chart.png"); after(lambda:s.click("#screen #warp")); assert st()["at"]==target
    s.wait_for_selector("#screen .sector"); g=st()
    if g["phase"]=="playing":
        s.click("#screen #shieldmenu"); after(lambda:s.click("#screen #up")); s.click("#screen #shieldmenu")
        s.click("#screen #beams"); s.screenshot(path=SHOTS+"patrol-beams.png"); after(lambda:s.click("#screen #beam200"))
    assert not errors,errors
    print("patrol_test passed"); b.close()
srv.shutdown()
