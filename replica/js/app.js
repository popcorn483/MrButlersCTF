/* School replica: walk round the new Enniskillen Royal Grammar School as drawn, or fly over it as a drone. */
(function (BC) {
  'use strict';
  var canvas = document.getElementById('c'), R = new BC.Renderer(canvas), W, T = 0, last = performance.now();
  var hud = document.getElementById('where'), modeBtn = document.getElementById('mode');
  var me = { x: -7, y: 1.95, z: 12, vy: 0, yaw: 0, pitch: 0.04, fly: false, onGround: false };
  var RAD = 0.28, HEIGHT = 1.75, STEP = 0.42, EYE = 1.62;
  var HOOKS = BC.hooks = BC.hooks || [];   // the game layer (js/play.js): update / shadow / draw / alpha / fly
  function hook(n, a1, a2, a3) { for (var i = 0; i < HOOKS.length; i++) if (HOOKS[i][n]) HOOKS[i][n](a1, a2, a3); }
  var keys = {}, stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0 }, vert = 0;

  function q() { var s = location.search; return function (k) { var m = s.match(new RegExp('[?&]' + k + '=([^&]*)')); return m ? decodeURIComponent(m[1]) : null; }; }
  var Q = q();
  if (Q('at')) { var a = Q('at').split(',').map(Number); me.x = a[0]; me.y = a[1]; me.z = a[2]; if (a.length > 3) me.yaw = a[3]; if (a.length > 4) me.pitch = a[4]; }
  if (Q('fly')) me.fly = true;
  BC.tourOnly = !!(Q('fly') || Q('at') || Q('tour'));   // (straight into the tour: no title, no game)

  // ---------- collision ----------
  var stamp = 0;
  function nearAll(x, z, r) {
    var C = W.cols, out = [], s = ++stamp;
    for (var gx = Math.floor((x - r) / C.S); gx <= Math.floor((x + r) / C.S); gx++)
      for (var gz = Math.floor((z - r) / C.S); gz <= Math.floor((z + r) / C.S); gz++) {
        var a = C.grid[gx + ',' + gz]; if (!a) continue;
        for (var i = 0; i < a.length; i++) if (a[i]._s !== s) { a[i]._s = s; if (a[i].game && !BC.gameOn) continue; out.push(a[i]); }
      }
    return out;
  }
  function floorUnder(x, z, y, r) {   // the highest walkable top at or below y + STEP under the player's feet
    var g = W.groundAt(x, z), L = nearAll(x, z, r), C = W.cols;
    for (var i = 0; i < L.length; i++) {
      var c = L[i]; if (c.y1 > y + STEP || c.y1 <= g) continue;
      var l = C.local(c, x, z); if (Math.abs(l[0]) <= c.hw + r * 0.35 && Math.abs(l[1]) <= c.hd + r * 0.35) g = c.y1;
    }
    return g;
  }
  function pushOut(p) {
    var C = W.cols;
    for (var it = 0; it < 3; it++) {
      var L = nearAll(p.x, p.z, RAD + 0.1), moved = false;
      for (var i = 0; i < L.length; i++) {
        var c = L[i]; if (c.y1 <= p.y + STEP || c.y0 >= p.y + HEIGHT) continue;
        var l = C.local(c, p.x, p.z), qx = Math.max(-c.hw, Math.min(c.hw, l[0])), qz = Math.max(-c.hd, Math.min(c.hd, l[1]));
        var dx = l[0] - qx, dz = l[1] - qz, d = Math.hypot(dx, dz);
        if (d >= RAD) continue;
        var nx, nz, pen;
        if (d > 1e-6) { nx = dx / d; nz = dz / d; pen = RAD - d; }
        else {   // centre inside the box: out through the nearest face
          var ex = c.hw - Math.abs(l[0]), ez = c.hd - Math.abs(l[1]);
          if (ex < ez) { nx = l[0] < 0 ? -1 : 1; nz = 0; pen = ex + RAD; } else { nx = 0; nz = l[1] < 0 ? -1 : 1; pen = ez + RAD; }
        }
        // back to world: local x axis = (ca, -sa), z axis = (sa, ca)
        p.x += (nx * c.ca + nz * c.sa) * pen; p.z += (-nx * c.sa + nz * c.ca) * pen; moved = true;
      }
      if (!moved) break;
    }
  }

  // ---------- input ----------
  addEventListener('keydown', function (e) { if (BC.uiBusy && BC.uiBusy()) return; keys[e.code] = true; if (e.code === 'KeyF') setFly(!me.fly); if (e.code === 'KeyV') setView(!TP); hook('key', e); });
  addEventListener('keyup', function (e) { keys[e.code] = false; });
  var drag = null;
  canvas.addEventListener('mousedown', function (e) { drag = { x: e.clientX, y: e.clientY }; });
  addEventListener('mouseup', function () { drag = null; });
  addEventListener('mousemove', function (e) { if (!drag) return; me.yaw -= (e.clientX - drag.x) * 0.005; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch + (e.clientY - drag.y) * 0.005)); drag = { x: e.clientX, y: e.clientY }; });
  var stickEl = document.getElementById('stick'), knob = document.getElementById('knob');
  function touchStart(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.target.closest && t.target.closest('button')) continue;
      if (t.clientX < innerWidth * 0.45 && stick.id === null) { stick.id = t.identifier; stick.ox = t.clientX; stick.oy = t.clientY; stickEl.style.left = (t.clientX - 60) + 'px'; stickEl.style.top = (t.clientY - 60) + 'px'; stickEl.style.opacity = 1; }
      else if (look.id === null) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; }
    }
    e.preventDefault();
  }
  function touchMove(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === stick.id) { var dx = t.clientX - stick.ox, dy = t.clientY - stick.oy, l = Math.hypot(dx, dy), m = Math.min(l, 55) / (l || 1); stick.x = dx * m / 55; stick.y = dy * m / 55; knob.style.transform = 'translate(' + dx * m + 'px,' + dy * m + 'px)'; }
      else if (t.identifier === look.id) { me.yaw -= (t.clientX - look.x) * 0.006; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch + (t.clientY - look.y) * 0.006)); look.x = t.clientX; look.y = t.clientY; }
    }
    e.preventDefault();
  }
  function touchEnd(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === stick.id) { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; stickEl.style.opacity = 0.35; }
      if (t.identifier === look.id) look.id = null;
    }
  }
  canvas.addEventListener('touchstart', touchStart, { passive: false }); canvas.addEventListener('touchmove', touchMove, { passive: false });
  canvas.addEventListener('touchend', touchEnd); canvas.addEventListener('touchcancel', touchEnd);
  function hold(id, v) { var b = document.getElementById(id); function on(e) { vert = v; e.preventDefault(); } function off() { vert = 0; }
    b.addEventListener('touchstart', on, { passive: false }); b.addEventListener('touchend', off); b.addEventListener('mousedown', on); b.addEventListener('mouseup', off); b.addEventListener('mouseleave', off); }
  hold('up', 1); hold('down', -1);
  // ---------- third person: you see yourself - a robot pupil with a school bag - from behind; V (or the 👁 button) for first person.
  //            The camera never passes through a wall: it closes in, and right up close it is your own eyes. The drone is always
  //            first person ----------
  var TP = true; try { TP = localStorage.getItem('replica.view') !== 'first'; } catch (e) {}
  var camD = 3.2, avRy = me.yaw + Math.PI, AV = { body: 'bot', eyes: 'two', pattern: 'belly', hat: 'none', back: 'pack', trail: 'none', c1: '#1f3a73', c2: '#f5f6fa', c3: '#8e1b2f', iris: '#2e86de', scale: 0.8 };
  BC.avatarLook = AV;
  function setView(tp) { TP = tp; try { localStorage.setItem('replica.view', tp ? 'third' : 'first'); } catch (e) {} var b = document.getElementById('view'); if (b) b.textContent = tp ? '👁 1st person' : '👁 3rd person'; }
  function blocked(x, y, z) {   // is this point inside anything solid (or under the ground)?
    if (y < W.groundAt(x, z) + 0.15) return true;
    var L = nearAll(x, z, 0.25);
    for (var i = 0; i < L.length; i++) { var c = L[i]; if (c.kind === 6 || y < c.y0 - 0.12 || y > c.y1 + 0.12) continue;
      var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw + 0.16 && Math.abs(l[1]) <= c.hd + 0.16) return true; }
    return false; }
  function setFly(f) { me.fly = f; document.body.classList.toggle('fly', f); modeBtn.textContent = f ? '🚶 Walk' : '🚁 Drone'; if (!f) me.vy = 0; hook('fly', f); }
  modeBtn.addEventListener('click', function () { setFly(!me.fly); });
  document.getElementById('run').addEventListener('click', function () { this.classList.toggle('on'); });

  // ---------- where am I ----------
  function storeyName(y) { if (y < 1.9) return 'Level 00'; if (y < 6.2) return 'Level 01'; return 'Level 02'; }
  function where() {
    var best = null, bd = 9e9;
    W.labels.forEach(function (l) { if (Math.abs(l[2] - me.y) > 1.9) return; var d = Math.hypot(l[0] - me.x, l[1] - me.z); if (d < bd) { bd = d; best = l; } });
    hud.textContent = (me.fly ? 'Drone · ' + Math.round(me.y + 71.2) + ' m above sea level' : storeyName(me.y)) + (best && bd < 7 && !me.fly ? ' · ' + best[4] : '');
  }

  // ---------- loop ----------
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    var frozen = BC.uiBusy && BC.uiBusy(); if (frozen) { keys = {}; stick.x = stick.y = 0; }
    var fx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
    var fz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
    var run = keys.ShiftLeft || document.getElementById('run').classList.contains('on');
    var sp = me.fly ? (run ? 30 : 12) : (run ? 5.2 : 2.6) * (BC.speedMul || 1), sy = Math.sin(me.yaw), cy = Math.cos(me.yaw);
    // forward is -z rotated by yaw
    var mx = (-sy * fz + cy * fx) * sp * dt, mz = (-cy * fz - sy * fx) * sp * dt;
    if (me.fly) {
      me.x += mx; me.z += mz; me.y += ((keys.KeyE || keys.Space ? 1 : 0) - (keys.KeyQ ? 1 : 0) + vert) * sp * 0.7 * dt;
      me.y = Math.max(W.groundAt(me.x, me.z) + 0.3, Math.min(160, me.y));
    } else {
      var nsub = Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.1));
      for (var s = 0; s < nsub; s++) { me.x += mx / nsub; me.z += mz / nsub; pushOut(me); var g = floorUnder(me.x, me.z, me.y, RAD); if (g > me.y && g <= me.y + STEP) me.y = g; }
      var gnd = floorUnder(me.x, me.z, me.y, RAD);
      if ((keys.Space || BC.jumpReq) && me.onGround) { me.vy = BC.jumpV || 4.2; me.onGround = false; } BC.jumpReq = false;
      me.vy -= 9.8 * dt; me.y += me.vy * dt;
      if (me.y <= gnd) { me.y = gnd; me.vy = 0; me.onGround = true; } else me.onGround = me.y - gnd < 0.05;
      if (me.y < -40) { me.x = -7; me.y = 1.95; me.z = 12; me.vy = 0; }
      me.speed = Math.hypot(mx, mz) / Math.max(dt, 1e-3);
    }
    var eye = [me.x, me.y + (me.fly ? 0 : EYE), me.z], cp = Math.cos(me.pitch);
    var dir = [-Math.sin(me.yaw) * cp, -Math.sin(me.pitch), -Math.cos(me.yaw) * cp];
    var third = TP && !me.fly;
    if (third) {
      // the avatar turns to face the way you are going
      if (me.speed > 0.2) { var want = Math.atan2(mx, mz), dr = Math.atan2(Math.sin(want - avRy), Math.cos(want - avRy)); avRy += dr * Math.min(1, dt * 10); }
      var head = [me.x, me.y + 1.45, me.z], room = 3.2;
      for (var sd = 0.3; sd <= 3.2; sd += 0.1) if (blocked(head[0] - dir[0] * sd, head[1] - dir[1] * sd, head[2] - dir[2] * sd)) { room = Math.max(0, sd - 0.3); break; }
      camD = room < camD ? room : camD + (room - camD) * Math.min(1, dt * 3);   // (in at once, out gently)
      if (camD > 0.75) eye = [head[0] - dir[0] * camD, head[1] - dir[1] * camD, head[2] - dir[2] * camD];
      else third = false;   // (squeezed: your own eyes)
    }
    me.third = third;
    var tgt = [eye[0] + dir[0], eye[1] + dir[1], eye[2] + dir[2]];
    var cam = { eye: eye, target: tgt, fov: window.__fov || 1.15 };
    hook('update', me, dt, T);
    // the shadow map is redrawn only when you have moved a few metres from where it was last drawn, or four times a second (for
    // anything moving about): the sun stands still, so the rest of the time last frame's map is as good
    shAge += dt;
    if (R.shadowsOn && (!shAt || shAge > 0.25 || Math.hypot(me.x - shAt[0], me.z - shAt[2]) > (me.fly ? 8 : 3) || Math.abs(me.y - shAt[1]) > 2 || me.fly !== shAt[3])) {
      if (R.beginShadow(me.x, me.y, me.z, me.fly ? 90 : 45, T)) { R.draw(W.mesh, BC.M4.ident()); W.forest.draw(eye, true, me.fly ? 90 : 45); hook('shadow', R); R.endShadow(); }
      shAt = [me.x, me.y, me.z, me.fly]; shAge = 0; }
    R.begin(cam, T);
    R.draw(W.ground, BC.M4.ident()); R.draw(W.far, BC.M4.ident()); W.forest.draw(eye, false);
    R.draw(W.mesh, BC.M4.ident()); if (!me.fly || me.y < 30) R.draw(W.furn, BC.M4.ident()); if (BC.drawDoors) BC.drawDoors(R, W.doors, me, dt);
    if (third && BC.Char && R.meshCache.sph) BC.Char.draw(R, AV, { t: T, walk: Math.min(1.3, (me.speed || 0) / 2.6), seed: 1, air: me.onGround ? 0 : 1 }, me.x, me.y, me.z, avRy);
    hook('draw', R, cam, T);
    R.alpha(true); R.draw(W.glass, BC.M4.ident(), [1, 1, 1, 0.32]); hook('alpha', R, cam, T);
    if (third && R.meshCache.disc) R.draw(R.meshCache.disc, BC.M4.trs(me.x, floorUnder(me.x, me.z, me.y + 0.1, 0.1) + 0.03, me.z, 0, 0.75, 0.01, 0.75), [0, 0, 0, 0.3]);   // (a soft shadow under you)
    R.alpha(false);
    R.finish();
    // keep it smooth: when frames run slow for a second the picture drops to fewer pixels (and smaller shadows), and comes back
    // up when there is time to spare. (dt is capped at 50 ms, so the raw clock is used here)
    var raw = (now - pnow) / 1000; pnow = now; if (raw > 0 && raw < 0.5) { ftA += (raw - ftA) * 0.05; }
    perfT += dt;
    if (perfT > 1.2) { perfT = 0;
      if (ftA > 1 / 40 && R.maxPix > 0.32e6) { R.maxPix = Math.max(0.32e6, R.maxPix * 0.78); if (R.maxPix < 0.9e6 && R.shadowSize > 1024) R.setShadowSize(1024); }
      else if (ftA < 1 / 57 && R.maxPix < PIX0) { R.maxPix = Math.min(PIX0, R.maxPix * 1.12); } }
    if ((T * 4 | 0) !== ((T - dt) * 4 | 0) && !BC.gameOn) where();
    window.__state = { x: me.x, y: me.y, z: me.z, yaw: me.yaw, fly: me.fly, t: T };
    requestAnimationFrame(frame);
  }
  var shAt = null, shAge = 0, pnow = performance.now(), ftA = 1 / 60, perfT = 0, PIX0 = 2100000;
  function start() {
    R.scale = Math.min(1, 2 / Math.min(devicePixelRatio || 1, 2)); R.setShadowSize(Math.min(2048, R.gl.getParameter(R.gl.MAX_TEXTURE_SIZE) || 2048));
    R.maxPix = PIX0 = Math.min(2100000, (screen.width || 1920) * (screen.height || 1080));
    R.env.fogR = [420, 2300];   // (a clear day: the lough and the hills beyond in view, as in the walkthrough)
    W = BC.buildSchool(R);
    if (!Q('at')) { me.y = Math.max(me.y, W.groundAt(me.x, me.z)); }
    setFly(me.fly);
    document.getElementById('load').style.display = 'none';
    BC.replica = { me: me, W: W, R: R, floorUnder: floorUnder, pushOut: pushOut, setFly: setFly, setView: setView, nearAll: nearAll, keys: function () { return keys; } };
    hook('ready', BC.replica);
    if (BC.Char && !R.meshCache.sph) BC.Char.init(R);
    var vb = document.getElementById('view'); if (vb) vb.addEventListener('click', function () { setView(!TP); }); setView(TP);
    requestAnimationFrame(frame);
  }
  setTimeout(start, 30);
})(window.BC = window.BC || {});
