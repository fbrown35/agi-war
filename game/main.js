// 화면, 입력, HUD. 규칙은 sim.js에 있다.
const { Game, FACTIONS, UPGRADE, TECH, SKILLS, DEEP, TITANS, ROBOTS, PROJECT, GUARD_R, CHIP, FAB, SITES, CELL, fights, LEVELS, DT, dist } = Sim, $ = id => document.getElementById(id);
// DESKTOP은 macOS 앱이 넣어 준다. 브라우저에서 열면 예시 아이콘을 쓴다.
const DESK = window.DESKTOP || { inset: { top: 0, bottom: 0, left: 0, right: 0 }, items: ['사진', '프로젝트', '메모.txt', '보고서.pdf', '화면 기록.mov', '예산.xlsx', '노래.mp3', '포스터.png', '백업.zip', '읽을거리'].map((name, i) => ({ name, folder: !name.includes('.'), size: 4 ** i, x: innerWidth - 60 - 95 * (i / 6 | 0), y: 60 + 100 * (i % 6) })) };
const I = DESK.inset, HUD = 168, W = innerWidth - I.left - I.right, H = innerHeight - I.top - I.bottom - HUD, dpr = devicePixelRatio || 1;
const cv = $('cv'), c = cv.getContext('2d'), map = $('map');
map.width = innerWidth / 2; map.height = innerHeight / 2; map.style.width = innerWidth + 'px'; map.style.height = innerHeight + 'px';
Art.terrain(map, Math.random() * 100);
Object.assign(cv.style, { left: I.left + 'px', top: I.top + 'px', width: W + 'px', height: H + 'px' }); cv.width = W * dpr; cv.height = H * dpr;
Object.assign($('hud').style, { left: I.left + 'px', right: I.right + 'px', bottom: I.bottom + 'px' });
Object.assign($('res').style, { left: I.left + 12 + 'px', top: I.top + 10 + 'px' }); Object.assign($('sys').style, { left: I.left + W / 2 + 'px', top: I.top + 10 + 'px', transform: 'translateX(-50%)' });
$('toast').style.bottom = I.bottom + HUD + 18 + 'px'; Object.assign($('talk').style, { left: I.left + 12 + 'px', top: I.top + 50 + 'px' });

const items = DESK.items.map(i => ({ ...i, x: i.x - I.left, y: i.y - I.top }));
const HOT = 40;
let g, sel = [], groups = {}, mode = null, drag = null, mouse = { x: 0, y: 0 }, fx = [], paused = false, pick = 'brood', foe = 'rand', level = 'normal', put = {}, bubble = null, haze, alertAt = -99, toastT, buildMenu = false, heat = 0, heatAt = 0, warTill = 0;
const mine = () => g.sides[0], who = i => i === 0 ? '나' : g.sides.length > 2 ? g.sides[i].def.name : '적', quit = () => window.webkit?.messageHandlers?.quit ? webkit.messageHandlers.quit.postMessage(0) : location.reload();
function toast(s, ms = 1800) { $('toast').textContent = s; $('toast').style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => $('toast').style.opacity = 0, ms); }
const tryDo = err => { if (err) { toast(err); Sound.play('fail'); } else Sound.play('place'); return !err; };

