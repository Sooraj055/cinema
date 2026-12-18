"""Render the Talkies social card using the same local fonts and artwork as the site."""
from pathlib import Path
import functools
import http.server
import threading
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_address[1]}'
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport={'width': 1200, 'height': 630})
        page.goto(url)
        page.set_content(f"""<!doctype html><html><head><style>
        @font-face{{font-family:Yatra;src:url('{url}/assets/fonts/yatra-one.woff2')}}
        @font-face{{font-family:Bebas;src:url('{url}/assets/fonts/bebas-neue.woff2')}}
        *{{box-sizing:border-box}}body{{margin:0;background:#124b39;color:#f0dfb9}}
        .card{{position:absolute;inset:22px;border:2px solid #efb934;display:flex;align-items:center;justify-content:space-between;padding:22px 40px}}
        .copy{{width:630px}}.label{{font:24px Bebas;letter-spacing:4px;color:#efb934}}
        h1{{font:100px/.95 Yatra;margin:22px 0;color:#efb934;text-shadow:3px 4px #b73526}}
        .poster{{height:540px;background:#efb934;border:3px solid #232b23;padding:8px}}
        .poster img{{height:100%;width:auto;display:block;border:2px solid #232b23}}
        </style></head><body><div class="card"><div class="copy">
        <div class="label">TALKIES PICTURES · WEDDING SPECIAL</div>
        <h1>Riya<br>&amp; Kabir</h1><div class="label">19 FEBRUARY 2027 · THRISSUR</div>
        </div><div class="poster"><img src="{url}/assets/art/hero-poster.webp"></div></div></body></html>""")
        page.evaluate('document.fonts.ready')
        page.locator('img').evaluate('(img) => img.decode()')
        page.screenshot(path=str(root / 'assets/og.jpg'), type='jpeg', quality=92)
        browser.close()
finally:
    server.shutdown()
