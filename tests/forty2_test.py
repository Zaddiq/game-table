"""Dominoes 42: rules, whole games between computers, then people playing with computers."""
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
    h=page("table.html",375,667); h.goto(URL+"table.html?me=1&net=mem"); h.fill("#name","Dad"); h.fill("#code","bones"); h.select_option("#pick","forty2"); h.click("#open"); h.wait_for_selector("#screen #sit0")
    r=h.evaluate("""()=>{const G=Games.forty2,rnd=n=>Cards.randInt(n);const id=(a,b)=>a*(a+1)/2+b;const out=[];
      /* doubles trump: a lower double must follow a led double */
      out.push(G.legalOf(7,[id(2,2),id(6,5)],[{seat:0,d:id(5,5)}]).map(G.tile).join());
      /* sixes trump: 6-4 is not a four */
      out.push(G.legalOf(6,[id(6,4),id(4,1),id(3,0)],[{seat:0,d:id(4,4)}]).map(G.tile).join());
      out.push(G.winnerOf(6,[{seat:0,d:id(5,5)},{seat:1,d:id(6,0)},{seat:2,d:id(5,4)}]).seat);
      /* the double of the trump beats trump-6, and a computer holding both leads the double */
      const lead=G.newGame();G.start(lead,[{id:'a',name:'a'}],rnd);Object.assign(lead,{phase:'playing',t:4,high:{seat:1,bid:30},turn:1,trick:[],played:[]});lead.seats=['cpu0','cpu1','cpu2','cpu3'];
      lead.hands[1]=[id(6,4),id(4,4),id(1,0),id(2,0),id(3,1),id(5,1),id(6,1)];G.think(lead,rnd);
      if(G.winnerOf(4,[{seat:0,d:id(6,4)},{seat:1,d:id(4,4)}]).seat!==1||G.tile(lead.trick[0].d)!=='4-4')return 'double of trump: '+G.tile(lead.trick[0].d);
      /* 84 outbids 42 */
      const g=G.newGame();G.start(g,[{id:'a',name:'a'}],rnd);let s=g.turn;G.bid(g,s,42,rnd);s=g.turn;out.push(G.bidsFor(g).join());G.bid(g,s,84,rnd);G.bid(g,g.turn,0,rnd);G.bid(g,g.turn,0,rnd);out.push(g.phase,g.turn===s,G.mayLow(g));
      /* shaker must bid */
      const k=G.newGame();k.opts.stick=true;G.start(k,[{id:'a',name:'a'}],rnd);for(let i=0;i<3;i++)G.bid(k,k.turn,0,rnd);out.push(G.bidsFor(k).includes(0));
      /* many games of computers only */
      let hands=0,low=0,made=0,sets=0,two=0;
      for(let n=0;n<12;n++){const c=G.newGame();G.start(c,[{id:'z',name:'z'}],rnd);c.seats=['cpu0','cpu1','cpu2','cpu3'];let steps=0;
        while(c.phase!=='done'){if(c.phase==='over'){G.nextHand(c,rnd);continue}const before=c.marks[0]+c.marks[1];if(!G.think(c,rnd))return 'stuck '+c.phase;
          if(c.marks[0]+c.marks[1]>before){hands++;if(c.low)low++;if(c.high.bid===84)two++;/ made /.test(c.note)?made++:sets++;
            if(!c.low&&c.points[0]+c.points[1]>42)return 'points'}
          if(++steps>5000)return 'loop'}
        if(Math.max(...c.marks)<7)return 'ended early'}
      out.push([hands,made,sets,low,two]);return out}""")
    print("rules:",r)
    assert r[:3]==["2-2","4-1",1] and r[3]=="0,84" and r[4:7]==["calling",True,False] and r[7] is False,r
    k=page("phone.html",375,667); k.fill("#name","Kim"); k.fill("#code","bones"); k.click("#join"); k.wait_for_selector("#sit2")
    h.wait_for_function("document.querySelector('#who').textContent.includes('Kim')")
    k.click("#sit2"); h.wait_for_function("document.querySelector('#screen #sit2').textContent.includes('Kim')")
    h.click("#screen #sit0"); h.wait_for_function("document.querySelector('#screen #sit0').textContent.includes('Dad')")
    h.screenshot(path=SHOTS+"f42-seats.png")
    h.click("#screen #start")
    def st(): return h.evaluate("JSON.parse(localStorage.getItem('gt-table-BONES'))")["game"]
    hid=h.evaluate("sessionStorage.getItem('gt-netmem-uid')"); kid=k.evaluate("sessionStorage.getItem('gt-netmem-uid')")
    assert st()["seats"][0]==hid and st()["seats"][2]==kid and st()["seats"][1]=="cpu1",st()["seats"]
    k.wait_for_selector(".hand7 .bone")
    tree=h.evaluate("JSON.parse(localStorage.getItem('gt-netmem-tree')).rooms.GT_BONES")
    assert '"hands"' not in json.dumps(tree["pub"]),"hands leaked"
    assert set(k.evaluate("[...document.querySelectorAll('.hand7 .bone')].map(b=>+b.dataset.d)"))==set(st()["hands"][2])
    done=0; played=0; shot=False; t0=time.time()
    while done<2 and time.time()-t0<80:
        s=st()
        if s["phase"] in("over","done"):
            done+=1; n=s["n"]
            if done<2:
                h.screenshot(path=SHOTS+"f42-over.png"); h.click("#screen #next"); h.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-BONES')).game.n>{n}")
            continue
        who=s["seats"][s["turn"]]
        if who not in(hid,kid): h.wait_for_timeout(200); continue
        p,root=(h,"#screen ") if who==hid else (k,"")
        n=s["n"]
        if s["phase"]=="bidding":
            amount=30 if not s["high"] else 0
            p.wait_for_selector(root+f"#bid{amount}"); p.wait_for_timeout(150); p.screenshot(path=SHOTS+"f42-bid.png"); box=p.locator(root+"#bid").bounding_box(); assert box["y"]+box["height"]<=667,box; p.click(root+f"#bid{amount}"); p.click(root+"#bid:enabled")
        elif s["phase"]=="calling":
            p.wait_for_selector(root+"#call6"); p.wait_for_timeout(150); p.screenshot(path=SHOTS+"f42-call.png"); box=p.locator(root+".calls button").last.bounding_box(); assert box["y"]+box["height"]<=667,box; p.click(root+"#call6")
        else:
            sel=root+".hand7 button.bone:enabled"; p.wait_for_selector(sel); p.locator(sel).first.click()
            if not shot and len(s["trick"])>=2:
                shot=True; p.wait_for_timeout(200); p.screenshot(path=SHOTS+"f42-play.png"); box=p.locator(root+"#play").bounding_box(); print("play button",box)
            p.click(root+"#play:enabled"); played+=1
        h.wait_for_function(f"JSON.parse(localStorage.getItem('gt-table-BONES')).game.n>{n}")
    print("hands",done,"plays",played)
    assert done>=1 and played>0,(done,played,st()["phase"])
    p=page("table.html",375,667); p.goto(URL+"table.html?solo=1"); p.select_option("#pick","forty2"); p.click("#open"); p.click("#screen #start")
    p.wait_for_selector("#screen .hand7 .bone"); p.wait_for_selector("#screen #bid, #screen #play, #screen #call0, #screen #next",timeout=20000)
    p.screenshot(path=SHOTS+"f42-solo.png")
    t=page("table.html",1024,700); t.goto(URL+"table.html?net=mem"); t.fill("#code","slate"); t.select_option("#pick","forty2"); t.click("#open")
    q=page("phone.html",375,667); q.fill("#name","Al"); q.fill("#code","slate"); q.click("#join"); q.click("#start"); q.wait_for_selector(".hand7 .bone"); t.wait_for_timeout(3000); t.screenshot(path=SHOTS+"f42-table.png")
    assert not errors,errors
    print("forty2_test passed"); b.close()
srv.shutdown()
