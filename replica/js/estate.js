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
  // Portora Castle's outline in world metres, read off the aerial photograph (Dec 2026): the bawn's corners, the house's courtyard wall
  var CASTLE_PTS = { W: [41.91, -625.76], N: [67.67, -629.15], Hn: [66.70, -620.96], Hw: [44.79, -617.43], E: [65.02, -606.7], S: [49.79, -602.94],
    fW: [41.2, -626.6], fS: [49.2, -602.0], fN: [68.6, -630.3], path: [[-2.53, -615.31], [12.19, -616.54], [40.97, -612.61], [46.0, -612.0]], board: [38.5, -610.0] };
  var YARD = { x: 146.0, z: 58.0, a: -0.10 };
  var BOAT_YARD_POLY = [[136.81,19.39],[153.6,21.0],[154.0,29.8],[156.85,30.95],[150.37,95.62],[133.35,93.92],[136.1,66.55],[128.63,65.81],[132.03,31.98],[135.51,32.32]];   // (the paved ground round the club's three buildings, as the aerial has it)   // (the boat club's yard frame: x out to the river, the quay's edge at x = 8.1 - see SITES.boat)
  var SITES = {
    castle: { x: 58.0, z: -614.4, a: 0 },                     // (in the courtyard: the scaffolding to the boss arena stands in it, the arena's deck over the house)                      // on the south bank by Portora Lock (marker 40.3, -599.2), its river wall along the water
    // the club's three buildings, their walls (v190: measured on Bing's level-21 aerial photographs (Maxar), 0.053 m a pixel - the
    //  roofs' unshadowed river and downstream edges, less the eaves; the boat shed's land side under the trees taken from its ridge,
    //  6 m in from the river eave. The site plan's outlines had them up to 7 m east and the shed 4 m too wide)
    boat: [{ x: 141.6, z: 79.0, a: -0.1374, w: 10.6, l: 19.3, kind: 'shed' },
           { x: 139.0, z: 40.0, a: -0.106, w: 13.6, l: 11.9, kind: 'club' },
           { x: 144.8, z: 26.4, a: -0.076, w: 15.4, l: 11.1, kind: 'shed2' }],
    // three pitches on one levelled field: their fields of play from OpenStreetMap's pitch outlines (try line to try line, touchline
    //  to touchline), which the aerial photograph confirms to a metre (the H posts stand on their ends: Bing/Maxar imagery, Dec 2026);
    //  levelled at the playing fields' height by the lough (EU-DEM spot heights round them 44-49 m AOD)
    pitches: [{ x: -59.61, z: -606.76, y: -25.1, a: -0.2507, X: 32.78, Z: 51.16, G: 5 },
              { x: -109.71, z: -523.7, y: -25.1, a: 1.3667, X: 31.78, Z: 48.79, G: 6 },
              { x: -114.3, z: -433.11, y: -25.1, a: -0.216, X: 35.16, Z: 42.65, G: 8 }],
    // the pavilion: on the pitches' side of Castle Lane, against the lane at the east touchline of the pitch nearest the school, a gravel
    //  lay-by for cars along the lane north of it (traced from the aerial: a brown-roofed block along the lane, a white flat-roofed L
    //  on its pitch side, a grey-blue cabin at its south end). Local frame: z along the lane (towards the school), x towards the lane.
    pavilion: { x: -58.2, z: -472.44, y: -25.1, a: -0.3595 },
    // Castle Lane's houses: three two-storey red-brick pairs in a row on the lane's east side, their brown roofs' ridges along it,
    //  a flat-roofed outhouse at the back of each by its south gable, back gardens to the field hedge (traced from the aerial)
    laneHouses: [{ x: -52.27, z: -402.91, y: -23.6 }, { x: -58.49, z: -380.81, y: -23.4 }, { x: -64.7, z: -358.55, y: -22.0 }],
    gates: { x: -23.785, z: 204.85, a: 0.2975 }             // (the Portora gate screen, placed from Google Street View (Sept 2025) by triangulating its two column pairs
                                                              //  from two points on Lough Shore Road: pair centres (-27.64, 206.03) and (-19.93, 203.67), 8.05 m apart,
                                                              //  the line at bearing 37 deg - where the landscape plan marks them - the end pier at (-31.22, 207.56))
  };
  SITES.pitches.forEach(function (p) { p.s = [p.X + 3, p.Z + p.G + 3]; });   // (the levelled slab: 3 m round the in-goals and touchlines)
  function prect(P, lx0, lz0, lx1, lz1) { var c = Math.cos(P.a), s = Math.sin(P.a); return [[lx0, lz0], [lx1, lz0], [lx1, lz1], [lx0, lz1]].map(function (q) { return [P.x + q[0] * c + q[1] * s, P.z - q[0] * s + q[1] * c]; }); }
  BC.ESTATE_PADS = [[[[35, -610], [35.5, -633], [69, -638], [72.5, -627], [79.5, -573], [73, -570.5], [67.5, -597], [56, -596.5], [44, -597.5]], -24.55, 12, 'over'],   // (the castle's terrace and the lock's bank: two metres above the water, level with the lock's copings - kept so at the water's edge)
     //  (v215: just the mown terrace round the bawn and the strip along the lock - the meadows round it rising away to the hill,
     //   not one 80 m shelf at the castle's level)
     [BOAT_YARD_POLY, -25.3, 6]]   // (the boat club's yard, v190: the paved ground round the three buildings as the aerial has it - YARD below)
    .concat(SITES.pitches.map(function (p) { return [rect(p.x, p.z, p.s[0] + 2, p.s[1] + 2, p.a), p.y, 16]; }))
    .concat([[prect(SITES.pavilion, -8, -30, 4.5, 16), SITES.pavilion.y, 6]])
    .concat(SITES.laneHouses.map(function (h) { h.a = -0.2847; return [prect(h, -9.5, -11, 11, 15), h.y, 5]; }));
  BC.PITCHES = SITES.pitches; BC.BOAT_YARD = YARD; BC.BOAT_YARD_POLY = BOAT_YARD_POLY;   // (for the game's achievements: try line to try line - js/play.js)
  BC.ESTATE_GRASS = SITES.pitches.map(function (p) { return rect(p.x, p.z, p.s[0] + 4, p.s[1] + 4, p.a); }).concat([[[36, -630], [73, -635], [70, -600], [45, -597]]]);
  BC.ESTATE_SITES = SITES;

  BC.estate = function (ctx) {
    var B = ctx.B, cols = ctx.cols, hex = ctx.hex, MT = ctx.MT, M4 = BC.M4, P = BC.P, PR = ctx.PRIMS, ground = ctx.groundAt;
    function frame(s) { var c = Math.cos(s.a), sn = Math.sin(s.a); return function (lx, lz) { return [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c]; }; }
    function box(F, a, lx, lz, w, d, y0, y1, col, mat, kind) { var c = F(lx, lz); B.add(kind === 4 || (kind === 3 && y1 - y0 < 0.6) ? BC.P.box() : PR.topSides, M4.trs(c[0], (y0 + y1) / 2, c[1], a, w, y1 - y0, d), col, mat); if (kind) cols.add(c[0], c[1], w / 2, d / 2, a, y0, y1, kind); }
    function rnd(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
    function wav(u, sd) { return 0.5 + 0.5 * (Math.sin(u * 0.55 + sd) * 0.6 + Math.sin(u * 1.7 + sd * 1.7) * 0.3 + (rnd(Math.floor(u * 3) + sd) - 0.5) * 0.2); }   // a broken wall top: slow, with a little rubble

    // ---------- Portora Castle ----------
    //  traced from the aerial photograph (Bing / Maxar, 0.1 m) and drawn from photographs of it: the 1613 bawn - an irregular
    //  four-sided courtyard (gravelled) - with the ruined three-storey house across its north-west end, two round flankers whole to
    //  about 5 m on its west and south corners, the stump of a third by the river at the house's north end, the courtyard's low
    //  rubble walls on its other sides with a gap to the river, a gravel path round its outside and the path in from the field
    (function () {
      var ST = [hex('#a29f97'), hex('#99968e'), hex('#aaa79f'), hex('#9d9a91')], GRAV = hex('#9b7d6a'), PATHC = hex('#9a958c'), C = CASTLE_PTS;   // (grey limestone rubble; the courtyard's red-brown gravel; the grey path round)
      // (a ruined top: breaks a metre or so apart, not a jitter every slice)
      function wav(u, sd) { return 0.5 + 0.5 * (Math.sin(u * 0.45 + sd) * 0.62 + Math.sin(u * 1.05 + sd * 1.7) * 0.26 + (rnd(Math.floor(u * 0.8) + sd * 7) - 0.5) * 0.24); }
      // (the drums: the walls run into them, not through their rooms)
      var DRUMS = [[C.fW, 3.4], [C.fN, 3.4], [C.fS, 3.4]];
      // a length of wall from p (its centre line) to q, th thick, its foot at yb and its broken top running from ya (at p) to yb2 (at q):
      //  the top slopes between the breaks as a ruin's does, instead of stepping block by block
      function slab(p, q, th, ylo0, ylo1, yt0, yt1, col) {
        var dx = q[0] - p[0], dz = q[1] - p[1], L2 = Math.hypot(dx, dz); if (L2 < 1e-3) return; var nx = -dz / L2 * th / 2, nz = dx / L2 * th / 2;
        var P0 = [p[0] + nx, ylo0, p[1] + nz], P1 = [q[0] + nx, ylo1, q[1] + nz], P2 = [q[0] - nx, ylo1, q[1] - nz], P3 = [p[0] - nx, ylo0, p[1] - nz];
        var T0 = [p[0] + nx, yt0, p[1] + nz], T1 = [q[0] + nx, yt1, q[1] + nz], T2 = [q[0] - nx, yt1, q[1] - nz], T3 = [p[0] - nx, yt0, p[1] - nz];
        var mid = [(p[0] + q[0]) / 2, (ylo0 + yt0 + ylo1 + yt1) / 4, (p[1] + q[1]) / 2];
        function face(A, B2, Cc, D) { var u = [B2[0] - A[0], B2[1] - A[1], B2[2] - A[2]], v = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]], n = BC.norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
          var fc = [(A[0] + Cc[0]) / 2 - mid[0], (A[1] + Cc[1]) / 2 - mid[1], (A[2] + Cc[2]) / 2 - mid[2]];
          if (n[0] * fc[0] + n[1] * fc[1] + n[2] * fc[2] < 0) { var t = B2; B2 = D; D = t; n = [-n[0], -n[1], -n[2]]; }
          B.add({ p: [A, B2, Cc, A, Cc, D], n: [n, n, n, n, n, n] }, M4.ident(), col, MT.rock); }
        face(P0, P1, T1, T0); face(P3, T3, T2, P2); face(T0, T1, T2, T3); face(P0, T0, T3, P3); face(P1, P2, T2, T1);
      }
      function ring(c, r0, r1, tA, tB, yb, ytA, ytB, col) {
        function V(rr, t, y) { return [c[0] + Math.cos(t) * rr, y, c[1] + Math.sin(t) * rr]; }
        var oA0 = V(r1, tA, yb), oB0 = V(r1, tB, yb), oB1 = V(r1, tB, ytB), oA1 = V(r1, tA, ytA), iA0 = V(r0, tA, yb), iB0 = V(r0, tB, yb), iB1 = V(r0, tB, ytB), iA1 = V(r0, tA, ytA);
        var tm = (tA + tB) / 2, no = [Math.cos(tm), 0, Math.sin(tm)], ni = [-no[0], 0, -no[2]];
        function q4(A, B2, Cc, D, nn) { var u = [B2[0] - A[0], B2[1] - A[1], B2[2] - A[2]], v = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]], cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
          if (cr[0] * nn[0] + cr[1] * nn[1] + cr[2] * nn[2] < 0) { var t = B2; B2 = D; D = t; } B.add({ p: [A, B2, Cc, A, Cc, D], n: [nn, nn, nn, nn, nn, nn] }, M4.ident(), col, MT.rock); }
        q4(oA0, oB0, oB1, oA1, no); q4(iA0, iB0, iB1, iA1, ni);
        var tn = BC.norm([(oB1[1] - oA1[1]) * 0 - 0, 1, 0]); q4(oA1, oB1, iB1, iA1, [0, 1, 0]);   // (the top, near enough level across)
      }
      function inDrum(x, z) { return DRUMS.some(function (d) { return Math.hypot(x - d[0][0], z - d[0][1]) < d[1] - 0.5; }); }
      function seg(p0, p1, hTop, opens, seed, th) {   // a rubble wall from p0 to p1 (world), its top given along it, openings cut through it
        th = th || 1.1; var dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / 0.8)), ry = Math.atan2(-dz, dx);
        for (var i = 0; i < n; i++) { var t = (i + 0.5) / n, u = t * L, cx = p0[0] + dx * t, cz = p0[1] + dz * t, g = ground(cx, cz), top = hTop(u, L); if (inDrum(cx, cz)) continue;
          var ua = i / n * L, ub = (i + 1) / n * L, pa = [p0[0] + dx * i / n, p0[1] + dz * i / n], pb = [p0[0] + dx * (i + 1) / n, p0[1] + dz * (i + 1) / n], ta = hTop(ua, L), tb = hTop(ub, L);
          var segs = [[-1.2, top]];
          (opens || []).forEach(function (o) { if (u > o[0] && u < o[0] + o[1]) { var nx = []; segs.forEach(function (s2) { if (o[3] <= s2[0] || o[2] >= s2[1]) { nx.push(s2); return; }   // (an opening cut out of the wall: what stands below it and above it)
            if (o[2] > s2[0]) nx.push([s2[0], o[2]]); if (o[3] < s2[1]) nx.push([o[3], s2[1]]); }); segs = nx; } });
          segs.forEach(function (s2) { if (s2[1] - s2[0] < 0.05) return; var isTop = Math.abs(s2[1] - top) < 1e-6, col2 = ST[(seed + (i >> 3)) % 4];
            if (isTop) slab(pa, pb, th, g + s2[0], g + s2[0], g + Math.max(s2[0] + 0.1, ta), g + Math.max(s2[0] + 0.1, tb), col2);
            else B.add(PR.topSides, M4.trs(cx, g + (s2[0] + s2[1]) / 2, cz, ry, L / n + 0.03, s2[1] - s2[0], th), col2, MT.rock);
            cols.add(cx, cz, L / n / 2 + 0.01, th / 2, ry, g + s2[0], g + s2[1], 1); });
        }
      }
      // a round flanker (photographs; Pynnar's survey of 1619; the Department for Communities' notes): rubble drums with walls over a
      //  metre thick round a room about 3 m across; splayed gun loops low down (a slit outside, a wide splay inside); in the two tall
      //  ones that were part of the house (north and west, 30 ft - the house's own height) a window to each upper floor and a
      //  doorway from the house; the south one, at the bawn's corner, lower, its doorway from the courtyard
      function flanker(c, r, h0, h1, seed, doorTo, wins, fall) {
        var n = 44, TH = 1.6, rm = r - TH / 2, da = doorTo !== undefined ? Math.atan2(doorTo[1] - c[1], doorTo[0] - c[0]) : null;
        // (v181, from photographs: the two tall flankers stand as broken shells - their courtyard side fallen to a stump)
        function hAt(fi) { var h = h0 + (h1 - h0) * wav(fi * 0.55, seed); if (!fall) return h; var a = fi / n * 6.2832, dF = Math.abs(Math.atan2(Math.sin(a - fall[0]), Math.cos(a - fall[0])));
          var k = Math.max(0, Math.min(1, (dF - (fall[1] - 0.85)) / 0.85)); k = Math.min(1, Math.floor(k * 4 + 0.35 * wav(fi * 2.1, seed + 5)) / 4);   // (the break steps down course by course, ragged - no thin horns)
          return fall[2] + 0.5 * wav(fi * 1.3, seed + 3) + (h - fall[2]) * k; }
        for (var i = 0; i < n; i++) { var th = i / n * 6.2832, px = c[0] + Math.cos(th) * rm, pz = c[1] + Math.sin(th) * rm, g = ground(px, pz), h = hAt(i), ry = -th + Math.PI / 2;
          var dA = da === null ? 9 : Math.abs(Math.atan2(Math.sin(th - da), Math.cos(th - da))), segs = [[-0.6, h]];
          if (dA < 0.2) segs = [[2.3, h]];                                                                  // the doorway, its head
          (wins || []).forEach(function (w) { var wA = Math.abs(Math.atan2(Math.sin(th - w[0]), Math.cos(th - w[0]))); if (wA < 0.12 && h > w[2] + 0.4) { var nx = []; segs.forEach(function (s2) { if (w[1] > s2[0] && w[2] < s2[1]) nx.push([s2[0], w[1]], [w[2], s2[1]]); else nx.push(s2); }); segs = nx; } });
          var tA = (i - 0.5) / n * 6.2832, tB = (i + 0.5) / n * 6.2832, hA = hAt(i - 0.5), hB = hAt(i + 0.5), ext = 1.02;
          // (each piece of the drum a true ring sector - its faces meet its neighbours' exactly, no seams - its top sloping between
          //  the heights at its two ends)
          segs.forEach(function (s2) { if (s2[1] - s2[0] < 0.05) return; var col2 = ST[(seed + (i >> 2)) % 4], top2 = Math.abs(s2[1] - h) < 1e-6;
            ring(c, r - TH, r, tA, tB, g + s2[0], top2 ? g + Math.max(s2[0] + 0.1, hA) : g + s2[1], top2 ? g + Math.max(s2[0] + 0.1, hB) : g + s2[1], col2); });
          cols.add(px, pz, 3.1416 * r / n + 0.05, TH / 2, ry, g + (dA < 0.2 ? 2.3 : -0.6), g + h, 1);
          // gun loops: a slit in the outer face, the splay inside
          if (i % 7 === 3 && dA > 0.6 && h > 2.2) { B.add(PR.topSides, M4.trs(c[0] + Math.cos(th) * (r + 0.005), g + 1.3, c[1] + Math.sin(th) * (r + 0.005), ry, 0.13, 0.62, 0.02), hex('#1b1a18'), MT.paint);
            B.add(PR.topSides, M4.trs(c[0] + Math.cos(th) * (r - TH - 0.005), g + 1.3, c[1] + Math.sin(th) * (r - TH - 0.005), ry, 0.62, 0.78, 0.02), hex('#2b2925'), MT.paint); } }
        // the window openings' dressed stone heads and sills (pale sandstone)
        (wins || []).forEach(function (w) { var px = c[0] + Math.cos(w[0]) * r, pz = c[1] + Math.sin(w[0]) * r, g = ground(px, pz), ry = -w[0] + Math.PI / 2;
          B.add(P.box(), M4.trs(px, g + w[1] - 0.06, pz, ry, 0.9, 0.12, 0.3), hex('#b9ad94'), MT.rock); B.add(P.box(), M4.trs(px, g + w[2] + 0.08, pz, ry, 0.9, 0.16, 0.3), hex('#b9ad94'), MT.rock); });
        B.add(P.cyl(16, 1, 1, false), M4.trs(c[0], ground(c[0], c[1]) + 0.02, c[1], 0, (r - TH) * 2 + 0.1, 0.06, (r - TH) * 2 + 0.1), GRAV, MT.sand);   // (its floor)
      }
      // the house: three storeys, 30 ft, across the bawn's north-west end - its outer wall and the two gables standing, the courtyard
      //  wall mostly fallen (the gunpowder of 1859 and the storm of 1894); a window to each floor; fireplaces in the gables
      var W = C.W, N = C.N, Hn = C.Hn, Hw = C.Hw, E = C.E, S = C.S;
      var win = []; [[1.2, 2.5], [4.0, 5.3]].forEach(function (r, k) { for (var u = 3.4 + (k % 2) * 0.6; u < 24; u += 4.4) win.push([u, 1.0, r[0], r[1]]); });
      seg(W, N, function (u, L) { return 6.5 - wav(u, 3) * 1.3 + Math.max(0, 3.2 - u) * 0.55 - (u > L - 3 ? (u - (L - 3)) * 0.5 : 0); }, win, 3, 1.2);   // outer wall, its top ragged (about 5-6.5 m now; the west corner higher)
      seg(Hw, Hn, function (u, L) { var b = u < 4 ? 6.2 : u < 7 ? 6.2 - (u - 4) * 1.2 : 2.4 + wav(u, 7) * 1.2; return b - wav(u, 9) * 0.7; }, win.concat([[9.6, 1.6, -1.2, 2.4]]), 7, 1.0);   // courtyard front: its door; most of it fallen
      seg(W, Hw, function (u, L) { return 6.3 + Math.max(0, L / 2 - Math.abs(u - L / 2)) * 0.32 - wav(u, 13) * 0.5; }, [[1.6, 1.0, 4.0, 5.3], [5.6, 1.0, 1.4, 2.6]], 11, 1.2);   // the south-west gable (the tallest fragment, about 7.5 m)
      seg(N, Hn, function (u, L) { return 5.6 - wav(u, 21) * 1.5 - (u > L - 2.5 ? (u - (L - 2.5)) * 1.0 : 0); }, [[5.8, 1.0, 1.6, 2.8]], 13, 1.2);   // the north-east gable, its courtyard end fallen
      // fireplaces, one to each floor, in the middle of each gable's inner face - a dark hearth in a dressed sandstone surround;
      //  the chimney stack over the south-west gable; a row of joist sockets along the outer wall at each upper floor
      function inner(p0, p1, toward) { var dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L; if ((toward[0] - p0[0]) * nx + (toward[1] - p0[1]) * nz < 0) { nx = -nx; nz = -nz; } return [nx, nz, L, dx / L, dz / L]; }
      var CC = [(Hw[0] + Hn[0] + W[0] + N[0]) / 4, (Hw[1] + Hn[1] + W[1] + N[1]) / 4], SAND = hex('#b9ad94');
      [[W, Hw], [N, Hn]].forEach(function (gb, gi) { var f = inner(gb[0], gb[1], CC), m = [(gb[0][0] + gb[1][0]) / 2 + f[0] * 0.61, (gb[0][1] + gb[1][1]) / 2 + f[1] * 0.61], g = ground(m[0], m[1]), ry = Math.atan2(-f[4], f[3]);
        [0.0, 3.0].forEach(function (fy, k) {   // (the top floor's fallen in both)
          B.add(P.box(), M4.trs(m[0], g + fy + 0.75, m[1], ry, 1.3, 1.1, 0.04), hex('#1d1b18'), MT.paint);                     // the hearth's opening
          B.add(P.box(), M4.trs(m[0] + f[0] * 0.05, g + fy + 1.4, m[1] + f[1] * 0.05, ry, 1.8, 0.24, 0.12), SAND, MT.rock);    // its lintel
          B.add(P.box(), M4.trs(m[0] + f[0] * 0.05 - f[3] * 0.78, g + fy + 0.7, m[1] + f[1] * 0.05 - f[4] * 0.78, ry, 0.22, 1.4, 0.12), SAND, MT.rock);   // the jambs
          B.add(P.box(), M4.trs(m[0] + f[0] * 0.05 + f[3] * 0.78, g + fy + 0.7, m[1] + f[1] * 0.05 + f[4] * 0.78, ry, 0.22, 1.4, 0.12), SAND, MT.rock); }); });
      (function () { var f = inner(W, N, CC); for (var u = 1.2; u < f[2] - 1.5; u += 0.9) [3.0].forEach(function (fy) { var x = W[0] + f[3] * u + f[0] * 0.61, z = W[1] + f[4] * u + f[1] * 0.61;
        if (win.some(function (w) { return Math.abs(w[0] - u) < 0.8; })) return; B.add(P.box(), M4.trs(x, ground(x, z) + fy - 0.15, z, Math.atan2(-f[4], f[3]), 0.22, 0.26, 0.03), hex('#24221e'), MT.paint); }); })();
      // the bawn's walls - lime and stone, about 4 m (Pynnar), broken down: the river side (its east flanker lost to the 1950s dredging)
      //  low with a gap; the south-east side with the bawn's gateway (a round-headed arch in dressed stone); the south-west side, by the
      //  field, with the break the path comes in through
      seg(Hn, E, function (u, L) { return 1.5 + wav(u, 31) * 1.0; }, [[6.0, 2.6, -1.2, 9]], 17);
      var GW = 7.6;   // (the gateway, along E -> S)
      seg(E, S, function (u, L) { return Math.max(1.9 + wav(u, 37) * 0.8, 3.4 - Math.max(0, Math.abs(u - GW) - 1.7) * 1.3); }, [[GW - 1.3, 2.6, -1.2, 2.9]], 19);   // (taller only round the gateway's arch)
      (function () { var dx = S[0] - E[0], dz = S[1] - E[1], L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L, ry = Math.atan2(-tz, tx);
        for (var k = 0; k <= 8; k++) { var a = k / 8 * Math.PI, ox = -Math.cos(a) * 1.3, oy = 1.75 + Math.sin(a) * 1.15, x = E[0] + tx * (GW + ox), z = E[1] + tz * (GW + ox), g = ground(x, z);   // the arch's voussoirs
          B.add(P.box(), M4.trs(x, g + oy, z, ry - (a - Math.PI / 2) * 0, 0.42, 0.42, 1.16), hex('#b9ad94'), MT.rock); }
        [-1.42, 1.42].forEach(function (o) { var x = E[0] + tx * (GW + o), z = E[1] + tz * (GW + o), g = ground(x, z); B.add(P.box(), M4.trs(x, g + 0.85, z, ry, 0.3, 1.8, 1.16), hex('#b9ad94'), MT.rock); }); })();
      seg(S, Hw, function (u, L) { return 2.1 + wav(u, 41) * 0.8; }, [[8.6, 2.4, -1.2, 9]], 23);
      // the flankers: west and north tall with the house (doorways from it, a window to each upper floor), south lower
      var HC = [(Hw[0] + Hn[0] + W[0] + N[0]) / 4, (Hw[1] + Hn[1] + W[1] + N[1]) / 4], BC2 = [(Hw[0] + Hn[0] + E[0] + S[0]) / 4, (Hw[1] + Hn[1] + E[1] + S[1]) / 4];
      function away(c, from) { return Math.atan2(c[1] - from[1], c[0] - from[0]); }
      flanker(C.fW, 3.4, 5.8, 7.2, 5, HC, [[away(C.fW, HC) - 1.2, 3.9, 5.2]], [away(C.fW, HC) + Math.PI, 1.15, 1.3]);
      flanker(C.fN, 3.4, 5.4, 6.8, 15, HC, [[away(C.fN, HC) + 1.2, 3.9, 5.2]], [away(C.fN, HC) + Math.PI, 1.0, 1.5]);
      flanker(C.fS, 3.4, 3.5, 4.3, 9, BC2);
      // the courtyard grassed (photographs: a lawn, as the State Care monument is kept), a paved path round its inside, along the walls;
      //  a gravel path round the outside of the south-west and south-east walls and the path in from the field
      function strip(pts, wdt, col) { for (var i = 0; i < pts.length - 1; i++) { var p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz), n = Math.ceil(L / 1.5);
        for (var k = 0; k < n; k++) { var t = (k + 0.5) / n, x = p[0] + dx * t, z = p[1] + dz * t; B.add(P.box(), M4.trs(x, ground(x, z) + 0.04, z, Math.atan2(-dz, dx), L / n + 0.05, 0.1, wdt), col, MT.sand); } } }
      function off(p, q, d) { var dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); return [[p[0] + dz / L * d, p[1] - dx / L * d], [q[0] + dz / L * d, q[1] - dx / L * d]]; }
      (function () { var P4 = [Hw, Hn, E, S], cx = (Hw[0] + Hn[0] + E[0] + S[0]) / 4, cz = (Hw[1] + Hn[1] + E[1] + S[1]) / 4;
        for (var k = 0; k < 4; k++) { var p = P4[k], q = P4[(k + 1) % 4], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], o = off(p, q, 1.0), sg = Math.hypot(o[0][0] + (o[1][0] - o[0][0]) / 2 - cx, o[0][1] + (o[1][1] - o[0][1]) / 2 - cz) < Math.hypot(m[0] - cx, m[1] - cz) ? 1 : -1;
          var o2 = off(p, q, 1.45 * sg), dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
          strip([[o2[0][0] + ux * 1.4, o2[0][1] + uz * 1.4], [o2[1][0] - ux * 1.4, o2[1][1] - uz * 1.4]], 1.1, PATHC); } })();
      strip(off(S, W, 2.6), 2.0, PATHC); strip(off(E, S, 2.6), 2.0, PATHC); strip(C.path, 2.2, PATHC);
      // the heritage board by the path
      var hb = C.board, hg = ground(hb[0], hb[1]); B.add(P.box(), M4.trs(hb[0], hg + 0.9, hb[1], 0.9, 1.4, 0.8, 0.08, -0.5), hex('#2b4a3a'), MT.paint); B.add(P.box(), M4.trs(hb[0], hg + 0.45, hb[1], 0, 0.08, 0.9, 0.08), hex('#3b3b3b'), MT.metal); cols.add(hb[0], hb[1], 0.7, 0.2, 0.9, hg, hg + 1.3, 1);
    })();

    // ---------- Portora Sluice and Lock (Rivers Agency, 1956; new gates 2014): the control structure across the Erne by the castle ----------
    //  where the aerial photographs (Bing / Maxar, 0.1 m and 0.4 m) put it: a concrete deck on five piers right across the river, the
    //  four sluice gates (steel, vertical-lift) between the piers on the upstream side; at its castle end the lock - its long river wall
    //  running down the castle bank, the chamber between the wall and the bank closed by a pair of mitre gates at each end
    (function () {
      var LW = -26.65, CON = hex('#b8b3a7'), CON2 = hex('#a39e93'), STL = hex('#3b4851'), STL2 = hex('#56656f'), RAIL = hex('#d4d6d2'), TIM = hex('#4a3a2c');
      var A = [82.4, -594.9], Bq = [146.2, -602.3], TD = -24.4;   // (v186: 2.7 m south, and the lock wall's line, re-measured on the 0.5 m aerial - the deck's two edges and the wall's centre line)   // (the deck's ends; its top, a metre above the bank)
      var dx = Bq[0] - A[0], dz = Bq[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux, ry = Math.atan2(-dz, dx);
      if (nz < 0) { nx = -nx; nz = -nz; }   // (n: across the deck, towards the upstream side, +z)
      function at(u, v) { return [A[0] + ux * u + nx * v, A[1] + uz * u + nz * v]; }
      function blk(u, v, w, d, y0, y1, col, mat, kind) { var c = at(u, v); B.add(PR.topSides, M4.trs(c[0], (y0 + y1) / 2, c[1], ry, w, y1 - y0, d), col, mat); if (kind) cols.add(c[0], c[1], w / 2, d / 2, ry, y0, y1, kind); }
      // the deck, its parapet rails, and the piers it stands on; the gates between the piers, on the upstream face
      blk(L / 2, 0, L + 1.0, 4.6, TD - 0.55, TD, CON, MT.concrete, 3);
      // (as in the photographs: over the piers a long white housing for the gates' hoists - the gates lift up into it - its faces
      //  marked over each span with a red-and-white board for boats; at the castle end the taller control house)
      var WHT = hex('#eef0ec'), WHT2 = hex('#dfe2de'), RED = hex('#c8322c');
      blk(L / 2, 0.2, L + 0.6, 4.2, TD, TD + 2.6, WHT, MT.render, 1);
      blk(L / 2, 0.2, L + 0.8, 4.4, TD + 2.6, TD + 2.75, WHT2, MT.concrete);   // (its coping)
      [-1, 1].forEach(function (sd) { for (var u = 0.8; u < L - 0.5; u += 3.2) blk(u, 0.2 + sd * 2.11, 0.9, 0.03, TD + 1.5, TD + 2.0, hex('#38444c'), MT.glass); });   // (the hoist room's windows)
      var NPb = 5, PWb = 2.2;
      for (var kb = 0; kb < NPb - 1; kb++) { var ua = PWb / 2 + kb * (L - PWb) / (NPb - 1), ub = PWb / 2 + (kb + 1) * (L - PWb) / (NPb - 1), um = (ua + ub) / 2;
        [-1, 1].forEach(function (sd) { var vv = 0.2 + sd * 2.13;
          blk(um, vv, 6.0, 0.03, TD + 0.25, TD + 1.05, WHT, MT.paint);
          for (var cs = 0; cs < 6; cs++) { var cu = um - 2.5 + cs * 1.0; blk(cu, vv + sd * 0.005, 0.5, 0.03, TD + 0.3, TD + 1.0, RED, MT.paint); } }); }   // (red and white stripes)
      (function () { var c = at(-3.0, 0.2); B.add(PR.topSides, M4.trs(c[0], TD + 2.0, c[1], ry, 5.4, 4.0 + 0.4, 5.6), WHT, MT.render); cols.add(c[0], c[1], 2.7, 2.8, ry, TD - 0.2, TD + 4.2, 1);
        B.add(PR.topSides, M4.trs(c[0], TD + 4.3, c[1], ry, 5.8, 0.2, 6.0), WHT2, MT.concrete);
        [-1, 1].forEach(function (sd) { var w = at(-3.0, 0.2 + sd * 2.81); B.add(PR.topSides, M4.trs(w[0], TD + 2.6, w[1], ry, 3.6, 0.9, 0.03), hex('#38444c'), MT.glass); }); })();
      var NP = 5, PW = 2.2;
      for (var k = 0; k < NP; k++) { var u = PW / 2 + k * (L - PW) / (NP - 1);
        blk(u, 0.6, PW, 7.4, LW - 3.0, TD - 0.55, CON2, MT.concrete, 1);
        blk(u, 4.0, PW * 0.9, 1.2, LW - 3.0, TD - 1.2, CON2, MT.concrete);   // (the cutwater on the upstream nose)
        if (k < NP - 1) { var u1 = PW / 2 + (k + 1) * (L - PW) / (NP - 1), gl = u1 - u - PW, gm = (u + u1) / 2;
          blk(gm, 2.6, gl, 0.35, LW - 1.2, TD - 0.6, STL, MT.metal, 1);   // the gate leaf, closed to the deck
          for (var r = 0; r < 4; r++) blk(gm, 2.38, gl, 0.08, LW - 0.6 + r * 0.6, LW - 0.48 + r * 0.6, STL2, MT.metal);   // (its stiffening ribs)
          blk(gm, 2.55, gl - 0.2, 0.2, TD - 0.6, TD - 0.4, STL2, MT.metal); } }   // (and its head beam under the deck)
      // the lock: the river wall from upstream of the deck down the castle bank, its top a walkway; a pair of mitre gates at each end of
      //  the chamber between the wall and the bank (balance beams on the wall and the bank side)
      var WN = [77.7, -621.1], WS = [84.7, -574.0];
      (function () { var wx = WS[0] - WN[0], wz = WS[1] - WN[1], WLn = Math.hypot(wx, wz), wr = Math.atan2(-wz, wx), m = [(WN[0] + WS[0]) / 2, (WN[1] + WS[1]) / 2];
        B.add(PR.topSides, M4.trs(m[0], (LW - 3 + TD) / 2, m[1], wr, WLn, TD - LW + 3, 1.4), CON, MT.concrete); cols.add(m[0], m[1], WLn / 2, 0.7, wr, LW - 3, TD, 3);
        // (the chamber, 6.3 m wide (v186: the 0.5 m aerial's cross-sections put the castle bank 7-7.5 m from the wall's centre line): its
        //  bank side a wall too, its top the castle bank's - js/world.js keeps the water in it)
        (function () { var ex0 = -wz / WLn, ez0 = wx / WLn; if (ex0 > 0) { ex0 = -ex0; ez0 = -ez0; } var bm2 = [m[0] + ex0 * 7.7, m[1] + ez0 * 7.7], bt = ground(bm2[0] + ex0 * 1.5, bm2[1] + ez0 * 1.5);
          B.add(PR.topSides, M4.trs(bm2[0], (LW - 3 + bt) / 2, bm2[1], wr, WLn, bt - LW + 3, 1.4), CON, MT.concrete); cols.add(bm2[0], bm2[1], WLn / 2, 0.7, wr, LW - 3, bt, 3); })();
        [WN, WS].forEach(function (E, e) {   // the chamber's ends: a pair of steel mitre gates across it (photographs, 2017-21)
          // (flat steel-plate leaves, their tops a little above the water and well below the copings, meeting at a shallow mitre
          //  pointing upstream; red diagonal bracing on their downstream faces; worked by hydraulic rams on the copings - no balance
          //  beams)
          var ex = -wz / WLn, ez = wx / WLn; if (ex > 0) { ex = -ex; ez = -ez; }
          var span = 6.3; E = [E[0] + ex * 0.7, E[1] + ez * 0.7];
          var gr = Math.atan2(-ez, ex), half = span / 2, up = e ? -1 : 1, GT = LW + 0.45, GB = LW - 2.6;
          var PLATE = hex('#4b4a44'), RUST = hex('#6b4a34'), BRACE = hex('#b0392e'), BEAM = hex('#2f3134');
          [0, 1].forEach(function (lf) {
            var c0 = [E[0] + ex * (lf ? span - half / 2 : half / 2), E[1] + ez * (lf ? span - half / 2 : half / 2)];
            var c = [c0[0] + wx / WLn * up * 0.22, c0[1] + wz / WLn * up * 0.22], tw = (lf ? -1 : 1) * 0.16 * up, ra = gr + tw;
            B.add(PR.topSides, M4.trs(c[0], (GB + GT) / 2, c[1], ra, half + 0.08, GT - GB, 0.28), PLATE, MT.metal);
            B.add(PR.topSides, M4.trs(c[0], GT + 0.06, c[1], ra, half + 0.12, 0.12, 0.36), BEAM, MT.metal);   // (its top beam)
            B.add(PR.topSides, M4.trs(c[0], LW - 0.05, c[1], ra, half + 0.08, 0.5, 0.3), RUST, MT.metal);    // (the waterline's rust)
            var dn = [-wx / WLn * up * 0.16, -wz / WLn * up * 0.16];   // (the braces, on the downstream face)
            B.add(PR.topSides, M4.trs(c[0] + dn[0], LW - 0.25, c[1] + dn[1], ra, half * 1.05, 0.14, 0.05, 0, (lf ? 1 : -1) * 0.38), BRACE, MT.paint);
            B.add(PR.topSides, M4.trs(c[0] + dn[0], GT - 0.12, c[1] + dn[1], ra, half, 0.1, 0.05), BRACE, MT.paint);
            cols.add(c[0], c[1], half / 2 + 0.05, 0.2, gr, GB, GT + 0.12, 1);
            // the ram on the coping at the leaf's heel: a grey cylinder in a steel cradle
            var hp = [E[0] + ex * (lf ? span + 0.75 : -0.75), E[1] + ez * (lf ? span + 0.75 : -0.75)], hy = Math.max(TD, ground(hp[0], hp[1]));
            B.add(PR.topSides, M4.trs(hp[0] + wx / WLn * up * 0.9, hy + 0.35, hp[1] + wz / WLn * up * 0.9, Math.atan2(-wz, wx), 1.8, 0.22, 0.22), hex('#8d949a'), MT.metal);
            B.add(PR.topSides, M4.trs(hp[0], hy + 0.2, hp[1], gr, 0.5, 0.4, 0.5), BEAM, MT.metal); });
        });
        // white bollards along both copings, the lock-keeper's hut on the bank by the downstream gates (a white kiosk with its
        //  lifebuoy), the round white sign on its post at the upstream end
        (function () { var ex = -wz / WLn, ez = wx / WLn; if (ex > 0) { ex = -ex; ez = -ez; }
          [0.0, 6.6].forEach(function (off) { for (var u3 = 3; u3 < WLn - 2; u3 += 9) { var q = [WN[0] + wx / WLn * u3 + ex * off, WN[1] + wz / WLn * u3 + ez * off], qy = Math.max(TD, ground(q[0], q[1]));
            B.add(P.cyl(10, 1, 1, true), M4.trs(q[0], qy + 0.3, q[1], 0, 0.32, 0.6, 0.32), hex('#f4f4f0'), MT.paint); cols.add(q[0], q[1], 0.16, 0.16, 0, qy, qy + 0.6, 7); } });
          var hq = [WS[0] - wx / WLn * 4.0 + ex * 8.8, WS[1] - wz / WLn * 4.0 + ez * 8.8], hy2 = ground(hq[0], hq[1]), hr = Math.atan2(-wz, wx);
          B.add(PR.topSides, M4.trs(hq[0], hy2 + 1.15, hq[1], hr, 1.8, 2.3, 1.6), hex('#f2f2ee'), MT.paint); cols.add(hq[0], hq[1], 0.9, 0.8, hr, hy2, hy2 + 2.3, 1);
          B.add(PR.topSides, M4.trs(hq[0], hy2 + 2.38, hq[1], hr, 2.0, 0.16, 1.8), hex('#d9dcd8'), MT.concrete);
          B.add(PR.topSides, M4.trs(hq[0] - ex * 0.81, hy2 + 1.6, hq[1] - ez * 0.81, hr, 1.0, 0.5, 0.03), hex('#38444c'), MT.glass);
          B.add(P.cyl(14, 1, 1, true), M4.trs(hq[0] - ex * 0.82 + wx / WLn * 0.55, hy2 + 1.2, hq[1] - ez * 0.82 + wz / WLn * 0.55, hr, 0.5, 0.08, 0.5, Math.PI / 2), hex('#d23b2e'), MT.paint);
          var sq = [WN[0] + wx / WLn * 1.5 + ex * -0.2, WN[1] + wz / WLn * 1.5 + ez * -0.2];
          B.add(PR.topSides, M4.trs(sq[0], TD + 1.0, sq[1], 0, 0.08, 2.0, 0.08), hex('#8d949a'), MT.metal);
          B.add(P.cyl(16, 1, 1, true), M4.trs(sq[0], TD + 2.1, sq[1], Math.atan2(-wz, wx), 0.9, 0.04, 0.9, Math.PI / 2), hex('#f4f4f0'), MT.paint); })();
        for (var u2 = 0.6; u2 < WLn; u2 += 2.0) { var q = [WN[0] + wx / WLn * u2, WN[1] + wz / WLn * u2], o = 0.62; var ox = wz / WLn, oz = -wx / WLn; if (ox < 0) { ox = -ox; oz = -oz; }
          B.add(PR.topSides, M4.trs(q[0] + ox * o, TD + 0.5, q[1] + oz * o, wr, 0.05, 1.0, 0.05), RAIL, MT.metal); }
        var ro = 0.62, rx = wz / WLn, rz = -wx / WLn; if (rx < 0) { rx = -rx; rz = -rz; }
        B.add(PR.topSides, M4.trs(m[0] + rx * ro, TD + 1.0, m[1] + rz * ro, wr, WLn, 0.06, 0.06), RAIL, MT.metal); cols.add(m[0] + rx * ro, m[1] + rz * ro, WLn / 2, 0.05, wr, TD, TD + 1.05, 8);
      })();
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

    // ---------- the boat club steps (v196): the long concrete flight up the wooded bank from the boat club's yard to the drive between
    //  Portora House and the car park - OpenStreetMap way 255709095 (highway=steps, surface=concrete), its five points turned into the
    //  game's frame; the owner's word that it comes out just off the car park, between the two. A tread every 0.35 m, each set on the
    //  highest ground under it and never lower than the one below, so the flight climbs the bank and turns into a level walk where
    //  the ground does; a landing every 14 steps; a steel handrail on posts down its north side ----------
    (function () {
      // (v215: the flight ends at the footway at the top of the bank; OSM's way runs on along the drive to Portora House, and laid as
      //  steps with a handrail it fenced the road off between the house and the car park)
      var LINE = [[128.08, 31.9], [97.48, 10.6], [58.91, 2.06]], WID = 1.5, TR = 0.35, CON = hex('#a9a59c'), NOSE = hex('#8f8b83'), RAIL = hex('#3a4046');
      var pts = [], acc = 0;
      for (var i = 0; i < LINE.length - 1; i++) { var a = LINE[i], b = LINE[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / TR));
        for (var k = 0; k < n; k++) { var u = (k + 0.5) / n; pts.push({ x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, dx: (b[0] - a[0]) / L, dz: (b[1] - a[1]) / L, len: L / n }); } }
      var top = -1e9, run = 0;
      pts.forEach(function (q) { var sx = -q.dz, sz = q.dx, g = -1e9;   // (the highest ground under the tread: middle, both edges, both ends)
        [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].forEach(function (o) { g = Math.max(g, ground(q.x + sx * o[0] * WID * 0.5 + q.dx * o[1] * q.len * 0.5, q.z + sz * o[0] * WID * 0.5 + q.dz * o[1] * q.len * 0.5)); });
        var want = g + 0.04; if (want > top + 0.21) want = top + 0.21 > -1e8 ? top + 0.21 : want;   // (no riser over 21 cm: a steep patch gets more treads' worth of climb)
        if (want > top + 0.02) { q.top = want; run++; } else q.top = top;
        if (run >= 14 && q.top > top + 0.02) { run = 0; q.land = 1; }   // (a landing after every fourteen steps)
        top = q.top; q.g = g; });
      // (where the 21 cm cap left treads below the ground, lift them back up to it - the flight steepens there)
      for (var j = pts.length - 2; j >= 0; j--) { if (pts[j].top < pts[j].g + 0.02 && pts[j + 1].top - pts[j].g > 0) pts[j].top = Math.min(pts[j + 1].top, pts[j].g + 0.04); }
      var Fid = function (x, z) { return [x, z]; };
      pts.forEach(function (q, k) { var a = Math.atan2(-q.dz, q.dx), len = q.len * (q.land ? 1.0 : 1.0) + 0.02, gl = Math.min(q.g, q.top) - 0.6;
        box(Fid, a, q.x, q.z, len, WID, gl, q.top, CON, MT.concrete, 5);
        if (k > 0 && pts[k - 1].top < q.top - 0.02) box(Fid, a, q.x - q.dx * (q.len * 0.5 - 0.03), q.z - q.dz * (q.len * 0.5 - 0.03), 0.06, WID, q.top - 0.03, q.top + 0.005, NOSE, MT.concrete);   // (the nosing)
      });
      // the handrail: posts every 2 m along the north side, a rail at 0.9 m above the treads
      var sAcc = 0, prev = null;
      pts.forEach(function (q, k) { sAcc += q.len; var sx = -q.dz, sz = q.dx, px = q.x + sx * (WID * 0.5 + 0.05), pz = q.z + sz * (WID * 0.5 + 0.05), ry = q.top + 0.9;
        if (sAcc >= 2 || k === 0 || k === pts.length - 1) { sAcc = 0; B.add(BC.P.box(), M4.trs(px, q.top + 0.45, pz, 0, 0.05, 0.92, 0.05), RAIL, MT.metal); }
        if (prev) { var mx = (prev[0] + px) / 2, mz = (prev[1] + pz) / 2, my = (prev[2] + ry) / 2, dl = Math.hypot(px - prev[0], pz - prev[1]), pit = Math.atan2(ry - prev[2], dl), ya = Math.atan2(-(pz - prev[1]), px - prev[0]);
          B.add(BC.P.box(), M4.trs(mx, my, mz, ya, Math.hypot(dl, ry - prev[2]) + 0.01, 0.045, 0.045, 0, pit), RAIL, MT.metal);
          cols.add(mx, mz, dl / 2 + 0.01, 0.05, ya, Math.min(ry, prev[2]) - 0.9, Math.max(ry, prev[2]) + 0.05, 8); }
        prev = [px, pz, ry]; });
      BC.BOAT_STEPS = { line: LINE, width: WID };   // (for the trees: none on the flight - js/trees.js)
    })();

    // ---------- the boat compound (v202): where the old swimming pool stood, inside Portora Gates - the Old Swimming Pool car park runs
    //  on into a steel-fenced compound where the club keeps its boats (OpenStreetMap: parking way 255709086 'Old Swimming Pool car park',
    //  fence way 255709091, fence_type=metal; the aerial for what is in it). Galvanised palisade 2.1 m high on posts, the double gates
    //  standing open where the car park comes in, the ground paved; racks of upturned rowing shells along the fence, a boat trailer
    //  loaded with three more, single sculls on trestles, a coach's launch on its trailer ----------
    (function () {
      var POLY = [[40.48, 175.85], [88.83, 148.43], [79.52, 131.68], [77.96, 128.63], [45.88, 145.96], [44.28, 143.29], [28.78, 152.98], [32.76, 161.34]], GATE = 7;   // (edge 7: back to the first point - the car park side)
      var GALV = hex('#8d959c'), GALVD = hex('#6c747b'), PAVE = hex('#7d7b76'), HULL = hex('#f1f0ea'), HULL2 = hex('#e8d27a'), KEEL = hex('#2f3336'), RACK = hex('#5b6268'), TYRE = hex('#16181a');
      var Fid = function (x, z) { return [x, z]; };
      function inside(x, z) { var c = false; for (var i = 0, j = POLY.length - 1; i < POLY.length; j = i++) { var a = POLY[i], b = POLY[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
      // the paving: 2 m slabs, each at the highest ground under it
      var U = [0.8698, -0.4933], V = [-0.4933, -0.8698], O = POLY[0], ang0 = Math.atan2(-U[1], U[0]);
      for (var gu = -2; gu < 60; gu += 2) for (var gv = -6; gv < 30; gv += 2) { var cx = O[0] + U[0] * (gu + 1) + V[0] * (gv + 1), cz = O[1] + U[1] * (gu + 1) + V[1] * (gv + 1);
        if (!inside(cx, cz)) continue; var gm = -1e9; [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].forEach(function (o) { gm = Math.max(gm, ground(cx + U[0] * o[0] + V[0] * o[1], cz + U[1] * o[0] + V[1] * o[1])); });
        box(Fid, ang0, cx, cz, 2.02, 2.02, gm - 0.5, gm + 0.13, PAVE, MT.concrete); }   // (over the tarmac and its lines)
      function at(u, v) { var x = O[0] + U[0] * u + V[0] * v, z = O[1] + U[1] * u + V[1] * v; return [x, z, ground(x, z) + 0.13]; }
      // the fence: posts every 2.5 m, top and bottom rails, pales every 0.2 m with split tops; the gates open on the car park side
      for (var e = 0; e < POLY.length; e++) { if (e === 3) continue;   /* (the north-west side is the strip of building's own wall) */ var a = POLY[e], b = POLY[(e + 1) % POLY.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, ya = Math.atan2(-dz, dx);
        var gate = e === GATE, g0 = gate ? L * 0.5 - 3.0 : 1e9, g1 = gate ? L * 0.5 + 3.0 : -1e9;
        var np = Math.max(1, Math.round(L / 2.5));
        for (var k = 0; k <= np; k++) { var u = k / np * L; if (u > g0 + 0.1 && u < g1 - 0.1) continue; var px = a[0] + dx * u, pz = a[1] + dz * u, gy = ground(px, pz); box(Fid, ya, px, pz, 0.08, 0.08, gy - 0.4, gy + 2.25, GALVD, MT.metal); }
        [0.25, 1.85].forEach(function (h) { for (var u0 = 0; u0 < L; u0 += 2.5) { var u1 = Math.min(L, u0 + 2.5), um = (u0 + u1) / 2; if (um > g0 && um < g1) continue; var mx = a[0] + dx * um, mz = a[1] + dz * um, gy = (ground(a[0] + dx * u0, a[1] + dz * u0) + ground(a[0] + dx * u1, a[1] + dz * u1)) / 2;
          box(Fid, ya, mx, mz, u1 - u0, 0.05, gy + h, gy + h + 0.06, GALV, MT.metal); } });
        for (var u2 = 0.1; u2 < L; u2 += 0.2) { if (u2 > g0 && u2 < g1) continue; var qx = a[0] + dx * u2, qz = a[1] + dz * u2, qy = ground(qx, qz); B.add(P.box(), M4.trs(qx, qy + 1.06, qz + 0, ya, 0.07, 2.12, 0.025), GALV, MT.metal); }
        for (var u3 = 0; u3 < L; u3 += 0.5) { var u4 = Math.min(L, u3 + 0.5), cm = (u3 + u4) / 2; if (cm > g0 && cm < g1) continue; var ccx = a[0] + dx * cm, ccz = a[1] + dz * cm, cg = ground(ccx, ccz); cols.add(ccx, ccz, (u4 - u3) / 2 + 0.02, 0.06, ya, cg - 0.4, cg + 2.2, 8); }
        if (gate) [[g0, 1], [g1, -1]].forEach(function (gg) {   // (the gateposts, and each leaf swung open back along the inside of the fence)
          var hx = a[0] + dx * gg[0], hz = a[1] + dz * gg[0], hy = ground(hx, hz); box(Fid, ya, hx, hz, 0.14, 0.14, hy - 0.5, hy + 2.35, GALVD, MT.metal);
          var nx = -dz * -1, nz = dx * -1;   // (into the compound)
          var ix = V[0], iz = V[1], lx = hx + ix * 1.5 - dx * gg[1] * 0.12, lz = hz + iz * 1.5 - dz * gg[1] * 0.12, la = Math.atan2(-iz, ix);
          box(Fid, la, lx, lz, 3.0, 0.05, hy + 0.15, hy + 0.2, GALV, MT.metal); box(Fid, la, lx, lz, 3.0, 0.05, hy + 1.95, hy + 2.0, GALV, MT.metal);
          for (var pl = 0; pl < 15; pl++) { var f = (pl + 0.5) / 15 * 3.0 - 1.5; B.add(P.box(), M4.trs(lx + ix * f, hy + 1.08, lz + iz * f, la, 0.07, 2.05, 0.025), GALV, MT.metal); }
          cols.add(lx, lz, 1.5, 0.08, la, hy, hy + 2.1, 8); });
      }
      // a rowing shell: a long, slim hull, upturned (keel up) as they are stored, its riggers off
      function shell(u, v, y, len, beam, col, up) { var c = at(u, v), x = c[0], z = c[1], yy = (y == null ? c[2] + 0.9 : y);
        B.add(P.sphere(12), M4.trs(x, yy, z, ang0 + Math.PI / 2, beam, 0.32, len), col, MT.paint);
        B.add(P.box(), M4.trs(x, yy + (up ? 0.15 : -0.15), z, ang0 + Math.PI / 2, 0.03, 0.03, len * 0.94), KEEL, MT.metal); }
      // the racks along the far fence: steel uprights with three tiers of arms, a shell on each
      for (var r = 0; r < 6; r++) { var ru = 9 + r * 6.0, rv = 1.6; [0, 1].forEach(function (end) { var c2 = at(ru + end * 5.0, rv); box(Fid, ang0, c2[0], c2[1], 0.1, 0.1, c2[2] - 0.3, c2[2] + 2.3, RACK, MT.metal, 4);
          [0.7, 1.4, 2.1].forEach(function (ty) { B.add(P.box(), M4.trs(c2[0] + V[0] * 0.45, c2[2] + ty, c2[1] + V[1] * 0.45, Math.atan2(-V[1], V[0]), 0.9, 0.05, 0.05), RACK, MT.metal); }); });
        [0.78, 1.48, 2.18].forEach(function (ty, ti) { var c3 = at(ru + 2.5, rv + 0.45); if ((r + ti) % 4 !== 3) shell(ru + 2.5, rv + 0.45, c3[2] + ty + 0.1, 7.6 + ((r + ti) % 3) * 1.6, 0.42, (r * 3 + ti) % 5 ? HULL : HULL2, true); }); }
      // a boat trailer: a long A-frame on two wheels, loaded with three shells
      (function () { var u0 = 26, v0 = 11, c0 = at(u0, v0), L2 = 12;
        box(Fid, ang0, c0[0], c0[1], L2, 0.12, c0[2] + 0.45, c0[2] + 0.55, RACK, MT.metal, 4);
        [-1, 1].forEach(function (sd) { var cw = at(u0, v0 + sd * 0.7); B.add(P.cyl(14), M4.trs(cw[0], cw[2] + 0.3, cw[1], ang0, 0.6, 0.2, 0.6, 0, Math.PI / 2), TYRE, MT.paint); });
        [-4.5, -1.5, 1.5, 4.5].forEach(function (f) { var cb = at(u0 + f, v0); B.add(P.box(), M4.trs(cb[0], c0[2] + 0.62, cb[1], Math.atan2(-V[1], V[0]), 1.6, 0.06, 0.06), RACK, MT.metal);
          B.add(P.box(), M4.trs(cb[0], c0[2] + 1.3, cb[1], 0, 0.06, 1.4, 0.06), RACK, MT.metal); B.add(P.box(), M4.trs(cb[0], c0[2] + 2.0, cb[1], Math.atan2(-V[1], V[0]), 1.6, 0.06, 0.06), RACK, MT.metal); });
        shell(u0, v0 - 0.4, c0[2] + 0.85, 11.5, 0.5, HULL, true); shell(u0, v0 + 0.4, c0[2] + 0.85, 11.5, 0.5, HULL, true); shell(u0, v0, c0[2] + 2.2, 8.2, 0.44, HULL2, true);
        var cg = at(u0 - L2 / 2 - 0.6, v0); B.add(P.box(), M4.trs(cg[0], c0[2] + 0.5, cg[1], ang0, 1.4, 0.08, 0.08), RACK, MT.metal); })();
      // single sculls on trestles near the gate, and the coach's launch on its trailer
      [[12, 13], [16.5, 14.5]].forEach(function (q, qi) { var ct = at(q[0], q[1]); [-2, 2].forEach(function (f) { var c4 = at(q[0] + f, q[1]); B.add(P.box(), M4.trs(c4[0], c4[2] + 0.4, c4[1], Math.atan2(-V[1], V[0]), 0.7, 0.8, 0.05), RACK, MT.metal); });
        shell(q[0], q[1], ct[2] + 0.92, 7.2, 0.32, qi ? HULL2 : HULL, true); });
      (function () { var c5 = at(44, 13); B.add(P.sphere(12), M4.trs(c5[0], c5[2] + 0.95, c5[1], ang0 + Math.PI / 2, 1.7, 0.7, 4.6), hex('#d9dde0'), MT.paint);
        B.add(P.box(), M4.trs(c5[0], c5[2] + 1.25, c5[1], ang0, 4.2, 0.08, 1.7), hex('#bfc5ca'), MT.paint);
        var cm = at(46.2, 13); B.add(P.box(), M4.trs(cm[0], c5[2] + 1.35, cm[1], ang0, 0.4, 0.55, 0.35), hex('#1d1f22'), MT.paint);   // (the outboard)
        [-1, 1].forEach(function (sd) { var cw = at(44, 13 + sd * 0.9); B.add(P.cyl(14), M4.trs(cw[0], cw[2] + 0.28, cw[1], ang0, 0.56, 0.18, 0.56, 0, Math.PI / 2), TYRE, MT.paint); });
        cols.add(c5[0], c5[1], 2.4, 0.95, ang0, c5[2], c5[2] + 1.4, 7); })();
      // the strip of building that is left of the old swimming pool (the owner's word: 'the dark green part near the compound'): a long,
      //  narrow single-storey block along the compound's north-west side, its flat roof dark green with moss; painted walls, a run of
      //  boat-store roller doors and a pedestrian door onto the compound, high windows on the field side
      var SA = [45.88, 145.96], SB = [77.96, 128.63], SL = Math.hypot(SB[0] - SA[0], SB[1] - SA[1]), sd = [(SB[0] - SA[0]) / SL, (SB[1] - SA[1]) / SL], so = [-sd[1], sd[0]];   // (so: out, away from the compound)
      if (so[0] * 14 + so[1] * 4 > 0) so = [-so[0], -so[1]];
      var T0 = -2.0, T1 = SL - 0.6, W0 = 0.25, W1 = 4.45, SH = 3.1, sang = Math.atan2(-sd[1], sd[0]);
      function sp(t, w) { return [SA[0] + sd[0] * t + so[0] * w, SA[1] + sd[1] * t + so[1] * w]; }
      var gmin = 1e9, gmax = -1e9; for (var st = T0; st <= T1; st += 2) [W0, W1].forEach(function (w) { var q = sp(st, w), g2 = ground(q[0], q[1]); gmin = Math.min(gmin, g2); gmax = Math.max(gmax, g2); });
      var FLR = gmax + 0.12, WALL = hex('#4f5d4f'), WALLD = hex('#3f4a3f'), ROOF = hex('#2f4a2c'), MOSS = hex('#3d5a33'), DOOR = hex('#8b9399'), SILL = hex('#9a9890');
      var mc = sp((T0 + T1) / 2, (W0 + W1) / 2), LEN = T1 - T0, WID = W1 - W0;
      box(Fid, sang, mc[0], mc[1], LEN + 0.1, WID + 0.1, gmin - 0.6, FLR, hex('#8e8b82'), MT.concrete);   // (the plinth, down to the ground)
      [[W0, 0], [W1, 0]].forEach(function (wq) { var c6 = sp((T0 + T1) / 2, wq[0]); box(Fid, sang, c6[0], c6[1], LEN, 0.25, FLR, FLR + SH, WALL, MT.render, 1); });
      [T0, T1].forEach(function (te) { var c7 = sp(te, (W0 + W1) / 2); box(Fid, sang, c7[0], c7[1], 0.25, WID, FLR, FLR + SH, WALL, MT.render, 1); });
      box(Fid, sang, mc[0], mc[1], LEN + 0.5, WID + 0.5, FLR + SH, FLR + SH + 0.22, ROOF, MT.slate);   // (the flat roof, overhanging)
      box(Fid, sang, mc[0], mc[1], LEN + 0.56, WID + 0.56, FLR + SH + 0.14, FLR + SH + 0.2, WALLD, MT.metal);   // (its fascia)
      for (var mp = 0; mp < 14; mp++) { var mt = T0 + 1 + rnd(mp + 3) * (LEN - 2), mw = W0 + 0.4 + rnd(mp + 17) * (WID - 0.8), mq = sp(mt, mw); B.add(P.box(), M4.trs(mq[0], FLR + SH + 0.235, mq[1], sang + rnd(mp) * 0.5, 1.2 + rnd(mp + 5) * 2.2, 0.03, 0.8 + rnd(mp + 9) * 1.4), MOSS, MT.sand); }   // (moss patches)
      for (var dr = 0; dr < 5; dr++) { var dt = T0 + 3.5 + dr * 6.6, dq = sp(dt, W0 - 0.16); box(Fid, sang, dq[0], dq[1], 3.2, 0.06, FLR, FLR + 2.6, DOOR, MT.metal);   // (roller doors onto the compound)
        for (var sl2 = 0; sl2 < 10; sl2++) B.add(P.box(), M4.trs(dq[0] - so[0] * 0.02, FLR + 0.15 + sl2 * 0.25, dq[1] - so[1] * 0.02, sang, 3.18, 0.02, 0.02), hex('#737b81'), MT.metal);
        var hq = sp(dt, W0 - 0.3); box(Fid, sang, hq[0], hq[1], 3.4, 0.2, FLR + 2.6, FLR + 2.9, WALLD, MT.metal); }
      var pd = sp(T1 - 1.4, W0 - 0.16); box(Fid, sang, pd[0], pd[1], 0.95, 0.06, FLR, FLR + 2.05, hex('#2b3a2b'), MT.paint);   // (a pedestrian door)
      for (var hw = 0; hw < 8; hw++) { var wt = T0 + 2.5 + hw * 4.3, wq2 = sp(wt, W1 + 0.16); box(Fid, sang, wq2[0], wq2[1], 1.6, 0.06, FLR + 2.0, FLR + 2.7, hex('#1c2429'), MT.glass); var sq = sp(wt, W1 + 0.2); box(Fid, sang, sq[0], sq[1], 1.7, 0.12, FLR + 1.94, FLR + 2.0, SILL, MT.concrete); }   // (high windows on the field side)
      var STRIP = [sp(T0 - 0.6, W0 - 0.4), sp(T1 + 0.6, W0 - 0.4), sp(T1 + 0.6, W1 + 1.2), sp(T0 - 0.6, W1 + 1.2)];
      function inStrip(x, z) { var c = false; for (var i = 0, j = 3; i < 4; j = i++) { var a = STRIP[i], b = STRIP[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
      BC.BOAT_COMPOUND = { poly: POLY, inside: function (x, z) { return inside(x, z) || inStrip(x, z); } };   // (no trees or grass in it or the strip - js/world.js)
    })();

    // ---------- Portora Boat Club (Enniskillen Royal Boat Club since 2016): the boathouse on the bank below the school ----------
    //  from photographs of it from the river: the big boat shed - dark green profiled steel cladding over a pale block plinth, a
    //  shallow pitched roof with its ridge along the river, ENNISKILLEN ROYAL BOAT CLUB in gold letters along its river side with a
    //  row of oars mounted over them, a roller door in its downstream gable; beyond it the pale-clad clubhouse with its deck to the
    //  water, and a smaller pale shed with green doors
    (function () {
      var GRN = hex('#2f463a'), RIB = hex('#273c31'), PL = hex('#c2b9a4'), ROOF = hex('#4a4e53'), PALE = hex('#d9cdaa'), PALE2 = hex('#cbbd97'), GOLD = hex('#dcb85e', 0.15),
        DOOR = hex('#5b6368'), LW = -26.65, y0 = ground(146.0, 58.0);
      SITES.boat.forEach(function (S) {
        var F = frame(S), a = S.a, y = ground(S.x, S.z), hw = S.w / 2, hl = S.l / 2;   // local +x faces the river
        box(F, a, 0, 0, S.w + 0.6, S.l + 0.6, y - 1.2, y + 0.1, hex('#9d9a92'), MT.concrete, 3);
        var ux = -Math.sin(a), uz = -Math.cos(a), nx = Math.cos(a), nz = -Math.sin(a);   // (along the river face, and out of it)
        if (S.kind === 'shed') {
          var Hh = 4.6, PLh = 1.2, BRK = hex('#c8b184');
          // walls: the buff brick base, the green cladding over it (the river face, the land face, the two gables), ribs on the cladding.
          //  (v192, from the club's own photographs: the base is buff brick - waist high along the river, up past the door heads on the
          //  downstream gable, the Northridge Boathouse end)
          [[hw, 0, 0.3, S.l, PLh], [-hw, 0, 0.3, S.l, PLh], [0, -hl, S.w, 0.3, PLh], [0, hl, S.w, 0.3, 2.75]].forEach(function (w) {
            box(F, a, w[0], w[1], w[2], w[3], y, y + w[4], BRK, MT.brick, 1); box(F, a, w[0], w[1], w[2], w[3], y + w[4], y + Hh, GRN, MT.metal, 1); });
          for (var gr = -hw + 0.3; gr < hw; gr += 0.3) box(F, a, gr, hl + 0.17, 0.12, 0.05, y + 2.75, y + Hh + (1 - Math.abs(gr) / hw) * S.w * 0.11 - 0.1, RIB, MT.metal);   // (the gable's cladding ribs)
          for (var r = -hl + 0.5; r < hl; r += 0.9) { box(F, a, hw + 0.17, r, 0.05, 0.12, y + PLh, y + Hh, RIB, MT.metal); box(F, a, -hw - 0.17, r, 0.05, 0.12, y + PLh, y + Hh, RIB, MT.metal); }
          // the downstream gable: a wide roller door the boats come out through; a door for people at the end of the river face
          box(F, a, -2.65, hl + 0.17, 3.9, 0.12, y, y + 2.7, DOOR, MT.metal); for (var dr = 0; dr < 8; dr++) box(F, a, -2.65, hl + 0.24, 3.9, 0.02, y + 0.15 + dr * 0.31, y + 0.18 + dr * 0.31, hex('#4a5155'), MT.metal);
          // the Northridge Boathouse end: its door in a yellow frame, a window behind a black mesh grille, the name over them in gold
          //  letters edged in black - NORTHRIDGE / BOATHOUSE / TOWARDS A SHARED FUTURE
          box(F, a, 0.75, hl + 0.19, 1.3, 0.1, y, y + 2.35, hex('#e2c12a'), MT.paint); box(F, a, 0.75, hl + 0.22, 1.05, 0.1, y, y + 2.22, hex('#1c1f22'), MT.metal);
          box(F, a, 3.3, hl + 0.19, 1.9, 0.08, y + 0.85, y + 2.45, hex('#2b2f33'), MT.metal);
          for (var mg = 0; mg < 10; mg++) box(F, a, 2.4 + mg * 0.2, hl + 0.24, 0.025, 0.02, y + 0.85, y + 2.45, hex('#0e0f10'), MT.metal);
          for (var mh = 0; mh < 8; mh++) box(F, a, 3.3, hl + 0.24, 1.9, 0.02, y + 0.95 + mh * 0.2, y + 0.975 + mh * 0.2, hex('#0e0f10'), MT.metal);
          if (ctx.font) { var gu = [Math.cos(a), -Math.sin(a)], gn = [Math.sin(a), Math.cos(a)], INK = hex('#121212'), pg = F(-0.6, hl + 0.2);
            [['NORTHRIDGE', 4.05, 0.62], ['BOATHOUSE', 3.3, 0.62], ['TOWARDS A SHARED FUTURE', 2.86, 0.27]].forEach(function (ln) {
              ctx.font(ln[0], pg, gu[0], gu[1], gn[0], gn[1], y + ln[1], ln[2], GOLD, { edge: true, edgeCol: INK, res: ln[2] > 0.4 ? 44 : 30 }); }); }
          box(F, a, hw + 0.17, hl - 1.6, 0.1, 1.0, y, y + 2.15, hex('#22302a'), MT.metal);
          pitched(F, a, y + Hh, hw, hl, S.w * 0.11, ROOF, GRN, 0.3);
          // the name, and the oars over it
          if (ctx.font) { var pb = F(hw + 0.2, -0.8); ctx.font('ENNISKILLEN ROYAL BOAT CLUB', pb, ux, uz, nx, nz, y + 2.15, 0.36, GOLD, { res: 36 }); }
          var BL = [hex('#151515'), hex('#f2c230'), hex('#c8202f')];
          // (the photographs: the oars stand blade-up in a rack against the wall at the Northridge end of the river face, a few with
          //  maroon blades leaning further along)
          for (var o = 0; o < 14; o++) { var oz = hl - 0.9 - o * 0.17, lean = 0.12 + 0.03 * (o % 3), oc = F(hw + 0.35 + lean * 0.5, oz);
            B.add(BC.P.box(), M4.trs(oc[0], y + 1.85, oc[1], a, 0.04, 3.6, 0.04), hex('#e8e2d0'), MT.wood);
            B.add(BC.P.box(), M4.trs(oc[0] + nx * 0.02, y + 3.85, oc[1] + nz * 0.02, a, 0.03, 0.5, 0.2), BL[0], MT.paint);
            B.add(BC.P.box(), M4.trs(oc[0] + nx * 0.035, y + 3.95, oc[1] + nz * 0.035, a, 0.02, 0.1, 0.2), BL[1 + (o % 2)], MT.paint); }
          box(F, a, hw + 0.4, hl - 2.0, 0.08, 2.6, y + 1.2, y + 1.26, hex('#3a3f44'), MT.metal);   // (the rack's rail)
          for (var o2 = 0; o2 < 3; o2++) { var oc2 = F(hw + 0.45, -2.2 - o2 * 0.22);
            B.add(BC.P.box(), M4.trs(oc2[0], y + 1.85, oc2[1], a, 0.04, 3.6, 0.04), hex('#e8e2d0'), MT.wood);
            B.add(BC.P.box(), M4.trs(oc2[0] + nx * 0.02, y + 3.85, oc2[1] + nz * 0.02, a, 0.03, 0.5, 0.2), hex('#7a1f2b'), MT.paint); }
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
      // (the yard, v190: its frame on the quay as the level-21 aerial shows it - local x out to the river, the quay's edge at x = 8.1,
      //  the floating pontoon 2.7 m wide along it with the boats tied at its outer edge, a blue landing stage past its south end;
      //  js/world.js keeps the water under the pontoon, js/play.js walks the crew along it)
      var Fy = frame(YARD), A = YARD.a, CONC = hex('#a9a69e'), DECK = hex('#7d7a74');
      box(Fy, A, 2.55, 3.5, 11.1, 63, y0 - 1.4, y0 + 0.05, CONC, MT.concrete, 3);   // the quay and the hard standing in front of the buildings
      box(Fy, A, -9.5, -0.75, 13, 20.5, y0 - 1.2, y0 + 0.04, CONC, MT.concrete, 3);   // and back between the clubhouse and the boat shed
      box(Fy, A, 9.45, 2, 2.7, 58, LW - 0.35, LW + 0.32, DECK, MT.concrete, 3);   // the pontoon
      box(Fy, A, 10.75, 2, 0.12, 58, LW + 0.25, LW + 0.42, hex('#2b2b2b'), MT.metal);   // (its rubbing strip)
      for (var p = 0; p < 10; p++) { var pq = Fy(10.95, -25 + p * 6); B.add(P.cyl(8, 1, 1, true), M4.trs(pq[0], LW + 0.3, pq[1], 0, 0.24, 3.0, 0.24), hex('#4d5257'), MT.metal); }
      for (var g = 0; g < 6; g++) box(Fy, A, 9.45, -3 + g * 1.0, 2.2, 1.02, LW - 0.2, y0 - g * (y0 - LW - 0.3) / 6, hex('#8a6a4a'), MT.wood, 3);   // the gangway down onto it
      box(Fy, A, 10.1, 33.75, 4.0, 4.5, LW - 0.3, LW + 0.3, hex('#2f6f9f'), MT.paint, 3);   // the blue landing stage
      // boats on their racks on the hard standing between the clubhouse and the shed: long, slim shells, two tiers
      for (var r = 0; r < 6; r++) { var by = y0 + 0.8 + Math.floor(r / 3) * 0.55; box(Fy, A, 3.0 + (r % 3) * 1.4, 0, 0.45, 12.5, by, by + 0.28, [hex('#f0efe9'), hex('#e3c542'), hex('#2d5f9a')][r % 3], MT.paint); }
      [-6, 6].forEach(function (o) { box(Fy, A, 4.4, o, 4.6, 0.08, y0 + 0.75, y0 + 0.8, hex('#5a5f66'), MT.metal); box(Fy, A, 4.4, o, 0.08, 0.08, y0, y0 + 1.6, hex('#5a5f66'), MT.metal, 1); });
    })();

    // distance from Castle Lane's centreline (nothing solid within its 2.3 m half-width plus a margin)
    function laneDist(x, z) { var L = (BC.SITE && BC.SITE.castleLane) || [], best = 1e9;
      for (var i = 0; i < L.length - 1; i++) { var p = L[i], q = L[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / l2));
        best = Math.min(best, Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t)); } return best; }
    // a strip along Castle Lane on its field (west) side, from o0 to o1 metres beyond the lane's edge, between two z's
    function laneSide(zA, zB, o0, o1, lift, col, mat) {
      var L = (BC.SITE && BC.SITE.castleLane) || [], HW = 2.3;
      for (var i = 0; i < L.length - 1; i++) { var p = L[i], q = L[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz);
        if (l < 0.01 || Math.max(p[1], q[1]) < Math.min(zA, zB) || Math.min(p[1], q[1]) > Math.max(zA, zB)) continue;
        var nx = -dz / l, nz = dx / l; if (nx > 0) { nx = -nx; nz = -nz; }
        var n = Math.ceil(l / 1.5);
        for (var k = 0; k < n; k++) { var t = (k + 0.5) / n, cx = p[0] + dx * t, cz = p[1] + dz * t; if (cz < Math.min(zA, zB) || cz > Math.max(zA, zB)) continue;
          var o = HW + (o0 + o1) / 2, X = cx + nx * o, Z = cz + nz * o, g = ground(X, Z);
          B.add(BC.P.box(), M4.trs(X, g + lift / 2, Z, Math.atan2(-dz, dx), l / n + 0.05, lift + 0.1, o1 - o0), col, mat); } }
    }

    // ---------- the rugby pitches (three on one levelled field, from OpenStreetMap and the aerial) and their pavilion ----------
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
      // the pavilion and its lay-by on Castle Lane (traced from the aerial photograph; see SITES.pavilion)
      (function () {
        var S = SITES.pavilion, F = frame(S), a = S.a, y0 = S.y, REN = hex('#ddd6c6'), PLN = hex('#8f8a80'), BRN = hex('#6c4f40'), WHT = hex('#e8e4da'),
          CAB = hex('#93a6b0'), CABR = hex('#a9bbc4'), DOOR = hex('#2f4a5e'), GLZ = hex('#26323c'), GRAV = hex('#a59d8b'), TIM = hex('#7a5b3e');
        // a wall along one side of a block with doorways in it: [from, to] along the wall; a lintel over each doorway, a door frame,
        //  the leaf standing open against the inside face; the dark plinth at its foot
        function wallRun(ax, fixed, t0, t1, gaps, h, col, mat, th) {
          th = th || 0.25; var cuts = [t0].concat([].concat.apply([], (gaps || []).map(function (g) { return [g[0], g[1]]; }))).concat([t1]);
          function piece(u0, u1, yb, yt, c, m, kind, extra) { var mid = (u0 + u1) / 2, len = u1 - u0, e = extra || 0; if (len < 0.01) return;
            if (ax === 'z') box(F, a, fixed, mid, th + e, len, yb, yt, c, m, kind); else box(F, a, mid, fixed, len, th + e, yb, yt, c, m, kind); }
          for (var i = 0; i < cuts.length; i += 2) { piece(cuts[i], cuts[i + 1], y0 + 0.45, y0 + h, col, mat, 1); piece(cuts[i], cuts[i + 1], y0 - 0.2, y0 + 0.45, PLN, MT.concrete, 1, 0.04); }
          (gaps || []).forEach(function (g) { piece(g[0], g[1], y0 + 2.15, y0 + h, col, mat, 1);   // the lintel
            [g[0], g[1]].forEach(function (u) { piece(u - 0.04, u + 0.04, y0 + 0.12, y0 + 2.18, FRM, MT.paint, 0, 0.06); });
            piece(g[0] - 0.04, g[1] + 0.04, y0 + 2.12, y0 + 2.2, FRM, MT.paint, 0, 0.06); });
        }
        function floorOf(lx0, lz0, lx1, lz1, col) { box(F, a, (lx0 + lx1) / 2, (lz0 + lz1) / 2, lx1 - lx0, lz1 - lz0, y0 - 0.3, y0 + 0.12, hex('#b4ae9f'), MT.concrete, 3);
          box(F, a, (lx0 + lx1) / 2, (lz0 + lz1) / 2, lx1 - lx0 - 0.3, lz1 - lz0 - 0.3, y0 + 0.12, y0 + 0.135, col, MT.paint); }
        function opening(face, lx, lz, w, yb, yt, col, mat) {   // a window (or a closed door) on a face (x: facing +/-x, z: facing +/-z)
          if (face === 'x') box(F, a, lx, lz, 0.08, w, y0 + yb, y0 + yt, col, mat); else box(F, a, lx, lz, w, 0.08, y0 + yb, y0 + yt, col, mat);
        }
        var FRM = hex('#2f4a5e'), BENCH = hex('#9a7550'), PEG = hex('#c9ccd0'), TILE = hex('#cfe0e6'), VINYL = hex('#8a948c'), WOODF = hex('#a67c52');
        // the gravel lay-by along the lane, north of the building (cars pull in off the lane; the way onto the pitches)
        laneSide(S.z - 27 * Math.cos(a) - 2, S.z - 1.5 * Math.cos(a), 0.05, 5.0, 0.075, GRAV, MT.sand);   // (from the lane's edge, never over it)
        // ---- the brown-roofed block along the lane: the clubroom and its kitchen; doors to the lay-by and the lane, one through to the changing rooms
        floorOf(0, -1.07, 4.05, 9.7, WOODF);
        wallRun('x', -1.07, 0, 4.05, [[1.5, 2.5]], 2.7, REN, MT.render);           // north: the door to the lay-by
        wallRun('x', 9.7, 0, 4.05, [], 2.7, REN, MT.render);
        wallRun('z', 4.05, -1.07, 9.7, [[1.7, 2.7]], 2.7, REN, MT.render);         // east: the door to the lane
        wallRun('z', 0, -1.07, 9.7, [[5.9, 6.9]], 2.7, REN, MT.render);            // west: through to the changing rooms
        pitched(function (lx, lz) { return F(lx + 2.025, lz + 4.315); }, a, y0 + 2.7, 2.025, 5.385, 1.15, BRN, REN, 0.3);   // (centred on the block)
        box(F, a, 2.025, 4.315, 4.05, 10.77, y0 + 2.68, y0 + 2.72, hex('#eeeae2'), MT.ceiling);   // its ceiling
        [5.2, 7.8].forEach(function (z) { opening('x', 4.22, z, 1.3, 1.1, 2.0, GLZ, MT.glass); });
        // inside: the kitchen counter by the north door, a long table with benches, the honours boards and a trophy shelf
        box(F, a, 3.6, 1.9, 0.7, 3.4, y0 + 0.12, y0 + 0.95, hex('#e7e3da'), MT.paint, 7); box(F, a, 3.6, 1.9, 0.76, 3.46, y0 + 0.95, y0 + 1.0, hex('#4d4f52'), MT.concrete);
        box(F, a, 3.7, 1.0, 0.5, 0.5, y0 + 1.0, y0 + 1.35, hex('#c8ccd0'), MT.metal);   // (the urn)
        box(F, a, 2.0, 6.3, 1.0, 4.0, y0 + 0.72, y0 + 0.78, WOODF, MT.wood, 7); [[1.6, 4.5], [2.4, 4.5], [1.6, 8.1], [2.4, 8.1]].forEach(function (l) { box(F, a, l[0], l[1], 0.08, 0.08, y0 + 0.12, y0 + 0.72, hex('#5a4634'), MT.wood); });
        [1.2, 2.8].forEach(function (x) { box(F, a, x, 6.3, 0.35, 3.8, y0 + 0.42, y0 + 0.48, WOODF, MT.wood, 7); });
        box(F, a, 0.15, 3.0, 0.04, 1.6, y0 + 1.2, y0 + 2.2, hex('#3b2a1c'), MT.wood); box(F, a, 0.15, 8.6, 0.04, 1.6, y0 + 1.2, y0 + 2.2, hex('#3b2a1c'), MT.wood);   // honours boards
        if (ctx.letters) { var ux0 = -Math.sin(a), uz0 = -Math.cos(a), nx0 = Math.cos(a), nz0 = -Math.sin(a); ctx.letters('1ST XV', F(0.18, 3.0), -ux0, -uz0, nx0, nz0, y0 + 2.0, 0.012, hex('#d9b84a')); ctx.letters('MEDALLION XV', F(0.18, 8.6), -ux0, -uz0, nx0, nz0, y0 + 2.0, 0.009, hex('#d9b84a')); }
        box(F, a, 2.0, 9.45, 2.6, 0.3, y0 + 1.5, y0 + 1.55, WOODF, MT.wood);
        [1.1, 1.7, 2.3, 2.9].forEach(function (x, k) { box(F, a, x, 9.45, 0.18, 0.18, y0 + 1.55, y0 + 1.85 + (k % 2) * 0.12, hex('#d6b24a'), MT.metal); });   // trophies
        // ---- the white flat-roofed L on its pitch side: two changing rooms, doors out to the pitch, high windows, benches and pegs, showers
        floorOf(-3.3, 0, 0, 3.8, VINYL); floorOf(-6.5, 3.8, 0, 9.95, VINYL);
        wallRun('x', 0, -3.3, 0, [], 3.0, REN, MT.render);                         // north of the small room
        wallRun('z', -3.3, 0, 3.8, [[1.4, 2.4]], 3.0, REN, MT.render);             // its door to the pitch
        wallRun('x', 3.8, -6.5, 0, [[-2.1, -1.1]], 3.0, REN, MT.render);          // between the two rooms: a door through
        wallRun('z', -6.5, 3.8, 9.95, [[4.9, 5.9], [7.8, 8.8]], 3.0, REN, MT.render);   // the big room's doors to the pitch
        wallRun('x', 9.95, -6.5, 0, [], 3.0, REN, MT.render);
        box(F, a, -1.65, 1.9, 3.7, 4.2, y0 + 3.0, y0 + 3.22, WHT, MT.concrete, 4); box(F, a, -3.25, 6.875, 6.9, 6.55, y0 + 3.0, y0 + 3.22, WHT, MT.concrete, 4);
        box(F, a, -1.65, 1.9, 3.8, 4.3, y0 + 3.22, y0 + 3.32, hex('#cfcabe'), MT.paint); box(F, a, -3.25, 6.875, 7.0, 6.65, y0 + 3.22, y0 + 3.32, hex('#cfcabe'), MT.paint);   // fascias
        box(F, a, -1.65, 1.9, 3.3, 3.8, y0 + 2.97, y0 + 3.0, hex('#f2f0ea'), MT.ceiling); box(F, a, -3.25, 6.875, 6.5, 6.15, y0 + 2.97, y0 + 3.0, hex('#f2f0ea'), MT.ceiling);
        opening('z', -1.65, -0.18, 1.6, 2.0, 2.6, GLZ, MT.glass); opening('z', -4.9, 3.62, 2.4, 2.0, 2.6, GLZ, MT.glass);
        [4.3, 6.85, 9.4].forEach(function (z) { opening('x', -6.66, z, 0.8, 2.25, 2.75, GLZ, MT.glass); });
        // benches round the walls, a rail of coat pegs over them; the showers (tiled) in the big room's south-east corner
        function benchRun(ax, fixed, t0, t1, inward) { var mid = (t0 + t1) / 2, len = t1 - t0, o = fixed + inward * 0.3, po = fixed + inward * 0.16;
          if (ax === 'z') { box(F, a, o, mid, 0.4, len, y0 + 0.42, y0 + 0.47, BENCH, MT.wood, 7); box(F, a, po, mid, 0.04, len, y0 + 1.6, y0 + 1.68, BENCH, MT.wood);
            for (var u = t0 + 0.3; u < t1; u += 0.45) box(F, a, po + inward * 0.06, u, 0.1, 0.03, y0 + 1.55, y0 + 1.6, PEG, MT.metal); }
          else { box(F, a, mid, o, len, 0.4, y0 + 0.42, y0 + 0.47, BENCH, MT.wood, 7); box(F, a, mid, po, len, 0.04, y0 + 1.6, y0 + 1.68, BENCH, MT.wood);
            for (u = t0 + 0.3; u < t1; u += 0.45) box(F, a, u, po + inward * 0.06, 0.03, 0.1, y0 + 1.55, y0 + 1.6, PEG, MT.metal); } }
        benchRun('x', 0, -3.1, -0.2, 1); benchRun('z', -0.13, 0.3, 3.5, -1);
        benchRun('x', 9.82, -6.3, -2.6, -1); benchRun('z', -6.37, 6.2, 7.6, 1); benchRun('x', 3.93, -6.3, -2.4, 1);
        box(F, a, -1.1, 8.6, 2.0, 2.6, y0 + 0.135, y0 + 0.15, TILE, MT.tile);   // the shower floor
        box(F, a, -0.16, 8.6, 0.05, 2.6, y0 + 0.15, y0 + 2.2, TILE, MT.tile); box(F, a, -1.1, 9.82, 2.0, 0.05, y0 + 0.15, y0 + 2.2, TILE, MT.tile);
        [7.8, 8.6, 9.4].forEach(function (z) { box(F, a, -0.25, z, 0.12, 0.1, y0 + 1.9, y0 + 2.0, hex('#b8bcc0'), MT.metal); });   // shower heads
        // ---- the grey-blue cabin at its south end (a steel store): ribbed sides, a shallow roof, its doors standing open to the pitch
        box(F, a, -2.45, 12.68, 5.3, 4.04, y0 - 0.1, y0 + 0.25, hex('#7c7f80'), MT.concrete, 3);
        [[-5.1, 10.66, -5.1, 14.7, 'z', [[11.1, 12.9]]], [0.2, 10.66, 0.2, 14.7, 'z', []], [-5.1, 10.66, 0.2, 10.66, 'x', []], [-5.1, 14.7, 0.2, 14.7, 'x', []]].forEach(function (w) {
          var ax = w[4], fixed = ax === 'z' ? w[0] : w[1], t0 = ax === 'z' ? w[1] : w[0], t1 = ax === 'z' ? w[3] : w[2], cuts = [t0].concat([].concat.apply([], w[5])).concat([t1]);
          for (var i = 0; i < cuts.length; i += 2) { var mid = (cuts[i] + cuts[i + 1]) / 2, len = cuts[i + 1] - cuts[i];
            if (ax === 'z') box(F, a, fixed, mid, 0.08, len, y0 + 0.25, y0 + 2.75, CAB, MT.metal, 1); else box(F, a, mid, fixed, len, 0.08, y0 + 0.25, y0 + 2.75, CAB, MT.metal, 1); }
          w[5].forEach(function (g) { box(F, a, fixed, (g[0] + g[1]) / 2, 0.08, g[1] - g[0], y0 + 2.4, y0 + 2.75, CAB, MT.metal, 1); }); });
        box(F, a, -2.45, 12.68, 5.46, 4.2, y0 + 2.75, y0 + 2.92, CABR, MT.metal, 4);
        for (var r = 0; r < 12; r++) { var zz = 10.8 + r * 0.34; if (zz > 11.0 && zz < 13.0) continue; box(F, a, -5.16, zz, 0.06, 0.08, y0 + 0.3, y0 + 2.7, hex('#7f939d'), MT.metal); }
        for (r = 0; r < 12; r++) box(F, a, 0.26, 10.8 + r * 0.34, 0.06, 0.08, y0 + 0.3, y0 + 2.7, hex('#7f939d'), MT.metal);
        box(F, a, -5.9, 11.0, 1.4, 0.05, y0 + 0.3, y0 + 2.4, hex('#6c818b'), MT.metal); box(F, a, -5.9, 13.0, 1.4, 0.05, y0 + 0.3, y0 + 2.4, hex('#6c818b'), MT.metal);   // the leaves, swung open
        // the kit inside: tackle bags, a stack of cones, a net of balls, a tackle shield rack, corner flags
        [[-4.3, 14.1], [-3.4, 14.1], [-2.5, 14.1]].forEach(function (b, k) { B.add(P.cyl(10, 1, 1, false), M4.trs(F(b[0], b[1])[0], y0 + 0.65, F(b[0], b[1])[1], 0, 0.36, 1.1, 0.36), hex(['#1d3f8f', '#c8202f', '#1d3f8f'][k]), MT.paint); cols.add(F(b[0], b[1])[0], F(b[0], b[1])[1], 0.2, 0.2, 0, y0, y0 + 1.2, 7); });
        for (var cq = 0; cq < 8; cq++) B.add(P.cyl(10, 0.2, 1, false), M4.trs(F(-0.6, 11.4)[0], y0 + 0.3 + cq * 0.05, F(-0.6, 11.4)[1], 0, 0.22, 0.25, 0.22), hex('#f08a1c'), MT.paint);
        B.add(P.cyl(10, 1, 1, false), M4.trs(F(-0.8, 13.9)[0], y0 + 0.55, F(-0.8, 13.9)[1], 0, 0.5, 0.8, 0.5), hex('#e8e4d8'), MT.paint); cols.add(F(-0.8, 13.9)[0], F(-0.8, 13.9)[1], 0.25, 0.25, 0, y0, y0 + 1.0, 7);
        [-1.4, -1.9].forEach(function (x) { box(F, a, x, 11.2, 0.1, 0.6, y0 + 0.25, y0 + 1.2, hex('#2d2d30'), MT.paint, 7); });
        // the Eisenhower Playing Fields board at the lay-by (the commemorative panel: posts, a dark board under a gold title band)
        var bx0 = -3.6, bz0 = -4.5;
        [-0.95, 0.95].forEach(function (o) { box(F, a, bx0, bz0 + o, 0.12, 0.12, y0, y0 + 2.2, hex('#3a3a3a'), MT.metal, 1); });
        box(F, a, bx0 + 0.04, bz0, 0.06, 2.0, y0 + 0.75, y0 + 2.05, hex('#25292c'), MT.paint, 1);
        box(F, a, bx0 + 0.08, bz0, 0.03, 1.9, y0 + 1.82, y0 + 1.98, hex('#c9a940'), MT.paint);
        if (ctx.letters) { var ux = -Math.sin(a), uz = -Math.cos(a), nx = Math.cos(a), nz = -Math.sin(a), pb = F(bx0 + 0.11, bz0);
          ctx.letters('THE EISENHOWER PLAYING FIELDS', pb, ux, uz, nx, nz, y0 + 1.86, 0.012, hex('#26292c')); }
      })();
      // Castle Lane's houses (SITES.laneHouses; local x to the back gardens, east; local z along the lane, south)
      SITES.laneHouses.forEach(function (S, k) {
        var F = frame(S), a = S.a, y = S.y, BRK = hex(['#8d4b38', '#93513c', '#874635'][k]), RFC = hex('#6f5a47'), FR = hex('#f1efe8'), WINC = hex('#24303a'),
          FEN = hex('#7b5a3c'), HEDGE = hex('#2f5a2c');
        box(F, a, 0, 0, 8, 20, y - 0.8, y + 5.5, BRK, MT.brick, 1);
        pitched(F, a, y + 5.5, 4, 10, 2.8, RFC, BRK, 0.35);
        [-5, 5].forEach(function (z) { box(F, a, 0, z, 0.7, 1.1, y + 7.3, y + 9.1, BRK, MT.brick, 1); box(F, a, 0, z, 0.8, 1.2, y + 9.1, y + 9.25, hex('#9a8f84'), MT.concrete); });
        [-1, 1].forEach(function (side) { [-7.6, -2.6, 2.6, 7.6].forEach(function (z) { [1.5, 4.1].forEach(function (wy) {
          box(F, a, side * 4.03, z, 0.06, 1.3, y + wy - 0.6, y + wy + 0.6, FR, MT.paint); box(F, a, side * 4.06, z, 0.04, 1.1, y + wy - 0.5, y + wy + 0.5, WINC, MT.glass); }); }); });
        [-5, 5].forEach(function (z) { box(F, a, -4.05, z, 0.08, 1.0, y, y + 2.1, hex(['#2e4a6b', '#6b2e2e', '#2e5b3c'][k]), MT.paint);
          var pc = F(-6.3, z); if (laneDist(pc[0], pc[1]) > 4.5) box(F, a, -6.3, z, 4.4, 1.2, y - 0.2, y + 0.06, hex('#a9a499'), MT.paving); });   // front doors (one to each house of the pair), their paths
        // the outhouse at the back by the south gable: rendered, a flat dark roof
        box(F, a, 7.5, 12, 5, 5, y - 0.4, y + 2.6, hex('#b9ad9c'), MT.render, 1); box(F, a, 7.5, 12, 5.3, 5.3, y + 2.6, y + 2.8, hex('#3b3d40'), MT.roof, 4);
        // front hedge along the lane (gaps for the paths), the back gardens: post-and-rail between them, the field hedge at their end
        [[-11, -6.1], [-3.9, 3.9], [6.1, 11]].forEach(function (r) { for (var hz = r[0]; hz < r[1] - 0.01; hz += 0.7) { var e = Math.min(hz + 0.7, r[1]), c0 = F(-8.6, (hz + e) / 2);
          if (laneDist(c0[0], c0[1]) < 3.0) continue;   // (never out over the lane)
          box(F, a, -8.6, (hz + e) / 2, 0.8, e - hz, y - 0.2, y + 1.1, HEDGE, MT.leaf, 1); } });
        function fence(lx0, lz0, lx1, lz1) { var L = Math.hypot(lx1 - lx0, lz1 - lz0), ang = a - Math.atan2(lz1 - lz0, lx1 - lx0), n = Math.ceil(L / 2.4);
          function gy(t) { var c = F(lx0 + (lx1 - lx0) * t, lz0 + (lz1 - lz0) * t); return ground(c[0], c[1]); }
          for (var i = 0; i <= n; i++) { var t = i / n, g = gy(t); box(F, a, lx0 + (lx1 - lx0) * t, lz0 + (lz1 - lz0) * t, 0.11, 0.11, g - 0.3, g + 1.2, FEN, MT.wood);
            if (i < n) { var tm = (i + 0.5) / n, gm = (g + gy((i + 1) / n)) / 2, seg = L / n, rise = gy((i + 1) / n) - g, sl = Math.atan2(rise, seg);
              [0.45, 0.95].forEach(function (h) { var c = F(lx0 + (lx1 - lx0) * tm, lz0 + (lz1 - lz0) * tm); B.add(BC.P.box(), M4.trs(c[0], gm + h + 0.05, c[1], ang, Math.hypot(seg, rise), 0.1, 0.06, 0, sl), FEN, MT.wood);
                if (h > 0.5) cols.add(c[0], c[1], seg / 2, 0.08, ang, gm, gm + 1.1, 1); }); } } }
        fence(4.2, 0, 19, 0); fence(4.5, 14.6, 19, 14.6); if (k === 0) fence(4.2, -10.5, 19, -10.5);
        for (var hz = -10; hz < 14.9; hz += 2.5) { var hc = F(19.4, hz + 1.25), hg = ground(hc[0], hc[1]); box(F, a, 19.4, hz + 1.25, 1.2, 2.55, hg - 0.4, hg + 1.8, HEDGE, MT.leaf, 1); }   // (following the rising field)
      });
      // timber post-and-rail fencing between Castle Lane and the playing fields (as along the lane's end at Portora Castle), from the
      //  castle car park down the pitches' side to the field's south end - open at the lay-by and the pavilion
      (function () {
        var L = (BC.SITE && BC.SITE.castleLane) || [], TIM = hex('#7d6046'), POST = hex('#6a4f39');
        function runs(zA, zB) {   // along the lane between two z's, 4.4 m off its centre on the field side
          for (var i = 0; i < L.length - 1; i++) { var p = L[i], q = L[i + 1]; if (Math.max(p[1], q[1]) < zA || Math.min(p[1], q[1]) > zB || q[1] < p[1]) continue;
            var dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, nx = -uz, nz = ux;
            if (nx > 0) { nx = -nx; nz = -nz; }   // (the field side: west)
            var t0 = Math.max(0, (zA - p[1]) / dz), t1 = Math.min(1, (zB - p[1]) / dz), n = Math.ceil((t1 - t0) * l / 2.4), ry = Math.atan2(-uz, ux), OF = 3.3;
            for (var k = 0; k <= n; k++) { var t = t0 + (t1 - t0) * k / n, x = p[0] + dx * t + nx * OF, z = p[1] + dz * t + nz * OF, g = ground(x, z);
              B.add(BC.P.box(), M4.trs(x, g + 0.55, z, 0, 0.12, 1.3, 0.12), POST, MT.wood);
              if (k < n) { var t2 = t0 + (t1 - t0) * (k + 0.5) / n, xm = p[0] + dx * t2 + nx * OF, zm = p[1] + dz * t2 + nz * OF, gm = ground(xm, zm), seg = (t1 - t0) * l / n;
                [0.42, 0.74, 1.06].forEach(function (h) { B.add(BC.P.box(), M4.trs(xm, gm + h, zm, ry, seg, 0.1, 0.04), TIM, MT.wood); });
                cols.add(xm, zm, seg / 2, 0.08, ry, gm, gm + 1.15, 1); } } }
        }
        runs(-597, -500.5); runs(-455, -372);   // (open at the lay-by and the pavilion; stopping short of the houses)
      })();
    })();

    // ---------- the Portora gate screen ----------
    //  (Street View, Sept 2025: from Lough Shore Road the low rubble wall with railings along the road ends at a square pier; a short
    //   railing on a low wall runs on to the first pair of Corinthian columns, the wrought-iron carriage gates hang between the pairs,
    //   and the drive passes the far pair. The gates' leaves are drawn each frame (js/cine.js) so they can swing - open for the
    //   arrival, shut by THE GLITCH's lockdown)
    (function () {
      var S = SITES.gates, F = frame(S), a = S.a, gy = ground(S.x, S.z), STN = hex('#a29e95'), CAP = hex('#b3aea3'), IRON = hex('#16181a'), SH = hex('#97948c');   // (the columns and entablatures are smooth dressed stone, not coursed - the photograph)
      // (v207) each column as the photographs show them (the Irish Aesthete, Jan 2016; Street View): weathered grey limestone, the
      //  shaft plain - not fluted - in five drums with their joints showing and a gentle entasis, on an Attic base (two tori and a
      //  scotia) on a square plinth and pedestal block; a Corinthian capital - a bell wrapped in two rows of acanthus leaves curling
      //  out at their tips, volutes springing to the corners, a concave-sided abacus with a fleuron on each face; the stone stained
      //  darker low down and in the shadowed mouldings. (They came from the bow-fronted portico of Innismore Hall, c.1840)
      function stone(k, d) { var r = 0.5 + 0.5 * Math.sin(k * 12.9898 + 78.233), v = (r - 0.5) * 0.09 - (d || 0) * 1.4; return [0.53 + v, 0.53 + v * 0.98, 0.505 + v * 0.95]; }   // (weathered grey limestone, no two stones quite alike)
      function column(lx, ci) { var c = F(lx, 0), x = c[0], z = c[1], y = gy;
        B.add(PR.topSides, M4.trs(x, y + 0.2, z, a, 1.06, 0.5, 1.06), stone(ci, 0.07), MT.concrete);                 // pedestal block, darkened by the splash
        B.add(PR.topSides, M4.trs(x, y + 0.535, z, a, 0.98, 0.17, 0.98), stone(ci + 1, 0.04), MT.concrete);        // plinth
        B.add(P.torus(20, 0.16), M4.trs(x, y + 0.67, z, 0, 0.86, 0.86, 0.86), stone(ci + 2, 0.03), MT.render);    // lower torus
        B.add(P.cyl(20, 1, 1, false), M4.trs(x, y + 0.76, z, 0, 0.74, 0.1, 0.74), stone(ci + 3, 0.08), MT.render);  // scotia, in shadow
        B.add(P.torus(20, 0.14), M4.trs(x, y + 0.83, z, 0, 0.8, 0.8, 0.8), stone(ci + 4, 0.02), MT.render);        // upper torus
        var D = 5, y0 = 0.88, y1 = 5.3, dh = (y1 - y0) / D;
        function dia(t) { return t < 0.33 ? 0.76 : 0.76 - 0.1 * Math.pow((t - 0.33) / 0.67, 1.4); }   // (entasis: straight for a third, then tapering)
        for (var d = 0; d < D; d++) { var t0 = d / D, t1 = (d + 1) / D, r0 = dia(t0), r1 = dia(t1);
          B.add(P.cyl(28, r1 / r0, 1, false), M4.trs(x, y + y0 + dh * (d + 0.5), z, d * 0.7, r0, dh - 0.012, r0), stone(ci * 7 + d, d === 0 ? 0.03 : 0), MT.render);
          if (d > 0) B.add(P.cyl(28, 1, 1, false), M4.trs(x, y + y0 + dh * d, z, 0, r0 - 0.008, 0.016, r0 - 0.008), [0.42, 0.41, 0.39], MT.render); }   // (the drum joints)
        for (var sk = 0; sk < 7; sk++) { var sa2 = (sk * 2.4 + ci * 1.3), sl2 = 0.8 + ((sk * 37 + ci * 11) % 10) / 10 * 2.6, sy2 = y + 5.2 - sl2 / 2 - ((sk * 13) % 5) * 0.2, sr = dia((sy2 - y - y0) / (y1 - y0)) / 2 + 0.002;
          B.add(P.box(), M4.trs(x + Math.sin(sa2) * sr, sy2, z + Math.cos(sa2) * sr, sa2, 0.05 + (sk % 3) * 0.03, sl2, 0.004), [0.4, 0.4, 0.37], MT.render); }   // (rain streaks)
        B.add(P.torus(24, 0.12), M4.trs(x, y + 5.33, z, 0, 0.72, 0.72, 0.72), stone(ci + 5), MT.render);           // astragal
        B.add(P.cyl(24, 1.24, 1, false), M4.trs(x, y + 5.74, z, 0, 0.68, 0.8, 0.68), stone(ci + 6, 0.05), MT.render);   // the bell
        for (var row = 0; row < 2; row++) for (var k = 0; k < 8; k++) {   // two rows of acanthus leaves, the upper set between the lower
          var an = (k + (row ? 0.5 : 0)) / 8 * Math.PI * 2, rr = row ? 0.4 : 0.37, ly = y + 5.36 + row * 0.27, lx2 = x + Math.sin(an) * rr, lz2 = z + Math.cos(an) * rr, hh = row ? 0.46 : 0.4;
          B.add(P.sphere(10), M4.trs(lx2, ly + hh * 0.42, lz2, an, 0.17, hh, 0.07, 0.12), stone(ci + 9 + k, 0.02), MT.render);
          B.add(P.sphere(8), M4.trs(x + Math.sin(an) * (rr + 0.08), ly + hh * 0.88, z + Math.cos(an) * (rr + 0.08), an, 0.15, 0.1, 0.12, 0.9), stone(ci + 3 + k, 0.06), MT.render); }   // (each leaf's tip curling out)
        for (var v = 0; v < 4; v++) { var va = a + Math.PI / 4 + v * Math.PI / 2, vx = x + Math.sin(va) * 0.5, vz = z + Math.cos(va) * 0.5;   // the corner volutes, and their stalks
          B.add(P.torus(14, 0.3), M4.trs(vx, y + 6.0, vz, va, 0.16, 0.16, 0.16, Math.PI / 2), stone(ci + 20 + v, 0.04), MT.render);
          B.add(P.cyl(10, 0.6, 1, false), M4.trs(x + Math.sin(va) * 0.38, y + 5.86, z + Math.cos(va) * 0.38, va, 0.07, 0.3, 0.07, 0.6), stone(ci + 24 + v, 0.03), MT.render); }
        B.add(PR.topSides, M4.trs(x, y + 6.17, z, a, 1.02, 0.1, 1.02), stone(ci + 30), MT.render);                 // abacus
        B.add(PR.topSides, M4.trs(x, y + 6.245, z, a, 0.96, 0.05, 0.96), stone(ci + 31, 0.03), MT.render);
        for (var f2 = 0; f2 < 4; f2++) { var fa = a + f2 * Math.PI / 2, fx = x + Math.sin(fa) * 0.52, fz = z + Math.cos(fa) * 0.52; B.add(P.sphere(8), M4.trs(fx, y + 6.17, fz, fa, 0.09, 0.09, 0.05), stone(ci + 33 + f2, 0.05), MT.render); }   // (fleurons)
        cols.add(c[0], c[1], 0.5, 0.5, a, gy, gy + 6.3, 1); }
      var CN = 0;
      [[-5.58, -3.38], [3.38, 5.58]].forEach(function (pr) {   // two pairs, each under its entablature (v181, from the photograph: the pair's columns wider apart - a pedestrian way between)
        column(pr[0], CN++); column(pr[1], CN++); var m = (pr[0] + pr[1]) / 2, EW = Math.abs(pr[1] - pr[0]) + 1.24;
        // the entablature over the pair: an architrave of two fascias and a fillet, a plain frieze, then the cornice - bed mould, the
        //  deep overhanging corona with its shadowed soffit, and a moulded top
        [[6.27, 6.44, 0.9, 0, 0.02], [6.44, 6.6, 0.95, 0.03, 0], [6.6, 6.65, 1.0, 0.05, 0.03], [6.65, 6.93, 0.92, 0, 0.01], [6.93, 7.01, 1.06, 0.08, 0.05],
          [7.01, 7.17, 1.32, 0.22, 0.0], [7.17, 7.26, 1.22, 0.16, 0.02]].forEach(function (L2, li) {
          box(F, a, m, 0, EW + L2[3] * 2, L2[2], gy + L2[0], gy + L2[1], stone(40 + li + pr[0], L2[4]), MT.render); });
        box(F, a, m, 0, EW + 0.4, 1.28, gy + 7.0, gy + 7.015, [0.4, 0.39, 0.37], MT.render);   // (the corona's soffit, dark in its shadow)
        // (between the pair, a tall iron panel - the left one the pedestrian gate - with the gilded band of ovals the carriage gates have)
        var sd0 = m < 0 ? -1 : 1, la = sd0 * 3.72, lb = sd0 * 5.24, GILT = hex('#a8842f');
        for (var b2 = 0; b2 <= 8; b2++) box(F, a, la + (lb - la) * b2 / 8, 0, 0.03, 0.03, gy + 0.08, gy + 4.45, IRON, MT.metal);
        [0.25, 3.45, 4.25].forEach(function (hh) { box(F, a, (la + lb) / 2, 0, Math.abs(lb - la), 0.05, gy + hh, gy + hh + 0.05, IRON, MT.metal); });
        for (var o2 = 0; o2 < 4; o2++) { var oc = F(la + (lb - la) * (o2 + 0.5) / 4, 0); B.add(P.torus(14, 0.12), M4.trs(oc[0], gy + 3.85, oc[1], a, 0.3, 0.05, 0.62, Math.PI / 2), GILT, MT.metal); }
        cols.add(F((la + lb) / 2, 0)[0], F((la + lb) / 2, 0)[1], Math.abs(lb - la) / 2, 0.08, a, gy - 0.5, gy + 4.5, 1); });
      // a granite-sett apron in front of the gates, out to the road (the photograph)
      (function () { var ap = F(0, 3.6), ag = ground(ap[0], ap[1]); B.add(P.box(), M4.trs(ap[0], ag + 0.005, ap[1], a, 7.2, 0.03, 6.4), hex('#67645f'), MT.paving); })();
      // the carriage gates: two leaves hung on the inner columns, 2.9 m each (drawn and made solid in js/cine.js)
      BC.PORTORA_GATE = { x: S.x, z: S.z, a: a, gy: gy, hinge: 3.05, leaf: 2.95, open: 0 };
      // the short railing on its low wall from the first pair to the end pier, where the roadside wall takes over (js/boundary.js)
      //  - on both sides (v181: the east side had none, and you could walk round the gates); from each end pier the site plan's existing
      //  wall (west) and hedge (east) run on to the roadside boundary (data/boundary.js)
      [-1, 1].forEach(function (sd) {
        box(F, a, sd * 6.86, 0, 1.5, 0.5, gy - 0.5, gy + 0.45, STN, MT.ashlar, 1);   // (v181: the railings beside the gates as tall as the gates, on a low plinth - the photograph)
        for (var b = 0; b < 8; b++) box(F, a, sd * (6.2 + b * 0.19), 0, 0.03, 0.03, gy + 0.45, gy + 2.95, IRON, MT.metal);
        [0.62, 2.55, 2.9].forEach(function (hh) { box(F, a, sd * 6.86, 0, 1.5, 0.04, gy + hh, gy + hh + 0.05, IRON, MT.metal); }); cols.add(F(sd * 6.86, 0)[0], F(sd * 6.86, 0)[1], 0.75, 0.12, a, gy - 0.5, gy + 3.0, 1);
        box(F, a, sd * 8.2, 0, 1.2, 1.2, gy - 0.5, gy + 2.6, hex('#c7c1b2'), MT.ashlar, 1); box(F, a, sd * 8.2, 0, 1.35, 1.35, gy + 2.6, gy + 2.8, CAP, MT.ashlar); });
      // the school's sign board behind the roadside railings beyond the pier (navy, white lettering), on two posts
      var sb = F(-11.2, 0.35), sg = ground(sb[0], sb[1]);   // (in front of the wall, facing the road)
      box(F, a, -11.2, 0.35, 2.4, 0.08, sg + 1.2, sg + 2.7, hex('#1f2f5c'), MT.paint, 1);
      [-1, 1].forEach(function (s2) { box(F, a, -11.2 + s2 * 0.9, 0.3, 0.1, 0.1, sg, sg + 1.25, hex('#2a2c30'), MT.metal); });
      if (ctx.letters) { var ux = Math.cos(a), uz = -Math.sin(a), nx = Math.sin(a), nz = Math.cos(a), lp = F(-11.2, 0.4);
        ctx.letters('ENNISKILLEN', lp, ux, uz, nx, nz, sg + 2.35, 0.02, hex('#f2f2f2')); ctx.letters('ROYAL GRAMMAR', lp, ux, uz, nx, nz, sg + 2.0, 0.02, hex('#f2f2f2')); ctx.letters('SCHOOL', lp, ux, uz, nx, nz, sg + 1.65, 0.02, hex('#f2f2f2')); }
    })();
  };
})(window.BC = window.BC || {});
