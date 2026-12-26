// 2D로 보이는 3D. 코드로 만든 입체 모형을 비스듬한 시점에서 32방향으로 미리 찍어 두고, 게임은 그 그림만 붙인다.
// 좌표: x 앞, y 오른쪽(화면 아래), z 위. 땅이 z=0. WebGL이 없으면 Solid.on이 false이고 art.js가 납작한 그림으로 그린다.
const Solid = (() => {
  const TAU = Math.PI * 2, G = .62, H = .785, DIRS = 32, LIGHT = [-.5, -.22, .84]; // G: 땅이 눌려 보이는 몫, H: 높이가 보이는 몫
  const SH = [-LIGHT[0] / LIGHT[2], -LIGHT[1] / LIGHT[2]]; // 높이 1이 드리우는 그림자
  const cos = Math.cos, sin = Math.sin, rgb = {}, hex = h => rgb[h] ||= [1, 3, 5, 7].map(i => i < h.length ? parseInt(h.slice(i, i + 2), 16) / 255 : 1);

  // ── 모형 도구 ──
  function Mesh() {
    const solid = [], clear = [], stack = [[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]]; let M = stack[0], size = { r: 0, top: 0 };
    const put = (out, v, c, o) => { const [x, y, z, a, b, d] = v, X = M[0] * x + M[1] * y + M[2] * z + M[3], Y = M[4] * x + M[5] * y + M[6] * z + M[7], Z = M[8] * x + M[9] * y + M[10] * z + M[11]; size.r = Math.max(size.r, Math.hypot(X, Y)); size.top = Math.max(size.top, Z);
      out.push(X, Y, Z, M[0] * a + M[1] * b + M[2] * d, M[4] * a + M[5] * b + M[6] * d, M[8] * a + M[9] * b + M[10] * d, c[0], c[1], c[2], c[3], o.emit || 0, o.gloss ?? .35, o.tex || 0); };
    // 점의 격자를 면으로. f(i, j) → [x, y, z, nx, ny, nz], 색은 값이거나 (i/nu, j/nv) → 값
    const skin = (f, nu, nv, col, o = {}) => { const paint = typeof col === 'function' ? (i, j) => hex(col(i / nu, j / nv)) : () => hex(col), out = paint(.5, .5)[3] < 1 ? clear : solid, P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, q = [a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1], c = paint(i + .5, j + .5); for (const k of q) put(out, P[k], c, o); } };
    const T = {
      at(x, y, z, { yaw = 0, pitch = 0, roll = 0, s = 1 } = {}, fn) {
        const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll), R = [cy * cp, -sy * cr - cy * sp * sr, sy * sr - cy * sp * cr, x, sy * cp, cy * cr - sy * sp * sr, -cy * sr - sy * sp * cr, y, sp, cp * sr, cp * cr, z], N = [];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) N.push((M[i * 4] * R[j] + M[i * 4 + 1] * R[4 + j] + M[i * 4 + 2] * R[8 + j]) * (j < 3 ? s : 1) + (j === 3 ? M[i * 4 + 3] : 0));
        stack.push(M = N); fn(); stack.pop(); M = stack[stack.length - 1];
      },
      both(fn) { fn(1); fn(-1); },
      // e: 1이면 공, 작을수록 모서리가 둥근 상자
      ball(x, y, z, rx, ry, rz, col, o = {}) { const e = o.e || 1, w = (v, k) => Math.sign(v) * Math.abs(v) ** k, n = Math.max(7, Math.min(20, 6 + (rx + ry + rz) * .5 | 0)); T.at(x, y, z, o, () => skin((u, v) => { const a = u * TAU, b = (v - .5) * Math.PI, X = w(cos(b), e) * w(cos(a), e), Y = w(cos(b), e) * w(sin(a), e), Z = w(sin(b), e); const nx = w(cos(b), 2 - e) * w(cos(a), 2 - e) / rx, ny = w(cos(b), 2 - e) * w(sin(a), 2 - e) / ry, nz = w(sin(b), 2 - e) / rz; return [X * rx, Y * ry, Z * rz, nx, ny, nz]; }, e < 1 ? 20 : n, e < 1 ? 10 : n * .65 | 0, col, o)); },
      rbox: (x, y, z, sx, sy, sz, col, o) => T.ball(x, y, z, sx / 2, sy / 2, sz / 2, col, { e: .28, ...o }),
      // 바닥 z에서 솟는 각진 상자. t: 윗면이 줄어드는 몫
      box(x, y, z, sx, sy, sz, col, o = {}) { const t = o.t ?? 1, tx = o.tx ?? t, ty = o.ty ?? t, a = sx / 2, b = sy / 2; T.at(x, y, z, o, () => { const p = [[-a, -b, 0], [a, -b, 0], [a, b, 0], [-a, b, 0], [-a * tx, -b * ty, sz], [a * tx, -b * ty, sz], [a * tx, b * ty, sz], [-a * tx, b * ty, sz]]; for (const q of [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) T.plate(q.map(i => p[i]), q[0] === 4 && o.top || col, o); }); },
      plate(pts, col, o = {}) { const [a, b, c] = pts, u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], k = hex(col), out = k[3] < 1 ? clear : solid; for (let i = 1; i < pts.length - 1; i++) for (const p of [a, pts[i], pts[i + 1]]) put(out, [...p, ...n], k, o); },
      // 굵기가 바뀌는 굽은 관. 점은 [x, y, z, 굵기]
      tube(pts, col, o = {}) {
        if (o.bend) { const q = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 5; k++) { const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]], t = k / 5; q.push(b.map((_, n) => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3))); } pts = [...q, pts[pts.length - 1]]; }
        const N = pts.length - 1, rings = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, t = d.map(v => v / l), s = Math.abs(t[2]) > .9 ? [1, 0, 0] : [0, 0, 1], u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], m = Math.hypot(...u), U = u.map(v => v / m); return [p, U, [t[1] * U[2] - t[2] * U[1], t[2] * U[0] - t[0] * U[2], t[0] * U[1] - t[1] * U[0]]]; });
        skin((u, v) => { const [p, A, B] = rings[Math.round(v * N)], a = u * TAU, n = [0, 1, 2].map(i => A[i] * cos(a) + B[i] * sin(a)); return [p[0] + n[0] * p[3], p[1] + n[1] * p[3], p[2] + n[2] * p[3], ...n]; }, o.n || 8, N, col, o);
        if (!o.open) for (const p of [pts[0], pts[N]]) if (p[3] > .3) T.ball(p[0], p[1], p[2], p[3], p[3], p[3], typeof col === 'function' ? col(0, p === pts[0] ? 0 : 1) : col, { emit: o.emit, gloss: o.gloss, tex: o.tex });
      },
      // 물레로 깎은 몸. 윤곽은 [반지름, 높이], n이 작으면 각기둥
      lathe(x, y, z, pro, col, o = {}) { const n = o.n || 20, N = pro.length - 1; T.at(x, y, z, o, () => { for (let j = 0; j < N; j++) { const [r0, h0] = pro[j], [r1, h1] = pro[j + 1], l = Math.hypot(h1 - h0, r0 - r1) || 1, nr = (h1 - h0) / l, nz = (r0 - r1) / l, c = Array.isArray(col) ? col[j % col.length] : col;
        for (let i = 0; i < n; i++) { const a = (i + (o.turn || 0)) / n * TAU, b = (i + 1 + (o.turn || 0)) / n * TAU, m = (a + b) / 2, P = (r, h, q) => [r * cos(q), r * sin(q), h, nr * cos(n < 9 ? m : q), nr * sin(n < 9 ? m : q), nz], out = hex(c)[3] < 1 ? clear : solid; for (const v of [P(r0, h0, a), P(r0, h0, b), P(r1, h1, b), P(r0, h0, a), P(r1, h1, b), P(r1, h1, a)]) put(out, v, hex(c), o); } } }); },
      wheel(x, y, z, r, w, p, rim = '#2b3740', hub = '#ffa24d') { T.at(x, y, z, { roll: Math.PI / 2 }, () => { T.lathe(0, 0, -w / 2, [[0, 0], [r, 0], [r, w], [r * .55, w], [r * .5, w * .8], [0, w * .8]], rim, { n: 16, gloss: .1 }); for (const s of [0, 1]) T.box(0, 0, s ? -w * .55 : w * .3, r * .9, r * .28, w * .25, hub, { yaw: p }); }); },
      mesh: () => ({ solid, clear, size }),
    };
    return T;
  }

  // ── 찍는 기계 ──
  let gl, cv, prog, U = {}; const MAXPX = 2048;
  const VS = `attribute vec3 p,n;attribute vec4 c;attribute vec3 m;uniform vec4 v;uniform vec4 b;uniform vec2 s;varying vec3 N,P;varying vec4 C;varying vec3 M;void main(){vec3 q=vec3(p.x*v.x-p.y*v.y,p.x*v.y+p.y*v.x,p.z);N=vec3(n.x*v.x-n.y*v.y,n.x*v.y+n.y*v.x,n.z);P=p;C=c;M=m*2.55;if(v.z>.5){q.xy+=q.z*s;q.z=0.;}gl_Position=vec4(q.x*b.x+b.z,(q.z*${H}-q.y*${G})*b.y+b.w,v.z>.5?.9:-(q.y*${H}+q.z*${G})*v.w,1.);}`;
  // 몸을 비추는 빛은 보이는 면이 환하도록 그림자 빛보다 앞쪽에 둔다
  const FS = `precision highp float;varying vec3 N,P;varying vec4 C;varying vec3 M;uniform vec4 v;
float h(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);}float ns(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){if(v.z>.5){if(C.a<1.&&M.x>.5)discard;gl_FragColor=vec4(.01,.03,.05,1.)*(C.a<1.?.12:.42);return;}vec3 V=vec3(0.,${H},${G}),L=normalize(vec3(-.42,.4,.82)),n=normalize(N);if(dot(n,V)<0.)n=-n;
float g=ns(P*.55)*.6+ns(P*1.7)*.4;vec3 a=C.rgb*(1.+(g-.5)*(.16+M.z));float d=max(dot(n,L),0.),f=max(dot(n,V),0.),sp=pow(max(dot(n,normalize(L+V)),0.),34.)*M.y,rm=pow(1.-f,3.);
vec3 k=a*(vec3(.2,.25,.34)*(.6+.4*n.z)+vec3(1.02,.95,.82)*d+vec3(.22,.26,.32)*f)*mix(.62,1.,smoothstep(-1.,9.,P.z))+vec3(1.,.97,.88)*sp+vec3(.3,.5,.62)*rm*.35*(n.z*.5+.5);
k=mix(k,C.rgb*(.8+.45*f),M.x);float al=C.a;if(al<1.&&M.x>.5)al*=f*f*1.7;gl_FragColor=vec4(k,1.)*al;}`;
  function boot() {
    cv = document.createElement('canvas'); gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }); return !!gl && setup();
  }
  function setup() {
    prog = make(VS, FS); if (!prog) return false; for (const k of ['v', 'b', 's']) U[k] = gl.getUniformLocation(prog, k); return true;
  }
  function make(vs, fs) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null; }
  const room = (w, h) => { if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); } };
  // 한 방향을 찍는다. 몸과 그림자가 닿는 자리만 딱 맞게 잘라 낸다. part: 1 그림자만, 2 몸만, 3 둘 다
  let bound; const BLANK = { im: { width: 0, height: 0 }, w: 0, h: 0 };
  function shoot(mesh, yaw, scale, part) {
    if (gl.isContextLost()) return BLANK;
    if (!mesh.buf) { const a = mesh.solid.concat(mesh.clear), n = a.length / 13, f = new Float32Array(n * 6), b = new Uint8Array(f.buffer), g = new Int8Array(f.buffer); // 꼭짓점 하나에 24바이트
      for (let i = 0; i < n; i++) { const o = i * 13, B = i * 24, l = Math.hypot(a[o + 3], a[o + 4], a[o + 5]) || 1; for (let k = 0; k < 3; k++) { f[i * 6 + k] = a[o + k]; g[B + 12 + k] = a[o + 3 + k] / l * 127; b[B + 20 + k] = Math.min(255, a[o + 10 + k] * 100); } for (let k = 0; k < 4; k++) b[B + 16 + k] = a[o + 6 + k] * 255; }
      mesh.nSolid = mesh.solid.length / 13; mesh.n = n; mesh.pts = f; mesh.solid = mesh.clear = null; mesh.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); }
    const cy = cos(yaw), sy = sin(yaw), P = mesh.pts; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < P.length; i += 6) { const X = P[i] * cy - P[i + 1] * sy, Y = P[i] * sy + P[i + 1] * cy, Z = P[i + 2]; if (part & 2) { const v = Y * G - Z * H; if (X < x0) x0 = X; if (X > x1) x1 = X; if (v < y0) y0 = v; if (v > y1) y1 = v; } if (part & 1) { const u = X + Z * SH[0], v = (Y + Z * SH[1]) * G; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; } }
    const pad = 1.5 / scale, L = pad - x0, T = pad - y0, W = x1 - x0 + pad * 2, D = y1 - y0 + pad * 2; scale = Math.min(scale, MAXPX / W, MAXPX / D); const w = Math.ceil(W * scale), h = Math.ceil(D * scale), y = (room(w, h), cv.height - h);
    gl.useProgram(prog); gl.viewport(0, y, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.uniform2f(U.s, ...SH);
    if (bound !== mesh) { bound = mesh; gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf); for (const [k, m, t, z, o] of [['p', 3, gl.FLOAT, false, 0], ['n', 3, gl.BYTE, true, 12], ['c', 4, gl.UNSIGNED_BYTE, true, 16], ['m', 3, gl.UNSIGNED_BYTE, true, 20]]) { const a = gl.getAttribLocation(prog, k); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, m, t, z, 24, o); } }
    gl.uniform4f(U.b, 2 * scale / w, 2 * scale / h, 2 * L * scale / w - 1, 1 - 2 * T * scale / h); const view = q => gl.uniform4f(U.v, cy, sy, q, .9 / (mesh.size.r + mesh.size.top + 4));
    if (part & 1) { gl.depthFunc(gl.LESS); view(1); gl.drawArrays(gl.TRIANGLES, 0, mesh.n); gl.clear(gl.DEPTH_BUFFER_BIT); }
    if (part & 2) { gl.depthFunc(gl.LEQUAL); view(0); gl.drawArrays(gl.TRIANGLES, 0, mesh.nSolid); if (mesh.n > mesh.nSolid) { gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, mesh.nSolid, mesh.n - mesh.nSolid); gl.depthMask(true); } }
    const im = document.createElement('canvas'); im.width = w; im.height = h; im.getContext('2d').drawImage(cv, 0, 0, w, h, 0, 0, w, h); return { im, w, h, scale, ox: L, oy: T };
  }
  // 찍은 판은 저장해 두고, 오래 안 쓴 것부터 버린다
  // 한 프레임에 찍는 시간이 넘치면 같은 모형의 다른 자세로 잠깐 때운다
  const sheets = new Map(), last = new Map(), LIMIT = 9e7, BUDGET = 5; let held = 0, spent = 0, tick = 0;
  function sheet(id, kin, build) { let s = sheets.get(id); if (s) { sheets.delete(id); sheets.set(id, s); return s; }
    const t0 = performance.now(); if (t0 - tick > 14) { tick = t0; spent = 0; } if ((spent > BUDGET || gl.isContextLost()) && last.has(kin)) return last.get(kin); s = build(); spent += performance.now() - t0; if (s !== BLANK) last.set(kin, s); if (s === BLANK) return s; held += s.im.width * s.im.height; sheets.set(id, s); for (const [k, o] of sheets) { if (held < LIMIT || k === id) break; held -= o.im.width * o.im.height; sheets.delete(k); } return s; }
  const zoom = (c, k) => { const m = c.getTransform(), s = Math.hypot(m.a, m.b) * k; return 1.2 ** Math.ceil(Math.log(s) / Math.log(1.2) - .15); };
  const stamp = (c, s, k) => { if (!s.w) return; const q = k / s.scale; c.drawImage(s.im, -s.ox * k, -s.oy * k, s.w * q, s.h * q); };
  const wrap = v => ((v % 1) + 1) % 1, MODEL = {}, facing = a => Math.round(wrap(a / TAU) * DIRS) % DIRS;
  const shape = (name, p, m) => { const T = Mesh(); MODEL[name](T, p, m); return T.mesh(); };
  const meshes = new Map(); // 자세별 모형. 오래 안 쓴 것은 GPU에서도 지운다
  function model(name, n, frames, m) { const id = [name, n, m].join(); let q = meshes.get(id); if (q) meshes.delete(id); else { q = shape(name, n / frames * TAU, m); if (meshes.size > 260) { const [k, old] = meshes.entries().next().value; if (old.buf) gl.deleteBuffer(old.buf); if (bound === old) bound = null; meshes.delete(k); } } meshes.set(id, q); return q; }
  // 도는 것은 32방향 가운데 가장 가까운 쪽으로, 서 있는 것은 정해 둔 한 방향으로 찍는다
  const turn = (c, name, k, face, phase, frames, m, part) => stand(c, name, k, facing(face) / DIRS * TAU, phase, frames, part, m);
  function stand(c, name, k, yaw, phase, frames, part = 3, m = 0) {
    const z = zoom(c, k), n = Math.floor(wrap(phase) * frames), kin = [name, z.toFixed(3), yaw.toFixed(2), part].join();
    stamp(c, sheet(kin + ',' + n + ',' + m, kin, () => shoot(model(name, n, frames, m), yaw, z, part)), k);
  }
  const tops = {}, size = name => tops[name] ??= shape(name, 0, 0).size, top = name => size(name).top * H; // 화면에서 발 위로 솟는 높이
  const on = typeof document !== 'undefined' && boot();
  // 그래픽 장치가 초기화되면(잠자기 뒤 등) 장치를 다시 켜고 찍어 둔 것을 비운다
  if (on) { cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { setup(); bound = null; meshes.clear(); sheets.clear(); last.clear(); held = 0; }); }
  return { on, MODEL, stats: () => ({ shots: sheets.size, px: held, meshes: meshes.size, verts: [...meshes.values()].reduce((a, q) => a + (q.n || 0), 0) }), size, top, turn, stand, facing, DIRS, G, H };
})();
