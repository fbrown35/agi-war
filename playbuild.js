// 상세 설명서의 빌드를 실제 규칙으로 수행한다. `node playbuild.js`는 시각과 인구를 site/buildlog.js에 다시 적는다
const Sim = require('./game/sim.js'), BUILDS = require('./site/builds.js');
function play(S, B, f, key, { foe = f === 'on' ? 'dawn' : 'on', auto = false, level = 'normal', seed = 5, map = 'plain', items = [], limit = 1500 } = {}) {
  const g = new S.Game({ w: 1728, h: 940, map, items, factions: [f, foe], level, seed, auto: [false, auto] }), D = S.FACTIONS[f], s = g.sides[0], log = [], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), base = { ...g.own(0, 'core')[0] };
  const steps = B[f][key].steps, own = t => g.own(0, t), army = () => g.ents.filter(u => u.side === 0 && u.unit && !['worker', 'scout', 'mite'].includes(u.type)), free = () => own('worker').filter(w => w.order.t === 'gather' && !w.carry);
  const cost = ([k, a]) => k === 'build' ? D.blds[a].cost : k === 'dig' || k === 'train' || k === 'bot' ? D.units[a].cost : k === 'research' ? g.spec(a, 0).cost : [0, 0];
  const place = t => { const w = free()[0]; if (!w) return; for (let i = 0; i < 200; i++) { const a = g.rand() * 7, d = 85 + g.rand() * (80 + i * 2), p = { x: base.x + Math.cos(a) * d, y: base.y + Math.sin(a) * d }; if (!g.build(w, t, p.x, p.y)) return true; } };
  let i = 0, n = 0, busy = null, make = null, most = 90, turn = 0, go = false, homes = 0;
  const note = (k, a, c, step) => { const p = g.pop(0); log.push([Math.round(g.time), p.used, p.cap, k, a, c, step]); };
  while (g.time < limit && g.winner === null && (auto || i < steps.length)) {
    g.step(); g.ev.length = 0; if (Math.round(g.time * 30) % 6) continue;
    const st = steps[i], p = g.pop(0), core = own('core').find(c => c.done), forges = own('forge').filter(b => b.done), lab = own('lab').find(b => b.done);
    for (const w of own('worker')) if (w.order.t === 'idle') g.gatherNear(w, 'mineral');
    for (const b of g.own(0)) if (b.bld && !b.done && !own('worker').some(w => w.order.id === b.id && w.order.t === 'raise')) { const w = free()[0]; if (w) w.order = { t: 'raise', id: b.id }; }
    if (own('worker').length + (core ? core.queue.length : 0) < B[f].workers && core && !core.queue.length) g.train(core, 'worker');
    if (busy) { if (busy.t === 'home' ? own('home').length > homes : own(busy.t).length >= busy.n) { if (busy.t === 'home') note('build', 'home', ++homes, -1); else { note(busy.k, busy.t, busy.n, i); i++; } busy = null; } else if (busy.w.order.t !== 'build') { busy = null; } continue; }
    const left = p.cap - p.used, build = (t, k, n) => { const w0 = new Set(own('worker').filter(w => w.order.t === 'build')); if (g.canPay(0, D.blds[t].cost) && place(t)) busy = { t, k, n, w: own('worker').find(w => w.order.t === 'build' && !w0.has(w)) }; };
    if (left <= (forges.length > 1 ? 7 : 3) && p.cap < 90 && !own('home').some(b => !b.done) && (own('forge').length || left < 2)) { build('home', 'build', 0); continue; }
    let wait = false; // 지금 살 수 있는 순서인데 돈만 모자란가
    if (st) { const [k, a, c] = st, done = () => { note(k, a, c, i); i++; n = 0; };
      if (k === 'make') { make = a; most = c || 90; done(); }
      else if (k === 'gas') { const on = own('worker').filter(w => w.order.kind === 'gas').length, w = free().find(w => w.order.kind === 'mineral'); if (on >= c) done(); else if (w) g.gatherNear(w, 'gas', base); }
      else if (k === 'build') { if (own(a).length >= c) i++; else if (!D.blds[a].need || g.has(0, D.blds[a].need)) { wait = true; build(a, k, c); } }
      else if (k === 'dig') { if (own(a).length) i++; else if (!g.digs(0, a)) { wait = true; build(a, k, c); } }
      else if (k === 'research') { if (lab && !g.locked(0, a) && !lab.queue.length) { wait = true; if (!g.research(lab, a)) done(); } }
      else if (k === 'train' || k === 'bot') { const b = (a === 'scout' ? [core] : forges).filter(Boolean).sort((x, y) => x.queue.length - y.queue.length)[0]; if (b && !g.barred(0, a)) { wait = true; if (!g.train(b, a) && ++n >= c) done(); } }
      else if (k === 'take') { const u = army(); if (u.length >= c) { const t = g.sites.filter(o => o.kind === a).sort((x, y) => dist(x, base) - dist(y, base))[0]; g.send(u.slice(0, c), 'amove', t.x, t.y); done(); } }
      else if (k === 'attack') { if (army().length >= c) { go = true; done(); } }
    }
    const r = wait ? cost(st) : [0, 0];
    if (make && p.used < most) for (const b of forges) if (b.queue.length < 2) for (let j = 0; j < make.length; j++) { const t = make[(turn + j) % make.length], q = D.units[t].cost; if (s.mineral - q[0] >= r[0] && (!q[1] || s.gas - q[1] >= r[1]) && !g.train(b, t)) { turn++; break; } }
    if (go || auto) { for (const u of own('scout')) if (u.order.t === 'idle') u.order = { t: 'explore' }; const t = g.ents.filter(e => e.side === 1 && e.bld && !e.def.wall).sort((x, y) => dist(x, base) - dist(y, base))[0], hit = g.ents.find(e => e.side === 1 && e.unit && dist(e, base) < 330), idle = army().filter(u => u.order.t === 'idle');
      if (hit) g.send(idle, 'amove', hit.x, hit.y); else if (go && t && idle.length > 4) g.send(g.ents.filter(u => u.side === 0 && u.unit && u.order.t === 'idle' && !['worker', 'scout'].includes(u.type)), 'amove', t.x, t.y); if (auto) g.cast(army().filter(u => u.foe && g.skillOf(u))); }
  }
  return { log, w: g.winner, t: g.time, i };
}
const logs = () => Object.fromEntries(Object.keys(BUILDS).map(f => [f, Object.fromEntries(['std', 'rush'].map(k => { const r = play(Sim, BUILDS, f, k); if (r.i < BUILDS[f][k].steps.length) throw Error(`${f} ${k} 빌드가 ${r.i}번째 순서에서 멈춤`); return [k, r.log]; }))]));
module.exports = { play, logs };
if (require.main === module) require('fs').writeFileSync(__dirname + '/site/buildlog.js', '// playbuild.js가 만든 파일. [초, 쓴 인구, 인구 한도, 할 일, 대상, 수, 순서 번호(-1은 인구 건물)]\n(function (r, L) { if (typeof module !== "undefined") module.exports = L; else r.BUILD_LOG = L; })(typeof window !== "undefined" ? window : globalThis, ' + JSON.stringify(logs()) + ');\n');
