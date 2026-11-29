/* Byte City — tiny WebGL engine (no libraries, so it runs on C2k with nothing to download).
   Matrices, primitive meshes, a mesh builder that merges static scenery into one buffer,
   and a renderer with sun + sky lighting, fog and emissive glow. */
(function () {
  'use strict';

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
  function Builder() { this.p = []; this.n = []; this.c = []; this.count = 0; }
  Builder.prototype.add = function (prim, m, col) {
    var nm = M4.normal3(m), p = prim.p, n = prim.n;
    var r = col[0], g = col[1], b = col[2], e = col[3] || 0;
    for (var i = 0; i < p.length; i++) {
      var v = p[i], w = n[i];
      this.p.push(m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]);
      var nx = nm[0] * w[0] + nm[3] * w[1] + nm[6] * w[2], ny = nm[1] * w[0] + nm[4] * w[1] + nm[7] * w[2], nz = nm[2] * w[0] + nm[5] * w[1] + nm[8] * w[2];
      var l = Math.hypot(nx, ny, nz) || 1;
      this.n.push(nx / l, ny / l, nz / l);
      this.c.push(r, g, b, e);
    }
    this.count += p.length;
    return this;
  };

  // ---------- renderer ----------
  var VS = [
    'attribute vec3 aP; attribute vec3 aN; attribute vec4 aC;',
    'uniform mat4 uPV; uniform mat4 uM; uniform mat3 uNM;',
    'varying vec3 vN; varying vec4 vC; varying vec3 vW;',
    'void main(){ vec4 w = uM * vec4(aP,1.0); vW = w.xyz; vN = normalize(uNM * aN); vC = aC; gl_Position = uPV * w; }'
  ].join('\n');
  var FS = [
    'precision mediump float;',
    'varying vec3 vN; varying vec4 vC; varying vec3 vW;',
    'uniform vec4 uTint; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uGround;',
    'uniform vec3 uFog; uniform vec2 uFogR; uniform vec3 uCam; uniform float uGlow; uniform float uTime;',
    'void main(){',
    '  vec3 n = normalize(vN);',
    '  vec3 base = vC.rgb * uTint.rgb;',
    '  float d = max(dot(n, uSun), 0.0);',
    '  float hemi = n.y*0.5+0.5;',
    '  vec3 amb = mix(uGround, uSky, hemi);',
    '  vec3 v = normalize(uCam - vW); vec3 h = normalize(uSun + v);',
    '  float spec = pow(max(dot(n,h),0.0), 32.0)*0.25;',
    '  float rim = pow(1.0 - max(dot(n,v),0.0), 3.0)*0.18;',
    '  vec3 col = base*(amb*0.75 + uSunCol*d*0.85) + uSunCol*spec + rim*uSky;',
    '  float e = max(vC.a, uGlow);',
    '  col = mix(col, base*1.25, clamp(e,0.0,1.0));',
    '  float dist = length(uCam - vW);',
    '  float f = clamp((dist-uFogR.x)/(uFogR.y-uFogR.x),0.0,1.0);',
    '  col = mix(col, uFog, f*f);',
    '  gl_FragColor = vec4(col, uTint.a);',
    '}'
  ].join('\n');

  function Renderer(canvas) {
    var gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) || canvas.getContext('experimental-webgl');
    if (!gl) throw new Error('WebGL not available');
    this.gl = gl; this.canvas = canvas;
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr); this.pr = pr;
    var self = this; this.a = {}; this.u = {};
    ['aP', 'aN', 'aC'].forEach(function (k) { self.a[k] = gl.getAttribLocation(pr, k); });
    ['uPV', 'uM', 'uNM', 'uTint', 'uSun', 'uSunCol', 'uSky', 'uGround', 'uFog', 'uFogR', 'uCam', 'uGlow', 'uTime'].forEach(function (k) { self.u[k] = gl.getUniformLocation(pr, k); });
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.meshCache = {};
    this.scale = 1;
    this.env = { sun: norm([0.4, 0.85, 0.3]), sunCol: [1, 0.96, 0.88], sky: [0.62, 0.78, 1], ground: [0.38, 0.34, 0.3], fog: [0.72, 0.84, 0.98], fogR: [70, 190] };
  }
  Renderer.prototype.upload = function (b) {
    var gl = this.gl, m = { n: b.count, bufs: [] };
    [[b.p, 3, 'aP'], [b.n, 3, 'aN'], [b.c, 4, 'aC']].forEach(function (x) {
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(x[0]), gl.STATIC_DRAW);
      m.bufs.push([buf, x[1], x[2]]);
    });
    return m;
  };
  Renderer.prototype.prim = function (name, prim) {   // a reusable white mesh for a primitive
    if (this.meshCache[name]) return this.meshCache[name];
    var b = new Builder(); b.add(prim, M4.ident(), [1, 1, 1, 0]);
    return (this.meshCache[name] = this.upload(b));
  };
  Renderer.prototype.resize = function () {
    var c = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2) * this.scale;
    var w = Math.floor(c.clientWidth * dpr), h = Math.floor(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.gl.viewport(0, 0, w, h);
  };
  Renderer.prototype.begin = function (cam, t) {
    var gl = this.gl, e = this.env; this.resize();
    gl.clearColor(e.fog[0], e.fog[1], e.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var asp = this.canvas.width / Math.max(1, this.canvas.height);
    this.P = M4.persp(cam.fov || 1.0, asp, 0.1, 400); this.V = M4.lookAt(cam.eye, cam.target, [0, 1, 0]);
    this.PV = M4.mul(this.P, this.V);
    gl.uniformMatrix4fv(this.u.uPV, false, this.PV);
    gl.uniform3fv(this.u.uSun, e.sun); gl.uniform3fv(this.u.uSunCol, e.sunCol); gl.uniform3fv(this.u.uSky, e.sky); gl.uniform3fv(this.u.uGround, e.ground);
    gl.uniform3fv(this.u.uFog, e.fog); gl.uniform2fv(this.u.uFogR, e.fogR); gl.uniform3fv(this.u.uCam, cam.eye); gl.uniform1f(this.u.uTime, t || 0);
    this.lastMesh = null;
  };
  Renderer.prototype.draw = function (mesh, m, tint, glow) {
    var gl = this.gl;
    if (this.lastMesh !== mesh) {
      for (var i = 0; i < mesh.bufs.length; i++) { var b = mesh.bufs[i], loc = this.a[b[2]]; if (loc < 0) continue; gl.bindBuffer(gl.ARRAY_BUFFER, b[0]); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, b[1], gl.FLOAT, false, 0, 0); }
      this.lastMesh = mesh;
    }
    gl.uniformMatrix4fv(this.u.uM, false, m);
    gl.uniformMatrix3fv(this.u.uNM, false, M4.normal3(m));
    var t = tint || [1, 1, 1, 1];
    gl.uniform4f(this.u.uTint, t[0], t[1], t[2], t[3] === undefined ? 1 : t[3]);
    gl.uniform1f(this.u.uGlow, glow || 0);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
  };
  Renderer.prototype.alpha = function (on) { var gl = this.gl; if (on) { gl.enable(gl.BLEND); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); } };
  Renderer.prototype.project = function (x, y, z) {   // world -> CSS pixels, or null if behind
    var m = this.PV, cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 0.1) return null;
    return [(cx / cw * 0.5 + 0.5) * this.canvas.clientWidth, (1 - (cy / cw * 0.5 + 0.5)) * this.canvas.clientHeight, cw];
  };

  function hex(h, e) {
    h = h.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, e || 0];
  }

  window.BC = window.BC || {};
  BC.M4 = M4; BC.Builder = Builder; BC.Renderer = Renderer; BC.hex = hex; BC.norm = norm;
  BC.P = { box: box, sphere: sphere, cyl: cyl, cone: cone, torus: torus, octa: octa };
})();
