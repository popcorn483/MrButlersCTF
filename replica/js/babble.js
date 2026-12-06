/* The characters' voices in conversation (v220): squeaky cartoon chatter, as the worms talk in Worms - no real words, a quick run
   of high, bright syllables in time with the line, each character with a pitch of their own. Every syllable is a buzzing note
   through two vowel filters (the vowels of the line's own words, so it rises and falls like the sentence), with a tick of noise for
   its consonant; a pause at each comma and full stop, a lift at a question. Robots chirp in square-wave steps; PIXEL beeps. */
(function (BC) {
  'use strict';
  var ctx = null, bus = null, NOISE = null, live = [], until = 0;
  function ac() {
    if (!ctx) { ctx = (BC.Audio && BC.Audio.unlock && BC.Audio.unlock()) || null; if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') try { ctx.resume(); } catch (e) {}
    if (!bus) { bus = ctx.createGain(); bus.gain.value = 1; var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160; bus.connect(hp); hp.connect(ctx.destination);
      var n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; NOISE = b; }
    return ctx;
  }
  // vowel formants (Hz), lifted for the small squeaky voices
  var VOW = { a: [800, 1250], e: [520, 1950], i: [330, 2450], o: [520, 920], u: [360, 820], y: [330, 2300] };
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
  // a character's voice from who they are: { f: pitch, rate: syllables a second, fm: formant lift, wave, robot, wob }
  function voice(who) {
    who = who || {}; var name = String(who.name || ''), id = String(who.id || name), h = hash(id + '|' + name), k = who.kind || '';
    if (id === 'pix' || /^PIXEL$/.test(name)) return { f: 880, rate: 15, fm: 1.6, wave: 'square', robot: true, wob: 0, vol: 0.05 };
    if (id === 'me' || name === 'You') return { f: 430, rate: 13, fm: 1.35, wave: 'sawtooth', robot: false, wob: 0.06, vol: 0.075 };
    if (k === 'robot' || /bot\b|-bot|Bot$/i.test(name) || /switch/i.test(who.role || '')) return { f: 240 + h * 160, rate: 12, fm: 1.25, wave: 'square', robot: true, wob: 0, vol: 0.055 };
    var fem = who.fem != null ? who.fem : /^(Mrs|Miss|Ms|Mx)\b/.test(name);
    if (k === 'pupil' || /pupil/i.test(who.role || '')) return { f: (fem ? 560 : 470) + h * 110, rate: 14 + h * 2, fm: 1.45, wave: 'sawtooth', robot: false, wob: 0.07, vol: 0.075 };
    if (/^Mr\b/.test(name) || (!fem && /^(Dr|Sir)\b/.test(name))) return { f: 300 + h * 90, rate: 12 + h * 2, fm: 1.25, wave: 'sawtooth', robot: false, wob: 0.05, vol: 0.08 };
    if (fem) return { f: 400 + h * 100, rate: 12.5 + h * 2, fm: 1.35, wave: 'sawtooth', robot: false, wob: 0.05, vol: 0.075 };
    return { f: 330 + h * 200, rate: 12.5 + h * 2, fm: 1.3, wave: 'sawtooth', robot: false, wob: 0.06, vol: 0.075 };
  }
  // the line as syllables: [vowel, onset consonants, pause after (s), question]
  function syllables(text) {
    var t = String(text || '').replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').toLowerCase(), out = [], q = /\?\s*$/.test(t.trim());
    var words = t.split(/(\s+)/), sylls = 0;
    for (var i = 0; i < words.length && sylls < 46; i++) { var w = words[i]; if (!w.trim()) continue;
      var core = w.replace(/[^a-z']/g, ''), m = core.match(/[^aeiouy]*[aeiouy]+/g) || (core ? [core + 'a'] : []); if (!m.length && /\d/.test(w)) m = ['e', 'o'];
      m = m.slice(0, 4);
      var pz = /[.!?…]$/.test(w) ? 0.26 : /[,;:—-]$/.test(w) ? 0.15 : 0.035;
      m.forEach(function (g, j) { var v = (g.match(/[aeiouy]/) || ['a'])[0], on = g.replace(/[aeiouy]+$/, ''); out.push([v, on, j === m.length - 1 ? pz : 0, false]); sylls++; }); }
    if (out.length && q) out[out.length - 1][3] = true;
    return out;
  }
  function stop() {
    var c = ctx; if (!c) return; var now = c.currentTime;
    live.forEach(function (n) { try { if (n.gain) { n.gain.cancelScheduledValues(now); n.gain.setTargetAtTime(0, now, 0.012); } if (n.stop) n.stop(now + 0.06); } catch (e) {} }); live = []; until = 0;
  }
  function on() { try { return localStorage.getItem('mbctf-voices') !== '0'; } catch (e) { return true; } }
  function speak(text, who) {
    stop(); if (!on()) return 0; var c = ac(); if (!c) return 0; var V = voice(who), S = syllables(text); if (!S.length) return 0;
    var t = c.currentTime + 0.05, dur = 1 / V.rate, n = S.length;
    S.forEach(function (sy, k) {
      var u = k / Math.max(1, n - 1), F = VOW[sy[0]] || VOW.a, len = dur * (0.62 + Math.random() * 0.3);
      // the tune: a lift at the start of each phrase, falling through it; up at a question's end; a wobble of its own per syllable
      var f = V.f * (1.12 - 0.22 * u + (sy[3] ? 0.35 : 0) + (Math.random() - 0.5) * 2 * (V.robot ? 0.18 : V.wob));
      if (V.robot) f = Math.round(f / 40) * 40;
      var o = c.createOscillator(), g = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), mix = c.createGain();
      o.type = V.wave; o.frequency.setValueAtTime(f, t); if (!V.robot) o.frequency.exponentialRampToValueAtTime(f * (sy[3] && k === n - 1 ? 1.3 : 0.9 + Math.random() * 0.15), t + len);
      f1.type = 'bandpass'; f1.frequency.value = F[0] * V.fm; f1.Q.value = 5; f2.type = 'bandpass'; f2.frequency.value = F[1] * V.fm; f2.Q.value = 7;
      o.connect(f1); o.connect(f2); f1.connect(mix); f2.connect(mix); mix.gain.value = 1; mix.connect(g); g.connect(bus);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(V.vol * 6.5, t + 0.008); g.gain.exponentialRampToValueAtTime(V.vol * 4, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.start(t); o.stop(t + len + 0.02); live.push(o); live.push(g);
      if (sy[1] && /[stkpcfhzx]/.test(sy[1]) && NOISE) {   // (a consonant's tick: a breath of bright noise before the vowel)
        var ns = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(); ns.buffer = NOISE; nf.type = 'bandpass'; nf.frequency.value = /[sz]/.test(sy[1]) ? 6500 : /[fh]/.test(sy[1]) ? 3500 : 2600; nf.Q.value = 1.2;
        ns.connect(nf); nf.connect(ng); ng.connect(bus); var tn = Math.max(c.currentTime, t - 0.012);
        ng.gain.setValueAtTime(0.0001, tn); ng.gain.exponentialRampToValueAtTime(V.vol * 1.8, tn + 0.004); ng.gain.exponentialRampToValueAtTime(0.0001, tn + 0.03);
        ns.start(tn, Math.random() * 0.5); ns.stop(tn + 0.035); live.push(ns); }
      t += dur + sy[2];
    });
    until = t; return t - c.currentTime;
  }
  BC.Babble = { speak: speak, stop: stop, voice: voice, on: on, set: function (v) { try { localStorage.setItem('mbctf-voices', v ? '1' : '0'); } catch (e) {} if (!v) stop(); }, talking: function () { return !!ctx && ctx.currentTime < until; } };
})(window.BC = window.BC || {});