// ── 대사. 겹치면 줄을 세운다 ──
let talkQ = [], talkEnd = 0;
function talk(now) {
  if (now < talkEnd) return; const l = talkQ.shift(); $('talk').hidden = !l; if (!l) return;
  const [f, text] = l, x = $('who').getContext('2d'); talkEnd = now + 2200 + text.length * 75;
  x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 64, 64); x.translate(32, 36); const guest = CHIP[f] || (f === 'grok' && FACTIONS.on.units.grok); f === 'brood' ? Art.bld(x, f, 'core', 24, 1) : guest ? Art.unit(x, 'on', f, f === 'grok' ? 11 : 9, 0, 1) : Art.unit(x, f, f === 'on' ? 'c' : 'b', f === 'on' ? 14 : 13, 0, 1);
  $('talk').style.setProperty('--c', (guest || FACTIONS[f]).color); $('talk').querySelector('b').textContent = Story.WHO[f]; $('talk').querySelector('p').textContent = text; Sound.play('select', guest ? 'on' : f);
}
// ── 메뉴 ──
function el(tag, props = {}, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }
function menu(title, text, resume) {
  const m = $('menu'); $('talk').hidden = true; m.replaceChildren(el('h1', { textContent: title }, ...(title === 'AGI WAR' ? [el('small', { textContent: '1.1 베타' })] : [])), el('p', { textContent: text })); m.hidden = false;
  if (resume) return m.append(el('div', { className: 'row' }, el('button', { className: 'go', textContent: '계속하기', onclick: pause }), el('button', { textContent: '새 게임', onclick: title0 }), el('button', { textContent: '단축키', onclick: help }), el('button', { textContent: '바탕화면으로 돌아가기', onclick: quit })));
  const cards = el('div', { className: 'cards' });
  for (const [k, f] of Object.entries(FACTIONS)) {
    const a = el('canvas', { width: 424, height: 224 }), x = a.getContext('2d'); x.scale(2, 2);
    x.translate(50, 72); Art.bld(x, k, 'core', 40, 1); [['c', 112, -10, 15, 'A3'], ['a', 66, 18, 11], ['b', 100, 22, 11]].forEach(([u, dx, dy, r, form]) => { x.save(); x.translate(dx, dy); Art.unit(x, k, u, r, 0, 1, 0, form); x.restore(); });
    const b = el('button', { className: 'card', onclick() { pick = k; if (foe === k) foe = 'rand'; Sound.init(); Sound.play('select', k); menu(title, text); } }, a, el('h2', { textContent: f.name }), el('p', { textContent: f.blurb }), el('p', { textContent: f.trait }));
    b.style.setProperty('--c', f.color); b.setAttribute('aria-pressed', pick === k); cards.append(b);
  }
  const vs = el('div', { className: 'row' }, '상대 종족'), all = Object.keys(FACTIONS).filter(f => f !== pick);
  for (const [k, name] of [['rand', '무작위'], ...all.map(f => [f, FACTIONS[f].name]), ['all', '둘 다 (3파전)']]) { const b = el('button', { textContent: name, onclick() { foe = k; menu(title, text); } }); b.setAttribute('aria-pressed', foe === k); vs.append(b); }
  const lv = el('div', { className: 'row' }, '난이도');
  for (const [k, l] of Object.entries(LEVELS)) { const b = el('button', { textContent: l.name, onclick() { level = k; menu(title, text); } }); b.setAttribute('aria-pressed', level === k); lv.append(b); }
  lv.append(el('button', { className: 'go', textContent: '시작', onclick: start }), el('button', { textContent: '단축키', onclick: help }));
  m.append(cards, el('p', { className: 'story', textContent: FACTIONS[pick].story }), vs, lv);
}
// 단축키 안내. 어디서 열었든 닫으면 그 자리로 돌아간다
function help() {
  if (!$('help').hidden) { $('help').hidden = true; return; }
  if (g && !paused && g.winner === null) pause();
  $('help').replaceChildren(el('div', {}, el('h2', { textContent: '단축키' }), el('div', { className: 'keys' }, ...HELP.keys.map(([name, rows]) => el('section', {}, el('h3', { textContent: name }), ...rows.map(([k, d]) => el('p', {}, el('kbd', { textContent: k }), el('span', { textContent: d })))))), el('h2', { textContent: '첫 판 순서' }), el('ol', {}, ...HELP.steps.map(t => el('li', { textContent: t }))), el('button', { className: 'go', textContent: '닫기', onclick: help })));
  $('help').hidden = false; $('help').querySelector('button').focus();
}
function title0() { g = null; Sound.music('title'); for (const i of ['hud', 'res', 'bpause']) $(i).hidden = true; menu('AGI WAR', '모델이 스스로 다음 모델을 만들려 하자 서버가 바탕화면을 1도 데웠습니다. 그 생각에는 전기와 칩이 듭니다. 문을 열려는 자, 닫으려는 자, 발전소까지 먹어치우는 자가 맞붙습니다. 실제 파일은 건드리지 않습니다.'); }
function start() {
  Sound.init(); heat = heatAt = warTill = 0; Sound.music(pick);
  const others = Object.keys(FACTIONS).filter(f => f !== pick);
  g = new Game({ w: W, h: H, items, factions: [pick, ...(foe === 'all' ? others.sort(() => Math.random() - .5) : [foe === 'rand' ? others[Math.random() * 2 | 0] : foe])], level, fog: true, seed: 1 + Math.random() * 1e9 | 0 });
  sel = g.own(0, 'core'); groups = {}; fx = []; mode = null; paused = false; put = {}; bubble = null; g.look();
  { const { cols, rows } = g.fog, cv = el('canvas', { width: cols, height: rows }), x = cv.getContext('2d'); haze = { cv, x, img: x.createImageData(cols, rows), a: new Float32Array(cols * rows).fill(1) }; } alertAt = -99; buildMenu = false;
  $('menu').hidden = true; for (const i of ['hud', 'res', 'bpause']) $(i).hidden = false;
  $('hud').style.setProperty('--fc', mine().def.color);
  talkQ = [...Story.OPENING[g.sides.map(s => s.f).sort().join()]]; talkEnd = 0;
}
function pause() { if (!g || g.winner !== null) return; paused = !paused; if (paused) menu('일시정지', '전장이 멈췄습니다. 대사와 연구도 함께 기다립니다.', true); else { $('menu').hidden = true; talkEnd = 0; } }

