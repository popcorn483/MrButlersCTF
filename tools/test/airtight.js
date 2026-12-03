/* Airtightness test (run in the page: BC.replica must be ready). Walks the outside edge of every storey's floor, part by part,
   every 0.1 m, and looks up the full height from the floor to the slab or roof above for anything solid closing it: a wall,
   glazing, a parapet or a slab edge, within 0.35 m inside to 0.6 m outside the floor's edge. Doors are allowed up to 2.2 m.
   An edge is "outside" when, 0.8 m beyond it, there is no floor at this storey and no floor or stair below in the building
   (so voids, atria and stairwells inside the building are not counted).
   Returns the uncovered stretches: { part, y, a: [x,z] world, b: [x,z] world, n: [nx,nz] outward, gaps: [[y0,y1],...] }. */
(function (opt) {
  opt = opt || {};
  var Rp = BC.replica, C = Rp.W.cols, S = BC.SCHOOL, STEP = opt.step || 0.1, out = [];
  function inside(k, x, z, e) { var l = C.local(k, x, z); return Math.abs(l[0]) <= k.hw + e && Math.abs(l[1]) <= k.hd + e; }
  function floorAt(x, z, y0, y1, kinds) { return C.near(x, z).some(function (k) { return kinds.indexOf(k.kind) >= 0 && k.y1 >= y0 && k.y1 <= y1 && inside(k, x, z, 0.02); }); }
  S.parts.forEach(function (P) {
    var a = P.ang || 0, ca = Math.cos(a), sa = Math.sin(a);
    function W(x, z) { return [x * ca + z * sa, -x * sa + z * ca]; }
    function Wv(x, z) { return [x * ca + z * sa, -x * sa + z * ca]; }
    P.levels.forEach(function (L) {
      var y = L.y, FL = L.floor || [], DO = (L.doors || []);
      function inFloorRects(lx, lz) { for (var i = 0; i < FL.length; i++) { var f = FL[i]; if (lx > f[0] - 1e-6 && lx < f[2] + 1e-6 && lz > f[1] - 1e-6 && lz < f[3] + 1e-6) return true; } return false; }
      function nearDoor(lx, lz) { for (var i = 0; i < DO.length; i++) { var d = DO[i]; if (lx > d[0] - 0.25 && lx < d[2] + 0.25 && lz > d[1] - 0.25 && lz < d[3] + 0.25) return true; } return false; }
      var run = null;
      function flush() { if (run && run.len >= 1) out.push(run.o); run = null; }
      FL.forEach(function (f) {
        [[f[0], f[1], f[2], f[1], 0, -1], [f[2], f[1], f[2], f[3], 1, 0], [f[2], f[3], f[0], f[3], 0, 1], [f[0], f[3], f[0], f[1], -1, 0]].forEach(function (E) {
          var len = Math.hypot(E[2] - E[0], E[3] - E[1]), n = Math.max(1, Math.round(len / STEP)), nl = [E[4], E[5]], nw = Wv(nl[0], nl[1]);
          flush();
          for (var i = 0; i <= n; i++) {
            var t = Math.min(0.999, Math.max(0.001, i / n)), lx = E[0] + (E[2] - E[0]) * t, lz = E[1] + (E[3] - E[1]) * t;
            var ox = lx + nl[0] * 0.8, oz = lz + nl[1] * 0.8;
            if (inFloorRects(lx + nl[0] * 0.15, lz + nl[1] * 0.15)) { flush(); continue; }          // floor carries on: not an edge
            var o = W(ox, oz), p = W(lx, lz);
            if (floorAt(o[0], o[1], y - 0.45, y + 0.45, [3])) { flush(); continue; }               // another part's floor at this storey
            if (floorAt(o[0], o[1], y - 9, y - 0.45, [3, 5])) { flush(); continue; }               // a void inside the building
            // the slab or roof above this edge
            var ceil = y + 4.15; C.near(p[0], p[1]).forEach(function (k) { if ((k.kind === 3 || k.kind === 4) && k.y0 > y + 1.2 && k.y0 < ceil && inside(k, p[0], p[1], 0.3)) ceil = k.y0; });
            // what closes the edge, by height
            var iv = [];
            var cand = C.near(p[0], p[1]).concat(C.near(o[0], o[1]));
            cand.forEach(function (k) { if ([1, 2, 3, 4, 8].indexOf(k.kind) < 0 || k.y1 <= y || k.y0 >= ceil) return;
              for (var s = -0.35; s <= 0.6; s += 0.05) { var q = W(lx + nl[0] * s, lz + nl[1] * s); if (inside(k, q[0], q[1], 0.012)) { iv.push([k.y0, k.y1]); return; } } });
            var door = nearDoor(lx, lz), from = y + 0.03, gaps = [];
            iv.sort(function (u, v) { return u[0] - v[0]; });
            var cur = from;
            for (var j = 0; j < iv.length; j++) { if (iv[j][0] > cur + 0.02) gaps.push([cur, iv[j][0]]); cur = Math.max(cur, iv[j][1]); if (cur >= ceil - 0.03) break; }
            if (cur < ceil - 0.03) gaps.push([cur, ceil]);
            if (door) gaps = gaps.map(function (g) { return [Math.max(g[0], y + 2.2), g[1]]; }).filter(function (g) { return g[1] - g[0] > 0.03; });
            gaps = gaps.filter(function (g) { return g[1] - g[0] > 0.03; });
            if (!gaps.length) { flush(); continue; }
            var key = gaps.map(function (g) { return g[0].toFixed(1) + '-' + g[1].toFixed(1); }).join(',');
            if (run && run.key === key) { run.len++; run.o.b = [+p[0].toFixed(2), +p[1].toFixed(2)]; run.o.lb = [+lx.toFixed(2), +lz.toFixed(2)]; }
            else { flush(); run = { key: key, len: 1, o: { part: P.id, y: y, a: [+p[0].toFixed(2), +p[1].toFixed(2)], b: [+p[0].toFixed(2), +p[1].toFixed(2)], la: [+lx.toFixed(2), +lz.toFixed(2)], lb: [+lx.toFixed(2), +lz.toFixed(2)], ln: nl, n: [+nw[0].toFixed(3), +nw[1].toFixed(3)], gaps: gaps.map(function (g) { return [+g[0].toFixed(2), +g[1].toFixed(2)]; }) } }; }
          }
          flush();
        });
      });
    });
  });
  return out;
})
