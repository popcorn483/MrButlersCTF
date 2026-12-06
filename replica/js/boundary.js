/* The edge of the Portora grounds (v169): the boundary traced in tools/plans/boundary_build.py (data/boundary.js) built as what
   stands there - the rubble wall with railings along Lough Shore Road by the Portora Gates, hedges along the rest of the road and
   the bottom of the Lower Car Park, the green weld-mesh fence by the playing fields, post-and-rail through the woods north of
   Portora Castle - and, where a drive or Castle Lane crosses it, THE GLITCH's lockdown barrier: a red firewall you cannot pass.
   Solid to walk into everywhere (and, in the game, to the drone as well). The Portora Gates' iron leaves are drawn here each frame
   so they can swing: shut in play, opened for the arrival in the opening film (js/cine.js). */
(function (BC) {
  'use strict';
  var M4 = BC.M4, P = BC.P;
  BC.buildBoundary = function (ctx) {
    var B = ctx.B, cols = ctx.cols, hex = ctx.hex, MT = ctx.MT, PR = ctx.PRIMS, ground = ctx.groundAt, S = BC.BOUNDARY || [];
    var STN = [hex('#8f8a7e'), hex('#857f72'), hex('#99938a')], CAP = hex('#a8a296'), IRON = hex('#16181a'), MESH = hex('#2f5a3a'), HEDGE = [hex('#3f5f2c'), hex('#466a31'), hex('#3a5728')], TIM = hex('#7d6046');
    var LOCKS = [];
    function rnd(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
    S.forEach(function (sg, si) {
      var x0 = sg[0], z0 = sg[1], x1 = sg[2], z1 = sg[3], kind = sg[4], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 0.05) return;
      var ry = Math.atan2(-dz, dx), ux = dx / L, uz = dz / L;
      // solid: a low box you walk into (always), and a tall one in the game so the drone cannot hop over
      var gl = 1e9, gh = -1e9; for (var q = 0; q <= 4; q++) { var gg = ground(x0 + dx * q / 4, z0 + dz * q / 4); gl = Math.min(gl, gg); gh = Math.max(gh, gg); }
      var mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      cols.add(mx, mz, L / 2 + 0.06, 0.16, ry, gl - 3, gh + 5, 1);
      var tall = cols.add(mx, mz, L / 2 + 0.06, 0.16, ry, gh + 5, 400, 1); tall.game = true;
      if (kind === 'lock') { LOCKS.push([x0, z0, x1, z1, ground(x0, z0), ground(x1, z1)]); return; }
      var n = Math.max(1, Math.round(L / (kind === 'wall' ? 0.6 : 2.0)));
      for (var i = 0; i < n; i++) {
        var t0 = i / n, t1 = (i + 1) / n, ax = x0 + dx * t0, az = z0 + dz * t0, bx = x0 + dx * t1, bz = z0 + dz * t1, cx = (ax + bx) / 2, cz = (az + bz) / 2, g = ground(cx, cz), l = L / n;
        if (kind === 'wall') {   // rubble wall 1.0 m, a coping, railings above with a top rail
          B.add(PR.topSides, M4.trs(cx, g + 0.4, cz, ry, l + 0.02, 1.6, 0.55), STN[(si + (i >> 2)) % 3], MT.rock);
          B.add(PR.topSides, M4.trs(cx, g + 1.24, cz, ry, l + 0.02, 0.08, 0.62), CAP, MT.ashlar);
          for (var b = 0; b < 3; b++) { var f = (b + 0.5) / 3; B.add(P.box(), M4.trs(ax + (bx - ax) * f, g + 1.95, az + (bz - az) * f, ry, 0.03, 1.3, 0.03), IRON, MT.metal); }
          B.add(P.box(), M4.trs(cx, g + 2.55, cz, ry, l + 0.02, 0.05, 0.04), IRON, MT.metal);
        } else if (kind === 'mesh') {   // 2.4 m green weld mesh on box posts
          B.add(P.box(), M4.trs(ax, g + 1.2, az, ry, 0.07, 2.5, 0.07), MESH, MT.metal);
          for (var w = 0; w < 10; w++) { var fw = (w + 0.5) / 10; B.add(P.box(), M4.trs(ax + (bx - ax) * fw, g + 1.2, az + (bz - az) * fw, ry, 0.012, 2.4, 0.012), MESH, MT.metal); }
          [0.15, 0.9, 1.65, 2.35].forEach(function (h) { B.add(P.box(), M4.trs(cx, g + h, cz, ry, l + 0.02, 0.012, 0.012), MESH, MT.metal); });
        } else if (kind === 'hedge') {   // a clipped hedge, its top and sides a little uneven
          var hh = 1.7 + 0.25 * rnd(si * 31 + i), hw = 1.0 + 0.2 * rnd(si * 17 + i * 3);
          B.add(PR.topSides, M4.trs(cx, g + hh / 2 - 0.3, cz, ry, l + 0.3, hh + 0.6, hw), HEDGE[(si + i) % 3], MT.leaf);
        } else {   // post-and-rail: timber posts every 2 m, three rails
          B.add(P.box(), M4.trs(ax, g + 0.6, az, ry, 0.12, 1.3, 0.12), TIM, MT.wood);
          [0.35, 0.75, 1.1].forEach(function (h) { B.add(P.box(), M4.trs(cx, g + h, cz, ry, l + 0.05, 0.1, 0.04), TIM, MT.wood); });
        }
      }
    });
    // the lockdown barriers: a steel bollard with a red lamp at each end (the firewall between them is drawn each frame)
    LOCKS = mergeLocks(LOCKS);
    LOCKS.forEach(function (k) { [[k[0], k[1], k[4]], [k[2], k[3], k[5]]].forEach(function (e) {
      B.add(P.cyl(12), M4.trs(e[0], e[2] + 0.6, e[1], 0, 0.3, 1.2, 0.3), hex('#2b2e33'), MT.metal);
      B.add(P.cyl(12), M4.trs(e[0], e[2] + 1.25, e[1], 0, 0.32, 0.1, 0.32), hex('#d63031'), MT.paint); }); });
    BC.BOUNDARY_LOCKS = LOCKS;
    // the Portora Gates' leaves: solid while shut
    var PG = BC.PORTORA_GATE; if (PG) { var c = Math.cos(PG.a), s = Math.sin(PG.a);
      PG.col = cols.add(PG.x, PG.z, PG.hinge, 0.12, PG.a, PG.gy - 0.5, PG.gy + 4.9, 1); PG.col.off = PG.open > 0.05; }
  };
  function mergeLocks(L) {   // the 1 m pieces of each crossing joined into one barrier, end to end
    var out = [];
    L.forEach(function (k) { var o = out[out.length - 1]; if (o && Math.hypot(o[2] - k[0], o[3] - k[1]) < 0.05) { o[2] = k[2]; o[3] = k[3]; o[5] = k[5]; } else out.push(k.slice()); });
    return out;
  }
  // ---- drawn each frame: the firewalls (translucent, scrolling) and the gate leaves ----
  var HOOK = {
    draw: function (R, cam, t) {
      var PG = BC.PORTORA_GATE, box = R.meshCache.box; if (!PG || !box) return;
      var e = cam.eye; if (Math.abs(e[0] - PG.x) > 160 || Math.abs(e[2] - PG.z) > 160) return;
      if (PG.col) PG.col.off = PG.open > 0.05;
      var c = Math.cos(PG.a), s = Math.sin(PG.a), IRON = [0.09, 0.094, 0.1, 1], GILT = [0.55, 0.45, 0.2, 1];
      function W(lx, lz) { return [PG.x + lx * c + lz * s, PG.z - lx * s + lz * c]; }
      [-1, 1].forEach(function (sd) {   // each leaf hung on its inner column, swinging in (away from the road: local -z)
        var th = PG.open * 1.75, dlx = -sd * Math.cos(th), dlz = -Math.sin(th);   // the leaf's direction from its hinge, gate frame
        var wx = dlx * c + dlz * s, wz = -dlx * s + dlz * c, ry = Math.atan2(-wz, wx), hx = sd * PG.hinge;
        for (var b = 0; b < 15; b++) { var u = 0.1 + b * 0.19, p = W(hx + dlx * u, dlz * u), top = 4.45 + 0.3 * Math.sin(u / PG.leaf * Math.PI / 2);
          R.draw(box, M4.trs(p[0], PG.gy + top / 2 + 0.05, p[1], ry, 0.035, top, 0.035), IRON, 0, 9);
          R.draw(box, M4.trs(p[0], PG.gy + top + 0.12, p[1], ry + 0.785, 0.07, 0.09, 0.07), GILT, 0, 9); }
        var m = W(hx + dlx * PG.leaf / 2, dlz * PG.leaf / 2);
        [0.35, 2.2, 3.55, 4.2].forEach(function (hh) { R.draw(box, M4.trs(m[0], PG.gy + hh, m[1], ry, PG.leaf, 0.06, 0.05), IRON, 0, 9); });
        var tor = R.prim('gateOval', BC.P.torus(14, 0.12));   // (the band of gilded ovals under the top rail - the photograph)
        for (var k = 0; k < 7; k++) { var u2 = (k + 0.5) / 7 * PG.leaf, q = W(hx + dlx * u2, dlz * u2); R.draw(tor, M4.trs(q[0], PG.gy + 3.88, q[1], ry, 0.3, 0.05, 0.6, Math.PI / 2), GILT, 0, 9); }
      });
    },
    alpha: function (R, cam, t) {
      var L = BC.BOUNDARY_LOCKS, box = R.meshCache.box; if (!L || !box) return;
      if (BC.cine && BC.cine.on && !BC.cine.locked) return;   // (in the opening film the firewalls flare up only once THE GLITCH locks the school)
      var e = cam.eye;
      L.forEach(function (k) { var mx = (k[0] + k[2]) / 2, mz = (k[1] + k[3]) / 2; if (Math.abs(e[0] - mx) > 140 || Math.abs(e[2] - mz) > 140) return;
        var dx = k[2] - k[0], dz = k[3] - k[1], Ln = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), n = Math.max(1, Math.round(Ln / 2));
        for (var i = 0; i < n; i++) { var f = (i + 0.5) / n, x = k[0] + dx * f, z = k[1] + dz * f, g = k[4] + (k[5] - k[4]) * f;
          R.draw(box, M4.trs(x, g + 1.6, z, ry, Ln / n + 0.01, 3.2, 0.04), [1, 0.12, 0.16, 0.16 + 0.05 * Math.sin(t * 3 + i)], 0.8);
          for (var b = 0; b < 4; b++) { var yy = ((t * 0.7 + b / 4 + i * 0.13) % 1) * 3.2;   // bands of light rising up it
            R.draw(box, M4.trs(x, g + yy, z, ry, Ln / n + 0.01, 0.05, 0.05), [1, 0.25, 0.3, 0.55 * (1 - yy / 3.4)], 1); } } });
    }
  };
  (BC.hooks = BC.hooks || []).push(HOOK);
})(window.BC = window.BC || {});
