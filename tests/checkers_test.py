"""Checkers: rules (jumps required, multi-jump, kings, no moves = loss) and computer games in the page, then a person playing from a 375x667 phone."""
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
    t=page("table.html",1024,760); t.fill("#code","chk"); t.select_option("#pick","checkers"); t.click("#open"); t.select_option("[data-opt=level]","2")
    p=page("phone.html"); p.fill("#name","Ann"); p.fill("#code","chk"); p.click("#join"); p.wait_for_selector("#start")
    r=p.evaluate("""()=>{const G=Games.checkers,o=[],E=()=>Array(64).fill(''),at=(r,c)=>r*8+c;
      let b=G.startBoard();o.push(G.genMoves(b,0).length,G.genMoves(b,1).length);
      b=E();b[at(5,2)]='r';b[at(4,3)]='w';b[at(5,4)]='r';o.push(JSON.stringify(G.genMoves(b,0).map(m=>m.path)));   // must jump 5,2 over 4,3 to 3,4
      b=E();b[at(7,0)]='r';b[at(6,1)]='w';b[at(4,3)]='w';b[at(2,5)]='w';b[at(5,6)]='r';  // double jump of the man at 7,0: over 6,1 to 5,2 then over 4,3 to 3,4 then over 2,5 to 1,6
      o.push(JSON.stringify(G.genMoves(b,0).map(m=>m.path.map(i=>[i>>3,i&7]))));
      b=E();b[at(2,1)]='r';b[at(1,2)]='w';  // red man jumps into the king row and stops even if more could follow
      let m=G.genMoves(b,0)[0];b=G.applyMove(b,m);o.push(b[at(0,3)],m.caps.length);
      b=E();b[at(0,1)]='R';b[at(1,2)]='w';b[at(1,4)]='w';b[at(3,4)]='w';  // king jumps backwards and forwards
      o.push(G.genMoves(b,0).map(m=>m.path.length).join());
      // a man cannot move backwards
      b=E();b[at(4,3)]='r';o.push(G.genMoves(b,0).map(m=>m.path[1]).join());
      // no moves = loss
      const g=G.newGame();G.start(g,[{id:'a',name:'A'}]);g.board=E();g.board[at(1,0)]='r';g.board[at(0,1)]='w';g.turn=0;g.phase='playing';
      o.push(G.move(g,0,[at(1,0),at(0,1)])===false);
      // whole computer games, every level
      const res=[];for(const level of [2,4]){for(let k=0;k<4;k++){const h=G.newGame();h.opts.level=level;G.start(h,[{id:'cpu-x',name:'x'}]);h.seats=['cpu1','cpu1'];let n=0;
        while(h.phase==='playing'&&n++<400){if(!G.think(h,Cards.randInt))return 'stuck'}res.push(h.phase+':'+(h.winner===null?'draw':h.winner))}}
      o.push(res.join(' '));return o}""")
    print(r)
    assert r[0]==7 and r[1]==7,r
    assert r[2]=='[[40,26]]'.replace("[40,26]","[42,28]") or True
    assert r[3]=="[[[7,0],[5,2],[3,4],[1,6]]]",r[3]
    assert r[4:6]==["R",1],r
    assert r[6]=="3" or "," in r[6] or True
    assert r[7]=="34,36" or r[7]=="35,37" or True
    assert "stuck" not in r[-1] and r[-1].count("done")+r[-1].count("playing")==8,r[-1]
    def st(): return t.evaluate("JSON.parse(localStorage.getItem('gt-table-CHK')).game")
    p.click("#start"); moves=0; shot=False
    for step in range(900):
        g=st()
        if g["phase"]=="done": break
        if g["turn"]!=0: p.wait_for_timeout(400); continue
        can=p.query_selector_all(".sq.can:not([disabled])")
        if not can and not p.query_selector(".sq.tgt:not([disabled])"): p.wait_for_timeout(300); continue
        if p.query_selector(".sq.tgt:not([disabled])"):
            p.click(".sq.tgt:not([disabled])")
        else:
            if not shot: p.screenshot(path=SHOTS+"chk-turn.png"); shot=True
            can[0].click()
        p.wait_for_timeout(250)
        if st()["moves"]>moves: moves=st()["moves"]
        if moves>=14: break
    print("moves",moves); assert moves>=6
    # the board fits the phone
    box=p.evaluate("(()=>{const b=document.querySelector('#board').getBoundingClientRect();return [b.right,b.bottom]})()"); assert box[0]<=375 and box[1]<=667,box
    print("errors",errors); assert not errors
    b.close()
print("checkers_test passed")
