/* Trees as the architects' walkthrough renders them: broadleaf trees with a real trunk dividing into limbs, branches and twigs,
   and a dense crown of thousands of small leaves, each lit with the crown (dark inside and underneath, bright and yellower on top,
   the sun glowing through at the edges). A few shared tree meshes (several species shapes, three levels of detail) are drawn at
   every tree's place: full leaves close by, bigger leaf sprays further off, a light version on the horizon. */
(function (BC) {
  'use strict';
  var M4 = BC.M4;
  function rng(seed) { var s = (seed * 2654435761) >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function len(a) { return Math.hypot(a[0], a[1], a[2]); }
  function nrm(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function sstep(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function hx(h) { var v = parseInt(h.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; }
  var LEAF = 13, BARK = 14;

  function Mesh() { this.p = []; this.n = []; this.c = []; this.m = []; this.count = 0; }
  Mesh.prototype.v = function (p, n, c, m, a) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2], a || 0); this.m.push(m); this.count++; };

  // a tapered limb from a (radius ra) to b (radius rb)
  function limb(M, a, b, ra, rb, col, sides) {
    var ax = nrm(sub(b, a)), up = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = nrm(cross(ax, up)), w = cross(ax, u), ring = [];
    for (var i = 0; i <= sides; i++) { var t = i / sides * Math.PI * 2, d = add(mul(u, Math.cos(t)), mul(w, Math.sin(t))); ring.push(d); }
    for (i = 0; i < sides; i++) {
      var d0 = ring[i], d1 = ring[i + 1];
      var p00 = add(a, mul(d0, ra)), p01 = add(a, mul(d1, ra)), p10 = add(b, mul(d0, rb)), p11 = add(b, mul(d1, rb));
      M.v(p00, d0, col, BARK); M.v(p10, d0, col, BARK); M.v(p11, d1, col, BARK);
      M.v(p00, d0, col, BARK); M.v(p11, d1, col, BARK); M.v(p01, d1, col, BARK);
    }
  }
  // a lumpy ball of dark inner foliage (stops the eye seeing sky through the middle of the crown)
  function blob(M, c, r, col, seg, rows) {
    seg = seg || 6; rows = rows || 4;
    function P(i, j) { var th = j / rows * Math.PI, ph = i / seg * Math.PI * 2, d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; return [add(c, [d[0] * r, d[1] * r * 0.85, d[2] * r]), d]; }
    for (var j = 0; j < rows; j++) for (var i = 0; i < seg; i++) {
      var a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1);
      M.v(a[0], a[1], col, LEAF); M.v(d[0], d[1], col, LEAF); M.v(b[0], b[1], col, LEAF);
      M.v(a[0], a[1], col, LEAF); M.v(e[0], e[1], col, LEAF); M.v(d[0], d[1], col, LEAF);
    }
  }

  // ---- one tree's structure: trunk, limbs, branches, twigs; the leaf clusters at the twigs ----
  function skeleton(sp, seed) {
    var R = rng(seed), H = sp.H, CY = H * sp.cy, CRX = H * sp.rx, CRY = H * sp.ry, segs = [], clusters = [], inner = [];
    var C = [0, CY, 0];
    function inEnv(p) { var q = [(p[0]) / CRX, (p[1] - CY) / CRY, (p[2]) / CRX]; return len(q); }
    function toEnv(p, k) { var d = sub(p, C), q = inEnv(p) || 1e-3; return add(C, mul(d, k / q)); }
    // trunk and leader, gently leaning and curving
    var lean = [(R() - 0.5) * 0.06 * H, 0, (R() - 0.5) * 0.06 * H], base = [0, -0.4, 0], fork = [lean[0] * 0.5, H * sp.fork, lean[2] * 0.5];
    var rT = sp.rT * H;
    segs.push([base, [lean[0] * 0.15, H * sp.fork * 0.5, lean[2] * 0.15], rT * 1.18, rT * 0.98, 0], [[lean[0] * 0.15, H * sp.fork * 0.5, lean[2] * 0.15], fork, rT * 0.98, rT * 0.85, 0]);
    var top = [lean[0], CY + CRY * 0.72, lean[2]];
    if (sp.leader) segs.push([fork, mix(fork, top, 0.5), rT * 0.8, rT * 0.55, 1], [mix(fork, top, 0.5), top, rT * 0.55, rT * 0.2, 1]);
    clusters.push([top, 0.95, 0]);
    var NL = sp.limbs + Math.floor(R() * 2), a0 = R() * 6.283;
    for (var i = 0; i < NL; i++) {
      var az = a0 + i / NL * 6.283 + (R() - 0.5) * 0.7, el = sp.el + (R() - 0.5) * 0.5;
      var at = sp.leader ? mix(fork, top, R() * 0.55) : add(fork, [(R() - 0.5) * 0.3, R() * 0.4, (R() - 0.5) * 0.3]);
      var dir = nrm([Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)]);
      var end = toEnv(add(at, mul(dir, H)), 0.7 + R() * 0.12), mid = add(mix(at, end, 0.5), [0, (R() - 0.2) * 0.06 * H, 0]);
      var r0 = rT * (sp.leader ? 0.5 : 0.68) * (0.8 + R() * 0.3);
      segs.push([at, mid, r0, r0 * 0.68, 1], [mid, end, r0 * 0.68, r0 * 0.4, 1]);
      inner.push([mix(at, end, 0.75), 0.55]);
      clusters.push([end, 0.9 + R() * 0.25, 1], [mix(at, end, 0.55 + R() * 0.15), 0.85 + R() * 0.2, 1], [mix(mid, end, 0.5), 0.8, 1]);
      var NB = sp.br + Math.floor(R() * 2);
      for (var j = 0; j < NB; j++) {
        var t = 0.35 + 0.6 * (j + R() * 0.6) / NB, from = t < 0.5 ? mix(at, mid, t * 2) : mix(mid, end, (t - 0.5) * 2);
        var bd = nrm(add(add(dir, mul(nrm([R() - 0.5, R() * 0.9 - 0.15, R() - 0.5]), 1.1)), mul(nrm(sub(from, C)), 0.6)));
        var bend = toEnv(add(from, mul(bd, H)), 0.86 + R() * 0.14), bmid = mix(from, bend, 0.55);
        var rb = r0 * 0.4 * (1 - t * 0.4);
        segs.push([from, bmid, rb, rb * 0.65, 2], [bmid, bend, rb * 0.65, rb * 0.3, 2]);
        clusters.push([bend, 0.8 + R() * 0.3, 2], [mix(bmid, bend, 0.3 + R() * 0.3), 0.6 + R() * 0.25, 2]);
        var NT = 2 + Math.floor(R() * 2);
        for (var k = 0; k < NT; k++) {   // twigs filling out the shell
          var f2 = mix(from, bend, 0.35 + R() * 0.6), td = nrm(add(nrm(sub(f2, C)), mul(nrm([R() - 0.5, R() - 0.3, R() - 0.5]), 0.8)));
          var tend = toEnv(add(f2, mul(td, H)), 0.9 + R() * 0.16);
          if (len(sub(tend, f2)) > H * 0.25) tend = add(f2, mul(nrm(sub(tend, f2)), H * 0.25));
          segs.push([f2, tend, rb * 0.35, 0.012 * H / 10, 3]);
          clusters.push([tend, 0.55 + R() * 0.3, 3]);
        }
      }
    }
    return { segs: segs, clusters: clusters, inner: inner, C: C, CRX: CRX, CRY: CRY, H: H, inEnv: inEnv };
  }

  // ---- leaves on the skeleton, at a level of detail ----
  var GREENS = ['#4f6d33', '#46622f', '#5a7838', '#3f5b2b', '#5f7d3c', '#4b6830'].map(hx);   // (v181: deeper, richer greens - the aerial photograph's woods are far less yellow than the old olive set)
  function build(sp, seed, lod) {
    var S = skeleton(sp, seed), R = rng(seed * 7 + lod), M = new Mesh(), H = S.H;
    var bark = hx(sp.bark), sides = [7, 5, 4][lod];
    S.segs.forEach(function (s) {
      if (lod === 1 && s[4] >= 3) return; if (lod === 2 && s[4] >= 2) return;
      limb(M, s[0], s[1], s[2], Math.max(s[3], 0.006 * H), mix(bark, [0.18, 0.15, 0.12], s[4] * 0.12), sides);
    });
    // the crown as a few dozen rounded puffs of foliage, as a painter blocks a tree in: each puff a solid ball of leaves lit as a
    //  ball (bright on top and towards the sun, darker underneath and deep inside the crown), its edge broken up by a shell of
    //  leaf cards lying over its surface - one green for the whole tree, so the crown reads as one clean shape, not a scatter
    var CS = [sp.card, sp.card * 1.8, sp.card * 3.2][lod], LC = [1, 1 / 3.24, 1 / 10.24][lod], lev = lod;
    var sunTop = hx('#8fa35a'), g0 = GREENS[(seed * 7) % GREENS.length];
    if (sp.H <= 3) blob(M, S.C, S.CRX * 0.8, mul(g0, 0.78), lod === 2 ? 5 : 7, lod === 2 ? 3 : 4);
    S.clusters.forEach(function (cl) {
      if (lod > 0 && cl[2] >= 3) return;
      var c = cl[0], rc = cl[1] * H * sp.clr * (0.8 + R() * 0.4) * (lod > 0 && cl[2] === 2 ? 1.2 : 1);
      var cOut = nrm(sub(c, S.C)), qq = S.inEnv(c), yv = (c[1] - S.C[1]) / S.CRY;
      var tone = (0.66 + 0.34 * sstep(0.25, 1.0, qq)) * (0.8 + 0.2 * sstep(-0.9, 0.6, yv));
      var pc = mul(mix(g0, sunTop, 0.13 * sstep(0.2, 1.0, yv) * sstep(0.7, 1.05, qq)), tone * (0.96 + R() * 0.08));
      // (the puff's body, a shade darker - depth under the leaves: for the main puffs only (the twigs' small ones are all leaf), and
      //  one for a whole bush)
      if (sp.H > 3 && cl[2] <= (lod === 0 ? 2 : 1)) blob(M, c, rc * 0.6, mul(pc, 0.8), lod === 0 ? 6 : 5, lod === 0 ? 4 : 3);
      var n = Math.max(1, Math.round(sp.dens * rc * rc * LC * 0.72 * (0.9 + R() * 0.2)));
      for (var i = 0; i < n; i++) {
        var d = nrm(add(nrm([R() * 2 - 1, R() * 2 - 1, R() * 2 - 1]), mul(cOut, 0.45)));
        var p = add(c, mul(d, rc * (0.62 + 0.34 * R())));
        var q = S.inEnv(p); if (q > 1.2) p = add(S.C, mul(sub(p, S.C), 1.2 / q));
        var pn = nrm(add(d, mul(nrm([R() - 0.5, R() - 0.5, R() - 0.5]), 0.5)));   // (the card lies over the puff, loosely)
        var tq = nrm(cross(pn, Math.abs(pn[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), rot = R() * 6.283;
        tq = nrm(add(mul(tq, Math.cos(rot)), mul(cross(pn, tq), Math.sin(rot)))); var b = cross(pn, tq);
        var h = CS * (0.85 + R() * 0.3) * 0.5;
        var col = mul(pc, (0.9 + 0.12 * sstep(-0.7, 0.7, d[1])) * (0.98 + R() * 0.04));
        var nn = nrm(add(mul(d, 0.72), mul(nrm(sub(p, S.C)), 0.28)));
        var P0 = add(add(p, mul(tq, -h)), mul(b, -h)), P1 = add(add(p, mul(tq, h)), mul(b, -h)), P2 = add(add(p, mul(tq, h)), mul(b, h)), P3 = add(add(p, mul(tq, -h)), mul(b, h));
        V(P0, 0, 0, nn, col); V(P1, 1, 0, nn, col); V(P2, 1, 1, nn, col); V(P0, 0, 0, nn, col); V(P2, 1, 1, nn, col); V(P3, 0, 1, nn, col);
      }
    });
    function V(P, u, v, nn, col) { M.v(P, nn, col, 13.05 + 0.4 * u, lev * 0.25 + v * 0.24); }
    return M;
  }

  // species shapes (H: height at scale 1; cy, rx, ry: the crown's centre and radii as fractions of the height)
  var SPECIES = {
    broad: { H: 12, cy: 0.6, rx: 0.4, ry: 0.36, fork: 0.36, rT: 0.026, limbs: 5, el: 0.55, br: 3, leader: false, card: 0.95, clr: 0.13, dens: 30, bark: '#5d5048' },
    oval:  { H: 13, cy: 0.62, rx: 0.3, ry: 0.36, fork: 0.24, rT: 0.022, limbs: 6, el: 0.75, br: 3, leader: true, card: 0.95, clr: 0.12, dens: 32, bark: '#625750' },
    shrub: { H: 1.1, cy: 0.5, rx: 0.62, ry: 0.42, fork: 0.05, rT: 0.03, limbs: 3, el: 0.4, br: 1, leader: false, card: 0.42, clr: 0.45, dens: 9, bark: '#4a3f36' },
    young: { H: 6.4, cy: 0.56, rx: 0.36, ry: 0.42, fork: 0.2, rT: 0.024, limbs: 5, el: 0.65, br: 3, leader: true, card: 0.72, clr: 0.15, dens: 55, bark: '#5a4e46' }
  };
  var KINDS = [['broad', 11], ['broad', 23], ['oval', 5], ['oval', 19], ['young', 3], ['young', 29]];

  // ---- the forest: meshes uploaded once, every tree drawn where it stands ----
  BC.Trees = function (R) {
    this.R = R; this.meshes = KINDS.map(function (k) { return [0, 1, 2].map(function (l) { return R.upload(build(SPECIES[k[0]], k[1], l)); }); });
    this.list = [];
  };
  // kind: 'broad'/'oval' (mature) or 'young'; s: scale on the species height
  // planting beds: shrubs baked into one mesh (a few hundred bushes of leaf cards, varied in size, turn and green)
  BC.Trees.prototype.shrubs = function (pts) {
    var self = this, R = this.R;
    if (R.instX && R.uploadInst) {   // (v187: drawn instanced - one bush mesh of each kind, drawn at each bush's place. Baked into one mesh
      //  the 5,000-odd hedgerow, woodland and bed bushes came to 14 million vertices, over 600 MB on the graphics card)
      var lists = [[], []]; pts.forEach(function (q, k) { var s = q[3] || 1; lists[k % 2].push([q[0], q[1], q[2], s, (k * 2.399) % 6.283, 0.85 + ((k * 0.618) % 1) * 0.3, 1.6 * s]); });
      this.shrubInst = [[0, 0, 45], [2, 45, 170]].map(function (L) { return [41, 77].map(function (seed, h) { if (!lists[h].length) return null;
        var I = R.uploadInst(lists[h], 24); I.band = [L[1], L[2]]; return { tpl: R.upload(build(SPECIES.shrub, seed, L[0])), I: I }; }); });
      return;
    }
    this.shrubMeshes = [[0, 0, 45], [2, 45, 170]].map(function (L) {   // (full leaves within 45 m; the light version to 170 m)
      var M = bake([build(SPECIES.shrub, 41, L[0]), build(SPECIES.shrub, 77, L[0])]); if (!M.count) return null;
      var me = self.R.uploadTiles(M, 24); me.band = [L[1], L[2]]; return me; });
    this.shrubMesh = this.shrubMeshes[0];
    function bake(tmpl) {   // (v181: into arrays sized once - pushing vertex by vertex into growing arrays took seconds at load)
      var N = 0; pts.forEach(function (q, k) { N += tmpl[k % 2].count; });
      var M = { p: new Float32Array(N * 3), n: new Float32Array(N * 3), c: new Float32Array(N * 4), m: new Float32Array(N), count: N }, w = 0;
      pts.forEach(function (q, k) {
        var T = tmpl[k % 2], s = q[3] || 1, a = (k * 2.399) % 6.283, ca = Math.cos(a), sa = Math.sin(a), tint = 0.85 + ((k * 0.618) % 1) * 0.3, Tp = T.p, Tn = T.n, Tc = T.c, Tm = T.m;
        for (var i = 0; i < T.count; i++, w++) {
          var x = Tp[i * 3], y = Tp[i * 3 + 1], z = Tp[i * 3 + 2], nx = Tn[i * 3], nz = Tn[i * 3 + 2];
          M.p[w * 3] = q[0] + (x * ca + z * sa) * s; M.p[w * 3 + 1] = q[1] + y * s; M.p[w * 3 + 2] = q[2] + (-x * sa + z * ca) * s;
          M.n[w * 3] = nx * ca + nz * sa; M.n[w * 3 + 1] = Tn[i * 3 + 1]; M.n[w * 3 + 2] = -nx * sa + nz * ca;
          M.c[w * 4] = Tc[i * 4] * tint; M.c[w * 4 + 1] = Tc[i * 4 + 1] * tint; M.c[w * 4 + 2] = Tc[i * 4 + 2] * tint; M.c[w * 4 + 3] = Tc[i * 4 + 3]; M.m[w] = Tm[i];
        }
      });
      return M; }
  };
  function rec(x, y, z, kind, s, k) {
    var ids = [], i; for (i = 0; i < KINDS.length; i++) if (KINDS[i][0] === kind || (kind === 'mature' && KINDS[i][0] !== 'young')) ids.push(i);
    var v = ids[(k >>> 0) % ids.length], sp = SPECIES[KINDS[v][0]], yaw = ((k * 2.399) % 6.283);
    var r = rng(k * 13 + 7), tint = [0.9 + r() * 0.16, 0.94 + r() * 0.1, 0.88 + r() * 0.16, 1];   // tree-to-tree variety
    var m = M4.trs(x, y, z, yaw, s, s, s); m._n3 = M4.normal3(m);
    return { x: x, y: y, z: z, v: v, s: s, yaw: yaw, r: sp.H * s * 0.5, cy: y + sp.H * sp.cy * s, m: m, tint: tint };
  }
  BC.Trees.prototype.add = function (x, y, z, kind, s, k) { this.list.push(rec(x, y, z, kind, s, k)); };
  // ---- the country round about: thousands of trees in 48 m patches. A far patch is one merged mesh of simple trees - a trunk and
  //  a crown of four crossed cards, each card a lumpy silhouette of foliage cut out in the shader ("impostors"); as you come within
  //  130 m of a patch its trees are drawn one by one, in full, like the estate's own ----
  function impostor(M, t) {
    var sp = SPECIES[KINDS[t.v][0]], H = sp.H * t.s, cy = t.cy, rx = H * sp.rx * 1.08, ry = H * sp.ry * 1.12, rT = sp.rT * H;
    var R = rng(t.x * 7.1 + t.z * 3.3), g = GREENS[Math.floor(R() * GREENS.length)], tn = t.tint, bark = hx(sp.bark);
    limb(M, [t.x, t.y - 0.4, t.z], [t.x, cy - ry * 0.35, t.z], rT * 1.1, rT * 0.8, bark, 4);
    var top = mix(g, hx('#8fa35a'), 0.22), low = mul(g, 0.55);
    function card(o, ax, ay, ux, uy, nz, horiz) {   // centre o; half-extent vectors ax (u) and ay (v); facing nz
      var P = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
      P.forEach(function (q) {
        var p = add(add(o, mul(ax, q[0])), mul(ay, q[1])), u = (q[0] + 1) / 2, v = (q[1] + 1) / 2;
        var n = horiz ? nrm([q[0] * 0.35 * ux[0], 1, q[0] * 0.35 * ux[2]]) : nrm(add(add(mul(ux, q[0] * 0.7), mul(uy, (q[1] + 0.4) * 0.55)), mul(nz, 0.5)));
        var c = horiz ? top : mix(low, top, v * 0.85 + 0.1);
        M.v(p, n, [c[0] * tn[0], c[1] * tn[1], c[2] * tn[2]], 13.05 + 0.4 * u, 0.75 + v * 0.24);
      });
    }
    var o = [t.x, cy, t.z];
    for (var i = 0; i < 3; i++) { var a = t.yaw + i * 1.0472, ux = [Math.cos(a), 0, Math.sin(a)], nz = [-Math.sin(a), 0, Math.cos(a)];
      card(o, mul(ux, rx), [0, ry, 0], ux, [0, 1, 0], nz, false); }
    card(add(o, [0, ry * 0.3, 0]), [rx * 0.95, 0, 0], [0, 0, rx * 0.95], [1, 0, 0], [0, 0, 1], [0, 1, 0], true);
  }
  BC.Trees.prototype.addFar = function (pts) {   // [[x, y, z, s, k], ...]
    var F = this.farRecs = this.farRecs || [];
    pts.forEach(function (q, i) { F.push(rec(q[0], q[1], q[2], 'mature', q[3], q[4] == null ? i : q[4])); });
    this.nFar = F.length; this.far = null;
  };
  // every tree - the estate's and the country's - in 48 m patches: a patch further off than NEAR is one merged mesh of impostors;
  //  nearer, its trees are drawn one by one in full (made once, when first drawn)
  BC.Trees.prototype.prep = function () {
    if (this.far) return; var CS = 48, cells = {}, self = this;
    this.list.concat(this.farRecs || []).forEach(function (t) {
      var key = Math.floor(t.x / CS) + ',' + Math.floor(t.z / CS);
      var c = cells[key] || (cells[key] = { t: [], M: new Mesh(), x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9 });
      c.t.push(t); impostor(c.M, t);
      c.x0 = Math.min(c.x0, t.x - t.r); c.x1 = Math.max(c.x1, t.x + t.r); c.z0 = Math.min(c.z0, t.z - t.r); c.z1 = Math.max(c.z1, t.z + t.r); c.y0 = Math.min(c.y0, t.y); c.y1 = Math.max(c.y1, t.y + t.r * 2);
    });
    this.far = Object.keys(cells).map(function (k) { var c = cells[k]; c.mesh = self.R.upload(c.M); c.M = null;
      c.x = (c.x0 + c.x1) / 2; c.z = (c.z0 + c.z1) / 2; c.y = (c.y0 + c.y1) / 2; c.rad = Math.hypot(c.x1 - c.x0, c.z1 - c.z0, c.y1 - c.y0) / 2; return c; });
  };
  var ID = M4.ident(); ID._n3 = M4.normal3(ID);
  // near: full leaves; to 160 m bigger leaf sprays; beyond, the light version
  BC.Trees.prototype.draw = function (eye, shadow, shadowR) {
    this.prep(); var R = this.R, gl = R.gl, M = this.meshes, NEAR = 135; gl.disable(gl.CULL_FACE);
    if (this.shrubInst) { for (var si = 0; si < 2; si++) if (!(shadow && si)) this.shrubInst[si].forEach(function (o) { if (o) R.drawInst(o.tpl, o.I); }); }
    else if (this.shrubMeshes) for (var sm = 0; sm < 2; sm++) if (this.shrubMeshes[sm] && !(shadow && sm)) R.draw(this.shrubMeshes[sm], ID);
    for (var c = 0; c < this.far.length; c++) {
      var C = this.far[c], cx = C.x - eye[0], cz = C.z - eye[2], cd = Math.sqrt(cx * cx + cz * cz), j, u;
      if (shadow) { if (cd > shadowR + C.rad) continue;   // (shadows: the lighter versions - their outline is all a shadow shows)
        for (j = 0; j < C.t.length; j++) { u = C.t[j]; var sd = Math.hypot(u.x - eye[0], u.z - eye[2]); if (sd < shadowR + u.r) R.draw(M[u.v][sd < 30 ? 1 : 2], u.m); } continue; }
      if (cd - C.rad > 1700 || !R.inView(C.x, C.y, C.z, C.rad)) continue;
      if (cd < NEAR) { for (j = 0; j < C.t.length; j++) { u = C.t[j]; var ux = u.x - eye[0], uz = u.z - eye[2], uy = u.cy - eye[1], ud = Math.sqrt(ux * ux + uz * uz + uy * uy);
          if (!R.inView(u.x, u.cy, u.z, u.r * 1.2)) continue; R.draw(M[u.v][ud < 26 ? 0 : ud < 80 ? 1 : 2], u.m, u.tint); } }
      else R.draw(C.mesh, ID);
    }
    gl.enable(gl.CULL_FACE); if (shadow) gl.cullFace(gl.FRONT);
  };
})(window.BC = window.BC || {});
