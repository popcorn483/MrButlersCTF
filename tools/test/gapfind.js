(function (Y, G, box, pairs) {
  // for each pair of rooms that share space with every door shut: the way from one to the other, and its narrowest point (the gap)
  var Rp = BC.replica, W = Rp.W, C = W.cols, RAD = 0.28, S = BC.SCHOOL;
  var x0 = box[0], z0 = box[1], x1 = box[2], z1 = box[3], nx = Math.ceil((x1 - x0) / G), nz = Math.ceil((z1 - z0) / G);
  var DOOR = new Uint8Array(nx * nz);
  (W.doors && W.doors.list || []).forEach(function (d) { if (Math.abs(d.y - Y) > 0.6) return; var ux = Math.cos(d.a), uz = -Math.sin(d.a), nxv = -uz, nzv = ux;
    for (var u = -d.len / 2 - 0.1; u <= d.len / 2 + 0.1; u += G * 0.4) for (var v = -0.45; v <= 0.45; v += G * 0.4) { var X = d.x + ux * u + nxv * v, Z = d.z + uz * u + nzv * v, i = Math.floor((X - x0) / G), j = Math.floor((Z - z0) / G); if (i >= 0 && j >= 0 && i < nx && j < nz) DOOR[j * nx + i] = 1; } });
  var ST = new Uint8Array(nx * nz);
  for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
    var x = x0 + (i + 0.5) * G, z = z0 + (j + 0.5) * G, f = Rp.floorUnder(x, z, Y + 0.42, 0.05);
    if (f < Y - 0.6 || f > Y + 0.42) continue;
    var L = Rp.nearAll(x, z, RAD + 0.05), wall = false;
    for (var k = 0; k < L.length; k++) { var c = L[k]; if (c.y1 <= f + 0.42 || c.y0 >= f + 1.75) continue; if (c.kind === 3 || c.kind === 4 || c.kind === 5 || c.kind === 6 || c.kind === 7) continue;
      var l = C.local(c, x, z), qx = Math.max(-c.hw, Math.min(c.hw, l[0])), qz = Math.max(-c.hd, Math.min(c.hd, l[1]));
      if (Math.hypot(l[0] - qx, l[1] - qz) < RAD) { wall = true; break; } }
    ST[j * nx + i] = wall ? 1 : 3;
  }
  function seedOf(x, z) { var i = Math.floor((x - x0) / G), j = Math.floor((z - z0) / G), Rr = Math.ceil(1.0 / G), best = -1, bd = 1e9;
    for (var b = j - Rr; b <= j + Rr; b++) for (var a = i - Rr; a <= i + Rr; a++) { if (a < 0 || b < 0 || a >= nx || b >= nz) continue; var m = b * nx + a; if (ST[m] !== 3 || DOOR[m]) continue; var dd = (a - i) * (a - i) + (b - j) * (b - j); if (dd < bd) { bd = dd; best = m; } }
    return best; }
  // the free width across a cell (the shorter of the runs along x and along z): small in a gap in a wall line
  function width(k) { var i = k % nx, j = (k - i) / nx, wx = 1, wz = 1, a;
    for (a = 1; a < 40; a++) { var m = j * nx + i + a; if (i + a >= nx || ST[m] !== 3 || DOOR[m]) break; wx++; } for (a = 1; a < 40; a++) { var m2 = j * nx + i - a; if (i - a < 0 || ST[m2] !== 3 || DOOR[m2]) break; wx++; }
    for (a = 1; a < 40; a++) { var m3 = (j + a) * nx + i; if (j + a >= nz || ST[m3] !== 3 || DOOR[m3]) break; wz++; } for (a = 1; a < 40; a++) { var m4 = (j - a) * nx + i; if (j - a < 0 || ST[m4] !== 3 || DOOR[m4]) break; wz++; }
    return wx <= wz ? [wx * G, 'x'] : [wz * G, 'z']; }
  var out = [];
  pairs.forEach(function (pr) {
    var a = seedOf(pr[0], pr[1]), b = seedOf(pr[2], pr[3]); if (a < 0 || b < 0) { out.push({ pair: pr, err: 'seed' }); return; }
    var PAR = new Int32Array(nx * nz).fill(-2), q = [a]; PAR[a] = -1;
    for (var h = 0; h < q.length && PAR[b] === -2; h++) { var k = q[h], i = k % nx, j = (k - i) / nx;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var aa = i + d[0], bb = j + d[1]; if (aa < 0 || bb < 0 || aa >= nx || bb >= nz) return; var m = bb * nx + aa; if (PAR[m] !== -2 || ST[m] !== 3 || DOOR[m]) return; PAR[m] = k; q.push(m); }); }
    if (PAR[b] === -2) { out.push({ pair: pr, err: 'apart' }); return; }
    var path = [], k2 = b; while (k2 >= 0) { path.push(k2); k2 = PAR[k2]; }
    var best = null; path.forEach(function (kk) { var w = width(kk); if (!best || w[0] < best.w) best = { k: kk, w: w[0], ax: w[1] }; });
    var bi = best.k % nx, bj = (best.k - bi) / nx;
    out.push({ pair: pr, gap: [+(x0 + (bi + 0.5) * G).toFixed(2), +(z0 + (bj + 0.5) * G).toFixed(2)], width: +best.w.toFixed(2), across: best.ax,
      path: path.filter(function (_, i) { return i % 2 === 0; }).map(function (kk) { var ii = kk % nx, jj = (kk - ii) / nx; return [+(x0 + (ii + 0.5) * G).toFixed(2), +(z0 + (jj + 0.5) * G).toFixed(2)]; }) });
  });
  return out;
})
