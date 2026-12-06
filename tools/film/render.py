#!/usr/bin/env python3
"""The opening film rendered to video (v183): the game's own film (replica/js/cine.js) stepped frame by frame in headless Chrome at
film quality - three sub-frames averaged per frame for motion blur, the filmic grade, nothing on screen but the picture - then
encoded with ffmpeg to replica/media/intro.mp4. The narration and the subtitles are added live when it plays (they follow the
video's clock). Usage: render.py OUTDIR [start_frame end_frame] [W H]  (frames as PNGs; encode.sh joins them)."""
import asyncio, sys, os, io, time
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
F0 = int(sys.argv[2]) if len(sys.argv) > 2 else 0; F1 = int(sys.argv[3]) if len(sys.argv) > 3 else 10**9
W, H = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (1280, 720)
FPS, SUB = 24, int(os.environ.get('SUB', '1'))
JIT = [(0.0, 0.0)] if SUB == 1 else [(-0.33, -0.25), (0.33, -0.1), (0.0, 0.35)]
def grade(a, seed):   # (v200) the film grade: a gentle S-curve, cool shadows and warm highlights, a little less saturation, fine grain
    x = a / 255.0
    x = x + (x * x * (3 - 2 * x) - x) * 0.28
    L = (x[..., 0] * 0.2126 + x[..., 1] * 0.7152 + x[..., 2] * 0.0722)[..., None]
    x = L + (x - L) * 0.9
    x = x + (1 - L) * np.array([-0.018, 0.004, 0.026]) * (1 - L) + L * L * np.array([0.03, 0.012, -0.024])
    rng = np.random.default_rng(seed); x = x + rng.normal(0, 0.011, x.shape[:2])[..., None] * (1.1 - L * 0.6)
    return np.clip(x * 255.0, 0, 255)
HIDE = 'body > *:not(canvas):not(#gl):not(.gl){visibility:hidden!important} #cineBars,#cineCap,#cineTitle,#cineBig,#cineRed{display:none!important}'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        await ctx.add_init_script("try{localStorage.setItem('replica.view','first')}catch(e){}; window.__SHS=" + os.environ.get('SHS', '4096'))
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto('http://localhost:8765/replica/index.html' + os.environ.get('QS', '')); await pg.wait_for_function('window.__state', timeout=600000)
        await pg.evaluate('()=>{localStorage.removeItem("replica.game");}'); await pg.evaluate('()=>BC.game.begin("y11")')
        try: await pg.wait_for_function('BC.cine && BC.cine.on', timeout=30000)
        except Exception: pass
        await pg.evaluate('()=>{ if (BC.cine && BC.cine.on) BC.cine.skip(); }')
        try: await pg.wait_for_function('!(BC.cine && BC.cine.on)', timeout=30000)
        except Exception: pass
        await pg.wait_for_timeout(3000)
        dur = await pg.evaluate('()=>{ var R=BC.replica.R; R.maxPix=1e9; if (R.setShadowSize) R.setShadowSize(+(window.__SHS || 4096)); R.pcf = 1; return BC.cine.renderBegin(); }')
        await pg.add_style_tag(content=HIDE)
        n = int(dur * FPS); print('duration', dur, 'frames', n, flush=True)
        # warm-up: step through the first moments so the grass and the shadows are settled
        await pg.evaluate('(t)=>{ for (var k = 0; k < 12; k++) { BC.cine.renderAt(t); BC.step(1/72); } }', F0 / FPS)
        if os.environ.get('TEST'):
            for tt in [float(q) for q in os.environ['TEST'].split(',')]:
                for k in range(6): await pg.evaluate('(t)=>{ BC.cine.renderAt(t); BC.step(1/72); }', tt + k / 72)
                png = await pg.screenshot(type='png'); a = np.asarray(Image.open(io.BytesIO(png)).convert('RGB'), dtype=np.float32)
                Image.fromarray(grade(a, 1).astype(np.uint8)).save(os.path.join(OUT, 't%05.1f.png' % tt))
            print('ERR', errs[:4]); await b.close(); return
        if os.environ.get('PROBE'):
            for k in range(4):
                a = time.time(); await pg.evaluate('(t)=>{ BC.cine.renderAt(t); BC.step(1/72); }', 3 + k / 72); b2 = time.time()
                png = await pg.screenshot(type='png'); c2 = time.time(); jpg = await pg.screenshot(type='jpeg', quality=95); d2 = time.time()
                g = await pg.evaluate('()=>{ var a = performance.now(); BC.step(1/72); var gl = BC.replica.R.gl; var px = new Uint8Array(4); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); return performance.now() - a; }')
                print('step %.2f png %.2f jpg %.2f step+finish %.0fms' % (b2 - a, c2 - b2, d2 - c2, g), flush=True)
            await b.close(); return
        t0 = time.time()
        for f in range(F0, min(F1, n)):
            acc = None
            if os.path.exists(os.path.join(OUT, 'f%05d.png' % f)): continue   # (resumable)
            for s in range(SUB):
                t = (f + (s + 0.5) / SUB * 0.5 - 0.25) / FPS   # (a 180-degree shutter: the sub-frames spread over half the frame's time)
                j = JIT[s]   # (and each a third of a pixel apart: the average smooths every edge)
                await pg.evaluate('(a)=>{ BC.replica.R.jitter = [a[1] * 2 / a[3], a[2] * 2 / a[4]]; BC.cine.renderAt(a[0]); BC.step(1/72); }', [t, j[0], j[1], W, H])
                png = await pg.screenshot(type='png')
                a = np.asarray(Image.open(io.BytesIO(png)).convert('RGB'), dtype=np.float32); acc = a if acc is None else acc + a
            Image.fromarray(np.clip(grade(acc / SUB, f) + 0.5, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'f%05d.png' % f))
            if f % 24 == 0: print('frame', f, '/', n, '%.1fs/frame' % ((time.time() - t0) / max(1, f - F0 + 1)), flush=True)
        print('ERR', errs[:4]); await b.close()
asyncio.run(main())
