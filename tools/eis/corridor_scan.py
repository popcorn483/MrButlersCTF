# corridors on every storey: where the walls leave a passage, does the furniture (or anything else solid) leave a walker room to pass?
import asyncio, json, base64, numpy as np
from playwright.async_api import async_playwright
JS = r'''(Y) => { var Rp = BC.replica, W = Rp.W, C = W.cols, G = 0.25, X0 = -135, Z0 = -215, NX = 880, NZ = 1040, RAD = 0.3;
  var A = new Uint8Array(NX * NZ);   // 0 not this storey / outdoors, 1 wall-blocked, 2 furniture-blocked only, 3 free
  for (var j = 0; j < NZ; j++) for (var i = 0; i < NX; i++) { var x = X0 + (i + 0.5) * G, z = Z0 + (j + 0.5) * G, k = j * NX + i;
    var f = Rp.floorUnder(x, z, Y + 0.05, 0.05); if (Math.abs(f - Y) > 0.5) continue;
    var L = Rp.nearAll(x, z, RAD + 0.05), roof = false, wb = false, fb = false;
    for (var q = 0; q < L.length; q++) { var c = L[q];
      if ((c.kind === 3 || c.kind === 4) && c.y0 > f + 2.0 && c.y0 < f + 9) { var l0 = C.local(c, x, z); if (Math.abs(l0[0]) <= c.hw && Math.abs(l0[1]) <= c.hd) roof = true; continue; }
      if (c.kind === 3 || c.kind === 4 || c.kind === 5) continue; if (c.y1 <= f + 0.42 || c.y0 >= f + 1.75) continue;
      var l = C.local(c, x, z), qx = Math.max(-c.hw, Math.min(c.hw, l[0])), qz = Math.max(-c.hd, Math.min(c.hd, l[1]));
      if (Math.hypot(l[0] - qx, l[1] - qz) < RAD) { if (c.kind === 1 || c.kind === 2 || c.kind === 8) wb = true; else fb = true; } }
    if (!roof) continue; A[k] = wb ? 1 : fb ? 2 : 3; }
  var s = ''; for (var k2 = 0; k2 < A.length; k2 += 8192) s += String.fromCharCode.apply(null, A.subarray(k2, k2 + 8192)); return btoa(s); }'''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 320, 'height': 180})
        await pg.goto('http://localhost:8765/replica/index.html?fly=1'); await pg.wait_for_function('window.__state', timeout=240000)
        for Y in [-4.15, 0, 4.15, 2.81, 7.58]:
            r = await pg.evaluate(JS, Y); a = np.frombuffer(base64.b64decode(r), np.uint8).reshape(1040, 880); np.save('/tmp/corr/st_%s.npy' % Y, a); print(Y, np.bincount(a.ravel(), minlength=4))
        await b.close()
asyncio.run(main())
