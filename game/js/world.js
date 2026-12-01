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
  var SPREAD = 1.75, ISLAND_R = 770, RING = 99999, KS = 1;
  // ---- the real surroundings, traced from Google Maps satellite imagery (game/js/site.js, made by tools/sat_build.py) ----
  // The floor plans' "up" (-z) is true bearing 310 deg, so the River Erne runs down the east side, Castle Lane and the
  // Eisenhower Playing Fields lie to the north (up to Portora Castle and the lock), and Portora Gates are on Lough Shore Road to the south.
  var SITE = BC.SITE, WG = (function () { var b = atob(SITE.water), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; })();
  function waterDist(x, z) {   // + metres-ish (units) to the nearest water, - inside the water
    var fx = (x + SITE.ext) / SITE.cell - 0.5, fz = (z + SITE.ext) / SITE.cell - 0.5, i = Math.floor(fx), j = Math.floor(fz), n = SITE.n;
    if (fx < -40 || fz < -40 || fx > n + 40 || fz > n + 40) return 200;
    i = Math.max(0, Math.min(n - 2, i)); j = Math.max(0, Math.min(n - 2, j));   // beyond the surveyed square the river carries straight on to the edge
    var tx = Math.max(0, Math.min(1, fx - i)), tz = Math.max(0, Math.min(1, fz - j)), v = function (a, b) { return (WG[b * n + a] - 128) * 2; };
    return (v(i, j) * (1 - tx) + v(i + 1, j) * tx) * (1 - tz) + (v(i, j + 1) * (1 - tx) + v(i + 1, j + 1) * tx) * tz;
  }
  function UV(x, z) { return [(x - z) * 0.7071, (x + z) * 0.7071]; }
  function shoreU(v) { return 1e9; }   // (legacy) the water is now the satellite map: use waterDist / inLough
  function inLough(x, z) { return waterDist(x, z) < 0; }
  function outOfBounds(x, z) { return Math.abs(x) > 790 || Math.abs(z) > 790; }   // the Eisenhower fields reach almost 780 m south
  // ---- Portora Hill (heights from Google Earth: school ~71 m, west lawn ~58 m, playing fields ~53 m, river ~45 m) ----
  var FH_PLAN = 5.4, F = SITE.feat, TOWER_XZ = F.castle, HILL = 22, WATER_Y = -HILL - 3, PLAT = [-184, 140, -100, 36], TERR = [];
  // tarmac car parks from the architects' site renders: in front of Portora House, the main car park in front of the west block, the east car park beyond the east range
  // hard surfaces from the architects' Proposed Site Plan 04: the forecourt along Portora House, the parking strip beside the west road,
  // the east car park and the bays off the east road, and the visitor-entrance forecourt   // [x0,z0,x1,z1]
  var PAVE = [[-64, -5.6, 30, 4], [-100, -72, -90, -2], [56, -112, 80, -84], [40, -66, 53, -38], [-77, -7, -49, 22]];
  function vhash(i, j) { var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, z) { var i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
    var a = vhash(i, j), b = vhash(i + 1, j), c = vhash(i, j + 1), e = vhash(i + 1, j + 1); return (a + (b - a) * fx + (c - a) * fz + (a - b - c + e) * fx * fz) * 2 - 1; }
  function sm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function rectOut(x, z, r) { var dx = Math.max(r[0] - x, 0, x - r[1]), dz = Math.max(r[2] - z, 0, z - r[3]); return Math.hypot(dx, dz); }
  function orOut(x, z, t) { var dx = x - t[0], dz = z - t[1], c = Math.cos(t[4]), s = Math.sin(t[4]), u = Math.abs(dx * c - dz * s) - t[2], v = Math.abs(dx * s + dz * c) - t[3]; return Math.hypot(Math.max(u, 0), Math.max(v, 0)); }
  function hAt(x, z) {
    var dw = waterDist(x, z);
    if (dw <= 0) return WATER_Y - 3 + Math.max(-4, dw * 0.15);   // river bed
    // Portora Hill is a drumlin: a long, smooth, rounded whaleback about 22 m above the lough (lough ~46 m OD, school ~68 m OD),
    // gentle (about 8-13 degrees) on its flanks; gentle natural undulation on the slopes, none on the level school site
    var d = rectOut(x, z, PLAT), u = d / 150, h = -HILL * (u >= 1 ? 1 : u * u * (3 - 2 * u) * 0.85 + 0.15 * Math.pow(u, 0.7) * u);
    h += vnoise(x * 0.018, z * 0.018) * 2.2 * sm(d / 60) + vnoise(x * 0.06 + 7.3, z * 0.06 - 3.1) * 0.5 * sm(d / 40);
    h = Math.max(h, WATER_Y + 2.5);
    for (var i = 0; i < TERR.length; i++) { var t = TERR[i], w = 1 - sm(orOut(x, z, t) / 14); if (w > 0) h += (t[5] - h) * w; }
    var bank = 1 - (1 - sm(dw / 34)) * sm(d / 12); return WATER_Y + 0.7 + (h - WATER_Y - 0.7) * bank;   // wooded banks run down to the river
  }
  function groundAt(x, z) { return inLough(x, z) ? WATER_Y : BC.SCHOOL.inBase(x, z) ? -6 : hAt(x, z); }
  var ROAD = SITE.a46, LANE = SITE.castleLane;
  // the front drive, traced from the architects' Proposed Site Plan 04 (and as in the consultation video): from Portora Gates the
  // drive climbs west then north to the point of the front lawn; there it splits round the teardrop lawn: the west side up past
  // Steele Hall to the road along the front of Portora House, the east side up to the east end of the house and on past the east range
  var GDRIVE = [[-31.5, 239.2], [-27.2, 219], [-28.8, 188.6], [-46.3, 168.4], [-61.7, 149.7], [-72.8, 131.7], [-76, 113.6], [-68.7, 91.9], [-67.5, 88]];
  // the front drive (architects' consultation video): a one-way teardrop loop round the front lawn, its point at the top of the drive,
  // the straight west side up past Steele Hall, along the front of Portora House, and the curved east side back down
  var LOOP = [[-67.5, 88], [-72.3, 55.3], [-77.1, 36.1], [-78.7, 19.2], [-78.7, 11.3], [-37.3, 8.6], [-0.2, 5.4], [30.1, 8.5], [17.3, 25.5], [-1.7, 41.5], [-29.3, 61.7], [-53.2, 76.6], [-67.5, 88]];
  var LOOPX = [[[-78.7, 11.3], [-83, 2.7], [-80, -6]], [[30.1, 8.5], [29.1, -2.6], [35.4, -17.2]]];   // on to the west forecourt, and north past the east range
  // the Eisenhower Playing Fields (between Lough Shore Road and Castle Lane): oriented along the field
  var FLD = (function () { var p = F.field, cx = (p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, cz = (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4;
    var ax = (p[2][0] + p[3][0]) / 2 - (p[0][0] + p[1][0]) / 2, az = (p[2][1] + p[3][1]) / 2 - (p[0][1] + p[1][1]) / 2, L = Math.hypot(ax, az);
    var wdt = Math.hypot((p[1][0] + p[2][0]) / 2 - (p[0][0] + p[3][0]) / 2, (p[1][1] + p[2][1]) / 2 - (p[0][1] + p[3][1]) / 2);
    return { cx: cx, cz: cz, ux: ax / L, uz: az / L, L: L, W: wdt, ang: Math.atan2(ax / L, az / L) }; })();
  TERR.push([FLD.cx, FLD.cz, FLD.W / 2, FLD.L / 2, FLD.ang, -HILL]);
  // the astroturf pitch (63 x 97 m) and the five tennis courts beside the north wing, from the site plan (centre, half-sizes, frame angle)
  var HOCKEY = [61.2, -244.7, 31.6, 48.7, -0.34], TENNIS = [43, -163.9, 44, 24.3, -0.411];
  TERR.push([HOCKEY[0], HOCKEY[1], HOCKEY[2] + 4, HOCKEY[3] + 4, HOCKEY[4], -12]);
  TERR.push([TENNIS[0], TENNIS[1], TENNIS[2] + 3, TENNIS[3] + 3, TENNIS[4], -5.4]);
  TERR.push([-54, -160, 18, 18, 0, -5.4]);   // the bus turning circle
  TERR.push([124, -130, 16, 18, 0, 0]);   // the east car park is level with the school
  TERR.push([-100, -238, 30, 28, 0, -5.4]);
  // the new build sits a storey below Portora House (plans: PH/Steele Hall Level 00 = new Level 01): its ground floor and the lower
  // courtyard at -5.4 (+71.2 m), the upper courtyard at -2.7 (+73.0 m), the visitor court level with Portora House
  TERR.push([-3, -96, 84, 59, 0, -5.4]);
  TERR.push([-17, -64, 21, 25, 0, -2.7]);
  TERR.push([-64, -27, 5, 12, 0, 0]);   // beside Steele Hall, round the top of the sunken stair to its basement: ground level (plans)
  TERR.push([-43.3, -20, 7.5, 15.5, 0, 0]);   // bus drop-off and sports access loop (render 'Bus drop off & sports access')
  var BOAT = (function () { var bx = F.boat[0], bz = F.boat[1], e = 3, gx = waterDist(bx + e, bz) - waterDist(bx - e, bz), gz = waterDist(bx, bz + e) - waterDist(bx, bz - e), l = Math.hypot(gx, gz) || 1;
    var nx = -gx / l, nz = -gz / l, k = 0; while (k++ < 80 && waterDist(bx, bz) > 12) { bx += nx; bz += nz; } return [bx, bz, Math.atan2(-nz, nx)]; })();   // on the bank, facing the water
  TERR.push([BOAT[0], BOAT[1], 16, 16, 0, WATER_Y + 0.9]);
  TERR.push([TOWER_XZ[0], TOWER_XZ[1], 18, 18, 0, WATER_Y + 2.5]);   // the castle above the old ford
  TERR.push([F.gates[0], F.gates[1], 14, 10, 0, -HILL - 0.5]);   // Portora Gates on Lough Shore Road
  var PDRIVE = (function () {   // pupils' entrance (site plan): off Lough Shore Road, a hairpin up the hill, then down to the bus turning circle
    var best = null, bd = 1e9; ROAD.forEach(function (p) { var d = Math.hypot(p[0] + 102, p[1] + 320); if (d < bd) { bd = d; best = p; } });
    return [best, [-102.2, -320], [-73.1, -305.1], [-61.2, -330], [-47.3, -356.7], [-33.1, -381.5], [-21.1, -392.9], [-10.2, -391.6], [-4.9, -377.7], [-16, -356.2], [-25.1, -336.4], [-28.7, -312], [-30.4, -287.1], [-34.6, -258.4], [-40, -236.1], [-45.2, -212.8], [-47.9, -194.2], [-51.1, -175], [-54, -173]]; })();
  // the west road (site plan): from the turning circle down the west side of the halls, past the parking strip, to the front
  var WROAD = [[-62, -150], [-74, -138], [-86, -126], [-89, -112], [-87, -96], [-86, -80], [-86, -40], [-86, -4], [-82, 8], [-78.7, 11.3]];
  // the east road (site plan): on from the east end of Portora House, round the east car park
  var EROAD = [[35.4, -17.2], [42, -32], [50, -50], [56, -68], [62, -80], [70, -84], [80, -88]];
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
    // things standing on the ground reach down into it (bottom -5), except over the basements, where the space below is real
    if (bottom == null || (bottom === 0 && !BC.SCHOOL.inBase((x0 + x1) / 2, (z0 + z1) / 2, 0.6))) bottom = bottom || -5;
    if (this._lift) { var ly = this._lift((x0 + x1) / 2, (z0 + z1) / 2); bottom += ly; top += ly; }
    var c = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), top: top, bottom: bottom, tag: tag || '' };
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
    // semicircular window heads: a half disc (glass) and a half ring (frame), radius 0.5 in the xy plane, both faces
    var FONT = { A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
      E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
      H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'], I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
      K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
      M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
      O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
      R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'], S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
      T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'], U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
      V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'], Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'] };
    var HALF = (function () {
      function mk(r0) { var o = { p: [], n: [] }, N = 20, F = [0, 0, 1], Bk = [0, 0, -1];
        for (var i = 0; i < N; i++) { var a0 = i / N * Math.PI, a1 = (i + 1) / N * Math.PI, o0 = [Math.cos(a0) * 0.5, Math.sin(a0) * 0.5, 0], o1 = [Math.cos(a1) * 0.5, Math.sin(a1) * 0.5, 0], i0 = [Math.cos(a0) * r0, Math.sin(a0) * r0, 0], i1 = [Math.cos(a1) * r0, Math.sin(a1) * r0, 0];
          o.p.push(i0, o0, o1, i0, o1, i1, i0, o1, o0, i0, i1, o1); o.n.push(F, F, F, F, F, F, Bk, Bk, Bk, Bk, Bk, Bk); }
        return o; }
      return { disc: mk(0), ring: mk(0.4) };
    })();
    // everything built off the school plateau sits on the hillside (or floats on the lough)
    var anchor = null, _bAdd = B.add;
    function liftAt(x, z) { return anchor !== null ? anchor : Math.max(hAt(x, z), WATER_Y); }
    B.add = function (p, m, c, mt) { var y = liftAt(m[12], m[14]); if (y) { m = m.slice(); m[13] += y; } return _bAdd.call(B, p, m, c, mt); };
    self._lift = liftAt;
    function withMat(m, fn) { var o = B.mat; B.mat = m; fn(); B.mat = o; }
    // game-only objects (story props, the Glitch's castle, scaffold platforms) go in their own mesh so tour mode can leave them out
    var PB = new BC.Builder(), _pAdd = PB.add;
    PB.add = function (p, m, c, mt) { var y = liftAt(m[12], m[14]); if (y) { m = m.slice(); m[13] += y; } return _pAdd.call(PB, p, m, c, mt); };
    function props(fn) { var o = B; B = PB; PB.mat = o.mat; fn(); o.mat = PB.mat; B = o; }
    function desat(c, k) { var g = (c[0] + c[1] + c[2]) / 3; return [c[0] + (g - c[0]) * k, c[1] + (g - c[1]) * k, c[2] + (g - c[2]) * k, c[3] || 0]; }
    // doorways stay clear: while a room is being furnished, nothing is placed within 1.8 m of either face of a door (KEEP is in the block's own frame)
    var KEEP = [], FURN = 0, TW = [];
    function blocksDoor(x, y, z, w, d) {
      for (var i = 0; i < KEEP.length; i++) { var k = KEEP[i]; if (y < k.y - 0.1 || y > k.y + 2.4) continue;
        var ax0 = k.v ? k.c - 2.2 : k.a0, ax1 = k.v ? k.c + 2.2 : k.a1, az0 = k.v ? k.a0 : k.c - 2.2, az1 = k.v ? k.a1 : k.c + 2.2;
        if (x + w / 2 > ax0 && x - w / 2 < ax1 && z + d / 2 > az0 && z - d / 2 < az1) return true; }
      for (var t = 0; t < TW.length; t++) { var q = TW[t]; if (y < q[4] - 0.1 || y > q[4] + 3) continue; if (x + w / 2 > q[0] - 0.1 && x - w / 2 < q[2] + 0.1 && z + d / 2 > q[1] - 0.1 && z - d / 2 < q[3] + 0.1) return true; }
      return false;
    }
    function box(x, y, z, w, h, d, col, ry, solid, tag) {
      if (FURN && window.BC_NOFURN) return;
      if (FURN && (KEEP.length || TW.length) && h < 3.2 && blocksDoor(x, y, z, Math.max(w, d), Math.max(w, d))) return;
      B.add(P.box(), M4.trs(x, y + h / 2, z, ry || 0, w, h, d), col);
      if (solid !== false) {
        if (!ry || Math.abs(Math.sin(ry * 2)) < 0.01) {
          var sw = (ry && Math.abs(Math.sin(ry)) > 0.7) ? d : w, sd = (ry && Math.abs(Math.sin(ry)) > 0.7) ? w : d;
          self.addCol(x - sw / 2, x + sw / 2, z - sd / 2, z + sd / 2, y + h, y, tag);
        } else {   // turned at an odd angle (desks and benches in the angled wing): an oriented collider, not a big square
          var fr = self._fr, q = fr ? fr.tp(x, z) : [x, z];
          self.addColRot(q[0], q[1], w / 2, d / 2, (ry || 0) + (fr ? fr.ang : 0), y + h, y, tag);
        }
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
      if (rand() < 0.1) { withMat(MT.bark, function () { cyl(x, 0, z, 0.22 * s, 2 * s, hex('#5a3d26'), 5, false); }); withMat(MT.leaf, function () { B.add(P.cone(7), M4.trs(x, 1.6 * s, z, 0, 2.8 * s, 3.6 * s, 2.8 * s), shade(hex('#2c5e3a'), 0.95)); }); return; }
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
      BC.SCHOOL.foot.forEach(function (f) { var r = f[2] + f[3], ca = Math.cos(f[4]), sa = Math.sin(f[4]); for (var x = Math.floor((f[0] - r) / 4); x <= Math.floor((f[0] + r) / 4); x++) for (var z = Math.floor((f[1] - r) / 4); z <= Math.floor((f[1] + r) / 4); z++) { var dx = x * 4 + 2 - f[0], dz = z * 4 + 2 - f[1]; if (Math.abs(dx * ca - dz * sa) < f[2] + 2.5 && Math.abs(dx * sa + dz * ca) < f[3] + 2.5) COV[x + ',' + z] = 1; } });
      PAVE.forEach(function (r) { if (r[4]) return; for (var x = Math.floor(r[0] / 4); x < Math.ceil(r[2] / 4); x++) for (var z = Math.floor(r[1] / 4); z < Math.ceil(r[3] / 4); z++) COV[x + ',' + z] = 1; });
      function covered(x, z) { return COV[Math.floor(x / 4) + ',' + Math.floor(z / 4)]; }
      function nrm(x, z) { var e = 1.5, dx = (hAt(x + e, z) - hAt(x - e, z)) / (2 * e), dz = (hAt(x, z + e) - hAt(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz); return [-dx / l, 1 / l, -dz / l]; }
      for (var gx = -800; gx < 800; gx += STEP) for (var gz = -800; gz < 800; gz += STEP) {
        var c = [[gx, gz], [gx, gz + STEP], [gx + STEP, gz + STEP], [gx + STEP, gz]], hs = c.map(function (q) { return hAt(q[0], q[1]); });
        var lo = Math.min.apply(null, hs); if (lo < WATER_Y - 3.5 && Math.max.apply(null, hs) < WATER_Y - 0.6) continue;   // deep under the lough
        var nearB = BC.SCHOOL.inBase(gx + STEP / 2, gz + STEP / 2, STEP * 0.75);
        if (nearB) {   // round the basements: 1 m cells, so the hillside runs right up to the walls (no gaps down to the water)
          for (var si = 0; si < STEP; si++) for (var sj = 0; sj < STEP; sj++) {
            var x0 = gx + si, z0 = gz + sj; if (BC.SCHOOL.inBase(x0 + 0.5, z0 + 0.5, 0.05)) continue;
            var cc = [[x0, z0], [x0, z0 + 1], [x0 + 1, z0 + 1], [x0 + 1, z0]], vv = cc.map(function (q) { return [q[0], hAt(q[0], q[1]), q[1]]; }), nn = cc.map(function (q) { return nrm(q[0], q[1]); });
            grass.p.push(vv[0], vv[1], vv[2], vv[0], vv[2], vv[3]); grass.n.push(nn[0], nn[1], nn[2], nn[0], nn[2], nn[3]);
          }
          continue;
        }
        var inside = covered(gx + 2, gz + 2) && covered(gx + 6, gz + 2) && covered(gx + 2, gz + 6) && covered(gx + 6, gz + 6);
        if (inside) hs = hs.map(function (h) { return h - 0.5; });
        var tgt = inside ? under : waterDist(gx + STEP / 2, gz + STEP / 2) < 7 ? sand : grass, v = c.map(function (q, i) { return [q[0], hs[i], q[1]]; }), n = c.map(function (q) { return nrm(q[0], q[1]); });
        tgt.p.push(v[0], v[1], v[2], v[0], v[2], v[3]); tgt.n.push(n[0], n[1], n[2], n[0], n[2], n[3]);
      }
      anchor = 0; B.add(grass, M4.ident(), hex('#557f3c'), MT.grass); B.add(sand, M4.ident(), hex('#b9ab86'), MT.sand); B.add(under, M4.ident(), hex('#8d9196'), MT.concrete); anchor = null;
    })();
    var road = hex('#4a4e56');
    // the height of the hill mesh itself (8 m quads, two triangles each): roads sit on this, so the mesh never pokes through them
    function meshH(x, z) {
      var gx = Math.floor(x / 8) * 8, gz = Math.floor(z / 8) * 8, u = (x - gx) / 8, w = (z - gz) / 8;
      var h0 = hAt(gx, gz), h1 = hAt(gx, gz + 8), h2 = hAt(gx + 8, gz + 8), h3 = hAt(gx + 8, gz);
      return w >= u ? h0 + u * (h2 - h1) + w * (h1 - h0) : h0 + u * (h3 - h0) + w * (h2 - h3);
    }
    self.meshH = meshH;
    // a strip of road draped over the hillside
    function ribbon(x0, z0, x1, z1, w, col, mat, ext0, ext1) {
      var dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, px = -uz * w / 2, pz = ux * w / 2, R0 = { p: [], n: [] }, up = [0, 1, 0];
      x0 -= ux * (ext0 || 0); z0 -= uz * (ext0 || 0); L += (ext0 || 0) + (ext1 || 0);
      function v(t, sd) { var x = x0 + ux * t + px * sd, z = z0 + uz * t + pz * sd; return [x, Math.max(meshH(x, z), hAt(x, z), WATER_Y) + 0.15, z]; }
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
    roadLine(ROAD, 8, true); roadLine(LANE, 5, false); roadLine(PDRIVE, 6, false); roadLine(WROAD, 6.5, false); roadLine(EROAD, 6.5, false);

    // ---- building helpers: a pitched slate roof and a school block ----
    function roof(x, y, z, w, d, alongX, col, pitch, gcol) {
      var th = pitch || 0.55, ry = alongX ? 0 : Math.PI / 2, L = alongX ? w : d, D = alongX ? d : w, hd = D / 2 + 0.5, rise = hd * Math.tan(th), slab = hd / Math.cos(th);
      withMat(MT.slate, function () {
        [-1, 1].forEach(function (sd) {
          var ox = alongX ? 0 : sd * hd / 2, oz = alongX ? sd * hd / 2 : 0;
          B.add(P.box(), M4.trs(x + ox, y + rise / 2, z + oz, ry, L + 0.6, 0.3, slab, sd * th), col);
        });
      });
      withMat(MT.render, function () {   // gable ends
        for (var k = 0; k < 4; k++) { var f = 1 - (k + 0.5) / 4, gw = D * f, gy = y + rise * k / 4;
          [-1, 1].forEach(function (e) { var gx = alongX ? x + e * (L / 2) : x, gz = alongX ? z : z + e * (L / 2); B.add(P.box(), M4.trs(gx, gy + rise / 8, gz, ry, 0.3, rise / 4, gw), gcol || [0.86, 0.83, 0.76, 0]); }); }
      });
      return y + rise;
    }
    // a Georgian hipped slate roof; ridge along the longer side
    function hipRoof(x, y, z, w, d, col, pitch) {
      var th = pitch || 0.5, W = w + 1, D = d + 1, along = W >= D, L = along ? W : D, S = along ? D : W, rise = S / 2 * Math.tan(th);
      withMat(MT.slate, function () { B.add(P.hip(S / 2 / L), M4.trs(x, y, z, along ? 0 : Math.PI / 2, L, rise, S), col); });
      return y + rise;
    }
    // a sash window on a wall face: (px,pz) on the face, (nx,nz) the outward normal
    var sashGlass = hex('#2b3a48'), sashFrame = hex('#fbf8f0');
    function sash(px, py, pz, nx, nz, ww, wh, panes) {
      var ry = nz !== 0 ? 0 : Math.PI / 2, o = function (t) { t += WALL_T / 2; return [px + nx * t, pz + nz * t]; }, p;
      p = o(0.05); B.add(P.box(), M4.trs(p[0], py - 0.12, p[1], ry, ww + 0.36, wh + 0.3, 0.08), sashFrame, MT.plaster);
      p = o(0.17); B.add(P.box(), M4.trs(p[0], py, p[1], ry, ww, wh, 0.06), sashGlass, MT.glass);
      p = o(0.24); B.add(P.box(), M4.trs(p[0], py, p[1], ry, 0.09, wh, 0.05), sashFrame, MT.plaster);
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
    function furnish() { FURN++; try { return furnish0.apply(null, arguments); } finally { FURN--; } }
    function furnish0(type, x0, x1, z0, z1, y, facing, inset) {   // fitted out to the room's size; a clear aisle is always left round the walls (doorways)
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, i, k;
      inset = inset === undefined ? 0.4 : inset;   // how far x0..z1 sit inside the walls: wall-mounted things go on the wall faces
      var wx0 = x0 - inset + 0.17, wx1 = x1 + inset - 0.17, wz0 = z0 - inset + 0.17, wz1 = z1 + inset - 0.17;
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
      function poster(px, pz, ry, i2) { B.add(P.box(), M4.trs(px, y + 2, pz, ry, 0.9, 1.2, 0.03), hex(['#ff6b81', '#feca57', '#48dbfb', '#1dd1a1', '#a29bfe'][Math.abs(i2) % 5], 0.1), MT.paint); }
      var frontZ = wz0 + 0.05;   // the board wall (N), fixed to its face
      if (type === 'class' || type === 'ict' || type === 'lab') {
        board(cx, frontZ, 0, Math.min(4.5, w * 0.5));
        box(x0 + 1.6, y, z0 + 2.2, 1.8, 0.76, 0.9, WOOD, 0, true); chair(x0 + 1.6, z0 + 1.4, Math.PI); if (type !== 'lab') pc(x0 + 1.6, z0 + 2.3, Math.PI, true);   // teacher's desk
        for (i = 0; i < 3; i++) poster(wx0 + 0.02, z0 + 3 + i * (d - 5) / 2, Math.PI / 2, i + Math.round(cx));
        if (type === 'lab') {   // fixed benches with sinks and gas taps, stools, fume cupboard
          var nb = Math.max(1, Math.floor((d - 5) / 3)), bl = Math.min(w - 3, 6.5);
          for (i = 0; i < nb; i++) { var bz = z0 + 4.4 + i * (d - 5.8) / Math.max(1, nb - 1);
            withMat(MT.concrete, function () { box(cx, y, bz, bl, 0.95, 1.3, hex('#34495e'), 0, true); }); box(cx, y + 0.95, bz, bl + 0.1, 0.06, 1.4, hex('#1e272e'), 0, false);
            box(cx, y + 0.95, bz, 0.5, 0.05, 0.4, hex('#b2bec3'), 0, false); cyl(cx, y + 1, bz - 0.3, 0.04, 0.5, hex('#bdc3c7'), 6, false);   // sink and tap
            for (k = 0; k < 4; k++) { var sx = cx - bl / 2 + 0.8 + k * (bl - 1.6) / 3; cyl(sx, y, bz + 1.0, 0.22, 0.75, hex('#e67e22'), 8, false); cyl(sx, y, bz - 1.0, 0.22, 0.75, hex('#e67e22'), 8, false); cyl(sx, y + 0.95, bz, 0.03, 0.25, hex('#f39c12'), 6, false); }
          }
          box(x1 - 1.1, y, z1 - 2.2, 1.6, 2.3, 1.2, hex('#ecf0f1'), 0, true); box(x1 - 1.1, y + 1.2, z1 - 2.79, 1.4, 0.9, 0.04, hex('#9ec5ff', 0.4), 0, false);   // fume cupboard
          box(wx1 - 0.03, y + 1.9, z0 + 2, 0.04, 1, 1.5, hex('#ffffff', 0.15), 0, false);   // periodic table
        } else {
          var pr2 = Math.max(1, Math.floor((d - 5) / 2.4)), pc2 = Math.max(1, Math.floor((w - 2.6) / 3.0));
          for (i = 0; i < pr2; i++) for (k = 0; k < pc2; k++) {
            var px = x0 + 1.8 + k * (w - 3.6) / Math.max(1, pc2 - 1), pz = z0 + 4.4 + i * (d - 5.6) / Math.max(1, pr2 - 1);
            if (pc2 === 1) px = cx;
            box(px, y, pz, 2.2, 0.76, 0.8, type === 'ict' ? hex('#ecf0f1') : TOP, 0, true);   // double desk
            [-0.55, 0.55].forEach(function (o) { chair(px + o, pz + 0.75, 0); if (type === 'ict') { pc(px + o, pz - 0.15, Math.PI, true); box(px + o, y, pz - 0.2, 0.25, 0.5, 0.5, hex('#2d3436'), 0, false); } });
          }
          if (type === 'ict') { box(wx1 - 0.5, y, z0 + 2, 1, 2.2, 0.9, hex('#1e272e'), 0, true); for (k = 0; k < 6; k++) box(wx1 - 1.01, y + 0.3 + k * 0.3, z0 + 2, 0.02, 0.06, 0.5, hex(k % 2 ? '#1dd1a1' : '#54a0ff', 1), 0, false);   // network cabinet
            box(x1 - 0.8, y, z1 - 1.8, 1.1, 1.1, 0.8, hex('#dfe6e9'), 0, true); }   // printer
          else { withMat(MT.wood, function () { box(wx1 - 1.2, y, wz1 - 0.25, 1.8, 1.8, 0.5, WOOD, 0, true); }); }   // bookcase in the back corner (clear of doorways)
        }
      } else if (type === 'changing') {   // benches with coat pegs round the walls, lockers, a mirror
        withMat(MT.wood, function () {
          box(cx, y, wz0 + 0.25, w - 1, 0.45, 0.5, WOOD, 0, true); box(cx, y, wz1 - 0.25, w - 1, 0.45, 0.5, WOOD, 0, true);
          for (i = 0; i < Math.floor(w - 1); i++) { box(x0 + 1 + i, y + 1.6, wz0 + 0.12, 0.08, 0.08, 0.25, LEG, 0, false); box(x0 + 1 + i, y + 1.6, wz1 - 0.12, 0.08, 0.08, 0.25, LEG, 0, false); box(x0 + 0.5 + i, y + 1.5, wz0 + 0.02, 1, 0.12, 0.04, WOOD, 0, false); box(x0 + 0.5 + i, y + 1.5, wz1 - 0.02, 1, 0.12, 0.04, WOOD, 0, false); }
        });
        for (i = 0; i < Math.max(1, Math.floor((d - 2) / 0.9)); i++) box(wx1 - 0.3, y, z0 + 1.2 + i * 0.9, 0.6, 1.9, 0.85, hex(i % 2 ? '#2e86de' : '#2874a6'), 0, true);
        box(wx0 + 0.02, y + 1.2, cz, 0.04, 1.2, Math.min(3, d - 2), hex('#dfe9ff', 0.6), 0, false);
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
        for (i = 0; i < 4; i++) poster(wx0 + 0.02, z0 + 2 + i * (d - 4) / 3, Math.PI / 2, i);
      } else if (type === 'library') {
        for (i = 0; i < Math.max(2, Math.floor((w - 2) / 2.8)); i++) { var lx = x0 + 1.5 + i * 2.8; withMat(MT.wood, function () { box(lx, y, wz0 + 0.25, 2.4, 2.4, 0.5, WOOD, 0, true); }); for (k = 0; k < 4; k++) box(lx, y + 0.3 + k * 0.55, wz0 + 0.53, 2.2, 0.42, 0.05, hex(['#c0392b', '#2980b9', '#27ae60', '#f39c12'][(i + k) % 4]), 0, false); }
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
        box(cx, y + 1.8, wz0 + 0.03, Math.min(6, w - 4), 1.4, 0.06, hex('#d35400', 0.05), 0, false);   // tool wall
      } else if (type === 'dining') {
        for (i = 0; i < Math.max(1, Math.floor((w - 4) / 4)); i++) for (k = 0; k < Math.max(1, Math.floor((d - 6) / 3.2)); k++) { var dx2 = x0 + 3 + i * 4, dz2 = z0 + 4.5 + k * 3.2; box(dx2, y, dz2, 3, 0.76, 1.3, TOP, 0, true); for (var s2 = -1; s2 <= 1; s2 += 2) for (var q2 = -1; q2 <= 1; q2 += 2) cyl(dx2 + q2 * 0.9, y, dz2 + s2 * 1, 0.22, 0.48, CHAIR, 8, false); }
        box(cx, y, z0 + 1.2, w - 3, 1.05, 1, hex('#b2bec3'), 0, true); box(cx, y + 1.05, z0 + 1.2, w - 3, 0.6, 0.06, hex('#dfe6e9', 0.3), 0, false);   // servery with sneeze screen
      } else if (type === 'assembly') {
        box(cx, y, z0 + 2.4, w - 2, 1, 3.8, WOOD, 0, true); box(cx, y + 1, wz0 + 0.1, w - 4, 4, 0.15, hex('#8e1b1b', 0.05), 0, false); box(cx + 2.5, y + 1, z0 + 3, 0.8, 1.2, 0.6, WOOD, 0, true);   // stage, curtains, lectern
        box(cx, y + 3, wz0 + 0.2, Math.min(8, w - 6), 3, 0.05, hex('#f7f9fb', 0.2), 0, false);   // screen
        for (i = 0; i < Math.max(1, Math.floor((d - 8) / 1.6)); i++) for (k = 0; k < Math.max(1, Math.floor((w - 4) / 1.1)); k++) { if (k === Math.floor((w - 4) / 2.2)) continue; chair(x0 + 2 + k * 1.1, z0 + 6.5 + i * 1.6, Math.PI); }
      } else if (type === 'sports') {
        B.add(P.box(), M4.trs(cx, y + 0.06, cz, 0, w - 2, 0.02, d - 2), hex('#c8a26b'), MT.wood);
        [[w - 4, 0.12, 0], [0.12, d - 4, 0]].forEach(function (q) { B.add(P.box(), M4.trs(cx, y + 0.08, cz, 0, q[0], 0.01, q[1]), hex('#ffffff'), MT.paint); });
        B.add(P.box(), M4.trs(cx, y + 0.08, cz, 0, w - 4, 0.01, 0.12), hex('#e74c3c'), MT.paint); B.add(P.torus(32, 0.04), M4.trs(cx, y + 0.08, cz, 0, 5, 1, 5), hex('#ffffff'), MT.paint);
        [-1, 1].forEach(function (e) { var hz = cz + e * (d / 2 - 1.2); box(cx, y, hz, 0.25, 3.2, 0.25, hex('#2d3436'), 0, false); box(cx, y + 3.2, hz - e * 0.5, 1.6, 1, 0.08, hex('#ffffff'), 0, false); B.add(P.torus(16, 0.05), M4.trs(cx, y + 3.05, hz - e * 1.0, 0, 0.9, 1, 0.9), hex('#e67e22'), MT.metal); });
        for (i = 0; i < 6; i++) box(wx0 + 0.08, y, z0 + 2 + i * 0.5, 0.1, 3, 0.1, WOOD, 0, false);   // wall bars
        box(x1 - 2, y, cz, 2, 0.3, 3, hex('#2e86de'), 0, false);   // mats
      } else if (type === 'office') {
        [[-0.25, 0], [0.25, 0]].forEach(function (q) { var ox = cx + q[0] * w; box(ox, y, cz, 1.6, 0.76, 0.8, WOOD, 0, true); pc(ox, cz - 0.1, Math.PI, true); chair(ox, cz + 0.8, 0); });
        withMat(MT.metal, function () { box(wx0 + 0.9, y, wz1 - 0.3, 0.6, 1.3, 0.6, hex('#95a5a6'), 0, true); box(wx0 + 1.6, y, wz1 - 0.3, 0.6, 1.3, 0.6, hex('#95a5a6'), 0, true); });   // filing cabinets
        cyl(x1 - 0.8, y, z1 - 0.8, 0.3, 0.5, hex('#b9770e'), 10, false); ball(x1 - 0.8, y + 1, z1 - 0.8, 0.55, hex('#27ae60'), 0.6);   // plant
      } else if (type === 'foyer') {
        box(cx, y, cz - d / 4, Math.min(5, w - 2), 1.1, 1, WOOD, 0, true); box(cx, y + 1.1, cz - d / 4, Math.min(5.2, w - 1.8), 0.06, 1.2, hex('#ffffff'), 0, false); pc(cx - 1, cz - d / 4 - 0.1, Math.PI, true);   // reception desk
        [[-w / 3, 1.2], [w / 3, 1.2]].forEach(function (q) { box(cx + q[0], y, cz + q[1], 2.4, 0.45, 0.9, hex('#1e3a5f'), 0, true); box(cx + q[0], y + 0.45, cz + q[1] + 0.38, 2.4, 0.5, 0.15, hex('#1e3a5f'), 0, false); });   // sofas
        box(cx, y + 2.6, wz0 + 0.03, 2.4, 1.4, 0.06, hex('#0b2b4c', 0.3), 0, false);   // welcome screen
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
            furnish(r[3], rx0 + 0.3, rx1 - 0.3, rz0 + 0.3, rz1 - 0.3, y, facing, 0.3);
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
      var _fr = self._fr; self._fr = { tp: tp, ang: ang };
      try { fn(); } finally { B.add = _add; self.addCol = _addCol; self._fr = _fr; }
      Object.keys(ROOMS).forEach(function (k) { if (k0.indexOf(k) >= 0) return; var p = tp(ROOMS[k][0], ROOMS[k][2]); ROOMS[k] = [p[0], ROOMS[k][1], p[1]]; });
      for (var i = nl; i < self.lamps.length; i++) { var p = tp(self.lamps[i][0], self.lamps[i][1]); self.lamps[i][0] = p[0]; self.lamps[i][1] = p[1]; }
      for (var j = nb; j < self.beacons.length; j++) { var q = tp(self.beacons[j].x, self.beacons[j].z); self.beacons[j].x = q[0]; self.beacons[j].z = q[1]; }
      return tp;
    }
    function canopy(x, z, w, d, h) {
      B.mat = MT.metal; var nx = Math.max(2, Math.round(w / 6)), nz = Math.max(2, Math.round(d / 6));
      for (var i = 0; i < nx; i++) for (var k = 0; k < nz; k++) { if (i > 0 && i < nx - 1 && k > 0 && k < nz - 1) continue; cyl(x - w / 2 + 0.3 + i * (w - 0.6) / (nx - 1), 0, z - d / 2 + 0.3 + k * (d - 0.6) / (nz - 1), 0.14, h, hex('#9a6b43'), 8, false); }
      box(x, h, z, w + 0.4, 0.3, d + 0.4, hex('#2f2f33'), 0, false); B.mat = 0;   // dark steel roof on timber posts (video)
    }
    // ======== the school, built from the hand-drawn layout in game/js/school.js (Isherwood + Ellis plans) ========
    anchor = 0;   // built at its own levels, not lifted onto the hill
    var SCH = BC.SCHOOL, SFH = SCH.FH, FOOT = SCH.foot, ROOFS = [];
    var LINING = hex('#eceae4'), SKIRT = hex('#4a4f55'), DFRAME = hex('#c9b79c'), DOORC = hex('#b8936a');
    var EXTC = { ph: hex('#a19d93'), new: hex('#6e4c39'), newUp: hex('#c4b49c'), sh: hex('#eeebe3') }, INW = hex('#f1f2f4'), WFRAME = { ph: hex('#f4f1ea'), new: hex('#3b4048'), sh: hex('#f4f1ea') }, GLASS = hex('#2b3a48');
    // floor finishes as in a new school: carpet tiles in teaching rooms and offices, safety vinyl in labs, art, kitchens and changing rooms, polished vinyl corridors, timber halls
    var FLOORK = { corr: '#c9ccce', open: '#cfc9bd', stair: '#c9c3b6', wc: '#cdd5da' };
    var TYPEC = { changing: '#b9c3c9', lab: '#c5c9cc', ict: '#5c6676', class: '#6a7482', art: '#bcc1c4', library: '#7a6e64', workshop: '#9da2a6', office: '#717880', foyer: '#d3cdc1', sports: '#c8a26b', dining: '#c9ccc8', music: '#7a6668', assembly: '#a77d53', none: '#c9ccce' };
    var TYPEM = { ict: MT.carpet, class: MT.carpet, library: MT.carpet, office: MT.carpet, music: MT.carpet, assembly: MT.wood, sports: MT.wood, foyer: MT.paving };
    self.corridors = []; self.corrLines = [];
    function stairs(r, y, h, opt) {
      opt = opt || {};   // a switchback stair filling the stair core: flight away from the entrance side, half landing, flight back
      var xa = Math.min(r[0], r[2]), xb = Math.max(r[0], r[2]), za = Math.min(r[1], r[3]), zb = Math.max(r[1], r[3]), dir = r[5] || 'S';
      var alongX = dir === 'W' || dir === 'E', Lr = alongX ? xb - xa : zb - za, Wd = alongX ? zb - za : xb - xa;
      var n = 8, rise = h / (2 * n), land = Math.min(2.4, Lr * 0.3), run = (Lr - land) / n, fw = Wd / 2, SC = hex('#c9c3b6'), RC = hex('#7f8c8d');
      function P2(u, v) { if (dir === 'W') return [xa + u, za + v]; if (dir === 'E') return [xb - u, za + v]; if (dir === 'N') return [xa + v, za + u]; return [xa + v, zb - u]; }
      function blk(u0, u1, v0, v1, yb, yt, col, solid) { var p0 = P2(u0, v0), p1 = P2(u1, v1); box((p0[0] + p1[0]) / 2, yb, (p0[1] + p1[1]) / 2, Math.abs(p1[0] - p0[0]), yt - yb, Math.abs(p1[1] - p0[1]), col, 0, solid); }
      withMat(MT.concrete, function () {
        for (var i = 0; i < n; i++) blk(i * run, (i + 1) * run, 0, fw, y, y + (i + 1) * rise, SC, true);
        blk(n * run, Lr, 0, Wd, y, y + h / 2, SC, true);
        for (var k = 0; k < n; k++) blk((n - 1 - k) * run, (n - k) * run, fw, Wd, opt.hollow ? y + h / 2 + (k + 1) * rise - 0.45 : y, y + h / 2 + (k + 1) * rise, SC, true);   // (floating steps when a stair continues below)
      });
      withMat(MT.metal, function () {
        blk(0, n * run, fw - 0.06, fw + 0.06, y + h / 2, y + h / 2 + 1.0, RC, false);   // balustrade between the flights
        if (!opt.under) blk(0, 0.12, 0, fw, y + h, y + h + 1.1, RC, true);              // guard rail on the floor above, over the first flight
        blk(0.12, Lr, -0.06, 0.06, y + h, y + h + 1.1, RC, true); blk(0.12, Lr, Wd - 0.06, Wd + 0.06, y + h, y + h + 1.1, RC, true); blk(Lr - 0.12, Lr, 0, Wd, y + h, y + h + 1.1, RC, true);
      });
    }
    function buildPart(p) { KEEP = []; TW = [];
      var G = 0.5, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      p.levels.forEach(function (L) { L.rects.forEach(function (r) { x0 = Math.min(x0, r[0], r[2]); x1 = Math.max(x1, r[0], r[2]); z0 = Math.min(z0, r[1], r[3]); z1 = Math.max(z1, r[1], r[3]); }); });
      x0 = Math.floor(x0) - 1; z0 = Math.floor(z0) - 1; x1 = Math.ceil(x1) + 1; z1 = Math.ceil(z1) + 1;
      var nx = Math.ceil((x1 - x0) / G), nz = Math.ceil((z1 - z0) / G), TOP = new Float32Array(nx * nz).fill(-1e9);
      function tallAt(x, z) { var t = p.tall || []; for (var i = 0; i < t.length; i++) if (x > t[i][0] && x < t[i][2] && z > t[i][1] && z < t[i][3]) return t[i][4]; return 0; }
      function cover(mask, f) {
        var used = new Uint8Array(nx * nz);
        for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
          if (used[j * nx + i] || !mask(i, j)) continue;
          var i1 = i; while (i1 < nx && !used[j * nx + i1] && mask(i1, j)) i1++;
          var j1 = j + 1, ok = true; while (j1 < nz && ok) { for (var q = i; q < i1; q++) if (used[j1 * nx + q] || !mask(q, j1)) { ok = false; break; } if (ok) j1++; }
          for (var jj = j; jj < j1; jj++) for (var q2 = i; q2 < i1; q2++) used[jj * nx + q2] = 1;
          f(x0 + i * G, z0 + j * G, x0 + i1 * G, z0 + j1 * G);
        }
      }
      var hasBase = p.levels.some(function (L) { return L.y < 0; });
      function sameStair(L2, r) { return L2 && L2.rects.some(function (q) { return q[4] === 'stair' && q[0] === r[0] && q[1] === r[1] && q[2] === r[2] && q[3] === r[3]; }); }
      p.levels.forEach(function (L, li) {
        var below = p.levels[li - 1], above = p.levels[li + 1];
        var R = L.rects, y = L.y, h = L.h, lab = new Int16Array(nx * nz).fill(-1), XW = L.xw;   // XW: the walls exactly as drawn (tools/exact_walls.py)
        R.forEach(function (r, k) {
          var a0 = Math.round((Math.min(r[0], r[2]) - x0) / G), a1 = Math.round((Math.max(r[0], r[2]) - x0) / G), b0 = Math.round((Math.min(r[1], r[3]) - z0) / G), b1 = Math.round((Math.max(r[1], r[3]) - z0) / G);
          for (var j = b0; j < b1; j++) for (var i = a0; i < a1; i++) lab[j * nx + i] = k;
        });
        function K(k) { return k < 0 ? 'out' : R[k][4]; }
        var CIRC = { corr: 1, open: 1, void: 1, stair: 1 };
        function needWall(a, b) {
          if (XW || a === b) return false; var ka = K(a), kb = K(b);
          if (L.walls && a >= 0 && b >= 0) return false;   // inside the building the walls are traced from the drawings (below)
          if (a >= 0 && b >= 0 && R[a][4] !== 'stair' && R[a][5] && R[a][5] === R[b][5]) return false;   // pieces of one room (from the plans)
          if (CIRC[ka] && CIRC[kb]) return false;
          if ((ka === 'open' && !R[a][5] && kb === 'out') || (kb === 'open' && !R[b][5] && ka === 'out')) return false;   // porticoes
          return true;
        }
        // wall runs along the grid lines between differing spaces
        var runs = [], i, j, cur, a, b, key;
        for (i = 1; i < nx; i++) { cur = null; for (j = 0; j <= nz; j++) {
          a = j < nz ? lab[j * nx + i - 1] : -2; b = j < nz ? lab[j * nx + i] : -2; key = (j < nz && needWall(a, b)) ? a + ',' + b : null;
          if (cur && cur.key !== key) { cur.t1 = j; runs.push(cur); cur = null; }
          if (key && !cur) cur = { key: key, a: a, b: b, v: true, c: x0 + i * G, t0: j };
        } }
        for (j = 1; j < nz; j++) { cur = null; for (i = 0; i <= nx; i++) {
          a = i < nx ? lab[(j - 1) * nx + i] : -2; b = i < nx ? lab[j * nx + i] : -2; key = (i < nx && needWall(a, b)) ? a + ',' + b : null;
          if (cur && cur.key !== key) { cur.t1 = i; runs.push(cur); cur = null; }
          if (key && !cur) cur = { key: key, a: a, b: b, v: false, c: z0 + j * G, t0: i };
        } }
        runs.forEach(function (w) { var o = w.v ? z0 : x0; w.s0 = o + w.t0 * G; w.s1 = o + w.t1 * G; w.L = w.s1 - w.s0; w.gaps = []; w.ext = w.a < 0 || w.b < 0; });
        // one doorway per room: into a corridor if it has one, otherwise a neighbouring room
        R.forEach(function (r, k) {
          if (r[4] !== 'room' && r[4] !== 'wc') return;
          var best = null, bs = 0;
          runs.forEach(function (w) {
            if ((w.a !== k && w.b !== k) || w.L < 2.6) return; var ko = K(w.a === k ? w.b : w.a);
            var sc = (ko === 'corr' || ko === 'open') ? 100 + w.L : (ko === 'room' && r[4] === 'room') ? 10 + w.L : 0;
            if (sc > bs) { bs = sc; best = w; }
          });
          if (best) { var m = (best.s0 + best.s1) / 2; best.gaps.push([m - 1.05, m + 1.05]); }
        });
        (L.doors || []).forEach(function (d) {   // the doorways drawn on the plans (entrances, double doors)
          runs.forEach(function (w) {
            var along = w.v ? d[1] : d[0], across = w.v ? d[0] : d[1];
            if (Math.abs(across - w.c) < 0.8 && along > w.s0 - 0.5 && along < w.s1 + 0.5) w.gaps.push([along - d[2] / 2, along + d[2] / 2]);
          });
        });
        var hereTall = y === (p.tallY !== undefined ? p.tallY : 0);
        var EXTM = { ph: MT.ashlar, new: MT.brick, sh: MT.render }, doorPts = [];
        runs.forEach(function (w) {
          B.mat = w.ext ? (EXTM[p.style] || MT.plaster) : MT.plaster;
          var th = w.ext ? 0.5 : 0.3, col = w.ext ? (p.style === 'new' && y >= -0.1 ? EXTC.newUp : EXTC[p.style]) : INW, mid = (w.s0 + w.s1) / 2, hh = h;
          if (hereTall) { var px = w.v ? w.c : mid, pz = w.v ? mid : w.c, t1 = tallAt(px + (w.v ? 0.6 : 0), pz + (w.v ? 0 : 0.6)), t2 = tallAt(px - (w.v ? 0.6 : 0), pz - (w.v ? 0 : 0.6)); if (t1 || t2) hh = Math.max(t1, t2); }
          var gaps = w.gaps.sort(function (g1, g2) { return g1[0] - g2[0]; }), t = w.s0;
          // a wall running up through the floor above (tall halls) still needs the doorways of that floor
          var upG = [];
          if (hh > h + 0.1 && above && above.doors) above.doors.forEach(function (d) { var across = w.v ? d[0] : d[1], along = w.v ? d[1] : d[0]; if (Math.abs(across - w.c) < 0.8 && along > w.s0 - 0.5 && along < w.s1 + 0.5) upG.push([along - d[2] / 2, along + d[2] / 2, y + h, y + h + 3.6]); });
          // real window openings in the outside walls (you can see in and out), storey by storey
          var wins = [], outS = w.a < 0 ? -1 : 1, ww = p.style === 'new' ? 1.9 : 1.4, wh = 2.6;
          if (w.ext && y >= 0 && !(p.style === 'ph' && !w.v && w.c > SCH.PH.FZ - 5)) {
            var sp = p.style === 'new' ? 3.2 : 3.4, nwin = Math.floor((w.L - 1.6) / sp);
            for (var q = 0; q < nwin; q++) {
              var tq = w.s0 + (w.L - nwin * sp) / 2 + (q + 0.5) * sp, bl = false;
              gaps.forEach(function (g) { if (tq > g[0] - 1.3 && tq < g[1] + 1.3) bl = true; });
              upG.forEach(function (g) { if (tq > g[0] - 1.3 && tq < g[1] + 1.3) bl = true; });
              if (bl) continue;
              for (var ly = y; ly + 4 <= y + hh + 0.01; ly += SFH) { wins.push([tq, ly + 1.2]); upG.push([tq - ww / 2, tq + ww / 2, ly + 1.2, ly + 1.2 + wh]); }
            }
          }
          function seg(sa, sb, ya, yb) { if (sb - sa < 0.05 || yb - ya < 0.05) return;
            for (var u = 0; u < upG.length; u++) { var u0 = upG[u][0], u1 = upG[u][1], y0 = upG[u][2], y1 = upG[u][3];
              if (sb > u0 + 0.01 && sa < u1 - 0.01 && yb > y0 + 0.01 && ya < y1 - 0.01) { var ma = Math.max(sa, u0), mb = Math.min(sb, u1);
                seg(sa, ma, ya, yb); seg(mb, sb, ya, yb); seg(ma, mb, ya, Math.min(yb, y0)); seg(ma, mb, Math.max(ya, y1), yb); return; } }
            var m = (sa + sb) / 2, len = sb - sa;
            if (w.v) box(w.c, ya, m, th, yb - ya, len, col, 0, true); else box(m, ya, w.c, len, yb - ya, th, col, 0, true);
            var sm = B.mat;
            if (w.ext) { B.mat = MT.plaster; var lc = w.c - outS * (th / 2 + 0.02); if (w.v) box(lc, ya, m, 0.04, yb - ya, len, LINING, 0, false); else box(m, ya, lc, len, yb - ya, 0.04, LINING, 0, false); }   // painted plaster inside the outside walls
            if (Math.abs(ya - y) < 0.01) { B.mat = MT.paint; var st = th + (w.ext ? 0.14 : 0.06); if (w.v) box(w.c, ya, m, st, 0.14, len, SKIRT, 0, false); else box(m, ya, w.c, len, 0.14, st, SKIRT, 0, false); }
            B.mat = sm; }
          gaps.forEach(function (g) { var ga = Math.max(t, g[0]), gb = Math.min(w.s1, g[1]); if (gb <= ga) return; seg(t, ga, y, y + hh); seg(ga, gb, y + 3.6, y + hh); t = gb;
            doorPts.push(w.v ? [w.c, (ga + gb) / 2] : [(ga + gb) / 2, w.c]);
            KEEP.push({ v: w.v, c: w.c, a0: ga - 0.35, a1: gb + 0.35, y: y });
            self.openL.push({ p: p, v: w.v, c: w.c, m: (ga + gb) / 2, gw: gb - ga, y: y, ext: !!w.ext });
            // door frame (architrave all round) and a door standing open against the reveal; a glazed panel over it
            var gw = gb - ga, fd = th + 0.12, sm = B.mat; B.mat = MT.wood;
            function fb(a, yy, hgt, along) { if (w.v) box(w.c, yy, a, fd, hgt, along, DFRAME, 0, false); else box(a, yy, w.c, along, hgt, fd, DFRAME, 0, false); }
            fb(ga + 0.05, y, 3.6, 0.1); fb(gb - 0.05, y, 3.6, 0.1); fb((ga + gb) / 2, y + 2.7, 0.1, gw);
            if (gw < 4.2) { var dl = Math.min(gw - 0.2, 1.6), side = (Math.round(ga * 3 + w.c) % 2) ? 1 : -1, hx2 = ga + 0.12, off = side * (th / 2 + dl / 2);
              var nL = gw - 0.12 > 2.2 ? 2 : 1, LL = (gw - 0.12) / nL;   // working doors: leaves hinged on the jambs, drawn and swung by the game (BC.World.doors)
              for (var lf = 0; lf < nL; lf++) { var hA = lf ? gb - 0.06 : ga + 0.06, sg = lf ? -1 : 1;
                self.doorL.push({ p: p, h: w.v ? [w.c, hA] : [hA, w.c], c: w.v ? [0, sg] : [sg, 0], o: w.v ? [side, 0] : [0, side], y: y + 0.02, L: LL, col: (p.id === 'nb0' && !w.v && Math.abs(w.c + 39) < 0.3 && y === 0 && hA > -42 && hA < -37) ? hex('#33475a') : DOORC }); }
              B.mat = MT.glass; if (w.v) box(w.c, y + 2.8, (ga + gb) / 2, 0.06, 0.75, gw - 0.2, GLASS, 0, false); else box((ga + gb) / 2, y + 2.8, w.c, gw - 0.2, 0.75, 0.06, GLASS, 0, false); }
            B.mat = sm; });
          seg(t, w.s1, y, y + hh);
          // glazing in each opening: pane on the wall's centre line, frame, mullion, outer and inner sills
          var FC = WFRAME[p.style];
          wins.forEach(function (wq) {
            var tq = wq[0], yb = wq[1], c0 = w.c, so = w.c + outS * (th / 2 + 0.1), si = w.c - outS * (th / 2 + 0.06);
            function bx(a, b, yy, hgt, dep, alongW, col2) { if (w.v) box(a, yy, b, dep, hgt, alongW, col2, 0, false); else box(b, yy, a, alongW, hgt, dep, col2, 0, false); }
            B.mat = MT.glass; bx(c0, tq, yb, wh, 0.05, ww, GLASS);
            B.mat = MT.metal;
            bx(c0, tq, yb, 0.1, 0.14, ww, FC); bx(c0, tq, yb + wh - 0.1, 0.1, 0.14, ww, FC);
            bx(c0, tq - ww / 2 + 0.05, yb, wh, 0.14, 0.1, FC); bx(c0, tq + ww / 2 - 0.05, yb, wh, 0.14, 0.1, FC); bx(c0, tq, yb, wh, 0.12, 0.07, FC);
            B.mat = MT.concrete; bx(so, tq, yb - 0.12, 0.12, 0.2, ww + 0.3, hex('#d6d0c4')); bx(si, tq, yb - 0.05, 0.05, 0.12, ww + 0.1, hex('#f1f2f4'));
            if (p.style === 'sh') {   // Steele Hall's windows are round-headed (render)
              var ac = w.c + outS * (th / 2 + 0.03);
              B.add(HALF.disc, M4.trs(w.v ? ac : tq, yb + wh - 0.02, w.v ? tq : ac, w.v ? Math.PI / 2 : 0, ww, ww, 1), GLASS, MT.glass);   // the round head over the window
              B.add(HALF.ring, M4.trs(w.v ? ac + outS * 0.01 : tq, yb + wh - 0.02, w.v ? tq : ac + outS * 0.01, w.v ? Math.PI / 2 : 0, ww + 0.28, ww + 0.28, 1), FC, MT.paint);
            }
            B.mat = w.ext ? (EXTM[p.style] || MT.plaster) : MT.plaster;
          });
        });
        B.mat = 0;
        // ---- the walls exactly as the architects drew them: every wall body of the colour plans (hatched partitions, masonry, the
        //      outside walls with their brick or cladding face out and plaster in), door openings wherever the drawing has none,
        //      glazing where it draws glass ----
        if (XW) {
          var XM = EXTM[p.style] || MT.plaster, XC = p.style === 'new' && y >= -0.1 ? EXTC.newUp : EXTC[p.style];
          var hgt = function (cx, cz) { if (!hereTall) return h; var t = tallAt(cx, cz) || Math.max(tallAt(cx + 0.7, cz), tallAt(cx - 0.7, cz), tallAt(cx, cz + 0.7), tallAt(cx, cz - 0.7)); return t || h; };
          XW.forEach(function (r) {
            var xa = r[0], za = r[1], xb = r[2], zb = r[3], f = r[4], cx = (xa + xb) / 2, cz = (za + zb) / 2, hh = hgt(cx, cz);
            B.mat = f ? XM : MT.plaster; box(cx, y, cz, xb - xa, hh, zb - za, f ? XC : INW, 0, true);
            if (f) { B.mat = MT.plaster;   // the inside face is plastered
              if (f === 1) box(xb + 0.012, y, cz, 0.02, hh, zb - za, LINING, 0, false); else if (f === 2) box(xa - 0.012, y, cz, 0.02, hh, zb - za, LINING, 0, false);
              else if (f === 3) box(cx, y, zb + 0.012, xb - xa, hh, 0.02, LINING, 0, false); else box(cx, y, za - 0.012, xb - xa, hh, 0.02, LINING, 0, false); }
            TW.push([xa, za, xb, zb, y]);
          });
          (L.xg || []).forEach(function (r) {   // glazing: frame rails, glass to 3.4 m, a panel over it to the ceiling
            var xa = r[0], za = r[1], xb = r[2], zb = r[3], cx = (xa + xb) / 2, cz = (za + zb) / 2, w = xb - xa, d = zb - za, hh = hgt(cx, cz), FC = WFRAME[p.style];
            B.mat = MT.metal; box(cx, y, cz, w, 0.12, d, FC, 0, false); box(cx, y + 3.3, cz, w, 0.12, d, FC, 0, false);
            B.mat = MT.glass; box(cx, y + 0.12, cz, w < d ? Math.min(w, 0.06) : w, 3.18, w < d ? d : Math.min(d, 0.06), GLASS, 0, false);
            B.mat = MT.plaster; if (hh > 3.45) box(cx, y + 3.42, cz, w, hh - 3.42, d, INW, 0, false);
            self.addCol(xa, xb, za, zb, y + hh, y);
            TW.push([xa, za, xb, zb, y]);
          });
          B.mat = 0;
        }
        // ---- interior walls traced from the architects' drawings (tools/walls_gen.py): built where the drawing has them, door gaps
        //      where the drawing has them; doorways defined in the plan data (entrances, the open foyer) cut through them ----
        (L.walls || []).forEach(function (w) {
          var vert = (w[3] - w[1]) > (w[2] - w[0]), t0 = vert ? w[1] : w[0], t1 = vert ? w[3] : w[2], c = vert ? (w[0] + w[2]) / 2 : (w[1] + w[3]) / 2, th = Math.max(0.15, vert ? w[2] - w[0] : w[3] - w[1]);
          var pieces = [[t0, t1]];
          (L.doors || []).forEach(function (d) { var along = vert ? d[1] : d[0], across = vert ? d[0] : d[1]; if (Math.abs(across - c) > 0.5) return;
            pieces = pieces.reduce(function (acc, q) { var g0 = along - d[2] / 2, g1 = along + d[2] / 2; if (g1 <= q[0] || g0 >= q[1]) { acc.push(q); return acc; } if (g0 > q[0]) acc.push([q[0], g0]); if (g1 < q[1]) acc.push([g1, q[1]]); return acc; }, []); });
          pieces.forEach(function (q) {
            if (q[1] - q[0] < 0.2) return;
            var m = (q[0] + q[1]) / 2, hh = h;
            if (hereTall) { var t1x = tallAt(vert ? c + 0.6 : m, vert ? m : c + 0.6), t2x = tallAt(vert ? c - 0.6 : m, vert ? m : c - 0.6); if (t1x || t2x) hh = Math.max(t1x, t2x); }
            B.mat = MT.plaster; box(vert ? c : m, y, vert ? m : c, vert ? th : q[1] - q[0], hh, vert ? q[1] - q[0] : th, INW, 0, true);
            TW.push([vert ? c - th / 2 : q[0], vert ? q[0] : c - th / 2, vert ? c + th / 2 : q[1], vert ? q[1] : c + th / 2, y]);
          });
        });
        if (L.walls || XW) (L.doors || []).forEach(function (d) { var e = d[2] / 2 + 0.35;   // the drawn doors through the traced walls stay clear too
          KEEP.push({ v: true, c: d[0], a0: d[1] - e, a1: d[1] + e, y: y }); KEEP.push({ v: false, c: d[1], a0: d[0] - e, a1: d[0] + e, y: y }); });
        (L.gaps || []).forEach(function (g) { var v = !!g[3], along = v ? g[1] : g[0]; KEEP.push({ v: v, c: v ? g[0] : g[1], a0: along - g[2] / 2 - 0.35, a1: along + g[2] / 2 + 0.35, y: y }); });
        B.mat = 0;
        // floors: one surface per space, coloured by its use; slabs (with ceilings below) on upper storeys; stairwells left open
        R.forEach(function (r, k) {
          if (r[4] === 'void' || (r[4] === 'stair' && sameStair(below, r))) return;   // stairwells stay open
          var col = hex(r[4] === 'room' ? (TYPEC[r[6]] || '#e4e0d8') : (FLOORK[r[4]] || '#d0cbc0')), fm = r[4] === 'room' ? (TYPEM[r[6]] || MT.tile) : MT.tile;
          cover(function (ci, cj) { return lab[cj * nx + ci] === k; }, function (ax, az, bx, bz) {
            if (y === 0 && !hasBase) B.add(P.box(), M4.trs((ax + bx) / 2, 0.03, (az + bz) / 2, 0, bx - ax, 0.06, bz - az), col, fm);
            else { var yt = y === 0 ? 0.04 : 0; B.add(P.box(), M4.trs((ax + bx) / 2, y - 0.16 + yt, (az + bz) / 2, 0, bx - ax, 0.32, bz - az), col, fm); self.addCol(ax, bx, az, bz, y, y - 0.32); }   // (ground-floor slabs over a basement sit a hair above the terrain)
          });
        });
        for (var c = 0; c < nx * nz; c++) if (lab[c] >= 0) { var ci = c % nx, cj = (c / nx) | 0, tl = hereTall ? tallAt(x0 + (ci + 0.5) * G, z0 + (cj + 0.5) * G) : 0; TOP[c] = Math.max(TOP[c], y + (tl || h)); }
        // corridor fit-out: lockers, notice boards, display cases, benches, bins, extinguishers, plants, exit signs - kept clear of every doorway
        function kindAt(px2, pz2) { var ci = Math.floor((px2 - x0) / G), cj = Math.floor((pz2 - z0) / G); if (ci < 0 || cj < 0 || ci >= nx || cj >= nz) return 'out'; var kk = lab[cj * nx + ci]; return kk >= 0 && R[kk] ? R[kk][4] : 'out'; }
        function corridorFit(xa, xb, za, zb, y, h) {
          var alongX = (xb - xa) >= (zb - za), L0 = alongX ? xa : za, L1 = alongX ? xb : zb, A0 = alongX ? za : xa, A1 = alongX ? zb : xb, wd = A1 - A0, seed = Math.abs(Math.round(xa * 13 + za * 7 + y));
          if (wd < 2.4) return;
          if (XW) { self.corrLines.push([alongX ? L0 + 1 : (A0 + A1) / 2, alongX ? (A0 + A1) / 2 : L0 + 1, alongX ? L1 - 1 : (A0 + A1) / 2, alongX ? (A0 + A1) / 2 : L1 - 1, y]); return; }   // (no invented fit-out against walls that are where the drawing puts them)
          self.corrLines.push([alongX ? L0 + 1 : (A0 + A1) / 2, alongX ? (A0 + A1) / 2 : L0 + 1, alongX ? L1 - 1 : (A0 + A1) / 2, alongX ? (A0 + A1) / 2 : L1 - 1, y]);
          function P3(t2, a2) { return alongX ? [t2, a2] : [a2, t2]; }
          function put(t2, a2, ww2, dd2, yy, hh2, col2, solid, mat) { var q = P3(t2, a2); B.mat = mat || 0; box(q[0], yy, q[1], alongX ? ww2 : dd2, hh2, alongX ? dd2 : ww2, col2, 0, solid); B.mat = 0; }
          [-1, 1].forEach(function (side) {
            var face = side < 0 ? A0 + 0.17 : A1 - 0.17, outside = side < 0 ? A0 - 0.6 : A1 + 0.6, n2 = 0;
            for (var t2 = L0 + 2.2; t2 < L1 - 2.2; t2 += 3.3, n2++) {
              var q0 = P3(t2, outside), k2 = kindAt(q0[0], q0[1]); if (k2 === 'corr' || k2 === 'open' || k2 === 'stair' || k2 === 'void') continue;   // no wall here
              var clear = true; doorPts.forEach(function (dp) { var q1 = P3(t2, face); if (Math.hypot(dp[0] - q1[0], dp[1] - q1[1]) < 2.4) clear = false; }); if (!clear) continue;
              var kind = (n2 + seed + (side > 0 ? 2 : 0)) % 7, inn = side < 0 ? 1 : -1;
              if (kind <= 2 && wd >= 3.2) {   // a bank of half-height lockers (fit under the windows)
                for (var lk = 0; lk < 4; lk++) put(t2 - 0.9 + lk * 0.6, face + inn * 0.24, 0.56, 0.45, y, 1.15, hex(['#2e86de', '#1f6fb2', '#2e86de', '#3c7fc0'][lk]), true, MT.metal);
                put(t2, face + inn * 0.24, 2.4, 0.47, y + 1.15, 0.04, hex('#2d3436'), false, MT.metal);
              } else if (kind === 3) {   // notice board with pinned sheets
                put(t2, face + inn * 0.03, 1.8, 0.04, y + 1.5, 1.1, hex('#b5835a'), false, MT.wood);
                for (var ps = 0; ps < 5; ps++) put(t2 - 0.65 + ps * 0.33, face + inn * 0.055, 0.26, 0.01, y + 1.62 + (ps % 2) * 0.42, 0.34, hex(['#ffffff', '#feca57', '#48dbfb', '#ff6b81', '#ffffff'][ps]), false);
              } else if (kind === 4 && wd >= 3.2) {   // trophy / work display cabinet
                put(t2, face + inn * 0.25, 1.6, 0.45, y, 0.9, hex('#6d5a4a'), true, MT.wood);
                put(t2, face + inn * 0.25, 1.6, 0.45, y + 0.9, 1.0, hex('#cfe8ff', 0.15), false, MT.glass);
                for (var tr2 = 0; tr2 < 3; tr2++) { var qq = P3(t2 - 0.5 + tr2 * 0.5, face + inn * 0.25); cyl(qq[0], y + 0.92, qq[1], 0.09, 0.3 + tr2 * 0.08, hex('#f1c40f', 0.2), 10, false); }
              } else if (kind === 5) {   // fire extinguisher and a recycling bin
                var qe = P3(t2 - 0.6, face + inn * 0.12); cyl(qe[0], y + 0.25, qe[1], 0.14, 0.62, hex('#c0392b'), 10, false); put(t2 - 0.6, face + inn * 0.02, 0.3, 0.02, y + 1.0, 0.3, hex('#c0392b'), false);
                put(t2 + 0.5, face + inn * 0.28, 0.5, 0.45, y, 0.85, hex(seed % 2 ? '#27ae60' : '#2d3436'), true, MT.metal);
              } else if (wd >= 3.6) {   // bench and a plant
                put(t2, face + inn * 0.3, 1.8, 0.5, y + 0.42, 0.08, hex('#a0764a'), true, MT.wood); put(t2 - 0.75, face + inn * 0.3, 0.08, 0.45, y, 0.42, hex('#2d3436'), false, MT.metal); put(t2 + 0.75, face + inn * 0.3, 0.08, 0.45, y, 0.42, hex('#2d3436'), false, MT.metal);
                var qp = P3(t2 + 1.4, face + inn * 0.35); cyl(qp[0], y, qp[1], 0.28, 0.5, hex('#ecf0f1'), 10, false); ball(qp[0], y + 0.95, qp[1], 0.45, hex('#2f7a3a'), 0.75);
              } else put(t2, face + inn * 0.02, 0.9, 0.02, y + 1.6, 1.2, hex(['#ff6b81', '#feca57', '#48dbfb', '#1dd1a1'][seed % 4], 0.08), false);   // poster
            }
          });
          [L0 + 0.4, L1 - 0.4].forEach(function (te) { var q = P3(te, (A0 + A1) / 2); box(q[0], y + 3.05, q[1], alongX ? 0.06 : 0.9, 0.3, alongX ? 0.9 : 0.06, hex('#1abc58', 0.9), 0, false); });   // EXIT signs
        }
        // stairs, rooms and corridors
        R.forEach(function (r) {
          var xa = Math.min(r[0], r[2]), xb = Math.max(r[0], r[2]), za = Math.min(r[1], r[3]), zb = Math.max(r[1], r[3]);
          if (r[4] === 'stair') stairs(r, y, h, { hollow: sameStair(below, r), under: sameStair(above, r) });
          if (r[4] === 'corr' && (xb - xa) * (zb - za) > 12) self.corridors.push([(xa + xb) / 2, y, (za + zb) / 2, p]);
          if (r[4] === 'corr' && Math.max(xb - xa, zb - za) > 8) { FURN++; corridorFit(xa, xb, za, zb, y, h); FURN--; }
          if (r[4] === 'wc' && !XW) { for (var s = xa + 1.2; s < xb - 1; s += 1.6) box(s, y, zb - 0.9, 0.08, 2.1, 1.6, hex('#9fb3c8'), 0, false); box((xa + xb) / 2, y, za + 0.5, xb - xa - 1.2, 0.85, 0.5, hex('#ffffff'), 0, false); }
          if (r[4] === 'room' || r[4] === 'corr' || r[4] === 'wc') {   // recessed LED ceiling panels on a grid
            var nxl = Math.max(1, Math.round((xb - xa) / 3.6)), nzl = Math.max(1, Math.round((zb - za) / 3.6)), ly2 = y + h - 0.37;
            for (var li2 = 0; li2 < nxl; li2++) for (var lj = 0; lj < nzl; lj++) box(xa + (li2 + 0.5) * (xb - xa) / nxl, ly2, za + (lj + 0.5) * (zb - za) / nzl, 1.0, 0.03, 1.0, hex('#f4f8ff', 0.85), 0, false);
          }
          if (r[4] === 'room' || (r[4] === 'open' && r[5])) {
            if (r[6] && !XW && Math.min(xb - xa, zb - za) > 4.2) furnish(r[6], xa + 1.4, xb - 1.4, za + 1.4, zb - 1.4, y, 'N', 1.4);
            if (r[5]) ROOMS[r[5]] = [(xa + xb) / 2, y, za + Math.min(2.4, (zb - za) / 2)];
          }
        });
      });
      // roof: a walkable flat roof over the top of every block (pitched roofs from the renders are added on top)
      var hs = {}, NBR = []; for (var c2 = 0; c2 < nx * nz; c2++) if (TOP[c2] > -1e8) hs[TOP[c2]] = 1;
      Object.keys(hs).forEach(function (hk) {
        var top = +hk;
        cover(function (ci, cj) { return Math.abs(TOP[cj * nx + ci] - top) < 0.01; }, function (ax, az, bx, bz) {
          var fa = p.frame[2], fwx = p.frame[0] + (ax + bx) / 2 * Math.cos(fa) + (az + bz) / 2 * Math.sin(fa), fwz = p.frame[1] - (ax + bx) / 2 * Math.sin(fa) + (az + bz) / 2 * Math.cos(fa);
          var flush = top < 0.01 && hAt(fwx, fwz) > top - 1.2, rt = flush ? top - 0.4 : top;   // a roof at ground level (under a porch or a terrace) finishes flush with it
          B.add(P.box(), M4.trs((ax + bx) / 2, rt + 0.2, (az + bz) / 2, 0, bx - ax + (flush ? 0 : 0.5), 0.4, bz - az + (flush ? 0 : 0.5)), flush ? hex('#9e9ca0') : p.style === 'new' ? hex('#4b4b4e') : hex('#5b6169'), flush ? MT.paving : MT.concrete);
          if (p.style === 'new' && !flush) NBR.push([ax, az, bx, bz, top]);
          self.addCol(ax - 0.25, bx + 0.25, az - 0.25, bz + 0.25, rt + 0.4, rt);
          var a = p.frame[2], ca = Math.cos(a), sa = Math.sin(a), lx = (ax + bx) / 2, lz = (az + bz) / 2;
          ROOFS.push([p.frame[0] + lx * ca + lz * sa, p.frame[1] - lx * sa + lz * ca, (bx - ax) / 2, (bz - az) / 2, a, rt + 0.4]);
        });
      });
      // the new build's roofscape (consultation video): the two teaching wings (the east range and the long north wing, both two
      // storeys) under charcoal pitched roofs with glazed monitor rooflights along the ridge; everything else (the halls, the links,
      // the single-storey blocks) flat and charcoal
      var RCH = hex('#3f3f43'), BUFF = hex('#c4b49c'), WINGS = { nb0: [[8, -111.5, 26.5, -34.75]], nb1: [[-70.5, -128.5, 12.5, -111]] }[p.id] || [];
      WINGS.forEach(function (r) {
        var ax = r[0], az = r[1], bx = r[2], bz = r[3], top = SFH + 0.4, w = bx - ax, d = bz - az, lg = Math.max(w, d), cx = (ax + bx) / 2, cz = (az + bz) / 2, alongX = w >= d;
        var ry = roof(cx, top, cz, w, d, alongX, RCH, 0.5, BUFF), rise = ry - top;
        for (var t = -lg / 2 + 6; t <= lg / 2 - 6; t += 9.5) {   // monitor rooflights astride the ridge
          var mx = alongX ? cx + t : cx, mz = alongX ? cz : cz + t, rot = alongX ? 0 : Math.PI / 2;
          B.add(P.box(), M4.trs(mx, top + rise * 0.55, mz, rot, 3.4, rise * 1.0, 3.0), RCH, MT.metal);
          [-1, 1].forEach(function (e) { B.add(P.box(), M4.trs(mx + (alongX ? 0 : e * 1.52), top + rise * 0.85, mz + (alongX ? e * 1.52 : 0), rot, 3.0, rise * 0.4, 0.06), hex('#2b3a48'), MT.glass); });
        }
        self.addCol(ax, bx, az, bz, ry - 0.3, top);   // you can stand on the ridge
      });
    }
    self.doorL = [];
    self.openL = [];
    SCH.parts.forEach(function (p) {
      var corr0 = self.corridors.length, cl0 = self.corrLines.length;
      frame(p.frame[0], p.frame[1], p.frame[2], function () { buildPart(p); });
      for (var k3 = cl0; k3 < self.corrLines.length; k3++) { var c3 = self.corrLines[k3], a3 = p.frame[2], ca3 = Math.cos(a3), sa3 = Math.sin(a3); self.corrLines[k3] = [p.frame[0] + c3[0] * ca3 + c3[1] * sa3, p.frame[1] - c3[0] * sa3 + c3[1] * ca3, p.frame[0] + c3[2] * ca3 + c3[3] * sa3, p.frame[1] - c3[2] * sa3 + c3[3] * ca3, c3[4]]; }
      for (var i = corr0; i < self.corridors.length; i++) { var c = self.corridors[i], a = p.frame[2], ca = Math.cos(a), sa = Math.sin(a); self.corridors[i] = [p.frame[0] + c[0] * ca + c[2] * sa, c[1], p.frame[1] - c[0] * sa + c[2] * ca]; }
    });
    self.doors = self.doorL.map(function (d) { var a = d.p.frame[2], ca = Math.cos(a), sa = Math.sin(a);
      function v(q) { return [q[0] * ca + q[1] * sa, -q[0] * sa + q[1] * ca]; } var h = v(d.h);
      return { x: d.p.frame[0] + h[0], z: d.p.frame[1] + h[1], y: d.y, c: v(d.c), o: v(d.o), L: d.L, col: d.col, t: 0 }; });
    delete self.doorL;
    self.openings = self.openL.map(function (o) { var a = o.p.frame[2], ca = Math.cos(a), sa = Math.sin(a), lx = o.v ? o.c : o.m, lz = o.v ? o.m : o.c, nlx = o.v ? 1 : 0, nlz = o.v ? 0 : 1;
      return { part: o.p.id, x: o.p.frame[0] + lx * ca + lz * sa, z: o.p.frame[1] - lx * sa + lz * ca, nx: nlx * ca + nlz * sa, nz: -nlx * sa + nlz * ca, w: o.gw, y: o.y, ext: o.ext }; });
    delete self.openL;
    (function () {   // the sunken stair down to Steele Hall's basement entrance (SH_GA_Level_-01.5, west side)
      var Wl = SCH.well, x0 = Wl[0], z0 = Wl[1], x1 = Wl[2], z1 = Wl[3], n = 14, rise = SFH / n, run = 18 / n, RW = hex('#b9ad97');
      withMat(MT.concrete, function () {
        for (var i = 0; i < n; i++) box((x0 + x1) / 2, -SFH, z0 + (i + 0.5) * run, x1 - x0, SFH - (i + 1) * rise, run, hex('#c9c3b6'), 0, true);
        box((x0 + x1) / 2, -SFH - 0.3, (z1 - 6 + z1) / 2, x1 - x0, 0.3, 6, hex('#c9c3b6'), 0, true);
        box(x0 - 0.3, -SFH, (z0 + z1) / 2, 0.6, SFH + 1.0, z1 - z0 + 0.6, RW, 0, true);           // retaining wall and parapet
        box((x0 + x1) / 2, -SFH, z1 + 0.3, x1 - x0 + 0.6, SFH + 1.0, 0.6, RW, 0, true);
      });
      withMat(MT.metal, function () { box((x0 + x1) / 2 - 0.4, 0, z0 - 0.1, 0.1, 1.0, 0.1, hex('#2d3436'), 0, false); });
    })();
    // ---- roofs, as in the architects' renders ----
    var SLATE = hex('#4a4440'), OLDSLATE = hex('#4a525c');
    function rooflight(x, y, z, w, d, alongX, pitch, sd, at, len) {   // a long glazed rooflight on one slope of roof(x,y,z,w,d,alongX,...,pitch), centred 'at' along the ridge
      var th = pitch, ry = alongX ? 0 : Math.PI / 2, D = alongX ? d : w, hd = D / 2 + 0.5, rise = hd * Math.tan(th), ox = alongX ? 0 : sd * hd * 0.36, oz = alongX ? sd * hd * 0.36 : 0, yy = y + rise * 0.64 + 0.32;
      var px = alongX ? x + at : x + ox, pz = alongX ? z + oz : z + at;
      B.add(P.box(), M4.trs(px, yy - 0.12, pz, ry, len + 0.5, 0.5, 3.4, sd * th), hex('#2a2a2a'), MT.metal);
      B.add(P.box(), M4.trs(px, yy + 0.16, pz, ry, len, 0.1, 2.9, sd * th), hex('#9fb8cc'), MT.glass);
      for (var m = 0; m < len / 1.2; m++) B.add(P.box(), M4.trs(px + (alongX ? -len / 2 + m * 1.2 : 0), yy + 0.24, pz + (alongX ? 0 : -len / 2 + m * 1.2), ry, 0.08, 0.08, 3.0, sd * th), hex('#2a2a2a'), MT.metal);
    }
    roof(-55.1, 10.8, -22, 10.2, 26.8, false, OLDSLATE, 0.62);        // Steele Hall (true footprint, Level 00 plan)
    (function () {   // sports hall (from the plan): white cladding band round the top, the school's name facing west and north
      var R = []; (BC.PLAN ? BC.PLAN.parts : []).forEach(function (p) { p.levels.forEach(function (L) { L.rects.forEach(function (r) { if (r[5] === 'rm_sports') R.push(r); }); }); });
      if (!R.length) return;
      var X0 = Math.min.apply(null, R.map(function (r) { return r[0]; })), X1 = Math.max.apply(null, R.map(function (r) { return r[2]; })), Z0 = Math.min.apply(null, R.map(function (r) { return r[1]; })), Z1 = Math.max.apply(null, R.map(function (r) { return r[3]; }));
      var Y0 = -SFH + 6.4, Y1 = -SFH + 2 * SFH + 0.4, WH = hex('#ecebe6'), NAVY = hex('#24345e');
      withMat(MT.render, function () {
        box((X0 + X1) / 2, Y0, Z0 - 0.42, X1 - X0 + 1.0, Y1 - Y0, 0.3, WH, 0, false); box((X0 + X1) / 2, Y0, Z1 + 0.42, X1 - X0 + 1.0, Y1 - Y0, 0.3, WH, 0, false);
        box(X0 - 0.42, Y0, (Z0 + Z1) / 2, 0.3, Y1 - Y0, Z1 - Z0 + 1.0, WH, 0, false); box(X1 + 0.42, Y0, (Z0 + Z1) / 2, 0.3, Y1 - Y0, Z1 - Z0 + 1.0, WH, 0, false);
      });
      sign('ENNISKILLEN ROYAL GRAMMAR', X0 - 0.6, Y1 - 1.6, (Z0 + Z1) / 2, -Math.PI / 2, 0.1, 0.05, NAVY);
      sign('ENNISKILLEN ROYAL GRAMMAR', (X0 + X1) / 2, Y1 - 1.6, Z0 - 0.6, Math.PI, 0.1, 0.05, NAVY);
    })();
    anchor = null;
    function inRect(r, x, z, m) { var dx = x - r[0], dz = z - r[1], ca = Math.cos(r[4]), sa = Math.sin(r[4]); return Math.abs(dx * ca - dz * sa) < r[2] + m && Math.abs(dx * sa + dz * ca) < r[3] + m; }
    function roofTop(x, z) { var best = 0; ROOFS.forEach(function (r) { if (inRect(r, x, z, 0)) best = Math.max(best, r[5]); }); return best; }
    function inBuilding(x, z) { for (var i = 0; i < FOOT.length; i++) if (inRect(FOOT[i], x, z, 1.5)) return true; return false; }
    self.inBuilding = inBuilding;
    [['b0', 'Portora House roof', -6, -14], ['b1', 'Steele Hall roof', -55, -22], ['b2', 'T&D roof', 48, -112], ['b3', 'STEAM wing roof', -14, -132], ['b4', 'East range roof', 34, -95]].forEach(function (b) {
      self.beacons.push({ id: b[0], name: b[1], x: b[2], y: roofTop(b[2], b[3]) + 1, z: b[3] });
    });
    // ---- the courtyards (as drawn): steps and the curved ramp between the lower and upper courtyards ----
    props(function () {
    [-1, 1].forEach(function (sd) {   // glass logic-gate sculpture
      box(sd * 3 - 18, 0, -110, 0.8, 6, 0.8, hex('#54a0ff', 0.6), 0, true);
      box(sd * 2.2 - 18, 0, -110, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false); box(sd * 2.2 - 18, 5.2, -110, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false); box(sd * 3.8 - 18, 2.6, -110, 1.6, 0.8, 0.8, hex('#54a0ff', 0.6), 0, false);
    });
    [5, 2, 7, 1, 8, 3, 6, 4].forEach(function (h, i) { box(-8 + i * 1.6, 0, -170, 1.2, h * 0.6, 1.2, hex('#54a0ff', 0.25)); });   // sorting pillars
    });
    // ---- Portora House front (from the photograph): pavilion | portico | 7-bay centre | portico | pavilion ----
    anchor = 0;
    (function () {
      B.mat = MT.ashlar;
      var H = SCH.PH, FZ = H.FZ, F0 = Math.round(FZ * 2) / 2 + 0.31,   /* the built front wall snaps to the 0.5 grid: dressings sit just proud of its face */ STONE = hex('#9d998f'), DRESS = hex('#c2b9a6'), SASH = hex('#f4f1ea'), GL = hex('#2b3a48'), LEAD = hex('#7d8790');
      var PAV = H.pav, POR = H.por, CEN = H.cen;
      function sashW(x, y, w, h, panes) {
        B.add(P.box(), M4.trs(x, y + h / 2, F0, 0, w + 0.35, h + 0.35, 0.1), DRESS, MT.ashlar);
        B.add(P.box(), M4.trs(x, y + h / 2, F0 + 0.06, 0, w, h, 0.06), GL, MT.glass);
        B.add(P.box(), M4.trs(x, y + h / 2, F0 + 0.1, 0, 0.08, h, 0.05), SASH, MT.paint);
        for (var i = 1; i < panes; i++) B.add(P.box(), M4.trs(x, y + h * i / panes, F0 + 0.1, 0, w, 0.08, 0.05), SASH, MT.paint);
        for (var c = 1; c < 3; c++) B.add(P.box(), M4.trs(x - w / 2 + w * c / 3, y + h / 2, F0 + 0.1, 0, 0.05, h, 0.04), SASH, MT.paint);   // glazing bars
        B.add(P.box(), M4.trs(x, y - 0.12, F0 + 0.14, 0, w + 0.5, 0.2, 0.35), DRESS, MT.ashlar);
      }
      function quoins(x, y0, y1) { for (var y = y0, k = 0; y < y1 - 0.4; y += 0.9, k++) B.add(P.box(), M4.trs(x, y + 0.42, F0 + 0.02, 0, k % 2 ? 1.1 : 1.6, 0.8, 0.22), DRESS, MT.ashlar); }
      function cornice(x0, x1, y) { B.add(P.box(), M4.trs((x0 + x1) / 2, y, F0 + 0.2, 0, x1 - x0 + 0.8, 0.55, 0.7), DRESS, MT.ashlar); }
      // centre block: third storey above the plan levels (exterior only) and its hipped slate roof with chimneys
      var cz0 = H.backC, cmx = (CEN[0] + CEN[1]) / 2;
      box(cmx, 10.8, (cz0 + FZ) / 2, CEN[1] - CEN[0], 5.4, FZ - cz0, STONE, 0, true);
      hipRoof(cmx, 16.2, (cz0 + FZ) / 2, CEN[1] - CEN[0] + 0.6, FZ - cz0 + 0.6, hex('#4b5563'), 0.4);
      [CEN[0] + 8, CEN[1] - 8].forEach(function (cx) { box(cx, 18.2, (cz0 + FZ) / 2, 2.2, 3.4, 1.2, STONE, 0, false); for (var q = 0; q < 3; q++) cyl(cx - 0.6 + q * 0.6, 21.6, (cz0 + FZ) / 2, 0.2, 0.7, hex('#b5651d'), 8, false); });
      for (var b = 0; b < 7; b++) {
        var x = CEN[0] + (CEN[1] - CEN[0]) * (b + 0.5) / 7;
        sashW(x, 1.3, 1.5, 3.0, 3); B.add(P.box(), M4.trs(x, 4.7, F0 + 0.3, 0, 2.4, 0.3, 0.55), DRESS, MT.ashlar);
        [-1, 1].forEach(function (e) { B.add(P.box(), M4.trs(x + e * 1.05, 4.3, F0 + 0.25, 0, 0.25, 0.5, 0.4), DRESS, MT.ashlar); });   // hood brackets
        sashW(x, 6.7, 1.5, 3.0, 3); sashW(x, 12.0, 1.5, 2.0, 2);
      }
      quoins(CEN[0] + 0.5, 0, 16.2); quoins(CEN[1] - 0.5, 0, 16.2); cornice(CEN[0], CEN[1], 16.0);
      B.add(P.box(), M4.trs(cmx, 5.45, F0 + 0.1, 0, CEN[1] - CEN[0], 0.22, 0.3), DRESS, MT.ashlar);   // string course
      for (var rx = CEN[0]; rx <= CEN[1]; rx += 0.5) B.add(P.box(), M4.trs(rx, 0.6, FZ + 2.4, 0, 0.06, 1.2, 0.06), hex('#1f5f3a'), MT.metal);   // basement-area railings
      B.add(P.box(), M4.trs(cmx, 1.2, FZ + 2.4, 0, CEN[1] - CEN[0], 0.08, 0.08), hex('#1f5f3a'), MT.metal);
      B.add(P.box(), M4.trs(cmx, -0.2, FZ + 1.2, 0, CEN[1] - CEN[0], 0.3, 2.3), hex('#6d6a63'), MT.concrete);
      self.addCol(CEN[0], CEN[1], FZ, FZ + 2.4, 1.25, -3);
      // porticoes: four Tuscan columns in a row, entablature and lead roof; the green door and a sash in the recess; two round-headed windows above
      POR.forEach(function (L) {
        // the columns stand in the plane of the facade (as in every photograph), filling the recess between the centre block and the pavilion
        var cx = (L[0] + L[1]) / 2, w = L[1] - L[0], RZ = H.FZ - 4.36, CZ = FZ - 0.55;   // RZ: the recessed wall behind the portico (plan line 870)
        for (var c = 0; c < 4; c++) { var px = L[0] + 0.9 + c * (w - 1.8) / 3; box(px, 0, CZ, 1.1, 0.55, 1.1, DRESS, 0, true); cyl(px, 0.55, CZ, 0.42, 3.9, DRESS, 14, true); box(px, 4.45, CZ, 1.05, 0.3, 1.05, DRESS, 0, false); }
        B.add(P.box(), M4.trs(cx, 5.15, (FZ + RZ) / 2 + 0.1, 0, w, 0.9, FZ + 0.2 - RZ), DRESS, MT.ashlar);    // entablature flush with the facade
        B.add(P.box(), M4.trs(cx, 5.7, (FZ + RZ) / 2 + 0.15, 0, w, 0.2, FZ + 0.3 - RZ), LEAD, MT.metal);
        for (var s2 = 0; s2 < 3; s2++) box(cx, s2 * 0.18, FZ + (3 - s2) * 0.2, w - 0.4, 0.18, (3 - s2) * 0.4, DRESS, 0, true);   // three shallow steps up to the colonnade
        B.add(P.box(), M4.trs(cx - w / 4, 1.8, RZ + 0.3, 0, 1.6, 3.6, 0.12), hex('#1f5f3a'), MT.paint);
        // above the portico roof the first floor is set back: two round-headed sashes between pilasters, then a cornice (photo)
        var WZ = RZ + 0.25;
        [-1, 1].forEach(function (e) { var x = cx + e * w / 5;
          B.add(P.box(), M4.trs(x, 8.0, WZ + 0.1, 0, 1.5, 3.0, 0.1), GL, MT.glass); B.add(HALF.disc, M4.trs(x, 9.5, WZ + 0.16, 0, 1.5, 1.5, 1), GL, MT.glass); B.add(HALF.ring, M4.trs(x, 9.5, WZ + 0.17, 0, 1.75, 1.75, 1), DRESS, MT.ashlar);
          B.add(P.box(), M4.trs(x, 8.0, WZ + 0.2, 0, 0.07, 3.0, 0.05), SASH, MT.paint); B.add(P.box(), M4.trs(x, 8.0, WZ + 0.2, 0, 1.5, 0.07, 0.05), SASH, MT.paint);
          B.add(P.box(), M4.trs(x + e * 1.05, 8.2, WZ + 0.12, 0, 0.35, 4.2, 0.24), DRESS, MT.ashlar); });
        B.add(P.box(), M4.trs(cx, 8.2, WZ + 0.12, 0, 0.35, 4.2, 0.24), DRESS, MT.ashlar);
        B.add(P.box(), M4.trs(cx, 10.7, WZ + 0.35, 0, w + 0.4, 0.55, 0.7), DRESS, MT.ashlar);   // cornice on the set-back bay
      });
      // end pavilions: quoined, a tripartite window under a bracketed hood, a sash above, parapet and low hipped roof
      PAV.forEach(function (Pv, i) {
        var cx = (Pv[0] + Pv[1]) / 2, back = i === 0 ? H.back : H.backE;
        box(cx, 10.8, (back + FZ) / 2, Pv[1] - Pv[0], 2.4, FZ - back, STONE, 0, true);
        hipRoof(cx, 13.2, (back + FZ) / 2, Pv[1] - Pv[0] + 0.6, FZ - back + 0.6, hex('#4b5563'), 0.3);
        sashW(cx, 1.4, 2.0, 3.2, 3); sashW(cx - 1.9, 1.4, 0.8, 3.2, 3); sashW(cx + 1.9, 1.4, 0.8, 3.2, 3);
        [-3.1, 3.1].forEach(function (e) { B.add(P.box(), M4.trs(cx + e, 4.9, F0 + 0.3, 0, 0.3, 0.7, 0.45), DRESS, MT.ashlar); });
        B.add(P.box(), M4.trs(cx, 5.25, F0 + 0.35, 0, 6.4, 0.35, 0.75), DRESS, MT.ashlar);
        sashW(cx, 7.0, 1.6, 3.0, 3);
        quoins(Pv[0] + 0.5, 0, 13.2); quoins(Pv[1] - 0.5, 0, 13.2); cornice(Pv[0], Pv[1], 13.0);
        box(cx, 13.2, back + 2, 1.6, 3.2, 1.0, STONE, 0, false);   // chimney
      });
      // the new stair-and-lift tower behind the house, and the roof over the back range
      B.mat = MT.render; box((H.core[0] + H.core[1]) / 2 - 4, 10.8, (H.back + H.backC) / 2, 8.8, 8.2, H.backC - H.back, hex('#d9d6cf'), 0, true);   // the four-storey stair tower (courtyard render)
      B.mat = MT.glass; box((H.core[0] + H.core[1]) / 2 - 1.5, 1.0, H.back - 0.3, 1.5, 17.6, 0.12, hex('#2b3a48'), 0, false); B.mat = MT.ashlar;   // full-height glazing strip
      hipRoof((PAV[0][1] + H.core[0]) / 2, 11.2, (H.back + H.backC) / 2, H.core[0] - PAV[0][1] + 0.6, H.backC - H.back + 0.6, hex('#4b5563'), 0.38);
      cyl(-32.2, 3.0, F0 + 0.04, 0.45, 0.06, hex('#1e5fbf'), 16, false);   // the Oscar Wilde blue plaque
      B.mat = 0;
    })();
    // ---- lettering: a 5x7 block font, each row run one box (signs read from the front, local +x along the text, facing +z) ----
    function sign(str, x, y, z, ry, px, depth, col, mat) {   // (x,y,z) = bottom centre of the text
      var adv = 6 * px, L = str.length * adv - px, ca = Math.cos(ry), sa = Math.sin(ry);
      for (var i = 0; i < str.length; i++) { var g = FONT[str[i]]; if (!g) continue;
        for (var r = 0; r < 7; r++) { var row = g[r], c0 = -1;
          for (var c = 0; c <= 5; c++) { var on = c < 5 && row[c] === '1';
            if (on && c0 < 0) c0 = c;
            if (!on && c0 >= 0) { var lx = -L / 2 + i * adv + (c0 + c) / 2 * px, ly = y + (6 - r) * px + px / 2;
              B.add(P.box(), M4.trs(x + lx * ca, ly, z - lx * sa, ry, (c - c0) * px, px, depth), col, mat || MT.paint); c0 = -1; }
          } } }
    }
    function conifer(x, z, s) { cyl(x, 0, z, 0.18 * s, 1.2 * s, hex('#5d4037'), 8, true); withMat(MT.leaf, function () { B.add(P.cone(12), M4.trs(x, 0.9 * s, z, 0, 1.5 * s, 4.2 * s, 1.5 * s), hex('#2f5d34')); B.add(P.cone(12), M4.trs(x, 2.6 * s, z, 0, 1.1 * s, 3.2 * s, 1.1 * s), hex('#356b3a')); }); }
    function hedge(x, z, w2, d2, h2) { withMat(MT.leaf, function () { box(x, 0, z, w2, h2 || 0.9, d2, hex('#33582f'), 0, false); }); }
    // ---- the visitor court, as in the consultation video: level with the paving in front of Portora House. A flat path runs along
    //      Portora House's west wall to the visitor doors; the rest of the court is a raised planter of trees behind a low white wall.
    //      At its head the stair core (timber fins over a brick plinth) stands on the left, and the glazed doors under the black
    //      canopy lettered ENNISKILLEN ROYAL GRAMMAR are on the right ----
    (function () {
      var C = SCH.court, K = SCH.core, X0 = C[0], X1 = C[2], ZN = C[1], ZS = C[3], CHAR = hex('#2b2d30'), TIMB = hex('#7a5236'), WHITE = hex('#e8e4dc'), DX = (K[2] + X1) / 2;
      var PX0 = -43.4, PZ0 = K[3] + 1.2, PZ1 = ZS - 1.5;   // the planter: from Steele Hall to the path, from in front of the core to near the front
      withMat(MT.paving, function () { box((X0 + X1) / 2, -0.06, (ZN + ZS) / 2, X1 - X0, 0.08, ZS - ZN, hex('#9e9ca0'), 0, false); });
      withMat(MT.render, function () {
        box((X0 + PX0) / 2, 0, PZ1, PX0 - X0, 0.9, 0.3, WHITE, 0, true); box((X0 + PX0) / 2, 0, PZ0, PX0 - X0, 0.9, 0.3, WHITE, 0, true);
        box(PX0, 0, (PZ0 + PZ1) / 2, 0.3, 0.9, PZ1 - PZ0 + 0.3, WHITE, 0, true); });
      withMat(MT.grass, function () { box((X0 + PX0) / 2, 0, (PZ0 + PZ1) / 2, PX0 - X0 - 0.3, 0.82, PZ1 - PZ0 - 0.3, hex('#5d7a3a'), 0, false); });
      self.addCol(X0, PX0, PZ0, PZ1, 0.9, 0);
      function tree(x, z, s) { withMat(MT.bark, function () { cyl(x, 0.9, z, 0.14, 2.0 * s, hex('#4a3626'), 8, false, 0.8); });
        withMat(MT.leaf, function () { var G0 = [hex('#5f8f3a'), hex('#6c9c42'), hex('#527f33'), hex('#77a64b')];
          for (var k = 0; k < 16; k++) { var a = k * 2.39, r = (0.3 + (k % 5) * 0.32) * s, rr = (0.55 + ((k * 3) % 4) * 0.12) * s; ball(x + Math.sin(a) * r, 0.9 + 2.6 * s + ((k * 7) % 5) * 0.4 * s, z + Math.cos(a) * r * 1.4, rr, G0[k % 4], rr * 0.85); } }); }
      for (var t = 0; t < 4; t++) tree(X0 + 3.4 + (t % 2) * 1.6, PZ0 + 2.2 + t * (PZ1 - PZ0 - 4.4) / 3, 1.05 - (t % 2) * 0.15);
      // the stair core's faces to the court: brick plinth, timber fins, charcoal coping
      var FT = 8.2;
      box(K[2] + 0.2, 0, (ZN + K[3]) / 2, 0.5, 1.1, K[3] - ZN, hex('#6e5444'), 0, true);
      for (var f = 0; f * 0.44 < K[3] - ZN - 0.3; f++) box(K[2] + 0.32, 1.1, ZN + 0.3 + f * 0.44, 0.3, FT - 1.6, 0.14, TIMB, 0, false);
      box((K[0] + K[2]) / 2, 0, K[3] + 0.2, K[2] - K[0], 1.1, 0.5, hex('#6e5444'), 0, true);
      for (var g = 0; g * 0.44 < K[2] - K[0] - 0.3; g++) box(K[0] + 0.3 + g * 0.44, 1.1, K[3] + 0.32, 0.14, FT - 1.6, 0.3, TIMB, 0, false);
      box(K[2] + 0.25, FT - 0.5, (ZN + K[3]) / 2, 0.7, 0.5, K[3] - ZN, CHAR, 0, false); box((K[0] + K[2]) / 2, FT - 0.5, K[3] + 0.25, K[2] - K[0], 0.5, 0.7, CHAR, 0, false);
      box(K[2] + 0.25, 0, K[3] + 0.25, 0.6, FT, 0.6, CHAR, 0, true);
      // the entrance (video): an open porch 4 m deep at the head of the court under a black soffit, the black fascia across its front
      // lettered ENNISKILLEN ROYAL GRAMMAR; at its back a black-framed glazed screen with the double glass doors, a buff stone panel and
      // a black fin beside them; on its left a glazed wall over a dark brick dado looking into the stair; a dark glazed storey above
      var PX0 = -42.4, PX1 = X1, PZ0 = -39, PZ1 = ZN, BLK = hex('#1d1e21'), GLZ = hex('#2b3a48');
      withMat(MT.paving, function () { box((PX0 + PX1) / 2, -0.4, (PZ0 + PZ1) / 2, PX1 - PX0, 0.4, PZ1 - PZ0 + 0.1, hex('#9e9ca0'), 0, true); });   // porch floor
      box((PX0 + PX1) / 2 - 0.25, 3.6, (PZ0 + PZ1) / 2 + 0.2, PX1 - PX0 + 0.5, 0.3, PZ1 - PZ0 + 0.4, BLK, 0, false);                        // soffit
      box((PX0 + PX1) / 2 - 0.5, 3.0, PZ1 + 0.35, PX1 - PX0 + 1.0, 0.9, 0.3, BLK, 0, false);                                                 // fascia
      sign('ENNISKILLEN ROYAL GRAMMAR', (PX0 + PX1) / 2 - 0.4, 3.3, PZ1 + 0.52, 0, 0.04, 0.05, hex('#d8dde2'), MT.metal);
      // back of the porch: glazed screen round the doors (the doors themselves are the working glass leaves), stone panel, black fin
      var DX0 = -41.2, DX1 = -37.8, GZ = PZ0 + 0.3;
      withMat(MT.glass, function () { box((PX0 + DX0) / 2, 0, GZ, DX0 - PX0 - 0.1, 3.5, 0.05, GLZ, 0, false); box((DX0 + DX1) / 2, 2.75, GZ, DX1 - DX0, 0.8, 0.05, GLZ, 0, false); });
      withMat(MT.metal, function () { [PX0 + 0.1, DX0, (PX0 + DX0) / 2, DX1].forEach(function (x) { box(x, 0, GZ + 0.04, 0.1, 3.6, 0.12, BLK, 0, false); }); box((PX0 + DX1) / 2, 2.7, GZ + 0.04, DX1 - PX0, 0.1, 0.12, BLK, 0, false); box((PX0 + DX1) / 2, 3.5, GZ + 0.04, DX1 - PX0, 0.12, 0.12, BLK, 0, false); });
      withMat(MT.ashlar, function () { box((DX1 + PX1 - 0.6) / 2, 0, GZ, PX1 - 0.6 - DX1, 3.6, 0.2, hex('#c2b39a'), 0, false); });           // buff stone panel
      box(PX1 - 0.3, 0, (PZ0 + PZ1) / 2, 0.6, 3.6, PZ1 - PZ0, BLK, 0, false);                                                                // black fin on the right
      // left side of the porch: dark brick dado, glazing above with black mullions
      withMat(MT.brick, function () { box(PX0 + 0.35, 0, (PZ0 + PZ1) / 2, 0.3, 1.0, PZ1 - PZ0, hex('#4f3a30'), 0, true); });
      withMat(MT.glass, function () { box(PX0 + 0.32, 1.0, (PZ0 + PZ1) / 2, 0.05, 2.6, PZ1 - PZ0, GLZ, 0, false); });
      withMat(MT.metal, function () { for (var mz = PZ0; mz <= PZ1 + 0.01; mz += (PZ1 - PZ0) / 4) box(PX0 + 0.34, 1.0, mz, 0.1, 2.6, 0.1, BLK, 0, false); });
      // the glazed storey above the porch (dark glass in a black frame), set back over the foyer
      withMat(MT.glass, function () { box((PX0 + PX1) / 2, 3.9, PZ0 - 0.2, PX1 - PX0, 1.5, 0.06, GLZ, 0, false); box((PX0 + PX1) / 2, SFH + 0.4, -42.5, PX1 - PX0, 3.2, 7, GLZ, 0, false); });
      withMat(MT.metal, function () { box((PX0 + PX1) / 2, SFH + 3.6, -42.5, PX1 - PX0 + 0.3, 0.3, 7.3, BLK, 0, false); for (var gx = PX0; gx <= PX1 + 0.01; gx += (PX1 - PX0) / 4) box(gx, SFH + 0.4, -39.0, 0.12, 3.2, 0.12, BLK, 0, false); });
    })();
    // ---- the main courtyard (consultation video + site plan): the lower plaza at Level 00 with the hard play court, broad stepped
    //      seating up to the upper courtyard, a boulder bank planted with trees beside the steps, a covered walkway across from the
    //      halls to the east range, and two lawns on the upper level ----
    (function () {
      var Y = SCH.yard, YL = -SFH, YU = -SFH / 2, SETT = hex('#8e8c88'), SETT2 = hex('#a09d97'), BRK = hex('#4f4744'), ROCK = [hex('#b48d7b'), hex('#a57f6e'), hex('#c29d8a')], CH = hex('#2f2f33');
      function slab(r, y, col, mat) { B.add(P.box(), M4.trs((r[0] + r[2]) / 2, y - 0.2, (r[1] + r[3]) / 2, 0, r[2] - r[0], 0.4, r[3] - r[1]), col, mat); self.addCol(r[0], r[2], r[1], r[3], y, y - 0.4); }
      slab(Y.lower, YL, SETT, MT.paving); slab([Y.steps[0], Y.steps[1] - 0.01, Y.steps[2], Y.steps[1] + 0.5], YL, SETT, MT.paving);
      slab(Y.upA, YU, SETT2, MT.paving); slab(Y.upB, YU, SETT2, MT.paving);
      // hard play court on the lower plaza (site plan: external hard surface playground)
      B.add(P.box(), M4.trs(-7, YL + 0.03, -104, 0, 24, 0.04, 13), hex('#9c6f78'), MT.paint);
      [[-7, -104, 22, 0.1], [-7, -110.4, 22, 0.1], [-7, -97.6, 22, 0.1]].forEach(function (q) { B.add(P.box(), M4.trs(q[0], YL + 0.06, q[1], 0, q[2], 0.01, q[3]), hex('#f1f2f6'), MT.paint); });
      // the foyer opens onto the upper courtyard: a flight of steps down from its glazed doors
      withMat(MT.concrete, function () { for (var fi = 0; fi < 6; fi++) box(-33.75, YU, -58 - (fi + 0.5) * 0.9, 7.5, (6 - fi) * (SFH / 12), 0.92, hex('#c9c6bf'), 0, true); });
      // broad stepped seating up to the upper courtyard, with a stair cut through it
      var n = 6, rise = (YU - YL) / n, run = (Y.steps[3] - Y.steps[1]) / n;
      withMat(MT.concrete, function () { for (var i = 0; i < n; i++) box((Y.steps[0] + Y.steps[2]) / 2, YL, Y.steps[3] - (i + 0.5) * run, Y.steps[2] - Y.steps[0], (n - i) * rise, run + 0.02, hex('#c9c6bf'), 0, true); });
      // the bank: a dark brick retaining wall, boulders and trees on top
      withMat(MT.brick, function () { box((Y.bank[0] + Y.bank[2]) / 2, YL, Y.bank[1] + 0.25, Y.bank[2] - Y.bank[0], YU - YL + 0.9, 0.5, BRK, 0, true); });
      B.add(P.box(), M4.trs((Y.bank[0] + Y.bank[2]) / 2, YL + (YU - YL) / 2, (Y.bank[1] + Y.bank[3]) / 2 + 0.25, 0, Y.bank[2] - Y.bank[0], YU - YL, Y.bank[3] - Y.bank[1] - 0.5), hex('#6d5a48'), MT.sand);
      self.addCol(Y.bank[0], Y.bank[2], Y.bank[1], Y.bank[3], YU + 0.9, YL);
      function boulder(x, y, z, r) { withMat(MT.rock, function () { B.add(P.sphere(8), M4.trs(x, y + r * 0.45, z, x * 3.1, r * 2.2, r * 1.5, r * 1.8), ROCK[Math.abs(Math.round(x * 7 + z)) % 3]); }); }
      for (var bx = Y.bank[0] + 1.2; bx < Y.bank[2] - 0.5; bx += 2.6) { boulder(bx, YU + 0.2, -92.5 + Math.sin(bx) * 1.2, 1.1 + (Math.abs(Math.round(bx)) % 3) * 0.35); }
      [-12, -5, 2].forEach(function (x, k) { anchor = YU + 0.5; tree(x, -91.5 + k % 2, 1.3); anchor = 0; });
      // boulders and a tree at the north-west corner of the first lawn (as in the video)
      [[-24, -84, 1.6], [-21.5, -86, 1.2], [-26, -81, 1.0], [-19, -84.5, 0.9]].forEach(function (q) { boulder(q[0], YU, q[1], q[2]); });
      anchor = YU; tree(-23, -82, 1.2); anchor = 0;
      // two lawns on the upper level, a path between them to Portora House
      B.add(P.box(), M4.trs(-7, YU + 0.03, -74, 0, 26, 0.06, 22), hex('#6f9a44'), MT.grass);
      B.add(P.box(), M4.trs(-6, YU + 0.03, -46.5, 0, 22, 0.06, 20), hex('#6f9a44'), MT.grass);
      // the covered walkway across the courtyard (dark steel canopy on slim posts), from the halls to the east range
      // (no covered walkway: the drawings show none across the courtyard)
      // benches round the lawns
      anchor = YU; for (var bz = -82; bz < -64; bz += 6) bench(-21.5, bz, Math.PI / 2); anchor = 0;
    })();
    // ---- car park in front of Portora House (tarmac to the building line, as on the parking plan), and the footpath to the entrance ----
    (function () {
      // the forecourt along Portora House (block paving), then the front road of the loop
      B.add(P.box(), M4.trs(-2, 0.04, -1.7, 0, 116, 0.05, 7.8), hex('#c9c2b3'), MT.paving);
      B.add(P.box(), M4.trs(-17, 0.05, 2.3, 0, 94, 0.12, 0.3), hex('#9b968c'), MT.concrete);   // kerb
      B.mat = MT.metal; cyl(-22, 0, 22, 0.12, 12, hex('#dfe6e9'), 8, true); B.mat = 0; box(-20.7, 10, 22, 2.4, 1.5, 0.05, hex('#c0392b', 0.4), 0, false);   // flagpole on the lawn
      var CARC = ['#c0392b', '#ecf0f1', '#2c3e50', '#7f8c8d', '#2980b9', '#16a085', '#b2bec3', '#1e272e', '#d35400', '#f1c40f'], ci = 0;
      function car(x, z, ry) {   // a parked car (nose into the bay)
        var c = hex(CARC[(ci++ * 7) % CARC.length]), ax = Math.abs(Math.sin(ry)) > 0.5;
        box(x, 0.3, z, ax ? 4.2 : 1.8, 0.75, ax ? 1.8 : 4.2, c, 0, true);
        box(x, 1.05, z, ax ? 2.2 : 1.6, 0.6, ax ? 1.6 : 2.2, hex('#2b3a48'), 0, false);
        [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { B.add(P.cyl(10), M4.trs(x + (ax ? a * 1.3 : b * 0.85), 0.32, z + (ax ? b * 0.85 : a * 1.3), 0, 0.32, 0.25, 0.32, 0, 0, Math.PI / 2), hex('#1e1e1e'), MT.metal); }); });
      }
      function line(x, z, w2, d2) { B.add(P.box(), M4.trs(x, 0.075, z, 0, w2, 0.02, d2), hex('#f5f6fa'), MT.paint); }
      // the front loop: road, footpath round its outer edge, kerbs, lamps; the lawn inside keeps its trees
      (function () {
        var CX = -38, CZ = 40, PAV = hex('#cfc8b8');
        LOOPX.forEach(function (pts) { for (var j = 0; j < pts.length - 1; j++) ribbon(pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1], 6.5, road, MT.asphalt, 2, 2); });
        for (var i = 0; i < LOOP.length - 1; i++) {
          var a0 = LOOP[i], a1 = LOOP[i + 1], dx = a1[0] - a0[0], dz = a1[1] - a0[1], L = Math.hypot(dx, dz), nx = dz / L, nz = -dx / L;
          if ((((a0[0] + a1[0]) / 2 - CX) * nx + ((a0[1] + a1[1]) / 2 - CZ) * nz) < 0) { nx = -nx; nz = -nz; }   // outward
          ribbon(a0[0], a0[1], a1[0], a1[1], 6.5, road, MT.asphalt, i > 0 ? 2 : 0, i < LOOP.length - 2 ? 2 : 0);
          if (a0[1] > 9 || a1[1] > 9) ribbon(a0[0] + nx * 4.6, a0[1] + nz * 4.6, a1[0] + nx * 4.6, a1[1] + nz * 4.6, 2.2, PAV, MT.paving, 1.2, 1.2);   // footpath
          if (i % 2 === 0 && a0[1] > 9) lamp(a0[0] + nx * 6.2, a0[1] + nz * 6.2);
        }
        var ar = LOOP[2], mid = [(LOOP[3][0] + LOOP[4][0]) / 2, (LOOP[3][1] + LOOP[4][1]) / 2];   // one-way arrows: up the west side
        [[-75, 45], [-70.5, 72]].forEach(function (q) { var gy = hAt(q[0], q[1]) + 0.14;
          B.add(P.box(), M4.trs(q[0], gy, q[1], 0, 0.3, 0.02, 3), hex('#f5f6fa'), MT.paint); B.add(P.box(), M4.trs(q[0] - 0.4, gy, q[1] - 1.5, -0.6, 0.25, 0.02, 1.2), hex('#f5f6fa'), MT.paint); B.add(P.box(), M4.trs(q[0] + 0.4, gy, q[1] - 1.5, 0.6, 0.25, 0.02, 1.2), hex('#f5f6fa'), MT.paint); });
      })();
      // ---- parking (site plan): a strip of bays beside the west road, the east car park, bays off the east road ----
      function tarmac(r) { var y = Math.max(meshH((r[0] + r[2]) / 2, (r[1] + r[3]) / 2), hAt((r[0] + r[2]) / 2, (r[1] + r[3]) / 2));
        anchor = y; B.add(P.box(), M4.trs((r[0] + r[2]) / 2, 0.06, (r[1] + r[3]) / 2, 0, r[2] - r[0], 0.12, r[3] - r[1]), road, MT.asphalt); }
      function bays(r, alongZ, ri) {   // a row of bays across the short side of r, cars in about half of them
        var n = 0; tarmac(r);
        if (alongZ) for (var z = r[1] + 1.3; z + 2.6 <= r[3]; z += 2.6, n++) { line((r[0] + r[2]) / 2, z, r[2] - r[0] - 0.6, 0.12); if (((n * 7 + ri) % 10) < 5) car((r[0] + r[2]) / 2, z + 1.3, Math.PI / 2); }
        else for (var x = r[0] + 1.3; x + 2.6 <= r[2]; x += 2.6, n++) { line(x, (r[1] + r[3]) / 2, 0.12, r[3] - r[1] - 0.6); if (((n * 7 + ri) % 10) < 5) car(x + 1.3, (r[1] + r[3]) / 2, 0); }
        anchor = null;
      }
      bays(PAVE[1], true, 1);
      bays([PAVE[2][0], PAVE[2][1], PAVE[2][2], PAVE[2][1] + 5.2], false, 2); bays([PAVE[2][0], PAVE[2][3] - 5.2, PAVE[2][2], PAVE[2][3]], false, 3);
      anchor = null; tarmac([PAVE[2][0], PAVE[2][1] + 5.2, PAVE[2][2], PAVE[2][3] - 5.2]); anchor = null;
      bays(PAVE[3], true, 4);
      for (var lz = -66; lz < 0; lz += 16) lamp(-92, lz);
      for (var lx = 58; lx < 80; lx += 10) lamp(lx, -98);

    })();
    // ======== matched to the architects' renders ========
    (function () {
      var PAVC = hex('#d8cfbd'), PAV2 = hex('#c4baa5'), WALLC = hex('#bdb6a6'), DBRICK = hex('#6b5446');
      function pave(x0, z0, x1, z1, col) { B.add(P.box(), M4.trs((x0 + x1) / 2, 0.05, (z0 + z1) / 2, 0, x1 - x0, 0.06, z1 - z0), col || PAVC, MT.paving); }
      function beerTable(x, z, ry) {   // folding table with two benches (courtyard render)
        var ax = Math.abs(Math.sin(ry)) > 0.5, L = 2.6;
        withMat(MT.wood, function () {
          box(x, 0.74, z, ax ? 0.62 : L, 0.05, ax ? L : 0.62, hex('#c9a47a'), 0, true);
          [-1, 1].forEach(function (e) { box(x + (ax ? e * 0.72 : 0), 0.44, z + (ax ? 0 : e * 0.72), ax ? 0.28 : L, 0.04, ax ? L : 0.28, hex('#c9a47a'), 0, false); });
        });
        withMat(MT.metal, function () { [-1, 1].forEach(function (e) { box(x + (ax ? 0 : e * (L / 2 - 0.25)), 0, z + (ax ? e * (L / 2 - 0.25) : 0), ax ? 1.7 : 0.06, 0.74, ax ? 0.06 : 1.7, hex('#2d3436'), 0, false); }); });
      }
      // -- the main (visitor) entrance forecourt: block paving from the road right up to the canopy (render 21bc9036) --
      pave(-77, -7.6, -49, 22, hex('#b3a993'));
      for (var fb = 0; fb < 8; fb++) B.add(P.box(), M4.trs(-63, 0.085, -4 + fb * 3.6, 0, 27.6, 0.01, 0.16), PAV2, MT.paving);   // banding
      B.add(P.box(), M4.trs(-66, 0.086, -3.5, 0, 14.6, 0.012, 7), hex('#a99f8a'), MT.paving);   // darker apron under the canopy
      withMat(MT.concrete, function () { box(-63, 0, 21.8, 28, 0.14, 0.4, WALLC, 0, false); });   // kerb to the access road
      tree(-79.5, -4.5, 0.9); tree(-41.5, -2.6, 0.85);   // beside the ERGS wall; in the planter by the pavilion
      for (var bo = 0; bo < 6; bo++) box(-75 + bo * 5, 0, 20.6, 0.35, 0.9, 0.35, hex('#2d3436'), 0, false);   // bollards along the road
      withMat(MT.metal, function () { for (var cs = 0; cs < 5; cs++) { box(-56 + cs * 1.2, 0, 14, 0.06, 0.8, 0.8, hex('#7f8c8d'), 0, false); box(-56 + cs * 1.2, 0.8, 14, 0.06, 0.06, 0.8, hex('#7f8c8d'), 0, false); } });   // cycle stands
      bench(-70, 10, 0); bench(-62, 10, 0);
      B.add(P.cyl(20), M4.trs(-66, 0.3, 4, 0, 3.4, 0.6, 3.4), WALLC, MT.concrete); bush(-66, 4, 1.4);   // round planter in the forecourt
      // -- front approach: terraced planting stepping down from Steele Hall to the car park road (renders 472dfc7c / 7db6fd12) --
      for (var tr = 0; tr < 3; tr++) {
        var tz0 = -6 + tr * 7, th = 1.2 - tr * 0.4, tx0 = -99, tx1 = -77;
        withMat(MT.concrete, function () { box((tx0 + tx1) / 2, 0, tz0 + 6.4, tx1 - tx0, th + 0.25, 0.4, WALLC, 0, true); });   // retaining wall
        B.add(P.box(), M4.trs((tx0 + tx1) / 2, th / 2, tz0 + 3.2, 0, tx1 - tx0 - 0.4, th, 6.2), hex('#4a3b2c'), MT.sand);   // planting bed
        for (var sb = 0; sb < 7; sb++) bush(tx0 + 2 + sb * 3 + (tr % 2) * 1.4, tz0 + 2 + (sb % 2) * 2.4, 1.1 + (sb % 3) * 0.2);
        if (tr === 1) tree(tx0 + 4, tz0 + 3, 0.9);
      }
      for (var st = 0; st < 6; st++) box(-74.5, 0, 16 - st * 3.6, 4, 0.15 + st * 0.0, 3.4, PAVC, 0, false);   // path down beside the terraces
      // -- bus drop-off and sports access: a big loop round a tree island, a paved forecourt to the PE block (render e918266f) --
      (function (cx, cz) {
        B.add(P.cyl(48), M4.trs(cx, 0.06, cz, 0, 40, 0.06, 40), road, MT.asphalt);
        B.add(P.cyl(40), M4.trs(cx, 0.07, cz, 0, 24, 0.12, 24), hex('#557f3c'), MT.grass);
        withMat(MT.concrete, function () { B.add(P.cyl(40, 1, 1, false), M4.trs(cx, 0, cz, 0, 24.6, 0.2, 24.6), WALLC); });
        pave(-131, -214, -60, -197.5);   // forecourt
        for (var d2 = 0; d2 < 9; d2++) B.add(P.box(), M4.trs(-126 + d2 * 8, 0.086, -205.7, 0.6, 0.14, 0.01, 18), PAV2, MT.paving);   // diagonal banding
        B.add(P.box(), M4.trs(-150, 0.035, -232, 0.55, 50, 0.05, 8), road, MT.asphalt);   // link west to the pupil drive
        B.add(P.box(), M4.trs(-176, 0.035, -150, 0, 8, 0.05, 160), road, MT.asphalt);
        for (var sb2 = 0; sb2 < 5; sb2++) { var sx = -64 + sb2 * 0.0; box(-58, 0, -222 + sb2 * 3, 14, 0.45 * (5 - sb2), 3, PAVC, 0, true); }   // stepped seating terraces
        for (var pb = 0; pb < 6; pb++) bush(-52 + (pb % 3) * 2.5, -224 + pb * 2.4, 1.0);
        for (var ll = 0; ll < 6; ll++) { var la = ll / 6 * Math.PI * 2; lamp(cx + Math.sin(la) * 21, cz + Math.cos(la) * 21); }
      })(-100, -238);
    })();
    props(function () {
    // the visitor court kit, along the path by Portora House's west wall
    box(-37.4, 0, -13, 1.2, 4, 2.6, hex('#a29bfe')); box(-38.05, 0.4, -13, 0.06, 3, 2.0, hex('#dfe9ff', 0.85), 0, false);
    box(-36.85, 0, -21, 0.3, 2.6, 3.4, hex('#8d6e63')); box(-37.05, 1.1, -21, 0.05, 1.3, 3.0, hex('#fdf6e3', 0.25), 0, false);
    box(-46, 0, -3.2, 3.4, 1.1, 1.2, hex('#8d6e63'), 0, true); B.add(P.cone(10), M4.trs(-46, 3.4, -3.2, 0, 4.0, 0.9, 4.0), hex('#c0392b'));
    box(-37.1, 0, -27, 0.8, 2.2, 1.2, hex('#2d3436')); box(-37.55, 1.2, -27, 0.05, 0.8, 1.0, hex('#39ff9e', 0.9), 0, false);
    });
    anchor = null;
    props(function () {
    // ---- outdoor features used by the story ----
    box(112, 0, -200, 12, 1, 10, hex('#2d3436')); box(112, 1, -200, 7, 0.5, 6, hex('#b2bec3')); box(112, 1.5, -200, 3.5, 0.3, 3, hex('#feca57', 0.8), 0, false);   // giant CPU model (T&D yard)
    for (var n = 0; n < 6; n++) { var a = n / 6 * Math.PI * 2, nx = -100 + Math.sin(a) * 7, nz = -205 + Math.cos(a) * 7; box(nx, 0, nz, 0.8, 4.5, 0.8, hex('#2d3436')); ball(nx, 5, nz, 0.6, hex('#1dd1a1', 1)); B.add(P.box(), M4.trs(-100 + Math.sin(a) * 3.5, 3.6, -205 + Math.cos(a) * 3.5, a, 0.1, 0.1, 7), hex('#1dd1a1', 1)); }
    cyl(-100, 0, -205, 1.6, 2.4, hex('#636e72')); ball(-100, 3.2, -205, 1.1, hex('#55efc4', 1));   // network lab
    for (var rk = 0; rk < 4; rk++) { box(-122, 0, -200 + rk * 3, 2.4, 3.6, 2, hex('#2d3436')); box(-120.75, 1.2, -200 + rk * 3, 0.05, 1.6, 1.4, hex(rk % 2 ? '#1dd1a1' : '#54a0ff', 1), 0, false); }   // outdoor server racks
    ball(-78, 3.2, -218, 2, hex('#ffffff', 0.4), 1.3); ball(-75, 3.6, -217, 2.4, hex('#ffffff', 0.4), 1.5);   // cloud lab
    box(78, 0, -100, 1.2, 8, 1.2, hex('#ff793f')); box(86, 0, -100, 1.2, 8, 1.2, hex('#ff793f')); box(82, 8, -100, 9.2, 1.2, 1.2, hex('#ff793f', 0.6), 0, false);
    self.anim.push({ kind: 'firewall', x: 82, y: 0, z: -100 });
    [[67, -70], [67, -140], [-58, 4]].forEach(function (q) { B.mat = MT.metal; cyl(q[0], 0, q[1], 0.12, 4.5, hex('#2d3436'), 8, true); B.mat = 0; box(q[0], 4.5, q[1], 0.5, 0.4, 0.9, hex('#dfe6e9'), 0.5, false); ball(q[0] + 0.2, 4.7, q[1] - 0.45, 0.1, hex('#ff3b3b', 1)); });
    cyl(-20, 0, -62, 1.2, 1.6, hex('#b2bec3')); cyl(-20, 1.6, -62, 0.15, 3.4, hex('#feca57', 0.4), 8, false); box(-20, 5, -62, 3.4, 0.18, 0.18, hex('#feca57', 0.4), 0, false);   // scales of justice (south courtyard)
    ['#0984e3', '#00b894', '#fdcb6e', '#6d4c41'].forEach(function (cc, i) { box(-133 + i * 2.2, 0, -110, 1.6, 1.8, 1.6, hex(cc)); });   // bins by the kitchen
    });
    [[-140, -130], [-140, -90], [70, -60], [70, -120], [-95, -230], [110, -230], [-30, 2], [30, 2]].forEach(function (q) { lamp(q[0], q[1]); });
    var SP = {
      spawn: [-44, 0, 20], wardrobe: [-39, 0, -13], shop: [-46, 0, -1.6], board: [-38.2, 0, -21], academy: [-39.7, 0, -31], yt1: [-30, 0, 12], steele: [-55, 0, -4], kiosk: [-38.4, 0, -27],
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
    self.underBase = function (x, z) { return BC.SCHOOL.inBase(x, z); };
    Object.keys(SP).forEach(function (k) { self.spots[k] = SP[k]; });
    (function () { var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; FOOT.forEach(function (f) { var r = Math.hypot(f[2], f[3]); x0 = Math.min(x0, f[0] - r); x1 = Math.max(x1, f[0] + r); z0 = Math.min(z0, f[1] - r); z1 = Math.max(z1, f[1] + r); }); self.complex = [x0, x1, z0, z1]; })();


    // ---- Portora Castle: the Glitch has taken over the old castle across the water ----
    props(function () { (function (X, Z) {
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
    })(TOWER.x, TOWER.z); });

    // ---- school grounds and surroundings, placed from the Google Maps survey and the site/parking plans ----
    function pitchO(cx, cz, w, d, ang, col, lineCol, posts) {   // an oriented pitch (local x = width, z = length)
      frame(cx, cz, ang, function () {
        B.add(P.box(), M4.trs(0, 0.05, 0, 0, w, 0.04, d), col, MT.grass);
        [[0, -d / 2, w, 0.25], [0, d / 2, w, 0.25], [-w / 2, 0, 0.25, d], [w / 2, 0, 0.25, d], [0, 0, w, 0.25]].forEach(function (l) { B.add(P.box(), M4.trs(l[0], 0.09, l[1], 0, l[2], 0.02, l[3]), lineCol, MT.paint); });
        if (posts) [-1, 1].forEach(function (e) { B.mat = MT.paint; box(-2.8, 0, e * d / 2, 0.25, 8, 0.25, hex('#ffffff'), 0, false); box(2.8, 0, e * d / 2, 0.25, 8, 0.25, hex('#ffffff'), 0, false); box(0, 2.8, e * d / 2, 5.6, 0.2, 0.2, hex('#ffffff'), 0, false); B.mat = 0; });
      });
    }
    // hockey astroturf (101 m x 63 m) and tennis courts, north-east of the school (site plan)
    // the astroturf (63 x 97 m, hockey markings) inside a ball-stop fence, and the hard-surface play area round it (site plan)
    anchor = -12;
    frame(HOCKEY[0], HOCKEY[1], HOCKEY[4], function () {
      var hw = HOCKEY[2], hd = HOCKEY[3];
      B.add(P.box(), M4.trs(4, 0.02, 0, 0, hw * 2 + 22, 0.04, hd * 2 + 8), hex('#b8a9b4'), MT.paving);
      B.add(P.box(), M4.trs(0, 0.06, 0, 0, hw * 2, 0.04, hd * 2), hex('#2f6b3f'), MT.paint);   // synthetic turf
      var L = hex('#f4f6f2');
      [[0, -hd + 0.1, hw * 2, 0.15], [0, hd - 0.1, hw * 2, 0.15], [-hw + 0.1, 0, 0.15, hd * 2], [hw - 0.1, 0, 0.15, hd * 2], [0, 0, hw * 2, 0.15], [0, -hd / 2, hw * 2, 0.1], [0, hd / 2, hw * 2, 0.1]].forEach(function (l) { B.add(P.box(), M4.trs(l[0], 0.1, l[1], 0, l[2], 0.02, l[3]), L, MT.paint); });
      [-1, 1].forEach(function (e) { for (var k = 0; k < 24; k++) { var a = k / 23 * Math.PI; B.add(P.box(), M4.trs(Math.cos(a) * 14.6, 0.1, e * (hd - Math.sin(a) * 14.6), 0, 0.9, 0.02, 0.12), L, MT.paint); }
        box(0, 0, e * (hd - 0.6), 3.7, 2.1, 1.2, hex('#2d3436', 0.1), 0, false); });   // shooting circles and goals
      withMat(MT.metal, function () { for (var fx = -hw - 1; fx <= hw + 1; fx += 3.3) [-hd - 1, hd + 1].forEach(function (fz) { box(fx, 0, fz, 0.12, 5, 0.12, hex('#1f4d3a'), 0, false); });
        for (var fz2 = -hd - 1; fz2 <= hd + 1; fz2 += 3.3) [-hw - 1, hw + 1].forEach(function (fx2) { box(fx2, 0, fz2, 0.12, 3, 0.12, hex('#1f4d3a'), 0, false); }); });
    });
    // five tennis courts side by side beside the north wing, inside a mesh fence (site plan + video)
    anchor = -5.4;
    frame(TENNIS[0], TENNIS[1], TENNIS[4], function () {
      var hw = TENNIS[2], hd = TENNIS[3], CC = hex('#2f3a37'), LW = hex('#f2f2f2');
      B.add(P.box(), M4.trs(0, 0.02, 0, 0, hw * 2 + 4, 0.04, hd * 2 + 4), hex('#b8a9b4'), MT.paving);
      for (var tc = 0; tc < 5; tc++) { var cx = -hw + (hw * 2 / 5) * (tc + 0.5);
        B.add(P.box(), M4.trs(cx, 0.06, 0, 0, hw * 2 / 5 - 0.6, 0.04, hd * 2 - 2), CC, MT.asphalt);
        [[0, -11.89, 10.97, 0.08], [0, 11.89, 10.97, 0.08], [-5.49, 0, 0.08, 23.78], [5.49, 0, 0.08, 23.78], [-4.11, 0, 0.06, 23.78], [4.11, 0, 0.06, 23.78], [0, -6.4, 8.23, 0.06], [0, 6.4, 8.23, 0.06], [0, 0, 0.06, 12.8]].forEach(function (l) { B.add(P.box(), M4.trs(cx + l[0], 0.09, l[1], 0, l[2], 0.02, l[3]), LW, MT.paint); });
        withMat(MT.metal, function () { box(cx, 0, 0, 11.6, 0.95, 0.05, hex('#1b1b1b', 0.2), 0, false); box(cx - 5.9, 0, 0, 0.1, 1.07, 0.1, hex('#2d3436'), 0, false); box(cx + 5.9, 0, 0, 0.1, 1.07, 0.1, hex('#2d3436'), 0, false); }); }
      withMat(MT.metal, function () { for (var fx = -hw; fx <= hw + 0.01; fx += 2.93) [-hd, hd].forEach(function (fz) { box(fx, 0, fz, 0.08, 3, 0.08, hex('#1f4d3a'), 0, false); });
        for (var fz2 = -hd; fz2 <= hd + 0.01; fz2 += 3.04) [-hw, hw].forEach(function (fx2) { box(fx2, 0, fz2, 0.08, 3, 0.08, hex('#1f4d3a'), 0, false); });
        [-hd, hd].forEach(function (fz) { box(0, 2.95, fz, hw * 2, 0.06, 0.06, hex('#1f4d3a'), 0, false); B.add(P.box(), M4.trs(0, 1.5, fz, 0, hw * 2, 3, 0.02), hex('#1f4d3a', 0.15), MT.glass); });
        [-hw, hw].forEach(function (fx) { B.add(P.box(), M4.trs(fx, 1.5, 0, 0, 0.02, 3, hd * 2), hex('#1f4d3a', 0.15), MT.glass); }); });
    });
    anchor = null;
    // the Eisenhower Playing Fields: three full-size rugby pitches laid across the field (1st XV, Rugby 2, Rugby 3) and the cricket square
    (function () {
      frame(FLD.cx, FLD.cz, FLD.ang, function () { B.add(P.box(), M4.trs(0, 0.02, 0, 0, FLD.W, 0.04, FLD.L), hex('#5f9a45'), MT.grass); });
      var PW = 68, PL = 100, IG = 7, WHITE = hex('#f4f6f2'), PAD = hex('#1d2b4f'), PAD2 = hex('#c0392b');
      // a World Rugby pitch: 100 m between the try lines, 68 m wide, in-goal areas, all the line markings, H posts with padding, corner flags
      function rugbyPitch(cx, cz, ang, name) {
        frame(cx, cz, ang, function () {
          var hw = PW / 2, hl = PL / 2, dl = hl + IG;
          for (var s = 0; s < 12; s++) { var z0 = -dl + s * (2 * dl / 12); if (s % 2) B.add(P.box(), M4.trs(0, 0.045, z0 + dl / 12, 0, PW + 4, 0.02, 2 * dl / 12), hex('#69a84e'), MT.grass); }   // mowing stripes
          function ln(x, z, w2, d2) { B.add(P.box(), M4.trs(x, 0.075, z, 0, w2, 0.02, d2), WHITE, MT.paint); }
          function dash(x0, z0, x1, z1, on, off) { var L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (var t = 0; t < L; t += on + off) { var e = Math.min(L, t + on), m = (t + e) / 2; ln(x0 + ux * m, z0 + uz * m, Math.abs(ux) > 0.5 ? e - t : 0.12, Math.abs(ux) > 0.5 ? 0.12 : e - t); } }
          ln(-hw, 0, 0.12, 2 * dl); ln(hw, 0, 0.12, 2 * dl);                  // touch and touch-in-goal lines
          [-dl, -hl, -hl + 22, 0, hl - 22, hl, dl].forEach(function (z) { ln(0, z, PW, 0.12); });   // dead-ball, try, 22 m and halfway lines
          [-10, 10].forEach(function (z) { dash(-hw, z, hw, z, 1.5, 1.5); });                     // 10 m lines
          [-hw + 5, -hw + 15, hw - 15, hw - 5].forEach(function (x) { dash(x, -hl + 2, x, hl - 2, 1.0, 3.0); });   // 5 m and 15 m lines
          [-hl + 5, hl - 5].forEach(function (z) { dash(-hw + 2, z, hw - 2, z, 1.0, 3.0); });     // 5 m lines in front of the try lines
          ln(0, 0, 0.12, 1.0);
          [-1, 1].forEach(function (e) {   // H posts: uprights 5.6 m apart, crossbar at 3 m, 11 m tall, padded
            var z = e * hl;
            [-2.8, 2.8].forEach(function (x) {
              B.mat = MT.paint; cyl(x, 0, z, 0.1, 11, WHITE, 10, false); B.mat = 0;
              withMat(MT.plaster, function () { box(x, 0, z, 0.7, 1.9, 0.7, PAD, 0, true); box(x, 1.9, z, 0.72, 0.12, 0.72, PAD2, 0, false); });
            });
            B.add(P.box(), M4.trs(0, 3.0, z, 0, 5.6, 0.14, 0.14), WHITE, MT.paint);
          });
          [[-hw, -dl], [hw, -dl], [-hw, -hl], [hw, -hl], [-hw, hl], [hw, hl], [-hw, dl], [hw, dl], [-hw - 2, -hl + 22], [hw + 2, -hl + 22], [-hw - 2, 0], [hw + 2, 0], [-hw - 2, hl - 22], [hw + 2, hl - 22]].forEach(function (q, k) {   // flags
            B.mat = MT.paint; cyl(q[0], 0, q[1], 0.03, 1.5, WHITE, 6, false); B.mat = 0; B.add(P.box(), M4.trs(q[0] + 0.2, 1.3, q[1], 0, 0.4, 0.28, 0.02), k < 8 ? hex('#c0392b') : hex('#1d2b4f'));
          });
          if (name === '1st XV') {   // dug-outs and a spectator rail on the near touchline
            [-12, 12].forEach(function (z) { withMat(MT.metal, function () { box(-hw - 6, 0, z, 1.6, 2.2, 5, hex('#2d3436', 0.1), 0, true); }); withMat(MT.glass, function () { box(-hw - 5.2, 0.4, z, 0.05, 1.7, 4.8, hex('#cfe8ff', 0.2), 0, false); }); });
            for (var r = -40; r <= 40; r += 2.5) { B.mat = MT.metal; box(-hw - 3, 0, r, 0.06, 1.1, 0.06, hex('#bdc3c7'), 0, false); B.mat = 0; }
            B.add(P.box(), M4.trs(-hw - 3, 1.1, 0, 0, 0.06, 0.06, 80), hex('#bdc3c7'), MT.metal);
          }
        });
        (self.pitchList = self.pitchList || []).push({ x: cx, z: cz, w: PW, d: PL, ig: IG, ang: ang, name: name });
      }
      var slots = [['1st XV', 68], ['gap', 14], ['Rugby 2', 68], ['cricket', 52], ['Rugby 3', 68]], tot = slots.reduce(function (a, s) { return a + s[1]; }, 0), t0 = -tot / 2;
      slots.forEach(function (s) {
        var t = t0 + s[1] / 2; t0 += s[1];
        var cx = FLD.cx + FLD.ux * t, cz = FLD.cz + FLD.uz * t;
        if (s[0] === 'gap') return;
        if (s[0] === 'cricket') { frame(cx, cz, FLD.ang + Math.PI / 2, function () { B.add(P.torus(48, 0.03), M4.trs(0, 0.1, 0, 0, 44, 2, 44), hex('#ffffff', 0.3)); B.add(P.box(), M4.trs(0, 0.06, 0, 0, 3.05, 0.03, 20.1), hex('#c8c08a'), MT.sand); [-10.06, 10.06].forEach(function (z) { ln2(z); }); function ln2(z) { B.add(P.box(), M4.trs(0, 0.08, z, 0, 2.64, 0.02, 0.08), WHITE, MT.paint); } }); return; }
        rugbyPitch(cx, cz, FLD.ang + Math.PI / 2, s[0]);
        if (s[0] === '1st XV') { var a = FLD.ang + Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a); self.spots.pitches = [cx + (-PW / 2 - 4) * ca, 0, cz - (-PW / 2 - 4) * sa]; }
      });
      var px = FLD.cx + FLD.ux * (FLD.L / 2 + 10) - FLD.uz * (FLD.W / 2 - 8), pz = FLD.cz + FLD.uz * (FLD.L / 2 + 10) + FLD.ux * (FLD.W / 2 - 8);
      frame(px, pz, FLD.ang, function () { box(0, 0, 0, 12, 3.6, 7, hex('#d35400'), 0, true); roof(0, 3.6, 0, 12, 7, true, slate, 0.4); });   // proposed sports pavilion
      self.spots.pavilion = [px, 0, pz];
    })();
    // Castle Lane: post-and-rail fence on the playing-field side
    for (var li = 0; li < LANE.length - 1; li++) { var a0 = LANE[li], a1 = LANE[li + 1], ldx = a1[0] - a0[0], ldz = a1[1] - a0[1], LL = Math.hypot(ldx, ldz), lnx = ldz / LL, lnz = -ldx / LL;
      for (var lt = 1.6; lt < LL; lt += 3.2) { var fx = a0[0] + ldx * lt / LL - lnx * 4.5, fz = a0[1] + ldz * lt / LL - lnz * 4.5; B.mat = MT.wood; box(fx, 0, fz, 0.18, 1.2, 0.18, hex('#7a5a3a'), 0, false); box(fx, 0.95, fz, 0.08, 0.12, 3.2, hex('#8d6e63'), Math.atan2(ldx, ldz), false); B.mat = 0; } }
    // pupil drop-off (A on the site plan): bus loop at the top of the switchback drive
    // the bus turning circle at the top of the pupils' drive (site plan / video): a ring of road round a planted island, and the covered
    // walkway from it to the halls
    B.add(P.cyl(40), M4.trs(-54, 0.06, -160, 0, 27, 0.08, 27), road, MT.asphalt); B.add(P.cyl(30), M4.trs(-54, 0.1, -160, 0, 13, 0.16, 13), hex('#557f3c'), MT.grass); tree(-54, -160, 1.6);
    // (the covered walkway from the bus circle is not on the architects' drawings: removed - it ran into the outbuilding north of the sports hall)
    // Portora Gates: the gate screen of paired Corinthian columns (from Innismore Hall) on Lough Shore Road, and the drive up the hill
    (function () {
      var gx = F.gates[0], gz = F.gates[1], d0 = GDRIVE[2], ga = Math.atan2(d0[0] - gx, d0[1] - gz);   // the gates face down the drive
      // Portora Gates (photograph): two portals, each a pair of round grey stone columns with carved Corinthian capitals under a plain
      // entablature, iron railings with a gilt oval frieze between each pair, double iron gates with scrolled tops hung between the
      // portals across the drive, and railings on low stone walls running off to either side; a zebra crossing just inside
      var STN = hex('#9c9a93'), STN2 = hex('#b3b0a7'), IRON = hex('#1c1c1c'), GILT = hex('#c9a24a'), DST = hex('#7d786d');
      frame(gx, gz, ga, function () {
        function rails(x0, x1, z, h, oval) {   // vertical bars, top and bottom rails, an optional frieze of gilt ovals
          withMat(MT.metal, function () {
            for (var x = x0 + 0.14; x < x1 - 0.05; x += 0.14) box(x, 0.15, z, 0.035, h, 0.035, IRON, 0, false);
            box((x0 + x1) / 2, 0.15, z, x1 - x0, 0.06, 0.06, IRON, 0, false); box((x0 + x1) / 2, h + 0.1, z, x1 - x0, 0.06, 0.06, IRON, 0, false);
            if (oval) { box((x0 + x1) / 2, h - 0.65, z, x1 - x0, 0.05, 0.05, IRON, 0, false); for (var ox = x0 + 0.22; ox < x1 - 0.2; ox += 0.22) box(ox, h - 0.6, z, 0.12, 0.55, 0.03, GILT, 0, false); }
          });
        }
        [-1, 1].forEach(function (e) {
          var cIn = e * 3.9, cOut = e * 7.1, mid = (cIn + cOut) / 2;
          [cIn, cOut].forEach(function (cx) {
            withMat(MT.ashlar, function () {
              box(cx, 0, 0, 1.4, 0.5, 1.4, STN2, 0, true); cyl(cx, 0.5, 0, 0.62, 0.3, STN2, 16, false);   // plinth and base
              cyl(cx, 0.8, 0, 0.45, 5.0, STN, 16, true);                                                       // shaft (banded joints)
              [2.2, 3.9].forEach(function (yb) { cyl(cx, yb, 0, 0.47, 0.06, STN2, 16, false); });
              cyl(cx, 5.8, 0, 0.5, 0.35, STN2, 16, false);                                                     // capital: bell...
              for (var k = 0; k < 8; k++) { var a = k / 8 * Math.PI * 2; box(cx + Math.sin(a) * 0.5, 6.0, Math.cos(a) * 0.5, 0.28, 0.55, 0.28, STN2, a, false); }   // ...acanthus leaves
              box(cx, 6.5, 0, 1.35, 0.35, 1.35, STN2, 0, false);                                                // abacus
            });
          });
          withMat(MT.ashlar, function () { box(mid, 6.85, 0, 4.6, 0.75, 1.5, STN, 0, false); box(mid, 7.6, 0, 4.9, 0.25, 1.7, STN2, 0, false); });   // entablature
          rails(Math.min(cIn, cOut) + 0.5, Math.max(cIn, cOut) - 0.5, 0, 4.4, true);                                // railings between the pair
          withMat(MT.rock, function () { box(e * 13, 0, -0.6, 10.8, 1.0, 0.6, DST, e * 0.1, true); });             // low stone wall off to the side...
          rails(e > 0 ? 7.8 : -18.4, e > 0 ? 18.4 : -7.8, -0.6, 3.0, false);                                     // ...with railings on it
        });
        // the double gates between the portals, standing open against the inner columns, gilt scrolls on top
        [-1, 1].forEach(function (e) {
          frame(e * 3.4, 0.4, e * 1.35, function () { rails(-1.6, 0, 0, 3.9, true); withMat(MT.metal, function () { box(-0.3, 4.1, 0, 0.6, 0.4, 0.04, GILT, 0, false); }); });
        });
        for (var zs = 0; zs < 7; zs++) B.add(P.box(), M4.trs(-2.8 + zs * 0.95, 0.2, 4, 0, 0.5, 0.02, 3), hex('#f5f6fa'), MT.paint);   // zebra crossing
      });
      (function () {   // yellow box junction on Lough Shore Road at the mouth of the drive
        var j = GDRIVE[0], yy = 0.03; anchor = Math.max(meshH(j[0], j[1]), hAt(j[0], j[1])) + 0.17;
        frame(j[0], j[1], ga, function () { var Y = hex('#e6c229');
          [-5, 5].forEach(function (x) { B.add(P.box(), M4.trs(x, yy, 0, 0, 0.18, 0.02, 9), Y, MT.paint); }); [-4.5, 4.5].forEach(function (z) { B.add(P.box(), M4.trs(0, yy, z, 0, 10, 0.02, 0.18), Y, MT.paint); });
          [-1, 1].forEach(function (d) { for (var c = -8; c <= 8; c += 2.2) {   // criss-cross lines clipped to the 10 x 9 box
            var t0 = -1e9, t1 = 1e9, ux = 0.7071, uz = d * 0.7071, ox = c * 0.7071, oz = -d * c * 0.7071;
            [[ox, ux, 5], [oz, uz, 4.5]].forEach(function (q) { var a0 = (-q[2] - q[0]) / q[1], a1 = (q[2] - q[0]) / q[1]; t0 = Math.max(t0, Math.min(a0, a1)); t1 = Math.min(t1, Math.max(a0, a1)); });
            if (t1 - t0 < 0.5) continue; var tm = (t0 + t1) / 2;
            B.add(P.box(), M4.trs(ox + ux * tm, yy, oz + uz * tm, Math.atan2(ux, uz), 0.14, 0.02, t1 - t0), Y, MT.paint); } });
        });
        anchor = null;
      })();
      for (var gi = 0; gi < GDRIVE.length - 1; gi++) {
        var p0 = GDRIVE[gi], p1 = GDRIVE[gi + 1], ddx = p1[0] - p0[0], ddz = p1[1] - p0[1], DL = Math.hypot(ddx, ddz), nx = ddz / DL, nz = -ddx / DL;
        ribbon(p0[0], p0[1], p1[0], p1[1], 6.5, road, MT.asphalt, gi > 0 ? 2 : 0, gi < GDRIVE.length - 2 ? 2 : 0);
        ribbon(p0[0] + nx * 5, p0[1] + nz * 5, p1[0] + nx * 5, p1[1] + nz * 5, 2.4, hex('#cfc6b4'), MT.paving, 1, 1);   // footpath up the hill
        for (var t = 6; t < DL; t += 12) [-1, 1].forEach(function (e) { var o = e < 0 ? -6 : 8.5; tree(p0[0] + ddx * t / DL + nx * o, p0[1] + ddz * t / DL + nz * o, 1.1); });   // the tree-lined avenue
      }
      self.spots.gate = [gx + Math.sin(ga) * 6, 0, gz + Math.cos(ga) * 6]; self.spots.gates = self.spots.gate;
    })();
    var GROUNDS = [[-140, 112, -240, 8], [-64, 58, -6, 10], [HOCKEY[0] - 50, HOCKEY[0] + 50, HOCKEY[1] - 58, HOCKEY[1] + 58], [TENNIS[0] - 48, TENNIS[0] + 48, TENNIS[1] - 38, TENNIS[1] + 38], [-176, -144, -82, -50]].concat(PAVE.map(function (r) { return [r[0] - 2, r[2] + 2, r[1] - 2, r[3] + 2]; })).concat([[46, 64, -112, 30], [56, 108, -112, -104], [-100, -48, 20, 30], [-74.5, -51.5, -50.5, -6], [-50.6, -36.4, -35.4, -4.5], [-40, -12, -150, -84], [-40, 16, -83, -77.5], [-40, 16, -44, -40.5], [-12, 16, -150, -144], [10, 16, -144, -84], [-34, -10, -127, -109]]);   // ...and the visitor-entrance court
    function onGrounds(x, z, m) {
      m = m || 0; for (var i = 0; i < GROUNDS.length; i++) { var g = GROUNDS[i]; if (x > g[0] - m && x < g[1] + m && z > g[2] - m && z < g[3] + m) return true; }
      if (orOut(x, z, [FLD.cx, FLD.cz, FLD.W / 2, FLD.L / 2, FLD.ang]) < 2 + m) return true;
      return false;
    }
    self.onGrounds = onGrounds;
    self.pavedAt = function (x, z, m) { for (var i = 1; i < GROUNDS.length; i++) { var g = GROUNDS[i]; if (x > g[0] - m && x < g[1] + m && z > g[2] - m && z < g[3] + m) return true; } return false; };   // hard surfaces only (not the whole campus)
    function nearRoad(x, z, m) { return [ROAD, LANE, PDRIVE, GDRIVE, LOOP, LOOPX[0], LOOPX[1], WROAD, EROAD].some(function (pts) { for (var i = 0; i < pts.length - 1; i++) { var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < m) return true; } return false; }); }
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
      anchor = null;
      // the rest of the club from the map: Northridge Boathouse and the ERBC Launch Shed at their real footprints, and the towpath
      (F.boathouses || []).slice(1).forEach(function (poly, k) {
        var cx = 0, cz = 0; poly.slice(0, 4).forEach(function (p) { cx += p[0] / 4; cz += p[1] / 4; });
        var e1 = Math.hypot(poly[1][0] - poly[0][0], poly[1][1] - poly[0][1]), e2 = Math.hypot(poly[2][0] - poly[1][0], poly[2][1] - poly[1][1]), ang = Math.atan2(poly[1][0] - poly[0][0], poly[1][1] - poly[0][1]);
        var gy = Math.max(hAt(cx, cz), WATER_Y + 0.9); anchor = gy;
        frame(cx, cz, ang, function () { box(0, 0, 0, e2, 5.2, e1, hex(k ? '#9aa3a8' : '#c9b89c'), 0, true); roof(0, 5.2, 0, e2, e1, false, hex('#4b5563'), 0.45); box(0, 0.2, e1 / 2 + 0.05, e2 * 0.7, 3.6, 0.1, hex('#3d4b57'), 0, false); });
        anchor = null;
      });
      if (F.towpath) for (var tpI = 0; tpI < F.towpath.length - 1; tpI++) ribbon(F.towpath[tpI][0], F.towpath[tpI][1], F.towpath[tpI + 1][0], F.towpath[tpI + 1][1], 2.6, hex('#bfb49d'), MT.paving, 1, 1);
      var sp = tp(0, 0); self.spots.boathouse = [sp[0], 0, sp[1]]; var wp = tp(30, 6); self.boatWater = [wp[0], wp[1], ang]; var pq = tp(22, -2); self.spots.pontoon = [pq[0], 1.3, pq[1]];
      // the rowing course: the longest straight run of open water from the pontoon (clear of both banks by 12 m)
      (function () {
        var best = null;
        for (var a = 0; a < 360; a += 3) {
          var r = a * Math.PI / 180, ux = Math.sin(r), uz = Math.cos(r), L = 0;
          while (L < 600) { var x = wp[0] + ux * (L + 1), z = wp[1] + uz * (L + 1); if (waterDist(x, z) > -12 || outOfBounds(x, z)) break; L += 1; }
          if (!best || L > best.len) best = { x: wp[0], z: wp[1], ux: ux, uz: uz, len: L };
        }
        // the widest lane offset that stays in the water all the way
        var half = 0; for (var o = 1; o <= 14; o++) { var ok = true; for (var t = 0; t <= best.len; t += 5) [-1, 1].forEach(function (e) { if (waterDist(best.x + best.ux * t + best.uz * o * e, best.z + best.uz * t - best.ux * o * e) > -3) ok = false; }); if (!ok) break; half = o; }
        best.half = half; self.rowCourse = best;
      })();
    })();
    // ---- trees, hedges and reeds where the satellite shows them ----
    (function () {
      var cx = self.complex, n = 0;
      (BC.TREES || []).forEach(function (t, i) {   // from the architects' site plan: woodland, wooded banks, parkland trees
        var x = t[0], z = t[1], dw = waterDist(x, z);
        if (dw < 3 || outOfBounds(x, z) || self.pavedAt(x, z, 3) || nearRoad(x, z, 5) || (self.inBuilding && self.inBuilding(x, z)) || (x > cx[0] - 6 && x < cx[1] + 6 && z > cx[2] - 6 && z < cx[3] + 6) || Math.hypot(x - BOAT[0], z - BOAT[1]) < 24 || Math.hypot(x - TOWER.x, z - TOWER.z) < 22) return;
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

    this.buildCourses(PB, rand);
    // lift everything that was placed at ground level onto the hillside
    self.gems.forEach(function (g) { g.y += liftAt(g.x, g.z); });
    self.cores.forEach(function (c) { c.y += liftAt(c.x, c.z); });
    self.movers.forEach(function (m) { var l = liftAt(m.bx, m.bz); m.by += l; m.y += l; });
    (self.pads || []).forEach(function (p) { if (p.y < 0.5) p.y += liftAt(p.x, p.z); });
    var seenSpot = new Set(); Object.keys(self.spots).forEach(function (k) { var sp = self.spots[k]; if (!sp || seenSpot.has(sp)) return; seenSpot.add(sp); if (sp[1] < 0.5) sp[1] += liftAt(sp[0], sp[2]); });
    var solidAt = function (x, z, m) { return self.near(x, z).some(function (c) { return c.bottom < 1.2 && c.top > 0.3 && x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m; }) || (self.complex && x > self.complex[0] && x < self.complex[1] && z > self.complex[2] && z < self.complex[3] && !(x > -39 && x < 42 && z > -161 && z < -63)); };
    self.crates.forEach(function (c) { c.y = liftAt(c.x, c.z); if (!solidAt(c.x, c.z, 1.2) && !inLough(c.x, c.z)) return; for (var k = 1; k < 60; k++) { var a = k * 2.4, r = 3 + k * 1.5, nx = c.x + Math.sin(a) * r, nz = c.z + Math.cos(a) * r; if (!solidAt(nx, nz, 1.2) && !inLough(nx, nz)) { c.x = nx; c.z = nz; return; } } });
    this.mesh = R.upload(B); this.propMesh = PB.count ? R.upload(PB) : null;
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
    course('justice', [-176, 1.3, 30], [-180, 18, -12], 10, '#c8a2ff', { title: 'West Lawn Scaffold', abs: true });
    course('campus', [20, 1.3, 108], [-26, 20, 112], 10, '#54a0ff', { title: 'Campus Scaffold' });
    course('wilds', [-34, 1.3, 36], [-44, 24, 58], 9, '#48dbfb', { title: 'Skyfields Scaffold', wiggle: 4 });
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
    for (var b = 0; b < 7; b++) {   // seven tapering blades of different heights, leaning out
      var a = b / 7 * Math.PI * 2 + 0.4 + (b % 2) * 0.3, h = 0.32 + ((b * 5) % 7) * 0.06, lean = 0.1 + (b % 3) * 0.07, ox = Math.cos(a) * 0.07, oz = Math.sin(a) * 0.07;
      var px = -Math.sin(a) * 0.032, pz = Math.cos(a) * 0.032;
      var A = [ox - px, 0, oz - pz], Bv = [ox + px, 0, oz + pz], C = [ox * 2 + Math.cos(a) * lean, h, oz * 2 + Math.sin(a) * lean];
      tuft.p.push(A, Bv, C, Bv, A, C); tuft.n.push(up, up, up, up, up, up);
    }
    function blocked(x, z, lawnOk) {
      var r = Math.hypot(x, z);
      if (r > BC.ISLAND_R - 4 || waterDist(x, z) < 3 || (self.nearRoad && self.nearRoad(x, z, 6.2)) || (self.inBuilding && self.inBuilding(x, z))) return true;
      if (!lawnOk && self.districtAt(x, z)) return true;
      if (Math.abs(r - RING) < 3.4 || (lawnOk ? self.pavedAt(x, z, 0.5) : (self.onGrounds && self.onGrounds(x, z, 1)))) return true;
      for (var i = 1; i < DISTRICTS.length - 1; i++) { var d = DISTRICTS[i], L = Math.hypot(d.x, d.z), ux = d.x / L, uz = d.z / L, pr = x * ux + z * uz; if (pr > 0 && pr < L && Math.abs(-x * uz + z * ux) < 4.6) return true; }
      var cs = self.near(x, z); for (var k = 0; k < cs.length; k++) { var c = cs[k]; if (x > c.x0 - 0.3 && x < c.x1 + 0.3 && z > c.z0 - 0.3 && z < c.z1 + 0.3 && c.bottom < 0.5) return true; }
      return false;
    }
    function onTurf(x, z) { var L = self.pitchList || []; for (var q = 0; q < L.length; q++) { var p = L[q], dx = x - p.x, dz = z - p.z, ca = Math.cos(p.ang), sa = Math.sin(p.ang);
      if (Math.abs(dx * ca - dz * sa) < p.w / 2 + 6 && Math.abs(dx * sa + dz * ca) < p.d / 2 + p.ig + 6) return true; } return false; }
    var placed = 0;
    // clumps of tufts, thickest round the school and along the drive, thinning out across the fields
    for (var i = 0; i < 60000 && placed < 15000; i++) {
      var near = rand() < 0.7, x = near ? -20 + (rand() * 2 - 1) * 230 : (rand() * 2 - 1) * BC.ISLAND_R, z = near ? -40 + (rand() * 2 - 1) * 260 : (rand() * 2 - 1) * BC.ISLAND_R;
      if (blocked(x, z) || onTurf(x, z)) continue;
      var dryT = rand() < 0.2, shade = 0.72 + rand() * 0.4, col = dryT ? [0.52 * shade, 0.58 * shade, 0.3 * shade, 0] : [0.3 * shade, 0.5 * shade, 0.22 * shade, 0];
      for (var k2 = 0; k2 < 3 && placed < 15000; k2++) {
        var cx = x + (rand() - 0.5) * 1.4, cz = z + (rand() - 0.5) * 1.4, s = 0.6 + rand() * 0.7;
        G.add(tuft, M4.trs(cx, hAt(cx, cz), cz, rand() * 6.3, s, s * (0.8 + rand() * 0.6), s), col, 17);
        placed++;
      }
    }
    this.grassBuilder = G; this.grassMesh = null;   // (only uploaded if the GPU grass field isn't available)
    // data for the GPU grass field: terrain heights on the terrain mesh's own grid, and where grass grows (and how long it is)
    (function () {
      var hD = new Uint8Array(256 * 256 * 4);
      for (var j = 0; j < 201; j++) for (var i = 0; i < 201; i++) { var h = hAt(i * 8 - 800, j * 8 - 800), v = Math.max(0, Math.min(65535, Math.round((h + 64) / 128 * 65535))), o = (j * 256 + i) * 4; hD[o] = v >> 8; hD[o + 1] = v & 255; }
      var RES = 720, X0 = -800, SZ = 1600, mD = new Uint8Array(RES * RES * 4), t0 = Date.now();
      for (var mj = 0; mj < RES; mj++) for (var mi = 0; mi < RES; mi++) {
        var x = X0 + (mi + 0.5) / RES * SZ, z = X0 + (mj + 0.5) / RES * SZ, o2 = (mj * RES + mi) * 4;
        if (waterDist(x, z) < 7 || blocked(x, z, true) || onTurf(x, z)) continue;   // match turf is close-mown: no long blades on it
        var hh = hAt(x, z), fx = x - FLD.cx, fz = z - FLD.cz, onPitch = Math.abs(fx * FLD.ux + fz * FLD.uz) < FLD.L / 2 && Math.abs(-fx * FLD.uz + fz * FLD.ux) < FLD.W / 2;
        mD[o2 + 2] = 255; mD[o2 + 3] = onPitch ? 0 : hh > -1.5 ? 40 : 255;   // pitches and the school lawns are mown; the hillside is long grass
      }
      self.grassData = { h: hD, m: mD, res: RES, box: [X0, X0, SZ] }; self.grassBuildMs = Date.now() - t0;
    })();
    this.grassTris = G.count / 3;
  };

  // ---- physics query used by the player ----
  World.prototype.collide = function (o, r, h) {   // o: {x,y,z,vy, onGround}
    o.onGround = false;
    var floor = -50, d = Math.hypot(o.x, o.z), dt = Math.hypot(o.x - TOWER.x, o.z - TOWER.z);
    var onIsland = !inLough(o.x, o.z) && !outOfBounds(o.x, o.z), onTowerIsland = dt < 25, onBridge = false;
    if (outOfBounds(o.x, o.z)) { o.x = Math.max(-785, Math.min(785, o.x)); o.z = Math.max(-785, Math.min(785, o.z)); }
    // the hillside only counts as a floor when you are on it or just above it: a thin strip of hillside at a doorway, a threshold or a
    // joint between slabs must never snap someone on a lower floor up through the building (or drop them from a higher one)
    if ((onIsland || onTowerIsland) && !(this.underBase && this.underBase(o.x, o.z))) { var th = hAt(o.x, o.z); if (o.y >= th - 0.6 - Math.max(0, -(o.vy || 0)) * 0.05) floor = th; }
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
