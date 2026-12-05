/* The opening film and the cut scenes (v179), shot in the game's own world:
   - the arrival: along Lough Shore Road, in through the Portora Gates (they swing open for you), up the drive and the front hill to
     the visitors' parking; then the gates swing shut behind you and THE GLITCH's firewall flares across them; the malware loose on
     the Front Lawns, a glitch bot at work inside, THE GLITCH's banner over the scaffolding at Portora Castle; and down to the glazed
     visitor entrance, where the game begins. Letterboxed, captioned, skippable (the button, Space, Enter or Esc).
   - a short scene when an area is cleared: the camera circles its network node as it comes back online.
   The camera is set each frame after the game's own (BC.replica.cam); the game's clock and the malware stand still meanwhile. */
(function (BC) {
  'use strict';
  var M4 = BC.M4, HID = [], on = false, T = 0, SH = null, cur = -1, onEnd = null, ui = null, car = null, RP = null, W = null, R = null, gateAnim = null, fireFlash = 0;
  function sm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function g(x, z) { return W.groundAt(x, z); }
  // ---- the car's road: Lough Shore Road to the gate mouth, through the gates, up the drive to the visitors' parking ----
  var ROUTE = [[-6.5, 261.4], [-11.0, 251.4], [-15.4, 241.3], [-19.3, 235.5], [-22.6, 226.0], [-23.5, 214.5], [-23.5, 208.5], [-26.5, 202.5], [-26.5, 196.5], [-31.5, 191.5], [-36.5, 186.5],
    [-40.5, 180.5], [-45.5, 175.5], [-50.5, 171.5], [-56.5, 167.5], [-60.5, 162.5], [-64.5, 157.5], [-68.5, 151.5], [-71.5, 145.5], [-74.5, 139.5], [-78.5, 133.5], [-80.5, 127.5], [-81.5, 121.5],
    [-82.5, 115.5], [-82.5, 109.5], [-79.5, 103.5], [-76.5, 97.5], [-72.5, 91.5], [-70.8, 85.5], [-72.5, 79.5], [-73.5, 73.5], [-74.5, 67.5], [-74.5, 61.5], [-75.5, 55.5], [-75.5, 49.5],
    [-75.5, 43.5], [-76.5, 37.5], [-76.5, 31.5], [-77.2, 25.5], [-77.0, 19.5], [-76.0, 13.5], [-73.0, 9.5], [-67.5, 7.8], [-61.5, 7.5], [-55.5, 7.5], [-49.5, 7.5], [-45.0, 7.5]];
  var RL = null, RLEN = 0;
  function routeInit() { if (RL) return; RL = [0]; for (var i = 1; i < ROUTE.length; i++) RL.push(RL[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1])); RLEN = RL[RL.length - 1]; }
  function routeAt(s) {   // [x, z, heading (the way it faces), y] at distance s along the road, smoothed round the bends
    routeInit(); s = Math.max(0, Math.min(RLEN - 0.01, s));
    function pt(s2) { s2 = Math.max(0, Math.min(RLEN - 0.01, s2)); var i = 1; while (i < RL.length - 1 && RL[i] < s2) i++; var f = (s2 - RL[i - 1]) / (RL[i] - RL[i - 1]); return [ROUTE[i - 1][0] + (ROUTE[i][0] - ROUTE[i - 1][0]) * f, ROUTE[i - 1][1] + (ROUTE[i][1] - ROUTE[i - 1][1]) * f]; }
    var p = [0, 0], n = 0; for (var k = -3; k <= 3; k++) { var q = pt(s + k * 1.5); p[0] += q[0]; p[1] += q[1]; n++; } p[0] /= n; p[1] /= n;
    var a = pt(s - 2.5), b = pt(s + 2.5), hd = Math.atan2(b[0] - a[0], b[1] - a[1]);
    var ga = g(a[0], a[1]), gb = g(b[0], b[1]), pit = Math.atan2(gb - ga, 5.0);
    return [p[0], p[1], hd, g(p[0], p[1]), pit]; }
  // the car's speed along the road: a gentle start, slowing for the gate, up the hill, easing to a stop
  function carS(t) {   // t: seconds since the film began
    var S = [[0, 0], [5.5, 40], [8.0, 52], [10.5, 70], [18.5, 150], [24.5, 222], [28.5, 1e9]];
    for (var i = 1; i < S.length; i++) if (t <= S[i][0]) { var a = S[i - 1], b = S[i], f = (t - a[0]) / (b[0] - a[0]); var bv = b[1] > 1e8 ? RLEN : b[1]; return a[1] + (bv - a[1]) * (i === S.length - 1 ? sm(f) : f); }
    routeInit(); return RLEN; }
  // ---- the shots: each a length of time, a caption, and the camera's eye and target through it ----
  function shots() {
    var PG = BC.PORTORA_GATE || { x: -23.8, z: 204.9, gy: g(-23.8, 204.9) }, Z = (BC.Combat && BC.Combat.zones()) || [], lawn = Z.filter(function (z) { return /Front Lawns/.test(z.name); })[0];
    var bots = BC.game && BC.game.bots; bots = typeof bots === 'function' ? bots() : (bots || []); var bot = bots.filter(function (b) { return Math.abs(b.y) < 0.6 && b.room; })[0] || bots[0];
    var CS = BC.ESTATE_SITES && BC.ESTATE_SITES.castle, cg = CS ? g(CS.x, CS.z) : 0;
    // (where the Front Lawns' malware is: the middle of the nearest few)
    var EN = (BC.Combat && BC.Combat.enemies()) || [], le = EN.filter(function (e) { return e.alive && lawn && e.zone === lawn; }).slice(0, 3), mw = lawn ? [lawn.cx, lawn.cz] : [-8, 55];
    if (le.length) mw = [le.reduce(function (a, e) { return a + e.x; }, 0) / le.length, le.reduce(function (a, e) { return a + e.z; }, 0) / le.length];
    var ent = [-40.06, -30.6];
    function pack(zn) {   // (the malware of an area where it is thickest: the one with most of the others within 7 m)
      var E2 = ((BC.Combat && BC.Combat.enemies()) || []).filter(function (e) { return e.alive && e.zone === zn && !e.hidden; }), best = null, bn = -1;
      E2.forEach(function (e) { var n = E2.filter(function (o) { return Math.hypot(o.x - e.x, o.z - e.z) < 7; }).length; if (n > bn) { bn = n; best = e; } });
      if (!best) return null; var near = E2.filter(function (o) { return Math.hypot(o.x - best.x, o.z - best.z) < 7; });
      return [near.reduce(function (a, o) { return a + o.x; }, 0) / near.length, near.reduce(function (a, o) { return a + o.z; }, 0) / near.length]; }
    function carAt(t) { var r = routeAt(carS(t)); return r; }
    return [
      { d: 6.0, cap: 'Monday, 8:20 am · Lough Shore Road, Enniskillen', car: true,
        cam: function (u, t) { var c = carAt(t); return { eye: lerp([40, c[3] + 40, 300], [-5, c[3] + 14, 240], sm(u)), tgt: [c[0], c[3] + 1, c[1]], fov: 0.9 }; } },
      { d: 5.0, cap: 'Your first day at the new Enniskillen Royal Grammar School', car: true, gate: 'open',
        cam: function (u, t) { var c = carAt(t); return { eye: [PG.x - 6, g(PG.x - 6, PG.z - 18) + 1.7, PG.z - 18], tgt: [c[0], c[3] + 1.0, c[1]], fov: 1.0 }; } },
      { d: 8.0, cap: 'The whole site runs on ADA - the school’s own AI', car: true, inside: true,
        cam: function (u, t) { var c = carAt(t), hx = Math.sin(c[2]), hz = Math.cos(c[2]), rx = hz, rz = -hx;
          var eye = [c[0] - rx * 0.4 - hx * 0.45, c[3] + 1.32, c[1] - rz * 0.4 - hz * 0.45]; return { eye: eye, tgt: [eye[0] + hx * 10, eye[1] - 0.5 + Math.sin(c[4]) * 10, eye[2] + hz * 10], fov: 1.1 }; } },
      { d: 6.0, cap: 'But last night, NullSec’s worm got in…', car: true,
        cam: function (u, t) { var c = carAt(t), hx = Math.sin(c[2]), hz = Math.cos(c[2]); return { eye: [c[0] - hx * 9, c[3] + 3.2, c[1] - hz * 9], tgt: [c[0] + hx * 6, c[3] + 1, c[1] + hz * 6], fov: 1.0 }; } },
      { d: 4.0, cap: '', car: true,
        cam: function (u, t) { var c = carAt(t); return { eye: [-38, g(-38, 15) + 1.8, 15], tgt: [c[0], c[3] + 0.9, c[1]], fov: 0.9 }; } },
      { d: 5.0, cap: '…and ADA became THE GLITCH. It has locked the school down.', gate: 'shut', fire: true,
        cam: function (u) { var e = lerp([PG.x - 14, 0, PG.z - 22], [PG.x - 8, 0, PG.z - 14], sm(u)); e[1] = g(e[0], e[2]) + 2.4; return { eye: e, tgt: [PG.x, PG.gy + 1.6, PG.z + 2], fov: 1.0 }; } },
      { d: 5.5, cap: 'Its malware is loose in the grounds,', focus: mw,
        cam: function (u) { if (!this.c) { this.c = pack(lawn) || mw; this.focus = this.c; } var c = this.c, a = 0.4 + u * 0.8, r = 6.5 - u * 1.2, gy = g(c[0], c[1]); return { eye: [c[0] + Math.sin(a) * r, gy + 1.5, c[1] + Math.cos(a) * r], tgt: [c[0], gy + 0.7, c[1]], fov: 1.05 }; } },
      bot ? { d: 5.0, cap: 'its glitch bots have taken over the classrooms’ systems,', focus: [bot.x, bot.z], fy: bot.y,
        cam: function (u) { var a = (bot.ry || 0) + 0.6 + u * 0.5, r = 3.2 - u * 0.6; return { eye: [bot.x + Math.sin(a) * r, bot.y + 1.6, bot.z + Math.cos(a) * r], tgt: [bot.x, bot.y + 1.1, bot.z], fov: 1.1 }; } } : null,
      CS ? { d: 6.5, cap: 'and THE GLITCH has walled itself up in Portora Castle.', focus: [CS.x, CS.z],
        cam: function (u) { var a = 2.3 + u * 0.7, r = 34 - u * 8; return { eye: [CS.x + Math.sin(a) * r, cg + 4 + u * 12, CS.z + Math.cos(a) * r], tgt: [CS.x, cg + 9 + u * 3, CS.z - 6], fov: 0.95 }; } } : null,
      { d: 6.0, cap: 'Find Mr Butler at reception. He’ll know what to do.', focus: ent, end: true,
        cam: function (u) { var e0 = [ent[0] + 6, g(ent[0], ent[1] + 22) + 10, ent[1] + 24], e1 = [ent[0] + 0.6, g(ent[0], ent[1] + 4) + 1.75, ent[1] + 4]; return { eye: lerp(e0, e1, sm(u)), tgt: lerp([ent[0], 2.0, ent[1] - 4], [ent[0], 2.1, ent[1] - 6], sm(u)), fov: 1.05 }; } }
    ].filter(Boolean);
  }
  // ---- the screen: letterbox bars, the caption, the skip button ----
  function makeUI() {
    if (ui) return ui; var st = document.createElement('style');
    st.textContent = '#cineBars:before,#cineBars:after{content:"";position:fixed;left:0;right:0;height:11vh;background:#000;z-index:40;transition:transform .6s ease}#cineBars:before{top:0}#cineBars:after{bottom:0}' +
      '#cineBars.off:before{transform:translateY(-100%)}#cineBars.off:after{transform:translateY(100%)}' +
      '#cineCap{position:fixed;left:0;right:0;bottom:13vh;text-align:center;z-index:41;font:600 clamp(15px,2.4vw,26px)/1.3 system-ui,sans-serif;color:#fff;text-shadow:0 2px 6px #000,0 0 18px rgba(0,0,0,.7);opacity:0;transition:opacity .5s;padding:0 6vw;pointer-events:none}' +
      '#cineCap.on{opacity:1}#cineTitle{position:fixed;left:0;right:0;top:38vh;text-align:center;z-index:41;color:#fff;font:800 clamp(28px,6vw,64px)/1.05 system-ui,sans-serif;letter-spacing:.08em;text-shadow:0 0 24px rgba(255,45,85,.8),0 3px 8px #000;opacity:0;transition:opacity .8s;pointer-events:none}#cineTitle small{display:block;font-size:.3em;letter-spacing:.3em;color:#ffd0d8;margin-top:.6em}' +
      '#cineTitle.on{opacity:1}#cineSkip{position:fixed;right:18px;bottom:calc(11vh + 12px);z-index:42;background:rgba(0,0,0,.55);color:#fff;border:1px solid rgba(255,255,255,.5);border-radius:18px;padding:6px 14px;font:600 13px system-ui,sans-serif;cursor:pointer}' +
      '#cineRed{position:fixed;inset:0;z-index:39;pointer-events:none;background:radial-gradient(ellipse at center,transparent 40%,rgba(255,30,60,.45));opacity:0;transition:opacity .25s}';
    document.head.appendChild(st);
    ui = {}; ['cineBars', 'cineCap', 'cineTitle', 'cineRed'].forEach(function (id) { var d = document.createElement('div'); d.id = id; document.body.appendChild(d); ui[id] = d; });
    var sk = document.createElement('button'); sk.id = 'cineSkip'; sk.textContent = 'Skip ▶▶'; sk.onclick = function () { finish(); }; document.body.appendChild(sk); ui.cineSkip = sk;
    ui.cineBars.className = 'off'; hide(); return ui; }
  function hide() { if (!ui) return; ui.cineCap.className = ''; ui.cineTitle.className = ''; ui.cineSkip.style.display = 'none'; ui.cineRed.style.opacity = 0; ui.cineBars.className = 'off'; }
  function show() { makeUI(); ui.cineBars.className = ''; ui.cineSkip.style.display = ''; }
  function caption(s) { if (!ui) return; if (ui.cineCap._s === s) return; ui.cineCap._s = s; ui.cineCap.className = ''; setTimeout(function () { ui.cineCap.textContent = s; ui.cineCap.className = s ? 'on' : ''; }, s ? 250 : 0); }
  // ---- running ----
  function start(list, cb, title) {
    if (!RP) { if (cb) cb(); return; }
    SH = list; T = 0; cur = -1; onEnd = cb; on = true; show(); document.body.classList.add('in-cine');
    // (everything on the screen but the picture and the film's own bars and words is put away until it ends)
    var cv = document.querySelector('canvas'); HID = [];
    Array.prototype.forEach.call(document.body.children, function (el) { if ((cv && el.contains(cv)) || /^cine/.test(el.id || '') || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return; HID.push([el, el.style.visibility]); el.style.visibility = 'hidden'; });
    if (BC.freePointer) BC.freePointer(); RP.setFly(false); var tpw = false; try { tpw = localStorage.getItem('replica.view') === 'third'; } catch (e) {} RP._tpWas = tpw; if (RP.setView) RP.setView(false);
    if (title) { ui.cineTitle.innerHTML = title; setTimeout(function () { if (on) ui.cineTitle.className = 'on'; }, 300); setTimeout(function () { if (ui) ui.cineTitle.className = ''; }, 4200); }
  }
  function finish() {
    if (!on) return; on = false; hide(); document.body.classList.remove('in-cine'); car = null; caption('');
    HID.forEach(function (h) { h[0].style.visibility = h[1]; }); HID = [];
    if (BC.PORTORA_GATE) BC.PORTORA_GATE.open = 0; gateAnim = null; fireFlash = 0;
    if (RP._tpWas && RP.setView) RP.setView(true);
    var cb = onEnd; onEnd = null; SH = null; if (cb) cb();
  }
  function update(me, dt) {
    if (!on || !SH) return; T += dt;
    var t = T, i = 0, acc = 0; while (i < SH.length && t > acc + SH[i].d) { acc += SH[i].d; i++; }
    if (i >= SH.length) { finish(); return; }
    var s = SH[i], u = (t - acc) / s.d;
    if (i !== cur) { cur = i; caption(s.cap || ''); if (s.gate === 'open') gateAnim = [T, 0, 1, 2.2]; if (s.gate === 'shut') gateAnim = [T, 1, 0, 1.6]; }
    if (gateAnim && BC.PORTORA_GATE) { var f = sm((T - gateAnim[0]) / gateAnim[3]); BC.PORTORA_GATE.open = gateAnim[1] + (gateAnim[2] - gateAnim[1]) * f; }
    if (ui) ui.cineRed.style.opacity = s.fire ? (0.35 + 0.35 * Math.sin(T * 9)) * sm(u * 3) : 0;
    car = s.car ? routeAt(carS(t)) : (cur >= 4 && i < 5 ? routeAt(1e9) : null);
    if (s.car === undefined && i > 4) car = routeAt(1e9);   // (parked)
    var c = s.cam(u, t), cam = BC.replica.cam;
    if (cam) { cam.eye[0] = c.eye[0]; cam.eye[1] = c.eye[1]; cam.eye[2] = c.eye[2]; cam.target[0] = c.tgt[0]; cam.target[1] = c.tgt[1]; cam.target[2] = c.tgt[2]; cam.fov = c.fov || 1.1; }
    // (the player stands - unseen - where the camera looks, so the shadows, the grass and the near detail are drawn there)
    var f2 = s.focus || (car ? [car[0], car[1]] : [c.tgt[0], c.tgt[2]]); me.x = f2[0]; me.z = f2[1]; me.y = s.fy != null ? s.fy : g(f2[0], f2[1]); me.vy = 0;
  }
  // ---- the car: a dark blue hatchback, its lights on ----
  function drawCar(R2) {
    if (!on || !car) return; var mc = R2.meshCache; if (!mc.box) return;
    var x = car[0], z = car[1], y = car[3], hd = car[2], pit = car[4], ry = hd + Math.PI;   // (the box's +z is its back)
    var BODY = [0.08, 0.16, 0.34], GL = [0.06, 0.08, 0.1], TY = [0.05, 0.05, 0.05], CH = [0.75, 0.77, 0.8];
    function part(lx, ly, lz, sx, sy, sz, col, glow, mesh, rz) {
      var ca = Math.cos(hd), sa = Math.sin(hd), wx = x + sa * lz + ca * lx, wz = z + ca * lz - sa * lx, wy = y + ly + Math.sin(pit) * lz;
      R2.draw(mesh || mc.rbox || mc.box, M4.trs(wx, wy, wz, hd, sx, sy, sz, -pit, rz || 0), col, glow || 0); }
    var inside = SH && SH[cur] && SH[cur].inside;
    part(0, 0.62, 0, 1.78, 0.62, 4.1, BODY);                        // the body
    part(0, 0.58, 2.06, 1.7, 0.42, 0.02, [0.12, 0.12, 0.12]);         // the front grille
    if (!inside) { part(0, 1.16, -0.25, 1.6, 0.52, 2.2, BODY); part(0, 1.17, 0.86, 1.52, 0.44, 0.04, GL); part(0, 1.17, -1.36, 1.5, 0.4, 0.04, GL);
      part(0.81, 1.16, -0.25, 0.02, 0.4, 1.9, GL); part(-0.81, 1.16, -0.25, 0.02, 0.4, 1.9, GL); }
    else { part(0, 1.5, -0.4, 1.6, 0.04, 1.8, [0.2, 0.2, 0.22]);   // (from inside: the headlining, and the dashboard and the wheel low in front)
      part(-0.4, 0.97, 0.42, 0.34, 0.34, 0.05, [0.1, 0.1, 0.11]); part(0, 0.9, 0.7, 1.6, 0.06, 0.45, [0.12, 0.12, 0.13]); }
    [[0.62, 2.03], [-0.62, 2.03]].forEach(function (p) { part(p[0], 0.7, p[1], 0.32, 0.12, 0.04, [1, 0.97, 0.85], 1.0); });
    [[0.66, -2.03], [-0.66, -2.03]].forEach(function (p) { part(p[0], 0.78, p[1], 0.3, 0.1, 0.04, [0.9, 0.08, 0.06], 0.8); });
    [[0.8, 1.3], [-0.8, 1.3], [0.8, -1.3], [-0.8, -1.3]].forEach(function (p) { part(p[0], 0.33, p[1], 0.66, 0.22, 0.66, TY, 0, mc.cyl || mc.box, Math.PI / 2); part(p[0] * 1.02, 0.33, p[1], 0.4, 0.23, 0.4, [0.6, 0.62, 0.65], 0, mc.cyl || mc.box, Math.PI / 2); });
    part(0, 0.36, 0, 1.6, 0.12, 4.0, CH);
  }
  // ---- an area cleared: the camera circles its network node coming back online ----
  function zoneCleared(zn) {
    if (on || !zn || !RP) return; var c = zn.node ? [zn.node.x, zn.node.z] : [zn.cx, zn.cz], gy = g(c[0], c[1]), me = RP.me, back = [me.x, me.y, me.z, me.yaw, me.pitch];
    start([{ d: 5.5, cap: zn.name + ' secured — THE GLITCH has lost its hold here for good', focus: c,
      cam: function (u) { var a = u * 1.6, r = 9 + u * 4; return { eye: [c[0] + Math.sin(a) * r, gy + 2.5 + u * 3, c[1] + Math.cos(a) * r], tgt: [c[0], gy + 1.2, c[1]], fov: 1.0 }; } }],
      function () { me.x = back[0]; me.y = back[1]; me.z = back[2]; me.yaw = back[3]; me.pitch = back[4]; });
  }
  BC.cine = {
    get on() { return on; },
    intro: function (cb) { routeInit(); start(shots(), cb, 'THE GLITCH PROTOCOL<small>ENNISKILLEN ROYAL GRAMMAR SCHOOL</small>'); },
    zoneCleared: zoneCleared, skip: finish, seek: function (t) { T = t; },   // (seek: for the tests)
    entrance: [-40.06, -30.6]
  };
  window.addEventListener('keydown', function (e) { if (!on) return; if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } }, true);
  BC.hooks = BC.hooks || [];
  BC.hooks.push({ ready: function (rp) { RP = rp; W = rp.W; R = rp.R; var ub = BC.uiBusy; BC.uiBusy = function () { return on || (ub ? ub() : false); }; },
    update: update, draw: function (R2) { drawCar(R2); }, shadow: function (R2) { drawCar(R2); } });
})(window.BC = window.BC || {});
