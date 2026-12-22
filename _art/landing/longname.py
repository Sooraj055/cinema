import http.server,threading,functools,pathlib
from playwright.sync_api import sync_playwright
http.server.ThreadingHTTPServer.request_queue_size=128
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
root=pathlib.Path(__file__).resolve().parents[2]
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
cfg=(root/'js/config.js').read_text(encoding='utf8').replace('groom: "Kabir"','groom: "Krishnanunni"').replace('bride: "Riya"','bride: "Lakshmipriya"')
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in((360,740),(1440,900)):
        pg=b.new_page(viewport={'width':w,'height':h});pg.route('**/config.js*',lambda r:r.fulfill(body=cfg,content_type='text/javascript; charset=utf-8'))
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/');pg.wait_for_timeout(600);pg.click('[data-skip]',force=True);pg.wait_for_timeout(2300)
        r=pg.evaluate("(()=>{const b=[...document.querySelectorAll('#couple .name')].map(n=>n.getBoundingClientRect());return [Math.round(Math.min(...b.map(x=>x.left))),Math.round(Math.max(...b.map(x=>x.right)))]})()");print('long names',w,'span',r,'fits',r[0]>=0 and r[1]<=w)
    b.close()
