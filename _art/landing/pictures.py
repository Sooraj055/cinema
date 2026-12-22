"""WhatsApp preview and studio-site shots, taken from the live design. pictures.py <out folder>"""
import sys,io,http.server,threading,functools,pathlib
from playwright.sync_api import sync_playwright
from PIL import Image
http.server.ThreadingHTTPServer.request_queue_size=128
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
root=pathlib.Path(__file__).resolve().parents[2];out=pathlib.Path(sys.argv[1])
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
def save(pg,name,q): Image.open(io.BytesIO(pg.screenshot())).convert('RGB').save(out/name,quality=q,optimize=True,progressive=True)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chromium',args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2);pg.goto(f'http://127.0.0.1:{s.server_address[1]}/');pg.wait_for_timeout(5000)
    save(pg,'general-design-8.jpg',88);pg.click('[data-skip]');pg.wait_for_timeout(2600);save(pg,'general-design-8-hero.jpg',88);pg.close()
    pg=b.new_page(viewport={'width':1200,'height':630},device_scale_factor=1);pg.goto(f'http://127.0.0.1:{s.server_address[1]}/');pg.wait_for_timeout(1500);pg.click('[data-skip]',force=True)
    pg.add_style_tag(content='.site-header,.hero-base{display:none!important}.titles{top:38px}.hero h1{font-size:128px!important}.film-tag{font-size:28px}.hero-date{font-size:21px}.scene-shade{opacity:.4}.scene-art{margin-top:6px}')
    pg.wait_for_timeout(2600);save(pg,'og.jpg',86);b.close()
