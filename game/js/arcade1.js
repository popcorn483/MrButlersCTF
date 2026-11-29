/* Byte City — ICT Stations, part 1. Replayable, scored activities.
   Each game is play(m) -> Promise<score>. The arcade() wrapper shows the intro,
   runs rounds, shows the score and best, and offers Play again. */
(function () {
  'use strict';
  var K = BC.Kit, el = K.el, esc = K.esc, btn = K.btn, shuffle = K.shuffle, pick = K.pick, ri = K.ri, sfx = K.sfx, pad = K.pad;
  var A = {};

  // ---------- shared wrapper ----------
  function arcade(o, play) {
    return new Promise(function (resolve) {
      var m = K.Modal(o.title, o.sub, o.accent), best = null, stopTimer = null;
      m.onAbort = function () { if (stopTimer) stopTimer(); resolve(best); };
      m.timer = function (secs, onEnd) {
        var t0 = performance.now(), bar = el('div', 'ar-timer', '<i></i><span></span>'), alive = true;
        m.prog.innerHTML = ''; m.prog.appendChild(bar);
        (function tick() {
          if (!alive || m.aborted) return;
          var left = Math.max(0, secs - (performance.now() - t0) / 1000);
          bar.firstChild.style.width = (left / secs * 100) + '%'; bar.lastChild.textContent = Math.ceil(left) + 's';
          bar.classList.toggle('low', left < 10);
          if (left <= 0) { alive = false; onEnd(); return; }
          requestAnimationFrame(tick);
        })();
        stopTimer = function () { alive = false; };
        return stopTimer;
      };
      (async function () {
        await K.info(m, o.intro, 'Start ▶');
        while (!m.aborted) {
          var sc = await play(m);
          if (m.aborted) return;
          if (stopTimer) stopTimer();
          sc = Math.max(0, Math.round(sc));
          var newBest = best === null || sc > best; if (newBest) best = sc;
          var passed = sc >= o.pass;
          m.clear(); m.prog.innerHTML = '';
          sfx(passed ? 'win' : 'bad');
          var stars = sc >= o.pass * 1.5 ? 3 : sc >= o.pass ? 2 : sc >= o.pass * 0.5 ? 1 : 0;
          m.body.appendChild(el('div', 'mg-info win', '<div class="mg-big">' + (passed ? '🏆' : '💪') + '</div><div class="ar-stars">' + [0, 1, 2].map(function (k) { return '<i class="' + (k < stars ? '' : 'off') + '">⭐</i>'; }).join('') + '</div><h3>Score: ' + sc + (newBest && best > 0 ? ' <small style="font-size:14px;color:#feca57">NEW BEST!</small>' : '') + '</h3><p>' + (passed ? 'Brilliant — station complete!' : 'You need ' + o.pass + ' to complete this station. Have another go!') + '</p>' + (o.after ? '<div class="ar-after">' + o.after + '</div>' : '')));
          var again = await new Promise(function (res) {
            m.foot.appendChild(btn('↻ Play again', '', function () { res(true); }));
            m.foot.appendChild(btn('Finish', 'go', function () { res(false); }));
          });
          if (!again) { m.destroy(); resolve(best); return; }
        }
      })();
    });
  }
  function score(m, s, extra) { var e = m.body.querySelector('.ar-score'); if (!e) { e = el('div', 'ar-score'); m.body.prepend(e); } e.innerHTML = '⭐ ' + s + (extra ? ' <small>' + extra + '</small>' : ''); }
  // timed "answer as many as you can" loop. gen() -> {html, check(v) | options:[{t, ok}], why}
  function blitz(m, secs, gen, perPoint) {
    return new Promise(function (resolve) {
      var pts = 0, streak = 0, done = false;
      m.timer(secs, function () { done = true; resolve(pts); });
      function next() {
        if (done || m.aborted) return;
        m.clear(); var q = gen();
        score(m, pts, streak > 1 ? '🔥 streak ' + streak : '');
        m.body.appendChild(el('div', 'mg-q ar-big', q.html));
        function result(ok) {
          if (done) return;
          if (ok) { streak++; pts += (perPoint || 10) + Math.min(10, streak * 2); sfx('good'); }
          else { streak = 0; sfx('bad'); m.say('❌ ' + (q.why || ''), 'bad'); }
          setTimeout(next, ok ? 120 : 1100);
        }
        if (q.options) {
          var row = el('div', 'mg-opts' + (q.options.length > 4 ? ' many' : ''));
          q.options.forEach(function (o) { row.appendChild(btn(esc(o.t), 'opt', function () { Array.prototype.forEach.call(row.children, function (b) { b.disabled = true; }); result(o.ok); })); });
          m.body.appendChild(row);
        } else {
          var inp = el('input', 'mg-in'); inp.autocomplete = 'off'; inp.spellcheck = false; inp.placeholder = q.ph || 'Type and press Enter';
          inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter' && inp.value.trim()) result(q.check(inp.value.trim())); });
          m.body.appendChild(inp); setTimeout(function () { inp.focus(); }, 30);
        }
      }
      next();
    });
  }
  A._arcade = arcade; A._blitz = blitz; A._score = score;

  // ======================================================================
  // 1. Binary Blitz
  A.binaryBlitz = function () {
    return arcade({ title: 'Binary Blitz', sub: 'Number systems · against the clock', accent: '#ff9f43', pass: 150,
      intro: '<h3>Binary Blitz ⚡</h3><p>60 seconds. Convert as many numbers as you can between <b>binary</b> and <b>denary</b>. Streaks score bonus points!</p><p class="mono">128 64 32 16 8 4 2 1</p>' },
      function (m) {
        return blitz(m, 60, function () {
          var n = ri(1, 255), b = pad(n.toString(2), 8);
          if (Math.random() < 0.5) return { html: 'What is <b class="mono">' + b + '</b> in denary?', check: function (v) { return +v === n; }, why: b + ' = ' + n, ph: 'Denary number' };
          return { html: 'Write <b>' + n + '</b> as 8-bit binary', check: function (v) { return v.replace(/\s/g, '') === b; }, why: n + ' = ' + b, ph: '8 bits, e.g. 00101101' };
        });
      });
  };

  // 2. Hex Colour Mixer
  A.hexColour = function () {
    return arcade({ title: 'Hex Colour Mixer', sub: 'Hexadecimal colour codes', accent: '#e84393', pass: 240,
      intro: '<h3>Hex colours 🎨</h3><p>Web colours are written as <b class="mono">#RRGGBB</b>: two hex digits each for <b style="color:#e74c3c">red</b>, <b style="color:#27ae60">green</b> and <b style="color:#2980b9">blue</b>. 00 = none, FF (255) = full.</p><p>#FF0000 is red, #FFFF00 is yellow (red + green light), #000000 black, #FFFFFF white.</p><p>Match each target colour. 3 rounds, up to 100 points each.</p>' },
      function (m) {
        var round = 0, total = 0;
        return new Promise(function (resolve) {
          function next() {
            if (round >= 3) return resolve(total);
            round++; m.clear();
            var digits = '0123456789ABCDEF', tgt = [0, 0, 0].map(function () { return pick([0, 3, 6, 9, 12, 15]); }), cur = [8, 8, 8];
            var hexOf = function (a) { return '#' + a.map(function (d) { return digits[d] + digits[d]; }).join(''); };
            score(m, total, 'round ' + round + ' of 3');
            var wrap = el('div', 'hx-wrap'), sw = el('div', 'hx-sw'), mine = el('div', 'hx-sw'), code = el('div', 'hx-code mono');
            sw.style.background = hexOf(tgt); sw.innerHTML = '<span>Target</span>'; mine.innerHTML = '<span>Yours</span>';
            var ctl = el('div', 'hx-ctl');
            ['Red', 'Green', 'Blue'].forEach(function (nm, k) {
              var r = el('div', 'hx-row'); r.innerHTML = '<b>' + nm + '</b>';
              var dn = btn('−', 'chip'), up = btn('+', 'chip'), v = el('span', 'mono hx-v');
              dn.onclick = function () { cur[k] = Math.max(0, cur[k] - 1); upd(); }; up.onclick = function () { cur[k] = Math.min(15, cur[k] + 1); upd(); };
              r.append(dn, v, up); ctl.appendChild(r); r.v = v;
            });
            function upd() { mine.style.background = hexOf(cur); code.textContent = hexOf(cur); Array.prototype.forEach.call(ctl.children, function (r, k) { r.v.textContent = digits[cur[k]] + digits[cur[k]] + ' (' + (cur[k] * 17) + ')'; }); sfx('click'); }
            wrap.append(sw, mine); m.body.append(el('div', 'mg-q', 'Mix the colour to match the target.'), wrap, code, ctl); upd();
            m.foot.appendChild(btn('Lock it in ✓', 'go', function () {
              var d = Math.abs(cur[0] - tgt[0]) + Math.abs(cur[1] - tgt[1]) + Math.abs(cur[2] - tgt[2]), pts = Math.max(0, 100 - d * 9);
              total += pts; m.foot.innerHTML = '';
              m.say((pts > 80 ? '✅ ' : '') + 'Target was <b class="mono">' + hexOf(tgt) + '</b> — you scored ' + pts + '.', pts > 80 ? 'good' : 'info');
              m.foot.appendChild(btn(round < 3 ? 'Next colour →' : 'See score', 'go', next));
            }));
          }
          next();
        });
      });
  };

  // 3. Logic Gates Lab
  var GATES = { AND: function (a, b) { return a & b; }, OR: function (a, b) { return a | b; }, XOR: function (a, b) { return a ^ b; }, NAND: function (a, b) { return 1 - (a & b); }, NOR: function (a, b) { return 1 - (a | b); } };
  A.logicGates = function () {
    return arcade({ title: 'Logic Gates Lab', sub: 'Boolean logic', accent: '#54a0ff', pass: 80,
      intro: '<h3>Logic gates 🔌</h3><p>Inside every CPU are billions of tiny switches combined into <b>logic gates</b>. Each takes inputs of 1 (on) or 0 (off):</p><ul><li><b>AND</b> → 1 only if <i>both</i> inputs are 1</li><li><b>OR</b> → 1 if <i>either</i> input is 1</li><li><b>NOT</b> → flips the input (1 becomes 0)</li><li><b>XOR</b> → 1 if the inputs are <i>different</i></li></ul><p>Part 1: complete truth tables. Part 2: switch inputs on to light the bulb.</p>' },
      function (m) {
        return new Promise(function (resolve) {
          var pts = 0, gates = shuffle(['AND', 'OR', 'XOR']).concat(['NAND']), gi = 0;
          function table() {
            if (gi >= gates.length) return circuits();
            m.clear(); score(m, pts, 'truth tables');
            var g = gates[gi], out = [0, 0, 0, 0];
            m.body.appendChild(el('div', 'mg-q', 'Complete the truth table for <b>' + g + '</b>. Click the output cells to set 0 or 1.'));
            var t = el('table', 'tt'); t.innerHTML = '<tr><th>A</th><th>B</th><th>A ' + g + ' B</th></tr>';
            [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(function (r, k) {
              var tr = el('tr', '', '<td>' + r[0] + '</td><td>' + r[1] + '</td>'), td = el('td', 'tt-o', '0');
              td.onclick = function () { out[k] ^= 1; td.textContent = out[k]; td.classList.toggle('on', !!out[k]); sfx('click'); };
              tr.appendChild(td); t.appendChild(tr);
            });
            m.body.appendChild(t);
            m.foot.appendChild(btn('Check', 'go', function () {
              var ok = [[0, 0], [0, 1], [1, 0], [1, 1]].every(function (r, k) { return GATES[g](r[0], r[1]) === out[k]; });
              if (ok) { pts += 10; sfx('good'); gi++; table(); } else { pts = Math.max(0, pts - 3); sfx('bad'); m.say('❌ Not quite. ' + (g === 'NAND' ? 'NAND = NOT AND: the opposite of AND.' : g + ' rule: ' + { AND: 'both must be 1', OR: 'at least one is 1', XOR: 'the inputs must be different' }[g]), 'bad'); }
            }));
          }
          var puzzles = [
            { f: function (a, b, c) { return (a & b) | c; }, s: '(A AND B) OR C' },
            { f: function (a, b, c) { return (a | b) & (1 - c); }, s: '(A OR B) AND NOT C' },
            { f: function (a, b, c) { return (a ^ b) & c; }, s: '(A XOR B) AND C' },
            { f: function (a, b, c) { return (1 - a) & (b | c); }, s: 'NOT A AND (B OR C)' },
            { f: function (a, b, c) { return (a & (1 - b)) & c; }, s: 'A AND NOT B AND C' }
          ];
          function circuits() {
            var list = shuffle(puzzles).slice(0, 4), i = 0;
            (function one() {
              if (i >= list.length) return resolve(pts);
              var p = list[i], inp = [0, 0, 0]; m.clear(); score(m, pts, 'circuits');
              m.body.appendChild(el('div', 'mg-q', 'Light the bulb! Output = <b class="mono">' + p.s + '</b>'));
              var row = el('div', 'lg-row'), bulb = el('div', 'lg-bulb', '💡');
              ['A', 'B', 'C'].forEach(function (nm, k) { var b = btn(nm + ' = 0', 'lg-in', function () { inp[k] ^= 1; b.textContent = nm + ' = ' + inp[k]; b.classList.toggle('on', !!inp[k]); sfx('click'); upd(); }); row.appendChild(b); });
              row.appendChild(el('span', 'lg-arrow', '→')); row.appendChild(bulb); m.body.appendChild(row);
              function upd() { var on = p.f(inp[0], inp[1], inp[2]); bulb.classList.toggle('on', !!on); if (on) { m.foot.innerHTML = ''; m.say('✅ Bulb lit with A=' + inp[0] + ', B=' + inp[1] + ', C=' + inp[2], 'good'); m.foot.appendChild(btn('Next circuit →', 'go', function () { pts += 15; i++; one(); })); } }
            })();
          }
          table();
        });
      });
  };

  // 4. Typing Trainer
  var TYPE_LINES = ['a byte is made of eight bits', 'the cpu fetches decodes and executes instructions', 'never share your password with anyone', 'a firewall blocks unauthorised network traffic', 'ram is volatile but rom is not', 'lossless compression keeps every bit of data', 'phishing emails try to trick you into clicking links', 'the internet is the biggest wide area network', 'a router forwards packets between networks', 'always back up your important files', 'hexadecimal uses the digits zero to nine and a to f', 'an algorithm is a set of step by step instructions'];
  A.typing = function () {
    return arcade({ title: 'Touch-Typing Trainer', sub: 'Keyboard skills', accent: '#1dd1a1', pass: 120,
      intro: '<h3>Typing speed ⌨️</h3><p>Good keyboard skills save hours. Keep your fingers on the <b>home row</b> (A S D F … J K L ;) and look at the screen, not the keys.</p><p>Type each line exactly and press Enter. You have <b>60 seconds</b>. Score = words per minute × accuracy.</p>' },
      function (m) {
        return new Promise(function (resolve) {
          var lines = shuffle(TYPE_LINES), li = 0, chars = 0, errs = 0, done = false;
          m.clear();
          var tgt = el('div', 'ty-tgt mono'), inp = el('input', 'mg-in mono'); inp.autocomplete = 'off'; inp.spellcheck = false;
          var stat = el('div', 'ty-stat');
          m.body.append(tgt, inp, stat);
          function show() { var L = lines[li % lines.length]; tgt.innerHTML = L.split('').map(function (c) { return '<span>' + (c === ' ' ? '&nbsp;' : esc(c)) + '</span>'; }).join(''); inp.value = ''; }
          inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { var L = lines[li % lines.length], v = inp.value; for (var k = 0; k < L.length; k++) if (v[k] !== L[k]) errs++; chars += L.length; li++; sfx(v === L ? 'good' : 'click'); show(); } });
          inp.addEventListener('input', function () {
            var L = lines[li % lines.length], v = inp.value;
            Array.prototype.forEach.call(tgt.children, function (s, k) { s.className = k < v.length ? (v[k] === L[k] ? 'ok' : 'no') : (k === v.length ? 'cur' : ''); });
          });
          var t0 = performance.now();
          (function live() { if (done || m.aborted) return; var mins = (performance.now() - t0) / 60000, typed = chars + inp.value.length, wpm = mins > 0.05 ? Math.round(typed / 5 / mins) : 0, acc = chars ? Math.max(0, 1 - errs / chars) : 1; stat.innerHTML = '<b>' + wpm + '</b> WPM · <b>' + Math.round(acc * 100) + '%</b> accuracy · ' + li + ' lines'; requestAnimationFrame(live); })();
          m.timer(60, function () {
            done = true; var L = lines[li % lines.length], v = inp.value; for (var k = 0; k < v.length; k++) if (v[k] !== L[k]) errs++; chars += v.length;
            var wpm = chars / 5, acc = chars ? Math.max(0, 1 - errs / chars) : 0; resolve(wpm * acc * 4);
          });
          show(); setTimeout(function () { inp.focus(); }, 50);
        });
      });
  };

  // 5. Spreadsheet formulas (with a real mini formula engine)
  function makeSheet(cells) {
    var S = {
      cells: cells,
      val: function (ref, depth) { ref = ref.toUpperCase(); var v = S.cells[ref]; if (v === undefined || v === '') return 0; if (typeof v === 'string' && v[0] === '=') return S.evalF(v, (depth || 0) + 1); return v; },
      range: function (a, b) { var c1 = a.charCodeAt(0), c2 = b.charCodeAt(0), r1 = +a.slice(1), r2 = +b.slice(1), out = []; for (var c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) for (var r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) out.push(String.fromCharCode(c) + r); return out; },
      evalF: function (src, depth) {
        if (depth > 20) throw new Error('loop');
        var s = src.replace(/^=/, ''), i = 0;
        function ws() { while (s[i] === ' ') i++; }
        function expr() { var l = add(); ws(); var m = s.slice(i).match(/^(<=|>=|<>|=|<|>)/); if (m) { i += m[0].length; var r = add(); return { '<=': l <= r, '>=': l >= r, '<>': l != r, '=': l == r, '<': l < r, '>': l > r }[m[0]]; } return l; }
        function add() { var v = mul(); for (;;) { ws(); if (s[i] === '+') { i++; v += mul(); } else if (s[i] === '-') { i++; v -= mul(); } else return v; } }
        function mul() { var v = un(); for (;;) { ws(); if (s[i] === '*') { i++; v *= un(); } else if (s[i] === '/') { i++; var d = un(); v = d === 0 ? NaN : v / d; } else return v; } }
        function un() { ws(); if (s[i] === '-') { i++; return -atom(); } return atom(); }
        function args() { var a = []; ws(); if (s[i] === ')') { i++; return a; } for (;;) { ws(); var m = s.slice(i).match(/^([A-Za-z]\d+):([A-Za-z]\d+)/); if (m) { i += m[0].length; a.push(S.range(m[1].toUpperCase(), m[2].toUpperCase()).map(function (r) { return S.val(r, depth); })); } else a.push(expr()); ws(); if (s[i] === ',') { i++; continue; } if (s[i] === ')') { i++; return a; } throw new Error('Expected ) or ,'); } }
        function flat(a) { return a.reduce(function (o, x) { return o.concat(Array.isArray(x) ? x : [x]); }, []); }
        function atom() {
          ws(); var m;
          if (s[i] === '(') { i++; var v = expr(); ws(); if (s[i] !== ')') throw new Error('Missing )'); i++; return v; }
          if (s[i] === '"') { var j = s.indexOf('"', i + 1); if (j < 0) throw new Error('Missing "'); var str = s.slice(i + 1, j); i = j + 1; return str; }
          if ((m = s.slice(i).match(/^\d+(\.\d+)?/))) { i += m[0].length; return parseFloat(m[0]); }
          if ((m = s.slice(i).match(/^([A-Za-z]+)\(/))) {
            i += m[0].length; var fn = m[1].toUpperCase(), a = args(), f = flat(a).filter(function (x) { return typeof x === 'number'; });
            if (fn === 'SUM') return f.reduce(function (p, x) { return p + x; }, 0);
            if (fn === 'AVERAGE') return f.length ? f.reduce(function (p, x) { return p + x; }, 0) / f.length : NaN;
            if (fn === 'MAX') return Math.max.apply(null, f); if (fn === 'MIN') return Math.min.apply(null, f);
            if (fn === 'COUNT') return f.length;
            if (fn === 'IF') return a[0] ? a[1] : a[2];
            if (fn === 'ROUND') return Math.round(a[0] * Math.pow(10, a[1] || 0)) / Math.pow(10, a[1] || 0);
            throw new Error('Unknown function ' + fn);
          }
          if ((m = s.slice(i).match(/^[A-Za-z]\d+/))) { i += m[0].length; return S.val(m[0], depth); }
          throw new Error('Can’t read the formula near "' + s.slice(i, i + 6) + '"');
        }
        var v = expr(); ws(); if (i < s.length) throw new Error('Unexpected "' + s.slice(i, i + 6) + '"'); return v;
      }
    };
    return S;
  }
  A.spreadsheet = function () {
    var tasks = [
      { cell: 'D2', q: 'In <b>D2</b>, write a formula for the total sales of Crisps (Monday <b>B2</b> + Tuesday <b>C2</b>).', exp: function (S) { return S.val('B2') + S.val('C2'); }, need: /[A-Z]\d/i, hint: '=B2+C2' },
      { cell: 'B7', q: 'In <b>B7</b>, use the <b>SUM</b> function to total Monday’s sales (B2 to B6).', exp: function (S) { return [2, 3, 4, 5, 6].reduce(function (p, r) { return p + S.val('B' + r); }, 0); }, need: /SUM\s*\(\s*B2\s*:\s*B6\s*\)/i, hint: '=SUM(B2:B6)' },
      { cell: 'C8', q: 'In <b>C8</b>, find the <b>AVERAGE</b> Tuesday sale (C2 to C6).', exp: function (S) { return [2, 3, 4, 5, 6].reduce(function (p, r) { return p + S.val('C' + r); }, 0) / 5; }, need: /AVERAGE\s*\(\s*C2\s*:\s*C6\s*\)/i, hint: '=AVERAGE(C2:C6)' },
      { cell: 'B9', q: 'In <b>B9</b>, find the <b>MAX</b>imum Monday sale.', exp: function (S) { return Math.max(S.val('B2'), S.val('B3'), S.val('B4'), S.val('B5'), S.val('B6')); }, need: /MAX\s*\(/i, hint: '=MAX(B2:B6)' },
      { cell: 'E2', q: 'In <b>E2</b>, use <b>IF</b>: show "Restock" if the Crisps total in D2 is more than 20, otherwise "OK".', exp: function (S) { return S.val('D2') > 20 ? 'Restock' : 'OK'; }, need: /IF\s*\(/i, hint: '=IF(D2>20,"Restock","OK")' }
    ];
    return arcade({ title: 'Tuck Shop Spreadsheet', sub: 'Spreadsheets & formulas', accent: '#10ac84', pass: 70,
      intro: '<h3>Spreadsheets 📊</h3><p>A spreadsheet is a grid of <b>cells</b>, each with a <b>cell reference</b> like <b class="mono">B3</b> (column B, row 3). A <b>range</b> is a block such as <b class="mono">B2:B6</b>.</p><p>Formulas start with <b class="mono">=</b> and <b>recalculate automatically</b> when data changes — that’s why we use references, not typed-in answers.</p><ul><li><span class="mono">=B2+C2</span> add two cells</li><li><span class="mono">=SUM(B2:B6)</span>, <span class="mono">=AVERAGE(…)</span>, <span class="mono">=MAX(…)</span>, <span class="mono">=MIN(…)</span>, <span class="mono">=COUNT(…)</span></li><li><span class="mono">=IF(D2&gt;20,"Restock","OK")</span> make a decision</li></ul>' },
      function (m) {
        return new Promise(function (resolve) {
          var items = ['Crisps', 'Water', 'Apples', 'Toasties', 'Flapjack'], cells = { A1: 'Item', B1: 'Mon', C1: 'Tue', D1: 'Total', E1: 'Status' };
          items.forEach(function (it, k) { cells['A' + (k + 2)] = it; cells['B' + (k + 2)] = ri(4, 18); cells['C' + (k + 2)] = ri(4, 18); });
          cells.A7 = 'Total'; cells.A8 = 'Average'; cells.A9 = 'Best';
          var S = makeSheet(cells), ti = 0, pts = 0, tries = 0;
          function render() {
            m.clear(); score(m, pts, 'task ' + Math.min(ti + 1, tasks.length) + ' of ' + tasks.length);
            var t = tasks[ti];
            m.body.appendChild(el('div', 'mg-q', t.q));
            var g = el('table', 'ss'), cols = ['', 'A', 'B', 'C', 'D', 'E'];
            g.innerHTML = '<tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr>';
            for (var r = 1; r <= 9; r++) {
              var tr = el('tr', '', '<th>' + r + '</th>');
              ['A', 'B', 'C', 'D', 'E'].forEach(function (c) {
                var ref = c + r, raw = S.cells[ref], shown = '';
                try { shown = raw === undefined ? '' : (typeof raw === 'string' && raw[0] === '=') ? fmtV(S.evalF(raw, 0)) : raw; } catch (e) { shown = '#ERR'; }
                var td = el('td', (ref === t.cell ? 'tgt ' : '') + (typeof raw === 'string' && raw[0] === '=' ? 'f' : ''), esc(shown)); td.title = typeof raw === 'string' && raw[0] === '=' ? raw : ref;
                tr.appendChild(td);
              });
              g.appendChild(tr);
            }
            var fx = el('div', 'ss-fx'); fx.innerHTML = '<b class="mono">' + t.cell + '</b> <span class="mono">fx</span>';
            var inp = el('input', 'mg-in mono'); inp.placeholder = 'Type a formula, e.g. =B2+C2'; inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') check(); });
            fx.appendChild(inp);
            m.body.append(g, fx); setTimeout(function () { inp.focus(); }, 30);
            function check() {
              var v = inp.value.trim(); if (!v) return;
              if (v[0] !== '=') { m.say('❌ Formulas must start with <b>=</b>.', 'bad'); sfx('bad'); return; }
              if (!t.need.test(v)) { tries++; m.say('❌ Use cell references / the function asked for, so it recalculates if the data changes.' + (tries > 1 ? ' Hint: <b class="mono">' + esc(t.hint) + '</b>' : ''), 'bad'); sfx('bad'); return; }
              var got; try { got = S.evalF(v, 0); } catch (e) { tries++; m.say('❌ ' + esc(e.message) + (tries > 1 ? ' Hint: <b class="mono">' + esc(t.hint) + '</b>' : ''), 'bad'); sfx('bad'); return; }
              var want = t.exp(S);
              if (String(got) === String(want) || Math.abs(got - want) < 1e-6) {
                S.cells[t.cell] = v; pts += Math.max(8, 20 - tries * 4); tries = 0; ti++; sfx('good');
                if (ti >= tasks.length) { render2(); return; }
                render(); m.say('✅ Correct! Notice the cell now shows the result, but the formula is stored behind it.', 'good');
              } else { tries++; m.say('❌ That gives ' + esc(fmtV(got)) + ', but the answer should be different.' + (tries > 1 ? ' Hint: <b class="mono">' + esc(t.hint) + '</b>' : ''), 'bad'); sfx('bad'); }
            }
          }
          function render2() {
            // show recalculation in action
            m.clear(); score(m, pts);
            S.cells.B2 = S.cells.B2 + 10;
            m.body.appendChild(el('div', 'mg-info', '<h3>Watch it recalculate</h3><p>Someone sold 10 more Crisps on Monday (B2 is now ' + S.cells.B2 + '). Every formula that depends on B2 updated by itself:</p><p>D2 total = <b>' + fmtV(S.evalF(S.cells.D2, 0)) + '</b> · B7 SUM = <b>' + fmtV(S.evalF(S.cells.B7, 0)) + '</b> · E2 = <b>' + esc(fmtV(S.evalF(S.cells.E2, 0))) + '</b></p><p>That is why we use formulas instead of typing answers in.</p>'));
            m.foot.appendChild(btn('Finish', 'go', function () { resolve(pts + 10); }));
          }
          render();
        });
      });
    function fmtV(v) { return typeof v === 'number' ? (Math.round(v * 100) / 100).toString() : String(v); }
  };

  // 6. Database & SQL
  A.database = function () {
    var rows = [
      { ID: 1, Name: 'Ada', Year: 11, District: 'Docks', Points: 340 }, { ID: 2, Name: 'Grace', Year: 10, District: 'Cyber', Points: 520 }, { ID: 3, Name: 'Alan', Year: 11, District: 'Campus', Points: 410 },
      { ID: 4, Name: 'Tim', Year: 9, District: 'Port', Points: 150 }, { ID: 5, Name: 'Hedy', Year: 10, District: 'Docks', Points: 600 }, { ID: 6, Name: 'Linus', Year: 11, District: 'Works', Points: 275 },
      { ID: 7, Name: 'Katherine', Year: 9, District: 'Cyber', Points: 480 }, { ID: 8, Name: 'Charles', Year: 10, District: 'Justice', Points: 90 }
    ];
    var fields = ['ID', 'Name', 'Year', 'District', 'Points'];
    function runSQL(q) {
      var m = q.trim().replace(/;$/, '').match(/^SELECT\s+(.+?)\s+FROM\s+(\w+)(?:\s+WHERE\s+(.+?))?(?:\s+ORDER\s+BY\s+(\w+)(?:\s+(ASC|DESC))?)?$/i);
      if (!m) throw new Error('Use the pattern: SELECT fields FROM Cadets WHERE condition');
      if (m[2].toLowerCase() !== 'cadets') throw new Error('The table is called Cadets');
      var cols = m[1].trim() === '*' ? fields.slice() : m[1].split(',').map(function (c) { var f = fields.filter(function (x) { return x.toLowerCase() === c.trim().toLowerCase(); })[0]; if (!f) throw new Error('No field called ' + c.trim()); return f; });
      var out = rows.slice();
      if (m[3]) {
        var parts = m[3].split(/\s+(AND|OR)\s+/i), conds = [], ops = [];
        parts.forEach(function (p, k) { if (k % 2) ops.push(p.toUpperCase()); else conds.push(p); });
        var tests = conds.map(function (c) {
          var mm = c.trim().match(/^(\w+)\s*(<=|>=|<>|!=|=|<|>)\s*(.+)$/); if (!mm) throw new Error('Can’t read the condition "' + c + '"');
          var f = fields.filter(function (x) { return x.toLowerCase() === mm[1].toLowerCase(); })[0]; if (!f) throw new Error('No field called ' + mm[1]);
          var v = mm[3].trim().replace(/^['"]|['"]$/g, ''), num = !isNaN(+v);
          return function (r) { var a = r[f], b = num ? +v : v; if (typeof a === 'string') { a = a.toLowerCase(); b = String(b).toLowerCase(); } return { '=': a == b, '<>': a != b, '!=': a != b, '<': a < b, '>': a > b, '<=': a <= b, '>=': a >= b }[mm[2]]; };
        });
        out = out.filter(function (r) { var res = tests[0](r); for (var k = 0; k < ops.length; k++) res = ops[k] === 'AND' ? res && tests[k + 1](r) : res || tests[k + 1](r); return res; });
      }
      if (m[4]) { var of = fields.filter(function (x) { return x.toLowerCase() === m[4].toLowerCase(); })[0]; if (!of) throw new Error('No field called ' + m[4]); var dir = (m[5] || 'ASC').toUpperCase() === 'DESC' ? -1 : 1; out.sort(function (a, b) { return (a[of] > b[of] ? 1 : a[of] < b[of] ? -1 : 0) * dir; }); }
      return { cols: cols, rows: out.map(function (r) { return cols.map(function (c) { return r[c]; }); }) };
    }
    var tasks = [
      { q: 'Show the <b>Name</b> of every cadet in <b>Year 11</b>.', a: 'SELECT Name FROM Cadets WHERE Year = 11' },
      { q: 'Show the <b>Name</b> and <b>Points</b> of cadets with <b>more than 400 points</b>.', a: 'SELECT Name, Points FROM Cadets WHERE Points > 400' },
      { q: 'Show <b>all fields</b> for cadets from the <b>Docks</b> district.', a: "SELECT * FROM Cadets WHERE District = 'Docks'" },
      { q: 'Show the <b>Name</b> of Year 10 cadets with at least 500 points.', a: 'SELECT Name FROM Cadets WHERE Year = 10 AND Points >= 500' },
      { q: 'Show <b>Name</b> and <b>Points</b> for everyone, <b>highest points first</b>.', a: 'SELECT Name, Points FROM Cadets ORDER BY Points DESC', ordered: true }
    ];
    return arcade({ title: 'Cadet Database', sub: 'Databases & queries', accent: '#5f27cd', pass: 70,
      intro: '<h3>Databases 🗃️</h3><p>A database <b>table</b> stores data in <b>records</b> (rows) made of <b>fields</b> (columns). Each record has a unique <b>primary key</b> — here, <b>ID</b>.</p><p>We search a database with a <b>query</b>. In SQL:</p><p class="mono">SELECT Name, Points<br>FROM Cadets<br>WHERE Year = 11 AND Points &gt; 300<br>ORDER BY Points DESC</p><p>Text values go in quotes: <span class="mono">District = \'Docks\'</span>.</p>' },
      function (m) {
        return new Promise(function (resolve) {
          var ti = 0, pts = 0, tries = 0;
          function tableHTML(res) { return '<table class="db"><tr>' + res.cols.map(function (c) { return '<th>' + c + (c === 'ID' ? ' 🔑' : '') + '</th>'; }).join('') + '</tr>' + res.rows.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'; }
          function render() {
            if (ti >= tasks.length) return quizPart();
            m.clear(); score(m, pts, 'query ' + (ti + 1) + ' of ' + tasks.length);
            var t = tasks[ti];
            m.body.appendChild(el('div', 'mg-q', t.q));
            var wrap = el('div', 'db-wrap'); wrap.innerHTML = '<div><div class="mg-hint">Table: Cadets</div>' + tableHTML(runSQL('SELECT * FROM Cadets')) + '</div>';
            var right = el('div'), ta = el('textarea', 'mg-in mono db-q'); ta.placeholder = 'SELECT … FROM Cadets WHERE …'; ta.rows = 3; ta.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
            var res = el('div', 'db-res'); right.append(ta, res); wrap.appendChild(right); m.body.appendChild(wrap);
            m.foot.appendChild(btn('Run query ▶', 'go', go));
            setTimeout(function () { ta.focus(); }, 30);
            function go() {
              var r; try { r = runSQL(ta.value); } catch (e) { tries++; res.innerHTML = '<div class="db-err">⚠️ ' + esc(e.message) + '</div>'; sfx('bad'); hint(); return; }
              res.innerHTML = '<div class="mg-hint">Result (' + r.rows.length + ' records)</div>' + tableHTML(r);
              var want = runSQL(t.a), same = JSON.stringify(want.cols) === JSON.stringify(r.cols) && (t.ordered ? JSON.stringify(want.rows) === JSON.stringify(r.rows) : JSON.stringify(want.rows.map(String).sort()) === JSON.stringify(r.rows.map(String).sort()));
              if (same) { pts += Math.max(6, 16 - tries * 3); tries = 0; ti++; sfx('good'); m.foot.innerHTML = ''; m.say('✅ Exactly the right records!', 'good'); m.foot.appendChild(btn('Next →', 'go', render)); }
              else { tries++; sfx('bad'); m.say('❌ The query ran, but these aren’t quite the records asked for. Check the fields and the condition.', 'bad'); hint(); }
            }
            function hint() { if (tries >= 2) m.say('Hint: <b class="mono">' + esc(t.a) + '</b>', 'info'); }
          }
          function quizPart() {
            m.clear();
            K.quiz(m, [
              { q: 'Which field is the best primary key?', a: ['ID', 'Name', 'Year', 'District'], c: 0, why: 'It is unique for every record — two cadets could share a name.' },
              { q: 'In the Cadets table, one row (e.g. Grace’s details) is called a…', a: ['record', 'field', 'table', 'query'], c: 0 },
              { q: 'Which data type should the Points field use?', a: ['Integer', 'String', 'Boolean', 'Date'], c: 0 }
            ], 0).then(function () { resolve(pts + 20); });
          }
          render();
        });
      });
  };

  // 7. HTML builder with a live preview
  A.html = function () {
    var tasks = [
      { q: 'Make a main heading that says <b>Byte City</b>.', test: function (d) { var h = d.querySelector('h1'); return h && /byte city/i.test(h.textContent); }, hint: '<h1>Byte City</h1>' },
      { q: 'Add a paragraph underneath: <b>Welcome, cadet!</b>', test: function (d) { var p = d.querySelector('p'); return d.querySelector('h1') && p && /welcome/i.test(p.textContent); }, hint: '<p>Welcome, cadet!</p>' },
      { q: 'Make the word <b>cadet</b> bold using <span class="mono">&lt;b&gt;</span> or <span class="mono">&lt;strong&gt;</span>.', test: function (d) { var b = d.querySelector('p b, p strong'); return b && /cadet/i.test(b.textContent); }, hint: '<p>Welcome, <b>cadet</b>!</p>' },
      { q: 'Add a bulleted list (<span class="mono">&lt;ul&gt;</span>) with three list items (<span class="mono">&lt;li&gt;</span>): Docks, Port, Campus.', test: function (d) { var u = d.querySelector('ul'); return u && u.querySelectorAll('li').length === 3; }, hint: '<ul><li>Docks</li><li>Port</li><li>Campus</li></ul>' },
      { q: 'Add a <b>link</b> to <span class="mono">https://www.ccea.org.uk</span> with the text <b>CCEA</b>.', test: function (d) { var a = d.querySelector('a[href]'); return a && /ccea\.org\.uk/i.test(a.getAttribute('href')) && /ccea/i.test(a.textContent); }, hint: '<a href="https://www.ccea.org.uk">CCEA</a>' }
    ];
    return arcade({ title: 'Web Page Workshop', sub: 'HTML & web design', accent: '#ff6b81', pass: 60,
      intro: '<h3>HTML 🌐</h3><p>Web pages are written in <b>HTML</b> (HyperText Markup Language). <b>Tags</b> in angle brackets mark up the content, and most come in pairs: an opening tag and a closing tag with a slash.</p><p class="mono">&lt;h1&gt;Big heading&lt;/h1&gt;<br>&lt;p&gt;A paragraph&lt;/p&gt;<br>&lt;b&gt;bold&lt;/b&gt;<br>&lt;a href="https://…"&gt;a link&lt;/a&gt;</p><p>Build up the page one task at a time and watch the live preview. (CSS is used to style pages — colours, fonts and layout.)</p>' },
      function (m) {
        return new Promise(function (resolve) {
          var ti = 0, pts = 0, tries = 0, code = '';
          function render() {
            if (ti >= tasks.length) return resolve(pts);
            m.clear(); score(m, pts, 'task ' + (ti + 1) + ' of ' + tasks.length);
            var t = tasks[ti];
            m.body.appendChild(el('div', 'mg-q', t.q));
            var wrap = el('div', 'ht-wrap'), ta = el('textarea', 'mg-in mono ht-code'); ta.value = code; ta.spellcheck = false;
            var fr = el('iframe', 'ht-prev'); fr.setAttribute('sandbox', ''); fr.title = 'Preview';
            ta.addEventListener('keydown', function (e) { e.stopPropagation(); });
            ta.addEventListener('input', function () { code = ta.value; fr.srcdoc = '<style>body{font-family:sans-serif;padding:8px}</style>' + code; });
            fr.srcdoc = '<style>body{font-family:sans-serif;padding:8px}</style>' + code;
            wrap.append(ta, fr); m.body.appendChild(wrap);
            setTimeout(function () { ta.focus(); ta.selectionStart = ta.value.length; }, 30);
            m.foot.appendChild(btn('Check ✓', 'go', function () {
              var d = new DOMParser().parseFromString(code, 'text/html');
              if (t.test(d)) { pts += Math.max(6, 14 - tries * 3); tries = 0; ti++; sfx('good'); render(); m.say('✅ Nice — the page updated.', 'good'); }
              else { tries++; sfx('bad'); m.say('❌ Not yet. Check your tags open and close properly.' + (tries > 1 ? ' Example: <b class="mono">' + esc(t.hint) + '</b>' : ''), 'bad'); }
            }));
          }
          render();
        });
      });
  };

  BC.Arcade = A;
})();
