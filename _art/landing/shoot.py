import sys,io,http.server,threading,functools,pathlib
from playwright.sync_api import sync_playwright
from PIL import Image
http.server.ThreadingHTTPServer.request_queue_size=128
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
root=pathlib.Path(__file__).resolve().parents[2]
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
out=pathlib.Path(sys.argv[1]);w,h=map(int,sys.argv[2].split('x'));times=[int(t) for t in sys.argv[3].split(',') if t!='-']
# Freezes page time so every frame is captured at its exact moment.
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']);c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=w<700)
    pg=c.new_page();e=[];pg.on('pageerror',lambda x:e.append(str(x)));pg.on('console',lambda m:e.append(m.text) if m.type in('error','warning') else None)
    pg.clock.install();pg.goto(f'http://127.0.0.1:{s.server_address[1]}/');pg.wait_for_load_state('networkidle');pg.clock.pause_at(__import__('time').time()+5)
    def seek(ms):
        pg.clock.run_for(ms)
    anim="t=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=t})"
    shots=[];seek(3000);pg.evaluate(anim,3000);shots.append(pg.screenshot())
    pg.evaluate("document.querySelector('.tear-action').click()");prev=0
    for t in times:
        seek(t-prev);prev=t
        if t<3600: pg.evaluate(anim,t)
        shots.append(pg.screenshot())
    b.close()
ims=[Image.open(io.BytesIO(x)).convert('RGB') for x in shots];cols=int(sys.argv[4]) if len(sys.argv)>4 else len(ims);sc=float(sys.argv[5]) if len(sys.argv)>5 else 1
W,H=int(w*sc),int(h*sc);rows=-(-len(ims)//cols);sh=Image.new('RGB',(cols*(W+8),rows*(H+8)),'white')
for i,im in enumerate(ims): sh.paste(im.resize((W,H)),((i%cols)*(W+8),(i//cols)*(H+8)))
sh.save(out);print(e)
