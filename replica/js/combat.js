/* The Glitch Protocol (replica) — combat, from Byte City's: malware enemies, cyber-defence weapons, health bars, Malware-dex.
   In the replica the malware roams the school's grounds - the fields, lawns, woods and shore round the building - never inside
   it: the school, the teachers and the pupils are safe zones. Tougher malware lives further from the school.
   Every enemy is a real type of malware and every weapon is a real defence, so pupils learn
   CCEA Unit 1 cyber-security vocabulary while they fight. */
(function () {
  'use strict';
  var BC = window.BC = window.BC || {};

  // ---------------- data ----------------
  var TYPES = {
    virus: { name: 'Virus', hp: 40, dmg: 8, spd: 4.2, range: 1.9, cd: 1.1, xp: 10, size: 1, col: '#2ecc71', col2: '#ff3b3b', fly: 0,
      fact: 'A virus attaches itself to a host file or program. It only spreads when someone runs that file, e.g. opening an infected email attachment. SPECIAL: its bite infects you - you keep losing health for a few seconds. A security patch cures it.' },
    worm: { name: 'Worm', hp: 14, dmg: 4, spd: 6.4, range: 1.7, cd: 0.9, xp: 9, size: 0.85, col: '#8fe04a', col2: '#2b8c66', fly: 0, group: 2,
      fact: 'A worm is standalone malware that copies itself across a network on its own, with no host file and no user action. It can eat up bandwidth very quickly. SPECIAL: weak, but it copies itself every few seconds - and every time it bites you. Stamp them out fast.' },
    trojan: { name: 'Trojan', hp: 80, dmg: 14, spd: 3.7, range: 2.2, cd: 1.4, xp: 18, size: 1.2, col: '#c0392b', col2: '#feca57', fly: 0,
      fact: 'A Trojan horse pretends to be something useful or fun, like a free game, so you install it yourself. It then opens a backdoor to your computer. SPECIAL: disguised as a free gift; get close and it bursts open and lets out the viruses hidden inside.' },
    spyware: { name: 'Spyware', hp: 35, dmg: 7, spd: 5, range: 12, cd: 1.6, xp: 14, size: 0.9, col: '#222f3e', col2: '#48dbfb', fly: 3, ranged: 1,
      fact: 'Spyware secretly monitors you. Keyloggers record every key you press to steal usernames, passwords and bank details. SPECIAL: when it spots you it tells all the malware nearby where you are, and every hit steals your bits - then it runs off with them.' },
    adware: { name: 'Adware', hp: 30, dmg: 5, spd: 4.5, range: 11, cd: 1.8, xp: 10, size: 1, col: '#ff9ff3', col2: '#feca57', fly: 2, ranged: 1,
      fact: 'Adware floods you with unwanted pop-up adverts. Some adverts link to fake websites, so never click on them. Close them with the ✕ instead. SPECIAL: fires volleys of pop-ups; every one that lands opens an advert on your screen until you close it.' },
    ransomware: { name: 'Ransomware', hp: 220, dmg: 22, spd: 3.1, range: 2.8, cd: 2.0, xp: 45, size: 1.8, col: '#6d1b2a', col2: '#feca57', fly: 0, brute: 1,
      fact: 'Ransomware encrypts your files and demands payment for the key. The defence is regular, off-site backups. Paying does not guarantee you will get your files back. SPECIAL: every hit encrypts the weapon in your hand - switch to another until it unlocks.' },
    rootkit: { name: 'Rootkit', hp: 60, dmg: 12, spd: 5.2, range: 2, cd: 1.2, xp: 24, size: 1, col: '#5f27cd', col2: '#00d2d3', fly: 0, stealth: 1,
      fact: 'A rootkit hides deep in the operating system so antivirus software struggles to find it. It gives an attacker admin-level (root) control. SPECIAL: invisible until you are close, and it cloaks the malware round it too.' },
    botnet: { name: 'Botnet C&C', hp: 150, dmg: 9, spd: 0, range: 15, cd: 2.2, xp: 40, size: 1.5, col: '#576574', col2: '#ff3b3b', fly: 0, ranged: 1, node: 1,
      fact: 'A botnet is a network of infected “zombie” computers (bots) controlled by a command-and-control (C&C) server. It is often used for DDoS attacks. Take out the server and the bots stop.' },
    bot: { name: 'Zombie Bot', hp: 12, dmg: 4, spd: 7.5, range: 1.5, cd: 0.8, xp: 3, size: 0.5, col: '#8395a7', col2: '#ff3b3b', fly: 2.2, minion: 1,
      fact: 'Each bot is an ordinary infected computer, and its owner usually has no idea. Anti-malware software and updates stop your PC becoming one.' },
    megaware: { name: 'MEGAWARE Overlord', hp: 1500, dmg: 30, spd: 3.4, range: 4, cd: 1.6, xp: 500, size: 3, col: '#1e1e2e', col2: '#ff3b3b', fly: 0, brute: 1, boss: 1,
      fact: 'Real attacks often chain malware together: phishing delivers a Trojan, which installs ransomware, which spreads like a worm. Layered defences (firewall, antivirus, updates, backups and training) stop the chain.' }
  };
  var WEAPONS = [
    { id: 'sword', name: 'Debug Blade', icon: '🗡️', kind: 'melee', dmg: 15, cd: 0.36, range: 3.1, cost: 0, col: '#48dbfb',
      learn: 'Debugging means finding and fixing errors in code. A quick slash close up.' },
    { id: 'blaster', name: 'Packet Blaster', icon: '🔫', kind: 'shot', dmg: 9, cd: 0.22, range: 32, cost: 0, col: '#39ff9e',
      learn: 'Data travels as packets. Fire them fast at range. Hold to auto-fire.' },
    { id: 'scanner', name: 'Antivirus Scanner', icon: '🛡️', kind: 'beam', dmg: 34, cd: 0, range: 18, cost: 400, col: '#00d2d3',
      learn: 'Antivirus software scans files and compares them with signatures of known malware. The beam also reveals hidden rootkits.' },
    { id: 'launcher', name: 'Firewall Launcher', icon: '🔥', kind: 'lob', dmg: 42, cd: 1.0, range: 26, cost: 900, col: '#ff9f43',
      learn: 'A firewall checks incoming and outgoing traffic against rules and blocks anything suspicious. It deals splash damage.' },
    { id: 'hammer', name: 'Quarantine Hammer', icon: '🔨', kind: 'slam', dmg: 58, cd: 1.35, range: 4.6, cost: 1600, col: '#feca57',
      learn: 'Antivirus software quarantines infected files by isolating them so they can’t run. The slam stuns everything nearby.' },
    { id: 'cannon', name: 'Encryption Cannon', icon: '🔐', kind: 'pierce', dmg: 95, cd: 1.6, range: 40, cost: 2600, col: '#ff4dd2',
      learn: 'Encryption scrambles data with a key so stolen data is useless. The shot pierces through every enemy in a line.' }
  ];
  var WBY = {}; WEAPONS.forEach(function (w, i) { w.slot = i + 1; WBY[w.id] = w; });
  // Malware only roams the open countryside between the districts. Every district, teacher, citizen and
  // ICT station is a safe zone. Tougher malware lives further from the Academy.
  var WEDGES = [
    { a: -0.49, name: 'Castle Lane Meadows', off: 0 }, { a: 0.52, name: 'South Lawns', off: 1 }, { a: 1.55, name: 'Lough Shore Woods', off: 3 },
    { a: 2.6, name: 'Astro Fields', off: 4 }, { a: -2.6, name: 'Castle Shore', off: 5 }, { a: -1.53, name: 'Eisenhower Fields', off: 2 }
  ];
  // (v181) what the malware says when you are near - each kind in character, now and then, in a speech bubble
  var QUIPS = {
    virus: ['Achoo! Sorry. Not sorry.', 'Open me! I’m a birthday card!', 'I’m going viral!', '*cough* *cough* .exe', 'Your antivirus expired in 2019. I checked.', 'I’m not a virus. I’m an unscheduled feature.'],
    worm: ['Copy, paste, repeat!', 'Met my brothers? And THEIR brothers?', 'No attachments needed!', 'Wiggle wiggle, bandwidth!', 'Ctrl+C. Ctrl+V. That’s it. That’s the whole plan.'],
    trojan: ['Totally not a horse.', 'FREE GAME! Definitely safe!', 'Neigh-ver trust free stuff.', 'I’m a present! Let me in!'],
    spyware: ['I saw that.', 'Nice password. “password123”? Classic.', 'Just taking a few notes…', 'Smile! You’re on keylogger.', 'You have 47 tabs open. Bold.', 'I’ve read your search history. I have questions.'],
    adware: ['FREE HOVERBOARD!!!', 'Download more RAM!', 'You are the 1,000,000th visitor!', 'Hot new ringtones near you!', 'Click here! No, HERE!', 'Your PC is SLOW! Buy me!', 'Congratulations! You won… an advert!'],
    ransomware: ['Pay 3 merit points or the homework gets it!', 'Your files are mine now!', 'No backups? Ha!', 'Cash, cards or Year 7 homework.', 'Your files are encrypted. Your coursework was already a mess, to be fair.'],
    rootkit: ['You can’t see me…', 'I’m basically admin now.', 'Shhh. I live here now.', 'Root access? Don’t mind if I do.', 'I’ve been here since the last update. Nobody reads the changelog.'],
    botnet: ['Zombies, assemble!', 'DDoS o’clock!', 'All bots to the canteen!'],
    bot: ['Braaains… I mean, bandwidth.', 'Must… send… spam…', 'beep boop (evil)'],
    megaware: ['I AM ALL THE MALWARE!', 'Have you tried turning ME off and on again? Don’t.', 'Resistance is futile. And unpatched.']
  };
  function typesFor(l) { return l <= 4 ? ['virus', 'adware', 'worm'] : l <= 8 ? ['worm', 'trojan', 'spyware', 'virus'] : l <= 12 ? ['trojan', 'spyware', 'botnet', 'rootkit'] : ['ransomware', 'rootkit', 'botnet', 'spyware']; }
  var A = null;   // API from game.js
  var enemies = [], shots = [], floaters = [], pops = [];
  var atk = { cd: 0, held: false, swing: 0, dir: [0, 1], target: null, beam: null, lock: 0, regenT: 0, inv: 0, dead: 0, hurt: 0 };
  var bossOn = null;
  var cv = null, cx2 = null, hpEl = null, hpT = null, bar = null;
  var uid = 0;

  function G() { return A.G(); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(l) { return l[Math.floor(Math.random() * l.length)]; }
  var HXC = {}; function hx(h) { return HXC[h] || (HXC[h] = BC.hex(h)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function plv() { return A.level(); }
  function maxHp() { return 100 + 12 * (plv() - 1); }
  function wlv(id) { var g = G(); return (g.wlv && g.wlv[id]) || 1; }
  function wdmg(w) { return w.dmg * (1 + 0.25 * (wlv(w.id) - 1)) * (1 + 0.04 * (plv() - 1)); }
  function ensure() {
    var g = G(); if (!g) return;
    if (!g.weapons) g.weapons = { sword: 1, blaster: 1 };
    if (!g.wlv) g.wlv = {};
    if (!g.wpn || !g.weapons[g.wpn]) g.wpn = 'sword';
    if (!g.dex) g.dex = {};
    if (g.hp === undefined || g.hp > maxHp()) g.hp = maxHp();
    if (g.hp <= 0) g.hp = maxHp();
  }

  // ---------------- spawning ----------------
  var SAFE_NPC = 22;
  function inTown(x, z, m) { return A.W.inside(x, z, m || 0); }   // (in or beside a building: safe)
  function nearPeople(x, z, r) { var ps = A.people(); for (var i = 0; i < ps.length; i++) if (Math.abs(ps[i].x - x) < r && Math.abs(ps[i].z - z) < r && Math.hypot(ps[i].x - x, ps[i].z - z) < r) return true; return false; }
  function wet(x, z, m) { return A.W.inLough(x, z) || A.W.waterDist(x, z) < (m || 1.5); }   // (no malware in the river or the lough)
  function onRoad(x, z, m) { return A.W.nearRoad ? A.W.nearRoad(x, z, m) : false; }
  function freeSpot(x, z, r) {
    if (A.W.inLough(x, z) || A.W.waterDist(x, z) < 8 || inTown(x, z, 12) || nearPeople(x, z, SAFE_NPC + 4)) return false;
    var cs = A.W.near(x, z);
    for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1 && c.top > 0.6) return false; }
    return true;
  }
  function zonePoint(zone) {
    for (var k = 0; k < 40; k++) {
      var x, z;
      var a2 = rnd(0, 6.283), r2 = zone.r1 * Math.sqrt(Math.random()); x = zone.cx + Math.sin(a2) * r2; z = zone.cz + Math.cos(a2) * r2;
      if (freeSpot(x, z, 1.2)) return [x, z];
    }
    return null;
  }
  function make(type, lvl, x, z, zone) {
    var t = TYPES[type], m = 1 + 0.3 * (lvl - 1);
    var e = { id: ++uid, type: type, t: t, lvl: lvl, x: x, y: A.W.groundAt(x, z), z: z, hx: x, hz: z, vy: 0, vx: 0, vz: 0, ry: Math.random() * 6.28, onGround: true,
      hp: t.hp * m, max: t.hp * m, dmg: t.dmg * (1 + 0.18 * (lvl - 1)), cd: rnd(0.5, 1.5), state: 'idle', wind: 0, flash: 0, stun: 0, alive: true, zone: zone,
      seed: Math.random() * 100, wander: [x, z], wanderT: 0, seen: false, hidden: !!t.stealth, reveal: 0, disguised: type === 'trojan', trail: [] };
    if (t.fly) e.y = A.W.groundAt(x, z) + t.fly;
    enemies.push(e); return e;
  }
  // (v195) the worm's special: it copies itself - every few seconds while it is after you, and whenever it bites - up to a limit
  function copyWorm(e) {
    var near = 0, all = 0; enemies.forEach(function (o) { if (!o.alive || o.type !== 'worm') return; all++; if (Math.hypot(o.x - e.x, o.z - e.z) < 30) near++; });
    if (near >= 9 || all >= 32) return null;
    var a = Math.random() * 6.283, c = make('worm', e.lvl, e.x + Math.cos(a) * 1.2, e.z + Math.sin(a) * 1.2, e.zone); c.copy = true; c.state = 'chase'; c.vx = Math.cos(a) * 4; c.vz = Math.sin(a) * 4;
    floater(e.x, e.y + 1.5, e.z, 'Ctrl+C Ctrl+V!', '#8fe04a', 0.9); A.Audio.play('click');
    for (var i = 0; i < 12; i++) { var b = Math.random() * 6.283, v = rnd(1.5, 4); A.FX.spawn({ x: e.x, y: e.y + 0.5, z: e.z, vx: Math.cos(b) * v, vy: rnd(1, 4), vz: Math.sin(b) * v, g: 8, life: rnd(0.3, 0.6), size: rnd(0.12, 0.25), a: 0.9, col: [0.55, 0.9, 0.3], glow: 1, drag: 2 }); }
    if (!atk.wormTold) { atk.wormTold = 1; A.toast('🪱 The worm <b>copied itself</b>! Worms spread on their own across a network. Delete them before they multiply.'); }
    return c;
  }
  function spawnIn(zone, type) {
    var p = zonePoint(zone); if (!p) return;
    var lvl = zone.lvl + Math.floor(Math.random() * 3) - 1; lvl = Math.max(1, lvl);
    if (type === 'botnet') {
      var node = make('botnet', lvl, p[0], p[1], zone); node.bots = [];
      for (var i = 0; i < 5; i++) { var b = make('bot', lvl, p[0] + Math.cos(i) * 3, p[1] + Math.sin(i) * 3, zone); b.node = node; b.orb = i / 5 * 6.283; node.bots.push(b); }
    } else if (type === 'worm') {
      for (var j = 0; j < (TYPES.worm.group || 1); j++) make('worm', lvl, p[0] + rnd(-2, 2), p[1] + rnd(-2, 2), zone);
    } else make(type, lvl, p[0], p[1], zone);
  }
  var zones = [];
  function setup() {
    enemies = []; zones = [];
    var lvlMode = A.malware(); if (lvlMode === 'off') return;
    var g0 = G() || {}; g0.cleared = g0.cleared || {}; g0.zkills = g0.zkills || {};
    // (each area holds a fixed nest of malware - more on Normal, more in the big areas and the tougher ones. What you delete stays
    //  deleted (counted in your save); delete it all and the area is cleared for good - nothing comes back)
    (A.W.zones || []).forEach(function (w) { var n = (lvlMode === 'normal' ? 7 : 4) + (w.big ? 3 : 0) + Math.floor(w.lvl / 4);
      zones.push({ id: w.name, name: w.name, cx: w.x, cz: w.z, r0: 0, r1: w.r, lvl: w.lvl, types: typesFor(w.lvl), n: n, boss: w.boss }); });
    zones.forEach(function (z) {
      if (g0.cleared[z.id]) { z.secured = 1; z.cleared = true; return; }
      var left = Math.max(0, z.n - (g0.zkills[z.id] || 0));
      for (var i = 0; i < left; i++) spawnIn(z, z.types[i % z.types.length]);
      if (z.boss && !g0.bossDown) { var bp = zonePoint(z); if (bp) make('megaware', 22, bp[0], bp[1], z); }
      if (zoneAlive(z) === 0) { z.secured = 1; z.cleared = true; g0.cleared[z.id] = true; } });
    // what the malware is there for: each zone's piece of the school's outdoor network - a Wi-Fi mast, a CCTV camera, a weather
    //  station... - that it is attacking. While malware is loose in the zone the node's integrity drains; at nothing it is infected,
    //  and every infected node feeds THE GLITCH (more of its shield to break in the final battle). Clear the zone to restore it.
    var NK = [['📡', 'Wi-Fi mast'], ['📷', 'CCTV camera'], ['🌦️', 'weather station'], ['💡', 'floodlight controller'], ['🔆', 'solar inverter'], ['🚧', 'gate controller'], ['📶', 'network cabinet']];
    zones.forEach(function (z, i) { var q = null; for (var k = 0; k < 20 && !q; k++) { var pq = zonePoint({ cx: z.cx, cz: z.cz, r0: 0, r1: Math.min(6, z.r1) }); if (pq) q = pq; }
      if (!q) q = [z.cx, z.cz]; var nk = NK[i % NK.length], saved = g0.nodes && g0.nodes[z.id];
      z.node = { x: q[0], z: q[1], y: A.W.groundAt(q[0], q[1]), icon: nk[0], kind: nk[1], hp: z.cleared ? 100 : saved != null ? saved : 100, inf: !z.cleared && saved === 0, warned: false }; });
  }
  function infected() { return zones.filter(function (z) { return z.node && z.node.inf; }).length; }
  function zoneAlive(z) { return enemies.filter(function (e) { return e.zone === z && e.alive && !e.t.minion; }).length; }

  // ---------------- player attacks ----------------
  function camFwd() { var c = A.cam, dx = c.target[0] - c.eye[0], dz = c.target[2] - c.eye[2], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; }
  function visible(e) { return e.alive && !(e.hidden && e.reveal <= 0); }
  function chooseTarget(range) {
    var p = A.player, f = camFwd(), best = null, bs = 1e9;
    enemies.forEach(function (e) {
      if (!visible(e)) return;
      var dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d > range || d < 0.01) return;
      var dot = (dx * f[0] + dz * f[1]) / d; if (dot < 0.35 && d > 3.5) return;
      var s = d * (1.6 - dot); if (s < bs) { bs = s; best = e; }
    });
    return best;
  }
  function aimDir(w) {
    var p = A.player, tg = chooseTarget(Math.min(w.range + 2, 34)); atk.target = tg;
    var d;
    if (tg) { var dx = tg.x - p.x, dz = tg.z - p.z, l = Math.hypot(dx, dz) || 1; d = [dx / l, dz / l]; }
    else d = camFwd();
    atk.dir = d; p.ry = Math.atan2(d[0], d[1]);
    return tg;
  }
  function hurtEnemy(e, dmg, kx, kz, why) {
    if (!e.alive) return;
    if (e.t.minion && e.node && e.node.alive) { if (Math.random() < 0.3) floater(e.x, e.y + 1.4, e.z, 'C&C shield!', '#ff6b6b', 0.8); A.Audio.play('click'); return; }
    if (e.hidden && e.reveal <= 0) dmg *= 0.5;
    var crit = Math.random() < 0.12; if (crit) dmg *= 1.8;
    dmg = Math.round(dmg);
    e.hp -= dmg; e.flash = 0.12; e.seen = true; if (e.state === 'idle' || e.state === 'return') e.state = 'chase';
    if (e.disguised) e.disguised = false;
    if (kx !== undefined && !e.t.boss && !e.t.node) { e.vx += kx * (e.t.brute ? 1.5 : 3.5); e.vz += kz * (e.t.brute ? 1.5 : 3.5); }
    floater(e.x + rnd(-0.4, 0.4), e.y + 1.5 * e.t.size + 0.6, e.z, (crit ? '💥 ' : '') + dmg, crit ? '#feca57' : '#ffffff', crit ? 1.3 : 1);
    A.Audio.play('hit');
    if (e.hp <= 0) kill(e);
  }
  function kill(e) {
    e.alive = false; e.deadT = 0; var g = G();
    var xp = Math.round(e.t.xp * (0.6 + e.lvl * 0.35)), bits = Math.round((e.t.minion ? 1 : 3) * e.lvl * 0.8 + rnd(0, 4));
    if (e.copy) { xp = Math.max(1, Math.round(xp * 0.3)); bits = 0; }   // (a worm's copies or a Trojan's payload: little reward, no farming)
    if (e.t.boss) bits = 400;
    g.xp += xp; g.bits += bits; g.kills = (g.kills || 0) + 1;
    var first = !g.dex[e.type]; g.dex[e.type] = (g.dex[e.type] || 0) + 1;
    floater(e.x, e.y + 2.2, e.z, '+' + xp + ' XP  +' + bits + ' 🪙', '#39ff9e', 1.1);
    if (BC.wisecrack && !e.copy && Math.random() < 0.14) { var KQ = { virus: ['Quarantined. It can think about what it did.'], worm: ['One down. Several thousand copies to go. Probably.'], trojan: ['Never accept gifts from horses.'],
        spyware: ['Stop watching me. Oh. You have.'], adware: ['Ad blocked. Best feeling in the world.', 'Skipped. Didn’t even have to wait five seconds.'], ransomware: ['Your files are mine now. That’s how that works, right?'],
        rootkit: ['Found it. It was hiding in plain sight. Like my homework.'], botnet: ['Botnet down. Somewhere a server farm sighs with relief.'] }, kq = KQ[e.type] || ['Deleted. Not even the recycle bin.', 'Malware removed. No restart required.'];
      BC.wisecrack(kq[Math.floor(Math.random() * kq.length)]); }
    var c = hx(e.t.col), c2 = hx(e.t.col2);
    for (var i = 0; i < (e.t.boss ? 120 : 26); i++) { var a = Math.random() * 6.28, v = rnd(2, 9); A.FX.spawn({ x: e.x, y: e.y + 0.8 * e.t.size, z: e.z, vx: Math.cos(a) * v, vy: rnd(2, 9), vz: Math.sin(a) * v, g: 14, life: rnd(0.5, 1.1), size: rnd(0.08, 0.2) * e.t.size, grow: -0.5, a: 1, col: i % 3 ? c : c2, glow: 1, drag: 1 }); }
    A.burst(e.x, e.y + 1, e.z, e.t.boss ? 120 : 18);
    A.Audio.play(e.t.boss ? 'quest' : 'coin');
    if (Math.random() < (e.t.minion ? 0.05 : 0.28)) pops.push({ x: e.x, y: A.W.groundAt(e.x, e.z) + 0.6, z: e.z, kind: 'patch', t: 0 });
    if (e.t.node && e.bots) e.bots.forEach(function (b) { if (b.alive) { b.node = null; kill(b); } });
    // (what the malware is there for: every zone is a part of the grounds it is infecting - delete it all and the zone is cleared
    //  for good: a reward, its network node restored, and no malware ever comes back to it)
    var zn = e.zone; if (zn && !e.t.minion) { g.zkills = g.zkills || {}; if (!e.t.boss) g.zkills[zn.id] = (g.zkills[zn.id] || 0) + 1; }
    if (e.t.boss) g.bossDown = true;
    if (zn && !e.t.minion && !zn.cleared && zoneAlive(zn) === 0) {
      zn.secured = 1; zn.cleared = true; g.cleared = g.cleared || {}; g.cleared[zn.id] = true; var zx = 30 * zn.lvl, zb = 15 * zn.lvl; g.xp += zx; g.bits += zb;
      var wasInf = zn.node && zn.node.inf; if (zn.node) { zn.node.hp = 100; zn.node.inf = false; zn.node.warned = false; g.nodes = g.nodes || {}; g.nodes[zn.id] = 100; }
      var DRY = ['Patch applied. No restart required. For once.', 'Malware removed. Somebody will still blame the Wi-Fi.', 'Threat neutralised. Logged. Filed. Ignored by management.', 'All clear. Please do not click anything for the next five minutes.', 'Cleaned up. It was the printer driver all along. It is always the printer driver.'];
      if (BC.Music) BC.Music.sting();
      A.banner('🛡️ ' + zn.name + ' cleared', (zn.node ? 'Its ' + zn.node.kind + ' is ' + (wasInf ? 'cleaned and back online' : 'safe') + ' - THE GLITCH has lost its hold here for good' : 'Every piece of malware deleted') + '<small>' + DRY[Math.floor(Math.random() * DRY.length)] + '</small><small>+' + zx + ' XP · +' + zb + ' bits</small>', '#39ff9e');
      if (A.cleared) A.cleared(zn); }
    // (spyware that stole your bits gives them back)
    if (e.loot) { g.bits += e.loot; floater(e.x, e.y + 2.8, e.z, '+' + e.loot + ' 🪙 recovered', '#feca57', 1.2); e.loot = 0; }
    if (first) A.banner('Malware-dex: new entry', e.t.name + '<small>' + e.t.fact + '</small>', e.t.col2);
    if (e.t.boss) { A.banner('MEGAWARE Overlord defeated!', 'It will not be back<small>+500 XP · +400 bits</small>', '#feca57'); bossOn = null; atk.bossT = undefined; }
    A.updateHUD(); A.save();
  }
  function shoot(from, x, y, z, dx, dy, dz, spd, dmg, o) {
    var s = { from: from, x: x, y: y, z: z, vx: dx * spd, vy: dy * spd, vz: dz * spd, dmg: dmg, life: 2.2, g: 0, r: 0.25, col: [1, 1, 1], hit: {} };
    for (var k in o) s[k] = o[k];
    shots.push(s); return s;
  }
  function attack() {
    var g = G(); if (!g || A.mode() !== 'play' || atk.dead > 0) return;
    ensure();
    var w = WBY[g.wpn], p = A.player;
    if (atk.lock > 0 && w.id === atk.lockW) { if (atk.cd <= 0) { A.toast('🔒 ' + w.name + ' is encrypted by ransomware! Switch weapon (1–6) while it recovers. <i>Backups beat ransomware!</i>'); atk.cd = 0.8; } return; }
    if (atk.cd > 0 || w.kind === 'beam') return;
    atk.cd = w.cd; var tg = aimDir(w), d = atk.dir, dmg = wdmg(w);
    var hx0 = p.x + d[0] * 0.6, hz0 = p.z + d[1] * 0.6, hy = p.y + 1.1;
    if (w.kind !== 'melee' && w.kind !== 'slam') { var mz0 = muzzle(p); hx0 = mz0[0]; hy = mz0[1]; hz0 = mz0[2]; }
    if (w.kind === 'melee') {
      atk.swing = 0.28; A.Audio.play('jump');
      enemies.forEach(function (e) {
        if (!e.alive) return; var dx = e.x - p.x, dz = e.z - p.z, dd = Math.hypot(dx, dz);
        if (dd > w.range + e.t.size * 0.6 || Math.abs(e.y - p.y) > 3 + e.t.size) return;
        if (dd > 0.5 && (dx * d[0] + dz * d[1]) / dd < 0.2) return;
        hurtEnemy(e, dmg, dx / (dd || 1), dz / (dd || 1));
      });
      for (var i = 0; i < 14; i++) { var a = Math.atan2(d[0], d[1]) + (i / 13 - 0.5) * 2.2; A.FX.spawn({ x: p.x + Math.sin(a) * 2, y: p.y + 1 + (i / 13 - 0.5) * 0.6, z: p.z + Math.cos(a) * 2, vx: 0, vy: 0, vz: 0, life: 0.22, size: 0.16, grow: -0.6, a: 0.9, col: hx(w.col), glow: 1 }); }
    } else if (w.kind === 'shot' || w.kind === 'pierce') {
      var dy = 0; if (tg) { dy = ((tg.y + 0.8 * tg.t.size) - hy) / Math.max(1, Math.hypot(tg.x - p.x, tg.z - p.z)); }
      var l = Math.hypot(d[0], dy, d[1]);
      shoot('p', hx0, hy, hz0, d[0] / l, dy / l, d[1] / l, w.kind === 'pierce' ? 55 : 46, dmg, { col: hx(w.col), r: w.kind === 'pierce' ? 0.45 : 0.22, pierce: w.kind === 'pierce', life: 0.9 });
      A.Audio.play(w.kind === 'pierce' ? 'boing' : 'click');
      if (w.kind === 'pierce') { p.vx -= d[0] * 6; p.vz -= d[1] * 6; }
    } else if (w.kind === 'lob') {
      var dist = tg ? Math.hypot(tg.x - p.x, tg.z - p.z) : 14, tf = clamp(dist / 18, 0.45, 1.3);
      shoot('p', hx0, hy, hz0, d[0] * dist / tf, 0, d[1] * dist / tf, 1, dmg, { vy: 0.5 * 26 * tf + ((tg ? tg.y : p.y) - p.y) / tf, g: 26, col: hx(w.col), r: 0.38, aoe: 3.8, life: 3 });
      A.Audio.play('jump');
    } else if (w.kind === 'slam') {
      atk.swing = 0.4; var cxp = p.x + d[0] * 1.6, czp = p.z + d[1] * 1.6;
      setTimeout(function () {
        A.Audio.play('hit'); A.FX.dust(cxp, p.y, czp, 30); A.shake(0.3);
        for (var i = 0; i < 24; i++) { var a = i / 24 * 6.283; A.FX.spawn({ x: cxp, y: p.y + 0.2, z: czp, vx: Math.cos(a) * 11, vy: 0.5, vz: Math.sin(a) * 11, life: 0.4, size: 0.22, grow: 0.5, a: 0.9, col: hx(w.col), glow: 1, drag: 2 }); }
        enemies.forEach(function (e) { if (!e.alive) return; var dx = e.x - cxp, dz = e.z - czp, dd = Math.hypot(dx, dz); if (dd < w.range + e.t.size * 0.5 && e.y - p.y < 3.5) { hurtEnemy(e, dmg * (1 - dd / (w.range * 2)), dx / (dd || 1), dz / (dd || 1)); e.stun = Math.max(e.stun, 1.6); } });
      }, 180);
    }
  }
  function explode(x, y, z, r, dmg, c) {
    A.Audio.play('hit'); A.FX.dust(x, y, z, 18);
    for (var i = 0; i < 30; i++) { var a = Math.random() * 6.283, v = rnd(3, 10); A.FX.spawn({ x: x, y: y + 0.3, z: z, vx: Math.cos(a) * v, vy: rnd(2, 8), vz: Math.sin(a) * v, g: 10, life: rnd(0.35, 0.7), size: rnd(0.2, 0.45), grow: 1, a: 0.9, col: i % 2 ? c : [1, 0.85, 0.3], glow: 1, drag: 2 }); }
    enemies.forEach(function (e) { if (!e.alive) return; var dx = e.x - x, dz = e.z - z, dd = Math.hypot(dx, dz, (e.y - y) * 0.6); if (dd < r + e.t.size * 0.5) hurtEnemy(e, dmg * (1 - dd / (r * 2)), dx / (dd || 1), dz / (dd || 1)); });
  }

  // ---------------- player damage ----------------
  function hurtPlayer(dmg, src) {
    var g = G(); if (!g || atk.inv > 0 || atk.dead > 0 || A.mode() !== 'play') return;
    dmg = Math.round(dmg); g.hp -= dmg; atk.inv = 0.45; atk.regenT = 0; atk.hurt = 1;
    floater(A.player.x, A.player.y + 2.4, A.player.z, '-' + dmg, '#ff5252', 1.1);
    A.Audio.play('bad'); A.shake(0.15);
    if (src && src.type === 'ransomware') { var fresh = atk.lock <= 0 || atk.lockW !== g.wpn; atk.lock = 5; atk.lockW = g.wpn; if (fresh) A.toast('🔒 Ransomware <b>encrypted</b> your ' + WBY[g.wpn].name + '! Switch weapons until it unlocks. Real defence: keep backups!'); }
    if (src && src.type === 'adware') popupAd();
    if (src && src.type === 'virus') { if ((atk.infect || 0) <= 0 && !atk.virTold) { atk.virTold = 1; A.toast('☣️ The virus <b>infected</b> you - you will keep losing health for a few seconds. Grab a 🩹 security patch to cure it.'); } atk.infect = 4.5; }
    if (src && src.type === 'worm' && Math.random() < 0.5) copyWorm(src);
    if (src && src.type === 'spyware') src.flee = 5;
    if (src && src.type === 'spyware' && g.bits > 0) { var st = Math.min(g.bits, 5 + Math.floor(Math.random() * 6)); g.bits -= st; src.loot = (src.loot || 0) + st; A.toast('👁️ Spyware keylogged you and stole <b>' + st + ' bits</b> - delete it to get them back. Real defence: anti-spyware software and 2FA.'); }
    if (g.hp <= 0) die();
    updateBar();
  }
  function die() {
    var g = G(); g.hp = 0; atk.dead = 3.2;
    var lost = Math.min(60, Math.floor(g.bits * 0.1)); g.bits -= lost;
    var d = document.getElementById('crash'); d.hidden = false;
    d.querySelector('small').textContent = lost ? 'You dropped ' + lost + ' bits. Rebooting at the visitor entrance…' : 'Rebooting at the visitor entrance…';
    A.Audio.play('glitch');
  }
  function respawn() {
    var g = G(), p = A.player; g.hp = maxHp(); document.getElementById('crash').hidden = true;
    var sp = A.spawn(); p.x = sp[0]; p.y = sp[1]; p.z = sp[2]; p.vx = p.vy = p.vz = 0; atk.inv = 2;
    enemies.forEach(function (e) { if (e.alive && e.state !== 'idle') { e.state = 'return'; } });
    A.updateHUD(); updateBar();
  }
  var popN = 0;
  var ADS = ['🎉 CONGRATULATIONS! You are visitor 1,000,000! Click to claim your FREE phone!', '⚠️ Your PC has 37 viruses! Download SuperCleaner NOW!', '💰 Earn £5000 a day from home with this ONE trick!', '🎮 FREE V-Bucks generator, just enter your password!', '📦 Your parcel is waiting. Pay £1.99 delivery here.'];
  function popupAd() {
    if (popN >= 3) return; popN++;
    var d = document.createElement('div'); d.className = 'adpop';
    d.style.left = rnd(15, 60) + '%'; d.style.top = rnd(15, 55) + '%';
    d.innerHTML = '<div class="adbar"><span>Special Offer!!!</span><button aria-label="Close">✕</button></div><p>' + pick(ADS) + '</p><div class="adfake">CLICK HERE</div>';
    document.body.appendChild(d);
    function close() { if (!d.parentNode) return; d.remove(); popN--; }
    d.querySelector('button').onclick = function (ev) { ev.stopPropagation(); close(); A.Audio.play('click'); };
    d.querySelector('.adfake').onclick = function (ev) { ev.stopPropagation(); close(); A.toast('🙈 Never click pop-up adverts. That’s how adware and scams spread! Use the ✕.'); hurtPlayer(5); };
    setTimeout(close, 6000);
  }

  // ---------------- AI ----------------
  // (v202) the malware's own effects, given off near the player: spores from a virus, a glowing slime trail behind a worm, light
  //  leaking from the Trojan's hatch and dust from its wheels, a red scanning ring under spyware, scraps of adverts flaking off adware,
  //  sparks and steam from the ransomware enforcer, smoke rising off a rootkit, signal pulses from a botnet tower; and a column of
  //  pixels as each one materialises
  function ambientFX(e, dt) {
    var p = A.player; if (!p || Math.abs(e.x - p.x) > 34 || Math.abs(e.z - p.z) > 34) return;
    e.age = (e.age || 0) + dt; var FX = A.FX, c = hx(e.t.col), c2 = hx(e.t.col2), s = e.t.size, R2 = Math.random;
    if (e.age < 0.9) { for (var m = 0; m < 3; m++) { var ma = R2() * 6.283, mr = R2() * 0.7 * s; FX.spawn({ x: e.x + Math.cos(ma) * mr, y: e.y + R2() * 0.3, z: e.z + Math.sin(ma) * mr, vx: 0, vy: 2.5 + R2() * 3, vz: 0, drag: 1.5, life: 0.5 + R2() * 0.4, size: 0.07 + R2() * 0.08, col: R2() < 0.5 ? c : [0.75, 1, 0.98], glow: 1 }); } }
    if (e.hidden && e.reveal <= 0 && e.type !== 'rootkit') return;
    e.fxT = (e.fxT || 0) - dt; if (e.fxT > 0) return; var mv = Math.hypot(e.vx || 0, e.vz || 0) > 0.4 || e.state === 'chase';
    switch (e.type) {
      case 'virus': e.fxT = 0.12; FX.spawn({ x: e.x + (R2() - 0.5) * 0.9, y: e.y + 0.95 + (R2() - 0.5) * 0.9, z: e.z + (R2() - 0.5) * 0.9, vx: (R2() - 0.5) * 0.6, vy: 0.4 + R2() * 0.5, vz: (R2() - 0.5) * 0.6, drag: 0.8, life: 1.4 + R2(), size: 0.05 + R2() * 0.05, sh: 'sph', col: [c[0] * 0.8 + 0.15, c[1] * 0.9 + 0.1, c[2] * 0.6], glow: 0.8 }); break;
      case 'worm': if (!mv) { e.fxT = 0.4; break; } e.fxT = 0.08; FX.spawn({ x: e.x - Math.sin(e.ry) * 0.5 + (R2() - 0.5) * 0.3, y: e.y + 0.03, z: e.z - Math.cos(e.ry) * 0.5 + (R2() - 0.5) * 0.3, vx: 0, vy: 0, vz: 0, life: 2.2, size: 0.16 + R2() * 0.1, sy: 0.15, sh: 'sph', col: [c[0] * 0.3, c[1] * 0.55, c[2] * 0.2], glow: 0.55 });
        if (e.state === 'chase' && R2() < 0.5) FX.dust(e.x + Math.sin(e.ry) * 0.4, e.y, e.z + Math.cos(e.ry) * 0.4, 1); break;
      case 'trojan': e.fxT = 0.15; if (e.disguised) { FX.spawn({ x: e.x + (R2() - 0.5) * 1.4, y: e.y + 0.3 + R2() * 1.2, z: e.z + (R2() - 0.5) * 1.4, vx: 0, vy: 0.3, vz: 0, life: 0.6, size: 0.06, spin: 6, col: [1, 0.9, 0.4], glow: 1 }); break; }
        var rx = Math.cos(e.ry), rz = -Math.sin(e.ry); FX.spawn({ x: e.x + rx * 0.5, y: e.y + 1.25 + (R2() - 0.5) * 0.3, z: e.z + rz * 0.5, vx: rx * 0.6, vy: 0.3, vz: rz * 0.6, drag: 1, life: 0.8, size: 0.05, sh: 'sph', col: [0.3, 1, 0.45], glow: 1 });
        if (mv && R2() < 0.6) FX.dust(e.x - Math.sin(e.ry) * 0.8, e.y, e.z - Math.cos(e.ry) * 0.8, 1); break;
      case 'spyware': e.fxT = 1.3; var gy = A.W.groundAt(e.x, e.z) + 0.06; for (var k = 0; k < 18; k++) { var a = k / 18 * 6.283; FX.spawn({ x: e.x + Math.cos(a) * 0.4, y: gy, z: e.z + Math.sin(a) * 0.4, vx: Math.cos(a) * 3.2, vy: 0, vz: Math.sin(a) * 3.2, drag: 1.2, life: 0.9, size: 0.07, sy: 0.4, col: [1, 0.15, 0.15], glow: 1 }); } break;
      case 'adware': e.fxT = 0.18; var AC = [[1, 0.9, 0.2], [1, 0.3, 0.75], [0.25, 0.95, 1], [0.5, 1, 0.3], [1, 1, 1]][Math.floor(R2() * 5)];
        FX.spawn({ x: e.x + (R2() - 0.5) * 1.6, y: e.y + 0.9 + (R2() - 0.5) * 1.0, z: e.z + (R2() - 0.5) * 1.6, vx: (R2() - 0.5) * 1.5, vy: -0.4 - R2() * 0.6, vz: (R2() - 0.5) * 1.5, drag: 1.2, life: 1.0, size: 0.09, sy: 0.6, spin: 8, col: AC, glow: 0.9 }); break;
      case 'ransomware': case 'megaware': e.fxT = 0.22; var sc = s / 1.8;
        FX.spawn({ x: e.x - Math.sin(e.ry) * 0.7 * sc + (R2() - 0.5) * 0.6, y: e.y + 3.0 * sc, z: e.z - Math.cos(e.ry) * 0.7 * sc + (R2() - 0.5) * 0.6, vx: (R2() - 0.5) * 0.3, vy: 1.1, vz: (R2() - 0.5) * 0.3, drag: 0.6, life: 1.6, size: 0.18, grow: 2.2, sh: 'sph', col: [0.42, 0.42, 0.44], glow: 0 });   // (steam from its back)
        if (mv || R2() < 0.3) for (var sk = 0; sk < 3; sk++) { var sd = R2() < 0.5 ? -1 : 1, rr = Math.cos(e.ry), rzz = -Math.sin(e.ry); FX.spawn({ x: e.x + rr * sd * 1.3 * sc, y: e.y + 0.9 * sc, z: e.z + rzz * sd * 1.3 * sc, vx: (R2() - 0.5) * 4, vy: 1 + R2() * 3, vz: (R2() - 0.5) * 4, g: 12, life: 0.4, size: 0.035, col: [1, 0.7, 0.25], glow: 1 }); } break;
      case 'rootkit': e.fxT = 0.14; FX.spawn({ x: e.x + (R2() - 0.5) * 1.0, y: e.y + 0.2 + R2() * 0.5, z: e.z + (R2() - 0.5) * 1.0, vx: 0, vy: 0.7 + R2() * 0.4, vz: 0, drag: 0.4, life: 1.5, size: 0.12, grow: 1.6, sh: 'sph', col: R2() < 0.15 ? [0.2, 1, 0.95] : [0.12, 0.06, 0.2], glow: R2() < 0.15 ? 1 : 0 }); break;
      case 'botnet': e.fxT = 0.9; for (var b2 = 0; b2 < 14; b2++) { var a2 = b2 / 14 * 6.283; FX.spawn({ x: e.x + Math.cos(a2) * 0.6, y: e.y + 4.0, z: e.z + Math.sin(a2) * 0.6, vx: Math.cos(a2) * 2.5, vy: 0.4, vz: Math.sin(a2) * 2.5, drag: 0.8, life: 1.1, size: 0.06, col: [1, 0.3, 0.3], glow: 1 }); } break;
      case 'bot': e.fxT = 0.25; FX.spawn({ x: e.x + (R2() - 0.5) * 0.3, y: e.y + 0.1, z: e.z + (R2() - 0.5) * 0.3, vx: (R2() - 0.5) * 1.5, vy: -0.6, vz: (R2() - 0.5) * 1.5, drag: 2, life: 0.4, size: 0.05, col: [0.8, 0.85, 0.9], glow: 0.3 }); break;
      default: e.fxT = 1;
    }
  }
  function update(dt) {
    var g = G(); if (!g) return; ensure();
    if (A.FX && A.mode() !== 'off') for (var fi = 0; fi < enemies.length; fi++) if (enemies[fi].alive) ambientFX(enemies[fi], dt);
    if (A.malware() === 'off') { enemies.length = 0; shots.length = 0; }
    var playing = A.mode() === 'play', p = A.player;
    if ((atk.infect = Math.max(0, (atk.infect || 0) - dt)) > 0 && playing && atk.dead <= 0) { atk.infT = (atk.infT || 0) + dt; if (atk.infT >= 1) { atk.infT = 0; var ih = Math.max(1, Math.round(maxHp() * 0.02)); if (g.hp > ih + 1) { g.hp -= ih; floater(p.x, p.y + 2.2, p.z, '-' + ih + ' ☣️', '#7bed6f', 0.9); updateBar(); } } }
    atk.cd = Math.max(0, atk.cd - dt); atk.swing = Math.max(0, atk.swing - dt); atk.inv = Math.max(0, atk.inv - dt); atk.lock = Math.max(0, atk.lock - dt); atk.hurt = Math.max(0, atk.hurt - dt * 2.5);
    if (atk.dead > 0) { atk.dead -= dt; if (atk.dead <= 0) respawn(); updateBar(); return; }
    // regen when out of combat
    atk.regenT += dt; if (atk.regenT > 5 && g.hp < maxHp()) { g.hp = Math.min(maxHp(), g.hp + (6 + plv()) * dt); }
    // safe zone heals quickly
    if (inTown(p.x, p.z, 0) && g.hp < maxHp()) g.hp = Math.min(maxHp(), g.hp + 25 * dt);
    // held attacks
    var w = WBY[g.wpn];
    atk.beam = null;
    if (playing && atk.held) {
      if (w.kind === 'beam' && !(atk.lock > 0 && atk.lockW === w.id)) beam(w, dt);
      else if (w.kind === 'shot') attack();
    }
    // patches
    for (var pi = pops.length - 1; pi >= 0; pi--) { var pk = pops[pi]; pk.t += dt; if (pk.t > 40) { pops.splice(pi, 1); continue; } if (Math.hypot(pk.x - p.x, pk.z - p.z) < 1.4 && Math.abs(pk.y - p.y) < 2.5) { g.hp = Math.min(maxHp(), g.hp + maxHp() * 0.35); atk.infect = 0; floater(p.x, p.y + 2.3, p.z, '+ Security patch', '#39ff9e', 1); A.Audio.play('good'); pops.splice(pi, 1); } }
    // enemies
    var bossNear = null, playerSafe = inTown(p.x, p.z, 6) || nearPeople(p.x, p.z, SAFE_NPC - 4);
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e.alive) { e.deadT += dt; continue; }
      e.flash = Math.max(0, e.flash - dt); e.reveal = Math.max(0, e.reveal - dt); e.stun = Math.max(0, e.stun - dt);
      e.cloakT = Math.max(0, (e.cloakT || 0) - dt); e.hidden = !!e.t.stealth || e.cloakT > 0; e.flee = Math.max(0, (e.flee || 0) - dt);
      var dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
      if (d > 95) continue;
      if (!playing) continue;
      if (e.t.boss && d < 40) bossNear = e;
      if (e.hidden && d < 4) e.reveal = Math.max(e.reveal, 0.5);
      var safe = playerSafe || p.y > e.y + 9 || atk.dead > 0;
      var home = Math.hypot(e.x - e.hx, e.z - e.hz);
      var aggro = 8 + (e.t.ranged ? 3 : 0) + (e.t.boss ? 12 : 0);
      if (e.disguised) aggro = 4.5;
      if (e.state === 'idle' && d < aggro && !safe) { e.state = 'chase'; if (e.disguised) { e.disguised = false; for (var pv = 0; pv < 2; pv++) { var pa2 = e.ry + (pv ? 1.2 : -1.2), pvv = make('virus', e.lvl, e.x + Math.sin(pa2) * 1.6, e.z + Math.cos(pa2) * 1.6, e.zone); pvv.copy = true; pvv.state = 'chase'; pvv.vy = 6; } floater(e.x, e.y + 2.2, e.z, 'BACKDOOR OPEN!', '#feca57', 1.1); A.toast('🎁➡️🐴 That free gift was a <b>Trojan</b>! Never install “free” things from unknown sources.'); e.vy = 8; A.Audio.play('glitch'); } }
      if (e.state === 'chase' && !safe) {
        if (e.type === 'spyware' && !e.told) { e.told = 1; var nAl = 0; enemies.forEach(function (o) { if (o.alive && o !== e && o.state === 'idle' && !o.disguised && Math.hypot(o.x - e.x, o.z - e.z) < 28) { o.state = 'chase'; nAl++; } });
          floater(e.x, e.y + 1.8, e.z, '📡 TARGET SPOTTED', '#48dbfb', 1); if (nAl) A.toast('👁️ Spyware <b>reported your location</b> - ' + nAl + ' more malware ' + (nAl === 1 ? 'is' : 'are') + ' coming for you!'); }
        if (e.type === 'worm' && (e.rep = (e.rep || rnd(3, 6)) - dt) <= 0) { e.rep = rnd(5, 8); copyWorm(e); }
        if (e.type === 'rootkit' && (e.clk = (e.clk || 0) - dt) <= 0) { e.clk = 1; enemies.forEach(function (o) { if (o.alive && o !== e && !o.t.boss && !o.t.node && Math.hypot(o.x - e.x, o.z - e.z) < 9) o.cloakT = 1.6; }); }
      }
      if (e.state === 'chase' && (safe || home > 22 || d > 26)) e.state = 'return';
      if (e.state === 'return' && home < 2) { e.state = 'idle'; e.hp = Math.min(e.max, e.hp + e.max * 0.5); }
      e.cd -= dt;
      var mvx = 0, mvz = 0, spd = e.t.spd * (e.stun > 0 ? 0 : 1);
      if (e.t.minion) {
        // bots orbit their C&C server, then dive at the player
        var nd = e.node && e.node.alive ? e.node : null;
        if (nd && e.state !== 'chase') { e.orb += dt * 1.2; var tx = nd.x + Math.cos(e.orb) * 3.4, tz = nd.z + Math.sin(e.orb) * 3.4; mvx = tx - e.x; mvz = tz - e.z; spd = Math.min(spd, Math.hypot(mvx, mvz) * 3); }
        else if (e.state === 'chase') { mvx = dx; mvz = dz; }
        if (nd && nd.state === 'chase' && d < 16 && !safe) e.state = 'chase';
        if (nd && e.state === 'chase' && Math.hypot(e.x - nd.x, e.z - nd.z) > 18) e.state = 'idle';
      } else if (e.state === 'idle') {
        e.wanderT -= dt; if (e.wanderT <= 0) { e.wanderT = rnd(2, 5); var wa = Math.random() * 6.28, wr = rnd(0, 6); e.wander = [e.hx + Math.cos(wa) * wr, e.hz + Math.sin(wa) * wr]; }
        mvx = e.wander[0] - e.x; mvz = e.wander[1] - e.z; spd *= 0.35; if (Math.hypot(mvx, mvz) < 0.5) spd = 0;
        if (e.disguised || e.t.node) spd = 0;
      } else if (e.state === 'return') { mvx = e.hx - e.x; mvz = e.hz - e.z; spd *= 1.2; }
      else if (e.state === 'chase') {
        if (e.t.ranged) {
          var want = e.t.node ? 0 : 9; if (d > want + 2) { mvx = dx; mvz = dz; } else if (d < want - 2) { mvx = -dx; mvz = -dz; } else { mvx = -dz; mvz = dx; spd *= 0.5; }
          if (e.flee > 0) { mvx = -dx; mvz = -dz; spd *= 1.35; }   // (spyware off with what it stole)
          if (e.cd <= 0 && d < e.t.range + 4 && e.stun <= 0 && !(e.flee > 0)) {
            e.cd = e.t.cd * rnd(0.8, 1.2);
            var sy = e.y + 0.8 * e.t.size, ty = p.y + 1, l = Math.hypot(dx, ty - sy, dz), c = hx(e.t.col2);
            if (e.t.node) { for (var v = -1; v <= 1; v++) { var ca = Math.cos(v * 0.25), sa = Math.sin(v * 0.25), rx = dx * ca - dz * sa, rz = dx * sa + dz * ca; shoot('e', e.x, sy + 1.5, e.z, rx / l, (ty - sy) / l, rz / l, 14, e.dmg, { col: c, r: 0.3, src: e }); } }
            else if (e.type === 'adware') { for (var av = -1; av <= 1; av++) { var aca = Math.cos(av * 0.22), asa = Math.sin(av * 0.22), adx = dx * aca - dz * asa, adz = dx * asa + dz * aca, tf = 1.1 + av * 0.12; shoot('e', e.x, sy, e.z, adx / d * 0.7, 0, adz / d * 0.7, 1, e.dmg * 0.6, { vx: adx / tf, vz: adz / tf, vy: 0.5 * 18 * tf + (p.y - sy) / tf, g: 18, col: c, r: 0.35, src: e, ad: 1, life: 3 }); } }
            else shoot('e', e.x, sy, e.z, dx / l, (ty - sy) / l, dz / l, 17, e.dmg, { col: c, r: 0.25, src: e });
          }
        } else {
          if (d > e.t.range * 0.8) { mvx = dx; mvz = dz; }
          if (e.wind > 0) { spd = 0; e.wind -= dt; if (e.wind <= 0) {
            var reach = e.t.range + (e.t.brute ? 1 : 0.4);
            if (e.t.brute) { A.FX.dust(e.x + Math.sin(e.ry) * 1.6, e.y, e.z + Math.cos(e.ry) * 1.6, 20); A.shake(0.2); A.Audio.play('hit'); }
            if (d < reach && Math.abs(p.y - e.y) < 2.5) { hurtPlayer(e.dmg, e); p.vx += dx / (d || 1) * (e.t.brute ? 14 : 7); p.vz += dz / (d || 1) * (e.t.brute ? 14 : 7); p.vy = Math.max(p.vy, e.t.brute ? 7 : 4); p.onGround = false; }
          } }
          else if (e.cd <= 0 && d < e.t.range + 0.4 && e.stun <= 0) { e.cd = e.t.cd; e.wind = e.t.brute ? 0.6 : 0.32; }
        }
      }
      if (e.state === 'chase' || e.wind > 0) e.ry = turn(e.ry, Math.atan2(dx, dz), dt * 8);
      else if (spd > 0 && (mvx || mvz)) e.ry = turn(e.ry, Math.atan2(mvx, mvz), dt * 5);
      var ml = Math.hypot(mvx, mvz), ex0 = e.x, ez0 = e.z;
      if (ml > 0.01 && spd > 0) { e.x += mvx / ml * spd * dt; e.z += mvz / ml * spd * dt; }
      e.x += e.vx * dt; e.z += e.vz * dt; var dk = Math.pow(0.02, dt); e.vx *= dk; e.vz *= dk;
      // keep out of the plaza safe zone
      if (inTown(e.x, e.z, 8) || ((T() * 10 + e.seed | 0) % 6 === 0 && nearPeople(e.x, e.z, SAFE_NPC - 6))) { e.x -= mvx / (ml || 1) * spd * dt * 2 + e.vx * dt; e.z -= mvz / (ml || 1) * spd * dt * 2 + e.vz * dt; e.vx = e.vz = 0; if (e.state === 'chase') e.state = 'return'; }
      if (e.t.fly) {
        var fl = e.t.fly + Math.sin(T() * 2 + e.seed) * 0.4, ground = A.W.groundAt(e.x, e.z); e.y += (ground + fl - e.y) * Math.min(1, dt * 3);
        // bump off buildings
        var cs = A.W.near(e.x, e.z); for (var ci = 0; ci < cs.length; ci++) { var cc = cs[ci]; if (e.x > cc.x0 - 0.5 && e.x < cc.x1 + 0.5 && e.z > cc.z0 - 0.5 && e.z < cc.z1 + 0.5 && cc.top > e.y) { e.y = Math.min(cc.top + 1.2, e.y + dt * 8); } }
      } else {
        e.vy -= 30 * dt; e.y += e.vy * dt; A.W.collide(e, 0.45 * e.t.size, 1.4 * e.t.size); if (e.y < A.W.groundAt(e.x, e.z) - 1.5) { e.x = e.hx; e.z = e.hz; e.y = A.W.groundAt(e.x, e.z) + 0.2; }
      }
      if (wet(e.x, e.z) && !wet(ex0, ez0, 0.5)) { e.x = ex0; e.z = ez0; e.vx = e.vz = 0; if (e.state === 'return') { e.hx = ex0; e.hz = ez0; } }   // (it stops at the water's edge)
      else if (wet(e.x, e.z, 0.5)) { e.x = e.hx; e.z = e.hz; e.y = A.W.groundAt(e.x, e.z) + (e.t.fly || 0.2); e.vx = e.vz = 0; e.state = 'return'; }   // (in it somehow: back home)
      // separation
      for (var j = i + 1; j < enemies.length; j++) { var o = enemies[j]; if (!o.alive) continue; var sx = o.x - e.x, sz = o.z - e.z, sd = Math.hypot(sx, sz), rr = 0.5 * (e.t.size + o.t.size); if (sd < rr && sd > 0.001) { var pu = (rr - sd) * 0.5; e.x -= sx / sd * pu; e.z -= sz / sd * pu; o.x += sx / sd * pu; o.z += sz / sd * pu; } }
      // push player out of big enemies
      if (d < 0.5 * e.t.size + 0.4 && Math.abs(p.y - e.y) < 1.5 * e.t.size && !e.t.fly) { var pu2 = (0.5 * e.t.size + 0.4 - d); p.x += dx / (d || 1) * pu2; p.z += dz / (d || 1) * pu2; }
      if (e.type === 'worm') { var t0 = e.trail[0]; if (!t0 || Math.hypot(e.x - t0[0], e.z - t0[2]) > 0.1) { e.trail.unshift([e.x, e.y, e.z]); if (e.trail.length > 30) e.trail.pop(); } else t0[1] = e.y; }   // (by distance: the body lies along the ground it crossed)
    }
    bossOn = bossNear;
    // respawn
    zones.forEach(function (z) {
      var nd = z.node, dn = nd ? Math.hypot(nd.x - p.x, nd.z - p.z) : 1e9;
      if (nd && dn < 6 && !nd.seen) { nd.seen = true; var al0 = zoneAlive(z); A.toast(nd.icon + ' <b>' + nd.kind[0].toUpperCase() + nd.kind.slice(1) + '</b> · ' + z.name + ' · ' + (nd.inf ? '☣️ infected - it powers THE GLITCH. Delete every piece of malware here to clean it.' : Math.round(nd.hp) + '% · ' + (al0 ? al0 + ' malware attacking it - delete them before it is infected.' : 'safe for now.'))); }
      if (nd && dn > 14) nd.seen = false;
      if (nd && !z.secured && !nd.inf) { var al = zoneAlive(z);
        if (al > 0) { nd.hp -= dt * 0.025 * Math.min(6, al);   // (some fifteen to twenty minutes for a zone left to its malware)
          if (nd.hp < 50 && !nd.warned && Math.hypot(nd.x - p.x, nd.z - p.z) < z.r1 + 60) { nd.warned = true; A.toast('⚠️ Malware is breaking into the ' + nd.kind + ' in <b>' + z.name + '</b> - ' + Math.round(nd.hp) + '% left. Delete it before it is infected!'); }
          if (nd.hp <= 0) { nd.hp = 0; nd.inf = true; var g2 = G(); if (g2) { g2.nodes = g2.nodes || {}; g2.nodes[z.id] = 0; }
            A.banner('☣️ ' + nd.kind + ' infected', z.name + ' - THE GLITCH grows stronger<small>' + infected() + ' infected node' + (infected() === 1 ? '' : 's') + ' now power its shield. Secure the zone to clean it.</small>', '#ff3b3b'); } } }
      // (no respawning: what is deleted stays deleted; a cleared zone stays clear)
    });
    // (the MEGAWARE Overlord does not come back once deleted)
    if ((atk.sweep = (atk.sweep || 0) + dt) > 4) { atk.sweep = 0; enemies = enemies.filter(function (e) { return e.alive || e.deadT < 3; }); }
    // shots
    for (var si = shots.length - 1; si >= 0; si--) {
      var s = shots[si]; s.life -= dt; s.vy -= s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      var dead = s.life <= 0;
      var sg = A.W.groundAt(s.x, s.z);
      if (!dead && s.y < sg + 0.05) { dead = true; if (s.aoe) explode(s.x, sg + 0.1, s.z, s.aoe, s.dmg, s.col); else if (s.ad) { if (Math.hypot(s.x - p.x, s.z - p.z) < 2.2 && Math.abs(p.y - sg) < 1.5) hurtPlayer(s.dmg, s.src); A.FX.dust(s.x, sg + 0.1, s.z, 6); } }
      if (!dead && hitsWall(s)) { dead = true; if (s.aoe) explode(s.x, s.y, s.z, s.aoe, s.dmg, s.col); else A.FX.dust(s.x, s.y, s.z, 4); }
      if (!dead && s.from === 'p') {
        for (var ei = 0; ei < enemies.length; ei++) { var en = enemies[ei]; if (!en.alive || s.hit[en.id]) continue; var cy = en.y + 0.8 * en.t.size; if (Math.hypot(en.x - s.x, cy - s.y, en.z - s.z) < en.t.size * 0.75 + s.r) {
          if (s.aoe) { explode(s.x, s.y, s.z, s.aoe, s.dmg, s.col); dead = true; break; }
          var sl = Math.hypot(s.vx, s.vz) || 1; hurtEnemy(en, s.dmg, s.vx / sl, s.vz / sl); s.hit[en.id] = 1; if (!s.pierce) { dead = true; break; } } }
      } else if (!dead && s.from === 'e') {
        if (Math.hypot(p.x - s.x, p.y + 0.9 - s.y, p.z - s.z) < 0.75 + s.r) { hurtPlayer(s.dmg, s.src); dead = true; }
      }
      if (dead) shots.splice(si, 1);
    }
    for (var fi = floaters.length - 1; fi >= 0; fi--) { floaters[fi].age += dt; if (floaters[fi].age > 1.2) floaters.splice(fi, 1); }
    updateBar();
  }
  function hitsWall(s) { var cs = A.W.near(s.x, s.z); for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (s.x > c.x0 && s.x < c.x1 && s.z > c.z0 && s.z < c.z1 && s.y < c.top && s.y > (c.bottom || 0)) return true; } return false; }
  function muzzle(p) { var sc = (G().look.scale || 1), K = 1.5 * sc, ry = p.ry, fx = Math.sin(ry), fz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry); return [p.x + rx * 0.72 * sc + fx * (0.3 * sc + 0.75 * K), p.y + 0.95 * sc + 0.1, p.z + rz * 0.72 * sc + fz * (0.3 * sc + 0.75 * K)]; }
  function beam(w, dt) {
    var p = A.player, tg = aimDir(w), d = atk.dir, sx = p.x + d[0] * 0.7, sz = p.z + d[1] * 0.7, sy = p.y + 1.1, len = w.range, hit = null;
    enemies.forEach(function (e) {
      if (!e.alive) return; var ex = e.x - sx, ez = e.z - sz, along = ex * d[0] + ez * d[1]; if (along < 0 || along > len) return;
      var perp = Math.abs(ex * d[1] - ez * d[0]); if (perp > e.t.size * 0.7 + 0.4 || Math.abs(e.y + 0.6 * e.t.size - sy) > 2 + e.t.size) return;
      if (e.hidden) e.reveal = 6;
      if (!hit || along < hit.a) hit = { e: e, a: along };
    });
    if (hit) { len = hit.a; hit.e._beam = (hit.e._beam || 0) + dt; if (hit.e._beam > 0.25) { hurtEnemy(hit.e, wdmg(w) * hit.e._beam); hit.e.flash = 0.05; hit.e._beam = 0; } }
    var mz = muzzle(p); atk.beam = { a: mz, b: [sx + d[0] * len, tg ? tg.y + 0.6 * tg.t.size : sy, sz + d[1] * len] };
    if (Math.random() < 0.3) A.Audio.play('talk');
  }
  function turn(a, b, k) { var d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * Math.min(1, k); }
  function T() { return A.T(); }
  function floater(x, y, z, txt, col, sc) { floaters.push({ x: x, y: y, z: z, txt: txt, col: col, sc: sc || 1, age: 0 }); }

  // ---------------- drawing (3D) ----------------
  function draw(sh) {
    // (v181: the malware in the characters' toy materials - cartoon-lit gloss shells, polished trims - whatever the world's style)
    var ED = function (mesh, m, col, glow, mat) { A.R.draw(mesh, m, col, glow, mat === 9 ? 29 : (mat === undefined || mat === 0 || mat === 3) ? 28 : mat); };
    var g = G(); if (!g) return;
    var R = A.R, M4 = BC.M4, mc = R.meshCache, sph = mc.sphere, box = mc.box, rb = mc.rbox || box, oct = mc.octa, tor = mc.torus, cyl = mc.cyl, cone = mc.cone, t = T();
    var ex = A.cam.eye[0], ez = A.cam.eye[2], lim = sh ? 40 : 80;
    // the zones' network nodes: a grey mast with its device on top and a status light - green, amber while under attack, red infected
    zones.forEach(function (z) { var n = z.node; if (!n || Math.abs(n.x - ex) > 120 || Math.abs(n.z - ez) > 120) return;
      var y0 = n.y, att = !z.secured && !n.inf && zoneAlive(z) > 0, col = n.inf ? [1, 0.2, 0.25] : att ? [1, 0.7, 0.15] : [0.25, 1, 0.6], pulse = n.inf || att ? 0.6 + 0.4 * Math.sin(t * 6) : 0.8;
      R.draw(cyl || box, M4.trs(n.x, y0 + 1.6, n.z, 0, 0.14, 3.2, 0.14), [0.55, 0.58, 0.62, 1], 0);
      if (sh) return;
      R.draw(box, M4.trs(n.x, y0 + 3.35, n.z, t * (n.inf ? 0 : 0.4), 0.55, 0.4, 0.4), [0.2, 0.22, 0.26, 1], 0);
      R.draw(sph, M4.trs(n.x, y0 + 3.75, n.z, 0, 0.22, 0.22, 0.22), col.concat([1]), pulse);
      R.draw(box, M4.trs(n.x, y0 + 0.06, n.z, 0, 1.4, 0.12, 1.4), [0.3, 0.32, 0.36, 1], 0);
      if (n.inf) R.draw(tor || sph, M4.trs(n.x, y0 + 2.2 + 0.3 * Math.sin(t * 3), n.z, t, 1.1, 0.12, 1.1), [1, 0.15, 0.3, 1], 0.9); });
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i]; if (!e.alive) continue;
      if (Math.abs(e.x - ex) > lim || Math.abs(e.z - ez) > lim) continue;
      var inv = e.hidden && e.reveal <= 0; if (inv && (sh || Math.random() < 0.85)) continue;
      if (sh) {   // one simple shape per enemy in the shadow map, and only near the player
        if (Math.hypot(e.x - A.player.x, e.z - A.player.z) > 26) continue;
        ED(e.t.fly ? sph : rb, M4.trs(e.x, e.y + 0.8 * e.t.size, e.z, e.ry, 1.1 * e.t.size, 1.3 * e.t.size, 1.1 * e.t.size), [1, 1, 1, 1], 0); continue;
      }
      if (!R.inView(e.x, e.y + e.t.size, e.z, 2 * e.t.size + (e.type === 'botnet' ? 3 : 0))) continue;
      if (Math.hypot(e.x - ex, e.z - ez) > 55 && e.type !== 'megaware') {   // far away: a cheap low-detail version
        var fc = hx(e.t.col); ED(e.t.fly ? sph : rb, M4.trs(e.x, e.y + 0.8 * e.t.size, e.z, e.ry, 1.1 * e.t.size, 1.3 * e.t.size, 1.1 * e.t.size), [fc[0], fc[1], fc[2], 1], e.flash > 0 ? 1 : 0.15); continue;
      }
      var s = e.t.size, c = hx(e.t.col), c2 = hx(e.t.col2), fl = e.flash > 0 ? 1 : 0, wind = e.wind > 0 ? 0.5 + 0.5 * Math.sin(t * 40) : 0;
      var C = fl ? [1, 1, 1, 1] : [c[0], c[1], c[2], 1], C2 = [c2[0], c2[1], c2[2], 1], gl = fl ? 1 : wind * 0.6;
      var x = e.x, z = e.z, y = e.y, ry = e.ry, bob = Math.sin(t * 6 + e.seed) * 0.08, fx = Math.sin(ry), fz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);
      var eye = function (ox, oy, oz, r, pupil) {   // eyes on the front of a body
        var px = x + rx * ox + fx * oz, pz = z + rz * ox + fz * oz;
        ED(sph, M4.trs(px, y + oy, pz, ry, r, r, r * 0.7), [1, 1, 1, 1], 0.15);
        ED(sph, M4.trs(px + fx * r * 0.45, y + oy, pz + fz * r * 0.45, ry, r * 0.5, r * 0.55, r * 0.35), pupil || [0.05, 0.05, 0.08, 1], pupil ? 1 : 0);
      };
      var DK2 = [c2[0] * 0.5, c2[1] * 0.5, c2[2] * 0.5, 1], NEON2 = fl ? [1, 1, 1, 1] : [0.3, 1, 0.95, 1];
      switch (e.type) {
        case 'virus':   // (v198) a virion as an electron microscope shows one: a dark knobbly capsid studded all over with club-shaped spike
          //  proteins, a sickly glow pulsing out between the knobs, splinters of corrupted data drifting round it - no face, nothing cute
          var vy = y + 0.95 + bob, pu = 0.5 + 0.5 * Math.sin(t * 3 + e.seed), sq = 1 + Math.sin(t * 5 + e.seed) * 0.03 + (e.flash > 0 ? 0.1 : 0), VR = 0.5, spin = t * 0.35 + e.seed;
          var gy3 = (c[0] + c[1] + c[2]) / 3, VD = fl ? [1, 1, 1, 1] : [gy3 * 0.45 + c[0] * 0.15, gy3 * 0.45 + c[1] * 0.15, gy3 * 0.45 + c[2] * 0.15, 1], VK = fl ? [1, 1, 1, 1] : [gy3 * 0.28 + c[0] * 0.06, gy3 * 0.28 + c[1] * 0.06, gy3 * 0.28 + c[2] * 0.06, 1], VG = [c[0] * 0.55, c[1] * 0.6, c[2] * 0.45, 1], VS = [c2[0] * 0.7, c2[1] * 0.45 + 0.04, c2[2] * 0.45 + 0.04, 1];
          ED(sph, M4.trs(x, vy, z, spin, VR * 1.9 * sq, VR * 1.9 / sq, VR * 1.9 * sq), VG, 0.12 + 0.3 * pu + gl, 0);   // (the glowing membrane)
          var fib = function (k, n) { var a1 = k * 2.39996 + spin, a2 = Math.acos(1 - 2 * (k + 0.5) / n); return [Math.sin(a2) * Math.cos(a1), Math.cos(a2), Math.sin(a2) * Math.sin(a1)]; };
          for (var k = 0; k < 40; k++) { var u = fib(k, 40), kr = 0.3 + (k % 3) * 0.035;   // the knobs of the capsid
            ED(sph, M4.trs(x + u[0] * VR * 0.8 * sq, vy + u[1] * VR * 0.8 / sq, z + u[2] * VR * 0.8 * sq, k, kr, kr * 0.75, kr, Math.acos(u[1])), k % 4 ? VD : VK, gl * 0.3, 0); }
          for (var k2 = 0; k2 < 18; k2++) { var v = fib(k2 + 0.5, 18), ph = 0.88 + 0.12 * Math.sin(t * 4 + k2), yaw = Math.atan2(v[0], v[2]), pit = Math.acos(Math.max(-1, Math.min(1, v[1])));
            var L1 = VR + 0.13 * ph, L2 = VR + 0.3 * ph;   // a spike protein: a stalk and a crowned club head
            ED(cyl, M4.trs(x + v[0] * L1, vy + v[1] * L1, z + v[2] * L1, yaw, 0.045, 0.26 * ph, 0.045, pit), VK, 0, 0);
            ED(sph, M4.trs(x + v[0] * L2, vy + v[1] * L2, z + v[2] * L2, yaw, 0.15, 0.11, 0.15, pit), VS, 0.12 + 0.25 * pu, 0); }
          for (var bi = 0; bi < 4; bi++) { var ba = t * 0.9 + bi * 1.571, bry = vy + Math.sin(t * 1.3 + bi) * 0.35;
            ED(box, M4.trs(x + Math.cos(ba) * 1.2, bry, z + Math.sin(ba) * 1.2, ba + t, 0.06, 0.11, 0.02, t * 2 + bi), bi % 2 ? VG : [0.08, 0.09, 0.1, 1], bi % 2 ? 0.8 : 0); }
          break;
        case 'worm':
          // (v192) one long armoured body that follows the ground it has crossed - eleven tapering segments in alternating bands, a
          //  glowing ring at every joint and data shards along its back - humping forward like an inchworm; a big head with glowing
          //  eyes under angry brows, a snapping jaw full of teeth and two antennae flashing like network lights; a tail spike
          var tr = e.trail, NS = 11, pts = [], hurry = e.state === 'chase' ? 1 : 0.45, NEON = fl ? [1, 1, 1, 1] : [c[0] * 0.2, c[1] * 0.42, c[2] * 0.15, 1], DK = [c2[0] * 0.16 + 0.03, c2[1] * 0.16 + 0.03, c2[2] * 0.16 + 0.03, 1];
          C = fl ? [1, 1, 1, 1] : [c[0] * 0.15 + 0.035, c[1] * 0.15 + 0.04, c[2] * 0.12 + 0.03, 1];   // (v198) dark wet chitin, a faint green glow in the joints
          for (var w = 0; w <= NS + 1; w++) { var q = tr[w * 2]; if (!q) { var bk = w * 0.2; q = [x - fx * bk, y, z - fz * bk]; } pts.push(q); }
          var hump = function (w) { return Math.max(0, Math.sin(t * 7 * (0.6 + hurry * 0.6) - w * 0.8)) * 0.24 * hurry + Math.sin(t * 2 + w) * 0.02; };
          var segY = function (w) { var r = 0.34 * (1 - w / (NS + 4)) + 0.07; return [r, pts[w][1] + r * 0.95 + hump(w)]; };
          for (var w2 = NS; w2 >= 1; w2--) {
            var q2 = pts[w2], qn = pts[w2 - 1], sa = Math.atan2(qn[0] - q2[0], qn[2] - q2[2]); if (!isFinite(sa) || (qn[0] === q2[0] && qn[2] === q2[2])) sa = ry;
            var A2 = segY(w2), B2 = segY(w2 - 1), r2 = A2[0], yy = A2[1], pit = -Math.atan2(B2[1] - yy, 0.2);
            ED(sph, M4.trs(q2[0], yy, q2[2], sa, r2 * 1.08, r2, r2 * 1.45, pit), w2 % 2 ? C : DK, gl * 0.4, 0);
            ED(sph, M4.trs(q2[0], yy - r2 * 0.35, q2[2], sa, r2 * 0.9, r2 * 0.55, r2 * 1.3, pit), [0.36, 0.3, 0.24, 1], 0, 0);   // (a pale, ribbed belly)
            [-1, 1].forEach(function (sd) { var lph = Math.sin(t * 14 * hurry + w2 * 1.3 + sd) * 0.35, cs = Math.cos(sa), sn = Math.sin(sa);   // (a pair of short legs on every segment)
              ED(cyl, M4.trs(q2[0] + cs * sd * r2 * 0.62, yy - r2 * 0.62, q2[2] - sn * sd * r2 * 0.62, sa, 0.026, r2 * 0.75, 0.026, lph, sd * 0.85), DK, 0, 0); });
            ED(cyl, M4.trs((q2[0] + qn[0]) / 2, (yy + B2[1]) / 2, (q2[2] + qn[2]) / 2, sa, r2 * 0.93, 0.05, r2 * 0.93, Math.PI / 2 + pit), NEON, 0.25 + 0.2 * Math.sin(t * 3 - w2 * 0.7), 0);   // (the glow seeping from the joint)
            if (w2 < NS) ED(cone, M4.trs(q2[0], yy + r2 * 0.92, q2[2], sa, r2 * 0.16, r2 * 0.5, r2 * 0.3, -0.5), [0.06, 0.06, 0.05, 1], 0, 0);   // (a dorsal spine)
          }
          var tq = pts[NS + 1], tl0 = pts[NS], tA = segY(NS), tsa = Math.atan2(tl0[0] - tq[0], tl0[2] - tq[2]) || ry;
          ED(cone, M4.trs(tq[0], tA[1], tq[2], tsa, 0.12, 0.42, 0.12, -Math.PI / 2), DK, gl * 0.3, 0);   // (the tail spike, pointing back)
          // (v198) the head: an armoured dome of overlapping plates; at the front a round lamprey mouth ringed with hooked teeth that opens
          //  as it closes in, a pair of pincer mandibles either side, clusters of small glossy black eyes, two long segmented feelers
          var hy = y + 0.5 + hump(0), gape = e.state === 'chase' ? 0.6 + 0.4 * Math.sin(t * 9 + e.seed) : 0.35 + 0.1 * Math.sin(t * 2 + e.seed);
          var hp = function (ox, oy, oz) { return [x + rx * ox + fx * oz, hy + oy, z + rz * ox + fz * oz]; };
          ED(sph, M4.trs(x, hy, z, ry, 0.56, 0.5, 0.64), C, gl, 0);   // the head
          for (var pl2 = 0; pl2 < 3; pl2++) { var PP = hp(0, 0.16 - pl2 * 0.02, -0.1 + pl2 * 0.17); ED(sph, M4.trs(PP[0], PP[1], PP[2], ry, 0.52 - pl2 * 0.06, 0.3, 0.32, -0.25), DK, gl * 0.3, 0); }   // (its armour plates)
          var MP = hp(0, -0.04, 0.55); ED(tor, M4.trs(MP[0], MP[1], MP[2], ry, 0.27 + gape * 0.05, 0.27 + gape * 0.05, 0.27, Math.PI / 2), [0.28, 0.12, 0.12, 1], 0, 0);   // (the lip)
          ED(cyl, M4.trs(MP[0] - fx * 0.03, MP[1], MP[2] - fz * 0.03, ry, 0.36 * (0.6 + gape * 0.4), 0.02, 0.36 * (0.6 + gape * 0.4), Math.PI / 2), [0.35, 0.03, 0.06, 1], 0.35 + gape * 0.3, 0);   // (the throat)
          for (var tk = 0; tk < 10; tk++) { var ta = tk / 10 * 6.283 + 0.3, tr2 = 0.12 + gape * 0.05, TX = Math.cos(ta) * tr2, TY = Math.sin(ta) * tr2, TP = hp(TX, -0.04 + TY, 0.58);
            ED(cone, M4.trs(TP[0], TP[1], TP[2], ry, 0.03, 0.1, 0.03, 0, ta + Math.PI / 2), [0.9, 0.86, 0.72, 1], 0.05, 0); }   // (hooked teeth, pointing in)
          [-1, 1].forEach(function (sd) {
            var MD = hp(sd * 0.3, -0.2, 0.45), snap = sd * (0.35 + gape * 0.4);   // (a mandible)
            ED(cone, M4.trs(MD[0], MD[1], MD[2], ry + snap, 0.07, 0.36, 0.05, Math.PI / 2 + 0.2), [0.12, 0.1, 0.07, 1], 0, 0);
            for (var ey = 0; ey < 3; ey++) { var EP = hp(sd * (0.2 + ey * 0.07), 0.2 - ey * 0.05, 0.47 - ey * 0.1); ED(sph, M4.trs(EP[0], EP[1], EP[2], 0, 0.055 - ey * 0.01, 0.055 - ey * 0.01, 0.055 - ey * 0.01), [0.02, 0.02, 0.03, 1], 0, 0);
              ED(sph, M4.trs(EP[0] + fx * 0.03, EP[1] + 0.015, EP[2] + fz * 0.03, 0, 0.015, 0.015, 0.015), [0.9, 0.2, 0.2, 1], 0.7 + (e.state === 'chase' ? 0.3 : 0)); }   // (glossy black eyes, a red glint)
            var sw2 = Math.sin(t * 3 + sd * 2) * 0.2;
            for (var fs = 0; fs < 4; fs++) { var FA = hp(sd * (0.14 + fs * 0.06), 0.42 + fs * 0.13, 0.32 + fs * 0.14 + sw2 * fs * 0.05);   // (a feeler, in segments)
              ED(cyl, M4.trs(FA[0], FA[1], FA[2], ry, 0.022 - fs * 0.003, 0.15, 0.022 - fs * 0.003, -0.75 + sw2, sd * 0.4), DK, 0, 0); } });
          break;
        case 'trojan':
          if (e.disguised) {
            ED(rb, M4.trs(x, y + 0.6, z, ry, 1.2, 1.2, 1.2), [0.95, 0.3, 0.45, 1], 0, 0);
            ED(box, M4.trs(x, y + 0.6, z, ry, 1.24, 1.24, 0.22), [1, 0.85, 0.3, 1], 0.2);
            ED(box, M4.trs(x, y + 0.6, z, ry, 0.22, 1.24, 1.24), [1, 0.85, 0.3, 1], 0.2);
            ED(tor, M4.trs(x, y + 1.32, z, ry, 0.5, 0.5, 0.5, 1.2), [1, 0.85, 0.3, 1], 0.3);
            break;
          }
          // (v193) the Trojan horse itself: a wooden horse of planks on a wheeled platform, a hatch in its flank leaking green light where
          //  the malware hides, a dark mane, glowing eyes
          var WD = fl ? [1, 1, 1, 1] : [0.55, 0.33, 0.17, 1], WD2 = [0.42, 0.24, 0.12, 1], WD3 = [0.3, 0.17, 0.08, 1], ty0 = y + 1.25 + bob * 0.3, roll = e.state === 'chase' ? t * 6 : 0;
          ED(rb, M4.trs(x, y + 0.28, z, ry, 1.2, 0.18, 2.3), WD3, 0, 3);   // the platform
          [[-0.62, 0.8], [0.62, 0.8], [-0.62, -0.8], [0.62, -0.8]].forEach(function (w) { ED(cyl, M4.trs(x + rx * w[0] + fx * w[1], y + 0.25, z + rz * w[0] + fz * w[1], ry, 0.42, 0.1, 0.42, roll, Math.PI / 2), [0.25, 0.15, 0.08, 1], 0, 0); ED(cyl, M4.trs(x + rx * w[0] * 1.06 + fx * w[1], y + 0.25, z + rz * w[0] * 1.06 + fz * w[1], ry, 0.12, 0.12, 0.12, 0, Math.PI / 2), [0.15, 0.15, 0.17, 1], 0, 9); });
          for (var lg = 0; lg < 4; lg++) { var lx = lg % 2 ? 0.3 : -0.3, lz = lg < 2 ? 0.62 : -0.62; ED(rb, M4.trs(x + rx * lx + fx * lz, y + 0.72, z + rz * lx + fz * lz, ry, 0.2, 0.78, 0.2), WD2, 0, 3); }
          ED(rb, M4.trs(x, ty0, z, ry, 0.85, 0.75, 1.75), WD, gl, 3);   // the barrel of the body
          for (var pl = 0; pl < 5; pl++) ED(box, M4.trs(x, ty0 - 0.3 + pl * 0.15, z, ry, 0.87, 0.012, 1.77), WD3, 0);   // (plank seams)
          ED(box, M4.trs(x + rx * 0.44, ty0, z, ry, 0.03, 0.42, 0.6), [0.06, 0.05, 0.04, 1], 0);   // the hatch
          ED(box, M4.trs(x + rx * 0.455, ty0, z, ry, 0.02, 0.34, 0.5), [0.2, 1, 0.4, 1], 0.4 + 0.4 * Math.abs(Math.sin(t * 3 + e.seed)));   // (the light inside)
          ED(rb, M4.trs(x + fx * 0.95, ty0 + 0.55, z + fz * 0.95, ry, 0.42, 0.95, 0.45, -0.45), WD, gl, 3);   // the neck
          ED(rb, M4.trs(x + fx * 1.32, ty0 + 0.98, z + fz * 1.32, ry, 0.42, 0.42, 0.82, 0.25), WD, gl, 3);   // the head
          ED(rb, M4.trs(x + fx * 1.7, ty0 + 0.86, z + fz * 1.7, ry, 0.34, 0.26, 0.3, 0.25), WD2, gl, 3);   // (the muzzle)
          for (var mn = 0; mn < 6; mn++) ED(box, M4.trs(x + fx * (0.72 + mn * 0.12), ty0 + 0.62 + mn * 0.12, z + fz * (0.72 + mn * 0.12), ry, 0.1, 0.26, 0.12, -0.45), [0.12, 0.08, 0.06, 1], 0);   // (the mane)
          [-1, 1].forEach(function (sd) { ED(cone, M4.trs(x + rx * sd * 0.13 + fx * 1.12, ty0 + 1.3, z + rz * sd * 0.13 + fz * 1.12, ry, 0.1, 0.24, 0.07), WD2, 0); });   // (ears)
          ED(rb, M4.trs(x - fx * 0.95, ty0 + 0.1, z - fz * 0.95, ry, 0.14, 0.7, 0.14, 0.5 + Math.sin(t * 4) * 0.15), [0.12, 0.08, 0.06, 1], 0, 3);   // (the tail)
          [-1, 1].forEach(function (sd) { ED(box, M4.trs(x + rx * sd * 0.215 + fx * 1.45, ty0 + 1.08, z + rz * sd * 0.215 + fz * 1.45, ry, 0.02, 0.05, 0.16, 0.25), [1, 0.35, 0.08, 1], 0.7 + 0.3 * Math.sin(t * 5 + sd)); });   // (v198) embers glowing through the eye-slits
          break;
        case 'spyware':   // (v193) a sleek surveillance drone: a shell with four arms and spinning rotors, a big camera lens that turns to watch
          //  you - its iris glowing - a blinking red recording light and a whip antenna
          var sy0 = y + 0.6 + bob, tilt = e.state === 'chase' ? 0.18 : 0.05;
          ED(sph, M4.trs(x, sy0, z, ry, 0.95, 0.42, 1.05, tilt), C, gl, 9);
          ED(sph, M4.trs(x, sy0 + 0.12, z, ry, 0.7, 0.22, 0.78, tilt), [0.32, 0.36, 0.44, 1], 0, 9);   // (the canopy)
          [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (o, oi) { var ox = o[0] * 0.62, oz = o[1] * 0.62, ax = x + rx * ox + fx * oz, az = z + rz * ox + fz * oz;
            ED(box, M4.trs((x + ax) / 2, sy0 + 0.05, (z + az) / 2, ry + Math.atan2(ox, oz), 0.08, 0.06, 0.9), [0.16, 0.18, 0.22, 1], 0, 9);
            ED(cyl, M4.trs(ax, sy0 + 0.12, az, 0, 0.12, 0.16, 0.12), [0.1, 0.1, 0.12, 1], 0, 9);
            ED(cyl, M4.trs(ax, sy0 + 0.22, az, t * 30 + oi, 0.62, 0.015, 0.62), [0.55, 0.6, 0.7, 0.35], 0, 9);   // (rotor blur)
            ED(box, M4.trs(ax, sy0 + 0.23, az, t * 30 + oi, 0.6, 0.02, 0.05), [0.2, 0.22, 0.26, 1], 0, 9); });
          ED(cyl, M4.trs(x + fx * 0.55, sy0 - 0.08, z + fz * 0.55, ry, 0.42, 0.18, 0.42, Math.PI / 2), [0.1, 0.11, 0.13, 1], 0, 9);   // the lens barrel
          ED(sph, M4.trs(x + fx * 0.65, sy0 - 0.08, z + fz * 0.65, ry, 0.36, 0.36, 0.16), [0.04, 0.06, 0.1, 1], 0.1, 9);   // (the glass)
          ED(sph, M4.trs(x + fx * 0.71, sy0 - 0.08, z + fz * 0.71, ry, 0.2, 0.2, 0.08), [c2[0], c2[1], c2[2], 1], 0.9 + 0.1 * Math.sin(t * 8));   // (its iris)
          ED(sph, M4.trs(x + fx * 0.74 + rx * 0.07, sy0 - 0.02, z + fz * 0.74 + rz * 0.07, ry, 0.05, 0.05, 0.03), [1, 1, 1, 1], 1);   // (a glint)
          ED(sph, M4.trs(x + rx * 0.4 + fx * 0.35, sy0 + 0.2, z + rz * 0.4 + fz * 0.35, 0, 0.07, 0.07, 0.07), (Math.floor(t * 2) % 2) ? [1, 0.1, 0.1, 1] : [0.3, 0.05, 0.05, 1], (Math.floor(t * 2) % 2) ? 1 : 0);   // (REC)
          ED(cyl, M4.trs(x - fx * 0.4, sy0 + 0.45, z - fz * 0.4, ry, 0.02, 0.6, 0.02, -0.3 + Math.sin(t * 3) * 0.1), [0.1, 0.1, 0.12, 1], 0, 9);
          ED(sph, M4.trs(x - fx * 0.5, sy0 + 0.75, z - fz * 0.5, 0, 0.06, 0.06, 0.06), [c2[0], c2[1], c2[2], 1], 1);
          break;
        case 'adware':   // (v193) a pop-up window come to life: a framed window with its title bar and three buttons, a cartoon face on its
          //  screen grinning over a flashing BUY NOW banner, a cursor arm waving, little pop-ups orbiting it
          var ay = y + 0.9 + Math.abs(Math.sin(t * 3 + e.seed)) * 0.4, wob = Math.sin(t * 5 + e.seed) * 0.12, ar = ry + wob, ac = Math.cos(ar), as = -Math.sin(ar), af = [Math.sin(ar), Math.cos(ar)];
          var adC = [[1, 0.9, 0.2, 1], [1, 0.3, 0.75, 1], [0.25, 0.95, 1, 1], [0.5, 1, 0.3, 1]][Math.floor(t * 3 + e.seed) % 4];
          ED(rb, M4.trs(x, ay, z, ar, 1.8, 1.3, 0.2), fl ? C : [0.16, 0.17, 0.2, 1], gl, 0);   // the frame (a dark bezel)
          ED(box, M4.trs(x, ay + 0.53, z, ar, 1.78, 0.24, 0.22), [0.22, 0.38, 0.9, 1], 0.25);   // the title bar
          [[0.75, [1, 0.25, 0.25, 1]], [0.55, [1, 0.8, 0.2, 1]], [0.35, [0.3, 0.85, 0.35, 1]]].forEach(function (bt) { ED(box, M4.trs(x + ac * bt[0] + af[0] * 0.12, ay + 0.53, z + as * bt[0] + af[1] * 0.12, ar, 0.14, 0.14, 0.04), bt[1], 0.6); });
          ED(box, M4.trs(x + af[0] * 0.1, ay - 0.08, z + af[1] * 0.1, ar, 1.6, 0.92, 0.03), [0.94, 0.95, 0.97, 1], 0.55);   // the screen (a lit white page)
          ED(box, M4.trs(x + af[0] * 0.12, ay - 0.4, z + af[1] * 0.12, ar, 1.5, 0.14, 0.02), adC, 1.0);   // (the flashing banner)
          // (v198) no face: a scam advert - a photo panel, lines of text, a huge flashing DOWNLOAD button and a tiny fake close box; the
          //  mouse pointer hovers over the button, tapping it
          var sp = function (ox, oy, d) { return [x + ac * ox + af[0] * d, ay + oy, z + as * ox + af[1] * d]; };
          var Q1 = sp(-0.42, 0.06, 0.12); ED(box, M4.trs(Q1[0], Q1[1], Q1[2], ar, 0.6, 0.48, 0.02), [0.85, 0.55, 0.25, 1], 0.5);   // (the photo)
          var Q1b = sp(-0.42, -0.02, 0.13); ED(sph, M4.trs(Q1b[0], Q1b[1], Q1b[2], ar, 0.3, 0.22, 0.02), [0.95, 0.85, 0.3, 1], 0.7);
          for (var tl3 = 0; tl3 < 3; tl3++) { var QT = sp(0.33, 0.22 - tl3 * 0.1, 0.12); ED(box, M4.trs(QT[0], QT[1], QT[2], ar, 0.62 - tl3 * 0.12, 0.045, 0.02), [0.82, 0.84, 0.88, 1], 0.4); }
          var pressed = Math.sin(t * 6) > 0.6, Q2 = sp(0.33, -0.12, 0.12); ED(rb, M4.trs(Q2[0], Q2[1], Q2[2], ar, 0.62, 0.16, 0.03), pressed ? [0.4, 1, 0.45, 1] : [0.15, 0.75, 0.25, 1], pressed ? 1 : 0.6, 0);   // (DOWNLOAD)
          var Q3 = sp(0.74, 0.32, 0.12); ED(box, M4.trs(Q3[0], Q3[1], Q3[2], ar, 0.07, 0.07, 0.02), [0.55, 0.56, 0.6, 1], 0.2);   // (the fake close box)
          var tap = Math.max(0, Math.sin(t * 6)) * 0.06, Q4 = sp(0.5, -0.24 - tap, 0.28);   // the pointer
          ED(cone, M4.trs(Q4[0], Q4[1], Q4[2], ar, 0.09, 0.2, 0.03, 0, 0.5), [1, 1, 1, 1], 0.4); ED(box, M4.trs(Q4[0] + ac * 0.06, Q4[1] - 0.12, Q4[2] + as * 0.06, ar, 0.04, 0.1, 0.03, 0, 0.5), [1, 1, 1, 1], 0.4);
          for (var pp = 0; pp < 3; pp++) { var pa = t * 1.3 + pp * 2.09, pr = 1.5; ED(rb, M4.trs(x + Math.cos(pa) * pr, ay + 0.2 + Math.sin(t * 3 + pp) * 0.3, z + Math.sin(pa) * pr, -pa, 0.42, 0.3, 0.05), [0.92, 0.93, 0.96, 1], 0.2, 0);
            ED(box, M4.trs(x + Math.cos(pa) * pr, ay + 0.31 + Math.sin(t * 3 + pp) * 0.3, z + Math.sin(pa) * pr, -pa, 0.42, 0.07, 0.06), [0.22, 0.38, 0.9, 1], 0.3); }
          break;
        case 'ransomware': case 'megaware':
          // (v193) a hulking armoured enforcer: plated torso in dark steel with gold trim, a hunched head with a glowing visor, heavy
          //  shoulder plates, chains wound round its forearms ending in fists like weights, a big gold padlock glowing on its chest
          var sc = s / 1.8, by = y + 1.65 * sc + bob * 0.5, lean = e.wind > 0 ? -0.35 : 0.08, PLT = fl ? [1, 1, 1, 1] : [0.12, 0.125, 0.14, 1], GLD = [c2[0] * 0.72, c2[1] * 0.6, c2[2] * 0.35, 1], RIM = [c[0] * 1.2, c[1] * 1.2, c[2] * 1.2, 1];
          C = fl ? [1, 1, 1, 1] : [c[0] * 0.38 + 0.03, c[1] * 0.3 + 0.02, c[2] * 0.3 + 0.02, 1];   // (v198) gunmetal and oxblood armour, brass, not toy colours
          var rot = function (ox, oy, oz) { return [x + rx * ox * sc + fx * oz * sc, by + oy * sc, z + rz * ox * sc + fz * oz * sc]; };
          var P0 = rot(0, 0, 0); ED(rb, M4.trs(P0[0], P0[1], P0[2], ry, 1.95 * sc, 1.65 * sc, 1.3 * sc, lean), PLT, gl, 9);   // the torso
          var P1 = rot(0, 0.05, 0.62); ED(rb, M4.trs(P1[0], P1[1], P1[2], ry, 1.55 * sc, 1.35 * sc, 0.2 * sc, lean), C, gl, 3);   // (the chest plate)
          [-0.55, 0.55].forEach(function (oy) { var P2 = rot(0, oy, 0.7); ED(box, M4.trs(P2[0], P2[1], P2[2], ry, 1.6 * sc, 0.06 * sc, 0.06 * sc), GLD, 0.35); });   // (gold trim)
          var P3 = rot(0, 1.2, 0.25); ED(rb, M4.trs(P3[0], P3[1], P3[2], ry, 1.0 * sc, 0.75 * sc, 0.95 * sc, 0.15), PLT, gl, 9);   // the head, hunched forward
          var P4 = rot(0, 1.22, 0.72); ED(box, M4.trs(P4[0], P4[1], P4[2], ry, 0.8 * sc, 0.16 * sc, 0.06 * sc), [1, 0.15 + wind * 0.5, 0.1, 1], 1);   // (the visor)
          var P5 = rot(0, 0.95, 0.66); ED(box, M4.trs(P5[0], P5[1], P5[2], ry, 0.5 * sc, 0.12 * sc, 0.05 * sc), [0.08, 0.08, 0.09, 1], 0);   // (the grille)
          var arm = e.wind > 0 ? 1.6 : Math.sin(t * 4) * 0.2;
          [-1, 1].forEach(function (sd) {
            var SP = rot(sd * 1.12, 0.75, 0.05); ED(rb, M4.trs(SP[0], SP[1], SP[2], ry, 0.95 * sc, 0.5 * sc, 1.0 * sc, 0, -sd * 0.25), C, gl, 3);   // shoulder plate
            var SPt = rot(sd * 1.12, 1.02, 0.05); ED(box, M4.trs(SPt[0], SPt[1], SPt[2], ry, 0.8 * sc, 0.05 * sc, 0.85 * sc, 0, -sd * 0.25), GLD, 0.3);
            var AP = rot(sd * 1.3, 0.0, 0); ED(rb, M4.trs(AP[0], AP[1], AP[2], ry, 0.55 * sc, 1.45 * sc, 0.55 * sc, -arm * 0.5), PLT, gl, 9);   // the arm
            for (var ch = 0; ch < 4; ch++) { var CP = rot(sd * 1.3 + 0.0, -0.25 - ch * 0.18 + arm * 0.1, arm * 0.25); ED(tor, M4.trs(CP[0], CP[1], CP[2], ry + ch * 1.2, 0.62 * sc, 0.62 * sc, 0.62 * sc, ch % 2 ? Math.PI / 2 : 0), [0.55, 0.56, 0.6, 1], 0.1, 9); }   // (chain wound round it)
            var FP = rot(sd * 1.32, -0.85 + arm * 0.3, arm * 0.3); ED(sph, M4.trs(FP[0], FP[1], FP[2], 0, 0.62 * sc, 0.62 * sc, 0.62 * sc), [0.16, 0.16, 0.19, 1], 0, 9);   // the fist
            var LP = rot(sd * 0.5, -1.15, 0); ED(rb, M4.trs(LP[0], y + 0.5 * sc, LP[2], ry, 0.55 * sc, 1.0 * sc, 0.62 * sc), PLT, 0, 9);   // legs
            ED(rb, M4.trs(LP[0] + fx * 0.12 * sc, y + 0.12 * sc, LP[2] + fz * 0.12 * sc, ry, 0.62 * sc, 0.24 * sc, 0.85 * sc), [0.1, 0.1, 0.12, 1], 0, 9); });
          // the padlock on its chest: shackle, body, keyhole
          var KP = rot(0, 0.38, 0.8); ED(tor, M4.trs(KP[0], KP[1], KP[2], ry, 0.45 * sc, 0.45 * sc, 0.45 * sc, Math.PI / 2), [0.75, 0.76, 0.8, 1], 0.2, 9);
          var KB = rot(0, 0.0, 0.8); ED(rb, M4.trs(KB[0], KB[1], KB[2], ry, 0.68 * sc, 0.55 * sc, 0.16 * sc), GLD, 0.12 + 0.1 * Math.sin(t * 3), 9);
          for (var rv = 0; rv < 8; rv++) { var RV = rot((rv % 4 - 1.5) * 0.42, rv < 4 ? 0.6 : -0.6, 0.73); ED(sph, M4.trs(RV[0], RV[1], RV[2], 0, 0.07 * sc, 0.07 * sc, 0.05 * sc), [0.3, 0.3, 0.32, 1], 0, 9); }   // (rivets)
          var KH = rot(0, 0.0, 0.89); ED(sph, M4.trs(KH[0], KH[1] + 0.06 * sc, KH[2], ry, 0.1 * sc, 0.1 * sc, 0.04), [0.08, 0.04, 0.02, 1], 0); ED(box, M4.trs(KH[0], KH[1] - 0.06 * sc, KH[2], ry, 0.06 * sc, 0.16 * sc, 0.04), [0.08, 0.04, 0.02, 1], 0);
          if (e.type === 'megaware') { ED(tor, M4.trs(x, by + 2.2 * sc, z, t, 1.1 * sc, 1.1 * sc, 1.1 * sc), [1, 0.23, 0.23, 1], 1); for (var mk = 0; mk < 6; mk++) { var ma = mk / 6 * 6.283 + t; ED(box, M4.trs(x + Math.cos(ma) * 3.6, by + 1 + Math.sin(t * 2 + mk) * 0.6, z + Math.sin(ma) * 3.6, t * 2, 0.5, 0.5, 0.5), mk % 2 ? [1, 0.23, 0.23, 1] : [0.1, 0.9, 1, 1], 1); } }
          break;
        case 'rootkit':
          var ky = y + 1.0 + bob, al = inv ? 0.25 : 1;
          for (var rk = 0; rk < 3; rk++) ED(oct, M4.trs(x, ky + rk * 0.15, z, t * (rk % 2 ? -1 : 1) + rk, 0.9 - rk * 0.2, 1.4 - rk * 0.3, 0.9 - rk * 0.2), rk === 1 ? C2 : C, rk === 1 ? 0.8 : gl + (inv ? 0.6 : 0), 0);
          ED(sph, M4.trs(x, ky + 0.15, z, t, 0.32, 0.32, 0.32), [0.2, 1, 0.95, 1], 0.6 + 0.4 * Math.sin(t * 4));   // (v198) a cold core, no eyes
          for (var rt = 0; rt < 5; rt++) { var ra = rt * 1.2566 + t * 0.4; ED(cone, M4.trs(x + Math.cos(ra) * 0.5, ky - 0.75, z + Math.sin(ra) * 0.5, ra, 0.1, 0.7, 0.1, Math.PI + 0.35 * Math.cos(ra), 0.35 * Math.sin(ra)), [0.1, 0.06, 0.18, 1], 0, 0); }   // (roots, digging in)
          break;
        case 'botnet':
          ED(cyl, M4.trs(x, y + 0.4, z, 0, 1.6, 0.8, 1.6), [0.3, 0.33, 0.4, 1], 0, 9);
          ED(rb, M4.trs(x, y + 1.9, z, t * 0.3, 1.1, 2.4, 1.1), C, gl, 9);
          for (var bl = 0; bl < 4; bl++) ED(box, M4.trs(x, y + 1.0 + bl * 0.5, z, t * 0.3, 1.14, 0.08, 1.14), [1, 0.23, 0.23, 1], (Math.sin(t * 6 + bl) > 0) ? 1 : 0.2);
          ED(cone, M4.trs(x, y + 3.6, z, 0, 0.3, 1.2, 0.3), [0.7, 0.72, 0.8, 1], 0, 9);
          ED(tor, M4.trs(x, y + 4.0, z, t * 3, 0.8, 0.8, 0.8, 1.2), [1, 0.3, 0.3, 1], 1);
          ED(sph, M4.trs(x, y + 4.3, z, 0, 0.22, 0.22, 0.22), [1, 0.2, 0.2, 1], 1);
          break;
        case 'bot':
          var oy = y + 0.3 + bob;
          ED(rb, M4.trs(x, oy, z, ry, 0.55, 0.42, 0.5), C, gl, 3);
          ED(box, M4.trs(x + fx * 0.26, oy + 0.03, z + fz * 0.26, ry, 0.36, 0.16, 0.02), e.node && e.node.alive ? [1, 0.2, 0.2, 1] : [0.3, 0.3, 0.3, 1], 1);
          ED(cyl, M4.trs(x, oy + 0.3, z, t * 30, 0.35, 0.02, 0.35), [0.7, 0.7, 0.75, 1], 0, 9);
          break;
      }
      if (e.stun > 0 && !sh) for (var st = 0; st < 3; st++) { var sa = t * 4 + st * 2.09; ED(oct, M4.trs(x + Math.cos(sa) * 0.6 * s, e.y + 1.9 * s + 0.4, z + Math.sin(sa) * 0.6 * s, t * 3, 0.12, 0.18, 0.12), [1, 0.9, 0.3, 1], 1); }
    }
    if (sh) return;
    // held weapon
    var p = A.player; if (A.mode() === 'play' || A.mode() === 'panel') drawWeapon(p, g, t);
    // security patches
    pops.forEach(function (pk) {
      var py = pk.y + Math.sin(t * 3 + pk.x) * 0.2;
      ED(rb, M4.trs(pk.x, py, pk.z, t * 2, 0.75, 0.75, 0.75), [1, 1, 1, 1], 0.4, 3);
      ED(box, M4.trs(pk.x, py, pk.z, t * 2, 0.5, 0.15, 0.8), [0.2, 0.9, 0.4, 1], 1);
      ED(box, M4.trs(pk.x, py, pk.z, t * 2, 0.15, 0.5, 0.8), [0.2, 0.9, 0.4, 1], 1);
    });
    // projectiles
    shots.forEach(function (s) { var r = s.r;
      if (s.ad) { var sw = t * 3 + s.x; ED(box, M4.trs(s.x, s.y, s.z, sw, 0.9, 0.62, 0.06), [0.93, 0.94, 0.97, 1], 0.3); ED(box, M4.trs(s.x, s.y + 0.25, s.z, sw, 0.92, 0.13, 0.08), [0.22, 0.38, 0.9, 1], 0.5); ED(box, M4.trs(s.x + Math.cos(sw) * 0.36, s.y + 0.25, s.z - Math.sin(sw) * 0.36, sw, 0.1, 0.1, 0.1), [1, 0.25, 0.25, 1], 0.8); ED(box, M4.trs(s.x, s.y - 0.06, s.z, sw, 0.7, 0.2, 0.08), [1, 0.85, 0.2, 1], 1); return; }   // (a pop-up window, flying)
      ED(s.from === 'p' ? oct : sph, M4.trs(s.x, s.y, s.z, t * 12, r, r * (s.from === 'p' ? 1.4 : 1), r), [s.col[0], s.col[1], s.col[2], 1], 1); });
  }
  function drawWeapon(p, g, t) {
    var R = A.R, M4 = BC.M4, mc = R.meshCache, box = mc.box, cyl = mc.cyl, sph = mc.sphere, tor = mc.torus, rb = mc.rbox || box;
    var w = WBY[g.wpn], c = hx(w.col), C = [c[0], c[1], c[2], 1], dark = [0.13, 0.15, 0.2, 1], metal = [0.55, 0.6, 0.7, 1];
    var sc = (G().look.scale || 1), K = 1.5 * sc;
    var locked = atk.lock > 0 && atk.lockW === w.id, glow = locked ? 0.1 : 1;
    if (locked) C = [0.4, 0.4, 0.45, 1];
    if (p.handMW) { inHand(p.handMW, w, C, dark, metal, glow, K, c); return; }
    var ry = p.ry, fx = Math.sin(ry), fz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);
    // the weapon sits in the character's right hand (the arm is posed by holdPose)
    var hx0 = p.x + rx * 0.72 * sc + fx * 0.3 * sc, hz0 = p.z + rz * 0.72 * sc + fz * 0.3 * sc, hy = p.y + 0.95 * sc;
    if (p.handW) { hx0 = p.handW[0]; hy = p.handW[1]; hz0 = p.handW[2]; }
    function at(f, u, r) { return [hx0 + fx * f + rx * r, hy + u, hz0 + fz * f + rz * r]; }
    if (w.kind === 'melee') {
      var sw = atk.swing > 0 ? 1 - atk.swing / 0.28 : -1;
      var yaw = ry + (sw >= 0 ? 1.5 - sw * 3.0 : 0.15), pit = sw >= 0 ? 0.15 : 0.85;   // resting: blade up and forward
      var ux = Math.sin(yaw), uz = Math.cos(yaw), L = 1.25 * K, cp = Math.cos(pit), sp = Math.sin(pit);
      var mid = [hx0 + ux * cp * L * 0.55, hy + sp * L * 0.55, hz0 + uz * cp * L * 0.55];
      R.draw(rb, M4.trs(hx0 - ux * cp * 0.12, hy - sp * 0.12, hz0 - uz * cp * 0.12, yaw, 0.12 * K, 0.12 * K, 0.34 * K, -pit), dark, 0, 9);
      R.draw(rb, M4.trs(hx0 + ux * cp * 0.1, hy + sp * 0.1, hz0 + uz * cp * 0.1, yaw, 0.5 * K, 0.1 * K, 0.12 * K, -pit), metal, 0.1, 9);
      R.draw(box, M4.trs(mid[0], mid[1], mid[2], yaw, 0.09 * K, 0.035 * K, L, -pit), C, glow);
      R.draw(box, M4.trs(mid[0], mid[1], mid[2], yaw, 0.16 * K, 0.02 * K, L * 0.98, -pit), [C[0], C[1], C[2], 1], glow * 0.5);
      if (sw >= 0 && sw < 1) for (var i = 0; i < 5; i++) { var ya = yaw + i * 0.22; A.FX.spawn({ x: hx0 + Math.sin(ya) * L * 0.9, y: hy + 0.1, z: hz0 + Math.cos(ya) * L * 0.9, vx: 0, vy: 0, vz: 0, life: 0.15, size: 0.12, grow: -0.5, a: 0.8, col: c, glow: 1 }); }
    } else if (w.kind === 'slam') {
      var s2 = atk.swing > 0 ? 1 - atk.swing / 0.4 : -1, pit2 = s2 >= 0 ? (s2 < 0.45 ? 1.4 : 1.4 - (s2 - 0.45) / 0.55 * 2.2) : 0.9;
      var cp2 = Math.cos(pit2), sp2 = Math.sin(pit2), HL = 1.1 * K;
      var top = [hx0 + fx * cp2 * HL, hy + sp2 * HL, hz0 + fz * cp2 * HL];
      R.draw(cyl, M4.trs((hx0 + top[0]) / 2, (hy + top[1]) / 2, (hz0 + top[2]) / 2, ry, 0.07 * K, HL * 0.5, 0.07 * K, Math.PI / 2 - pit2), [0.5, 0.35, 0.22, 1], 0, 4);
      R.draw(rb, M4.trs(top[0], top[1], top[2], ry, 0.62 * K, 0.42 * K, 0.42 * K, -pit2), dark, 0, 9);
      R.draw(box, M4.trs(top[0], top[1], top[2], ry, 0.66 * K, 0.13 * K, 0.46 * K, -pit2), C, glow);
    } else {
      var q = at(0.25 * K, 0.1, 0);
      R.draw(rb, M4.trs(q[0], q[1], q[2], ry, 0.2 * K, 0.24 * K, 0.62 * K), dark, 0, 9);
      var gr = at(0.05 * K, -0.12 * K, 0); R.draw(rb, M4.trs(gr[0], gr[1], gr[2], ry, 0.12 * K, 0.28 * K, 0.14 * K, 0.25), dark, 0, 9);
      var st = at(0.2 * K, 0.1 + 0.13 * K, 0); R.draw(box, M4.trs(st[0], st[1], st[2], ry, 0.06 * K, 0.04 * K, 0.5 * K), C, glow);
      var mz = at(0.62 * K, 0.1, 0);
      if (w.kind === 'lob') { R.draw(cyl, M4.trs(mz[0], mz[1], mz[2], ry, 0.17 * K, 0.22 * K, 0.17 * K, Math.PI / 2), metal, 0, 9); R.draw(tor, M4.trs(mz[0] + fx * 0.15 * K, mz[1], mz[2] + fz * 0.15 * K, ry, 0.2 * K, 0.2 * K, 0.2 * K, Math.PI / 2), C, glow); }
      else if (w.kind === 'beam') { R.draw(tor, M4.trs(mz[0], mz[1], mz[2], ry, 0.16 * K, 0.16 * K, 0.16 * K, Math.PI / 2), C, glow); R.draw(sph, M4.trs(mz[0] + fx * 0.08 * K, mz[1], mz[2] + fz * 0.08 * K, 0, 0.1 * K, 0.1 * K, 0.1 * K), C, glow); var dsh = at(0.25 * K, 0.1 + 0.2 * K, 0); R.draw(sph, M4.trs(dsh[0], dsh[1], dsh[2], t * 3, 0.1 * K, 0.06 * K, 0.1 * K), C, glow); }
      else if (w.kind === 'pierce') { R.draw(cyl, M4.trs(mz[0] + fx * 0.15 * K, mz[1], mz[2] + fz * 0.15 * K, ry, 0.13 * K, 0.4 * K, 0.13 * K, Math.PI / 2), metal, 0, 9); [0, 0.22, 0.44].forEach(function (o) { R.draw(tor, M4.trs(mz[0] + fx * o * K, mz[1], mz[2] + fz * o * K, ry, 0.17 * K, 0.17 * K, 0.17 * K, Math.PI / 2), C, glow); }); }
      else { R.draw(cyl, M4.trs(mz[0], mz[1], mz[2], ry, 0.07 * K, 0.18 * K, 0.07 * K, Math.PI / 2), metal, 0, 9); R.draw(sph, M4.trs(mz[0] + fx * 0.18 * K, mz[1], mz[2] + fz * 0.18 * K, 0, 0.06 * K, 0.06 * K, 0.06 * K), C, glow); }
    }
  }
  // the weapon in the fist: every part placed in the hand's frame (js/char.js) - G along the grip (the way the thumb points), F out
  //  along the forearm, S across the knuckles - so it follows the arm through every swing, aim and step
  function inHand(m, w, C, dark, metal, glow, K, c) {
    var R = A.R, mc = R.meshCache, box = mc.box, cyl = mc.cyl, sph = mc.sphere, tor = mc.torus, rb = mc.rbox || box;
    function nz(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
    var S = nz([m[0], m[1], m[2]]), F = nz([-m[4], -m[5], -m[6]]), Gp = nz([m[8], m[9], m[10]]), O = [m[12], m[13], m[14]];
    // (a part: centre at o + F*f + Gp*g + S*s; its local x along ax, y along ay, z along az, sized sx sy sz)
    function part(mesh, f, g, s2, ax, ay, az, sx, sy, sz, col, gl, mat) {
      var P = [O[0] + F[0] * f + Gp[0] * g + S[0] * s2, O[1] + F[1] * f + Gp[1] * g + S[1] * s2, O[2] + F[2] * f + Gp[2] * g + S[2] * s2];
      R.draw(mesh, [ax[0] * sx, ax[1] * sx, ax[2] * sx, 0, ay[0] * sy, ay[1] * sy, ay[2] * sy, 0, az[0] * sz, az[1] * sz, az[2] * sz, 0, P[0], P[1], P[2], 1], col, gl, mat); }
    var nF = [-F[0], -F[1], -F[2]];
    if (w.kind === 'melee') {
      // the blade rises from the fist along the grip: handle through the hand, a cross-guard across it, then the glowing blade
      var L = 1.25 * K;
      part(rb, 0, -0.02, 0, S, F, Gp, 0.1 * K, 0.1 * K, 0.36 * K, dark, 0, 9);
      part(rb, 0, 0.16 * K, 0, S, Gp, F, 0.12 * K, 0.08 * K, 0.46 * K, metal, 0.1, 9);
      part(box, 0, 0.2 * K + L / 2, 0, S, F, Gp, 0.035 * K, 0.09 * K, L, C, glow);
      part(box, 0, 0.2 * K + L / 2, 0, S, F, Gp, 0.02 * K, 0.16 * K, L * 0.98, [C[0], C[1], C[2], 1], glow * 0.5);
      if (atk.swing > 0) for (var i = 0; i < 4; i++) { var tq = 0.2 * K + L * (0.55 + i * 0.13); A.FX.spawn({ x: O[0] + Gp[0] * tq, y: O[1] + Gp[1] * tq, z: O[2] + Gp[2] * tq, vx: 0, vy: 0, vz: 0, life: 0.15, size: 0.12, grow: -0.5, a: 0.8, col: c, glow: 1 }); }
    } else if (w.kind === 'slam') {
      // the hammer: its shaft in the fist, the head at the far end of the grip
      var HL = 1.1 * K;
      part(cyl, 0, HL * 0.35, 0, S, Gp, F, 0.07 * K, HL * 0.55, 0.07 * K, [0.5, 0.35, 0.22, 1], 0, 4);
      part(rb, 0, HL * 0.82, 0, S, F, Gp, 0.62 * K, 0.42 * K, 0.42 * K, dark, 0, 9);
      part(box, 0, HL * 0.82, 0, S, F, Gp, 0.66 * K, 0.46 * K, 0.13 * K, C, glow);
    } else {
      // a blaster: the grip in the fist, the body above it and the barrel out along the forearm
      part(rb, 0, -0.02, 0, S, Gp, F, 0.12 * K, 0.28 * K, 0.14 * K, dark, 0, 9);
      part(rb, 0.18 * K, 0.17 * K, 0, S, Gp, F, 0.2 * K, 0.24 * K, 0.62 * K, dark, 0, 9);
      part(box, 0.13 * K, 0.17 * K + 0.13 * K, 0, S, Gp, F, 0.06 * K, 0.04 * K, 0.5 * K, C, glow);
      var mf = 0.55 * K, mg = 0.17 * K;
      if (w.kind === 'lob') { part(cyl, mf, mg, 0, S, F, nF, 0.17 * K, 0.22 * K, 0.17 * K, metal, 0, 9); part(tor, mf + 0.15 * K, mg, 0, S, F, nF, 0.2 * K, 0.2 * K, 0.2 * K, C, glow); }
      else if (w.kind === 'beam') { part(tor, mf, mg, 0, S, F, nF, 0.16 * K, 0.16 * K, 0.16 * K, C, glow); part(sph, mf + 0.08 * K, mg, 0, S, Gp, F, 0.1 * K, 0.1 * K, 0.1 * K, C, glow); part(sph, 0.18 * K, mg + 0.2 * K, 0, S, Gp, F, 0.07 * K, 0.07 * K, 0.07 * K, C, glow); }
      else if (w.kind === 'pierce') { part(cyl, mf + 0.15 * K, mg, 0, S, F, nF, 0.13 * K, 0.4 * K, 0.13 * K, metal, 0, 9); [0, 0.22, 0.44].forEach(function (o) { part(tor, mf + o * K, mg, 0, S, F, nF, 0.17 * K, 0.17 * K, 0.17 * K, C, glow); }); }
      else { part(cyl, mf, mg, 0, S, F, nF, 0.07 * K, 0.18 * K, 0.07 * K, metal, 0, 9); part(sph, mf + 0.18 * K, mg, 0, S, Gp, F, 0.06 * K, 0.06 * K, 0.06 * K, C, glow); }
    }
  }
  function drawAlpha() {
    var g = G(); if (!g) return;
    var R = A.R, M4 = BC.M4, mc = R.meshCache, box = mc.box, disc = mc.disc, sph = mc.sphere, t = T();
    // blob shadows + telegraph rings
    enemies.forEach(function (e) {
      if (!e.alive || Math.hypot(e.x - A.cam.eye[0], e.z - A.cam.eye[2]) > 60 || !R.inView(e.x, e.y, e.z, 2 * e.t.size)) return;
      if (e.hidden && e.reveal <= 0) { R.draw(disc, M4.trs(e.x, A.W.groundAt(e.x, e.z) + 0.05, e.z, 0, 1.2, 0.01, 1.2), [0.4, 0.2, 0.9, 0.08 + Math.sin(t * 5) * 0.04], 1); return; }
      var s = e.t.size, shY = e.t.fly ? (e.floor || A.W.groundAt(e.x, e.z)) : e.y; R.draw(disc, M4.trs(e.x, shY + 0.04, e.z, 0, 1.1 * s, 0.01, 1.1 * s), [0, 0, 0, e.t.fly ? 0.2 : 0.35], 0);   // (under its feet: outdoors e.floor was 0 - the shadow hung in the air over the hillside)
      if (e.wind > 0 && e.t.brute) { var rr = e.t.range + 1; R.draw(disc, M4.trs(e.x + Math.sin(e.ry) * 1.2 * s / 1.8, 0.06, e.z + Math.cos(e.ry) * 1.2 * s / 1.8, 0, rr, 0.01, rr), [1, 0.15, 0.1, 0.25 + 0.2 * Math.sin(t * 30)], 1); }
      if (e === atk.target && A.mode() === 'play') R.draw(mc.torus, M4.trs(e.x, (e.floor || 0) + 0.1, e.z, t * 2, 1.3 * s, 1.3 * s, 1.3 * s), [1, 0.85, 0.3, 0.7], 1);
    });
    // botnet links
    enemies.forEach(function (e) {
      if (!e.alive || !e.t.minion || !e.node || !e.node.alive || Math.hypot(e.x - A.cam.eye[0], e.z - A.cam.eye[2]) > 50) return;
      var n = e.node, dx = e.x - n.x, dy = e.y + 0.3 - (n.y + 4.3), dz = e.z - n.z, l = Math.hypot(dx, dy, dz);
      R.draw(box, M4.trs((e.x + n.x) / 2, (e.y + 0.3 + n.y + 4.3) / 2, (e.z + n.z) / 2, Math.atan2(dx, dz), 0.05, 0.05, l, -Math.asin(dy / l)), [1, 0.25, 0.25, 0.35 + 0.2 * Math.sin(t * 10 + e.orb)], 1);
    });
    if (atk.beam) {
      var b = atk.beam, A0 = b.a, B0 = b.b, dx = B0[0] - A0[0], dy = B0[1] - A0[1], dz = B0[2] - A0[2], L = Math.hypot(dx, dy, dz) || 1, ang = Math.atan2(dx, dz), pitch = -Math.asin(dy / L);
      var c = hx(WBY.scanner.col), mx = (A0[0] + B0[0]) / 2, my = (A0[1] + B0[1]) / 2, mzz = (A0[2] + B0[2]) / 2;
      R.draw(box, M4.trs(mx, my, mzz, ang, 0.09 + Math.random() * 0.05, 0.09, L, pitch), [1, 1, 1, 0.9], 1);
      R.draw(box, M4.trs(mx, my, mzz, ang, 0.3, 0.3, L, pitch), [c[0], c[1], c[2], 0.35], 1);
      R.draw(box, M4.trs(mx, my, mzz, ang, 0.6, 0.6, L, pitch), [c[0], c[1], c[2], 0.12], 1);
      R.draw(sph, M4.trs(B0[0], B0[1], B0[2], 0, 0.55, 0.55, 0.55), [c[0], c[1], c[2], 0.6], 1);
      R.draw(sph, M4.trs(A0[0], A0[1], A0[2], 0, 0.25, 0.25, 0.25), [1, 1, 1, 0.8], 1);
    }
    pops.forEach(function (pk) { R.draw(R.meshCache.beam, M4.trs(pk.x, pk.y + 2.4, pk.z, 0, 0.6, 6, 0.6), [0.2, 1, 0.5, 0.18], 1); });
  }

  // ---------------- 2D overlay: health bars, damage numbers ----------------
  function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  function overlay() {
    if (!cv) return;
    var dpr = 1, W2 = innerWidth, H2 = innerHeight;
    if (cv.width !== Math.round(W2 * dpr) || cv.height !== Math.round(H2 * dpr)) { cv.width = Math.round(W2 * dpr); cv.height = Math.round(H2 * dpr); }
    var c = cx2; c.setTransform(dpr, 0, 0, dpr, 0, 0); if (cv._dirty !== false) c.clearRect(0, 0, W2, H2); cv._dirty = false;
    var g = G(), md = A.mode(); if (!g || (md !== 'play' && md !== 'dialog')) { if (cv.style.display !== 'none') cv.style.display = 'none'; return; }
    var hurt = document.getElementById('hurt'), ho = Math.max(atk.hurt, g.hp < maxHp() * 0.3 ? 0.35 + 0.15 * Math.sin(T() * 6) : 0).toFixed(2); if (hurt && hurt._o !== ho) { hurt._o = ho; hurt.style.opacity = ho; hurt.style.display = +ho > 0.01 ? 'block' : 'none'; }
    var any = floaters.length || (bossOn && bossOn.alive) || enemies.some(function (e) { return e.alive && Math.abs(e.x - A.player.x) < 34 && Math.abs(e.z - A.player.z) < 34; });
    if (!any) { if (cv.style.display !== 'none') cv.style.display = 'none'; return; }
    if (cv.style.display === 'none') cv.style.display = '';
    var p = A.player, R = A.R, mylv = plv(); cv._dirty = true;
    enemies.forEach(function (e) {
      if (!e.alive || (e.hidden && e.reveal <= 0)) return;
      var d = Math.hypot(e.x - p.x, e.z - p.z); if (d > 34 || e.disguised) return;
      if (e.t.boss && bossOn === e) return;
      var show = d < 11 || e.state === 'chase' || e.hp < e.max; if (!show) return;
      var s = R.project(e.x, e.y + 1.75 * e.t.size + 0.5 + (e.type === 'botnet' ? 3 : 0), e.z); if (!s) return;
      var nowQ = performance.now(), Q = QUIPS[e.type];
      if (Q && !(e.quip && e.quip[1] > nowQ) && d < 16 && Math.random() < 0.006 && enemies.filter(function (o) { return o.quip && o.quip[1] > nowQ; }).length < 2) e.quip = [Q[Math.floor(Math.random() * Q.length)], nowQ + 2600];
      if (e.quip && e.quip[1] > nowQ) {   // (the speech bubble, over its name)
        c.font = '700 12px Atkinson Hyperlegible, system-ui, sans-serif'; var qt = e.quip[0], qw = c.measureText(qt).width + 16, qx = s[0] - qw / 2, qy = s[1] - 52, qa = Math.min(1, (e.quip[1] - nowQ) / 300);
        c.globalAlpha = qa * (d > 26 ? (34 - d) / 8 : 1); rr(c, qx, qy, qw, 22, 8); c.fillStyle = e.type === 'adware' ? '#fff36b' : '#ffffff'; c.fill(); c.strokeStyle = 'rgba(8,12,24,.7)'; c.lineWidth = 1.5; c.stroke();
        c.beginPath(); c.moveTo(s[0] - 6, qy + 22); c.lineTo(s[0], qy + 30); c.lineTo(s[0] + 6, qy + 22); c.closePath(); c.fill();
        c.fillStyle = '#141a2b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(qt, s[0], qy + 11.5); c.globalAlpha = 1; }
      var fade = d > 26 ? (34 - d) / 8 : 1, wdt = e.t.minion ? 46 : e.t.brute ? 96 : 72, x = s[0] - wdt / 2, y = s[1];
      c.globalAlpha = fade;
      var diff = e.lvl - mylv, lc = diff >= 5 ? '#ff4d4d' : diff >= 2 ? '#ff9f43' : diff >= -2 ? '#feca57' : diff >= -6 ? '#39ff9e' : '#9aa4b8';
      if (!e.t.minion) {
        c.font = '700 12px Atkinson Hyperlegible, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
        var label = e.t.name; c.lineWidth = 3.5; c.strokeStyle = 'rgba(8,12,24,.85)'; c.strokeText(label, s[0] + 11, y - 5); c.fillStyle = '#fff'; c.fillText(label, s[0] + 11, y - 5);
        var tw = c.measureText(label).width; var bx = s[0] + 11 - tw / 2 - 24;
        rr(c, bx, y - 19, 20, 15, 4); c.fillStyle = 'rgba(8,12,24,.9)'; c.fill(); c.strokeStyle = lc; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = lc; c.font = '800 10px Atkinson Hyperlegible, system-ui, sans-serif'; c.textBaseline = 'middle'; c.fillText(e.lvl, bx + 10, y - 11.5);
      }
      rr(c, x - 1.5, y - 1.5, wdt + 3, 10, 5); c.fillStyle = 'rgba(8,12,24,.88)'; c.fill();
      var f = Math.max(0, e.hp / e.max); e.shown = e.shown === undefined ? f : e.shown + (f - e.shown) * 0.08;
      rr(c, x, y, wdt * e.shown, 7, 3.5); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
      var gr = c.createLinearGradient(0, y, 0, y + 7); var hc = f > 0.5 ? ['#7dff8a', '#1fbf4f'] : f > 0.25 ? ['#ffe066', '#f0a020'] : ['#ff7b7b', '#d62828'];
      gr.addColorStop(0, hc[0]); gr.addColorStop(1, hc[1]); rr(c, x, y, wdt * f, 7, 3.5); c.fillStyle = gr; c.fill();
      if (e.wind > 0) { c.fillStyle = '#ff4d4d'; c.font = '900 16px system-ui'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText('!', s[0], y - (e.t.minion ? 4 : 22)); }
      c.globalAlpha = 1;
    });
    floaters.forEach(function (f) {
      var s = R.project(f.x, f.y + f.age * 1.4, f.z); if (!s) return;
      var a = f.age < 0.15 ? f.age / 0.15 : Math.max(0, 1 - (f.age - 0.6) / 0.6), sc = f.sc * (f.age < 0.12 ? 1.4 - f.age * 3 : 1);
      c.globalAlpha = a; c.font = '900 ' + Math.round(17 * sc) + 'px Atkinson Hyperlegible, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 4; c.strokeStyle = 'rgba(8,12,24,.9)'; c.strokeText(f.txt, s[0], s[1]); c.fillStyle = f.col; c.fillText(f.txt, s[0], s[1]);
    });
    c.globalAlpha = 1;
    // boss bar
    if (bossOn && bossOn.alive) {
      var bw = Math.min(560, W2 * 0.6), bx2 = (W2 - bw) / 2, by2 = 92, bf = Math.max(0, bossOn.hp / bossOn.max);
      c.font = '800 15px Atkinson Hyperlegible, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.lineWidth = 4; c.strokeStyle = 'rgba(8,12,24,.9)';
      var bl = '☠ ' + bossOn.t.name + ' · Lv ' + bossOn.lvl; c.strokeText(bl, W2 / 2, by2 - 6); c.fillStyle = '#ffdede'; c.fillText(bl, W2 / 2, by2 - 6);
      rr(c, bx2 - 3, by2 - 3, bw + 6, 20, 8); c.fillStyle = 'rgba(8,12,24,.9)'; c.fill(); c.strokeStyle = '#ff3b3b'; c.lineWidth = 1.5; c.stroke();
      var bg = c.createLinearGradient(bx2, 0, bx2 + bw, 0); bg.addColorStop(0, '#ff3b3b'); bg.addColorStop(1, '#ff9f43');
      rr(c, bx2, by2, bw * bf, 14, 6); c.fillStyle = bg; c.fill();
      c.fillStyle = '#fff'; c.font = '700 11px system-ui'; c.textBaseline = 'middle'; c.fillText(Math.ceil(bossOn.hp) + ' / ' + Math.round(bossOn.max), W2 / 2, by2 + 7);
    }
    // damage vignette
  }

  // ---------------- HUD ----------------
  function buildHUD() {
    cv = document.getElementById('cbt'); cx2 = cv.getContext('2d');
    hpEl = document.getElementById('hudHp'); hpT = document.getElementById('hudHpT'); bar = document.getElementById('hotbar');
    renderHotbar();
  }
  function renderHotbar() {
    var g = G(); if (!bar || !g) return; ensure();
    bar.innerHTML = WEAPONS.map(function (w) {
      var own = g.weapons[w.id], on = g.wpn === w.id;
      return '<button class="hb' + (on ? ' on' : '') + (own ? '' : ' lock') + '" data-w="' + w.id + '" title="' + w.name + (own ? '' : ' (buy at the Armoury, B)') + '" style="--wc:' + w.col + '"><kbd>' + w.slot + '</kbd><i>' + (own ? w.icon : '🔒') + '</i><span>' + (own && wlv(w.id) > 1 ? '★' + wlv(w.id) : '') + '</span><em></em></button>';
    }).join('') + '<button class="hb arm" data-arm title="Armoury & Malware-dex (B)"><kbd>B</kbd><i>🛠️</i></button>';
    bar.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { equip(b.dataset.w); }; });
    bar.querySelector('[data-arm]').onclick = openArmoury;
    var nm = document.getElementById('hbName'); if (nm) nm.textContent = WBY[g.wpn].name; var tw = document.getElementById('tWpn'); if (tw) tw.textContent = WBY[g.wpn].icon;
  }
  function updateBar() {
    var g = G(); if (!g || !hpEl) return;
    var m = maxHp(), f = clamp(g.hp / m, 0, 1);
    var wd = (f * 100).toFixed(1) + '%', cl = f < 0.3 ? 'low' : f < 0.6 ? 'mid' : ''; if (hpEl._w !== wd) { hpEl._w = wd; hpEl.style.width = wd; } if (hpEl.className !== cl) hpEl.className = cl;
    var tx = Math.ceil(g.hp) + ' / ' + m; if (hpT.textContent !== tx) hpT.textContent = tx;
    if (bar) { var on = bar.querySelector('.hb.on em'); var w = WBY[g.wpn]; if (on) { var hh = (w.cd ? Math.round(clamp(atk.cd / w.cd, 0, 1) * 100) : 0) + '%'; if (on._h !== hh) { on._h = hh; on.style.height = hh; } } var lk = bar.querySelector('.hb.on'); if (lk) lk.classList.toggle('enc', atk.lock > 0 && atk.lockW === w.id); }
  }
  function equip(id) {
    var g = G(); if (!g || !g.weapons[id]) { A.Audio.play('bad'); A.toast('🔒 Buy the ' + WBY[id].name + ' at the Armoury (press <kbd>B</kbd>).'); return; }
    if (g.wpn === id) return; g.wpn = id; atk.cd = Math.min(atk.cd, 0.15); A.Audio.play('click'); renderHotbar();
    A.toast(WBY[id].icon + ' <b>' + WBY[id].name + '</b>: ' + WBY[id].learn);
  }
  function cycle(dir) { var g = G(); var own = WEAPONS.filter(function (w) { return g.weapons[w.id]; }); var i = own.map(function (w) { return w.id; }).indexOf(g.wpn); equip(own[(i + dir + own.length) % own.length].id); }
  function upCost(w) { return Math.round((w.cost || 250) * 0.45 * wlv(w.id) + 120 * wlv(w.id)); }
  function openArmoury() {
    var g = G(); ensure();
    var dexKeys = Object.keys(TYPES);
    var html = '<div class="pn-head"><h2>Armoury &amp; Malware-dex</h2><div class="shopbits">🪙 <b>' + g.bits + '</b> bits</div><button class="pn-x" data-close>✕</button></div><div class="pn-body armoury">' +
      '<p class="muted">Every weapon is a real cyber-security defence. Every enemy is a real type of malware. Level up by defeating malware. Your health grows with your level.</p>' +
      '<div class="arm-grid">' + WEAPONS.map(function (w) {
        var own = g.weapons[w.id], lv = wlv(w.id), dmg = Math.round(wdmg(w));
        var btn = !own ? '<button class="mg-btn go" data-buy="' + w.id + '">Buy · 🪙 ' + w.cost + '</button>' : lv < 5 ? '<button class="mg-btn" data-up="' + w.id + '">Upgrade to ★' + (lv + 1) + ' · 🪙 ' + upCost(w) + '</button>' : '<span class="chip">★ MAX</span>';
        return '<div class="arm-card' + (own ? ' own' : '') + (g.wpn === w.id ? ' on' : '') + '" style="--wc:' + w.col + '"><div class="arm-ic">' + w.icon + '</div><div class="arm-tx"><b>' + w.name + (own ? ' <small>★' + lv + '</small>' : '') + '</b><p>' + w.learn + '</p><div class="arm-st"><span>⚔️ ' + dmg + (w.kind === 'beam' ? '/s' : '') + '</span><span>⏱ ' + (w.cd ? w.cd + 's' : 'hold') + '</span><span>🎯 ' + w.range + 'm</span><span>Key ' + w.slot + '</span></div></div><div class="arm-b">' + btn + (own && g.wpn !== w.id ? '<button class="mg-btn" data-eq="' + w.id + '">Equip</button>' : '') + '</div></div>';
      }).join('') + '</div>' +
      '<h3>Malware-dex <small>' + dexKeys.filter(function (k) { return g.dex[k]; }).length + ' / ' + dexKeys.length + ' discovered · ' + (g.kills || 0) + ' defeated</small></h3><div class="dex-grid">' + dexKeys.map(function (k) {
        var t = TYPES[k], n = g.dex[k];
        return '<div class="dex' + (n ? '' : ' unk') + '" style="--wc:' + t.col2 + '"><b>' + (n ? t.name : '???') + '</b><span>' + (n ? n + ' defeated' : 'Not yet found') + '</span><p>' + (n ? t.fact : 'Defeat one to unlock its revision note.') + '</p></div>';
      }).join('') + '</div>' +
      '<h3>Where the malware lives</h3><p class="muted">Only in the open countryside. Every district, teacher and citizen is a safe zone. The further from the Academy, the tougher it gets.</p><div class="zone-row">' + zones.map(function (z) { return '<span class="chip">' + z.name + ' · Lv ' + Math.max(1, z.lvl - 1) + '–' + (z.lvl + 1) + '</span>'; }).join('') + '</div></div>';
    var p = A.openPanel('panel', html, true);
    p.querySelectorAll('[data-buy]').forEach(function (b) { b.onclick = function () { var w = WBY[b.dataset.buy]; if (g.bits < w.cost) { A.Audio.play('bad'); A.toast('Not enough bits. Defeat malware, collect packets and finish quests!'); return; } g.bits -= w.cost; g.weapons[w.id] = 1; g.wpn = w.id; A.Audio.play('quest'); A.toast('🛒 ' + w.icon + ' ' + w.name + ' unlocked and equipped!'); A.updateHUD(); A.save(); renderHotbar(); openArmoury(); }; });
    p.querySelectorAll('[data-up]').forEach(function (b) { b.onclick = function () { var w = WBY[b.dataset.up], c = upCost(w); if (g.bits < c) { A.Audio.play('bad'); A.toast('Not enough bits.'); return; } g.bits -= c; g.wlv[w.id] = wlv(w.id) + 1; A.Audio.play('good'); A.updateHUD(); A.save(); renderHotbar(); openArmoury(); }; });
    p.querySelectorAll('[data-eq]').forEach(function (b) { b.onclick = function () { equip(b.dataset.eq); openArmoury(); }; });
  }

  // ---------------- public ----------------
  // how the right arm holds the current weapon: [pitch forward (negative), sideways] at the shoulder, following the swing
  function holdPose() {
    var g = G(); if (!g || !WBY[g.wpn]) return null;
    var w = WBY[g.wpn];
    if (w.kind === 'melee') { var s1 = atk.swing > 0 ? 1 - atk.swing / 0.28 : -1; return s1 >= 0 ? [-1.35, 0.9 - s1 * 1.5] : [-0.75, 0.2]; }
    if (w.kind === 'slam') { var s2 = atk.swing > 0 ? 1 - atk.swing / 0.4 : -1; return s2 >= 0 ? [s2 < 0.45 ? -2.5 : -2.5 + (s2 - 0.45) / 0.55 * 1.6, 0.1] : [-0.85, 0.15]; }
    return [-1.45, 0.05];   // blasters: arm straight out in front
  }
  BC.Combat = {
    holdPose: holdPose, showing: function () { var g = G(); return !!(A && g && WBY[g.wpn] && (A.mode() === 'play' || A.mode() === 'panel')); },
    init: function (api) { A = api; buildHUD(); setup(); },
    reset: function () { setup(); atk.dead = 0; atk.lock = 0; var cr = document.getElementById('crash'); if (cr) cr.hidden = true; ensure(); renderHotbar(); updateBar(); },
    update: update, draw: draw, drawAlpha: drawAlpha, overlay: overlay,
    down: function () { atk.held = true; attack(); }, up: function () { atk.held = false; },
    key: function (code) {
      if (/^Digit[1-6]$/.test(code)) { equip(WEAPONS[+code.slice(5) - 1].id); return true; }
      if (code === 'Tab') { cycle(1); return true; }
      if (code === 'KeyB') { openArmoury(); return true; }
      return false;
    },
    busy: function () { return atk.dead > 0; },
    spawn: function (type, lvl, x, z) { var e = make(type, lvl, x, z, null); if (type === 'botnet') { e.bots = []; for (var i = 0; i < 5; i++) { var b = make('bot', lvl, x + Math.cos(i) * 3, z + Math.sin(i) * 3, e.zone); b.node = e; b.orb = i; e.bots.push(b); } } return e; },
    armoury: openArmoury, hotbar: renderHotbar,
    enemies: function () { return enemies; }, zones: function () { return zones; }, zoneAlive: zoneAlive, infected: function () { return infected(); }, nodes: function () { return zones.map(function (z) { return z.node && { zone: z.name, kind: z.node.kind, icon: z.node.icon, hp: Math.round(z.node.hp), inf: z.node.inf, x: z.node.x, z: z.node.z, attacked: !z.secured && !z.node.inf && zoneAlive(z) > 0 }; }).filter(Boolean); }, TYPES: TYPES, WEAPONS: WEAPONS, atk: atk, maxHp: maxHp
  };
})();
