// 모든 그림은 여기서 코드로 그린다. 외부 이미지 없음.
const Art = (() => {
  const TAU = Math.PI * 2, INK = '#10262c', TEAM = ['#8ff0cf', '#ff7a5c', '#ff8fd0'];
  const poly = (c, pts, fill, stroke) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.stroke(); } };
  const disc = (c, x, y, r, fill, ry = r) => { c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.fillStyle = fill; c.fill(); };
  const glow = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

  // 완만하게 오르내리는 들판. 높이에서 비탈을 구해 왼쪽 위 빛으로 음영을 넣는다
  function terrain(cv, seed) {
    const w = cv.width, h = cv.height, c = cv.getContext('2d'), img = c.createImageData(w, h), d = img.data;
    const cols = [[46, 92, 88], [58, 106, 92], [74, 120, 94], [96, 134, 98], [124, 147, 104], [158, 160, 116]];
    const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed * 17.3) * 43758.5453; return s - Math.floor(s); };
    const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
    const H = new Float32Array(w * h), at = (x, y) => H[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) H[y * w + x] = noise(x / 150, y / 110) * .62 + noise(x / 58, y / 42) * .28 + noise(x / 17, y / 12) * .1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, v = Math.max(0, Math.min(4.99, H[i] * 7 - 1)), b = v | 0, f = (v - b) ** 2 * (3 - 2 * (v - b)), slope = (at(x + 2, y) - at(x - 2, y)) * 5 + (at(x, y + 2) - at(x, y - 2)) * 6;
      const k = Math.max(.7, Math.min(1.32, 1 + slope)) * (.95 + hash(x, y) * .1);
      for (let n = 0; n < 3; n++) d[i * 4 + n] = (cols[b][n] * (1 - f) + cols[b + 1][n] * f) * k;
      d[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }

  // 걸어서 못 가는 곳. 칸을 둥글게 이어 붙이고, 같은 모양을 조금씩 올려 두께를 낸다
  function land(c, L) {
    const { cols, cells, tx, ty } = L, hash = i => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); };
    const coat = (kinds, dy, col, wide, line = col) => { c.save(); c.translate(0, dy); const p = kinds.path ||= rim(L, kinds[0]); c.lineJoin = 'round'; c.lineWidth = wide; c.strokeStyle = line; c.fillStyle = col; if (wide) c.stroke(p); c.fill(p); c.restore(); }, bog = [2], sea = [3];
    const each = (kind, f) => cells.forEach((v, i) => { if (v === kind) f((i % cols + .5) * tx, ((i / cols | 0) + .5) * ty, hash(i), hash(i + 999), i); });
    coat(bog, -2, '#b9b67a', 17); coat(bog, 0, '#4d5a38', 13); coat(bog, 3, '#6b7a48', 5); each(2, (x, y, a, b) => { disc(c, x + a * 14 - 7, y + b * 12 - 6, 3 + a * 6, '#6f7d4b', 1.5 + b * 2.5); if (a > .7) { disc(c, x, y, 3, '#94a35f'); disc(c, x - 1, y - 1, 1, '#d5e0a0'); } });
    // 강이 끊긴 자리에는 다리 밑으로 물이 이어진다
    for (const g of L.gates) if (g.over === 3) { c.fillStyle = '#1b4f78'; c.fillRect(g.x - tx - 7, g.y - 62, tx * 2 + 14, 124); c.fillStyle = '#2b78a6'; c.fillRect(g.x - tx, g.y - 62, tx * 2, 124); c.fillStyle = '#0005'; c.fillRect(g.x - 44, g.y - 42, 88, 92); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#b98a5c' : '#c99a68'; c.fillRect(g.x - 44, g.y - 46 + i * 15, 88, 14); } c.fillStyle = '#75492b'; c.fillRect(g.x - 46, g.y - 50, 92, 5); c.fillRect(g.x - 46, g.y + 44, 92, 5); }
    coat(sea, -2, '#e0d3a0', 17); coat(sea, 0, '#6b5238', 14); c.save(); { const p = new Path2D(); cells.forEach((v, i) => { if (v === 3) p.rect(i % cols * tx - 5, (i / cols | 0) * ty - 5, tx + 10, ty + 10); }); c.clip(p); coat(sea, 9, '#1c5c86', 10); coat(sea, 11, '#2f86b4', 4); } c.restore(); c.lineCap = 'round'; each(3, (x, y, a, b) => { if (a < .55) return; c.strokeStyle = b > .5 ? '#7cc4dd' : '#4f9fc4'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 7, y + b * 8 - 4); c.quadraticCurveTo(x, y + b * 8 - 8, x + 7, y + b * 8 - 4); c.stroke(); });
    crag(c, L);
  }
  // 바위 고원. 땅에 그림자를 깔고, 옆면을 층층이 쌓아 올린 뒤 윗면을 덮는다. RISE만큼 솟아 뒤에 선 것을 가린다
  const RISE = 22;
  // 칸 모양의 둘레를 따라 돌며 모서리를 깎고 흔든 윤곽. 화면 끝에 닿은 변은 화면 밖까지 민다
  function rim(L, kind) {
    const { cols, rows, cells, tx, ty } = L, is = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && cells[y * cols + x] === kind, next = new Map(), path = new Path2D(), edge = (a, b, c, d) => { const k = a + ',' + b; next.has(k) ? next.get(k).push([c, d]) : next.set(k, [[c, d]]); };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (is(x, y)) { if (!is(x, y - 1)) edge(x, y, x + 1, y); if (!is(x + 1, y)) edge(x + 1, y, x + 1, y + 1); if (!is(x, y + 1)) edge(x + 1, y + 1, x, y + 1); if (!is(x - 1, y)) edge(x, y + 1, x, y); }
    const put = ([x, y]) => { const w = 4.2, X = x <= 0 ? -60 : x >= cols ? L.w + 60 : x * tx + Math.sin(x * 2.7 + y * 4.1) * w, Y = y <= 0 ? -60 : y >= rows ? L.h + 60 : y * ty + Math.sin(x * 3.9 - y * 2.3) * w; return [X, Y]; };
    while (next.size) { const [k] = next.keys(), loop = []; let q = k.split(',').map(Number); for (;;) { const id = q.join(), out = next.get(id); if (!out) break; loop.push(q); q = out.pop(); if (!out.length) next.delete(id); }
      const P = loop.map(put), mid = i => { const a = P[i % P.length], b = P[(i + 1) % P.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; path.moveTo(...mid(0)); for (let i = 1; i <= P.length; i++) path.quadraticCurveTo(...P[i % P.length], ...mid(i)); path.closePath(); }
    return path;
  }
  function crag(c, L) {
    const { cols, rows, cells, tx, ty } = L, hash = i => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); };
    const is = (x, y) => x < 0 || y < 0 || x >= cols || y >= rows || cells[y * cols + x] === 1, shape = rim(L, 1);
    const coat = (dx, dy, col, wide) => { c.save(); c.translate(dx, dy); c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = col; c.lineWidth = wide; if (wide) c.stroke(shape); c.fill(shape); c.restore(); };
    c.save(); c.globalAlpha = .07; for (let i = 1; i <= 7; i++) coat(i * 2.6, i * 1.3, '#04181c', 9); c.restore();
    const mix = (a, b, t) => `rgb(${a.map((v, i) => v + (b[i] - v) * t | 0)})`; for (let h = 0; h <= RISE; h++) { const t = h / RISE; coat(Math.sin(h * .9) * .8, -h, mix([88, 68, 52], [176, 142, 102], t), 9 + Math.sin(h * 1.1) * 1.6 - t * 2); }
    coat(0, -RISE - 1, '#e8cd9c', 8); coat(.6, -RISE + .4, '#b9b07a', 5); coat(0, -RISE, '#a9b374', 1);
    cells.forEach((v, i) => { if (v !== 1) return; const x = i % cols, y = i / cols | 0, X = x * tx, Y = y * ty, a = hash(i), b = hash(i + 999);
      if (!is(x, y + 1)) for (let k = 0; k < 3; k++) { const u = X + (k + hash(i * 7 + k)) * tx / 3, q = hash(i * 5 + k), y0 = Y + ty - RISE + 5 + q * 3, y1 = Y + ty - 1 - q * 8; poly(c, [[u, y0], [u + 5 + q * 4, y0 + 1], [u + 4 + q * 2, y1], [u + 1, y1 - 3]], q > .5 ? '#4a35262e' : '#f3dcb426'); }
      c.save(); c.translate(X + tx / 2, Y + ty / 2 - RISE); if (is(x, y - 1) && is(x, y + 1) && is(x - 1, y) && is(x + 1, y)) { c.fillStyle = b > .5 ? '#c3c98a55' : '#8b9a5c55'; c.beginPath(); c.ellipse(a * 8 - 4, b * 8 - 4, 9 + a * 6, 5 + b * 4, a * 3, 0, TAU); c.fill(); }
      if (a > .7) { const h = 7 + b * 9; poly(c, [[2, 4], [10 + h * .5, 3], [8, 6], [0, 7]], '#0d1f1a55'); poly(c, [[-8, 4], [-5, -h * .6], [0, -h], [1, 5]], '#dcc7a0'); poly(c, [[1, 5], [0, -h], [6, -h * .5], [8, 3]], '#8a6d50'); poly(c, [[0, -h], [-5, -h * .6], [1, -h * .45], [6, -h * .5]], '#f3e3c2'); } else if (a < .16) { for (const [u, w, z] of [[-3, 0, 5], [3, 1, 6], [0, -3, 5]]) { disc(c, u, w, z, '#5f8a45'); disc(c, u - 1.3, w - 1.6, z * .62, '#8fbb5f'); } }
      c.restore(); });
  }
  // 고원 뒤에 선 것을 고원이 가리게 한다: 발 아래쪽 칸이 바위면 그 자리만 고원을 다시 덮는다
  function cover(c, L, top, x, y, r) { const i = L.at(x, y + RISE - 2), j = L.at(x - r, y + RISE - 2), k = L.at(x + r, y + RISE - 2); if (L.cells[i] !== 1 && L.cells[j] !== 1 && L.cells[k] !== 1) return; const q = top.width / L.w, X = Math.max(0, x - r * 2 - 4), Y = Math.max(0, y - RISE), w = Math.min(L.w - X, r * 4 + 8), h = Math.min(L.h - Y, RISE + r * 2); if (w > 0 && h > 0) c.drawImage(top, X * q, Y * q, w * q, h * q, X, Y, w, h); }
  // 지도 한 장을 작게. 노란 점은 시작 자리, 하늘색 점은 초미세 팹
  function mapView(cv, L) {
    const c = cv.getContext('2d'), k = cv.width / L.w; c.fillStyle = '#6b9a78'; c.fillRect(0, 0, cv.width, cv.height); c.scale(k, k); land(c, L);
    for (const g of L.gates) { c.save(); c.translate(g.x, g.y); c.scale(1.7, 1.7); gate(c, { x: 0, y: 0, dir: g.dir }, 0, true); c.restore(); }
    for (const x of [130, L.w - 130]) for (const y of [130, L.h - 130]) disc(c, x, y, 46, '#ffc861'); disc(c, L.w / 2, L.h / 2, 34, '#7fd4ff');
  }
  // 비어 있는 입구: 장벽을 세울 수 있다는 말뚝과 점선
  function gate(c, g, t, lit) {
    c.save(); c.translate(g.x, g.y); if (g.dir === 'h') c.rotate(-TAU / 4); c.globalAlpha = lit ? 1 : .55; c.strokeStyle = lit ? '#8ff0cf' : '#f4ead4'; c.lineWidth = lit ? 3 : 1.6; c.setLineDash([6, 7]); c.lineDashOffset = lit ? -t * 20 : 0; c.beginPath(); c.moveTo(0, -40); c.lineTo(0, 40); c.stroke(); c.setLineDash([]); for (const y of [-44, 44]) disc(c, 0, y, 4.5, lit ? '#8ff0cf' : '#ffc861'); c.restore();
  }
  // 장벽. 입구 폭 96에 꼭 맞는다
  function wall(c, f, dir, t, prog = 1) {
    if (Solid.on) { c.save(); if (prog < 1) { c.globalAlpha *= .4 + prog * .4; c.beginPath(); c.rect(-90, 60 - 130 * prog, 180, 150); c.clip(); } Solid.stand(c, `wall.${f}.${dir}`, 1, dir === 'v' ? Math.PI / 2 : 0, t * .3, f === 'dawn' ? 1 : 10); c.restore(); return; }
    c.save(); if (dir === 'h') c.rotate(-TAU / 4); c.globalAlpha *= prog < 1 ? .35 + prog * .4 : 1; const top = -50, len = 100 * prog;
    c.fillStyle = '#0006'; c.fillRect(-13, top + 6, 34, len);
    if (f === 'brood') { for (let i = 0; i < len / 9; i++) { const y = top + i * 9 + 4, s = Math.sin(i * 2.3) * 5; disc(c, s, y, 13, i % 2 ? '#7f8f45' : '#96a854', 9); disc(c, s - 3, y - 3, 5, '#e9efc0', 3); } c.strokeStyle = '#f2ead0'; c.lineWidth = 2; for (const k of [-1, 1]) { c.beginPath(); for (let y = 0; y <= len; y += 8) c.lineTo(Math.sin(y * .13 + k * 2) * 11, top + y); c.stroke(); } glow(c, 0, top + (t * 26 % 100) * prog, 13, '#c8ff5acc'); }
    else if (f === 'on') { c.fillStyle = '#5a5fa8'; c.fillRect(-9, top, 18, len); for (let i = 0; i < len / 20; i++) { c.fillStyle = '#e9ebff'; c.fillRect(-12, top + i * 20 + 2, 24, 13); c.fillStyle = Math.sin(t * 4 + i) > 0 ? '#8fe9ff' : '#6f7dff'; c.fillRect(-7, top + i * 20 + 6, 14, 5); } glow(c, 0, top + len / 2, 40, '#8f9bff44'); }
    else { c.fillStyle = '#4a5a62'; c.fillRect(-11, top, 22, len); for (let i = 0; i < len / 14; i++) poly(c, [[-11, top + i * 14 + 7], [11, top + i * 14], [11, top + i * 14 + 7], [-11, top + i * 14 + 14]], '#ffa24d'); c.fillStyle = '#c4cfd2'; c.fillRect(-14, top, 4, len); c.fillRect(10, top, 4, len); }
    c.restore();
  }
  // 파일 = 종이 모양 결정, 폴더 = 갈라진 폴더 모양 분출구
  function node(c, n, t) {
    const k = .62 + .38 * n.amt / n.max;
    c.save(); c.translate(n.x, n.y);
    if (!Solid.on) disc(c, 0, 17, 20, '#0006', 6);
    c.scale(k, k); if (Solid.on) stand(c, n.kind, 1, 13, 0, 1, 0);
    if (n.kind === 'mineral') { if (!Solid.on) {
      poly(c, [[-14, -20], [5, -20], [14, -11], [14, 18], [-14, 18]], '#f2a93b');
      poly(c, [[-14, -20], [5, -20], [-3, 0], [-14, 6]], '#ffd77e'); poly(c, [[14, -11], [14, 18], [-3, 0]], '#d9822b');
      poly(c, [[-14, 18], [-3, 0], [14, 18]], '#b9631f'); poly(c, [[5, -20], [5, -11], [14, -11]], '#fff1c9'); }
      const s = Math.sin(t * 2 + n.id); if (s > .8) { c.globalAlpha = (s - .8) * 5; poly(c, [[-7, -17], [-5.5, -12], [-1, -10.5], [-5.5, -9], [-7, -4], [-8.5, -9], [-13, -10.5], [-8.5, -12]], '#fff'); c.globalAlpha = 1; }
    } else {
      if (!Solid.on) poly(c, [[-20, -13], [-6, -13], [-2, -8], [20, -8], [20, 15], [-20, 15]], '#4c3a78'); if (!Solid.on) poly(c, [[-20, -3], [20, -3], [17, 15], [-17, 15]], '#7a5fc0');
      if (!Solid.on) poly(c, [[-9, -3], [-3, 5], [-6, 9], [2, 15], [5, 7], [1, 3], [8, -3]], '#e4d6ff');
      for (let i = 0; i < 3; i++) { const p = (t * .35 + i / 3 + n.id * .13) % 1; c.globalAlpha = (1 - p) * .5; disc(c, Math.sin(p * 5 + i) * 6, -4 - p * 34, 4 + p * 9, '#cbb5ff'); }
      c.globalAlpha = 1;
    }
    c.restore();
    if (n.name) {
      const s = n.name.length > 13 ? n.name.slice(0, 12) + '…' : n.name;
      c.font = '600 10px "Apple SD Gothic Neo"'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#10262ccc'; c.strokeText(s, n.x, n.y + 33); c.fillStyle = '#f4ead4'; c.fillText(s, n.x, n.y + 33);
    }
  }

  // ── 그림 도구. 좌표는 유닛 ±28, 건물 ±60 상자, 오른쪽을 본다 ──
  const S = (c, d, fill, stroke, lw = 1) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(p); } };
  const lin = (c, x0, y0, x1, y1, ...k) => { const g = c.createLinearGradient(x0, y0, x1, y1); k.forEach((v, i) => g.addColorStop(i / (k.length - 1), v)); return g; };
  const ball = (c, x, y, r, a, b, d) => { const g = c.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r); g.addColorStop(0, a); g.addColorStop(.55, b); g.addColorStop(1, d); return g; };
  const orb = (c, x, y, r, a, b, d, ry = r) => { c.save(); c.translate(x, y); c.scale(1, ry / r); disc(c, 0, 0, r, ball(c, 0, 0, r, a, b, d)); c.restore(); };
  const leg = (c, x, y, dx, ph, col, w = 1.6, foot = 11) => { const s = Math.sin(ph) * 2.2, u = Math.max(0, Math.cos(ph)) * 1.6; S(c, `M${x} ${y}L${x + dx * .55} ${y - 3.2 - u}L${x + dx + s} ${foot - u}`, null, col, w); };
  const eye = (c, x, y, r, col) => { disc(c, x, y, r, col); disc(c, x + r * .3, y - r * .3, r * .35, '#fff'); };

  // ── 우글떼: 갑충의 광택과 실제 곤충의 관절 ──
  const brood = {
    worker(c, p, m) { // 자원을 공처럼 굴린다
      for (const [x, d, o] of [[-9, -5, 0], [-5, -1, 2], [-1, 4, 4]]) leg(c, x, 4, d, m * p + o, '#1c2b33');
      orb(c, -6, 2, 8, '#7fe0d0', '#23787c', '#0d333d', 6.6); S(c, 'M-6 -4.5Q-4.500 2-6 8.500', null, '#0d333d', .8);
      orb(c, 2, 2, 4, '#5cb8b4', '#1d5a63', '#0b2a33'); eye(c, 3.8, 1, 1.1, '#ffd86b');
      c.save(); c.translate(12, 2); c.rotate(m ? p : 0); orb(c, 0, 0, 8.5, '#e3b777', '#99642f', '#4e2e14'); S(c, 'M-6 -3Q0 -7 6 -2M-7 3Q-1 0 5 5M-1 -8Q3 0-1 8', null, '#5e3917', 1); c.restore();
      S(c, 'M3 0L7 -4M3 4L7 6', null, '#1c2b33', 1.6);
    },
    scout(c, p) { // 등불이: 배에 불을 켠 반딧불이
      const w = Math.sin(p * 3) * 4; glow(c, -9, 3, 17 + Math.sin(p) * 3, '#e6ff6acc'); c.globalAlpha = .6; S(c, `M1 -4Q-10 ${-20 + w} -19 ${-13 + w}Q-14 -4 1 -2ZM3 -4Q8 ${-21 + w} -3 ${-20 + w}Q-4 -8 3 -2Z`, '#e9fbff', '#7fa3a8', .8); c.globalAlpha = 1;
      orb(c, -8, 3, 7, '#fdffd0', '#d3f04a', '#6f8a1d', 5); S(c, 'M-11 -1.500L-11 7M-7 -2L-7 8', null, '#6f8a1d', .9); orb(c, 1, 0, 5, '#6b5a72', '#33253f', '#150d1d', 4.500); orb(c, 8, -1, 4.500, '#8a6d4e', '#4a3222', '#1d120b'); eye(c, 9.500, -2.500, 2.200, '#ffef8a'); S(c, 'M9 -5Q11 -12 17 -13M11 -4Q15 -9 20 -8', null, '#33253f', 1.200);
    },
    mite(c, p, m) {
      for (const [x, d, o] of [[-4, -5, 0], [0, 0, 2], [4, 5, 4]]) leg(c, x, 4, d, m * p + o, '#3a1518', 2);
      orb(c, -1, 1, 9, '#ff9c7a', '#d9422f', '#6b1420', 7.5); S(c, 'M-1 -6.500L-1 8', null, '#5a0f1b', 1); disc(c, -5, -1, 1.8, '#3a0d16'); disc(c, 3, -2, 1.8, '#3a0d16'); disc(c, -4, 4, 1.4, '#3a0d16');
      orb(c, 8, 2, 4.2, '#5a3038', '#2b1118', '#12060a'); eye(c, 9.500, 1, 1.5, '#ffe58a'); S(c, 'M9 -2Q11 -8 15 -7', null, '#3a1518', 1);
    },
    a(c, p, m) { // 집게턱: 머리보다 큰 턱
      for (const [x, d, o] of [[-9, -6, 0], [-4, -3, 2], [1, 2, 4], [4, 6, 1]]) leg(c, x, 3, d, m * p + o, '#173422', 1.8);
      orb(c, -10, 1, 8, '#b7f07a', '#3f9a45', '#123c26', 6); S(c, 'M-15 -1Q-10 -4-4 -1M-16 3Q-10 0-3 3', null, '#0f3222', .9);
      orb(c, -1, 1, 4.6, '#8edb66', '#2f7d3e', '#0f3222'); orb(c, 6, 0, 6, '#c9f58a', '#4aa548', '#174a2c', 5.2); eye(c, 7.500, -2, 1.500, '#ffcf4a');
      const o = Math.sin(p) * 1.4; S(c, `M9 -3Q19 ${-9 - o} 22 -1Q17 -4 14 -1L16 1Q12 1 9 0Z`, lin(c, 9, -8, 20, 2, '#ffe9a8', '#c98a2e')); S(c, `M9 2Q18 ${10 + o} 22 3Q17 5 14 2Z`, '#a36a20');
      S(c, 'M6 -5Q8 -11 13 -13', null, '#174a2c', 1);
    },
    a1(c, p, m) { // 낫사마귀
      for (const [x, d, o] of [[-9, -7, 0], [-5, -2, 2], [-2, 4, 4]]) leg(c, x, 3, d, m * p + o, '#3d5a1d', 1.500);
      S(c, 'M-20 3Q-12 -5 0 0L-1 5Q-12 9-20 3Z', lin(c, 0, -4, 0, 8, '#d9f27a', '#7fae35', '#3a5b1a')); S(c, 'M-22 -1Q-12 -11 0 -3L-3 1Q-13 -2-22 -1Z', '#f2ffc299', '#8fbf44', .7);
      S(c, 'M-3 3Q0 -6 5 -13L8 -11Q5 -2 2 5Z', lin(c, 0, -12, 6, 4, '#c8ec66', '#5d8a27')); S(c, 'M4 -15L13 -19L12 -11L7 -9Z', lin(c, 4, -18, 12, -9, '#e6fb96', '#6d9b2c')); eye(c, 11.500, -17, 2, '#ff6f4a'); S(c, 'M9 -18Q10 -25 17 -26M7 -17Q6 -25 11 -27', null, '#3d5a1d', .8);
      const s = Math.sin(p) * 2; for (const [y, col, e] of [[1, '#6e8f2b', '#c9b36b'], [-3, '#a5cf4b', '#fff3c4']]) { S(c, `M4 ${-6 + y}L13 ${-1 + y}L15 ${-9 + y - s}`, null, col, 2.6); S(c, `M14 ${-10 + y - s}Q25 ${-12 + y - s} 25 ${3 + y}Q20 ${-6 + y} 14 ${-7 + y - s}Z`, e, col, .7); }
    },
    b(c, p, m, acid) { // 끓는배: 등 위로 휘어 쏘는 분사관
      for (const [x, d, o] of [[-9, -5, 0], [-4, -2, 2], [2, 4, 4]]) leg(c, x, 5, d, m * p + o, '#2b2330', 1.8);
      if (acid) { orb(c, -6, -1, 12, '#f8ffb0', '#a8df2f', '#3e6b14', 10); for (const [x, y, r] of [[-10, 0, 2.4], [-4, 3, 1.700], [-3, -4, 2], [-9, -6, 1.2]]) disc(c, x, y + Math.sin(p + x) * 1.2, r, '#fbffd6aa'); S(c, 'M-15 5Q-6 11 5 4', null, '#36501a', 1.500); }
      else { orb(c, -6, 0, 11, '#7f93c9', '#33416f', '#151b36', 9); S(c, 'M-15 -5Q-6 -1 4 -4M-16 0Q-6 4 5 1M-15 5Q-6 8 3 5', null, '#ff9b3d', 1.6); }
      S(c, acid ? 'M-13 -8Q-10 -21 4 -18L4 -13Q-6 -15-8 -7ZM-5 -10Q0 -17 9 -13L8 -9Q0 -11-1 -7Z' : 'M-13 -6Q-9 -18 5 -14L5 -9.500Q-5 -12-8 -5Z', acid ? lin(c, 0, -20, 0, -6, '#dff58a', '#5f8a1f') : lin(c, 0, -17, 0, -5, '#ffc27a', '#b14c1e'));
      disc(c, 5, acid ? -15.500 : -11.800, 2.6, '#1a1420', 2.4); glow(c, 6, acid ? -15.500 : -12, 6 + Math.sin(p) * 1.500, acid ? '#d8ff4acc' : '#ff8a3acc');
      orb(c, 7, 2, 5, acid ? '#cbe86a' : '#ffb26b', acid ? '#6b8f24' : '#c4562a', acid ? '#2f4a12' : '#581c12'); eye(c, 9, 0, 1.4, '#fff2a8'); S(c, 'M9 -2Q12 -8 17 -7', null, '#2b2330', 1);
    },
    b1(c, p, m) { brood.b(c, p, m, true); },
    c(c, p, m) { // 장수뿔
      for (const [x, d, o] of [[-10, -5, 0], [-3, -1, 2], [5, 4, 4]]) leg(c, x, 5, d, m * p + o, '#22140f', 2.8, 13);
      S(c, 'M-19 5Q-20 -13-3 -13Q7 -12 8 1Q8 8-4 9Q-16 10-19 5Z', lin(c, -8, -13, -2, 9, '#ffb765', '#a3481f', '#3b140d')); S(c, 'M-3 -13Q-6 -2-4 9', null, '#2e0f0a', 1.1); S(c, 'M-15 -5Q-11 -11-5 -11', null, '#ffe6b8', 1.700);
      S(c, 'M4 -10Q14 -11 15 0Q14 7 6 7Q3 -1 4 -10Z', lin(c, 6, -10, 10, 7, '#d97a3a', '#5a2113')); S(c, 'M7 -9Q10 -18 19 -19Q14 -14 13 -7Z', lin(c, 8, -18, 16, -6, '#fff0cf', '#a85b2a'));
      S(c, 'M12 3Q22 1 23 -11L20 -15L26 -14L27 -8Q26 7 13 8Z', lin(c, 14, -10, 24, 8, '#ffe9c0', '#7a3417')); eye(c, 12.500, 0, 1.600, '#9dff7a');
    },
    c1(c, p, m) { // 산등딱지: 등에 산이 자란 거대 갑충
      for (const [x, d, o] of [[-12, -5, 0], [-4, -1, 2], [6, 4, 4]]) leg(c, x, 5, d, m * p + o, '#2a221c', 3.4, 13);
      S(c, 'M-22 7Q-22 -6-10 -8L10 -8Q17 -2 14 6Q-4 13-22 7Z', lin(c, 0, -8, 0, 10, '#8d7a5e', '#4a3b2d', '#1f1712'));
      S(c, 'M-22 -1L-17 -14L-13 -8L-7 -25L0 -11L5 -18L12 -2Q-4 3-22 -1Z', lin(c, -12, -22, 4, 0, '#b8a888', '#6f6350', '#3b332a')); S(c, 'M-7 -25L-9 -17L-6 -15L-4 -18ZM5 -18L3 -13L6 -13Z', '#f4f7ef'); S(c, 'M-22 -1L-17 -14L-15 -3ZM0 -11L5 -18L5 -2Z', '#2f28216b');
      S(c, 'M-20 -1Q-14 -6-9 -2Q-3 -5 3 -1Q8 -4 12 -1Q-3 5-20 -1Z', '#7fb542'); disc(c, -13, -4, 2.400, '#a4d85c'); disc(c, 6, -4, 1.900, '#a4d85c');
      S(c, 'M10 -5Q18 -5 18 3Q16 8 10 7Z', '#5c4a38'); S(c, 'M15 -3Q22 -6 23 -16Q28 -5 17 3ZM14 5Q24 7 27 -1Q26 11 13 9Z', lin(c, 16, -10, 24, 8, '#f6e7c4', '#8f7448')); eye(c, 15, 1, 1.500, '#ffd24a');
    },
    c3(c, p) { // 달나방
      const w = Math.sin(p) * 5; for (const [sx, a] of [[-1, .75], [1, 1]]) { c.save(); c.scale(sx, 1); c.globalAlpha = a; S(c, `M1 -2Q10 ${-24 + w} 26 ${-17 + w}Q27 ${-5 + w * .6} 14 2Q24 ${6 + w * .4} 17 ${20 - w * .5}Q11 14 9 24Q3 12 1 4Z`, lin(c, 2, -20, 20, 20, '#f3fff0', '#a7e3c5', '#3f8f8a')); S(c, `M4 -3Q12 ${-18 + w} 25 ${-16 + w}`, null, '#7a4c8c', 1.6); disc(c, 17, -9 + w * .7, 3.600, '#5b3f7d'); disc(c, 18.300, -9.700 + w * .7, 3, '#ffe9a0'); disc(c, 12, 8, 2, '#5b3f7d'); c.restore(); }
      orb(c, 0, 2, 4, '#fffdf0', '#e2d3bb', '#8c7b77', 11); S(c, 'M-3 1L3 1M-3 5L3 5M-2 9L2 9', null, '#8c7b77', .9); orb(c, 0, -9, 3.8, '#fffef5', '#d9cbb8', '#7d6d72'); disc(c, 1.800, -9.500, 1.200, '#2a1b3a'); S(c, 'M-1 -12Q-4 -20-10 -21M1 -12Q4 -20 10 -21', null, '#d8c26a', 1.4);
    },
  };

  // ── 자율체 온: 상아색 껍질과 화면 얼굴 ──
  const IV = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = lin(c, x, y, x + w, y + h, '#ffffff', '#dcdff0', '#8d92b8'); c.fill(); };
  const face = (c, x, y, w, h, p, mood = 0) => { c.beginPath(); c.roundRect(x, y, w, h, 2); c.fillStyle = lin(c, x, y, x, y + h, '#272b6b', '#12143a'); c.fill(); const b = Math.sin(p) > .97 ? .3 : 1; c.fillStyle = ['#8fe9ff', '#ff9bd2'][mood]; c.fillRect(x + w * .32, y + h * .3, w * .15, h * .36 * b); c.fillRect(x + w * .66, y + h * .3, w * .15, h * .36 * b); };
  const stride = (c, x, ph, col, m) => { const s = Math.sin(ph) * 3.500 * m; S(c, `M${x} 3L${x + s * .5 + 1} 7L${x + s} 12`, null, col, 2.600); S(c, `M${x + s - 1} 12L${x + s + 3} 12`, null, '#5a5fa8', 2.200); };
  const on = {
    worker(c, p, m) { orb(c, -1, 9, 4.500, '#8a8fd8', '#4a4f9c', '#1f2150'); S(c, 'M-1 9L-1 2', null, '#6c71b8', 2.500); IV(c, -7, -4, 12, 8, 3); IV(c, -5, -13, 11, 9, 3); face(c, -3, -11.500, 8, 6, p); S(c, 'M0 -13L0 -17', null, '#6c71b8', 1); disc(c, 0, -17.500, 1.500, '#ff9bd2'); const s = Math.sin(p) * 1.500; S(c, `M4 -1L10 ${2 + s}L14 ${-1 + s}M10 ${2 + s}L14 ${4 + s}`, null, '#6c71b8', 1.900); },
    scout(c, p) { const s = Math.sin(p) * 2; S(c, `M-12 ${-4 + s}L-20 ${-10 + s}M-12 ${4 + s}L-20 ${10 + s}`, null, '#6c71b8', 2.200); orb(c, 0, s, 11, '#ffffff', '#cfd3ea', '#6f749f', 9); c.save(); c.translate(0, s); c.scale(1, .32); S(c, 'M-17 0a17 17 0 1 0 34 0a17 17 0 1 0-34 0', null, '#8f9bff', 2.200); c.restore(); orb(c, 5, s, 5.500, '#8fe9ff', '#2a3aa0', '#10123c'); disc(c, 6.500, -1.500 + s, 1.700, '#fff'); glow(c, 6, s, 11 + Math.sin(p) * 2, '#8fe9ff99'); S(c, `M-2 ${-9 + s}L-2 ${-16 + s}`, null, '#6c71b8', 1.200); disc(c, -2, -17 + s, 1.800, '#ff9bd2'); glow(c, 0, 11 + s, 7, '#8f9bffaa'); },
    a(c, p, m) { stride(c, -3, p + 3, '#777cb8', m); stride(c, 2, p, '#a9adda', m); S(c, 'M-6 -7L6 -7L4 4L-4 4Z', lin(c, -6, -7, 6, 4, '#fff', '#cfd3ea', '#7b80ab')); disc(c, 0, -2, 2, '#8f9bff'); glow(c, 0, -2, 6, '#8f9bffbb'); IV(c, -6, -18, 13, 10, 3.500); face(c, -3, -16, 9, 6.500, p);
      S(c, 'M-5 -5L-9 1L-6 3', null, '#9a9ec9', 2.200); S(c, 'M5 -5L10 -2L14 -4', null, '#c9cce6', 2.400); S(c, 'M14 -4L19 -9L24 -9M14 -4L20 -4L24 -2M19 -9L21 -13', null, '#6f7dff', 1.700); for (const [x, y] of [[24, -9], [24, -2], [21, -13]]) glow(c, x, y, 4 + Math.sin(p + x), '#9fe8ffee'); },
    a1(c, p) { for (const [x, y] of [[-15, -7], [15, -7], [-12, 5], [12, 5]]) { S(c, `M0 0L${x} ${y}`, null, '#8086bd', 2.200); disc(c, x, y - 2, 8, '#c6ccff55', 2.400); const w = Math.cos(p * 3 + x) * 8; S(c, `M${x - w} ${y - 2}L${x + w} ${y - 2}`, null, '#fff', 1.200); disc(c, x, y, 2, '#4a4f9c'); } IV(c, -8, -7, 16, 13, 6); face(c, -5, -4.500, 11, 7.500, p); S(c, 'M-4 6L-2 11L2 11L4 6', '#5a5fa8'); glow(c, 0, 11, 6, '#8fe9ffdd'); },
    b(c, p, m, far) { S(c, 'M-2 2L-10 12M0 2L2 13M2 2L11 12', null, '#7378b3', 2.300); orb(c, 0, 1, 5, '#fff', '#c5c9e4', '#6f749f'); IV(c, -9, -12, 13, 11, 4); face(c, -4, -10, 7.500, 6, p, 1); if (far) { S(c, 'M3 -10L25 -9L25 -6L3 -3Z', lin(c, 3, -10, 3, -3, '#fff', '#777db5')); for (const x of [10, 16, 22]) S(c, `M${x} -13L${x} -2`, null, '#6f7dff', 1.600); disc(c, -6, -15, 3, '#4a4f9c'); disc(c, -5.500, -15.500, 1.500, '#ff9bd2'); c.globalAlpha = .7; S(c, 'M27 -7.500m-4 0a4 4 0 1 0 8 0', null, '#ff9bd2', .9); c.globalAlpha = 1; } else { S(c, 'M3 -10L15 -9L15 -12L22 -6.500L15 -1L15 -4L3 -3Z', lin(c, 3, -12, 3, 0, '#e8ebff', '#7f86d8')); } glow(c, far ? 25 : 20, far ? -7.500 : -6.500, 5 + Math.sin(p), '#8fe9ffdd'); },
    b1(c, p, m) { on.b(c, p, m, true); },
    c(c, p, m, many) { stride(c, -5, p + 3, '#6a6fae', m); stride(c, 5, p, '#9ba0d2', m); S(c, 'M-12 -10Q0 -15 12 -10L8 5L-8 5Z', lin(c, -12, -12, 10, 5, '#fff', '#d3d6ec', '#7175a2')); orb(c, 0, -4, 4.500, '#e9fbff', '#6f8dff', '#232a78'); glow(c, 0, -4, 11 + Math.sin(p) * 1.500, '#8f9bffbb'); IV(c, -7, -25, 14, 11, 4); face(c, -4, -22.500, 10, 7, p, many ? 1 : 0);
      if (many) { for (let i = 0; i < 8; i++) { const a = -2.900 + i * .4 + Math.sin(p + i) * .07, x = Math.cos(a) * 21, y = -7 + Math.sin(a) * 18; S(c, `M${Math.cos(a) * 9} ${-8 + Math.sin(a) * 5}Q${x * .8} ${y * .5} ${x} ${y}`, null, i % 2 ? '#b9bde0' : '#8287bd', 1.900); disc(c, x, y, 2.200, '#fff'); glow(c, x, y, 5, '#ff9bd2bb'); } S(c, 'M-12 -8L-17 0M12 -8L18 -1', null, '#cfd3ea', 3); }
      else { for (const s of [-1, 1]) { orb(c, 13 * s, -8, 4.500, '#fff', '#c0c4e2', '#6b7099'); S(c, `M${13 * s} -6L${15 * s} 2L${18 * s} ${-1}`, null, '#9ba0d2', 3); glow(c, 18 * s, -1, 6, '#8fe9ffcc'); } } },
    c1(c, p, m) { on.c(c, p, m, true); },
    c3(c, p) { glow(c, 0, -6, 27, '#8f7bff88'); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + p / 6; c.save(); c.translate(Math.cos(a) * 19, -6 + Math.sin(a) * 9); c.rotate(a); S(c, 'M-4 -4L4 -2L3 4L-4 3Z', lin(c, -4, -4, 4, 4, '#fff', '#8086bd')); c.restore(); } orb(c, 0, -6, 11.500, '#4c3aa8', '#150f3e', '#05030f'); S(c, `M-15 -6A15 5 0 0 0 15 -6`, null, '#ffb7e4', 2); S(c, 'M-11 -9A11 11 0 0 1 4 -17', null, '#b7c4ff', 1.300); face(c, -5, -10, 11, 7, p, 1); S(c, 'M-6 6L-3 13M6 6L3 13M0 7L0 14', null, '#7378b3', 1.600); },
  };

  // ── 새벽연구소: 후드, 가운, 직접 만든 장비 ──
  const person = (c, p, m, { coat = '#eef1ee', dark = '#a9b5b6', hair = '#3a2a24', skin = '#e9b98f', hood, y = 0 }) => {
    const s = Math.sin(p) * 3.500 * m; S(c, `M-2 3L${-2 - s} 12M2 3L${2 + s} 12`, null, '#33465a', 2.900); S(c, `M${-3 - s} 12.500L${1 - s} 12.500M${1 + s} 12.500L${5 + s} 12.500`, null, '#f4ead4', 1.900);
    S(c, `M-6 ${-7 + y}Q0 ${-10 + y} 6 ${-7 + y}L7 6L-7 6Z`, lin(c, -6, -7, 7, 6, coat, coat, dark)); S(c, `M1 ${-8 + y}L1 6`, null, dark, .8);
    orb(c, 1, -13 + y, 5, '#ffe0bf', skin, '#a86f4c'); S(c, hood ? `M-5 ${-8 + y}Q-7 ${-21 + y} 2 ${-20 + y}Q6 ${-19 + y} 6 ${-16 + y}Q0 ${-17 + y}-1 ${-9 + y}Z` : `M-4.500 ${-11 + y}Q-6 ${-20 + y} 2 ${-19 + y}Q7 ${-18 + y} 6 ${-14.500 + y}Q1 ${-17 + y}-1.500 ${-13 + y}Z`, hood || hair); disc(c, 4, -13 + y, .9, '#22303a');
  };
  const rack = (c, x, y, w, h, p, rows = 4) => { c.beginPath(); c.roundRect(x, y, w, h, 2); c.fillStyle = lin(c, x, y, x + w, y + h, '#566a78', '#2a3843', '#141d25'); c.fill(); const d = h / rows; for (let i = 0; i < rows; i++) { c.fillStyle = '#0e161d'; c.fillRect(x + 1.500, y + i * d + 1.200, w - 3, d - 2.200); for (let k = 0; k < 4; k++) { c.fillStyle = Math.sin(p + i * 2.100 + k * 1.700) > 0 ? ['#ffa24d', '#7dffb0'][(i + k) % 2] : '#38505e'; c.fillRect(x + 3 + k * (w - 6) / 4, y + i * d + d * .42, 1.500, 1.300); } } };
  const wheels = (c, p, m, xs) => { for (const x of xs) { orb(c, x, 9.500, 4.200, '#71828d', '#2b3740', '#0e1418'); c.save(); c.translate(x, 9.500); c.rotate(m * p); S(c, 'M-2.500 0L2.500 0M0 -2.500L0 2.500', null, '#ffa24d', 1); c.restore(); } };
  const dawn = {
    worker(c, p, m) { S(c, 'M-10 -6L-4 -8L-4 4L-10 3Z', '#3f6f83'); person(c, p, m, { coat: '#ffa24d', dark: '#b85a24' }); S(c, 'M4 -4L9 0', null, '#ffa24d', 2.800); S(c, 'M8 -4L14 -4L13 3L9 3Z', '#fff'); S(c, 'M8.400 -1.500L13.600 -1.500L13.300 1L8.700 1Z', '#7a4a2c'); c.globalAlpha = .6; S(c, `M10 -6Q${9 + Math.sin(p)} -9 11 -11`, null, '#fff', 1); c.globalAlpha = 1; },
    scout(c, p, m) { // 킥보드를 탄 정찰원
      S(c, 'M-12 11L11 11L15 -6', null, '#c4cfd2', 2.600); S(c, 'M11 -6L18 -7', null, '#33465a', 2.400); for (const x of [-12, 12]) { orb(c, x, 13, 3.600, '#71828d', '#2b3740', '#0e1418'); disc(c, x, 13, 1.200, '#ffa24d'); } glow(c, 17, -2, 9, '#fff3b8cc');
      c.save(); c.translate(-2, -2); person(c, 0, 0, { coat: '#ffd45c', dark: '#b88a1f', hair: '#e2672c' }); c.restore(); S(c, 'M2 -7L12 -7', null, '#ffd45c', 2.800); S(c, 'M-7 -17Q-6 -24 2 -23Q7 -22 6 -17Z', '#f4ead4'); S(c, 'M1 -16L8 -16.500L8 -13L2 -13Z', '#33465a'); disc(c, 4, -14.800, 1.500, '#8fe0ff'); if (m) S(c, 'M-18 2L-24 2M-17 7L-25 7', null, '#ffffff88', 1.200);
    },
    a(c, p, m) { person(c, p, m, { coat: '#3f6f83', dark: '#234553', hair: '#ffa24d' }); S(c, 'M-3 -18Q2 -23 7 -17Z', '#ffa24d'); S(c, 'M-5 -3L-12 4L-9 -8', null, '#8fa3ad', 2.400); S(c, 'M7 -13L16 -11L17 8L11 12L6 8Z', lin(c, 6, -13, 17, 10, '#ffcf8f', '#e2672c', '#8e2f1c')); S(c, 'M7 -7L16.300 -6M6.500 -1L16.600 0M6.300 5L16.800 5M11 -12L11 -7M9 -6L9 -1M13 -6L13 0M11 -1L11 5M9 5L9 9M14 5L14 9', null, '#ffe3bd', .9); },
    a1(c, p, m) { const s = Math.sin(p) * 3 * m; S(c, `M-5 0L${-7 - s} 7L${-5 - s} 13M5 0L${8 + s} 7L${6 + s} 13`, null, '#ffb35c', 3.400); person(c, p, m, { coat: '#3f6f83', dark: '#234553', hair: '#ffa24d', y: -2 }); S(c, 'M-9 -13L-4 -11L-4 1L-9 0Z', '#51636e'); glow(c, -7, -5, 6, '#7dffb0bb'); S(c, 'M-7 -11Q1 -16 9 -10', null, '#ffb35c', 2.800); S(c, 'M8 -10L14 -4L11 3', null, '#d97a34', 4); S(c, 'M9 -1L22 -4L25 1L23 7L11 8Z', lin(c, 9, -4, 22, 8, '#ffe0ad', '#d9702f', '#7c2f1a')); S(c, 'M14 -2L15 7M18.500 -3L19.500 6.500', null, '#6b2917', 1); disc(c, 9, -10, 2.200, '#34454f'); },
    b(c, p, m, far) { person(c, p, m, far ? { coat: '#3a3354', dark: '#1d1932', hood: '#4d4475' } : { hair: '#7a3f2a' }); if (!far) S(c, 'M1.500 -14.500L6.500 -14.500L6.500 -11.800L2 -11.800Z', '#8fe0ff88', '#22303a', .9); S(c, 'M4 -4L10 -1', null, far ? '#3a3354' : '#dfe5e2', 2.800);
      if (far) { for (const [x, y, w] of [[10, -14, 9], [14, -5, 11], [9, 4, 8]]) { c.globalAlpha = .82; c.fillStyle = '#ff9a3d44'; c.fillRect(x, y, w, 6.500); c.strokeStyle = '#ffc078'; c.lineWidth = .8; c.strokeRect(x, y, w, 6.500); S(c, `M${x + 1.500} ${y + 2}L${x + w * (.5 + .3 * Math.sin(p + y))} ${y + 2}M${x + 1.500} ${y + 4.300}L${x + w * .6} ${y + 4.300}`, null, '#fff1d8', .8); c.globalAlpha = 1; } const y = -22 + Math.sin(p) * 1.200; S(c, `M11 ${y}m-2.500 0a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0M13.500 ${y}L20 ${y}L20 ${y + 2.500}M17.500 ${y}L17.500 ${y + 2}`, null, '#ffd27a', 1.500); glow(c, 14, y, 9, '#ffa24d77'); }
      else { S(c, 'M7 -3L19 -5L20 2L8 3Z', lin(c, 7, -5, 19, 3, '#d9e3e6', '#6b7f8a')); S(c, 'M9 -1.500L17 -2.800L17.500 .5L9.500 1.300Z', '#17323c'); S(c, 'M10 0L12 -1L14 .2L16.500 -1.500', null, '#7dffb0', .8); S(c, 'M18 -5L21 -13M21 -13m-3 -1a4 4 0 0 1 6 2', null, '#ffa24d', 1.300); glow(c, 20, -1, 5, '#ffa24dcc'); } },
    b1(c, p, m) { dawn.b(c, p, m, true); },
    c(c, p, m, kind) { S(c, 'M-18 3L17 3L19 8L-18 8Z', lin(c, 0, 3, 0, 8, '#ffb766', '#a84c20')); wheels(c, p, m, [-13, -1, 12]); rack(c, -16, -19, 15, 22, p); 
      S(c, 'M2 3L2 -5L10 -5L13 3Z', '#3f6f83'); orb(c, 5, -9, 4, '#ffe0bf', '#dca77d', '#a86f4c'); S(c, 'M1 -9Q1 -15 6 -14Q10 -13 9 -10Z', '#3a2a24'); S(c, 'M-1 -17Q3 -22 6 -14', null, '#ffa24d', 1.100);
      if (!kind) { S(c, 'M-8 -19L-8 -23', null, '#8fa3ad', 2); S(c, 'M-12 -25L14 -24L14 -20L-12 -19Z', lin(c, 0, -25, 0, -19, '#d9e3e6', '#566a78')); S(c, 'M14 -26L20 -24L20 -20L14 -18Z', '#ffa24d'); glow(c, 20, -22, 6, '#ffa24dcc'); }
      else if (kind === 1) { c.save(); c.translate(-8, -23); S(c, 'M-11 0Q0 9 11 0L8 -3L-8 -3Z', lin(c, -10, 0, 10, 0, '#fff', '#6b7f8a')); S(c, 'M0 0L0 -5', null, '#ffa24d', 1.500); c.restore(); for (let i = 0; i < 3; i++) { const q = (p / TAU + i / 3) % 1; c.globalAlpha = 1 - q; S(c, `M${-8 - 6 - q * 9} ${-26}A${6 + q * 9} ${3 + q * 4} 0 0 1 ${-8 + 6 + q * 9} -26`, null, '#ffd27a', 1.300); } c.globalAlpha = 1; c.font = '900 13px ui-monospace,monospace'; c.fillStyle = '#7dffb0'; c.fillText('#', 14, -6 + Math.sin(p)); glow(c, 18, -10, 9, '#7dffb088'); }
      else { S(c, 'M-20 -26L27 -24L27 -22L-20 -23ZM-20 -20L27 -19L27 -17L-20 -17Z', lin(c, 0, -26, 0, -17, '#fff', '#5d7280')); for (const x of [-14, -6, 2, 10, 18]) S(c, `M${x} -26.500L${x} -16.500`, null, '#e2672c', 1.900); const x = -18 + ((p / TAU * 2) % 1) * 42; glow(c, x, -21.500, 6, '#8fe0ffee'); } },
    c1(c, p, m) { dawn.c(c, p, m, 1); }, c3(c, p, m) { dawn.c(c, p, m, 2); },
  };

  // ── 마지막 단계: 로봇과 거대 생물 ──
  // 온이 만든 로봇은 상아색 껍질에 분홍 눈, 사람이 만든 로봇은 주황 도장에 초록 눈과 손으로 붙인 장비
  const LOOK = { on: ['#ffffff', '#c9cdea', '#6f74a6', '#2b2f66', '#ff5f9f', '#8f9bff'], dawn: ['#fff3dd', '#f3a24f', '#8c451d', '#2b3a43', '#7dffb0', '#8fe0ff'] };
  const limb = (c, x, y, kx, ky, ex, ey, w, a, b) => { S(c, `M${x} ${y}L${kx} ${ky}L${ex} ${ey}`, null, b, w + 1.6); S(c, `M${x} ${y}L${kx} ${ky}L${ex} ${ey}`, null, a, w); disc(c, kx, ky, w * .62, b); };
  const walk = (c, p, m, xs, w, [a, , b, d], y = 2) => xs.forEach((x, i) => { const q = Math.sin(p + i * 3) * 4 * m; limb(c, x, y, x + 2 + q * .4, 7, x + q, 13, w, i ? a : '#a9a9b8', b); S(c, `M${x + q - 2} 14L${x + q + 4} 14`, null, d, 3); });
  const bots = f => { const L = LOOK[f], [a, b, d, k, eyeC, amp] = L, ai = f === 'on'; return {
    fg(c, p, m) { // 피규어: 매끈한 몸, 거울 얼굴, 손끝의 전기
      walk(c, p, m, [-3.500, 3], 4, L); limb(c, -6, -11, -11, -5, -8, 1, 3.200, b, d); S(c, 'M-7 -14Q0 -17 7 -14L5 -2Q0 4-5 -2Z', lin(c, -7, -14, 7, 2, a, b, d)); S(c, 'M-3 -6L3 -6M-2.500 -3L2.500 -3', null, k, 1); disc(c, 0, -10.500, 2.200, amp); glow(c, 0, -10.500, 7, amp + 'bb');
      S(c, 'M-4 -17Q-6 -29 1 -29Q8 -29 6 -18Q1 -14-4 -17Z', lin(c, -5, -29, 6, -16, a, b, d)); S(c, 'M-1 -18Q-3 -27 3 -27Q8 -26 6 -19Q3 -16-1 -18Z', k); S(c, 'M1 -23L5.500 -22.500', null, eyeC, 1.700); glow(c, 4, -22.500, 5, eyeC + 'cc');
      const w = Math.sin(p) * 1.500; limb(c, 6, -12, 12, -9 + w, 18, -13 + w, 3.200, a, d); for (let i = 0; i < 3; i++) { const q = p * 3 + i * 2.100; S(c, `M18 ${-13 + w}l${3 + Math.cos(q) * 3} ${-3 + Math.sin(q) * 4}l${3} ${2 + Math.cos(q * 2) * 3}l3 ${-3 + i * 2}`, null, i ? amp : '#fff', 1.200); } glow(c, 20, -13 + w, 10, amp + 'cc');
      if (!ai) { S(c, 'M-10 -15L-6 -16L-6 -5L-10 -5Z', '#51636e'); S(c, 'M-8 -15Q-10 -24-3 -21', null, '#ffd27a', 1.300); }
    },
    op(c, p, m) { // 옵티머스: 넓은 어깨와 큰 주먹. 사람 것은 방패를 든다
      walk(c, p, m, [-5, 5], 6, L); limb(c, -10, -13, -17, -7, -15, 2, 5.500, b, d); orb(c, -15, 3, 4.500, a, b, d); S(c, 'M-12 -18L12 -18L9 -4L6 2L-6 2L-9 -4Z', lin(c, -12, -18, 12, 2, a, b, d)); S(c, 'M-8 -15L-1.500 -15L-1.500 -8L-7 -8ZM8 -15L1.500 -15L1.500 -8L7 -8Z', k); S(c, 'M-5 -4L5 -4M-4 -1L4 -1', null, d, 1.500); glow(c, 0, -11, 8, amp + '99');
      c.beginPath(); c.roundRect(-5.500, -29, 12, 11, 4); c.fillStyle = lin(c, -5, -29, 6, -18, a, b, d); c.fill(); S(c, 'M-2 -24.500L6.500 -24.500L6.500 -21.500L-1 -21.500Z', k); S(c, 'M1 -23L6 -23', null, eyeC, 1.600); glow(c, 4, -23, 5, eyeC + 'cc'); for (const x of [-12, 12]) orb(c, x, -16, 5, a, b, d);
      const w = Math.sin(p) * 1.300; if (ai) { limb(c, 11, -14, 18, -10 + w, 23, -4 + w, 5.500, a, d); orb(c, 24, -3 + w, 5.500, a, b, d); S(c, `M22 ${-6 + w}L28 ${-5 + w}M22 ${-3 + w}L29 ${-2 + w}`, null, d, 1); }
      else { S(c, `M15 -19L25 -16L26 0Q22 9 17 11Q12 4 13 -8Z`, lin(c, 13, -19, 26, 11, '#e9fbff', '#6fb6d8', '#23586f'), '#c9f4ff', 1); S(c, 'M18 -13L22 -12L22 -4L19 -2Z', '#ffa24d'); glow(c, 20, -5, 13 + w * 2, '#8fe0ff77'); }
    },
    ut(c, p, m) { // 유니트리: 네발. 머리 대신 감지기
      for (const [x, o, far] of [[-11, 0, 1], [9, 3, 1], [-8, 3, 0], [12, 0, 0]]) { const q = Math.sin(p + o) * 5 * m; limb(c, x, 0, x - 4 + q * .3, 6, x + q, 13, 3, far ? d : a, far ? k : d); disc(c, x + q, 13.500, 2, k); }
      S(c, 'M-16 -8Q-14 -12-8 -12L10 -12Q15 -11 15 -6L13 1L-14 1Q-17 -2-16 -8Z', lin(c, 0, -12, 0, 2, a, b, d)); S(c, 'M-10 -8L6 -8M-10 -4L6 -4', null, k, 1.300); S(c, 'M13 -10L19 -15L25 -12L24 -5L16 -3Z', lin(c, 13, -15, 25, -3, a, b, d)); S(c, 'M20 -12L25 -11L24.300 -7L20 -7.500Z', k); disc(c, 22.500, -9.500, 1.700, eyeC); glow(c, 23, -9.500, 7, eyeC + 'dd');
      if (ai) { S(c, 'M-15 -10Q-22 -14-24 -8', null, d, 2); glow(c, -24, -8, 5, amp + 'cc'); S(c, 'M-4 -12L-1 -17L2 -12Z', b); } else { S(c, 'M-10 -12L-10 -16L4 -16L4 -12Z', '#51636e'); S(c, 'M-8 -16L-10 -27', null, '#51636e', 1.200); S(c, `M-10 -27Q-15 ${-28 + Math.sin(p) * 2}-19 -25L-18 -20Q-14 ${-23 + Math.sin(p) * 2}-9.500 -21Z`, '#ff7a5c'); disc(c, 0, -17, 1.600, '#fff3b0'); }
    },
    at(c, p, m) { // 아틀라스: 가장 굵은 몸과 고리 얼굴. 온은 망치 팔, 사람은 어깨 레이저
      walk(c, p, m, [-6, 6], 7.500, L); limb(c, -12, -14, -20, -8, -18, 3, 6.500, b, d); S(c, 'M-21 1L-14 1L-14 8L-22 8Z', k); S(c, 'M-15 -20L13 -20L15 -10L8 3L-8 3L-15 -9Z', lin(c, -14, -20, 13, 3, a, b, d)); S(c, 'M-9 -15L8 -15L6 -5L-6 -5Z', k); for (let i = 0; i < 3; i++) S(c, `M${-6 + i * 5} -13.500L${-5.500 + i * 5} -6.500`, null, amp, 1.700); S(c, 'M-13 -8L-8 2M13 -8L8 2', null, d, 1.500);
      disc(c, 2, -25, 6.500, d); disc(c, 2, -25, 5.300, k); S(c, 'M2 -25m-3.600 0a3.600 3.600 0 1 0 7.200 0a3.600 3.600 0 1 0-7.200 0', null, eyeC, 1.700); glow(c, 2, -25, 11 + Math.sin(p) * 1.500, eyeC + '99');
      const w = Math.sin(p) * 1.500; limb(c, 12, -15, 20, -11 + w, 23, 0 + w, 6.500, a, d); if (ai) { S(c, `M17 ${-1 + w}L29 ${-2 + w}L30 ${8 + w}L18 ${9 + w}Z`, lin(c, 17, -2, 30, 9, a, b, d)); S(c, `M19 ${3 + w}L29 ${2.500 + w}`, null, eyeC, 1.500); } else { S(c, `M20 ${1 + w}L26 ${1 + w}L25 ${7 + w}L20 ${7 + w}Z`, k); S(c, 'M-10 -27L-12 -21L-2 -21L-3 -27Z', '#51636e'); S(c, 'M-11 -31L16 -33L16 -29L-11 -26Z', lin(c, 0, -33, 0, -26, '#dfe9ec', '#5d7280')); disc(c, 17, -31, 2.600, '#ff5b3d'); glow(c, 18, -31, 9 + w * 2, '#ff7a5ccc'); }
    },
  }; };
  Object.assign(on, bots('on')); Object.assign(dawn, bots('dawn'));
  Object.assign(brood, {
    golem(c, p, m) { // 골렘: 흙과 바위가 일어선 몸
      for (const [x, o] of [[-8, 3], [7, 0]]) { const q = Math.sin(p + o) * 2.500 * m; S(c, `M${x - 6 + q} 14L${x - 5} 1L${x + 5} 1L${x + 7 + q} 14Z`, lin(c, x - 5, 0, x + 6, 14, '#9c8a72', '#4b3d30')); }
      S(c, 'M-14 -17L-25 -13L-29 0L-25 9L-16 8L-15 -4Z', lin(c, -28, -14, -14, 9, '#a59379', '#5a4a3a', '#2c231b')); S(c, 'M-17 -16L-9 -23L8 -24L17 -17L14 0L6 5L-9 5L-16 -2Z', lin(c, -14, -24, 14, 5, '#c0ad90', '#77654f', '#372c22')); S(c, 'M-9 -23L-4 -13L-16 -8M-4 -13L6 -9L14 -15M6 -9L3 5', null, '#2c231b', 1.300); S(c, 'M-5 -12L0 -5L-3 1M0 -5L6 -3', null, '#c8ff5a', 1.800); glow(c, 0, -5, 11 + Math.sin(p) * 2, '#c8ff5aaa');
      S(c, 'M-17 -16Q-12 -25-3 -24Q-6 -18-17 -16ZM8 -24Q15 -23 17 -17Q11 -17 8 -24Z', '#7fb542'); S(c, 'M0 -22L3 -31L13 -31L16 -23L10 -18Z', lin(c, 0, -31, 15, -18, '#bfae93', '#65543f')); S(c, 'M7 -26.500L13 -25.500', null, '#c8ff5a', 2); glow(c, 11, -26, 6, '#c8ff5acc'); S(c, 'M4 -31Q6 -37 10 -35', null, '#7fb542', 1.500); disc(c, 10, -35, 2, '#a4d85c');
      const w = Math.sin(p) * 1.500; S(c, `M14 -16L24 -12L28 ${-1 + w}L30 ${9 + w}L19 ${10 + w}L17 -2Z`, lin(c, 14, -16, 29, 10, '#c0ad90', '#6b5943', '#2c231b')); S(c, `M19 ${3 + w}L29 ${2 + w}M23 ${3 + w}L24 ${10 + w}`, null, '#2c231b', 1.200);
    },
    enkidu(c, p, m) { // 엔키두: 황소 뿔을 단 털북숭이 들사람
      for (const [x, o] of [[-5, 3], [5, 0]]) { const q = Math.sin(p + o) * 4 * m; S(c, `M${x} 1L${x + 2 + q * .4} 7L${x + q} 13`, null, '#6b3d22', 6.500); S(c, `M${x + q - 3} 14L${x + q + 4} 14`, null, '#2b1710', 3); }
      S(c, 'M-10 -14Q-20 -10-19 -1L-16 5', null, '#a9673a', 6); S(c, 'M-12 -17Q0 -23 12 -17Q13 -6 8 4L-8 4Q-13 -6-12 -17Z', lin(c, -11, -20, 11, 4, '#d99a5f', '#9a5a32', '#4d2616')); S(c, 'M-9 0L-10 8L-5 5L-2 10L2 5L6 9L9 0Z', '#7fb542'); S(c, 'M-7 -13L-1 -10M8 -13L2 -10M0 -9L0 -2', null, '#6b3d22', 1.200);
      S(c, 'M-9 -13Q-14 -31 2 -32Q15 -31 12 -15Q8 -9 2 -10Q-4 -9-9 -13Z', lin(c, -8, -32, 10, -10, '#7a4526', '#3d1f12')); orb(c, 5, -20, 6, '#f0bd8a', '#c27f4c', '#7a4526'); S(c, 'M0 -17Q6 -9 11 -17L9 -8Q5 -4 1 -9Z', '#5a2f1a'); eye(c, 8, -21, 1.500, '#c8ff5a'); glow(c, 8, -21, 5, '#c8ff5aaa');
      S(c, 'M-4 -28Q-16 -30-15 -41Q-9 -34 1 -31ZM8 -30Q20 -32 20 -42Q12 -37 4 -32Z', lin(c, 0, -42, 0, -28, '#fff4d6', '#9c7a4a')); const w = Math.sin(p) * 2; S(c, `M11 -14Q20 -12 22 ${-4 + w}`, null, '#c98450', 6); S(c, `M17 ${10 + w}L27 ${-22 + w}`, null, '#5a3520', 3.500); S(c, `M27 ${-22 + w}Q19 ${-29 + w} 25 ${-34 + w}M27 ${-22 + w}Q34 ${-26 + w} 32 ${-31 + w}`, null, '#5a3520', 2); disc(c, 25, -33 + w, 2.600, '#a4d85c'); disc(c, 31, -29 + w, 2.200, '#a4d85c');
    },
    troll(c, p, m) { // 트롤: 구부정한 등, 큰 코, 통나무 몽둥이
      for (const [x, o] of [[-6, 3], [6, 0]]) { const q = Math.sin(p + o) * 3 * m; S(c, `M${x} 1L${x + q} 12`, null, '#4d6b5a', 8); S(c, `M${x + q - 4} 14L${x + q + 5} 14`, null, '#2c4036', 3.500); }
      S(c, 'M-14 -12Q-25 -4-20 8', null, '#5f8370', 7); S(c, 'M-19 0Q-23 -20-5 -25Q13 -26 14 -10Q14 4 4 6L-11 6Q-18 6-19 0Z', lin(c, -16, -25, 12, 6, '#a9cbb0', '#5f8a74', '#26433a')); S(c, 'M-17 -9Q-14 -20-4 -23', null, '#d8f0d0', 1.700); for (const [x, y, r] of [[-12, -14, 2.200], [-6, -19, 1.600], [-14, -5, 1.700]]) disc(c, x, y, r, '#7fb542'); S(c, 'M-13 5L-10 -1L8 -1L6 6Z', '#6b4a2f');
      S(c, 'M3 -13Q2 -27 14 -27Q24 -25 22 -14Q18 -7 10 -7Q4 -8 3 -13Z', lin(c, 4, -27, 22, -8, '#b9d8bc', '#5f8a74', '#2f5146')); S(c, 'M18 -20Q29 -20 27 -13Q22 -11 17 -14Z', '#8fb59a'); S(c, 'M3 -20L-5 -26L5 -25Z', '#8fb59a'); eye(c, 16, -21, 1.700, '#ffcf4a'); S(c, 'M9 -11L21 -10', null, '#26433a', 1.500); S(c, 'M11 -11L12 -16L14 -11ZM18 -10.500L19 -14.500L20.500 -10.500Z', '#fff6dc'); S(c, 'M8 -27Q9 -34 4 -35M12 -27Q14 -35 11 -38', null, '#3d2a1a', 1.500);
      const w = Math.sin(p) * 2; S(c, `M11 -10Q21 -6 22 ${1 + w}`, null, '#86b096', 7); S(c, `M17 ${7 + w}L25 ${-20 + w}L34 ${-17 + w}L25 ${9 + w}Z`, lin(c, 18, 0, 32, 0, '#a5774a', '#4b2f1b')); S(c, `M25 ${-20 + w}L29 ${-24 + w}M31 ${-12 + w}L36 ${-13 + w}`, null, '#6b4a2f', 2.500); glow(c, -8, -10, 9 + Math.sin(p) * 2, '#9dff7a55');
    },
    typhon(c, p) { // 티폰: 뱀 다리와 여러 뱀 머리, 폭풍을 두른 거인
      glow(c, 0, -14, 30, '#7fd0ff55'); for (const [d, col] of [[-1, '#2f6a5a'], [1, '#3f8a6c']]) S(c, `M${d * 3} 0Q${d * 22} 2 ${d * 19} 9Q${d * 12} 16 ${d * 4} 11Q${d * 14} 9 ${d * 25} 14`, null, col, 6.500); S(c, 'M-19 9Q-12 16-4 11M19 9Q12 16 4 11', null, '#b9e08a88', 1.200);
      const V = [[-24, -20], [-16, -31], [16, -33], [26, -21], [24, -7], [-25, -6]]; V.forEach(([x, y], i) => { const q = Math.sin(p + i * 1.400) * 2.500; S(c, `M${x > 0 ? 6 : -6} -13Q${x * .9} ${y * .3 - 6} ${x + q} ${y}`, null, i % 2 ? '#2f6a5a' : '#3f8a6c', 4.500); const h = x > 0 ? 1 : -1; S(c, `M${x + q - 3 * h} ${y - 3}Q${x + q + 5 * h} ${y - 5} ${x + q + 7 * h} ${y}Q${x + q + 4 * h} ${y + 4} ${x + q - 3 * h} ${y + 3}Z`, lin(c, x, y - 4, x, y + 4, '#a9e07a', '#2f6a5a')); disc(c, x + q + 2 * h, y - 1.500, 1.100, '#ffef8a'); if (Math.sin(p * 2 + i) > .3) S(c, `M${x + q + 7 * h} ${y}l${3 * h} -2l${1 * h} 3l${3 * h} -1`, null, '#c9f4ff', 1.200); });
      S(c, 'M-10 -20Q0 -25 10 -20L8 -2Q0 5-8 -2Z', lin(c, -9, -22, 9, 2, '#8fc79a', '#3f7f6c', '#173f3a')); S(c, 'M-6 -14L-1 -11M6 -14L1 -11M0 -10L0 -2M-4 -5L4 -5', null, '#173f3a', 1.200); S(c, 'M-6 -23Q-7 -36 1 -36Q9 -35 7 -23Q1 -18-6 -23Z', lin(c, -6, -36, 7, -20, '#a9dcae', '#2f6a5a')); S(c, 'M-7 -29Q-10 -40-3 -39Q0 -45 4 -39Q11 -41 8 -29Q4 -34 0 -33Q-4 -34-7 -29Z', '#ff8a3a'); S(c, 'M1 -28L6 -27', null, '#ffef8a', 1.900); glow(c, 4, -27, 6, '#ffef8acc'); S(c, 'M0 -23Q4 -16 7 -23L5 -14L1 -15Z', '#e2672c');
    },
    wurm(c, p, m) { // 웨어웜: 늑대 갈기를 두른 땅속 벌레. 입이 몸보다 크다
      const w = Math.sin(p) * 1.500; S(c, 'M-30 14Q-10 7 24 13Q10 18-10 17Z', '#4b3220'); for (let i = 6; i >= 0; i--) { const x = -21 + i * 4.700, y = 7 - Math.sin(i * .52 + .15) * 17 + (m ? Math.sin(p + i) * 1.500 : 0), r = 7 + i * .75; orb(c, x, y, r, '#e8b48f', i % 2 ? '#a85a4a' : '#8c4640', '#3a1620'); if (i > 1) S(c, `M${x - 4} ${y - r + 1}L${x - 6} ${y - r - 6}L${x} ${y - r}Z`, '#5a4a52'); }
      S(c, `M-2 ${-20 + w}L-7 -30L1 -25L2 -36L8 -26L15 -35L15 -24L22 -29L20 -17Q10 -8 0 -12Z`, lin(c, 0, -34, 10, -10, '#a493a0', '#4a3c46')); S(c, `M4 ${-20 + w}Q14 ${-27 + w} 30 ${-20 + w}L24 ${-13 + w}L6 ${-11 + w}Z`, lin(c, 5, -26, 28, -12, '#d99a86', '#8c4640', '#4a1f26')); S(c, `M5 ${-9 + w}Q16 ${9 - w} 28 ${2 - w}L23 ${-7}L8 ${-12 + w}Z`, lin(c, 6, -8, 24, 6, '#b5695a', '#4a1f26')); S(c, `M8 ${-12 + w}L26 ${-15 + w}L25 ${-3 - w}L12 ${-3}Z`, '#1d070d'); glow(c, 18, -8, 9, '#c8ff5a88');
      for (let i = 0; i < 5; i++) { S(c, `M${10 + i * 3.800} ${-14 + w - i * .5}l1.700 6l2 -6.300Z`, '#fff6dc'); S(c, `M${10 + i * 3.400} ${-2 - w * .5 + i * .3}l1.700 -5l1.900 5Z`, '#fff6dc'); } eye(c, 13, -20 + w, 2, '#ffcf4a'); glow(c, 13, -20 + w, 6, '#ffb03acc'); for (const [x, y] of [[-26, 10], [-18, 15], [6, 15], [20, 12]]) disc(c, x, y, 2.300, '#6b4a30');
    },
  });

  // ── 건물 ──
  const hexes = (c, x, y, n, r, p) => { for (let j = 0; j < n; j++) for (let i = 0; i < n + 1 - (j % 2); i++) { const cx = x + i * r * 1.8 + (j % 2) * r * .9, cy = y + j * r * 1.55, lit = Math.sin(p + i * 2 + j * 3) > .3; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(cx + Math.cos(k * TAU / 6 + TAU / 12) * r * .9, cy + Math.sin(k * TAU / 6 + TAU / 12) * r * .9); c.closePath(); c.fillStyle = lit ? '#ffcf5c' : '#5b3212'; c.fill(); c.strokeStyle = '#f0c987'; c.lineWidth = 1.200; c.stroke(); } };
  const spire = (c, x, w, h, p) => { S(c, `M${x - w} 32Q${x - w * .7} ${32 - h * .6} ${x - w * .15} ${32 - h}Q${x + w * .6} ${32 - h * .7} ${x + w} 32Z`, lin(c, x - w, 0, x + w, 10, '#e0a868', '#a5683a', '#4b2817')); for (let i = 1; i < 5; i++) S(c, `M${x - w * (1 - i * .17)} ${32 - h * i * .18}q${w * .8} 5 ${w * (1.7 - i * .3)} 0`, null, '#5e331d88', 1.300); for (const [a, b, r] of [[-.2, .25, .16], [.25, .45, .13], [-.1, .65, .1]]) { disc(c, x + a * w, 32 - h * b, w * r * 1.3, '#2a120b', w * r * 1.7); disc(c, x + a * w, 32 - h * b + 1, w * r * .7, `rgba(190,255,90,${.55 + .35 * Math.sin(p + b * 9)})`, w * r); } };
  const B = {
    brood: {
      mound(c, p) { S(c, 'M-56 34Q-40 10-22 4Q-6 -20 12 -14Q30 -8 40 10Q54 20 56 34Q0 50-56 34Z', lin(c, -40, -14, 40, 40, '#b98a5c', '#75492b', '#2f1a10')); S(c, 'M-34 24L-18 12L-8 20L4 -6L14 12L28 8L38 26M-8 20L-4 36M14 12L18 34', null, '#1c0c08', 3); S(c, 'M-34 24L-18 12L-8 20L4 -6L14 12L28 8L38 26', null, '#c8ff5a', 1.300); glow(c, 4, 10, 30 + Math.sin(p) * 6, '#c8ff5a88'); const h = Math.sin(p) * 3; S(c, `M-4 6L-8 ${-22 - h}M-8 ${-22 - h}L-15 ${-32 - h}M-8 ${-22 - h}L-8 ${-36 - h}M-8 ${-22 - h}L0 ${-32 - h}`, null, '#8d7a5e', 6); for (const [x, y, r] of [[-40, 30, 6], [30, 30, 7], [-16, 34, 5], [44, 28, 4]]) orb(c, x, y, r, '#c9a27a', '#7a5030', '#35200f'); },
      core(c, p) { S(c, 'M-52 32Q-30 20 0 24Q34 18 52 32Q20 44-52 32Z', '#5a3520'); spire(c, -29, 17, 42, p + 1); spire(c, 30, 16, 36, p + 2); spire(c, 0, 28, 86, p); S(c, 'M-24 36Q-12 18 0 36Z', '#1c0c08'); S(c, 'M-20 35Q-12 25-4 35Z', '#c8ff5a'); glow(c, -12, 31, 14, '#c8ff5a99'); for (const [x, r] of [[14, 6], [24, 5], [33, 4]]) { orb(c, x, 34, r, '#fffbe0', '#e6d79a', '#8f7a3e', r * 1.200); disc(c, x, 35, r * .4, '#9acb3c'); } },
      home(c, p) { S(c, 'M-40 33Q-36 2 0 -4Q36 0 40 33Q0 42-40 33Z', lin(c, -30, 0, 30, 36, '#c48a4f', '#7b4a2a', '#3b2013')); for (const [x, y, r] of [[-17, 20, 11], [16, 21, 11], [0, 10, 13], [0, 28, 9]]) { orb(c, x, y, r, '#fffef0', '#dfe8a0', '#6f8a35', r * 1.250); disc(c, x + 1, y + 1, r * .4 + Math.sin(p + x) * .8, '#d9422f'); } S(c, 'M-40 8Q-22 -22 6 -20Q-6 -10-18 6ZM42 10Q34 -16 8 -22Q14 -8 26 6Z', lin(c, -30, -20, 30, 8, '#c3e86a', '#5f9a35')); S(c, 'M-38 7Q-20 -10 5 -19M41 9Q30 -10 9 -21', null, '#3d6b26', 1.300); },
      forge(c, p) { S(c, 'M-42 30Q-46 -10-14 -30Q22 -40 40 -6Q48 20 34 34Q-4 42-42 30Z', lin(c, -34, -30, 34, 34, '#f0c987', '#b8793b', '#5d3217')); for (let i = 0; i < 4; i++) S(c, `M${-41 + i * 3} ${20 - i * 13}Q0 ${30 - i * 15} ${43 - i * 4} ${16 - i * 12}`, null, '#7d471f77', 2); hexes(c, -22, -12, 4, 7, p); S(c, 'M4 36Q14 14 26 35Z', '#1c0c08'); },
      lab(c, p) { S(c, 'M-4 36Q-8 14 0 -8', null, '#4f7a2c', 8); S(c, 'M0 34Q-34 34-44 14Q-18 10 0 34ZM0 34Q34 34 44 12Q18 10 0 34Z', lin(c, 0, 10, 0, 36, '#a6d957', '#3f6e2a')); for (let i = 0; i < 6; i++) { c.save(); c.translate(0, -12); c.rotate(-1.900 + i * .76); S(c, 'M-9 0Q-14 -24 0 -34Q14 -24 9 0Z', lin(c, 0, -34, 0, 0, '#ffd3e4', '#ec6f9c', '#8f2f63')); c.restore(); } S(c, 'M-11 -8Q-14 -32 0 -38Q14 -32 11 -8Q0 4-11 -8Z', lin(c, -10, -34, 10, 0, '#f9ffc9', '#a9d84a', '#4c7422')); S(c, 'M-11 -16Q0 -10 11 -16M-12 -24Q0 -18 12 -24', null, '#3d6b26', 1.300); glow(c, 0, -18, 20 + Math.sin(p) * 3, '#e6ff8a99'); },
      tower(c, p) { S(c, 'M-24 34Q-20 22-6 26Q-16 -2 2 -20Q14 -34 26 -26Q12 -24 9 -8Q4 14 12 28Q24 24 28 34Q0 42-24 34Z', lin(c, -14, -30, 16, 34, '#b5e05c', '#5f9235', '#264519')); for (const [x, y, d] of [[-8, 10, -13], [-6, -2, -13], [9, 6, 13], [12, -8, 12], [-1, -18, -12]]) S(c, `M${x} ${y - 3}L${x + d} ${y - 8}L${x} ${y + 3}Z`, '#f8efc4', '#8f7a3e', .7); S(c, 'M18 -38Q42 -36 38 -20Q28 -10 16 -22Z', lin(c, 18, -36, 34, -14, '#ff9bb8', '#b0355f')); disc(c, 33, -24, 5, '#3a0d1c'); glow(c, 33, -24, 9 + Math.sin(p) * 2, '#d8ff4acc'); },
    },
    on: {
      core(c, p) { S(c, 'M-50 30L-34 20L34 20L50 30L34 40L-34 40Z', lin(c, 0, 20, 0, 40, '#cfd3ea', '#5d628f')); for (const s of [-1, 1]) { c.save(); c.scale(s, 1); S(c, 'M22 30L22 -26Q36 -30 44 -14L44 28Z', lin(c, 22, 0, 44, 0, '#fff', '#a5a9cf', '#5d628f')); for (let i = 0; i < 5; i++) { c.fillStyle = Math.sin(p + i + s) > 0 ? '#8fe9ff' : '#3a3f86'; c.fillRect(27, -14 + i * 8, 11, 2.500); } c.restore(); } c.beginPath(); c.roundRect(-25, -50, 50, 44, 10); c.fillStyle = lin(c, -25, -50, 25, -6, '#fff', '#d9dcf0', '#8086b5'); c.fill(); face(c, -20, -45, 40, 33, p); S(c, 'M-9 -18Q0 -13 9 -18', null, '#8fe9ff', 1.800); S(c, 'M-15 -6L15 -6L20 30L-20 30Z', lin(c, 0, -6, 0, 30, '#6a70ad', '#2c3069')); orb(c, 0, 13, 9, '#f2fdff', '#7f9bff', '#252c7d'); glow(c, 0, 13, 22 + Math.sin(p) * 3, '#8f9bffbb'); S(c, 'M0 -50L0 -58', null, '#777cb8', 2); disc(c, 0, -58, 3, '#ff9bd2'); },
      home(c, p) { S(c, 'M-34 30L0 18L34 30L0 42Z', '#4a4f8c'); for (const [x, y, h] of [[-18, 26, 34], [18, 26, 34], [0, 34, 50]]) { c.beginPath(); c.roundRect(x - 13, y - h, 26, h, 6); c.fillStyle = lin(c, x - 13, 0, x + 13, 0, '#fff', '#cdd1e8', '#7378a5'); c.fill(); c.beginPath(); c.roundRect(x - 5, y - h - 5, 10, 6, 2); c.fillStyle = '#5a5fa8'; c.fill(); for (let i = 0; i < 4; i++) { c.fillStyle = (p / TAU * 5 | 0) > i ? '#8fe9ff' : '#343a80'; c.fillRect(x - 8, y - 9 - i * h * .19, 16, h * .12); } } },
      forge(c, p) { S(c, 'M-44 28L0 16L44 28L0 42Z', lin(c, 0, 16, 0, 42, '#b9bee0', '#565b8c')); S(c, 'M-40 28L-40 -30L-30 -36L30 -36L40 -30L40 28L30 28L30 -25L-30 -25L-30 28Z', lin(c, -40, -36, 40, 28, '#fff', '#c3c7e2', '#6d729f')); const x = Math.sin(p) * 18; S(c, `M-30 -16L30 -16`, null, '#5a5fa8', 3); S(c, `M${x - 7} -21L${x + 7} -21L${x + 7} -10L${x} -2L${x - 7} -10Z`, '#6f7dff'); glow(c, x, 0, 9, '#8fe9ffee'); IV(c, -9, 6, 18, 20, 4); face(c, -6, 9, 13, 9, p); c.globalAlpha = .5; S(c, 'M-12 4L12 4', null, '#8fe9ff', 2); c.globalAlpha = 1; },
      lab(c, p) { S(c, 'M-40 32Q0 20 40 32Q0 46-40 32Z', '#5d628f'); S(c, 'M-36 30Q-40 -40 0 -44Q40 -40 36 30Q0 40-36 30Z', '#cfd8ff33', '#eef0ff', 1.600); const N = [[-20, 18], [0, 22], [20, 18], [-23, -4], [-7, 0], [9, -2], [24, -6], [-11, -23], [12, -24], [0, -35]], L = [[0, 3], [0, 4], [1, 4], [1, 5], [2, 5], [2, 6], [3, 7], [4, 7], [4, 8], [5, 8], [6, 8], [7, 9], [8, 9]]; for (const [a, b] of L) S(c, `M${N[a]}L${N[b]}`, null, '#8f9bff', 1.300); N.forEach(([x, y], i) => { orb(c, x, y, 4.500, '#fff', i % 3 ? '#8fb4ff' : '#ff9bd2', '#3a3f86'); if (Math.sin(p + i * 1.300) > .2) glow(c, x, y, 9, '#c9d4ffcc'); }); S(c, 'M-28 -18Q-22 -36-8 -39', null, '#ffffffcc', 2.500); },
      tower(c, p) { S(c, 'M-22 36L0 28L22 36L0 42Z', '#565b8c'); S(c, 'M-9 34L-5 -10L5 -10L9 34Z', lin(c, -9, 0, 9, 0, '#fff', '#a9aed2', '#5d628f')); S(c, 'M-7 16L7 16M-6 4L6 4', null, '#6f7dff', 2); orb(c, 0, -24, 18, '#fff', '#d3d6ec', '#6d729f'); const x = Math.sin(p) * 5; disc(c, x, -24, 10.500, '#15173f'); disc(c, x, -24, 6, '#8fe9ff'); disc(c, x, -24, 2.800, '#15173f'); glow(c, x, -24, 17, '#8fe9ff88'); S(c, 'M-18 -30L-28 -36M18 -30L28 -36', null, '#777cb8', 2.500); },
    },
    dawn: {
      core(c, p) { S(c, 'M-54 32L0 18L54 32L0 46Z', '#3a4c55'); S(c, 'M-46 30L-46 -4L-12 -14L-12 38Z', lin(c, -46, 0, -12, 0, '#f3efe2', '#c4c5b9')); S(c, 'M12 38L12 -20L46 -8L46 30Z', lin(c, 12, 0, 46, 0, '#d5d3c5', '#8c9692')); S(c, 'M-20 40L-20 -44L0 -52L20 -44L20 40L0 44Z', lin(c, -20, 0, 20, 0, '#fffaf0', '#e5dfcf', '#99a09b')); for (let i = 0; i < 5; i++) for (const x of [-15, -5, 5]) { c.fillStyle = Math.sin(i * 5 + x * 3 + (p > 3 && i === 2 ? 2 : 0)) > -.3 ? '#ffd27a' : '#35505e'; c.fillRect(x, -36 + i * 12, 8, 6.500); } for (let i = 0; i < 2; i++) for (const x of [-41, -31, -22]) { c.fillStyle = (i + x) % 2 ? '#ffd27a' : '#35505e'; c.fillRect(x, 3 + i * 11, 6, 6); } for (let i = 0; i < 2; i++) for (const x of [23, 32, 40]) { c.fillStyle = (i + x) % 3 ? '#35505e' : '#ffd27a'; c.fillRect(x, 2 + i * 11, 5, 6); } S(c, 'M-7 42L-7 28L7 28L7 42Z', '#ffa24d'); S(c, 'M-22 -44L0 -54L22 -44L0 -38Z', '#e2672c'); c.save(); c.translate(6, -54); c.rotate(Math.sin(p) * .3 - .5); S(c, 'M-10 -2Q0 8 10 -2Z', '#fff', '#6b7f8a', 1); S(c, 'M0 0L0 -6', null, '#e2672c', 1.600); c.restore(); },
      home(c, p) { S(c, 'M-42 32L0 22L42 32L0 43Z', '#3a4c55'); S(c, 'M-36 32L-36 2L36 2L36 32L0 40Z', lin(c, -36, 0, 36, 0, '#7fb0bd', '#3f6f83', '#274b5a')); for (let x = -30; x < 34; x += 7) S(c, `M${x} 4L${x} 32`, null, '#1f3f4c66', 1.200); S(c, 'M-40 3L-28 -16L28 -16L40 3Z', lin(c, 0, -16, 0, 3, '#ffbf75', '#c65a28')); S(c, 'M-26 24L-26 10L-6 10L-6 24Z', '#ffe2a0'); S(c, 'M-16 10L-16 24', null, '#7a4a2c', 1.200); S(c, 'M8 36L8 10L24 10L24 34Z', '#7a4a2c'); disc(c, 20, 23, 1.300, '#ffd27a'); S(c, 'M16 -16L16 -26L23 -26L23 -16Z', '#8c9692'); for (let i = 0; i < 3; i++) { const q = (p / TAU + i / 3) % 1; c.globalAlpha = (1 - q) * .5; disc(c, 20 + Math.sin(q * 6) * 4, -28 - q * 22, 3 + q * 5, '#fff'); } c.globalAlpha = 1; },
      forge(c, p) { S(c, 'M-46 32L0 20L46 32L0 45Z', '#3a4c55'); S(c, 'M-42 32L-42 -10L0 -34L42 -10L42 32L0 42Z', lin(c, -42, -20, 42, 32, '#fff5e0', '#d9cfb9', '#8c8b7e')); S(c, 'M-47 -8L0 -38L47 -8L42 -2L0 -28L-42 -2Z', '#e2672c'); S(c, 'M-28 36L-28 0L28 0L28 36L0 41Z', '#1b2830'); S(c, 'M-28 0L28 0L28 11L-28 11Z', lin(c, 0, 0, 0, 11, '#8fa3ad', '#51636e')); S(c, 'M-28 4L28 4M-28 7.500L28 7.500', null, '#33424b', 1); S(c, 'M-12 38L-12 20L12 20L12 38Z', '#ffa24d'); S(c, 'M-7 20L-7 14L7 14L7 20', null, '#ffb35c', 2.500); if (Math.sin(p * 3) > 0) { glow(c, 14, 24, 13, '#bfefffee'); for (let i = 0; i < 5; i++) S(c, `M14 24l${Math.cos(p * 5 + i * 1.300) * 11} ${Math.sin(p * 5 + i * 1.300) * 8}`, null, '#fff3b0', 1); } S(c, 'M-6 -16L0 -23L6 -16L4 -16L4 -8L-4 -8L-4 -16Z', '#3f6f83'); },
      lab(c, p) { S(c, 'M-44 32L0 20L44 32L0 45Z', '#3a4c55'); S(c, 'M-40 32L-40 -20L40 -20L40 32L0 42Z', lin(c, -40, 0, 40, 0, '#dfe6e4', '#8fa0a4')); S(c, 'M-34 32L-34 -12L34 -12L34 32L0 39Z', '#111a20'); for (const x of [-31, -10, 11]) rack(c, x, -9, 19, 42, p + x, 7); S(c, 'M-44 -18L-34 -34L34 -34L44 -18Z', lin(c, 0, -34, 0, -18, '#ffbf75', '#c65a28')); for (const x of [-18, 0, 18]) { disc(c, x, -27, 6.500, '#33424b', 4.500); c.save(); c.translate(x, -27); c.scale(1, .7); c.rotate(p); S(c, 'M-5 0L5 0M0 -5L0 5', null, '#c4cfd2', 1.700); c.restore(); } S(c, 'M-34 34Q-20 46 0 40Q18 48 34 34', null, '#ffa24d', 1.700); },
      tower(c, p) { S(c, 'M-24 36L0 28L24 36L0 43Z', '#3a4c55'); S(c, 'M-15 36L-2 -26M15 36L2 -26M-12 22L12 22M-9 8L9 8M-6 -6L6 -6M-12 22L9 8M12 22L-9 8M-9 8L6 -6M9 8L-6 -6', null, '#c4cfd2', 2.300); S(c, 'M-13 38L-13 24L3 24L3 38Z', '#e2672c'); disc(c, -8, 30, 1.600, '#7dffb0'); S(c, 'M-18 -32Q0 -14 18 -32L13 -36L-13 -36Z', lin(c, -18, 0, 18, 0, '#fff', '#8fa3ad')); S(c, 'M0 -30L0 -46', null, '#ffa24d', 2.200); disc(c, 0, -47, 3, '#ff5b3d'); for (let i = 0; i < 3; i++) { const q = (p / TAU + i / 3) % 1; c.globalAlpha = 1 - q; S(c, `M${-8 - q * 20} ${-46 - q * 4}A${8 + q * 20} ${7 + q * 12} 0 0 1 ${8 + q * 20} ${-46 - q * 4}`, null, '#ffd27a', 1.700); } c.globalAlpha = 1; },
    },
  };
  // 한 번 그린 자세는 저장해 두고 다시 쓴다. 부대가 많아도 느려지지 않는다
  // ── 칩 전쟁: 계약 유닛과 그록. 실제 회사의 로고는 쓰지 않는다 ──
  const legs = (c, p, m, xs, col) => xs.forEach((x, i) => { const s = Math.sin(p + i * 2.1) * 3 * m; S(c, `M${x} 4L${x + s - 2} 8L${x + s} 13`, null, col, 3); });
  const corp = {
    nv(c, p, m) { // 냉각팬 셋과 병렬 포신 다섯
      S(c, 'M-21 3L19 3L22 8L17 13L-18 13L-23 8Z', lin(c, 0, 3, 0, 13, '#4a5648', '#1b221b')); for (const x of [-15, -5, 5, 14]) { orb(c, x, 8.5, 4, '#9aa892', '#3b463a', '#141914'); c.save(); c.translate(x, 8.5); c.rotate(m * p); S(c, 'M-2.500 0L2.500 0', null, '#9be15d', 1); c.restore(); }
      S(c, 'M-20 3L-17 -9L10 -9L16 3Z', lin(c, -18, -9, 14, 4, '#d6e6c8', '#6c8a5b', '#2c3b27')); for (const x of [-11, 0]) { disc(c, x, -3, 5, '#182016'); c.save(); c.translate(x, -3); c.rotate(p); for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); S(c, 'M0 0Q3 -1 4 -4Q1 -4 0 0Z', '#9be15d'); } c.restore(); disc(c, x, -3, 1.300, '#eaffd8'); }
      S(c, 'M-12 -9L-9 -18L5 -18L9 -9Z', lin(c, 0, -18, 0, -9, '#eef7e6', '#5f7a52')); for (let i = 0; i < 5; i++) { S(c, `M5 ${-17 + i * 2.1}L25 ${-22 + i * 4.300}`, null, i % 2 ? '#3f523a' : '#9fb794', 1.900); if (Math.sin(p + i * 1.300) > 0) glow(c, 25, -22 + i * 4.300, 4, '#b7ff6acc'); }
    },
    ss(c, p, m) { // 층층이 쌓은 갑옷과 넓은 방패
      legs(c, p, m, [-5, 5], '#33507f'); for (let i = 0; i < 5; i++) S(c, `M${-12 + i} ${3 - i * 4.500}L${11 - i} ${3 - i * 4.500}L${13 - i} ${-.500 - i * 4.500}L${-14 + i} ${-.500 - i * 4.500}Z`, lin(c, -12, 0, 12, 0, '#eaf2ff', i % 2 ? '#7f9fd6' : '#5b7fc0', '#243c68')); glow(c, 0, -8, 9 + Math.sin(p) * 1.500, '#8fc0ffaa');
      c.beginPath(); c.roundRect(-6, -29, 12, 10, 3); c.fillStyle = lin(c, -6, -29, 6, -19, '#fff', '#7f9fd6'); c.fill(); S(c, 'M-2 -25L5 -25', null, '#0e2348', 3); S(c, 'M0 -25L4 -25', null, '#9fe0ff', 1.500);
      S(c, 'M-11 -14L-18 -4L-15 4', null, '#5b7fc0', 4.500); S(c, 'M10 -20Q20 -22 23 -16L22 6Q18 13 13 14Q9 8 9 -2Z', lin(c, 9, -20, 23, 12, '#ffffff', '#86aee8', '#2a4a86')); S(c, 'M12 -13L20 -14M11.500 -6L20.500 -7M12 1L20 0', null, '#24406f', 1.200); disc(c, 16, -10, 1.800, '#9fe0ff');
    },
    hx(c, p, m) { // 메모리를 등대처럼 쌓아 올린 걷는 탑
      legs(c, p, m, [-9, 0, 9], '#6b3a24'); S(c, 'M-15 6L14 6L11 -1L-12 -1Z', lin(c, 0, -1, 0, 6, '#ffd0a8', '#a4532e')); for (let i = 0; i < 7; i++) { const w = 10 - i * .4, y = -3 - i * 3.200; c.fillStyle = lin(c, -w, 0, w, 0, '#ffe9d6', i % 2 ? '#ff9d6b' : '#e2703c', '#6b2d18'); c.fillRect(-w, y, w * 2, 2.400); if (Math.sin(p * 2 - i * .8) > .2) { c.fillStyle = '#fff6d0'; c.fillRect(-w + 2, y + .700, w * 2 - 4, .9); } }
      S(c, 'M-6 -3L-6 -24M0 -3L0 -24M6 -3L6 -24', null, '#ffcf7a', .8); orb(c, 0, -28, 4.500, '#fffbe0', '#ffc46a', '#b4531f'); glow(c, 0, -28, 11 + Math.sin(p) * 3, '#ffc46acc'); S(c, `M0 -28m${-12 - Math.sin(p) * 2} 0a12 4 0 0 1 ${24 + Math.sin(p) * 4} 0`, null, '#ffe0a8aa', 1);
    },
    as(c, p, m) { // 거울 여섯 장을 거친 극자외선 한 줄기
      legs(c, p, m, [-14, -4, 7, 15], '#4a4260'); S(c, 'M-20 5L-20 -14L-15 -18L12 -18L17 -13L17 5Z', lin(c, -20, -18, 16, 6, '#ffffff', '#c9c4dc', '#5c5478')); S(c, 'M-16 1L-16 -12L8 -12L8 1Z', '#171226'); S(c, 'M-14 -1L-9 -10L-4 -1L1 -10L6 -2L17 -7', null, '#c79bff', 1.500); for (const [x, y] of [[-14, -1], [-9, -10], [-4, -1], [1, -10], [6, -2]]) { glow(c, x, y, 4, '#d9b8ffcc'); disc(c, x, y, 1.400, '#fff'); }
      S(c, 'M17 -13L27 -10L27 -4L17 -1Z', lin(c, 17, -13, 27, -2, '#e9e4f7', '#6b6288')); disc(c, 27, -7, 2.600, '#2a1f47', 4); glow(c, 28, -7, 6 + Math.sin(p) * 2, '#c79bffee'); c.save(); c.translate(-7, -22); c.scale(1, .45); orb(c, 0, 0, 10, '#ffd6f2', '#a78be8', '#3d2f6e'); c.rotate(p); S(c, 'M-8 0L8 0M0 -8L0 8M-6 -6L6 6M6 -6L-6 6', null, '#ffffff88', .9); c.restore();
    },
    grok(c, p, m) { // 검은 껍질이 갈라져 빛이 새는 네 팔의 괴물
      glow(c, 0, -6, 30, '#ff3f9266'); for (const [x, d] of [[-7, 3], [8, 0]]) { const s = Math.sin(p + d) * 3.500 * m; S(c, `M${x} 2L${x + s - 3} 8L${x + s} 14`, null, '#1c1630', 6.500); S(c, `M${x + s - 4} 14L${x + s + 6} 14`, null, '#d8d2ee', 2); }
      const w = Math.sin(p) * 2; S(c, `M-10 -14Q-26 -18 ${-26} ${-4 + w}L-30 4M-26 ${-4 + w}L-23 5`, null, '#2c2348', 5); S(c, 'M-30 4L-31 10M-23 5L-22 11M-27 4L-26 11', null, '#efeaff', 1.600);
      S(c, 'M-15 -17Q-3 -27 13 -18Q18 -8 9 4L-9 5Q-19 -6-15 -17Z', lin(c, -14, -22, 12, 5, '#6d5f98', '#2a2146', '#0c0818')); S(c, 'M-9 -18L-3 -11L-7 -5L1 1M-3 -11L5 -9L9 -15M5 -9L4 -2', null, '#ff5fa2', 1.900); glow(c, 0, -9, 10 + Math.sin(p * 2) * 2, '#ff8ac2cc');
      for (let i = 0; i < 4; i++) S(c, `M${-14 + i * 4} ${-19 - i * 1.400}L${-20 + i * 4} ${-28 - i * 1.200}L${-9 + i * 4} ${-21 - i}Z`, lin(c, 0, -29, 0, -18, '#f4efff', '#4a3d70'));
      S(c, 'M5 -21Q9 -31 19 -27Q25 -22 21 -15L9 -13Q4 -16 5 -21Z', lin(c, 6, -28, 21, -13, '#8576b4', '#2a2146', '#0c0818')); S(c, 'M9 -27Q8 -35 15 -36Q12 -32 15 -28ZM16 -28Q19 -35 25 -34Q21 -31 21 -26Z', '#f4efff'); S(c, 'M12 -23L20 -21.500L13 -20Z', '#ff8ac2'); glow(c, 17, -21.500, 5, '#ff5fa2ee'); S(c, 'M10 -16L21 -17L20 -14L18 -16L16 -13L14 -15.500L12 -13Z', '#fff');
      S(c, `M12 -13Q25 -14 25 ${-3 - w}L21 5M25 ${-3 - w}L29 4`, null, '#41346b', 5.500); S(c, 'M21 5L19 11M29 4L31 10M25 4L25 12', null, '#fff', 1.900); S(c, `M9 -4Q17 -2 17 ${4 + w}`, null, '#2c2348', 3.500);
    },
  };
  // 초미세 팹: 도는 웨이퍼와 노광 불빛
  const fabArt = (c, p) => { S(c, 'M-50 18L0 -4L50 18L0 42Z', lin(c, 0, -4, 0, 42, '#d9e6e8', '#5f7a83')); S(c, 'M-40 16L-40 -10L0 -28L40 -10L40 16L0 34Z', lin(c, -40, 0, 40, 0, '#ffffff', '#c6d6da', '#7a959d')); S(c, 'M-40 -10L0 -28L40 -10L0 8Z', lin(c, 0, -28, 0, 8, '#f7ffff', '#a9c0c6')); S(c, 'M-34 0L-6 13L-6 25L-34 12ZM34 0L6 13L6 25L34 12Z', '#ffd98a'); S(c, 'M-27 3L-27 15M-20 6.500L-20 18.500M-13 10L-13 22M27 3L27 15M20 6.500L20 18.500M13 10L13 22', null, '#7a959d', 1.200);
    c.save(); c.translate(0, -16); c.scale(1, .5); orb(c, 0, 0, 24, '#ffe3f7', '#9fb8ff', '#4d3f8f'); c.rotate(p / 4); for (let i = -16; i <= 16; i += 8) S(c, `M${i} ${-Math.sqrt(484 - i * i)}L${i} ${Math.sqrt(484 - i * i)}M${-Math.sqrt(484 - i * i)} ${i}L${Math.sqrt(484 - i * i)} ${i}`, null, '#ffffff77', .9); c.restore(); S(c, `M0 -50L${Math.sin(p) * 12} -16`, null, '#d9b8ff', 1.800); glow(c, Math.sin(p) * 12, -16, 8, '#e2c8ffee'); S(c, 'M-30 -14L-30 -36L-20 -50L20 -50L30 -36L30 -14', null, '#7a959d', 3); orb(c, 0, -50, 5, '#fff', '#c79bff', '#4d3f8f'); };
  // 발전소와 광산. ±50 상자
  const slab = (c, col) => S(c, 'M-46 22L0 4L46 22L0 42Z', col);
  const siteArt = {
    sun(c, p) { slab(c, '#6f8b5a'); S(c, 'M22 6L22 24', null, '#7a959d', 3); for (const [x, y] of [[-22, 14], [8, 2], [12, 24]]) { S(c, `M${x} ${y}L${x} ${y + 10}`, null, '#5f7a83', 3); S(c, `M${x - 20} ${y + 4}L${x - 10} ${y - 16}L${x + 20} ${y - 12}L${x + 11} ${y + 8}Z`, lin(c, x - 20, y - 16, x + 20, y + 8, '#8fd0ff', '#2c5fae', '#142c5e'), '#e8f3f7', 1.500); S(c, `M${x - 15} ${y - 6}L${x + 15.500} ${y - 2}M${x} ${y - 14.500}L${x - 10} ${y + 5.300}M${x + 10} ${y - 13.300}L${x + 1} ${y + 6.700}`, null, '#cfe6ff88', 1); } const q = Math.sin(p) * .5 + .5; glow(c, -12 + q * 30, -4 - q * 6, 9, '#fff6c8dd'); },
    oil(c, p) { slab(c, '#4b4438'); S(c, 'M-34 26Q-20 18 -2 26Q-14 36-34 26Z', '#15120f'); S(c, 'M-28 25Q-20 22-12 25', null, '#8a7bd488', 1.500); S(c, 'M-4 28L6 -14L16 28M0 12L12 12', null, '#d97a34', 3.500); c.save(); c.translate(6, -14); c.rotate(Math.sin(p) * .22); S(c, 'M-28 -3L24 -3L24 3L-28 3Z', lin(c, 0, -3, 0, 3, '#ffc27a', '#a84c20')); S(c, 'M-28 -9Q-38 0-28 12L-24 10L-24 -8Z', '#e2672c'); orb(c, 21, 6, 8, '#8fa3ad', '#3b4a53', '#141b20'); c.restore(); S(c, `M-26 ${-3 - Math.sin(p) * 6}L-26 25`, null, '#c4cfd2', 1.300); for (const x of [28, 37]) { S(c, `M${x - 5} 14L${x + 5} 14L${x + 5} 27L${x - 5} 27Z`, lin(c, x - 5, 0, x + 5, 0, '#7d8f98', '#33424b')); S(c, `M${x - 5} 18L${x + 5} 18M${x - 5} 23L${x + 5} 23`, null, '#c65a28', 1.200); } },
    nuke(c, p) { slab(c, '#8fa3a0'); for (const [x, y, k] of [[-20, 24, 1], [18, 28, .86]]) { S(c, `M${x - 18 * k} ${y}Q${x - 8 * k} ${y - 28 * k} ${x - 12 * k} ${y - 52 * k}L${x + 12 * k} ${y - 52 * k}Q${x + 8 * k} ${y - 28 * k} ${x + 18 * k} ${y}Q${x} ${y + 7} ${x - 18 * k} ${y}Z`, lin(c, x - 16, 0, x + 16, 0, '#ffffff', '#cfd8d6', '#71858a')); S(c, `M${x - 11 * k} ${y - 44 * k}L${x + 11 * k} ${y - 44 * k}`, null, '#e2672c', 3); c.save(); c.translate(x, y - 52 * k); c.scale(1, .3); disc(c, 0, 0, 12 * k, '#33454b'); c.restore(); for (let i = 0; i < 3; i++) { const q = (p / TAU + i / 3) % 1; c.globalAlpha = (1 - q) * .55; disc(c, x + Math.sin(q * 5 + i) * 4, y - 54 * k - q * 20, 5 + q * 7, '#fff'); } c.globalAlpha = 1; } orb(c, 0, 24, 11, '#f7ffff', '#b5c8cc', '#5f7a83'); disc(c, 0, 25, 5, '#d8ffb0'); glow(c, 0, 25, 13 + Math.sin(p) * 2, '#9dff7acc'); },
    rare(c, p) { slab(c, '#6b5140'); S(c, 'M-42 24Q-34 -10 -8 -14Q22 -18 42 22Q0 40-42 24Z', lin(c, -30, -14, 30, 34, '#a98465', '#6b4a38', '#33211b')); S(c, 'M-12 30Q-10 8 2 8Q14 10 14 30Q2 34-12 30Z', '#160d0c'); S(c, 'M-12 30L-9 11L12 11L14 30', null, '#c9a06b', 2.500); S(c, 'M-4 40L0 30M6 40L4 30', null, '#8fa3ad', 1.500); for (const [x, y, h, col] of [[-28, 14, 20, '#ff9bd2'], [-19, 4, 24, '#7fe0d0'], [22, 6, 26, '#b99cff'], [31, 16, 17, '#ffd27a']]) { S(c, `M${x - 5} ${y}L${x - 3} ${y - h * .7}L${x + 1} ${y - h}L${x + 5} ${y - h * .6}L${x + 5} ${y}Z`, lin(c, x - 5, y - h, x + 5, y, '#fff', col, '#3f2f55')); if (Math.sin(p + x) > .3) glow(c, x, y - h * .7, 8, '#ffffffbb'); } },
    husk(c) { slab(c, '#3a332c'); for (const [x, y, r] of [[-20, 22, 9], [4, 14, 12], [22, 26, 8]]) disc(c, x, y, r, '#17110e', r * 1.300); S(c, 'M-30 24L-24 4L-20 12L-15 -2L-10 20M12 28L16 6L21 14L27 2L30 24', null, '#6b5a4a', 2.500); for (const [x, y] of [[-6, 28], [12, 20], [-26, 30]]) orb(c, x, y, 3.500, '#fffbe0', '#cdbf86', '#6f5f32', 4.500); },
  };
  // 입체가 안 되는 화면에서 쓰는 납작한 공중 유닛과 발사대
  const wingArt = (col, tip) => (c, p) => { const w = Math.sin(p) * 7; S(c, `M4 0L-8 ${-20 - w}L-14 ${-18 - w}L-7 0L-14 ${18 + w}L-8 ${20 + w}Z`, tip); S(c, 'M16 0Q4 -7 -14 0Q4 7 16 0Z', col); disc(c, 9, -2, 1.6, '#fff'); };
  const boxArt = (col, tip) => (c, p) => { for (const [x, y] of [[-15, -14], [15, -14], [-15, 14], [15, 14]]) { S(c, `M0 0L${x} ${y}`, null, '#5a6d78', 3); c.save(); c.translate(x, y); c.rotate(p * 3); S(c, 'M-8 -1L8 -1L8 1L-8 1Z', tip); c.restore(); } S(c, 'M-11 -9L11 -9L11 9L-11 9Z', col); };
  Object.assign(brood, { jet: wingArt('#c98a4c', '#6d4a35'), van: wingArt('#fbf4e2', '#3f4a5c') }); Object.assign(on, { jet: wingArt('#f4f4fb', '#6f7dff'), van: boxArt('#f4f4fb', '#8fe9ff') }); Object.assign(dawn, { jet: boxArt('#ff9c42', '#f4f1e8'), van: boxArt('#d9a869', '#f4f1e8') });
  // 오염을 먹는 것들 (입체를 못 그리는 기기용)
  const caps = (c, x, y, a, l, w, col) => { c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round'; S(c, 'M' + -l + ' 0L' + l + ' 0', null, col, w); S(c, 'M' + -l * .6 + ' ' + -w * .2 + 'L' + l * .4 + ' ' + -w * .2, null, '#ffffff99', w * .25); c.restore(); };
  Object.assign(brood, {
    wx(c, p, m) { for (let i = 0; i < 8; i++) orb(c, -16 + i * 4, 4 - Math.sin(i / 7 * Math.PI) * (5 + m * Math.sin(p) * 2), 6, '#fffbe6', '#ecd3a0', '#a8773f'); S(c, 'M-15 -1Q-5 -18 8 -2Q-4 2-15 -1ZM-6 -9Q-5 -19 0 -10', '#dff6ff88', '#ffffff', 1); orb(c, 17, 4, 5, '#e89a5a', '#a8562a', '#4a2010'); eye(c, 19, 2, 1.6, '#fff3b0'); for (const y of [-4, 0, 4]) S(c, 'M21 6Q26 ' + (6 + y) + ' 30 ' + (5 + y * 1.6), null, '#fff', .8); },
    mw(c, p, m) { for (let i = 0; i < 10; i++) orb(c, -20 + i * 4, 4 + Math.sin(p * m + i * .8) * 1.4, 6.5, '#ffdf9a', i % 2 ? '#f2a93e' : '#a8541c', '#5a2510'); for (const x of [-15, -6, 3]) { c.beginPath(); c.roundRect(x - 4, -9, 8, 9, 2.500); c.fillStyle = '#f7fbfa'; c.fill(); } orb(c, 19, 3, 6, '#a8562a', '#6b2f14', '#2a1008'); eye(c, 21, 1, 1.6, '#ffe58a'); S(c, 'M23 3Q31 0 29 7M23 6Q29 9 26 10', null, '#ffcf7a', 2); for (const x of [8, 12, 16]) leg(c, x, 6, 3, p * m + x, '#6b2f14', 2); },
    sw(c, p) { orb(c, 0, 9, 17, '#ffb9a0', '#d9605c', '#7a2a35', 6); [[-8, 2, .5], [7, 3, -.6], [-3, -4, -.3], [5, -7, 1], [0, -12, 1.5]].forEach(([x, y, a], i) => caps(c, x, y + Math.sin(p + i), a, 4, 6, i % 2 ? '#ff9f8a' : '#ffb9a0')); for (const s of [-1, 1]) S(c, 'M0 -12Q' + s * 16 + ' -20 ' + s * 21 + ' 9M' + s * 6 + ' 2Q' + s * 14 + ' -8 ' + s * 15 + ' 11', null, '#ffe08a', 1); glow(c, 0, -20, 8 + Math.sin(p), '#d8ff5acc'); poly(c, [[0, -26], [4, -20], [0, -15], [-4, -20]], '#d8ff5a'); },
    pt(c, p) { orb(c, -2, 10, 16, '#b8ffe8', '#49b8a0', '#1f5f5a', 5); c.save(); c.rotate(-.6); caps(c, -6, 2, .6, 3, 5, '#8ff0d8'); caps(c, 2, -2, -.5, 3, 5, '#ffd98a'); caps(c, 6, 4, .2, 3, 5, '#8ff0d8'); S(c, 'M-15 -8L10 -8L18 -3.500L22 -3.500L22 4L18 4L10 9L-15 9Z', '#c8f4ff66', '#f4fdff', 1.2); S(c, 'M22 -5L26 -5L26 5.500L22 5.500Z', '#3f8fe0'); glow(c, 28, 0, 7 + Math.sin(p), '#a8ffe6ee'); c.restore(); },
    bm(c, p, m) { for (const [x, d] of [[-10, 0], [-3, 2], [5, 4], [11, 1]]) leg(c, x, 6, x * .5, p * m + d, '#7a5a9a', 3); orb(c, 0, 3, 13, '#a583c4', '#5d4480', '#2c1f42', 8); glow(c, 6, 3, 10 + Math.sin(p), '#ffd24acc'); for (const [x, y, r] of [[-10, -9, 7], [9, -8, 6], [-1, -16, 10]]) { S(c, 'M' + x + ' 2L' + x + ' ' + y, null, '#c9b2dc', 3); S(c, 'M' + (x - r) + ' ' + y + 'Q' + x + ' ' + (y - r * 1.7) + ' ' + (x + r) + ' ' + y + 'Z', lin(c, x, y - r, x, y, '#b695d2', '#5d4480')); } eye(c, 8, 1, 1.8, '#fff6c0'); },
  });
  const HUGE = /^(fg|op|ut|at|golem|enkidu|troll|typhon|wurm)$/, DRAW = { brood, on, dawn }, cache = new Map(), FR = 12;
  function sprite(c, key, half, k, t, rate, fn) {
    const n = Math.floor(((t * rate) % 1 + 1) % 1 * FR), id = key + '|' + k.toFixed(2) + '|' + n; let im = cache.get(id);
    if (!im) { const px = Math.ceil(half * 2 * k * (window.devicePixelRatio || 1)); im = document.createElement('canvas'); im.width = im.height = px; const x = im.getContext('2d'); x.scale(px / half / 2, px / half / 2); x.translate(half, half); fn(x, n / FR * TAU); cache.set(id, im); }
    c.drawImage(im, -half * k, -half * k, half * 2 * k, half * 2 * k);
  }
  // 떠 있는 유닛은 몸만 띄우고 그림자는 땅에 남긴다. 값은 뜬 높이(그림 단위)
  const LIFT = { 'brood.scout': 15, 'brood.c3': 20, 'on.scout': 17, 'on.a1': 9, 'on.c3': 5, 'brood.jet': 15, 'brood.van': 12, 'on.jet': 15, 'on.van': 12, 'dawn.jet': 15, 'dawn.van': 12 };
  const rise = (f, type, form) => LIFT[f + '.' + naming(type, form)] || 0, naming = (type, form) => !form ? type : type === 'c' ? (form === 'A3' ? 'c1' : 'c3') : type + '1';
  function unit(c, f, type, r, face, t, move, form, sky) { // sky: 아래에 땅이 없으면 그림자도 없다
    const big = type === 'c' || type === 'grok' || HUGE.test(type), name = naming(type, form), k = r / (big ? 13 : 10) * 1.25;
    if (Solid.on) { const id = corp[name] ? name : f + '.' + name, up = rise(f, type, form), m = move ? 1 : 0, go = part => Solid.turn(c, id, k * (HUGE.test(type) ? .82 : .92), face, t * (move ? 1.7 : .6), m ? 8 : 5, m, part); c.save(); c.translate(0, 6.5 * k); if (up) { sky || go(1); c.translate(0, -(up + Math.sin(t * 2) * 2) * k); go(2); } else go(3); c.restore(); return; }
    disc(c, 0, r * .8, r * .8, '#0005', r * .3);
    c.save(); if (Math.cos(face) < 0) c.scale(-1, 1);
    sprite(c, f + name + (move ? 'm' : ''), HUGE.test(type) ? 46 : 32, r / (big ? 13 : 10) * 1.25, t, move ? 1.700 : .6, (x, p) => (DRAW[f][name] || corp[name])(x, p, move ? 1 : 0)); c.restore();
  }
  const size = (type, r) => r / (type === 'c' || type === 'grok' || HUGE.test(type) ? 13 : 10) * 1.25, lift = (f, type, form, r) => Solid.on ? rise(f, type, form) * size(type, r) : 0;
  // 가운데에서 머리끝까지의 높이. 체력 막대를 그 위에 놓는다
  function crown(f, type, form, r, isBld) { if (!Solid.on) return r * 1.35; if (isBld) return (Solid.top(f + '.' + (B[f][type] ? type : 'mound')) * .95 - 14) * r / 40; const n = naming(type, form), k = size(type, r); return (Solid.top(corp[n] ? n : f + '.' + n) * (HUGE.test(type) ? .82 : .92) - 6.5 + rise(f, type, form)) * k; }
  // 그림 칸에 통째로 들어가게 그린다. (0,0)이 칸의 가운데, w×h가 칸 크기, r은 넘지 않을 반지름
  function portrait(c, f, type, form, r, w, h, t, face = .5) {
    const n = naming(type, form), isBld = !!B[f][type] || type === 'mound'; if (!Solid.on) return isBld ? bld(c, f, type, r, t) : unit(c, f, type, r, 0, t, 0, form);
    const { r: R, top } = Solid.size(corp[n] && !isBld ? n : f + '.' + (isBld ? type : n)), k = isBld ? .95 / 40 : size(type, 1) * (HUGE.test(type) ? .82 : .92), wing = type === 'jet' || type === 'van', up = isBld || wing ? 0 : rise(f, type, form) && rise(f, type, form) + 9, right = Math.max(R, top * .6 + R * .4), high = top * Solid.H + R * Solid.G * (up ? 2 : 1) + up + (wing ? R * .7 : 0); // 날갯짓하고 흔들릴 자리
    r = Math.min(r, w / ((R + right) * k), h / (high * k)); c.save(); c.translate((R - right) / 2 * k * r, (high / 2 - R * Solid.G) * k * r - (isBld ? 14 / 40 : 6.5 * size(type, 1)) * r); if (wing) c.translate(0, lift(f, type, form, r)); isBld ? bld(c, f, type, r, t) : unit(c, f, type, r, face, t, 0, form, wing); c.restore(); // 공중 유닛은 그림자 없이 크게
  }
  // 지능을 얻은 거대 생물: 등에 돋은 버섯과 머리 위로 오가는 신호
  function wit(c, r, t) {
    glow(c, 0, -r * .9, r * (1.3 + Math.sin(t * 3) * .15), '#c8ff5a55');
    for (const [x, y, s] of [[-.75, -.55, .26], [-.45, -.95, .34], [-.05, -1.15, .24]]) { poly(c, [[(x - .05) * r, y * r], [(x + .05) * r, y * r], [(x + .04) * r, (y + .34) * r], [(x - .04) * r, (y + .34) * r]], '#f2ead0'); c.fillStyle = '#e9ff9a'; c.beginPath(); c.ellipse(x * r, y * r, s * r, s * r * .62, 0, Math.PI, 0); c.fill(); }
    for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * 2.1; disc(c, Math.cos(a) * r * .8, -r * 1.45 + Math.sin(a) * r * .22, 1.9, '#f7ffd6'); }
  }
  const padArt = full => c => { S(c, 'M-46 22L0 4L46 22L0 42Z', '#9fb0b4'); S(c, 'M-24 20L-24 -44L-14 -44L-14 20Z', '#e2672c'); if (full) S(c, 'M-7 22L-7 -30Q0 -50 7 -30L7 22Z', '#dfe7ea'); }; B.dawn.pad = padArt(true); B.dawn.padx = padArt(false);
  const rocket = (c, r, t) => Solid.on ? Solid.stand(c, 'dawn.ship', r / 40, YAW, t * 3, 6, 2) : S(c, 'M-7 22L-7 -30Q0 -50 7 -30L7 22Z', '#dfe7ea');
  const YAW = .62, stand = (c, id, k, dy, phase, frames, yaw = YAW) => { c.save(); c.translate(0, dy); Solid.stand(c, id, k, yaw, phase, frames); c.restore(); };
  function bld(c, f, type, r, t, prog = 1) {
    if (!B[f][type]) type = 'mound'; // 캐는 중인 거대 생물
    const k = r / 40; if (!Solid.on) disc(c, 0, 26 * k, 48 * k, '#0006', 17 * k);
    const go = () => Solid.on ? stand(c, f + '.' + type, k * .95, 14 * k, t * .4, 12) : sprite(c, f + type, 72, k, t, .4, B[f][type]);
    if (prog >= 1) return go();
    c.save(); c.globalAlpha = .3; go(); c.globalAlpha = 1; c.beginPath(); c.rect(-90 * k, (46 - 120 * prog) * k, 220 * k, 160 * k); c.clip(); go(); c.restore();
  }
  const fab = (c, r, t) => { if (Solid.on) return stand(c, 'fab', r / 40, r * .25, t * .25, 16); disc(c, 0, r * .9, r * 1.5, '#0006', r * .6); sprite(c, 'fab', 60, r / 34, t, .25, fabArt); };
  const site = (c, kind, r, t) => { if (Solid.on) return stand(c, kind, r / 38, r * .25, kind === 'husk' ? 0 : t * .3, kind === 'husk' ? 1 : 12); disc(c, 0, r * .8, r * 1.4, '#0005', r * .6); sprite(c, 'site' + kind, 70, r / 30, t, kind === 'husk' ? 0 : .3, siteArt[kind]); };
  return { rocket, portrait, land, crag, cover, lift, crown, mapView, gate, wall, terrain, fab, site, node, unit, wit, bld, disc, glow, poly, TEAM, TAU };
})();
