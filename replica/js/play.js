/* ERGS: The Glitch Protocol - the game, played in the replica of the new school.
   Choose a level (KS3, Year 11, Year 12, AS Level) and every question, assignment and trial comes from that course (js/learn.js).
   Teachers (robots, as in Byte City; by title and surname) stand at the front of their classrooms and talk about how their
   subject links to Digital Technology; glitch bots roam the corridors and grounds; data shards are scattered about; three
   Firewall Trials wait at the Boat Club, the Portora Gates and the rugby pavilion; and THE GLITCH waits on top of Portora
   Castle, reached up scaffolding. The drone turns all of it off: a tour of the building as a quadcopter, nothing else. */
(function (BC) {
  'use strict';
  var L = BC.LEARN; if (!L) return;
  var M4 = BC.M4, RP = null, W = null, R = null, me = null, T = 0;
  var KEY = 'ergs-glitch-1', G = null, started = false, gameOn = false, titleOpen = false, busy = 0;
  var RELAYS = [], NPCS = [], BOTS = [], SHARDS = [], TRIALS = [], BOSS = null, SCAF = null, CASTLE = null, BUTLER0 = null, SPAWN = [-7, 1.95, 12, 0];
  BC.gameOn = false;
  BC.uiBusy = function () { return busy > 0 || titleOpen; };

  // ---------------- page ----------------
  var css = '' +
    'body.game #where{display:none}#gTitle{position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:radial-gradient(circle at 50% 30%,rgba(22,33,58,.86),rgba(8,12,20,.96));color:#eef3f8;overflow:auto}' +
    '#gTitle[hidden],#gHud[hidden],#gDlg[hidden],#gQz[hidden],#gJ[hidden],#gPrompt[hidden],#gArrow[hidden]{display:none}' +
    '.gt-in{max-width:620px;padding:26px 22px;text-align:center}.gt-in small{letter-spacing:.18em;text-transform:uppercase;color:#9fb3c8;font-size:12px}' +
    '.gt-in h1{margin:.25em 0 .1em;font-size:clamp(30px,7vw,52px);letter-spacing:.04em;color:#39ff9e;text-shadow:0 0 18px rgba(57,255,158,.35)}' +
    '.gt-in p{color:#c9d6e3;line-height:1.5;margin:.6em 0 1.2em}.gt-lv{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:0 0 16px}' +
    '.gt-lv button{background:#1d2a3d;border:2px solid #2c3e57;border-radius:14px;padding:12px;text-align:left;color:#eef3f8}.gt-lv button b{display:block;font-size:17px}' +
    '.gt-lv button span{font-size:12px;color:#9fb3c8;font-weight:500}.gt-lv button.on{border-color:#39ff9e;background:#173a2f}' +
    '.gt-go{display:flex;flex-direction:column;gap:9px}.gt-go button{font-size:16px;padding:13px;border-radius:14px}.gt-go .pri{background:#2e7d5b}.gt-go .sec{background:#25344a}' +
    '#gHud{position:fixed;left:10px;top:calc(max(10px,env(safe-area-inset-top)) + 46px);z-index:5;display:flex;flex-direction:column;gap:6px;pointer-events:none;max-width:min(330px,62vw)}' +
    '.gh-card{background:rgba(14,20,30,.78);color:#fff;border-radius:12px;padding:8px 11px;font-size:13px}.gh-card b{font-size:14px}' +
    '.gh-bar{height:6px;border-radius:4px;background:rgba(255,255,255,.15);margin-top:5px;overflow:hidden}.gh-bar i{display:block;height:100%;background:#39ff9e}.gh-bar.hp i{background:#ff6b81}' +
    '.gh-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:4px;color:#cfe0ef}#gQuest b{color:#ffd166}#gQuest small{display:block;color:#cfe0ef;margin-top:3px;line-height:1.35}' +
    '#gBtns{position:fixed;right:10px;top:calc(max(10px,env(safe-area-inset-top)) + 46px);z-index:5;display:flex;flex-direction:column;gap:6px}body:not(.game) #gBtns .gonly{display:none}' +
    '#gPrompt{position:fixed;left:50%;bottom:22%;transform:translateX(-50%);z-index:6;background:rgba(14,20,30,.85);color:#fff;padding:9px 14px;border-radius:12px;font:600 15px system-ui;pointer-events:auto;cursor:pointer;user-select:none;border:1px solid rgba(57,255,158,.5)}' +
    '#gPrompt:hover{background:rgba(20,40,30,.92)}' +
    '#gPrompt kbd{background:#39ff9e;color:#0b1a12;border-radius:6px;padding:1px 7px;margin-right:6px}' +
    '#gArrow{position:fixed;left:50%;top:calc(max(10px,env(safe-area-inset-top)) + 8px);transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:8px;background:rgba(14,20,30,.78);color:#fff;border-radius:20px;padding:5px 12px 5px 6px;font:600 13px system-ui;pointer-events:none}' +
    '#gMark{position:fixed;z-index:6;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;color:#fff;font:700 12px system-ui;text-shadow:0 1px 3px #000}' +
    '#gMark i{font-style:normal;font-size:26px;color:#3dffa0;line-height:1;filter:drop-shadow(0 0 6px rgba(61,255,160,.8))}#gMark.edge i{color:#ffd166;font-size:30px}#gMark[hidden]{display:none}' +
    '#gArrow i{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#ffd166;color:#1b1b1b;font-style:normal;font-size:16px}' +
    '#gToasts{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:12;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;width:min(92vw,520px)}' +
    '.gtoast{background:rgba(14,20,30,.9);color:#fff;border-radius:12px;padding:10px 14px;font-size:14px;line-height:1.4;box-shadow:0 6px 20px rgba(0,0,0,.35);animation:gt .3s ease}.gtoast b{color:#39ff9e}' +
    '.gbanner{background:linear-gradient(90deg,#173a2f,#1d2a3d);border:1px solid #39ff9e;font-size:16px;text-align:center}.gbanner small{display:block;color:#cfe0ef;font-size:13px}' +
    '@keyframes gt{from{opacity:0;transform:translateY(-8px)}}' +
    '#gDlg{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:20;width:min(94vw,680px);background:rgba(12,18,28,.94);color:#eef3f8;border:1px solid #2c3e57;border-radius:16px;padding:14px 16px}' +
    '#gDlg .who{font-weight:700;color:#39ff9e}#gDlg .who small{color:#9fb3c8;font-weight:500;margin-left:8px}#gDlg .txt{font-size:16px;line-height:1.5;margin:8px 0 10px;min-height:2.6em}' +
    '#gDlg .ch{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}#gDlg .ch button{background:#25344a}#gDlg .ch button.pri{background:#2e7d5b}' +
    '#gQz{position:fixed;inset:0;z-index:22;display:grid;place-items:center;background:rgba(6,10,16,.55)}' +
    '.qz{width:min(94vw,620px);background:#101826;color:#eef3f8;border:1px solid #2c3e57;border-radius:18px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.5)}' +
    '.qz .hd{display:flex;justify-content:space-between;gap:10px;align-items:baseline}.qz .hd b{color:#ffd166}.qz .hd small{color:#9fb3c8}' +
    '.qz .q{font-size:18px;line-height:1.45;margin:12px 0}.qz .as{display:grid;gap:8px}.qz .as button{text-align:left;background:#1d2a3d;border:2px solid #2c3e57;padding:11px 12px;font-size:15px;font-weight:500}' +
    '.qz .as button.ok{border-color:#39ff9e;background:#173a2f}.qz .as button.no{border-color:#ff6b81;background:#3a1720}.qz .why{margin-top:10px;color:#cfe0ef;font-size:14px;line-height:1.45}' +
    '.qz .ft{display:flex;justify-content:space-between;align-items:center;margin-top:12px;gap:10px}.qz .ft button{background:#2e7d5b}.qz .bars{display:flex;gap:10px;flex:1}' +
    '.qz .bars div{flex:1;font-size:12px;color:#9fb3c8}.qz .tm{height:5px;border-radius:3px;background:rgba(255,255,255,.12);margin-top:8px;overflow:hidden}.qz .tm i{display:block;height:100%;background:#ffd166}' +
    '#gJ{position:fixed;inset:0;z-index:24;display:grid;place-items:center;background:rgba(6,10,16,.6)}.jn{width:min(94vw,720px);max-height:86vh;overflow:auto;background:#101826;color:#eef3f8;border:1px solid #2c3e57;border-radius:18px;padding:16px}' +
    '.jn h2{margin:0 0 4px;color:#39ff9e;font-size:20px}.jn h3{margin:16px 0 6px;color:#ffd166;font-size:15px}.jn .tabs{display:flex;gap:6px;margin:10px 0}.jn .tabs button{background:#25344a}.jn .tabs button.on{background:#2e7d5b}' +
    '.jn ul{list-style:none;padding:0;margin:0;display:grid;gap:6px}.jn li{background:#16213a;border-radius:10px;padding:8px 10px;font-size:14px;line-height:1.4}.jn li.done{opacity:.6}.jn li small{color:#9fb3c8;display:block}' +
    '.jn .sp{display:grid;grid-template-columns:1fr 120px 52px;gap:8px;align-items:center;font-size:14px;margin:5px 0}.jn .sp .gh-bar{margin:0}' +
    '#gLabels{position:fixed;inset:0;pointer-events:none;z-index:4}#gLabels div{position:absolute;transform:translate(-50%,-100%);background:rgba(14,20,30,.72);color:#fff;font:600 12px system-ui;padding:3px 8px;border-radius:8px;white-space:nowrap}' +
    '#gLabels div small{color:#9fb3c8;font-weight:500;margin-left:5px}#gLabels div.bad{background:rgba(80,10,25,.8)}' +
    '#gTouch{position:fixed;right:16px;bottom:40px;z-index:5;display:none;flex-direction:column;gap:10px}#gTouch button{width:62px;height:62px;font-size:20px;border-radius:50%}' +
    '@media (hover:none){body.game:not(.fly) #gTouch{display:flex}}#gCrash{position:fixed;inset:0;z-index:26;display:grid;place-items:center;background:rgba(60,0,15,.55);color:#fff;font:700 26px system-ui;text-align:center}#gCrash[hidden]{display:none}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function el(tag, attrs, html, parent) { var e = document.createElement(tag); if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; (parent || document.body).appendChild(e); return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  var UI = {
    title: el('div', { id: 'gTitle', hidden: '' }), hud: el('div', { id: 'gHud', hidden: '' }), btns: el('div', { id: 'gBtns' }), prompt: el('div', { id: 'gPrompt', hidden: '' }),
    arrow: el('div', { id: 'gArrow', hidden: '' }, '<i>▲</i><span></span>'), mark: el('div', { id: 'gMark', hidden: '' }, '<i>◆</i><span></span>'), toasts: el('div', { id: 'gToasts' }), dlg: el('div', { id: 'gDlg', hidden: '' }),
    qz: el('div', { id: 'gQz', hidden: '' }), jn: el('div', { id: 'gJ', hidden: '' }), labels: el('div', { id: 'gLabels' }),
    touch: el('div', { id: 'gTouch' }, '<button id="gAct">E</button><button id="gJump">⤒</button>'), crash: el('div', { id: 'gCrash', hidden: '' }, '⚠ SYSTEM CRASH<br><small style="font-size:15px;font-weight:500">Rebooting…</small>')
  };
  UI.hud.innerHTML = '<div class="gh-card" id="gStat"></div><div class="gh-card" id="gQuest"></div>';
  UI.btns.innerHTML = '<button id="gJBtn" class="gonly">📜 Journal</button><button id="gMenu">🎮 Menu</button>';

  function toast(html, ms, cls) { var t = el('div', { class: 'gtoast ' + (cls || '') }, html, UI.toasts); setTimeout(function () { t.style.transition = 'opacity .4s'; t.style.opacity = 0; setTimeout(function () { t.remove(); }, 450); }, ms || 3800); }
  function banner(title, sub) { toast('<b>' + esc(title) + '</b><small>' + (sub || '') + '</small>', 4200, 'gbanner'); }

  // ---------------- save ----------------
  function fresh(level) { return { v: 1, level: level, xp: 0, bits: 0, integ: 100, main: 0, step: 0, relays: { court: true }, assign: {}, shards: {}, shardN: 0, botN: 0, trials: {}, boss: false, topics: {}, seen: {}, notes: [], pos: null, done: false }; }
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.v === 1 && L[s.level] ? s : null; } catch (e) { return null; } }
  function save() { if (!G) return; G.pos = [me.x, me.y, me.z, me.yaw]; try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) { } }
  function lvl() { return Math.floor(Math.sqrt(G.xp / 60)) + 1; }
  function reward(xp, bits) { var l0 = lvl(); G.xp += xp; G.bits += bits || 0; if (lvl() > l0) banner('Level up!', 'You are now level ' + lvl()); }
  function bank() { return L[G.level]; }
  function u4() { return G.level === 'y12' || G.level === 'as'; }

  // ---------------- questions ----------------
  function pick(topic) {
    var qs = bank().qs, idx = [];
    for (var i = 0; i < qs.length; i++) if (topic == null || qs[i][5] === topic) idx.push(i);
    if (!idx.length) for (i = 0; i < qs.length; i++) idx.push(i);
    var key = G.level + ':', best = 1e9, pool = [];
    idx.forEach(function (i) { var n = G.seen[key + i] || 0; if (n < best) { best = n; pool = [i]; } else if (n === best) pool.push(i); });
    var k = pool[Math.floor(Math.random() * pool.length)]; G.seen[key + k] = (G.seen[key + k] || 0) + 1; return qs[k];
  }
  function record(t, ok) { var k = G.level + ':' + t, r = G.topics[k] || (G.topics[k] = [0, 0]); r[1]++; if (ok) r[0]++; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // one question card; resolves true / false. o: { title, sub, bars: html, timer: seconds }
  function card(q, o) {
    return new Promise(function (res) {
      busy++; UI.qz.hidden = false;
      var opts = shuffle([0, 1, 2, 3]).map(function (i) { return { t: q[1 + i], ok: i === 0 }; }), answered = false, result = false, tmr = null, left = o.timer || 0;
      UI.qz.innerHTML = '<div class="qz"><div class="hd"><b>' + esc(o.title) + '</b><small>' + esc(bank().topics[q[5]]) + '</small></div>' + (o.bars ? '<div class="bars" style="margin-top:8px">' + o.bars + '</div>' : '') +
        (left ? '<div class="tm"><i id="gTm" style="width:100%"></i></div>' : '') + '<div class="q">' + esc(q[0]) + '</div><div class="as">' +
        opts.map(function (a, i) { return '<button data-i="' + i + '"><b>' + (i + 1) + '</b> · ' + esc(a.t) + '</button>'; }).join('') + '</div><div class="why" id="gWhy"></div><div class="ft"><small style="color:#9fb3c8">' + esc(o.sub || bank().spec) + '</small><button id="gNext" hidden>Next ▸</button></div></div>';
      var btns = UI.qz.querySelectorAll('.as button'); window.__qzOk = opts.map(function (a) { return a.ok; }).indexOf(true);
      function done(i) {
        if (answered) return; answered = true; if (tmr) clearInterval(tmr);
        var ok = i >= 0 && opts[i].ok; result = ok; btns.forEach(function (b, j) { if (opts[j].ok) b.classList.add('ok'); else if (j === i) b.classList.add('no'); });
        $('gWhy').innerHTML = (ok ? '✅ <b>Correct.</b> ' : i < 0 ? '⏱️ <b>Out of time.</b> ' : '❌ <b>Not quite.</b> ') + esc(q[6] || '');
        record(q[5], ok); var nx = $('gNext'); nx.hidden = false; nx.focus();
        nx.onclick = function () { close(ok); };
      }
      var closed = false; function close(ok) { if (closed) return; closed = true; document.removeEventListener('keydown', kd, true); UI.qz.hidden = true; busy--; res(ok); }
      function kd(e) { if (!answered && /^Digit[1-4]$/.test(e.code)) { done(+e.code.slice(5) - 1); e.preventDefault(); } else if (answered && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); close(result); } }
      btns.forEach(function (b) { b.onclick = function () { done(+b.getAttribute('data-i')); }; });
      document.addEventListener('keydown', kd, true);
      if (left) tmr = setInterval(function () { left -= 0.1; var bar = $('gTm'); if (bar) bar.style.width = Math.max(0, left / o.timer * 100) + '%'; if (left <= 0) done(-1); }, 100);
    });
  }
  // a set of questions: n of them (need right to pass), on one topic (or mixed)
  async function quiz(title, n, topic, need) {
    var right = 0;
    for (var i = 0; i < n; i++) { var ok = await card(pick(topic), { title: title + ' · ' + (i + 1) + ' of ' + n }); if (ok) right++; }
    save(); return { right: right, n: n, pass: right >= need };
  }

  // ---------------- dialogue ----------------
  function talkBox(who, text, choices) {
    return new Promise(function (res) {
      busy++; UI.dlg.hidden = false;
      UI.dlg.innerHTML = '<div class="who">' + esc(who.name) + (who.role ? '<small>' + esc(who.role) + '</small>' : '') + '</div><div class="txt">' + text + '</div><div class="ch">' +
        (choices || ['Next ▸']).map(function (c, i) { return '<button data-i="' + i + '" class="' + (i === 0 ? 'pri' : '') + '">' + esc(c) + '</button>'; }).join('') + '</div>';
      function fin(i) { document.removeEventListener('keydown', kd, true); UI.dlg.hidden = true; busy--; res(i); }
      function kd(e) { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); fin(0); } else if (choices && /^Digit[1-9]$/.test(e.code) && +e.code.slice(5) <= choices.length) { e.preventDefault(); fin(+e.code.slice(5) - 1); } }
      UI.dlg.querySelectorAll('button').forEach(function (b) { b.onclick = function () { fin(+b.getAttribute('data-i')); }; });
      document.addEventListener('keydown', kd, true);
    });
  }
  async function say(who, lines) { for (var i = 0; i < lines.length; i++) await talkBox(who, esc(lines[i])); }

  // ---------------- the world's people ----------------
  function storyLook(id) { var S = BC.Story && BC.Story.NPCS, n = S && S.filter(function (x) { return x.id === id; })[0]; return n ? { name: n.name, role: n.role, look: n.look, idle: n.idle || [] } : null; }
  function floorAt(x, z, y) {   // the floor (not a desk or a tree) at or a little above y
    var g = W.groundAt(x, z), Ls = RP.nearAll(x, z, 0.25);
    for (var i = 0; i < Ls.length; i++) { var c = Ls[i]; if (c.kind === 7 || c.kind === 6 || c.game || c.y1 > y + 1.0 || c.y1 <= g) continue; var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw + 0.1 && Math.abs(l[1]) <= c.hd + 0.1) g = c.y1; }
    return g;
  }
  // ---------------- where a robot can stand: on the floor of its own room, clear of walls, desks, stairs and other robots ----------------
  var TAKEN = [];
  function standOK(x, z, y, room, r) {
    r = r || 0.45; var g = floorAt(x, z, y + 0.3); if (Math.abs(g - y) > 0.3) return false;
    var Ls = RP.nearAll(x, z, r + 0.2);
    for (var i = 0; i < Ls.length; i++) { var c = Ls[i]; if (c.kind === 3 || c.kind === 4 || c.game || c.y1 <= g + 0.1 || c.y0 >= g + 1.8) continue;
      var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw + r && Math.abs(l[1]) <= c.hd + r) return false; }
    for (var k = 0; k < TAKEN.length; k++) { var t = TAKEN[k]; if (Math.abs(t[1] - g) < 1 && Math.hypot(t[0] - x, t[2] - z) < 0.95) return false; }
    var DL = (W.doors && W.doors.list) || [];   // (never in a doorway, nor right in front of one)
    for (var q = 0; q < DL.length; q++) { var d = DL[q]; if (Math.abs(d.y - g) < 1 && Math.hypot(d.x - x, d.z - z) < d.len / 2 + 0.75) return false; }
    if (room && BC.roomAt && BC.roomAt(x, g, z) !== room) return false;
    return true;
  }
  function wallBetween(x0, z0, x1, z1, y) { var n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.2);
    for (var i = 1; i < n; i++) { var u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, L2 = RP.nearAll(x, z, 0.02);
      for (var k = 0; k < L2.length; k++) { var c = L2[k]; if ((c.kind !== 1 && c.kind !== 2) || y < c.y0 || y > c.y1) continue; var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw && Math.abs(l[1]) <= c.hd) return true; } }
    return false; }
  // the nearest good spot to (x, z) in the same room as the anchor (a room's name tag, which is always inside it): searched in
  // widening rings; no wall between the spot and the anchor
  function spotNear(x, z, y, ax, az, room, maxR, r) {
    for (var d = 0; d <= (maxR || 7); d += 0.3) {
      var n = d === 0 ? 1 : Math.max(6, Math.round(d * 6.283 / 0.35));
      for (var k = 0; k < n; k++) { var a = k / n * 6.283 + d, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
        if (!standOK(px, pz, y, room, r)) continue;
        if (wallBetween(px, pz, ax, az, y + 1.2)) continue;
        return [px, floorAt(px, pz, y + 0.3), pz]; }
    }
    return null;
  }
  function take(p) { TAKEN.push(p); return p; }
  function labelFor(name, x, z, y) {   // the name tag of a fitted room (several rooms share a name: the one nearest its centre)
    var best = null, bd = 1e9; W.labels.forEach(function (l) { if (l[4] !== name || Math.abs(l[2] - y) > 1.3) return; var d = Math.hypot(l[0] - x, l[1] - z); if (d < bd) { bd = d; best = l; } });
    return best;
  }
  function placeStaff() {
    var used = {}, rooms = (W.rooms || []).filter(function (r) { return r.front && /class|ict|art|office/.test(r.cls); });
    L.staff.forEach(function (s) {
      var info = storyLook(s.id); if (!info) return;
      var r = rooms.filter(function (r) { return !used[r.name + r.x] && s.room.test(r.name); })[0], lab = null, p = null, ry = 0;
      if (!r) lab = W.labels.filter(function (l) { return !used[l[3]] && s.room.test(l[4] || '') && !/Hub/.test(l[4] || ''); })[0];
      if (!r && !lab) r = rooms.filter(function (r) { return !used[r.name + r.x] && r.cls !== 'office'; })[0];
      if (r) { used[r.name + r.x] = 1; lab = labelFor(r.name, r.x, r.z, r.y); }
      else if (lab) used[lab[3]] = 1;
      else return;
      var ax = lab ? lab[0] : r.x, az = lab ? lab[1] : r.z, y = lab ? lab[2] : r.y;
      var room = BC.roomAt ? BC.roomAt(ax, y, az) : null;
      if (r) {   // at the front of the room, beside the display - or as near there as the room allows
        var fx = r.front[0] + r.inn[0] * 1.25 + r.side[0] * 1.5, fz = r.front[1] + r.inn[1] * 1.25 + r.side[1] * 1.5;
        p = spotNear(fx, fz, y, ax, az, room, 4.5); ry = Math.atan2(r.inn[0], r.inn[1]);
      }
      if (!p) { p = spotNear(ax, az, y, ax, az, room, 6); if (p && r) ry = Math.atan2(r.x - p[0], r.z - p[2]); }
      if (!p) p = [ax, floorAt(ax, az, y + 0.3), az];
      take(p);
      NPCS.push({ id: s.id, kind: 'staff', staff: s, name: info.name, role: s.subj, look: info.look, x: p[0], y: p[1], z: p[2], ry: ry, ry0: ry, seed: Math.random() * 10, room: room || (r ? r.name : lab[4]) });
    });
    var hb = storyLook('hubbot'), hub = W.labels.filter(function (l) { return /ICT Hub/.test(l[4] || '') && l[2] < 1; })[0];
    if (hb && hub) { var hroom = BC.roomAt ? BC.roomAt(hub[0], hub[2], hub[1]) : null, hp = spotNear(hub[0] + 1.2, hub[1], hub[2], hub[0], hub[1], hroom, 6) || [hub[0], floorAt(hub[0], hub[1], hub[2] + 0.3), hub[1]]; take(hp);
      NPCS.push({ id: 'hubbot', kind: 'robot', name: hb.name, role: 'Central switch', look: hb.look, x: hp[0], y: hp[1], z: hp[2], ry: 0, ry0: 0, seed: 3, lines: hb.idle }); }
    var mrb = NPCS.filter(function (n) { return n.id === 'mrb'; })[0];
    if (mrb) { mrb.home = [mrb.x, mrb.y, mrb.z, mrb.ry]; mrb.recep = BUTLER0; }
  }
  // ---------------- pupils: robots in uniform in the classrooms, named from the CTF's pupil list (first name + initial) ----------------
  // (the Teacher tab publishes the names to a small public document - public/citizens - that the old Byte City read too; the game
  // reads it with one request, keeps a copy on the computer and shares that copy with the old game)
  var PUPILS = [], NAMES_KEY = 'bytecity-citizens-v1';
  var PUPIL_LINES = ['Have you found any data shards yet? They glow blue.', 'Glitch bots keep turning up in the halls - debug them before they spread!',
    'Mr Butler’s room is the place to start if you’re stuck.', 'I’m revising for the test - binary, then networks, then databases.',
    'Did you know every door in this building is on the network?', 'The view of the lough from upstairs is the best in the school.',
    'Strong passwords: long, random, and never the same twice.', 'I always lose my way between the science labs and the dining room.',
    'Our teacher says the Firewall Trials are out at the Boat Club, the Gates and the rugby pavilion.', 'Back up your work. Then back up the back-up.'];
  function pupilLook(i) {
    var O = BC.Char && BC.Char.OPTIONS, rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(9001 + i * 31);
    if (!O) return null;
    return { body: O.body[Math.floor(rnd() * O.body.length)].id, eyes: O.eyes[Math.floor(rnd() * O.eyes.length)].id, hat: ['none', 'none', 'none', 'quiff', 'bun', 'spikes', 'headphones'][Math.floor(rnd() * 7)], back: rnd() < 0.6 ? 'pack' : 'none', pattern: 'none',
      iris: O.irises[Math.floor(rnd() * O.irises.length)], c1: '#1d2b4f', c2: rnd() < 0.5 ? '#c0392b' : '#ffffff', c3: '#2d3436', scale: 0.82 + rnd() * 0.12 };
  }
  // ---------------- office staff: a member of staff at the desk in each office, seated, named by their post ----------------
  var OFFICE_LINES = ['Reports, reports, reports. Close the door on your way out, please.', 'If you have found a glitch bot, tell Mr Butler - not me!',
    'Lock your screen when you leave your desk: Windows key and L.', 'Every document in this office is backed up to the school network overnight.',
    'Never click a link in an email you were not expecting - phishing gets teachers too.', 'The data shards? I have not seen any in here. Try the corridors.'];
  function staffLook(i) {
    var O = BC.Char && BC.Char.OPTIONS, rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(4243 + i * 57);
    if (!O) return null;
    return { body: O.body[Math.floor(rnd() * O.body.length)].id, eyes: O.eyes[Math.floor(rnd() * O.eyes.length)].id, hat: ['none', 'none', 'quiff', 'bun', 'cap'][Math.floor(rnd() * 5)], back: 'none', pattern: rnd() < 0.5 ? 'stripes' : 'none',
      iris: O.irises[Math.floor(rnd() * O.irises.length)], c1: ['#34495e', '#6c5ce7', '#2d3436', '#8e44ad', '#16a085', '#7f8c8d'][Math.floor(rnd() * 6)], c2: '#dfe6e9', c3: '#2d3436', scale: 0.92 };
  }
  function post(room) {   // "Head of Science's Office" -> "Head of Science"; "PE Office" -> "PE teacher"
    var p = room.replace(/['’]s Office$/i, '').replace(/ Office$/i, '').trim();
    return /head|principal|bursar|senco|careers|pastoral|year|manager|nurse|deputy|vice/i.test(p) ? p : p + ' teacher';
  }
  function placeOffices() {
    (BC.__seats || []).forEach(function (q, i) {
      if (NPCS.some(function (n) { return n.kind === 'staff' && Math.abs(n.y - q.y) < 1 && Math.hypot(n.x - q.x, n.z - q.z) < 3; })) return;
      var look = staffLook(i); if (!look) return;
      NPCS.push({ id: 'off' + i, kind: 'office', name: post(q.room), role: q.room, look: look, x: q.x, y: q.y, z: q.z, ry: q.ry, ry0: q.ry, seed: 70 + i * 1.7, sit: true, room: q.room, lines: [OFFICE_LINES[i % OFFICE_LINES.length]] });
    });
  }
  function placePupils() {
    var rooms = (W.rooms || []).filter(function (r) { return r.front && /class|ict|art/.test(r.cls); }), n = 0, MAX = 48;
    rooms.forEach(function (r, ri) {
      var lab = labelFor(r.name, r.x, r.z, r.y), ax = lab ? lab[0] : r.x, az = lab ? lab[1] : r.z, y = lab ? lab[2] : r.y, room = BC.roomAt ? BC.roomAt(ax, y, az) : null;
      for (var k = 0; k < (ri % 3 === 0 ? 2 : 1) && n < MAX; k++) {
        // among the desks, towards the back half of the room, facing the front
        var bx = r.x - r.inn[0] * 0.0 + r.inn[0] * (1.0 + k * 1.3) + r.side[0] * (k ? -1.6 : 1.2), bz = r.z + r.inn[1] * (1.0 + k * 1.3) + r.side[1] * (k ? -1.6 : 1.2);
        var p = spotNear(bx, bz, y, ax, az, room, 3.5, 0.32); if (!p) continue; take(p);
        var ry = Math.atan2(-r.inn[0], -r.inn[1]), look = pupilLook(n); if (!look) return;
        PUPILS.push({ id: 'pup' + n, kind: 'pupil', name: 'Pupil', role: 'Pupil', look: look, x: p[0], y: p[1], z: p[2], ry: ry, ry0: ry, seed: 40 + n * 1.3, room: room || r.name, lines: [PUPIL_LINES[n % PUPIL_LINES.length]] });
        n++;
      }
    });
    PUPILS.forEach(function (p) { NPCS.push(p); });
    loadPupilNames();
  }
  function applyNames(list) {
    var names = shuffle((list || []).map(function (x) { return String(x).replace(/[<>&"]/g, '').trim().slice(0, 24); }).filter(Boolean));
    PUPILS.forEach(function (p, i) { if (names[i]) p.name = names[i]; });
  }
  function loadPupilNames() {
    var cached = null; try { cached = JSON.parse(localStorage.getItem(NAMES_KEY) || 'null'); } catch (e) { }
    if (cached && cached.n && cached.n.length) applyNames(cached.n);
    if (cached && cached.n && cached.n.length && Date.now() - cached.got < 6 * 3600000) return;   // (fresh enough: refreshed at most every 6 hours)
    setTimeout(function () {
      var url = 'https://firestore.googleapis.com/v1/projects/ergs-ctf/databases/(default)/documents/public/citizens?key=AIzaSyBJsg2mmHPhc2-U8IPkxczOaTcgjRAHGOU';
      fetch(url, { cache: 'no-store', credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        var v = j && j.fields && j.fields.n && j.fields.n.arrayValue && j.fields.n.arrayValue.values; if (!v || !v.length) return;
        var n = v.map(function (x) { return x.stringValue; }).filter(Boolean);
        try { localStorage.setItem(NAMES_KEY, JSON.stringify({ got: Date.now(), n: n })); } catch (e) { }
        applyNames(n);
      }).catch(function () { });
    }, 2500);
  }
  var GLITCH_LOOKS = ['drone', 'bot', 'rover', 'cube'];
  function placeBots() {
    var homes = [];
    // (in the big rooms - the halls, the dining room, the foyer, the hub and the library - not lost in the corridors)
    W.labels.forEach(function (l) { if (/Dining Room|Multi Purpose Hall|Foyer|Sports Hall|Stage|ICT Hub|Library/.test(l[4] || '')) homes.push([l[0], l[2], l[1], BC.roomAt ? BC.roomAt(l[0], l[2], l[1]) : null]); });
    [[-36, 2.0, -3], [122, null, 72], [-100, null, -470], [-80, null, -540], [-36, null, 205], [4, null, -585], [-120, null, -430], [60, null, -250]].forEach(function (h) { homes.push([h[0], h[1] == null ? W.groundAt(h[0], h[2]) : h[1], h[2], null]); });
    homes.forEach(function (h, i) {
      var p = h[3] ? (spotNear(h[0], h[2], h[1], h[0], h[2], h[3], 6, 0.6) || [h[0], floorAt(h[0], h[2], h[1] + 0.3), h[2]]) : [h[0], floorAt(h[0], h[2], h[1]), h[2]]; take(p);
      BOTS.push({ i: i, hx: p[0], hz: p[2], hy: p[1], x: p[0], y: p[1], z: p[2], ry: 0, tx: p[0], tz: p[2], seed: i * 1.7, hp: 3, dead: 0, room: h[3],
        look: { body: GLITCH_LOOKS[i % 4], eyes: 'visor', hat: i % 3 ? 'antenna' : 'none', back: 'none', pattern: 'belly', c1: '#2b0f1e', c2: '#ff3b5c', c3: '#ff9f1a', iris: '#ff3b5c', scale: 0.85 } });
    });
  }
  function placeShards() {
    var pts = [];
    (W.rooms || []).forEach(function (r, i) { if (/class|ict|art/.test(r.cls) && i % 2 === 0) pts.push([r.x, r.y, r.z]); });
    W.labels.forEach(function (l) { if (/Dining Room|Sports Hall|Stage|Fitness|Library|Staff Room|Foyer/.test(l[4] || '')) pts.push([l[0], l[2], l[1]]); });
    var S = BC.ESTATE_SITES || {};
    [[-34, null, -1], [-20, null, 30], [128, null, 62], [146, null, 96], [-27, null, 211], [-60, null, -610], [-111, null, -523], [-113, null, -443], [-60, null, -396], [12, null, -598], [60, null, -240], [-10, null, 80]].forEach(function (p) { pts.push([p[0], W.groundAt(p[0], p[2]), p[2]]); });
    pts.forEach(function (p, i) { var y = floorAt(p[0], p[2], p[1]); SHARDS.push({ i: i, x: p[0], y: y + 1.1, z: p[2], t: 0 }); });
  }
  function placeRelays() {   // data relays: once found, fast travel between them from the journal
    [['court', 'Visitor entrance', -33.5, -1.5], ['boat', 'Boat Club', 136, 66], ['gates', 'Portora Gates', -36, 204], ['field', 'Main sports field', 66, -205], ['rugby', 'Rugby pavilions', -70, -372], ['castle', 'Portora Castle', 0, 0]].forEach(function (r) {
      var x = r[2], z = r[3]; if (r[0] === 'castle') { var S = BC.ESTATE_SITES && BC.ESTATE_SITES.castle; if (!S) return; x = S.x - 4; z = S.z + 17; }
      RELAYS.push({ id: r[0], name: r[1], x: x, z: z, y: floorAt(x, z, W.groundAt(x, z) + 2) });
    });
  }
  function travel(id) {
    var r = RELAYS.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    me.x = r.x + 1.6; me.z = r.z + 1.6; me.y = r.y + 0.05; me.vy = 0; me.yaw = Math.atan2(1.6, 1.6); save(); toast('⚡ Fast travel · <b>' + esc(r.name) + '</b>');
  }
  function placeTrials() {
    TRIALS.push(
      { id: 'boat', name: 'The Boat Club', x: 131, z: 72, hint: 'Go down to the Enniskillen Royal Boat Club on the river bank below the school.' },
      { id: 'gates', name: 'The Portora Gates', x: -31.5, z: 211, hint: 'Walk down the drive to the Portora Gates.' },
      { id: 'rugby', name: 'The Rugby Pavilion', x: -66, z: -386, hint: 'Head west to the rugby pitches and their pavilions.' }
    );
    TRIALS.forEach(function (t) { t.y = W.groundAt(t.x, t.z); });
  }

  // ---------------- Portora Castle: scaffolding up to the boss arena (game only) ----------------
  var PLAT = [[-6, 8.5, 0.7], [-6, 6, 1.4], [-3.6, 4.6, 2.1], [-1, 5.8, 2.8], [1.5, 7.4, 3.5], [4, 6, 4.2], [6, 3.8, 4.9], [6, 1.2, 5.6], [3.8, -0.4, 6.3], [1.2, 0.8, 7.0], [-1.4, -0.4, 7.7], [-3.9, 0.9, 8.4], [-6.2, -0.6, 9.1], [-6.2, -3.1, 9.8], [-3.6, -3.25, 10.5]];
  var DECK = 11.2;
  function buildCastle() {
    var S = BC.ESTATE_SITES && BC.ESTATE_SITES.castle; if (!S) return;
    var gy = W.groundAt(S.x, S.z), B = new BC.Builder(), BOX = BC.P.box(), CYL = BC.P.cyl(8), hex = BC.hex, MT = BC.MAT;
    var STEEL = hex('#9aa3ab'), BOARD = hex('#9c7b4f'), TOE = hex('#c8a03a'), RAIL = hex('#d9dde0');
    CASTLE = { x: S.x, z: S.z, y: gy };
    function bx(x, y, z, w, h, d, col, mat) { B.add(BOX, M4.trs(S.x + x, gy + y, S.z + z, 0, w, h, d), col, mat); }
    function tube(x, z, y0, y1) { B.add(CYL, M4.trs(S.x + x, gy + (y0 + y1) / 2, S.z + z, 0, 0.06, y1 - y0, 0.06), STEEL, MT.metal); }
    function col(x, z, hw, hd, y0, y1, kind) { var c = W.cols.add(S.x + x, S.z + z, hw, hd, 0, gy + y0, gy + y1, kind); c.game = true; return c; }
    PLAT.forEach(function (p, i) {
      var S2 = 1.9, H2 = S2 / 2;   // (boards 1.9 m square: a forgiving landing)
      bx(p[0], p[2] - 0.04, p[1], S2, 0.08, S2, BOARD, MT.wood); col(p[0], p[1], H2, H2, p[2] - 0.1, p[2], 3);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (o) { tube(p[0] + o[0] * (H2 - 0.05), p[1] + o[1] * (H2 - 0.05), 0, p[2]); });
      bx(p[0], p[2] - 0.2, p[1] - H2 + 0.02, S2, 0.06, 0.06, STEEL, MT.metal); bx(p[0], p[2] - 0.2, p[1] + H2 - 0.02, S2, 0.06, 0.06, STEEL, MT.metal);
      bx(p[0] - H2 + 0.02, p[2] - 0.2, p[1], 0.06, 0.06, S2, STEEL, MT.metal); bx(p[0] + H2 - 0.02, p[2] - 0.2, p[1], 0.06, 0.06, S2, STEEL, MT.metal);
      bx(p[0], p[2] + 0.02, p[1], S2 - 0.4, 0.005, 0.12, TOE, MT.paint);   // a yellow line: the way on
      for (var h = 2; h < p[2] - 0.3; h += 2) { bx(p[0], h, p[1] - H2 + 0.05, S2 - 0.1, 0.05, 0.05, STEEL, MT.metal); bx(p[0] - H2 + 0.05, h, p[1], 0.05, 0.05, S2 - 0.1, STEEL, MT.metal); }
    });
    // the arena: a boarded deck across the tops of the ruined house's walls, railed, open where the scaffold arrives
    var X0 = -9.4, X1 = 9.4, Z0 = -12.0, Z1 = -4.4;
    bx((X0 + X1) / 2, DECK - 0.1, (Z0 + Z1) / 2, X1 - X0, 0.2, Z1 - Z0, BOARD, MT.wood); col((X0 + X1) / 2, (Z0 + Z1) / 2, (X1 - X0) / 2, (Z1 - Z0) / 2, DECK - 0.2, DECK, 3);
    for (var k = 0; k < 9; k++) bx(X0 + (k + 0.5) * (X1 - X0) / 9, DECK - 0.22, (Z0 + Z1) / 2, 0.12, 0.25, Z1 - Z0, STEEL, MT.metal);
    function rail(x0, z0, x1, z1) { var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = Math.max(0.06, Math.abs(x1 - x0)), d = Math.max(0.06, Math.abs(z1 - z0));
      bx(cx, DECK + 1.05, cz, w, 0.06, d, RAIL, MT.metal); bx(cx, DECK + 0.55, cz, w, 0.05, d, RAIL, MT.metal); col(cx, cz, w / 2 + 0.05, d / 2 + 0.05, DECK, DECK + 1.1, 8);
      var n = Math.max(1, Math.round(Math.max(w, d) / 2)); for (var i = 0; i <= n; i++) tube(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, DECK, DECK + 1.1); }
    rail(X0, Z0, X1, Z0); rail(X0, Z0, X0, Z1); rail(X1, Z0, X1, Z1); rail(X0, Z1, -4.6, Z1); rail(-2.4, Z1, X1, Z1);
    // a flag of THE GLITCH, and floodlights on the arena
    tube(X1 - 0.4, Z0 + 0.4, DECK, DECK + 5); bx(X1 - 1.3, DECK + 4.4, Z0 + 0.4, 1.8, 1.0, 0.03, hex('#ff2d55'), MT.paint);
    SCAF = R.upload(B);
    BOSS = { x: S.x + 6, y: gy + DECK, z: S.z + -8.2, ry: -Math.PI / 2, hp: 8, max: 8, seed: 1,
      look: { body: 'mech', eyes: 'visor', hat: 'antenna', back: 'cape', pattern: 'belly', c1: '#1a0b14', c2: '#ff2d55', c3: '#ffcc00', iris: '#ff2d55', scale: 2.4 } };
  }

  // ---------------- quests ----------------
  var MAIN = [
    { title: 'Welcome to ERGS', steps: [{ k: 'talk', npc: 'mrb', hint: 'Find Mr Butler at reception, just inside the visitor entrance.' }] },
    { title: 'Assignments', steps: [{ k: 'assign', n: 2, hint: 'Teachers marked with a yellow diamond have an assignment for you. Complete two.' }] },
    { title: 'Scattered Data', steps: [{ k: 'shards', n: 6, hint: 'The Glitch has scattered ADA’s data. Collect 6 glowing data shards around the school and grounds.' }] },
    { title: 'Debug the Corridors', steps: [{ k: 'bots', n: 3, hint: 'Glitch bots are scrambling the school. Get close to one and press E to debug it. Debug 3.' }] },
    { title: 'The Firewall Trials', steps: [{ k: 'trial', id: 'boat' }, { k: 'trial', id: 'gates' }, { k: 'trial', id: 'rugby' }] },
    { title: 'Portora Castle', steps: [{ k: 'reach', hint: 'The Glitch’s signal is coming from Portora Castle, by the water below the hill. Go there.' }, { k: 'boss', hint: 'Climb the scaffolding inside the castle to the top and defeat THE GLITCH.' }] },
    { title: 'System Restored', steps: [{ k: 'talk', npc: 'mrb', hint: 'Report back to Mr Butler in his ICT Classroom (Level 01).' }] }
  ];
  function curStep() { if (!G || G.main >= MAIN.length) return null; return MAIN[G.main].steps[G.step]; }
  function nAssign() { return Object.keys(G.assign).length; }
  function stepDone(s) {
    if (!s) return false;
    if (s.k === 'assign') return nAssign() >= s.n;
    if (s.k === 'shards') return G.shardN >= s.n;
    if (s.k === 'bots') return G.botN >= s.n;
    if (s.k === 'trial') return !!G.trials[s.id];
    if (s.k === 'reach') return CASTLE && Math.hypot(me.x - CASTLE.x, me.z - CASTLE.z) < 24;
    if (s.k === 'boss') return G.boss;
    return !!s._done;
  }
  function advance() {
    var moved = false;
    while (G && G.main < MAIN.length && stepDone(curStep())) {
      G.step++; moved = true;
      if (G.step >= MAIN[G.main].steps.length) { var q = MAIN[G.main]; G.main++; G.step = 0; reward(80, 50); banner('Quest complete: ' + q.title, '+80 XP · +50 bits'); if (G.main < MAIN.length) setTimeout(function () { banner('New quest: ' + MAIN[G.main].title, esc(hintOf(curStep()))); }, 1800); }
    }
    if (moved) save();
  }
  function hintOf(s) {
    if (!s) return G && G.done ? 'Free roam: finish the assignments, shards and spec topics in your journal.' : '';
    if (s.k === 'trial') { var t = TRIALS.filter(function (x) { return x.id === s.id; })[0]; return 'Firewall Trial: ' + t.name + '. ' + t.hint; }
    if (s.k === 'assign') return s.hint + ' (' + nAssign() + '/' + s.n + ')';
    if (s.k === 'shards') return s.hint + ' (' + Math.min(G.shardN, s.n) + '/' + s.n + ')';
    if (s.k === 'bots') return s.hint + ' (' + Math.min(G.botN, s.n) + '/' + s.n + ')';
    return s.hint;
  }
  function target() {   // where the tracked step is: [x, y, z]
    var s = curStep(); if (!s) return null;
    function near(list) { var b = null, bd = 1e9; list.forEach(function (o) { var d = Math.hypot(o.x - me.x, o.z - me.z) + Math.abs(o.y - me.y) * 3; if (d < bd) { bd = d; b = o; } }); return b ? [b.x, b.y, b.z] : null; }
    if (s.k === 'talk') { var n = npc(s.npc); return n ? [n.x, n.y, n.z] : null; }
    if (s.k === 'assign') return near(NPCS.filter(function (n) { return n.kind === 'staff' && !G.assign[n.id]; }));
    if (s.k === 'shards') return near(SHARDS.filter(function (o) { return !G.shards[o.i]; }));
    if (s.k === 'bots') return near(BOTS.filter(function (o) { return !o.dead; }));
    if (s.k === 'trial') { var t = TRIALS.filter(function (x) { return x.id === s.id; })[0]; return [t.x, t.y, t.z]; }
    if (s.k === 'reach' || s.k === 'boss') return CASTLE ? (s.k === 'boss' && Math.hypot(me.x - CASTLE.x, me.z - CASTLE.z) < 20 ? [BOSS.x, BOSS.y, BOSS.z] : [CASTLE.x, CASTLE.y, CASTLE.z]) : null;
    return null;
  }
  function npc(id) { return NPCS.filter(function (n) { return n.id === id; })[0]; }

  // ---------------- interactions ----------------
  async function talkTo(n) {
    n.talking = true; var who = { name: n.name, role: n.role };
    try {
      if (n.id === 'mrb' && G.main === 0) return await intro(n);
      if (n.id === 'mrb' && G.main === 6) return await ending(n);
      if (n.kind === 'robot' || n.kind === 'pupil' || n.kind === 'office') { await say(who, [n.lines[Math.floor(Math.random() * n.lines.length)] || 'BEEP.']); return; }
      var s = n.staff, lines = s.talk.concat(u4() && s.u4 ? s.u4 : []);
      if (G.main >= 1 && !G.assign[n.id]) {
        var topic = s.topics[G.level], tn = bank().topics[topic];
        await say(who, [lines[0], lines[1] || lines[0]]);
        var c = await talkBox(who, 'I have an assignment for you: <b>' + esc(tn) + '</b>. Three questions - get two right and I’ll sign it off.', ['Start the assignment', 'Not now']);
        if (c !== 0) return;
        var r = await quiz('Assignment · ' + s.subj, 3, topic, 2);
        if (r.pass) { G.assign[n.id] = true; reward(40, 20); await say(who, ['Signed off - ' + r.right + ' out of 3. Well done!']); banner('Assignment complete', esc(n.name) + ' · ' + esc(tn) + ' · +40 XP'); }
        else await say(who, [r.right + ' out of 3. Have another look at ' + tn + ' and come back to me.']);
        advance(); return;
      }
      var line = lines[Math.floor(Math.random() * lines.length)];
      var c2 = await talkBox(who, esc(line), ['Ask me a revision question', 'Bye']);
      if (c2 === 0) { var ok = await card(pick(s.topics[G.level]), { title: 'Quick question · ' + s.subj }); if (ok) reward(8, 2); }
    } finally { n.talking = false; save(); }
  }
  async function intro(n) {
    var who = { name: n.name, role: 'Digital Technology · Head of Department' }, B = bank();
    await say(who, [
      'There you are! Welcome to the new Enniskillen Royal Grammar School. I’m Mr Butler, Head of Digital Technology.',
      'This whole building is run by our AI, ADA: the doors, the heating, the interactive displays, even the bells. She keeps a digital twin of every room - we call it Byte City.',
      'Three days ago a hacking crew called NullSec slipped a worm into ADA. Since then something calling itself THE GLITCH has been scrambling the school.',
      'Glitch bots in the corridors. ADA’s data scattered across the grounds. And the signal is coming from Portora Castle, down by the water.',
      'You’re working at ' + B.long + ' (' + B.spec + '). Every question, assignment and trial you meet comes from that course.',
      'First, a quick systems check: three questions, get two right.'
    ]);
    for (;;) {
      var r = await quiz('Systems check', 3, null, 2);
      if (r.pass) break;
      await say(who, [r.right + ' out of 3 - not quite. Let’s run it again.']);
    }
    await say(who, ['Systems check passed. Now - the staff need your help. Teachers with a yellow diamond above them have assignments.', 'I’ll be in my ICT Classroom on Level 01. Press J any time for your journal - it tracks your quests and your progress through the specification.']);
    var h = n.home; n.x = h[0]; n.y = h[1]; n.z = h[2]; n.ry = n.ry0 = h[3];
    MAIN[0].steps[0]._done = true; advance();
  }
  async function ending(n) {
    var who = { name: n.name, role: n.role };
    await say(who, ['ADA is back online - I can hear the bells ringing on time again! You did it.', 'NullSec’s worm is gone and THE GLITCH has been wiped. ADA has asked me to make you an honorary Network Administrator.', 'The school is yours to explore. Keep going with the assignments and the spec topics in your journal - the course doesn’t revise itself.']);
    MAIN[6].steps[0]._done = true; G.done = true; reward(150, 100); advance(); banner('THE GLITCH PROTOCOL · COMPLETE', 'Thanks for playing · ' + esc(bank().long));
  }
  async function duel(b) {
    b.fight = true; var who = { name: 'Glitch bot', role: 'Corrupted by THE GLITCH' };
    await talkBox(who, '<i>KZZT. ' + esc(['UNAUTHORISED USER DETECTED.', 'SCRAMBLING… SCRAMBLING…', 'YOU CANNOT PATCH ME.', 'ERROR ERROR ERROR.'][b.i % 4]) + '</i><br>Answer correctly to debug it. Wrong answers damage your integrity.', ['Debug it']);
    while (b.hp > 0 && G.integ > 0) {
      var ok = await card(pick(null), { title: 'Debugging a glitch bot', bars: bars(b.hp, 3, 'Bot') });
      if (ok) { b.hp--; } else { G.integ = Math.max(0, G.integ - 20); }
    }
    b.fight = false;
    if (b.hp <= 0) { b.dead = T; b.hp = 3; G.botN++; reward(25, 10); toast('🤖 Glitch bot debugged! <b>+25 XP</b> · +10 bits'); advance(); }
    else crash();
    save();
  }
  function bars(hp, max, who) { return '<div>' + who + '<div class="gh-bar hp"><i style="width:' + (hp / max * 100) + '%"></i></div></div><div>Your integrity<div class="gh-bar"><i style="width:' + G.integ + '%"></i></div></div>'; }
  async function trial(t) {
    var who = { name: 'Firewall pylon', role: t.name };
    var c = await talkBox(who, '<b>Firewall Trial: ' + esc(t.name) + '</b><br>Five questions from across ' + esc(bank().long) + '. Get four right to break this part of the firewall.', ['Begin the trial', 'Not yet']);
    if (c !== 0) return;
    var r = await quiz('Firewall Trial · ' + t.name, 5, null, 4);
    if (r.pass) { G.trials[t.id] = true; reward(60, 40); banner('Trial passed: ' + t.name, r.right + '/5 · +60 XP'); advance(); }
    else toast('🔥 ' + r.right + '/5 - the firewall holds. Try the trial again.');
  }
  var bossBusy = false;
  async function bossFight() {
    if (bossBusy || G.boss) return; bossBusy = true;
    var who = { name: 'THE GLITCH', role: '???' };
    await say(who, ['S̷o̴ ̶y̵o̷u̴ ̸c̵l̶i̵m̶b̸e̷d̴ ̷u̷p̸ ̶h̴e̵r̴e̷,̶ ̵C̵a̷d̷e̷t̸.', 'I̸ ̷a̶m̴ ̶e̶v̵e̴r̸y̷ ̷b̶u̶g̶ ̷y̸o̵u̵ ̷n̷e̶v̸e̴r̷ ̶f̴i̸x̷e̶d̴.̷ ̵Y̶o̴u̴ ̵c̴a̴n̸n̵o̵t̵ ̴p̵a̴t̵c̶h̴ ̵m̵e̵.', 'Answer fast. Each correct answer strips away part of THE GLITCH. You have 25 seconds a question.']);
    while (BOSS.hp > 0 && G.integ > 0) {
      var ok = await card(pick(null), { title: 'THE GLITCH', bars: bars(BOSS.hp, BOSS.max, 'THE GLITCH'), timer: 25 });
      if (ok) { BOSS.hp--; if (BOSS.hp === 5) toast('⚡ THE GLITCH: <i>R̸E̷R̷O̶U̵T̷I̷N̴G̸…</i>'); if (BOSS.hp === 2) toast('⚡ THE GLITCH is breaking up!'); }
      else G.integ = Math.max(0, G.integ - 20);
    }
    if (BOSS.hp <= 0) {
      G.boss = true; reward(200, 150);
      await say({ name: 'ADA', role: 'The school’s AI (restored)' }, ['…Rebooting. Backup restored. Hello, Cadet. Thank you.', 'THE GLITCH has been removed and NullSec’s worm is quarantined. Every system in the school is back under control.', 'Mr Butler will want to hear about this.']);
      advance();
    } else { BOSS.hp = Math.max(BOSS.hp, Math.ceil(BOSS.max / 2)); crash(); }
    bossBusy = false; save();
  }
  function crash() {
    UI.crash.hidden = false; busy++;
    setTimeout(function () {
      UI.crash.hidden = true; busy--; G.integ = 100;
      var c = CASTLE && Math.hypot(me.x - CASTLE.x, me.z - CASTLE.z) < 40;
      if (c) { me.x = CASTLE.x - 6; me.z = CASTLE.z + 10.5; me.y = CASTLE.y; } else { me.x = SPAWN[0]; me.y = SPAWN[1]; me.z = SPAWN[2]; }
      me.vy = 0; save();
    }, 1600);
  }

  // what's in reach for E
  function nearest() {
    var best = null, bd = 1e9, HY = me.fly ? 3.5 : 0;   // (in the drone, a little more reach up and down)
    NPCS.forEach(function (n) { var d = Math.hypot(n.x - me.x, n.z - me.z); if (d < 3.4 && Math.abs(n.y - me.y) < 1.5 + HY && d < bd) { bd = d; best = { k: 'npc', o: n, label: 'Talk to ' + n.name }; } });
    BOTS.forEach(function (b) { if (b.dead) return; var d = Math.hypot(b.x - me.x, b.z - me.z); if (d < 3.6 && Math.abs(b.y - me.y) < 1.8 + HY && d < bd) { bd = d; best = { k: 'bot', o: b, label: 'Debug the glitch bot' }; } });
    if (G.main >= 1) TRIALS.forEach(function (t) { if (G.trials[t.id]) return; var d = Math.hypot(t.x - me.x, t.z - me.z); if (d < 3.2 && d < bd) { bd = d; best = { k: 'trial', o: t, label: 'Firewall Trial: ' + t.name }; } });
    if (BC.partitionNear) { var pn = BC.partitionNear(me); if (pn) { var dp = Math.hypot(pn.o.btn[0] - me.x, pn.o.btn[1] - me.z); if (dp < bd) { bd = dp; best = pn; } } }
    ((W.doors && W.doors.list) || []).forEach(function (d) { if (!d.store) return; var dd = Math.hypot(d.x - me.x, d.z - me.z); if (dd < 1.9 + (HY ? 1 : 0) && Math.abs(d.y - me.y) < 1.4 + HY && dd < bd) { bd = dd; best = { k: 'store', o: d, label: 'Search the ' + d.store.name.replace(/\s+/g, ' ') }; } });
    if (BOSS && !G.boss && G.main >= 5 && Math.hypot(BOSS.x - me.x, BOSS.z - me.z) < 11 && me.y > BOSS.y - 0.6) best = { k: 'boss', o: BOSS, label: 'Face THE GLITCH' };
    return best;
  }
  function interact() {
    if (!gameOn || BC.uiBusy()) return; var n = nearest(); if (!n) return;
    if (me.fly && n.k === 'bot') { BC.replica.setFly(false); }   // (a glitch bot is debugged on foot: you land beside it)
    if (n.k === 'npc') talkTo(n.o); else if (n.k === 'bot') duel(n.o); else if (n.k === 'trial') trial(n.o); else if (n.k === 'boss') bossFight(); else if (n.k === 'store') searchStore(n.o); else if (n.k === 'partition') BC.togglePartition(n.o);
  }
  // a store's shut door: knock and look through the gap once for a find (+5 XP, +2 bits); after that it is just a store
  var FINDS = ['a box of whiteboard markers', 'a spare USB stick', 'a coil of network cable', 'a roll of gaffer tape', 'a crate of old keyboards', 'a stack of exam paper', 'a lost PE bag', 'a box of batteries', 'a spare mouse', 'a bundle of HDMI leads'];
  function searchStore(d) {
    var key = Math.round(d.x * 10) + ',' + Math.round(d.z * 10) + ',' + Math.round(d.y * 10); G.stores = G.stores || {};
    if (G.stores[key]) { toast('📦 ' + esc(d.store.name) + ' - already searched. Nothing else in here.'); return; }
    G.stores[key] = 1; reward(5, 2); save();
    var f = FINDS[Math.abs(Math.round(d.x * 7 + d.z * 13)) % FINDS.length];
    toast('📦 ' + esc(d.store.name) + ': you found ' + f + '! <b>+5 XP</b> · +2 bits (' + Object.keys(G.stores).length + ' stores searched)');
  }

  // ---------------- journal ----------------
  function journal(tab) {
    if (!G) return; tab = tab || 'quests'; busy++; UI.jn.hidden = false;
    var B = bank(), h = '<div class="jn"><h2>📜 Journal</h2><small style="color:#9fb3c8">' + esc(B.long) + ' · ' + esc(B.spec) + ' · Level ' + lvl() + ' · ' + G.xp + ' XP</small>' +
      '<div class="tabs"><button data-t="quests" class="' + (tab === 'quests' ? 'on' : '') + '">Quests</button><button data-t="spec" class="' + (tab === 'spec' ? 'on' : '') + '">Specification</button><button data-t="notes" class="' + (tab === 'notes' ? 'on' : '') + '">Notes</button><button data-t="travel" class="' + (tab === 'travel' ? 'on' : '') + '">⚡ Travel</button><button data-t="x" style="margin-left:auto">Close ✕</button></div>';
    if (tab === 'quests') {
      h += '<h3>Main quest · The Glitch Protocol</h3><ul>' + MAIN.map(function (q, i) { return '<li class="' + (i < G.main ? 'done' : '') + '">' + (i < G.main ? '✅ ' : i === G.main ? '▶ ' : '🔒 ') + '<b>' + esc(q.title) + '</b>' + (i === G.main ? '<small>' + esc(hintOf(curStep())) + '</small>' : '') + '</li>'; }).join('') + '</ul>';
      h += '<h3>Assignments (' + nAssign() + '/' + NPCS.filter(function (n) { return n.kind === 'staff'; }).length + ')</h3><ul>' + NPCS.filter(function (n) { return n.kind === 'staff'; }).map(function (n) {
        return '<li class="' + (G.assign[n.id] ? 'done' : '') + '">' + (G.assign[n.id] ? '✅ ' : '📘 ') + '<b>' + esc(n.name) + '</b> · ' + esc(n.staff.subj) + '<small>' + esc(B.topics[n.staff.topics[G.level]]) + (n.room ? ' · ' + esc(n.room.replace(/\s+/g, ' ').slice(0, 28)) : '') + (n.y > 2 ? ' · Level 01' : n.y < -2 ? ' · Level B1' : ' · Level 00') + '</small></li>'; }).join('') + '</ul>';
      h += '<h3>Firewall Trials</h3><ul>' + TRIALS.map(function (t) { return '<li class="' + (G.trials[t.id] ? 'done' : '') + '">' + (G.trials[t.id] ? '✅ ' : '🔥 ') + esc(t.name) + '</li>'; }).join('') + '</ul>';
      h += '<h3>Collections</h3><ul><li>🔷 Data shards: ' + G.shardN + ' / ' + SHARDS.length + '</li><li>🤖 Glitch bots debugged: ' + G.botN + '</li></ul>';
    } else if (tab === 'spec') {
      h += '<h3>' + esc(B.spec) + '</h3><p style="color:#9fb3c8;font-size:13px;margin:0 0 6px">Every answer you give is recorded against its topic. Aim for a green bar on each.</p>';
      B.topics.forEach(function (t, i) { var r = G.topics[G.level + ':' + i] || [0, 0], p = r[1] ? r[0] / r[1] : 0;
        h += '<div class="sp"><span>' + esc(t) + '</span><div class="gh-bar"><i style="width:' + (p * 100) + '%;background:' + (p >= 0.7 ? '#39ff9e' : p >= 0.4 ? '#ffd166' : '#ff6b81') + '"></i></div><small>' + r[0] + '/' + r[1] + '</small></div>'; });
    } else if (tab === 'travel') {
      G.relays = G.relays || { court: true };
      h += '<h3>Fast travel</h3><p style="color:#9fb3c8;font-size:13px;margin:0 0 8px">Data relays you have found. Walk near a relay to add it.</p><ul>' + RELAYS.map(function (r) { var ok = G.relays[r.id];
        return '<li class="' + (ok ? '' : 'done') + '" style="display:flex;justify-content:space-between;align-items:center">' + (ok ? '📡 ' : '❔ ') + esc(ok ? r.name : 'Not found yet') + (ok ? '<button data-go="' + r.id + '" style="background:#2e7d5b">Go ▸</button>' : '') + '</li>'; }).join('') + '</ul>';
    } else {
      h += '<h3>Revision notes from data shards</h3>' + (G.notes.length ? '<ul>' + G.notes.map(function (n) { return '<li><small>' + esc(B.topics[n[0]] || '') + '</small>' + esc(n[1]) + '</li>'; }).join('') + '</ul>' : '<p style="color:#9fb3c8">Collect data shards to unlock revision notes.</p>');
    }
    UI.jn.innerHTML = h + '</div>';
    UI.jn.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { var t = b.getAttribute('data-t'); UI.jn.hidden = true; busy--; if (t !== 'x') journal(t); }; });
    UI.jn.querySelectorAll('button[data-go]').forEach(function (b) { b.onclick = function () { UI.jn.hidden = true; busy--; travel(b.getAttribute('data-go')); }; });
  }

  // ---------------- title ----------------
  var selLevel = 'y11';
  function showTitle() {
    titleOpen = true; UI.title.hidden = false; var sv = load(); if (sv) selLevel = sv.level;
    UI.title.innerHTML = '<div class="gt-in"><small>Byte City · Enniskillen Royal Grammar School</small><h1>THE GLITCH PROTOCOL</h1>' +
      '<p>Explore the new school and its grounds, take on assignments from your teachers, debug the glitch bots, pass the Firewall Trials and climb Portora Castle to restore ADA.</p>' +
      '<div class="gt-lv">' + L.levels.map(function (k) { return '<button data-l="' + k + '" class="' + (k === selLevel ? 'on' : '') + '"><b>' + L[k].name + '</b><span>' + esc(L[k].spec) + '</span></button>'; }).join('') + '</div>' +
      '<div class="gt-go">' + (started ? '<button class="pri" id="gtRes">▶ Resume</button>' : '') + (sv && !started ? '<button class="pri" id="gtCont">▶ Continue · ' + esc(L[sv.level].name) + ' · Level ' + (Math.floor(Math.sqrt(sv.xp / 60)) + 1) + '</button>' : '') +
      '<button class="' + (sv || started ? 'sec' : 'pri') + '" id="gtNew">' + (sv || started ? '↺ New game at ' : '▶ Play at ') + '<span id="gtLv">' + L[selLevel].name + '</span></button>' +
      '<button class="sec" id="gtTour">🚁 Drone tour only - no NPCs or tasks</button></div>' +
      '<p style="font-size:12px;color:#9fb3c8;margin-top:14px">WASD / arrows to move · drag to look · Shift to run · Space to jump · E to talk or interact · J journal · V first / third person · F drone</p><p style="font-size:12px;margin:0"><a style="color:#9fb3c8" href="../game/classic.html">The original Byte City</a> · <a style="color:#9fb3c8" href="../index.html">Mr B’s CTF</a></p></div>';
    UI.title.querySelectorAll('.gt-lv button').forEach(function (b) { b.onclick = function () { selLevel = b.getAttribute('data-l'); UI.title.querySelectorAll('.gt-lv button').forEach(function (x) { x.classList.toggle('on', x === b); }); $('gtLv').textContent = L[selLevel].name; armed = false; }; });
    var armed = false;
    $('gtNew').onclick = function () { if ((sv || started) && !armed) { armed = true; this.innerHTML = 'Start over at ' + L[selLevel].name + '? Tap again'; return; } begin(fresh(selLevel)); };
    if ($('gtCont')) $('gtCont').onclick = function () { begin(sv); };
    if ($('gtRes')) $('gtRes').onclick = function () { closeTitle(); };
    $('gtTour').onclick = function () { closeTitle(); if (started) { save(); } started = false; setGame(false); RP.setFly(true); toast('🚁 Drone tour: fly anywhere. NPCs, tasks and scaffolding are switched off. <b>🎮 Menu</b> to play.'); };
  }
  function closeTitle() { titleOpen = false; UI.title.hidden = true; }
  function setGame(on) { gameOn = on; BC.gameOn = on; BC.jumpV = on ? 4.8 : 4.2; BC.speedMul = on ? 1.2 : 1; document.body.classList.toggle('game', on); UI.hud.hidden = !on; UI.arrow.hidden = !on; UI.mark.hidden = true; if (!on) { UI.prompt.hidden = true; UI.labels.innerHTML = ''; } }
  function begin(save0) {
    G = save0; closeTitle(); started = true;
    if (G.main > 0) { var mb = npc('mrb'); if (mb && mb.home) { mb.x = mb.home[0]; mb.y = mb.home[1]; mb.z = mb.home[2]; mb.ry = mb.ry0 = mb.home[3]; } }
    BOSS && (BOSS.hp = BOSS.max);
    SHARDS.forEach(function (s) { s.t = s.i % bank().topics.length; });
    if (G.pos) { me.x = G.pos[0]; me.y = G.pos[1]; me.z = G.pos[2]; me.yaw = G.pos[3]; } else { me.x = SPAWN[0]; me.y = SPAWN[1]; me.z = SPAWN[2]; me.yaw = SPAWN[3]; }
    me.pitch = 0.05; me.vy = 0; setGame(true); RP.setFly(false);
    if (G.main === 0 && G.xp === 0) setTimeout(function () { banner('The Glitch Protocol · ' + bank().long, 'Find Mr Butler at reception, inside the visitor entrance'); }, 400);
    save();
  }

  // ---------------- per frame ----------------
  var hudT = 0, saveT = 0, labelPool = [];
  function update(m, dt, t) {
    T = t; if (!started) return;
    if (gameOn) {
      if (!BC.uiBusy()) G.integ = Math.min(100, G.integ + dt * 3);
      // data shards
      SHARDS.forEach(function (s) { if (G.shards[s.i]) return; if (Math.hypot(s.x - me.x, s.z - me.z) < 1.3 && Math.abs(s.y - (me.y + 1)) < 1.6) {
        G.shards[s.i] = true; G.shardN++; reward(15, 5); var q = bank().qs.filter(function (x) { return x[5] === s.t; }), note = q.length ? q[(G.shardN * 7) % q.length][6] : '';
        if (note) G.notes.unshift([s.t, note]); toast('🔷 Data shard recovered · <b>' + esc(bank().topics[s.t]) + '</b><br>' + esc(note)); advance(); save(); } });
      RELAYS.forEach(function (r) { if (G.relays && !G.relays[r.id] && Math.hypot(r.x - me.x, r.z - me.z) < 9) { G.relays[r.id] = true; toast('📡 Data relay found: <b>' + esc(r.name) + '</b>. Fast travel here from your journal (J).', 5000); save(); } });
      // glitch bots wander near home, face you when close; come back after a while
      BOTS.forEach(function (b) {
        if (b.dead) { if (T - b.dead > 150) b.dead = 0; return; }
        var d = Math.hypot(b.x - me.x, b.z - me.z);
        if (b.fight || (d < 6 && Math.abs(b.y - me.y) < 2)) { b.ry = Math.atan2(me.x - b.x, me.z - b.z); b.walk = 0; return; }
        var dx = b.tx - b.x, dz = b.tz - b.z, L2 = Math.hypot(dx, dz);
        if (L2 < 0.3 || (b.stuck || 0) > 1) { var a = Math.random() * 6.283, r = 1 + Math.random() * 4.5, tx = b.hx + Math.sin(a) * r, tz = b.hz + Math.cos(a) * r;
          if (b.room && BC.roomAt && BC.roomAt(tx, b.hy, tz) !== b.room) { b.stuck = 0; return; }   // (each keeps to its own room)
          b.tx = tx; b.tz = tz; b.stuck = 0; return; }
        var sp = 0.9 * dt, nx = b.x + dx / L2 * sp, nz = b.z + dz / L2 * sp;
        if (blocked(nx + dx / L2 * 0.4, nz + dz / L2 * 0.4, b.y)) { b.stuck = (b.stuck || 0) + dt * 4; b.walk = 0; return; }
        b.x = nx; b.z = nz; b.ry = Math.atan2(dx, dz); b.walk = 0.6;
      });
      // the boss starts when you reach the arena
      if (BOSS && !G.boss && G.main === 5 && G.step === 1 && !bossBusy && !BC.uiBusy() && Math.hypot(BOSS.x - me.x, BOSS.z - me.z) < 11 && me.y > BOSS.y - 0.6) bossFight();
      if (G.main === 5 && G.step === 0) advance();
      // prompt, labels, HUD
      var n = BC.uiBusy() ? null : nearest();
      UI.prompt.hidden = !n; if (n) { var h = (me.fly ? '<kbd>👆</kbd>' : '<kbd>E</kbd>') + esc(n.label); if (UI.prompt._h !== h) { UI.prompt.innerHTML = h; UI.prompt._h = h; } }
      labels();
      if ((hudT -= dt) < 0) { hudT = 0.2; hud(); }
    }
    if ((saveT += dt) > 20) { saveT = 0; save(); }
  }
  function blocked(x, z, y) {
    var L2 = RP.nearAll(x, z, 0.35), C = W.cols;
    for (var i = 0; i < L2.length; i++) { var c = L2[i]; if (c.y1 <= y + 0.4 || c.y0 >= y + 1.4) continue; var l = C.local(c, x, z); if (Math.abs(l[0]) <= c.hw + 0.3 && Math.abs(l[1]) <= c.hd + 0.3) return true; }
    return Math.abs(RP.floorUnder(x, z, y + 0.4, 0.2) - y) > 0.45;
  }
  function hud() {
    var B = bank(), l = lvl(), x0 = (l - 1) * (l - 1) * 60, x1 = l * l * 60;
    $('gStat').innerHTML = '<b>' + esc(B.name) + '</b> · Level ' + l + '<div class="gh-bar"><i style="width:' + ((G.xp - x0) / (x1 - x0) * 100) + '%"></i></div>' +
      '<div class="gh-bar hp" title="Integrity"><i style="width:' + G.integ + '%"></i></div><div class="gh-row"><span>🪙 ' + G.bits + '</span><span>🔷 ' + G.shardN + '</span><span>🤖 ' + G.botN + '</span><span>📘 ' + nAssign() + '</span></div>';
    var s = curStep(), q = G.main < MAIN.length ? MAIN[G.main].title : 'Free roam';
    $('gQuest').innerHTML = '<b>' + esc(q) + '</b><small>' + esc(hintOf(s)) + '</small>';
    var tg = target(); UI.arrow.hidden = !tg || me.fly; if (!tg || me.fly) UI.mark.hidden = true;
    if (tg) {
      // the pill at the top says it in words (ahead / turn left / turn right / behind you, how far, which way to change floor); a
      // marker on screen sits over the objective itself, or at the edge of the screen on the side to turn to
      var dx = tg[0] - me.x, dz = tg[2] - me.z, fwdx = -Math.sin(me.yaw), fwdz = -Math.cos(me.yaw), ang = Math.atan2(fwdx * dz - fwdz * dx, fwdx * dx + fwdz * dz);
      var dy = tg[1] - me.y, d = Math.hypot(dx, dz), deg = ang * 180 / Math.PI, side = deg > 0 ? 'right' : 'left';
      var word = Math.abs(deg) < 20 ? 'Ahead' : Math.abs(deg) > 135 ? 'Behind you' : 'Turn ' + side;
      UI.arrow.firstChild.textContent = Math.abs(deg) < 20 ? '⬆' : Math.abs(deg) > 135 ? '⬇' : deg > 0 ? '➡' : '⬅';
      UI.arrow.lastChild.innerHTML = '<b>' + word + '</b> · ' + Math.round(d) + ' m' + (dy > 2.5 ? ' · go <b>up</b> a floor' : dy < -2.5 ? ' · go <b>down</b> a floor' : '');
      if (!me.fly) {
        var p = R.project ? R.project(tg[0], tg[1] + 1.6, tg[2]) : null, W2 = innerWidth, H2 = innerHeight, m = 46, x, y, edge = false;
        if (p && Math.abs(deg) < 90) { x = p[0]; y = p[1]; if (x < m || x > W2 - m || y < m + 40 || y > H2 - m) edge = true; x = Math.max(m, Math.min(W2 - m, x)); y = Math.max(m + 40, Math.min(H2 - m, y)); }
        else { edge = true; x = deg > 0 ? W2 - m : m; y = H2 / 2; }
        UI.mark.hidden = false; UI.mark.style.left = x + 'px'; UI.mark.style.top = y + 'px'; UI.mark.classList.toggle('edge', edge);
        UI.mark.firstChild.textContent = edge ? (x > W2 / 2 ? '▶' : x < W2 / 2 && Math.abs(deg) >= 90 ? '◀' : y < H2 / 2 ? '▲' : y > H2 / 2 + 1 ? '▼' : '◀') : '◆';
        UI.mark.lastChild.textContent = Math.round(d) + ' m';
      }
    }
  }
  function labels() {
    var cam = R.camEye; if (!cam) return; var shown = 0;
    function put(x, y, z, html, cls) { var p = R.project(x, y, z); if (!p || p[0] < -50 || p[0] > innerWidth + 50 || p[1] < 0) return; var d = labelPool[shown] || (labelPool[shown] = el('div', null, '', UI.labels)); d.style.display = ''; d.className = cls || ''; if (d._h !== html) { d.innerHTML = html; d._h = html; } d.style.left = p[0] + 'px'; d.style.top = p[1] + 'px'; shown++; }
    NPCS.forEach(function (n) { var d = Math.hypot(n.x - me.x, n.z - me.z); if (d < 11 && Math.abs(n.y - me.y) < 2.5 && seen(n.x, n.y + 1, n.z)) put(n.x, n.y + 2.05, n.z, esc(n.name) + '<small>' + esc(n.role.split(' · ')[0]) + '</small>'); });
    BOTS.forEach(function (b) { if (b.dead) return; var d = Math.hypot(b.x - me.x, b.z - me.z); if (d < 9 && Math.abs(b.y - me.y) < 2.5 && seen(b.x, b.y + 1, b.z)) put(b.x, b.y + 1.7, b.z, 'Glitch bot', 'bad'); });
    for (var i = shown; i < labelPool.length; i++) labelPool[i].style.display = 'none';
  }
  function seen(x, y, z) {   // a clear line from the eye (walls block labels)
    var e = R.camEye, n = Math.ceil(Math.hypot(x - e[0], z - e[2]) / 0.5);
    for (var i = 1; i < n; i++) { var t = i / n, px = e[0] + (x - e[0]) * t, pz = e[2] + (z - e[2]) * t, py = e[1] + (y - e[1]) * t, L2 = RP.nearAll(px, pz, 0.05);
      for (var k = 0; k < L2.length; k++) { var c = L2[k]; if ((c.kind === 1) && py > c.y0 && py < c.y1) { var l = W.cols.local(c, px, pz); if (Math.abs(l[0]) <= c.hw && Math.abs(l[1]) <= c.hd) return false; } } }
    return true;
  }

  // ---------------- drawing ----------------
  function chars(R, shadow) {
    if (!BC.Char) return; var e = R.camEye || [me.x, me.y, me.z];
    NPCS.forEach(function (n) { var d = Math.hypot(n.x - e[0], n.z - e[2]); if (n.kind === 'pupil' && (shadow || d > 26 || Math.abs(n.y - e[1]) > 3.5)) return; if (d > (shadow ? 30 : 70) || !R.inView(n.x, n.y + 1, n.z, 1.5)) return;
      var face = !n.sit && (n.talking || Math.hypot(n.x - me.x, n.z - me.z) < 3.5); var ry = face ? Math.atan2(me.x - n.x, me.z - n.z) : n.ry0;   // (seated at a desk: stays facing it)
      n.ry += (((ry - n.ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * 0.15;
      BC.Char.draw(R, n.look, { t: T + n.seed, walk: 0, seed: n.seed, talk: !!n.talking, wave: !n.talking && d < 5 && n.kind === 'staff' && G && !G.assign[n.id] && G.main >= 1 ? 1 : 0, lookX: 0 }, n.x, n.y - (n.sit ? 0.2 : 0), n.z, n.ry); });   // (seated: down on the chair)
    BOTS.forEach(function (b) { if (b.dead) return; var d = Math.hypot(b.x - e[0], b.z - e[2]); if (d > (shadow ? 30 : 70) || !R.inView(b.x, b.y + 1, b.z, 1.5)) return;
      BC.Char.draw(R, b.look, { t: T + b.seed, walk: b.walk || 0, seed: b.seed, talk: !!b.fight }, b.x, b.y + 0.05 * Math.sin(T * 3 + b.seed), b.z, b.ry); });
    if (BOSS && !G.boss && Math.hypot(BOSS.x - e[0], BOSS.z - e[2]) < 160) { BOSS.ry = Math.atan2(me.x - BOSS.x, me.z - BOSS.z); BC.Char.draw(R, BOSS.look, { t: T, walk: 0, seed: 1, talk: bossBusy }, BOSS.x, BOSS.y + 0.3 * Math.sin(T * 1.7), BOSS.z, BOSS.ry); }
  }
  var MESH = {};
  function shapes() { if (MESH.oct) return; MESH.oct = R.prim('g_oct', BC.P.octa()); MESH.cyl = R.prim('g_cyl', BC.P.cyl(16)); MESH.tor = R.prim('g_tor', BC.P.torus(24, 0.08)); }
  function draw(R2, cam, t) {
    if (!gameOn) return; shapes();
    if (SCAF) R.draw(SCAF, M4.ident());
    chars(R, false);
    var e = R.camEye;
    SHARDS.forEach(function (s) { if (G.shards[s.i] || Math.hypot(s.x - e[0], s.z - e[2]) > 90 || !R.inView(s.x, s.y, s.z, 0.6)) return;
      R.draw(MESH.oct, M4.trs(s.x, s.y + 0.12 * Math.sin(T * 2 + s.i), s.z, T * 1.6 + s.i, 0.24, 0.36, 0.24), [0.3, 0.75, 1.0, 1], 1.4); });
    TRIALS.forEach(function (tr) { if (Math.hypot(tr.x - e[0], tr.z - e[2]) > 160) return; var done = G.trials[tr.id], col = done ? [0.25, 0.9, 0.5, 1] : [1.0, 0.35, 0.2, 1];
      R.draw(MESH.cyl, M4.trs(tr.x, tr.y + 1.1, tr.z, 0, 0.32, 2.2, 0.32), [0.18, 0.2, 0.24, 1], 0);
      R.draw(MESH.oct, M4.trs(tr.x, tr.y + 2.7 + 0.15 * Math.sin(T * 2), tr.z, T, 0.35, 0.5, 0.35), col, 1.6);
      R.draw(MESH.tor, M4.trs(tr.x, tr.y + 1.6, tr.z, T * 0.7, 0.9, 0.9, 0.9, Math.PI / 2), col, 1.2); });
    RELAYS.forEach(function (r) { if (Math.hypot(r.x - e[0], r.z - e[2]) > 200) return; var on = G.relays && G.relays[r.id];
      R.draw(MESH.cyl, M4.trs(r.x, r.y + 0.9, r.z, 0, 0.5, 1.8, 0.5), [0.16, 0.18, 0.22, 1], 0);
      R.draw(MESH.cyl, M4.trs(r.x, r.y + 2.3 + 0.1 * Math.sin(T * 2), r.z, T, 0.22, 1.0, 0.22), on ? [0.25, 0.95, 1, 1] : [0.5, 0.55, 0.6, 1], on ? 1.6 : 0.3);
      R.draw(MESH.tor, M4.trs(r.x, r.y + 1.95, r.z, -T * 0.9, 0.7, 0.7, 0.7, Math.PI / 2), on ? [0.25, 0.95, 1, 1] : [0.5, 0.55, 0.6, 1], on ? 1.2 : 0.2); });
    // markers: the tracked objective, and the teachers with assignments waiting
    if (G.main >= 1) NPCS.forEach(function (n) { if (n.kind !== 'staff' || G.assign[n.id] || Math.hypot(n.x - e[0], n.z - e[2]) > 40) return; R.draw(MESH.oct, M4.trs(n.x, n.y + 2.55 + 0.08 * Math.sin(T * 3), n.z, T * 2, 0.16, 0.24, 0.16), [1, 0.82, 0.25, 1], 1.5); });
    var tg = target(); if (tg && Math.hypot(tg[0] - me.x, tg[2] - me.z) > 3) R.draw(MESH.oct, M4.trs(tg[0], tg[1] + 3.4 + 0.2 * Math.sin(T * 2.5), tg[2], T * 1.3, 0.4, 0.6, 0.4), [0.22, 1, 0.62, 1], 1.8);
  }
  function shadow(R2) { if (!gameOn) return; if (SCAF) R.draw(SCAF, M4.ident()); chars(R, true); }
  function fly(f) {
    if (!started || gameOn === !f) return;
    setGame(!f);
    if (f) toast('🚁 Drone tour: NPCs, tasks and scaffolding are switched off. Press <b>Walk</b> (or F) to return to the game.', 5000);
    else toast('🎮 Back in the game.');
  }
  function key(e) {
    if (e.code === 'KeyE' && gameOn && !me.fly) interact();
    else if (e.code === 'KeyJ' && gameOn) journal();
    else if (e.code === 'Escape' && !BC.uiBusy()) showTitle();
  }
  function ready(rp) {
    RP = rp; W = rp.W; R = rp.R; me = rp.me;
    if (BC.Char) BC.Char.init(R);
    BUTLER0 = null;
    placeStaff(); placeOffices(); placeBots(); placePupils(); placeShards(); placeTrials(); placeRelays(); buildCastle();
    // Mr Butler waits at reception for a new pupil
    var mb = npc('mrb'), rec = W.labels.filter(function (l) { return /General Office/.test(l[4] || ''); })[0];
    if (mb && rec) { var rx = rec[0] - 4.2, rz = rec[1] - 3.2, rp = spotNear(rx, rz, 0, rx, rz, null, 3) || [rx, floorAt(rx, rz, 0), rz]; mb.recep = rp; mb.x = rp[0]; mb.y = rp[1]; mb.z = rp[2]; mb.ry = mb.ry0 = Math.PI; }
    $('gMenu').onclick = function () { showTitle(); };
    $('gJBtn').onclick = function () { journal(); };
    $('gAct').addEventListener('click', function (e) { e.preventDefault(); interact(); });
    // the prompt itself is the interact button (on foot or in the drone): tap or click it
    UI.prompt.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); interact(); });
    $('gJump').addEventListener('touchstart', function (e) { e.preventDefault(); BC.jumpReq = true; }, { passive: false });
    $('gJump').addEventListener('click', function () { BC.jumpReq = true; });
    if (window.console) console.log('game: staff', NPCS.length, 'bots', BOTS.length, 'shards', SHARDS.length);
    var q = (location.search.match(/[?&]play=(\w+)/) || [])[1];
    if (q && L[q]) begin(fresh(q));
    else if (!BC.tourOnly) showTitle();
  }
  BC.hooks = BC.hooks || []; BC.hooks.push({ ready: ready, update: update, draw: draw, shadow: shadow, fly: fly, key: key });
  BC.game = { relays: RELAYS, travel: travel, state: function () { return G; }, npcs: NPCS, bots: BOTS, shards: SHARDS, trials: TRIALS, boss: function () { return BOSS; }, castle: function () { return CASTLE; }, journal: journal, begin: function (l) { begin(fresh(l)); }, interact: interact };
})(window.BC = window.BC || {});
