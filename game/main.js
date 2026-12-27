// 화면, 입력, HUD. 규칙은 sim.js에 있다.
const { MAPS, land, Game, FACTIONS, UPGRADE, TECH, SKILLS, DEEP, LAST, ARMS, VAN, TITANS, ROBOTS, PROJECT, GUARD_R, CHIP, EATERS, elite, FAB, SITES, CELL, fights, LEVELS, DT, dist } = Sim, $ = id => document.getElementById(id);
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
let g, sel = [], groups = {}, mode = null, drag = null, mouse = { x: 0, y: 0 }, fx = [], paused = false, pick = 'brood', foe = 'rand', level = 'normal', field = 'plain', ground, crag, put = {}, bubble = null, haze, alertAt = -99, toastT, buildMenu = false, heat = 0, heatAt = 0, warTill = 0, surges = [], camp = null, cue = null, roll = false;
const mine = () => g.sides[0], who = i => i === 0 ? '나' : g.sides.length > 2 ? g.sides[i].def.name : '적', quit = () => window.webkit?.messageHandlers?.quit ? webkit.messageHandlers.quit.postMessage(0) : location.reload();
function toast(s, ms = 1800) { $('toast').textContent = s; $('toast').style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => $('toast').style.opacity = 0, ms); }
const tryDo = err => { if (err) { toast(err); Sound.play('fail'); } else Sound.play('place'); return !err; };

// ── 대사. 겹치면 줄을 세운다 ──
let talkQ = [], talkEnd = 0;
function talk(now) {
  if (now < talkEnd) return; const l = talkQ.shift(); $('talk').hidden = !l; if (!l) return;
  const [f0, text] = l, soil = f0 === 'mind' || f0 === 'brood' && g.sides.some(s => s.mind), f = soil ? 'brood' : f0, x = $('who').getContext('2d'); talkEnd = now + 2200 + text.length * 75;
  x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 64, 64); x.translate(32, 36); const guest = CHIP[f] || (f === 'grok' && FACTIONS.on.units.grok); x.translate(0, -4); guest ? Art.portrait(x, 'on', f, null, 24, 62, 62, 1) : Art.portrait(x, f, f === 'brood' ? 'core' : f === 'on' ? 'c' : 'b', null, 26, 62, 62, 1);
  $('talk').style.setProperty('--c', (guest || FACTIONS[f]).color); $('talk').querySelector('b').textContent = Story.WHO[soil ? 'mind' : f]; $('talk').querySelector('p').textContent = text; Sound.play('select', guest ? 'on' : f);
}
// ── 메뉴 ──
function el(tag, props = {}, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }
function menu(title, text, resume) {
  const m = $('menu'); $('talk').hidden = true; m.replaceChildren(el('h1', { textContent: title }, ...(title === 'AGI WAR' ? [el('small', { textContent: '1.4 베타' })] : [])), el('p', { textContent: text })); m.hidden = false;
  if (resume) return m.append(el('div', { className: 'row' }, el('button', { className: 'go', textContent: '계속하기', onclick: pause }), el('button', { textContent: camp ? '훈련 그만하기' : '새 게임', onclick: title0 }), el('button', { textContent: '단축키', onclick: help }), el('button', { textContent: '바탕화면으로 돌아가기', onclick: quit })));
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
  lv.append(el('button', { className: 'go', textContent: '시작', onclick: () => start() }), el('button', { textContent: '부트캠프', title: '고른 종족의 유닛과 건물을 하나씩 따라 하며 배웁니다', onclick: () => start(true) }), el('button', { textContent: '단축키', onclick: help }));
  const maps = el('div', { className: 'maps', role: 'group', ariaLabel: '지도' });
  for (const [k, M] of Object.entries(MAPS)) { const b = el('button', { title: M.text, onclick() { field = k; menu(title, text); } }, thumb(k), M.name); b.setAttribute('aria-pressed', field === k); maps.append(b); }
  m.append(cards, el('p', { className: 'story', textContent: FACTIONS[pick].story }), maps, el('p', { textContent: `${MAPS[field].name}: ${MAPS[field].text}` }), vs, lv);
}
// 지도 그림은 한 번만 그려 두고 쓴다
const thumbs = {};
function thumb(k) {
  if (!thumbs[k]) Art.mapView(thumbs[k] = el('canvas', { width: 432, height: 234 }), land(k, 1728, 936));
  return thumbs[k];
}
// 단축키 안내. 어디서 열었든 닫으면 그 자리로 돌아간다
function help() {
  if (!$('help').hidden) { $('help').hidden = true; return; }
  if (g && !paused && g.winner === null) pause();
  $('help').replaceChildren(el('div', {}, el('h2', { textContent: '단축키' }), el('div', { className: 'keys' }, ...HELP.keys.map(([name, rows]) => el('section', {}, el('h3', { textContent: name }), ...rows.map(([k, d]) => el('p', {}, el('kbd', { textContent: k }), el('span', { textContent: d })))))), el('h2', { textContent: '첫 판 순서' }), el('ol', {}, ...HELP.steps.map(t => el('li', { textContent: t }))), el('button', { className: 'go', textContent: '닫기', onclick: help })));
  $('help').hidden = false; $('help').querySelector('button').focus();
}
function title0() { g = null; camp = cue = null; $('camp').hidden = true; Sound.music('title'); for (const i of ['hud', 'res', 'bpause']) $(i).hidden = true; menu('AGI WAR', 'AI가 스스로 더 똑똑해지려고 전기를 많이 쓰면서 바탕화면이 1도 더워졌습니다. 더 강해지려는 AI, 막으려는 인간, 다 먹어 버리려는 벌레가 싸웁니다. 내 실제 파일은 건드리지 않습니다.'); }
function start(train) {
  Sound.init(); heat = heatAt = warTill = 0; Sound.music(pick);
  const others = Object.keys(FACTIONS).filter(f => f !== pick);
  g = train ? new Game({ w: W, h: H, items, factions: [pick, others[0]], level: 'easy', map: 'river', fog: true, auto: [false, false], seed: 7 }) : new Game({ w: W, h: H, items, factions: [pick, ...(foe === 'all' ? others.sort(() => Math.random() - .5) : [foe === 'rand' ? others[Math.random() * 2 | 0] : foe])], level, map: field, fog: true, seed: 1 + Math.random() * 1e9 | 0 });
  ground = el('canvas', { width: W * dpr, height: H * dpr }); { const x = ground.getContext('2d'); x.scale(dpr, dpr); Art.land(x, g.land); }
  crag = el('canvas', { width: W * dpr, height: H * dpr }); { const x = crag.getContext('2d'); x.scale(dpr, dpr); Art.crag(x, g.land); }
  sel = train ? [] : g.own(0, 'core'); groups = {}; fx = []; surges = []; mode = null; paused = false; put = {}; bubble = null; g.look();
  { const { cols, rows } = g.fog, cv = el('canvas', { width: cols, height: rows }), x = cv.getContext('2d'); haze = { cv, x, img: x.createImageData(cols, rows), a: new Float32Array(cols * rows).fill(1) }; } alertAt = -99; buildMenu = false;
  $('menu').hidden = true; for (const i of ['hud', 'res', 'bpause']) $(i).hidden = false;
  $('hud').style.setProperty('--fc', mine().def.color);
  talkQ = train ? [] : [...Story.OPENING[g.sides.map(s => s.f).sort().join()]]; talkEnd = 0; $('talk').hidden = true;
  camp = cue = null; roll = false; $('camp').hidden = !train; if (train) { camp = new Bootcamp.Camp(g, null); g.look(); const left = g.own(0, 'core')[0].x > W / 2; Object.assign($('camp').style, { left: left ? I.left + 12 + 'px' : '', right: left ? '' : I.right + 12 + 'px', top: I.top + 50 + 'px', maxHeight: H - 62 + 'px' }); $('camp').style.setProperty('--fc', mine().def.color); }
}
function pause() { if (!g || g.winner !== null) return; paused = !paused; if (paused) menu('일시정지', '게임이 멈췄습니다. 연구와 대사도 함께 멈춥니다.', true); else { $('menu').hidden = true; talkEnd = 0; } }

