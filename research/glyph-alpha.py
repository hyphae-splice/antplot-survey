"""Rasterises the atlas glyphs (js/content.js) to 128 x 128 alpha masks in headless Chromium,
for shape-steer.js. Writes research/glyph-alpha.json.

    pip install playwright && python -m playwright install chromium
    python research/glyph-alpha.py
"""
import json, os, subprocess
from playwright.sync_api import sync_playwright
here = os.path.dirname(os.path.abspath(__file__))
G = json.loads(subprocess.check_output(['node', '-e', "import('../js/content.js').then(m=>process.stdout.write(JSON.stringify(m.GLYPH)))"], cwd=here))
JS = """async (G)=>{const out={};for(const [k,v] of Object.entries(G)){const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="128" height="128">${v.replaceAll('currentColor','#000')}</svg>`;
 const img=new Image();await new Promise(r=>{img.onload=r;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.drawImage(img,0,0);const d=g.getImageData(0,0,128,128).data;out[k]=Array.from({length:128*128},(_,i)=>d[i*4+3])}return out}"""
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_page(); r = p.evaluate(JS, G); b.close()
json.dump(r, open(os.path.join(here, 'glyph-alpha.json'), 'w'))
print(len(r), 'glyphs')
