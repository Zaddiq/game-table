"""Grid Command: rules, games between computers, then two phones and a tablet."""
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
    t=page("table.html",1024,700); t.goto(URL+"table.html?net=mem"); t.fill("#code","stars"); t.select_option("#pick","grid"); t.click("#open"); t.wait_for_function("window.Games&&Games.grid&&Games.grid.table")
    r=t.evaluate("""()=>{const G=Games.grid,rnd=n=>Cards.randInt(n),two=[{id:'a',name:'a'},{id:'b',name:'b'}],out=[];
      const habit=(who,orbit)=>{const g=G.newGame();g.opts={level:2,cpus:1,orbit};G.start(g,who,rnd);return g.habit};
      if(!habit([two[0]],1)||habit(two,1)||habit([two[0]],2))return 'habit';
      const set=(level)=>{const g=G.newGame();g.opts={level:{basic:1,inter:2,adv:3}[level],cpus:0};G.start(g,two,rnd);g.turn=0;g.planets=g.planets.map(()=>[]);return g};
      let g=set('basic'),[a,b]=g.players;
      /* a shot runs down a line, a planet stops it, a ship on the planet can still be hit */
      a.cell=0;b.cell=3;g.planets[a.sector]=[1];G.act(g,'a',{a:'fire',dir:'right'},rnd);out.push([a.energy,b.energy]);
      g.turn=0;b.cell=1;G.act(g,'a',{a:'fire',dir:'right'},rnd);out.push([a.energy,b.energy,b.cell!==1]);
      /* moving is free in combat and cannot leave the sector */
      g.turn=0;a.cell=0;b.cell=15;out.push(G.act(g,'a',{a:'move',dir:'up'},rnd),G.act(g,'a',{a:'move',dir:'down'},rnd),a.energy,a.cell);
      /* galaxy: move costs 1, black hole 3, power star +5; red alert allows only stations or evading */
      g=set('inter');[a,b]=g.players;g.hole=1;g.star=4;a.sector=0;b.sector=15;G.act(g,'a',{a:'move',dir:'right'},rnd);out.push(a.energy);
      g.turn=0;a.sector=0;G.act(g,'a',{a:'move',dir:'down'},rnd);out.push(a.energy,g.star!==4);
      g.turn=0;a.sector=15;g.star=0;out.push(G.act(g,'a',{a:'move',dir:'up'},rnd),G.act(g,'a',{a:'evade'},rnd),a.energy,G.dist(a.sector,15));
      /* the power-up follows its circuit, skipping the black hole */
      g=set('inter');g.habit=true;[a,b]=g.players;g.warps=[];g.hole=G.ORBIT[1];g.star=G.ORBIT[0];b.sector=15;a.sector=G.dist(g.star,1)===1?1:4;G.act(g,'a',{a:'move',dir:a.sector===1?'left':'up'},rnd);if(g.star!==G.ORBIT[2]||new Set(G.ORBIT).size!==16)return 'orbit '+g.star;
      /* the last ship with energy wins */
      g=set('basic');[a,b]=g.players;a.cell=0;b.cell=12;b.energy=3;G.act(g,'a',{a:'fire',dir:'down'},rnd);out.push(g.phase,g.winner);
      /* whole games between computers */
      const stats={};for(const level of ['basic','inter','adv']){let turns=0;for(let n=0;n<40;n++){const c=G.newGame();c.opts={level:{basic:1,inter:2,adv:3}[level],cpus:3};G.start(c,[{id:'z',name:'z'}],rnd);c.players[c.players.findIndex(p=>p.id==='z')].id='cpu9';let s=0;
        while(c.phase==='playing'){if(!G.think(c,rnd))return 'stuck '+level;if(++s>20000)return 'loop '+level}turns+=s}stats[level]=Math.round(turns/40)}
      out.push(stats);return out}""")
    print("rules:",r)
    assert r[:2]==[[9,10],[8,7,True]] and r[2:6]==[False,True,8,4],r
    assert r[6:13]==[16,20,True,False,True,18,1],r
    assert r[-3:-1]==["done","a"],r
    a=page("phone.html",375,667); a.fill("#name","Ann"); a.fill("#code","stars"); a.click("#join"); a.wait_for_selector("#start")
    k=page("phone.html",375,667); k.fill("#name","Kim"); k.fill("#code","stars"); k.click("#join"); k.wait_for_selector("#start")
    t.wait_for_function("document.body.textContent.includes('Kim')")
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-STARS'))")["game"]
    t.evaluate("document.querySelector('select[data-opt=level]').closest('details').open=true"); t.select_option("select[data-opt=level]","3"); a.wait_for_function("document.body.textContent.includes('Advanced level')")
    a.click("#start"); a.wait_for_selector(".leds"); k.wait_for_selector(".leds")
    g=st(); assert len(g["players"])==3,g["players"]
    pub=json.dumps(t.evaluate("JSON.parse(localStorage.getItem('gt-netmem-tree')).rooms.GT_STARS.pub"))
    assert not any(w in pub for w in ('planets','"cell"','sector')),pub
    ids={a.evaluate("sessionStorage.getItem('gt-netmem-uid')"):a,k.evaluate("sessionStorage.getItem('gt-netmem-uid')"):k}
    moves=0; shots=0; t0=time.time(); pic=False
    while moves<12 and time.time()-t0<60:
        g=st()
        if g["phase"]!="playing": break
        who=g["players"][g["turn"]]["id"]
        if who not in ids: t.wait_for_timeout(200); continue
        p=ids[who]; n=g["n"]; p.wait_for_selector("[data-cmd*='\"n\":%d}']"%n)
        if p.locator("#stations").count(): p.click("#stations")
        else:
            if not pic:
                pic=True; p.screenshot(path=SHOTS+"grid-turn.png"); box=p.locator("#go-down").bounding_box(); assert box["y"]+box["height"]<=667,box
                other=[q for q in ids.values() if q!=p][0]; other.screenshot(path=SHOTS+"grid-wait.png"); assert other.locator("#go-up").count()==0
            if p.locator("#mode-fire:enabled").count() and moves%2: p.click("#mode-fire"); shots+=1
            p.locator(".dpad button:enabled").first.click()
        moves+=1; t.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-STARS')).game.n>{n}")
    assert st()["level"]=="adv"
    print("moves",moves,"shots",shots,st()["level"],st()["log"])
    assert moves>=6
    t.screenshot(path=SHOTS+"grid-table.png")
    s=page("table.html",375,667); s.goto(URL+"table.html?solo=1"); s.select_option("#pick","grid"); s.click("#open"); s.click("#screen #start")
    s.wait_for_selector("#screen #go-up",timeout=20000); s.screenshot(path=SHOTS+"grid-solo.png")
    assert not errors,errors
    print("grid_test passed"); b.close()
srv.shutdown()