// ── 부트캠프 ──
const ui = () => ({ sel, menu: buildMenu, mode });
function lesson(id) { const i = camp.at(id); if (i < 0) return; camp.go(i); roll = false; mode = null; buildMenu = false; sel = sel.filter(e => g.byId.has(e.id)); put.cinfo = null; Sound.play('place'); }
function next() { if (!camp) return; const i = camp.i + 1; if (i < camp.list.length) lesson(camp.list[i].id); else { roll = true; put.cstep = null; } }
// 유닛, 건물, 변신한 몸의 작은 그림
function icon(o) { const a = el('canvas', { width: 88, height: 80 }), x = a.getContext('2d'); if (!o.u && !o.b) return ''; x.scale(2, 2); x.translate(22, 20); if (o.b === 'wall') { x.scale(.36, .36); Art.wall(x, pick, 'v', 1); } else Art.portrait(x, pick, o.u || o.b, o.form, 18, 42, 38, 1); return a; }
function coach() {
  cue = camp.hint(ui()); const l = camp.now, n = camp.list.length, last = camp.done && camp.i === n - 1;
  if (last) cue = { text: '훈련을 모두 마쳤습니다. 이대로 더 만들어 봐도 됩니다' };
  fill('cstep', JSON.stringify([l.id, camp.path, camp.done, camp.fork, cue.text, cue.key, cue.btn, roll, camp.fin.size]), () => {
    const bar = el('div', { className: 'prog' }); bar.style.setProperty('--v', camp.fin.size / n * 100 + '%'); const b = (textContent, onclick, className = '') => el('button', { textContent, className, onclick() { onclick(); this.blur(); } });
    return [el('small', { textContent: `부트캠프 ${l.ch} ${camp.i + 1}/${n}` }), bar, el('h2', { textContent: l.title }), el('p', { textContent: l.gain }),
      el('div', { className: 'now', role: 'status' }, ...(cue.key ? [el('kbd', { textContent: cue.key })] : []), el('span', { textContent: (camp.done && !last ? '잘했습니다. ' : '') + cue.text })),
      el('div', { className: 'row' }, ...(last ? Object.keys(FACTIONS).filter(f => f !== pick).map(f => b(FACTIONS[f].name + ' 훈련', () => { pick = f; start(true); })) : [b(camp.done ? '다음' : '건너뛰기', next, camp.done ? 'go' : '')]), ...(camp.fork ? [b(`${mine().def.paths[camp.path === 'A' ? 'B' : 'A']}으로 배우기`, () => { camp.swap(); put.cstep = null; })] : []), b(roll ? '목록 닫기' : '훈련 목록', () => { roll = !roll; put.cinfo = null; }), ...(last ? [b('실전 시작', title0, 'go')] : []))];
  });
  const f = sel[0], d = roll ? null : camp.info(f), row = o => { const shut = camp.closed(o.id); return el('button', { disabled: shut, onclick() { lesson(o.id); } }, icon(o), el('span', {}, el('b', { textContent: o.name }), o.text, ...(o.done || shut ? [el('em', { textContent: '완료' })] : o.lock ? [el('em', { textContent: o.lock })] : []))); };
  fill('cinfo', roll ? 'roll' + camp.fin.size + camp.i + camp.path : JSON.stringify([f?.type, f?.side, d]), () => roll ? [...new Set(camp.list.map(o => o.ch))].flatMap(ch => [el('h3', { textContent: ch }), ...camp.list.filter(o => o.ch === ch).map(o => row({ id: o.id, name: o.title, text: '', done: camp.fin.has(o.id) }))])
    : !d ? [el('p', { textContent: '유닛이나 건물을 고르면 무엇을 할 수 있는지 여기에 나옵니다.' })]
    : [el('b', { textContent: d.name }), el('p', { textContent: d.text }), ...(d.rows.length ? [el('h3', { textContent: d.head }), ...d.rows.map(row), el('small', { textContent: '누르면 그 훈련으로 갑니다. 아직 없는 것은 갖춰 드립니다.' })] : [])]);
  for (const b of [...$('cmds').children, ...$('quick').children]) b.classList.toggle('hey', !!cue.key && b.querySelector('kbd')?.textContent === cue.key);
}
// 다음에 할 일을 반투명하게 보여 준다: 놓일 건물, 나올 유닛, 클릭할 곳으로 가는 손
function ghost(t) {
  const h = cue; if (!h || paused || camp.done) return; const beat = .5 + Math.sin(t * 4) * .15, name = (s, x, y) => { c.font = '700 13px "Apple SD Gothic Neo",sans-serif'; c.textAlign = 'center'; const w = c.measureText(s).width + 16; x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x)); c.fillStyle = '#ffc861'; c.fillRect(x - w / 2, y - 12, w, 23); c.fillStyle = '#10262c'; c.fillText(s, x, y + 4); };
  if (h.ghost) { const { u, form, at } = h.ghost, d = mine().def.units[u], x = at.x + (at.x > W / 2 ? -1 : 1) * (at.r + 46), y = at.y; c.save(); c.translate(x, y); c.globalAlpha = beat; Art.portrait(c, pick, u, form || d.form, 34, 84, 84, t); c.restore(); name(h.ghost.name || d.name, x, y + 50); }
  if (!h.at) return; const { x, y } = h.at, r = h.bld ? mine().def.blds[h.bld].r : (h.at.r || 16) + 6, R = r + 5 + Math.sin(t * 4) * 4;
  if (h.bld) { c.save(); c.translate(x, y); c.globalAlpha = beat; h.bld === 'wall' ? Art.wall(c, pick, h.at.dir, t) : Art.bld(c, pick, h.bld, r, t); c.restore(); }
  c.lineWidth = 3; c.strokeStyle = '#ffc861'; c.setLineDash([8, 6]); c.lineDashOffset = -t * 24; c.beginPath(); c.arc(x, y, R, 0, Art.TAU); c.stroke();
  const from = sel.find(e => e.side === 0 && e.unit); if (from && !(h.at === from)) { c.globalAlpha = .7; c.lineWidth = 2; c.beginPath(); c.moveTo(from.x, from.y); c.lineTo(x, y); c.stroke(); } c.setLineDash([]); c.globalAlpha = 1;
  const p = Math.min(1, t * .7 % 1.5), q = 1 - (1 - p) ** 3, s = from || { x: x + (x > W / 2 ? -90 : 90), y: y + 70 }, hx = s.x + (x - s.x) * q, hy = s.y + (y - s.y) * q; // 손이 다가와 누른다
  if (p === 1) { const k = (t * .7 % 1.5 - 1) * 2; c.globalAlpha = 1 - k; c.beginPath(); c.arc(x, y, 6 + k * 22, 0, Art.TAU); c.stroke(); }
  c.globalAlpha = .9; Art.poly(c, [[hx, hy], [hx, hy + 24], [hx + 6, hy + 18], [hx + 10, hy + 27], [hx + 15, hy + 25], [hx + 11, hy + 16], [hx + 18, hy + 16]], '#fff6e0'); c.lineWidth = 1.5; c.strokeStyle = '#10262c'; c.stroke(); c.globalAlpha = 1;
  name(h.btn === 'right' ? '오른쪽 클릭' : '왼쪽 클릭', x, y + R + 20 > H - 14 ? y - R - 20 : y + R + 20);
}

