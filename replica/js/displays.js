/* Wall displays in the teaching rooms, so each room says what is taught in it: a display board on the back wall with the subject's
   name across its head and posters for that subject, and boards with more posters on the side walls - only on solid wall (never
   across glazing, a doorway or a window), between 1.0 m and 2.2 m above the floor. The subject is the room schedule's name for the
   room (Maths Classroom, Languages Classroom, Biology Classroom ...). The posters are drawn from blocks: block letters, simple
   pictures in coloured squares. */
(function (BC) {
  'use strict';
  var M4 = BC.M4;
  // ---- the subjects: [match on the schedule's room name, title, colour, poster designs] ----
  var SUBJ = [
    [/maths/i, 'MATHEMATICS', '#1f5fa8', ['pi', 'graph', 'shapes', 'times', 'sum', 'pythag']],
    [/english/i, 'ENGLISH', '#6a3d9a', ['books', 'quote', 'poetry', 'punct', 'shakes', 'read']],
    [/history/i, 'HISTORY', '#8c2d19', ['timeline', 'titanic', 'ww1', 'castle', 'tudors', 'source']],
    [/geograph/i, 'GEOGRAPHY', '#1b7f79', ['world', 'compass', 'volcano', 'river', 'weather', 'erne']],
    [/language/i, 'MODERN LANGUAGES', '#d9822b', ['france', 'spain', 'germany', 'bonjour', 'hola', 'hallo']],
    [/\bre\b|religio/i, 'RELIGIOUS STUDIES', '#b08d1a', ['ethics', 'belief', 'respect', 'philos', 'golden', 'big']],
    [/biology/i, 'BIOLOGY', '#2e8b3e', ['cell', 'dna', 'safety', 'plant', 'heart', 'periodic']],
    [/chemistry/i, 'CHEMISTRY', '#2e8b3e', ['periodic', 'flask', 'safety', 'water', 'atom', 'ph']],
    [/physics/i, 'PHYSICS', '#2e8b3e', ['emc2', 'circuit', 'safety', 'atom', 'wave', 'ohm']],
    [/science/i, 'SCIENCE', '#2e8b3e', ['periodic', 'atom', 'safety', 'flask', 'dna', 'emc2']],
    [/business/i, 'BUSINESS STUDIES', '#264653', ['bars', 'profit', 'pound', 'swot', 'market', 'pie']],
    [/ict|computer|digital/i, 'DIGITAL TECHNOLOGY', '#1d3557', ['binary', 'python', 'cyber', 'flow', 'cpu', 'hex']],
    [/music|keyboard|ensemble|record/i, 'MUSIC', '#a4161a', ['stave', 'keys', 'notes', 'guitar', 'rhythm', 'dynamics']],
    [/2d|3d|art|ceramic/i, 'ART AND DESIGN', '#c2185b', ['wheel', 'paint1', 'paint2', 'paint3', 'paint4', 'create']],
    [/home economics/i, 'FOOD AND NUTRITION', '#5b8c19', ['eatwell', 'hygiene', 'fruit', 'water5', 'knife', 'cook']],
    [/manufacture|systems|design|technician/i, 'TECHNOLOGY AND DESIGN', '#e76f51', ['gear', 'safety2', 'measure', 'tools', 'cad', 'circuit']],
    [/pe classroom|fitness/i, 'PHYSICAL EDUCATION', '#c1121f', ['heart', 'move', 'rugby', 'muscle', 'water5', 'team']],
    [/learning support/i, 'LEARNING SUPPORT', '#3a86ff', ['mind', 'read', 'youcan', 'books', 'ask', 'plan']],
    [/sixth|annex/i, 'SIXTH FORM', '#3d405b', ['ucas', 'study', 'plan', 'read', 'mind', 'ask']]];
  // little pictures, 1 square = one block; letters pick colours from the palette given with each
  var ICON = {
    atom: ['....bbb....', '..bb...bb..', '.b..bbb..b.', 'b..b...b..b', 'b.b..r..b.b', 'b..b...b..b', '.b..bbb..b.', '..bb...bb..', '....bbb....'],
    heart: ['.rr...rr.', 'rrrr.rrrr', 'rrrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'],
    flask: ['...ww...', '...ww...', '...ww...', '..wggw..', '.wggggw.', 'wggggggw', 'wggggggw', '.wwwwww.'],
    gear: ['...kk...', '.k.kk.k.', '..kkkk..', 'kkk..kkk', 'kkk..kkk', '..kkkk..', '.k.kk.k.', '...kk...'],
    note: ['....kk', '....kk', '....k.', '....k.', '....k.', '.kkkk.', 'kkkkk.', '.kkk..'],
    globe: ['..bbbbb..', '.bggbbbb.', 'bbgggbbgb', 'bbbggbggb', 'bbbbbbggb', 'bggbbbbbb', 'bgggbbbbb', '.bggbbbb.', '..bbbbb..'],
    book: ['rrrrr.bbbbb', 'rwwwr.bwwwb', 'rwwwr.bwwwb', 'rwwwr.bwwwb', 'rwwwr.bwwwb', 'rrrrr.bbbbb'],
    warn: ['....k....', '...kyk...', '...kyk...', '..kykyk..', '..kykyk..', '.kyyyyyk.', '.kyykyyk.', 'kkkkkkkkk'],
    pc: ['kkkkkkkkk', 'kbbbbbbbk', 'kbgbbbbbk', 'kbbbgbbbk', 'kbbbbbbbk', 'kkkkkkkkk', '...kkk...', '.kkkkkkk.'],
    plant: ['..ggg..', '.ggggg.', '..ggg..', '...k...', 'g..k..g', 'gg.k.gg', '.gggggg', '...k...', '.kkkkk.'],
    ball: ['..kkkk..', '.kwwwwk.', 'kwkwwkwk', 'kwwkkwwk', 'kwkwwkwk', '.kwwwwk.', '..kkkk..'],
    sun: ['y...y...y', '.y.yyy.y.', '..yyyyy..', 'yyyyyyyyy', '..yyyyy..', '.y.yyy.y.', 'y...y...y'],
    ship: ['....k....', '...kkk...', '..kkkkk..', '....k....', 'kkkkkkkkk', '.kwkwkwk.', '..kkkkk..', 'bbbbbbbbb']
  };
  var PAL = { b: '#2f6fb3', g: '#3c9a4e', r: '#c8323a', w: '#f4f2ec', k: '#24262a', y: '#f2c230', o: '#e07b28', p: '#7b4bb0' };

  BC.wallDisplays = function (c) {
    var FB = c.FB, cols = c.cols, MT = c.MT, hex = c.hex, o = c.o, Lr = c.L, Wd = c.W, y = c.y, at = c.at, F = BC.FONT3 || {};
    var sub = null; for (var i = 0; i < SUBJ.length; i++) if (SUBJ[i][0].test(c.name || '')) { sub = SUBJ[i]; break; }
    if (!sub) sub = [null, c.kind === 'group' ? 'GROUP ROOM' : 'CLASSROOM', '#3d5a80', ['read', 'mind', 'ask', 'plan', 'youcan', 'books']];
    var DEPT = hex(sub[2]), seed = Math.abs(Math.round(o.x * 13 + o.z * 7)) % 6, made = 0;
    // a solid wall at this point and height (glazing, a doorway or open space: no)
    function solidAt(x, z, yh) { var L = cols.near(x, z); for (var k = 0; k < L.length; k++) { var q = L[k]; if (q.y0 > yh || q.y1 < yh) continue; var l = cols.local(q, x, z);
        if (Math.abs(l[0]) <= q.hw && Math.abs(l[1]) <= q.hd) return q.kind; } return 0; }
    // the wall's face from the room's middle line outwards: distance along (dx,dz) from (x,z) to the first solid wall at three heights
    function face(x, z, dx, dz) { var t0 = null;
      for (var t = 0.3; t < 14; t += 0.02) { var k = solidAt(x + dx * t, z + dz * t, y + 1.6); if (k === 1) { t0 = t; break; } if (k === 2 || k === 7) return null; }
      if (t0 === null) return null;
      for (var j = 0; j < 2; j++) { var yh = j ? y + 1.05 : y + 2.15; if (solidAt(x + dx * (t0 + 0.03), z + dz * (t0 + 0.03), yh) !== 1) return null; }
      return t0; }
    // a quad on the wall (centre p, along u, facing n), w x h from y0
    function quad(p, ux, uz, nx, nz, w, h, y0, col, mat) { var a = [p[0] - ux * w / 2, p[1] - uz * w / 2], b = [p[0] + ux * w / 2, p[1] + uz * w / 2], n = [nx, 0, nz];
      var P1 = [a[0], y0, a[1]], P2 = [b[0], y0, b[1]], P3 = [b[0], y0 + h, b[1]], P4 = [a[0], y0 + h, a[1]];
      FB.add((ux * nz - uz * nx) > 0 ? { p: [P1, P2, P3, P1, P3, P4], n: [n, n, n, n, n, n] } : { p: [P1, P3, P2, P1, P4, P3], n: [n, n, n, n, n, n] }, M4.ident(), col, mat || MT.paint); }
    // a board on a wall: s = its frame on the wall ({p: centre at the face, u: along, n: out of the wall}); draws in board metres (x from
    //  the board's left edge, y up from its foot)
    function Board(base, nx, nz, w, h, y0) {
      var ux = nz, uz = -nx;   // (along the board, left to right as you face it from the room)
      this.w = w; this.h = h; this.layer = 4;
      this.rect = function (x0, y0b, x1, y1b, col, layer) { var lf = 0.01 + 0.004 * (layer == null ? this.layer : layer), cx = (x0 + x1) / 2 - w / 2;
        quad([base[0] + ux * cx + nx * lf, base[1] + uz * cx + nz * lf], ux, uz, nx, nz, x1 - x0, y1b - y0b, y0 + y0b, typeof col === 'string' ? hex(col) : col, MT.paint); };
      this.text = function (str, cx, yb, px, col) { str = String(str).toUpperCase(); var cw = 4 * px, x0 = cx - (str.length * cw - px) / 2, me = this;
        if (typeof document !== 'undefined' && str.trim()) {   // (v193) set in a real typeface, built as strips row by row, in the block letters' space
          var RS = Math.round(Math.min(32, Math.max(14, px * 900))), cv = BC.textCanvas ? BC.textCanvas() : document.createElement('canvas'), cx2 = cv.__cx || cv.getContext('2d'), FN = 'bold ' + RS + 'px "Trebuchet MS", "Segoe UI", Arial, sans-serif';
          cx2.font = FN; var tw = Math.ceil(cx2.measureText(str).width) + 6, th = Math.ceil(RS * 1.2) + 4; cv.width = tw; cv.height = th; cx2.font = FN; cx2.fillStyle = '#fff'; var bl = th - 2 - Math.round(RS * 0.2); cx2.fillText(str, 3, bl);
          var im = cx2.getImageData(0, 0, tw, th).data, m = 5 * px / (RS * 0.72), maxw = str.length * cw - px; if ((tw - 6) * m > maxw * 1.12) m = maxw * 1.12 / (tw - 6);
          var left = cx - (tw - 6) * m / 2;
          for (var rr = 0; rr < th; rr++) { var c1 = 0; while (c1 < tw) { if (im[(rr * tw + c1) * 4 + 1] < 110) { c1++; continue; } var cs = c1; while (c1 < tw && im[(rr * tw + c1) * 4 + 1] >= 110) c1++;
            me.rect(left + (cs - 3) * m, yb + (bl - rr - 1) * m, left + (c1 - 3) * m, yb + (bl - rr) * m, col, 5); } }
          return; }
        for (var i = 0; i < str.length; i++) { var g = F[str[i]]; if (!g) continue;
          for (var r = 0; r < 5; r++) { var c0 = -1; for (var cc = 0; cc <= 3; cc++) { var on = cc < 3 && g[r * 3 + cc] === '1';
            if (on && c0 < 0) c0 = cc; if (!on && c0 >= 0) { me.rect(x0 + i * cw + c0 * px, yb + (4 - r) * px, x0 + i * cw + cc * px, yb + (5 - r) * px, col, 5); c0 = -1; } } } } };
      this.icon = function (name, cx, cy, px) { var I = ICON[name]; if (!I) return; var H = I.length, Wn = I[0].length, me = this;
        for (var r = 0; r < H; r++) { var c0 = -1, ch = ''; for (var cc = 0; cc <= Wn; cc++) { var k = cc < Wn ? I[r][cc] : '.';
          if (k !== ch) { if (ch && ch !== '.' && c0 >= 0) me.rect(cx + (c0 - Wn / 2) * px, cy + (H / 2 - r - 1) * px, cx + (cc - Wn / 2) * px, cy + (H / 2 - r) * px, PAL[ch], 5); c0 = cc; ch = k; } } } };
      this.textFit = function (str, cx, yb, maxw, maxpx, col) { var px = Math.min(maxpx, maxw / (4 * Math.max(1, str.length))); this.text(str, cx, yb, px, col); return px; };
    }
    // ---- the posters (in a box x0..x0+pw, y0..y0+ph on the board) ----
    function poster(B, kind, x0, y0, pw, ph) {
      var cx = x0 + pw / 2, mid = y0 + ph / 2, PX = Math.min(0.02, pw / 22);
      var bgs = { safety: '#f4d03f', safety2: '#f4d03f', warn: '#f4d03f', cyber: '#14213d', binary: '#0b132b', hex: '#0b132b', python: '#1e3a5f', stave: '#fdfcf7', keys: '#fdfcf7', world: '#a9d6e5', erne: '#a9d6e5', titanic: '#dfe7ec', periodic: '#f7f7f2' };
      B.rect(x0 - 0.012, y0 - 0.012, x0 + pw + 0.012, y0 + ph + 0.012, '#3a3d42', 2);   // (its frame, behind it)
      B.rect(x0, y0, x0 + pw, y0 + ph, bgs[kind] || '#fbfaf5', 3);
      var t = function (s, yb, px, col) { B.textFit(s, cx, yb, pw - 0.06, px || PX, col || '#22252a'); };
      var rr = function (a, b, c2, d, col, lay) { B.rect(x0 + a * pw, y0 + b * ph, x0 + c2 * pw, y0 + d * ph, col, lay); };
      switch (kind) {
        case 'pi': t('PI', y0 + ph * 0.62, 0.05, sub[2]); t('3.14159', y0 + ph * 0.38); t('C = 2 PI R', y0 + ph * 0.18, 0.014); break;
        case 'graph': rr(0.12, 0.15, 0.14, 0.85, '#333'); rr(0.12, 0.15, 0.9, 0.17, '#333'); for (var gi = 0; gi < 8; gi++) rr(0.18 + gi * 0.09, 0.2 + gi * gi * 0.011, 0.24 + gi * 0.09, 0.25 + gi * gi * 0.011, '#c8323a'); t('Y = X2', y0 + ph * 0.86, 0.013); break;
        case 'shapes': rr(0.12, 0.55, 0.42, 0.85, '#2f6fb3'); for (var si = 0; si < 6; si++) rr(0.55 + si * 0.035, 0.55 + si * 0.05, 0.9 - si * 0.035, 0.6 + si * 0.05, '#c8323a'); B.icon('sun', cx, y0 + ph * 0.3, pw / 14); break;
        case 'times': for (var ti = 0; ti < 5; ti++) for (var tj = 0; tj < 5; tj++) rr(0.1 + tj * 0.16, 0.12 + ti * 0.14, 0.24 + tj * 0.16, 0.24 + ti * 0.14, (ti + tj) % 2 ? '#d7e3f4' : '#9fbfe6'); t('TIMES TABLES', y0 + ph * 0.86, 0.012); break;
        case 'sum': t('2 + 2 = 4', y0 + ph * 0.6, 0.02, sub[2]); t('A X B = B X A', y0 + ph * 0.35, 0.013); t('ALGEBRA', y0 + ph * 0.12, 0.016); break;
        case 'pythag': t('A2 + B2', y0 + ph * 0.6, 0.02, sub[2]); t('= C2', y0 + ph * 0.42, 0.02, sub[2]); t('PYTHAGORAS', y0 + ph * 0.15, 0.013); break;
        case 'books': case 'read': B.icon('book', cx, y0 + ph * 0.58, pw / 15); t(kind === 'read' ? 'READ EVERY DAY' : 'READING', y0 + ph * 0.18, 0.013); break;
        case 'quote': t('TO BE', y0 + ph * 0.66, 0.02, sub[2]); t('OR NOT', y0 + ph * 0.48, 0.02, sub[2]); t('TO BE', y0 + ph * 0.3, 0.02, sub[2]); t('HAMLET', y0 + ph * 0.1, 0.012); break;
        case 'poetry': t('POETRY', y0 + ph * 0.72, 0.022, sub[2]); for (var pl = 0; pl < 5; pl++) rr(0.12, 0.2 + pl * 0.09, 0.88 - (pl % 2) * 0.2, 0.23 + pl * 0.09, '#9a9a9a'); break;
        case 'punct': t('. , ! ? : ;', y0 + ph * 0.55, 0.02, sub[2]); t('PUNCTUATION', y0 + ph * 0.2, 0.012); break;
        case 'shakes': t('WILLIAM', y0 + ph * 0.66, 0.016); t('SHAKESPEARE', y0 + ph * 0.48, 0.016, sub[2]); t('1564-1616', y0 + ph * 0.2, 0.012); break;
        case 'timeline': rr(0.08, 0.48, 0.92, 0.52, '#333'); ['1066', '1588', '1914', '1969'].forEach(function (d, k) { var xx = 0.14 + k * 0.24; rr(xx, 0.44, xx + 0.03, 0.56, '#8c2d19'); B.textFit(d, x0 + (xx + 0.015) * pw, y0 + ph * (k % 2 ? 0.25 : 0.65), pw / 4.5, 0.011, '#22252a'); }); break;
        case 'titanic': B.icon('ship', cx, y0 + ph * 0.58, pw / 14); t('TITANIC', y0 + ph * 0.24, 0.016, sub[2]); t('BELFAST 1912', y0 + ph * 0.08, 0.011); break;
        case 'ww1': rr(0.1, 0.5, 0.9, 0.85, '#7d8b5b'); t('1914-1918', y0 + ph * 0.32, 0.016, sub[2]); t('THE GREAT WAR', y0 + ph * 0.12, 0.011); break;
        case 'castle': for (var ck = 0; ck < 5; ck++) rr(0.12 + ck * 0.16, 0.7, 0.2 + ck * 0.16, 0.8, '#8a8a85'); rr(0.12, 0.3, 0.84, 0.7, '#9b9b95'); rr(0.42, 0.3, 0.54, 0.5, '#3a3a36', 5); t('CASTLES', y0 + ph * 0.1, 0.014); break;
        case 'tudors': t('THE', y0 + ph * 0.7, 0.016); t('TUDORS', y0 + ph * 0.5, 0.02, sub[2]); t('1485-1603', y0 + ph * 0.2, 0.012); break;
        case 'source': t('SOURCE', y0 + ph * 0.7, 0.016, sub[2]); t('WHO? WHEN?', y0 + ph * 0.45, 0.012); t('WHY?', y0 + ph * 0.25, 0.012); break;
        case 'world': B.icon('globe', cx, y0 + ph * 0.55, pw / 12); t('OUR WORLD', y0 + ph * 0.12, 0.013); break;
        case 'compass': t('N', y0 + ph * 0.75, 0.02, '#c8323a'); t('W     E', y0 + ph * 0.48, 0.02); t('S', y0 + ph * 0.2, 0.02); rr(0.48, 0.3, 0.52, 0.72, '#333', 5); break;
        case 'volcano': for (var vk = 0; vk < 8; vk++) rr(0.1 + vk * 0.05, 0.15 + vk * 0.07, 0.9 - vk * 0.05, 0.22 + vk * 0.07, vk > 5 ? '#e07b28' : '#6b4a35'); t('VOLCANOES', y0 + ph * 0.82, 0.013); break;
        case 'river': for (var rk = 0; rk < 8; rk++) rr(0.2 + (rk % 3) * 0.12, 0.1 + rk * 0.09, 0.4 + (rk % 3) * 0.12, 0.19 + rk * 0.09, '#2f6fb3'); t('RIVERS', y0 + ph * 0.86, 0.013); break;
        case 'weather': B.icon('sun', cx, y0 + ph * 0.58, pw / 14); t('WEATHER', y0 + ph * 0.16, 0.014); break;
        case 'erne': rr(0.15, 0.3, 0.85, 0.7, '#2f6fb3'); rr(0.4, 0.45, 0.55, 0.55, '#3c9a4e', 5); t('LOUGH ERNE', y0 + ph * 0.1, 0.012); break;
        case 'france': rr(0.1, 0.4, 0.37, 0.85, '#0055a4'); rr(0.37, 0.4, 0.63, 0.85, '#ffffff'); rr(0.63, 0.4, 0.9, 0.85, '#ef4135'); t('FRANCAIS', y0 + ph * 0.15, 0.013); break;
        case 'spain': rr(0.1, 0.4, 0.9, 0.52, '#aa151b'); rr(0.1, 0.52, 0.9, 0.73, '#f1bf00'); rr(0.1, 0.73, 0.9, 0.85, '#aa151b'); t('ESPANOL', y0 + ph * 0.15, 0.013); break;
        case 'germany': rr(0.1, 0.7, 0.9, 0.85, '#000000'); rr(0.1, 0.55, 0.9, 0.7, '#dd0000'); rr(0.1, 0.4, 0.9, 0.55, '#ffce00'); t('DEUTSCH', y0 + ph * 0.15, 0.013); break;
        case 'bonjour': t('BONJOUR!', y0 + ph * 0.55, 0.018, '#0055a4'); t('SALUT', y0 + ph * 0.25, 0.013); break;
        case 'hola': t('HOLA!', y0 + ph * 0.55, 0.02, '#aa151b'); t('BUENOS DIAS', y0 + ph * 0.25, 0.012); break;
        case 'hallo': t('HALLO!', y0 + ph * 0.55, 0.02, '#222'); t('GUTEN TAG', y0 + ph * 0.25, 0.012); break;
        case 'ethics': t('ETHICS', y0 + ph * 0.55, 0.02, sub[2]); t('RIGHT OR WRONG?', y0 + ph * 0.25, 0.011); break;
        case 'belief': t('BELIEF', y0 + ph * 0.55, 0.02, sub[2]); t('WORLD FAITHS', y0 + ph * 0.25, 0.011); break;
        case 'respect': t('RESPECT', y0 + ph * 0.55, 0.019, sub[2]); t('FOR ALL', y0 + ph * 0.25, 0.013); break;
        case 'philos': t('WHAT IS', y0 + ph * 0.66, 0.015); t('TRUTH?', y0 + ph * 0.46, 0.02, sub[2]); t('PHILOSOPHY', y0 + ph * 0.15, 0.011); break;
        case 'golden': t('TREAT OTHERS', y0 + ph * 0.6, 0.011); t('AS YOU WOULD', y0 + ph * 0.42, 0.011); t('BE TREATED', y0 + ph * 0.24, 0.011, sub[2]); break;
        case 'big': t('BIG', y0 + ph * 0.6, 0.02, sub[2]); t('QUESTIONS', y0 + ph * 0.36, 0.015); break;
        case 'cell': for (var ce = 0; ce < 6; ce++) rr(0.2 + ce * 0.02, 0.25 + ce * 0.02, 0.8 - ce * 0.02, 0.8 - ce * 0.02, ce % 2 ? '#a7d58e' : '#7fbf62'); rr(0.42, 0.45, 0.58, 0.6, '#7b4bb0', 5); t('THE CELL', y0 + ph * 0.08, 0.013); break;
        case 'dna': for (var dk = 0; dk < 9; dk++) { var ox = Math.sin(dk * 0.8) * 0.25; rr(0.5 - Math.abs(ox) - 0.03, 0.12 + dk * 0.08, 0.5 + Math.abs(ox) + 0.03, 0.15 + dk * 0.08, dk % 2 ? '#2f6fb3' : '#c8323a'); } t('DNA', y0 + ph * 0.86, 0.013); break;
        case 'safety': case 'safety2': B.icon('warn', cx, y0 + ph * 0.6, pw / 13); t(kind === 'safety' ? 'WEAR GOGGLES' : 'SAFETY FIRST', y0 + ph * 0.15, 0.012); break;
        case 'plant': B.icon('plant', cx, y0 + ph * 0.58, pw / 11); t('PHOTOSYNTHESIS', y0 + ph * 0.12, 0.009); break;
        case 'heart': B.icon('heart', cx, y0 + ph * 0.58, pw / 13); t(sub[1] === 'BIOLOGY' ? 'THE HEART' : 'FITNESS', y0 + ph * 0.15, 0.013); break;
        case 'periodic': for (var pr = 0; pr < 6; pr++) for (var pc = 0; pc < 9; pc++) { if (pr < 2 && pc > 0 && pc < 8) continue; rr(0.06 + pc * 0.098, 0.25 + (5 - pr) * 0.1, 0.15 + pc * 0.098, 0.34 + (5 - pr) * 0.1, ['#f4a261', '#e9c46a', '#8ecae6', '#90be6d', '#cdb4db', '#ffafcc'][(pc + pr) % 6]); } t('PERIODIC TABLE', y0 + ph * 0.08, 0.009); break;
        case 'flask': B.icon('flask', cx, y0 + ph * 0.58, pw / 11); t('REACTIONS', y0 + ph * 0.15, 0.013); break;
        case 'water': t('H2O', y0 + ph * 0.55, 0.026, '#2f6fb3'); t('WATER', y0 + ph * 0.2, 0.014); break;
        case 'atom': B.icon('atom', cx, y0 + ph * 0.58, pw / 14); t('THE ATOM', y0 + ph * 0.15, 0.013); break;
        case 'ph': for (var pk = 0; pk < 7; pk++) rr(0.08 + pk * 0.12, 0.4, 0.2 + pk * 0.12, 0.7, ['#d62828', '#f77f00', '#fcbf49', '#90be6d', '#43aa8b', '#277da1', '#5a189a'][pk]); t('PH SCALE', y0 + ph * 0.15, 0.013); break;
        case 'emc2': t('E = MC2', y0 + ph * 0.55, 0.02, sub[2]); t('EINSTEIN', y0 + ph * 0.2, 0.013); break;
        case 'circuit': rr(0.15, 0.3, 0.85, 0.33, '#333'); rr(0.15, 0.7, 0.85, 0.73, '#333'); rr(0.15, 0.3, 0.18, 0.73, '#333'); rr(0.82, 0.3, 0.85, 0.73, '#333'); rr(0.42, 0.66, 0.58, 0.77, '#f2c230', 5); t('CIRCUITS', y0 + ph * 0.08, 0.013); break;
        case 'wave': for (var wk = 0; wk < 14; wk++) rr(0.08 + wk * 0.06, 0.5 + Math.sin(wk * 0.9) * 0.18, 0.14 + wk * 0.06, 0.55 + Math.sin(wk * 0.9) * 0.18, '#2f6fb3'); t('WAVES', y0 + ph * 0.1, 0.013); break;
        case 'ohm': t('V = I X R', y0 + ph * 0.55, 0.018, sub[2]); t('OHMS LAW', y0 + ph * 0.2, 0.013); break;
        case 'bars': for (var bk = 0; bk < 5; bk++) rr(0.12 + bk * 0.16, 0.18, 0.24 + bk * 0.16, 0.25 + bk * 0.12, '#2a9d8f'); t('SALES', y0 + ph * 0.86, 0.013); break;
        case 'profit': t('PROFIT =', y0 + ph * 0.62, 0.014, sub[2]); t('REVENUE -', y0 + ph * 0.42, 0.013); t('COSTS', y0 + ph * 0.24, 0.013); break;
        case 'pound': t('SAVE', y0 + ph * 0.55, 0.022, '#2a9d8f'); t('BUDGET', y0 + ph * 0.25, 0.014); break;
        case 'swot': rr(0.1, 0.5, 0.48, 0.88, '#90be6d'); rr(0.52, 0.5, 0.9, 0.88, '#f94144'); rr(0.1, 0.12, 0.48, 0.48, '#277da1'); rr(0.52, 0.12, 0.9, 0.48, '#f9c74f'); t('S W', y0 + ph * 0.6, 0.018, '#fff'); t('O T', y0 + ph * 0.22, 0.018, '#fff'); break;
        case 'market': t('MARKETING', y0 + ph * 0.6, 0.013, sub[2]); t('4 PS', y0 + ph * 0.3, 0.018); break;
        case 'pie': for (var pi2 = 0; pi2 < 6; pi2++) rr(0.2 + pi2 * 0.02, 0.2 + pi2 * 0.1, 0.8 - pi2 * 0.02, 0.3 + pi2 * 0.1, ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51', '#264653'][pi2]); break;
        case 'binary': ['01000101', '01010010', '01000111', '01010011'].forEach(function (bn, k) { t(bn, y0 + ph * (0.7 - k * 0.17), 0.012, '#39ff14'); }); break;
        case 'python': t('PRINT(', y0 + ph * 0.66, 0.014, '#ffd43b'); t("'HELLO'", y0 + ph * 0.48, 0.014, '#ffffff'); t(')', y0 + ph * 0.3, 0.014, '#ffd43b'); t('PYTHON', y0 + ph * 0.1, 0.012, '#4b8bbe'); break;
        case 'cyber': B.icon('pc', cx, y0 + ph * 0.6, pw / 13); t('STAY SAFE', y0 + ph * 0.24, 0.012, '#39ff14'); t('ONLINE', y0 + ph * 0.1, 0.012, '#39ff14'); break;
        case 'flow': rr(0.3, 0.75, 0.7, 0.88, '#90be6d'); rr(0.48, 0.65, 0.52, 0.75, '#333'); rr(0.25, 0.45, 0.75, 0.65, '#8ecae6'); rr(0.48, 0.35, 0.52, 0.45, '#333'); rr(0.3, 0.12, 0.7, 0.35, '#f4a261'); break;
        case 'cpu': B.icon('pc', cx, y0 + ph * 0.6, pw / 13); t('INPUT', y0 + ph * 0.3, 0.011); t('PROCESS OUTPUT', y0 + ph * 0.14, 0.009); break;
        case 'hex': t('0X1F', y0 + ph * 0.6, 0.02, '#39ff14'); t('HEXADECIMAL', y0 + ph * 0.2, 0.01, '#39ff14'); break;
        case 'stave': for (var sl = 0; sl < 5; sl++) rr(0.06, 0.4 + sl * 0.07, 0.94, 0.41 + sl * 0.07, '#222'); B.icon('note', x0 + pw * 0.3, y0 + ph * 0.6, pw / 18); B.icon('note', x0 + pw * 0.65, y0 + ph * 0.56, pw / 18); t('TREBLE CLEF', y0 + ph * 0.1, 0.011); break;
        case 'keys': for (var kk = 0; kk < 8; kk++) rr(0.08 + kk * 0.105, 0.3, 0.17 + kk * 0.105, 0.75, '#fdfcf7'); for (var kb = 0; kb < 7; kb++) if (kb !== 2 && kb !== 6) rr(0.15 + kb * 0.105, 0.5, 0.2 + kb * 0.105, 0.75, '#111', 5); rr(0.06, 0.29, 0.94, 0.3, '#111'); t('C D E F G A B C', y0 + ph * 0.12, 0.008); break;
        case 'notes': B.icon('note', cx, y0 + ph * 0.58, pw / 11); t('MUSIC', y0 + ph * 0.15, 0.015); break;
        case 'guitar': rr(0.42, 0.45, 0.58, 0.9, '#6b4a35'); rr(0.3, 0.12, 0.7, 0.45, '#b5651d'); rr(0.45, 0.25, 0.55, 0.33, '#222', 5); break;
        case 'rhythm': t('1 + 2 + 3 + 4 +', y0 + ph * 0.55, 0.01, sub[2]); t('RHYTHM', y0 + ph * 0.2, 0.014); break;
        case 'dynamics': t('PP P MF F FF', y0 + ph * 0.55, 0.011, sub[2]); t('DYNAMICS', y0 + ph * 0.2, 0.013); break;
        case 'wheel': ['#e63946', '#f77f00', '#fcbf49', '#90be6d', '#277da1', '#7b4bb0'].forEach(function (col, k) { rr(0.12 + (k % 3) * 0.26, 0.5 - Math.floor(k / 3) * 0.3, 0.36 + (k % 3) * 0.26, 0.76 - Math.floor(k / 3) * 0.3, col); }); t('COLOUR', y0 + ph * 0.06, 0.013); break;
        case 'paint1': case 'paint2': case 'paint3': case 'paint4': var pal = [['#264653', '#2a9d8f', '#e9c46a', '#f4a261'], ['#003049', '#d62828', '#f77f00', '#fcbf49'], ['#5f0f40', '#9a031e', '#fb8b24', '#0f4c5c'], ['#1b4332', '#52b788', '#d8f3dc', '#081c15']][+kind.slice(-1) - 1];
          for (var pa = 0; pa < 7; pa++) rr(0.06 + ((pa * 37) % 60) / 100, 0.06 + ((pa * 53) % 62) / 100, 0.3 + ((pa * 37) % 60) / 100, 0.3 + ((pa * 53) % 62) / 100, pal[pa % 4]); break;
        case 'create': t('CREATE', y0 + ph * 0.55, 0.019, sub[2]); t('EXPLORE', y0 + ph * 0.25, 0.013); break;
        case 'eatwell': [['#90be6d', 0.1, 0.5, 0.5, 0.88], ['#f9c74f', 0.5, 0.5, 0.9, 0.88], ['#f94144', 0.1, 0.12, 0.5, 0.5], ['#277da1', 0.5, 0.12, 0.9, 0.5]].forEach(function (q) { rr(q[1], q[2], q[3], q[4], q[0]); }); t('EATWELL', y0 + ph * 0.44, 0.012, '#fff'); break;
        case 'hygiene': t('WASH', y0 + ph * 0.62, 0.02, sub[2]); t('YOUR HANDS', y0 + ph * 0.36, 0.012); break;
        case 'fruit': rr(0.15, 0.4, 0.4, 0.65, '#e63946'); rr(0.5, 0.4, 0.75, 0.65, '#f77f00'); rr(0.32, 0.6, 0.38, 0.7, '#3c9a4e'); t('5 A DAY', y0 + ph * 0.15, 0.015); break;
        case 'water5': t('DRINK', y0 + ph * 0.6, 0.018, '#2f6fb3'); t('WATER', y0 + ph * 0.32, 0.018, '#2f6fb3'); break;
        case 'knife': rr(0.2, 0.45, 0.7, 0.52, '#b7bcc1'); rr(0.7, 0.44, 0.85, 0.53, '#333'); t('KNIFE SKILLS', y0 + ph * 0.15, 0.011); break;
        case 'cook': t('COOK', y0 + ph * 0.55, 0.022, sub[2]); t('TASTE SHARE', y0 + ph * 0.25, 0.011); break;
        case 'gear': B.icon('gear', cx, y0 + ph * 0.58, pw / 11); t('MECHANISMS', y0 + ph * 0.15, 0.011); break;
        case 'measure': t('MEASURE TWICE', y0 + ph * 0.6, 0.011, sub[2]); t('CUT ONCE', y0 + ph * 0.36, 0.014); break;
        case 'tools': rr(0.15, 0.6, 0.85, 0.66, '#6b4a35'); rr(0.7, 0.55, 0.85, 0.72, '#555'); rr(0.2, 0.25, 0.3, 0.45, '#c8323a'); rr(0.24, 0.45, 0.26, 0.55, '#555'); t('TOOLS', y0 + ph * 0.08, 0.013); break;
        case 'cad': B.icon('pc', cx, y0 + ph * 0.6, pw / 13); t('CAD / CAM', y0 + ph * 0.18, 0.013); break;
        case 'move': t('MOVE', y0 + ph * 0.6, 0.022, sub[2]); t('MORE', y0 + ph * 0.3, 0.022, sub[2]); break;
        case 'rugby': B.icon('ball', cx, y0 + ph * 0.58, pw / 11); t('ERGS RUGBY', y0 + ph * 0.15, 0.012); break;
        case 'muscle': t('MUSCLES', y0 + ph * 0.6, 0.016, sub[2]); t('BONES', y0 + ph * 0.32, 0.016); break;
        case 'team': t('TEAM', y0 + ph * 0.6, 0.022, sub[2]); t('WORK', y0 + ph * 0.3, 0.022); break;
        case 'mind': t('GROWTH', y0 + ph * 0.6, 0.016, sub[2]); t('MINDSET', y0 + ph * 0.36, 0.016); break;
        case 'youcan': t('YOU CAN', y0 + ph * 0.6, 0.018, sub[2]); t('DO IT!', y0 + ph * 0.32, 0.018); break;
        case 'ask': t('ASK', y0 + ph * 0.6, 0.024, sub[2]); t('QUESTIONS', y0 + ph * 0.3, 0.013); break;
        case 'plan': t('PLAN', y0 + ph * 0.66, 0.018); t('DO', y0 + ph * 0.44, 0.018, sub[2]); t('REVIEW', y0 + ph * 0.2, 0.016); break;
        case 'ucas': t('UCAS', y0 + ph * 0.55, 0.024, sub[2]); t('NEXT STEPS', y0 + ph * 0.25, 0.012); break;
        case 'study': t('STUDY', y0 + ph * 0.6, 0.02, sub[2]); t('SMART', y0 + ph * 0.3, 0.02); break;
        default: t(kind.toUpperCase(), mid, 0.015, sub[2]);
      }
    }
    function board(base, nx, nz, w, title, list) {
      var h = 1.15, y0 = y + 1.0, Bd = new Board(base, nx, nz, w, h, y0);
      Bd.rect(0, 0, w, h, '#1e2127', 0);                        // the border
      Bd.rect(0.03, 0.03, w - 0.03, h - 0.03, title ? '#e9e4d6' : '#d9d2c0', 1);   // the pinboard
      var top = h - 0.03;
      if (title) { Bd.rect(0.03, h - 0.24, w - 0.03, h - 0.03, DEPT, 2); Bd.textFit(title, w / 2, h - 0.2, w - 0.2, 0.03, '#ffffff'); top = h - 0.27; }
      var n = Math.max(1, Math.floor((w - 0.06) / 0.62)), pw = Math.min(0.52, (w - 0.1) / n - 0.08), ph = Math.min(0.72, top - 0.12), gap = (w - n * pw) / (n + 1);
      for (var k = 0; k < n; k++) poster(Bd, list[(k + seed + made) % list.length], gap + k * (pw + gap), (top - ph) / 2 + 0.02, pw, ph);
      made += n;
    }
    // ---- where they go: the back wall, then each side wall ----
    var mid = at(o, Lr / 2, 0);
    // back wall: from the room's middle line towards the back
    (function () { var tb = face(mid[0], mid[1], o.f[0], o.f[1]); if (tb === null) return;
      var w = Math.min(4.2, Wd - 1.4); if (w < 1.4) return;
      var nx = -o.f[0], nz = -o.f[1], ux = o.s[0], uz = o.s[1];
      for (var tries = 0; tries < 3 && w >= 1.4; tries++, w -= 0.8) {
        var ok = [-w / 2, -w / 4, 0, w / 4, w / 2].every(function (dv) { var t = face(mid[0] + ux * dv, mid[1] + uz * dv, o.f[0], o.f[1]); return t !== null && Math.abs(t - tb) < 0.06; });
        if (!ok) continue;
        var base = [mid[0] + o.f[0] * (tb - 0.005), mid[1] + o.f[1] * (tb - 0.005)];
        board(base, nx, nz, w, sub[1], sub[3]); return; }
    })();
    // side walls: boards 1.9 m wide, wherever a stretch of solid wall takes one
    [1, -1].forEach(function (sg) {
      var dx = o.s[0] * sg, dz = o.s[1] * sg, nx = -dx, nz = -dz, ux = o.f[0], uz = o.f[1], placed = 0;
      for (var u = 1.6; u + 1.1 < Lr - 0.4 && placed < 2; u += 0.5) {
        var c0 = at(o, u, 0), tc = face(c0[0], c0[1], dx, dz); if (tc === null) continue;
        var ok = [-0.95, -0.5, 0, 0.5, 0.95].every(function (du) { var p = at(o, u + du, 0), t = face(p[0], p[1], dx, dz); return t !== null && Math.abs(t - tc) < 0.06; });
        if (!ok) continue;
        var base = [c0[0] + dx * (tc - 0.005), c0[1] + dz * (tc - 0.005)];
        // (the board's x runs along +u when the wall is on the -s side; flip so posters read left to right from inside)
        board(base, nx, nz, 1.9, placed === 0 && sg > 0 ? sub[1] : null, sub[3]);
        placed++; u += 2.4;
      }
    });
  };
})(window.BC = window.BC || {});
