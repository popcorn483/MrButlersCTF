(function () {
  // walk every flight of stairs up and back down with the game's own physics (push-out from colliders, step up 0.42 m, drop to the floor)
  var S = BC.SCHOOL, Rp = BC.replica, C = Rp.W.cols, RAD = 0.28, STEP = 0.42, HEIGHT = 1.75, out = [];
  var ang = {}; S.parts.forEach(function (p) { ang[p.id] = p.ang || 0; });
  function Wd(pid, x, z) { var a = ang[pid], ca = Math.cos(a), sa = Math.sin(a); return [x * ca + z * sa, -x * sa + z * ca]; }
  function blockers(p) { var L = Rp.nearAll(p.x, p.z, RAD + 0.1), r = [];
    L.forEach(function (c) { if (c.y1 <= p.y + STEP || c.y0 >= p.y + HEIGHT) return; var l = C.local(c, p.x, p.z), qx = Math.max(-c.hw, Math.min(c.hw, l[0])), qz = Math.max(-c.hd, Math.min(c.hd, l[1]));
      if (Math.hypot(l[0] - qx, l[1] - qz) < (c.kind === 7 ? 0.2 : RAD) + 0.03) r.push([c.kind, +c.cx.toFixed(2), +c.cz.toFixed(2), +(2 * c.hw).toFixed(2), +(2 * c.hd).toFixed(2), +c.y0.toFixed(2), +c.y1.toFixed(2), c.tag || c.src || '']); });
    return r; }
  function walk(pts, y0) {
    var p = { x: pts[0][0], z: pts[0][1], y: y0 }; p.y = Rp.floorUnder(p.x, p.z, y0 + 0.05, RAD);
    for (var k = 1; k < pts.length; k++) { var tx = pts[k][0], tz = pts[k][1], best = 1e9, stall = 0;
      for (var it = 0; it < 4000; it++) { var dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < 0.08) break;
        var s = Math.min(0.06, d); p.x += dx / d * s; p.z += dz / d * s; Rp.pushOut(p);
        var g = Rp.floorUnder(p.x, p.z, p.y, RAD); if (g <= p.y + 0.62) p.y = g;
        var d2 = Math.hypot(tx - p.x, tz - p.z); if (d2 < best - 0.01) { best = d2; stall = 0; } else if (++stall > 40) return { stuck: [+p.x.toFixed(2), +p.z.toFixed(2), +p.y.toFixed(2)], leg: k, by: blockers(p) }; } }
    return { end: [+p.x.toFixed(2), +p.z.toFixed(2), +p.y.toFixed(2)] }; }
  S.stairs.forEach(function (st, i) { if (st.type === 'flat' || !st.r) return; var r = st.r, xa = r[0], za = r[1], xb = r[2], zb = r[3], d = st.side, along = (d === 'W' || d === 'E'), Lr = along ? xb - xa : zb - za, Wdt = along ? zb - za : xb - xa;
    var P2 = function (u, v) { var q; if (d === 'W') q = [xa + u, za + v]; else if (d === 'E') q = [xb - u, za + v]; else if (d === 'N') q = [xa + v, za + u]; else q = [xa + v, zb - u]; return Wd(st.part, q[0], q[1]); };
    var up;
    if (st.type === 'straight') up = [P2(-0.6, Wdt / 2), P2(Lr + 0.6, Wdt / 2)];
    else if (st.type === 'switch') { var va = st.fa ? (st.fa[0] + st.fa[1]) / 2 : Wdt / 4, vb = st.fb ? (st.fb[0] + st.fb[1]) / 2 : Wdt * 3 / 4, ul = Lr - (st.land ? st.land / 2 : 0.6);
      up = [P2(-0.6, va), P2(ul, va), P2(ul, vb), P2(-0.6, vb)]; }
    else return;
    var a = walk(up, st.y0), b = walk(up.slice().reverse(), st.y1);
    out.push({ i: i, part: st.part, y0: st.y0, y1: st.y1, up: a, down: b, okUp: !!a.end && Math.abs(a.end[2] - st.y1) < 0.3, okDown: !!b.end && Math.abs(b.end[2] - st.y0) < 0.3 }); });
  return out;
})()
