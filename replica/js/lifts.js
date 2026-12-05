/* The lifts: a moving platform in each shaft (shafts and stops in js/world.js, W.lifts). Walk in and it takes you to the next
   floor after a moment - or pick a floor on the panel (keys 1-3, PageUp / PageDown); stand at its doors on another floor and it
   comes for you. Steel doors close the shaft wherever the car is not, so nobody walks into an empty shaft. */
(function (BC) {
  'use strict';
  var M4 = BC.M4, SPEED = 1.3, DWELL = 1.4, NAMES = { '-4.15': 'Level B1', '0': 'Ground (Level 00)', '4.15': 'First (Level 01)' };
  var Rp, W, LIFTS = [], MESH = null, panel = null, panelFor = null;

  function build(R) {
    var MT = BC.MAT, hex = BC.hex;
    function mesh(col, mat) { var q = new BC.Builder(); q.add(BC.P.box(), M4.trs(0, 0, 0, 0, 1, 1, 1), hex(col), mat); return R.upload(q); }
    MESH = { car: mesh('#8f969c', MT.metal), door: mesh('#c3c8cd', MT.metal), frame: mesh('#2e3338', MT.metal), lit: (function () { var q = new BC.Builder(); q.add(BC.P.box(), M4.trs(0, 0, 0, 0, 1, 1, 1), hex('#ffb020', 0.95), MT.paint); return R.upload(q); })() };
  }

  function ready(rp) {
    Rp = rp; W = rp.W; if (!W.lifts) return;
    var C = W.cols;
    LIFTS = W.lifts.map(function (l) {
      var cx = l.cx != null ? l.cx : (l.x0 + l.x1) / 2, cz = l.cz != null ? l.cz : (l.z0 + l.z1) / 2, hw = l.hw != null ? l.hw : (l.x1 - l.x0) / 2, hd = l.hd != null ? l.hd : (l.z1 - l.z0) / 2, a = l.a || 0;
      var ca = Math.cos(a), sa = Math.sin(a);
      var L = { l: l, cx: cx, cz: cz, hw: hw, hd: hd, a: a, y: l.stops[0], at: 0, to: 0, idle: 0, ride: 0, dir: 1, sides: [] };
      // (the shaft's own frame: u across its width, v across its depth - a shaft can stand at a wing's angle)
      L.W = function (u, v) { return [cx + u * ca + v * sa, cz - u * sa + v * ca]; };
      L.loc = function (x, z) { var dx = x - cx, dz = z - cz; return [dx * ca - dz * sa, dx * sa + dz * ca]; };
      // the car's floor: a slab that rides with it
      L.car = C.add(cx, cz, hw, hd, a, L.y - 0.14, L.y, 3);
      // the doors on each floor: one per side of the shaft, open only where the car stands and only where nothing is built
      // behind them (a side with a wall behind it stays shut: it is the car's back wall)
      var S4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      l.stops.forEach(function (y, k) {
        L.sides[k] = S4.map(function (s) {
          var pp = L.W(s[0] * (hw + 0.35), s[1] * (hd + 0.35)), px = pp[0], pz = pp[1];
          var walled = Rp.nearAll(px, pz, 0.05).some(function (c) { if ((c.kind !== 1 && c.kind !== 2) || c.y1 < y + 0.8 || c.y0 > y + 1.2) return false;
            var q = C.local(c, px, pz); return Math.abs(q[0]) <= c.hw + 0.05 && Math.abs(q[1]) <= c.hd + 0.05; });
          // (nor where there is no floor to step out onto at that level: a drop, or the earth behind a basement wall)
          var op = L.W(s[0] * (hw + 0.6), s[1] * (hd + 0.6)), ox = op[0], oz = op[1], fl = Rp.floorUnder(ox, oz, y + 0.3, 0.1);
          if (Math.abs(fl - y) > 0.3 || W.groundAt(ox, oz) > y + 0.3) walled = true;
          var only = l.doorsAt ? l.doorsAt[k] : l.doors;
          if (only && !only.some(function (q) { return q[0] === s[0] && q[1] === s[1]; })) walled = true;   // (a lift whose doors are only on some sides, floor by floor)
          var dp = L.W(s[0] ? s[0] * (hw - 0.03) : 0, s[1] ? s[1] * (hd - 0.03) : 0);
          var col = C.add(dp[0], dp[1], s[0] ? 0.03 : hw, s[1] ? 0.03 : hd, a, y, y + 2.2, 1);
          return { s: s, walled: walled, col: col, t: 0, y: y, k: k };
        });
      });
      // a side is a way in and out only if you can actually walk through it from the car to floor outside: otherwise its doors stay
      // shut and are the car's wall
      l.stops.forEach(function (y, k) {
        L.car.y0 = y - 0.14; L.car.y1 = y;
        L.sides[k].forEach(function (d) { d.col.y1 = d.y - 5; });
        L.sides[k].forEach(function (d) { if (d.walled) return;
          var tq = L.W(d.s[0] * (hw + 1.0), d.s[1] * (hd + 1.0)), p = { x: cx, y: y, z: cz }, tx = tq[0], tz = tq[1], n = 40;
          for (var i = 1; i <= n; i++) { var ex = cx + (tx - cx) * i / n, ez = cz + (tz - cz) * i / n; p.x = ex; p.z = ez; Rp.pushOut(p);
            var g = Rp.floorUnder(p.x, p.z, p.y, 0.28); if (g > p.y && g <= p.y + 0.42) p.y = g;
            if (Math.hypot(p.x - ex, p.z - ez) > 0.03 || g < y - 0.45) { d.walled = true; break; } }
          if (!d.walled && (Math.abs(p.y - y) > 0.3 || W.groundAt(tx, tz) > y + 0.3)) d.walled = true; });
        L.sides[k].forEach(function (d) { d.col.y1 = d.y + 2.2; });
      });
      // (the doors on the same side at every floor - the user found a lift that let you in on one side and out on another: the
      //  side the most floors open on is the lift's one way in and out; on a floor where it has floor outside it opens there and
      //  nowhere else. Only a floor with nothing to step out onto on that side keeps its own)
      var cnt = {}; L.sides.forEach(function (row) { row.forEach(function (d) { if (!d.walled) cnt[d.s.join()] = (cnt[d.s.join()] || 0) + 1; }); });
      var best = null; Object.keys(cnt).forEach(function (k) { if (!best || cnt[k] > cnt[best] || (cnt[k] === cnt[best] && L.sides[0].some(function (d) { return !d.walled && d.s.join() === k; }))) best = k; });
      L.entry = best ? best.split(',').map(Number) : null;
      if (L.entry) l.stops.forEach(function (y, k) { var e = L.sides[k].filter(function (d) { return d.s.join() === best; })[0];
        var op = L.W(L.entry[0] * (hw + 0.6), L.entry[1] * (hd + 0.6)), fl = Rp.floorUnder(op[0], op[1], y + 0.3, 0.1);
        if (Math.abs(fl - y) > 0.3 || W.groundAt(op[0], op[1]) > y + 0.3) return;   // (nowhere to step out on that side here)
        L.sides[k].forEach(function (d) { d.walled = d !== e; }); });
      // the car itself enclosed: steel walls on its three other sides and a ceiling, riding with it (solid)
      L.cw = S4.filter(function (s) { return !L.entry || s.join() !== L.entry.join(); }).map(function (s) { var wp = L.W(s[0] * (hw - 0.04), s[1] * (hd - 0.04));
        return { s: s, col: C.add(wp[0], wp[1], s[0] ? 0.03 : hw, s[1] ? 0.03 : hd, a, L.y, L.y + 2.3, 1) }; });
      L.car.y0 = L.y - 0.14; L.car.y1 = L.y;
      return L;
    });
    try { build(rp.R); } catch (e) { if (window.console) console.warn('lifts: no meshes', e); }
    if (window.console) console.log('lifts', LIFTS.length, LIFTS.map(function (L) { return L.l.stops.map(function (y, k) { return L.sides[k].filter(function (d) { return !d.walled; }).length; }).join('/'); }).join(' '));
  }

  function inside(L, me, m) { var q = L.loc(me.x, me.z); return Math.abs(q[0]) < L.hw - m && Math.abs(q[1]) < L.hd - m; }
  function go(L, k) { if (k < 0 || k >= L.l.stops.length || k === L.at && Math.abs(L.y - L.l.stops[k]) < 0.01) return; L.to = k; L.moving = true; }

  function showPanel(L) {
    if (panelFor === L) return; panelFor = L;
    if (!panel) { panel = document.createElement('div'); panel.id = 'liftpanel';
      panel.style.cssText = 'position:fixed;right:14px;top:50%;transform:translateY(-50%);z-index:30;background:rgba(20,24,30,.86);color:#fff;padding:10px 10px 6px;border-radius:12px;font:600 13px system-ui,sans-serif;text-align:center;box-shadow:0 4px 18px rgba(0,0,0,.4)';
      document.body.appendChild(panel); }
    if (!L) { panel.style.display = 'none'; return; }
    panel.style.display = 'block'; panel.innerHTML = '<div style="margin-bottom:6px;letter-spacing:.08em">LIFT</div>';
    L.l.stops.slice().reverse().forEach(function (y) { var k = L.l.stops.indexOf(y), b = document.createElement('button');
      b.textContent = (k + 1) + '  ' + (NAMES[String(y)] || ('Level ' + y)); b.dataset.k = k;
      b.style.cssText = 'display:block;width:100%;margin:0 0 6px;padding:9px 12px;border:0;border-radius:8px;background:#3b4652;color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer;text-align:left';
      function press(e) { e.preventDefault(); e.stopPropagation(); go(L, k); }
      b.addEventListener('click', press); b.addEventListener('touchstart', press, { passive: false });
      panel.appendChild(b); });
  }
  function markPanel(L) { if (!panel || panelFor !== L || !L) return;
    var bs = panel.querySelectorAll('button'); for (var i = 0; i < bs.length; i++) { var k = +bs[i].dataset.k; bs[i].style.background = (L.moving ? k === L.to : k === L.at) ? '#e0a526' : '#3b4652'; bs[i].style.color = (L.moving ? k === L.to : k === L.at) ? '#111' : '#fff'; } }

  function update(me, dt) {
    if (!LIFTS.length) return;
    var riding = null;
    LIFTS.forEach(function (L) {
      var st = L.l.stops, onCar = !me.fly && inside(L, me, 0.05) && Math.abs(me.y - L.y) < 0.35;
      if (onCar) riding = L;
      if (L.moving) {
        var ty = st[L.to], d = ty - L.y, step = Math.sign(d) * Math.min(Math.abs(d), SPEED * dt), wasOn = onCar && me.y <= L.y + 0.2;
        L.y += step;
        if (wasOn) { me.y = L.y; me.vy = 0; me.onGround = true; }
        if (Math.abs(ty - L.y) < 1e-3) { L.y = ty; L.at = L.to; L.moving = false; L.idle = 0; L.ride = 0; L.chosen = false; L.carried = onCar; }
      } else {
        L.idle += dt;
        if (onCar) {
          L.ride += dt;
          if (L.ride > DWELL && !L.chosen && !L.carried) {   // stepped in and chose nothing: on to the next floor (up, or down from the top)
            var k = L.at + L.dir; if (k < 0 || k >= st.length) { L.dir = -L.dir; k = L.at + L.dir; }
            go(L, k);
          }
        } else {
          L.ride = 0; L.chosen = false; L.carried = false;
          // called from another floor: someone waiting at its doors
          var mq = L.loc(me.x, me.z);
          if (!me.fly && Math.abs(mq[0]) < L.hw + 2.2 && Math.abs(mq[1]) < L.hd + 2.2) {
            for (var k2 = 0; k2 < st.length; k2++) if (k2 !== L.at && Math.abs(me.y - st[k2]) < 0.6) { go(L, k2); break; }
          }
        }
      }
      L.car.y0 = L.y - 0.14; L.car.y1 = L.y; (L.cw || []).forEach(function (w) { w.col.y0 = L.y; w.col.y1 = L.y + 2.3; });
      // doors: open at the floor the car is standing at (and not walled), shut everywhere else
      L.sides.forEach(function (row, k) { var open = !L.moving && L.at === k && Math.abs(L.y - st[k]) < 0.01;
        row.forEach(function (d) { var want = open && !d.walled ? 1 : 0; d.t += (want - d.t) * Math.min(1, dt * 4);
          var shut = want === 0 || d.t < 0.85; d.col.y0 = d.y; d.col.y1 = shut ? d.y + 2.2 : d.y - 5; }); });
    });
    showPanel(riding); markPanel(riding);
  }

  function key(e) {
    if (!panelFor) return; var L = panelFor, n = L.l.stops.length;
    if (/^Digit[1-9]$/.test(e.code)) { var k = +e.code.slice(5) - 1; if (k < n) { L.chosen = true; go(L, k); } }
    else if (e.code === 'PageUp') { L.chosen = true; go(L, Math.min(n - 1, L.at + 1)); }
    else if (e.code === 'PageDown') { L.chosen = true; go(L, Math.max(0, L.at - 1)); }
  }

  function draw(R) {
    if (!MESH || !LIFTS.length) return;
    LIFTS.forEach(function (L) {
      if (!R.inView || R.inView(L.cx, L.y + 1, L.cz, 3)) {
        R.draw(MESH.car, M4.trs(L.cx, L.y - 0.07, L.cz, L.a, L.hw * 2 - 0.02, 0.14, L.hd * 2 - 0.02));
        // the car's walls, ceiling and its own doors (they slide with the landing's at the floor it stands at)
        (L.cw || []).forEach(function (w) { var s2 = w.s, wp = L.W(s2[0] * (L.hw - 0.04), s2[1] * (L.hd - 0.04));
          R.draw(MESH.car, M4.trs(wp[0], L.y + 1.15, wp[1], L.a, s2[0] ? 0.05 : L.hw * 2 - 0.04, 2.3, s2[1] ? 0.05 : L.hd * 2 - 0.04)); });
        R.draw(MESH.car, M4.trs(L.cx, L.y + 2.33, L.cz, L.a, L.hw * 2 - 0.02, 0.06, L.hd * 2 - 0.02));
        R.draw(MESH.lit, M4.trs(L.cx, L.y + 2.29, L.cz, L.a, L.hw * 0.9, 0.02, L.hd * 0.9), [1, 1, 0.92, 1]);
        if (L.entry) { var es = L.entry, ed = L.sides[L.at] && L.sides[L.at].filter(function (d) { return d.s.join() === es.join(); })[0], et = (!L.moving && ed) ? ed.t : 0,
            elen = es[0] ? L.hd * 2 : L.hw * 2, eleaf = elen / 2 * (1 - et * 0.94), eu = es[0] ? es[0] * (L.hw - 0.12) : 0, ev = es[1] ? es[1] * (L.hd - 0.12) : 0;
          for (var kk = -1; kk <= 1; kk += 2) { var eo = kk * (elen / 2 - eleaf / 2), ep = L.W(es[0] ? eu : eu + eo, es[0] ? ev + eo : ev);
            if (eleaf > 0.02) R.draw(MESH.door, M4.trs(ep[0], L.y + 1.1, ep[1], L.a, es[0] ? 0.04 : eleaf, 2.2, es[1] ? 0.04 : eleaf)); } }
        // a slim handrail on the walled sides of the car
        L.sides[L.at] && L.sides[L.at].forEach(function (d) { if (!d.walled) return;
          var s = d.s, hp = L.W(s[0] ? s[0] * (L.hw - 0.08) : 0, s[1] ? s[1] * (L.hd - 0.08) : 0);
          R.draw(MESH.frame, M4.trs(hp[0], L.y + 0.95, hp[1], L.a, s[0] ? 0.04 : L.hw * 2 - 0.3, 0.04, s[1] ? 0.04 : L.hd * 2 - 0.3)); });
      }
      L.sides.forEach(function (row) { row.forEach(function (d) {
        if (R.inView && !R.inView(L.cx, d.y + 1, L.cz, 3)) return;
        var s = d.s, len = s[0] ? L.hd * 2 : L.hw * 2, leaf = len / 2 * (1 - d.t * 0.94), u0 = s[0] ? s[0] * (L.hw - 0.03) : 0, v0 = s[1] ? s[1] * (L.hd - 0.03) : 0;
        for (var k = -1; k <= 1; k += 2) {   // two leaves sliding apart to the corners
          var o = k * (len / 2 - leaf / 2), lp = L.W(s[0] ? u0 : u0 + o, s[0] ? v0 + o : v0);
          if (leaf > 0.02) R.draw(MESH.door, M4.trs(lp[0], d.y + 1.1, lp[1], L.a, s[0] ? 0.05 : leaf, 2.2, s[1] ? 0.05 : leaf));
        }
        var hp2 = L.W(u0, v0); R.draw(MESH.frame, M4.trs(hp2[0], d.y + 2.25, hp2[1], L.a, s[0] ? 0.08 : len, 0.1, s[1] ? 0.08 : len));   // the head of the door frame
        if (d.walled) return;
        // a working landing: the steel portal round the doors, the floor indicator over them, the call buttons beside them
        var ou = s[0] ? s[0] * (L.hw + 0.02) : 0, ov = s[1] ? s[1] * (L.hd + 0.02) : 0;
        [-1, 1].forEach(function (e) { var jp = L.W(ou + (s[0] ? 0 : e * (len / 2 + 0.05)), ov + (s[0] ? e * (len / 2 + 0.05) : 0)); R.draw(MESH.door, M4.trs(jp[0], d.y + 1.15, jp[1], L.a, s[0] ? 0.06 : 0.1, 2.3, s[1] ? 0.06 : 0.1)); });
        var ip = L.W(ou, ov); R.draw(MESH.frame, M4.trs(ip[0], d.y + 2.45, ip[1], L.a, s[0] ? 0.05 : 0.5, 0.18, s[1] ? 0.05 : 0.5));
        R.draw(MESH.lit, M4.trs(ip[0] + (s[0] ? s[0] * 0.02 : 0), d.y + 2.45, ip[1] + (s[1] ? s[1] * 0.02 : 0), L.a, s[0] ? 0.02 : 0.3, 0.1, s[1] ? 0.02 : 0.3), [L.at === d.k ? 1 : 0.4, 1, L.at === d.k ? 0.6 : 0.4, 1]);
        var bp = L.W(ou + (s[0] ? 0 : (len / 2 + 0.3)), ov + (s[0] ? (len / 2 + 0.3) : 0)); R.draw(MESH.frame, M4.trs(bp[0], d.y + 1.1, bp[1], L.a, s[0] ? 0.04 : 0.12, 0.28, s[1] ? 0.04 : 0.12));
        R.draw(MESH.lit, M4.trs(bp[0] + (s[0] ? s[0] * 0.025 : 0), d.y + 1.14, bp[1] + (s[1] ? s[1] * 0.025 : 0), L.a, s[0] ? 0.02 : 0.05, 0.05, s[1] ? 0.02 : 0.05));
        R.draw(MESH.lit, M4.trs(bp[0] + (s[0] ? s[0] * 0.025 : 0), d.y + 1.04, bp[1] + (s[1] ? s[1] * 0.025 : 0), L.a, s[0] ? 0.02 : 0.05, 0.05, s[1] ? 0.02 : 0.05));
      }); });
    });
  }

  BC.lifts = function () { return LIFTS; };   // (for tests)
  BC.hooks = BC.hooks || []; BC.hooks.push({ ready: ready, update: update, draw: draw, shadow: function (R) { draw(R); }, key: key });
})(window.BC = window.BC || {});
