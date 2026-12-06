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
      DARK = hex('#2a2d31'), STEEL = hex('#b7bcc1'), CHAIRS = ['#2b4766', '#33373d', '#2b4766', '#3c4147'].map(hex), SOFA = [hex('#3b6e8f'), hex('#8f4a3b'), hex('#4f7a3a')];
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
      if (/inst\.? ?st|instrument store/.test(lo)) return 'inststore';
      if (/\bwc\b|toilet|hygiene/.test(lo) && !/store|\bst\b|clnr|clean/.test(lo)) return /acc|^d\.|disab|hygiene/.test(lo) ? 'accwc' : 'wc';
      if (/water tank/.test(lo)) return 'tank';
      if (/boiler/.test(lo)) return 'boiler';
      if (/\bst\.?\b|store|stor|\bst$|eq\.|equip|wc|toilet|plant|circulation|lift|stair|riser|shower|lobby|void|duct|bin|server|switch|boiler|tank|elect|maint|dark|kiln|prot|hyg|dis\.|cl\.|cld\./.test(lo)) return null;
      if (/hub|foyer|disp|hall|stage|gymnasium|annexe?$/.test(lo) && !/annex/.test(lo)) return null;
      if (/iology|hysics|hemistry|science/.test(n)) return 'lab';
      if (/manufacture/.test(n)) return 'workshop';
      if (/computergraphics/.test(n)) return null;   // (the Mac room: built from the sheet itself, below)
      if (/systemsanddesign/.test(n)) return 'sysdesign';
      if (/ictresource|resource|office|hod|reprograph|medic|introom|refroom|recrm|resour|ofic/.test(n)) return /generaloffice/.test(n) ? 'reception' : 'office';
      if (/staffroom/.test(n)) return 'staff';
      // (Portora House, PD25-PD27)
      if (/principal|secretary|sickroom|bedroom/.test(n)) return 'office';
      if (/commonroom|prefect/.test(n)) return 'chill';
      if (/boardroom|sealeroom|meetingroom/.test(n)) return 'board';
      if (/library/.test(n)) return 'library';
      if (/careers/.test(n)) return 'ict';
      if (/kitchenette|teapoint/.test(n)) return 'kitchen';
      if (/study/.test(n)) return 'class';
      if (/diningroom/.test(n)) return 'dining';
      if (/fitness/.test(n)) return 'fitness';
      if (/chillout/.test(n)) return 'chill';
      if (/cloaks/.test(n)) return 'cloaks';
      if (/changing/.test(n)) return 'changing';
      if (/^kitchen$/.test(n)) return 'kitchen';
      if (/hemultipurpose/.test(n)) return 'food';
      if (/dclassroom|ceramics/.test(n)) return 'art';
      if (/music|ensemb|enspract|combens|keybd|record/.test(n)) return /music|keybd/.test(n) ? 'music' : 'ensemble';
      if (/ict|computer|computing|graphics/.test(n)) return 'ict';
      if (/business/.test(n)) return 'class';   // (Business Studies: ordinary desks, no computers)
      if (/instst|instrumentstore|inststore/.test(n)) return 'inststore';
      if (/grprm|grouproom/.test(n)) return 'group';
      if (/classroom|genclass|english|form|annex|clas|seminar/.test(n)) return 'class';
      return null;
    }
    // (nothing stands in front of a door: a 1.2 m clear zone each side of every door leaf, its own width plus 0.3 m either way)
    // (v215: the doors filed by 4 m square, each with its turn worked out once - every piece's corners were measured against every door)
    var DZI = null;
    function doorZone(x, z, y) { var DL = (info.doors && info.doors.list) || [];
      if (!DZI || DZI.n !== DL.length) { DZI = new Map(); DZI.n = DL.length; DL.forEach(function (d) { var r = Math.hypot(d.len / 2 + 0.3, 1.2), e = { d: d, ca: Math.cos(d.a), sa: Math.sin(d.a), h: d.len / 2 + 0.3 };
        for (var gx = Math.floor((d.x - r) / 4); gx <= Math.floor((d.x + r) / 4); gx++) for (var gz = Math.floor((d.z - r) / 4); gz <= Math.floor((d.z + r) / 4); gz++) { var k = (gx + 5000) * 10000 + gz + 5000, L = DZI.get(k); if (!L) DZI.set(k, L = []); L.push(e); } }); }
      var L2 = DZI.get((Math.floor(x / 4) + 5000) * 10000 + Math.floor(z / 4) + 5000); if (!L2) return false;
      for (var i = 0; i < L2.length; i++) { var e2 = L2[i], d = e2.d; if (Math.abs(d.y - y) > 0.5) continue; var dx = x - d.x, dz = z - d.z, al = dx * e2.ca - dz * e2.sa, ac = dx * e2.sa + dz * e2.ca;
        if (Math.abs(al) < e2.h && Math.abs(ac) < 1.2) return true; } return false; }
    function pieceInDoor(x, z, y, a, L, D) {   // (any part of a piece L x D turned by a - M4.trs's sense - in front of a door)
      var ca = Math.cos(a), sa = Math.sin(a), nL = Math.max(2, Math.ceil(L / 0.3)), nD = Math.max(1, Math.ceil(D / 0.3));
      for (var i = 0; i <= nL; i++) for (var j = 0; j <= nD; j++) { var u = (i / nL - 0.5) * L, v = (j / nD - 0.5) * D; if (doorZone(x + u * ca + v * sa, z - u * sa + v * ca, y)) return true; }
      return false; }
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
    function chairAt(x, z, y, a) { var col = CHAIRS[Math.abs(Math.round(x * 3 + z)) % 4], bxk = x - Math.cos(a) * 0.2, bzk = z + Math.sin(a) * 0.2;   // (facing the way a turns local x to)
      bx(x, z, y + 0.43, y + 0.47, a, 0.4, 0.42, col, MT.paint); bx(bxk, bzk, y + 0.47, y + 0.85, a, 0.03, 0.42, col, MT.paint); FB.add(PRIMS.sides, M4.trs(x, y + 0.215, z, a, 0.3, 0.43, 0.3), LEG, MT.metal); }
    function stool(o, u, v, y, h) { var c = at(o, u, v); FB.add(P.cyl(10, 1, 1, true), M4.trs(c[0], y + h - 0.02, c[1], 0, 0.34, 0.04, 0.34), GREYT, MT.paint); FB.add(P.cyl(6, 1, 1, false), M4.trs(c[0], y + (h - 0.04) / 2, c[1], 0, 0.05, h - 0.04, 0.05), LEG, MT.metal); stats.items++; }
    function monitor(o, u, v, y, face) { var c = at(o, u, v); bx(c[0], c[1], y + 0.8, y + 1.15, o.a, 0.52, 0.03, BLACK, MT.glass); var s = at(o, u + face * 0.04, v); bx(s[0], s[1], y + 0.74, y + 0.82, o.a, 0.06, 0.06, DARK, MT.metal);
      var k = at(o, u - face * 0.22, v); bx(k[0], k[1], y + 0.74, y + 0.755, o.a, 0.42, 0.14, DARK, MT.paint); }
    function cabinet(o, u, v, w, d, y, h, body, top) { var c = at(o, u, v); bx(c[0], c[1], y, y + h - 0.03, o.a, w, d, body, MT.paint); bx(c[0], c[1], y + h - 0.03, y + h, o.a, w + 0.02, d + 0.02, top, MT.tile);
      cols.add(c[0], c[1], Math.max(0.12, w / 2 - 0.1), Math.max(0.12, d / 2 - 0.1), o.a, y, y + h, 7); }
    function sofa(o, u, v, w, y, face, col) { var c = at(o, u, v), b = at(o, u + face * 0.32, v);
      bx(c[0], c[1], y + 0.1, y + 0.45, o.a, w, 0.85, col, MT.paint); bx(b[0], b[1], y + 0.45, y + 0.85, o.a, w, 0.2, col, MT.paint);
      [-1, 1].forEach(function (e) { var q = at(o, u, v + e * (w / 2 - 0.1)); bx(q[0], q[1], y + 0.45, y + 0.62, o.a, 0.2, 0.85, col, MT.paint); });
      cols.add(c[0], c[1], w / 2 - 0.1, 0.32, o.a, y, y + 0.6, 7); }
    function drums(x, z, a) {   // a drum kit: bass drum, snare, toms, floor tom, two cymbals on stands, a stool
      var y = arguments[3] != null ? arguments[3] : null; var Y = drums.y; var RED = hex('#b4232a'), CH = hex('#d0d3d6'), GOLD = hex('#d8b45a');
      function P2(f, s2) { return [x + Math.sin(a) * f + Math.cos(a) * s2, z + Math.cos(a) * f - Math.sin(a) * s2]; }
      var b = P2(0, 0); FB.add(P.cyl(14, 1, 1, false), M4.trs(b[0], Y + 0.28, b[1], a, 0.56, 0.56, 0.4), RED, MT.paint);
      [[0.45, -0.35, 0.36, 0.2, 0.62], [0.3, 0.12, 0.28, 0.2, 0.82], [0.3, -0.18, 0.28, 0.2, 0.82], [0.55, 0.45, 0.4, 0.35, 0.5]].forEach(function (q) { var c = P2(q[0], q[1]); FB.add(P.cyl(12, 1, 1, true), M4.trs(c[0], Y + q[4], c[1], 0, q[2], q[3], q[2]), q[2] < 0.3 ? RED : CH, MT.paint); FB.add(P.cyl(6, 1, 1, false), M4.trs(c[0], Y + q[4] / 2, c[1], 0, 0.03, q[4], 0.03), CH, MT.metal); });
      [[0.1, -0.6, 1.25], [0.15, 0.55, 1.35]].forEach(function (q) { var c = P2(q[0], q[1]); FB.add(P.cyl(6, 1, 1, false), M4.trs(c[0], Y + q[2] / 2, c[1], 0, 0.02, q[2], 0.02), CH, MT.metal); FB.add(P.cyl(16, 1, 1, true), M4.trs(c[0], Y + q[2], c[1], 0, 0.45, 0.01, 0.45), GOLD, MT.metal); });
      var st = P2(0.8, 0); FB.add(P.cyl(10, 1, 1, true), M4.trs(st[0], Y + 0.5, st[1], 0, 0.36, 0.06, 0.36), DARK, MT.paint); FB.add(P.cyl(6, 1, 1, false), M4.trs(st[0], Y + 0.25, st[1], 0, 0.04, 0.5, 0.04), LEG, MT.metal);
      cols.add(b[0], b[1], 0.6, 0.6, a, Y, Y + 0.9, 7); stats.items++; }
    function guitar(c, a, col) {   // a guitar on its stand
      var Y = drums.y; FB.add(PRIMS.topSides, M4.trs(c[0], Y + 0.32, c[1], a, 0.36, 0.42, 0.08), hex(col), MT.paint); FB.add(PRIMS.topSides, M4.trs(c[0], Y + 0.85, c[1], a, 0.06, 0.65, 0.04), hex('#5b3a22'), MT.wood);
      FB.add(PRIMS.topSides, M4.trs(c[0], Y + 1.2, c[1], a, 0.08, 0.1, 0.05), DARK, MT.paint); stats.items++; }
    function bench(o, u, v, w, d, y) { table(o, u, v, w, d, y, 0.45, WOOD2); }
    function schedName(o, y) { var rm = (S.rooms || []).filter(function (r) { return Math.abs(r[2] - y) < 0.4 && Math.hypot(r[0] - o.lx, r[1] - o.lz) < 3; }).sort(function (a, b) { return Math.hypot(a[0] - o.lx, a[1] - o.lz) - Math.hypot(b[0] - o.lx, b[1] - o.lz); })[0]; return rm ? rm[3] : null; }
    // (an office's first desk is somebody's: the game seats a member of staff there - BC.__seats)
    var SEATS = BC.__seats = [];
    function seat(o, u, v, y, name, kind, ryOwn) {
      // (the room's own name from the schedule - the label's text on the sheet is often scrambled or just 'HOD')
      var rm = (S.rooms || []).filter(function (r) { return Math.abs(r[2] - y) < 0.4 && Math.hypot(r[0] - o.lx, r[1] - o.lz) < 3; }).sort(function (a, b) { return Math.hypot(a[0] - o.lx, a[1] - o.lz) - Math.hypot(b[0] - o.lx, b[1] - o.lz); })[0];
      if (rm) name = rm[3];
      if (kind !== 'office' || !/office/i.test(name) || /general office|cleaners/i.test(name)) return;
      var c = at(o, u, v);
      if (SEATS.some(function (q) { return q.room === name && Math.abs(q.y - y) < 0.5 && Math.hypot(q.x - c[0], q.z - c[1]) < 12; })) return;
      SEATS.push({ x: c[0], z: c[1], y: y, ry: ryOwn != null ? ryOwn : Math.atan2(-o.f[0], -o.f[1]), room: name });
    }
    // ---- room by room ----
    var LAB = S.labels.slice(), done = [];
    // (rooms the schedule names but whose tag on the sheet was not read - the technology rooms - furnished from the schedule's own point)
    (S.rooms || []).forEach(function (r) { if (!kindOf(r[3]) || !/manufacture|systems and design/i.test(r[3])) return;
      if (LAB.some(function (l) { return Math.abs(l[2] - r[2]) < 0.5 && Math.hypot(l[0] - r[0], l[1] - r[1]) < 3 && kindOf(l[4]); })) return;
      LAB.push([r[0], r[1], r[2], 'SCHED', r[3], r[5]]); });
    var RMlog = null, seen = [];
    LAB.forEach(function (lab) {
      var name = lab[4] || '', kind = kindOf(name); if (!kind) return;
      if (BC.PH_FURN && lab[2] > 2 && lab[0] > -38.5 && lab[0] < 20 && lab[1] > -37 && lab[1] < -3) return;   // (Portora House's two upper storeys: furnished from its own sheets, below)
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
      var wX = r1 + r2, wZ = r3 + r4; var DROP = function (why) { (BC.__fdrop = BC.__fdrop || []).push([name, +x.toFixed(2), +z.toFixed(2), y, why, +wX.toFixed(1), +wZ.toFixed(1), area]); };
      // (where the rays fail - a desk or a jamb close to the tag, a doorway they slip out of - the room is found by flooding its floor from
      //  the tag up to its walls and doors, square to its wing, and its extent taken from that)
      var flood = function () { var G2 = 0.2, seenF = {}, q = [[0, 0]], n = 0, bb = [0, 0, 0, 0], lim = Math.round((area > 4 ? area * 1.7 : 30) / (G2 * G2)), DLf = (info.doors && info.doors.list) || [];
        var free = function (u, v) { var px = x + ex[0] * u * G2 + ez[0] * v * G2, pz = z + ex[1] * u * G2 + ez[1] * v * G2;
          if (!cols.near(px, pz).some(function (c) { if (c.kind !== 3 && c.kind !== 5) return false; if (Math.abs(c.y1 - y) > 0.12) return false; var l = cols.local(c, px, pz); return Math.abs(l[0]) <= c.hw && Math.abs(l[1]) <= c.hd; })) return false;
          if (cols.near(px, pz).some(function (c) { if ((c.kind !== 1 && c.kind !== 2) || c.y0 > y + 1.6 || c.y1 < y + 0.4) return false; var l = cols.local(c, px, pz); return Math.abs(l[0]) <= c.hw + 0.1 && Math.abs(l[1]) <= c.hd + 0.1; })) return false;
          return !DLf.some(function (d) { if (Math.abs(d.y - y) > 0.6) return false; var dx = px - d.x, dz = pz - d.z, al = dx * Math.cos(d.a) - dz * Math.sin(d.a), ac = dx * Math.sin(d.a) + dz * Math.cos(d.a); return Math.abs(al) < d.len / 2 + 0.05 && Math.abs(ac) < 0.2; }); };
        var s0 = null; for (var R = 0; R < 6 && !s0; R++) for (var a1 = -R; a1 <= R && !s0; a1++) for (var b1 = -R; b1 <= R && !s0; b1++) if (Math.max(Math.abs(a1), Math.abs(b1)) === R && free(a1, b1)) s0 = [a1, b1];
        if (!s0) return null; q = [s0]; seenF[s0[0] + ',' + s0[1]] = 1; bb = [s0[0], s0[1], s0[0], s0[1]];
        for (var h = 0; h < q.length; h++) { var pq = q[h]; n++; if (n > lim) return null; bb = [Math.min(bb[0], pq[0]), Math.min(bb[1], pq[1]), Math.max(bb[2], pq[0]), Math.max(bb[3], pq[1])];
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var u = pq[0] + d[0], v = pq[1] + d[1], k = u + ',' + v; if (seenF[k]) return; seenF[k] = 1; if (free(u, v)) q.push([u, v]); }); }
        var A2 = n * G2 * G2; if (area > 4 && (A2 < area * 0.45 || A2 > area * 1.6)) return null;
        return [(bb[2] + 0.5) * G2 + 0.1, (-bb[0] + 0.5) * G2 + 0.1, (bb[3] + 0.5) * G2 + 0.1, (-bb[1] + 0.5) * G2 + 0.1]; };
      var useFlood = function () { var fl = flood(); if (!fl) return false; r1 = fl[0]; r2 = fl[1]; r3 = fl[2]; r4 = fl[3]; wX = r1 + r2; wZ = r3 + r4; (BC.__fflood = BC.__fflood || []).push([name, +x.toFixed(2), +z.toFixed(2), y, +wX.toFixed(1), +wZ.toFixed(1), area]); return true; };
      if (wX < 1.6 || wZ < 1.6 || wX > 40 || wZ > 40) { if (!useFlood()) { DROP('size'); return; } }
      // (the rays slip out through doorways and open sides: a room found much bigger than the area the plans give it is not furnished,
      //  and a room already furnished from another label is not done twice)
      var area = +lab[5] || 0;
      var srA = (S.rooms || []).filter(function (r) { return Math.abs(r[2] - y) < 0.5 && Math.hypot(r[0] - x, r[1] - z) < 3 && +r[5] > 0; }).sort(function (a, b) { return Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z); })[0];
      if (srA) area = +srA[5];   // (the room schedule's area: the sheet's own tag text is often garbled - '67m2 10 - 2100' read as 10)
      if (!area) { var sr = (S.rooms || []).filter(function (r) { return Math.abs(r[2] - y) < 0.5 && Math.hypot(r[0] - x, r[1] - z) < 3; })
          .sort(function (a, b) { return Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z); })[0]; if (sr) area = +sr[5] || 0; }   // (the schedule's area where the sheet's tag lost it: else a small room's rays run out along the corridor and it is furnished there)
      // (where a ray slipped out through a doorway or an open side, the room comes out too long that way: the longer ray of the pair
      //  is cut back so the room has the area the plans give it - or, with no area given, a classroom's 11 m)
      function trim() { var ax = wX >= wZ, other = ax ? wZ : wX, tgt = area > 4 ? area / other : 11, cur = ax ? wX : wZ; if (cur <= tgt * 1.2) return false;
        if (ax) { if (r1 >= r2) r1 = Math.max(0.8, tgt - r2); else r2 = Math.max(0.8, tgt - r1); wX = r1 + r2; }
        else { if (r3 >= r4) r3 = Math.max(0.8, tgt - r4); else r4 = Math.max(0.8, tgt - r3); wZ = r3 + r4; } return true; }
      if ((area > 4 && wX * wZ > area * 1.35 + 3) || (!area && Math.max(wX, wZ) > 14)) trim();
      if ((area > 4 && wX * wZ > area * 1.6 + 4) || (!area && Math.max(wX, wZ) > 14)) { if (!useFlood() || (area > 4 && wX * wZ > area * 1.9 + 4)) { DROP('too big'); return; } }
      var cxl = (r1 - r2) / 2, czl = (r3 - r4) / 2, cx = x + ex[0] * cxl + ez[0] * czl, cz = z + ex[1] * cxl + ez[1] * czl;
      if (seen.some(function (q) { return Math.abs(q[2] - y) < 0.5 && Math.hypot(q[0] - cx, q[1] - cz) < 1.5; })) { DROP('seen'); return; } seen.push([cx, cz, y]);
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
          if (solid(p[0], p[1], y, true) || (info.inGP && info.inGP(p[0], p[1], y)) || doorZone(p[0], p[1], y)) return false; }
        return true; }
      if (kind === 'food' || (/^(class|ict)$/.test(kind) && /home economics (classroom|room)/i.test(schedName(o, y) || name))) kind = 'hekitchen';   // (the food rooms: kitchens, not desks)
      // carpet tiles in the teaching rooms, offices and staff room, so a room reads differently from the corridor's vinyl
      var CPT = { 'class': '#c99a64', ict: '#8a9fb0', music: '#a7845f', ensemble: '#a7845f', group: '#c99a64', office: '#b5835a', staff: '#c4724f', library: '#8f9a5c', board: '#a35d45' }[kind];   // (warm floors under the painted walls: the room's colour reads on the walls, the floor keeps it homely)
      if (CPT) FB.add(PRIMS.top, M4.trs(cx, y + 0.008, cz, ang, wX - 0.04, 0.012, wZ - 0.04), hex(CPT), MT.carpet);
      var rmName = schedName(o, y) || name;
      if (BC.wallDisplays && /^(class|ict|lab|art|food|hekitchen|music|group|workshop|sysdesign)$/.test(kind)) BC.wallDisplays({ FB: FB, cols: cols, MT: MT, hex: hex, o: o, L: Lr, W: Wd, y: y, at: at, name: rmName + ' ' + name, kind: kind });
      drums.y = y;
      stats.rooms++; var n0 = stats.items; (BC.__furn = BC.__furn || []).push(RMlog = { name: name, kind: kind, x: +cx.toFixed(1), z: +cz.toFixed(1), y: y, wX: +wX.toFixed(1), wZ: +wZ.toFixed(1), n: 0 });
      var ci = Math.round(Math.abs(x * 7 + z * 3)) % 4;
      function edgeOf(q) {   // (an ICT room's computers are on the desks round its edge: a table within 1.5 m of the back or a side wall)
        var dx = q.x - o.x, dz = q.z - o.z, u = dx * o.f[0] + dz * o.f[1], v = dx * o.s[0] + dz * o.s[1];
        return u > Lr - 1.5 || Math.abs(v) > Wd / 2 - 1.5; }
      function rows(dw, dd2, gapV, pitchU, u0, uEnd, put) {   // a grid of pieces dw x dd2, aisles gapV, rows pitchU from u0
        var nC = Math.max(1, Math.floor((Wd - 0.8 + gapV) / (dw + gapV))), tot = nC * dw + (nC - 1) * gapV;
        for (var u = u0; u <= uEnd; u += pitchU) for (var c = 0; c < nC; c++) { var v = -tot / 2 + dw / 2 + c * (dw + gapV); if (fits(u, v, dw, dd2 + 0.9, 0.05)) put(u, v); }
      }
      // ---- the plans' own furniture: where the Level 00 / 01 drawing shows tables in this room (data/furn_plan.js), they are put
      //      down exactly there - banks of tables with aisles between, as the architects laid them out - chairs on the free sides,
      //      a monitor on each place in the ICT rooms; the rows below are only for rooms the drawing leaves empty ----
      var PLv = BC.FURN_PLAN && BC.FURN_PLAN[Math.abs(y) < 0.6 ? 'L00' : Math.abs(y - 4.15) < 0.6 ? 'L01' : '-'];   // (the new build's Level 00 stands at 0 here, its Level 01 at 4.15)
      var mine = !PLv ? [] : PLv.filter(function (t) { var dx = t[1] - o.x, dz = t[2] - o.z, u = dx * f[0] + dz * f[1], v = dx * s[0] + dz * s[1]; return u > 0.3 && u < Lr - 0.3 && Math.abs(v) < Wd / 2 - 0.2; });
      mine.forEach(function (t) { t.__u = 1; });   // (claimed by this room: the pass after the rooms places what no room's frame took)
      var ptab = mine.filter(function (t) { return t[0] === 't' || t[0] === 'b'; }), punit = mine.filter(function (t) { return t[0] === 'u'; });
      var pchair = mine.filter(function (t) { return t[0] === 'c'; }), psink = mine.filter(function (t) { return t[0] === 's'; });
      // (a 'sink' is only a sink let into a worktop, or into a lab's bench: anywhere else it is a chair drawn tucked under a table)
      var inU = function (t, L) { return L.some(function (u2) { var sd = [Math.cos(u2[5]), Math.sin(u2[5])], dx = t[1] - u2[1], dz = t[2] - u2[2]; return Math.abs(dx * sd[0] + dz * sd[1]) < u2[3] / 2 + 0.03 && Math.abs(-dx * sd[1] + dz * sd[0]) < u2[4] / 2 + 0.03; }); };
      psink = psink.filter(function (t) { var ok = inU(t, punit) || (kind === 'lab' && inU(t, ptab)); if (!ok) pchair.push(t); return ok; });
      RMlog.cand = ptab.length;
      // (every room the drawing furnishes takes exactly what it draws - a teaching room needs two or more tables for it, so a lone
      //  teacher's desk does not empty it; the offices, staff room, kitchens, workshops and the rest any one piece)
      var TEACH = /^(class|ict|music|group|lab|art|food|library|ensemble)$/.test(kind), OTHER = /^(office|reception|staff|chill|board|kitchen|workshop|sysdesign)$/.test(kind);
      if ((TEACH && ptab.length >= 2) || (OTHER && ptab.length + punit.length >= 1)) {
        var TF = ptab.map(function (t) { var sd = [Math.cos(t[5]), Math.sin(t[5])], fd = [-sd[1], sd[0]]; return { t: t, x: t[1], z: t[2], L: t[3], S: t[4], s: sd, f: fd, a: Math.atan2(-sd[1], sd[0]) }; });
        function inTab(px, pz, q, m) { var dx = px - q.x, dz = pz - q.z; return Math.abs(dx * q.s[0] + dz * q.s[1]) < q.L / 2 + m && Math.abs(dx * q.f[0] + dz * q.f[1]) < q.S / 2 + m; }
        function clearAt(px, pz) { return !solid(px, pz, y, true) && !doorZone(px, pz, y) && !(info.inGP && info.inGP(px, pz, y)); }
        var placed = [];
        TF.forEach(function (q) {   // (each table: only where its whole footprint is clear of walls, doorways and what is already there)
          for (var i = 0; i <= 2; i++) for (var j = 0; j <= 2; j++) { var px = q.x + q.s[0] * (i - 1) * (q.L / 2 - 0.08) + q.f[0] * (j - 1) * (q.S / 2 - 0.08), pz = q.z + q.s[1] * (i - 1) * (q.L / 2 - 0.08) + q.f[1] * (j - 1) * (q.S / 2 - 0.08); if (!clearAt(px, pz)) return; }   // (just inside its edges: a bank's tables touch)
          var oq = { x: q.x, z: q.z, f: q.f, s: q.s, a: q.a };
          table(oq, 0, 0, q.L, q.S, y, q.t[0] === 'b' ? 0.76 : 0.72, kind === 'art' || kind === 'lab' || kind === 'food' ? hex('#e6e1d6') : null); placed.push(q); });
        var dotF = function (q) { return q.f[0] * f[0] + q.f[1] * f[1]; };
        // (the chairs the drawing shows, where it shows them: each turned to the table or worktop it is drawn at - else away from the
        //  wall behind it; where the drawing draws no chairs, they are set at the tables' free sides as below)
        var PCH = pchair.filter(function (t) { return clearAt(t[1], t[2]); });
        if (PCH.length) {
          var targ = placed.concat(punit.map(function (t) { var sd = [Math.cos(t[5]), Math.sin(t[5])]; return { x: t[1], z: t[2], L: t[3], S: t[4], s: sd, f: [-sd[1], sd[0]] }; }));
          PCH.forEach(function (t, k) {
            var best = null, bd = 1.2;
            targ.forEach(function (q) { var dx = t[1] - q.x, dz = t[2] - q.z, a1 = dx * q.s[0] + dz * q.s[1], b1 = dx * q.f[0] + dz * q.f[1];
              var ca1 = Math.max(-q.L / 2, Math.min(q.L / 2, a1)), cb1 = Math.max(-q.S / 2, Math.min(q.S / 2, b1)), dd = Math.hypot(a1 - ca1, b1 - cb1);
              if (dd < bd) { bd = dd; best = [q.x + q.s[0] * ca1 + q.f[0] * cb1, q.z + q.s[1] * ca1 + q.f[1] * cb1]; } });
            var fx, fz;
            if (best) { fx = best[0] - t[1]; fz = best[1] - t[2]; }
            else { fx = o.x + o.f[0] * Lr / 2 - t[1]; fz = o.z + o.f[1] * Lr / 2 - t[2]; }   // (no table by it: facing the room)
            var fl = Math.hypot(fx, fz) || 1; if (kind === 'lab' || kind === 'art') stool({ x: t[1], z: t[2], f: [1, 0], s: [0, 1] }, 0, 0, y, 0.65); else chairAt(t[1], t[2], y, Math.atan2(-fz / fl, fx / fl));
            if (k === 0 && (kind === 'office' || kind === 'reception')) { var dx0 = t[1] - o.x, dz0 = t[2] - o.z; seat(o, dx0 * f[0] + dz0 * f[1], dx0 * s[0] + dz0 * s[1], y, name, kind); }
          });
          RMlog.chairs = PCH.length;
        }
        var drawnNear = function (px, pz) { return PCH.some(function (t) { return Math.hypot(t[1] - px, t[2] - pz) < 0.55; }); };
        placed.forEach(function (q) {   // chairs on each long side no other table closes, facing it (a lone table: from behind, facing the front)
          var sides = [1, -1].filter(function (e) { var px = q.x + q.f[0] * e * (q.S / 2 + 0.42), pz = q.z + q.f[1] * e * (q.S / 2 + 0.42);
            return !placed.some(function (q2) { return q2 !== q && inTab(px, pz, q2, 0.12); }) && clearAt(px, pz); });
          if (sides.length === 2 && Math.abs(dotF(q)) > 0.5) sides = [dotF(q) > 0 ? 1 : -1];
          var nC = q.L >= 1.05 ? 2 : 1, oq = { x: q.x, z: q.z, f: q.f, s: q.s, a: q.a };
          if (kind === 'lab' || kind === 'art') { nC = Math.max(1, Math.round(q.L / 0.8)); }
          sides.forEach(function (e) { for (var c = 0; c < nC; c++) { var vv = (c - (nC - 1) / 2) * (q.L / nC);
            var gp = at(oq, e * (q.S / 2 + 0.3), vv); if (PCH.length && drawnNear(gp[0], gp[1])) { if (kind === 'ict' && edgeOf(q)) monitor(oq, e * (q.S / 2 - 0.22), vv, y, e); continue; }
            if (kind === 'lab' || kind === 'art') stool(oq, e * (q.S / 2 + 0.32), vv, y, 0.65);
            else { chair(oq, e * (q.S / 2 + 0.26), vv, y, e, ci++); if (kind === 'ict' && edgeOf(q)) monitor(oq, e * (q.S / 2 - 0.22), vv, y, e); } } });
        });
        mine.filter(function (t) { return t[0] === 'u'; }).forEach(function (t) {   // the wall units and benches: worktop height
          var sd = [Math.cos(t[5]), Math.sin(t[5])], fd = [-sd[1], sd[0]], ok = true;
          for (var i = 0; i <= 2; i++) { var px = t[1] + sd[0] * (i - 1) * t[3] / 2, pz = t[2] + sd[1] * (i - 1) * t[3] / 2; if (solid(px, pz, y, true) || doorZone(px, pz, y)) ok = false; }
          if (!ok) return; var oq = { x: t[1], z: t[2], f: fd, s: sd, a: Math.atan2(-sd[1], sd[0]) };
          cabinet(oq, 0, 0, t[3], Math.min(0.7, t[4]), y, 0.9, kind === 'lab' ? hex('#dcdad3') : WHITE, kind === 'lab' ? hex('#2f3337') : hex('#9aa0a6')); });
        mine.filter(function (t) { return t[0] === 'm'; }).forEach(function (t) {   // the machines drawn - copiers, printers: a grey body, a dark lid
          var sa3 = Math.atan2(-Math.sin(t[5]), Math.cos(t[5])); if (solid(t[1], t[2], y, false) || pieceInDoor(t[1], t[2], y, sa3, Math.max(0.5, t[3]), Math.max(0.5, t[4]))) return;
          bx(t[1], t[2], y, y + 0.95, sa3, Math.max(0.5, t[3]), Math.max(0.5, t[4]), hex('#d9dadc'), MT.paint); bx(t[1], t[2], y + 0.95, y + 1.0, sa3, Math.max(0.5, t[3]) - 0.04, Math.max(0.5, t[4]) - 0.04, DARK, MT.paint);
          cols.add(t[1], t[2], Math.max(0.25, t[3] / 2), Math.max(0.25, t[4] / 2), sa3, y, y + 1.0, 7); });
        psink.forEach(function (t) {   // the sinks drawn in the benches and worktops: a steel bowl let into the top, a swan-neck tap behind it
          var onU = punit.some(function (u2) { var sd = [Math.cos(u2[5]), Math.sin(u2[5])], dx = t[1] - u2[1], dz = t[2] - u2[2]; return Math.abs(dx * sd[0] + dz * sd[1]) < u2[3] / 2 && Math.abs(-dx * sd[1] + dz * sd[0]) < u2[4] / 2; });
          var hy = y + (onU ? 0.9 : (kind === 'lab' ? 0.72 : 0.72)), sa2 = Math.atan2(-Math.sin(t[5]), Math.cos(t[5]));
          bx(t[1], t[2], hy - 0.005, hy + 0.004, sa2, Math.max(0.3, t[3] * 0.9), Math.max(0.28, t[4] * 0.9), STEEL, MT.metal);
          bx(t[1], t[2], hy - 0.004, hy + 0.006, sa2, Math.max(0.24, t[3] * 0.7), Math.max(0.22, t[4] * 0.7), hex('#8e959b'), MT.metal);
          FB.add(P.cyl(6, 1, 1, false), M4.trs(t[1], hy + 0.16, t[2], 0, 0.025, 0.32, 0.025), STEEL, MT.metal); });
        RMlog.plan = placed.length; RMlog.cand = ptab.length; RMlog.units = punit.length; RMlog.sinks = psink.length;
      } else
      if (kind === 'ict') {
        // an ICT room: desks round the back and side walls, each with a computer and a chair facing the wall; a table in the middle for
        //  working away from the screens (no computers on it)
        var DD = 0.7, n0i = stats.items;
        for (var vI = -Wd / 2 + 0.9; vI <= Wd / 2 - 0.9; vI += 1.0) if (fits(Lr - DD / 2 - 0.27, vI, 0.95, DD, 0.02)) { table(o, Lr - DD / 2 - 0.27, vI, 0.95, DD, y, 0.72); monitor(o, Lr - DD / 2 - 0.27 + 0.15, vI, y, -1); chair(o, Lr - DD - 0.55, vI, y, -1, ci++); }
        [-1, 1].forEach(function (sd) { for (var uI = 2.6; uI <= Lr - 1.4; uI += 1.0) { var vI2 = sd * (Wd / 2 - DD / 2 - 0.22);
          if (!fits(uI, vI2, DD, 0.95, 0.02)) continue; var oq = { x: o.x, z: o.z, f: o.f, s: o.s, a: o.a };
          table(o, uI, vI2, DD, 0.95, y, 0.72);
          var mc = at(o, uI, vI2 + sd * 0.15); bx(mc[0], mc[1], y + 0.8, y + 1.15, o.a + Math.PI / 2, 0.52, 0.03, BLACK, MT.glass); bx(mc[0], mc[1], y + 0.72, y + 0.8, o.a, 0.06, 0.06, DARK, MT.metal);
          var kc = at(o, uI, vI2 - sd * 0.12); bx(kc[0], kc[1], y + 0.72, y + 0.735, o.a + Math.PI / 2, 0.42, 0.14, DARK, MT.paint);
          var ch = at(o, uI, vI2 - sd * 0.75); chairAt(ch[0], ch[1], y, o.a + (sd > 0 ? 0 : Math.PI)); } });
        if (Lr > 6 && Wd > 5 && fits(Lr / 2 + 0.5, 0, 2.4, 1.2, 0.5)) { table(o, Lr / 2 + 0.5, 0, 2.4, 1.2, y, 0.72); [-0.7, 0, 0.7].forEach(function (vv) { chair(o, Lr / 2 + 0.5 + 0.85, vv, y, 1, ci++); chair(o, Lr / 2 + 0.5 - 0.85, vv, y, -1, ci++); }); }
      } else if (kind === 'class') {
        var ict = false;
        rows(ict ? 1.3 : 1.1, 0.55, ict ? 1.7 : 1.6, ict ? 2.6 : 2.5, 3.0, Lr - 1.5, function (u, v) {   // (fewer desks than a real classroom, wide aisles: room to walk about)
          table(o, u, v, ict ? 1.3 : 1.1, ict ? 0.65 : 0.55, y, 0.7);
          [-1, 1].forEach(function (e) { var vv = v + e * (ict ? 0.33 : 0.28); chair(o, u + 0.52, vv, y, 1, ci++); if (ict) monitor(o, u + 0.1, vv, y, 1); });
        });
      } else if (kind === 'group') {
        if (fits(Lr / 2, 0, 1.6, 0.8 + 1.0, 0.05)) { table(o, Lr / 2, 0, 1.6, 0.8, y, 0.72); [-0.4, 0.4].forEach(function (vv) { chair(o, Lr / 2 + 0.6, vv, y, 1, ci++); chair(o, Lr / 2 - 0.6, vv, y, -1, ci++); }); }
      } else if (kind === 'lab') {
        // the teacher's demonstration island across the front (a long bench, sink and gas tap, stools behind it), then the pupils'
        //  benches - fewer of them - with the worktop along the back wall
        var iw = Math.min(Wd - 2.4, 3.6);
        if (iw > 1.6 && fits(1.55, 0, iw, 0.9, 0.05)) { cabinet(o, 1.55, 0, iw, 0.9, y, 0.95, hex('#d9d6cf'), hex('#2f3337'));
          var sk = at(o, 1.55, iw / 2 - 0.45); bx(sk[0], sk[1], y + 0.94, y + 0.96, o.a, 0.4, 0.35, STEEL, MT.metal); bx(sk[0], sk[1], y + 0.95, y + 1.25, o.a, 0.03, 0.03, STEEL, MT.metal);
          var gt = at(o, 1.55, -iw / 2 + 0.4); bx(gt[0], gt[1], y + 0.95, y + 1.18, o.a, 0.04, 0.04, STEEL, MT.metal);
          var lt = at(o, 1.4, 0); bx(lt[0], lt[1], y + 0.95, y + 1.0, o.a, 0.36, 0.26, DARK, MT.paint);   // (a laptop on it)
          stool(o, 1.0, 0.5, y, 0.75); }
        rows(2.4, 1.0, 1.6, 2.7, 3.6, Lr - 1.4, function (u, v) {
          cabinet(o, u, v, 2.4, 1.0, y, 0.9, WHITE, GREYT);
          var g = at(o, u, v); bx(g[0], g[1], y + 0.9, y + 1.15, o.a, 0.04, 0.04, STEEL, MT.metal);   // gas tap
          [-0.8, 0, 0.8].forEach(function (vv) { stool(o, u + 0.75, v + vv, y, 0.65); });
        });
        if (fits(Lr - 0.35, 0, Math.min(Wd - 1.2, 6), 0.6, 0.02)) cabinet(o, Lr - 0.35, 0, Math.min(Wd - 1.2, 6), 0.6, y, 0.9, WHITE, GREYT);   // the worktop along the back wall
      } else if (kind === 'hekitchen') {
        // a teaching kitchen: fitted units round the walls - the back wall and both sides (the front keeps its board and the teacher's
        //  desk) - in bays of a sink, a worktop, a hob over an oven and a worktop, 0.6 m modules 0.9 m high; in a big room an island
        //  with a sink down the middle. No desks, no chairs.
        var MODW = 0.6, DEP = 0.62, bayI = 0, WTOP = hex('#d9d4c9'), BODY = hex('#f1efe9'), OVEN = hex('#1d2024'), STEELc = hex('#c3c7cb');
        function fitsK(u, v, w, d) {   // (against a wall: no margin to the room's edge, only clear of walls, doorways and what is down)
          for (var i = 0; i <= 4; i++) for (var j = 0; j <= 4; j++) { var p = at(o, u + (i / 4 - 0.5) * (d + 0.04), v + (j / 4 - 0.5) * (w + 0.04));
            if (solid(p[0], p[1], y, true) || doorZone(p[0], p[1], y)) return false; }
          return true; }
        function module(u, v, w, d, type, out) {   // out: the unit's front, as (du, dv); slid off the wall until it is clear of it
          var k0; for (k0 = 0; k0 < 5; k0++) { if (fitsK(u, v, w, d)) break; u += out[0] * 0.07; v += out[1] * 0.07; } if (k0 === 5) return false;
          cabinet(o, u, v, w, d, y, 0.9, BODY, WTOP);
          var c = at(o, u, v), fc = at(o, u + out[0] * (d / 2 + 0.005), v + out[1] * (w / 2 + 0.005));
          if (type === 'hob') {
            bx(c[0], c[1], y + 0.9, y + 0.912, o.a, Math.min(w, d) * 0.85, Math.min(w, d) * 0.85, OVEN, MT.glass);
            [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { var q = at(o, u + e[0] * 0.13, v + e[1] * 0.13); FB.add(P.cyl(14, 1, 1, true), M4.trs(q[0], y + 0.914, q[1], 0, 0.17, 0.004, 0.17), hex('#3a3e44'), MT.metal); });
            var ofw = out[0] ? w * 0.9 : 0.02, ofd = out[0] ? 0.02 : d * 0.9;   // (the oven's glass door on the unit's front)
            bx(fc[0], fc[1], y + 0.12, y + 0.74, o.a, ofw, ofd, OVEN, MT.glass); stats.items += 6;
          } else if (type === 'sink') {
            bx(c[0], c[1], y + 0.9, y + 0.913, o.a, Math.min(w, d) * 0.7, Math.min(w, d) * 0.6, STEELc, MT.metal);
            var tq = at(o, u - out[0] * 0.22, v - out[1] * 0.22); FB.add(P.cyl(8, 1, 1, false), M4.trs(tq[0], y + 1.04, tq[1], 0, 0.03, 0.28, 0.03), STEELc, MT.metal); stats.items += 2;
          }
          return true; }
        var SEQ = ['sink', 'top', 'hob', 'top'];
        // the back wall: modules across v, fronts facing the front (out = -u)
        var uB = Lr - DEP / 2 - 0.01;
        for (var vv = -Wd / 2 + 0.35 + MODW / 2; vv <= Wd / 2 - 0.35 - MODW / 2; vv += MODW) { if (module(uB, vv, MODW, DEP, SEQ[bayI % 4], [-1, 0])) bayI++; }
        // the side walls: modules along u, fronts facing the middle
        [-1, 1].forEach(function (sd) { var vS = sd * (Wd / 2 - DEP / 2 - 0.01);
          for (var uu = 2.2; uu <= Lr - DEP - 0.05 - MODW / 2; uu += MODW) { if (module(uu, vS, DEP, MODW, SEQ[bayI % 4], [0, -sd])) bayI++; } });
        if (Lr * Wd > 55 && Wd > 6) {   // (an island down the middle, with a sink)
          var iu = Lr / 2 + 0.6; if (fits(iu, 0, 1.2, 2.4, 0.4)) { cabinet(o, iu, 0, 1.2, 2.4, y, 0.9, BODY, WTOP); var ic = at(o, iu, 0); bx(ic[0], ic[1], y + 0.9, y + 0.913, o.a, 0.6, 0.45, STEELc, MT.metal); stats.items += 2; } }
        RMlog.kitchen = bayI;
      } else if (kind === 'art' || kind === 'food') {
        var art = kind === 'art';
        rows(art ? 1.8 : 1.8, art ? 1.2 : 0.9, 1.1, art ? 2.6 : 2.4, 2.8, Lr - 1.2, function (u, v) {
          if (art) { table(o, u, v, 1.8, 1.2, y, 0.76, hex('#e6e1d6')); [[-0.85, -0.45], [-0.85, 0.45], [0.85, -0.45], [0.85, 0.45]].forEach(function (e) { stool(o, u + e[0], v + e[1], y, 0.6); }); }
          else { cabinet(o, u, v, 1.8, 0.9, y, 0.9, WHITE, hex('#9aa0a6')); var h = at(o, u, v + 0.45); bx(h[0], h[1], y + 0.9, y + 0.915, o.a, 0.6, 0.5, BLACK, MT.glass); [-0.45, 0.45].forEach(function (vv) { stool(o, u + 0.75, v + vv, y, 0.65); }); }
        });
        if (fits(Lr - 0.35, 0, Math.min(Wd - 1.2, 5), 0.6, 0.02)) cabinet(o, Lr - 0.35, 0, Math.min(Wd - 1.2, 5), 0.6, y, 0.9, WHITE, GREYT);
      } else if (kind === 'music' && /keyb/i.test(rmName + ' ' + name)) {
        // the Keyboard Room: keyboards on stands round the walls, a stool at each, the middle of the room left clear
        function kbAt(u, v, a2) { var c = at(o, u, v); FB.add(PRIMS.topSides, M4.trs(c[0], y + 0.76, c[1], o.a + a2, 1.15, 0.08, 0.32), BLACK, MT.paint); FB.add(PRIMS.topSides, M4.trs(c[0], y + 0.805, c[1], o.a + a2, 1.05, 0.01, 0.14), WHITE, MT.paint);
          FB.add(PRIMS.topSides, M4.trs(c[0], y + 0.36, c[1], o.a + a2, 0.9, 0.72, 0.05), LEG, MT.metal); cols.add(c[0], c[1], 0.55, 0.16, o.a + a2, y, y + 0.8, 7); stats.items++; }
        for (var ku = 2.2; ku < Lr - 0.8; ku += 1.3) [-1, 1].forEach(function (e) { var vv = e * (Wd / 2 - 0.3); if (fits(ku, vv, 0.4, 1.2, 0.02)) { kbAt(ku, vv, Math.PI / 2); stool(o, ku, vv - e * 0.6, y, 0.55); } });
        var bv = Wd / 2 - 1.2; for (var kv = -bv; kv <= bv + 0.01; kv += 1.3) if (fits(Lr - 0.3, kv, 1.2, 0.4, 0.02)) { kbAt(Lr - 0.3, kv, 0); stool(o, Lr - 0.9, kv, y, 0.55); }
      } else if (kind === 'music') {
        rows(1.3, 0.45, 1.1, 1.9, 2.6, Lr - 1.0, function (u, v) {
          table(o, u, v, 1.3, 0.45, y, 0.7, DARK); var k = at(o, u - 0.05, v); bx(k[0], k[1], y + 0.7, y + 0.78, o.a, 1.15, 0.3, BLACK, MT.paint); bx(k[0], k[1], y + 0.78, y + 0.785, o.a, 1.05, 0.14, WHITE, MT.paint);
          chair(o, u + 0.5, v, y, 1, ci++); });
      } else if (kind === 'ensemble' && /comb|ensemble/i.test(rmName + ' ' + name)) {
        // a band's kit: drum kit at the back, amps, guitars on stands, a keyboard, a mic stand at the front (the band themselves:
        //  js/play.js)
        var dk = at(o, Lr - 1.1, 0); drums(dk[0], dk[1], o.a);
        [[Lr - 0.4, -Wd / 2 + 0.7, '#2a2a2a'], [Lr - 0.4, Wd / 2 - 0.7, '#3a2a1f']].forEach(function (q) { var c = at(o, q[0], q[1]); FB.add(PRIMS.topSides, M4.trs(c[0], y + 0.35, c[1], o.a, 0.6, 0.7, 0.32), hex(q[2]), MT.paint); FB.add(PRIMS.topSides, M4.trs(c[0], y + 0.35, c[1] , o.a, 0.5, 0.5, 0.01 + 0.32), hex('#7a6a55'), MT.paint); cols.add(c[0], c[1], 0.3, 0.16, o.a, y, y + 0.7, 7); });
        [[1.6, -Wd / 2 + 0.5, '#b4232a'], [1.6, Wd / 2 - 0.5, '#1f4f8f']].forEach(function (q) { guitar(at(o, q[0], q[1]), o.a, q[2]); });
        if (fits(Lr / 2, Wd / 2 - 0.4, 0.4, 1.2, 0.0)) { var kc = at(o, Lr / 2, Wd / 2 - 0.4); FB.add(PRIMS.topSides, M4.trs(kc[0], y + 0.8, kc[1], o.a + Math.PI / 2, 1.15, 0.08, 0.32), BLACK, MT.paint); FB.add(PRIMS.topSides, M4.trs(kc[0], y + 0.4, kc[1], o.a + Math.PI / 2, 0.9, 0.8, 0.05), LEG, MT.metal); }
        var mc = at(o, 1.0, 0); FB.add(P.cyl(6, 1, 1, false), M4.trs(mc[0], y + 0.75, mc[1], 0, 0.03, 1.5, 0.03), LEG, MT.metal); FB.add(P.cyl(8, 1, 1, true), M4.trs(mc[0], y + 1.52, mc[1], 0, 0.06, 0.12, 0.06), DARK, MT.metal);
      } else if (kind === 'inststore') {
        // the Instrument Store: packed - drum kits, cases, guitars on racks, shelves of percussion
        for (var iu = 0.6; iu < Lr - 0.5; iu += 1.1) [-1, 1].forEach(function (e) { var vv = e * (Wd / 2 - 0.35); if (!fits(iu, vv, 0.6, 0.9, 0.0)) return; var c = at(o, iu, vv); FB.add(PRIMS.topSides, M4.trs(c[0], y + 0.9, c[1], o.a, 0.5, 1.8, 0.9), hex('#6b5a45'), MT.wood);
          for (var sh = 0.45; sh < 1.8; sh += 0.45) FB.add(PRIMS.topSides, M4.trs(c[0] - Math.sin(o.a) * 0, y + sh, c[1], o.a, 0.52, 0.03, 0.92), hex('#5a4a38'), MT.wood);
          FB.add(PRIMS.topSides, M4.trs(c[0], y + 0.6, c[1], o.a, 0.36, 0.22, 0.3), hex(['#c8323a', '#2f6fb3', '#e0a526', '#3c9a4e'][(iu * 3 | 0) % 4]), MT.paint); stats.items++; });
        var d1 = at(o, Lr / 2, -0.4), d2 = at(o, Lr / 2 + 1.2, 0.5); drums(d1[0], d1[1], o.a); drums(d2[0], d2[1], o.a + 0.4);
        [[Lr / 2 - 1.0, 0.6, '#151515'], [Lr / 2 - 1.3, 0.2, '#5b3a22']].forEach(function (q) { var c = at(o, q[0], q[1]); FB.add(PRIMS.topSides, M4.trs(c[0], y + 0.55, c[1], o.a + 0.3, 0.4, 1.1, 0.14), hex(q[2]), MT.paint); });
      } else if (kind === 'ensemble') {
        if (fits(0.6, 0, 1.5, 0.6, 0.05)) { cabinet(o, 0.6, 0, 1.5, 0.6, y, 1.25, BLACK, BLACK); var kb = at(o, 0.95, 0); bx(kb[0], kb[1], y + 0.72, y + 0.76, o.a, 1.3, 0.25, WHITE, MT.paint); }   // an upright piano
        for (var k2 = 0; k2 < 4; k2++) { var vv = (k2 - 1.5) * 0.7, uu = Math.min(Lr - 0.6, 2.3) + Math.abs(vv) * -0.2; if (fits(uu, vv, 0.45, 0.45, 0.05)) chair(o, uu, vv, y, 1, ci++); }
      } else if (kind === 'office' && /head of|\bhod\b|^pe office|home economics office|learning support office|principal(?!'s secretary)/i.test(rmName + ' ' + name)) {
        // a head of department's office: one corner desk (an L, in the corner farthest from the door), an executive chair and a PC
        var DLo = (info.doors && info.doors.list) || [], cands = [];
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (e) { var q = at(o, e[0] > 0 ? Lr - 0.6 : 0.6, e[1] * (Wd / 2 - 0.6)), dd = 1e9;
          DLo.forEach(function (d) { if (Math.abs(d.y - y) < 0.5) dd = Math.min(dd, Math.hypot(d.x - q[0], d.z - q[1])); }); cands.push({ eu: e[0], ev: e[1], dd: dd }); });
        cands.sort(function (a, b) { return b.dd - a.dd; });
        var EXEC = hex('#1b1c1f'), TOP = hex('#d8cfc0'), PED = hex('#9a9590');
        var tryC = []; cands.forEach(function (k) { [[0.27, 0.22, 1.6], [0.4, 0.35, 1.45], [0.55, 0.5, 1.3], [0.4, 0.35, 1.2]].forEach(function (g) { tryC.push({ eu: k.eu, ev: k.ev, gu: g[0], gv: g[1], ln: g[2] }); }); });
        tryC.some(function (k) {
          var du = -k.eu, ev = k.ev, uK = k.eu > 0 ? Lr - k.gu : k.gu, vK = ev * (Wd / 2 - k.gv), L1 = Math.min(k.ln, Lr - 2 * k.gu - 0.7), L2 = Math.min(k.ln - 0.1, Wd - 2 * k.gv - 0.6);
          if (L1 < 1.0 || L2 < 1.05) return false;
          var u1 = uK + du * L1 / 2, v1 = vK - ev * 0.375, u2 = uK + du * 0.3, v2 = vK - ev * (0.75 + (L2 - 0.75) / 2);
          function clearR(u, v, w, d) { for (var i = 0; i <= 3; i++) for (var j = 0; j <= 3; j++) { var q = at(o, u + (i / 3 - 0.5) * (d - 0.16), v + (j / 3 - 0.5) * (w - 0.16));
              if (solid(q[0], q[1], y, false) || doorZone(q[0], q[1], y) || (info.inGP && info.inGP(q[0], q[1], y))) return false; } return true; }   // (nor in any door's swing)
          if (!clearR(u1, v1, 0.75, L1) || !clearR(u2, v2, L2 - 0.75, 0.6) || !clearR(uK + du * 0.8, vK - ev * 1.2, 0.5, 0.5)) return false;
          var p1 = at(o, u1, v1), p2 = at(o, u2, v2);
          bx(p1[0], p1[1], y + 0.7, y + 0.74, o.a, 0.75, L1, TOP, MT.wood); bx(p2[0], p2[1], y + 0.7, y + 0.74, o.a, L2 - 0.75, 0.6, TOP, MT.wood);
          var pe = at(o, uK + du * (L1 - 0.25), v1); bx(pe[0], pe[1], y, y + 0.7, o.a, 0.7, 0.42, PED, MT.paint);                       // drawers at the far end
          var pe2 = at(o, u2, vK - ev * (L2 - 0.03)); bx(pe2[0], pe2[1], y, y + 0.7, o.a, 0.03, 0.58, PED, MT.paint);                 // the return's end panel
          var pe3 = at(o, uK + 0.0, v1); bx(pe3[0], pe3[1], y, y + 0.7, o.a, 0.72, 0.03, PED, MT.paint);                              // the end panel in the corner
          cols.add(p1[0], p1[1], 0.375, L1 / 2, o.a, y, y + 0.74, 7); cols.add(p2[0], p2[1], (L2 - 0.75) / 2, 0.3, o.a, y, y + 0.74, 7);
          // the PC: a monitor on the main top facing the chair, keyboard, the tower under the return
          var mo = at(o, uK + du * 0.75, vK - ev * 0.18); bx(mo[0], mo[1], y + 0.84, y + 1.2, o.a, 0.03, 0.6, BLACK, MT.glass); bx(mo[0], mo[1], y + 0.74, y + 0.84, o.a, 0.05, 0.07, DARK, MT.metal);
          var kb = at(o, uK + du * 0.75, vK - ev * 0.5); bx(kb[0], kb[1], y + 0.74, y + 0.755, o.a, 0.15, 0.45, DARK, MT.paint);
          var tw = at(o, u2, vK - ev * (L2 - 0.35)); bx(tw[0], tw[1], y, y + 0.45, o.a, 0.45, 0.2, DARK, MT.paint);
          // the executive chair: high padded back, arms, on a five-star base, facing the monitor
          var ch = at(o, uK + du * 0.8, vK - ev * 1.15), bk = at(o, uK + du * 0.8, vK - ev * 1.42);
          bx(ch[0], ch[1], y + 0.44, y + 0.54, o.a, 0.55, 0.55, EXEC, MT.paint); bx(bk[0], bk[1], y + 0.54, y + 1.25, o.a, 0.1, 0.56, EXEC, MT.paint);
          [-1, 1].forEach(function (e2) { var ar = at(o, uK + du * 0.8 + e2 * 0.3, vK - ev * 1.15); bx(ar[0], ar[1], y + 0.54, y + 0.7, o.a, 0.4, 0.06, EXEC, MT.paint); });
          FB.add(P.cyl(6, 1, 1, false), M4.trs(ch[0], y + 0.23, ch[1], 0, 0.06, 0.42, 0.06), LEG, MT.metal);
          for (var sp = 0; sp < 5; sp++) { var aS = sp * Math.PI * 2 / 5; FB.add(PRIMS.topSides, M4.trs(ch[0] + Math.sin(aS) * 0.17, y + 0.04, ch[1] + Math.cos(aS) * 0.17, aS, 0.05, 0.04, 0.34), LEG, MT.metal); }
          seat(o, uK + du * 1.25, vK - ev * 1.55, y, name, kind, Math.atan2(ev * o.s[0], ev * o.s[1]));   // (whoever's office it is stands beside the chair)
          return true; });
      } else if (kind === 'office' || kind === 'reception') {
        rows(1.4, 0.7, 1.2, 2.0, 1.2, Lr - 0.9, function (u, v) { table(o, u, v, 1.4, 0.7, y, 0.72); monitor(o, u - 0.1, v, y, 1); chair(o, u + 0.55, v, y, 1, ci++); seat(o, u + 0.6, v, y, name, kind); });
      } else if (kind === 'staff') {
        for (var u2 = 1.6; u2 < Lr - 1.0; u2 += 3.4) for (var v2 = -Wd / 2 + 2.0; v2 < Wd / 2 - 1.5; v2 += 4.0) {
          if (!fits(u2, v2, 2.2, 2.4, 0.05)) continue;
          sofa(o, u2 - 0.85, v2, 2.0, y, -1, SOFA[(ci++) % 3]); sofa(o, u2 + 0.85, v2, 2.0, y, 1, SOFA[(ci++) % 3]);
          table(o, u2, v2, 1.0, 0.55, y, 0.42, WOOD2); }
      } else if (kind === 'chill') {
        // the chill-out room: bright rugs, beanbags in a loose ring, a low round table, cushions, a couple of plants, fairy lights
        var BB = ['#ff6b6b', '#feca57', '#48dbfb', '#1dd1a1', '#ff9ff3', '#5f27cd', '#ff9f43'].map(hex);
        var rc = at(o, Lr / 2, 0); FB.add(P.cyl(24, 1, 1, true), M4.trs(rc[0], y + 0.012, rc[1], 0, Math.min(Lr, Wd) - 1.0, 0.012, Math.min(Lr, Wd) - 1.0), hex('#ffd6a5'), MT.carpet);
        FB.add(P.cyl(24, 1, 1, true), M4.trs(rc[0], y + 0.018, rc[1], 0, Math.min(Lr, Wd) - 2.0, 0.012, Math.min(Lr, Wd) - 2.0), hex('#a0c4ff'), MT.carpet);
        FB.add(P.cyl(14, 1, 1, true), M4.trs(rc[0], y + 0.18, rc[1], 0, 0.9, 0.36, 0.9), hex('#e9e4d6'), MT.wood); cols.add(rc[0], rc[1], 0.35, 0.35, 0, y, y + 0.36, 7);
        var nB = Math.max(4, Math.min(9, Math.floor((Lr + Wd) * 0.6))), rr = Math.min(Lr, Wd) / 2 - 0.9;
        for (var bi = 0; bi < nB; bi++) { var ta = bi * Math.PI * 2 / nB + 0.3, bu = Lr / 2 + Math.cos(ta) * rr * (Lr / Math.min(Lr, Wd)) * 0.8, bvv = Math.sin(ta) * rr; if (!fits(bu, bvv, 0.8, 0.8, 0.0)) continue;
          var bc = at(o, bu, bvv); FB.add(P.sphere(10), M4.trs(bc[0], y + 0.28, bc[1], ta, 0.85, 0.55, 0.8), BB[bi % BB.length], MT.paint); FB.add(P.cyl(12, 1, 1, true), M4.trs(bc[0], y + 0.12, bc[1], 0, 0.82, 0.24, 0.82), BB[bi % BB.length], MT.paint); cols.add(bc[0], bc[1], 0.3, 0.3, 0, y, y + 0.5, 7); stats.items++; }
        [[0.5, -Wd / 2 + 0.5], [Lr - 0.5, Wd / 2 - 0.5]].forEach(function (q) { if (!fits(q[0], q[1], 0.5, 0.5, 0.0)) return; var pc = at(o, q[0], q[1]); FB.add(P.cyl(10, 1, 1, true), M4.trs(pc[0], y + 0.2, pc[1], 0, 0.4, 0.4, 0.4), hex('#c97b4a'), MT.paint); FB.add(P.cyl(10, 1, 1, true), M4.trs(pc[0], y + 0.75, pc[1], 0, 0.7, 0.8, 0.7), hex('#3c9a4e'), MT.leaf || MT.paint); });
      } else if (kind === 'board') {
        // a boardroom (Portora House): one long polished table down the room, chairs all round it
        var tl = Math.max(2.4, Math.min(Lr - 2.6, 7.2)), tw = Math.min(1.4, Wd - 2.6), FA = Math.atan2(o.f[1], -o.f[0]);
        if (tw > 0.8 && fits(Lr / 2, 0, tw + 1.2, tl, 0.02)) { table(o, Lr / 2, 0, tw, tl, y, 0.74, hex('#5a3b26'));
          var o2 = { x: o.x, z: o.z, f: o.s, s: [-o.f[0], -o.f[1]], a: FA };
          for (var bu = Lr / 2 - tl / 2 + 0.45; bu <= Lr / 2 + tl / 2 - 0.4; bu += 0.75) [-1, 1].forEach(function (e) { chair(o2, e * (tw / 2 + 0.38), -bu, y, e, ci++); });
          chair(o, Lr / 2 - tl / 2 - 0.4, 0, y, -1, ci++); chair(o, Lr / 2 + tl / 2 + 0.4, 0, y, 1, ci++); }
      } else if (kind === 'library') {
        // a library (Portora House): bookcases along both long walls, reading tables with chairs down the middle
        var BOOKS = ['#7b2d26', '#2d4a7b', '#3c6b3a', '#b0892f', '#5b3c6e'].map(hex), SHELF = hex('#8a6a48');
        [-1, 1].forEach(function (e) { var vv = e * (Wd / 2 - 0.22);
          for (var u3 = 0.9; u3 < Lr - 0.9; u3 += 1.05) { if (!fits(u3, vv, 0.36, 0.95, 0.0)) continue; cabinet(o, u3, vv, 0.36, 0.95, y, 2.0, SHELF, SHELF);
            for (var sh = 0; sh < 5; sh++) { var bc = at(o, u3, vv - e * 0.05); bx(bc[0], bc[1], y + 0.12 + sh * 0.37, y + 0.37 + sh * 0.37, o.a, 0.3, 0.86, BOOKS[(sh + Math.round(u3 * 3)) % 5], MT.paint); } } });
        rows(1.6, 0.9, 1.6, 2.6, 2.0, Lr - 1.2, function (u, v) { table(o, u, v, 1.6, 0.9, y, 0.72, WOOD2); [-0.4, 0.4].forEach(function (dv) { chair(o, u - 0.65, v + dv, y, -1, ci++); chair(o, u + 0.65, v + dv, y, 1, ci++); }); });
      } else if (kind === 'dining') {
        // the Dining Room as the Level 00 sheet furnishes it (world = the north wing's frame): three long tables along the north
        //  wall, round tables for eight, square tables for eight in two rows, an L-shaped bar with stools - and the servery: the
        //  kitchen's serving counter along the west wall (heated wells under a gantry, menu boards over it), a queue lane in front of
        //  it between barriers, the tills at its south end; the café counter in the north-east corner with its own till
        var TT = hex('#d9c7a6'), CH = [hex('#2f6fb3'), hex('#e07b28'), hex('#3c9a4e'), hex('#c8323a')];
        function chairW(x, z, a, k) { var b = [x - Math.sin(a) * 0.2, z - Math.cos(a) * 0.2];   // (a: the way the chair faces)
          FB.add(PRIMS.topSides, M4.trs(x, y + 0.45, z, a, 0.42, 0.04, 0.4), CH[k % 4], MT.paint); FB.add(PRIMS.topSides, M4.trs(b[0], y + 0.66, b[1], a, 0.42, 0.38, 0.03), CH[k % 4], MT.paint);
          FB.add(PRIMS.sides, M4.trs(x, y + 0.22, z, a, 0.36, 0.44, 0.34), LEG, MT.metal); stats.items++; }
        function rectT(x, z, w, d, nPer) { FB.add(PRIMS.topSides, M4.trs(x, y + 0.72, z, 0, w, 0.04, d), TT, MT.wood); FB.add(PRIMS.sides, M4.trs(x, y + 0.35, z, 0, w - 0.2, 0.7, d - 0.2), LEG, MT.metal);
          cols.add(x, z, w / 2 - 0.05, d / 2 - 0.05, 0, y, y + 0.74, 7); stats.items++; }
        function roundT(x, z, r, n) { FB.add(P.cyl(14, 1, 1, true), M4.trs(x, y + 0.72, z, 0, r * 2, 0.04, r * 2), TT, MT.wood); FB.add(P.cyl(6, 1, 1, false), M4.trs(x, y + 0.36, z, 0, 0.1, 0.7, 0.1), LEG, MT.metal);
          cols.add(x, z, r * 0.7, r * 0.7, 0, y, y + 0.74, 7); for (var k = 0; k < n; k++) { var aa = k * Math.PI * 2 / n; chairW(x + Math.sin(aa) * (r + 0.32), z + Math.cos(aa) * (r + 0.32), aa + Math.PI, k); } }
        [-58.375, -55.675, -52.925].forEach(function (x, i) { rectT(x, -91.8, 2.0, 0.65); for (var k = 0; k < 3; k++) { chairW(x - 0.6 + k * 0.6, -92.35, 0, i + k); chairW(x - 0.6 + k * 0.6, -91.25, Math.PI, i + k + 1); } });
        [[-58.375, -89.675], [-55.675, -89.675], [-58.375, -87.375], [-55.675, -87.375]].forEach(function (q) { roundT(q[0], q[1], 0.52, 8); });
        [-85.125, -82.625].forEach(function (z) { [-57.75, -55.3, -52.875, -50.45, -48.075, -45.55].forEach(function (x, i) { rectT(x, z, 1.15, 1.15);
          [-0.27, 0.27].forEach(function (e, k) { chairW(x + e, z - 0.82, 0, i + k); chairW(x + e, z + 0.82, Math.PI, i + k + 1); chairW(x - 0.82, z + e, Math.PI / 2, i + k + 2); chairW(x + 0.82, z + e, -Math.PI / 2, i + k + 3); }); }); });
        [[-80.3, [-58.375, -55.875, -53.425, -51.05, -48.375, -45.5]], [-77.875, [-55.875, -53.425, -51.05, -48.375, -45.5]]].forEach(function (row) { row[1].forEach(function (x) { roundT(x, row[0], 0.52, 8); }); });
        // the bar: an L of high tables with stools along both sides
        var BAR = hex('#efece6');
        FB.add(PRIMS.topSides, M4.trs(-53.56, y + 1.03, -88.44, 0, 0.62, 0.05, 3.37), BAR, MT.wood); FB.add(PRIMS.topSides, M4.trs(-53.56, y + 0.5, -88.44, 0, 0.3, 1.0, 3.2), LEG, MT.metal); cols.add(-53.56, -88.44, 0.31, 1.68, 0, y, y + 1.05, 7);
        FB.add(PRIMS.topSides, M4.trs(-49.75, y + 1.03, -87.06, 0, 7.0, 0.05, 0.62), BAR, MT.wood); FB.add(PRIMS.topSides, M4.trs(-49.75, y + 0.5, -87.06, 0, 6.8, 1.0, 0.3), LEG, MT.metal); cols.add(-49.75, -87.06, 3.5, 0.31, 0, y, y + 1.05, 7);
        function stool(x, z) { FB.add(P.cyl(10, 1, 1, true), M4.trs(x, y + 0.72, z, 0, 0.36, 0.05, 0.36), hex('#2b2d31'), MT.paint); FB.add(P.cyl(6, 1, 1, false), M4.trs(x, y + 0.35, z, 0, 0.05, 0.7, 0.05), LEG, MT.metal); stats.items++; }
        for (var sx = -52.6; sx < -46.4; sx += 0.62) { stool(sx, -86.35); }
        for (var sz = -89.8; sz < -87.6; sz += 0.62) stool(-54.2, sz);
        // the kitchen's serving counter along the west wall (the counter itself: world.js, from the drawings) - heated wells, a gantry
        //  with lights and a shelf over it, trays at its north end, menu boards on the wall above the shutter
        var ST = hex('#b7bcc1'), DK = hex('#2a2d31'), FOOD = ['#d9a441', '#9c3d22', '#e8d8a0', '#5a8f3a', '#c0612b', '#f0e6c8'].map(hex);
        for (var wz = -91.0, wi = 0; wz < -85.4; wz += 0.66, wi++) { FB.add(PRIMS.topSides, M4.trs(-62.0, y + 0.925, wz, 0, 0.42, 0.012, 0.56), DK, MT.metal); FB.add(PRIMS.topSides, M4.trs(-62.0, y + 0.935, wz, 0, 0.36, 0.012, 0.5), FOOD[wi % 6], MT.paint); }
        [-91.4, -88.3, -85.2].forEach(function (pz) { FB.add(PRIMS.topSides, M4.trs(-61.82, y + 1.2, pz, 0, 0.05, 0.6, 0.05), ST, MT.metal); });
        FB.add(PRIMS.topSides, M4.trs(-61.95, y + 1.5, -88.3, 0, 0.5, 0.04, 6.3), ST, MT.metal); FB.add(PRIMS.topSides, M4.trs(-61.95, y + 1.47, -88.3, 0, 0.2, 0.02, 6.1), hex('#fff3c4', 0.9), MT.paint);
        FB.add(PRIMS.topSides, M4.trs(-61.75, y + 1.18, -88.3, 0, 0.02, 0.36, 6.3), hex('#d8e8ee'), MT.metal);   // (the sneeze screen)
        for (var tr = 0; tr < 6; tr++) FB.add(PRIMS.topSides, M4.trs(-61.95, y + 0.94 + tr * 0.02, -91.7, 0, 0.35, 0.015, 0.45), hex(['#7a4b45', '#2f6fb3'][tr % 2]), MT.paint);
        if (BC.blockText) { var MB = hex('#1b1d21'), MW = hex('#ffffff', 0.6), MY = hex('#ffd23f', 0.6);
          [['HOT FOOD', -90.6], ['MAIN MEALS', -88.3], ['DESSERTS', -86.0]].forEach(function (m) { FB.add(PRIMS.topSides, M4.trs(-62.12, y + 2.85, m[1], 0, 0.04, 0.9, 2.1), MB, MT.paint);
            BC.blockText(FB, m[0], [-62.09, m[1]], 0, -1, 1, 0, y + 3.05, 0.045, MY, MT); BC.blockText(FB, m[0] === 'DESSERTS' ? 'FRUIT  YOGURT' : 'TODAY', [-62.09, m[1]], 0, -1, 1, 0, y + 2.6, 0.028, MW, MT); }); }
        // the queue: in at the north end, along the counter between it and a line of posts and belts 1.1 m out, the tills at the
        //  south end - then out into the room
        var POST = hex('#8f969c'), BELT = hex('#b4232a');
        for (var qz = -92.2; qz <= -84.6; qz += 1.0) { FB.add(P.cyl(8, 1, 1, false), M4.trs(-60.55, y + 0.5, qz, 0, 0.06, 1.0, 0.06), POST, MT.metal); FB.add(P.cyl(10, 1, 1, true), M4.trs(-60.55, y + 0.01, qz, 0, 0.32, 0.02, 0.32), POST, MT.metal);
          if (qz + 1.0 <= -84.55) { FB.add(PRIMS.topSides, M4.trs(-60.55, y + 0.9, qz + 0.5, 0, 0.012, 0.06, 0.94), BELT, MT.paint); } }
        cols.add(-60.55, -88.4, 0.05, 3.85, 0, y, y + 0.95, 7);
        // the tills: two stations on the counter's south end facing the lane, a PAY HERE sign hung over them
        [-85.15, -84.55].forEach(function (tz, i) { FB.add(PRIMS.topSides, M4.trs(-61.9, y + 1.12, tz, 0, 0.04, 0.26, 0.36), BLACK, MT.glass); FB.add(PRIMS.topSides, M4.trs(-61.92, y + 1.12, tz, 0, 0.02, 0.22, 0.32), hex('#3a7bd5', 0.7), MT.paint);
          FB.add(PRIMS.topSides, M4.trs(-61.86, y + 0.96, tz - 0.25, 0, 0.12, 0.06, 0.08), DK, MT.paint); });
        FB.add(PRIMS.topSides, M4.trs(-61.0, y + 2.35, -85.2, 0, 1.3, 0.32, 0.04), hex('#1f6f3a'), MT.paint);
        if (BC.blockText) { BC.blockText(FB, 'PAY HERE', [-61.0, -85.23], -1, 0, 0, -1, y + 2.27, 0.03, hex('#ffffff', 0.6), MT); BC.blockText(FB, 'PAY HERE', [-61.0, -85.17], 1, 0, 0, 1, y + 2.27, 0.03, hex('#ffffff', 0.6), MT); }
        [-61.55, -60.45].forEach(function (hx) { FB.add(PRIMS.topSides, M4.trs(hx, y + 2.9, -85.2, 0, 0.01, 0.8, 0.01), LEG, MT.metal); });
        // the café counter in the north-east corner, as drawn: a U open to the north wall, its till on the south side
        var CF = hex('#e9e6df'), CT = hex('#5b4a3a');
        [[-50.15, -91.6, 0.35, 2.4], [-48.0, -90.2, 4.6, 0.4], [-45.65, -91.5, 0.4, 2.3]].forEach(function (b) { FB.add(PRIMS.topSides, M4.trs(b[0], y + 0.5, b[1], 0, b[2], 1.0, b[3]), CF, MT.paint);
          FB.add(PRIMS.topSides, M4.trs(b[0], y + 1.02, b[1], 0, b[2] + 0.06, 0.04, b[3] + 0.06), CT, MT.wood); cols.add(b[0], b[1], b[2] / 2, b[3] / 2, 0, y, y + 1.05, 7); });
        FB.add(PRIMS.topSides, M4.trs(-49.0, y + 1.2, -90.25, 0, 0.36, 0.26, 0.04), BLACK, MT.glass); FB.add(PRIMS.topSides, M4.trs(-49.0, y + 1.2, -90.22, 0, 0.32, 0.22, 0.02), hex('#3a7bd5', 0.7), MT.paint);
        FB.add(PRIMS.topSides, M4.trs(-47.2, y + 1.25, -90.6, 0, 0.5, 0.42, 0.45), hex('#2b2d31'), MT.metal);   // (the coffee machine)
        FB.add(PRIMS.topSides, M4.trs(-49.0, y + 2.45, -90.2, 0, 1.4, 0.32, 0.04), hex('#5b4a3a'), MT.paint); if (BC.blockText) BC.blockText(FB, 'CAFE', [-49.0, -90.17], 1, 0, 0, 1, y + 2.37, 0.04, hex('#ffd23f', 0.6), MT);
      } else if (kind === 'wc' || kind === 'accwc') {
        // WCs: a row of cubicles (laminate partitions, a pan each on a boxed-in cistern) along the long wall away from the door, the
        //  basins on a vanity with a mirror along the wall by the door; an accessible WC: one pan, a basin, grab rails
        var PART = hex('#5f7f8f'), PAN = hex('#f6f6f3'), VAN = hex('#ecebe6'), TAP = hex('#c9ccd0'), MIR = hex('#c3ccd2');
        var DL = (info.doors && info.doors.list) || [], dn = null, dbest = 1e9;
        DL.forEach(function (d) { if (Math.abs(d.y - y) > 0.5) return; var e = Math.hypot(d.x - cx, d.z - cz); if (e < Math.max(Lr, Wd) / 2 + 1.0 && e < dbest) { dbest = e; dn = d; } });
        var du = dn ? (dn.x - o.x) * o.f[0] + (dn.z - o.z) * o.f[1] : -1, dv = dn ? (dn.x - o.x) * o.s[0] + (dn.z - o.z) * o.s[1] : 0;
        var c = Math.abs(dv) > Wd / 2 - 0.6 ? -Math.sign(dv) : 1, doorFront = du < Lr / 2, uA = doorFront ? 1.25 : 0.3, uB = Lr - (doorFront ? 0.3 : 1.25);
        function clearAt(u, v) { var q = at(o, u, v); return !solid(q[0], q[1], y, true); }
        if (kind === 'wc' && Wd >= 2.9) {
          var nC = 0, u0 = null, u1 = null;
          for (var uc = uA + 0.475; uc + 0.475 <= uB + 0.01; uc += 0.95) {
            var vc = c * (Wd / 2 - 0.75);
            if (![-0.4, 0, 0.4].every(function (e) { return clearAt(uc + e, c * (Wd / 2 - 0.4)) && clearAt(uc + e, c * (Wd / 2 - 1.45)); })) continue;
            [-0.475, 0.475].forEach(function (e) { var q = at(o, uc + e, vc); bx(q[0], q[1], y + 0.15, y + 2.0, o.a, 1.5, 0.025, PART, MT.paint); cols.add(q[0], q[1], 0.75, 0.03, o.a, y, y + 2.0, 7); });
            [-0.4, 0.4].forEach(function (e) { var q = at(o, uc + e, c * (Wd / 2 - 1.5)); bx(q[0], q[1], y + 0.15, y + 2.0, o.a, 0.025, 0.15, PART, MT.paint); cols.add(q[0], q[1], 0.03, 0.075, o.a, y, y + 2.0, 7); });
            var dq = at(o, uc + 0.04, c * (Wd / 2 - 1.5) + c * 0.18); bx(dq[0], dq[1], y + 0.15, y + 2.0, o.a + c * 0.45, 0.025, 0.62, hex('#4c6b7a'), MT.paint);   // the door, ajar
            var pq = at(o, uc, c * (Wd / 2 - 0.5)); bx(pq[0], pq[1], y, y + 0.4, o.a, 0.6, 0.38, PAN, MT.tile); bx(pq[0], pq[1], y + 0.4, y + 0.43, o.a, 0.56, 0.4, PAN, MT.paint);
            cols.add(pq[0], pq[1], 0.3, 0.19, o.a, y, y + 0.43, 7);
            u0 = u0 === null ? uc - 0.475 : Math.min(u0, uc - 0.475); u1 = u1 === null ? uc + 0.475 : Math.max(u1, uc + 0.475); nC++;
          }
          if (nC) { var dq2 = at(o, (u0 + u1) / 2, c * (Wd / 2 - 0.1)); bx(dq2[0], dq2[1], y, y + 1.05, o.a, 0.2, u1 - u0, VAN, MT.paint); }
          // the basins: along the other long wall, clear of the door end
          var vb = -c * (Wd / 2 - 0.28), nB = 0, b0 = null, b1 = null;
          for (var ub = uA + 0.4; ub + 0.4 <= uB + 0.01 && nB < 8; ub += 0.8) {
            if (!clearAt(ub, -c * (Wd / 2 - 0.65)) || !clearAt(ub - 0.35, -c * (Wd / 2 - 0.65)) || !clearAt(ub + 0.35, -c * (Wd / 2 - 0.65))) continue;
            var bqd = at(o, ub, vb); if (pieceInDoor(bqd[0], bqd[1], y, o.a, 0.8, 0.56)) continue;   // (never in the door's way)
            var bq = at(o, ub, vb); bx(bq[0], bq[1], y + 0.8, y + 0.87, o.a, 0.4, 0.46, PAN, MT.tile); var tq = at(o, ub, -c * (Wd / 2 - 0.08)); bx(tq[0], tq[1], y + 0.87, y + 1.0, o.a, 0.04, 0.04, TAP, MT.metal);
            b0 = b0 === null ? ub - 0.4 : Math.min(b0, ub - 0.4); b1 = b1 === null ? ub + 0.4 : Math.max(b1, ub + 0.4); nB++;
          }
          if (nB) { var vq = at(o, (b0 + b1) / 2, vb); bx(vq[0], vq[1], y, y + 0.8, o.a, 0.56, b1 - b0, VAN, MT.paint); cols.add(vq[0], vq[1], 0.28, (b1 - b0) / 2, o.a, y, y + 0.87, 7);
            var mq = at(o, (b0 + b1) / 2, -c * (Wd / 2 - 0.015)); bx(mq[0], mq[1], y + 1.1, y + 1.9, o.a, 0.01, b1 - b0 - 0.1, MIR, MT.metal); }
        } else {   // one pan, its basin, grab rails
          var uE = doorFront ? Lr - 0.45 : 0.45, ue = doorFront ? -1 : 1;
          var pq2 = at(o, uE, c * (Wd / 2 - 0.5)); bx(pq2[0], pq2[1], y, y + 0.45, o.a, 0.6, 0.38, PAN, MT.tile); cols.add(pq2[0], pq2[1], 0.3, 0.19, o.a, y, y + 0.45, 7);
          var cq = at(o, uE + ue * -0.2 * 0 + 0.0, c * (Wd / 2 - 0.1)); bx(cq[0], cq[1], y, y + 1.0, o.a, 0.2, 0.5, VAN, MT.paint);
          var rq = at(o, uE, c * (Wd / 2 - 0.04)); bx(rq[0], rq[1], y + 0.75, y + 0.79, o.a, 0.04, 0.8, TAP, MT.metal);
          var bq2 = at(o, uE + ue * 0.95, c * (Wd / 2 - 0.28)); if (clearAt(uE + ue * 0.95, c * (Wd / 2 - 0.6)) && !pieceInDoor(bq2[0], bq2[1], y, o.a, 0.46, 0.4)) {   /* (never in the door's way) */ bx(bq2[0], bq2[1], y + 0.8, y + 0.87, o.a, 0.4, 0.46, PAN, MT.tile); bx(bq2[0], bq2[1], y + 0.6, y + 0.8, o.a, 0.1, 0.1, PAN, MT.tile);
            var mq2 = at(o, uE + ue * 0.95, c * (Wd / 2 - 0.015)); bx(mq2[0], mq2[1], y + 1.05, y + 1.75, o.a, 0.01, 0.5, MIR, MT.metal); }
        }
      } else if (kind === 'mac') {
        // the Computer Graphics room, as drawn: an iMac on every desk round the walls (three to a run, a gap in the middle of each
        //  long wall), two more at each end, and the big table in the middle for drawing and planning
        var WTOP = hex('#f2f1ee'), AL = hex('#c9ccd0'), SCR = hex('#1a2433', 0.35);
        function imac(u, v, face) { var q = at(o, u, v), sb = at(o, u + face * 0.06, v);
          bx(q[0], q[1], y + 0.95, y + 1.33, o.a, 0.56, 0.025, AL, MT.metal); bx(q[0], q[1], y + 0.9, y + 0.95, o.a, 0.56, 0.026, AL, MT.metal);
          var sc = at(o, u - face * 0.014, v); bx(sc[0], sc[1], y + 0.97, y + 1.31, o.a, 0.52, 0.004, SCR, MT.paint);
          bx(sb[0], sb[1], y + 0.74, y + 0.9, o.a, 0.12, 0.03, AL, MT.metal); bx(sb[0], sb[1], y + 0.74, y + 0.75, o.a, 0.18, 0.16, AL, MT.metal);
          var kb = at(o, u - face * 0.3, v); bx(kb[0], kb[1], y + 0.74, y + 0.75, o.a, 0.4, 0.12, WTOP, MT.paint); }
        function run(u0, u1, side) {   // desks along a long wall (side +1/-1), u0..u1
          var vv = side * (Wd / 2 - 0.4), mid = at(o, (u0 + u1) / 2, vv); bx(mid[0], mid[1], y + 0.71, y + 0.74, o.a, 0.75, u1 - u0, WTOP, MT.wood);
          bx(mid[0], mid[1], y, y + 0.71, o.a, 0.05, u1 - u0 - 0.1, AL, MT.metal); cols.add(mid[0], mid[1], 0.37, (u1 - u0) / 2, o.a, y, y + 0.74, 7);
          for (var u = u0 + 0.5; u < u1; u += 0.9) { var c = at(o, u, 0); var qv = side * (Wd / 2 - 0.55);
            var qq = at(o, u, qv); bx(qq[0], qq[1], y + 0.95, y + 1.33, o.a + Math.PI / 2, 0.56, 0.025, AL, MT.metal);
            var sc2 = at(o, u, qv - side * 0.014); bx(sc2[0], sc2[1], y + 0.97, y + 1.31, o.a + Math.PI / 2, 0.52, 0.004, SCR, MT.paint);
            var st = at(o, u, side * (Wd / 2 - 0.48)); bx(st[0], st[1], y + 0.74, y + 0.95, o.a + Math.PI / 2, 0.12, 0.03, AL, MT.metal);
            var kb2 = at(o, u, side * (Wd / 2 - 0.85)); bx(kb2[0], kb2[1], y + 0.74, y + 0.75, o.a + Math.PI / 2, 0.4, 0.12, WTOP, MT.paint);
            var cs = at(o, u, side * (Wd / 2 - 1.2)), cb = at(o, u, side * (Wd / 2 - 1.42)), CC = CHAIRS[(ci++) % 4];   // (a chair facing the desk)
            bx(cs[0], cs[1], y + 0.43, y + 0.47, o.a, 0.42, 0.4, CC, MT.paint); bx(cb[0], cb[1], y + 0.47, y + 0.85, o.a, 0.03, 0.42, CC, MT.paint);
            bx(cs[0], cs[1], y, y + 0.43, o.a, 0.05, 0.05, LEG, MT.metal); } }
        var mU = Lr / 2;
        if (Wd > 3.4) { [1, -1].forEach(function (sd) { if (fits(mU - 2.4, sd * (Wd / 2 - 0.4), 0.75, 2.7, 0.0)) run(mU - 3.8, mU - 1.0, sd); if (fits(mU + 2.4, sd * (Wd / 2 - 0.4), 0.75, 2.7, 0.0)) run(mU + 1.0, mU + 3.8, sd); }); }
        [0.45, Lr - 0.45].forEach(function (uu, e) { var face = e ? -1 : 1; [-0.55, 0.55].forEach(function (vv) { if (!fits(uu, vv, 0.9, 0.75, 0.0)) return; table(o, uu, vv, 0.9, 0.75, y, 0.72, WTOP, AL); imac(uu - face * 0.18, vv, -face); chair(o, uu + face * 0.75, vv, y, face, ci++); }); });
        if (Wd > 3.6 && fits(mU, 0, 1.2, 4.2, 0.1)) { table(o, mU, 0, 1.2, 4.2, y, 0.72, WTOP, AL); for (var cu = mU - 1.6; cu <= mU + 1.61; cu += 0.8) { chair(o, cu, 0.85, y, 0, ci++); chair(o, cu, -0.85, y, 0, ci++); } }
      } else if (kind === 'workshop') {
        // a workshop: heavy beech workbenches with a vice at each corner, stools; a pillar drill and a bandsaw by the wall
        rows(1.8, 1.2, 1.1, 2.4, 2.4, Lr - 1.4, function (u, v) { table(o, u, v, 1.8, 1.2, y, 0.86, hex('#d4b483'), hex('#4a5d6e'));
          [[-0.8, -0.5], [0.8, -0.5], [-0.8, 0.5], [0.8, 0.5]].forEach(function (e) { var q = at(o, u + e[1] * 1.15, v + e[0]); bx(q[0], q[1], y + 0.8, y + 0.95, o.a, 0.18, 0.1, hex('#2f4f6f'), MT.metal); }); });
        [[1.4, 1], [3.0, 1]].forEach(function (m, k) { var vv = m[1] * (Wd / 2 - 0.55); if (!fits(m[0], vv, 0.6, 0.6, 0.02)) return; var q = at(o, m[0], vv);
          bx(q[0], q[1], y, y + 0.15, o.a, 0.5, 0.5, hex('#3d6b4f'), MT.metal); bx(q[0], q[1], y + 0.15, y + 1.7, o.a, 0.12, 0.12, hex('#3d6b4f'), MT.metal); bx(q[0], q[1], y + 1.2, y + 1.6, o.a, 0.3, 0.45, hex('#3d6b4f'), MT.metal); cols.add(q[0], q[1], 0.3, 0.3, o.a, y, y + 1.7, 7); });
      } else if (kind === 'sysdesign') {
        // Systems and Design, as drawn: a sweep of computer desks round a half circle on its west side, two rows of desks in the
        //  middle, and the oval island in the middle of the room (the plans' own positions, in the wing's frame)
        var nbP = (S.parts || []).filter(function (p) { return p.id === 'nb1'; })[0], Wn = nbP && info.parts.nb1 && info.parts.nb1.W;
        if (Wn) {
          var aw = nbP.ang || 0, TOPc = hex('#eceae4');
          function wbx(lx, lz, y0, y1, w, d, a, col, mat, colk) { var p = Wn(lx, lz); bx(p[0], p[1], y0, y1, aw + a, w, d, col, mat); if (colk) cols.add(p[0], p[1], w / 2, d / 2, aw + a, y0, y1, 7); }
          // the two curved runs of PC benches exactly where the plan draws them - their backs along the studio's glass screen
          //  (BC.SD_OUT, js/fitout.js): the north run from the west doorway round to the pod, the south run back to the west doorway
          var SDO = BC.SD_OUT;
          if (SDO) [SDO.slice(0, 8), SDO.slice(27, 33)].forEach(function (RUN) {
            var Ls = [0]; for (var q = 1; q < RUN.length; q++) Ls.push(Ls[q - 1] + Math.hypot(RUN[q][0] - RUN[q - 1][0], RUN[q][1] - RUN[q - 1][1])); var LT = Ls[Ls.length - 1];
            function atS(sv) { sv = Math.max(0, Math.min(LT, sv)); for (var q = 1; q < RUN.length; q++) if (sv <= Ls[q]) { var t = (sv - Ls[q - 1]) / (Ls[q] - Ls[q - 1] || 1); return [RUN[q - 1][0] + (RUN[q][0] - RUN[q - 1][0]) * t, RUN[q - 1][1] + (RUN[q][1] - RUN[q - 1][1]) * t]; } return RUN[RUN.length - 1]; }
            var nD = Math.max(1, Math.round((LT - 0.2) / 1.0)), dl = (LT - 0.2) / nD;
            for (var k = 0; k < nD; k++) { var p0 = atS(0.1 + k * dl), p1 = atS(0.1 + (k + 1) * dl), dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
              var nx = -uz, nz = ux, mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2; if ((33.4 - mx) * nx + (-112.6 - mz) * nz < 0) { nx = -nx; nz = -nz; }   // (into the studio)
              var an = Math.atan2(-uz, ux);
              function pc(off) { return [mx + nx * off, mz + nz * off]; }
              var bk = pc(0.1), tp = pc(0.5), sc = pc(0.3);
              bx(bk[0], bk[1], y, y + 1.1, an, L + 0.02, 0.06, hex('#cfcac0'), MT.paint); cols.add(bk[0], bk[1], L / 2, 0.03, an, y, y + 1.1, 7);
              bx(tp[0], tp[1], y + 0.72, y + 0.75, an, L + 0.03, 0.75, TOPc, MT.wood); cols.add(tp[0], tp[1], Math.max(0.12, L / 2 - 0.1), 0.27, an, y, y + 0.75, 7);
              bx(sc[0], sc[1], y + 0.8, y + 1.15, an, 0.55, 0.03, BLACK, MT.glass); bx(sc[0], sc[1], y + 0.75, y + 0.8, an, 0.08, 0.08, hex('#2a2d31'), MT.metal); } });
          var C0 = [-5.0, -117.4], RO = 4.75, RI = 4.0, RM = 4.375;
          if (!SDO) {
          for (var k2 = 0; k2 < 12; k2++) { var t0 = Math.PI / 2 + k2 * Math.PI / 12, t1 = t0 + Math.PI / 12, tm = (t0 + t1) / 2;
            var mx = C0[0] + Math.cos(tm) * RM, mz = C0[1] + Math.sin(tm) * RM, wd = RM * Math.PI / 12 + 0.03;
            wbx(mx, mz, y + 0.72, y + 0.75, 0.75, wd, -tm, TOPc, MT.wood, true);
            var bkx = C0[0] + Math.cos(tm) * (RO + 0.03), bkz = C0[1] + Math.sin(tm) * (RO + 0.03); wbx(bkx, bkz, y, y + 1.1, 0.06, RO * Math.PI / 12 + 0.04, -tm, hex('#cfcac0'), MT.paint, true);
            if (k2 % 2 === 0) { var sx2 = C0[0] + Math.cos(tm) * (RO - 0.2), sz2 = C0[1] + Math.sin(tm) * (RO - 0.2); wbx(sx2, sz2, y + 0.8, y + 1.15, 0.03, 0.55, -tm, BLACK, MT.glass, false); } }
          [-1, 1].forEach(function (e) { for (var xs = C0[0]; xs < -1.5; xs += 1.0) { var zc = C0[1] + e * RM;
            wbx(xs + 0.5, zc, y + 0.72, y + 0.75, 0.75, 1.02, Math.PI / 2, TOPc, MT.wood, true); wbx(xs + 0.5, C0[1] + e * (RO + 0.03), y, y + 1.1, 0.06, 1.02, Math.PI / 2, hex('#cfcac0'), MT.paint, true);
            wbx(xs + 0.5, C0[1] + e * (RO - 0.2), y + 0.8, y + 1.15, 0.03, 0.55, Math.PI / 2, BLACK, MT.glass, false); } });
          }
          // the middle: two rows of four desks with PCs (x -7.0..-3.9, z -119.0..-117.0)
          [-118.5, -117.5].forEach(function (zr, i) { for (var xs2 = -6.6; xs2 < -3.9; xs2 += 0.8) { wbx(xs2, zr, y + 0.72, y + 0.75, 0.98, 0.78, Math.PI / 2, TOPc, MT.wood, true); wbx(xs2, zr + (i ? -0.3 : 0.3), y + 0.8, y + 1.15, 0.03, 0.5, Math.PI / 2, BLACK, MT.glass, false); } });
          // the oval island: a 1.1 m high curved counter round (1.05, -117.37), straight sides z -119.5..-115.3, ends of radius 1.58
          var OC = [1.05, -117.37], OR = 1.58, OH = 2.1;
          [-1, 1].forEach(function (e) { wbx(OC[0] + e * OR, OC[1], y, y + 1.05, 0.2, OH * 2, 0, hex('#e7e2d7'), MT.paint, true); wbx(OC[0] + e * OR, OC[1], y + 1.05, y + 1.09, 0.3, OH * 2, 0, hex('#d8cfc0'), MT.wood, false);
            for (var k3 = 0; k3 < 8; k3++) { var ta = k3 * Math.PI / 8, tb = ta + Math.PI / 8, tmm = (ta + tb) / 2, cz2 = OC[1] + e * OH, ra = -(e > 0 ? tmm : -tmm);
              wbx(OC[0] + Math.cos(tmm) * OR, cz2 + e * Math.sin(tmm) * OR, y, y + 1.05, 0.2, OR * Math.PI / 8 + 0.05, ra, hex('#e7e2d7'), MT.paint, true);
              wbx(OC[0] + Math.cos(tmm) * OR, cz2 + e * Math.sin(tmm) * OR, y + 1.05, y + 1.09, 0.3, OR * Math.PI / 8 + 0.06, ra, hex('#d8cfc0'), MT.wood, false); } });
        }
      } else if (kind === 'tank') {   // the cold water storage: a sectional GRP tank on its steel base, its pipework and an access ladder
        var TK = hex('#6f8fa3'), TL = hex('#5d7b8e'), PIPE = hex('#2f6d3a');
        var tw = Math.min(Wd - 1.4, 3.6), tl = Math.min(Lr - 1.6, 4.8), th = 2.0, tc = at(o, Lr / 2, 0);
        if (tw > 1.2 && tl > 1.2) {
          bx(tc[0], tc[1], y, y + 0.25, o.a, tw + 0.2, tl + 0.2, hex('#3a3f46'), MT.metal);
          bx(tc[0], tc[1], y + 0.25, y + 0.25 + th, o.a, tw, tl, TK, MT.paint); cols.add(tc[0], tc[1], tw / 2 + 0.05, tl / 2 + 0.05, o.a, y, y + 0.25 + th, 7);
          for (var pu = -tl / 2 + 0.5; pu < tl / 2; pu += 1.0) { var q1 = at(o, Lr / 2 + pu, tw / 2 + 0.01); bx(q1[0], q1[1], y + 0.25, y + 0.25 + th, o.a, 0.03, 0.06, TL, MT.paint);
            var q2 = at(o, Lr / 2 + pu, -tw / 2 - 0.01); bx(q2[0], q2[1], y + 0.25, y + 0.25 + th, o.a, 0.03, 0.06, TL, MT.paint); }
          for (var pv = 0.75; pv < th; pv += 0.75) { bx(tc[0], tc[1], y + 0.25 + pv - 0.02, y + 0.25 + pv + 0.02, o.a, tw + 0.04, tl + 0.04, TL, MT.paint); }
          var pp = at(o, Lr / 2 + tl / 2 + 0.25, 0); bx(pp[0], pp[1], y + 0.3, y + 2.6, o.a, 0.1, 0.1, PIPE, MT.metal); var pp2 = at(o, Lr / 2, tw / 2 + 0.3); bx(pp2[0], pp2[1], y + 2.5, y + 2.6, o.a, 0.1, tl, PIPE, MT.metal);
          var ld = at(o, Lr / 2 - tl / 2 - 0.15, -tw / 4); [-0.2, 0.2].forEach(function (e) { var r = at(o, Lr / 2 - tl / 2 - 0.15, -tw / 4 + e); bx(r[0], r[1], y, y + 2.6, o.a, 0.04, 0.04, STEEL, MT.metal); });
          for (var rg = 0.3; rg < 2.5; rg += 0.3) bx(ld[0], ld[1], y + rg, y + rg + 0.03, o.a, 0.44, 0.03, STEEL, MT.metal);
        }
      } else if (kind === 'boiler') {   // boilers on their plinths along one wall, the flues up through the ceiling, the header pipes
        var BO = hex('#c9ccd0'), FL = hex('#8d939a');
        for (var bu = 1.2, nb = 0; bu < Lr - 1.0 && nb < 4; bu += 1.6, nb++) { var bq = at(o, bu, -Wd / 2 + 0.9);
          bx(bq[0], bq[1], y, y + 0.12, o.a, 1.1, 1.2, hex('#3a3f46'), MT.concrete); bx(bq[0], bq[1], y + 0.12, y + 1.9, o.a, 0.9, 1.0, BO, MT.metal); cols.add(bq[0], bq[1], 0.5, 0.55, o.a, y, y + 1.9, 7);
          FB.add(P.cyl(10, 1, 1, false), M4.trs(bq[0], y + 3.0, bq[1], 0, 0.25, 2.2, 0.25), FL, MT.metal); stats.items++; }
        var hp = at(o, Lr / 2, -Wd / 2 + 2.0); bx(hp[0], hp[1], y + 2.3, y + 2.42, o.a, 0.12, Lr - 1.6, hex('#b3261e'), MT.metal); bx(hp[0], hp[1], y + 2.55, y + 2.67, o.a, 0.12, Lr - 1.6, hex('#2f5d8a'), MT.metal);
      } else if (kind === 'fitness') {
        var nT = 0;
        for (var v4 = -Wd / 2 + 0.8; v4 < Wd / 2 - 0.6 && nT < 6; v4 += 1.1) {   // treadmills and bikes facing the front wall
          if (!fits(1.3, v4, 0.8, 1.9, 0.05)) continue; var t = at(o, 1.3, v4), cs = at(o, 0.55, v4); nT++;
          if (nT % 3) { bx(t[0], t[1], y, y + 0.22, o.a, 0.8, 1.9, DARK, MT.paint); bx(t[0], t[1], y + 0.22, y + 0.24, o.a, 0.55, 1.6, hex('#1c1d1f'), MT.paint);
            bx(cs[0], cs[1], y + 0.24, y + 1.35, o.a, 0.7, 0.08, LEG, MT.metal); bx(cs[0], cs[1], y + 1.2, y + 1.45, o.a, 0.6, 0.25, BLACK, MT.glass); cols.add(t[0], t[1], 0.35, 0.85, o.a, y, y + 1.4, 7); }
          else { bx(t[0], t[1], y, y + 0.1, o.a, 0.5, 1.2, DARK, MT.paint); var sd = at(o, 1.6, v4); bx(sd[0], sd[1], y + 0.1, y + 0.75, o.a, 0.12, 0.12, LEG, MT.metal); bx(sd[0], sd[1], y + 0.75, y + 0.82, o.a, 0.3, 0.35, BLACK, MT.paint);
            bx(cs[0], cs[1], y + 0.1, y + 1.1, o.a, 0.08, 0.08, LEG, MT.metal); bx(cs[0], cs[1], y + 1.05, y + 1.12, o.a, 0.55, 0.06, LEG, MT.metal); cols.add(t[0], t[1], 0.25, 0.6, o.a, y, y + 1.1, 7); }
        }
        rows(0.5, 1.4, 1.6, 2.6, 4.0, Lr - 1.2, function (u, v) { table(o, u, v, 0.5, 1.4, y, 0.45, BLACK, LEG);   // weight benches, a barbell rack over each
          [-0.75, 0.75].forEach(function (e) { var q = at(o, u - 0.55, v + e * 0.0 + e * 0.3); bx(q[0], q[1], y, y + 1.2, o.a, 0.05, 0.05, LEG, MT.metal); });
          var bb = at(o, u - 0.55, v); FB.add(P.cyl(8, 1, 1, false), M4.trs(bb[0], y + 1.15, bb[1], 0, 0.03, 0.03, 0.03), LEG, MT.metal); bx(bb[0], bb[1], y + 1.13, y + 1.17, o.a, 1.5, 0.03, STEEL, MT.metal);
          [-0.62, 0.62].forEach(function (e) { var pl = at(o, u - 0.55, v + e); bx(pl[0], pl[1], y + 0.95, y + 1.35, o.a, 0.06, 0.4, BLACK, MT.paint); }); });
        if (fits(Lr - 0.4, 0, Math.min(Wd - 1.2, 2.4), 0.5, 0.0)) { var dr = at(o, Lr - 0.4, 0), dw2 = Math.min(Wd - 1.2, 2.4); bx(dr[0], dr[1], y, y + 0.8, o.a, dw2, 0.5, DARK, MT.metal);   // a dumbbell rack
          for (var di = 0; di < 8; di++) { var dq = at(o, Lr - 0.4, -dw2 / 2 + 0.15 + di * (dw2 - 0.3) / 7); bx(dq[0], dq[1], y + 0.8, y + 0.92, o.a, 0.1, 0.32, BLACK, MT.paint); } cols.add(dr[0], dr[1], dw2 / 2, 0.25, o.a, y, y + 0.9, 7); }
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
        var dq0 = at(o, uu, 0), narrow = ray(dq0[0], dq0[1], y, o.s[0], o.s[1]) + ray(dq0[0], dq0[1], y, -o.s[0], -o.s[1]) < 2.4;   // (a "room" that is really a stretch of corridor gets no desk)
        if (!narrow && fits(uu, 0, 1.2, 1.3, 0.02)) { table(o, uu, 0, 1.2, 0.6, y, 0.72); if (kind === 'office' || kind === 'reception') monitor(o, uu - 0.1, 0, y, 1); chair(o, uu + 0.5, 0, y, 1, ci++); seat(o, uu + 0.55, 0, y, name, kind); }
      }
      // ---- cosy cartoon touches (as in Pokemon Let's Go's rooms): a leafy plant in each back corner, a low bookcase of bright books
      //      on the back wall, a round rug in the offices and staff room ----
      if (/^(class|ict|office|staff|library|board|group|music|lab|art|chill|sysdesign)$/.test(kind)) {
        var POTS = ['#e2725b', '#f2c14e', '#4aa3df', '#ffffff', '#ff9ff3'].map(hex), GRN = ['#4caf50', '#66bb6a', '#2e9e5b'].map(hex);
        [[Lr - 0.45, Wd / 2 - 0.45], [Lr - 0.45, -(Wd / 2 - 0.45)], [0.55, Wd / 2 - 0.45]].forEach(function (q, qi) { if (qi === 2 && Lr < 8) return; if (!fits(q[0], q[1], 0.5, 0.5, 0.02)) return;
          var c = at(o, q[0], q[1]), pc = POTS[(ci + qi) % 5];
          if (!cols.near(c[0], c[1]).some(function (k2) { if ((k2.kind !== 3 && k2.kind !== 4) || k2.y0 < y + 2 || k2.y0 > y + 9) return false; var l = cols.local(k2, c[0], c[1]); return Math.abs(l[0]) <= k2.hw && Math.abs(l[1]) <= k2.hd; })) return;   // (indoors only - a ceiling over it: a corner the rays put out on a terrace gets no pot)
          var lx0 = o.lx, lz0 = o.lz, dl = Math.hypot(c[0] - lx0, c[1] - lz0); for (var tt = 0.3; tt < dl - 0.3; tt += 0.15) if (solid(lx0 + (c[0] - lx0) * tt / dl, lz0 + (c[1] - lz0) * tt / dl, y, false)) return;   // (nor through a wall or a pane from the room's own label)
          if (ray(c[0], c[1], y, o.f[0], o.f[1]) + ray(c[0], c[1], y, -o.f[0], -o.f[1]) < 2.6 || ray(c[0], c[1], y, o.s[0], o.s[1]) + ray(c[0], c[1], y, -o.s[0], -o.s[1]) < 2.6) return;   // (nor in a passage)
          FB.add(P.cyl(14, 1, 1, true), M4.trs(c[0], y + 0.22, c[1], 0, 0.42, 0.44, 0.42), pc, MT.paint);
          [[0, 0.82, 0, 0.56], [0.14, 0.7, 0.08, 0.38], [-0.12, 0.68, -0.07, 0.4], [0.04, 1.06, -0.04, 0.36]].forEach(function (b2, i2) {
            FB.add(P.sphere(10), M4.trs(c[0] + b2[0], y + b2[1], c[1] + b2[2], 0, b2[3], b2[3] * 0.92, b2[3]), GRN[(i2 + qi) % 3], MT.leaf); });
          cols.add(c[0], c[1], 0.24, 0.24, 0, y, y + 1.2, 7); stats.items++; });
        if (/^(class|library|office|group|staff)$/.test(kind) && Wd > 4) { var bw = Math.min(2.4, Wd * 0.35), bu = Lr - 0.25;
          if (fits(bu, 0, bw, 0.34, 0.02)) { cabinet(o, bu, 0, bw, 0.34, y, 0.95, hex('#e0a96d'), hex('#cf9559'));
            var BK = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6', '#e67e22', '#1abc9c'].map(hex);
            [0.08, 0.52].forEach(function (sy, r) { for (var vv = -bw / 2 + 0.08, bi = 0; vv < bw / 2 - 0.08; vv += 0.085, bi++) { var hb = 0.28 + ((bi * 7 + r * 3) % 4) * 0.025, c = at(o, bu - 0.175, vv);
              bx(c[0], c[1], y + sy, y + sy + hb, o.a, 0.07, 0.015, BK[(bi + r * 2) % 7], MT.paint); } }); } }
        if (/^(office|staff|board|chill)$/.test(kind) && kind !== 'chill') { var rc = at(o, Lr / 2, 0), rr = Math.min(Lr, Wd) * 0.55;
          FB.add(P.cyl(28, 1, 1, true), M4.trs(rc[0], y + 0.018, rc[1], 0, rr, 0.01, rr), hex('#f6c35b'), MT.carpet);
          FB.add(P.cyl(28, 1, 1, true), M4.trs(rc[0], y + 0.022, rc[1], 0, rr * 0.7, 0.01, rr * 0.7), hex('#f08a5d'), MT.carpet); }
      }
      RMlog.n = stats.items - n0;
    });
    // the worktops, counters and machines the Level 00 / 01 drawings show in the parts of rooms that no room's rectangle covers (the
    //  arm of an L-shaped room - the Staff Room's long counter, say): each put down where it is drawn, if that spot is a room's floor
    //  and clear of walls, panes and the furniture already there
    (function () { var LEFT = 0;
      [['L00', 0], ['L01', 4.15]].forEach(function (LV) { var y = LV[1], L = BC.FURN_PLAN && BC.FURN_PLAN[LV[0]]; if (!L) return;
        var onFloor = function (x, z) { return cols.near(x, z).some(function (c) { if (c.kind !== 3 || Math.abs(c.y1 - y) > 0.08) return false; var l = cols.local(c, x, z); return Math.abs(l[0]) <= c.hw && Math.abs(l[1]) <= c.hd; }); };
        var inCirc = function (x, z) { return (S.rooms || []).some(function (r) { var b = r[4]; return b && Math.abs(r[2] - y) < 0.3 && x > b[0] && x < b[2] && z > b[1] && z < b[3] && /corridor|circulation|lobby|stair|street/i.test(r[3]); }); };
        // (tables and their chairs that no room's frame took - a study area tagged with no extent, the 6th Form Annex say: as drawn)
        var TT = [];
        var studyAt = function (x, z) { var best = null, bd = 6; (S.rooms || []).forEach(function (r) { if (Math.abs(r[2] - y) > 0.3) return; var d = Math.hypot(r[0] - x, r[1] - z); if (d < bd) { bd = d; best = r; } });
          if (best && /annex|study|common room|office|resource/i.test(best[3]) && !/general office|reprograph/i.test(best[3])) return true;   // (and the offices and resource rooms: a desk drawn in the part of the room its frame missed)
          // (or a room the frame-finder could not size - its tag garbled, its outline odd: it takes the drawing's pieces as they stand)
          return (BC.__fdrop || []).some(function (d) { return Math.abs(d[3] - y) < 0.3 && Math.hypot(d[1] - x, d[2] - z) < Math.max(4, Math.sqrt(+d[7] || 10)) && !/wc|cloak/i.test(d[0]); }); };
        L.forEach(function (t) { if (t.__u || (t[0] !== 't' && t[0] !== 'b')) return; if (!onFloor(t[1], t[2]) || inCirc(t[1], t[2]) || !studyAt(t[1], t[2])) return;
          var a = Math.atan2(-Math.sin(t[5]), Math.cos(t[5]));
          if (pieceInDoor(t[1], t[2], y, a, t[3], t[4]) || solid(t[1], t[2], y, true)) return;
          bx(t[1], t[2], y + 0.68, y + 0.72, a, t[3], t[4], WOOD, MT.wood);
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { var u = e[0] * (t[3] / 2 - 0.06), v = e[1] * (t[4] / 2 - 0.06); bx(t[1] + u * Math.cos(a) + v * Math.sin(a), t[2] - u * Math.sin(a) + v * Math.cos(a), y, y + 0.68, a, 0.04, 0.04, LEG, MT.metal); });
          cols.add(t[1], t[2], Math.max(0.12, t[3] / 2 - 0.1), Math.max(0.12, t[4] / 2 - 0.1), a, y, y + 0.72, 7); t.__u = 1; TT.push(t); LEFT++; (BC.__leftT = BC.__leftT || []).push([t[1], t[2], y]); });
        L.forEach(function (t) { if (t.__u || t[0] !== 'c') return; var nb = null, nd = 1.0;
          TT.forEach(function (q) { var dd = Math.hypot(q[1] - t[1], q[2] - t[2]) - Math.min(q[3], q[4]) / 2; if (dd < nd) { nd = dd; nb = q; } });
          if (!nb || !onFloor(t[1], t[2]) || solid(t[1], t[2], y, true)) return;
          var ca2 = Math.cos(nb[5]), sa2 = Math.sin(nb[5]), dx = t[1] - nb[1], dz = t[2] - nb[2], uu = Math.max(-nb[3] / 2, Math.min(nb[3] / 2, dx * ca2 + dz * sa2)), vv = Math.max(-nb[4] / 2, Math.min(nb[4] / 2, -dx * sa2 + dz * ca2));
          var px = nb[1] + uu * ca2 - vv * sa2, pz = nb[2] + uu * sa2 + vv * ca2, fx = px - t[1], fz = pz - t[2];
          chairAt(t[1], t[2], y, Math.atan2(-fz, fx)); t.__u = 1; t.__ch = 1; nb.__ch = 1; LEFT++; });
        TT.forEach(function (q) { if (q.__ch) return;   // (a table drawn without its chairs: chairs down both long sides, facing it)
          var ca2 = Math.cos(q[5]), sa2 = Math.sin(q[5]), n2 = Math.max(1, Math.floor(q[3] / 0.6));
          [-1, 1].forEach(function (e) { for (var k2 = 0; k2 < n2; k2++) { var uu = (k2 - (n2 - 1) / 2) * (q[3] / n2), vv = e * (q[4] / 2 + 0.32);
            var px = q[1] + uu * ca2 - vv * sa2, pz = q[2] + uu * sa2 + vv * ca2; if (!onFloor(px, pz) || solid(px, pz, y, true)) continue;
            chairAt(px, pz, y, Math.atan2(-(q[2] - pz), q[1] - px)); LEFT++; } }); });
        L.forEach(function (t) { if (t.__u || (t[0] !== 'u' && t[0] !== 'm')) return;
          var inRoom = (S.rooms || []).some(function (r) { var b = r[4]; return Math.abs(r[2] - y) < 0.3 && (b ? (t[1] > b[0] && t[1] < b[2] && t[2] > b[1] && t[2] < b[3]) : Math.hypot(t[1] - r[0], t[2] - r[1]) < Math.sqrt(r[5] || 10) + 1.5) && !/corridor|circulation|lobby|stair/i.test(r[3]); });
          if (!inRoom || !onFloor(t[1], t[2])) return;
          var a = Math.atan2(-Math.sin(t[5]), Math.cos(t[5])), ca = Math.cos(t[5]), sa = Math.sin(t[5]), clear = true;
          [-0.45, 0, 0.45].forEach(function (e) { [-0.3, 0.3].forEach(function (g) { var px = t[1] + ca * e * t[3] - sa * g * t[4], pz = t[2] + sa * e * t[3] + ca * g * t[4]; if (solid(px, pz, y, true)) clear = false; }); });
          if (pieceInDoor(t[1], t[2], y, a, t[3], Math.min(0.75, t[4]))) clear = false;   // (never across a doorway)
          if (!clear) return;
          if (t[0] === 'm') { bx(t[1], t[2], y, y + 0.95, a, Math.max(0.5, t[3]), Math.max(0.5, t[4]), hex('#d9dadc'), MT.paint); bx(t[1], t[2], y + 0.95, y + 1.0, a, Math.max(0.5, t[3]) - 0.04, Math.max(0.5, t[4]) - 0.04, DARK, MT.paint); cols.add(t[1], t[2], Math.max(0.25, t[3] / 2), Math.max(0.25, t[4] / 2), a, y, y + 1.0, 7); }
          else { bx(t[1], t[2], y, y + 0.87, a, t[3], Math.min(0.75, t[4]), WHITE, MT.paint); bx(t[1], t[2], y + 0.87, y + 0.9, a, t[3] + 0.02, Math.min(0.75, t[4]) + 0.02, GREYT, MT.tile); cols.add(t[1], t[2], t[3] / 2, Math.min(0.75, t[4]) / 2, a, y, y + 0.9, 7); }
          t.__u = 1; LEFT++; }); });
      (BC.__furn = BC.__furn || []).push({ name: '(plan pieces outside the rooms\' frames)', kind: 'left', x: 0, z: 0, y: 0, n: LEFT, plan: LEFT });
    })();
    // the Computer Graphics room (Level 01), the Mac room, exactly as the Level 01 sheet furnishes it (north wing's frame): runs of
    //  desks with three iMacs each either side of the north and south walls' middle, a desk along each end wall with two iMacs and a
    //  printer, and three tables pushed together in the middle with twelve chairs
    (function () { var nbP = (S.parts || []).filter(function (p) { return p.id === 'nb1'; })[0], Wn = nbP && info.parts.nb1 && info.parts.nb1.W; if (!Wn) return;
      var y = 4.15, A = nbP.ang || 0, WT = hex('#f2f1ee'), AL = hex('#c9ccd0'), SCR = hex('#1a2433', 0.35), DK = hex('#2a2d31');
      function piece(lx, lz, y0, y1, w, d, col, mat, col7, rot) { var p = Wn(lx, lz); FB.add(PRIMS.topSides, M4.trs(p[0], (y0 + y1) / 2, p[1], A + (rot || 0), w, y1 - y0, d), col, mat); if (col7) cols.add(p[0], p[1], w / 2, d / 2, A + (rot || 0), y0, y1, 7); stats.items++; }
      function desk(x0, z0, x1, z1) { piece((x0 + x1) / 2, (z0 + z1) / 2, y + 0.71, y + 0.74, x1 - x0, z1 - z0, WT, MT.wood, true); piece((x0 + x1) / 2, (z0 + z1) / 2, y, y + 0.71, x1 - x0 - 0.1, 0.04, AL, MT.metal); }
      function imac(lx, lz, fx, fz) {   // facing (fx,fz) in the wing's frame
        var rot = fz !== 0 ? 0 : Math.PI / 2, w = 0.56;
        piece(lx, lz, y + 0.9, y + 1.33, fz !== 0 ? w : 0.025, fz !== 0 ? 0.025 : w, AL, MT.metal);
        piece(lx + fx * 0.015, lz + fz * 0.015, y + 0.97, y + 1.31, fz !== 0 ? 0.52 : 0.004, fz !== 0 ? 0.004 : 0.52, SCR, MT.paint);
        piece(lx - fx * 0.06, lz - fz * 0.06, y + 0.74, y + 0.9, 0.12, 0.12, AL, MT.metal);
        piece(lx + fx * 0.3, lz + fz * 0.3, y + 0.74, y + 0.755, fz !== 0 ? 0.42 : 0.13, fz !== 0 ? 0.13 : 0.42, WT, MT.paint); }
      function seat(lx, lz, fx, fz, k) { var C2 = CHAIRS[k % 4]; piece(lx, lz, y + 0.43, y + 0.47, 0.42, 0.42, C2, MT.paint); piece(lx - fx * 0.2, lz - fz * 0.2, y + 0.47, y + 0.85, fz !== 0 ? 0.42 : 0.03, fz !== 0 ? 0.03 : 0.42, C2, MT.paint); piece(lx, lz, y, y + 0.43, 0.05, 0.05, LEG, MT.metal); }
      var k = 0;
      [[-26.0, -23.4, [-25.4, -24.5, -23.6]], [-21.3, -18.6, [-20.6, -19.7, -18.8]]].forEach(function (r) {
        desk(r[0], -125.95, r[1], -125.25); r[2].forEach(function (x) { imac(x, -125.65, 0, 1); seat(x, -124.85, 0, -1, k++); }); });
      // (the south-west run stops short of the room's way in from the lobby - the opening in its south wall at x -24.9..-23.9 - so
      //  that the entrance is clear: one iMac there instead of three)
      [[-26.0, -25.1, [-25.55]], [-21.1, -18.3, [-20.4, -19.5, -18.6]]].forEach(function (r) {
        desk(r[0], -121.85, r[1], -121.15); r[2].forEach(function (x) { imac(x, -121.45, 0, -1); seat(x, -122.25, 0, 1, k++); }); });
      desk(-26.85, -125.95, -26.2, -121.85); [-124.0, -123.1].forEach(function (z) { imac(-26.6, z, 1, 0); seat(-25.8, z, -1, 0, k++); });
      desk(-18.3, -125.25, -17.65, -121.15); [-124.0, -123.1].forEach(function (z) { imac(-17.9, z, -1, 0); seat(-18.7, z, 1, 0, k++); });
      [[-26.5, -125.2], [-17.95, -121.9]].forEach(function (q) { piece(q[0], q[1], y + 0.74, y + 1.05, 0.45, 0.5, hex('#e6e6e2'), MT.paint); piece(q[0], q[1], y + 1.05, y + 1.08, 0.4, 0.3, DK, MT.paint); });   // (printers)
      piece(-22.55, -123.8, y + 0.71, y + 0.74, 4.5, 1.0, WT, MT.wood, true); [-24.6, -22.55, -20.5].forEach(function (x) { piece(x, -123.8, y, y + 0.71, 0.05, 0.8, AL, MT.metal); });
      for (var x = -24.4; x <= -20.55; x += 0.77) { seat(x, -124.6, 0, 1, k++); seat(x, -123.0, 0, -1, k++); }
    })();
    // the Kiln Room (Level 01, art department; north wing's frame), as the sheet draws it: the kiln - a 1.05 x 0.6 m box - standing
    //  free in the room, and the bench along its south wall (the room is a locked store: seen through its door)
    (function () { var nbP = (S.parts || []).filter(function (p) { return p.id === 'nb1'; })[0], Wn = nbP && info.parts.nb1 && info.parts.nb1.W; if (!Wn) return;
      var y = 4.15, A = nbP.ang || 0, KS = hex('#9aa0a6'), KD = hex('#4a4f55'), BR = hex('#d8cbb2');
      function piece(lx, lz, y0, y1, w, d, col, mat, col7) { var p = Wn(lx, lz); FB.add(PRIMS.topSides, M4.trs(p[0], (y0 + y1) / 2, p[1], A, w, y1 - y0, d), col, mat); if (col7) cols.add(p[0], p[1], w / 2, d / 2, A, y0, y1, 7); stats.items++; }
      piece(-0.575, -127.9, y, y + 0.08, 0.95, 0.5, KD, MT.metal);                  // (its stand)
      piece(-0.575, -127.9, y + 0.08, y + 0.9, 1.05, 0.6, KS, MT.metal, true);       // the kiln: steel case
      piece(-0.575, -127.9, y + 0.9, y + 0.98, 1.0, 0.56, KD, MT.metal);             //  its lid
      piece(-0.08, -127.58, y + 0.55, y + 0.8, 0.22, 0.04, KD, MT.metal);            //  the controller on its front, with its readout
      piece(-0.08, -127.555, y + 0.7, y + 0.75, 0.14, 0.012, hex('#d23b2a'), MT.paint);
      piece(-0.575, -127.9, y + 0.98, y + 1.4, 0.12, 0.12, KS, MT.metal);           //  the vent flue
      piece(-0.625, -126.7, y + 0.86, y + 0.9, 3.65, 0.42, BR, MT.wood, true);        // the bench
      piece(-0.625, -126.7, y, y + 0.86, 3.6, 0.38, hex('#cfc8bb'), MT.paint);
    })();
    // Portora House's Ground and First Floors furnished exactly as their sheets draw them (data/ph_furn.js, tools/eis/ph_furn_extract.py):
    //  hexagonal tables with six chairs, round tables, desks and tables at their drawn size and turn, the chairs drawn at them, worktops
    //  in the kitchens, shelves in the library; computers only on the teacher's desk and, in the ICT rooms, on the desks round the walls
    (function () { var PF = BC.PH_FURN; if (!PF) return;
      function floorY(x, z, y) { var best = null, L = cols.near(x, z);
        for (var i = 0; i < L.length; i++) { var c = L[i]; if (c.kind !== 3 && c.kind !== 4) continue; if (c.y1 > y + 0.3 || c.y1 < y - 0.6) continue;
          var l = cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw && Math.abs(l[1]) <= c.hd && (best === null || c.y1 > best)) best = c.y1; }
        return best; }
      function blocked(x, z, y, r) { var L = cols.near(x, z);
        for (var i = 0; i < L.length; i++) { var c = L[i]; if (c.y1 <= y + 0.1 || c.y0 >= y + 1.2) continue; if (c.kind !== 1 && c.kind !== 2 && c.kind !== 5 && c.kind !== 7) continue;
          var l = cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw + r && Math.abs(l[1]) <= c.hd + r) return true; } return false; }
      function roomOf(x, z, y) { var best = '', bd = 1e9; (S.rooms || []).forEach(function (r) { if (Math.abs(r[2] - y) > 0.6) return; var b = r[4];
          if (b && (x < b[0] - 0.3 || x > b[2] + 0.3 || z < b[1] - 0.3 || z > b[3] + 0.3)) return; var d = Math.hypot(r[0] - x, r[1] - z); if (d < bd) { bd = d; best = r[3]; } });
        return bd < 9 ? best : ''; }
      var TOP = hex('#d8cfbd'), DESK = hex('#cdbb98'), SHELF = hex('#8a6d4b'), BOOKS = [hex('#7a3b33'), hex('#2f4f6f'), hex('#4c6b3c'), hex('#8c7a3f')], n0 = stats.items, ci = 0;
      function legs(x, z, y, h, a, w, d) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { var u = e[0] * (w / 2 - 0.06), v = e[1] * (d / 2 - 0.06);
        FB.add(PRIMS.sides, M4.trs(x + u * Math.cos(a) + v * Math.sin(a), y + (h - 0.04) / 2, z - u * Math.sin(a) + v * Math.cos(a), a, 0.04, h - 0.04, 0.04), LEG, MT.metal); }); }
      function seat(x, z, y, face) {   // a chair at (x,z) facing the direction 'face' (radians, as M4.trs turns)
        var col = CHAIRS[ci++ % 4], bxk = x - Math.cos(face) * 0.2, bzk = z + Math.sin(face) * 0.2;
        bx(x, z, y + 0.43, y + 0.47, face, 0.42, 0.42, col, MT.paint); bx(bxk, bzk, y + 0.47, y + 0.86, face, 0.03, 0.42, col, MT.paint);
        FB.add(PRIMS.sides, M4.trs(x, y + 0.215, z, face, 0.3, 0.43, 0.3), LEG, MT.metal); }
      var placed = [];
      Object.keys(PF).forEach(function (yk) { var Y = +yk;
        var items = PF[yk].slice().sort(function (p, q) { return (p[0] === 'c') - (q[0] === 'c'); });
        items.forEach(function (it) { var k = it[0], x = it[1], z = it[2];
          var y = floorY(x, z, Y); if (y === null) return; var rm = roomOf(x, z, Y);
          if (/\bWC\b|toilet|lift|stair|store|plant|clean/i.test(rm)) return;
          if (k === 'h' || k === 'r') { var R2 = it[3], hgt = 0.72; if (k === 'r' && R2 < 0.33) { if (blocked(x, z, y, 0.05)) return;   // (a stool or a pouffe)
              FB.add(P.cyl(14, 1, 1, true), M4.trs(x, y + 0.22, z, 0, R2 * 2, 0.44, R2 * 2), SOFA[ci++ % 3], MT.fabric || MT.paint); cols.add(x, z, R2 * 0.7, R2 * 0.7, 0, y, y + 0.44, 7); stats.items++; return; }
            if (blocked(x, z, y, 0.1)) return;
            FB.add(P.cyl(k === 'h' ? 6 : 20, 1, 1, true), M4.trs(x, y + hgt - 0.02, z, k === 'h' ? -it[5] : 0, R2 * 2, 0.04, R2 * 2), TOP, MT.wood);
            FB.add(P.cyl(8, 1, 1, false), M4.trs(x, y + (hgt - 0.04) / 2, z, 0, 0.08, hgt - 0.04, 0.08), LEG, MT.metal);
            FB.add(P.cyl(12, 1, 1, true), M4.trs(x, y + 0.01, z, 0, 0.5, 0.02, 0.5), LEG, MT.metal);
            cols.add(x, z, R2 * 0.72, R2 * 0.72, 0, y, y + hgt, 7); stats.items += 3; placed.push([x, z, Y, R2]);
            var nC = k === 'h' ? 6 : (R2 > 0.5 ? 4 : 3);
            for (var q = 0; q < nC; q++) { var t = (k === 'h' ? -it[5] + Math.PI / 6 : 0.4) + q * 2 * Math.PI / nC, d = R2 * (k === 'h' ? 0.866 : 1) + 0.28, sx = x + Math.cos(t) * d, sz = z - Math.sin(t) * d;
              if (!blocked(sx, sz, y, 0.05)) seat(sx, sz, y, t + Math.PI); }
            return; }
          var L = it[3], D = it[4], a = -it[5];   // (the sheet's turn: image angle, clockwise; the world's: anticlockwise from +x)
          if (k === 'c') { if (blocked(x, z, y, 0.02)) return; var nb = null, nd = 1.3;
              placed.forEach(function (p) { if (p[2] !== Y) return; var dd = Math.hypot(p[0] - x, p[1] - z) - (p[3] || 0); if (dd < nd) { nd = dd; nb = p; } });
              seat(x, z, y, nb ? Math.atan2(-(nb[1] - z), nb[0] - x) : a); return; }
          if (L < 0.3 || D < 0.12) return;
          var lib = /library/i.test(rm), kit = /kitchen|tea point|servery|cafe|dining/i.test(rm), ict = /\bict\b|careers|av\/ict|computer/i.test(rm);
          if (blocked(x, z, y, -0.05)) return;
          if (pieceInDoor(x, z, y, a, L, D)) return;   // (nothing stands in a doorway or across the swing of its door)
          if (lib && D < 0.6 && L > 0.8) {   // a bookcase
            bx(x, z, y, y + 1.9, a, L, D, SHELF, MT.wood); for (var sh = 0; sh < 5; sh++) bx(x, z, y + 0.12 + sh * 0.37, y + 0.36 + sh * 0.37, a, L - 0.08, D + 0.02, BOOKS[(sh + ci++) % 4], MT.paint);
            cols.add(x, z, L / 2, D / 2, a, y, y + 1.9, 7); placed.push([x, z, Y, 0]); return; }
          if (kit) { bx(x, z, y, y + 0.87, a, L, D, WHITE, MT.paint); bx(x, z, y + 0.87, y + 0.9, a, L + 0.02, D + 0.02, GREYT, MT.tile); cols.add(x, z, L / 2, D / 2, a, y, y + 0.9, 7); placed.push([x, z, Y, 0]); return; }
          // a desk or a table
          var hgt2 = 0.72; bx(x, z, y + hgt2 - 0.04, y + hgt2, a, L, D, D < 0.9 && L < 2 ? DESK : TOP, MT.wood); legs(x, z, y, hgt2, a, L, D);
          cols.add(x, z, Math.max(0.12, L / 2 - 0.05), Math.max(0.12, D / 2 - 0.05), a, y, y + hgt2, 7); placed.push([x, z, Y, Math.min(L, D) / 2]);
          if (ict && L >= 1.4 && D <= 0.9) for (var m = -L / 2 + 0.45; m <= L / 2 - 0.35; m += 0.85) {   // (computers along a run of desks in an ICT room)
            var mx = x + Math.cos(a) * m, mz = z - Math.sin(a) * m; bx(mx, mz, y + 0.8, y + 1.15, a, 0.52, 0.03, BLACK, MT.glass); bx(mx, mz, y + 0.72, y + 0.8, a, 0.06, 0.06, DARK, MT.metal); stats.items += 2; }
        });
      });
      stats.phFurn = stats.items - n0;
    })();
    // single pieces where the owner asked for them: [x, z, y, what]
    [[-45.04, -33.86, 4.15, 'copier']].forEach(function (q) {
      var x = q[0], z = q[1], y = q[2], best = null;   // (backed against the nearest wall)
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (v) { for (var t = 0.1; t < 3; t += 0.05) if (solid(x + v[0] * t, z + v[1] * t, y, false)) { if (!best || t < best.t) best = { t: t, v: v }; break; } });
      var v = best ? best.v : [0, -1], d = best ? Math.max(0, best.t - 0.36) : 0, cx = x + v[0] * d, cz = z + v[1] * d, a = Math.atan2(v[0], v[1]);
      // a floor-standing office copier: cabinet with paper drawers, the glass and lid on top, the control panel at the front, the finisher
      FB.add(PRIMS.topSides, M4.trs(cx, y + 0.45, cz, a, 1.05, 0.9, 0.68), hex('#e6e6e2'), MT.paint);
      for (var k = 0; k < 3; k++) FB.add(PRIMS.topSides, M4.trs(cx - v[0] * 0.345, y + 0.12 + k * 0.22, cz - v[1] * 0.345, a, 0.9, 0.012, 0.01), hex('#9aa0a6'), MT.metal);
      FB.add(PRIMS.topSides, M4.trs(cx, y + 1.0, cz, a, 1.0, 0.2, 0.62), hex('#d4d4cf'), MT.paint);
      FB.add(PRIMS.topSides, M4.trs(cx - v[0] * 0.25 + v[1] * 0.3, y + 1.12, cz - v[1] * 0.25 - v[0] * 0.3, a, 0.28, 0.05, 0.16), hex('#2a2d31'), MT.paint);
      FB.add(PRIMS.topSides, M4.trs(cx - v[0] * 0.26 + v[1] * 0.3, y + 1.15, cz - v[1] * 0.26 - v[0] * 0.3, a, 0.18, 0.01, 0.1), hex('#3a7bd5', 0.6), MT.paint);
      FB.add(PRIMS.topSides, M4.trs(cx - v[1] * 0.68, y + 0.55, cz + v[0] * 0.68, a, 0.32, 0.4, 0.5), hex('#cfcfca'), MT.paint);
      cols.add(cx, cz, 0.53, 0.34, a, y, y + 1.15, 7); stats.items++;
    });
    if (window.console) console.log('furnished rooms', stats.rooms, 'pieces', stats.items);
  };
})(window.BC = window.BC || {});
