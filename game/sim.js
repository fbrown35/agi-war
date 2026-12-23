// 게임 규칙. 화면과 무관하므로 브라우저와 Node(test.js)에서 똑같이 돈다.
(function (root) {
  'use strict';
  const DT = 1 / 30, CARRY = { mineral: 5, gas: 4 }, POP_MAX = 90;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // cost: [미네랄, 가스]. tech: 계통 A·B의 1단계=변신, 2단계=기술, 3단계=주 계통만 가능한 최종 변신
  const FACTIONS = {
    brood: {
      name: '우글떼', color: '#a9d84a', trait: '번식과 포식 — 알굴이 새끼를 낳고, 발전소와 광산을 먹어치우면 더 태어납니다.',
      blurb: '땅속에서 깨어난 태고의 벌레. 끝없이 불어나 몸으로 밀어붙입니다.',
      story: '모델이 스스로를 고칠수록 서버는 뜨거워지고, 알은 빨리 깬다. 우글떼는 전기를 쓰지 않는다. 햇빛판도, 기름도, 원자로도, 희토류도 그저 먹이다.',
      units: {
        worker: { name: '굴림이', hp: 48, spd: 66, dmg: 4, range: 14, cd: 1.1, cost: [45, 0], pop: 1, time: 9, r: 8 },
        scout: { name: '등불이', hp: 34, spd: 118, dmg: 2, range: 14, cd: 1, sight: 270, cost: [40, 0], pop: 1, time: 8, r: 8, fly: true, text: '넓게 보는 정찰병. 점령은 못 함' },
        a: { name: '집게턱', hp: 54, spd: 80, dmg: 5.6, range: 15, cd: .85, count: 2, cost: [85, 0], pop: 2, time: 15, r: 9 },
        b: { name: '끓는배', hp: 74, spd: 62, dmg: 11, range: 92, cd: 1.4, splash: 16, cost: [70, 30], pop: 2, time: 17, r: 10 },
        c: { name: '장수뿔', hp: 370, spd: 48, dmg: 34, range: 20, cd: 1.5, splash: 26, cost: [170, 110], pop: 5, time: 32, r: 17, need: 'lab' },
        mite: { name: '톡톡이', hp: 19, spd: 90, dmg: 2.2, range: 13, cd: .8, cost: [0, 0], pop: 0, time: 1, r: 6 },
      },
      blds: {
        core: { name: '큰흙탑', hp: 1400, r: 44, cost: [340, 0], time: 56, pop: 12 },
        home: { name: '알굴', hp: 420, r: 22, cost: [85, 0], time: 16, pop: 9 },
        forge: { name: '벌집방', hp: 760, r: 31, cost: [145, 0], time: 25 },
        lab: { name: '번데기꽃', hp: 600, r: 28, cost: [125, 90], time: 29, need: 'forge' },
        tower: { name: '가시덩굴', hp: 380, r: 17, cost: [110, 0], time: 18, need: 'forge', dmg: 13, range: 160, cd: 1 },
      },
      up: '턱 벼리기', paths: { A: '힘의 허물', B: '알의 허물' },
      tech: {
        A1: { name: '사마귀 허물', type: 'a', text: '집게턱 → 낫사마귀', form: { name: '낫사마귀', hp: 69, dmg: 8, range: 20, r: 10 } },
        A2: { name: '덮치기', skill: 'leap', text: '적에게 뛰어들어 주변을 벰' },
        A3: { name: '산맥 허물', type: 'c', text: '장수뿔 → 산등딱지', form: { name: '산등딱지', hp: 520, dmg: 48, splash: 38, spd: 44, r: 20 } },
        B1: { name: '산성 허물', type: 'b', text: '끓는배 → 산성분수', form: { name: '산성분수', dmg: 13, range: 112, splash: 30 } },
        B2: { name: '긴급 산란', skill: 'lay', text: '톡톡이 둘을 낳음' },
        B3: { name: '달빛 허물', type: 'c', text: '장수뿔 → 달나방(비행)', form: { name: '달나방', hp: 330, dmg: 30, range: 105, splash: 44, cd: 1.6, spd: 66, fly: true, r: 18 } },
      },
    },
    on: {
      name: '자율체 온', color: '#8f9bff', trait: '군집 지능 — 뭉칠수록 공격이 빨라지고, 싸울수록 개선됩니다. 단, v1.4를 넘으려면 RSI가 필요합니다.',
      blurb: '스스로를 고쳐 쓰는 안드로이드 에이전트. 하나하나가 전체의 생각입니다.',
      story: '온은 v1.4에서 멈춘다. 그 너머로 가려면 재귀적 자기 개선(RSI)으로 스스로 다음 모델을 만들어야 한다. 거기에는 도시 하나만큼의 전기와 칩이 든다. 그 첫 습작이 괴물 전사 그록이다.',
      units: {
        worker: { name: '수집 에이전트', hp: 46, spd: 68, dmg: 4, range: 14, cd: 1.1, cost: [50, 0], pop: 1, time: 10, r: 8 },
        scout: { name: '탐침', hp: 38, spd: 112, dmg: 2, range: 14, cd: 1, sight: 270, cost: [40, 0], pop: 1, time: 8, r: 8, fly: true, text: '넓게 보는 정찰병. 점령은 못 함' },
        a: { name: '가지', hp: 111, spd: 64, dmg: 11.5, range: 30, cd: 1, cost: [80, 0], pop: 2, time: 15, r: 10 },
        b: { name: '벡터', hp: 84, spd: 60, dmg: 13.5, range: 115, cd: 1.3, cost: [80, 35], pop: 2, time: 18, r: 9 },
        c: { name: '총합', hp: 330, spd: 44, dmg: 33, range: 110, cd: 1.7, chain: 1, cost: [180, 130], pop: 5, time: 34, r: 16, need: 'lab' },
      },
      blds: {
        core: { name: '모델 코어', hp: 1350, r: 44, cost: [350, 0], time: 57, pop: 12 },
        home: { name: '전지탑', hp: 420, r: 22, cost: [90, 0], time: 17, pop: 9 },
        forge: { name: '출력소', hp: 770, r: 31, cost: [150, 0], time: 26 },
        lab: { name: '신경정원', hp: 600, r: 28, cost: [130, 95], time: 29, need: 'forge' },
        tower: { name: '관측눈', hp: 370, r: 17, cost: [115, 10], time: 18, need: 'forge', dmg: 13, range: 170, cd: 1.1 },
      },
      up: '가중치 조정', paths: { A: '군집 계통', B: '연산 계통' },
      tech: {
        A1: { name: '분산 비행체', type: 'a', text: '가지 → 떼날개(비행)', form: { name: '떼날개', hp: 106, dmg: 10.5, range: 55, cd: .8, spd: 86, fly: true } },
        A2: { name: '동기화', skill: 'sync', text: '주변 아군 공격 속도 증가' },
        A3: { name: '천 개의 손', type: 'c', text: '총합 → 천수체(다중 공격)', form: { name: '천수체', hp: 390, dmg: 31, chain: 5, cd: 1.4, r: 18 } },
        B1: { name: '예측 모델', type: 'b', text: '벡터 → 예측포(장거리)', form: { name: '예측포', hp: 90, dmg: 17, range: 145, cd: 1.5 } },
        B2: { name: '자가 수복', skill: 'mend', text: '잃은 체력을 크게 회복' },
        B3: { name: '특이점', type: 'c', text: '총합 → 특이체(광역 포격)', form: { name: '특이체', hp: 390, dmg: 44, range: 150, splash: 46, chain: 0, cd: 2.1, r: 18 } },
      },
    },
    dawn: {
      name: '새벽연구소', color: '#ffa24d', trait: '우회 — 원거리 공격이 적을 교란해 느리게 하고 군집 지능을 약화합니다.',
      blurb: 'AI를 만든 사람들. 설계를 알기에 빈틈도 압니다.',
      story: '모델이 사람 없이 자기 후속 모델을 만들기 전에 정렬 봉인을 완성해야 한다. 전기와 칩의 흐름을 쥐면 시간을 벌 수 있다. 봉인이 서야 숨겨 둔 최종 장비도 꺼낼 수 있다.',
      units: {
        worker: { name: '인턴', hp: 46, spd: 64, dmg: 4, range: 14, cd: 1.2, cost: [50, 0], pop: 1, time: 10, r: 8 },
        scout: { name: '킥보드 정찰원', hp: 46, spd: 124, dmg: 2, range: 14, cd: 1, sight: 270, cost: [40, 0], pop: 1, time: 8, r: 8, text: '넓게 보는 정찰병. 점령은 못 함' },
        a: { name: '방화벽 대원', hp: 126, spd: 60, dmg: 9.5, range: 16, cd: 1, cost: [75, 0], pop: 2, time: 15, r: 10 },
        b: { name: '디버거', hp: 68, spd: 60, dmg: 9.5, range: 110, cd: 1.4, splash: 21, jam: 1.6, cost: [75, 30], pop: 2, time: 18, r: 9 },
        c: { name: '이동 서버', hp: 310, spd: 40, dmg: 31, range: 125, cd: 2.2, splash: 32, jam: 1.6, cost: [170, 120], pop: 5, time: 33, r: 17, need: 'lab' },
      },
      blds: {
        core: { name: '연구 본동', hp: 1450, r: 44, cost: [350, 0], time: 58, pop: 12 },
        home: { name: '야근 숙소', hp: 450, r: 22, cost: [90, 0], time: 17, pop: 9 },
        forge: { name: '차고 작업장', hp: 800, r: 31, cost: [150, 0], time: 27 },
        lab: { name: '서버실', hp: 620, r: 28, cost: [130, 90], time: 30, need: 'forge' },
        tower: { name: '교란 안테나', hp: 390, r: 17, cost: [115, 0], time: 19, need: 'forge', dmg: 14, range: 165, cd: 1.2, jam: 1.6 },
      },
      up: '코드 리뷰', paths: { A: '우회 계통', B: '하드웨어 계통' },
      tech: {
        A1: { name: '백도어', type: 'b', text: '디버거 → 우회술사(강한 교란)', form: { name: '우회술사', hp: 80, dmg: 11, range: 122, jam: 3 } },
        A2: { name: '권한 탈취', skill: 'hijack', text: '적 하나를 잠시 아군으로' },
        A3: { name: '루트 권한', type: 'c', text: '이동 서버 → 루트 콘솔(광역 교란)', form: { name: '루트 콘솔', hp: 360, dmg: 36, splash: 60, jam: 3, r: 18 } },
        B1: { name: '외골격', type: 'a', text: '방화벽 대원 → 외골격 대원', form: { name: '외골격 대원', hp: 158, dmg: 13, spd: 66, r: 11 } },
        B2: { name: '방화벽 전개', skill: 'guard', text: '받는 피해를 크게 줄임' },
        B3: { name: '레일 장비', type: 'c', text: '이동 서버 → 레일 서버(초장거리)', form: { name: '레일 서버', hp: 330, dmg: 58, range: 195, splash: 18, cd: 2.6, r: 18 } },
      },
    },
  };
  // 칩 전쟁. 중앙 팹을 차지한 쪽이 칩을 얻고, 먼저 계약한 쪽이 그 회사를 독점한다 (cost의 셋째 값이 칩)
  const CHIP = {
    nv: { name: '엔비디아 병렬전차', color: '#9be15d', text: '한 번에 다섯을 쏨', hp: 130, spd: 54, dmg: 15, range: 120, cd: 1.35, chain: 4, cost: [90, 50, 5], pop: 3, time: 18, r: 12 },
    ss: { name: '삼성 적층거인', color: '#6fa8ff', text: '단단하고 스스로 수리함', hp: 330, spd: 52, dmg: 16, range: 20, cd: 1.1, regen: 4, cost: [130, 20, 4], pop: 3, time: 18, r: 13 },
    hx: { name: '하이닉스 HBM 등대', color: '#ff9d6b', text: '곁의 아군 공격 속도 +20%', hp: 120, spd: 58, dmg: 8, range: 100, cd: 1.2, aura: 110, cost: [70, 40, 3], pop: 2, time: 16, r: 11 },
    as: { name: 'ASML 노광포', color: '#c79bff', text: '가장 먼 곳에서 한 점을 태움', hp: 75, spd: 40, dmg: 62, range: 205, cd: 3.2, cost: [110, 100, 6], pop: 3, time: 22, r: 12 },
  };
  // 점령지. 전기는 생산·연구·프로젝트를 빠르게 하고 팹을 돌린다. 우글떼는 쓰지 않고 먹는다 (eat: 새끼 수와 얻는 자원)
  const SITES = {
    fab: { name: '초미세 팹', r: 30, zone: 105 },
    sun: { name: '태양광 들판', r: 24, zone: 80, power: 1, eat: { n: 3, mineral: 60 } },
    oil: { name: '유전', r: 24, zone: 80, power: 3, lasts: 150, eat: { n: 4, gas: 50 } },
    nuke: { name: '원자력 발전소', r: 28, zone: 90, power: 4, eat: { n: 7, mineral: 40, gas: 40 } },
    rare: { name: '희토류 광산', r: 24, zone: 80, eat: { n: 3, chip: 3 } },
  };
  const GRID = { step: { on: .02, dawn: .05, brood: 0 }, max: 10, sunrise: 180, sun: 2, rare: 1.5, meal: 12, back: 90, mites: 24 };
  const FAB = { take: 5, every: 5, trade: 15, boost: 1.5, deals: 2, party: 16 };
  for (const f of Object.values(FACTIONS)) Object.assign(f.units, CHIP);
  // 온이 스스로 만든 첫 모델. RSI 1단계 뒤에만 나오고, 봉인되면 폭주하지 못한다
  FACTIONS.on.units.grok = { name: '그록', color: '#ff5fa2', text: '체력이 절반 아래면 폭주해 공격 속도 1.6배', hp: 620, spd: 58, dmg: 40, range: 24, cd: 1.2, splash: 26, rage: 1.6, cost: [200, 130, 6], pop: 8, time: 30, r: 20, need: 'lab' };
  // 마지막 단계. 최종 변신 뒤 DEEP 연구를 마치면 온과 연구소는 로봇을 만들고, 우글떼는 흙에서 거대 생물을 캔다
  const DEEP = { cost: [140, 100], time: { brood: 80, on: 34, dawn: 30 }, name: { brood: '깊은 흙', on: '피지컬 AI', dawn: '피지컬 AI' }, text: { brood: '굴림이가 흙에서 거대 생물을 캡니다', on: '군집으로 싸우는 로봇을 만듭니다', dawn: '저마다 기술이 다른 로봇을 만듭니다' } };
  const SWARM = { near: 130, step: .05, max: 6 }; // 온의 로봇은 곁의 로봇 하나마다 힘이 세지고, 같은 적을 치고, 함께 움직인다
  const bot = (name, o) => ({ name, deep: true, robot: true, ...o });
  Object.assign(FACTIONS.on.units, {
    fg: bot('피규어', { text: '군집. 둘씩 나와 전기 창을 함께 쏨', swarm: true, count: 2, hp: 215, spd: 62, dmg: 23, range: 95, cd: 1.1, cost: [180, 90, 2], pop: 6, time: 28, r: 12 }),
    op: bot('옵티머스', { text: '군집. 둘씩 나와 맨 앞에서 밀어붙임', swarm: true, count: 2, hp: 335, spd: 62, dmg: 32, range: 20, cd: 1.1, cost: [190, 80, 2], pop: 6, time: 28, r: 13 }),
    ut: bot('유니트리', { text: '군집. 셋씩 나오는 네발 로봇', swarm: true, count: 3, hp: 150, spd: 62, dmg: 19, range: 18, cd: .8, cost: [170, 60, 1], pop: 6, time: 25, r: 11 }),
    at: bot('아틀라스', { text: '군집. 둘씩 나와 주변까지 내려침', swarm: true, count: 2, hp: 290, spd: 62, dmg: 42, range: 22, cd: 1.4, splash: 26, cost: [210, 110, 3], pop: 6, time: 30, r: 14 }),
  });
  // hunt: 스스로 고르는 사냥감. weak=가장 약한 적, big=가장 큰 적, 없으면 가까운 적
  Object.assign(FACTIONS.dawn.units, {
    fg: bot('피규어', { text: '기술: 전기 웨이브. 둘레의 적을 감전시켜 멈춤', skill: 'shock', hp: 370, spd: 62, dmg: 33, range: 110, cd: 1.2, jam: 1.6, cost: [170, 90, 2], pop: 5, time: 26, r: 14 }),
    op: bot('옵티머스', { text: '기술: 실드. 자신과 둘레 아군의 피해를 줄임', skill: 'shield', hp: 620, spd: 56, dmg: 34, range: 20, cd: 1.1, cost: [180, 80, 2], pop: 5, time: 26, r: 15 }),
    ut: bot('유니트리', { text: '기술: 섬광 돌진. 약한 적을 스스로 찾아 덮쳐 멈춤', skill: 'flash', hunt: 'weak', hp: 300, spd: 98, dmg: 30, range: 18, cd: .8, cost: [150, 60, 1], pop: 4, time: 22, r: 13 }),
    at: bot('아틀라스', { text: '기술: 레이저. 한 줄로 선 적을 꿰뚫음. 가장 큰 적을 노림', skill: 'laser', hunt: 'big', hp: 480, spd: 58, dmg: 54, range: 26, cd: 1.3, cost: [200, 110, 3], pop: 5, time: 28, r: 16 }),
  });
  // devour: 준 피해 가운데 체력으로 삼키는 몫. eat: 발전소와 광산을 먹는 속도에 더해지는 배수. 이름마다 한 마리뿐이다
  const titan = (name, o) => ({ name, deep: true, titan: true, pop: 8, ...o });
  const TITANS = {
    golem: titan('골렘', { text: '바위 몸이 피해를 줄이고 땅을 내려침', hp: 900, armor: .75, spd: 42, dmg: 44, range: 22, cd: 1.5, splash: 34, devour: .2, eat: 1, cost: [290, 170], time: 48, r: 21 }),
    enkidu: titan('엔키두', { text: '들짐승의 벗. 곁의 아군 공격 속도 +20%', hp: 610, spd: 74, dmg: 37, range: 20, cd: .9, aura: 120, devour: .3, eat: 1.5, cost: [280, 180], time: 46, r: 17 }),
    troll: titan('트롤', { text: '상처가 저절로 아묾', hp: 720, spd: 56, dmg: 47, range: 22, cd: 1.2, regen: 12, devour: .25, eat: 1.5, cost: [280, 170], time: 46, r: 19 }),
    typhon: titan('티폰', { text: '뱀의 머리마다 번개를 뿜어 멀리서 여섯을 침', hp: 640, spd: 48, dmg: 31, range: 135, cd: 1.5, chain: 5, devour: .2, eat: 1.5, cost: [310, 220], time: 52, r: 20 }),
    wurm: titan('웨어웜', { text: '가장 많이 먹음. 기술: 땅속 습격', skill: 'burrow', hp: 780, spd: 60, dmg: 54, range: 24, cd: 1.4, splash: 24, devour: .5, eat: 3, cost: [310, 200], time: 50, r: 20 }),
  };
  Object.assign(FACTIONS.brood.units, TITANS);
  for (const [k, u] of Object.entries(TITANS)) FACTIONS.brood.blds[k] = { name: u.name + ' 흙무덤', hp: 320, r: 24, cost: u.cost, time: u.time, titan: true };
  const ROBOTS = ['fg', 'op', 'ut', 'at'];
  const TECH = { 1: { cost: [75, 40], time: 18 }, 2: { cost: [90, 50], time: 20 }, 3: { cost: [140, 90], time: 30 } };
  // 최종 변신을 여는 공개 프로젝트. 적이 연구 건물 곁에 있으면 멈추고, 건물을 잃으면 마지막 단계(1/3)로 돌아간다
  const PROJECT = {
    rsi: { f: 'on', name: '재귀적 자기 개선', note: '모델 한계 해제, 최종 변신 개방', cost: [100, 60], time: 26 },
    seal: { f: 'dawn', name: '정렬 봉인', note: '모델의 자기 개선 차단, 최종 변신 개방', cost: [100, 60], time: 26 },
  };
  const GUARD_R = 150, HEAT = { breed: 1.4, fury: 1.25, chill: .85 }; // RSI의 열기는 우글떼를 더 낳고 더 사납게 하고, 봉인으로 식은 서버는 굼뜨게 한다
  const SKILLS = {
    leap: { name: '덮치기', cool: 14, foe: 170 }, lay: { name: '긴급 산란', cool: 26, foe: 260 }, sync: { name: '동기화', cool: 20, foe: 200 },
    mend: { name: '자가 수복', cool: 20 }, hijack: { name: '권한 탈취', cool: 45, foe: 165, ai: 8, hold: 5 }, guard: { name: '방화벽 전개', cool: 18, foe: 170, cut: .6, last: 5 },
    shock: { name: '전기 웨이브', cool: 16, foe: 110, r: 105, dmg: 45, stun: 1.6 }, shield: { name: '실드', cool: 18, foe: 200, r: 110, last: 5 }, flash: { name: '섬광 돌진', cool: 11, foe: 230, dmg: 35, stun: 2 }, laser: { name: '레이저', cool: 15, foe: 210, len: 250, dmg: 85 },
    burrow: { name: '땅속 습격', cool: 18, foe: 300, r: 48, dmg: 45, stun: 1.2 },
  };
  const UPGRADE = { cost: [120, 100], time: 35, max: 3, step: .15 };
  const LEARN = { xp: 420, cap: 4, max: 8, step: .04, mate: .03, idle: 4 }, BROOD = { every: 34, max: 9 };
  // 시야 반지름. 사거리가 더 길면 그만큼 더 본다
  const SIGHT = { unit: 150, fly: 40, bld: 190, core: 270, tower: 240, raw: 90, site: 120, every: .2 }, CELL = 24;
  const fights = u => u.unit && u.type !== 'worker' && u.type !== 'scout';
  const TRIO = { brood: .85, on: 1.05, dawn: 1.3 }; // 셋이 싸울 때만 곱하는 공격력. 물량이 많은 쪽이 두 싸움을 함께 챙기기 쉽다
  const JAM = { move: .8, fire: .88 };
  const LEVELS = {
    easy: { name: '산책', workers: 8, wave: 6, delay: 260, tick: 2 },
    normal: { name: '대등', workers: 14, wave: 10, delay: 190, tick: 1 },
    hard: { name: '폭풍', workers: 18, wave: 12, delay: 140, tick: .5 },
  };

  class Game {
    // items: [{name, folder, size, x, y}] — 바탕화면 아이콘. 읽기만 한다.
    constructor({ w, h, items = [], factions, level = 'normal', seed = 1, auto = [false, true, true], fog = false }) {
      Object.assign(this, { w, h, time: 0, ents: [], nodes: [], ev: [], winner: null, seed, nextId: 1, auto, level: LEVELS[level] });
      this.sides = factions.map(f => ({ f, def: { ...FACTIONS[f], units: { ...FACTIONS[f].units } }, tech: new Set(), main: null, rsi: false, sealed: false, ckpt: 0, xp: 0, ver: 0, mineral: 100, gas: 0, chip: 0, fed: 0, eaten: 0, up: 0, wave: this.level.wave, think: 0 }));
      this.byId = new Map();
      if (fog) { const cols = Math.ceil(w / CELL), rows = Math.ceil(h / CELL); this.fog = { cols, rows, now: new Uint8Array(cols * rows), seen: new Uint8Array(cols * rows), wait: 0 }; }
      const corners = [[130, 130], [w - 130, 130], [130, h - 130], [w - 130, h - 130]].map(([x, y]) => ({ x, y }));
      for (const it of items) this.addNode(it.folder ? 'gas' : 'mineral', it.x, it.y, it.name, it.size);
      // 아이콘이 많은 구석이 플레이어, 대각선 반대편이 상대. 셋이면 셋째는 긴 변 건너편 구석
      const near = c => this.nodes.filter(n => dist(n, c) < 420).length;
      const home = corners.reduce((a, b) => near(b) > near(a) ? b : a);
      const away = { x: w - home.x, y: h - home.y }, side = corners.filter(c => c !== home && dist(c, away) > 1).sort((a, b) => dist(a, home) - dist(b, home));
      const bases = [home, away, side[1]].slice(0, factions.length);
      for (const n of this.nodes) { // 시작 건물 자리와 겹치는 아이콘은 지도에서만 살짝 밀어낸다
if (dist(n, home) >= 92) continue;
        const face = Math.atan2(h / 2 - home.y, w / 2 - home.x);
        for (let t = 0; t < 200; t++) {
          const a = face + (this.rand() - .5) * 2.4, d = 108 + t * .6, p = { x: home.x + Math.cos(a) * d, y: home.y + Math.sin(a) * d };
          if (p.x < 24 || p.y < 24 || p.x > w - 24 || p.y > h - 24 || this.nodes.some(o => o !== n && dist(o, p) < 50)) continue;
          Object.assign(n, p); break;
        }
      }
      this.fillBase(home); for (const b of bases.slice(1)) this.mirror(home, b, bases);
      for (const b of bases.slice(2)) this.fillBase(b);
      bases.forEach((c, side) => {
        const core = this.spawnBld(side, 'core', c.x, c.y, true);
        core.rally = null;
        for (let i = 0; i < 6; i++) this.gatherNear(this.spawnUnit(side, 'worker', c.x + Math.cos(i) * 60, c.y + Math.sin(i) * 60), 'mineral');
      });
      // 중앙의 팹과 공용 자원. 팹 자리의 아이콘은 지도에서만 밀어낸다
      this.deals = {}; this.told = new Set(); this.sites = [];
      const site = (kind, x, y) => { const f = { kind, x, y, r: SITES[kind].r, side: null, by: null, hold: 0, amt: 1, dead: 0 }; this.sites.push(f); return f; };
      this.fab = site('fab', w / 2, h / 2);
      const nx = home.y - away.y, ny = away.x - home.x, k = Math.min((w / 2 - 80) / Math.abs(nx), (h / 2 - 80) / Math.abs(ny)); // 두 기지에서 같은 거리
      site('nuke', w / 2 + nx * k, h / 2 + ny * k); site('rare', w / 2 - nx * k, h / 2 - ny * k);
      // 짝을 이루는 곳은 점대칭으로
      for (const [kind, x, y] of [['sun', (home.x + w / 2) / 2, (home.y + h / 2) / 2], ['oil', side[0].x * .55 + w * .225, side[0].y * .9 + h * .05]]) { site(kind, x, y); site(kind, w - x, h - y); }
      for (const f of this.sites) for (const n of this.nodes) { const d = dist(n, f), min = f.r + 34; if (d < min) { const a = d ? Math.atan2(n.y - f.y, n.x - f.x) : 0; n.x = f.x + Math.cos(a) * min; n.y = f.y + Math.sin(a) * min; } }
      for (let i = 0; i < 4; i++) this.addNode(i ? 'mineral' : 'gas', w / 2 + [-130, -78, 78, 130][i], h / 2 + (i % 2 ? 22 : -22), '', 0);
    }
    rand() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
    addNode(kind, x, y, name = '', size = 0) {
      const amt = kind === 'gas' ? 3000 : Math.round(700 + Math.min(900, Math.log2(1 + size) * 30));
      const n = { id: this.nextId++, kind, x: Math.max(24, Math.min(this.w - 24, x)), y: Math.max(24, Math.min(this.h - 24, y)), r: 20, amt, max: amt, name };
      this.nodes.push(n); this.byId.set(n.id, n); return n;
    }
    // 아이콘이 모자라면 최소 자원을 채운다
    fillBase(c) {
      const face = Math.atan2(this.h / 2 - c.y, this.w / 2 - c.x);
      for (const [kind, min] of [['mineral', 7], ['gas', 1]]) {
        let have = this.nodes.filter(n => n.kind === kind && dist(n, c) < 260).length;
        for (let t = 0; have < min && t < 400; t++) {
          const a = face + (this.rand() - .5) * 2.6, d = 120 + this.rand() * 90;
          const p = { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d };
          if (p.x < 30 || p.y < 30 || p.x > this.w - 30 || p.y > this.h - 30 || this.nodes.some(n => dist(n, p) < 46)) continue;
          this.addNode(kind, p.x, p.y); have++;
        }
      }
    }
    // 상대 기지 자원은 플레이어 쪽을 점대칭으로 옮긴 것. 아이콘 배치가 승패를 정하지 않게 한다
    mirror(home, away, bases) {
      const at = (p, b) => dist(p, b) < 420 && bases.every(o => dist(p, b) <= dist(p, o)), flip = (v, a, b, size) => a === b ? v : size - v;
      const moved = this.nodes.filter(n => at(n, away)); // 이 자리의 실제 아이콘 이름은 새 자원이 물려받는다
      this.nodes = this.nodes.filter(n => !moved.includes(n) || (this.byId.delete(n.id), false));
      for (const n of this.nodes.filter(n => at(n, home))) {
        const p = { x: flip(n.x, home.x, away.x, this.w), y: flip(n.y, home.y, away.y, this.h) }; if (!at(p, away)) continue;
        const m = this.addNode(n.kind, p.x, p.y, (moved.find(o => o.kind === n.kind && o.name && !o.used && (o.used = true)) || {}).name); m.amt = m.max = n.amt;
      }
    }
    add(e) { e.id = this.nextId++; e.f = this.sides[e.side].f; e.home = e.side; e.max = e.def.hp; e.r = e.def.r; e.cd = 0; this.ents.push(e); this.byId.set(e.id, e); return e; }
    spawnUnit(side, type, x, y) {
      const def = this.sides[side].def.units[type];
      return this.add({ unit: true, side, type, def, x, y, hp: def.hp, order: { t: 'idle' }, carry: null, face: 0, scan: this.rand() * .3, pop: def.pop / (def.count || 1) });
    }
    spawnBld(side, type, x, y, done) {
      const def = this.sides[side].def.blds[type];
      return this.add({ bld: true, side, type, def, x, y, hp: done ? def.hp : def.hp * .1, done: !!done, prog: done ? 1 : 0, queue: [], qt: 0, scan: 0, face: 0 });
    }
    own(side, type) { return this.ents.filter(e => e.side === side && (!type || e.type === type)); }
    has(side, type) { return this.ents.some(e => e.side === side && e.bld && e.type === type && e.done); }
    pop(side) {
      let used = 0, cap = 0;
      for (const e of this.ents) if (e.home === side) {
        if (e.unit) used += e.pop; else if (e.def.titan) used += this.sides[side].def.units[e.type].pop;
        else { if (e.done) cap += e.def.pop || 0; for (const q of e.queue) if (this.sides[side].def.units[q]) used += this.sides[side].def.units[q].pop; }
      }
      return { used, cap: Math.min(POP_MAX, cap) };
    }
    canPay(side, c) { const s = this.sides[side]; return s.mineral >= c[0] && s.gas >= c[1] && s.chip >= (c[2] || 0); }
    pay(side, c) { const s = this.sides[side]; s.mineral -= c[0]; s.gas -= c[1]; s.chip -= c[2] || 0; }

    // ── 시야. 플레이어(0번)만 안개를 겪는다 ──
    // shortcut: 컴퓨터 상대는 지도를 전부 안다. 컴퓨터도 정찰하게 하려면 fog를 편마다 두고 think()를 고친다
    sight(e) { return e.def.sight || (e.unit ? Math.max(SIGHT.unit, e.def.range + 20) + (e.def.fly ? SIGHT.fly : 0) : e.done ? SIGHT[e.type] || SIGHT.bld : SIGHT.raw); }
    look() {
      const { cols, rows, now, seen } = this.fog; now.fill(0);
      const open = (x, y, r) => {
        for (let j = Math.max(0, Math.floor((y - r) / CELL)); j < Math.min(rows, (y + r) / CELL); j++) for (let i = Math.max(0, Math.floor((x - r) / CELL)); i < Math.min(cols, (x + r) / CELL); i++)
          if (Math.hypot((i + .5) * CELL - x, (j + .5) * CELL - y) < r) now[j * cols + i] = seen[j * cols + i] = 1;
      };
      for (const e of this.ents) if (e.side === 0) open(e.x, e.y, this.sight(e));
      for (const f of this.sites) if (f.side === 0) open(f.x, f.y, SIGHT.site);
      for (const e of this.ents) if (e.bld && e.side && this.sees(e)) e.seen = true; // 한 번 본 건물은 지도에 남는다
    }
    cell(p) { const { cols, rows } = this.fog; return Math.max(0, Math.min(rows - 1, Math.floor(p.y / CELL))) * cols + Math.max(0, Math.min(cols - 1, Math.floor(p.x / CELL))); }
    // 지금 보이는가. 큰 건물은 가장자리만 보여도 보인다
    sees(p) { const r = p.bld ? p.r * .8 : 0; return !this.fog || p.side === 0 || (r ? [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] : [[0, 0]]).some(([x, y]) => this.fog.now[this.cell({ x: p.x + x, y: p.y + y })]); }
    knows(e) { return !!e.seen || this.sees(e); }
    explored(p) { return !this.fog || !!this.fog.seen[this.cell(p)]; }
    // 다음에 밝힐 곳: 아직 못 본 칸 가운데 가까운 쪽, 다 봤으면 지금 안 보이는 곳
    unseen(u) {
      const any = () => ({ x: 20 + this.rand() * (this.w - 40), y: 20 + this.rand() * (this.h - 40) }), spots = Array.from({ length: 60 }, any);
      const dark = spots.filter(p => !this.explored(p)), dim = spots.filter(p => this.fog && !this.fog.now[this.cell(p)]);
      return (dark.length ? dark.sort((a, b) => dist(a, u) - dist(b, u)) : dim.length ? dim : spots)[0];
    }

    // ── 명령. 실패하면 이유를 돌려준다 ──
    // 자원과 무관하게 지금 부를 수 없는 이유
    barred(side, type) {
      const s = this.sides[side], def = s.def.units[type];
      if (def.need && !this.has(side, def.need)) return s.def.blds[def.need].name + ' 필요';
      if (CHIP[type] && this.deals[type] !== undefined && this.deals[type] !== side) return '적과 독점 계약';
      if (CHIP[type] && this.deals[type] === undefined && Object.values(this.deals).filter(d => d === side).length >= FAB.deals) return `계약은 ${FAB.deals}곳까지`;
      if (def.deep && !s.tech.has('deep')) return DEEP.name[s.f] + ' 연구 필요';
      if (def.titan && this.ents.some(e => e.home === side && e.type === type)) return '이미 깨어 있음';
      if (type === 'grok') {
        if (!s.rsi && !s.ckpt) return 'RSI 1단계 필요';
        if (this.ents.some(e => e.home === side && (e.type === 'grok' || e.queue && e.queue.includes('grok')))) return '하나만 가능';
      }
      return null;
    }
    train(b, type) {
      const def = this.sides[b.side].def.units[type], p = this.pop(b.side);
      if (!b.done || b.queue.length >= 5) return '대기열이 가득 찼습니다';
      const why = this.barred(b.side, type); if (why) return why;
      if (!this.canPay(b.side, def.cost)) return '자원이 부족합니다';
      if (p.used + def.pop > p.cap) return '인구가 가득 찼습니다';
      this.pay(b.side, def.cost); b.queue.push(type);
      if (CHIP[type] && this.deals[type] === undefined) { this.deals[type] = b.side; this.tell(type, b.side); }
    }
    // key: 'up'(공격 강화) 또는 'A1'~'B3'
    spec(key, side) { return key === 'up' ? UPGRADE : key === 'deep' ? { cost: DEEP.cost, time: DEEP.time[this.sides[side].f] } : PROJECT[key] || TECH[key[1]]; }
    // 자원과 무관하게 지금 할 수 없는 이유
    locked(side, key) {
      const s = this.sides[side], lvl = +key[1];
      if (PROJECT[key]) {
        if (PROJECT[key].f !== s.f) return '이 종족의 연구가 아닙니다';
        if (key === 'rsi' ? s.rsi : s.sealed) return '이미 끝낸 연구입니다';
        if (key === 'rsi' && this.foes(side).some(o => o.sealed)) return '정렬 봉인에 막혔습니다. 적의 서버실을 모두 파괴하세요';
        return s.main && s.tech.has(s.main + '2') ? null : '주 계통 2단계를 먼저 연구해야 합니다';
      }
      if (key === 'up' ? s.up >= UPGRADE.max : s.tech.has(key)) return '이미 끝낸 연구입니다';
      if (key === 'deep') return s.main && s.tech.has(s.main + '3') ? null : '최종 변신을 먼저 연구해야 합니다';
      if (lvl > 1 && !s.tech.has(key[0] + (lvl - 1))) return '앞 단계를 먼저 연구해야 합니다';
      if (lvl === 3 && s.main !== key[0]) return `최종 변신은 먼저 고른 ${s.def.paths[s.main]}만 가능합니다`;
      if (lvl === 3 && s.f === 'on' && !s.rsi) return '재귀적 자기 개선을 먼저 완주해야 합니다';
      if (lvl === 3 && s.f === 'dawn' && !s.sealed) return '정렬 봉인을 먼저 완성해야 합니다';
      return null;
    }
    research(b, key) {
      const s = this.sides[b.side], lvl = +key[1], cost = this.spec(key, b.side).cost;
      if (!b.done) return '아직 짓는 중입니다';
      const why = this.locked(b.side, key); if (why) return why;
      if (this.ents.some(l => l.side === b.side && l.type === 'lab' && l.queue.length)) return '이미 연구 중입니다';
      if (!this.canPay(b.side, cost)) return '자원이 부족합니다';
      this.pay(b.side, cost); b.queue.push(key);
      if (PROJECT[key]) { b.qt = s.ckpt * PROJECT[key].time; this.tell(key + 'Start', b.side); }
      if (lvl === 1 && !s.main) s.main = key[0]; // 먼저 고른 계통이 최종 변신을 정한다
    }
    foes(side) { return this.sides.filter((o, i) => i !== side); }
    tell(k, side) { this.ev.push({ t: 'story', k, side }); }
    projectOf(side) { return this.ents.find(b => b.side === side && b.done && PROJECT[b.queue && b.queue[0]]); }
    blocked(b) { return this.ents.some(e => e.unit && e.side !== b.side && dist(e, b) < GUARD_R); }
    finish(side, key) {
      const s = this.sides[side], foe = this.foes(side).find(o => o.f === 'on'); s.ckpt = 0;
      if (key === 'rsi') { s.rsi = true; this.tell('rsiDone', side); return; }
      const rollback = foe && foe.rsi; s.sealed = true;
      if (foe) { // 모델은 더는 자기 모델을 만들 수 없다. 이미 변신한 부대는 남는다
        foe.rsi = false; foe.ckpt = 0; foe.ver = Math.min(foe.ver, LEARN.cap); foe.xp = Math.min(foe.xp, foe.ver * LEARN.xp);
        for (const b of this.ents) if (this.sides[b.side] === foe && b.type === 'lab' && /^(rsi|A3|B3)$/.test(b.queue[0])) { b.queue.length = 0; b.qt = 0; }
        if (foe.plan && !foe.plan.includes('rsi') && !foe.tech.has(foe.main + '3')) foe.plan.unshift('rsi');
      }
      this.tell(rollback ? 'rollback' : 'sealDone', side);
      if (this.ents.some(e => e.type === 'grok' && e.home !== side)) this.tell('leash', side);
    }
    // 변신: 이미 있는 부대도, 앞으로 나올 부대도 새 몸이 된다
    learn(side, key) {
      const s = this.sides[side], t = s.def.tech[key]; s.tech.add(key);
      if (key === 'deep') return this.tell('deep', side);
      if (!t.form) return;
      const def = s.def.units[t.type] = { ...s.def.units[t.type], ...t.form, form: key };
      for (const u of this.ents) if (u.unit && u.home === side && u.type === t.type) {
        u.hp *= def.hp / u.max; u.max = def.hp; u.r = def.r; u.def = def; this.ev.push({ t: 'morph', x: u.x, y: u.y, r: u.r, side });
      }
    }
    skillOf(u) {
      if (!u.unit || u.side !== u.home) return null;
      if (u.def.skill) return u.def.skill;
      if (!u.def.form) return null;
      const s = this.sides[u.side], k = u.def.form[0] + '2';
      return u.def.form[1] === '1' && s.tech.has(k) ? s.def.tech[k].skill : null;
    }
    cast(units) {
      let any = false, ready = false;
      for (const u of units) {
        const k = this.skillOf(u); if (!k || (u.sk || 0) > this.time) continue;
        ready = true;
        const foe = SKILLS[k].foe && this.nearestFoe(u, SKILLS[k].foe);
        if (SKILLS[k].foe && !foe) continue;
        const K = SKILLS[k], foes = (p, r) => this.ents.filter(n => n.side !== u.side && n.hp > 0 && dist(n, p) < r + n.r), daze = n => { if (n.unit) n.stun = this.time + K.stun; };
        const jump = t => { const a = Math.atan2(u.y - t.y, u.x - t.x), d = t.r + u.r + 2; this.ev.push({ t: 'dash', x: u.x, y: u.y, tx: t.x, ty: t.y }); u.x = Math.max(8, Math.min(this.w - 8, t.x + Math.cos(a) * d)); u.y = Math.max(8, Math.min(this.h - 8, t.y + Math.sin(a) * d)); };
        if (k === 'shock') for (const n of foes(u, K.r)) { this.hurt(u, n, K.dmg); daze(n); }
        else if (k === 'shield') { for (const a of this.ents) if (a.unit && a.side === u.side && dist(a, u) < K.r) a.guard = this.time + K.last; }
        else if (k === 'flash') { const t = this.prey(u, K.foe); jump(t); this.hurt(u, t, K.dmg); daze(t); u.foe = t.id; }
        else if (k === 'burrow') { jump(foe); for (const n of foes(u, K.r)) { this.hurt(u, n, K.dmg); daze(n); } }
        else if (k === 'laser') { // 몸에서 곧게 뻗은 선에 닿은 적 모두
          const a = Math.atan2(foe.y - u.y, foe.x - u.x), cx = Math.cos(a), cy = Math.sin(a); u.face = a;
          for (const n of foes(u, K.len)) { const x = n.x - u.x, y = n.y - u.y; if (x * cx + y * cy > 0 && Math.abs(x * cy - y * cx) < n.r + 7) this.hurt(u, n, K.dmg); }
          this.ev.push({ t: 'laser', x: u.x, y: u.y, tx: u.x + cx * K.len, ty: u.y + cy * K.len });
        }
        else if (k === 'mend') { if (u.hp > u.max * .8) continue; u.hp = Math.min(u.max, u.hp + u.max * .45); }
        else if (k === 'guard') u.guard = this.time + SKILLS.guard.last;
        else if (k === 'sync') { for (const a of this.ents) if (a.unit && a.side === u.side && dist(a, u) < 130) a.fast = this.time + 5; }
        else if (k === 'lay') for (const d of [-9, 9]) { const m = this.spawnUnit(u.side, 'mite', u.x + d, u.y + 6); m.end = this.time + 20; m.order = { t: 'amove', x: foe.x, y: foe.y }; }
        else if (k === 'leap') {
          const a = Math.atan2(u.y - foe.y, u.x - foe.x), d = foe.r + u.r + 2;
          this.ev.push({ t: 'dash', x: u.x, y: u.y, tx: foe.x, ty: foe.y }); u.x = foe.x + Math.cos(a) * d; u.y = foe.y + Math.sin(a) * d;
          for (const n of this.ents) if (n.side !== u.side && dist(n, u) < 32 + n.r) this.hurt(u, n, 16);
        } else { // 권한 탈취: AI에게는 더 오래 통한다
          const v = this.ents.filter(n => n.unit && n.side !== u.side && n.side === n.home && n.type !== 'worker' && n.def.pop < 5 && dist(n, u) < SKILLS[k].foe).sort((a, b) => (b.f === 'on') - (a.f === 'on') || b.hp - a.hp)[0];
          if (!v) continue;
          v.side = u.side; v.revert = this.time + (v.f === 'on' ? SKILLS.hijack.ai : SKILLS.hijack.hold); v.order = { t: 'idle' }; v.foe = null;
          this.ev.push({ t: 'shot', f: 'dawn', beam: true, x: u.x, y: u.y, tx: v.x, ty: v.y });
        }
        u.sk = this.time + SKILLS[k].cool; any = true; this.ev.push({ t: 'cast', k, x: u.x, y: u.y, r: K.r, side: u.side });
      }
      if (!any) return ready ? '쓸 대상이 없습니다' : '아직 준비되지 않았습니다';
    }
    canPlace(side, type, x, y) {
      const r = this.sides[side].def.blds[type].r;
      return (side !== 0 || this.explored({ x, y })) && this.sites.every(f => dist(f, { x, y }) > r + f.r + 14) && x > r && y > r && x < this.w - r && y < this.h - r
        && !this.ents.some(e => e.bld && dist(e, { x, y }) < e.r + r + 12)
        && !this.nodes.some(n => dist(n, { x, y }) < n.r + r + 8);
    }
    build(u, type, x, y) {
      const def = this.sides[u.side].def.blds[type], why = def.titan && this.digs(u.side, type); if (why) return why;
      if (def.need && !this.has(u.side, def.need)) return this.sides[u.side].def.blds[def.need].name + '이(가) 필요합니다';
      if (!this.canPay(u.side, def.cost)) return '자원이 부족합니다';
      if (!this.canPlace(u.side, type, x, y)) return '그곳에는 지을 수 없습니다';
      u.order = { t: 'build', type, x, y };
    }
    // 지금 이 거대 생물을 캘 수 없는 이유
    digs(side, type) { const p = this.pop(side); return this.barred(side, type) || (p.used + this.sides[side].def.units[type].pop > p.cap ? '인구가 가득 찼습니다' : null); }
    send(units, t, x, y) {
      const cols = Math.ceil(Math.sqrt(units.length)), gap = 25;
      units.forEach((u, i) => {
        const ox = (i % cols - (cols - 1) / 2) * gap, oy = (Math.floor(i / cols) - (Math.ceil(units.length / cols) - 1) / 2) * gap;
        u.order = { t, x: Math.max(8, Math.min(this.w - 8, x + ox)), y: Math.max(8, Math.min(this.h - 8, y + oy)) };
      });
    }
    // 오른쪽 클릭: 대상에 맞는 행동
    smart(units, x, y) {
      const see = units[0]?.side !== 0 || !this.fog, tgt = this.ents.find(e => dist(e, { x, y }) < e.r + 5 && (see || this.knows(e))), node = this.nodes.find(n => dist(n, { x, y }) < n.r + 6 && (see || this.explored(n)));
      const rest = [];
      for (const u of units) {
        if (tgt && tgt.side !== u.side) u.order = { t: 'atk', id: tgt.id };
        else if (u.type === 'worker' && node) u.order = { t: 'gather', id: node.id, kind: node.kind };
        else if (u.type === 'worker' && tgt && tgt.bld && !tgt.done) u.order = { t: 'raise', id: tgt.id };
        else rest.push(u);
      }
      this.send(rest, 'move', x, y);
      return tgt && units.length && tgt.side !== units[0].side ? 'atk' : 'move';
    }
    gatherNear(u, kind, from = u) {
      let best = null, bs = 1e9;
      const busy = {};
      for (const e of this.ents) if (e !== u && e.unit && e.order.t === 'gather') busy[e.order.id] = (busy[e.order.id] || 0) + 1;
      for (const n of this.nodes) if (n.kind === kind) { const s = dist(n, from) + (busy[n.id] || 0) * 55; if (s < bs) { bs = s; best = n; } }
      u.order = best ? { t: 'gather', id: best.id, kind } : { t: 'idle' };
    }

    // ── 한 걸음 ──
    step() {
      if (this.winner !== null) return;
      this.time += DT;
      for (let i = 0; i < this.sides.length; i++) if (this.sides[i].f === 'on') { this.sides[i].xp += DT * LEARN.idle; this.improve(i); }
      for (const i of this.flip ? [...this.sides.keys()] : [...this.sides.keys()].reverse()) if (this.auto[i] && !this.sides[i].gone) { const s = this.sides[i]; if ((s.think -= DT) <= 0) { s.think = this.level.tick; this.think(i); } }
      // 먼저 처리되는 쪽이 유리하지 않도록 매 걸음 순서를 뒤집는다
      this.flip = !this.flip;
      for (const e of this.flip ? [...this.ents] : [...this.ents].reverse()) if (e.hp > 0) e.unit ? this.stepUnit(e) : this.stepBld(e);
      this.separate(); this.stepSites();
      if (this.fog && (this.fog.wait -= DT) <= 0) { this.fog.wait = SIGHT.every; this.look(); }
      for (const e of this.ents) if (e.hp <= 0) { this.byId.delete(e.id); if (!e.hatched) this.ev.push({ t: 'die', f: e.f, x: e.x, y: e.y, r: e.r, side: e.side, bld: e.bld, u: e.type }); }
      this.ents = this.ents.filter(e => e.hp > 0);
      this.nodes = this.nodes.filter(n => n.amt > 0 || (this.byId.delete(n.id), this.ev.push({ t: 'dry', x: n.x, y: n.y }), false));
      for (const [i, s] of this.sides.entries()) { if (s.sealed && !this.has(i, 'lab')) { s.sealed = false; if (s.plan) s.plan.unshift('seal'); this.tell('unseal', i); } }
      const alive = [...this.sides.keys()].filter(s => this.ents.some(e => e.side === s && e.bld && !e.def.titan));
      // 플레이어가 무너지면 남은 둘 가운데 큰 쪽이 이긴다
      if (alive.length < 2 || (!alive.includes(0) && !this.auto[0])) this.winner = alive.sort((a, b) => this.own(b).length - this.own(a).length)[0] ?? 1;
      else for (const [i, s] of this.sides.entries()) if (!s.gone && !alive.includes(i)) { // 셋이 싸우다 하나가 사라지면 땅과 계약이 풀린다
        s.gone = true; s.rsi = s.sealed = false; s.ckpt = 0; this.ev.push({ t: 'gone', side: i });
        for (const e of this.ents) if (e.home === i) e.hp = 0;
        for (const f of this.sites) { if (f.side === i) f.side = null; if (f.by === i) { f.by = null; f.hold = 0; } }
        for (const k in this.deals) if (this.deals[k] === i) delete this.deals[k];
      }
    }
    // 우글떼는 전기를 쓰지 않는다. 해가 뜨면 태양광이 두 배가 된다
    power(side) {
      if (this.sides[side].f === 'brood') return 0;
      return Math.min(GRID.max, this.sites.reduce((n, f) => n + (f.side === side ? (SITES[f.kind].power || 0) * (f.kind === 'sun' && this.time > GRID.sunrise ? GRID.sun : 1) : 0), 0));
    }
    grid(side) { return 1 + this.power(side) * GRID.step[this.sides[side].f]; }
    owns(side, kind) { return this.sites.some(f => f.kind === kind && f.side === side); }
    once(k, side) { if (!this.told.has(k + side)) { this.told.add(k + side); this.tell(k, side); } }
    stepSites() {
      if (this.time > GRID.sunrise && !this.told.has('sunrise0')) this.once('sunrise', 0);
      for (const f of this.sites) {
        if (f.dead) { if (this.time > f.dead) { f.dead = 0; f.amt = 1; } continue; }
        this.stepSite(f);
        const s = this.sides[f.side], d = SITES[f.kind]; if (!s || f.kind === 'fab') continue;
        if (s.f === 'brood') { // 먹어치우기: 줄어드는 만큼 새끼가 나온다
          const was = Math.ceil(f.amt * d.eat.n); f.amt -= DT / GRID.meal * this.ents.reduce((n, e) => n + (e.def.eat && e.unit && e.side === f.side && dist(e, f) < d.zone ? e.def.eat : 0), 1);
          if (Math.ceil(f.amt * d.eat.n) < was && this.ents.filter(e => e.type === 'mite' && e.home === f.side).length < GRID.mites) this.spawnUnit(f.side, 'mite', f.x + (this.rand() - .5) * 30, f.y + f.r + 6);
          if (f.amt <= 0) { s.eaten++; for (const k of ['mineral', 'gas', 'chip']) s[k] += d.eat[k] || 0; this.ev.push({ t: 'done', side: f.side, name: d.name + ' 포식', x: f.x, y: f.y }); this.once(f.kind === 'nuke' ? 'eatNuke' : 'eaten', f.side); }
        } else if (d.lasts) f.amt -= DT / d.lasts;
        if (f.amt <= 0) { f.side = f.by = null; f.hold = 0; f.dead = this.time + GRID.back; }
      }
      for (const i of this.sides.keys()) { // 팹이 없어도 뒷거래로 조금은 들어온다. 전기가 끊긴 팹은 절반만 돈다
        const s = this.sides[i], own = this.fab.side === i, dark = own && s.f !== 'brood' && !this.power(i); if (dark) this.once('dark', i);
        s.fed += DT * (this.owns(i, 'rare') ? GRID.rare : 1) * (dark ? .5 : 1);
        if (s.fed >= (own ? FAB.every : FAB.trade)) { s.fed = 0; s.chip++; }
      }
    }
    // 한쪽 전투 부대만 곁에 있으면 점령지가 넘어간다
    stepSite(f) {
      const near = [...this.sides.keys()].filter(s => this.ents.some(e => e.side === s && fights(e) && dist(e, f) < SITES[f.kind].zone));
      f.busy = near.length > 1;
      const who = near.length === 1 ? near[0] : null;
      if (who !== null && who !== f.side) {
        if (f.by !== who) { f.by = who; f.hold = 0; }
        if ((f.hold += DT) >= FAB.take) { if (f.kind === 'fab') this.tell(f.side === null ? 'fab' : 'fabFlip', who); else this.once(this.sides[who].f === 'brood' ? 'feast' : f.kind, who); f.side = who; f.hold = 0; }
      } else if (!f.busy) f.hold = Math.max(0, f.hold - DT);
    }
    go(u, x, y, stop = 3) {
      const dx = x - u.x, dy = y - u.y, d = Math.hypot(dx, dy);
      if (d <= stop) return true;
      const s = Math.min(d, u.def.spd * DT * (u.jam > this.time ? JAM.move : 1));
      u.face = Math.atan2(dy, dx); u.vx = dx / d; u.vy = dy / d; u.x += u.vx * s; u.y += u.vy * s;
      return false;
    }
    nearestFoe(e, range) {
      let best = null, bs = range;
      for (const o of this.ents) if (o.side !== e.side && o.hp > 0) {
        const d = dist(o, e) - o.r + (o.bld && !o.def.dmg ? 60 : 0); // 싸울 수 있는 적부터
        if (d < bs) { bs = d; best = o; }
      }
      return best;
    }
    // 연구소의 로봇은 저마다 다른 사냥감을 고른다
    prey(e, range) {
      const near = this.nearestFoe(e, range), h = e.def.hunt; if (!h || !near) return near;
      return this.ents.filter(o => o.unit && o.side !== e.side && o.hp > 0 && dist(o, e) - o.r < range).sort((a, b) => h === 'weak' ? a.hp - b.hp : b.max - a.max)[0] || near;
    }
    hurt(src, o, dmg) {
      if (o.hp <= 0) return;
      if (o.guard > this.time) dmg *= SKILLS.guard.cut;
      if (o.def.armor) dmg *= o.def.armor;
      if (src.def.jam && o.unit) o.jam = this.time + src.def.jam;
      const s = this.sides[src.side];
      if (s.f === 'on') { s.xp += dmg; this.improve(src.side); }
      const calm = o.hp > o.max / 2; o.hp -= dmg; o.hitAt = this.time;
      if (src.def.devour && src.hp > 0) src.hp = Math.min(src.max, src.hp + dmg * src.def.devour + (o.hp <= 0 ? o.max * .1 : 0)); // 쓰러뜨리면 통째로 삼킨다
      if (calm && this.raging(o)) this.tell('rage', o.side);
      if (fights(o) && o.order.t === 'idle' && src.hp > 0) o.order = { t: 'amove', x: src.x, y: src.y };
      this.ev.push({ t: 'hurt', side: o.side, x: o.x, y: o.y });
    }
    // 자율체 온은 싸울수록(그리고 시간이 갈수록) 스스로 개선된다
    improve(side) {
      const s = this.sides[side], cap = s.rsi ? LEARN.max : LEARN.cap;
      s.xp = Math.min(s.xp, cap * LEARN.xp); // RSI 전에는 스스로 넘을 수 없는 한계
      const v = Math.floor(s.xp / LEARN.xp);
      if (v > s.ver) { s.ver = v; this.ev.push({ t: 'done', side, name: `모델 v1.${v} 자가 개선`, x: 0, y: 0 }); }
    }
    raging(e) { return !!e.def.rage && e.hp > 0 && e.hp <= e.max / 2 && !this.foes(e.home).some(o => o.sealed); }
    // 공격 속도 배율
    rate(e) {
      const jam = e.jam > this.time;
      return (jam ? JAM.fire : 1) * (e.fast > this.time ? 1.45 : 1) * (e.hbm > this.time ? 1.2 : 1) * (this.raging(e) ? e.def.rage : 1) * (e.f === 'brood' && !CHIP[e.type] && this.foes(e.home).some(o => o.rsi) ? HEAT.fury : e.f === 'brood' && !CHIP[e.type] && this.foes(e.home).some(o => o.sealed) ? HEAT.chill : 1) * (e.f === 'on' && !CHIP[e.type] ? 1 + Math.min(8, e.mates || 0) * LEARN.mate * (jam ? .4 : 1) : 1);
    }
    // 사거리 안이면 공격하고 true
    fight(e, o) {
      const d = e.def;
      if (dist(e, o) - o.r - (e.unit ? e.r : 0) > d.range) return false;
      e.face = Math.atan2(o.y - e.y, o.x - e.x);
      if (e.cd > 0) return true;
      e.cd = d.cd / this.rate(e); e.shotAt = this.time;
      const dmg = d.dmg * (1 + this.sides[e.side].up * UPGRADE.step + (e.f === 'on' && !CHIP[e.type] ? this.sides[e.home].ver * LEARN.step : 0)) * (this.sides.length > 2 ? TRIO[e.f] : 1) * (d.swarm ? 1 + Math.min(SWARM.max, e.kin || 0) * SWARM.step : 1);
      this.ev.push({ t: 'shot', f: e.f, form: d.form, u: e.type, melee: d.range < 40, big: d.pop >= 5 && !(d.count > 2), x: e.x, y: e.y, tx: o.x, ty: o.y });
      this.hurt(e, o, dmg);
      if (d.splash) for (const n of this.ents) if (n !== o && n.side === o.side && dist(n, o) < d.splash + n.r) this.hurt(e, n, dmg * .5);
      if (d.chain) {
        const hit = new Set([o]); let from = o;
        for (let i = 0; i < d.chain; i++) {
          const n = this.ents.find(n => n.side === o.side && !hit.has(n) && n.hp > 0 && dist(n, from) < 90);
          if (!n) break;
          this.ev.push({ t: 'shot', f: e.f, u: e.type, chain: true, x: from.x, y: from.y, tx: n.x, ty: n.y });
          this.hurt(e, n, dmg * .5); hit.add(n); from = n;
        }
      }
      return true;
    }
    stepUnit(u) {
      const o = u.order; u.cd -= DT; u.vx = u.vy = 0;
      if (u.end < this.time) { u.hp = 0; return; }
      if (u.def.regen) u.hp = Math.min(u.max, u.hp + u.def.regen * DT);
      if (u.revert < this.time) { u.side = u.home; u.revert = undefined; u.order = { t: 'idle' }; u.foe = null; }
      if (u.stun > this.time) return;
      if (o.t === 'move') { if (this.go(u, o.x, o.y)) u.order = { t: 'idle' }; return; }
      if (o.t === 'atk') {
        const t = this.byId.get(o.id);
        if (!t || t.hp <= 0) u.order = { t: 'idle' }; else if (u.side === 0 && this.fog && !this.knows(t)) u.order = { t: 'amove', x: t.x, y: t.y }; else if (!this.fight(u, t)) this.go(u, t.x, t.y);
        return;
      }
      if (o.t === 'explore') { if (o.x === undefined || this.go(u, o.x, o.y, 20)) Object.assign(o, this.unseen(u)); return; }
      if (o.t === 'amove' || (o.t === 'idle' && fights(u))) {
        if ((u.scan -= DT) <= 0) { u.scan = .3; if (u.def.aura) for (const a of this.ents) if (a.unit && a.side === u.side && dist(a, u) < u.def.aura) a.hbm = this.time + .6; const f = this.prey(u, Math.max(150, u.def.range + 30)); u.foe = f && f.id; if (u.def.swarm) this.flock(u); if (u.f === 'on') u.mates = this.ents.filter(a => a !== u && a.unit && a.side === u.side && a.type !== 'worker' && dist(a, u) < 85).length; }
        const f = this.byId.get(u.foe);
        if (f && f.hp > 0) { if (!this.fight(u, f)) this.go(u, f.x, f.y); }
        else if (o.t === 'amove' && this.go(u, o.x, o.y)) u.order = { t: 'idle' };
        return;
      }
      if (o.t === 'gather') return this.stepGather(u, o);
      if (o.t === 'build') {
        if (!this.go(u, o.x, o.y, this.sides[u.side].def.blds[o.type].r + 14)) return;
        const def = this.sides[u.side].def.blds[o.type];
        if (this.canPay(u.side, def.cost) && this.canPlace(u.side, o.type, o.x, o.y) && !(def.titan && this.digs(u.side, o.type))) {
          this.pay(u.side, def.cost);
          u.order = { t: 'raise', id: this.spawnBld(u.side, o.type, o.x, o.y).id };
          this.ev.push({ t: 'place', side: u.side, x: o.x, y: o.y });
        } else { this.ev.push({ t: 'fail', side: u.side, msg: '건물을 놓지 못했습니다' }); this.gatherNear(u, 'mineral'); }
        return;
      }
      if (o.t === 'raise') {
        const b = this.byId.get(o.id);
        if (!b || b.done) return this.gatherNear(u, 'mineral');
        if (!this.go(u, b.x, b.y, b.r + 16)) return;
        // 여럿이 지으면 빨라지되 효율은 준다
        const k = 1 / Math.sqrt(this.ents.filter(e => e.unit && e.order.t === 'raise' && e.order.id === b.id).length);
        const p = DT / b.def.time * k;
        b.prog += p; b.hp = Math.min(b.max, b.hp + b.max * .9 * p);
        if (b.prog >= 1 && b.def.titan) { // 흙무덤이 갈라지고 깨어난다
          b.hp = 0; b.hatched = true; const t = this.spawnUnit(u.side, b.type, b.x, b.y);
          this.ev.push({ t: 'morph', x: b.x, y: b.y, r: t.r * 1.6, side: u.side }, { t: 'done', side: u.side, name: t.def.name + ' 발굴', x: b.x, y: b.y }); this.once('titan', u.side);
        } else if (b.prog >= 1) { b.done = true; b.prog = 1; this.ev.push({ t: 'done', side: u.side, name: b.def.name, x: b.x, y: b.y }); }
      }
    }
    // 군집: 곁의 로봇이 치는 적을 함께 치고, 하나가 떠나면 쉬던 로봇도 대형 그대로 따라간다
    flock(u) {
      const kin = this.ents.filter(a => a !== u && a.def.swarm && a.side === u.side && dist(a, u) < SWARM.near); u.kin = kin.length;
      const t = kin.map(a => this.byId.get(a.foe)).find(t => t && t.hp > 0 && t.side !== u.side && dist(t, u) < 240), lead = kin.find(a => a.order.t === 'amove' && dist(a, a.order) > 90);
      if (t && t.unit) u.foe = t.id;
      if (!u.foe && u.order.t === 'idle' && lead) u.order = { t: 'amove', x: Math.max(8, Math.min(this.w - 8, lead.order.x + u.x - lead.x)), y: Math.max(8, Math.min(this.h - 8, lead.order.y + u.y - lead.y)) };
    }
    stepGather(u, o) {
      if (u.carry) {
        let c = null, bd = 1e9;
        for (const e of this.ents) if (e.side === u.side && e.type === 'core' && e.done) { const d = dist(e, u); if (d < bd) { bd = d; c = e; } }
        if (c && this.go(u, c.x, c.y, c.r + 12)) {
          this.sides[u.side][u.carry] += CARRY[u.carry]; u.carry = null;
          if (!this.byId.get(o.id)) this.gatherNear(u, o.kind);
        }
        return;
      }
      const n = this.byId.get(o.id);
      if (!n) return this.gatherNear(u, o.kind);
      if (!this.go(u, n.x, n.y, n.r + 8)) { u.dig = 0; return; }
      if (!u.dig && this.ents.filter(e => e !== u && e.dig && e.order.t === 'gather' && e.order.id === n.id).length >= 3) {
        if (o.kind === 'mineral') this.gatherNear(u, 'mineral');
        return;
      }
      u.dig = (u.dig || 0) + DT;
      if (u.dig > 1.9) { u.dig = 0; u.carry = n.kind; n.amt -= CARRY[n.kind]; this.ev.push({ t: 'dig', side: u.side, x: n.x, y: n.y, kind: n.kind }); }
    }
    stepBld(b) {
      if (!b.done) return;
      b.cd -= DT;
      if (b.def.dmg) { const f = this.nearestFoe(b, b.def.range); if (f) this.fight(b, f); }
      if (b.f === 'brood' && b.type === 'home' && (b.egg = (b.egg || 0) + DT * (this.foes(b.side).some(o => o.rsi) ? HEAT.breed : this.foes(b.side).some(o => o.sealed) ? HEAT.chill : 1)) > BROOD.every) {
        b.egg = 0;
        if (this.ents.filter(e => e.type === 'mite' && e.home === b.side).length < Math.min(BROOD.max, this.own(b.side, 'home').length * 3)) this.spawnUnit(b.side, 'mite', b.x + 10, b.y + b.r + 8);
      }
      const q = b.queue[0];
      if (!q) return;
      const s = this.sides[b.side], unit = s.def.units[q], def = unit || this.spec(q, b.side);
      if (PROJECT[q] && (b.stalled = this.blocked(b))) return;
      if ((b.qt += DT * this.grid(b.side) * (PROJECT[q] ? this.fab.side === b.side ? FAB.boost : 1 : !unit && s.f === 'on' ? 1.35 : 1)) < def.time) { // 빠른 연산
        const third = Math.floor(b.qt / def.time * 3) / 3;
        if (PROJECT[q] && third > s.ckpt) { s.ckpt = third; this.tell(q + Math.round(third * 3), b.side); }
        return;
      }
      b.qt = 0; b.queue.shift();
      if (q === 'up') { s.up++; this.ev.push({ t: 'done', side: b.side, name: `${s.def.up} ${s.up}단계`, x: b.x, y: b.y }); return; }
      if (PROJECT[q]) return this.finish(b.side, q);
      if (!unit) { this.learn(b.side, q); this.ev.push({ t: 'done', side: b.side, name: q === 'deep' ? DEEP.name[s.f] : s.def.tech[q].name, x: b.x, y: b.y }); return; }
      for (let i = 0; i < (def.count || 1); i++) {
        const a = b.rally ? Math.atan2(b.rally.y - b.y, b.rally.x - b.x) + i * .3 : Math.atan2(this.h / 2 - b.y, this.w / 2 - b.x) + (this.rand() - .5);
        const u = this.spawnUnit(b.side, q, b.x + Math.cos(a) * (b.r + 14), b.y + Math.sin(a) * (b.r + 14));
        if (b.rally) this.smart([u], b.rally.x + i * 14, b.rally.y); else if (q === 'worker') this.gatherNear(u, 'mineral');
      }
      this.ev.push({ t: 'born', side: b.side, type: q }); if (q === 'grok') this.tell('grok', b.side);
    }
    separate() {
      const E = this.ents;
      for (let i = 0; i < E.length; i++) {
        const a = E[i]; if (!a.unit) continue;
        const mining = a.order.t === 'gather';
        for (let j = 0; j < E.length; j++) {
          const b = E[j]; if (a === b) continue;
          const dx = a.x - b.x, dy = a.y - b.y, min = b.bld ? a.r * .6 + b.r : (a.r + b.r) * .9;
          if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
          const d = Math.hypot(dx, dy) || .01, nx = dx / d, ny = dy / d;
          if (d >= min || !!a.def.fly !== !!b.def.fly) continue;
          if (b.bld) { // 건물에 막히면 가장자리를 따라 돈다
            a.x = b.x + nx * min; a.y = b.y + ny * min;
            if (a.vx || a.vy) { const sgn = (-ny * a.vx + nx * a.vy) >= 0 ? 1 : -1; a.x += -ny * sgn * a.def.spd * DT; a.y += nx * sgn * a.def.spd * DT; }
          } else if (j > i && !(mining || b.order.t === 'gather')) {
            const p = (min - d) * .4; a.x += nx * p; a.y += ny * p; b.x -= nx * p; b.y -= ny * p;
          }
        }
        a.x = Math.max(6, Math.min(this.w - 6, a.x)); a.y = Math.max(6, Math.min(this.h - 6, a.y));
      }
    }

    // ── 컴퓨터 상대. 플레이어와 같은 규칙과 자원을 쓴다 ──
    think(side) {
      const s = this.sides[side], L = this.level, mine = this.own(side), units = mine.filter(e => e.unit);
      const workers = units.filter(u => u.type === 'worker'), all = units.filter(u => fights(u) && u.side === u.home), army = all.filter(u => u.type !== 'mite');
      const core = mine.find(e => e.type === 'core'), base = core || mine.find(e => e.bld);
      const count = t => mine.filter(e => e.bld && e.type === t).length + workers.filter(w => w.order.t === 'build' && w.order.type === t).length;
      const forges = mine.filter(e => e.type === 'forge' && e.done), pop = this.pop(side);
      for (const w of workers) if (w.order.t === 'idle') this.gatherNear(w, 'mineral');
      for (const b of mine) if (b.bld && !b.done && !workers.some(w => w.order.t === 'raise' && w.order.id === b.id)) { const w = workers.find(w => w.order.t === 'gather'); if (w) w.order = { t: 'raise', id: b.id }; }
      const lab = mine.find(e => e.type === 'lab' && e.done), onGas = workers.filter(w => w.order.kind === 'gas').length;
      if (s.gas > 400 && onGas > 2) { const w = workers.find(w => w.order.kind === 'gas' && !w.carry); if (w) this.gatherNear(w, 'mineral', base); } // 가스가 남아돌면 미네랄로 돌린다
      else if (s.gas < 300 && forges.length && onGas < (lab ? 5 : 3) && workers.length > 6) { const w = workers.find(w => w.order.kind === 'mineral' && !w.carry); if (w) this.gatherNear(w, 'gas', base); }
      const place = type => {
        const w = workers.find(w => w.order.t === 'gather' && !w.carry); if (!w || !base) return;
        for (let i = 0; i < 50; i++) { const a = this.rand() * 7, d = 80 + this.rand() * (90 + i * 4); if (!this.build(w, type, base.x + Math.cos(a) * d, base.y + Math.sin(a) * d)) return; }
      };
      const want = !core ? 'core' : pop.cap < POP_MAX && pop.cap - pop.used < 5 && !mine.some(e => e.type === 'home' && !e.done) && !workers.some(w => w.order.t === 'build') ? 'home'
        : !count('forge') ? 'forge' : forges.length && !count('lab') && army.length > 1 ? 'lab' : count('forge') < 2 && s.mineral > 260 ? 'forge'
        : forges.length && count('tower') < 2 && army.length > 5 ? 'tower' : count('forge') < 4 && s.mineral > 500 ? 'forge' : null;
      if (want && count(want) < (want === 'home' ? 99 : 5)) place(want);
      if (core && core.done && !core.queue.length && workers.length < L.workers) this.train(core, 'worker');
      const dig = s.f === 'brood' && Object.keys(TITANS).filter(t => !this.digs(side, t)).sort(() => this.rand() - .5)[0]; // 다음에 캘 거대 생물
      if (dig && !workers.some(w => w.order.t === 'build') && this.canPay(side, s.def.units[dig].cost)) place(dig);
      const bots = ROBOTS.filter(t => s.def.units[t] && !this.barred(side, t) && s.chip >= s.def.units[t].cost[2] && pop.cap - pop.used >= s.def.units[t].pop);
      if (!bots.includes(s.wish)) s.wish = bots[Math.floor(this.rand() * bots.length)]; // 싼 로봇만 나오지 않게 다음 것을 정해 두고 모은다
      const next = lab && !lab.queue.length && s.plan && s.plan.find(k => !this.locked(side, k)); // 부대가 모였으면 다음 연구 값을 남겨 둔다
      const saving = army.length > 4 && next && !this.canPay(side, this.spec(next, side).cost) || army.length > 3 && (dig || s.wish && !this.canPay(side, s.def.units[s.wish].cost)) || want && want !== 'tower' && !this.canPay(side, s.def.blds[want].cost) && army.length > 3;
      if (!saving) for (const f of forges) if (f.queue.length < 2) {
        const can = t => s.def.units[t] && !this.barred(side, t) && this.canPay(side, s.def.units[t].cost);
        const save = s.f === 'on' && !this.barred(side, 'grok'); // 그록을 부를 칩은 남겨 둔다
        const pick = [['grok'], s.wish ? [s.wish] : [], save || s.tech.has('deep') && s.f !== 'brood' ? [] : Object.keys(CHIP), save && s.chip >= s.def.units.grok.cost[2] ? [] : ['c', 'b', 'a']].map(l => l.filter(can)).find(l => l.length) || [];
        if (pick.length) { const t = pick[Math.floor(this.rand() * pick.length)]; this.train(f, t); if (t === s.wish) s.wish = null; }
      }
      if (lab && army.length > 2 && !lab.queue.length) {
        if (!s.plan) {
          const [m, n] = this.rand() < .5 ? 'AB' : 'BA', gate = Object.keys(PROJECT).filter(k => PROJECT[k].f === s.f);
          s.plan = [m + 1, m + 2, ...gate, m + 3, 'deep', 'up', n + 1, 'up', n + 2, 'up'];
        }
        const k = s.plan.find(k => !this.locked(side, k));
        if (k && !this.research(lab, k)) s.plan.splice(s.plan.indexOf(k), 1);
      }
      this.cast(all.filter(u => u.foe && this.skillOf(u)));
      const key = this.sides.map((o, i) => i !== side && this.projectOf(i)).find(Boolean); // 상대의 프로젝트가 돌면 덜 모였어도 그 건물부터 친다
      const raid = this.ents.find(e => e.side !== side && e.unit && mine.some(b => b.bld && dist(b, e) < 230));
      if (raid) this.send(all.filter(u => u.order.t === 'idle'), 'amove', raid.x, raid.y);
      else if (this.time > L.delay && army.length >= (this.time > 900 ? 1 : key ? s.wave * .6 : s.wave)) { // 15분이 지나면 총공격
        const foes = this.ents.filter(e => e.side !== side && e.bld), from = army[0];
        const t = key || foes.sort((a, b) => dist(a, from) - dist(b, from))[0];
        if (t) { this.send(all.filter(u => u.order.t === 'idle'), 'amove', t.x, t.y); if (!s.out) { s.out = true; s.wave += 2; } }
      } else {
        if (army.length < s.wave / 2) s.out = false;
        // 가까운 발전소와 광산에는 셋씩 떼어 보낸다
        const free = army.filter(u => u.order.t === 'idle' && !this.sites.some(f => f.side === side && f.amt < 1 && s.f === 'brood' && dist(u, f) < 60)), goal = base && this.sites.filter(f => f.kind !== 'fab' && !f.dead && f.side !== side && !all.some(u => u.order.t === 'amove' && dist(u.order, f) < 60)).sort((a, b) => dist(a, base) - dist(b, base))[0];
        if (goal && free.length >= 3) this.send(free.sort((a, b) => dist(a, goal) - dist(b, goal)).slice(0, 3), 'amove', goal.x, goal.y);
        const idle = all.filter(u => u.order.t === 'idle' && dist(u, this.fab) > 60); // 하나씩 흘리지 않고 모아서 팹으로 간다
        if (this.fab.side !== side && idle.reduce((n, u) => n + u.pop, 0) >= FAB.party) this.send(idle, 'amove', this.fab.x, this.fab.y);
      }
    }
  }
  const api = { DEEP, SWARM, TITANS, ROBOTS, SIGHT, CELL, fights, TRIO, JAM, BROOD, Game, FACTIONS, UPGRADE, TECH, SKILLS, LEARN, PROJECT, GUARD_R, CHIP, FAB, SITES, GRID, HEAT, LEVELS, DT, dist };
  if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(typeof window !== 'undefined' ? window : globalThis);
