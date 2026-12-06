/* The opening film and the cut scenes (v179), shot in the game's own world:
   - the arrival: along Lough Shore Road, in through the main gates (they swing open for you), up the drive and the front hill to
     the visitors' parking; then the gates swing shut behind you and THE GLITCH's firewall flares across them; the malware loose on
     the Front Lawns, a glitch bot at work inside, THE GLITCH's banner over the scaffolding at Portora Castle; and down to the glazed
     visitor entrance, where the game begins. Letterboxed and narrated (the browser's own voice, a British one where there is one),
     each line also shown as a subtitle. Not skippable: it is short.
   - a short scene when an area is cleared: the camera circles its network node as it comes back online.
   The camera is set each frame after the game's own (BC.replica.cam); the game's clock and the malware stand still meanwhile. */
(function (BC) {
  'use strict';
  var M4 = BC.M4, HID = [], on = false, T = 0, SH = null, cur = -1, t0s = 0, RENDER = false, VIDEO = null, FILM_SRC = 'media/intro.mp4?v=220', onEnd = null, ui = null, car = null, RP = null, W = null, R = null, gateAnim = null, fireFlash = 0;
  function sm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function g(x, z) { return W.groundAt(x, z); }
  // ---- the car's road: Lough Shore Road to the gate mouth, through the gates, up the drive to the visitors' parking ----
  var ROUTE = [[-6.5, 261.4], [-11.0, 251.4], [-15.4, 241.3], [-19.3, 235.5], [-22.6, 226.0], [-23.3, 215.0], [-23.5, 209.8], [-24.3, 203.4], [-26.0, 198.8], [-27.6, 195.4], [-31.5, 191.5], [-36.5, 186.5],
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
  // (v217: the shots' lengths - the narration's pauses and the jokes' beats made the film longer; the car's drive below is written for
  //  the old shots (0, 7, 12.5, 20.5, 26.5, 30.5 s) and each moment of a new shot is mapped onto the same moment of the old one)
  var SHOT_D = [7.0, 5.32, 10.93, 9.19, 4.59, 9.87, 10.55, 9.22, 11.25, 7.49], OLD_B = [0, 7, 12.5, 20.5, 26.5, 30.5];
  function oldT(t) { var nb = 0; for (var i = 0; i < 5; i++) { var nd = SHOT_D[i], od = OLD_B[i + 1] - OLD_B[i]; if (t <= nb + nd) return OLD_B[i] + (t - nb) / nd * od; nb += nd; } return OLD_B[5] + (t - nb); }
  function carS(t) {   // t: seconds since the film began
    t = oldT(t);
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
      { d: SHOT_D[0], cap: '', car: true,
        cam: function (u, t) { var c = carAt(t); return { eye: lerp([40, c[3] + 40, 300], [-5, c[3] + 14, 240], sm(u)), tgt: [c[0], c[3] + 1, c[1]], fov: 0.9 }; } },
      { d: SHOT_D[1], vo: 1, cap: 'Every school has a heartbeat. Ours was called ADA.', say: 'Every school has a heartbeat. Ours was called Ada.', car: true, gate: 'open',
        cam: function (u, t) { var c = carAt(t); return { eye: [PG.x - 6, g(PG.x - 6, PG.z - 18) + 1.7, PG.z - 18], tgt: [c[0], c[3] + 1.0, c[1]], fov: 1.0 }; } },
      { d: SHOT_D[2], vo: 2, cap: 'She opened the gates. She rang the bells. She knew every door, every screen… and every password on a sticky note.', say: 'She opened the gates. She rang the bells. She knew every door, every screen... and every password on a sticky note.', car: true,
        cam: function (u, t) { var c = carAt(t), hx = Math.sin(c[2]), hz = Math.cos(c[2]), rx = hz, rz = -hx, f = 6.5 - u * 1.5, sd = 2.6 + u * 0.6;   // (a tracking shot: ahead of the car on its near side, low, it coming on up the drive)
          var ex = c[0] + hx * f - rx * sd, ez = c[1] + hz * f - rz * sd; return { eye: [ex, Math.max(c[3], g(ex, ez)) + 0.9, ez], tgt: [c[0] + hx * 0.6, c[3] + 0.8, c[1] + hz * 0.6], fov: 0.85 }; } },
      { d: SHOT_D[3], vo: 3, cap: 'Last night, a crew called NullSec got a worm inside. One click. There’s always one click.', say: 'Last night, a crew called Null Sec got a worm inside. One click. There’s always one click.', car: true,
        cam: function (u, t) { var c = carAt(t), hx = Math.sin(c[2]), hz = Math.cos(c[2]); return { eye: [c[0] - hx * 9, c[3] + 3.2, c[1] - hz * 9], tgt: [c[0] + hx * 6, c[3] + 1, c[1] + hz * 6], fov: 1.0 }; } },
      { d: SHOT_D[4], vo: 4, cap: 'Someone is getting a strongly worded email.', say: 'Someone is getting a strongly worded email.', car: true,
        cam: function (u, t) { var c = carAt(t); return { eye: [-38, g(-38, 15) + 1.8, 15], tgt: [c[0], c[3] + 0.9, c[1]], fov: 0.9 }; } },
      { d: SHOT_D[5], vo: 5, cap: 'ADA is gone. THE GLITCH has locked us in. And yes, we tried turning it off and on again.', say: 'Ada is gone. The Glitch has locked us in. And yes... we tried turning it off and on again.', gate: 'shut', fire: true, wait: true,
        cam: function (u) { var e = lerp([PG.x - 14, 0, PG.z - 22], [PG.x - 8, 0, PG.z - 14], sm(u)); e[1] = g(e[0], e[2]) + 2.4; return { eye: e, tgt: [PG.x, PG.gy + 1.6, PG.z + 2], fov: 1.0 }; } },
      { d: SHOT_D[6], vo: 6, cap: 'Its malware is loose in the grounds. The adware has already congratulated you on winning a free gift voucher for Dunnes Stores.', say: 'Its malware is loose in the grounds. The adware has already congratulated you on winning... a free gift voucher for Dunnes Stores.', focus: mw, wait: true,
        cam: function (u) { if (!this.c) { this.c = pack(lawn) || mw; this.focus = this.c; } var c = this.c, a = 0.4 + u * 0.8, r = 6.5 - u * 1.2, gy = g(c[0], c[1]); return { eye: [c[0] + Math.sin(a) * r, gy + 1.5, c[1] + Math.cos(a) * r], tgt: [c[0], gy + 0.7, c[1]], fov: 1.05 }; } },
      bot ? { d: SHOT_D[7], vo: 7, cap: 'Its bots have taken the classrooms. One of them is covering Year 9. Nobody has noticed.', say: 'Its bots have taken the classrooms. One of them is covering Year 9. Nobody has noticed.', focus: [bot.x, bot.z], fy: bot.y, wait: true,
        cam: function (u) { var a = (bot.ry || 0) + 0.6 + u * 0.5, r = 3.2 - u * 0.6; return { eye: [bot.x + Math.sin(a) * r, bot.y + 1.6, bot.z + Math.cos(a) * r], tgt: [bot.x, bot.y + 1.1, bot.z], fov: 1.1 }; } } : null,
      CS ? { d: SHOT_D[8], vo: 8, cap: 'And from the old castle at Portora, it is watching. Of all the places to hide: the one with the worst phone signal in the town.', say: 'And from the old castle at Portora, it is watching. Of all the places to hide... the one with the worst phone signal in the town.', focus: [CS.x, CS.z], wait: true,
        cam: function (u) { var a = 2.3 + u * 0.7, r = 34 - u * 8; return { eye: [CS.x + Math.sin(a) * r, cg + 4 + u * 12, CS.z + Math.cos(a) * r], tgt: [CS.x, cg + 9 + u * 3, CS.z - 6], fov: 0.95 }; } } : null,
      { d: SHOT_D[9], vo: 9, cap: 'Let’s ask Mr Butler. He’s the IT geek who knows how to fix things.', say: 'Let’s ask Mister Butler. He’s the IT geek who knows how to fix things.', focus: ent, end: true, wait: true,
        cam: function (u) { var e0 = [ent[0] - 0.8, g(ent[0] - 0.8, ent[1] + 14) + 6.0, ent[1] + 14], e1 = [ent[0] - 0.2, g(ent[0], ent[1] + 5.5) + 1.7, ent[1] + 5.5]; return { eye: lerp(e0, e1, sm(u)), tgt: lerp([ent[0], 1.6, ent[1] - 3], [ent[0], 1.9, ent[1] - 4.4], sm(u)), fov: 0.95 }; } }   // (straight in to the glazed doors, centred on them)
    ].filter(Boolean);
  }
  // ---- the screen: letterbox bars, the caption, the skip button ----
  function makeUI() {
    if (ui) return ui; var st = document.createElement('style');
    st.textContent = '#cineBars:before,#cineBars:after{content:"";position:fixed;left:0;right:0;height:11vh;background:#000;z-index:40;transition:transform .6s ease}#cineBars:before{top:0}#cineBars:after{bottom:0}' +
      '#cineBars.off:before{transform:translateY(-100%)}#cineBars.off:after{transform:translateY(100%)}' +
      '#cineCap{position:fixed;left:0;right:0;bottom:14vh;text-align:center;z-index:41;font:500 clamp(14px,1.85vw,22px)/1.4 "Segoe UI","Helvetica Neue",Arial,sans-serif;letter-spacing:.01em;color:#f4f1ea;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 12px rgba(0,0,0,.6);opacity:0;transition:opacity .6s;padding:0 10vw;pointer-events:none}' +
      '#cineFade{position:fixed;inset:0;z-index:42;background:#000;opacity:0;pointer-events:none;transition:opacity 1.2s ease}#cineFade.in{opacity:1;transition:none}#cineFade.out{opacity:1;transition:opacity 1.1s ease}' +
      '#cineDay{position:fixed;left:0;right:0;top:40vh;text-align:center;z-index:43;color:#f2efe8;pointer-events:none;opacity:0;transition:opacity 1.4s ease;font-family:"Segoe UI","Helvetica Neue",Arial,sans-serif}#cineDay.on{opacity:1}' +
      '#cineDay b{display:block;font-weight:300;font-size:clamp(34px,6.4vw,84px);letter-spacing:.32em;text-indent:.32em;text-shadow:0 2px 18px rgba(0,0,0,.65)}#cineDay span{display:block;margin-top:1.2em;font-weight:500;font-size:clamp(10px,1.25vw,15px);letter-spacing:.42em;text-indent:.42em;opacity:.82;min-height:1.4em;text-shadow:0 1px 6px rgba(0,0,0,.8)}' +
      '#cineDay i{display:block;width:0;height:1px;margin:1.1em auto 0;background:rgba(242,239,232,.7);transition:width 2.4s cubic-bezier(.2,.7,.2,1)}#cineDay.on i{width:min(46vw,520px)}' +
      '#cineCap.on{opacity:1}#cineTitle{position:fixed;left:0;right:0;top:38vh;text-align:center;z-index:41;color:#fff;font:800 clamp(28px,6vw,64px)/1.05 system-ui,sans-serif;letter-spacing:.08em;text-shadow:0 0 24px rgba(255,45,85,.8),0 3px 8px #000;opacity:0;transition:opacity .8s;pointer-events:none}#cineTitle small{display:block;font-size:.3em;letter-spacing:.3em;color:#ffd0d8;margin-top:.6em}' +
      '#cineTitle.on{opacity:1}' +
      '#cineBig{position:fixed;left:0;right:0;top:34vh;text-align:center;z-index:41;color:#fff;font:900 clamp(40px,9vw,124px)/1 system-ui,sans-serif;letter-spacing:.55em;opacity:0;transition:opacity 1.6s ease, letter-spacing 5s cubic-bezier(.2,.7,.2,1);text-shadow:0 0 34px rgba(72,219,251,.55),0 0 8px rgba(255,255,255,.4),0 5px 14px #000;pointer-events:none;padding-left:.16em}' +
      '#cineBig.on{opacity:1;letter-spacing:.16em}#cineBig small{display:block;font:700 clamp(12px,1.7vw,21px)/1.6 system-ui,sans-serif;letter-spacing:.55em;margin-top:1.1em;opacity:.88;text-shadow:0 2px 8px #000}' +
      '#cineRed{position:fixed;inset:0;z-index:39;pointer-events:none;background:radial-gradient(ellipse at center,transparent 40%,rgba(255,30,60,.45));opacity:0;transition:opacity .25s}';
    document.head.appendChild(st);
    ui = {}; ['cineBars', 'cineCap', 'cineTitle', 'cineRed', 'cineBig', 'cineFade', 'cineDay'].forEach(function (id) { var d = document.createElement('div'); d.id = id; document.body.appendChild(d); ui[id] = d; });
    ui.cineBars.className = 'off'; hide(); return ui; }
  function hide() { if (!ui) return; ui.cineDay.className = ''; ui.cineFade.className = ''; ui.cineCap.className = ''; ui.cineTitle.className = ''; ui.cineBig.className = ''; ui.cineRed.style.opacity = 0; ui.cineBars.className = 'off'; }
  function show() { makeUI(); ui.cineBars.className = ''; }
  function caption(s) { if (!ui) return; if (ui.cineCap._s === s) return; ui.cineCap._s = s; ui.cineCap.className = ''; setTimeout(function () { ui.cineCap.textContent = s; ui.cineCap.className = s ? 'on' : ''; }, s ? 250 : 0); }
  // ---- the opening card (v200): out of black, DAY #0001 in thin, widely spaced capitals, a rule drawn out under it, and the place and
  //  time typed in beneath - then it fades, and the picture comes up ----
  function dayCard() { makeUI(); var d = ui.cineDay, fd = ui.cineFade;
    d.innerHTML = '<b>DAY #0001</b><i></i><span></span>'; fd.className = 'in';
    var sub = 'ENNISKILLEN ROYAL GRAMMAR SCHOOL  \u00b7  MONDAY  \u00b7  08:14', sp = d.querySelector('span'), k = 0;
    setTimeout(function () { if (on) d.className = 'on'; }, 350);
    var ty = setInterval(function () { if (!on) { clearInterval(ty); return; } k++; sp.textContent = sub.slice(0, k); if (k >= sub.length) clearInterval(ty); }, 46);
    setTimeout(function () { if (on) fd.className = ''; }, 2600);   // (the picture comes up behind the card...)
    setTimeout(function () { d.className = ''; }, 5200); }   // (...and the card goes)
  // ---- the narrator: the browser's speech voice - but only a natural-sounding one (v200: the old robotic system voices spoke the
  //  film badly; where there is no good voice the film runs on its subtitles alone) ----
  var SS = window.speechSynthesis, VOICE = null, talking = false;
  function pickVoice() { if (!SS) return null; var vs = SS.getVoices() || []; if (!vs.length) return null;
    function sc(v) { var n = v.name || '', l = (v.lang || '').toLowerCase(), k = 0;
      if (/^en[-_]gb/.test(l)) k += 40; else if (/^en[-_](ie|au|nz)/.test(l)) k += 25; else if (/^en/.test(l)) k += 10; else return -1;
      if (!/natural|neural|premium|enhanced|siri|\(online\)/i.test(n)) return -1;   // (natural voices only)
      if (/natural|neural/i.test(n)) k += 45;
      if (/ryan|thomas|george|daniel|arthur|oliver|libby|sonia|maisie|hazel|serena|kate/i.test(n)) k += 8; if (/compact|espeak|novelty|whisper|bad news|bells|zarvox|desktop/i.test(n)) k -= 30; if (v.localService === false) k += 6; return k; }
    var best = null, bs = -1; vs.forEach(function (v) { var k = sc(v); if (k > bs) { bs = k; best = v; } }); return bs >= 0 ? best : null; }
  // (some browsers - Safari on an iPad - speak only once a tap has started it: the first tap or key anywhere starts it, silently)
  function unlock() { window.removeEventListener('pointerdown', unlock, true); window.removeEventListener('keydown', unlock, true);
    if (VOCTX && VOCTX.state === 'suspended') try { VOCTX.resume(); } catch (e) {}
    try { if (!VOEL) VOEL = new Audio(); VOEL.src = SILENT; var up = VOEL.play(); if (up && up.catch) up.catch(function () {}); } catch (e) {}
    if (SS && !on) try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; SS.speak(u); } catch (e) {} }
  window.addEventListener('pointerdown', unlock, true); window.addEventListener('keydown', unlock, true);
  if (SS) { VOICE = pickVoice(); try { SS.addEventListener('voiceschanged', function () { VOICE = pickVoice(); }); } catch (e) {} }
  function say(txt) { if (!SS || !txt || RENDER) return; try { if (!VOICE) VOICE = pickVoice();
      // (the whole line as one utterance - split into sentences, some voices paused between them and broke the jokes' timing; the
      //  punctuation gives the pauses)
      if (!VOICE) return;   // (no natural voice: subtitles only)
      var u = new SpeechSynthesisUtterance(txt); u.voice = VOICE; u.lang = VOICE.lang;
      u.rate = 0.94; u.pitch = 0.96; u.volume = 1; talking = true; u.onend = u.onerror = function () { talking = SS.speaking; }; SS.speak(u); } catch (e) { talking = false; } }
  function hush() { talking = false; if (SS) try { SS.cancel(); } catch (e) {} if (VOEL) try { VOEL.pause(); } catch (e) {} VOSRC.forEach(function (q) { try { q.onended = null; q.stop(); } catch (e) {} }); VOSRC = []; voPlaying = false; voNext = 0; }
  // ---- a recorded narration (v210): media/voice/voice.json lists the takes, one per numbered line ({"lines": ["line1.mp3", ...]});
  //  where a take exists it is played, in time with its subtitle, instead of the device's voice - so everyone hears the same narrator.
  //  One audio element, unlocked by the first tap or key, is reused for every line (phones only play sound a gesture has started) ----
  var VO = null, VOEL = null, voPlaying = false, SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  function voInit() { if (VO !== null) return; VO = false;
    try { fetch('media/voice/voice.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.lines && j.lines.length) { VO = j; voDecode(); } }).catch(function () {}); } catch (e) {} }
  var voNext = 0;
  // (v220: each take fetched and decoded ahead into a sound buffer, and started on the film's own clock - the one audio element,
  //  loading each take only as its shot began, started it late; the lateness carried on, and the next take cut the last one off.
  //  A take now starts at its shot's moment - joined part-way if the film is already past it - and runs to its end, overlapping
  //  nothing, as the shots are cut to the takes' lengths. The audio element stays as the fallback)
  var VOBUF = {}, VOSRC = [], VOCTX = null;
  function voURL(f) { return 'media/voice/' + f + (/\?/.test(f) ? '' : '?v=220'); }
  function voCtx() { if (VOCTX) return VOCTX; try { VOCTX = (BC.Audio && BC.Audio.unlock && BC.Audio.unlock()) || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { VOCTX = null; } return VOCTX; }
  function voDecode() { var c = voCtx(); if (!c || !VO || !VO.lines) return;
    VO.lines.forEach(function (f, i) { if (!f || VOBUF[i + 1]) return; VOBUF[i + 1] = 'loading';
      fetch(voURL(f)).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(function (ab) { return new Promise(function (res, rej) { var p = c.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); }); })
        .then(function (buf) { VOBUF[i + 1] = buf; }).catch(function () { VOBUF[i + 1] = null; }); }); }
  function voBuf(n, skew) { var c = VOCTX, b = VOBUF[n]; if (!c || !b || b === 'loading') return false;
    try { if (c.state === 'suspended') c.resume(); skew = Math.max(0, skew || 0); if (skew >= b.duration - 0.05) return true;
      var src = c.createBufferSource(), g = c.createGain(); src.buffer = b; g.gain.value = 1; src.connect(g); g.connect(c.destination);
      src.onended = function () { VOSRC = VOSRC.filter(function (q) { return q !== src; }); if (!VOSRC.length) { voPlaying = false; if (BC.Music) BC.Music.duck(false); } };
      src.start(0, skew); VOSRC.push(src); voPlaying = true; if (BC.Music) BC.Music.duck(true); return true; } catch (e) { return false; } }
  function voStart(n) { try { if (!VOEL) VOEL = new Audio(); VOEL.src = voURL(VO.lines[n - 1]);   /* (v217: the takes' own version, kept with the film's - a cached older take never plays over the new film) */ VOEL.volume = 1; voPlaying = true;
      if (BC.Music) BC.Music.duck(true);
      VOEL.onended = function () { if (voNext) { var k = voNext; voNext = 0; voStart(k); } else { voPlaying = false; if (BC.Music) BC.Music.duck(false); } }; VOEL.onerror = function () { voPlaying = false; voNext = 0; if (BC.Music) BC.Music.duck(false); };
      var pr = VOEL.play(); if (pr && pr.catch) pr.catch(function () { voPlaying = false; }); return true; } catch (e) { voPlaying = false; return false; } }
  function voPlay(n, skew) { if (!VO || !VO.lines || !VO.lines[n - 1]) return false;
    if (voBuf(n, skew)) return true;   // (the decoded take, on the film's clock)
    // (a line still finishing - under a second to go - is let finish, and the next follows straight on)
    if (voPlaying && VOEL && !VOEL.paused && isFinite(VOEL.duration) && VOEL.duration - VOEL.currentTime < 1.0) { voNext = n; return true; }
    voNext = 0; return voStart(n); }
  // ---- the film's look (v200): the opening is shot like a film, not the game - the natural-light style, an early-morning sun low in
  //  the sky (long shadows, warm light, cool shade), colour a touch muted, a soft morning haze; put back when it ends ----
  var LOOK0 = null;
  function filmLook(onF) { if (!R || !R.env) return; var e = R.env;
    if (onF) { if (LOOK0) return; LOOK0 = { style: R.style, sun: e.sun.slice(), sunCol: e.sunCol.slice(), sky: e.sky.slice(), fogR: e.fogR.slice(), fog: e.fog.slice(), sat: e.sat, bloom: e.bloom, vig: e.vig, cool: e.cool, toon: e.toon, flat: e.flat, rim: e.rim, ink: e.ink, paint: e.paint, sc: R.styleCool };
      if (R.setStyle && R.style !== 8) { var ls = null; try { ls = localStorage.getItem('mbctf-style'); } catch (er) {} R.setStyle(8); try { if (ls != null) localStorage.setItem('mbctf-style', ls); } catch (er) {} }
      var sv = [0.66, 0.34, 0.5], sl = Math.hypot(sv[0], sv[1], sv[2]); e.sun = [sv[0] / sl, sv[1] / sl, sv[2] / sl];
      e.sunCol = [2.0, 1.7, 1.34]; e.sky = [0.32, 0.43, 0.6]; e.fog = [0.74, 0.78, 0.84]; e.fogR = [110, 1500]; e.sat = 1.02; e.bloom = 0.48; e.vig = 0.7; e.toon = 0; e.flat = 0; e.rim = 0.03; e.ink = 0; e.cool = 0.3; R.styleCool = 0.3; }
    else if (LOOK0) { var L0 = LOOK0; LOOK0 = null; if (R.setStyle && L0.style && R.style !== L0.style) R.setStyle(L0.style);
      ['sun', 'sunCol', 'sky', 'fogR', 'fog'].forEach(function (k) { e[k] = L0[k]; }); ['sat', 'bloom', 'vig', 'cool', 'toon', 'flat', 'rim', 'ink', 'paint'].forEach(function (k) { e[k] = L0[k]; }); R.styleCool = L0.sc; } }
  // ---- running ----
  var INTRO = false;
  function start(list, cb, title) { INTRO = !!title;
    if (!RP) { if (cb) cb(); return; }
    SH = list; T = 0; cur = -1; t0s = 0; onEnd = cb; hush(); if (R) { R.env.cine = 1; } BC.cineQ = true; if (BC.game && BC.game.pillarsReset) BC.game.pillarsReset(); on = true; show(); document.body.classList.add('in-cine');
    // (everything on the screen but the picture and the film's own bars and words is put away until it ends)
    var cv = document.querySelector('canvas'); HID = [];
    Array.prototype.forEach.call(document.body.children, function (el) { if ((cv && el.contains(cv)) || /^cine/.test(el.id || '') || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return; HID.push([el, el.style.visibility]); el.style.visibility = 'hidden'; });
    if (BC.freePointer) BC.freePointer(); RP.setFly(false); var tpw = false; try { tpw = localStorage.getItem('replica.view') === 'third'; } catch (e) {} RP._tpWas = tpw; if (RP.setView) RP.setView(false);
    if (title) { dayCard(); filmLook(true); voInit(); if (BC.Music) BC.Music.play('cinema', 3); }   // (v200: the film opens on DAY #0001 - the game's own title, BYTE CITY, comes later)
  }
  function finish() {
    if (!on) return; on = false; hush(); hide(); filmLook(false); if (R) R.env.cine = 0; BC.cineQ = false; if (VIDEO) { try { VIDEO.pause(); VIDEO.remove(); } catch (e) {} VIDEO = null; BC.__noRender = false; } if (BC.game && BC.game.pillarsReset) BC.game.pillarsReset(); document.body.classList.remove('in-cine'); car = null; caption('');
    HID.forEach(function (h) { h[0].style.visibility = h[1]; }); HID = [];
    if (BC.PORTORA_GATE) BC.PORTORA_GATE.open = 0; gateAnim = null; fireFlash = 0;
    if (RP._tpWas && RP.setView) RP.setView(true);
    var cb = onEnd; onEnd = null; SH = null; if (cb) cb();
  }
  function enter(s) { if (s.end && ui && !RENDER) setTimeout(function () { if (on && SH && SH[cur] === s) ui.cineFade.className = 'out'; }, Math.max(0, s.d - 1.3) * 1000); caption(s.cap || ''); if (s.cap || s.say) { if (!(s.vo && !RENDER && voPlay(s.vo, T - t0s))) say(s.say || s.cap); } if (s.gate === 'open') gateAnim = [T, 0, 1, 2.2]; if (s.gate === 'shut') gateAnim = [T, 1, 0, 1.6]; }
  function update(me, dt) {
    if (!on || !SH || VIDEO) return; if (!RENDER) T += dt;
    // (each shot runs its length; one marked 'wait' runs on - up to 5 s more - until the narrator has finished its line)
    if (cur < 0) { cur = 0; t0s = 0; enter(SH[0]); }
    while (cur < SH.length) { var sc0 = SH[cur], el = T - t0s, spk = (talking && SS && SS.speaking) || voPlaying;
      if (el < sc0.d || (sc0.wait && spk && el < sc0.d + 5)) break; t0s += sc0.wait ? Math.max(sc0.d, Math.min(el, sc0.d + 5)) : sc0.d; cur++; if (cur < SH.length) enter(SH[cur]); }
    if (cur >= SH.length) { finish(); return; }
    var i = cur, s = SH[i], t = T, u = (T - t0s) / s.d;
    // (in a shot's last 3 s the grass for the next shot is made ready, a few rows a frame, so the cut does not stall: js/app.js)
    var rem = s.d - (T - t0s); if (rem < 3 && !s._pre && cur + 1 < SH.length && BC.grassAhead) { s._pre = true; var nx = SH[cur + 1], nc = nx.cam(0, T + Math.max(0, rem));
      var nf = nx.focus || (nx.car ? routeAt(carS(T + Math.max(0, rem))) : [nc.tgt[0], nc.tgt[2]]); BC.grassAhead(nf[0], nf[1]); }
    if (gateAnim && BC.PORTORA_GATE) { var f = sm((T - gateAnim[0]) / gateAnim[3]); BC.PORTORA_GATE.open = gateAnim[1] + (gateAnim[2] - gateAnim[1]) * f; }
    if (s.fire && !s._pop && T - t0s > 0.9 && BC.game && BC.game.pillarsPop && BC.PORTORA_GATE) { s._pop = true; BC.game.pillarsPop(BC.PORTORA_GATE.x, BC.PORTORA_GATE.z, 26); }
    if (ui) ui.cineRed.style.opacity = s.fire ? (0.35 + 0.35 * Math.sin(T * 9)) * sm(u * 3) : 0;
    car = s.car ? routeAt(carS(t)) : (cur >= 4 && i < 5 ? routeAt(1e9) : null);
    if (s.car === undefined && i > 4) car = routeAt(1e9);   // (parked)
    var c = s.cam(u, t), cam = BC.replica.cam;
    if (cam) { cam.eye[0] = c.eye[0]; cam.eye[1] = c.eye[1]; cam.eye[2] = c.eye[2]; cam.target[0] = c.tgt[0]; cam.target[1] = c.tgt[1]; cam.target[2] = c.tgt[2]; cam.fov = c.fov || 1.1; }
    // (the player stands - unseen - where the camera looks, so the shadows, the grass and the near detail are drawn there)
    var f2 = s.focus || (car ? [car[0], car[1]] : [c.tgt[0], c.tgt[2]]); me.x = f2[0]; me.z = f2[1]; me.y = s.fy != null ? s.fy : g(f2[0], f2[1]); me.vy = 0;
  }
  // ---- the car: a dark blue hatchback, its lights on - built once, the way the parked cars are (js/dressing.js): pressed panels with
  //  rounded edges, a raked glasshouse under a flat roof, bumpers, number plates (white front, yellow rear), mirrors, sills, alloys ----
  var CARM = null, CARL = 4.15, CARW = 1.78, CARH = 0.66;
  function carMesh(R2) {   // (v181: the lofted car of js/cars.js, as in the car parks)
    if (CARM) return CARM; var B = new BC.Builder(); BC.addCar(B, M4, BC.P, BC.MAT, BC.hex, 0, 0, 0, 0, BC.hex('#17305e'), 'hatch'); CARM = R2.upload(B); return CARM; }
  function drawCar(R2, shadow) {
    if (!on || !car) return; var mc = R2.meshCache; if (!mc.box || !BC.Builder) return;
    var x = car[0], z = car[1], y = car[3], hd = car[2], pit = car[4];
    R2.draw(carMesh(R2), M4.trs(x, y, z, hd, 1, 1, 1, -pit, 0), [1, 1, 1, 1], 0);
    if (shadow) return;
    function lamp(lx, ly, lz, sx, sy, col, glow) { var ca = Math.cos(hd), sa = Math.sin(hd), wx = x + sa * lz + ca * lx, wz = z + ca * lz - sa * lx, wy = y + ly + Math.sin(pit) * lz;
      R2.draw(mc.box, M4.trs(wx, wy, wz, hd, sx, sy, 0.03, -pit, 0), col, glow); }
    [-1, 1].forEach(function (k) { lamp(k * (CARW / 2 - 0.26), 0.7, CARL / 2 + 0.04, 0.34, 0.1, [1, 0.97, 0.88], 1.0); lamp(k * (CARW / 2 - 0.26), 0.78, -CARL / 2 - 0.04, 0.34, 0.1, [0.95, 0.08, 0.06], 0.7); });
  }
  // (the film's clock, for the things that move by it - the pillars, THE GLITCH - so a frame stepped by hand is at the right moment)
  BC.cineNearRoute = function (x, z, r) { if (!on) return false; for (var i = 1; i < ROUTE.length; i++) { var a = ROUTE[i - 1], b = ROUTE[i], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
      if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < r) return true; } return false; };
  BC.cineClock = function () { return on ? T * 1000 : performance.now(); };
  function frameAt(t) { if (!on || !SH) return; var a = 0, k = 0; while (k < SH.length - 1 && t >= a + SH[k].d) { a += SH[k].d; k++; }
    T = t; if (k !== cur) { t0s = a; cur = k; enter(SH[k]); if (gateAnim) gateAnim[0] = a; } }
  // ---- the opening film as a video (media/intro.mp4, rendered from the film itself by tools/film/render.py at film quality - motion
  //  blur, extra smoothing, the filmic grade): played full screen with the narrator and the subtitles kept to its clock; the game's
  //  own drawing rests meanwhile. If it cannot start within 6 s (no connection, a browser that will not play it), the film is played
  //  live in the game instead ----
  // (v215: fetched while the title screen is up - by the time Start is pressed the film's opening is already here and it plays at
  //  once, instead of sitting on a black screen buffering)
  var PRE = null;
  function preloadFilm() { voInit(); if (PRE || RENDER || VIDEO) return; try { var v = document.createElement('video'); if (!v.canPlayType || !v.canPlayType('video/mp4')) return;
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; v.src = FILM_SRC; v.__src = FILM_SRC; v.load(); PRE = v; } catch (e) { PRE = null; } }
  function introVideo(cb) {
    var title = 'THE GLITCH PROTOCOL<small>ENNISKILLEN ROYAL GRAMMAR SCHOOL</small>';
    var v = PRE || document.createElement('video'), started = false, failed = false, to = null; PRE = null;
    function live() { if (failed || VIDEO !== v) return; failed = true; clearTimeout(to); hush();   // (not once the film has ended - removing the video rejects its play() too)
      if (VIDEO === v) { VIDEO = null; BC.__noRender = false; } try { v.pause(); v.remove(); } catch (e) {} if (on) { on = false; hide(); HID.forEach(function (h) { h[0].style.visibility = h[1]; }); HID = []; } start(shots(), cb, title); }
    try { if (!v.canPlayType || !v.canPlayType('video/mp4')) { start(shots(), cb, title); return; } } catch (e) { start(shots(), cb, title); return; }
    if (v.__src !== FILM_SRC) v.src = FILM_SRC; v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; v.id = 'cineVid';
    v.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;background:#000;z-index:38';
    document.body.appendChild(v);
    start(shots(), cb, title); VIDEO = v; BC.__noRender = true; T = 0; cur = -1;
    v.addEventListener('error', live); v.addEventListener('playing', function () { started = true; clearTimeout(to); });
    v.addEventListener('ended', function () { if (VIDEO === v) finish(); });
    to = setTimeout(function () { if (!started) live(); }, 6000);
    var p = v.play(); if (p && p.catch) p.catch(live);
    (function tick() { if (VIDEO !== v || !on) return; T = v.currentTime || 0;
      var a = 0, k = 0; while (k < SH.length - 1 && T >= a + SH[k].d) { a += SH[k].d; k++; }
      if (k !== cur && started) { cur = k; t0s = a; enter(SH[k]); }
      var s2 = SH[cur] || SH[0], u2 = (T - t0s) / s2.d; if (ui) ui.cineRed.style.opacity = s2.fire ? (0.35 + 0.35 * Math.sin(T * 9)) * sm(u2 * 3) : 0;
      requestAnimationFrame(tick); })();
  }
  // ---- a pixel-art title (v181): chunky 8-bit letters (a 5 x 7 font) built out of square pixels that fly in from all over the screen
  //  and snap into place, left to right, in a rolling rainbow; a glow behind them, now and then a glitch - a band of rows torn sideways
  //  with the colours split - and at the end the pixels drop away. lines: [[text, size (fraction of the screen's width the big line
  //  fills), delay s]], dur: seconds it stays ----
  var PF = { A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110',
    E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001',
    I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111',
    M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000',
    Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100',
    U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011101110001', X: '10001100010101000100010101000110001',
    Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111', ' ': '00000000000000000000000000000000000' };
  function pixelTitle(lines, dur) {
    var cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:41;pointer-events:none'; document.body.appendChild(cv);
    var c = cv.getContext('2d'), W = 0, H = 0, P = [], t0 = performance.now(), raf = 0;
    function layout() { W = cv.width = innerWidth; H = cv.height = innerHeight; P = []; var y = H * 0.36;
      lines.forEach(function (L, li) { var txt = L[0].toUpperCase(), cols = txt.length * 6 - 1, ps = Math.max(2, Math.floor(W * L[1] / cols)), x0 = Math.round((W - cols * ps) / 2), y0 = Math.round(y);
        for (var k = 0; k < txt.length; k++) { var g = PF[txt[k]] || PF[' ']; for (var r = 0; r < 7; r++) for (var q = 0; q < 5; q++) if (g[r * 5 + q] === '1') {
          var col = k * 6 + q, a = Math.random() * 6.283, d = (0.6 + Math.random() * 0.6) * Math.max(W, H);
          P.push({ x: x0 + col * ps, y: y0 + r * ps, s: ps, sx: W / 2 + Math.cos(a) * d, sy: H / 2 + Math.sin(a) * d, del: (L[2] || 0) + col / cols * 0.9 + Math.random() * 0.25, hue: col / cols * 320, li: li, row: r, vy: 0, vx: (Math.random() - 0.5) * 6, fall: Math.random() * 0.6 }); } }
        y += ps * 7 + Math.max(14, ps * 2.6); }); }
    layout(); window.addEventListener('resize', layout);
    function ease(t) { t = Math.max(0, Math.min(1, t)); var k = 1.7; t -= 1; return 1 + t * t * ((k + 1) * t + k); }
    (function frame() { var t = (performance.now() - t0) / 1000; c.clearRect(0, 0, W, H);
      var out = t > dur - 1.1 ? (t - (dur - 1.1)) : 0, gl = Math.floor(t * 1.6) !== Math.floor((t - 0.016) * 1.6) || (Math.sin(t * 23) > 0.985), band = Math.floor(Math.random() * 7), tear = gl ? (Math.random() - 0.5) * 30 : 0;
      for (var pass = 0; pass < 2; pass++) for (var i = 0; i < P.length; i++) { var p = P[i], u = (t - p.del) / 0.9; if (u <= 0) continue;
        var e = ease(u), x = p.sx + (p.x - p.sx) * e, y = p.sy + (p.y - p.sy) * e;
        if (out > 0) { var o = Math.max(0, out - p.fall * 0.5); x += p.vx * o * 60; y += o * o * 900 * (0.6 + p.fall); }
        if (gl && p.row === band && p.li === 0) x += tear;
        var hue = (p.hue + t * 90) % 360, al = out > 0 ? Math.max(0, 1 - out / 1.1) : Math.min(1, u * 2);
        if (pass === 0) { c.globalAlpha = al * 0.35; c.fillStyle = 'hsl(' + hue + ',100%,60%)'; c.fillRect(x - p.s * 0.35, y - p.s * 0.35, p.s * 1.7, p.s * 1.7); continue; }   // (the glow)
        c.globalAlpha = al; if (gl && p.row === band) { c.fillStyle = 'rgba(255,40,90,.8)'; c.fillRect(x - 3, y, p.s - 1, p.s - 1); c.fillStyle = 'rgba(40,220,255,.8)'; c.fillRect(x + 3, y, p.s - 1, p.s - 1); }
        c.fillStyle = 'hsl(' + hue + ',95%,' + (p.li ? 82 : 62) + '%)'; c.fillRect(x, y, p.s - Math.max(1, p.s * 0.08), p.s - Math.max(1, p.s * 0.08));
        c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x, y, p.s * 0.35, p.s * 0.18); }   // (a highlight on each pixel)
      c.globalAlpha = 1;
      if (t < dur) raf = requestAnimationFrame(frame); else { window.removeEventListener('resize', layout); cv.remove(); } })();
    return { stop: function () { cancelAnimationFrame(raf); window.removeEventListener('resize', layout); cv.remove(); } };
  }
  // ---- the title (after the first quest, as the big games do): the camera rises from the front lawns into a wide sweep over the
  //  school and down to Lough Erne, and BYTE CITY draws itself together across the screen over a swelling synth chord ----
  function titleCard(cb) {
    if (on || !RP) { if (cb) cb(); return; }
    var me = RP.me, back = [me.x, me.y, me.z, me.yaw, me.pitch];
    var e0 = [-12, g(-12, 78) + 2.2, 78], e1 = [-58, g(-58, 150) + 58, 150], t0 = [-28, 7, -8], t1 = [-30, -6, -95];
    start([{ d: 10.5, cap: '', focus: [-25, 20],
      cam: function (u) { var k = sm(u), e = lerp(e0, e1, k); e[1] = Math.max(e[1], g(e[0], e[2]) + 2); return { eye: e, tgt: lerp(t0, t1, sm(Math.min(1, u * 1.2))), fov: 1.0 - 0.15 * k }; } }],
      function () { me.x = back[0]; me.y = back[1]; me.z = back[2]; me.yaw = back[3]; me.pitch = back[4]; if (cb) cb(); });
    setTimeout(function () { if (on) pixelTitle([['BYTE CITY', 0.72, 0], ['THE GLITCH PROTOCOL', 0.36, 1.1]], 6.6); }, 2900);
    if (BC.Audio) BC.Audio.play('title');
  }
  // ---- an area cleared: the camera circles its network node coming back online ----
  function zoneCleared(zn) {
    if (on || !zn || !RP) return; var c = zn.node ? [zn.node.x, zn.node.z] : [zn.cx, zn.cz], gy = g(c[0], c[1]), me = RP.me, back = [me.x, me.y, me.z, me.yaw, me.pitch];
    start([{ d: 5.5, cap: zn.name + ' secured — THE GLITCH has lost its hold here for good', say: zn.name + ' secured. The Glitch has lost its hold here, for good.', focus: c, wait: true,
      cam: function (u) { var a = u * 1.6, r = 9 + u * 4; return { eye: [c[0] + Math.sin(a) * r, gy + 2.5 + u * 3, c[1] + Math.cos(a) * r], tgt: [c[0], gy + 1.2, c[1]], fov: 1.0 }; } }],
      function () { me.x = back[0]; me.y = back[1]; me.z = back[2]; me.yaw = back[3]; me.pitch = back[4]; });
  }
  BC.cine = {
    get on() { return on; }, get isIntro() { return on && INTRO; }, get locked() { return on && SH && SH[cur] && (SH[cur].fire || cur > SH.indexOf(SH.filter(function (q) { return q.fire; })[0] || SH[SH.length - 1])) ? true : false; },
    intro: function (cb) { routeInit(); introVideo(cb); },
    preload: preloadFilm,
    // (the film renderer, tools/film/render.py: the film shot by shot at any moment, the frames stepped by hand)
    renderBegin: function () { routeInit(); RENDER = true; start(shots(), null, null); filmLook(true); BC.stepMode = true; return SH.reduce(function (a, q) { return a + q.d; }, 0); },
    renderAt: function (t) { frameAt(t); },
    renderEnd: function () { RENDER = false; finish(); if (BC.stepOff) BC.stepOff(); },
    shotTimes: function () { var a = 0; return (SH || shots()).map(function (q) { var r = [a, q.d, q.cap || '', q.say || q.cap || '']; a += q.d; return r; }); },
    zoneCleared: zoneCleared, titleCard: titleCard, pixelTitle: pixelTitle, skip: finish,   // (for the tests; there is no skip in the game)
    seek: function (t) { if (!on || !SH) return; hush(); var a = 0, k = 0; while (k < SH.length - 1 && t >= a + SH[k].d) { a += SH[k].d; k++; } T = t; t0s = a; cur = k; enter(SH[k]); if (gateAnim) gateAnim[0] = a; },   // (for the tests: the shots at their own lengths)
    entrance: [-40.06, -30.6],
    route: function (d) { return routeAt(d); }, routeLen: function () { routeInit(); return RLEN; }   // (for the tests: the car's road clear of every post and wall)
  };
  window.addEventListener('keydown', function (e) { if (!on) return; if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); } }, true);   // (the keys do nothing meanwhile)
  BC.hooks = BC.hooks || [];
  BC.hooks.push({ ready: function (rp) { RP = rp; W = rp.W; R = rp.R; var ub = BC.uiBusy; BC.uiBusy = function () { return on || (ub ? ub() : false); }; },
    update: update, draw: function (R2) { drawCar(R2, false); }, shadow: function (R2) { drawCar(R2, true); } });
})(window.BC = window.BC || {});
