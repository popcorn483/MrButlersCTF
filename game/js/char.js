/* Byte City — characters. Four original body styles built from simple shapes,
   with colours, eyes, hats, back items and trails. Used for the player and every NPC. */
(function () {
  'use strict';
  var M4 = BC.M4, P = BC.P, hex = BC.hex;

  var OPTIONS = {
    body: [
      { id: 'bean', name: 'Jelly Bean' }, { id: 'bot', name: 'Robot' }, { id: 'cube', name: 'Cube Buddy' }, { id: 'blob', name: 'Blob' }, { id: 'pill', name: 'Tall Pill' }
    ],
    eyes: [{ id: 'two', name: 'Two eyes' }, { id: 'one', name: 'One big eye' }, { id: 'visor', name: 'Visor' }, { id: 'sleepy', name: 'Sleepy' }, { id: 'happy', name: 'Happy ^^' }],
    hat: [
      { id: 'none', name: 'No hat' }, { id: 'cap', name: 'Cap' }, { id: 'beanie', name: 'Beanie' }, { id: 'tophat', name: 'Top hat' }, { id: 'antenna', name: 'Antenna' },
      { id: 'headphones', name: 'Headphones' }, { id: 'crown', name: 'Crown', cost: 300 }, { id: 'cone', name: 'Traffic cone', cost: 150 }, { id: 'propeller', name: 'Propeller', cost: 200 },
      { id: 'halo', name: 'Halo', cost: 400 }, { id: 'wizard', name: 'Wizard hat', cost: 250 }, { id: 'grad', name: 'Graduation cap', unlock: 'campus' }
    ],
    back: [{ id: 'none', name: 'Nothing' }, { id: 'pack', name: 'Backpack' }, { id: 'cape', name: 'Cape', cost: 200 }, { id: 'wings', name: 'Wings', cost: 350 }, { id: 'jet', name: 'Jet pack', unlock: 'works' }],
    trail: [{ id: 'none', name: 'No trail' }, { id: 'sparkle', name: 'Sparkles', cost: 100 }, { id: 'binary', name: 'Binary bits', unlock: 'docks' }, { id: 'hearts', name: 'Hearts', cost: 150 }, { id: 'glitch', name: 'Glitch', unlock: 'tower' }],
    colours: ['#ff6b81', '#ff9f43', '#feca57', '#1dd1a1', '#48dbfb', '#54a0ff', '#5f27cd', '#c8a2ff', '#ff9ff3', '#f5f6fa', '#8395a7', '#222f3e', '#10ac84', '#ee5253', '#00d2d3', '#a0522d']
  };
  function defaultLook() { return { body: 'bean', eyes: 'two', hat: 'none', back: 'none', trail: 'none', c1: '#54a0ff', c2: '#f5f6fa', c3: '#feca57', scale: 1 }; }

  var WHITE = [1, 1, 1, 0], BLACK = hex('#1e272e'), TMP = [1, 1, 1, 1];

  // Return a list of [primName, localMatrix, colour, glow] for a look + pose
  function parts(look, pose) {
    var L = [], t = pose.t || 0, walk = pose.walk || 0, air = pose.air || 0, wave = pose.wave || 0;
    var c1 = hex(look.c1), c2 = hex(look.c2), c3 = hex(look.c3);
    var sw = Math.sin(t * 11) * 0.6 * walk, bob = Math.abs(Math.sin(t * 11)) * 0.08 * walk + Math.sin(t * 2.2) * 0.02;
    var squash = 1 + (pose.squash || 0);
    function add(p, m, c, g) { L.push([p, m, c, g || 0]); }
    var head = 1.55, faceZ = 0.5, eyeY = 1.2, bodyW = 1;

    // ---- legs & feet ----
    function legs(y, spread, len, col) {
      add('sphere', M4.trs(-spread, y + Math.max(0, sw) * 0.15, Math.sin(t * 11) * 0.22 * walk, 0, 0.32, len, 0.38, air * 0.6 + sw * 0.6), col || c1);
      add('sphere', M4.trs(spread, y + Math.max(0, -sw) * 0.15, -Math.sin(t * 11) * 0.22 * walk, 0, 0.32, len, 0.38, air * 0.6 - sw * 0.6), col || c1);
    }
    function arms(y, out, col, len) {
      var lw = wave ? -2.4 + Math.sin(t * 12) * 0.5 : 0;
      add('sphere', M4.trs(-out, y, 0, 0, 0.24, len || 0.6, 0.24, -sw * 0.9 - air * 0.5, 0.35 + air * 0.8), col || c1);
      add('sphere', M4.trs(out, y, 0, 0, 0.24, len || 0.6, 0.24, sw * 0.9 - air * 0.5 + lw * 0, -0.35 - air * 0.8 + lw), col || c1);
    }
    var b = look.body;
    if (b === 'bean') {
      legs(0.22, 0.24, 0.45);
      add('sphere', M4.trs(0, 0.95 + bob, 0, 0, 1.05, 1.55 * squash, 0.95), c1);
      add('sphere', M4.trs(0, 0.82 + bob, 0.12, 0, 0.82, 0.95, 0.8), c2);    // belly
      arms(0.95 + bob, 0.55);
      head = 1.72 + bob; eyeY = 1.28 + bob; faceZ = 0.47;
    } else if (b === 'pill') {
      legs(0.2, 0.22, 0.42, c2);
      add('cyl', M4.trs(0, 1.05 + bob, 0, 0, 0.95, 1.1 * squash, 0.95), c1);
      add('sphere', M4.trs(0, 1.6 + bob, 0, 0, 0.95, 0.95, 0.95), c1);
      add('sphere', M4.trs(0, 0.5 + bob, 0, 0, 0.95, 0.8, 0.95), c2);
      add('cyl', M4.trs(0, 0.75 + bob, 0, 0, 0.97, 0.35, 0.97), c2);   // trousers
      arms(1.05 + bob, 0.52);
      head = 2.05 + bob; eyeY = 1.5 + bob; faceZ = 0.47;
    } else if (b === 'bot') {
      add('box', M4.trs(-0.22, 0.25, Math.sin(t * 11) * 0.2 * walk, 0, 0.26, 0.5, 0.3, sw * 0.6), hex('#576574'));
      add('box', M4.trs(0.22, 0.25, -Math.sin(t * 11) * 0.2 * walk, 0, 0.26, 0.5, 0.3, -sw * 0.6), hex('#576574'));
      add('box', M4.trs(0, 0.85 + bob, 0, 0, 0.9, 0.75 * squash, 0.6), c1);
      add('box', M4.trs(0, 0.85 + bob, 0.31, 0, 0.5, 0.35, 0.03), c2, 0.3);   // chest panel
      add('box', M4.trs(0, 1.55 + bob, 0, Math.sin(t * 1.3) * 0.15, 0.8, 0.6, 0.65), c1);
      add('cyl', M4.trs(-0.56, 0.85 + bob, 0, 0, 0.16, 0.65, 0.16, -sw * 0.9 - air * 0.5, 0.3 + air * 0.7), hex('#8395a7'));
      add('cyl', M4.trs(0.56, 0.85 + bob, 0, 0, 0.16, 0.65, 0.16, sw * 0.9 - air * 0.5, -0.3 - air * 0.7 + (wave ? -2.4 + Math.sin(t * 12) * 0.5 : 0)), hex('#8395a7'));
      head = 1.88 + bob; eyeY = 1.58 + bob; faceZ = 0.34;
    } else if (b === 'cube') {
      legs(0.18, 0.3, 0.38, c2);
      add('box', M4.trs(0, 0.95 + bob, 0, 0, 1.2, 1.2 * squash, 1.1), c1);
      add('box', M4.trs(0, 0.55 + bob, 0.56, 0, 0.8, 0.25, 0.02), c2);
      arms(0.9 + bob, 0.7, c2, 0.5);
      head = 1.58 + bob; eyeY = 1.15 + bob; faceZ = 0.56;
    } else {   // blob
      var j = 1 + Math.sin(t * 4) * 0.05 + walk * Math.abs(Math.sin(t * 11)) * 0.1;
      add('sphere', M4.trs(0, 0.62 + bob, 0, 0, 1.3 / j, 1.2 * j * squash, 1.25 / j), c1);
      add('sphere', M4.trs(0, 0.42, 0.1, 0, 1.05, 0.5, 1.0), c2);
      arms(0.6 + bob, 0.62, c1, 0.45);
      head = 1.25 + bob * j; eyeY = 0.85 + bob; faceZ = 0.58;
    }

    // ---- eyes ----
    var blink = (Math.sin(t * 0.9 + (pose.seed || 0)) > 0.985) ? 0.1 : 1;
    var lookX = pose.lookX || 0;
    if (look.eyes === 'two' || look.eyes === 'sleepy' || look.eyes === 'happy') {
      [-0.17, 0.17].forEach(function (ex) {
        if (look.eyes === 'happy') { add('torus', M4.trs(ex, eyeY - 0.02, faceZ, 0, 0.2, 0.2, 0.2, Math.PI / 2), BLACK); return; }
        var sy = look.eyes === 'sleepy' ? 0.12 : 0.26 * blink;
        add('sphere', M4.trs(ex, eyeY, faceZ - 0.02, 0, 0.22, sy, 0.12), WHITE);
        add('sphere', M4.trs(ex + lookX * 0.03, eyeY - (look.eyes === 'sleepy' ? 0.01 : 0.02), faceZ + 0.03, 0, 0.11, sy * 0.5, 0.08), BLACK);
        if (look.eyes !== 'sleepy') add('sphere', M4.trs(ex + 0.035, eyeY + 0.045, faceZ + 0.07, 0, 0.045, 0.045 * blink, 0.03), [1, 1, 1, 1], 1);
      });
    } else if (look.eyes === 'one') {
      add('sphere', M4.trs(0, eyeY, faceZ - 0.04, 0, 0.42, 0.42 * blink, 0.18), WHITE);
      add('sphere', M4.trs(lookX * 0.04, eyeY, faceZ + 0.04, 0, 0.18, 0.18 * blink, 0.1), BLACK);
      add('sphere', M4.trs(0.07, eyeY + 0.07, faceZ + 0.09, 0, 0.07, 0.07 * blink, 0.04), [1, 1, 1, 1], 1);
      add('torus', M4.trs(0, eyeY, faceZ - 0.02, 0, 0.52, 0.52, 0.52, Math.PI / 2), c3);
    } else if (look.eyes === 'visor') {
      add('box', M4.trs(0, eyeY, faceZ - 0.03, 0, 0.62, 0.18, 0.08), c3, 1);
    }
    // mouth (a little smile)
    if (b !== 'bot') add('box', M4.trs(0, eyeY - 0.24, faceZ - 0.02, 0, 0.16, 0.035, 0.05), BLACK);

    // ---- hat ----
    var h = look.hat, hy = head;
    if (h === 'cap') { add('sphere', M4.trs(0, hy - 0.08, 0, 0, 0.66, 0.4, 0.66), c3); add('box', M4.trs(0, hy - 0.12, 0.36, 0, 0.5, 0.05, 0.36), c3); }
    else if (h === 'beanie') { add('sphere', M4.trs(0, hy - 0.08, 0, 0, 0.7, 0.5, 0.7), c3); add('sphere', M4.trs(0, hy + 0.2, 0, 0, 0.2, 0.2, 0.2), WHITE); }
    else if (h === 'tophat') { add('cyl', M4.trs(0, hy - 0.08, 0, 0, 0.9, 0.06, 0.9), BLACK); add('cyl', M4.trs(0, hy + 0.2, 0, 0, 0.55, 0.55, 0.55), BLACK); add('cyl', M4.trs(0, hy + 0.0, 0, 0, 0.56, 0.1, 0.56), c3); }
    else if (h === 'antenna') { add('cyl', M4.trs(0, hy + 0.15, 0, 0, 0.05, 0.45, 0.05), hex('#8395a7')); add('sphere', M4.trs(0, hy + 0.42, 0, 0, 0.16, 0.16, 0.16), c3, 1); }
    else if (h === 'headphones') { add('torus', M4.trs(0, hy - 0.35, 0, 0, 1.0, 1.0, 1.0, 0, Math.PI / 2), BLACK); [-0.48, 0.48].forEach(function (x) { add('cyl', M4.trs(x, eyeY + 0.05, 0, 0, 0.12, 0.3, 0.3, 0, Math.PI / 2), c3); }); }
    else if (h === 'crown') { add('cyl', M4.trs(0, hy + 0.05, 0, 0, 0.6, 0.25, 0.6), hex('#feca57', 0.3)); for (var k = 0; k < 5; k++) { var a = k / 5 * Math.PI * 2; add('cone', M4.trs(Math.sin(a) * 0.26, hy + 0.28, Math.cos(a) * 0.26, 0, 0.14, 0.24, 0.14), hex('#feca57', 0.3)); } }
    else if (h === 'cone') { add('cone', M4.trs(0, hy + 0.25, 0, 0, 0.6, 0.8, 0.6), hex('#ff9f43')); add('cyl', M4.trs(0, hy + 0.2, 0, 0, 0.45, 0.12, 0.45), WHITE); add('box', M4.trs(0, hy - 0.12, 0, 0, 0.7, 0.06, 0.7), hex('#ff9f43')); }
    else if (h === 'propeller') { add('sphere', M4.trs(0, hy - 0.08, 0, 0, 0.66, 0.4, 0.66), c3); add('cyl', M4.trs(0, hy + 0.18, 0, 0, 0.05, 0.2, 0.05), BLACK); add('box', M4.trs(0, hy + 0.28, 0, t * 18, 0.9, 0.03, 0.12), hex('#ff6b81')); }
    else if (h === 'halo') { add('torus', M4.trs(0, hy + 0.3 + Math.sin(t * 3) * 0.04, 0, 0, 0.6, 0.6, 0.6), hex('#feca57', 1)); }
    else if (h === 'wizard') { add('cone', M4.trs(0, hy + 0.35, 0, 0, 0.7, 1.0, 0.7, -0.15), hex('#5f27cd')); add('cyl', M4.trs(0, hy - 0.12, 0, 0, 1.0, 0.05, 1.0), hex('#5f27cd')); add('octa', M4.trs(0.1, hy + 0.3, 0.3, t, 0.16, 0.16, 0.16), hex('#feca57', 1)); }
    else if (h === 'grad') { add('sphere', M4.trs(0, hy - 0.08, 0, 0, 0.62, 0.35, 0.62), BLACK); add('box', M4.trs(0, hy + 0.06, 0, Math.PI / 4, 0.85, 0.05, 0.85), BLACK); add('cyl', M4.trs(0.35, hy - 0.08, 0.1, 0, 0.03, 0.3, 0.03), hex('#feca57', 0.5)); }

    // ---- back item ----
    var bk = look.back, by = (b === 'blob' ? 0.7 : b === 'pill' ? 1.1 : 1.0), bz = b === 'bot' ? -0.32 : (b === 'cube' ? -0.58 : -0.45);
    if (bk === 'pack') add('box', M4.trs(0, by, bz - 0.1, 0, 0.55, 0.65, 0.3), c3);
    else if (bk === 'cape') add('box', M4.trs(0, by - 0.1, bz - 0.05 - walk * 0.15, 0, 0.8, 1.1, 0.05, 0.15 + walk * 0.5 + air * 0.4), c3);
    else if (bk === 'wings') { [-1, 1].forEach(function (s) { add('sphere', M4.trs(s * 0.45, by + 0.2, bz - 0.1, 0, 0.8, 0.45, 0.08, 0, s * (0.4 + Math.sin(t * (air ? 20 : 3)) * 0.25)), hex('#ffffff', 0.4)); }); }
    else if (bk === 'jet') { [-0.18, 0.18].forEach(function (x) { add('cyl', M4.trs(x, by, bz - 0.12, 0, 0.26, 0.6, 0.26), hex('#8395a7')); if (air) add('cone', M4.trs(x, by - 0.5, bz - 0.12, 0, 0.22, 0.4 + Math.random() * 0.2, 0.22, Math.PI), hex('#ff9f43', 1)); }); }
    return L;
  }

  function draw(R, look, pose, x, y, z, ry) {
    var s = (look.scale || 1), W = M4.trs(x, y, z, ry, s, s, s);
    var L = parts(look, pose);
    for (var i = 0; i < L.length; i++) {
      var p = L[i], mesh = R.meshCache[p[0]];
      var c = p[2]; TMP[0] = c[0]; TMP[1] = c[1]; TMP[2] = c[2];
      R.draw(mesh, M4.mul(W, p[1]), TMP, Math.max(p[3], c[3] || 0));
    }
  }
  function init(R) {
    R.prim('box', P.box()); R.prim('sphere', P.sphere(14)); R.prim('cyl', P.cyl(14)); R.prim('cone', P.cone(12)); R.prim('torus', P.torus(18, 0.12)); R.prim('octa', P.octa());
    R.prim('disc', P.cyl(20, 1, 1, true));
  }

  BC.Char = { OPTIONS: OPTIONS, defaultLook: defaultLook, draw: draw, init: init, parts: parts };
})();
