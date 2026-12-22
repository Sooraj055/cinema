import http.server,threading,functools,pathlib,time
from playwright.sync_api import sync_playwright
http.server.ThreadingHTTPServer.request_queue_size=128
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
root=pathlib.Path(__file__).resolve().parents[2]
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{s.server_address[1]}/'
O="document.querySelector('.opening').open"
with sync_playwright() as p:
    b=p.chromium.launch(channel='chromium',args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'])
    def page(**k):
        pg=b.new_context(viewport={'width':390,'height':844},**k).new_page();pg.bad=[];pg.on('pageerror',lambda e:pg.bad.append(str(e)));pg.on('response',lambda r:pg.bad.append(r.url) if r.status>399 else None);pg.goto(U);pg.wait_for_load_state('networkidle');return pg
    pg=page(device_scale_factor=2)
    print('gpu',pg.evaluate("(()=>{const g=document.createElement('canvas').getContext('webgl');const e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()"))
    c=pg.context.new_cdp_session(pg);c.send('Emulation.setCPUThrottlingRate',{'rate':4});pg.wait_for_timeout(1500)
    pg.evaluate("()=>{window.D=[];let l=performance.now();const f=n=>{D.push(n-l);l=n;D.length<400&&requestAnimationFrame(f)};requestAnimationFrame(f)}")
    pg.click('.tear-action');t=time.time();pg.wait_for_function('!'+O);print('tap to site',round(time.time()-t,2),'s')
    d=pg.evaluate('D');print('4x slower CPU: frames',len(d),'median',round(sorted(d)[len(d)//2],1),'over 34ms:',sum(x>34 for x in d),'worst',round(max(d)))
    c.send('Emulation.setCPUThrottlingRate',{'rate':1})
    print('sideways',pg.evaluate('document.documentElement.scrollWidth-innerWidth'),'errors',pg.bad)
    pg.click('[data-replay]');pg.wait_for_timeout(300);print('replay opens',pg.evaluate(O))
    pg.wait_for_timeout(1500);pg.click('.opening-ticket');pg.wait_for_timeout(1000);pg.mouse.click(200,400);pg.wait_for_timeout(100);print('second tap closes',not pg.evaluate(O))
    pg.click('[data-replay]');pg.wait_for_timeout(300);pg.keyboard.press('Escape');pg.wait_for_timeout(100);print('escape closes',not pg.evaluate(O))
    pg=page();pg.wait_for_timeout(1800);pg.click('[data-skip]');print('skip closes',not pg.evaluate(O))
    pg=page(reduced_motion='reduce');pg.wait_for_timeout(300);pg.screenshot(path=str(root/'_art/landing/_r.png'));pg.click('.tear-action');print('reduced closes',not pg.evaluate(O),pg.bad)
    b.close()
