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

# every visible piece of text against the nearest solid background behind it; colours are resolved by a 1px canvas
CONTRAST = '''() => {
  const g = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
  const rgba = c => { g.clearRect(0, 0, 1, 1); g.fillStyle = c; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data] };
  const lum = c => { const v = c.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4 }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] };
  const ground = e => { for (; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 200) return c } return [255, 255, 255] };
  const ratio = (a, b) => { a = lum(a); b = lum(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) };
  const bad = {};
  for (const e of document.querySelectorAll('body *')) {
    if (e.disabled || e.closest('svg,.vh') || !e.checkVisibility()) continue;
    const tests = [];
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) tests.push(getComputedStyle(e).color);
    const pre = getComputedStyle(e, '::before'); if (/[a-z]/i.test(pre.content.replace('none', '').replace('normal', ''))) tests.push(pre.color);
    for (const c of tests) { const r = ratio(rgba(c), ground(e)); if (r < 4.5) bad[(e.closest('[id]') || {}).id + ' ' + e.tagName + '.' + e.className] = r.toFixed(2) }
  }
  return bad }'''
OPEN_ALL = "document.querySelectorAll('details').forEach(d => d.open = true)"
SHUT_ALL = "document.querySelectorAll('details.fold').forEach(d => d.open = false)"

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
        ink = "(() => { const c = document.getElementById('cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200) n++; return n })()"
        page.wait_for_timeout(900); a = page.evaluate(ink); skip = page.locator('#skip').is_visible()
        page.wait_for_function("document.getElementById('skip').hidden", timeout=15000); b = page.evaluate(ink)
        check('the ant draws the first plate, then stops', skip and 0 < a < b, f'{a:,} → {b:,} light pixels')
        fits = "(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), innerHeight] })()"
        f = page.evaluate(fits); check('whole plate panel fits the first screen', f[0] >= 0 and f[1] <= f[2], str(f))
        page.evaluate('scrollTo(0, 60)'); page.wait_for_timeout(150)
        check('first plate draws', page.locator('#tag').text_content().startswith('1/18439'))
        page.wait_for_function("/plates,/.test(document.getElementById('gstat').textContent)", timeout=90000)
        page.wait_for_function("/R²/.test(document.getElementById('predout').textContent)", timeout=90000)
        check('grid builds and models train', True, page.locator('#gstat').text_content()[:60])
        fams = page.evaluate("[...document.querySelectorAll('#mx .rh b')].map(b => b.textContent).join(', ')")
        check('default grid is 4-fold plates only', 'Knot' not in fams and 'Cross' in fams, fams)
        n0 = page.locator('#gtab .pt').count(); page.click('#gtabmore'); n1 = page.locator('#gtab .pt').count()
        check('plate list starts short and grows on request', n0 == 24 and n1 == 72, f'{n0} → {n1} plates')
        page.click('#gtab .pt >> nth=2'); key = page.locator('#gtab .pt >> nth=2').text_content()
        txt = page.locator('#gtab .pd').text_content()
        check('tapping a plate shows its details', key in txt and 'Uniqueness' in txt, txt[:60]); shot(page, 'explore-detail')
        page.click('#gtab .pd button >> nth=0'); page.wait_for_timeout(700)
        check('details open the plate', page.locator('#tag').text_content().startswith(key))
        info = page.locator('details[data-k=p-info]').text_content()
        check('plate details keep the bits, drop stitch counts and the shape guess', 'repeating:' in info and 'Stitches' not in info and 'Aida' not in info and 'shape guess' not in info)
        page.fill('#n', '18439'); page.press('#n', 'Enter'); page.wait_for_timeout(300)
        check('clusters and uniqueness come back from the grid worker', page.evaluate("document.querySelectorAll('#legend button').length > 0 && document.querySelectorAll('#gtab .pt').length > 0"))
        opened = page.evaluate("[...document.querySelectorAll('details.fold')].filter(d => d.open).map(d => d.dataset.k).join(' ')")
        check('first visit opens only the main sections', opened == 'picks-sec grid-sec breed-sec', opened)
        shot(page, 'desktop-light' if page.evaluate("matchMedia('(prefers-color-scheme: dark)').matches") is False else 'desktop-dark')

        check('a labelled plate says it was named by eye', page.locator('#kind').text_content() == 'Pierced wheel' and 'by eye' in page.locator('#kalt').text_content())
        # downloads in every view
        page.click('#morebox > summary'); page.click('#savebox > summary')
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
        page.goto(base + '#survey-sec'); page.wait_for_timeout(600)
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
        page.evaluate(SHUT_ALL); page.click('nav a[href="#research-sec"]'); page.wait_for_timeout(500)
        check('section link opens a collapsed section', page.evaluate("document.querySelector('#research-sec > details').open"))
        page.evaluate(SHUT_ALL); page.goto(base + '#paper-sec'); page.wait_for_timeout(800)
        check('link to a sub-section opens it and its section', page.evaluate("document.getElementById('paper-sec').open && document.querySelector('#picks-sec > details').open && document.querySelectorAll('#gallery canvas').length > 0"))
        page.evaluate(OPEN_ALL)
        page.wait_for_function("/plates,/.test(document.getElementById('gstat').textContent)", timeout=90000); page.wait_for_timeout(500)

        # themes
        for scheme in ('light', 'dark'):
            page.emulate_media(color_scheme=scheme); page.wait_for_timeout(100)
            bg = page.evaluate("getComputedStyle(document.body).backgroundColor")
            check(f'{scheme} theme applies', bg in (('rgb(238, 241, 238)',) if scheme == 'light' else ('rgb(23, 37, 44)',)), bg)
            low = page.evaluate(CONTRAST); check(f'all text is readable in the {scheme} theme (contrast 4.5 or more)', not low, str(low)[:400])
            shot(page, 'theme-' + scheme)

        # phone
        page.set_viewport_size({'width': 390, 'height': 844}); page.goto('about:blank'); page.goto(base); page.wait_for_timeout(300)
        f = page.evaluate(fits); check('whole plate panel fits a phone screen', f[1] <= f[2], str(f))
        page.wait_for_function("/plates,/.test(document.getElementById('gstat').textContent)", timeout=90000)
        over = page.evaluate("[document.documentElement.scrollWidth, document.documentElement.clientWidth]")
        check('no sideways scroll on a phone', over[0] <= over[1], str(over))
        g = page.evaluate("(() => { const s = document.getElementById('mx').parentElement; return [s.scrollWidth, s.clientWidth] })()")
        check('grid fits a phone without sideways scrolling', g[0] <= g[1] + 1, str(g))
        page.evaluate("document.getElementById('grid-sec').scrollIntoView()"); page.wait_for_timeout(300); shot(page, 'phone-grid')
        page.emulate_media(color_scheme='light'); low = page.evaluate(CONTRAST); check('all text is readable on a phone', not low, str(low)[:400])

        # reduced motion
        calm = browser.new_context(reduced_motion='reduce').new_page(); calm.goto(base)
        calm.wait_for_function("document.getElementById('kind').textContent !== '–'", timeout=30000)
        check('no opening animation when motion is reduced', not calm.locator('#skip').is_visible())

        check('no page errors', not errors, '; '.join(errors)[:300])
        browser.close()
    httpd.shutdown()
    failed = [r for r in results if not r[1]]
    print(f'\n{len(results) - len(failed)} passed, {len(failed)} failed')
    sys.exit(1 if failed else 0)

if __name__ == '__main__':
    main()