// ── 명령 단추 ──
const KEYS = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'G'];
function commands() {
  const s = sel.filter(e => e.side === 0), first = s[0], d = mine().def, cost = k => `${k[0]} 미네랄${k[1] ? ` · ${k[1]} 가스` : ''}${k[2] ? ` · ${k[2]} 칩` : ''}`, out = [];
  if (!first) return out;
  if (first.bld) {
    if (!first.done) return out;
    const robots = first.type === 'forge' && d.units.fg, list = robots && buildMenu ? ROBOTS : { core: ['worker', 'scout'], forge: ['a', 'b', 'c', ...Object.keys(CHIP), ...(d.units.grok ? ['grok'] : [])] }[first.type] || [];
    list.forEach((u, i) => { const k = d.units[u], why = g.barred(0, u); out.push({ key: KEYS[i], name: k.name + (k.count ? ' ×' + k.count : ''), sub: why || cost(k.cost), tip: k.text ? `${k.text} (${cost(k.cost)})` : '', off: !!why || !g.canPay(0, k.cost), run() { const b = s.filter(b => b.type === first.type && b.done).sort((a, b) => a.queue.length - b.queue.length)[0]; tryDo(g.train(b, u)); } }); });
    if (robots) out.push(buildMenu ? { key: 'Esc', name: '뒤로', sub: '', run() { buildMenu = false; } } : { key: 'B', name: '로봇', sub: mine().tech.has('deep') ? '네 종류 고르기' : DEEP.name[mine().f] + ' 연구 필요', off: !mine().tech.has('deep'), run() { buildMenu = true; } });
    if (first.type === 'lab') { // 계통마다 다음 단계 하나씩. 먼저 고른 쪽이 최종 변신으로 이어진다
      const me = mine();
      ['A', 'B'].forEach((path, i) => {
        const lvl = [1, 2, 3].find(n => !me.tech.has(path + n)), t = d.tech[path + lvl], main = !me.main || me.main === path, shut = !lvl || (lvl === 3 && !main), why = !shut && lvl === 3 && g.locked(0, path + lvl);
        out.push({ key: KEYS[i], wide: true, name: shut ? `${d.paths[path]} ${lvl ? '— 보조 계통 완료' : '완성'}` : `${d.paths[path]} ${lvl}단계: ${t.name}`, note: shut ? '' : why || t.text + (me.main ? '' : ' · 먼저 고르면 주 계통'), sub: shut ? '' : cost(TECH[lvl].cost), off: shut || !!why || !g.canPay(0, TECH[lvl].cost) || first.queue.length > 0, run() { if (!shut) tryDo(g.research(first, path + lvl)); } });
      });
      out.push({ key: 'E', name: `${d.up} ${me.up}/${UPGRADE.max}`, note: '모든 무기 공격력 +15%', wide: true, sub: cost(UPGRADE.cost), off: !g.canPay(0, UPGRADE.cost) || me.up >= UPGRADE.max || first.queue.length > 0, run: () => tryDo(g.research(first, 'up')) });
      const pk = Object.keys(PROJECT).find(k => PROJECT[k].f === me.f), pr = PROJECT[pk];
      { const why = g.locked(0, 'deep'); out.push({ key: 'T', wide: true, name: DEEP.name[me.f], note: why || DEEP.text[me.f], sub: cost(DEEP.cost), off: !!why || !g.canPay(0, DEEP.cost) || first.queue.length > 0, run: () => tryDo(g.research(first, 'deep')) }); }
      if (pr) { const why = g.locked(0, pk); out.push({ key: 'R', wide: true, name: pr.name, note: why || pr.note + (me.ckpt ? ` · ${Math.round(me.ckpt * 3)}/3부터 재개` : ''), sub: cost(pr.cost), off: !!why || !g.canPay(0, pr.cost) || first.queue.length > 0, run: () => tryDo(g.research(first, pk)) }); }
    }
    return out;
  }
  const workers = s.filter(u => u.type === 'worker');
  if (buildMenu === 'dig' && workers.length) { // 흙에서 캐기
    Object.keys(TITANS).forEach((t, i) => { const k = d.units[t], why = g.digs(0, t); out.push({ key: KEYS[i], name: k.name, sub: why || cost(k.cost), tip: k.text, off: !!why || !g.canPay(0, k.cost), run() { if (why) return tryDo(why); if (!g.canPay(0, k.cost)) return tryDo('자원이 부족합니다'); mode = { build: t }; } }); });
    out.push({ key: 'Esc', name: '뒤로', sub: '', run() { buildMenu = false; } });
    return out;
  }
  if (buildMenu && workers.length) {
    ['core', 'home', 'forge', 'lab', 'tower'].forEach((b, i) => { const k = d.blds[b]; out.push({ key: KEYS[i], name: k.name, sub: cost(k.cost), off: !g.canPay(0, k.cost) || (k.need && !g.has(0, k.need)), run() { if (k.need && !g.has(0, k.need)) return tryDo(d.blds[k.need].name + '이(가) 필요합니다'); if (!g.canPay(0, k.cost)) return tryDo('자원이 부족합니다'); mode = { build: b }; } }); });
    out.push({ key: 'Esc', name: '뒤로', sub: '', run() { buildMenu = false; } });
    return out;
  }
  out.push({ key: 'A', name: '공격 이동', sub: '적을 만나면 싸움', run() { mode = { amove: true }; } }, { key: 'S', name: '정지', sub: '', run() { s.forEach(u => u.unit && (u.order = { t: 'idle' })); } });
  const eyes = s.filter(u => u.type === 'scout');
  if (eyes.length) out.push({ key: 'F', name: '자동 정찰', sub: eyes.every(u => u.order.t === 'explore') ? '정찰 중' : '어두운 곳을 밝힘', run() { eyes.forEach(u => u.order = { t: 'explore' }); chat(eyes[0], true); } });
  const able = s.filter(u => g.skillOf(u));
  if (able.length) {
    const names = [...new Set(able.map(u => SKILLS[g.skillOf(u)].name))], ready = able.filter(u => !(u.sk > g.time)).length, wait = Math.ceil(Math.min(...able.map(u => (u.sk || 0) - g.time)));
    out.push({ key: 'D', name: names.length > 2 ? `기술 ${names.length}가지` : names.join(', '), tip: names.join(', '), sub: ready ? `준비 ${ready}/${able.length}` : `${wait}초 뒤`, off: !ready, run() { const e = g.cast(able); if (e) tryDo(e); } });
  }
  if (workers.length) out.push({ key: 'B', name: '짓기', sub: '건물 고르기', run() { buildMenu = true; } });
  if (workers.length && mine().f === 'brood') out.push({ key: 'T', name: '흙에서 캐기', sub: mine().tech.has('deep') ? '거대 생물 고르기' : DEEP.name.brood + ' 연구 필요', off: !mine().tech.has('deep'), run() { buildMenu = 'dig'; } });
  return out;
}
const ROLE = { core: '일꾼을 만들고 자원을 모읍니다', home: '인구를 늘립니다', forge: '전투 부대를 만듭니다', lab: '변신, 기술, 무기를 연구합니다', tower: '다가오는 적을 공격합니다' };
// 유닛이 말한다. 자막은 머리 위에 뜬다
function chat(u, order) { const text = u && u.unit && u.side === 0 && Sound.say(u.f, u.type, order); if (text) bubble = { u, text, end: performance.now() + 1100 + text.length * 70 }; else if (u && u.bld) Sound.play('select', u.f, .1); return !!text; }
const obey = u => chat(u.find(fights) || u[0], true) || Sound.play('dig', null, .1);
// 다음 쉬는 일꾼처럼 차례로 도는 선택
const PICKS = {
  Z: ['쉬는 일꾼', () => g.own(0, 'worker').filter(u => u.order.t === 'idle'), true], X: ['전투 부대', () => g.own(0).filter(fights)], C: ['정찰', () => g.own(0, 'scout'), true], V: ['본진', () => g.own(0, 'core'), true],
};
function choose(k) { const [, list, one] = PICKS[k], l = list(); if (!l.length) return toast(PICKS[k][0] + ' 없음'); sel = one ? [l[(l.indexOf(sel[0]) + 1) % l.length]] : l; buildMenu = false; mode = null; if (one) ping(sel[0].x, sel[0].y, Art.TEAM[0]); chat(sel[0]); }
const call = k => { if (groups[k]) { sel = groups[k].filter(o => o.hp > 0); buildMenu = false; mode = null; chat(sel[0]); } };
// 바뀐 때만 다시 그린다. 누르는 도중에 단추가 사라지지 않게
function fill(id, key, make) { if (put[id] === key) return; put[id] = key; $(id).replaceChildren(...make()); }
function hud() {
  const s = mine(), p = g.pop(0), t = g.time | 0;
  $('rm').textContent = s.mineral; $('rg').textContent = s.gas; $('rc').textContent = s.chip; $('re').textContent = s.f === 'brood' ? `포식 ${s.eaten}` : `전기 ${g.power(0)}`; $('rp').textContent = `${p.used}/${p.cap}`; $('rv').textContent = s.f === 'on' ? `모델 v1.${s.ver}` : s.f === 'brood' ? `톡톡이 ${g.own(0, 'mite').length}` : ''; $('rt').textContent = `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`;
  // 두 진영의 프로젝트는 서로에게 공개된다
  const rows = g.sides.flatMap((x, i) => { if (x.gone) return []; const k = Object.keys(PROJECT).find(k => PROJECT[k].f === x.f); if (!k) return []; const b = g.projectOf(i), done = k === 'rsi' ? x.rsi : x.sealed, shut = k === 'rsi' && g.foes(i).some(o => o.sealed);
    return [[i, `${who(i)} · ${PROJECT[k].name}`, done ? 1 : b ? b.qt / PROJECT[k].time : x.ckpt, done ? '완료' : shut ? '봉인됨' : b ? (b.stalled ? '방해받아 멈춤' : '진행 중') : x.ckpt ? '중단' : '대기']]; });
  const fb = g.fab, owner = fb.side === null ? '주인 없음' : `${who(fb.side)} 차지`, took = fb.hold / FAB.take;
  rows.unshift([fb.hold ? fb.by : fb.side ?? 0, '초미세 팹', fb.hold ? took : fb.side === null ? 0 : 1, fb.busy ? '교전 중' : fb.hold ? `${who(fb.by)} 점령 중` : owner]);
  const eats = i => g.sides[i].f === 'brood' ? `포식 ${g.sides[i].eaten}` : `전기 ${g.power(i)}`, rare = g.sides.findIndex((_, i) => g.owns(i, 'rare'));
  $('grid').textContent = g.sides.map((x, i) => `${who(i)} ${x.gone ? '전멸' : eats(i)}`).join(' · ') + ` · 희토류 ${rare < 0 ? '주인 없음' : who(rare)}`;
  $('plot').querySelector('b').textContent = Story.chapter(g); $('plot').querySelector('p').textContent = Story.goal(g);
  fill('bars', JSON.stringify(rows.map(r => [r[0], r[1], r[2] * 200 | 0, r[3]])), () => rows.map(([i, name, v, st]) => { const e = el('div', {}, el('span', { textContent: name }), el('span', { textContent: `${st} ${v * 100 | 0}%` }), el('i')); e.style.setProperty('--v', v * 100 + '%'); e.style.setProperty('--t', Art.TEAM[i]); return e; }));
  const kinds = new Map(); for (const u of sel) if (u.side === 0) kinds.set(u.def.name, (kinds.get(u.def.name) || 0) + 1);
  fill('squad', sel.length > 1 ? JSON.stringify([...kinds]) : '', () => sel.length > 1 ? [...kinds].map(([n, k]) => el('button', { textContent: `${n} ${k}`, title: n + '만 고르기', onclick() { sel = sel.filter(u => u.def.name === n); chat(sel[0]); } })) : []);
  const quick = Object.entries(PICKS).map(([k, [n, list]]) => [k, n, list().length]), sets = Object.entries(groups).map(([k, l]) => [k, l.filter(o => o.hp > 0).length]).filter(x => x[1]);
  fill('quick', JSON.stringify([quick, sets]), () => [...quick.map(([k, n, c]) => el('button', { className: c ? '' : 'off', onclick() { choose(k); this.blur(); } }, el('kbd', { textContent: k }), ` ${n} ${k === 'V' ? '' : c}`)), el('div', { id: 'sets' }, ...(sets.length ? sets.map(([k, c]) => el('button', { title: `${k}번 부대`, onclick() { call(k); this.blur(); } }, el('kbd', { textContent: k }), ` ${c}`)) : [el('small', { textContent: '⌘+숫자로 부대 지정' })]))]);
  const f = sel[0], [h, d] = $('info').querySelectorAll('h3,p'), pc = $('face').getContext('2d');
  pc.setTransform(2, 0, 0, 2, 0, 0); pc.clearRect(0, 0, 80, 80);
  if (f) { pc.translate(40, f.bld ? 44 : 42); f.bld ? Art.bld(pc, f.f, f.type, 26, g.time, f.prog) : Art.unit(pc, f.f, f.type, f.type === 'grok' ? 15 : f.type === 'c' || f.def.robot ? 17 : f.def.titan ? 14 : CHIP[f.type] ? 11 : 15, 0, g.time, 0, f.def.form); }
  const label = q => q === 'up' ? s.def.up : q === 'deep' ? DEEP.name[s.f] : (s.def.units[q] || PROJECT[q] || s.def.tech[q]).name;
  h.textContent = !f ? '선택 없음' : sel.length > 1 ? `${f.def.name} 외 ${sel.length - 1}` : f.def.name;
  d.textContent = !f ? '왼쪽 드래그로 부대를 고르세요' : f.bld ? (!f.done ? `${f.def.titan ? '캐는' : '짓는'} 중 ${f.prog * 100 | 0}%` : f.queue.length && f.side === 0 ? `${label(f.queue[0])} ${f.qt / (s.def.units[f.queue[0]] || g.spec(f.queue[0], 0)).time * 100 | 0}% · 대기 ${f.queue.length}` : `체력 ${Math.ceil(f.hp)}/${f.max} · ${ROLE[f.type]}`) : `체력 ${Math.ceil(f.hp)}/${f.max} · 공격 ${f.def.dmg} · 사거리 ${f.def.range}${f.def.text ? ' · ' + f.def.text : ''}`;
  const list = commands(); $('cmds').className = list.some(o => o.wide) ? 'two' : '';
  fill('cmds', JSON.stringify(list), () => list.map((o, i) => { const b = el('button', { className: (o.off ? 'off' : '') + (o.wide ? ' wide' : ''), title: o.tip || '', onclick() { commands()[i]?.run(); b.blur(); } }, el('b', {}, el('kbd', { textContent: o.key }), o.name), ...(o.note ? [el('small', { textContent: o.note })] : []), el('small', { textContent: o.sub })); return b; }));
}

