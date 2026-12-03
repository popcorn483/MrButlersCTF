/* Operable partitions (data/school.js: partitions, read off the drawings - the Multi-Purpose Hall's folding wall): the panels run
   along their track when closed and fold back into their stack when open. A button on the stack opens and closes it (E when you
   are beside it); while closed it is a wall you cannot walk through. */
(function (BC) {
  'use strict';
  var M4 = BC.M4, Rp, W, PS = [], MESH = null, tip = null;
  function build(R) {
    var hex = BC.hex, MT = BC.MAT;
    function mesh(col, mat) { var q = new BC.Builder(); q.add(BC.P.box(), M4.trs(0, 0, 0, 0, 1, 1, 1), hex(col), mat); return R.upload(q); }
    MESH = { panel: mesh('#d8d2c4', MT.paint), edge: mesh('#7c838a', MT.metal), button: mesh('#2e7d4f', MT.paint), plate: mesh('#e8eef2', MT.paint) };
  }
  function ready(rp) {
    Rp = rp; W = rp.W; var S = BC.SCHOOL; if (!S.partitions || !S.partitions.length) return;
    PS = S.partitions.map(function (p) {
      var part = S.parts.filter(function (q) { return q.id === p.part; })[0], a = part.ang || 0, ca = Math.cos(a), sa = Math.sin(a);
      function Wd(x, z) { return [x * ca + z * sa, -x * sa + z * ca]; }
      var L = part.levels.filter(function (q) { return Math.abs(q.y - p.y) < 0.05; })[0], h = L ? L.h : 4.15;
      var r = p.line, along = (r[3] - r[1]) >= (r[2] - r[0]), len = along ? r[3] - r[1] : r[2] - r[0], th = along ? r[2] - r[0] : r[3] - r[1];
      var n = Math.max(2, Math.round(len / 1.1)), pw = len / n, s = p.stack;
      var c = Wd((r[0] + r[2]) / 2, (r[1] + r[3]) / 2), sc = Wd((s[0] + s[2]) / 2, (s[1] + s[3]) / 2);
      var ang = a + (along ? Math.PI / 2 : 0);   // (the track's direction as a yaw)
      var P = { p: p, a: a, ang: ang, Wd: Wd, y: p.y, h: h, n: n, pw: pw, len: len, th: th, along: along, c: c, sc: sc, t: 0, want: 0 };
      // the track's wall when closed (a collider whose height is set by the state) and the stack (always there)
      P.col = W.cols.add(c[0], c[1], along ? th / 2 : len / 2, along ? len / 2 : th / 2, a, -999, -999, 1);
      W.cols.add(sc[0], sc[1], (s[2] - s[0]) / 2, (s[3] - s[1]) / 2, a, p.y, p.y + h, 1);
      // the panel positions closed (along the track, from the stack end) and open (folded into the stack)
      P.closed = []; P.open = [];
      for (var i = 0; i < n; i++) {
        var u = along ? [r[0] / 2 + r[2] / 2, r[1] + (i + 0.5) * pw] : [r[0] + (i + 0.5) * pw, r[1] / 2 + r[3] / 2];
        P.closed.push(Wd(u[0], u[1]));
        var fz = along ? s[1] + (s[3] - s[1]) * (i + 0.5) / n : (s[1] + s[3]) / 2, fx = along ? (s[0] + s[2]) / 2 : s[0] + (s[2] - s[0]) * (i + 0.5) / n;
        P.open.push(Wd(fx, fz));
      }
      // the button: on the stack's face towards the track, both sides
      var bz = along ? s[3] + 0.02 : (s[1] + s[3]) / 2, bx = along ? (s[0] + s[2]) / 2 : s[2] + 0.02;
      P.btn = Wd(bx, bz);
      // (the Multi-Purpose Hall's: on the wall at the hall's south-east corner, by the doors in from the lobby - where the owner asked)
      if (Math.hypot(P.btn[0] + 43.27, P.btn[1] + 63.27) < 4) P.btn = [-44.08, -65.3];
      return P;
    });
    try { build(rp.R); } catch (e) { if (window.console) console.warn('partition: no meshes', e); }
    // (the prompt is also the button: tap or click it - the way to work it from the drone)
    tip = document.createElement('div'); tip.style.cssText = 'position:fixed;left:50%;bottom:22%;transform:translateX(-50%);padding:8px 14px;border-radius:12px;background:rgba(14,20,30,.85);color:#fff;font:600 15px system-ui;pointer-events:auto;cursor:pointer;user-select:none;border:1px solid rgba(57,255,158,.5);z-index:6;display:none';
    tip.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (tip.P) toggle(tip.P); });
    document.body.appendChild(tip);
  }
  function near(me) { var best = null, bd = me.fly ? 3.6 : 2.6; PS.forEach(function (P) { var d = Math.hypot(me.x - P.btn[0], me.z - P.btn[1]); if (d < bd && Math.abs(me.y - P.y) < (me.fly ? 5 : 1.5)) { bd = d; best = P; } }); return best; }
  function toggle(P) { P.want = P.want ? 0 : 1; }
  BC.partitionNear = function (me) { var P = near(me); return P ? { k: 'partition', o: P, label: (P.want ? 'Open' : 'Close') + ' the folding partition' } : null; };
  BC.togglePartition = toggle; BC.partitions = function () { return PS; };
  function update(me, dt) {
    if (!PS.length) return;
    PS.forEach(function (P) {
      var s = P.want ? 1 : -1; P.t = Math.max(0, Math.min(1, P.t + s * dt / 4));   // (a motorised wall: four seconds end to end)
      var closed = P.t > 0.98; P.col.y0 = closed ? P.y : -999; P.col.y1 = closed ? P.y + P.h : -999;
    });
    var P = !BC.gameOn ? near(me) : null; tip.P = P;
    if (tip) { tip.style.display = P ? 'block' : 'none'; if (P) { var h = (me.fly ? '👆 ' : '<kbd>E</kbd> ') + (P.want ? 'Open' : 'Close') + ' the folding partition'; if (tip._h !== h) { tip.innerHTML = h; tip._h = h; } } }
  }
  function key(e) { if (e.code !== 'KeyE' || BC.gameOn) return; var me = Rp && Rp.me; if (!me || me.fly) return; var P = near(me); if (P) toggle(P); }
  function draw(R) {
    if (!MESH) return;
    PS.forEach(function (P) {
      for (var i = 0; i < P.n; i++) {
        // panel i sets off when the run has reached it (the panel nearest the stack goes last when closing, first when opening)
        var k = P.n - 1 - i, f = Math.max(0, Math.min(1, P.t * P.n - k)), e = f * f * (3 - 2 * f);
        var a0 = P.open[i], a1 = P.closed[i], x = a0[0] + (a1[0] - a0[0]) * e, z = a0[1] + (a1[1] - a0[1]) * e;
        var yaw = P.ang + (1 - e) * Math.PI / 2;   // (folded square to the track in the stack)
        R.draw(MESH.panel, M4.trs(x, P.y + (P.h - 0.08) / 2, z, yaw, P.pw - 0.01, P.h - 0.08, 0.1));
        R.draw(MESH.edge, M4.trs(x, P.y + P.h - 0.04, z, yaw, P.pw, 0.08, 0.12));   // (each panel hangs from the track at the ceiling)
      }
      R.draw(MESH.edge, M4.trs(P.c[0], P.y + P.h - 0.02, P.c[1], P.ang, P.len, 0.04, 0.16));   // (the track along the ceiling)
      R.draw(MESH.plate, M4.trs(P.btn[0], P.y + 1.2, P.btn[1], P.a, 0.16, 0.22, 0.04));
      R.draw(MESH.button, M4.trs(P.btn[0], P.y + 1.22, P.btn[1], P.a, 0.07, 0.07, 0.07));
    });
  }
  BC.hooks = BC.hooks || []; BC.hooks.push({ ready: ready, update: update, key: key, draw: draw });
})(window.BC);
