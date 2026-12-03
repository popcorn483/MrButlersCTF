(function (Y, G, box) {
  // containment: from every room on storey Y, with every door shut, can you walk out of the building? A cell is walkable as in the
  // game (stand at Y, a step of 0.42 m, body radius 0.28 clear of walls/glass; furniture ignored). A walkable cell is OUTSIDE when no
  // floor of the building (any part, this storey or within 0.6 m of it), no stair and no lift lies under it.
  var Rp = BC.replica, W = Rp.W, C = W.cols, RAD = 0.28, S = BC.SCHOOL;
  var x0 = box[0], z0 = box[1], x1 = box[2], z1 = box[3], nx = Math.ceil((x1 - x0) / G), nz = Math.ceil((z1 - z0) / G);
  var IN = new Uint8Array(nx * nz);
  function fillRect(r, ang, val) { var ca = Math.cos(ang), sa = Math.sin(ang);
    for (var x = r[0]; x <= r[2]; x += G * 0.5) for (var z = r[1]; z <= r[3]; z += G * 0.5) { var X = x * ca + z * sa, Z = -x * sa + z * ca, i = Math.floor((X - x0) / G), j = Math.floor((Z - z0) / G); if (i >= 0 && j >= 0 && i < nx && j < nz) IN[j * nx + i] = val; } }
  S.parts.forEach(function (p) { var a = p.ang || 0; p.levels.forEach(function (L) { if (Math.abs(L.y - Y) > 0.6) return; (L.floor || []).forEach(function (r) { fillRect(r, a, 1); }); }); });
  (S.stairs || []).forEach(function (st) { if (!st.r || st.ext) return; if (Y < Math.min(st.y0, st.y1) - 0.6 || Y > Math.max(st.y0, st.y1) + 0.6) return; var p = S.parts.filter(function (q) { return q.id === st.part; })[0]; fillRect([st.r[0] - 0.3, st.r[1] - 0.3, st.r[2] + 0.3, st.r[3] + 0.3], p.ang || 0, 1); });
  // the doors (shut)
  var DOOR = new Uint8Array(nx * nz);
  (W.doors && W.doors.list || []).forEach(function (d) { if (Math.abs(d.y - Y) > 0.6) return; var ux = Math.cos(d.a), uz = -Math.sin(d.a), nxv = -uz, nzv = ux;
    for (var u = -d.len / 2 - 0.1; u <= d.len / 2 + 0.1; u += G * 0.4) for (var v = -0.45; v <= 0.45; v += G * 0.4) { var X = d.x + ux * u + nxv * v, Z = d.z + uz * u + nzv * v, i = Math.floor((X - x0) / G), j = Math.floor((Z - z0) / G); if (i >= 0 && j >= 0 && i < nx && j < nz) DOOR[j * nx + i] = 1; } });
  // the partitions and lifts count as doors
  var ST = new Uint8Array(nx * nz);   // 0 nothing to stand on, 1 blocked, 3 free
  for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
    var x = x0 + (i + 0.5) * G, z = z0 + (j + 0.5) * G, f = Rp.floorUnder(x, z, Y + 0.42, 0.05);
    if (f < Y - 0.6 || f > Y + 0.42) continue;
    var L = Rp.nearAll(x, z, RAD + 0.05), wall = false;
    for (var k = 0; k < L.length; k++) { var c = L[k]; if (c.y1 <= f + 0.42 || c.y0 >= f + 1.75) continue; if (c.kind === 3 || c.kind === 4 || c.kind === 5 || c.kind === 6 || c.kind === 7) continue;
      var l = C.local(c, x, z), qx = Math.max(-c.hw, Math.min(c.hw, l[0])), qz = Math.max(-c.hd, Math.min(c.hd, l[1]));
      if (Math.hypot(l[0] - qx, l[1] - qz) < RAD) { wall = true; break; } }
    ST[j * nx + i] = wall ? 1 : 3;
  }
  // (a floor stops at the face of its walls: a cell within 0.5 m of a floor counts as on it)
  var IN0 = IN.slice(); for (var it = 0; it < 2; it++) { var T2 = IN.slice(); for (var jj = 1; jj < nz - 1; jj++) for (var ii = 1; ii < nx - 1; ii++) { var kk = jj * nx + ii; if (!T2[kk] && (T2[kk - 1] || T2[kk + 1] || T2[kk - nx] || T2[kk + nx])) IN[kk] = 1; } }
  // far outside: more than 3 m from any floor
  var FAR = new Uint8Array(nx * nz), D = new Int16Array(nx * nz).fill(9999), qq = [];
  for (var k0 = 0; k0 < nx * nz; k0++) if (IN[k0]) { D[k0] = 0; qq.push(k0); }
  for (var h = 0; h < qq.length; h++) { var kq = qq[h], iq = kq % nx, jq = (kq - iq) / nx; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var a = iq + d[0], b = jq + d[1]; if (a < 0 || b < 0 || a >= nx || b >= nz) return; var m = b * nx + a; if (D[m] > D[kq] + 1) { D[m] = D[kq] + 1; qq.push(m); } }); }
  for (k0 = 0; k0 < nx * nz; k0++) FAR[k0] = D[k0] * G > 3 ? 1 : 0;
  var seedK = [], seeds = [];
  (S.rooms || []).forEach(function (r) { if (Math.abs(r[2] - Y) > 0.5) return; var i = Math.floor((r[0] - x0) / G), j = Math.floor((r[1] - z0) / G);
    var Rr = Math.ceil(1.0 / G), best = -1, bd = 1e9;
    for (var b = j - Rr; b <= j + Rr; b++) for (var a = i - Rr; a <= i + Rr; a++) { if (a < 0 || b < 0 || a >= nx || b >= nz) continue; var m = b * nx + a; if (ST[m] !== 3 || !IN0[m] || DOOR[m]) continue; var dd = (a - i) * (a - i) + (b - j) * (b - j); if (dd < bd) { bd = dd; best = m; } }
    if (best >= 0) { seedK.push(best); seeds.push(r[3]); } });
  var R, PAR, out = [], BLK = new Uint8Array(nx * nz);
  function bfs() { R = new Uint8Array(nx * nz); PAR = new Int32Array(nx * nz).fill(-1); var q = seedK.slice(); q.forEach(function (k) { R[k] = 1; });
    for (var h2 = 0; h2 < q.length; h2++) { var k = q[h2], i = k % nx, j = (k - i) / nx; if (FAR[k]) return k;
      for (var dd = 0; dd < 4; dd++) { var a = i + (dd === 0 ? 1 : dd === 1 ? -1 : 0), b = j + (dd === 2 ? 1 : dd === 3 ? -1 : 0); if (a < 0 || b < 0 || a >= nx || b >= nz) continue; var m = b * nx + a; if (R[m] || ST[m] !== 3 || DOOR[m] || BLK[m]) continue; R[m] = 1; PAR[m] = k; q.push(m); } }
    return -1; }
  // each way out in turn: the path back from far outside to a room; where it last leaves the floors is where it gets out. That spot is
  // blocked (1.5 m round) and the search is run again, until nothing gets out
  for (var guard = 0; guard < 60; guard++) { var f = bfs(); if (f < 0) break;
    var k = f, last = -1, chain = []; while (k >= 0) { chain.push(k); if (IN0[k]) { last = k; break; } k = PAR[k]; }
    if (last < 0) break; var i = last % nx, j = (last - i) / nx, X = x0 + (i + 0.5) * G, Z = z0 + (j + 0.5) * G;
    var path = chain.slice(-24).concat((function () { var a2 = [], k3 = PAR[last]; for (var t = 0; t < 16 && k3 >= 0; t++) { a2.push(k3); k3 = PAR[k3]; } return a2; })()).map(function (kk) { var ii = kk % nx, jj = (kk - ii) / nx; return [+(x0 + (ii + 0.5) * G).toFixed(2), +(z0 + (jj + 0.5) * G).toFixed(2)]; });
    out.push([+X.toFixed(2), +Z.toFixed(2), path]);
    var rb = Math.ceil(1.5 / G); for (var b = j - rb; b <= j + rb; b++) for (var a = i - rb; a <= i + rb; a++) if (a >= 0 && b >= 0 && a < nx && b < nz) BLK[b * nx + a] = 1; }
  bfs();
  // (and every reached piece off the floors - an enclosed outside space such as a stepped landscape, or a part of the building with
  //  no floor drawn - is entered somewhere: found the same way)
  var entries = [];
  for (var guard2 = 0; guard2 < 40; guard2++) { var hit = -1;
    for (var k5 = 0; k5 < nx * nz; k5++) if (R[k5] && !IN[k5]) { var i5 = k5 % nx, j5 = (k5 - i5) / nx, cnt = 0;
      for (var b5 = j5 - 2; b5 <= j5 + 2; b5++) for (var a5 = i5 - 2; a5 <= i5 + 2; a5++) if (a5 >= 0 && b5 >= 0 && a5 < nx && b5 < nz && R[b5 * nx + a5] && !IN[b5 * nx + a5]) cnt++;
      if (cnt >= 20) { hit = k5; break; } }
    if (hit < 0) break;
    var k6 = hit, last6 = -1, chain6 = []; while (k6 >= 0) { chain6.push(k6); if (IN0[k6]) { last6 = k6; break; } k6 = PAR[k6]; }
    if (last6 < 0) break; var i6 = last6 % nx, j6 = (last6 - i6) / nx;
    entries.push([+(x0 + (i6 + 0.5) * G).toFixed(2), +(z0 + (j6 + 0.5) * G).toFixed(2), chain6.slice(-24).map(function (kk) { var ii = kk % nx, jj = (kk - ii) / nx; return [+(x0 + (ii + 0.5) * G).toFixed(2), +(z0 + (jj + 0.5) * G).toFixed(2)]; })]);
    var rb6 = Math.ceil(1.5 / G); for (var b6 = j6 - rb6; b6 <= j6 + rb6; b6++) for (var a6 = i6 - rb6; a6 <= i6 + rb6; a6++) if (a6 >= 0 && b6 >= 0 && a6 < nx && b6 < nz) BLK[b6 * nx + a6] = 1;
    bfs(); }
  // reached cells off the floors that do not lead far outside: parts of the building with no floor drawn
  var CMP = new Int32Array(nx * nz).fill(-1), pockets = [];
  for (var k0 = 0; k0 < nx * nz; k0++) { if (!R[k0] || IN[k0] || CMP[k0] >= 0) continue; var st = [k0], n = 0, sx = 0, sz = 0; CMP[k0] = 1;
    while (st.length) { var kc = st.pop(), ic = kc % nx, jc = (kc - ic) / nx; n++; sx += ic; sz += jc;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var a = ic + d[0], b = jc + d[1]; if (a < 0 || b < 0 || a >= nx || b >= nz) return; var m = b * nx + a; if (!R[m] || IN[m] || CMP[m] >= 0) return; CMP[m] = 1; st.push(m); }); }
    if (n * G * G > 0.5) pockets.push([+(x0 + (sx / n + 0.5) * G).toFixed(1), +(z0 + (sz / n + 0.5) * G).toFixed(1), +(n * G * G).toFixed(1)]); }
  var cv = document.createElement('canvas'); cv.width = nx; cv.height = nz; var g = cv.getContext('2d'), im = g.createImageData(nx, nz);
  for (var j2 = 0; j2 < nz; j2++) for (var i2 = 0; i2 < nx; i2++) { var k2 = j2 * nx + i2, p2 = k2 * 4, s = ST[k2], col;
    if (DOOR[k2]) col = [40, 160, 40]; else if (s === 0) col = IN[k2] ? [235, 225, 200] : [255, 255, 255]; else if (s === 1) col = [60, 60, 70]; else col = BLK[k2] ? [230, 40, 40] : R[k2] ? (IN[k2] ? [140, 200, 140] : [250, 170, 40]) : (IN[k2] ? [200, 200, 230] : [245, 245, 245]);
    im.data[p2] = col[0]; im.data[p2 + 1] = col[1]; im.data[p2 + 2] = col[2]; im.data[p2 + 3] = 255; }
  g.putImageData(im, 0, 0);
  return { seeds: seeds.length, exits: out, entries: entries, pockets: pockets, png: cv.toDataURL() };
})
