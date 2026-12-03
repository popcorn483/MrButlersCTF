(function (Y, G, box) {
  // the walkable grid at storey Y (cells a body of radius 0.28 fits in, standing on the floor) with every door shut: '1' free, '0' not
  var Rp = BC.replica, W = Rp.W, C = W.cols, RAD = 0.28;
  var x0 = box[0], z0 = box[1], x1 = box[2], z1 = box[3], nx = Math.ceil((x1 - x0) / G), nz = Math.ceil((z1 - z0) / G);
  var DOOR = new Uint8Array(nx * nz);
  (W.doors && W.doors.list || []).forEach(function (d) { if (Math.abs(d.y - Y) > 0.6) return; var ux = Math.cos(d.a), uz = -Math.sin(d.a), nxv = -uz, nzv = ux;
    for (var u = -d.len / 2 - 0.1; u <= d.len / 2 + 0.1; u += G * 0.4) for (var v = -0.45; v <= 0.45; v += G * 0.4) { var X = d.x + ux * u + nxv * v, Z = d.z + uz * u + nzv * v, i = Math.floor((X - x0) / G), j = Math.floor((Z - z0) / G); if (i >= 0 && j >= 0 && i < nx && j < nz) DOOR[j * nx + i] = 1; } });
  var s = [];
  for (var j = 0; j < nz; j++) { var row = '';
    for (var i = 0; i < nx; i++) {
      if (DOOR[j * nx + i]) { row += '0'; continue; }
      var x = x0 + (i + 0.5) * G, z = z0 + (j + 0.5) * G, f = Rp.floorUnder(x, z, Y + 0.42, 0.05);
      if (f < Y - 0.6 || f > Y + 0.42) { row += '0'; continue; }
      var L = Rp.nearAll(x, z, RAD + 0.05), wall = false;
      for (var k = 0; k < L.length; k++) { var c = L[k]; if (c.y1 <= f + 0.42 || c.y0 >= f + 1.75) continue; if (c.kind === 3 || c.kind === 4 || c.kind === 5 || c.kind === 6 || c.kind === 7) continue;
        var l = C.local(c, x, z), qx = Math.max(-c.hw, Math.min(c.hw, l[0])), qz = Math.max(-c.hd, Math.min(c.hd, l[1]));
        if (Math.hypot(l[0] - qx, l[1] - qz) < RAD) { wall = true; break; } }
      row += wall ? '0' : '1'; }
    s.push(row); }
  return { nx: nx, nz: nz, rows: s };
})
