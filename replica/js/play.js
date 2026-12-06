/* ERGS: The Glitch Protocol - the game, played in the replica of the new school: Byte City's whole story (game/js/story.js) -
   the prologue, six chapters and the finale, every teacher's quest and mini-game, the side quests, ICT stations, Easter eggs and
   the codex - with malware roaming the grounds to fight (js/combat.js) and PIXEL, your drone companion.
   Choose a level (KS3, Year 11, Year 12, AS Level) and every question, assignment and trial comes from that course (js/learn.js).
   Teachers (robots, as in Byte City; by title and surname) stand at the front of their classrooms and talk about how their
   subject links to Digital Technology; glitch bots roam the corridors and grounds; data shards are scattered about; three
   Firewall Trials wait at the Boat Club, the Portora Gates and the rugby pavilion; and THE GLITCH waits on top of Portora
   Castle, reached up scaffolding. The drone turns all of it off: a tour of the building as a quadcopter, nothing else. */
(function (BC) {
  'use strict';
  var L = BC.LEARN; if (!L) return;
  var M4 = BC.M4, RP = null, W = null, R = null, me = null, T = 0;
  var KEY = 'ergs-glitch-2', G = null, started = false, gameOn = false, titleOpen = false, busy = 0;
  var RELAYS = [], NPCS = [], BOTS = [], SHARDS = [], TRIALS = [], BOSS = null, SCAF = null, CASTLE = null, BUTLER0 = null, SPAWN = [-7, 1.95, 12, 0];
  BC.gameOn = false;
  BC.uiBusy = function () { return busy > 0 || titleOpen; };

  // ---------------- page ----------------
  var css = '' +
    'body.game #where{display:none}#gTitle{position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:radial-gradient(circle at 50% 30%,rgba(22,33,58,.86),rgba(8,12,20,.96));color:#eef3f8;overflow:auto}' +
    '.gt-sty{margin-top:12px;display:flex;flex-direction:column;gap:6px}.gt-sty span{display:flex;flex-wrap:wrap;gap:6px}.gt-sty button{font-size:12px;padding:6px 9px;background:#2a3646;color:#fff;border-radius:8px;border:1px solid transparent}.gt-sty button.on{border-color:#39ff9e;background:#1f4a3a}' +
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
    '#gPrompt{position:fixed;left:50%;bottom:max(22%,172px);transform:translateX(-50%);z-index:6;background:rgba(14,20,30,.85);color:#fff;padding:9px 14px;border-radius:12px;font:600 15px system-ui;pointer-events:auto;cursor:pointer;user-select:none;border:1px solid rgba(57,255,158,.5)}' +
    '#gPrompt:hover{background:rgba(20,40,30,.92)}' +
    '#gPrompt kbd{background:#39ff9e;color:#0b1a12;border-radius:6px;padding:1px 7px;margin-right:6px}' +
    '#gArrow{position:fixed;left:50%;top:calc(max(10px,env(safe-area-inset-top)) + 8px);transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:8px;background:rgba(14,20,30,.78);color:#fff;border-radius:20px;padding:5px 12px 5px 6px;font:600 13px system-ui;pointer-events:none}' +
    '#gMark{position:fixed;z-index:6;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;color:#fff;font:700 12px system-ui;text-shadow:0 1px 3px #000}' +
    '#gMark i{font-style:normal;font-size:26px;color:#3dffa0;line-height:1;filter:drop-shadow(0 0 6px rgba(61,255,160,.8))}#gMark.edge i{color:#ffd166;font-size:30px}#gMark[hidden]{display:none}' +
    '#gArrow i{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#ffd166;color:#1b1b1b;font-style:normal;font-size:16px}' +
    '#gToasts{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:12;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;width:min(92vw,520px)}' +
    '.gach{display:flex;gap:10px;align-items:center;border:1px solid #ffd166;background:linear-gradient(135deg,rgba(40,30,8,.95),rgba(14,20,30,.95))!important}.gach .ai{font-size:30px}.gach b{color:#ffd166!important}.gach small{display:block;color:#c9d3dd;font-size:12px}#gRun{position:fixed;top:66px;left:50%;transform:translateX(-50%);z-index:6;background:rgba(14,20,30,.85);color:#fff;border:1px solid #39ff9e;border-radius:12px;padding:7px 14px;font:600 15px system-ui;text-align:center;pointer-events:none}#gRun[hidden]{display:none}#gRun span{font:700 20px ui-monospace,monospace;color:#39ff9e;margin-left:8px}#gRun small{display:block;font-weight:500;font-size:12px;color:#9fb3c8}.achl li{display:flex;gap:10px;align-items:center}.achl li .ai{font-size:24px;width:32px;text-align:center}.achl li.no{opacity:.55}.achl li small{display:block}'
    + '.gtoast{background:rgba(14,20,30,.9);color:#fff;border-radius:12px;padding:10px 14px;font-size:14px;line-height:1.4;box-shadow:0 6px 20px rgba(0,0,0,.35);animation:gt .3s ease}.gtoast b{color:#39ff9e}.gtoast.gwise{background:rgba(24,24,30,.82);color:#e9e4d8;font-size:13.5px;border-left:3px solid #c8a96a}.gtoast.gwise i{font-style:italic}' +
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
  function fresh(level) { return { v: 2, level: level, xp: 0, bits: 0, integ: 100, main: 0, step: 0, relays: { court: true }, assign: {}, shards: {}, shardN: 0, botN: 0, trials: {}, boss: false, topics: {}, seen: {}, notes: [], pos: null, done: false,
    q: {}, track: null, unlocked: 0, packets: {}, citizens: {}, codex: {}, flags: {}, arcade: {}, gallery: [], owned: {}, inv: {}, kiosk: '', look: null, title: '' }; }
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.v === 2 && L[s.level] ? s : null; } catch (e) { return null; } }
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
      if (BC.Babble) try { BC.Babble.speak(text, voiceWho(who)); } catch (e) {}   // (v220: the speaker's squeaky chatter - js/babble.js)
      function fin(i) { if (BC.Babble) BC.Babble.stop(); document.removeEventListener('keydown', kd, true); UI.dlg.hidden = true; busy--; res(i); }
      function kd(e) { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); fin(0); } else if (choices && /^Digit[1-9]$/.test(e.code) && +e.code.slice(5) <= choices.length) { e.preventDefault(); fin(+e.code.slice(5) - 1); } }
      UI.dlg.querySelectorAll('button').forEach(function (b) { b.onclick = function () { fin(+b.getAttribute('data-i')); }; });
      document.addEventListener('keydown', kd, true);
    });
  }
  async function say(who, lines) { for (var i = 0; i < lines.length; i++) await talkBox(who, esc(lines[i])); }
  function voiceWho(who) {   // (who is talking, for their voice: the person of that name, their kind and whether a she)
    if (!who) return {}; var n = who.id && who.id !== 'me' && who.id !== 'pix' ? npc(who.id) : null;
    if (!n && who.name && who.name !== 'You') n = NPCS.filter(function (q) { return q.name === who.name; })[0];
    return { id: who.id || (n && n.id) || who.name, name: who.name, role: who.role, kind: n ? n.kind : who.kind, fem: n && n.look ? (n.look.skirt ? true : /^(Mrs|Miss|Ms)\b/.test(n.name || '') ? true : null) : null }; }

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
  // a cabinet's place: back to a solid stretch of wall (never in a doorway or an opening - there is no wall behind those - nor
  //  narrowing one: a metre of wall each side), 1.6 m clear of every door, of the front wall's board, and of the other cabinets;
  //  the back wall first, then the side walls
  function solidAt(x, z, y) { var L2 = RP.nearAll(x, z, 0.05); for (var k = 0; k < L2.length; k++) { var c = L2[k]; if ((c.kind !== 1 && c.kind !== 2) || y < c.y0 || y > c.y1) continue; var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw + 0.02 && Math.abs(l[1]) <= c.hd + 0.02) return true; } return false; }
  // an opening in this wall (a way in with no door leaf - an open doorway, the end of a screen) within 2.4 m along it: walking along the
  //  wall from the spot (stopping at a corner), any place where nothing stands between the room and the far side of the wall line
  function openingNear(px, pz, y, n, tg) {
    for (var e = -1; e <= 1; e += 2) for (var o = 0.3; o <= 2.4; o += 0.3) {
      var ax = px + tg[0] * o * e, az = pz + tg[1] * o * e; if (wallBetween(px, pz, ax, az, y + 1.0)) break;
      var qx = ax + n[0] * 0.95, qz = az + n[1] * 0.95;
      if (!wallBetween(ax, az, qx, qz, y + 1.0) && Math.abs(floorAt(qx, qz, y + 0.3) - y) < 0.4) return true; }
    return false;
  }
  function cabinetSpot(r, room) {
    var DL = (W.doors && W.doors.list) || [], y = r.y, sides = [];
    [[r.ex, r.ez, r.wX, r.wZ], [[-r.ex[0], -r.ex[1]], r.ez, r.wX, r.wZ], [r.ez, r.ex, r.wZ, r.wX], [[-r.ez[0], -r.ez[1]], r.ex, r.wZ, r.wX]].forEach(function (sd) {
      var n = sd[0], tg = sd[1], half = sd[2] / 2, len = sd[3], dot = n[0] * r.inn[0] + n[1] * r.inn[1];
      if (dot < -0.7) return;   // (not the front wall: the board is there)
      sides.push({ n: n, tg: tg, half: half, len: len, pri: dot > 0.7 ? 0 : 1 }); });
    sides.sort(function (a, b) { return a.pri - b.pri; });
    for (var si = 0; si < sides.length; si++) { var sd = sides[si], n = sd.n, tg = sd.tg;
      for (var t = 0; t <= sd.len / 2 - 0.9; t += 0.5) for (var e = -1; e <= 1; e += 2) { if (t === 0 && e > 0) continue; var tt = t * e;
        // the wall's face along this side, found by a ray outwards
        var fx = r.x + tg[0] * tt, fz = r.z + tg[1] * tt, f = -1;
        for (var q = sd.half - 1.0; q < sd.half + 0.8; q += 0.05) if (solidAt(fx + n[0] * q, fz + n[1] * q, y + 1.0)) { f = q; break; }
        if (f < 0) continue;
        var px = fx + n[0] * (f - 0.36), pz = fz + n[1] * (f - 0.36);
        if ([-1.0, -0.5, 0, 0.5, 1.0].some(function (o) { return !solidAt(px + n[0] * 0.55 + tg[0] * o, pz + n[1] * 0.55 + tg[1] * o, y + 1.0); })) continue;
        if (DL.some(function (d) { return Math.abs(d.y - y) < 1 && Math.hypot(d.x - px, d.z - pz) < 1.6 + d.len / 2; })) continue;
        if (openingNear(px, pz, y, n, tg)) continue;
        if (STATIONS.some(function (o) { return Math.abs(o.y - y) < 1 && Math.hypot(o.x - px, o.z - pz) < 1.4; }) || TAKEN.some(function (o) { return Math.abs(o[1] - y) < 1 && Math.hypot(o[0] - px, o[2] - pz) < 0.9; })) continue;
        // (its own floor, in this room, and nothing else where it stands - desks, units, benches - nor a robot's place)
        var g = floorAt(px, pz, y + 0.3); if (Math.abs(g - y) > 0.3 || (room && BC.roomAt && BC.roomAt(px, g, pz) !== room)) continue;
        if (RP.nearAll(px, pz, 0.8).some(function (c) { if (c.kind === 1 || c.kind === 2 || c.kind === 3 || c.kind === 4 || c.game || c.y1 <= g + 0.1 || c.y0 >= g + 1.8) return false; var l = W.cols.local(c, px, pz); return Math.abs(l[0]) <= c.hw + 0.4 && Math.abs(l[1]) <= c.hd + 0.4; })) continue;
        return [px, floorAt(px, pz, y + 0.3), pz, Math.atan2(-n[0], -n[1])]; } }
    return null;
  }
  function labelFor(name, x, z, y) {   // the name tag of a fitted room (several rooms share a name: the one nearest its centre)
    var best = null, bd = 1e9; W.labels.forEach(function (l) { if (l[4] !== name || Math.abs(l[2] - y) > 1.3) return; var d = Math.hypot(l[0] - x, l[1] - z); if (d < bd) { bd = d; best = l; } });
    return best;
  }
  function placeStaff() {   // every teacher in their own department's room (the room schedule's names), at the front by the display
    L.staff.forEach(function (s) {
      var info = storyLook(s.id); if (!info) return;
      var pl = PLACE[s.id], at = pl ? roomSpot(pl[0], pl[1], pl[2], pl[3]) : null; if (!at) return;
      NPCS.push({ id: s.id, kind: 'staff', staff: s, name: info.name, role: s.subj, look: teacherLook(info.name, s.id, info.look), idle: info.idle, x: at.p[0], y: at.p[1], z: at.p[2], ry: at.ry, ry0: at.ry, seed: Math.random() * 10, room: at.room, inside: true });
    });
    var hb = storyLook('hubbot'), hub = W.labels.filter(function (l) { return /ICT Hub/.test(l[4] || '') && l[2] < 1 && !offLimits(l[0], l[2], l[1]); })[0];
    var rk = RACKS.filter(function (q) { return Math.abs(q.y) < 1; })[0];
    if (hb && rk) { var hp0 = spotNear(rk.front[0], rk.front[2], rk.y, rk.front[0], rk.front[2], null, 1.2, 0.3) || [rk.front[0], rk.y, rk.front[2]]; take(hp0);
      NPCS.push({ id: 'hubbot', kind: 'robot', name: hb.name, role: 'Network switch, ICT Hub', look: hb.look, x: hp0[0], y: hp0[1], z: hp0[2], ry: rk.ry, ry0: rk.ry, seed: 3, room: 'ICT Hub', inside: true,
        lines: ['This is an ICT Hub. Not a room - a cupboard full of server cabinets. There’s one like it on each floor.', 'Every network cable in this part of the school ends here, in my switches. ALL TRAFFIC PASSES THROUGH ME.', 'It’s warm in here. Servers make a lot of heat, so the hub has its own cooling.'].concat(hb.idle || []) }); hb = null; }
    if (hb && hub) { var hroom = BC.roomAt ? BC.roomAt(hub[0], hub[2], hub[1]) : null, hp = spotNear(hub[0] + 1.2, hub[1], hub[2], hub[0], hub[1], hroom, 6) || [hub[0], floorAt(hub[0], hub[1], hub[2] + 0.3), hub[1]]; take(hp);
      NPCS.push({ id: 'hubbot', kind: 'robot', name: hb.name, role: 'Central switch', look: hb.look, x: hp[0], y: hp[1], z: hp[2], ry: 0, ry0: 0, seed: 3, lines: hb.idle, room: 'ICT Hub', inside: true }); }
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
    'Our teacher says the Firewall Trials are out at the Boat Club, the Gates and the rugby pavilion.', 'Back up your work. Then back up the back-up.',
    // (v206: dry humour, IT flavoured)
    'My password is the name of my first pet plus 123. The pet was called Password.', 'I lost my coursework. Well. The computer lost it. I just didn’t save it.',
    'Someone set the printer’s name to “Printer Not Found”. Respect.', 'I emailed my homework to myself so it’d be safe. That was in September.',
    'The Wi-Fi is fastest in the corridor outside the staff room. Make of that what you will.', 'My little brother thinks the cloud is weather. He’s not totally wrong.',
    'I put “proficient in Excel” on my CV. I can make a cell yellow.', 'Apparently “it was like that when I got here” is not a valid excuse. I’ve checked.',
    'I tried to delete the malware. It asked if I was sure. I wasn’t.', 'Two-factor authentication. The second factor is my mum.',
    'Our class group chat has 312 unread messages. None of them are about homework.', 'I don’t need a password manager. I have a notebook. It’s called PASSWORDS.'];
  // (v206) a dry aside a teacher might drop into conversation now and then
  var STAFF_QUIPS = ['Have you tried turning it off and on again? I have. It didn’t help. It never does with Year 9.', 'The network is fine. It is the people on it I worry about.',
    'I set my out-of-office in 2019. Nobody has noticed.', 'There are two kinds of people: those who back up, and those who have not lost everything yet.',
    'Somebody has set the photocopier to print everything at A5. I will find them.', 'I have forty-seven tabs open. Each one is important. None of them is the one I want.',
    'The interactive whiteboard has decided it is a normal whiteboard today. I respect its choice.', 'If you are reading the error message, you are already ahead of most of the staff room.',
    'Password expiry reminder number three. I will change it to the same thing with a 2 on the end. Like a professional.', 'It is not a bug. It is an undocumented feature. Write that down.'];
  // (v197) a teacher as a person: Mr / Mrs / Miss / Ms from the name, the rest of the look steady from their id
  function teacherLook(name, id, fallback) {
    // (v199: the teachers stay robots - their own - dressed for school: the staff lanyard and ID badge, and a tie on most)
    if (!fallback) return fallback; var hsh = 0; String(id).split('').forEach(function (ch) { hsh = (hsh * 31 + ch.charCodeAt(0)) % 100003; });
    var l = JSON.parse(JSON.stringify(fallback)); l.lanyard = true; if (l.pattern === 'belly' || !l.pattern) l.pattern = 'none';
    if (!/^(Mrs|Miss|Ms)\b/.test(name) && hsh % 5 !== 0) l.tieCol = ['#1b2142', '#7a1428', '#2c3e50', '#5b2c6f', '#145a32', '#8e1b1b'][hsh % 6];
    return l; }
  function pupilLook(i) {
    var O = BC.Char && BC.Char.OPTIONS, rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(9001 + i * 31);
    if (!O) return null;
    var fem = rnd() < 0.5;   // (v199: pupils are robots in the ERGS uniform - blazer, shirt and tie, trousers or a skirt)
    return { body: ['bot', 'bot', 'mech'][Math.floor(rnd() * 3)], eyes: O.eyes[Math.floor(rnd() * O.eyes.length)].id, hat: ['none', 'none', 'none', 'quiff', 'bun', 'spikes', 'headphones'][Math.floor(rnd() * 7)], back: rnd() < 0.6 ? 'pack' : 'none', pattern: 'uniform', skirt: fem,   // (the uniform cut for the robots with a torso and legs)
      iris: O.irises[Math.floor(rnd() * O.irises.length)], c1: ['#9aa6b2', '#dfe6e9', '#54a0ff', '#1dd1a1', '#ff9f43', '#c8a2ff', '#ee5253', '#feca57'][Math.floor(rnd() * 8)], c2: '#ffffff', c3: '#2d3436', scale: 0.82 + rnd() * 0.12 };
  }
  // ---------------- office staff: a member of staff at the desk in each office, seated, named by their post ----------------
  var OFFICE_LINES = ['Reports, reports, reports. Close the door on your way out, please.', 'If you have found a glitch bot, tell Mr Butler - not me!',
    'Lock your screen when you leave your desk: Windows key and L.', 'Every document in this office is backed up to the school network overnight.',
    'Never click a link in an email you were not expecting - phishing gets teachers too.', 'The data shards? I have not seen any in here. Try the corridors.', 'The printer is out of toner. It has been out of toner since 2021. It still prints. Nobody knows how.', 'Reply all. Two words that end careers.'];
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
    return;   // (no member of staff without a name: the offices' named teachers are where the story puts them - js/play.js PLACE)
    (BC.__seats || []).forEach(function (q, i) {
      if (NPCS.some(function (n) { return n.kind === 'staff' && Math.abs(n.y - q.y) < 1 && Math.hypot(n.x - q.x, n.z - q.z) < 3; })) return;
      var look = staffLook(i); if (!look) return;
      NPCS.push({ id: 'off' + i, kind: 'office', name: post(q.room), role: q.room, look: look, x: q.x, y: q.y, z: q.z, ry: q.ry, ry0: q.ry, seed: 70 + i * 1.7, sit: true, room: q.room, lines: [OFFICE_LINES[i % OFFICE_LINES.length]] });
    });
  }
  // ---------------- a band rehearsing in the ensemble room, and robots working out in the Fitness Room ----------------
  function placeExtras() {
    var O = BC.Char && BC.Char.OPTIONS; if (!O) return;
    function look(i, c1, hat, back) { var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(777 + i * 13);
      return { body: 'bot', eyes: O.eyes[Math.floor(rnd() * O.eyes.length)].id, hat: hat || 'none', back: back || 'none', pattern: 'none', iris: O.irises[Math.floor(rnd() * O.irises.length)], c1: c1, c2: '#dfe6e9', c3: '#2d3436', scale: 0.9 }; }
    function group(roomName, labelRe, members, lines, id0) {
      var r = (SR || []).filter(function (q) { return q[3] === roomName && Math.abs(q[2]) < 0.5; }); if (!r.length) return;
      var lab = (W.labels || []).filter(function (l) { return labelRe.test(l[4] || '') && Math.abs(l[2]) < 0.5; })[0], c = lab ? [lab[0], lab[1]] : [r[0][0], r[0][1]];
      var room = BC.roomAt ? BC.roomAt(c[0], 0, c[1]) : null;
      members.forEach(function (m, i) { var p = spotNear(c[0] + m[0], c[1] + m[1], 0, c[0], c[1], room, 2.5, 0.3); if (!p) return; take(p);
        var ry = Math.atan2(c[0] - p[0], c[1] - p[2]);
        NPCS.push({ id: id0 + i, kind: 'robot', name: m[2], role: m[3], look: look(i + id0.length, m[4], m[5], m[6]), x: p[0], y: p[1], z: p[2], ry: ry, ry0: ry, seed: 90 + i * 2.3, room: roomName, inside: true, lines: lines }); });
    }
    group('Ensemble Practice Room', /Comb|Ens/i, [[-0.8, 0.9, 'Riff-Bot', 'Lead guitar · The Bit Shifters', '#c0392b', 'headphones'], [0.9, 0.9, 'Bass-Bot', 'Bass · The Bit Shifters', '#2980b9', 'none'],
      [0, -1.2, 'Kick-Bot', 'Drums · The Bit Shifters', '#27ae60', 'spikes'], [0.2, 1.6, 'Echo-Bot', 'Vocals · The Bit Shifters', '#8e44ad', 'quiff']],
      ['We’re The Bit Shifters - rehearsing for the school concert!', 'One, two, one-two-three-four!', 'Our drummer runs at 120 beats per minute. Exactly. Every time. It’s a bit robotic.', 'Sound is just numbers - we sample it 44,100 times a second.'], 'band');
    group('Fitness Room', /Fitness/i, [[-1.5, 0.5, 'Flex-Bot', 'Working out', '#e67e22', 'none'], [1.2, -0.8, 'Rep-Bot', 'Working out', '#16a085', 'cap'], [0.4, 1.6, 'Cardio-Bot', 'Working out', '#c0392b', 'none']],
      ['Rep 47... rep 48... my servos are burning!', 'Leg day. I don’t have legs. I’m doing it anyway.', 'Cardio keeps my fans spinning. Want to spot me?', 'Hydrate! (I use coolant.)'], 'gym');
  }
  function placePupils() {
    var rooms = (W.rooms || []).filter(function (r) { return r.front && /class|ict|art/.test(r.cls) && r.y < 6; }), n = 0, MAX = 48;
    rooms.forEach(function (r, ri) {
      var lab = labelFor(r.name, r.x, r.z, r.y), ax = lab ? lab[0] : r.x, az = lab ? lab[1] : r.z, y = lab ? lab[2] : r.y, room = BC.roomAt ? BC.roomAt(ax, y, az) : null;
      for (var k = 0; k < (ri % 3 === 0 ? 2 : 1) && n < MAX; k++) {
        // among the desks, towards the back half of the room, facing the front
        var bx = r.x - r.inn[0] * 0.0 + r.inn[0] * (1.0 + k * 1.3) + r.side[0] * (k ? -1.6 : 1.2), bz = r.z + r.inn[1] * (1.0 + k * 1.3) + r.side[1] * (k ? -1.6 : 1.2);
        var p = spotNear(bx, bz, y, ax, az, room, 3.5, 0.32); if (!p) continue; take(p);
        var ry = Math.atan2(-r.inn[0], -r.inn[1]), look = pupilLook(n); if (!look) return;
        PUPILS.push({ id: 'pup' + n, qi: n * 7, kind: 'pupil', name: 'Pupil', named: false, role: 'Pupil', look: look, x: p[0], y: p[1], z: p[2], ry: ry, ry0: ry, seed: 40 + n * 1.3, room: room || r.name, lines: [PUPIL_LINES[n % PUPIL_LINES.length]] });
        n++;
      }
    });
    PUPILS.forEach(function (p) { NPCS.push(p); });
    loadPupilNames(); loadSquads();
  }
  function properName(t) {   // "jake m" -> "Jake M"; "SARAH O'NEILL" -> "Sarah O'Neill"; "mcAllister" keeps its capital A
    return String(t).replace(/\s+/g, ' ').trim().split(' ').map(function (w) {
      var low = w === w.toLowerCase(), up = w === w.toUpperCase() && w.length > 2, base = (low || up) ? w.toLowerCase() : w;
      return base.replace(/(^|[-'’])([a-z\u00e0-\u00fe])/g, function (m, a, c) { return a + c.toUpperCase(); }).replace(/^(Mc|Mac)([a-z])(?=[a-z]{2})/, function (m, a, c) { return (low || up) && a === 'Mc' ? a + c.toUpperCase() : m; });
    }).join(' ');
  }
  BC.properName = properName;
  function applyNames(list) {
    var names = shuffle((list || []).map(function (x) { return properName(String(x).replace(/[<>&"]/g, '').trim().slice(0, 24)); }).filter(Boolean));
    PUPILS.forEach(function (p, i) { if (names[i]) { p.name = names[i]; p.named = true; } });
  }
  // ---- the 1st XV and the Medallions, named from ERGS Live: the public scoreboard (live/state) keeps each match's team sheet; the
  //      latest sheet with a full side for each squad gives the names, first name and initial. Kept on the computer, refreshed every 6 h ----
  var SQUADS = { xv1: [], meds: [] }, SQUADS_KEY = 'bytecity-ergslive-squads-v1';
  function squadOf(t) { var x = String(t || '').toLowerCase().replace(/[’'.]/g, '').replace(/\s+/g, ' ').trim();
    if (/\b(girl|girls|women|ladies|sg|jg)\b/.test(x)) return ''; if (/\b(meds?|medallions?|u15|under ?15)\b/.test(x)) return 'meds';
    if (/\b(1st|first|1)\s*(xv|15s?)\b|\b1xv\b|\bseniors?\b/.test(x)) return 'xv1'; return ''; }
  function shortName(n) { var w = String(n || '').replace(/\([^)]*\)/g, '').replace(/[<>&"]/g, '').trim().split(/\s+/).filter(Boolean); if (!w.length || /^\d+$/.test(w[0])) return '';
    return properName(w.length > 1 ? w[0] + ' ' + w[w.length - 1].charAt(0) : w[0]); }
  function applySquads(st) {
    var ms = ((st && st.matches) || []).filter(function (m) { return m && Array.isArray(m.players) && m.players.length >= 10 && squadOf(m.team); });
    function when(m) { var t = Date.parse(m.ko || '') || m.ftAt || m.created || 0; return t; }
    ms.sort(function (a, b) { return when(b) - when(a); });
    ['xv1', 'meds'].forEach(function (k) { var m = ms.filter(function (q) { return squadOf(q.team) === k; })[0]; if (!m) return;
      var ps = m.players.slice().sort(function (a, b) { return (+a.n || 99) - (+b.n || 99); }), seen = {}, out = [];
      ps.forEach(function (p) { var nm = shortName(p && (p.name || ((p.f || '') + ' ' + (p.l || '')))); if (nm && !seen[nm]) { seen[nm] = 1; out.push(nm); } });
      if (out.length >= 8) SQUADS[k] = out.slice(0, 12); });
  }
  function loadSquads() {
    var c = null; try { c = JSON.parse(localStorage.getItem(SQUADS_KEY) || 'null'); } catch (e) { }
    if (c && c.s) { SQUADS.xv1 = c.s.xv1 || []; SQUADS.meds = c.s.meds || []; if (Date.now() - c.got < 6 * 3600000) return; }
    setTimeout(function () {
      fetch('https://firestore.googleapis.com/v1/projects/ergs-live/databases/(default)/documents/live/state?key=AIzaSyBvMYvV6mZral-L7i7jCQ0Sr-73YaGjXag', { cache: 'no-store', credentials: 'omit' })
        .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
          var js = j && j.fields && j.fields.json && j.fields.json.stringValue; if (!js) return; var st = null; try { st = JSON.parse(js); } catch (e) { return; }
          applySquads(st); try { localStorage.setItem(SQUADS_KEY, JSON.stringify({ got: Date.now(), s: SQUADS })); } catch (e) { }
        }).catch(function () { });
    }, 3500);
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
  // places no one can walk to yet: Level B1 (no stair from the floors above lands where the drawings put it - see the notes) and the
  //  ground-floor ICT Hub by the junction of the two wings, which has no floor drawn under it
  function offLimits(x, y, z) { return y < -2 || (Math.abs(y) < 1 && x > -35.3 && x < -32.3 && z > -94.9 && z < -91.6) || (y > 6 && x > -38 && x < 21 && z > -32.6 && z < -4); }   // (and Portora House's first floor: its stairs are still being checked)
  // ---------------- the ICT Hubs: not rooms you work in, just cupboards of server cabinets (one or two on each floor) ----------------
  var RACKS = [];
  function placeRacks() {
    var DL = (W.doors && W.doors.list) || [];
    function solidAt(x, z, y) { var Ls = RP.nearAll(x, z, 0.06); for (var i = 0; i < Ls.length; i++) { var c = Ls[i]; if ((c.kind !== 1 && c.kind !== 2) || c.y1 < y + 1 || c.y0 > y + 1) continue; var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw + 0.02 && Math.abs(l[1]) <= c.hd + 0.02) return true; } return false; }
    SR.filter(function (r) { return r[3] === 'ICT Hub' && !offLimits(r[0], r[2], r[1]); }).forEach(function (r) {
      var x = r[0], z = r[1], y = floorAt(x, z, r[2] + 0.3); if (Math.abs(y - r[2]) > 0.5) return;
      var door = null, dd = 1e9; DL.forEach(function (d) { if (Math.abs(d.y - y) > 1) return; var e = Math.hypot(d.x - x, d.z - z); if (e < dd) { dd = e; door = d; } });
      var best = null;
      // (square to the cupboard's own walls - the door's wall gives their line - and against the wall facing the door where it can)
      var A0 = door && dd < 4 ? door.a : 0, DIRS = [];
      for (var k = 0; k < 4; k++) DIRS.push(A0 + k * Math.PI / 2);
      if (!door || dd >= 4) for (k = 0; k < 24; k++) DIRS.push(k / 24 * 6.2832);
      for (k = 0; k < DIRS.length; k++) { var a = DIRS[k], dx = Math.sin(a), dz = Math.cos(a), hit = null;
        for (var t = 0.2; t < 2.4; t += 0.04) if (solidAt(x + dx * t, z + dz * t, y)) { hit = t; break; }
        if (hit == null || hit < 0.75) continue;
        var away = door && dd < 4 ? -((door.x - x) * dx + (door.z - z) * dz) / Math.max(0.2, dd) : 0, sc = away * 2 - Math.abs(hit - 1.0);
        if (!best || sc > best.s) best = { s: sc, a: a, t: hit, dx: dx, dz: dz }; }
      if (!best) return;
      var D = 0.62, Wd = 0.8, cx = x + best.dx * (best.t - D / 2 - 0.04), cz = z + best.dz * (best.t - D / 2 - 0.04), ry = best.a + Math.PI;   // (its front faces into the cupboard)
      W.cols.add(cx, cz, Wd / 2, D / 2, ry, y, y + 2.0, 7);
      // (a second rack beside it where the cupboard is wide enough)
      var sx2 = cx - Math.cos(ry) * (Wd + 0.02), sz2 = cz + Math.sin(ry) * (Wd + 0.02), pair = !solidAt(sx2 - Math.cos(ry) * 0.45, sz2 + Math.sin(ry) * 0.45, y) && !solidAt(sx2, sz2, y);
      if (pair) W.cols.add(sx2, sz2, Wd / 2, D / 2, ry, y, y + 2.0, 7);
      RACKS.push({ x: cx, y: y, z: cz, ry: ry, w: Wd, d: D, pair: pair, seed: RACKS.length * 3.7, front: [cx + Math.sin(ry) * (D / 2 + 0.75), y, cz + Math.cos(ry) * (D / 2 + 0.75)] });
    });
  }
  function drawRacks(R, e) {
    var mc = R.meshCache; if (!mc.box) return;
    RACKS.forEach(function (k) { if (Math.hypot(k.x - e[0], k.z - e[2]) > 14 || Math.abs(k.y - e[1]) > 4 || !R.inView(k.x, k.y + 1, k.z, 1.4)) return;
      var w = M4.trs(k.x, k.y, k.z, k.ry);
      function bx(x, y, z, sx, sy, sz, col, em) { R.draw(mc.box, M4.mul(w, M4.trs(x, y, z, 0, sx, sy, sz)), col, em || 0); }
      // a 42U rack: black frame and side panels, a glass front door with its handle, and the kit behind it - patch panels with
      //  their rainbow of patch leads, switches with rows of port lights, 1U and 2U servers with drive bays and status lights, a
      //  UPS at the foot with its display, the cable management and a ladder tray up to the ceiling; a second rack beside it
      [0, 1].forEach(function (j) { var ox = (j ? -1 : 1) * (k.w / 2 + 0.01) * 0 + (j ? -(k.w + 0.02) : 0); if (j && !k.pair) return;
        bx(ox, 1.0, 0, k.w, 2.0, k.d, [0.05, 0.055, 0.065]);
        [-1, 1].forEach(function (e) { bx(ox + e * (k.w / 2 - 0.03), 1.0, k.d / 2 + 0.01, 0.05, 1.98, 0.02, [0.11, 0.12, 0.14]); });   // the rails
        var Y = 0.12, rowsU = [['ups', 0.26], ['srv2', 0.18], ['srv2', 0.18], ['srv1', 0.09], ['srv1', 0.09], ['gap', 0.05], ['sw', 0.09], ['patch', 0.09], ['cm', 0.06], ['sw', 0.09], ['patch', 0.09], ['cm', 0.06], ['sw', 0.09], ['patch', 0.09], ['srv1', 0.09], ['srv1', 0.09]];
        rowsU.forEach(function (q, u) { var hgt = q[1], yy = Y + hgt / 2, f = k.d / 2 + 0.012, W2 = k.w - 0.12; Y += hgt + 0.004; if (Y > 1.95) return;
          if (q[0] === 'gap') return;
          if (q[0] === 'ups') { bx(ox, yy, f, W2, hgt, 0.01, [0.1, 0.1, 0.11]); bx(ox - 0.15, yy + 0.03, f + 0.004, 0.12, 0.06, 0.004, [0.2, 0.6, 1], 0.9); bx(ox + 0.18, yy, f + 0.004, 0.02, 0.02, 0.004, [0.2, 1, 0.3], 1.2); return; }
          if (q[0] === 'cm') { bx(ox, yy, f, W2, hgt, 0.02, [0.03, 0.03, 0.035]); for (var c = 0; c < 6; c++) bx(ox - W2 / 2 + 0.05 + c * (W2 - 0.1) / 5, yy, f + 0.012, 0.012, hgt * 0.8, 0.02, [0.08, 0.08, 0.09]); return; }
          if (q[0] === 'patch') { bx(ox, yy, f, W2, hgt, 0.01, [0.12, 0.12, 0.13]); var PC = [[0.2, 0.45, 1], [1, 0.85, 0.1], [0.95, 0.2, 0.25], [0.2, 0.85, 0.35], [1, 0.5, 0.1], [0.75, 0.75, 0.8]];
            for (var pp = 0; pp < 12; pp++) { bx(ox - W2 / 2 + 0.04 + pp * (W2 - 0.08) / 11, yy, f + 0.006, 0.02, 0.02, 0.006, [0.02, 0.02, 0.02]); if (pp % 2 === 0 || pp % 5 === 0) bx(ox - W2 / 2 + 0.04 + pp * (W2 - 0.08) / 11, yy - 0.05, f + 0.03, 0.008, 0.11, 0.008, PC[(pp + u) % PC.length], 0.15); } return; }
          if (q[0] === 'sw') { bx(ox, yy, f, W2, hgt, 0.01, [0.16, 0.17, 0.19]); for (var sp = 0; sp < 24; sp++) { var col = sp % 12, rw = sp < 12 ? 0.018 : -0.018, on = Math.sin(T * (5 + (sp * 13) % 11) + k.seed * 3 + sp + u) > -0.2;
              bx(ox - W2 / 2 + 0.06 + col * (W2 - 0.14) / 11, yy + rw, f + 0.006, 0.014, 0.012, 0.004, [0.05, 0.05, 0.05]); bx(ox - W2 / 2 + 0.06 + col * (W2 - 0.14) / 11 + 0.008, yy + rw + 0.008, f + 0.008, 0.004, 0.004, 0.003, sp % 7 === 3 ? [1, 0.6, 0.1] : [0.2, 1, 0.35], on ? 1.6 : 0.05); } return; }
          // servers: a bezel, a row of drive bays with their activity lights, the power and health lights at one end
          bx(ox, yy, f, W2, hgt - 0.008, 0.012, [0.19, 0.2, 0.23]); var nb = q[0] === 'srv2' ? 12 : 8;
          for (var db = 0; db < nb; db++) { var dx2 = ox - W2 / 2 + 0.08 + db * (W2 - 0.2) / (nb - 1); bx(dx2, yy, f + 0.007, (W2 - 0.2) / nb * 0.85, hgt * 0.6, 0.004, [0.28, 0.3, 0.34]);
            var act = Math.sin(T * (7 + (db * 5 + u * 3) % 13) + k.seed + db * 2.1) > 0.3; bx(dx2 + 0.012, yy + hgt * 0.22, f + 0.01, 0.006, 0.006, 0.003, [0.3, 0.7, 1], act ? 1.6 : 0.05); }
          bx(ox + W2 / 2 - 0.03, yy, f + 0.008, 0.01, 0.01, 0.004, [0.2, 1, 0.3], 1.3); bx(ox + W2 / 2 - 0.05, yy, f + 0.008, 0.01, 0.01, 0.004, (Math.sin(T * 0.7 + k.seed + u) > 0.92) ? [1, 0.6, 0.1] : [0.15, 0.4, 1], 1.0);
        });
        bx(ox, 1.0, k.d / 2 + 0.05, k.w - 0.04, 1.96, 0.01, [0.4, 0.55, 0.65], 0.0);   // the glass door (its frame below, its handle)
        bx(ox + k.w / 2 - 0.06, 1.05, k.d / 2 + 0.07, 0.025, 0.3, 0.025, [0.6, 0.62, 0.66]);
        bx(ox, 2.08, 0, 0.3, 0.12, k.d * 0.8, [0.1, 0.1, 0.12]);   // the cable entry on top
      });
      bx(-k.w / 2, 2.4, 0, k.w * 2.4, 0.04, 0.3, [0.55, 0.57, 0.6]); [-1, 1].forEach(function (e) { bx(-k.w / 2, 2.4, e * 0.14, k.w * 2.4, 0.06, 0.02, [0.55, 0.57, 0.6]); });   // ladder tray
      for (var cb = 0; cb < 5; cb++) bx(-k.w / 2 - k.w + 0.1 + cb * k.w * 0.45, 2.43, 0, 0.05, 0.04, 0.26, [[0.2, 0.45, 1], [1, 0.85, 0.1], [0.2, 0.85, 0.35], [0.9, 0.2, 0.25], [0.2, 0.45, 1]][cb], 0.1);   // the bundles on it
    });
  }
  // (every glitch bot has a name - what THE GLITCH has made of it)
  var GLITCH_NAMES = ['Jitter', 'Static', 'Lag', 'Buffer', 'Popup', 'Crash', 'Freeze', 'Flicker', 'Stutter', 'Timeout', 'Overflow', 'Scramble', 'Null', 'Spam', 'Typo', 'Ping'];
  function placeBots() {
    var homes = [];
    // (in the big rooms - the halls, the dining room, the foyer, the hub and the library - not lost in the corridors)
    W.labels.forEach(function (l) { if (/Dining Room|Multi Purpose Hall|Foyer|Sports Hall|Stage|Library/.test(l[4] || '') && !offLimits(l[0], l[2], l[1])) homes.push([l[0], l[2], l[1], BC.roomAt ? BC.roomAt(l[0], l[2], l[1]) : null]); });
    [[-36, 2.0, -3], [122, null, 72], [-100, null, -470], [-80, null, -540], [-36, null, 205], [4, null, -585], [-120, null, -430], [60, null, -250]].forEach(function (h) { homes.push([h[0], h[1] == null ? W.groundAt(h[0], h[2]) : h[1], h[2], null]); });
    homes.forEach(function (h, i) {
      var p = h[3] ? (spotNear(h[0], h[2], h[1], h[0], h[2], h[3], 6, 0.6) || [h[0], floorAt(h[0], h[2], h[1] + 0.3), h[2]]) : [h[0], floorAt(h[0], h[2], h[1]), h[2]]; take(p);
      BOTS.push({ i: i, name: GLITCH_NAMES[i % GLITCH_NAMES.length], hx: p[0], hz: p[2], hy: p[1], x: p[0], y: p[1], z: p[2], ry: 0, tx: p[0], tz: p[2], seed: i * 1.7, hp: 3, dead: 0, room: h[3],
        look: { body: GLITCH_LOOKS[i % 4], eyes: 'visor', hat: i % 3 ? 'antenna' : 'none', back: 'none', pattern: 'belly', c1: '#2b0f1e', c2: '#ff3b5c', c3: '#ff9f1a', iris: '#ff3b5c', scale: 0.85 } });
    });
  }
  function placeShards() {
    var pts = [];
    [[-14, null, 6], [-22, null, -2], [-29, null, -8], [-8, null, 18]].forEach(function (p) { pts.push([p[0], W.groundAt(p[0], p[2]) + 0.3, p[2]]); });   // (three or four on the way in from the front, for the prologue)
    (W.rooms || []).forEach(function (r, i) { if (/class|ict|art|office|other/.test(r.cls) && !offLimits(r.x, r.y, r.z) && !/Store|Darkroom/.test(r.name || '')) pts.push([r.x, r.y, r.z]); });   // (a data packet in every fitted room)
    W.labels.forEach(function (l) { if (/Dining Room|Sports Hall|Stage|Fitness|Library|Staff Room|Foyer/.test(l[4] || '') && !offLimits(l[0], l[2], l[1])) pts.push([l[0], l[2], l[1]]); });
    var S = BC.ESTATE_SITES || {};
    [[-34, null, -1], [-20, null, 30], [133.2, null, 47.62], [128.75, null, 77.61], [-24.24, null, 194.57], [-45.21, null, -628.21], [-97.57, null, -541.83], [-100.75, null, -461.73], [-56.09, null, -478.07], [26.73, null, -615.14], [60, null, -240], [-10, null, 80]].forEach(function (p) { pts.push([p[0], W.groundAt(p[0], p[2]), p[2]]); });
    pts.forEach(function (p, i) { var y = floorAt(p[0], p[2], p[1]); SHARDS.push({ i: i, x: p[0], y: y + 1.1, z: p[2], t: 0 }); });
  }
  // ---- what the glitch bots are doing: each has a job from THE GLITCH - jamming a data relay out in the grounds (no fast travel to
  //      it) or corrupting an ICT station's cabinet (it will not start) - and stays by it until it is debugged; back after a while ----
  var AIMED = null;
  function botTarget(b) { return b.tgt && b.tgt.o; }
  function aimBots() {
    if (!G || AIMED === G.level || !BOTS.length) return; AIMED = G.level;
    RELAYS.concat(STATIONS).forEach(function (o) { o.corrupt = null; });
    var relays = RELAYS.filter(function (r) { return r.id !== 'castle'; }), stns = openStations(), used = [];
    BOTS.forEach(function (b, i) {
      var want = b.room ? stns : relays, pool = want.filter(function (o) { return used.indexOf(o) < 0; });
      if (!pool.length) pool = relays.concat(stns).filter(function (o) { return used.indexOf(o) < 0; }); if (!pool.length) return;
      // (each station a different floor or wing from the last, so they spread through the school)
      var o = pool.slice().sort(function (p, q) { return Math.hypot(p.x - b.hx, p.z - b.hz) + Math.abs(p.y - b.hy) * 20 - Math.hypot(q.x - b.hx, q.z - b.hz) - Math.abs(q.y - b.hy) * 20; })[b.room ? (i * 3) % Math.min(pool.length, 7) : 0];
      used.push(o); var isRelay = RELAYS.indexOf(o) >= 0, room = !isRelay && BC.roomAt ? BC.roomAt(o.x, o.y, o.z) : null;
      var p = isRelay ? [o.x + 2.6, floorAt(o.x + 2.6, o.z - 1.2, o.y + 1), o.z - 1.2] : (spotNear(o.x + Math.sin(o.ry) * 1.6, o.z + Math.cos(o.ry) * 1.6, o.y, o.x, o.z, room, 3, 0.45) || [o.x + Math.sin(o.ry) * 1.6, o.y, o.z + Math.cos(o.ry) * 1.6]);
      b.tgt = { kind: isRelay ? 'relay' : 'station', o: o }; b.hx = b.x = b.tx = p[0]; b.hy = b.y = p[1]; b.hz = b.z = b.tz = p[2]; b.room = room; b.r0 = isRelay ? 3.5 : 1.8;
      if (!b.dead) o.corrupt = b;
    });
  }
  function jobOf(b) { var o = botTarget(b); return !o ? 'Corrupted by THE GLITCH' : b.tgt.kind === 'relay' ? 'jamming the ' + o.name + ' data relay' : 'corrupting the ' + o.name + ' cabinet'; }
  function placeRelays() {   // data relays: once found, fast travel between them from the journal
    [['court', 'Visitor entrance', -33.5, -1.5], ['boat', 'Boat Club', 141.15, 51.74], ['gates', 'Main Gates', -33.15, 187.43], ['field', 'Main sports field', 66, -205], ['rugby', 'Rugby pavilion', -55.39, -484.22], ['castle', 'Portora Castle', 0, 0]].forEach(function (r) {
      var x = r[2], z = r[3]; if (r[0] === 'castle') { var S = BC.ESTATE_SITES && BC.ESTATE_SITES.castle; if (!S) return; x = S.x - 4; z = S.z + 17; }
      RELAYS.push({ id: r[0], name: r[1], x: x, z: z, y: floorAt(x, z, W.groundAt(x, z) + 2) });
    });
    // (the ICT Hubs are the school network's nodes: find one - its glazed door, the racks lit up behind it - and it is a fast-travel point)
    RACKS.forEach(function (k, i) { RELAYS.push({ id: 'hub' + i, name: 'ICT Hub · ' + storey(k.y) + (RACKS.filter(function (q) { return Math.abs(q.y - k.y) < 1; }).length > 1 ? ' (' + String.fromCharCode(65 + RACKS.filter(function (q, j) { return j < i && Math.abs(q.y - k.y) < 1; }).length) + ')' : ''),
      x: k.front[0], z: k.front[2], y: k.y, hub: true }); });
  }
  function travel(id) {
    var r = RELAYS.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    if (r.corrupt && !r.corrupt.dead) { toast('📡 The <b>' + esc(r.name) + '</b> relay is jammed by <b>' + esc(r.corrupt.name) + '</b>, a glitch bot. Walk there and debug it to fast travel again.', 5200); return; }
    me.x = r.x + 1.6; me.z = r.z + 1.6; me.y = r.y + 0.05; me.vy = 0; me.yaw = Math.atan2(1.6, 1.6); save(); toast('⚡ Fast travel · <b>' + esc(r.name) + '</b>');
  }
  // ---------------- every collectable checked where it ended up (v171): a data packet is never inside a desk or a bench, in a
  //  doorway, in a store or a cupboard; a station never inside a wall or a pane; nothing below the ground or under the water ----------------
  var STOREISH = /\b(stores?|storage|st\.?|clnr|cleaners?'?|equip\.?|cupboard|cpd|riser|plant|switch room|boiler|tank room|comms|server room|data|elec|meter|bin store|duct|void|darkroom|kiln)\b/i;
  function blockedAt(x, z, y, r, kinds) { var Ls = RP.nearAll(x, z, r + 0.2);
    for (var i = 0; i < Ls.length; i++) { var c = Ls[i]; if (c.off || c.kind === 3 || c.kind === 4 || c.game || c.y1 <= y + 0.1 || c.y0 >= y + 1.8) continue; if (kinds && kinds.indexOf(c.kind) < 0) continue;
      var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw + r && Math.abs(l[1]) <= c.hd + r) return true; }
    return false; }
  function inDoorway(x, z, y) { var DL = (W.doors && W.doors.list) || []; for (var q = 0; q < DL.length; q++) { var d = DL[q]; if (Math.abs(d.y - y) > 1) continue; var dx = x - d.x, dz = z - d.z, ca = Math.cos(d.a), sa = Math.sin(d.a);
    if (Math.abs(dx * ca - dz * sa) < d.len / 2 + 0.3 && Math.abs(dx * sa + dz * ca) < 1.2) return true; } return false; }
  function settle() {
    var moved = 0, dropped = 0;
    var keepS = SHARDS.filter(function (s) { var fy = s.y - 1.1, room = BC.roomAt ? BC.roomAt(s.x, fy + 0.3, s.z) : null;
      if (room && STOREISH.test(room)) { dropped++; return false; }
      var g = floorAt(s.x, s.z, fy + 0.3), wet = W.lough !== undefined && g < W.lough - 0.05 && W.groundAt(s.x, s.z) < W.lough;
      if (!wet && Math.abs(g - fy) < 0.3 && !blockedAt(s.x, s.z, fy, 0.3) && !inDoorway(s.x, s.z, fy)) return true;
      var y0 = wet ? W.lough + 0.2 : fy, p = spotNear(s.x, s.z, y0, s.x, s.z, room, 6, 0.3);
      if (!p) { dropped++; return false; }
      s.x = p[0]; s.y = p[1] + 1.1; s.z = p[2]; moved++; return true; });
    SHARDS.length = 0; keepS.forEach(function (s) { SHARDS.push(s); });   // (the same array: the HUD and the save hold it)
    STATIONS.forEach(function (st) { if (!blockedAt(st.x, st.z, st.y, 0.2, [1, 2])) return; var p = spotNear(st.x, st.z, st.y, st.x, st.z, null, 3, 0.35); if (p) { st.x = p[0]; st.y = p[1]; st.z = p[2]; moved++; } });
    EGGS.forEach(function (e) { var gr = W.groundAt(e.x, e.z); if (e.y > gr - 0.5 && !(W.lough !== undefined && e.y < W.lough - 0.05)) return;
      var p = spotNear(e.x, e.z, Math.max(gr, W.lough || gr) + 0.05, e.x, e.z, null, 12, 0.4); if (p) { e.x = p[0]; e.y = p[1]; e.z = p[2]; moved++; } });
    if (window.console) console.log('game: settled', moved, 'moved,', dropped, 'dropped');
  }
  function placeTrials() {
    TRIALS.push(
      { id: 'boat', name: 'The Boat Club', x: 136.06, z: 57.68, hint: 'Go down to the Enniskillen Royal Boat Club on the river bank below the school.' },
      { id: 'gates', name: 'The Main Gates', x: -28.75, z: 194.51, hint: 'Walk down the drive to the main gates.' },
      { id: 'rugby', name: 'The Rugby Pavilion', x: -52.09, z: -491.55, hint: 'Head up Castle Lane to the rugby pavilion by the pitches.' }
    );
    TRIALS.forEach(function (t) { t.y = W.groundAt(t.x, t.z); });
  }

  // ---------------- scaffold climbs round the grounds (game only): a tower of boards to jump up, a data cache on its top deck ----------------
  //  (one in each part of the grounds where malware roams, on open, level grass - clear of the roads, paths, trees and buildings)
  var SCAF2 = null, SCAFS = [];
  function buildScaffolds() {
    var B = new BC.Builder(), BOX = BC.P.box(), CYL = BC.P.cyl(8), hex = BC.hex, MT = BC.MAT, STEEL = hex('#9aa3ab'), BOARD = hex('#9c7b4f'), TOE = hex('#e0b23a'), RAIL = hex('#d9dde0');
    var SITES = [['lawns', 'Front Lawns', -8, 55], ['drive', 'The Drive', -40, 130], ['shore', 'Boat Club Shore', 112, 55], ['fields', 'Eisenhower Fields', 62, -205], ['rugby', 'Rugby Pitches', -75, -420], ['busway', 'Bus Drop-off', -62, -200]];
    function clear(x, z) {
      if (W.inFoot && W.inFoot(x, z)) return false; if (W.waterDist && W.waterDist(x, z) < 4) return false;
      var g0 = W.groundAt(x, z), lo = g0, hi = g0;
      for (var a = 0; a < 8; a++) for (var r = 1.5; r <= 4.5; r += 1.5) { var px = x + Math.cos(a * 0.785) * r, pz = z + Math.sin(a * 0.785) * r, g = W.groundAt(px, pz); lo = Math.min(lo, g); hi = Math.max(hi, g);
        if (W.clsAt && W.clsAt(px, pz) > 2 && W.clsAt(px, pz) !== 7) return false; if (W.inFoot && W.inFoot(px, pz)) return false; }
      if (hi - lo > 1.0) return false;
      if (W.forest && W.forest.list && W.forest.list.some(function (t) { var tx = t.x !== undefined ? t.x : t[0], tz = t.z !== undefined ? t.z : t[2]; var rr = (t.r || 3) + 3.6; return Math.abs(tx - x) < rr && Math.abs(tz - z) < rr && Math.hypot(tx - x, tz - z) < rr; })) return false;   // (clear of every tree's canopy)
      return !RP.nearAll(x, z, 5.5).some(function (c) { var l = W.cols.local(c, x, z); return Math.abs(l[0]) < c.hw + 4.5 && Math.abs(l[1]) < c.hd + 4.5 && c.y1 > g0 - 0.5; });
    }
    SITES.forEach(function (st) {
      var spot = null; for (var k = 0; k < 140 && !spot; k++) { var a = k * 2.399, r = 2 + k * 0.45, x = st[2] + Math.cos(a) * r, z = st[3] + Math.sin(a) * r; if (clear(x, z)) spot = [x, z]; }
      if (!spot) return; var cx = spot[0], cz = spot[1], gy = W.groundAt(cx, cz);
      function bx(x, y, z, w, h, d, col, mat) { B.add(BOX, M4.trs(cx + x, gy + y, cz + z, 0, w, h, d), col, mat); }
      function tube(x, z, y0, y1) { B.add(CYL, M4.trs(cx + x, gy + (y0 + y1) / 2, cz + z, 0, 0.06, y1 - y0, 0.06), STEEL, MT.metal); }
      function col(x, z, hw, hd, y0, y1, kind) { var c = W.cols.add(cx + x, cz + z, hw, hd, 0, gy + y0, gy + y1, kind); c.game = true; return c; }
      // nine boards spiralling up round a tower, 0.7 m apart - a jump each - and the railed top deck at 7 m
      var BDS = [], MV = { 3: 1, 6: 2 };   // (boards 4 and 7 move: one slides out and back from the tower, one rides up and down)
      for (var i = 0; i < 9; i++) { var an = i * 1.4 + st[2] * 0.01; BDS.push([Math.cos(an) * 2.6, Math.sin(an) * 2.6, 0.7 * (i + 1), 0.85, an]); }
      var FIXG = BDS.filter(function (b, i) { return !MV[i]; });
      BDS.forEach(function (b, i) { var px = b[0], pz = b[1], h = b[2];
        if (MV[i] === 1) { addMover(cx + px, gy + h, cz + pz, 1.7, 1.7, Math.cos(b[4]), 0, Math.sin(b[4]), 0.8, 3.4, i); return; }
        if (MV[i] === 2) { addMover(cx + px, gy + h, cz + pz, 1.7, 1.7, 0, 1, 0, 0.45, 4.0, i); return; }
        bx(px, h - 0.04, pz, 1.7, 0.08, 1.7, BOARD, MT.wood); col(px, pz, 0.85, 0.85, h - 0.1, h, 3); bx(px, h + 0.02, pz, 1.3, 0.005, 0.1, TOE, MT.paint);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (o) { var tx = px + o[0] * 0.8, tz = pz + o[1] * 0.8; tube(tx, tz, poleBase(tx, tz, h, FIXG), h - 0.08); }); });
      var D = 7.0; bx(0, D - 0.08, 0, 2.6, 0.16, 2.6, BOARD, MT.wood); col(0, 0, 1.3, 1.3, D - 0.16, D, 3);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (o) { tube(o[0] * 1.25, o[1] * 1.25, 0, D + 1.1); });
      [[0, -1.27, 2.6, 0.06], [0, 1.27, 2.6, 0.06], [-1.27, 0, 0.06, 2.6]].forEach(function (rl) { bx(rl[0], D + 1.05, rl[1], rl[2], 0.06, rl[3], RAIL, MT.metal); bx(rl[0], D + 0.55, rl[1], rl[2], 0.05, rl[3], RAIL, MT.metal); col(rl[0], rl[1], rl[2] / 2 + 0.03, rl[3] / 2 + 0.03, D, D + 1.1, 8); });
      for (var hh = 2; hh < D; hh += 2) { bx(0, hh, -1.25, 2.5, 0.05, 0.05, STEEL, MT.metal); bx(-1.25, hh, 0, 0.05, 0.05, 2.5, STEEL, MT.metal); bx(1.25, hh, 0, 0.05, 0.05, 2.5, STEEL, MT.metal); }
      bx(0, D + 2.6, -1.25, 1.4, 0.7, 0.04, hex('#13294b'), MT.paint); bx(0, D + 2.6, -1.22, 1.2, 0.5, 0.01, hex('#ffd23f'), MT.paint);   // a flag: the climb's banner
      tube(0, -1.25, D, D + 3);
      SCAFS.push({ id: st[0], name: st[1], x: cx, z: cz, y: gy + D, gy: gy });
    });
    if (SCAFS.length) SCAF2 = R.upload(B); BC.SCAFS = SCAFS;
  }
  async function openCache(q) {
    if (G.flags['scaf_' + q.id]) { toast('📦 You have already emptied this data cache.'); return; }
    G.flags['scaf_' + q.id] = 1; q.done = true; reward(60, 40); sfx('coin');
    var n = SCAFS.filter(function (o) { return G.flags['scaf_' + o.id]; }).length;
    banner('Scaffold climb: ' + q.name, '📦 Data cache opened · +60 XP · +40 bits<small>' + n + ' of ' + SCAFS.length + ' scaffold climbs done</small>'); checkPassive(); save();
  }
  // ---------------- moving boards (v171): in every scaffold climb some boards slide to and fro, or ride up and down like a hoist -
  //  a board you stand on carries you with it. Drawn each frame; their colliders follow them (registered over the whole of the way
  //  they travel, so the grid always finds them) ----------------
  var MOVERS = [];
  function addMover(x, y, z, w, d, ax, ay, az, amp, per, ph) {
    var ex = Math.abs(ax) * amp, ez = Math.abs(az) * amp;
    var c = W.cols.add(x, z, w / 2 + ex, d / 2 + ez, 0, y - 0.1 - Math.abs(ay) * amp, y + Math.abs(ay) * amp, 3); c.game = true;   // (registered over its whole run)
    c.hw = w / 2; c.hd = d / 2; c.y0 = y - 0.1; c.y1 = y;
    var m = { c: c, x0: x, y0: y, z0: z, w: w, d: d, ax: ax, ay: ay, az: az, amp: amp, per: per, ph: ph }; MOVERS.push(m); return m; }
  function moversUpdate(me, dt, t) {
    MOVERS.forEach(function (m) { var c = m.c, k = Math.sin(t * 6.2832 / m.per + m.ph);
      var nx = m.x0 + m.ax * m.amp * k, ny = m.y0 + m.ay * m.amp * k, nz = m.z0 + m.az * m.amp * k, dx = nx - c.cx, dy = ny - c.y1, dz = nz - c.cz;
      if (gameOn && !me.fly && Math.abs(me.y - c.y1) < 0.12 && Math.abs(me.x - c.cx) < m.w / 2 + 0.15 && Math.abs(me.z - c.cz) < m.d / 2 + 0.15) { me.x += dx; me.z += dz; me.y += dy; }   // (it carries you)
      c.cx = nx; c.cz = nz; c.y1 = ny; c.y0 = ny - 0.1; });
  }
  function moversDraw() { var mc = R.meshCache; if (!mc.box) return;
    MOVERS.forEach(function (m) { var c = m.c;
      R.draw(mc.box, M4.trs(c.cx, c.y1 - 0.05, c.cz, 0, m.w, 0.1, m.d), [0.62, 0.48, 0.3], 0);
      [-1, 1].forEach(function (s) { R.draw(mc.box, M4.trs(c.cx + s * (m.w / 2 - 0.03), c.y1 - 0.12, c.cz, 0, 0.06, 0.14, m.d), [0.98, 0.78, 0.1], 0); R.draw(mc.box, M4.trs(c.cx, c.y1 - 0.12, c.cz + s * (m.d / 2 - 0.03), 0, m.w, 0.14, 0.06), [0.98, 0.78, 0.1], 0); });
      R.draw(mc.box, M4.trs(c.cx, c.y1 + 0.01, c.cz, 0, m.w - 0.4, 0.01, 0.12), [0.95, 0.75, 0.15], 0.6); });   // (yellow edges: a board that moves)
  }
  // a pole from a board's corner down to whatever is under it - the board below, or the ground - never through another board
  function poleBase(x, z, top, boards) { var b = 0; boards.forEach(function (q) { if (q[2] >= top - 0.05 || q[2] <= b) return; if (Math.abs(x - q[0]) <= q[3] + 0.05 && Math.abs(z - q[1]) <= q[3] + 0.05) b = q[2]; }); return b; }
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
    // (every fourth board moves - it slides along the way on, or rides up and down - and is drawn each frame; the rest stand on
    //  poles that come down to the board beneath them or to the ground, never through another board or across a jump)
    var MOVE = { 3: [1, 0, 0, 0.9, 3.6], 7: [0, 1, 0, 0.6, 4.2], 11: [0, 0, 1, 0.9, 3.8] }, FIXB = [];
    PLAT.forEach(function (p, i) { if (!MOVE[i]) FIXB.push([p[0], p[1], p[2], 0.95]); });
    PLAT.forEach(function (p, i) {
      var S2 = 1.9, H2 = S2 / 2;   // (boards 1.9 m square: a forgiving landing)
      if (MOVE[i]) { var mv = MOVE[i]; addMover(S.x + p[0], gy + p[2], S.z + p[1], S2, S2, mv[0], mv[1], mv[2], mv[3], mv[4], i); return; }
      bx(p[0], p[2] - 0.04, p[1], S2, 0.08, S2, BOARD, MT.wood); col(p[0], p[1], H2, H2, p[2] - 0.1, p[2], 3);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (o) { var tx = p[0] + o[0] * (H2 - 0.05), tz = p[1] + o[1] * (H2 - 0.05), b0 = poleBase(tx, tz, p[2], FIXB); tube(tx, tz, b0, p[2] - 0.08); });
      bx(p[0], p[2] - 0.2, p[1] - H2 + 0.02, S2, 0.06, 0.06, STEEL, MT.metal); bx(p[0], p[2] - 0.2, p[1] + H2 - 0.02, S2, 0.06, 0.06, STEEL, MT.metal);
      bx(p[0] - H2 + 0.02, p[2] - 0.2, p[1], 0.06, 0.06, S2, STEEL, MT.metal); bx(p[0] + H2 - 0.02, p[2] - 0.2, p[1], 0.06, 0.06, S2, STEEL, MT.metal);
      bx(p[0], p[2] + 0.02, p[1], S2 - 0.4, 0.005, 0.12, TOE, MT.paint);   // a yellow line: the way on
    });
    // the arena: a boarded deck across the tops of the ruined house's walls, railed, open where the scaffold arrives
    var X0 = -9.4, X1 = 9.4, Z0 = -12.0, Z1 = -4.4;
    bx((X0 + X1) / 2, DECK - 0.1, (Z0 + Z1) / 2, X1 - X0, 0.2, Z1 - Z0, BOARD, MT.wood); col((X0 + X1) / 2, (Z0 + Z1) / 2, (X1 - X0) / 2, (Z1 - Z0) / 2, DECK - 0.2, DECK, 3);
    for (var k = 0; k < 9; k++) bx(X0 + (k + 0.5) * (X1 - X0) / 9, DECK - 0.22, (Z0 + Z1) / 2, 0.12, 0.25, Z1 - Z0, STEEL, MT.metal);
    function rail(x0, z0, x1, z1) { var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = Math.max(0.06, Math.abs(x1 - x0)), d = Math.max(0.06, Math.abs(z1 - z0));
      bx(cx, DECK + 1.05, cz, w, 0.06, d, RAIL, MT.metal); bx(cx, DECK + 0.55, cz, w, 0.05, d, RAIL, MT.metal); col(cx, cz, w / 2 + 0.05, d / 2 + 0.05, DECK, DECK + 1.1, 8);
      var n = Math.max(1, Math.round(Math.max(w, d) / 2)); for (var i = 0; i <= n; i++) tube(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, DECK, DECK + 1.1); }
    rail(X0, Z0, X1, Z0); rail(X0, Z0, X0, Z1); rail(X1, Z0, X1, Z1); rail(X0, Z1, -4.6, Z1); rail(-2.4, Z1, X1, Z1);
    // (v181: the ruin stands lower than the deck - about 5-7.5 m, from photographs - so the deck stands on a scaffold frame of its own:
    //  standards every 2.35 m round its edge and down its middle, on the ground or the wall tops below, ledgers every 2 m, braces)
    (function () { function under(lx, lz) { var wx = S.x + lx, wz = S.z + lz, b = W.groundAt(wx, wz) - gy;
        RP.nearAll(wx, wz, 0.1).forEach(function (c) { if (c.kind !== 1 || c.game || c.y1 - gy > DECK - 0.6) return; var l = W.cols.local(c, wx, wz); if (Math.abs(l[0]) <= c.hw && Math.abs(l[1]) <= c.hd) b = Math.max(b, c.y1 - gy); });
        return b; }
      var xs = []; for (var x = X0; x <= X1 + 0.01; x += (X1 - X0) / 8) xs.push(x);
      [Z0, (Z0 + Z1) / 2, Z1].forEach(function (z, zi) { var bases = xs.map(function (x) { return under(x, z); });
        xs.forEach(function (x, k) { tube(x, z, bases[k], DECK - 0.22); });
        for (var h = Math.ceil((Math.min.apply(null, bases) + 1.2) / 2) * 2; h < DECK - 0.6; h += 2) {   // ledgers along each line
          xs.slice(0, -1).forEach(function (x, k) { if (h < Math.max(bases[k], bases[k + 1]) + 0.3) return; bx(x + (X1 - X0) / 16, h, z, (X1 - X0) / 8, 0.06, 0.06, STEEL, MT.metal); }); }
        if (zi !== 1) xs.slice(0, -1).forEach(function (x, k) { if (k % 2) return; var y0 = Math.max(bases[k], bases[k + 1]) + 0.4, y1 = DECK - 0.5, dx2 = (X1 - X0) / 8, Lb = Math.hypot(dx2, y1 - y0);   // (a brace across every other bay)
          if (y1 - y0 < 1) return; B.add(CYL, M4.trs(S.x + x + dx2 / 2, gy + (y0 + y1) / 2, S.z + z, 0, 0.05, Lb, 0.05, 0, -Math.atan2(dx2, y1 - y0)), STEEL, MT.metal); }); });
      [X0, X1].forEach(function (x) { var b0 = under(x, Z0), b1 = under(x, Z1); for (var h = Math.ceil((Math.max(b0, b1) + 1.2) / 2) * 2; h < DECK - 0.6; h += 2) bx(x, h, (Z0 + Z1) / 2, 0.06, 0.06, Z1 - Z0, STEEL, MT.metal); });
    })();
    // a flag of THE GLITCH, and floodlights on the arena
    tube(X1 - 0.4, Z0 + 0.4, DECK, DECK + 5); bx(X1 - 1.3, DECK + 4.4, Z0 + 0.4, 1.8, 1.0, 0.03, hex('#ff2d55'), MT.paint);
    SCAF = R.upload(B);
    BOSS = { x: S.x + 6, y: gy + DECK, z: S.z + -8.2, ry: -Math.PI / 2, hp: 8, max: 8, seed: 1,
      look: { body: 'mech', eyes: 'visor', hat: 'antenna', back: 'cape', pattern: 'belly', c1: '#1a0b14', c2: '#ff2d55', c3: '#ffcc00', iris: '#ff2d55', scale: 2.4 } };
  }

  // ---------------- the story: Byte City's whole story (game/js/story.js), played in the real school ----------------
  // Prologue, six chapters and the finale, every teacher's quest and mini-game, the side quests, the codex. Each quest step is a
  // talk, a mini-game (game/js/games.js), a place to reach, an item to fetch, or a count of things done (data packets, ICT
  // stations, pupils helped, Easter eggs, teachers' subject links, real CTF flags, paintings). Where Byte City's world had
  // something the real school has not (sky islands, rooftop beacons, gem trails) those side quests are left out.
  var S = BC.Story || { Q: {}, NPCS: [], CODEX: {}, SUBJECT_LINKS: {}, STATIONS: [] };
  // (v181: the real school has no bell tower - Byte City's does. In the replica the signal that flashes a strange message on its own
  //  is the big screen in the visitor foyer; Mrs Donald teaches Modern Languages. The story's text is changed here, not in Byte City)
  (function fixBellTower(o, seen) { if (!o || typeof o !== 'object' || seen.indexOf(o) >= 0) return; seen.push(o);
    Object.keys(o).forEach(function (k) { var v = o[k];
      if (typeof v === 'string') o[k] = v.replace(/Modern Languages · Bell tower/g, 'Modern Languages').replace(/up at the bell tower says it keeps/g, 'says the big screen in the foyer keeps')
        .replace(/The Bell tower Signal/g, 'The Foyer Screen Signal').replace(/the bell tower signal/gi, 'the foyer screen signal').replace(/the bell tower message/gi, 'the foyer screen message')
        .replace(/Bell Tower Scaffold/g, 'Castle Scaffold').replace(/bell tower/gi, 'foyer screen');
      else if (typeof v === 'object') fixBellTower(v, seen); }); })(S, []);
  // (in the replica the finale starts out on the estate: before the castle, break THE GLITCH's firewall at its three outposts - the
  //  Boat Club on the river, the rugby pavilion by the pitches and the Portora Gates - so the grounds are part of the main story)
  if (S.Q && S.Q.f_climb && !S.Q.f_trials) {
    S.Q.f_trials = { id: 'f_trials', title: 'Break the Firewall', ch: 7, main: true, spec: 'Finale · Firewall Trials', after: S.Q.f_climb.after,
      steps: [{ kind: 'talk', npc: 'mrb', hint: 'Talk to Mr Butler about THE GLITCH’s firewall.', say: [
          ['mrb', 'Cadet - THE GLITCH has walled itself up in Portora Castle behind a firewall, and it’s anchored at three outposts round the estate.'],
          ['mrb', 'One at the Boat Club down on the river, one at the rugby pavilion beside the pitches, and one at the main gates on Lough Shore Road.'],
          ['pix', 'Each one is a Firewall Trial: five questions, get four right and that part of the firewall comes down. I’ll mark them for you!'],
          ['mrb', 'Open the map (M) and look at the Grounds tab if you get lost. Off you go - and mind the malware in the grounds.']] },
        { kind: 'trials', n: 3, hint: 'Pass the three Firewall Trials: the Boat Club, the rugby pavilion and the main gates.' }],
      reward: { bits: 80, xp: 120 } };
    S.Q.f_climb.after = 'f_trials';
  }
  var NOT_HERE = { s_gems: 1, s_cores: 1, s_roof: 1 };
  function qs(id) { return G.q[id] || (G.q[id] = { s: 0, done: false, started: false }); }
  function done(id) { return !!(G.q && G.q[id] && G.q[id].done); }
  function available(Q) { return !NOT_HERE[Q.id] && (!Q.after || done(Q.after) || !!(G && G.q[Q.id] && G.q[Q.id].started)); }   // (a quest already under way stays open)
  function activeQuests() { return Object.keys(S.Q).map(function (k) { return S.Q[k]; }).filter(function (Q) { return available(Q) && !done(Q.id); }); }
  function mainQuest() { return activeQuests().filter(function (Q) { return Q.main; })[0] || null; }
  function tracked() { if (!G) return null; var t = G.track && S.Q[G.track]; if (t && available(t) && !done(t.id)) return t; return mainQuest() || activeQuests()[0] || null; }
  function stepOf(Q) { return Q ? Q.steps[qs(Q.id).s] : null; }
  function startNewQuests() {
    activeQuests().forEach(function (Q) { var st = qs(Q.id); if (!st.started) { st.started = true; if (Q.id !== 'p_arrive') banner(Q.side ? 'New side quest' : 'New quest', esc(Q.title)); } });
  }
  function advanceQ(Q) {
    var st = qs(Q.id); st.s++;
    if (st.s >= Q.steps.length) completeQuest(Q); else { sfx('good'); hudT = 0; }
    save();
  }
  function completeQuest(Q) {
    var st = qs(Q.id); st.done = true; var r = Q.reward || {}, bits = r.bits || 0, xp = r.xp || 0;
    reward(xp, bits);
    (r.codex || []).forEach(function (c) { G.codex[c] = Date.now(); });
    if (r.unlock !== undefined && r.unlock > G.unlocked) G.unlocked = r.unlock;
    if (r.item) G.owned[r.item] = 1;
    if (r.title) G.title = r.title;
    if (G.track === Q.id) G.track = null;
    sfx('quest');
    var rew = [bits ? '+' + bits + ' bits' : '', xp ? '+' + xp + ' XP' : '', (r.codex || []).length ? '📘 Codex: ' + r.codex.map(function (c) { return S.CODEX[c] ? S.CODEX[c].t : c; }).join(', ') : ''].filter(Boolean).join(' · ');
    banner('Quest complete: ' + Q.title, rew);
    if (Q.id === 'p_arrive') { var mb = npc('mrb'); if (mb && mb.home) { mb.x = mb.home[0]; mb.y = mb.home[1]; mb.z = mb.home[2]; mb.ry = mb.ry0 = mb.home[3]; } }
    if (Q.id === 'f_end') { G.done = true; setTimeout(function () { banner('THE GLITCH PROTOCOL · COMPLETE', 'ADA is restored · thanks for playing'); }, 2600); }
    if (Q.id === 'p_arrive' && BC.cine && BC.cine.titleCard && !(G.flags && G.flags.titleSeen)) {   // (v181: the title card, once the first quest's talk is over)
      G.flags.titleSeen = true; save(); var tw = setInterval(function () { if (BC.uiBusy && BC.uiBusy()) return; clearInterval(tw); setTimeout(function () { BC.cine.titleCard(startNewQuests); }, 600); }, 300);
    } else setTimeout(startNewQuests, 1800);
    hudT = 0;
  }
  function ctfSolved() { try { var d = JSON.parse(localStorage.getItem('mbctf-progress-v1') || '{}'); return Object.keys(d.solved || {}).filter(function (k) { return !(d.solved[k] && d.solved[k].r); }).length; } catch (e) { return 0; } }
  var LV_ORDER = ['ks3', 'y11', 'y12', 'as'];
  function stationOpen(o) { var me2 = LV_ORDER.indexOf(G && G.level); if (me2 < 0) me2 = 1; return !o.lv || o.lv.some(function (l) { return LV_ORDER.indexOf(l) <= me2; }); }
  function openStations() { return STATIONS.filter(stationOpen); }
  function stationsDone() { return openStations().filter(function (o) { return G.arcade[o.id] && G.arcade[o.id].done; }).length; }
  function tidyRoom(n) {   // a room's name off the plans' labels, without the area, the codes and the stray letters
    var t = String(n || '').split(/\s+/).filter(function (w) { return w && !/^\d+$/.test(w) && !/^\d+m2$/i.test(w) && !/^[A-Za-z]$/.test(w) && w !== '-'; }).join(' ');
    return /[aeiou][a-z]{2}/i.test(t) && /^[A-Z0-9]/.test(t) ? t : 'Classroom'; }
  function counterFor(kind) {
    if (kind === 'packets') return Object.keys(G.packets).length;
    if (kind === 'gallery') return G.gallery.length;
    if (kind === 'citizens') return Object.keys(G.citizens).length;
    if (kind === 'trials') return Object.keys(G.trials || {}).filter(function (k) { return G.trials[k]; }).length;
    if (kind === 'ctf') return ctfSolved();
    if (kind === 'stations') return stationsDone();
    if (kind === 'eggs') return Object.keys(G.flags).filter(function (k) { return k.indexOf('egg_') === 0; }).length;
    if (kind === 'links') return Object.keys(G.flags).filter(function (k) { return k.indexOf('link_') === 0; }).length;
    return 0;
  }
  function needOf(s) {   // (the pupils' questions: no more than there are named pupils in the school)
    if (s.kind === 'citizens') { var k = PUPILS.filter(function (p) { return p.named; }).length; return k ? Math.min(s.n, k) : s.n; }
    if (s.kind === 'stations') { var o = openStations().length; return o ? (s.n >= 22 ? o : Math.min(s.n, o)) : s.n; }   // ("every station": every one open at your level)
    return s.n; }
  function zoneCleared(id) { return (G.cleared && G.cleared[id]) || (G.malware === 'off'); }
  function zoneOf(id) { var Z = BC.Combat && BC.Combat.zones ? BC.Combat.zones() : []; return Z.filter(function (z) { return z.id === id; })[0]; }
  function checkPassive() {   // steps that complete by themselves
    if (!G) return;
    activeQuests().forEach(function (Q) {
      var s = stepOf(Q); if (!s) return;
      if (s.kind === 'clear') { if (zoneCleared(s.zone)) advanceQ(Q); return; }
      if (['packets', 'gallery', 'citizens', 'ctf', 'stations', 'links', 'eggs', 'trials'].indexOf(s.kind) >= 0 && counterFor(s.kind) >= needOf(s)) advanceQ(Q);
      else if (s.kind === 'fetch') { var fp = SPOT[s.at]; if (fp && Math.hypot(me.x - fp[0], me.z - fp[2]) < 2.6 && Math.abs(me.y - fp[1]) < 2.5) { G.inv[s.item] = 1; sfx('coin'); toast('🎒 You picked up: <b>' + (s.icon || '') + ' ' + esc(s.item) + '</b>'); advanceQ(Q); } }
      else if (s.kind === 'reach') { var p = SPOT[s.spot]; if (p && Math.hypot(me.x - p[0], me.z - p[2]) < (s.r || 4) && Math.abs(me.y - p[1]) < 3) advanceQ(Q); }
    });
  }
  function storey(y) { return y < -2 ? 'Level B1' : y < 2 ? 'Level 00' : y < 7 ? 'Level 01' : ''; }
  function whereOf(n) { if (!n) return ''; if (n.recep && Math.hypot(n.x - n.recep[0], n.z - n.recep[2]) < 1) return 'reception (Level 00)'; return (n.room ? 'the ' + n.room : SPOTNAME && n.spot && SPOTNAME[n.spot] ? SPOTNAME[n.spot] : 'the grounds') + (n.inside ? ' (' + storey(n.y) + ')' : ''); }
  function hintOf(Q) {
    if (!Q) return G && G.done ? 'Free roam: side quests, ICT stations, malware and data packets in your journal (J).' : '';
    var s = stepOf(Q); if (!s) return '';
    var n = s.npc ? npc(s.npc) : null;
    if (s.kind === 'talk') return 'Talk to ' + (n ? n.name : s.npc) + (n ? ' in ' + whereOf(n) : '') + '.';
    if (s.kind === 'game') return here(s.hint).replace(/\s*\(.*\)\s*$/, '') + (n ? ' · ' + n.name + ', ' + whereOf(n) : '');
    if (s.kind === 'reach') return s.spot === 'academy' ? 'Go in through the glazed visitor entrance to reception.' : s.spot === 'towerTop' ? 'Go down to Portora Castle by the water and climb the scaffolding inside it to the top.' : 'Go to the marked place.';
    if (s.kind === 'custom') return 'Use the Wardrobe Mirror in the foyer, beside reception, to choose your look.';
    if (s.kind === 'clear') { var zc = zoneOf(s.zone), left = zc ? BC.Combat.zoneAlive(zc) : 0; return 'Delete every piece of malware in ' + s.zone + (zc ? ' · ' + left + ' left' : '') + '. Deleted malware stays deleted.'; }
    if (s.kind === 'fetch') return 'Find the ' + (s.icon || '') + ' ' + s.item + ' · ' + (SPOTNAME[s.at] || '') + '.';
    var nn = needOf(s), c = Math.min(counterFor(s.kind), nn);
    if (s.kind === 'trials') { var tn = TRIALS.filter(function (t) { return !(G.trials || {})[t.id]; }).map(function (t) { return t.name; });
      return 'Pass the Firewall Trials · ' + counterFor('trials') + '/' + s.n + (tn.length ? ' · still to do: ' + tn.join(', ') : ''); }
    var what = { packets: 'glowing data packets (round the school and grounds)', stations: 'ICT stations (the glowing cabinets in the classrooms)', citizens: 'pupils’ questions (pupils with a ? in the classrooms)', ctf: 'challenges on the real CTF board (notice board in the foyer)', eggs: 'Easter eggs hidden round the school and grounds', links: 'teachers: ask how their subject uses Digital Technology (💡)', gallery: 'paintings in Miss Brady’s Pixel Studio (2D Classroom)' }[s.kind] || s.kind;
    return (s.kind === 'links' ? 'Ask ' + s.n + ' ' : (s.kind === 'gallery' ? 'Paint ' : s.kind === 'citizens' ? 'Answer ' : s.kind === 'stations' ? 'Complete ' : s.kind === 'ctf' ? 'Solve ' : 'Find ') + nn + ' ') + what + ' · ' + c + '/' + nn;
  }
  function targetOf(Q) {
    var s = stepOf(Q); if (!s) return null;
    function near(list) { var b = null, bd = 1e9; list.forEach(function (o) { var d = Math.hypot(o.x - me.x, o.z - me.z) + Math.abs(o.y - me.y) * 3; if (d < bd) { bd = d; b = o; } }); return b ? [b.x, b.y, b.z] : null; }
    if (s.npc) { var n = npc(s.npc); return n ? [n.x, n.y, n.z] : null; }
    if (s.kind === 'custom') { var w = npc('wardrobe'); return w ? [w.x, w.y, w.z] : null; }
    if (s.kind === 'clear') { var zc = zoneOf(s.zone); if (!zc) return null; var en = BC.Combat.enemies().filter(function (e) { return e.zone === zc && e.alive && !e.t.minion; }); return en.length ? near(en) : [zc.cx, W.groundAt(zc.cx, zc.cz), zc.cz]; }
    if (s.kind === 'reach' || s.kind === 'fetch') { var p = SPOT[s.spot || s.at]; return p ? [p[0], p[1], p[2]] : null; }
    if (s.kind === 'trials') return near(TRIALS.filter(function (t) { return !(G.trials || {})[t.id]; }));
    if (s.kind === 'packets') return near(SHARDS.filter(function (o) { return !G.packets[o.i]; }));
    if (s.kind === 'citizens') return near(PUPILS.filter(function (o) { return o.named && !G.citizens[o.id]; }));
    if (s.kind === 'stations') return near(openStations().filter(function (o) { return !(G.arcade[o.id] && G.arcade[o.id].done); }));
    if (s.kind === 'eggs') return near(EGGS.filter(function (o) { return !G.flags['egg_' + o.id]; }));
    if (s.kind === 'links') return near(NPCS.filter(function (o) { return S.SUBJECT_LINKS[o.id] && !G.flags['link_' + o.id]; }));
    if (s.kind === 'ctf') { var b = npc('board'); return b ? [b.x, b.y, b.z] : null; }
    if (s.kind === 'gallery') { var h = npc('hue'); return h ? [h.x, h.y, h.z] : null; }
    return null;
  }
  function target() { return G ? targetOf(tracked()) : null; }
  function pendingFor(id) { if (!G) return null; var list = activeQuests(); for (var i = 0; i < list.length; i++) { var s = stepOf(list[i]); if (s && s.npc === id) return list[i]; } return null; }
  function npcVisible(n) { if (n.kind === 'pupil' && !n.named) return false;   // (only pupils named from the CTF's list)
    if (!G) return true; if (n.id === 'glitch') return !done('f_boss') && done('f_climb'); if (n.id === 'ada') return done('f_boss'); if (n.id === 'bandit') return done('c_cipher'); return true; }
  function npc(id) { return NPCS.filter(function (n) { return n.id === id; })[0]; }

  // ---------------- sounds (the mini-games' tiny synth) ----------------
  if (!BC.Audio) BC.Audio = (function () {
    var ctx = null;
    function ac() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ctx && ctx.state === 'suspended') ctx.resume(); return ctx; }
    function tone(f, d, type, vol, slide, delay) { var c = ac(); if (!c) return; var t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
      g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02); }
    var lib = { click: function () { tone(660, 0.05, 'square', 0.04); }, good: function () { tone(660, 0.1, 'triangle', 0.12); tone(990, 0.16, 'triangle', 0.12, 0, 0.08); },
      bad: function () { tone(220, 0.22, 'sawtooth', 0.07, 140); }, win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.12, 0, i * 0.1); }); },
      coin: function () { tone(988, 0.07, 'square', 0.06); tone(1319, 0.18, 'square', 0.06, 0, 0.06); }, jump: function () { tone(300, 0.15, 'sine', 0.08, 600); },
      hit: function () { tone(140, 0.12, 'square', 0.1, 60); tone(880, 0.2, 'triangle', 0.1, 1760, 0.05); }, talk: function () { tone(440 + Math.random() * 200, 0.04, 'square', 0.025); },
      quest: function () { [392, 523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.1, 0, i * 0.09); }); },
      glitch: function () { for (var i = 0; i < 6; i++) tone(80 + Math.random() * 900, 0.06, 'sawtooth', 0.05, 0, i * 0.05); }, splash: function () { tone(400, 0.4, 'sine', 0.1, 80); }, ach: function () { [523.3, 659.3, 784, 1046.5].forEach(function (f, i) { tone(f, 0.22 + i * 0.05, 'triangle', 0.075, 0, i * 0.085); }); tone(1568, 0.5, 'sine', 0.03, 0, 0.36); }, title: function () { tone(55, 6.5, 'sine', 0.12); [[220, 0.2], [277.2, 0.9], [329.6, 1.6], [440, 2.3], [554.4, 3.1]].forEach(function (q) { tone(q[0], 6.2 - q[1], 'triangle', 0.045, 0, q[1]); }); [880, 1108.7, 1318.5, 1760].forEach(function (f, i) { tone(f, 1.6, 'sine', 0.03, 0, 3.4 + i * 0.22); }); }, rise: function () { tone(55, 0.7, 'sawtooth', 0.05, 150); tone(140, 0.5, 'triangle', 0.05, 520, 0.35); tone(980, 0.25, 'sine', 0.04, 1500, 0.8); }, boing: function () { tone(180, 0.35, 'sine', 0.14, 720); } };
    return { play: function (n) { if (lib[n]) try { lib[n](); } catch (e) { } }, set: function () { }, unlock: ac };
  })();
  function sfx(n) { if (BC.Audio) BC.Audio.play(n); }
  BC.qbankNow = function () { return (BC.QBANK || []).filter(function (q) { return !q.unit4 || (G && G.unlocked >= 6) || u4(); }); };

  // ---------------- dialogue with speakers (the story's lines: [speaker, html]; 'fx' lines are effects) ----------------
  function speaker(id) {
    if (id && typeof id === 'object') return { name: id.name, role: id.role || 'Pupil' };
    if (id === 'me') return { name: 'You', role: 'Cyber Cadet', id: 'me' };
    if (id === 'pix') return { name: 'PIXEL', role: 'Your drone companion', id: 'pix' };
    var n = npc(id); if (n) return { name: n.name, role: n.role, id: n.id };
    var d = (S.NPCS || []).filter(function (x) { return x.id === id; })[0]; return d ? { name: d.name, role: d.role } : { name: String(id), role: '' };
  }
  function fx(kind) {
    if (kind === 'flicker') { sfx('glitch'); var f = el('div', { style: 'position:fixed;inset:0;z-index:19;background:#fff;opacity:.85;pointer-events:none;transition:opacity .9s' }); setTimeout(function () { f.style.opacity = 0; }, 60); setTimeout(function () { f.remove(); }, 1000); }
    else if (kind === 'pixel') { G.flags.pixel = 1; sfx('win'); toast('🛸 <b>PIXEL</b> has joined you - your drone companion.'); }
    else if (kind === 'restore') { sfx('quest'); banner('ADA restored', 'The school’s systems are coming back online'); }
    else if (kind === 'confetti') { sfx('win'); toast('🎉🎉🎉'); }
  }
  var HERE = [
    [/Hub-Bot in the middle of the STEAM Block runs our network\./, 'Hub-Bot runs our network from the ICT Hub - a cupboard of server cabinets on the ground floor.'],
    [/from the server racks by the STEAM Block/, 'from the server cabinets in an ICT Hub']];
  function here(t) { HERE.forEach(function (h) { t = t.replace(h[0], h[1]); }); return t; }
  async function dialog(lines, choices) {
    var r = 0, shown = lines.filter(function (l) { return l[0] !== 'fx'; }).length, k = 0;
    for (var i = 0; i < lines.length; i++) { var L0 = lines[i];
      if (L0[0] === 'fx') { fx(L0[1]); continue; }
      k++; r = await talkBox(speaker(L0[0]), here(L0[1]), k === shown ? choices : null); }
    return r;
  }
  function gameIntro(g) {
    return ({ binary: 'Ready to relabel the containers?', hex: 'Here are the manifests - ready?', ascii: 'Shall we decode the signal?', bitmap: 'Ready to restore the paintings?', sound: 'Let’s fix that sound. Ready?', compress: 'Ready to squeeze some files?', boss: 'This is it, Cadet. Ready?' })[g] || 'Ready to give it a go?';
  }
  async function playGame(g) { if (!BC.Games || !BC.Games[g]) { toast('This activity is missing.'); return false; } busy++; try { return !!(await BC.Games[g]()); } finally { busy--; } }

  // ---------------- people and things of the story, placed in the real school ----------------
  // (the teachers stand in their own departments' rooms; the rest of Byte City's cast where they fit in the new school)
  var SR = (BC.SCHOOL && BC.SCHOOL.rooms) || [], SPOT = {}, SPOTNAME = {}, STATIONS = [], EGGS = [], PUPIL_Q = 0;
  function srName(x, y, z) {   // the room schedule's name for the room a point is in (its label nearest, among the rooms whose extent holds it)
    var best = null, bd = 1e9; SR.forEach(function (r) { var b = r[4]; if (!b || Math.abs(r[2] - y) > 1.2 || x < b[0] || x > b[2] || z < b[1] || z > b[3]) return; var d = Math.hypot(r[0] - x, r[1] - z); if (d < bd) { bd = d; best = r[3]; } }); return best; }
  function roomsNamed(name, y) { return SR.filter(function (r) { return r[3] === name && (y == null || Math.abs(r[2] - y) < 0.5); }); }
  function fitRoomNear(x, y, z, name) { var best = null, bd = 5;
    // (the fitted room of that name first - a room's label can stand well away from the middle of a big room, so up to 14 m)
    if (name) { var bn = 14; (W.rooms || []).forEach(function (r) { var d = Math.hypot(r.x - x, r.z - z); if (r.front && r.desk && r.name === name && Math.abs(r.y - y) < 0.5 && d < bn && !USED_FIT[r.x + ',' + r.z]) { bn = d; best = r; } }); if (best) { USED_FIT[best.x + ',' + best.z] = 1; return best; } }
    (W.rooms || []).forEach(function (r) { var d = Math.hypot(r.x - x, r.z - z); if (r.front && Math.abs(r.y - y) < 0.5 && d < bd) { bd = d; best = r; } }); return best; }
  var USED_FIT = {};
  // (every teacher in a classroom of their own subject, at the teacher's desk. The drawings have no Geography classroom - only its
  //  resource room - so the three geographers teach in the humanities' History classrooms beside it; Mr Johnston teaches Technology in
  //  Systems and Design, Mr Glass Digital Technology in the ground-floor ICT Classroom, Mr Gallagher Economics in the Classroom)
  var PLACE = { mrb: ['ICT Classroom', 4.15], cipher: ['ICT Classroom', 0], sampla: ['Music Classroom'], hue: ['2D Classroom'], ohm: ['Manufacture Room'], zip: ['Business Studies'],
    chip: ['Physics Classroom'], mag: ['Chemistry Classroom'], patch: ['Biology Classroom'], hogg: ['Biology Classroom'], tcp: ['English Classroom'], penny: ['English Classroom'], dot: ['Maths Classroom'],
    hexer: ['Maths Classroom'], loop: ['Maths Classroom'], rhea: ['History Classroom'], nimbus: ['History Classroom'], morse: ['Languages Classroom'], judge: ['History Classroom'],
    dpo: ['History Classroom'], dojo: ['PE Classroom'], val: ['Physics Classroom'], trace: ['Sixth Form Annex'], reed: ['RE Classroom'], kernel: ['Systems and Design'], bolt: ['Classroom'] };
  var USED_ROOM = {};
  function roomSpot(name, y, alt, off) {   // a free spot in the named room (the next of that name not yet used by a teacher)
    var list = roomsNamed(name, y); if (!list.length && alt) list = roomsNamed(alt, y); if (!list.length) return null;
    var r = list.filter(function (q) { return !USED_ROOM[q.join()]; })[0] || list[0]; USED_ROOM[r.join()] = 1;
    var fr = fitRoomNear(r[0], r[2], r[1], off ? null : name), room = BC.roomAt ? BC.roomAt(r[0], r[2], r[1]) : null, p = null, ry = 0;
    if (fr && fr.desk && !off) { var il = Math.hypot(fr.inn[0], fr.inn[1]) || 1, ix = fr.inn[0] / il, iz = fr.inn[1] / il;   // (at the teacher's desk: in the chair's place behind it, facing the class)
      var bx = fr.desk[0] - ix * 0.8, bz = fr.desk[1] - iz * 0.8, droom = BC.roomAt ? BC.roomAt(bx, r[2], bz) : room;   // (seen from the desk's own room - the label can stand behind a screen)
      p = spotNear(bx, bz, r[2], fr.desk[0] + ix * 0.6, fr.desk[1] + iz * 0.6, droom || room, 1.4, 0.25); ry = Math.atan2(ix, iz); }
    if (!p && fr && !off) { var fx0 = fr.front[0] + fr.inn[0] * 1.25 + fr.side[0] * 1.5, fz0 = fr.front[1] + fr.inn[1] * 1.25 + fr.side[1] * 1.5; p = spotNear(fx0, fz0, r[2], r[0], r[1], room, 4.5); ry = Math.atan2(fr.inn[0], fr.inn[1]); }
    if (!p) { var ox = off ? Math.sin(off) * 2.2 : 0, oz = off ? Math.cos(off) * 2.2 : 0; p = spotNear(r[0] + ox, r[1] + oz, r[2], r[0], r[1], room, 6); if (p) ry = Math.atan2(r[0] - p[0], r[1] - p[2]); }
    if (!p) p = [r[0], floorAt(r[0], r[1], r[2] + 0.3), r[1]];
    return { p: take(p), ry: ry, room: name, inside: true };
  }
  function outside(x, z) { return { p: take([x, floorAt(x, z, W.groundAt(x, z) + 1.5), z]), ry: 0, room: '', inside: false }; }
  function placeStory() {
    // where the story's places are in the real school
    // the foyer: the open hall west of the General Office, whose hatch is reception (the visitor entrance's doors open into it from the south)
    var recL = W.labels.filter(function (l) { return /General Office/.test(l[4] || '') && l[2] < 1; })[0];
    var foyer = recL ? [recL[0] - 9.5, recL[1] - 1.5] : roomsNamed('Foyer and Display', 0)[0];
    function rp(name, y, label) { var r = roomsNamed(name, y)[0]; if (!r) return; var room = BC.roomAt ? BC.roomAt(r[0], r[2], r[1]) : null, p = spotNear(r[0], r[1], r[2], r[0], r[1], room, 6, 0.3) || [r[0], floorAt(r[0], r[1], r[2] + 0.3), r[1]]; return { p: p, label: label }; }
    var CS = BC.ESTATE_SITES && BC.ESTATE_SITES.castle;
    var sp = {
      academy: foyer ? { p: [foyer[0], 0, foyer[1]], label: 'reception, inside the visitor entrance' } : null,
      recycle: rp('Kitchen', 0, 'by the bins in the Kitchen behind the Dining Room'), softshop: rp('Technician\'s Room', 0, 'in the Technician’s Room'),
      bank: rp('General Office', 0, 'in the General Office (reception)'), sports: (function () { var d = roomsNamed('Dining Room', 0)[0], room = d && BC.roomAt ? BC.roomAt(d[0], 0, d[1]) : null, p = d ? spotNear(-51.5, -91.7, 0, -51.5, -91.7, room, 3, 0.4) : null; return p ? { p: take(p), label: 'by the Dining Room’s glass wall over the Sports Hall' } : null; })(),
      servers: (function () { var k = RACKS.filter(function (q) { return Math.abs(q.y) < 1; })[1] || RACKS[0]; if (!k) return null; return { p: [k.front[0], k.front[1], k.front[2]], label: 'at the server cabinets in the ICT Hub (' + storey(k.y) + ')' }; })(),
      lab: rp('ICT Classroom', 4.15, 'in the ICT Classroom on Level 01'), library: rp('Sixth Form Annex', 4.15, 'in the Sixth Form Annex (the study library)'),
      solarfarm: { p: [-12, W.groundAt(-12, 38) + 0.1, 38], label: 'on the lawn in front of the school' }, pitches: { p: [-70.83, W.groundAt(-70.83, -472.91) + 0.1, -472.91], label: 'by the rugby pitches, beside the pavilion on Castle Lane' },
      gate: { p: [-30.06, W.groundAt(-30.06, 181.47) + 0.1, 181.47], label: 'at the main gates, at the end of the drive' },
      towerTop: CS && BOSS ? { p: [BOSS.x - 3, BOSS.y, BOSS.z], label: 'the top of Portora Castle' } : null };
    Object.keys(sp).forEach(function (k) { if (sp[k]) { SPOT[k] = sp[k].p; SPOTNAME[k] = sp[k].label; } });
    // the story's cast who are not teachers
    var EXTRA = { unit7: ['Manufacture Room', null, 2.1], bandit: ['Interview Room'], pete: ['Dining Room', null, 1.2], owen: ['Reprographics'], sorter: ['Kitchen'],
      yt1: ['Chill-Out Room'], yt2: ['Sixth Form Annex', null, 2.6], yt3: ['Computer Graphics', null, 3.7], shop: ['Dining Room', null, 4.4] };
    var info0 = function (id) { return (S.NPCS || []).filter(function (x) { return x.id === id; })[0]; };
    function add(id, at, kind) { var d = info0(id); if (!d || !at) return; NPCS.push({ id: id, kind: kind || 'story', name: d.name, role: d.role, look: d.look || {}, idle: d.idle || [], x: at.p[0], y: at.p[1], z: at.p[2], ry: at.ry, ry0: at.ry, seed: Math.random() * 10, room: at.room, inside: at.inside, object: !!d.object }); }
    Object.keys(EXTRA).forEach(function (id) { var e = EXTRA[id]; USED_ROOM = {}; add(id, roomSpot(e[0], e[1], null, e[2])); });
    // (the foyer's notice board, kiosk and wardrobe mirror stand back to its walls - a solid stretch, clear of doorways and openings -
    //  facing into the foyer, the nearest first)
    function wallSpotNear(cx, cz, y, room, R) { var DL = (W.doors && W.doors.list) || [], best = null;
      for (var k = 0; k < 48; k++) { var t = k * Math.PI / 24, n = [Math.sin(t), Math.cos(t)], tg = [n[1], -n[0]], f = -1;
        for (var q = 0.8; q < R; q += 0.05) if (solidAt(cx + n[0] * q, cz + n[1] * q, y + 1.0)) { f = q; break; }
        if (f < 0) continue;
        var px = cx + n[0] * (f - 0.33), pz = cz + n[1] * (f - 0.33);
        if ([-0.8, -0.4, 0, 0.4, 0.8].some(function (o) { return !solidAt(px + n[0] * 0.5 + tg[0] * o, pz + n[1] * 0.5 + tg[1] * o, y + 1.0); })) continue;
        if (DL.some(function (d) { return Math.abs(d.y - y) < 1 && Math.hypot(d.x - px, d.z - pz) < 1.6 + d.len / 2; }) || openingNear(px, pz, y, n, tg)) continue;
        if (TAKEN.some(function (o) { return Math.abs(o[1] - y) < 1 && Math.hypot(o[0] - px, o[2] - pz) < 1.8; })) continue;
        if (!standOK(px, pz, y, room, 0.35)) continue;
        if (!best || f < best.f) best = { f: f, p: [px, floorAt(px, pz, y + 0.3), pz], ry: Math.atan2(-n[0], -n[1]) }; }
      return best; }
    // (v181: the foyer's one solid wall is its north wall - the two stores' south wall, z -42.74, x -52.2 to -42.8, no doors (Level 00
    //  plan): the notice boards hang on it, the wardrobe mirror and the kiosk stand against it at either end)
    var FW = { wardrobe: -51.4, board: -47.4, kiosk: -43.6 }, fwz = -42.74;
    if (foyer && solidAt(-47.4, fwz - 0.12, 1.2) && solidAt(-51.4, fwz - 0.12, 1.2) && solidAt(-43.6, fwz - 0.12, 1.2) && !solidAt(-47.4, fwz + 0.25, 1.2)) {
      Object.keys(FW).forEach(function (id) { var px = FW[id], pz = fwz + 0.33; add(id, { p: take([px, floorAt(px, pz, 0.3), pz]), ry: 0, room: 'Foyer', inside: true }, 'object'); var o = NPCS[NPCS.length - 1]; if (o && o.id === id) o.wall = true; });
      foyer = null; }
    if (foyer) { ['board', 'kiosk', 'wardrobe'].forEach(function (id) { var room = BC.roomAt ? BC.roomAt(foyer[0], 0, foyer[1]) : null, w = wallSpotNear(foyer[0], foyer[1], 0, room, 9);
      if (w) add(id, { p: take(w.p), ry: w.ry, room: 'Foyer', inside: true }, 'object');
      else { var p = spotNear(foyer[0], foyer[1], 0, foyer[0], foyer[1], room, 6, 0.5); if (p) add(id, { p: take(p), ry: Math.atan2(foyer[0] - p[0], foyer[1] - p[2]), room: 'Foyer', inside: true }, 'object'); } }); }
    var court = RELAYS.filter(function (r) { return r.id === 'court'; })[0]; if (court) add('warden', outside(court.x + 3, court.z - 2.5));
    if (BOSS) { add('glitch', { p: [BOSS.x, BOSS.y, BOSS.z], ry: BOSS.ry, room: 'top of Portora Castle', inside: false }, 'boss'); add('ada', { p: [BOSS.x - 1.5, BOSS.y, BOSS.z + 1.2], ry: -Math.PI / 2, room: 'top of Portora Castle', inside: false }); }
    // the ICT stations: an arcade cabinet each, in the classrooms
    var rooms = (W.rooms || []).filter(function (r) { return r.front && /class|ict|art/.test(r.cls) && !offLimits(r.x, r.y, r.z) && !/Store|Tank|Plant|Boiler|Switch|Ref\./.test(r.name || '') && !(r.x > -38 && r.x < 21 && r.z > -32.6 && r.z < -4); });   // (the new build's classrooms: not Portora House)
    // (a cabinet goes in the room its station names where there is one - the Sixth Form Annex for the AS ones, the ICT rooms for the
    //  Year 12 programming ones, the PE classroom down at Level B1 for health and safety - otherwise in the next classroom round;
    //  several to a room stand side by side along its back wall)
    var inRoom = {};
    function roomByName(nm) { var c = []; SR.forEach(function (q) { if (q[3] !== nm) return; var b = q[4], f = null, bd = 1e9;   // (the fitted room inside the schedule's extent for it, nearest its label)
        (W.rooms || []).forEach(function (r) { if (!r.front || Math.abs(r.y - q[2]) > 0.5) return; var inb = b && r.x > b[0] && r.x < b[2] && r.z > b[1] && r.z < b[3], d = Math.hypot(r.x - q[0], r.z - q[1]); if ((inb || d < 6) && d < bd) { bd = d; f = r; } });
        if (f && c.indexOf(f) < 0) c.push(f); }); return c; }
    (S.STATIONS || []).forEach(function (st, i) {
      // (its named room first - each of that name in turn - then the classrooms round the school, until one has a free stretch of wall)
      var cand = st[6] ? roomByName(st[6]) : [], order = [], r = null, p = null;
      if (cand.length) { var c0 = (inRoom[st[6]] || 0); for (var q = 0; q < cand.length; q++) order.push(cand[(c0 + q) % cand.length]); inRoom[st[6]] = c0 + 1; }
      for (q = 0; q < rooms.length; q++) order.push(rooms[(i * 7 + 3 + q) % rooms.length]);
      for (q = 0; q < order.length && !p; q++) { r = order[q]; if ((r.__st || 0) >= 2) continue; var room = BC.roomAt ? BC.roomAt(r.x, r.y, r.z) : null; p = cabinetSpot(r, room); }
      if (!p) return; r.__st = (r.__st || 0) + 1; take(p);
      STATIONS.push({ id: st[0], name: st[1], topic: st[2], pass: st[4], lv: (st[5] || 'ks3 y11 y12 as').split(' '), x: p[0], y: p[1], z: p[2], ry: p[3] != null ? p[3] : Math.atan2(r.x - p[0], r.z - p[2]), room: srName(p[0], p[1], p[2]) || tidyRoom(r.name) });
    });
    // Mr Butler's Easter eggs: his other apps, hidden round the school
    var EG = [
      ['ergslive', '🏉 ERGS Live scoreboard', 'Dining Room', 0, 'https://popcorn483.github.io/ergs-live/', '🏉 Open ERGS Live', ['ERGS 1st XV vs The Glitch: 42 – 0. Full time.', 'This scoreboard runs on ERGS Live - the real rugby app for live scores and Team of the Week.']],
      ['ctfpc', '🚩 Mr B’s CTF terminal', 'ICT Classroom', 0, '../index.html', '🚩 Open Mr B’s CTF', ['Someone left this PC logged in to Mr B’s CTF. Flags everywhere. Lovely.', 'The real CTF has hundreds of challenges - and every flag you capture there counts towards the “Real Flags” quest.']],
      ['dtapp', '📘 Digital Technology App', 'ICT Classroom', 4.15, 'https://popcorn483.github.io/ergsDigitalTechnology', '📘 Open the revision app', ['This screen is open on the ERGS Digital Technology App - revision notes, quizzes and past-paper practice for the whole GCSE.', 'Rumour has it pupils who use it regularly get better results. The rumour is called “evidence”.']],
      ['byteception', '🖥️ A very confusing PC', 'Computer Graphics', 4.15, null, null, ['This computer is running Byte City. Inside Byte City. On which there is a computer running Byte City.', 'Please do not think about this too hard. PIXEL has already crashed twice.']],
      ['newsletter', '📰 Staff noticeboard', 'Staff Room', 4.15, null, null, ['“ERGS Digital Skills & AI - the latest issue is out! This week: 5 ways to save time with AI (that aren’t cheating).”', 'Underneath, in pen: “Who keeps taking the good stapler?”']],
      ['mug', '☕ Mr Butler’s mug', 'General Office', 0, null, null, ['“WORLD’S OKAYEST CODER”. It’s still warm.', 'There’s a sticky note on it: “Do not use the staffroom kettle - it’s on the IoT network and NullSec turned it into a crypto miner.”']],
      ['wilde', '📜 Old Portora plaque', '@castle', 0, null, null, ['“Oscar Wilde (1854–1900) and Samuel Beckett (1906–1989) were both pupils at Portora Royal School.”', 'Wilde once wrote: “I can resist everything except temptation.” The Glitch says the same about unpatched software.']],
      ['medallion', '🏉 Medallion XV training', '@medallion', 0, null, null, ['The Medallion XV are running a passing drill on the near pitch. “Hands up, call it early, pass it flat!”', 'The Medallion Shield is the biggest schools’ rugby cup for under-16s in Ulster - and it has been played for since 1910.']],
      ['rowers', '🚣 The crew’s outing', '@rowers', 0, null, null, ['A crew from the boat club carries their eight down to the pontoon - eight rowers and a cox, the boat upside down on their shoulders.', '“Hands on! Up to shoulders - ready - lift!” The river below Portora is where the school has rowed for well over a century.']],
      ['goldball', '🏆 Golden rugby ball', '@rugby', 0, null, null, ['A golden rugby ball, left by the rugby pavilion. Nobody knows how it got here.', 'Engraved on it: “ERGS 1st XV - still undefeated (against robots)”.']],
      ['duck', '🦆 The debugging duck', 'ICT Classroom', 4.15, null, null, ['A rubber duck in a tiny hi-vis vest. A label says: “Explain your code to me. Line. By. Line.”', 'Rubber-duck debugging is real: saying what each line does out loud finds the bug most of the time. The rest of the time the duck just judges you.']],
      ['biscuits', '🍪 The secret biscuit tin', 'Staff Room', 4.15, null, null, ['A biscuit tin hidden behind the kettle, labelled “PE DEPARTMENT RECEIPTS”. It contains three chocolate digestives.', 'There were forty on Monday. Nobody will say what happened. Encrypt your biscuits.']],
      ['printer', '🖨️ The Reprographics printer', 'Reprographics', 0, null, null, ['A sticky note on the printer: “PC LOAD LETTER”. Underneath, in three different pens: “what does that MEAN”.', 'Printers are output devices. This one mostly outputs error messages.']],
      ['socks', '🧦 Lost property', 'PE Classroom', -4.15, null, null, ['The lost property box: fourteen left socks, a gum shield, and a calculator still showing 0.1 + 0.2 = 0.30000000000000004.', 'That last one is a real floating-point rounding error. The socks are a mystery nobody in Computer Science can solve.']],
      ['wifi', '📶 The Wi-Fi sweet spot', 'Dining Room', 0, null, null, ['A worn patch of floor by the window. Full Wi-Fi bars, here and only here. Every Year 8 in the school knows it.', 'Signal strength drops with distance and walls - that is why big buildings need lots of access points.']]];
    EG.forEach(function (e) {
      var at = null;
      if (e[2] === '@castle' && CASTLE) at = outside(CASTLE.x + 4, CASTLE.z + 14);
      else if (e[2] === '@medallion') { var M = scenePts().coach; if (M) at = outside(M[0], M[1]); }
      else if (e[2] === '@rowers') { var Rw = scenePts().pontoon; if (Rw) at = outside(Rw[0], Rw[1]); }   // (on the hard standing above the pontoon, where the crew pass)
      else if (e[2] === '@rugby') { var rg = RELAYS.filter(function (r) { return r.id === 'rugby'; })[0]; if (rg) at = outside(rg.x - 4, rg.z + 3); }
      else { var rr0 = roomsNamed(e[2], e[3] || null)[0];   // (indoors: on a little stand back against a solid stretch of the room's wall, not floating in the middle of it)
        if (rr0) { var rm0 = BC.roomAt ? BC.roomAt(rr0[0], rr0[2], rr0[1]) : null, ws = wallSpotNear(rr0[0], rr0[1], rr0[2], rm0, 9); if (ws) at = { p: take(ws.p), ry: ws.ry, room: e[2], inside: true }; }
        if (!at) { USED_ROOM = {}; at = roomSpot(e[2], e[3], null, 1.3 + EGGS.length); } }
      if (at) EGGS.push({ id: e[0], name: e[1], url: e[4], btn: e[5], lines: e[6], x: at.p[0], y: at.p[1], z: at.p[2] });
    });
  }

  // ---------------- talking ----------------
  async function talkTo(n) {
    n.talking = true; var who = { name: n.name, role: n.role, id: n.id };
    try {
      var Q = pendingFor(n.id);
      if (Q) {
        var s = stepOf(Q);
        if (s.kind === 'talk') { await dialog(s.say); advanceQ(Q); return; }
        if (s.kind === 'game') {
          var go = await dialog([[n.id, gameIntro(s.game)]], ['Let’s do it!', 'Not right now']); if (go !== 0) return;
          var ok = await playGame(s.game);
          if (ok) advanceQ(Q); else toast('Come back to ' + esc(n.name) + ' when you’re ready.');
          return;
        }
      }
      if (n.id === 'wardrobe') return wardrobe();
      if (n.id === 'shop') return shop(n);
      if (n.id === 'board') return noticeBoard();
      if (n.id === 'kiosk') return kioskQuiz();
      if (n.kind === 'robot' || n.kind === 'office') { await say(who, [n.lines[Math.floor(Math.random() * n.lines.length)] || 'BEEP.']); return; }
      if (n.kind === 'pupil') return pupilQ(n);
      if (n.id === 'hue' && done('d_bitmap')) {
        var c0 = await dialog([['hue', 'Welcome back, artist! What would you like to do?']], ['🎨 Open the Pixel Studio', 'Just saying hi']);
        if (c0 === 0 && BC.Games && BC.Games.studio) { busy++; var art = null; try { art = await BC.Games.studio(); } finally { busy--; } if (art) { G.gallery.push(art); if (G.gallery.length > 12) G.gallery.shift(); reward(5, 10); toast('🖼️ Saved to your gallery.'); checkPassive(); save(); } }
        return;
      }
      var LK = S.SUBJECT_LINKS && S.SUBJECT_LINKS[n.id], st = n.staff, choices = [], acts = [];
      if (LK) { choices.push((/^(Digital Technology|ICT|Computing)$/i.test(LK[0]) ? '💡 Where is Digital Technology used around the school?' : '💡 How does ' + LK[0] + ' use Digital Technology?') + (G.flags['link_' + n.id] ? '' : ' (+XP)')); acts.push('link'); }
      if (st && !G.assign[n.id]) { choices.push('📘 Assignment: ' + bank().topics[st.topics[G.level]]); acts.push('assign'); }
      if (st) { choices.push('❓ Ask me a revision question'); acts.push('rev'); }
      choices.push('Bye'); acts.push('bye');
      var idle = (n.idle && n.idle.length ? n.idle : st ? st.talk : null) || ['Hello, Cadet!']; if (n.kind === 'staff' && Math.random() < 0.3) idle = STAFF_QUIPS;   // (v206: now and then, a dry aside)
      var ch1 = await dialog([[n.id, esc(idle[Math.floor(Math.random() * idle.length)])]], choices), act = acts[ch1];
      if (act === 'link') {
        var seen = G.flags['link_' + n.id];
        await dialog(LK[2].map(function (t) { return [n.id, t]; }));
        var q = LK[3], ans = await dialog([[n.id, '<b>Quick check:</b> ' + q[0]]], q[1]);
        if (ans === q[2]) { sfx('good'); if (!seen) { G.flags['link_' + n.id] = 1; reward(25, 10); toast('💡 Spec link - ' + esc(LK[1]) + ' · +25 XP +10 bits'); checkPassive(); save(); } await dialog([[n.id, 'Spot on! ' + q[3]]]); }
        else { sfx('bad'); await dialog([[n.id, 'Not quite. ' + q[3] + ' Come back and try again any time.']]); }
      } else if (act === 'assign') {
        var topic = st.topics[G.level], tn = bank().topics[topic];
        var c = await talkBox(who, 'An assignment for you: <b>' + esc(tn) + '</b>. Three questions - get two right and I’ll sign it off.', ['Start the assignment', 'Not now']);
        if (c !== 0) return;
        var r = await quiz('Assignment · ' + st.subj, 3, topic, 2);
        if (r.pass) { G.assign[n.id] = true; reward(40, 20); await say(who, ['Signed off - ' + r.right + ' out of 3. Well done!']); banner('Assignment complete', esc(n.name) + ' · ' + esc(tn) + ' · +40 XP'); }
        else await say(who, [r.right + ' out of 3. Have another look at ' + tn + ' and come back to me.']);
      } else if (act === 'rev') { var ok2 = await card(pick(st.topics[G.level]), { title: 'Quick question · ' + st.subj }); if (ok2) reward(8, 2); }
    } finally { n.talking = false; save(); }
  }
  async function pupilQ(n) {   // a pupil with a question (Byte City's citizens)
    if (G.citizens[n.id]) { await say({ name: n.name, role: 'Pupil' }, [n.lines[0]]); return; }
    var ch = await talkBox({ name: n.name, role: 'Pupil' }, 'Hello! I’ve been wondering about something - can you help me with a question?', ['Sure, ask away', 'Maybe later']);
    if (ch !== 0) return;
    var bank0 = BC.qbankNow(); if (!bank0.length || !BC.Games || !BC.Games.single) return;
    busy++; var ok = false; try { ok = await BC.Games.single(bank0[(n.qi || 0) % bank0.length]); } finally { busy--; }
    if (ok) { G.citizens[n.id] = 1; reward(15, 15); toast('🙂 ' + esc(n.name) + ' thanks you · +15 bits +15 XP'); sfx('coin'); checkPassive(); save(); }
  }
  async function noticeBoard() {
    var n = ctfSolved();
    var c = await talkBox({ name: 'Notice board', role: 'Real CTF practice' }, 'NOTICE BOARD - Mr B’s CTF practice. Real capture-the-flag challenges to get ready for the competition. You have solved <b>' + n + '</b> so far on this computer.', ['🚩 Open the CTF challenge board', '📚 CTF lessons', 'Close']);
    if (c === 0) window.open('../index.html#board', '_blank'); if (c === 1) window.open('../index.html#lessons', '_blank');
    checkPassive();
  }
  async function kioskQuiz() {
    var today = new Date().toISOString().slice(0, 10);
    if (G.kiosk === today) { await talkBox({ name: 'Data Kiosk', role: 'Daily quiz' }, 'You’ve done today’s quiz. Come back tomorrow for a new one!'); return; }
    if (!BC.Games || !BC.Games.kiosk) return;
    busy++; var ok = false; try { ok = await BC.Games.kiosk(); } finally { busy--; }
    if (ok) { G.kiosk = today; reward(40, 30); toast('📊 Daily quiz done · +30 bits +40 XP'); save(); }
  }
  // ---- the classrooms' interactive boards: a three-question lesson at your own level (its topic chosen by the room), +XP the first
  //      time each board is passed ----
  function boardKey(o) { return Math.round(o.fx * 10) + ',' + Math.round(o.fz * 10) + ',' + Math.round(o.y); }
  async function useBoard(o) {
    var B = bank(), k = boardKey(o), topic = Math.abs(Math.round(o.fx * 3 + o.fz * 7)) % B.topics.length; G.boards = G.boards || {};
    var r = await quiz('🖥️ ' + (srName(o.x, o.y, o.z) || 'Classroom') + ' · ' + B.topics[topic], 3, topic, 2);
    if (r.pass && !G.boards[k]) { G.boards[k] = 1; reward(25, 10); toast('🖥️ Lesson passed: <b>' + esc(B.topics[topic]) + '</b> · ' + r.right + '/3 · +25 XP +10 bits · ' + Object.keys(G.boards).length + ' boards used'); }
    else if (r.pass) toast('🖥️ ' + r.right + '/3 - good revision.'); else toast('🖥️ ' + r.right + '/3 - try this board again when you’re ready.');
    checkPassive(); save();
  }
  async function station(o) {
    if (o.corrupt && !o.corrupt.dead) { toast('🛑 <b>' + esc(o.name) + '</b> will not start - <b>' + esc(o.corrupt.name) + '</b>, a glitch bot, is corrupting it. Debug the bot first.', 5000); return; }
    if (!BC.Arcade || !BC.Arcade[o.id]) { toast('This station is out of order.'); return; }
    busy++; var sc = 0; try { sc = await BC.Arcade[o.id](); } finally { busy--; }
    var a = G.arcade[o.id] || (G.arcade[o.id] = { best: 0, done: false }); sc = +sc || 0;
    if (sc > a.best) a.best = sc;
    if (!a.done && sc >= o.pass) { a.done = true; reward(30, 20); toast('🕹️ ICT station complete: <b>' + esc(o.name) + '</b> · +30 XP +20 bits'); }
    checkPassive(); save();
  }
  async function openEgg(e) {
    var first = !G.flags['egg_' + e.id];
    if (first) { G.flags['egg_' + e.id] = 1; reward(30, 25); sfx('quest'); toast('🥚 Easter egg found: <b>' + esc(e.name) + '</b> · +30 XP +25 bits'); }
    var c = await dialog(e.lines.map(function (t) { return ['pix', esc(t)]; }), e.url ? [e.btn, 'Close'] : null);
    if (e.url && c === 0) window.open(e.url, '_blank');
    checkPassive(); save();
  }
  // the Wardrobe Mirror: your look (what you can choose here; more from the Mod Shop and quests)
  function owns(cat, o) { return !o.cost || G.owned[cat + ':' + o.id]; }
  function wardrobe() {
    var O = BC.Char && BC.Char.OPTIONS; if (!O) return;
    busy++; var look = BC.avatarLook, box = el('div', { id: 'gWard', style: 'position:fixed;inset:0;z-index:24;display:grid;place-items:center;background:rgba(6,10,16,.6)' });
    function render() {
      var cats = ['body', 'eyes', 'hat', 'back', 'pattern'], names = { body: 'Body', eyes: 'Eyes', hat: 'Hat / hair', back: 'On your back', pattern: 'Pattern' };
      box.innerHTML = '<div class="jn"><h2>🪞 Wardrobe Mirror</h2><small style="color:#9fb3c8">Choose your look. Shop items and quest rewards appear here once you have them.</small>' + cats.map(function (c) {
        return '<h3>' + names[c] + '</h3><div style="display:flex;flex-wrap:wrap;gap:6px">' + (O[c] || []).filter(function (o) { return owns(c, o); }).map(function (o) { return '<button data-c="' + c + '" data-i="' + o.id + '" style="background:' + (look[c] === o.id ? '#2e7d5b' : '#25344a') + '">' + esc(o.name) + '</button>'; }).join('') + '</div>';
      }).join('') + '<h3>Colours</h3><div style="display:flex;gap:12px;flex-wrap:wrap">' + [['c1', 'Body'], ['c2', 'Trim'], ['c3', 'Details']].map(function (k) { return '<label style="font-size:13px">' + k[1] + ' <input type="color" data-col="' + k[0] + '" value="' + (look[k[0]] || '#888888') + '"></label>'; }).join('') +
        '</div><div style="margin-top:14px;text-align:right"><button id="gWdone" style="background:#2e7d5b">Done ✓</button></div></div>';
      box.querySelectorAll('button[data-c]').forEach(function (b) { b.onclick = function () { look[b.dataset.c] = b.dataset.i; render(); }; });
      box.querySelectorAll('input[data-col]').forEach(function (inp) { inp.oninput = function () { look[inp.dataset.col] = inp.value; }; });
      box.querySelector('#gWdone').onclick = function () { box.remove(); busy--; G.look = Object.assign({}, look); sfx('good'); save();
        var Q = tracked(); var s = stepOf(Q); if (s && s.kind === 'custom') advanceQ(Q); };
    }
    render();
  }
  function shop(n) {
    var O = BC.Char && BC.Char.OPTIONS; if (!O) return;
    busy++; var box = el('div', { style: 'position:fixed;inset:0;z-index:24;display:grid;place-items:center;background:rgba(6,10,16,.6)' });
    function render() {
      var cats = ['hat', 'eyes', 'back', 'pattern'], names = { hat: 'Hats', eyes: 'Eyes', back: 'Back items', pattern: 'Patterns' };
      box.innerHTML = '<div class="jn"><h2>🛍️ Modz’s Mod Shop</h2><small style="color:#9fb3c8">🪙 ' + G.bits + ' bits · buy it here, wear it at the Wardrobe Mirror</small>' + cats.map(function (c) {
        var items = (O[c] || []).filter(function (o) { return o.cost; }); if (!items.length) return '';
        return '<h3>' + names[c] + '</h3><div style="display:flex;flex-wrap:wrap;gap:6px">' + items.map(function (o) { var own = owns(c, o); return '<button data-c="' + c + '" data-i="' + o.id + '" style="background:' + (own ? '#2e7d5b' : '#25344a') + '">' + esc(o.name) + ' · ' + (own ? '✅' : '🪙 ' + o.cost) + '</button>'; }).join('') + '</div>';
      }).join('') + '<div style="margin-top:14px;text-align:right"><button id="gSdone" style="background:#2e7d5b">Close</button></div></div>';
      box.querySelectorAll('button[data-c]').forEach(function (b) { b.onclick = function () {
        var c = b.dataset.c, o = O[c].filter(function (x) { return x.id === b.dataset.i; })[0];
        if (owns(c, o)) { BC.avatarLook[c] = o.id; G.look = Object.assign({}, BC.avatarLook); toast('Wearing ' + esc(o.name)); save(); return; }
        if (G.bits < o.cost) { sfx('bad'); toast('Not enough bits - collect data packets, defeat malware and finish quests!'); return; }
        G.bits -= o.cost; G.owned[c + ':' + o.id] = 1; BC.avatarLook[c] = o.id; G.look = Object.assign({}, BC.avatarLook); sfx('coin'); toast('🛍️ Bought and wearing ' + esc(o.name)); save(); render(); }; });
      box.querySelector('#gSdone').onclick = function () { box.remove(); busy--; };
    }
    render();
  }

  async function duel(b) {
    b.fight = true; var who = { name: b.name, role: 'Glitch bot · ' + jobOf(b) };
    await talkBox(who, '<i>KZZT. ' + esc(['UNAUTHORISED USER DETECTED.', 'SCRAMBLING… SCRAMBLING…', 'YOU CANNOT PATCH ME.', 'ERROR ERROR ERROR.'][b.i % 4]) + '</i><br>Answer correctly to debug it. Wrong answers damage your integrity.', ['Debug it']);
    while (b.hp > 0 && G.integ > 0) {
      var ok = await card(pick(null), { title: 'Debugging ' + b.name, bars: bars(b.hp, 3, b.name) });
      if (ok) { b.hp--; } else { G.integ = Math.max(0, G.integ - 20); }
    }
    b.fight = false;
    if (b.hp <= 0) { b.dead = T; b.hp = 3; G.botN++; reward(25, 10); var tg = botTarget(b); if (tg) tg.corrupt = null;
      toast('🤖 ' + esc(b.name) + ' debugged! <b>+25 XP</b> · +10 bits' + (tg ? '<br>' + (b.tgt.kind === 'relay' ? '📡 The <b>' + esc(tg.name) + '</b> relay works again - fast travel is back.' : '🕹️ The <b>' + esc(tg.name) + '</b> cabinet is working again.') : '')); checkPassive(); }
    else crash();
    save();
  }
  function bars(hp, max, who) { return '<div>' + who + '<div class="gh-bar hp"><i style="width:' + (hp / max * 100) + '%"></i></div></div><div>Your integrity<div class="gh-bar"><i style="width:' + G.integ + '%"></i></div></div>'; }
  async function trial(t) {
    var who = { name: 'Firewall pylon', role: t.name };
    var c = await talkBox(who, '<b>Firewall Trial: ' + esc(t.name) + '</b><br>Five questions from across ' + esc(bank().long) + '. Get four right to break this part of the firewall.', ['Begin the trial', 'Not yet']);
    if (c !== 0) return;
    var r = await quiz('Firewall Trial · ' + t.name, 5, null, 4);
    if (r.pass) { G.trials[t.id] = true; reward(60, 40); banner('Trial passed: ' + t.name, r.right + '/5 · +60 XP'); checkPassive(); }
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
      checkPassive();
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
    NPCS.forEach(function (n) { if (!npcVisible(n)) return; var d = Math.hypot(n.x - me.x, n.z - me.z); if (d < 3.4 && Math.abs(n.y - me.y) < 1.5 + HY && d < bd) { bd = d; var q = pendingFor(n.id);
      best = { k: 'npc', o: n, label: (n.object ? 'Use the ' : 'Talk to ') + n.name + (q ? ' · ' + (stepOf(q).kind === 'game' ? '🎮 ' : '💬 ') + q.title : n.kind === 'pupil' && !G.citizens[n.id] ? ' · ❓ a question' : '') }; } });
    SCAFS.forEach(function (q) { if (G.flags['scaf_' + q.id]) return; var d = Math.hypot(q.x - me.x, q.z - me.z); if (d < 2.2 && Math.abs(q.y - me.y) < 1.4 && d < bd) { bd = d; best = { k: 'cache', o: q, label: '📦 Open the data cache · ' + q.name + ' scaffold climb' }; } });
    (BC.BOARDS || []).forEach(function (o) { var d = Math.hypot(o.x - me.x, o.z - me.z); if (d < 2.3 && Math.abs(o.y - me.y) < 1.5 + HY && d < bd) { bd = d; var k = boardKey(o);
      best = { k: 'board', o: o, label: '🖥️ Use the interactive board' + (G.boards && G.boards[k] ? ' ✅' : ' · a ' + bank().name + ' lesson') }; } });
    openStations().forEach(function (o) { var d = Math.hypot(o.x - me.x, o.z - me.z); if (d < 2.6 && Math.abs(o.y - me.y) < 1.5 + HY && d < bd) { bd = d; best = { k: 'station', o: o, label: (o.corrupt && !o.corrupt.dead ? '🛑 ' + o.name + ' - corrupted by ' + o.corrupt.name : 'Play the ICT station: ' + o.name + ' · ' + o.topic + (G.arcade[o.id] && G.arcade[o.id].done ? ' ✅' : '')) }; } });
    EGGS.forEach(function (o) { var d = Math.hypot(o.x - me.x, o.z - me.z); if (d < 2.6 && Math.abs(o.y - me.y) < 1.5 + HY && d < bd) { bd = d; best = { k: 'egg', o: o, label: 'Look at the ' + o.name.replace(/^\S+\s/, '') }; } });
    BOTS.forEach(function (b) { if (b.dead) return; var d = Math.hypot(b.x - me.x, b.z - me.z); if (d < 3.6 && Math.abs(b.y - me.y) < 1.8 + HY && d < bd) { bd = d; best = { k: 'bot', o: b, label: 'Debug ' + b.name + ' (glitch bot)' }; } });
    if (done('p_arrive')) TRIALS.forEach(function (t) { if (G.trials[t.id]) return; var d = Math.hypot(t.x - me.x, t.z - me.z); if (d < 3.2 && d < bd) { bd = d; best = { k: 'trial', o: t, label: 'Firewall Trial: ' + t.name }; } });
    if (BC.partitionNear) { var pn = BC.partitionNear(me); if (pn) { var dp = Math.hypot(pn.o.btn[0] - me.x, pn.o.btn[1] - me.z); if (dp < bd) { bd = dp; best = pn; } } }
    ((W.doors && W.doors.list) || []).forEach(function (d) { if (!d.store) return; var dd = Math.hypot(d.x - me.x, d.z - me.z); if (dd < 1.9 + (HY ? 1 : 0) && Math.abs(d.y - me.y) < 1.4 + HY && dd < bd) { bd = dd; best = { k: 'store', o: d, label: 'Search the ' + d.store.name.replace(/\s+/g, ' ') }; } });
    return best;
  }
  function interact() {
    if (!gameOn || BC.uiBusy()) return; var n = nearest(); if (!n) return;
    if (me.fly && n.k === 'bot') { BC.replica.setFly(false); }   // (a glitch bot is debugged on foot: you land beside it)
    if (n.k === 'cache') openCache(n.o); else if (n.k === 'board') useBoard(n.o); else if (n.k === 'npc') talkTo(n.o); else if (n.k === 'station') station(n.o); else if (n.k === 'egg') openEgg(n.o); else if (n.k === 'bot') duel(n.o); else if (n.k === 'trial') trial(n.o); else if (n.k === 'boss') bossFight(); else if (n.k === 'store') searchStore(n.o); else if (n.k === 'partition') BC.togglePartition(n.o);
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
      '<div class="tabs"><button data-t="quests" class="' + (tab === 'quests' ? 'on' : '') + '">Quests</button><button data-t="codex" class="' + (tab === 'codex' ? 'on' : '') + '">Codex</button><button data-t="spec" class="' + (tab === 'spec' ? 'on' : '') + '">Specification</button><button data-t="notes" class="' + (tab === 'notes' ? 'on' : '') + '">Notes</button><button data-t="travel" class="' + (tab === 'travel' ? 'on' : '') + '">⚡ Travel</button><button data-t="ach" class="' + (tab === 'ach' ? 'on' : '') + '">🏆 Achievements</button><button data-t="x" style="margin-left:auto">Close ✕</button></div>';
    if (tab === 'quests') {
      var tq = tracked();
      h += '<h3>The Glitch Protocol · the story</h3><ul>' + (S.CHAPTERS || []).map(function (c) {
        var qsC = Object.keys(S.Q).map(function (k) { return S.Q[k]; }).filter(function (Q) { return Q.main && Q.ch === c.n; });
        var nd = qsC.filter(function (Q) { return done(Q.id); }).length, open = qsC.some(function (Q) { return available(Q) && !done(Q.id); });
        return '<li class="' + (nd === qsC.length ? 'done' : '') + '">' + (nd === qsC.length ? '✅ ' : open ? '▶ ' : '🔒 ') + '<b>' + esc(c.title.replace(/·.*/, '').trim()) + '</b> · ' + nd + '/' + qsC.length + ' quests' +
          (open ? '<small>' + qsC.filter(function (Q) { return available(Q) && !done(Q.id); }).map(function (Q) { return (Q === tq ? '📍 ' : '') + esc(Q.title) + ' - ' + esc(hintOf(Q)); }).join('<br>') + '</small>' : '') + '</li>';
      }).join('') + '</ul>';
      var side = activeQuests().filter(function (Q) { return Q.side; });
      h += '<h3>Side quests</h3><ul>' + (side.length ? side.map(function (Q) { return '<li>' + (Q === tq ? '📍 ' : '⭐ ') + '<b>' + esc(Q.title) + '</b><small>' + esc(hintOf(Q)) + '</small><button data-tr="' + Q.id + '" style="margin-top:4px;background:#25344a;font-size:12px;padding:4px 9px">' + (Q === tq ? 'Tracking' : 'Track') + '</button></li>'; }).join('') : '<li>None open right now.</li>') + '</ul>';
      h += '<h3>Firewall Trials</h3><ul>' + TRIALS.map(function (t) { return '<li class="' + (G.trials[t.id] ? 'done' : '') + '">' + (G.trials[t.id] ? '✅ ' : '🔥 ') + esc(t.name) + '</li>'; }).join('') + '</ul>';
      h += '<h3>Collections</h3><ul><li>🔷 Data packets: ' + Object.keys(G.packets).length + ' / ' + SHARDS.length + '</li><li>🕹️ ICT stations: ' + stationsDone() + ' / ' + openStations().length + '</li><li>🥚 Easter eggs: ' + counterFor('eggs') + ' / ' + EGGS.length + '</li><li>🙂 Pupils helped: ' + Object.keys(G.citizens).length + '</li><li>💡 Subject links: ' + counterFor('links') + '</li><li>🤖 Glitch bots debugged: ' + G.botN + '</li><li>🦠 Malware defeated: ' + (G.kills || 0) + ' · <button data-arm style="background:#25344a;font-size:12px;padding:3px 8px">🛠️ Armoury &amp; Malware-dex</button></li><li>📘 Assignments signed off: ' + Object.keys(G.assign).length + '</li></ul>';
    } else if (tab === 'codex') {
      var cx = Object.keys(G.codex || {});
      h += '<h3>Codex · revision notes you have unlocked (' + cx.length + ' / ' + Object.keys(S.CODEX || {}).length + ')</h3>' + (cx.length ? '<ul>' + cx.map(function (k) { var c = S.CODEX[k]; return c ? '<li><b>' + esc(c.t) + '</b><small>' + esc(c.u || '') + '</small>' + esc(c.x || '') + '</li>' : ''; }).join('') + '</ul>' : '<p style="color:#9fb3c8">Finish quests to unlock revision notes.</p>');
    } else if (tab === 'spec') {
      h += '<h3>' + esc(B.spec) + '</h3><p style="color:#9fb3c8;font-size:13px;margin:0 0 6px">Every answer you give is recorded against its topic. Aim for a green bar on each.</p>';
      B.topics.forEach(function (t, i) { var r = G.topics[G.level + ':' + i] || [0, 0], p = r[1] ? r[0] / r[1] : 0;
        h += '<div class="sp"><span>' + esc(t) + '</span><div class="gh-bar"><i style="width:' + (p * 100) + '%;background:' + (p >= 0.7 ? '#39ff9e' : p >= 0.4 ? '#ffd166' : '#ff6b81') + '"></i></div><small>' + r[0] + '/' + r[1] + '</small></div>'; });
    } else if (tab === 'ach') {
      var nA = ACHS.filter(function (a) { return ACH.got[a.id]; }).length;
      h += '<h3>🏆 Achievements · ' + nA + ' / ' + ACHS.length + '</h3><ul class="achl">' + ACHS.map(function (a) { var ok = ACH.got[a.id], b = a.id === 'tow' || a.id === 'tow2' ? ACH.best.tow : a.id === 'try' ? ACH.best.try : 0;
        return '<li class="' + (ok ? 'got' : 'no') + '"><span class="ai">' + (ok ? a.i : '🔒') + '</span><div><b>' + esc(a.n) + '</b><small>' + esc(a.d) + (b ? ' · your best ' + fmtT(b) : '') + '</small></div></li>'; }).join('') + '</ul>';
    } else if (tab === 'travel') {
      G.relays = G.relays || { court: true };
      h += '<h3>Fast travel</h3><p style="color:#9fb3c8;font-size:13px;margin:0 0 8px">Data relays you have found. Walk near a relay to add it.</p><ul>' + RELAYS.map(function (r) { var ok = G.relays[r.id];
        return '<li class="' + (ok ? '' : 'done') + '" style="display:flex;justify-content:space-between;align-items:center">' + (ok ? '📡 ' : '❔ ') + esc(ok ? r.name : 'Not found yet') + (ok && r.corrupt && !r.corrupt.dead ? '<small style="color:#ff6b81">jammed by ' + esc(r.corrupt.name) + '</small>' : ok ? '<button data-go="' + r.id + '" style="background:#2e7d5b">Go ▸</button>' : '') + '</li>'; }).join('') + '</ul>';
    } else {
      h += '<h3>Revision notes from data shards</h3>' + (G.notes.length ? '<ul>' + G.notes.map(function (n) { return '<li><small>' + esc(B.topics[n[0]] || '') + '</small>' + esc(n[1]) + '</li>'; }).join('') + '</ul>' : '<p style="color:#9fb3c8">Collect data shards to unlock revision notes.</p>');
    }
    UI.jn.innerHTML = h + '</div>';
    UI.jn.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { var t = b.getAttribute('data-t'); UI.jn.hidden = true; busy--; if (t !== 'x') journal(t); }; });
    UI.jn.querySelectorAll('button[data-go]').forEach(function (b) { b.onclick = function () { UI.jn.hidden = true; busy--; travel(b.getAttribute('data-go')); }; });
    UI.jn.querySelectorAll('button[data-tr]').forEach(function (b) { b.onclick = function () { G.track = b.getAttribute('data-tr'); save(); UI.jn.hidden = true; busy--; journal('quests'); hudT = 0; }; });
    UI.jn.querySelectorAll('button[data-arm]').forEach(function (b) { b.onclick = function () { UI.jn.hidden = true; busy--; if (BC.Combat) BC.Combat.armoury(); }; });
  }

  // ---------------- achievements (v186) ----------------
  //  kept apart from the save game, on this device, across new games: the ones unlocked (with when) and the best times
  var ACH_KEY = 'ergs-glitch-ach', ACH = (function () { try { return JSON.parse(localStorage.getItem(ACH_KEY) || 'null') || {}; } catch (e) { return {}; } })();
  ACH.got = ACH.got || {}; ACH.best = ACH.best || {};
  function achSave() { try { localStorage.setItem(ACH_KEY, JSON.stringify(ACH)); } catch (e) { } }
  var ACHS = [
    { id: 'tow', i: '🏃', n: 'The Towpath Run', d: 'Run the towpath from Portora Castle to the boathouse - 646 m along the Erne - on foot: no drone, no fast travel.' },
    { id: 'tow2', i: '⚡', n: 'Towpath Flyer', d: 'Run the towpath from the castle to the boathouse in under 2:00.' },
    { id: 'try', i: '🏉', n: 'Try Line to Try Line', d: 'Sprint the length of a rugby pitch, try line to try line, in under 20 seconds.' },
    { id: 'castle', i: '🏰', n: 'King of the Castle', d: 'Stand in the courtyard of Portora Castle (1612).' },
    { id: 'boat', i: '🚣', n: 'Messing About in Boats', d: 'Find the Portora boathouse of Enniskillen Royal Boat Club.' },
    { id: 'pitch', i: '🥾', n: 'Boots On', d: 'Set foot on one of the rugby pitches by Castle Lane.' },
    { id: 'gates', i: '⛩️', n: 'Nice Try', d: 'Walk up to the main gates while THE GLITCH has them locked.' },
    { id: 'k10', i: '🦠', n: 'Pest Control', d: 'Defeat 10 pieces of malware.' },
    { id: 'k50', i: '🛡️', n: 'Human Antivirus', d: 'Defeat 50 pieces of malware.' },
    { id: 'packets', i: '🔷', n: 'Packet Sniffer', d: 'Recover every data packet.' },
    { id: 'relays', i: '📡', n: 'Full Signal', d: 'Find every data relay.' },
    { id: 'trials', i: '🔥', n: 'Firewall Fighter', d: 'Pass every Firewall Trial.' },
    { id: 'boss', i: '👾', n: 'Ctrl+Alt+Defeat', d: 'Defeat THE GLITCH at Portora Castle.' },
    { id: 'end', i: '🎓', n: 'System Restored', d: 'Finish The Glitch Protocol.' },
    { id: 'film', i: '🎬', n: 'Director’s Cut', d: 'Watch the opening film again from the menu.' }
  ];
  function fmtT(t) { var m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }
  function achieve(id) {
    if (ACH.got[id]) return; var a = ACHS.filter(function (x) { return x.id === id; })[0]; if (!a) return;
    ACH.got[id] = Date.now(); achSave(); sfx('ach');
    toast('<span class="ai">' + a.i + '</span><div><b>Achievement unlocked</b><br>' + esc(a.n) + '<small>' + esc(a.d) + '</small></div>', 5600, 'gach');
  }
  // the towpath run: armed on the castle's bank at the path's end, timed from the moment you set off, finished at the boathouse end;
  //  void if you take the drone, fast travel, or leave the path for more than a few seconds
  var TP = null, TOW = null, PIT = null, achT = 0, achLast = null, towHint = 0, runHud = null;
  function tpInit() { var P = BC.GROUNDS2 && BC.GROUNDS2.towpath; if (!P) return null; var c = [0];
    for (var i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P: P, c: c, L: c[c.length - 1] }; }
  function tpNear(x, z) {   // [distance off the path, distance along it from the boathouse end]
    var P = TP.P, best = 1e18, s = 0;
    for (var i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1e-6,
      u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), px = a[0] + dx * u - x, pz = a[1] + dz * u - z, d = px * px + pz * pz;
      if (d < best) { best = d; s = TP.c[i - 1] + u * Math.sqrt(l2); } }
    return [Math.sqrt(best), s];
  }
  function runShow(html) { if (!runHud) runHud = el('div', { id: 'gRun', hidden: '' }); if (html == null) { runHud.hidden = true; return; } runHud.hidden = false; runHud.innerHTML = html; }
  function towTick(dt, cheat) {
    if (!TP) TP = tpInit(); if (!TP) return;
    var e0 = TP.P[TP.P.length - 1], e1 = TP.P[0], dC = Math.hypot(me.x - e0[0], me.z - e0[1]), dB = Math.hypot(me.x - e1[0], me.z - e1[1]);
    if (!TOW) {
      if (cheat) return;
      if (dC < 20) { TOW = { ready: true, t: 0, off: 0 }; if (!(towHint & 1) && !ACH.got.tow) { towHint |= 1; toast('🏃 <b>The Towpath Run</b><br>Run from here to the boathouse along the river - the clock starts when you set off down the towpath.', 5500); } }
      else if (dB < 14 && !(towHint & 2) && !ACH.got.tow) { towHint |= 2; toast('🏃 <b>The Towpath Run</b> starts at Portora Castle - run the towpath from there back to here.', 4500); }
      return;
    }
    if (cheat) { if (!TOW.ready) toast('🏃 Towpath Run abandoned - on foot only!', 3000); TOW = null; runShow(null); return; }
    var n = tpNear(me.x, me.z);
    if (TOW.ready) {
      if (dC > 40 && n[0] > 14) { TOW = null; return; }   // (wandered off without starting)
      if (n[1] < TP.L - 6 && n[0] < 10) { TOW.ready = false; TOW.t = 0; sfx('rise'); }
      else return;
    }
    TOW.t += dt; TOW.off = n[0] > 14 ? TOW.off + dt : 0;
    if (TOW.off > 5 || TOW.t > 900) { toast('🏃 Towpath Run abandoned - stay on the towpath!', 3000); TOW = null; runShow(null); return; }
    if (n[1] < 9 && dB < 16) {
      var t = TOW.t; TOW = null; runShow(null); var pb = !ACH.best.tow || t < ACH.best.tow; if (pb) { ACH.best.tow = t; achSave(); }
      toast('🏁 <b>Towpath Run</b> · ' + fmtT(t) + (pb ? ' · personal best!' : ' · best ' + fmtT(ACH.best.tow)), 5000);
      achieve('tow'); if (t < 120) achieve('tow2'); return;
    }
    runShow('🏃 <b>Towpath Run</b> <span>' + fmtT(TOW.t) + '</span><small>' + Math.max(0, Math.round(n[1])) + ' m to the boathouse</small>');
  }
  // try line to try line: armed standing on a try line, timed from leaving it, done crossing the far one
  function tryTick(dt, cheat) {
    var PS = BC.PITCHES; if (!PS) return; var hit = -1, lx = 0, lz = 0;
    for (var i = 0; i < PS.length; i++) { var p = PS[i], c = Math.cos(p.a), s = Math.sin(p.a), dx = me.x - p.x, dz = me.z - p.z, x1 = dx * c - dz * s, z1 = dx * s + dz * c;
      if (Math.abs(x1) < p.X + 2 && Math.abs(z1) < p.Z + p.G + 2) { hit = i; lx = x1; lz = z1; break; } }
    if (hit < 0 || cheat) { if (PIT && PIT.t > 0) runShow(null); PIT = null; return; }
    var P0 = PS[hit]; if (Math.abs(lx) < P0.X && Math.abs(lz) < P0.Z) achieve('pitch');
    var sd = lz > 0 ? 1 : -1;
    if (Math.abs(lz) > P0.Z - 2.5 && Math.abs(lz) < P0.Z + P0.G && Math.abs(lx) < P0.X && (!PIT || PIT.i !== hit || PIT.sd === sd)) {
      if (PIT && PIT.t > 0) runShow(null); PIT = { i: hit, sd: sd, t: 0 }; return; }
    if (!PIT || PIT.i !== hit) return;
    PIT.t += dt; runShow('🏉 <b>Try line to try line</b> <span>' + fmtT(PIT.t) + '</span>');
    if (-lz * PIT.sd > P0.Z) { var t = PIT.t; PIT = null; runShow(null); var pb = !ACH.best.try || t < ACH.best.try; if (pb) { ACH.best.try = t; achSave(); }
      if (t < 20) achieve('try'); toast('🏉 Try line to try line · <b>' + fmtT(t) + '</b>' + (t < 20 ? '' : ' - under 20 s for the achievement') + (pb ? ' · personal best!' : ''), 4000); }
    else if (PIT.t > 40) { PIT = null; runShow(null); }
  }
  function achTick(dt) {
    if (!G || !me) return;
    var jump = achLast ? Math.hypot(me.x - achLast[0], me.z - achLast[1]) : 0; achLast = [me.x, me.z];
    var cheat = !!me.fly || jump > 10;   // (the drone; or a jump across the map - fast travel)
    if (!TOW || TOW.ready) tryTick(dt, cheat); towTick(dt, cheat);
    if ((achT -= dt) > 0) return; achT = 0.5;
    var g = G;
    if (Math.hypot(me.x - 58, me.z + 614.4) < 11) achieve('castle');
    if (Math.hypot(me.x - 146, me.z - 35) < 24) achieve('boat');
    var PG = BC.PORTORA_GATE; if (PG && PG.open < 0.05 && Math.hypot(me.x - PG.x, me.z - PG.z) < 7) achieve('gates');
    if ((g.kills || 0) >= 10) achieve('k10'); if ((g.kills || 0) >= 50) achieve('k50');
    if (SHARDS.length && Object.keys(g.packets).length >= SHARDS.length) achieve('packets');
    if (RELAYS.length && RELAYS.every(function (r) { return g.relays && g.relays[r.id]; })) achieve('relays');
    if (TRIALS.length && TRIALS.every(function (t) { return g.trials[t.id]; })) achieve('trials');
    if (done('f_boss')) achieve('boss'); if (g.done) achieve('end');
  }

  // ---------------- title ----------------
  var selLevel = 'y11';
  function showTitle() {
    titleOpen = true; UI.title.hidden = false; var sv = load(); if (sv) selLevel = sv.level;
    if (BC.cine && BC.cine.preload && !sv && !BC.tourOnly && !(G && G.flags && G.flags.introSeen)) setTimeout(function () { BC.cine.preload(); }, 400);   // (v215: a new player's opening film fetched while the title is read)
    UI.title.innerHTML = '<div class="gt-in"><small>Byte City · Enniskillen Royal Grammar School</small><h1>THE GLITCH PROTOCOL</h1>' +
      '<p>The new school’s AI, ADA, has been infected by NullSec’s worm and become THE GLITCH. Learn from every department, fight the malware loose in the grounds, and climb Portora Castle to restore ADA: Byte City’s whole story, in the real building.</p>' +
      '<div class="gt-lv">' + L.levels.map(function (k) { return '<button data-l="' + k + '" class="' + (k === selLevel ? 'on' : '') + '"><b>' + L[k].name + '</b><span>' + esc(L[k].spec) + '</span></button>'; }).join('') + '</div>' +
      '<div class="gt-go">' + (started ? '<button class="pri" id="gtRes">▶ Resume</button>' : '') + (sv && !started ? '<button class="pri" id="gtCont">▶ Continue · ' + esc(L[sv.level].name) + ' · Level ' + (Math.floor(Math.sqrt(sv.xp / 60)) + 1) + '</button>' : '') +
      '<button class="' + (sv || started ? 'sec' : 'pri') + '" id="gtNew">' + (sv || started ? '↺ New game at ' : '▶ Play at ') + '<span id="gtLv">' + L[selLevel].name + '</span></button>' +
      (started && BC.cine ? '<button class="sec" id="gtFilm">🎬 Watch the opening film</button>' : '') + '<button class="sec" id="gtTour">🚁 Drone tour only - no NPCs or tasks</button></div>' +
      '' +
      '<p style="font-size:12px;color:#9fb3c8;margin-top:14px">WASD / arrows to move · drag to look · Shift to run · Space to jump · E to talk or interact · click or K to attack · 1-6 weapons · B armoury · J journal · V first / third person · F drone</p><p style="font-size:12px;margin:0"><a style="color:#9fb3c8" href="../game/classic.html">The original Byte City</a> · <a style="color:#9fb3c8" href="../index.html">Mr B’s CTF</a></p></div>';
    UI.title.querySelectorAll('.gt-lv button').forEach(function (b) { b.onclick = function () { selLevel = b.getAttribute('data-l'); UI.title.querySelectorAll('.gt-lv button').forEach(function (x) { x.classList.toggle('on', x === b); }); $('gtLv').textContent = L[selLevel].name; armed = false; }; });
    UI.title.querySelectorAll('.gt-sty button').forEach(function (b) { b.onclick = function () { if (BC.replica && BC.replica.R) BC.replica.R.setStyle(+b.getAttribute('data-s'));
      UI.title.querySelectorAll('.gt-sty button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    var armed = false;
    $('gtNew').onclick = function () { if ((sv || started) && !armed) { armed = true; this.innerHTML = 'Start over at ' + L[selLevel].name + '? Tap again'; return; } begin(fresh(selLevel)); };
    if ($('gtCont')) $('gtCont').onclick = function () { begin(sv); };
    if ($('gtRes')) $('gtRes').onclick = function () { closeTitle(); };
    if ($('gtFilm')) $('gtFilm').onclick = function () { closeTitle(); achieve('film'); var b0 = [me.x, me.y, me.z, me.yaw, me.pitch]; BC.cine.intro(function () { me.x = b0[0]; me.y = b0[1]; me.z = b0[2]; me.yaw = b0[3]; me.pitch = b0[4]; me.vy = 0; }); };
    $('gtTour').onclick = function () { closeTitle(); if (started) { save(); } started = false; setGame(false); RP.setFly(true); toast('🚁 Drone tour: fly anywhere. NPCs, tasks and scaffolding are switched off. <b>🎮 Menu</b> to play.'); };
  }
  function closeTitle() { titleOpen = false; UI.title.hidden = true; }
  function setGame(on) { gameOn = on; BC.gameOn = on; BC.jumpV = on ? 4.8 : 4.2; BC.speedMul = on ? 1.2 : 1; document.body.classList.toggle('game', on); UI.hud.hidden = !on; UI.arrow.hidden = !on; UI.mark.hidden = true; if (!on) { UI.prompt.hidden = true; UI.labels.innerHTML = ''; } }
  function begin(save0) {
    G = save0; closeTitle(); started = true; AIMED = null; SCAFS.forEach(function (q) { q.done = !!(G.flags && G.flags['scaf_' + q.id]); });
    ['q', 'packets', 'citizens', 'codex', 'flags', 'arcade', 'owned', 'inv'].forEach(function (k) { if (!G[k]) G[k] = {}; }); if (!G.gallery) G.gallery = [];
    if (G.look && BC.avatarLook) Object.assign(BC.avatarLook, G.look);
    var mb0 = npc('mrb'); if (mb0 && mb0.recep && !done('p_arrive')) { mb0.x = mb0.recep[0]; mb0.y = mb0.recep[1]; mb0.z = mb0.recep[2]; mb0.ry = mb0.ry0 = Math.PI; }
    if (done('p_arrive')) { var mb = npc('mrb'); if (mb && mb.home) { mb.x = mb.home[0]; mb.y = mb.home[1]; mb.z = mb.home[2]; mb.ry = mb.ry0 = mb.home[3]; } }
    BOSS && (BOSS.hp = BOSS.max);
    SHARDS.forEach(function (s) { s.t = s.i % bank().topics.length; });
    if (G.pos) { me.x = G.pos[0]; me.y = G.pos[1]; me.z = G.pos[2]; me.yaw = G.pos[3]; } else { me.x = SPAWN[0]; me.y = SPAWN[1]; me.z = SPAWN[2]; me.yaw = SPAWN[3]; }
    me.pitch = 0.05; me.vy = 0; setGame(true); RP.setFly(false);
    if (!G.q.p_arrive) {
      // (a new game opens with the film - the drive in through the Portora Gates and up the hill, THE GLITCH's takeover - and starts
      //  you at the glazed visitor entrance, where it ends: js/cine.js)
      var go = function (film) { var e = BC.cine && BC.cine.entrance; if (e && film) { me.x = e[0]; me.z = e[1]; me.y = RP.floorUnder(e[0], e[1], 3, 0.3); me.yaw = 0; me.pitch = 0.05; me.vy = 0; }
        banner('The Glitch Protocol · Prologue', 'Walk up to the glazed visitor entrance and find Mr Butler at reception'); startNewQuests(); save(); };
      if (BC.cine && !(G.flags && G.flags.introSeen)) { G.flags.introSeen = true; setTimeout(function () { BC.cine.intro(function () { go(true); }); }, 150); } else setTimeout(function () { go(false); }, 400);
    }
    if (BC.Combat) BC.Combat.reset();
    save();
  }

  // ---------------- per frame ----------------
  var hudT = 0, saveT = 0, passT = 0, labelPool = [], PIX = { x: 0, y: 0, z: 0 };
  // ---------------- people about (v220): staff and pupils walk about their own rooms - a few steps to a clear spot, a pause, on again -
  //  never through a desk, a wall or another person, never out of the room; they stop and turn to you when you come up to them ----
  function wanders(n) { return !n.object && !n.sit && n.kind !== 'robot' && n.kind !== 'office' && n.kind !== 'boss' && !/^(glitch|ada|hubbot)$/.test(n.id) && (n.kind === 'staff' || n.kind === 'pupil' || n.kind === 'story'); }
  function clearAt(x, z, y, r, self) {   // (room to stand: the floor level, nothing solid within r from the knees to the head, nobody else there)
    if (Math.abs(floorAt(x, z, y + 0.3) - y) > 0.25) return false;
    var Ls = RP.nearAll(x, z, r + 0.1);
    for (var i = 0; i < Ls.length; i++) { var c = Ls[i]; if (c.kind === 3 || c.kind === 4 || c.game || c.y1 <= y + 0.15 || c.y0 >= y + 1.8) continue;
      var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw + r && Math.abs(l[1]) <= c.hd + r) return false; }
    for (var k = 0; k < NPCS.length; k++) { var o = NPCS[k]; if (o === self || Math.abs(o.y - y) > 1) continue; var ox = o.wd && o.wd.tgt ? o.wd.tgt[0] : o.x, oz = o.wd && o.wd.tgt ? o.wd.tgt[1] : o.z;
      if (Math.hypot(o.x - x, o.z - z) < 0.85 || Math.hypot(ox - x, oz - z) < 0.85) return false; }
    return true; }
  function pathClear(x0, z0, x1, z1, y, self) { var L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 0.3));
    for (var i = 1; i <= n; i++) { var u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, Ls = RP.nearAll(x, z, 0.4);
      for (var k = 0; k < Ls.length; k++) { var c = Ls[k]; if (c.kind === 3 || c.kind === 4 || c.game || c.y1 <= y + 0.15 || c.y0 >= y + 1.8) continue;
        var l = W.cols.local(c, x, z); if (Math.abs(l[0]) <= c.hw + 0.26 && Math.abs(l[1]) <= c.hd + 0.26) return false; } }
    return !wallBetween(x0, z0, x1, z1, y + 1.0); }
  function wanderPick(n) { var w = n.wd;
    for (var k = 0; k < 7; k++) { var a = Math.random() * 6.283, r = 0.8 + Math.random() * w.R, x = w.h[0] + Math.sin(a) * r, z = w.h[2] + Math.cos(a) * r;
      if (Math.hypot(x - n.x, z - n.z) < 0.9) continue;
      if (w.room && BC.roomAt && BC.roomAt(x, w.h[1], z) !== w.room) continue;
      if (!clearAt(x, z, w.h[1], 0.3, n) || !pathClear(n.x, n.z, x, z, w.h[1], n)) continue;
      return [x, z]; }
    return null; }
  function wanderUpdate(dt) {
    if (!me || !W) return;
    for (var i = 0; i < NPCS.length; i++) { var n = NPCS[i];
      if (n.wd === undefined) { n.wd = wanders(n) ? { st: 0, t: 1 + Math.random() * 7, tgt: null, h: [n.x, n.y, n.z, n.ry0], sp: n.kind === 'pupil' ? 0.95 + Math.random() * 0.2 : 0.75 + Math.random() * 0.15,
        R: n.kind === 'pupil' ? 4.5 : 3.2, room: BC.roomAt ? BC.roomAt(n.x, n.y, n.z) : null, at: [n.x, n.z], wk: 0 } : null; }
      var w = n.wd; if (!w) continue;
      if (Math.hypot(n.x - w.at[0], n.z - w.at[1]) > 0.4 || Math.abs(n.y - w.h[1]) > 0.5) {   // (moved by the story - a new post: wander from there)
        w.h = [n.x, n.y, n.z, n.ry0]; w.room = BC.roomAt ? BC.roomAt(n.x, n.y, n.z) : null; w.st = 0; w.tgt = null; w.t = 2; }
      var dme = Math.hypot(n.x - me.x, n.z - me.z), near = dme < 3.2 && Math.abs(n.y - me.y) < 1.5;
      if (dme > 45 || Math.abs(n.y - me.y) > 8 || !npcVisible(n)) { w.at = [n.x, n.z]; continue; }   // (out of sight: left where they are)
      if (n.talking || near) { w.wk += (0 - w.wk) * Math.min(1, dt * 6); n.walk = w.wk; w.at = [n.x, n.z]; if (w.st === 1) w.t = 0.5; continue; }   // (stop for you)
      if (w.st === 0) { w.t -= dt; w.wk += (0 - w.wk) * Math.min(1, dt * 6);
        if (w.t <= 0) { var tg = wanderPick(n); if (tg) { w.tgt = tg; w.st = 1; w.stuck = 0; } else w.t = 1.5 + Math.random() * 3; } }
      else { var dx = w.tgt[0] - n.x, dz = w.tgt[1] - n.z, d = Math.hypot(dx, dz);
        if (d < 0.08) { w.st = 0; w.tgt = null; w.t = 2.5 + Math.random() * (n.kind === 'pupil' ? 6 : 9);
          if (Math.random() < 0.5) n.ry0 = w.h[3];   // (half the time turned back to the front, as they were; else facing on)
        } else {
          var blocked = Math.hypot(me.x - (n.x + dx / d * 0.6), me.z - (n.z + dz / d * 0.6)) < 0.75;
          for (var k = 0; k < NPCS.length && !blocked; k++) { var o = NPCS[k]; if (o === n || Math.abs(o.y - n.y) > 1) continue; if (Math.hypot(o.x - (n.x + dx / d * 0.5), o.z - (n.z + dz / d * 0.5)) < 0.6) blocked = true; }
          if (blocked) { w.stuck += dt; w.wk += (0 - w.wk) * Math.min(1, dt * 6); if (w.stuck > 1.2) { w.st = 0; w.tgt = null; w.t = 0.5 + Math.random(); } }
          else { var hd = Math.atan2(dx, dz), turn = (((hd - n.ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
            n.ry0 = hd; w.wk += (0.55 - w.wk) * Math.min(1, dt * 5);
            var sp = w.sp * Math.max(0.25, 1 - Math.abs(turn) / 1.6) * Math.min(1, d / 0.4 + 0.3), st = Math.min(d, sp * dt);
            n.x += dx / d * st; n.z += dz / d * st; } } }
      n.walk = w.wk; w.at = [n.x, n.z]; }
  }
  function update(m, dt, t) {
    T = t; if (!started) return;
    if (BC.cine && BC.cine.on) return;   // (a film or a cut scene: the game stands still - js/cine.js)
    wanderUpdate(dt);
    if (gameOn) {
      achTick(dt);
      if (!BC.uiBusy()) G.integ = Math.min(100, G.integ + dt * 3);
      // data shards
      SHARDS.forEach(function (s) { if (G.packets[s.i]) return; if (Math.hypot(s.x - me.x, s.z - me.z) < 1.3 && Math.abs(s.y - (me.y + 1)) < 1.6) {
        G.packets[s.i] = true; G.shardN++; sfx('coin'); reward(15, 5); var q = bank().qs.filter(function (x) { return x[5] === s.t; }), note = q.length ? q[(G.shardN * 7) % q.length][6] : '';
        if (note) G.notes.unshift([s.t, note]); toast('🔷 Data packet recovered · <b>' + esc(bank().topics[s.t]) + '</b><br>' + esc(note)); checkPassive(); save(); } });
      RELAYS.forEach(function (r) { if (G.relays && !G.relays[r.id] && Math.hypot(r.x - me.x, r.z - me.z) < (r.hub ? 3.5 : 9) && (!r.hub || Math.abs(r.y - me.y) < 2)) { G.relays[r.id] = true; toast('📡 Data relay found: <b>' + esc(r.name) + '</b>. Fast travel here from your journal (J).', 5000); save(); } });
      // glitch bots keep to their jobs, face you when close; come back after a while
      aimBots();
      BOTS.forEach(function (b) {
        if (b.dead) { if (T - b.dead > 150) { b.dead = 0; var tg0 = botTarget(b); if (tg0) tg0.corrupt = b; } return; }
        var d = Math.hypot(b.x - me.x, b.z - me.z);
        if (b.fight || (d < 6 && Math.abs(b.y - me.y) < 2)) { b.ry = Math.atan2(me.x - b.x, me.z - b.z); b.walk = 0; return; }
        var dx = b.tx - b.x, dz = b.tz - b.z, L2 = Math.hypot(dx, dz);
        if (L2 < 0.3 || (b.stuck || 0) > 1) { var a = Math.random() * 6.283, r = 0.6 + Math.random() * (b.r0 || 4.5), tx = b.hx + Math.sin(a) * r, tz = b.hz + Math.cos(a) * r;
          if (b.room && BC.roomAt && BC.roomAt(tx, b.hy, tz) !== b.room) { b.stuck = 0; return; }   // (each keeps to its own room)
          b.tx = tx; b.tz = tz; b.stuck = 0; return; }
        var sp = 0.9 * dt, nx = b.x + dx / L2 * sp, nz = b.z + dz / L2 * sp;
        if (blocked(nx + dx / L2 * 0.4, nz + dz / L2 * 0.4, b.y)) { b.stuck = (b.stuck || 0) + dt * 4; b.walk = 0; return; }
        b.x = nx; b.z = nz; b.ry = Math.atan2(dx, dz); b.walk = 0.6;
      });
      // the boss starts when you reach the arena
      if ((passT -= dt) < 0) { passT = 0.3; checkPassive(); }
      if (G.flags.pixel) { var pxw = [me.x - Math.sin(me.yaw - 0.9) * 1.1, me.y + 2.1 + 0.12 * Math.sin(T * 2.2), me.z - Math.cos(me.yaw - 0.9) * 1.1]; PIX.x += (pxw[0] - PIX.x) * Math.min(1, dt * 3); PIX.y += (pxw[1] - PIX.y) * Math.min(1, dt * 3); PIX.z += (pxw[2] - PIX.z) * Math.min(1, dt * 3); if (Math.hypot(PIX.x - me.x, PIX.z - me.z) > 12) { PIX.x = pxw[0]; PIX.y = pxw[1]; PIX.z = pxw[2]; } }
      // prompt, labels, HUD
      var n = BC.uiBusy() ? null : nearest();
      UI.prompt.hidden = !n; if (n) { var h = (me.fly ? '<kbd>👆</kbd>' : '<kbd>E</kbd>') + esc(n.label); if (UI.prompt._h !== h) { UI.prompt.innerHTML = h; UI.prompt._h = h; } }
      labels();
      zoneTick(dt);
      if ((hudT -= dt) < 0) { hudT = 0.2; hud(); }
    }
    if ((saveT += dt) > 20) { saveT = 0; save(); }
  }
  function blocked(x, z, y) {
    var L2 = RP.nearAll(x, z, 0.35), C = W.cols;
    for (var i = 0; i < L2.length; i++) { var c = L2[i]; if (c.y1 <= y + 0.4 || c.y0 >= y + 1.4) continue; var l = C.local(c, x, z); if (Math.abs(l[0]) <= c.hw + 0.3 && Math.abs(l[1]) <= c.hd + 0.3) return true; }
    return Math.abs(RP.floorUnder(x, z, y + 0.4, 0.2) - y) > 0.45;
  }
  // ---------------- zones: every part of the school and its grounds has a name - shown under your stats, and announced as you enter it ----------------
  //  (outside: the named areas round the grounds, and the six where malware roams - its danger level and whether you have secured it;
  //   inside: the department whose rooms you are among, and the floor)
  var AREAS = [['Upper Courtyard', -11, -44, 18], ['Main Car Park', 52, -40, 30], ['West Car Park', -97, -25, 28], ['Bus Drop-off', -45, -190, 24], ['Lower Car Park', 40, 160, 24],
    ['North Car Park', -120, -362, 22], ['Main Gates', -28, 195, 16], ['Visitor Entrance', -40, -2, 12]];
  var DEPTS = [[/Biology|Chemistry|Physics|Science/, 'Science Wing'], [/English|Maths/, 'English & Maths'], [/Languages/, 'Modern Languages'], [/ICT|Business|Reprographics/, 'ICT & Business'],
    [/Manufacture|Systems and Design|2D|3D|Ceramics|Kiln|Clay|Darkroom|Special Materials|Technician|Computer Graphics/, 'Technology & Art'], [/Home Economics/, 'Home Economics'],
    [/Music|Ensemble|Keyboard|Instrument|Recording/, 'Music Suite'], [/Gymnasium|Sports Hall|PE |PE$|Changing|Fitness|Shower|Gym /, 'Sports Block'], [/Dining|Kitchen|Multi-Purpose Hall|Stage|Chair Store/, 'Dining Hall & Stage'],
    [/Sixth Form/, 'Sixth Form'], [/History|Geography|RE /, 'Humanities'], [/Learning Support/, 'Learning Support'], [/General Office|Foyer|Interview|Medical|Staff Room|Head of|Group Room/, 'Front of School'],
    [/Boardroom|Seale/, 'Portora House']];
  function storeyName(y) { return y < -2 ? 'Level B1' : y < 2 ? 'Level 00' : y < 6 ? 'Level 01' : 'Level 02'; }
  function zoneHere() {
    // (indoors: within the buildings' footprint, or under a floor slab of theirs)
    var inside = !me.fly && ((W.inFoot && W.inFoot(me.x, me.z)) || RP.nearAll(me.x, me.z, 0.1).some(function (c) { if ((c.kind !== 3 && c.kind !== 4) || c.y0 < me.y + 2.2 || c.y0 > me.y + 9) return false; var l = W.cols.local(c, me.x, me.z); return Math.abs(l[0]) <= c.hw && Math.abs(l[1]) <= c.hd; }));
    if (inside) {
      var n = srName(me.x, me.y + 0.3, me.z), best = null, bd = 12;
      if (!n) SR.forEach(function (r) { if (Math.abs(r[2] - me.y) > 1.2) return; var d = Math.hypot(r[0] - me.x, r[1] - me.z); if (d < bd && DEPTS.some(function (q) { return q[0].test(r[3]); })) { bd = d; best = r[3]; } });
      var nm = n || best || '', dp = DEPTS.filter(function (q) { return q[0].test(nm); })[0];
      if (me.x > -45 && me.x < 25 && me.z > -36 && me.z < 0) return { name: 'Portora House', sub: storeyName(me.y), inside: true };
      return { name: dp ? dp[1] : /Circulation|Staircore|Lift|Corridor/.test(nm) || !nm ? 'Corridors' : nm, sub: storeyName(me.y), inside: true };
    }
    for (var i = 0; i < AREAS.length; i++) { var a = AREAS[i]; if (Math.hypot(me.x - a[1], me.z - a[2]) < a[3]) return { name: a[0], sub: 'School grounds', safe: true }; }
    var Z = BC.Combat && BC.Combat.zones ? BC.Combat.zones() : [], zb = null, zd = 1e9;
    Z.forEach(function (z) { var d = Math.hypot(me.x - z.cx, me.z - z.cz); if (d < z.r1 + 4 && d < zd) { zd = d; zb = z; } });
    if (zb) return { name: zb.name, sub: zb.secured ? '🛡️ Secured' : '🦠 Malware level ' + zb.lvl + ' · ' + BC.Combat.zoneAlive(zb) + ' left', danger: !zb.secured, zone: zb };
    if (CASTLE && Math.hypot(me.x - CASTLE.x, me.z - CASTLE.z) < 30) return { name: 'Portora Castle', sub: 'The ruins' };
    return { name: 'School grounds', sub: me.z < -300 ? 'Castle Lane' : me.x > 100 ? 'The lough shore' : 'ERGS' };
  }
  var ZNOW = null, ZSEEN = '', ZT = 0;
  // (v207) your own wisecracks: now and then, walking into a place, a dry one-liner in your head (never more than one a minute)
  var WISE = [
    [/ICT|Digital|Computing|Hub/, ['The ICT suite. Where passwords go to be written on sticky notes.', 'Every PC in here is “updating”. It has been since lunch.', 'Somebody has left Caps Lock on. Somebody always has.']],
    [/Science|Lab|Chemistry|Biology|Physics/, ['Nothing in here is labelled “definitely safe”. Noted.', 'The fire blanket looks well used. Encouraging.']],
    [/Dining|Canteen|Servery/, ['The Wi-Fi is strongest next to the chips. I have no further questions.', 'The queue for the tills has its own weather system.']],
    [/Library|Learning Res/, ['The quietest room in the school. Also the slowest Wi-Fi. Related? Probably.']],
    [/Staff/, ['The staff room. Here be coffee. And forty unread emails each.', 'I am not supposed to be in here. Neither is the malware. Fair’s fair.']],
    [/Sports|Fitness|Gym|PE/, ['The sports hall. My kit is in the other bag. Obviously.', 'Nobody has ever won an argument with a climbing wall.']],
    [/Music|Ensemble|Practice/, ['Somebody in here only knows the first four bars of everything.']],
    [/Art|Design|Technology|Workshop/, ['The only room where “I meant to do that” counts as a plan.']],
    [/Mathematics|Maths/, ['Maths. My calculator is more confident than I am.']],
    [/Home Economics|Food/, ['Something in here was a cake once. I respect its journey.']],
    [/Portora House/, ['Portora House. Older than the internet, and somehow better at staying up.']],
    [/Portora Castle/, ['Four hundred years old, no Wi-Fi, and still the most secure building on site.']],
    [/Boat|lough/i, ['The boat club. Water and electronics: a combination with a long, wet history.']],
    [/Rugby/, ['Nobody tackles malware like a prop forward. Nobody asked them to.']],
    [/Office|Reception/, ['Reception. The printer here has seen things.']]];
  var WISE_GROUNDS = ['Fresh air. No notifications. Unsettling.', 'Outside. The Wi-Fi gave up three trees ago.'], WISE_DANGER = ['That is a lot of red on the map. I am sure it is fine.', 'Malware ahead. I have read the terms and conditions. Nobody has read the terms and conditions.'];
  var wiseT = -1e9;
  function wisecrack(z) { if (!z || T - wiseT < 60 || Math.random() > 0.45) return; var L = null;
    if (z.danger) L = WISE_DANGER; else { for (var i = 0; i < WISE.length; i++) if (WISE[i][0].test(z.name)) { L = WISE[i][1]; break; } if (!L && /grounds/i.test(z.sub || '') && Math.random() < 0.3) L = WISE_GROUNDS; }
    if (!L) return; wiseT = T; var q = L[Math.floor(Math.random() * L.length)];
    setTimeout(function () { toast('💭 <i>' + esc(q) + '</i>', 4200, 'gwise'); }, 1400); }
  BC.wisecrack = function (q) { if (T - wiseT < 25) return; wiseT = T; toast('💭 <i>' + esc(q) + '</i>', 4200, 'gwise'); };
  function zoneTick(dt) {
    var z = zoneHere(); ZNOW = z; if (z.name === ZSEEN) { ZT = 0; return; }
    ZT += dt; if (ZT < 1.2) return; ZT = 0; var was = ZSEEN; ZSEEN = z.name;
    if (was && !(z.inside && z.name === 'Corridors')) { toast('📍 <b>' + esc(z.name) + '</b><small>' + esc(z.sub) + '</small>', 2600, 'gzone' + (z.danger ? ' bad' : '')); wisecrack(z); }
  }
  function hud() {
    var B = bank(), l = lvl(), x0 = (l - 1) * (l - 1) * 60, x1 = l * l * 60;
    $('gStat').innerHTML = '<b>' + esc(B.name) + '</b> · Level ' + l + '<div class="gh-bar"><i style="width:' + ((G.xp - x0) / (x1 - x0) * 100) + '%"></i></div>' +
      '<div class="gh-bar hp" title="Integrity"><i style="width:' + G.integ + '%"></i></div><div class="gh-row"><span>🪙 ' + G.bits + '</span><span>🔷 ' + Object.keys(G.packets).length + '</span><span>🦠 ' + (G.kills || 0) + '</span><span>🤖 ' + G.botN + '</span></div>' +
      (ZNOW ? '<div class="gh-zone" style="margin-top:4px;font-size:12px;color:' + (ZNOW.danger ? '#ff8a9a' : '#bfe3ff') + '">📍 ' + esc(ZNOW.name) + ' <span style="opacity:.75">· ' + esc(ZNOW.sub) + '</span></div>' : '');
    var Qt = tracked(), ch = Qt && (S.CHAPTERS || []).filter(function (c) { return c.n === Qt.ch; })[0];
    $('gQuest').innerHTML = (Qt ? '<span style="font-size:11px;color:#9fb3c8;text-transform:uppercase;letter-spacing:.06em">' + esc(Qt.side ? 'Side quest' : ch ? ch.title : '') + '</span><br>' : '') + '<b>' + esc(Qt ? Qt.title : 'Free roam') + '</b><small>' + esc(hintOf(Qt)) + '</small>';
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
    var cam = R.camEye; if (!cam) return; var shown = 0, cand = [], placed = [], small = Math.min(innerWidth, innerHeight) < 540, maxN = small ? 3 : 7;
    ['gHud', 'gBtns', 'top', 'gTouch', 'gCbt', 'gArrow', 'gPrompt'].forEach(function (id) { var e = document.getElementById(id); if (!e || e.hidden) return; var r = e.getBoundingClientRect(); if (r.width > 1) placed.push([r.left, r.top, r.right, r.bottom]); });   // (never under the HUD's own cards and buttons)
    // (nearest first; a label that would sit on top of a nearer one is left out, so names never pile up in a heap - on a phone, three at most)
    function put(x, y, z, html, cls, dist, len) { cand.push([dist, x, y, z, html, cls, len]); }
    function place(c) { if (shown >= maxN) return; var p = R.project(c[1], c[2], c[3]); if (!p || p[0] < -50 || p[0] > innerWidth + 50 || p[1] < 0) return;
      var w = Math.max(56, c[6] * (small ? 6 : 7.2)) + 18, h = small ? 18 : 24, bx = [p[0] - w / 2, p[1] - h, p[0] + w / 2, p[1]];
      if (placed.some(function (q) { return bx[0] < q[2] + 4 && bx[2] > q[0] - 4 && bx[1] < q[3] + 3 && bx[3] > q[1] - 3; })) return; placed.push(bx);
      var d = labelPool[shown] || (labelPool[shown] = el('div', null, '', UI.labels)); d.style.display = ''; d.className = c[5] || ''; if (d._h !== c[4]) { d.innerHTML = c[4]; d._h = c[4]; } d.style.left = p[0] + 'px'; d.style.top = p[1] + 'px'; shown++; }
    NPCS.forEach(function (n) { if (!npcVisible(n)) return; var d = Math.hypot(n.x - me.x, n.z - me.z); if (d < 11 && Math.abs(n.y - me.y) < 2.5 && seen(n.x, n.y + 1, n.z)) put(n.x, n.y + 2.05, n.z, esc(n.name) + '<small>' + esc(n.role.split(' · ')[0]) + '</small>', '', d, Math.max(n.name.length, small ? 0 : n.role.split(' · ')[0].length)); });
    BOTS.forEach(function (b) { if (b.dead) return; var d = Math.hypot(b.x - me.x, b.z - me.z); if (d < 9 && Math.abs(b.y - me.y) < 2.5 && seen(b.x, b.y + 1, b.z)) put(b.x, b.y + 1.7, b.z, esc(b.name) + '<small>Glitch bot · ' + esc(jobOf(b)) + '</small>', 'bad', d, Math.max(10, jobOf(b).length * 0.75)); });
    SCN.forEach(function (q) { var d = Math.hypot(q[0] - me.x, q[2] - me.z); if (d < 11 && Math.abs(q[1] - me.y) < 2.5) put(q[0], q[1] + 2.0, q[2], esc(q[3]) + '<small>' + esc(q[4]) + '</small>', '', d, Math.max(q[3].length, q[4].length * 0.8)); });
    cand.sort(function (a, b) { return a[0] - b[0]; }); cand.forEach(place);
    for (var i = shown; i < labelPool.length; i++) labelPool[i].style.display = 'none';
  }
  function seen(x, y, z) {   // a clear line from the eye (walls block labels)
    var e = R.camEye, n = Math.ceil(Math.hypot(x - e[0], z - e[2]) / 0.5);
    for (var i = 1; i < n; i++) { var t = i / n, px = e[0] + (x - e[0]) * t, pz = e[2] + (z - e[2]) * t, py = e[1] + (y - e[1]) * t, L2 = RP.nearAll(px, pz, 0.05);
      for (var k = 0; k < L2.length; k++) { var c = L2[k]; if ((c.kind === 1) && py > c.y0 && py < c.y1) { var l = W.cols.local(c, px, pz); if (Math.abs(l[0]) <= c.hw && Math.abs(l[1]) <= c.hd) return false; } } }
    return true;
  }

  // ---------------- drawing ----------------
  // ---------------- life in the grounds: the Medallion XV training on the near pitch, a crew carrying their eight out to the pontoon ----------------
  function scenePts() {
    var ES = BC.ESTATE_SITES || {}, out = {};
    var P3 = ES.pitches && ES.pitches[2]; if (P3) { var c = Math.cos(P3.a), s = Math.sin(P3.a); out.pitch = P3; out.pf = function (lx, lz) { return [P3.x + lx * c + lz * s, P3.z - lx * s + lz * c]; }; out.coach = out.pf(P3.X + 3.5, 4); }
    var Y0 = BC.BOAT_YARD || { x: 146.0, z: 58.0, a: -0.10 }, cy = Math.cos(Y0.a), sy = Math.sin(Y0.a); out.yf = function (lx, lz) { return [Y0.x + lx * cy + lz * sy, Y0.z - lx * sy + lz * cy]; }; out.pontoon = out.yf(6.5, 2);
    return out;
  }
  var KIT = null, KIT1 = null, CREW = null, SCN = [];
  // (the robots out in the grounds have names too: the squads' players from ERGS Live (below), the coaches and the Boat Club's crew
  //  named for their jobs - Bow-Bot to Stroke-Bot, and Cox-Bot; these are the stand-ins while the team sheets load)
  var KIT_NAMES = ['Prop-Bot', 'Hooker-Bot', 'Lock-Bot', 'Flanker-Bot', 'Scrum-Bot', 'Fly-Bot', 'Centre-Bot', 'Wing-Bot', 'Full-Bot', 'Tackle-Bot', 'Ruck-Bot', 'Kick-Bot', 'Coach-Bot'];
  var CREW_NAMES = ['Bow-Bot', 'Oar-Bot', 'Blade-Bot', 'Catch-Bot', 'Drive-Bot', 'Feather-Bot', 'Rigger-Bot', 'Stroke-Bot', 'Cox-Bot'];
  function scn(x, y, z, name, role) { if (SCN.length < 40) SCN.push([x, y, z, name, role]); }
  function sceneLooks() {
    if (KIT || !BC.Char || !BC.Char.OPTIONS) return; KIT = []; CREW = [];
    // (v197: people in kit - the squads in navy jerseys hooped in red, navy shorts and socks; the crew in navy rowing suits with a red side
    //  stripe, as in the club's photographs, the cox in a jacket and cap)
    // (v199: robots in kit - the squads in navy jerseys hooped in red, the crew in navy rowing suits, the cox in a cap)
    function rugby(seed, tall) { var l = pupilLook(seed); if (!l) return null; l.c1 = '#13294b'; l.c2 = '#c8202f'; l.c3 = '#13294b'; l.pattern = 'hoops'; l.skirt = false; l.back = 'none'; l.hat = 'none'; l.scale = tall ? 0.93 : 0.86; return l; }
    for (var i = 0; i < 14; i++) { var l = rugby(200 + i, false); if (!l) return; KIT.push(l); }
    KIT1 = []; for (i = 0; i < 13; i++) KIT1.push(rugby(240 + i, true));
    for (i = 0; i < 9; i++) { var r = pupilLook(300 + i); r.c1 = '#1d3f8f'; r.c2 = '#ffffff'; r.c3 = '#1d3f8f'; r.pattern = 'none'; r.skirt = false; r.back = 'none'; r.hat = i === 8 ? 'cap' : 'none'; r.scale = i === 8 ? 0.8 : 0.9; CREW.push(r); }
  }
  function scenes(R, shadow, e) {
    if (!shadow) SCN.length = 0;
    sceneLooks(); if (!KIT) return; var SP = scenePts();
    function vis(x, y, z) { var d = Math.hypot(x - e[0], z - e[2]); return d < (shadow ? 30 : 75) && R.inView(x, y + 1, z, 1.5); }
    // the squads training: the Medallion XV on the near pitch, the 1st XV on the next - three lines of four run a passing drill up the
    //  pitch and jog back, the ball passed along each line, their coach on the touchline. Every player is named from the squad's
    //  latest team sheet on ERGS Live (first name and initial), the coaches are Coach-Bots
    function drill(P, LOOKS, NAMES, team, ph0, seed0) {
      if (!P || Math.hypot(P.x - e[0], P.z - e[2]) > 120) return; var c = Math.cos(P.a), sn = Math.sin(P.a);
      function pf(lx, lz) { return [P.x + lx * c + lz * sn, P.z - lx * sn + lz * c]; }
      for (var g = 0; g < 3; g++) { var ph = ((T / 22 + g / 3 + ph0) % 1), run = ph < 0.5, f = run ? ph / 0.5 : (ph - 0.5) / 0.5, lz = run ? -24 + 48 * f : 24 - 48 * f, ry0 = run ? 0 : Math.PI;
        for (var k = 0; k < 4; k++) { if (NAMES.length && g * 4 + k >= NAMES.length) continue;   // (as many as the team sheet names)
          var lx = -18 + g * 1.2 + k * 4.2, q = pf(lx, lz + (run ? -k * 1.1 : k * 0.4)), y = W.groundAt(q[0], q[1]);
          if (!vis(q[0], y, q[1])) continue;
          BC.Char.draw(R, LOOKS[g * 4 + k], { t: T * (run ? 1.6 : 1.0) + k, walk: run ? 1.3 : 0.55, seed: seed0 + g * 4 + k }, q[0], y, q[1], P.a + ry0); if (!shadow) scn(q[0], y, q[1], NAMES[g * 4 + k] || KIT_NAMES[g * 4 + k], team); }
        if (run && !shadow && R.meshCache.sph) { var pass = (f * 6) % 1, from = Math.floor(f * 6) % 4, to = Math.min(3, from + 1), bxx = -18 + g * 1.2 + (from + (to - from) * pass) * 4.2, bq = pf(bxx, lz - (from + pass) * 1.1 + 0.6), by = W.groundAt(bq[0], bq[1]) + 1.1 + Math.sin(pass * Math.PI) * 0.5;
          R.draw(R.meshCache.sph, M4.trs(bq[0], by, bq[1], P.a + T * 3, 0.17, 0.11, 0.11), [0.95, 0.93, 0.86], 0); } }
      var cq = pf(P.X + 2.2, 4), cyy = W.groundAt(cq[0], cq[1]); if (vis(cq[0], cyy, cq[1])) { BC.Char.draw(R, LOOKS[12], { t: T, walk: 0, seed: seed0 + 12, talk: Math.sin(T * 0.7 + seed0) > 0.2 }, cq[0], cyy, cq[1], P.a - Math.PI / 2); if (!shadow) scn(cq[0], cyy, cq[1], 'Coach-Bot', team + ' coach'); }
    }
    var PIT = (BC.ESTATE_SITES || {}).pitches || [];
    drill(PIT[2], KIT, SQUADS.meds, 'Medallion XV', 0, 11);
    drill(PIT[1], KIT1, SQUADS.xv1, '1st XV', 0.37, 61);
    // the crew: out of the boat shed, down the hard standing and the gangway to the pontoon with the boat on their shoulders, the boat
    //  lowered to the water and lifted again, and back up to the shed (a 90 s round)
    if (SP.yf && Math.hypot(144 - e[0], 55 - e[2]) < 110) {
      var PATH = [[5.0, 20], [6.0, 8], [7.0, -5], [9.45, -4.2], [9.45, 3.5], [9.45, 14]].map(function (q) { return SP.yf(q[0], q[1]); });   // (v190: the yard as the aerial has it - js/estate.js YARD)
      var LEN = [0]; for (var i = 1; i < PATH.length; i++) LEN.push(LEN[i - 1] + Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]));
      var TOT = LEN[LEN.length - 1];
      function at(sd) { sd = Math.max(0, Math.min(TOT, sd)); for (var i = 1; i < PATH.length; i++) if (sd <= LEN[i]) { var t = (sd - LEN[i - 1]) / (LEN[i] - LEN[i - 1] || 1), a = PATH[i - 1], b = PATH[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])]; } var q = PATH[PATH.length - 1]; return [q[0], q[1], 0]; }
      var cyc = T % 90, s0, walking = true, low = 0;
      if (cyc < 38) s0 = TOT * cyc / 38; else if (cyc < 52) { s0 = TOT; walking = false; low = cyc < 45 ? (cyc - 38) / 7 : 1 - (cyc - 45) / 7; } else s0 = TOT * (1 - (cyc - 52) / 38);
      var back = cyc >= 52, pts = [];
      for (var k2 = 0; k2 < 8; k2++) { var q2 = at(s0 - 1.6 - k2 * 1.45), side = (k2 % 2 ? 1 : -1) * 0.42, nx = Math.cos(q2[2]), nz = -Math.sin(q2[2]); pts.push([q2[0] + nx * side, q2[1] + nz * side, q2[2]]); }
      var lead = at(s0 + 0.6), tail = at(s0 - 13.0), mid = at(s0 - 6.5), heading = Math.atan2(lead[0] - tail[0], lead[1] - tail[1]);
      pts.forEach(function (q3, k3) { var y = floorAt(q3[0], q3[1], 1e3) ; y = W.groundAt(q3[0], q3[1]) > -26.8 ? floorAt(q3[0], q3[1], W.groundAt(q3[0], q3[1]) + 2) : y;
        if (vis(q3[0], y, q3[1])) { BC.Char.draw(R, CREW[k3], { t: T + k3 * 0.3, walk: walking ? 0.55 : 0, seed: 40 + k3 }, q3[0], y, q3[1], back ? heading + Math.PI : heading); if (!shadow) scn(q3[0], y, q3[1], CREW_NAMES[k3], 'Boat Club eight'); } });
      var cx = at(s0 + 1.8), cy2 = floorAt(cx[0], cx[1], W.groundAt(cx[0], cx[1]) + 2);
      if (vis(cx[0], cy2, cx[1])) { BC.Char.draw(R, CREW[8], { t: T, walk: walking ? 0.55 : 0, seed: 49, talk: true }, cx[0], cy2, cx[1], back ? heading + Math.PI : heading); if (!shadow) scn(cx[0], cy2, cx[1], CREW_NAMES[8], 'Boat Club cox'); }
      if (!shadow && R.meshCache.rbox) {   // the boat, upside down on their shoulders (lowered to the water at the pontoon and lifted again)
        var by2 = floorAt(mid[0], mid[1], W.groundAt(mid[0], mid[1]) + 2) + 1.55, wx = mid[0], wz = mid[1];
        if (low > 0) { var o2 = SP.yf(12.0, 0), o1 = SP.yf(9.45, 0); wx = mid[0] + (o2[0] - o1[0]) * low; wz = mid[1] + (o2[1] - o1[1]) * low; by2 = by2 + (-26.5 - by2) * low; }
        if (Math.hypot(wx - e[0], wz - e[2]) < 90) { R.draw(R.meshCache.rbox, M4.trs(wx, by2, wz, heading + Math.PI / 2, 12.4, 0.3, 0.46), [0.95, 0.95, 0.92], 0);
          R.draw(R.meshCache.rbox, M4.trs(wx, by2 + 0.16, wz, heading + Math.PI / 2, 12.2, 0.04, 0.12), [0.82, 0.12, 0.16], 0); } }
    }
  }
  function chars(R, shadow) {
    if (!BC.Char) return; var e = R.camEye || [me.x, me.y, me.z];
    scenes(R, shadow, e);
    var onRoad = BC.cine && BC.cine.on && BC.cineNearRoute ? function (o) { return BC.cineNearRoute(o.x, o.z, 3.2); } : function () { return false; };   // (nobody stands in the film car's way)
    NPCS.forEach(function (n) { if (!npcVisible(n) || n.id === 'glitch' || onRoad(n)) return; var d = Math.hypot(n.x - e[0], n.z - e[2]);   /* (THE GLITCH itself is drawn as the pixel hive: js/glitch.js) */ if (n.kind === 'pupil' && (shadow || d > 26 || Math.abs(n.y - e[1]) > 3.5)) return; if (d > (shadow ? 30 : n.id === 'glitch' ? 160 : 70) || !R.inView(n.x, n.y + 1, n.z, 1.5)) return;
      if (n.object) { objectModel(R, n); return; }
      var face = !n.sit && (n.talking || Math.hypot(n.x - me.x, n.z - me.z) < 3.5); var ry = face ? Math.atan2(me.x - n.x, me.z - n.z) : n.ry0;   // (seated at a desk: stays facing it)
      n.ry += (((ry - n.ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * 0.15;
      BC.Char.draw(R, n.look, { t: T + n.seed, walk: n.walk || 0, seed: n.seed, sit: !!n.sit, talk: !!n.talking, wave: !n.talking && d < 5 && G && pendingFor(n.id) ? 1 : 0, lookX: 0 }, n.x, n.y - (n.sit && !(n.look && n.look.human) ? 0.2 : 0) + (n.id === 'glitch' ? 0.3 * Math.sin(T * 1.7) : 0), n.z, n.ry); });   // (seated: down on the chair)
    BOTS.forEach(function (b) { if (b.dead || onRoad(b)) return; var d = Math.hypot(b.x - e[0], b.z - e[2]); if (d > (shadow ? 30 : 70) || !R.inView(b.x, b.y + 1, b.z, 1.5)) return;
      BC.Char.draw(R, b.look, { t: T + b.seed, walk: b.walk || 0, seed: b.seed, talk: !!b.fight }, b.x, b.y + 0.05 * Math.sin(T * 3 + b.seed), b.z, b.ry); });
    if (G.flags && G.flags.pixel && !shadow && R.meshCache.rbox) {   // PIXEL, your drone companion, at your shoulder
      var pm = M4.trs(PIX.x, PIX.y, PIX.z, me.yaw + Math.PI, 0.5, 0.5, 0.5);
      [['rbox', [0, 0, 0], [0.5, 0.3, 0.5], [0.95, 0.97, 1], 0], ['sph', [0, 0.02, 0.26], [0.22, 0.22, 0.08], [0.25, 0.95, 1], 1], ['cyl', [0, 0.22, 0], [0.04, 0.14, 0.04], [0.5, 0.55, 0.6], 0], ['sph', [0, 0.3, 0], [0.08, 0.08, 0.08], [1, 0.4, 0.6], 1]].forEach(function (q) {
        R.draw(R.meshCache[q[0]], M4.mul(pm, M4.trs(q[1][0], q[1][1], q[1][2], 0, q[2][0], q[2][1], q[2][2])), q[3], q[4]); });
      [-1, 1].forEach(function (sd) { R.draw(R.meshCache.rbox, M4.mul(pm, M4.trs(sd * 0.36, 0.05, 0, T * 30 * sd, 0.3, 0.02, 0.06)), [0.2, 0.22, 0.26], 0); }); }
  }
  // the story's objects: the Wardrobe Mirror, the CTF notice board, the Data Kiosk
  function objectModel(R, n) {
    var mc = R.meshCache, w = M4.trs(n.x, n.y, n.z, n.ry0 || 0); if (!mc.box) return;
    function bx(x, y, z, sx, sy, sz, col, em) { R.draw(mc.box, M4.mul(w, M4.trs(x, y, z, 0, sx, sy, sz)), col, em || 0); }
    if (n.id === 'wardrobe') { bx(0, 1.0, 0, 0.9, 2.0, 0.1, [0.42, 0.28, 0.16]); bx(0, 1.0, 0.06, 0.74, 1.8, 0.02, [0.75, 0.88, 0.95], 0.35); bx(0, 0.04, 0, 1.0, 0.08, 0.5, [0.35, 0.24, 0.14]); }
    else if (n.id === 'board' && n.wall) {   // on the wall: the CTF board in its frame, a school notice board either side
      [[-2.2, 0], [0, 1], [2.2, 0]].forEach(function (q) { var x0 = q[0], z0 = -0.3, ctf = q[1];
        bx(x0, 1.45, z0 - 0.005, 1.5, 1.05, 0.03, [0.78, 0.8, 0.82]); bx(x0, 1.45, z0 + 0.012, 1.4, 0.95, 0.02, ctf ? [0.62, 0.45, 0.28] : [0.18, 0.3, 0.55]);   // (aluminium frame, cork / blue felt)
        (ctf ? [[-0.4, 1.6, [1, 0.85, 0.3]], [0.1, 1.65, [0.6, 0.9, 1]], [0.45, 1.35, [1, 0.6, 0.7]], [-0.2, 1.25, [0.7, 1, 0.6]]]
             : [[-0.42, 1.62, [0.97, 0.97, 0.95]], [0.05, 1.6, [1, 0.93, 0.6]], [0.44, 1.58, [0.97, 0.97, 0.95]], [-0.3, 1.22, [0.8, 0.9, 1]], [0.2, 1.24, [0.97, 0.97, 0.95]]])
          .forEach(function (p) { bx(x0 + p[0], p[1], z0 + 0.03, ctf ? 0.3 : 0.24, ctf ? 0.24 : 0.32, 0.01, p[2], ctf ? 0.2 : 0.05); });
        if (ctf) bx(x0, 2.03, z0 + 0.02, 0.9, 0.1, 0.01, [0.95, 0.2, 0.3], 0.5); }); }   // (its red header strip)
    else if (n.id === 'board') { bx(-0.6, 0.6, 0, 0.06, 1.2, 0.06, [0.3, 0.3, 0.32]); bx(0.6, 0.6, 0, 0.06, 1.2, 0.06, [0.3, 0.3, 0.32]); bx(0, 1.35, 0, 1.4, 0.95, 0.06, [0.62, 0.45, 0.28]);
      [[-0.4, 1.5, [1, 0.85, 0.3]], [0.1, 1.55, [0.6, 0.9, 1]], [0.45, 1.25, [1, 0.6, 0.7]], [-0.2, 1.15, [0.7, 1, 0.6]]].forEach(function (p) { bx(p[0], p[1], 0.04, 0.3, 0.24, 0.01, p[2], 0.2); });
      bx(0, 1.88, 0.04, 0.7, 0.1, 0.01, [0.22, 1, 0.62], 0.8); }
    else { bx(0, 0.55, 0, 0.5, 1.1, 0.4, [0.12, 0.14, 0.18]); bx(0, 1.25, 0.05, 0.56, 0.42, 0.06, [0.1, 0.4, 0.9], 0.9); bx(0, 1.25, 0.09, 0.46, 0.08, 0.01, [1, 1, 1], 1); }
  }
  var MESH = {};
  function shapes() { if (MESH.oct) return; MESH.oct = R.prim('g_oct', BC.P.octa()); MESH.cyl = R.prim('g_cyl', BC.P.cyl(16)); MESH.tor = R.prim('g_tor', BC.P.torus(24, 0.08)); }
  // ---------------- the computer pillars (the Firewall Trials' posts and the data relays): each sunk under a steel hatch in the
  //  grass, it bursts up out of the ground - a shudder, a spray of earth, a hum - when you come within 26 m, and sinks back once you
  //  are 40 m off. In the opening film they stay down until THE GLITCH locks the school, when the Gates' pair burst up (js/cine.js).
  //  Always on grass - never on a road, a drive, a car park, a path or a court: one put there is moved to the nearest clear grass (pillarsOffRoad) ----------------
  var PIL_LAST = 0;
  function pillarList() { return TRIALS.map(function (t) { t.pk = 't'; return t; }).concat(RELAYS.filter(function (r) { return !r.hub; }).map(function (r) { r.pk = 'r'; return r; })); }
  function roadish(x, z) { var c = W.clsAt ? W.clsAt(x, z) : 0; if (c >= 3) return true;   // (on grass only: not a road, a drive, a car park, paving or a court)
    var rn = W.roadNear && W.roadNear(x, z); return !!(rn && rn[0] < ((rn[2] && rn[2].w) || 6) / 2 + 1.2); }
  function pillarSpotOK(x, z) { if (W.inFoot && W.inFoot(x, z)) return false; if (W.waterDist && W.waterDist(x, z) < 2) return false;
    for (var a = 0; a < 8; a++) { var px = x + Math.cos(a * 0.785) * 1.5, pz = z + Math.sin(a * 0.785) * 1.5; if (roadish(px, pz)) return false; } if (roadish(x, z)) return false;
    var gy = W.groundAt(x, z); if (floorAt(x, z, gy + 2) > gy + 0.3) return false;   // (on the ground itself, not up on a planter or a wall)
    return !blockedAt(x, z, gy, 0.8); }
  function pillarsOffRoad() { pillarList().forEach(function (p) { if (pillarSpotOK(p.x, p.z)) return;
      for (var r = 1; r <= 70; r += r < 24 ? 0.5 : 1) { var best = null, na = r < 24 ? 24 : 48; for (var k = 0; k < na; k++) { var a = k / na * Math.PI * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (pillarSpotOK(x, z)) { best = [x, z]; break; } }
        if (best) { p.x = +best[0].toFixed(2); p.z = +best[1].toFixed(2); p.y = floorAt(p.x, p.z, W.groundAt(p.x, p.z) + 2); return; } } }); }
  function pillarCol(p) { if (p.col || !W.cols) return; p.col = W.cols.add(p.x, p.z, p.pk === 't' ? 0.3 : 0.45, p.pk === 't' ? 0.3 : 0.45, 0, p.y - 0.2, p.y + 2.8, 7); p.col.game = true; p.col.off = true; }
  function backOut(k) { var c = 2.2; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k; }
  function pillarsDraw(e) {
    var now = BC.cineClock ? BC.cineClock() : performance.now(), dt = Math.max(0, Math.min(0.1, (now - (PIL_LAST || now)) / 1000)); PIL_LAST = now;   // (on the film's clock while a film runs)
    var film = BC.cine && BC.cine.on, box = R.meshCache.box, disc = R.meshCache.disc || box, sph = R.meshCache.sph || box;
    pillarList().forEach(function (p) {
      if (Math.hypot(p.x - e[0], p.z - e[2]) > 200) return; pillarCol(p);
      var d = Math.hypot(p.x - me.x, p.z - me.z), want = film ? (p.force ? 1 : 0) : (d < 26 ? 1 : d > 40 ? 0 : (p.up || 0));
      if (want && !p.up && !film && d < 30) sfx('rise'); if (want && !p.up && film) sfx('rise');
      p.up = want; p.k = Math.max(0, Math.min(1, (p.k || 0) + (want ? dt / 1.1 : -dt / 1.6)));
      if (p.col) p.col.off = p.k < 0.6;
      var k = p.k, ek = want ? (k <= 0 ? 0 : Math.min(1.12, backOut(k))) : k * k * (3 - 2 * k), H = p.pk === 't' ? 3.3 : 2.9, yo = -(1 - ek) * (H + 0.15);
      var shake = want && k > 0 && k < 0.6 ? 0.03 * Math.sin(now * 0.09) : 0, x = p.x + shake, z = p.z - shake, y = p.y + yo;
      // the hatch in the grass: a steel disc with a glowing seam (lit brighter while the pillar is coming up)
      var seam = p.pk === 't' ? (G.trials[p.id] ? [0.25, 0.9, 0.5, 1] : [1.0, 0.35, 0.2, 1]) : [0.25, 0.85, 1, 1];
      R.draw(disc, M4.trs(p.x, p.y + 0.025, p.z, 0, 1.25, 0.01, 1.25), [0.2, 0.22, 0.25, 1], 0, 9);
      R.draw(MESH.tor, M4.trs(p.x, p.y + 0.03, p.z, 0, 0.66, 0.66, 0.66, Math.PI / 2), seam, k > 0 && k < 1 ? 1.6 : 0.5);
      if (k <= 0.001) return;
      // (a spray of earth and turf as it breaks through)
      if (want && k < 0.75) for (var q = 0; q < 10; q++) { var a = q * 2.4 + p.x, f = k / 0.75, rr = 0.5 + f * (1.2 + (q % 3) * 0.4), hh = 2.6 * f * (1 - f) * (0.6 + (q % 4) * 0.2);
        R.draw(box, M4.trs(p.x + Math.cos(a) * rr, p.y + 0.1 + hh, p.z + Math.sin(a) * rr, a + f * 6, 0.14 * (1 - f) + 0.03, 0.1 * (1 - f) + 0.03, 0.14 * (1 - f) + 0.03), q % 3 ? [0.3, 0.24, 0.16, 1] : [0.3, 0.45, 0.2, 1], 0); }
      if (p.pk === 't') { var tc = G.trials[p.id] ? [0.25, 0.9, 0.5, 1] : [1.0, 0.35, 0.2, 1];
        R.draw(MESH.cyl, M4.trs(x, y + 1.1, z, 0, 0.32, 2.2, 0.32), [0.18, 0.2, 0.24, 1], 0);
        R.draw(MESH.oct, M4.trs(x, y + 2.7 + 0.15 * Math.sin(T * 2), z, T, 0.35, 0.5, 0.35), tc, 1.6);
        R.draw(MESH.tor, M4.trs(x, y + 1.6, z, T * 0.7, 0.9, 0.9, 0.9, Math.PI / 2), tc, 1.2); return; }
      var r = p, on = G.relays && G.relays[r.id], jam = r.corrupt && !r.corrupt.dead;
      if (jam) { var jf = Math.sin(T * 19 + r.x) > 0; R.draw(MESH.cyl, M4.trs(x, y + 0.9, z, 0, 0.5, 1.8, 0.5), [0.16, 0.18, 0.22, 1], 0);
        R.draw(MESH.cyl, M4.trs(x + (jf ? 0.04 : -0.04), y + 2.3, z, T * 3, 0.22, 1.0, 0.22), jf ? [1, 0.18, 0.28, 1] : [0.4, 0.05, 0.1, 1], jf ? 1.6 : 0.4);
        R.draw(MESH.tor, M4.trs(x, y + 1.95, z, T * 2.6, 0.7, 0.7, 0.7, Math.PI / 2 + 0.3 * Math.sin(T * 7)), [1, 0.18, 0.28, 1], 1.0); return; }
      R.draw(MESH.cyl, M4.trs(x, y + 0.9, z, 0, 0.5, 1.8, 0.5), [0.16, 0.18, 0.22, 1], 0);
      R.draw(MESH.cyl, M4.trs(x, y + 2.3 + 0.1 * Math.sin(T * 2), z, T, 0.22, 1.0, 0.22), on ? [0.25, 0.95, 1, 1] : [0.5, 0.55, 0.6, 1], on ? 1.6 : 0.3);
      R.draw(MESH.tor, M4.trs(x, y + 1.95, z, -T * 0.9, 0.7, 0.7, 0.7, Math.PI / 2), on ? [0.25, 0.95, 1, 1] : [0.5, 0.55, 0.6, 1], on ? 1.2 : 0.2); });
  }
  // (the film: the pillars within r of (x, z) burst up now and stay up until it ends)
  function pillarsPop(x, z, r) { pillarList().forEach(function (p) { if (Math.hypot(p.x - x, p.z - z) < r) p.force = true; }); }
  function pillarsReset() { pillarList().forEach(function (p) { p.force = false; p.k = 0; p.up = 0; }); }
  function draw(R2, cam, t) {
    if (!gameOn) return; shapes();
    if (SCAF) R.draw(SCAF, M4.ident());
    if (SCAF2) R.draw(SCAF2, M4.ident());
    moversDraw();
    chars(R, false);
    var e = R.camEye;
    var film0 = BC.cine && BC.cine.on;   // (the film shows none of the game's pick-ups)
    SCAFS.forEach(function (q) { if (film0 || G.flags['scaf_' + q.id] || Math.hypot(q.x - e[0], q.z - e[2]) > 90) return; R.draw(MESH.oct, M4.trs(q.x, q.y + 0.75 + 0.1 * Math.sin(T * 2.4), q.z, T * 1.6, 0.32, 0.45, 0.32), [0.35, 1, 0.6, 1], 1.8); });
    SHARDS.forEach(function (s) { if (film0 || G.packets[s.i] || Math.hypot(s.x - e[0], s.z - e[2]) > 90 || !R.inView(s.x, s.y, s.z, 0.6)) return;
      R.draw(MESH.oct, M4.trs(s.x, s.y + 0.12 * Math.sin(T * 2 + s.i), s.z, T * 1.6 + s.i, 0.24, 0.36, 0.24), [0.3, 0.75, 1.0, 1], 1.4); });
    pillarsDraw(e);
    drawRacks(R, e);
    // the ICT stations (arcade cabinets), Easter eggs and things to fetch
    STATIONS.forEach(function (o) { if (!stationOpen(o) || Math.hypot(o.x - e[0], o.z - e[2]) > 45 || !R.inView(o.x, o.y + 1, o.z, 1.5)) return; var w = M4.trs(o.x, o.y, o.z, o.ry), dn = G.arcade[o.id] && G.arcade[o.id].done;
      R.draw(R.meshCache.box, M4.mul(w, M4.trs(0, 0.85, 0, 0, 0.7, 1.7, 0.6)), [0.13, 0.12, 0.2], 0); var cor = o.corrupt && !o.corrupt.dead, fl = cor && Math.sin(T * 23 + o.x) > 0.2;
      R.draw(R.meshCache.box, M4.mul(w, M4.trs(0, 1.25, 0.31, 0, 0.55, 0.45, 0.02)), cor ? (fl ? [1, 0.15, 0.25] : [0.35, 0.02, 0.08]) : dn ? [0.25, 0.95, 0.5] : [0.3, 0.6, 1], 1.2);
      R.draw(R.meshCache.box, M4.mul(w, M4.trs(0, 1.78, 0.2, 0, 0.66, 0.16, 0.24)), [1, 0.3, 0.75], 1); R.draw(R.meshCache.box, M4.mul(w, M4.trs(0, 0.9, 0.36, 0, 0.6, 0.08, 0.2)), [0.25, 0.25, 0.3], 0); });
    EGGS.forEach(function (o) { if (G.flags['egg_' + o.id] || Math.hypot(o.x - e[0], o.z - e[2]) > 40) return;   // (a golden egg on a white stand, turning slowly)
      R.draw(R.meshCache.cyl || R.meshCache.box, M4.trs(o.x, o.y + 0.45, o.z, 0, 0.32, 0.9, 0.32), [0.95, 0.95, 0.97], 0);
      R.draw(R.meshCache.sph, M4.trs(o.x, o.y + 1.12 + 0.03 * Math.sin(T * 2 + o.x), o.z, T * 0.8, 0.2, 0.27, 0.2), [1, 0.82, 0.25], 0.7);
      R.draw(R.meshCache.sph, M4.trs(o.x, o.y + 1.12 + 0.03 * Math.sin(T * 2 + o.x), o.z, T * 0.8, 0.205, 0.05, 0.205), [0.85, 0.2, 0.35], 0.5); });
    activeQuests().forEach(function (Q) { var st = stepOf(Q); if (!st || st.kind !== 'fetch') return; var fp = SPOT[st.at]; if (!fp || Math.hypot(fp[0] - e[0], fp[2] - e[2]) > 60) return;
      R.draw(MESH.oct, M4.trs(fp[0], fp[1] + 1.0 + 0.1 * Math.sin(T * 3), fp[2], T * 2, 0.26, 0.36, 0.26), [1, 0.62, 0.2, 1], 1.6); R.draw(MESH.tor, M4.trs(fp[0], fp[1] + 0.06, fp[2], T, 0.7, 0.7, 0.7, Math.PI / 2), [1, 0.62, 0.2, 1], 1.2); });
    // a yellow diamond over everyone who has a story step for you
    NPCS.forEach(function (n) { if (!npcVisible(n) || !pendingFor(n.id) || Math.hypot(n.x - e[0], n.z - e[2]) > 45) return; R.draw(MESH.oct, M4.trs(n.x, n.y + (n.id === 'glitch' ? 6.5 : n.object ? 2.4 : 2.55) + 0.08 * Math.sin(T * 3), n.z, T * 2, 0.16, 0.24, 0.16), [1, 0.82, 0.25, 1], 1.5); });
    var tg = target(); if (tg && Math.hypot(tg[0] - me.x, tg[2] - me.z) > 3) R.draw(MESH.oct, M4.trs(tg[0], tg[1] + 3.4 + 0.2 * Math.sin(T * 2.5), tg[2], T * 1.3, 0.4, 0.6, 0.4), [0.22, 1, 0.62, 1], 1.8);
  }
  function shadow(R2) { if (!gameOn) return; if (SCAF) R.draw(SCAF, M4.ident()); if (SCAF2) R.draw(SCAF2, M4.ident()); chars(R, true); }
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
    placeRacks(); placeStaff(); placeExtras();   // (no un-named office staff: only the story's named teachers)
    placeBots(); placePupils(); placeShards(); placeTrials(); placeRelays(); buildCastle(); buildScaffolds(); placeStory(); settle(); pillarsOffRoad();
    // (the school's people and robots a little smaller than life: the rooms read as roomy, not full)
    NPCS.concat(BOTS).forEach(function (n) { if (!n.look || n.id === 'glitch' || n.kind === 'boss') return; n.look = Object.assign({}, n.look, { scale: (n.look.scale || 1) * 0.69 }); });   // (about three quarters of a door's height)
    var gl = npc('glitch'); if (gl && BOSS) { gl.look = BOSS.look; gl.role = 'NullSec’s worm, wearing ADA'; }
    initCombat();
    // Mr Butler waits at reception for a new pupil
    var mb = npc('mrb'), rec = W.labels.filter(function (l) { return /General Office/.test(l[4] || ''); })[0];
    if (mb && rec) { var rx = rec[0] - 4.2, rz = rec[1] - 3.2, rp = spotNear(rx, rz, 0, rx, rz, null, 3) || [rx, floorAt(rx, rz, 0), rz]; mb.recep = rp; mb.x = rp[0]; mb.y = rp[1]; mb.z = rp[2]; mb.ry = mb.ry0 = Math.PI; }
    if (mb && mb.recep) { SPOT.academy = [mb.recep[0] - 1.2, mb.recep[1], mb.recep[2]]; SPOTNAME.academy = 'reception, inside the visitor entrance'; }   // the reception desk, where Mr Butler waits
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
  // ---------------- combat (js/combat.js): malware loose in the grounds, cyber-defence weapons ----------------
  var FXP = [], cbtOn = false;
  function initCombat() {
    if (!BC.Combat || cbtOn) return; cbtOn = true;
    ['cbt', 'hurt'].forEach(function (id) { if (!document.getElementById(id)) { var c = document.createElement(id === 'cbt' ? 'canvas' : 'div'); c.id = id; document.body.appendChild(c); } });
    if (!document.getElementById('crash')) el('div', { id: 'crash', hidden: '', style: 'position:fixed;inset:0;z-index:26;display:grid;place-items:center;align-content:center;background:rgba(60,0,15,.6);color:#fff;font:700 26px system-ui;text-align:center' }, '<b>⚠ SYSTEM CRASH</b><small style="display:block;font-size:15px;font-weight:500;margin-top:8px">Rebooting… please do not switch off your pupil.</small><p style="font-size:14px;font-weight:500">Tip: the school is a safe zone - go inside to heal. Upgrade weapons at the Armoury (B).</p>');
    var hw = el('div', { id: 'gCbt', style: 'position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:5;display:none;flex-direction:column;align-items:center;gap:4px;pointer-events:auto' },
      '<div class="who" style="width:220px;background:rgba(14,20,30,.78);border-radius:12px;padding:6px 10px;color:#fff;font-size:12px"><b>Health</b> <span id="hudHpT" style="float:right">100 / 100</span><div class="hp"><i id="hudHp"></i></div></div><div id="hotwrap"><div id="hbName" style="text-align:center;color:#fff;font:600 12px system-ui;text-shadow:0 1px 2px #000"></div><div id="hotbar"></div></div>');
    if (!R.meshCache.beam && BC.P) R.prim('beam', BC.P.cyl(14));
    var FX = { spawn: function (o) { if (FXP.length < 900) { o.age = 0; o.life = o.life || 0.5; o.size = o.size || 0.12; FXP.push(o); } }, dust: function (x, y, z, n) { for (var i = 0; i < (n || 8); i++) { var a = Math.random() * 6.283, v = 1 + Math.random() * 3; FXP.push({ x: x, y: y + 0.1, z: z, vx: Math.cos(a) * v, vy: 1 + Math.random() * 2, vz: Math.sin(a) * v, g: 6, life: 0.5, size: 0.14, col: [0.75, 0.72, 0.66], age: 0 }); } } };
    var CW = {
      groundAt: function (x, z) { return W.groundAt(x, z); },
      inLough: function (x, z) { return W.groundAt(x, z) < W.lough + 0.6 || (W.waterDist && W.waterDist(x, z) < 0); },
      waterDist: function (x, z) { return W.waterDist ? W.waterDist(x, z) : 99; },
      inside: function (x, z, m) { if (!W.inFoot) return false; if (W.inFoot(x, z)) return true; if (!m) return false; for (var a = 0; a < 8; a++) if (W.inFoot(x + Math.cos(a * 0.785) * m, z + Math.sin(a * 0.785) * m)) return true; return false; },
      near: function (x, z) { return RP.nearAll(x, z, 2.5).filter(function (c) { return c.kind !== 6; }).map(function (c) { var ex = Math.abs(c.hw * c.ca) + Math.abs(c.hd * c.sa), ez = Math.abs(c.hw * c.sa) + Math.abs(c.hd * c.ca); return { x0: c.cx - ex, x1: c.cx + ex, z0: c.cz - ez, z1: c.cz + ez, top: c.y1, bottom: c.y0 }; }); },
      collide: function (e, r, h) { var Ls = RP.nearAll(e.x, e.z, r + 0.2), C = W.cols, g = W.groundAt(e.x, e.z);
        for (var i = 0; i < Ls.length; i++) { var c = Ls[i]; if (c.kind === 6 || c.y1 <= e.y + 0.4 || c.y0 >= e.y + h) continue; var l = C.local(c, e.x, e.z), qx = Math.max(-c.hw, Math.min(c.hw, l[0])), qz = Math.max(-c.hd, Math.min(c.hd, l[1])), dx = l[0] - qx, dz = l[1] - qz, d = Math.hypot(dx, dz);
          if (d < r && d > 1e-4) { var p = r - d, nx = dx / d, nz = dz / d; e.x += (nx * c.ca + nz * c.sa) * p; e.z += (-nx * c.sa + nz * c.ca) * p; } }
        var f = RP.floorUnder(e.x, e.z, e.y + 0.5, 0.2); if (e.y <= f) { e.y = f; e.vy = 0; e.onGround = true; } else e.onGround = e.y - f < 0.05; },
      zones: [
        { name: 'Front Lawns', x: -8, z: 55, r: 24, lvl: 1 }, { name: 'The Drive', x: -40, z: 130, r: 26, lvl: 3 }, { name: 'Boat Club Shore', x: 112, z: 55, r: 22, lvl: 5 },
        { name: 'Eisenhower Fields', x: 62, z: -205, r: 40, lvl: 6, big: 1 }, { name: 'Rugby Pitches', x: -75, z: -420, r: 45, lvl: 9, big: 1 },
        { name: 'Castle Shore', x: 18, z: -592, r: 22, lvl: 12, boss: 1 }]
    };
    BC.Combat.init({ R: R, W: CW, player: me, cam: { get eye() { return RP.cam ? RP.cam.eye : [me.x, me.y + 1.6, me.z]; }, get target() { return RP.cam ? RP.cam.target : [me.x - Math.sin(me.yaw), me.y + 1.6, me.z - Math.cos(me.yaw)]; } },
      FX: FX, Audio: BC.Audio, G: function () { if (G && !G.look) G.look = BC.avatarLook; return G; }, mode: function () { return started && gameOn && !me.fly ? (BC.uiBusy() ? 'dialog' : 'play') : 'off'; }, T: function () { return T; },
      level: function () { return G ? lvl() : 1; }, npcs: function () { return NPCS; }, people: function () { return NPCS; }, malware: function () { return (G && G.malware) || 'calm'; }, cleared: function (zn) { checkPassive(); if (BC.cine && BC.cine.zoneCleared) BC.cine.zoneCleared(zn); },
      toast: function (h) { toast(h); }, banner: function (a, b) { banner(a, b); }, burst: function (x, y, z, n) { FX.dust(x, y, z, Math.min(30, n || 10)); }, shake: function () { },
      openPanel: function (kind, html) { busy++; var box = el('div', { class: 'cbt-panel', style: 'position:fixed;inset:0;z-index:24;display:grid;place-items:center;background:rgba(6,10,16,.6)' }, '<div class="jn" style="max-width:860px">' + html + '</div>');
        box.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = function () { box.remove(); busy--; }; }); var close0 = box.remove.bind(box); box.remove = function () { close0(); }; return box; },
      save: function () { save(); }, updateHUD: function () { hudT = 0; }, spawn: function () { return [SPAWN[0], SPAWN[1], SPAWN[2]]; } });
    // aim and attack: click (not a drag) or K / Q (F is the drone); 1-6 weapons, Tab to cycle, B the Armoury
    var cv = R.gl && R.gl.canvas, dn = null;
    if (cv) { cv.addEventListener('pointerdown', function (e) { dn = [e.clientX, e.clientY, performance.now()]; });
      cv.addEventListener('pointerup', function (e) { if (BC.plJust) { BC.plJust = false; dn = null; return; } if (!dn) return; var moved = Math.hypot(e.clientX - dn[0], e.clientY - dn[1]); if (moved < 6 && performance.now() - dn[2] < 350 && e.pointerType === 'mouse' && started && gameOn && !me.fly && !BC.uiBusy()) { BC.Combat.down(); setTimeout(function () { BC.Combat.up(); }, 60); } dn = null; }); }
    window.addEventListener('keydown', function (e) { if (!started || !gameOn || me.fly || BC.uiBusy() || e.repeat) return; if (e.code === 'KeyK' || e.code === 'KeyQ') { BC.Combat.down(); e.preventDefault(); } else if (/^Digit[1-6]$|^Tab$|^KeyB$/.test(e.code) && BC.Combat.key(e.code)) e.preventDefault(); });
    window.addEventListener('keyup', function (e) { if (e.code === 'KeyK' || e.code === 'KeyQ') BC.Combat.up(); });
    var ta = el('button', { id: 'gAtk', style: 'display:none' }, '⚔️'), tw = el('button', { id: 'tWpn', style: 'display:none' }, '🗡️');
    UI.touch.appendChild(ta); UI.touch.appendChild(tw); ta.style.display = ''; tw.style.display = '';
    ta.addEventListener('touchstart', function (e) { e.preventDefault(); BC.Combat.down(); }, { passive: false }); ta.addEventListener('touchend', function () { BC.Combat.up(); });
    tw.addEventListener('touchstart', function (e) { e.preventDefault(); BC.Combat.key('Tab'); }, { passive: false });
  }
  function combatUpdate(dt) {
    if (!cbtOn || !G || !started) return;
    var hw = document.getElementById('gCbt'); if (hw) { var showC = gameOn && !me.fly; if (hw._s !== showC) { hw._s = showC; hw.style.display = showC ? 'flex' : 'none'; } }
    if (gameOn && !me.fly && !(BC.cine && BC.cine.on)) BC.Combat.update(dt);
    for (var i = FXP.length - 1; i >= 0; i--) { var p = FXP[i]; p.age += dt; if (p.age > p.life) { FXP.splice(i, 1); continue; } p.vy -= (p.g || 0) * dt; if (p.drag) { var dk = Math.exp(-p.drag * dt); p.vx = (p.vx || 0) * dk; p.vy *= dk; p.vz = (p.vz || 0) * dk; } p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; p.z += (p.vz || 0) * dt; }
    BC.Combat.overlay();
  }
  function combatDraw(R2) { if (!cbtOn || !G || !started || !gameOn || me.fly) return; BC.Combat.draw(false);
    var bx = R.meshCache.box, sp = R.meshCache.sphere || bx; FXP.forEach(function (p) { var k = 1 - p.age / p.life, sz = p.size * (1 + (p.grow || 0) * (1 - k)) * Math.min(1, k / 0.3), r = (p.spin || 0) * p.age;   // (v202: drag, spin, a shrink away at the end of life, soft round motes as well as pixels)
      R.draw(p.sh === 'sph' ? sp : bx, M4.trs(p.x, p.y, p.z, r, sz, sz * (p.sy || 1), sz, r * 0.7), p.col || [1, 1, 1], p.glow === undefined ? 1 : p.glow); }); }
  function combatAlpha() { if (!cbtOn || !G || !started || !gameOn || me.fly) return; if (BC.Combat.drawAlpha) BC.Combat.drawAlpha(); }
  BC.hooks = BC.hooks || []; BC.hooks.push({ ready: ready, update: function (m, dt, t) { moversUpdate(m, dt, t); update(m, dt, t); combatUpdate(dt); }, draw: function (R2, c, t) { draw(R2, c, t); combatDraw(R2); }, alpha: combatAlpha, shadow: shadow, fly: fly, key: key });
  BC.game = { npcList: function () { return NPCS; }, glitch: function () { return BOSS ? { x: BOSS.x, y: BOSS.y, z: BOSS.z, hp: BOSS.hp, max: BOSS.max, gone: !!(G && done('f_boss')) } : null; }, pillarsPop: function (x, z, r) { pillarsPop(x, z, r); }, pillarsReset: function () { pillarsReset(); }, pillars: function () { return pillarList(); }, toast: function (h, ms) { toast(h, ms); }, zone: function () { return zoneHere(); }, objective: function () { var Qt = G && tracked(); return Qt ? { title: Qt.title, hint: hintOf(Qt) } : (G && G.done ? { title: 'Free roam', hint: hintOf(null) } : null); }, relays: RELAYS, travel: travel, state: function () { return G; }, npcs: NPCS, bots: BOTS, shards: SHARDS, trials: TRIALS, boss: function () { return BOSS; }, castle: function () { return CASTLE; }, journal: journal, begin: function (l) { begin(fresh(l)); }, interact: interact, spots: SPOT, stations: STATIONS, eggs: EGGS, racks: RACKS };
})(window.BC = window.BC || {});
