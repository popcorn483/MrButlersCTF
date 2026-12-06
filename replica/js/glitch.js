/* THE GLITCH (v181): what NullSec's worm became when it took over ADA - not a figure but a hive of pixels, broken and flickering,
   hanging over the arena deck on top of Portora Castle in a mist of its own corrupted data. It is there from the start of the game
   (seen from the grounds, and in the opening film) until you beat it in the finale, and it comes further apart as you wear it down:
   - a few hundred pixels (small cubes snapped to a 14 cm grid) swarm round a black core on a lumpy, breathing shell; a wedge of the
     shell is missing and turns slowly round it;
   - pixels flicker out frame by frame, now and then one jumps out of place, and every third of a second a band of it tears sideways;
   - a red slit of an eye in the core turns to whoever is looking;
   - pixels shed from it and fall away; round it, a dark violet mist (drawn with the glass, translucent).
   Its place, its health and whether it is beaten come from js/play.js (BC.game.glitch). */
(function (BC) {
  'use strict';
  var M4 = BC.M4, N = 330, PX = null, T0 = performance.now(), RAD = 3.0, GRID = 0.14;
  var COL = [[1, 0.16, 0.33, 1], [0.2, 0.95, 1, 1], [0.05, 0.04, 0.07, 1], [0.95, 0.95, 1, 1], [0.55, 0.1, 0.9, 1]];
  function rnd(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function init() { PX = []; for (var i = 0; i < N; i++) { var u = rnd(i * 1.31), v = rnd(i * 2.17 + 0.5), w = rnd(i * 3.07 + 0.25);
      PX.push({ th: u * Math.PI * 2, ph: Math.acos(2 * v - 1), r: 0.38 + 0.62 * Math.pow(w, 0.35), s: 0.11 + 0.16 * rnd(i + 0.75), sp: (rnd(i * 5.3 + 0.6) - 0.5) * 0.9,
        k: rnd(i * 7.7 + 0.9), c: [0, 0, 0, 1, 1, 2, 2, 3, 4][Math.floor(rnd(i * 1.9 + 0.33) * 9)] }); } }
  function state() { var g = BC.game && BC.game.glitch ? BC.game.glitch() : null; return g && !g.gone ? g : null; }
  function centre(g, now) { return [g.x, g.y + 3.9 + 0.3 * Math.sin(now * 1.3), g.z]; }
  function draw(R, cam) {
    var g = state(), box = R.meshCache.box; if (!g || !box) return; var e = cam.eye;
    var dE = Math.hypot(g.x - e[0], g.z - e[2]); if (dE > 260 || !R.inView(g.x, g.y + 3, g.z, 5)) return;
    if (!PX) init(); var step = dE > 140 ? 6 : dE > 70 ? 3 : 1, sk = Math.sqrt(step);   // (v186: from afar fewer, bigger pixels - the same hive for a fraction of the draws)
    var now = (BC.cineClock ? BC.cineClock() : performance.now()) / 1000, C = centre(g, now), hurt = g.max ? 1 - g.hp / g.max : 0, fl = Math.floor(now * 24), ts = Math.floor(now * 3.3);
    var tearOn = rnd(ts + 9.1) < 0.6 + hurt * 0.3, band = rnd(ts * 1.7) * 2 - 1, tearDx = (rnd(ts * 2.3 + 3) - 0.5) * (1.2 + hurt), gapW = 0.8 + hurt * 1.6;
    for (var i = 0; i < N; i += step) { var p = PX[i];
      if (rnd(p.k * 1000 + fl) < 0.12 + hurt * 0.25) continue;   // (flickering out)
      var th = p.th + now * p.sp, ph = p.ph + 0.18 * Math.sin(now * 0.7 + p.k * 6), rr = p.r * RAD * (1 + 0.08 * Math.sin(now * 2.1 + p.k * 9));
      var gap = ((th - now * 0.25) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); if (gap < gapW && p.r > 0.55) continue;   // (the broken wedge)
      var x = Math.sin(ph) * Math.cos(th) * rr, y = Math.cos(ph) * rr * 1.25, z = Math.sin(ph) * Math.sin(th) * rr;
      if (rnd(p.k * 500 + Math.floor(now * 7)) < 0.05 + hurt * 0.08) { x += (rnd(p.k * 77 + fl) - 0.5) * 1.8; y += (rnd(p.k * 91 + fl) - 0.5) * 1.2; z += (rnd(p.k * 13 + fl) - 0.5) * 1.8; }   // (a jump)
      if (tearOn && Math.abs(y / (RAD * 1.25) - band) < 0.14) x += tearDx;   // (the tear)
      x = Math.round(x / GRID) * GRID; y = Math.round(y / GRID) * GRID; z = Math.round(z / GRID) * GRID;
      var ci = (p.c + (rnd(p.k * 31 + (fl >> 2)) < 0.1 ? 1 : 0)) % COL.length, col = COL[ci], s = p.s * sk * (0.8 + 0.4 * rnd(p.k * 3 + (fl >> 3)));
      R.draw(box, M4.trs(C[0] + x, C[1] + y, C[2] + z, 0, s, s, s), col, ci === 2 ? 0 : 0.7 + 0.9 * rnd(p.k * 17 + fl));
    }
    // the core, black, and its eye: a red slit turned to the camera, flickering
    var sph = R.meshCache.sph || box; R.draw(sph, M4.trs(C[0], C[1], C[2], now * 0.3, 1.5, 1.75, 1.5), [0.02, 0.01, 0.03, 1], 0);
    var ry = Math.atan2(e[0] - C[0], e[2] - C[2]), ex = Math.sin(ry), ez = Math.cos(ry), on = rnd(fl * 0.5) > 0.15;
    if (on) { R.draw(box, M4.trs(C[0] + ex * 1.48, C[1] + 0.1, C[2] + ez * 1.48, ry, 1.2, 0.09 + 0.04 * Math.sin(now * 9), 0.03), [1, 0.1, 0.2, 1], 2.2);
      R.draw(box, M4.trs(C[0] + ex * 1.49, C[1] + 0.1, C[2] + ez * 1.49, ry, 0.26, 0.12, 0.03), [1, 0.9, 0.9, 1], 2.5); }
    // pixels shed from it, falling away
    for (var k = 0; k < (dE > 90 ? 0 : 28); k++) { var f = (now * (0.25 + 0.15 * rnd(k)) + rnd(k * 3.1)) % 1, a = rnd(k * 1.7) * Math.PI * 2, r2 = RAD * (0.6 + 0.5 * rnd(k * 2.9)) + f * 1.2;
      var px = C[0] + Math.cos(a) * r2, pz = C[2] + Math.sin(a) * r2, py = C[1] - RAD * 0.6 - f * 5.5, sz = 0.1 * (1 - f) + 0.02;
      R.draw(box, M4.trs(Math.round(px / GRID) * GRID, py, Math.round(pz / GRID) * GRID, 0, sz, sz, sz), COL[k % 2 ? 0 : 1], 1.0 * (1 - f)); }
  }
  // the mist: dark violet, slow, translucent (the alpha pass)
  function mist(R, cam) {
    var g = state(); if (!g) return; var e = cam.eye; if (Math.hypot(g.x - e[0], g.z - e[2]) > 260 || !R.inView(g.x, g.y + 3, g.z, 7)) return;
    var sph = R.meshCache.sph || R.meshCache.box; if (!sph) return;
    var now = (BC.cineClock ? BC.cineClock() : performance.now()) / 1000, C = centre(g, now);
    for (var k = 0; k < 9; k++) { var a = now * (0.08 + 0.05 * rnd(k)) + k * 0.7, r = 1.2 + 1.6 * rnd(k * 4.1), h = (rnd(k * 2.3) - 0.5) * 3.2;
      var sx = 2.2 + 1.6 * rnd(k * 1.3), sy = 1.4 + 1.2 * rnd(k * 5.7);
      R.draw(sph, M4.trs(C[0] + Math.cos(a) * r, C[1] + h, C[2] + Math.sin(a) * r, a, sx, sy, sx), [0.28, 0.08, 0.36, 0.07 + 0.04 * Math.sin(now * 0.9 + k)], 0.25); }
    R.draw(sph, M4.trs(C[0], C[1], C[2], 0, RAD * 2.6, RAD * 3.0, RAD * 2.6), [0.2, 0.05, 0.28, 0.06], 0.2);
  }
  (BC.hooks = BC.hooks || []).push({ draw: function (R, cam) { draw(R, cam); }, alpha: function (R, cam) { mist(R, cam); } });
})(window.BC = window.BC || {});
