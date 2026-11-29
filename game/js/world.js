/* Byte City — the open world: island, districts, buildings, colliders, collectibles. */
(function () {
  'use strict';
  var M4 = BC.M4, P = BC.P, hex = BC.hex;

  // District centres. `ch` = the chapter that opens it (0 = always open).
  var DISTRICTS = [
    { id: 'plaza', name: 'Portora House', x: 0, z: 6, r: 28, ch: 0, ground: '#c9d3e6', accent: '#c0392b', unit: 'Start here · Main entrance', ox: 0, oz: 0 },
    { id: 'docks', name: 'Performing Arts', x: -126, z: -92, r: 12, ch: 1, ground: '#d8c9a8', accent: '#ff9f43', unit: 'Unit 1 · Digital data', ox: -78, oz: 52 },
    { id: 'works', name: 'Technology & Design', x: 104, z: -214, r: 13, ch: 2, ground: '#b9c0c9', accent: '#feca57', unit: 'Unit 1 · Hardware & software', ox: -80, oz: -44 },
    { id: 'port', name: 'STEAM Block', x: -95, z: -212, r: 14, ch: 3, ground: '#a9d6d9', accent: '#1dd1a1', unit: 'Unit 1 · Networks & cloud', ox: 0, oz: -88 },
    { id: 'cyber', name: 'Classroom Range', x: 64, z: -100, r: 10, ch: 4, ground: '#3b3f58', accent: '#ff4dd2', unit: 'Unit 1 · Cyber security', ox: 80, oz: -44 },
    { id: 'justice', name: 'Assembly Hall', x: -76, z: -61, r: 8, ch: 5, ground: '#e6dcc8', accent: '#c8a2ff', unit: 'Unit 1 · Law, ethics & environment', ox: 80, oz: 52 },
    { id: 'campus', name: 'The Courtyards', x: -16, z: -118, r: 30, ch: 6, ground: '#cfe3c4', accent: '#54a0ff', unit: 'Unit 4 · Digital development concepts', ox: 0, oz: 88 },
    { id: 'tower', name: 'Portora Castle', x: 0, z: 0, r: 20, ch: 7, ground: '#2a2233', accent: '#ff3b3b', unit: 'Finale · Everything together', ox: 0, oz: 150 }
  ];
  // ---- Byte City is a giant-scale Enniskillen Royal Grammar School, laid out from the new-build plans:
  // Portora House at the front (south-east), the courtyards in the middle, the STEAM block and Technology & Design
  // to the north by Lough Erne, the classroom block to the east, the halls and sports to the west, Portora Castle
  // across the water to the north-west, playing fields to the west and lawns and woodland to the south.
  var SPREAD = 1.75, ISLAND_R = 330, RING = 99999, KS = 1;
  // u runs north-east (towards Lough Erne), v runs south-east (towards Enniskillen town)
  function UV(x, z) { return [(x - z) * 0.7071, (x + z) * 0.7071]; }
  function shoreU(v) { return 262 - Math.max(0, -(v + 110)) * 1.3 + Math.sin(v / 37) * 6 + 26 * Math.max(0, Math.min(1, (v + 250) / 80)); }
  function inLough(x, z) { var q = UV(x, z); return q[0] > shoreU(q[1]); }
  function outOfBounds(x, z) { return Math.abs(x) > 400 || Math.abs(z) > 400; }
  // ---- Portora Hill (heights from Google Earth: school ~71 m, west lawn ~58 m, playing fields ~53 m, river ~45 m) ----
  // the school sits on a flat plateau at y = 0; the land falls to the playing fields and steeply to the water
  var TOWER_XZ = [-215, -209], WATER_Y = -14, PLAT = [-184, 140, -242, 36], TERR = [];   // TERR: flat pads [x0,x1,z0,z1,height]
  function sm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function rectOut(x, z, r) { var dx = Math.max(r[0] - x, 0, x - r[1]), dz = Math.max(r[2] - z, 0, z - r[3]); return Math.hypot(dx, dz); }
  function hAt(x, z) {
    var q = UV(x, z), dw = shoreU(q[1]) - q[0];   // distance to the water's edge
    if (dw <= 0) return WATER_Y - 3 + Math.max(-4, dw * 0.15);   // lough bed
    var d = rectOut(x, z, PLAT), h = -11 * sm(d / 95) + (Math.sin(x * 0.031) * Math.sin(z * 0.027) * 1.6 + Math.sin(x * 0.011 + z * 0.017) * 2) * sm(d / 50);
    h = Math.max(h, WATER_Y + 2.5);
    for (var i = 0; i < TERR.length; i++) { var t = TERR[i], w = 1 - sm(rectOut(x, z, t) / 14); if (w > 0) h += (t[4] - h) * w; }
    var bank = 1 - (1 - sm(dw / 34)) * sm(d / 12); return WATER_Y + 0.7 + (h - WATER_Y - 0.7) * bank;   // wooded banks run steeply down to the lough
  }
  function groundAt(x, z) { return inLough(x, z) ? WATER_Y : hAt(x, z); }
  // Lough Shore Road (south-west edge, past the Royal Memorial Gate) and Castle Lane (up the west side to the castle)
  var ROAD = [[-380, -20], [-250, 30], [-120, 150], [20, 196], [140, 214], [260, 262], [380, 300]];
  var LANE = [[-252, 30], [-236, -20], [-228, -110], [-222, -192]];   // Castle Lane: Lough Shore Road up past the Eisenhower Playing Fields to Portora Castle
  TERR.push([-292, -252, -194, -16, -11]);   // Eisenhower Playing Fields, on the low ground by Castle Lane
  TERR.push([126, 200, -170, -86, -2.5]);    // hockey astro and tennis courts
  var BOAT = (function () { var nx = 0.7071, nz = -0.7071, sx = 215, sz = -60; for (var k = 0; k < 160 && !inLough(sx, sz); k++) { sx += nx; sz += nz; } return [sx - nx * 13, sz - nz * 13]; })();
  TERR.push([BOAT[0] - 16, BOAT[0] + 16, BOAT[1] - 16, BOAT[1] + 16, WATER_Y + 0.9]);   // boat house apron at the water's edge
  TERR.push([TOWER_XZ[0] - 18, TOWER_XZ[0] + 18, TOWER_XZ[1] - 18, TOWER_XZ[1] + 18, WATER_Y + 2.5]);   // the castle above the old ford
  var PDRIVE = [[-236, -20], [-205, -28], [-222, -46], [-188, -56], [-173, -60]];   // pupils' entrance 2: the switchback drive up to the drop-off
  var TOWER = DISTRICTS[7], TDIR = [-0.58, -0.815]; TOWER.x = -215; TOWER.z = -209;   // Portora Castle, on the lough shore north-west of the school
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
    if (this._lift) { var ly = this._lift((x0 + x1) / 2, (z0 + z1) / 2); bottom = (bottom || -5) + ly; top += ly; }
    var c = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), top: top, bottom: bottom || -5, tag: tag || '' };
    this.colliders.push(c);
    for (var gx = Math.floor(c.x0 / 10); gx <= Math.floor(c.x1 / 10); gx++) for (var gz = Math.floor(c.z0 / 10); gz <= Math.floor(c.z1 / 10); gz++) {
      var k = gx + ',' + gz; (this.grid[k] || (this.grid[k] = [])).push(c);
    }
    return c;
  };
  // an oriented box (for the angled north wing and T&D): stored with its bounding box for the grid
  World.prototype.addColRot = function (cx, cz, hw, hd, ang, top, bottom, tag) {
    var ca = Math.cos(ang), sa = Math.sin(ang), ex = Math.abs(hw * ca) + Math.abs(hd * sa), ez = Math.abs(hw * sa) + Math.abs(hd * ca);
    var c = World.prototype.addCol.call(this, cx - ex, cx + ex, cz - ez, cz + ez, top, bottom, tag);
    c.rot = true; c.cx = cx; c.cz = cz; c.hw = hw; c.hd = hd; c.ca = ca; c.sa = sa;
    return c;
  };
  // is (x,z) inside collider c, grown by m? (handles oriented boxes)
  World.prototype.inside = function (c, x, z, m) {
    if (!c.rot) return x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m;
    var dx = x - c.cx, dz = z - c.cz, lx = dx * c.ca - dz * c.sa, lz = dx * c.sa + dz * c.ca;
    return Math.abs(lx) < c.hw + m && Math.abs(lz) < c.hd + m;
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
    // everything built off the school plateau sits on the hillside (or floats on the lough)
    var anchor = null, _bAdd = B.add;
    function liftAt(x, z) { return anchor !== null ? anchor : Math.max(hAt(x, z), WATER_Y); }
    B.add = function (p, m, c, mt) { var y = liftAt(m[12], m[14]); if (y) { m = m.slice(); m[13] += y; } return _bAdd.call(B, p, m, c, mt); };
    self._lift = liftAt;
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

    // ---- the ground: Portora Hill, with Lough Erne along the north-east and round the north-west ----
    B.add(P.box(), M4.trs(0, WATER_Y - 0.5, 0, 0, 1800, 1, 1800), hex('#2f6fb1'), MT.water);       // Lough Erne / River Erne
    (function () {   // the hill itself: a height-mapped mesh
      var STEP = 6, grass = { p: [], n: [] }, sand = { p: [], n: [] };
      function nrm(x, z) { var e = 1.5, dx = (hAt(x + e, z) - hAt(x - e, z)) / (2 * e), dz = (hAt(x, z + e) - hAt(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz); return [-dx / l, 1 / l, -dz / l]; }
      for (var gx = -402; gx < 402; gx += STEP) for (var gz = -402; gz < 402; gz += STEP) {
        var c = [[gx, gz], [gx, gz + STEP], [gx + STEP, gz + STEP], [gx + STEP, gz]], hs = c.map(function (q) { return hAt(q[0], q[1]); });
        var lo = Math.min.apply(null, hs); if (lo < WATER_Y - 3.5 && Math.max.apply(null, hs) < WATER_Y - 0.6) continue;   // deep under the lough
        var uq = UV(gx + STEP / 2, gz + STEP / 2), tgt = shoreU(uq[1]) - uq[0] < 7 ? sand : grass, v = c.map(function (q, i) { return [q[0], hs[i], q[1]]; }), n = c.map(function (q) { return nrm(q[0], q[1]); });
        tgt.p.push(v[0], v[1], v[2], v[0], v[2], v[3]); tgt.n.push(n[0], n[1], n[2], n[0], n[2], n[3]);
      }
      anchor = 0; B.add(grass, M4.ident(), hex('#6fae55'), MT.grass); B.add(sand, M4.ident(), hex('#b9ab86'), MT.sand); anchor = null;
    })();
    for (var rv = -300; rv < 300; rv += 23) { var ru = shoreU(rv) - 1, rx = (ru + rv) * 0.7071, rz = (rv - ru) * 0.7071; if (Math.abs(rx) > 380 || Math.abs(rz) > 380) continue; withMat(MT.leaf, function () { for (var k = 0; k < 5; k++) box(rx + (rand() - 0.5) * 4, 0, rz + (rand() - 0.5) * 4, 0.12, 1 + rand(), 0.12, hex('#4a7a30'), 0, false); }); }
    (function () { var jv = -40, ju = shoreU(jv); for (var k = 0; k < 6; k++) { var uu = ju - 2 + k * 3; box((uu + jv) * 0.7071, -0.2, (jv - uu) * 0.7071, 3, 0.3, 3, hex('#8d6e63'), 0, true); } self.spots.jetty = [(ju - 4 + jv) * 0.7071, 0, (jv - ju + 4) * 0.7071]; })();
    var road = hex('#4a4e56');
    // a strip of road draped over the hillside
    function ribbon(x0, z0, x1, z1, w, col, mat, ext0, ext1) {
      var dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, px = -uz * w / 2, pz = ux * w / 2, R0 = { p: [], n: [] }, up = [0, 1, 0];
      x0 -= ux * (ext0 || 0); z0 -= uz * (ext0 || 0); L += (ext0 || 0) + (ext1 || 0);
      function v(t, sd) { var x = x0 + ux * t + px * sd, z = z0 + uz * t + pz * sd; return [x, Math.max(hAt(x, z), WATER_Y) + 0.1, z]; }
      for (var t = 0; t < L; t += 2) { var t1 = Math.min(L, t + 2), a = v(t, -1), b = v(t1, -1), c = v(t1, 1), d = v(t, 1); R0.p.push(a, b, c, a, c, d, a, c, b, a, d, c); for (var k = 0; k < 12; k++) R0.n.push(up); }
      anchor = 0; B.add(R0, M4.ident(), col, mat); anchor = null;
    }
    function roadLine(pts, w, lines) {
      for (var i = 0; i < pts.length - 1; i++) {
        var a0 = pts[i], a1 = pts[i + 1], dx = a1[0] - a0[0], dz = a1[1] - a0[1], L = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
        ribbon(a0[0], a0[1], a1[0], a1[1], w, road, MT.asphalt, i > 0 ? w * 0.3 : 0, i < pts.length - 2 ? w * 0.3 : 0);
        if (lines) for (var t = 4; t < L; t += 7) B.add(P.box(), M4.trs(a0[0] + dx * t / L, 0.13, a0[1] + dz * t / L, ang, 0.25, 0.02, 2.6), hex('#f5f6fa'), MT.paint);
      }
    }
    roadLine(ROAD, 8, true); roadLine(LANE, 5, false); roadLine(PDRIVE, 6, false);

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
    // a Georgian hipped slate roof; ridge along the longer side
    function hipRoof(x, y, z, w, d, col, pitch) {
      var th = pitch || 0.5, W = w + 1, D = d + 1, along = W >= D, L = along ? W : D, S = along ? D : W, rise = S / 2 * Math.tan(th);
      withMat(MT.tile, function () { B.add(P.hip(S / 2 / L), M4.trs(x, y, z, along ? 0 : Math.PI / 2, L, rise, S), col); });
      return y + rise;
    }
    // a sash window on a wall face: (px,pz) on the face, (nx,nz) the outward normal
    var sashGlass = hex('#2b3a48'), sashFrame = hex('#fbf8f0');
    function sash(px, py, pz, nx, nz, ww, wh, panes) {
      var ry = nz !== 0 ? 0 : Math.PI / 2, o = function (t) { t += WALL_T / 2; return [px + nx * t, pz + nz * t]; }, p;
      p = o(0.05); B.add(P.box(), M4.trs(p[0], py - 0.12, p[1], ry, ww + 0.36, wh + 0.3, 0.08), sashFrame, MT.plaster);
      p = o(0.1); B.add(P.box(), M4.trs(p[0], py, p[1], ry, ww, wh, 0.06), sashGlass, MT.glass);
      p = o(0.15); B.add(P.box(), M4.trs(p[0], py, p[1], ry, 0.09, wh, 0.05), sashFrame, MT.plaster);
      for (var i = 1; i < (panes || 3); i++) B.add(P.box(), M4.trs(p[0], py + wh * i / (panes || 3), p[1], ry, ww, 0.07, 0.05), sashFrame, MT.plaster);
      p = o(0.18); B.add(P.box(), M4.trs(p[0], py - 0.2, p[1], ry, ww + 0.5, 0.18, 0.3), hex('#e8e2d4'), MT.concrete);   // stone sill
    }
    // a row of sash windows on one face of a block, floor by floor (tops of the upper floor are shorter, as on Georgian fronts)
    function sashFront(a0, a1, fixed, nx, nz, floors, bays, skip) {
      for (var f = 0; f < floors; f++) for (var b = 0; b < bays; b++) {
        if (skip && skip(f, b)) continue;
        var t = a0 + (a1 - a0) * (b + 0.5) / bays, wh = f === floors - 1 && floors > 2 ? 1.9 : 2.7, y = f * 5.4 + 1.3;
        if (nz !== 0) sash(t, y, fixed, nx, nz, 1.45, wh, f === floors - 1 && floors > 2 ? 2 : 3); else sash(fixed, y, t, nx, nz, 1.45, wh, 3);
      }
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

    // ======== walk-in buildings: hollow shells, doorways, corridors, stairs and furnished rooms ========
    var WALL_T = 0.5, DOOR_H = 3.8, floorCol = hex('#d9d2c3'), wallIn = hex('#eef0f2'), corrFloor = hex('#b9c3cc');
    var ROOMS = {};   // name -> [x, y, z] (unscaled); turned into spots at the end
    var noBands = false;
    function wallRun(side, a0, a1, fixed, y0, h, col, gaps, outside) {
      gaps = (gaps || []).slice().sort(function (p, q) { return p[0] - q[0]; });
      var cur = a0, segs = [];
      gaps.forEach(function (g) { if (g[0] > cur) segs.push([cur, g[0]]); var dh = g[2] || DOOR_H; if (h > dh) { var c = (g[0] + g[1]) / 2, L = g[1] - g[0]; if (side === 'N' || side === 'S') box(c, y0 + dh, fixed, L, h - dh, WALL_T, col, 0, true); else box(fixed, y0 + dh, c, WALL_T, h - dh, L, col, 0, true); } cur = Math.max(cur, g[1]); });
      if (cur < a1) segs.push([cur, a1]);
      segs.forEach(function (s) {
        var c = (s[0] + s[1]) / 2, L = s[1] - s[0]; if (L < 0.05) return;
        if (side === 'N' || side === 'S') box(c, y0, fixed, L, h, WALL_T, col, 0, true); else box(fixed, y0, c, WALL_T, h, L, col, 0, true);
        if (outside && L > 3 && !noBands) {   // window bands on the outside face, one per storey
          var o = outside * (WALL_T / 2 + 0.05);
          for (var k = 0; k * 5.4 + 1.6 < h - 1; k++) { var wy = y0 + 1.6 + k * 5.4; if (k === 0 && y0 === 0 && L < 5) continue;
            if (side === 'N' || side === 'S') B.add(P.box(), M4.trs(c, wy + 1, fixed + o, 0, L - 1.6, 1.8, 0.08), hex('#9ec5ff', 0.25), MT.glass);
            else B.add(P.box(), M4.trs(fixed + o, wy + 1, c, 0, 0.08, 1.8, L - 1.6), hex('#9ec5ff', 0.25), MT.glass); }
        }
      });
    }
    // a rectangular shell. doors: {N|S|E|W: [[centre, width], ...]} (ground floor only)
    function shell(x0, x1, z0, z1, h, col, doors, mat) {
      doors = doors || {};
      function g(side) { return (doors[side] || []).map(function (d) { return [d[0] - d[1] / 2, d[0] + d[1] / 2]; }); }
      withMat(mat === undefined ? MT.plaster : mat, function () {
        wallRun('S', x0, x1, z1, 0, h, col, g('S'), 1); wallRun('N', x0, x1, z0, 0, h, col, g('N'), -1);
        wallRun('W', z0, z1, x0, 0, h, col, g('W'), -1); wallRun('E', z0, z1, x1, 0, h, col, g('E'), 1);
      });
      withMat(MT.concrete, function () { box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0 + 0.4, 0.5, z1 - z0 + 0.4, [0.62, 0.62, 0.6, 0], 0, false); });
      B.add(P.box(), M4.trs((x0 + x1) / 2, 0.055, (z0 + z1) / 2, 0, x1 - x0 - 0.4, 0.05, z1 - z0 - 0.4), floorCol, MT.tile);
    }
    function slab(x0, x1, z0, z1, y, holes, col) {   // a walkable floor/ceiling with optional rectangular holes
      var rects = [[x0, x1, z0, z1]];
      (holes || []).forEach(function (hh) {
        var out = []; rects.forEach(function (r) {
          if (hh[0] >= r[1] || hh[1] <= r[0] || hh[2] >= r[3] || hh[3] <= r[2]) { out.push(r); return; }
          if (hh[2] > r[2]) out.push([r[0], r[1], r[2], hh[2]]); if (hh[3] < r[3]) out.push([r[0], r[1], hh[3], r[3]]);
          var za = Math.max(r[2], hh[2]), zb = Math.min(r[3], hh[3]);
          if (hh[0] > r[0]) out.push([r[0], hh[0], za, zb]); if (hh[1] < r[1]) out.push([hh[1], r[1], za, zb]);
        }); rects = out;
      });
      withMat(MT.concrete, function () { rects.forEach(function (r) { if (r[1] - r[0] > 0.1 && r[3] - r[2] > 0.1) box((r[0] + r[1]) / 2, y - 0.35, (r[2] + r[3]) / 2, r[1] - r[0], 0.35, r[3] - r[2], col || [0.82, 0.8, 0.76, 0], 0, true); }); });
      // ceiling lights underneath
      for (var lx = x0 + 4; lx < x1 - 2; lx += 8) for (var lz = z0 + 3; lz < z1 - 2; lz += 7) {
        if ((holes || []).some(function (hh) { return lx > hh[0] && lx < hh[1] && lz > hh[2] && lz < hh[3]; })) continue;
        B.add(P.box(), M4.trs(lx, y - 0.4, lz, 0, 2.2, 0.06, 0.8), hex('#fffbe6', 1));
      }
    }
    function stairs(xs, zc, dir, y0, rise, n, width, alongZ) {   // a straight flight, each step a solid block
      withMat(MT.concrete, function () {
        for (var i = 0; i < n; i++) { var t = (i + 0.5) * 0.95 * dir; if (alongZ) box(zc, y0, xs + t, width, (i + 1) * rise, 0.95, hex('#a4adb5'), 0, true); else box(xs + t, y0, zc, 0.95, (i + 1) * rise, width, hex('#a4adb5'), 0, true); }
      });
      return n * 0.95;
    }
    // ---- furniture ----
    var wood = hex('#b07a4a'), dark = hex('#2d3436');
    function desk(x, z, pc) { withMat(MT.wood, function () { box(x, 0, z, 1.6, 0.78, 0.8, wood, 0, true); }); box(x, 0, z + 0.75, 0.6, 0.46, 0.55, hex('#2f3640'), 0, false); if (pc) { box(x, 0.78, z - 0.15, 0.7, 0.5, 0.06, dark, 0, false); box(x, 0.86, z - 0.11, 0.6, 0.36, 0.02, hex('#54a0ff', 1), 0, false); } }
    function board(x, y, z, alongX) { if (alongX) { box(x, y + 1.3, z, 5, 1.8, 0.1, hex('#ffffff'), 0, false); box(x, y + 1.2, z, 5.3, 0.12, 0.25, hex('#7f8c8d'), 0, false); } else { box(x, y + 1.3, z, 0.1, 1.8, 5, hex('#ffffff'), 0, false); box(x, y + 1.2, z, 0.25, 0.12, 5.3, hex('#7f8c8d'), 0, false); } }
    function furnish(type, x0, x1, z0, z1, y, facing) {   // facing: which wall the board is on ('N','S','E','W')
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, i, k;
      function at(fx, fz) { return [cx + fx, cz + fz]; }
      if (type === 'class' || type === 'ict' || type === 'lab') {
        var rows = Math.max(1, Math.floor((d - 4) / 2.6)), cols = Math.max(1, Math.floor((w - 3) / 2.4));
        for (i = 0; i < rows; i++) for (k = 0; k < cols; k++) {
          var px = x0 + 1.8 + k * (w - 3.6) / Math.max(1, cols - 1), pz = z0 + 2.6 + i * (d - 4.4) / Math.max(1, rows - 1);
          if (facing === 'N' && pz < z0 + 3.2) continue; if (facing === 'S' && pz > z1 - 3.2) continue;
          if (type === 'lab') { withMat(MT.concrete, function () { box(px, y, pz, 2, 0.95, 1, hex('#2d3436'), 0, true); }); box(px + 0.5, y + 0.95, pz, 0.4, 0.4, 0.1, hex('#b2bec3'), 0, false); }
          else { var dd = desk; dd(px, pz, type === 'ict'); }
        }
        if (facing === 'N') board(cx, y, z0 + 0.35, true); if (facing === 'S') board(cx, y, z1 - 0.35, true);
        if (facing === 'W') board(x0 + 0.35, y, cz, false); if (facing === 'E') board(x1 - 0.35, y, cz, false);
      } else if (type === 'music') {
        box(cx - w / 4, y, cz, 2.2, 1.2, 1.2, hex('#1e1e1e'), 0, true); box(cx - w / 4, y + 1.2, cz - 0.5, 2.2, 0.08, 0.3, hex('#ffffff'), 0, false);   // piano
        [[1, -1], [1.8, -1.6], [2.4, -0.6]].forEach(function (q) { cyl(cx + w / 5 + q[0], y, cz + q[1], 0.45, 0.7, hex('#c0392b'), 12, true); });   // drum kit
        for (i = 0; i < 4; i++) box(cx - w / 3 + i * 2.2, y, cz + d / 3, 1.6, 0.85, 0.5, dark, 0, true);   // keyboards
      } else if (type === 'art') {
        for (i = 0; i < 6; i++) { var ex = x0 + 2 + (i % 3) * (w - 4) / 2, ez = z0 + 3 + Math.floor(i / 3) * (d - 6); box(ex, y, ez, 0.12, 1.9, 0.12, wood, 0, true); box(ex, y + 1.1, ez + 0.08, 1.2, 0.9, 0.06, hex(['#ff6b81', '#feca57', '#48dbfb', '#1dd1a1', '#a29bfe', '#ff9f43'][i], 0.25), 0, false); }
        box(cx, y, cz, 3, 0.9, 1.6, wood, 0, true);
      } else if (type === 'library') {
        for (i = 0; i < 4; i++) { withMat(MT.wood, function () { box(x0 + 2 + i * (w - 4) / 3, y, z0 + 1, 2.4, 2.6, 0.7, wood, 0, true); }); for (k = 0; k < 3; k++) box(x0 + 2 + i * (w - 4) / 3, y + 0.5 + k * 0.8, z0 + 1.38, 2.2, 0.5, 0.05, hex(['#c0392b', '#2980b9', '#27ae60'][k], 0.1), 0, false); }
        box(cx, y, cz + 1, 2.4, 0.78, 1.2, wood, 0, true);
      } else if (type === 'workshop') {
        for (i = 0; i < 3; i++) for (k = 0; k < 2; k++) withMat(MT.metal, function () { box(x0 + 4 + i * (w - 8) / 2, y, z0 + 4 + k * (d - 8), 2.6, 1, 1.4, hex('#7f8c8d'), 0, true); });
        box(x1 - 3, y, z0 + 3, 2, 1.8, 1.6, hex('#feca57'), 0, true); box(x1 - 3, y + 1.2, z0 + 3.82, 1.2, 0.4, 0.04, hex('#ff3b3b', 1), 0, false);   // laser cutter
        box(x1 - 3, y, z1 - 3, 1.4, 1.6, 1.4, hex('#dfe6e9'), 0, true);   // 3D printer
      } else if (type === 'dining') {
        for (i = 0; i < 4; i++) for (k = 0; k < 3; k++) withMat(MT.wood, function () { box(x0 + 3 + i * (w - 6) / 3, y, z0 + 4 + k * (d - 8) / 2, 3.4, 0.78, 1.4, wood, 0, true); });
        box(cx, y, z0 + 1, w - 4, 1.1, 1, hex('#b2bec3'), 0, true);   // serving counter
      } else if (type === 'assembly') {
        box(cx, y, z0 + 2.5, w - 2, 1, 4, wood, 0, true); box(cx, y + 1, z0 + 0.5, w - 4, 3.5, 0.15, hex('#c0392b', 0.15), 0, false);   // stage and curtain
        for (i = 0; i < 5; i++) for (k = 0; k < 6; k++) box(x0 + 3 + k * (w - 6) / 5, y, z0 + 9 + i * 2.6, 1.8, 0.48, 0.6, hex('#2f3640'), 0, false);
      } else if (type === 'sports') {
        B.add(P.box(), M4.trs(cx, y + 0.07, cz, 0, w - 4, 0.02, d - 4), hex('#c8a26b'), MT.wood);
        [[0, -1], [0, 1]].forEach(function (q) { var hz = cz + q[1] * (d / 2 - 1.2); box(cx, y, hz, 0.25, 3.2, 0.25, dark, 0, false); box(cx, y + 3.2, hz - q[1] * 0.5, 1.6, 1, 0.08, hex('#ffffff'), 0, false); cyl(cx, y + 3, hz - q[1] * 1.1, 0.45, 0.05, hex('#ff6b35', 1), 12, false); });
        B.add(P.box(), M4.trs(cx, y + 0.09, cz, 0, w - 4.4, 0.02, 0.15), hex('#ffffff'), MT.paint);
      } else if (type === 'office') {
        desk(cx, cz, true); withMat(MT.wood, function () { box(x0 + 1, y, cz, 0.6, 2, 2, wood, 0, true); });
      } else if (type === 'foyer') {
        box(cx, y, cz - d / 4, 5, 1.1, 1.2, wood, 0, true); box(cx, y + 1.1, cz - d / 4, 5.2, 0.08, 1.4, hex('#ffffff'), 0, false);   // reception desk
        [[-w / 3, 1], [w / 3, 1]].forEach(function (q) { box(cx + q[0], y, cz + q[1], 2.6, 0.5, 1, hex('#5f27cd', 0.1), 0, true); });
      }
    }
    // a two-storey teaching block with a central corridor, rooms either side and stairs at one end.
    // spec: {x,z,w,d,col,roof,alongX,floors,doors, rooms: [[floor, side(-1|1), name, type, board]...]}
    function teachingBlock(o) {
      var FH = 5.4, H = o.floors * FH, x0 = o.x - o.w / 2, x1 = o.x + o.w / 2, z0 = o.z - o.d / 2, z1 = o.z + o.d / 2, cw = 4.4;
      shell(x0, x1, z0, z1, H, o.col, o.doors, o.mat);
      // long axis
      var L0 = o.alongX ? x0 : z0, L1 = o.alongX ? x1 : z1, C = o.alongX ? o.z : o.x, bay = o.floors > 1 ? 14 : 0;
      var rise = FH / 13;
      for (var f = 0; f < o.floors; f++) {
        var y = f * FH, hh = FH - 0.35;
        // corridor walls (with a door into each room), from the stair bay to the far end
        [-1, 1].forEach(function (side) {
          var list = o.rooms.filter(function (r) { return r[0] === f && r[1] === side; }), n = list.length; if (!n) return;
          var a0 = L0 + bay + WALL_T, seg = (L1 - WALL_T - a0) / n, gaps = [];
          list.forEach(function (r, i) {
            var m0 = a0 + i * seg, m1 = m0 + seg, mid = (m0 + m1) / 2; gaps.push([mid - 1.4, mid + 1.4]);
            var c0 = C + side * cw / 2, c1 = C + side * ((o.alongX ? o.d : o.w) / 2 - WALL_T / 2);
            if (i > 0) withMat(MT.plaster, function () { if (o.alongX) box(m0, y, (c0 + c1) / 2, WALL_T, hh, Math.abs(c1 - c0), wallIn, 0, true); else box((c0 + c1) / 2, y, m0, Math.abs(c1 - c0), hh, WALL_T, wallIn, 0, true); });
            var rx0 = o.alongX ? m0 : Math.min(c0, c1), rx1 = o.alongX ? m1 : Math.max(c0, c1), rz0 = o.alongX ? Math.min(c0, c1) : m0, rz1 = o.alongX ? Math.max(c0, c1) : m1;
            var facing = o.alongX ? (side < 0 ? 'N' : 'S') : (side < 0 ? 'W' : 'E');
            furnish(r[3], rx0 + 0.3, rx1 - 0.3, rz0 + 0.3, rz1 - 0.3, y, facing);
            var tx = (rx0 + rx1) / 2, tz = (rz0 + rz1) / 2;   // teacher stands at the front, by the board
            if (facing === 'N') tz = rz0 + 1.8; if (facing === 'S') tz = rz1 - 1.8; if (facing === 'W') tx = rx0 + 1.8; if (facing === 'E') tx = rx1 - 1.8;
            ROOMS[r[2]] = [tx, y, tz]; ROOMS[r[2] + '_door'] = o.alongX ? [mid, y, C + side * (cw / 2 - 1)] : [C + side * (cw / 2 - 1), y, mid];
          });
          withMat(MT.plaster, function () { wallRun(o.alongX ? (side < 0 ? 'N' : 'S') : (side < 0 ? 'W' : 'E'), a0 - WALL_T, L1, C + side * cw / 2, y, hh, wallIn, gaps, 0); });
        });
        B.add(P.box(), M4.trs(o.alongX ? (L0 + L1) / 2 : C, y + 0.07, o.alongX ? C : (L0 + L1) / 2, 0, o.alongX ? L1 - L0 - 1 : cw, 0.03, o.alongX ? cw : L1 - L0 - 1), corrFloor, MT.tile);
        ROOMS[o.name + '_corr' + f] = o.alongX ? [(L0 + L1) / 2, y, C] : [C, y, (L0 + L1) / 2];
        if (f < o.floors - 1) {
          var run = stairs(L0 + WALL_T + 0.3, C, 1, y, rise, 13, cw - 0.4, !o.alongX);
          var hole = o.alongX ? [L0 + WALL_T, L0 + WALL_T + run + 0.6, C - cw / 2, C + cw / 2] : [C - cw / 2, C + cw / 2, L0 + WALL_T, L0 + WALL_T + run + 0.6];
          slab(x0 + WALL_T / 2, x1 - WALL_T / 2, z0 + WALL_T / 2, z1 - WALL_T / 2, y + FH, [hole]);
        }
      }
      slab(x0 + WALL_T / 2, x1 - WALL_T / 2, z0 + WALL_T / 2, z1 - WALL_T / 2, H, []);
      if (o.hip) return hipRoof(o.x, H, o.z, o.w, o.d, o.roof || slate);
      return roof(o.x, H, o.z, o.w, o.d, o.alongX, o.roof || slate);
    }
    // a single big room (hall, studio, workshop...) — optionally split into two
    function openHall(o) {
      var x0 = o.x - o.w / 2, x1 = o.x + o.w / 2, z0 = o.z - o.d / 2, z1 = o.z + o.d / 2;
      shell(x0, x1, z0, z1, o.h, o.col, o.doors, o.mat);
      if (o.split) {   // a partition across the short side, with a doorway
        var mid = o.alongX ? o.x : o.z;
        withMat(MT.plaster, function () { if (o.alongX) wallRun('W', z0, z1, mid, 0, o.h - 0.4, wallIn, [[o.z - 1.5, o.z + 1.5]], 0); else wallRun('N', x0, x1, mid, 0, o.h - 0.4, wallIn, [[o.x - 1.5, o.x + 1.5]], 0); });
        var A = o.alongX ? [x0, mid, z0, z1] : [x0, x1, z0, mid], Bq = o.alongX ? [mid, x1, z0, z1] : [x0, x1, mid, z1];
        furnish(o.split[0][1], A[0] + 0.4, A[1] - 0.4, A[2] + 0.4, A[3] - 0.4, 0, 'N'); furnish(o.split[1][1], Bq[0] + 0.4, Bq[1] - 0.4, Bq[2] + 0.4, Bq[3] - 0.4, 0, 'N');
        ROOMS[o.split[0][0]] = [(A[0] + A[1]) / 2, 0, (A[2] + A[3]) / 2]; ROOMS[o.split[1][0]] = [(Bq[0] + Bq[1]) / 2, 0, (Bq[2] + Bq[3]) / 2];
      } else { furnish(o.type, x0 + 0.4, x1 - 0.4, z0 + 0.4, z1 - 0.4, 0, 'N'); ROOMS[o.name] = [o.x, 0, o.z + (o.spotOff || 0)]; }
      slab(x0 + WALL_T / 2, x1 - WALL_T / 2, z0 + WALL_T / 2, z1 - WALL_T / 2, o.h, []);
      if (o.hip) return hipRoof(o.x, o.h, o.z, o.w, o.d, o.roof || slate);
      if (o.pitched !== false) return roof(o.x, o.h, o.z, o.w, o.d, o.alongX, o.roof || slate);
      B.mat = MT.concrete; box(o.x, o.h, o.z, o.w + 0.6, 0.4, o.d + 0.6, o.roof || hex('#8a8f98'), 0, false); B.mat = 0; return o.h + 0.4;
    }
    // ======== ERGS new build, modelled from the Isherwood + Ellis floor plans (sheet "Level 00"/"Level 01") ========
    // Scale: 1 m on the plans = 1.6 units. North is -z. Origin is the forecourt in front of Portora House.
    var glass = hex('#9ec5ff', 0.35), glassDark = hex('#3d5a80', 0.5), metalRoof = hex('#5a6570'), trim = hex('#2d3436');
    var nL0 = self.lamps.length, nB0 = self.beacons.length;
    // build something in a local frame (centre cx,cz, rotated by ang) — used for the angled north wing and T&D
    function frame(cx, cz, ang, fn) {
      var F = M4.trs(cx, 0, cz, ang, 1, 1, 1), ca = Math.cos(ang), sa = Math.sin(ang), _add = B.add, _addCol = self.addCol, k0 = Object.keys(ROOMS), nl = self.lamps.length, nb = self.beacons.length;
      function tp(x, z) { return [cx + x * ca + z * sa, cz - x * sa + z * ca]; }
      B.add = function (p, m, c, mt) { return _add.call(B, p, M4.mul(F, m), c, mt); };
      self.addCol = function (x0, x1, z0, z1, top, bottom, tag) { var c = tp((x0 + x1) / 2, (z0 + z1) / 2); return self.addColRot(c[0], c[1], Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, ang, top, bottom, tag); };
      try { fn(); } finally { B.add = _add; self.addCol = _addCol; }
      Object.keys(ROOMS).forEach(function (k) { if (k0.indexOf(k) >= 0) return; var p = tp(ROOMS[k][0], ROOMS[k][2]); ROOMS[k] = [p[0], ROOMS[k][1], p[1]]; });
      for (var i = nl; i < self.lamps.length; i++) { var p = tp(self.lamps[i][0], self.lamps[i][1]); self.lamps[i][0] = p[0]; self.lamps[i][1] = p[1]; }
      for (var j = nb; j < self.beacons.length; j++) { var q = tp(self.beacons[j].x, self.beacons[j].z); self.beacons[j].x = q[0]; self.beacons[j].z = q[1]; }
      return tp;
    }
    function canopy(x, z, w, d, h) {
      B.mat = MT.metal; var nx = Math.max(2, Math.round(w / 6)), nz = Math.max(2, Math.round(d / 6));
      for (var i = 0; i < nx; i++) for (var k = 0; k < nz; k++) { if (i > 0 && i < nx - 1 && k > 0 && k < nz - 1) continue; cyl(x - w / 2 + 0.3 + i * (w - 0.6) / (nx - 1), 0, z - d / 2 + 0.3 + k * (d - 0.6) / (nz - 1), 0.12, h, hex('#7f8c8d'), 8, false); }
      box(x, h, z, w, 0.25, d, hex('#dfe6e9'), 0, false); B.mat = 0;
    }
    function clerestory(x, y, z, w, d) { [[0, -d / 2], [0, d / 2]].forEach(function (o) { box(x + o[0], y, z + o[1], w - 0.4, 2.2, 0.15, glassDark, 0, false); }); }

    // ---- Portora House (listed, 1778; wings by William Farrell, 1819) — modelled on photos and the architects' render:
    //      a 7-bay, 3-storey centre block with a hipped slate roof and a columned porch, lower 2-storey wings set back
    //      either side, and taller gabled end blocks that step forward. Painted render, white sash windows.
    noBands = true;
    var phWhite = hex('#f7f3ea'), trimW = hex('#fbf8f0'), plinth = hex('#bdb5a5');
    var phC = teachingBlock({ name: 'ph', x: 0, z: -19, w: 30, d: 23, floors: 3, alongX: true, col: cream, hip: true, doors: { S: [[0, 3.2]], N: [[-10, 3.6]], W: [[-19, 3]], E: [[-19, 3]] },
      rooms: [[0, -1, 'rm_reception', 'office'], [0, 1, 'rm_foyer', 'foyer'],
              [1, -1, 'rm_ph1', 'class'], [1, -1, 'rm_ph2', 'class'], [1, 1, 'rm_ph3', 'class'], [1, 1, 'rm_ph4', 'class'],
              [2, -1, 'rm_ph5', 'class'], [2, -1, 'rm_ph6', 'ict'], [2, 1, 'rm_ph7', 'class'], [2, 1, 'rm_staff', 'office']] });
    self.addCol(-15.5, 15.5, -31, -7, phC - 1.6, 16.2);
    [-1, 1].forEach(function (sd) {
      var wx = sd * 22, px = sd * 33.75;
      // Farrell's 1819 wings: two storeys, set back from the centre block
      openHall({ x: wx, z: -20.25, w: 14, d: 19.5, h: 10.8, col: cream, alongX: true, hip: true, doors: { W: [[-19, 3]], E: [[-19, 3]], N: [[wx, 3]] },
        split: sd < 0 ? [['rm_sixth', 'library'], ['rm_careers', 'class']] : [['rm_principal', 'office'], ['rm_ph8', 'ict']] });
      self.addCol(wx - 7.5, wx + 7.5, -30.5, -10, 12, 10.8);
      // end blocks: three storeys, gable to the front, stepping forward
      var pd = {}; pd[sd < 0 ? 'E' : 'W'] = [[-19, 3]]; if (sd < 0) pd.W = [[-25, 3]]; else pd.N = [[px, 3]];
      openHall({ name: sd < 0 ? 'rm_ph9' : 'rm_ph10', x: px, z: -18.5, w: 9.5, d: 27, h: 16.2, col: cream, alongX: false, type: sd < 0 ? 'class' : 'library', doors: pd, spotOff: 3 });
      self.addCol(px - 4.75, px + 4.75, -32, -5, 18.5, 16.2);
      // front windows
      sashFront(wx - 6, wx + 6, -10.5, 0, 1, 2, 3);
      sashFront(px - 3.6, px + 3.6, -5, 0, 1, 3, 2);
      sashFront(-30.5, -6, px + sd * 4.75, sd, 0, 3, 4);   // end elevations
      sashFront(wx - 6, wx + 6, -30, 0, -1, 2, 3);
      // eaves cornice and plinth on the wing and end block
      box(wx, 10.55, -10.35, 14.2, 0.35, 0.5, trimW, 0, false); box(px, 16.0, -4.85, 10, 0.35, 0.5, trimW, 0, false);
      box(wx, 0, -10.4, 14, 0.7, 0.3, plinth, 0, false); box(px, 0, -4.9, 9.5, 0.7, 0.3, plinth, 0, false);
      // chimney stacks
      box(px, 16.2, -28, 1.6, 5.2, 1.0, phWhite, 0, false); cyl(px - 0.35, 21.4, -28, 0.22, 0.7, hex('#b5651d'), 8, false); cyl(px + 0.35, 21.4, -28, 0.22, 0.7, hex('#b5651d'), 8, false);
    });
    // centre block: seven bays, three storeys; the porch takes the middle ground-floor bay
    sashFront(-14, 14, -7.5, 0, 1, 3, 7, function (f, b) { return f === 0 && b === 3; });
    sashFront(-14, 14, -30.5, 0, -1, 3, 7, function (f, b) { return f === 0 && (b === 1 || b === 2); });
    box(0, 16.0, -7.35, 30.4, 0.4, 0.55, trimW, 0, false); box(0, 16.0, -30.65, 30.4, 0.4, 0.55, trimW, 0, false);   // eaves cornice
    box(0, 5.3, -7.4, 30.2, 0.22, 0.3, trimW, 0, false);   // string course over the ground floor
    box(0, 0, -7.4, 30, 0.7, 0.3, plinth, 0, false);
    [-9, 9].forEach(function (cx) { box(cx, 16.2, -19, 1.8, 6.6, 1.1, phWhite, 0, false); for (var p = 0; p < 3; p++) cyl(cx - 0.55 + p * 0.55, 22.8, -19, 0.2, 0.7, hex('#b5651d'), 8, false); });
    // the porch: four Tuscan columns, plain entablature and a flat roof, up a flight of stone steps
    for (var st = 0; st < 3; st++) box(0, st * 0.17, -3.6 - st * 0.5 + 0.5, 11.5 - st * 0.6, 0.17, 4.6 - st * 1.0, hex('#d8d2c4'), 0, true);
    columns(-4.3, 4.3, -4.0, 3.9, 4); columns(-4.3, -4.3, -6.9, 3.9, 1); columns(4.3, 4.3, -6.9, 3.9, 1);
    box(0, 4.4, -5.6, 10.4, 0.9, 4.0, trimW, 0, false); box(0, 5.3, -5.6, 10.8, 0.25, 4.4, hex('#e8e2d4'), 0, false);
    box(0, 0.5, -7.42, 2.4, 3.2, 0.1, hex('#1f3a2e'), 0, false); box(0, 3.75, -7.42, 2.6, 0.7, 0.1, sashGlass, 0, false);   // panelled door with fanlight
    self.addCol(-5.4, 5.4, -7.6, -3.6, 5.6, 4.4);
    // retained front lawn and railings
    for (var rl = -1; rl <= 1; rl += 2) { B.add(P.box(), M4.trs(rl * 22, 0.06, -2, 0, 26, 0.08, 6), hex('#6fae55'), MT.grass); box(rl * 22, 0, 1.1, 26, 0.9, 0.08, hex('#2d3436'), 0, false); }
    noBands = false;
    self.beacons.push({ id: 'b0', name: 'Portora House chimneys', x: 9, y: 23.4, z: -19 });
    openHall({ name: 'rm_link', x: -10, z: -40.5, w: 22, d: 19, h: 5.4, col: render, alongX: true, type: 'office', doors: { N: [[-10, 4]], S: [[-10, 3.6]] }, pitched: false });   // rear link to the courtyard
    // ---- Steele Hall (listed stone hall): the drama studio ----
    var sh = openHall({ name: 'rm_drama', x: -74.8, z: -31.9, w: 26.5, d: 42, h: 9.6, col: stone, mat: MT.rock, alongX: false, type: 'assembly', doors: { E: [[-25, 3.6]], S: [[-74.8, 3.6]], N: [[-74.8, 3.6]] } });
    self.addCol(-88, -61.5, -53, -10.9, sh - 0.8, 9.6);
    box(-74.8, sh - 0.6, -31.9, 2, 2.6, 2, stone, 0, false); roof(-74.8, sh + 2, -31.9, 2.2, 2.2, true, slate, 0.6);
    withMat(MT.glass, function () { wallRun('N', -61.5, -38.5, -30, 0, 7, glass, [], 0); wallRun('S', -61.5, -38.5, -20, 0, 7, glass, [[-52, -48]], 0); }); slab(-61.5, -38.5, -30, -20, 7, []);   // glazed visitor entrance between Steele Hall and Portora House
    // ---- the main street: the north–south spine corridor ----
    openHall({ name: 'spine', x: -55.2, z: -113.8, w: 9.2, d: 126.4, h: 6, col: render, alongX: false, type: 'none', pitched: false,
      doors: { S: [[-55.2, 4]], N: [[-55.2, 4]], W: [[-160, 3], [-130, 3], [-108, 3], [-85, 3], [-60, 3]], E: [[-160, 3.6], [-120, 4], [-75, 3], [-58, 3]] } });
    // ---- sports hall (double height, glazed band), store, PE & fitness ----
    openHall({ name: 'rm_sports', x: -97, z: -159.8, w: 55.2, d: 32.8, h: 14.4, col: hex('#c9d1d6'), mat: MT.metal, alongX: true, type: 'sports', doors: { E: [[-160, 4]], S: [[-80, 3]], W: [[-160, 4]] }, pitched: false, roof: metalRoof });
    clerestory(-97, 10.5, -159.8, 55.2, 32.8);
    openHall({ name: 'rm_store', x: -64.6, z: -159.8, w: 9.6, d: 32.8, h: 6, col: render, alongX: false, type: 'office', doors: { E: [[-160, 3]], W: [[-160, 3]] }, pitched: false });
    teachingBlock({ name: 'pe', x: -88, z: -130.2, w: 56.4, d: 26.5, floors: 1, alongX: true, col: render, doors: { E: [[-130.2, 3]], W: [[-130.2, 3]] },
      rooms: [[0, -1, 'rm_fitness', 'sports'], [0, -1, 'rm_pe', 'office'], [0, 1, 'rm_change1', 'office'], [0, 1, 'rm_change2', 'office']] });
    // ---- performing arts (music & art), school meals and the multi-purpose (assembly) hall ----
    var pa = openHall({ x: -105.1, z: -93.4, w: 22.2, d: 47, h: 8, col: render, alongX: false, doors: { W: [[-80, 3], [-105, 3]], E: [[-75, 3]] }, split: [['rm_music', 'music'], ['rm_art', 'art']] });
    self.addCol(-116.2, -94, -116.9, -69.9, pa - 0.8, 8);
    for (var e = 0; e < 9; e++) box(-116.5, 2.6, -110 + e * 4, 0.15, 1 + Math.abs(Math.sin(e * 1.7)) * 3, 2, hex('#a29bfe', 1), 0, false);   // sound-wave fins
    openHall({ name: 'rm_dining', x: -76.9, z: -108.5, w: 34.2, d: 16.9, h: 6.4, col: render, alongX: true, type: 'dining', doors: { E: [[-108.5, 3]], W: [[-108.5, 3]] }, pitched: false });
    var mph = openHall({ name: 'rm_hall', x: -75.9, z: -85, w: 32.2, d: 30.1, h: 10.8, col: render, alongX: true, type: 'assembly', doors: { E: [[-85, 3]], S: [[-75.9, 4]], W: [[-85, 3]] } });
    self.addCol(-92, -59.8, -100, -69.9, mph - 0.8, 10.8);
    // ---- admin & reception rooms off the courtyard ----
    openHall({ name: 'rm_admin', x: -44.6, z: -71.1, w: 14.4, d: 41, h: 5.4, col: render, alongX: false, type: 'office', doors: { W: [[-60, 3]], E: [[-71, 3]], S: [[-44.6, 3]] }, pitched: false });
    // ---- east range: two floors of classrooms ----
    var ct = teachingBlock({ name: 'cb', x: 36.2, z: -107.8, w: 33.7, d: 114.4, floors: 2, alongX: false, col: render, doors: { W: [[-75, 3.6], [-100, 3], [-130, 3], [-150, 3]], E: [[-80, 3], [-130, 3]], S: [[36.2, 3.6]] },
      rooms: [[0, -1, 'rm_eng1', 'class'], [0, -1, 'rm_eng2', 'class'], [0, -1, 'rm_eng3', 'class'], [0, -1, 'rm_library', 'library'], [0, -1, 'rm_rel', 'class'],
              [0, 1, 'rm_mfl', 'class'], [0, 1, 'rm_hist', 'class'], [0, 1, 'rm_pol', 'class'], [0, 1, 'rm_med', 'office'], [0, 1, 'rm_office', 'office'],
              [1, -1, 'rm_geo1', 'class'], [1, -1, 'rm_geo2', 'ict'], [1, -1, 'rm_geo3', 'class'], [1, -1, 'rm_six2', 'library'], [1, -1, 'rm_hum', 'class'],
              [1, 1, 'rm_bus1', 'class'], [1, 1, 'rm_bus2', 'ict'], [1, 1, 'rm_lang2', 'class'], [1, 1, 'rm_learn', 'class'], [1, 1, 'rm_exam', 'class']] });
    self.addCol(19.3, 53, -165, -50.6, ct - 0.8, 10.8);
    self.beacons.push({ id: 'b4', name: 'Classroom range ridge', x: 36.2, y: ct + 0.4, z: -130 });
    // the rounded hub where the east range meets the north wing
    openHall({ name: 'rm_hub2', x: 43, z: -174, w: 13, d: 18, h: 10.8, col: render, alongX: false, type: 'foyer', doors: { S: [[43, 3]], N: [[43, 3]], W: [[-174, 3]], E: [[-174, 3]] }, pitched: false });
    // ---- north wing (STEAM / STEM), angled ~17° as on the plans: labs, ICT suites, maths ----
    var stTop = 0;
    frame(-2, -205, -0.305, function () {
      stTop = teachingBlock({ name: 'steam', x: 0, z: 0, w: 80, d: 25, floors: 2, alongX: true, col: render, doors: { S: [[-20, 3.6], [10, 4], [30, 3]], N: [[0, 3]], E: [[0, 3.6]], W: [[0, 3]] },
        rooms: [[0, -1, 'rm_ict1', 'ict'], [0, -1, 'rm_ict2', 'ict'], [0, -1, 'rm_server', 'office'], [0, -1, 'rm_comp', 'ict'],
                [0, 1, 'rm_phys1', 'lab'], [0, 1, 'rm_hub', 'foyer'], [0, 1, 'rm_phys2', 'lab'], [0, 1, 'rm_lab2', 'lab'],
                [1, -1, 'rm_maths1', 'class'], [1, -1, 'rm_maths2', 'class'], [1, -1, 'rm_maths3', 'class'], [1, -1, 'rm_dt', 'ict'],
                [1, 1, 'rm_maths4', 'class'], [1, 1, 'rm_study', 'library'], [1, 1, 'rm_maths5', 'class'], [1, 1, 'rm_stem', 'ict']] });
      self.addCol(-40, 40, -12.5, 12.5, stTop - 0.8, 10.8);
      for (var w = 0; w < 7; w++) box(-33 + w * 11, stTop - 1.6, 0, 3.4, 0.4, 3.4, hex('#9ec5ff', 0.6), 0, false);
      self.beacons.push({ id: 'b3', name: 'STEAM Block rooflights', x: 0, y: stTop + 0.4, z: 0 });
    });
    frame(-47, -186, -0.284, function () {   // the shorter science arm running up from the main street
      teachingBlock({ name: 'sci', x: 0, z: 0, w: 24, d: 30, floors: 1, alongX: false, col: render, doors: { S: [[0, 3.6]], N: [[0, 3]] },
        rooms: [[0, -1, 'rm_bio', 'lab'], [0, 1, 'rm_chem', 'lab']] });
    });
    // ---- Technology & Design (single storey workshop, saw-tooth roof), angled to follow the north wing ----
    frame(90, -168, -0.31, function () {
      openHall({ x: 0, z: 0, w: 70, d: 34, h: 7.4, col: hex('#9aa5ad'), mat: MT.metal, alongX: true, doors: { W: [[0, 3.6]], N: [[-10, 4]], S: [[20, 3.6]] }, split: [['rm_td', 'workshop'], ['rm_store2', 'office']], pitched: false, roof: metalRoof });
      for (var sw = 0; sw < 5; sw++) { var zz = -14 + sw * 7; roof(0, 7.8, zz, 70, 7, true, metalRoof, 0.6); box(0, 7.8, zz + 3.5, 69, 2, 0.15, glassDark, 0, false); }
      self.addCol(-35, 35, -17, 17, 10.4, 7.8);
      cyl(25, 10, -10, 0.9, 5, hex('#7f8c8d'), 12, false);
      self.beacons.push({ id: 'b2', name: 'Workshop extraction flue', x: 25, y: 15.4, z: -10 });
    });
    // ---- the courtyards: lower (north) with the curved ramp, upper (south) with seating terraces ----
    B.add(P.box(), M4.trs(-15.6, 0.04, -118, 0, 70, 0.06, 135), hex('#c7c1b2'), MT.paving);
    for (var s = 0; s < 5; s++) box(-15.6, 0, -126 + s * 1.3, 60, 0.32 * (5 - s), 1.3, hex('#cfc9bd'), 0, true);   // steps between the two courtyards
    for (var rp = 0; rp < 10; rp++) { var ra = rp / 9 * 1.4; box(8 + Math.cos(ra) * 14, 0, -150 + Math.sin(ra) * 14, 4, 0.16 * (rp + 1) * 0.5, 3, hex('#bdb6a6'), ra, true); }   // curved ramp
    canopy(-15, -60, 62, 4, 3.6);
    [[-35, -100], [-35, -75], [5, -100], [5, -72], [-15, -160], [-35, -150]].forEach(function (q) { B.add(P.cyl(20), M4.trs(q[0], 0.4, q[1], 0, 6, 0.8, 6), hex('#9e9789'), MT.concrete); tree(q[0], q[1], 1.1); });
    for (var bnc = 0; bnc < 4; bnc++) bench(-35 + bnc * 13, -88, 0);
    [-1, 1].forEach(function (sd) {
      box(sd * 3 - 15, 0, -105, 0.8, 6, 0.8, hex('#54a0ff', 0.6), 0, true);
      box(sd * 2.2 - 15, 0, -105, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false); box(sd * 2.2 - 15, 5.2, -105, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false); box(sd * 3.8 - 15, 2.6, -105, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false);
    });
    [5, 2, 7, 1, 8, 3, 6, 4].forEach(function (h, i) { box(-40 + i * 1.6, 0, -170, 1.2, h * 0.6, 1.2, hex('#54a0ff', 0.25)); });   // sorting pillars
    // ---- forecourt in front of Portora House ----
    B.add(P.box(), M4.trs(0, 0.04, 10, 0, 70, 0.06, 30), hex('#cbbfa4'), MT.paving);
    B.mat = MT.concrete; cyl(0, 0, 12, 4, 0.8, hex('#b2bec3')); B.mat = MT.water; cyl(0, 0.8, 12, 3.4, 0.05, hex('#74b9ff'), 24, false); B.mat = MT.concrete;
    cyl(0, 0.8, 12, 0.5, 2.2, hex('#dfe6e9'), 12, false); ball(0, 3.2, 12, 0.7, hex('#81ecec', 0.6)); B.mat = 0;
    B.mat = MT.metal; cyl(14, 0, 6, 0.12, 12, hex('#dfe6e9'), 8, true); B.mat = 0; box(15.3, 10, 6, 2.4, 1.5, 0.05, hex('#c0392b', 0.4), 0, false);
    box(-18, 0, 8, 3, 4, 1.2, hex('#a29bfe')); box(-18, 0.4, 8.62, 2.2, 3, 0.06, hex('#dfe9ff', 0.85), 0, false);
    box(22, 0, 9, 4, 1.1, 1.2, hex('#8d6e63'), 0, true); B.mat = MT.metal; cyl(22, 0, 9, 0.08, 3.4, hex('#dfe6e9'), 8, false); B.mat = 0; B.add(P.cone(10), M4.trs(22, 3.4, 9, 0, 4.4, 0.9, 4.4), hex('#c0392b'));   // tuck-shop stall and parasol
    box(7, 0, 20, 1.4, 2.2, 0.8, hex('#2d3436')); box(7, 1.2, 19.58, 1.1, 0.8, 0.05, hex('#39ff9e', 0.9), 0, false);
    box(-7, 0, 18, 4, 2.6, 0.3, hex('#8d6e63')); box(-7, 1.1, 18.17, 3.5, 1.3, 0.05, hex('#fdf6e3', 0.25), 0, false);
    for (var l = 0; l < 6; l++) lamp(-25 + l * 10, 24);
    bench(7, 14, 0); bench(-7, 14, 0);
    [-30, 30].forEach(function (tx) { tree(tx, 12, 1.1); tree(tx, 22, 0.9); });
    // ---- outdoor features used by the story ----
    box(105, 0, -212, 12, 1, 10, hex('#2d3436')); box(105, 1, -212, 7, 0.5, 6, hex('#b2bec3')); box(105, 1.5, -212, 3.5, 0.3, 3, hex('#feca57', 0.8), 0, false);   // giant CPU model (T&D yard)
    for (var n = 0; n < 6; n++) { var a = n / 6 * Math.PI * 2, nx = -95 + Math.sin(a) * 7, nz = -210 + Math.cos(a) * 7; box(nx, 0, nz, 0.8, 4.5, 0.8, hex('#2d3436')); ball(nx, 5, nz, 0.6, hex('#1dd1a1', 1)); B.add(P.box(), M4.trs(-95 + Math.sin(a) * 3.5, 3.6, -210 + Math.cos(a) * 3.5, a, 0.1, 0.1, 7), hex('#1dd1a1', 1)); }
    cyl(-95, 0, -210, 1.6, 2.4, hex('#636e72')); ball(-95, 3.2, -210, 1.1, hex('#55efc4', 1));   // network lab
    for (var rk = 0; rk < 4; rk++) { box(-118, 0, -205 + rk * 3, 2.4, 3.6, 2, hex('#2d3436')); box(-116.75, 1.2, -205 + rk * 3, 0.05, 1.6, 1.4, hex(rk % 2 ? '#1dd1a1' : '#54a0ff', 1), 0, false); }   // outdoor server racks
    ball(-75, 3.2, -222, 2, hex('#ffffff', 0.4), 1.3); ball(-72, 3.6, -221, 2.4, hex('#ffffff', 0.4), 1.5);   // cloud lab
    box(60, 0, -150, 1.2, 8, 1.2, hex('#ff793f')); box(68, 0, -150, 1.2, 8, 1.2, hex('#ff793f')); box(64, 8, -150, 9.2, 1.2, 1.2, hex('#ff793f', 0.6), 0, false);
    self.anim.push({ kind: 'firewall', x: 64, y: 0, z: -150 });
    [[56, -70], [56, -140], [-58, -45]].forEach(function (q) { B.mat = MT.metal; cyl(q[0], 0, q[1], 0.12, 4.5, hex('#2d3436'), 8, true); B.mat = 0; box(q[0], 4.5, q[1], 0.5, 0.4, 0.9, hex('#dfe6e9'), 0.5, false); ball(q[0] + 0.2, 4.7, q[1] - 0.45, 0.1, hex('#ff3b3b', 1)); });
    cyl(-78, 0, -61, 1.2, 1.6, hex('#b2bec3')); cyl(-78, 1.6, -61, 0.15, 3.4, hex('#feca57', 0.4), 8, false); box(-78, 5, -61, 3.4, 0.18, 0.18, hex('#feca57', 0.4), 0, false);   // scales of justice
    ['#0984e3', '#00b894', '#fdcb6e', '#6d4c41'].forEach(function (cc, i) { box(-123 + i * 2.2, 0, -110, 1.6, 1.8, 1.6, hex(cc)); });   // bins by the kitchen
    self.beacons.push({ id: 'b1', name: 'Steele Hall ridge', x: -74.8, y: sh + 2.4, z: -31.9 });
    [[-130, -130], [-130, -90], [70, -60], [70, -120], [-95, -230], [100, -230], [-30, -40], [30, -40]].forEach(function (q) { lamp(q[0], q[1]); });
    var SP = {
      spawn: [0, 0, 28], wardrobe: [-18, 0, 9.6], shop: [22, 0, 11.8], board: [-7, 0, 19.4], academy: [0, 0, -3], yt1: [-12, 0, 6], steele: [-74.8, 0, -8],
      studio: [-125, 0, -98], gallery: [-125, 0, -85], lighthouse: [-124, 0, -72], warehouse: [-132, 0, -105], dockmaster: [-125, 0, -92],
      cpu: [105, 0, -222], vault: [118, 0, -205], foreman: [96, 0, -205], robot: [92, 0, -214], softshop: [114, 0, -216],
      hub: [-95, 0, -198], servers: [-112, 0, -200], cloud: [-72, 0, -214], router: [-86, 0, -220], protocol: [-104, 0, -222], yt3: [-80, 0, -228],
      post: [62, 0, -60], bank: [62, 0, -80], clinic: [62, 0, -100], firewall: [64, 0, -146], agent: [66, 0, -70], cipherwall: [66, 0, -112],
      court: [0, 0, 0], judge: [0, 0, 0], bandit: [0, 0, 0], recycle: [-120, 0, -114], archive: [-82, 0, -64], office: [-70, 0, -60], pete: [-90, 0, -60], sports: [-130, 0, -150],
      library: [-30, 0, -96], lab: [0, 0, -96], coach: [-15, 0, -84], sortyard: [-34, 0, -166], testlab: [5, 0, -140], yt2: [-5, 0, -76]
    };
    Object.keys(ROOMS).forEach(function (k) { SP[k] = ROOMS[k]; });
    SP.court = ROOMS.rm_hall; SP.judge = ROOMS.rm_hall; SP.bandit = [ROOMS.rm_hall[0] + 4, 0, ROOMS.rm_hall[2] + 2];
    Object.keys(SP).forEach(function (k) { self.spots[k] = SP[k]; });
    self.complex = [-130, 128, -232, 6];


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
    pitch(172, -150, 50, 32, hex('#2e8b57'), hex('#ffffff', 0.4));   // hockey astroturf, between the school and the lough (site plan)
    for (var hf = 0; hf < 4; hf++) { var hfz = [-166, -134][hf % 2]; B.mat = MT.metal; box(147 + (hf >> 1) * 50, 0, hfz, 0.15, 7, 0.15, hex('#7f8c8d'), 0, false); B.mat = 0; }
    [-1, 1].forEach(function (e) { box(172 + e * 24.5, 0, -150, 0.6, 2.1, 3.7, hex('#2d3436', 0.1), 0, false); });   // hockey goals
    for (var tc = 0; tc < 3; tc++) { pitch(140, -125 + tc * 15, 22, 12, hex('#3867b5'), hex('#ffffff', 0.4)); box(140, 0, -125 + tc * 15, 0.08, 1, 11, hex('#dfe6e9'), 0, false); }   // tennis / MUGA courts
    // Eisenhower Playing Fields, west of Castle Lane: 1st XV, Rugby 2 and Rugby 3 (north to south), with the cricket square between 2 and 3
    [[-272, -165, '1st XV'], [-272, -112, 'Rugby 2'], [-272, -45, 'Rugby 3']].forEach(function (q) {
      pitch(q[0], q[1], 30, 46, hex('#5fa04a'), hex('#ffffff', 0.5));
      [-1, 1].forEach(function (e) { B.mat = MT.paint; box(q[0] - 2.8, 0, q[1] + e * 23, 0.25, 8, 0.25, hex('#ffffff'), 0, false); box(q[0] + 2.8, 0, q[1] + e * 23, 0.25, 8, 0.25, hex('#ffffff'), 0, false); box(q[0], 2.8, q[1] + e * 23, 5.6, 0.2, 0.2, hex('#ffffff'), 0, false); B.mat = 0; });
    });
    B.add(P.torus(48, 0.03), M4.trs(-272, 0.1, -80, 0, 52, 2, 52), hex('#ffffff', 0.3)); B.add(P.box(), M4.trs(-272, 0.08, -80, 0, 3, 0.03, 20), hex('#c8c08a'), MT.sand);   // cricket boundary and square
    box(-251, 0, -24, 8, 3.2, 5, hex('#d35400'), 0, true); roof(-251, 3.2, -24, 8, 5, true, slate, 0.4);   // the small pavilion by Rugby 3 (orange on the plan)
    for (var fp = -190; fp < 22; fp += 3.2) { var lp = laneX(fp); if (Math.abs(fp + 20) < 5) continue; B.mat = MT.wood; box(lp - 4, 0, fp, 0.18, 1.2, 0.18, hex('#7a5a3a'), 0, false); box(lp - 4, 0.95, fp + 1.6, 0.08, 0.12, 3.2, hex('#8d6e63'), 0, false); box(lp - 4, 0.5, fp + 1.6, 0.08, 0.12, 3.2, hex('#8d6e63'), 0, false); B.mat = 0; }   // post-and-rail fence along Castle Lane
    function laneX(z) { for (var i = 0; i < LANE.length - 1; i++) { var a = LANE[i], b = LANE[i + 1]; if ((z - a[1]) * (z - b[1]) <= 0) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); } return LANE[LANE.length - 1][0]; }
    self.spots.pitches = [-252, 0, -112];
    // pupil drop-off (A on the site plan): a bus loop at the top of the switchback drive
    B.add(P.cyl(40, 1, 1, false), M4.trs(-160, 0.04, -66, 0, 26, 0.05, 26), road, MT.asphalt); B.add(P.cyl(30), M4.trs(-160, 0.06, -66, 0, 14, 0.12, 14), hex('#6fae55'), MT.grass);
    canopy(-141, -72, 7, 26, 4.2);
    // staff car park
    B.add(P.box(), M4.trs(76, 0.04, 14, 0, 30, 0.05, 22), road, MT.asphalt);
    for (var cp = 0; cp < 9; cp++) [7, 21].forEach(function (rz) { B.add(P.box(), M4.trs(63 + cp * 3.2, 0.08, rz, 0, 0.15, 0.02, 5), hex('#f5f6fa'), MT.paint); });
    // Royal memorial gate and the drive up from Lough Shore Road
    (function () {
      var gx = 140, gz = 200, a = Math.atan2(-gx, -gz + 20), L = Math.hypot(gx, gz - 20) - 30;
      var dcx = gx / 2 + 6, dcz = (gz + 20) / 2 + 8; ribbon(dcx - Math.sin(a) * L / 2, dcz - Math.cos(a) * L / 2, dcx + Math.sin(a) * L / 2, dcz + Math.cos(a) * L / 2, 6, road, MT.asphalt);
      [-1, 1].forEach(function (e) { var px = gx + Math.cos(a) * e * 4.5, pz = gz - Math.sin(a) * e * 4.5; B.mat = MT.rock; box(px, 0, pz, 1.6, 6, 1.6, stone, a, true); B.mat = 0; ball(px, 6.6, pz, 0.6, stone); });
      box(gx, 6, gz, 8, 0.6, 0.6, stone, a, false);
      self.spots.gate = [gx - 6, 0, gz - 8];
    })();

    var GROUNDS = [[-132, 130, -234, 8], [-290, -254, -190, -20], [-176, -144, -82, -50], [129, 151, -131, -89], [147, 197, -166, -134], [-256, -246, -28, -20], [61, 91, 3, 25], [18, 50, 96, 124]];
    function onGrounds(x, z, m) {
      m = m || 0; for (var i = 0; i < GROUNDS.length; i++) { var g = GROUNDS[i]; if (x > g[0] - m && x < g[1] + m && z > g[2] - m && z < g[3] + m) return true; }
      var L = Math.hypot(140, 200), t = (x * 140 + z * 200) / (L * L); if (t > 0.15 && t < 1 && Math.hypot(x - 140 * t, z - 200 * t) < 6 + m) return true;   // the drive
      return false;
    }
    self.onGrounds = onGrounds;
    function nearRoad(x, z, m) { return [ROAD, LANE, PDRIVE].some(function (pts) { for (var i = 0; i < pts.length - 1; i++) { var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < m) return true; } return false; }); }
    self.nearRoad = nearRoad;
    // ---- Portora Boat House (Enniskillen Royal Boat Club) on the lough shore, north-east of the school ----
    (function () {
      var bx = BOAT[0], bz = BOAT[1], ang = Math.PI / 4; anchor = WATER_Y + 0.9;
      var tp = frame(bx, bz, ang, function () {
        openHall({ name: 'rm_boathouse', x: 0, z: 0, w: 14, d: 24, h: 7, col: hex('#cdbfa6'), mat: MT.rock, alongX: false, type: 'none', doors: { E: [[-5, 6], [5, 6]], W: [[0, 3]] } });
        for (var r = 0; r < 3; r++) [-1, 1].forEach(function (sd) { B.mat = MT.metal; box(-5.5, 1 + r * 1.7, sd * 5, 1, 0.12, 0.12, hex('#7f8c8d'), 0, false); B.mat = 0; B.add(P.box(), M4.trs(-5, 1.3 + r * 1.7, sd * 5, 0, 0.55, 0.35, 11), hex(['#ffffff', '#feca57', '#2d3436'][r]), MT.paint); });   // racked rowing shells
        B.add(P.box(), M4.trs(14, -0.25, 0, 0, 14, 0.4, 9), hex('#9e9789'), MT.concrete);   // slipway
        B.add(P.box(), M4.trs(26, 0.25, -2, 0, 18, 0.3, 3.4), hex('#a0522d'), MT.wood); self.addCol(17, 35, -3.7, -0.3, 0.4, -1);   // pontoon
        for (var pp = 0; pp < 4; pp++) [-3.7, -0.3].forEach(function (pz) { B.mat = MT.wood; box(18 + pp * 5.5, -1.5, pz, 0.3, 2.2, 0.3, hex('#5d4037'), 0, false); B.mat = 0; });
        [[27, 3.5], [30, 7]].forEach(function (q) { B.add(P.box(), M4.trs(q[0], 0.15, q[1], 0, 16, 0.4, 0.6), hex('#ffffff'), MT.paint); for (var o = 0; o < 4; o++) [-1, 1].forEach(function (sd) { B.add(P.box(), M4.trs(q[0] - 6 + o * 4, 0.3, q[1] + sd * 1.6, 0.25 * sd, 0.08, 0.06, 3), hex('#2d3436')); }); });   // an eight and a four out on the water
        box(-4, 7, 0, 1, 0.5, 6, hex('#2d3436'), 0, false);
      });
      anchor = null; var sp = tp(0, 0); self.spots.boathouse = [sp[0], 0, sp[1]];
    })();
    // ---- woodland on the slopes down to Lough Erne, around the castle, and lining Castle Lane and Lough Shore Road ----
    var BOATP = self.spots.boathouse;
    function nearShore(x, z, r) { for (var a = 0; a < 8; a++) if (inLough(x + Math.cos(a * 0.785) * r, z + Math.sin(a * 0.785) * r)) return true; return false; }
    function woodOK(x, z) {
      if (inLough(x, z) || outOfBounds(x, z) || nearShore(x, z, 5) || onGrounds(x, z, 5) || nearRoad(x, z, 6)) return false;
      if (Math.hypot(x - BOATP[0], z - BOATP[2]) < 26 || Math.hypot(x - TOWER.x, z - TOWER.z) < 16) return false;
      var cx = self.complex; return !(x > cx[0] - 8 && x < cx[1] + 8 && z > cx[2] - 8 && z < cx[3] + 8);
    }
    for (var wd = 0, nWood = 0; wd < 9000 && nWood < 520; wd++) {
      var wx = -330 + rand() * 660, wz = -330 + rand() * 560;
      var band = nearShore(wx, wz, 30) || (nearShore(wx, wz, 60) && rand() < 0.45) || (wz > 60 && rand() < 0.12);   // thick by the water, thinning uphill
      if (!band || !woodOK(wx, wz)) continue; nWood++;
      if (rand() < 0.85) tree(wx, wz, 0.9 + rand() * 0.8); else bush(wx, wz, 1 + rand() * 0.5);
    }
    for (var lt = -180; lt < 20; lt += 8) { var lx = laneX(lt) + 9; if (woodOK(lx, lt)) tree(lx, lt, 1 + rand() * 0.5); }   // trees between Castle Lane and the school
    for (var ri = 0; ri < ROAD.length - 1; ri++) { var r0 = ROAD[ri], r1 = ROAD[ri + 1], rdx = r1[0] - r0[0], rdz = r1[1] - r0[1], RL = Math.hypot(rdx, rdz);
      for (var rt = 6; rt < RL; rt += 11) { var qx = r0[0] + rdx * rt / RL + rdz / RL * 11, qz = r0[1] + rdz * rt / RL - rdx / RL * 11; if (woodOK(qx, qz)) tree(qx, qz, 1 + rand() * 0.5); } }   // the school side of Lough Shore Road
    // ---- countryside: trees, rocks, rooftop parkour ----
    for (var tr = 0; tr < 260; tr++) {
      var ang = rand() * Math.PI * 2, rad = 30 + rand() * (ISLAND_R - 34), tx = Math.sin(ang) * rad, tz = Math.cos(ang) * rad;
      if (self.districtAt(tx, tz) || UV(tx, tz)[0] > shoreU(UV(tx, tz)[1]) - 5 || nearRoad(tx, tz, 7) || onGrounds(tx, tz, 3)) continue;
      var onRoad = DISTRICTS.some(function (d) { if (d.id === 'plaza') return false; var L = Math.hypot(d.x, d.z), ux = d.x / L, uz = d.z / L, proj = tx * ux + tz * uz; if (proj < 0 || proj > L) return false; return Math.abs(-tx * uz + tz * ux) < 5; });
      if (onRoad) continue;
      if (rand() < 0.8) tree(tx, tz, 0.8 + rand() * 0.6); else if (rand() < 0.5) { B.mat = MT.rock; box(tx, -0.3, tz, 1.5 + rand() * 2, 1.1 + rand(), 1.5 + rand() * 2, hex('#8d8f8a'), rand() * 3, true); B.mat = 0; } else bush(tx, tz, 1 + rand() * 0.6);
    }
    for (var fl = 0; fl < 140; fl++) {
      var fa = rand() * Math.PI * 2, fr = 30 + rand() * (ISLAND_R - 36), fx = Math.sin(fa) * fr, fz = Math.cos(fa) * fr;
      if (self.districtAt(fx, fz) || inLough(fx, fz) || nearRoad(fx, fz, 6) || onGrounds(fx, fz, 2)) continue;
      flowers(fx, fz);
    }
    // ---- open countryside between the districts ----
    function clearOf(x, z, m) {   // not on a road, the ring road, a district or the beach
      var r = Math.hypot(x, z); if (r < 34 || outOfBounds(x, z) || UV(x, z)[0] > shoreU(UV(x, z)[1]) - 6 - m || nearRoad(x, z, 8 + m) || onGrounds(x, z, 3 + m)) return false;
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
    [].forEach(function (p) {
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
      var q = remap(p[0], p[2]), x = q[0], z = q[1], best = liftAt(x, z), y = p[1] + best;
      self.colliders.forEach(function (c) { if (x > c.x0 - 0.3 && x < c.x1 + 0.3 && z > c.z0 - 0.3 && z < c.z1 + 0.3 && c.top <= y + 0.6 && c.top > best) best = c.top; });
      for (var k = 0; k < 4; k++) self.colliders.forEach(function (c) { if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && best + 1 > c.bottom && best < c.top) best = c.top; });
      self.packets.push({ id: 'p' + i, x: x, y: best + 1.1, z: z });
    });

    this.buildCourses(B, rand);
    // lift everything that was placed at ground level onto the hillside
    self.gems.forEach(function (g) { g.y += liftAt(g.x, g.z); });
    self.cores.forEach(function (c) { c.y += liftAt(c.x, c.z); });
    self.movers.forEach(function (m) { var l = liftAt(m.bx, m.bz); m.by += l; m.y += l; });
    (self.pads || []).forEach(function (p) { if (p.y < 0.5) p.y += liftAt(p.x, p.z); });
    var seenSpot = new Set(); Object.keys(self.spots).forEach(function (k) { var sp = self.spots[k]; if (!sp || seenSpot.has(sp)) return; seenSpot.add(sp); if (sp[1] < 0.5) sp[1] += liftAt(sp[0], sp[2]); });
    var solidAt = function (x, z, m) { return self.near(x, z).some(function (c) { return c.bottom < 1.2 && c.top > 0.3 && x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m; }) || (self.complex && x > self.complex[0] && x < self.complex[1] && z > self.complex[2] && z < self.complex[3] && !(x > -39 && x < 42 && z > -161 && z < -63)); };
    self.crates.forEach(function (c) { c.y = liftAt(c.x, c.z); if (!solidAt(c.x, c.z, 1.2) && !inLough(c.x, c.z)) return; for (var k = 1; k < 60; k++) { var a = k * 2.4, r = 3 + k * 1.5, nx = c.x + Math.sin(a) * r, nz = c.z + Math.cos(a) * r; if (!solidAt(nx, nz, 1.2) && !inLough(nx, nz)) { c.x = nx; c.z = nz; return; } } });
    this.mesh = R.upload(B);
    this.tris = B.count / 3;
    this.buildGrass(R, rand);
  };

  // ---- Spyro/Mario-style platform courses: sky islands, moving and crumbling platforms, gems, crates, Data Cores ----
  World.prototype.buildCourses = function (B, rand) {
    var self = this, MT = BC.MAT, gid = 0;
    // course platforms are building-site scaffolding from the new build: a boarded deck on steel tubes down to the ground
    var tube = hex('#9aa3a8'), board = hex('#b88a55'), toe = hex('#f6c90e'), netCol = hex('#3a8f5c', 0.55);
    function island(x, y, z, r) {
      var h = r * 1.5, ry = Math.round(rand() * 3) * Math.PI / 2;
      B.add(P.box(), M4.trs(x, y - 0.3, z, ry, h * 2, 0.3, h * 2), board, MT.wood);   // scaffold boards
      for (var b = -2; b <= 2; b++) B.add(P.box(), M4.trs(x + (ry ? b * h * 0.4 : 0), y - 0.02, z + (ry ? 0 : b * h * 0.4), ry, ry ? 0.05 : h * 2, 0.03, ry ? h * 2 : 0.05), hex('#8d6a42'), MT.wood);   // board joints
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c, k) {
        var px = x + c[0] * (h - 0.15), pz = z + c[1] * (h - 0.15);
        if (y > 0.6) B.add(P.cyl(8), M4.trs(px, 0, pz, 0, 0.16, y - 0.3, 0.16), tube, MT.metal);   // standards to the ground
        B.add(P.box(), M4.trs(px, 0.02, pz, 0, 0.5, 0.06, 0.5), hex('#6b6f72'), MT.metal);   // base plate
        var n = [[-1, -1], [1, -1], [1, 1], [-1, 1]][(k + 1) % 4], qx = x + n[0] * (h - 0.15), qz = z + n[1] * (h - 0.15);
        for (var ly = 3.2; ly < y - 0.6; ly += 3.2) B.add(P.box(), M4.trs((px + qx) / 2, ly, (pz + qz) / 2, 0, Math.abs(qx - px) + 0.16, 0.1, Math.abs(qz - pz) + 0.16), tube, MT.metal);   // ledgers
      });
      if (y > 1.5) { B.add(P.box(), M4.trs(x, y, z - h + 0.05, 0, h * 2, 0.25, 0.06), toe, MT.paint); B.add(P.box(), M4.trs(x, y, z + h - 0.05, 0, h * 2, 0.25, 0.06), toe, MT.paint); }   // yellow toe boards
      if (r > 3) { B.add(P.box(), M4.trs(x - h + 0.1, y, z, 0, 0.08, 1.1, h * 2), netCol, MT.paint); B.add(P.box(), M4.trs(x + h - 0.1, y, z, 0, 0.08, 1.1, h * 2), netCol, MT.paint); }   // debris netting on the top lift
      var c = h - 0.1; self.addCol(x - c, x + c, z - c, z + c, y, y - 0.45, 'island');
    }
    function gem(x, y, z, col) { self.gems.push({ id: 'g' + (gid++), x: x, y: y, z: z, col: col }); }
    function course(name, start, end, n, colHex, opts) {
      opts = opts || {}; if (!opts.abs) { start = remap3(start); end = remap3(end); if (opts.from) opts.from = remap3(opts.from); }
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
    spiralCourse('plaza', -58, 30, 13, -0.9, 2.7, 1.3, 22, 12, '#39ff9e', 'Portora Lawn Scaffold');
    course('docks', [-70, 1.3, 40], [-120, 15, 66], 10, '#ff9f43', { title: 'Bell Tower Scaffold', abs: true });
    course('works', [112, 1.3, -186], [150, 19, -218], 10, '#feca57', { title: 'Workshop Skyway', abs: true });
    course('port', [-60, 1.3, -250], [20, 20, -262], 10, '#1dd1a1', { title: 'Lough Shore Scaffold', abs: true });
    course('cyber', [125, 1.3, -10], [172, 26, -44], 11, '#ff4dd2', { title: 'Tennis Court Heights', abs: true });
    course('justice', [-110, 1.3, 40], [-150, 18, 12], 10, '#c8a2ff', { title: 'West Lawn Scaffold', abs: true });
    course('campus', [20, 1.3, 108], [-26, 20, 112], 10, '#54a0ff', { title: 'Campus Scaffold' });
    course('wilds', [-34, 1.3, 26], [-44, 24, 48], 9, '#48dbfb', { title: 'Skyfields Scaffold', wiggle: 4 });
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
      if (r > BC.ISLAND_R - 4 || UV(x, z)[0] > shoreU(UV(x, z)[1]) - 3 || (self.nearRoad && self.nearRoad(x, z, 5))) return true;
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
      G.add(tuft, M4.trs(x, hAt(x, z), z, rand() * 6.3, s, s * (0.8 + rand() * 0.5), s), [0.36 * shade, 0.62 * shade, 0.27 * shade, 0], 17);
      placed++;
    }
    this.grassMesh = R.upload(G);
    this.grassTris = G.count / 3;
  };

  // ---- physics query used by the player ----
  World.prototype.collide = function (o, r, h) {   // o: {x,y,z,vy, onGround}
    o.onGround = false;
    var floor = -50, d = Math.hypot(o.x, o.z), dt = Math.hypot(o.x - TOWER.x, o.z - TOWER.z);
    var onIsland = !inLough(o.x, o.z) && !outOfBounds(o.x, o.z), onTowerIsland = dt < 25, onBridge = false;
    if (outOfBounds(o.x, o.z)) { o.x = Math.max(-399, Math.min(399, o.x)); o.z = Math.max(-399, Math.min(399, o.z)); }
    if (onIsland || onTowerIsland) floor = hAt(o.x, o.z);
    if (onBridge) floor = Math.max(floor, 0.2);
    var cs = this.near(o.x, o.z);
    for (var pass = 0; pass < 2; pass++) for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (o.x + r <= c.x0 || o.x - r >= c.x1 || o.z + r <= c.z0 || o.z - r >= c.z1) continue;
      if (c.rot) {
        var rdx = o.x - c.cx, rdz = o.z - c.cz, lx = rdx * c.ca - rdz * c.sa, lz = rdx * c.sa + rdz * c.ca;
        if (Math.abs(lx) >= c.hw + r || Math.abs(lz) >= c.hd + r) continue;
        if (o.y >= c.top - 0.45) { if (c.top > floor) floor = c.top; continue; }
        if (o.y + h <= c.bottom) { if (o.vy > 0 && o.y + h + o.vy * 0.02 > c.bottom) { o.vy = 0; } continue; }
        var q1 = c.hw + r - lx, q0 = lx + c.hw + r, w1 = c.hd + r - lz, w0 = lz + c.hd + r, mq = Math.min(q1, q0, w1, w0);
        if (mq === q1) lx += q1; else if (mq === q0) lx -= q0; else if (mq === w1) lz += w1; else lz -= w0;
        o.x = c.cx + lx * c.ca + lz * c.sa; o.z = c.cz - lx * c.sa + lz * c.ca;
        continue;
      }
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

  World.prototype.remap = remap; World.prototype.remap3 = remap3; World.prototype.inLough = inLough; World.prototype.groundAt = groundAt; World.prototype.hAt = hAt; BC.WATER_Y = WATER_Y; BC.groundAt = groundAt; BC.ROAD = ROAD; BC.LANE = LANE; BC.shoreU = shoreU; BC.UV = UV;
  BC.World = World; BC.DISTRICTS = DISTRICTS; BC.ISLAND_R = ISLAND_R; BC.RING = RING; BC.TOWER = TOWER; BC.SPREAD = SPREAD;
})();
