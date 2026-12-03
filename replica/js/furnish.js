/* Standard furniture for every room by its use, laid out neatly (the plans' own furniture symbols are not used): pupils' desks in
   rows facing the front in the classrooms, computer desks in the ICT rooms, lab benches in the science labs, big tables in the art
   rooms, kitchen islands in the HE room, keyboards in music, desks in the offices, sofas in the staff room and the chill-out
   space, tables and benches in the dining room, gym machines in the fitness room, benches in the cloaks and changing rooms.
   Nothing is put in a doorway's way, in a wall, or on top of anything else. */
(function (BC) {
  'use strict';
  BC.furnish = function (ctx) {
    var S = ctx.S, info = ctx.info, FB = ctx.FB, cols = ctx.cols, PRIMS = ctx.PRIMS, hex = ctx.hex, MT = ctx.MT, P = ctx.P, M4 = BC.M4;
    var WOOD = hex('#c9b48e'), WOOD2 = hex('#b9a27c'), LEG = hex('#555a60'), GREYT = hex('#3d4248'), WHITE = hex('#eceae4'), BLACK = hex('#121416'),
      DARK = hex('#2a2d31'), STEEL = hex('#b7bcc1'), CHAIRS = ['#2f5d8a', '#3a3f46', '#b4413a', '#2f7a55'].map(hex), SOFA = [hex('#3b6e8f'), hex('#8f4a3b'), hex('#4f7a3a')];
    var stats = { rooms: 0, items: 0 };
    function solid(x, z, y, k) {   // a wall or pane (k: also furniture already placed) at this point, at desk height
      var L = cols.near(x, z);
      for (var i = 0; i < L.length; i++) { var c = L[i]; if (!(c.kind === 1 || c.kind === 2 || (k && c.kind === 7))) continue;
        if (c.y0 > y + 0.6 || c.y1 < y + 0.4) continue; var l = cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw && Math.abs(l[1]) <= c.hd) return true; }
      return false;
    }
    function ray(x, z, y, dx, dz) { for (var t = 0.1; t < 30; t += 0.08) if (solid(x + dx * t, z + dz * t, y, false)) return t; return 30; }
    function clean(n) { return (n || '').toLowerCase().replace(/[^a-z]/g, ''); }
    function kindOf(name) {
      var lo = (name || '').toLowerCase(), n = clean(name);
      if (/\bst\.?\b|store|stor|\bst$|eq\.|equip|wc|toilet|plant|circulation|lift|stair|riser|shower|lobby|void|duct|bin|server|switch|boiler|tank|elect|maint|dark|kiln|prot|hyg|dis\.|cl\.|cld\./.test(lo)) return null;
      if (/hub|foyer|disp|hall|stage|gymnasium|annexe?$/.test(lo) && !/annex/.test(lo)) return null;
      if (/iology|hysics|hemistry|science/.test(n)) return 'lab';
      if (/ictresource|resource|office|hod|reprograph|medic|introom|refroom|recrm|resour|ofic/.test(n)) return /generaloffice/.test(n) ? 'reception' : 'office';
      if (/staffroom/.test(n)) return 'staff';
      if (/diningroom/.test(n)) return 'dining';
      if (/fitness/.test(n)) return 'fitness';
      if (/chillout/.test(n)) return 'chill';
      if (/cloaks/.test(n)) return 'cloaks';
      if (/changing/.test(n)) return 'changing';
      if (/^kitchen$/.test(n)) return 'kitchen';
      if (/hemultipurpose/.test(n)) return 'food';
      if (/dclassroom|ceramics/.test(n)) return 'art';
      if (/music|ensemb|enspract|combens|keybd|record/.test(n)) return /music|keybd/.test(n) ? 'music' : 'ensemble';
      if (/ict|computer|computing|business|graphics/.test(n)) return 'ict';
      if (/grprm/.test(n)) return 'group';
      if (/classroom|genclass|english|form|annex|clas|seminar/.test(n)) return 'class';
      return null;
    }
    // ---- the pieces (x, z: centre on the floor; a: the angle that turns the piece's local x onto the room's side axis) ----
    function bx(x, z, y0, y1, a, w, d, col, mat) { FB.add(PRIMS.topSides, M4.trs(x, (y0 + y1) / 2, z, a, w, y1 - y0, d), col, mat); stats.items++; }
    function at(o, u, v) { return [o.x + o.f[0] * u + o.s[0] * v, o.z + o.f[1] * u + o.s[1] * v]; }   // a room point from (u in from the front, v across)
    function table(o, u, v, w, d, y, h, top, legs) {   // w across the room, d front to back
      var c = at(o, u, v); bx(c[0], c[1], y + h - 0.04, y + h, o.a, w, d, top || WOOD, MT.wood);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { var q = at(o, u + e[1] * (d / 2 - 0.05), v + e[0] * (w / 2 - 0.05)); FB.add(PRIMS.sides, M4.trs(q[0], y + (h - 0.04) / 2, q[1], o.a, 0.04, h - 0.04, 0.04), legs || LEG, MT.metal); });
      cols.add(c[0], c[1], Math.max(0.12, w / 2 - 0.12), Math.max(0.12, d / 2 - 0.12), o.a, y, y + h, 7);
    }
    function chair(o, u, v, y, face, ci) {   // face +1: facing the front (back towards the back of the room)
      var c = at(o, u, v), col = CHAIRS[ci % 4], b = at(o, u + face * 0.2, v);
      bx(c[0], c[1], y + 0.43, y + 0.47, o.a, 0.42, 0.4, col, MT.paint);
      bx(b[0], b[1], y + 0.47, y + 0.85, o.a, 0.42, 0.03, col, MT.paint);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { var q = at(o, u + e[1] * 0.17, v + e[0] * 0.18); FB.add(PRIMS.sides, M4.trs(q[0], y + 0.215, q[1], o.a, 0.025, 0.43, 0.025), LEG, MT.metal); });
    }
    function stool(o, u, v, y, h) { var c = at(o, u, v); FB.add(P.cyl(10, 1, 1, true), M4.trs(c[0], y + h - 0.02, c[1], 0, 0.34, 0.04, 0.34), GREYT, MT.paint); FB.add(P.cyl(6, 1, 1, false), M4.trs(c[0], y + (h - 0.04) / 2, c[1], 0, 0.05, h - 0.04, 0.05), LEG, MT.metal); stats.items++; }
    function monitor(o, u, v, y, face) { var c = at(o, u, v); bx(c[0], c[1], y + 0.8, y + 1.15, o.a, 0.52, 0.03, BLACK, MT.glass); var s = at(o, u + face * 0.04, v); bx(s[0], s[1], y + 0.74, y + 0.82, o.a, 0.06, 0.06, DARK, MT.metal);
      var k = at(o, u - face * 0.22, v); bx(k[0], k[1], y + 0.74, y + 0.755, o.a, 0.42, 0.14, DARK, MT.paint); }
    function cabinet(o, u, v, w, d, y, h, body, top) { var c = at(o, u, v); bx(c[0], c[1], y, y + h - 0.03, o.a, w, d, body, MT.paint); bx(c[0], c[1], y + h - 0.03, y + h, o.a, w + 0.02, d + 0.02, top, MT.tile);
      cols.add(c[0], c[1], Math.max(0.12, w / 2 - 0.1), Math.max(0.12, d / 2 - 0.1), o.a, y, y + h, 7); }
    function sofa(o, u, v, w, y, face, col) { var c = at(o, u, v), b = at(o, u + face * 0.32, v);
      bx(c[0], c[1], y + 0.1, y + 0.45, o.a, w, 0.85, col, MT.paint); bx(b[0], b[1], y + 0.45, y + 0.85, o.a, w, 0.2, col, MT.paint);
      [-1, 1].forEach(function (e) { var q = at(o, u, v + e * (w / 2 - 0.1)); bx(q[0], q[1], y + 0.45, y + 0.62, o.a, 0.2, 0.85, col, MT.paint); });
      cols.add(c[0], c[1], w / 2 - 0.1, 0.32, o.a, y, y + 0.6, 7); }
    function bench(o, u, v, w, d, y) { table(o, u, v, w, d, y, 0.45, WOOD2); }
    // (an office's first desk is somebody's: the game seats a member of staff there - BC.__seats)
    var SEATS = BC.__seats = [];
    function seat(o, u, v, y, name, kind) {
      // (the room's own name from the schedule - the label's text on the sheet is often scrambled or just 'HOD')
      var rm = (S.rooms || []).filter(function (r) { return Math.abs(r[2] - y) < 0.4 && Math.hypot(r[0] - o.lx, r[1] - o.lz) < 3; }).sort(function (a, b) { return Math.hypot(a[0] - o.lx, a[1] - o.lz) - Math.hypot(b[0] - o.lx, b[1] - o.lz); })[0];
      if (rm) name = rm[3];
      if (kind !== 'office' || !/office/i.test(name) || /general office|cleaners/i.test(name)) return;
      var c = at(o, u, v);
      if (SEATS.some(function (q) { return q.room === name && Math.abs(q.y - y) < 0.5 && Math.hypot(q.x - c[0], q.z - c[1]) < 12; })) return;
      SEATS.push({ x: c[0], z: c[1], y: y, ry: Math.atan2(-o.f[0], -o.f[1]), room: name });
    }
    // ---- room by room ----
    var LAB = S.labels, done = [];
    var RMlog = null, seen = [];
    LAB.forEach(function (lab) {
      var name = lab[4] || '', kind = kindOf(name); if (!kind) return;
      var x = lab[0], z = lab[1], y = lab[2]; if (y > 3 && y < 5) y = 4.15; else if (y < -3) y = -4.15; else y = Math.abs(y) < 0.5 ? 0 : y;
      if (done.some(function (d) { return Math.hypot(d[0] - x, d[1] - z) < 2.5 && Math.abs(d[2] - y) < 0.5; })) return; done.push([x, z, y]);
      // the room's frame: the wing its walls follow (the nearest wall's angle), its extent by rays from the label
      var ang = 0;
      for (var dd = 0.5, nr = null; dd < 8 && !nr; dd += 0.5) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (v) { if (nr) return;
        var L = cols.near(x + v[0] * dd, z + v[1] * dd); for (var i = 0; i < L.length; i++) { var c = L[i]; if (c.kind !== 1 && c.kind !== 2) continue; var l = cols.local(c, x + v[0] * dd, z + v[1] * dd); if (Math.abs(l[0]) <= c.hw && Math.abs(l[1]) <= c.hd) { nr = c; break; } } });
      if (nr) { var a0 = Math.atan2(nr.sa, nr.ca); if (Math.abs(Math.abs(a0) - 0.314) < 0.06 || Math.abs(Math.abs(a0) - (Math.PI / 2 - 0.314)) < 0.06 || Math.abs(Math.abs(a0) - (Math.PI / 2 + 0.314)) < 0.06) ang = -0.3141592653589793; }
      // (better, the wing whose floor the label stands on, where only one wing's does: the rooms of the turned wing are square to it)
      var wings = (S.parts || []).filter(function (p) { if (p.kind !== 'nb') return false; var a = p.ang || 0, ca = Math.cos(a), sa = Math.sin(a), lx = x * ca - z * sa, lz = x * sa + z * ca;
        return p.levels.some(function (M) { return Math.abs(M.y - y) < 0.3 && M.floor.some(function (f) { return lx > f[0] + 0.3 && lx < f[2] - 0.3 && lz > f[1] + 0.3 && lz < f[3] - 0.3; }); }); });
      if (wings.length === 1) ang = wings[0].ang || 0;
      var ex = [Math.cos(ang), -Math.sin(ang)], ez = [Math.sin(ang), Math.cos(ang)];
      function med(dx, dz) { var v = []; [-1.2, -0.6, 0, 0.6, 1.2].forEach(function (o) { v.push(ray(x - dz * o, z + dx * o, y, dx, dz)); }); v.sort(function (a, b) { return a - b; }); return v[2]; }
      var r1 = med(ex[0], ex[1]), r2 = med(-ex[0], -ex[1]), r3 = med(ez[0], ez[1]), r4 = med(-ez[0], -ez[1]);
      var wX = r1 + r2, wZ = r3 + r4; if (wX < 1.6 || wZ < 1.6 || wX > 40 || wZ > 40) return;
      // (the rays slip out through doorways and open sides: a room found much bigger than the area the plans give it is not furnished,
      //  and a room already furnished from another label is not done twice)
      var area = +lab[5] || 0;
      // (where a ray slipped out through a doorway or an open side, the room comes out too long that way: the longer ray of the pair
      //  is cut back so the room has the area the plans give it - or, with no area given, a classroom's 11 m)
      function trim() { var ax = wX >= wZ, other = ax ? wZ : wX, tgt = area > 4 ? area / other : 11, cur = ax ? wX : wZ; if (cur <= tgt * 1.2) return false;
        if (ax) { if (r1 >= r2) r1 = Math.max(0.8, tgt - r2); else r2 = Math.max(0.8, tgt - r1); wX = r1 + r2; }
        else { if (r3 >= r4) r3 = Math.max(0.8, tgt - r4); else r4 = Math.max(0.8, tgt - r3); wZ = r3 + r4; } return true; }
      if ((area > 4 && wX * wZ > area * 1.35 + 3) || (!area && Math.max(wX, wZ) > 14)) trim();
      if ((area > 4 && wX * wZ > area * 1.6 + 4) || (!area && Math.max(wX, wZ) > 14)) return;
      var cxl = (r1 - r2) / 2, czl = (r3 - r4) / 2, cx = x + ex[0] * cxl + ez[0] * czl, cz = z + ex[1] * cxl + ez[1] * czl;
      if (seen.some(function (q) { return Math.abs(q[2] - y) < 0.5 && Math.hypot(q[0] - cx, q[1] - cz) < 1.5; })) return; seen.push([cx, cz, y]);
      // the front: for teaching rooms the fit-out's own front wall (display and teacher's desk) if it found this room; else the end of
      // the long axis with less glazing
      var RM = (info.rooms || []).filter(function (r) { return Math.abs(r.y - y) < 0.5 && Math.hypot(r.x - cx, r.z - cz) < 1.5; })[0];
      var longX = wX >= wZ, Ax = longX ? ex : ez, Bx = longX ? ez : ex, Lr = longX ? wX : wZ, Wd = longX ? wZ : wX;
      var f = [Ax[0], Ax[1]], front = [cx - Ax[0] * Lr / 2, cz - Ax[1] * Lr / 2];
      if (RM && RM.front) { f = RM.inn; Lr = Math.abs(RM.inn[0] * ex[0] + RM.inn[1] * ex[1]) > 0.7 ? wX : wZ; Wd = Lr === wX ? wZ : wX; front = [cx - f[0] * Lr / 2, cz - f[1] * Lr / 2]; }
      var s = [-f[1], f[0]], o = { x: front[0], z: front[1], f: f, s: s, a: Math.atan2(-s[1], s[0]), L: Lr, W: Wd, lx: x, lz: z };
      // a piece fits where its whole footprint (and a margin round it) is clear of walls, doorways and the pieces already put down
      function fits(u, v, w, d, m) { m = m === undefined ? 0.12 : m;
        if (u - d / 2 < 0.25 || u + d / 2 > Lr - 0.25 || Math.abs(v) + w / 2 > Wd / 2 - 0.2) return false;
        for (var i = 0; i <= 4; i++) for (var j = 0; j <= 4; j++) { var p = at(o, u + (i / 4 - 0.5) * (d + 2 * m), v + (j / 4 - 0.5) * (w + 2 * m));
          if (solid(p[0], p[1], y, true) || (info.inGP && info.inGP(p[0], p[1], y))) return false; }
        return true; }
      stats.rooms++; var n0 = stats.items; (BC.__furn = BC.__furn || []).push(RMlog = { name: name, kind: kind, x: +cx.toFixed(1), z: +cz.toFixed(1), y: y, wX: +wX.toFixed(1), wZ: +wZ.toFixed(1), n: 0 });
      var ci = Math.round(Math.abs(x * 7 + z * 3)) % 4;
      function rows(dw, dd2, gapV, pitchU, u0, uEnd, put) {   // a grid of pieces dw x dd2, aisles gapV, rows pitchU from u0
        var nC = Math.max(1, Math.floor((Wd - 0.8 + gapV) / (dw + gapV))), tot = nC * dw + (nC - 1) * gapV;
        for (var u = u0; u <= uEnd; u += pitchU) for (var c = 0; c < nC; c++) { var v = -tot / 2 + dw / 2 + c * (dw + gapV); if (fits(u, v, dw, dd2 + 0.9, 0.05)) put(u, v); }
      }
      if (kind === 'class' || kind === 'ict') {
        var ict = kind === 'ict';
        rows(ict ? 1.4 : 1.2, 0.6, ict ? 0.9 : 0.7, ict ? 1.7 : 1.45, 2.7, Lr - 1.0, function (u, v) {
          table(o, u, v, ict ? 1.4 : 1.2, ict ? 0.7 : 0.6, y, 0.72);
          [-1, 1].forEach(function (e) { var vv = v + e * (ict ? 0.35 : 0.3); chair(o, u + 0.55, vv, y, 1, ci++); if (ict) monitor(o, u + 0.1, vv, y, 1); });
        });
      } else if (kind === 'group') {
        if (fits(Lr / 2, 0, 1.6, 0.8 + 1.0, 0.05)) { table(o, Lr / 2, 0, 1.6, 0.8, y, 0.72); [-0.4, 0.4].forEach(function (vv) { chair(o, Lr / 2 + 0.6, vv, y, 1, ci++); chair(o, Lr / 2 - 0.6, vv, y, -1, ci++); }); }
      } else if (kind === 'lab') {
        rows(2.4, 1.0, 1.0, 2.2, 2.9, Lr - 1.4, function (u, v) {
          cabinet(o, u, v, 2.4, 1.0, y, 0.9, WHITE, GREYT);
          var g = at(o, u, v); bx(g[0], g[1], y + 0.9, y + 1.15, o.a, 0.04, 0.04, STEEL, MT.metal);   // gas tap
          [-0.8, 0, 0.8].forEach(function (vv) { stool(o, u + 0.75, v + vv, y, 0.65); });
        });
        if (fits(Lr - 0.35, 0, Math.min(Wd - 1.2, 6), 0.6, 0.02)) cabinet(o, Lr - 0.35, 0, Math.min(Wd - 1.2, 6), 0.6, y, 0.9, WHITE, GREYT);   // the worktop along the back wall
      } else if (kind === 'art' || kind === 'food') {
        var art = kind === 'art';
        rows(art ? 1.8 : 1.8, art ? 1.2 : 0.9, 1.1, art ? 2.6 : 2.4, 2.8, Lr - 1.2, function (u, v) {
          if (art) { table(o, u, v, 1.8, 1.2, y, 0.76, hex('#e6e1d6')); [[-0.85, -0.45], [-0.85, 0.45], [0.85, -0.45], [0.85, 0.45]].forEach(function (e) { stool(o, u + e[0], v + e[1], y, 0.6); }); }
          else { cabinet(o, u, v, 1.8, 0.9, y, 0.9, WHITE, hex('#9aa0a6')); var h = at(o, u, v + 0.45); bx(h[0], h[1], y + 0.9, y + 0.915, o.a, 0.6, 0.5, BLACK, MT.glass); [-0.45, 0.45].forEach(function (vv) { stool(o, u + 0.75, v + vv, y, 0.65); }); }
        });
        if (fits(Lr - 0.35, 0, Math.min(Wd - 1.2, 5), 0.6, 0.02)) cabinet(o, Lr - 0.35, 0, Math.min(Wd - 1.2, 5), 0.6, y, 0.9, WHITE, GREYT);
      } else if (kind === 'music') {
        rows(1.3, 0.45, 0.8, 1.5, 2.6, Lr - 1.0, function (u, v) {
          table(o, u, v, 1.3, 0.45, y, 0.7, DARK); var k = at(o, u - 0.05, v); bx(k[0], k[1], y + 0.7, y + 0.78, o.a, 1.15, 0.3, BLACK, MT.paint); bx(k[0], k[1], y + 0.78, y + 0.785, o.a, 1.05, 0.14, WHITE, MT.paint);
          chair(o, u + 0.5, v, y, 1, ci++); });
      } else if (kind === 'ensemble') {
        if (fits(0.6, 0, 1.5, 0.6, 0.05)) { cabinet(o, 0.6, 0, 1.5, 0.6, y, 1.25, BLACK, BLACK); var kb = at(o, 0.95, 0); bx(kb[0], kb[1], y + 0.72, y + 0.76, o.a, 1.3, 0.25, WHITE, MT.paint); }   // an upright piano
        for (var k2 = 0; k2 < 4; k2++) { var vv = (k2 - 1.5) * 0.7, uu = Math.min(Lr - 0.6, 2.3) + Math.abs(vv) * -0.2; if (fits(uu, vv, 0.45, 0.45, 0.05)) chair(o, uu, vv, y, 1, ci++); }
      } else if (kind === 'office' || kind === 'reception') {
        rows(1.4, 0.7, 1.2, 2.0, 1.2, Lr - 0.9, function (u, v) { table(o, u, v, 1.4, 0.7, y, 0.72); monitor(o, u - 0.1, v, y, 1); chair(o, u + 0.55, v, y, 1, ci++); seat(o, u + 0.6, v, y, name, kind); });
      } else if (kind === 'staff') {
        for (var u2 = 1.6; u2 < Lr - 1.0; u2 += 3.4) for (var v2 = -Wd / 2 + 2.0; v2 < Wd / 2 - 1.5; v2 += 4.0) {
          if (!fits(u2, v2, 2.2, 2.4, 0.05)) continue;
          sofa(o, u2 - 0.85, v2, 2.0, y, -1, SOFA[(ci++) % 3]); sofa(o, u2 + 0.85, v2, 2.0, y, 1, SOFA[(ci++) % 3]);
          table(o, u2, v2, 1.0, 0.55, y, 0.42, WOOD2); }
      } else if (kind === 'chill') {
        for (var u3 = 1.4; u3 < Lr - 0.9; u3 += 2.8) for (var v3 = -Wd / 2 + 1.4; v3 < Wd / 2 - 0.9; v3 += 2.8) if (fits(u3, v3, 1.8, 1.0, 0.05)) sofa(o, u3, v3, 1.8, y, (u3 / 2.8) % 2 < 1 ? 1 : -1, SOFA[(ci++) % 3]);
      } else if (kind === 'dining') {
        rows(1.8, 0.8, 0.9, 2.3, 1.6, Lr - 1.2, function (u, v) { table(o, u, v, 1.8, 0.8, y, 0.74, hex('#d9c7a6')); bench(o, u - 0.65, v, 1.8, 0.3, y); bench(o, u + 0.65, v, 1.8, 0.3, y); });
      } else if (kind === 'fitness') {
        var nT = 0;
        for (var v4 = -Wd / 2 + 0.8; v4 < Wd / 2 - 0.6 && nT < 6; v4 += 1.1) {   // treadmills and bikes facing the front wall
          if (!fits(1.3, v4, 0.8, 1.9, 0.05)) continue; var t = at(o, 1.3, v4), cs = at(o, 0.55, v4); nT++;
          if (nT % 3) { bx(t[0], t[1], y, y + 0.22, o.a, 0.8, 1.9, DARK, MT.paint); bx(t[0], t[1], y + 0.22, y + 0.24, o.a, 0.55, 1.6, hex('#1c1d1f'), MT.paint);
            bx(cs[0], cs[1], y + 0.24, y + 1.35, o.a, 0.7, 0.08, LEG, MT.metal); bx(cs[0], cs[1], y + 1.2, y + 1.45, o.a, 0.6, 0.25, BLACK, MT.glass); cols.add(t[0], t[1], 0.35, 0.85, o.a, y, y + 1.4, 7); }
          else { bx(t[0], t[1], y, y + 0.1, o.a, 0.5, 1.2, DARK, MT.paint); var sd = at(o, 1.6, v4); bx(sd[0], sd[1], y + 0.1, y + 0.75, o.a, 0.12, 0.12, LEG, MT.metal); bx(sd[0], sd[1], y + 0.75, y + 0.82, o.a, 0.3, 0.35, BLACK, MT.paint);
            bx(cs[0], cs[1], y + 0.1, y + 1.1, o.a, 0.08, 0.08, LEG, MT.metal); bx(cs[0], cs[1], y + 1.05, y + 1.12, o.a, 0.55, 0.06, LEG, MT.metal); cols.add(t[0], t[1], 0.25, 0.6, o.a, y, y + 1.1, 7); }
        }
        rows(0.5, 1.4, 1.6, 2.6, 4.0, Lr - 1.2, function (u, v) { table(o, u, v, 0.5, 1.4, y, 0.45, BLACK, LEG); });   // weight benches
      } else if (kind === 'cloaks' || kind === 'changing') {
        [-1, 1].forEach(function (e) { var vv = e * (Wd / 2 - 0.4), len = Math.min(Lr - 1.2, 6);
          if (fits(Lr / 2, vv, 0.4, len, 0.02)) { bench(o, Lr / 2, vv, 0.4, len, y); var r = at(o, Lr / 2, e * (Wd / 2 - 0.12)); bx(r[0], r[1], y + 1.55, y + 1.6, o.a, 0.08, len, STEEL, MT.metal); } });
      } else if (kind === 'kitchen') {
        [-1, 1].forEach(function (e) { var vv = e * (Wd / 2 - 0.5), len = Math.min(Lr - 1.4, 8); if (fits(Lr / 2, vv, 0.7, len, 0.02)) cabinet(o, Lr / 2, vv, 0.7, len, y, 0.9, STEEL, STEEL); });
        if (Wd > 4.2 && fits(Lr / 2, 0, 1.2, Math.min(Lr - 3, 4), 0.05)) cabinet(o, Lr / 2, 0, 1.2, Math.min(Lr - 3, 4), y, 0.9, STEEL, STEEL);
      }
      if (kind === 'reception') {   // the reception counter behind the hatch: a desk along the screen, monitor and chair
        (S.parts || []).forEach(function (part) { var W = info.parts[part.id].W; part.levels.forEach(function (L) { if (Math.abs(L.y - y) > 0.3) return;
          (L.hatches || []).forEach(function (h) { var c = W((h[0] + h[2]) / 2, (h[1] + h[3]) / 2); if (Math.hypot(c[0] - cx, c[1] - cz) > 9) return;
            var hv = (h[3] - h[1]) > (h[2] - h[0]), pa = part.ang || 0, nx = Math.cos(hv ? pa : pa - Math.PI / 2), nz = -Math.sin(hv ? pa : pa - Math.PI / 2);
            if ((cx - c[0]) * nx + (cz - c[1]) * nz < 0) { nx = -nx; nz = -nz; }   // into the office
            var q = { x: c[0], z: c[1], f: [nx, nz], s: [-nz, nx] }; q.a = Math.atan2(-q.s[1], q.s[0]);
            var hl = hv ? h[3] - h[1] : h[2] - h[0];   // (the receptionist's desk behind the counter, its whole length, a monitor and chair at each end)
            cabinet(q, 0.75, 0, Math.max(1.2, hl - 0.4), 0.7, y, 0.75, WHITE, WOOD);
            (hl > 2.6 ? [-hl / 4, hl / 4] : [0]).forEach(function (vv, i) { monitor(q, 0.85, vv, y, -1); chair(q, 1.45, vv, y, 1, i); }); }); }); });
      }
      if (stats.items === n0 && kind !== 'cloaks' && kind !== 'changing' && kind !== 'kitchen') {   // (a small room the layout left empty: one desk and a chair)
        var uu = Math.max(0.7, Math.min(Lr / 2, Lr - 0.9));
        if (fits(uu, 0, 1.2, 1.3, 0.02)) { table(o, uu, 0, 1.2, 0.6, y, 0.72); if (kind === 'office' || kind === 'reception') monitor(o, uu - 0.1, 0, y, 1); chair(o, uu + 0.5, 0, y, 1, ci++); seat(o, uu + 0.55, 0, y, name, kind); }
      }
      RMlog.n = stats.items - n0;
    });
    if (window.console) console.log('furnished rooms', stats.rooms, 'pieces', stats.items);
  };
})(window.BC = window.BC || {});
