/* The grounds and outside details as the architects' renders show them (the display boards: Site Overview, Portora House View,
   Staff Entrance, Pupil Entrance, Rear Elevation, Courtyard View, Upper Courtyard, Visitor Entrance), placed on the Proposed Site
   Plan's surfaces: parked cars in marked bays in the west (staff) and east car parks, the visitors' entrance pavilion with the
   school's name and crest, ERGS letters at both entrances, picnic tables in the upper courtyard, rooflights on the flat roofs.
   Called by js/world.js while it builds the school, with its builders and collider grid. */
(function (BC) {
  BC.dressing = function (c) {
    var B = c.B, G = c.G, cols = c.cols, P = c.P, M4 = c.M4, MT = c.MT, hex = c.hex, gA = c.groundAt, clsAt = c.clsAt, S = c.S;
    var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(20231);
    function at(x, z, ry, lx, lz) { var ca = Math.cos(ry), sa = Math.sin(ry); return [x + lx * ca + lz * sa, z - lx * sa + lz * ca]; }
    function bx(x, y, z, sx, sy, sz, ry, col, mat, kind) { B.add(P.box(), M4.trs(x, y, z, ry || 0, sx, sy, sz), col, mat);
      if (kind) cols.add(x, z, sx / 2, sz / 2, ry || 0, y - sy / 2, y + sy / 2, kind); }
    // (road paint: a flat strip laid on the tarmac itself - the drawn ground plus the asphalt's 7 cm - in half-metre pieces that follow
    //  its rise and fall, a few millimetres proud so it never sinks into it or floats above it)
    var UP = [0, 1, 0];
    function paintStrip(x0, z0, x1, z1, w, col) { var dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 0.05) return; var nx = -dz / L * w / 2, nz = dx / L * w / 2, n = Math.max(1, Math.ceil(L / 0.5));
      var sh = c.meshH || gA, lift = c.meshH ? 0.077 : 0.077;
      for (var i = 0; i < n; i++) { var a = [x0 + dx * i / n, z0 + dz * i / n], b = [x0 + dx * (i + 1) / n, z0 + dz * (i + 1) / n], ya = sh(a[0], a[1]) + lift, yb = sh(b[0], b[1]) + lift;
        B.add({ p: [[a[0] - nx, ya, a[1] - nz], [a[0] + nx, ya, a[1] + nz], [b[0] + nx, yb, b[1] + nz], [a[0] - nx, ya, a[1] - nz], [b[0] + nx, yb, b[1] + nz], [b[0] - nx, yb, b[1] - nz]], n: [UP, UP, UP, UP, UP, UP] }, M4.ident(), col, MT.paint); } }
    function hitAny(x, z, r, y0, y1, kinds) {   // anything solid already there?
      return cols.near(x, z).some(function (k) { if (kinds.indexOf(k.kind) < 0 || k.y1 < y0 || k.y0 > y1) return false;
        var l = cols.local(k, x, z); return Math.abs(l[0]) < k.hw + r && Math.abs(l[1]) < k.hd + r; }); }

    // ---------------- cars, in marked bays ----------------
    var CARC = ['#c9ccd0', '#eceeee', '#7d8186', '#2f3338', '#c9ccd0', '#eceeee', '#a7abb0', '#56595e', '#1e3c6e', '#7fa8d6', '#b3261e', '#e8a3a0', '#f2c230', '#d9d4c7', '#8a8f95', '#e2e3e1'].map(hex);
    var TYRE = hex('#1c1d1f'), GLS = hex('#1a2028'), LINE = hex('#e9e9e4'), WHEELM = P.cyl(12);
    var CABC = {};
    function cabin(rf, rb) {   // a unit prism: a 1 x 1 base, its top drawn in 8% each side and in from the front (rf) and back (rb) - a car's glasshouse
      var k = rf + ',' + rb; if (CABC[k]) return CABC[k];
      var o = { p: [], n: [] }, A = [-0.5, 0, -0.5], Bq = [0.5, 0, -0.5], C = [0.5, 0, 0.5], D = [-0.5, 0, 0.5], a = [-0.42, 1, -0.5 + rb], b = [0.42, 1, -0.5 + rb], c = [0.42, 1, 0.5 - rf], d = [-0.42, 1, 0.5 - rf];
      function q(p0, p1, p2, p3) { var u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], v = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1, m = [-n[0] / l, -n[1] / l, -n[2] / l];
        n = [n[0] / l, n[1] / l, n[2] / l]; o.p.push(p0, p1, p2, p0, p2, p3, p0, p2, p1, p0, p3, p2); o.n.push(n, n, n, n, n, n, m, m, m, m, m, m); }   // (both windings)
      q(D, C, c, d); q(Bq, A, a, b); q(C, Bq, b, c); q(A, D, d, a); q(a, d, c, b);
      return (CABC[k] = o);
    }
    function car(x, z, ry, bayL) {
      var y = gA(x, z), col = CARC[Math.floor(rnd() * CARC.length)], L = Math.min(4.2 + rnd() * 0.5, (bayL || 9) - 0.35), Wd = 1.78, hb = 0.62 + rnd() * 0.12, cab = 0.5;
      function part(lx, ly, lz, sx, sy, sz, cl, mt) { var p = at(x, z, ry, lx, lz); B.add(P.box(), M4.trs(p[0], y + ly, p[1], ry, sx, sy, sz), cl, mt); }
      // (a modern hatchback or saloon: a body with a sloping bonnet and boot, a glasshouse raked front and back under a flat roof,
      //  bumpers, wheel arches, a pair of headlamps and tail lamps, number plates, mirrors, door shut lines, alloy wheels)
      var DKP = hex('#22262b'), TRIM = hex('#3a3f45'), CHR = hex('#c9ced3'), hatch = rnd() < 0.55;
      function rpart(lx, ly, lz, sx, sy, sz, cl, mt, r) { var p = at(x, z, ry, lx, lz); B.add(P.rbox(r || 0.2), M4.trs(p[0], y + ly, p[1], ry, sx, sy, sz), cl, mt); }
      rpart(0, 0.3 + hb / 2, 0, Wd, hb, L - 0.1, col, MT.gloss, 0.22);                         // body: pressed panels, every edge rounded
      rpart(0, 0.3 + hb - 0.04, L / 2 - 0.6, Wd - 0.08, 0.1, 0.95, col, MT.gloss, 0.4);        // (the bonnet's rounded nose)
      var cl0 = hatch ? -0.4 : -0.15, cL = hatch ? L * 0.62 : L * 0.52, rf = 0.3, rb = hatch ? 0.1 : 0.26, CABP = cabin(rf, rb);
      var cq = at(x, z, ry, 0, cl0); B.add(CABP, M4.trs(cq[0], y + 0.3 + hb, cq[1], ry, Wd - 0.1, cab, cL), GLS, MT.glass);   // the glasshouse: screens raked, sides tucked in
      var rq = at(x, z, ry, 0, cl0 + cL * (rb - rf) / 2); B.add(P.rbox(0.35), M4.trs(rq[0], y + 0.3 + hb + cab + 0.02, rq[1], ry, (Wd - 0.1) * 0.84 + 0.04, 0.07, cL * (1 - rf - rb) + 0.08), col, MT.gloss);   // roof
      [-1, 1].forEach(function (e) {   // bumpers, lamps, plates
        rpart(0, 0.42, e * (L / 2 - 0.02), Wd - 0.04, 0.22, 0.16, DKP, MT.paint, 0.35);
        part(0, 0.43, e * (L / 2 + 0.045), 0.52, 0.11, 0.01, e > 0 ? hex('#f4f4f0') : hex('#f2c21a'), MT.paint);
        [-1, 1].forEach(function (k) { part(k * (Wd / 2 - 0.25), 0.66, e * (L / 2 - 0.05), 0.34, 0.1, 0.1, e > 0 ? hex('#eef2f5') : hex('#b31217'), e > 0 ? MT.glass : MT.paint); });
        part(e * (Wd / 2 + 0.06), 0.3 + hb + 0.06, cl0 + cL * 0.36, 0.12, 0.09, 0.18, col, MT.gloss);   // mirrors
        part(e * (Wd / 2 + 0.002), 0.55, 0.0, 0.01, 0.38, L - 0.6, TRIM, MT.paint);                     // rubbing strip / sills
        part(e * (Wd / 2 + 0.003), 0.3 + hb * 0.55, cl0 + 0.05, 0.01, hb * 0.6, 0.02, DKP, MT.paint);   // door shut line
      });
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (w) { var p = at(x, z, ry, w[0] * (Wd / 2 - 0.12), w[1] * (L / 2 - 0.78));
        B.add(WHEELM, M4.trs(p[0], y + 0.32, p[1], ry, 0.64, 0.22, 0.64, 0, Math.PI / 2), TYRE, MT.paint);
        var h2 = at(x, z, ry, w[0] * (Wd / 2 - 0.005), w[1] * (L / 2 - 0.78)); B.add(WHEELM, M4.trs(h2[0], y + 0.32, h2[1], ry, 0.42, 0.02, 0.42, 0, Math.PI / 2), CHR, MT.metal);   // alloy
        var a2 = at(x, z, ry, w[0] * (Wd / 2 - 0.02), w[1] * (L / 2 - 0.78)); B.add(P.box(), M4.trs(a2[0], y + 0.68, a2[1], ry, 0.06, 0.08, 0.86), DKP, MT.paint); });   // arch lip
      cols.add(x, z, Wd / 2, L / 2, ry, y, y + 0.3 + hb + cab, 7);
    }
    // a row of bays: bay centres from (x0,z0) along u for n bays at 2.5 m; each bay 4.8 m deep across it, a car in most
    function bays(O, u, d, t0, t1, cls) {
      var v = [u[1], -u[0]], ry = Math.atan2(v[0], v[1]), n = 0;
      for (var t = t0; t <= t1; t += 2.5) {
        var cx = O[0] + u[0] * t + v[0] * d, cz = O[1] + u[1] * t + v[1] * d;
        var ok = [[0, 0], [-1.1, -2.2], [1.1, -2.2], [-1.1, 2.2], [1.1, 2.2]].every(function (q) { var p = [cx + u[0] * q[0] + v[0] * q[1], cz + u[1] * q[0] + v[1] * q[1]]; return cls.indexOf(clsAt(p[0], p[1])) >= 0 && !c.inFoot(p[0], p[1]); });
        if (!ok || hitAny(cx, cz, 1.0, gA(cx, cz) - 1, gA(cx, cz) + 2, [1, 2, 6, 7, 8])) continue;
        n++;
        [-1.25, 1.25].forEach(function (e) {   // the bay's white side lines
          var lx = cx + u[0] * e, lz = cz + u[1] * e; paintStrip(lx - v[0] * 2.4, lz - v[1] * 2.4, lx + v[0] * 2.4, lz + v[1] * 2.4, 0.09, LINE); });
        if (rnd() < 0.8) car(cx + u[0] * (rnd() - 0.5) * 0.25, cz + u[1] * (rnd() - 0.5) * 0.25, ry + (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 0.06);
      }
      return n;
    }
    var nb = 0;
    // the bays and the road markings exactly as the landscape architects' plan draws them (data/grounds2.js: every enclosed bay,
    //  the angled bays by the pitches, the lines, arrows and hatching on the roads), a car in most bays
    var GD = BC.GROUNDS2 || {};
    // (each line painted only where it lies on the road or car park as the game lays it - a plan line that runs on over a verge, a
    //  median or a lawn stops at the kerb; north of the school, where the ground is the aerial photograph's, as drawn)
    var ROADC = [3, 4, 5, 9], nm = 0;
    // (only the car parks' bay lines: the rest of the plan's line-work on the drives - kerb edges, hatching, arrows read as lines -
    //  painted as white lines that made no sense on the road, so it is left off)
    var BAYS = GD.bays || [];
    function nearBay(x, z) { for (var i = 0; i < BAYS.length; i++) { var b = BAYS[i]; if (Math.abs(b[0] - x) < 4 && Math.abs(b[1] - z) < 4 && Math.hypot(b[0] - x, b[1] - z) < 4) return true; } return false; }
    function bayLine(m) { var L = Math.hypot(m[2] - m[0], m[3] - m[1]), n = Math.max(1, Math.round(L)), k = 0; for (var i = 0; i <= n; i++) if (nearBay(m[0] + (m[2] - m[0]) * i / n, m[1] + (m[3] - m[1]) * i / n)) k++; return k / (n + 1) > 0.6; }
    (GD.marks || []).filter(bayLine).forEach(function (m) { var dx = m[2] - m[0], dz = m[3] - m[1], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / 0.25)), run = -1;
      function ok(t) { var x = m[0] + dx * t, z = m[1] + dz * t; return !c.inFoot(x, z) && (z < -330 || ROADC.indexOf(clsAt(x, z)) >= 0); }
      function paint(t0, t1) { if ((t1 - t0) * L < 0.4) return; paintStrip(m[0] + dx * t0, m[1] + dz * t0, m[0] + dx * t1, m[1] + dz * t1, 0.1, LINE); nm++; }
      for (var k = 0; k <= n; k++) { var t = k / n, o = ok(t); if (o && run < 0) run = t; if ((!o || k === n) && run >= 0) { paint(run, o ? t : Math.max(run, t - 1 / n)); run = -1; } } });
    // (a car only in a whole bay on the car park's own surface - never half on a verge or a footway - and one to a bay: where two bays
    //  read off the plan overlap, the first; each car square in its bay, centred, nose in or reversed in)
    var PARKED = [], ASPH = [3, 4, 5, 9];
    (GD.bays || []).forEach(function (b) {
      var x = b[0], z = b[1], ry = b[2], bw = b[3] || 2.4, bl = b[4] || 4.8; if (c.inFoot(x, z)) return;
      var whole = [[0, 0], [-0.4, -0.42], [0.4, -0.42], [-0.4, 0.42], [0.4, 0.42]].every(function (q) { var p = at(x, z, ry, q[0] * bw, q[1] * bl); return ASPH.indexOf(clsAt(p[0], p[1])) >= 0 && !c.inFoot(p[0], p[1]); });
      if (!whole || PARKED.some(function (p) { return Math.hypot(p[0] - x, p[1] - z) < 2.1; })) return;
      if (!GD.bays.some(function (o) { var d = Math.hypot(o[0] - x, o[1] - z); return d > 1.5 && d < 3.2; })) return;   // (a bay alone, in no row: a misread)
      nb++; PARKED.push([x, z]);
      if (rnd() < 0.74 && !hitAny(x, z, 0.9, gA(x, z) - 1, gA(x, z) + 2, [1, 2, 6, 7, 8])) car(x, z, ry + (rnd() < 0.5 ? 0 : Math.PI), bl);
    });

    // ---------------- block letters (a 5 x 7 font, merged into runs) ----------------
    var FONT = { A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
      E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
      H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'], I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
      K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
      M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
      O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
      S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
      V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'], Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'] };
    // text standing on a line from (x,z) along heading ry (letters face the +z side of that heading), baseline at y, cap height h
    function letters(text, x, y, z, ry, h, depth, col, mat, solid) {
      var px = h / 7, adv = px * 6, w = text.length * adv - px, lx0 = -w / 2;
      text.split('').forEach(function (ch, i) { var g = FONT[ch]; if (!g) return;
        g.forEach(function (row, r) { var j = 0; while (j < 5) { if (row[j] !== '1') { j++; continue; } var k = j; while (k < 5 && row[k] === '1') k++;
          var p = at(x, z, ry, lx0 + i * adv + (j + k) / 2 * px, 0); bx(p[0], y + (6.5 - r) * px, p[1], (k - j) * px, px, depth, ry, col, mat); j = k; } });
        if (solid) { var q = at(x, z, ry, lx0 + i * adv + 2.5 * px, 0); cols.add(q[0], q[1], 2.5 * px, depth / 2, ry, y, y + h, 1); } });
    }

    // ---------------- the school crest (data/crest.js), built as rows of coloured runs standing proud of a wall ----------------
    function crest(x, y, z, ry, h) {
      var C = BC.CREST; if (!C) return; var px = h / C.h, pal = C.pal.map(hex);
      // (one flat face per run of a colour - the crest at the full resolution of its image)
      var nx = Math.sin(ry), nz = Math.cos(ry), n = [nx, 0, nz];
      C.rows.forEach(function (row, r) { if (!row) return; row.split(';').forEach(function (t) { var q = t.split(',').map(Number);
        var a0 = at(x, z, ry, (q[0] - C.w / 2) * px, 0.014), a1 = at(x, z, ry, (q[0] + q[1] - C.w / 2) * px, 0.014), y0 = y + (C.h - r - 1) * px, y1 = y0 + px * 1.04;
        var P1 = [a0[0], y0, a0[1]], P2 = [a1[0], y0, a1[1]], P3 = [a1[0], y1, a1[1]], P4 = [a0[0], y1, a0[1]];
        B.add({ p: [P1, P2, P3, P1, P3, P4], n: [n, n, n, n, n, n] }, M4.ident(), pal[q[2]], MT.paint); B.add({ p: [P1, P3, P2, P1, P4, P3], n: [n, n, n, n, n, n] }, M4.ident(), pal[q[2]], MT.paint); }); });
    }
    // ---------------- the visitors' entrance pavilion (9202; the Visitor Entrance render) ----------------
    (function () {
      var y0 = gA(-45, -4.6), CONC = hex('#d8d6d0'), BOARD = hex('#b4b0a7'), SLAT = hex('#ece9e1'), FASC = hex('#dcdcd8'), RF = hex('#45464a');
      var R0 = y0 + 3.4, R1 = y0 + 4.08;
      [[-50.23, -5.6], [-50.23, -8.43], [-42.95, -5.6], [-42.95, -8.6], [-48.41, -8.6]].forEach(function (p) {
        var yp = Math.min(y0, gA(p[0], p[1])) - 0.4; bx(p[0], (yp + R0) / 2, p[1], 0.3, R0 - yp, 0.3, 0, CONC, MT.concrete, 1); });
      // 9202 Elevation 01 (non-material change application LA10/2023/1606/F, item 5): the board-marked concrete wall (9) rises
      //  1.2 m above the canopy, the school crest on it - shield, crown, castle, laurel wreath and scroll, 2.6 m across, centred
      //  2.0 m above the floor; the school's name along the right of the fascia (4: Prefa aluminium, bronze)
      var yb0 = Math.min(y0, gA(-48.5, -5.3), gA(-45.5, -5.3), gA(-47, -5.3)) - 0.6;   // (down into the ground in front, which falls away from the porch: it stood on nothing)
      bx(-47.0, (yb0 + R1 + 1.2) / 2, -5.6, 3.14, R1 + 1.2 - yb0, 0.3, 0, BOARD, MT.concrete, 1);
      crest(-47.0, y0 + 0.62, -5.44, 0, 2.75);
      for (var i = 0; i < 11; i++) bx(-45.36 + i * 0.2235, (y0 + 0.35 + R0) / 2, -5.6, 0.07, R0 - y0 - 0.35, 0.25, 0, SLAT, MT.paint);   // white fins
      FASC = hex('#bfae8e');
      bx(-44.9, (R0 + R1) / 2 - 0.04, -7.28, 11.39, R1 - R0 - 0.08, 4.05, 0, FASC, MT.metal, 4);       // soffit and fascia (its east end over the path in to the court: cantilevered)
      bx(-44.9, R1 - 0.04, -7.28, 11.39, 0.08, 4.05, 0, RF, MT.roof);
      letters('ENNISKILLEN ROYAL GRAMMAR SCHOOL', -43.35, R0 + 0.05, -5.24, 0, 0.29, 0.03, hex('#e9e6de'), MT.paint, false);
      for (var sl = 0; sl < 10; sl++) bx(-50.0 + sl * 0.175, y0 + 0.4, -5.6, 0.05, 0.78, 0.06, 0, hex('#b08a62'), MT.wood);   // the slatted timber panel in the west bay
      bx(-49.13, y0 + 0.81, -5.6, 1.72, 0.05, 0.08, 0, hex('#b08a62'), MT.wood, 1);
      // the ERGS sign on its plinth wall at the street, angled to the approach; and VISITOR ENTRANCE along the planter's front
      var e = [-53.2, -2.4], ey = gA(e[0], e[1]); bx(e[0], ey + 0.35, e[1], 5.2, 0.7, 0.5, -0.12, hex('#cfccc4'), MT.concrete, 1);
      letters('ERGS', e[0], ey + 0.7, e[1] + 0.05, -0.12, 1.5, 0.28, hex('#3b3836'), MT.metal, true);
      var vy = gA(-32.5, -2.2); bx(-32.5, vy + 0.3, -2.35, 8.6, 0.6, 0.35, 0, hex('#cfccc4'), MT.concrete, 1);
      letters('VISITOR ENTRANCE', -32.5, vy + 0.08, -2.15, 0, 0.42, 0.06, hex('#3b3836'), MT.metal, false);
    })();
    // ---------------- ERGS letters at the pupils' entrance (Pupil Entrance render): on the plaza by the sports block's corner ----------------
    (function () { var x = -47.5, z = -131.5, y = gA(x, z); if (c.inFoot(x, z)) return;
      letters('ERGS', x, y, z, Math.PI + 0.3, 1.9, 0.35, hex('#3b3836'), MT.metal, true); })();

    // ---------------- school buses at the drop-off (Staff Entrance and Site Overview renders) ----------------
    // (the bus bays along the drive's east kerb, as the landscape plan draws them: the bay between the kerb and the carriageway's edge
    //  line - the lines along it run at 19.4 deg to the grid, data/grounds2.js - the buses square in it, facing the way the traffic runs)
    var BU = [-0.333, 0.943], BN = [0.943, 0.333];
    [-173.5, -159.5].forEach(function (ub, i) {
      var x = BU[0] * ub + BN[0] * -99.2, z = BU[1] * ub + BN[1] * -99.2, y = gA(x, z), ry = Math.atan2(-BU[0], -BU[1]), col = hex(i === 1 ? '#f0f0ec' : '#e8b818');
      if (c.inFoot(x, z)) return;
      function bl(lx, yy, lz, w, h, d, cl, mt, kind) { var p = at(x, z, ry, lx, lz); bx(p[0], yy, p[1], w, h, d, ry, cl, mt, kind); }
      bl(0, y + 1.85, 0, 2.5, 2.4, 11.5, col, MT.gloss, 7);
      bl(0, y + 0.55, 0, 2.46, 0.5, 11.3, hex('#2b2f35'), MT.paint);                                   // (the skirt and bumpers)
      bl(0, y + 3.1, 0.5, 2.3, 0.12, 10.6, hex(i === 1 ? '#dcdcd8' : '#d4a515'), MT.paint);            // (a rounded roof line)
      bl(0, y + 3.25, 1.2, 1.6, 0.3, 2.6, hex('#c8ccd0'), MT.metal);                                   // (the roof air-conditioning pod)
      [-1, 1].forEach(function (e) { bl(e * 1.255, y + 2.25, 0.3, 0.02, 0.95, 10.0, GLS, MT.glass);   // windows down each side, pillars between
        for (var k = 0; k < 6; k++) bl(e * 1.262, y + 2.25, -4.3 + k * 1.75, 0.02, 0.95, 0.12, hex('#1d2126'), MT.paint); });
      bl(0, y + 2.05, -5.76, 2.3, 1.45, 0.02, GLS, MT.glass);                                         // the windscreen
      var DSP = hex('#ff9f1c'); bl(0, y + 2.95, -5.77, 1.9, 0.26, 0.02, [DSP[0], DSP[1], DSP[2], 0.8], MT.paint); bl(0, y + 2.25, 5.76, 2.1, 0.9, 0.02, GLS, MT.glass);   // destination display (lit); rear window
      bl(-1.258, y + 1.55, -4.55, 0.02, 2.1, 1.1, hex('#2f3d48'), MT.glass);                          // the door, by the driver - on the kerb side
      [-1, 1].forEach(function (e) { bl(e * 0.85, y + 0.95, -5.77, 0.34, 0.16, 0.02, hex('#f4f4ee'), MT.glass); bl(e * 0.95, y + 0.95, 5.77, 0.22, 0.3, 0.02, hex('#b31217'), MT.paint);
        bl(e * 1.42, y + 2.35, -5.5, 0.08, 0.45, 0.14, hex('#1d2126'), MT.paint); });                 // lamps, mirrors
      [[-1, -3.6], [1, -3.6], [-1, 3.4], [1, 3.4]].forEach(function (w) { var p = at(x, z, ry, w[0] * 1.05, w[1]), q = at(x, z, ry, w[0] * 1.21, w[1]);
        B.add(WHEELM, M4.trs(p[0], y + 0.5, p[1], ry, 1.0, 0.3, 1.0, 0, Math.PI / 2), TYRE, MT.paint);
        B.add(WHEELM, M4.trs(q[0], y + 0.5, q[1], ry, 0.6, 0.02, 0.6, 0, Math.PI / 2), hex('#b8bec4'), MT.metal); }); });
    if (c.FOREST) [[-53, -158], [-48.5, -153], [-55, -151.5], [-50, -160.5]].forEach(function (t, i) { var y = gA(t[0], t[1]); if (clsAt(t[0], t[1]) > 2) return;
      c.FOREST.add(t[0], y, t[1], 'young', 1.0 + 0.1 * (i % 2), 900 + i); cols.add(t[0], t[1], 0.25, 0.25, 0, y - 1, y + 3, 6); });

    // ---------------- picnic tables in the upper courtyard (Upper Courtyard and Portora House View renders) ----------------
    var TIMB = hex('#c8a37a'), FRM = hex('#3a3c3f'), nt = 0;
    function table(x, z, ry) { var y = gA(x, z);
      function p(lx, ly, lz, sx, sy, sz, cl, mt) { var q = at(x, z, ry, lx, lz); B.add(P.box(), M4.trs(q[0], y + ly, q[1], ry, sx, sy, sz), cl, mt); }
      p(0, 0.75, 0, 2.2, 0.05, 0.62, TIMB, MT.wood);                                              // top
      [-0.65, 0.65].forEach(function (e) { p(0, 0.45, e, 2.2, 0.04, 0.26, TIMB, MT.wood); });     // benches
      [-0.85, 0.85].forEach(function (e) { p(e, 0.38, 0, 0.05, 0.74, 1.4, FRM, MT.metal); p(e, 0.22, 0, 0.05, 0.05, 1.5, FRM, MT.metal); });   // X-legs (as frames)
      cols.add(x, z, 1.1, 0.8, ry, y, y + 0.78, 7); nt++; }
    for (var tz = -54; tz <= -34; tz += 2.6) for (var tx = -27; tx <= 4; tx += 3.4) {
      var x = tx + (Math.floor((tz + 54) / 2.6) % 2) * 1.2, z = tz, y = gA(x, z), k = clsAt(x, z);
      if (Math.abs(y) > 0.35 || (k !== 6 && k !== 10) || c.inFoot(x, z)) continue;
      if (hitAny(x, z, 1.5, y - 0.5, y + 2.5, [1, 2, 3, 4, 5, 6, 7, 8])) continue;
      table(x, z, 0);
    }

    // ---------------- rooflights on the flat roofs (the aerial renders) ----------------
    var KERB = hex('#c9ccce'), GLZ = hex('#e9eef0'), nr = 0;
    function roofAbove(x, z, y) { var best = null;
      cols.near(x, z).forEach(function (k) { if (k.kind !== 4 || k.y1 < y + 2.2) return; var l = cols.local(k, x, z); if (Math.abs(l[0]) > k.hw || Math.abs(l[1]) > k.hd) return; if (!best || k.y1 < best.y1) best = k; });
      if (!best || best.y1 - best.y0 > 0.45) return null;   // (a pitched roof: none)
      var floorBetween = cols.near(x, z).some(function (k) { if (k.kind !== 3 || k.y1 <= y + 1 || k.y1 >= best.y0 - 0.2) return false; var l = cols.local(k, x, z); return Math.abs(l[0]) <= k.hw && Math.abs(l[1]) <= k.hd; });
      return floorBetween ? null : best.y1; }
    function rooflight(x, z, top, ry, w, l) {
      bx(x, top + 0.18, z, w + 0.2, 0.36, l + 0.2, ry, KERB, MT.metal);
      G.add(P.box(), M4.trs(x, top + 0.42, z, ry, w, 0.14, l), GLZ, MT.glass); nr++; }
    function partAng(x, z) { var a = 0; S.parts.forEach(function (p) { if (p.kind !== 'nb') return; var an = p.ang || 0, ca = Math.cos(an), sa = Math.sin(an), lx = x * ca - z * sa, lz = x * sa + z * ca;
      if (p.levels.some(function (L) { return (L.floor || []).some(function (f) { return lx > f[0] && lx < f[2] && lz > f[1] && lz < f[3]; }); })) a = an; }); return a; }
    var done = [];
    S.rooms.forEach(function (r) {
      var x = r[0], z = r[1], y = r[2], area = r[5] || 0; if (area < 60) return;
      if (done.some(function (d) { return Math.hypot(d[0] - x, d[1] - z) < 6; })) return;
      var top = roofAbove(x, z, y); if (top === null) return; done.push([x, z]);
      var a = partAng(x, z);
      if (/Sports Hall$/.test(r[3])) {   // three long strip rooflights down the hall
        [-6, 0, 6].forEach(function (e) { var p = at(x, z, a, -2, e); rooflight(p[0], p[1], top, a + Math.PI / 2, 1.5, 16); }); return; }
      var side = Math.sqrt(area), nx = Math.max(1, Math.min(4, Math.round(side / 5.5))), nz = Math.max(1, Math.min(3, Math.round(side / 7)));
      for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++) {
        var p = at(x, z, a, (i - (nx - 1) / 2) * 4.2, (j - (nz - 1) / 2) * 4.6), t2 = roofAbove(p[0], p[1], y);
        if (t2 === null || Math.abs(t2 - top) > 0.1) continue;
        if (hitAny(p[0], p[1], 0.9, top - 0.1, top + 2, [1, 8])) continue;
        rooflight(p[0], p[1], top, a, 1.3, 2.4); }
    });
    if (window.console) console.log('[dressing] bays ' + nb + ', lines ' + nm + ', picnic tables ' + nt + ', rooflights ' + nr);
  };
})(window.BC = window.BC || {});
