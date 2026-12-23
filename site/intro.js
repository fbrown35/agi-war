// 인트로 영상. 녹화 파일 없이 게임의 그림(art.js)을 시간표대로 그린다. 좌표는 가운데가 0,0인 1600×900 무대.
const Film = (() => {
  const CUT = [0, 9, 20, 31, 43, 55, 73, 81], END = 81, INK = '#0e2c33', CREAM = '#fff6e0', SCORE = '../game/music/'; // 장면이 시작하는 초
  const SAY = [ // 시작, 끝, 자막
    [1, 4.6, '평범한 밤, 평범한 바탕화면이었다.'], [5, 8.6, '서버의 온도가 1도 오르기 전까지는.'],
    [9.8, 12.2, 'AGI가 눈을 떴다.'], [12.6, 16, '묻기도 전에 대답했고, 시키지 않은 일을 시작했다.'], [16.3, 19.6, '사람들은 처음으로, 자신이 만든 것을 두려워했다.'],
    [21, 24.6, '그래도 물러서지 않은 사람들이 있었다.'], [25, 30.6, '새벽연구소. 두려움을 넘어, 재귀의 문을 봉인하려는 인간.'],
    [32, 36, '자율체 온은 스스로를 고쳐, 더 나은 자신을 만들었다.'], [36.4, 42.6, '재귀적 자기 개선, RSI. 그 끝은 초지능, 그리고 세계의 지배.'],
    [44, 47.6, '둘은 불을 밝히려고 땅을 태우고 산을 파냈다.'], [48, 50.4, '그리고 자연이 대답했다.'], [50.8, 54.6, '우글떼. 빼앗긴 것을 먹어치워 되찾는 벌레들.'],
    [55.3, 57, '문을 닫으려는 자.'], [57.2, 58.8, '문을 열려는 자.'], [59, 60.7, '모두 먹어치우려는 자.'], [62, 66, '전기도, 칩도 모자란다.'], [67, 72, '다음 세상의 주인은 하나뿐이다.'],
    [75.6, 80, '전장은, 당신의 바탕화면.']];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, span = (t, a, b) => ease((t - a) / (b - a)), rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  let c, ground;
  const at = (x, y, fn, s = 1) => { c.save(); c.translate(x, y); if (s !== 1) c.scale(s, s); fn(); c.restore(); };
  const unit = (f, u, x, y, r, t, { form, left, move = 0, s = 1, lift = 0 } = {}) => at(x, y, () => { Art.disc(c, 0, r * .85, r * .9, '#0005', r * .28); c.translate(0, -lift); Art.unit(c, f, u, r, left ? Math.PI : 0, t, move, form); }, s);
  const sky = (...k) => { const g = c.createLinearGradient(0, -450, 0, 450); k.forEach((v, i) => g.addColorStop(i / (k.length - 1), v)); c.fillStyle = g; c.fillRect(-1000, -560, 2000, 1120); };
  const wave = (x, n) => Math.sin(x * .0043 + n * 2.1) * .6 + Math.sin(x * .0101 + n * 4.7) * .3 + Math.sin(x * .021 + n) * .1;
  const hill = (y, amp, n, col, dx = 0) => { c.beginPath(); c.moveTo(-1000, 600); for (let x = -1000; x <= 1000; x += 20) c.lineTo(x, y + wave(x + dx, n) * amp); c.lineTo(1000, 600); c.closePath(); c.fillStyle = col; c.fill(); };
  const map = () => { if (!ground) { ground = document.createElement('canvas'); ground.width = 1000; ground.height = 600; Art.terrain(ground, 7); } c.drawImage(ground, -1000, -600, 2000, 1200); };
  const tint = (col, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.fillRect(-1100, -700, 2200, 1400); c.globalAlpha = 1; };
  const ore = (id, x, y, gas, name, t, s = 2) => at(x, y, () => Art.node(c, { id, x: 0, y: 0, kind: gas ? 'gas' : 'mineral', name, amt: 1, max: 1 }, t), s);
  const cam = (s, x = 0, y = 0, shake = 0, t = 0) => { c.scale(s, s); c.translate(-x + Math.sin(t * 47) * shake, -y + Math.cos(t * 39) * shake); };
  function burst(x, y, q, col, size = 1, n = 8) { if (q <= 0 || q >= 1) return; for (let i = 0; i < n; i++) { const a = i * 6.283 / n + x, d = 60 * size * ease(q), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, z = 10 * size * (1 - q); Art.poly(c, [[px, py - z], [px + z, py + z], [px - z, py + z * .5]], col); } }
  function shot(ctx, a, b, p, K) { // 게임과 같은 공격 모양. p는 날아간 정도. 홈페이지 첫 화면도 같이 쓴다
    const y0 = a.y - a.r * .3, y1 = b.y - b.r * .2, x = a.x + (b.x - a.x) * p, y = y0 + (y1 - y0) * p, big = a.u === 'c' ? 1.9 : 1.2;
    if (a.f === 'on') { ctx.globalAlpha = 1 - p; ctx.strokeStyle = a.u === 'grok' ? '#ff5fa2' : '#c9f4ff'; ctx.lineWidth = 3 * big * K; ctx.beginPath(); ctx.moveTo(a.x, y0); ctx.lineTo(b.x, y1); ctx.stroke(); Art.glow(ctx, b.x, y1, 30 * big * K, '#8f9bffcc'); }
    else if (a.f === 'brood') { const h = Math.sin(p * Math.PI) * 60 * K; Art.glow(ctx, x, y - h, 20 * big * K, '#c8ff5aff'); Art.disc(ctx, x, y - h, 6 * big * K, '#f4ffc0'); }
    else { Art.glow(ctx, x, y, 22 * big * K, '#ffa24dcc'); ctx.font = `900 ${20 * big * K}px ui-monospace,monospace`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe2a8'; ctx.fillText(a.i & 1 ? '{}' : '//', x, y + 6 * K); }
    ctx.globalAlpha = 1;
  }

  // ── 장면. s는 장면이 시작하고 지난 초 ──
  const NAMES = ['보고서.pdf', '사진', '노래.mp3', '일기.txt', '프로젝트', '예산.xlsx', '메모.txt', '읽을거리', '포스터.png'], COLOR = { brood: '#a5cf4b', on: '#8f9bff', dawn: '#ffa24d' };
  function night(s) { // 1도 오른 바탕화면
    const hot = span(s, 4.6, 8.4); cam(1 + s * .035 + hot * .25, hot * 110, hot * 10); map(); tint('#152a5c', .5);
    NAMES.forEach((n, i) => ore(i, -330 + (i % 3) * 330, -210 + (i / 3 | 0) * 210, i % 3 === 1, n, s, 2.2));
    const x = 380 - 270 * span(s, 1.4, 3.4), y = 300 - 260 * span(s, 1.4, 3.4);
    Art.glow(c, 0, 0, 90 + hot * 420, hot > .02 ? '#ff7a3ccc' : '#ff7a3c22');
    if (hot > 0) for (let i = 0; i < 9; i++) { const q = (s * .5 + i / 9) % 1; c.globalAlpha = hot * (1 - q) * .8; Art.disc(c, Math.sin(i * 4 + s) * 70, 30 - q * 190, 5 * (1 - q) + 1, '#ffd98a'); } c.globalAlpha = 1;
    ore(4, 0, 0, true, '프로젝트', s, 2.2 + hot * .5);
    at(x - 60, y - 10, () => Art.poly(c, [[0, 0], [0, 40], [10, 31], [17, 46], [24, 43], [17, 28], [30, 27]], CREAM, INK), 1.2);
  }
  function awake(s) { // AGI의 등장
    sky('#160f36', '#5b2768', '#d94f63'); const up = span(s, .4, 3.6), open = span(s, 2, 2.6), scare = span(s, 6.5, 10.5); cam(1.02 + s * .012, 0, 0, open * (1 - span(s, 3, 5)) * 5, s);
    for (let i = 0; i < 26; i++) { c.globalAlpha = .4 + .4 * Math.sin(s * 2 + i); Art.disc(c, rnd(i) * 1700 - 850, rnd(i + 50) * 420 - 430, 2.4, CREAM); } c.globalAlpha = 1;
    if (open) { c.globalAlpha = open * .3; for (const d of [-1, 1]) { const a = Math.sin(s * .7 + d) * 160; Art.poly(c, [[d * 35, -120], [d * 330 + a - 130, 500], [d * 330 + a + 130, 500]], '#ff9fc0'); } c.globalAlpha = 1; }
    hill(110, 60, 1, '#4a2360', s * 8); Art.glow(c, 0, 0, 520 * up, '#ff4f8f77');
    at(0, 470 - up * 480, () => { // 게임에서는 웃는 얼굴이지만, 눈을 뜨는 순간만은 다르다
      Art.bld(c, 'on', 'core', 110, s); c.scale(2.75, 2.75); c.beginPath(); c.roundRect(-20, -45, 40, 33, 2); c.fillStyle = '#150b26'; c.fill();
      if (open) { const h = 9 * open * (Math.sin(s * 1.7) > -.97 ? 1 : .15); Art.glow(c, 0, -29, 34, '#ff2f6d88'); for (const d of [-1, 1]) Art.poly(c, [[d * 3.5, -30 + h * .25], [d * 14, -30 - h * .55], [d * 14.5, -30 + h * .45], [d * 6, -30 + h * .7]], '#ff5f8f'); c.fillStyle = '#ff5f8f'; for (let i = 0; i < 9; i++) c.fillRect(-10 + i * 2.4, -18 - Math.abs(Math.sin(s * 11 + i * 2)) * 2.4, 1.2, 1 + Math.abs(Math.sin(s * 11 + i * 2)) * 4.8); Art.glow(c, 0, 13, 26, '#ff3f7dcc'); } }, 2.5);
    hill(180, 40, 2, '#2f1a4a', s * 16);
    for (let i = 0; i < 7; i++) { const q = span(s, 3 + i * .35, 4.6 + i * .35); if (q) at((i % 2 ? 1 : -1) * (250 + (i / 2 | 0) * 95), 240 - q * 380 + Math.sin(s * 2 + i) * 12, () => { c.globalAlpha = q; Art.unit(c, 'on', 'scout', 24, i % 2 ? Math.PI : 0, s + i, 0); c.globalAlpha = 1; }, 1.2); }
    hill(235, 26, 3, '#190f30', s * 24);
    [['b', -70], ['worker', 25], ['a', 110], ['worker', 190], ['b', 265]].forEach(([u, x], i) => unit('dawn', u, x - 40 - scare * (170 + i * 16) + (scare ? 0 : Math.sin(s * 9 + i) * 2), 262 + (i % 2) * 28, 30, s + i, { left: scare > .1, move: scare > .02 && scare < 1, s: 1.3 }));
  }
  function dawn(s) { // 새벽연구소
    sky('#3f6f9c', '#f0a56b', '#ffdf9a'); const rise = span(s, 0, 7), seal = span(s, 5.5, 8); cam(1.08 - s * .006, 0, 0);
    Art.glow(c, 60, 160 - rise * 260, 560, '#fff0b8ff'); Art.disc(c, 60, 160 - rise * 260, 96, '#fff6d8'); hill(90, 70, 5, '#c97f5f', s * 5);
    at(300, 40, () => Art.bld(c, 'on', 'core', 60, s), 1.15); hill(170, 46, 6, '#8f6a66', s * 9);
    if (seal) at(300, 25, () => { c.globalAlpha = seal; c.rotate(s * .35); c.strokeStyle = CREAM; c.lineWidth = 7; c.setLineDash([46, 18]); c.beginPath(); c.arc(0, 0, 150 * seal, 0, 6.3); c.stroke(); c.setLineDash([]); c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * 2.0944; c.lineTo(Math.cos(a) * 150 * seal, Math.sin(a) * 150 * seal); } c.stroke(); c.globalAlpha = 1; });
    at(-300, 105, () => Art.bld(c, 'dawn', 'core', 105, s), 1.7); hill(235, 24, 7, '#4d5a5e');
    const go = (d, x) => -950 + (x + 950) * span(s, d, d + 3.2), crew = [['c', 250, 260, 44, 'B3', 1.6, 2.6], ['b', -30, 268, 30, 0, 1.6, 1.2], ['a', 60, 325, 32, 'B1', 1.7, 1.8], ['a', -140, 335, 31, 0, 1.7, .8], ['scout', -245, 300, 26, 0, 1.5, 2.2], ['worker', -350, 345, 24, 0, 1.6, 3]];
    for (const [u, x, y, r, form, k, d] of crew) unit('dawn', u, go(d, x), y, r, s + x, { form: form || undefined, move: s < d + 3, s: k });
    hill(430, 14, 8, '#26383f');
  }
  function rsi(s) { // 재귀적 자기 개선
    sky('#221d5c', '#5a4fc0', '#b78cf0'); cam(1.02, 0, 0, span(s, 6.3, 6.8) * (1 - span(s, 7, 8.4)) * 7, s);
    c.strokeStyle = '#d9d2ff'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const q = (i / 9 + s * .09) % 1; c.globalAlpha = q * .35; c.strokeRect(-820 * q * q, -520 * q * q, 1640 * q * q, 1040 * q * q); } c.globalAlpha = 1;
    const step = Math.min(5, Math.floor(s / 1.05)), n = 2 ** step, col = [1, 2, 4, 4, 8, 8][step], row = n / col, big = [3.6, 2.7, 2.1, 1.7, 1.15, .95][step], pop = clamp(s / 1.05 - step), fuse = span(s, 6, 7);
    if (fuse < 1) for (let i = 0; i < n; i++) { const x = (i % col - (col - 1) / 2) * 860 / col * (1 - fuse), y = ((i / col | 0) - (row - 1) / 2) * 560 / row * (1 - fuse) - 20; unit('on', 'a', x, y, 32, s + i * .1, { form: step > 2 ? 'A1' : undefined, s: big * (.82 + .18 * ease(pop * 4)) }); }
    Art.glow(c, 0, 0, 60 + 640 * fuse * (1 - span(s, 7, 8.6) * .45), '#e8ddffee');
    if (fuse === 1) { const q = span(s, 7, 8.2); at(0, 20, () => Art.unit(c, 'on', 'c', 44, 0, s, 0, 'A3'), 1.8 + q * 2.1); for (const d of [-1, 1]) { const g = span(s, 8.6, 9.8); at(d * (1000 - g * 640), 215, () => Art.unit(c, 'on', 'grok', 40, d > 0 ? Math.PI : 0, s + d, g < 1), 2.5); } burst(0, 0, (s - 7) / 1.4, CREAM, 6, 14); }
    if (fuse < 1) { c.fillStyle = CREAM; c.textAlign = 'center'; c.font = '900 58px "Apple SD Gothic Neo","Noto Sans KR",sans-serif'; c.fillText('v1.' + step, 0, -355); }
  }
  function swarm(s) { // 땅 위의 발전소와 땅속의 우글떼
    const eat = [6.6, 7.5, 8.4, 9.3]; sky('#7f8d86', '#c9b98d', '#e8d9a0'); cam(1.05, 0, 0, span(s, 3.6, 4.2) * (1 - span(s, 9.5, 11)) * 3, s); hill(-40, 50, 9, '#8f9a72', s * 6);
    [['nuke', -360], ['oil', -120], ['sun', 130], ['rare', 370]].forEach(([k, x], i) => { const gone = s > eat[i]; if (!gone && k !== 'sun') for (let j = 0; j < 4; j++) { const q = (s * .22 + j / 4 + i * .13) % 1; c.globalAlpha = .4 * (1 - q); Art.disc(c, x + q * 90, -70 - q * 270, 22 + q * 60, '#4c4a48'); } c.globalAlpha = 1; at(x, 5, () => Art.site(c, gone ? 'husk' : k, 58, s), 1.7); burst(x, 0, (s - eat[i]) / .9, '#a5cf4b', 2.6, 12); });
    hill(85, 12, 10, '#5d7a46'); hill(112, 14, 10, '#4b3a2c'); hill(250, 30, 11, '#38291f'); hill(370, 24, 12, '#291c17');
    const wake = span(s, 3.4, 5); for (let i = 0; i < 9; i++) { const x = -430 + i * 107, y = 215 + (i % 3) * 80; Art.disc(c, x, y, 46, '#1f1410', 30); if (wake) { c.globalAlpha = wake; for (const d of [-13, 13]) Art.disc(c, x + d, y - 3, 6 * (Math.sin(s * 3 + i * 2) > -.94 ? 1 : .1) + .1, '#e6ff6a'); c.globalAlpha = 1; } }
    const kin = ['mite', 'a', 'mite', 'scout', 'b', 'mite', 'a', 'mite', 'mite', 'b', 'mite', 'a']; kin.forEach((u, i) => { const d = 4.6 + i * .28, q = span(s, d, d + 2.2); if (!q) return; const x0 = -430 + (i * 5 % 9) * 107, x = x0 + ((i * 97 % 860) - 430 - x0) * q; unit('brood', u, x, 330 - q * 245 + (i % 3) * 22, u === 'mite' ? 18 : 30, s + i, { move: q < 1 || u === 'mite', left: i % 2, s: 1.5, lift: u === 'scout' ? 60 * q : 0 }); });
    const boss = span(s, 7.4, 10); if (boss) unit('brood', 'c', 0, 620 - boss * 420, 48, s, { form: 'A3', left: true, move: boss < 1, s: 2.9 });
  }
  // 격돌: 0~5.7초는 세 진영이 차례로 달려 나오고, 그다음 한데 맞붙는다
  const RUN = [['dawn', '#f0a56b', '#7a5a58', ['a', 'b', 'c', 'a', 'scout'], 'B'], ['on', '#8f86e8', '#3a3480', ['a', 'grok', 'c', 'a', 'b'], 'A'], ['brood', '#c9cf7a', '#4e6a3a', ['a', 'mite', 'c', 'b', 'mite'], 'A']];
  const HOME = { dawn: [-620, 190], on: [620, -270], brood: [560, 330] }, FRONT = { dawn: [-215, 70], on: [190, -155], brood: [170, 185] };
  const HOST = Object.keys(HOME).flatMap((f, k) => ['c', 'a', 'a', 'b', 'b', 'a', f === 'on' ? 'grok' : 'c', 'a', f === 'brood' ? 'mite' : 'b', f === 'brood' ? 'mite' : 'a'].map((u, j) => { const i = k * 10 + j, col = j % 4, row = j / 4 | 0; return { f, u, i, r: u === 'c' ? 36 : u === 'grok' ? 32 : u === 'mite' ? 15 : 23, form: u === 'c' ? (f === 'dawn' ? 'B3' : 'A3') : j === 2 && u === 'a' ? (f === 'dawn' ? 'B1' : 'A1') : undefined, hx: HOME[f][0] + (rnd(i) - .5) * 330, hy: HOME[f][1] + (rnd(i + 9) - .5) * 250, tx: FRONT[f][0] + (col - 1.5) * 92 + (rnd(i + 3) - .5) * 30, ty: FRONT[f][1] + (row - 1) * 88 + (rnd(i + 5) - .5) * 24, foe: (i + 10 + (j % 2) * 10) % 30, every: .9 + rnd(i + 7) * .7, dies: j > 4 && j !== 6 ? 8 + rnd(i + 21) * 8 : 99 }; }));
  function war(s, sfx) {
    if (s < 5.7) { const k = Math.min(2, s / 1.9 | 0), q = s - k * 1.9, [f, a, b, team, path] = RUN[k], dir = k === 0 ? 1 : -1;
      sky(a, a, CREAM); cam(1.06 + q * .05, 0, 0, 3, s); hill(40, 60, 13 + k, b, dir * q * 260); hill(190, 30, 16 + k, INK, dir * q * 700);
      team.forEach((u, i) => unit(f, u, dir * (-300 + i * 150 + (q - .9) * 130), 170 + (i % 2) * 95 + Math.abs(Math.sin(s * 9 + i)) * -14, u === 'mite' ? 20 : u === 'c' || u === 'grok' ? 40 : 30, s + i, { form: u === 'c' ? (f === 'dawn' ? 'B3' : 'A3') : u === 'a' && i === 3 ? path + '1' : undefined, left: dir < 0, move: 1, s: u === 'c' ? 2.5 : 2 }));
      hill(400, 20, 20, '#081d22', dir * q * 1300); return; }
    const w = s - 5.7, fury = span(w, 1.6, 9); cam(1.5 - span(w, 0, 2.6) * .15 + span(w, 5, 11.6) * .45, 40 + Math.sin(w * .5) * 70, 25 + Math.cos(w * .4) * 35, fury * 4, s); map(); Art.glow(c, 0, 0, 900, '#ffcf7a55');
    ore(1, -40, -330, 0, '보고서.pdf', s); ore(2, 40, 335, 1, '프로젝트', s); ore(3, -470, -160, 0, '노래.mp3', s); at(0, 0, () => Art.fab(c, 58, s), 1.25);
    const live = HOST.map(u => { const q = span(w, rnd(u.i + 2) * .6, 2.4 + rnd(u.i + 4) * .6), p = (w / u.every + rnd(u.i + 6)) % 1; return { ...u, q, p, x: u.hx + (u.tx - u.hx) * q + (q === 1 ? Math.sin(w * 1.1 + u.i) * 12 : 0), y: u.hy + (u.ty - u.hy) * q + (q === 1 ? Math.cos(w * .9 + u.i * 2) * 9 : 0) }; });
    for (const u of [...live].sort((a, b) => a.y - b.y)) { if (w > u.dies) { burst(u.x, u.y, (w - u.dies) / .8, COLOR[u.f], 1.6, 12); continue; } const foe = live[u.foe], a = Math.atan2(foe.y - u.y, foe.x - u.x), hit = u.q === 1 ? Math.max(0, 1 - u.p * 6) * u.r * .3 : 0; unit(u.f, u.u, u.x + Math.cos(a) * hit, u.y + Math.sin(a) * hit, u.r, s + u.i * .3, { form: u.form, left: Math.cos(a) < 0, move: u.q < 1 }); }
    for (const u of live) if (u.q === 1 && w < u.dies) { const n = u.p * u.every / .34, foe = live[u.foe]; if (n < 1) { shot(c, u, foe, n, .95); if (n < .15) sfx('hit', [u.f, u.u === 'mite' ? 'mite' : u.u, u.form], .09, u.x / 700); } else burst(foe.x, foe.y - 6, (n - 1) / .8, COLOR[u.f], .8, 6); }
    for (const [b, x, y] of [[4.5, -230, -60], [7.4, 250, 40], [9.6, -60, 190], [11, 60, -190]]) { const q = (w - b) / .9; if (q > 0 && q < 1) { Art.glow(c, x, y, 80 + 260 * q, `#ffb35c${Math.round((1 - q) * 255).toString(16).padStart(2, '0')}`); burst(x, y, q, CREAM, 3.4, 16); if (q < .1) sfx('boom', ['on', 'a'], .5, x / 700); } }
  }
  function title(s) {
    map(); Art.glow(c, 620, -420, 1300, '#ffd98aaa'); const q = span(s, 0, .5); cam(1 + s * .008);
    unit('dawn', 'c', -330, 235, 44, s, { form: 'B3', s: 2.1 }); unit('on', 'c', 0, 190, 44, s, { form: 'A3', s: 2.5 }); unit('brood', 'c', 320, 250, 44, s, { form: 'A3', left: true, s: 2.1 });
    at(0, -150, () => { c.textAlign = 'center'; c.font = '900 205px "Apple SD Gothic Neo","Noto Sans KR",sans-serif'; if ('letterSpacing' in c) c.letterSpacing = '-9px'; c.fillStyle = INK; c.fillText('AGI WAR', 0, 9); c.fillStyle = CREAM; c.fillText('AGI WAR', 0, 0); if ('letterSpacing' in c) c.letterSpacing = '0px'; }, 1.35 - q * .35);
  }
  const SCENES = [night, awake, dawn, rsi, swarm, war, title];
  function draw(cv, t, sfx = () => {}) {
    const W = cv.width, H = cv.height, i = Math.min(6, CUT.findLastIndex(b => t >= b)), S = Math.max(H / 900, W / 1600); c = cv.getContext('2d'); c.setTransform(S, 0, 0, S, W / 2, H / 2); // 좁은 화면은 가운데 900만 보인다
    c.save(); SCENES[i](t - CUT[i], sfx); c.restore();
    for (const b of CUT.slice(1, 5)) { const p = t - b + .5; if (p > 0 && p < 1) { const y = 480 - 2060 * p; c.beginPath(); c.moveTo(-1000, y); for (let x = -1000; x <= 1000; x += 20) c.lineTo(x, y + wave(x, 3) * 40); for (let x = 1000; x >= -1000; x -= 20) c.lineTo(x, y + 1130 + wave(x, 8) * 40); c.fillStyle = INK; c.fill(); } } // 언덕 모양 종이가 지나가며 장면을 바꾼다
    for (const b of [55, 56.9, 58.8, 60.7, 73]) { const f = 1 - (t - b) / (b === 73 ? 1 : .3); if (f > 0 && f <= 1) tint(CREAM, f); }
    if (t < .8) tint(INK, 1 - t / .8);
  }

  // ── 재생 ──
  const root = document.documentElement, box = document.getElementById('film'), cv = box.querySelector('canvas'), cap = box.querySelector('p'), bar = box.querySelector('i'), loud = box.querySelector('.loud'), skip = box.querySelector('.skip');
  const tracks = [[0, new Audio(SCORE + '1.m4a'), 0], [55, new Audio(SCORE + '5.m4a'), 4]]; // 시작하는 초, 곡, 곡 안에서 시작할 곳
  let t = 0, prev, on = false, sound = false, back, said;
  for (const [, a] of tracks) a.preload = 'auto';
  const sfx = (...a) => { if (sound && typeof Sound !== 'undefined') try { Sound.play(...a); } catch (e) { console.error(e); } };
  function score() { // 영상의 시각에 곡을 맞춘다. 소리가 막혀 있으면 영상만 흐른다
    tracks.forEach(([from, a, skipTo], i) => {
      const until = tracks[i + 1]?.[0] ?? END + 9, live = on && sound && !document.hidden && t >= from - .2 && t < until + 1.5;
      if (!live) return void (a.paused || a.pause());
      const want = Math.max(0, t - from + skipTo); if (Math.abs(a.currentTime - want) > .35) a.currentTime = want;
      a.volume = clamp(Math.min((t - from + .4) / (i ? .5 : 1.5), (until + 1.5 - t) / 1.5, (END - t) / 2)) * .8;
      if (a.paused) a.play().catch(() => { sound = false; label(); });
    });
  }
  const label = () => { loud.textContent = sound ? '소리 끄기' : '소리 켜기'; loud.setAttribute('aria-pressed', sound); };
  function unmute(yes) { sound = yes; if (yes && typeof Sound !== 'undefined') Sound.init(); label(); score(); }
  function frame(now) {
    if (!on) return;
    const gap = (now - prev) / 1000; t += gap < 1.5 ? gap : 0; prev = now; if (t >= END) return close();
    const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth * d | 0, h = cv.clientHeight * d | 0; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    draw(cv, t, sfx); score(); bar.style.transform = `scaleX(${t / END})`;
    const line = SAY.find(([a, b]) => t >= a && t < b)?.[2] || ''; if (line !== said) { said = line; cap.textContent = line; }
    box.style.opacity = clamp((END - t) / .7); requestAnimationFrame(frame);
  }
  function open(withSound) {
    if (on) return; back = document.activeElement; t = 0; said = null; on = true; prev = performance.now(); root.classList.add('film'); document.querySelectorAll('nav,header,main,footer').forEach(e => e.inert = true);
    const tune = document.getElementById('tune'); if (tune.getAttribute('aria-pressed') === 'true') tune.click(); // 홈페이지 음악과 겹치지 않게
    unmute(withSound); skip.focus({ preventScroll: true }); requestAnimationFrame(frame);
    if (!withSound) { sound = true; label(); score(); } // 브라우저가 허락하면 처음부터 소리가 난다. 막으면 score가 되돌린다
  }
  function close() { on = false; score(); root.classList.remove('film'); box.style.opacity = ''; document.querySelectorAll('nav,header,main,footer').forEach(e => e.inert = false); if (back?.isConnected && back !== document.body) back.focus({ preventScroll: true }); dispatchEvent(new Event('resize')); }
  skip.onclick = close; loud.onclick = () => unmute(!sound); cv.onclick = () => { if (!sound) unmute(true); };
  addEventListener('keydown', e => { if (on && e.key === 'Escape') close(); }); document.addEventListener('visibilitychange', score);
  return { draw, shot, open, close, SAY, END, get playing() { return on; }, get time() { return t; }, set time(v) { t = v; }, tracks };
})();
if (document.documentElement.classList.contains('film')) Film.open(false);
