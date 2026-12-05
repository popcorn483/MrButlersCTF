/* The map beyond the estate (data/outskirts.js, from tools/eis/outskirts.py): the streets of the housing round about with their
   kerbs and footways, every building OpenStreetMap has there (and the tile roofs the aerial photograph shows that it lacks) with
   walls, windows, a front door and a pitched or flat roof in the colour the photograph shows, and the woods and hedgerow trees -
   five thousand of them, one for every crown of canopy on the photograph. Built into the far ground's mesh; the trees go to the
   forest's far patches. */
(function (BC) {
  'use strict';
  var MT = BC.MAT, hex = BC.hex;
  var HW = { sec: 3.5, res: 2.8, unc: 2.8, liv: 2.8, ter: 3.2, ser: 2.0, tra: 1.5 };
  BC.OSK_HW = HW;
  function hh(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function area2(P) { var s = 0; for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  // ear clipping (simple polygons, a few dozen corners)
  function earcut(P) {
    var idx = P.map(function (_, i) { return i; }), out = [], ccw = area2(P) > 0, guard = 0;
    function cr(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
    function inside(p, a, b, c) { var d1 = cr(a, b, p), d2 = cr(b, c, p), d3 = cr(c, a, p); return ccw ? d1 > 0 && d2 > 0 && d3 > 0 : d1 < 0 && d2 < 0 && d3 < 0; }
    while (idx.length > 3 && guard++ < 5000) {
      var done = false;
      for (var i = 0; i < idx.length && !done; i++) {
        var a = P[idx[(i + idx.length - 1) % idx.length]], b = P[idx[i]], c = P[idx[(i + 1) % idx.length]], cv = cr(a, b, c);
        if (ccw ? cv <= 1e-9 : cv >= -1e-9) continue;
        var ok = true; for (var j = 0; j < idx.length && ok; j++) { var q = P[idx[j]]; if (q === a || q === b || q === c) continue; if (inside(q, a, b, c)) ok = false; }
        if (!ok) continue;
        out.push([idx[(i + idx.length - 1) % idx.length], idx[i], idx[(i + 1) % idx.length]]); idx.splice(i, 1); done = true;
      }
      if (!done) break;
    }
    if (idx.length === 3) out.push(idx.slice());
    return out;
  }
  BC.buildOutskirts = function (c) {
    var O = BC.OUTSKIRTS; if (!O) return null;
    var T = c.B, cols = c.cols, farH = c.farH, ter = c.terrain, LOUGH = c.lough;
    function tri(a, b, d, n, col, mat) {   // (wound to face along n, whatever order the corners come in)
      var g = cross(sub(b, a), sub(d, a)); if (g[0] * n[0] + g[1] * n[1] + g[2] * n[2] < 0) { var t = b; b = d; d = t; }
      T.p.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]);
      for (var i = 0; i < 3; i++) { T.n.push(n[0], n[1], n[2]); T.c.push(col[0], col[1], col[2], 0); T.m.push(mat); }
      T.count += 3;
    }
    function quad(a, b, d, e, n, col, mat) { tri(a, b, d, n, col, mat); tri(a, d, e, n, col, mat); }
    function nz(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
    // ---------------- streets ----------------
    var RG = {};   // (a hash of the streets' segments, so footways and kerbs stop where another street crosses)
    O.roads.forEach(function (r, ri) { var P = r[1], hw = HW[r[0]] || 2.5;
      for (var i = 0; i + 1 < P.length; i++) { var a = P[i], b = P[i + 1], x0 = Math.min(a[0], b[0]) - hw - 2, x1 = Math.max(a[0], b[0]) + hw + 2, z0 = Math.min(a[1], b[1]) - hw - 2, z1 = Math.max(a[1], b[1]) + hw + 2;
        for (var gx = Math.floor(x0 / 8); gx <= Math.floor(x1 / 8); gx++) for (var gz = Math.floor(z0 / 8); gz <= Math.floor(z1 / 8); gz++) (RG[gx + ',' + gz] || (RG[gx + ',' + gz] = [])).push([a, b, hw, ri]); } });
    function onRoad(x, z, ri, pad) { var L = RG[Math.floor(x / 8) + ',' + Math.floor(z / 8)] || [];
      for (var i = 0; i < L.length; i++) { var s = L[i]; if (s[3] === ri) continue; var a = s[0], b = s[1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
        if (Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) < s[2] + pad) return true; } return false; }
    var ASPH = hex('#4b4c50'), SERV = hex('#56575b'), TRACK = hex('#8f8a78'), KERB = hex('#bdb9b0'), FOOT = hex('#a3a099'), LINE = hex('#e9e7e1');
    O.roads.forEach(function (r, ri) {
      var k = r[0], P0 = r[1], hw = HW[k] || 2.5, Q = [];
      for (var i = 0; i + 1 < P0.length; i++) { var a = P0[i], b = P0[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
        for (var t = 0; t < n; t++) Q.push([a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n]); }
      Q.push(P0[P0.length - 1]);
      var N = Q.map(function (q, i) { var a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; });
      var lift = 0.08 + (ri % 7) * 0.005;
      function strip(o0, o1, dy, col, mat, keep) {
        for (var i = 0; i + 1 < Q.length; i++) {
          if (keep && !keep(i)) continue;
          var a = Q[i], b = Q[i + 1], na = N[i], nb = N[i + 1];
          var p0 = [a[0] + na[0] * o0, 0, a[1] + na[1] * o0], p1 = [a[0] + na[0] * o1, 0, a[1] + na[1] * o1], p2 = [b[0] + nb[0] * o1, 0, b[1] + nb[1] * o1], p3 = [b[0] + nb[0] * o0, 0, b[1] + nb[1] * o0];
          [p0, p1, p2, p3].forEach(function (p) { p[1] = farH(p[0], p[2]) + dy; });
          quad(p0, p1, p2, p3, [0, 1, 0], col, mat);
        }
      }
      strip(-hw, hw, lift, k === 'tra' ? TRACK : k === 'ser' ? SERV : ASPH, k === 'tra' ? MT.sand : MT.asphalt);
      if (k === 'sec') strip(-0.07, 0.07, lift + 0.012, LINE, MT.paint, function (i) { return i % 3 === 0; });
      if (k === 'res' || k === 'unc' || k === 'sec' || k === 'liv') [-1, 1].forEach(function (sd) {
        function clear(i) { var a = Q[i], b = Q[i + 1], o = sd * (hw + 1.0); return !onRoad(a[0] + N[i][0] * o, a[1] + N[i][1] * o, ri, 1.2) && !onRoad(b[0] + N[i + 1][0] * o, b[1] + N[i + 1][1] * o, ri, 1.2); }
        strip(sd < 0 ? -hw - 0.16 : hw, sd < 0 ? -hw : hw + 0.16, lift + 0.12, KERB, MT.concrete, clear);
        strip(sd < 0 ? -hw - 1.9 : hw + 0.16, sd < 0 ? -hw - 0.16 : hw + 1.9, lift + 0.11, FOOT, MT.paving, clear);
      });
    });
    // ---------------- buildings ----------------
    var WALL = { h: ['#ece7db', '#e6ddc6', '#dad5c9', '#d0c6ad', '#b98f70', '#a8664c', '#e9e2d0', '#d4cbb6', '#c9b79a'], t: ['#eadaa9', '#cad7d4', '#e3c7b9', '#ded9c5', '#d0dac5', '#ece7db'],
      r: ['#c5c8ca', '#bcbfc1', '#d8d2c4'], i: ['#a9aeb2', '#9ea6aa'], s: ['#cdc2ab'], c: ['#b4aa94'], b: ['#6f5a45'], p: ['#d9d2c1'], g: ['#d7d1c4', '#b8b2a6'], G: ['#dfe7e3'] };
    var DOOR = ['#2b3a55', '#7a2020', '#2f4f3a', '#efeee8', '#3a3a3c', '#6b4a2e'].map(hex), FRAME = hex('#f1f0ea'), GLASS = hex('#33434d'), FLAT = hex('#5c5f63');
    var nB = 0;
    O.blds.forEach(function (b, bi) {
      var k = b.k[0], lv = parseFloat(b.k.slice(1)) || 0; if (k === 'R') return;
      var P = b.p.slice(); if (area2(P) < 0) P.reverse();   // (counter-clockwise in x,z: outward normals to the right of each edge)
      var A = Math.abs(area2(P)), r = b.r, g = P.map(function (p) { return ter(p[0], p[1]); });
      var gmin = Math.min.apply(null, g), gmax = Math.max.apply(null, g);
      if (gmax < LOUGH + 0.3) return;
      var eav = lv ? 2.8 * lv + 0.4 : (k === 'g' || k === 'G' || A < 28) ? 2.7 : (k === 'r' || k === 'i') ? 6.2 : k === 's' ? 7.4 : k === 'c' ? 9.5 : (k === 'b' || k === 'p') ? 5.0 : (k === 'y' && A > 320) ? 6.6 : 5.5;
      var y0 = gmin - 0.4, yt = gmax + eav, pal = WALL[k] || WALL.h, wc = hex(pal[Math.floor(hh(bi, 3.1) * pal.length)]);
      var brick = wc[0] > wc[1] * 1.12 && wc[0] < 0.75, wm = brick ? MT.brick : MT.render;
      var pitched = r && A < 650 && 'rsiG'.indexOf(k) < 0, flatTop = yt + (pitched ? 0 : 0.5);
      var dwell = 'htay'.indexOf(k) >= 0 && A < 650, storeys = Math.max(1, Math.round((eav - 0.4) / 2.75));
      // the longest edge: the front, with the door
      var front = 0, best = 0; for (var i = 0; i < P.length; i++) { var q = P[(i + 1) % P.length], L = Math.hypot(q[0] - P[i][0], q[1] - P[i][1]); if (L > best) { best = L; front = i; } }
      for (i = 0; i < P.length; i++) {
        var a = P[i], e = P[(i + 1) % P.length], dx = e[0] - a[0], dz = e[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
        var ux = dx / L, uz = dz / L, n = [uz, 0, -ux];   // (outward, for a counter-clockwise ring in x,z with y up)
        quad([a[0], y0, a[1]], [e[0], y0, e[1]], [e[0], flatTop, e[1]], [a[0], flatTop, a[1]], n, wc, wm);
        cols.add((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, L / 2, 0.2, Math.atan2(-dz, dx), y0, yt + 2, 1);
        if (!(dwell || k === 's' || k === 'r' || k === 'c') || L < 2.4) continue;
        var nw = Math.floor((L - 1.0) / 2.7), gE = Math.max(ter(a[0], a[1]), ter(e[0], e[1])) + 0.15;
        for (var s = 0; s < storeys; s++) for (var w = 0; w < nw; w++) {
          var t = (w + 0.5) / nw * (L - 1.0) + 0.5, cx = a[0] + ux * t, cz = a[1] + uz * t;
          var isDoor = dwell && s === 0 && i === front && w === Math.floor(nw / 2);
          var ww = isDoor ? 0.5 : (k === 's' || k === 'r' ? 0.9 : 0.58), wy0 = isDoor ? gE : gE + 0.9 + s * 2.75, wy1 = isDoor ? gE + 2.1 : wy0 + (k === 's' || k === 'r' ? 1.6 : 1.25);
          if (wy1 > yt - 0.25 || wy0 < y0) continue;
          function pane(o, hwid, ya, yb, col, mat) { var px = cx + n[0] * o, pz = cz + n[2] * o;
            quad([px - ux * hwid, ya, pz - uz * hwid], [px + ux * hwid, ya, pz + uz * hwid], [px + ux * hwid, yb, pz + uz * hwid], [px - ux * hwid, yb, pz - uz * hwid], n, col, mat); }
          if (isDoor) { pane(0.03, ww + 0.1, wy0, wy1 + 0.1, FRAME, MT.paint); pane(0.05, ww, wy0, wy1, DOOR[Math.floor(hh(bi, 7.7) * DOOR.length)], MT.paint); }
          else { pane(0.03, ww + 0.08, wy0 - 0.08, wy1 + 0.08, FRAME, MT.paint); pane(0.05, ww, wy0, wy1, GLASS, MT.glass); }
        }
      }
      var rc = hex(b.rc || '#6b5a50'); rc = mixc([Math.min(1, rc[0] * 1.12), Math.min(1, rc[1] * 1.12), Math.min(1, rc[2] * 1.12)], hex('#6e5f56'), 0.25);
      if (pitched) {
        var cx = r[0], cz = r[1], Lr = r[2], D = r[3], th = r[4], u = [Math.cos(th), Math.sin(th)], v = [-Math.sin(th), Math.cos(th)], o = 0.3;
        var hip = (k === 'h' || k === 'y') && Lr < 1.8 * D, rise = 0.36 * D, yR = yt + rise;
        function pt(su, sv, y) { return [cx + u[0] * su + v[0] * sv, y, cz + u[1] * su + v[1] * sv]; }
        var hl = Lr / 2 + o, hd = D / 2 + o, ri2 = hip ? Math.max(0.3, Lr / 2 - D / 2) : hl, ye = yt - o * 0.72;
        [-1, 1].forEach(function (sd) {   // the two long slopes
          var e1 = pt(-hl, sd * hd, ye), e2 = pt(hl, sd * hd, ye), r1 = pt(-ri2, 0, yR), r2 = pt(ri2, 0, yR);
          quad(e1, e2, r2, r1, nz([v[0] * sd * rise * 2, D, v[1] * sd * rise * 2]), rc, MT.roof);
          if (hip) tri(pt(sd * hl, -hd, ye), pt(sd * hl, hd, ye), pt(sd * ri2, 0, yR), nz([u[0] * sd * rise * 2, D, u[1] * sd * rise * 2]), rc, MT.roof);
          else tri(pt(sd * Lr / 2, -D / 2, yt), pt(sd * Lr / 2, D / 2, yt), pt(sd * Lr / 2, 0, yR), [u[0] * sd, 0, u[1] * sd], wc, wm);   // (the gable end, in the wall's colour)
        });
        if (dwell && A > 40) {   // a chimney stack near one end of the ridge
          var cs = pt((hip ? ri2 : Lr / 2 - 1.2) * (hh(bi, 1.3) > 0.5 ? 1 : -1), 0, 0), ch = hex(brick ? '#8d5a46' : '#b8b1a3'), c0 = yR - 1.0, c1 = yR + 0.9;
          [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (f) {
            var fx = u[0] * f[0] + v[0] * f[1], fz = u[1] * f[0] + v[1] * f[1], sx = u[0] * f[1] - v[0] * f[0], sz = u[1] * f[1] - v[1] * f[0];
            var px = cs[0] + fx * 0.45, pz = cs[2] + fz * 0.45;
            quad([px - sx * 0.45, c0, pz - sz * 0.45], [px + sx * 0.45, c0, pz + sz * 0.45], [px + sx * 0.45, c1, pz + sz * 0.45], [px - sx * 0.45, c1, pz - sz * 0.45], [fx, 0, fz], ch, MT.brick); });
          quad([cs[0] - 0.45, c1, cs[2] - 0.45], [cs[0] + 0.45, c1, cs[2] - 0.45], [cs[0] + 0.45, c1, cs[2] + 0.45], [cs[0] - 0.45, c1, cs[2] + 0.45], [0, 1, 0], hex('#3b3735'), MT.paint);
        }
      } else {   // flat roof behind a low parapet
        var fc = k === 'r' || k === 'i' || k === 's' ? mixc(rc, FLAT, 0.5) : rc;
        earcut(P).forEach(function (tq) { tri([P[tq[0]][0], yt + 0.05, P[tq[0]][1]], [P[tq[1]][0], yt + 0.05, P[tq[1]][1]], [P[tq[2]][0], yt + 0.05, P[tq[2]][1]], [0, 1, 0], fc, MT.roof); });
        for (i = 0; i < P.length; i++) { a = P[i]; e = P[(i + 1) % P.length]; dx = e[0] - a[0]; dz = e[1] - a[1]; L = Math.hypot(dx, dz) || 1;
          quad([a[0], flatTop, a[1]], [e[0], flatTop, e[1]], [e[0], yt + 0.05, e[1]], [a[0], yt + 0.05, a[1]], [-dz / L, 0, dx / L], mixc(wc, [0.2, 0.2, 0.2], 0.15), wm); }
      }
      nB++;
    });
    // ---------------- the woods and hedgerow trees ----------------
    var far = [];
    O.trees.forEach(function (t, k) { var h = ter(t[0], t[1]); if (h < LOUGH + 0.2) return;
      if (c.clsAt) { var q = c.clsAt(t[0], t[1]); if (q >= 3 && q !== 7 && q !== 8) return; }   // (no tree standing in a road, a car park or on paving)
      if (c.onRoad && c.onRoad(t[0], t[1])) return;   // (nor on the lanes, the Lough Shore Road or the towpath)
      var s = t[2]; far.push([t[0], h - 0.1, t[1], s / 2.5 * (0.9 + 0.25 * hh(k, 0.7)), 5000 + k]);
      cols.add(t[0], t[1], 0.11 * s, 0.11 * s, 0, h - 1, h + 3, 6); });
    if (c.forest && c.forest.addFar) c.forest.addFar(far);
    return { buildings: nB, trees: far.length, roads: O.roads.length };
  };
})(window.BC = window.BC || {});
