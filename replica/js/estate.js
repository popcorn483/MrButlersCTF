/* The rest of the Lough Shore estate, from photographs: Portora Castle's ruins on the south bank of the Erne narrows (the 1613
   bawn with its round flankers and the ruined house across its west end), the Portora boathouse of Enniskillen Royal Boat Club
   with its pontoon and boats, the rugby pitches with their posts and the rugby pavilion, and the Portora gate screen - four
   Corinthian columns paired under entablatures with tall wrought-iron gates - at the drive's junction with the main road. */
(function (BC) {
  'use strict';
  var R2 = function (a) { return [Math.cos(a), -Math.sin(a)]; };
  // sites in world metres (x north, z east), placed from the satellite trace geo-referenced to Google's place markers (the
  // game's BC.SITE.feat, the same frame) and, for the pitches and their pavilions, from the landscape architects' plan
  function rect(cx, cz, hw, hd, a) { var c = Math.cos(a), s = Math.sin(a); return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(function (p) { return [cx + p[0] * c + p[1] * s, cz - p[0] * s + p[1] * c]; }); }
  var PA = -0.195;   // the pitches' grid (the Proposed Site Plan's slabs run 11 degrees off the world's axes)
  var SITES = {
    castle: { x: 26.5, z: -599, a: 0 },                      // on the south bank by Portora Lock (marker 40.3, -599.2), its river wall along the water
    boat: [{ x: 137.0, z: 92.25, a: -0.126, w: 14.7, l: 21.5, kind: 'shed' },     // the club's three buildings (traced footprints)
           { x: 139.3, z: 53.6, a: -0.15, w: 12.5, l: 13.4, kind: 'club' },
           { x: 145.8, z: 38.6, a: -0.107, w: 12.1, l: 10.3, kind: 'shed2' }],
    // three pitches on one levelled field, their slabs fitted to the plan: [half width, half length] of each slab, the pitch inside it
    // (refitted to the Proposed Site Plan's three slabs, Dec 2026: no overlaps; levelled at the playing fields' height by the lough -
    //  EU-DEM spot heights round them 44-49 m AOD - the nearest pitch to the school a little shorter, as on site)
    pitches: [{ x: -72.6, z: -611.0, y: -25.1, a: PA, s: [38.7, 56.6], X: 35, Z: 50, G: 8 },
              { x: -114.5, z: -522.3, y: -25.1, a: PA + Math.PI / 2, s: [33.8, 58.4], X: 30, Z: 45, G: 8 },
              { x: -116.7, z: -427.8, y: -25.1, a: PA, s: [39.4, 58.7], X: 35, Z: 46, G: 8 }],
    pavilions: [{ x: -52.6, z: -403.6, y: -24.2 }, { x: -58.4, z: -381.2, y: -23.6 }, { x: -64.6, z: -357.5, y: -23.4 }],
    gates: { x: -27.2, z: 219.0, a: 0.357 }                  // across the drive where it leaves the road (gates marker)
  };
  BC.ESTATE_PADS = [[rect(26.5, -599, 15, 18, 0), -25.6, 16], [rect(139, 69, 10, 40, -0.12), -25.3, 6]]
    .concat(SITES.pitches.map(function (p) { return [rect(p.x, p.z, p.s[0] + 2, p.s[1] + 2, p.a), p.y, 16]; }))
    .concat(SITES.pavilions.map(function (p) { return [rect(p.x, p.z, 8, 13, PA), p.y, 6]; }));
  BC.ESTATE_GRASS = SITES.pitches.map(function (p) { return rect(p.x, p.z, p.s[0] + 4, p.s[1] + 4, p.a); }).concat([rect(26.5, -599, 14, 17, 0)]);
  BC.ESTATE_SITES = SITES;

  BC.estate = function (ctx) {
    var B = ctx.B, cols = ctx.cols, hex = ctx.hex, MT = ctx.MT, M4 = BC.M4, P = BC.P, PR = ctx.PRIMS, ground = ctx.groundAt;
    function frame(s) { var c = Math.cos(s.a), sn = Math.sin(s.a); return function (lx, lz) { return [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c]; }; }
    function box(F, a, lx, lz, w, d, y0, y1, col, mat, kind) { var c = F(lx, lz); B.add(kind === 4 || (kind === 3 && y1 - y0 < 0.6) ? BC.P.box() : PR.topSides, M4.trs(c[0], (y0 + y1) / 2, c[1], a, w, y1 - y0, d), col, mat); if (kind) cols.add(c[0], c[1], w / 2, d / 2, a, y0, y1, kind); }
    function rnd(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
    function wav(u, sd) { return 0.5 + 0.5 * (Math.sin(u * 0.55 + sd) * 0.6 + Math.sin(u * 1.7 + sd * 1.7) * 0.3 + (rnd(Math.floor(u * 3) + sd) - 0.5) * 0.2); }   // a broken wall top: slow, with a little rubble

    // ---------- Portora Castle ----------
    (function () {
      var S = SITES.castle, F = frame(S), a = S.a, y = ground(S.x, S.z), ST = [hex('#a39d90'), hex('#979184'), hex('#aaa396'), hex('#9c9588')];
      var W = 20, D = 25, T = 1.0;                                       // the bawn: 22 m across the river, 26 m along it
      function ragged(lx0, lz0, lx1, lz1, h0, h1, seed) {               // a rubble wall, its top broken
        var L = Math.hypot(lx1 - lx0, lz1 - lz0), n = Math.max(1, Math.round(L / 0.5)), ang = a - Math.atan2(lz1 - lz0, lx1 - lx0);
        for (var i = 0; i < n; i++) { var t = (i + 0.5) / n, h = h0 + (h1 - h0) * wav(t * L, seed);
          box(F, ang, lx0 + (lx1 - lx0) * t, lz0 + (lz1 - lz0) * t, L / n + 0.02, T, y - 1, y + Math.max(0.6, h), ST[(seed + (i >> 3)) % 4], MT.rock, 1); }
      }
      ragged(-W / 2, -D / 2, -W / 2, D / 2, 2.4, 3.8, 3);   // land side
      ragged(W / 2, -D / 2, W / 2, -2, 2.6, 3.6, 17); ragged(W / 2, 2, W / 2, D / 2, 2.6, 3.6, 29);   // river side, its gate
      ragged(-W / 2, D / 2, W / 2, D / 2, 1.8, 3.4, 41);     // the east end
      // the four flankers: round towers at the corners, hollow, their tops ruined to different heights
      [[-W / 2, -D / 2, 7.2], [W / 2, -D / 2, 5.0], [W / 2, D / 2, 3.4], [-W / 2, D / 2, 6.1]].forEach(function (t, k) {
        var r = 2.9, n = 18;
        for (var i = 0; i < n; i++) { var th = i / n * 6.283, c = [t[0] + Math.cos(th) * r, t[1] + Math.sin(th) * r];
          var h = t[2] * (0.7 + 0.3 * wav(i * 0.9, k * 5)); if (k === 2 && i > 11) h *= 0.35;
          box(F, a - th, c[0], c[1], 1.06, 0.95, y - 1, y + h, ST[(k + (i >> 2)) % 4], MT.rock, 1); }
        if (k % 2 === 0) [1.2, 3.6].forEach(function (yy) { var c = F(t[0] + (t[0] > 0 ? 1 : -1) * 3.35, t[1]); B.add(PR.topSides, M4.trs(c[0], y + yy + 0.4, c[1], a, 0.2, 0.7, 0.35), hex('#1b1a18'), MT.paint); });   // gun loops
      });
      // the house across the west end: three storeys, gables, its front largely fallen, window openings
      var HZ0 = -D / 2, HD = 7.5, HW = W, H = 10.8;
      function wallWithOpenings(lx0, lz0, lx1, lz1, hTop, opens, seed, gable) {
        var L = Math.hypot(lx1 - lx0, lz1 - lz0), n = Math.round(L / 0.6), ang = a - Math.atan2(lz1 - lz0, lx1 - lx0);
        for (var i = 0; i < n; i++) { var t = (i + 0.5) / n, u = t * L, top = hTop(u, L, i);
          if (gable) top += Math.max(0, (L / 2 - Math.abs(u - L / 2))) * 0.75;
          var segs = [[-1, top]];
          opens.forEach(function (o) { if (u > o[0] && u < o[0] + o[1]) { var nx = []; segs.forEach(function (s) { if (o[2] > s[0] && o[3] < s[1]) { nx.push([s[0], o[2]], [o[3], s[1]]); } else nx.push(s); }); segs = nx; } });
          segs.forEach(function (s) { if (s[1] - s[0] > 0.05) box(F, ang, lx0 + (lx1 - lx0) * t, lz0 + (lz1 - lz0) * t, L / n + 0.02, 1.1, y + s[0], y + s[1], ST[(seed + (i >> 3)) % 4], MT.rock, 1); });
        }
      }
      var win = []; [1.4, 5.2, 8.8].forEach(function (yy, r) { for (var u = 2.5; u < HW - 2; u += 4.2) win.push([u, 1.1, yy, yy + (r === 0 ? 1.6 : 1.9)]); });
      wallWithOpenings(-HW / 2, HZ0 + HD, HW / 2, HZ0 + HD, function (u, L, i) { var b = 2.6 + (H - 2.6) * (1 - Math.min(1, Math.max(0, (u - 4) / 3)) + Math.min(1, Math.max(0, (u - 13) / 4)) * 0.75); return b - wav(u, 3) * 1.4; }, win, 5, false);   // courtyard front, broken
      wallWithOpenings(-HW / 2, HZ0, HW / 2, HZ0, function (u, L, i) { return H - wav(u, 9) * 1.2; }, win.concat([[9.5, 2.2, -1, 2.6]]), 7, false);   // the outer wall, its door
      wallWithOpenings(-HW / 2, HZ0, -HW / 2, HZ0 + HD, function () { return H; }, [[3, 1.2, 5.4, 7.2]], 11, true);   // gable ends
      wallWithOpenings(HW / 2, HZ0, HW / 2, HZ0 + HD, function (u, L, i) { return H - 2 - wav(u, 21) * 3; }, [[3.2, 1.1, 5.2, 7.0]], 13, false);
      box(F, a, -HW / 2 + 0.6, HZ0 + HD / 2, 1.2, 1.6, y + H + 2.4, y + H + 4.6, ST[0], MT.rock, 1);   // a chimney stack on the gable
      // inside the bawn: grass; round it a gravel path; the heritage board
      box(F, a + 0.3, -W / 2 - 6, 0, 1.4, 0.08, y + 0.6, y + 1.5, hex('#2b4a3a'), MT.paint, 1); box(F, a + 0.3, -W / 2 - 6, 0, 0.08, 0.08, y, y + 0.9, hex('#3b3b3b'), MT.metal);
    })();

    function nrm(p, q, r) { var u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; return BC.norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); }
    function tri2(p, q, r, col, mat) { var n = nrm(p, q, r), m = [-n[0], -n[1], -n[2]]; B.add({ p: [p, q, r, p, r, q], n: [n, n, n, m, m, m] }, M4.ident(), col, mat); }
    // a pitched roof over a rectangle (ridge along local z) with its two gable triangles filled
    function pitched(F, a, yb, hw, hl, rise, ROOF, WALL, eave) {
      function V(lx, lz, yy) { var c = F(lx, lz); return [c[0], yy, c[1]]; }
      var h = hw + eave, l = hl + eave * 0.6, yr = yb + rise, A1 = V(-h, -l, yb - eave * rise / hw), A2 = V(-h, l, yb - eave * rise / hw), R1 = V(0, -l, yr), R2 = V(0, l, yr), B1 = V(h, -l, yb - eave * rise / hw), B2 = V(h, l, yb - eave * rise / hw);
      tri2(A1, A2, R2, ROOF, MT.slate); tri2(A1, R2, R1, ROOF, MT.slate); tri2(B1, R1, R2, ROOF, MT.slate); tri2(B1, R2, B2, ROOF, MT.slate);
      [-hl, hl].forEach(function (z) { tri2(V(-hw, z, yb), V(hw, z, yb), V(0, z, yr - 0.08), WALL, MT.render); });
      var c0 = F(0, 0); cols.add(c0[0], c0[1], hw, hl, a, yb, yr, 4);
    }

    // ---------- Portora Boat Club (Enniskillen Royal Boat Club since 2016): the boathouse on the bank below the school ----------
    //  from photographs of it from the river: the big boat shed - dark green profiled steel cladding over a pale block plinth, a
    //  shallow pitched roof with its ridge along the river, ENNISKILLEN ROYAL BOAT CLUB in gold letters along its river side with a
    //  row of oars mounted over them, a roller door in its downstream gable; beyond it the pale-clad clubhouse with its deck to the
    //  water, and a smaller pale shed with green doors
    (function () {
      var GRN = hex('#2f463a'), RIB = hex('#273c31'), PL = hex('#c2b9a4'), ROOF = hex('#4a4e53'), PALE = hex('#d9cdaa'), PALE2 = hex('#cbbd97'), GOLD = hex('#dcb85e', 0.15),
        DOOR = hex('#5b6368'), LW = -26.65, y0 = ground(139, 69);
      SITES.boat.forEach(function (S) {
        var F = frame(S), a = S.a, y = ground(S.x, S.z), hw = S.w / 2, hl = S.l / 2;   // local +x faces the river
        box(F, a, 0, 0, S.w + 0.6, S.l + 0.6, y - 1.2, y + 0.1, hex('#9d9a92'), MT.concrete, 3);
        var ux = -Math.sin(a), uz = -Math.cos(a), nx = Math.cos(a), nz = -Math.sin(a);   // (along the river face, and out of it)
        if (S.kind === 'shed') {
          var Hh = 4.6, PLh = 0.9;
          // walls: the plinth, the cladding over it (the river face, the land face, the two gables), ribs on the cladding
          [[hw, 0, 0.3, S.l], [-hw, 0, 0.3, S.l], [0, -hl, S.w, 0.3], [0, hl, S.w, 0.3]].forEach(function (w) {
            box(F, a, w[0], w[1], w[2], w[3], y, y + PLh, PL, MT.concrete, 1); box(F, a, w[0], w[1], w[2], w[3], y + PLh, y + Hh, GRN, MT.metal, 1); });
          for (var r = -hl + 0.5; r < hl; r += 0.9) { box(F, a, hw + 0.17, r, 0.05, 0.12, y + PLh, y + Hh, RIB, MT.metal); box(F, a, -hw - 0.17, r, 0.05, 0.12, y + PLh, y + Hh, RIB, MT.metal); }
          // the downstream gable: a wide roller door the boats come out through; a door for people at the end of the river face
          box(F, a, 0.6, hl + 0.17, 5.0, 0.12, y, y + 3.9, DOOR, MT.metal); for (var dr = 0; dr < 12; dr++) box(F, a, 0.6, hl + 0.24, 5.0, 0.02, y + 0.15 + dr * 0.31, y + 0.18 + dr * 0.31, hex('#4a5155'), MT.metal);
          box(F, a, hw + 0.17, hl - 1.6, 0.1, 1.0, y, y + 2.15, hex('#22302a'), MT.metal);
          pitched(F, a, y + Hh, hw, hl, S.w * 0.11, ROOF, GRN, 0.3);
          // the name, and the oars over it
          if (ctx.letters) { var pb = F(hw + 0.2, -0.8); ctx.letters('ENNISKILLEN ROYAL BOAT CLUB', pb, ux, uz, nx, nz, y + 2.0, 0.1, GOLD); }
          var BL = [hex('#151515'), hex('#f2c230'), hex('#c8202f')];
          for (var o = 0; o < 11; o++) { var oz = -hl + 2.4 + o * (S.l - 5.4) / 10, oc = F(hw + 0.25, oz);
            B.add(BC.P.box(), M4.trs(oc[0], y + 3.45, oc[1], a, 0.04, 1.3, 0.04), hex('#e8e2d0'), MT.wood);
            B.add(BC.P.box(), M4.trs(oc[0], y + 4.25, oc[1], a, 0.03, 0.42, 0.17), BL[0], MT.paint); B.add(BC.P.box(), M4.trs(oc[0] + nx * 0.01, y + 4.32, oc[1] + nz * 0.01, a, 0.03, 0.08, 0.17), BL[1 + (o % 2)], MT.paint); }
        } else if (S.kind === 'club') {   // the clubhouse: pale cladding, two floors, its deck along the water
          var H2 = 5.4;
          [[hw, 0, 0.3, S.l], [-hw, 0, 0.3, S.l], [0, -hl, S.w, 0.3], [0, hl, S.w, 0.3]].forEach(function (w) { box(F, a, w[0], w[1], w[2], w[3], y, y + 0.5, PL, MT.concrete, 1); box(F, a, w[0], w[1], w[2], w[3], y + 0.5, y + H2, PALE, MT.wood, 1); });
          for (var cb = -hl + 0.15; cb < hl; cb += 0.2) box(F, a, hw + 0.16, cb, 0.02, 0.03, y + 0.5, y + H2, PALE2, MT.wood);   // (vertical boarding)
          [-hl + 2.6, 0, hl - 2.6].forEach(function (wz, i) { box(F, a, hw + 0.17, wz, 0.06, 1.5, y + 3.0, y + 4.4, hex('#1d2a36'), MT.glass); box(F, a, hw + 0.18, wz, 0.08, 1.62, y + 2.95, y + 3.02, hex('#efece4'), MT.paint);
            if (i !== 1) box(F, a, hw + 0.17, wz, 0.06, 1.5, y + 0.9, y + 2.1, hex('#1d2a36'), MT.glass); else box(F, a, hw + 0.17, wz, 0.08, 1.8, y + 0.05, y + 2.3, hex('#3b4a41'), MT.paint); });
          pitched(F, a, y + H2, hw, hl, S.w * 0.18, ROOF, PALE, 0.35);
          // the deck along the river side, its rail
          box(F, a, hw + 1.1, 0, 2.0, S.l, y + 0.05, y + 0.3, hex('#8a6a4a'), MT.wood, 3);
          box(F, a, hw + 2.05, 0, 0.06, S.l, y + 1.25, y + 1.3, hex('#d9dde0'), MT.metal); box(F, a, hw + 2.05, 0, 0.03, S.l, y + 0.3, y + 1.25, hex('#c9ccd0'), MT.glass, 1);
          for (var pn = 0; pn < 7; pn++) box(F, a, hw + 2.05, -hl + pn * S.l / 6, 0.06, 0.06, y + 0.3, y + 1.3, hex('#d9dde0'), MT.metal);
        } else {   // the small shed: pale cladding, two green doors to the water
          var H3 = 3.6;
          [[hw, 0, 0.3, S.l], [-hw, 0, 0.3, S.l], [0, -hl, S.w, 0.3], [0, hl, S.w, 0.3]].forEach(function (w) { box(F, a, w[0], w[1], w[2], w[3], y, y + 0.5, PL, MT.concrete, 1); box(F, a, w[0], w[1], w[2], w[3], y + 0.5, y + H3, PALE, MT.wood, 1); });
          [-hl / 2, hl / 2].forEach(function (dz) { box(F, a, hw + 0.17, dz, 0.1, S.l / 2 - 1.2, y, y + 2.9, GRN, MT.metal); });
          pitched(F, a, y + H3, hw, hl, S.w * 0.14, ROOF, PALE, 0.3);
        }
      });
      // the hard standing between the sheds and the water, the pontoon on the river and the gangway down to it
      var Fy = frame({ x: 139, z: 69, a: -0.12 }), A = -0.12;
      box(Fy, A, 12.5, 0, 9, 72, y0 - 1.2, y0 + 0.05, hex('#a9a69e'), MT.concrete, 3);
      box(Fy, A, 21.5, 2, 3, 40, LW - 0.4, LW + 0.32, hex('#8a6a4a'), MT.wood, 3);
      for (var p = 0; p < 9; p++) B.add(P.cyl(8, 1, 1, true), M4.trs(Fy(23.1, -17 + p * 4.75)[0], LW, Fy(23.1, -17 + p * 4.75)[1], 0, 0.22, 2.4, 0.22), hex('#5c4a38'), MT.wood);
      for (var g = 0; g < 6; g++) box(Fy, A, 17.4 + g * 0.6, -10, 0.62, 1.4, LW - 0.2, y0 - g * (y0 - LW - 0.3) / 6, hex('#8a6a4a'), MT.wood, 3);
      // boats on their racks on the hard standing: long, slim shells, two tiers
      for (var r = 0; r < 6; r++) { var by = y0 + 0.8 + Math.floor(r / 3) * 0.55; box(Fy, A, 10.5 + (r % 3) * 1.4, 12, 0.45, 12.5, by, by + 0.28, [hex('#f0efe9'), hex('#e3c542'), hex('#2d5f9a')][r % 3], MT.paint); }
      [6, 18].forEach(function (o) { box(Fy, A, 12, o, 4.6, 0.08, y0 + 0.75, y0 + 0.8, hex('#5a5f66'), MT.metal); box(Fy, A, 12, o, 0.08, 0.08, y0, y0 + 1.6, hex('#5a5f66'), MT.metal, 1); });
    })();

    // ---------- the rugby pitches (three on levelled terraces, from the landscape plan) and their pavilions ----------
    (function () {
      var WH = hex('#f4f4f0');
      SITES.pitches.forEach(function (S, k) {
        var F = frame(S), a = S.a, y = S.y + 0.045;
        function ln(lx0, lz0, lx1, lz1, dash) {   // a painted line (dashed if asked)
          var L = Math.hypot(lx1 - lx0, lz1 - lz0), ang = a - Math.atan2(lz1 - lz0, lx1 - lx0) + Math.PI / 2, n = dash ? Math.floor(L / 3) : 1;
          for (var i = 0; i < n; i++) { var t0 = dash ? i / n : 0, t1 = dash ? t0 + 0.5 / n : 1, tm = (t0 + t1) / 2;
            box(F, ang, lx0 + (lx1 - lx0) * tm, lz0 + (lz1 - lz0) * tm, 0.12, L * (t1 - t0), y - 0.03, y, WH, MT.paint); }
        }
        var X = S.X, Z = S.Z, G = S.G;   // (senior: 70 m wide, 100 m between the try lines; the middle pitch a junior one)
        ln(-X, -Z - G, -X, Z + G); ln(X, -Z - G, X, Z + G);
        [-Z - G, -Z, -Z + 0.22 * 2 * Z, 0, Z - 0.22 * 2 * Z, Z, Z + G].forEach(function (z) { ln(-X, z, X, z); });
        [-10, 10].forEach(function (z) { ln(-X, z, X, z, true); });
        [-X + 5, -X + 15, X - 15, X - 5].forEach(function (x) { ln(x, -Z + 5, x, Z - 5, true); });
        [-Z + 5, Z - 5].forEach(function (z) { ln(-X + 5, z, X - 5, z, true); });
        [-Z, Z].forEach(function (zg) {   // H posts: uprights 5.6 m apart, crossbar at 3 m, padded at the foot
          [-2.8, 2.8].forEach(function (o) { var c = F(o, zg); B.add(P.cyl(8, 1, 1, true), M4.trs(c[0], y + 6, c[1], 0, 0.12, 12, 0.12), WH, MT.paint);
            B.add(P.cyl(8, 1, 1, true), M4.trs(c[0], y + 0.9, c[1], 0, 0.42, 1.8, 0.42), hex(k % 2 ? '#c8202f' : '#1d3f8f'), MT.paint); cols.add(c[0], c[1], 0.2, 0.2, 0, y, y + 12, 1); });
          box(F, a, 0, zg, 5.6, 0.12, y + 2.94, y + 3.06, WH, MT.paint);
        });
      });
      // the pavilions on the path along the pitches' north side: single storey, brick, pitched roofs; the middle one the clubhouse
      SITES.pavilions.forEach(function (S, k) {
        var F = frame({ x: S.x, z: S.z, a: PA }), a = PA, py = S.y, BR = hex('#7a5646'), CR = hex('#e4e0d6'), hw = 5, hl = 9.8;
        box(F, a, 0, 0, 10.6, 20.2, py - 1.2, py + 0.15, hex('#a7a296'), MT.concrete, 3);
        [[hw, 0, 0.3, 2 * hl], [-hw, 0, 0.3, 2 * hl], [0, -hl, 2 * hw, 0.3], [0, hl, 2 * hw, 0.3]].forEach(function (w) { box(F, a, w[0], w[1], w[2], w[3], py + 0.15, py + 3.1, BR, MT.brick, 1); });
        for (var i = 0; i < 4; i++) { var zc = -7.2 + i * 4.8; box(F, a, -hw - 0.04, zc, 0.1, 1.8, py + 1.7, py + 2.6, hex('#22303c'), MT.glass); if (i % 2 === 0) box(F, a, -hw - 0.05, zc + 2.4, 0.1, 1.0, py + 0.15, py + 2.2, hex(k === 1 ? '#1d3f8f' : '#7a1f2b'), MT.paint); }
        pitched(F, a, py + 3.1, hw, hl, 1.6, hex('#3f4348'), BR, 0.4);
        if (k === 1 && ctx.letters) ctx.letters('RUGBY', F(-hw - 0.1, 0), Math.sin(a), Math.cos(a), -Math.cos(a), Math.sin(a), py + 2.75, 0.06, CR);
      });
    })();

    // ---------- the Portora gate screen ----------
    (function () {
      var S = SITES.gates, F = frame(S), a = S.a, gy = ground(S.x, S.z), STN = hex('#a29e95'), CAP = hex('#b3aea3'), IRON = hex('#16181a');
      function column(lx) { var c = F(lx, 0);
        B.add(PR.topSides, M4.trs(c[0], gy + 0.4, c[1], a, 1.0, 0.8, 1.0), STN, MT.ashlar);                       // plinth
        B.add(P.cyl(14, 1, 1, false), M4.trs(c[0], gy + 0.95, c[1], 0, 0.84, 0.3, 0.84), CAP, MT.ashlar);         // base mouldings
        B.add(P.cyl(14, 0.88, 1, false), M4.trs(c[0], gy + 3.85, c[1], 0, 0.66, 5.5, 0.66), STN, MT.ashlar);       // shaft, slightly tapered
        for (var q = 0; q < 3; q++) B.add(P.cyl(12, 1.12, 1, false), M4.trs(c[0], gy + 6.85 + q * 0.28, c[1], q * 0.4, 0.66 + q * 0.12, 0.3, 0.66 + q * 0.12), CAP, MT.ashlar);   // Corinthian capital (acanthus tiers)
        B.add(PR.topSides, M4.trs(c[0], gy + 7.75, c[1], a, 0.98, 0.12, 0.98), CAP, MT.ashlar);
        cols.add(c[0], c[1], 0.5, 0.5, a, gy, gy + 7.8, 1); }
      [[-4.3, -3.0], [3.0, 4.3]].forEach(function (pr) {   // two pairs, each under its entablature
        column(pr[0]); column(pr[1]); var m = (pr[0] + pr[1]) / 2;
        box(F, a, m, 0, 2.5, 1.05, gy + 7.81, gy + 8.45, STN, MT.ashlar); box(F, a, m, 0, 2.75, 1.25, gy + 8.45, gy + 8.75, CAP, MT.ashlar); });
      // the carriage gates between the pairs: tall wrought-iron leaves, spear-headed bars, scrollwork band
      [-1, 1].forEach(function (s) { for (var b = 0; b < 13; b++) { var lx = s * (0.25 + b * 0.2); box(F, a, lx, 0, 0.035, 0.035, gy + 0.1, gy + 4.6 - Math.abs(b - 6) * 0.06, IRON, MT.metal); }
        [0.4, 2.2, 4.1].forEach(function (hh) { box(F, a, s * 1.45, 0, 2.6, 0.05, gy + hh, gy + hh + 0.06, IRON, MT.metal); }); });
      cols.add(F(0, 0)[0], F(0, 0)[1], 2.7, 0.1, a, gy, gy + 4.6, 1);
      // railings on low walls either side, to cut-stone piers; the school's name on the left pier
      [-1, 1].forEach(function (s) { box(F, a, s * 8.0, 0, 7, 0.5, gy - 0.5, gy + 0.6, STN, MT.ashlar, 1);
        for (var b = 0; b < 34; b++) box(F, a, s * (4.8 + b * 0.19), 0, 0.03, 0.03, gy + 0.6, gy + 2.3, IRON, MT.metal);
        box(F, a, s * 8.0, 0, 7, 0.04, gy + 2.15, gy + 2.2, IRON, MT.metal);
        box(F, a, s * 11.8, 0, 1.2, 1.2, gy - 0.5, gy + 2.6, hex('#c7c1b2'), MT.ashlar, 1); box(F, a, s * 11.8, 0, 1.35, 1.35, gy + 2.6, gy + 2.8, CAP, MT.ashlar); });
      box(F, a, -11.8, 0.62, 0.9, 0.05, gy + 1.3, gy + 2.1, hex('#2a2c30'), MT.paint);
      if (ctx.letters) { var ux = Math.cos(a), uz = -Math.sin(a), nx = Math.sin(a), nz = Math.cos(a); ctx.letters('PORTORA', F(-11.8, 0.66), ux, uz, nx, nz, gy + 1.8, 0.018, hex('#e8e2cf')); ctx.letters('ROYAL SCHOOL', F(-11.8, 0.66), ux, uz, nx, nz, gy + 1.55, 0.014, hex('#e8e2cf')); }
    })();
  };
})(window.BC = window.BC || {});
