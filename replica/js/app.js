/* School replica: walk round the new Enniskillen Royal Grammar School as drawn, or fly over it as a drone. */
(function (BC) {
  'use strict';
  var canvas = document.getElementById('c'), R = new BC.Renderer(canvas), W, T = 0, last = performance.now();
  var hud = document.getElementById('where'), modeBtn = document.getElementById('mode');
  var me = { x: -7, y: 1.95, z: 12, vy: 0, yaw: 0, pitch: 0.04, fly: false, onGround: false };
  var RAD = 0.28, HEIGHT = 1.75, STEP = 0.42, STEP2 = 0.62, EYE = 1.62;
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
        var a = C.grid.get ? C.grid.get((gx + 32768) * 65536 + gz + 32768) : C.grid[gx + ',' + gz]; if (!a) continue;   // (a Map since v215; a cached older world.js keeps its string keys)
        for (var i = 0; i < a.length; i++) if (a[i]._s !== s) { a[i]._s = s; if ((a[i].game && !BC.gameOn) || a[i].off) continue; out.push(a[i]); }
      }
    return out;
  }
  function floorUnder(x, z, y, r) {   // the highest walkable top at or below y + STEP under the player's feet
    var g = W.groundAt(x, z), L = nearAll(x, z, r), C = W.cols;
    for (var i = 0; i < L.length; i++) {
      var c = L[i]; if (c.y1 > y + (c.kind === 5 ? STEP2 : STEP) || c.y1 <= g) continue;   // (a stair's tread: up to STEP2 - the steeper flights' treads are shorter than you are wide, so two can be under you at once)
      var l = C.local(c, x, z); if (Math.abs(l[0]) <= c.hw + r * 0.35 && Math.abs(l[1]) <= c.hd + r * 0.35) g = c.y1;
    }
    return g;
  }
  function wetDepth(x, z) { var gw = W.groundAt(x, z), wd = W.waterDist ? W.waterDist(x, z) : 99, d = Math.max(W.lough - 0.15 - gw, -0.4 - wd); return d > 0 ? d : 0; }
  function wetStep(ox, oz) { var d = wetDepth(me.x, me.z); if (!(d > 0)) return false;
    if (floorUnder(me.x, me.z, me.y, RAD) > W.groundAt(me.x, me.z) + 0.02) return false;   // (on a jetty, a deck, a lock wall)
    return d > wetDepth(ox, oz) - 1e-4; }
  function pushOut(p) {
    var C = W.cols;
    for (var it = 0; it < 3; it++) {
      var L = nearAll(p.x, p.z, RAD + 0.1), moved = false;
      for (var i = 0; i < L.length; i++) {
        var c = L[i]; if (c.y1 <= p.y + (c.kind === 5 ? STEP2 : STEP) || c.y0 >= p.y + HEIGHT) continue;
        var l = C.local(c, p.x, p.z), qx = Math.max(-c.hw, Math.min(c.hw, l[0])), qz = Math.max(-c.hd, Math.min(c.hd, l[1]));
        var dx = l[0] - qx, dz = l[1] - qz, d = Math.hypot(dx, dz);
        var rr = c.kind === 7 ? 0.2 : RAD; if (d >= rr) continue;   // (furniture: you can squeeze past a desk or table)
        var nx, nz, pen;
        if (d > 1e-6) { nx = dx / d; nz = dz / d; pen = rr - d; }
        else {   // centre inside the box: out through the nearest face
          var ex = c.hw - Math.abs(l[0]), ez = c.hd - Math.abs(l[1]);
          if (ex < ez) { nx = l[0] < 0 ? -1 : 1; nz = 0; pen = ex + rr; } else { nx = 0; nz = l[1] < 0 ? -1 : 1; pen = ez + rr; }
        }
        // back to world: local x axis = (ca, -sa), z axis = (sa, ca)
        p.x += (nx * c.ca + nz * c.sa) * pen; p.z += (-nx * c.sa + nz * c.ca) * pen; moved = true;
      }
      if (!moved) break;
    }
  }

  // ---------- input ----------
  addEventListener('keydown', function (e) { if (BC.uiBusy && BC.uiBusy()) return; keys[e.code] = true; if (e.code === 'KeyF') setFly(!me.fly); if (e.code === 'KeyV') setView(!TP); hook('key', e); });
  addEventListener('keyup', function (e) { keys[e.code] = false; if (e.key === 'Meta' || e.key === 'Control' || e.key === 'Alt') releaseAll(); });
  // (a key held down when the page loses focus - a click outside the window, another tab, a dialog, a right-click menu - never gets
  //  its key-up: everything held is let go then, or you walked on by yourself and could not stop)
  function releaseAll() { for (var k in keys) keys[k] = false; drag = null; vert = 0;
    if (typeof stick !== 'undefined' && stick) { stick.id = null; stick.x = stick.y = 0; var kn = document.getElementById('knob'); if (kn) kn.style.transform = ''; } }
  addEventListener('blur', releaseAll); addEventListener('pagehide', releaseAll); addEventListener('contextmenu', releaseAll);
  document.addEventListener('visibilitychange', function () { if (document.hidden) releaseAll(); });
  document.addEventListener('mouseleave', releaseAll);
  document.addEventListener('focusin', function (e) { if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) releaseAll(); });
  var drag = null;
  // (in the game, with a mouse: a click captures the pointer - it disappears, the mouse looks round freely, a crosshair marks the
  //  middle of the screen and clicks attack. It is let go for every panel, dialogue and menu, and by Esc. Elsewhere: drag to look)
  function plOn() { return document.pointerLockElement === canvas; }
  var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches, plTold = false;
  canvas.addEventListener('mousedown', function (e) {
    if (BC.gameOn && e.button === 0 && !coarse && !plOn() && !(BC.uiBusy && BC.uiBusy()) && canvas.requestPointerLock) {
      try { var pr = canvas.requestPointerLock(); if (pr && pr.catch) pr.catch(function () {}); } catch (x) {} BC.plJust = true;
      if (!plTold && BC.game && BC.game.toast) { plTold = true; BC.game.toast('🖱️ Mouse captured: move it to look round, click to attack. The keys are in the card bottom left (<b>H</b> hides it) - <b>V</b> 1st/3rd person, <b>F</b> drone, <b>M</b> map. <b>Esc</b> frees the pointer.', 6000); } return; }
    drag = { x: e.clientX, y: e.clientY }; });
  addEventListener('mouseup', function () { drag = null; });
  addEventListener('mousemove', function (e) {
    if (plOn()) { me.yaw -= (e.movementX || 0) * 0.0024; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch + (e.movementY || 0) * 0.0024)); return; }
    if (!drag) return; me.yaw -= (e.clientX - drag.x) * 0.005; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch + (e.clientY - drag.y) * 0.005)); drag = { x: e.clientX, y: e.clientY }; });
  document.addEventListener('pointerlockchange', function () { document.body.classList.toggle('plock', plOn()); if (!plOn()) releaseAll(); });
  (function () { var ch = document.createElement('div'); ch.id = 'xhair'; ch.style.cssText = 'position:fixed;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;z-index:5;pointer-events:none;display:none;background:radial-gradient(circle,#fff 0 2px,transparent 2.5px),linear-gradient(#fff,#fff) 50% 0/2px 7px no-repeat,linear-gradient(#fff,#fff) 50% 100%/2px 7px no-repeat,linear-gradient(#fff,#fff) 0 50%/7px 2px no-repeat,linear-gradient(#fff,#fff) 100% 50%/7px 2px no-repeat;filter:drop-shadow(0 0 2px rgba(0,0,0,.9))';
    document.body.appendChild(ch); var st = document.createElement('style'); st.textContent = 'body.plock #xhair{display:block!important} body.game canvas{cursor:crosshair}'; document.head.appendChild(st); })();
  BC.freePointer = function () { if (plOn() && document.exitPointerLock) document.exitPointerLock(); };
  // (with the pointer captured the buttons can't be clicked: each says its key, and a card of the keys shows while it's captured -
  //  H hides or shows the card)
  (function () {
    var KB = [['run', 'Shift'], ['view', 'V'], ['mode', 'F']];
    KB.forEach(function (k) { var b = document.getElementById(k[0]); if (b) { b.setAttribute('data-k', k[1]); b.title = (b.title ? b.title + ' ' : '') + '(' + k[1] + ')'; } });
    var st = document.createElement('style');
    st.textContent = '#top button[data-k]::after{content:attr(data-k);margin-left:6px;font:600 10px/1 system-ui,sans-serif;padding:2px 4px;border:1px solid currentColor;border-radius:4px;opacity:.7;vertical-align:1px}' +
      '#keys{position:fixed;left:12px;bottom:12px;z-index:6;pointer-events:none;display:none;background:rgba(10,16,24,.72);color:#e8eef5;border-radius:10px;padding:8px 10px;font:12px/1.55 system-ui,sans-serif;max-width:300px;box-shadow:0 2px 10px rgba(0,0,0,.35)}' +
      '#keys b{display:block;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#7fd6ff;margin-bottom:2px}#keys kbd{display:inline-block;min-width:16px;text-align:center;font:600 11px/1 system-ui,sans-serif;padding:2px 4px;margin-right:3px;border:1px solid #9fb3c8;border-bottom-width:2px;border-radius:4px;background:#1c2733;color:#fff}' +
      '#keys .r{display:flex;gap:10px}#keys .r span{flex:1;white-space:nowrap}#keys i{font-style:normal;color:#9fb3c8;font-size:11px}' +
      'body.plock #keys{display:block} body.plock.nokeys #keys{display:none} body.in-cine #keys{display:none!important} @media (pointer: coarse){#keys{display:none!important}}';
    document.head.appendChild(st);
    var el = document.createElement('div'); el.id = 'keys';
    function r(a, b) { return '<div class="r"><span>' + a + '</span><span>' + (b || '') + '</span></div>'; }
    el.innerHTML = '<b>Keys</b>' +
      r('<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move', '<kbd>Shift</kbd> run') +
      r('<kbd>Space</kbd> jump', '🖱️ look · click attack') +
      r('<kbd>E</kbd> talk / use', '<kbd>Q</kbd> / <kbd>K</kbd> attack') +
      r('<kbd>1</kbd>–<kbd>6</kbd> weapon', '<kbd>Tab</kbd> next weapon') +
      r('<kbd>B</kbd> armoury', '<kbd>J</kbd> journal') +
      r('<kbd>M</kbd> map', '<kbd>C</kbd> coordinates') +
      r('<kbd>V</kbd> 1st / 3rd person', '<kbd>F</kbd> drone') +
      r('<kbd>PgUp</kbd> <kbd>PgDn</kbd> lift', '') +
      r('<kbd>Esc</kbd> free the mouse', '<kbd>H</kbd> hide this') +
      '<i>In the drone: Space or E up, Q down, F to land</i>';
    document.body.appendChild(el);
    try { if (localStorage.getItem('replica.keys') === 'off') document.body.classList.add('nokeys'); } catch (x) {}
    window.addEventListener('keydown', function (e) { if (e.code !== 'KeyH' || e.repeat || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
      var off = document.body.classList.toggle('nokeys'); try { localStorage.setItem('replica.keys', off ? 'off' : 'on'); } catch (x) {} });
  })();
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
  document.addEventListener('touchend', touchEnd); document.addEventListener('touchcancel', touchEnd);   // (a finger lifted off the canvas, over a button)
  function hold(id, v) { var b = document.getElementById(id); function on(e) { vert = v; e.preventDefault(); } function off() { vert = 0; }
    b.addEventListener('touchstart', on, { passive: false }); b.addEventListener('touchend', off); b.addEventListener('mousedown', on); b.addEventListener('mouseup', off); b.addEventListener('mouseleave', off); }
  hold('up', 1); hold('down', -1);
  // ---------- third person: you see yourself - a robot pupil with a school bag - from behind; V (or the 👁 button) for first person.
  //            The camera never passes through a wall: it closes in, and right up close it is your own eyes. The drone is always
  //            a quadcopter, seen from behind (V: its own camera) ----------
  var TP = true; try { TP = localStorage.getItem('replica.view') !== 'first'; } catch (e) {}
  // ---- coordinates on screen, for finding things (C shows or hides it; click it to copy) ----
  var CO = { on: true, el: null, t: 0, txt: '' };
  try { CO.on = localStorage.getItem('replica.coords') !== 'off'; } catch (e) {}
  function coordsEl() {
    if (CO.el) return CO.el;
    var d = document.createElement('div'); d.id = 'coords'; d.title = 'Your position (metres; x east, y up, z south). Click to copy. C hides it.';
    d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:max(6px,env(safe-area-inset-top));z-index:6;background:rgba(10,16,26,.72);color:#e8f0f7;font:600 12px ui-monospace,Menlo,Consolas,monospace;padding:4px 9px;border-radius:8px;cursor:copy;white-space:nowrap;pointer-events:auto';
    d.addEventListener('click', function () { try { navigator.clipboard.writeText(CO.txt); d.style.background = 'rgba(30,110,60,.85)'; setTimeout(function () { d.style.background = 'rgba(10,16,26,.72)'; }, 500); } catch (e) {} });
    document.body.appendChild(d); CO.el = d; return d;
  }
  window.addEventListener('keydown', function (e) {
    if (e.code !== 'KeyC' || e.repeat || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
    CO.on = !CO.on; try { localStorage.setItem('replica.coords', CO.on ? 'on' : 'off'); } catch (x) {}
    if (CO.el) CO.el.style.display = CO.on ? '' : 'none';
  });
  function coordsTick(T) {
    if (!CO.on || T - CO.t < 0.12) return; CO.t = T;
    var el = coordsEl(); el.style.display = '';
    var deg = ((-me.yaw * 180 / Math.PI) % 360 + 360) % 360, dir = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
    var lv = me.y < -1.5 ? 'B1' : me.y < 2.4 ? 'L00' : me.y < 8 ? 'L01' : 'roof';
    var rm = BC.roomAt ? BC.roomAt(me.x, me.y, me.z) : null;
    CO.txt = 'x ' + me.x.toFixed(2) + '  y ' + me.y.toFixed(2) + '  z ' + me.z.toFixed(2);
    el.textContent = CO.txt + '   ' + dir + ' ' + Math.round(deg) + '°   ' + lv + (rm && rm.name ? ' · ' + rm.name : '') + (me.fly ? ' · drone' : '');
  }
  var camD = 3.2, camClear = 0, avShow = true, vw = null, avRy = me.yaw + Math.PI, AV = { body: 'bot', eyes: 'two', pattern: 'uniform', hat: 'none', back: 'pack', trail: 'none', c1: '#1f3a73', c2: '#f5f6fa', c3: '#8e1b2f', iris: '#2e86de', scale: 0.69 };   // (about three quarters of a door's height, like everyone else)
  BC.avatarLook = AV;
  function setView(tp) { TP = tp; try { localStorage.setItem('replica.view', tp ? 'third' : 'first'); } catch (e) {} var b = document.getElementById('view'); if (b) b.textContent = tp ? '👁 1st person' : '👁 3rd person'; }
  function blocked(x, y, z) {   // is this point inside anything solid (or under the ground)?
    if (y < W.groundAt(x, z) + 0.15) return true;
    var L = nearAll(x, z, 0.25);
    for (var i = 0; i < L.length; i++) { var c = L[i]; if (c.kind === 6 || y < c.y0 - 0.12 || y > c.y1 + 0.12) continue;
      var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw + 0.16 && Math.abs(l[1]) <= c.hd + 0.16) return true; }
    return false; }
  var CAMOFF = [[0, 0], [0.22, 0], [-0.22, 0], [0, 0.16], [0, -0.16]];
  function camRoom(head, dir) {   // how far back from your head the camera has room to sit (up to 3.2 m)
    var room = 3.2, sx = -dir[2], sz = dir[0], sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl;
    for (var o = 0; o < CAMOFF.length; o++) { var ox = sx * CAMOFF[o][0], oy = CAMOFF[o][1], oz = sz * CAMOFF[o][0];
      for (var sd = 0.25; sd < room + 0.3; sd += 0.08) if (blocked(head[0] + ox - dir[0] * sd, head[1] + oy - dir[1] * sd, head[2] + oz - dir[2] * sd)) { room = Math.min(room, Math.max(0, sd - 0.3)); break; } }
    return room; }
  function camStep(room, dt) {   // in quickly; back out gently, and only once there has been room for a moment
    if (room < camD) { camD += (room - camD) * (1 - Math.exp(-dt / 0.035)); camClear = 0; }
    else { camClear += dt; if (camClear > 0.35) camD += (room - camD) * (1 - Math.exp(-dt / 0.45)); }
    return camD; }
  function setFly(f) { if (f && !me.fly && W) me.y += 1.1;   // (the quadcopter takes off from your hand, a metre up)
    me.fly = f; document.body.classList.toggle('fly', f); modeBtn.textContent = f ? '🚶 Walk' : '🚁 Drone'; if (!f) me.vy = 0; hook('fly', f); }
  // ---------- the drone: a quadcopter you fly. It has a body (it bumps into walls and slides along them, and comes in through an open
  //            door), it tilts the way it is going, its rotors spin, and the camera follows it from behind - V for its own camera ----------
  var DR = { tf: 0, tr: 0, vx: 0, vz: 0, spin: 0 };
  function droneHit(x, y, z) {
    if (y < W.groundAt(x, z) + 0.18) return true;
    var L = nearAll(x, z, 0.45), C = W.cols;
    for (var i = 0; i < L.length; i++) { var c = L[i]; if (c.kind === 6 || c.y1 <= y - 0.1 || c.y0 >= y + 0.16) continue;
      var l = C.local(c, x, z), qx = Math.max(-c.hw, Math.min(c.hw, l[0])), qz = Math.max(-c.hd, Math.min(c.hd, l[1]));
      if (Math.hypot(l[0] - qx, l[1] - qz) < 0.3) return true; }
    if (BC.doorsBlock && BC.doorsBlock(x, y, z, 0.3)) return true;
    return false; }
  function droneMove(dx, dy, dz) {
    if (droneHit(me.x, me.y, me.z)) { me.x += dx; me.y += dy; me.z += dz; return; }   // (stuck inside something - free it to fly out)
    var n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
    for (var k = 0; k < n; k++) { var sx = dx / n, sz = dz / n;
      if (!droneHit(me.x + sx, me.y, me.z + sz)) { me.x += sx; me.z += sz; }
      else if (!droneHit(me.x + sx, me.y, me.z)) me.x += sx;   // (sliding along the wall)
      else if (!droneHit(me.x, me.y, me.z + sz)) me.z += sz; }
    if (dy && !droneHit(me.x, me.y + dy, me.z)) me.y += dy; }
  function drawDrone(R, x, y, z, yaw) {
    var MC = R.meshCache; if (!MC.box || !MC.cyl || !MC.sph) return;
    var Wm = BC.M4.trs(x, y, z, yaw, 1, 1, 1, DR.tf, DR.tr), M4 = BC.M4;
    function part(mesh, m, col, em) { R.draw(MC[mesh] || MC.box, M4.mul(Wm, m), col, em || 0, em ? 0 : 9); }
    var DARK = [0.13, 0.15, 0.18], SHELL = [0.9, 0.92, 0.94], ACC = [0.15, 0.85, 0.55];
    part('rbox', M4.trs(0, 0, 0, 0, 0.3, 0.09, 0.38), DARK);
    part('rbox', M4.trs(0, 0.055, 0.01, 0, 0.22, 0.04, 0.28), SHELL);
    part('box', M4.trs(0, 0.077, -0.06, 0, 0.12, 0.006, 0.05), ACC, 0.6);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (e, i) {
      var ax = e[0] * 0.27, az = e[1] * 0.27;
      part('box', M4.trs(ax / 2, 0, az / 2, Math.atan2(ax, az), 0.035, 0.025, 0.4), DARK);
      part('cyl', M4.trs(ax, 0.03, az, 0, 0.055, 0.06, 0.055), [0.3, 0.32, 0.36]);
      var sp = DR.spin * (i % 2 ? 1 : -1) + i;
      part('box', M4.trs(ax, 0.068, az, sp, 0.34, 0.006, 0.028), [0.08, 0.08, 0.09]);
      part('box', M4.trs(ax, 0.068, az, sp + Math.PI / 2, 0.34, 0.006, 0.028), [0.08, 0.08, 0.09]);
      part('cyl', M4.trs(ax, 0.07, az, 0, 0.17, 0.002, 0.17), [0.55, 0.6, 0.66]);   // (the spinning disc of the blades)
      part('box', M4.trs(ax, -0.07, az, 0, 0.02, 0.1, 0.02), DARK);   // legs
    });
    part('sph', M4.trs(0, -0.065, -0.17, 0, 0.07, 0.07, 0.07), [0.05, 0.05, 0.06]);   // the camera gimbal
    part('sph', M4.trs(-0.09, 0.0, -0.195, 0, 0.022, 0.022, 0.022), [0.2, 1, 0.45], 1);   // front lights green
    part('sph', M4.trs(0.09, 0.0, -0.195, 0, 0.022, 0.022, 0.022), [0.2, 1, 0.45], 1);
    part('sph', M4.trs(-0.09, 0.0, 0.195, 0, 0.022, 0.022, 0.022), [1, 0.2, 0.2], 1);    // back lights red
    part('sph', M4.trs(0.09, 0.0, 0.195, 0, 0.022, 0.022, 0.022), [1, 0.2, 0.2], 1);
  }
  modeBtn.addEventListener('click', function () { setFly(!me.fly); });
  document.getElementById('run').addEventListener('click', function () { this.classList.toggle('on'); });

  // ---------- where am I ----------
  function storeyName(y) { if (y < -2) return 'Level B1'; if (y < 1.9) return 'Level 00'; if (y < 6.2) return 'Level 01'; return 'Level 02'; }
  function where() {
    // (the room you are in, as js/rooms.js works it out from the drawings' room schedules)
    hud.textContent = (me.fly ? 'Drone · ' + Math.round(me.y + 71.2) + ' m above sea level' : storeyName(me.y)) + (BC.roomNow && !me.fly ? ' · ' + BC.roomNow : '');
  }

  // ---------- loop ----------
  function frame(now) {
    if (BC.stepMode && !BC.__stepping) return;   // (the film renderer steps the frames itself, one at a time: tools/film/render.py)
    if (BC.__noRender) { requestAnimationFrame(frame); return; }   // (the checks switch the world's drawing off while they test the panels)
    var dt = BC.__stepping ? BC.fixedDt : Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    var frozen = BC.uiBusy && BC.uiBusy(); if (frozen) { keys = {}; stick.x = stick.y = 0; }
    if (plOn() && (frozen || !BC.gameOn)) BC.freePointer();
    var fx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
    var fz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
    var run = keys.ShiftLeft || document.getElementById('run').classList.contains('on');
    var sp = me.fly ? (run ? 30 : 12) : (run ? 5.2 : 2.6) * (BC.speedMul || 1), sy = Math.sin(me.yaw), cy = Math.cos(me.yaw);
    // forward is -z rotated by yaw
    var mx = (-sy * fz + cy * fx) * sp * dt, mz = (-cy * fz - sy * fx) * sp * dt;
    if (me.fly) {
      var dyv = ((keys.KeyE || keys.Space ? 1 : 0) - (keys.KeyQ ? 1 : 0) + vert) * sp * 0.7 * dt;
      droneMove(mx, Math.min(160 - me.y, dyv), mz);
      // (the tilt: nose down going forward, a bank into a sideways move; the rotors' spin)
      var kv = 1 - Math.exp(-dt / 0.12); DR.vx += (mx / Math.max(dt, 1e-3) - DR.vx) * kv; DR.vz += (mz / Math.max(dt, 1e-3) - DR.vz) * kv;
      var fwd = -DR.vx * Math.sin(me.yaw) - DR.vz * Math.cos(me.yaw), rgt = DR.vx * Math.cos(me.yaw) - DR.vz * Math.sin(me.yaw), lim = 0.38;
      DR.tf += (Math.max(-lim, Math.min(lim, -fwd * 0.045)) - DR.tf) * Math.min(1, dt * 6); DR.tr += (Math.max(-lim, Math.min(lim, -rgt * 0.045)) - DR.tr) * Math.min(1, dt * 6);
      DR.spin += dt * 55;
    } else {
      var nsub = Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.1));
      for (var s = 0; s < nsub; s++) { var ox = me.x, oz = me.z; me.x += mx / nsub; me.z += mz / nsub; pushOut(me);
        // (no wading into the river or the lough: a step that would take you deeper into the water, off any jetty, deck or wall, is
        //  not taken - slide along the bank instead)
        if (wetStep(ox, oz)) { var tx = me.x, tz = me.z; me.x = ox + (tx - ox); me.z = oz; if (wetStep(ox, oz)) { me.x = ox; me.z = oz + (tz - oz); if (wetStep(ox, oz)) { me.x = ox; me.z = oz; } } }
        var g = floorUnder(me.x, me.z, me.y, RAD); if (g > me.y && g <= me.y + STEP2) me.y = g; }
      var gnd = floorUnder(me.x, me.z, me.y, RAD);
      if ((keys.Space || BC.jumpReq) && me.onGround) { me.vy = BC.jumpV || 4.2; me.onGround = false; } BC.jumpReq = false;
      me.vy -= 9.8 * dt; me.y += me.vy * dt;
      if (me.y <= gnd) { me.y = gnd; me.vy = 0; me.onGround = true; } else me.onGround = me.y - gnd < 0.05;
      if (me.y < -40) { me.x = -7; me.y = 1.95; me.z = 12; me.vy = 0; }
      me.speed = Math.hypot(mx, mz) / Math.max(dt, 1e-3);
    }
    // what you see follows where you are a touch smoothly: the little sideways knocks of sliding along a wall (the plans' wall faces
    // step by a few centimetres) and the lift of each stair tread are eased out over a few hundredths of a second, so walls and
    // floors glide past instead of juddering. (A jump of more than 2 m - a teleport - is taken at once.)
    if (!vw || me.fly || Math.hypot(me.x - vw[0], me.y - vw[1], me.z - vw[2]) > 2) vw = [me.x, me.y, me.z];
    else { var kh = 1 - Math.exp(-dt / 0.045), kv = 1 - Math.exp(-dt / (me.y > vw[1] ? 0.085 : 0.03));
      vw[0] += (me.x - vw[0]) * kh; vw[2] += (me.z - vw[2]) * kh; vw[1] += (me.y - vw[1]) * kv; }
    me.view = vw;
    var eye = [vw[0], vw[1] + (me.fly ? 0 : EYE), vw[2]], cp = Math.cos(me.pitch);
    var dir = [-Math.sin(me.yaw) * cp, -Math.sin(me.pitch), -Math.cos(me.yaw) * cp];
    var third = TP && !me.fly, droneSeen = false;
    if (me.fly && TP) {   // (the drone from behind and a little above, the camera closing in where a wall is in the way)
      var dh = [vw[0], vw[1] + 0.35, vw[2]], droom = camRoom(dh, dir); camStep(Math.min(droom, 3.2), dt);
      eye = [dh[0] - dir[0] * camD, dh[1] - dir[1] * camD, dh[2] - dir[2] * camD]; droneSeen = camD > 0.7;
    }
    if (third) {
      // the avatar turns to face the way you are going
      if (me.speed > 0.2) { var want = Math.atan2(mx, mz), dr = Math.atan2(Math.sin(want - avRy), Math.cos(want - avRy)); avRy += dr * Math.min(1, dt * 10); }
      // how far back the camera can sit: a little bundle of sight lines (centre, left, right, up, down) back from your head, so
      // that grazing a door frame or a corner does not flick it in and out; it comes in quickly (a few hundredths of a second)
      // and only goes back out once there has been room for a moment, gently
      var head = [vw[0], vw[1] + 1.45, vw[2]], room = camRoom(head, dir);
      camStep(room, dt);
      // right up close the view slides smoothly into your own eyes (no jump between the two), and the avatar is left out
      var kb = Math.max(0, Math.min(1, (camD - 0.35) / 0.65)); kb = kb * kb * (3 - 2 * kb);
      var tp3 = [head[0] - dir[0] * camD, head[1] - dir[1] * camD, head[2] - dir[2] * camD];
      eye = [eye[0] + (tp3[0] - eye[0]) * kb, eye[1] + (tp3[1] - eye[1]) * kb, eye[2] + (tp3[2] - eye[2]) * kb];
      avShow = avShow ? camD > 0.55 : camD > 0.75;
      third = avShow;
    }
    me.third = third;
    var tgt = [eye[0] + dir[0], eye[1] + dir[1], eye[2] + dir[2]];
    var cam = { eye: eye, target: tgt, fov: window.__fov || 1.15 };
    if (BC.replica) BC.replica.cam = cam;
    coordsTick(T);
    hook('update', me, dt, T);
    // the shadow map is redrawn only when you have moved a few metres from where it was last drawn, or four times a second (for
    // anything moving about): the sun stands still, so the rest of the time last frame's map is as good
    // (now drawn every frame: it costs little since only what lies inside the light's box is drawn, and every frame costing the same
    //  is what keeps movement smooth - a heavy frame four times a second was a judder, and moving things' shadows stepped behind them)
    shAge += dt;
    if (R.shadowsOn) {
      if (R.beginShadow(me.x, me.y, me.z, me.fly ? 90 : 45, T)) { R.draw(W.mesh, IDM); R.draw(W.meshFine, IDM); R.draw(W.props, IDM); R.draw(W.propsFine, IDM); W.forest.draw(eye, true, me.fly ? 90 : 45); hook('shadow', R); R.endShadow(); }
      shAt = [me.x, me.y, me.z, me.fly]; shAge = 0; }
    // (indoors - under a ceiling - the cool outdoor shade of the painted look is eased off, so rooms stay warm and their colours true)
    if (R.styleCool == null) R.styleCool = R.env.cool || 0;
    var inDoors = W.inFoot && W.inFoot(me.x, me.z) && me.y < 8.2 && R.styleCool > 0;
    R.env.cool += ((inDoors ? R.styleCool * 0.2 : R.styleCool) - R.env.cool) * Math.min(1, dt * 3);
    R.begin(cam, T);
    // (nearest-covering things first - the buildings and their fittings - so the ground and the trees behind them are mostly
    //  turned away by the depth test before any of their shading is worked out)
    R.draw(W.mesh, IDM); R.draw(W.meshFine, IDM); R.draw(W.props, IDM); R.draw(W.propsFine, IDM);
    if (!me.fly || me.y < 30 || window.__allD) { R.draw(W.furn, IDM); R.draw(W.furnFine, IDM); }
    R.draw(W.ground, IDM); R.draw(W.far, IDM);
    // blades of grass round you on the lawns and meadows (not up in the air, not indoors), the heights under them re-laid every 14 m
    if (GF !== false && W.grassMask && R.setupGrass) { var gy0 = W.groundAt(me.x, me.z);
      if (me.y - gy0 < 18 && !(W.inFoot && W.inFoot(me.x, me.z) && me.y < gy0 + 6)) { grassTick(me.x, me.z);
        if (GF) R.drawGrass([me.x, gy0, me.z], BC.cineQ ? 20 : R.maxPix < 0.9e6 ? 10 : 14, 1); } } if (GF && GP && !GP.done && !GJ && gridWork(GP, 3)) GP.done = true; W.forest.draw(eye, false); if (BC.drawDoors) BC.drawDoors(R, W.doors, me, dt, third ? eye : null); if (BC.drawScreen) BC.drawScreen(R, T);
    if (droneSeen) drawDrone(R, vw[0], vw[1], vw[2], me.yaw);
    // (in the game the right arm holds the current weapon - posed by js/combat.js - and the weapon is drawn in that hand, in its frame)
    AV.scale = 0.69; me.handW = null; me.handMW = null; me.ry = avRy;
    if (third && BC.Char && R.meshCache.sph) { var avP = { t: T, walk: Math.min(1.3, (me.speed || 0) / 2.6), seed: 1, air: me.onGround ? 0 : 1 };
      if (BC.gameOn && !me.fly && BC.Combat && BC.Combat.holdPose && BC.Combat.showing && BC.Combat.showing()) avP.hold = BC.Combat.holdPose();
      BC.Char.draw(R, AV, avP, vw[0], vw[1], vw[2], avRy); if (avP.hold) { me.handW = avP.handW; me.handMW = avP.handMW; } }
    hook('draw', R, cam, T);
    R.alpha(true); R.draw(W.glass, IDM, [1, 1, 1, 0.32]); hook('alpha', R, cam, T);
    if (third && R.meshCache.disc) R.draw(R.meshCache.disc, BC.M4.trs(vw[0], floorUnder(vw[0], vw[2], me.y + 0.1, 0.1) + 0.03, vw[2], 0, 0.75, 0.01, 0.75), [0, 0, 0, 0.3]);   // (a soft shadow under you)
    R.alpha(false);
    R.finish();
    // keep it smooth: when frames run slow for a second the picture drops to fewer pixels (and smaller shadows), and comes back
    // up when there is time to spare. (dt is capped at 50 ms, so the raw clock is used here)
    var raw = (now - pnow) / 1000; pnow = now; if (raw > 0 && raw < 0.5) { ftA += (raw - ftA) * 0.05; }
    perfT += dt;
    // (it settles: it steps down after two slow checks running, and back up only after five quick ones - and after stepping down
    // twice it stays put - so the picture does not keep changing sharpness, which reads as a judder)
    if (perfT > 1.2 && !BC.stepMode) { perfT = 0;
      if (ftA > 1 / 40) { slowN++; fastN = 0; } else if (ftA < 1 / 57) { fastN++; slowN = 0; } else { slowN = fastN = 0; }
      if (slowN >= 2 && R.pcf !== 0) { slowN = 0; R.pcf = 0; }   // (first the shadows' softening drops to four taps - unseen at a glance)
      else if (slowN >= 2 && R.maxPix > 0.32e6) { slowN = 0; downs++; R.maxPix = Math.max(0.32e6, R.maxPix * 0.75); if (R.maxPix < 0.9e6 && R.shadowSize > 1024) R.setShadowSize(1024); }
      else if (fastN >= 5 && downs < 2 && R.maxPix < PIX0) { fastN = 0; R.maxPix = Math.min(PIX0, R.maxPix * 1.15); } }
    if ((T * 4 | 0) !== ((T - dt) * 4 | 0) && !BC.gameOn) where();
    window.__state = { x: me.x, y: me.y, z: me.z, yaw: me.yaw, fly: me.fly, t: T, cd: camD, eye: eye, third: third };
    if (!BC.__stepping) requestAnimationFrame(frame);
  }
  // (one frame, now, dt seconds on from the last - for the film renderer; BC.stepMode stops the browser's own frames meanwhile)
  BC.step = function (dt) { BC.__stepping = true; BC.fixedDt = dt; try { frame(last + dt * 1000); } finally { BC.__stepping = false; } };
  BC.stepOff = function () { BC.stepMode = false; requestAnimationFrame(frame); };
  var GF = null;   // (the grass field: null until first laid, false where it cannot be drawn)
  function grassLay(x, z) { var N = 256, cell = 0.3, x0 = Math.round((x - N * cell / 2) / 3) * 3, z0 = Math.round((z - N * cell / 2) / 3) * 3, d = new Uint8Array(N * N * 4);
    for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) { var h = W.groundAt(x0 + i * cell, z0 + j * cell), v = Math.max(0, Math.min(65535, Math.round((h + 64) / 128 * 65535))), k = (j * N + i) * 4; d[k] = v >> 8; d[k + 1] = v & 255; d[k + 3] = 255; }
    if (!GF) { if (!R.setupGrass(d, W.grassMask.data, W.grassMask.res, W.grassMask.box)) { GF = false; return; } GF = {}; }
    R.grassHeights(d, x0, z0, cell); GF.cx = x0 + N * cell / 2; GF.cz = z0 + N * cell / 2; GF.d = d; GF.x0 = x0; GF.z0 = z0; }
  // (the next field of heights is worked out a few rows a frame, ahead of you, while the last one is still drawn: it is 77 m across
  //  and the blades reach 14 m round you, so it serves until you are 24 m from its middle. Out on the roads beyond the survey a whole
  //  field at once took up to a fifth of a second - a hitch every 14 m, every second and a half at driving speed in the film)
  var GJ = null, GP = null, GN = 256, GC = 0.3;
  function gridJob(cx, cz) { var x0 = Math.round((cx - GN * GC / 2) / 3) * 3, z0 = Math.round((cz - GN * GC / 2) / 3) * 3;
    return { x0: x0, z0: z0, cx: x0 + GN * GC / 2, cz: z0 + GN * GC / 2, d: new Uint8Array(GN * GN * 4), j: 0, src: GF && GF.d ? { d: GF.d, x0: GF.x0, z0: GF.z0 } : null }; }
  function gridWork(J, ms) {   // (rows until the time is up; where the last field already has the height - its cells fall on the same 0.3 m lattice - it is copied)
    var t0 = performance.now(), S = J.src, oi = S ? Math.round((J.x0 - S.x0) / GC) : 0, oj = S ? Math.round((J.z0 - S.z0) / GC) : 0;
    while (J.j < GN) { var j = J.j++, sj = j + oj, rowOK = S && sj >= 0 && sj < GN;
      for (var i = 0; i < GN; i++) { var k = (j * GN + i) * 4, si = i + oi;
        if (rowOK && si >= 0 && si < GN) { var q = (sj * GN + si) * 4; J.d[k] = S.d[q]; J.d[k + 1] = S.d[q + 1]; J.d[k + 3] = 255; continue; }
        var h = W.groundAt(J.x0 + i * GC, J.z0 + j * GC), v = Math.max(0, Math.min(65535, Math.round((h + 64) / 128 * 65535))); J.d[k] = v >> 8; J.d[k + 1] = v & 255; J.d[k + 3] = 255; }
      if (performance.now() - t0 > ms) break; }
    return J.j >= GN; }
  function gridUse(J) { R.grassHeights(J.d, J.x0, J.z0, GC); GF.cx = J.cx; GF.cz = J.cz; GF.d = J.d; GF.x0 = J.x0; GF.z0 = J.z0; }
  function grassTick(x, z) {
    var dd = GF ? Math.hypot(x - GF.cx, z - GF.cz) : 1e9;
    if (!GF || dd > 22) { GJ = null;
      if (GF && GP && GP.done && Math.hypot(x - GP.cx, z - GP.cz) < 12) { gridUse(GP); GP = null; return; }   // (one made ready beforehand - the film's next shot)
      grassLay(x, z); return; }
    if (!GJ && dd > 6) GJ = gridJob(x + (x - GF.cx) * 0.9, z + (z - GF.cz) * 0.9);   // (centred ahead, the way you are going)
    if (GJ && gridWork(GJ, BC.stepMode ? 1000 : dd > 14 ? 10 : 3)) { gridUse(GJ); GJ = null; }
  }
  // (a field made ready, a few rows a frame, for somewhere you are about to be - the film's next shot: js/cine.js)
  BC.grassAhead = function (x, z) { if (GF === false) return; if (GP && Math.hypot(GP.cx - x, GP.cz - z) < 6) return; if (GF && Math.hypot(GF.cx - x, GF.cz - z) < 10) { GP = null; return; } GP = gridJob(x, z); };
  var IDM = BC.M4.ident(); IDM._n3 = BC.M4.normal3(IDM);   // (one identity for every static mesh: no new matrices each frame)
  var shAt = null, shAge = 0, pnow = performance.now(), ftA = 1 / 60, perfT = 0, PIX0 = 2100000, slowN = 0, fastN = 0, downs = 0;
  function start() {
    R.scale = Math.min(1, 2 / Math.min(devicePixelRatio || 1, 2)); R.setShadowSize(Math.min(2048, R.gl.getParameter(R.gl.MAX_TEXTURE_SIZE) || 2048));
    R.maxPix = PIX0 = Math.min(2100000, (screen.width || 1920) * (screen.height || 1080));
    R.env.fogR = R.styleFog ? R.styleFog.slice() : [420, 2300];   // (a clear day: the lough and the hills beyond in view; the art style may set a bluer haze)
    var tb0 = performance.now(); W = BC.buildSchool(R); BC.loadTimes = { build: Math.round(performance.now() - tb0), at: Math.round(performance.now()) };   // (v215: how long the school took to build, for checking load speed)
    if (!Q('at')) { me.y = Math.max(me.y, W.groundAt(me.x, me.z)); }
    setFly(me.fly);
    document.getElementById('load').style.display = 'none';
    BC.replica = { drone: DR, me: me, W: W, R: R, floorUnder: floorUnder, pushOut: pushOut, setFly: setFly, setView: setView, nearAll: nearAll, keys: function () { return keys; }, camRoom: camRoom, camStep: function (r, dt) { return camStep(r, dt); }, camReset: function (d) { camD = d; camClear = 0; } };
    hook('ready', BC.replica);
    if (BC.Char && !R.meshCache.sph) BC.Char.init(R);
    var vb = document.getElementById('view'); if (vb) vb.addEventListener('click', function () { setView(!TP); }); setView(TP);
    requestAnimationFrame(frame);
  }
  setTimeout(start, 30);
})(window.BC = window.BC || {});
