/* The Glitch Protocol (replica) — the soundtrack (v213): music played live by the browser (Web Audio), so every piece loops without a
   seam and one fades into the next as the story moves on:
     explore  — out in the grounds: a gentle, hopeful air in D dorian - warm pads, a plucked harp-like arpeggio, a soft low-whistle
                melody with a Fermanagh lilt, a shaker
     indoor   — in the school: light and a little mischievous - marimba figures over soft chords, a walking bass, brushed hats
     combat   — malware close and hunting you: E minor at 140 - driving octave bass, four-to-the-floor kick, snare, sixteenth hats,
                syncopated synth stabs and a racing arpeggio
     boss     — THE GLITCH at Portora Castle: D harmonic minor at 150 - taiko drums, a dark choir pad, heavy bass, stabs
     cinema   — the opening film: suspense - a low drone, a heartbeat pulse, sparse piano, strings swelling; kept under the narration
     victory  — a short fanfare when an area is cleared
   The game picks the piece each moment (js/play.js hook: the film, the boss, malware chasing you, indoors or out); M turns the
   music off and on (remembered). Nothing plays until the first tap or key - browsers only start sound a gesture has allowed. */
(function (BC) {
  'use strict';
  var ctx = null, master = null, verb = null, dly = null, on = true, vol = 0.36, started = false;
  try { on = localStorage.getItem('mbctf-music') !== 'off'; } catch (e) {}
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function init() {
    if (ctx) return ctx;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    return graph(on ? vol : 0); }
  function graph(mv) {   // (the master bus, the hall, the echo and the noise - for the live context, or an offline one when recording)
    master = ctx.createGain(); master.gain.value = mv;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    master.connect(comp); comp.connect(ctx.destination);
    // a hall reverb: an impulse of decaying stereo noise
    verb = ctx.createConvolver(); var len = Math.floor(ctx.sampleRate * 2.8), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    verb.buffer = ir; var vg = ctx.createGain(); vg.gain.value = 0.32; verb.connect(vg); vg.connect(master);
    // a dotted-eighth echo for the plucked parts
    dly = ctx.createDelay(1.5); var fb = ctx.createGain(), dg = ctx.createGain(); fb.gain.value = 0.33; dg.gain.value = 0.22; dly.connect(fb); fb.connect(dly); dly.connect(dg); dg.connect(master); dg.connect(verb);
    NOISE = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var nd = NOISE.getChannelData(0); for (var k = 0; k < nd.length; k++) nd[k] = Math.random() * 2 - 1;
    return ctx; }
  var NOISE = null;
  // ---------------- instruments: each plays into a track's own gain (so a piece can fade as a whole) ----------------
  function env(g, t, a, peak, hold, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel); }
  function out(node, T, wet, echo) { node.connect(T.g); if (wet) { var s = ctx.createGain(); s.gain.value = wet; node.connect(s); s.connect(verb); } if (echo) { var e = ctx.createGain(); e.gain.value = echo; node.connect(e); e.connect(dly); } }
  function osc(type, f, t, end, det) { var o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.start(t); o.stop(end); return o; }
  var I = {
    pad: function (T, t, notes, dur, v, cut) { notes.forEach(function (n) { var g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(cut || 1100, t); lp.Q.value = 0.4;
        [-7, 7].forEach(function (dt) { osc('sawtooth', midi(n), t, t + dur + 1.8, dt).connect(lp); }); osc('triangle', midi(n - 12), t, t + dur + 1.8).connect(lp);
        lp.connect(g); env(g, t, Math.min(1.2, dur * 0.4), v / notes.length, Math.max(0, dur - 1.0), 1.6); out(g, T, 0.5); }); },
    choir: function (T, t, notes, dur, v) { notes.forEach(function (n) { var g = ctx.createGain(), bp1 = ctx.createBiquadFilter(), bp2 = ctx.createBiquadFilter(); bp1.type = bp2.type = 'bandpass'; bp1.frequency.value = 750; bp2.frequency.value = 1150; bp1.Q.value = bp2.Q.value = 2.5;
        [-9, 0, 9].forEach(function (dt) { var o = osc('sawtooth', midi(n), t, t + dur + 2, dt); o.connect(bp1); o.connect(bp2); }); bp1.connect(g); bp2.connect(g);
        env(g, t, 0.9, v * 2.2 / notes.length, Math.max(0, dur - 1), 1.8); out(g, T, 0.7); }); },
    pluck: function (T, t, n, v, echo) { var g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3800, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.35);
        osc('triangle', midi(n), t, t + 1.2).connect(lp); osc('sine', midi(n + 12), t, t + 0.5).connect(lp); lp.connect(g); env(g, t, 0.004, v, 0, 0.9); out(g, T, 0.35, echo === undefined ? 0.6 : echo); },
    marimba: function (T, t, n, v) { var g = ctx.createGain(); osc('sine', midi(n), t, t + 0.7).connect(g); var g2 = ctx.createGain(); g2.gain.value = 0.25; osc('sine', midi(n) * 4, t, t + 0.15).connect(g2); g2.connect(g);
        env(g, t, 0.003, v, 0, 0.45); out(g, T, 0.25, 0.25); },
    piano: function (T, t, n, v) { var g = ctx.createGain(); [[1, 1], [2, 0.35], [3, 0.12], [4.01, 0.06]].forEach(function (h) { var hg = ctx.createGain(); hg.gain.value = h[1]; osc('sine', midi(n) * h[0], t, t + 3).connect(hg); hg.connect(g); });
        env(g, t, 0.005, v, 0.05, 2.6); out(g, T, 0.6, 0.15); },
    whistle: function (T, t, n, dur, v) { var g = ctx.createGain(), o = osc('sine', midi(n), t, t + dur + 0.5), lfo = osc('sine', 5.2, t, t + dur + 0.5), lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(midi(n) * 0.008, t + Math.min(0.5, dur));
        lfo.connect(lg); lg.connect(o.frequency); var b = ctx.createBufferSource(); b.buffer = NOISE; var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = midi(n) * 2; bp.Q.value = 6; var bg = ctx.createGain(); bg.gain.value = 0.05; b.connect(bp); bp.connect(bg); bg.connect(g); b.start(t); b.stop(t + dur + 0.3);
        o.connect(g); env(g, t, 0.07, v, Math.max(0, dur - 0.1), 0.3); out(g, T, 0.55, 0.2); },
    bass: function (T, t, n, dur, v, cut) { var g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(cut || 520, t); lp.Q.value = 3;
        osc('sawtooth', midi(n), t, t + dur + 0.2).connect(lp); osc('sine', midi(n - 12), t, t + dur + 0.2).connect(g); lp.connect(g); env(g, t, 0.005, v, Math.max(0, dur - 0.05), 0.12); out(g, T, 0.05); },
    stab: function (T, t, notes, v) { notes.forEach(function (n) { var g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(5200, t); lp.frequency.exponentialRampToValueAtTime(900, t + 0.18);
        [-10, 10].forEach(function (dt) { osc('sawtooth', midi(n), t, t + 0.4, dt).connect(lp); }); lp.connect(g); env(g, t, 0.003, v / notes.length, 0.03, 0.18); out(g, T, 0.3, 0.3); }); },
    kick: function (T, t, v) { var g = ctx.createGain(), o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); o.start(t); o.stop(t + 0.45); o.connect(g); env(g, t, 0.002, v, 0.02, 0.32); out(g, T, 0); },
    snare: function (T, t, v) { var b = ctx.createBufferSource(); b.buffer = NOISE; var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.8; var g = ctx.createGain(); b.connect(bp); bp.connect(g); b.start(t); b.stop(t + 0.3);
        env(g, t, 0.002, v, 0.01, 0.17); var tg = ctx.createGain(); osc('triangle', 185, t, t + 0.15).connect(tg); env(tg, t, 0.002, v * 0.6, 0, 0.09); tg.connect(g); out(g, T, 0.25); },
    hat: function (T, t, v, open) { var b = ctx.createBufferSource(); b.buffer = NOISE; var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7200; var g = ctx.createGain(); b.connect(hp); hp.connect(g); b.start(t); b.stop(t + 0.4);
        env(g, t, 0.001, v, 0, open ? 0.22 : 0.045); out(g, T, 0.1); },
    shaker: function (T, t, v) { var b = ctx.createBufferSource(); b.buffer = NOISE; var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 1.2; var g = ctx.createGain(); b.connect(bp); bp.connect(g); b.start(t); b.stop(t + 0.2);
        env(g, t, 0.02, v, 0, 0.07); out(g, T, 0.15); },
    taiko: function (T, t, v, f) { var g = ctx.createGain(), o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f || 95, t); o.frequency.exponentialRampToValueAtTime((f || 95) * 0.62, t + 0.25); o.start(t); o.stop(t + 0.8); o.connect(g);
        var b = ctx.createBufferSource(); b.buffer = NOISE; var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; var ng = ctx.createGain(); ng.gain.value = 0.4; b.connect(lp); lp.connect(ng); ng.connect(g); b.start(t); b.stop(t + 0.15);
        env(g, t, 0.003, v, 0.03, 0.55); out(g, T, 0.45); },
    drone: function (T, t, notes, dur, v) { notes.forEach(function (n) { var g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 480; osc('sawtooth', midi(n), t, t + dur + 3, -4).connect(lp); osc('sawtooth', midi(n), t, t + dur + 3, 4).connect(lp);
        lp.connect(g); env(g, t, 2.0, v / notes.length, Math.max(0, dur - 2), 2.5); out(g, T, 0.6); }); }
  };
  // ---------------- the pieces: a tempo, a length in bars, and what plays on each sixteenth ----------------
  var D = 50, E = 52, C = 48, A = 45;   // (MIDI roots)
  var P = {
    explore: { bpm: 84, bars: 8, vol: 0.9, chords: [[62, 65, 69], [60, 64, 67], [59, 62, 67], [62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 62, 65], [62, 65, 69]],
      // a low-whistle air over the chords (bar, sixteenth, note, length in sixteenths)
      tune: [[0, 0, 74, 6], [0, 6, 72, 2], [0, 8, 69, 8], [1, 0, 67, 4], [1, 4, 69, 4], [1, 8, 72, 8], [2, 0, 71, 6], [2, 6, 69, 2], [2, 8, 67, 8], [3, 0, 69, 12],
        [4, 0, 70, 6], [4, 6, 69, 2], [4, 8, 65, 8], [5, 0, 67, 4], [5, 4, 69, 4], [5, 8, 72, 8], [6, 0, 74, 4], [6, 4, 72, 4], [6, 8, 69, 8], [7, 0, 74, 12]],
      step: function (T, t, bar, s, bt) { var ch = this.chords[bar % 8];
        if (s === 0) I.pad(T, t, ch, bt * 4 * 0.98, 0.16, 1000);
        if (s % 2 === 0) { var arp = [0, 1, 2, 1, 0, 2, 1, 2][(s / 2) % 8], n = ch[arp] - 12 + (s % 8 === 6 ? 12 : 0); I.pluck(T, t, n, 0.07, 0.5); }
        if (s === 0) I.bass(T, t, ch[0] - 24, bt * 3, 0.13, 300);
        if (s % 4 === 2) I.shaker(T, t, 0.035);
        if (bar >= 0) this.tune.forEach(function (q) { if (q[0] === bar % 8 && q[1] === s) I.whistle(T, t, q[2], q[3] * bt / 4, 0.06); }); } },
    indoor: { bpm: 100, bars: 4, vol: 0.85, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
      fig: [0, -1, 2, 1, -1, 2, 0, 1, 2, -1, 1, 0, 2, 1, -1, 1],
      step: function (T, t, bar, s, bt) { var ch = this.chords[bar % 4];
        if (s === 0) I.pad(T, t, ch, bt * 4 * 0.98, 0.09, 1400);
        var f = this.fig[s]; if (f >= 0) I.marimba(T, t, ch[f] + 12 + (s > 11 && f === 2 ? 12 : 0), 0.11);
        if (s % 4 === 0) I.bass(T, t, ch[0] - 12 - (s === 8 ? 0 : 0) + (s === 8 ? 7 : 0), bt * 0.9, 0.11, 600);
        if (s % 2 === 1) I.hat(T, t, 0.02); if (s === 4 || s === 12) I.snare(T, t, 0.03); if (s === 0) I.kick(T, t, 0.12); } },
    combat: { bpm: 140, bars: 4, vol: 1.0, chords: [[52, 55, 59], [48, 52, 55], [45, 48, 52], [47, 51, 54]],
      step: function (T, t, bar, s, bt) { var ch = this.chords[bar % 4], r = ch[0] - 24;
        if (s % 2 === 0) I.bass(T, t, s % 4 === 2 ? r + 12 : r, bt * 0.45, 0.16, 700);
        if (s % 4 === 0) I.kick(T, t, 0.34); if (s === 4 || s === 12) I.snare(T, t, 0.22); I.hat(T, t, s % 4 === 2 ? 0.05 : 0.025, s === 14);
        if (s === 0 || s === 3 || s === 6 || s === 10) I.stab(T, t, [ch[0] + 12, ch[1] + 12, ch[2] + 12], 0.12);
        I.pluck(T, t, ch[[0, 1, 2, 1][s % 4]] + 24 + (s >= 8 ? 2 * (bar % 2) : 0), 0.045, 0.15);
        if (s === 0 && bar % 2 === 0) I.pad(T, t, [ch[0] + 12, ch[2] + 12], bt * 8 * 0.95, 0.07, 1800); } },
    boss: { bpm: 150, bars: 4, vol: 1.0, chords: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]],
      step: function (T, t, bar, s, bt) { var ch = this.chords[bar % 4], r = ch[0] - 24;
        if (s === 0) I.choir(T, t, [ch[0] + 12, ch[1] + 12, ch[2] + 12], bt * 4 * 0.97, 0.16);
        if ([0, 3, 6, 8, 11, 14].indexOf(s) >= 0) I.taiko(T, t, s === 0 || s === 8 ? 0.42 : 0.26, s % 8 === 0 ? 80 : 110);
        if (s % 2 === 0) I.bass(T, t, r, bt * 0.5, 0.17, 480);
        if (s === 4 || s === 12) I.snare(T, t, 0.18); if (s % 2 === 1) I.hat(T, t, 0.025);
        if (s === 2 || s === 10) I.stab(T, t, [ch[0] + 12, ch[1] + 12, ch[2] + 12], 0.13);
        if (bar % 2 === 1 && s % 2 === 0) I.pluck(T, t, ch[(s / 2) % 3] + 24, 0.04, 0.2); } },
    cinema: { bpm: 60, bars: 8, vol: 0.75, notes: [62, 65, 69, 67, 64, 72, 70, 69],
      step: function (T, t, bar, s, bt) {
        if (s === 0 && bar % 4 === 0) I.drone(T, t, [38, 45], bt * 16, 0.22);
        if (s === 0 || s === 4 || s === 8 || s === 12) { I.kick(T, t, 0.12); I.kick(T, t + 0.16, 0.07); }   // (a heartbeat)
        if (s === 0 && bar % 2 === 1) I.pad(T, t, [62, 65, 69].map(function (n) { return n + (bar % 4 === 3 ? -2 : 0); }), bt * 8, 0.08, 900);
        if (s === 8 && bar % 2 === 0) I.piano(T, t, this.notes[bar % 8], 0.09);
        if (s === 14 && bar % 4 === 3) I.piano(T, t, this.notes[(bar + 3) % 8] + 12, 0.05); } },
    victory: { bpm: 120, bars: 2, vol: 1.0, once: true,
      step: function (T, t, bar, s, bt) { if (bar > 0) { if (s === 0) I.pad(T, t, [60, 64, 67, 72], bt * 6, 0.18, 2400); return; }
        if (s % 2 === 0 && s < 8) I.stab(T, t, [[60, 64, 67], [64, 67, 72], [67, 72, 76], [72, 76, 79]][s / 2], 0.2);
        if (s === 8) { I.pad(T, t, [60, 64, 67, 72], bt * 4, 0.2, 2600); I.kick(T, t, 0.2); I.taiko(T, t, 0.2, 120); } if (s < 8 && s % 2 === 0) I.taiko(T, t, 0.12, 140); } }
  };
  // ---------------- playing: a lookahead scheduler; each playing piece has its own fader ----------------
  var LIVE = [], want = null, cur = null, timer = null;
  function startPiece(name, fadeIn) { var p = P[name]; if (!p || !init()) return null;
    var g = ctx.createGain(); g.gain.value = 0.0001; g.connect(master); var t0 = ctx.currentTime + 0.08;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(p.vol, t0 + (fadeIn || 2.5));
    var T = { name: name, p: p, g: g, next: t0, bar: 0, s: 0, dying: false }; LIVE.push(T); return T; }
  function fadeOut(T, sec) { if (!T || T.dying) return; T.dying = true; var t = ctx.currentTime; T.g.gain.cancelScheduledValues(t); T.g.gain.setValueAtTime(Math.max(0.0001, T.g.gain.value), t); T.g.gain.exponentialRampToValueAtTime(0.0001, t + (sec || 2.5)); T.end = t + (sec || 2.5) + 0.2; }
  function tick() {
    if (!ctx) return; var now = ctx.currentTime;
    for (var i = LIVE.length - 1; i >= 0; i--) { var T = LIVE[i];
      if (T.dying && now > T.end) { try { T.g.disconnect(); } catch (e) {} LIVE.splice(i, 1); continue; }
      var bt = 60 / T.p.bpm, st = bt / 4;
      while (T.next < now + 0.25) {
        if (!T.dying || T.next < T.end - 0.5) { try { T.p.step.call(T.p, T, T.next, T.bar, T.s, bt); } catch (e) {} }
        T.next += st; T.s++; if (T.s >= 16) { T.s = 0; T.bar++; if (T.bar >= T.p.bars) { if (T.p.once) { fadeOut(T, 1.5); if (cur === T) { cur = null; } break; } T.bar = 0; } } } }
    // (after a one-off piece, back to what the game wants)
    if (!cur && want && want !== 'victory') cur = startPiece(want, 2.0);
  }
  function play(name, fade) { if (!name) return; want = name; if (!started) return; if (cur && cur.name === name && !cur.dying) return;
    if (cur && cur.p.once && !cur.dying && name !== 'victory') return;   // (let a fanfare finish first)
    if (cur) fadeOut(cur, fade || 2.5); cur = startPiece(name, fade || 2.5); }
  function start() { if (started || !init()) return; started = true; if (ctx.state === 'suspended') ctx.resume(); if (!timer) timer = setInterval(tick, 50); if (want) { cur = startPiece(want, 3); } }
  function gesture() { window.removeEventListener('pointerdown', gesture, true); window.removeEventListener('keydown', gesture, true); start(); }
  window.addEventListener('pointerdown', gesture, true); window.addEventListener('keydown', gesture, true);
  function setOn(v) { on = v; try { localStorage.setItem('mbctf-music', on ? 'on' : 'off'); } catch (e) {} if (master && ctx) { var t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t); master.gain.linearRampToValueAtTime(on ? vol : 0.0001, t + 0.6); } }
  window.addEventListener('keydown', function (e) { if (e.code !== 'KeyM' || e.repeat) return; var tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
    setOn(!on); if (BC.game && BC.game.toast) BC.game.toast(on ? '🎵 Music on <small>M to turn it off</small>' : '🔇 Music off <small>M to turn it back on</small>', 1800); });
  // (the narration sits on top: while a line plays the music dips)
  function duck(d) { if (!master || !ctx || !on) return; var t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t); master.gain.linearRampToValueAtTime(vol * (d ? 0.45 : 1), t + 0.4); }
  // ---------------- the director: which piece the story wants now ----------------
  var combatHold = 0, dirT = 0, lastBossGone = null;
  function director(me, dt) {
    if ((dirT += dt) < 0.4) return; var step = dirT; dirT = 0;
    var C = BC.cine;
    if (C && C.on) { play(C.isIntro ? 'cinema' : (cur && cur.name) || 'explore', 2.5); return; }
    if (!me) return;
    var bossOn = false; try { var gl = BC.game && BC.game.glitch && BC.game.glitch(), cs = BC.game && BC.game.castle && BC.game.castle();
      if (gl && !gl.gone && gl.hp > 0 && cs && Math.hypot(me.x - cs.x, me.z - cs.z) < 70) bossOn = true;
      if (gl && lastBossGone === false && gl.gone) BC.Music.sting(); lastBossGone = gl ? !!gl.gone : null; } catch (e) {}
    if (bossOn) { play('boss', 2); return; }
    var hunt = false; try { var E2 = BC.Combat && BC.Combat.enemies ? BC.Combat.enemies() : [];
      for (var i = 0; i < E2.length; i++) { var e = E2[i]; if (e.alive && (e.state === 'chase' || e.state === 'attack') && Math.abs(e.x - me.x) < 26 && Math.abs(e.z - me.z) < 26) { hunt = true; break; } } } catch (e) {}
    if (hunt) combatHold = 7; else combatHold = Math.max(0, combatHold - step);
    if (combatHold > 0) { play('combat', 1.2); return; }
    var inside = false; try { var z = BC.game && BC.game.zone && BC.game.zone(); inside = !!(z && z.inside); } catch (e) {}
    play(inside ? 'indoor' : 'explore', 3);
  }
  BC.hooks = BC.hooks || []; BC.hooks.push({ update: function (me, dt) { director(me, dt); } });
  // (a piece recorded offline, for a preview: an AudioBuffer of secs seconds)
  function record(name, secs) { var p = P[name]; if (!p) return Promise.reject('no piece');
    var keep = [ctx, master, verb, dly, NOISE], oc = new OfflineAudioContext(2, Math.round(44100 * secs), 44100); ctx = oc; graph(vol);
    var g = ctx.createGain(); g.gain.value = p.vol; g.connect(master); var T = { name: name, p: p, g: g }, bt = 60 / p.bpm, st = bt / 4, bar = 0, s2 = 0;
    for (var t = 0.05; t < secs - 0.5; t += st) { try { p.step.call(p, T, t, bar, s2, bt); } catch (e) {} s2++; if (s2 >= 16) { s2 = 0; bar++; if (bar >= p.bars) { if (p.once) break; bar = 0; } } }
    ctx = keep[0]; master = keep[1]; verb = keep[2]; dly = keep[3]; NOISE = keep[4]; return oc.startRendering(); }
  BC.Music = { play: play, record: record, stop: function () { if (cur) fadeOut(cur, 2); cur = null; want = null; }, sting: function () { play('victory', 0.6); }, duck: duck,
    get on() { return on; }, set on(v) { setOn(!!v); }, get piece() { return cur ? cur.name : null; }, get want() { return want; }, get live() { return LIVE.map(function (T) { return T.name + (T.dying ? '-' : ''); }).join(','); }, pieces: Object.keys(P) };
})(window.BC = window.BC || {});
