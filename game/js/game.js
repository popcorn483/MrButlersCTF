/* Byte City — main game: title & save slots, character creator, player and camera,
   quest engine, dialogue, HUD, journal, map, shop and settings. */
(function () {
  'use strict';
  var M4 = BC.M4, P = BC.P, hex = BC.hex, UI = BC.UI, el = UI.el, esc = UI.esc, S = BC.Story;
  var $ = function (s) { return document.querySelector(s); };
  var SAVE_PREFIX = 'bytecity-save-v1-', SETTINGS_KEY = 'bytecity-settings-v2';

  // ---------------- audio (tiny synth, no files needed) ----------------
  var Audio = (function () {
    var ctx = null, on = true;
    function ac() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ctx && ctx.state === 'suspended') ctx.resume(); return ctx; }
    function tone(f, d, type, vol, slide, delay) {
      var c = ac(); if (!c || !on) return;
      var t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
      g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02);
    }
    var lib = {
      click: function () { tone(660, 0.05, 'square', 0.04); },
      good: function () { tone(660, 0.1, 'triangle', 0.12); tone(990, 0.16, 'triangle', 0.12, 0, 0.08); },
      bad: function () { tone(220, 0.22, 'sawtooth', 0.07, 140); },
      win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.12, 0, i * 0.1); }); },
      coin: function () { tone(988, 0.07, 'square', 0.06); tone(1319, 0.18, 'square', 0.06, 0, 0.06); },
      jump: function () { tone(300, 0.15, 'sine', 0.08, 600); },
      boing: function () { tone(180, 0.35, 'sine', 0.14, 720); },
      hit: function () { tone(140, 0.12, 'square', 0.1, 60); tone(880, 0.2, 'triangle', 0.1, 1760, 0.05); },
      talk: function () { tone(440 + Math.random() * 200, 0.04, 'square', 0.025); },
      quest: function () { [392, 523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.1, 0, i * 0.09); }); },
      glitch: function () { for (var i = 0; i < 6; i++) tone(80 + Math.random() * 900, 0.06, 'sawtooth', 0.05, 0, i * 0.05); },
      splash: function () { tone(400, 0.4, 'sine', 0.1, 80); }
    };
    return { play: function (n) { if (lib[n]) try { lib[n](); } catch (e) { } }, set: function (v) { on = v; }, unlock: ac };
  })();
  BC.Audio = Audio;
  BC.qbankNow = function () { var u = (BC.Game && BC.Game.unlocked) ? BC.Game.unlocked() : 0; return BC.QBANK.filter(function (q) { return !q.unit4 || u >= 6; }); };

  // ---------------- settings ----------------
  var SET = { quality: 0.8, sound: true, sens: 1, fps: false, cycle: true, malware: 'calm' };
  try { Object.assign(SET, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { }
  function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(SET)); } catch (e) { } Audio.set(SET.sound); applyQuality(); }
  function applyQuality() { if (!R) return; R.maxPix = SET.quality <= 0.6 ? 1000000 : SET.quality < 1 ? 1500000 : SET.quality > 1 ? 3700000 : 2300000; R.scale = Math.min(SET.quality, 2.5 / Math.min(window.devicePixelRatio || 1, 2)) ; var maxT = R.gl.getParameter(R.gl.MAX_TEXTURE_SIZE) || 2048; var want = SET.quality <= 0.6 ? 0 : SET.quality < 1 ? 1024 : SET.quality > 1 ? Math.min(4096, maxT) : 2048; R.shadowsOn = !!want; if (want && R.shadowSize !== want) R.setShadowSize(want); R.postOn = SET.quality > 0.6 && !!R.pComp; R.grassOn = SET.quality > 0.6; R.env.fogR = SET.quality <= 0.6 ? [60, 170] : [80, 230]; }
  Audio.set(SET.sound);

  // ---------------- state ----------------
  function freshState(slot) {
    return {
      v: 1, slot: slot, name: '', look: BC.Char.defaultLook(), created: Date.now(), played: 0,
      pos: [0, 0, 18], ry: Math.PI, q: {}, track: null, unlocked: 0, bits: 0, xp: 0,
      arcade: {}, gems: {}, cores: {}, crates: {}, packets: {}, beacons: {}, citizens: {}, codex: {}, gallery: [], owned: {}, flags: {}, kiosk: '', title: '', tod: 0.36
    };
  }
  var G = null, slot = 0, R = null, W = null;

  function saveGame(quiet) {
    if (!G) return;
    G.pos = [player.x, player.y, player.z]; G.ry = player.ry; G.saved = Date.now();
    try { localStorage.setItem(SAVE_PREFIX + slot, JSON.stringify(G)); if (!quiet) toast('💾 Game saved'); } catch (e) { toast('⚠️ Could not save — use a save code from the menu'); }
  }
  function loadSlot(n) { try { var d = JSON.parse(localStorage.getItem(SAVE_PREFIX + n) || 'null'); return d && d.v ? d : null; } catch (e) { return null; } }
  function encodeSave(d) { var j = JSON.stringify(d), s = 0; for (var i = 0; i < j.length; i++) s = (s * 31 + j.charCodeAt(i)) >>> 0; return 'BYTECITY1.' + btoa(unescape(encodeURIComponent(j))) + '.' + s.toString(36); }
  function decodeSave(code) {
    code = String(code).trim(); var p = code.split('.'); if (p.length !== 3 || p[0] !== 'BYTECITY1') return null;
    try { var j = decodeURIComponent(escape(atob(p[1]))), s = 0; for (var i = 0; i < j.length; i++) s = (s * 31 + j.charCodeAt(i)) >>> 0; if (s.toString(36) !== p[2]) return null; var d = JSON.parse(j); return d && d.v ? d : null; } catch (e) { return null; }
  }

  // ---------------- level & ranks ----------------
  var RANKS = ['Recruit', 'Cadet', 'Byte Wrangler', 'Packet Pilot', 'Bit Detective', 'Firewall Keeper', 'Code Knight', 'Cyber Sentinel', 'Cyber Guardian', 'Cyber Legend'];
  function level(xp) { return Math.max(1, Math.floor((1 + Math.sqrt(1 + 8 * xp / 100)) / 2)); }
  function xpFor(l) { return 100 * l * (l - 1) / 2; }
  function rank(l) { return RANKS[Math.min(RANKS.length - 1, Math.floor((l - 1) / 2))]; }

  // ---------------- player ----------------
  var player = { x: 0, y: 0, z: 18, vx: 0, vy: 0, vz: 0, ry: Math.PI, onGround: true, jumps: 0, walk: 0, air: 0, squash: 0, spin: 0, safe: [0, 0, 18] };
  var cam = { yaw: Math.PI, pitch: 0.38, dist: 9, eye: [0, 5, 10], target: [0, 1, 0], fov: 1.0 };
  var keys = {}, mouse = { down: false, x: 0, y: 0 }, mode = 'title';   // title | play | dialog | game | menu | creator
  var T = 0, last = performance.now(), fpsN = 0, fpsT = 0, fpsV = 0;
  var pix = { x: 0, y: 3, z: 0 };
  var npcs = [], citizens = [], labels = {}, confetti = [], trail = [];
  var galleryMesh = null, glitchFx = 0;

  // ---------------- boot ----------------
  function boot() {
    var cv = $('#gl'), bar = $('#loadBar'), msg = $('#loadMsg');
    try { if (window.matchMedia && matchMedia('(pointer: coarse)').matches && 'ontouchstart' in window) document.body.classList.add('touch'); } catch (e) { }
    try { R = new BC.Renderer(cv); } catch (e) { $('#loading').hidden = true; $('#nogl').hidden = false; return; }
    var tips = ['Tip: pink pads bounce you onto rooftops.', 'Tip: press J for your Journal and Codex revision notes.', 'Tip: every quest is linked to the CCEA GCSE specification.', 'Tip: lost data packets glow green — 50 are hidden in the city.', 'Tip: Graphics settings are in the pause menu (Esc).'];
    $('#loadTip').textContent = tips[Math.floor(Math.random() * tips.length)];
    var steps = [
      ['Starting the graphics engine…', function () { applyQuality(); BC.Char.init(R); R.prim('beam', P.cyl(16, 1, 1, false)); }],
      ['Building Byte City…', function () { W = new BC.World(); W.build(R); }],
      ['Waking up the citizens…', function () { setupNPCs(); setupRugby(); setupCorridorPupils(); setupSport(); setupDepts(); setupEggs(); setupStations(); setupVaults(); PEOPLE = npcs.concat(citizens.map(function (c) { return { x: c.hx, z: c.hz }; }), deptHubs); bindInput(); loadPupilNames();
    if (BC.Combat) BC.Combat.init({ R: R, W: W, player: player, cam: cam, FX: FX, Audio: Audio, G: function () { return G; }, mode: function () { return mode; }, T: function () { return T; },
      level: function () { return G ? level(G.xp) : 1; }, npcs: function () { return npcs.filter(function (n) { return npcVisible(n); }); }, people: function () { return PEOPLE; }, malware: function () { return SET.malware || 'calm'; }, toast: toast, banner: banner, burst: burst,
      shake: function (a) { shakeA = Math.max(shakeA, a); }, openPanel: openPanel, save: function () { saveGame(true); }, updateHUD: updateHUD }); }],
      ['Drawing the map…', function () { updateCamera(0); try { bakeMap(); } catch (e) { } }],
      ['Ready!', function () { titleScreen(); requestAnimationFrame(frame); }]
    ], i = 0;
    (function next() {
      if (i >= steps.length) { var L = $('#loading'); L.classList.add('done'); setTimeout(function () { L.hidden = true; }, 700); return; }
      msg.textContent = steps[i][0]; bar.style.width = ((i + 1) / steps.length * 100) + '%';
      setTimeout(function () { steps[i][1](); i++; next(); }, 60);
    })();
  }

  function spotPos(s) { if (!s) return [0, 0, 0]; if (Array.isArray(s)) return W.remap3(s); var p = W.spots[s]; return p ? p.slice() : [0, 0, 0]; }
  function setupNPCs() {
    var corr = (W.corridors || []).slice(), ci = 0;
    npcs = S.NPCS.filter(function (n) { return n.id !== 'pix'; }).map(function (n) {
      var patrol = null, p;
      if (typeof n.spot === 'string' && !W.spots[n.spot] && corr.length && !n.object) {   // no classroom of their own: patrol the corridors
        var c0 = corr[(ci++ * 37) % corr.length]; patrol = corr.filter(function (c) { return Math.abs(c[1] - c0[1]) < 0.5 && Math.hypot(c[0] - c0[0], c[2] - c0[2]) < 40; }).slice(0, 6);
        p = c0.slice();
      } else p = spotPos(n.spot);
      return { def: n, id: n.id, x: p[0], y: p[1], z: p[2], hx: p[0], hz: p[2], ry: 0, seed: Math.random() * 10, look: Object.assign(BC.Char.defaultLook(), n.look || {}), patrol: patrol && patrol.length > 1 ? patrol : null, pi: 0, walk: 0 };
    });
    var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(4242);
    var SPx = function (k, dx, dz) { var s = W.spots[k]; return s ? [s[0] + (dx || 0), s[2] + (dz || 0)] : null; };
    var homes = [[-20, -100], [-5, -168], [-60, -18], [-44, 12], SPx('rm_dining', 2, 1), SPx('rm_library', 1, 2), SPx('cb_corr0'), [-30, -92], [-12, -110], [10, 40], [-158, -80], [-62, -28]].map(function (h, i) { return h || [-20 + i * 3, -95]; });
    citizens = S.CITIZEN_NAMES.map(function (nm, i) {
      var O = BC.Char.OPTIONS, h = homes[i % homes.length];
      return {
        citizen: true, id: 'cit' + i, name: nm, qi: (i * 7 + 3) % BC.QBANK.length, x: h[0], y: W.groundAt(h[0], h[1]), z: h[1], hx: h[0], hz: h[1], ry: rnd() * 6, seed: i, tx: h[0], tz: h[1], wait: rnd() * 3, walk: 0,
        look: { body: O.body[Math.floor(rnd() * O.body.length)].id, eyes: O.eyes[Math.floor(rnd() * O.eyes.length)].id, hat: ['none', 'cap', 'beanie', 'tophat', 'headphones', 'quiff', 'spikes', 'bun'][Math.floor(rnd() * 8)], back: 'none', pattern: O.pattern[Math.floor(rnd() * O.pattern.length)].id, iris: O.irises[Math.floor(rnd() * O.irises.length)], c1: O.colours[Math.floor(rnd() * 16)], c2: O.colours[Math.floor(rnd() * 16)], c3: O.colours[Math.floor(rnd() * 16)], scale: 0.9 }
      };
    });
  }
  // ---------------- pupils in uniform moving along the corridors between lessons ----------------
  function setupCorridorPupils() {
    var lines = (W.corrLines || []).filter(function (l) { return Math.hypot(l[2] - l[0], l[3] - l[1]) > 10; }), rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(777);
    var O = BC.Char.OPTIONS, n = Math.min(44, lines.length * 2);
    for (var i = 0; i < n; i++) {
      var l = lines[i % lines.length], t = rnd(), x = l[0] + (l[2] - l[0]) * t, z = l[1] + (l[3] - l[1]) * t;
      citizens.push({ citizen: true, extra: 'corridor', noTalk: true, id: 'pup' + i, name: 'Pupil', line: l, x: x, y: l[4], z: z, hx: x, hz: z, ry: 0, seed: 200 + i, tx: x, tz: z, wait: rnd() * 4, walk: 0,
        look: { body: O.body[Math.floor(rnd() * O.body.length)].id, eyes: O.eyes[Math.floor(rnd() * O.eyes.length)].id, hat: ['none', 'none', 'none', 'quiff', 'bun', 'spikes', 'headphones'][Math.floor(rnd() * 7)], back: rnd() < 0.6 ? 'pack' : 'none', pattern: 'none',
          iris: O.irises[Math.floor(rnd() * O.irises.length)], c1: '#1d2b4f', c2: rnd() < 0.5 ? '#c0392b' : '#ffffff', c3: '#2d3436', scale: 0.85 + rnd() * 0.15 } });
    }
  }
  // ---------------- sport: rugby challenges with the coach, sculling races at the boat club ----------------
  var Sport = null;
  function setupSport() {
    var pq = W.spots.pontoon;
    if (pq) citizens.push({ citizen: true, extra: 'rowcoach', id: 'rowcoach', name: 'Boat club coach', x: pq[0], y: BC.WATER_Y + 1.3, z: pq[2], hx: pq[0], hz: pq[2], ry: (W.boatWater ? W.boatWater[2] : 0) + Math.PI, seed: 88, tx: pq[0], tz: pq[2], wait: 1e9, walk: 0,
      look: Object.assign(BC.Char.defaultLook(), { hat: 'cap', c1: '#c0392b', c2: '#ffffff', c3: '#1d2b4f', pattern: 'none' }) });
    citizens.forEach(function (c) { if (c.extra === 'coach') c.noTalk = false; });
    if (BC.makeSport && !Sport) Sport = BC.makeSport({ G: function () { return G; }, W: function () { return W; }, R: function () { return R; }, player: function () { return player; }, cam: function () { return cam; }, keys: function () { return keys; }, mode: function () { return mode; },
      citizens: function () { return citizens; }, T: function () { return T; }, Audio: Audio, FX: FX, toast: toast, banner: banner, burst: burst, dialog: dialog, updateHUD: updateHUD, saveGame: saveGame, shake: function (a) { shakeA = Math.max(shakeA, a); } });
  }
  BC.SportDebug = function () { return Sport; };
  // ---------------- the 1st XV training on the Eisenhower Playing Fields ----------------
  function setupRugby() {
    var pt = (W.pitchList || [])[0]; if (!pt) return;
    var kitA = { body: 'bot', eyes: 'two', hat: 'none', back: 'none', pattern: 'hoops', c1: '#1d2b4f', c2: '#c0392b', c3: '#f5f6fa' }, kitB = { body: 'bot', eyes: 'two', hat: 'none', back: 'none', pattern: 'hoops', c1: '#f5f6fa', c2: '#2e7d32', c3: '#1e272e' };
    var ca = Math.cos(pt.ang), sa = Math.sin(pt.ang);
    function wp(lx, lz) { return [pt.x + lx * ca + lz * sa, pt.z - lx * sa + lz * ca]; }
    for (var i = 0; i < 14; i++) {
      var lx = (Math.random() - 0.5) * pt.w * 0.7, lz = (i < 7 ? -1 : 1) * (4 + Math.random() * pt.d * 0.3), p = wp(lx, lz);
      citizens.push({ citizen: true, extra: 'rugby', noTalk: true, id: 'rug' + i, name: i < 7 ? 'ERGS 1st XV' : 'ERGS 2nd XV', x: p[0], y: W.groundAt(p[0], p[1]), z: p[1], hx: p[0], hz: p[1], ry: 0, seed: 50 + i, tx: p[0], tz: p[1], wait: 0, walk: 0,
        look: Object.assign(BC.Char.defaultLook(), i < 7 ? kitA : kitB), pitch: pt, local: [lx, lz], side: i < 7 ? -1 : 1 });
    }
    var cp = wp(pt.w / 2 + 3, 0);
    citizens.push({ citizen: true, extra: 'coach', noTalk: true, id: 'rugcoach', name: 'Rugby coach', x: cp[0], y: W.groundAt(cp[0], cp[1]), z: cp[1], hx: cp[0], hz: cp[1], ry: pt.ang - Math.PI / 2, seed: 77, tx: cp[0], tz: cp[1], wait: 1e9, walk: 0, look: Object.assign(BC.Char.defaultLook(), { hat: 'cap', c1: '#2c3e50' }) });
  }
  function updateRugby(c, dt) {   // phases: drills, then everyone chases the ball carrier
    if (Sport && Sport.owns(c)) return;
    var pt = c.pitch, ph = Math.floor(T / 9) % 3, ca = Math.cos(pt.ang), sa = Math.sin(pt.ang);
    if (c.wait > 0) { c.wait -= dt; c.walk *= 0.9; return; }
    var dx = c.tx - c.x, dz = c.tz - c.z, dl = Math.hypot(dx, dz);
    if (dl < 0.6) {
      var lx, lz;
      if (ph === 2) { lx = Math.sin(T * 0.7) * pt.w * 0.3 + (Math.random() - 0.5) * 6; lz = Math.cos(T * 0.3) * pt.d * 0.3 + (Math.random() - 0.5) * 6; }
      else { lx = (Math.random() - 0.5) * pt.w * 0.8; lz = c.side * (2 + Math.random() * pt.d * 0.4); }
      c.tx = pt.x + lx * ca + lz * sa; c.tz = pt.z - lx * sa + lz * ca; c.wait = ph === 2 ? 0 : Math.random() * 1.2; return;
    }
    c.ball = ph === 2 && (c.seed % 7 === 0);
    var sp = ph === 2 ? 6.5 : 4.5; c.x += dx / dl * sp * dt; c.z += dz / dl * sp * dt; c.walk = ph === 2 ? 1 : 0.8; c.ry = turn(c.ry, Math.atan2(dx, dz), dt * 8);
    c.y = W.groundAt(c.x, c.z);
  }
  // ---------------- ERGS departments: staff stand together in their department's corner of a zone ----------------
  var DEPTS = [
    { name: 'Digital Technology', zone: 'plaza', col: '#39ff9e', staff: ['mrb', 'cipher'] },
    { name: 'Maths', zone: 'docks', col: '#54a0ff', staff: ['dot', 'loop', 'hexer'] },
    { name: 'Modern Languages', zone: 'docks', col: '#ff9f43', staff: ['morse'] },
    { name: 'Art', zone: 'docks', col: '#ff6b81', staff: ['hue'] },
    { name: 'Music', zone: 'docks', col: '#a29bfe', staff: ['sampla'] },
    { name: 'Technology & Design', zone: 'works', col: '#feca57', staff: ['ohm', 'kernel'] },
    { name: 'Physics', zone: 'works', col: '#48dbfb', staff: ['chip', 'val'] },
    { name: 'Chemistry', zone: 'works', col: '#1dd1a1', staff: ['mag'] },
    { name: 'Geography', zone: 'port', col: '#10ac84', staff: ['rhea', 'nimbus', 'reed'] },
    { name: 'Business & Economics', zone: 'cyber', col: '#f6b93b', staff: ['zip', 'bolt'] },
    { name: 'Biology', zone: 'cyber', col: '#78e08f', staff: ['patch'] },
    { name: 'History & Politics', zone: 'justice', col: '#c8a2ff', staff: ['judge', 'dpo'] },
    { name: 'English', zone: 'campus', col: '#e55039', staff: ['tcp', 'penny', 'trace'] },
    { name: 'PE', zone: 'justice', col: '#ff9ff3', staff: ['dojo'] }
  ];
  var deptHubs = [], PEOPLE = [];
  function setupDepts() {
    deptHubs = []; return;   // teachers now work in their own classrooms (no department signs)
    var free = function (x, z, rr) { return !W.near(x, z).some(function (c) { return x > c.x0 - rr && x < c.x1 + rr && z > c.z0 - rr && z < c.z1 + rr && c.bottom < 2.5; }); };
    BC.DISTRICTS.forEach(function (d) {
      var list = DEPTS.filter(function (x) { return x.zone === d.id; }); if (!list.length) return;
      list.forEach(function (dep, k) {
        var spot = null;
        for (var t = 0; t < 140 && !spot; t++) {
          var a = k * 1.9 + t * 0.47 + 0.6, r = (d.id === 'plaza' ? 10 : 9) + (t % 4) * 3.2, x = d.x + Math.sin(a) * r, z = d.z + Math.cos(a) * r;
          if (r > d.r - 4 || !free(x, z, 3.2)) continue;
          if (d.id === 'plaza' && Math.abs(x) < 6 && z > 8) continue;   // keep the spawn path clear
          if (deptHubs.some(function (h) { return Math.hypot(h.x - x, h.z - z) < 11; })) continue;
          if (npcs.some(function (n) { return DEPTS.every(function (q) { return q.staff.indexOf(n.id) < 0; }) && Math.hypot(n.x - x, n.z - z) < 4; })) continue;
          spot = [x, z];
        }
        if (!spot) return;
        var hub = { name: dep.name, col: hex(dep.col), x: spot[0], z: spot[1], ry: Math.atan2(d.x - spot[0], d.z - spot[1]), zone: d.id };
        deptHubs.push(hub);
        var staff = dep.staff.map(npcById).filter(Boolean), n = staff.length;
        staff.forEach(function (s, i) {
          var a = hub.ry + Math.PI + (n === 1 ? 0 : (i / (n - 1) - 0.5) * 1.9), rr = n === 1 ? 1.8 : 2.1;
          s.x = s.hx = hub.x + Math.sin(a) * rr; s.z = s.hz = hub.z + Math.cos(a) * rr; s.y = 0;
          s.ry = s.homeRy = Math.atan2(hub.x - s.x, hub.z - s.z); s.dept = dep.name;
        });
        W.addCol(hub.x - 0.25, hub.x + 0.25, hub.z - 0.25, hub.z + 0.25, 2.6, 0);
      });
    });
  }
  function fetchItems() { var out = []; if (!G) return out; activeQuests().forEach(function (Q) { var s = step(Q); if (s && s.kind === 'fetch') { var p = spotPos(s.at); out.push({ x: p[0], y: p[1], z: p[2], item: s.item, icon: s.icon || '📦', q: Q.id }); } }); return out; }
  function drawFetch(sh) {
    if (sh) return; var oct = R.meshCache.octa, tor = R.meshCache.torus, rb = R.meshCache.rbox || R.meshCache.box;
    fetchItems().forEach(function (f) { if (!R.inView(f.x, f.y + 1, f.z, 2)) return; var b = Math.sin(T * 2.5) * 0.15;
      R.draw(rb, M4.trs(f.x, f.y + 1 + b, f.z, T * 1.2, 0.7, 0.5, 0.5), [1, 0.85, 0.3, 1], 0.6, 3);
      R.draw(tor, M4.trs(f.x, f.y + 0.15, f.z, T, 1.4, 1.4, 1.4), [1, 0.85, 0.3, 1], 1);
      R.draw(oct, M4.trs(f.x, f.y + 2 + b, f.z, T * 2, 0.25, 0.35, 0.25), [1, 1, 1, 1], 1); });
  }
  function drawDepts(sh) {
    var box = R.meshCache.box, rb = R.meshCache.rbox || box;
    deptHubs.forEach(function (h) {
      if (sh ? Math.hypot(h.x - player.x, h.z - player.z) > 40 : !R.inView(h.x, 1.5, h.z, 3)) return;
      var W0 = M4.trs(h.x, 0, h.z, h.ry), c = h.col;
      R.draw(box, M4.mul(W0, M4.trs(0, 1.1, 0, 0, 0.16, 2.2, 0.16)), [0.25, 0.22, 0.2, 1], 0, 6);
      R.draw(rb, M4.mul(W0, M4.trs(0, 2.35, 0, 0, 2.3, 0.75, 0.14)), [0.12, 0.15, 0.22, 1], 0, 0);
      if (!sh) { R.draw(box, M4.mul(W0, M4.trs(0, 2.35, 0.08, 0, 2.1, 0.55, 0.02)), [c[0], c[1], c[2], 1], 0.7); R.draw(box, M4.mul(W0, M4.trs(0, 0.02, 0, 0, 5.6, 0.03, 5.6)), [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6, 1], 0.05, 3); }
    });
  }
  // ---------------- Easter eggs: Mr Butler's other apps hidden around the school ----------------
  var EGGS = [
    { id: 'ergslive', name: '🏉 ERGS Live scoreboard', role: 'Easter egg', kind: 'score', at: function () { return [-200, 0, -1]; }, url: 'https://popcorn483.github.io/ergs-live/', btn: '🏉 Open ERGS Live',
      lines: ['ERGS 1st XV vs The Glitch: 42 – 0. Full time.', 'This scoreboard runs on ERGS Live — the real rugby app for live scores and Team of the Week at the Eisenhower Playing Fields.'] },
    { id: 'ctfpc', name: '🚩 Mr B’s CTF terminal', role: 'Easter egg', kind: 'screen', at: function () { var s = W.spots.rm_ict1 || W.spots.rm_ict1 || W.spots.academy || [0, 0, 0]; return [s[0] + 3.5, s[1], s[2] + 2.5]; }, url: '../index.html', btn: '🚩 Open Mr B’s CTF',
      lines: ['Someone left this PC logged in to Mr B’s CTF. Flags everywhere. Lovely.', 'The real CTF has hundreds of challenges — and every flag you capture there counts towards Byte City’s “Real Flags” quest.'] },
    { id: 'dtapp', name: '📘 Digital Technology App', role: 'Easter egg', kind: 'screen', at: function () { var s = W.spots.rm_ict2 || W.spots.rm_ict1 || W.spots.academy || [0, 0, 0]; return [s[0] + 3.5, s[1], s[2] + 2.5]; }, url: 'https://popcorn483.github.io/ergsDigitalTechnology', btn: '📘 Open the revision app',
      lines: ['This screen is open on the ERGS Digital Technology App — revision notes, quizzes and past-paper practice for the whole GCSE.', 'Rumour has it pupils who use it regularly get better results. The rumour is called “evidence”.'] },
    { id: 'byteception', name: '🖥️ A very confusing PC', role: 'Easter egg', kind: 'screen', at: function () { var s = W.spots.rm_comp || W.spots.rm_ict1 || W.spots.academy || [0, 0, 0]; return [s[0] + 3.5, s[1], s[2] + 2.5]; },
      lines: ['This computer is running Byte City. Inside Byte City. On which there is a computer running Byte City.', 'Please do not think about this too hard. PIXEL has already crashed twice.'] },
    { id: 'newsletter', name: '📰 Staff noticeboard', role: 'Easter egg', kind: 'board', at: function () { var s = W.spots.rm_admin || W.spots.rm_ict1 || W.spots.academy || [0, 0, 0]; return [s[0] + 4, s[1], s[2] - 2]; },
      lines: ['“ERGS Digital Skills & AI — the latest issue is out! This week: 5 ways to save time with AI (that aren’t cheating).”', 'Underneath, in pen: “Who keeps taking the good stapler?”'] },
    { id: 'mug', name: '☕ Mr Butler’s mug', role: 'Easter egg', kind: 'mug', at: function () { var s = W.spots.rm_foyer || W.spots.rm_ict1 || W.spots.academy || [0, 0, 0]; return [s[0] + 2.5, s[1], s[2] - 3.4]; },
      lines: ['“WORLD’S OKAYEST CODER”. It’s still warm.', 'There’s a sticky note on it: “Do not use the staffroom kettle — it’s on the IoT network and NullSec turned it into a crypto miner.”'] },
    { id: 'wilde', name: '📜 Old Portora plaque', role: 'Easter egg', kind: 'plaque', at: function () { var s = W.spots.towerBase; return [s[0] + 4, 0, s[2] + 3]; },
      lines: ['“Oscar Wilde (1854–1900) and Samuel Beckett (1906–1989) were both pupils at Portora Royal School.”', 'Wilde once wrote: “I can resist everything except temptation.” The Glitch says the same about unpatched software.'] },
    { id: 'goldball', name: '🏆 Golden rugby ball', role: 'Easter egg', kind: 'ball', at: function () { var b = W.beacons.filter(function (x) { return x.id === 'b3'; })[0]; return b ? [b.x + 14, b.y - 0.4, b.z] : [0, 0, 0]; },
      lines: ['A golden rugby ball, balanced on the STEAM Block roof. Nobody knows how it got here.', 'Engraved on it: “ERGS 1st XV — still undefeated (against robots)”.'] }
  ];
  function setupEggs() {
    EGGS.forEach(function (e) { var p = e.at(); npcs.push({ def: { id: 'egg_' + e.id, name: e.name, role: e.role, object: true, egg: e }, id: 'egg_' + e.id, x: p[0], y: p[1], z: p[2], hx: p[0], hz: p[2], ry: 0, seed: 0, look: BC.Char.defaultLook() }); });
  }
  async function openEgg(n) {
    var e = n.def.egg, first = !G.flags['egg_' + e.id];
    if (first) { G.flags['egg_' + e.id] = 1; G.xp += 30; G.bits += 25; Audio.play('quest'); toast('🥚 Easter egg found! (' + Object.keys(G.flags).filter(function (k) { return k.indexOf('egg_') === 0; }).length + ' / ' + EGGS.length + ') · +30 XP +25 bits'); updateHUD(); saveGame(true); }
    var c = await dialog(e.lines.map(function (t) { return ['pix', t]; }), e.url ? [e.btn, 'Maybe later'] : null);
    if (e.url && c === 0) { try { window.open(e.url, '_blank', 'noopener'); } catch (err) { } }
    checkPassive();
  }
  function drawEggs(sh) {
    var box = R.meshCache.box, sph = R.meshCache.sphere, cyl = R.meshCache.cyl;
    npcs.forEach(function (n) {
      var e = n.def.egg; if (!e || (sh ? Math.hypot(n.x - player.x, n.z - player.z) > 30 : !R.inView(n.x, n.y + 1, n.z, 3))) return;
      var x = n.x, y = n.y, z = n.z, glow = G && !G.flags['egg_' + e.id] ? 0.5 + 0.5 * Math.sin(T * 4) : 0.2;
      if (e.kind === 'score') { R.draw(box, M4.trs(x - 3, y + 2, z, 0, 0.3, 4, 0.3), [0.2, 0.2, 0.22, 1], 0); R.draw(box, M4.trs(x + 3, y + 2, z, 0, 0.3, 4, 0.3), [0.2, 0.2, 0.22, 1], 0); R.draw(box, M4.trs(x, y + 4.5, z, 0, 7, 2.6, 0.4), [0.05, 0.08, 0.12, 1], 0); if (!sh) R.draw(box, M4.trs(x, y + 4.5, z + 0.22, 0, 6.4, 2, 0.05), [0.9, 0.12, 0.12, 1], 0.6 + glow * 0.4); }
      else if (e.kind === 'screen') { R.draw(box, M4.trs(x, y + 0.85, z, 0, 0.9, 0.6, 0.06), [0.08, 0.08, 0.1, 1], 0); if (!sh) R.draw(box, M4.trs(x, y + 0.85, z + 0.04, 0, 0.8, 0.5, 0.02), e.id === 'ctfpc' ? [0.22, 1, 0.62, 1] : [0.33, 0.63, 1, 1], 0.8 + glow * 0.2); R.draw(box, M4.trs(x, y + 0.39, z, 0, 1.2, 0.78, 0.8), [0.69, 0.48, 0.29, 1], 0); }
      else if (e.kind === 'board') { R.draw(box, M4.trs(x, y + 1.6, z, 0, 2.4, 1.6, 0.1), [0.55, 0.43, 0.39, 1], 0); if (!sh) R.draw(box, M4.trs(x, y + 1.6, z + 0.06, 0, 2.1, 1.3, 0.02), [0.99, 0.96, 0.89, 1], glow * 0.4); }
      else if (e.kind === 'mug') { R.draw(cyl, M4.trs(x, y + 1.25, z, 0, 0.26, 0.32, 0.26), [1, 1, 1, 1], glow * 0.5, 9); }
      else if (e.kind === 'plaque') { R.draw(box, M4.trs(x, y + 1.2, z, 0, 1.6, 1.1, 0.15), [0.55, 0.42, 0.18, 1], glow * 0.5, 9); R.draw(box, M4.trs(x, y + 0.3, z, 0, 0.3, 0.6, 0.3), [0.4, 0.4, 0.4, 1], 0); }
      else if (e.kind === 'ball') { R.draw(sph, M4.trs(x, y + 0.5, z, T, 0.5, 0.36, 0.36), [1, 0.82, 0.25, 1], 0.6 + glow * 0.4, 9); }
    });
  }
  function setupStations() {
    var used = npcs.map(function (n) { return [n.x, n.z]; });
    S.STATIONS.forEach(function (st, i) {
      var d = BC.DISTRICTS.filter(function (x) { return x.id === st[3]; })[0], spot = null;
      for (var tries = 0; tries < 80 && !spot; tries++) {
        var a = (i * 2.399 + tries * 0.61) % (Math.PI * 2), r = d.r - 5 - (tries % 4) * 2.2, x = d.x + Math.sin(a) * r, z = d.z + Math.cos(a) * r;
        if (Math.hypot(x, z) < 14) continue;
        var blocked = W.near(x, z).some(function (c) { return x > c.x0 - 2 && x < c.x1 + 2 && z > c.z0 - 2 && z < c.z1 + 2 && c.bottom < 2; }) || BC.SCHOOL.inBase(x, z, 2);
        if (blocked || used.some(function (u) { return Math.hypot(u[0] - x, u[1] - z) < 4.5; })) continue;
        spot = [x, z];
      }
      if (!spot) spot = [d.x + 4 + i, d.z + 4];
      used.push(spot);
      var ry = Math.atan2(d.x - spot[0], d.z - spot[1]);
      W.addCol(spot[0] - 0.7, spot[0] + 0.7, spot[1] - 0.7, spot[1] + 0.7, 2.6, 0);
      npcs.push({ def: { id: 'st_' + st[0], name: '🕹️ ' + st[1], role: st[2], object: true, station: { game: st[0], pass: st[4], title: st[1], topic: st[2], district: st[3] } }, id: 'st_' + st[0], x: spot[0] + Math.sin(ry) * 1.1, y: 0, z: spot[1] + Math.cos(ry) * 1.1, cx: spot[0], cz: spot[1], ry: ry, look: {} });
    });
  }
  // ---------------- Binary Vaults: in-world floor-switch puzzles ----------------
  var vaults = [];
  function setupVaults() {
    [['plaza', 'Academy Vault', 0.4], ['docks', 'Dockside Vault', 2.2], ['port', 'Harbour Vault', 4.1], ['campus', 'Campus Vault', 5.3], [null, 'Meadow Vault', 0, -48, -8]].forEach(function (v, i) {
      var d = v[0] ? BC.DISTRICTS.filter(function (x) { return x.id === v[0]; })[0] : null, cx, cz, ry;
      if (d) { var found = false; for (var t = 0; t < 400 && !found; t++) { var a = v[2] + t * 0.37, r = Math.max(6, d.r - 9 - (t % 9) * 3 + (t > 200 ? 12 : 0)); cx = d.x + Math.sin(a) * r; cz = d.z + Math.cos(a) * r; ry = a; var ok = true; for (var k = -5; k <= 5; k++) { var px = cx + Math.cos(ry) * k * 1.1, pz = cz - Math.sin(ry) * k * 1.1; if (W.near(px, pz).some(function (c) { return px > c.x0 - 1 && px < c.x1 + 1 && pz > c.z0 - 1 && pz < c.z1 + 1 && c.bottom < 2; }) || BC.SCHOOL.inBase(px, pz, 2) || npcs.some(function (n) { return Math.hypot(n.x - px, n.z - pz) < 2.5; })) ok = false; } found = ok; } }
      else { cx = v[3]; cz = v[4]; ry = 0.3; }
      var target = [173, 90, 201, 57, 146][i];
      vaults.push({ id: 'vault' + i, name: v[1], x: cx, z: cz, ry: ry, target: target, bits: [0, 0, 0, 0, 0, 0, 0, 0], on: -1, open: 0, district: v[0] });
      W.addCol(cx - Math.sin(ry) * 2.2 - 0.8, cx - Math.sin(ry) * 2.2 + 0.8, cz - Math.cos(ry) * 2.2 - 0.8, cz - Math.cos(ry) * 2.2 + 0.8, 1.0, 0);
    });
  }
  function padPos(v, k) { var o = (k - 3.5) * 1.25; return [v.x + Math.cos(v.ry) * o, v.z - Math.sin(v.ry) * o]; }
  function updateVaults(dt) {
    vaults.forEach(function (v) {
      var solved = G.vaults && G.vaults[v.id];
      if (solved) { v.open = Math.min(1, v.open + dt); return; }
      if (!player.onGround || player.y > W.groundAt(player.x, player.z) + 0.6) { v.on = -1; return; }
      var hit = -1; for (var k = 0; k < 8; k++) { var p = padPos(v, k); if (Math.abs(player.x - p[0]) < 0.6 && Math.abs(player.z - p[1]) < 0.6) hit = k; }
      if (hit >= 0 && hit !== v.on) { v.bits[hit] ^= 1; Audio.play('click'); FX.dust(padPos(v, hit)[0], 0, padPos(v, hit)[1], 4); }
      v.on = hit;
      var val = parseInt(v.bits.join(''), 2);
      if (val === v.target) { (G.vaults = G.vaults || {})[v.id] = 1; G.bits += 60; G.xp += 50; Audio.play('quest'); burst(v.x - Math.sin(v.ry) * 2.2, 1.5, v.z - Math.cos(v.ry) * 2.2, 90); banner('Vault cracked!', v.name + '<small>' + v.target + ' = ' + v.bits.join('') + ' · +60 bits +50 XP</small>', '#feca57'); updateHUD(); saveGame(true); }
    });
  }
  function vaultPrompt() {
    for (var i = 0; i < vaults.length; i++) { var v = vaults[i]; if (Math.hypot(player.x - v.x, player.z - v.z) < 7 && !(G.vaults && G.vaults[v.id])) { var val = parseInt(v.bits.join(''), 2); return '🔐 <b>' + esc(v.name) + '</b>: step on the switches to make <b>' + v.target + '</b> · now <span class="mono">' + v.bits.join('') + '</span> = <b>' + val + '</b>'; } }
    return null;
  }
  function drawVaults(sh) {
    var rb = R.meshCache.rbox || R.meshCache.box, box = R.meshCache.box;
    vaults.forEach(function (v) {
      if (Math.abs(v.x - cam.eye[0]) > 90 || Math.abs(v.z - cam.eye[2]) > 90) return;
      var solved = G && G.vaults && G.vaults[v.id];
      R.draw(rb, M4.trs(v.x, 0.05, v.z, v.ry, 10.6, 0.12, 1.8), [0.22, 0.25, 0.32, 1], 0, 16);
      for (var k = 0; k < 8; k++) {
        var p = padPos(v, k), on = solved || v.bits[k];
        R.draw(rb, M4.trs(p[0], on ? 0.1 : 0.16, p[1], v.ry, 1.05, 0.14, 1.05), on ? [0.25, 1, 0.6, 1] : [0.55, 0.6, 0.7, 1], on ? 1 : 0.1);
        if (!sh) { var hgt = 0.25 + Math.log2(128 / Math.pow(2, k) * 2) * 0.2; R.draw(box, M4.trs(p[0] - Math.sin(v.ry) * 0.85, hgt / 2, p[1] - Math.cos(v.ry) * 0.85, v.ry, 0.16, hgt, 0.16), [1, 0.8, 0.3, 1], 0.6); }
      }
      // treasure vault with a lid that opens
      var cx = v.x - Math.sin(v.ry) * 2.2, cz = v.z - Math.cos(v.ry) * 2.2;
      R.draw(rb, M4.trs(cx, 0.45, cz, v.ry, 1.5, 0.9, 1.1), [0.85, 0.65, 0.2, 1], 0, 9);
      var lid = M4.mul(M4.trs(cx - Math.sin(v.ry) * -0.55, 0.92, cz - Math.cos(v.ry) * -0.55, v.ry, 1, 1, 1, -v.open * 1.6), M4.trs(0, 0.12, 0.55, 0, 1.55, 0.25, 1.15));
      R.draw(rb, lid, [0.95, 0.75, 0.25, 1], solved ? 0.3 : 0, 9);
      if (!sh && !solved) R.draw(R.meshCache.sphere, M4.trs(cx, 0.6, cz + 0, 0, 0.25, 0.25, 0.25), [0.3, 0.9, 1, 1], 1);
      if (!sh && solved) R.draw(R.meshCache.octa, M4.trs(cx, 1.6 + Math.sin(T * 2) * 0.1, cz, T, 0.4, 0.5, 0.4), [1, 0.85, 0.3, 1], 1);
    });
  }

  // ---------------- random city events ----------------
  var EV = { cur: null, next: 150 };
  function startEvent(kind) {
    var a = Math.random() * 6.28, e = { kind: kind, t: 0, got: 0, items: [] };
    if (kind === 'outbreak') { e.title = 'Glitch Outbreak!'; e.icon = '👾'; e.dur = 60; e.need = 8; e.text = 'Purge the corrupted data cubes — touch or ground-pound them'; for (var i = 0; i < 8; i++) { var aa = a + i * 0.78, r = 8 + Math.random() * 16; e.items.push({ x: player.x + Math.sin(aa) * r, y: 0.8 + Math.random() * 2.5, z: player.z + Math.cos(aa) * r, alive: true }); } }
    if (kind === 'storm') { e.title = 'Packet Storm!'; e.icon = '🌧️'; e.dur = 35; e.need = 15; e.text = 'Catch the falling data packets'; e.spawn = 0; }
    if (kind === 'drone') { e.title = 'Runaway NullSec Drone!'; e.icon = '🛸'; e.dur = 60; e.need = 3; e.text = 'Jump into the drone to tag it'; e.dr = { x: player.x + Math.sin(a) * 12, y: 2.2, z: player.z + Math.cos(a) * 12, tx: 0, tz: 0, cool: 0 }; }
    if (kind === 'breach') { e.title = 'Firewall Breach!'; e.icon = '🔥'; e.dur = 45; e.need = 1; e.text = 'Reach the breached pylon and seal it'; var r2 = 22 + Math.random() * 10; e.py = { x: player.x + Math.sin(a) * r2, z: player.z + Math.cos(a) * r2 }; }
    // keep everything on the island and outside locked districts
    var okPos = function (x, z) { return Math.hypot(x, z) < 520 && !W.inLough(x, z); };
    e.items = e.items.filter(function (it) { return okPos(it.x, it.z); });
    if (kind === 'outbreak') e.need = Math.max(3, e.items.length);
    if (e.py && !okPos(e.py.x, e.py.z)) { e.py.x = player.x * 0.8; e.py.z = player.z * 0.8 + 6; }
    EV.cur = e; Audio.play('glitch'); glitchFx = 0.6;
    var box = $('#event'); box.hidden = false; box.className = 'ev-in ev-' + kind; renderEvent();
  }
  function renderEvent() {
    var e = EV.cur, box = $('#event'); if (!e) return;
    var left = Math.max(0, e.dur - e.t);
    box.innerHTML = '<i>' + e.icon + '</i><div><b>' + e.title + '</b><span>' + e.text + ' · <b>' + e.got + '/' + e.need + '</b></span><div class="ev-bar"><em style="width:' + (left / e.dur * 100) + '%"></em></div></div><small>' + Math.ceil(left) + 's</small>';
  }
  function endEvent(win) {
    var e = EV.cur; EV.cur = null; EV.next = 150 + Math.random() * 120;
    var box = $('#event'); box.className = 'ev-out'; setTimeout(function () { box.hidden = true; }, 500);
    if (win) { var bits = { outbreak: 60, storm: 40, drone: 70, breach: 60 }[e.kind]; G.bits += bits; G.xp += 40; (G.events = G.events || {})[e.kind] = (G.events[e.kind] || 0) + 1; Audio.play('quest'); banner('Event complete!', e.title.replace('!', '') + '<small>+' + bits + ' bits · +40 XP</small>', '#ff9f43'); burst(player.x, player.y + 2, player.z, 60); updateHUD(); saveGame(true); }
    else toast('⏱️ ' + esc(e.title.replace('!', '')) + ' — out of time. Another event will come along soon.');
  }
  async function updateEvents(dt) {
    if (!G || mode !== 'play') return;
    var e = EV.cur;
    if (!e) {
      EV.next -= dt;
      if (EV.next <= 0 && G.unlocked >= 1 && !cine) startEvent(UI.pick(['outbreak', 'storm', 'drone', 'breach']));
      return;
    }
    e.t += dt;
    if (e.kind === 'outbreak') e.items.forEach(function (it) { if (it.alive && Math.hypot(it.x - player.x, it.z - player.z) < 1.6 && Math.abs(it.y - (player.y + 0.9)) < 1.8) { it.alive = false; e.got++; Audio.play('hit'); burst(it.x, it.y, it.z, 20); } });
    if (e.kind === 'storm') {
      e.spawn -= dt; if (e.spawn <= 0) { e.spawn = 0.35; var a = Math.random() * 6.28, r = Math.random() * 14; e.items.push({ x: player.x + Math.sin(a) * r, y: 22, z: player.z + Math.cos(a) * r, alive: true, vy: -4 - Math.random() * 2 }); }
      e.items.forEach(function (it) { if (!it.alive) return; it.y += it.vy * dt; if (it.y < W.groundAt(it.x, it.z) + 0.3) { it.alive = false; return; } if (Math.hypot(it.x - player.x, it.z - player.z) < 1.5 && Math.abs(it.y - (player.y + 1)) < 1.8) { it.alive = false; e.got++; G.bits += 1; Audio.play('coin'); } });
      e.items = e.items.filter(function (it) { return it.alive; });
    }
    if (e.kind === 'drone') {
      var d = e.dr; d.cool -= dt;
      if (Math.hypot(d.tx - d.x, d.tz - d.z) < 1 || !d.tx) { var a2 = Math.random() * 6.28, r2 = 6 + Math.random() * 10; d.tx = player.x + Math.sin(a2) * r2; d.tz = player.z + Math.cos(a2) * r2; if (!reachableXZ(d.tx, d.tz) || Math.hypot(d.tx, d.tz) > BC.ISLAND_R - 6) { d.tx = player.x; d.tz = player.z + 4; } }
      var dx = d.tx - d.x, dz = d.tz - d.z, dl = Math.hypot(dx, dz) || 1, sp = 6.5; d.x += dx / dl * sp * dt; d.z += dz / dl * sp * dt; d.y = 2.2 + Math.sin(T * 3) * 0.6;
      if (d.cool <= 0 && Math.hypot(d.x - player.x, d.z - player.z) < 1.7 && Math.abs(d.y - (player.y + 1)) < 1.6) { e.got++; d.cool = 1.2; Audio.play('hit'); burst(d.x, d.y, d.z, 30); d.tx = 0; }
    }
    if (e.kind === 'breach' && !e.busy && Math.hypot(e.py.x - player.x, e.py.z - player.z) < 2.6) {
      e.busy = true; mode = 'game'; var bank = BC.qbankNow(); var ok = await BC.Games.single(UI.pick(bank)); mode = 'play'; e.busy = false;
      if (ok) e.got = 1; else { e.py.x += 4; }
    }
    if (EV.cur !== e) return;
    renderEvent();
    if (e.got >= e.need) endEvent(true); else if (e.t >= e.dur) endEvent(false);
  }
  function drawEvents(sh) {
    var e = EV.cur; if (!e || sh) return;
    var box = R.meshCache.box, oct = R.meshCache.octa;
    if (e.kind === 'outbreak') e.items.forEach(function (it) { if (!it.alive) return; var j = (Math.random() - 0.5) * 0.15; R.draw(box, M4.trs(it.x + j, it.y + Math.sin(T * 4 + it.x) * 0.2, it.z, T * 2 + it.x, 0.9, 0.9, 0.9, T), Math.random() < 0.5 ? [1, 0.2, 0.25, 1] : [0.1, 0.9, 1, 1], 1); });
    if (e.kind === 'storm') e.items.forEach(function (it) { R.draw(oct, M4.trs(it.x, it.y, it.z, T * 3, 0.6, 0.8, 0.6), [0.25, 1, 0.6, 1], 1); });
    if (e.kind === 'drone') { var d = e.dr, W0 = M4.trs(d.x, d.y, d.z, T * 2); R.draw(R.meshCache.sphere, M4.mul(W0, M4.trs(0, 0, 0, 0, 0.9, 0.5, 0.9)), [0.15, 0.12, 0.18, 1], 0, 9); R.draw(R.meshCache.sphere, M4.mul(W0, M4.trs(0, 0, 0.4, 0, 0.3, 0.2, 0.15)), [1, 0.2, 0.2, 1], 1); [0, 1, 2, 3].forEach(function (k) { var a = k * Math.PI / 2; R.draw(box, M4.mul(W0, M4.trs(Math.sin(a) * 0.6, 0.25, Math.cos(a) * 0.6, T * 25, 0.55, 0.02, 0.08)), [1, 0.3, 0.3, 1], 0.8); }); }
    if (e.kind === 'breach') { R.draw(R.meshCache.cyl, M4.trs(e.py.x, 1.5, e.py.z, 0, 0.7, 3, 0.7), [0.3, 0.3, 0.35, 1], 0, 9); R.draw(R.meshCache.sphere, M4.trs(e.py.x, 3.3 + Math.sin(T * 5) * 0.1, e.py.z, 0, 0.8, 0.8, 0.8), [1, 0.45, 0.15, 1], 1); }
  }
  function drawEventBeams() {
    var e = EV.cur; if (!e) return;
    if (e.kind === 'breach') R.draw(R.meshCache.beam, M4.trs(e.py.x, 25, e.py.z, 0, 2, 50, 2), [1, 0.45, 0.15, 0.25 + Math.sin(T * 6) * 0.08], 1);
    if (e.kind === 'outbreak') e.items.forEach(function (it) { if (it.alive) R.draw(R.meshCache.beam, M4.trs(it.x, 15, it.z, 0, 0.6, 30, 0.6), [1, 0.2, 0.3, 0.15], 1); });
  }

  function stationsDone() { return Object.keys(G.arcade || {}).filter(function (k) { return G.arcade[k].done; }).length; }
  async function playStation(n) {
    var st = n.def.station, rec = (G.arcade = G.arcade || {})[st.game] || { best: 0, done: false };
    var c = await dialog([[n.id, '<b>' + esc(st.title) + '</b> · ' + esc(st.topic) + '<br>' + (rec.done ? '✅ Complete · ' : '') + 'Best score: <b>' + (rec.best || 0) + '</b> · Score ' + st.pass + ' to complete it.']], ['▶ Play', 'Not now']);
    if (c !== 0) return;
    mode = 'game'; var sc = await BC.Arcade[st.game](); mode = 'play';
    if (sc === null || sc === undefined) return;
    var first = !rec.done && sc >= st.pass, better = sc > (rec.best || 0);
    rec.best = Math.max(rec.best || 0, sc); if (sc >= st.pass) rec.done = true; G.arcade[st.game] = rec;
    if (first) { G.bits += 40; G.xp += 40; Audio.play('quest'); banner('Station complete!', st.title + '<small>+40 bits · +40 XP · ' + stationsDone() + ' of ' + S.STATIONS.length + ' stations</small>', '#48dbfb'); }
    else if (better) toast('🏆 New best on ' + esc(st.title) + ': ' + sc);
    checkPassive(); updateHUD(); saveGame(true);
  }
  // Citizens are named after pupils on the Mr B's CTF leaderboard (first name + initial, exactly as the
  // leaderboard already shows them). Falls back to famous computing pioneers if it can't be read.
  // Citizens are named after pupils on the CTF leaderboard (first name + initial). The Teacher tab keeps a small
  // public copy up to date in Firestore; the game reads it with one tiny request (no Firebase library) and keeps a
  // copy on the computer, so it works offline and never slows the game down.
  var NAMES_KEY = 'bytecity-citizens-v1';
  function applyNames(list) {
    var names = UI.shuffle((list || []).map(function (x) { return String(x).replace(/[<>]/g, '').slice(0, 24); }).filter(Boolean));
    citizens.forEach(function (c, i) { if (names[i]) { c.name = names[i]; c.pupil = true; } });
    Object.keys(labels).forEach(function (k) { if (labels[k]) labels[k]._h = ''; });
  }
  function loadPupilNames() {
    var cached = null; try { cached = JSON.parse(localStorage.getItem(NAMES_KEY) || 'null'); } catch (e) { }
    if (cached && cached.n && cached.n.length) applyNames(cached.n);
    if (cached && Date.now() - cached.got < 6 * 3600000) return;   // refresh at most every 6 hours
    setTimeout(function () {
      var url = 'https://firestore.googleapis.com/v1/projects/ergs-ctf/databases/(default)/documents/public/citizens?key=AIzaSyBJsg2mmHPhc2-U8IPkxczOaTcgjRAHGOU';
      fetch(url, { cache: 'no-store', credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        var v = j && j.fields && j.fields.n && j.fields.n.arrayValue && j.fields.n.arrayValue.values; if (!v || !v.length) return;
        var n = v.map(function (x) { return x.stringValue; }).filter(Boolean);
        try { localStorage.setItem(NAMES_KEY, JSON.stringify({ got: Date.now(), n: n })); } catch (e) { }
        if (!cached || !cached.n || !cached.n.length) applyNames(n);   // new names show next visit if some were already showing
      }).catch(function () { });
    }, 4000);
  }
  function npcVisible(n) {
    if (!G) return !n.def || !n.def.hidden;
    if (n.id === 'glitch') return !done('f_boss');
    if (n.id === 'ada') return done('f_boss');
    if (n.id === 'bandit') return done('c_cipher');
    return true;
  }

  // ---------------- quests ----------------
  function qs(id) { return G.q[id] || (G.q[id] = { s: 0, done: false, started: false }); }
  function done(id) { var Q0 = S.Q && S.Q[id]; if (Q0 && Q0.replicaOnly) return true; return !!(G.q[id] && G.q[id].done); }   // (the replica's own quests - clearing the grounds - count as done here)
  function available(Q) { return !Q.replicaOnly && (!Q.after || done(Q.after)); }
  function activeQuests() { return Object.keys(S.Q).map(function (k) { return S.Q[k]; }).filter(function (Q) { return available(Q) && !done(Q.id); }); }
  function mainQuest() { return activeQuests().filter(function (Q) { return Q.main; })[0] || null; }
  function tracked() { var t = G.track && S.Q[G.track]; if (t && available(t) && !done(t.id)) return t; return mainQuest() || activeQuests()[0] || null; }
  function step(Q) { return Q.steps[qs(Q.id).s]; }
  function startNewQuests() {
    activeQuests().forEach(function (Q) { var st = qs(Q.id); if (!st.started) { st.started = true; if (G.played > 1 || Q.id !== 'p_arrive') banner((Q.side ? 'New side quest' : 'New quest'), Q.title, Q.side ? '#feca57' : '#39ff9e'); } });
  }
  function advance(Q) {
    var st = qs(Q.id); st.s++;
    if (st.s >= Q.steps.length) completeQuest(Q); else { Audio.play('good'); updateHUD(); }
    saveGame(true);
  }
  function completeQuest(Q) {
    var st = qs(Q.id); st.done = true; var r = Q.reward || {}, bits = r.bits || 0, xp = r.xp || 0;
    var before = level(G.xp);
    G.bits += bits; G.xp += xp;
    (r.codex || []).forEach(function (c) { G.codex[c] = Date.now(); });
    if (r.unlock !== undefined && r.unlock > G.unlocked) { G.unlocked = r.unlock; var d = BC.DISTRICTS.filter(function (x) { return x.ch === r.unlock; })[0]; if (d) setTimeout(function () { banner('Next chapter', 'Head to ' + d.name + ' · ' + d.unit, d.accent); }, 2600); }
    if (r.item) G.owned[r.item] = 1;
    if (r.ability) G.flags[r.ability] = 1;
    if (r.title) G.title = r.title;
    if (G.track === Q.id) G.track = null;
    Audio.play('quest');
    var rew = [bits ? '+' + bits + ' bits' : '', xp ? '+' + xp + ' XP' : '', (r.codex || []).length ? '📘 Codex: ' + r.codex.map(function (c) { return S.CODEX[c].t; }).join(', ') : '', r.item ? '🎁 ' + itemName(r.item) : '', r.ability === 'double' ? '👟 Double jump!' : ''].filter(Boolean).join(' · ');
    banner('Quest complete', Q.title + '<small>' + rew + '</small>', '#39ff9e');
    if (level(G.xp) > before) setTimeout(function () { banner('Level up!', 'Level ' + level(G.xp) + ' · ' + rank(level(G.xp)), '#5b8cff'); Audio.play('win'); }, 2400);
    startNewQuests(); updateHUD();
  }
  function itemName(it) { var p = it.split(':'), list = BC.Char.OPTIONS[p[0]] || []; var f = list.filter(function (o) { return o.id === p[1]; })[0]; return f ? f.name : it; }
  function ctfSolved() { try { var d = JSON.parse(localStorage.getItem('mbctf-progress-v1') || '{}'); return Object.keys(d.solved || {}).filter(function (k) { return !(d.solved[k] && d.solved[k].r); }).length; } catch (e) { return 0; } }
  function counterFor(kind) {
    if (kind === 'packets') return Object.keys(G.packets).length;
    if (kind === 'beacons') return Object.keys(G.beacons).length;
    if (kind === 'gallery') return G.gallery.length;
    if (kind === 'citizens') return Object.keys(G.citizens).length;
    if (kind === 'ctf') return ctfSolved();
    if (kind === 'stations') return stationsDone();
    if (kind === 'gems') return Object.keys(G.gems).length;
    if (kind === 'cores') return Object.keys(G.cores).length;
    if (kind === 'eggs') return Object.keys(G.flags).filter(function (k) { return k.indexOf('egg_') === 0; }).length;
    if (kind === 'links') return Object.keys(G.flags).filter(function (k) { return k.indexOf('link_') === 0; }).length;
    return 0;
  }
  function checkPassive() {   // steps that complete by themselves
    activeQuests().forEach(function (Q) {
      var s = step(Q); if (!s) return;
      if (['packets', 'beacons', 'gallery', 'citizens', 'ctf', 'gems', 'cores', 'stations', 'links', 'eggs'].indexOf(s.kind) >= 0 && counterFor(s.kind) >= s.n) advance(Q);
      else if (s.kind === 'fetch') { var fp = spotPos(s.at); if (Math.hypot(player.x - fp[0], player.z - fp[2]) < 2.6 && Math.abs(player.y - fp[1]) < 3) { (G.inv = G.inv || {})[s.item] = 1; Audio.play('coin'); burst(fp[0], fp[1] + 1.2, fp[2], 30); toast('🎒 Picked up ' + (s.icon || '') + ' <b>' + esc(s.item) + '</b>'); advance(Q); } }
      else if (s.kind === 'reach') { var p = spotPos(s.spot); if (Math.hypot(player.x - p[0], player.z - p[2]) < (s.r || 4) && Math.abs(player.y - p[1]) < 3) advance(Q); }
    });
  }
  function targetOf(Q) {
    var s = step(Q); if (!s) return null;
    if (s.npc) { var n = npcById(s.npc); return n ? [n.x, n.y, n.z, n.def.name] : null; }
    if (s.kind === 'custom') { var w = W.spots.wardrobe; return [w[0], 0, w[2], 'Wardrobe Mirror']; }
    if (s.kind === 'reach') { var p = spotPos(s.spot); return [p[0], p[1], p[2], 'Objective']; }
    if (s.kind === 'packets') return nearest(W.packets.filter(function (p) { return !G.packets[p.id] && reachableXZ(p.x, p.z); }), 'Data packet');
    if (s.kind === 'beacons') return nearest(W.beacons.filter(function (b) { return !G.beacons[b.id]; }), 'Beacon');
    if (s.kind === 'citizens') return nearest(citizens.filter(function (c) { return !c.noTalk && !G.citizens[c.id] && reachableXZ(c.x, c.z); }), 'Citizen');
    if (s.kind === 'gallery') { var h = npcById('hue'); return [h.x, 0, h.z, 'Curator Hue']; }
    if (s.kind === 'stations') { var ns = npcs.filter(function (n) { return n.def.station && !(G.arcade && G.arcade[n.def.station.game] && G.arcade[n.def.station.game].done) && reachableXZ(n.x, n.z); }); return nearest(ns, 'ICT station'); }
    if (s.kind === 'cores') return nearest(W.cores.filter(function (c) { return !G.cores[c.id] && reachableXZ(c.x, c.z); }), 'Data Core');
    if (s.kind === 'gems') return nearest(W.gems.filter(function (g) { return !G.gems[g.id] && reachableXZ(g.x, g.z); }), 'Gems');
    if (s.kind === 'ctf') { var b = W.spots.board; return [b[0], 0, b[2], 'Notice board']; }
    if (s.kind === 'fetch') { var fp = spotPos(s.at); return [fp[0], fp[1], fp[2], (s.icon || '') + ' ' + s.item]; }
    if (s.kind === 'eggs') return nearest(npcs.filter(function (n) { return n.def.egg && !G.flags['egg_' + n.def.egg.id]; }), 'Easter egg');
    if (s.kind === 'links') return nearest(npcs.filter(function (n) { return S.SUBJECT_LINKS[n.id] && !G.flags['link_' + n.id]; }), 'A teacher');
    return null;
  }
  function reachableXZ(x, z) { return true; }
  function nearest(list, label) { var best = null, bd = 1e9; list.forEach(function (o) { var d = Math.hypot(o.x - player.x, o.z - player.z); if (d < bd) { bd = d; best = o; } }); return best ? [best.x, best.y || 0, best.z, label] : null; }
  function npcById(id) { for (var i = 0; i < npcs.length; i++) if (npcs[i].id === id) return npcs[i]; return null; }

  // ---------------- interaction ----------------
  function interactTarget() {
    var best = null, bd = 3.2;
    npcs.concat(citizens).forEach(function (n) { if (!npcVisible(n) || n.noTalk) return; var d = Math.hypot(n.x - player.x, n.z - player.z); if (d < bd && Math.abs(n.y - player.y) < 2.5) { bd = d; best = n; } });
    return best;
  }
  function pendingFor(id) {
    if (!G) return null;
    var list = activeQuests(); for (var i = 0; i < list.length; i++) { var s = step(list[i]); if (s && s.npc === id) return list[i]; }
    return null;
  }
  async function interact(n) {
    if (Sport && (n.extra === 'coach' || n.extra === 'rowcoach')) return Sport.menu(n);
    if (n.citizen) return talkCitizen(n);
    var id = n.id, Q = pendingFor(id);
    if (Q) {
      var s = step(Q);
      if (s.kind === 'talk') { await dialog(s.say); advance(Q); return; }
      if (s.kind === 'game') {
        var go = await dialog([[id, gameIntro(s.game)]], ['Let’s do it!', 'Not right now']);
        if (go !== 0) return;
        mode = 'game'; var ok = await BC.Games[s.game](); mode = 'play';
        if (ok) advance(Q); else toast('Come back to ' + n.def.name + ' when you’re ready.');
        return;
      }
    }
    if (n.def.egg) return openEgg(n);
    if (n.def.station) return playStation(n);
    if (id === 'wardrobe') return openCreator(false);
    if (id === 'shop') return openShop();
    if (id === 'board') return noticeBoard();
    if (id === 'kiosk') return kiosk();
    if (id === 'hue' && done('d_bitmap')) {
      var c = await dialog([['hue', 'Welcome back, artist! What would you like to do?']], ['🎨 Open the Pixel Studio', '🖼️ View my gallery', 'Just saying hi']);
      if (c === 0) { mode = 'game'; var art = await BC.Games.studio(); mode = 'play'; if (art) { G.gallery.push(art); if (G.gallery.length > 12) G.gallery.shift(); G.bits += 10; buildGalleryMesh(); toast('🖼️ “' + esc(art.title) + '” is now hanging outside the gallery (+10 bits)'); saveGame(true); checkPassive(); updateHUD(); } }
      else if (c === 1) openJournal('gallery');
      return;
    }
    var LK = S.SUBJECT_LINKS && S.SUBJECT_LINKS[id];
    if (LK) {
      var seen = G.flags['link_' + id];
      var pick = await dialog([[id, n.def.idle && n.def.idle.length ? UI.pick(n.def.idle) : 'Hello, Cadet!']], ['💡 How does ' + LK[0] + ' use Digital Technology?' + (seen ? '' : ' (+XP)'), 'Just saying hi']);
      if (pick !== 0) return;
      await dialog(LK[2].map(function (t) { return [id, t]; }));
      var q = LK[3], ans = await dialog([[id, '<b>Quick check:</b> ' + q[0]]], q[1]);
      if (ans === q[2]) {
        Audio.play('good');
        if (!seen) { G.flags['link_' + id] = 1; G.xp += 25; G.bits += 10; toast('💡 Spec link — ' + esc(LK[1]) + ' · +25 XP +10 bits'); updateHUD(); saveGame(true); }
        await dialog([[id, 'Spot on! ' + q[3]]]);
      } else { Audio.play('bad'); await dialog([[id, 'Not quite. ' + q[3] + ' Come back and try again any time.']]); }
      return;
    }
    if (id === 'glitch' || !n.def.idle || !n.def.idle.length) return;
    await dialog([[id, UI.pick(n.def.idle)]]);
  }
  function gameIntro(g) {
    return ({ binary: 'Ready to relabel the containers?', hex: 'Here are the manifests — ready?', ascii: 'Shall we decode the signal?', bitmap: 'Ready to restore the paintings?', sound: 'Let’s fix that sound. Ready?', compress: 'Ready to squeeze some files?', buildpc: 'Ready to rebuild Unit-7?', cpu: 'Into the chip we go — ready?', storage: 'My customers are waiting. Ready?', software: 'Help me stock the shelves?', packets: 'Ready to reassemble the packets?', topology: 'Ready to fix the network?', protocols: 'Help me sort the post?', cloud: 'Ready to talk cloud?', phishing: 'Here’s the inbox. Ready?', password: 'Ready to make a super-strong password?', malware: 'Ready to diagnose the patients?', firewall: 'PACKETS INCOMING. READY?', caesar: 'Here’s the intercept. Ready?', cma: 'Shall we examine the evidence?', dpa: 'Ready to investigate?', copyright: 'Shall we inspect the stall?', health: 'Can you help me?', green: 'Ready to sort the e-waste?', parsons: 'Ready to rebuild the algorithms?', types: 'Ready to train?', trace: 'Ready for a dry run?', testdata: 'Ready to test?', sorting: 'Ready to sort?', boss: 'A̷N̵S̴W̸E̷R̶ ̵M̴E̸.' })[g] || 'Ready?';
  }
  async function talkCitizen(c) {
    if (G.citizens[c.id]) { await dialog([[c, UI.pick(['Thanks again for the chat, Cadet!', 'Byte City feels safer already.', 'Have you found all the data packets yet?', 'I heard the Glitch lives in that big dark tower…'])]]); return; }
    var ch = await dialog([[c, 'Hello, Cadet! I’ve been wondering about something — can you help me with a question?']], ['Sure, ask away', 'Maybe later']);
    if (ch !== 0) return;
    mode = 'game'; var bank = BC.qbankNow(); var ok = await BC.Games.single(bank[c.qi % bank.length]); mode = 'play';
    if (ok) { G.citizens[c.id] = 1; G.bits += 15; G.xp += 15; toast('🙂 ' + esc(c.name) + ' thanks you · +15 bits +15 XP'); Audio.play('coin'); checkPassive(); updateHUD(); saveGame(true); }
  }
  async function noticeBoard() {
    var n = ctfSolved();
    var c = await dialog([['board', 'NOTICE BOARD — Mr B’s CTF practice. Real capture-the-flag challenges to get ready for the competition. You have solved <b>' + n + '</b> so far on this computer.']], ['🚩 Open the CTF challenge board', '📚 CTF lessons', 'Close']);
    if (c === 0) window.open('../index.html#board', '_blank');
    if (c === 1) window.open('../index.html#lessons', '_blank');
    checkPassive();
  }
  async function kiosk() {
    var today = new Date().toISOString().slice(0, 10);
    if (G.kiosk === today) { await dialog([['kiosk', 'DATA KIOSK: You’ve done today’s quiz. New questions tomorrow!']]); return; }
    var c = await dialog([['kiosk', 'DATA KIOSK: Five quick revision questions. Get 4 right for 40 bits. Once a day.']], ['Start', 'Not now']);
    if (c !== 0) return;
    mode = 'game'; var ok = await BC.Games.kiosk(); mode = 'play';
    if (ok) { G.kiosk = today; G.bits += 40; G.xp += 30; toast('+40 bits +30 XP'); updateHUD(); saveGame(true); }
  }

  // ---------------- dialogue ----------------
  function speakerInfo(sp) {
    if (sp === 'me') return { name: (G && G.name) || 'You', col: G ? G.look.c1 : '#54a0ff' };
    if (sp === 'pix') return { name: 'PIXEL', col: '#39ff9e' };
    if (typeof sp === 'object') return { name: sp.name, col: sp.look.c1 };
    var n = npcById(sp); if (n) return { name: n.def.name, col: n.look.c1 || '#c8d6e5' };
    return { name: sp, col: '#c8d6e5' };
  }
  function dialog(lines, choices) {
    return new Promise(function (resolve) {
      var prev = mode; mode = 'dialog'; $('#hint').hidden = true;
      var box = $('#dlg'), nm = $('#dlgName'), tx = $('#dlgText'), ch = $('#dlgChoices'), nx = $('#dlgNext');
      var i = 0, typing = null, full = '';
      box.hidden = false;
      function fx(kind) {
        if (kind === 'flicker') { glitchFx = 1.6; Audio.play('glitch'); document.body.classList.add('glitching'); setTimeout(function () { document.body.classList.remove('glitching'); }, 1400); }
        if (kind === 'pixel') { G.flags.pixel = 1; pix.x = player.x + 2; pix.y = player.y + 4; pix.z = player.z; Audio.play('win'); }
        if (kind === 'restore') { G.flags.restored = 1; Audio.play('win'); flashWhite(); }
        if (kind === 'confetti') { burst(player.x, player.y + 2, player.z, 160); Audio.play('quest'); }
      }
      function show() {
        while (i < lines.length && lines[i][0] === 'fx') { fx(lines[i][1]); i++; }
        if (i >= lines.length) return finish();
        var L = lines[i], info = speakerInfo(L[0]); BC.Char.talking = L[0];
        nm.textContent = info.name; nm.style.background = info.col; nm.style.color = lum(info.col) > 0.6 ? '#16213a' : '#fff';
        full = L[1].replace(/\{name\}/g, esc(G ? G.name : 'Cadet'));
        tx.innerHTML = ''; ch.innerHTML = ''; nx.hidden = true;
        var k = 0, plain = full.replace(/<[^>]+>/g, '');
        clearInterval(typing);
        typing = setInterval(function () {
          k += 2; tx.textContent = plain.slice(0, k); if (k % 6 === 0) Audio.play('talk');
          if (k >= plain.length) { clearInterval(typing); typing = null; tx.innerHTML = full; afterLine(); setTimeout(function () { if (BC.Char.talking === L[0]) BC.Char.talking = '_'; }, 250); }
        }, 16);
      }
      function afterLine() {
        if (i === lines.length - 1 && choices) {
          choices.forEach(function (c, k) { var b = el('button', 'dlg-ch', esc(c)); b.onclick = function () { finish(k); }; ch.appendChild(b); });
          setTimeout(function () { if (ch.firstChild) ch.firstChild.focus(); }, 30);
        } else nx.hidden = false;
      }
      function next() {
        if (ch.children.length) return;
        if (typing) { clearInterval(typing); typing = null; tx.innerHTML = full; afterLine(); return; }
        i++; show();
      }
      function finish(k) { BC.Char.talking = null; clearInterval(typing); box.hidden = true; document.removeEventListener('keydown', onKey, true); box.onclick = null; mode = prev === 'dialog' ? 'play' : prev; if (mode === 'title') mode = 'play'; resolve(k === undefined ? -1 : k); }
      function onKey(e) {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); e.stopPropagation(); next(); }
        else if (/^Digit[1-4]$/.test(e.code) && ch.children.length) { var n = +e.code.slice(5) - 1; if (ch.children[n]) { e.preventDefault(); ch.children[n].click(); } }
        else if (e.code === 'Escape' && choices) { e.preventDefault(); e.stopPropagation(); finish(choices.length - 1); }
      }
      document.addEventListener('keydown', onKey, true);
      box.onclick = function (e) { if (e.target.closest('.dlg-ch')) return; next(); };
      show();
    });
  }
  function lum(h) { var c = hex(h); return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; }

  // ---------------- toasts & banners ----------------
  function toast(html) { var t = el('div', 'toast', html); $('#toasts').appendChild(t); setTimeout(function () { t.classList.add('out'); }, 3200); setTimeout(function () { t.remove(); }, 3700); }
  var bannerQ = [], bannerOn = false;
  function banner(top, main, col) { bannerQ.push([top, main, col]); if (!bannerOn) nextBanner(); }
  function nextBanner() {
    var b = bannerQ.shift(); if (!b) { bannerOn = false; return; } bannerOn = true;
    var e = $('#banner'); e.style.setProperty('--bc', b[2] || '#39ff9e'); e.innerHTML = '<span>' + b[0] + '</span><b>' + b[1] + '</b>'; e.className = 'show';
    setTimeout(function () { e.className = ''; setTimeout(nextBanner, 400); }, 2600);
  }
  function flashWhite() { var f = $('#flash'); f.className = 'on'; setTimeout(function () { f.className = ''; }, 900); }
  function burst(x, y, z, n) { for (var i = 0; i < n; i++) confetti.push({ x: x, y: y, z: z, vx: (Math.random() - 0.5) * 10, vy: 4 + Math.random() * 10, vz: (Math.random() - 0.5) * 10, c: hex(BC.Char.OPTIONS.colours[i % 16]), life: 2 + Math.random() * 2, r: Math.random() * 6 }); }

  // ---------------- input ----------------
  function bindInput() {
    window.addEventListener('keydown', function (e) {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      Audio.unlock();
      keys[e.code] = true;
      if (mode === 'cine' && ['Space', 'Escape', 'Enter'].indexOf(e.code) >= 0) { e.preventDefault(); endCine(); return; }
      if (tour) { if ((e.code === 'KeyT' || e.code === 'Escape') && !e.repeat) setTour(false); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0) e.preventDefault(); return; }
      if (mode === 'play' && e.code === 'KeyT' && !e.repeat) { setTour(true); return; }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0 && mode === 'play') e.preventDefault();
      if (mode === 'play') {
        if (e.code === 'Space' && !e.repeat) jump();
        if (e.code === 'KeyE' && !e.repeat) { var n = interactTarget(); if (n) interact(n); }
        if (e.code === 'KeyJ') openJournal('quests');
        if (e.code === 'KeyM') openMap();
        if (e.code === 'KeyC') openJournal('codex');
        if (e.code === 'Escape' || e.code === 'KeyP') openMenu();
        if (e.code === 'F2') { SET.fps = !SET.fps; saveSettings(); }
        if (BC.Combat && !e.repeat && BC.Combat.key(e.code)) e.preventDefault();
        if ((e.code === 'KeyF' || e.code === 'KeyK') && !e.repeat && BC.Combat) BC.Combat.down();
      } else if ((mode === 'menu' || mode === 'panel') && (e.code === 'Escape' || (e.code === 'KeyJ' && $('#panel').dataset.kind === 'journal') || (e.code === 'KeyM' && $('#panel').dataset.kind === 'map'))) { closePanel(); e.preventDefault(); }
    });
    window.addEventListener('keyup', function (e) { keys[e.code] = false; if ((e.code === 'KeyF' || e.code === 'KeyK') && BC.Combat) BC.Combat.up(); });
    window.addEventListener('blur', function () { keys = {}; });
    var cv = $('#gl');
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    cv.addEventListener('mousedown', function (e) { mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; Audio.unlock(); if (e.button === 0 && mode === 'play' && BC.Combat) BC.Combat.down(); });
    window.addEventListener('mouseup', function () { mouse.down = false; if (BC.Combat) BC.Combat.up(); });
    window.addEventListener('mousemove', function (e) {
      if (!mouse.down || (mode !== 'play' && mode !== 'creator')) return;
      var dx = e.clientX - mouse.x, dy = e.clientY - mouse.y; mouse.x = e.clientX; mouse.y = e.clientY;
      cam.yaw -= dx * 0.006 * SET.sens; cam.pitch = Math.max(tour ? -1.2 : -0.45, Math.min(tour ? 1.55 : 1.25, cam.pitch + dy * 0.004 * SET.sens));
    });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); cam.dist = Math.max(4, Math.min(22, cam.dist + Math.sign(e.deltaY) * 1.2)); }, { passive: false });
    // touch: drag to look, on-screen stick
    var stick = $('#stick'), sk = $('#stickKnob'), touchId = null, lookId = null, lt = [0, 0];
    window.TOUCH = { x: 0, y: 0 };
    cv.addEventListener('touchstart', function (e) {
      Audio.unlock(); document.body.classList.add('touch');
      Array.prototype.forEach.call(e.changedTouches, function (t) { if (lookId === null) { lookId = t.identifier; lt = [t.clientX, t.clientY]; } });
    }, { passive: true });
    cv.addEventListener('touchmove', function (e) { Array.prototype.forEach.call(e.changedTouches, function (t) { if (t.identifier === lookId) { cam.yaw -= (t.clientX - lt[0]) * 0.008; cam.pitch = Math.max(tour ? -1.2 : -0.45, Math.min(tour ? 1.55 : 1.25, cam.pitch + (t.clientY - lt[1]) * 0.005)); lt = [t.clientX, t.clientY]; } }); }, { passive: true });
    cv.addEventListener('touchend', function (e) { Array.prototype.forEach.call(e.changedTouches, function (t) { if (t.identifier === lookId) lookId = null; }); });
    stick.addEventListener('touchstart', function (e) { e.preventDefault(); touchId = e.changedTouches[0].identifier; }, { passive: false });
    stick.addEventListener('touchmove', function (e) {
      e.preventDefault(); var r = stick.getBoundingClientRect();
      Array.prototype.forEach.call(e.changedTouches, function (t) { if (t.identifier !== touchId) return; var x = (t.clientX - r.left - r.width / 2) / (r.width / 2), y = (t.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } TOUCH.x = x; TOUCH.y = y; sk.style.transform = 'translate(' + x * 30 + 'px,' + y * 30 + 'px)'; });
    }, { passive: false });
    stick.addEventListener('touchend', function () { TOUCH.x = TOUCH.y = 0; sk.style.transform = ''; });
    $('#tJump').addEventListener('touchstart', function (e) { e.preventDefault(); if (mode === 'play') jump(); }, { passive: false });
    $('#tWpn').addEventListener('touchstart', function (e) { e.preventDefault(); if (mode === 'play' && BC.Combat) BC.Combat.key('Tab'); }, { passive: false });
    $('#compass').addEventListener('click', function () { $('#hudQuest').classList.toggle('open'); });
    $('#tAtk').addEventListener('touchstart', function (e) { e.preventDefault(); if (mode === 'play' && BC.Combat) BC.Combat.down(); }, { passive: false });
    $('#tAtk').addEventListener('touchend', function () { if (BC.Combat) BC.Combat.up(); });
    $('#tAct').addEventListener('touchstart', function (e) { e.preventDefault(); if (mode === 'play') { var n = interactTarget(); if (n) interact(n); } }, { passive: false });
    // HUD buttons
    $('#cineSkip').onclick = function () { endCine(); };
    $('#hudJournal').onclick = function () { if (mode === 'play') openJournal('quests'); };
    $('#hudTour').onclick = function () { if (mode === 'play') setTour(true); };
    (function () {   // drone controls on screen (touch and mouse)
      function hold(id, v) { var el = $(id); ['touchstart', 'mousedown'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.preventDefault(); if (tour) tour.up = v; }, { passive: false }); });
        ['touchend', 'touchcancel', 'mouseup', 'mouseleave'].forEach(function (ev) { el.addEventListener(ev, function () { if (tour) tour.up = 0; }); }); }
      hold('#dUp', 1); hold('#dDown', -1);
      $('#dFast').addEventListener('click', function () { if (tour) { tour.fast = !tour.fast; this.classList.toggle('on', tour.fast); } });
      $('#dExit').addEventListener('click', function () { setTour(false); });
    })();
    $('#hudMap').onclick = function () { if (mode === 'play') openMap(); };
    $('#hudMenu').onclick = function () { if (mode === 'play') openMenu(); };
    $('#minimap').onclick = function () { if (mode === 'play') openMap(); };
    window.addEventListener('beforeunload', function () { if (G && mode !== 'title') saveGame(true); });
  }
  function jump() {
    if (player.onGround || player.coyote > 0) { player.vy = 11.5; player.onGround = false; player.coyote = 0; player.jumps = 1; player.squash = -0.25; player.pound = false; Audio.play('jump'); }
    else if (player.jumps < 2) { player.vy = 10.8; player.jumps = 2; player.spin = 1; player.pound = false; Audio.play('jump'); burst(player.x, player.y + 0.3, player.z, 8); }
  }
  function groundPound() {
    if (player.onGround || player.pound) return;
    player.pound = true; player.vy = -30; player.vx *= 0.2; player.vz *= 0.2; player.spin = 1; Audio.play('glitch');
  }
  function breakCrate(c) {
    if (!c.alive) return; c.alive = false; G.crates[c.id] = 1; if (c.col) c.col.active = false;
    G.bits += 5; Audio.play('hit'); Audio.play('coin');
    for (var i = 0; i < 14; i++) FX.spawn({ x: c.x, y: 0.7, z: c.z, vx: (Math.random() - 0.5) * 9, vy: 4 + Math.random() * 6, vz: (Math.random() - 0.5) * 9, life: 0.9, size: 0.22, grow: 0, col: [0.65, 0.45, 0.25], a: 1, g: 18 });
    for (var j = 0; j < 8; j++) FX.spawn({ x: c.x, y: 1, z: c.z, vx: (Math.random() - 0.5) * 6, vy: 6 + Math.random() * 4, vz: (Math.random() - 0.5) * 6, life: 0.8, size: 0.16, grow: 0, col: [0.25, 1, 0.6], a: 1, g: 14, glow: 1 });
    toast('📦 Data crate smashed · +5 bits'); updateHUD();
  }

  // ---------------- update ----------------
  // ---- tour mode (T): fly freely round the model like a drone; no people, doors, props, scaffolding or labels ----
  var tour = null;
  function setTour(on, at, fp) {
    if (on && !tour) {   // you become a drone: it lifts off from where you stand (or from 'at'), the camera chases it
      tour = { x: player.x, y: player.y + 3, z: player.z, pitch0: cam.pitch, fp: !!fp, spin: 0, up: 0, fast: false };
      if (at) { tour.x = at[0]; tour.y = at[1]; tour.z = at[2]; }
      if (!fp) cam.pitch = Math.max(cam.pitch, 0.25);
      document.body.classList.add('tour'); toast(window.TOUCH && document.body.classList.contains('touch') ? '🚁 Drone: stick to fly, drag to look, ▲▼ to climb and descend, ⚡ for speed, ✕ to land.' : '🚁 Drone: WASD to fly, drag to look, E up, Q down, Shift faster. T or Esc to land.'); }
    else if (!on && tour) { cam.pitch = Math.max(-0.45, Math.min(1.25, tour.pitch0)); tour = null; document.body.classList.remove('tour'); cam.cur = undefined; }
  }
  function drawDrone() {
    var box = R.meshCache.box, sph = R.meshCache.sphere, t = tour, yaw = cam.yaw, tilt = (t.tilt || 0) * 0.18, B0 = M4.trs(t.x, t.y, t.z, yaw, 1, 1, 1, tilt, 0), DK = [0.13, 0.14, 0.16, 1];
    function at(m) { return M4.mul(B0, m); }
    R.draw(box, at(M4.trs(0, 0, 0, 0, 0.7, 0.22, 0.9)), DK, 0, 9); R.draw(box, at(M4.trs(0, 0.14, 0, 0, 0.5, 0.1, 0.6)), [0.92, 0.93, 0.95, 1], 0, 9);
    R.draw(sph, at(M4.trs(0, -0.12, 0.42, 0, 0.18, 0.18, 0.18)), [0.05, 0.05, 0.07, 1], 0, 9);   // camera gimbal
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (c, k) {
      R.draw(box, at(M4.trs(c[0] * 0.42, 0.04, c[1] * 0.42, c[0] * c[1] * 0.785, 0.08, 0.06, 0.95)), DK, 0, 9);
      R.draw(box, at(M4.trs(c[0] * 0.75, 0.16, c[1] * 0.75, t.spin * (k % 2 ? 1 : -1), 0.75, 0.015, 0.07)), [0.75, 0.78, 0.82, 0.9], 0, 9);
      R.draw(box, at(M4.trs(c[0] * 0.75, 0.16, c[1] * 0.75, t.spin * (k % 2 ? 1 : -1) + 1.57, 0.75, 0.015, 0.07)), [0.75, 0.78, 0.82, 0.9], 0, 9);
      R.draw(sph, at(M4.trs(c[0] * 0.75, 0.1, c[1] * 0.75, 0, 0.12, 0.12, 0.12)), c[1] > 0 ? [0.2, 1, 0.5, 1] : [1, 0.25, 0.25, 1], 1, 9);   // green front, red back
    });
  }
  function tourStep(dt) {
    var ix = 0, iz = 0, iy = 0;
    if (keys.KeyW || keys.ArrowUp) iz += 1; if (keys.KeyS || keys.ArrowDown) iz -= 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    if (keys.KeyE || keys.Space) iy += 1; if (keys.KeyQ || keys.KeyC) iy -= 1; iy += tour.up;
    if (window.TOUCH && (TOUCH.x || TOUCH.y)) { ix += TOUCH.x; iz -= TOUCH.y; }
    var sp = (keys.ShiftLeft || keys.ShiftRight || tour.fast) ? 45 : 14, fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw); tour.spin += dt * 40; tour.tilt = iz;
    tour.x += (fx * iz - fz * ix) * sp * dt; tour.z += (fz * iz + fx * ix) * sp * dt; tour.y += iy * sp * 0.7 * dt;
    tour.y = Math.max(tour.y, W.groundAt(tour.x, tour.z) + 0.8);
  }
  function update(dt) {
    if (tour) { tourStep(dt); return; }
    if (G && BC.Combat) BC.Combat.update(dt);
    if (Sport && mode === 'play') Sport.update(dt);
    var moving = mode === 'play' && !(BC.Combat && BC.Combat.busy()) && !(Sport && Sport.locks());
    var ix = 0, iz = 0;
    if (moving) {
      if (keys.KeyW || keys.ArrowUp) iz += 1; if (keys.KeyS || keys.ArrowDown) iz -= 1;
      if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
      if (window.TOUCH && (TOUCH.x || TOUCH.y)) { ix += TOUCH.x; iz -= TOUCH.y; }
      if (keys.KeyQ) cam.yaw += 2.2 * dt;
      if (keys.KeyX || keys.ControlLeft) groundPound();
      if (keys.KeyR) cam.yaw -= 2.2 * dt;
    }
    var il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; il = 1; }
    var fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), rx = -fz, rz = fx;
    var sprint = (keys.ShiftLeft || keys.ShiftRight) && !(Sport && Sport.noSprint()), sp = sprint ? 12 : 7.5;
    var wx = (fx * iz + rx * ix) * sp, wz = (fz * iz + rz * ix) * sp;
    // walking on Portora Hill: slower uphill, a touch quicker downhill; body leans into the slope
    if (player.onGround && (wx || wz)) {
      var wl = Math.hypot(wx, wz), ux0 = wx / wl, uz0 = wz / wl, gA = W.groundAt(player.x + ux0 * 1.2, player.z + uz0 * 1.2), gB = W.groundAt(player.x - ux0 * 1.2, player.z - uz0 * 1.2);
      var slope = player.y < gA + 1.5 ? (gA - gB) / 2.4 : 0; slope = Math.max(-0.8, Math.min(0.8, slope));
      var sf = slope > 0 ? 1 - Math.min(0.38, slope * 0.75) : 1 + Math.min(0.12, -slope * 0.2); wx *= sf; wz *= sf;
      player.slope = (player.slope || 0) + (slope - (player.slope || 0)) * Math.min(1, 8 * dt);
    } else player.slope = (player.slope || 0) * Math.max(0, 1 - 8 * dt);
    var acc = player.onGround ? 14 : 5;
    player.vx += (wx - player.vx) * Math.min(1, acc * dt); player.vz += (wz - player.vz) * Math.min(1, acc * dt);
    if (il > 0.1) { var tr = Math.atan2(wx, wz), d = ((tr - player.ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI; player.ry += d * Math.min(1, 12 * dt); }
    // Spyro-style camera: drift in behind the player while running forwards
    // (optional, off by default) only on flat ground, never mid-jump or on platforms, so jumps stay predictable
    if (SET.autocam && moving && player.onGround && !player.onMover && Math.abs(player.slope || 0) < 0.15 && il > 0.1 && iz > 0.5 && !mouse.down && Math.abs(ix) < 0.3) cam.yaw = turn(cam.yaw, player.ry, dt * 0.6);
    // glide: hold Space while falling after a double jump
    player.gliding = moving && !player.onGround && !player.pound && player.jumps >= 2 && player.vy < 0 && (keys.Space || (window.TOUCH && TOUCH.glide));
    if (player.gliding) { player.vy = Math.max(player.vy, -2.4); if (Math.random() < 0.4) FX.spawn({ x: player.x, y: player.y + 1, z: player.z, vx: 0, vy: 0.3, vz: 0, life: 0.6, size: 0.08, grow: 0, col: [0.7, 0.95, 1], a: 0.8, g: 0, glow: 1 }); }
    // ride moving platforms; crumbling ones start to fall when you land on them
    W.updateMovers(T, dt, player);
    if (player.onMover) { var mv0 = player.onMover; player.x += mv0.dx; player.z += mv0.dz; player.y += Math.max(0, mv0.dy); if (mv0.kind === 'crumble' && mv0.timer === 0) { mv0.timer = 0.001; Audio.play('bad'); } }
    player.vy -= 32 * dt; if (player.vy < -40) player.vy = -40;
    var sub = 3;
    for (var s = 0; s < sub; s++) {
      player.x += player.vx * dt / sub; player.z += player.vz * dt / sub; player.y += player.vy * dt / sub;
      var wasAir = !player.onGround, vyb = player.vy;
      W.collide(player, 0.32, 1.7);
      if (player.onGround && wasAir && vyb < -6) {
        player.squash = 0.25; FX.dust(player.x, player.y, player.z, vyb < -14 ? 14 : 7);
        if (player.pound) { player.pound = false; glitchFx = 0.25; Audio.play('hit'); FX.dust(player.x, player.y, player.z, 24); W.crates.forEach(function (c) { if (c.alive && Math.hypot(c.x - player.x, c.z - player.z) < 3.4) breakCrate(c); }); }
      }
      if (player.onGround && player.onMover && player.onMover.crate && wasAir && vyb < -4) { breakCrate(player.onMover.crate); player.vy = 10; player.onGround = false; }
      if (player.onGround) player.jumps = 0;
    }
    // stay glued to the hillside when walking downhill (no false "falling" frames, no bouncing camera)
    if (!player.onGround && player.coyote > 0.06 && player.vy <= 0 && !player.onMover) {
      var probe = { x: player.x, y: player.y - 1.0, z: player.z, vy: -1 }; W.collide(probe, 0.32, 1.7);
      if (probe.onGround && probe.y > player.y - 1.0 && probe.y <= player.y + 0.05) { player.y = probe.y; player.vy = 0; player.onGround = true; player.jumps = 0; }
    }
    player.coyote = player.onGround ? 0.12 : Math.max(0, (player.coyote || 0) - dt);
    // NPC bumping
    npcs.concat(citizens).forEach(function (n) { if (!npcVisible(n) || n.noTalk || n.id === 'wardrobe' || n.id === 'board' || n.id === 'kiosk') return; var dx = player.x - n.x, dz = player.z - n.z, d = Math.hypot(dx, dz); if (d < 0.9 && d > 0.001 && Math.abs(player.y - n.y) < 1.5) { player.x = n.x + dx / d * 0.9; player.z = n.z + dz / d * 0.9; } });
    // locked districts
    if (G && false) BC.DISTRICTS.forEach(function (d) {
      if (d.ch <= G.unlocked || d.id === 'tower') return;
      var dx = player.x - d.x, dz = player.z - d.z, dist = Math.hypot(dx, dz), R0 = d.r + 1.5;
      if (dist < R0) { player.x = d.x + dx / dist * R0; player.z = d.z + dz / dist * R0; lockedMsg(d); }
    });
    // jump pads
    W.pads.forEach(function (p) { if (Math.hypot(player.x - p.x, player.z - p.z) < p.r && Math.abs(player.y - p.y) < 0.5 && player.vy <= 0.5) { player.vy = p.power; player.onGround = false; player.jumps = 1; player.squash = -0.35; Audio.play('boing'); burst(p.x, p.y + 0.2, p.z, 12); } });
    // water
    var gW = W.groundAt(player.x, player.z);   // in the lough: fished out; on land: only when really falling with nothing underneath
    if (W.inLough(player.x, player.z) ? player.y < gW - 1.2 : (!player.onGround && player.vy < -1 && player.y < gW - 1.2 && player.y < (player.floor != null ? player.floor : -50) - 1.2)) { player.x = player.safe[0]; player.y = player.safe[1] + 0.5; player.z = player.safe[2]; player.vx = player.vz = player.vy = 0; Audio.play('splash'); toast('💦 Splash! PIXEL fished you out of the lough.'); }
    if (player.onGround && !W.inLough(player.x, player.z)) player.safe = [player.x, player.y, player.z];
    // anim params
    var hs = Math.hypot(player.vx, player.vz);
    player.walk += ((player.onGround ? Math.min(1, hs / 7) : 0) - player.walk) * Math.min(1, 10 * dt);
    player.air += ((player.onGround ? 0 : 1) - player.air) * Math.min(1, 8 * dt);
    player.squash *= Math.pow(0.002, dt);
    if (player.spin > 0) player.spin = Math.max(0, player.spin - dt * 2.4);
    // trail
    if (G && G.look.trail !== 'none' && hs > 2 && Math.random() < 0.6) trail.push({ x: player.x + (Math.random() - 0.5) * 0.6, y: player.y + 0.3 + Math.random() * 0.8, z: player.z + (Math.random() - 0.5) * 0.6, life: 1, kind: G.look.trail });
    trail.forEach(function (t) { t.life -= dt * 1.2; t.y += dt * (t.kind === 'hearts' ? 0.8 : 0.3); }); trail = trail.filter(function (t) { return t.life > 0; }); if (trail.length > 120) trail.splice(0, trail.length - 120);
    // packets
    if (G) {
      W.packets.forEach(function (p) {
        if (G.packets[p.id]) return;
        if (Math.hypot(player.x - p.x, player.z - p.z) < 1.4 && Math.abs(player.y + 0.8 - p.y) < 1.8) {
          G.packets[p.id] = 1; G.bits += 5; G.xp += 5; Audio.play('coin'); burst(p.x, p.y, p.z, 14);
          var n = Object.keys(G.packets).length; toast('📦 Data packet ' + n + ' / ' + W.packets.length + ' · +5 bits'); checkPassive(); updateHUD();
        }
      });
      W.beacons.forEach(function (b) {
        if (G.beacons[b.id]) return;
        if (Math.hypot(player.x - b.x, player.z - b.z) < 2.2 && Math.abs(player.y - b.y) < 2.5) { G.beacons[b.id] = 1; G.bits += 25; Audio.play('win'); burst(b.x, b.y + 1, b.z, 40); toast('🗼 Beacon lit: ' + b.name + ' (' + Object.keys(G.beacons).length + '/5) · +25 bits'); checkPassive(); updateHUD(); saveGame(true); }
      });
      // reach steps / district name
      if ((T * 4 | 0) % 2 === 0) checkPassive();
      var d = W.districtAt(player.x, player.z), dn = d ? d.name : 'Byte City outskirts';
      if (d && d.ch >= 1 && !G.flags['seen_' + d.id] && mode === 'play' && Math.hypot(player.x - d.x, player.z - d.z) < d.r) { G.flags['seen_' + d.id] = 1; playCine(districtShots(d)); }
      if (dn !== curDistrict) { curDistrict = dn; $('#hudDistrict').innerHTML = '<b>' + esc(dn) + '</b><span>' + (d ? esc(d.unit) : 'Explore!') + '</span>'; if (d && mode === 'play') { var e = $('#areaName'); e.innerHTML = esc(dn) + '<small>' + esc(d.unit) + '</small>'; e.style.setProperty('--ac', d.accent); e.className = 'show'; clearTimeout(areaT); areaT = setTimeout(function () { e.className = ''; }, 2800); } }
      G.played += dt;
    }
    // citizens wander
    citizens.forEach(function (c) {
      if (c.extra === 'rugby') { updateRugby(c, dt); return; }
      if (c.extra === 'corridor') {   // walk up and down the corridor's centre line, step aside for the player
        var dPc = Math.hypot(player.x - c.x, player.z - c.z); if (dPc > 90) return;
        if (c.wait > 0) { c.wait -= dt; c.walk *= 0.9; return; }
        var ddx = c.tx - c.x, ddz = c.tz - c.z, ddl = Math.hypot(ddx, ddz);
        if (ddl < 0.4) { c.wait = Math.random() < 0.3 ? 1 + Math.random() * 3 : 0; var tt = Math.random(), L = c.line, lat = (Math.random() - 0.5) * 1.0, ux = L[2] - L[0], uz = L[3] - L[1], ul = Math.hypot(ux, uz) || 1; c.tx = L[0] + ux * tt - uz / ul * lat; c.tz = L[1] + uz * tt + ux / ul * lat; return; }
        var sp2 = dPc < 1.6 ? 0.6 : 1.6; c.x += ddx / ddl * sp2 * dt; c.z += ddz / ddl * sp2 * dt; c.walk = sp2 > 1 ? 0.45 : 0.2; c.ry = turn(c.ry, Math.atan2(ddx, ddz), dt * 6); c.y = c.line[4];
        return;
      }
      if (c.extra) return;
      var dP = Math.hypot(player.x - c.x, player.z - c.z);
      if (dP < 4) { c.walk *= 0.9; c.ry = turn(c.ry, Math.atan2(player.x - c.x, player.z - c.z), dt * 6); return; }
      if (c.wait > 0) { c.wait -= dt; c.walk *= 0.9; return; }
      var dx = c.tx - c.x, dz = c.tz - c.z, dl = Math.hypot(dx, dz);
      if (dl < 0.5) { c.wait = 1 + Math.random() * 4; var a = Math.random() * 6.28, r = Math.random() * 9; c.tx = c.hx + Math.sin(a) * r; c.tz = c.hz + Math.cos(a) * r; return; }
      c.x += dx / dl * 2 * dt; c.z += dz / dl * 2 * dt; c.walk = 0.5; c.ry = turn(c.ry, Math.atan2(dx, dz), dt * 6);
      var o = { x: c.x, y: W.groundAt(c.x, c.z) - 0.01, z: c.z, vy: -1 }; W.collide(o, 0.4, 1.6); c.x = o.x; c.z = o.z; c.y = o.y;
    });
    npcs.forEach(function (n) {
      if (!n.patrol || Math.hypot(player.x - n.x, player.z - n.z) < 5 || BC.Char.talking === n.id) return;
      var tg = n.patrol[n.pi % n.patrol.length], dx = tg[0] - n.x, dz = tg[2] - n.z, dl = Math.hypot(dx, dz);
      if (dl < 0.8) { n.pi++; n.walk = 0; return; }
      var o = { x: n.x + dx / dl * 2.2 * dt, y: n.y, z: n.z + dz / dl * 2.2 * dt, vy: -1 }; W.collide(o, 0.4, 1.6);
      if (Math.hypot(o.x - n.x, o.z - n.z) < 0.3 * 2.2 * dt) n.pi++;   // blocked: try the next point
      n.x = o.x; n.z = o.z; n.walk = 0.5; n.ry = turn(n.ry, Math.atan2(dx, dz), dt * 6);
    });
    npcs.forEach(function (n) { if (n.patrol && n.walk > 0.1) return; var dP = Math.hypot(player.x - n.x, player.z - n.z); if (dP < 6 && !n.def.object) n.ry = turn(n.ry, Math.atan2(player.x - n.x, player.z - n.z), dt * 5); else if (n.homeRy !== undefined) n.ry = turn(n.ry, n.homeRy + Math.sin(T * 0.4 + n.seed) * 0.35, dt * 2); });
    // gems, Data Cores, vaults, events
    if (G) { updateVaults(dt); updateEvents(dt);
      for (var gi = 0; gi < W.gems.length; gi++) { var gm = W.gems[gi]; if (G.gems[gm.id]) continue; if (Math.abs(gm.x - player.x) < 1.4 && Math.abs(gm.z - player.z) < 1.4 && Math.abs(gm.y - (player.y + 0.9)) < 1.6) { G.gems[gm.id] = 1; G.bits += 1; Audio.play('talk'); FX.spawn({ x: gm.x, y: gm.y, z: gm.z, vx: 0, vy: 3, vz: 0, life: 0.4, size: 0.3, grow: 1.5, col: gm.col, a: 0.8, g: 0, glow: 1 }); gemCount++; } }
      W.cores.forEach(function (c) {
        if (G.cores[c.id]) return;
        if (Math.hypot(c.x - player.x, c.z - player.z) < 2.2 && Math.abs(c.y - (player.y + 1)) < 2.5) {
          G.cores[c.id] = 1; G.bits += 100; G.xp += 80; Audio.play('quest'); burst(c.x, c.y, c.z, 120); flashWhite();
          banner('Data Core collected!', c.name + '<small>' + Object.keys(G.cores).length + ' of ' + W.cores.length + ' · +100 bits +80 XP</small>', '#48dbfb'); checkPassive(); updateHUD(); saveGame(true);
        }
      });
      if (gemCount && (T * 2 | 0) !== gemTick) { gemTick = T * 2 | 0; updateHUD(); checkPassive(); gemCount = 0; }
    }
    // pixel follows
    if (G && G.flags.pixel) {
      var tx = player.x - Math.sin(player.ry + 0.9) * 1.6, tz = player.z - Math.cos(player.ry + 0.9) * 1.6, ty = player.y + 2.4 + Math.sin(T * 2) * 0.2;
      var k = Math.min(1, dt * 3); pix.x += (tx - pix.x) * k; pix.y += (ty - pix.y) * k; pix.z += (tz - pix.z) * k;
    }
    // confetti
    confetti.forEach(function (c) { c.vy -= 14 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.life -= dt; c.r += dt * 8; var cg = W ? W.groundAt(c.x, c.z) : 0; if (c.y < cg) { c.y = cg; c.vy *= -0.3; c.vx *= 0.6; c.vz *= 0.6; } });
    confetti = confetti.filter(function (c) { return c.life > 0; });
    glitchFx = Math.max(0, glitchFx - dt);
  }
  var curDistrict = '', areaT = 0, lockT = 0, gemCount = 0, gemTick = 0;
  function lockedMsg(d) { if (T - lockT < 3) return; lockT = T; Audio.play('bad'); var prevQ = S.CHAPTERS[d.ch - 1]; toast('🔥 Firewall: ' + esc(d.name) + ' opens in ' + esc(S.CHAPTERS[d.ch].title.split('·')[0].trim()) + '. Finish ' + esc(prevQ ? prevQ.title.split('·')[1].trim() : 'the story') + ' first.'); }
  function turn(a, b, k) { var d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * Math.min(1, k); }

  // ---------------- cinematics ----------------
  var cine = null;
  function playCine(shots, done) {
    mode = 'cine'; keys = {}; cine = { shots: shots, i: 0, t: 0, done: done };
    document.body.classList.add('in-cine'); $('#cine').hidden = false; cineCaption();
  }
  function cineCaption() {
    var sh = cine.shots[cine.i], c = $('#cineText');
    c.classList.remove('show'); void c.offsetWidth;
    c.innerHTML = sh.text || ''; if (sh.text) c.classList.add('show');
    if (sh.fx === 'glitch') { glitchFx = 1.8; Audio.play('glitch'); document.body.classList.add('glitching'); setTimeout(function () { document.body.classList.remove('glitching'); }, 1500); }
  }
  function cineStep(dt) {
    if (!cine) return;
    cine.t += dt;
    if (cine.t >= cine.shots[cine.i].dur) { cine.i++; cine.t = 0; if (cine.i >= cine.shots.length) return endCine(); cineCaption(); }
  }
  function endCine() {
    if (!cine) return; var d = cine.done; cine = null;
    $('#cine').hidden = true; document.body.classList.remove('in-cine'); mode = 'play'; cam.cur = undefined;
    if (d) d();
  }
  function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function introShots() {
    var gt = W.spots.gate || [0, 0, 0], gy = W.groundAt(gt[0], gt[2]), T0 = BC.TOWER;
    return [
      { e0: [gt[0] + 260, 140, gt[2] + 120], e1: [gt[0] + 120, 70, gt[2] - 60], t0: [0, 0, -100], t1: [-10, 4, -60], dur: 6.5, text: '<b>Portora Hill, Enniskillen</b>Above the River Erne stands the new Enniskillen Royal Grammar School.' },
      { e0: [-30, 22, 70], e1: [10, 8, 40], t0: [-6, 8, -20], t1: [-6, 7, -18], dur: 5.5, text: 'Its digital twin, <b>Byte City</b>, is run by the school’s friendly AI, <b>ADA</b>…' },
      { e0: [T0.x * 0.75 + 30, 18, T0.z * 0.75 - 10], e1: [T0.x * 0.86 + 10, 12, T0.z * 0.86], t0: [T0.x, 26, T0.z], t1: [T0.x, 38, T0.z], dur: 5.5, fx: 'glitch', text: '…until a hacker’s worm turned her into <b>THE GLITCH</b>.' },
      { e0: [gt[0] - 26, gy + 14, gt[2] + 30], e1: [gt[0] - 10, gy + 4.5, gt[2] + 14], t0: [gt[0], gy + 6, gt[2]], t1: [gt[0], gy + 3, gt[2] - 4], dur: 5.0, text: 'It all starts at the famous <b>Portora Gates</b>.<br>A new Cyber Cadet walks up the hill. <b>That’s you.</b>' }
    ];
  }
  function districtShots(d) {
    var a0 = Math.atan2(player.x - d.x, player.z - d.z) + 0.9, R0 = d.r + 20;
    return [{ e0: [d.x + Math.sin(a0) * R0, 26, d.z + Math.cos(a0) * R0], e1: [d.x + Math.sin(a0 - 1.1) * (R0 - 6), 13, d.z + Math.cos(a0 - 1.1) * (R0 - 6)], t0: [d.x, 3, d.z], t1: [d.x, 2, d.z], dur: 5, text: '<b>' + esc(d.name) + '</b>' + esc(d.unit) }];
  }

  // ---------------- camera ----------------
  function updateCamera(dt) {
    if (tour) { var tp = cam.pitch, cp0 = Math.cos(tp);
      if (tour.fp) { cam.eye = [tour.x, tour.y, tour.z]; cam.target = [tour.x + Math.sin(cam.yaw) * cp0, tour.y - Math.sin(tp), tour.z + Math.cos(cam.yaw) * cp0]; return; }
      var cd = 7.5, ey = tour.y + Math.sin(tp) * cd + 0.8; cam.target = [tour.x, tour.y + 0.6, tour.z];
      cam.eye = [tour.x - Math.sin(cam.yaw) * cp0 * cd, Math.max(ey, W.groundAt(tour.x - Math.sin(cam.yaw) * cp0 * cd, tour.z - Math.cos(cam.yaw) * cp0 * cd) + 0.6), tour.z - Math.cos(cam.yaw) * cp0 * cd]; return; }
    if (Sport && (mode === 'play' || mode === 'dialog') && Sport.camera(cam, dt)) return;
    if (mode === 'cine' && cine) { var sh = cine.shots[cine.i], u = Math.min(1, cine.t / sh.dur); u = u * u * (3 - 2 * u); cam.eye = lerp3(sh.e0, sh.e1, u); cam.target = lerp3(sh.t0, sh.t1, u); return; }
    var tx = player.x, ty = player.y + 1.6, tz = player.z;
    if (mode === 'play' || mode === 'dialog') {
      // Mario-style vertical follow: hold the height of the last ledge while jumping; follow when landing, falling well below, or rising well above
      var gy = player.onGround ? player.y : (cam.fy === undefined ? player.y : cam.fy);
      if (!player.onGround && (player.y < gy - 1.5 || player.y > gy + 3.5)) gy = player.y - (player.y > gy ? 3.5 : -1.5);
      cam.fy = cam.fy === undefined ? gy : cam.fy + (gy - cam.fy) * Math.min(1, dt * (player.onGround ? 6 : 3));
      ty = cam.fy + 1.6;
    }
    if (mode === 'title') { var a = T * 0.05; cam.target = [0, 4, -2]; cam.eye = [Math.sin(a) * 46, 22, Math.cos(a) * 46]; return; }
    if (mode === 'creator') { var ca = player.ry + creatorSpin; tx = player.x; tz = player.z; cam.target = [tx + Math.sin(player.ry + Math.PI / 2) * 0.9, player.y + 1.1, tz + Math.cos(player.ry + Math.PI / 2) * 0.9]; cam.eye = [tx + Math.sin(ca) * 4.6, player.y + 1.8, tz + Math.cos(ca) * 4.6]; return; }
    var cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    var dist = cam.dist;
    // pull the camera in if a building is in the way
    var dx = -Math.sin(cam.yaw) * cp, dy = sp, dz = -Math.cos(cam.yaw) * cp;
    for (var s = 1; s <= 14; s++) {
      var f = s / 14 * cam.dist, px = tx + dx * f, py = ty + dy * f, pz = tz + dz * f, hit = false;
      var cs = W.near(px, pz);
      for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (W.inside(c, px, pz, 0.2) && py < c.top + 0.2 && py > c.bottom - 0.2) { hit = true; break; } }
      if (!hit && py < W.groundAt(px, pz) + 0.5) hit = true;   // the hillside: pull the camera in rather than lifting it, so it keeps the angle you chose
      if (hit) { dist = Math.max(1.5, f - 0.6); break; }
    }
    cam.cur = cam.cur === undefined ? dist : cam.cur + (dist - cam.cur) * Math.min(1, dt * (dist < cam.cur ? 14 : 3));
    var e = [tx + dx * cam.cur, ty + dy * cam.cur, tz + dz * cam.cur];
    var gy = W.groundAt(e[0], e[2]) + 0.6; if (e[1] < gy) e[1] = gy;   // stay above the hillside
    cam.eye = e; cam.target = [tx, ty, tz];
    if (glitchFx > 0) { cam.eye[0] += (Math.random() - 0.5) * glitchFx * 0.3; cam.eye[1] += (Math.random() - 0.5) * glitchFx * 0.3; }
    if (shakeA > 0) { shakeA = Math.max(0, shakeA - dt); var sk = shakeA * 2.2; cam.eye[0] += (Math.random() - 0.5) * sk; cam.eye[1] += (Math.random() - 0.5) * sk; cam.eye[2] += (Math.random() - 0.5) * sk; }
  }
  var shakeA = 0;

  // ---------------- city life: traffic, boats, birds ----------------
  var Life = (function () {
    var cars = [], boats = [], birds = [];
    var CC = ['#c0392b', '#2c3e50', '#ecf0f1', '#2980b9', '#16a085', '#f39c12', '#7f8c8d', '#8e44ad', '#1e272e', '#d35400'];
    // traffic drives along Lough Shore Road (a polyline): s = distance along it, lane offset by direction
    var RD = BC.ROAD, RL = [0]; for (var ri = 1; ri < RD.length; ri++) RL.push(RL[ri - 1] + Math.hypot(RD[ri][0] - RD[ri - 1][0], RD[ri][1] - RD[ri - 1][1]));
    var RTOT = RL[RL.length - 1];
    function roadAt(s, lane) { s = ((s % RTOT) + RTOT) % RTOT; var k = 1; while (k < RL.length - 1 && RL[k] < s) k++; var a = RD[k - 1], b = RD[k], L = RL[k] - RL[k - 1], t = (s - RL[k - 1]) / L, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; return [a[0] + (b[0] - a[0]) * t - dz * lane, a[1] + (b[1] - a[1]) * t + dx * lane, dx, dz]; }
    for (var i = 0; i < 14; i++) cars.push({ a: i / 14 * RTOT, dir: i % 2 ? 1 : -1, r: 0, v: 0, top: 9 + (i % 4), col: hex(CC[i % CC.length]), kind: i % 5 === 0 ? 'van' : 'car' });
    var RV = BC.RIVER, RVL = [0]; for (var rv = 1; rv < RV.length; rv++) RVL.push(RVL[rv - 1] + Math.hypot(RV[rv][0] - RV[rv - 1][0], RV[rv][1] - RV[rv - 1][1])); var RVT = RVL[RVL.length - 1];
    var shells = [];   // Enniskillen Royal Boat Club crews (an eight and a coxless four) training by the boat house
    function initShells() {   // crews training up and down the straight from the boat club (W.rowCourse)
      if (shells.length || !W || !W.rowCourse) return; var C = W.rowCourse, h = Math.max(2, C.half - 2), L = Math.max(60, C.len - 30);
      shells.push({ c: L * 0.55, amp: L * 0.4, ph: 0, sp: 0.07, r: -h * 0.8, n: 8, cox: true }); shells.push({ c: L * 0.45, amp: L * 0.35, ph: 2, sp: 0.09, r: h * 0.6, n: 4, cox: false }); }
    for (i = 0; i < 4; i++) boats.push({ a: i * RVT / 4, r: (i % 2 ? 1 : -1) * (6 + i * 3), sp: 3 + i, col: hex(['#ecf0f1', '#c0392b', '#2c3e50', '#f1c40f'][i]) });   // cabin cruisers on the River Erne
    for (i = 0; i < 14; i++) birds.push({ cx: (i % 3 - 1) * 105, cz: ((i / 3 | 0) % 3 - 1) * 105, r: 14 + (i % 4) * 5, h: 24 + (i % 5) * 3, a: i, sp: 0.35 + (i % 3) * 0.1 });
    function update(dt) {
      cars.forEach(function (c) {
        var rp = roadAt(c.a, c.dir * 2), x = rp[0], z = rp[1], dx = rp[2] * c.dir, dz = rp[3] * c.dir;
        var target = c.top;
        // brake for the player and for the car in front
        if (G && Math.hypot(player.x - (x + dx * 4.5), player.z - (z + dz * 4.5)) < 3.6 && player.y < 2) target = 0;
        cars.forEach(function (o) { if (o === c || o.dir !== c.dir) return; var op = roadAt(o.a, o.dir * 2), ox = op[0], oz = op[1]; if (Math.hypot(ox - (x + dx * 6), oz - (z + dz * 6)) < 4) target = Math.min(target, o.v * 0.8); });
        c.v += (target - c.v) * Math.min(1, dt * (target < c.v ? 4 : 1));
        c.a += c.v * dt * c.dir;
        c.x = x; c.z = z; c.ry = Math.atan2(dx, dz);
        if (G) { var px = player.x - x, pz = player.z - z, d = Math.hypot(px, pz); if (d < 1.9 && player.y < 1.6) { player.x = x + px / d * 1.9; player.z = z + pz / d * 1.9; } }
      });
      boats.forEach(function (b) { b.a += b.sp * dt; if (b.a > RVT) b.a = 0; });
      birds.forEach(function (b) { b.a += b.sp * dt; });
    }
    function car(c, sh) {
      var W0 = M4.trs(c.x, W.groundAt(c.x, c.z), c.z, c.ry), box = R.meshCache.box, cy = R.meshCache.cyl, van = c.kind === 'van';
      function d(mesh, m, colr, glow, mat) { R.draw(mesh, M4.mul(W0, m), colr, glow, mat); }
      d(box, M4.trs(0, 0.75, 0, 0, 1.9, 0.75, van ? 4.6 : 4.2), [c.col[0], c.col[1], c.col[2], 1], 0, 0);
      d(box, M4.trs(0, van ? 1.6 : 1.4, van ? 0.2 : -0.2, 0, 1.75, van ? 1.0 : 0.6, van ? 4.0 : 2.3), van ? [c.col[0], c.col[1], c.col[2], 1] : [0.18, 0.22, 0.28, 1], 0, van ? 0 : 10);
      if (!sh) {
        d(box, M4.trs(0, van ? 1.75 : 1.4, van ? 2.2 : 0.96, 0, 1.6, van ? 0.6 : 0.5, 0.05, -0.35), [0.2, 0.25, 0.32, 1], 0, 10);
        [-0.7, 0.7].forEach(function (x) { d(box, M4.trs(x, 0.85, (van ? 2.3 : 2.1), 0, 0.35, 0.18, 0.05), [1, 0.98, 0.85, 1], 1); d(box, M4.trs(x, 0.85, -(van ? 2.3 : 2.1), 0, 0.35, 0.15, 0.05), [0.9, 0.1, 0.1, 1], 0.8); });
      }
      [[-0.95, 1.35], [0.95, 1.35], [-0.95, -1.35], [0.95, -1.35]].forEach(function (w) { d(cy, M4.trs(w[0], 0.38, w[1], 0, 0.76, 0.3, 0.76, 0, Math.PI / 2), [0.1, 0.1, 0.11, 1], 0, 0); });
    }
    function boatPos(b) {   // along the River Erne's centre line, offset to one side
      var s = ((b.a % RVT) + RVT) % RVT, k = 1; while (k < RVL.length - 1 && RVL[k] < s) k++;
      var p0 = RV[k - 1], p1 = RV[k], t = (s - RVL[k - 1]) / (RVL[k] - RVL[k - 1]), dx = p1[0] - p0[0], dz = p1[1] - p0[1], l = Math.hypot(dx, dz) || 1;
      var x = p0[0] + dx * t + dz / l * b.r, z = p0[1] + dz * t - dx / l * b.r;
      if (W.waterDist(x, z) > -3) { x = p0[0] + dx * t; z = p0[1] + dz * t; }
      return [x, z, Math.atan2(dx, dz)];
    }
    function boat(b, sh) {
      var bp = boatPos(b), x = bp[0], z = bp[1], ry = bp[2], bob = Math.sin(T * 1.3 + b.r) * 0.12;
      var W0 = M4.trs(x, BC.WATER_Y - 0.05 + bob, z, ry, 1, 1, 1, Math.sin(T + b.a) * 0.03, Math.sin(T * 0.8 + b.a) * 0.04), box = R.meshCache.box;
      function d(mesh, m, colr, glow, mat) { R.draw(mesh, M4.mul(W0, m), colr, glow, mat); }
      d(box, M4.trs(0, 0.5, 0, 0, 2.6, 1.1, 7), [b.col[0], b.col[1], b.col[2], 1], 0, 0);
      d(R.meshCache.cone, M4.trs(0, 0.5, 4.3, 0, 2.6, 1.6, 1.1, Math.PI / 2), [b.col[0], b.col[1], b.col[2], 1], 0, 0);
      d(box, M4.trs(0, 1.05, 0, 0, 2.7, 0.08, 9), [0.55, 0.4, 0.26, 1], 0, 6);
      d(box, M4.trs(0, 1.8, -1.2, 0, 1.8, 1.4, 2.4), [0.95, 0.95, 0.95, 1], 0, 5);
      if (!sh) d(box, M4.trs(0, 2.0, -1.2, 0, 1.85, 0.4, 2.45), [0.2, 0.25, 0.32, 1], 0, 10);
      d(R.meshCache.cyl, M4.trs(0, 4.2, 0.8, 0, 0.12, 5, 0.12), [0.85, 0.85, 0.85, 1], 0, 9);
    }
    function draw(sh) {
      cars.forEach(function (c) { if (c.x === undefined) return; var cd = Math.hypot(c.x - cam.eye[0], c.z - cam.eye[2]); if (cd < 120 && (sh ? Math.hypot(c.x - player.x, c.z - player.z) < 50 : R.inView(c.x, 1, c.z, 3))) car(c, sh); });
      boats.forEach(function (b) { var bp = boatPos(b), bx = bp[0], bz = bp[1]; if (sh ? Math.hypot(bx - player.x, bz - player.z) < 55 : R.inView(bx, 1, bz, 7)) boat(b, sh); });
      initShells();
      shells.forEach(function (s) {
        var u = Math.sin(T * s.sp + s.ph), a = s.c + u * s.amp, C = W.rowCourse, bp = [C.x + C.ux * a + C.uz * s.r, C.z + C.uz * a - C.ux * s.r, Math.atan2(C.ux, C.uz)], dir = Math.cos(T * s.sp + s.ph) >= 0 ? 0 : Math.PI;
        if (sh ? Math.hypot(bp[0] - player.x, bp[1] - player.z) > 55 : !R.inView(bp[0], 0, bp[1], 12)) return;
        var vel = Math.cos(T * s.sp + s.ph), W0 = M4.trs(bp[0], BC.WATER_Y + 0.04 + Math.sin(T * 1.5 + s.r) * 0.03, bp[1], bp[2] + dir);
        BC.drawShell(R, W0, { n: s.n, sweep: s.n > 1, cox: s.cox, hull: s.n > 4 ? [0.97, 0.97, 0.95] : [0.93, 0.85, 0.3], kit: [0.11, 0.17, 0.33], blade: [0.75, 0.1, 0.12], ph: (T * (0.55 + Math.abs(vel) * 0.25) + s.ph) % 1, sh: sh });
      });
      if (!sh) birds.forEach(function (b) {
        var x = b.cx + Math.sin(b.a) * b.r, z = b.cz + Math.cos(b.a) * b.r, y = b.h + Math.sin(b.a * 3) * 1.5, ry = b.a + Math.PI / 2, flap = Math.sin(T * 9 + b.a * 5) * 0.6;
        if (!R.inView(x, y, z, 1)) return; var W0 = M4.trs(x, y, z, ry), box = R.meshCache.box;
        R.draw(box, M4.mul(W0, M4.trs(0, 0, 0, 0, 0.18, 0.15, 0.5)), [0.15, 0.15, 0.17, 1], 0, 0);
        R.draw(box, M4.mul(W0, M4.trs(-0.45, 0, 0, 0, 0.8, 0.03, 0.25, 0, flap)), [0.2, 0.2, 0.22, 1], 0, 0);
        R.draw(box, M4.mul(W0, M4.trs(0.45, 0, 0, 0, 0.8, 0.03, 0.25, 0, -flap)), [0.2, 0.2, 0.22, 1], 0, 0);
      });
    }
    function lights(disc, nt) {
      cars.forEach(function (c) { if (c.x === undefined || Math.hypot(c.x - cam.eye[0], c.z - cam.eye[2]) > 90) return; var fx = Math.sin(c.ry), fz = Math.cos(c.ry); [[5, 0.16], [3, 0.2]].forEach(function (r) { R.draw(disc, M4.trs(c.x + fx * (2.6 + r[0] * 0.6), 0.1, c.z + fz * (2.6 + r[0] * 0.6), c.ry, r[0] * 0.8, 0.01, r[0] * 1.3), [r[1] * nt, r[1] * 0.95 * nt, r[1] * 0.8 * nt, 1], 1); }); });
    }
    return { update: update, draw: draw, lights: lights };
  })();

  // ---------------- particles ----------------
  var FX = (function () {
    var list = [], acc = {};
    function spawn(o) { if (list.length > 450) return; o.age = 0; list.push(o); }
    function every(key, sec, dt) { acc[key] = (acc[key] || 0) + dt; if (acc[key] >= sec) { acc[key] = 0; return true; } return false; }
    function dust(x, y, z, n) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, v = 1.5 + Math.random() * 2.5; spawn({ x: x, y: y + 0.1, z: z, vx: Math.cos(a) * v, vy: 0.6 + Math.random(), vz: Math.sin(a) * v, life: 0.7 + Math.random() * 0.4, size: 0.25, grow: 0.9, col: [0.78, 0.72, 0.62], a: 0.45, drag: 3, g: -0.5 }); } }
    function update(dt) {
      var near = function (x, z, r) { return Math.hypot(x - cam.eye[0], z - cam.eye[2]) < r; };
      // fountain spray
      if (near(0, 4, 70)) for (var i = 0; i < 3; i++) { var a = Math.random() * 6.28, r = Math.random() * 0.25; spawn({ x: Math.cos(a) * r, y: 3.4, z: 4 + Math.sin(a) * r, vx: Math.cos(a) * (1 + Math.random()), vy: 4.5 + Math.random() * 1.5, vz: Math.sin(a) * (1 + Math.random()), life: 1.1, size: 0.09, grow: 0, col: [0.75, 0.9, 1], a: 0.75, g: 9.8, glow: 0.3, floor: 0.85 }); }
      // factory chimney smoke
      var SMK = W.remap(-93, -56);
      if (near(SMK[0], SMK[1], 120) && every('smoke', 0.12, dt)) [[SMK[0] - 2, 16.2, SMK[1]], [SMK[0] + 2, 14.2, SMK[1]]].forEach(function (c) { spawn({ x: c[0] + (Math.random() - 0.5) * 0.6, y: c[1], z: c[2] + (Math.random() - 0.5) * 0.6, vx: 0.6 + Math.random() * 0.4, vy: 1.4 + Math.random() * 0.6, vz: (Math.random() - 0.5) * 0.4, life: 5, size: 0.7, grow: 1.6, col: [0.62, 0.62, 0.64], a: 0.32, drag: 0.2, g: 0 }); });
      // Glitch Tower sparks
      if (G && !G.flags.restored && near(BC.TOWER.x, BC.TOWER.z, 160) && every('spark', 0.05, dt)) { var sa = Math.random() * 6.28; spawn({ x: BC.TOWER.x + Math.sin(sa) * 6, y: 40.5 + Math.random() * 1.5, z: BC.TOWER.z + Math.cos(sa) * 6, vx: Math.sin(sa) * 3, vy: 2 + Math.random() * 3, vz: Math.cos(sa) * 3, life: 1.2, size: 0.12, grow: 0, col: Math.random() < 0.5 ? [1, 0.25, 0.2] : [0.2, 0.9, 1], a: 1, g: 6, glow: 1 }); }
      // fireflies at night
      if (R.env.night > 0.4 && G && every('fly', 0.25, dt)) { var fa = Math.random() * 6.28, fr = 4 + Math.random() * 18; var fxp = player.x + Math.cos(fa) * fr, fzp = player.z + Math.sin(fa) * fr; if (!W.districtAt(fxp, fzp)) spawn({ x: fxp, y: 0.4 + Math.random() * 2, z: fzp, vx: 0, vy: 0, vz: 0, life: 6, size: 0.07, grow: 0, col: [0.85, 1, 0.45], a: 1, g: 0, glow: 1, wander: 1, blink: Math.random() * 6 }); }
      // sprint dust
      if (G && mode === 'play' && player.onGround && Math.hypot(player.vx, player.vz) > 10 && every('run', 0.09, dt)) dust(player.x, player.y, player.z, 1);
      for (var j = list.length - 1; j >= 0; j--) {
        var p = list[j]; p.age += dt;
        if (p.age >= p.life) { list.splice(j, 1); continue; }
        if (p.drag) { var dk = Math.max(0, 1 - p.drag * dt); p.vx *= dk; p.vz *= dk; }
        if (p.wander) { p.vx += (Math.random() - 0.5) * 3 * dt; p.vy += (Math.random() - 0.5) * 2 * dt; p.vz += (Math.random() - 0.5) * 3 * dt; }
        p.vy -= (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.floor !== undefined && p.y < p.floor && Math.hypot(p.x, p.z - 4) < 3.4) { list.splice(j, 1); continue; }
      }
    }
    function draw() {
      var sph = R.meshCache.sphere;
      for (var i = 0; i < list.length; i++) {
        var p = list[i], t = p.age / p.life, s = p.size * (1 + p.grow * t), al = p.a * (1 - t) * Math.min(1, p.age * 6);
        if (!R.inView(p.x, p.y, p.z, s + 0.2)) continue;
        if (p.blink !== undefined) al = 0.5 + 0.5 * Math.sin(T * 3 + p.blink);
        R.draw(sph, M4.trs(p.x, p.y, p.z, 0, s, s, s), [p.col[0], p.col[1], p.col[2], al], p.glow || 0);
      }
    }
    return { update: update, draw: draw, dust: dust, spawn: spawn };
  })();

  // ---------------- render ----------------
  var TMPC = [1, 1, 1, 1];
  function col(c, a) { TMPC[0] = c[0]; TMPC[1] = c[1]; TMPC[2] = c[2]; TMPC[3] = a === undefined ? 1 : a; return TMPC; }
  function render() {
    var env = R.env, prog = G ? G.unlocked : 0, restored = G && G.flags.restored;
    var k = restored ? 1 : Math.min(0.85, prog / 8);   // the sky clears as the city is restored
    var tod = timeOfDay(), ang = (tod - 0.25) * Math.PI * 2, sunH = Math.sin(ang);
    var night = smooth(0.06, -0.14, sunH), dusk = (1 - night) * smooth(0.42, 0.04, sunH);
    var sun = BC.norm([Math.cos(ang) * 0.8, Math.max(sunH, 0.1), 0.42]), moon = BC.norm([-Math.cos(ang) * 0.6, Math.max(-sunH, 0.3), -0.35]);
    env.sun = night > 0.5 ? moon : sun; env.night = night;
    function tri(d, du, n) { return mix3(mix3(d, du, dusk), n, night); }
    env.sunCol = tri([1.6, 1.46, 1.26], [1.75, 0.95, 0.5], [0.28, 0.36, 0.6]);
    env.zenith = tri([0.24, 0.46, 0.82], [0.27, 0.3, 0.56], [0.012, 0.02, 0.06]);
    env.fog = tri([0.8, 0.86, 0.93], [0.98, 0.66, 0.45], [0.05, 0.07, 0.13]);
    env.sky = tri([0.27, 0.34, 0.47], [0.32, 0.26, 0.32], [0.08, 0.1, 0.17]);
    env.ground = tri([0.17, 0.16, 0.14], [0.18, 0.13, 0.1], [0.04, 0.04, 0.06]);
    // the Glitch's haze in early chapters: purple-grey and cloudy
    var haze = (1 - k) * 0.18 * (1 - night);   // a light purple tinge only: the landscape stays readable
    env.fog = mix3(env.fog, [0.7, 0.64, 0.78], haze); env.zenith = mix3(env.zenith, [0.38, 0.36, 0.56], haze); env.cloud = 0.95 - 0.6 * k;
    env.sat = 1.0 - night * 0.15; env.vig = 0.9 + night * 0.3;
    var hi = Math.max(0, cam.eye[1] - 12) / 35, fr = SET.quality <= 0.6 ? [90, 260] : [140, 420]; env.fogR = [fr[0] * (1 + hi), fr[1] * (1 + hi * 1.4)];
    if (glitchFx > 0 && Math.random() < 0.5) { env.fog = [0.55, 0.12, 0.22]; env.zenith = [0.2, 0.02, 0.1]; }
    var fx = G ? player.x : 0, fz = G ? player.z : 0, fy = G ? player.y : 0;
    if (tour) { fx = cam.eye[0] + Math.sin(cam.yaw) * 30; fz = cam.eye[2] + Math.cos(cam.yaw) * 30; fy = W.groundAt(fx, fz); env.fogR = [env.fogR[0] * 2.5, env.fogR[1] * 3]; }
    if (mode === 'title') { fx = cam.target[0]; fz = cam.target[2]; }
    if (R.shadowsOn && R.beginShadow(fx, fy, fz, mode === 'title' ? 70 : 48, T)) { drawOpaque(true); R.endShadow(); }
    R.begin(cam, T);
    drawOpaque(false);
    var box = R.meshCache.box, disc = R.meshCache.disc, all = npcs.concat(citizens), i, n;
    if (!tour) transparents(box, disc, all);
    R.finish();
    labelsUpdate();
    if (BC.Combat) BC.Combat.overlay();
  }
  function smooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function timeOfDay() {
    if (mode === 'title' || !G) return 0.71;   // golden sunset behind the title
    if (SET.cycle === false) return 0.42;
    return G.tod;
  }
  var DAY_SECONDS = 1080;   // one full day = 18 minutes (about 6 minutes of night)
  function mix3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  // working doors: every leaf swings open (about 0.35 s) when someone comes within reach of it, and closes again behind them
  var doorT0 = 0;
  function drawDoors(shadowPass) {
    var D = W.doors; if (!D || !D.length) return;
    var dt = Math.min(0.1, Math.max(0, T - doorT0)); if (!shadowPass) doorT0 = T;
    var box = R.meshCache.box, near = [player];
    for (var q = 0; q < citizens.length; q++) { var c = citizens[q]; if (Math.abs(c.x - player.x) < 45 && Math.abs(c.z - player.z) < 45) near.push(c); }
    for (q = 0; q < npcs.length; q++) { var n = npcs[q]; if (Math.abs(n.x - player.x) < 45 && Math.abs(n.z - player.z) < 45 && npcVisible(n)) near.push(n); }
    for (var i = 0; i < D.length; i++) {
      var d = D[i], mx = d.x + d.c[0] * d.L / 2, mz = d.z + d.c[1] * d.L / 2;
      if (Math.abs(mx - player.x) > 45 || Math.abs(mz - player.z) > 45) { d.t = 0; continue; }
      if (!shadowPass) {
        var want = 0;
        for (var k = 0; k < near.length; k++) { var a = near[k]; if (Math.abs((a.y || 0) - d.y) < 2.6 && Math.hypot(a.x - mx, a.z - mz) < 1.7 + d.L * 0.5) { want = 1; break; } }
        d.t += (want - d.t) * Math.min(1, dt * (want ? 9 : 5));
      }
      if (!R.inView(mx, d.y + 1.3, mz, 2)) continue;
      var e = d.t * d.t * (3 - 2 * d.t), ang = e * Math.PI / 2 * 0.95, cs = Math.cos(ang), sn = Math.sin(ang);
      var vx = d.c[0] * cs + d.o[0] * sn, vz = d.c[1] * cs + d.o[1] * sn;
      R.draw(box, M4.trs(d.x + vx * d.L / 2, d.y + 1.3, d.z + vz * d.L / 2, Math.atan2(vx, vz), 0.05, 2.6, d.L - 0.04), d.col, 0, 6);
      if (!shadowPass) R.draw(box, M4.trs(d.x + vx * (d.L - 0.12), d.y + 1.05, d.z + vz * (d.L - 0.12), Math.atan2(vx, vz), 0.12, 0.04, 0.16), [0.75, 0.75, 0.72, 1], 0, 9);   // handle
    }
  }
  function drawOpaque(shadowPass) {
    R.draw(W.mesh, M4.ident(), [1, 1, 1, 1], 0);
    if (W.propMesh && !tour) R.draw(W.propMesh, M4.ident(), [1, 1, 1, 1], 0);
    if (!shadowPass) {
      if (W.grassData && R.gHT === undefined) { R.grassField = R.setupGrass(W.grassData.h, W.grassData.m, W.grassData.res, W.grassData.box); if (!R.grassField) R.gHT = null; }
      if (R.grassField) { var gq = SET.quality, foc = tour ? [cam.eye[0] + Math.sin(cam.yaw) * 12, W.groundAt(cam.eye[0], cam.eye[2]), cam.eye[2] + Math.cos(cam.yaw) * 12] : [player.x, player.y, player.z]; R.drawGrass(foc, gq <= 0.6 ? 22 : gq < 1 ? 32 : gq > 1 ? 46 : 38, gq <= 0.6 ? 0.45 : gq < 1 ? 0.75 : 1); }
      else if (R.grassOn && W.grassBuilder) { if (!W.grassMesh) W.grassMesh = R.upload(W.grassBuilder); R.draw(W.grassMesh, M4.ident(), [1, 1, 1, 1], 0); }
    }
    if (galleryMesh) R.draw(galleryMesh, M4.ident(), [1, 1, 1, 1], 0);
    var box = R.meshCache.box, sph = R.meshCache.sphere, oct = R.meshCache.octa, disc = R.meshCache.disc, tor = R.meshCache.torus;
    if (tour) { if (!tour.fp) drawDrone(); return; }   // tour mode: the building and grounds only (and your drone)
    // packets
    if (G) W.packets.forEach(function (p) {
      if (G.packets[p.id]) return; var d = Math.hypot(p.x - cam.eye[0], p.z - cam.eye[2]); if (d > 110 || (shadowPass ? d > 50 : !R.inView(p.x, p.y, p.z, 1.5))) return;
      var b = Math.sin(T * 2 + p.x) * 0.15;
      R.draw(oct, M4.trs(p.x, p.y + b, p.z, T * 1.6, 0.7, 0.9, 0.7), col(hex('#39ff9e')), 0.9);
      R.draw(tor, M4.trs(p.x, p.y + b, p.z, 0, 1.2, 1.2, 1.2, Math.sin(T) * 0.6), col(hex('#00d2d3')), 1);
    });
    // npcs
    drawDoors(shadowPass);
    var all = npcs.concat(citizens);
    for (var i = 0; i < all.length; i++) {
      var n = all[i]; if (!npcVisible(n)) continue;
      var dd = Math.hypot(n.x - cam.eye[0], n.z - cam.eye[2]); if (dd > 72) continue;
      if (n.def && n.def.object) continue;
      if (shadowPass) {   // distant people only need a simple blob in the shadow map
        var pd = Math.hypot(n.x - player.x, n.z - player.z); if (pd > 40) continue;
        if (pd > 14 && n.id !== 'glitch') { R.draw(sph, M4.trs(n.x, n.y + 0.95, n.z, 0, 0.62, 0.95, 0.62), col([1, 1, 1]), 0); continue; }
      } else if (!R.inView(n.x, n.y + 1.2, n.z, 2.5)) continue;
      if (n.id === 'glitch') { drawGlitch(n); continue; }
      if (BC.Human && (n.extra === 'rugby' || n.extra === 'coach' || n.extra === 'rowcoach')) {   // real people on the pitches and the pontoon
        if (!n.kit) n.kit = n.extra === 'rugby' ? BC.Human.rugbyKit(n.seed, n.side < 0) : BC.Human.coachKit(n.seed);
        var wk = n.walk || 0; n.hph = (n.hph || n.seed) + (wk > 0.05 ? (5 + 5 * wk) : 0) * 0.016;
        var hand = BC.Human.drawAthlete(R, n.kit, n.x, n.y, n.z, n.ry, { speed: wk * 0.85, ph: n.hph, carry: !!n.ball }, shadowPass);
        if (n.ball && !shadowPass) R.draw(sph, M4.trs(hand[0], hand[1], hand[2], n.ry, 0.19, 0.19, 0.29, 0.35, 0), [0.96, 0.95, 0.9, 1], 0);
        continue;
      }
      var tk = BC.Char.talking, rel = Math.atan2(player.x - n.x, player.z - n.z) - n.ry;
      BC.Char.draw(R, n.look, { t: T + n.seed, walk: n.walk || 0, seed: n.seed, wave: dd < 7 && pendingFor(n.id) ? 1 : 0, talk: tk === n.id || tk === n, lookX: dd < 10 ? Math.sin(rel) * 1.5 : 0 }, n.x, n.y, n.z, n.ry);
    }
    // player (hidden while sculling: they're in the boat)
    if (G && !(Sport && Sport.hidePlayer())) {
      var pose = { t: T, walk: player.walk, air: player.gliding ? 1.6 : player.air, squash: player.squash, seed: 1, talk: BC.Char.talking === 'me', slope: player.slope || 0 };
      var ry = player.ry + (player.spin > 0 ? (1 - player.spin) * Math.PI * 2 : 0);
      if (BC.Combat && BC.Combat.holdPose && (mode === 'play' || mode === 'panel')) pose.hold = BC.Combat.holdPose();
      BC.Char.draw(R, G.look, pose, player.x, player.y, player.z, ry);
      player.handW = pose.handW;
      if (G.flags.pixel && mode !== 'creator') {
        R.draw(sph, M4.trs(pix.x, pix.y, pix.z, 0, 0.6, 0.6, 0.6), col(hex('#16213a')), 0);
        R.draw(sph, M4.trs(pix.x + Math.sin(player.ry) * 0.24, pix.y, pix.z + Math.cos(player.ry) * 0.24, 0, 0.26, 0.26, 0.2), col(hex('#39ff9e')), 1);
        R.draw(tor, M4.trs(pix.x, pix.y, pix.z, T * 3, 0.95, 0.95, 0.95, 0.3), col(hex('#5b8cff')), 0.8);
      }
    }
    Life.draw(shadowPass);
    if (Sport) Sport.draw(shadowPass);
    drawPlatforms(shadowPass);
    if (BC.Combat && mode !== 'title' && mode !== 'creator') BC.Combat.draw(shadowPass);
  }
  var TOPIC_COL = { plaza: [0.36, 0.55, 1], docks: [1, 0.62, 0.26], works: [1, 0.79, 0.34], port: [0.11, 0.82, 0.63], cyber: [1, 0.3, 0.82], justice: [0.78, 0.64, 1], campus: [0.33, 0.63, 1] };
  function drawStations(sh) {
    var rb = R.meshCache.rbox || R.meshCache.box;
    npcs.forEach(function (n) {
      if (!n.def.station || Math.abs(n.cx - cam.eye[0]) > 90 || Math.abs(n.cz - cam.eye[2]) > 90 || (sh ? Math.hypot(n.cx - player.x, n.cz - player.z) > 45 : !R.inView(n.cx, 1.5, n.cz, 2.5))) return;
      var c = TOPIC_COL[n.def.station.district] || [0.4, 0.9, 1], W0 = M4.trs(n.cx, 0, n.cz, n.ry), done = G && G.arcade && G.arcade[n.def.station.game] && G.arcade[n.def.station.game].done;
      function d(mesh, m, col, glow, mat) { R.draw(mesh, M4.mul(W0, m), col, glow, mat); }
      d(rb, M4.trs(0, 1.1, 0, 0, 1.3, 2.2, 1.1), [0.13, 0.16, 0.24, 1], 0, 0);
      d(rb, M4.trs(0, 2.35, 0.05, 0, 1.36, 0.42, 1.2), [c[0], c[1], c[2], 1], 0.9);
      if (sh) return;
      d(rb, M4.trs(0, 1.55, 0.53, 0, 1.0, 0.75, 0.06, -0.12), [0.05, 0.07, 0.12, 1], 0, 10);
      d(rb, M4.trs(0, 1.55, 0.565, 0, 0.86, 0.6, 0.02, -0.12), [c[0] * 0.6 + Math.sin(T * 3 + n.cx) * 0.1, c[1] * 0.6, c[2] * 0.7, 1], 0.9);
      d(rb, M4.trs(0, 1.02, 0.6, 0, 1.2, 0.12, 0.4, 0.3), [0.25, 0.28, 0.36, 1], 0, 9);
      [-0.3, 0, 0.3].forEach(function (x, k) { d(R.meshCache.sphere, M4.trs(x, 1.1, 0.68, 0, 0.13, 0.08, 0.13), [[1, 0.3, 0.3], [0.3, 1, 0.5], [0.3, 0.6, 1]][k].concat([1]), 1); });
      if (done) d(R.meshCache.octa, M4.trs(0, 2.85 + Math.sin(T * 2) * 0.1, 0, T, 0.35, 0.45, 0.35), [1, 0.85, 0.3, 1], 1);
    });
  }
  function drawPlatforms(sh) {
    drawStations(sh); drawVaults(sh); drawEvents(sh); drawDepts(sh); drawFetch(sh); drawEggs(sh);
    var cylM = R.meshCache.cyl, rb = R.meshCache.rbox || R.meshCache.box, tor = R.meshCache.torus, oct = R.meshCache.octa, ex = cam.eye[0], ez = cam.eye[2];
    W.movers.forEach(function (m) {
      if (Math.abs(m.x - ex) > 120 || Math.abs(m.z - ez) > 120) return;
      if (sh ? Math.hypot(m.x - player.x, m.z - player.z) > 50 : !R.inView(m.x, m.y, m.z, Math.max(m.w, m.d))) return;
      if (m.kind === 'move') {   // a pallet of building materials swinging on a crane hook
        R.draw(rb, M4.trs(m.x, m.y - 0.3, m.z, 0, m.w, 0.3, m.d), [0.62, 0.45, 0.28, 1], 0, 9);
        if (!sh) {
          R.draw(R.meshCache.box, M4.trs(m.x, m.y - 0.02, m.z, 0, m.w * 0.9, 0.05, m.d * 0.1), [m.col[0], m.col[1], m.col[2], 1], 0.7);
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { R.draw(R.meshCache.box, M4.trs(m.x + c[0] * m.w * 0.42, m.y + 1.4, m.z + c[1] * m.d * 0.42, 0, 0.04, 2.8, 0.04), [0.2, 0.2, 0.22, 1], 0); });   // lifting slings
          R.draw(R.meshCache.box, M4.trs(m.x, m.y + 2.8, m.z, 0, 0.6, 0.4, 0.3), [0.96, 0.78, 0.06, 1], 0);   // hook block
          R.draw(R.meshCache.box, M4.trs(m.x, m.y + 13, m.z, 0, 0.06, 20, 0.06), [0.15, 0.15, 0.17, 1], 0);   // crane cable
        }
      } else if (m.y > -20) {   // a loose stack of plasterboard: it gives way!
        var shake = m.timer > 0 && m.timer < 0.75 ? Math.sin(T * 60) * 0.07 : 0;
        R.draw(rb, M4.trs(m.x + shake, m.y - 0.25, m.z, 0, m.w, 0.5, m.d), [0.85, 0.85, 0.82, 1], m.timer > 0 ? 0.3 : 0, 12);
        if (!sh) { R.draw(rb, M4.trs(m.x + shake, m.y - 0.55, m.z, 0, m.w * 0.9, 0.12, m.d * 0.9), [0.62, 0.45, 0.28, 1], 0); R.draw(R.meshCache.box, M4.trs(m.x + shake, m.y - 0.01, m.z, 0, m.w * 0.95, 0.04, 0.35), [1, 0.82, 0.1, 1], 0.5); }
      }
    });
    if (!W.crateCols) W.crateCols = W.crates.map(function (c) { var o = { x: c.x, z: c.z, y: c.y || 0, top: (c.y || 0) + 1.2, h: 1.2, w: 1.2, d: 1.2, active: true, crate: c }; c.col = o; return o; });
    W.crates.forEach(function (c) {
      if (G && G.crates[c.id]) { c.alive = false; c.col.active = false; }
      if (!c.alive || Math.abs(c.x - ex) > 90 || Math.abs(c.z - ez) > 90 || (sh ? Math.hypot(c.x - player.x, c.z - player.z) > 45 : !R.inView(c.x, 0.6, c.z, 1.2))) return;
      var cy0 = c.y || 0; R.draw(rb, M4.trs(c.x, cy0 + 0.6, c.z, 0.3, 1.2, 1.2, 1.2), [0.72, 0.5, 0.3, 1], 0, 6);
      if (!sh) { R.draw(R.meshCache.box, M4.trs(c.x, cy0 + 0.6, c.z, 0.3, 1.24, 0.18, 1.24), [0.35, 0.9, 0.6, 1], 0.8); R.draw(oct, M4.trs(c.x, cy0 + 1.28, c.z, T, 0.3, 0.3, 0.3), [0.35, 1, 0.65, 1], 1); }
    });
    if (sh || !G) return;
    W.gems.forEach(function (g) {
      if (G.gems[g.id] || Math.abs(g.x - ex) > 70 || Math.abs(g.z - ez) > 70 || !R.inView(g.x, g.y, g.z, 1)) return;
      R.draw(oct, M4.trs(g.x, g.y + Math.sin(T * 3 + g.x) * 0.12, g.z, T * 2.5 + g.z, 0.42, 0.62, 0.42), [g.col[0], g.col[1], g.col[2], 1], 0.75, 10);
    });
    W.cores.forEach(function (c) {
      if (G.cores[c.id]) return;
      var b = Math.sin(T * 2) * 0.25;
      R.draw(oct, M4.trs(c.x, c.y + b, c.z, T * 1.4, 1.3, 1.8, 1.3), [0.3, 0.9, 1, 1], 1, 10);
      R.draw(tor, M4.trs(c.x, c.y + b, c.z, T * 2, 2.4, 2.4, 2.4, 1.1), [1, 0.85, 0.3, 1], 1);
      R.draw(tor, M4.trs(c.x, c.y + b, c.z, -T * 1.7, 2.0, 2.0, 2.0, -0.6, 0.8), [1, 1, 1, 1], 1);
    });
  }
  function transparents(box, disc, all) {
    var i, n, oct = R.meshCache.octa;
    R.alpha(true);
    if (R.env.night > 0.03) {   // pools of light under street lamps and in front of cars
      var gl = R.gl, nt = R.env.night; gl.blendFunc(gl.ONE, gl.ONE);
      W.lamps.forEach(function (l) {
        if (Math.hypot(l[0] - cam.eye[0], l[1] - cam.eye[2]) > 95) return;
        var c = l[3];
        [[7, 0.14], [4.4, 0.16], [2.2, 0.2]].forEach(function (r) { R.draw(disc, M4.trs(l[0], 0.09, l[1], 0, r[0], 0.01, r[0]), [c[0] * r[1] * nt, c[1] * r[1] * nt, c[2] * r[1] * nt, 1], 1); });
      });
      Life.lights(disc, nt);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }
    FX.draw();
    // blob shadows
    if (G) { var sh = Math.max(0.15, 0.5 - (player.y - (player.floor || 0)) * 0.05); R.draw(disc, M4.trs(player.x, (player.floor || 0) + 0.04, player.z, 0, 1.3, 0.02, 1.3), [0, 0, 0, sh * (R.shadowsOn ? 0.45 : 1)], 0); }
    for (i = 0; i < all.length; i++) { n = all[i]; if (!npcVisible(n) || (n.def && n.def.object)) continue; if (Math.hypot(n.x - cam.eye[0], n.z - cam.eye[2]) > 60) continue; R.draw(disc, M4.trs(n.x, n.y + 0.04, n.z, 0, 1.2, 0.02, 1.2), [0, 0, 0, R.shadowsOn ? 0.16 : 0.35], 0); }
    // locked district walls
    if (G && false) BC.DISTRICTS.forEach(function (d) {
      if (d.ch <= G.unlocked || d.ch === 0) return;
      var r = d.id === 'tower' ? 0 : d.r + 1.5; if (!r) return;
      R.draw(R.meshCache.beam, M4.trs(d.x, 4, d.z, T * 0.1, r * 2, 8, r * 2), [1, 0.3, 0.25, 0.18 + Math.sin(T * 3) * 0.04], 1);
    });
    if (false) R.draw(box, M4.trs(0, 2.5, 106, 0, 8, 5, 0.3), [1, 0.3, 0.25, 0.3 + Math.sin(T * 3) * 0.05], 1);
    // firewall arch shimmer
    W.anim.forEach(function (a) { if (a.kind === 'firewall') R.draw(box, M4.trs(a.x, 4, a.z, 0, 6.8, 7.8, 0.2), [1, 0.47, 0.25, 0.25 + Math.sin(T * 4) * 0.08], 1); });
    // beacons
    if (G) W.beacons.forEach(function (b) { var lit = G.beacons[b.id]; R.draw(R.meshCache.beam, M4.trs(b.x, b.y + 15, b.z, 0, 1.6, 30, 1.6), lit ? [0.2, 1, 0.6, 0.28] : [1, 0.85, 0.3, 0.22 + Math.sin(T * 4) * 0.06], 1); });
    if (G) W.cores.forEach(function (c) { if (!G.cores[c.id]) R.draw(R.meshCache.beam, M4.trs(c.x, c.y + 30, c.z, 0, 1.2, 60, 1.2), [0.3, 0.9, 1, 0.12 + Math.sin(T * 3) * 0.04], 1); });
    drawEventBeams();
    // objective beam
    if (G) { var tq = tracked(), tg = tq && targetOf(tq); if (tg) R.draw(R.meshCache.beam, M4.trs(tg[0], tg[1] + 12, tg[2], 0, 0.8, 24, 0.8), [0.23, 1, 0.62, 0.16 + Math.sin(T * 5) * 0.05], 1); }
    // trail & confetti
    trail.forEach(function (t) {
      var c = t.kind === 'binary' ? hex('#39ff9e') : t.kind === 'hearts' ? hex('#ff6b81') : t.kind === 'glitch' ? (Math.random() < 0.5 ? hex('#ff3b3b') : hex('#00d2d3')) : hex('#feca57');
      var s = t.kind === 'binary' ? 0.12 : 0.18; R.draw(t.kind === 'binary' ? box : oct, M4.trs(t.x, t.y, t.z, T * 3, s, s * (t.kind === 'binary' ? 2 : 1), s), [c[0], c[1], c[2], t.life], 1);
    });
    confetti.forEach(function (c) { if (!R.inView(c.x, c.y, c.z, 0.3)) return; R.draw(box, M4.trs(c.x, c.y, c.z, c.r, 0.18, 0.04, 0.12, c.r * 0.7), [c.c[0], c.c[1], c.c[2], Math.min(1, c.life)], 0.6); });
    if (BC.Combat && mode !== 'title' && mode !== 'creator') BC.Combat.drawAlpha();
    R.alpha(false);
  }
  function drawGlitch(n) {
    var box = R.meshCache.box, j = function () { return (Math.random() - 0.5) * 0.3; };
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * Math.PI * 2 + T, r = 1.4 + Math.sin(T * 3 + i) * 0.3;
      R.draw(box, M4.trs(n.x + Math.sin(a) * r + j(), n.y + 2.5 + Math.cos(T * 2 + i) * 1.2 + j(), n.z + Math.cos(a) * r + j(), T * 2 + i, 0.8, 0.8, 0.8), i % 3 ? [1, 0.23, 0.23, 1] : [0.1, 0.9, 1, 1], 1);
    }
    R.draw(box, M4.trs(n.x + j(), n.y + 2.6 + j(), n.z + j(), T, 1.8, 1.8, 1.8, T * 0.7), [0.1, 0.05, 0.12, 1], 0);
    R.draw(R.meshCache.sphere, M4.trs(n.x + Math.sin(T) * 0.1, n.y + 2.8, n.z + 0.95, 0, 0.8, 0.5, 0.3), [1, 0.2, 0.2, 1], 1);
  }

  // ---------------- floating labels ----------------
  function labelsUpdate() {
    var layer = $('#labels');
    var list = G && !tour && mode !== 'title' && mode !== 'creator' ? npcs.concat(citizens) : [];
    var seen = {};
    list.forEach(function (n) {
      if (!npcVisible(n) || n.extra === 'corridor' || n.extra === 'rugby') return;   // background pupils carry no label
      var d = Math.hypot(n.x - player.x, n.z - player.z); if (d > 32) return;
      var head = n.def && n.def.object ? 3 : (n.id === 'glitch' ? 5.4 : 2.7);
      var p = R.project(n.x, n.y + head, n.z); if (!p) return;
      var L = labels[n.id]; if (!L) { L = labels[n.id] = el('div', 'lbl'); layer.appendChild(L); }
      var mark = pendingFor(n.id) ? '<i class="mk">!</i>' : (n.citizen && !G.citizens[n.id] ? '<i class="mk q">?</i>' : '');
      var name = n.citizen ? n.name : n.def.name;
      var html = mark + '<b>' + esc(name) + '</b>' + (d < 12 && n.def ? '<span>' + esc(n.def.role) + '</span>' : '');
      if (L._h !== html) { L.innerHTML = html; L._h = html; }
      L.style.transform = 'translate(-50%,-100%) translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)';
      L.style.opacity = d > 24 ? (32 - d) / 8 : 1; L.style.display = '';
      seen[n.id] = 1;
    });
    if (G && mode !== 'title' && mode !== 'creator') deptHubs.forEach(function (h, i) {
      var d = Math.hypot(h.x - player.x, h.z - player.z); if (d > 40) return;
      var p = R.project(h.x, 3.4, h.z); if (!p) return;
      var k = 'dept' + i, L = labels[k]; if (!L) { L = labels[k] = el('div', 'lbl dept'); L.innerHTML = '<b>' + esc(h.name) + '</b><span>Department</span>'; L.style.setProperty('--dc', 'rgb(' + h.col.slice(0, 3).map(function (v) { return Math.min(255, Math.round(Math.sqrt(v) * 255)); }).join(',') + ')'); layer.appendChild(L); }
      L.style.transform = 'translate(-50%,-100%) translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)';
      L.style.opacity = d > 30 ? (40 - d) / 10 : 1; L.style.display = ''; seen[k] = 1;
    });
    if (G && mode !== 'title' && mode !== 'creator') fetchItems().forEach(function (f) {
      var d = Math.hypot(f.x - player.x, f.z - player.z); if (d > 45) return; var p = R.project(f.x, f.y + 2.8, f.z); if (!p) return;
      var k = 'fetch_' + f.q, L = labels[k]; if (!L) { L = labels[k] = el('div', 'lbl'); layer.appendChild(L); }
      var html = '<i class="mk">' + f.icon + '</i><b>' + esc(f.item) + '</b>'; if (L._h !== html) { L.innerHTML = html; L._h = html; }
      L.style.transform = 'translate(-50%,-100%) translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)'; L.style.opacity = d > 35 ? (45 - d) / 10 : 1; L.style.display = ''; seen[k] = 1;
    });
    Object.keys(labels).forEach(function (k) { if (!seen[k]) labels[k].style.display = 'none'; });
    // interaction prompt
    var pr = $('#prompt');
    var vp = mode === 'play' && G ? vaultPrompt() : null;
    if (vp) { pr.innerHTML = vp; pr.hidden = false; } else if (mode === 'play' && G) { var it = interactTarget(); if (it) { pr.innerHTML = '<kbd>E</kbd> ' + (it.citizen ? 'Talk to ' + esc(it.name) : (it.def.object ? 'Use ' : 'Talk to ') + esc(it.def.name)); pr.hidden = false; } else pr.hidden = true; } else pr.hidden = true;
  }

  // ---------------- HUD ----------------
  function updateHUD() {
    if (!G) return;
    var l = level(G.xp), x0 = xpFor(l), x1 = xpFor(l + 1);
    $('#hudBits').textContent = G.bits.toLocaleString();
    $('#hudLevel').textContent = 'Lv ' + l + ' · ' + (G.title || rank(l));
    $('#hudXp').style.width = Math.min(100, (G.xp - x0) / (x1 - x0) * 100) + '%';
    $('#hudPackets').textContent = Object.keys(G.packets).length + '/' + W.packets.length;
    $('#hudGems').textContent = Object.keys(G.gems).length; $('#hudCores').textContent = Object.keys(G.cores).length + '/' + W.cores.length;
    $('#hudName').textContent = G.name || 'Cadet';
    var Q = tracked();
    if (Q) { var s = step(Q), extra = ''; if (s && s.n) extra = ' (' + Math.min(counterFor(s.kind), s.n) + '/' + s.n + ')'; $('#hudQuest').innerHTML = '<span>' + (Q.side ? 'Side quest' : esc(S.CHAPTERS[Q.ch].title)) + '</span><b>' + esc(Q.title) + '</b><em>' + esc(s ? s.hint : '') + extra + '</em>'; }
    else $('#hudQuest').innerHTML = '<span>Free roam</span><b>All quests complete!</b><em>Explore, collect packets and try the real CTF board.</em>';
  }
  function hudFrame() {
    if (!G || mode === 'title') return;
    var Q = tracked(), t = Q && targetOf(Q), arrow = $('#compass');
    if (t && mode === 'play') {
      var dx = t[0] - player.x, dz = t[2] - player.z, dist = Math.hypot(dx, dz);
      var ang = Math.atan2(dx, dz) - cam.yaw;
      arrow.hidden = false; arrow.querySelector('i').style.transform = 'rotate(' + (-ang) + 'rad)';
      arrow.querySelector('span').textContent = esc(t[3]) + ' · ' + Math.round(dist) + 'm' + (t[1] - player.y > 4 ? ' ↑' : '');
    } else arrow.hidden = true;
    drawMinimap(t);
    var tod = timeOfDay(), hh = Math.floor(tod * 24), mm = Math.floor((tod * 24 - hh) * 60 / 10) * 10, ck = $('#hudClock');
    var ctext = (hh >= 6 && hh < 20 ? '☀️ ' : '🌙 ') + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; if (ck.textContent !== ctext) ck.textContent = ctext;
    if (SET.fps) { $('#fps').hidden = false; $('#fps').textContent = fpsV + ' fps'; } else $('#fps').hidden = true;
  }
  function worldToMap(x, z, cx, cz, scale, W2, H2) { return [W2 / 2 + (x - cx) * scale, H2 / 2 + (z - cz) * scale]; }
  function drawMinimap(t) {
    var c = $('#minimap'), g = c.getContext('2d'), Wd = c.width, H = c.height, sc = 1.1;
    g.clearRect(0, 0, Wd, H);
    g.save(); g.beginPath(); g.arc(Wd / 2, H / 2, Wd / 2 - 2, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#2f7fd1'; g.fillRect(0, 0, Wd, H);
    g.translate(Wd / 2, H / 2); g.rotate(cam.yaw + Math.PI); g.translate(-Wd / 2, -H / 2);
    var cx = player.x, cz = player.z;
    function P2(x, z) { return worldToMap(x, z, cx, cz, sc, Wd, H); }
    var o = P2(0, 0);
    if (MAPIMG) { var tl = P2(-MAPEXT, MAPCZ - MAPEXT); g.drawImage(MAPIMG, tl[0], tl[1], MAPEXT * 2 * sc, MAPEXT * 2 * sc); } else { g.fillStyle = '#7cc86b'; g.beginPath(); g.arc(o[0], o[1], BC.ISLAND_R * sc, 0, 7); g.fill(); }
    if (!MAPIMG) {
    var ti = P2(BC.TOWER.x, BC.TOWER.z); g.fillStyle = '#3a3346'; g.beginPath(); g.arc(ti[0], ti[1], 24 * sc, 0, 7); g.fill();
    g.strokeStyle = '#59606e'; g.lineWidth = 5 * sc;
    BC.DISTRICTS.forEach(function (d) { if (d.id === 'plaza') return; var a = P2(0, 0), b = P2(d.x, d.z); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });

    BC.DISTRICTS.forEach(function (d) { var p = P2(d.x, d.z); g.fillStyle = d.ground; g.beginPath(); g.arc(p[0], p[1], d.r * sc, 0, 7); g.fill(); g.strokeStyle = d.accent; g.lineWidth = 2; g.stroke(); });
    } else BC.DISTRICTS.forEach(function (d) { if (true) return; var p = P2(d.x, d.z); g.fillStyle = 'rgba(60,10,25,.55)'; g.beginPath(); g.arc(p[0], p[1], (d.r + 1.5) * sc, 0, 7); g.fill(); g.strokeStyle = '#ff5252'; g.lineWidth = 2; g.stroke(); });
    W.packets.forEach(function (p) { if (G.packets[p.id]) return; var q = P2(p.x, p.z); g.fillStyle = '#39ff9e'; g.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3); });
    npcs.forEach(function (n) { if (!n.def.station) return; var q = P2(n.cx, n.cz); g.fillStyle = (G.arcade && G.arcade[n.def.station.game] && G.arcade[n.def.station.game].done) ? '#feca57' : '#48dbfb'; g.fillRect(q[0] - 3, q[1] - 3, 6, 6); });
    npcs.forEach(function (n) { if (!npcVisible(n) || !pendingFor(n.id)) return; var q = P2(n.x, n.z); g.fillStyle = '#feca57'; g.beginPath(); g.arc(q[0], q[1], 4, 0, 7); g.fill(); });
    if (t) { var q2 = P2(t[0], t[2]); g.strokeStyle = '#39ff9e'; g.lineWidth = 3; g.beginPath(); g.arc(q2[0], q2[1], 6, 0, 7); g.stroke(); }
    g.restore();
    // player arrow (always up because the map turns with the camera)
    g.save(); g.translate(Wd / 2, H / 2); g.rotate(-(player.ry - cam.yaw));
    g.fillStyle = '#fff'; g.strokeStyle = '#16213a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(Wd / 2, H / 2, Wd / 2 - 2, 0, 7); g.stroke();
    // N marker
    var na = cam.yaw + Math.PI / 2, nx = Wd / 2 + Math.cos(na) * (Wd / 2 - 12), ny = H / 2 + Math.sin(na) * (H / 2 - 12);
    g.fillStyle = '#ff6b81'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', nx, ny);
  }

  // ---------------- gallery art in the world ----------------
  function buildGalleryMesh() {
    if (!G || !G.gallery.length) { galleryMesh = null; return; }
    var B = new BC.Builder(), base = [-78 + 14 + 5.06, 0, 52 - 6], arts = G.gallery.slice(-3);
    arts.forEach(function (a, k) {
      var pal = BC.Games.paletteFor(a.depth), size = 2.2, ps = size / a.w, z0 = base[2] - 2.6 + k * 2.6, y0 = 4.6;
      B.add(P.box(), M4.trs(base[0], y0 - size / 2 + ps / 2, z0, 0, 0.12, size + 0.3, size + 0.3), hex('#2d3436'));
      for (var i = 0; i < a.w * a.h; i++) { var cI = parseInt(a.data[i], 16), cx = i % a.w, cy = Math.floor(i / a.w); B.add(P.box(), M4.trs(base[0] + 0.08, y0 - cy * ps, z0 + size / 2 - ps / 2 - cx * ps, 0, 0.04, ps, ps), hex(pal[cI] || '#fff', 0.35)); }
    });
    galleryMesh = R.upload(B);
  }

  // ---------------- panels: journal, map, menu, shop ----------------
  function openPanel(kind, html, wide) {
    var p = $('#panel'); p.dataset.kind = kind; p.className = 'panel' + (wide ? ' wide' : ''); p.innerHTML = html; p.hidden = false; $('#veil').hidden = false;
    mode = kind === 'menu' ? 'menu' : 'panel'; keys = {};
    p.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = closePanel; });
    return p;
  }
  function closePanel() { $('#panel').hidden = true; $('#veil').hidden = true; if (mode === 'menu' || mode === 'panel') mode = 'play'; updateHUD(); }

  function openJournal(tab) {
    tab = tab || 'quests';
    var tabs = [['quests', '📜 Quests'], ['stations', '🕹️ ICT Stations'], ['codex', '📘 Codex'], ['spec', '🎓 Spec map'], ['gallery', '🖼️ Gallery'], ['stats', '📊 Stats']];
    var p = openPanel('journal', '<div class="pn-head"><h2>Journal</h2><div class="pn-tabs">' + tabs.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><button class="pn-x" data-close>✕</button></div><div class="pn-body" id="jBody"></div>', true);
    p.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { openJournal(b.dataset.tab); }; });
    var B = $('#jBody');
    if (tab === 'quests') {
      var act = activeQuests(), main = act.filter(function (Q) { return Q.main; }), side = act.filter(function (Q) { return Q.side; });
      var tq = tracked();
      function qcard(Q) {
        var s = step(Q), st = qs(Q.id), extra = s && s.n ? ' <b>(' + Math.min(counterFor(s.kind), s.n) + '/' + s.n + ')</b>' : '';
        return '<div class="qc' + (tq && tq.id === Q.id ? ' tr' : '') + '"><div class="qc-t">' + esc(Q.title) + '<small>' + esc(Q.spec) + '</small></div><div class="qc-s">Step ' + (st.s + 1) + ' of ' + Q.steps.length + ': ' + esc(s.hint) + extra + '</div><button data-track="' + Q.id + '">' + (tq && tq.id === Q.id ? '📍 Tracking' : 'Track') + '</button></div>';
      }
      var doneList = Object.keys(S.Q).map(function (k) { return S.Q[k]; }).filter(function (Q) { return done(Q.id); });
      B.innerHTML = '<h3>Main story</h3>' + (main.length ? main.map(qcard).join('') : '<p class="muted">The main story is complete. You are a Cyber Guardian!</p>') +
        '<h3>Side quests</h3>' + (side.length ? side.map(qcard).join('') : '<p class="muted">No side quests right now.</p>') +
        '<h3>Completed (' + doneList.length + ')</h3><div class="qdone">' + doneList.map(function (Q) { return '<span>✅ ' + esc(Q.title) + '</span>'; }).join('') + '</div>';
      B.querySelectorAll('[data-track]').forEach(function (b) { b.onclick = function () { G.track = b.dataset.track; openJournal('quests'); }; });
    } else if (tab === 'stations') {
      var byD = {}; S.STATIONS.forEach(function (st) { (byD[st[3]] = byD[st[3]] || []).push(st); });
      B.innerHTML = '<p class="muted">Arcade cabinets around Byte City. Each teaches a different part of ICT — play them as often as you like to beat your best score. Completed: <b>' + stationsDone() + ' / ' + S.STATIONS.length + '</b></p>' + Object.keys(byD).map(function (dk) {
        var d = BC.DISTRICTS.filter(function (x) { return x.id === dk; })[0], open = true;
        return '<h3>' + esc(d.name) + (open ? '' : ' 🔒') + '</h3><div class="st-list">' + byD[dk].map(function (st) { var r = (G.arcade || {})[st[0]] || {}; return '<div class="st-i' + (r.done ? ' done' : '') + '"><b>' + (r.done ? '✅ ' : '🕹️ ') + esc(st[1]) + '</b><span>' + esc(st[2]) + '</span><em>Best ' + (r.best || 0) + ' · complete at ' + st[4] + '</em></div>'; }).join('') + '</div>';
      }).join('');
    } else if (tab === 'codex') {
      var keysC = Object.keys(S.CODEX), have = keysC.filter(function (k) { return G.codex[k]; });
      B.innerHTML = '<p class="muted">Revision notes you have unlocked: <b>' + have.length + ' / ' + keysC.length + '</b>. Complete quests to unlock more.</p><div class="codex">' + keysC.map(function (k) {
        var c = S.CODEX[k]; return G.codex[k] ? '<details class="cx"><summary><b>' + esc(c.t) + '</b><small>' + esc(c.u) + '</small></summary><p>' + esc(c.x) + '</p></details>' : '<div class="cx locked"><b>🔒 ???</b><small>' + esc(c.u) + '</small></div>';
      }).join('') + '</div>';
    } else if (tab === 'spec') {
      var rows = {}; Object.keys(S.Q).forEach(function (k) { var Q = S.Q[k]; if (!Q.main || /Finale|Epilogue|Getting/.test(Q.spec)) return; var u = Q.spec.split('·')[0].trim(); (rows[u] = rows[u] || []).push(Q); });
      B.innerHTML = '<p class="muted">How Byte City maps to the <b>CCEA GCSE Digital Technology</b> specification (Route B: Programming). Unit 5 is the controlled assessment — the Code Campus skills are its foundation.</p>' + Object.keys(rows).map(function (u) {
        return '<h3>' + esc(u) + '</h3><table class="spec"><tr><th>Topic</th><th>Quest</th><th>District</th><th></th></tr>' + rows[u].map(function (Q) { var d = BC.DISTRICTS.filter(function (x) { return x.ch === Q.ch; })[0]; return '<tr><td>' + esc(Q.spec.split('·').slice(1).join('·').trim()) + '</td><td>' + esc(Q.title) + '</td><td>' + esc(d ? d.name : '') + '</td><td>' + (done(Q.id) ? '✅' : '') + '</td></tr>'; }).join('') + '</table>';
      }).join('');
    } else if (tab === 'gallery') {
      B.innerHTML = G.gallery.length ? '<div class="gal">' + G.gallery.map(function (a, i) { return '<figure><canvas data-art="' + i + '" width="' + a.w + '" height="' + a.h + '"></canvas><figcaption>' + esc(a.title) + '<small>' + a.w + '×' + a.h + ' · ' + a.depth + '-bit · ' + (a.w * a.h * a.depth / 8) + ' bytes</small></figcaption></figure>'; }).join('') + '</div>' : '<p class="muted">No artworks yet. ' + (done('d_bitmap') ? 'Talk to Curator Hue at the Pixel Gallery to open the Pixel Studio.' : 'Help Curator Hue in the Data Docks to unlock the Pixel Studio.') + '</p>';
      B.querySelectorAll('canvas[data-art]').forEach(function (c) { var a = G.gallery[+c.dataset.art], pal = BC.Games.paletteFor(a.depth), g = c.getContext('2d'); for (var i = 0; i < a.w * a.h; i++) { g.fillStyle = pal[parseInt(a.data[i], 16)] || '#fff'; g.fillRect(i % a.w, Math.floor(i / a.w), 1, 1); } });
    } else if (tab === 'stats') {
      var l = level(G.xp), mins = Math.round(G.played / 60);
      B.innerHTML = '<div class="stats"><div><b>' + esc(G.name) + '</b><span>' + esc(G.title || rank(l)) + '</span></div><div><b>' + l + '</b><span>Level (' + G.xp + ' XP)</span></div><div><b>' + G.bits + '</b><span>Bits</span></div><div><b>' + Object.keys(G.packets).length + '/' + W.packets.length + '</b><span>Data packets</span></div><div><b>' + Object.keys(G.beacons).length + '/5</b><span>Beacons</span></div><div><b>' + Object.keys(G.citizens).length + '/' + citizens.length + '</b><span>Citizens helped</span></div><div><b>' + Object.keys(G.codex).length + '/' + Object.keys(S.CODEX).length + '</b><span>Codex notes</span></div><div><b>' + Object.keys(S.Q).filter(done).length + '/' + Object.keys(S.Q).length + '</b><span>Quests</span></div><div><b>' + ctfSolved() + '</b><span>Real CTF flags</span></div><div><b>' + mins + ' min</b><span>Time played</span></div></div>';
    }
  }

  var MAPIMG = null, MAPEXT = 680, MAPCZ = -200, mapBakedFor = -1;
  function bakeMap() {
    if (!R || !W) return;
    var size = 1400, cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    var env = R.env, save = JSON.stringify({ sun: env.sun, sunCol: env.sunCol, sky: env.sky, ground: env.ground, fog: env.fog, zenith: env.zenith, fogR: env.fogR, night: env.night, cloud: env.cloud, bloom: env.bloom, vig: env.vig, sat: env.sat });
    var shOn = R.shadowsOn, sc = R.scale;
    var ch = R.canvas.clientHeight * Math.min(window.devicePixelRatio || 1, 2); var mp = R.maxPix; R.maxPix = 9000000; if (ch > 0) R.scale = Math.min(3, Math.max(sc, 1500 / ch));
    env.sun = BC.norm([0.35, 0.9, 0.25]); env.sunCol = [1.5, 1.42, 1.3]; env.sky = [0.4, 0.45, 0.55]; env.ground = [0.2, 0.2, 0.18]; env.fog = [0.8, 0.86, 0.93]; env.zenith = [0.3, 0.5, 0.85]; env.fogR = [5000, 9000]; env.night = 0; env.vig = 0; env.sat = 1.15; env.bloom = 0.2;
    R.shadowsOn = false;
    var H = 2000, bcam = { eye: [0, H, MAPCZ + 0.6], target: [0, 0, MAPCZ], fov: 2 * Math.atan(MAPEXT / H) };
    try { R.begin(bcam, T); drawOpaque(false); R.finish(); } catch (err) { }
    var gc = R.canvas, side = Math.min(gc.width, gc.height);
    // vertical field of view covers ±MAPEXT, so a centred square of canvas height is the whole map
    cv.getContext('2d').drawImage(gc, (gc.width - gc.height) / 2, 0, gc.height, gc.height, 0, 0, size, size);
    Object.assign(env, JSON.parse(save)); R.shadowsOn = shOn; R.scale = sc; R.maxPix = mp;
    MAPIMG = cv; mapBakedFor = G ? G.unlocked : 0;
  }
  function openMap() {
    if (!MAPIMG) bakeMap();
    var p = openPanel('map', '<div class="pn-head"><h2>Map of Byte City</h2><button class="pn-x" data-close>✕</button></div><div class="pn-body map-body"><canvas id="bigmap" width="1000" height="1000"></canvas><div class="map-side"><p class="muted">Click any district to fast-travel there. Districts are safe; malware only roams the countryside between them.</p><div id="mapList"></div><p class="legend"><i style="background:#39ff9e"></i>Data packet <i style="background:#feca57"></i>Quest person <i style="background:#ffd32a"></i>Beacon <i style="background:#48dbfb"></i>Data Core / ICT station</p></div></div>', true);
    var c = $('#bigmap'), g = c.getContext('2d'), sc = c.width / (MAPEXT * 2), cx = 0, cz = MAPCZ;
    function P2(x, z) { return [c.width / 2 + (x - cx) * sc, c.height / 2 + (z - cz) * sc]; }
    g.fillStyle = '#2f7fd1'; g.fillRect(0, 0, c.width, c.height);
    if (MAPIMG) { g.drawImage(MAPIMG, 0, 0, c.width, c.height); g.fillStyle = 'rgba(10,20,40,.12)'; g.fillRect(0, 0, c.width, c.height); }
    if (!MAPIMG) {
      var o = P2(0, 0); g.fillStyle = '#7cc86b'; g.beginPath(); g.arc(o[0], o[1], BC.ISLAND_R * sc, 0, 7); g.fill();
    }
    function pill(x, y, text, col) {
      g.font = '700 19px Atkinson Hyperlegible, sans-serif'; var w = g.measureText(text).width + 32, h = 32;
      g.fillStyle = 'rgba(14,20,38,.86)'; g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2, y - h / 2, w, h, 16); else g.rect(x - w / 2, y - h / 2, w, h); g.fill();
      g.strokeStyle = col; g.lineWidth = 2; g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(x - w / 2 + 15, y, 5, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, x - w / 2 + 25, y + 1);
    }
    BC.DISTRICTS.forEach(function (d) {
      var q = P2(d.x, d.z), open = true;
      if (!open) { g.fillStyle = 'rgba(60,10,25,.55)'; g.beginPath(); g.arc(q[0], q[1], (d.r + 1.5) * sc, 0, 7); g.fill(); g.setLineDash([8, 6]); g.strokeStyle = '#ff5252'; g.lineWidth = 3; g.stroke(); g.setLineDash([]); }
      else { g.strokeStyle = d.accent; g.globalAlpha = 0.7; g.lineWidth = 3; g.beginPath(); g.arc(q[0], q[1], d.r * sc, 0, 7); g.stroke(); g.globalAlpha = 1; }
      pill(q[0], q[1] - d.r * sc * 0.55, (open ? '' : '🔒 ') + d.name, open ? d.accent : '#ff5252');
    });
    W.cores.forEach(function (cc) { var q = P2(cc.x, cc.z); g.fillStyle = G.cores[cc.id] ? 'rgba(255,255,255,.35)' : '#48dbfb'; g.beginPath(); g.moveTo(q[0], q[1] - 8); g.lineTo(q[0] + 6, q[1]); g.lineTo(q[0], q[1] + 8); g.lineTo(q[0] - 6, q[1]); g.closePath(); g.fill(); g.strokeStyle = '#0b1222'; g.lineWidth = 1.5; g.stroke(); });
    npcs.forEach(function (n) { if (!n.def.station) return; var q = P2(n.cx, n.cz), dn = G.arcade && G.arcade[n.def.station.game] && G.arcade[n.def.station.game].done; g.fillStyle = dn ? '#feca57' : '#48dbfb'; g.fillRect(q[0] - 4, q[1] - 4, 8, 8); g.strokeStyle = '#0b1222'; g.strokeRect(q[0] - 4, q[1] - 4, 8, 8); });
    W.packets.forEach(function (pk) { if (G.packets[pk.id]) return; var q = P2(pk.x, pk.z); g.fillStyle = '#39ff9e'; g.fillRect(q[0] - 2.5, q[1] - 2.5, 5, 5); });
    W.beacons.forEach(function (b) { var q = P2(b.x, b.z); g.fillStyle = G.beacons[b.id] ? '#1dd1a1' : '#ffd32a'; g.beginPath(); g.moveTo(q[0], q[1] - 7); g.lineTo(q[0] + 6, q[1] + 5); g.lineTo(q[0] - 6, q[1] + 5); g.fill(); });
    npcs.forEach(function (n) { if (!npcVisible(n) || !pendingFor(n.id)) return; var q = P2(n.x, n.z); g.fillStyle = '#feca57'; g.beginPath(); g.arc(q[0], q[1], 6, 0, 7); g.fill(); g.fillStyle = '#16213a'; g.font = 'bold 10px sans-serif'; g.fillText('!', q[0], q[1] + 4); });
    var pp = P2(player.x, player.z); g.save(); g.translate(pp[0], pp[1]); g.rotate(-player.ry + Math.PI); g.fillStyle = '#fff'; g.strokeStyle = '#16213a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 8); g.lineTo(0, 4); g.lineTo(-8, 8); g.closePath(); g.fill(); g.stroke(); g.restore();
    var list = $('#mapList'), ZLV = {};
    BC.DISTRICTS.forEach(function (d) {
      var open = true;
      var b = el('button', 'map-d' + (open ? '' : ' locked'), '<i style="background:' + d.accent + '"></i><b>' + esc(d.name) + '</b><small>' + esc(d.unit) + '</small>' + (ZLV[d.id] ? '<em class="zlv">Malware Lv ' + ZLV[d.id] + '</em>' : '<em class="zlv safe">Safe zone</em>'));
      b.disabled = !open; b.onclick = function () { travel(d); }; list.appendChild(b);
    });
    c.onclick = function (e) {
      var r = c.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * c.width, mz = (e.clientY - r.top) / r.height * c.height;
      var wx = (mx - c.width / 2) / sc + cx, wz = (mz - c.height / 2) / sc + cz, d = W.districtAt(wx, wz);
      if (d) travel(d);
    };
  }
  function travel(d) {
    var p = d.id === 'plaza' ? [0, 0, 18] : [d.x - d.x / Math.hypot(d.x, d.z) * (d.r - 4), 0, d.z - d.z / Math.hypot(d.x, d.z) * (d.r - 4)];
    player.x = p[0]; player.y = Math.max(p[1] || 0, W.groundAt(p[0], p[2])) + 0.5; player.z = p[2]; player.vx = player.vy = player.vz = 0; player.ry = Math.atan2(d.x - p[0], d.z - p[2]); cam.yaw = player.ry;
    closePanel(); flashWhite(); Audio.play('boing'); toast('✨ Fast-travelled to ' + esc(d.name));
  }

  function openMenu() {
    var p = openPanel('menu', '<div class="pn-head"><h2>Paused</h2><button class="pn-x" data-close>✕</button></div><div class="pn-body menu">' +
      '<button data-a="resume" class="big">▶ Resume</button><button data-a="save">💾 Save now</button><button data-a="look">👕 Change my look</button><button data-a="arm">🛠️ Armoury &amp; Malware-dex</button><button data-a="code">🔑 Save code (move to another PC)</button><button data-a="file">⬇️ Download save file</button><button data-a="settings">⚙️ Settings</button><button data-a="help">🎮 Controls</button><button data-a="ctf">🚩 Open the CTF board</button><button data-a="title">🏠 Save & quit to title</button></div>');
    p.querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        var a = b.dataset.a;
        if (a === 'resume') closePanel();
        if (a === 'save') { saveGame(); closePanel(); }
        if (a === 'look') { closePanel(); openCreator(false); }
        if (a === 'arm' && BC.Combat) { closePanel(); BC.Combat.armoury(); }
        if (a === 'code') { saveGame(true); var code = encodeSave(G); openPanel('menu', '<div class="pn-head"><h2>Your save code</h2><button class="pn-x" data-close>✕</button></div><div class="pn-body"><p>Copy this code and keep it somewhere safe (e.g. email it to yourself or paste it in OneNote). On another computer, choose <b>Load a save code</b> on the title screen.</p><textarea class="code" readonly>' + code + '</textarea><button id="cpy" class="big">📋 Copy code</button></div>'); $('#panel textarea').select(); $('#cpy').onclick = function () { $('#panel textarea').select(); try { navigator.clipboard.writeText(code); } catch (e) { document.execCommand('copy'); } toast('Copied!'); }; }
        if (a === 'file') { saveGame(true); var blob = new Blob([JSON.stringify(G)], { type: 'application/json' }), u = URL.createObjectURL(blob), l = el('a'); l.href = u; l.download = 'ByteCity-' + (G.name || 'cadet').replace(/[^a-z0-9]+/gi, '-') + '.json'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); toast('Save file downloaded'); }
        if (a === 'settings') openSettings();
        if (a === 'help') openPanel('menu', '<div class="pn-head"><h2>Controls</h2><button class="pn-x" data-close>✕</button></div><div class="pn-body">' + controlsHTML() + '</div>');
        if (a === 'ctf') window.open('../index.html', '_blank');
        if (a === 'title') { saveGame(true); closePanel(); titleScreen(); }
      };
    });
  }
  function controlsHTML() { return '<table class="keys"><tr><td><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / arrows</td><td>Move</td></tr><tr><td><kbd>Shift</kbd></td><td>Sprint</td></tr><tr><td><kbd>Space</kbd></td><td>Jump · press again in the air to <b>double jump</b> · hold after a double jump to <b>glide</b></td></tr><tr><td><kbd>X</kbd> (in the air)</td><td><b>Ground pound</b> — smashes data crates</td></tr><tr><td>Drag mouse · <kbd>Q</kbd> <kbd>R</kbd></td><td>Turn the camera</td></tr><tr><td>Mouse wheel</td><td>Zoom</td></tr><tr><td>Left click · <kbd>F</kbd></td><td><b>Attack</b> — locks on to the nearest malware · hold to keep firing</td></tr><tr><td><kbd>1</kbd>–<kbd>6</kbd> · <kbd>Tab</kbd></td><td>Switch weapon</td></tr><tr><td><kbd>B</kbd></td><td>Armoury &amp; Malware-dex</td></tr><tr><td><kbd>E</kbd></td><td>Talk / use</td></tr><tr><td><kbd>J</kbd></td><td>Journal (quests, codex, spec map)</td></tr><tr><td><kbd>C</kbd></td><td>Codex revision notes</td></tr><tr><td><kbd>M</kbd></td><td>Map & fast travel</td></tr><tr><td><kbd>Esc</kbd></td><td>Pause menu / close</td></tr><tr><td>Pink pads</td><td>Bounce you up high!</td></tr></table>'; }
  function openSettings() {
    var p = openPanel('menu', '<div class="pn-head"><h2>Settings</h2><button class="pn-x" data-close>✕</button></div><div class="pn-body set">' +
      '<label>Graphics quality <select id="sQ"><option value="0.6">Low — no shadows (older PCs)</option><option value="0.8">Medium — soft shadows</option><option value="1">High — sharp shadows, full resolution</option><option value="1.35">Ultra HD — supersampled, crisp 4K shadows</option></select></label>' +
      '<label>Camera sensitivity <input type="range" id="sS" min="0.3" max="2" step="0.1"></label>' +
      '<label>Malware in the countryside <select id="sM"><option value="calm">A few (recommended)</option><option value="normal">Lots — more fighting</option><option value="off">Off — explore in peace</option></select></label>' +
      '<label><input type="checkbox" id="sC"> Auto-turn camera behind me when running</label><label><input type="checkbox" id="sD"> Day &amp; night cycle (off = always afternoon)</label><label><input type="checkbox" id="sA"> Sound effects</label><label><input type="checkbox" id="sF"> Show FPS</label><button data-close class="big">Done</button></div>');
    $('#sQ').value = String(SET.quality); $('#sS').value = SET.sens; $('#sA').checked = SET.sound; $('#sD').checked = SET.cycle !== false; $('#sD').onchange = function () { SET.cycle = this.checked; saveSettings(); }; $('#sF').checked = SET.fps; $('#sM').value = SET.malware || 'calm'; $('#sM').onchange = function () { SET.malware = this.value; saveSettings(); if (BC.Combat) BC.Combat.reset(); }; $('#sC').checked = !!SET.autocam; $('#sC').onchange = function () { SET.autocam = this.checked; saveSettings(); };
    $('#sQ').onchange = function () { SET.quality = +this.value; saveSettings(); }; $('#sS').oninput = function () { SET.sens = +this.value; saveSettings(); };
    $('#sA').onchange = function () { SET.sound = this.checked; saveSettings(); }; $('#sF').onchange = function () { SET.fps = this.checked; saveSettings(); };
  }
  function itemCost(cat, o) { return o.cost || 0; }
  function owns(cat, o) { return !o.cost && !o.unlock || !!G.owned[cat + ':' + o.id]; }
  function openShop() {
    var cats = ['hat', 'eyes', 'back', 'trail'], names = { hat: 'Hats', eyes: 'Eyes', back: 'Back items', trail: 'Trails' };
    var p = openPanel('panel', '<div class="pn-head"><h2>Modz’s Mod Shop</h2><div class="shopbits">🪙 <b id="shopBits">' + G.bits + '</b> bits</div><button class="pn-x" data-close>✕</button></div><div class="pn-body shop">' + cats.map(function (c) {
      return '<h3>' + names[c] + '</h3><div class="shop-row">' + BC.Char.OPTIONS[c].filter(function (o) { return o.cost; }).map(function (o) {
        var own = owns(c, o); return '<button class="shop-i' + (own ? ' own' : '') + '" data-c="' + c + '" data-i="' + o.id + '"><b>' + esc(o.name) + '</b><span>' + (own ? '✅ Owned' : '🪙 ' + o.cost) + '</span></button>';
      }).join('') + '</div>';
    }).join('') + '<p class="muted">Some items can only be earned from quests. Change your look at the Wardrobe Mirror.</p></div>', true);
    p.querySelectorAll('.shop-i').forEach(function (b) {
      b.onclick = function () {
        var c = b.dataset.c, o = BC.Char.OPTIONS[c].filter(function (x) { return x.id === b.dataset.i; })[0];
        if (owns(c, o)) { G.look[c] = o.id; toast('Equipped ' + esc(o.name)); saveGame(true); return; }
        if (G.bits < o.cost) { Audio.play('bad'); toast('Not enough bits — collect packets and finish quests!'); return; }
        G.bits -= o.cost; G.owned[c + ':' + o.id] = 1; G.look[c] = o.id; Audio.play('coin'); toast('🛍️ Bought and equipped ' + esc(o.name)); updateHUD(); saveGame(true); openShop();
      };
    });
  }

  // ---------------- character creator ----------------
  var creatorSpin = 0, creatorFirst = false;
  function openCreator(first) {
    creatorFirst = first; mode = 'creator'; keys = {};
    var w = W.spots.wardrobe;
    if (!first) { player.x = w[0] + 0; player.z = w[2] + 0.6; player.y = 0; }
    player.ry = 0; creatorSpin = 0;
    var O = BC.Char.OPTIONS, L = G.look, c = $('#creator'); c.hidden = false; $('#hud').hidden = true;
    function row(cat, label) {
      return '<div class="cr-row"><div class="cr-l">' + label + '</div><div class="cr-opts">' + O[cat].map(function (o) {
        var own = owns(cat, o), lockTxt = o.cost ? '🪙' + o.cost : o.unlock ? '🔒 quest' : '';
        return '<button class="cr-o' + (L[cat] === o.id ? ' on' : '') + (own ? '' : ' locked') + '" data-cat="' + cat + '" data-id="' + o.id + '" title="' + (own ? '' : (o.cost ? 'Buy at the Mod Shop' : 'Earned from a quest')) + '">' + esc(o.name) + (own ? '' : '<small>' + lockTxt + '</small>') + '</button>';
      }).join('') + '</div></div>';
    }
    function irises() { return '<div class="cr-row"><div class="cr-l">Eye colour</div><div class="cr-cols">' + O.irises.map(function (cc) { return '<button class="cr-c' + (L.iris === cc ? ' on' : '') + '" data-k="iris" data-col="' + cc + '" style="background:' + cc + '"></button>'; }).join('') + '</div></div>'; }
    function colours(k, label) { return '<div class="cr-row"><div class="cr-l">' + label + '</div><div class="cr-cols">' + O.colours.map(function (cc) { return '<button class="cr-c' + (L[k] === cc ? ' on' : '') + '" data-k="' + k + '" data-col="' + cc + '" style="background:' + cc + '"></button>'; }).join('') + '<input type="color" data-k="' + k + '" value="' + L[k] + '" title="Any colour"></div></div>'; }
    c.innerHTML = '<div class="cr-head"><h2>' + (first ? 'Create your Cadet' : 'Wardrobe Mirror') + '</h2>' + (first ? '<p>Every cadet looks different. Pick a body, colours and style — you can change it any time at the Wardrobe Mirror.</p>' : '') + '</div>' +
      '<div class="cr-row"><div class="cr-l">Name</div><input id="crName" maxlength="16" placeholder="Cadet name" value="' + esc(G.name) + '"></div>' +
      row('body', 'Body') + colours('c1', 'Main colour') + row('pattern', 'Pattern') + colours('c2', 'Pattern colour') + colours('c3', 'Hair, shoes & hat colour') + row('eyes', 'Eyes') + irises() + row('hat', 'Hair & hats') + row('back', 'Back') + row('trail', 'Trail') +
      '<div class="cr-row"><div class="cr-l">Size</div><input type="range" id="crSize" min="0.8" max="1.2" step="0.05" value="' + (L.scale || 1) + '"></div>' +
      '<div class="cr-foot"><button id="crRand">🎲 Random</button><button id="crSpin">↻ Turn</button><button id="crDone" class="go">' + (first ? 'Start the adventure →' : 'Done') + '</button></div>';
    c.querySelectorAll('.cr-o').forEach(function (b) { b.onclick = function () { var cat = b.dataset.cat, o = O[cat].filter(function (x) { return x.id === b.dataset.id; })[0]; if (!owns(cat, o)) { Audio.play('bad'); toast(o.cost ? 'Buy this at Modz’s Mod Shop (east of the fountain)' : 'Earn this by completing quests!'); return; } L[cat] = o.id; Audio.play('click'); openCreator(first); }; });
    c.querySelectorAll('.cr-c').forEach(function (b) { b.onclick = function () { L[b.dataset.k] = b.dataset.col; Audio.play('click'); openCreator(first); }; });
    c.querySelectorAll('input[type=color]').forEach(function (inp) { inp.oninput = function () { L[inp.dataset.k] = inp.value; }; inp.onchange = function () { openCreator(first); }; });
    $('#crSize').oninput = function () { L.scale = +this.value; };
    $('#crName').addEventListener('keydown', function (e) { e.stopPropagation(); });
    $('#crName').oninput = function () { G.name = this.value.replace(/[<>]/g, '').slice(0, 16); };
    $('#crRand').onclick = function () {
      function pk(cat) { var l = O[cat].filter(function (o) { return owns(cat, o); }); return l[Math.floor(Math.random() * l.length)].id; }
      L.body = pk('body'); L.eyes = pk('eyes'); L.hat = pk('hat'); L.back = pk('back'); L.pattern = pk('pattern'); L.iris = UI.pick(O.irises); ['c1', 'c2', 'c3'].forEach(function (k) { L[k] = UI.pick(O.colours); }); Audio.play('boing'); openCreator(first);
    };
    $('#crSpin').onclick = function () { creatorSpin += Math.PI / 2; };
    $('#crDone').onclick = function () {
      if (!G.name.trim()) { $('#crName').focus(); toast('Give your cadet a name!'); return; }
      c.hidden = true; $('#hud').hidden = false; mode = 'play'; cam.yaw = Math.PI; player.ry = Math.PI;
      saveGame(true); updateHUD();
      if (!first) { var Q = activeQuests().filter(function (q) { var s = step(q); return s && s.kind === 'custom'; })[0]; if (Q) advance(Q); }
      else { startNewQuests(); setTimeout(function () { banner('Prologue', 'Boot Up', '#39ff9e'); }, 300); setTimeout(showControlsHint, 900); }
    };
  }
  function showControlsHint() { var h = $('#hint'); if (document.body.classList.contains('touch')) { h.innerHTML = '<b>Welcome, ' + esc(G.name) + '!</b> Left stick to move · drag to look · ⤒ jump (twice to double jump) · E talk · ⚔️ attack · 🗡️ switch weapon. Tap the green arrow to see your quest. <button>Got it</button>'; h.hidden = false; h.querySelector('button').onclick = function () { h.hidden = true; }; setTimeout(function () { h.hidden = true; }, 12000); return; } h.innerHTML = '<b>Welcome, ' + esc(G.name) + '!</b> Walk with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>, drag the mouse to look, <kbd>Space</kbd> to jump (twice to double jump, hold to glide), <kbd>X</kbd> in the air to ground-pound, <kbd>E</kbd> to talk, <b>left click</b> to attack malware (<kbd>1</kbd>–<kbd>6</kbd> switch weapon, <kbd>B</kbd> Armoury). Follow the green arrow at the top to Mr B. <button>Got it</button>'; h.hidden = false; h.querySelector('button').onclick = function () { h.hidden = true; }; setTimeout(function () { h.hidden = true; }, 15000); }

  // ---------------- title screen ----------------
  function titleScreen() {
    mode = 'title'; G = null; $('#hud').hidden = true; $('#creator').hidden = true; $('#dlg').hidden = true;
    Object.keys(labels).forEach(function (k) { labels[k].style.display = 'none'; });
    var t = $('#title'); t.hidden = false;
    var slots = [1, 2, 3].map(function (n) {
      var d = loadSlot(n);
      if (!d) return '<div class="slot empty"><div><b>Slot ' + n + '</b><span>Empty</span></div><button data-new="' + n + '" class="go">＋ New game</button></div>';
      var qd = Object.keys(d.q || {}).filter(function (k) { return d.q[k].done && S.Q[k] && S.Q[k].main; }).length, total = Object.keys(S.Q).filter(function (k) { return S.Q[k].main; }).length;
      return '<div class="slot"><div><b>' + esc(d.name || 'Cadet') + '</b><span>Lv ' + level(d.xp) + ' · ' + Math.round(qd / total * 100) + '% story · ' + Object.keys(d.packets || {}).length + ' packets · ' + Math.round((d.played || 0) / 60) + ' min</span></div><button data-play="' + n + '" class="go">▶ Continue</button><button data-del="' + n + '" class="del" title="Delete">🗑</button></div>';
    }).join('');
    t.innerHTML = '<div class="t-in"><div class="t-logo"><span class="t-small">Mr B’s CTF presents</span><h1>BYTE CITY</h1><span class="t-sub">The Glitch Protocol</span></div><p class="t-tag">An open-world adventure through the CCEA GCSE Digital Technology course. Explore the city, meet its people, and stop the Glitch.</p><div class="slots">' + slots + '</div><div class="t-row"><button id="tLoad">🔑 Load a save code</button><button id="tFile">📂 Load a save file</button><button id="tHelp">🎮 Controls</button><a href="../index.html">← Back to the CTF site</a></div><input type="file" id="tFileIn" accept=".json" hidden></div>';
    t.querySelectorAll('[data-new]').forEach(function (b) { b.onclick = function () { startGame(+b.dataset.new, null); }; });
    t.querySelectorAll('[data-play]').forEach(function (b) { b.onclick = function () { startGame(+b.dataset.play, loadSlot(+b.dataset.play)); }; });
    t.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { if (confirm('Delete the save in slot ' + b.dataset.del + '? This cannot be undone.')) { localStorage.removeItem(SAVE_PREFIX + b.dataset.del); titleScreen(); } }; });
    function freeSlot() { for (var n = 1; n <= 3; n++) if (!loadSlot(n)) return n; return 0; }
    function importData(d) {
      if (!d) { alert('That save isn’t valid. Check you copied the whole code.'); return; }
      var n = freeSlot(); if (!n) { n = +prompt('All slots are full. Which slot (1, 2 or 3) should this save replace?', '3'); if (!(n >= 1 && n <= 3)) return; }
      d.slot = n; localStorage.setItem(SAVE_PREFIX + n, JSON.stringify(d)); startGame(n, d);
    }
    $('#tLoad').onclick = function () { var c = prompt('Paste your Byte City save code:'); if (c) importData(decodeSave(c)); };
    $('#tFile').onclick = function () { $('#tFileIn').click(); };
    $('#tFileIn').onchange = function () { var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { var d = JSON.parse(r.result); importData(d && d.v ? d : null); } catch (e) { importData(null); } }; r.readAsText(f); };
    $('#tHelp').onclick = function () { alert('Move: WASD / arrows · Sprint: Shift · Jump: Space (twice = double jump, hold = glide) · Ground pound: X in the air · Camera: drag mouse, Q/R, wheel · Talk: E · Journal: J · Codex: C · Map: M · Pause: Esc'); };
  }
  function startGame(n, data) {
    Audio.unlock();
    slot = n; var fresh = !data; G = data || freshState(n);
    if (fresh && W.spots.gate) {   // a new cadet arrives at the Portora Gates on Lough Shore Road and walks up the hill
      var gp = W.spots.gate, up = W.spots.academy || [0, 0, 0]; G.pos = [gp[0], W.groundAt(gp[0], gp[2]) + 0.3, gp[2]]; G.ry = Math.atan2(up[0] - gp[0], up[2] - gp[2]);
    }
    // fill any missing fields from older saves
    var base = freshState(n); Object.keys(base).forEach(function (k) { if (G[k] === undefined) G[k] = base[k]; }); G.look = Object.assign(BC.Char.defaultLook(), G.look);
    $('#title').hidden = true;
    if (BC.Combat) BC.Combat.reset();
    player.x = G.pos[0]; player.y = G.pos[1]; player.z = G.pos[2]; player.ry = G.ry; player.vx = player.vy = player.vz = 0; player.safe = G.pos.slice();
    cam.yaw = player.ry; cam.cur = undefined; cam.fy = undefined; curDistrict = '';
    if (G.flags.pixel) { pix.x = player.x; pix.y = player.y + 3; pix.z = player.z; }
    buildGalleryMesh();
    if (fresh) { G.name = ''; G.flags.seen_plaza = 1; playCine(introShots(), function () { openCreator(true); }); }
    else { $('#hud').hidden = false; mode = 'play'; startNewQuests(); updateHUD(); toast('Welcome back, ' + esc(G.name) + '!'); }
    saveGame(true);
  }

  // ---------------- loop ----------------
  var saveT = 0, lowT = 0, frozen = 0;
  function frame(now) {
    if (now - last < 15.5) { requestAnimationFrame(frame); return; }   // cap at ~60 fps on 120/144/240 Hz screens
    var dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    fpsN++; fpsT += dt; if (fpsT > 0.5) { fpsV = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
    if (mode === 'creator') creatorSpin += dt * 0.3;
    if (mode === 'cine') cineStep(dt);
    if (mode !== 'title') update(dt);
    Life.update(dt);
    FX.update(dt);
    if (G && mode !== 'title' && SET.cycle !== false) G.tod = (G.tod + dt / DAY_SECONDS) % 1;
    updateCamera(dt);
    var covered = mode === 'game' || mode === 'panel' || mode === 'menu';
    if (!covered || frozen < 2) render();   // one or two frames to settle, then the city is paused behind the window
    frozen = covered ? frozen + 1 : 0;
    hudFrame();
    if (G && mode === 'play' && (!MAPIMG || mapBakedFor < 0) && T > 1) { bakeMap(); render(); }
    if (G && mode !== 'title') { saveT += dt; if (saveT > 20) { saveT = 0; saveGame(true); } }
    // if the frame rate stays low for 6 seconds of play, step the graphics down once (never back up mid-game, so no stutter from switching)
    if (mode === 'play' && SET.quality > 0.6) { if (fpsV > 0 && fpsV < 38) lowT += dt; else lowT = Math.max(0, lowT - dt * 0.5); if (lowT > 6) { lowT = 0; SET.quality = SET.quality > 1 ? 1 : SET.quality >= 1 ? 0.8 : 0.6; saveSettings(); toast('⚡ Switched to smoother graphics for this computer. (Change in Settings.)'); } }
    requestAnimationFrame(frame);
  }

  BC.Game = { boot: boot, unlocked: function () { return G ? G.unlocked : 0; }, debug: function () { return { G: G, player: player, W: W, mode: mode, cam: cam, complete: completeQuest, advance: advance, tracked: tracked, step: step, interact: interact, npc: npcById, target: targetOf, citizens: citizens, save: saveGame, vaults: vaults, startEvent: startEvent, EV: EV, cine: function () { return cine; }, endCine: endCine, SET: SET, apply: applyQuality, tour: setTour }; } };
  window.addEventListener('DOMContentLoaded', boot);
})();
