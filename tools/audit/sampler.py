# python3 sampler.py out.json  - the model's state on a 0.5 m world grid over the new build (walkable surface near each storey: the ground,
# floors and stairs only - not furniture, roofs or trees - and walls), plus every door's two sides
import asyncio, json, sys
from playwright.async_api import async_playwright
JS = r'''() => { var Rp = BC.replica, W = Rp.W, S0 = BC.SCHOOL, out = { x0: -115, z0: -175, n: 0.5, w: 0, h: 0, lv: [-4.15, 0, 4.15], s: [], wall: [], g: [], doors: [] };
  var X0 = -115, X1 = 55, Z0 = -175, Z1 = 25, S = 0.5; out.w = Math.round((X1 - X0) / S); out.h = Math.round((Z1 - Z0) / S);
  function surf(x, z, top) { var g = W.groundAt(x, z), best = g <= top ? g : -999, L = Rp.nearAll(x, z, 0.05);
    for (var q = 0; q < L.length; q++) { var c = L[q]; if (c.kind !== 3 && c.kind !== 5 && c.kind !== 4) continue; if (c.y1 > top || c.y1 <= best) continue; var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw + 0.02 && Math.abs(l[1]) <= c.hd + 0.02) best = c.y1; }
    return best; }
  function blocked(x, z, y) { var L = Rp.nearAll(x, z, 0.05); for (var q = 0; q < L.length; q++) { var c = L[q]; if (c.kind !== 1 && c.kind !== 2 && c.kind !== 8) continue; if (c.y0 > y + 1.0 || c.y1 < y + 1.0) continue;
      var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw + 0.02 && Math.abs(l[1]) <= c.hd + 0.02) return true; } return false; }
  for (var j = 0; j < out.h; j++) for (var i = 0; i < out.w; i++) { var x = X0 + (i + 0.5) * S, z = Z0 + (j + 0.5) * S;
    out.g.push(Math.round(W.groundAt(x, z) * 100) / 100); var bits = 0;
    out.lv.forEach(function (y, k) { var f = surf(x, z, y + 0.6); out.s.push(Math.round(f * 100) / 100); if (blocked(x, z, y)) bits |= 1 << k; });
    out.wall.push(bits); }
  (S0.parts || []).forEach(function (P) { var a = P.ang || 0, ca = Math.cos(a), sa = Math.sin(a); function Wd(x, z) { return [x * ca + z * sa, -x * sa + z * ca]; }
    P.levels.forEach(function (L) { (L.doors || []).forEach(function (d) { var along = (d[2] - d[0]) >= (d[3] - d[1]), cx = (d[0] + d[2]) / 2, cz = (d[1] + d[3]) / 2, n = along ? [0, 1] : [1, 0];
      var A = Wd(cx - n[0] * 0.9, cz - n[1] * 0.9), B = Wd(cx + n[0] * 0.9, cz + n[1] * 0.9), C = Wd(cx, cz), y = L.y;
      out.doors.push({ part: P.id, y: y, at: [Math.round(C[0] * 100) / 100, Math.round(C[1] * 100) / 100], a: Math.round(surf(A[0], A[1], y + 0.6) * 100) / 100, b: Math.round(surf(B[0], B[1], y + 0.6) * 100) / 100,
        ga: Math.round(W.groundAt(A[0], A[1]) * 100) / 100, gb: Math.round(W.groundAt(B[0], B[1]) * 100) / 100, wa: blocked(A[0], A[1], y), wb: blocked(B[0], B[1], y) }); }); }); });
  return out; }'''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 320, 'height': 180})
        await pg.goto('http://localhost:8765/replica/index.html?fly=1'); await pg.wait_for_function('window.__state', timeout=240000)
        r = await pg.evaluate(JS); json.dump(r, open(sys.argv[1], 'w')); print('ok', r['w'], r['h'], len(r['doors'])); await b.close()
asyncio.run(main())
