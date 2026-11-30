/* Byte City — realistic people for sport: rugby players, coaches and rowers.
   Real proportions (about 1.8 m tall), smooth tapered limbs, kit (hooped jerseys, shorts, socks, boots, rowing unisuits),
   faces and hair. A joint rig is posed per activity: running / standing / carrying the ball / kicking / sitting in a boat.
   Also builds a proper rowing-shell hull (a lofted mesh: fine pointed bow and stern, U-section, flat deck). */
(function () {
  'use strict';
  var M4 = BC.M4, P = BC.P, MS = null;

  function hullPrim() {   // unit hull: length 1 along z (bow at +0.5), beam 1, gunwale at y=+0.5 of a unit height (scaled when drawn)
    var p = new (function () { this.p = []; this.n = []; })(), NZ = 48, NA = 14, rows = [];
    function prof(z) { var t = Math.min(1, Math.abs(z) * 2); return Math.pow(Math.max(0, 1 - Math.pow(t, 2.3)), 0.55); }
    for (var i = 0; i <= NZ; i++) {
      var z = -0.5 + i / NZ, w = prof(z) * 0.5, dpt = 0.12 + 0.88 * Math.pow(prof(z), 0.5), row = [];
      for (var k = 0; k <= NA; k++) { var a = -Math.PI / 2 + k / NA * Math.PI, x = Math.sin(a) * w, y = 0.5 - (1 - Math.cos(a) * 0) * 0 - Math.cos(a) * dpt;
        row.push([[x, y, z], [Math.sin(a), -Math.cos(a) * 0.9, 0]]); }
      rows.push(row);
    }
    function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
    for (i = 0; i < NZ; i++) for (var k2 = 0; k2 < NA; k2++) {
      var a0 = rows[i][k2], a1 = rows[i][k2 + 1], b0 = rows[i + 1][k2], b1 = rows[i + 1][k2 + 1];
      p.p.push(a0[0], b0[0], b1[0], a0[0], b1[0], a1[0]); p.n.push(nrm(a0[1]), nrm(b0[1]), nrm(b1[1]), nrm(a0[1]), nrm(b1[1]), nrm(a1[1]));
    }
    for (i = 0; i < NZ; i++) {   // deck (top), y = 0.5
      var l0 = rows[i][0][0], r0 = rows[i][NA][0], l1 = rows[i + 1][0][0], r1 = rows[i + 1][NA][0], up = [0, 1, 0];
      p.p.push(l0, r1, r0, l0, l1, r1); p.n.push(up, up, up, up, up, up);
    }
    return p;
  }
  function init(R) {
    if (MS && MS.R === R) return MS;
    var b = new BC.Builder(); b.add(hullPrim(), M4.ident(), [1, 1, 1, 0], 0);
    MS = { R: R, sph: R.prim('h_sph', P.sphere(20)), limb: R.prim('h_limb', P.cyl(14, 0.8, 1, false)), cyl: R.prim('h_cyl', P.cyl(12, 1, 1, true)), box: R.meshCache.box, hull: R.upload(b) };
    return MS;
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function len(a) { return Math.hypot(a[0], a[1], a[2]); }
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  // limb from p (radius r) to q (radius 0.8 r), drawn in frame W0
  function limb(R, W0, p, q, r, col, mesh, mat) {
    var d = sub(q, p), L = len(d) || 1e-4, m = M4.trs((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, Math.atan2(d[0], d[2]), r * 2, L, r * 2, Math.atan2(Math.hypot(d[0], d[2]), d[1]));
    R.draw(mesh || MS.limb, W0 ? M4.mul(W0, m) : m, col, 0, mat || 0);
  }
  function ball(R, W0, c, sx, sy, sz, col, ry, rx, mat) { var m = M4.trs(c[0], c[1], c[2], ry || 0, sx, sy, sz, rx || 0); R.draw(MS.sph, W0 ? M4.mul(W0, m) : m, col, 0, mat || 0); }
  // two-bone IK: the middle joint between a and c, bending towards pole
  function ik(a, c, l1, l2, pole) {
    var d = sub(c, a), D = Math.min(len(d), l1 + l2 - 1e-3), u = mul(d, 1 / (len(d) || 1));
    var x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    var pp = sub(pole, mul(u, pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2])), pl = len(pp) || 1;
    return add(add(a, mul(u, x)), mul(pp, h / pl));
  }

  // ---------- the body, from joint positions ----------
  // j: { f: facing yaw, lean, pelvis, neck, head, sh:[L,R], el:[L,R], ha:[L,R], hip:[L,R], kn:[L,R], an:[L,R] } (positions in W0's frame)
  // kit: { skin, hair, top, band, shorts, socks, sock2, boots, suit (rowing unisuit), num }
  function body(R, W0, j, kit, sh) {
    var f = j.f, ca = Math.cos(f), sa = Math.sin(f), S = kit.skin, T = kit.top, SO = kit.shorts || T;
    var spine = sub(j.neck, j.pelvis), sl = len(spine) || 1, lean = Math.atan2(spine[0] * sa + spine[2] * ca, spine[1]);
    function along(t, out) { var p = add(j.pelvis, mul(spine, t)); return out ? add(p, [sa * out, 0, ca * out]) : p; }
    // torso: hips (shorts), waist, chest (jersey) as oriented ellipsoids
    function tor(c, sx, sy, sz, col) { var m = M4.trs(c[0], c[1], c[2], f, sx, sy, sz, lean); R.draw(MS.sph, W0 ? M4.mul(W0, m) : m, col, 0, 0); }
    tor(along(0.02), 0.37, 0.27, 0.25, kit.suit || SO);
    tor(along(0.36), 0.33, 0.34, 0.22, kit.suit || T);
    tor(along(0.68), 0.43, 0.36, 0.26, kit.suit || T);
    if (kit.band && !sh) [0.5, 0.78].forEach(function (t) { tor(along(t), 0.405, 0.09, 0.265, kit.band); });   // hoops
    if (kit.num && !sh) { var bk = along(0.7, -0.13), m2 = M4.trs(bk[0], bk[1], bk[2], f, 0.16, 0.16, 0.02, lean); R.draw(MS.box, W0 ? M4.mul(W0, m2) : m2, kit.num, 0, 0); }
    // neck and head
    limb(R, W0, sub(j.neck, mul(spine, 0.04 / sl)), j.head, 0.058, S);
    var hc = add(j.head, [0, 0.11, 0]);
    ball(R, W0, hc, 0.2, 0.245, 0.225, S, f);
    if (!sh) {
      ball(R, W0, add(hc, [-sa * 0.015, 0.06, -ca * 0.015]), 0.212, 0.17, 0.232, kit.hair, f);   // hair
      ball(R, W0, add(hc, [-sa * 0.05, 0.0, -ca * 0.05]), 0.19, 0.2, 0.17, kit.hair, f);
      var fx = [sa, 0, ca], rx = [ca, 0, -sa];
      [-1, 1].forEach(function (e) {
        ball(R, W0, add(add(hc, mul(rx, e * 0.1)), [0, -0.01, 0]), 0.03, 0.06, 0.045, S, f);   // ears
        ball(R, W0, add(add(add(hc, mul(rx, e * 0.045)), mul(fx, 0.1)), [0, 0.02, 0]), 0.028, 0.022, 0.015, [0.12, 0.1, 0.09, 1], f);   // eyes
        ball(R, W0, add(add(add(hc, mul(rx, e * 0.047)), mul(fx, 0.104)), [0, 0.055, 0]), 0.045, 0.012, 0.015, kit.hair, f);   // brows
      });
      ball(R, W0, add(add(hc, mul(fx, 0.115)), [0, -0.02, 0]), 0.03, 0.05, 0.035, S, f);   // nose
      ball(R, W0, add(add(hc, mul(fx, 0.1)), [0, -0.075, 0]), 0.055, 0.012, 0.015, [0.55, 0.32, 0.3, 1], f);   // mouth
    }
    // arms
    [0, 1].forEach(function (i) {
      var s = j.sh[i], e = j.el[i], h = j.ha[i];
      ball(R, W0, s, 0.15, 0.14, 0.15, kit.suit && !kit.sleeves ? S : T, f);
      if (kit.suit && !kit.sleeves) limb(R, W0, s, e, 0.052, S);
      else { var mid = lerp(s, e, 0.5); limb(R, W0, s, mid, 0.06, T); limb(R, W0, mid, e, 0.05, S); }
      limb(R, W0, e, h, 0.044, S);
      if (!sh) ball(R, W0, h, 0.075, 0.095, 0.04, S, f);
    });
    // legs
    [0, 1].forEach(function (i) {
      var hp = j.hip[i], k = j.kn[i], a = j.an[i];
      var mid = lerp(hp, k, 0.45);
      limb(R, W0, hp, mid, 0.092, kit.suit || SO); limb(R, W0, mid, k, 0.075, kit.suit && kit.longLegs ? kit.suit : S);
      if (kit.socks) { limb(R, W0, k, a, 0.058, kit.socks); if (kit.sock2 && !sh) limb(R, W0, lerp(k, a, 0.12), lerp(k, a, 0.28), 0.061, kit.sock2); }
      else limb(R, W0, k, a, 0.056, S);
      var toe = j.toe ? j.toe[i] : add(a, [sa * 0.17, -0.05, ca * 0.17]), fc = lerp(a, toe, 0.45);
      var fd = sub(toe, a), fy = Math.atan2(fd[0], fd[2]);
      ball(R, W0, add(fc, [0, -0.02, 0]), 0.11, 0.09, 0.29, kit.boots || [0.1, 0.1, 0.1, 1], fy, -Math.atan2(fd[1], Math.hypot(fd[0], fd[2])));
    });
  }

  // ---------- rigs ----------
  // a standing / running / ball-carrying / kicking athlete at the origin facing +z (yaw f applied by the caller's frame)
  function athlete(o) {
    var ph = o.ph || 0, s = Math.max(0, Math.min(1, o.speed || 0)), A = 0.12 + 0.62 * s, f = 0;
    var lean = 0.04 + 0.3 * s * s, bob = s > 0.05 ? 0.035 * s * Math.abs(Math.cos(ph)) : 0;
    var pelvis = [0, 0.98 - 0.06 * s + bob, 0], j = { f: 0, pelvis: pelvis, sh: [], el: [], ha: [], hip: [], kn: [], an: [], toe: [] };
    j.neck = add(pelvis, [0, 0.54 * Math.cos(lean), 0.54 * Math.sin(lean)]);
    j.head = add(j.neck, [0, 0.07 * Math.cos(lean), 0.07 * Math.sin(lean) + 0.02]);
    var low = 1e9;
    [-1, 1].forEach(function (e, i) {
      var th = e * A * Math.sin(ph), sw = Math.cos(ph) * e;   // thigh swing; sw>0 = this leg recovering forwards
      if (o.kick && i === 1) th = o.kick;
      var flex = s > 0.05 ? 0.15 + (0.35 + 1.4 * s) * Math.max(0, sw) * (0.6 + 0.4 * Math.sin(ph * e + 1)) : 0.06;
      if (o.kick && i === 1) flex = Math.max(0, 0.9 - o.kick);
      var hp = add(pelvis, [e * 0.11, -0.06, 0]), kn = add(hp, [0, -0.46 * Math.cos(th), 0.46 * Math.sin(th)]), sa2 = th - flex;
      var an = add(kn, [0, -0.45 * Math.cos(sa2), 0.45 * Math.sin(sa2)]);
      j.hip.push(hp); j.kn.push(kn); j.an.push(an); j.toe.push(add(an, [0, -0.06 + Math.max(0, -sa2) * 0.05, 0.18]));
      low = Math.min(low, an[1]);
      // arms swing against the legs; bent at the elbow when running
      var sh = add(j.neck, [e * 0.2, -0.07, -0.02]), as = -th * 0.9, ef = 0.25 + 1.2 * s;
      if (o.carry) { as = 0.55; ef = 1.5; }
      var el = add(sh, [e * 0.05, -0.29 * Math.cos(as), 0.29 * Math.sin(as)]), fa = as + ef;
      var ha = add(el, [e * (o.carry ? -0.09 : 0.01), -0.27 * Math.cos(fa), 0.27 * Math.sin(fa)]);
      j.sh.push(sh); j.el.push(el); j.ha.push(ha);
    });
    var drop = low - 0.085; ['pelvis', 'neck', 'head'].forEach(function (k) { j[k] = add(j[k], [0, -drop, 0]); });
    ['sh', 'el', 'ha', 'hip', 'kn', 'an', 'toe'].forEach(function (k) { j[k] = j[k].map(function (p) { return add(p, [0, -drop, 0]); }); });
    return j;
  }
  // draw an athlete in the world at (x,y,z) facing ry; o: pose options; returns the hands' centre (for a ball)
  function drawAthlete(R, kit, x, y, z, ry, o, sh) {
    init(R); var W0 = M4.trs(x, y, z, ry), j = athlete(o || {});
    body(R, W0, j, kit, sh);
    return M4.xform(W0, (j.ha[0][0] + j.ha[1][0]) / 2, (j.ha[0][1] + j.ha[1][1]) / 2 + 0.02, (j.ha[0][2] + j.ha[1][2]) / 2 + 0.06);
  }

  // ---------- rowing shells ----------
  function oarAngle(ph) { function e(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); } return ph < 0.35 ? 0.85 - 1.5 * e(ph / 0.35) : -0.65 + 1.5 * e((ph - 0.35) / 0.65); }
  function ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  // o: { n, sweep, cox, hull:[r,g,b], kit: {...}, blade:[r,g,b], ph, sh, splash }
  function drawShell(R, W0, o) {
    init(R);
    var n = o.n || 1, sweep = !!o.sweep, L = n === 1 ? 8.2 : n <= 2 ? 10 : n <= 4 ? 12.8 : 17.6, beam = n === 1 ? 0.3 : n <= 4 ? 0.5 : 0.56, H = o.hull || [0.95, 0.95, 0.93];
    var HC = [H[0], H[1], H[2], 1], BL = o.blade || [0.75, 0.1, 0.12], kit = o.kit, sh = o.sh;
    // hull: keel 0.11 m under the water, gunwale 0.11 m above
    R.draw(MS.hull, M4.mul(W0, M4.trs(0, -0.11, 0, 0, beam, 0.22, L)), HC, 0, 9);
    if (!sh) {
      R.draw(MS.hull, M4.mul(W0, M4.trs(0, -0.105, 0, 0, beam * 0.995, 0.03, L * 0.995)), [0.1, 0.12, 0.14, 1], 0, 0);   // dark waterline stripe
      R.draw(MS.box, M4.mul(W0, M4.trs(0, 0.115, L * 0.33, 0, beam * 0.32, 0.012, L * 0.26)), [0.97, 0.97, 0.97, 1], 0, 0);   // bow canvas
      R.draw(MS.box, M4.mul(W0, M4.trs(0, 0.115, -L * 0.36, 0, beam * 0.32, 0.012, L * 0.2)), [0.97, 0.97, 0.97, 1], 0, 0);
      R.draw(MS.sph, M4.mul(W0, M4.trs(0, 0.12, L / 2 - 0.05, 0, 0.05, 0.05, 0.05)), [0.95, 0.95, 0.95, 1], 0, 0);   // bow ball
    }
    var gap = 1.42, z0 = n === 1 ? 0.15 : -((n - 1) * gap) / 2 - (o.cox ? 0.75 : 0) + 0.3;
    var ph = ((o.ph || 0) % 1 + 1) % 1, a = oarAngle(ph), drive = ph < 0.35;
    var comp = drive ? 1 - ease(ph / 0.35) : ease((ph - 0.35) / 0.65);   // 1 at the catch (compressed), 0 at the finish
    var lean = drive ? 0.5 - 0.82 * ease(ph / 0.35) : -0.32 + 0.82 * ease((ph - 0.35) / 0.65);   // + = towards the stern
    for (var k = 0; k < n; k++) {
      var zk = z0 + k * gap, sides = sweep ? [k % 2 ? 1 : -1] : [-1, 1], pinZ = zk + 0.25, rig = sweep ? 0.86 : 0.8, pinY = 0.36;
      if (!sh) {   // cockpit: footstretcher, slide, seat
        R.draw(MS.box, M4.mul(W0, M4.trs(0, 0.1, zk - 0.35, 0, beam * 0.7, 0.02, 1.4)), [0.16, 0.17, 0.19, 1], 0, 0);
        R.draw(MS.box, M4.mul(W0, M4.trs(0, 0.2, zk - 0.9, 0, 0.28, 0.2, 0.03, 0.6)), [0.25, 0.25, 0.27, 1], 0, 9);
      }
      sides.forEach(function (s) {   // riggers: wing tube from the gunwale to the pin, with a stay
        if (sh) return;
        limb(R, W0, [s * beam * 0.45, 0.12, pinZ - 0.35], [s * (beam / 2 + rig), pinY, pinZ], 0.018, [0.8, 0.82, 0.85, 1], MS.cyl, 9);
        limb(R, W0, [s * beam * 0.45, 0.12, pinZ + 0.35], [s * (beam / 2 + rig), pinY, pinZ], 0.018, [0.8, 0.82, 0.85, 1], MS.cyl, 9);
        R.draw(MS.cyl, M4.mul(W0, M4.trs(s * (beam / 2 + rig), pinY + 0.08, pinZ, 0, 0.03, 0.18, 0.03)), [0.2, 0.2, 0.2, 1], 0, 9);
      });
      // the rower faces the stern (-z)
      var seatZ = zk - 0.22 + 0.6 * (1 - comp), pel = [0, 0.27, seatZ];
      R.draw(MS.box, M4.mul(W0, M4.trs(0, 0.2, seatZ, 0, 0.26, 0.04, 0.26)), [0.15, 0.15, 0.17, 1], 0, 0);
      var j = { f: Math.PI, pelvis: pel, sh: [], el: [], ha: [], hip: [], kn: [], an: [], toe: [] };
      j.neck = add(pel, [0, 0.54 * Math.cos(lean), -0.54 * Math.sin(lean)]); j.head = add(j.neck, [0, 0.07, -0.03]);
      var foot = zk - 0.86;
      [-1, 1].forEach(function (e) {
        var hp = add(pel, [e * 0.11, 0.02, 0]), an = [e * 0.12, 0.24, foot + 0.05];
        var kn = ik(hp, an, 0.47, 0.45, [0, 1, 0]);
        j.hip.push(hp); j.kn.push(kn); j.an.push(an); j.toe.push([e * 0.12, 0.33, foot - 0.12]);
      });
      // oars: the shaft pivots at the pin; squared and buried in the water on the drive, feathered and clear on the recovery
      var Lo = sweep ? 2.75 : 2.05, Li = sweep ? 1.15 : 0.88, handles = [];
      sides.forEach(function (s) {
        var pin = [s * (beam / 2 + rig), pinY + 0.06, pinZ], ux = s * Math.cos(a), uz = Math.sin(a);
        var bladeY = drive ? -0.05 : 0.1 + 0.25 * Math.sin(Math.PI * Math.min(1, (ph - 0.35) / 0.6)), handY = drive ? 0.5 : 0.47 + 0.1 * comp;
        var tip = [pin[0] + ux * Lo, bladeY, pin[2] + uz * Lo], handle = [pin[0] - ux * Li, handY, pin[2] - uz * Li];
        limb(R, W0, handle, tip, 0.019, [0.96, 0.96, 0.96, 1], MS.cyl, 9);
        R.draw(MS.cyl, M4.mul(W0, M4.trs(handle[0] + ux * 0.07, handle[1], handle[2] + uz * 0.07, Math.atan2(ux, uz), 0.04, 0.2, 0.04, Math.PI / 2)), [0.15, 0.15, 0.15, 1], 0, 0);   // grip
        // hatchet blade: asymmetric, set square to the water on the drive, flat (feathered) on the recovery
        var bc = [tip[0] - ux * 0.22, tip[1] - (drive ? 0.02 : 0), tip[2] - uz * 0.22];
        var m = M4.trs(bc[0], bc[1], bc[2], Math.atan2(ux, uz), drive ? 0.015 : 0.22, drive ? 0.22 : 0.015, 0.48);
        R.draw(MS.box, M4.mul(W0, m), [BL[0], BL[1], BL[2], 1], 0, 0);
        if (!sh && o.splash && drive && ph < 0.05) o.splash(tip);
        handles.push(handle);
      });
      // arms reach to the handle(s)
      [-1, 1].forEach(function (e, i) {
        var shp = add(j.neck, [e * 0.19, -0.07, 0]);
        var hand = sweep ? add(handles[0], [-(sides[0] * Math.cos(a)) * (i === (sides[0] > 0 ? 0 : 1) ? 0.05 : 0.25), 0, -Math.sin(a) * (i === (sides[0] > 0 ? 0 : 1) ? 0.05 : 0.25)]) : handles[i];
        var el = ik(shp, hand, 0.3, 0.28, [e * 0.8, -0.6, 0.2]);
        j.sh.push(shp); j.el.push(el); j.ha.push(hand);
      });
      body(R, W0, j, kit, sh);
    }
    if (o.cox) {   // the cox, low in the stern, facing the crew
      var cz = -L / 2 + 1.6, cj = athlete({}); var CW = M4.mul(W0, M4.trs(0, -0.55, cz, 0));
      cj.kn = cj.kn.map(function (p) { return [p[0], p[1] + 0.35, p[2] + 0.35]; }); cj.an = cj.an.map(function (p) { return [p[0], p[1] + 0.42, p[2] + 0.62]; }); cj.toe = cj.an.map(function (p) { return [p[0], p[1] - 0.05, p[2] + 0.16]; });
      body(R, CW, cj, o.coxKit || kit, sh);
    }
  }

  // ---------- kits ----------
  var SKINS = [[0.94, 0.78, 0.66, 1], [0.87, 0.68, 0.55, 1], [0.76, 0.57, 0.43, 1], [0.6, 0.42, 0.3, 1], [0.43, 0.29, 0.2, 1], [0.97, 0.84, 0.74, 1]];
  var HAIRS = [[0.12, 0.08, 0.05, 1], [0.3, 0.19, 0.1, 1], [0.55, 0.38, 0.2, 1], [0.08, 0.07, 0.07, 1], [0.7, 0.52, 0.28, 1], [0.45, 0.2, 0.1, 1]];
  function c4(h) { var c = BC.hex(h); return [c[0], c[1], c[2], 1]; }
  function rugbyKit(seed, home) {
    return { skin: SKINS[seed % SKINS.length], hair: HAIRS[(seed * 7) % HAIRS.length], top: c4(home ? '#1d2b4f' : '#f2f2ee'), band: c4(home ? '#c0392b' : '#2e7d32'), shorts: c4(home ? '#f2f2ee' : '#1d2b4f'),
      socks: c4(home ? '#1d2b4f' : '#2e7d32'), sock2: c4(home ? '#c0392b' : '#f2f2ee'), boots: [0.07, 0.07, 0.08, 1], num: c4(home ? '#f2f2ee' : '#1d2b4f') };
  }
  function coachKit(seed) { return { skin: SKINS[(seed + 2) % SKINS.length], hair: HAIRS[(seed + 3) % HAIRS.length], top: c4('#1d2b4f'), shorts: c4('#2d3436'), socks: c4('#2d3436'), boots: [0.15, 0.15, 0.16, 1] }; }
  function rowKit(seed, col) { return { skin: SKINS[seed % SKINS.length], hair: HAIRS[(seed * 5) % HAIRS.length], top: col, suit: col, boots: [0.85, 0.85, 0.88, 1] }; }

  BC.Human = { init: init, body: body, athlete: athlete, drawAthlete: drawAthlete, drawShell: drawShell, rugbyKit: rugbyKit, coachKit: coachKit, rowKit: rowKit, c4: c4 };
  BC.drawShell = function (R, W0, o) {   // compatibility: o.kit as an [r,g,b] colour
    var k = o.kit, kit = Array.isArray(k) ? rowKit((o.seed || 3), [k[0], k[1], k[2], 1]) : k;
    drawShell(R, W0, { n: o.n, sweep: o.sweep, cox: o.cox, hull: o.hull, kit: kit, blade: o.blade, ph: o.ph, sh: o.sh, splash: o.splash });
  };
})();
