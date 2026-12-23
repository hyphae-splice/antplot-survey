"""Browser smoke test: serves the site locally and drives it in headless Chromium.

Checks page errors, the first plate, the grid and models, real PNG and SVG downloads in
every view, share links (including bred children), the survey worker, both colour themes,
phone layout, tips and section links.

    pip install playwright && python -m playwright install chromium
    python tests/smoke.py [--shots DIR] [--url URL]

With --url it tests a deployed copy (such as the GitHub Pages site) instead of serving this folder.
"""
import http.server, os, socketserver, sys, threading, xml.etree.ElementTree as ET
from functools import partial
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else None
URL = sys.argv[sys.argv.index('--url') + 1] if '--url' in sys.argv else None
results = []

def check(name, ok, detail=''):
    results.append((name, bool(ok), detail))
    print(('PASS ' if ok else 'FAIL ') + name + (f' — {detail}' if detail else ''), flush=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()

def serve():
    httpd = socketserver.TCPServer(('127.0.0.1', 0), partial(Quiet, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f'http://127.0.0.1:{httpd.server_address[1]}/'

def shot(page, name):
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True); page.screenshot(path=os.path.join(SHOTS, name + '.png'))

def main():
    httpd, base = serve()
    if URL: base = URL if URL.endswith('/') else URL + '/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1200, 'height': 800}, accept_downloads=True)
        ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=base.rstrip('/'))
        page = ctx.new_page(); errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
        page.goto(base)
        page.wait_for_function("document.getElementById('kind').textContent !== '–'", timeout=30000)
        check('first plate draws', page.locator('#tag').text_content().startswith('1/18439'))
        page.wait_for_function("/plates,/.test(document.getElementById('gstat').textContent)", timeout=90000)
        page.wait_for_function("/R²/.test(document.getElementById('predout').textContent)", timeout=90000)
        check('grid builds and models train', True, page.locator('#gstat').text_content()[:60])
        n0 = page.locator('#gtab tr').count(); page.click('#gtabmore'); n1 = page.locator('#gtab tr').count()
        check('plate list starts short and grows on request', n0 == 20 and n1 == 60, f'{n0} → {n1} rows')
        check('clusters and uniqueness come back from the grid worker', page.evaluate("document.querySelectorAll('#legend button').length > 0 && /pct/.test(document.getElementById('gtab').textContent)"))
        opened = page.evaluate("[...document.querySelectorAll('details.fold')].filter(d => d.open).map(d => d.dataset.k).join(' ')")
        check('first visit opens only the main sections', opened == 'grid-sec breed-sec picks-sec', opened)
        shot(page, 'desktop-light' if page.evaluate("matchMedia('(prefers-color-scheme: dark)').matches") is False else 'desktop-dark')

        # downloads in every view
        for view, idx in (('px', 0), ('chart', 1), ('weave', 2)):
            page.click(f'#views button >> nth={idx}'); page.wait_for_timeout(300)
            with page.expect_download() as d: page.click('#dlpng')
            path = d.value.path(); data = open(path, 'rb').read()
            check(f'PNG download ({view})', data[:8] == b'\x89PNG\r\n\x1a\n' and len(data) > 1000, f'{d.value.suggested_filename}, {len(data):,} bytes')
            with page.expect_download() as d: page.click('#dlsvg')
            txt = open(d.value.path(), encoding='utf-8').read()
            try: ok = ET.fromstring(txt).tag.endswith('svg')
            except ET.ParseError: ok = False
            check(f'SVG download ({view})', ok and len(txt) > 500, f'{d.value.suggested_filename}, {len(txt):,} bytes')

        # share links
        check('hash carries view and palette', page.evaluate('location.hash') == '#n18439-vweave')
        page.goto(base + '#n4943-vchart-pgilded-d1'); page.wait_for_timeout(800)
        pressed = lambda sel: page.locator(f'{sel} [aria-pressed=true]').first.text_content()
        check('share link restores plate and settings', page.locator('#tag').text_content().startswith('1/4943')
              and pressed('#views') == 'Pattern chart' and pressed('#pals') == 'Gilded' and pressed('#dirs') == 'Right')
        page.goto(base + '#n-2207'); page.wait_for_timeout(600)
        check('links from earlier versions still open', page.locator('#tag').text_content().startswith('1/2207'))

        # breeding, child link
        page.evaluate("document.getElementById('breed-sec').scrollIntoView()")
        page.click('#breed'); page.wait_for_function("document.querySelectorAll('#kids .kid').length >= 8", timeout=60000)
        page.locator('#kids .kb button', has_text='Link').first.click(); page.wait_for_timeout(300)
        url = page.evaluate('navigator.clipboard.readText()')
        check('child link copied', '#b' in url, url[:70] + '…')
        page.goto(base + '#' + url.split('#', 1)[1]); page.wait_for_timeout(800)
        check('child link reopens the child', page.locator('#tag').text_content().startswith('Shared plate'))

        # shape steering
        page.goto(base); page.wait_for_function("/R²/.test(document.getElementById('predout').textContent)", timeout=90000)
        page.select_option('#baim', 'shape'); page.select_option('#bshape', 'chakana')
        page.click('#breed'); page.wait_for_function("/match/.test(document.getElementById('kids').textContent)", timeout=120000)
        check('shape-steered breeding scores children', True)

        # survey worker
        page.click('nav a[href="#survey-sec"]')
        page.wait_for_function("document.getElementById('spstats').textContent.length > 0 && document.getElementById('svstats').textContent.length > 0", timeout=120000)
        sp = page.locator('#spstats').text_content()
        check('survey runs in its worker', '29.' in sp, sp[:40])
        with page.expect_download() as d: page.click('#svcsv')
        head = open(d.value.path(), encoding='utf-8').readline().strip()
        check('survey CSV downloads', head == 'n,period,ones,net_turn_degrees,kind', head)

        # tips and section links
        page.evaluate('scrollTo(0,0)'); page.hover('header .tip'); page.wait_for_timeout(200)
        box = page.locator('header .tipt').bounding_box()
        check('tip shows on hover, inside the window', box is not None and box['x'] >= 0 and box['x'] + box['width'] <= 1200)
        page.click('#fcol'); page.click('nav a[href="#ml-sec"]'); page.wait_for_timeout(500)
        check('section link opens a collapsed section', page.evaluate("document.querySelector('#ml-sec details').open"))
        page.click('#fcol'); page.goto(base + '#paper-sec'); page.wait_for_timeout(800)
        check('link to a sub-section opens it and its section', page.evaluate("document.getElementById('paper-sec').open && document.querySelector('#picks-sec > details').open && document.querySelectorAll('#gallery canvas').length > 0"))
        page.click('#fexp')

        # themes
        for scheme in ('light', 'dark'):
            page.emulate_media(color_scheme=scheme); page.wait_for_timeout(100)
            bg = page.evaluate("getComputedStyle(document.body).backgroundColor")
            check(f'{scheme} theme applies', bg in (('rgb(238, 241, 238)',) if scheme == 'light' else ('rgb(23, 37, 44)',)), bg)
            shot(page, 'theme-' + scheme)

        # phone
        page.set_viewport_size({'width': 390, 'height': 844}); page.goto(base)
        page.wait_for_function("/plates,/.test(document.getElementById('gstat').textContent)", timeout=90000)
        over = page.evaluate("[document.documentElement.scrollWidth, document.documentElement.clientWidth]")
        check('no sideways scroll on a phone', over[0] <= over[1], str(over))
        g = page.evaluate("(() => { const s = document.getElementById('mx').parentElement; return [s.scrollWidth, s.clientWidth] })()")
        check('grid fits a phone without sideways scrolling', g[0] <= g[1] + 1, str(g))
        page.evaluate("document.getElementById('grid-sec').scrollIntoView()"); page.wait_for_timeout(300); shot(page, 'phone-grid')

        check('no page errors', not errors, '; '.join(errors)[:300])
        browser.close()
    httpd.shutdown()
    failed = [r for r in results if not r[1]]
    print(f'\n{len(results) - len(failed)} passed, {len(failed)} failed')
    sys.exit(1 if failed else 0)

if __name__ == '__main__':
    main()
