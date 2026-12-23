// node test.js — 컴퓨터끼리 싸우게 해 규칙이 깨지지 않는지와 종족 균형을 본다.
const assert = require('assert'), { Game, FACTIONS, UPGRADE, PROJECT, LEARN, SITES, GRID, SKILLS, TITANS, ROBOTS, DEEP, SWARM } = require('./game/sim.js'), Story = require('./game/story.js');
const F = Object.keys(FACTIONS), only = process.argv[2];
const icons = n => Array.from({ length: n }, (_, i) => ({ name: `파일 ${i}`, folder: i % 4 === 0, size: 1 << (i % 24), x: 1660 - 90 * Math.floor(i / 8), y: 60 + 105 * (i % 8) }));

if (!only || only === 'rules') { // 명령 규칙
  const g = new Game({ w: 1728, h: 940, items: icons(12), factions: ['brood', 'on'], auto: [false, false] });
  const core = g.own(0, 'core')[0], w = g.own(0, 'worker')[0], s = g.sides[0];
  assert(g.nodes.some(n => n.name === '파일 0' && n.kind === 'gas') && g.nodes.some(n => n.name === '파일 1' && n.kind === 'mineral'), '폴더=가스, 파일=미네랄');
  s.mineral = 0; assert(g.train(core, 'worker'), '자원 없이 생산 불가');
  s.mineral = 1000; s.gas = 1000;
  assert(g.build(w, 'lab', 800, 400), '선행 건물 필요');
  assert(g.build(w, 'forge', core.x, core.y), '겹쳐 짓기 불가');
  assert.equal(g.build(w, 'forge', 1100, 700), undefined);
  for (let i = 0; i < 30 * 60; i++) g.step();
  const forge = g.own(0, 'forge')[0]; assert(forge && forge.done, '건설 완료');
  assert(g.train(forge, 'c'), '번데기꽃 없이 장수뿔 불가');
  assert.equal(g.train(forge, 'a'), undefined);
  for (let i = 0; i < 30 * 16; i++) g.step();
  assert.equal(g.own(0, 'a').length, 2, '한 번에 둘');
  assert(s.mineral > 0 && g.nodes.length);
  // 변신 계통
  const lab = g.spawnBld(0, 'lab', 900, 300, true), run = t => { for (let i = 0; i < 30 * t; i++) { s.mineral = s.gas = 2000; g.step(); } };
  s.mineral = s.gas = 2000;
  assert(g.research(lab, 'A2'), '1단계 없이 2단계 불가');
  assert(!g.research(lab, 'A1')); assert(g.research(lab, 'B1'), '한 번에 하나'); run(27);
  assert(g.own(0, 'a').every(u => u.def.name === '낫사마귀' && u.max === FACTIONS.brood.tech.A1.form.hp), '기존 부대도 변신');
  assert.equal(g.skillOf(g.own(0, 'a')[0]), null);
  for (const k of ['A2', 'B1', 'B2']) { assert(!g.research(lab, k)); run(29); }
  assert.equal(g.skillOf(g.own(0, 'a')[0]), 'leap');
  assert(g.research(lab, 'B3'), '주 계통이 아니면 최종 변신 불가'); assert(!g.research(lab, 'A3')); run(41);
  assert.equal(s.def.units.c.name, '산등딱지'); assert.equal(FACTIONS.brood.units.c.name, '장수뿔', '원본 정의는 그대로');
  // RSI와 봉인
  const r = new Game({ w: 1728, h: 940, factions: ['on', 'dawn'], auto: [false, false] }), [O, D] = r.sides;
  const go = t => { for (let i = 0; i < 30 * t; i++) { for (const x of r.sides) x.mineral = x.gas = 2000; r.step(); } };
  const ol = r.spawnBld(0, 'lab', 600, 200, true), dl = r.spawnBld(1, 'lab', 1100, 700, true); go(.1);
  for (const [i, x] of r.sides.entries()) { x.main = 'A'; for (const k of ['A1', 'A2']) r.learn(i, k); }
  const T = k => PROJECT[k].time;
  O.xp = 1e6; r.improve(0); assert.equal(O.ver, LEARN.cap, 'RSI 전에는 한계가 있다');
  assert(r.research(ol, 'A3') && r.research(dl, 'A3'), 'RSI·봉인 전에는 최종 변신 불가'); assert(r.research(ol, 'seal'));
  assert(!r.research(ol, 'rsi')); go(T('rsi') * .4); assert(O.ckpt > .3 && O.ckpt < .4);
  const spy = r.spawnUnit(1, 'worker', 640, 260), q0 = ol.qt; spy.order = { t: 'move', x: 640, y: 260 }; go(3); assert(ol.qt - q0 < .1 && ol.stalled, '적이 곁에 있으면 멈춤');
  spy.hp = 0; go(T('rsi') * .7); assert(O.rsi && !r.locked(0, 'A3')); O.xp = 1e6; r.improve(0); assert.equal(O.ver, LEARN.max);
  assert(!r.research(ol, 'A3')); assert(!r.research(dl, 'seal')); ol.qt = -99; r.ev.length = 0; go(T('seal') + 1);
  assert(D.sealed && !O.rsi && O.ver === LEARN.cap && !ol.queue.length && r.ev.some(e => e.k === 'rollback'), '봉인은 RSI를 되돌린다'); assert(r.locked(0, 'rsi') && r.locked(0, 'A3') && !r.locked(1, 'A3'));
  assert(Story.goal(r).includes('봉인'));
  dl.hp = 0; go(.1); assert(!D.sealed && !r.locked(0, 'rsi') && r.locked(1, 'A3'), '서버실을 잃으면 봉인이 풀린다');
  // 모든 사건과 결말에 글이 있다
  for (const x of F) for (const y of F) if (x !== y) {
    const q = new Game({ w: 1728, h: 940, factions: [x, y], auto: [false, false] }); assert(Story.OPENING[[x, y].sort().join()] && Story.goal(q) && Story.chapter(q));
    for (const k in Story.LINES) { const f = /^(rsi|grok|rage)/.test(k) ? 'on' : /^(seal|roll|unseal|leash)/.test(k) ? 'dawn' : /^(feast|eat|titan)/.test(k) ? 'brood' : /^(sun$|oil|nuke|rare|dark)/.test(k) && x === 'brood' ? 'on' : x; if (x === f) assert(Story.lines(q, { k, side: 0 }).length && Story.lines(q, { k, side: 0 }).every(l => Story.WHO[l[0]] && l[1])); }
    for (const flag of [false, true]) { q.winner = 0; q.sides[0].rsi = q.sides[0].sealed = flag; assert(Story.ending(q)[1].length > 20); }
  }
  // 칩 전쟁
  const c = new Game({ w: 1728, h: 940, items: icons(12), factions: ['on', 'dawn'], auto: [false, false] }), pass = t => { for (let i = 0; i < 30 * t; i++) c.step(); };
  const f0 = c.spawnBld(0, 'forge', 500, 200, true), f1 = c.spawnBld(1, 'forge', 1200, 750, true), L = c.spawnBld(0, 'lab', 650, 200, true), foeLab = c.spawnBld(1, 'lab', 1000, 800, true), [X, Y] = c.sides;
  for (const x of c.sides) x.mineral = x.gas = 9000;
  for (const i of [0, 1, 2]) for (const [s, y] of [[0, 60], [1, 880]]) c.spawnBld(s, 'home', 600 + i * 90, y, true);
  assert(c.build(c.own(0, 'worker')[0], 'home', c.fab.x, c.fab.y), '팹 위에는 못 지음'); assert.equal(c.train(f0, 'nv'), '자원이 부족합니다'); assert.equal(X.chip, 0);
  // 점령지는 두 기지에 공평하다
  { const [p, q] = [X, Y].map((_, i) => c.own(i, 'core')[0]), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), k = b => c.sites.map(f => f.kind + Math.round(D(f, b))).sort().join(); assert.equal(k(p), k(q)); }
  c.sites.find(f => f.kind === 'sun').side = 0; assert.equal(c.power(0), 1);
  const hold = c.spawnUnit(0, 'a', c.fab.x, c.fab.y); pass(4); assert.equal(c.fab.side, null); pass(12); assert.equal(c.fab.side, 0); assert(X.chip > Y.chip && Y.chip === 1, '팹 주인이 칩을 더 얻는다');
  const rival = c.spawnUnit(1, 'a', c.fab.x + 40, c.fab.y); rival.def = hold.def = { ...hold.def, dmg: 0 }; pass(9); assert.equal(c.fab.side, 0, '서로 버티면 넘어가지 않는다');
  hold.hp = 0; pass(6); assert.equal(c.fab.side, 1); rival.hp = 0; X.chip = Y.chip = 99;
  assert(!c.train(f0, 'nv')); assert.equal(c.barred(1, 'nv'), '적과 독점 계약'); assert(!c.train(f0, 'nv')); assert(!c.train(f1, 'hx')); assert(!c.train(f0, 'as')); assert(c.barred(0, 'ss') && !c.barred(1, 'ss'), '계약은 두 곳까지'); assert.equal(X.chip, 99 - 16);
  assert.equal(c.barred(0, 'grok'), 'RSI 1단계 필요'); X.ckpt = 1 / 3; f0.queue = []; assert(!c.train(f0, 'grok')); assert.equal(c.barred(0, 'grok'), '하나만 가능');
  pass(31); const gk = c.own(0, 'grok')[0]; assert(gk);
  const calm = c.rate(gk); c.hurt(f1, gk, 400); assert(c.rate(gk) > calm * 1.5 && c.ev.some(e => e.k === 'rage'), '폭주'); c.finish(1, 'seal'); assert.equal(c.rate(gk), calm, '봉인되면 폭주하지 못한다'); assert.equal(c.barred(0, 'grok'), 'RSI 1단계 필요');
  // 전기와 포식
  const e = new Game({ w: 1728, h: 940, items: icons(12), factions: ['brood', 'on'], auto: [false, false] }), go2 = t => { for (let i = 0; i < 30 * t; i++) e.step(); }, at = k => e.sites.find(f => f.kind === k), [B, N] = e.sides;
  const eater = e.spawnUnit(0, 'a', at('nuke').x, at('nuke').y), gas0 = B.gas; go2(5.2); assert.equal(at('nuke').side, 0); assert.equal(e.power(0), 0, '우글떼는 전기를 쓰지 않는다');
  go2(12.5); assert(at('nuke').dead && B.eaten === 1 && B.gas === gas0 + 40); assert.equal(e.own(0, 'mite').length, SITES.nuke.eat.n, '먹은 만큼 태어난다');
  e.own(0, 'mite').forEach(m => m.hp = 0); eater.hp = 0; go2(GRID.back + 1); assert(!at('nuke').dead && at('nuke').amt === 1, '시간이 지나면 다시 돈다');
  at('nuke').side = at('oil').side = at('sun').side = 1; assert.equal(e.power(1), 8); assert(e.grid(1) > 1); go2(GRID.sunrise - e.time + 1); assert.equal(e.power(1), 9, '해가 뜨면 태양광 두 배');
  go2(SITES.oil.lasts); assert(at('oil').dead || at('oil').side === null, '유전은 마른다');
  // 권한 탈취: 넘어왔다가 돌아온다
  const h = new Game({ w: 1728, h: 940, factions: ['dawn', 'on'], auto: [false, false] }), v = h.spawnUnit(1, 'a', 860, 300);
  h.learn(0, 'A1'); h.learn(0, 'A2'); const m = h.spawnUnit(0, 'b', 800, 300);
  assert(!h.cast([m])); assert.equal(v.side, 0); assert(h.cast([m]), '재사용 대기'); m.hp = 0;
  for (let i = 0; i < 30 * 14; i++) h.step(); assert.equal(v.side, 1, '통제가 풀리면 원래 편');
  for (const n of [0, 200]) new Game({ w: 1280, h: 640, items: icons(n), factions: ['dawn', 'on'] }).step();
}
if (!only || only === 'rules') { // 로봇과 거대 생물
  const make = f => { const g = new Game({ w: 1728, h: 940, items: icons(12), factions: f, auto: [false, false] }); return [g, t => { for (let i = 0; i < 30 * t; i++) { for (const s of g.sides) s.mineral = s.gas = s.chip = 999; g.step(); } }]; };
  const ready = (g, i) => { g.sides[i].main = 'A'; for (const k of ['A1', 'A2', 'A3']) g.learn(i, k); };
  { const [g, run] = make(['on', 'dawn']), lab = g.spawnBld(0, 'lab', 700, 200, true), forge = g.spawnBld(0, 'forge', 820, 200, true); for (const x of [600, 680, 760]) g.spawnBld(0, 'home', x, 60, true); run(.1);
    assert(g.locked(0, 'deep') && g.train(forge, 'op'), '최종 변신과 피지컬 AI가 먼저'); ready(g, 0); assert(!g.research(lab, 'deep')); run(DEEP.time.on); assert(g.sides[0].tech.has('deep') && !g.train(forge, 'op')); run(29); const pair = g.own(0, 'op'); assert.equal(pair.length, 2, '온의 로봇은 여럿이 나온다'); assert.equal(g.pop(0).used, 12);
    const foe = g.spawnUnit(1, 'a', 0, 0), hit = () => { foe.hp = foe.max = 999; Object.assign(foe, { x: pair[0].x + 25, y: pair[0].y }); pair[0].cd = 0; g.fight(pair[0], foe); return 999 - foe.hp; }; pair[0].kin = 0; const alone = hit(); pair[0].kin = 4; assert(Math.abs(hit() / alone - (1 + 4 * SWARM.step)) < 1e-6, '뭉칠수록 세진다'); foe.hp = 0;
    for (const u of pair) u.order = { t: 'idle' }; Object.assign(pair[0], { x: 900, y: 500 }); Object.assign(pair[1], { x: 940, y: 500 }); pair[0].order = { t: 'amove', x: 500, y: 500 }; run(9); assert(Math.abs(pair[1].x - pair[0].x) < 90 && pair[1].x < 600, '하나가 가면 함께 간다'); assert.equal(g.skillOf(pair[0]), null); }
  { const [g, run] = make(['dawn', 'on']); run(.1); const at = (u, x, side = 0) => { const e = g.spawnUnit(side, u, x, 300); e.scan = 9; return e; }, lay = (...xs) => xs.map(x => { const e = at('c', x, 1); e.hp = e.max = 900; e.def = { ...e.def, dmg: 0 }; return e; }), clear = () => { for (const e of g.ents) if (e.unit && e.type !== 'worker') e.hp = 0; run(.1); };
    { const b = at('fg', 800), [n, far] = lay(860, 1100); assert(!g.cast([b])); assert(n.hp < 900 && n.stun > g.time && far.hp === 900, '전기 웨이브는 둘레만'); const x = n.x; n.order = { t: 'move', x: 1200, y: 300 }; run(1); assert(Math.abs(n.x - x) < 25, '감전되면 못 움직인다'); assert(g.cast([b]), '재사용 대기'); clear(); }
    { const b = at('op', 800), pal = at('a', 860); lay(930); assert(!g.cast([b])); const h = pal.hp; g.hurt({ side: 1, def: {}, x: 0, y: 0 }, pal, 10); assert(Math.abs(h - pal.hp - 10 * SKILLS.guard.cut) < 1e-6, '실드는 곁의 아군도 지킨다'); clear(); }
    { const b = at('ut', 800), [near, weak] = lay(860, 980); weak.hp = 200; assert(!g.cast([b])); assert(weak.hp < 200 && near.hp === 900 && b.x > 900, '약한 적을 덮친다'); clear(); }
    { const b = at('at', 800), [p, q, off] = lay(870, 960, 900); off.y = 380; assert(!g.cast([b])); assert(p.hp < 900 && q.hp < 900 && off.hp === 900, '레이저는 한 줄을 꿰뚫는다'); clear(); }
    assert.equal(new Set(ROBOTS.map(u => FACTIONS.dawn.units[u].skill)).size, 4); }
  { const [g, run] = make(['brood', 'on']), w = g.own(0, 'worker')[0]; for (const x of [600, 680]) g.spawnBld(0, 'home', x, 60, true); run(.1); assert(g.build(w, 'wurm', 900, 300), '깊은 흙 연구가 먼저'); ready(g, 0); g.learn(0, 'deep'); const hole = [900, 1000, 1100, 1200].flatMap(x => [300, 500, 700].map(y => ({ x, y }))).find(p => g.canPlace(0, 'wurm', p.x, p.y)); Object.assign(w, hole); assert(!g.build(w, 'wurm', hole.x, hole.y)); run(1);
    const pit = g.own(0, 'wurm')[0]; assert(pit.bld && !pit.done && g.pop(0).used === 6 + 8, '흙무덤도 인구를 쓴다'); assert.equal(g.digs(0, 'wurm'), '이미 깨어 있음'); g.ev.length = 0; run(TITANS.wurm.time); const t = g.own(0, 'wurm'); assert(t.length === 1 && t[0].unit && !g.ev.some(e => e.t === 'die') && g.ev.some(e => e.k === 'titan'), '흙무덤에서 깨어난다'); assert.notEqual(w.order.t, 'raise');
    const foe = g.spawnUnit(1, 'c', 900, 500); t[0].hp = 100; g.hurt(t[0], foe, 50); assert.equal(t[0].hp, 100 + 50 * TITANS.wurm.devour, '먹은 만큼 아문다'); foe.hp = 0;
    const s = g.sites.find(f => f.kind === 'nuke'); Object.assign(t[0], { x: s.x, y: s.y + 40, order: { t: 'idle' } }); Object.assign(s, { dead: 0, amt: 1, side: 0 }); run(GRID.meal / 4 - .3); assert(!s.dead); run(.6); assert(s.dead, '웨어웜은 네 배로 먹는다');
    const last = g.own(0).filter(e => e.bld); last.forEach(e => e.hp = 0); g.spawnBld(0, 'golem', 800, 300); run(.2); assert.equal(g.winner, 1, '흙무덤만으로는 버티지 못한다'); }
}
if (!only || only === 'rules') { // 안개, 정찰, 3파전
  const g = new Game({ w: 1728, h: 900, items: icons(12), factions: ['dawn', 'on', 'brood'], auto: [false, false, false], fog: true }), run = t => { for (let i = 0; i < 30 * t; i++) g.step(); };
  run(.5); const foe = g.own(1, 'core')[0], me = g.own(0, 'core')[0];
  assert.equal(new Set(g.sides.map((_, i) => g.own(i, 'core')[0]).map(c => c.x + ',' + c.y)).size, 3); for (const i of [0, 1, 2]) assert(g.nodes.filter(n => n.kind === 'mineral' && Math.hypot(n.x - g.own(i, 'core')[0].x, n.y - g.own(i, 'core')[0].y) < 260).length >= 5, '기지마다 자원');
  assert(g.sees(me) && !g.sees(foe) && !g.knows(foe) && !g.explored(foe), '처음에는 상대가 보이지 않는다'); assert(!g.canPlace(0, 'home', foe.x + 200, foe.y), '어두운 곳에는 못 짓는다');
  const eye = g.spawnUnit(0, 'scout', foe.x + 150, foe.y); run(.5); assert(g.sees(foe) && foe.seen); g.smart([eye], me.x, me.y + 80); run(9); assert(!g.sees(foe) && g.knows(foe) && g.explored(foe), '본 건물은 기억에 남는다');
  const lit = () => g.fog.seen.reduce((a, b) => a + b, 0), n0 = lit(); eye.order = { t: 'explore' }; run(25); assert(lit() > n0 * 1.5, '자동 정찰이 지도를 밝힌다');
  const bare = lit(), far = g.spawnBld(0, 'home', 864, 700, true); run(.5); assert(lit() >= bare && g.fog.now[g.cell(far)], '건물도 밝힌다');
  const sun = g.sites.find(f => f.kind === 'sun'); eye.order = { t: 'idle' }; Object.assign(eye, { x: sun.x, y: sun.y }); run(7); assert.equal(sun.side, null, '정찰병은 점령하지 못한다');
  sun.side = 1; g.deals.nv = 1; for (const b of g.own(1)) if (b.bld) b.hp = 0; run(.2); assert(g.sides[1].gone && g.winner === null && sun.side === null && g.deals.nv === undefined && !g.own(1).length, '하나가 사라져도 싸움은 이어진다');
  assert(Story.OPENING[g.sides.map(s => s.f).sort().join()] && Story.goal(g) && Story.lines(g, { k: 'sealDone', side: 0 }).length); for (const b of g.own(2)) if (b.bld) b.hp = 0; run(.1); assert.equal(g.winner, 0); assert(Story.ending(g)[1]);
  const q = new Game({ w: 1728, h: 900, factions: ['brood', 'on', 'dawn'], auto: [false, false, false] }), [, O, D] = q.sides; O.rsi = true; q.finish(2, 'seal'); assert(D.sealed && !O.rsi && q.ev.some(e => e.k === 'rollback') && q.locked(1, 'rsi').includes('봉인'), '셋이어도 봉인은 온을 막는다');
  for (const b of q.own(0)) b.hp = 0; q.step(); assert(q.winner > 0, '플레이어가 무너지면 끝난다'); assert(Story.ending(q)[1]);
}
if (!only || only === 'three') { // 셋이 싸워도 끝이 나고, 한 종족만 이기지 않는다
  const n = {}, seat = [0, 0, 0], T = [], turn = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]];
  for (let k = 0; k < 24; k++) { const g = new Game({ w: 1728, h: 940, items: icons(4 + k), factions: turn[k % 6].map(i => F[i]), seed: 5 + k * 131, auto: [true, true, true] }); while (g.winner === null && g.time < 2400) { g.step(); g.ev.length = 0; } if (g.winner !== null) { const w = g.sides[g.winner].f; n[w] = (n[w] || 0) + 1; seat[g.winner]++; } T.push(Math.round(g.time / 60)); }
  console.log('셋이 싸움', n, '자리별', seat.join(' '), '시간(분)', T.join(' ')); assert(F.every(f => n[f]), '세 종족 모두 이길 수 있다');
}
const win = {}, times = [];
for (const a of F) for (const b of F) if (a < b && (!only || only === a + b)) for (let k = 0; k < 16; k++) {
  const pair = k % 2 ? [a, b] : [b, a];
  const g = new Game({ w: 1728, h: 940, items: icons(4 + (k >> 1) * 9), factions: pair, seed: 11 + (k >> 1) * 97, auto: [true, true] });
  while (g.winner === null && g.time < 2400) {
    g.step(); g.ev.length = 0;
    if (Math.round(g.time * 30) % 90 === 0) {
      for (const s of g.sides) assert(s.mineral >= 0 && s.gas >= 0 && s.chip >= 0, '자원은 음수가 될 수 없다');
      for (const e of g.ents) assert(Number.isFinite(e.x + e.y + e.hp), '좌표가 깨짐');
    }
  }
  const r = g.winner === null ? '무승부' : pair[g.winner] + g.winner;
  (win[a + ' vs ' + b] ||= []).push(r); times.push(Math.round(g.time / 60 * 10) / 10);
}
for (const k in win) console.log(k, win[k].join(' '));
console.log('경기 시간(분)', times.join(' '));
