/* Byte City — ICT Stations, part 2: action and puzzle activities. */
(function () {
  'use strict';
  var K = BC.Kit, A = BC.Arcade, el = K.el, esc = K.esc, btn = K.btn, shuffle = K.shuffle, pick = K.pick, ri = K.ri, sfx = K.sfx, arcade = A._arcade, blitz = A._blitz, score = A._score;

  // ======================================================================
  // Firewall Defender — real-time: click bad packets before they reach the server
  A.firewallDefender = function () {
    var RULES = [['Port 23 (Telnet)', function (p) { return p.port === 23; }], ['Port 3389 from outside', function (p) { return p.port === 3389 && p.outside; }], ['Anything from 66.6.6.6 (NullSec)', function (p) { return p.ip === '66.6.6.6'; }], ['Port 445 file sharing from outside', function (p) { return p.port === 445 && p.outside; }]];
    return arcade({ title: 'Firewall Defender', sub: 'Firewalls · real-time', accent: '#ff793f', pass: 200,
      intro: '<h3>Defend the server! 🛡️</h3><p>Packets race along the cables towards the city server. A <b>firewall</b> checks each one against its <b>rules</b>.</p><p><b>Click a packet to block it</b> if it breaks a rule. Let the safe ones through — blocking good traffic annoys users and costs points.</p><p>Block rules:</p><ul>' + RULES.map(function (r) { return '<li>' + esc(r[0]) + '</li>'; }).join('') + '</ul>' },
      function (m) {
        return new Promise(function (resolve) {
          m.clear(); var pts = 0, hp = 5, done = false, packets = [], spawnT = 0, last = performance.now(), elapsed = 0;
          var hud = el('div', 'fd-hud'), field = el('div', 'fd-field'), rules = el('div', 'fd-rules', '<b>BLOCK:</b> ' + RULES.map(function (r) { return '<span>' + esc(r[0]) + '</span>'; }).join(''));
          for (var l = 0; l < 3; l++) field.appendChild(el('div', 'fd-lane', ''));
          field.appendChild(el('div', 'fd-server', '🖥️<small>SERVER</small>'));
          m.body.append(hud, rules, field);
          function upd() { hud.innerHTML = '⭐ ' + pts + ' &nbsp; Server health ' + '❤️'.repeat(Math.max(0, hp)) + '🖤'.repeat(Math.max(0, 5 - hp)); }
          function spawn() {
            var bad = Math.random() < 0.45, p;
            if (bad) { var k = ri(0, 3); p = [{ port: 23, ip: ri(20, 200) + '.' + ri(0, 255) + '.0.' + ri(2, 250), outside: true }, { port: 3389, ip: '203.0.113.' + ri(2, 250), outside: true }, { port: pick([80, 443]), ip: '66.6.6.6', outside: true }, { port: 445, ip: '198.51.100.' + ri(2, 250), outside: true }][k]; }
            else p = pick([{ port: 443, ip: '81.2.' + ri(1, 250) + '.' + ri(1, 250), outside: true }, { port: 80, ip: '51.140.' + ri(1, 250) + '.' + ri(1, 9), outside: true }, { port: 3389, ip: '10.0.0.' + ri(2, 60), outside: false }, { port: 25, ip: '185.70.42.' + ri(1, 9), outside: true }, { port: 445, ip: '10.0.1.' + ri(2, 60), outside: false }]);
            p.bad = RULES.some(function (r) { return r[1](p); }); p.x = 0; p.lane = ri(0, 2); p.speed = 9 + elapsed * 0.35 + Math.random() * 4;
            p.el = el('button', 'fd-pk', '📦 <b>:' + p.port + '</b><small>' + p.ip + (p.outside ? '' : ' (inside)') + '</small>');
            p.el.style.top = (p.lane * 33.3 + 6) + '%';
            p.el.onclick = function () {
              if (p.gone) return; p.gone = true; p.el.classList.add(p.bad ? 'zap' : 'oops');
              if (p.bad) { pts += 20; sfx('hit'); } else { pts = Math.max(0, pts - 15); sfx('bad'); m.say('❌ That packet was allowed (port ' + p.port + ' from ' + p.ip + ').', 'bad'); }
              setTimeout(function () { p.el.remove(); }, 300); upd();
            };
            field.appendChild(p.el); packets.push(p);
          }
          (function loop(now) {
            if (done || m.aborted) return;
            var dt = Math.min(0.05, (now - last) / 1000); last = now; elapsed += dt; spawnT -= dt;
            if (spawnT <= 0) { spawn(); spawnT = Math.max(0.55, 1.5 - elapsed * 0.02); }
            packets.forEach(function (p) {
              if (p.gone) return; p.x += p.speed * dt; p.el.style.left = p.x + '%';
              if (p.x > 84) { p.gone = true; p.el.remove(); if (p.bad) { hp--; sfx('bad'); m.say('💥 A bad packet got through: port ' + p.port + ' from ' + p.ip, 'bad'); if (hp <= 0) { done = true; resolve(pts); } } else { pts += 5; } upd(); }
            });
            packets = packets.filter(function (p) { return !p.gone || p.el.parentNode; });
            requestAnimationFrame(loop);
          })(last);
          m.timer(60, function () { if (!done) { done = true; resolve(pts + hp * 10); } });
          upd();
        });
      });
  };

  // Virus Hunter — files get infected and spread; quarantine them fast
  A.virusHunter = function () {
    var names = ['essay.docx', 'photo.jpg', 'song.mp3', 'budget.xlsx', 'notes.txt', 'game.exe', 'slides.pptx', 'clip.mp4', 'map.png', 'report.pdf', 'code.py', 'site.html', 'data.csv', 'logo.svg', 'backup.zip', 'diary.txt'];
    return arcade({ title: 'Virus Hunter', sub: 'Malware · real-time', accent: '#ff4dd2', pass: 150,
      intro: '<h3>Stop the spread! 🦠</h3><p>A <b>virus</b> attaches itself to files and spreads to others. Watch the file system — infected files turn red and their size and name change (<span class="mono">.exe</span> added, size jumps).</p><p><b>Click infected files to quarantine them</b> before they infect their neighbours. Don’t quarantine clean files!</p><p>Lesson: anti-malware software scans files for these signs (signatures) and quarantines them automatically.</p>' },
      function (m) {
        return new Promise(function (resolve) {
          m.clear(); var pts = 0, done = false, files = shuffle(names).map(function (n) { return { n: n, inf: 0, size: ri(12, 900) }; }), grid = el('div', 'vh-grid'), hud = el('div', 'fd-hud');
          m.body.append(hud, grid);
          function render() {
            grid.innerHTML = '';
            files.forEach(function (f, i) {
              var b = btn('<i>' + (f.inf ? '☣️' : f.q ? '🔒' : '📄') + '</i><b>' + esc(f.inf ? f.n + '.exe' : f.n) + '</b><small>' + (f.inf ? f.size * 3 : f.size) + ' KB</small>', 'vh-f' + (f.inf ? ' inf' + Math.min(3, f.inf) : '') + (f.q ? ' q' : ''), function () {
                if (f.q) return;
                if (f.inf) { f.inf = 0; f.q = true; pts += 15; sfx('hit'); setTimeout(function () { f.q = false; render(); }, 1500); }
                else { pts = Math.max(0, pts - 10); sfx('bad'); m.say('❌ ' + esc(f.n) + ' was clean.', 'bad'); }
                render();
              });
              grid.appendChild(b);
            });
            var n = files.filter(function (f) { return f.inf; }).length;
            hud.innerHTML = '⭐ ' + pts + ' &nbsp; Infected files: <b>' + n + '</b> / 16';
            if (n >= 10 && !done) { done = true; m.say('💥 The virus took over the system!', 'bad'); setTimeout(function () { resolve(pts); }, 900); }
          }
          var tick = setInterval(function () {
            if (done || m.aborted) { clearInterval(tick); return; }
            files.forEach(function (f, i) { if (f.inf) { f.inf++; if (f.inf > 2 && Math.random() < 0.45) { var nb = [i - 1, i + 1, i - 4, i + 4].filter(function (j) { return j >= 0 && j < 16 && !files[j].q; }); var t = files[pick(nb)]; if (t && !t.inf) t.inf = 1; } } });
            var clean = files.filter(function (f) { return !f.inf && !f.q; }); if (clean.length && Math.random() < 0.7) pick(clean).inf = 1;
            render();
          }, 1100);
          m.timer(45, function () { done = true; clearInterval(tick); resolve(pts + files.filter(function (f) { return !f.inf; }).length * 5); });
          render();
        });
      });
  };

  // Cable Connect — rotate the network tiles so every computer links to the router
  A.pipeNetwork = function () {
    var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // N E S W as bits 1 2 4 8
    function rot(mask, r) { for (var k = 0; k < r; k++) mask = ((mask << 1) | (mask >> 3)) & 15; return mask; }
    function level(W, H) {
      var conn = [], seen = [], stack = [[0, Math.floor(H / 2)]], leaves;
      for (var i = 0; i < W * H; i++) { conn.push(0); seen.push(false); }
      seen[stack[0][1] * W] = true;
      while (stack.length) {
        var cur = stack[stack.length - 1], opts = [];
        DIRS.forEach(function (d, k) { var nx = cur[0] + d[0], ny = cur[1] + d[1]; if (nx >= 0 && ny >= 0 && nx < W && ny < H && !seen[ny * W + nx]) opts.push([nx, ny, k]); });
        if (!opts.length || (stack.length > 4 && Math.random() < 0.18)) { stack.pop(); continue; }
        var o = pick(opts); conn[cur[1] * W + cur[0]] |= 1 << o[2]; conn[o[1] * W + o[0]] |= 1 << ((o[2] + 2) % 4); seen[o[1] * W + o[0]] = true; stack.push([o[0], o[1]]);
      }
      leaves = conn.map(function (c, i) { return c && [1, 2, 4, 8].indexOf(c) >= 0 && i !== Math.floor(H / 2) * W; });
      var r = conn.map(function () { return ri(0, 3); });
      return { W: W, H: H, conn: conn, rot: r, leaves: leaves, src: Math.floor(H / 2) * W };
    }
    return arcade({ title: 'Cable Connect', sub: 'Networks · puzzle', accent: '#1dd1a1', pass: 120,
      intro: '<h3>Wire up the LAN 🔌</h3><p>The school network is in pieces! <b>Click cable tiles to rotate them</b> until every computer 💻 is connected back to the <b>router</b> 📡.</p><p>In a real LAN, devices connect through <b>switches</b> to a <b>router</b>, which connects the network to the internet. A break anywhere on a cable cuts off everything beyond it — just like here.</p>' },
      function (m) {
        return new Promise(function (resolve) {
          var lv = 0, pts = 0, sizes = [[4, 4], [5, 5], [6, 5]];
          function play() {
            if (lv >= sizes.length) return resolve(pts);
            var L = level(sizes[lv][0], sizes[lv][1]), moves = 0;
            m.clear(); score(m, pts, 'network ' + (lv + 1) + ' of 3');
            var g = el('div', 'pn-grid'); g.style.gridTemplateColumns = 'repeat(' + L.W + ', 1fr)';
            m.body.append(el('div', 'mg-q', 'Rotate the tiles to connect every 💻 to the 📡 router.'), g);
            function lit() {
              var on = {}, q = [L.src]; on[L.src] = true;
              while (q.length) { var i = q.shift(), x = i % L.W, y = Math.floor(i / L.W), c = rot(L.conn[i], L.rot[i]); DIRS.forEach(function (d, k) { if (!(c & (1 << k))) return; var nx = x + d[0], ny = y + d[1]; if (nx < 0 || ny < 0 || nx >= L.W || ny >= L.H) return; var j = ny * L.W + nx; if (on[j]) return; if (rot(L.conn[j], L.rot[j]) & (1 << ((k + 2) % 4))) { on[j] = true; q.push(j); } }); }
              return on;
            }
            function draw() {
              var on = lit(); g.innerHTML = '';
              L.conn.forEach(function (c, i) {
                var t = el('button', 'pn-t' + (on[i] ? ' on' : '')), mask = rot(c, L.rot[i]);
                var svg = '<svg viewBox="0 0 40 40">' + [[20, 0, 20, 20], [40, 20, 20, 20], [20, 40, 20, 20], [0, 20, 20, 20]].map(function (s, k) { return mask & (1 << k) ? '<line x1="' + s[0] + '" y1="' + s[1] + '" x2="' + s[2] + '" y2="' + s[3] + '"/>' : ''; }).join('') + '<circle cx="20" cy="20" r="4"/></svg>';
                t.innerHTML = svg + (i === L.src ? '<i>📡</i>' : L.leaves[i] ? '<i>💻</i>' : '');
                if (c) t.onclick = function () { L.rot[i] = (L.rot[i] + 1) % 4; moves++; sfx('click'); draw(); };
                g.appendChild(t);
              });
              var all = L.leaves.every(function (lf, i) { return !lf || on[i]; });
              if (all) { sfx('win'); var p = Math.max(20, 70 - Math.max(0, moves - L.W * 2) * 2); pts += p; m.say('✅ Network online! +' + p, 'good'); m.foot.innerHTML = ''; m.foot.appendChild(btn(lv < 2 ? 'Next network →' : 'Finish', 'go', function () { lv++; play(); })); g.classList.add('done'); }
            }
            draw();
          }
          play();
        });
      });
  };

  // Pack the USB — knapsack puzzle with storage units
  A.storagePacker = function () {
    var sets = [
      { cap: 4000, unit: '4 GB USB stick', files: [['Coursework video', 2500, 9], ['Holiday photos', 1200, 6], ['Revision notes', 8, 8], ['Music album', 150, 3], ['Game installer', 1800, 4], ['Presentation', 45, 7], ['Phone backup', 900, 5], ['E-book collection', 300, 3]] },
      { cap: 700, unit: '700 MB CD', files: [['Album (lossless)', 520, 6], ['Album (MP3)', 90, 5], ['Podcast series', 300, 4], ['Audiobook', 260, 5], ['School play recording', 450, 8], ['Ringtones', 12, 1]] }
    ];
    function fmt(mb) { return mb >= 1000 ? (mb / 1000) + ' GB' : mb + ' MB'; }
    function best(s) { var b = 0, n = s.files.length; for (var mask = 0; mask < (1 << n); mask++) { var sz = 0, v = 0; for (var i = 0; i < n; i++) if (mask & (1 << i)) { sz += s.files[i][1]; v += s.files[i][2]; } if (sz <= s.cap && v > b) b = v; } return b; }
    return arcade({ title: 'Pack the Drive', sub: 'Storage capacity · puzzle', accent: '#feca57', pass: 140,
      intro: '<h3>Fit the most important files 💾</h3><p>Storage is measured in <b>bytes</b>: 1 KB ≈ 1,000 bytes, 1 MB ≈ 1,000 KB, 1 GB ≈ 1,000 MB, 1 TB ≈ 1,000 GB.</p><p><b>Drag files onto the drive</b> (or click them). Each has an importance score ⭐. Get the most stars without going over capacity! Watch the units — GB and MB are very different.</p>' },
      function (m) {
        return new Promise(function (resolve) {
          var si = 0, pts = 0;
          function play() {
            if (si >= sets.length) return resolve(pts);
            var s = sets[si], inn = {}, opt = best(s);
            function render() {
              m.clear(); score(m, pts, 'drive ' + (si + 1) + ' of 2');
              var used = 0, stars = 0; s.files.forEach(function (f, i) { if (inn[i]) { used += f[1]; stars += f[2]; } });
              var over = used > s.cap;
              var drive = el('div', 'sp-drive' + (over ? ' over' : '')); drive.dataset.drop = 'drive';
              drive.innerHTML = '<div class="sp-h">💾 ' + s.unit + '</div><div class="sp-bar"><i style="width:' + Math.min(100, used / s.cap * 100) + '%"></i></div><div class="sp-u">' + fmt(used) + ' of ' + fmt(s.cap) + ' used · ⭐ ' + stars + '</div>';
              var pool = el('div', 'sp-pool'); pool.dataset.drop = 'pool';
              s.files.forEach(function (f, i) {
                var c = el('button', 'sp-f' + (inn[i] ? ' in' : ''), '<b>' + esc(f[0]) + '</b><span>' + fmt(f[1]) + ' · ' + '⭐'.repeat(Math.min(5, Math.ceil(f[2] / 2))) + ' ' + f[2] + '</span>');
                c.onclick = function () { inn[i] = !inn[i]; sfx('click'); render(); };
                K.draggable(c, function (t) { inn[i] = t.dataset.drop === 'drive'; sfx('click'); render(); });
                (inn[i] ? drive : pool).appendChild(c);
              });
              m.body.append(el('div', 'mg-q', 'Pack the ' + s.unit + '. Best possible score: ⭐ ' + opt), el('div', 'sp-wrap'));
              m.body.lastChild.append(pool, drive);
              if (over) m.say('⚠️ Too big! ' + fmt(used) + ' won’t fit on a ' + fmt(s.cap) + ' drive.', 'bad'); else m.fb.className = 'mg-fb';
              m.foot.appendChild(btn('Save to drive ✓', 'go', function () {
                if (over) { sfx('bad'); return; }
                var p = Math.round(stars / opt * 100); pts += p; sfx(p === 100 ? 'win' : 'good'); m.foot.innerHTML = '';
                m.say((p === 100 ? '🏆 Perfect packing!' : '✅ Saved — you got ' + stars + ' of a possible ' + opt + ' stars.') + ' +' + p, 'good');
                m.foot.appendChild(btn(si < sets.length - 1 ? 'Next drive →' : 'Finish', 'go', function () { si++; play(); }));
              }));
            }
            render();
          }
          play();
        });
      });
  };

  // Robo-Coder — program a robot through a maze with commands and loops
  A.robotCode = function () {
    var LEVELS = [
      { map: ['S...#', '###.#', 'G....'], max: 10, tip: 'Use FORWARD, LEFT and RIGHT.' },
      { map: ['S.....', '######', '......'], max: 2, tip: 'Use a REPEAT loop to go further with fewer blocks.', goal: [5, 0] },
      { map: ['S..#....', '.#.#.##.', '.#...#..', '.####.#.', '......#G'], max: 18, tip: 'Plan the route first — decompose it into straight runs.' }
    ];
    return arcade({ title: 'Robo-Coder', sub: 'Algorithms & sequencing · puzzle', accent: '#54a0ff', pass: 150,
      intro: '<h3>Program the robot 🤖</h3><p>Build an <b>algorithm</b> from blocks to guide the robot to the ⭐. The robot follows your instructions exactly, in <b>sequence</b> — computers do what you tell them, not what you mean!</p><p>Blocks: <b>FORWARD</b> (one square), <b>LEFT</b>/<b>RIGHT</b> (turn on the spot), and <b>REPEAT n</b> which loops the next block n times (<b>iteration</b>). Fewer blocks = more points.</p>' },
      function (m) {
        return new Promise(function (resolve) {
          var li = 0, pts = 0;
          function play() {
            if (li >= LEVELS.length) return resolve(pts);
            var Lv = LEVELS[li], map = Lv.map, H = map.length, W = map[0].length, prog = [], running = false, start, goal;
            map.forEach(function (row, y) { row.split('').forEach(function (c, x) { if (c === 'S') start = [x, y]; if (c === 'G') goal = [x, y]; }); });
            if (Lv.goal) goal = Lv.goal;
            function render(robot, trail) {
              m.clear(); score(m, pts, 'level ' + (li + 1) + ' of ' + LEVELS.length);
              m.body.appendChild(el('div', 'mg-q', 'Get the robot to the ⭐. ' + Lv.tip + ' <small>(max ' + Lv.max + ' blocks)</small>'));
              var wrap = el('div', 'rc-wrap'), grid = el('div', 'rc-grid'); grid.style.gridTemplateColumns = 'repeat(' + W + ', 1fr)';
              var r = robot || { x: start[0], y: start[1], d: 1 };
              for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
                var c = map[y][x], cell = el('div', 'rc-c' + (c === '#' ? ' wall' : '') + (trail && trail[x + ',' + y] ? ' trail' : ''));
                if (x === goal[0] && y === goal[1]) cell.innerHTML = '⭐';
                if (x === r.x && y === r.y) cell.innerHTML = '<span class="rc-bot" style="transform:rotate(' + (r.d * 90 - 90) + 'deg)">➤</span>';
                grid.appendChild(cell);
              }
              var side = el('div', 'rc-side'), palette = el('div', 'rc-pal'), list = el('ol', 'rc-prog');
              [['FORWARD', '⬆ FORWARD'], ['LEFT', '↶ LEFT'], ['RIGHT', '↷ RIGHT'], ['REPEAT 2', '🔁 REPEAT 2'], ['REPEAT 3', '🔁 REPEAT 3'], ['REPEAT 4', '🔁 REPEAT 4'], ['REPEAT 5', '🔁 REPEAT 5']].forEach(function (b) {
                palette.appendChild(btn(b[1], 'chip rc-b', function () { if (running) return; if (prog.length >= Lv.max) { m.say('Too many blocks for this level — try a loop!', 'bad'); return; } prog.push(b[0]); sfx('click'); render(); }));
              });
              prog.forEach(function (p, k) { var it = el('li', p.indexOf('REPEAT') === 0 ? 'rep' : '', esc(p) + (p.indexOf('REPEAT') === 0 ? ' <small>↓ next block</small>' : '')); it.title = 'Click to remove'; it.onclick = function () { if (!running) { prog.splice(k, 1); render(); } }; list.appendChild(it); });
              if (!prog.length) list.appendChild(el('li', 'empty', 'Click blocks to add them'));
              side.append(el('div', 'mg-hint', 'Blocks'), palette, el('div', 'mg-hint', 'Your program (' + prog.length + '/' + Lv.max + ')'), list);
              wrap.append(grid, side); m.body.appendChild(wrap);
              if (!running) { m.foot.appendChild(btn('Clear', '', function () { prog = []; render(); })); m.foot.appendChild(btn('▶ Run', 'go', run)); }
            }
            function expand() { var out = [], k = 0; while (k < prog.length) { var p = prog[k]; if (p.indexOf('REPEAT') === 0) { var n = +p.split(' ')[1], nxt = prog[k + 1]; if (nxt && nxt.indexOf('REPEAT') !== 0) for (var j = 0; j < n; j++) out.push(nxt); k += 2; } else { out.push(p); k++; } } return out; }
            function run() {
              var steps = expand(), r = { x: start[0], y: start[1], d: 1 }, trail = {}, k = 0; running = true; trail[r.x + ',' + r.y] = 1;
              (function stepOne() {
                if (m.aborted) return;
                if (r.x === goal[0] && r.y === goal[1]) { running = false; var p = 40 + Math.max(0, (Lv.max - prog.length)) * 6; pts += p; sfx('win'); render(r, trail); m.say('✅ Reached the star with ' + prog.length + ' blocks! +' + p, 'good'); m.foot.innerHTML = ''; m.foot.appendChild(btn(li < LEVELS.length - 1 ? 'Next level →' : 'Finish', 'go', function () { li++; play(); })); return; }
                if (k >= steps.length) { running = false; sfx('bad'); render(r, trail); m.say('🤖 Program finished but the robot isn’t on the star. Debug it and try again!', 'bad'); return; }
                var s = steps[k++];
                if (s === 'LEFT') r.d = (r.d + 3) % 4; else if (s === 'RIGHT') r.d = (r.d + 1) % 4;
                else { var dx = [0, 1, 0, -1][r.d], dy = [-1, 0, 1, 0][r.d], nx = r.x + dx, ny = r.y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || map[ny][nx] === '#') { running = false; sfx('bad'); render(r, trail); m.say('💥 Bump! The robot hit a wall on step ' + k + '. That’s a logic error — fix the sequence.', 'bad'); return; } r.x = nx; r.y = ny; trail[nx + ',' + ny] = 1; sfx('click'); }
                render(r, trail); setTimeout(stepOne, 330);
              })();
            }
            render();
          }
          play();
        });
      });
  };

  // Hazard Hunt — click the health & safety hazards in the office
  A.hazardHunt = function () {
    var H = [
      { id: 'cable', x: 170, y: 330, r: 40, t: 'Trailing cable — a trip hazard. Use cable tidies.' },
      { id: 'drink', x: 365, y: 215, r: 26, t: 'Drink next to the computer — spills can cause electric shocks.' },
      { id: 'glare', x: 600, y: 120, r: 60, t: 'Sun glare on the screen — causes eye strain. Use blinds.' },
      { id: 'socket', x: 80, y: 360, r: 34, t: 'Overloaded socket — a fire risk.' },
      { id: 'chair', x: 300, y: 320, r: 45, t: 'Broken chair with no back support — causes back pain. Use an adjustable chair.' },
      { id: 'screen', x: 520, y: 205, r: 32, t: 'Monitor too low and too close — neck strain. Raise it to eye level.' },
      { id: 'box', x: 690, y: 345, r: 40, t: 'Heavy boxes blocking the fire exit.' }
    ];
    function scene() {
      return '<svg viewBox="0 0 760 420" class="hz-svg"><rect width="760" height="420" fill="#eef2f8"/><rect y="300" width="760" height="120" fill="#c9b79c"/>' +
        '<rect x="540" y="40" width="140" height="150" fill="#9ed2ff" stroke="#576574" stroke-width="6"/><polygon points="560,60 680,60 600,180" fill="#fff7c2" opacity=".9"/>' +
        '<rect x="200" y="230" width="380" height="16" fill="#8d6e63"/><rect x="215" y="246" width="12" height="70" fill="#6d4c41"/><rect x="555" y="246" width="12" height="70" fill="#6d4c41"/>' +
        '<rect x="470" y="190" width="100" height="40" rx="4" fill="#2d3436"/><rect x="478" y="196" width="84" height="28" fill="#74b9ff"/><rect x="510" y="226" width="20" height="6" fill="#2d3436"/>' +
        '<rect x="390" y="222" width="80" height="8" rx="2" fill="#b2bec3"/><rect x="355" y="198" width="22" height="28" rx="4" fill="#ff7675"/><path d="M360 198 q8 -14 14 0" stroke="#fff" fill="none"/>' +
        '<rect x="270" y="280" width="70" height="12" fill="#636e72"/><rect x="300" y="292" width="8" height="36" fill="#2d3436"/><line x1="280" y1="280" x2="258" y2="248" stroke="#636e72" stroke-width="8"/>' +
        '<path d="M80 360 C 140 400, 200 300, 260 340 S 360 300, 420 245" stroke="#2d3436" stroke-width="5" fill="none"/>' +
        '<rect x="60" y="345" width="44" height="28" rx="4" fill="#fff" stroke="#636e72"/><circle cx="72" cy="359" r="4"/><circle cx="92" cy="359" r="4"/><rect x="58" y="335" width="12" height="14" fill="#2d3436"/><rect x="74" y="333" width="12" height="14" fill="#2d3436"/><rect x="90" y="335" width="12" height="14" fill="#2d3436"/>' +
        '<rect x="700" y="160" width="50" height="150" fill="#27ae60"/><text x="725" y="200" font-size="14" fill="#fff" text-anchor="middle">EXIT</text>' +
        '<rect x="655" y="300" width="70" height="60" fill="#d4a373" stroke="#8d6e63"/><rect x="665" y="270" width="55" height="35" fill="#e0b080" stroke="#8d6e63"/></svg>';
    }
    return arcade({ title: 'Hazard Hunt', sub: 'Health & safety · spot the problems', accent: '#c8a2ff', pass: 100,
      intro: '<h3>Find the hazards ⚠️</h3><p>Under the <b>Health and Safety (Display Screen Equipment) Regulations 1992</b>, employers must make computer workstations safe. This office has <b>7 hazards</b>.</p><p><b>Click each hazard</b> in the picture. You have 45 seconds — wrong clicks cost time!</p>' },
      function (m) {
        return new Promise(function (resolve) {
          m.clear(); var found = {}, pts = 0, done = false;
          var wrap = el('div', 'hz-wrap', scene()), list = el('div', 'hz-list');
          m.body.append(el('div', 'mg-q', 'Click the hazards in the office.'), wrap, list);
          var svg = wrap.querySelector('svg');
          svg.addEventListener('click', function (e) {
            if (done) return;
            var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 760, y = (e.clientY - r.top) / r.height * 420;
            var hit = H.filter(function (h) { return !found[h.id] && Math.hypot(h.x - x, h.y - y) < h.r; })[0];
            if (hit) { found[hit.id] = 1; pts += 20; sfx('good'); var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', hit.x); c.setAttribute('cy', hit.y); c.setAttribute('r', hit.r); c.setAttribute('class', 'hz-ring'); svg.appendChild(c); list.appendChild(el('div', 'hz-i', '✅ ' + esc(hit.t))); if (Object.keys(found).length === H.length) { done = true; resolve(pts + 30); } }
            else { pts = Math.max(0, pts - 5); sfx('bad'); }
            score(m, pts, Object.keys(found).length + ' / ' + H.length + ' found');
          });
          score(m, 0, '0 / ' + H.length + ' found');
          m.timer(45, function () { if (!done) { done = true; resolve(pts); } });
        });
      });
  };

  // Phish Finder — click the red flags inside real-looking emails
  A.phishSpot = function () {
    var mails = [
      { parts: [['from', 'From: ', 'Byte Bank Security <alerts@bytebank-secure-login.ru>', 'The sender’s domain isn’t Byte Bank’s real website.'], ['greet', '', 'Dear Valued Customer,', 'A generic greeting — your bank knows your name.'], ['', '', 'We have noticed unusual activity on your account. ', ''], ['urgent', '', 'Your account will be CLOSED in 24 hours', 'Urgency and threats to rush you.'], ['', '', ' unless you confirm your details. ', ''], ['link', '', 'Click here: http://bytebank.account-verify.co', 'The link goes to a different website.'], ['', '', ' Please enter your ', ''], ['pin', '', 'full PIN and password', 'Banks never ask for your PIN or password.'], ['', '', '. Thank you.', '']] },
      { parts: [['from', 'From: ', 'Delivery Team <parcels@royal-deliverys.info>', 'Misspelled company domain.'], ['', '', 'Hi, we tried to deliver your parcel today. ', ''], ['fee', '', 'Pay a £1.99 redelivery fee', 'Unexpected payment requests are a classic scam.'], ['', '', ' by opening the attachment ', ''], ['att', '', 'Parcel_Form.pdf.exe', 'A program pretending to be a PDF — never open it.'], ['spell', '', ' Kind regard, Delivry Team', 'Spelling and grammar mistakes.']] },
      { parts: [['from', 'From: ', 'Mr Butler <mr.butler@byte-academy.sch>', ''], ['', '', 'Hi Cadet, here are this week’s CTF practice challenges. ', ''], ['', '', 'They are on the noticeboard in the Academy as usual. See you in class!', '']], safe: true }
    ];
    return arcade({ title: 'Phish Finder', sub: 'Social engineering · spot the red flags', accent: '#ff4dd2', pass: 100,
      intro: '<h3>Spot the red flags 🎣</h3><p>Click every suspicious part of each email: odd sender addresses, generic greetings, urgency, dodgy links, requests for passwords or money, strange attachments and spelling mistakes.</p><p>Some emails are genuine — if you think an email is safe, press <b>Looks safe</b>.</p>' },
      function (m) {
        return new Promise(function (resolve) {
          var mi = 0, pts = 0, list = shuffle(mails);
          function show() {
            if (mi >= list.length) return resolve(pts);
            var e = list[mi], flags = e.parts.filter(function (p) { return p[0] && p[3]; }), found = {}, wrong = 0;
            m.clear(); score(m, pts, 'email ' + (mi + 1) + ' of ' + list.length);
            var box = el('div', 'mail ph-mail'), head = el('div', 'mail-h'), body = el('div', 'mail-b');
            e.parts.forEach(function (p, k) {
              var span = el('span', 'ph-s', esc(p[2]));
              span.onclick = function () {
                if (span.classList.contains('hit')) return;
                if (p[0] && p[3]) { found[k] = 1; span.classList.add('hit'); span.title = p[3]; pts += 10; sfx('good'); m.say('🚩 ' + esc(p[3]), 'good'); if (Object.keys(found).length === flags.length) finish(); }
                else { wrong++; span.classList.add('miss'); setTimeout(function () { span.classList.remove('miss'); }, 500); pts = Math.max(0, pts - 4); sfx('bad'); }
                score(m, pts, Object.keys(found).length + ' / ' + flags.length + ' red flags');
              };
              if (k === 0) { head.appendChild(document.createTextNode(p[1])); head.appendChild(span); } else body.appendChild(span);
            });
            box.append(head, body); m.body.append(el('div', 'mg-q', e.safe ? 'Check this email carefully.' : 'Click every red flag (' + flags.length + ' to find).'), box);
            m.foot.appendChild(btn('✅ Looks safe', '', function () { if (e.safe) { pts += 30; sfx('good'); m.say('✅ Correct — a genuine email from someone you know, with no requests or links.', 'good'); } else { sfx('bad'); m.say('❌ This one is phishing! ' + (flags.length - Object.keys(found).length) + ' red flags left.', 'bad'); return; } next(); }));
            m.foot.appendChild(btn('I found them all', 'go', function () { if (e.safe) { m.say('There aren’t any red flags here — is it safe?', 'info'); return; } finish(); }));
            function finish() { var miss = flags.length - Object.keys(found).length; if (miss) { m.say('You missed ' + miss + ': ' + flags.filter(function (p, k) { return true; }).filter(function (p) { return true; }).length + ' flags in total.', 'info'); } next(); }
            function next() { m.foot.innerHTML = ''; m.foot.appendChild(btn(mi < list.length - 1 ? 'Next email →' : 'Finish', 'go', function () { mi++; show(); })); }
          }
          show();
        });
      });
  };

  // CPU Simulator — step the fetch–decode–execute cycle yourself
  A.cpuSim = function () {
    var progs = [
      { name: 'Add two numbers', code: [['LOAD', 6], ['ADD', 7], ['STORE', 8], ['HALT', 0]], mem: { 6: 5, 7: 8 } },
      { name: 'Subtract and double', code: [['LOAD', 6], ['SUB', 7], ['ADD', 9], ['STORE', 8], ['HALT', 0]], mem: { 6: 20, 7: 6, 9: 14 } }
    ];
    return arcade({ title: 'CPU Simulator', sub: 'Fetch–decode–execute · step by step', accent: '#feca57', pass: 120,
      intro: '<h3>Be the CPU 🧠</h3><p>Run a real program by stepping through the cycle yourself. Press the right phase each time:</p><ul><li><b>FETCH</b> — copy the instruction at the address in the <b>Program Counter (PC)</b> from memory into the CPU, then add 1 to the PC.</li><li><b>DECODE</b> — the Control Unit works out what the instruction means.</li><li><b>EXECUTE</b> — carry it out (the ALU does any maths in the <b>Accumulator</b>).</li></ul><p>Then predict the result!</p>' },
      function (m) {
        return new Promise(function (resolve) {
          var pi = 0, pts = 0;
          function play() {
            if (pi >= progs.length) return resolve(pts);
            var P = progs[pi], mem = {}, pc = 0, acc = 0, cir = null, phase = 0, halted = false, mistakes = 0, log = [];
            P.code.forEach(function (c, i) { mem[i] = c[0] + ' ' + c[1]; }); Object.keys(P.mem).forEach(function (k) { mem[k] = P.mem[k]; });
            var expected = (function () { var a = 0, m2 = {}; Object.keys(P.mem).forEach(function (k) { m2[k] = P.mem[k]; }); P.code.forEach(function (c) { if (c[0] === 'LOAD') a = m2[c[1]]; if (c[0] === 'ADD') a += m2[c[1]]; if (c[0] === 'SUB') a -= m2[c[1]]; if (c[0] === 'STORE') m2[c[1]] = a; }); return a; })();
            function render(msg) {
              m.clear(); score(m, pts, P.name);
              var regs = el('div', 'cs-regs', '<div><span>PC</span><b>' + pc + '</b></div><div><span>Current instruction</span><b>' + (cir ? esc(cir) : '—') + '</b></div><div><span>Accumulator</span><b>' + acc + '</b></div>');
              var memT = el('div', 'cs-mem'); for (var a = 0; a < 10; a++) memT.appendChild(el('div', 'cs-cell' + (a === pc && !halted ? ' pc' : ''), '<small>' + a + '</small>' + (mem[a] === undefined ? '' : esc(mem[a]))));
              var phases = el('div', 'mg-opts cs-ph');
              ['FETCH', 'DECODE', 'EXECUTE'].forEach(function (nm, k) { phases.appendChild(btn(nm, 'opt' + (k === phase ? '' : ''), function () { press(k); })); });
              m.body.append(el('div', 'mg-q', 'Program: <b>' + esc(P.name) + '</b> — press the next phase of the cycle.'), regs, memT, halted ? el('div') : phases, el('div', 'cs-log', log.slice(-4).map(esc).join('<br>')));
              if (msg) m.say(msg[0], msg[1]);
              if (halted) {
                var inp = el('input', 'mg-in small'); inp.placeholder = 'Answer'; inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') ans(); });
                m.body.append(el('div', 'mg-q', 'The program has halted. What number is now stored in memory address 8?'), inp); setTimeout(function () { inp.focus(); }, 30);
                m.foot.appendChild(btn('Check', 'go', ans));
                function ans() { var ok = +inp.value === mem[8]; var p = Math.max(10, 60 - mistakes * 8) + (ok ? 20 : 0); pts += p; sfx(ok ? 'win' : 'bad'); m.foot.innerHTML = ''; m.say((ok ? '✅ ' : '❌ It was ' + mem[8] + '. ') + '+' + p, ok ? 'good' : 'bad'); m.foot.appendChild(btn(pi < progs.length - 1 ? 'Next program →' : 'Finish', 'go', function () { pi++; play(); })); }
              }
            }
            function press(k) {
              if (k !== phase) { mistakes++; sfx('bad'); render(['❌ Not yet — the cycle goes FETCH → DECODE → EXECUTE. Next is ' + ['FETCH', 'DECODE', 'EXECUTE'][phase] + '.', 'bad']); return; }
              sfx('click');
              if (phase === 0) { cir = mem[pc]; log.push('FETCH: copied "' + cir + '" from address ' + pc + '; PC → ' + (pc + 1)); pc++; }
              else if (phase === 1) { var parts = String(cir).split(' '); log.push('DECODE: ' + { LOAD: 'load a value into the accumulator', ADD: 'add a value to the accumulator', SUB: 'subtract a value', STORE: 'store the accumulator in memory', HALT: 'stop the program' }[parts[0]] + (parts[0] !== 'HALT' ? ' (address ' + parts[1] + ')' : '')); }
              else { var pr = String(cir).split(' '), ad = +pr[1]; if (pr[0] === 'LOAD') acc = mem[ad]; if (pr[0] === 'ADD') acc += mem[ad]; if (pr[0] === 'SUB') acc -= mem[ad]; if (pr[0] === 'STORE') mem[ad] = acc; if (pr[0] === 'HALT') halted = true; log.push('EXECUTE: ' + cir + (pr[0] === 'HALT' ? '' : ' → accumulator = ' + acc)); }
              phase = (phase + 1) % 3; render();
            }
            render();
          }
          play();
        });
      });
  };

  // Flowchart Runner — walk the flowchart yourself
  A.flowchart = function () {
    return arcade({ title: 'Flowchart Runner', sub: 'Algorithms · flowcharts', accent: '#54a0ff', pass: 100,
      intro: '<h3>Follow the flowchart 🔀</h3><p>Flowcharts use shapes: ovals to <b>start/stop</b>, parallelograms for <b>input/output</b>, rectangles for <b>processes</b> and diamonds for <b>decisions</b>.</p><p>You’ll be given an input. At each <b>decision</b>, click the correct branch — <b>Yes</b> or <b>No</b> — then predict the output. 5 runs.</p>' },
      function (m) {
        return new Promise(function (resolve) {
          var run = 0, pts = 0;
          function one() {
            if (run >= 5) return resolve(pts);
            run++; var score0 = ri(15, 95), lives = 0, att = pick([true, false]);
            var steps = [{ q: 'Is score ≥ 70?', yes: score0 >= 70 }, { q: score0 >= 70 ? 'Is attendance OK?' : 'Is score ≥ 40?', yes: score0 >= 70 ? att : score0 >= 40 }];
            var out = score0 >= 70 ? (att ? 'Merit' : 'Pass') : score0 >= 40 ? 'Pass' : 'Resit';
            var si = 0;
            function draw(msg) {
              m.clear(); score(m, pts, 'run ' + run + ' of 5');
              m.body.appendChild(el('div', 'fc-wrap', '<svg viewBox="0 0 520 300" class="fc"><g font-size="13" text-anchor="middle" fill="#1e272e"><ellipse cx="80" cy="30" rx="55" ry="20" fill="#dff9fb" stroke="#1e272e"/><text x="80" y="35">START</text>' +
                '<polygon points="20,70 150,70 140,105 10,105" fill="#ffeaa7" stroke="#1e272e"/><text x="80" y="92">INPUT score, attendance</text>' +
                '<polygon points="80,125 150,160 80,195 10,160" fill="' + (si === 0 ? '#feca57' : '#fff') + '" stroke="#1e272e"/><text x="80" y="164">score ≥ 70?</text>' +
                '<polygon points="290,125 360,160 290,195 220,160" fill="' + (si === 1 && score0 >= 70 ? '#feca57' : '#fff') + '" stroke="#1e272e"/><text x="290" y="164">attendance OK?</text>' +
                '<polygon points="80,215 150,250 80,285 10,250" fill="' + (si === 1 && score0 < 70 ? '#feca57' : '#fff') + '" stroke="#1e272e"/><text x="80" y="254">score ≥ 40?</text>' +
                '<rect x="400" y="110" width="100" height="30" fill="#d8f8e8" stroke="#1e272e"/><text x="450" y="130">OUTPUT Merit</text><rect x="400" y="180" width="100" height="30" fill="#d8f8e8" stroke="#1e272e"/><text x="450" y="200">OUTPUT Pass</text><rect x="200" y="255" width="100" height="30" fill="#ffe3e6" stroke="#1e272e"/><text x="250" y="275">OUTPUT Resit</text>' +
                '<g stroke="#1e272e" fill="none"><line x1="80" y1="50" x2="80" y2="70"/><line x1="80" y1="105" x2="80" y2="125"/><line x1="150" y1="160" x2="220" y2="160"/><line x1="80" y1="195" x2="80" y2="215"/><line x1="360" y1="160" x2="400" y2="125"/><line x1="290" y1="195" x2="400" y2="195"/><line x1="150" y1="250" x2="400" y2="210"/><line x1="80" y1="285" x2="200" y2="275"/></g>' +
                '<g font-size="11" fill="#10ac84"><text x="185" y="153">Yes</text><text x="380" y="135">Yes</text><text x="200" y="238">Yes</text></g><g font-size="11" fill="#ee5253"><text x="95" y="210">No</text><text x="330" y="205">No</text><text x="135" y="285">No</text></g></g></svg>'));
              m.body.appendChild(el('div', 'mg-q', 'Input: <b>score = ' + score0 + '</b>, <b>attendance = ' + (att ? 'OK' : 'poor') + '</b>'));
              if (si < 2) {
                m.body.appendChild(el('div', 'mg-q', steps[si].q));
                var row = el('div', 'mg-opts two');
                [['Yes', true], ['No', false]].forEach(function (o) { row.appendChild(btn(o[0], 'opt', function () { if (o[1] === steps[si].yes) { sfx('good'); pts += 8; if (si === 0 && !steps[0].yes) { /* went to score>=40 */ } si++; draw(); } else { sfx('bad'); lives++; draw(['❌ Check the value against the decision again.', 'bad']); } })); });
                m.body.appendChild(row);
              } else {
                var row2 = el('div', 'mg-opts');
                ['Merit', 'Pass', 'Resit'].forEach(function (o) { row2.appendChild(btn('OUTPUT ' + o, 'opt', function () { if (o === out) { pts += Math.max(4, 12 - lives * 4); sfx('good'); one(); } else { sfx('bad'); lives++; draw(['❌ Follow the arrows from your last decision.', 'bad']); } })); });
                m.body.append(el('div', 'mg-q', 'What does the algorithm output?'), row2);
              }
              if (msg) m.say(msg[0], msg[1]);
            }
            draw();
          }
          one();
        });
      });
  };

  // Boolean Search — type queries into a mini search engine
  A.booleanSearch = function () {
    var pages = [
      'Python programming for beginners', 'Python snakes of Northern Ireland zoo guide', 'Java programming tutorial', 'Coffee guide: Java beans explained',
      'Cyber security careers in Belfast', 'Belfast weather forecast', 'Learn HTML and CSS', 'Spreadsheet formulas cheat sheet', 'Python spreadsheet automation',
      'Fermanagh lakes walking routes', 'Cyber security GCSE revision', 'Snakes and ladders rules'
    ];
    function matchQ(q, title) {
      var t = title.toLowerCase(), toks = q.match(/"[^"]+"|\S+/g) || [], res = null, op = 'AND', neg = false;
      for (var i = 0; i < toks.length; i++) {
        var w = toks[i]; if (/^(AND|OR)$/i.test(w)) { op = w.toUpperCase(); continue; } if (/^NOT$/i.test(w)) { neg = true; continue; }
        if (w[0] === '-') { neg = true; w = w.slice(1); }
        var phrase = w.replace(/"/g, '').toLowerCase(), hit = phrase.indexOf(' ') >= 0 ? t.indexOf(phrase) >= 0 : new RegExp('\\b' + phrase.replace(/[^a-z0-9]/g, '') + '\\b').test(t);
        if (neg) { hit = !hit; neg = false; if (op === 'OR') op = 'AND'; }
        res = res === null ? hit : op === 'AND' ? res && hit : res || hit; op = 'AND';
      }
      return !!res;
    }
    var tasks = [
      { goal: 'Find pages about <b>Python programming</b> — but not snakes.', want: [0, 8], hint: 'python NOT snakes' },
      { goal: 'Find pages about <b>Java</b> the programming language only.', want: [2], hint: 'java AND programming' },
      { goal: 'Find every page about <b>cyber security</b> (the exact phrase).', want: [4, 10], hint: '"cyber security"' },
      { goal: 'Find pages about <b>HTML</b> OR <b>spreadsheets</b>.', want: [6, 7], hint: 'html OR spreadsheet' }
    ];
    return arcade({ title: 'Search Skills', sub: 'Searching the web effectively', accent: '#48dbfb', pass: 100,
      intro: '<h3>Search like a pro 🔎</h3><p>Search engines support <b>Boolean operators</b> to narrow results:</p><ul><li><b>AND</b> — both words must appear (<span class="mono">java AND programming</span>)</li><li><b>OR</b> — either word (<span class="mono">html OR css</span>)</li><li><b>NOT</b> or <b>-</b> — exclude a word (<span class="mono">python NOT snakes</span>)</li><li><b>"quotes"</b> — an exact phrase (<span class="mono">"cyber security"</span>)</li></ul><p>Type queries until the results show exactly the pages asked for.</p>' },
      function (m) {
        return new Promise(function (resolve) {
          var ti = 0, pts = 0, tries = 0;
          function show(res) {
            if (ti >= tasks.length) return resolve(pts);
            var t = tasks[ti]; m.clear(); score(m, pts, 'search ' + (ti + 1) + ' of ' + tasks.length);
            var bar = el('div', 'bs-bar'), inp = el('input', 'mg-in mono'); inp.placeholder = 'Type a search…'; inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') go(); });
            bar.append(inp); m.body.append(el('div', 'mg-q', t.goal), bar, el('div', 'bs-res'));
            setTimeout(function () { inp.focus(); }, 30);
            m.foot.appendChild(btn('🔎 Search', 'go', go));
            function go() {
              var q = inp.value.trim(); if (!q) return;
              var hits = []; pages.forEach(function (p, i) { if (matchQ(q, p)) hits.push(i); });
              var rbox = m.body.querySelector('.bs-res'); rbox.innerHTML = '<div class="mg-hint">' + hits.length + ' results</div>' + (hits.length ? hits.map(function (i) { return '<div class="bs-r' + (t.want.indexOf(i) >= 0 ? ' want' : '') + '">🔗 ' + esc(pages[i]) + '</div>'; }).join('') : '<div class="bs-r">No results</div>');
              var ok = hits.length === t.want.length && t.want.every(function (w) { return hits.indexOf(w) >= 0; });
              if (ok) { pts += Math.max(10, 30 - tries * 6); tries = 0; ti++; sfx('good'); m.say('✅ Spot on — exactly the right pages.', 'good'); m.foot.innerHTML = ''; m.foot.appendChild(btn(ti < tasks.length ? 'Next search →' : 'Finish', 'go', function () { show(); })); }
              else { tries++; sfx('bad'); m.say((hits.length > t.want.length ? 'Too many results — narrow it down.' : 'Not all the right pages are showing.') + (tries > 2 ? ' Try: <b class="mono">' + esc(t.hint) + '</b>' : ''), 'bad'); }
            }
          }
          show();
        });
      });
  };

  // ---- quick-fire rounds ----
  A.fileTypes = function () {
    var F = [['.jpg', 'Image'], ['.png', 'Image'], ['.gif', 'Image'], ['.mp3', 'Audio'], ['.wav', 'Audio'], ['.mp4', 'Video'], ['.mov', 'Video'], ['.docx', 'Document'], ['.pdf', 'Document'], ['.txt', 'Document'], ['.xlsx', 'Spreadsheet'], ['.csv', 'Spreadsheet'], ['.py', 'Program code'], ['.html', 'Web page'], ['.css', 'Web page'], ['.zip', 'Compressed'], ['.exe', 'Program code'], ['.pptx', 'Presentation']];
    var cats = ['Image', 'Audio', 'Video', 'Document', 'Spreadsheet', 'Program code', 'Web page', 'Compressed', 'Presentation'];
    return arcade({ title: 'File Type Frenzy', sub: 'File formats · against the clock', accent: '#ff9f43', pass: 150, intro: '<h3>What kind of file? 📁</h3><p>The <b>file extension</b> (the letters after the dot) tells the computer which program opens a file. 45 seconds — go!</p>' },
      function (m) { return blitz(m, 45, function () { var f = pick(F), opts = shuffle([f[1]].concat(shuffle(cats.filter(function (c) { return c !== f[1]; })).slice(0, 3))); return { html: 'What type of file is <b class="mono">report' + f[0] + '</b>?', options: opts.map(function (o) { return { t: o, ok: o === f[1] }; }), why: f[0] + ' is ' + f[1] }; }); });
  };
  A.ipCheck = function () {
    function gen() {
      var kind = ri(0, 5), a = [ri(1, 223), ri(0, 255), ri(0, 255), ri(1, 254)], ip, ok = true, why = 'Four numbers 0–255 separated by dots.';
      if (kind === 0) { a[ri(0, 3)] = ri(256, 420); ok = false; why = 'Each part must be 0–255.'; }
      if (kind === 1) { a.pop(); ok = false; why = 'IPv4 needs exactly four numbers.'; }
      ip = a.join('.'); if (kind === 2) { ip = ip.replace('.', '..'); ok = false; why = 'Empty part between dots.'; }
      if (kind === 3) { ip = a.join(':'); ok = false; why = 'IPv4 uses dots, not colons.'; }
      return { html: 'Is <b class="mono">' + ip + '</b> a valid IPv4 address?', options: [{ t: '✅ Valid', ok: ok }, { t: '❌ Invalid', ok: !ok }], why: why };
    }
    return arcade({ title: 'IP Inspector', sub: 'IP addresses · quick-fire', accent: '#1dd1a1', pass: 150, intro: '<h3>IP addresses 🌐</h3><p>Every device on a network has an <b>IP address</b>. An <b>IPv4</b> address is four numbers from <b>0 to 255</b> separated by dots, e.g. <span class="mono">192.168.1.20</span> — that’s 4 × 8 bits = 32 bits. IPv6 addresses are 128 bits so there are enough for every device on Earth.</p><p>45 seconds: valid or not?</p>' },
      function (m) { return blitz(m, 45, gen); });
  };
  A.urlInspector = function () {
    var U = [['https://www.bytebank.co.uk/login', true, 'The real domain.'], ['https://bytebank.co.uk.secure-login.ru', false, 'The real domain is “secure-login.ru” — read from the right!'], ['https://www.bytebsnk.co.uk', false, 'Misspelled (bytebsnk).'], ['http://bytebank-support.help/reset', false, 'Not the bank’s domain.'], ['https://www.gov.uk/check-mot-history', true, 'Genuine government domain.'], ['https://gov-uk.tax-refund.claim', false, 'Pretends to be gov.uk.'], ['https://www.bbc.co.uk/bitesize', true, 'Genuine.'], ['https://bbc-co-uk.news-today.xyz', false, 'Not the BBC.'], ['https://classroom.google.com', true, 'Genuine Google domain.'], ['https://g00gle-classroom.com', false, 'Zeros instead of Os.'], ['https://www.ccea.org.uk', true, 'Genuine.'], ['https://ccea.org.uk.results-checker.net', false, 'Real domain is results-checker.net.']];
    return arcade({ title: 'Link Detective', sub: 'Fake websites · quick-fire', accent: '#ff4dd2', pass: 120, intro: '<h3>Real or fake? 🔗</h3><p>Scammers make look-alike web addresses (<b>pharming</b> and phishing). The real owner is the part just before the first single slash — read the domain <b>from right to left</b>. Watch for misspellings and swapped letters.</p><p>45 seconds — real or fake?</p>' },
      function (m) { return blitz(m, 45, function () { var u = pick(U); return { html: '<span class="mono url-q">' + esc(u[0]) + '</span>', options: [{ t: '✅ Real', ok: u[1] }, { t: '🎣 Fake', ok: !u[1] }], why: u[2] }; }); });
  };
  A.footprint = function () {
    return arcade({ title: 'Digital Footprint', sub: 'Staying safe online', accent: '#c8a2ff', pass: 60, intro: '<h3>Think before you post 👣</h3><p>Everything you share online adds to your <b>digital footprint</b>, which can be found by future employers — or criminals. Drag each post into the right box.</p>' },
      function (m) { return K.bins(m, 'Safe to post publicly, or keep it private?', [
        { t: 'A photo of my artwork', bin: 'OK to share' }, { t: 'Well done to our team on the win!', bin: 'OK to share' }, { t: 'My favourite book recommendation', bin: 'OK to share' },
        { t: 'My home address for the party', bin: 'Keep private' }, { t: 'Photo of my new passport', bin: 'Keep private' }, { t: 'We’re away on holiday for 2 weeks!', bin: 'Keep private', why: 'It tells burglars the house is empty.' }, { t: 'My school timetable and bus route', bin: 'Keep private' }, { t: 'My password hint: pet’s name is Rex', bin: 'Keep private' }
      ], ['OK to share', 'Keep private']).then(function () { return 100; }); });
  };
  A.assistive = function () {
    return arcade({ title: 'Tech for Everyone', sub: 'Accessibility & assistive technology', accent: '#10ac84', pass: 60, intro: '<h3>Assistive technology ♿</h3><p>Technology should work for everyone. <b>Assistive technology</b> helps people with disabilities use computers. Drag each device onto the person it helps most.</p>' },
      function (m) { return K.match(m, 'Match the technology to the need.', [['Screen reader', 'A blind user who needs web pages read aloud'], ['Braille display', 'A blind user who reads with their fingertips'], ['Eye-tracking mouse', 'A user who can’t move their arms'], ['Voice recognition', 'A user who finds typing painful'], ['Large-key keyboard', 'A user with limited fine motor control'], ['Subtitles / captions', 'A deaf user watching a video'], ['High-contrast mode', 'A user with low vision']]).then(function () { return 100; }); });
  };
})();
