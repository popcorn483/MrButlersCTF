/* School replica — tiny WebGL engine (no libraries, so it runs on C2k with nothing to download).
   Matrices, primitive meshes, a mesh builder that merges static scenery into one buffer,
   and a renderer with sun + sky lighting, fog and emissive glow. */
(function () {
  'use strict';
  var BC = window.BC = window.BC || {};

  // ---------- maths ----------
  var M4 = {
    ident: function () { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    mul: function (a, b) {
      var o = new Array(16);
      for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
      return o;
    },
    persp: function (fov, asp, n, f) {
      var t = 1 / Math.tan(fov / 2), nf = 1 / (n - f);
      return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
    },
    lookAt: function (e, c, u) {
      var zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
      var xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
      var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
        -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
    },
    // translate * rotY * rotX * rotZ * scale
    trs: function (x, y, z, ry, sx, sy, sz, rx, rz) {
      rx = rx || 0; rz = rz || 0; ry = ry || 0;
      if (sx === undefined) sx = 1; if (sy === undefined) sy = sx; if (sz === undefined) sz = sx;
      var cy = Math.cos(ry), sY = Math.sin(ry), cx = Math.cos(rx), sX = Math.sin(rx), cz = Math.cos(rz), sZ = Math.sin(rz);
      // R = Ry * Rx * Rz
      var r00 = cy * cz + sY * sX * sZ, r01 = -cy * sZ + sY * sX * cz, r02 = sY * cx;
      var r10 = cx * sZ, r11 = cx * cz, r12 = -sX;
      var r20 = -sY * cz + cy * sX * sZ, r21 = sY * sZ + cy * sX * cz, r22 = cy * cx;
      return [r00 * sx, r10 * sx, r20 * sx, 0, r01 * sy, r11 * sy, r21 * sy, 0, r02 * sz, r12 * sz, r22 * sz, 0, x, y, z, 1];
    },
    normal3: function (m) {   // inverse-transpose of upper 3x3, returned column-major
      var A = [[m[0], m[4], m[8]], [m[1], m[5], m[9]], [m[2], m[6], m[10]]];
      var C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
        var r1 = (r + 1) % 3, r2 = (r + 2) % 3, c1 = (c + 1) % 3, c2 = (c + 2) % 3;
        C[r][c] = A[r1][c1] * A[r2][c2] - A[r1][c2] * A[r2][c1];
      }
      var det = A[0][0] * C[0][0] + A[0][1] * C[0][1] + A[0][2] * C[0][2]; var inv = 1 / (det || 1);
      return [C[0][0] * inv, C[1][0] * inv, C[2][0] * inv, C[0][1] * inv, C[1][1] * inv, C[2][1] * inv, C[0][2] * inv, C[1][2] * inv, C[2][2] * inv];
    },
    ortho: function (l, r, b, t, n, f) { return [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]; },
    inv: function (m) {
      var a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3], a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7], a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11], a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
      var b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
      var b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
      var det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!det) return M4.ident(); det = 1 / det;
      return [(a11 * b11 - a12 * b10 + a13 * b09) * det, (a02 * b10 - a01 * b11 - a03 * b09) * det, (a31 * b05 - a32 * b04 + a33 * b03) * det, (a22 * b04 - a21 * b05 - a23 * b03) * det,
        (a12 * b08 - a10 * b11 - a13 * b07) * det, (a00 * b11 - a02 * b08 + a03 * b07) * det, (a32 * b02 - a30 * b05 - a33 * b01) * det, (a20 * b05 - a22 * b02 + a23 * b01) * det,
        (a10 * b10 - a11 * b08 + a13 * b06) * det, (a01 * b08 - a00 * b10 - a03 * b06) * det, (a30 * b04 - a31 * b02 + a33 * b00) * det, (a21 * b02 - a20 * b04 - a23 * b00) * det,
        (a11 * b07 - a10 * b09 - a12 * b06) * det, (a00 * b09 - a01 * b07 + a02 * b06) * det, (a31 * b01 - a30 * b03 - a32 * b00) * det, (a20 * b03 - a21 * b01 + a22 * b00) * det];
    },
    xform: function (m, x, y, z) { return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; }
  };

  // ---------- primitives (non-indexed triangles: arrays of [x,y,z], [nx,ny,nz]) ----------
  function Prim() { this.p = []; this.n = []; }
  Prim.prototype.tri = function (a, b, c, na, nb, nc) { this.p.push(a, b, c); this.n.push(na, nb || na, nc || na); };
  Prim.prototype.quad = function (a, b, c, d, n) { this.tri(a, b, c, n); this.tri(a, c, d, n); };

  var cache = {};
  function box() {
    if (cache.box) return cache.box;
    var P = new Prim(), h = 0.5;
    var f = [
      [[h, -h, -h], [h, h, -h], [h, h, h], [h, -h, h], [1, 0, 0]],
      [[-h, -h, h], [-h, h, h], [-h, h, -h], [-h, -h, -h], [-1, 0, 0]],
      [[-h, h, -h], [-h, h, h], [h, h, h], [h, h, -h], [0, 1, 0]],
      [[-h, -h, h], [-h, -h, -h], [h, -h, -h], [h, -h, h], [0, -1, 0]],
      [[-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h], [0, 0, 1]],
      [[h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h], [0, 0, -1]]
    ];
    f.forEach(function (q) { P.quad(q[0], q[1], q[2], q[3], q[4]); });
    return (cache.box = P);
  }
  function sphere(seg) {
    seg = seg || 14; var k = 'sph' + seg; if (cache[k]) return cache[k];
    var P = new Prim(), rings = Math.max(6, seg >> 1 | 0);
    function v(i, j) { var th = i / rings * Math.PI, ph = j / seg * Math.PI * 2; return [Math.sin(th) * Math.cos(ph) * 0.5, Math.cos(th) * 0.5, Math.sin(th) * Math.sin(ph) * 0.5]; }
    function nn(a) { return [a[0] * 2, a[1] * 2, a[2] * 2]; }
    for (var i = 0; i < rings; i++) for (var j = 0; j < seg; j++) {
      var a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1);
      if (i > 0) P.tri(a, c, b, nn(a), nn(c), nn(b));
      if (i < rings - 1) P.tri(a, d, c, nn(a), nn(d), nn(c));
    }
    return (cache[k] = P);
  }
  // cylinder from y=-0.5..0.5, radius top/bottom as fractions of 0.5
  function cyl(seg, rt, rb, caps) {
    seg = seg || 14; if (rt === undefined) rt = 1; if (rb === undefined) rb = 1; if (caps === undefined) caps = true;
    var k = 'cyl' + seg + '_' + rt + '_' + rb + caps; if (cache[k]) return cache[k];
    var P = new Prim(), R = 0.5, slope = (rb - rt) * R;
    for (var j = 0; j < seg; j++) {
      var a0 = j / seg * Math.PI * 2, a1 = (j + 1) / seg * Math.PI * 2;
      var c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      var b0 = [c0 * R * rb, -0.5, s0 * R * rb], b1 = [c1 * R * rb, -0.5, s1 * R * rb], t0 = [c0 * R * rt, 0.5, s0 * R * rt], t1 = [c1 * R * rt, 0.5, s1 * R * rt];
      var ny = slope, n0 = norm([c0, ny, s0]), n1 = norm([c1, ny, s1]);
      P.tri(b0, t1, b1, n0, n1, n1); P.tri(b0, t0, t1, n0, n0, n1);
      if (caps) {
        if (rt > 0) P.tri([0, 0.5, 0], t1, t0, [0, 1, 0]);
        if (rb > 0) P.tri([0, -0.5, 0], b0, b1, [0, -1, 0]);
      }
    }
    return (cache[k] = P);
  }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cone(seg) { return cyl(seg || 12, 0, 1, true); }
  function torus(seg, tube) {
    seg = seg || 18; tube = tube || 0.15; var k = 'tor' + seg + tube; if (cache[k]) return cache[k];
    var P = new Prim(), ts = 8, R = 0.5 - tube;
    function v(i, j) { var u = i / seg * Math.PI * 2, w = j / ts * Math.PI * 2; var cx = Math.cos(u), sx = Math.sin(u); return [[(R + tube * Math.cos(w)) * cx, tube * Math.sin(w), (R + tube * Math.cos(w)) * sx], [Math.cos(w) * cx, Math.sin(w), Math.cos(w) * sx]]; }
    for (var i = 0; i < seg; i++) for (var j = 0; j < ts; j++) {
      var a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1);
      P.tri(a[0], c[0], b[0], a[1], c[1], b[1]); P.tri(a[0], d[0], c[0], a[1], d[1], c[1]);
    }
    return (cache[k] = P);
  }
  function octa() {
    if (cache.oct) return cache.oct; var P = new Prim(), t = [0, .5, 0], b = [0, -.5, 0], r = [[.5, 0, 0], [0, 0, .5], [-.5, 0, 0], [0, 0, -.5]];
    for (var i = 0; i < 4; i++) { var a = r[i], c = r[(i + 1) % 4]; var n1 = norm(cross(sub(c, a), sub(t, a))); P.tri(a, t, c, [-n1[0], -n1[1], -n1[2]]); var n2 = norm(cross(sub(b, a), sub(c, a))); P.tri(a, c, b, [-n2[0], -n2[1], -n2[2]]); }
    return (cache.oct = P);
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

  // ---------- mesh builder ----------
  // Materials (procedural textures in the shader):
  // 0 painted/plastic 1 grass 2 asphalt 3 paving 4 brick 5 plaster 6 wood 7 sand 8 water 9 metal
  // 10 glass 11 roof tiles 12 rock 13 foliage 14 bark 15 dark glossy tiles 16 concrete
  var MAT = { toy: 28, toyMetal: 29, stone: 27, chrome: 25, gloss: 26, land: 24, blade: 17, paint: 0, grass: 1, asphalt: 2, paving: 3, brick: 4, plaster: 5, wood: 6, sand: 7, water: 8, metal: 9, glass: 10, roof: 11, rock: 12, leaf: 13, bark: 14, tile: 15, concrete: 16, ashlar: 18, render: 19, slate: 20, carpet: 21, ceiling: 22, ceilPlain: 23 };
  // (v215: a builder's vertices kept in growable Float32Arrays, not plain arrays pushed one number at a time - the school's ten million
  //  corners went in four times faster, in half the memory, and go to the graphics card as they are. GA.push still takes any
  //  number of values, for the few places that add their own triangles)
  function GA(k) { this.a = new Float32Array(k || 768); this.n = 0; }
  GA.prototype.need = function (k) { var a = this.a; if (this.n + k > a.length) { var b = new Float32Array(Math.max(a.length * 2, this.n + k)); b.set(a.subarray(0, this.n)); this.a = b; } return this.a; };
  GA.prototype.push = function () { var k = arguments.length, a = this.need(k), n = this.n; for (var i = 0; i < k; i++) a[n + i] = arguments[i]; this.n = n + k; return this.n; };
  GA.prototype.data = function () { return this.a.subarray(0, this.n); };
  Object.defineProperty(GA.prototype, 'length', { get: function () { return this.n; } });
  function gaData(x) { return x && x.a instanceof Float32Array ? x.a.subarray(0, x.n) : x; }
  function Builder() { this.p = new GA(); this.n = new GA(); this.c = new GA(1024); this.m = new GA(256); this.count = 0; this.mat = 0; }
  // one vertex: position, normal, colour (r, g, b, emissive), material
  Builder.prototype.v = function (x, y, z, nx, ny, nz, r, g, b, e, m) {
    var P = this.p, N = this.n, C = this.c, M = this.m, pa = P.need(3), pn = P.n, na = N.need(3), nn = N.n, ca = C.need(4), cn = C.n, ma = M.need(1);
    pa[pn] = x; pa[pn + 1] = y; pa[pn + 2] = z; P.n = pn + 3; na[nn] = nx; na[nn + 1] = ny; na[nn + 2] = nz; N.n = nn + 3;
    ca[cn] = r; ca[cn + 1] = g; ca[cn + 2] = b; ca[cn + 3] = e; C.n = cn + 4; ma[M.n++] = m; this.count++; };
  // (a builder can set its fine detail aside - anything no thicker than 12 cm across its second-largest side and under 3 m long:
  //  glazing bars, rails, pipes, trims, handles - into a second builder, drawn only near by: from further off it is under a pixel)
  BC.GA = GA;
  Builder.prototype.splitDetail = function (thick) { this.fine = new Builder(); this.fineT = thick || 0.12; return this; };
  function primExt(prim) { if (prim._ext) return prim._ext; var p = prim.p, a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (var i = 0; i < p.length; i++) for (var k = 0; k < 3; k++) { if (p[i][k] < a[k]) a[k] = p[i][k]; if (p[i][k] > b[k]) b[k] = p[i][k]; }
    var e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; try { prim._ext = e; } catch (er) { } return e; }
  Builder.prototype.add = function (prim, m, col, mat) {
    if (this.fine && prim.p.length) { var ex = primExt(prim), d = [ex[0] * Math.hypot(m[0], m[1], m[2]), ex[1] * Math.hypot(m[4], m[5], m[6]), ex[2] * Math.hypot(m[8], m[9], m[10])].sort(function (u, v) { return v - u; });
      if (d[1] < this.fineT && d[0] < 3) { this.fine.mat = this.mat; this.fine.add(prim, m, col, mat); return this; } }
    var nm = m._n3 || M4.normal3(m), p = prim.p, n = prim.n;
    var r = col[0], g = col[1], b = col[2], e = col[3] || 0, mt = mat === undefined ? this.mat : mat;
    // (v215: the matrix and its normal matrix held in locals, and a square root for the length - Math.hypot is several times slower,
    //  and this runs for every corner of the whole school as it is built)
    var m0 = m[0], m1 = m[1], m2 = m[2], m4 = m[4], m5 = m[5], m6 = m[6], m8 = m[8], m9 = m[9], m10 = m[10], m12 = m[12], m13 = m[13], m14 = m[14];
    var a0 = nm[0], a1 = nm[1], a2 = nm[2], a3 = nm[3], a4 = nm[4], a5 = nm[5], a6 = nm[6], a7 = nm[7], a8 = nm[8], K = p.length;
    var OP = this.p.need(K * 3), ON = this.n.need(K * 3), OC = this.c.need(K * 4), OM = this.m.need(K), ip = this.p.n, iq = this.n.n, ic = this.c.n, im = this.m.n;
    for (var i = 0; i < K; i++, ip += 3, iq += 3, ic += 4, im++) {
      var v = p[i], w = n[i], vx = v[0], vy = v[1], vz = v[2], wx = w[0], wy = w[1], wz = w[2];
      OP[ip] = m0 * vx + m4 * vy + m8 * vz + m12; OP[ip + 1] = m1 * vx + m5 * vy + m9 * vz + m13; OP[ip + 2] = m2 * vx + m6 * vy + m10 * vz + m14;
      var nx = a0 * wx + a3 * wy + a6 * wz, ny = a1 * wx + a4 * wy + a7 * wz, nz = a2 * wx + a5 * wy + a8 * wz;
      var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      ON[iq] = nx / l; ON[iq + 1] = ny / l; ON[iq + 2] = nz / l;
      OC[ic] = r; OC[ic + 1] = g; OC[ic + 2] = b; OC[ic + 3] = e;
      OM[im] = mt;
    }
    this.p.n = ip; this.n.n = iq; this.c.n = ic; this.m.n = im;
    this.count += K;
    return this;
  };

  // ---------- shaders ----------
  var HP = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  var WIND = 'vec3 wind(vec3 w, float m){ if (m > 16.5 && m < 17.5) { float g = clamp(w.y, 0.0, 1.0) * 0.32; float ph = uTime*2.1 + w.x*0.45 + w.z*0.31; w.x += (sin(ph) + 0.4*sin(ph*2.7)) * g; w.z += cos(ph*0.8 + w.x*0.2) * g * 0.6; return w; } if (m > 12.5 && m < 13.5) { float k = clamp(w.y - 1.5, 0.0, 4.0) * 0.035; w.x += sin(uTime*1.1 + w.x*0.09 + w.z*0.06) * k; w.z += cos(uTime*0.9 + w.z*0.08) * k * 0.7; } return w; }\n';
  // leaf cards: each foliage card carries a spray of leaves, cut out per pixel (u in the material's fraction, v and the spray's
  // density in the colour's alpha); leaves smaller than a pixel give way to the card's ragged outline so nothing shimmers
  var LEAFFN = [
    'float hL(vec2 p){ p = fract(p*vec2(233.34, 851.73)); p += dot(p, p+23.45); return fract(p.x*p.y); }',
    'float leafCard(vec2 uv, float cells, float px, out float sh){',
    '  vec2 q = uv * cells; vec2 id = floor(q); float hit = 0.0; sh = 0.5;',
    '  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {',
    '    vec2 c = id + vec2(float(i), float(j)); float h = hL(c), h2 = hL(c + 17.31);',
    '    vec2 d = q - (c + 0.5 + (vec2(h, h2) - 0.5) * 0.8);',
    '    float a = h * 6.2832; vec2 r = vec2(cos(a)*d.x + sin(a)*d.y, -sin(a)*d.x + cos(a)*d.y);',
    '    float L = 0.62 + 0.32*h2; float t = clamp(r.x / L * 0.5 + 0.5, 0.0, 1.0);',
    '    float w = L * (0.4 + px*0.3) * sin(3.1416 * pow(t, 0.75)) + px*0.15;',
    '    if (abs(r.x) < L + px*0.2 && abs(r.y) < w) { hit = 1.0; sh = h2; }',
    '  }',
    '  float rr = length(uv - 0.5) * 2.0, edge = 0.8 + 0.2 * hL(floor(uv * 3.0) + 5.1);',
    '  return max(hit, step(1.2, px)) * step(rr, edge);',
    '}'].join('\n');
  var VS = HP + [
    'attribute vec3 aP; attribute vec3 aN; attribute vec4 aC; attribute float aM; attribute vec4 aI; attribute vec2 aJ;',   // (aI, aJ: an instance's place and scale, turn and tint - Renderer.drawInst)
    'uniform mat4 uPV; uniform mat4 uM; uniform mat3 uNM; uniform mat4 uLPV; uniform float uTime; uniform float uMatO; uniform float uNOff; uniform float uInst;',
    'varying vec3 vN; varying vec4 vC; varying vec3 vW; varying vec4 vL; varying float vM;',
    WIND,
    'void main(){ vec4 w; vec3 nn; vC = aC;',
    '  if (uInst > 0.5) { float ic = cos(aJ.x), is = sin(aJ.x); vec3 p = aP * aI.w; w = vec4(aI.xyz + vec3(p.x*ic + p.z*is, p.y, -p.x*is + p.z*ic), 1.0); nn = vec3(aN.x*ic + aN.z*is, aN.y, -aN.x*is + aN.z*ic); vC.rgb *= aJ.y; }',
    '  else { w = uM * vec4(aP,1.0); nn = uNM * aN; }',
    '  vM = uMatO >= 0.0 ? uMatO : aM; w.xyz = wind(w.xyz, vM); vW = w.xyz; vN = normalize(nn); vL = uLPV * vec4(w.xyz + vN * uNOff, 1.0); gl_Position = uPV * w; }'
  ].join('\n');
  var NOISE = [
    'float h21(vec2 p){ p = fract(p*vec2(233.34, 851.73)); p += dot(p, p+23.45); return fract(p.x*p.y); }',
    'float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x), mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x), f.y); }',
    'float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*n2(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }',
    // random rubble: the stones a jittered grid's nearest points (scaled long - stones bedded flat), the mortar the gap between
    //  a stone and its neighbour; returns (gap, stone id, the stone's own edge rounding)
    'vec3 rubbleV(vec2 q){ q += vec2(n2(q*0.61), n2(q*0.61 + 5.3))*0.55 - 0.27; vec2 ci = floor(q), cf = fract(q); float d1 = 8.0, d2 = 8.0; vec2 id1 = ci;',   // (warped, so no straight courses)
    '  for (int j = -1; j <= 1; j++) { for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)); vec2 c = ci + g; vec2 o = vec2(h21(c), h21(c + 17.3)); float w = h21(c + 3.1); vec2 rr = (g + 0.08 + 0.84*o - cf) * vec2(1.0, 1.3); float d = dot(rr, rr) - 0.42*w*w*w; if (d < d1) { d2 = d1; d1 = d; id1 = c; } else if (d < d2) { d2 = d; } } }',   // (each stone weighted: a few big blocks swallow their neighbours, the rest stay small)
    '  return vec3(d2 - d1, h21(id1), d1); }',
    'vec3 rubbleAt(vec2 u){ return rubbleV(u / vec2(0.42, 0.26)); }',   // (one scale: the weights already give big blocks among small - kept light, as the one shader is compiled for everything)
    'vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }',
    'vec3 toLin(vec3 c){ return c*c; }'
  ].join('\n');
  // per-pixel footprint for anti-aliased procedural detail (OES_standard_derivatives where available)
  var DD_ON = '#extension GL_OES_standard_derivatives : enable\n';
  var FWU_DD = '#define FWU(u) length(fwidth(u))\n', FWU_NO = '#define FWU(u) (length(uCam - vW) * 0.0016)\n';
  var FSMAIN = [
    'varying vec3 vN; varying vec4 vC; varying vec3 vW; varying vec4 vL; varying float vM;',
    'uniform vec4 uTint; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uGround; uniform vec3 uZenith;',
    'uniform vec3 uFog; uniform vec2 uFogR; uniform vec3 uCam; uniform float uGlow; uniform float uTime; uniform float uClip;',
    'uniform sampler2D uShadow; uniform sampler2D uLand; uniform vec4 uLandR; uniform float uLandOn; uniform float uShadowOn; uniform float uPCF; uniform float uShadowTexel; uniform float uNight; uniform float uSK; uniform float uToon; uniform float uFlat; uniform float uRim; uniform float uWall; uniform float uCool; uniform float uPaint;',
    NOISE, LEAFFN,
    'float hgt(float m, vec2 u){',
    '  if (m == 4.0) { vec2 b = u / vec2(0.225, 0.075); b.x += 0.5*mod(floor(b.y),2.0); vec2 f = fract(b); return smoothstep(0.0,0.08,f.x)*smoothstep(1.0,0.92,f.x)*smoothstep(0.0,0.16,f.y)*smoothstep(1.0,0.84,f.y)*0.85 + 0.15*n2(u*11.0); }',
    '  if (m == 18.0) { vec2 b = u / vec2(1.15, 0.46); b.x += 0.37*mod(floor(b.y),3.0); vec2 f = fract(b); return smoothstep(0.0,0.03,f.x)*smoothstep(1.0,0.97,f.x)*smoothstep(0.0,0.07,f.y)*smoothstep(1.0,0.93,f.y)*0.8 + 0.2*n2(u*6.0+n2(u*2.0)); }',
    '  if (m == 3.0 || m == 15.0) { float ts = m == 3.0 ? 1.1 : 1.6; vec2 b = u/ts; if (m == 3.0) b.x += 0.5*mod(floor(b.y),2.0); vec2 f = fract(b); return smoothstep(0.0,0.04,f.x)*smoothstep(1.0,0.96,f.x)*smoothstep(0.0,0.04,f.y)*smoothstep(1.0,0.96,f.y)*0.9 + 0.1*n2(u*8.0); }',
    '  if (m == 20.0) { vec2 r = u / vec2(0.32, 0.24); r.x += 0.5*mod(floor(r.y),2.0); vec2 f = fract(r); return f.y*0.7 + 0.3*smoothstep(0.0,0.06,f.x)*smoothstep(1.0,0.94,f.x); }',
    '  if (m == 11.0) { vec2 r = u / vec2(0.45, 0.35); r.x += 0.5*mod(floor(r.y),2.0); return fract(r.y)*0.8 + 0.2*smoothstep(0.0,0.08,fract(r.x)); }',
    '  if (m == 6.0) { float pl = fract(u.y*3.0); return smoothstep(0.0,0.08,pl)*smoothstep(1.0,0.92,pl)*0.8 + 0.2*n2(vec2(u.x*0.8, u.y*60.0)); }',
    '  if (m == 2.0) return n2(u*22.0)*0.6 + n2(u*60.0)*0.4;',
    '  if (m == 5.0 || m == 16.0 || m == 19.0) return n2(u*13.0)*0.6 + n2(u*41.0)*0.4;',
    '  return 1.0; }',
    'float unpack(vec4 c){ return dot(c, vec4(1.0, 1.0/255.0, 1.0/65025.0, 1.0/16581375.0)); }',
    'float shadow(vec3 n){',
    '  if (uShadowOn < 0.5) return 1.0;',
    '  vec3 p = vL.xyz / vL.w * 0.5 + 0.5;',
    '  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;',
    '  float ndl = max(dot(n, uSun), 0.0), bias = (0.06 + 0.28 * (1.0 - ndl) * (1.0 - ndl)) * uSK;',
    '  float s = 0.0; vec2 tc = p.xy / uShadowTexel - 0.5, fr = fract(tc), b0 = (floor(tc) + 0.5) * uShadowTexel;',   // (a smooth 3x3 tent: 4x4 taps weighted bilinearly - soft, even edges, no stair-steps)
    '  if (uPCF < 0.5) {',   // (on a slow device: four taps, blended bilinearly - still smooth-edged, a quarter of the work)
    '    float a0 = (p.z - bias > unpack(texture2D(uShadow, b0))) ? 0.0 : 1.0, a1 = (p.z - bias > unpack(texture2D(uShadow, b0 + vec2(uShadowTexel, 0.0)))) ? 0.0 : 1.0;',
    '    float a2 = (p.z - bias > unpack(texture2D(uShadow, b0 + vec2(0.0, uShadowTexel)))) ? 0.0 : 1.0, a3 = (p.z - bias > unpack(texture2D(uShadow, b0 + vec2(uShadowTexel)))) ? 0.0 : 1.0;',
    '    float sb = mix(mix(a0, a1, fr.x), mix(a2, a3, fr.x), fr.y); vec2 e2 = smoothstep(0.0, 0.08, p.xy) * smoothstep(1.0, 0.92, p.xy); return mix(1.0, sb, e2.x * e2.y); }',
    '  for (int x = -1; x <= 2; x++) for (int y = -1; y <= 2; y++) {',
    '    float d = unpack(texture2D(uShadow, b0 + vec2(float(x), float(y)) * uShadowTexel));',
    '    float wx = x == -1 ? 1.0 - fr.x : (x == 2 ? fr.x : 1.0), wy = y == -1 ? 1.0 - fr.y : (y == 2 ? fr.y : 1.0);',
    '    s += ((p.z - bias > d) ? 0.0 : 1.0) * wx * wy;',
    '  }',
    '  s /= 9.0;',
    '  vec2 e = smoothstep(0.0, 0.08, p.xy) * smoothstep(1.0, 0.92, p.xy);',
    '  return mix(1.0, s, e.x * e.y);',
    '}',
    'vec3 skyCol(vec3 d){ float t = clamp(d.y, 0.0, 1.0); return mix(uFog, uZenith, pow(t, 0.55)); }',
    'void main(){ if (vW.y > uClip) discard; if (uClip < 1e4 && !gl_FrontFacing) { gl_FragColor = vec4(0.09, 0.09, 0.11, 1.0); return; }',
    '  vec3 n = normalize(vN);',
    '  vec3 base = toLin(vC.rgb * uTint.rgb);',
    '  float m = floor(vM + 0.5);',
    '  vec3 p = vW;',
    '  vec2 uvH = p.xz;',
    '  vec2 uvW = abs(n.x) > abs(n.z) ? vec2(p.z, p.y) : vec2(p.x, p.y);',
    '  vec2 uv = abs(n.y) > 0.6 ? uvH : uvW;',
    '  float fwv = FWU(uv);',   // world units covered by one pixel: fine patterns fade out before they can shimmer
    '  float lodF = smoothstep(0.035, 0.12, fwv), lodM = smoothstep(0.09, 0.3, fwv);',
    '  vec3 flat0 = toLin(vC.rgb * uTint.rgb);',
    '  float spec = 0.12; float shin = 24.0; float refl = 0.0; float ao = 1.0; float wrap = 0.0; vec3 emis = vec3(0.0); float tl = 0.0;',
    '  if (m == 24.0) { vec3 lc = uLandOn > 0.5 ? texture2D(uLand, (p.xz - uLandR.xy) * uLandR.zw).rgb : vC.rgb;',   // the country round about: its ground's colour from the aerial photograph (data/land.jpg)
    '    float gq = smoothstep(-0.02, 0.035, lc.g - max(lc.r, lc.b)); base = toLin(lc * uTint.rgb) * vec3(1.06, 1.04, 1.06); flat0 = base; m = gq > 0.45 ? 1.0 : 2.0; }',
    '  if (m == 1.0) {', // grass: mixed sward, dry and lush patches, clover, blade grain, mowing stripes on the school lawns
    '    float big = fbm(uv*0.03), mid = fbm(uv*0.22), patchy = n2(uv*0.9);',
    '    vec3 lush = base*vec3(0.9,1.02,0.86), dry = base*vec3(1.38,1.14,0.6), dark = base*vec3(0.55,0.72,0.62);',
    '    vec3 g = mix(lush, dry, smoothstep(0.42,0.8,big)*0.95);',
    '    g = mix(g, dark, smoothstep(0.48,0.85,mid)*0.72);',
    '    g *= 0.74 + 0.4*patchy; g *= 0.84 + 0.3*fbm(uv*0.08 + 5.0);',   // (a real lawn's mottle: drier and lusher patches, darker hollows, at several scales)   // (a real lawn's mottle: drier and lusher patches, darker hollows, at several scales)
    '    float grain = n2(vec2(uv.x*38.0 + n2(uv*3.0)*4.0, uv.y*9.0)) * 0.6 + h21(floor(uv*26.0)) * 0.4;',   // blades
    '    g *= 1.0 + (grain - 0.5) * 0.34 * (1.0 - lodF);',
    '    float clover = smoothstep(0.72, 0.8, n2(uv*2.3 + 11.0)) * (1.0 - lodM);',
    '    g = mix(g, base*vec3(0.7,0.95,0.62), clover*0.5);',
    '    g = mix(vec3(dot(g, vec3(0.3,0.59,0.11))), g, 0.82) * 0.74;',   // natural, slightly muted turf rather than toy green
    '    float mown = smoothstep(-2.5, -0.5, p.y) * smoothstep(-1.5, -0.6, -p.y);',   // the level school lawns
    '    g *= 1.0 + mown * (step(0.5, fract(uv.x/5.0)) - 0.5) * 0.12;',
    '    base = g; spec = 0.04; shin = 6.0; wrap = 0.15;',
    '  } else if (m == 17.0) {', // grass blades: dark roots, sunlit tips
    '    float tip = clamp(p.y / 0.7, 0.0, 1.0);',
    '    base *= mix(0.35, 1.15, tip) * (0.8 + 0.4*n2(p.xz*0.25));',
    '    base = mix(base, base*vec3(1.25,1.1,0.55), smoothstep(0.55,0.8,fbm(p.xz*0.02+3.0))*0.6);',
    '    spec = 0.05; ao = mix(0.55, 1.0, tip);',
    '  } else if (m == 2.0) {', // asphalt
    '    float g = n2(uv*3.0)*0.5 + mix(n2(uv*34.0)*0.6 + n2(uv*90.0)*0.4, 0.5, lodF)*0.5;',
    '    base *= 0.8 + 0.3*g; base += smoothstep(0.82, 0.9, n2(uv*70.0))*0.05*(1.0-lodF);',   // fine aggregate with the odd pale stone
    '    base *= 0.92 + 0.16*fbm(uv*0.08);',   // patches of newer and older surfacing
    '    base *= 1.0 - smoothstep(0.62,0.7,fbm(uv*0.7))*0.25;',
    '    spec = 0.18; shin = 12.0;',
    '  } else if (m == 3.0 || m == 15.0) {', // paving / glossy tiles
    '    float ts = m == 3.0 ? 1.1 : 1.6; vec2 g = fract(uv/ts); vec2 id = floor(uv/ts);',
    '    if (m == 3.0) { g.x = fract(uv.x/ts + 0.5*mod(id.y,2.0)); id.x = floor(uv.x/ts + 0.5*mod(id.y,2.0)); }',
    '    float gr = smoothstep(0.0,0.05,g.x)*smoothstep(1.0,0.95,g.x)*smoothstep(0.0,0.05,g.y)*smoothstep(1.0,0.95,g.y);',
    '    base *= mix(0.7 + 0.22*h21(id), 0.81, lodF) * (0.88 + 0.18*mix(n2(uv*4.0), 0.5, lodF)) * (0.9 + 0.2*fbm(uv*0.15)); base *= mix(0.5, 1.0, mix(gr, 0.9, lodF));',
    '    spec = m == 15.0 ? 0.55 : 0.12; shin = m == 15.0 ? 60.0 : 16.0; refl = m == 15.0 ? 0.25 : 0.0;',
    '  } else if (m == 4.0) {', // brick
    '    vec2 b = uvW / vec2(0.225, 0.075); float row = floor(b.y); b.x += 0.5*mod(row,2.0);',   // (a real brick: 225 x 75 mm, stretcher bond)
    '    vec2 f = fract(b); vec2 id = floor(b); float lb = smoothstep(0.008, 0.03, fwv); lodF = max(lodF, lb);',
    '    float chip = (n2(uvW*60.0) - 0.5) * 0.04;',   // worn, uneven arrises
    '    float mort = smoothstep(0.0,0.045+chip,f.x)*smoothstep(1.0,0.955-chip,f.x)*smoothstep(0.0,0.13+chip,f.y)*smoothstep(1.0,0.87-chip,f.y);',
    '    float r1 = h21(id), r2 = h21(id + 17.3);',
    '    vec3 bc = base * (0.78 + 0.34*r1);',   // brick-to-brick firing variation
    '    bc = mix(bc, bc*vec3(1.08, 0.9, 0.8), step(0.82, r2)*0.8);',   // the odd warmer brick
    '    bc = mix(bc, bc*vec3(0.78, 0.8, 0.84), step(0.9, fract(r2*7.0))*0.7);',   // and a few dark-fired ones
    '    bc *= 0.9 + 0.18*mix(n2(uvW*vec2(20.0, 50.0)), 0.5, lodF);',   // surface texture of each brick
    '    vec3 mc = vec3(0.62, 0.6, 0.56) * (0.85 + 0.2*n2(uvW*30.0));',   // lime mortar
    '    base = mix(mix(mc*mc, bc, mort), base*0.92, lodF*0.7);',
    '    base *= 1.0 - 0.18*smoothstep(0.45, 0.85, fbm(vec2(uvW.x*0.5, uvW.y*0.05))) * smoothstep(3.0, 0.0, fract(p.y/5.4)*5.4 - 0.2);',   // rain run-off below the sills
    '    base *= 0.82 + 0.18*smoothstep(0.0, 1.2, p.y - floor(p.y/5.4)*0.0);',   // splash-back near the ground
    '    if (abs(n.y) > 0.6) base = toLin(vC.rgb*uTint.rgb)*(0.85+0.2*n2(uv*3.0));',
    '  } else if (m == 5.0 || m == 16.0) {', // plaster / concrete
    '    float pan = m == 16.0 ? 2.0 : 3.0; vec2 f = fract(uvW/pan);',
    '    float seam = smoothstep(0.0,0.012,f.x)*smoothstep(0.0,0.012,f.y);',
    '    base *= (0.95 + 0.07*fbm(uv*0.6)) * mix(m == 16.0 ? 0.82 : 0.94, 1.0, mix(seam, 0.95, lodF)) * (0.985 + 0.03*mix(n2(uv*7.0), 0.5, lodF));',   // (painted plaster: even; concrete: its panel joints)
    '    base *= 1.0 - 0.25*smoothstep(1.6, 0.0, p.y)*(0.5+0.5*n2(uv*2.0));',
    '    spec = 0.08;',
    '  } else if (m == 6.0) {', // wood planks
    '    vec2 w = abs(n.y) > 0.6 ? uvH : uvW; float pl = fract(w.y*3.0); float pid = floor(w.y*3.0);',
    '    base *= (0.75 + 0.3*h21(vec2(pid,1.0))) * (0.85 + 0.25*n2(vec2(w.x*0.6, w.y*40.0)));',
    '    base *= mix(0.5, 1.0, smoothstep(0.0,0.06,pl)*smoothstep(1.0,0.94,pl));',
    '    spec = 0.06;',
    '  } else if (m == 7.0) {', // sand
    '    base *= 0.85 + 0.15*n2(uv*8.0) + 0.08*sin(uv.x*1.3 + fbm(uv*0.4)*6.0);',
    '    spec = 0.04;',
    '  } else if (m == 8.0) {', // water: dark peaty river water, long smooth swells crossing, the sky mirrored in it
    '    vec2 q = p.xz; float t = uTime;',
    '    vec2 d1 = vec2(0.82, 0.57), d2 = vec2(-0.45, 0.89), d3 = vec2(0.17, -0.98), d4 = vec2(-0.93, -0.36);',
    '    float k1 = dot(q, d1)*0.42 + t*1.1, k2 = dot(q, d2)*0.63 - t*1.4, k3 = dot(q, d3)*1.3 + t*2.1, k4 = dot(q, d4)*2.2 - t*2.7;',
    '    vec2 sl = d1*cos(k1)*0.42*0.10 + d2*cos(k2)*0.63*0.07 + d3*cos(k3)*1.3*0.025 + d4*cos(k4)*2.2*0.012;',
    '    float ff = 1.0 - smoothstep(30.0, 160.0, length(uCam - vW));',   // (the small ripples fade into the distance: no shimmer)
    '    n = normalize(vec3(-sl.x * (0.5 + 0.5*ff), 1.0, -sl.y * (0.5 + 0.5*ff)));',
    '    base = toLin(vec3(0.05, 0.11, 0.12)) * (0.9 + 0.2*n2(q*0.05));',
    '    spec = 1.6; shin = 260.0; refl = 1.0;',    '  } else if (m == 25.0) {', // polished metal (the robots' joints, rams and bolts): bright, tight highlights, a little of the room in it
    '    base *= 0.9 + 0.1*n2(uv*40.0); spec = 1.2; shin = 80.0; refl = 0.32;',
    '  } else if (m == 26.0 || m == 28.0) {', // gloss paint (the robots' shells): a clear-coat sheen
    '    spec = m == 28.0 ? 0.9 : 0.75; shin = m == 28.0 ? 70.0 : 56.0; refl = 0.14; wrap = m == 28.0 ? 0.35 : 0.0;',
    '  } else if (m == 29.0) {', // the characters' polished joints and trims
    '    base *= 0.9 + 0.1*n2(uv*40.0); spec = 1.2; shin = 80.0; refl = 0.3; wrap = 0.2;',
    '  } else if (m == 9.0) {', // corrugated metal
    '    float c = sin((abs(n.x) > abs(n.z) ? p.z : p.x)*14.0);',
    '    base *= 0.82 + 0.12*c + 0.08*n2(uv*2.0); base *= 1.0 - smoothstep(0.6,0.8,fbm(uv*1.5))*0.3;',
    '    spec = 0.45; shin = 40.0;',
    '  } else if (m == 10.0) {', // glass: tinted pane over a dim interior; reflections are added below
    '    base = vec3(0.025, 0.035, 0.045); spec = 1.4; shin = 120.0; refl = 0.85 * (1.0 - uNight*0.7); wrap = 0.0;',
    '    float lit = step(0.45, h21(vec2(floor(p.y/5.4), floor((p.x + p.z)/3.3))));',   // one value per window, so panes never flicker
    '    emis += uNight * lit * vec3(1.0, 0.82, 0.55) * 0.9;',
    '  } else if (m == 11.0) {', // roof tiles
    '    vec2 r = uv / vec2(0.45, 0.35); float row = floor(r.y); r.x += 0.5*mod(row,2.0);',
    '    vec2 f = fract(r); base *= mix((0.8 + 0.25*h21(floor(r))) * mix(0.6, 1.0, smoothstep(0.0,0.15,f.y)) * mix(0.75,1.0,smoothstep(0.0,0.06,f.x)), 0.85, lodF);',
    '  } else if (m == 18.0) {', // ashlar: coursed sandstone blocks, weathered (Portora House)
    '    vec2 b = uvW / vec2(1.15, 0.46); float row = floor(b.y); b.x += 0.37*mod(row,3.0);',
    '    vec2 f = fract(b), id = floor(b);',
    '    float jx = smoothstep(0.0,0.025,f.x)*smoothstep(1.0,0.975,f.x), jy = smoothstep(0.0,0.05,f.y)*smoothstep(1.0,0.95,f.y);',
    '    float joint = mix(jx*jy, 1.0, lodM);',
    '    float tint = 0.86 + 0.2*h21(id) + 0.1*(n2(uvW*1.7)-0.5);',
    '    float streak = 0.9 + 0.12*n2(vec2(uvW.x*2.2, uvW.y*0.12)) - 0.12*smoothstep(0.55,0.85,fbm(vec2(uvW.x*0.6, uvW.y*0.1)));',
    '    base *= mix(tint, 0.95, lodM) * streak * mix(0.72, 1.0, joint);',
    '    if (abs(n.y) > 0.6) base = flat0*(0.85+0.2*n2(uv*3.0));',
    '    spec = 0.07; shin = 10.0;',
    '  } else if (m == 19.0) {', // smooth render / painted masonry (Steele Hall, gables)
    '    base *= 0.94 + 0.08*fbm(uvW*0.5) + 0.03*mix(n2(uvW*9.0), 0.5, lodF);',
    '    base *= 1.0 - 0.1*smoothstep(0.5,0.9,fbm(vec2(uvW.x*0.4, uvW.y*0.06)))*smoothstep(4.0,0.0,fract(p.y/5.4)*5.4);',   // rain streaks under each sill line
    '    spec = 0.06; shin = 8.0;',
    '  } else if (m == 20.0) {', // natural slate: small overlapping courses, slight colour variation, wet sheen
    '    vec2 r = uv / vec2(0.32, 0.24); float row = floor(r.y); r.x += 0.5*mod(row,2.0);',
    '    vec2 f = fract(r), id = floor(r);',
    '    float edge = mix(smoothstep(0.0,0.18,f.y)*mix(0.82,1.0,smoothstep(0.0,0.05,f.x)*smoothstep(1.0,0.95,f.x)), 0.92, lodF);',
    '    base *= mix(0.8 + 0.3*h21(id), 0.95, lodF) * mix(0.55, 1.0, edge) * (0.9 + 0.15*fbm(uv*0.2));',
    '    spec = 0.35; shin = 30.0;',
    '  } else if (m == 22.0) {', // suspended ceiling: 600 mm tiles in a white T-bar grid, an LED panel every few tiles (lit day and night)
    '    vec2 t = p.xz / 0.6; vec2 f = fract(t); vec2 tid = floor(t);',
    '    float bar = 1.0 - (1.0 - smoothstep(0.0, 0.035, f.x) * smoothstep(1.0, 0.965, f.x)) * (1.0 - lodF) * 0.55;',
    '    bar *= 1.0 - (1.0 - smoothstep(0.0, 0.035, f.y) * smoothstep(1.0, 0.965, f.y)) * (1.0 - lodF) * 0.55;',
    '    base *= (0.94 + 0.05*n2(p.xz*14.0)*(1.0-lodF)) * mix(0.86, 1.0, bar);',
    '    vec2 pm = mod(tid, vec2(4.0, 3.0)); float led = (pm.x < 0.5 && pm.y < 1.5) ? 1.0 : 0.0;',
    '    led *= smoothstep(0.03, 0.07, f.x) * smoothstep(0.97, 0.93, f.x) * smoothstep(0.03, 0.07, f.y) * smoothstep(0.97, 0.93, f.y);',
    '    emis += led * vec3(0.95, 0.97, 1.0) * 0.85; spec = 0.02; shin = 6.0;',
    '  } else if (m == 21.0) {', // carpet tiles: fibre texture, tile-to-tile pile direction, no shine
    '    vec2 t = uv / 0.8; vec2 tid = floor(t); float dir = mod(tid.x + tid.y, 2.0);',
    '    float fib = mix(n2(uv * (dir > 0.5 ? vec2(60.0, 14.0) : vec2(14.0, 60.0))), 0.5, lodF);',
    '    base *= (0.92 + 0.06*h21(tid)*(1.0-lodM)) * (0.9 + 0.2*fib) * (0.95 + 0.08*n2(uv*1.5));',
    '    spec = 0.01; shin = 4.0;',
    '  } else if (m == 12.0) {', // rock: random rubble masonry (the castle) - grey limestone of every size, roughly bedded, lime mortar between
    '    vec2 wA = vec2(p.z, p.y), wB = vec2(p.x, p.y); float wxz = smoothstep(0.35, 0.65, abs(n.x) / (abs(n.x) + abs(n.z) + 1e-4));',   // (on a curved drum the two projections blended, so the stones do not tear where the wall turns)
    '    vec3 rb = mix(rubbleAt(wB), rubbleAt(wA), wxz); float mort = mix(smoothstep(0.02, 0.12 + 0.08*n2(p.xy*3.0 + p.zy*3.0), rb.x), 1.0, lodF*0.75), sid = rb.y;',
    '    vec3 stone = mix(vec3(0.6, 0.59, 0.56), vec3(0.95, 0.93, 0.88), sid) * mix(vec3(1.0), vec3(1.1, 0.98, 0.84), step(0.82, sid)*0.7) * mix(vec3(1.0), vec3(0.82, 0.84, 0.86), step(sid, 0.12));',   // (a few warm sandstones, a few dark)
    '    stone *= (0.8 + 0.3*n2(p.xy*7.0 + p.zy*5.0 + sid*13.0)) * (1.0 - 0.16*smoothstep(0.05, 0.2, 0.2 - rb.x)*(1.0-lodF));',   // (its face pitted; its edges rounded off, a little darker)
    '    if (abs(n.y) > 0.6) stone = vec3(0.86 + 0.28*n2(uvH*3.0));',
    '    base *= mix(vec3(0.9, 0.88, 0.82)*(0.85 + 0.3*n2(p.xy*19.0 + p.zy*17.0)), stone, abs(n.y) > 0.6 ? 1.0 : mort) * (0.9 + 0.18*fbm(p.xz*0.35 + p.y*0.2)); ao *= abs(n.y) > 0.6 ? 1.0 : 0.8 + 0.2*mort;',
    '    base = mix(base, base*vec3(0.72, 0.82, 0.66), smoothstep(0.58, 0.9, fbm(mix(wB, wA, wxz)*0.5))*0.45); spec = 0.06;',   // (green and dark weathering in streaks)
    '  } else if (m == 13.0) {', // foliage: each leaf's colour carries the crown's light and shade; a fine speckle; the sun shines through
    '    float l = n2(p.xz*9.0 + p.y*7.0); base *= 0.96 + 0.08*l; spec = 0.12; shin = 18.0; wrap = 0.45; tl = 1.0;',
    '    float lf = vM - 13.0;',
    '    if (lf > 0.02) { float lv = vC.a * 4.0, lev = floor(lv); vec2 lu = vec2((lf - 0.05) / 0.4, fract(lv) / 0.96);',
    '      float cells = lev < 0.5 ? 5.0 : lev < 1.5 ? 9.0 : 16.0, lsh, px = FWU(lu * cells);',
    '      if (lev > 2.5) { vec2 cc = lu * 2.0 - 1.0; float an = atan(cc.y, cc.x), rr = length(cc), cl = n2(lu * 6.0 + vec2(lf * 3.0, p.x * 0.37 + p.z * 0.23));',   // (a far tree's crown card: a lumpy silhouette of foliage, clumps light and dark)
    '        if (rr > 0.8 + 0.09 * sin(an * 5.0 + p.x) + 0.06 * sin(an * 9.0 + p.z) + (cl - 0.5) * 0.3) discard; lsh = cl; px = 0.5; }',
    '      else if (leafCard(lu, cells, px, lsh) < 0.5) discard;',
    '      float lk = 1.0 - smoothstep(0.3, 1.0, px);',
    '      base *= 1.0 + (lsh - 0.5) * 0.24 * lk; n = normalize(n + vec3(lsh - 0.5, 0.15, fract(lsh*7.31) - 0.5) * 0.3 * lk); }',   // (each leaf only a touch lighter or darker than its neighbours: the puffs stay clean)
    '  } else if (m == 27.0) {', // natural stone (boulders): weathered sandstone - its grain and bedding, pits, grey-green lichen, moss on the tops
    '    vec2 su = abs(n.y) > 0.6 ? p.xz : (abs(n.x) > abs(n.z) ? p.zy : p.xy);',
    '    float g1 = fbm(su*1.1), g2 = n2(su*6.0), g3 = n2(su*23.0), bed = sin(p.y*7.0 + g1*5.0)*0.5 + 0.5;',
    '    vec3 c = base * (0.72 + 0.42*g1) * (0.9 + 0.16*mix(g2, 0.5, lodF)) * (0.92 + 0.12*bed);',
    '    c *= 1.0 - 0.3*smoothstep(0.58, 0.74, g3)*(1.0 - lodF);',
    '    float lich = smoothstep(0.6, 0.7, n2(su*1.9 + 7.0)) * (0.6 + 0.4*g2);',
    '    c = mix(c, vec3(0.24, 0.26, 0.19), lich*0.55);',
    '    float moss = smoothstep(0.45, 0.85, n.y) * smoothstep(0.42, 0.62, fbm(su*0.7 + 3.0));',
    '    c = mix(c, vec3(0.035, 0.07, 0.018), moss*0.6);',
    '    base = c; flat0 = c; spec = 0.07; shin = 9.0;',
    '  } else if (m == 14.0) {', // bark
    '    float ba = atan(n.z, n.x); float fur = n2(vec2(ba*7.0, p.y*1.1))*0.6 + n2(vec2(ba*26.0, p.y*5.0))*0.4;',   // (bark: deep vertical furrows and plates, greener on the shaded side)
    '    base *= 0.45 + 0.75*fur; base = mix(base, base*vec3(0.75, 0.95, 0.6), smoothstep(0.2, -0.6, n.x*uSun.x + n.z*uSun.z)*0.45); flat0 = base; spec = 0.04;',
    '  } else {',
    '    spec = 0.55; shin = 48.0; wrap = 0.45;',  // glossy plastic: soft wrap lighting like a toy
    '  }',
    // contact darkening near the ground on vertical walls
    // HD relief: mortar joints, stone courses, slate edges, paving and tarmac grain catch the light (fades out before it can shimmer)
    '  float bk = (m == 4.0 || m == 18.0) ? 0.035 : (m == 3.0 || m == 15.0) ? 0.03 : (m == 20.0 || m == 11.0) ? 0.05 : m == 6.0 ? 0.02 : m == 2.0 ? 0.004 : (m == 5.0 || m == 16.0 || m == 19.0) ? 0.003 : 0.0;',
    '  bk *= (1.0 - lodM) * (1.0 - 0.65*uFlat) * (m == 4.0 ? 1.0 - smoothstep(0.006, 0.02, fwv) : 1.0);',
    '  if (bk > 0.0) {',
    '    bool vert = abs(n.y) <= 0.6; vec2 ub = vert ? uvW : uvH; float ee = 0.015;',
    '    float h0 = hgt(m, ub), hu = hgt(m, ub + vec2(ee, 0.0)), hv = hgt(m, ub + vec2(0.0, ee));',
    '    vec2 g = vec2(hu - h0, hv - h0) / ee;',
    '    vec3 T = vert ? (abs(n.x) > abs(n.z) ? vec3(0.0,0.0,1.0) : vec3(1.0,0.0,0.0)) : vec3(1.0,0.0,0.0);',
    '    vec3 Bt = vert ? vec3(0.0,1.0,0.0) : vec3(0.0,0.0,1.0);',
    '    n = normalize(n - bk * (g.x * T + g.y * Bt));',
    '    float gk = (m == 5.0 || m == 16.0 || m == 19.0) ? 0.05 : 0.25; ao *= mix(1.0 - gk + gk * h0, 1.0, 0.85 * uFlat);',   // grime in the joints (smooth plaster and render: barely - else a painted wall looks clouded)
    '  }',
    '  if (uFlat > 0.0 && m != 8.0 && m != 10.0 && m != 22.0) base = mix(base, mix(flat0, base, m == 13.0 ? 0.55 : (m == 12.0 || m == 18.0 || m == 4.0) ? 0.75 : (m == 5.0 || m == 16.0 || m == 19.0 || m == 22.0) ? 0.12 : 0.3), uFlat);',   // (cartoon: clean colours, the patterns only hinted)
    '  if (uPaint > 0.0 && m != 8.0 && m != 10.0 && m != 22.0) { float pk = (m == 5.0 || m == 23.0 || m == 21.0) ? 0.25 : 1.0, pd = n2(vW.xz*0.06 + vW.y*0.05)*0.65 + n2(uv*0.9)*0.35; base *= 1.0 + uPaint*pk*((pd - 0.5)*0.2); base = mix(base, base*vec3(1.04, 1.02, 0.94), uPaint*pk*smoothstep(0.55, 0.8, pd)*0.6); }',   // (indoors - plaster, ceilings, carpet - barely: brushed patches there read as stains)   // (painted: soft patches of warmer and cooler colour, as if brushed)
    '  if (uWall > 0.0 && m == 5.0 && abs(n.y) < 0.5 && !(p.x > -38.0 && p.x < 21.0 && p.z > -32.6 && p.z < -4.0)) {',   // (the corridors' plastered walls: warm white, a pale grey lower wall, a slim band in each floor's colour)
    '    float hs = mod(p.y + 0.2, 4.15) - 0.2, st = floor((p.y + 0.2) / 4.15);',
    '    vec3 lo = st < -0.5 ? vec3(0.56, 0.66, 0.58) : st < 0.5 ? vec3(0.5, 0.6, 0.7) : vec3(0.74, 0.6, 0.53);',   // (a quiet wayfinding colour for each floor: sage, steel blue, terracotta)
    '    vec3 pc = hs < 0.1 ? vec3(0.42, 0.43, 0.45) : hs < 1.0 ? vec3(0.87, 0.86, 0.83) : hs < 1.06 ? lo : vec3(0.96, 0.95, 0.93);',   // (a grey skirting, a hard-wearing pale grey lower wall, one slim band of the floor's colour, warm white above)
    '    base = mix(base, toLin(pc), uWall); }',
    '  if (m != 8.0 && m != 10.0 && m != 1.0 && m != 17.0) { float df = smoothstep(140.0, 320.0, length(uCam - vW)); base = mix(base, flat0 * 0.85, df); }',
    '  if (abs(n.y) < 0.5 && m != 8.0) ao *= mix(0.62, 1.0, smoothstep(0.0, 1.4, p.y + 0.02));',
    '  vec3 v = normalize(uCam - vW);',
    '  float sh = m == 10.0 ? mix(shadow(n), 1.0, 0.65) : shadow(n);',
    '  sh = mix(sh, smoothstep(0.42, 0.62, sh), uToon * (m == 10.0 ? 0.0 : 1.0));',   // (cartoon: shadows clean-edged, no speckled light leaking indoors)   // thin glass panes: no self-shadow stripes
    '  float d = max((dot(n, uSun) + wrap) / (1.0 + wrap), 0.0);',
    '  float hemi = n.y*0.5+0.5;',
    '  vec3 amb = mix(uGround, uSky, hemi) * ao;',
    '  amb = mix(amb, vec3(dot(amb, vec3(0.333))) * vec3(1.06, 1.0, 0.9), 0.55 * uToon * (1.0 - uCool));',
    '  amb = mix(amb, amb * vec3(0.86, 0.93, 1.12), uCool * (m == 2.0 ? 0.35 : 1.0));',   // (tarmac in shade stays grey, not blue)   // (painted adventure look: shade is cool blue-violet, sunlight warm)   // (cartoon: warm, neutral shade - no cold blue cast indoors)
    '  if (m == 22.0 || m == 23.0) amb = mix(uSky, vec3(dot(uSky, vec3(0.33))), 0.6) * 1.25 * ao;',   // (a ceiling indoors is lit by the room: the light off the floor and walls, not the grass outside)
    '  vec3 hv = normalize(uSun + v);',
    '  float sp = pow(max(dot(n,hv),0.0), shin) * spec * sh;',
    '  float fres = pow(1.0 - max(dot(n,v),0.0), 5.0);',
    '  float ct = (m == 28.0 || m == 29.0) ? 1.0 : 0.0;',   // (v181: the characters and the malware - toy figures, cartoon-lit in any style)
    '  float lit = d*sh; float tb = (smoothstep(0.03, 0.26, d)*0.7 + smoothstep(0.45, 0.72, d)*0.3) * sh; lit = mix(lit, tb, max(uToon, 0.6*ct));',
    '  amb *= 1.0 + 0.35*ct;',   // (cartoon: soft-edged light and shade bands)
    '  vec3 col = base*(amb*(1.0 + 0.55*uToon) + uSunCol*lit) + uSunCol*sp*(1.0 - 0.45*uToon);',
    '  col += tl * base * uSunCol * (pow(max(dot(-v, uSun), 0.0), 3.0) * 0.7 + 0.12) * (0.35 + 0.65*sh);',
    '  if (refl > 0.0) { vec3 r = reflect(-v, n);',
    '    vec3 rc = skyCol(vec3(r.x, abs(r.y), r.z));',
    '    float az = atan(r.z, r.x);',
    '    float sky = smoothstep(0.02 + 0.16*n2(vec2(az*9.0, 1.0)) * (0.6 + 0.4*n2(vec2(az*31.0, 3.0))), 0.25, r.y);',   // a skyline of trees and buildings
    '    rc = mix(mix(uGround*0.35, vec3(0.05,0.07,0.05), smoothstep(-0.05, 0.05, r.y)), rc, sky);',
    '    col = mix(col, rc, refl*(0.08 + 0.92*fres) + refl*0.25*(1.0-fres)*(m == 10.0 ? 1.0 : 0.0)); }',
    '  col += fres * uSky * (0.12 + wrap*0.5*(1.0 - tl)) * ao * (1.0 - 0.6*tl) + emis;',
    '  col = mix(col, col * vec3(0.9, 0.95, 1.08), uCool * (1.0 - lit) * (m == 2.0 ? 0.2 : 0.45));',
    '  col += uRim * pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.16 * ao * (1.0 - abs(n.y)) * (vec3(0.9) + uSky);',
    '  col += ct * pow(1.0 - max(dot(n, v), 0.0), 2.4) * 0.38 * ao * (vec3(0.85, 0.9, 1.0) + uSky*0.6) * (0.55 + 0.45*sh);',   // (their rim of light)   // (a soft rim light on the edges of things)
    '  float e = max(m == 13.0 ? 0.0 : vC.a, uGlow);',
    '  col = mix(col, base*2.2 + base*0.3, clamp(e,0.0,1.0));',
    '  float dist = length(uCam - vW);',
    '  float f = clamp((dist-uFogR.x)/(uFogR.y-uFogR.x),0.0,1.0);',
    '  vec3 fogc = skyCol(normalize(vec3(vW.x-uCam.x, 0.02, vW.z-uCam.z)));',
    '  col = mix(col, fogc, f*f*(3.0-2.0*f));',
    '  vec3 rh = col * (1.0 + col / 4.0) / (1.0 + col); rh = mix(rh, vec3(dot(rh, vec3(0.333))), smoothstep(0.75, 1.0, dot(rh, vec3(0.333))) * 0.35);',   // (the toon curve, its brightest highlights eased towards white rather than clipping)
    '  col = mix(aces(col * 0.92), rh * 1.02, uToon * 0.8);',
    '  float oa = m == 10.0 && uTint.a < 0.99 ? clamp(uTint.a + 0.22 + 0.5*fres, 0.0, 0.92) : uTint.a;',   // (glazing: the sky more and more opaque in it towards a glancing angle)
    '  gl_FragColor = vec4(sqrt(col), oa);',
    '}'
  ].join('\n');
  // grass field: a patch of blades tiled round the camera; terrain height and a grass mask come from textures
  var VSG = HP + [NOISE,
    'attribute vec4 aG; attribute vec3 aR;',
    'uniform vec4 uHB; uniform mat4 uPV; uniform mat4 uLPV; uniform vec2 uOrg; uniform sampler2D uHT; uniform sampler2D uMT; uniform vec4 uMB; uniform vec3 uCam; uniform vec3 uFoc; uniform float uTime; uniform float uRad; uniform float uDen;',
    'varying vec3 vCol; varying vec3 vN; varying vec3 vW; varying vec4 vLP; varying float vT;',
    'float hv(vec2 g){ vec4 c = texture2D(uHT, (g + 0.5) / 256.0); return (c.r*65280.0 + c.g*255.0) / 65535.0 * 128.0 - 64.0; }',
    'float hAt(vec2 p){ vec2 q = clamp((p - uHB.xy) / uHB.z, vec2(0.0), vec2(254.0)); vec2 g = floor(q); vec2 f = q - g;',   // (a 256-square of the ground's heights round you, re-laid as you go)
    '  float h0 = hv(g), h1 = hv(g + vec2(0.0,1.0)), h2 = hv(g + vec2(1.0,1.0)), h3 = hv(g + vec2(1.0,0.0));',
    '  return f.y >= f.x ? h0 + f.x*(h2-h1) + f.y*(h1-h0) : h0 + f.x*(h3-h0) + f.y*(h2-h3); }',
    'void main(){',
    '  vec2 root = uOrg + aG.xy;',
    '  vec2 mu = (root - uMB.xy) / uMB.z;',
    '  vec4 mk = texture2D(uMT, mu);',
    '  float dens = mk.b * step(0.0, mu.x) * step(0.0, mu.y) * step(mu.x, 1.0) * step(mu.y, 1.0);',
    '  float d = length(root - uFoc.xz);',
    '  float fade = 1.0 - smoothstep(uRad*0.6, uRad, d);',
    '  float on = step(aR.z, dens * uDen);',
    '  float H = (0.16 + 0.42*aR.y) * mix(0.42, 1.0, mk.a) * fade * on;',
    '  float a = aR.x * 6.2832; vec2 sd = vec2(cos(a), sin(a)); vec2 lean = vec2(-sd.y, sd.x) * (0.2 + 0.35*fract(aR.x*13.7));',
    '  float t = aG.z;',
    '  float w = 0.034 * (1.0 - t*0.9) * (0.7 + aR.y*0.6) * step(0.001, H);',
    // wind: gusts roll across the field as waves (bigger, slower ones and small fast ripples), every blade flutters a little in them
    '  vec2 WD = normalize(vec2(0.82, 0.46)), WP = vec2(-WD.y, WD.x);',
    '  float along = dot(root, WD), across = dot(root, WP);',
    '  float gust = n2(vec2(along*0.045 - uTime*0.55, across*0.03)) * 0.65 + n2(vec2(along*0.16 - uTime*1.9, across*0.12 + 4.0)) * 0.35;',
    '  gust = smoothstep(0.25, 0.85, gust);',
    '  float sway = sin(uTime*2.1 + along*0.4 + aR.x*6.0) * 0.12;',   // the steady back-and-forth
    '  float flutter = sin(uTime*9.0 + aR.x*60.0 + along) * 0.06 * gust;',
    '  float push = (0.18 + 0.9*gust + sway) * (0.6 + 0.4*aR.y);',
    '  vec2 bend = (lean + WD * push + WP * flutter) * t * t * H;',
    '  float droop = 1.0 - 0.3 * min(1.0, push*push) * t;',   // a bent blade gets lower, its length stays about the same
    '  vec3 p = vec3(root.x + sd.x*w*aG.w + bend.x, hAt(root) - 0.02 + H*t*droop, root.y + sd.y*w*aG.w + bend.y);',
    '  vW = p; vT = t;',
    '  vN = normalize(vec3(-sd.y, 0.0, sd.x));',
    '  float patchN = sin(root.x*0.061 + 1.3) * sin(root.y*0.047 + 0.4) * 0.5 + 0.5;',
    '  vec3 g = mix(vec3(0.27,0.4,0.16), vec3(0.37,0.5,0.22), clamp(aR.y*0.55 + patchN*0.45, 0.0, 1.0));',   // (the lawn's own greens: blades and ground one surface)
    '  g = mix(g, vec3(0.5,0.49,0.32), step(0.96, fract(aR.x*7.13)) * 0.55);',   // the odd dry blade
    '  g *= 1.0 + 0.22 * gust * t;',   // bent blades show their paler undersides: the travelling bright bands of a windy field
    '  vCol = g*g;',
    '  vLP = uLPV * vec4(p + vec3(0.0, 0.1, 0.0), 1.0);',
    '  gl_Position = H > 0.001 ? uPV * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);',
    '}'].join('\n');
  var FSG = HP + ['uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uGround; uniform vec3 uFog; uniform vec2 uFogR; uniform vec3 uCam; uniform sampler2D uShadow; uniform float uShadowOn; uniform float uShadowTexel;',
    'varying vec3 vCol; varying vec3 vN; varying vec3 vW; varying vec4 vLP; varying float vT;',
    'vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }',
    'float unpack(vec4 c){ return dot(c, vec4(1.0, 1.0/255.0, 1.0/65025.0, 1.0/16581375.0)); }',
    'void main(){',
    '  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; n = normalize(n * 0.6 + vec3(0.0, 0.8, 0.0));',
    '  float sh = 1.0;',
    '  if (uShadowOn > 0.5) { vec3 s = vLP.xyz / vLP.w * 0.5 + 0.5; if (s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 && s.z < 1.0) { sh = 0.0;',
    '    for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) sh += (s.z - 0.002 > unpack(texture2D(uShadow, s.xy + vec2(float(x), float(y)) * uShadowTexel * 0.7))) ? 0.0 : 0.25; } }',
    '  vec3 v = normalize(uCam - vW);',
    '  float dif = max(dot(n, uSun), 0.0);',
    '  float trans = pow(max(dot(-v, uSun), 0.0), 4.0) * 0.5 * vT;',   // sunlight through the blades
    '  float ao = mix(0.5, 1.0, vT);',
    '  vec3 amb = mix(uGround, uSky, 0.75) * ao;',
    '  vec3 col = vCol * (amb + uSunCol * (dif * 0.85 + trans) * sh * ao);',
    '  float dist = length(uCam - vW); float f = clamp((dist-uFogR.x)/(uFogR.y-uFogR.x),0.0,1.0);',
    '  col = mix(col, uFog, f*f*(3.0-2.0*f));',
    '  col = aces(col * 0.95);',
    '  gl_FragColor = vec4(sqrt(col), 1.0);',
    '}'].join('\n');
  // depth pass (shadow map), depth packed into RGBA so it works on every WebGL 1 device
  var VSD = HP + ['attribute vec3 aP; attribute float aM; attribute vec4 aC; attribute vec4 aI; attribute vec2 aJ; uniform mat4 uLPV; uniform mat4 uM; uniform float uTime; uniform float uMatO; uniform float uInst; varying float vM; varying float vA;', WIND,
    'void main(){ vec4 w; if (uInst > 0.5) { float ic = cos(aJ.x), is = sin(aJ.x); vec3 p = aP * aI.w; w = vec4(aI.xyz + vec3(p.x*ic + p.z*is, p.y, -p.x*is + p.z*ic), 1.0); } else w = uM * vec4(aP,1.0); vM = uMatO >= 0.0 ? uMatO : aM; vA = aC.a; w.xyz = wind(w.xyz, vM); gl_Position = uLPV * w; }'].join('\n');
  var FSD = HP + ['varying float vM; varying float vA;', LEAFFN,
    'vec4 pack(float d){ vec4 e = fract(vec4(1.0,255.0,65025.0,16581375.0)*d); e -= e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0); return e; }',
    'void main(){ float lf = vM - 13.0;',
    '  if (lf > 0.02 && lf < 0.49) { float lv = vA * 4.0, lev = floor(lv), lsh; vec2 lu = vec2((lf - 0.05) / 0.4, fract(lv) / 0.96);',
    '    if (leafCard(lu, lev < 0.5 ? 5.0 : lev < 1.5 ? 9.0 : 16.0, 0.0, lsh) < 0.5) discard; }',
    '  gl_FragColor = pack(gl_FragCoord.z); }'].join('\n');
  // sky: full-screen triangle
  var VSS = 'attribute vec2 aQ; varying vec2 vQ; void main(){ vQ = aQ; gl_Position = vec4(aQ, 0.9999, 1.0); }';
  var FSS = HP + ['varying vec2 vQ; uniform mat4 uInv; uniform vec3 uCam; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uFog; uniform vec3 uZenith; uniform float uTime; uniform float uCloud; uniform float uNight;', NOISE,
    'void main(){',
    '  vec4 w = uInv * vec4(vQ, 1.0, 1.0); vec3 d = normalize(w.xyz/w.w - uCam);',
    '  float t = clamp(d.y, 0.0, 1.0);',
    '  vec3 col = mix(uFog, uZenith, pow(t, 0.55));',
    '  float s = max(dot(d, uSun), 0.0);',
    '  col += uSunCol * (pow(s, 900.0)*6.0*(1.0+uNight*2.0) + pow(s, 12.0)*0.18 + pow(s, 3.0)*0.06*(1.0-uNight));',
    '  if (uNight > 0.0 && d.y > 0.0) { vec2 sp = d.xz / (d.y + 0.35) * 160.0; float st = step(0.9965, h21(floor(sp))) * smoothstep(0.0, 0.25, d.y); float tw = 0.6 + 0.4*sin(uTime*3.0 + h21(floor(sp))*40.0); col += vec3(0.9,0.95,1.0) * st * tw * uNight * 1.4; }',
    '  if (d.y > 0.0) {',
    '    vec2 cp = d.xz / (d.y + 0.08) * 1.6 + vec2(uTime*0.012, uTime*0.004);',
    '    float cr = fbm(cp) * 1.1 + fbm(cp*2.3 + 4.0)*0.35 + fbm(cp*6.1 + 9.0)*0.12;',
    '    float c = smoothstep(0.55 - uCloud*0.25, 0.95, cr) * smoothstep(0.0, 0.18, d.y);',
    '    float th = smoothstep(0.85, 1.35, cr);',   // (thick cloud: a grey, shaded underside; thin edges bright, silvered towards the sun)
    '    vec3 cc = mix(mix(vec3(0.97,0.97,1.0), uFog*0.85, 0.3) * (1.0 - 0.32*th), uFog*1.6 + 0.02, uNight) + uSunCol*(0.12*pow(s,4.0) + 0.25*pow(s,24.0)*(1.0 - th));',
    '    col = mix(col, cc, c*0.85);',
    '  }',
    '  col = mix(col, uFog * 1.04 + uSunCol * 0.03 * pow(s, 2.0), exp(-max(d.y, 0.0) * 14.0) * 0.35);',   // (a pale band of haze along the horizon, warmer towards the sun)
    '  col = aces(col*1.05); gl_FragColor = vec4(sqrt(col), 1.0);',
    '}'].join('\n');

  // ---- post-processing ----
  var VSQ = 'attribute vec2 aQ; varying vec2 vU; void main(){ vU = aQ*0.5+0.5; gl_Position = vec4(aQ, 0.0, 1.0); }';
  var FSB = HP + ['varying vec2 vU; uniform sampler2D uT; uniform vec2 uPx; uniform float uTh;',
    'vec3 s(vec2 o){ vec3 c = texture2D(uT, vU + o*uPx).rgb; float l = max(c.r, max(c.g, c.b)); return c * smoothstep(uTh, uTh + 0.25, l); }',
    'void main(){ vec3 c = s(vec2(-1.0,-1.0)) + s(vec2(1.0,-1.0)) + s(vec2(-1.0,1.0)) + s(vec2(1.0,1.0)); gl_FragColor = vec4(c*0.25, 1.0); }'].join('\n');
  var FSBL = HP + ['varying vec2 vU; uniform sampler2D uT; uniform vec2 uDir;',
    'void main(){ vec3 c = texture2D(uT, vU).rgb*0.227;',
    ' c += (texture2D(uT, vU + uDir*1.384).rgb + texture2D(uT, vU - uDir*1.384).rgb)*0.316;',
    ' c += (texture2D(uT, vU + uDir*3.230).rgb + texture2D(uT, vU - uDir*3.230).rgb)*0.070;',
    ' gl_FragColor = vec4(c, 1.0); }'].join('\n');
  var FSC = HP + ['varying vec2 vU; uniform sampler2D uT; uniform sampler2D uB; uniform vec2 uPx; uniform float uBloom; uniform float uVig; uniform float uSat; uniform float uTime; uniform float uInk; uniform float uCine;',
    'const vec3 LU = vec3(0.299, 0.587, 0.114);',
    'vec3 fxaa(vec2 uv){',
    '  vec3 nw = texture2D(uT, uv + vec2(-1.0,-1.0)*uPx).rgb, ne = texture2D(uT, uv + vec2(1.0,-1.0)*uPx).rgb;',
    '  vec3 sw = texture2D(uT, uv + vec2(-1.0,1.0)*uPx).rgb, se = texture2D(uT, uv + vec2(1.0,1.0)*uPx).rgb, m = texture2D(uT, uv).rgb;',
    '  float lnw = dot(nw,LU), lne = dot(ne,LU), lsw = dot(sw,LU), lse = dot(se,LU), lm = dot(m,LU);',
    '  float mn = min(lm, min(min(lnw,lne), min(lsw,lse))), mx = max(lm, max(max(lnw,lne), max(lsw,lse)));',
    '  vec2 dir = vec2(-((lnw+lne)-(lsw+lse)), (lnw+lsw)-(lne+lse));',
    '  float red = max((lnw+lne+lsw+lse)*0.03125, 0.0078125);',
    '  float rcp = 1.0/(min(abs(dir.x), abs(dir.y)) + red);',
    '  dir = clamp(dir*rcp, -8.0, 8.0) * uPx;',
    '  vec3 a = 0.5*(texture2D(uT, uv + dir*(-0.1667)).rgb + texture2D(uT, uv + dir*0.1667).rgb);',
    '  vec3 b = a*0.5 + 0.25*(texture2D(uT, uv - dir*0.5).rgb + texture2D(uT, uv + dir*0.5).rgb);',
    '  float lb = dot(b, LU); return (lb < mn || lb > mx) ? a : b;',
    '}',
    'void main(){',
    '  vec3 c = fxaa(vU);',
    '  vec3 b4 = 0.25*(texture2D(uT, vU + vec2(uPx.x, 0.0)).rgb + texture2D(uT, vU - vec2(uPx.x, 0.0)).rgb + texture2D(uT, vU + vec2(0.0, uPx.y)).rgb + texture2D(uT, vU - vec2(0.0, uPx.y)).rgb);',
    '  c = max(c + (c - b4) * 0.3, 0.0);',   // (v192) a light sharpen: the picture is drawn below screen size on most machines and was soft
    '  if (uInk > 0.0) {',   // cartoon ink: a soft dark line where the picture changes sharply (object edges, not texture)
    '    float a0 = dot(texture2D(uT, vU + vec2(-1.0,-1.0)*uPx).rgb, LU), a1 = dot(texture2D(uT, vU + vec2(0.0,-1.0)*uPx).rgb, LU), a2 = dot(texture2D(uT, vU + vec2(1.0,-1.0)*uPx).rgb, LU);',
    '    float b0 = dot(texture2D(uT, vU + vec2(-1.0,0.0)*uPx).rgb, LU), b2 = dot(texture2D(uT, vU + vec2(1.0,0.0)*uPx).rgb, LU);',
    '    float c0 = dot(texture2D(uT, vU + vec2(-1.0,1.0)*uPx).rgb, LU), c1 = dot(texture2D(uT, vU + vec2(0.0,1.0)*uPx).rgb, LU), c2 = dot(texture2D(uT, vU + vec2(1.0,1.0)*uPx).rgb, LU);',
    '    float gx = (a2 + 2.0*b2 + c2) - (a0 + 2.0*b0 + c0), gy = (c0 + 2.0*c1 + c2) - (a0 + 2.0*a1 + a2);',
    '    c *= 1.0 - uInk * smoothstep(0.3, 0.65, sqrt(gx*gx + gy*gy)); }',
    '  vec3 bl = texture2D(uB, vU).rgb;',
    '  c += bl * uBloom;',
    '  vec3 tm = (c*(2.51*c + 0.03))/(c*(2.43*c + 0.59) + 0.14); c = mix(c, tm, 0.28);',   // (v192) a filmic shoulder: bright walls and sky roll off instead of clipping flat
    '  float l = dot(c, LU); c = mix(vec3(l), c, uSat);',   // saturation
    '  c = c*c*(3.0-2.0*c)*0.35 + c*0.65;',                  // gentle S-curve contrast
    '  vec2 q = vU - 0.5; c *= 1.0 - dot(q, q) * uVig;',      // vignette
    '  if (uCine > 0.0) {',   // the films: a filmic shoulder on the highlights, a touch less saturation, warmer, fine moving grain, a deeper vignette
    '    vec3 fc = (c*(2.51*c + 0.03))/(c*(2.43*c + 0.59) + 0.14); c = mix(c, fc, 0.45*uCine);',
    '    float lg = dot(c, LU); c = mix(vec3(lg), c, 1.0 - 0.07*uCine) * mix(vec3(1.0), vec3(1.025, 1.0, 0.965), uCine);',
    '    c += (fract(sin(dot(vU*vec2(91.7, 37.3) + fract(uTime*7.13), vec2(12.9898,78.233))) * 43758.5453) - 0.5) * 0.03 * uCine;',
    '    vec2 q2 = vU - 0.5; c *= 1.0 - dot(q2, q2) * 0.3 * uCine; }',
    '  c += (fract(sin(dot(vU*vec2(12.9898,78.233), vec2(1.0))) * 43758.5453) - 0.5) * 0.008;',   // fine dither (stops banding; fixed, so nothing crawls)
    '  gl_FragColor = vec4(c, 1.0);',
    '}'].join('\n');
  function makeTarget(gl, w, h, depth) {
    var t = { w: w, h: h, tex: gl.createTexture(), fb: gl.createFramebuffer() };
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    // depth for the scene: 24-bit (as the depth-stencil format gives) - with 16 bits, faces a centimetre or two apart (a wall and
    // its lining, a sill and its wall) fought over every pixel a few metres off and the walls shimmered as you moved
    if (depth) { t.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, t.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_STENCIL, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, t.rb);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, null);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.rb); } }
    t.ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return t;
  }
  function freeTarget(gl, t) { if (!t) return; gl.deleteTexture(t.tex); if (t.fb) gl.deleteFramebuffer(t.fb); if (t.rb) gl.deleteRenderbuffer(t.rb); }
  // (the anti-aliased picture: the scene is drawn straight into the canvas's own buffer - multisampled, so every edge is smoothed,
  //  which a texture to draw into cannot be in WebGL 1 - and then copied (the copy resolves the samples) into this texture for the
  //  glow and the grade; RGB, as the canvas has no alpha)
  function makeCopy(gl, w, h) { var t = { w: w, h: h, tex: gl.createTexture(), copy: true, ok: true }; gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, w, h, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }

  function compile(gl, vs, fs, attrs, unis) {
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(pr, 0, attrs[0]);
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    var o = { pr: pr, a: {}, u: {} };
    attrs.forEach(function (k) { o.a[k] = gl.getAttribLocation(pr, k); });
    unis.forEach(function (k) { o.u[k] = gl.getUniformLocation(pr, k); });
    return o;
  }

  function Renderer(canvas) {
    var gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) || canvas.getContext('experimental-webgl');
    if (!gl) throw new Error('WebGL not available');
    this.gl = gl; this.canvas = canvas;
    var ca = gl.getContextAttributes ? gl.getContextAttributes() : null; this.msaa = !!(ca && ca.antialias && gl.getParameter(gl.SAMPLES) > 1) && !/[?&]msaa=0/.test(location.search);
    var dd = gl.getExtension('OES_standard_derivatives'), FS = (dd ? DD_ON : '') + HP + (dd ? FWU_DD : FWU_NO) + FSMAIN;
    var MAINU = ['uPCF', 'uLand', 'uLandR', 'uLandOn', 'uToon', 'uFlat', 'uRim', 'uWall', 'uCool', 'uPaint', 'uClip', 'uNOff', 'uPV', 'uM', 'uNM', 'uLPV', 'uMatO', 'uTint', 'uSun', 'uSunCol', 'uSky', 'uGround', 'uZenith', 'uFog', 'uFogR', 'uCam', 'uGlow', 'uTime', 'uShadow', 'uShadowOn', 'uShadowTexel', 'uNight', 'uSK'];
    MAINU.push('uInst'); var MA = ['aP', 'aN', 'aC', 'aM', 'aI', 'aJ'];
    try { this.main = compile(gl, VS, FS, MA, MAINU); } catch (e) { FS = HP + FWU_NO + FSMAIN; this.main = null; }
    if (!this.main) this.main = compile(gl, VS, FS, MA, MAINU);
    this.depth = compile(gl, VSD, FSD, ['aP', 'aM', 'aC', 'aI', 'aJ'], ['uLPV', 'uM', 'uTime', 'uMatO', 'uInst']);
    // (one mesh drawn many times over - the hedgerows' and the woods' thousands of bushes: Renderer.drawInst)
    this.instX = /[?&]inst=0/.test(location.search) ? null : gl.getExtension('ANGLE_instanced_arrays');
    this.skyP = compile(gl, VSS, FSS, ['aQ'], ['uInv', 'uCam', 'uSun', 'uSunCol', 'uFog', 'uZenith', 'uTime', 'uCloud', 'uNight']);
    try {
      this.pBright = compile(gl, VSQ, FSB, ['aQ'], ['uT', 'uPx', 'uTh']);
      this.pBlur = compile(gl, VSQ, FSBL, ['aQ'], ['uT', 'uDir']);
      this.pComp = compile(gl, VSQ, FSC, ['aQ'], ['uT', 'uB', 'uPx', 'uBloom', 'uVig', 'uSat', 'uTime', 'uInk', 'uCine']);
      this.postOn = true;
    } catch (e) { this.postOn = false; }
    try {   // grass blades need texture reads in the vertex shader (almost every device has them)
      if (gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) >= 2) this.grassP = compile(gl, VSG, FSG, ['aG', 'aR'], ['uHB', 'uPV', 'uLPV', 'uOrg', 'uHT', 'uMT', 'uMB', 'uCam', 'uFoc', 'uTime', 'uRad', 'uDen', 'uSun', 'uSunCol', 'uSky', 'uGround', 'uFog', 'uFogR', 'uShadow', 'uShadowOn', 'uShadowTexel']);
    } catch (e) { this.grassP = null; if (window.console) console.warn('grass field off', e); }
    this.skyBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.meshCache = {};
    this.scale = 1; this.shadowSize = 2048; this.shadowsOn = true; this.pass = 'main'; this.LPV = M4.ident();
    this.env = { sun: norm([0.45, 0.62, 0.36]), sunCol: [1.55, 1.48, 1.32], sky: [0.44, 0.58, 0.82], ground: [0.29, 0.31, 0.22], fog: [0.8, 0.88, 0.98], zenith: [0.2, 0.5, 0.96], fogR: [90, 260], cloud: 0.5, night: 0, bloom: 0.4, sat: 1.2, vig: 0.4, toon: 1, ink: 0.4 };   // (the cartoon look: bright, clean, soft bands of light and shade, a soft ink line)
    this.cur = null;
    var sn = 1; try { var q = /[?&]style=(\d)/.exec(location.search); sn = q ? +q[1] : BC.STYLE_DEFAULT; } catch (er) { }
    this.setStyle(sn);
  }
  // ---- the art styles: six looks from realistic to stylised (the lighting model is the same; these dials shape it) ----
  //  toon: soft light-and-shade bands, clean shadow edges, a gentler tone curve; flat: simpler, cleaner textures; rim: a soft light on
  //  the edges of things; ink: an outline where the picture changes sharply; wall: the painted, colour-coded walls indoors
  BC.STYLES = [
    { id: 1, name: 'Storybook realism', d: 'Real light and materials, gently simplified; a whisper of outline', toon: 0.25, flat: 0.35, rim: 0.06, ink: 0.12, sat: 1.07, bloom: 0.5, vig: 0.6, sky: [0.4, 0.52, 0.72], sunCol: [1.6, 1.47, 1.28] },
    { id: 2, name: 'Animated film', d: 'Soft, warm, rounded light like an animated feature; no outlines', toon: 0.4, flat: 0.55, rim: 0.16, ink: 0, sat: 1.14, bloom: 0.62, vig: 0.55, sky: [0.44, 0.55, 0.78], sunCol: [1.65, 1.5, 1.25] },
    { id: 3, name: 'Graphic novel', d: 'Crisp light and shade with clear ink outlines; real textures kept', toon: 0.65, flat: 0.3, rim: 0.05, ink: 0.42, sat: 1.02, bloom: 0.35, vig: 0.8, sky: [0.38, 0.48, 0.68], sunCol: [1.6, 1.48, 1.3] },
    { id: 4, name: 'Clay model', d: 'Clean, soft, slightly matte surfaces, bright and friendly; no outlines', toon: 0.15, flat: 0.8, rim: 0.1, ink: 0, sat: 1.12, bloom: 0.45, vig: 0.45, sky: [0.46, 0.56, 0.74], sunCol: [1.5, 1.45, 1.36] },
    { id: 5, name: 'Realistic + outline', d: 'Close to the photo-real look, with a fine ink line to pick things out', toon: 0.05, flat: 0.12, rim: 0.03, ink: 0.22, sat: 1.04, bloom: 0.55, vig: 0.85, sky: [0.38, 0.48, 0.66], sunCol: [1.6, 1.46, 1.26] },
    { id: 6, name: 'Painterly', d: 'Soft painted light, rich colour and a glow, a light pencil line', toon: 0.35, flat: 0.6, rim: 0.12, ink: 0.15, sat: 1.18, bloom: 0.75, vig: 0.65, sky: [0.48, 0.56, 0.74], sunCol: [1.7, 1.5, 1.22] },
    // the chosen look (Dec 2026): an open-world adventure painted look - soft two-tone cel light, warm sun and cool blue-violet shade,
    //  hand-painted colour patches instead of fine texture, a bright rim on every edge, lush saturated greens, strong blue aerial haze
    //  over the distance, a bloom on the light; no ink lines
    { id: 7, name: 'Adventure painterly', d: 'Painted open-world look: soft cel light, cool shade, bright rims, blue haze in the distance', toon: 0.55, flat: 0.6, rim: 0.3, ink: 0, sat: 1.14, bloom: 0.5, vig: 0.38, cool: 1, paint: 1,
      sky: [0.42, 0.56, 0.82], sunCol: [1.6, 1.48, 1.26], zenith: [0.16, 0.42, 0.92], fog: [0.72, 0.84, 0.98], haze: [140, 1250] }];
  // the default from v147 (Dec 2026): real light and real materials - the textures of grass, stone, bark and brick kept, deep shade
  //  and clear contrast, a natural (not toy) colour range and a soft haze into the distance
  BC.STYLES.push({ id: 8, name: 'Natural daylight', d: 'Real light and materials: textured grass, stone and bark, deeper shade, natural colour, a soft haze', toon: 0.03, flat: 0.05, rim: 0.05, ink: 0, sat: 1.16, bloom: 0.36, vig: 0.42, cool: 0.35, paint: 0,
    sky: [0.29, 0.38, 0.55], sunCol: [1.92, 1.74, 1.5], zenith: [0.2, 0.41, 0.78], fog: [0.7, 0.78, 0.88], haze: [230, 1900] });
  BC.STYLE_DEFAULT = 8;
  Renderer.prototype.setStyle = function (n) { var st = BC.STYLES.filter(function (q) { return q.id === n; })[0] || BC.STYLES[0], e = this.env;
    ['toon', 'flat', 'rim', 'ink', 'sat', 'bloom', 'vig'].forEach(function (k) { e[k] = st[k]; }); e.cool = st.cool || 0; this.styleCool = e.cool; e.paint = st.paint || 0; e.sky = st.sky.slice(); e.sunCol = st.sunCol.slice(); this.style = st.id;
    if (st.zenith) e.zenith = st.zenith.slice(); if (st.fog) e.fog = st.fog.slice(); this.styleFog = st.haze ? st.haze.slice() : null; if (this.styleFog) e.fogR = this.styleFog.slice();
    try { localStorage.setItem('mbctf-style', String(st.id)); } catch (er) { } return st; };
  Renderer.prototype.use = function (P) { if (this.cur !== P) { var gl = this.gl; for (var i = 0; i < 6; i++) gl.disableVertexAttribArray(i); gl.useProgram(P.pr); this.cur = P; this.lastMesh = null; } };
  Renderer.prototype.upload = function (b) {
    var gl = this.gl, m = { n: b.count, bufs: [] };
    [[b.p, 3, 'aP'], [b.n, 3, 'aN'], [b.c, 4, 'aC'], [b.m, 1, 'aM']].forEach(function (x) {
      var d = gaData(x[0]), buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, d instanceof Float32Array ? d : new Float32Array(d), gl.STATIC_DRAW);
      m.bufs.push([buf, x[1], x[2]]);
    });
    return m;
  };
  // a big static mesh (all in world co-ordinates) split into square tiles of the map: its triangles regrouped tile by tile in the one
  //  set of buffers, each tile with a bounding sphere, so a frame draws only the tiles in view (and, for things too small to see from
  //  afar, within maxD metres), and neighbouring visible tiles in a single call
  Renderer.prototype.uploadTiles = function (b, cell, maxD) {
    // (v181: a counting sort into typed arrays - the object of string keys and an array per tile took a couple of seconds at load)
    var gl = this.gl, n = b.count, nt = (n / 3) | 0, P = gaData(b.p), BN = gaData(b.n), BCc = gaData(b.c), BM = gaData(b.m), tb = new Int32Array(nt), idx = new Map(), keys = [], cnt = [];
    for (var t = 0; t < nt; t++) { var o = t * 9, cx = (P[o] + P[o + 3] + P[o + 6]) / 3, cz = (P[o + 2] + P[o + 5] + P[o + 8]) / 3;
      var k = (Math.floor(cz / cell) + 100000) * 200000 + (Math.floor(cx / cell) + 100000), bi = idx.get(k);
      if (bi === undefined) { bi = keys.length; idx.set(k, bi); keys.push(k); cnt.push(0); } tb[t] = bi; cnt[bi]++; }
    var order = keys.map(function (k, i) { return i; }).sort(function (u, v) { return keys[u] - keys[v]; }), start = new Int32Array(keys.length), acc = 0;
    order.forEach(function (bi) { start[bi] = acc; acc += cnt[bi]; });
    var fill = start.slice(), list = new Int32Array(nt); for (t = 0; t < nt; t++) list[fill[tb[t]]++] = t;
    var p = new Float32Array(nt * 9), nn = new Float32Array(nt * 9), c = new Float32Array(nt * 12), m = new Float32Array(nt * 3), w = 0, tiles = [];
    order.forEach(function (bi) { var s = w, x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, K = keys[bi], kz = Math.floor(K / 200000), kx = K - kz * 200000, e = start[bi] + cnt[bi];
      for (var q = start[bi]; q < e; q++) { var t3 = list[q] * 3;
        for (var v = 0; v < 3; v++) { var i = t3 + v, X = P[i * 3], Y = P[i * 3 + 1], Z = P[i * 3 + 2]; p[w * 3] = X; p[w * 3 + 1] = Y; p[w * 3 + 2] = Z;
          if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z;
          nn[w * 3] = BN[i * 3]; nn[w * 3 + 1] = BN[i * 3 + 1]; nn[w * 3 + 2] = BN[i * 3 + 2];
          c[w * 4] = BCc[i * 4]; c[w * 4 + 1] = BCc[i * 4 + 1]; c[w * 4 + 2] = BCc[i * 4 + 2]; c[w * 4 + 3] = BCc[i * 4 + 3]; m[w] = BM[i]; w++; } }
      tiles.push({ s: s, n: w - s, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 0.01, gx: (kx - 100000 + 0.5) * cell, gz: (kz - 100000 + 0.5) * cell }); });
    var mesh = { n: w, bufs: [], tiles: tiles, maxD: maxD || 0 };
    [[p, 3, 'aP'], [nn, 3, 'aN'], [c, 4, 'aC'], [m, 1, 'aM']].forEach(function (x) {
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, x[0], gl.STATIC_DRAW); mesh.bufs.push([buf, x[1], x[2]]); });
    return mesh;
  };
  // the six planes of a view's frustum (from its projection x view matrix), normalised, for sphere tests
  function planes(m) {
    var r = [[m[3] + m[0], m[7] + m[4], m[11] + m[8], m[15] + m[12]], [m[3] - m[0], m[7] - m[4], m[11] - m[8], m[15] - m[12]],
      [m[3] + m[1], m[7] + m[5], m[11] + m[9], m[15] + m[13]], [m[3] - m[1], m[7] - m[5], m[11] - m[9], m[15] - m[13]],
      [m[3] + m[2], m[7] + m[6], m[11] + m[10], m[15] + m[14]], [m[3] - m[2], m[7] - m[6], m[11] - m[10], m[15] - m[14]]], o = new Float32Array(24);
    for (var i = 0; i < 6; i++) { var L = Math.hypot(r[i][0], r[i][1], r[i][2]) || 1; for (var j = 0; j < 4; j++) o[i * 4 + j] = r[i][j] / L; }
    return o;
  }
  // instances: [x, y, z, scale, turn, tint, radius] each, sorted into cell-square tiles for culling (as uploadTiles' are), uploaded as
  //  six floats apiece; a template mesh is then drawn once per instance, a tile at a time (Renderer.drawInst)
  Renderer.prototype.uploadInst = function (list, cell) {
    var gl = this.gl, map = new Map(), keys = [];
    list.forEach(function (o) { var k = (Math.floor(o[2] / cell) + 100000) * 200000 + (Math.floor(o[0] / cell) + 100000), L = map.get(k); if (!L) { L = []; map.set(k, L); keys.push(k); } L.push(o); });
    keys.sort(function (a, b) { return a - b; });
    var F = new Float32Array(list.length * 6), tiles = [], w = 0;
    keys.forEach(function (k) { var L = map.get(k), s = w, cx = 0, cy = 0, cz = 0, r = 0, kz = Math.floor(k / 200000), kx = k - kz * 200000;
      L.forEach(function (o) { F[w * 6] = o[0]; F[w * 6 + 1] = o[1]; F[w * 6 + 2] = o[2]; F[w * 6 + 3] = o[3]; F[w * 6 + 4] = o[4]; F[w * 6 + 5] = o[5]; w++; cx += o[0]; cy += o[1]; cz += o[2]; });
      cx /= L.length; cy /= L.length; cz /= L.length; L.forEach(function (o) { r = Math.max(r, Math.hypot(o[0] - cx, o[1] - cy, o[2] - cz) + (o[6] || 2)); });
      tiles.push({ s: s, n: L.length, x: cx, y: cy, z: cz, r: r, gx: (kx - 100000 + 0.5) * cell, gz: (kz - 100000 + 0.5) * cell }); });
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, F, gl.STATIC_DRAW);
    return { buf: buf, tiles: tiles, n: list.length };
  };
  Renderer.prototype.drawInst = function (tpl, I) {
    var gl = this.gl, X = this.instX, P = this.cur, shadow = this.pass === 'shadow'; if (!X || !P || !(P.a.aI >= 0) || !(P.a.aJ >= 0)) return false;
    for (var i = 0; i < tpl.bufs.length; i++) { var b = tpl.bufs[i], loc = P.a[b[2]]; if (loc === undefined || loc < 0) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, b[0]); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, b[1], gl.FLOAT, false, 0, 0); }
    this.lastMesh = null;
    gl.uniform1f(P.u.uInst, 1); gl.uniform1f(P.u.uMatO, -1); if (!shadow) { gl.uniform4f(P.u.uTint, 1, 1, 1, 1); gl.uniform1f(P.u.uGlow, 0); }
    var li = P.a.aI, lj = P.a.aJ; gl.bindBuffer(gl.ARRAY_BUFFER, I.buf); gl.enableVertexAttribArray(li); gl.enableVertexAttribArray(lj); X.vertexAttribDivisorANGLE(li, 1); X.vertexAttribDivisorANGLE(lj, 1);
    var T = I.tiles, pl = shadow ? this.lPlanes : this.vPlanes, e = this.camEye || [0, 0, 0], md = shadow || !I.maxD || window.__allD ? 0 : I.maxD;
    for (var k = 0; k < T.length; k++) { var t = T[k], vis = true;
      if (md) { var dx = t.x - e[0], dy = t.y - e[1], dz = t.z - e[2], R2 = md + t.r; if (dx * dx + dy * dy + dz * dz > R2 * R2) vis = false; }
      if (vis && I.band) { var bx = t.gx - e[0], bz = t.gz - e[2], bd = bx * bx + bz * bz; if (bd < I.band[0] * I.band[0] || bd >= I.band[1] * I.band[1]) vis = false; }
      if (vis && pl) for (var q = 0; q < 24; q += 4) if (pl[q] * t.x + pl[q + 1] * t.y + pl[q + 2] * t.z + pl[q + 3] < -t.r) { vis = false; break; }
      if (!vis) continue;
      gl.vertexAttribPointer(li, 4, gl.FLOAT, false, 24, t.s * 24); gl.vertexAttribPointer(lj, 2, gl.FLOAT, false, 24, t.s * 24 + 16);
      X.drawArraysInstancedANGLE(gl.TRIANGLES, 0, tpl.n, t.n); }
    X.vertexAttribDivisorANGLE(li, 0); X.vertexAttribDivisorANGLE(lj, 0); gl.disableVertexAttribArray(li); gl.disableVertexAttribArray(lj);
    gl.uniform1f(P.u.uInst, 0); return true;
  };
  Renderer.prototype.drawTiles = function (mesh) {
    var gl = this.gl, T = mesh.tiles, shadow = this.pass === 'shadow', pl = shadow ? this.lPlanes : this.vPlanes, e = this.camEye || [0, 0, 0];
    var md = shadow || !mesh.maxD || window.__allD ? 0 : mesh.maxD, a = -1, z = 0, nd = 0;
    for (var i = 0; i < T.length; i++) { var t = T[i], vis = true;
      if (md) { var dx = t.x - e[0], dy = t.y - e[1], dz = t.z - e[2], R2 = md + t.r; if (dx * dx + dy * dy + dz * dz > R2 * R2) vis = false; }
      if (vis && mesh.band) { var bx = t.gx - e[0], bz = t.gz - e[2], bd = bx * bx + bz * bz; if (bd < mesh.band[0] * mesh.band[0] || bd >= mesh.band[1] * mesh.band[1]) vis = false; }   // (levels of detail: by the tile's own square)
      if (vis && pl) for (var k = 0; k < 24; k += 4) if (pl[k] * t.x + pl[k + 1] * t.y + pl[k + 2] * t.z + pl[k + 3] < -t.r) { vis = false; break; }
      if (!vis) continue;
      if (a >= 0 && z === t.s) z = t.s + t.n; else { if (a >= 0) { gl.drawArrays(gl.TRIANGLES, a, z - a); nd++; } a = t.s; z = t.s + t.n; } }
    if (a >= 0) { gl.drawArrays(gl.TRIANGLES, a, z - a); nd++; }
    return nd;
  };
  Renderer.prototype.prim = function (name, prim) {
    if (this.meshCache[name]) return this.meshCache[name];
    var b = new Builder(); b.add(prim, M4.ident(), [1, 1, 1, 0], 0);
    return (this.meshCache[name] = this.upload(b));
  };
  Renderer.prototype.resize = function () {
    var c = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2) * this.scale;
    // (v215: the canvas's size on the page read only when it may have changed - reading it every frame made the browser lay the
    //  page out again each frame, the HUD having changed since)
    var self = this; if (!this._szL) { this._szL = true; var upd = function () { self._sz = null; };
      window.addEventListener('resize', upd); window.addEventListener('orientationchange', upd); document.addEventListener('fullscreenchange', upd);
      if (window.ResizeObserver) { this._ro = new ResizeObserver(upd); this._ro.observe(c); } }
    if (!this._sz || !this._sz[0]) this._sz = [c.clientWidth, c.clientHeight];
    var w = Math.floor(this._sz[0] * dpr), h = Math.floor(this._sz[1] * dpr);
    var budget = this.maxPix || 2100000;
    if (w * h > budget) { var k = Math.sqrt(budget / (w * h)); w = Math.floor(w * k); h = Math.floor(h * k); }
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  };
  // ---- shadow pass ----
  Renderer.prototype.setShadowSize = function (n) {
    var gl = this.gl; this.shadowSize = n;
    if (this.sTex) { gl.deleteTexture(this.sTex); gl.deleteFramebuffer(this.sFb); gl.deleteRenderbuffer(this.sRb); }
    this.sTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.sFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sTex, 0);
    this.sRb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.sRb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, n, n);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.sRb);
    var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) this.shadowsOn = false;
  };
  Renderer.prototype.beginShadow = function (cx, cy, cz, half, t) {
    if (!this.shadowsOn) return false;
    if (!this.sTex) this.setShadowSize(this.shadowSize);
    if (!this.shadowsOn) return false;
    var gl = this.gl, L = this.env.sun;
    var V = M4.lookAt([L[0] * 200, L[1] * 200, L[2] * 200], [0, 0, 0], [0, 1, 0]);
    // (the map is pinned to whole texels, and its depth range to whole metres, so redrawing it as you move gives exactly the same
    // shadows where nothing has moved - no crawling edges or speckle; the range is no deeper than it needs to be, and the bias
    // against self-shadowing is set in metres, so light no longer leaks a metre down the walls under every roof)
    var c = M4.xform(V, cx, cy, cz), texel = half * 2 / this.shadowSize, R2 = half + 45;
    var sx = Math.round(c[0] / texel) * texel, sy = Math.round(c[1] / texel) * texel, sz = Math.round(c[2]);
    var Pm = M4.ortho(sx - half, sx + half, sy - half, sy + half, -sz - R2, -sz + R2);
    this.LPV = M4.mul(Pm, V); this.lPlanes = planes(this.LPV); this.nOff = texel * 1.8; this.sK = 1 / (2 * R2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sFb); gl.viewport(0, 0, this.shadowSize, this.shadowSize);
    gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.use(this.depth); this.pass = 'shadow';
    gl.uniformMatrix4fv(this.depth.u.uLPV, false, this.LPV); gl.uniform1f(this.depth.u.uTime, t || 0);
    gl.cullFace(gl.FRONT);
    return true;
  };
  Renderer.prototype.endShadow = function () { var gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.cullFace(gl.BACK); this.pass = 'main'; };
  Renderer.prototype.begin = function (cam, t) {
    var gl = this.gl, e = this.env; this.resize();
    var W = this.canvas.width, H = this.canvas.height;
    this.posting = false;
    if (this.postOn) {
      if (!this.scene || this.scene.w !== W || this.scene.h !== H) {
        freeTarget(gl, this.scene); freeTarget(gl, this.bA); freeTarget(gl, this.bB);
        this.scene = this.msaa ? makeCopy(gl, W, H) : makeTarget(gl, W, H, true);
        var bw = Math.max(1, W >> 2), bh = Math.max(1, H >> 2);
        this.bA = makeTarget(gl, bw, bh, false); this.bB = makeTarget(gl, bw, bh, false);
        if (!this.scene.ok || !this.bA.ok) this.postOn = false;
      }
      if (this.postOn) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.copy ? null : this.scene.fb); this.posting = true; }
    }
    gl.viewport(0, 0, W, H);
    gl.clearColor(e.fog[0], e.fog[1], e.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var asp = this.canvas.width / Math.max(1, this.canvas.height);
    var nr = Math.max(0.15, Math.min(4, (cam.eye[1] - 1) * 0.035)); if (cam.eye[1] > 300) nr = cam.eye[1] * 0.6; this.P = M4.persp(cam.fov || 1.0, asp, nr, Math.max(2600, cam.eye[1] * 1.3)); this.V = M4.lookAt(cam.eye, cam.target, [0, 1, 0]);
    if (this.jitter) { this.P[8] += this.jitter[0]; this.P[9] += this.jitter[1]; }   // (a sub-pixel shift of the picture, for the film renderer's averaged frames: tools/film)
    this.PV = M4.mul(this.P, this.V); this.vPlanes = planes(this.PV); this.camEye = cam.eye; this.t = t || 0;
    // sky
    var S = this.skyP; this.use(S);
    gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
    gl.uniformMatrix4fv(S.u.uInv, false, M4.inv(this.PV)); gl.uniform3fv(S.u.uCam, cam.eye); gl.uniform3fv(S.u.uSun, e.sun); gl.uniform3fv(S.u.uSunCol, e.sunCol);
    gl.uniform3fv(S.u.uFog, lin(e.fog)); gl.uniform3fv(S.u.uZenith, lin(e.zenith)); gl.uniform1f(S.u.uTime, this.t); gl.uniform1f(S.u.uCloud, e.cloud); gl.uniform1f(S.u.uNight, e.night || 0);
    for (var i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf); gl.enableVertexAttribArray(S.a.aQ); gl.vertexAttribPointer(S.a.aQ, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(S.a.aQ);
    gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
    // main
    var M = this.main; this.use(M); this.pass = 'main';
    gl.uniformMatrix4fv(M.u.uPV, false, this.PV); gl.uniformMatrix4fv(M.u.uLPV, false, this.LPV);
    gl.uniform3fv(M.u.uSun, e.sun); gl.uniform3fv(M.u.uSunCol, e.sunCol); gl.uniform3fv(M.u.uSky, e.sky); gl.uniform3fv(M.u.uGround, e.ground);
    gl.uniform3fv(M.u.uFog, lin(e.fog)); gl.uniform3fv(M.u.uZenith, lin(e.zenith)); gl.uniform2fv(M.u.uFogR, e.fogR); gl.uniform3fv(M.u.uCam, cam.eye); gl.uniform1f(M.u.uTime, this.t); gl.uniform1f(M.u.uClip, this.clipY || 1e5); if (this.clipY) gl.disable(gl.CULL_FACE);
    gl.uniform1f(M.u.uNight, e.night || 0); gl.uniform1f(M.u.uToon, e.toon || 0); gl.uniform1f(M.u.uFlat, e.flat || 0); gl.uniform1f(M.u.uRim, e.rim || 0); gl.uniform1f(M.u.uWall, e.wall == null ? 1 : e.wall); gl.uniform1f(M.u.uCool, e.cool || 0); gl.uniform1f(M.u.uPaint, e.paint || 0); gl.uniform1f(M.u.uNOff, this.nOff || 0.15); gl.uniform1f(M.u.uShadowOn, this.shadowsOn && this.sTex ? 1 : 0); gl.uniform1f(M.u.uPCF, this.pcf == null ? 1 : this.pcf); gl.uniform1f(M.u.uShadowTexel, 1 / this.shadowSize); gl.uniform1f(M.u.uSK, this.sK || 1 / 320);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.landTex || null); gl.uniform1i(M.u.uLand, 3); gl.uniform1f(M.u.uLandOn, this.landTex ? 1 : 0);
    if (this.landR) gl.uniform4f(M.u.uLandR, this.landR.x0, this.landR.z0, 1 / this.landR.w, 1 / this.landR.h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sTex || null); gl.uniform1i(M.u.uShadow, 0);
  };
  // the ground's colour over the whole map (an image, mipmapped, sharp at a slant where the GPU can)
  Renderer.prototype.setLand = function (im, r) {
    var gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var an = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.activeTexture(gl.TEXTURE0); this.landTex = t; this.landR = r;
  };
  Renderer.prototype.draw = function (mesh, m, tint, glow, mat) {
    var gl = this.gl, P = this.cur, shadow = this.pass === 'shadow';
    if (this.lastMesh !== mesh) {
      for (var i = 0; i < mesh.bufs.length; i++) {
        var b = mesh.bufs[i], loc = P.a[b[2]];
        if (loc === undefined || loc < 0) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, b[0]); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, b[1], gl.FLOAT, false, 0, 0);
      }
      this.lastMesh = mesh;
    }
    gl.uniformMatrix4fv(P.u.uM, false, m);
    gl.uniform1f(P.u.uMatO, mat === undefined ? -1 : mat);
    if (!shadow) {
      gl.uniformMatrix3fv(P.u.uNM, false, m._n3 || M4.normal3(m));   // (a fixed matrix can carry its normal matrix, worked out once)
      var t = tint || [1, 1, 1, 1];
      gl.uniform4f(P.u.uTint, t[0], t[1], t[2], t[3] === undefined ? 1 : t[3]);
      gl.uniform1f(P.u.uGlow, glow || 0);
    }
    if (mesh.tiles) this.drawTiles(mesh); else gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
  };
  // ---- grass field ----
  Renderer.prototype.setupGrass = function (hData, mData, mRes, mBox) {
    if (!this.grassP) return false;
    var gl = this.gl;
    function tex(data, res, linear) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, res, res, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      var f = linear ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
    this.gHT = tex(hData, 256, false); this.gMT = tex(mData, mRes, true); this.gMB = mBox;
    // one patch of blades: 3 triangles each (tapering two-segment blade), in random order so drawing a prefix thins it evenly
    var S = 10, N = 6400, G = new Float32Array(N * 9 * 4), Rr = new Float32Array(N * 9 * 3), s = 9781;
    function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    var V = [[0, -1], [0, 1], [0.55, -1], [0.55, -1], [0, 1], [0.55, 1], [0.55, -1], [0.55, 1], [1, 0]];
    for (var i = 0; i < N; i++) { var x = rnd() * S, z = rnd() * S, ra = rnd(), rh = rnd(), rz = rnd();
      for (var k = 0; k < 9; k++) { var o = (i * 9 + k); G[o * 4] = x; G[o * 4 + 1] = z; G[o * 4 + 2] = V[k][0]; G[o * 4 + 3] = V[k][1]; Rr[o * 3] = ra; Rr[o * 3 + 1] = rh; Rr[o * 3 + 2] = rz; } }
    this.gBufG = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.gBufG); gl.bufferData(gl.ARRAY_BUFFER, G, gl.STATIC_DRAW);
    this.gBufR = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.gBufR); gl.bufferData(gl.ARRAY_BUFFER, Rr, gl.STATIC_DRAW);
    this.gS = S; this.gN = N * 9; return true;
  };
  // the heights under the blades: a 256-square, cell metres apart, from x0, z0 (RGBA, height in r and g)
  Renderer.prototype.grassHeights = function (data, x0, z0, cell) {
    if (!this.gHT) return; var gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.gHT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, data); this.gHB = [x0, z0, cell]; };
  Renderer.prototype.drawGrass = function (focus, rad, den) {
    if (!this.grassP || !this.gHT || this.pass !== 'main') return;
    var gl = this.gl, P = this.grassP, e = this.env, S = this.gS;
    this.use(P); this.lastMesh = null;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gBufG); gl.enableVertexAttribArray(P.a.aG); gl.vertexAttribPointer(P.a.aG, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gBufR); gl.enableVertexAttribArray(P.a.aR); gl.vertexAttribPointer(P.a.aR, 3, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(P.u.uPV, false, this.PV); gl.uniformMatrix4fv(P.u.uLPV, false, this.LPV);
    gl.uniform3fv(P.u.uCam, this.camEye); gl.uniform3fv(P.u.uFoc, focus); gl.uniform1f(P.u.uTime, this.t); gl.uniform1f(P.u.uRad, rad); gl.uniform1f(P.u.uDen, 1.0);
    gl.uniform3fv(P.u.uSun, e.sun); gl.uniform3fv(P.u.uSunCol, e.sunCol); gl.uniform3fv(P.u.uSky, e.sky); gl.uniform3fv(P.u.uGround, e.ground); gl.uniform3fv(P.u.uFog, lin(e.fog)); gl.uniform2fv(P.u.uFogR, e.fogR);
    gl.uniform1f(P.u.uShadowOn, this.shadowsOn && this.sTex ? 1 : 0); gl.uniform1f(P.u.uShadowTexel, 1 / this.shadowSize);
    gl.uniform4f(P.u.uMB, this.gMB[0], this.gMB[1], this.gMB[2], 0); var hb = this.gHB || [-800, -800, 8]; gl.uniform4f(P.u.uHB, hb[0], hb[1], hb[2], 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sTex || null); gl.uniform1i(P.u.uShadow, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.gHT); gl.uniform1i(P.u.uHT, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.gMT); gl.uniform1i(P.u.uMT, 2);
    gl.disable(gl.CULL_FACE);
    var n = Math.floor(this.gN * Math.max(0.1, Math.min(1, den)) / 9) * 9, x0 = Math.floor((focus[0] - rad) / S), x1 = Math.floor((focus[0] + rad) / S), z0 = Math.floor((focus[2] - rad) / S), z1 = Math.floor((focus[2] + rad) / S);
    for (var i = x0; i <= x1; i++) for (var j = z0; j <= z1; j++) {
      var cx = (i + 0.5) * S, cz = (j + 0.5) * S, dx = Math.max(0, Math.abs(cx - focus[0]) - S / 2), dz = Math.max(0, Math.abs(cz - focus[2]) - S / 2);
      if (dx * dx + dz * dz > rad * rad) continue;
      if (!this.inView(cx, focus[1], cz, S * 0.9 + 6)) continue;
      gl.uniform2f(P.u.uOrg, i * S, j * S); gl.drawArrays(gl.TRIANGLES, 0, n);
    }
    gl.enable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE0);
    gl.disableVertexAttribArray(P.a.aG); gl.disableVertexAttribArray(P.a.aR);
    this.use(this.main);
  };
  Renderer.prototype.quad = function (P) {
    var gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf); gl.enableVertexAttribArray(P.a.aQ); gl.vertexAttribPointer(P.a.aQ, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  Renderer.prototype.finish = function () {
    if (!this.posting) return;
    var gl = this.gl, e = this.env, A = this.bA, Bt = this.bB, S = this.scene;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false);
    if (S.copy) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, S.w, S.h); }
    // 1. bright pass into quarter-size buffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.fb); gl.viewport(0, 0, A.w, A.h);
    this.use(this.pBright); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.tex);
    gl.uniform1i(this.pBright.u.uT, 0); gl.uniform2f(this.pBright.u.uPx, 1 / S.w, 1 / S.h); gl.uniform1f(this.pBright.u.uTh, 0.8 - (e.night || 0) * 0.3);
    this.quad(this.pBright);
    // 2. blur (two separable passes, twice for a wide soft glow)
    this.use(this.pBlur); gl.uniform1i(this.pBlur.u.uT, 0);
    for (var k = 0; k < 2; k++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, Bt.fb); gl.bindTexture(gl.TEXTURE_2D, A.tex); gl.uniform2f(this.pBlur.u.uDir, (1 + k) / A.w, 0); this.quad(this.pBlur);
      gl.bindFramebuffer(gl.FRAMEBUFFER, A.fb); gl.bindTexture(gl.TEXTURE_2D, Bt.tex); gl.uniform2f(this.pBlur.u.uDir, 0, (1 + k) / A.h); this.quad(this.pBlur);
    }
    // 3. composite to screen: FXAA + bloom + grade + vignette
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    var C = this.pComp; this.use(C);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.uniform1i(C.u.uT, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A.tex); gl.uniform1i(C.u.uB, 1);
    gl.uniform2f(C.u.uPx, 1 / S.w, 1 / S.h); gl.uniform1f(C.u.uBloom, e.bloom + (e.night || 0) * 0.5); gl.uniform1f(C.u.uVig, e.vig); gl.uniform1f(C.u.uSat, e.sat); gl.uniform1f(C.u.uInk, e.ink || 0); gl.uniform1f(C.u.uCine, e.cine || 0); gl.uniform1f(C.u.uTime, (this.t || 0) % 10);
    this.quad(C);
    gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  };
  Renderer.prototype.cullFront = function (on) { this.gl.cullFace(on ? this.gl.FRONT : this.gl.BACK); };   // (for ink outlines: the back faces of a slightly larger copy)
  Renderer.prototype.cull = function (on) { var gl = this.gl; if (on) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE); };
  Renderer.prototype.alpha = function (on) { var gl = this.gl; if (on) { gl.enable(gl.BLEND); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); } };
  Renderer.prototype.inView = function (x, y, z, r) {
    var m = this.PV; if (!m) return true;
    var cw = m[3] * x + m[7] * y + m[11] * z + m[15]; if (cw < -r) return false;
    var cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], k = r * 2.2 + 0.5;
    return cx > -cw - k && cx < cw + k && cy > -cw - k && cy < cw + k;
  };
  Renderer.prototype.project = function (x, y, z) {
    var m = this.PV, cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 0.1) return null;
    return [(cx / cw * 0.5 + 0.5) * this.canvas.clientWidth, (1 - (cy / cw * 0.5 + 0.5)) * this.canvas.clientHeight, cw];
  };
  function lin(c) { return [c[0] * c[0], c[1] * c[1], c[2] * c[2]]; }

  function hex(h, e) {
    h = h.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, e || 0];
  }

  window.BC = window.BC || {};
  BC.M4 = M4; BC.MAT = MAT; BC.Builder = Builder; BC.Renderer = Renderer; BC.hex = hex; BC.norm = norm;
  // a hipped roof on a unit footprint (-0.5..0.5) rising to 1, ridge along x; r = how far the hips run in (0..0.5)
  function hip(r) {
    var k = 'hip' + r.toFixed(3); if (cache[k]) return cache[k];
    var P = new Prim(), a = [-0.5, 0, -0.5], b = [0.5, 0, -0.5], c = [0.5, 0, 0.5], d = [-0.5, 0, 0.5], p = [-0.5 + r, 1, 0], q = [0.5 - r, 1, 0];
    function both(f) { f(); }
    P.quad(d, c, q, p, [0, 0.7, 0.7]); P.quad(b, a, p, q, [0, 0.7, -0.7]); P.tri(a, d, p, [-0.7, 0.7, 0]); P.tri(c, b, q, [0.7, 0.7, 0]);
    P.quad(p, q, c, d, [0, 0.7, 0.7]); P.quad(q, p, a, b, [0, 0.7, -0.7]); P.tri(p, d, a, [-0.7, 0.7, 0]); P.tri(q, b, c, [0.7, 0.7, 0]);   // both windings
    return (cache[k] = P);
  }
  // a unit box with rounded edges and corners (radius rad, a fraction of its size): for anything moulded or pressed - car bodies
  function rbox(rad) {
    var k = 'rbox' + rad; if (cache[k]) return cache[k];
    var P = new Prim(), N = 3, inner = 0.5 - rad;   // (three steps round each edge: smooth enough at a car's size, light enough for a car park full)
    var faces = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
    function vert(f, s2, t2) { var F = faces[f], q = [0, 1, 2].map(function (i) { return F[0][i] * 0.5 + F[1][i] * (s2 - 0.5) + F[2][i] * (t2 - 0.5); });
      var cl = q.map(function (v) { return Math.max(-inner, Math.min(inner, v)); }), d = [q[0] - cl[0], q[1] - cl[1], q[2] - cl[2]], L = Math.hypot(d[0], d[1], d[2]);
      var nn = L > 1e-6 ? [d[0] / L, d[1] / L, d[2] / L] : F[0]; return [[cl[0] + nn[0] * rad, cl[1] + nn[1] * rad, cl[2] + nn[2] * rad], nn]; }
    for (var f = 0; f < 6; f++) for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) {
      var a = vert(f, i / N, j / N), b = vert(f, (i + 1) / N, j / N), c = vert(f, (i + 1) / N, (j + 1) / N), d = vert(f, i / N, (j + 1) / N);
      P.tri(a[0], b[0], c[0], a[1], b[1], c[1]); P.tri(a[0], c[0], d[0], a[1], c[1], d[1]); }
    return (cache[k] = P);
  }
  BC.P = { hip: hip, box: box, sphere: sphere, cyl: cyl, cone: cone, torus: torus, octa: octa, rbox: rbox };
})();
