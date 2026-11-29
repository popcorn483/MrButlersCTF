/* Byte City — the open world: island, districts, buildings, colliders, collectibles. */
(function () {
  'use strict';
  var M4 = BC.M4, P = BC.P, hex = BC.hex;

  // District centres. `ch` = the chapter that opens it (0 = always open).
  var DISTRICTS = [
    { id: 'plaza', name: 'Academy Plaza', x: 0, z: 0, r: 26, ch: 0, ground: '#c9d3e6', accent: '#5b8cff', unit: 'Start here' },
    { id: 'docks', name: 'Data Docks', x: -78, z: 52, r: 30, ch: 1, ground: '#d8c9a8', accent: '#ff9f43', unit: 'Unit 1 · Digital data' },
    { id: 'works', name: 'Silicon Works', x: -80, z: -44, r: 30, ch: 2, ground: '#b9c0c9', accent: '#feca57', unit: 'Unit 1 · Hardware & software' },
    { id: 'port', name: 'Packet Port', x: 0, z: -88, r: 30, ch: 3, ground: '#a9d6d9', accent: '#1dd1a1', unit: 'Unit 1 · Networks & cloud' },
    { id: 'cyber', name: 'Cyber Quarter', x: 80, z: -44, r: 30, ch: 4, ground: '#3b3f58', accent: '#ff4dd2', unit: 'Unit 1 · Cyber security' },
    { id: 'justice', name: 'Justice Square', x: 80, z: 52, r: 30, ch: 5, ground: '#e6dcc8', accent: '#c8a2ff', unit: 'Unit 1 · Law, ethics & environment' },
    { id: 'campus', name: 'Code Campus', x: 0, z: 88, r: 30, ch: 6, ground: '#cfe3c4', accent: '#54a0ff', unit: 'Unit 4 · Digital development concepts' },
    { id: 'tower', name: 'Glitch Tower', x: 0, z: 150, r: 20, ch: 7, ground: '#2a2233', accent: '#ff3b3b', unit: 'Finale · Everything together' }
  ];
  var ISLAND_R = 128;

  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

  function World() {
    this.colliders = []; this.grid = {}; this.spots = {}; this.packets = []; this.beacons = []; this.pads = []; this.signs = [];
    this.anim = [];   // animated decorations {kind, x,y,z, ...}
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
    var B = new BC.Builder(), self = this, rand = rng(20261129);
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
    function ball(x, y, z, r, col, sy) { B.add(P.sphere(14), M4.trs(x, y, z, 0, r * 2, (sy || r) * 2, r * 2), col); }
    function windows(x, y, z, w, h, d, ry, glowCol) {
      var rows = Math.max(1, Math.floor((h - 1) / 2.2)), cols = Math.max(1, Math.floor(w / 2.2));
      for (var rr = 0; rr < rows; rr++) for (var cc = 0; cc < cols; cc++) {
        if (rand() < 0.15) continue;
        var wx = -w / 2 + (cc + 0.5) * (w / cols), wy = y + 1.4 + rr * 2.2;
        [[0, d / 2 + 0.03, 0], [Math.PI, d / 2 + 0.03, 0]].forEach(function (f) {
          var a = (ry || 0) + f[0], ca = Math.cos(a), sa = Math.sin(a);
          var px = x + ca * wx + sa * f[1], pz = z - sa * wx + ca * f[1];
          B.add(P.box(), M4.trs(px, wy, pz, a, w / cols * 0.55, 1.1, 0.06), glowCol);
        });
      }
    }
    function building(x, z, w, h, d, col, ry, glowCol, roof) {
      box(x, 0, z, w, h, d, col, ry);
      windows(x, 0, z, w, h, d, ry, glowCol || [0.75, 0.88, 1, 0.55]);
      box(x, h, z, w + 0.4, 0.35, d + 0.4, roof || shade(col, 0.75), ry, false);
      self.addCol(x - w / 2 - 0.2, x + w / 2 + 0.2, z - d / 2 - 0.2, z + d / 2 + 0.2, h + 0.35, h);
    }
    function shade(c, k) { return [c[0] * k, c[1] * k, c[2] * k, c[3] || 0]; }
    function tree(x, z, s) {
      s = s || 1; cyl(x, 0, z, 0.25 * s, 2.2 * s, hex('#7a5432'), 8, true);
      var g = [hex('#3fa34d'), hex('#56b870'), hex('#2e8b57')][Math.floor(rand() * 3)];
      ball(x, 2.8 * s, z, 1.4 * s, g, 1.5 * s); ball(x + 0.5 * s, 3.6 * s, z - 0.3 * s, 0.9 * s, shade(g, 1.1));
    }
    function lamp(x, z, col) {
      cyl(x, 0, z, 0.12, 4, hex('#2d3436'), 8, true);
      ball(x, 4.2, z, 0.35, col || hex('#fff6c8', 1));
    }
    function bench(x, z, ry) { box(x, 0.45, z, 2, 0.15, 0.6, hex('#a0522d'), ry, true); box(x, 0, z, 0.15, 0.45, 0.5, hex('#2d3436'), ry, false); }

    // ---- island, water, ground ----
    B.add(P.box(), M4.trs(0, -1.2, 0, 0, 900, 1, 900), hex('#2f7fd1'));       // sea
    B.add(P.cyl(64, 1, 1.04), M4.trs(0, -1.0, 0, 0, ISLAND_R * 2 + 6, 2, ISLAND_R * 2 + 6), hex('#e9d8a6'));   // beach
    B.add(P.cyl(64), M4.trs(0, -0.95, 0, 0, ISLAND_R * 2, 1.95, ISLAND_R * 2), hex('#7cc86b'));   // grass top at y=0
    // tower island
    B.add(P.cyl(32, 1, 1.05), M4.trs(0, -1.0, 150, 0, 48, 2, 48), hex('#3a3346'));
    // districts paving
    DISTRICTS.forEach(function (d) {
      B.add(P.cyl(40), M4.trs(d.x, 0.01, d.z, 0, d.r * 2, 0.04, d.r * 2), hex(d.ground));
      B.add(P.cyl(40, 1, 1, false), M4.trs(d.x, 0.06, d.z, 0, d.r * 2 + 0.6, 0.1, d.r * 2 + 0.6), hex(d.accent, 0.4));
    });
    // roads from plaza to every district, and a ring road
    var road = hex('#59606e');
    DISTRICTS.forEach(function (d) {
      if (d.id === 'plaza') return;
      var len = Math.hypot(d.x, d.z), a = Math.atan2(d.x, d.z);
      var L = len - (d.id === 'tower' ? 18 : 0);
      B.add(P.box(), M4.trs(d.x / len * L / 2, 0.035, d.z / len * L / 2, a, 6, 0.05, L), road);
      for (var s = 30; s < L - 30; s += 6) B.add(P.box(), M4.trs(d.x / len * s, 0.07, d.z / len * s, a, 0.3, 0.02, 2.5), hex('#f5f6fa'));
    });
    // bridge to Glitch Tower
    box(0, -0.2, 118, 7, 0.4, 20, hex('#57505f'), 0, true);
    for (var bz = 109; bz <= 127; bz += 3) { cyl(-3.6, 0, bz, 0.15, 1.2, hex('#ff3b3b', 0.8), 6, false); cyl(3.6, 0, bz, 0.15, 1.2, hex('#ff3b3b', 0.8), 6, false); }
    var ring = 60;
    for (var i = 0; i < 48; i++) {
      var a0 = i / 48 * Math.PI * 2, a1 = (i + 1) / 48 * Math.PI * 2, mx = Math.sin((a0 + a1) / 2) * ring, mz = Math.cos((a0 + a1) / 2) * ring;
      B.add(P.box(), M4.trs(mx, 0.03, mz, (a0 + a1) / 2 + Math.PI / 2, 2 * ring * Math.sin(Math.PI / 48) + 0.4, 0.05, 5), road);
    }

    // ---- Academy Plaza ----
    var acad = hex('#f1f2f6'), navy = hex('#16213a');
    box(0, 0, -16, 22, 9, 8, acad); windows(0, 0, -16, 22, 9, 8, 0, hex('#9ec5ff', 0.6));
    box(0, 9, -16, 23, 0.5, 9, navy, 0, false);
    ball(0, 11, -16, 4, hex('#5b8cff')); self.addCol(-3, 3, -19, -13, 13.5, 9);
    cyl(0, 13.5, -16, 0.1, 4, hex('#dfe6e9'), 6, false); box(0.9, 16.4, -16, 1.6, 1, 0.05, hex('#39ff9e', 0.7), 0, false);
    box(0, 0, -11.6, 4, 3.2, 0.3, hex('#2d3436', 0.2), 0, false);   // door
    // fountain
    cyl(0, 0, 4, 4, 0.8, hex('#b2bec3')); cyl(0, 0.8, 4, 3.4, 0.05, hex('#74b9ff', 0.5), 24, false);
    cyl(0, 0.8, 4, 0.5, 2.2, hex('#dfe6e9'), 12, false); ball(0, 3.2, 4, 0.7, hex('#81ecec', 0.6));
    // wardrobe (customise station) and mod shop
    box(-14, 0, 2, 3, 4, 1.2, hex('#a29bfe')); box(-14, 0.4, 2.62, 2.2, 3, 0.06, hex('#dfe9ff', 0.85), 0, false);
    building(15, -2, 7, 5, 6, hex('#ffeaa7'), 0, hex('#fff3b0', 0.6), hex('#e17055'));
    // data kiosk
    box(6, 0, 13.6, 1.4, 2.2, 0.8, hex('#2d3436')); box(6, 1.2, 13.18, 1.1, 0.8, 0.05, hex('#39ff9e', 0.9), 0, false);
    // notice board
    box(-6, 0, 12, 4, 2.6, 0.3, hex('#8d6e63')); box(-6, 1.1, 12.17, 3.5, 1.3, 0.05, hex('#fdf6e3', 0.25), 0, false);
    // ferry pier at the start
    box(0, -0.1, 24, 4, 0.2, 0.1, hex('#8d6e63'), 0, false);
    for (var t = 0; t < 10; t++) { var ta = t / 10 * Math.PI * 2 + 0.3; tree(Math.sin(ta) * 22, Math.cos(ta) * 22 + 2, 0.9); }
    for (var l = 0; l < 8; l++) { var la = (l + 0.5) / 8 * Math.PI * 2; lamp(Math.sin(la) * 12, Math.cos(la) * 12 + 2); }
    bench(6, 8, 0); bench(-6, 8, 0);
    this.spots.spawn = [0, 0, 18]; this.spots.wardrobe = [-14, 0, 3.6]; this.spots.shop = [15, 0, 1.8]; this.spots.board = [-6, 0, 13.4]; this.spots.academy = [0, 0, -10];

    // ---- Data Docks (-78, 52) ----
    (function (X, Z) {
      var cc = ['#e17055', '#0984e3', '#00b894', '#fdcb6e', '#6c5ce7', '#d63031'];
      for (var i = 0; i < 18; i++) {
        var gx = X - 18 + (i % 6) * 4.2, gz = Z + 12 + Math.floor(i / 6) * 3.2, stack = 1 + Math.floor(rand() * 3);
        for (var s = 0; s < stack; s++) box(gx, s * 2.6, gz, 3.8, 2.6, 2.8, hex(cc[(i + s) % 6]), 0, true);
      }
      // cranes
      [[-18, -6], [-6, -16]].forEach(function (o) {
        var cx = X + o[0], cz = Z + o[1];
        box(cx, 0, cz, 1, 16, 1, hex('#fdcb6e')); box(cx + 5, 16, cz, 12, 1, 1, hex('#fdcb6e'), 0, false); box(cx + 10, 10, cz, 0.15, 6, 0.15, hex('#2d3436'), 0, false);
      });
      // lighthouse on the shore
      var lx = X - 26, lz = Z + 26;
      cyl(lx, 0, lz, 2.6, 2, hex('#dfe6e9')); cyl(lx, 2, lz, 2, 14, hex('#ffffff'), 16, true, 0.7);
      for (var b = 0; b < 3; b++) cyl(lx, 4 + b * 4, lz, 1.95 - b * 0.22, 1.4, hex('#d63031'), 16, false, 0.95);
      cyl(lx, 16, lz, 1.2, 2, hex('#ffeaa7', 1), 12, false); ball(lx, 18.6, lz, 1.1, hex('#2d3436'));
      self.spots.lighthouse = [lx + 3, 0, lz - 2];
      // Pixel Gallery
      building(X + 14, Z - 6, 10, 7, 8, hex('#ffffff'), 0, hex('#ffd1dc', 0.5), hex('#e84393'));
      // pixel mural on the gallery
      var pix = ['00111100', '01000010', '10100101', '10000001', '10100101', '10011001', '01000010', '00111100'];
      for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) if (pix[r][c] === '1') B.add(P.box(), M4.trs(X + 14 - 2.8 + c * 0.8, 6.2 - r * 0.7, Z - 6 + 4.05, 0, 0.75, 0.65, 0.1), hex('#e84393', 0.7));
      self.spots.gallery = [X + 14, 0, Z - 0.4];
      // sound studio
      building(X - 2, Z - 2, 8, 5, 6, hex('#2d3436'), 0, hex('#a29bfe', 0.9), hex('#6c5ce7'));
      for (var e = 0; e < 7; e++) box(X - 5 + e, 5.4, Z + 1.1, 0.6, 0.4 + Math.abs(Math.sin(e * 1.7)) * 2, 0.2, hex('#1dd1a1', 1), 0, false);
      self.spots.studio = [X - 2, 0, Z + 2];
      // warehouse
      building(X + 16, Z + 16, 10, 6, 8, hex('#b97a57'), 0, hex('#ffe0b2', 0.3));
      self.spots.warehouse = [X + 10, 0, Z + 14];
      self.spots.dockmaster = [X + 4, 0, Z + 4];
      for (var t = 0; t < 6; t++) tree(X - 24 + t * 3, Z - 22 + (t % 2) * 2, 0.8);
      lamp(X + 6, Z - 10); lamp(X - 10, Z + 6); lamp(X + 2, Z + 20);
    })(-78, 52);

    // ---- Silicon Works (-80, -44) ----
    (function (X, Z) {
      building(X - 10, Z - 8, 16, 8, 12, hex('#95a5a6'), 0, hex('#ffeaa7', 0.6), hex('#636e72'));
      cyl(X - 15, 8, Z - 12, 1.2, 8, hex('#7f8c8d'), 12, true); cyl(X - 11, 8, Z - 12, 1, 6, hex('#7f8c8d'), 12, true);
      // giant CPU chip
      box(X + 12, 0, Z - 6, 14, 1.2, 14, hex('#2d3436')); box(X + 12, 1.2, Z - 6, 8, 0.6, 8, hex('#b2bec3'));
      box(X + 12, 1.8, Z - 6, 4, 0.3, 4, hex('#feca57', 0.8), 0, false);
      for (var p = 0; p < 6; p++) {
        box(X + 7.5 + p * 1.8, 0, Z + 1.6, 0.5, 0.6, 1.2, hex('#feca57', 0.5), 0, false); box(X + 7.5 + p * 1.8, 0, Z - 13.6, 0.5, 0.6, 1.2, hex('#feca57', 0.5), 0, false);
      }
      self.spots.cpu = [X + 12, 0, Z + 3];
      // conveyor
      box(X - 4, 0, Z + 12, 22, 1, 2.4, hex('#2d3436')); for (var k = 0; k < 6; k++) box(X - 12 + k * 3.4, 1, Z + 12, 1.6, 1.2, 1.6, hex(['#74b9ff', '#55efc4', '#ffeaa7', '#fab1a0', '#a29bfe', '#81ecec'][k]), 0, false);
      // storage vault
      building(X + 14, Z + 16, 8, 6, 7, hex('#636e72'), 0, hex('#81ecec', 0.6), hex('#2d3436'));
      self.spots.vault = [X + 14, 0, Z + 11.5];
      self.spots.foreman = [X, 0, Z + 4]; self.spots.robot = [X - 4, 0, Z - 0.5]; self.spots.softshop = [X - 18, 0, Z + 4];
      building(X - 20, Z + 12, 7, 5, 6, hex('#fab1a0'), 0, hex('#fff', 0.5), hex('#e17055'));
      lamp(X + 2, Z - 16, hex('#feca57', 1)); lamp(X - 2, Z + 20, hex('#feca57', 1)); lamp(X + 22, Z + 4, hex('#feca57', 1));
    })(-80, -44);

    // ---- Packet Port (0, -88) ----
    (function (X, Z) {
      // network masts (nodes) in a ring – a star topology around a hub
      var nodes = [];
      for (var n = 0; n < 6; n++) {
        var a = n / 6 * Math.PI * 2, nx = X + Math.sin(a) * 15, nz = Z + Math.cos(a) * 15;
        box(nx, 0, nz, 1.2, 7, 1.2, hex('#2d3436')); ball(nx, 7.6, nz, 0.9, hex('#1dd1a1', 1)); nodes.push([nx, nz]);
      }
      cyl(X, 0, Z, 2.5, 3, hex('#636e72')); ball(X, 4, Z, 1.6, hex('#55efc4', 1));
      nodes.forEach(function (q) { var dx = q[0] - X, dz = q[1] - Z, L = Math.hypot(dx, dz); B.add(P.box(), M4.trs(X + dx / 2, 5.4, Z + dz / 2, Math.atan2(dx, dz), 0.12, 0.12, L), hex('#1dd1a1', 1)); });
      self.spots.hub = [X, 0, Z + 4];
      // server farm
      for (var s = 0; s < 5; s++) {
        box(X - 24, 0, Z - 12 + s * 3.4, 3, 4, 2.2, hex('#2d3436'));
        for (var lgt = 0; lgt < 4; lgt++) box(X - 22.45, 0.6 + lgt * 0.8, Z - 12 + s * 3.4, 0.05, 0.25, 1.4, hex(lgt % 2 ? '#1dd1a1' : '#54a0ff', 1), 0, false);
      }
      self.spots.servers = [X - 19, 0, Z - 5];
      // cloud building (with puffy clouds on the roof)
      building(X + 20, Z - 8, 9, 10, 9, hex('#dff9fb'), 0, hex('#c7ecee', 0.6));
      ball(X + 18, 12, Z - 8, 2.5, hex('#ffffff', 0.4), 1.6); ball(X + 21.5, 12.6, Z - 7, 3, hex('#ffffff', 0.4), 1.9); ball(X + 23, 11.8, Z - 10, 2, hex('#ffffff', 0.4), 1.3);
      self.spots.cloud = [X + 20, 0, Z - 2.5];
      // harbour pier
      box(X, -0.1, Z - 30, 5, 0.3, 14, hex('#8d6e63'), 0, true);
      self.spots.router = [X + 4, 0, Z + 10]; self.spots.protocol = [X - 8, 0, Z + 14];
      building(X - 12, Z + 20, 7, 5, 6, hex('#81ecec'), 0, hex('#fff', 0.5), hex('#00cec9'));
      lamp(X + 10, Z + 22, hex('#55efc4', 1)); lamp(X - 16, Z - 20, hex('#55efc4', 1));
    })(0, -88);

    // ---- Cyber Quarter (80, -44) ----
    (function (X, Z) {
      var neon = ['#ff4dd2', '#54a0ff', '#00d2d3', '#feca57'];
      var towers = [[-14, -14, 7, 22], [0, -18, 6, 28], [14, -12, 8, 18], [-18, 6, 6, 14], [18, 10, 6, 24]];
      towers.forEach(function (t, i) {
        building(X + t[0], Z + t[1], t[2], t[3], t[2], hex('#2f3542'), 0, hex(neon[i % 4], 0.9), hex(neon[i % 4], 0.6));
        box(X + t[0], t[3] + 0.35, Z + t[1], 0.3, 3, 0.3, hex(neon[i % 4], 1), 0, false);
      });
      // post office, bank, clinic
      building(X - 6, Z + 14, 7, 5, 6, hex('#e74c3c'), 0, hex('#fff', 0.5), hex('#c0392b')); self.spots.post = [X - 6, 0, Z + 18];
      building(X + 8, Z + 2, 8, 7, 6, hex('#dcdde1'), 0, hex('#fbc531', 0.6), hex('#2f3640'));
      for (var c = 0; c < 4; c++) cyl(X + 5 + c * 2, 0, Z + 5.6, 0.35, 6, hex('#f5f6fa'), 10, false);
      self.spots.bank = [X + 8, 0, Z + 7];
      building(X - 18, Z - 2, 7, 5, 6, hex('#ffffff'), 0, hex('#55efc4', 0.6), hex('#00b894'));
      box(X - 18, 5.4, Z + 1.1, 2.4, 0.7, 0.2, hex('#00b894', 1), 0, false); box(X - 18, 5.05, Z + 1.1, 0.7, 1.4, 0.2, hex('#00b894', 1), 0, false);
      self.spots.clinic = [X - 18, 0, Z + 2.5];
      // firewall gate (big glowing arch)
      box(X + 20, 0, Z + 20, 1.2, 8, 1.2, hex('#ff793f')); box(X + 28, 0, Z + 20, 1.2, 8, 1.2, hex('#ff793f'));
      box(X + 24, 8, Z + 20, 9.2, 1.2, 1.2, hex('#ff793f', 0.6), 0, false);
      self.anim.push({ kind: 'firewall', x: X + 24, y: 0, z: Z + 20 });
      self.spots.firewall = [X + 24, 0, Z + 23];
      self.spots.agent = [X + 2, 0, Z + 12]; self.spots.cipherwall = [X + 14, 0, Z - 6];
      lamp(X - 4, Z + 4, hex('#ff4dd2', 1)); lamp(X + 12, Z + 18, hex('#00d2d3', 1)); lamp(X - 12, Z + 22, hex('#54a0ff', 1));
    })(80, -44);

    // ---- Justice Square (80, 52) ----
    (function (X, Z) {
      // courthouse with columns and steps
      box(X, 0, Z - 12, 22, 1, 12, hex('#dfe6e9')); box(X, 1, Z - 14, 20, 8, 8, hex('#f5f6fa'));
      for (var c = 0; c < 8; c++) cyl(X - 8.4 + c * 2.4, 1, Z - 8.6, 0.5, 7, hex('#ffffff'), 12, true);
      B.add(P.cyl(4, 0, 1, true), M4.trs(X, 10.5, Z - 12, Math.PI / 4, 30, 3, 14), hex('#dcd6f7'));
      self.addCol(X - 11, X + 11, Z - 19, Z - 5, 9.6, 9);
      box(X, 9, Z - 12, 22, 0.6, 12, hex('#c8a2ff', 0.2), 0, false);
      self.spots.court = [X, 1, Z - 5];
      // statue of the scales
      cyl(X, 0, Z + 4, 1.6, 2, hex('#b2bec3')); cyl(X, 2, Z + 4, 0.2, 4, hex('#feca57', 0.4), 8, false);
      box(X, 6, Z + 4, 4, 0.2, 0.2, hex('#feca57', 0.4), 0, false); cyl(X - 2, 4.8, Z + 4, 0.8, 0.2, hex('#feca57', 0.4), 12, false); cyl(X + 2, 5.2, Z + 4, 0.8, 0.2, hex('#feca57', 0.4), 12, false);
      // recycling centre
      building(X + 18, Z + 14, 9, 5, 7, hex('#55efc4'), 0, hex('#fff', 0.5), hex('#00b894'));
      ['#0984e3', '#00b894', '#fdcb6e'].forEach(function (cc, i) { box(X + 13 + i * 2.2, 0, Z + 19, 1.6, 1.8, 1.6, hex(cc)); });
      self.spots.recycle = [X + 16, 0, Z + 21];
      // archive / library of law
      building(X - 18, Z + 14, 8, 6, 7, hex('#d1ccc0'), 0, hex('#ffeaa7', 0.6), hex('#84817a'));
      self.spots.archive = [X - 18, 0, Z + 18.5];
      self.spots.judge = [X - 4, 1, Z - 6]; self.spots.office = [X - 20, 0, Z - 2];
      building(X - 22, Z - 8, 6, 9, 6, hex('#a4b0be'), 0, hex('#dff9fb', 0.6));
      for (var t = 0; t < 6; t++) tree(X - 12 + t * 5, Z + 26, 0.9);
      bench(X - 4, Z + 10, 0); bench(X + 4, Z + 10, 0);
    })(80, 52);

    // ---- Code Campus (0, 88) ----
    (function (X, Z) {
      building(X - 14, Z - 2, 10, 9, 10, hex('#e8d5b7'), 0, hex('#fff3b0', 0.6), hex('#b33939'));
      building(X + 14, Z - 2, 10, 7, 10, hex('#e8d5b7'), 0, hex('#fff3b0', 0.6), hex('#b33939'));
      self.spots.library = [X - 14, 0, Z + 3.5]; self.spots.lab = [X + 14, 0, Z + 3.5];
      // giant { } sculpture
      [-1, 1].forEach(function (sd) {
        box(X + sd * 3, 0, Z + 10, 0.8, 6, 0.8, hex('#54a0ff', 0.6), 0, true);
        box(X + sd * 2.2, 0, Z + 10, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false); box(X + sd * 2.2, 5.2, Z + 10, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false);
        box(X + sd * 3.8, 2.6, Z + 10, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false);
      });
      // clock tower
      box(X, 0, Z - 14, 5, 16, 5, hex('#d1ccc0')); cyl(X, 16, Z - 14, 3, 3, hex('#b33939'), 4, true, 0);
      cyl(X, 11, Z - 11.4, 1.6, 0.2, hex('#ffffff', 0.7), 20, false);
      self.spots.coach = [X + 4, 0, Z + 4]; self.spots.sortyard = [X - 4, 0, Z + 18]; self.spots.testlab = [X + 14, 0, Z + 16];
      // sorting yard: 8 pillars of different heights
      [5, 2, 7, 1, 8, 3, 6, 4].forEach(function (h, i) { box(X - 12 + i * 1.6, 0, Z + 22, 1.2, h * 0.6, 1.2, hex('#54a0ff', 0.25)); });
      for (var t = 0; t < 8; t++) tree(X - 22 + t * 6, Z + 28, 1);
      lamp(X - 6, Z - 6); lamp(X + 6, Z - 6); lamp(X, Z + 26);
    })(0, 88);

    // ---- Glitch Tower (0, 150) ----
    (function (X, Z) {
      box(X, 0, Z, 8, 40, 8, hex('#1e1b24')); windows(X, 0, Z, 8, 40, 8, 0, hex('#ff3b3b', 1));
      box(X, 40, Z, 12, 1, 12, hex('#ff3b3b', 0.5));
      // spiral parkour platforms up the tower
      for (var s = 0; s < 26; s++) {
        var a = s * 0.55, rr = 8.5, px = X + Math.sin(a) * rr, pz = Z + Math.cos(a) * rr, py = 1.1 + s * 1.5;
        box(px, py, pz, 3, 0.5, 3, hex(s % 2 ? '#ff3b3b' : '#a29bfe', 0.35), 0, true);
      }
      self.spots.towerBase = [X, 0, Z + 9]; self.spots.towerTop = [X, 41, Z];
      self.addCol(X - 6, X + 6, Z - 6, Z + 6, 41, 40);
    })(0, 150);

    // ---- countryside: trees, rocks, rooftop parkour ----
    for (var tr = 0; tr < 170; tr++) {
      var ang = rand() * Math.PI * 2, rad = 14 + rand() * (ISLAND_R - 18), tx = Math.sin(ang) * rad, tz = Math.cos(ang) * rad;
      if (self.districtAt(tx, tz) || Math.abs(Math.hypot(tx, tz) - ring) < 5) continue;
      var onRoad = DISTRICTS.some(function (d) { if (d.id === 'plaza') return false; var L = Math.hypot(d.x, d.z), ux = d.x / L, uz = d.z / L, proj = tx * ux + tz * uz; if (proj < 0 || proj > L) return false; return Math.abs(-tx * uz + tz * ux) < 5; });
      if (onRoad) continue;
      if (rand() < 0.8) tree(tx, tz, 0.8 + rand() * 0.6); else box(tx, 0, tz, 1.5 + rand() * 2, 0.8 + rand(), 1.5 + rand() * 2, hex('#95a5a6'), rand() * 3, true);
    }
    // jump pads (bounce): [x, y, z, power]
    [[-8, 0, -9, 26], [8, 9, -15, 18], [-100, 0, 78, 33], [-80, 0, -56, 25], [-91, 8.35, -54, 24], [20, 0, -89, 27], [-59.5, 0, -28, 22], [56.5, 0, 66, 22], [-11, 9.35, 84, 26], [21, 0, 3, 20],
      [99.5, 0, -50, 34], [92, 18.35, -58, 28], [-66, 0, 54, 22], [8, 0, -76, 22], [92, 0, 60, 22], [8, 0, 93, 24],
      [-20, 0, 92, 26], [24, 0, -26, 20], [-40, 0, 10, 20], [66, 0, 40, 26]].forEach(function (p) {
      B.add(P.cyl(20), M4.trs(p[0], p[1] + 0.12, p[2], 0, 2.6, 0.24, 2.6), hex('#ff9ff3', 0.9));
      B.add(P.torus(20, 0.1), M4.trs(p[0], p[1] + 0.26, p[2], 0, 2.8, 2.8, 2.8), hex('#ffffff', 1));
      self.pads.push({ x: p[0], y: p[1] + 0.24, z: p[2], r: 1.4, power: p[3] });
    });
    // rooftop beacons (side quest "Rooftop Runner")
    [['Academy dome', 0, 13.5, -16], ['Lighthouse lamp', -104, 16, 78], ['Factory chimney', -95, 16, -56], ['Cloud building', 20, 10.35, -96], ['Neon spire', 80, 28.35, -62]].forEach(function (b, i) {
      self.beacons.push({ id: 'b' + i, name: b[0], x: b[1], y: b[2], z: b[3] });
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
      var y = p[1], x = p[0], z = p[2], best = 0;
      self.colliders.forEach(function (c) { if (x > c.x0 - 0.3 && x < c.x1 + 0.3 && z > c.z0 - 0.3 && z < c.z1 + 0.3 && c.top <= y + 0.6 && c.top > best) best = c.top; });
      for (var k = 0; k < 4; k++) self.colliders.forEach(function (c) { if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && best + 1 > c.bottom && best < c.top) best = c.top; });
      self.packets.push({ id: 'p' + i, x: x, y: best + 1.1, z: z });
    });

    this.mesh = R.upload(B);
    this.tris = B.count / 3;
  };

  // ---- physics query used by the player ----
  World.prototype.collide = function (o, r, h) {   // o: {x,y,z,vy, onGround}
    o.onGround = false;
    var floor = -50, d = Math.hypot(o.x, o.z), dt = Math.hypot(o.x, o.z - 150);
    var onIsland = d < ISLAND_R + 2, onTowerIsland = dt < 25, onBridge = Math.abs(o.x) < 3.6 && o.z > 107 && o.z < 129;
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
    if (o.y <= floor) { o.y = floor; if (o.vy < 0) o.vy = 0; o.onGround = true; }
    o.floor = floor;
    // keep in the sea's shallows
    if (!onIsland && !onTowerIsland && !onBridge && o.y < -0.5) o.inWater = true; else o.inWater = false;
  };

  BC.World = World; BC.DISTRICTS = DISTRICTS; BC.ISLAND_R = ISLAND_R;
})();
