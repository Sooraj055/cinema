"""Real-time frames: real.py out.png WxH ms,ms.. [cols] [scale] ; each frame is a fresh run paused at that moment. 'p500' = page scrolled to 500 after the opening."""
import sys,http.server,threading,functools,io,pathlib
from playwright.sync_api import sync_playwright
from PIL import Image
http.server.ThreadingHTTPServer.request_queue_size=128
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
root=pathlib.Path(__file__).resolve().parents[2]
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
w,h=map(int,sys.argv[2].split('x'));T=sys.argv[3].split(',');cols=int(sys.argv[4]) if len(sys.argv)>4 else len(T);sc=float(sys.argv[5]) if len(sys.argv)>5 else 1
out=[];bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chromium',args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'])
    def fresh():
        pg=b.new_page(viewport={'width':w,'height':h});pg.on('pageerror',lambda e:bad.append(str(e)));pg.on('response',lambda r:bad.append(r.url) if r.status>399 else None)
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/');pg.wait_for_load_state('networkidle');return pg
    pg=None
    for t in T:
        if t[0]=='p':
            if not pg: pg=fresh();pg.wait_for_timeout(400);pg.click('[data-skip]',force=True);pg.wait_for_timeout(2300)
            pg.evaluate("y=>scrollTo({top:y,behavior:'instant'})",int(t[1:]));pg.wait_for_timeout(1300);out.append(pg.screenshot())
        else:
            q=fresh();q.wait_for_timeout(1000)
            q.evaluate("t=>{document.querySelector('.tear-action').click();setTimeout(()=>document.getAnimations().forEach(a=>a.pause()),t)}",int(t));q.wait_for_timeout(int(t)+50);out.append(q.screenshot());q.close()
    b.close()
im=[Image.open(io.BytesIO(x)).convert('RGB') for x in out];W,H=int(w*sc),int(h*sc);R=-(-len(im)//cols);S=Image.new('RGB',(cols*(W+8),R*(H+8)),'white')
for i,x in enumerate(im): S.paste(x.resize((W,H)),(i%cols*(W+8),i//cols*(H+8)))
S.save(sys.argv[1]);print(bad)
