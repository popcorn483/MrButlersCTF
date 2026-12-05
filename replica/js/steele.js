/* The Steele Hall's interior (v169): the mid-Victorian assembly hall (John McCurdy, c.1859-65), listed Grade B1 "for its rare and
   innovatory roof structure" - a wooden roof on arched braces, "possibly a true wagon roof", of early vertically laminated
   timber, left in its natural wood; nine bays long. Here, from the listing and the architects' sheets (the hall double height, the
   gallery across its north end at Level 01, the stage at its south end): the laminated arched braces springing from posts on the
   side walls - where the upper sheet draws them - up into a boarded barrel vault, the gallery's panelled front, the stage with its
   curtains, a panelled dado and the honour boards. */
(function (BC) {
  'use strict';
  var M4 = BC.M4, P = BC.P;
  BC.buildSteele = function (ctx) {
    var B = ctx.B, cols = ctx.cols, hex = ctx.hex, MT = ctx.MT, PR = ctx.PRIMS;
    var XW = -59.55, XE = -50.85, CX = (XW + XE) / 2, HW = (XE - XW) / 2, YS = 9.2, RISE = 4.6, Z0 = -35.05, Z1 = -8.95;
    var OAK = hex('#7a4a26'), PINE = hex('#b88a55'), PLASTER = hex('#e9e2d3'), PANEL = hex('#8a5a33'), RED = hex('#7d1622'), BOARD = hex('#3d2414'), GOLD = hex('#c9a646');
    function arcPt(t) { var a = Math.PI * t; return [CX - HW * Math.cos(a), YS + RISE * Math.sin(a)]; }   // (t 0..1 west to east, an ellipse)
    function bx(x, y, z, sx, sy, sz, ry, col, mat) { B.add(PR.topSides || P.box(), M4.trs(x, y, z, ry || 0, sx, sy, sz), col, mat); }
    function seg(x0, y0, x1, y1, z, w, d, col, mat) {   // a straight piece from (x0,y0) to (x1,y1) in the x-y plane at z: w along z, d across
      var L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
      B.add(P.box(), M4.trs((x0 + x1) / 2, (y0 + y1) / 2, z, 0, L + 0.02, d, w, 0, a), col, mat); }
    // where the posts stand (the upper sheet's posts on the side walls), and a brace against each gable
    var RIBS = [-34.85, -31.5, -27.5, -24.0, -20.9, -16.7, -13.0, -9.15], N = 18;
    RIBS.forEach(function (z, k) {
      var w = (k === 0 || k === RIBS.length - 1) ? 0.16 : 0.24;
      // the laminated arch: a deep curved rib (the brace) under the vault, its laminations shown by a lighter edge line
      for (var i = 0; i < N; i++) { var a = arcPt(i / N), b = arcPt((i + 1) / N), ia = (i + 0.5) / N * Math.PI, nx = Math.cos(ia) * HW / Math.hypot(HW, RISE), ny = -Math.sin(ia);
        seg(a[0] + nx * 0.17, a[1] + ny * 0.17, b[0] + nx * 0.17, b[1] + ny * 0.17, z, w, 0.36, OAK, MT.wood);
        seg(a[0] + nx * 0.36, a[1] + ny * 0.36, b[0] + nx * 0.36, b[1] + ny * 0.36, z, w + 0.01, 0.03, PINE, MT.wood); }
      // its post down the wall to a stone corbel at the gallery's height, and the corbel
      [[XW + 0.12, 1], [XE - 0.12, -1]].forEach(function (e) { bx(e[0], (4.7 + YS) / 2, z, 0.24, YS - 4.7, w, 0, OAK, MT.wood);
        bx(e[0] - e[1] * 0.02, 4.55, z, 0.34, 0.3, w + 0.12, 0, hex('#cfc8b8'), MT.ashlar); });
    });
    // the boarding of the barrel vault over the ribs, run the length of the hall, and two purlins each side
    for (var i = 0; i < 24; i++) { var a = arcPt(i / 24), b = arcPt((i + 1) / 24), L = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]);
      B.add(P.box(), M4.trs((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Z0 + Z1) / 2, 0, L + 0.03, 0.05, Z1 - Z0, 0, an), i % 2 ? PINE : hex('#b08350'), MT.wood); }
    [0.18, 0.36, 0.64, 0.82].forEach(function (t) { var p = arcPt(t); bx(p[0], p[1] - 0.12, (Z0 + Z1) / 2, 0.18, 0.2, Z1 - Z0, 0, OAK, MT.wood); });
    bx(CX, YS + RISE - 0.12, (Z0 + Z1) / 2, 0.24, 0.2, Z1 - Z0, 0, OAK, MT.wood);   // (the ridge piece)
    // the gables above the walls' tops, plastered up to the vault, and the wall plates the vault springs from
    [Z0 - 0.12, Z1 + 0.12].forEach(function (z) { for (var y = 11.35; y < YS + RISE; y += 0.2) { var f = (y + 0.1 - YS) / RISE, hw = HW * Math.sqrt(Math.max(0, 1 - f * f)); if (hw > 0.05) bx(CX, y + 0.1, z, hw * 2 + 0.2, 0.21, 0.2, 0, PLASTER, MT.plaster); } });
    [XW, XE].forEach(function (x) { bx(x, YS - 0.1, (Z0 + Z1) / 2, 0.3, 0.2, Z1 - Z0, 0, OAK, MT.wood); });
    // the gallery's front: a panelled timber balustrade along its edge, its handrail, solid to walk into
    var GZ = -27.55;
    bx(CX, 4.15 + 0.55, GZ, XE - XW, 1.1, 0.08, 0, PANEL, MT.wood); bx(CX, 4.15 + 1.12, GZ, XE - XW + 0.1, 0.08, 0.16, 0, OAK, MT.wood);
    for (var q = 0; q < 9; q++) bx(XW + (q + 0.5) * (XE - XW) / 9, 4.15 + 0.55, GZ + 0.05, (XE - XW) / 9 - 0.12, 0.8, 0.02, 0, hex('#9a6a3e'), MT.wood);
    bx(CX, 4.15 - 0.15, GZ, XE - XW, 0.3, 0.16, 0, OAK, MT.wood);   // (the gallery's edge beam)
    var gc = cols.add(CX, GZ, (XE - XW) / 2, 0.08, 0, 4.15, 4.15 + 1.15, 8);
    // the gallery's benches, in rows
    for (var r = 0; r < 4; r++) { var bz = -28.6 - r * 1.0; bx(CX, 4.15 + 0.22, bz, XE - XW - 1.6, 0.06, 0.4, 0, OAK, MT.wood); bx(CX, 4.15 + 0.5, bz - 0.2, XE - XW - 1.6, 0.5, 0.05, 0, OAK, MT.wood);
      cols.add(CX, bz, (XE - XW - 1.6) / 2, 0.22, 0, 4.15, 4.15 + 0.45, 7); }
    // the stage across the south end: its platform, front, steps up at the middle, curtains at the back and sides
    var SZ = -13.6, SH = 0.8, SX0 = -59.7, SX1 = -50.7;
    bx((SX0 + SX1) / 2, SH / 2, (SZ + Z1) / 2, SX1 - SX0, SH, Z1 - SZ, 0, hex('#5a3a22'), MT.wood);
    bx((SX0 + SX1) / 2, SH + 0.01, (SZ + Z1) / 2, SX1 - SX0, 0.02, Z1 - SZ, 0, hex('#2d2b2a'), MT.paint);
    cols.add((SX0 + SX1) / 2, (SZ + Z1) / 2, (SX1 - SX0) / 2, (Z1 - SZ) / 2, 0, 0, SH, 3);
    [[1, 0.27], [2, 0.54]].forEach(function (st) { var zz = SZ - (3 - st[0]) * 0.3 - 0.15; bx(-55.4, st[1] / 2, zz, 1.6, st[1], 0.3 + (2 - st[0]) * 0.3, 0, hex('#5a3a22'), MT.wood);
      cols.add(-55.4, zz, 0.8, 0.15 + (2 - st[0]) * 0.15, 0, 0, st[1], 4); });
    for (var c = 0; c < 18; c++) { var cxp = SX0 + 0.25 + c * (SX1 - SX0 - 0.5) / 17; bx(cxp, SH + 2.6, -9.5 + (c % 2) * 0.06, 0.5, 5.2, 0.12, 0, RED, MT.paint); }
    [SX0 + 0.6, SX1 - 0.6].forEach(function (x) { bx(x, SH + 2.6, SZ + 0.4, 1.0, 5.2, 0.2, 0, RED, MT.paint); });
    bx((SX0 + SX1) / 2, SH + 5.3, SZ + 0.3, SX1 - SX0, 0.6, 0.2, 0, RED, MT.paint);   // (the pelmet)
    // a panelled dado round the hall, and the honour boards (names painted in gold) between the windows
    [[XW + 0.04, 1], [XE - 0.04, -1]].forEach(function (e) { for (var zz = -26.9; zz < SZ - 0.4; zz += 1.2) { bx(e[0], 0.6, zz + 0.6, 0.03, 1.2, 1.15, 0, PANEL, MT.wood); }
      bx(e[0] + e[1] * 0.02, 1.22, (-26.9 + SZ) / 2, 0.06, 0.06, SZ + 26.9, 0, OAK, MT.wood);
      [-24.6, -18.6].forEach(function (zb) { bx(e[0] + e[1] * 0.02, 2.9, zb, 0.04, 1.9, 1.5, 0, BOARD, MT.wood);
        for (var ln = 0; ln < 8; ln++) bx(e[0] + e[1] * 0.045, 3.6 - ln * 0.19, zb, 0.005, 0.05, 1.1 - (ln % 3) * 0.15, 0, GOLD, MT.paint);
        bx(e[0] + e[1] * 0.045, 3.75, zb, 0.005, 0.1, 1.3, 0, GOLD, MT.paint); }); });
  };
  // roller-shutter doors where the sheets draw them (the levels' 'shutters': [x0, z0, x1, z1] in the part's frame), shut: a ribbed
  //  steel curtain the height of the opening with its box over it, solid
  BC.buildShutters = function (ctx) {
    var B = ctx.B, cols = ctx.cols, hex = ctx.hex, MT = ctx.MT, S = ctx.S, info = ctx.info, STEEL = hex('#8e979f'), RIB = hex('#79828a'), BOX = hex('#5f666d');
    (S.parts || []).forEach(function (p) { var W = info.parts[p.id] && info.parts[p.id].W; if (!W) return; var ang = p.ang || 0;
      p.levels.forEach(function (L) { (L.shutters || []).forEach(function (r) {
        var alongZ = (r[3] - r[1]) > (r[2] - r[0]), len = alongZ ? r[3] - r[1] : r[2] - r[0], c = W((r[0] + r[2]) / 2, (r[1] + r[3]) / 2), ry = ang + (alongZ ? Math.PI / 2 : 0), y0 = L.y, H = Math.min(3.6, (L.h || 4.15) - 0.35);
        B.add(P.box(), M4.trs(c[0], y0 + H / 2, c[1], ry, len, H, 0.06), STEEL, MT.metal);
        for (var k = 0; k < H / 0.12; k++) B.add(P.box(), M4.trs(c[0], y0 + 0.06 + k * 0.12, c[1], ry, len, 0.03, 0.1), RIB, MT.metal);
        B.add(P.box(), M4.trs(c[0], y0 + H + 0.2, c[1], ry, len + 0.2, 0.4, 0.4), BOX, MT.metal);
        B.add(P.box(), M4.trs(c[0], y0 + ((L.h || 4.15) + H + 0.4) / 2, c[1], ry, len, (L.h || 4.15) - H - 0.4, 0.3), hex('#2b2b2e'), MT.brick);   // (the wall over the opening)
        cols.add(c[0], c[1], len / 2, 0.08, ry, y0, y0 + (L.h || 4.15), 1); }); }); });
  };
})(window.BC = window.BC || {});
