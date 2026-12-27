// 부트캠프. 종족마다 모든 유닛과 건물, 연구를 하나씩 따라 해 본다. 화면을 모르므로 Node에서도 돈다.
// 화면은 고른 것과 열린 메뉴(ui)를 넘기고, 다음에 할 동작 하나(hint)를 받아 고스트로 그린다.
(function (root) {
  'use strict';
  const S = typeof module !== 'undefined' ? require('./sim.js') : root.Sim;
  const { FACTIONS, CHIP, elite, TITANS, ROBOTS, TECH, SKILLS, PROJECT, DEEP, LAST, ARMS, VAN, UPGRADE, SITES, fights, dist } = S;
  const KEYS = 'QWERTYUG', FAST = 6, MAIN = { brood: 'A', on: 'B', dawn: 'B' }, PROJ = { brood: 'mind', on: 'rsi', dawn: 'seal' };
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); }, eul = w => josa(w, '을', '를'), iga = w => josa(w, '이', '가');
  const BLD = {
    core: '일꾼과 정찰 유닛을 만들고 자원을 받습니다. 하나 더 지으면 먼 자원도 캘 수 있습니다.', home: '유닛을 만들 수 있는 인구 한도가 늘어납니다.', forge: '전투 부대를 만들 수 있고, 연구 건물과 방어 건물, 장벽이 열립니다.',
    lab: '큰 부대와 공격 유닛이 열리고, 부대의 몸과 기술을 바꾸는 연구를 할 수 있습니다.', tower: '다가오는 적을 스스로 공격합니다. 입구 안쪽에 둡니다.', wall: '적의 지상 부대는 부숴야 지나가고 내 부대는 그대로 지나갑니다.', pad: '연료가 차면 스타쉽을 쏩니다. 옆에 적이 있으면 연료가 멈춥니다.',
  };
  const PLACE = ['core', 'home', 'forge', 'lab', 'tower', 'wall', 'pad'];

  // 한 종족의 훈련 목록. id는 유닛, 건물, 연구의 이름이거나 동작 이름이다
  function lessons(f, P) {
    const F = FACTIONS[f], U = F.units, B = F.blds, O = P === 'A' ? 'B' : 'A', role = (root.HELP && root.HELP.role[f]) || {}, tips = (root.HELP && root.HELP.tips[f]) || {}, out = [];
    const add = (ch, kind, id, title, gain, need = [], more = {}) => out.push({ ch, kind, id, title, gain, need, ...more });
    const train = (ch, t, need = []) => add(ch, 'train', t, `${U[t].name} 만들기`, role[t] || U[t].text + '.', need);
    const build = (ch, b, need = []) => add(ch, 'build', b, `${B[b].name} 짓기`, BLD[b], need);
    const tech = (ch, k, need) => { const t = F.tech[k]; add(ch, 'research', k, `${t.name} 연구`, `${t.text}. ${tips[k] || ''}`, need); };
    const skill = (ch, k, type, id, need) => add(ch, 'skill', id, `${SKILLS[k].name} 쓰기`, `${josa(U[type].name, '은', '는')} D로 이 기술을 씁니다. ${SKILLS[k].cool}초마다 다시 쓸 수 있습니다.`, need, { skill: k, type });
    add('기본', 'look', 'look', `${B.core.name} 살펴보기`, '고른 것에 따라 아래 단추가 바뀝니다. 이 카드 아래쪽에는 지금 고른 것이 무엇을 할 수 있고 무엇을 만들 수 있는지 나옵니다.');
    train('기본', 'worker'); add('기본', 'gather', 'mineral', '미네랄 캐기', '파일은 미네랄입니다. 건물과 유닛에 모두 듭니다. 한 파일에서 셋까지 함께 캡니다.'); add('기본', 'gather', 'gas', '가스 캐기', '폴더는 가스입니다. 연구와 강한 유닛에 듭니다. 실전에서는 일꾼 셋을 보냅니다.');
    build('기본', 'home'); train('기본', 'scout'); add('기본', 'explore', 'explore', '자동 정찰', '못 본 곳을 스스로 찾아다닙니다. 상대 건물은 한 번 보면 지도에 남습니다.', ['scout']);
    build('전투', 'forge'); train('전투', 'a', ['forge']); train('전투', 'b', ['forge']); add('전투', 'fight', 'fight', '공격하며 이동', '가다가 만나는 적과 싸웁니다. 공격할 때는 늘 이것을 씁니다. 그냥 오른쪽 클릭은 싸우지 않고 이동만 합니다.', ['a']);
    add('전투', 'take', 'take', f === 'brood' ? '발전소 먹기' : '발전소 차지하기', f === 'brood' ? '먹은 자리마다 자원과 미니버그가 생기고 지능 연구가 빨라집니다.' : '전기가 들어와 생산과 연구가 빨라집니다.', ['a']);
    build('전투', 'tower', ['forge']); build('전투', 'wall', ['forge']); build('전투', 'lab', ['forge']); train('전투', 'c', ['forge', 'lab']); build('전투', 'core');
    const use = (p, need) => skill('변신', F.tech[p + 2].skill, F.tech[p + 1].type, 'use' + p + 2, [p + 2, F.tech[p + 1].type, ...need]);
    tech('변신', P + 1, ['lab']); tech('변신', P + 2, [P + 1]); use(P, []); add('변신', 'research', 'up', F.up, `모든 무기의 공격력이 ${UPGRADE.step * 100}% 오릅니다. ${UPGRADE.max}번까지 할 수 있습니다.`, ['lab']);
    if (f !== 'brood') add('변신', 'research', PROJ[f], PROJECT[PROJ[f]].name, `${PROJECT[PROJ[f]].note}. 실전에서는 적이 연구 건물 옆에 오면 멈춥니다.`, [P + 2]);
    tech('변신', P + 3, f === 'brood' ? [P + 2] : [PROJ[f]]); tech('변신', O + 1, ['lab']); tech('변신', O + 2, [O + 1]); use(O, []);
    train('하늘', 'jet', ['forge', 'lab']); train('하늘', 'van', ['forge']); add('하늘', 'load', 'load', '부대 태우기', `주변의 지상 부대를 ${VAN.seats}기까지 태웁니다. 부대를 고르고 수송 유닛을 오른쪽 클릭해도 탑니다.`, ['van']); add('하늘', 'drop', 'drop', '벽 너머에 내리기', '바위와 강, 장벽을 넘어 상대의 뒤를 칩니다. 떨어지면 탄 부대도 함께 잃습니다.', ['van']);
    for (const k in elite(f)) train(f === 'brood' ? '오염을 먹는 것들' : '칩', k, ['forge']); out.filter(l => CHIP[l.id]).forEach(l => l.gain += ' 실전에서는 두 회사까지만 계약할 수 있습니다.');
    if (U.grok) train('칩', 'grok', ['forge', 'lab', PROJ[f]]);
    add('마지막 부대', 'research', 'deep', `${DEEP.name[f]} 연구`, DEEP.text[f] + '.', [P + 3]);
    if (f === 'brood') {
      for (const t in TITANS) add('마지막 부대', 'dig', t, `${U[t].name} 캐기`, `${U[t].text}. 지능이 태어나면 ${U[t].wit}.`, ['deep']);
      skill('마지막 부대', 'burrow', 'wurm', 'usewurm', ['wurm']); add('마지막 부대', 'research', 'mind', PROJECT.mind.name, '거대 생물이 스스로 사냥감을 고르고 기술을 쓰며 사람의 말을 합니다.', ['deep']);
      for (const t in TITANS) if (U[t].mind) skill('마지막 부대', U[t].mind, t, 'use' + t, ['mind', t]);
    } else for (const t of ROBOTS) { train('마지막 부대', t, ['forge', 'deep']); if (U[t].skill) skill('마지막 부대', U[t].skill, t, 'use' + t, [t]); }
    add('최후의 무기', 'research', 'last', `${LAST.name[f]} 연구`, LAST.text[f] + '.', [f === 'brood' ? 'mind' : 'deep']);
    if (f === 'dawn') { build('최후의 무기', 'pad', ['last']); add('최후의 무기', 'star', 'star', '스타쉽 발사', '스타링크가 지나간 곳의 적 유닛이 모두 내 편이 됩니다. 건물은 넘어오지 않습니다.', ['pad']); }
    else if (f === 'on') add('최후의 무기', 'link', 'link', ARMS.link.name, '모든 건물이 이어지면 적의 모든 유닛을 해킹합니다. 실전에서는 건물이 맞으면 멈춥니다.', ['last']);
    else add('최후의 무기', 'ring', 'ring', ARMS.ring.name, `거대 생물 ${ARMS.ring.need}마리 이상이 적을 둘러싸고 버티면 안에 있는 적이 모두 내 편이 됩니다.`, ['last', 'golem', 'enkidu', 'troll']);
    return out;
  }
  // 어떤 훈련으로 건너뛰어도 되도록 먼저 있어야 할 것
  const before = (f, P) => { const O = P === 'A' ? 'B' : 'A', p = PROJ[f]; return { lab: ['forge'], [P + 1]: ['lab'], [P + 2]: [P + 1], [P + 3]: f === 'brood' ? [P + 2] : [p], [O + 1]: ['lab'], [O + 2]: [O + 1], deep: [P + 3], [p]: f === 'brood' ? ['deep'] : [P + 2], last: f === 'brood' ? ['mind'] : ['deep'], pad: ['last'] }; };

  class Camp {
    constructor(g, path) {
      const f = g.sides[0].f; Object.assign(this, { g, f, me: g.sides[0], fin: new Set(), i: 0, foes: [] }); this.core = g.own(0, 'core')[0]; this.enemy = g.own(1, 'core')[0];
      const pop = g.pop.bind(g); g.pop = side => { const p = pop(side); return side === 0 ? { used: p.used, cap: Math.max(p.cap, p.used + (this.i > this.at('home') ? 20 : 6)) } : p; }; // 인구가 차서 훈련이 막히지 않게
      this.reveal(this.core, 460); this.yard = this.open(); this.choose(path || MAIN[f]); this.go(0);
    }
    at(id) { return this.list.findIndex(l => l.id === id); }
    get now() { return this.list[this.i]; }
    choose(P) { this.path = P; this.me.main = P; this.list = lessons(this.f, P); this.pre = before(this.f, P); }
    // 첫 계통 연구 앞에서만 다른 계통으로 바꿀 수 있다
    get fork() { return this.now.id === this.path + 1 && !this.done && !['A1', 'B1'].some(k => this.me.tech.has(k)) && !this.g.own(0, 'lab').some(l => l.queue.length); }
    swap() { this.choose(this.path === 'A' ? 'B' : 'A'); this.go(this.at(this.path + 1)); }
    reveal(p, r) { const { cols, rows, seen } = this.g.fog, C = S.CELL; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (Math.hypot((i + .5) * C - p.x, (j + .5) * C - p.y) < r) seen[j * cols + i] = 1; }
    has(k) { const g = this.g, m = this.me; return this.me.def.tech[k] || k === 'deep' || k === 'last' ? m.tech.has(k) : PROJECT[k] ? m[PROJECT[k].done] : this.me.def.units[k] ? g.own(0, k).some(u => u.unit) : g.has(0, k); }
    // 필요한 것이 없으면 갖춰 준다
    grant(k) {
      for (const n of this.pre[k] || []) this.grant(n); if (this.has(k)) return; const g = this.g, c = this.core;
      for (const l of g.own(0, 'lab')) if (l.queue[0] === k) { l.queue.length = 0; l.qt = 0; }
      if (this.me.def.tech[k] || k === 'deep' || k === 'last') g.learn(0, k); else if (PROJECT[k]) g.finish(0, k);
      else if (this.me.def.units[k]) { const a = g.nextId * 1.7; g.spawnUnit(0, k, c.x + Math.cos(a) * 80, c.y + Math.sin(a) * 80); }
      else { const p = this.spot(k); g.spawnBld(0, k, p.x, p.y, true); }
    }
    ring(c, from, to, ok) { // 기지에서 가까운 곳부터, 지도 가운데 쪽부터 훑는다
      const { w, h } = this.g, face = Math.atan2(h / 2 - c.y, w / 2 - c.x); for (let d = from; d < to; d += 14) for (let k = 0; k < 28; k++) { const a = face + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * .225, p = { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d }; if (ok(p)) return p; }
    }
    open() { // 표적을 세울 빈터. 연구 건물과 발사대를 막지 않게 떨어뜨린다
      const g = this.g, fit = far => p => p.x > 70 && p.y > 70 && p.x < g.w - 70 && p.y < g.h - 60 && !g.wild(p, 50) && g.clear(this.core, p) && g.sites.every(s => dist(s, p) > SITES[s.kind].zone + 20) && g.ents.every(b => !b.bld || dist(b, p) > (/lab|pad/.test(b.type) ? S.GUARD_R + 60 : b.r + far));
      return this.ring(this.core, 270, 700, fit(90)) || this.ring(this.core, 200, 900, fit(50)) || { x: g.w / 2, y: g.h / 2 };
    }
    spot(type) {
      const g = this.g; if (type === 'wall') return g.land.gates.filter(q => !g.ents.some(e => e.gate === q)).sort((a, b) => dist(a, this.core) - dist(b, this.core))[0];
      const far = /lab|pad/.test(type) ? S.GUARD_R + 65 : 95, free = p => g.canPlace(0, type, p.x, p.y) && g.clear(this.core, p, 0); // 표적이 설 자리는 비워 둔다
      return this.ring(this.core, 90, 420, p => free(p) && dist(p, this.yard) > far && g.nodes.every(n => dist(n, p) > 62)) || this.ring(this.core, 80, 900, p => free(p) && dist(p, this.yard) > far) || this.ring(this.core, 80, 1400, free);
    }
    dummies(n, hp) {
      const g = this.g, p = this.open(), D = this.enemyDef = g.sides[1].def.units.a; this.field = p; this.reveal(p, 230);
      for (let i = 0; i < n; i++) { const u = g.spawnUnit(1, 'a', p.x, p.y + (i - (n - 1) / 2) * 46); u.def = { ...D, hp, dmg: 0, spd: 0 }; u.max = u.hp = hp; u.scan = 1e9; u.pop = 0; this.foes.push(u); }
    }
    away(l) { for (const u of l) { u.hp = 0; this.g.byId.delete(u.id); } this.g.ents = this.g.ents.filter(e => !l.includes(e)); }
    closed(id) { return this.at(id) < 0 || this.list[this.at(id)].kind === 'research' && (id === 'up' ? this.me.up >= UPGRADE.max : this.has(id)); }
    go(i) {
      const g = this.g; this.away(this.foes.filter(u => u.side)); this.foes = []; this.i = i; this.done = false; this.cue = null; this.place = null; this.hit = false; g.waves.length = 0; this.me.ring = this.me.link = null; const l = this.now; // 앞 훈련의 물결이 새 표적을 돌려세우지 않게
      for (const n of l.need) this.grant(n);
      if (l.kind === 'dig' || l.id === 'grok' || l.id === 'pad') this.away(g.own(0, l.id)); // 하나뿐인 것은 다시 만들 수 있게 비운다
      this.from = g.nextId; this.up = this.me.up; this.turned = this.me.turned;
      const troops = (n, t = 'a') => { while (g.own(0, t).length < n) { const a = g.nextId, c = this.core; g.spawnUnit(0, t, c.x + Math.cos(a) * 85, c.y + Math.sin(a) * 85); } return g.own(0, t).slice(0, n); };
      const D = this.me.def, foot = ['a', 'b', 'c'].find(t => !Object.keys(D.tech).some(k => D.tech[k].type === t && D.tech[k].form && D.tech[k].form.fly && this.me.tech.has(k))); // 변신해 날게 된 부대는 타지 못한다
      if (l.kind === 'gather') { const busy = n => g.own(0, 'worker').filter(u => u.order.id === n.id).length; this.node = g.nodes.filter(n => n.kind === l.id).sort((a, b) => dist(a, this.core) + busy(a) * 90 - dist(b, this.core) - busy(b) * 90)[0]; }
      if (l.kind === 'fight') { troops(3); this.dummies(3, 60); }
      if (l.kind === 'take') { troops(3); this.site = g.sites.filter(s => SITES[s.kind].power && !s.dead).sort((a, b) => (a.side === 0) - (b.side === 0) || dist(a, this.core) - dist(b, this.core))[0]; if (this.site.side === 0) this.site.side = null; this.reveal(this.site, 150); }
      if (l.kind === 'skill') { this.dummies(3, 4000); for (const u of g.own(0, l.type)) { u.sk = 0; if (l.skill === 'mend') u.hp = u.max * .4; } }
      if (/load|drop/.test(l.kind)) {
        const v = g.own(0, 'van')[0], c = this.core; if (l.kind === 'load') { if (v.load && v.load.length) g.unload(v); const p = this.open(); Object.assign(v, p, { order: { t: 'idle' } }); troops(4, foot).forEach((u, i) => Object.assign(u, { x: p.x + (i % 2 ? 60 : -60), y: p.y + (i < 2 ? 34 : -34), order: { t: 'idle' }, ox: undefined, rt: null })); }
        else { if (!v.load || !v.load.length) { v.load = troops(3, foot); for (const u of v.load) g.byId.delete(u.id); g.ents = g.ents.filter(e => !v.load.includes(e)); } const face = { x: g.w / 2 + Math.sign(g.w / 2 - c.x) * 110, y: c.y + (g.h / 2 - c.y) * .35 }; this.across = face; this.reveal(face, 200); }
      }
      if (/star|link|ring/.test(l.kind)) this.dummies(5, 400);
      if (l.kind === 'ring') for (const u of g.own(0)) if (u.unit && u.def.titan) u.stun = 0;
      if (l.id === 'wall') { const q = this.spot('wall'); if (q) this.reveal(q, 150); else { const w = g.own(0, 'wall')[0]; this.away([w]); } }
      if (l.id === 'pad') this.me.cool = 0;
    }
    // 화면이 한 번 그려질 때마다. ev는 그동안 일어난 일
    tick(ui, ev = []) {
      const g = this.g, m = this.me, l = this.now; m.mineral = Math.max(m.mineral, 700); m.gas = Math.max(m.gas, 500); m.chip = Math.max(m.chip, 9); g.deals = {}; this.enemy.hp = this.enemy.max;
      const hurry = (o, k, max) => { const was = o['_' + k] ?? 0; if (o[k] > was) o[k] = Math.max(o[k], Math.min(max, o[k] + (o[k] - was) * (FAST - 1))); o['_' + k] = o[k]; };
      for (const b of g.own(0)) if (b.bld) { if (!b.done) { hurry(b, 'prog', .99); if (b.prog > .9) b.hp = b.max; } const q = b.queue[0]; if (q) hurry(b, 'qt', (m.def.units[q] || g.spec(q, 0)).time - .02); else b._qt = 0; if (b.type === 'pad') hurry(b, 'fuel', 1); }
      if (m.link) hurry(m.link, 'p', .99);
      for (const u of this.foes) { if (u.side === 0 && u.home === 0 && u.def.spd === 0) { u.def = this.enemyDef; u.hp = u.max = u.def.hp; u.scan = 0; u.pop = u.def.pop; } else if (l.kind === 'skill') u.hp = u.max; }
      if (l.kind === 'skill' && !this.done && !this.foes.some(u => u.side && g.byId.has(u.id))) this.dummies(3, 4000);
      if (ev.some(e => e.t === 'cast' && e.side === 0 && e.k === (l.kind === 'drop' ? 'drop' : l.skill))) this.hit = true;
      if (!this.done && this.passed(ui)) { this.done = true; this.fin.add(l.id); return true; }
    }
    passed(ui) {
      const g = this.g, l = this.now, own = t => g.own(0, t);
      switch (l.kind) {
        case 'look': return ui.sel.includes(this.core);
        case 'train': case 'dig': return own(l.id).some(u => u.unit && u.id >= this.from);
        case 'build': return own(l.id).some(b => b.done && b.id >= this.from);
        case 'research': return l.id === 'up' ? this.me.up > this.up : !!this.has(l.id);
        case 'gather': return ui.sel.some(u => u.type === 'worker' && (l.id === 'gas' ? u.order.kind === 'gas' : u.order.id === this.node.id));
        case 'explore': return own('scout').some(u => u.order.t === 'explore');
        case 'fight': return !g.ents.some(e => this.foes.includes(e));
        case 'take': return this.site.side === 0;
        case 'load': return own('van').some(v => v.load && v.load.length);
        case 'skill': case 'drop': return this.hit;
        default: return this.me.turned > this.turned;
      }
    }
    // 지금 할 동작 하나. at: 클릭할 곳, btn: 어느 단추, key: 누를 자판, bld: 놓을 건물, wait: 기다리는 중
    hint(ui) {
      if (this.done) return { key: 'Enter', text: '다음 훈련으로 넘어갑니다' };
      const g = this.g, l = this.now, own = t => g.own(0, t), D = this.me.def, first = ui.sel.find(e => e.side === 0), { menu, mode } = ui;
      const click = (o, text, key) => ({ at: o, btn: 'left', text, key }), key = (k, text) => ({ key: k, text }), back = () => key('Esc', '이 단계에는 필요 없는 선택입니다. 되돌립니다');
      const grab = (t, k) => { const u = own(t).filter(e => e.unit || e.done).sort((a, b) => dist(a, this.core) - dist(b, this.core))[0]; if (u && u.unit && g.ents.some(e => e !== u && e.unit && dist(e, u) < 3)) u.x += 14; /* 똑같은 자리에 겹치면 클릭으로 고를 수 없다 */ return u ? click(u, `${eul(u.def.name)} 클릭합니다${k ? `. ${k}를 눌러도 됩니다` : ''}`, k) : { wait: true, text: '잠시 기다립니다' }; };
      const wrong = ok => mode && !ok ? back() : null, picked = t => first && first.type === t, worker = () => ui.sel.some(u => u.side === 0 && u.type === 'worker') && !first.bld;
      const place = (b, step) => { // 일꾼, 메뉴, 건물, 놓을 자리의 네 동작
        if (mode && mode.build === b) { if (!this.place || this.place.b !== b || b !== 'wall' && !g.canPlace(0, b, this.place.x, this.place.y)) this.place = { b, ...this.spot(b) }; return { at: this.place, btn: 'left', bld: b, text: `빛나는 자리에 ${eul(D.blds[b].name)} 놓습니다` }; }
        return wrong() || (!worker() ? grab('worker') : step);
      };
      switch (l.kind) {
        case 'look': return click(this.core, `${eul(this.core.def.name)} 클릭합니다. V를 눌러도 됩니다`, 'V');
        case 'train': {
          const home = /worker|scout/.test(l.id) ? 'core' : 'forge', b = own(home).find(b => b.queue.includes(l.id)); if (b) return { wait: true, ghost: { u: l.id, at: b }, text: `${iga(D.units[l.id].name)} 나오는 중입니다` };
          const bad = wrong(); if (bad) return bad; if (!picked(home)) return { ...grab(home, home === 'core' ? 'V' : undefined) }; const wings = /jet|van/.test(l.id), bot = ROBOTS.includes(l.id), want = wings ? 'air' : bot;
          if (menu && menu !== want) return back(); if (want && !menu) return wings ? key('F', '공중 유닛을 펼칩니다') : key('B', '로봇 네 종류를 펼칩니다');
          const order = wings ? ['jet', 'van'] : bot ? ROBOTS : home === 'core' ? ['worker', 'scout'] : ['a', 'b', 'c', ...Object.keys(elite(this.f)), 'grok'];
          return { ...key(KEYS[order.indexOf(l.id)], `${eul(D.units[l.id].name)} 만듭니다`), ghost: { u: l.id, at: first } };
        }
        case 'build': case 'dig': {
          const dig = l.kind === 'dig', b = l.id, name = D.blds[b].name, up = own(b).find(e => e.bld && !e.done); if (up) { if (g.own(0, 'worker').some(w => w.order.id === up.id)) return { wait: true, ghost: dig && { u: b, at: up }, text: `${eul(name)} ${dig ? '캐는' : '짓는'} 중입니다` }; return worker() ? { at: up, btn: 'right', text: '오른쪽 클릭하면 이어서 짓습니다' } : grab('worker'); }
          if (own('worker').some(w => w.order.t === 'build' && w.order.type === b)) return { wait: true, text: '일꾼이 가고 있습니다' };
          const want = dig ? 'dig' : true, i = dig ? Object.keys(TITANS).indexOf(b) : PLACE.indexOf(b);
          return place(b, menu && menu !== want ? back() : !menu ? dig ? key('T', '캘 수 있는 거대 생물을 펼칩니다') : key('B', '지을 수 있는 건물을 펼칩니다') : key(b === 'pad' ? 'G' : KEYS[i], `${eul(dig ? D.units[b].name : name)} 고릅니다`));
        }
        case 'research': {
          const q = own('lab').find(b => b.queue.length); if (q) return { wait: true, text: q.queue[0] === l.id ? '연구하는 중입니다' : '다른 연구가 끝나기를 기다립니다' };
          const t = D.tech[l.id]; return wrong() || (!picked('lab') ? grab('lab') : { ...key(t ? l.id[0] === 'A' ? 'Q' : 'W' : { up: 'E', deep: 'T', last: 'U' }[l.id] || 'R', `${eul(t ? t.name : l.id === 'up' ? D.up : PROJECT[l.id] ? PROJECT[l.id].name : (l.id === 'deep' ? DEEP : LAST).name[this.f])} 연구합니다`), ghost: t && t.form ? { u: t.type, form: l.id, name: t.form.name, at: first } : undefined });
        }
        case 'gather': return wrong() || (menu ? back() : !worker() ? grab('worker') : { at: this.node, btn: 'right', text: l.id === 'gas' ? '폴더를 오른쪽 클릭합니다' : '빛나는 파일을 오른쪽 클릭합니다' });
        case 'explore': return wrong() || (!picked('scout') ? grab('scout', 'C') : key('F', '스스로 돌아다니게 합니다'));
        case 'fight': case 'take': {
          const t = l.kind === 'take' ? this.site : this.foes.find(u => g.ents.includes(u)) || this.field, name = l.kind === 'take' ? SITES[t.kind].name : '표적', army = own().filter(fights), busy = army.some(u => u.order.t === 'amove' && dist(u.order, t) < 80 || dist(u, t) < (l.kind === 'take' ? 70 : 60));
          if (mode && mode.amove) return { at: t, btn: 'left', text: `${eul(name)} 클릭합니다` }; if (mode) return back(); if (busy) return { wait: true, text: l.kind === 'take' ? '도착해서 5초 있으면 차지합니다' : '부대가 싸우러 갑니다' };
          return ui.sel.some(u => u.side === 0 && fights(u)) ? key('A', '공격 이동을 고릅니다') : key('X', '전투 부대를 모두 고릅니다');
        }
        case 'skill': {
          const u = ui.sel.find(e => e.side === 0 && e.type === l.type); if (mode) return back(); if (!u) return grab(l.type);
          if (u.sk > g.time) return { wait: true, text: '기술이 다시 준비되는 중입니다' };
          const t = this.foes.filter(e => e.side).sort((a, b) => dist(a, u) - dist(b, u))[0], foe = SKILLS[l.skill].foe, d = t ? dist(t, u) : 0;
          if (foe && t && d - t.r > foe * .8) return u.order.t === 'move' ? { wait: true, text: '표적 옆으로 가는 중입니다' } : { at: { x: t.x + (u.x - t.x) / d * 50, y: t.y + (u.y - t.y) / d * 50 }, btn: 'right', text: '표적 바로 앞을 오른쪽 클릭해 다가갑니다' };
          return key('D', `${eul(SKILLS[l.skill].name)} 씁니다`);
        }
        case 'load': return wrong() || (own().some(u => u.unit && u.order.t === 'board') ? { wait: true, text: '부대가 타는 중입니다' } : !picked('van') ? grab('van') : key('E', '주변의 부대를 태웁니다'));
        case 'drop': return own('van').some(v => v.order.t === 'drop') ? { wait: true, text: '강을 넘어가는 중입니다' } : mode && mode.drop ? { at: this.across, btn: 'left', text: '강 너머 빛나는 곳을 클릭합니다' } : wrong() || (!ui.sel.some(v => v.type === 'van' && v.load && v.load.length) ? grab('van') : key('R', '내릴 곳을 고릅니다'));
        case 'star': { const p = own('pad')[0]; return g.waves.length || p && p.flown ? { wait: true, text: '스타링크가 퍼지는 중입니다' } : wrong() || (!picked('pad') ? grab('pad') : p.fuel >= 1 ? key('R', '스타쉽을 쏩니다') : { wait: true, text: `연료를 채우는 중입니다 ${(p.fuel || 0) * 100 | 0}%` }); }
        case 'link': return this.me.link || g.waves.length ? { wait: true, text: '건물을 잇는 중입니다' } : this.me.cool > g.time ? { wait: true, text: '다시 준비되는 중입니다' } : wrong() || (!picked('core') ? grab('core', 'V') : key('E', '모든 건물을 잇습니다'));
        default: { const T = ui.sel.some(u => u.side === 0 && u.unit && u.def.titan); return this.me.ring || g.waves.length ? { wait: true, text: '둘러싸고 버티는 중입니다' } : mode && mode.ring ? { at: this.field, btn: 'left', text: '적 한가운데를 클릭합니다' } : wrong() || (!T ? grab('golem') : key('E', '마인드 링을 고릅니다')); }
      }
    }
    // 고른 것이 무엇을 하고, 무엇을 만들고 열 수 있는지
    info(e) {
      if (!e) return null; const g = this.g, D = this.me.def, f = this.f, role = (root.HELP && root.HELP.role[f]) || {}; if (!e.def) return null;
      if (e.side !== 0) return { name: e.def.name, text: '상대의 것입니다.', rows: [] };
      const unit = t => ({ id: t, u: t, name: D.units[t].name, text: role[t] || D.units[t].text + '.', lock: g.barred(0, t) }), tech = k => { const t = D.tech[k]; return { id: k, u: t.type || D.tech[k[0] + 1].type, form: t.form ? k : k[0] + 1, name: t.name, text: t.text, lock: this.has(k) ? null : g.locked(0, k), done: this.has(k) }; };
      const other = (id, name, text) => ({ id, name, text, lock: id === 'up' || this.has(id) ? null : g.locked(0, id), done: id !== 'up' && this.has(id) }), bld = b => ({ id: b, b, name: D.blds[b].name, text: BLD[b], lock: D.blds[b].need && !g.has(0, D.blds[b].need) ? D.blds[D.blds[b].need].name + ' 필요' : D.blds[b].last ? g.unfit(0, b) : null });
      let rows = [], text = e.bld ? BLD[e.type] || '거대 생물이 깨어나는 중입니다.' : role[e.type] || (e.def.text || '') + '.', head = '만들 수 있는 것';
      if (e.type === 'core') { rows = [unit('worker'), unit('scout')]; if (f === 'on') rows.push({ id: 'link', name: ARMS.link.name, text: LAST.text.on, lock: this.has('last') ? null : LAST.name.on + ' 필요' }); }
      else if (e.type === 'forge') rows = ['a', 'b', 'c', 'jet', 'van', ...Object.keys(elite(f)), ...(D.units.grok ? ['grok'] : []), ...(f === 'brood' ? [] : ROBOTS)].map(unit);
      else if (e.type === 'lab') { head = '연구할 수 있는 것'; rows = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3'].filter(k => k[1] !== '3' || k[0] === this.path).map(tech); rows.push(other('up', D.up, '모든 무기의 공격력이 오름'), other(PROJ[f], PROJECT[PROJ[f]].name, PROJECT[PROJ[f]].note), other('deep', DEEP.name[f], DEEP.text[f]), other('last', LAST.name[f], LAST.text[f])); }
      else if (e.type === 'pad') { head = '할 수 있는 것'; rows = [{ id: 'star', name: '스타쉽 발사', text: LAST.text.dawn }]; }
      else if (e.type === 'worker') { head = '지을 수 있는 것'; rows = PLACE.filter(b => D.blds[b]).map(bld); if (f === 'brood') rows.push(...Object.keys(TITANS).map(unit)); }
      else if (e.type === 'scout') { head = '할 수 있는 것'; rows = [{ id: 'explore', name: '자동 정찰', text: '못 본 곳을 스스로 밝힘' }]; }
      else if (e.type === 'van') { head = '할 수 있는 것'; rows = [{ id: 'load', name: '태우기', text: '주변의 지상 부대를 부름' }, { id: 'drop', name: '내리기', text: '벽 너머에 내려놓음' }]; }
      else if (e.unit) {
        head = '더 강해지는 길'; rows = Object.keys(D.tech).filter(k => e.f === f && (D.tech[k].type === e.type || D.tech[k[0] + 1].type === e.type && k[1] === '2') && (k[1] !== '3' || k[0] === this.path)).map(tech);
        const id = 'use' + e.type, l = this.list[this.at(id)]; if (l) rows.push({ id, name: SKILLS[l.skill].name, text: 'D로 쓰는 기술', lock: e.def.mind && !this.me.mind ? '지능 탄생 필요' : null }); if (e.def.titan) rows.push({ id: 'ring', name: ARMS.ring.name, text: LAST.text.brood, lock: this.has('last') ? null : LAST.name.brood + ' 필요' });
        rows.push({ id: 'up', name: D.up, text: '모든 무기의 공격력이 오름' });
      }
      return { name: e.def.name, text, head, rows };
    }
  }
  const api = { Camp, lessons, MAIN, eul };
  if (typeof module !== 'undefined') module.exports = api; else root.Bootcamp = api;
})(typeof window !== 'undefined' ? window : globalThis);
