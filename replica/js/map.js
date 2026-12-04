/* The map: a plan of each storey of the new school, drawn from the same floors the 3D model is built from, with the main places
   pinned on it. Tap a pin (or a name in the list) to go straight there. */
(function (BC) {
  'use strict';
  var PLACES = [   // [label, storey, room name (data/school.js rooms) or 'spawn', icon]
    ['Front of the school', 0, 'spawn', '🏫'],
    ['Main entrance & Reception', 0, 'General Office', '🛎'],
    ['Multi-Purpose Hall', 0, 'Multi-Purpose Hall', '🎭'],
    ['Dining Room', 0, 'Dining Room', '🍽'],
    ['Fitness Room', 0, 'Fitness Room', '🏋'],
    ['Music', 0, 'Music Classroom', '🎵'],
    ['Science (Biology)', 0, 'Biology Classroom', '🔬'],
    ['Science (Physics)', 0, 'Physics Classroom', '⚛'],
    ['ICT (ground floor)', 0, 'ICT Classroom', '💻'],
    ['English', 0, 'English Classroom', '📚'],
    ['Maths', 0, 'Maths Classroom', '➗'],
    ['Languages', 0, 'Languages Classroom', '🌍'],
    ['Technology (Manufacture)', 0, 'Manufacture Room', '🛠'],
    ['Art (2D)', 4.15, '2D Classroom', '🎨'],
    ['Home Economics', 4.15, 'Home Economics Room', '🍳'],
    ['Staff Room', 4.15, 'Staff Room', '☕'],
    ['Sixth Form Annex', 4.15, 'Sixth Form Annex', '🎓'],
    ['History', 4.15, 'History Classroom', '🏛'],
    ['RE', 4.15, 'RE Classroom', '🕊'],
    ['Business Studies', 4.15, 'Business Studies', '📈'],
    ['ICT (first floor)', 4.15, 'ICT Classroom', '💻'],
    ['Sports Hall', -4.15, 'Sports Hall', '🏀'],
    ['Gymnasium', -4.15, 'Gymnasium', '🤸'],
    ['Changing rooms', -4.15, 'Male Changing', '🚿'],
    ['PE Classroom', -4.15, 'PE Classroom', '📋']
  ];
  var STOREYS = [[-4.15, 'Lower ground (B1)'], [0, 'Ground floor (00)'], [4.15, 'First floor (01)'], [999, 'Grounds & estate']];
  // the grounds and the estate (the map's last tab): [label, x, z, y (null: the ground there), icon]
  var ESTATE = [
    ['Lower courtyard', -6, -104, -4.15, '🌳'], ['Upper courtyard', -14, -62, null, '🌿'], ['Art terrace', 54.4, -116.2, 4.5, '🖌'],
    ['Main sports field', 66, -205, null, '🏟'], ['Rugby pitches', -107.5, -478.9, null, '🏉'], ['Rugby pavilion', -55.3, -484.1, null, '🏠'],
    ['Boat Club', 131.17, 49.59, null, '🚣'], ['Portora Castle', 18.6, -607.24, null, '🏰'], ['Portora Gates', -33.15, 187.43, null, '⛩']];
  var S, Rp, places = [], cur = 0, ui = null;

  function W(part, x, z) { var a = part.ang || 0, ca = Math.cos(a), sa = Math.sin(a); return [x * ca + z * sa, -x * sa + z * ca]; }
  function free(x, z, y) {   // somewhere a person can stand: on this storey's floor, nothing solid within 0.4 m
    var f = Rp.floorUnder(x, z, y + 0.3, 0.05); if (Math.abs(f - y) > 0.35) return false;
    var L = Rp.nearAll(x, z, 0.45), C = Rp.W.cols;
    for (var i = 0; i < L.length; i++) { var c = L[i]; if (c.y1 <= f + 0.1 || c.y0 >= f + 1.8) continue; if (c.kind === 3 || c.kind === 4 || c.kind === 6) continue;
      var l = C.local(c, x, z), qx = Math.max(-c.hw, Math.min(c.hw, l[0])), qz = Math.max(-c.hd, Math.min(c.hd, l[1])); if (Math.hypot(l[0] - qx, l[1] - qz) < 0.4) return false; }
    return true;
  }
  function spot(x, z, y) {
    for (var d = 0; d <= 6; d += 0.3) { var n = d === 0 ? 1 : Math.max(8, Math.round(d * 6.283 / 0.3));
      for (var k = 0; k < n; k++) { var a = k / n * 6.283, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; if (free(px, pz, y)) return [px, pz]; } }
    return null;
  }
  function build() {
    S = BC.SCHOOL; Rp = BC.replica; places = [];
    ESTATE.forEach(function (e) { places.push({ name: e[0], estate: true, x: e[1], z: e[2], y: e[3] == null ? Rp.W.groundAt(e[1], e[2]) : e[3], icon: e[4], outside: true }); });
    PLACES.forEach(function (p) {
      if (p[2] === 'spawn') { places.push({ name: p[0], y: 1.95, x: -7, z: 12, icon: p[3], outside: true }); return; }
      var r = (S.rooms || []).filter(function (r) { return r[3] === p[2] && Math.abs(r[2] - p[1]) < 0.3; })[0]; if (!r) return;
      var x = r[0], z = r[1];
      if (p[2] === 'General Office') {   // (in front of the reception counter: the foyer nearest the office)
        var f = (S.rooms || []).filter(function (q) { return q[3] === 'Foyer and Display' && Math.abs(q[2]) < 0.3; }).sort(function (a, b) { return Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z); })[0];
        if (f && Math.hypot(f[0] - x, f[1] - z) < 25) { x = f[0]; z = f[1]; } }
      places.push({ name: p[0], y: p[1], x: x, z: z, icon: p[3], room: r[3] });
    });
  }
  function go(p) {
    var me = Rp.me, s = p.outside ? [p.x, p.z] : spot(p.x, p.z, p.y);
    if (!s) { msg('No clear spot to stand in ' + p.name + '.'); return; }
    if (me.fly && Rp.setFly) Rp.setFly(false);
    me.x = s[0]; me.z = s[1]; me.y = p.outside ? Math.max(p.y, Rp.W.groundAt(s[0], s[1])) : p.y + 0.02; me.vy = 0;
    if (!p.outside && (Math.abs(s[0] - p.x) > 0.3 || Math.abs(s[1] - p.z) > 0.3)) me.yaw = Math.atan2(-(p.x - s[0]), -(p.z - s[1]));
    close(); msg('🗺 ' + p.name);
  }
  function msg(t) {
    var d = document.createElement('div'); d.className = 'mapToast'; d.textContent = t; document.body.appendChild(d);
    setTimeout(function () { d.style.opacity = '0'; }, 1600); setTimeout(function () { d.remove(); }, 2200);
  }
  // ---- the plan ----
  function draw() {
    var cv = ui.querySelector('canvas'), g = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, Wd = cv.clientWidth, Hd = cv.clientHeight;
    cv.width = Wd * dpr; cv.height = Hd * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, Wd, Hd);
    var y = STOREYS[cur][0], polys = [], bb = [1e9, 1e9, -1e9, -1e9];
    if (y === 999) return drawEstate(g, Wd, Hd);
    (S.parts || []).forEach(function (part) { if (part.kind !== 'nb') return; (part.levels || []).forEach(function (L) { if (Math.abs(L.y - y) > 0.3) return;
      (L.floor || []).forEach(function (r) { var q = [W(part, r[0], r[1]), W(part, r[2], r[1]), W(part, r[2], r[3]), W(part, r[0], r[3])]; polys.push(q);
        q.forEach(function (p) { bb[0] = Math.min(bb[0], p[0]); bb[1] = Math.min(bb[1], p[1]); bb[2] = Math.max(bb[2], p[0]); bb[3] = Math.max(bb[3], p[1]); }); }); }); });
    // (the same frame for every storey, so the building does not jump about between tabs)
    bb = [-92, -150, 62, -28];
    var k = Math.min((Wd - 16) / (bb[2] - bb[0]), (Hd - 16) / (bb[3] - bb[1])), ox = (Wd - (bb[2] - bb[0]) * k) / 2, oz = (Hd - (bb[3] - bb[1]) * k) / 2;
    function P(x, z) { return [ox + (x - bb[0]) * k, oz + (z - bb[1]) * k]; }
    g.fillStyle = '#3b4a5c'; g.strokeStyle = '#3b4a5c'; g.lineWidth = 1;
    polys.forEach(function (q) { g.beginPath(); q.forEach(function (p, i) { var s = P(p[0], p[1]); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.closePath(); g.fill(); g.stroke(); });
    // you
    var me = Rp.me;
    if (Math.abs(me.y - y) < 2.2 && me.x > bb[0] && me.x < bb[2] && me.z > bb[1] && me.z < bb[3]) { var m = P(me.x, me.z);
      g.save(); g.translate(m[0], m[1]); g.rotate(-me.yaw); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.restore(); }
    ui._pins = [];
    places.forEach(function (p) { if (p.outside || Math.abs(p.y - y) > 0.3) return; var s = P(p.x, p.z);
      g.fillStyle = '#2e7d5b'; g.beginPath(); g.arc(s[0], s[1], 13, 0, 6.283); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
      g.font = '14px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.icon, s[0], s[1] + 1);
      g.font = '600 11px system-ui, sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(10,14,20,.9)'; g.strokeText(p.name, s[0], s[1] + 22); g.fillStyle = '#e8eef2'; g.fillText(p.name, s[0], s[1] + 22);
      ui._pins.push([s[0], s[1], p]); });
    var list = ui.querySelector('.mapList'); list.innerHTML = '';
    places.filter(function (p) { return !p.estate && (p.outside || Math.abs(p.y - y) < 0.3); }).forEach(function (p) {
      var b = document.createElement('button'); b.textContent = p.icon + ' ' + p.name; b.onclick = function () { go(p); }; list.appendChild(b); });
  }
  // ---- the grounds and the estate: the lough, the roads, the school, the pitches, the Boat Club, the castle and the gates ----
  function drawEstate(g, Wd, Hd) {
    var bb = [-330, -665, 235, 300], k = Math.min((Wd - 16) / (bb[2] - bb[0]), (Hd - 16) / (bb[3] - bb[1])), ox = (Wd - (bb[2] - bb[0]) * k) / 2, oz = (Hd - (bb[3] - bb[1]) * k) / 2;
    function P(x, z) { return [ox + (x - bb[0]) * k, oz + (z - bb[1]) * k]; }
    var Wm = Rp.W, st = 6;
    g.fillStyle = '#3f7a46'; var a = P(bb[0], bb[1]), b2 = P(bb[2], bb[3]); g.fillRect(a[0], a[1], b2[0] - a[0], b2[1] - a[1]);
    g.fillStyle = '#3a78b8';
    for (var z = bb[1]; z < bb[3]; z += st) for (var x = bb[0]; x < bb[2]; x += st) if (Wm.waterDist && Wm.waterDist(x + st / 2, z + st / 2) <= 0) { var q = P(x, z); g.fillRect(q[0], q[1], st * k + 0.6, st * k + 0.6); }
    function line(pts, col, w) { if (!pts) return; g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); pts.forEach(function (p, i) { var s = P(p[0], p[1]); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.stroke(); }
    var SI = BC.SITE || {}; line(SI.a46, '#cfd3d8', Math.max(2, 7 * k)); line(SI.castleLane, '#cfd3d8', Math.max(1.5, 5 * k)); line(SI.gateDrive, '#e4dcc8', Math.max(1.5, 5 * k));
    function poly(R, fill, stroke) { g.beginPath(); R.forEach(function (p, i) { var s = P(p[0], p[1]); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); } }
    function rect(cx, cz, hw, hd, an) { var c = Math.cos(an), sn = Math.sin(an); return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(function (p) { return [cx + p[0] * c + p[1] * sn, cz - p[0] * sn + p[1] * c]; }); }
    var ES = BC.ESTATE_SITES || {};
    (ES.pitches || []).forEach(function (p) { poly(rect(p.x, p.z, p.s[0], p.s[1], p.a), '#5aa64f', '#e8f5e0'); poly(rect(p.x, p.z, p.X, p.Z, p.a), null, '#ffffff'); });
    (ES.boat || []).forEach(function (bt) { poly(rect(bt.x, bt.z, bt.w / 2, bt.l / 2, bt.a), '#2f5d3a', '#d7c27a'); });
    if (ES.castle) poly(rect(ES.castle.x, ES.castle.z, 11, 13, ES.castle.a || 0), '#9a948a', '#fff');
    (S.parts || []).forEach(function (part) { (part.levels || []).forEach(function (L) { if (Math.abs(L.y) > 0.3 && !(part.kind !== 'nb' && L === part.levels[0])) return;
      (L.floor || []).forEach(function (r) { poly([W(part, r[0], r[1]), W(part, r[2], r[1]), W(part, r[2], r[3]), W(part, r[0], r[3])], part.kind === 'nb' ? '#55657a' : '#c9a990', null); }); }); });
    // the zones: where malware roams (its level, how much is left, or secured), and the scaffold climbs
    var Z = BC.Combat && BC.Combat.zones ? BC.Combat.zones() : [];
    Z.forEach(function (z) { var c = P(z.cx, z.cz), r = z.r1 * k;
      g.beginPath(); g.arc(c[0], c[1], r, 0, 6.283); g.fillStyle = z.secured ? 'rgba(57,255,158,.10)' : 'rgba(255,59,92,.12)'; g.fill(); g.setLineDash([5, 4]); g.lineWidth = 1.5; g.strokeStyle = z.secured ? '#39ff9e' : '#ff5a78'; g.stroke(); g.setLineDash([]);
      var t = z.name + (z.secured ? ' · secured' : ' · 🦠 L' + z.lvl); g.font = '600 10px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = 'rgba(10,14,20,.85)'; g.strokeText(t, c[0], c[1] - r + 8); g.fillStyle = z.secured ? '#b9ffd9' : '#ffc2cc'; g.fillText(t, c[0], c[1] - r + 8); });
    // (each zone's network node: what its malware is attacking - green safe, amber under attack with its integrity, red infected)
    Z.forEach(function (z) { var n = z.node; if (!n) return; var c = P(n.x, n.z), att = !z.secured && !n.inf && BC.Combat.zoneAlive(z) > 0;
      g.beginPath(); g.arc(c[0], c[1], 6, 0, 6.283); g.fillStyle = n.inf ? '#ff3b5c' : att ? '#ffb020' : '#39ff9e'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(10,14,20,.9)'; g.stroke();
      if (att || n.inf) { var tt = n.inf ? '☣️ infected' : Math.round(n.hp) + '%'; g.font = '600 9px system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(10,14,20,.85)'; g.strokeText(tt, c[0], c[1] + 14); g.fillStyle = '#fff'; g.fillText(tt, c[0], c[1] + 14); } });
    (BC.SCAFS || []).forEach(function (q) { var c = P(q.x, q.z); g.font = '12px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(q.done ? '✅' : '🏗️', c[0], c[1]); });
    var me = Rp.me, m = P(me.x, me.z);
    g.save(); g.translate(m[0], m[1]); g.rotate(-me.yaw); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.restore();
    ui._pins = [];
    places.filter(function (p) { return p.estate; }).forEach(function (p) { var s = P(p.x, p.z);
      g.fillStyle = '#2e7d5b'; g.beginPath(); g.arc(s[0], s[1], 12, 0, 6.283); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
      g.font = '13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.icon, s[0], s[1] + 1);
      g.font = '600 11px system-ui, sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(10,14,20,.9)'; g.strokeText(p.name, s[0], s[1] + 21); g.fillStyle = '#e8eef2'; g.fillText(p.name, s[0], s[1] + 21);
      ui._pins.push([s[0], s[1], p]); });
    var list = ui.querySelector('.mapList'); list.innerHTML = '';
    places.filter(function (p) { return p.estate; }).forEach(function (p) { var bt = document.createElement('button'); bt.textContent = p.icon + ' ' + p.name; bt.onclick = function () { go(p); }; list.appendChild(bt); });
  }
  function open() {
    if (!places.length) build();
    if (!ui) {
      ui = document.createElement('div'); ui.id = 'mapUI';
      ui.innerHTML = '<div class="mapBox"><div class="mapHead"><b>🗺 Map</b><span class="mapTabs"></span><button class="mapX">✕</button></div>' +
        '<canvas></canvas><div class="mapHint">Tap a pin or a place to go there.</div><div class="mapList"></div></div>';
      document.body.appendChild(ui);
      var tabs = ui.querySelector('.mapTabs');
      STOREYS.forEach(function (s, i) { var b = document.createElement('button'); b.textContent = s[1]; b.onclick = function () { cur = i; tabsOn(); draw(); }; tabs.appendChild(b); });
      ui.querySelector('.mapX').onclick = close;
      ui.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      ui.addEventListener('keydown', function (e) { e.stopPropagation(); });
      ui.onclick = function (e) { if (e.target === ui) close(); };
      ui.querySelector('canvas').addEventListener('click', function (e) { var r = e.target.getBoundingClientRect(), x = e.clientX - r.left, z = e.clientY - r.top;
        var best = null, bd = 22; (ui._pins || []).forEach(function (q) { var d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; best = q[2]; } }); if (best) go(best); });
    }
    var me = Rp.me, inSchool = me.x > -95 && me.x < 65 && me.z > -152 && me.z < -25;
    cur = !inSchool ? 3 : me.y < -2 ? 0 : me.y > 2.5 && me.y < 7 ? 2 : 1;
    ui.style.display = 'flex'; tabsOn(); draw(); BC.mapOpen = true;
  }
  function tabsOn() { Array.prototype.forEach.call(ui.querySelectorAll('.mapTabs button'), function (b, i) { b.classList.toggle('on', i === cur); }); }
  function close() { if (ui) ui.style.display = 'none'; BC.mapOpen = false; }
  function init() {
    if (!BC.replica || !BC.SCHOOL) { setTimeout(init, 500); return; }
    var prevBusy = BC.uiBusy; BC.uiBusy = function () { return !!BC.mapOpen || !!(prevBusy && prevBusy()); };   // (no walking about while the map is up)
    var css = document.createElement('style');
    css.textContent = '#mapUI{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;background:rgba(8,12,18,.55)}' +
      '#mapUI .mapBox{background:#1b2430;color:#fff;border-radius:14px;padding:10px;width:min(96vw,860px);max-height:94vh;display:flex;flex-direction:column;gap:8px;box-shadow:0 8px 30px rgba(0,0,0,.5)}' +
      '#mapUI .mapHead{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#mapUI .mapTabs{display:flex;gap:6px;flex-wrap:wrap}#mapUI .mapX{margin-left:auto}' +
      '#mapUI .mapTabs button{padding:6px 10px;font-size:13px}#mapUI canvas{width:100%;height:min(52vh,430px);background:#121922;border-radius:10px;touch-action:manipulation}' +
      '#mapUI .mapHint{font-size:12px;opacity:.7}#mapUI .mapList{display:flex;flex-wrap:wrap;gap:6px;overflow:auto;max-height:24vh}#mapUI .mapList button{font-size:13px;padding:7px 10px;background:#2a3646}' +
      '.mapToast{position:fixed;left:50%;top:64px;transform:translateX(-50%);background:rgba(20,26,34,.85);color:#fff;padding:8px 14px;border-radius:10px;font:600 14px system-ui,sans-serif;z-index:41;transition:opacity .5s}';
    document.head.appendChild(css);
    var b = document.createElement('button'); b.id = 'mapBtn'; b.textContent = '🗺 Map'; b.onclick = function () { if (BC.mapOpen) close(); else open(); };
    var top = document.getElementById('top'), mode = document.getElementById('mode'); if (top) top.insertBefore(b, mode || null);
    window.addEventListener('keydown', function (e) { if (e.code === 'KeyM' && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) { if (BC.mapOpen) close(); else open(); } if (e.code === 'Escape' && BC.mapOpen) close(); });
  }
  BC.map = { open: open, close: close, places: function () { if (!places.length) build(); return places; }, go: function (i) { if (!places.length) build(); go(places[i]); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window.BC = window.BC || {});
