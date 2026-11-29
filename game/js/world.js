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
  var SPREAD = 1.75, ISLAND_R = 680, RING = 99999, KS = 1;
  // ---- the real surroundings, traced from Google Maps satellite imagery (game/js/site.js, made by tools/sat_build.py) ----
  // The floor plans' "up" (-z) is true bearing 310 deg, so the River Erne runs down the east side, Castle Lane and the
  // Eisenhower Playing Fields lie to the north (up to Portora Castle and the lock), and Portora Gates are on Lough Shore Road to the south.
  var SITE = BC.SITE, WG = (function () { var b = atob(SITE.water), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; })();
  function waterDist(x, z) {   // + metres-ish (units) to the nearest water, - inside the water
    var fx = (x + SITE.ext) / SITE.cell - 0.5, fz = (z + SITE.ext) / SITE.cell - 0.5, i = Math.floor(fx), j = Math.floor(fz), n = SITE.n;
    if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return 200;
    var tx = fx - i, tz = fz - j, v = function (a, b) { return (WG[b * n + a] - 128) * 2; };
    return (v(i, j) * (1 - tx) + v(i + 1, j) * tx) * (1 - tz) + (v(i, j + 1) * (1 - tx) + v(i + 1, j + 1) * tx) * tz;
  }
  function UV(x, z) { return [(x - z) * 0.7071, (x + z) * 0.7071]; }
  function shoreU(v) { return 1e9; }   // (legacy) the water is now the satellite map: use waterDist / inLough
  function inLough(x, z) { return waterDist(x, z) < 0; }
  function outOfBounds(x, z) { return Math.abs(x) > 700 || Math.abs(z) > 700; }
  // ---- Portora Hill (heights from Google Earth: school ~71 m, west lawn ~58 m, playing fields ~53 m, river ~45 m) ----
  var FH_PLAN = 5.4, F = SITE.feat, TOWER_XZ = F.castle, WATER_Y = -14, PLAT = [-184, 140, -242, 36], TERR = [];   // TERR: flat pads [cx,cz,hw,hd,ang,height]
  function sm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function rectOut(x, z, r) { var dx = Math.max(r[0] - x, 0, x - r[1]), dz = Math.max(r[2] - z, 0, z - r[3]); return Math.hypot(dx, dz); }
  function orOut(x, z, t) { var dx = x - t[0], dz = z - t[1], c = Math.cos(t[4]), s = Math.sin(t[4]), u = Math.abs(dx * c - dz * s) - t[2], v = Math.abs(dx * s + dz * c) - t[3]; return Math.hypot(Math.max(u, 0), Math.max(v, 0)); }
  function hAt(x, z) {
    var dw = waterDist(x, z);
    if (dw <= 0) return WATER_Y - 3 + Math.max(-4, dw * 0.15);   // river bed
    var d = rectOut(x, z, PLAT), h = -11 * sm(d / 95) + (Math.sin(x * 0.031) * Math.sin(z * 0.027) * 1.6 + Math.sin(x * 0.011 + z * 0.017) * 2) * sm(d / 50);
    h = Math.max(h, WATER_Y + 2.5);
    for (var i = 0; i < TERR.length; i++) { var t = TERR[i], w = 1 - sm(orOut(x, z, t) / 14); if (w > 0) h += (t[5] - h) * w; }
    var bank = 1 - (1 - sm(dw / 34)) * sm(d / 12); return WATER_Y + 0.7 + (h - WATER_Y - 0.7) * bank;   // wooded banks run down to the river
  }
  function groundAt(x, z) { return inLough(x, z) ? WATER_Y : hAt(x, z); }
  var ROAD = SITE.a46, LANE = SITE.castleLane, GDRIVE = SITE.gateDrive.concat([[-30, 22]]);
  // the Eisenhower Playing Fields (between Lough Shore Road and Castle Lane): oriented along the field
  var FLD = (function () { var p = F.field, cx = (p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, cz = (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4;
    var ax = (p[2][0] + p[3][0]) / 2 - (p[0][0] + p[1][0]) / 2, az = (p[2][1] + p[3][1]) / 2 - (p[0][1] + p[1][1]) / 2, L = Math.hypot(ax, az);
    var wdt = Math.hypot((p[1][0] + p[2][0]) / 2 - (p[0][0] + p[3][0]) / 2, (p[1][1] + p[2][1]) / 2 - (p[0][1] + p[3][1]) / 2);
    return { cx: cx, cz: cz, ux: ax / L, uz: az / L, L: L, W: wdt, ang: Math.atan2(ax / L, az / L) }; })();
  TERR.push([FLD.cx, FLD.cz, FLD.W / 2, FLD.L / 2, FLD.ang, -11]);
  var HOCKEY = [F.hockey[0], F.hockey[1], 81, 50.5], TENNIS = [145, -175];
  TERR.push([HOCKEY[0], HOCKEY[1], HOCKEY[2] + 4, HOCKEY[3] + 4, 0, -2.5]);
  TERR.push([TENNIS[0], TENNIS[1], 32, 22, 0, -2]);
  var BOAT = (function () { var bx = F.boat[0], bz = F.boat[1], e = 3, gx = waterDist(bx + e, bz) - waterDist(bx - e, bz), gz = waterDist(bx, bz + e) - waterDist(bx, bz - e), l = Math.hypot(gx, gz) || 1;
    var nx = -gx / l, nz = -gz / l, k = 0; while (k++ < 80 && waterDist(bx, bz) > 12) { bx += nx; bz += nz; } return [bx, bz, Math.atan2(-nz, nx)]; })();   // on the bank, facing the water
  TERR.push([BOAT[0], BOAT[1], 16, 16, 0, WATER_Y + 0.9]);
  TERR.push([TOWER_XZ[0], TOWER_XZ[1], 18, 18, 0, WATER_Y + 2.5]);   // the castle above the old ford
  TERR.push([F.gates[0], F.gates[1], 14, 10, 0, -11.5]);   // Portora Gates on Lough Shore Road
  var PDRIVE = (function () {   // pupils' entrance: new junction on Lough Shore Road, switchback up to the drop-off (site access plan)
    var best = null, bd = 1e9; ROAD.forEach(function (p) { var d = Math.hypot(p[0] + 235, p[1] + 150); if (d < bd) { bd = d; best = p; } });
    return [best, [-215, -128], [-226, -104], [-196, -90], [-205, -74], [-173, -66]]; })();
  var TOWER = DISTRICTS[7], TDIR = [-0.58, -0.815]; TOWER.x = TOWER_XZ[0]; TOWER.z = TOWER_XZ[1];   // Portora Castle by the lock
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
    function treeLite(x, z, s) {   // woodland tree: same look from a distance, far fewer triangles
      s = s || 1; var g = [hex('#3d7a34'), hex('#4f8f3a'), hex('#2f6b3a'), hex('#5c8f2e')][Math.floor(rand() * 4)];
      if (rand() < 0.3) { withMat(MT.bark, function () { cyl(x, 0, z, 0.22 * s, 2 * s, hex('#5a3d26'), 5, false); }); withMat(MT.leaf, function () { B.add(P.cone(7), M4.trs(x, 1.6 * s, z, 0, 2.8 * s, 3.6 * s, 2.8 * s), shade(hex('#2c5e3a'), 0.95)); }); return; }
      withMat(MT.bark, function () { cyl(x, 0, z, 0.24 * s, 2.6 * s, hex('#6b4a30'), 5, false); });
      withMat(MT.leaf, function () { B.add(P.sphere(7), M4.trs(x, 3.2 * s, z, rand() * 3, 2.8 * s, 2.4 * s, 2.8 * s), g); B.add(P.sphere(6), M4.trs(x + 0.6 * s, 4.0 * s, z - 0.3 * s, 0, 1.7 * s, 1.5 * s, 1.7 * s), shade(g, 1.12)); });
      self.addCol(x - 0.3 * s, x + 0.3 * s, z - 0.3 * s, z + 0.3 * s, 2.6 * s, -1);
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
      var STEP = 8, grass = { p: [], n: [] }, sand = { p: [], n: [] }, under = { p: [], n: [] }, COV = {};
      BC.PLAN.floors.forEach(function (f) { var r = f[2] + f[3]; for (var x = Math.floor((f[0] - r) / 4); x <= Math.floor((f[0] + r) / 4); x++) for (var z = Math.floor((f[1] - r) / 4); z <= Math.floor((f[1] + r) / 4); z++) COV[x + ',' + z] = 1; });
      function covered(x, z) { return COV[Math.floor(x / 4) + ',' + Math.floor(z / 4)]; }
      function nrm(x, z) { var e = 1.5, dx = (hAt(x + e, z) - hAt(x - e, z)) / (2 * e), dz = (hAt(x, z + e) - hAt(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz); return [-dx / l, 1 / l, -dz / l]; }
      for (var gx = -712; gx < 712; gx += STEP) for (var gz = -712; gz < 712; gz += STEP) {
        var c = [[gx, gz], [gx, gz + STEP], [gx + STEP, gz + STEP], [gx + STEP, gz]], hs = c.map(function (q) { return hAt(q[0], q[1]); });
        var lo = Math.min.apply(null, hs); if (lo < WATER_Y - 3.5 && Math.max.apply(null, hs) < WATER_Y - 0.6) continue;   // deep under the lough
        var inside = covered(gx + 2, gz + 2) && covered(gx + 6, gz + 2) && covered(gx + 2, gz + 6) && covered(gx + 6, gz + 6);
        if (inside) hs = hs.map(function (h) { return h - 0.5; });
        var tgt = inside ? under : waterDist(gx + STEP / 2, gz + STEP / 2) < 7 ? sand : grass, v = c.map(function (q, i) { return [q[0], hs[i], q[1]]; }), n = c.map(function (q) { return nrm(q[0], q[1]); });
        tgt.p.push(v[0], v[1], v[2], v[0], v[2], v[3]); tgt.n.push(n[0], n[1], n[2], n[0], n[2], n[3]);
      }
      anchor = 0; B.add(grass, M4.ident(), hex('#6fae55'), MT.grass); B.add(sand, M4.ident(), hex('#b9ab86'), MT.sand); B.add(under, M4.ident(), hex('#8d9196'), MT.concrete); anchor = null;
    })();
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
    function furnish(type, x0, x1, z0, z1, y, facing) {   // fitted out to the room's size; a clear aisle is always left round the walls (doorways)
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, i, k;
      var WOOD = hex('#c8a27a'), TOP = hex('#e8e2d6'), LEG = hex('#5d6d7e'), CHAIR = hex(['#2e86de', '#e74c3c', '#27ae60', '#8e44ad'][Math.abs(Math.round(cx * 7 + cz * 3)) % 4]);
      function chair(x, z, ry) { box(x, y, z, 0.5, 0.45, 0.5, CHAIR, ry, false); B.add(P.box(), M4.trs(x - Math.sin(ry) * 0.24, y + 0.75, z - Math.cos(ry) * 0.24, ry, 0.5, 0.6, 0.06), CHAIR, MT.paint); }
      function pc(x, z, ry, on) {
        B.add(P.box(), M4.trs(x, y + 1.1, z, ry, 0.62, 0.4, 0.04), hex('#1e272e'), MT.metal);
        B.add(P.box(), M4.trs(x + Math.sin(ry) * 0.03, y + 1.1, z + Math.cos(ry) * 0.03, ry, 0.56, 0.34, 0.01), on ? hex('#4aa3ff', 0.85) : hex('#2c3e50'), MT.glass);
        B.add(P.box(), M4.trs(x + Math.sin(ry) * 0.28, y + 0.79, z + Math.cos(ry) * 0.28, ry, 0.5, 0.03, 0.16), hex('#2d3436'), MT.metal);   // keyboard
      }
      function board(bx, bz, ry, wide) {   // interactive whiteboard with a projector above
        B.add(P.box(), M4.trs(bx, y + 1.9, bz, ry, wide, 1.3, 0.08), hex('#7f8c8d'), MT.metal);
        B.add(P.box(), M4.trs(bx + Math.sin(ry) * 0.05, y + 1.9, bz + Math.cos(ry) * 0.05, ry, wide - 0.2, 1.15, 0.02), hex('#f7f9fb', 0.2), MT.paint);
        B.add(P.box(), M4.trs(bx + Math.sin(ry) * 1.6, y + 4.6, bz + Math.cos(ry) * 1.6, ry, 0.5, 0.2, 0.4), hex('#dfe6e9'), MT.metal);
      }
      function poster(px, pz, ry, i2) { B.add(P.box(), M4.trs(px, y + 2, pz, ry, 0.9, 1.2, 0.03), hex(['#ff6b81', '#feca57', '#48dbfb', '#1dd1a1', '#a29bfe'][i2 % 5], 0.1), MT.paint); }
      var frontZ = z0 + 0.2;   // the board wall (N)
      if (type === 'class' || type === 'ict' || type === 'lab') {
        board(cx, frontZ, 0, Math.min(4.5, w * 0.5));
        box(x0 + 1.6, y, z0 + 2.2, 1.8, 0.76, 0.9, WOOD, 0, true); chair(x0 + 1.6, z0 + 1.4, Math.PI); if (type !== 'lab') pc(x0 + 1.6, z0 + 2.3, Math.PI, true);   // teacher's desk
        for (i = 0; i < 3; i++) poster(x0 + 0.05, z0 + 3 + i * (d - 5) / 2, Math.PI / 2, i + Math.round(cx));
        if (type === 'lab') {   // fixed benches with sinks and gas taps, stools, fume cupboard
          var nb = Math.max(1, Math.floor((d - 5) / 3)), bl = Math.min(w - 3, 6.5);
          for (i = 0; i < nb; i++) { var bz = z0 + 4.4 + i * (d - 5.8) / Math.max(1, nb - 1);
            withMat(MT.concrete, function () { box(cx, y, bz, bl, 0.95, 1.3, hex('#34495e'), 0, true); }); box(cx, y + 0.95, bz, bl + 0.1, 0.06, 1.4, hex('#1e272e'), 0, false);
            box(cx, y + 0.95, bz, 0.5, 0.05, 0.4, hex('#b2bec3'), 0, false); cyl(cx, y + 1, bz - 0.3, 0.04, 0.5, hex('#bdc3c7'), 6, false);   // sink and tap
            for (k = 0; k < 4; k++) { var sx = cx - bl / 2 + 0.8 + k * (bl - 1.6) / 3; cyl(sx, y, bz + 1.0, 0.22, 0.75, hex('#e67e22'), 8, false); cyl(sx, y, bz - 1.0, 0.22, 0.75, hex('#e67e22'), 8, false); cyl(sx, y + 0.95, bz, 0.03, 0.25, hex('#f39c12'), 6, false); }
          }
          box(x1 - 1.1, y, z1 - 2.2, 1.6, 2.3, 1.2, hex('#ecf0f1'), 0, true); box(x1 - 1.1, y + 1.2, z1 - 2.79, 1.4, 0.9, 0.04, hex('#9ec5ff', 0.4), 0, false);   // fume cupboard
          box(x1 - 0.3, y + 1.9, z0 + 2, 0.04, 1, 1.5, hex('#ffffff', 0.15), 0, false);   // periodic table
        } else {
          var pr2 = Math.max(1, Math.floor((d - 5) / 2.4)), pc2 = Math.max(1, Math.floor((w - 2.6) / 3.0));
          for (i = 0; i < pr2; i++) for (k = 0; k < pc2; k++) {
            var px = x0 + 1.8 + k * (w - 3.6) / Math.max(1, pc2 - 1), pz = z0 + 4.4 + i * (d - 5.6) / Math.max(1, pr2 - 1);
            if (pc2 === 1) px = cx;
            box(px, y, pz, 2.2, 0.76, 0.8, type === 'ict' ? hex('#ecf0f1') : TOP, 0, true);   // double desk
            [-0.55, 0.55].forEach(function (o) { chair(px + o, pz + 0.75, 0); if (type === 'ict') { pc(px + o, pz - 0.15, Math.PI, true); box(px + o, y, pz - 0.2, 0.25, 0.5, 0.5, hex('#2d3436'), 0, false); } });
          }
          if (type === 'ict') { box(x1 - 0.8, y, z0 + 2, 1, 2.2, 0.9, hex('#1e272e'), 0, true); for (k = 0; k < 6; k++) box(x1 - 1.31, y + 0.3 + k * 0.3, z0 + 2, 0.02, 0.06, 0.5, hex(k % 2 ? '#1dd1a1' : '#54a0ff', 1), 0, false);   // network cabinet
            box(x1 - 0.8, y, z1 - 1.8, 1.1, 1.1, 0.8, hex('#dfe6e9'), 0, true); }   // printer
          else { withMat(MT.wood, function () { box(x1 - 0.6, y, cz, 0.5, 1.8, Math.min(3, d - 6), WOOD, 0, true); }); }   // bookcase
        }
      } else if (type === 'music') {
        box(x0 + 2.2, y, z0 + 1.6, 2.4, 1.3, 0.9, hex('#1a1a1a'), 0, true); box(x0 + 2.2, y + 0.8, z0 + 2.06, 2.2, 0.06, 0.25, hex('#ffffff'), 0, false);   // upright piano
        [[0, 0], [0.8, -0.6], [1.4, 0.3], [-0.6, -0.5]].forEach(function (q, j) { cyl(x1 - 3 + q[0], y, z0 + 3 + q[1], j ? 0.4 : 0.55, j ? 0.6 : 0.5, hex(j ? '#c0392b' : '#e74c3c'), 12, true); });   // drum kit
        for (i = 0; i < Math.min(8, Math.floor((w - 3) / 1.6)); i++) { var kx = x0 + 1.8 + i * 1.6; box(kx, y, cz + 1, 1.3, 0.85, 0.4, hex('#2d3436'), 0, true); box(kx, y + 0.85, cz + 0.9, 1.25, 0.03, 0.15, hex('#ffffff'), 0, false); chair(kx, cz + 1.8, 0); }   // keyboards
        for (i = 0; i < 3; i++) { box(x1 - 1, y, z1 - 2 - i * 0.6, 0.3, 1.2, 0.08, hex(['#d35400', '#8e44ad', '#16a085'][i]), 0.3, false); }   // guitars
      } else if (type === 'art') {
        for (i = 0; i < 2; i++) for (k = 0; k < 2; k++) { var ax = cx + (k - 0.5) * w * 0.45, az = cz + (i - 0.5) * d * 0.4; box(ax, y, az, Math.min(3.2, w * 0.35), 0.9, 1.6, WOOD, 0, true); [-1, 1].forEach(function (e) { cyl(ax + e * 0.9, y, az + 1.2, 0.2, 0.7, LEG, 8, false); cyl(ax + e * 0.9, y, az - 1.2, 0.2, 0.7, LEG, 8, false); }); }
        for (i = 0; i < 3; i++) { var ex = x0 + 1.5 + i * 1.6; box(ex, y, z1 - 1.2, 0.1, 1.9, 0.1, WOOD, 0, false); box(ex, y + 1.1, z1 - 1.12, 1.1, 0.85, 0.05, hex(['#ff6b81', '#feca57', '#48dbfb'][i]), 0, false); }   // easels
        box(x1 - 0.8, y, z0 + 1.5, 1, 1.6, 2, hex('#95a5a6'), 0, true);   // drying rack
        box(x1 - 0.8, y, z1 - 1.5, 1, 0.9, 1.4, hex('#bdc3c7'), 0, true);   // sink
        for (i = 0; i < 4; i++) poster(x0 + 0.05, z0 + 2 + i * (d - 4) / 3, Math.PI / 2, i);
      } else if (type === 'library') {
        for (i = 0; i < Math.max(2, Math.floor((w - 2) / 2.8)); i++) { var lx = x0 + 1.5 + i * 2.8; withMat(MT.wood, function () { box(lx, y, z0 + 0.6, 2.4, 2.4, 0.5, WOOD, 0, true); }); for (k = 0; k < 4; k++) box(lx, y + 0.3 + k * 0.55, z0 + 0.88, 2.2, 0.42, 0.05, hex(['#c0392b', '#2980b9', '#27ae60', '#f39c12'][(i + k) % 4]), 0, false); }
        for (i = 0; i < 2; i++) { var tx = cx + (i - 0.5) * w * 0.4; box(tx, y, cz + 1, 2.4, 0.76, 1.4, WOOD, 0, true); [-0.6, 0.6].forEach(function (o) { chair(tx + o, cz + 2.1, 0); chair(tx + o, cz - 0.1, Math.PI); }); }
        box(x1 - 1.8, y, z1 - 1.4, 2.6, 1.05, 0.9, WOOD, 0, true); pc(x1 - 1.8, z1 - 1.5, 0, true);   // issue desk
        ball(x0 + 1.6, y + 0.35, z1 - 1.6, 0.7, hex('#e84393'), 0.4); ball(x0 + 3.1, y + 0.35, z1 - 1.4, 0.7, hex('#00cec9'), 0.4);   // beanbags
      } else if (type === 'workshop') {
        var wb = Math.max(1, Math.floor((w - 6) / 4.2));
        for (i = 0; i < wb; i++) for (k = 0; k < 2; k++) { var bx2 = x0 + 3 + i * (w - 6) / Math.max(1, wb - 1), bz2 = cz + (k - 0.5) * d * 0.36; withMat(MT.wood, function () { box(bx2, y, bz2, 3, 0.9, 1.4, hex('#a67c52'), 0, true); }); [-1, 1].forEach(function (e) { box(bx2 + e * 1.2, y + 0.9, bz2 + 0.75, 0.3, 0.25, 0.2, hex('#2c3e50'), 0, false); }); }   // benches and vices
        box(x1 - 2, y, z0 + 2, 1.8, 1.7, 1.4, hex('#f1c40f'), 0, true); box(x1 - 2, y + 1.1, z0 + 2.72, 1.2, 0.35, 0.04, hex('#ff3b3b', 1), 0, false);   // laser cutter
        cyl(x0 + 1.6, y, z0 + 2, 0.4, 1.7, hex('#16a085'), 10, true); box(x0 + 1.6, y + 1.7, z0 + 2.1, 0.6, 0.3, 0.9, hex('#16a085'), 0, false);   // pillar drill
        box(x0 + 2.2, y, z1 - 2, 2.6, 1.1, 0.8, hex('#2c3e50'), 0, true);   // lathe
        for (i = 0; i < 3; i++) { box(x1 - 1.4 - i * 1.5, y, z1 - 1.4, 1.1, 1.2, 1.1, hex('#dfe6e9'), 0, true); box(x1 - 1.4 - i * 1.5, y + 0.6, z1 - 1.96, 0.8, 0.5, 0.03, hex('#9ec5ff', 0.5), 0, false); }   // 3D printers
        box(cx, y + 1.8, z0 + 0.1, Math.min(6, w - 4), 1.4, 0.06, hex('#d35400', 0.05), 0, false);   // tool wall
      } else if (type === 'dining') {
        for (i = 0; i < Math.max(1, Math.floor((w - 4) / 4)); i++) for (k = 0; k < Math.max(1, Math.floor((d - 6) / 3.2)); k++) { var dx2 = x0 + 3 + i * 4, dz2 = z0 + 4.5 + k * 3.2; box(dx2, y, dz2, 3, 0.76, 1.3, TOP, 0, true); for (var s2 = -1; s2 <= 1; s2 += 2) for (var q2 = -1; q2 <= 1; q2 += 2) cyl(dx2 + q2 * 0.9, y, dz2 + s2 * 1, 0.22, 0.48, CHAIR, 8, false); }
        box(cx, y, z0 + 1.2, w - 3, 1.05, 1, hex('#b2bec3'), 0, true); box(cx, y + 1.05, z0 + 1.2, w - 3, 0.6, 0.06, hex('#dfe6e9', 0.3), 0, false);   // servery with sneeze screen
      } else if (type === 'assembly') {
        box(cx, y, z0 + 2.4, w - 2, 1, 3.8, WOOD, 0, true); box(cx, y + 1, z0 + 0.5, w - 4, 4, 0.15, hex('#8e1b1b', 0.05), 0, false); box(cx + 2.5, y + 1, z0 + 3, 0.8, 1.2, 0.6, WOOD, 0, true);   // stage, curtains, lectern
        box(cx, y + 3, z0 + 0.4, Math.min(8, w - 6), 3, 0.05, hex('#f7f9fb', 0.2), 0, false);   // screen
        for (i = 0; i < Math.max(1, Math.floor((d - 8) / 1.6)); i++) for (k = 0; k < Math.max(1, Math.floor((w - 4) / 1.1)); k++) { if (k === Math.floor((w - 4) / 2.2)) continue; chair(x0 + 2 + k * 1.1, z0 + 6.5 + i * 1.6, Math.PI); }
      } else if (type === 'sports') {
        B.add(P.box(), M4.trs(cx, y + 0.06, cz, 0, w - 2, 0.02, d - 2), hex('#c8a26b'), MT.wood);
        [[w - 4, 0.12, 0], [0.12, d - 4, 0]].forEach(function (q) { B.add(P.box(), M4.trs(cx, y + 0.08, cz, 0, q[0], 0.01, q[1]), hex('#ffffff'), MT.paint); });
        B.add(P.box(), M4.trs(cx, y + 0.08, cz, 0, w - 4, 0.01, 0.12), hex('#e74c3c'), MT.paint); B.add(P.torus(32, 0.04), M4.trs(cx, y + 0.08, cz, 0, 5, 1, 5), hex('#ffffff'), MT.paint);
        [-1, 1].forEach(function (e) { var hz = cz + e * (d / 2 - 1.2); box(cx, y, hz, 0.25, 3.2, 0.25, hex('#2d3436'), 0, false); box(cx, y + 3.2, hz - e * 0.5, 1.6, 1, 0.08, hex('#ffffff'), 0, false); B.add(P.torus(16, 0.05), M4.trs(cx, y + 3.05, hz - e * 1.0, 0, 0.9, 1, 0.9), hex('#e67e22'), MT.metal); });
        for (i = 0; i < 6; i++) box(x0 + 0.3, y, z0 + 2 + i * 0.5, 0.1, 3, 0.1, WOOD, 0, false);   // wall bars
        box(x1 - 2, y, cz, 2, 0.3, 3, hex('#2e86de'), 0, false);   // mats
      } else if (type === 'office') {
        [[-0.25, 0], [0.25, 0]].forEach(function (q) { var ox = cx + q[0] * w; box(ox, y, cz, 1.6, 0.76, 0.8, WOOD, 0, true); pc(ox, cz - 0.1, Math.PI, true); chair(ox, cz + 0.8, 0); });
        withMat(MT.metal, function () { box(x0 + 0.6, y, z0 + 1, 0.6, 1.3, 0.6, hex('#95a5a6'), 0, true); box(x0 + 0.6, y, z0 + 1.7, 0.6, 1.3, 0.6, hex('#95a5a6'), 0, true); });   // filing cabinets
        cyl(x1 - 0.8, y, z1 - 0.8, 0.3, 0.5, hex('#b9770e'), 10, false); ball(x1 - 0.8, y + 1, z1 - 0.8, 0.55, hex('#27ae60'), 0.6);   // plant
      } else if (type === 'foyer') {
        box(cx, y, cz - d / 4, Math.min(5, w - 2), 1.1, 1, WOOD, 0, true); box(cx, y + 1.1, cz - d / 4, Math.min(5.2, w - 1.8), 0.06, 1.2, hex('#ffffff'), 0, false); pc(cx - 1, cz - d / 4 - 0.1, Math.PI, true);   // reception desk
        [[-w / 3, 1.2], [w / 3, 1.2]].forEach(function (q) { box(cx + q[0], y, cz + q[1], 2.4, 0.45, 0.9, hex('#1e3a5f'), 0, true); box(cx + q[0], y + 0.45, cz + q[1] + 0.38, 2.4, 0.5, 0.15, hex('#1e3a5f'), 0, false); });   // sofas
        box(cx, y + 2.6, z0 + 0.1, 2.4, 1.4, 0.06, hex('#0b2b4c', 0.3), 0, false);   // welcome screen
        [x0 + 0.8, x1 - 0.8].forEach(function (px2) { cyl(px2, y, z1 - 0.8, 0.35, 0.6, hex('#7f8c8d'), 10, false); ball(px2, y + 1.3, z1 - 0.8, 0.7, hex('#27ae60'), 0.9); });   // plants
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
    // ======== ERGS, traced wall-for-wall from the Isherwood + Ellis floor plans (game/js/plan.js, made by tools/build_plan.py) ========
    // 8 drawings: new build L00/L01, Steele Hall -01/00/01, Portora House -01/00/01. Doors are the gaps in the drawn walls,
    // stairs sit in the drawn stair cores, rooms are the coloured spaces. North is -z; 1 m = 1.6 units.
    var glass = hex('#9ec5ff', 0.35), glassDark = hex('#3d5a80', 0.5), metalRoof = hex('#5a6570'), trim = hex('#2d3436');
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
    var PL = BC.PLAN;
    anchor = 0;   // the school is built at its own levels, not lifted onto the hill
    var LIME = hex('#a7a49b'), SH_STONE = hex('#b9ad97'), RENDER = hex('#e6e3dc'), INWALL = hex('#eef0f2'), ROOFC = hex('#5b6169');
    function wallCol(part, ext) { return part.indexOf('ph') === 0 ? (ext ? LIME : INWALL) : part.indexOf('sh') === 0 ? (ext ? SH_STONE : INWALL) : (ext ? RENDER : INWALL); }
    // walls
    var DOOR = [-64.5, -56.5, -37.5, -32.5];   // the glazed visitor entrance (main entrance), left of Portora House
    PL.walls.forEach(function (w) {
      var cx = w[0], cz = w[1], hw = Math.max(w[2], 0.12), hd = Math.max(w[3], 0.12), a = w[4], y0 = w[5], h = w[6], part = w[7], ext = w[8];
      if (y0 === 0 && cx > DOOR[0] && cx < DOOR[1] && cz > DOOR[2] && cz < DOOR[3]) return;
      var photoFront = part.indexOf('ph') === 0 && cz > -13 && cx > -52 && cx < 40;   // front elevation is modelled from the photo below
      B.add(P.box(), M4.trs(cx, y0 + h / 2, cz, a, hw * 2, h, hd * 2), wallCol(part, ext || photoFront), MT.plaster);
      if (Math.abs(a) < 1e-4) self.addCol(cx - hw, cx + hw, cz - hd, cz + hd, y0 + h, y0); else self.addColRot(cx, cz, hw, hd, a, y0 + h, y0);
      if (!ext || photoFront) return;
      // windows on outside walls: Georgian sashes on Portora House, tall modern panes elsewhere
      var ca = Math.cos(a), sa = Math.sin(a), along = Math.abs(ext) === 2, L = along ? hw * 2 : hd * 2, sgn = ext > 0 ? 1 : -1, off = (along ? hd : hw) + 0.06;
      var ph = part.indexOf('ph') === 0, sp = ph ? 3.4 : 3.0, n = Math.floor((L - 1.2) / sp);
      for (var i = 0; i < n; i++) {
        var t = -L / 2 + (L - n * sp) / 2 + (i + 0.5) * sp, lx = along ? t : sgn * off, lz = along ? sgn * off : t;
        var px = cx + lx * ca + lz * sa, pz = cz - lx * sa + lz * ca, ww = ph ? 1.4 : 2.2, wh = ph ? 2.6 : 2.4, wy = y0 + (ph ? 1.4 : 1.2) + wh / 2;
        var sx = along ? ww : 0.08, sz = along ? 0.08 : ww;
        B.add(P.box(), M4.trs(px, wy, pz, a, sx + (along ? 0.3 : 0.04), wh + 0.3, sz + (along ? 0.04 : 0.3)), ph ? hex('#f4f1ea') : hex('#4b5563'), MT.paint);
        var gx = px + (along ? 0 : sgn * 0.04) * ca + (along ? sgn * 0.04 : 0) * sa, gz = pz - (along ? 0 : sgn * 0.04) * sa + (along ? sgn * 0.04 : 0) * ca;
        B.add(P.box(), M4.trs(gx, wy, gz, a, sx, wh, sz), hex('#2b3a48'), MT.glass);
        if (ph) B.add(P.box(), M4.trs(gx, wy, gz, a, along ? ww : 0.1, 0.08, along ? 0.1 : ww), hex('#f4f1ea'), MT.paint);   // meeting rail
      }
    });
    // floors (top faces for the plateau-level floors; slabs with undersides where they are also a ceiling)
    var floorPrims = {};
    function corners(cx, cz, hu, hv, a) { var ca = Math.cos(a), sa = Math.sin(a); return [[-hu, -hv], [-hu, hv], [hu, hv], [hu, -hv]].map(function (q) { return [cx + q[0] * ca + q[1] * sa, cz - q[0] * sa + q[1] * ca]; }); }
    PL.floors.forEach(function (f) {
      var cx = f[0], cz = f[1], hu = f[2] + 0.02, hv = f[3] + 0.02, a = f[4], y = f[5], c = f[6], part = f[7];
      var slab = y !== 0 || part === 'ph0' || part === 'sh0';
      if (slab) {
        B.add(P.box(), M4.trs(cx, y - 0.15, cz, a, hu * 2, 0.32, hv * 2), hex(c), MT.tile);
        if (Math.abs(a) < 1e-4) self.addCol(cx - hu, cx + hu, cz - hv, cz + hv, y, y - 0.3); else self.addColRot(cx, cz, hu, hv, a, y, y - 0.3);
      } else {
        var pr = floorPrims[c] || (floorPrims[c] = { p: [], n: [] }), up = [0, 1, 0], yy = y + 0.04, k4 = corners(cx, cz, hu, hv, a).map(function (q) { return [q[0], yy, q[1]]; });
        pr.p.push(k4[0], k4[1], k4[2], k4[0], k4[2], k4[3]); for (var k = 0; k < 6; k++) pr.n.push(up);
      }
    });
    Object.keys(floorPrims).forEach(function (c) { B.add(floorPrims[c], M4.ident(), hex(c), MT.tile); });
    // flat roofs over every top storey (walkable), then the pitched roofs from the architects' render
    PL.roofs.forEach(function (r) {
      var cx = r[0], cz = r[1], hu = r[2] + 0.02, hv = r[3] + 0.02, a = r[4], top = r[5];
      B.add(P.box(), M4.trs(cx, top + 0.2, cz, a, hu * 2, 0.4, hv * 2), ROOFC, MT.concrete);
      if (Math.abs(a) < 1e-4) self.addCol(cx - hu, cx + hu, cz - hv, cz + hv, top + 0.4, top); else self.addColRot(cx, cz, hu, hv, a, top + 0.4, top);
    });
    (PL.gables || []).forEach(function (g) {
      if (g[7] === 'Portora House') return;   // modelled from the photo below
      frame(g[0], g[1], g[4], function () { roof(0, g[5] + 0.4, 0, g[2] * 2 + 0.6, g[3] * 2 + 0.6, g[2] >= g[3], hex('#56606b'), 0.42); });
    });
    // stairs, in the stair cores drawn on the plans (13 risers per storey)
    PL.stairs.forEach(function (st) {
      frame(st.x, st.z, st.ang, function () {
        var n = 13, rise = FH_PLAN / n, run = st.L / n;
        for (var i = 0; i < n; i++) {
          var x = -st.L / 2 + (i + 0.5) * run, top = st.y0 + (i + 1) * rise;
          B.add(P.box(), M4.trs(x, (st.y0 + top) / 2, 0, 0, run + 0.02, top - st.y0, st.w), hex('#c9c3b6'), MT.concrete);
          self.addCol(x - run / 2, x + run / 2, -st.w / 2, st.w / 2, top, st.y0 - 0.1);
        }
        for (var e = -1; e <= 1; e += 2) B.add(P.box(), M4.trs(0, st.y0 + FH_PLAN / 2 + 0.6, e * (st.w / 2 + 0.05), Math.atan2(FH_PLAN, st.L), Math.hypot(st.L, FH_PLAN), 0.08, 0.08), hex('#7f8c8d'), MT.metal);   // handrails
      });
    });
    // rooms: department from the plan colour; named for the story's teachers, then furnished
    function rgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
    function dept(r) {
      var c = rgb(r.col), R = c[0], G = c[1], Bc = c[2], p = r.part;
      if (p === 'link0') return 'foyer';
      if (p === 'sh0') return 'drama'; if (p === 'sh1') return 'gallery'; if (p === 'shm1') return 'music';
      if (p === 'ph0') return 'office'; if (p === 'ph1') return 'sixth'; if (p === 'phm1') return 'store';
      if (p === 'nb0') {
        if (R < 130 && Bc > 160 && G < 110) return 'comp';
        if (Bc > 170 && G < 185 && R < 120) return r.area > 300 ? 'sports' : 'pe';
        if (R > 200 && G < 175 && Bc < 190) return 'kitchen';
        if (R > 200 && G > 200 && Bc < 140) return 'td';
        if (R < 130 && Bc > 160 && G < 110) return 'comp';
        if (Math.abs(R - G) < 25 && G > 145 && G < 180 && Bc < 150) return 'sci';
        if (G > 200 && R < 170) return 'mfl';
        if (Bc > 185 && G > 170 && R < 175) return r.area > 300 ? 'pe' : 'hum';
        if (r.area > 280) return 'hall';
        if (R > 195 && G > 180) return r.x > 0 ? 'eng' : 'admin';
        return 'admin';
      }
      if (R > 230 && G > 150 && G < 200 && Bc < 170) return 'maths';
      if (R > 220 && Bc > 220 && G < 190) return 'art';
      if (G > 190 && Bc > 200 && R < 130) return 'study';
      if (Bc > 200 && R < 175 && G > 165) return 'ict';
      if (Bc > 190 && R < 200) return 'bus';
      if (r.area > 280) return 'music';
      return 'office';
    }
    var NAMES = { sci: ['rm_bio', 'rm_chem', 'rm_phys1', 'rm_phys2', 'rm_lab2'], comp: ['rm_comp'], td: ['rm_td', 'rm_store', 'rm_dt'], eng: ['rm_eng1', 'rm_library', 'rm_eng2', 'rm_eng3'],
      hum: ['rm_hist', 'rm_geo1', 'rm_geo2', 'rm_geo3', 'rm_pol', 'rm_rel'], mfl: ['rm_mfl', 'rm_lang2'], maths: ['rm_maths1', 'rm_maths2', 'rm_maths3', 'rm_maths4', 'rm_maths5'],
      ict: ['rm_ict1', 'rm_ict2', 'rm_server', 'rm_stem'], art: ['rm_art', 'rm_art2'], bus: ['rm_bus1', 'rm_bus2', 'rm_six2', 'rm_exam'], music: ['rm_music', 'rm_music2'],
      hall: ['rm_hall'], sports: ['rm_sports'], pe: ['rm_pe', 'rm_fitness'], kitchen: ['rm_dining', 'rm_kitchen'], admin: ['rm_admin', 'rm_office'], foyer: ['rm_foyer', 'rm_reception'],
      office: ['rm_principal', 'rm_staff', 'rm_careers'], sixth: ['rm_sixth', 'rm_ph1'], store: [], drama: ['rm_drama'], gallery: ['rm_gallery'], study: ['rm_study', 'rm_learn'] };
    var FURN = { sci: 'lab', comp: 'ict', ict: 'ict', td: 'workshop', eng: 'class', hum: 'class', mfl: 'class', maths: 'class', bus: 'class', sixth: 'class', art: 'art', music: 'music', hall: 'assembly',
      drama: 'assembly', sports: 'sports', pe: 'sports', kitchen: 'dining', admin: 'office', office: 'office', foyer: 'foyer', study: 'library', gallery: 'office', store: 'office' };
    var byDept = {};
    PL.rooms.forEach(function (r) { if (r.area < 22) return; r.dept = dept(r); (byDept[r.dept] = byDept[r.dept] || []).push(r); });
    Object.keys(byDept).forEach(function (d) {
      var list = byDept[d].sort(function (a, b) { return b.area - a.area; }), names = NAMES[d] || [];
      list.forEach(function (r, i) { r.name = names[i] || null; });
    });
    if (!byDept.eng || byDept.eng.indexOf(byDept.eng.filter(function (r) { return r.name === 'rm_library'; })[0]) < 0) { var big = (byDept.study || byDept.bus || [])[0]; if (big && !big.name) big.name = 'rm_library'; }
    PL.rooms.forEach(function (r) {
      if (!r.dept) return;
      var w = r.w, d = r.d, a = r.ang, type = FURN[r.dept] || 'office';
      if (w < 3 || d < 3) return;
      frame(r.x, r.z, a, function () {
        if (Math.min(w, d) > 4.0 && r.area > 20) furnish(type, -w / 2 + 1.1, w / 2 - 1.1, -d / 2 + 1.1, d / 2 - 1.1, r.y, 'N');
        if (r.name) ROOMS[r.name] = [0, r.y, Math.min(0, -d / 2 + 2.2)];
      });
    });
    ROOMS.cb_corr0 = [33, 0, -122];
    anchor = null;
    // beacons on the real roofs
    function inRect(r, x, z, m) { var dx = x - r[0], dz = z - r[1], ca = Math.cos(r[4]), sa = Math.sin(r[4]); return Math.abs(dx * ca - dz * sa) < r[2] + m && Math.abs(dx * sa + dz * ca) < r[3] + m; }
    function roofTop(x, z) { var best = 0; PL.roofs.forEach(function (r) { if (inRect(r, x, z, 0)) best = Math.max(best, r[5]); }); return best; }
    function inBuilding(x, z) { for (var i = 0; i < PL.floors.length; i++) if (inRect(PL.floors[i], x, z, 1.5)) return true; return false; }
    self.inBuilding = inBuilding;
    [['b0', 'Portora House roof', 0, -22], ['b1', 'Steele Hall roof', -80, -30], ['b2', 'T&D roof', 70, -180], ['b3', 'STEAM wing roof', -10, -195], ['b4', 'East range roof', 38, -110]].forEach(function (b) {
      self.beacons.push({ id: b[0], name: b[1], x: b[2], y: roofTop(b[2], b[3]) + 1, z: b[3] });
    });
    // ---- the courtyards (as drawn): steps and the curved ramp between the lower and upper courtyards ----
    for (var s = 0; s < 6; s++) box(-36.5, 0, -125 - s * 3.6, 30, 0.14 * (6 - s), 3.6, hex('#cfc9bd'), 0, true);
    for (var rp = 0; rp < 12; rp++) { var ra = rp / 11 * 1.45; box(-8 + Math.cos(ra) * 16, 0, -146 + Math.sin(ra) * 16, 4, 0.1 * (rp + 1) * 0.6, 3.2, hex('#bdb6a6'), ra, true); }
    [[-30, -100], [-10, -100], [-20, -88], [0, -165], [-12, -175]].forEach(function (q) { B.add(P.cyl(20), M4.trs(q[0], 0.4, q[1], 0, 6, 0.8, 6), hex('#9e9789'), MT.concrete); tree(q[0], q[1], 1.1); });
    for (var bnc = 0; bnc < 3; bnc++) bench(-34 + bnc * 12, -92, 0);
    [-1, 1].forEach(function (sd) {   // glass logic-gate sculpture
      box(sd * 3 - 18, 0, -110, 0.8, 6, 0.8, hex('#54a0ff', 0.6), 0, true);
      box(sd * 2.2 - 18, 0, -110, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false); box(sd * 2.2 - 18, 5.2, -110, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false); box(sd * 3.8 - 18, 2.6, -110, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false);
    });
    [5, 2, 7, 1, 8, 3, 6, 4].forEach(function (h, i) { box(-8 + i * 1.6, 0, -170, 1.2, h * 0.6, 1.2, hex('#54a0ff', 0.25)); });   // sorting pillars
    // ---- Portora House front elevation, from the photograph: pavilion | portico link | 7-bay centre | portico link | pavilion ----
    anchor = 0;
    (function () {
      var FZ = -5.6, STONE = hex('#9d998f'), DRESS = hex('#c2b9a6'), SASH = hex('#f4f1ea'), GL = hex('#2b3a48');
      var PAV = [[-50.4, -36], [24, 38.4]], LNK = [[-36, -27], [15, 24]], CEN = [-27, 15];
      function sashW(x, y, w, h, panes) {   // white sash window, set in the front face
        B.add(P.box(), M4.trs(x, y + h / 2, FZ + 0.06, 0, w + 0.35, h + 0.35, 0.1), DRESS, MT.rock);
        B.add(P.box(), M4.trs(x, y + h / 2, FZ + 0.12, 0, w, h, 0.06), GL, MT.glass);
        B.add(P.box(), M4.trs(x, y + h / 2, FZ + 0.16, 0, 0.08, h, 0.05), SASH, MT.paint);
        for (var i = 1; i < panes; i++) B.add(P.box(), M4.trs(x, y + h * i / panes, FZ + 0.16, 0, w, 0.08, 0.05), SASH, MT.paint);
        B.add(P.box(), M4.trs(x, y - 0.12, FZ + 0.2, 0, w + 0.5, 0.2, 0.35), DRESS, MT.rock);   // sill
      }
      function quoins(x, y0, y1) { for (var y = y0, k = 0; y < y1 - 0.4; y += 0.9, k++) B.add(P.box(), M4.trs(x, y + 0.42, FZ + 0.08, 0, k % 2 ? 1.1 : 1.6, 0.8, 0.22), DRESS, MT.rock); }
      function cornice(x0, x1, y) { B.add(P.box(), M4.trs((x0 + x1) / 2, y, FZ + 0.25, 0, x1 - x0 + 0.8, 0.55, 0.7), DRESS, MT.rock); }
      // centre block: third storey (no plan sheet exists for it — exterior only) and its hipped slate roof
      box((CEN[0] + CEN[1]) / 2, 10.8, -20.5, CEN[1] - CEN[0], 5.4, 29.8, STONE, 0, true);
      hipRoof((CEN[0] + CEN[1]) / 2, 16.2, -20.5, CEN[1] - CEN[0] + 1, 30.8, hex('#4b5563'), 0.38);
      [-15, 4].forEach(function (cx) { box(cx, 18.6, -20.5, 2.2, 3.6, 1.2, STONE, 0, false); });
      for (var b = 0; b < 7; b++) {
        var x = CEN[0] + (CEN[1] - CEN[0]) * (b + 0.5) / 7;
        sashW(x, 1.3, 1.5, 3.0, 3); B.add(P.box(), M4.trs(x, 4.6, FZ + 0.3, 0, 2.4, 0.3, 0.55), DRESS, MT.rock);   // ground floor with a cornice hood
        [-1, 1].forEach(function (e) { B.add(P.box(), M4.trs(x + e * 1.05, 4.25, FZ + 0.25, 0, 0.25, 0.5, 0.4), DRESS, MT.rock); });   // hood brackets
        sashW(x, 6.6, 1.5, 3.0, 3); sashW(x, 12.0, 1.5, 2.0, 2);
        sashW(x, -2.6, 1.2, 1.2, 2);   // basement windows in the area
      }
      quoins(CEN[0], 0, 16.2); quoins(CEN[1], 0, 16.2); cornice(CEN[0], CEN[1], 16.0); B.add(P.box(), M4.trs((CEN[0] + CEN[1]) / 2, 5.45, FZ + 0.15, 0, CEN[1] - CEN[0], 0.25, 0.3), DRESS, MT.rock);
      // basement area: sunken light-well in front of the centre with green railings (and steps down in the middle)
      B.add(P.box(), M4.trs((CEN[0] + CEN[1]) / 2, -2.75, FZ + 1.6, 0, CEN[1] - CEN[0], 0.3, 3.0), hex('#8f8a80'), MT.concrete);
      for (var rx = CEN[0]; rx <= CEN[1]; rx += 0.5) B.add(P.box(), M4.trs(rx, 0.6, FZ + 3.2, 0, 0.06, 1.2, 0.06), hex('#1f5f3a'), MT.metal);
      B.add(P.box(), M4.trs((CEN[0] + CEN[1]) / 2, 1.2, FZ + 3.2, 0, CEN[1] - CEN[0], 0.08, 0.08), hex('#1f5f3a'), MT.metal);
      self.addCol(CEN[0], CEN[1], FZ, FZ + 3.2, 1.25, -3);   // keep players out of the well
      // portico links: four Tuscan columns, entablature and lead roof, the green door, two round-arched windows above
      LNK.forEach(function (L) {
        var cx = (L[0] + L[1]) / 2, w = L[1] - L[0];
        for (var c = 0; c < 4; c++) { var x = L[0] + 0.8 + c * (w - 1.6) / 3; cyl(x, 0.6, FZ + 3.2, 0.45, 4.0, DRESS, 12, true); box(x, 0, FZ + 3.2, 1.2, 0.6, 1.2, DRESS, 0, false); box(x, 4.6, FZ + 3.2, 1.1, 0.3, 1.1, DRESS, 0, false); }
        B.add(P.box(), M4.trs(cx, 5.2, FZ + 1.8, 0, w + 0.4, 0.9, 3.8), DRESS, MT.rock); B.add(P.box(), M4.trs(cx, 5.75, FZ + 1.8, 0, w + 0.6, 0.2, 4.0), hex('#7d8790'), MT.metal);
        for (var s2 = 0; s2 < 3; s2++) box(cx, s2 * 0.2, FZ + 3.8 + (2 - s2) * 0.5, w + 1.4 - s2 * 0.4, 0.2, 1.0 + s2 * 1.0, DRESS, 0, true);   // steps
        B.add(P.box(), M4.trs(cx - w / 4, 1.8, FZ + 0.1, 0, 1.6, 3.6, 0.12), hex('#1f5f3a'), MT.paint);   // the green door
        sashW(cx + w / 4, 1.0, 1.4, 3.2, 3);
        [-1, 1].forEach(function (e) { var x = cx + e * w / 5; sashW(x, 6.4, 1.4, 2.8, 3); B.add(P.cyl(16, 1, 1, false), M4.trs(x, 9.2, FZ + 0.12, 0, 1.4, 0.06, 1.4, Math.PI / 2), GL, MT.glass); });   // round-headed windows
        quoins(L[0] + 0.4, 5.6, 10.8); quoins(L[1] - 0.4, 5.6, 10.8); cornice(L[0], L[1], 10.7);
      });
      // end pavilions: tall, quoined, tripartite window with a bracketed hood below and a single sash above, low hipped roofs
      PAV.forEach(function (Pv, i) {
        var cx = (Pv[0] + Pv[1]) / 2;
        box(cx, 10.8, -20.5, Pv[1] - Pv[0], 3.6, 29.8, STONE, 0, true);
        hipRoof(cx, 14.4, -20.5, Pv[1] - Pv[0] + 1, 30.8, hex('#4b5563'), 0.3);
        sashW(cx, 1.4, 2.0, 3.4, 3); sashW(cx - 1.9, 1.4, 0.8, 3.4, 3); sashW(cx + 1.9, 1.4, 0.8, 3.4, 3);
        B.add(P.box(), M4.trs(cx, 5.3, FZ + 0.35, 0, 6.2, 0.35, 0.7), DRESS, MT.rock);
        sashW(cx, 7.4, 1.6, 3.2, 3); sashW(cx, 11.6, 1.4, 1.8, 2);
        quoins(Pv[0] + 0.5, 0, 14.4); quoins(Pv[1] - 0.5, 0, 14.4); cornice(Pv[0], Pv[1], 14.3);
      });
      // blue plaque by the west door (Oscar Wilde)
      cyl(-32.2, 3.0, FZ + 0.14, 0.45, 0.06, hex('#1e5fbf'), 16, false);
    })();
    // ---- the walled courtyard between Steele Hall and Portora House, and the glazed visitor entrance (main entrance) ----
    (function () {
      var DZ = -35.2;
      for (var x = -70.5; x < -50.8; x += 2.2) { if (x > -64.6 && x < -56.4) continue; B.add(P.box(), M4.trs(x + 1.1, 2.7, DZ, 0, 2.1, 5.2, 0.12), hex('#9ec5ff', 0.3), MT.glass); B.add(P.box(), M4.trs(x, 2.7, DZ, 0, 0.14, 5.4, 0.2), hex('#4b5563'), MT.metal); }
      B.add(P.box(), M4.trs(-60.5, 2.0, DZ - 0.1, 0, 7.8, 4.0, 0.06), hex('#bfe0ff', 0.2), MT.glass);   // automatic sliding doors (open)
      B.add(P.box(), M4.trs(-60.5, 4.6, DZ + 2.4, 0, 11, 0.35, 5.2), hex('#dfe6e9'), MT.metal);   // entrance canopy
      [-1, 1].forEach(function (e) { cyl(-60.5 + e * 5.2, 0, DZ + 4.6, 0.14, 4.6, hex('#7f8c8d'), 8, false); });
      B.add(P.box(), M4.trs(-60.5, 5.4, DZ + 0.15, 0, 7.5, 0.9, 0.08), hex('#1e3a5f'), MT.paint);   // "VISITOR ENTRANCE · RECEPTION" fascia
      for (var k = 0; k < 18; k++) B.add(P.box(), M4.trs(-63.7 + k * 0.38, 5.4, DZ + 0.21, 0, 0.22, 0.34, 0.04), hex('#ffffff'), MT.paint);
      // low courtyard walls with the opening from the car park
      [[-71, -64], [-57, -50.6]].forEach(function (q) { box((q[0] + q[1]) / 2, 0, -8.2, q[1] - q[0], 1.1, 0.5, hex('#b9ad97'), 0, true); });
      [[-67, -27], [-54, -27], [-68, -16]].forEach(function (q) { B.add(P.cyl(18), M4.trs(q[0], 0.3, q[1], 0, 3.2, 0.6, 3.2), hex('#9e9789'), MT.concrete); tree(q[0], q[1], 0.9); });
      B.add(P.box(), M4.trs(-60.5, 0.05, -21.5, 0, 5, 0.06, 27), hex('#d8cfbd'), MT.paving);   // path through the courtyard to the doors
      bench(-55, -20, Math.PI / 2); bench(-66, -21, -Math.PI / 2);
    })();
    // ---- car park in front of Portora House (tarmac to the building line, as on the parking plan), and the footpath to the entrance ----
    (function () {
      B.add(P.box(), M4.trs(-2, 0.03, 13, 0, 96, 0.05, 30), road, MT.asphalt);
      for (var c = 0; c < 26; c++) { var x = -46 + c * 3.4; [5.5, 26].forEach(function (z) { B.add(P.box(), M4.trs(x, 0.07, z, 0, 0.14, 0.02, 5.2), hex('#f5f6fa'), MT.paint); }); }
      B.add(P.box(), M4.trs(-2, 0.07, 15.8, 0, 92, 0.02, 0.16), hex('#f5f6fa'), MT.paint);
      for (var b2 = 0; b2 < 3; b2++) { var bx = -42 + b2 * 3.4; B.add(P.box(), M4.trs(bx + 1.7, 0.08, 5.5, 0, 1.4, 0.02, 1.4), hex('#2e86de'), MT.paint); }   // accessible bays nearest the entrance
      B.add(P.box(), M4.trs(-52, 0.06, 6, 0, 4, 0.08, 36), hex('#d8cfbd'), MT.paving);   // footpath, car park to courtyard
      B.add(P.box(), M4.trs(-56.5, 0.06, -8.2, 0, 9, 0.08, 4), hex('#d8cfbd'), MT.paving);
      for (var zc = -4; zc < 22; zc += 3) box(-49.6, 0, zc, 0.5, 0.9, 0.5, hex('#2d3436'), 0, false);   // bollards
      B.mat = MT.metal; cyl(44, 0, 30, 0.12, 12, hex('#dfe6e9'), 8, true); B.mat = 0; box(45.3, 10, 30, 2.4, 1.5, 0.05, hex('#c0392b', 0.4), 0, false);   // flagpole
      for (var l = 0; l < 6; l++) lamp(-40 + l * 16, 31);
    })();
    // the old forecourt kit, moved into the walled courtyard
    box(-69.5, 0, -24, 1.2, 4, 3, hex('#a29bfe')); box(-68.9, 0.4, -24, 0.06, 3, 2.2, hex('#dfe9ff', 0.85), 0, false);   // wardrobe mirror
    box(-52.2, 0, -14, 0.3, 2.6, 4, hex('#8d6e63')); box(-52.4, 1.1, -14, 0.05, 1.3, 3.5, hex('#fdf6e3', 0.25), 0, false);   // notice board
    box(-68, 0, -12, 1.2, 1.1, 4, hex('#8d6e63'), 0, true); B.add(P.cone(10), M4.trs(-68, 3.4, -12, 0, 4.4, 0.9, 4.4), hex('#c0392b'));   // tuck-shop stall
    box(-53, 0, -29, 0.8, 2.2, 1.4, hex('#2d3436')); box(-53.42, 1.2, -29, 0.05, 0.8, 1.1, hex('#39ff9e', 0.9), 0, false);   // data kiosk
    anchor = null;
    // ---- outdoor features used by the story ----
    box(112, 0, -200, 12, 1, 10, hex('#2d3436')); box(112, 1, -200, 7, 0.5, 6, hex('#b2bec3')); box(112, 1.5, -200, 3.5, 0.3, 3, hex('#feca57', 0.8), 0, false);   // giant CPU model (T&D yard)
    for (var n = 0; n < 6; n++) { var a = n / 6 * Math.PI * 2, nx = -100 + Math.sin(a) * 7, nz = -205 + Math.cos(a) * 7; box(nx, 0, nz, 0.8, 4.5, 0.8, hex('#2d3436')); ball(nx, 5, nz, 0.6, hex('#1dd1a1', 1)); B.add(P.box(), M4.trs(-100 + Math.sin(a) * 3.5, 3.6, -205 + Math.cos(a) * 3.5, a, 0.1, 0.1, 7), hex('#1dd1a1', 1)); }
    cyl(-100, 0, -205, 1.6, 2.4, hex('#636e72')); ball(-100, 3.2, -205, 1.1, hex('#55efc4', 1));   // network lab
    for (var rk = 0; rk < 4; rk++) { box(-122, 0, -200 + rk * 3, 2.4, 3.6, 2, hex('#2d3436')); box(-120.75, 1.2, -200 + rk * 3, 0.05, 1.6, 1.4, hex(rk % 2 ? '#1dd1a1' : '#54a0ff', 1), 0, false); }   // outdoor server racks
    ball(-78, 3.2, -218, 2, hex('#ffffff', 0.4), 1.3); ball(-75, 3.6, -217, 2.4, hex('#ffffff', 0.4), 1.5);   // cloud lab
    box(78, 0, -100, 1.2, 8, 1.2, hex('#ff793f')); box(86, 0, -100, 1.2, 8, 1.2, hex('#ff793f')); box(82, 8, -100, 9.2, 1.2, 1.2, hex('#ff793f', 0.6), 0, false);
    self.anim.push({ kind: 'firewall', x: 82, y: 0, z: -100 });
    [[62, -70], [62, -140], [-58, 4]].forEach(function (q) { B.mat = MT.metal; cyl(q[0], 0, q[1], 0.12, 4.5, hex('#2d3436'), 8, true); B.mat = 0; box(q[0], 4.5, q[1], 0.5, 0.4, 0.9, hex('#dfe6e9'), 0.5, false); ball(q[0] + 0.2, 4.7, q[1] - 0.45, 0.1, hex('#ff3b3b', 1)); });
    cyl(-20, 0, -62, 1.2, 1.6, hex('#b2bec3')); cyl(-20, 1.6, -62, 0.15, 3.4, hex('#feca57', 0.4), 8, false); box(-20, 5, -62, 3.4, 0.18, 0.18, hex('#feca57', 0.4), 0, false);   // scales of justice (south courtyard)
    ['#0984e3', '#00b894', '#fdcb6e', '#6d4c41'].forEach(function (cc, i) { box(-133 + i * 2.2, 0, -110, 1.6, 1.8, 1.6, hex(cc)); });   // bins by the kitchen
    [[-140, -130], [-140, -90], [70, -60], [70, -120], [-95, -230], [110, -230], [-30, 2], [30, 2]].forEach(function (q) { lamp(q[0], q[1]); });
    var SP = {
      spawn: [-44, 0, 20], wardrobe: [-67.6, 0, -24], shop: [-65.6, 0, -12], board: [-54.4, 0, -14], academy: [-60.5, 0, -6], yt1: [-30, 0, 12], steele: [-82, 0, 6], kiosk: [-54.5, 0, -29],
      studio: [-138, 0, -98], gallery: [-138, 0, -85], lighthouse: [-138, 0, -72], warehouse: [-140, 0, -105], dockmaster: [-138, 0, -92],
      cpu: [112, 0, -210], vault: [122, 0, -190], foreman: [104, 0, -190], robot: [100, 0, -204], softshop: [120, 0, -206],
      hub: [-100, 0, -194], servers: [-116, 0, -196], cloud: [-76, 0, -210], router: [-90, 0, -214], protocol: [-108, 0, -216], yt3: [-84, 0, -224],
      post: [70, 0, -60], bank: [70, 0, -80], clinic: [70, 0, -100], firewall: [82, 0, -96], agent: [72, 0, -70], cipherwall: [72, 0, -112],
      recycle: [-130, 0, -114], archive: [-30, 0, -60], office: [-12, 0, -58], pete: [-38, 0, -66], sports: [-140, 0, -150],
      library: [-30, 0, -96], lab: [0, 0, -96], coach: [-15, 0, -84], sortyard: [-6, 0, -165], testlab: [5, 0, -140], yt2: [-5, 0, -76]
    };
    Object.keys(SP).forEach(function (k) {   // never inside a building
      var p = SP[k]; if (!inBuilding(p[0], p[2])) return;
      for (var r = 2; r < 60; r += 1.5) for (var t = 0; t < 12; t++) { var q = [p[0] + Math.cos(t / 12 * 6.283) * r, p[2] + Math.sin(t / 12 * 6.283) * r]; if (!inBuilding(q[0], q[1]) && !inLough(q[0], q[1])) { SP[k] = [q[0], 0, q[1]]; return; } }
    });
    Object.keys(ROOMS).forEach(function (k) { SP[k] = ROOMS[k]; });
    if (ROOMS.rm_hall) { SP.court = ROOMS.rm_hall; SP.judge = ROOMS.rm_hall; SP.bandit = [ROOMS.rm_hall[0] + 3, ROOMS.rm_hall[1], ROOMS.rm_hall[2] + 2]; }
    // corridor points (for teachers on corridor patrol)
    self.corridors = PL.floors.filter(function (f) { return f[6] === '#bfc3c7' && f[2] * f[3] > 6; }).map(function (f) { return [f[0], f[5], f[1]]; });
    var BG = {}; PL.basement.forEach(function (r) { for (var x = Math.floor(Math.min(r[0], r[2]) / 2); x <= Math.floor(Math.max(r[0], r[2]) / 2); x++) for (var z = Math.floor(Math.min(r[1], r[3]) / 2); z <= Math.floor(Math.max(r[1], r[3]) / 2); z++) BG[x + ',' + z] = 1; });
    self.underBase = function (x, z) { return !!BG[Math.floor(x / 2) + ',' + Math.floor(z / 2)]; };
    Object.keys(SP).forEach(function (k) { self.spots[k] = SP[k]; });
    (function () { var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; PL.floors.forEach(function (f) { var r = Math.hypot(f[2], f[3]); x0 = Math.min(x0, f[0] - r); x1 = Math.max(x1, f[0] + r); z0 = Math.min(z0, f[1] - r); z1 = Math.max(z1, f[1] + r); }); self.complex = [x0, x1, z0, z1]; })();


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

    // ---- school grounds and surroundings, placed from the Google Maps survey and the site/parking plans ----
    function pitchO(cx, cz, w, d, ang, col, lineCol, posts) {   // an oriented pitch (local x = width, z = length)
      frame(cx, cz, ang, function () {
        B.add(P.box(), M4.trs(0, 0.05, 0, 0, w, 0.04, d), col, MT.grass);
        [[0, -d / 2, w, 0.25], [0, d / 2, w, 0.25], [-w / 2, 0, 0.25, d], [w / 2, 0, 0.25, d], [0, 0, w, 0.25]].forEach(function (l) { B.add(P.box(), M4.trs(l[0], 0.09, l[1], 0, l[2], 0.02, l[3]), lineCol, MT.paint); });
        if (posts) [-1, 1].forEach(function (e) { B.mat = MT.paint; box(-2.8, 0, e * d / 2, 0.25, 8, 0.25, hex('#ffffff'), 0, false); box(2.8, 0, e * d / 2, 0.25, 8, 0.25, hex('#ffffff'), 0, false); box(0, 2.8, e * d / 2, 5.6, 0.2, 0.2, hex('#ffffff'), 0, false); B.mat = 0; });
      });
    }
    // hockey astroturf (101 m x 63 m) and tennis courts, north-east of the school (site plan)
    pitchO(HOCKEY[0], HOCKEY[1], HOCKEY[2] * 2, HOCKEY[3] * 2, Math.PI / 2, hex('#2f7d5b'), hex('#ffffff', 0.4), false);
    for (var hf = 0; hf < 40; hf++) { var hx = HOCKEY[0] - HOCKEY[2] - 2 + (hf % 20) * (HOCKEY[2] * 2 + 4) / 19, hz = HOCKEY[1] + (hf < 20 ? -1 : 1) * (HOCKEY[3] + 2); B.mat = MT.metal; box(hx, 0, hz, 0.15, 5, 0.15, hex('#4d5656'), 0, false); B.mat = 0; }
    [-1, 1].forEach(function (e) { box(HOCKEY[0] + e * (HOCKEY[2] - 0.5), 0, HOCKEY[1], 1.2, 2.1, 5.8, hex('#2d3436', 0.1), 0, false); });
    [-1, 1].forEach(function (e) { pitchO(TENNIS[0], TENNIS[1] + e * 14, 55, 26, Math.PI / 2, hex('#3867b5'), hex('#ffffff', 0.4), false); box(TENNIS[0], 0, TENNIS[1] + e * 14, 0.1, 1, 25, hex('#dfe6e9'), 0, false); });
    // the Eisenhower Playing Fields: 1st XV, Rugby 2, the cricket square, Rugby 3 (site access plan), along the field
    (function () {
      var n = 4, seg = FLD.L / n, pw = Math.min(FLD.W * 0.82, seg * 0.62);
      frame(FLD.cx, FLD.cz, FLD.ang, function () { B.add(P.box(), M4.trs(0, 0.02, 0, 0, FLD.W, 0.04, FLD.L), hex('#6aaa4f'), MT.grass); });
      ['1st XV', 'Rugby 2', 'cricket', 'Rugby 3'].forEach(function (nm, i) {
        var t = -FLD.L / 2 + (i + 0.5) * seg, cx = FLD.cx + FLD.ux * t, cz = FLD.cz + FLD.uz * t;
        if (nm === 'cricket') { frame(cx, cz, FLD.ang, function () { B.add(P.torus(48, 0.03), M4.trs(0, 0.1, 0, 0, seg * 0.85, 2, seg * 0.85), hex('#ffffff', 0.3)); B.add(P.box(), M4.trs(0, 0.08, 0, 0, 3, 0.03, 20), hex('#c8c08a'), MT.sand); }); return; }
        pitchO(cx, cz, pw, seg * 0.86, FLD.ang, hex('#5fa04a'), hex('#ffffff', 0.5), true);
        if (i === 0) self.spots.pitches = [cx + FLD.uz * (pw / 2 + 4), 0, cz - FLD.ux * (pw / 2 + 4)];
        (self.pitchList = self.pitchList || []).push({ x: cx, z: cz, w: pw, d: seg * 0.86, ang: FLD.ang, name: nm });
      });
      var px = FLD.cx + FLD.ux * (FLD.L / 2 + 10) - FLD.uz * (FLD.W / 2 - 8), pz = FLD.cz + FLD.uz * (FLD.L / 2 + 10) + FLD.ux * (FLD.W / 2 - 8);
      frame(px, pz, FLD.ang, function () { box(0, 0, 0, 12, 3.6, 7, hex('#d35400'), 0, true); roof(0, 3.6, 0, 12, 7, true, slate, 0.4); });   // proposed sports pavilion
      self.spots.pavilion = [px, 0, pz];
    })();
    // Castle Lane: post-and-rail fence on the playing-field side
    for (var li = 0; li < LANE.length - 1; li++) { var a0 = LANE[li], a1 = LANE[li + 1], ldx = a1[0] - a0[0], ldz = a1[1] - a0[1], LL = Math.hypot(ldx, ldz), lnx = ldz / LL, lnz = -ldx / LL;
      for (var lt = 1.6; lt < LL; lt += 3.2) { var fx = a0[0] + ldx * lt / LL - lnx * 4.5, fz = a0[1] + ldz * lt / LL - lnz * 4.5; B.mat = MT.wood; box(fx, 0, fz, 0.18, 1.2, 0.18, hex('#7a5a3a'), 0, false); box(fx, 0.95, fz, 0.08, 0.12, 3.2, hex('#8d6e63'), Math.atan2(ldx, ldz), false); B.mat = 0; } }
    // pupil drop-off (A on the site plan): bus loop at the top of the switchback drive
    B.add(P.cyl(40, 1, 1, false), M4.trs(-160, 0.04, -66, 0, 26, 0.05, 26), road, MT.asphalt); B.add(P.cyl(30), M4.trs(-160, 0.06, -66, 0, 14, 0.12, 14), hex('#6fae55'), MT.grass);
    canopy(-141, -72, 7, 26, 4.2);
    // Portora Gates: the gate screen of paired Corinthian columns (from Innismore Hall) on Lough Shore Road, and the drive up the hill
    (function () {
      var gx = F.gates[0], gz = F.gates[1], d0 = GDRIVE[1], ga = Math.atan2(d0[0] - gx, d0[1] - gz);   // gates face down the drive
      var GS = hex('#b8b0a0'), GD = hex('#d8d0bf');
      frame(gx, gz, ga, function () {
        [-1, 1].forEach(function (e) {
          [4.2, 6.4].forEach(function (o) { var x = e * o; cyl(x, 1.4, 0, 0.55, 8.4, GD, 16, true); box(x, 0, 0, 1.6, 1.4, 1.6, GS, 0, true); box(x, 9.8, 0, 1.5, 1.1, 1.5, GD, 0, false); ball(x, 10.4, 0, 0.75, GD, 0.45); });   // paired columns with Corinthian capitals
          box(e * 5.3, 11, 0, 3.6, 1.3, 1.9, GS, 0, false); box(e * 5.3, 12.3, 0, 3.9, 0.35, 2.1, GD, 0, false);   // entablature
          box(e * 13, 0, -1.5, 13, 1.4, 0.8, GS, e * 0.18, true);   // curved screen walls...
          for (var r = 0; r < 26; r++) box(e * (7.4 + r * 0.45), 1.4, -0.4 - r * 0.08, 0.06, 1.4, 0.06, hex('#1c1c1c'), 0, false);   // ...with railings
          box(e * 1.9, 0.2, 0, 3.4, 2.6, 0.12, hex('#1c1c1c', 0.1), 0, false);   // the open iron gates
        });
      });
      for (var gi = 0; gi < GDRIVE.length - 1; gi++) {
        var p0 = GDRIVE[gi], p1 = GDRIVE[gi + 1], ddx = p1[0] - p0[0], ddz = p1[1] - p0[1], DL = Math.hypot(ddx, ddz), nx = ddz / DL, nz = -ddx / DL;
        ribbon(p0[0], p0[1], p1[0], p1[1], 6.5, road, MT.asphalt, gi > 0 ? 2 : 0, gi < GDRIVE.length - 2 ? 2 : 0);
        ribbon(p0[0] + nx * 5, p0[1] + nz * 5, p1[0] + nx * 5, p1[1] + nz * 5, 2.4, hex('#cfc6b4'), MT.paving, 1, 1);   // footpath up the hill
        for (var t = 6; t < DL; t += 12) [-1, 1].forEach(function (e) { var o = e < 0 ? -6 : 8.5; tree(p0[0] + ddx * t / DL + nx * o, p0[1] + ddz * t / DL + nz * o, 1.1); });   // the tree-lined avenue
      }
      self.spots.gate = [gx + Math.sin(ga) * 6, 0, gz + Math.cos(ga) * 6]; self.spots.gates = self.spots.gate;
    })();
    var GROUNDS = [[-140, 112, -240, 8], [-52, 48, -4, 32], [HOCKEY[0] - HOCKEY[2] - 3, HOCKEY[0] + HOCKEY[2] + 3, HOCKEY[1] - HOCKEY[3] - 3, HOCKEY[1] + HOCKEY[3] + 3], [TENNIS[0] - 30, TENNIS[0] + 30, TENNIS[1] - 30, TENNIS[1] + 30], [-176, -144, -82, -50]];
    function onGrounds(x, z, m) {
      m = m || 0; for (var i = 0; i < GROUNDS.length; i++) { var g = GROUNDS[i]; if (x > g[0] - m && x < g[1] + m && z > g[2] - m && z < g[3] + m) return true; }
      if (orOut(x, z, [FLD.cx, FLD.cz, FLD.W / 2, FLD.L / 2, FLD.ang]) < 2 + m) return true;
      return false;
    }
    self.onGrounds = onGrounds;
    function nearRoad(x, z, m) { return [ROAD, LANE, PDRIVE, GDRIVE].some(function (pts) { for (var i = 0; i < pts.length - 1; i++) { var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < m) return true; } return false; }); }
    self.nearRoad = nearRoad;
    // ---- Enniskillen Royal Boat Club (Portora Boat House) on the bank of the River Erne ----
    (function () {
      var bx = BOAT[0], bz = BOAT[1], ang = BOAT[2]; anchor = WATER_Y + 0.9;
      var tp = frame(bx, bz, ang, function () {
        openHall({ name: 'rm_boathouse', x: 0, z: 0, w: 14, d: 24, h: 7, col: hex('#cdbfa6'), mat: MT.rock, alongX: false, type: 'none', doors: { E: [[-5, 6], [5, 6]], W: [[0, 3]] } });
        for (var r = 0; r < 3; r++) [-1, 1].forEach(function (sd) { B.mat = MT.metal; box(-5.5, 1 + r * 1.7, sd * 5, 1, 0.12, 0.12, hex('#7f8c8d'), 0, false); B.mat = 0; B.add(P.box(), M4.trs(-5, 1.3 + r * 1.7, sd * 5, 0, 0.55, 0.35, 11), hex(['#ffffff', '#feca57', '#2d3436'][r]), MT.paint); });   // racked rowing shells
        B.add(P.box(), M4.trs(14, -0.25, 0, 0, 14, 0.4, 9), hex('#9e9789'), MT.concrete);   // slipway
        B.add(P.box(), M4.trs(26, 0.25, -2, 0, 18, 0.3, 3.4), hex('#a0522d'), MT.wood); self.addCol(17, 35, -3.7, -0.3, 0.4, -1);   // pontoon
        for (var pp = 0; pp < 4; pp++) [-3.7, -0.3].forEach(function (pz) { B.mat = MT.wood; box(18 + pp * 5.5, -1.5, pz, 0.3, 2.2, 0.3, hex('#5d4037'), 0, false); B.mat = 0; });
        box(-4, 7, 0, 1, 0.5, 6, hex('#2d3436'), 0, false);
      });
      anchor = null; var sp = tp(0, 0); self.spots.boathouse = [sp[0], 0, sp[1]]; var wp = tp(30, 6); self.boatWater = [wp[0], wp[1], ang];
    })();
    // ---- trees, hedges and reeds where the satellite shows them ----
    (function () {
      var cx = self.complex, n = 0;
      SITE.trees.forEach(function (t, i) {
        if ((i * 2654435761 >>> 0) % 100 >= 20) return;   // a fifth of the sampled canopy points
        var x = t[0], z = t[1], dw = waterDist(x, z);
        if (dw < 3 || outOfBounds(x, z) || onGrounds(x, z, 4) || nearRoad(x, z, 5) || (x > cx[0] - 6 && x < cx[1] + 6 && z > cx[2] - 6 && z < cx[3] + 6) || Math.hypot(x - BOAT[0], z - BOAT[1]) < 24 || Math.hypot(x - TOWER.x, z - TOWER.z) < 22) return;
        if ((i % 9) === 0) bush(x, z, 1 + t[2] * 0.3); else treeLite(x, z, t[2]); n++;
      });
      self.treeCount = n;
      for (var gx = -700; gx < 700; gx += 9) for (var gz = -700; gz < 700; gz += 9) { var dw = waterDist(gx, gz); if (dw > 0 && dw < 2.5 && ((gx * 7 + gz * 13) & 3) === 0) withMat(MT.leaf, function () { for (var k = 0; k < 4; k++) box(gx + (rand() - 0.5) * 4, 0, gz + (rand() - 0.5) * 4, 0.12, 1 + rand(), 0.12, hex('#4a7a30'), 0, false); }); }
    })();
    for (var fl = 0; fl < 160; fl++) {
      var fx2 = (rand() - 0.5) * 900, fz2 = (rand() - 0.5) * 900;
      if (inLough(fx2, fz2) || nearRoad(fx2, fz2, 6) || onGrounds(fx2, fz2, 2) || (self.inBuilding && self.inBuilding(fx2, fz2))) continue;
      flowers(fx2, fz2);
    }
    function clearOf(x, z, m) { return !(outOfBounds(x, z) || waterDist(x, z) < 6 + m || nearRoad(x, z, 8 + m) || onGrounds(x, z, 3 + m) || (self.inBuilding && self.inBuilding(x, z))); }
    self.ponds = [];
    self.spots.solarfarm = [30, 0, 60];
    bench(30, 56, 0); bench(38, 56, 0);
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
    spiralCourse('plaza', -112, 62, 13, -0.9, 2.7, 1.3, 22, 12, '#39ff9e', 'Portora Lawn Scaffold');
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
      if (r > BC.ISLAND_R - 4 || waterDist(x, z) < 3 || (self.nearRoad && self.nearRoad(x, z, 5)) || (self.inBuilding && self.inBuilding(x, z))) return true;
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
    if ((onIsland || onTowerIsland) && !(this.underBase && this.underBase(o.x, o.z))) floor = hAt(o.x, o.z);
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

  World.prototype.remap = remap; World.prototype.remap3 = remap3; World.prototype.inLough = inLough; World.prototype.waterDist = waterDist; BC.waterDist = waterDist; BC.RIVER = SITE.river; World.prototype.groundAt = groundAt; World.prototype.hAt = hAt; BC.WATER_Y = WATER_Y; BC.groundAt = groundAt; BC.ROAD = ROAD; BC.LANE = LANE; BC.shoreU = shoreU; BC.UV = UV;
  BC.World = World; BC.DISTRICTS = DISTRICTS; BC.ISLAND_R = ISLAND_R; BC.RING = RING; BC.TOWER = TOWER; BC.SPREAD = SPREAD;
})();
