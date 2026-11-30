/* Byte City — sport at ERGS: rugby on the Eisenhower Playing Fields and rowing at the Boat Club.
   - Goal kicking: aim sweeps across the posts, stop it, then stop the power meter; wind and slice.
   - Try run: take the ball from your own 22 and beat the 2nd XV defence to the try line, then convert it.
   - Sculling race: row a single scull against two club scullers over a buoyed course on the Erne,
     pulling in rhythm with the stroke dial (Perfect / Good / OK / caught a crab).
   Also draws realistic rowing shells (hull, riggers, sliding seats, oars that sweep, feather and square). */
(function () {
  'use strict';
  var M4 = BC.M4;

  // ---------- drawing helpers ----------
  function seg(R, W0, p, q, t1, t2, col, mesh, mat) {   // a box from p to q (local coords of W0)
    var dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dy, dz) || 1e-4;
    var m = M4.trs((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, Math.atan2(dx, dz), t1, t2, L, -Math.asin(Math.max(-1, Math.min(1, dy / L))));
    R.draw(mesh || R.meshCache.box, W0 ? M4.mul(W0, m) : m, col, 0, mat || 0);
  }
  function ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }

  // stroke phase ph in [0,1): 0 = catch, 0..0.35 drive (blade in the water), 0.35..1 recovery (blade feathered, clear of the water)
  function oarAngle(ph) { return ph < 0.35 ? 0.85 - 1.5 * ease(ph / 0.35) : -0.65 + 1.5 * ease((ph - 0.35) / 0.65); }
  // o: { n: crew, sweep: bool, cox: bool, hull: [r,g,b], kit: [r,g,b], blade: [r,g,b], ph: stroke phase, sh: shadow pass }
  BC.drawShell = function (R, W0, o) {
    var box = R.meshCache.box, sph = R.meshCache.sphere, n = o.n || 1, sweep = !!o.sweep;
    var L = n === 1 ? 8.2 : n <= 2 ? 10 : n <= 4 ? 12.8 : 17.6, beam = n === 1 ? 0.34 : n <= 4 ? 0.5 : 0.58, H = o.hull || [0.95, 0.95, 0.93], K = o.kit || [0.12, 0.16, 0.3], BL = o.blade || [0.75, 0.1, 0.12];
    function d(mesh, m, c, mat) { R.draw(mesh, M4.mul(W0, m), [c[0], c[1], c[2], 1], 0, mat || 0); }
    // hull: a long, fine, tapered shell sitting low in the water, with canvas decks at bow and stern
    d(sph, M4.trs(0, 0.0, 0, 0, beam, 0.38, L), H, 9);
    d(sph, M4.trs(0, 0.03, 0, 0, beam * 0.86, 0.34, L * 0.985), [H[0] * 0.8, H[1] * 0.8, H[2] * 0.82], 9);
    d(box, M4.trs(0, 0.17, L * 0.36, 0, beam * 0.55, 0.03, L * 0.24), [0.96, 0.96, 0.96], 9);
    d(box, M4.trs(0, 0.17, -L * 0.37, 0, beam * 0.55, 0.03, L * 0.2), [0.96, 0.96, 0.96], 9);
    if (!o.sh) d(box, M4.trs(0, 0.2, L / 2 - 0.25, 0, 0.06, 0.06, 0.12), [0.1, 0.1, 0.1]);   // bow ball
    var gap = 1.45, z0 = n === 1 ? 0 : -((n - 1) * gap) / 2 - (o.cox ? 0.7 : 0);
    for (var k = 0; k < n; k++) {
      var zk = z0 + k * gap, ph = ((o.ph || 0) + 1) % 1, a = oarAngle(ph), drive = ph < 0.35;
      var comp = drive ? 1 - ease(ph / 0.35) : ease((ph - 0.35) / 0.65);   // 1 = compressed at the catch, 0 = legs flat at the finish
      var seatZ = zk - 0.3 + 0.55 * (1 - comp), lean = drive ? 0.42 - 0.72 * ease(ph / 0.35) : -0.3 + 0.72 * ease((ph - 0.35) / 0.65);
      var sides = sweep ? [k % 2 ? 1 : -1] : [-1, 1], pinZ = zk + 0.2, rig = sweep ? 0.86 : 0.8;
      // riggers
      sides.forEach(function (s) { if (!o.sh) { d(box, M4.trs(s * (beam / 2 + rig) / 2, 0.36, pinZ, 0, rig + beam / 2, 0.04, 0.05), [0.75, 0.77, 0.8], 9); d(box, M4.trs(s * (beam / 2 + rig) / 2, 0.3, pinZ - 0.25, 0.45 * s, rig, 0.03, 0.04), [0.75, 0.77, 0.8], 9); } });
      // the rower: faces the stern (-z); slides on the seat, swings the body, legs drive
      var hip = [0, 0.32, seatZ], sh = [0, 0.32 + 0.56 * Math.cos(lean), seatZ - 0.56 * Math.sin(lean)];
      d(box, M4.trs(0, 0.24, seatZ, 0, 0.3, 0.06, 0.3), [0.2, 0.2, 0.22]);   // seat
      seg(R, W0, hip, sh, 0.36, 0.24, [K[0], K[1], K[2], 1]);                  // torso in club kit (all-in-one)
      var hd = [0, sh[1] + 0.2 * Math.cos(lean) + 0.02, sh[2] - 0.2 * Math.sin(lean)];
      d(sph, M4.trs(hd[0], hd[1], hd[2], 0, 0.27, 0.29, 0.27), [0.88, 0.9, 0.93], 9);
      if (!o.sh) d(box, M4.trs(hd[0], hd[1] + 0.02, hd[2] - 0.12, 0, 0.2, 0.08, 0.04), [0.08, 0.12, 0.18], 10);   // visor
      var foot = zk - 0.78, kneeY = 0.36 + 0.4 * comp, kneeZ = (seatZ + foot) / 2 + 0.05 * (1 - comp);
      [-0.11, 0.11].forEach(function (x) {
        seg(R, W0, [x, 0.3, seatZ], [x, kneeY, kneeZ], 0.13, 0.13, [K[0] * 0.8, K[1] * 0.8, K[2] * 0.8, 1]);
        seg(R, W0, [x, kneeY, kneeZ], [x, 0.24, foot], 0.11, 0.11, [0.85, 0.87, 0.9, 1]);
      });
      // oars: the shaft pivots at the pin; blade squared and buried on the drive, feathered and clear on the recovery
      var Lo = sweep ? 2.7 : 2.05, Li = sweep ? 1.15 : 0.86;
      sides.forEach(function (s, si) {
        var pin = [s * (beam / 2 + rig), 0.42, pinZ], ux = s * Math.cos(a), uz = Math.sin(a);
        var bladeY = drive ? -0.06 : 0.12 + 0.28 * Math.sin(Math.PI * Math.min(1, (ph - 0.35) / 0.6)), handY = drive ? 0.62 : 0.58;
        var tip = [pin[0] + ux * Lo, bladeY, pin[2] + uz * Lo], handle = [pin[0] - ux * Li, handY, pin[2] - uz * Li];
        if (sweep) handle = [pin[0] - ux * Li, handY, pin[2] - uz * Li];
        seg(R, W0, handle, tip, 0.045, 0.045, [0.95, 0.95, 0.95, 1]);
        var bd = [tip[0] - ux * 0.5, tip[1] + 0.01, tip[2] - uz * 0.5];
        seg(R, W0, bd, [tip[0] + ux * 0.05, tip[1], tip[2] + uz * 0.05], drive ? 0.03 : 0.2, drive ? 0.22 : 0.03, [BL[0], BL[1], BL[2], 1]);
        // arms to the handle(s)
        var hands = sweep ? [[handle[0], handle[1], handle[2]], [handle[0] + ux * 0.22, handle[1], handle[2] + uz * 0.22]] : [handle];
        hands.forEach(function (hp, hi) { var shx = sweep ? (hi ? 0.17 : -0.17) * s : 0.17 * s; seg(R, W0, [shx, sh[1] - 0.06, sh[2]], hp, 0.09, 0.09, [K[0], K[1], K[2], 1]); });
        if (!o.sh && drive && o.splash && ph < 0.06) o.splash(tip);
      });
    }
    if (o.cox) {   // the cox, low in the stern
      var cz = -L / 2 + 1.5;
      d(box, M4.trs(0, 0.42, cz, 0, 0.36, 0.42, 0.3), [0.75, 0.12, 0.14]);
      d(sph, M4.trs(0, 0.8, cz, 0, 0.27, 0.29, 0.27), [0.88, 0.9, 0.93], 9);
    }
  };

  BC.makeSport = function (A) {
    var st = null;   // the activity in progress
    var hud = null, msgEl = null, btn = null, quitB = null;
    function css() {
      if (document.getElementById('sportCss')) return;
      var s = document.createElement('style'); s.id = 'sportCss';
      s.textContent = '#sportHud{position:fixed;left:0;right:0;margin:0 auto;width:360px;top:64px;z-index:45;text-align:center;color:#fff;pointer-events:none;font-weight:700;text-shadow:0 2px 6px rgba(0,0,0,.6);min-width:300px}' +
        '#sportHud .t{font-size:13px;letter-spacing:.12em;text-transform:uppercase;opacity:.85}#sportHud .s{font-size:26px;margin-top:2px}#sportHud .i{font-size:14px;font-weight:600;opacity:.95;margin-top:4px}' +
        '#sportHud .bar{width:300px;height:16px;border-radius:9px;background:rgba(10,20,35,.6);margin:8px auto 0;position:relative;overflow:hidden;border:2px solid rgba(255,255,255,.5)}' +
        '#sportHud .bar .z{position:absolute;top:0;bottom:0;background:rgba(46,204,113,.75)}#sportHud .bar .f{position:absolute;top:0;bottom:0;left:0;background:linear-gradient(90deg,#feca57,#ff6b6b)}#sportHud .bar .n{position:absolute;top:-2px;bottom:-2px;width:4px;background:#fff;box-shadow:0 0 6px #fff}' +
        '#sportDial{position:fixed;left:22px;bottom:118px;width:120px;height:120px;border-radius:50%;background:rgba(10,20,35,.55);border:3px solid rgba(255,255,255,.6);position:relative}' +
        '#sportDial .z{position:absolute;inset:0;border-radius:50%;background:conic-gradient(rgba(46,204,113,.95) 0deg 11deg,rgba(254,202,87,.8) 11deg 29deg,transparent 29deg 331deg,rgba(254,202,87,.8) 331deg 349deg,rgba(46,204,113,.95) 349deg 360deg);-webkit-mask:radial-gradient(circle,transparent 42px,#000 43px);mask:radial-gradient(circle,transparent 42px,#000 43px)}' +
        '#sportDial .n{position:absolute;left:50%;top:50%;width:4px;height:56px;margin-left:-2px;background:#fff;transform-origin:50% 0;border-radius:2px;box-shadow:0 0 8px #fff}#sportDial .c{position:absolute;left:0;right:0;top:44px;font-size:22px}' +
        '#sportMsg{position:fixed;left:0;right:0;top:34%;text-align:center;z-index:46;color:#fff;font-size:44px;font-weight:900;text-shadow:0 4px 14px rgba(0,0,0,.65);pointer-events:none;transition:opacity .25s}' +
        '#sportMsg small{display:block;font-size:18px;font-weight:700;margin-top:6px}' +
        '#sportBtn{position:fixed;right:26px;bottom:110px;width:104px;height:104px;border-radius:50%;z-index:47;border:4px solid #fff;background:radial-gradient(circle at 35% 30%,#2ecc71,#1e8449);color:#fff;font-weight:900;font-size:17px;box-shadow:0 8px 22px rgba(0,0,0,.45);touch-action:none}' +
        '#sportBtn:active{transform:scale(.94)}#sportQuit{position:fixed;right:16px;top:64px;z-index:47;border:0;border-radius:18px;padding:8px 14px;background:rgba(15,25,40,.75);color:#fff;font-weight:700}';
      document.head.appendChild(s);
    }
    function ui() {
      css();
      if (!hud) {
        hud = document.createElement('div'); hud.id = 'sportHud'; document.body.appendChild(hud);
        msgEl = document.createElement('div'); msgEl.id = 'sportMsg'; document.body.appendChild(msgEl);
        btn = document.createElement('button'); btn.id = 'sportBtn'; document.body.appendChild(btn);
        btn.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); press(); });
        quitB = document.createElement('button'); quitB.id = 'sportQuit'; quitB.textContent = '✕ Stop'; document.body.appendChild(quitB);
        quitB.addEventListener('click', function (e) { e.stopPropagation(); finish(true); });
      }
      hud.hidden = msgEl.hidden = quitB.hidden = false;
    }
    function hideUI() { if (hud) { hud.hidden = msgEl.hidden = btn.hidden = quitB.hidden = true; hud.innerHTML = ''; msgEl.innerHTML = ''; } }
    var msgT = 0;
    function msg(h, sec) { msgEl.innerHTML = h; msgEl.style.opacity = 1; msgT = sec || 1.6; }
    function button(label) { if (!btn) return; btn.hidden = !label; if (label) btn.textContent = label; }

    window.addEventListener('keydown', function (e) {
      if (!st || A.mode() !== 'play') return;
      if (st.kind === 'run' && st.phase === 'run') return;   // Space jumps (hurdle a tackle) in the try run
      if (['Space', 'Enter', 'KeyE'].indexOf(e.code) >= 0) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) press(); }
      if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); finish(true); }
    }, true);

    function G() { return A.G(); }
    function rec() { var g = G(); return (g.sport = g.sport || {}); }
    function reward(bits, xp) { var g = G(); g.bits += bits; g.xp += xp; A.updateHUD(); A.saveGame(true); }

    // ---------- rugby: pitch frame ----------
    var PT = null, ca = 1, sa = 0, gy0 = 0;
    function pitch() { PT = A.W().pitchList[0]; ca = Math.cos(PT.ang); sa = Math.sin(PT.ang); gy0 = A.W().groundAt(PT.x, PT.z); }
    function P2W(lx, lz) { return [PT.x + lx * ca + lz * sa, PT.z - lx * sa + lz * ca]; }
    function W2P(x, z) { var dx = x - PT.x, dz = z - PT.z; return [dx * ca - dz * sa, dx * sa + dz * ca]; }
    function yawL(sx, sz) { return Math.atan2(sx * ca + sz * sa, -sx * sa + sz * ca); }
    function team() { return A.citizens().filter(function (c) { return c.extra === 'rugby'; }); }
    function lineUp(defenders) {   // 1st XV to the touchline to watch; defenders (if any) set for the try run
      var t = team(), di = 0, wi = 0, spots = [[-22, 6], [-10, 12], [2, 7], [14, 12], [26, 6], [-6, 26], [9, 32]];
      t.forEach(function (c) {
        var p;
        if (defenders && c.side > 0) { var q = spots[di++ % spots.length]; p = P2W(q[0], q[1]); c.sp = 7.2 + (di % 3) * 0.6; c.vx = c.vz = 0; c.stun = 0; }
        else { p = P2W(-PT.w / 2 - 3.5, -20 + (wi++) * 3); }
        c.x = c.tx = p[0]; c.z = c.tz = p[1]; c.y = A.W().groundAt(p[0], p[1]); c.walk = 0; c.wait = 0.5;
        c.ry = c.side > 0 && defenders ? yawL(0, -1) : yawL(1, 0);
      });
    }

    // ---------- goal kicking ----------
    var KICKS = [[0, 28], [-10, 26], [16, 22], [-24, 18], [29, 12]];
    function startKicks(from) {
      pitch(); ui();
      st = { kind: 'kick', i: 0, n: from ? 1 : KICKS.length, made: 0, spots: from ? [from] : KICKS, fromTry: !!from, phase: 'aim', t: 0 };
      if (!from) lineUp(false);
      newKick();
    }
    function newKick() {
      var s = st.spots[st.i]; st.lx = s[0]; st.lz = s[1]; st.phase = 'aim'; st.t = 0; st.result = null;
      st.base = Math.atan2(0 - st.lx, PT.d / 2 - st.lz);
      var wa = Math.random() * Math.PI * 2, wm = Math.random() * (0.6 + st.i * 0.25); st.wind = [Math.cos(wa) * wm, Math.sin(wa) * wm];
      st.ball = { x: st.lx, y: 0.32, z: st.lz, vx: 0, vy: 0, vz: 0, rot: 0 }; st.runup = 0; st.aim = st.base;
      button('STOP AIM'); kickHud();
    }
    function windText() { var w = st.wind, kmh = Math.round(Math.hypot(w[0], w[1]) * 9), arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'], a = Math.atan2(w[0], w[1]); return kmh < 1 ? 'Calm' : arrows[(Math.round(a / (Math.PI / 4)) + 8) % 8] + ' ' + kmh + ' km/h'; }
    function minPower() {   // the least power that clears the bar from here, kicking straight at the posts
      for (var p = 0.05; p <= 1; p += 0.02) { var r = simulate(st.base, p, true); if (r === 'goal') return p; }
      return 1;
    }
    function launch(aim, p) { var v = 15 + p * 21, el = 0.56; return [Math.sin(aim) * Math.cos(el) * v, Math.sin(el) * v, Math.cos(aim) * Math.cos(el) * v]; }
    function simulate(aim, p, noWind) {
      var v = launch(aim, p), x = st.lx, y = 0.32, z = st.lz, vx = v[0], vy = v[1], vz = v[2], dt = 1 / 60, w = noWind ? [0, 0] : st.wind;
      for (var k = 0; k < 600; k++) { var pz = z; vx += w[0] * dt; vz += w[1] * dt; vy -= 9.8 * dt; x += vx * dt; y += vy * dt; z += vz * dt;
        if (pz < PT.d / 2 && z >= PT.d / 2) return (Math.abs(x) < 2.7 && y > 3.05) ? 'goal' : 'miss';
        if (y < 0) return 'short'; }
      return 'short';
    }
    function kickHud() {
      var h = '<div class="t">' + (st.fromTry ? 'Conversion' : 'Goal kicking · kick ' + (st.i + 1) + ' of ' + st.n) + '</div><div class="s">' + st.made + ' / ' + (st.fromTry ? 1 : st.n) + ' over</div><div class="i">Wind: ' + windText() + ' · ' + Math.round(Math.hypot(st.lx, PT.d / 2 - st.lz)) + ' m out</div>';
      if (st.phase === 'power') { var mp = Math.min(0.9, minPower()); h += '<div class="bar"><div class="z" style="left:' + (mp * 100) + '%;width:' + ((0.93 - mp) * 100) + '%"></div><div class="f" style="width:' + (st.pow * 100) + '%"></div><div class="n" style="left:' + (st.pow * 100) + '%"></div></div><div class="i">Green = enough to clear the bar · too much hooks it</div>'; }
      else if (st.phase === 'aim') h += '<div class="i">Stop the aim on the posts</div>';
      hud.innerHTML = h;
    }
    function updKick(dt) {
      st.t += dt; var b = st.ball;
      if (st.phase === 'aim') { st.aim = st.base + Math.sin(st.t * 1.9) * 0.32; }
      else if (st.phase === 'power') { var u = (st.t * 0.85) % 2; st.pow = u < 1 ? u : 2 - u; kickHud(); }
      else if (st.phase === 'runup') { st.runup += dt; if (st.runup > 0.35) { var v = launch(st.aim, st.pow); b.vx = v[0]; b.vy = v[1]; b.vz = v[2];
          if (st.pow > 0.93) st.slice = (st.pow - 0.93) * 55 * (Math.random() < 0.5 ? -1 : 1); else st.slice = 0;
          st.phase = 'fly'; st.t = 0; A.Audio.play('boing'); } }
      else if (st.phase === 'fly') {
        for (var k = 0; k < 3; k++) {
          var sdt = dt / 3, pz = b.z;
          b.vx += (st.wind[0] + st.slice * Math.cos(st.aim)) * sdt; b.vz += (st.wind[1] - st.slice * Math.sin(st.aim)) * sdt; b.vy -= 9.8 * sdt;
          b.x += b.vx * sdt; b.y += b.vy * sdt; b.z += b.vz * sdt; b.rot += sdt * 14;
          if (!st.result && pz < PT.d / 2 && b.z >= PT.d / 2) {
            var ax = Math.abs(b.x);
            if (b.y < 11 && Math.abs(ax - 2.8) < 0.18) { st.result = 'post'; b.vz *= -0.45; b.vx *= 0.5; }
            else if (ax < 2.8 && b.y > 3.0) st.result = 'goal';
            else if (ax < 2.8 && b.y > 2.85) { st.result = 'bar'; b.vz *= -0.35; }
            else st.result = ax >= 2.8 ? (b.x < 0 ? 'wide L' : 'wide R') : 'under';
          }
          if (b.y <= 0.12) { b.y = 0.12; if (!st.result) st.result = 'short'; b.vy *= -0.3; b.vx *= 0.6; b.vz *= 0.6; if (Math.hypot(b.vx, b.vz) < 1.5 || st.t > 1) { st.phase = 'result'; st.t = 0; showKick(); } }
        }
        if (st.phase === 'fly' && st.t > 6) { st.phase = 'result'; st.t = 0; if (!st.result) st.result = 'short'; showKick(); }
      } else if (st.phase === 'result') {
        if (st.t > 2.2) { st.i++; if (st.i >= st.n) return endKicks(); newKick(); }
      }
      // the kicker stands behind the ball and runs through it
      var dir = [Math.sin(st.aim || st.base), Math.cos(st.aim || st.base)], back = st.phase === 'runup' ? 1.6 - st.runup * 4.2 : st.phase === 'fly' || st.phase === 'result' ? 0.3 : 1.6;
      var side = st.phase === 'fly' || st.phase === 'result' ? 0.3 : 1.1, pp = P2W(st.lx - dir[0] * back - dir[1] * side, st.lz - dir[1] * back + dir[0] * side), pl = A.player();   // a round-the-corner approach from the left
      pl.x = pp[0]; pl.z = pp[1]; pl.vx = pl.vz = 0; pl.ry = yawL(dir[0], dir[1]); pl.walk = st.phase === 'runup' ? 1 : 0;
    }
    function showKick() {
      var r = st.result;
      if (r === 'goal') { st.made++; A.Audio.play('win'); msg('GOAL! 🏉<small>Straight between the posts</small>'); var bw = P2W(0, PT.d / 2); A.burst(bw[0], gy0 + 6, bw[1], 40); }
      else { A.Audio.play('bad'); msg({ post: 'Off the upright!', bar: 'Off the crossbar!', 'wide L': 'Wide left', 'wide R': 'Wide right', under: 'Under the bar', short: 'Short!' }[r] + '<small>' + (r === 'short' ? 'More power next time' : r.indexOf('wide') === 0 ? 'Watch the wind and the aim' : 'So close') + '</small>'); }
      button(null); kickHud();
    }
    function endKicks() {
      if (st.fromTry) { var tr = st.tryRun; tr.score += st.made ? 2 : 0; st = tr; return nextRun(); }
      var m = st.made, r = rec(), best = r.kickBest || 0;
      if (m > best) r.kickBest = m;
      var bits = m * 8, xp = 10 + m * 6; reward(bits, xp);
      A.banner('Goal kicking', m + ' of ' + st.n + ' over' + (m > best ? ' · new best!' : '') + '<small>+' + bits + ' bits · +' + xp + ' XP</small>', '#2ecc71');
      finish(false);
    }

    // ---------- try run ----------
    function startRun() { pitch(); ui(); st = { kind: 'run', run: 0, runs: 3, score: 0, tries: 0 }; lineUp(true); nextRun(true); }
    function nextRun(first) {
      st.kind = 'run';
      if (!first) st.run++;
      if (st.run >= st.runs) return endRun();
      lineUp(true);
      var pl = A.player(), p = P2W(0, -PT.d / 2 + 22); pl.x = p[0]; pl.z = p[1]; pl.y = gy0 + 0.1; pl.vx = pl.vz = pl.vy = 0; pl.ry = yawL(0, 1);
      var cam = A.cam(); cam.yaw = pl.ry; cam.pitch = 0.32; cam.cur = undefined;
      st.phase = 'set'; st.t = 0; st.stam = 1; button(null);
      msg('Run ' + (st.run + 1) + ' of ' + st.runs + '<small>Beat the defence to the try line · Shift to sprint · Space to hurdle a tackle</small>', 2.2);
    }
    function runHud() {
      hud.innerHTML = '<div class="t">Try run · run ' + (st.run + 1) + ' of ' + st.runs + '</div><div class="s">' + st.score + ' pts</div>' +
        '<div class="bar" style="width:220px;height:12px"><div class="f" style="width:' + Math.round(st.stam * 100) + '%;background:linear-gradient(90deg,#48dbfb,#0abde3)"></div></div><div class="i">Sprint energy · ' + Math.max(0, Math.ceil(20 - st.t)) + ' s</div>';
    }
    function updRun(dt) {
      st.t += dt; var pl = A.player(), L = W2P(pl.x, pl.z), defs = team().filter(function (c) { return c.side > 0; });
      if (st.phase === 'set') { pl.vx = pl.vz = 0; if (st.t > 2.2) { st.phase = 'run'; st.t = 0; msg('GO!', 0.7); A.Audio.play('quest'); } runHud(); return; }
      if (st.phase === 'over') { if (st.t > 2.2) { if (st.pendingKick) { var k = st.pendingKick; st.pendingKick = null; var tr = st; startKicks(k); st.tryRun = tr; } else nextRun(); } return; }
      // sprint energy
      var keys = A.keys(), sprinting = (keys.ShiftLeft || keys.ShiftRight) && Math.hypot(pl.vx, pl.vz) > 8;
      st.stam = Math.max(0, Math.min(1, st.stam + (sprinting ? -0.42 : 0.2) * dt));
      runHud();
      // the defence: each defender reads the runner and closes, turning at a limited rate
      var spd = 1 + st.run * 0.06;
      defs.forEach(function (c) {
        if (c.stun > 0) { c.stun -= dt; c.walk = 0.2; return; }
        var lead = Math.min(0.7, Math.hypot(pl.x - c.x, pl.z - c.z) / 10), tx = pl.x + pl.vx * lead, tz = pl.z + pl.vz * lead, dx = tx - c.x, dz = tz - c.z, dl = Math.hypot(dx, dz) || 1;
        var want = [dx / dl * c.sp * spd, dz / dl * c.sp * spd]; c.vx = (c.vx || 0) + (want[0] - (c.vx || 0)) * Math.min(1, dt * 3.2); c.vz = (c.vz || 0) + (want[1] - (c.vz || 0)) * Math.min(1, dt * 3.2);
        c.x += c.vx * dt; c.z += c.vz * dt; c.y = A.W().groundAt(c.x, c.z); c.walk = 1; c.ry = Math.atan2(c.vx, c.vz);
        var d = Math.hypot(pl.x - c.x, pl.z - c.z);
        if (d < 1.05 && st.phase === 'run') {
          if (pl.y - A.W().groundAt(pl.x, pl.z) > 0.7) { c.stun = 0.9; A.Audio.play('boing'); msg('Hurdled!', 0.8); }
          else { st.phase = 'over'; st.t = 0; A.Audio.play('hit'); pl.vx = c.vx * 0.6; pl.vz = c.vz * 0.6; pl.vy = 3; A.shake(0.35); msg('Tackled!<small>' + Math.max(0, Math.round(L[1] + PT.d / 2)) + ' m gained</small>'); }
        }
      });
      if (st.phase !== 'run') return;
      if (Math.abs(L[0]) > PT.w / 2) { st.phase = 'over'; st.t = 0; A.Audio.play('bad'); msg('Into touch!<small>Stay inside the touchlines</small>'); return; }
      if (st.t > 20) { st.phase = 'over'; st.t = 0; A.Audio.play('bad'); msg('Time!'); return; }
      if (L[1] > PT.d / 2 + 0.5 && L[1] < PT.d / 2 + (PT.ig || 7)) {
        st.phase = 'over'; st.t = 0; st.score += 5; st.tries++; A.Audio.play('win'); A.burst(pl.x, pl.y + 2, pl.z, 60);
        msg('TRY! 🏉<small>+5 · now the conversion</small>'); st.pendingKick = [Math.max(-30, Math.min(30, L[0])), PT.d / 2 - 18];
      }
    }
    function endRun() {
      var s = st.score, r = rec(), best = r.runBest || 0; if (s > best) r.runBest = s;
      var bits = 10 + s * 3, xp = 15 + s * 2; reward(bits, xp);
      A.banner('Try run', s + ' points · ' + st.tries + ' tr' + (st.tries === 1 ? 'y' : 'ies') + (s > best ? ' · new best!' : '') + '<small>+' + bits + ' bits · +' + xp + ' XP</small>', '#2ecc71');
      finish(false);
    }

    // ---------- sculling race on the Erne (a straight buoyed course from the boat club pontoon) ----------
    var C = null;
    function rpos(s, r) { return [C.x + C.ux * s + C.uz * r, C.z + C.uz * s - C.ux * r, C.ux, C.uz]; }
    function startRow() {
      C = A.W().rowCourse; if (!C || C.len < 80) { A.toast('The river is too narrow here for a race'); return; }
      ui(); var len = Math.max(100, Math.min(250, Math.floor((C.len - 35) / 10) * 10)), lw = Math.max(2.5, Math.min(6, C.half - 1.5));
      st = { kind: 'row', phase: 'set', t: 0, s0: 18, dir: 1, len: len, lanes: [0, -lw, lw], place: 0, finishers: [],
        me: { s: 0, r: 0, v: 0, ph: 0.5, drive: -1, combo: 0, stun: 0, dial: 0.55, pressed: false, done: false },
        rivals: [{ s: 0, r: -lw, v: 0, base: 4.1 + Math.random() * 0.3, ph: 0.1, name: 'Club sculler A', col: [0.75, 0.12, 0.14] }, { s: 0, r: lw, v: 0, base: 4.3 + Math.random() * 0.3, ph: 0.6, name: 'Club sculler B', col: [0.12, 0.35, 0.7] }] };
      button('PULL'); msg('Attention…', 1.4); rowHud();
    }
    function rowHud() {
      var me = st.me, ang = (me.dial % 1) * 360, togo = Math.max(0, Math.round(st.len - me.s));
      var pos = 1 + st.rivals.filter(function (r) { return r.s > me.s; }).length;
      hud.innerHTML = '<div class="t">Sculling race · ' + st.len + ' m</div><div class="s">' + (st.phase === 'race' ? ['1st', '2nd', '3rd'][pos - 1] + ' · ' + togo + ' m to go' : 'Get ready') + '</div><div class="i">' + (me.v * 3.6).toFixed(1) + ' km/h · ' + (st.phase === 'race' ? st.t.toFixed(1) + ' s' : '') + (me.combo > 1 ? ' · rhythm ×' + me.combo : '') + '</div>' +
        '<div id="sportDial"><div class="z"></div><div class="n" style="transform:rotate(' + (ang + 180) + 'deg)"></div><div class="c">' + (me.stun > 0 ? '💦' : '🚣') + '</div></div><div class="i">Pull (Space) when the needle is in the green · A / D to steer</div>';
    }
    function pressRow() {
      var me = st.me; if (st.phase !== 'race' || me.stun > 0 || me.pressed || me.done) return;
      var f = me.dial % 1, d = Math.min(f, 1 - f);
      me.pressed = true;
      if (d < 0.03) { me.v += 1.45; me.combo++; msg('<span style="font-size:26px;color:#2ecc71">Perfect!</span>', 0.5); }
      else if (d < 0.08) { me.v += 1.0; me.combo++; msg('<span style="font-size:24px;color:#feca57">Good</span>', 0.5); }
      else if (d < 0.18) { me.v += 0.5; me.combo = 0; msg('<span style="font-size:22px">Early / late</span>', 0.5); }
      else { me.v *= 0.35; me.combo = 0; me.stun = 0.8; A.Audio.play('bad'); msg('<span style="font-size:28px;color:#ff6b6b">Caught a crab!</span>', 0.8); return; }
      me.drive = 0; A.Audio.play('click');
    }
    function updRow(dt) {
      st.t += dt; var W = A.W(), me = st.me, keys = A.keys();
      if (st.phase === 'set') { if (st.t > 1.4 && !st.go) { st.go = 1; msg('GO!', 0.7); A.Audio.play('quest'); } if (st.t > 1.6) { st.phase = 'race'; st.t = 0; } rowHud(); return; }
      if (st.phase === 'done') { if (st.t > 3) endRow(); return; }
      // the dial: speeds up as you keep the rhythm
      var rate = Math.min(1.45, 0.85 + me.combo * 0.06);
      var prev = me.dial % 1; me.dial += rate * dt; var cur = me.dial % 1;
      if (prev < 0.5 && cur >= 0.5) { if (!me.pressed && st.t > 1) { me.combo = 0; } me.pressed = false; }
      if (me.stun > 0) me.stun -= dt;
      if (me.drive >= 0) { me.drive += dt / 0.42; if (me.drive >= 1) me.drive = -1; }
      me.ph = me.drive >= 0 ? me.drive * 0.35 : 0.35 + 0.65 * Math.max(0, Math.min(1, (cur - 0.4) / 0.6));
      if (!me.done) {
        me.v -= (0.05 * me.v * me.v + 0.06 * me.v) * dt; if (me.v < 0) me.v = 0;
        me.s += me.v * dt;
        var steer = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + (window.TOUCH ? TOUCH.x || 0 : 0);
        var nr = me.r + steer * 2.2 * dt, p = rpos(st.s0 + me.s, nr);
        if (Math.abs(nr) < C.half && W.waterDist(p[0], p[1]) < -2.2) me.r = nr; else { me.v *= 0.97; if (Math.random() < 0.05) msg('<span style="font-size:22px">Watch the bank!</span>', 0.6); }
      }
      st.rivals.forEach(function (r) {
        if (r.done) { r.v *= 0.98; r.s += r.v * dt; r.ph = (r.ph + dt * 0.5) % 1; return; }
        var sprint = r.s > st.len - 60 ? 0.35 : 0, target = r.base + sprint + Math.sin(st.t * 0.4 + r.base * 7) * 0.15;
        r.ph = (r.ph + dt * (0.55 + target * 0.08)) % 1; r.v += (target - r.v) * Math.min(1, dt * 0.8); r.s += r.v * (0.85 + 0.3 * Math.sin(r.ph * Math.PI * 2 + 1)) * dt;
      });
      [me].concat(st.rivals).forEach(function (b) { if (!b.done && b.s >= st.len) { b.done = true; st.finishers.push(b); if (b === me) { st.myTime = st.t; st.place = st.finishers.length; } } });
      if (me.done && st.phase === 'race') {
        st.phase = 'done'; st.t = 0; var pl = st.place;
        if (pl === 1) { A.Audio.play('win'); msg('1st! 🥇<small>' + st.myTime.toFixed(1) + ' s</small>', 3); } else { A.Audio.play(pl === 2 ? 'good' : 'bad'); msg((pl === 2 ? '2nd 🥈' : '3rd 🥉') + '<small>' + st.myTime.toFixed(1) + ' s</small>', 3); }
        button(null);
      }
      if (st.t > 150 && st.phase === 'race') { me.done = true; st.place = 3; st.myTime = st.t; st.phase = 'done'; st.t = 0; msg('Time up'); }
      rowHud();
    }
    function endRow() {
      var r = rec(), best = r.rowBest || 0, nb = st.place === 1 || !best ? false : false, t = st.myTime;
      if (t && (!r.rowBest || t < r.rowBest)) { r.rowBest = +t.toFixed(1); nb = true; }
      var bits = [0, 60, 35, 15][st.place] || 10, xp = [0, 50, 30, 15][st.place] || 10; reward(bits, xp);
      A.banner('Sculling race', ['', '1st place', '2nd place', '3rd place'][st.place] + ' · ' + (t ? t.toFixed(1) + ' s' : '') + (nb ? ' · personal best!' : '') + '<small>+' + bits + ' bits · +' + xp + ' XP</small>', '#48dbfb');
      finish(false);
    }

    // ---------- shared ----------
    function press() {
      if (!st) return;
      if (st.kind === 'kick') {
        if (st.phase === 'aim') { st.phase = 'power'; st.t = 0; st.pow = 0; button('KICK'); kickHud(); }
        else if (st.phase === 'power') { st.phase = 'runup'; st.runup = 0; button(null); kickHud(); }
      } else if (st.kind === 'row') pressRow();
    }
    function finish(quit) {
      if (!st) return;
      var was = st; st = null; hideUI(); A.cam().cur = undefined;
      if (was.kind !== 'row') team().forEach(function (c) { c.wait = 0.5; c.tx = c.x; c.tz = c.z; });
      if (quit) A.toast('Session stopped');
    }
    async function menu(c) {
      if (st) return;
      var r = rec();
      if (c.extra === 'coach') {
        var ch = await A.dialog([[c, 'Grand to see you down at the Eisenhower fields! Fancy a go? Goal kicking is five kicks at the posts with the wind about' + (r.kickBest ? ' (your best: ' + r.kickBest + '/5)' : '') + '. Or take the ball from our 22 and try to get it past the 2nd XV' + (r.runBest ? ' (best: ' + r.runBest + ' pts)' : '') + '.']], ['Goal kicking', 'Try run', 'Maybe later']);
        if (ch === 0) startKicks(); else if (ch === 1) startRun();
      } else if (c.extra === 'rowcoach') {
        var ch2 = await A.dialog([[c, 'Welcome to the boat club! There’s a single scull on the pontoon with your name on it. Race two of our scullers down the buoyed course — pull when the needle hits the green, keep the rhythm and you’ll fly' + (r.rowBest ? ' (your best: ' + r.rowBest + ' s)' : '') + '. Catch the timing wrong and you’ll catch a crab!']], ['Let’s race!', 'Not today']);
        if (ch2 === 0) startRow();
      }
    }
    function update(dt) {
      if (msgT > 0) { msgT -= dt; if (msgT <= 0 && msgEl) msgEl.style.opacity = 0; }
      if (!st) return;
      if (st.kind === 'kick') updKick(dt); else if (st.kind === 'run') updRun(dt); else if (st.kind === 'row') updRow(dt);
    }
    function locks() { return !!st && (st.kind === 'kick' || st.kind === 'row' || (st.kind === 'run' && st.phase !== 'run')); }
    function camera(cam, dt) {
      if (!st) return false;
      if (st.kind === 'kick') {
        var b = st.ball, aim = st.aim || st.base, dx = Math.sin(aim), dz = Math.cos(aim), e, t;
        if (st.phase === 'fly' || st.phase === 'result') { var bp = P2W(b.x, b.z), from = P2W(b.x - dx * 7, b.z - dz * 7); e = [from[0], gy0 + Math.max(2.2, b.y * 0.6 + 1.5), from[1]]; t = [bp[0], gy0 + b.y, bp[1]];
          if (st.phase === 'result') { var pz = P2W(0, PT.d / 2 - 14); e = [pz[0], gy0 + 6, pz[1]]; var po = P2W(0, PT.d / 2); t = [po[0], gy0 + 4, po[1]]; } }
        else { var c0 = P2W(st.lx - dx * 4.6 + dz * 1.5, st.lz - dz * 4.6 - dx * 1.5), c1 = P2W(st.lx + dx * 25, st.lz + dz * 25); e = [c0[0], gy0 + 2.1, c0[1]]; t = [c1[0], gy0 + 3.0, c1[1]]; }   // over the kicker's right shoulder
        smooth(cam, e, t, dt, st.phase === 'fly' ? 8 : 5); return true;
      }
      if (st.kind === 'row') {
        var me = st.me, p = rpos(st.s0 + st.dir * me.s, me.r), fx = p[2] * st.dir, fz = p[3] * st.dir, wy = BC.WATER_Y;
        smooth(cam, [p[0] - fx * 10 + fz * 2.5, wy + 3.8, p[1] - fz * 10 - fx * 2.5], [p[0] + fx * 8, wy + 0.6, p[1] + fz * 8], dt, 4); return true;
      }
      return false;
    }
    function smooth(cam, e, t, dt, k) {
      if (!cam.sE) { cam.sE = e.slice(); cam.sT = t.slice(); }
      var a = Math.min(1, dt * k); for (var i = 0; i < 3; i++) { cam.sE[i] += (e[i] - cam.sE[i]) * a; cam.sT[i] += (t[i] - cam.sT[i]) * a; }
      cam.eye = cam.sE.slice(); cam.target = cam.sT.slice();
    }
    function draw(sh) {
      if (!st) { var cam0 = A.cam(); cam0.sE = null; return; }
      var R = A.R(), box = R.meshCache.box, sph = R.meshCache.sphere;
      if (st.kind === 'kick') {
        var b = st.ball, bp = P2W(b.x, b.z);
        R.draw(sph, M4.trs(bp[0], gy0 + b.y, bp[1], yawL(Math.sin(st.aim || st.base), Math.cos(st.aim || st.base)), 0.2, 0.2, 0.3, b.rot, 0), [0.95, 0.93, 0.88, 1], 0);   // rugby ball
        if (st.phase === 'aim' || st.phase === 'power') {
          R.draw(box, M4.trs(bp[0], gy0 + 0.06, bp[1], 0, 0.12, 0.1, 0.12), [0.95, 0.5, 0.1, 1], 0);   // kicking tee
          if (!sh) for (var k = 1; k <= 7; k++) { var q = P2W(st.lx + Math.sin(st.aim) * k * 1.6, st.lz + Math.cos(st.aim) * k * 1.6); R.draw(box, M4.trs(q[0], gy0 + 0.1, q[1], yawL(Math.sin(st.aim), Math.cos(st.aim)), 0.3, 0.03, 0.7), [1, 1, 1, 1], 0.6); }
        }
      } else if (st.kind === 'run' && st.phase !== 'over') {
        var pl = A.player(), fx = Math.sin(pl.ry), fz = Math.cos(pl.ry);
        R.draw(sph, M4.trs(pl.x + fx * 0.45 + fz * 0.15, pl.y + 1.05, pl.z + fz * 0.45 - fx * 0.15, pl.ry, 0.2, 0.2, 0.3, 0.6, 0), [0.95, 0.93, 0.88, 1], 0);
      } else if (st.kind === 'row') {
        var wy = BC.WATER_Y, look = G().look, kit = BC.hex(look.c1), all = [{ b: st.me, kit: [kit[0], kit[1], kit[2]], hull: [0.97, 0.97, 0.95], blade: BC.hex(look.c2 || '#ffffff') }].concat(st.rivals.map(function (r) { return { b: r, kit: r.col, hull: [0.92, 0.88, 0.4], blade: r.col }; }));
        all.forEach(function (o) {
          var p = rpos(st.s0 + st.dir * o.b.s, o.b.r), ry = Math.atan2(p[2] * st.dir, p[3] * st.dir), bob = Math.sin(A.T() * 1.7 + o.b.r) * 0.03;
          var W0 = M4.trs(p[0], wy + 0.04 + bob, p[1], ry, 1, 1, 1, 0, Math.sin(A.T() * 1.3 + o.b.r) * 0.015);   // the bow points along the course (rowers face the stern)
          BC.drawShell(R, W0, { n: 1, hull: o.hull, kit: o.kit, blade: o.blade, ph: o.b.ph, sh: sh, splash: sh ? null : function (tip) { if (Math.random() < 0.5) { var wp = M4.mul(W0, M4.trs(tip[0], 0, tip[2])); for (var i = 0; i < 3; i++) A.FX.spawn({ x: wp[12], y: wy + 0.1, z: wp[14], vx: (Math.random() - 0.5) * 1.5, vy: 1 + Math.random() * 1.5, vz: (Math.random() - 0.5) * 1.5, life: 0.5, size: 0.09, grow: 0, col: [0.9, 0.95, 1] }); } } });
        });
        if (!sh) for (var s = 0; s <= st.len; s += 25) [-1, 1].forEach(function (e) {   // buoyed course and the finish line
          var lane = Math.min(C.half, Math.max(Math.abs(st.lanes[1]), Math.abs(st.lanes[2])) + 3), q = rpos(st.s0 + st.dir * s, e * lane), fin = s >= st.len;
          R.draw(sph, M4.trs(q[0], wy + 0.12, q[1], 0, fin ? 0.9 : 0.55, fin ? 0.9 : 0.55, fin ? 0.9 : 0.55), fin ? [0.9, 0.15, 0.15, 1] : [1, 0.55, 0.1, 1], 0.2);
          if (fin) { R.draw(box, M4.trs(q[0], wy + 1.5, q[1], 0, 0.12, 3, 0.12), [0.95, 0.95, 0.95, 1], 0); R.draw(box, M4.trs(q[0], wy + 2.7, q[1], 0, 0.8, 0.5, 0.05), [0.1, 0.1, 0.1, 1], 0); }
        });
      }
    }
    function owns(c) { return !!st && c.extra === 'rugby' && st.kind !== 'row'; }
    function hidePlayer() { return !!st && st.kind === 'row'; }
    function noSprint() { return !!st && st.kind === 'run' && st.stam <= 0.02; }
    return { menu: menu, update: update, locks: locks, camera: camera, draw: draw, owns: owns, hidePlayer: hidePlayer, noSprint: noSprint, active: function () { return !!st; }, debug: function () { return st; }, press: press, start: { kicks: startKicks, run: startRun, row: startRow } };
  };
})();
