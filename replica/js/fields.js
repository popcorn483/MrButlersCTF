/* The fields between Castle Lane and the river (v178), as the aerial photograph shows them: not lollipop trees on a lawn but
   hedgerows - thorn and hazel, untrimmed, two to three metres high - running under the lines of trees that bound the fields, with
   a field gate every so often; and in the woods along the river, undergrowth under the canopy. The hedge lines follow the traced
   trees (data/lane_trees.js, data/river_trees.js): a tree joins its neighbours within 8 m along a belt; nothing crosses Castle Lane,
   the towpath, the water, the castle, the pitches or the houses' plots. A hedge is solid; every 26 m of hedge has a 3.5 m gap. */
(function (BC) {
  'use strict';
  var M4 = BC.M4, P = BC.P;
  BC.buildFields = function (ctx) {
    var B = ctx.B, cols = ctx.cols, hex = ctx.hex, MT = ctx.MT, ground = ctx.groundAt, roadNear = ctx.roadNear, waterDist = ctx.waterDist, inFoot = ctx.inFoot;
    var LT = BC.LANE_TREES, RT = BC.RIVER_TREES; if (!LT) return;
    var SH = BC.FIELD_SHRUBS = [];   // (baked with the planting beds' shrubs: js/world.js)
    var GREEN = [hex('#4a6a2c'), hex('#567836'), hex('#5f7f35'), hex('#334a20'), hex('#3d5525')], THORN = hex('#5c6f3a'), BRIAR = hex('#56682f');
    function rnd(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
    var KEEP = ((BC.ESTATE_PADS || []).slice(1)).map(function (p) { return p[0]; });   // (the pitches' slabs, the pavilion, the houses' plots)
    function inPoly(x, z, Pq) { var ins = false; for (var i = 0, j = Pq.length - 1; i < Pq.length; j = i++) if ((Pq[i][1] > z) !== (Pq[j][1] > z) && x < (Pq[j][0] - Pq[i][0]) * (z - Pq[i][1]) / (Pq[j][1] - Pq[i][1]) + Pq[i][0]) ins = !ins; return ins; }
    var CS = BC.ESTATE_SITES && BC.ESTATE_SITES.castle;
    function ok(x, z) {
      var rd = roadNear(x, z); if (rd && rd[0] < rd[2].hw + 1.4) return false;
      if (waterDist(x, z) < 1.5) return false; if (inFoot(x, z)) return false;
      if (CS && Math.hypot(x - CS.x, z - CS.z) < 30) return false;
      for (var k = 0; k < KEEP.length; k++) if (inPoly(x, z, KEEP[k])) return false;
      return true; }
    // the belt trees: the lane's traced trees and the fields' belt infill; the river woods get undergrowth instead
    var T = LT.trees.map(function (t) { return [t[0], t[1], t[2]]; }).concat(RT ? RT.trees.filter(function (t) { return t[3] === 'f'; }).map(function (t) { return [t[0], t[1], t[2]]; }) : []);
    var G = {}, CSZ = 10; T.forEach(function (t, i) { var k = Math.floor(t[0] / CSZ) + ',' + Math.floor(t[1] / CSZ); (G[k] = G[k] || []).push(i); });
    var edges = [], seen = {};
    T.forEach(function (a, i) { var gx = Math.floor(a[0] / CSZ), gz = Math.floor(a[1] / CSZ), nb = [];
      for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) (G[(gx + dx) + ',' + (gz + dz)] || []).forEach(function (j) { if (j === i) return; var b = T[j], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > 1.2 && d < 8) nb.push([d, j]); });
      nb.sort(function (p, q) { return p[0] - q[0]; }).slice(0, 2).forEach(function (e) { var j = e[1], key = Math.min(i, j) + ',' + Math.max(i, j); if (seen[key]) return; seen[key] = 1; edges.push([i, j]); }); });
    // lay the hedge along each edge, a bush every 1.9 m (v181: fewer, fuller bushes - the load was slow with three every 1.3 m); a run is broken by a gate gap every 26 m of hedge laid
    var laid = 0, nB = 0;
    edges.forEach(function (e, ei) { var a = T[e[0]], b = T[e[1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / 1.9)), ry = Math.atan2(-dz, dx);
      // (the whole edge must be on open ground)
      for (var q = 0; q <= 4; q++) if (!ok(a[0] + dx * q / 4, a[1] + dz * q / 4)) return;
      for (var k = 0; k < n; k++) { laid += L / n; if (laid % 26 < 3.5) continue;   // (a gap: a field gate or a gap in the hedge)
        var t = (k + 0.5) / n, x = a[0] + dx * t, z = a[1] + dz * t, g = ground(x, z), sd = ei * 13 + k, ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
        var h = 2.0 + 1.0 * rnd(sd), w = 1.8 + 0.7 * rnd(sd + 3), l = L / n;
        // (a hedgerow's mass: bushes of leaf cards - the planting beds' shrubs, js/trees.js - two or three abreast at different
        //  heights, crowded along the line: its top ragged, its sides bulging)
        SH.push([x + nx * (rnd(sd + 1) - 0.5) * 0.6, g - 0.15, z + nz * (rnd(sd + 1) - 0.5) * 0.6, h / 1.1 * (0.95 + 0.25 * rnd(sd + 2))]);
        var sdS = k % 2 ? 1 : -1; SH.push([x + ux * (rnd(sd + 4) - 0.5) * l * 0.6 + sdS * nx * w * 0.32, g - 0.1, z + uz * (rnd(sd + 4) - 0.5) * l * 0.6 + sdS * nz * w * 0.32, 1.5 + 0.6 * rnd(sd + 5)]);
        var cx = x, cz = z;
        cols.add(cx, cz, l / 2, w * 0.4, ry, g - 0.5, g + h * 0.85, 6); nB++; } });
    // the river woods' undergrowth: holly, hazel and bramble under the canopy (not on the path, not in the water)
    var nU = 0;
    if (RT) RT.trees.forEach(function (t, i) { if (t[3] !== 'm') return;
      for (var k = 0; k < 3; k++) { var sd = 9000 + i * 7 + k, an = rnd(sd) * 6.283, r = 1.5 + rnd(sd + 1) * (t[2] * 0.9), x = t[0] + Math.cos(an) * r, z = t[1] + Math.sin(an) * r;
        var rd = roadNear(x, z); if (rd && rd[0] < rd[2].hw + 1.2) continue; if (waterDist(x, z) < 1.0) continue;
        var g = ground(x, z), h = 0.9 + rnd(sd + 2) * 1.4, w = 1.3 + rnd(sd + 3) * 1.4;
        SH.push([x, g - 0.1, z, 0.9 + rnd(sd + 2) * 1.0]); nU++; } });
    // (v181) reeds along the water's edge, from the boat club to the castle: clumps of tall blades - green, olive and last year's straw -
    //  wherever the bank meets the river, but not on the towpath, at the lock and the sluice, or at the boat club's pontoons
    var IDR = BC.M4.ident(), nR = 0, RMAT = MT.blade !== undefined ? MT.blade : MT.leaf, RC = [hex('#4f6b2a'), hex('#5e7431'), hex('#7a7a3c'), hex('#9b8c55'), hex('#41592a')];
    for (var zz = -620; zz < 80; zz += 1.1) for (var xx = 40; xx < 235; xx += 1.1) {
      var jx = xx + (rnd(zz * 3.1 + xx) - 0.5) * 0.9, jz = zz + (rnd(zz + xx * 2.7) - 0.5) * 0.9, wd = waterDist(jx, jz);
      if (wd < 0.15 || wd > 1.4) continue; if (jx > 70 && jx < 150 && jz > -640 && jz < -575) continue; if (jx > 115 && jz > 10) continue;
      var rq = roadNear(jx, jz); if (rq && rq[0] < rq[2].hw + 1.2) continue; if (inFoot(jx, jz)) continue; if (rnd(jx * 1.7 + jz) < 0.35) continue;
      var gy = ground(jx, jz); nR++;
      for (var bl = 0; bl < 9; bl++) { var sd2 = jx * 13.1 + jz * 7.3 + bl, a2 = rnd(sd2) * 6.283, rr2 = rnd(sd2 + 1) * 0.35, bx = jx + Math.cos(a2) * rr2, bz = jz + Math.sin(a2) * rr2, hh = 1.0 + rnd(sd2 + 2) * 0.9;
        var lean = 0.12 + rnd(sd2 + 3) * 0.25, la = rnd(sd2 + 4) * 6.283, tx = bx + Math.cos(la) * lean * hh, tz = bz + Math.sin(la) * lean * hh, w = 0.035, px = -Math.sin(a2) * w, pz = Math.cos(a2) * w, col = RC[Math.floor(rnd(sd2 + 5) * RC.length)];
        var A = [bx - px, gy - 0.05, bz - pz], Bq = [bx + px, gy - 0.05, bz + pz], Tp = [tx, gy + hh, tz], nn = [Math.cos(a2), 0.25, Math.sin(a2)];
        B.add({ p: [A, Bq, Tp, Bq, A, Tp], n: [nn, nn, nn, [-nn[0], 0.25, -nn[2]], [-nn[0], 0.25, -nn[2]], [-nn[0], 0.25, -nn[2]]] }, IDR, col, RMAT); } }
    if (window.console) console.log('fields: hedgerow bushes', nB, 'undergrowth', nU, 'hedge lines', edges.length, 'reed clumps', nR);
  };
})(window.BC = window.BC || {});
