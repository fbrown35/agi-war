// 지도와 지형. 좌우상하 대칭이라 어느 구석에서 시작해도 같다. 칸 값: 0 땅, 1 바위, 2 늪(느림), 3 물
(function (root) {
  'use strict';
  const TILE = 24, GATE = 48, THICK = 27, WADE = .55; // GATE: 입구 반폭, THICK: 벽 반두께, WADE: 늪에서의 속도
  // 좌표는 화면 한가운데가 0, 가장자리가 1. wall: [종류, x0, y0, x1, y1], gate: [x, y, 벽 방향], blob: [종류, x, y, 반지름(px)], spot: 태양광과 유전 자리, tune: 좁은 지도에서 기우는 종족의 공격력 보정 (trio는 셋이 싸울 때)
  const MAPS = {
    plain: { name: '흩어진 바위', text: '막힌 곳이 없는 들판. 바위와 늪을 피해 여러 길로 싸웁니다.', wall: [], gate: [], blob: [[1, .5, .3, 52], [1, .2, .42, 40], [1, .74, .06, 46], [2, .47, 0, 80]], spot: [.36, .66], tune: { dawn: 1.04 }, trio: {} },
    fort: { name: '네 개의 성', text: '기지마다 입구가 둘. 하나를 막고 하나만 지킬 수 있습니다.', wall: [[1, .5, .2, .5, 1], [1, .5, .2, 1, .2]], gate: [[.5, .62, 'v'], [.78, .2, 'h']], blob: [], spot: [.3, .42], tune: { brood: .95 } },
    river: { name: '두 갈래 강', text: '강은 가운데 얕은 물과 위아래 다리로만 건널 수 있습니다. 다리를 막으면 가운데에서 싸우게 됩니다.', wall: [[3, 0, .36, 0, 1], [1, .5, 0, 1, 0]], gate: [[0, .64, 'v'], [.76, 0, 'h']], blob: [[2, 0, .3, 64]], spot: [.45, .42] },
    canyon: { name: '엇갈린 협곡', text: '넓은 길 하나와 좁은 샛길 둘. 샛길로 돌아가 기지를 공격할 수 있습니다.', wall: [[1, .36, .4, .36, 1], [1, .62, .24, 1, .24]], gate: [[.36, .72, 'v'], [.82, .24, 'h']], blob: [[1, .62, .24, 40], [1, .36, .4, 36]], spot: [.5, .16] },
    pass: { name: '외길 요새', text: '기지로 들어가는 길은 하나뿐이고 그 앞은 늪입니다. 하늘과 땅속으로는 넘을 수 있습니다.', wall: [[1, .5, 0, .5, 1], [1, .5, 0, 1, 0], [1, .5, .1, 1, .1]], gate: [[.5, .6, 'v']], blob: [[2, .37, .6, 84]], spot: [.27, .3], tune: { brood: .95 }, trio: { brood: .93, on: 1.1 } },
  };
  // 지형 만들기. rock은 걸어서 못 가는 칸, free는 칸마다 가장 가까운 땅
  function land(key, w, h) {
    const m = MAPS[key], cols = Math.round(w / TILE / 2) * 2, rows = Math.round(h / TILE / 2) * 2, tx = w / cols, ty = h / rows, A = w / 2, B = h / 2, n = cols * rows, cells = new Uint8Array(n), gates = [];
    const mid = i => ({ x: (i % cols + .5) * tx, y: ((i / cols | 0) + .5) * ty });
    for (let i = 0; i < n; i++) {
      const p = mid(i), X = Math.abs(p.x - A), Y = Math.abs(p.y - B);
      for (const [t, x, y, r] of m.blob) if (Math.hypot(X - x * A, Y - y * B) < r) cells[i] = t;
      for (const [t, x0, y0, x1, y1] of m.wall) if (X > x0 * A - THICK && X < x1 * A + THICK && Y > y0 * B - THICK && Y < y1 * B + THICK) cells[i] = t;
    }
    for (const [x, y, dir] of m.gate) for (const sx of x ? [1, -1] : [1]) for (const sy of y ? [1, -1] : [1]) {
      const g = { x: A + sx * x * A, y: B + sy * y * B, dir, cells: [] }, [gx, gy] = dir === 'v' ? [THICK, GATE] : [GATE, THICK], kind = m.wall.find(v => v[0] === 3) && dir === 'v' ? 3 : 1;
      for (let i = 0; i < n; i++) { const p = mid(i); if (Math.abs(p.x - g.x) < gx && Math.abs(p.y - g.y) < gy) { if (cells[i]) g.cells.push(i); cells[i] = 0; } }
      g.over = kind; gates.push(g);
    }
    const rock = Uint8Array.from(cells, v => v === 1 || v === 3 ? 1 : 0), free = new Int32Array(n).fill(-1), q = [];
    for (let i = 0; i < n; i++) if (!rock[i]) { free[i] = i; q.push(i); }
    for (let k = 0; k < q.length; k++) { const i = q[k], x = i % cols; for (const j of [x && i - 1, x < cols - 1 && i + 1, i - cols, i + cols]) if (j !== false && j >= 0 && j < n && free[j] < 0) { free[j] = free[i]; q.push(j); } }
    const at = (x, y) => Math.max(0, Math.min(rows - 1, y / ty | 0)) * cols + Math.max(0, Math.min(cols - 1, x / tx | 0));
    return { key, w, h, cols, rows, tx, ty, cells, gates, rock, free, mid, at, tune: m.tune || {}, trio: m.trio || m.tune || {}, spot: { x: m.spot[0] * A, y: m.spot[1] * B } };
  }
  const NEXT = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]];
  // 목표 칸까지 가는 길. 칸마다 다음에 밟을 칸을 적는다. toll: 적의 장벽(부수고 간다)이나 건물이 막은 칸에 더 얹는 거리
  function field(L, to, toll) {
    const { cols, rows, cells, rock } = L, n = cols * rows, far = new Int32Array(n).fill(1e9), next = new Int32Array(n).fill(-1), pile = [[to]]; far[to] = 0; next[to] = to;
    for (let d = 0; d < pile.length; d++) for (const i of pile[d] || []) {
      if (far[i] !== d) continue; const x = i % cols, y = i / cols | 0, k = cells[i] === 2 ? 2 : 1, wall = toll(i);
      for (const [dx, dy, c] of NEXT) {
        const u = x + dx, v = y + dy, j = v * cols + u; if (u < 0 || v < 0 || u >= cols || v >= rows || rock[j] || (c === 3 && (rock[y * cols + u] || rock[v * cols + x]))) continue;
        const e = d + c * k + wall; if (e < far[j]) { far[j] = e; next[j] = i; (pile[e] ||= []).push(j); }
      }
    }
    return next;
  }
  const api = { TILE, GATE, WADE, MAPS, land, field };
  if (typeof module !== 'undefined') module.exports = api; else root.Land = api;
})(typeof window !== 'undefined' ? window : globalThis);
