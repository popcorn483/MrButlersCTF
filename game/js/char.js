/* Byte City — characters (v2). Five original body styles built from smooth, high-detail
   shapes: capsules, rounded boxes and spheres. Expressive faces (coloured irises, highlights,
   blinking eyelids, eyebrows, cheeks, a mouth that moves when talking), mitt hands, shoes,
   jointed limbs with natural swing, lean into movement, squash and stretch.
   Used for the player and every NPC. */
(function () {
  'use strict';
  var M4 = BC.M4, P = BC.P, hex = BC.hex;

  var OPTIONS = {
    body: [
      { id: 'bean', name: 'Jelly Bean' }, { id: 'bot', name: 'Robot' }, { id: 'cube', name: 'Cube Buddy' }, { id: 'blob', name: 'Blob' }, { id: 'pill', name: 'Tall Pill' }
    ],
    eyes: [{ id: 'two', name: 'Big eyes' }, { id: 'one', name: 'One big eye' }, { id: 'visor', name: 'Visor' }, { id: 'sleepy', name: 'Sleepy' }, { id: 'happy', name: 'Happy ^^' }, { id: 'cool', name: 'Cool shades', cost: 120 }],
    pattern: [{ id: 'belly', name: 'Belly patch' }, { id: 'none', name: 'Plain' }, { id: 'stripes', name: 'Stripes' }, { id: 'spots', name: 'Spots' }, { id: 'overalls', name: 'Dungarees' }],
    hat: [
      { id: 'none', name: 'No hat' }, { id: 'quiff', name: 'Quiff hair' }, { id: 'spikes', name: 'Spiky hair' }, { id: 'bun', name: 'Hair bun' }, { id: 'cap', name: 'Cap' }, { id: 'beanie', name: 'Beanie' }, { id: 'tophat', name: 'Top hat' }, { id: 'antenna', name: 'Antenna' },
      { id: 'headphones', name: 'Headphones' }, { id: 'crown', name: 'Crown', cost: 300 }, { id: 'cone', name: 'Traffic cone', cost: 150 }, { id: 'propeller', name: 'Propeller', cost: 200 },
      { id: 'halo', name: 'Halo', cost: 400 }, { id: 'wizard', name: 'Wizard hat', cost: 250 }, { id: 'grad', name: 'Graduation cap', unlock: 'campus' }
    ],
    back: [{ id: 'none', name: 'Nothing' }, { id: 'pack', name: 'Backpack' }, { id: 'cape', name: 'Cape', cost: 200 }, { id: 'wings', name: 'Wings', cost: 350 }, { id: 'jet', name: 'Jet pack', unlock: 'works' }],
    trail: [{ id: 'none', name: 'No trail' }, { id: 'sparkle', name: 'Sparkles', cost: 100 }, { id: 'binary', name: 'Binary bits', unlock: 'docks' }, { id: 'hearts', name: 'Hearts', cost: 150 }, { id: 'glitch', name: 'Glitch', unlock: 'tower' }],
    colours: ['#ff6b81', '#ff9f43', '#feca57', '#1dd1a1', '#48dbfb', '#54a0ff', '#5f27cd', '#c8a2ff', '#ff9ff3', '#f5f6fa', '#8395a7', '#222f3e', '#10ac84', '#ee5253', '#00d2d3', '#a0522d'],
    irises: ['#4b2e1e', '#2e86de', '#10ac84', '#8e44ad', '#e67e22', '#576574', '#c0392b', '#1e272e']
  };
  function defaultLook() { return { body: 'bean', eyes: 'two', pattern: 'belly', hat: 'none', back: 'none', trail: 'none', c1: '#54a0ff', c2: '#f5f6fa', c3: '#feca57', iris: '#2e86de', scale: 1 }; }

  // ---------- extra smooth meshes ----------
  function capsule(ratio) {   // radius 0.5, total height = ratio (>= 1), centred
    var p = [], n = [], seg = 22, rings = 8, c = Math.max(0, ratio / 2 - 0.5), rows = [];
    for (var h = 0; h < 2; h++) for (var i = 0; i <= rings; i++) {
      var th = h === 0 ? -Math.PI / 2 + i / rings * Math.PI / 2 : i / rings * Math.PI / 2, yc = h === 0 ? -c : c, row = [];
      for (var j = 0; j <= seg; j++) { var ph = j / seg * Math.PI * 2, ct = Math.cos(th); row.push([[Math.cos(ph) * 0.5 * ct, yc + Math.sin(th) * 0.5, Math.sin(ph) * 0.5 * ct], [Math.cos(ph) * ct, Math.sin(th), Math.sin(ph) * ct]]); }
      rows.push(row);
    }
    for (var r = 0; r < rows.length - 1; r++) for (var k = 0; k < seg; k++) {
      var a = rows[r][k], b = rows[r + 1][k], C = rows[r + 1][k + 1], d = rows[r][k + 1];
      p.push(a[0], b[0], C[0], a[0], C[0], d[0]); n.push(a[1], b[1], C[1], a[1], C[1], d[1]);
    }
    return { p: p, n: n };
  }
  function rbox(rad) {   // unit box with rounded edges (corner radius rad, as a fraction of size)
    var p = [], n = [], N = 7, inner = 0.5 - rad;
    var faces = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
    function vert(f, s, t) {
      var F = faces[f], q = [F[0][0] * 0.5 + F[1][0] * (s - 0.5) + F[2][0] * (t - 0.5), F[0][1] * 0.5 + F[1][1] * (s - 0.5) + F[2][1] * (t - 0.5), F[0][2] * 0.5 + F[1][2] * (s - 0.5) + F[2][2] * (t - 0.5)];
      var cl = q.map(function (v) { return Math.max(-inner, Math.min(inner, v)); }), d = [q[0] - cl[0], q[1] - cl[1], q[2] - cl[2]], L = Math.hypot(d[0], d[1], d[2]) || 1;
      var nn = L > 1e-6 ? [d[0] / L, d[1] / L, d[2] / L] : F[0];
      return [[cl[0] + nn[0] * rad, cl[1] + nn[1] * rad, cl[2] + nn[2] * rad], nn];
    }
    for (var f = 0; f < 6; f++) for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) {
      var a = vert(f, i / N, j / N), b = vert(f, (i + 1) / N, j / N), c = vert(f, (i + 1) / N, (j + 1) / N), d = vert(f, i / N, (j + 1) / N);
      p.push(a[0], b[0], c[0], a[0], c[0], d[0]); n.push(a[1], b[1], c[1], a[1], c[1], d[1]);
    }
    return { p: p, n: n };
  }
  function arc(from, to, tube) {   // partial torus in the XY plane (for smiles, eyebrows, happy eyes)
    var p = [], n = [], seg = 14, ts = 8, R = 0.5 - tube;
    function v(i, j) { var u = from + (to - from) * i / seg, w = j / ts * Math.PI * 2; var cu = Math.cos(u), su = Math.sin(u), cw = Math.cos(w), sw = Math.sin(w); return [[(R + tube * cw) * cu, (R + tube * cw) * su, tube * sw], [cw * cu, cw * su, sw]]; }
    for (var i = 0; i < seg; i++) for (var j = 0; j < ts; j++) {
      var a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1);
      p.push(a[0], b[0], c[0], a[0], c[0], d[0]); n.push(a[1], b[1], c[1], a[1], c[1], d[1]);
    }
    return { p: p, n: n };
  }
  var CAPS = [1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5];
  function capName(ratio) { var best = CAPS[0]; CAPS.forEach(function (c) { if (Math.abs(c - ratio) < Math.abs(best - ratio)) best = c; }); return 'cap' + best; }

  var WHITE = [1, 1, 1, 0], BLACK = hex('#1e272e'), SOLE = hex('#2d3436'), BLUSH = hex('#ff8fa3'), TMP = [1, 1, 1, 1];
  function shade(c, k) { return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k), 0]; }

  // Build a list of parts: [mesh, localMatrix, colour, glow, material]
  function parts(look, pose) {
    var L = [], t = pose.t || 0, walk = pose.walk || 0, air = pose.air || 0, wave = pose.wave || 0, detail = pose.detail !== false;
    var c1 = hex(look.c1), c2 = hex(look.c2), c3 = hex(look.c3), iris = hex(look.iris || '#2e86de');
    var step = t * 10.5, sw = Math.sin(step) * walk, bob = Math.abs(Math.cos(step)) * 0.07 * walk + Math.sin(t * 2.1) * 0.018 * (1 - walk);
    var squash = pose.squash || 0, sy = 1 + squash, sxz = 1 - squash * 0.5;
    var breathe = 1 + Math.sin(t * 2.1) * 0.012 * (1 - walk);
    function add(mesh, m, c, g, mat) { L.push([mesh, m, c, g || 0, mat === undefined ? 0 : mat]); }
    function mul(a, b) { return M4.mul(a, b); }
    // limb from a pivot: hangs down (-y), swung by rx (forward/back) and rz (out to the side)
    function limb(px, py, pz, rx, rz, len, thick, col) {
      var piv = M4.trs(px, py, pz, 0, 1, 1, 1, rx, rz);
      add(capName(len / thick), mul(piv, M4.trs(0, -len / 2 + thick * 0.3, 0, 0, thick, thick, thick)), col);
      return mul(piv, M4.trs(0, -len + thick * 0.35, 0));   // end of the limb
    }
    function at(m, x, y, z, ry, sx, sy2, sz, rx, rz) { return mul(m, M4.trs(x, y, z, ry || 0, sx, sy2, sz, rx || 0, rz || 0)); }

    var b = look.body, faceZ, eyeY, head, eyeGap = 0.19, eyeSize = 1, bodyR = 0.5, shoulderY, hipY, armLen = 0.5, legLen = 0.34;
    var legCol = c1, shoeCol = c3, handCol = c1;

    // ---------- legs ----------
    function legsAndShoes(hy, spread) {
      [-1, 1].forEach(function (s) {
        var swing = (s < 0 ? sw : -sw) * 0.75 + air * 0.55 * (s < 0 ? 1 : -0.3);
        var end = limb(s * spread, hy, 0, swing, 0, legLen, 0.23, legCol);
        add('rbox', at(end, 0, -0.02, 0.06, 0, 0.3, 0.17, 0.42), shoeCol, 0, 0);
        if (detail) add('rbox', at(end, 0, -0.1, 0.06, 0, 0.31, 0.05, 0.43), SOLE, 0, 0);
      });
    }
    function armsAndHands(shY, out, len, thick) {
      [-1, 1].forEach(function (s) {
        var waving = wave && s > 0;
        var rx = waving ? -2.6 : (s < 0 ? -sw : sw) * 0.9 - air * 0.6;
        var rz = waving ? -(0.35 + Math.sin(t * 9) * 0.35) * s : (0.22 + air * 0.9 + walk * 0.05) * -s;
        var end = limb(s * out, shY, 0, rx, rz, len, thick, c1);
        add('sph', at(end, 0, -0.02, 0, 0, thick * 1.35, thick * 1.35, thick * 1.35), handCol);
        if (detail) add('sph', at(end, s * -0.07, 0.03, 0.06, 0, thick * 0.55, thick * 0.7, thick * 0.55, 0, s * 0.6), handCol);   // thumb
      });
    }

    var y0 = bob;
    if (b === 'bean') {
      hipY = 0.36 + y0; legsAndShoes(hipY, 0.21);
      var bodyM = M4.trs(0, 0.98 + y0, 0, 0, 1.04 * sxz * breathe, 1.04 * sy, 0.96 * sxz * breathe);
      add('cap1.5', bodyM, c1);
      shoulderY = 1.12 + y0; armsAndHands(shoulderY, 0.47, armLen, 0.19);
      head = 1.74 + y0 + squash * 0.6; eyeY = 1.36 + y0; faceZ = 0.43; bodyR = 0.52;
    } else if (b === 'pill') {
      hipY = 0.32 + y0; legCol = c2; legsAndShoes(hipY, 0.2);
      add('cap2', M4.trs(0, 1.1 + y0, 0, 0, 0.98 * sxz * breathe, 0.98 * sy, 0.98 * sxz * breathe), c1);
      add('cap1.25', M4.trs(0, 0.66 + y0, 0, 0, 1.0 * sxz, 0.82 * sy, 1.0 * sxz), c2);
      if (detail) add('torus', M4.trs(0, 0.98 + y0, 0, 0, 1.02, 1.02, 1.02), shade(c2, 0.8));
      shoulderY = 1.2 + y0; armsAndHands(shoulderY, 0.46, armLen, 0.18);
      head = 2.1 + y0 + squash * 0.6; eyeY = 1.62 + y0; faceZ = 0.43; bodyR = 0.5;
    } else if (b === 'cube') {
      hipY = 0.3 + y0; legCol = c2; legsAndShoes(hipY, 0.28);
      add('rbox', M4.trs(0, 0.98 + y0, 0, 0, 1.16 * sxz * breathe, 1.12 * sy, 1.06 * sxz * breathe), c1);
      shoulderY = 1.12 + y0; armsAndHands(shoulderY, 0.6, 0.45, 0.17);
      head = 1.55 + y0 + squash * 0.5; eyeY = 1.2 + y0; faceZ = 0.53; bodyR = 0.58; eyeGap = 0.22;
    } else if (b === 'blob') {
      var j = 1 + Math.sin(t * 3.6) * 0.04 + walk * Math.abs(Math.sin(step)) * 0.08;
      hipY = 0.2 + y0; legLen = 0.2; legsAndShoes(hipY, 0.3);
      add('sph', M4.trs(0, 0.72 + y0, 0, 0, 1.36 / j * sxz, 1.22 * j * sy, 1.3 / j * sxz), c1);
      shoulderY = 0.85 + y0; armsAndHands(shoulderY, 0.62, 0.36, 0.17);
      head = 1.36 + y0 + squash * 0.5; eyeY = 0.98 + y0; faceZ = 0.56; bodyR = 0.66; eyeGap = 0.22;
    } else {   // robot
      [-1, 1].forEach(function (s) {
        var swing = (s < 0 ? sw : -sw) * 0.7 + air * 0.5;
        var piv = M4.trs(s * 0.22, 0.6 + y0, 0, 0, 1, 1, 1, swing, 0);
        add('cyl', mul(piv, M4.trs(0, -0.22, 0, 0, 0.14, 0.42, 0.14)), hex('#8395a7'), 0, 9);
        add('sph', mul(piv, M4.trs(0, 0, 0, 0, 0.2, 0.2, 0.2)), hex('#576574'), 0, 9);
        add('rbox', mul(piv, M4.trs(0, -0.48, 0.06, 0, 0.3, 0.16, 0.42)), c3, 0, 0);
      });
      add('rbox', M4.trs(0, 0.95 + y0, 0, 0, 0.96 * sxz, 0.78 * sy, 0.66 * sxz), c1, 0, 0);
      if (detail) {
        add('rbox', M4.trs(0, 1.0 + y0, 0.32, 0, 0.52, 0.34, 0.04), hex('#0e1a2b'), 0, 10);
        add('rbox', M4.trs(-0.12, 1.02 + y0, 0.345, 0, 0.12, 0.05 + Math.abs(Math.sin(t * 3)) * 0.12, 0.02), c3, 1);
        add('rbox', M4.trs(0.04, 1.0 + y0, 0.345, 0, 0.1, 0.05 + Math.abs(Math.sin(t * 3.7 + 1)) * 0.12, 0.02), c3, 1);
        add('rbox', M4.trs(0.17, 1.01 + y0, 0.345, 0, 0.08, 0.04 + Math.abs(Math.sin(t * 2.3 + 2)) * 0.1, 0.02), c3, 1);
      }
      add('cyl', M4.trs(0, 1.4 + y0, 0, 0, 0.22, 0.16, 0.22), hex('#576574'), 0, 9);
      var hd = M4.trs(0, 1.72 + y0, 0, Math.sin(t * 1.1) * 0.12, 0.86, 0.62, 0.72);
      add('rbox', hd, c1, 0, 0);
      add('rbox', M4.trs(Math.sin(t * 1.1) * 0.12 * 0.36, 1.72 + y0, 0.36, Math.sin(t * 1.1) * 0.12, 0.72, 0.44, 0.04), hex('#0b1220'), 0, 10);
      [-1, 1].forEach(function (s) { add('cyl', M4.trs(s * 0.45, 1.72 + y0, 0, 0, 0.16, 0.1, 0.16, 0, Math.PI / 2), hex('#576574'), 0, 9); });
      [-1, 1].forEach(function (s) {
        var waving = wave && s > 0;
        var rx = waving ? -2.6 : (s < 0 ? -sw : sw) * 0.9 - air * 0.6, rz = waving ? -(0.35 + Math.sin(t * 9) * 0.35) * s : (0.18 + air * 0.9) * -s;
        add('sph', M4.trs(s * 0.55, 1.18 + y0, 0, 0, 0.24, 0.24, 0.24), hex('#576574'), 0, 9);
        var piv = M4.trs(s * 0.55, 1.18 + y0, 0, 0, 1, 1, 1, rx, rz);
        add('cyl', mul(piv, M4.trs(0, -0.28, 0, 0, 0.13, 0.5, 0.13)), hex('#8395a7'), 0, 9);
        add('rbox', mul(piv, M4.trs(0, -0.6, 0, 0, 0.24, 0.2, 0.2)), c3, 0, 0);
      });
      head = 2.03 + y0; eyeY = 1.74 + y0; faceZ = 0.38; bodyR = 0.43;
    }

    // ---------- patterns ----------
    var pat = look.pattern || 'belly';
    if (b !== 'bot') {
      var midY = b === 'blob' ? 0.6 + y0 : b === 'cube' ? 0.85 + y0 : b === 'pill' ? 1.0 + y0 : 0.86 + y0;
      if (pat === 'belly') {
        if (b === 'cube') add('rbox', M4.trs(0, midY, faceZ + 0.005, 0, 0.66, 0.5, 0.04), c2);
        else add('sph', M4.trs(0, midY - 0.04, bodyR * 0.62, 0, bodyR * 1.35, bodyR * (b === 'blob' ? 1.1 : 1.45), bodyR * 0.75), c2);
      } else if (pat === 'stripes') {
        [0, 1].forEach(function (k) {
          var yy = midY - 0.12 + k * 0.3;
          if (b === 'cube') add('rbox', M4.trs(0, yy, 0, 0, 1.18, 0.12, 1.08), c2);
          else add('cyl', M4.trs(0, yy, 0, 0, bodyR * 2.05, 0.11, bodyR * 1.95), c2);
        });
      } else if (pat === 'spots' && detail) {
        [[0.6, 0.15, 0.13], [-0.9, -0.1, 0.1], [2.2, 0.25, 0.12], [3.5, -0.05, 0.14], [-2.4, 0.3, 0.09], [1.3, -0.25, 0.11]].forEach(function (s) {
          var a = s[0], r = bodyR * (b === 'cube' ? 1.02 : 0.98);
          add('sph', M4.trs(Math.sin(a) * r, midY + s[1], Math.cos(a) * r, a, s[2] * 2, s[2] * 2, 0.06), c2);
        });
      } else if (pat === 'overalls') {
        if (b === 'cube') add('rbox', M4.trs(0, midY - 0.15, 0, 0, 1.19, 0.5, 1.09), c2);
        else add('cyl', M4.trs(0, midY - 0.18, 0, 0, bodyR * 2.04, 0.42, bodyR * 1.95), c2);
        add('rbox', M4.trs(0, midY + 0.12, faceZ - (b === 'cube' ? 0 : 0.05), 0, 0.36, 0.3, 0.06), c2);
        [-1, 1].forEach(function (s) { add('rbox', M4.trs(s * 0.17, midY + 0.33, faceZ - (b === 'cube' ? 0 : 0.12), 0, 0.07, 0.32, 0.05, -0.15), c2); add('sph', M4.trs(s * 0.17, midY + 0.24, faceZ + 0.01, 0, 0.06, 0.06, 0.03), hex('#feca57')); });
      }
    }

    // ---------- face ----------
    var blink = (Math.sin(t * 0.83 + (pose.seed || 0) * 2.1) > 0.975) ? 0.08 : 1;
    var lookX = Math.max(-1, Math.min(1, pose.lookX || 0)), eyes = look.eyes;
    if (b === 'bot') {
      // glowing screen eyes on the visor
      if (eyes === 'happy') [-1, 1].forEach(function (s) { add('arc', M4.trs(s * 0.17, eyeY - 0.03, faceZ + 0.02, 0, 0.18, 0.18, 0.18), iris, 1); });
      else if (eyes === 'one') add('rbox', M4.trs(lookX * 0.04, eyeY, faceZ + 0.02, 0, 0.3, 0.2 * blink, 0.03), iris, 1);
      else if (eyes === 'visor' || eyes === 'cool') add('rbox', M4.trs(0, eyeY, faceZ + 0.02, 0, 0.6, 0.1, 0.03), iris, 1);
      else [-1, 1].forEach(function (s) { add('rbox', M4.trs(s * 0.17 + lookX * 0.03, eyeY, faceZ + 0.02, 0, 0.14, (eyes === 'sleepy' ? 0.05 : 0.16) * blink, 0.03), iris, 1); });
      if (pose.talk && detail) add('rbox', M4.trs(0, eyeY - 0.17, faceZ + 0.02, 0, 0.22, 0.03 + Math.abs(Math.sin(t * 14)) * 0.06, 0.02), iris, 1);
    } else if (detail) {
      var es = eyeSize;
      function eye(x, big) {
        var s = big ? 1.75 : 1, m = M4.trs(x, eyeY, faceZ, 0, 1, 1, 1);
        add('sph', at(m, 0, 0, -0.02, 0, 0.23 * s * es, 0.27 * s * es * blink, 0.14), WHITE);
        if (blink > 0.5) {
          add('sph', at(m, lookX * 0.03 * s, -0.01, 0.035, 0, 0.15 * s, 0.17 * s, 0.07), iris);
          add('sph', at(m, lookX * 0.035 * s, -0.012, 0.055, 0, 0.08 * s, 0.095 * s, 0.05), BLACK);
          add('sph', at(m, 0.04 * s + lookX * 0.02, 0.045 * s, 0.075, 0, 0.05 * s, 0.05 * s, 0.03), [1, 1, 1, 1], 1);
          add('sph', at(m, -0.03 * s, -0.045 * s, 0.072, 0, 0.022 * s, 0.022 * s, 0.02), [1, 1, 1, 1], 1);
        }
        if (eyes === 'sleepy') add('sph', at(m, 0, 0.06 * s, -0.005, 0, 0.245 * s, 0.17 * s, 0.15), c1);   // heavy eyelid
        // eyebrow
        var brow = pose.talk ? Math.sin(t * 5) * 0.02 : 0;
        add('rbox', at(m, 0, 0.2 * s + brow, 0.0, 0, 0.16 * s, 0.04, 0.05, 0, x > 0 ? 0.14 : -0.14), shade(c1, 0.45));
      }
      if (eyes === 'one') eye(0, true);
      else if (eyes === 'happy') [-1, 1].forEach(function (s) { add('arc', M4.trs(s * eyeGap, eyeY - 0.04, faceZ + 0.01, 0, 0.2, 0.2, 0.2), BLACK); });
      else if (eyes === 'cool' || eyes === 'visor') {
        if (eyes === 'cool') { [-1, 1].forEach(function (s) { add('rbox', M4.trs(s * eyeGap, eyeY, faceZ + 0.02, 0, 0.3, 0.2, 0.06), hex('#111418'), 0, 10); }); add('rbox', M4.trs(0, eyeY + 0.04, faceZ + 0.03, 0, 0.18, 0.04, 0.04), hex('#111418'), 0, 9); }
        else add('rbox', M4.trs(0, eyeY, faceZ - 0.01, 0, 0.66, 0.2, 0.1), iris, 0.6, 10);
      } else [-1, 1].forEach(function (s) { eye(s * eyeGap, false); });
      // cheeks and mouth
      [-1, 1].forEach(function (s) { add('sph', M4.trs(s * (eyeGap + 0.12), eyeY - 0.2, faceZ - 0.035, 0, 0.13, 0.07, 0.04), BLUSH); });
      if (pose.talk) add('sph', M4.trs(0, eyeY - 0.27, faceZ + 0.02, 0, 0.14, 0.05 + Math.abs(Math.sin(t * 13)) * 0.09, 0.05), hex('#4a1520'));
      else add('arc', M4.trs(0, eyeY - 0.21, faceZ + 0.035, 0, 0.22, 0.17, 0.22, -0.15), hex('#3d1f24'));
    } else {
      // far away / shadow pass: simple eyes only
      if (eyes !== 'happy') [-1, 1].forEach(function (s) { add('sph', M4.trs(s * eyeGap, eyeY, faceZ, 0, 0.22, 0.26, 0.12), WHITE); });
    }

    // ---------- hats & hair ----------
    var h = look.hat, hy = head;
    if (h === 'quiff') { add('sph', M4.trs(0, hy - 0.06, -0.05, 0, 0.78, 0.36, 0.76), c3); add('sph', M4.trs(0, hy + 0.12, 0.2, 0, 0.42, 0.34, 0.5, -0.5), c3); }
    else if (h === 'spikes') { add('sph', M4.trs(0, hy - 0.08, -0.02, 0, 0.8, 0.32, 0.78), c3); for (var k = 0; k < 6; k++) { var a = (k - 2.5) * 0.36; add('cone', M4.trs(Math.sin(a) * 0.24, hy + 0.12, Math.cos(a) * 0.1 - 0.05, 0, 0.2, 0.36, 0.2, -0.3, -a * 0.6), c3); } }
    else if (h === 'bun') { add('sph', M4.trs(0, hy - 0.08, -0.04, 0, 0.82, 0.34, 0.8), c3); add('sph', M4.trs(0, hy + 0.16, -0.08, 0, 0.34, 0.32, 0.34), c3); add('torus', M4.trs(0, hy + 0.04, -0.08, 0, 0.3, 0.3, 0.3), hex('#ff6b81')); }
    else if (h === 'cap') { add('sph', M4.trs(0, hy - 0.08, 0, 0, 0.7, 0.42, 0.7), c3); add('rbox', M4.trs(0, hy - 0.13, 0.36, 0, 0.52, 0.05, 0.38), c3); if (detail) add('sph', M4.trs(0, hy + 0.12, 0, 0, 0.08, 0.06, 0.08), shade(c3, 0.7)); }
    else if (h === 'beanie') { add('sph', M4.trs(0, hy - 0.06, 0, 0, 0.74, 0.52, 0.74), c3); add('cyl', M4.trs(0, hy - 0.2, 0, 0, 0.76, 0.12, 0.76), shade(c3, 0.8)); add('sph', M4.trs(0, hy + 0.24, 0, 0, 0.22, 0.22, 0.22), WHITE); }
    else if (h === 'tophat') { add('cyl', M4.trs(0, hy - 0.08, 0, 0, 0.92, 0.06, 0.92), BLACK); add('cyl', M4.trs(0, hy + 0.2, 0, 0, 0.56, 0.55, 0.56), BLACK); add('cyl', M4.trs(0, hy + 0.0, 0, 0, 0.57, 0.1, 0.57), c3); }
    else if (h === 'antenna') { add('cyl', M4.trs(0, hy + 0.15, 0, 0, 0.05, 0.45, 0.05), hex('#8395a7'), 0, 9); add('sph', M4.trs(0, hy + 0.42, 0, 0, 0.16, 0.16, 0.16), c3, 1); }
    else if (h === 'headphones') { add('torus', M4.trs(0, hy - 0.35, 0, 0, 1.0, 1.0, 1.0, 0, Math.PI / 2), BLACK); [-0.5, 0.5].forEach(function (x) { add('cyl', M4.trs(x, eyeY + 0.05, 0, 0, 0.14, 0.32, 0.32, 0, Math.PI / 2), c3); }); }
    else if (h === 'crown') { add('cyl', M4.trs(0, hy + 0.05, 0, 0, 0.6, 0.25, 0.6), hex('#feca57', 0.3), 0, 9); for (var q = 0; q < 5; q++) { var aq = q / 5 * Math.PI * 2; add('cone', M4.trs(Math.sin(aq) * 0.26, hy + 0.28, Math.cos(aq) * 0.26, 0, 0.14, 0.24, 0.14), hex('#feca57', 0.3), 0, 9); add('sph', M4.trs(Math.sin(aq) * 0.3, hy + 0.06, Math.cos(aq) * 0.3, 0, 0.07, 0.07, 0.07), hex(['#ee5253', '#54a0ff', '#1dd1a1', '#ff9ff3', '#ee5253'][q]), 0.5); } }
    else if (h === 'cone') { add('cone', M4.trs(0, hy + 0.25, 0, 0, 0.6, 0.8, 0.6), hex('#ff9f43')); add('cyl', M4.trs(0, hy + 0.2, 0, 0, 0.45, 0.12, 0.45), WHITE); add('rbox', M4.trs(0, hy - 0.12, 0, 0, 0.7, 0.06, 0.7), hex('#ff9f43')); }
    else if (h === 'propeller') { add('sph', M4.trs(0, hy - 0.08, 0, 0, 0.68, 0.42, 0.68), c3); add('cyl', M4.trs(0, hy + 0.18, 0, 0, 0.05, 0.2, 0.05), BLACK); add('rbox', M4.trs(0, hy + 0.28, 0, t * 18, 0.95, 0.03, 0.14), hex('#ff6b81')); }
    else if (h === 'halo') { add('torus', M4.trs(0, hy + 0.3 + Math.sin(t * 3) * 0.04, 0, 0, 0.6, 0.6, 0.6), hex('#feca57', 1), 1); }
    else if (h === 'wizard') { add('cone', M4.trs(0, hy + 0.35, 0, 0, 0.72, 1.0, 0.72, -0.15), hex('#5f27cd')); add('cyl', M4.trs(0, hy - 0.12, 0, 0, 1.02, 0.05, 1.02), hex('#5f27cd')); add('octa', M4.trs(0.1, hy + 0.3, 0.3, t, 0.16, 0.16, 0.16), hex('#feca57', 1), 1); }
    else if (h === 'grad') { add('sph', M4.trs(0, hy - 0.08, 0, 0, 0.64, 0.36, 0.64), BLACK); add('rbox', M4.trs(0, hy + 0.06, 0, Math.PI / 4, 0.86, 0.05, 0.86), BLACK); add('cyl', M4.trs(0.35, hy - 0.08, 0.1, 0, 0.03, 0.3, 0.03), hex('#feca57', 0.5)); }

    // ---------- back items ----------
    var bk = look.back, by = (b === 'blob' ? 0.75 : b === 'pill' ? 1.12 : b === 'bot' ? 1.0 : 1.0) + y0, bz = b === 'bot' ? -0.34 : (b === 'cube' ? -0.56 : -bodyR * 0.9);
    if (bk === 'pack') { add('rbox', M4.trs(0, by, bz - 0.12, 0, 0.58, 0.68, 0.32), c3); add('rbox', M4.trs(0, by - 0.12, bz - 0.29, 0, 0.42, 0.26, 0.08), shade(c3, 0.8)); }
    else if (bk === 'cape') add('rbox', M4.trs(0, by - 0.1, bz - 0.05 - walk * 0.15, 0, 0.86, 1.15, 0.05, 0.15 + walk * 0.5 + air * 0.4), c3);
    else if (bk === 'wings') { [-1, 1].forEach(function (s) { add('sph', M4.trs(s * 0.48, by + 0.2, bz - 0.1, 0, 0.85, 0.45, 0.08, 0, s * (0.4 + Math.sin(t * (air ? 20 : 3)) * 0.25)), hex('#ffffff', 0.4)); }); }
    else if (bk === 'jet') { [-0.18, 0.18].forEach(function (x) { add('cap1.75', M4.trs(x, by, bz - 0.14, 0, 0.26, 0.26, 0.26), hex('#8395a7'), 0, 9); if (air) add('cone', M4.trs(x, by - 0.45, bz - 0.14, 0, 0.22, 0.4 + Math.random() * 0.2, 0.22, Math.PI), hex('#ff9f43', 1), 1); }); }
    return L;
  }

  function draw(R, look, pose, x, y, z, ry) {
    var s = (look.scale || 1), shadowPass = R.pass === 'shadow';
    var dist = R.camEye ? Math.hypot(x - R.camEye[0], z - R.camEye[2]) : 0;
    pose.detail = !shadowPass && dist < 30;
    var lean = Math.min(0.22, (pose.walk || 0) * 0.16) - (pose.air || 0) * 0.04;
    var W = M4.trs(x, y, z, ry, s, s, s, lean);
    var L = parts(look, pose);
    for (var i = 0; i < L.length; i++) {
      var p = L[i], mesh = R.meshCache[p[0]];
      if (!mesh) continue;
      var c = p[2]; TMP[0] = c[0]; TMP[1] = c[1]; TMP[2] = c[2];
      R.draw(mesh, M4.mul(W, p[1]), TMP, Math.max(p[3], c[3] || 0), p[4]);
    }
  }
  function init(R) {
    R.prim('box', P.box()); R.prim('sphere', P.sphere(14)); R.prim('cyl', P.cyl(18)); R.prim('cone', P.cone(14)); R.prim('torus', P.torus(22, 0.12)); R.prim('octa', P.octa());
    R.prim('disc', P.cyl(24, 1, 1, true));
    R.prim('sph', P.sphere(26));
    R.prim('rbox', rbox(0.22));
    R.prim('arc', arc(-Math.PI + 0.55, -0.55, 0.09));
    CAPS.forEach(function (c) { R.prim('cap' + c, capsule(c)); });
  }

  BC.Char = { OPTIONS: OPTIONS, defaultLook: defaultLook, draw: draw, init: init, parts: parts };
})();