// ── 명령 단추 ──
const KEYS = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'G'];
function commands() {
  const s = sel.filter(e => e.side === 0), first = s[0], d = mine().def, cost = k => `${k[0]} 미네랄${k[1] ? ` · ${k[1]} 가스` : ''}${k[2] ? ` · ${k[2]} ${mine().f === 'brood' ? '오염' : '칩'}` : ''}`, out = [];
  if (!first) return out;
  if (first.bld) {
    if (!first.done) return out;
    const robots = first.type === 'forge' && d.units.fg, list = first.type === 'forge' && buildMenu === 'air' ? ['jet', 'van'] : robots && buildMenu ? ROBOTS : { core: ['worker', 'scout'], forge: ['a', 'b', 'c', ...Object.keys(elite(mine().f)), ...(d.units.grok ? ['grok'] : [])] }[first.type] || [];
    list.forEach((u, i) => { const k = d.units[u], why = g.barred(0, u); out.push({ key: KEYS[i], name: k.name + (k.count ? ' ×' + k.count : ''), sub: why || cost(k.cost).replace(/ · (.+) · /, '\n$1 '), tip: k.text ? `${k.text} (${cost(k.cost)})` : '', off: !!why || !g.canPay(0, k.cost), run() { const b = s.filter(b => b.type === first.type && b.done).sort((a, b) => a.queue.length - b.queue.length)[0]; tryDo(g.train(b, u)); } }); });
    if (first.type === 'forge' && !buildMenu) out.push({ key: 'F', name: '공중', sub: '공격, 수송', run() { buildMenu = 'air'; } });
    if (first.type === 'core' && mine().f === 'on') { const why = g.idleArm(0, 'link'); out.push({ key: 'E', name: ARMS.link.name, sub: why || cost(ARMS.link.cost), tip: `모든 건물을 ${ARMS.link.time}초 동안 연결하면 적의 모든 유닛을 해킹합니다 (${cost(ARMS.link.cost)})`, off: !!why || !g.canPay(0, ARMS.link.cost), run: () => tryDo(g.parallel(0)) }); }
    if (first.type === 'pad') out.push({ key: 'R', name: '스타쉽 발사', sub: first.fuel >= 1 ? '준비 끝' : `연료 ${(first.fuel || 0) * 100 | 0}%${first.stalled ? ' · 방해받아 멈춤' : ''}`, tip: '스타링크가 퍼지며 닿은 적 유닛을 모두 데려옵니다', off: !(first.fuel >= 1), run: () => tryDo(g.launch(first)) });
    if (robots || first.type === 'forge' && buildMenu) out.push(buildMenu ? { key: 'Esc', name: '뒤로', sub: '', run() { buildMenu = false; } } : { key: 'B', name: '로봇', sub: mine().tech.has('deep') ? '네 종류 고르기' : DEEP.name[mine().f] + ' 연구 필요', off: !mine().tech.has('deep'), run() { buildMenu = true; } });
    if (first.type === 'lab') { // 계통마다 다음 단계 하나씩. 먼저 고른 쪽이 최종 변신으로 이어진다
      const me = mine();
      ['A', 'B'].forEach((path, i) => {
        const lvl = [1, 2, 3].find(n => !me.tech.has(path + n)), t = d.tech[path + lvl], main = !me.main || me.main === path, shut = !lvl || (lvl === 3 && !main), why = !shut && lvl === 3 && g.locked(0, path + lvl);
        out.push({ key: KEYS[i], wide: true, name: shut ? `${d.paths[path]} ${lvl ? '— 보조 계통 완료' : '완성'}` : `${d.paths[path]} ${lvl}단계: ${t.name}`, note: shut ? '' : why || t.text + (me.main ? '' : ' · 먼저 고르면 주 계통'), sub: shut ? '' : cost(TECH[lvl].cost), off: shut || !!why || !g.canPay(0, TECH[lvl].cost) || first.queue.length > 0, run() { if (!shut) tryDo(g.research(first, path + lvl)); } });
      });
      out.push({ key: 'E', name: `${d.up} ${me.up}/${UPGRADE.max}`, note: '모든 무기 공격력 +15%', wide: true, sub: cost(UPGRADE.cost), off: !g.canPay(0, UPGRADE.cost) || me.up >= UPGRADE.max || first.queue.length > 0, run: () => tryDo(g.research(first, 'up')) });
      const pk = Object.keys(PROJECT).find(k => PROJECT[k].f === me.f), pr = PROJECT[pk];
      { const why = g.locked(0, 'deep'); out.push({ key: 'T', wide: true, name: DEEP.name[me.f], note: why || DEEP.text[me.f], sub: cost(DEEP.cost), off: !!why || !g.canPay(0, DEEP.cost) || first.queue.length > 0, run: () => tryDo(g.research(first, 'deep')) }); }
      { const why = me.tech.has('last') ? '완료' : g.locked(0, 'last'); out.push({ key: 'U', wide: true, name: LAST.name[me.f], note: why || LAST.text[me.f], sub: cost(LAST.cost), off: !!why || !g.canPay(0, LAST.cost) || first.queue.length > 0, run: () => tryDo(why || g.research(first, 'last')) }); }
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
    ['core', 'home', 'forge', 'lab', 'tower', ...(g.land.gates.length ? ['wall'] : []), ...(d.blds.pad ? ['pad'] : [])].forEach((b, i) => { const k = d.blds[b], no = g.unfit(0, b); out.push({ key: b === 'pad' ? 'G' : KEYS[i], name: k.name, sub: no || cost(k.cost), tip: ROLE[b], off: !!no || !g.canPay(0, k.cost) || (k.need && !g.has(0, k.need)), run() { if (no) return tryDo(no); if (k.need && !g.has(0, k.need)) return tryDo(d.blds[k.need].name + ' 건물이 먼저 필요합니다'); if (!g.canPay(0, k.cost)) return tryDo('자원이 부족합니다'); mode = { build: b }; } }); });
    out.push({ key: 'Esc', name: '뒤로', sub: '', run() { buildMenu = false; } });
    return out;
  }
  out.push({ key: 'A', name: '공격 이동', sub: '적을 만나면 싸움', run() { mode = { amove: true }; } }, { key: 'S', name: '정지', sub: '', run() { s.forEach(u => u.unit && (u.order = { t: 'idle' })); } });
  const eyes = s.filter(u => u.type === 'scout');
  if (eyes.length) out.push({ key: 'F', name: '자동 정찰', sub: eyes.every(u => u.order.t === 'explore') ? '정찰 중' : '어두운 곳을 밝힘', run() { eyes.forEach(u => u.order = { t: 'explore' }); chat(eyes[0], true); } });
  const vans = s.filter(u => u.type === 'van'), full = vans.filter(v => v.load && v.load.length);
  if (vans.length) out.push({ key: 'E', name: '태우기', sub: `${vans.reduce((n, v) => n + (v.load || []).length, 0)}/${vans.length * VAN.seats}`, tip: '주변의 지상 부대를 가까운 순서로 부릅니다. 부대를 골라 수송선을 오른쪽 클릭해도 탑니다', off: vans.every(v => !g.seats(v)), run() { const e = vans.map(v => g.load(v)); tryDo(e.every(Boolean) && e[0]); chat(vans[0], true); } }, { key: 'R', name: '내리기', sub: full.length ? '내릴 곳 클릭' : '빈 수송선', off: !full.length, run() { if (!full.length) return tryDo('태운 부대가 없습니다'); mode = { drop: true }; } });
  if (mine().f === 'brood' && s.some(u => u.unit && u.def.titan)) { const why = g.idleArm(0, 'ring'); out.push({ key: 'E', name: ARMS.ring.name, sub: why || cost(ARMS.ring.cost), tip: `거대 생물 모두가 클릭한 곳을 둘러쌉니다. 제자리에서 ${ARMS.ring.hold}초를 버티면 고리 안의 적 유닛이 모두 내 것이 됩니다`, off: !!why || !g.canPay(0, ARMS.ring.cost), run() { if (why) return tryDo(why); mode = { ring: true }; } }); }
  const able = s.filter(u => g.skillOf(u));
  if (able.length) {
    const names = [...new Set(able.map(u => SKILLS[g.skillOf(u)].name))], ready = able.filter(u => !(u.sk > g.time)).length, wait = Math.ceil(Math.min(...able.map(u => (u.sk || 0) - g.time)));
    out.push({ key: 'D', name: names.length > 2 ? `기술 ${names.length}가지` : names.join(', '), tip: names.join(', '), sub: ready ? `준비 ${ready}/${able.length}` : `${wait}초 뒤`, off: !ready, run() { const e = g.cast(able); if (e) tryDo(e); } });
  }
  if (workers.length) out.push({ key: 'B', name: '짓기', sub: '건물 고르기', run() { buildMenu = true; } });
  if (workers.length && mine().f === 'brood') out.push({ key: 'T', name: '흙에서 캐기', sub: mine().tech.has('deep') ? '거대 생물 고르기' : DEEP.name.brood + ' 연구 필요', off: !mine().tech.has('deep'), run() { buildMenu = 'dig'; } });
  return out;
}
const ROLE = { core: '일꾼을 만들고 자원을 모읍니다', home: '인구를 늘립니다', forge: '전투 부대를 만듭니다', lab: '변신, 기술, 무기를 연구합니다', tower: '다가오는 적을 공격합니다', wall: '입구를 막습니다. 내 부대는 지나가고 적의 지상 부대는 부숴야 지나갑니다', pad: '연료가 차면 스타쉽을 쏩니다. 옆에 적이 있으면 멈춥니다' };
// 유닛이 말한다. 자막은 머리 위에 뜬다
function chat(u, order, any) { const text = u && u.unit && (u.side === 0 || any) && Sound.say(u.f, u.type, order, g.sides[u.home].mind); if (text) bubble = { u, text, end: performance.now() + 1100 + text.length * 70 }; else if (u && u.bld) Sound.play('select', u.f, .1); return !!text; }
const obey = u => u.length && chat(u.find(fights) || u[0], true) || Sound.play('dig', null, .1);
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
  $('rm').textContent = s.mineral; $('rg').textContent = s.gas; $('rc').textContent = s.chip; $('rc').previousElementSibling.className = s.f === 'brood' ? 'c dirt' : 'c'; $('rc').parentNode.title = s.f === 'brood' ? '오염' : '칩'; $('re').textContent = s.f === 'brood' ? `먹은 횟수 ${s.eaten}` : `전기 ${g.power(0)}`; $('rp').textContent = `${p.used}/${p.cap}`; $('rv').textContent = s.f === 'on' ? `모델 v1.${s.ver}` : s.f === 'brood' ? `미니버그 ${g.own(0, 'mite').length}` : ''; $('rt').textContent = `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`;
  // 두 진영의 프로젝트는 서로에게 공개된다
  const rows = g.sides.flatMap((x, i) => { if (x.gone) return []; const a = g.arming(i); if (a) return [[i, `${who(i)} · ${a.name}`, Math.min(1, a.p), a.raw ? '짓는 중' : a.p >= 1 ? '발사 준비' : a.held ? '멈춤' : '준비 중']]; const k = Object.keys(PROJECT).find(k => PROJECT[k].f === x.f); if (!k) return []; const b = g.projectOf(i), done = x[PROJECT[k].done], shut = k === 'rsi' && g.foes(i).some(o => o.sealed);
    return [[i, `${who(i)} · ${PROJECT[k].name}`, done ? 1 : b ? b.qt / PROJECT[k].time : x.ckpt, done ? '완료' : shut ? '봉인됨' : b ? (b.stalled ? '방해받아 멈춤' : '진행 중') : x.ckpt ? '중단' : '대기']]; });
  const fb = g.fab, owner = fb.side === null ? '주인 없음' : `${who(fb.side)} 차지`, took = fb.hold / FAB.take;
  rows.unshift([fb.hold ? fb.by : fb.side ?? 0, '초미세 팹', fb.hold ? took : fb.side === null ? 0 : 1, fb.busy ? '교전 중' : fb.hold ? `${who(fb.by)} 점령 중` : owner]);
  const eats = i => g.sides[i].f === 'brood' ? `먹은 횟수 ${g.sides[i].eaten}` : `전기 ${g.power(i)}`, rare = g.sides.findIndex((_, i) => g.owns(i, 'rare'));
  $('grid').textContent = g.sides.map((x, i) => `${who(i)} ${x.gone ? '전멸' : eats(i)}`).join(' · ') + ` · 희토류 ${rare < 0 ? '주인 없음' : who(rare)}`;
  $('plot').querySelector('b').textContent = camp ? '부트캠프' : Story.chapter(g); $('plot').querySelector('p').textContent = camp ? '상대는 공격하지 않습니다. 자원은 저절로 차고, 만들기와 연구는 여섯 배 빠릅니다.' : Story.goal(g);
  fill('bars', JSON.stringify(rows.map(r => [r[0], r[1], r[2] * 200 | 0, r[3]])), () => rows.map(([i, name, v, st]) => { const e = el('div', {}, el('span', { textContent: name }), el('span', { textContent: `${st} ${v * 100 | 0}%` }), el('i')); e.style.setProperty('--v', v * 100 + '%'); e.style.setProperty('--t', Art.TEAM[i]); return e; }));
  const kinds = new Map(); for (const u of sel) if (u.side === 0) kinds.set(u.def.name, (kinds.get(u.def.name) || 0) + 1);
  fill('squad', sel.length > 1 ? JSON.stringify([...kinds]) : '', () => sel.length > 1 ? [...kinds].map(([n, k]) => el('button', { textContent: `${n} ${k}`, title: n + '만 고르기', onclick() { sel = sel.filter(u => u.def.name === n); chat(sel[0]); } })) : []);
  const quick = Object.entries(PICKS).map(([k, [n, list]]) => [k, n, list().length]), sets = Object.entries(groups).map(([k, l]) => [k, l.filter(o => o.hp > 0).length]).filter(x => x[1]);
  fill('quick', JSON.stringify([quick, sets]), () => [...quick.map(([k, n, c]) => el('button', { className: c ? '' : 'off', onclick() { choose(k); this.blur(); } }, el('kbd', { textContent: k }), ` ${n} ${k === 'V' ? '' : c}`)), el('div', { id: 'sets' }, ...(sets.length ? sets.map(([k, c]) => el('button', { title: `${k}번 부대`, onclick() { call(k); this.blur(); } }, el('kbd', { textContent: k }), ` ${c}`)) : [el('small', { textContent: '⌘+숫자로 부대 지정' })]))]);
  const f = sel[0], [h, d] = $('info').querySelectorAll('h3,p'), pc = $('face').getContext('2d');
  pc.setTransform(2, 0, 0, 2, 0, 0); pc.clearRect(0, 0, 80, 80);
  if (f) { pc.translate(40, 40); f.def.wall ? (pc.scale(.62, .62), Art.wall(pc, f.f, 'v', g.time, f.prog)) : f.prog < 1 ? Art.bld(pc, f.f, f.type, 22, g.time, f.prog) : Art.portrait(pc, f.f, f.type, f.def.form, 30, 76, 74, g.time); }
  const label = q => q === 'up' ? s.def.up : q === 'deep' ? DEEP.name[s.f] : q === 'last' ? LAST.name[s.f] : (s.def.units[q] || PROJECT[q] || s.def.tech[q]).name;
  h.textContent = !f ? '선택 없음' : sel.length > 1 ? `${f.def.name} 외 ${sel.length - 1}` : f.def.name;
  d.textContent = !f ? '왼쪽 드래그로 부대를 고르세요' : f.bld ? (!f.done ? `${f.def.titan ? '캐는' : '짓는'} 중 ${f.prog * 100 | 0}%` : f.queue.length && f.side === 0 ? `${label(f.queue[0])} ${f.qt / (s.def.units[f.queue[0]] || g.spec(f.queue[0], 0)).time * 100 | 0}% · 대기 ${f.queue.length}` : `체력 ${Math.ceil(f.hp)}/${f.max} · ${ROLE[f.type]}`) : `체력 ${Math.ceil(f.hp)}/${f.max}${f.type === 'van' ? '' : ` · 공격 ${f.def.dmg} · 사거리 ${f.def.range}`}${f.def.text ? ' · ' + f.def.text : ''}${f.def.titan && g.sides[f.home].mind ? ` · 지능: ${f.def.wit}` : ''}`;
  const list = commands(); $('cmds').className = list.some(o => o.wide) ? 'two' : '';
  fill('cmds', JSON.stringify(list), () => list.map((o, i) => { const b = el('button', { className: (o.off ? 'off' : '') + (o.wide ? ' wide' : ''), title: o.tip || '', onclick() { commands()[i]?.run(); b.blur(); } }, el('b', {}, el('kbd', { textContent: o.key }), o.name), ...(o.note ? [el('small', { textContent: o.note })] : []), el('small', { textContent: o.sub })); return b; }));
}