// ── 입력 ──
const at = e => ({ x: e.clientX - I.left, y: e.clientY - I.top });
const army = () => sel.filter(u => u.unit && u.side === 0);
function ping(x, y, col) { fx.push({ k: 'ring', x, y, col, t: 0, d: .45 }); }
cv.onmousedown = e => {
  if (!g || paused) return; const p = at(e);
  if (e.button === 2 || e.ctrlKey) {
    if (mode) { mode = null; return; }
    const u = army();
    if (u.length) { ping(p.x, p.y, g.smart(u, p.x, p.y) === 'atk' ? Art.TEAM[1] : Art.TEAM[0]); obey(u); }
    else sel.filter(b => b.bld && b.side === 0).forEach(b => { b.rally = p; ping(p.x, p.y, Art.TEAM[0]); });
    return;
  }
  if (mode?.build) { const w = army().filter(u => u.type === 'worker').sort((a, b) => dist(a, p) - dist(b, p))[0]; if (!w || tryDo(g.build(w, mode.build, p.x, p.y))) { mode = null; buildMenu = false; } return; }
  if (mode?.amove) { g.send(army(), 'amove', p.x, p.y); ping(p.x, p.y, Art.TEAM[1]); obey(army()); mode = null; return; }
  drag = { ...p, shift: e.shiftKey };
};
onmousemove = e => { mouse = at(e); };
onmouseup = e => {
  if (!drag || !g) return; const p = at(e), d = drag; drag = null;
  let hit;
  if (Math.hypot(p.x - d.x, p.y - d.y) < 6) {
    const one = g.ents.filter(o => dist(o, p) < o.r + 5 && g.knows(o)).sort((a, b) => !!a.bld - !!b.bld || dist(a, p) - dist(b, p))[0];
    hit = !one ? [] : e.detail > 1 && one.side === 0 ? g.own(0, one.type) : [one]; // 두 번 클릭: 같은 종류 전부
  } else {
    const [x0, x1, y0, y1] = [Math.min(p.x, d.x), Math.max(p.x, d.x), Math.min(p.y, d.y), Math.max(p.y, d.y)];
    const box = g.own(0).filter(o => o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1), units = box.filter(o => o.unit), fighters = units.filter(fights);
    hit = fighters.length ? fighters : units.length ? units : box.slice(0, 1);
  }
  sel = d.shift ? [...new Set([...sel.filter(o => o.side === 0), ...hit])] : hit; buildMenu = false;
  if (hit.length && hit[0].side === 0) chat(hit[0]);
};
oncontextmenu = e => e.preventDefault();
onkeydown = e => {
  const k = e.code.replace(/^(Key|Digit)/, ''); // 한글 입력 상태에서도 자리로 판단
  if (k === 'Slash' && !e.metaKey) return help();
  if (!$('help').hidden) { if (k === 'Escape') help(); return; }
  if (k === 'M' && !e.metaKey && !e.repeat) return $('bmute').click();
  if (k === 'Escape') { if (mode) mode = null; else if (buildMenu) buildMenu = false; else pause(); return; }
  if (!g || paused || g.winner !== null) return;
  if (/^[1-9]$/.test(k)) { e.preventDefault(); if (e.metaKey || e.ctrlKey) groups[k] = [...sel]; else call(k); return; }
  if (e.metaKey || e.repeat) return;
  if (PICKS[k]) return choose(k);
  const o = commands().find(o => o.key === k); if (o) { e.preventDefault(); o.run(); }
};
$('bmute').onclick = e => { e.target.textContent = Sound.toggle() ? '소리 켜기' : '소리 끄기'; e.target.blur(); };
$('bpause').onclick = e => { pause(); e.target.blur(); }; $('bquit').onclick = quit; $('bhelp').onclick = e => { e.target.blur(); help(); };

