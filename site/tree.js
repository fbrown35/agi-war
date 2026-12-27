// 상세 설명서의 계통도. 이름, 자판, 여는 조건은 모두 game/sim.js의 규칙에서 읽는다
(function (root) {
  const LANE = { A: 100, B: 550 };
  // 칸은 가운데 좌표. kind: bld 건물, unit 유닛, tech 연구, box 묶음. 화살표는 [여는 것, 열리는 것]
  function tree(S, f) {
    const F = S.FACTIONS[f], U = F.units, L = F.blds, nodes = [], edges = [], brood = f === 'brood', pr = Object.keys(S.PROJECT).find(k => S.PROJECT[k].f === f);
    const add = (id, kind, x, y, name, sub, o = {}) => { nodes.push({ id, kind, x, y, name, sub, w: kind === 'tech' ? 156 : 112, h: kind === 'tech' ? 60 : 116, ...o }); if (o.from) edges.push([o.from, id]); };
    const bld = (t, x, y, sub, from) => add(t, 'bld', x, y, L[t].name, sub, { pic: t, from }), unit = (t, x, y, sub, from) => add(t, 'unit', x, y, U[t].name, sub, { pic: t, from });
    const group = (id, title, list, keys, x0, x1, y, from) => { add(id, 'box', (x0 + x1) / 2, y, title, '', { w: x1 - x0, h: 144, from }); const n = list.length, d = (x1 - x0) / n; list.forEach((t, i) => add(t, 'unit', x0 + d * (i + .5), y + 14, U[t].name, keys(i), { w: d - 4, h: 108, pic: t, small: true, in: id })); };

    bld('core', 450, 66, '본진'); unit('scout', 270, 66, 'W', 'core'); unit('worker', 450, 214, 'Q', 'core');
    bld('home', 270, 214, 'B W, 인구', 'worker'); if (U.mite) unit('mite', 110, 214, '저절로 태어남', 'home');
    bld('forge', 450, 362, 'B E, 전투 부대', 'worker'); group('elite', brood ? '오염으로 키우는 생명체' : '칩으로 부르는 회사 부대', Object.keys(S.elite(f)), i => 'RTYUG'[i], 535, 890, 362, 'forge');
    unit('a', 64, 520, 'Q', 'forge'); unit('b', 192, 520, 'W', 'forge'); unit('van', 320, 520, 'F W, 수송', 'forge');
    bld('lab', 450, 520, 'B R, 연구', L.lab.need); bld('tower', 580, 520, 'B T, 방어', L.tower.need); bld('wall', 708, 520, 'B Y, 입구 막기', L.wall.need);
    unit('c', 250, 678, 'E', U.c.need); unit('jet', 385, 678, 'F Q, 공격', U.jet.need); add('up', 'tech', 750, 678, F.up, `E, 공격력 ${S.UPGRADE.max}번까지`, { from: 'lab' });

    let y = 836; const rows = 144;
    for (const P of ['A', 'B']) {
      const x = LANE[P], key = P === 'A' ? 'Q' : 'W', one = F.tech[P + 1], two = F.tech[P + 2], base = U[one.type];
      add('path' + P, 'label', x + 160, y - 56, F.paths[P], '', { w: 288, h: 22 });
      add(P + 1, 'tech', x, y + 14, one.name, `${key}, 1단계`, { from: 'lab' });
      add(P + 'base1', 'unit', x + 145, y + 14, base.name, '', { pic: one.type, from: P + 1 }); add(P + 'form1', 'unit', x + 272, y + 14, one.form.name, '새 몸', { pic: one.type, form: P + 1, from: P + 'base1' });
      add(P + 2, 'tech', x, y + 14 + rows, two.name, `${key}, 2단계`, { from: P + 1 });
      add(P + 'skill', 'unit', x + 208, y + 14 + rows, `${one.form.name}의 기술 D`, two.text, { w: 240, pic: one.type, form: P + 1, from: P + 2 });
    }
    y += 14 + rows * 2;
    if (!brood) { for (const P of ['A', 'B']) edges.push([P + 2, pr]); add(pr, 'tech', LANE.A, y, S.PROJECT[pr].name, 'R, 공개 연구'); if (U.grok) unit('grok', 245, y, 'G, 하나만', pr); y += rows; }
    for (const P of ['A', 'B']) {
      const t = F.tech[P + 3], x = LANE[P]; add(P + 3, 'tech', x, y, t.name, `${P === 'A' ? 'Q' : 'W'}, 3단계, 주 계통만`, { from: brood ? P + 2 : pr });
      add(P + 'base3', 'unit', x + 145, y, U[t.type].name, '', { pic: t.type, from: P + 3 }); add(P + 'form3', 'unit', x + 272, y, t.form.name, '최종 몸', { pic: t.type, form: P + 3, from: P + 'base3' });
      edges.push([P + 3, 'deep']);
    }
    y += rows + 20; add('deep', 'tech', LANE.A, y, S.DEEP.name[f], 'T, 마지막 연구');
    const last = Object.keys(brood ? S.TITANS : S.ROBOTS.reduce((o, k) => ({ ...o, [k]: 1 }), {}));
    group('final', brood ? `${U.worker.name}가 흙에서 캐는 거대 생물` : `${L.forge.name}에서 만드는 로봇`, last, i => `${brood ? 'T' : 'B'} ${'QWERT'[i]}`, 215, 890, y, 'deep');
    y += rows + 10; let x = LANE.A, from = 'deep';
    if (brood) { add(pr, 'tech', x, y, S.PROJECT[pr].name, 'R, 공개 연구', { from }); from = pr; x += 200; }
    add('last', 'tech', x, y, S.LAST.name[f], 'U, 최후의 무기', { from });
    if (f === 'dawn') bld('pad', x + 165, y, 'B G, 스타링크', 'last'); else add('arm', brood ? 'unit' : 'bld', x + 175, y, S.ARMS[brood ? 'ring' : 'link'].name, brood ? '거대 생물 셋, E' : `${L.core.name}, E`, { w: 150, pic: brood ? last[0] : 'core', from: 'last' });
    return { w: 900, h: y + 66, nodes, edges };
  }
  // 옆줄은 곧게, 아랫줄은 두 줄 사이에서 한 번 꺾는다
  function route(a, b) {
    if (a.y === b.y) { const s = Math.sign(b.x - a.x); return `M${a.x + s * a.w / 2} ${a.y}H${b.x - s * b.w / 2}`; }
    const top = b.y - b.h / 2, m = b.y - 84; return `M${a.x} ${a.y + a.h / 2}V${a.x === b.x ? top : `${m}H${b.x}V${top}`}`;
  }
  const api = { tree, route }; if (typeof module !== 'undefined') module.exports = api; else root.Tree = api;
})(typeof window !== 'undefined' ? window : globalThis);