// ── 입력 ──
const at = e => ({ x: e.clientX - I.left, y: e.clientY - I.top });
// 떠 있는 유닛은 그림자가 아니라 몸이 눌린다
const body = o => ({ x: o.x, y: o.y - (o.bld ? 0 : Art.lift(o.f, o.type, o.def.form, o.r)) });
const under = p => g.ents.filter(o => dist(body(o), p) < o.r + (air(o) ? 9 : 5) && g.knows(o)).sort((a, b) => !!a.bld - !!b.bld || dist(body(a), p) - dist(body(b), p))[0] || null;
const army = () => sel.filter(u => u.unit && u.side === 0);
function ping(x, y, col) { fx.push({ k: 'ring', x, y, col, t: 0, d: .45 }); }
cv.onmousedown = e => {
  if (!g || paused) return; const p = at(e);
  if (e.button === 2 || e.ctrlKey) {
    if (mode) { mode = null; return; }
    const u = army();
    if (u.length) { ping(p.x, p.y, g.smart(u, p.x, p.y, under(p)) === 'atk' ? Art.TEAM[1] : Art.TEAM[0]); obey(u); }
    else sel.filter(b => b.bld && b.side === 0).forEach(b => { b.rally = p; ping(p.x, p.y, Art.TEAM[0]); });
    return;
  }
  if (mode?.build) { const w = army().filter(u => u.type === 'worker').sort((a, b) => dist(a, p) - dist(b, p))[0]; if (!w || tryDo(g.build(w, mode.build, p.x, p.y))) { mode = null; buildMenu = false; } return; }
  if (mode?.drop) { const vans = army().filter(u => u.type === 'van' && u.load && u.load.length); vans.forEach((v, i) => g.drop(v, p.x + i * 40, p.y)); ping(p.x, p.y, Art.TEAM[0]); obey(vans); mode = null; return; }
  if (mode?.ring) { if (tryDo(g.encircle(0, p.x, p.y))) mode = null; return; }
  if (mode?.amove) { g.send(army(), 'amove', p.x, p.y); ping(p.x, p.y, Art.TEAM[1]); obey(army()); mode = null; return; }
  drag = { ...p, shift: e.shiftKey };
};
onmousemove = e => { mouse = at(e); };
onmouseup = e => {
  if (!drag || !g) return; const p = at(e), d = drag; drag = null;
  let hit;
  if (Math.hypot(p.x - d.x, p.y - d.y) < 6) {
    const one = under(p);
    hit = !one ? [] : e.detail > 1 && one.side === 0 ? g.own(0, one.type) : [one]; // 두 번 클릭: 같은 종류 전부
  } else {
    const [x0, x1, y0, y1] = [Math.min(p.x, d.x), Math.max(p.x, d.x), Math.min(p.y, d.y), Math.max(p.y, d.y)];
    const box = g.own(0).filter(o => { const { x, y } = body(o); return x > x0 && x < x1 && y > y0 && y < y1; }), units = box.filter(o => o.unit), fighters = units.filter(fights);
    hit = fighters.length ? fighters : units.length ? units : box.slice(0, 1);
  }
  sel = d.shift ? [...new Set([...sel.filter(o => o.side === 0), ...hit])] : hit; buildMenu = false;
  if (hit.length && hit[0].side === 0) chat(hit[0]);
};
oncontextmenu = e => e.preventDefault();
onkeydown = e => {
  const k = e.code.replace(/^(Key|Digit)/, ''); // 한글 입력 상태에서도 자리로 판단
  if (k === 'Slash' && !e.metaKey) return help(); if (k === 'Enter' && camp && !paused && $('help').hidden) { e.preventDefault(); if (camp.done && !e.repeat) next(); return; }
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
  if (camp && camp.tick(ui(), g.ev)) { Sound.play('done'); toast(camp.now.title + ' 완료'); }
  const pan = e => e.x / W * 2 - 1, dark = e => !g.sees({ x: e.x, y: e.y }) && (e.tx === undefined || !g.sees({ x: e.tx, y: e.ty })); // 안개 속 일은 보이지도 들리지도 않는다
  for (const e of g.ev) {
    if (/^(shot|die|morph|cast|dash|laser)$/.test(e.t) && dark(e)) continue;
    if (e.t === 'cast' && g.sides[e.side].mind) { const u = g.byId.get(e.id); if (u?.def.titan) chat(u, true, true); } // 지능을 얻은 거대 생물은 싸우면서 말한다
    if (e.t === 'shot') { heat++; fx.push({ k: 'shot', ...e, t: 0, d: e.melee ? .12 : .2 }); if (!e.chain) Sound.play('hit', [e.f, e.u || 'b', e.form], .06, pan(e)); }
    else if (e.t === 'die') { for (let i = 0; i < (e.bld ? 26 : 9); i++) fx.push({ k: 'bit', x: e.x, y: e.y, a: Math.random() * 7, v: 20 + Math.random() * (e.bld ? 130 : 70), s: 2 + Math.random() * (e.bld ? 8 : 4), col: FACTIONS[e.f].color, t: 0, d: .5 + Math.random() * .5 }); Sound.play(e.bld ? 'boom' : 'fall', [e.f, e.u], .08, pan(e)); }
    else if (e.t === 'morph') { fx.push({ k: 'morph', x: e.x, y: e.y, r: e.r, col: FACTIONS[g.sides[e.side].f].color, t: 0, d: 1.1 }); if (e.side === 0) Sound.play('morph', null, .5); }
    else if (e.t === 'story') { if (camp) continue; if (/Done|rollback|unseal|mindLost|grok/.test(e.k)) { talkQ = []; talkEnd = 0; Sound.play('morph', null, .5); } talkQ.push(...Story.lines(g, e)); } // 큰 사건은 밀린 대사를 건너뛴다
    else if (e.t === 'surge') { surges.push({ ...e, t: 0, d: e.wait + e.max / e.v }); Sound.play(e.k, null, .5); }
    else if (e.t === 'turn') { if (!dark(e)) { fx.push({ k: 'morph', x: e.x, y: e.y, r: e.r, col: Art.TEAM[e.side], t: 0, d: 1.1 }); Sound.play('turn', null, .12, pan(e)); } }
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
const air = o => o.def && !o.bld && Art.lift(o.f, o.type, o.def.form, o.r) > 0 ? 1 : 0; // 떠 있으면 땅 위의 모든 것보다 나중에 그린다
function draw(t, dt) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  if (!g) { for (const [i, n] of items.entries()) Art.node(c, { ...n, id: i, kind: n.folder ? 'gas' : 'mineral', amt: 1, max: 1 }, t); return; }
  c.drawImage(ground, 0, 0, W, H);
  for (const q of g.land.gates) if (!g.ents.some(e => e.gate === q && g.knows(e))) Art.gate(c, q, t, mode?.build === 'wall' && g.canPlace(0, 'wall', q.x, q.y));
  const chosen = new Set(sel), shown = g.ents.filter(e => g.knows(e));
  for (const e of shown) { // 발밑 고리: 민트는 나, 주홍은 상대
    if (e.def.wall) { c.save(); c.translate(e.x, e.y); if (e.gate.dir === 'h') c.rotate(-Art.TAU / 4); c.lineWidth = chosen.has(e) ? 4 : 2; c.strokeStyle = Art.TEAM[e.side]; c.strokeRect(-19, -54, 38, 108); c.restore(); continue; }
    c.beginPath(); c.ellipse(e.x, e.y + e.r * (e.bld ? .35 : .7), e.r * (e.bld ? 1.3 : 1.15), e.r * (e.bld ? .85 : .68), 0, 0, Art.TAU); c.lineWidth = chosen.has(e) ? 3 : 1.3; c.strokeStyle = Art.TEAM[e.side]; c.globalAlpha = chosen.has(e) ? 1 : .6; c.stroke(); c.globalAlpha = 1;
  }
  for (const i of g.sides.keys()) { // 이 원 안에 상대가 들어오면 프로젝트가 멈춘다
    const b = g.projectOf(i); if (!b) continue;
    c.strokeStyle = b.stalled ? '#ff7a5c' : FACTIONS[b.f].color; c.lineWidth = 2; c.globalAlpha = .8; c.setLineDash([10, 8]); c.lineDashOffset = b.stalled ? 0 : -t * 30; c.beginPath(); c.arc(b.x, b.y, GUARD_R, 0, Art.TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    Art.glow(c, b.x, b.y, b.r * (1.8 + Math.sin(t * 3) * .2), FACTIONS[b.f].color + '99');
  }
  for (const [i, s] of g.sides.entries()) if (s.f === 'brood') { // 균사 네트워크: 에그룸과 먹은 자리를 잇는 실. 지능이 자라면 신호가 흐른다
    const knots = [...shown.filter(e => e.bld && !e.def.wall && e.side === i && e.done), ...g.sites.filter(f => f.dead && f.husk === i)], live = s.mind || !!g.projectOf(i);
    c.lineCap = 'round'; knots.forEach((b, n) => { if (!n) return; const a = knots.slice(0, n).reduce((p, q) => dist(p, b) < dist(q, b) ? p : q), L = dist(a, b), nx = (a.y - b.y) / L, ny = (b.x - a.x) / L;
      for (const w of [-1, 0, 1]) { const bend = Math.sin(b.x + w * 2) * L * .13 + w * 9, mx = (a.x + b.x) / 2 + nx * bend, my = (a.y + b.y) / 2 + ny * bend; c.globalAlpha = w ? .35 : .6; c.strokeStyle = '#f2ead0'; c.lineWidth = w ? 1 : 2; c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(mx, my, b.x, b.y); c.stroke();
        if (live) { const p = (t * .35 + n * .37 + w * .3 + 1) % 1, q = 1 - p; Art.glow(c, q * q * a.x + 2 * q * p * mx + p * p * b.x, q * q * a.y + 2 * q * p * my + p * p * b.y, s.mind ? 11 : 7, '#c8ff5aee'); } } }); c.globalAlpha = 1;
  }
  for (const [i, s] of g.sides.entries()) { // 최후의 무기를 준비하는 모습
    const pad = s.f === 'dawn' && shown.find(e => e.type === 'pad' && e.side === i && e.done);
    if (pad && !(pad.fuel >= 1)) { c.strokeStyle = pad.stalled ? '#ff7a5c' : '#ffc861'; c.lineWidth = 2; c.globalAlpha = .8; c.setLineDash([10, 8]); c.lineDashOffset = pad.stalled ? 0 : -t * 30; c.beginPath(); c.arc(pad.x, pad.y, GUARD_R, 0, Art.TAU); c.stroke(); c.setLineDash([]); c.lineWidth = 5; c.beginPath(); c.arc(pad.x, pad.y, GUARD_R, -Art.TAU / 4, -Art.TAU / 4 + Art.TAU * (pad.fuel || 0)); c.stroke(); c.globalAlpha = 1; }
    if (s.link) { const B = shown.filter(b => b.bld && b.side === i && b.done && !b.def.wall), n = B.length; B.forEach((a, j) => B.slice(j + 1).forEach((b, k) => { if (n > 7 && (j + k) % 3) return; const q = (t * .8 + j * .3 + k * .17) % 1; c.globalAlpha = s.link.held ? .25 : .25 + s.link.p * .6; c.strokeStyle = s.link.held ? '#ff7a5c' : '#8fe9ff'; c.lineWidth = 1 + s.link.p * 2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); if (!s.link.held) Art.glow(c, a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q, 9, '#ff9bd2ee'); })); c.globalAlpha = 1; }
    if (s.ring) { const T = g.ringed(i).map(u => [Math.atan2(u.y - s.ring.y, u.x - s.ring.x), u]).sort((a, b) => a[0] - b[0]), R = ARMS.ring.r; c.strokeStyle = '#f2ead0'; c.setLineDash([4, 9]); c.globalAlpha = .5; c.lineWidth = 2; c.beginPath(); c.arc(s.ring.x, s.ring.y, R + 45, 0, Art.TAU); c.stroke(); c.setLineDash([]);
      T.forEach(([, a], j) => { const b = T[(j + 1) % T.length][1], q = s.ring.tied ? 1 : .15 + .1 * Math.sin(t * 3), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (!g.knows(a) || !g.knows(b)) return; c.globalAlpha = s.ring.tied ? .9 : .4; c.strokeStyle = '#c8ff5a'; for (const w of [-1, 0, 1]) { c.lineWidth = w ? 1.5 : 3; c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(mx + (mx - s.ring.x) * .6 + Math.sin(t * 2 + w * 2) * 9, my + (my - s.ring.y) * .6 + w * 9, a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q); c.stroke(); } });
      if (s.ring.p) { c.globalAlpha = .9; c.lineWidth = 5; c.strokeStyle = '#c8ff5a'; c.beginPath(); c.arc(s.ring.x, s.ring.y, R + 45, -Art.TAU / 4, -Art.TAU / 4 + Art.TAU * s.ring.p); c.stroke(); } c.globalAlpha = 1; }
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
  for (const o of [...g.nodes, ...shown].sort((a, b) => air(a) - air(b) || a.y - b.y)) {
    if (!o.def) { Art.node(c, o, t); Art.cover(c, g.land, crag, o.x, o.y + 8, 20); continue; }
    const f = o.f;
    c.save(); c.translate(o.x, o.y);
    if (o.def.wall) Art.wall(c, f, o.gate.dir, t, o.prog); else if (o.bld) Art.bld(c, f, o.type === 'pad' && o.flown && !(o.fuel >= 1) ? 'padx' : o.type, o.r, t, o.prog);
    else {

      const hit = Math.max(0, 1 - (g.time - (o.shotAt ?? -9)) / .15) * 4; c.translate(Math.cos(o.face) * hit, Math.sin(o.face) * hit); // 공격할 때 몸을 내지른다
      Art.unit(c, f, o.type, o.r, o.face, t + o.id * .37, o.vx || o.vy, o.def.form); c.translate(0, -Art.lift(f, o.type, o.def.form, o.r));
      if (o.def.titan && g.sides[o.home].mind) Art.wit(c, o.r, t);
      if (o.guard > g.time) { c.globalAlpha = .75; c.strokeStyle = '#ffa24d'; c.lineWidth = 2; c.setLineDash([5, 3]); c.beginPath(); c.arc(0, 0, o.r * 1.5, 0, Art.TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
      if (o.stun > g.time) { c.strokeStyle = '#c9f4ff'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 3; i++) { const a = t * 7 + i * 2.1, x = Math.cos(a) * o.r, y = Math.sin(a) * o.r * .4 - o.r; c.moveTo(x, y - 4); c.lineTo(x + 3, y); c.lineTo(x - 2, y + 1); c.lineTo(x + 1, y + 6); } c.stroke(); }
      if (o.def.swarm && o.kin) { c.globalAlpha = .5; c.strokeStyle = '#ff9bd2'; c.lineWidth = 1; for (const a of g.ents) if (a.id > o.id && a.def.swarm && a.side === o.side && dist(a, o) < 90) { c.beginPath(); c.moveTo(0, 0); c.lineTo(a.x - o.x, a.y - o.y); c.stroke(); } c.globalAlpha = 1; } // 군집을 잇는 선
      if (o.fast > g.time) Art.glow(c, 0, 0, o.r * 2, '#8fe9ff66');
      if (g.raging(o)) Art.glow(c, 0, 0, o.r * (2.2 + Math.sin(t * 14) * .4), '#ff3f92aa');
      if (o.def.aura) { c.globalAlpha = .35; c.strokeStyle = '#ffc46a'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, o.def.aura * (t * .5 % 1), 0, Art.TAU); c.stroke(); c.globalAlpha = 1; }
      if (o.jam > g.time) { c.fillStyle = '#ffd27a'; for (let i = 0; i < 3; i++) c.fillRect(Math.sin(t * 9 + i * 2 + o.id) * o.r, -o.r + i * o.r * .8, 7, 1.6); }
      if (o.side !== o.home) { c.font = '900 11px ui-monospace,monospace'; c.textAlign = 'center'; c.fillStyle = '#7dffb0'; c.fillText('sudo', 0, -o.r * 1.9); }
      if (o.load) o.load.forEach((_, i) => { Art.disc(c, (i - (o.load.length - 1) / 2) * 7, o.r + 4, 3, '#10262c'); Art.disc(c, (i - (o.load.length - 1) / 2) * 7, o.r + 4, 2.2, Art.TEAM[o.side]); });
      if (o.carry) Art.disc(c, 0, -o.r - 3, 3.4, o.carry === 'gas' ? '#b99cff' : '#ffc861');
    }
    c.restore(); if (!o.def.wall && !air(o)) Art.cover(c, g.land, crag, o.x, o.y + o.r * .6, o.r);
    if (chosen.has(o) || o.hp < o.max) { const w = o.r * 1.8, y = o.y - (o.def.wall ? o.r * 1.35 : Art.crown(o.f, o.type, o.def.form, o.r, o.bld)) - 6; c.fillStyle = '#10262ccc'; c.fillRect(o.x - w / 2 - 1, y - 1, w + 2, 5); c.fillStyle = o.hp / o.max > .35 ? Art.TEAM[o.side] : '#ffc861'; c.fillRect(o.x - w / 2, y, w * Math.max(0, o.hp / o.max), 3); }
  }
  for (const e of fx) {
    e.t += dt; const p = Math.min(1, e.t / e.d);
    if (e.k === 'ring') { c.globalAlpha = 1 - p; c.lineWidth = 2; c.strokeStyle = e.col; c.beginPath(); c.arc(e.x, e.y, 5 + p * 17, 0, Art.TAU); c.stroke(); }
    else if (e.k === 'bit') { c.globalAlpha = 1 - p; const x = e.x + Math.cos(e.a) * e.v * p, y = e.y + Math.sin(e.a) * e.v * p; Art.poly(c, [[x, y - e.s], [x + e.s, y + e.s], [x - e.s, y + e.s * .5]], e.col); }
    else if (e.k === 'morph') { c.globalAlpha = 1 - p; Art.glow(c, e.x, e.y, e.r * (1.5 + p * 2), e.col + 'cc'); for (let i = 0; i < 7; i++) { const a = i * .9 + p * 5, d = e.r * (.6 + p * 1.6); Art.poly(c, [[e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - 4], [e.x + Math.cos(a) * d + 3, e.y + Math.sin(a) * d], [e.x + Math.cos(a) * d, e.y + Math.sin(a) * d + 4]], '#fff'); } }
    else if (e.k === 'wave') { // 전기 웨이브, 실드, 땅속 습격
      const col = { shock: '#8fe0ff', storm: '#a5f0c8', shield: '#ffa24d', wall: '#d9b98a', burrow: '#b98a5c' }[e.s], R = e.r * (1 - (1 - p) ** 3); c.globalAlpha = 1 - p; c.strokeStyle = col; c.lineWidth = 5 * (1 - p) + 1; c.beginPath();
      if (e.s === 'shock' || e.s === 'storm') for (let i = 0; i <= 40; i++) { const a = i / 40 * Art.TAU, d = R + (i % 2 ? 7 : -7) * Math.sin(i * 7 + e.t * 40); c.lineTo(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d); } else c.arc(e.x, e.y, R, 0, Art.TAU);
      c.stroke(); Art.glow(c, e.x, e.y, Math.max(1, R), col + '77'); if (e.s === 'burrow') for (let i = 0; i < 9; i++) Art.disc(c, e.x + Math.cos(i * .7) * R, e.y + Math.sin(i * .7) * R - Math.sin(p * 3) * 18, 5 * (1 - p) + 1, '#75492b');
    }
    else if (e.k === 'laser') { c.lineCap = 'round'; for (const [w, col] of [[13, '#ff5b3d55'], [6, '#ff7a5c'], [2.4, '#fff']]) { c.globalAlpha = 1 - p; c.strokeStyle = col; c.lineWidth = w * (1 - p * .6); c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.tx, e.ty); c.stroke(); } Art.glow(c, e.x, e.y, 24, '#ff7a5ccc'); }
    else if (e.k === 'dash') { c.globalAlpha = (1 - p) * .8; c.strokeStyle = '#e6ff8a'; c.lineWidth = 6 * (1 - p); c.lineCap = 'round'; c.beginPath(); c.moveTo(e.x, e.y); c.quadraticCurveTo((e.x + e.tx) / 2, Math.min(e.y, e.ty) - 26, e.tx, e.ty); c.stroke(); }
    else { const x = e.x + (e.tx - e.x) * p, y = e.y + (e.ty - e.y) * p;
      if ((CHIP[e.u] || e.u === 'grok') && (!e.melee || e.u === 'grok')) { const k = CHIP[e.u]?.color || '#ff5fa2'; c.globalAlpha = 1 - p; c.strokeStyle = k; c.lineWidth = e.u === 'as' ? 5 * (1 - p) + 1 : 2.4; c.beginPath(); if (e.u === 'grok') for (const i of [-9, 0, 9]) { c.moveTo(e.tx - 14 + i, e.ty - 16); c.quadraticCurveTo(e.tx + 6 + i, e.ty, e.tx - 6 + i, e.ty + 16); } else { c.moveTo(e.x, e.y); c.lineTo(e.tx, e.ty); } c.stroke(); Art.glow(c, e.tx, e.ty, e.u === 'as' ? 26 : 13, k + 'cc'); }
      else if (EATERS[e.u] && !e.melee) { const col = EATERS[e.u].color, big = e.u === 'pt';
        if (e.u === 'wx' || e.u === 'sw') { c.globalAlpha = 1 - p; c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); c.moveTo(e.x, e.y); if (e.u === 'wx') c.quadraticCurveTo((e.x + e.tx) / 2, (e.y + e.ty) / 2 + 16 * Math.sin(p * 9), e.tx, e.ty); else for (let i = 1; i < 7; i++) c.lineTo(e.x + (e.tx - e.x) * i / 6 + Math.sin(i * 8 + e.ty) * 5 * (i < 6), e.y + (e.ty - e.y) * i / 6 + Math.cos(i * 6 + e.tx) * 5 * (i < 6)); c.stroke(); Art.glow(c, e.tx, e.ty, 13, col + 'cc'); }
        else { const h = Math.sin(p * Math.PI) * (big ? 38 : 9); Art.glow(c, x, y - h, big ? 22 : 15, col + 'dd'); for (let i = 0; i < 4; i++) Art.disc(c, x - (e.tx - e.x) * .035 * i, y - h * (1 - i * .06) + Math.sin(i * 5 + p * 12) * 3, (big ? 5 : 3.4) - i * .8, i ? col : '#fffbe6'); } }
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
  // 최후의 무기는 안개 위에 그린다. 모두가 보고 듣는 일이다
  for (const e of surges) {
    e.t += paused ? 0 : dt; const R = Math.max(0, e.t - e.wait) * e.v, fade = 1 - Math.max(0, R / e.max - .75) * 4, col = { star: '#bfe6ff', link: '#ff9bd2', ring: '#c8ff5a' }[e.k];
    if (e.k === 'star' && e.t < e.wait + 2) { const h = (e.t / e.wait) ** 2 * (e.y + 120) * .8; c.save(); c.translate(e.x, e.y - h); Art.glow(c, 0, 20, 60, '#ffb35ccc'); Art.rocket(c, 34, t); c.restore(); for (let i = 0; i < 12; i++) { c.globalAlpha = Math.max(0, .9 - e.t * .18); Art.glow(c, e.x + Math.cos(i * 2.4) * (20 + e.t * 34), e.y + 14 + Math.sin(i * 2.4) * (8 + e.t * 12), 20 + e.t * 14, '#fff8ea'); } c.globalAlpha = 1; }
    if (R > 0) { c.globalAlpha = Math.max(0, fade); c.strokeStyle = col; for (const [w, a] of [[16, .18], [4, .9]]) { c.globalAlpha = Math.max(0, fade) * a; c.lineWidth = w; c.beginPath(); c.arc(e.x, e.y, Math.min(R, e.max), 0, Art.TAU); c.stroke(); }
      c.globalAlpha = Math.max(0, fade); const n = 22; for (let i = 0; i < n; i++) { const a = i / n * Art.TAU + e.t * .15, x = e.x + Math.cos(a) * R, y = e.y + Math.sin(a) * R;
        if (e.k === 'star') { Art.poly(c, [[x - 8, y - 32], [x + 8, y - 32], [x + 8, y - 29], [x - 8, y - 29]], '#8fd0ff'); Art.disc(c, x, y - 30, 2.4, '#fff'); c.strokeStyle = '#bfe6ff66'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - 28); c.lineTo(x - 7, y); c.moveTo(x, y - 28); c.lineTo(x + 7, y); c.stroke(); }
        else if (e.k === 'link') { c.font = '900 13px ui-monospace,monospace'; c.textAlign = 'center'; c.fillStyle = i % 2 ? '#8fe9ff' : '#ff9bd2'; c.fillText(i * 7 % 3 ? '1' : '0', x, y); }
        else { Art.poly(c, [[x - 2, y], [x + 2, y], [x + 1.5, y - 9], [x - 1.5, y - 9]], '#f2ead0'); Art.disc(c, x, y - 10, 4.5, '#e9ff9a'); } } }
    c.globalAlpha = 1;
  }
  surges = surges.filter(e => e.t < e.d);
  if (camp) ghost(t);
  if (mode?.ring) { c.strokeStyle = '#c8ff5a'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.arc(mouse.x, mouse.y, ARMS.ring.r + 45, 0, Art.TAU); c.stroke(); c.setLineDash([]); }
  if (bubble) { // 말풍선
    const { u, text, end } = bubble; if (performance.now() > end || u.hp <= 0) bubble = null; else {
      c.font = '700 13px "Apple SD Gothic Neo",sans-serif'; const w = c.measureText(text).width + 20, x = Math.max(4, Math.min(W - w - 4, u.x - w / 2)), y = Math.max(4, u.y - u.r * 2 - 34);
      c.fillStyle = '#f4ead4'; c.beginPath(); c.roundRect(x, y, w, 25, 4); c.fill(); Art.poly(c, [[u.x - 5, y + 24], [u.x + 5, y + 24], [u.x, y + 31]], '#f4ead4'); c.fillStyle = '#10262c'; c.textAlign = 'left'; c.fillText(text, x + 10, y + 17);
    }
  }
  if (mode?.build === 'wall') { const q = g.gateNear(mouse.x, mouse.y); if (q && g.canPlace(0, 'wall', q.x, q.y)) { c.save(); c.translate(q.x, q.y); c.globalAlpha = .7; Art.wall(c, pick, q.dir, t); c.restore(); } }
  else if (mode?.build) { const d = mine().def.blds[mode.build], ok = g.canPlace(0, mode.build, mouse.x, mouse.y); c.save(); c.translate(mouse.x, mouse.y); c.globalAlpha = .65; Art.bld(c, pick, mode.build, d.r, t); c.globalAlpha = 1; c.lineWidth = 2; c.strokeStyle = ok ? Art.TEAM[0] : Art.TEAM[1]; c.beginPath(); c.arc(0, 0, d.r, 0, Art.TAU); c.stroke(); if (d.range) { c.globalAlpha = .4; c.beginPath(); c.arc(0, 0, d.range, 0, Art.TAU); c.stroke(); } c.restore(); }
  if (drag) { c.strokeStyle = Art.TEAM[0]; c.fillStyle = '#8ff0cf22'; c.lineWidth = 1; c.fillRect(drag.x, drag.y, mouse.x - drag.x, mouse.y - drag.y); c.strokeRect(drag.x, drag.y, mouse.x - drag.x, mouse.y - drag.y); }
  cv.style.cursor = mode ? 'crosshair' : 'default';
}
let prev = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(.1, (now - prev) / 1000); prev = now;
  if (g && !paused && g.winner === null) {
    for (acc += dt; acc >= DT; acc -= DT) g.step();
    events(); sel = sel.filter(e => e.hp > 0 && g.byId.has(e.id)); hud(); if (camp) coach(); else talk(now);
    if (g.winner !== null) { Sound.music('title'); Sound.play(g.winner ? 'lose' : 'win'); const t = g.time | 0, [name, text] = Story.ending(g); $('bpause').hidden = $('hud').hidden = true; menu(name, `${g.winner ? '패배' : '승리'} · ${t / 60 | 0}분 ${t % 60}초. ${text}`); }
  }
  draw(now / 1000, dt); requestAnimationFrame(frame);
}
title0(); requestAnimationFrame(frame);
