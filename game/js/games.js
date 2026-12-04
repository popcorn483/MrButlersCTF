/* Byte City — learning minigames. Each game opens in a panel over the world and resolves
   true (passed) or false (left early). Generic pieces (quiz, order, sort-into-bins, match)
   plus bespoke interactive games for binary, hex, ASCII, bitmaps, sound, compression,
   packets, passwords, phishing, firewalls, ciphers, bubble sort, binary search and more. */
(function () {
  'use strict';

  // ---------- helpers ----------
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sfx(n) { if (BC.Audio) BC.Audio.play(n); }
  function pad(s, n) { s = String(s); while (s.length < n) s = '0' + s; return s; }

  var current = null;
  function Modal(title, sub, accent) {
    if (current) current.destroy();
    var root = el('div', 'mg-wrap'), box = el('div', 'mg');
    if (accent) box.style.setProperty('--acc', accent);
    var head = el('div', 'mg-head'), h = el('div', 'mg-title', esc(title)), s = el('div', 'mg-sub', sub || ''), x = el('button', 'mg-x', '✕ Leave');
    var prog = el('div', 'mg-prog'), body = el('div', 'mg-body'), foot = el('div', 'mg-foot'), fb = el('div', 'mg-fb');
    head.appendChild(el('div', 'mg-hl')).append(h, s); head.append(prog, x); box.append(head, body, fb, foot); root.appendChild(box);
    document.body.appendChild(root);
    var m = { root: root, body: body, foot: foot, fb: fb, prog: prog, aborted: false, onAbort: null };
    m.clear = function () { body.innerHTML = ''; foot.innerHTML = ''; fb.innerHTML = ''; fb.className = 'mg-fb'; };
    m.say = function (html, kind) { fb.innerHTML = html; fb.className = 'mg-fb show ' + (kind || ''); };
    m.stage = function (i, n, label) { prog.innerHTML = ''; for (var k = 0; k < n; k++) prog.appendChild(el('i', k < i ? 'done' : k === i ? 'now' : '')); if (label) s.textContent = label; };
    m.destroy = function () { if (root.parentNode) root.parentNode.removeChild(root); if (current === m) current = null; };
    x.onclick = function () { m.aborted = true; m.destroy(); if (m.onAbort) m.onAbort(); };
    current = m;
    return m;
  }
  function btn(text, cls, fn) { var b = el('button', 'mg-btn ' + (cls || ''), text); if (fn) b.onclick = fn; return b; }
  function waitBtn(m, text, cls) { return new Promise(function (res) { m.foot.appendChild(btn(text, cls || 'go', function () { res(); })); }); }
  function info(m, html, go) { m.clear(); m.body.appendChild(el('div', 'mg-info', html)); return waitBtn(m, go || 'Got it →'); }

  // ---------- drag and drop (mouse + touch), clicking still works too ----------
  function draggable(node, onDrop, onPick) {
    node.classList.add('dragg');
    node.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      var sx = e.clientX, sy = e.clientY, ghost = null, over = null, moved = false;
      function move(ev) {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        if (!moved) { moved = true; if (onPick) onPick(); ghost = node.cloneNode(true); ghost.className = node.className + ' drag-ghost'; var r = node.getBoundingClientRect(); ghost.style.width = r.width + 'px'; document.body.appendChild(ghost); node.classList.add('dragging'); sfx('click'); }
        ghost.style.transform = 'translate(' + (ev.clientX - 20) + 'px,' + (ev.clientY - 18) + 'px) rotate(-3deg)';
        ghost.style.display = 'none'; var t = document.elementFromPoint(ev.clientX, ev.clientY); ghost.style.display = '';
        var d = t && t.closest('[data-drop]');
        if (over && over !== d) over.classList.remove('drop-over');
        over = d; if (over) over.classList.add('drop-over');
      }
      function up() {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        if (!moved) return;
        if (ghost) ghost.remove(); node.classList.remove('dragging');
        if (over) { over.classList.remove('drop-over'); node._dropped = true; setTimeout(function () { node._dropped = false; }, 50); onDrop(over); }
      }
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    });
    // swallow the click that follows a drag
    node.addEventListener('click', function (e) { if (node._dropped) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }

  // ---------- generic components ----------
  // Multiple choice. qs: [{q, a:[...], c: index, why}] ; need = number right to pass
  function quiz(m, qs, need, label) {
    return new Promise(function (resolve) {
      var i = 0, right = 0; qs = qs.slice();
      function show() {
        m.clear();
        var q = qs[i];
        m.body.appendChild(el('div', 'mg-qn', (label || 'Question') + ' ' + (i + 1) + ' of ' + qs.length));
        m.body.appendChild(el('div', 'mg-q', q.q));
        if (q.img) m.body.appendChild(el('div', 'mg-qimg', q.img));
        var opts = el('div', 'mg-opts'), order = shuffle(q.a.map(function (_, k) { return k; }));
        order.forEach(function (k) {
          var b = btn(esc(q.a[k]), 'opt', function () {
            Array.prototype.forEach.call(opts.children, function (o) { o.disabled = true; });
            if (k === q.c) { right++; b.classList.add('right'); sfx('good'); m.say('✅ ' + (q.why || 'Correct!'), 'good'); }
            else { b.classList.add('wrong'); opts.children[order.indexOf(q.c)].classList.add('right'); sfx('bad'); m.say('❌ Not quite. ' + (q.why || ''), 'bad'); }
            m.foot.appendChild(btn(i < qs.length - 1 ? 'Next →' : 'Finish', 'go', function () {
              i++;
              if (i < qs.length) show();
              else if (right >= need) resolve(true);
              else { m.clear(); m.body.appendChild(el('div', 'mg-info', '<h3>' + right + ' / ' + qs.length + '</h3><p>You need ' + need + ' to pass. Have another go — the questions are shuffled.</p>')); m.foot.appendChild(btn('Try again', 'go', function () { i = 0; right = 0; qs = shuffle(qs); show(); })); }
            }));
          });
          opts.appendChild(b);
        });
        m.body.appendChild(opts);
      }
      show();
    });
  }
  // Put items in order. items in the CORRECT order; shown shuffled.
  function order(m, prompt, items, mono) {
    return new Promise(function (resolve) {
      var chosen = [];
      var pool = shuffle(items.map(function (t, i) { return { t: t, i: i }; }));
      while (items.length > 2 && pool.every(function (p, k) { return p.i === k; })) pool = shuffle(pool);
      function render() {
        m.clear();
        m.body.appendChild(el('div', 'mg-q', prompt));
        var top = el('ol', 'mg-ordered' + (mono ? ' mono' : ''));
        top.dataset.drop = 'list';
        chosen.forEach(function (c, k) {
          var li = el('li', '', esc(c.t)); li.title = 'Click to take back, or drag to reorder'; li.dataset.drop = 'slot'; li.dataset.idx = k;
          li.onclick = function () { pool.push(c); chosen.splice(k, 1); render(); };
          draggable(li, function (t) {
            if (t.dataset.drop === 'pool') { chosen.splice(k, 1); pool.push(c); }
            else if (t.dataset.drop === 'slot') { var j = +t.dataset.idx; if (j < chosen.length) { chosen.splice(k, 1); chosen.splice(j, 0, c); } else { chosen.splice(k, 1); chosen.push(c); } }
            render();
          });
          top.appendChild(li);
        });
        for (var k = chosen.length; k < items.length; k++) { var e2 = el('li', 'empty', '…'); e2.dataset.drop = 'slot'; e2.dataset.idx = k; top.appendChild(e2); }
        var bot = el('div', 'mg-pool' + (mono ? ' mono' : '')); bot.dataset.drop = 'pool';
        pool.forEach(function (p, k) {
          var ch = btn(esc(p.t), 'chip', function () { chosen.push(p); pool.splice(k, 1); render(); });
          draggable(ch, function (t) { if (t.dataset.drop === 'slot' || t.dataset.drop === 'list') { var j = t.dataset.idx === undefined ? chosen.length : Math.min(+t.dataset.idx, chosen.length); pool.splice(k, 1); chosen.splice(j, 0, p); sfx('click'); render(); } });
          bot.appendChild(ch);
        });
        m.body.append(top, el('div', 'mg-hint', 'Drag the cards into the right order (or click them in turn). Drag placed cards to reorder them, or click one to take it back.'), bot);
        if (!pool.length) {
          m.foot.appendChild(btn('Check order', 'go', function () {
            var ok = chosen.every(function (c, k) { return c.t === items[k]; });
            if (ok) { sfx('good'); resolve(true); }
            else {
              sfx('bad');
              var firstWrong = chosen.findIndex(function (c, k) { return c.t !== items[k]; });
              m.say('❌ Not yet — line ' + (firstWrong + 1) + ' is in the wrong place. Lines above it are right.', 'bad');
              Array.prototype.forEach.call(top.children, function (li, k) { li.classList.add(k < firstWrong ? 'ok' : 'no'); });
            }
          }));
        }
      }
      render();
    });
  }
  // Sort items into bins. items: [{t, bin}] ; bins: [names]
  function bins(m, prompt, items, binNames) {
    return new Promise(function (resolve) {
      var placed = {}, sel = null; items = shuffle(items);
      function render() {
        m.clear();
        m.body.appendChild(el('div', 'mg-q', prompt));
        var pool = el('div', 'mg-pool');
        items.forEach(function (it, k) { if (placed[k] !== undefined) return; var b = btn(esc(it.t), 'chip' + (sel === k ? ' sel' : ''), function () { sel = k; render(); }); draggable(b, function (t) { if (t.dataset.drop && t.dataset.drop !== 'pool') { placed[k] = t.dataset.drop; sel = null; sfx('click'); render(); } }); pool.appendChild(b); });
        var row = el('div', 'mg-bins');
        binNames.forEach(function (bn) {
          var bx = el('div', 'mg-bin'); bx.dataset.drop = bn; bx.appendChild(el('div', 'mg-bin-h', esc(bn)));
          items.forEach(function (it, k) { if (placed[k] === bn) { var c = el('div', 'mg-bin-i', esc(it.t)); c.onclick = function (e) { e.stopPropagation(); delete placed[k]; render(); }; draggable(c, function (t) { if (t.dataset.drop === 'pool') delete placed[k]; else if (t.dataset.drop) placed[k] = t.dataset.drop; render(); }); bx.appendChild(c); } });
          bx.onclick = function () { if (sel !== null) { placed[sel] = bn; sel = null; sfx('click'); render(); } };
          if (sel !== null) bx.classList.add('target');
          row.appendChild(bx);
        });
        pool.dataset.drop = 'pool';
        m.body.append(el('div', 'mg-hint', sel === null ? 'Drag each card into the box it belongs in (or click a card, then a box).' : 'Now click a box for: <b>' + esc(items[sel].t) + '</b>'), pool, row);
        if (Object.keys(placed).length === items.length) {
          m.foot.appendChild(btn('Check', 'go', function () {
            var wrong = items.filter(function (it, k) { return placed[k] !== it.bin; });
            if (!wrong.length) { sfx('good'); resolve(true); return; }
            sfx('bad');
            items.forEach(function (it, k) { if (placed[k] !== it.bin) delete placed[k]; });
            render();
            m.say('❌ ' + wrong.length + ' in the wrong box — they have gone back to the pile. ' + (wrong[0].why ? '<br>Hint: ' + wrong[0].why : ''), 'bad');
          }));
        }
      }
      render();
    });
  }
  // Match terms to definitions. pairs: [[term, definition]]
  function match(m, prompt, pairs) {
    return new Promise(function (resolve) {
      var done = {}, selL = null, left = shuffle(pairs.map(function (p, i) { return i; })), right = shuffle(pairs.map(function (p, i) { return i; })), errors = 0;
      function render() {
        m.clear();
        m.body.appendChild(el('div', 'mg-q', prompt));
        var g = el('div', 'mg-match'), L = el('div', 'mg-col'), Rr = el('div', 'mg-col');
        left.forEach(function (i) { var b = btn(esc(pairs[i][0]), 'chip term' + (done[i] ? ' done' : '') + (selL === i ? ' sel' : ''), function () { if (!done[i]) { selL = i; render(); } }); if (!done[i]) draggable(b, function (t) { if (t._tryMatch) t._tryMatch(i); }, function () { selL = i; }); L.appendChild(b); });
        right.forEach(function (i) {
          var b = btn(esc(pairs[i][1]), 'chip def' + (done[i] ? ' done' : ''), function () { tryMatch(selL); });
          b.dataset.drop = 'def'; b._tryMatch = function (li) { tryMatch(li); };
          function tryMatch(sl) { selL = sl; (function () {
            if (done[i] || selL === null) return;
            if (selL === i) { done[i] = true; sfx('good'); selL = null; render(); if (Object.keys(done).length === pairs.length) resolve(true); }
            else { errors++; sfx('bad'); b.classList.add('shake'); setTimeout(function () { b.classList.remove('shake'); }, 400); m.say('❌ That isn’t a match for <b>' + esc(pairs[selL][0]) + '</b>.', 'bad'); }
          })(); }
          Rr.appendChild(b);
        });
        g.append(L, Rr); m.body.append(el('div', 'mg-hint', 'Drag each term onto its meaning (or click a term, then its meaning).'), g);
      }
      render();
    });
  }
  // Type an answer. check(value) -> true/false
  function ask(m, html, check, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      m.clear();
      m.body.appendChild(el('div', 'mg-q', html));
      if (opts.extra) m.body.appendChild(opts.extra);
      var inp = el('input', 'mg-in'); inp.placeholder = opts.placeholder || 'Type your answer'; inp.autocomplete = 'off'; inp.spellcheck = false;
      m.body.appendChild(inp); setTimeout(function () { inp.focus(); }, 50);
      var tries = 0;
      function go() {
        var v = inp.value.trim(); if (!v) return;
        if (check(v)) { sfx('good'); resolve(true); }
        else { tries++; sfx('bad'); inp.classList.add('shake'); setTimeout(function () { inp.classList.remove('shake'); }, 400); m.say('❌ Not right yet.' + (opts.hint && tries >= 2 ? ' <b>Hint:</b> ' + opts.hint : ''), 'bad'); }
      }
      inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') go(); });
      m.foot.appendChild(btn('Check', 'go', go));
      if (opts.reveal) m.foot.appendChild(btn('Show me', '', function () { m.say('The answer is <b>' + esc(opts.reveal) + '</b>. Type it in to carry on.', 'info'); }));
    });
  }

  // run a list of stages with progress dots
  function run(title, sub, accent, stages) {
    return new Promise(function (resolve) {
      var m = Modal(title, sub, accent);
      m.onAbort = function () { resolve(false); };
      (async function () {
        for (var i = 0; i < stages.length; i++) {
          if (m.aborted) return;
          m.stage(i, stages.length);
          await stages[i](m);
        }
        if (m.aborted) return;
        m.stage(stages.length, stages.length);
        m.clear(); sfx('win');
        m.body.appendChild(el('div', 'mg-info win', '<div class="mg-big">🎉</div><div class="ar-stars"><i>⭐</i><i>⭐</i><i>⭐</i></div><h3>Complete!</h3><p>Nice work, Cadet.</p>'));
        m.foot.appendChild(btn('Back to Byte City', 'go', function () { m.destroy(); resolve(true); }));
      })();
    });
  }

  // ======================================================================
  // BESPOKE GAMES
  // ======================================================================
  var G = {};

  // ---- Binary ----
  function bitToggle(m, target, label) {
    return new Promise(function (resolve) {
      m.clear();
      var bits = [0, 0, 0, 0, 0, 0, 0, 0], vals = [128, 64, 32, 16, 8, 4, 2, 1];
      m.body.appendChild(el('div', 'mg-q', label || ('Container <b>#' + target + '</b> needs its 8-bit binary label. Switch bits on until the total is <b>' + target + '</b>.')));
      var row = el('div', 'bits'), tot = el('div', 'bit-total');
      vals.forEach(function (v, k) {
        var c = el('div', 'bit'); c.innerHTML = '<span class="pv">' + v + '</span><button class="bv">0</button>';
        c.querySelector('button').onclick = function () { bits[k] ^= 1; sfx('click'); upd(); };
        row.appendChild(c);
      });
      function upd() {
        var sum = 0; bits.forEach(function (b, k) { sum += b * vals[k]; row.children[k].classList.toggle('on', !!b); row.children[k].querySelector('button').textContent = b; });
        tot.innerHTML = 'Total: <b>' + sum + '</b> &nbsp; <span class="mono">' + bits.join('') + '</span>';
        tot.classList.toggle('hit', sum === target);
        m.foot.innerHTML = '';
        if (sum === target) { m.say('✅ ' + target + ' in binary is <b class="mono">' + bits.join('') + '</b>', 'good'); m.foot.appendChild(btn('Load the container →', 'go', function () { sfx('good'); resolve(true); })); }
        else m.fb.className = 'mg-fb';
      }
      m.body.append(row, tot, el('div', 'mg-hint', 'Tip: start from the left. If the place value fits in what is left, switch it on.'));
      upd();
    });
  }
  G.binary = function () {
    var a = ri(17, 99), b = ri(130, 250), d = pick([[0, 1, 1, 0, 1, 0, 0, 1], [1, 0, 1, 1, 0, 1, 1, 0], [0, 0, 1, 1, 1, 1, 0, 1], [1, 1, 0, 0, 1, 0, 1, 0]]);
    var dval = parseInt(d.join(''), 2);
    return run('Container Chaos', 'Binary ↔ denary', '#ff9f43', [
      function (m) { return info(m, '<h3>Computers think in binary</h3><p>Every piece of data is stored as <b>bits</b> — 1s and 0s. Eight bits make a <b>byte</b>.</p><p>Each column has a <b>place value</b> that doubles as you go left: <span class="mono">128 64 32 16 8 4 2 1</span>.</p><p>Add up the columns that hold a 1 to get the denary (base 10) number. The biggest number in one byte is <b>255</b> (all eight 1s).</p>'); },
      function (m) { return bitToggle(m, a); },
      function (m) { return bitToggle(m, b); },
      function (m) { return ask(m, 'This crate is labelled <b class="mono big">' + d.join('') + '</b>.<br>What is that in denary?', function (v) { return +v === dval; }, { hint: 'Add the place values that sit above each 1.', extra: placeTable(d) }); },
      function (m) { return quiz(m, [
        { q: 'How many different values can 8 bits store?', a: ['256', '255', '128', '8'], c: 0, why: '2⁸ = 256 values (0 to 255).' },
        { q: 'What is the binary for 1 more than 01111111?', a: ['10000000', '11111111', '01111110', '00000000'], c: 0, why: '127 + 1 = 128 → only the 128 column is on.' },
        { q: 'Why do computers use binary?', a: ['Circuits have two states: on and off', 'It uses less electricity than denary', 'Binary numbers are shorter', 'It was chosen by the UN'], c: 0, why: 'Transistors are switches: on (1) or off (0).' }
      ], 2); }
    ]);
  };
  function placeTable(bits) {
    var t = el('table', 'ptable'), v = [128, 64, 32, 16, 8, 4, 2, 1];
    t.innerHTML = '<tr>' + v.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr><tr>' + bits.map(function (b) { return '<td>' + b + '</td>'; }).join('') + '</tr>';
    return t;
  }

  // ---- Hexadecimal ----
  G.hex = function () {
    var n1 = ri(26, 250), h2 = pick(['3C', 'A7', 'FF', '1E', 'B4', '7D']), b3 = pick(['1011', '1110', '0110', '1001', '1100']);
    var hexTable = el('div', 'hextab'); for (var i = 0; i < 16; i++) hexTable.appendChild(el('span', '', '<b>' + i.toString(16).toUpperCase() + '</b>=' + i));
    return run('Hex Manifest', 'Hexadecimal (base 16)', '#ff9f43', [
      function (m) { return info(m, '<h3>Hexadecimal</h3><p>Long binary numbers are hard for humans to read, so programmers use <b>hex</b> (base 16). It uses digits 0–9 then <b>A=10, B=11, C=12, D=13, E=14, F=15</b>.</p><p>One hex digit = 4 bits (a <b>nibble</b>), so a byte is exactly two hex digits: <span class="mono">1111 1111 = FF = 255</span>.</p><p>Hex is used for <b>colour codes</b> (#FF0000 is red), <b>MAC addresses</b> and error codes because it is shorter and easier to read — the computer still stores binary.</p><p>To convert hex to denary: (first digit × 16) + second digit.</p>'); },
      function (m) { return ask(m, 'Manifest line 1: convert the hex <b class="mono big">' + h2 + '</b> into denary.', function (v) { return +v === parseInt(h2, 16); }, { extra: hexTable.cloneNode(true), hint: h2[0] + ' × 16 + ' + h2[1] + ' (using the table)' }); },
      function (m) { return ask(m, 'Manifest line 2: write <b class="big">' + n1 + '</b> as a 2-digit hex number.', function (v) { return v.toUpperCase().replace(/^0X/, '').replace(/^#/, '') === pad(n1.toString(16).toUpperCase(), 2); }, { extra: hexTable.cloneNode(true), hint: 'Divide by 16: the whole number is the first digit, the remainder is the second.' }); },
      function (m) { return ask(m, 'Manifest line 3: which single hex digit is the nibble <b class="mono big">' + b3 + '</b>?', function (v) { return v.toUpperCase() === parseInt(b3, 2).toString(16).toUpperCase(); }, { extra: hexTable.cloneNode(true), hint: 'Place values 8 4 2 1, then look up the total.' }); },
      function (m) { return quiz(m, [
        { q: 'Why do programmers use hexadecimal?', a: ['It is quicker for humans to read and write, with fewer mistakes', 'Computers store data in hex', 'It uses less storage space', 'It encrypts the data'], c: 0, why: 'Computers still store binary — hex is just a human-friendly shorthand.' },
        { q: 'Which of these is a common use of hex?', a: ['HTML colour codes like #1DD1A1', 'Measuring CPU speed', 'Storing sound samples', 'Writing pseudocode'], c: 0, why: 'Colour codes, MAC addresses and memory addresses are often shown in hex.' }
      ], 2); }
    ]);
  };

  // ---- ASCII / Unicode ----
  G.ascii = function () {
    var word = pick(['BEACON', 'SIGNAL', 'GLITCH', 'HARBOUR', 'NULLSEC', 'PIXELS']);
    var codes = word.split('').map(function (c) { return c.charCodeAt(0); });
    var ref = el('div', 'hextab'); for (var i = 65; i <= 90; i++) ref.appendChild(el('span', '', '<b>' + String.fromCharCode(i) + '</b>=' + i));
    return run('Lighthouse Signal', 'Character sets: ASCII & Unicode', '#ff9f43', [
      function (m) { return info(m, '<h3>Characters are numbers too</h3><p>A <b>character set</b> gives every character a unique binary code. When you press a key, the computer stores that code.</p><p><b>ASCII</b> uses 7 bits → <b>128</b> characters (English letters, digits, punctuation and control codes). Extended ASCII uses 8 bits → 256.</p><p><b>Unicode</b> uses more bits per character (up to 32), so it can represent over a million characters — every alphabet in the world and emoji 😀. The trade-off: text files take <b>more storage</b>.</p><p>In ASCII, <b>A = 65</b>, B = 66… and the codes run in order, so you can work out any letter.</p>'); },
      function (m) { return ask(m, 'The lighthouse is flashing these ASCII codes:<br><b class="mono big">' + codes.join(' &nbsp;') + '</b><br>What word is it sending?', function (v) { return v.toUpperCase() === word; }, { extra: ref, hint: 'Look up each number in the table: ' + codes[0] + ' = ' + word[0] }); },
      function (m) { return quiz(m, [
        { q: 'How many characters can 7-bit ASCII represent?', a: ['128', '256', '127', '65,536'], c: 0, why: '2⁷ = 128.' },
        { q: 'Why was Unicode created?', a: ['To represent characters from every language, plus symbols and emoji', 'To make files smaller', 'To encrypt text', 'To replace binary'], c: 0, why: 'ASCII only covers English characters.' },
        { q: 'If “C” is 67, what is “F”?', a: ['70', '69', '71', '102'], c: 0, why: 'Codes are consecutive: C=67, D=68, E=69, F=70.' },
        { q: 'A message is saved in Unicode instead of ASCII. What happens to the file size?', a: ['It is usually bigger', 'It is smaller', 'It stays exactly the same', 'It becomes zero'], c: 0, why: 'More bits per character means more storage.' }
      ], 3); }
    ]);
  };

  // ---- Bitmap images ----
  var PAL1 = ['#ffffff', '#1e272e'], PAL2 = ['#ffffff', '#ff6b81', '#54a0ff', '#1e272e'];
  var PAL4 = ['#000000', '#ffffff', '#ff6b81', '#ee5253', '#ff9f43', '#feca57', '#1dd1a1', '#10ac84', '#48dbfb', '#54a0ff', '#5f27cd', '#c8a2ff', '#ff9ff3', '#a0522d', '#8395a7', '#222f3e'];
  function gridEditor(w, h, pal, data, onChange) {
    var g = el('div', 'pgrid'); g.style.gridTemplateColumns = 'repeat(' + w + ',1fr)';
    var cur = pal.length - 1, down = false;
    data = data || new Array(w * h).fill(0);
    function paint(i) { data[i] = cur; g.children[i].style.background = pal[cur]; if (onChange) onChange(data); }
    for (var i = 0; i < w * h; i++) (function (i) {
      var c = el('div', 'px'); c.style.background = pal[data[i]];
      c.onmousedown = function (e) { e.preventDefault(); down = true; paint(i); };
      c.onmouseenter = function () { if (down) paint(i); };
      g.appendChild(c);
    })(i);
    window.addEventListener('mouseup', function () { down = false; });
    var palEl = el('div', 'ppal');
    pal.forEach(function (col, k) {
      var s = el('button', 'sw' + (k === cur ? ' sel' : '')); s.style.background = col;
      s.title = 'Code ' + pad(k.toString(2), Math.max(1, Math.log2(pal.length))); s.innerHTML = '<span>' + pad(k.toString(2), Math.max(1, Math.log2(pal.length))) + '</span>';
      s.onclick = function () { cur = k; Array.prototype.forEach.call(palEl.children, function (x) { x.classList.remove('sel'); }); s.classList.add('sel'); };
      palEl.appendChild(s);
    });
    return { grid: g, pal: palEl, data: data, set: function (d) { data = d; for (var i = 0; i < d.length; i++) g.children[i].style.background = pal[d[i]]; } };
  }
  G.bitmap = function () {
    var target1 = pick([
      ['00011000', '00111100', '01111110', '11011011', '11111111', '00100100', '01011010', '10100101'],
      ['00000000', '01100110', '11111111', '11111111', '01111110', '00111100', '00011000', '00000000'],
      ['00111100', '01000010', '10100101', '10000001', '10100101', '10011001', '01000010', '00111100']
    ]);
    var t2 = pick([['00011100', '01111101', '01111101', '11111111'], ['11000011', '10111110', '10011010', '11111111'], ['01010101', '10101010', '11111111', '00000000']]);
    // t2: 4x4 image at 2 bits per pixel, written as one row of 8 bits per image row
    var t2codes = t2.map(function (r) { return [0, 2, 4, 6].map(function (k) { return parseInt(r.substr(k, 2), 2); }); });
    var w = pick([[1024, 768, 24], [800, 600, 8], [640, 480, 16], [1920, 1080, 24]]);
    var sizeBytes = w[0] * w[1] * w[2] / 8;
    return run('Pixel Gallery Restoration', 'Bitmap images', '#e84393', [
      function (m) { return info(m, '<h3>How a bitmap works</h3><p>A bitmap image is a grid of tiny squares called <b>pixels</b>. Each pixel’s colour is stored as a binary code.</p><ul><li><b>Resolution</b> = width × height in pixels. More pixels → more detail, bigger file.</li><li><b>Colour depth</b> = bits per pixel. 1 bit → 2 colours, 2 bits → 4, 8 bits → 256, 24 bits → over 16 million.</li><li><b>Metadata</b> is extra data stored with the image: width, height, colour depth, date taken, camera, location.</li></ul><p><b>File size (bits) = width × height × colour depth.</b> Divide by 8 for bytes.</p>'); },
      function (m) {
        return new Promise(function (resolve) {
          m.clear();
          m.body.appendChild(el('div', 'mg-q', 'Painting 1 has been wiped! The backup is stored as a <b>1-bit bitmap</b>: <b>1 = black</b>, <b>0 = white</b>. Paint it back.'));
          var wrap = el('div', 'bm-wrap'), codes = el('div', 'bm-codes mono'); target1.forEach(function (r) { codes.appendChild(el('div', '', r)); });
          var ed = gridEditor(8, 8, PAL1, null, function (d) { check(d); });
          wrap.append(codes, el('div', 'bm-ed')); wrap.lastChild.append(ed.grid, ed.pal);
          m.body.appendChild(wrap);
          function check(d) {
            var ok = d.every(function (v, i) { return v === +target1[Math.floor(i / 8)][i % 8]; });
            if (ok && !m.foot.children.length) { m.say('✅ Painting restored!', 'good'); sfx('good'); m.foot.appendChild(btn('Hang it up →', 'go', function () { resolve(true); })); }
          }
        });
      },
      function (m) {
        return new Promise(function (resolve) {
          m.clear();
          m.body.appendChild(el('div', 'mg-q', 'Painting 2 uses a <b>2-bit colour depth</b> — so 4 colours, each with a 2-bit code. Each row of binary below is 4 pixels × 2 bits. Paint it.'));
          var wrap = el('div', 'bm-wrap'), codes = el('div', 'bm-codes mono'); t2.forEach(function (r) { codes.appendChild(el('div', '', r.replace(/(..)/g, '$1 '))); });
          var ed = gridEditor(4, 4, PAL2, null, function (d) {
            var ok = d.every(function (v, i) { return v === t2codes[Math.floor(i / 4)][i % 4]; });
            if (ok && !m.foot.children.length) { m.say('✅ Perfect colours!', 'good'); sfx('good'); m.foot.appendChild(btn('Next →', 'go', function () { resolve(true); })); }
          });
          ed.grid.classList.add('big');
          wrap.append(codes, el('div', 'bm-ed')); wrap.lastChild.append(ed.grid, ed.pal);
          m.body.append(wrap, el('div', 'mg-hint', 'The palette shows each colour’s code. Pick a colour, then click pixels.'));
        });
      },
      function (m) { return quiz(m, [
        { q: 'An image is ' + w[0] + ' × ' + w[1] + ' pixels with a colour depth of ' + w[2] + ' bits. What is its file size in bytes?', a: [fmt(sizeBytes), fmt(w[0] * w[1] * w[2]), fmt(w[0] * w[1]), fmt(sizeBytes / 1024)], c: 0, why: w[0] + ' × ' + w[1] + ' × ' + w[2] + ' = ' + fmt(w[0] * w[1] * w[2]) + ' bits ÷ 8 = ' + fmt(sizeBytes) + ' bytes.' },
        { q: 'How many colours can a 4-bit colour depth show?', a: ['16', '4', '8', '256'], c: 0, why: '2⁴ = 16.' },
        { q: 'An artist needs 200 different colours. What is the smallest colour depth that works?', a: ['8 bits', '7 bits', '200 bits', '4 bits'], c: 0, why: '2⁷ = 128 is too few; 2⁸ = 256 is enough.' },
        { q: 'What happens if you double the resolution in both directions?', a: ['The file is 4× bigger', 'The file is 2× bigger', 'The file size stays the same', 'The colour depth halves'], c: 0, why: 'Width × 2 and height × 2 → 4× the pixels.' },
        { q: 'Which of these is metadata for an image?', a: ['The width, height and colour depth', 'The colour of pixel 1', 'The JPEG compression', 'The pixels themselves'], c: 0, why: 'Metadata is data about the data.' }
      ], 4); }
    ]);
  };
  function fmt(n) { return Math.round(n).toLocaleString('en-GB'); }

  // free-paint studio — returns {title, w, h, depth, data} or null
  G.studio = function () {
    return new Promise(function (resolve) {
      var m = Modal('Pixel Studio', 'Make your own bitmap', '#e84393');
      m.onAbort = function () { resolve(null); };
      var depth = 4, size = 16, ed, title;
      function build() {
        m.clear();
        var pal = depth === 1 ? PAL1 : depth === 2 ? PAL2 : PAL4;
        var info = el('div', 'bm-info');
        var row = el('div', 'bm-opts');
        [1, 2, 4].forEach(function (d) { row.appendChild(btn(d + '-bit (' + Math.pow(2, d) + ' colours)', 'chip' + (d === depth ? ' sel' : ''), function () { depth = d; build(); })); });
        [8, 16].forEach(function (s) { row.appendChild(btn(s + '×' + s, 'chip' + (s === size ? ' sel' : ''), function () { size = s; build(); })); });
        ed = gridEditor(size, size, pal, new Array(size * size).fill(depth === 4 ? 1 : 0), function (d) { upd(d); });
        ed.grid.classList.add('studio');
        title = el('input', 'mg-in small'); title.placeholder = 'Give your artwork a title'; title.maxLength = 30; title.addEventListener('keydown', function (e) { e.stopPropagation(); });
        var wrap = el('div', 'bm-wrap'); var side = el('div', 'bm-side'); side.append(info, title);
        wrap.append(el('div', 'bm-ed')); wrap.firstChild.append(ed.grid, ed.pal); wrap.appendChild(side);
        m.body.append(row, wrap);
        function upd(d) {
          var bits = size * size * depth;
          var r0 = d.slice(0, size).map(function (v) { return pad(v.toString(2), depth); }).join(' ');
          info.innerHTML = '<b>Resolution:</b> ' + size + ' × ' + size + ' = ' + size * size + ' pixels<br><b>Colour depth:</b> ' + depth + ' bit' + (depth > 1 ? 's' : '') + ' → ' + Math.pow(2, depth) + ' colours<br><b>File size:</b> ' + size + ' × ' + size + ' × ' + depth + ' = ' + bits + ' bits = <b>' + bits / 8 + ' bytes</b><br><br><b>Row 1 in binary:</b><div class="mono tiny">' + r0 + '</div>';
        }
        upd(ed.data);
        m.foot.appendChild(btn('💾 Save to gallery', 'go', function () {
          if (ed.data.every(function (v) { return v === ed.data[0]; })) { m.say('Paint something first!', 'bad'); return; }
          var t = title.value.trim() || 'Untitled'; var out = { title: t.slice(0, 30), w: size, h: size, depth: depth, data: ed.data.map(function (v) { return v.toString(16); }).join('') };
          sfx('win'); m.destroy(); resolve(out);
        }));
      }
      build();
    });
  };
  G.paletteFor = function (depth) { return depth === 1 ? PAL1 : depth === 2 ? PAL2 : PAL4; };

  // ---- Sound ----
  G.sound = function () {
    return run('Drop the Beat', 'Sound: sampling', '#a29bfe', [
      function (m) { return info(m, '<h3>Turning sound into data</h3><p>Sound is an <b>analogue</b> wave. To store it, the computer measures (<b>samples</b>) the wave’s height at regular intervals and stores each measurement in binary.</p><ul><li><b>Sample rate</b> = samples per second, in hertz (Hz). CD quality is 44,100 Hz.</li><li><b>Bit depth</b> (sample resolution) = bits per sample. More bits → more precise heights.</li></ul><p>Higher sample rate or bit depth → <b>closer to the original</b> sound, but a <b>bigger file</b>.</p><p><b>File size (bits) = sample rate × bit depth × seconds</b> (× 2 for stereo).</p>'); },
      function (m) {
        return new Promise(function (resolve) {
          m.clear();
          m.body.appendChild(el('div', 'mg-q', 'Mrs Bloomfield’s track sounds like a robot! Raise the sample rate and bit depth until the <b style="color:#1dd1a1">sampled wave</b> matches the <b style="color:#ff9ff3">original</b> closely (match score ≥ 90%) — but keep the file as small as you can.'));
          var cv = el('canvas', 'wave'); cv.width = 640; cv.height = 220;
          var ctl = el('div', 'wave-ctl');
          ctl.innerHTML = '<label>Sample rate <input type="range" min="2" max="40" value="5" id="sr"> <span id="srv"></span></label><label>Bit depth <input type="range" min="1" max="8" value="1" id="bd"> <span id="bdv"></span></label><div id="ws"></div>';
          m.body.append(cv, ctl);
          var sr = ctl.querySelector('#sr'), bd = ctl.querySelector('#bd');
          function f(x) { return Math.sin(x * Math.PI * 2 * 2) * 0.6 + Math.sin(x * Math.PI * 2 * 5) * 0.25; }
          function draw() {
            var c = cv.getContext('2d'), W = cv.width, H = cv.height, n = +sr.value, b = +bd.value, lv = Math.pow(2, b);
            c.fillStyle = '#0e1117'; c.fillRect(0, 0, W, H);
            c.strokeStyle = 'rgba(255,255,255,.08)'; for (var k = 0; k <= lv; k++) { var yy = H - k / lv * H; c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); }
            c.strokeStyle = '#ff9ff3'; c.lineWidth = 2; c.beginPath(); for (var x = 0; x <= W; x++) { var y = H / 2 - f(x / W) * H * 0.45; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
            var err = 0, samples = n * 2;
            c.strokeStyle = '#1dd1a1'; c.lineWidth = 3; c.beginPath();
            var last = null;
            for (var i = 0; i < samples; i++) {
              var x0 = i / samples, v = f(x0), q = Math.round((v * 0.5 + 0.5) * (lv - 1)) / (lv - 1 || 1); var y = H - (q * 0.9 + 0.05) * H;
              var px0 = x0 * W, px1 = (i + 1) / samples * W;
              if (last === null) c.moveTo(px0, y); else c.lineTo(px0, y);
              c.lineTo(px1, y); last = y;
              c.fillStyle = '#1dd1a1'; c.fillRect(px0 - 2, y - 2, 4, 4);
            }
            c.stroke();
            for (var s2 = 0; s2 < 200; s2++) { var xx = s2 / 200, ii = Math.floor(xx * samples), xs = ii / samples, vv = f(xs), qq = Math.round((vv * 0.5 + 0.5) * (lv - 1)) / (lv - 1 || 1); var real = (f(xx) * 0.5 + 0.5); err += Math.abs(qq * 0.9 + 0.05 - (real * 0.9 + 0.05)); }
            var score = Math.max(0, Math.round(100 - err / 200 * 260));
            var hz = n * 2205, bits = b, size = hz * bits * 3 / 8;
            ctl.querySelector('#srv').textContent = fmt(hz) + ' Hz'; ctl.querySelector('#bdv').textContent = bits + ' bits (' + Math.pow(2, bits) + ' levels)';
            ctl.querySelector('#ws').innerHTML = 'Match: <b>' + score + '%</b> · 3-second mono clip = ' + fmt(hz) + ' × ' + bits + ' × 3 ÷ 8 = <b>' + fmt(size) + ' bytes</b>';
            m.foot.innerHTML = '';
            if (score >= 90) { m.say('✅ Sounds great! Notice how the file got bigger as the quality went up.', 'good'); m.foot.appendChild(btn('Play it at the club →', 'go', function () { resolve(true); })); } else m.fb.className = 'mg-fb';
          }
          sr.oninput = draw; bd.oninput = draw; draw();
        });
      },
      function (m) { return quiz(m, [
        { q: 'What is the file size of a 10-second MONO clip at 8,000 Hz with 8-bit samples?', a: ['80,000 bytes', '640,000 bytes', '8,000 bytes', '160,000 bytes'], c: 0, why: '8,000 × 8 × 10 = 640,000 bits ÷ 8 = 80,000 bytes.' },
        { q: 'What does increasing the bit depth do?', a: ['Each sample is stored more precisely', 'More samples are taken each second', 'The sound gets louder', 'The file gets smaller'], c: 0, why: 'More bits = more possible levels for each sample.' },
        { q: 'A stereo recording compared with mono (same settings) is…', a: ['twice the size', 'half the size', 'the same size', 'four times the size'], c: 0, why: 'Two channels are stored.' },
        { q: 'What is the sample rate?', a: ['The number of samples taken per second', 'The number of bits in each sample', 'The length of the recording', 'The volume'], c: 0, why: 'Measured in hertz (Hz).' }
      ], 3); }
    ]);
  };

  // ---- Compression ----
  G.compress = function () {
    var rows = pick([['WWWWBBBWWW', '4W3B3W'], ['BBWWWWWWBB', '2B6W2B'], ['WWBBBBBBWW', '2W6B2W']]);
    return run('Warehouse Squeeze', 'Compression', '#ff9f43', [
      function (m) { return info(m, '<h3>Squeezing files</h3><p><b>Compression</b> makes files smaller so they take up less storage and transfer faster over a network.</p><ul><li><b>Lossy</b> compression permanently removes data people are unlikely to notice (e.g. JPEG, MP3, MP4). Much smaller files, but quality drops and the original can’t be rebuilt.</li><li><b>Lossless</b> compression shrinks the file without losing anything — the original can be rebuilt exactly (e.g. PNG, ZIP, FLAC). Essential for text and program files.</li></ul><p><b>Run-length encoding (RLE)</b> is a lossless method: it stores repeated values as a count plus the value, so <span class="mono">WWWWBB</span> becomes <span class="mono">4W2B</span>.</p>'); },
      function (m) { return ask(m, 'Compress this row of pixels with run-length encoding:<br><b class="mono big">' + rows[0] + '</b>', function (v) { return v.toUpperCase().replace(/\s/g, '') === rows[1]; }, { hint: 'Count each run: e.g. 4W means four whites in a row.', placeholder: 'e.g. 4W2B' }); },
      function (m) { return bins(m, 'Sort these into the right bay of the warehouse.', [
        { t: 'Holiday photo as JPEG', bin: 'Lossy' }, { t: 'Song as MP3', bin: 'Lossy' }, { t: 'Video streamed as MP4', bin: 'Lossy' },
        { t: 'Spreadsheet zipped for email', bin: 'Lossless' }, { t: 'Program (.exe) file', bin: 'Lossless', why: 'If a single bit of a program is lost, it will not run.' }, { t: 'Logo saved as PNG', bin: 'Lossless' }, { t: 'Essay as a text file', bin: 'Lossless' }
      ], ['Lossy', 'Lossless']); },
      function (m) { return quiz(m, [
        { q: 'Why might a website use lossy compression for its photos?', a: ['Pages load faster because the files are much smaller', 'The photos look better', 'The original can be rebuilt', 'It stops the photos being copied'], c: 0 },
        { q: 'Which is TRUE about lossless compression?', a: ['The original file can be restored exactly', 'It always makes files smaller than lossy does', 'It removes data you will not notice', 'It is only used for music'], c: 0 }
      ], 2); }
    ]);
  };

  // ---- Hardware: build a PC ----
  G.buildpc = function () {
    var parts = [
      ['🧠 CPU', 'Processes instructions and data: fetches, decodes and executes'], ['⚡ RAM', 'Volatile main memory holding programs and data in use now'], ['🔒 ROM', 'Non-volatile memory holding the start-up (boot) instructions'],
      ['💽 SSD / hard drive', 'Secondary storage that keeps files when the power is off'], ['🟩 Motherboard', 'Main circuit board that connects all the components'], ['🔌 Power supply (PSU)', 'Converts mains electricity to the voltages the parts need'],
      ['🎮 Graphics card (GPU)', 'Processes images and video to show on screen'], ['🌐 Network interface card', 'Lets the computer connect to a network']
    ];
    return run('Rebuild Unit-7', 'Computer hardware', '#feca57', [
      function (m) { return info(m, '<h3>Inside a computer</h3><p>Unit-7 has been scrambled by the Glitch. Every computer system needs <b>input</b> → <b>process</b> → <b>output</b>, plus <b>storage</b>.</p><p><b>Main memory</b> (RAM and ROM) is accessed directly by the CPU. <b>Secondary storage</b> keeps data permanently. RAM is <b>volatile</b> — it loses its contents when the power goes off. ROM is <b>non-volatile</b> and read-only.</p>'); },
      function (m) { return match(m, 'Re-fit Unit-7: match each component to its job.', parts); },
      function (m) { return bins(m, 'Unit-7 has a box of spare devices. Sort them.', [
        { t: 'Keyboard', bin: 'Input' }, { t: 'Microphone', bin: 'Input' }, { t: 'Webcam', bin: 'Input' }, { t: 'Barcode scanner', bin: 'Input' }, { t: 'Touch sensor', bin: 'Input' },
        { t: 'Monitor', bin: 'Output' }, { t: 'Speaker', bin: 'Output' }, { t: '3D printer', bin: 'Output' }, { t: 'Actuator (motor)', bin: 'Output' },
        { t: 'USB flash drive', bin: 'Storage' }, { t: 'Blu-ray disc', bin: 'Storage' }
      ], ['Input', 'Output', 'Storage']); },
      function (m) { return quiz(m, [
        { q: 'Which memory loses its data when Unit-7 is switched off?', a: ['RAM', 'ROM', 'SSD', 'Hard disk'], c: 0, why: 'RAM is volatile.' },
        { q: 'Where is the boot-up program (BIOS) kept?', a: ['ROM', 'RAM', 'Cache', 'The GPU'], c: 0, why: 'ROM is non-volatile, so the instructions are there when the power comes on.' },
        { q: 'Unit-7 is slow because it runs out of RAM and uses the hard disk instead. What is this called?', a: ['Virtual memory', 'Cache memory', 'Cloud storage', 'Defragmentation'], c: 0, why: 'Virtual memory is part of secondary storage used as extra RAM — it is much slower.' }
      ], 2); }
    ]);
  };

  // ---- CPU ----
  G.cpu = function () {
    return run('Inside the Chip', 'The CPU', '#feca57', [
      function (m) { return info(m, '<h3>The Central Processing Unit</h3><ul><li><b>Control Unit (CU)</b> — decodes instructions and controls the flow of data around the CPU.</li><li><b>Arithmetic Logic Unit (ALU)</b> — does calculations and logical comparisons.</li><li><b>Registers</b> — tiny, super-fast memory locations inside the CPU.</li><li><b>Cache</b> — small, fast memory that holds frequently used instructions and data close to the CPU.</li></ul><p>Performance depends on <b>clock speed</b> (instructions per second, in GHz), <b>number of cores</b> (each can process separately) and <b>cache size</b>.</p><p>The CPU repeats the <b>fetch – decode – execute</b> cycle billions of times a second.</p>'); },
      function (m) { return order(m, 'Put the steps of the fetch–decode–execute cycle in order.', ['Fetch: the next instruction is copied from main memory into the CPU', 'The program counter goes up by one, ready for the next instruction', 'Decode: the control unit works out what the instruction means', 'Execute: the instruction is carried out (the ALU does any maths)', 'Repeat the cycle for the next instruction']); },
      function (m) { return match(m, 'Label the chip.', [['Control Unit', 'Decodes instructions and directs data'], ['ALU', 'Does arithmetic and logic'], ['Cache', 'Fast memory for frequently used data'], ['Clock', 'Sets how many cycles happen each second'], ['Core', 'An independent processing unit — more of them = more done at once']]); },
      function (m) { return quiz(m, [
        { q: 'What does 3.2 GHz mean?', a: ['3.2 billion cycles per second', '3.2 million bytes of cache', '3.2 cores', '3.2 GB of RAM'], c: 0 },
        { q: 'Why does more cache make a CPU faster?', a: ['It fetches less often from slower main memory', 'It makes the clock tick faster', 'It cools the CPU', 'It adds more cores'], c: 0 },
        { q: 'Doubling the cores does not always double the speed. Why?', a: ['Some programs cannot split their work across cores', 'Cores slow each other down on purpose', 'Only one core is allowed to run', 'Cores share the same clock tick'], c: 0 }
      ], 2); }
    ]);
  };

  // ---- Storage ----
  G.storage = function () {
    return run('The Storage Vault', 'Secondary storage', '#feca57', [
      function (m) { return info(m, '<h3>Three types of secondary storage</h3><ul><li><b>Magnetic</b> (hard disk drive, magnetic tape) — huge capacity and cheap per GB, but has moving parts so can be damaged if dropped. Tape is used for backups.</li><li><b>Optical</b> (CD, DVD, Blu-ray) — a laser reads pits on a disc. Cheap, portable, but small capacity and easily scratched.</li><li><b>Solid state</b> (SSD, USB stick, SD card) — no moving parts, very fast, robust and silent, but more expensive per GB.</li></ul><p>When choosing, think about <b>capacity, speed, portability, durability, reliability and cost</b>.</p>'); },
      function (m) { return quiz(m, [
        { q: 'A photographer needs fast, tough storage to carry in a camera bag.', a: ['Solid state (SD card / SSD)', 'Magnetic hard disk', 'Optical DVD', 'Magnetic tape'], c: 0, why: 'No moving parts = robust and fast.' },
        { q: 'A bank needs to back up petabytes of data every night as cheaply as possible.', a: ['Magnetic tape', 'USB sticks', 'Blu-ray discs', 'RAM'], c: 0, why: 'Tape has huge capacity at a very low cost per GB.' },
        { q: 'A band wants to sell its album at gigs as a physical copy.', a: ['Optical (CD)', 'Solid state SSD', 'Magnetic tape', 'Cache'], c: 0, why: 'Optical discs are cheap to mass-produce and post.' },
        { q: 'Why are laptops now sold with SSDs instead of hard disks?', a: ['Faster, lighter, use less power and survive knocks', 'They hold more data for the money', 'They never wear out', 'They are optical'], c: 0 },
        { q: 'Which of these is NOT secondary storage?', a: ['RAM', 'SSD', 'DVD', 'Hard disk drive'], c: 0, why: 'RAM is main (primary) memory.' }
      ], 4); }
    ]);
  };

  // ---- Software ----
  G.software = function () {
    return run('Mr Johnston’s Software Shop', 'Types of software', '#feca57', [
      function (m) { return info(m, '<h3>Software</h3><p><b>System software</b> runs the computer itself:</p><ul><li>The <b>operating system</b> manages the hardware, memory, files, users and security, and provides a user interface (e.g. Windows, macOS, Android, Linux).</li><li><b>Utility software</b> helps maintain the computer: antivirus, backup, disk defragmenter, compression, file managers.</li></ul><p><b>Application software</b> lets users do tasks: word processors, spreadsheets, web browsers, games, photo editors.</p>'); },
      function (m) { return bins(m, 'Stock the shelves.', [
        { t: 'Windows 11', bin: 'Operating system' }, { t: 'Android', bin: 'Operating system' }, { t: 'Linux', bin: 'Operating system' },
        { t: 'Antivirus scanner', bin: 'Utility' }, { t: 'Backup tool', bin: 'Utility' }, { t: 'Disk defragmenter', bin: 'Utility' }, { t: 'File compression tool', bin: 'Utility' },
        { t: 'Web browser', bin: 'Application' }, { t: 'Spreadsheet', bin: 'Application' }, { t: 'Photo editor', bin: 'Application' }, { t: 'Video game', bin: 'Application' }
      ], ['Operating system', 'Utility', 'Application']); },
      function (m) { return quiz(m, [
        { q: 'Which is a job of the operating system?', a: ['Managing memory and sharing the CPU between programs', 'Writing letters', 'Editing photos', 'Browsing the web'], c: 0 },
        { q: 'What does a defragmenter do?', a: ['Puts the scattered parts of files back together on a hard disk so they load faster', 'Deletes viruses', 'Makes files smaller', 'Backs up files to the cloud'], c: 0 },
        { q: 'What does the OS user interface do?', a: ['Lets the user interact with the computer, e.g. through windows, icons and menus', 'Speeds up the CPU', 'Connects to the internet', 'Stores files permanently'], c: 0 }
      ], 2); }
    ]);
  };

  // ---- Networks: packets ----
  G.packets = function () {
    var msg = pick([['MEET', 'AT', 'THE', 'CLASSROOM', 'BLOCK'], ['NULLSEC', 'HIDE', 'IN', 'STEAM', 'BLOCK'], ['TRACE', 'LEADS', 'TO', 'CYBER', 'QUARTER']]);
    return run('Lost Packets', 'Packet switching', '#1dd1a1', [
      function (m) { return info(m, '<h3>Packet switching</h3><p>Data sent across a network is split into small <b>packets</b>. Each packet can take a <b>different route</b> and they may arrive out of order. At the destination they are put back together using their <b>sequence numbers</b>.</p><p>A packet has:</p><ul><li>a <b>header</b> — source IP address, destination IP address, sequence number (packet 3 of 5)</li><li>the <b>payload</b> — the actual piece of data</li><li>a <b>trailer</b> — a checksum to detect errors, and an end-of-packet marker</li></ul><p>If a packet is lost or damaged, only that packet needs to be resent.</p>'); },
      function (m) { return order(m, 'Packets from a NullSec message have arrived out of order! Reassemble them by sequence number.', msg.map(function (w, i) { return '[' + (i + 1) + '/' + msg.length + '] ' + w; }), true); },
      function (m) { return match(m, 'Label the parts of a packet.', [['Destination IP address', 'Header: where the packet is going'], ['Sequence number', 'Header: lets packets be put back in order'], ['Payload', 'The piece of data being carried'], ['Checksum', 'Trailer: used to check for errors on arrival']]); },
      function (m) { return quiz(m, [
        { q: 'Why is a message split into packets?', a: ['Packets can travel by different routes, so the network is used efficiently and only lost packets are resent', 'It encrypts the message', 'Packets are smaller so they are free to send', 'It stops anyone reading it'], c: 0 },
        { q: 'Which device directs packets between different networks?', a: ['Router', 'Switch', 'Keyboard', 'Monitor'], c: 0 },
        { q: 'Which device connects devices inside a LAN and sends data only to the right device?', a: ['Switch', 'Router', 'Modem', 'Hub cable'], c: 0 }
      ], 2); }
    ]);
  };

  // ---- Networks: topology ----
  function topoSVG(kind) {
    var n = [[60, 40], [170, 25], [280, 40], [60, 140], [170, 155], [280, 140]], lines = '', hub = '';
    if (kind === 'star') { hub = '<rect x="150" y="75" width="40" height="30" rx="6" fill="#1dd1a1"/>'; n.forEach(function (p) { lines += '<line x1="170" y1="90" x2="' + p[0] + '" y2="' + p[1] + '"/>'; }); }
    if (kind === 'bus') { n = [[40, 40], [110, 40], [180, 40], [250, 40], [75, 140], [215, 140]]; lines = '<line x1="20" y1="90" x2="320" y2="90" stroke-width="6"/>'; n.forEach(function (p) { lines += '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + p[0] + '" y2="90"/>'; }); }
    if (kind === 'mesh') { for (var i = 0; i < n.length; i++) for (var j = i + 1; j < n.length; j++) lines += '<line x1="' + n[i][0] + '" y1="' + n[i][1] + '" x2="' + n[j][0] + '" y2="' + n[j][1] + '"/>'; }
    if (kind === 'ring') { var o = [0, 1, 2, 5, 4, 3]; for (var k = 0; k < 6; k++) { var a = n[o[k]], b = n[o[(k + 1) % 6]]; lines += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>'; } }
    var nodes = n.map(function (p) { return '<rect x="' + (p[0] - 14) + '" y="' + (p[1] - 11) + '" width="28" height="22" rx="4" fill="#54a0ff"/>'; }).join('');
    return '<svg viewBox="0 0 340 180" class="topo"><g stroke="#c8d6e5" stroke-width="3">' + lines + '</g>' + hub + nodes + '</svg>';
  }
  G.topology = function () {
    return run('Fix the Topology', 'Network topologies', '#1dd1a1', [
      function (m) { return info(m, '<h3>Network topologies</h3><p>A <b>topology</b> is the layout of how devices are connected.</p><ul><li><b>Star</b> — every device connects to a central switch. If one cable fails only that device is affected, but if the switch fails the whole network goes down. Uses lots of cable.</li><li><b>Bus</b> — all devices share one main cable (the backbone). Cheap and simple, but data collisions slow it down, and if the backbone breaks the network fails.</li><li><b>Mesh</b> — devices are connected to many others, so data has many routes. Very reliable, but expensive and complex.</li><li><b>Ring</b> — each device connects to two others in a loop; data travels in one direction.</li></ul>' + topoSVG('star')); },
      function (m) { return quiz(m, ['star', 'bus', 'mesh', 'ring'].map(function (k) { return { q: 'Which topology is this?', img: topoSVG(k), a: ['Star', 'Bus', 'Mesh', 'Ring'].sort(function (a, b) { return a.toLowerCase() === k ? -1 : b.toLowerCase() === k ? 1 : 0; }), c: 0 }; }), 4, 'Diagram'); },
      function (m) { return quiz(m, [
        { q: 'The harbour’s central switch has died and every device is offline. Which topology is it?', a: ['Star', 'Mesh', 'Bus', 'Ring'], c: 0 },
        { q: 'Which topology keeps working best if several cables are cut?', a: ['Mesh', 'Bus', 'Star', 'Ring'], c: 0 },
        { q: 'What is a LAN?', a: ['A network covering a small area, like a school, using its own hardware', 'A network covering a country', 'The internet', 'A type of cable'], c: 0 },
        { q: 'What is the biggest example of a WAN?', a: ['The internet', 'A home Wi-Fi network', 'A Bluetooth headset', 'A school network'], c: 0 }
      ], 3); }
    ]);
  };

  // ---- Protocols ----
  G.protocols = function () {
    return run('Protocol Post Office', 'Network protocols', '#1dd1a1', [
      function (m) { return info(m, '<h3>Protocols are rules</h3><p>A <b>protocol</b> is a set of rules that devices follow so they can communicate, e.g. how data is formatted, addressed and checked.</p><p><b>IP addresses</b> identify devices on a network (and can change). <b>MAC addresses</b> are unique, permanent hardware addresses given to each network card.</p>'); },
      function (m) { return match(m, 'Sort the post: match each protocol to its job.', [
        ['HTTP', 'Transfers web pages from a web server to a browser'], ['HTTPS', 'Transfers web pages securely using encryption'], ['FTP', 'Transfers files between computers'],
        ['SMTP', 'Sends email to a mail server'], ['IMAP', 'Reads email kept on the server, synced across devices'], ['POP3', 'Downloads email to one device and usually deletes it from the server'], ['TCP/IP', 'Splits data into packets, addresses them and checks they arrive']
      ]); },
      function (m) { return quiz(m, [
        { q: 'You check your email on your phone and laptop and want both to show the same folders. Which protocol?', a: ['IMAP', 'POP3', 'FTP', 'HTTP'], c: 0 },
        { q: 'What does the padlock next to “https://” tell you?', a: ['Data between you and the site is encrypted', 'The site is definitely not a scam', 'The site has no adverts', 'The site is a government site'], c: 0, why: 'HTTPS only means the connection is encrypted — scam sites can use it too!' },
        { q: 'Which address is permanently built into a network card?', a: ['MAC address', 'IP address', 'Email address', 'URL'], c: 0 }
      ], 2); }
    ]);
  };

  // ---- Cloud & wireless ----
  G.cloud = function () {
    return run('Head in the Cloud', 'Cloud & network hardware', '#1dd1a1', [
      function (m) { return info(m, '<h3>Cloud computing</h3><p>The <b>cloud</b> means storing data and running software on remote servers that you reach over the internet.</p><p><b>Advantages:</b> access from anywhere on any device, easy sharing and collaboration, automatic backups, no need to buy big storage, pay for what you use.</p><p><b>Disadvantages:</b> needs an internet connection, you rely on the provider’s security, possible ongoing subscription costs, data may be stored in another country (privacy laws).</p><p><b>Wired vs wireless:</b> cables are faster, more reliable and more secure; Wi-Fi gives freedom to move and is cheaper to set up, but has interference and range limits.</p>'); },
      function (m) { return bins(m, 'Cloud: good or bad?', [
        { t: 'Work on files from any device', bin: 'Advantage' }, { t: 'Several people can edit a file at once', bin: 'Advantage' }, { t: 'Provider handles backups', bin: 'Advantage' }, { t: 'Storage can be increased instantly', bin: 'Advantage' },
        { t: 'No internet = no access', bin: 'Disadvantage' }, { t: 'You trust someone else with your data security', bin: 'Disadvantage' }, { t: 'Monthly subscription costs', bin: 'Disadvantage' }
      ], ['Advantage', 'Disadvantage']); },
      function (m) { return match(m, 'Match the network hardware.', [['Router', 'Connects networks together and forwards packets'], ['Switch', 'Connects devices on a LAN and sends data to the right one'], ['Wireless access point', 'Lets devices join the network by Wi-Fi'], ['NIC', 'Hardware in a device that lets it connect to a network'], ['Modem', 'Converts signals so data can travel over phone/broadband lines']]); }
    ]);
  };

  // ---- Phishing ----
  G.phishing = function () {
    var mails = [
      { from: 'security@byte-bank.co.uk.verify-login.ru', subj: 'URGENT: account locked!!', body: 'Dear customer, your account will be DELETED in 2 hours. Click here and enter your password and PIN to unlock it.', phish: true, flags: 'Odd sender address, urgency, threats, asks for your password and PIN.' },
      { from: 'mrb@byte-academy.sch', subj: 'Cadet timetable for next week', body: 'Hi Cadet, the timetable for next week is now on the Academy noticeboard. See you there. — Mr Butlerutler', phish: false, flags: 'Expected sender, no links or requests for personal details.' },
      { from: 'prize-team@free-giveaways.win', subj: 'You WON a games console!!!', body: 'Congratulations Winner! You have been randomly selected. Pay £1.99 postage with your card details to claim.', phish: true, flags: 'Too good to be true, generic greeting, asks for card details.' },
      { from: 'it-support@byte-academy.sch', subj: 'Password reminder', body: 'Remember: IT staff will NEVER ask for your password. Report anything suspicious to the IT office.', phish: false, flags: 'A genuine safety reminder — no link, no request.' },
      { from: 'parcels@royal-deliverys.info', subj: 'Missed delivery', body: 'We tried to deliver your parcel. Download the attached form (parcel_form.exe) to rearrange.', phish: true, flags: 'Misspelled domain, unexpected attachment that is a program (.exe).' },
      { from: 'Mrs Downey <w.downey@datadocks.city>', subj: 'Thanks for fixing the containers!', body: 'Cadet, the Performing Arts Wing is running again thanks to you. Pop by for a cuppa sometime!', phish: false, flags: 'Someone you know, about something you did, no requests.' }
    ];
    return run('Something Phishy', 'Phishing & social engineering', '#ff4dd2', [
      function (m) { return info(m, '<h3>Phishing</h3><p><b>Phishing</b> is when criminals send fake emails or messages pretending to be a trusted organisation, to trick you into giving personal details or clicking a harmful link.</p><p>Red flags: 🚩 a sender address that doesn’t quite match, 🚩 generic greetings (“Dear customer”), 🚩 urgency or threats, 🚩 spelling mistakes, 🚩 requests for passwords, PINs or bank details, 🚩 unexpected links or attachments, 🚩 offers too good to be true.</p><p>Phishing is a type of <b>social engineering</b> — attacking the person rather than the computer. Others include <b>shoulder surfing</b>, <b>blagging</b> (inventing a scenario to get information) and <b>pharming</b> (redirecting you to a fake website).</p>'); },
      function (m) {
        return new Promise(function (resolve) {
          var list = shuffle(mails), i = 0, right = 0;
          function show() {
            m.clear();
            var e = list[i];
            m.body.appendChild(el('div', 'mg-qn', 'Post Office inbox · email ' + (i + 1) + ' of ' + list.length));
            m.body.appendChild(el('div', 'mail', '<div class="mail-h"><b>From:</b> ' + esc(e.from) + '<br><b>Subject:</b> ' + esc(e.subj) + '</div><div class="mail-b">' + esc(e.body) + '</div>'));
            var row = el('div', 'mg-opts two');
            [['✅ Safe — deliver it', false], ['🎣 Phishing — bin it', true]].forEach(function (o) {
              row.appendChild(btn(o[0], 'opt', function () {
                Array.prototype.forEach.call(row.children, function (x) { x.disabled = true; });
                if (o[1] === e.phish) { right++; sfx('good'); m.say('✅ Right. ' + e.flags, 'good'); } else { sfx('bad'); m.say('❌ Careful! ' + e.flags, 'bad'); }
                m.foot.appendChild(btn(i < list.length - 1 ? 'Next email →' : 'Finish', 'go', function () { i++; if (i < list.length) show(); else if (right >= 5) resolve(true); else { i = 0; right = 0; list = shuffle(mails); m.clear(); m.body.appendChild(el('div', 'mg-info', '<p>You need at least 5 of 6 correct. Read each sender address carefully and try again.</p>')); m.foot.appendChild(btn('Try again', 'go', show)); } }));
              }));
            });
            m.body.appendChild(row);
          }
          show();
        });
      },
      function (m) { return match(m, 'Name that social-engineering trick.', [['Shoulder surfing', 'Watching someone type their PIN or password'], ['Blagging', 'Inventing a believable story to get someone to hand over information'], ['Phishing', 'Fake emails pretending to be from a trusted company'], ['Pharming', 'Secretly redirecting users to a fake website']]); }
    ]);
  };

  // ---- Passwords ----
  G.password = function () {
    return run('Bank Vault Passwords', 'Passwords & authentication', '#ff4dd2', [
      function (m) { return info(m, '<h3>Strong passwords</h3><p>Hackers can use <b>brute-force attacks</b> — a program that tries every possible combination — or <b>dictionary attacks</b> that try common words.</p><p>The number of combinations = <b>(number of possible characters) ^ (length)</b>. So length matters most!</p><p>A strong password: at least 12 characters, mixes upper and lower case, digits and symbols, and isn’t a dictionary word, name or birthday. Better still: <b>three random words</b> with extras.</p><p><b>Two-factor authentication (2FA)</b> adds a second check such as a code sent to your phone, so a stolen password alone isn’t enough. <b>Biometrics</b> use a fingerprint or face.</p>'); },
      function (m) {
        return new Promise(function (resolve) {
          m.clear();
          m.body.appendChild(el('div', 'mg-q', 'Mr Gallagher needs a new vault password that would take a brute-force attack <b>over a million years</b>. Try some! (Don’t use a real password of yours.)'));
          var inp = el('input', 'mg-in mono'); inp.placeholder = 'Type a password…'; inp.autocomplete = 'off'; inp.spellcheck = false;
          var meter = el('div', 'pw-meter', '<i></i>'), out = el('div', 'pw-out');
          m.body.append(inp, meter, out);
          var bad = ['password', 'qwerty', '123456', 'letmein', 'football', 'dragon', 'monkey', 'iloveyou', 'admin', 'welcome', 'byte', 'bank', 'bolt'];
          inp.addEventListener('keydown', function (e) { e.stopPropagation(); });
          inp.oninput = function () {
            var v = inp.value, pool = 0, notes = [];
            if (/[a-z]/.test(v)) pool += 26; else notes.push('lower-case letters');
            if (/[A-Z]/.test(v)) pool += 26; else notes.push('capitals');
            if (/[0-9]/.test(v)) pool += 10; else notes.push('digits');
            if (/[^A-Za-z0-9]/.test(v)) pool += 32; else notes.push('symbols');
            var dict = bad.some(function (w) { return v.toLowerCase().indexOf(w) >= 0; });
            var combos = Math.pow(pool || 1, v.length), secs = combos / 1e10 / 2, yrs = secs / 31557600;
            if (dict) yrs = Math.min(yrs, 0.0001);
            var t = yrs >= 1e6 ? 'over a million years' : yrs >= 1 ? Math.round(yrs).toLocaleString() + ' years' : secs >= 86400 ? Math.round(secs / 86400) + ' days' : secs >= 3600 ? Math.round(secs / 3600) + ' hours' : secs >= 1 ? Math.round(secs) + ' seconds' : 'instantly';
            var pct = Math.min(100, Math.log10(yrs * 31557600 + 1) / 14 * 100);
            meter.firstChild.style.width = pct + '%'; meter.firstChild.style.background = pct > 80 ? '#1dd1a1' : pct > 45 ? '#feca57' : '#ff6b81';
            out.innerHTML = 'Length ' + v.length + ' · character set ' + pool + ' → ' + pool + '<sup>' + v.length + '</sup> ≈ <b>' + combos.toExponential(1) + '</b> combinations<br>Cracking time at 10 billion guesses a second: <b>' + t + '</b>' + (dict ? '<br>🚩 Contains a common word — dictionary attacks guess these first!' : '') + (notes.length && v ? '<br>Add: ' + notes.join(', ') : '');
            m.foot.innerHTML = '';
            if (yrs >= 1e6 && !dict) { m.say('✅ Vault secured! Notice how much each extra character adds.', 'good'); m.foot.appendChild(btn('Lock the vault →', 'go', function () { resolve(true); })); } else m.fb.className = 'mg-fb';
          };
          setTimeout(function () { inp.focus(); }, 50);
        });
      },
      function (m) { return quiz(m, [
        { q: 'Which password is strongest?', a: ['Purple!Tractor7Cloud', 'Password123', 'Bob2009', 'qwertyuiop'], c: 0 },
        { q: 'What is two-factor authentication?', a: ['Needing two different types of proof, e.g. a password AND a code on your phone', 'Typing your password twice', 'Having two passwords', 'Two people logging in at once'], c: 0 },
        { q: 'Why should you not use the same password everywhere?', a: ['If one site is hacked, criminals can get into all your accounts', 'Websites do not allow it', 'It makes your computer slower', 'It uses more storage'], c: 0 },
        { q: 'A phone unlocks with your face. This is…', a: ['Biometric authentication', 'Encryption', 'A firewall', 'A CAPTCHA'], c: 0 }
      ], 3); }
    ]);
  };

  // ---- Malware ----
  G.malware = function () {
    return run('The Virus Ward', 'Malware', '#ff4dd2', [
      function (m) { return info(m, '<h3>Malware = malicious software</h3><p>Miss Curran’s ward is full of infected computers. Each patient has a different kind of malware. To diagnose them you need to know the symptoms.</p><p>Protect against malware with <b>anti-malware software</b> kept up to date, <b>software updates/patches</b>, a <b>firewall</b>, <b>backups</b>, not opening unknown attachments, and only downloading from trusted sources.</p>'); },
      function (m) { return match(m, 'Diagnose each patient.', [
        ['Virus', 'Attaches itself to a file and spreads when that file is run or shared'], ['Worm', 'Copies itself across a network on its own, without a host file'], ['Trojan', 'Pretends to be useful software but does harm once installed'],
        ['Ransomware', 'Encrypts your files and demands payment for the key'], ['Spyware', 'Secretly watches what you do and sends it to someone else'], ['Keylogger', 'Records every key you press to steal passwords'], ['Adware', 'Floods you with unwanted adverts']
      ]); },
      function (m) { return quiz(m, [
        { q: 'A hospital’s files are suddenly unreadable and a message demands Bitcoin. What is it?', a: ['Ransomware', 'Adware', 'A worm', 'Spyware'], c: 0 },
        { q: 'What is the BEST protection against losing everything to ransomware?', a: ['Regular backups kept separately', 'A faster CPU', 'A longer password', 'Turning off the monitor'], c: 0 },
        { q: 'Why should you install software updates?', a: ['They patch security holes that malware could use', 'They make the screen brighter', 'They delete your files', 'They are required by law'], c: 0 }
      ], 2); }
    ]);
  };

  // ---- Biometrics (Dr Hogg) ----
  G.biometrics = function () {
    return run('Something You Are', 'Biometrics', '#2ecc71', [
      function (m) { return info(m, '<h3>Biometrics = security from biology</h3><p>Dr Hogg’s doors check <b>something you are</b>: a physical feature (fingerprint, face, iris, voice, hand) or a behaviour (how you type). The scanner keeps a <b>template</b> - numbers measured from the feature - not a photo, and it should be <b>encrypted</b>.</p><p>Get it wrong one way and the right person is refused: a <b>false rejection</b>. Get it wrong the other way and the wrong person gets in: a <b>false acceptance</b>.</p>'); },
      function (m) { return match(m, 'Re-enrol each scanner: match it to what it measures.', [
        ['Fingerprint scanner', 'The ridges and patterns on a fingertip'], ['Iris scan', 'The pattern in the coloured ring of the eye'], ['Facial recognition', 'Distances between features such as the eyes, nose and mouth'],
        ['Voice recognition', 'The pitch and pattern of how someone speaks'], ['Hand geometry', 'The length and width of the fingers and palm'], ['Typing pattern', 'A behaviour: the rhythm of how someone types']
      ]); },
      function (m) { return quiz(m, [
        { q: 'Which is an advantage of biometrics over a password?', a: ['It can’t be forgotten or easily shared', 'It never makes a mistake', 'The scanners are always cheap', 'It needs no personal data'], c: 0 },
        { q: 'A pupil with a plaster on their finger is refused by the fingerprint scanner. What is this?', a: ['A false rejection', 'A false acceptance', 'A brute-force attack', 'Phishing'], c: 0 },
        { q: 'How should the school keep its fingerprint data?', a: ['As encrypted templates, with consent, under data protection law', 'As photos on a shared drive', 'On the notice board', 'It doesn’t need protecting'], c: 0 }
      ], 2); }
    ]);
  };

  // ---- Firewall ----
  G.firewall = function () {
    var rules = [
      ['Port 443 (HTTPS) from anywhere', 'allow'], ['Port 25 (email) to the mail server', 'allow'], ['Port 23 (Telnet – old remote login)', 'block'], ['Any traffic from NullSec’s IP 66.6.6.6', 'block'], ['Port 80 (HTTP web)', 'allow'], ['Port 3389 (remote desktop) from outside the city', 'block']
    ];
    var traffic = [
      ['Packet → port 443 from 81.2.69.160', 'allow'], ['Packet → port 23 from 203.0.113.9', 'block'], ['Packet → port 80 from 51.140.10.3', 'allow'], ['Packet → port 443 from 66.6.6.6', 'block'],
      ['Packet → port 25 (mail server) from 185.70.42.1', 'allow'], ['Packet → port 3389 from 198.51.100.7 (outside)', 'block'], ['Packet → port 80 from 66.6.6.6', 'block'], ['Packet → port 443 from 92.40.1.5', 'allow']
    ];
    return run('Hold the Firewall', 'Firewalls', '#ff4dd2', [
      function (m) { return info(m, '<h3>Firewalls</h3><p>A <b>firewall</b> (hardware or software) sits between a network and the internet and checks every packet against a set of <b>rules</b>. It blocks unauthorised traffic in or out — for example, traffic to dangerous <b>ports</b> or from known bad IP addresses.</p><p>NullSec is attacking the city firewall! Check each incoming packet against the rules. Note: a block rule for an IP address wins over an allow rule for a port.</p>'); },
      function (m) {
        return new Promise(function (resolve) {
          var list = shuffle(traffic), i = 0, hp = 3;
          function show() {
            m.clear();
            var rl = el('div', 'fw-rules'); rl.innerHTML = '<b>Firewall rules</b>' + rules.map(function (r) { return '<div class="fw-r ' + r[1] + '">' + (r[1] === 'allow' ? '✅ ALLOW ' : '⛔ BLOCK ') + esc(r[0]) + '</div>'; }).join('');
            var p = list[i];
            var pk = el('div', 'fw-pk', '📦 ' + esc(p[0]));
            var row = el('div', 'mg-opts two');
            [['✅ Allow', 'allow'], ['⛔ Block', 'block']].forEach(function (o) {
              row.appendChild(btn(o[0], 'opt', function () {
                if (o[1] === p[1]) { sfx('good'); i++; if (i >= list.length) resolve(true); else show(); }
                else { sfx('bad'); hp--; if (hp <= 0) { i = 0; hp = 3; list = shuffle(traffic); m.clear(); m.body.appendChild(el('div', 'mg-info', '<p>💥 Too many mistakes — NullSec got through. Reset the firewall and try again.</p>')); m.foot.appendChild(btn('Reset', 'go', show)); } else { m.say('❌ Wrong call! Firewall strength: ' + '🛡️'.repeat(hp), 'bad'); } }
              }));
            });
            m.body.append(el('div', 'mg-qn', 'Packet ' + (i + 1) + ' of ' + list.length + ' · Shield ' + '🛡️'.repeat(hp)), rl, pk, row);
          }
          show();
        });
      },
      function (m) { return quiz(m, [
        { q: 'What does a firewall do?', a: ['Checks traffic against rules and blocks anything not allowed', 'Removes viruses from files', 'Encrypts your hard disk', 'Speeds up the internet'], c: 0 },
        { q: 'What is penetration testing?', a: ['Paying ethical hackers to try to break in and report the weaknesses', 'Testing how strong a cable is', 'A type of virus', 'Testing monitors for dead pixels'], c: 0 },
        { q: 'A school gives pupils access only to their own folders. This is…', a: ['Setting user access levels', 'A firewall', 'Encryption', 'Phishing'], c: 0 }
      ], 2); }
    ]);
  };

  // ---- Caesar cipher & encryption ----
  G.caesar = function () {
    var plain = pick(['MEET AT THE ASSEMBLY HALL', 'THE BANDIT IS IN THE DINING HALL', 'HIDE THE KEY IN THE LIBRARY']), shift = ri(3, 9);
    var cipher = plain.replace(/[A-Z]/g, function (c) { return String.fromCharCode((c.charCodeAt(0) - 65 + shift) % 26 + 65); });
    return run('Crack NullSec’s Code', 'Encryption', '#ff4dd2', [
      function (m) { return info(m, '<h3>Encryption</h3><p><b>Encryption</b> scrambles data (plaintext) into <b>ciphertext</b> using an algorithm and a <b>key</b>, so anyone who intercepts it can’t understand it. Only someone with the right key can <b>decrypt</b> it.</p><ul><li><b>Symmetric</b> encryption uses the <b>same key</b> to encrypt and decrypt — fast, but the key must be shared safely.</li><li><b>Asymmetric</b> encryption uses a <b>public key</b> to encrypt and a matching <b>private key</b> to decrypt — used by HTTPS.</li></ul><p>The <b>Caesar cipher</b> is a very old symmetric cipher: every letter is shifted along the alphabet by the key. With only 25 possible keys it is easy to brute-force!</p>'); },
      function (m) {
        return new Promise(function (resolve) {
          m.clear();
          m.body.appendChild(el('div', 'mg-q', 'Mr Glass intercepted a NullSec message. Turn the wheel to find the key.'));
          m.body.appendChild(el('div', 'cz-c mono', esc(cipher)));
          var row = el('div', 'cz-row'), k = 0, out = el('div', 'cz-p mono');
          var dn = btn('◀', 'chip'), up = btn('▶', 'chip'), lab = el('span', 'cz-k');
          row.append(dn, lab, up);
          var alpha = el('div', 'cz-alpha mono');
          function upd() {
            lab.textContent = 'Key: ' + k;
            out.textContent = cipher.replace(/[A-Z]/g, function (c) { return String.fromCharCode((c.charCodeAt(0) - 65 - k + 26) % 26 + 65); });
            alpha.innerHTML = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(function (c) { return String.fromCharCode((c.charCodeAt(0) - 65 + k) % 26 + 65); }).join('');
            m.foot.innerHTML = '';
            if (k === shift) { m.say('✅ It reads as English! The key was ' + shift + '.', 'good'); m.foot.appendChild(btn('Report to Mr Glass →', 'go', function () { resolve(true); })); } else m.fb.className = 'mg-fb';
          }
          dn.onclick = function () { k = (k + 25) % 26; sfx('click'); upd(); }; up.onclick = function () { k = (k + 1) % 26; sfx('click'); upd(); };
          m.body.append(row, alpha, el('div', 'mg-hint', 'Decrypted:'), out); upd();
        });
      },
      function (m) { return quiz(m, [
        { q: 'Which type of encryption uses a public key and a private key?', a: ['Asymmetric', 'Symmetric', 'Caesar', 'Lossless'], c: 0 },
        { q: 'Why is the Caesar cipher NOT secure today?', a: ['There are only 25 keys, so a computer can try them all instantly', 'It uses binary', 'It needs the internet', 'It makes files bigger'], c: 0 },
        { q: 'A thief steals an encrypted laptop. What can they read without the key?', a: ['Nothing useful — the data is scrambled', 'Everything', 'Only the photos', 'Only the emails'], c: 0 }
      ], 2); }
    ]);
  };

  // ---- Law ----
  G.cma = function () {
    return run('The Trial of the Byte Bandit', 'Computer Misuse Act 1990', '#c8a2ff', [
      function (m) { return info(m, '<h3>Computer Misuse Act 1990</h3><p>This law makes hacking and spreading malware crimes. Three main offences:</p><ul><li><b>Section 1</b> — <b>unauthorised access</b> to computer material (e.g. logging in with someone else’s password just to look).</li><li><b>Section 2</b> — unauthorised access <b>with intent to commit or help commit further crimes</b> (e.g. hacking a bank to steal money).</li><li><b>Section 3</b> — unauthorised acts <b>with intent to impair</b> a computer: changing or deleting data, or <b>spreading malware</b>.</li></ul><p>The more serious the section, the bigger the possible punishment — up to prison.</p>'); },
      function (m) { return quiz(m, [
        { q: 'Exhibit A: The Bandit guessed the mayor’s password and read her emails, but changed nothing. Which offence?', a: ['Section 1 – unauthorised access', 'Section 2 – intent to commit further crimes', 'Section 3 – impairing a computer', 'No crime'], c: 0 },
        { q: 'Exhibit B: The Bandit broke into Byte Bank to transfer money to his own account.', a: ['Section 2 – access with intent to commit further crimes', 'Section 1 – unauthorised access only', 'Copyright, Designs and Patents Act', 'No crime'], c: 0 },
        { q: 'Exhibit C: The Bandit released the worm that infected ADA, the city AI.', a: ['Section 3 – impairing a computer / spreading malware', 'Section 1 – unauthorised access', 'Data Protection Act', 'No crime'], c: 0 },
        { q: 'Exhibit D: The Bandit used a friend’s login (without asking) to change his grades.', a: ['Section 3 – he changed data without authorisation', 'No crime – it was his friend', 'Section 1 only', 'Health and Safety regulations'], c: 0, why: 'Modifying data without permission impairs the computer’s data (section 3).' },
        { q: 'The city paid an ethical hacker, with written permission, to test its systems. Is this a crime?', a: ['No — they were authorised', 'Yes — section 1', 'Yes — section 3', 'Yes — copyright'], c: 0 }
      ], 4, 'Exhibit'); }
    ]);
  };
  G.dpa = function () {
    return run('The MegaMart Data Leak', 'Data Protection Act 2018 (UK GDPR)', '#c8a2ff', [
      function (m) { return info(m, '<h3>Data Protection Act 2018</h3><p>This law (the UK’s version of GDPR) controls how organisations use <b>personal data</b>. The <b>data subject</b> is the person the data is about; the <b>data controller</b> decides how it is used.</p><p>Personal data must be:</p><ol><li>used fairly, lawfully and transparently</li><li>used only for specified, explicit purposes</li><li>adequate, relevant and limited to only what is necessary</li><li>accurate and kept up to date</li><li>kept no longer than necessary</li><li>handled securely (protected against loss, theft or damage)</li></ol><p>Data subjects have rights, e.g. to <b>see the data held about them</b>, have it <b>corrected</b>, or <b>erased</b>.</p>'); },
      function (m) { return quiz(m, [
        { q: 'MegaMart left its customer database on an unprotected server and it was stolen. Which principle was broken?', a: ['Data must be handled securely', 'Data must be accurate', 'Data must be used for a specified purpose', 'None — it was an accident'], c: 0 },
        { q: 'MegaMart asks for your blood group to join its loyalty card scheme.', a: ['Data must be limited to only what is necessary', 'Data must be kept up to date', 'Data must be kept securely', 'This is fine'], c: 0 },
        { q: 'MegaMart sold loyalty-card email addresses to a gambling company without telling customers.', a: ['Data must be used fairly, lawfully, transparently and for its stated purpose', 'Data must be accurate', 'Data must be stored in the UK', 'This is fine'], c: 0 },
        { q: 'A customer wants to see all the data MegaMart holds about her. Can she?', a: ['Yes — she has a right of access (a subject access request)', 'No — it belongs to MegaMart', 'Only if she pays £1,000', 'Only the police can'], c: 0 },
        { q: 'MegaMart still keeps records of customers who left 20 years ago “just in case”.', a: ['Data must be kept no longer than necessary', 'Data must be accurate', 'Data must be adequate', 'This is fine'], c: 0 }
      ], 4, 'Case'); }
    ]);
  };
  G.copyright = function () {
    return run('Pirate Pete’s Market', 'Copyright, Designs and Patents Act 1988', '#c8a2ff', [
      function (m) { return info(m, '<h3>Copyright, Designs and Patents Act 1988</h3><p>This law protects the creators of original work — music, films, books, software, photos, designs — so others can’t copy, share or sell it without permission.</p><p>It is illegal to: copy or distribute software, music or films without permission, share pirated files online, or use someone’s photo or design as your own. You can use work with the owner’s permission, a <b>licence</b>, or where it is openly licensed (e.g. Creative Commons — follow its rules).</p><p><b>Software licences</b>: <b>proprietary</b> software (closed source, you buy a licence to use it) vs <b>open source</b> (source code is free to view, change and share).</p>'); },
      function (m) { return bins(m, 'Inspect Pete’s stall. Legal or illegal?', [
        { t: 'Selling copied DVDs of new films', bin: 'Illegal' }, { t: 'Installing one game licence on 30 PCs', bin: 'Illegal' }, { t: 'Uploading a whole album to a file-sharing site', bin: 'Illegal' }, { t: 'Putting a famous photo on his website as his own', bin: 'Illegal' },
        { t: 'Using a Creative Commons image and crediting the creator', bin: 'Legal' }, { t: 'Selling his own original paintings', bin: 'Legal' }, { t: 'Installing open-source software on all his PCs', bin: 'Legal' }, { t: 'Buying a site licence that covers 30 PCs', bin: 'Legal' }
      ], ['Legal', 'Illegal']); },
      function (m) { return quiz(m, [
        { q: 'What is open-source software?', a: ['Software whose source code anyone can view, change and share', 'Software that is always illegal', 'Software with no bugs', 'Software you must pay for each month'], c: 0 },
        { q: 'Which law covers a pupil copying a paid app and giving it to friends?', a: ['Copyright, Designs and Patents Act 1988', 'Computer Misuse Act 1990', 'Data Protection Act 2018', 'Display Screen Equipment Regulations'], c: 0 }
      ], 2); }
    ]);
  };
  G.health = function () {
    return run('Office Ouch!', 'Health & safety at a computer', '#c8a2ff', [
      function (m) { return info(m, '<h3>Health and Safety (Display Screen Equipment) Regulations 1992</h3><p>Employers must protect staff who use computers for long periods. They must:</p><ul><li>assess workstations for risks</li><li>provide adjustable chairs, screens that tilt and swivel, and suitable lighting</li><li>plan work so staff get regular <b>breaks</b> or changes of activity</li><li>pay for <b>eye tests</b> (and glasses if needed for screen work)</li><li>give health and safety training</li></ul><p>Common problems: <b>RSI</b> (repetitive strain injury) from typing, <b>back and neck pain</b> from bad posture, <b>eye strain</b> and headaches from screens.</p>'); },
      function (m) { return match(m, 'Office worker Owen has lots of aches. Match each problem to a fix.', [['Sore wrists from typing all day (RSI)', 'Wrist rest, ergonomic keyboard and regular breaks'], ['Back pain', 'Adjustable chair with back support and good posture'], ['Eye strain and headaches', 'Anti-glare screen, breaks and an eye test'], ['Glare from the window', 'Blinds and a screen that tilts and swivels'], ['Neck ache', 'Screen at eye level, directly in front']]); },
      function (m) { return quiz(m, [
        { q: 'Who must pay for an eye test for a regular screen user at work?', a: ['The employer', 'The employee', 'The government', 'Nobody'], c: 0 },
        { q: 'Which law covers this?', a: ['Health and Safety (Display Screen Equipment) Regulations 1992', 'Computer Misuse Act 1990', 'Data Protection Act 2018', 'Copyright, Designs and Patents Act 1988'], c: 0 }
      ], 2); }
    ]);
  };
  G.green = function () {
    return run('E-Waste Rescue', 'Environmental & ethical issues', '#c8a2ff', [
      function (m) { return info(m, '<h3>Technology and the planet</h3><p><b>E-waste</b> — old devices often end up in landfill or are shipped abroad, where toxic metals (lead, mercury) leak into soil and water. They also contain valuable metals that can be recovered by <b>recycling</b>.</p><p>Making devices uses <b>raw materials</b> and lots of energy; <b>data centres</b> use huge amounts of electricity. Positives: video calls reduce travel, smart systems save energy, paperless working.</p><p><b>Ethical issues</b> include the <b>digital divide</b> (people without access to technology or the internet), privacy and surveillance, and the effects of automation on jobs.</p>'); },
      function (m) { return bins(m, 'Mr Holland at the recycling centre wants to know: good or bad for the environment?', [
        { t: 'Recycling old phones to recover gold and copper', bin: 'Good' }, { t: 'Video meetings instead of flights', bin: 'Good' }, { t: 'Smart thermostats', bin: 'Good' }, { t: 'Donating a working old laptop', bin: 'Good' },
        { t: 'Throwing a laptop in the bin', bin: 'Bad' }, { t: 'Replacing your phone every year', bin: 'Bad' }, { t: 'Leaving computers on standby all night', bin: 'Bad' }, { t: 'Shipping e-waste abroad to be burned', bin: 'Bad' }
      ], ['Good', 'Bad']); },
      function (m) { return quiz(m, [
        { q: 'What is the digital divide?', a: ['The gap between people who have access to technology and the internet and those who do not', 'Splitting a hard disk into two', 'Dividing binary numbers', 'The gap between two monitors'], c: 0 },
        { q: 'Why is e-waste dangerous?', a: ['It contains toxic substances that can leak into the environment', 'It is radioactive', 'It attracts viruses', 'It is too heavy to move'], c: 0 }
      ], 2); }
    ]);
  };

  // ---- Unit 4: programming ----
  G.parsons = function () {
    var progs = [
      { p: 'Rebuild the <b>average of 5 numbers</b> algorithm:', lines: ['total ← 0', 'FOR count ← 1 TO 5', '    INPUT number', '    total ← total + number', 'NEXT count', 'average ← total / 5', 'OUTPUT average'] },
      { p: 'Rebuild the <b>password check</b> algorithm:', lines: ['attempts ← 0', 'REPEAT', '    INPUT guess', '    attempts ← attempts + 1', 'UNTIL guess = "Byte2026" OR attempts = 3', 'IF guess = "Byte2026" THEN', '    OUTPUT "Access granted"', 'ELSE', '    OUTPUT "Locked out"', 'ENDIF'] }
    ];
    return run('Algorithm Academy', 'Algorithms & pseudocode', '#54a0ff', [
      function (m) { return info(m, '<h3>Algorithms</h3><p>An <b>algorithm</b> is a step-by-step set of instructions to solve a problem. We design them with <b>pseudocode</b> (structured English) or <b>flowcharts</b> before coding.</p><p>All programs are built from three constructs:</p><ul><li><b>Sequence</b> — instructions run one after another, in order.</li><li><b>Selection</b> — a decision: IF… THEN… ELSE.</li><li><b>Iteration</b> — repeating: FOR loops (count-controlled) or WHILE / REPEAT UNTIL loops (condition-controlled).</li></ul><p>The Glitch scrambled the Academy’s algorithms. Put them back in order!</p>'); },
      function (m) { return order(m, progs[0].p, progs[0].lines, true); },
      function (m) { return order(m, progs[1].p, progs[1].lines, true); },
      function (m) { return match(m, 'Flowchart symbols', [['Oval (terminator)', 'Start or end of the algorithm'], ['Parallelogram', 'Input or output'], ['Rectangle', 'A process, e.g. a calculation'], ['Diamond', 'A decision with Yes/No branches'], ['Arrow', 'Shows the direction of flow']]); },
      function (m) { return quiz(m, [
        { q: 'Which construct is “IF score > 50 THEN OUTPUT \"Pass\"”?', a: ['Selection', 'Iteration', 'Sequence', 'Recursion'], c: 0 },
        { q: 'Which loop is best when you know exactly how many times to repeat?', a: ['A FOR loop (count-controlled)', 'A WHILE loop', 'An IF statement', 'A REPEAT UNTIL loop'], c: 0 },
        { q: 'What is decomposition?', a: ['Breaking a problem into smaller, more manageable parts', 'Deleting code', 'Making a program run faster', 'Converting to binary'], c: 0 },
        { q: 'What is abstraction?', a: ['Removing unnecessary detail to focus on what matters', 'Adding comments', 'Testing with extreme data', 'Using lots of variables'], c: 0 }
      ], 3); }
    ]);
  };
  G.trace = function () {
    var start = ri(1, 3), step = ri(2, 4);
    var rows = []; var x = start, total = 0;
    for (var i = 1; i <= 4; i++) { total = total + x; rows.push([i, x, total]); x = x + step; }
    var code = 'x ← ' + start + '\ntotal ← 0\nFOR i ← 1 TO 4\n    total ← total + x\n    x ← x + ' + step + '\nNEXT i\nOUTPUT total';
    return run('Trace the Bug', 'Trace tables', '#54a0ff', [
      function (m) { return info(m, '<h3>Trace tables</h3><p>A <b>trace table</b> lets you “dry run” an algorithm by hand. You write down the value of each <b>variable</b> every time it changes. It is a brilliant way to find <b>logic errors</b> — where the program runs but gives the wrong answer.</p><p>(A <b>syntax error</b> breaks the rules of the language so the code won’t run at all.)</p>'); },
      function (m) {
        return new Promise(function (resolve) {
          m.clear();
          m.body.appendChild(el('div', 'mg-q', 'Complete the trace table. Fill in the values of <b>x</b> and <b>total</b> at the moment <b>total</b> is updated on each loop.'));
          var wrap = el('div', 'tr-wrap'); wrap.appendChild(el('pre', 'code', esc(code)));
          var t = el('table', 'tr-tab'); t.innerHTML = '<tr><th>i</th><th>x</th><th>total</th></tr>';
          var ins = [];
          rows.forEach(function (r) { var tr = el('tr'); tr.appendChild(el('td', '', r[0])); [1, 2].forEach(function (k) { var td = el('td'); var inp = el('input', 'mg-in tiny'); inp.addEventListener('keydown', function (e) { e.stopPropagation(); }); td.appendChild(inp); tr.appendChild(td); ins.push([inp, r[k]]); }); t.appendChild(tr); });
          wrap.appendChild(t); m.body.appendChild(wrap);
          var outq = el('div', 'mg-q', 'What is OUTPUT at the end?'); var outIn = el('input', 'mg-in small'); outIn.addEventListener('keydown', function (e) { e.stopPropagation(); });
          m.body.append(outq, outIn);
          m.foot.appendChild(btn('Check table', 'go', function () {
            var bad = 0; ins.forEach(function (p) { var ok = +p[0].value === p[1] && p[0].value !== ''; p[0].classList.toggle('ok', ok); p[0].classList.toggle('no', !ok); if (!ok) bad++; });
            var okOut = +outIn.value === total; outIn.classList.toggle('ok', okOut); outIn.classList.toggle('no', !okOut);
            if (!bad && okOut) { sfx('good'); resolve(true); } else { sfx('bad'); m.say('❌ ' + (bad + (okOut ? 0 : 1)) + ' box(es) wrong — they’re outlined in red. Remember x changes <i>after</i> total each loop.', 'bad'); }
          }));
        });
      },
      function (m) { return quiz(m, [
        { q: 'A program to add up 10 numbers runs but outputs the wrong total. What kind of error?', a: ['Logic error', 'Syntax error', 'Hardware error', 'Runtime crash'], c: 0 },
        { q: 'PRNT "Hello" won’t run. What kind of error?', a: ['Syntax error', 'Logic error', 'Boundary error', 'Overflow'], c: 0 },
        { q: 'What is a variable?', a: ['A named memory location whose value can change while the program runs', 'A value that never changes', 'A type of loop', 'An error message'], c: 0 }
      ], 2); }
    ]);
  };
  G.testdata = function () {
    return run('The Test Lab', 'Testing & validation', '#54a0ff', [
      function (m) { return info(m, '<h3>Testing with the right data</h3><p>Mr Sloane’s program accepts a cadet’s <b>age</b> as a whole number from <b>11 to 18</b>. To test it properly, use:</p><ul><li><b>Normal</b> data — sensible values inside the range that should be accepted (e.g. 14).</li><li><b>Boundary</b> (extreme) data — values at the very edges of the range (11 and 18), and just outside (10 and 19).</li><li><b>Erroneous</b> data — data of the wrong type or obviously invalid that should be rejected (e.g. “twelve”, -5, 3.7).</li></ul><p><b>Validation</b> checks that data is sensible before it is accepted. It can’t check it is <i>correct</i> — that’s <b>verification</b> (e.g. double entry of a password).</p>'); },
      function (m) { return bins(m, 'Age must be a whole number 11–18. Classify the test data.', [
        { t: '14', bin: 'Normal' }, { t: '16', bin: 'Normal' }, { t: '12', bin: 'Normal' },
        { t: '11', bin: 'Boundary', why: 'The edges of the range count as boundary data.' }, { t: '18', bin: 'Boundary' },
        { t: 'twelve', bin: 'Erroneous' }, { t: '-3', bin: 'Erroneous' }, { t: '(left blank)', bin: 'Erroneous' }, { t: '15.5', bin: 'Erroneous' }
      ], ['Normal', 'Boundary', 'Erroneous']); },
      function (m) { return match(m, 'Match the validation check.', [['Range check', 'Value must lie between a lower and upper limit'], ['Presence check', 'A field must not be left empty'], ['Length check', 'Data must have a set number of characters, e.g. a 4-digit PIN'], ['Type check', 'Data must be the right data type, e.g. a number'], ['Format check', 'Data must follow a pattern, e.g. a postcode like BT74 6AB']]); }
    ]);
  };
  G.sorting = function () {
    return run('The Sorting Yard', 'Searching & sorting', '#54a0ff', [
      function (m) { return info(m, '<h3>Bubble sort</h3><p>Bubble sort goes through a list comparing <b>pairs of neighbours</b>. If they are in the wrong order it <b>swaps</b> them. After each <b>pass</b>, the biggest unsorted value has “bubbled” to the end. It repeats passes until a whole pass makes no swaps.</p><p>It is simple, but slow for big lists.</p>'); },
      function (m) {
        return new Promise(function (resolve) {
          var arr = shuffle([2, 5, 7, 9, 3, 6]); while (arr.join() === '2,3,5,6,7,9') arr = shuffle(arr);
          var i = 0, swapped = false, passes = 1, end = arr.length - 1, mistakes = 0;
          function render(msg) {
            m.clear();
            m.body.appendChild(el('div', 'mg-q', 'Sort the crates smallest → biggest with bubble sort. Pass ' + passes + '. Compare the two highlighted crates: swap them or leave them?'));
            var row = el('div', 'bars');
            arr.forEach(function (v, k) { var b = el('div', 'bar' + (k === i || k === i + 1 ? ' cmp' : '') + (k > end ? ' done' : ''), '<span>' + v + '</span>'); b.style.height = (20 + v * 14) + 'px'; row.appendChild(b); });
            m.body.appendChild(row);
            var opts = el('div', 'mg-opts two');
            opts.append(btn('🔁 Swap', 'opt', function () { decide(true); }), btn('➡️ Leave', 'opt', function () { decide(false); }));
            m.body.appendChild(opts);
            if (msg) m.say(msg[0], msg[1]);
          }
          function decide(sw) {
            var need = arr[i] > arr[i + 1];
            if (sw !== need) { mistakes++; sfx('bad'); render(['❌ ' + (need ? arr[i] + ' is bigger than ' + arr[i + 1] + ', so they need swapping.' : arr[i] + ' is already smaller than ' + arr[i + 1] + ' — leave them.'), 'bad']); return; }
            sfx('click');
            if (need) { var t = arr[i]; arr[i] = arr[i + 1]; arr[i + 1] = t; swapped = true; }
            i++;
            if (i >= end) {
              if (!swapped) { sfx('good'); m.clear(); m.body.appendChild(el('div', 'mg-info', '<h3>Sorted in ' + passes + ' passes!</h3><p>The last pass made no swaps, so bubble sort knows it is finished.</p><div class="bars">' + arr.map(function (v) { return '<div class="bar done" style="height:' + (20 + v * 14) + 'px"><span>' + v + '</span></div>'; }).join('') + '</div>')); m.foot.appendChild(btn('Next →', 'go', function () { resolve(true); })); return; }
              passes++; i = 0; end--; swapped = false; if (end < 1) end = 1;
              render(['End of pass — the biggest value is now in place. Next pass!', 'info']); return;
            }
            render();
          }
          render();
        });
      },
      function (m) { return info(m, '<h3>Searching</h3><p><b>Linear search</b> checks every item in turn from the start. It works on any list but can be slow.</p><p><b>Binary search</b> only works on a <b>sorted</b> list. Check the <b>middle</b> item: if it’s too high, throw away the top half; if too low, throw away the bottom half. Repeat. Each guess halves the list, so it is very fast — 1,000 items take at most 10 checks.</p>'); },
      function (m) {
        return new Promise(function (resolve) {
          var list = []; for (var k = 0; k < 15; k++) list.push(3 + k * 4 + (k % 3));
          var target = pick(list), lo = 0, hi = list.length - 1, steps = 0;
          function render(msg) {
            m.clear();
            m.body.appendChild(el('div', 'mg-q', 'Binary search: find crate <b>' + target + '</b>. Click the <b>middle</b> crate of the highlighted range each time.'));
            var row = el('div', 'bs-row');
            list.forEach(function (v, k) { var b = btn(String(v), 'bs' + (k < lo || k > hi ? ' out' : ''), function () { if (k < lo || k > hi) return; guess(k); }); row.appendChild(b); });
            m.body.appendChild(row);
            if (msg) m.say(msg[0], msg[1]);
          }
          function guess(k) {
            var mid = Math.floor((lo + hi) / 2), midHi = Math.ceil((lo + hi) / 2);
            if (k !== mid && k !== midHi) { sfx('bad'); render(['❌ That isn’t the middle of the range. The middle is at position ' + (mid + 1) + ' (value ' + list[mid] + ').', 'bad']); return; }
            steps++; sfx('click');
            if (list[k] === target) { sfx('good'); m.clear(); m.body.appendChild(el('div', 'mg-info', '<h3>Found ' + target + ' in ' + steps + ' checks!</h3><p>A linear search might have needed up to 15.</p>')); m.foot.appendChild(btn('Next →', 'go', function () { resolve(true); })); return; }
            if (list[k] < target) { lo = k + 1; render([list[k] + ' is too low — discard it and everything to its left.', 'info']); }
            else { hi = k - 1; render([list[k] + ' is too high — discard it and everything to its right.', 'info']); }
          }
          render();
        });
      }
    ]);
  };
  G.types = function () {
    return run('Data Types Dojo', 'Data types & operators', '#54a0ff', [
      function (m) { return info(m, '<h3>Data types</h3><ul><li><b>Integer</b> — a whole number: 42, -7</li><li><b>Real / float</b> — a number with a decimal point: 3.14, 9.99</li><li><b>Character</b> — a single letter, digit or symbol: \'A\', \'#\'</li><li><b>String</b> — a sequence of characters: "Byte City"</li><li><b>Boolean</b> — only TRUE or FALSE</li></ul><p>Phone numbers are stored as <b>strings</b>: you don’t do maths with them, and they can start with 0.</p><p>Operators: arithmetic <span class="mono">+ − * / MOD DIV</span>, comparison <span class="mono">= ≠ &lt; &gt; ≤ ≥</span>, logical <span class="mono">AND OR NOT</span>.</p>'); },
      function (m) { return bins(m, 'Which data type is best for each value?', [
        { t: 'Number of lives: 3', bin: 'Integer' }, { t: 'Year group: 11', bin: 'Integer' }, { t: 'Price: 4.99', bin: 'Real' }, { t: 'Height in metres: 1.62', bin: 'Real' },
        { t: 'Grade: \'A\'', bin: 'Char' }, { t: 'Cadet name: "Ada"', bin: 'String' }, { t: 'Phone: "07700 900123"', bin: 'String', why: 'Phone numbers start with 0 and aren’t used for maths.' },
        { t: 'Logged in? TRUE', bin: 'Boolean' }, { t: 'Has paid: FALSE', bin: 'Boolean' }
      ], ['Integer', 'Real', 'Char', 'String', 'Boolean']); },
      function (m) { return quiz(m, [
        { q: 'What is 17 MOD 5?', a: ['2', '3', '3.4', '12'], c: 0, why: 'MOD gives the remainder: 17 = 3 × 5 + 2.' },
        { q: 'What is 17 DIV 5?', a: ['3', '2', '3.4', '85'], c: 0, why: 'DIV gives the whole-number part of the division.' },
        { q: 'age ← 15. Is (age ≥ 11) AND (age ≤ 18) true or false?', a: ['TRUE', 'FALSE'], c: 0 },
        { q: 'What is an array?', a: ['A data structure holding many values of the same type under one name, accessed by index', 'A single Boolean', 'A loop', 'A type of error'], c: 0 }
      ], 3); }
    ]);
  };

  // ---- Boss battle ----
  G.boss = function (opts) {
    var bank = shuffle(BC.qbankNow ? BC.qbankNow() : BC.QBANK).slice(0, 24);
    return new Promise(function (resolve) {
      var m = Modal('The Glitch', 'Final battle — every topic', '#ff3b3b');
      m.onAbort = function () { resolve(false); };
      // (every school network node the malware has infected powers THE GLITCH: one more hit of shield each, up to six)
      var inf = Math.min(6, (window.BC && BC.Combat && BC.Combat.infected) ? BC.Combat.infected() : 0), full = 10 + inf, glitch = full, hp = 3, i = 0;
      function render() {
        m.clear();
        if (i >= bank.length) { bank = shuffle(BC.qbankNow ? BC.qbankNow() : BC.QBANK); i = 0; }
        var q = bank[i];
        var hud = el('div', 'boss-hud', '<div>👾 THE GLITCH' + (inf ? ' <small>(+' + inf + ' from infected nodes)</small>' : '') + ' <div class="boss-bar"><i style="width:' + (glitch / full * 100) + '%"></i></div></div><div>You: ' + '❤️'.repeat(hp) + '🖤'.repeat(3 - hp) + '</div>');
        var face = el('div', 'boss-face' + (glitch < 4 ? ' weak' : ''), glitch < 4 ? 'ERR0R... ' + 'ᴬᴰᴬ'.slice(0, 3) + '?' : 'YOU CANNOT PATCH ME, CADET');
        m.body.append(hud, face, el('div', 'mg-q', q.q));
        var opts = el('div', 'mg-opts'), order = shuffle(q.a.map(function (_, k) { return k; }));
        order.forEach(function (k) {
          opts.appendChild(btn(esc(q.a[k]), 'opt', function () {
            Array.prototype.forEach.call(opts.children, function (o) { o.disabled = true; });
            if (k === q.c) { glitch--; sfx('hit'); m.say('⚡ Patch fired! ' + (q.why || ''), 'good'); }
            else { hp--; sfx('bad'); m.say('💥 The Glitch strikes! The answer was: <b>' + esc(q.a[q.c]) + '</b>. ' + (q.why || ''), 'bad'); }
            i++;
            m.foot.appendChild(btn(glitch <= 0 ? 'Finish it!' : hp <= 0 ? '…' : 'Next →', 'go', function () {
              if (glitch <= 0) { sfx('win'); m.destroy(); resolve(true); }
              else if (hp <= 0) { m.clear(); m.body.appendChild(el('div', 'mg-info', '<div class="mg-big">💥</div><h3>Knocked out!</h3><p>PIXEL rebooted you. The Glitch is weakened — try again.</p>')); m.foot.appendChild(btn('Fight again', 'go', function () { hp = 3; glitch = Math.min(10, glitch + 3); render(); })); }
              else render();
            }));
          }));
        });
        m.body.appendChild(opts);
      }
      render();
    });
  };

  // ---- one-off question (citizens) / kiosk ----
  G.single = function (q) { return run('Quick question', '', '#5b8cff', [function (m) { return quiz(m, [q], 1); }]); };
  G.kiosk = function () { var qs = shuffle(BC.qbankNow ? BC.qbankNow() : BC.QBANK).slice(0, 5); return run('Daily Data Kiosk', 'Five quick questions', '#5b8cff', [function (m) { return quiz(m, qs, 4); }]); };

  BC.Games = G;
  BC.UI = { el: el, esc: esc, shuffle: shuffle, pick: pick, btn: btn, Modal: Modal, fmt: fmt, pad: pad };
  BC.Kit = { draggable: draggable, el: el, esc: esc, shuffle: shuffle, pick: pick, ri: ri, btn: btn, Modal: Modal, fmt: fmt, pad: pad, sfx: sfx, info: info, quiz: quiz, order: order, bins: bins, match: match, ask: ask, run: run, waitBtn: waitBtn };
})();
