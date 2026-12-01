/* The school, built from BC.SCHOOL (tools/replica/extract.py): every wall, pane of glazing, floor, roof and stair exactly
   where the architects' plans put them. Metres; y is height above the new build's Level 00 (+71.20 m AOD). */
(function (BC) {
  'use strict';
  var M4 = BC.M4, P = BC.P, MT = BC.MAT, hex = BC.hex;

  // ---------- colliders: oriented boxes in a spatial hash ----------
  function Cols() { this.list = []; this.grid = {}; this.S = 4; }
  Cols.prototype.add = function (cx, cz, hw, hd, ang, y0, y1, kind) {
    var ca = Math.cos(ang), sa = Math.sin(ang), ex = Math.abs(hw * ca) + Math.abs(hd * sa), ez = Math.abs(hw * sa) + Math.abs(hd * ca);
    var c = { cx: cx, cz: cz, hw: hw, hd: hd, ca: ca, sa: sa, y0: y0, y1: y1, kind: kind || 0 };
    this.list.push(c);
    for (var gx = Math.floor((cx - ex) / this.S); gx <= Math.floor((cx + ex) / this.S); gx++)
      for (var gz = Math.floor((cz - ez) / this.S); gz <= Math.floor((cz + ez) / this.S); gz++) {
        var k = gx + ',' + gz; (this.grid[k] || (this.grid[k] = [])).push(c);
      }
    return c;
  };
  Cols.prototype.near = function (x, z) { return this.grid[Math.floor(x / this.S) + ',' + Math.floor(z / this.S)] || []; };
  // the box's local coordinates of a world point (box frame: x along hw, z along hd)
  Cols.prototype.local = function (c, x, z) { var dx = x - c.cx, dz = z - c.cz; return [dx * c.ca - dz * c.sa, dx * c.sa + dz * c.ca]; };

  // ---------- the site: ground levels (approximate - the drawings give the floor levels, not a ground survey) ----------
  function smooth(e0, e1, x) { var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
  function groundAt(x, z) {
    var h = 0;                                                              // Level 00 ground (+71.20) round the new build
    var front = smooth(-9, -5, z);                                           // the front (south) of Portora House at its ground floor (+74.96)
    h = h * (1 - front) + 3.76 * front;
    if (x > -42.6 && x < -36.4 && z > -35.2) h = 3.76;                       // the visitor court
    if (z < -150) h -= (-150 - z) * 0.09;                                    // the hill falls away to the lough beyond the north wing
    if (x < -95) h -= (-95 - x) * 0.05;
    return h;
  }

  function build(R) {
    var S = BC.SCHOOL, B = new BC.Builder(), G = new BC.Builder(), cols = new Cols(), info = { parts: {}, labels: S.labels };
    var COL = {
      brick: hex('#6b4a3a'), buff: hex('#c9b99f'), stone: hex('#a8a296'), render: hex('#ece8df'), plaster: hex('#f0efea'),
      vinyl: hex('#c8cbcc'), timber: hex('#a07b55'), ceiling: hex('#f4f4f2'), roof: hex('#45464a'), frame: hex('#30343a'),
      glass: hex('#9fb8c8'), stair: hex('#bdb7ab'), rail: hex('#6f7a80'), slab: hex('#8c8a86')
    };
    var EXT = { nb: [MT.brick, COL.brick, MT.brick, COL.buff], ph: [MT.ashlar, COL.stone], sh: [MT.render, COL.render] };
    var FLOORM = { nb: [MT.tile, COL.vinyl], ph: [MT.wood, COL.timber], sh: [MT.wood, COL.timber] };

    S.parts.forEach(function (part) {
      var ang = part.ang || 0, ca = Math.cos(ang), sa = Math.sin(ang);
      function W(x, z) { return [x * ca + z * sa, -x * sa + z * ca]; }
      // a box in this part's frame (x0..x1, z0..z1 local), y0..y1
      function box(b, x0, z0, x1, z1, y0, y1, col, mat, solid, kind) {
        if (x1 - x0 < 1e-3 || z1 - z0 < 1e-3 || y1 - y0 < 1e-3) return;
        var c = W((x0 + x1) / 2, (z0 + z1) / 2);
        b.add(P.box(), M4.trs(c[0], (y0 + y1) / 2, c[1], ang, x1 - x0, y1 - y0, z1 - z0), col, mat);
        if (solid) cols.add(c[0], c[1], (x1 - x0) / 2, (z1 - z0) / 2, ang, y0, y1, kind);
      }
      info.parts[part.id] = { ang: ang, W: W };
      var ext = EXT[part.kind], fm = FLOORM[part.kind];
      // stair holes in the floors above them
      var holes = {};
      (S.stairs || []).forEach(function (st) {
        if (st.part !== part.id) return;
        var r = st.r || st.cut; (holes[st.y1] || (holes[st.y1] = [])).push(r);
      });
      function cutRects(rects, hs) {
        if (!hs || !hs.length) return rects;
        var out = rects;
        hs.forEach(function (h) {
          var next = [];
          out.forEach(function (r) {
            if (h[0] >= r[2] || h[2] <= r[0] || h[1] >= r[3] || h[3] <= r[1]) { next.push(r); return; }
            if (h[1] > r[1]) next.push([r[0], r[1], r[2], h[1]]);
            if (h[3] < r[3]) next.push([r[0], h[3], r[2], r[3]]);
            if (h[0] > r[0]) next.push([r[0], Math.max(r[1], h[1]), h[0], Math.min(r[3], h[3])]);
            if (h[2] < r[2]) next.push([h[2], Math.max(r[1], h[1]), r[2], Math.min(r[3], h[3])]);
          });
          out = next;
        });
        return out;
      }
      part.levels.forEach(function (L, li) {
        var y = L.y, h = L.h, top = y + h, upper = y > 0.1;
        // walls: full storey height; the outside face in the building's facing material, the inside plastered
        var EM = ext[0], EC = (part.kind === 'nb' && upper) ? ext[3] : ext[1];
        L.walls.forEach(function (w) {
          var f = w[4];
          if (!f) { box(B, w[0], w[1], w[2], w[3], y, top, COL.plaster, MT.plaster, true, 1); return; }
          box(B, w[0], w[1], w[2], w[3], y, top, EC, EM, true, 1);
          var t = 0.015;   // plaster lining on the inside face
          if (f === 1) box(B, w[2], w[1], w[2] + t, w[3], y, top, COL.plaster, MT.plaster, false);
          else if (f === 2) box(B, w[0] - t, w[1], w[0], w[3], y, top, COL.plaster, MT.plaster, false);
          else if (f === 3) box(B, w[0], w[3], w[2], w[3] + t, y, top, COL.plaster, MT.plaster, false);
          else box(B, w[0], w[1] - t, w[2], w[1], y, top, COL.plaster, MT.plaster, false);
        });
        // glazing: a frame at the floor and head, the pane between; spandrel panel to the floor above
        L.glass.forEach(function (g) {
          var head = Math.min(top, y + 3.0), vert = (g[3] - g[1]) > (g[2] - g[0]);
          var cx0 = vert ? (g[0] + g[2]) / 2 - 0.03 : g[0], cx1 = vert ? (g[0] + g[2]) / 2 + 0.03 : g[2];
          var cz0 = vert ? g[1] : (g[1] + g[3]) / 2 - 0.03, cz1 = vert ? g[3] : (g[1] + g[3]) / 2 + 0.03;
          box(B, g[0], g[1], g[2], g[3], y, y + 0.08, COL.frame, MT.metal, false);
          box(B, g[0], g[1], g[2], g[3], head - 0.08, head, COL.frame, MT.metal, false);
          if (top - head > 0.05) box(B, g[0], g[1], g[2], g[3], head, top, COL.plaster, MT.plaster, false);
          box(G, cx0, cz0, cx1, cz1, y + 0.08, head - 0.08, COL.glass, MT.glass, false);
          cols.add.apply(cols, (function () { var c = W((g[0] + g[2]) / 2, (g[1] + g[3]) / 2); return [c[0], c[1], (g[2] - g[0]) / 2, (g[3] - g[1]) / 2, ang, y, top, 2]; })());
        });
        // floor slab (ceiling of the storey below underneath), with the stairwells left open
        cutRects(L.floor, holes[y]).forEach(function (f) {
          box(B, f[0], f[1], f[2], f[3], y - 0.25, y, fm[1], fm[0], true, 3);
          if (upper) box(B, f[0], f[1], f[2], f[3], y - 0.27, y - 0.25, COL.ceiling, MT.plaster, false);
        });
        // roofs over this storey where nothing stands above it
        (L.roof || []).forEach(function (r) {
          box(B, r[0], r[1], r[2], r[3], top, top + 0.35, COL.roof, MT.roof, true, 4);
          box(B, r[0], r[1], r[2], r[3], top - 0.02, top, COL.ceiling, MT.plaster, false);
        });
      });
      // stairs
      (S.stairs || []).forEach(function (st) {
        if (st.part !== part.id) return;
        var y0 = st.y0, y1 = st.y1, rise = y1 - y0;
        if (st.type === 'switch' || st.type === 'straight') {
          var r = st.r, xa = r[0], za = r[1], xb = r[2], zb = r[3], d = st.side;
          var along = (d === 'W' || d === 'E'), Lr = along ? xb - xa : zb - za, Wd = along ? zb - za : xb - xa;
          var P2 = function (u, v) { if (d === 'W') return [xa + u, za + v]; if (d === 'E') return [xb - u, za + v]; if (d === 'N') return [xa + v, za + u]; return [xa + v, zb - u]; };
          var blk = function (u0, u1, v0, v1, yb, yt, col, mat, solid) { var p0 = P2(u0, v0), p1 = P2(u1, v1); box(B, Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), yb, yt, col, mat, solid, 5); };
          if (st.type === 'straight') {
            var n0 = Math.round(rise / 0.17), run0 = Lr / n0;
            for (var i0 = 0; i0 < n0; i0++) blk(i0 * run0, (i0 + 1) * run0, 0, Wd, y0, y0 + (i0 + 1) * rise / n0, COL.stair, MT.concrete, true);
            return;
          }
          var n = Math.round(rise / 2 / 0.17), rh = rise / (2 * n), land = Math.min(1.6, Lr * 0.3), run = (Lr - land) / n, fw = Wd / 2;
          for (var i = 0; i < n; i++) blk(i * run, (i + 1) * run, 0, fw, y0, y0 + (i + 1) * rh, COL.stair, MT.concrete, true);
          blk(n * run, Lr, 0, Wd, y0, y0 + rise / 2, COL.stair, MT.concrete, true);
          for (var k = 0; k < n; k++) blk((n - 1 - k) * run, (n - k) * run, fw, Wd, y0 + rise / 2 + k * rh - 0.3, y0 + rise / 2 + (k + 1) * rh, COL.stair, MT.concrete, true);
          blk(0, n * run, fw - 0.03, fw + 0.03, y0 + rise / 2, y0 + rise / 2 + 1.0, COL.rail, MT.metal, true);
        } else if (st.type === 'ucurve') {
          // a U-shaped stair round a lift: a straight leg, a half turn, a straight leg back (as drawn)
          var c = st.c, ri = st.ri, ro = st.ro, rm = (ri + ro) / 2, leg = c[0] - st.x0, nArc = 16, nLeg = 4, N = nLeg * 2 + nArc, rh2 = rise / N, q = 0;
          var step = function (pts, yt) { var xs = pts.map(function (p) { return p[0]; }), zs = pts.map(function (p) { return p[1]; });
            var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs);
            box(B, x0, z0, x1, z1, Math.max(y0, yt - 0.35), yt, COL.stair, MT.concrete, true, 5); };
          for (var a = 0; a < nLeg; a++, q++) step([[st.x0 + a * leg / nLeg, c[1] + ri], [st.x0 + (a + 1) * leg / nLeg, c[1] + ro]], y0 + (q + 1) * rh2);
          for (var b2 = 0; b2 < nArc; b2++, q++) {
            var t0 = Math.PI / 2 - b2 * Math.PI / nArc, t1 = Math.PI / 2 - (b2 + 1) * Math.PI / nArc, yt = y0 + (q + 1) * rh2;
            // each winder as an oriented block along its mid-arc chord
            var tm = (t0 + t1) / 2, len = ro - ri, wid = rm * Math.PI / nArc + 0.06, mx = c[0] + Math.cos(tm) * rm, mz = c[1] + Math.sin(tm) * rm;
            var wc = W(mx, mz), aa = ang + Math.PI / 2 - tm;
            B.add(P.box(), M4.trs(wc[0], (Math.max(y0, yt - 0.35) + yt) / 2, wc[1], aa, wid, yt - Math.max(y0, yt - 0.35), len), COL.stair, MT.concrete);
            cols.add(wc[0], wc[1], wid / 2, len / 2, aa, Math.max(y0, yt - 0.35), yt, 5);
          }
          for (var e = 0; e < nLeg; e++, q++) step([[c[0] - e * leg / nLeg, c[1] - ri], [c[0] - (e + 1) * leg / nLeg, c[1] - ro]], y0 + (q + 1) * rh2);
        }
      });
    });
    info.mesh = R.upload(B); info.glass = R.upload(G);
    // ---------- ground ----------
    var T = new BC.Builder(), X0 = -200, X1 = 160, Z0 = -280, Z1 = 60, GS = 2, nx = (X1 - X0) / GS, nz = (Z1 - Z0) / GS;
    var Pm = { p: [], n: [] }, grass = hex('#6e9a4a'), pave = hex('#a6a29a');
    for (var j = 0; j < nz; j++) for (var i2 = 0; i2 < nx; i2++) {
      var xa = X0 + i2 * GS, za = Z0 + j * GS, xb = xa + GS, zb = za + GS;
      var h00 = groundAt(xa, za) - 0.02, h10 = groundAt(xb, za) - 0.02, h01 = groundAt(xa, zb) - 0.02, h11 = groundAt(xb, zb) - 0.02;
      var nrm = BC.norm([h00 - h10, GS, h00 - h01]);
      Pm.p.push([xa, h00, za], [xa, h01, zb], [xb, h11, zb], [xa, h00, za], [xb, h11, zb], [xb, h10, za]);
      for (var k2 = 0; k2 < 6; k2++) Pm.n.push(nrm);
    }
    T.add(Pm, M4.ident(), grass, MT.grass);
    info.ground = R.upload(T);
    info.cols = cols; info.groundAt = groundAt;
    return info;
  }
  BC.buildSchool = build;
})(window.BC = window.BC || {});
