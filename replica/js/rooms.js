/* "You are in": when you walk into a named room its name glows up in the middle of the screen for a moment, then fades. Names
   come from the drawings' room schedules (data/school.js: rooms = [x, z, floor y, name, extent or null, area m²]). You are in a
   room when you are inside its drawn extent (or, where the drawing gives none, near its name tag) on its floor, and there is no
   wall between you and its tag. A room is announced once you have been in it for a moment, and not again for a while. */
(function (BC) {
  'use strict';
  var Rp, W, ROOMS = [], el = null, cur = null, pend = null, pendT = 0, tick = 0, hideAt = 0, shown = {}, T = 0;

  function css() {
    var s = document.createElement('style');
    s.textContent = '#roomname{position:fixed;left:50%;top:22%;transform:translate(-50%,-6px) scale(.96);pointer-events:none;z-index:5;' +
      'font:700 clamp(22px,4.2vw,42px)/1.15 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;letter-spacing:.04em;color:#fffbe8;' +
      'text-align:center;white-space:nowrap;opacity:0;transition:opacity .55s ease,transform .7s ease;' +
      'text-shadow:0 0 6px rgba(255,214,120,.95),0 0 16px rgba(255,190,80,.75),0 0 34px rgba(255,170,60,.55),0 2px 3px rgba(0,0,0,.55)}' +
      '#roomname.on{opacity:1;transform:translate(-50%,0) scale(1)}' +
      '#roomname small{display:block;font-size:.42em;font-weight:600;letter-spacing:.18em;text-transform:uppercase;opacity:.85;margin-bottom:.25em}';
    document.head.appendChild(s);
    el = document.createElement('div'); el.id = 'roomname'; document.body.appendChild(el);
  }

  function ready(rp) {
    Rp = rp; W = rp.W;
    ROOMS = (BC.SCHOOL.rooms || []).map(function (r) {
      var b = r[4], sz = b ? (b[2] - b[0]) * (b[3] - b[1]) : r[5];
      return { x: r[0], z: r[1], y: r[2], name: r[3], box: b, size: sz, reach: Math.max(2.5, Math.min(14, Math.sqrt(r[5] || 30) * 0.75 + 1.5)), key: r[0] + ',' + r[1] + ',' + r[2] };
    });
    if (!el) css();
  }

  function wallBetween(x0, z0, x1, z1, y) {   // a wall or glass between two points, at chest height
    var d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.2);
    for (var i = 1; i < n; i++) {
      var u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, L = Rp.nearAll(x, z, 0.02);
      for (var k = 0; k < L.length; k++) { var c = L[k]; if ((c.kind !== 1 && c.kind !== 2) || y < c.y0 || y > c.y1) continue;
        var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw && Math.abs(l[1]) <= c.hd) return true; }
    }
    return false;
  }

  function roomAt(x, y, z) {
    var best = null, bs = 1e9;
    for (var i = 0; i < ROOMS.length; i++) {
      var r = ROOMS[i]; if (Math.abs(r.y - y) > 1.3) continue;
      if (r.box) { var b = r.box; if (x < b[0] - 0.25 || x > b[2] + 0.25 || z < b[1] - 0.25 || z > b[3] + 0.25) continue; }
      else if (Math.hypot(r.x - x, r.z - z) > r.reach) continue;
      if (r.size >= bs) continue;   // (the smallest room that holds you: a store inside a classroom's outline is the store)
      if (wallBetween(x, z, r.x, r.z, y + 1.2)) continue;
      best = r; bs = r.size;
    }
    return best;
  }

  function show(r) {
    el.innerHTML = '<small>You are in</small>' + r.name.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    el.classList.add('on'); hideAt = T + 2.4; shown[r.key] = T;
  }

  function update(me, dt, t) {
    T = t; if (!el) return;
    if (hideAt && T > hideAt) { el.classList.remove('on'); hideAt = 0; }
    if ((tick += dt) < 0.2) return; tick = 0;
    var busy = BC.uiBusy && BC.uiBusy();
    if (me.fly || busy) { cur = pend = null; BC.roomNow = null; el.classList.remove('on'); hideAt = 0; return; }
    var v = me.view || [me.x, me.y, me.z], r = roomAt(v[0], me.y, v[2]);
    if (r !== pend) { pend = r; pendT = 0; } else pendT += 0.2;
    if (pend !== cur && pendT >= 0.4) {
      cur = pend; BC.roomNow = cur ? cur.name : null;
      if (cur && !(shown[cur.key] > T - 12)) show(cur);
    }
  }

  BC.roomAt = function (x, y, z) { if (!Rp && BC.replica) ready(BC.replica); var r = roomAt(x, y, z); return r && r.name; };   // (ready on first use: the game asks before this hook's turn)
  BC.hooks = BC.hooks || []; BC.hooks.push({ ready: ready, update: update });
})(window.BC);
