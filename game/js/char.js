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
      { id: 'bot', name: 'Bolt (classic)' }, { id: 'rover', name: 'Rover (wheels)' }, { id: 'drone', name: 'Hover Drone' }, { id: 'tank', name: 'Tank Tracks' }, { id: 'mech', name: 'Tall Mech' }, { id: 'cube', name: 'Cube Bot' }
    ],
    eyes: [{ id: 'two', name: 'Screen eyes' }, { id: 'one', name: 'Big lens' }, { id: 'visor', name: 'Scanner bar' }, { id: 'sleepy', name: 'Sleepy' }, { id: 'happy', name: 'Happy ^^' }, { id: 'cool', name: 'Cool shades', cost: 120 }],
    pattern: [{ id: 'belly', name: 'Chest screen' }, { id: 'none', name: 'Plain' }, { id: 'stripes', name: 'Go-faster stripes' }, { id: 'spots', name: 'Rivets' }, { id: 'overalls', name: 'Power core' }],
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
  function defaultLook() { return { body: 'bot', eyes: 'two', pattern: 'belly', hat: 'none', back: 'none', trail: 'none', c1: '#54a0ff', c2: '#f5f6fa', c3: '#feca57', iris: '#2e86de', scale: 1 }; }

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

    var b = look.body, faceZ = 0.36, eyeY = 1.7, head = 2, bodyR = 0.5, midY = 1, legLen = 0.34;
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
        var waving = wave && s > 0, hold = pose.hold && s > 0;
        var rx = hold ? pose.hold[0] : waving ? -2.6 : (s < 0 ? -sw : sw) * 0.9 - air * 0.6;
        var rz = hold ? pose.hold[1] : waving ? -(0.35 + Math.sin(t * 9) * 0.35) * s : (0.22 + air * 0.9 + walk * 0.05) * -s;
        var end = limb(s * out, shY, 0, rx, rz, len, thick, c1);
        if (hold) pose.handM = end;   // the weapon is drawn in this hand
        add('sph', at(end, 0, -0.02, 0, 0, thick * 1.35, thick * 1.35, thick * 1.35), handCol);
        if (detail) add('sph', at(end, s * -0.07, 0.03, 0.06, 0, thick * 0.55, thick * 0.7, thick * 0.55, 0, s * 0.6), handCol);   // thumb
      });
    }

    var y0 = bob, METAL = hex('#9aa6b2'), DARK = hex('#2a3038'), JOINT = hex('#3d4651'), GLASS = hex('#070b12'), RUBBER = hex('#1c2026');
    var hover = 0, eyeW = 0.15, faceW = 0.7, faceH = 0.42, eyeGap = 0.17, by = 1.0, bz = -0.36;
    var FM = M4.ident(), VIS = null;   // the face's frame (the head's turn) and its glass (an ellipsoid's centre and half-axes, or flat)
    var fine = detail && pose.fine !== false, SEAM = hex('#14181e'), BOLT = hex('#c3ccd5'), LED = [iris[0], iris[1], iris[2], 1], DK = shade(c1, 0.62), LT = shade(c1, 1.18);
    function T(x, y, z, sx, sy, sz, ry, rx, rz) { return M4.trs(x, y, z, ry || 0, sx, sy, sz, rx || 0, rz || 0); }
    // a flat glass screen (cube bots, rovers): eyes drawn on its face
    function screen(cx, cy, cz, w, hgt) {
      faceZ = cz + 0.03; eyeY = cy; faceW = w; faceH = hgt; VIS = null;
      add('rbox', mul(FM, T(cx, cy, cz, w, hgt, 0.06)), GLASS, 0, 10);
    }
    // a curved glass visor: the front of an ellipsoid standing proud of a rounded head
    function visor(cx, cy, cz, w, h, d) {
      add('sph', mul(FM, T(cx, cy, cz, w, h, d)), GLASS, 0, 10);
      VIS = [cx, cy, cz, w / 2, h / 2, d / 2]; faceZ = cz + d / 2; eyeY = cy; faceW = w; faceH = h;
      if (detail) { var gx = cx - w * 0.2, gy = cy + h * 0.3; add('rbox', mul(FM, M4.trs(gx, gy, onFace(gx, gy), 0, w * 0.3, 0.02, 0.008, 0, 0.32)), [1, 1, 1, 1], 0.3); }   // (the sky caught in the glass)
    }
    function onFace(x, y) { if (!VIS) return faceZ + 0.004; var u = (x - VIS[0]) / VIS[3], v = (y - VIS[1]) / VIS[4]; return VIS[2] + VIS[5] * Math.sqrt(Math.max(0.03, 1 - u * u - v * v)) + 0.004; }
    // a strip of light set into a shell
    function led(m) { if (detail) add('rbox', m, LED, 0.9); }
    // ---- machined detail (close up): panel seams and bolts, vents, a bezel round a flat screen ----
    function seams(x, y, z, w, h, d, back) {
      if (!detail) return;
      (back ? [1, -1] : [1]).forEach(function (f) {
        add('box', T(x, y + h * 0.14, z + f * (d / 2 + 0.003), w * 0.5, 0.012, 0.012), SEAM, 0, 0);
        if (fine) [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { add('sph', T(x + sx * w * 0.32, y + sy * h * 0.3, z + f * (d / 2 + 0.004), 0.03, 0.03, 0.018), BOLT, 0, 9); }); });
      });
      if (fine) [-1, 1].forEach(function (sx) { for (var i = 0; i < 4; i++) add('box', T(x + sx * (w / 2 + 0.004), y - h * 0.1 + i * 0.05, z, 0.012, 0.02, d * 0.4), SEAM, 0, 0); });
    }
    function bezel(cx, cy, cz, w, hgt) {
      if (!detail) return;
      add('rbox', mul(FM, T(cx, cy, cz - 0.012, w + 0.08, hgt + 0.08, 0.05)), DK, 0, 0);
      add('rbox', mul(FM, T(cx - w * 0.26, cy + hgt * 0.34, cz + 0.035, w * 0.26, 0.016, 0.006)), [1, 1, 1, 1], 0.3);
    }
    function hand(m, s, closed) {   // a palm, three jointed fingers and a thumb (curled round anything held)
      add('rboxP', mul(m, T(0, -0.03, 0, 0.17, 0.14, 0.1)), DARK, 0, 9);
      add('rboxP', mul(m, T(0, 0.01, 0.0, 0.18, 0.07, 0.11)), c1, 0, 0);
      if (!fine) return;
      var curl = closed ? 1.25 : 0.35 + Math.sin(t * 1.3 + s) * 0.05;
      [-1, 0, 1].forEach(function (k) {
        var f = mul(m, M4.trs(k * 0.05, -0.09, 0.0, 0, 1, 1, 1, curl * 0.6, 0));
        add('cap2', mul(f, T(0, -0.035, 0, 0.042, 0.085, 0.042)), METAL, 0, 9);
        add('sph', mul(f, T(0, -0.075, 0, 0.044, 0.044, 0.044)), JOINT, 0, 9);
        var g = mul(f, M4.trs(0, -0.075, 0, 0, 1, 1, 1, curl * 0.8, 0)); add('cap2', mul(g, T(0, -0.03, 0, 0.038, 0.07, 0.038)), DARK, 0, 9);
      });
      var th = mul(m, M4.trs(s * -0.085, -0.04, 0.03, 0, 1, 1, 1, closed ? 0.9 : 0.4, s * 0.7)); add('cap2', mul(th, T(0, -0.04, 0, 0.045, 0.09, 0.045)), METAL, 0, 9);
    }
    // arms: a ball shoulder under a rounded pauldron; a slim chrome upper arm in a shell; a ringed elbow; a broad forearm gauntlet
    function armsBot(shX, shY, upper, lower, claw) {
      [-1, 1].forEach(function (s) {
        var waving = wave && s > 0, hold = pose.hold && s > 0;
        var rx = hold ? pose.hold[0] + 0.3 : waving ? -2.6 : (s < 0 ? -sw : sw) * 0.9 - air * 0.6, rz = hold ? pose.hold[1] : waving ? -(0.35 + Math.sin(t * 9) * 0.35) * s : (0.16 + air * 0.9) * -s;
        add('sph', T(s * shX, shY, 0, 0.25, 0.25, 0.25), JOINT, 0, 9);
        if (detail) { add('sph', T(s * (shX + 0.02), shY + 0.07, 0, 0.36, 0.24, 0.36, 0, 0, -s * 0.3), c1, 0, 0);   // (the pauldron, an edge of light round it)
          led(T(s * (shX + 0.1), shY + 0.02, 0, 0.012, 0.02, 0.3, 0, 0, -s * 0.3)); }
        var piv = M4.trs(s * shX, shY, 0, 0, 1, 1, 1, rx, rz);
        add('cyl', mul(piv, T(0, -upper / 2, 0, 0.11, upper, 0.11)), METAL, 0, 9);
        if (detail) add(capName(upper * 0.7 / 0.17), mul(piv, T(s * 0.02, -upper * 0.48, 0, 0.17, upper * 0.7, 0.17)), c2, 0, 0);
        var elbow = mul(piv, M4.trs(0, -upper, 0, 0, 1, 1, 1, -0.35 - walk * 0.2, 0));
        add('sph', mul(elbow, T(0, 0, 0, 0.16, 0.16, 0.16)), JOINT, 0, 9);
        if (detail) add('torus', mul(elbow, T(0, 0, 0, 0.2, 0.2, 0.2, 0, 0, Math.PI / 2)), DARK, 0, 9);
        add('tcyl', mul(elbow, T(0, -lower / 2, 0, 0.22, lower, 0.22)), c1, 0, 0);   // (the gauntlet, broadest at the wrist)
        if (detail) { add('torus', mul(elbow, T(0, -lower * 0.86, 0, 0.24, 0.24, 0.24)), DK, 0, 0); led(mul(elbow, T(0, -lower * 0.45, 0.106, 0.05, lower * 0.4, 0.012))); }
        if (claw) [-1, 1].forEach(function (k) { add('rboxP', mul(elbow, T(k * 0.07, -lower - 0.09, 0.02, 0.06, 0.2, 0.12, 0, 0, k * 0.25)), c3, 0, 0); });
        else if (detail) { add('cyl', mul(elbow, T(0, -lower - 0.02, 0, 0.12, 0.05, 0.12)), JOINT, 0, 9); hand(mul(elbow, M4.trs(0, -lower - 0.05, 0)), s, hold); }
        else add('sph', mul(elbow, T(0, -lower - 0.06, 0, 0.2, 0.2, 0.2)), c1, 0, 0);
        if (hold) pose.handM = mul(elbow, M4.trs(0, -lower - 0.06, 0));
      });
    }
    // legs: a ball hip; a chrome thigh in a rounded shell; a knee cap; a shin guard broadening to the ankle; a rounded boot with a sole
    function legsBot(hx, hy, upper, lower, foot) {
      [-1, 1].forEach(function (s) {
        var swing = (s < 0 ? sw : -sw) * 0.7 + air * 0.5;
        var piv = M4.trs(s * hx, hy, 0, 0, 1, 1, 1, swing, 0);
        add('sph', mul(piv, T(0, 0, 0, 0.22, 0.22, 0.22)), JOINT, 0, 9);
        add('cyl', mul(piv, T(0, -upper / 2, 0, 0.13, upper, 0.13)), METAL, 0, 9);
        if (detail) add(capName(upper * 0.78 / 0.2), mul(piv, T(0, -upper * 0.46, 0.01, 0.2, upper * 0.78, 0.2)), c2, 0, 0);
        var knee = mul(piv, M4.trs(0, -upper, 0, 0, 1, 1, 1, Math.max(0, -swing) * 0.6 + air * 0.4, 0));
        add('sph', mul(knee, T(0, 0, 0, 0.18, 0.18, 0.18)), JOINT, 0, 9);
        if (detail) add('sph', mul(knee, T(0, 0.01, 0.08, 0.17, 0.15, 0.09)), c1, 0, 0);   // (kneecap)
        add('tcyl', mul(knee, T(0, -lower / 2, 0, 0.21, lower, 0.21)), c1, 0, 0);
        if (detail) led(mul(knee, T(s * 0.0, -lower * 0.5, 0.103, 0.04, lower * 0.45, 0.012)));
        if (fine) add('cyl', mul(knee, T(0, -lower * 0.5, -0.095, 0.04, lower * 0.75, 0.04)), BOLT, 0, 9);
        if (detail) add('cyl', mul(knee, T(0, -lower + 0.01, 0, 0.14, 0.05, 0.14)), JOINT, 0, 9);   // (ankle)
        add('rboxP', mul(knee, T(0, -lower - 0.04, 0.07, foot[0], foot[1], foot[2])), c3, 0, 0);
        if (detail) { add('rboxP', mul(knee, T(0, -lower - 0.04 - foot[1] / 2, 0.07, foot[0] + 0.01, 0.045, foot[2] + 0.01)), RUBBER, 0, 0);
          add('sph', mul(knee, T(0, -lower - 0.02, 0.07 + foot[2] * 0.34, foot[0] * 0.92, foot[1] * 0.9, foot[2] * 0.36)), DK, 0, 0); }   // (toe cap)
      });
    }
    var bodyType = { bean: 'bot', pill: 'mech', blob: 'drone' }[b] || b;
    if (bodyType === 'rover') {
      // a low chassis on four big tyres on swing arms; a rounded torso on a telescopic column; a wide head with a curved visor
      var spin = (pose.dist || t * walk * 8);
      add('rboxS', T(0, 0.46 + y0 * 0.3, 0, 0.92, 0.26, 1.2), DARK, 0, 9);
      add('rboxP', T(0, 0.6 + y0 * 0.3, 0, 0.8, 0.12, 1.0), c2, 0, 0);
      if (detail) [-1, 1].forEach(function (e) { led(T(0, 0.5 + y0 * 0.3, e * 0.605, 0.6, 0.03, 0.012)); });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (w) {
        var wm = T(w[0] * 0.58, 0.32, w[1] * 0.42, 1, 1, 1, 0, spin * w[0], 0);
        add('cyl', mul(wm, T(0, 0, 0, 0.56, 0.22, 0.56, 0, 0, Math.PI / 2)), RUBBER, 0, 0);
        add('torus', mul(wm, T(w[0] * 0.0, 0, 0, 0.58, 0.58, 0.58, 0, 0, Math.PI / 2)), hex('#15181c'), 0, 0);
        add('cyl', mul(wm, T(w[0] * 0.1, 0, 0, 0.3, 0.04, 0.3, 0, 0, Math.PI / 2)), c3, 0, 9);
        if (detail) for (var sp = 0; sp < 5; sp++) add('box', mul(wm, T(w[0] * 0.112, 0, 0, 0.012, 0.26, 0.04, 0, sp * 1.2566, 0)), JOINT, 0, 9);
        if (detail) add('rboxS', T(w[0] * 0.4, 0.4, w[1] * 0.42, 0.18, 0.06, 0.08), METAL, 0, 9);   // (the swing arm)
      });
      add('rboxP', T(0, 1.0 + y0, 0, 0.8 * breathe, 0.62 * sy, 0.6), c1, 0, 0);
      if (detail) { add('rboxP', T(0, 1.02 + y0, 0.2, 0.62, 0.42, 0.24), c2, 0, 0); seams(0, 1.0 + y0, 0, 0.8, 0.62, 0.6, true); }
      add('cyl', T(0, 1.38 + y0, 0, 0.2, 0.22, 0.2), METAL, 0, 9); if (detail) add('cyl', T(0, 1.3 + y0, 0, 0.26, 0.08, 0.26), JOINT, 0, 9);
      add('rboxP', T(0, 1.72 + y0, 0, 0.86, 0.5, 0.6), c1, 0, 0);
      if (detail) { add('rboxP', T(0, 1.95 + y0, -0.02, 0.7, 0.08, 0.5), shade(c1, 0.82), 0, 0); [-1, 1].forEach(function (e) { add('cyl', T(e * 0.45, 1.72 + y0, 0, 0.18, 0.06, 0.18, 0, 0, Math.PI / 2), c3, 0, 9); led(T(e * 0.482, 1.72 + y0, 0, 0.012, 0.08, 0.08)); }); }
      visor(0, 1.71 + y0, 0.12, 0.74, 0.38, 0.4);
      armsBot(0.5, 1.18 + y0, 0.28, 0.26, true);
      head = 2.0 + y0; midY = 1.0 + y0; by = 1.0 + y0; bz = -0.33; bodyR = 0.42;
    } else if (bodyType === 'drone') {
      // a glossy orb hovering under four ducted fans, a band of light round its middle, a curved visor, two little grabber arms
      hover = 0.55 + Math.sin(t * 2.4) * 0.12; var hy = 1.15 + hover;
      add('sph', T(0, hy, 0, 1.08 * breathe, 1.0 * sy, 1.06 * breathe), c1, 0, 0);
      add('sph', T(0, hy + 0.36, 0, 0.62, 0.3, 0.62), shade(c1, 0.82), 0, 0);   // (the top hatch)
      add('torus', T(0, hy - 0.04, 0, 1.16, 1.0, 1.16), c2, 0, 0);
      if (detail) { add('torus', T(0, hy - 0.04, 0, 1.13, 0.4, 1.13), LED, 0.9); seams(0, hy - 0.35, 0, 0.7, 0.3, 0.9, true); }
      visor(0, hy + 0.06, 0.2, 0.78, 0.46, 0.62);
      [0, 1, 2, 3].forEach(function (k) {
        var a = k * Math.PI / 2 + Math.PI / 4, ax = Math.sin(a), az = Math.cos(a);
        add('rboxS', T(ax * 0.5, hy + 0.36, az * 0.5, 0.08, 0.06, 0.46, a), METAL, 0, 9);
        add('torus', T(ax * 0.78, hy + 0.42, az * 0.78, 0.46, 0.5, 0.46), DARK, 0, 9);   // (the duct)
        add('cyl', T(ax * 0.78, hy + 0.42, az * 0.78, 0.08, 0.1, 0.08), JOINT, 0, 9);
        add('rbox', T(ax * 0.78, hy + 0.44, az * 0.78, 0.38, 0.015, 0.06, t * 30 + k), hex('#dfe6e9', 0.2), 0, 9);
        if (detail) add('sph', T(ax * 0.98, hy + 0.42, az * 0.98, 0.04, 0.04, 0.04), k < 2 ? [1, 0.2, 0.25, 1] : [0.3, 1, 0.5, 1], 1);   // (navigation lights)
      });
      add('cyl', T(0, hy - 0.6, 0, 0.36, 0.2, 0.36, 0, Math.PI), DARK, 0, 9);
      add('sph', T(0, hy - 0.7, 0, 0.24, 0.1, 0.24), [iris[0], iris[1], iris[2], 1], 1);
      [-1, 1].forEach(function (s) {
        var piv = M4.trs(s * 0.48, hy - 0.22, 0.14, 0, 1, 1, 1, wave && s > 0 ? -2.4 : -0.3 + Math.sin(t * 3 + s) * 0.15, s * -0.4);
        add('sph', mul(piv, T(0, 0, 0, 0.13, 0.13, 0.13)), JOINT, 0, 9);
        add('cap3', mul(piv, T(0, -0.18, 0, 0.08, 0.32, 0.08)), METAL, 0, 9);
        [-1, 1].forEach(function (k) { add('rboxP', mul(piv, T(k * 0.05, -0.42, 0, 0.05, 0.16, 0.08, 0, 0, k * 0.3)), c3, 0, 0); });
      });
      head = hy + 0.6; midY = hy; by = hy; bz = -0.5; bodyR = 0.55;
    } else if (bodyType === 'tank') {
      // two tracked units (road wheels, sprockets, treads that run as it drives) under a sloped hull and a domed turret head
      var tr = (t * walk * 3) % 0.2;
      [-1, 1].forEach(function (s) {
        add('rboxP', T(s * 0.58, 0.32, 0, 0.34, 0.56, 1.3), RUBBER, 0, 0);
        if (detail) for (var q = 0; q < 6; q++) add('box', T(s * 0.58, 0.6, -0.5 + q * 0.2 + tr, 0.35, 0.03, 0.07), hex('#0f1215'), 0, 9);   // (treads running over the top)
        [-0.46, -0.15, 0.15, 0.46].forEach(function (z) { add('cyl', T(s * 0.77, 0.3, z, 0.26, 0.04, 0.26, 0, 0, Math.PI / 2), c3, 0, 9); if (detail) add('cyl', T(s * 0.79, 0.3, z, 0.08, 0.02, 0.08, 0, 0, Math.PI / 2), JOINT, 0, 9); });
        add('rboxS', T(s * 0.58, 0.62, 0, 0.4, 0.06, 1.16), c2, 0, 0);   // (the track guard)
      });
      add('rboxS', T(0, 0.86 + y0, 0, 1.0 * breathe, 0.5 * sy, 1.04), DK, 0, 0);
      add('rboxP', T(0, 1.06 + y0, 0.02, 1.1 * breathe, 0.62 * sy, 0.9, 0, -0.12), c1, 0, 0);   // (the hull, sloped back)
      if (detail) { led(T(0, 1.2 + y0, 0.47, 0.7, 0.02, 0.012)); seams(0, 1.0 + y0, 0, 1.1, 0.6, 0.9, true); }
      add('sph', T(0, 1.56 + y0, 0, 0.86, 0.66, 0.8), c2, 0, 0);
      add('torus', T(0, 1.4 + y0, 0, 0.88, 0.5, 0.82), JOINT, 0, 9);
      visor(0, 1.6 + y0, 0.14, 0.62, 0.3, 0.56);
      armsBot(0.72, 1.18 + y0, 0.3, 0.32, true);
      head = 1.88 + y0; midY = 1.0 + y0; by = 1.05 + y0; bz = -0.48; bodyR = 0.6;
    } else if (bodyType === 'mech') {
      // tall and slender: long jointed legs, a narrow ringed waist, a broad chest under a white plate, a small round head with a
      //  visor band
      legsBot(0.21, 1.0 + y0, 0.46, 0.46, [0.27, 0.12, 0.44]);
      add('rboxP', T(0, 1.02 + y0, 0, 0.56, 0.18, 0.4), JOINT, 0, 9);
      add('cyl', T(0, 1.2 + y0, 0, 0.2, 0.28, 0.2), METAL, 0, 9);
      if (detail) [1.15, 1.22, 1.29].forEach(function (yy) { add('torus', T(0, yy + y0, 0, 0.28, 0.24, 0.26), RUBBER, 0, 0); });
      add('sph', T(0, 1.58 + y0, 0, 0.8 * breathe, 0.58 * sy, 0.54 * breathe), c1, 0, 0);
      add('sph', T(0, 1.62 + y0, 0.1, 0.56, 0.38, 0.38), c2, 0, 0);
      if (detail) { led(T(0, 1.5 + y0, 0.285, 0.3, 0.018, 0.012)); seams(0, 1.58 + y0, 0, 0.8, 0.5, 0.54, true); }
      add('cyl', T(0, 1.9 + y0, 0, 0.13, 0.14, 0.13), METAL, 0, 9);
      FM = M4.trs(0, 0, 0, Math.sin(t * 1.1) * 0.15);
      add('sph', mul(FM, T(0, 2.16 + y0, 0, 0.56, 0.5, 0.54)), c1, 0, 0);
      visor(0, 2.15 + y0, 0.08, 0.5, 0.26, 0.46);
      [-1, 1].forEach(function (s) { add('cyl', mul(FM, T(s * 0.28, 2.16 + y0, 0, 0.13, 0.08, 0.13, 0, 0, Math.PI / 2)), c3, 0, 9);
        add('cyl', mul(FM, T(s * 0.3, 2.36 + y0, -0.04, 0.025, 0.36, 0.025, 0, 0, -s * 0.2)), METAL, 0, 9); add('sph', mul(FM, T(s * 0.335, 2.55 + y0, -0.04, 0.07, 0.07, 0.07)), c3, 1); });
      armsBot(0.45, 1.72 + y0, 0.34, 0.32, false);
      head = 2.42 + y0; midY = 1.58 + y0; by = 1.58 + y0; bz = -0.3; bodyR = 0.36;
    } else if (bodyType === 'cube') {
      // a bevelled cube on short legs: a big flat screen set in its face, side panels, a carry handle, lights at the corners
      legsBot(0.26, 0.5 + y0, 0.2, 0.2, [0.3, 0.14, 0.4]);
      add('rboxS', T(0, 1.08 + y0, 0, 1.1 * breathe, 1.06 * sy, 1.0 * breathe), c1, 0, 0);
      if (detail) { [-1, 1].forEach(function (e) { add('rboxS', T(e * 0.555, 1.06 + y0, 0, 0.03, 0.84, 0.8), c2, 0, 0); led(T(e * 0.556, 1.06 + y0, 0.43, 0.012, 0.8, 0.02)); });
        add('rboxS', T(0, 1.63 + y0, 0, 0.5, 0.06, 0.12), JOINT, 0, 9); [-1, 1].forEach(function (e) { add('cyl', T(e * 0.25, 1.6 + y0, 0, 0.06, 0.08, 0.06), METAL, 0, 9); });
        seams(0, 0.82 + y0, 0, 1.1, 0.3, 1.0, true); }
      screen(0, 1.18 + y0, 0.5, 0.84, 0.56); bezel(0, 1.18 + y0, 0.5, 0.84, 0.56);
      armsBot(0.64, 1.06 + y0, 0.22, 0.22, false);
      head = 1.62 + y0; midY = 0.82 + y0; by = 1.05 + y0; bz = -0.55; bodyR = 0.56; eyeGap = 0.2;
    } else {   // 'bot' - the classic humanoid
      // a rounded egg of a body with a white chest plate and a core light; a ringed rubber waist over a hip block; a round helmet with
      //  a wrap-round visor, ear pods and an aerial
      legsBot(0.21, 0.68 + y0, 0.29, 0.29, [0.28, 0.13, 0.42]);
      add('rboxP', T(0, 0.7 + y0, 0, 0.52, 0.2, 0.38), JOINT, 0, 9);
      if (detail) { add('rboxP', T(0, 0.76 + y0, 0.01, 0.6, 0.1, 0.42), c2, 0, 0); [0.84, 0.9].forEach(function (yy) { add('torus', T(0, yy + y0, 0, 0.5, 0.5, 0.4), RUBBER, 0, 0); }); }
      add('sph', T(0, 1.1 + y0, -0.01, 0.92 * breathe, 0.68 * sy, 0.64 * breathe), c1, 0, 0);
      add('sph', T(0, 1.14 + y0, 0.12, 0.7, 0.46, 0.4), c2, 0, 0);
      if (detail) { if ((look.pattern || 'belly') !== 'belly') { add('torus', T(0, 1.16 + y0, 0.315, 0.2, 0.2, 0.2, 0, Math.PI / 2), DK, 0, 9); add('sph', T(0, 1.16 + y0, 0.31, 0.13, 0.13, 0.05), LED, 1);   // (the core light)
          led(T(-0.24, 1.0 + y0, 0.27, 0.14, 0.014, 0.012, 0.5)); led(T(0.24, 1.0 + y0, 0.27, 0.14, 0.014, 0.012, -0.5)); }
        add('torus', T(0, 1.42 + y0, 0, 0.44, 0.44, 0.44), JOINT, 0, 9); seams(0, 1.1 + y0, 0, 0.9, 0.6, 0.62, false);
        if (look.back === 'none' || !look.back) { add('rboxP', T(0, 1.08 + y0, -0.34, 0.46, 0.46, 0.16), DARK, 0, 9); add('box', T(0, 1.22 + y0, -0.42, 0.26, 0.022, 0.01), LED, 1); } }
      add('cyl', T(0, 1.48 + y0, 0, 0.2, 0.16, 0.2), METAL, 0, 9);
      if (fine) [-1, 1].forEach(function (k) { add('cyl', T(k * 0.07, 1.48 + y0, -0.06, 0.035, 0.2, 0.035, 0, 0, k * 0.15), DARK, 0, 9); });   // (cables up the neck)
      FM = M4.trs(0, 0, 0, Math.sin(t * 1.1) * 0.12);
      add('sph', mul(FM, T(0, 1.8 + y0, 0, 0.84, 0.7, 0.78)), c1, 0, 0);
      if (detail) add('sph', mul(FM, T(0, 1.9 + y0, -0.04, 0.66, 0.44, 0.62)), shade(c1, 0.86), 0, 0);   // (the crown)
      visor(0, 1.78 + y0, 0.1, 0.74, 0.5, 0.62);
      [-1, 1].forEach(function (s) { add('cyl', mul(FM, T(s * 0.42, 1.8 + y0, -0.02, 0.22, 0.08, 0.22, 0, 0, Math.PI / 2)), c3, 0, 9);
        if (detail) { add('torus', mul(FM, T(s * 0.46, 1.8 + y0, -0.02, 0.2, 0.2, 0.2, 0, 0, Math.PI / 2)), DARK, 0, 9); add('sph', mul(FM, T(s * 0.465, 1.8 + y0, -0.02, 0.06, 0.06, 0.06)), LED, 1); } });
      if (fine && (look.hat === 'none' || !look.hat)) { add('cyl', mul(FM, T(0.22, 2.2 + y0, -0.1, 0.022, 0.24, 0.022)), METAL, 0, 9); add('sph', mul(FM, T(0.22, 2.33 + y0, -0.1, 0.045, 0.045, 0.045)), LED, 1); }
      armsBot(0.56, 1.28 + y0, 0.28, 0.28, false);
      head = 2.1 + y0; midY = 1.08 + y0; by = 1.06 + y0; bz = -0.34; bodyR = 0.48;
    }

    // ---------- patterns (chest designs) ----------
    var pat = look.pattern || 'belly', front = bodyType === 'drone' ? 0.5 : bodyType === 'mech' ? 0.3 : bodyType === 'cube' ? 0.52 : bodyType === 'tank' ? 0.48 : bodyType === 'rover' ? 0.32 : 0.33;
    var chestY = bodyType === 'cube' ? midY : midY + (bodyType === 'drone' ? -0.3 : -0.02);
    if (pat === 'belly' && detail) {   // chest screen with a live equaliser
      add('rbox', M4.trs(0, chestY, front, 0, 0.46, 0.3, 0.04), GLASS, 0, 10);
      for (var e = 0; e < 4; e++) add('rbox', M4.trs(-0.15 + e * 0.1, chestY - 0.08 + (0.04 + Math.abs(Math.sin(t * (2.3 + e) + e)) * 0.1) / 2, front + 0.025, 0, 0.06, 0.04 + Math.abs(Math.sin(t * (2.3 + e) + e)) * 0.1, 0.02), c2, 1);
    } else if (pat === 'stripes') {
      [-1, 0, 1].forEach(function (k) { add('rbox', M4.trs(k * 0.14, chestY, front + 0.01, 0, 0.07, 0.36, 0.03, 0, 0.5), c2, 0, 0); });
    } else if (pat === 'hoops') {   // rugby jersey hoops, front and back, and a squad number
      [0.15, -0.03, -0.21].forEach(function (yy) { [-1, 1].forEach(function (e) { add('rbox', M4.trs(0, chestY + yy, e * (front + 0.012), 0, 0.6, 0.08, 0.03), c2, 0, 0); }); });
      if (detail) add('rbox', M4.trs(0, chestY + 0.06, -(front + 0.03), 0, 0.2, 0.2, 0.02), c2, 0, 0);
    } else if (pat === 'spots' && detail) {
      [[-0.18, 0.12], [0.18, 0.12], [-0.18, -0.12], [0.18, -0.12], [0, 0]].forEach(function (r) { add('sph', M4.trs(r[0], chestY + r[1], front + 0.005, 0, 0.08, 0.08, 0.05), c2, 0, 9); });
    } else if (pat === 'overalls') {
      add('rbox', M4.trs(0, chestY - 0.05, front - 0.01, 0, 0.5, 0.42, 0.06), c2, 0, 0);
      add('sph', M4.trs(0, chestY + 0.02, front + 0.03, 0, 0.12, 0.12, 0.06), c3, 0.6);
    }

    // ---------- face: glowing eyes on the glass, each with a soft halo and a catch-light; a mouth that lights as it talks ----------
    var blink = (Math.sin(t * 0.83 + (pose.seed || 0) * 2.1) > 0.975) ? 0.1 : 1;
    var lookX = Math.max(-1, Math.min(1, pose.lookX || 0)) * faceW * 0.1, eyes = look.eyes, glow = [iris[0], iris[1], iris[2], 1], halo = [iris[0] * 0.5, iris[1] * 0.5, iris[2] * 0.5, 1], ex = eyeGap * faceW / 0.7;
    function F(x, y, dz, sx, sy, sz, rx, rz) { return mul(FM, M4.trs(x, y, onFace(x, y) + (dz || 0), 0, sx, sy, sz, rx || 0, rz || 0)); }
    if (eyes === 'happy') [-1, 1].forEach(function (s) { add('arc', F(s * ex + lookX, eyeY - 0.05, 0, 0.16, 0.16, 0.16, 0, Math.PI), glow, 1); });
    else if (eyes === 'one') { if (detail) add('sph', F(lookX, eyeY, -0.004, 0.36, 0.36 * blink, 0.03), halo, 0.75); add('sph', F(lookX, eyeY, 0.004, 0.24, 0.24 * blink, 0.05), glow, 1);
      if (detail) { add('sph', F(lookX, eyeY, 0.01, 0.1, 0.1 * blink, 0.03), [1, 1, 1, 1], 1); add('torus', F(lookX, eyeY, -0.01, 0.34, 0.34, 0.34, Math.PI / 2), METAL, 0, 9); } }
    else if (eyes === 'visor') { if (detail) add('rbox', F(0, eyeY, -0.004, faceW * 0.84, 0.17, 0.02), halo, 0.7); add('rbox', F(0, eyeY, 0.002, faceW * 0.76, 0.09 * blink, 0.03), glow, 1); }
    else if (eyes === 'cool') { [-1, 1].forEach(function (s) { add('rbox', F(s * ex, eyeY + 0.02, 0.01, 0.24, 0.12, 0.04), hex('#111418'), 0, 10); add('rbox', F(s * ex + 0.05, eyeY + 0.05, 0.035, 0.05, 0.02, 0.01), [1, 1, 1, 1], 1); });
      add('rbox', F(0, eyeY + 0.04, 0.01, 0.1, 0.025, 0.03), hex('#111418'), 0, 10); }
    else [-1, 1].forEach(function (s) {
      var k = Math.min(1, faceH / 0.42, faceW / 0.62), sl = eyes === 'sleepy', eh = (sl ? 0.055 : 0.17) * blink * k, xx = s * ex + lookX, yy = eyeY + (sl ? -0.03 : 0.01) * k;   // (sized to the face they are on)
      if (detail) add('sph', F(xx, yy, -0.004, 0.2 * k, eh + 0.07 * k, 0.02), halo, 0.75);
      add('sph', F(xx, yy, 0.002, 0.125 * k, eh, 0.035), glow, 1);
      if (detail && blink > 0.5 && !sl) add('sph', F(xx + 0.028 * k, yy + 0.045 * k, 0.012, 0.032 * k, 0.032 * k, 0.012), [1, 1, 1, 1], 1);
    });
    if (detail && faceH > 0.3) {
      if (pose.talk) add('rbox', F(0, eyeY - faceH * 0.3, 0.002, 0.18, 0.025 + Math.abs(Math.sin(t * 14)) * 0.06, 0.02), glow, 1);
      else if (eyes !== 'visor') add('arc', F(0, eyeY - faceH * 0.25, 0, 0.13, 0.09, 0.13), glow, 0.8);
    }

    // ---------- hats & hair ----------
    var h = look.hat, hy = head; function addH(mesh, m, c, g, mat) { add(mesh, mul(FM, m), c, g, mat); }
    if (h === 'quiff') { addH('sph', M4.trs(0, hy - 0.06, -0.05, 0, 0.78, 0.36, 0.76), c3); addH('sph', M4.trs(0, hy + 0.12, 0.2, 0, 0.42, 0.34, 0.5, -0.5), c3); }
    else if (h === 'spikes') { addH('sph', M4.trs(0, hy - 0.08, -0.02, 0, 0.8, 0.32, 0.78), c3); for (var k = 0; k < 6; k++) { var a = (k - 2.5) * 0.36; addH('cone', M4.trs(Math.sin(a) * 0.24, hy + 0.12, Math.cos(a) * 0.1 - 0.05, 0, 0.2, 0.36, 0.2, -0.3, -a * 0.6), c3); } }
    else if (h === 'bun') { addH('sph', M4.trs(0, hy - 0.08, -0.04, 0, 0.82, 0.34, 0.8), c3); addH('sph', M4.trs(0, hy + 0.16, -0.08, 0, 0.34, 0.32, 0.34), c3); addH('torus', M4.trs(0, hy + 0.04, -0.08, 0, 0.3, 0.3, 0.3), hex('#ff6b81')); }
    else if (h === 'cap') { addH('sph', M4.trs(0, hy - 0.08, 0, 0, 0.7, 0.42, 0.7), c3); addH('rbox', M4.trs(0, hy - 0.13, 0.36, 0, 0.52, 0.05, 0.38), c3); if (detail) addH('sph', M4.trs(0, hy + 0.12, 0, 0, 0.08, 0.06, 0.08), shade(c3, 0.7)); }
    else if (h === 'beanie') { addH('sph', M4.trs(0, hy - 0.06, 0, 0, 0.74, 0.52, 0.74), c3); addH('cyl', M4.trs(0, hy - 0.2, 0, 0, 0.76, 0.12, 0.76), shade(c3, 0.8)); addH('sph', M4.trs(0, hy + 0.24, 0, 0, 0.22, 0.22, 0.22), WHITE); }
    else if (h === 'tophat') { addH('cyl', M4.trs(0, hy - 0.08, 0, 0, 0.92, 0.06, 0.92), BLACK); addH('cyl', M4.trs(0, hy + 0.2, 0, 0, 0.56, 0.55, 0.56), BLACK); addH('cyl', M4.trs(0, hy + 0.0, 0, 0, 0.57, 0.1, 0.57), c3); }
    else if (h === 'antenna') { addH('cyl', M4.trs(0, hy + 0.15, 0, 0, 0.05, 0.45, 0.05), hex('#8395a7'), 0, 9); addH('sph', M4.trs(0, hy + 0.42, 0, 0, 0.16, 0.16, 0.16), c3, 1); }
    else if (h === 'headphones') { addH('torus', M4.trs(0, hy - 0.35, 0, 0, 1.0, 1.0, 1.0, 0, Math.PI / 2), BLACK); [-0.5, 0.5].forEach(function (x) { addH('cyl', M4.trs(x, eyeY + 0.05, 0, 0, 0.14, 0.32, 0.32, 0, Math.PI / 2), c3); }); }
    else if (h === 'crown') { addH('cyl', M4.trs(0, hy + 0.05, 0, 0, 0.6, 0.25, 0.6), hex('#feca57', 0.3), 0, 9); for (var q = 0; q < 5; q++) { var aq = q / 5 * Math.PI * 2; addH('cone', M4.trs(Math.sin(aq) * 0.26, hy + 0.28, Math.cos(aq) * 0.26, 0, 0.14, 0.24, 0.14), hex('#feca57', 0.3), 0, 9); addH('sph', M4.trs(Math.sin(aq) * 0.3, hy + 0.06, Math.cos(aq) * 0.3, 0, 0.07, 0.07, 0.07), hex(['#ee5253', '#54a0ff', '#1dd1a1', '#ff9ff3', '#ee5253'][q]), 0.5); } }
    else if (h === 'cone') { addH('cone', M4.trs(0, hy + 0.25, 0, 0, 0.6, 0.8, 0.6), hex('#ff9f43')); addH('cyl', M4.trs(0, hy + 0.2, 0, 0, 0.45, 0.12, 0.45), WHITE); addH('rbox', M4.trs(0, hy - 0.12, 0, 0, 0.7, 0.06, 0.7), hex('#ff9f43')); }
    else if (h === 'propeller') { addH('sph', M4.trs(0, hy - 0.08, 0, 0, 0.68, 0.42, 0.68), c3); addH('cyl', M4.trs(0, hy + 0.18, 0, 0, 0.05, 0.2, 0.05), BLACK); addH('rbox', M4.trs(0, hy + 0.28, 0, t * 18, 0.95, 0.03, 0.14), hex('#ff6b81')); }
    else if (h === 'halo') { addH('torus', M4.trs(0, hy + 0.3 + Math.sin(t * 3) * 0.04, 0, 0, 0.6, 0.6, 0.6), hex('#feca57', 1), 1); }
    else if (h === 'wizard') { addH('cone', M4.trs(0, hy + 0.35, 0, 0, 0.72, 1.0, 0.72, -0.15), hex('#5f27cd')); addH('cyl', M4.trs(0, hy - 0.12, 0, 0, 1.02, 0.05, 1.02), hex('#5f27cd')); addH('octa', M4.trs(0.1, hy + 0.3, 0.3, t, 0.16, 0.16, 0.16), hex('#feca57', 1), 1); }
    else if (h === 'grad') { addH('sph', M4.trs(0, hy - 0.08, 0, 0, 0.64, 0.36, 0.64), BLACK); addH('rbox', M4.trs(0, hy + 0.06, 0, Math.PI / 4, 0.86, 0.05, 0.86), BLACK); addH('cyl', M4.trs(0.35, hy - 0.08, 0.1, 0, 0.03, 0.3, 0.03), hex('#feca57', 0.5)); }

    // ---------- back items ----------
    var bk = look.back;
    if (bk === 'pack') { add('rbox', M4.trs(0, by, bz - 0.12, 0, 0.58, 0.68, 0.32), c3); add('rbox', M4.trs(0, by - 0.12, bz - 0.29, 0, 0.42, 0.26, 0.08), shade(c3, 0.8)); }
    else if (bk === 'cape') add('rbox', M4.trs(0, by - 0.1, bz - 0.05 - walk * 0.15, 0, 0.86, 1.15, 0.05, 0.15 + walk * 0.5 + air * 0.4), c3);
    else if (bk === 'wings') { [-1, 1].forEach(function (s) { add('sph', M4.trs(s * 0.48, by + 0.2, bz - 0.1, 0, 0.85, 0.45, 0.08, 0, s * (0.4 + Math.sin(t * (air ? 20 : 3)) * 0.25)), hex('#ffffff', 0.4)); }); }
    else if (bk === 'jet') { [-0.18, 0.18].forEach(function (x) { add('cap1.75', M4.trs(x, by, bz - 0.14, 0, 0.26, 0.26, 0.26), hex('#8395a7'), 0, 9); if (air) add('cone', M4.trs(x, by - 0.45, bz - 0.14, 0, 0.22, 0.4 + Math.random() * 0.2, 0.22, Math.PI), hex('#ff9f43', 1), 1); }); }
    return L;
  }

  var CB = { t: -1, cur: [], thr: 1e9, thrF: 1e9 };   // (last frame's robots' distances: the detail budget)
  function draw(R, look, pose, x, y, z, ry) {
    var s = (look.scale || 1), shadowPass = R.pass === 'shadow', GLOSS = !!(BC.MAT && BC.MAT.gloss), TOY = !!(BC.MAT && BC.MAT.toy);
    var dist = R.camEye ? Math.hypot(x - R.camEye[0], z - R.camEye[2]) : 0;
    pose.detail = !shadowPass && dist < 45; pose.fine = dist < 16;   // (the shells and pauldrons are part of the shape now: kept on further out, so nothing pops as you walk up)
    // (a crowd - two rugby squads training, the Boat Club's crew - is drawn in full only for the nearest: the ten nearest robots get
    //  their detail and ink line, the four nearest their fine parts, the rest their plain shape. Two squads in view at once had cost
    //  over a thousand extra draws a frame by the pitches)
    if (!shadowPass) { if (R.t !== CB.t) { var a0 = CB.cur.sort(function (p1, p2) { return p1 - p2; }); CB.thr = a0.length > 10 ? a0[9] + 0.01 : 1e9; CB.thrF = a0.length > 4 ? a0[3] + 0.01 : 1e9; CB.cur = []; CB.t = R.t; }
      CB.cur.push(dist); if (dist > CB.thr) pose.detail = false; if (dist > CB.thrF) pose.fine = false; }
    var lean = Math.min(0.22, (pose.walk || 0) * 0.16) - (pose.air || 0) * 0.04 + Math.max(-0.12, Math.min(0.18, (pose.slope || 0) * 0.35 * Math.min(1, (pose.walk || 0) * 2)));   // lean into hills
    var W = M4.trs(x, y, z, ry, s, s, s, lean);
    pose.handM = null;
    var L = parts(look, pose);
    if (pose.handM) { var hm = M4.mul(W, pose.handM); pose.handW = [hm[12], hm[13], hm[14]]; pose.handMW = hm; } else { pose.handW = null; pose.handMW = null; }
    for (var i = 0; i < L.length; i++) {
      var p = L[i], mesh = R.meshCache[p[0]];
      if (!mesh) continue;
      var c = p[2], lu = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11), dq = (p[3] > 0 || (c[3] || 0) > 0) ? 0 : (TOY ? -0.12 : 0.14);   // (v181: the toy look - a little richer colour, not less)   // (painted shells a touch less saturated and lighter-handed than toy plastic; lights untouched)
      TMP[0] = Math.max(0, Math.min(1, (c[0] + (lu - c[0]) * dq) * (1 - Math.max(0, dq) * 0.3))); TMP[1] = Math.max(0, Math.min(1, (c[1] + (lu - c[1]) * dq) * (1 - Math.max(0, dq) * 0.3))); TMP[2] = Math.max(0, Math.min(1, (c[2] + (lu - c[2]) * dq) * (1 - Math.max(0, dq) * 0.3)));
      R.draw(mesh, M4.mul(W, p[1]), TMP, Math.max(p[3], c[3] || 0), TOY ? (p[4] === 9 ? 29 : p[4] === 0 ? 28 : p[4]) : GLOSS ? (p[4] === 9 ? 25 : p[4] === 0 ? 26 : p[4]) : p[4]);   // (polished metal and a gloss shell where the renderer has them)
    }
    // the cartoon ink line round the robot: each body part drawn again a little larger, inside out, in a dark ink
    var inkA = R.env ? Math.max(R.env.ink || 0, TOY ? 0.22 : 0) : 0;   // (v181: the characters keep a fine ink line in every style)
    if (!shadowPass && pose.detail && R.cullFront && inkA > 0.05) {
      R.cullFront(true);
      for (var k = 0; k < L.length; k++) { var q = L[k], ms = R.meshCache[q[0]]; if (!ms || q[3] > 0 || (q[2][3] || 0) > 0) continue;
        var m = q[1], sz = Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6]), Math.hypot(m[8], m[9], m[10])); if (sz < 0.07) continue;
        var g = 1 + Math.min(0.12, 0.035 / sz) * Math.min(1, inkA / 0.3); R.draw(ms, M4.mul(W, M4.mul(m, M4.trs(0, 0, 0, 0, g, g, g))), INK, 1, q[4]); }
      R.cullFront(false);
    }
  }
  var INK = [0.09, 0.08, 0.12, 1];
  function init(R) {
    R.prim('box', P.box()); R.prim('sphere', P.sphere(14)); R.prim('cyl', P.cyl(18)); R.prim('cone', P.cone(14)); R.prim('torus', P.torus(22, 0.12)); R.prim('octa', P.octa());
    R.prim('disc', P.cyl(24, 1, 1, true));
    R.prim('sph', P.sphere(26));
    R.prim('rbox', rbox(0.22)); R.prim('rboxS', rbox(0.08)); R.prim('rboxP', rbox(0.42)); R.prim('tcyl', P.cyl(22, 0.74, 1, true));
    R.prim('arc', arc(-Math.PI + 0.55, -0.55, 0.09));
    CAPS.forEach(function (c) { R.prim('cap' + c, capsule(c)); });
  }

  BC.Char = { OPTIONS: OPTIONS, defaultLook: defaultLook, draw: draw, init: init, parts: parts };
})();
