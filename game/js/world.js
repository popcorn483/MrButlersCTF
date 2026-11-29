/* Byte City — the open world: island, districts, buildings, colliders, collectibles. */
(function () {
  'use strict';
  var M4 = BC.M4, P = BC.P, hex = BC.hex;

  // District centres. `ch` = the chapter that opens it (0 = always open).
  var DISTRICTS = [
    { id: 'plaza', name: 'Portora House', x: 0, z: 0, r: 26, ch: 0, ground: '#c9d3e6', accent: '#c0392b', unit: 'Start here · Main entrance', ox: 0, oz: 0 },
    { id: 'docks', name: 'Performing Arts Wing', x: -62, z: 8, r: 16, ch: 1, ground: '#d8c9a8', accent: '#ff9f43', unit: 'Unit 1 · Digital data', ox: -78, oz: 52 },
    { id: 'works', name: 'Technology & Design Block', x: 52, z: -150, r: 15, ch: 2, ground: '#b9c0c9', accent: '#feca57', unit: 'Unit 1 · Hardware & software', ox: -80, oz: -44 },
    { id: 'port', name: 'STEAM Block', x: -10, z: -151, r: 17, ch: 3, ground: '#a9d6d9', accent: '#1dd1a1', unit: 'Unit 1 · Networks & cloud', ox: 0, oz: -88 },
    { id: 'cyber', name: 'Classroom Block', x: 63, z: -85, r: 13, ch: 4, ground: '#3b3f58', accent: '#ff4dd2', unit: 'Unit 1 · Cyber security', ox: 80, oz: -44 },
    { id: 'justice', name: 'Assembly & Dining Halls', x: -94, z: -60, r: 14, ch: 5, ground: '#e6dcc8', accent: '#c8a2ff', unit: 'Unit 1 · Law, ethics & environment', ox: 80, oz: 52 },
    { id: 'campus', name: 'The Courtyards', x: 1, z: -84, r: 24, ch: 6, ground: '#cfe3c4', accent: '#54a0ff', unit: 'Unit 4 · Digital development concepts', ox: 0, oz: 88 },
    { id: 'tower', name: 'Portora Castle', x: 0, z: 0, r: 20, ch: 7, ground: '#2a2233', accent: '#ff3b3b', unit: 'Finale · Everything together', ox: 0, oz: 150 }
  ];
  // ---- Byte City is a giant-scale Enniskillen Royal Grammar School, laid out from the new-build plans:
  // Portora House at the front (south-east), the courtyards in the middle, the STEAM block and Technology & Design
  // to the north by Lough Erne, the classroom block to the east, the halls and sports to the west, Portora Castle
  // across the water to the north-west, playing fields to the west and lawns and woodland to the south.
  var SPREAD = 1.75, ISLAND_R = 262, RING = 246, KS = 1.35;
  DISTRICTS.forEach(function (d) { if (d.id === 'tower') return; d.x = Math.round(d.x * KS); d.z = Math.round(d.z * KS); d.r = Math.round(d.r * KS); });
  var TOWER = DISTRICTS[7], TDIR = [-0.58, -0.815]; TOWER.x = Math.round(TDIR[0] * (ISLAND_R + 42)); TOWER.z = Math.round(TDIR[1] * (ISLAND_R + 42));
  // old (compact) coordinates -> new (spread out): things inside a district move with it, countryside spreads out
  function remap(x, z) {
    var best = null, bq = 1;
    for (var i = 1; i < DISTRICTS.length; i++) { var d = DISTRICTS[i], q = Math.hypot(x - d.ox, z - d.oz) / (d.r + 16); if (q < bq) { bq = q; best = d; } }
    if (best) return [x + best.x - best.ox, z + best.z - best.oz];
    if (Math.hypot(x, z) < 32) return [x, z];
    return [x * SPREAD, z * SPREAD];
  }
  function remap3(p) { var q = remap(p[0], p[2]); return [q[0], p[1], q[1]]; }

  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

  function World() {
    this.colliders = []; this.grid = {}; this.spots = {}; this.packets = []; this.beacons = []; this.pads = []; this.signs = [];
    this.anim = []; this.lamps = []; this.signs = []; this.movers = []; this.gems = []; this.cores = []; this.crates = [];   // animated decorations {kind, x,y,z, ...}
    this.districts = DISTRICTS;
  }
  World.prototype.addCol = function (x0, x1, z0, z1, top, bottom, tag) {
    var c = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), top: top, bottom: bottom || -5, tag: tag || '' };
    this.colliders.push(c);
    for (var gx = Math.floor(c.x0 / 10); gx <= Math.floor(c.x1 / 10); gx++) for (var gz = Math.floor(c.z0 / 10); gz <= Math.floor(c.z1 / 10); gz++) {
      var k = gx + ',' + gz; (this.grid[k] || (this.grid[k] = [])).push(c);
    }
    return c;
  };
  World.prototype.near = function (x, z) {
    var out = [], seen = new Set();
    for (var gx = Math.floor((x - 2) / 10); gx <= Math.floor((x + 2) / 10); gx++) for (var gz = Math.floor((z - 2) / 10); gz <= Math.floor((z + 2) / 10); gz++) {
      var l = this.grid[gx + ',' + gz]; if (!l) continue;
      for (var i = 0; i < l.length; i++) if (!seen.has(l[i])) { seen.add(l[i]); out.push(l[i]); }
    }
    return out;
  };
  World.prototype.districtAt = function (x, z) {
    var best = null, bd = 1e9;
    for (var i = 0; i < DISTRICTS.length; i++) { var d = DISTRICTS[i], dd = Math.hypot(x - d.x, z - d.z); if (dd < d.r + 6 && dd < bd) { bd = dd; best = d; } }
    return best;
  };

  World.prototype.build = function (R) {
    var B = new BC.Builder(), self = this, rand = rng(20261129), MT = BC.MAT;
    function withMat(m, fn) { var o = B.mat; B.mat = m; fn(); B.mat = o; }
    function desat(c, k) { var g = (c[0] + c[1] + c[2]) / 3; return [c[0] + (g - c[0]) * k, c[1] + (g - c[1]) * k, c[2] + (g - c[2]) * k, c[3] || 0]; }
    function box(x, y, z, w, h, d, col, ry, solid, tag) {
      B.add(P.box(), M4.trs(x, y + h / 2, z, ry || 0, w, h, d), col);
      if (solid !== false) {
        if (!ry || Math.abs(Math.sin(ry * 2)) < 0.01) {
          var sw = (ry && Math.abs(Math.sin(ry)) > 0.7) ? d : w, sd = (ry && Math.abs(Math.sin(ry)) > 0.7) ? w : d;
          self.addCol(x - sw / 2, x + sw / 2, z - sd / 2, z + sd / 2, y + h, y, tag);
        } else { var r = Math.max(w, d) * 0.6; self.addCol(x - r, x + r, z - r, z + r, y + h, y, tag); }
      }
    }
    function cyl(x, y, z, r, h, col, seg, solid, rt) {
      B.add(P.cyl(seg || 16, rt === undefined ? 1 : rt, 1), M4.trs(x, y + h / 2, z, 0, r * 2, h, r * 2), col);
      if (solid !== false) self.addCol(x - r * 0.8, x + r * 0.8, z - r * 0.8, z + r * 0.8, y + h, y);
    }
    function ball(x, y, z, r, col, sy) { B.add(P.sphere(B.mat === MT.leaf ? 9 : 14), M4.trs(x, y, z, 0, r * 2, (sy || r) * 2, r * 2), col); }
    function windows(x, y, z, w, h, d, ry, glowCol) {
      var rows = Math.max(1, Math.floor((h - 1) / 2.2)), cols = Math.max(1, Math.floor(w / 2.2));
      for (var rr = 0; rr < rows; rr++) for (var cc = 0; cc < cols; cc++) {
        if (rand() < 0.15) continue;
        var wx = -w / 2 + (cc + 0.5) * (w / cols), wy = y + 1.4 + rr * 2.2;
        [[0, d / 2 + 0.03, 0], [Math.PI, d / 2 + 0.03, 0]].forEach(function (f) {
          var a = (ry || 0) + f[0], ca = Math.cos(a), sa = Math.sin(a);
          var px = x + ca * wx + sa * f[1], pz = z - sa * wx + ca * f[1];
          var neon = (glowCol[3] || 0) >= 0.85, gc = neon ? glowCol : [0.28 + glowCol[0] * 0.25, 0.36 + glowCol[1] * 0.25, 0.46 + glowCol[2] * 0.25, rand() < 0.12 ? 0.35 : 0];
          var ww = w / cols * 0.55;
          B.add(P.box(), M4.trs(px, wy, pz, a, ww, 1.1, 0.06), gc, MT.glass);
          B.add(P.box(), M4.trs(px - sa * 0.02, wy - 0.62, pz - ca * 0.02, a, ww + 0.25, 0.12, 0.2), [0.86, 0.86, 0.84, 0], MT.concrete);
          B.add(P.box(), M4.trs(px, wy + 0.6, pz, a, ww + 0.12, 0.08, 0.1), [0.3, 0.3, 0.32, 0], MT.paint);
        });
      }
    }
    function building(x, z, w, h, d, col, ry, glowCol, roof, mat) {
      var m = mat !== undefined ? mat : (rand() < 0.4 ? MT.brick : MT.plaster);
      withMat(m, function () { box(x, 0, z, w, h, d, desat(col, 0.22), ry); });
      // plinth and cornice
      withMat(MT.concrete, function () { box(x, 0, z, w + 0.2, 0.5, d + 0.2, [0.62, 0.62, 0.6, 0], ry, false); });
      windows(x, 0, z, w, h, d, ry, glowCol || [0.75, 0.88, 1, 0.55]);
      withMat(MT.concrete, function () {
        box(x, h, z, w + 0.4, 0.35, d + 0.4, desat(roof || shade(col, 0.75), 0.35), ry, false);
        box(x, h + 0.35, z - d / 2, w + 0.4, 0.5, 0.2, [0.7, 0.7, 0.68, 0], 0, false); box(x, h + 0.35, z + d / 2, w + 0.4, 0.5, 0.2, [0.7, 0.7, 0.68, 0], 0, false);
        box(x - w / 2, h + 0.35, z, 0.2, 0.5, d + 0.4, [0.7, 0.7, 0.68, 0], 0, false); box(x + w / 2, h + 0.35, z, 0.2, 0.5, d + 0.4, [0.7, 0.7, 0.68, 0], 0, false);
      });
      withMat(MT.metal, function () {   // rooftop air-con units and vents
        var n = 1 + Math.floor(rand() * 3);
        for (var i = 0; i < n; i++) { var ax = x + (rand() - 0.5) * (w - 2.4), az = z + (rand() - 0.5) * (d - 2.4); box(ax, h + 0.35, az, 1.2, 0.8, 0.9, [0.72, 0.74, 0.76, 0], 0, false); }
        if (rand() < 0.35) cyl(x + w / 4, h + 0.35, z - d / 4, 0.7, 1.6, [0.55, 0.5, 0.46, 0], 10, false);
      });
      self.addCol(x - w / 2 - 0.2, x + w / 2 + 0.2, z - d / 2 - 0.2, z + d / 2 + 0.2, h + 0.35, h);
    }
    function shade(c, k) { return [c[0] * k, c[1] * k, c[2] * k, c[3] || 0]; }
    function tree(x, z, s) {
      s = s || 1;
      var g = [hex('#3d7a34'), hex('#4f8f3a'), hex('#2f6b3a'), hex('#5c8f2e')][Math.floor(rand() * 4)];
      if (rand() < 0.3) {   // pine
        withMat(MT.bark, function () { cyl(x, 0, z, 0.22 * s, 2 * s, hex('#5a3d26'), 8, true); });
        withMat(MT.leaf, function () { for (var k = 0; k < 4; k++) B.add(P.cone(10), M4.trs(x, (1.6 + k * 1.15) * s, z, rand() * 3, (2.8 - k * 0.55) * s, 1.9 * s, (2.8 - k * 0.55) * s), shade(hex('#2c5e3a'), 0.9 + rand() * 0.2)); });
        return;
      }
      withMat(MT.bark, function () {
        cyl(x, 0, z, 0.24 * s, 2.6 * s, hex('#6b4a30'), 8, true, 0.7);
        B.add(P.cyl(6, 0.4, 1), M4.trs(x + 0.35 * s, 2.4 * s, z, 0, 0.18 * s, 1.1 * s, 0.18 * s, 0, -0.6), hex('#6b4a30'));
      });
      withMat(MT.leaf, function () {
        ball(x, 3.1 * s, z, 1.35 * s, g, 1.15 * s);
        for (var k = 0; k < 4; k++) { var a = rand() * 6.28, r = (0.7 + rand() * 0.4) * s; ball(x + Math.sin(a) * r, (2.7 + rand() * 1.2) * s, z + Math.cos(a) * r, (0.75 + rand() * 0.35) * s, shade(g, 0.85 + rand() * 0.3)); }
        ball(x, 4.1 * s, z, 0.85 * s, shade(g, 1.12));
      });
    }
    function bush(x, z, s) { withMat(MT.leaf, function () { var g = hex(['#3f7d35', '#4a8a3a', '#356b30'][Math.floor(rand() * 3)]); for (var k = 0; k < 3; k++) ball(x + (rand() - 0.5) * s, 0.45 * s, z + (rand() - 0.5) * s, 0.6 * s, shade(g, 0.9 + rand() * 0.2), 0.5 * s); }); }
    function flowers(x, z) { var cs = ['#ff6b81', '#feca57', '#ffffff', '#c8a2ff', '#ff9f43']; for (var k = 0; k < 7; k++) { var fx = x + (rand() - 0.5) * 2.4, fz = z + (rand() - 0.5) * 2.4; B.add(P.octa(), M4.trs(fx, 0.25, fz, rand() * 3, 0.22, 0.18, 0.22), hex(cs[Math.floor(rand() * cs.length)]), MT.paint); B.add(P.cyl(4), M4.trs(fx, 0.1, fz, 0, 0.03, 0.2, 0.03), hex('#3d7a34'), MT.leaf); } }
    function lamp(x, z, col) {
      self.lamps.push([x, z, col ? 1 : 0, col ? [col[0], col[1], col[2]] : [1, 0.8, 0.5]]);
      withMat(MT.metal, function () { cyl(x, 0, z, 0.2, 0.5, hex('#2d3436'), 8, true); cyl(x, 0.5, z, 0.1, 3.8, hex('#2d3436'), 8, true); box(x, 4.25, z, 0.5, 0.08, 0.5, hex('#2d3436'), 0, false); });
      ball(x, 4.1, z, 0.28, col || hex('#fff6c8', 1));
    }
    function bench(x, z, ry) { B.mat = MT.wood; box(x, 0.45, z, 2, 0.15, 0.6, hex('#a0522d'), ry, true); B.mat = MT.metal; box(x - 0.8, 0, z, 0.1, 0.45, 0.5, hex('#2d3436'), ry, false); box(x + 0.8, 0, z, 0.1, 0.45, 0.5, hex('#2d3436'), ry, false); box(x, 0.6, z - 0.28, 2, 0.4, 0.06, hex('#a0522d'), ry, false); B.mat = 0; }

    // ---- the ground: Portora hill, ringed by Lough Erne ----
    B.add(P.box(), M4.trs(0, -1.2, 0, 0, 1600, 1, 1600), hex('#2f6fb1'), MT.water);       // Lough Erne
    B.add(P.cyl(72, 1, 1.04), M4.trs(0, -1.15, 0, 0, ISLAND_R * 2 + 6, 2, ISLAND_R * 2 + 6), hex('#cbbf98'), MT.sand);   // shore
    B.add(P.cyl(72), M4.trs(0, -0.95, 0, 0, ISLAND_R * 2, 1.95, ISLAND_R * 2), hex('#6fae55'), MT.grass);   // grass top at y=0
    // Castle island
    B.add(P.cyl(32, 1, 1.05), M4.trs(TOWER.x, -1.0, TOWER.z, 0, 48, 2, 48), hex('#5d6b4f'), MT.grass);
    // bridge across the water to Portora Castle
    (function () {
      var ux = TDIR[0], uz = TDIR[1], a = Math.atan2(ux, uz), s0 = ISLAND_R - 3, s1 = Math.hypot(TOWER.x, TOWER.z) - 21, sm = (s0 + s1) / 2;
      B.add(P.box(), M4.trs(ux * sm, 0, uz * sm, a, 7, 0.4, s1 - s0), hex('#7a6f63'), MT.rock);
      for (var s = s0 + 2; s <= s1 - 1; s += 3) [-1, 1].forEach(function (sd) { cyl(ux * s + uz * sd * 3.6, 0, uz * s - ux * sd * 3.6, 0.15, 1.2, hex('#c0392b', 0.6), 6, false); });
    })();
    // perimeter drive round the whole site (staff, buses and visitors)
    var road = hex('#4a4e56'), ring = RING;
    for (var i = 0; i < 240; i++) {
      var a0 = i / 240 * Math.PI * 2, a1 = (i + 1) / 240 * Math.PI * 2, mx = Math.sin((a0 + a1) / 2) * ring, mz = Math.cos((a0 + a1) / 2) * ring;
      B.add(P.box(), M4.trs(mx, 0.03, mz, (a0 + a1) / 2 + Math.PI / 2, 2 * (ring + 2.6) * Math.sin(Math.PI / 240) + 0.08, 0.05, 5.2), road, MT.asphalt);
      if (i % 3 === 0) B.add(P.box(), M4.trs(mx, 0.07, mz, (a0 + a1) / 2 + Math.PI / 2, 1.6, 0.02, 0.2), hex('#f5f6fa'), MT.paint);
    }

    // ---- building helpers: a pitched slate roof and a school block ----
    function roof(x, y, z, w, d, alongX, col, pitch) {
      var th = pitch || 0.55, ry = alongX ? 0 : Math.PI / 2, L = alongX ? w : d, D = alongX ? d : w, hd = D / 2 + 0.5, rise = hd * Math.tan(th), slab = hd / Math.cos(th);
      withMat(MT.tile, function () {
        [-1, 1].forEach(function (sd) {
          var ox = alongX ? 0 : sd * hd / 2, oz = alongX ? sd * hd / 2 : 0;
          B.add(P.box(), M4.trs(x + ox, y + rise / 2, z + oz, ry, L + 0.6, 0.3, slab, sd * th), col);
        });
      });
      withMat(MT.plaster, function () {   // gable ends
        for (var k = 0; k < 4; k++) { var f = 1 - (k + 0.5) / 4, gw = D * f, gy = y + rise * k / 4;
          [-1, 1].forEach(function (e) { var gx = alongX ? x + e * (L / 2) : x, gz = alongX ? z : z + e * (L / 2); B.add(P.box(), M4.trs(gx, gy + rise / 8, gz, ry, 0.3, rise / 4, gw), [0.86, 0.83, 0.76, 0]); }); }
      });
      return y + rise;
    }
    function block(x, z, w, h, d, col, alongX, roofCol, glow, mat) {
      building(x, z, w, h, d, col, 0, glow || [0.75, 0.88, 1, 0.55], hex('#8a8f98'), mat === undefined ? MT.plaster : mat);
      var top = roof(x, h + 0.35, z, w, d, alongX, roofCol || hex('#4b5563'));
      self.addCol(x - w / 2, x + w / 2, z - d / 2, z + d / 2, top - 0.8, h);
      return top;
    }
    function sign(x, z, ry, text, col) {   // a little name board on posts (text is drawn by the game labels)
      withMat(MT.metal, function () { box(x - 1.6, 0, z, 0.12, 1.6, 0.12, hex('#2d3436'), ry, false); box(x + 1.6, 0, z, 0.12, 1.6, 0.12, hex('#2d3436'), ry, false); });
      box(x, 1.5, z, 3.8, 0.9, 0.12, col, ry, false);
      self.signs.push({ x: x, z: z, y: 2.6, text: text });
    }
    function columns(x0, x1, z, h, n) { for (var c = 0; c < n; c++) cyl(x0 + (x1 - x0) * c / (n - 1), 0.5, z, 0.42, h, hex('#f5f1e6'), 12, true); }
    var cream = hex('#efe6d2'), stone = hex('#cdbfa6'), render = hex('#e9e6e0'), slate = hex('#4b5563'), brickR = hex('#a5543f');

    // ======== ERGS: the whole new-build as one 3D model (from the Isherwood + Ellis design concept) ========
    // north is -z. Portora House faces south onto the forecourt; the courtyards sit in the middle; the STEAM block
    // runs along the north with Technology & Design at its north-east end; the classroom block forms the east
    // side; the multi-purpose hall, dining, performing arts, sports hall and PE wrap the west side.
    var _add = B.add, _addCol = self.addCol, SM = M4.trs(0, 0, 0, 0, KS, 1, KS), nL = self.lamps.length, nB = self.beacons.length, nA = self.anim.length;
    B.add = function (prim, m, col, mat) { return _add.call(B, prim, M4.mul(SM, m), col, mat); };
    self.addCol = function (x0, x1, z0, z1, top, bottom, tag) { return _addCol.call(self, x0 * KS, x1 * KS, z0 * KS, z1 * KS, top, bottom, tag); };
    var glass = hex('#9ec5ff', 0.35), glassDark = hex('#3d5a80', 0.5), metalRoof = hex('#5a6570'), trim = hex('#2d3436');
    function link(x, z, w, h, d) {   // glazed link corridor
      box(x, 0, z, w, h, d, glass, 0, true); B.mat = MT.metal; box(x, h, z, w + 0.6, 0.35, d + 0.6, trim, 0, false); B.mat = 0;
    }
    function canopy(x, z, w, d, h) {   // covered walkway on slim posts
      B.mat = MT.metal; var nx = Math.max(2, Math.round(w / 6)), nz = Math.max(2, Math.round(d / 6));
      for (var i = 0; i < nx; i++) for (var k = 0; k < nz; k++) { if (i > 0 && i < nx - 1 && k > 0 && k < nz - 1) continue; cyl(x - w / 2 + 0.3 + i * (w - 0.6) / (nx - 1), 0, z - d / 2 + 0.3 + k * (d - 0.6) / (nz - 1), 0.12, h, hex('#7f8c8d'), 8, false); }
      box(x, h, z, w, 0.25, d, hex('#dfe6e9'), 0, false); B.mat = 0;
    }
    function clerestory(x, y, z, w, d) { [[0, -d / 2], [0, d / 2]].forEach(function (o) { box(x + o[0], y, z + o[1], w - 0.4, 2.2, 0.15, glassDark, 0, false); }); }
    function door(x, z, ry) { box(x, 0, z, 3.2, 3.6, 0.25, hex('#2d3436', 0.15), ry || 0, false); }

    // ---- Portora House (listed, Georgian) with its east wing ----
    var ph = block(0, -20, 40, 15, 14, cream, true, slate, [1, 0.95, 0.8, 0.5], MT.plaster);
    box(0, 0, -12.2, 14, 0.5, 2.8, hex('#d8d2c4'), 0, true); box(0, 0.5, -12.8, 12, 0.45, 1.5, hex('#d8d2c4'), 0, false);
    columns(-5, 5, -12.2, 9.5, 4); box(0, 10, -12.2, 12.5, 0.9, 1.8, hex('#f5f1e6'), 0, false); roof(0, 10.9, -12.2, 12.5, 1.8, true, hex('#f5f1e6'), 0.35);
    door(0, -13.05);
    [-14, 14].forEach(function (cx) { box(cx, ph - 1.2, -20, 1.2, 2.8, 1.2, hex('#b0a58f'), 0, false); });   // chimneys
    block(26, -18, 12, 13, 22, cream, false, slate, [1, 0.95, 0.8, 0.5], MT.plaster);
    self.beacons.push({ id: 'b0', name: 'Portora House roof', x: 0, y: ph + 0.4, z: -20 });
    // ---- Steele Hall (listed stone hall) and the glazed visitor entrance between them ----
    var sh = block(-34, -12, 12, 10, 22, stone, false, slate, [1, 0.9, 0.7, 0.4], MT.rock);
    box(-34, sh - 0.6, -12, 1.6, 2.4, 1.6, stone, 0, false); roof(-34, sh + 1.8, -12, 1.8, 1.8, true, slate, 0.6);
    link(-24, -18, 8, 6.5, 9); door(-24, -13.4);
    // ---- reception & admin behind the entrance ----
    building(-14, -40, 22, 8, 14, render, 0, [0.85, 0.9, 1, 0.55], hex('#8a8f98'), MT.plaster);
    // ---- performing arts (music, drama) ----
    var pa = block(-62, -20, 24, 10, 34, render, false, slate, [0.9, 0.8, 1, 0.6]);
    for (var e = 0; e < 9; e++) box(-73.9, 3 + Math.abs(Math.sin(e * 1.7)) * 0.1, -32 + e * 2.8, 0.15, 1 + Math.abs(Math.sin(e * 1.7)) * 3, 1.4, hex('#a29bfe', 1), 0, false);   // sound-wave fins
    link(-46, -20, 8, 6, 8);
    // ---- multi-purpose hall (assembly / exam hall) and school meals (dining) ----
    var mph = block(-38, -60, 18, 13, 26, render, false, slate, [1, 0.9, 0.75, 0.5]);
    var din = block(-63, -62, 26, 9, 30, render, true, slate, [1, 0.95, 0.75, 0.5]);
    box(-77.5, 0, -62, 3, 0.8, 14, hex('#dfe6e9'), 0, true); for (var cc2 = 0; cc2 < 5; cc2++) cyl(-77.2, 0.8, -68 + cc2 * 3, 0.4, 6.5, hex('#f5f1e6'), 12, true);
    link(-63, -42, 10, 6, 10);
    // ---- sports hall (glass clerestory band) and PE wing with the pupil entrance canopy ----
    building(-70, -104, 34, 14, 34, hex('#c9d1d6'), 0, [0.8, 0.9, 1, 0.3], metalRoof, MT.metal); clerestory(-70, 10.5, -104, 34, 34);
    building(-100, -100, 22, 8, 26, render, 0, [0.85, 0.9, 1, 0.5], hex('#8a8f98'), MT.plaster);
    canopy(-118, -100, 10, 40, 4.2);
    // ---- STEAM / STEM block: three storeys along the north, with rooflights and a STEM hub ----
    var stt = block(-10, -128, 90, 13, 18, render, true, slate, [0.7, 0.95, 1, 0.65]);
    for (var w = 0; w < 8; w++) box(-48 + w * 11, stt - 1.6, -128, 3.4, 0.4, 3.4, hex('#9ec5ff', 0.6), 0, false);
    box(-10, 0, -118.6, 14, 9, 0.3, glass, 0, false); door(-10, -118.5);   // glazed STEM hub
    self.beacons.push({ id: 'b3', name: 'STEAM Block rooflights', x: -10, y: stt + 0.4, z: -128 });
    // ---- Technology & Design (saw-tooth workshop roof) at the north-east end ----
    building(52, -126, 26, 9, 22, hex('#9aa5ad'), 0, [1, 0.95, 0.7, 0.6], metalRoof, MT.metal);
    for (var sw = 0; sw < 4; sw++) { var zz = -134 + sw * 5.5; roof(52, 9.35, zz, 26, 5, true, metalRoof, 0.7); box(52, 9.35, zz + 2.7, 25, 2, 0.15, glassDark, 0, false); }
    cyl(60, 12, -132, 0.9, 5, hex('#7f8c8d'), 12, false);
    self.beacons.push({ id: 'b2', name: 'Workshop extraction flue', x: 60, y: 17.4, z: -132 });
    // ---- classroom block: the long east side ----
    var ct = block(40, -80, 18, 13, 70, render, false, slate, [0.85, 0.9, 1, 0.6]);
    link(40, -36, 10, 7, 18);
    self.beacons.push({ id: 'b4', name: 'Classroom Block ridge', x: 40, y: ct + 0.4, z: -100 });
    // ---- the courtyards: lower (west) and upper (east), terraces, trees, covered walkway ----
    B.add(P.box(), M4.trs(1, 0.04, -83, 0, 58, 0.06, 70), hex('#c7c1b2'), MT.paving);
    for (var s = 0; s < 4; s++) box(-4 + s * 1.3, 0, -83, 1.3, 0.35 * (4 - s), 56, hex('#cfc9bd'), 0, true);   // terrace step between the courtyards
    canopy(2, -60, 56, 4, 3.6);
    [[-18, -100], [-18, -75], [18, -100], [18, -72], [6, -108]].forEach(function (q, i) { B.add(P.cyl(20), M4.trs(q[0], 0.4, q[1], 0, 6, 0.8, 6), hex('#9e9789'), MT.concrete); tree(q[0], q[1], 1.1); });
    for (var bnc = 0; bnc < 4; bnc++) bench(-20 + bnc * 13, -88, 0);
    // giant { } sculpture and a courtyard clock tower
    [-1, 1].forEach(function (sd) {
      box(sd * 3 + 1, 0, -70, 0.8, 6, 0.8, hex('#54a0ff', 0.6), 0, true);
      box(sd * 2.2 + 1, 0, -70, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false); box(sd * 2.2 + 1, 5.2, -70, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false); box(sd * 3.8 + 1, 2.6, -70, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false);
    });
    [5, 2, 7, 1, 8, 3, 6, 4].forEach(function (h, i) { box(-24 + i * 1.6, 0, -112, 1.2, h * 0.6, 1.2, hex('#54a0ff', 0.25)); });   // sorting pillars
    // ---- the forecourt in front of Portora House ----
    B.add(P.box(), M4.trs(0, 0.04, 6, 0, 60, 0.06, 28), hex('#cbbfa4'), MT.paving);
    B.mat = MT.concrete; cyl(0, 0, 6, 4, 0.8, hex('#b2bec3')); B.mat = MT.water; cyl(0, 0.8, 6, 3.4, 0.05, hex('#74b9ff'), 24, false); B.mat = MT.concrete;
    cyl(0, 0.8, 6, 0.5, 2.2, hex('#dfe6e9'), 12, false); ball(0, 3.2, 6, 0.7, hex('#81ecec', 0.6)); B.mat = 0;
    B.mat = MT.metal; cyl(11, 0, -9, 0.12, 12, hex('#dfe6e9'), 8, true); B.mat = 0; box(12.3, 10, -9, 2.4, 1.5, 0.05, hex('#c0392b', 0.4), 0, false);   // flag
    box(-16, 0, 4, 3, 4, 1.2, hex('#a29bfe')); box(-16, 0.4, 4.62, 2.2, 3, 0.06, hex('#dfe9ff', 0.85), 0, false);                                // wardrobe mirror
    building(17, 3, 7, 4.5, 6, hex('#ffeaa7'), 0, hex('#fff3b0', 0.6), hex('#c0392b'));                                                        // tuck shop
    box(7, 0, 16, 1.4, 2.2, 0.8, hex('#2d3436')); box(7, 1.2, 15.58, 1.1, 0.8, 0.05, hex('#39ff9e', 0.9), 0, false);                            // data kiosk
    box(-7, 0, 14, 4, 2.6, 0.3, hex('#8d6e63')); box(-7, 1.1, 14.17, 3.5, 1.3, 0.05, hex('#fdf6e3', 0.25), 0, false);                           // notice board
    for (var l = 0; l < 6; l++) lamp(-25 + l * 10, 19);
    bench(7, 9, 0); bench(-7, 9, 0);
    [-28, 28].forEach(function (tx) { tree(tx, 8, 1.1); tree(tx, 18, 0.9); });
    // ---- spots used by the story (outdoor places beside the right buildings) ----
    var SP = {
      spawn: [0, 0, 22], wardrobe: [-16, 0, 5.6], shop: [17, 0, 6.8], board: [-7, 0, 15.4], academy: [0, 0, -9.5], yt1: [-12, 0, 1], steele: [-34, 0, 2],
      studio: [-62, 0, 1], gallery: [-48, 0, 6], lighthouse: [-74, 0, 10], warehouse: [-80, 0, -6], dockmaster: [-60, 0, 14],
      cpu: [52, 0, -146], vault: [66, 0, -140], foreman: [44, 0, -146], robot: [40, 0, -152], softshop: [62, 0, -154],
      hub: [-10, 0, -144], servers: [-30, 0, -144], cloud: [12, 0, -146], router: [-2, 0, -152], protocol: [-20, 0, -154], yt3: [6, 0, -158],
      post: [56, 0, -60], bank: [58, 0, -80], clinic: [56, 0, -98], firewall: [62, 0, -112], agent: [64, 0, -70], cipherwall: [68, 0, -90],
      court: [-80, 0, -62], judge: [-81, 0, -58], bandit: [-81, 0, -66], recycle: [-78, 0, -44], archive: [-88, 0, -60], office: [-84, 0, -72], pete: [-90, 0, -45], sports: [-100, 0, -80],
      library: [-18, 0, -96], lab: [20, 0, -96], coach: [4, 0, -84], sortyard: [-20, 0, -108], testlab: [20, 0, -108], yt2: [10, 0, -76]
    };
    Object.keys(SP).forEach(function (k) { self.spots[k] = [SP[k][0] * KS, SP[k][1], SP[k][2] * KS]; });
    // a giant CPU model in the T&D yard, the network lab, server racks and the cloud lab by the STEAM block
    box(52, 0, -152, 12, 1, 10, hex('#2d3436')); box(52, 1, -152, 7, 0.5, 6, hex('#b2bec3')); box(52, 1.5, -152, 3.5, 0.3, 3, hex('#feca57', 0.8), 0, false);
    for (var n = 0; n < 6; n++) { var a = n / 6 * Math.PI * 2, nx = -10 + Math.sin(a) * 7, nz = -150 + Math.cos(a) * 7; box(nx, 0, nz, 0.8, 4.5, 0.8, hex('#2d3436')); ball(nx, 5, nz, 0.6, hex('#1dd1a1', 1)); B.add(P.box(), M4.trs(-10 + Math.sin(a) * 3.5, 3.6, -150 + Math.cos(a) * 3.5, a, 0.1, 0.1, 7), hex('#1dd1a1', 1)); }
    cyl(-10, 0, -150, 1.6, 2.4, hex('#636e72')); ball(-10, 3.2, -150, 1.1, hex('#55efc4', 1));
    for (var rk = 0; rk < 4; rk++) { box(-36, 0, -150 + rk * 3, 2.4, 3.6, 2, hex('#2d3436')); box(-34.75, 1.2, -150 + rk * 3, 0.05, 1.6, 1.4, hex(rk % 2 ? '#1dd1a1' : '#54a0ff', 1), 0, false); }
    ball(14, 3.2, -152, 2, hex('#ffffff', 0.4), 1.3); ball(17, 3.6, -151, 2.4, hex('#ffffff', 0.4), 1.5);
    // medical-room cross, CCTV and the security gate by the classroom block
    box(49.2, 7, -98, 0.15, 0.7, 2.4, hex('#00b894', 1), 0, false); box(49.2, 6.6, -98, 0.15, 1.5, 0.7, hex('#00b894', 1), 0, false);
    box(58, 0, -112, 1.2, 8, 1.2, hex('#ff793f')); box(66, 0, -112, 1.2, 8, 1.2, hex('#ff793f')); box(62, 8, -112, 9.2, 1.2, 1.2, hex('#ff793f', 0.6), 0, false);
    self.anim.push({ kind: 'firewall', x: 62, y: 0, z: -112 });
    [[52, -60], [52, -104], [-48, -40]].forEach(function (q) { B.mat = MT.metal; cyl(q[0], 0, q[1], 0.12, 4.5, hex('#2d3436'), 8, true); B.mat = 0; box(q[0], 4.5, q[1], 0.5, 0.4, 0.9, hex('#dfe6e9'), 0.5, false); ball(q[0] + 0.2, 4.7, q[1] - 0.45, 0.1, hex('#ff3b3b', 1)); });
    // scales-of-justice statue in front of the hall; bins outside dining; bell tower by performing arts; outdoor stage
    cyl(-92, 0, -50, 1.2, 1.6, hex('#b2bec3')); cyl(-92, 1.6, -50, 0.15, 3.4, hex('#feca57', 0.4), 8, false); box(-92, 5, -50, 0.18, 0.18, 3.4, hex('#feca57', 0.4), 0, false);
    ['#0984e3', '#00b894', '#fdcb6e', '#6d4c41'].forEach(function (cc, i) { box(-80 + i * 2.2, 0, -46, 1.6, 1.8, 1.6, hex(cc)); });
    var bt = 16; box(-78, 0, 6, 4, bt, 4, stone); roof(-78, bt, 6, 4, 4, true, slate, 0.9); box(-78, bt - 4, 8.05, 2.2, 2.2, 0.1, hex('#fff6c8', 1), 0, false);
    self.beacons.push({ id: 'b1', name: 'Bell tower', x: -78, y: bt + 2.6, z: 6 });
    box(-58, 0, 14, 12, 0.8, 6, hex('#6d4c41'), 0, true); box(-58, 0.8, 16.9, 12, 4, 0.2, hex('#c0392b', 0.2), 0, false);
    // paths from the forecourt round the outside of the school
    [[-50, 10, 60, 6], [-95, -40, 6, 80], [-60, -150, 110, 6], [52, -40, 6, 120], [70, -6, 30, 6]].forEach(function (p) { B.add(P.box(), M4.trs(p[0], 0.045, p[1], 0, p[2], 0.05, p[3]), hex('#bdb3a0'), MT.paving); });
    // lamps around the outside
    [[-46, 2], [-88, -20], [-88, -70], [-60, -142], [20, -142], [70, -140], [58, -50], [58, -90]].forEach(function (q) { lamp(q[0], q[1]); });
    self.complex = [-125 * KS, 80 * KS, -175 * KS, 32 * KS];
    B.add = _add; self.addCol = _addCol;
    for (var li = nL; li < self.lamps.length; li++) { self.lamps[li][0] *= KS; self.lamps[li][1] *= KS; }
    for (var bi = nB; bi < self.beacons.length; bi++) { self.beacons[bi].x *= KS; self.beacons[bi].z *= KS; }
    for (var ai = nA; ai < self.anim.length; ai++) { self.anim[ai].x *= KS; self.anim[ai].z *= KS; }

    // ---- Portora Castle: the Glitch has taken over the old castle across the water ----
    (function (X, Z) {
      B.mat = MT.rock; box(X, 0, Z, 8, 40, 8, hex('#6b6458')); B.mat = 0; windows(X, 0, Z, 8, 40, 8, 0, hex('#ff3b3b', 1));
      for (var k = 0; k < 8; k++) { var bx = X - 3.5 + (k % 4) * 2.33, bz = k < 4 ? Z - 4 : Z + 4; box(bx, 40, bz, 1, 1.4, 1, hex('#6b6458'), 0, false); }   // battlements
      box(X, 40, Z, 12, 1, 12, hex('#ff3b3b', 0.5));
      // ruined curtain walls
      B.mat = MT.rock; [[-12, 0, 14, 1.4, 5], [12, 4, 1.4, 10, 3.5], [0, -13, 18, 1.4, 4]].forEach(function (w) { box(X + w[0], 0, Z + w[1], w[2], w[4], w[3], hex('#7a7264')); }); B.mat = 0;
      for (var s = 0; s < 26; s++) {   // spiral platforms up the keep
        var a = s * 0.55, rr = 8.5, px = X + Math.sin(a) * rr, pz = Z + Math.cos(a) * rr, py = 1.1 + s * 1.5;
        box(px, py, pz, 3, 0.5, 3, hex(s % 2 ? '#ff3b3b' : '#a29bfe', 0.35), 0, true);
      }
      self.spots.towerBase = [X - TDIR[0] * 9, 0, Z - TDIR[1] * 9]; self.spots.towerTop = [X, 41, Z]; self.spots.ada = [X + 3, 41, Z];
      self.addCol(X - 6, X + 6, Z - 6, Z + 6, 41, 40);
    })(TOWER.x, TOWER.z);

    // ---- school grounds: astroturf, tennis courts, rugby pitches, bus drop-off, car park, memorial gate ----
    function pitch(x, z, w, d, col, lineCol) {
      B.add(P.box(), M4.trs(x, 0.05, z, 0, w, 0.04, d), col, MT.grass);
      [[0, -d / 2, w, 0.25], [0, d / 2, w, 0.25], [-w / 2, 0, 0.25, d], [w / 2, 0, 0.25, d], [0, 0, 0.25, d]].forEach(function (l) { B.add(P.box(), M4.trs(x + l[0], 0.09, z + l[1], 0, l[2], 0.02, l[3]), lineCol, MT.paint); });
    }
    pitch(140, -140, 50, 32, hex('#2e8b57'), hex('#ffffff', 0.4));   // astroturf hockey pitch
    for (var tc = 0; tc < 3; tc++) { pitch(134, -78 + tc * 15, 22, 12, hex('#3867b5'), hex('#ffffff', 0.4)); box(134, 0, -78 + tc * 15, 0.08, 1, 11, hex('#dfe6e9'), 0, false); }   // tennis courts
    [[-200, 20], [-170, 90]].forEach(function (q) {   // rugby pitches with posts
      pitch(q[0], q[1], 46, 30, hex('#5fa04a'), hex('#ffffff', 0.5));
      [-1, 1].forEach(function (e) { B.mat = MT.paint; box(q[0] + e * 23, 0, q[1] - 2.8, 0.25, 8, 0.25, hex('#ffffff'), 0, false); box(q[0] + e * 23, 0, q[1] + 2.8, 0.25, 8, 0.25, hex('#ffffff'), 0, false); box(q[0] + e * 23, 2.8, q[1], 0.2, 0.2, 5.6, hex('#ffffff'), 0, false); B.mat = 0; });
    });
    self.spots.pitches = [-185, 0, 55];
    // bus drop-off loop
    B.add(P.cyl(40, 1, 1, false), M4.trs(-196, 0.04, -150, 0, 26, 0.05, 26), road, MT.asphalt); B.add(P.cyl(30), M4.trs(-196, 0.06, -150, 0, 14, 0.12, 14), hex('#6fae55'), MT.grass); B.add(P.box(), M4.trs(-174, 0.04, -142, 1.2, 6, 0.05, 30), road, MT.asphalt);
    box(-181, 0, -150, 0.3, 3.4, 16, hex('#9ec5ff', 0.4), 0, false); box(-180, 3.4, -150, 3, 0.25, 17, hex('#dfe6e9'), 0, false);   // shelter
    // staff car park
    B.add(P.box(), M4.trs(76, 0.04, 14, 0, 30, 0.05, 22), road, MT.asphalt);
    for (var cp = 0; cp < 9; cp++) [7, 21].forEach(function (rz) { B.add(P.box(), M4.trs(63 + cp * 3.2, 0.08, rz, 0, 0.15, 0.02, 5), hex('#f5f6fa'), MT.paint); });
    // Royal memorial gate and the drive up from Lough Shore Road
    (function () {
      var gx = 140, gz = 200, a = Math.atan2(-gx, -gz + 20), L = Math.hypot(gx, gz - 20) - 30;
      B.add(P.box(), M4.trs(gx / 2 + 6, 0.04, (gz + 20) / 2 + 8, a, 6, 0.05, L), road, MT.asphalt);
      [-1, 1].forEach(function (e) { var px = gx + Math.cos(a) * e * 4.5, pz = gz - Math.sin(a) * e * 4.5; B.mat = MT.rock; box(px, 0, pz, 1.6, 6, 1.6, stone, a, true); B.mat = 0; ball(px, 6.6, pz, 0.6, stone); });
      box(gx, 6, gz, 8, 0.6, 0.6, stone, a, false);
      self.spots.gate = [gx - 6, 0, gz - 8];
    })();

    var GROUNDS = [[-125 * KS, 80 * KS, -175 * KS, 32 * KS], [115, 165, -156, -124], [123, 145, -84, -42], [-223, -177, 5, 35], [-193, -147, 75, 105], [-210, -182, -164, -136], [61, 91, 3, 25], [18, 50, 96, 124]];
    function onGrounds(x, z, m) {
      m = m || 0; for (var i = 0; i < GROUNDS.length; i++) { var g = GROUNDS[i]; if (x > g[0] - m && x < g[1] + m && z > g[2] - m && z < g[3] + m) return true; }
      var L = Math.hypot(140, 200), t = (x * 140 + z * 200) / (L * L); if (t > 0.15 && t < 1 && Math.hypot(x - 140 * t, z - 200 * t) < 6 + m) return true;   // the drive
      return false;
    }
    self.onGrounds = onGrounds;
    // ---- countryside: trees, rocks, rooftop parkour ----
    for (var tr = 0; tr < 260; tr++) {
      var ang = rand() * Math.PI * 2, rad = 30 + rand() * (ISLAND_R - 34), tx = Math.sin(ang) * rad, tz = Math.cos(ang) * rad;
      if (self.districtAt(tx, tz) || Math.abs(Math.hypot(tx, tz) - ring) < 5 || onGrounds(tx, tz, 3)) continue;
      var onRoad = DISTRICTS.some(function (d) { if (d.id === 'plaza') return false; var L = Math.hypot(d.x, d.z), ux = d.x / L, uz = d.z / L, proj = tx * ux + tz * uz; if (proj < 0 || proj > L) return false; return Math.abs(-tx * uz + tz * ux) < 5; });
      if (onRoad) continue;
      if (rand() < 0.8) tree(tx, tz, 0.8 + rand() * 0.6); else if (rand() < 0.5) { B.mat = MT.rock; box(tx, -0.3, tz, 1.5 + rand() * 2, 1.1 + rand(), 1.5 + rand() * 2, hex('#8d8f8a'), rand() * 3, true); B.mat = 0; } else bush(tx, tz, 1 + rand() * 0.6);
    }
    // roadside bushes, lamps and flower beds along the main avenues
    DISTRICTS.forEach(function (d) {
      if (d.id === 'plaza' || d.id === 'tower') return;
      var L = Math.hypot(d.x, d.z), ux = d.x / L, uz = d.z / L;
      for (var s2 = 30; s2 < L - d.r - 2; s2 += 9) {
        [-1, 1].forEach(function (side) {
          var px = ux * s2 + uz * side * 6.2, pz = uz * s2 - ux * side * 6.2;
          if (Math.abs(Math.hypot(px, pz) - RING) < 5) return;
          if ((s2 / 9 | 0) % 2) lamp(px, pz); else bush(px, pz, 1.1);
        });
      }
    });
    for (var fl = 0; fl < 140; fl++) {
      var fa = rand() * Math.PI * 2, fr = 30 + rand() * (ISLAND_R - 36), fx = Math.sin(fa) * fr, fz = Math.cos(fa) * fr;
      if (self.districtAt(fx, fz) || Math.abs(Math.hypot(fx, fz) - RING) < 5 || onGrounds(fx, fz, 2)) continue;
      flowers(fx, fz);
    }
    // ---- open countryside between the districts ----
    function clearOf(x, z, m) {   // not on a road, the ring road, a district or the beach
      var r = Math.hypot(x, z); if (r < 34 || r > ISLAND_R - 6 || Math.abs(r - RING) < 6 + m || onGrounds(x, z, 3 + m)) return false;
      for (var i = 0; i < DISTRICTS.length; i++) { var d = DISTRICTS[i]; if (Math.hypot(x - d.x, z - d.z) < d.r + 6 + m) return false;
        if (i === 0) continue; var L = Math.hypot(d.x, d.z), ux = d.x / L, uz = d.z / L, pr = x * ux + z * uz; if (pr > 0 && pr < Math.min(L, ISLAND_R) && Math.abs(-x * uz + z * ux) < 6 + m) return false; }
      return true;
    }
    // forests: a clump of trees in each wedge between two districts
    var wedges = [0.52, 1.57, 2.62, 3.67, 4.71, 5.76];
    wedges.forEach(function (wa, wi) {
      for (var f = 0; f < 2; f++) {
        var fr0 = 70 + f * 70 + rand() * 20, cx = Math.sin(wa + (rand() - 0.5) * 0.3) * fr0, cz = Math.cos(wa + (rand() - 0.5) * 0.3) * fr0;
        for (var k = 0; k < 16; k++) { var a2 = rand() * 6.283, r2 = Math.sqrt(rand()) * 14, x = cx + Math.cos(a2) * r2, z = cz + Math.sin(a2) * r2; if (clearOf(x, z, 1)) tree(x, z, 0.9 + rand() * 0.7); }
        for (var k2 = 0; k2 < 5; k2++) { var a3 = rand() * 6.283, x3 = cx + Math.cos(a3) * 15, z3 = cz + Math.sin(a3) * 15; if (clearOf(x3, z3, 1)) bush(x3, z3, 1 + rand() * 0.4); }
      }
    });
    // ponds
    var ponds = [];
    [[-30, 150], [150, 40], [-172, 20], [90, 60]].forEach(function (p) {
      var x = p[0], z = p[1]; if (!clearOf(x, z, 9)) return;
      var r = 7 + rand() * 4; ponds.push([x, z, r]);
      B.add(P.cyl(28), M4.trs(x, 0.02, z, 0, r * 2 + 3, 0.04, r * 2 + 3), hex('#d9c9a0'), MT.sand);
      B.add(P.cyl(28), M4.trs(x, 0.05, z, 0, r * 2, 0.04, r * 2), hex('#3d8fd1'), MT.water);
      for (var k = 0; k < 10; k++) { var a = rand() * 6.283, rr = r + 0.6 + rand(); B.mat = MT.leaf; box(x + Math.cos(a) * rr, 0, z + Math.sin(a) * rr, 0.12, 1 + rand() * 0.8, 0.12, hex('#4a7a30'), 0, false); B.mat = 0; }
      B.mat = MT.rock; box(x + r * 0.7, -0.2, z - r * 0.5, 1.8, 1, 1.4, hex('#8d8f8a'), rand() * 3, true); B.mat = 0;
    });
    self.ponds = ponds;
    // solar panels on the south lawn: renewable energy for the school's servers
    for (var sx = 0; sx < 6; sx++) for (var sz = 0; sz < 4; sz++) {
      var px = 22 + sx * 5.2, pz = 100 + sz * 6.5;
      B.mat = MT.metal; box(px, 0, pz, 0.2, 1, 0.2, hex('#7f8c8d'), 0, false); B.mat = MT.glass;
      B.add(P.box(), M4.trs(px, 1.25, pz, 0, 4.4, 0.12, 2.6, -0.45), hex('#1e3799', 0.35)); B.mat = 0; self.addCol(px - 2.2, px + 2.2, pz - 1.2, pz + 1.2, 1.6, 0);
    }
    self.spots.solarfarm = [34, 0, 92];
    // outdoor classroom in the woods
    if (true) { B.mat = MT.rock; cyl(-48, 0, 131, 1.2, 0.35, hex('#636e72'), 10, false); B.mat = MT.wood; box(-48, 0.35, 131, 1.2, 0.3, 0.25, hex('#8d6e63'), 0.6, false); B.mat = 0; bench(-44, 128, 1.2); }
    // a few rocky outcrops and lone trees on the plains
    for (var ro = 0; ro < 40; ro++) { var ra = rand() * 6.283, rr2 = 40 + rand() * (ISLAND_R - 50), rx = Math.sin(ra) * rr2, rz = Math.cos(ra) * rr2; if (!clearOf(rx, rz, 1)) continue; B.mat = MT.rock; box(rx, -0.4, rz, 2 + rand() * 3, 1.2 + rand() * 1.8, 2 + rand() * 3, hex('#8d8f8a'), rand() * 3, true); B.mat = 0; }
    // jump pads (bounce): [x, y, z, power]
    [[-8, 0, -9, 26], [8, 9, -15, 18], [-100, 0, 78, 33], [-80, 0, -56, 25], [-91, 8.35, -54, 24], [20, 0, -89, 27], [-59.5, 0, -28, 22], [56.5, 0, 66, 22], [-11, 9.35, 84, 26], [21, 0, 3, 20],
      [99.5, 0, -50, 34], [92, 18.35, -58, 28], [-66, 0, 54, 22], [8, 0, -76, 22], [92, 0, 60, 22], [8, 0, 93, 24],
      [-20, 0, 92, 26], [24, 0, -26, 20], [-40, 0, 10, 20], [66, 0, 40, 26]].forEach(function (p) {
      var q = remap(p[0], p[2]), py = 0; self.colliders.forEach(function (c) { if (q[0] > c.x0 && q[0] < c.x1 && q[1] > c.z0 && q[1] < c.z1 && c.top > py && c.top < 30) py = c.top; }); p = [q[0], py, q[1], p[3]];
      B.add(P.cyl(20), M4.trs(p[0], p[1] + 0.12, p[2], 0, 2.6, 0.24, 2.6), hex('#ff9ff3', 0.9));
      B.add(P.torus(20, 0.1), M4.trs(p[0], p[1] + 0.26, p[2], 0, 2.8, 2.8, 2.8), hex('#ffffff', 1));
      self.pads.push({ x: p[0], y: p[1] + 0.24, z: p[2], r: 1.4, power: p[3] });
    });
    // ---- lost data packets (collectibles) ----
    var pk = [
      [6, 1, 14], [-18, 1, -4], [20, 6.5, -2], [0, 14, -16], [-12, 1, 20],
      [-70, 1, 40], [-90, 8.4, 64], [-76, 1, 30], [-60, 8, 46], [-100, 1, 70], [-64, 7.6, 36],
      [-90, 9.4, -52], [-68, 3, -50], [-88, 1, -26], [-66, 7, -28], [-100, 1, -40],
      [0, 5.5, -88], [-24, 5, -96], [20, 11.6, -96], [10, 1, -112], [-15, 8.6, -88],
      [66, 23, -58], [80, 29, -62], [94, 19, -56], [62, 15, -38], [98, 25, -34],
      [80, 10, -56], [62, 1, -20], [100, 1, 76], [68, 1, 44], [62, 7, 66], [98, 6, 66],
      [-14, 10, 86], [14, 8, 86], [0, 17, 74], [-20, 1, 108], [22, 1, 100],
      [6, 20, 150], [-6, 31, 152], [0, 42, 150],
      [40, 1, 0], [-40, 1, -10], [0, 1, 40], [0, 1, -40], [44, 1, 44], [-44, 1, -44], [50, 1, -70], [-50, 1, 80], [110, 1, 0], [-112, 1, 0]
    ];
    pk.forEach(function (p, i) {
      var q = remap(p[0], p[2]), y = p[1], x = q[0], z = q[1], best = 0;
      self.colliders.forEach(function (c) { if (x > c.x0 - 0.3 && x < c.x1 + 0.3 && z > c.z0 - 0.3 && z < c.z1 + 0.3 && c.top <= y + 0.6 && c.top > best) best = c.top; });
      for (var k = 0; k < 4; k++) self.colliders.forEach(function (c) { if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && best + 1 > c.bottom && best < c.top) best = c.top; });
      self.packets.push({ id: 'p' + i, x: x, y: best + 1.1, z: z });
    });

    this.buildCourses(B, rand);
    this.mesh = R.upload(B);
    this.tris = B.count / 3;
    this.buildGrass(R, rand);
  };

  // ---- Spyro/Mario-style platform courses: sky islands, moving and crumbling platforms, gems, crates, Data Cores ----
  World.prototype.buildCourses = function (B, rand) {
    var self = this, MT = BC.MAT, gid = 0;
    function island(x, y, z, r, grassCol) {
      B.add(P.cyl(18), M4.trs(x, y - 0.25, z, rand() * 3, r * 2, 0.5, r * 2), grassCol || hex('#6fae55'), MT.grass);
      B.add(P.cyl(18, 1, 1.05), M4.trs(x, y - 0.55, z, 0, r * 2.05, 0.2, r * 2.05), hex('#8a6a4a'), MT.rock);
      B.add(P.cone(9), M4.trs(x, y - 0.65 - r * 0.8, z, rand() * 3, r * 1.9, r * 1.6, r * 1.9, Math.PI), hex('#8d8f8a'), MT.rock);
      for (var k = 0; k < 3; k++) { var a = rand() * 6.28; B.add(P.cone(6), M4.trs(x + Math.sin(a) * r * 0.5, y - 0.8 - r * 0.4 - rand() * r * 0.4, z + Math.cos(a) * r * 0.5, 0, r * 0.5, r * 0.8, r * 0.5, Math.PI), hex('#7d7f7a'), MT.rock); }
      if (rand() < 0.5) B.add(P.sphere(9), M4.trs(x + r * 0.4, y + 0.35, z - r * 0.3, 0, 0.9, 0.7, 0.9), hex('#4f8f3a'), MT.leaf);
      var c = r * 0.72; self.addCol(x - c, x + c, z - c, z + c, y, y - 0.9 - r * 0.6, 'island');
    }
    function gem(x, y, z, col) { self.gems.push({ id: 'g' + (gid++), x: x, y: y, z: z, col: col }); }
    function course(name, start, end, n, colHex, opts) {
      opts = opts || {}; start = remap3(start); end = remap3(end); if (opts.from) opts.from = remap3(opts.from);
      var dx = end[0] - start[0], dz = end[2] - start[2], L = Math.hypot(dx, dz), px = -dz / L, pz = dx / L, prev = null, col = hex(colHex);
      for (var i = 0; i <= n; i++) {
        var t = i / n, wig = Math.sin(i * 1.7) * (opts.wiggle === undefined ? 2.5 : opts.wiggle);
        var x = start[0] + dx * t + px * wig, z = start[2] + dz * t + pz * wig, y = start[1] + (end[1] - start[1]) * t;
        if (opts.spiral) { var a = opts.spiral[2] + t * opts.spiral[3]; x = opts.spiral[0] + Math.sin(a) * opts.spiral[1]; z = opts.spiral[0 + 1] === undefined ? z : opts.spiralZ + Math.cos(a) * opts.spiral[1]; }
        var kind = i === n ? 'core' : i === 0 ? 'island' : (i % 4 === 1 ? 'move' : i % 4 === 3 ? 'crumble' : 'island');
        if (opts.allStatic && kind !== 'core') kind = 'island';
        if (kind === 'island' || kind === 'core') island(x, y, z, kind === 'core' ? 3.6 : 1.9 + rand() * 0.5);
        else self.movers.push({ kind: kind, bx: x, by: y, bz: z, x: x, y: y, z: z, w: kind === 'move' ? 3 : 2.6, d: kind === 'move' ? 3 : 2.6, h: 0.5, ax: px, az: pz, ay: 0, amp: kind === 'move' ? 2.2 : 0, sp: 0.9 + rand() * 0.5, ph: rand() * 6, active: true, timer: 0, fall: 0, col: col });
        gem(x, y + 1.2, z, col);
        if (prev) for (var k = 1; k <= 2; k++) { var u = k / 3; gem(prev[0] + (x - prev[0]) * u, prev[1] + (y - prev[1]) * u + 1.4 + Math.sin(u * Math.PI) * 1.6, prev[2] + (z - prev[2]) * u, col); }
        if (kind === 'core') self.cores.push({ id: 'core_' + name, name: opts.title || name, x: x, y: y + 1.6, z: z });
        prev = [x, y, z];
      }
      // gem trail on the ground leading to the course
      var d = opts.from || [start[0] - dx / L * 14, 0, start[2] - dz / L * 14];
      for (var g = 0; g < 6; g++) { var tt = g / 6; gem(d[0] + (start[0] - d[0]) * tt, 1.0, d[2] + (start[2] - d[2]) * tt, col); }
      // breakable data crates near the start
      [[-3, 2], [3, 3.5]].forEach(function (o) { self.crates.push({ id: 'c' + self.crates.length, x: start[0] - dx / L * 4 + px * o[0], y: 0, z: start[2] - dz / L * 4 + pz * o[0] + o[1] * 0.2, alive: true }); });
    }
    // spiral helper: build an explicit point list
    function spiralCourse(name, cx, cz, r, a0, a1, y0, y1, n, colHex, title) {
      var prev = null, col = hex(colHex);
      for (var i = 0; i <= n; i++) {
        var t = i / n, a = a0 + (a1 - a0) * t, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, y = y0 + (y1 - y0) * t;
        var kind = i === n ? 'core' : i === 0 ? 'island' : (i % 4 === 1 ? 'move' : i % 4 === 3 ? 'crumble' : 'island');
        if (kind === 'island' || kind === 'core') island(x, y, z, kind === 'core' ? 3.4 : 1.9);
        else self.movers.push({ kind: kind, bx: x, by: y, bz: z, x: x, y: y, z: z, w: kind === 'move' ? 3 : 2.6, d: kind === 'move' ? 3 : 2.6, h: 0.5, ax: Math.cos(a), az: -Math.sin(a), ay: 0, amp: kind === 'move' ? 2 : 0, sp: 1.1, ph: i, active: true, timer: 0, fall: 0, col: col });
        gem(x, y + 1.2, z, col);
        if (prev) { var u = 0.5; gem((prev[0] + x) / 2, (prev[1] + y) / 2 + 2.2, (prev[2] + z) / 2, col); }
        if (kind === 'core') self.cores.push({ id: 'core_' + name, name: title, x: x, y: y + 1.6, z: z });
        prev = [x, y, z];
      }
      self.crates.push({ id: 'c' + self.crates.length, x: cx + Math.sin(a0) * r + 2, y: 0, z: cz + Math.cos(a0) * r + 2, alive: true });
    }
    spiralCourse('plaza', 0, 4, 15, -0.9, 2.7, 1.3, 22, 12, '#39ff9e', 'Academy Sky Garden');
    course('docks', [-64, 1.3, 70], [-110, 15, 96], 10, '#ff9f43', { title: 'Lighthouse Isle' });
    course('works', [-56, 1.3, -20], [-102, 19, -24], 10, '#feca57', { title: 'Factory Skyway' });
    course('port', [10, 1.3, -70], [30, 20, -116], 10, '#1dd1a1', { title: 'Cloud Harbour' });
    course('cyber', [98, 1.3, -26], [114, 26, -66], 11, '#ff4dd2', { title: 'Neon Heights' });
    course('justice', [62, 1.3, 30], [106, 18, 22], 10, '#c8a2ff', { title: 'Scales of Justice' });
    course('campus', [20, 1.3, 108], [-26, 20, 112], 10, '#54a0ff', { title: 'Campus Clouds' });
    course('wilds', [-34, 1.3, 26], [-44, 24, 48], 9, '#48dbfb', { title: 'Skyfields', wiggle: 4 });
    // extra crates scattered around the city
    [[24, 10], [-22, -18], [36, -40], [-40, 40], [44, 70], [-30, -70], [60, 0], [-64, 0], [8, 44], [-8, -44]].forEach(function (p) { p = remap(p[0], p[1]); self.crates.push({ id: 'c' + self.crates.length, x: p[0], y: 0, z: p[1], alive: true }); });
  };
  World.prototype.updateMovers = function (t, dt, player) {
    this.movers.forEach(function (m) {
      var ox = m.x, oy = m.y, oz = m.z;
      if (m.kind === 'move') { var s = Math.sin(t * m.sp + m.ph) * m.amp; m.x = m.bx + m.ax * s; m.z = m.bz + m.az * s; m.y = m.by + Math.sin(t * m.sp * 0.7 + m.ph) * 0.4; }
      if (m.kind === 'crumble') {
        if (m.timer > 0) { m.timer += dt; if (m.timer > 0.75) { m.active = false; m.fall += dt; m.y = m.by - m.fall * m.fall * 9; } if (m.timer > 3.8) { m.timer = 0; m.fall = 0; m.active = true; m.y = m.by; } }
      }
      m.dx = m.x - ox; m.dy = m.y - oy; m.dz = m.z - oz;
    });
  };

  // ---- a separate mesh of swaying grass tufts (drawn on Medium/High only, no shadows cast) ----
  World.prototype.buildGrass = function (R, rand) {
    var self = this, G = new BC.Builder(), P0 = new (function () { this.p = []; this.n = []; })();
    var tuft = { p: [], n: [] }, up = [0, 1, 0];
    for (var b = 0; b < 5; b++) {
      var a = b / 5 * Math.PI * 2 + 0.4, h = 0.45 + (b % 3) * 0.14, lean = 0.12 + (b % 2) * 0.1, ox = Math.cos(a) * 0.09, oz = Math.sin(a) * 0.09;
      var px = -Math.sin(a) * 0.045, pz = Math.cos(a) * 0.045;
      var A = [ox - px, 0, oz - pz], Bv = [ox + px, 0, oz + pz], C = [ox * 2 + Math.cos(a) * lean, h, oz * 2 + Math.sin(a) * lean];
      tuft.p.push(A, Bv, C, Bv, A, C); tuft.n.push(up, up, up, up, up, up);
    }
    function blocked(x, z) {
      var r = Math.hypot(x, z);
      if (r > BC.ISLAND_R - 4) return true;
      if (self.districtAt(x, z)) return true;
      if (Math.abs(r - RING) < 3.4 || (self.onGrounds && self.onGrounds(x, z, 1))) return true;
      for (var i = 1; i < DISTRICTS.length - 1; i++) { var d = DISTRICTS[i], L = Math.hypot(d.x, d.z), ux = d.x / L, uz = d.z / L, pr = x * ux + z * uz; if (pr > 0 && pr < L && Math.abs(-x * uz + z * ux) < 4.6) return true; }
      var cs = self.near(x, z); for (var k = 0; k < cs.length; k++) { var c = cs[k]; if (x > c.x0 - 0.3 && x < c.x1 + 0.3 && z > c.z0 - 0.3 && z < c.z1 + 0.3 && c.bottom < 0.5) return true; }
      return false;
    }
    var placed = 0;
    for (var i = 0; i < 40000 && placed < 9000; i++) {
      var x = (rand() * 2 - 1) * BC.ISLAND_R, z = (rand() * 2 - 1) * BC.ISLAND_R;
      if (blocked(x, z)) continue;
      var shade = 0.75 + rand() * 0.45, s = 0.7 + rand() * 0.8;
      G.add(tuft, M4.trs(x, 0, z, rand() * 6.3, s, s * (0.8 + rand() * 0.5), s), [0.36 * shade, 0.62 * shade, 0.27 * shade, 0], 17);
      placed++;
    }
    this.grassMesh = R.upload(G);
    this.grassTris = G.count / 3;
  };

  // ---- physics query used by the player ----
  World.prototype.collide = function (o, r, h) {   // o: {x,y,z,vy, onGround}
    o.onGround = false;
    var floor = -50, d = Math.hypot(o.x, o.z), dt = Math.hypot(o.x - TOWER.x, o.z - TOWER.z);
    var onIsland = d < ISLAND_R + 2, onTowerIsland = dt < 25, bAlong = o.x * TDIR[0] + o.z * TDIR[1], onBridge = Math.abs(o.x * TDIR[1] - o.z * TDIR[0]) < 3.6 && bAlong > ISLAND_R - 4 && bAlong < Math.hypot(TOWER.x, TOWER.z) - 19;
    if (onIsland || onTowerIsland) floor = 0;
    if (onBridge) floor = Math.max(floor, 0.2);
    var cs = this.near(o.x, o.z);
    for (var pass = 0; pass < 2; pass++) for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (o.x + r <= c.x0 || o.x - r >= c.x1 || o.z + r <= c.z0 || o.z - r >= c.z1) continue;
      if (o.y >= c.top - 0.45) { if (c.top > floor) floor = c.top; continue; }
      if (o.y + h <= c.bottom) { if (o.vy > 0 && o.y + h + o.vy * 0.02 > c.bottom) { o.vy = 0; } continue; }
      // push out horizontally along the shallowest axis
      var px1 = c.x1 - (o.x - r), px0 = (o.x + r) - c.x0, pz1 = c.z1 - (o.z - r), pz0 = (o.z + r) - c.z0;
      var m = Math.min(px1, px0, pz1, pz0);
      if (m === px1) o.x += px1; else if (m === px0) o.x -= px0; else if (m === pz1) o.z += pz1; else o.z -= pz0;
    }
    o.onMover = null;
    var dyn = this.movers.concat(this.crateCols || []);
    for (var di = 0; di < dyn.length; di++) {
      var mv = dyn[di]; if (!mv.active) continue;
      var hx = mv.w / 2, hz = mv.d / 2, top = mv.y + (mv.top || 0), bot = top - mv.h;
      if (o.x + r <= mv.x - hx || o.x - r >= mv.x + hx || o.z + r <= mv.z - hz || o.z - r >= mv.z + hz) continue;
      if (o.y >= top - 0.5 && o.vy <= 0.5) { if (top >= floor) { floor = top; o.onMover = mv; } continue; }
      if (o.y + h <= bot) { if (o.vy > 0 && o.y + h > bot - 0.1) o.vy = 0; continue; }
      var a1 = (mv.x + hx) - (o.x - r), a0 = (o.x + r) - (mv.x - hx), b1 = (mv.z + hz) - (o.z - r), b0 = (o.z + r) - (mv.z - hz), mm = Math.min(a1, a0, b1, b0);
      if (mm === a1) o.x += a1; else if (mm === a0) o.x -= a0; else if (mm === b1) o.z += b1; else o.z -= b0;
    }
    if (o.y <= floor) { o.y = floor; if (o.vy < 0) o.vy = 0; o.onGround = true; } else o.onMover = null;
    o.floor = floor;
    // keep in the sea's shallows
    if (!onIsland && !onTowerIsland && !onBridge && o.y < -0.5) o.inWater = true; else o.inWater = false;
  };

  World.prototype.remap = remap; World.prototype.remap3 = remap3;
  BC.World = World; BC.DISTRICTS = DISTRICTS; BC.ISLAND_R = ISLAND_R; BC.RING = RING; BC.TOWER = TOWER; BC.SPREAD = SPREAD;
})();
