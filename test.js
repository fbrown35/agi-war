// node test.js — 컴퓨터끼리 싸우게 해 규칙이 깨지지 않는지와 종족 균형을 본다.
const assert = require('assert'), { Game, FACTIONS, UPGRADE, PROJECT, LEARN, SITES, GRID, SKILLS, TITANS, ROBOTS, MIND, MAPS, DEEP, SWARM, VAN, ARMS, LAST, CHIP, EATERS } = require('./game/sim.js'), Story = require('./game/story.js');
const F = Object.keys(FACTIONS), only = process.argv[2];
const icons = n => Array.from({ length: n }, (_, i) => ({ name: `파일 ${i}`, folder: i % 4 === 0, size: 1 << (i % 24), x: 1660 - 90 * Math.floor(i / 8), y: 60 + 105 * (i % 8) }));

if (!only || only === 'rules') { // 명령 규칙
  { const Solid = new Function(require('fs').readFileSync('./game/solid.js', 'utf8') + ';return Solid')(), { facing, DIRS } = Solid, step = Math.PI * 2 / DIRS; // 어느 각도든 가장 가까운 방향 그림을 고른다
    assert.equal(Solid.on, false); for (let i = 0; i < DIRS; i++) for (const d of [-.4, 0, .4]) assert.equal(facing((i + d) * step - Math.PI * 4), i, '방향 고르기'); assert.equal(facing(-step * .4), 0); assert.equal(facing(Math.PI * 2 - step * .4), 0); }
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
    for (const k in Story.LINES) { const f = /^(rsi|grok|rage|link)/.test(k) ? 'on' : /^(seal|roll|unseal|leash|star)/.test(k) ? 'dawn' : /^(feast|eat|titan|mind|retreat|ring)/.test(k) ? 'brood' : /^(sun$|oil|nuke|rare|dark)/.test(k) && x === 'brood' ? 'on' : x; if (x === f) assert(Story.lines(q, { k, side: 0 }).length && Story.lines(q, { k, side: 0 }).every(l => Story.WHO[l[0]] && l[1])); }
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
  // 우글떼는 회사와 계약하지 않고 오염을 먹는 생명체를 키운다
  { const b = new Game({ w: 1728, h: 940, items: icons(12), factions: ['brood', 'on'], auto: [false, false] }), f = b.spawnBld(0, 'forge', 500, 200, true), X = b.sides[0], E = Object.keys(EATERS); X.mineral = X.gas = X.chip = 9000; for (const x of [600, 690, 780]) b.spawnBld(0, 'home', x, 60, true);
    assert(E.every(k => FACTIONS.brood.units[k] && !FACTIONS.on.units[k]) && Object.keys(CHIP).every(k => !FACTIONS.brood.units[k])); for (const k of E) assert(!b.train(f, k), k); assert.deepEqual(b.deals, {}); assert.equal(b.ev.filter(e => E.includes(e.k)).length, 5, '처음 태어날 때 이야기');
    const nuke = b.sites.find(s => s.kind === 'nuke'), m = b.spawnUnit(0, 'bm', nuke.x + 60, nuke.y), far = { def: {}, side: 1, x: m.x + 150, y: m.y, hp: 1 }, hit = src => { m.hp = 200; b.hurt(src, m, 100); return 200 - m.hp; };
    assert.equal(hit(far), 70, '멀리서 쏜 공격은 덜 아프다'); assert.equal(hit({ ...far, x: m.x + 20 }), 100); m.hp = 50; for (let i = 0; i < 60; i++) b.step(); assert(m.hp > 70, '원전 곁에서 아문다'); }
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
if (!only || only === 'rules') { // 지능 탄생
  const g = new Game({ w: 1728, h: 940, items: icons(12), factions: ['brood', 'dawn'], auto: [false, false] }), B = g.sides[0], run = t => { for (let i = 0; i < 30 * t; i++) g.step(); };
  const lab = g.spawnBld(0, 'lab', 700, 200, true); B.mineral = B.gas = 999; assert.equal(g.research(lab, 'mind'), '깊은 흙을 먼저 연구해야 합니다'); g.learn(0, 'deep'); assert(!g.research(lab, 'mind'));
  run(5); const slow = lab.qt; B.eaten = 3; run(5); assert(Math.abs((lab.qt - slow) / slow - (1 + 3 * MIND.web)) < .02, '먹은 자리가 많을수록 빨리 태어난다');
  const spy = g.spawnUnit(1, 'scout', 760, 200); spy.order = { t: 'move', x: 760, y: 200 }; const q = lab.qt; run(2); assert(lab.stalled && lab.qt === q, '곁에 적이 있으면 멈춘다'); spy.hp = 0;
  const T = Object.fromEntries(Object.keys(TITANS).map((k, i) => { const u = g.spawnUnit(0, k, 860, 420); u.scan = 99; return [k, u]; })); for (const k in T) if (k !== 'wurm') assert.equal(g.skillOf(T[k]), null, '지능 전에는 본능뿐');
  assert.equal(Story.lines(g, { k: 'eaten', side: 0 })[0][0], 'brood'); g.ev.length = 0; run(PROJECT.mind.time); assert(B.mind && g.ev.some(e => e.k === 'mindDone') && Story.chapter(g).includes('말하는 흙')); assert.equal(g.locked(0, 'mind'), '이미 끝낸 연구입니다');
  assert.equal(Story.lines(g, { k: 'eaten', side: 0 })[0][0], 'mind', '지능 뒤에는 문장으로 말한다'); for (const k in Story.SPOKEN) assert(Story.LINES[k].some(l => l[0] === 'brood' || l[0] === 'me' || l[2] === 'brood' || l[0] === 'foe'), k);
  assert.equal(new Set(Object.values(T).map(u => g.skillOf(u))).size, 5, '저마다 다른 기술');
  const only1 = k => { for (const u of g.own(0)) if (u.def.titan) u.hp = 0; run(.1); const u = g.spawnUnit(0, k, 900, 500); u.scan = 99; return u; }, foe = (t, x, hp) => { const e = g.spawnUnit(1, t, x, 500); e.scan = 99; e.max = 900; e.hp = hp; e.def = { ...e.def, dmg: 0 }; return e; };
  { const u = only1('troll'), near = foe('a', 950, 900), weak = foe('a', 1040, 300); assert(!g.cast([u])); assert(weak.hp < 300 && weak.stun > g.time && near.hp === 900, '트롤은 약한 적에게 바위를 던진다'); near.hp = weak.hp = 0; }
  { const u = only1('typhon'), n = foe('a', 960, 900); assert(!g.cast([u])); assert(n.hp < 900 && n.stun > g.time); n.hp = 0; }
  { const u = only1('golem'), n = foe('a', 960, 900); assert(!g.cast([u])); assert(u.guard > g.time); n.hp = 0; }
  { const u = only1('enkidu'), n = foe('a', 960, 900), m = g.own(0, 'mite').length; assert(!g.cast([u])); assert.equal(g.own(0, 'mite').length, m + 3); n.hp = 0; for (const x of g.own(0, 'mite')) x.hp = 0; }
  { const u = only1('troll'); u.order = { t: 'amove', x: 1200, y: 500 }; u.scan = 0; u.hp = u.max * .3; run(.2); assert.equal(u.order.t, 'heal', '크게 다치면 물러난다'); run(40); assert(u.hp > u.max * MIND.back && u.order.t !== 'heal', '아물고 돌아온다');
    u.hp = 100; u.order = { t: 'idle' }; u.fled = 0; run(.5); u.order = { t: 'move', x: 1000, y: 600 }; run(.5); assert.equal(u.order.t, 'move', '플레이어의 명령이 먼저다'); }
  lab.hp = 0; g.ev.length = 0; run(.1); assert(!B.mind && g.ev.some(e => e.k === 'mindLost') && g.skillOf(only1('troll')) === null, '번데기꽃을 잃으면 지능이 잠든다');
}
if (!only || only === 'rules') { // 지도: 지형, 길찾기, 장벽
  for (const map in MAPS) for (const [w, h] of [[1728, 940], [1440, 700], [2560, 1230]]) for (const n of [0, 60]) {
    const g = new Game({ w, h, map, items: icons(n), factions: ['brood', 'on', 'dawn'], auto: [false, false, false] }), L = g.land, tag = `${map} ${w} ${n}`;
    for (let i = 0; i < L.rock.length; i++) { const x = i % L.cols, y = i / L.cols | 0; assert(L.cells[i] === L.cells[y * L.cols + L.cols - 1 - x] && L.cells[i] === L.cells[(L.rows - 1 - y) * L.cols + x], tag + ' 대칭'); }
    const seen = new Set([L.at(g.fab.x, g.fab.y)]); for (const i of seen) for (const j of [i % L.cols && i - 1, (i + 1) % L.cols && i + 1, i - L.cols, i + L.cols]) if (j > 0 && j < L.rock.length && !L.rock[j]) seen.add(j);
    for (const [k, l] of [['기지', g.ents], ['점령지', g.sites], ['자원', g.nodes]]) for (const e of l) assert(seen.has(L.at(e.x, e.y)), `${tag} ${k}에 걸어갈 수 있다`);
    for (const q of L.gates) assert(q.cells.length >= 6, tag + ' 입구 폭'); for (const i of [0, 1, 2]) assert(g.nodes.filter(m => m.kind === 'mineral' && Math.hypot(m.x - g.own(i, 'core')[0].x, m.y - g.own(i, 'core')[0].y) < 300).length >= 5, tag + ' 기지 자원');
  }
  const g = new Game({ w: 1728, h: 940, map: 'pass', items: icons(12), factions: ['brood', 'on'], auto: [false, false] }), L = g.land, run = t => { for (let i = 0; i < 30 * t; i++) g.step(); }; run(.1);
  const [home, away] = [0, 1].map(i => g.own(i, 'core')[0]), my = L.gates.sort((a, b) => Math.hypot(a.x - home.x, a.y - home.y) - Math.hypot(b.x - home.x, b.y - home.y))[0], out = { x: 864, y: 300 }, in0 = { x: my.x + Math.sign(home.x - my.x) * 110, y: my.y };
  const put = (side, type, p) => { const u = g.spawnUnit(side, type, p.x, p.y); u.scan = 99; return u; }, near = (u, p, r = 40) => Math.hypot(u.x - p.x, u.y - p.y) < r, crossed = [];
  { const u = put(1, 'a', out); g.send([u], 'move', in0.x, in0.y); for (let i = 0; i < 30 * 25 && u.order.t === 'move'; i++) { g.step(); if (L.rock[L.at(u.x, u.y)]) crossed.push(i); } assert(near(u, in0) && !crossed.length, '벽을 돌아 입구로 들어간다'); u.hp = 0; }
  { const u = put(1, 'scout', out); g.send([u], 'move', home.x, home.y + 60); let over = false; for (let i = 0; i < 30 * 12; i++) { g.step(); over ||= !!L.rock[L.at(u.x, u.y)]; } assert(near(u, { x: home.x, y: home.y + 60 }), '날면 바로 간다'); u.hp = 0; }
  { const w = g.own(0, 'worker')[0]; g.sides[0].mineral = 500; g.spawnBld(0, 'forge', home.x, home.y + 130, true); assert(!g.canPlace(0, 'home', my.x, my.y), '입구에는 장벽만'); assert(g.build(w, 'wall', home.x, home.y).includes('입구')); Object.assign(w, { x: in0.x, y: in0.y, ox: undefined }); assert(!g.build(w, 'wall', my.x + 20, my.y - 15)); run(16);
    const wall = g.own(0, 'wall')[0]; assert(wall.done && wall.x === my.x && wall.y === my.y, '입구 한가운데에 꼭 맞게 선다'); assert(!g.canPlace(1, 'wall', my.x, my.y));
    const far = { x: my.x - Math.sign(home.x - my.x) * 110, y: my.y }, mine = put(0, 'b', in0); g.send([mine], 'move', far.x, far.y); run(6); assert(near(mine, far), '내 부대는 지나간다'); mine.hp = 0;
    const spy = put(1, 'worker', far); g.send([spy], 'move', in0.x, in0.y); run(8); assert((spy.x - my.x) * (in0.x - my.x) < 0, '적은 못 지나간다'); spy.hp = 0;
    const foe = put(1, 'c', far); foe.def = { ...foe.def, dmg: 200 }; g.send([foe], 'move', in0.x, in0.y); run(12); assert(wall.hp <= 0 && near(foe, in0), '부수면 지나간다'); foe.hp = 0; }
  { const mud = L.cells.indexOf(2), p = L.mid(mud), u = put(0, 'b', p), v = put(0, 'b', { x: 864, y: 120 }); for (const e of [u, v]) g.send([e], 'move', e.x + 12, e.y); const a = u.x, b = v.x; g.step(); g.step(); assert(u.x - a < (v.x - b) * .7, '늪에서는 느리다'); }
  { const a = put(0, 'a', { x: my.x + Math.sign(home.x - my.x) * 40, y: 380 }), b = put(1, 'b', { x: my.x - Math.sign(home.x - my.x) * 40, y: 380 }); assert.equal(g.nearestFoe(a, 200), null, '벽 너머의 적은 맞붙지 못한다'); assert(g.nearestFoe(b, 200), '쏘는 부대는 벽 너머를 친다'); a.hp = b.hp = 0; }
  { const s = Math.sign(home.x - my.x), w = put(0, 'wurm', { x: my.x + s * 60, y: 380 }), foe = put(1, 'b', { x: my.x - s * 60, y: 380 }); assert(!g.cast([w])); g.step(); assert((w.x - my.x) * s < 0 && !L.rock[L.at(w.x, w.y)], '땅속 습격은 벽을 넘는다'); foe.hp = 0; }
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
if (!only || only === 'rules') { // 공중 부대, 수송, 최후의 무기
  const make = (f, map = null) => { const g = new Game({ w: 1728, h: 940, map, items: icons(12), factions: f, auto: f.map(() => false) }); return [g, t => { for (let i = 0; i < 30 * t; i++) { for (const s of g.sides) s.mineral = s.gas = s.chip = 999; g.step(); } }]; };
  for (const f of F) { const U = FACTIONS[f].units; assert(U.jet.fly && U.jet.dmg && U.van.fly && !U.van.dmg, f); }
  { const [g, run] = make(['dawn', 'on'], 'pass'); run(.1); const van = g.spawnUnit(0, 'van', 864, 470), men = Array.from({ length: 7 }, (_, i) => g.spawnUnit(0, 'a', 820 + i * 14, 500)), pop = g.pop(0).used; for (const m of men) m.scan = 99;
    assert(g.load(g.spawnUnit(0, 'van', 40, 900)), '둘레에 아무도 없다'); assert(!g.load(van)); run(5); assert.equal(van.load.length, VAN.seats, '다섯까지만 탄다'); assert.equal(g.own(0, 'a').length, 2); assert.equal(g.pop(0).used, pop + 2, '탄 부대도 인구를 쓴다'); assert(g.load(van), '자리가 없다');
    const L = g.land, i = L.rock.findIndex((v, i) => v && L.mid(i).x > 1100), p = L.mid(i); assert(!g.drop(van, p.x, p.y)); run(9); assert.equal(g.own(0, 'a').length, 7); assert(g.own(0, 'a').every(u => !L.rock[L.at(u.x, u.y)] && g.byId.get(u.id) === u), '바위 위에 내리면 옆 빈 땅에 선다');
    const w = g.own(0, 'worker')[0]; Object.assign(w, { x: van.x + 90, y: van.y }); const jet = g.spawnUnit(0, 'jet', van.x, van.y); g.smart([w, jet], van.x, van.y); assert(w.order.t === 'board' && jet.order.t !== 'board', '일꾼은 타고 나는 유닛은 못 탄다'); run(4); assert.equal(van.load.length, 1); van.hp = 0; run(.1); assert(!g.own(0, 'worker').includes(w), '격추되면 함께 잃는다'); }
  { const [g, run] = make(['dawn', 'on', 'brood']); run(.1); const w = g.own(0, 'worker')[0]; g.spawnBld(0, 'lab', 700, 160, true); assert(g.build(w, 'pad', 800, 300).includes('연구 필요')); g.learn(0, 'last'); const pad = g.spawnBld(0, 'pad', 800, 300, true); assert.equal(g.unfit(0, 'pad'), '발사대는 하나면 됩니다'); assert(g.launch(pad));
    run(10); const spy = g.spawnUnit(1, 'a', 860, 300); spy.def = { ...spy.def, dmg: 0 }; spy.scan = 99; const f = pad.fuel; run(2); assert(pad.stalled && pad.fuel === f && Story.goal(g).includes('발사대'), '곁에 적이 있으면 멈춘다'); spy.hp = 0; run(ARMS.star.fuel); assert(pad.fuel === 1);
    const van = g.spawnUnit(1, 'van', 1500, 800); van.load = [g.spawnUnit(1, 'a', 1500, 800)]; g.ents = g.ents.filter(e => e !== van.load[0]); const golem = g.spawnUnit(2, 'golem', 1600, 100), held = g.spawnUnit(1, 'b', 900, 400); held.side = 0; held.revert = g.time + 1; assert(!g.launch(pad)); run(1); assert.equal(golem.side, 2, '떠오르는 동안은 아직'); run(16);
    assert(g.ents.every(e => !e.unit || e.side === 0 && e.home === 0) && van.load[0].side === 0, '하늘 아래 모든 유닛이 넘어온다'); assert(held.side === 0 && g.own(1).length && g.own(1).every(e => e.bld), '건물은 그대로'); g.learn(0, 'A1'); const b = g.spawnUnit(1, 'a', 1, 1); g.turn(b, 0); b.def = { ...b.def, form: 'A1' }; g.learn(0, 'A2'); assert.equal(g.skillOf(b), null); assert(g.launch(pad), '다시 채워야 한다'); }
  { const [g, run] = make(['on', 'dawn']); run(.1); const [c, h] = [g.own(0, 'core')[0], g.spawnBld(0, 'home', 700, 200, true)], foe = g.spawnUnit(1, 'a', 1300, 200), mine = { side: 1, def: {}, x: 0, y: 0 }; assert(g.parallel(0)); g.learn(0, 'last'); assert(!g.parallel(0)); assert(g.parallel(0), '한 번에 하나'); run(10); const p = g.sides[0].link.p; g.hurt(mine, h, 5); run(1); assert(g.sides[0].link.p - p < .01, '건물이 맞으면 멈춘다');
    run(20); const q = g.sides[0].link.p; h.hp = 0; run(.1); assert(g.sides[0].link.p < q - ARMS.link.lost + .02, '건물을 잃으면 끊어진다'); run(ARMS.link.time + 8); assert(foe.side === 0 && !g.own(1).some(e => e.unit), '모두 이어지면 해킹'); assert(g.parallel(0).includes('초 뒤')); }
  { const [g, run] = make(['brood', 'dawn']); run(.1); g.learn(0, 'last'); const T = ['golem', 'troll'].map((k, i) => g.spawnUnit(0, k, 700 + i * 60, 300)); assert(g.encircle(0, 900, 480).includes('필요')); T.push(g.spawnUnit(0, 'enkidu', 820, 300)); const at = (x, y) => { const u = g.spawnUnit(1, 'a', x, y); u.def = { ...u.def, dmg: 0, spd: 0 }; u.scan = 1e9; return u; }, inn = at(900, 480), out = at(1400, 200);
    assert(!g.encircle(0, 900, 480)); run(14 + ARMS.ring.hold); assert(inn.side === 0 && out.side === 1, '고리 안의 유닛만 넘어온다'); g.sides[0].cool = 0; assert(!g.encircle(0, 1200, 480)); run(1); T[0].hp = 0; run(.2); assert(!g.sides[0].ring && g.ev.some(e => e.k === 'ringLost'), '셋보다 적으면 끊어진다'); }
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
if (!only || only === 'camp') { // 부트캠프: 빠진 것이 없고, 순서대로 해도 거꾸로 건너뛰어도 모든 훈련을 마칠 수 있다
  globalThis.window = globalThis; require('./game/help.js'); delete globalThis.window;
  const { Camp } = require('./game/camp.js'), { dist } = require('./game/sim.js');
  for (const f of F) for (const P of ['A', 'B']) for (const back of [false, true]) {
    const [w, h] = back ? [1280, 632] : [1728, 940], g = new Game({ w, h, items: icons(12).map(i => ({ ...i, x: i.x * w / 1728, y: i.y * h / 940 })), factions: [f, F.find(o => o !== f)], map: 'river', fog: true, auto: [false, false], level: 'easy', seed: 7 }), c = new Camp(g, P), D = FACTIONS[f], ids = c.list.map(l => l.id);
    for (const k of [...Object.keys(D.units), ...Object.keys(D.blds), ...Object.keys(D.tech)]) if (k !== 'mite' && k !== (P === 'A' ? 'B3' : 'A3')) assert(ids.includes(k), `부트캠프에 없음 ${f} ${k}`);
    for (const id of back ? [...ids].reverse() : ids) {
      c.go(c.at(id)); const l = c.now, own = t => g.own(0, t), ui = { sel: [], menu: false, mode: null }, worker = own('worker')[0], van = own('van')[0], tell = () => {
        if (l.kind === 'look') ui.sel = [c.core]; else if (l.kind === 'train') return g.train(own(/worker|scout/.test(id) ? 'core' : 'forge').find(b => b.done), id);
        else if (/build|dig/.test(l.kind)) { const p = c.spot(id); return g.build(worker, id, p.x, p.y); } else if (l.kind === 'research') return g.research(own('lab')[0], id);
        else if (l.kind === 'gather') { ui.sel = [worker]; g.smart([worker], c.node.x, c.node.y); } else if (l.kind === 'explore') own('scout')[0].order = { t: 'explore' };
        else if (/fight|take/.test(l.kind)) { const p = l.kind === 'take' ? c.site : c.field; g.send(own('a'), 'amove', p.x, p.y); } else if (l.kind === 'load') return g.load(van); else if (l.kind === 'drop') return g.drop(van, c.across.x, c.across.y);
        else if (l.kind === 'skill') { const u = own(l.type)[0], t = c.foes.find(e => e.side); Object.assign(u, { x: t.x + 45, y: t.y }); return g.cast([u]); } else if (l.kind === 'star') return own('pad')[0].fuel >= 1 ? g.launch(own('pad')[0]) : '연료'; else if (l.kind === 'link') return g.parallel(0); else return g.encircle(0, c.field.x, c.field.y);
      };
      const cue = c.hint(ui); assert(cue.text && !/undefined|NaN/.test(JSON.stringify([cue.text, l.title, l.gain, own().map(e => c.info(e))])), `안내가 빔 ${f} ${id}`); if (cue.at) assert(cue.at.x >= 0 && cue.at.x <= w && cue.at.y >= 0 && cue.at.y <= h, `화면 밖 ${id}`);
      let err = '시작 전'; for (let i = 0; i < 30 * 90 && !c.done; i++) { if (err && i % 30 === 0) err = tell(); g.step(); c.tick(ui, g.ev); g.ev.length = 0; }
      assert(c.done, `부트캠프가 막힘 ${f} ${P} ${back ? '거꾸로 ' : ''}${id}: ${err || ''}`);
    }
    assert.equal(g.winner, null); assert.equal(c.fin.size, ids.length);
  }
}
if (!only || only === 'builds') assert.deepEqual(require('./site/buildlog.js'), require('./playbuild.js').logs(), '설명서의 빌드 시각이 규칙과 다르다. node playbuild.js로 다시 잰다');
if (!only || only === 'rules') for (const f of F) { // 설명서의 계통도: 빠진 것이 없고, 칸이 겹치거나 화살표가 다른 칸을 지나지 않는다
  const S = require('./game/sim.js'), { tree, route } = require('./site/tree.js'), D = FACTIONS[f], { w, h, nodes, edges } = tree(S, f), at = Object.fromEntries(nodes.map(n => [n.id, n])), box = n => [n.x - n.w / 2, n.y - n.h / 2, n.x + n.w / 2, n.y + n.h / 2], hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  for (const k of [...Object.keys(D.units), ...Object.keys(D.blds), ...Object.keys(D.tech), ...Object.keys(PROJECT).filter(k => PROJECT[k].f === f), 'deep', 'last', 'up']) assert(at[k], `계통도에 없음 ${f} ${k}`);
  assert.equal(Object.keys(at).length, nodes.length); for (const n of nodes) { const b = box(n); assert(b[0] >= 0 && b[1] >= 0 && b[2] <= w && b[3] <= h, `밖으로 나감 ${n.id}`); for (const o of nodes) if (o !== n && o.in !== n.id && n.in !== o.id) assert(!hit(b, box(o)), `겹침 ${f} ${n.id} ${o.id}`); }
  for (const [a, b] of edges) { let [x, y] = [0, 0]; for (const [, c, v] of route(at[a], at[b]).replace(/^M(\S+) ([^HV]+)/, (_, p, q) => { x = +p; y = +q; return ''; }).matchAll(/([HV])([\d.-]+)/g)) { const [p, q] = c === 'H' ? [+v, y] : [x, +v], s = [Math.min(x, p), Math.min(y, q), Math.max(x, p), Math.max(y, q)]; for (const n of nodes) if (n.id !== a && n.id !== b) assert(!hit(s, box(n)), `화살표가 지나감 ${f} ${a} ${b} ${n.id}`); [x, y] = [p, q]; } }
}
if (!only || only === 'rules') { // 건물 돌아가기: 지상 유닛은 건물과 점령지를 뚫지 못하고 돌아서 간다
  const g = new Game({ w: 1728, h: 940, map: 'plain', items: [], factions: ['brood', 'dawn'], auto: [false, false] }), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), run = (u, x, y, t, into) => { g.send([u], 'move', x, y); let deep = 0; for (let i = 0; i < 30 * t && u.order.t === 'move'; i++) { g.step(); for (const b of g.blocks) deep = Math.max(deep, b.r + u.r * .6 - D(u, b)); } assert(u.order.t === 'idle', `${u.type} 도착한다`); assert(into || D(u, { x, y }) < 6); return deep; };
  const row = [-1, 0, 1].map(i => g.spawnBld(0, 'forge', 560, 250 + i * 72, true)), put = (t, x, y) => { const u = g.spawnUnit(0, t, x, y); u.scan = 99; return u; };
  for (const t of ['a', 'c', 'golem']) { const u = put(t, 460, 250); assert(run(u, 660, 250, 20) < 3, `${t} 나란한 건물을 돌아간다`); u.hp = 0; }
  { const u = put('a', g.fab.x - 90, g.fab.y); assert(run(u, g.fab.x + 90, g.fab.y, 8) < 3, '팹을 돌아간다'); assert(run(u, g.fab.x, g.fab.y, 8, true) < 3, '건물 안을 가리키면 앞에서 멈춘다'); u.hp = 0; }
  { const u = put('jet', 460, 250); assert(run(u, 660, 250, 8) > 20, '하늘로는 넘어간다'); u.hp = 0; }
  { const jet = put('jet', 460, 500), foe = g.spawnUnit(1, 'b', 460, 500); g.smart([put('a', 400, 500)], 460, 500, null); assert.equal(g.ents.at(-1).order.t, 'move', '빈 곳을 누르면 이동'); g.smart([g.ents.at(-1)], 460, 470, foe); assert.equal(g.ents.at(-1).order.id, foe.id, '누른 몸을 친다'); assert(jet && row); }
}
