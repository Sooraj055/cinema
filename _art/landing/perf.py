import http.server,threading,functools,pathlib
from playwright.sync_api import sync_playwright
http.server.ThreadingHTTPServer.request_queue_size=128
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
root=pathlib.Path(__file__).resolve().parents[2]
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chromium',args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'])
    for run in range(3):
        pg=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2).new_page();pg.on('requestfailed',lambda r:print('failed',r.url,r.failure));pg.goto(f'http://127.0.0.1:{s.server_address[1]}/');pg.wait_for_timeout(1500)
        pg.context.new_cdp_session(pg).send('Emulation.setCPUThrottlingRate',{'rate':4});pg.wait_for_timeout(2500)
        r=pg.evaluate("""()=>new Promise(ok=>{const d=[];const t0=performance.now();let l=t0;document.querySelector('.tear-action').click();
          const f=()=>{const n=performance.now();d.push([Math.round(n-t0),Math.round(n-l)]);l=n;n-t0<6500?requestAnimationFrame(f):ok(d)};requestAnimationFrame(f)})""")
        print('frames',len(r),'slow [at ms, took ms]:',[x for x in r if x[1]>34]);pg.close()
    b.close()