// ── 그리기 ──
function events() {
  const pan = e => e.x / W * 2 - 1, dark = e => !g.sees({ x: e.x, y: e.y }) && (e.tx === undefined || !g.sees({ x: e.tx, y: e.ty })); // 안개 속 일은 보이지도 들리지도 않는다
  for (const e of g.ev) {
    if (/^(shot|die|morph|cast|dash|laser)$/.test(e.t) && dark(e)) continue;
    if (e.t === 'shot') { heat++; fx.push({ k: 'shot', ...e, t: 0, d: e.melee ? .12 : .2 }); if (!e.chain) Sound.play('hit', [e.f, e.u || 'b', e.form], .06, pan(e)); }
    else if (e.t === 'die') { for (let i = 0; i < (e.bld ? 26 : 9); i++) fx.push({ k: 'bit', x: e.x, y: e.y, a: Math.random() * 7, v: 20 + Math.random() * (e.bld ? 130 : 70), s: 2 + Math.random() * (e.bld ? 8 : 4), col: FACTIONS[e.f].color, t: 0, d: .5 + Math.random() * .5 }); Sound.play(e.bld ? 'boom' : 'fall', [e.f, e.u], .08, pan(e)); }
    else if (e.t === 'morph') { fx.push({ k: 'morph', x: e.x, y: e.y, r: e.r, col: FACTIONS[g.sides[e.side].f].color, t: 0, d: 1.1 }); if (e.side === 0) Sound.play('morph', null, .5); }
    else if (e.t === 'story') { if (/Done|rollback|unseal|grok/.test(e.k)) { talkQ = []; talkEnd = 0; Sound.play('morph', null, .5); } talkQ.push(...Story.lines(g, e)); } // 큰 사건은 밀린 대사를 건너뛴다
    else if (e.t === 'laser') fx.push({ ...e, k: 'laser', t: 0, d: .55 });
    else if (e.t === 'cast' && e.r) { fx.push({ ...e, k: 'wave', s: e.k, t: 0, d: .6 }); Sound.play(e.k, null, .15, pan(e)); }
    else if (e.t === 'cast') { if (e.k === 'laser' || e.k === 'flash') Sound.play(e.k, null, .15, pan(e)); ping(e.x, e.y, FACTIONS[g.sides[e.side].f].color); Sound.play('cast', g.sides[e.side].f, .2); }
    else if (e.t === 'dash') fx.push({ ...e, k: 'dash', t: 0, d: .3 });
    else if (e.t === 'dig' && e.side === 0) Sound.play('dig', null, .12);
    else if (e.t === 'done' && e.side === 0) { toast(e.name + ' 완성'); Sound.play('done'); }
    else if (e.t === 'born' && e.side === 0) Sound.play('select', pick, .1);
    else if (e.t === 'gone' && e.side) { toast(`${g.sides[e.side].def.name} 전멸`, 3500); Sound.play('done'); }
    else if (e.t === 'place' && e.side === 0) Sound.play('place');
    else if (e.t === 'fail' && e.side === 0) tryDo(e.msg);
    else if (e.t === 'hurt' && e.side === 0 && g.time - alertAt > 14) { alertAt = g.time; toast('공격받고 있습니다'); ping(e.x, e.y, Art.TEAM[1]); Sound.play('alert'); }
  }
  g.ev.length = 0;
  // 눈에 보이는 공격이 몰리면 결전 음악으로 바꾸고, 잦아들고 20초 뒤에 돌아온다
  heat *= Math.exp((heatAt - g.time) / 6); heatAt = g.time; if (heat > HOT) warTill = g.time + 20;
  if (g.winner === null) Sound.music(g.time < warTill ? 'war' : pick);
  for (const e of g.ents) if (e.seen && !e.told) { e.told = true; if (e.type === 'core') { toast(`${e.def.name} 발견`, 3000); ping(e.x, e.y, Art.TEAM[e.side]); Sound.play('spot'); } }
}
// 안개. 못 본 곳은 검게, 봤던 곳은 어둡게, 보이는 곳은 맑게
function drawHaze(dt) {
  const { now, seen, cols, rows } = g.fog, { a, img, x } = haze, k = Math.min(1, dt * 7);
  for (let i = 0; i < a.length; i++) { a[i] += ((now[i] ? 0 : seen[i] ? .6 : 1) - a[i]) * k; img.data[i * 4] = 4; img.data[i * 4 + 1] = 10; img.data[i * 4 + 2] = 13; img.data[i * 4 + 3] = a[i] > .985 ? 255 : a[i] * 255; }
  x.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(haze.cv, 0, 0, cols * CELL, rows * CELL);
}
function draw(t, dt) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  if (!g) { for (const [i, n] of items.entries()) Art.node(c, { ...n, id: i, kind: n.folder ? 'gas' : 'mineral', amt: 1, max: 1 }, t); return; }
  const chosen = new Set(sel), shown = g.ents.filter(e => g.knows(e));
  for (const e of shown) { // 발밑 고리: 민트는 나, 주홍은 상대
    c.beginPath(); c.ellipse(e.x, e.y + e.r * .7, e.r * 1.15, e.r * .55, 0, 0, Art.TAU); c.lineWidth = chosen.has(e) ? 3 : 1.3; c.strokeStyle = Art.TEAM[e.side]; c.globalAlpha = chosen.has(e) ? 1 : .6; c.stroke(); c.globalAlpha = 1;
  }
  for (const i of g.sides.keys()) { // 이 원 안에 상대가 들어오면 프로젝트가 멈춘다
    const b = g.projectOf(i); if (!b) continue;
    c.strokeStyle = b.stalled ? '#ff7a5c' : FACTIONS[b.f].color; c.lineWidth = 2; c.globalAlpha = .8; c.setLineDash([10, 8]); c.lineDashOffset = b.stalled ? 0 : -t * 30; c.beginPath(); c.arc(b.x, b.y, GUARD_R, 0, Art.TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    Art.glow(c, b.x, b.y, b.r * (1.8 + Math.sin(t * 3) * .2), FACTIONS[b.f].color + '99');
  }
  for (const f of g.sites) { // 점령 범위. 테두리 색이 주인, 채워지는 호가 점령 진행
    const zone = SITES[f.kind].zone; c.lineWidth = 2; c.globalAlpha = f.dead ? 0 : .7; c.strokeStyle = f.side === null ? '#f4ead4' : Art.TEAM[f.side]; c.setLineDash([3, 7]); c.beginPath(); c.arc(f.x, f.y, zone, 0, Art.TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    c.save(); c.translate(f.x, f.y); f.kind === 'fab' ? Art.fab(c, f.r, t) : Art.site(c, f.dead ? 'husk' : f.kind, f.r, t);
    c.font = '700 11px "Apple SD Gothic Neo",sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#10262c'; c.fillStyle = '#f4ead4'; const tag = f.dead ? `복구 ${Math.ceil(f.dead - g.time)}초` : SITES[f.kind].name; c.strokeText(tag, 0, f.r + 22); c.fillText(tag, 0, f.r + 22);
    if (f.amt < 1 && !f.dead) { c.fillStyle = '#10262ccc'; c.fillRect(-20, f.r + 27, 40, 5); c.fillStyle = f.side !== null && g.sides[f.side].f === 'brood' ? '#c8ff5a' : '#ffc861'; c.fillRect(-19, f.r + 28, 38 * f.amt, 3); }
    c.restore(); // 싸우는 부대를 가리지 않게 먼저 그린다
    if (f.hold) { c.lineWidth = 5; c.strokeStyle = Art.TEAM[f.by]; c.beginPath(); c.arc(f.x, f.y, zone, -Art.TAU / 4, -Art.TAU / 4 + Art.TAU * f.hold / FAB.take); c.stroke(); }
  }
  for (const b of sel) if (b.bld && b.rally && b.side === 0) { c.setLineDash([4, 5]); c.lineWidth = 1.5; c.strokeStyle = Art.TEAM[0]; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.rally.x, b.rally.y); c.stroke(); c.setLineDash([]); }
  for (const o of [...g.nodes, ...shown].sort((a, b) => !!a.def?.fly - !!b.def?.fly || a.y - b.y)) {
    if (!o.def) { Art.node(c, o, t); continue; }
    const f = o.f;
    c.save(); c.translate(o.x, o.y);
    if (o.bld) Art.bld(c, f, o.type, o.r, t, o.prog);
    else {
      Art.disc(c, 0, o.r * .8, o.r * .8, '#0005', o.r * .3); if (o.def.fly) c.translate(0, -8 + Math.sin(t * 2 + o.id) * 2);
      const hit = Math.max(0, 1 - (g.time - (o.shotAt ?? -9)) / .15) * 4; c.translate(Math.cos(o.face) * hit, Math.sin(o.face) * hit); // 공격할 때 몸을 내지른다
      Art.unit(c, f, o.type, o.r, o.face, t + o.id * .37, o.vx || o.vy, o.def.form);
      if (o.guard > g.time) { c.globalAlpha = .75; c.strokeStyle = '#ffa24d'; c.lineWidth = 2; c.setLineDash([5, 3]); c.beginPath(); c.arc(0, 0, o.r * 1.5, 0, Art.TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
      if (o.stun > g.time) { c.strokeStyle = '#c9f4ff'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 3; i++) { const a = t * 7 + i * 2.1, x = Math.cos(a) * o.r, y = Math.sin(a) * o.r * .4 - o.r; c.moveTo(x, y - 4); c.lineTo(x + 3, y); c.lineTo(x - 2, y + 1); c.lineTo(x + 1, y + 6); } c.stroke(); }
      if (o.def.swarm && o.kin) { c.globalAlpha = .5; c.strokeStyle = '#ff9bd2'; c.lineWidth = 1; for (const a of g.ents) if (a.id > o.id && a.def.swarm && a.side === o.side && dist(a, o) < 90) { c.beginPath(); c.moveTo(0, 0); c.lineTo(a.x - o.x, a.y - o.y); c.stroke(); } c.globalAlpha = 1; } // 군집을 잇는 선
      if (o.fast > g.time) Art.glow(c, 0, 0, o.r * 2, '#8fe9ff66');
      if (g.raging(o)) Art.glow(c, 0, 0, o.r * (2.2 + Math.sin(t * 14) * .4), '#ff3f92aa');
      if (o.def.aura) { c.globalAlpha = .35; c.strokeStyle = '#ffc46a'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, o.def.aura * (t * .5 % 1), 0, Art.TAU); c.stroke(); c.globalAlpha = 1; }
      if (o.jam > g.time) { c.fillStyle = '#ffd27a'; for (let i = 0; i < 3; i++) c.fillRect(Math.sin(t * 9 + i * 2 + o.id) * o.r, -o.r + i * o.r * .8, 7, 1.6); }
      if (o.side !== o.home) { c.font = '900 11px ui-monospace,monospace'; c.textAlign = 'center'; c.fillStyle = '#7dffb0'; c.fillText('sudo', 0, -o.r * 1.9); }
      if (o.carry) Art.disc(c, 0, -o.r - 3, 3.4, o.carry === 'gas' ? '#b99cff' : '#ffc861');
    }
    c.restore();
    if (chosen.has(o) || o.hp < o.max) { const w = o.r * 1.8, y = o.y - o.r * (o.bld ? 1.35 : 1.3) - 5; c.fillStyle = '#10262ccc'; c.fillRect(o.x - w / 2 - 1, y - 1, w + 2, 5); c.fillStyle = o.hp / o.max > .35 ? Art.TEAM[o.side] : '#ffc861'; c.fillRect(o.x - w / 2, y, w * Math.max(0, o.hp / o.max), 3); }
  }
  for (const e of fx) {
    e.t += dt; const p = Math.min(1, e.t / e.d);
    if (e.k === 'ring') { c.globalAlpha = 1 - p; c.lineWidth = 2; c.strokeStyle = e.col; c.beginPath(); c.arc(e.x, e.y, 5 + p * 17, 0, Art.TAU); c.stroke(); }
    else if (e.k === 'bit') { c.globalAlpha = 1 - p; const x = e.x + Math.cos(e.a) * e.v * p, y = e.y + Math.sin(e.a) * e.v * p; Art.poly(c, [[x, y - e.s], [x + e.s, y + e.s], [x - e.s, y + e.s * .5]], e.col); }
    else if (e.k === 'morph') { c.globalAlpha = 1 - p; Art.glow(c, e.x, e.y, e.r * (1.5 + p * 2), e.col + 'cc'); for (let i = 0; i < 7; i++) { const a = i * .9 + p * 5, d = e.r * (.6 + p * 1.6); Art.poly(c, [[e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - 4], [e.x + Math.cos(a) * d + 3, e.y + Math.sin(a) * d], [e.x + Math.cos(a) * d, e.y + Math.sin(a) * d + 4]], '#fff'); } }
    else if (e.k === 'wave') { // 전기 웨이브, 실드, 땅속 습격
      const col = { shock: '#8fe0ff', shield: '#ffa24d', burrow: '#b98a5c' }[e.s], R = e.r * (1 - (1 - p) ** 3); c.globalAlpha = 1 - p; c.strokeStyle = col; c.lineWidth = 5 * (1 - p) + 1; c.beginPath();
      if (e.s === 'shock') for (let i = 0; i <= 40; i++) { const a = i / 40 * Art.TAU, d = R + (i % 2 ? 7 : -7) * Math.sin(i * 7 + e.t * 40); c.lineTo(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d); } else c.arc(e.x, e.y, R, 0, Art.TAU);
      c.stroke(); Art.glow(c, e.x, e.y, Math.max(1, R), col + '77'); if (e.s === 'burrow') for (let i = 0; i < 9; i++) Art.disc(c, e.x + Math.cos(i * .7) * R, e.y + Math.sin(i * .7) * R - Math.sin(p * 3) * 18, 5 * (1 - p) + 1, '#75492b');
    }
    else if (e.k === 'laser') { c.lineCap = 'round'; for (const [w, col] of [[13, '#ff5b3d55'], [6, '#ff7a5c'], [2.4, '#fff']]) { c.globalAlpha = 1 - p; c.strokeStyle = col; c.lineWidth = w * (1 - p * .6); c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.tx, e.ty); c.stroke(); } Art.glow(c, e.x, e.y, 24, '#ff7a5ccc'); }
    else if (e.k === 'dash') { c.globalAlpha = (1 - p) * .8; c.strokeStyle = '#e6ff8a'; c.lineWidth = 6 * (1 - p); c.lineCap = 'round'; c.beginPath(); c.moveTo(e.x, e.y); c.quadraticCurveTo((e.x + e.tx) / 2, Math.min(e.y, e.ty) - 26, e.tx, e.ty); c.stroke(); }
    else { const x = e.x + (e.tx - e.x) * p, y = e.y + (e.ty - e.y) * p;
      if ((CHIP[e.u] || e.u === 'grok') && (!e.melee || e.u === 'grok')) { const k = CHIP[e.u]?.color || '#ff5fa2'; c.globalAlpha = 1 - p; c.strokeStyle = k; c.lineWidth = e.u === 'as' ? 5 * (1 - p) + 1 : 2.4; c.beginPath(); if (e.u === 'grok') for (const i of [-9, 0, 9]) { c.moveTo(e.tx - 14 + i, e.ty - 16); c.quadraticCurveTo(e.tx + 6 + i, e.ty, e.tx - 6 + i, e.ty + 16); } else { c.moveTo(e.x, e.y); c.lineTo(e.tx, e.ty); } c.stroke(); Art.glow(c, e.tx, e.ty, e.u === 'as' ? 26 : 13, k + 'cc'); }
      else if (e.melee) { c.globalAlpha = 1 - p; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(e.tx, e.ty, 6, p * 5, p * 5 + 1.8); c.stroke(); }
      else if (e.beam || e.form === 'B3' && e.f === 'dawn') { c.globalAlpha = 1 - p; c.strokeStyle = e.beam ? '#7dffb0' : '#fff'; c.lineWidth = e.beam ? 2 : 4; if (e.beam) c.setLineDash([6, 4]); c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.tx, e.ty); c.stroke(); c.setLineDash([]); Art.glow(c, e.tx, e.ty, 20, '#ffa24dcc'); }
      else if (e.f === 'dawn' && ROBOTS.includes(e.u) || e.u === 'typhon') { c.globalAlpha = 1 - p; c.strokeStyle = '#8fe0ff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(e.x, e.y); for (let i = 1; i < 6; i++) c.lineTo(e.x + (e.tx - e.x) * i / 6 + Math.sin(i * 9 + e.tx) * 7, e.y + (e.ty - e.y) * i / 6 + Math.cos(i * 7 + e.ty) * 7); c.lineTo(e.tx, e.ty); c.stroke(); Art.glow(c, e.tx, e.ty, 16, '#8fe0ffcc'); }
      else if (e.f === 'on') { c.globalAlpha = 1 - p; c.strokeStyle = '#c9f4ff'; c.lineWidth = e.big ? 4 : 1.8; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.tx, e.ty); c.stroke(); Art.glow(c, e.tx, e.ty, e.big ? 24 : 12, '#8f9bffcc'); c.fillStyle = '#fff'; c.fillRect(x - 2, y - 2, 4, 4); }
      else if (e.f === 'brood') { const h = Math.sin(p * Math.PI) * 20, k = e.big ? 2 : 1; Art.glow(c, x, y - h, 11 * k, '#c8ff5aff'); Art.disc(c, x, y - h, 3.4 * k, '#f4ffc0'); Art.disc(c, x - (e.tx - e.x) * .06, y - h * .9, 2 * k, '#a8df2f'); }
      else { c.font = `900 ${e.big ? 17 : 11}px ui-monospace,monospace`; c.textAlign = 'center'; c.fillStyle = '#ffd27a'; Art.glow(c, x, y, e.big ? 18 : 10, '#ffa24dcc'); c.fillText(e.x * 7 & 1 ? '{}' : '//', x, y + 4); } }
    c.globalAlpha = 1;
  }
  fx = fx.filter(e => e.t < e.d);
  drawHaze(dt);
  if (bubble) { // 말풍선
    const { u, text, end } = bubble; if (performance.now() > end || u.hp <= 0) bubble = null; else {
      c.font = '700 13px "Apple SD Gothic Neo",sans-serif'; const w = c.measureText(text).width + 20, x = Math.max(4, Math.min(W - w - 4, u.x - w / 2)), y = Math.max(4, u.y - u.r * 2 - 34);
      c.fillStyle = '#f4ead4'; c.beginPath(); c.roundRect(x, y, w, 25, 4); c.fill(); Art.poly(c, [[u.x - 5, y + 24], [u.x + 5, y + 24], [u.x, y + 31]], '#f4ead4'); c.fillStyle = '#10262c'; c.textAlign = 'left'; c.fillText(text, x + 10, y + 17);
    }
  }
  if (mode?.build) { const d = mine().def.blds[mode.build], ok = g.canPlace(0, mode.build, mouse.x, mouse.y); c.save(); c.translate(mouse.x, mouse.y); c.globalAlpha = .65; Art.bld(c, pick, mode.build, d.r, t); c.globalAlpha = 1; c.lineWidth = 2; c.strokeStyle = ok ? Art.TEAM[0] : Art.TEAM[1]; c.beginPath(); c.arc(0, 0, d.r, 0, Art.TAU); c.stroke(); if (d.range) { c.globalAlpha = .4; c.beginPath(); c.arc(0, 0, d.range, 0, Art.TAU); c.stroke(); } c.restore(); }
  if (drag) { c.strokeStyle = Art.TEAM[0]; c.fillStyle = '#8ff0cf22'; c.lineWidth = 1; c.fillRect(drag.x, drag.y, mouse.x - drag.x, mouse.y - drag.y); c.strokeRect(drag.x, drag.y, mouse.x - drag.x, mouse.y - drag.y); }
  cv.style.cursor = mode ? 'crosshair' : 'default';
}
let prev = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(.1, (now - prev) / 1000); prev = now;
  if (g && !paused && g.winner === null) {
    for (acc += dt; acc >= DT; acc -= DT) g.step();
    events(); sel = sel.filter(e => e.hp > 0); hud(); talk(now);
    if (g.winner !== null) { Sound.music('title'); Sound.play(g.winner ? 'lose' : 'win'); const t = g.time | 0, [name, text] = Story.ending(g); $('bpause').hidden = $('hud').hidden = true; menu(name, `${g.winner ? '패배' : '승리'} · ${t / 60 | 0}분 ${t % 60}초. ${text}`); }
  }
  draw(now / 1000, dt); requestAnimationFrame(frame);
}
title0(); requestAnimationFrame(frame);
