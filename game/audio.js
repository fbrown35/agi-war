// 모든 효과음은 WebAudio로 합성한다. 사람과 기계의 말은 voice.js의 녹음에 유닛별 효과를 입힌다.
const Sound = (() => {
  let ac, out, dst, room, muted = false, timer, last = {}, buf, clips = {}, talking, turn = 0;
  function init() {
    if (ac) return void ac.resume();
    ac = new AudioContext(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; dst = out;
    const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination);
    buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // 짧은 울림. 모든 소리가 같은 공간에 있게 한다
    const ir = ac.createBuffer(2, ac.sampleRate * .7 | 0, ac.sampleRate); for (const ch of [0, 1]) { const x = ir.getChannelData(ch); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3; }
    room = ac.createGain(); room.gain.value = .16; const cv = ac.createConvolver(); cv.buffer = ir; room.connect(cv); cv.connect(out);
    return Promise.all(Object.entries(window.VOICE || {}).flatMap(([k, list]) => list.map(async ([, b64], i) => { (clips[k] ||= [])[i] = await ac.decodeAudioData(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer); }))).catch(e => console.error('음성을 읽지 못했습니다', e));
  }
  const send = n => { n.connect(dst); if (dst !== out) return; n.connect(room); };
  function env(vol, t, len, attack = .006) { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); return g; }
  function tone(f, len, { type = 'sine', vol = .2, to = f, at = 0, wob = 0, rate = 30 } = {}) {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = env(vol, t, len);
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    if (wob) { const l = ac.createOscillator(), a = ac.createGain(); l.frequency.value = rate; a.gain.value = wob; l.connect(a); a.connect(o.frequency); l.start(t); l.stop(t + len); }
    o.connect(g); send(g); o.start(t); o.stop(t + len);
  }
  function noise(len, freq, vol = .2, q = 1, at = 0, to = freq) {
    const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = env(vol, t, len, .002);
    s.buffer = buf; b.type = 'bandpass'; b.frequency.setValueAtTime(freq, t); b.frequency.exponentialRampToValueAtTime(to, t + len); b.Q.value = q;
    s.connect(b); b.connect(g); send(g); s.start(t, Math.random() * .3, len);
  }
  // ── 벌레의 말: 성대 대신 몸을 떨고 턱을 부딪친다. [울음 높이, 떨림 빠르기, 길이, 턱 소리 수, 쉿 소리 높이] ──
  const BUG = { jet: [880, 34, .3, 2, 4600], van: [260, 15, .6, 3, 1500], worker: [190, 26, .34, 3, 2100], scout: [540, 48, .5, 2, 5200], a: [120, 34, .32, 5, 2900], b: [82, 11, .6, 1, 700], c: [48, 17, .85, 2, 420], mite: [620, 40, .16, 4, 4300], golem: [34, 9, 1.1, 3, 260], enkidu: [92, 21, .8, 1, 900], troll: [58, 13, .95, 1, 520], typhon: [140, 31, 1, 6, 6200], wurm: [40, 24, 1.2, 5, 1500], wx: [310, 20, .5, 2, 3400], mw: [95, 28, .6, 6, 1900], sw: [420, 55, .55, 1, 5600], pt: [150, 7, .8, 2, 800], bm: [62, 6, 1, 1, 380] };
  const CRY = { jet: ['깍! 까깍!', '쉬이익.'], van: ['딱딱딱딱.', '구르르... 딱.'], worker: ['또르르르.', '또르? 또르.'], scout: ['찌르르르...', '깜빡, 깜빡.'], a: ['카작! 카작!', '키이이...'], b: ['꾸르르르륵.', '부글... 부글...'], c: ['그으으으응.', '쿠구구구...'], mite: ['톡! 톡톡!', '찍!'], golem: ['쿠웅... 드드득.', '드드드드... 쿵.'], enkidu: ['우오오오!', '크흥! 크르르.'], troll: ['그르르... 킁킁.', '쿠헤헤.'], typhon: ['쉬이이익! 콰르릉!', '쉿... 쉿... 쉿.'], wurm: ['크와아아악!', '드르르르륵... 꿀꺽.'], wx: ['사각사각사각.', '스르르르... 톡.'], mw: ['바스락. 바스락.', '아그작! 아그작!'], sw: ['지이이잉.', '찌릿. 찌릿찌릿.'], pt: ['보글보글... 퐁.', '부글, 치이이.'], bm: ['푸스스스...', '스으으... 푸욱.'] };
  function chirp(u, order) {
    const [f, rate, len, n, hiss] = BUG[u], k = (order ? 1.25 : 1) * (.94 + Math.random() * .12), t = ac.currentTime, l = len / k;
    const o = ac.createOscillator(), o2 = ac.createOscillator(), am = ac.createGain(), lfo = ac.createOscillator(), dep = ac.createGain(), f1 = ac.createBiquadFilter(), g = env(2, t, l, .03);
    o.type = 'sawtooth'; o2.type = 'square'; for (const [x, d] of [[o, 1], [o2, 1.013]]) { x.frequency.setValueAtTime(f * k * d, t); x.frequency.linearRampToValueAtTime(f * k * d * (order ? 1.5 : 1.22), t + l * .4); x.frequency.linearRampToValueAtTime(f * k * d * .8, t + l); x.connect(am); x.start(t); x.stop(t + l); }
    am.gain.value = .5; lfo.type = 'square'; lfo.frequency.setValueAtTime(rate * .7, t); lfo.frequency.linearRampToValueAtTime(rate * 1.3, t + l); dep.gain.value = .5; lfo.connect(dep); dep.connect(am.gain); lfo.start(t); lfo.stop(t + l);
    f1.type = 'bandpass'; f1.Q.value = 3; f1.frequency.setValueAtTime(f * 4, t); f1.frequency.linearRampToValueAtTime(f * 9, t + l * .5); f1.frequency.linearRampToValueAtTime(f * 3, t + l); am.connect(f1); f1.connect(g); send(g);
    for (let i = 0; i < n; i++) noise(.022, hiss * (.85 + Math.random() * .4), 1.6, 6, l * .2 + i * .055);
    noise(l * .8, hiss, .25, 2, 0, hiss * .6);
  }
  // ── 사람과 기계의 말. rate는 목소리 굵기, ring은 금속성 떨림(Hz), dirt는 찌그러짐 ──
  const MOUTH = {
    'dawn/worker': { rate: 1.12 }, 'dawn/scout': { rate: 1.04 }, 'dawn/a': { rate: .8 }, 'dawn/b': { rate: .93 }, 'dawn/c': { rate: .75 },
    'on/worker': { rate: 1.08, ring: 88 }, 'on/scout': { rate: 1.2, ring: 130 }, 'on/a': { rate: 1, ring: 62 }, 'on/b': { rate: 1, ring: 74 }, 'on/c': { rate: .82, ring: 41 }, 'on/grok': { rate: .66, ring: 27, dirt: 14 },
    'dawn/jet': { rate: 1.1, ring: 210 }, 'dawn/van': { rate: .88, ring: 190 }, 'on/jet': { rate: 1.22, ring: 140 }, 'on/van': { rate: .9, ring: 66 },
    'on/fg': { rate: 1, ring: 96 }, 'on/op': { rate: .84, ring: 48 }, 'on/ut': { rate: 1.14, ring: 120 }, 'on/at': { rate: .74, ring: 30, dirt: 4 }, 'dawn/fg': { rate: 1.04, ring: 160 }, 'dawn/op': { rate: .86, ring: 70 }, 'dawn/ut': { rate: 1.16, ring: 180 }, 'dawn/at': { rate: .85, ring: 55 },
    // 말하는 흙: 신호음 대신 제 울음을 먼저 낸다
    'brood/golem': { rate: .7, ring: 19, dirt: 3, soil: true }, 'brood/enkidu': { rate: .84, ring: 26, soil: true }, 'brood/troll': { rate: .76, ring: 23, dirt: 4, soil: true }, 'brood/typhon': { rate: .92, ring: 37, soil: true }, 'brood/wurm': { rate: .66, ring: 16, dirt: 6, soil: true },
    nv: { rate: 1, ring: 110 }, ss: { rate: .74, ring: 33, dirt: 3 }, hx: { rate: .95, ring: 58 }, as: { rate: 1.1, ring: 150 },
  };
  function speak(key, i, u) {
    const m = MOUTH[key], clip = clips[key]?.[i]; if (!clip) return;
    try { talking?.stop(); } catch {} // 새로 고른 유닛이 앞의 말을 끊는다
    const t = ac.currentTime + (m.ring ? .07 : 0), s = talking = ac.createBufferSource(), sum = ac.createGain(); s.buffer = clip; s.playbackRate.value = m.rate; sum.gain.value = 1;
    if (!m.ring) { // 사람: 배를 덜고 무전기를 살짝 입힌다
      const hp = ac.createBiquadFilter(), pk = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110; pk.type = 'peaking'; pk.frequency.value = 2600; pk.gain.value = 5; s.connect(hp); hp.connect(pk); pk.connect(sum);
      noise(.03, 3000, .1, 2); sum.gain.value = 1.5;
    } else { // 기계: 떨림 + 짧은 되울림. 말 앞에 신호음
      if (m.soil) noise(.18, BUG[u][4], .5, 3); else tone(m.ring * 14, .05, { type: 'square', vol: .035 }); if (!m.soil) tone(m.ring * 21, .05, { type: 'square', vol: .03, at: .05 });
      let src = s; if (m.dirt) { const w = ac.createWaveShaper(), n = 256; w.curve = Float32Array.from({ length: n }, (_, j) => Math.tanh((j / n * 2 - 1) * m.dirt) * .7); s.connect(w); src = w; }
      const ring = ac.createGain(), osc = ac.createOscillator(), wet = ac.createGain(), dry = ac.createGain(), comb = ac.createDelay(.05), fb = ac.createGain();
      ring.gain.value = 0; osc.frequency.value = m.ring; osc.connect(ring.gain); osc.start(t); osc.stop(t + clip.duration / m.rate + .1);
      dry.gain.value = .45; wet.gain.value = .9; comb.delayTime.value = .009; fb.gain.value = .5;
      src.connect(dry); src.connect(ring); ring.connect(wet); dry.connect(sum); wet.connect(sum); sum.connect(comb); comb.connect(fb); fb.connect(comb); fb.connect(dst);
    }
    send(sum); s.start(t);
  }
  const keyOf = (f, u) => MOUTH[u] ? u : f + '/' + u;
  // 유닛이 말한다. 자막을 돌려준다
  // mind: 지능을 얻은 버그호드. 녹음이 있는 거대 생물만 사람의 말을 한다
  function say(f, u, order, mind) {
    const key = keyOf(f, u), i = turn++ % 2, bug = f === 'brood' && BUG[u] && !(mind && window.VOICE?.[key]), text = bug ? CRY[u][i] : window.VOICE?.[key]?.[(order ? 2 : 0) + i][0];
    if (!text || (order && ac && ac.currentTime - (last.say ?? -9) < 1.6)) return null;
    if (ac && !muted) { last.say = ac.currentTime; bug ? chirp(u, order) : speak(key, (order ? 2 : 0) + i, u); }
    return text;
  }
  // ── 유닛마다 다른 무기 소리. k는 몸이 커질수록 낮아지는 배율 ──
  const HIT = {
    'brood/jet': k => { noise(.05, 5200 * k, .22, 4); tone(980 * k, .09, { to: 420, type: 'triangle', vol: .08 }); }, 'on/jet': k => { tone(2700 * k, .07, { to: 900, type: 'sawtooth', vol: .04 }); tone(2400 * k, .07, { to: 800, type: 'sawtooth', vol: .04, at: .06 }); }, 'dawn/jet': k => { noise(.05, 1900 * k, .24, 2); tone(760 * k, .12, { to: 510, type: 'square', vol: .04 }); },
    'brood/a': k => { noise(.03, 3400 * k, .34, 5); noise(.04, 2300 * k, .3, 5, .045); }, 'brood/b': k => { tone(210 * k, .2, { to: 70, vol: .14, wob: 60, rate: 24 }); noise(.24, 900 * k, .22, 2, .04, 300); },
    'brood/c': k => { tone(74 * k, .3, { to: 34, vol: .34 }); noise(.16, 420 * k, .4, 1); }, 'brood/mite': () => noise(.018, 5200, .16, 6), 'brood/tower': () => { noise(.05, 4200, .22, 5, 0, 1800); tone(520, .08, { to: 240, type: 'triangle', vol: .07 }); },
    'on/a': k => { tone(1500 * k, .09, { to: 380, type: 'sawtooth', vol: .05 }); noise(.05, 6000, .12, 3); }, 'on/b': k => { tone(2100 * k, .16, { to: 440, type: 'triangle', vol: .1 }); tone(1050 * k, .2, { to: 220, vol: .06 }); },
    'on/c': k => [220, 277, 415].forEach((f, i) => tone(f * k * 2, .32, { to: f * k, type: 'sawtooth', vol: .045, at: i * .02 })), 'on/tower': () => tone(1300, .12, { to: 700, type: 'square', vol: .035 }),
    'dawn/a': k => { tone(330 * k, .16, { type: 'square', vol: .05, to: 300 }); tone(871 * k, .22, { type: 'triangle', vol: .08 }); noise(.05, 900, .26, 1); }, 'dawn/b': k => { noise(.02, 3200, .3, 3); tone(480 * k, .1, { to: 960 * k, type: 'square', vol: .035, at: .02 }); },
    'dawn/c': k => { noise(.2, 260 * k, .5, .8); tone(150 * k, .24, { to: 48, vol: .24 }); noise(.03, 3000, .2, 3, .18); }, 'dawn/tower': () => { tone(620, .14, { type: 'square', vol: .035, wob: 120, rate: 45 }); },
    'on/grok': () => { tone(110, .4, { to: 42, type: 'sawtooth', vol: .13, wob: 30, rate: 33 }); noise(.22, 1300, .4, 1.5, 0, 400); },
    fg: () => { tone(1700, .12, { to: 300, type: 'sawtooth', vol: .06, wob: 400, rate: 60 }); noise(.09, 5200, .22, 2); }, op: () => { tone(105, .22, { to: 52, vol: .3 }); noise(.07, 700, .4, 1); tone(410, .12, { type: 'triangle', vol: .05 }); },
    ut: () => { noise(.03, 2600, .35, 4); tone(700, .07, { to: 260, type: 'square', vol: .045 }); }, at: () => { tone(72, .32, { to: 30, vol: .38 }); noise(.16, 380, .5, .9); tone(230, .2, { to: 180, type: 'square', vol: .035 }); },
    golem: () => { tone(56, .4, { to: 26, vol: .4 }); noise(.3, 240, .55, .7); }, enkidu: () => { tone(130, .16, { to: 58, vol: .28 }); noise(.06, 1100, .35, 2); }, troll: () => { tone(82, .26, { to: 40, vol: .34 }); noise(.12, 520, .45, 1); }, typhon: () => { noise(.3, 4200, .3, .8, 0, 500); tone(1900, .16, { to: 160, type: 'sawtooth', vol: .06, wob: 500, rate: 45 }); }, wurm: () => { noise(.2, 900, .5, 1.4, 0, 260); tone(66, .3, { to: 34, type: 'sawtooth', vol: .16, wob: 14, rate: 26 }); noise(.03, 3200, .4, 5, .16); },
    wx: () => { for (let i = 0; i < 5; i++) noise(.09, 5200 - i * 500, .16, 7, i * .025, 1600); }, mw: () => { noise(.05, 1500, .4, 3); noise(.05, 900, .4, 3, .06); tone(110, .18, { to: 60, vol: .22 }); }, sw: () => { tone(1250, .2, { to: 520, type: 'sawtooth', vol: .04, wob: 300, rate: 70 }); }, pt: () => { tone(170, .4, { to: 520, vol: .16, wob: 40, rate: 12 }); noise(.45, 3800, .16, 1, .12, 900); }, bm: () => { noise(.3, 700, .4, .8, 0, 190); tone(70, .25, { to: 48, vol: .16 }); },
    nv: () => { for (let i = 0; i < 5; i++) { tone(900 + i * 140, .06, { to: 420, type: 'square', vol: .028, at: i * .03 }); } }, ss: () => { tone(120, .22, { to: 80, type: 'triangle', vol: .22 }); tone(540, .18, { type: 'triangle', vol: .05 }); noise(.06, 500, .3); },
    hx: () => [660, 990].forEach((f, i) => tone(f, .22, { vol: .06, at: i * .04 })), as: () => { tone(3300, .5, { to: 2400, vol: .06 }); tone(60, .5, { to: 40, vol: .08, at: .08 }); noise(.4, 7000, .08, 4, .05); },
  };
  const FALL = { brood: k => { noise(.2, 1500 * k, .24, 2, 0, 300); tone(420 * k, .26, { to: 70, type: 'sawtooth', vol: .07, wob: 40, rate: 28 }); }, on: k => { [880, 660, 440, 220].forEach((f, i) => tone(f * k, .09, { type: 'square', vol: .035, at: i * .06 })); noise(.1, 3000, .14, 3, .24); }, dawn: k => { noise(.12, 500, .3); tone(250 * k, .3, { to: 110, type: 'triangle', vol: .12 }); } };
  const LOUD = { hit: 7, fall: 3.5 }; // 유닛의 말보다 조금 작게 들리도록 맞춘 크기
  const voice = { // 건물과 화자의 신호음
    brood: k => { for (let i = 0; i < 5; i++) noise(.025, (1800 + i * 260) * k, .5, 7, i * .028); tone(95 * k, .18, { type: 'sawtooth', to: 130 * k, vol: .07 }); },
    on: k => { [0, 7, 4].forEach((n, i) => tone(620 * k * 2 ** (n / 12), .07, { type: 'square', vol: .045, at: i * .06 })); },
    dawn: k => { [0, 60, 105].forEach(d => noise(.022, 2500 * k + d * 5, .55, 3, d / 1000)); tone(330 * k, .12, { type: 'triangle', vol: .12, at: .14 }); },
  };
  const fx = {
    star: () => { noise(3.4, 90, 1, .6, 0, 380); tone(38, 3.2, { to: 74, vol: .4, wob: 9, rate: 23 }); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 1.1, { vol: .08, at: 3 + i * .22 })); },
    link: () => { for (let i = 0; i < 16; i++) tone(220 * 2 ** ([0, 7, 12, 19][i % 4] / 12 + (i >> 2) * .25), .12, { type: 'square', vol: .045, at: i * .07 }); tone(55, 1.8, { to: 880, type: 'sawtooth', vol: .07, at: .3 }); },
    ring: () => { tone(44, 1.8, { to: 88, vol: .4, wob: 10, rate: 7 }); noise(1.4, 240, .5, .8, 0, 900); [147, 196, 294].forEach((f, i) => tone(f, 1.3, { type: 'triangle', vol: .1, at: .2 + i * .16 })); }, turn: () => { tone(1175, .16, { to: 1760, vol: .06 }); tone(880, .2, { type: 'triangle', vol: .05, at: .05 }); },
    select: f => voice[f](1), order: f => voice[f](1.25),
    hit: ([f, u, form]) => (HIT[u] || HIT[f + '/' + u] || HIT[f + '/a'])((form ? .82 : 1) * (.95 + Math.random() * .1)), fall: ([f, u]) => FALL[f](u === 'c' || u === 'grok' || HIT[u] ? .6 : 1),
    morph: () => { tone(110, 1.1, { to: 880, type: 'sawtooth', vol: .06 }); [523, 784, 1047].forEach((f, i) => tone(f, .7, { vol: .09, at: .5 + i * .1 })); },
    cast: f => ({ brood: () => { noise(.3, 2600, .3, 2); tone(700, .25, { to: 180, type: 'sawtooth', vol: .06 }); }, on: () => [880, 1109, 1319].forEach((h, i) => tone(h, .18, { vol: .09, at: i * .04 })), dawn: () => [659, 494, 988].forEach((h, i) => tone(h, .1, { type: 'square', vol: .05, at: i * .08 })) })[f](),
    shock: () => { tone(90, .6, { to: 1400, type: 'sawtooth', vol: .09, wob: 300, rate: 50 }); noise(.5, 3500, .35, 1, .05, 900); }, shield: () => [330, 495, 660].forEach((f, i) => tone(f, .5, { type: 'triangle', vol: .1, at: i * .05 })),
    flash: () => { noise(.16, 1200, .35, 2, 0, 6000); tone(420, .16, { to: 1700, type: 'square', vol: .05 }); }, laser: () => { tone(2600, .5, { to: 700, type: 'sawtooth', vol: .07, wob: 40, rate: 80 }); tone(70, .5, { to: 45, vol: .22 }); noise(.45, 6500, .16, 3); }, burrow: () => { noise(.7, 160, .8, .7, 0, 420); tone(48, .7, { to: 90, vol: .32, wob: 12, rate: 18 }); },
    wall: () => { tone(60, .6, { to: 34, vol: .4 }); noise(.4, 300, .6, .8); }, storm: () => { noise(.7, 5200, .4, .8, 0, 400); tone(1700, .5, { to: 120, type: 'sawtooth', vol: .08, wob: 500, rate: 45 }); },
    dig: () => tone(1150 + Math.random() * 300, .06, { type: 'triangle', vol: .035 }),
    boom: () => { noise(1, 200, .9, .6, 0, 60); tone(90, .8, { to: 26, vol: .4 }); for (let i = 0; i < 5; i++) noise(.06, 1200 + Math.random() * 2500, .2, 2, .1 + Math.random() * .5); },
    spot: () => { tone(988, .12, { vol: .1 }); tone(1319, .3, { vol: .1, at: .11 }); },
    place: () => { noise(.12, 300, .4); tone(180, .12, { vol: .2 }); }, done: () => [392, 494, 659].forEach((f, i) => tone(f, .3, { type: 'triangle', vol: .13, at: i * .09 })),
    fail: () => { tone(190, .1, { type: 'square', vol: .06 }); tone(150, .14, { type: 'square', vol: .06, at: .1 }); }, alert: () => [740, 554, 740].forEach((f, i) => tone(f, .16, { type: 'triangle', vol: .14, at: i * .15 })),
    win: () => [262, 330, 392, 523, 659].forEach((f, i) => tone(f, .8, { type: 'triangle', vol: .16, at: i * .14 })), lose: () => [330, 294, 247, 196].forEach((f, i) => tone(f, .9, { type: 'triangle', vol: .16, at: i * .24 })),
  };
  // x: 화면의 왼쪽 -1, 오른쪽 1. 같은 종류가 겹치면 하나만 낸다
  function play(name, arg, gap = .05, x = 0) {
    const id = name + (Array.isArray(arg) ? arg[1] : ''); if (!ac || muted || ac.currentTime - (last[id] ?? -9) < gap) return; last[id] = ac.currentTime;
    const p = ac.createStereoPanner(), v = ac.createGain(); p.pan.value = Math.max(-1, Math.min(1, x)) * .7; v.gain.value = LOUD[name] || 1; v.connect(p); p.connect(out); p.connect(room); dst = v;
    try { fx[name](arg); } finally { dst = out; }
  }
  // 종족별 음계 위를 무작위로 걷는 느린 곡
  // ── 배경음악: game/music의 곡을 서로 겹쳐 가며 바꾼다. 숫자는 말과 무기 소리를 가리지 않게 맞춘 크기 ──
  const DIR = new URL('music/', document.currentScript?.src || location.href), TUNE = { title: ['1', .3], brood: ['2', .16], on: ['3', .2], dawn: ['4', .23], war: ['5', .3] }, songs = {};
  let want = null;
  function music(k) {
    if (k === want) return;
    want = k; if (k && !songs[k]) { songs[k] = new Audio(DIR + TUNE[k][0] + '.m4a'); songs[k].loop = true; songs[k].volume = 0; }
    if (k === 'war' && songs.war.paused) songs.war.currentTime = 0; // 결전은 처음부터, 종족 곡은 멈춘 곳부터
    timer ||= setInterval(() => {
      for (const [n, a] of Object.entries(songs)) {
        const goal = n === want && !muted && !document.hidden ? TUNE[n][1] : 0;
        if (goal && a.paused) a.play().catch(() => {}); // 브라우저는 첫 클릭 전까지 막는다. 될 때까지 다시 시도한다
        a.volume = goal > a.volume ? Math.min(goal, a.volume + .008) : Math.max(goal, a.volume - .008);
        if (!goal && !a.volume && !a.paused) a.pause();
      }
    }, 60);
  }
  return { init, play, say, music, HIT, toggle() { muted = !muted; if (out) out.gain.value = muted ? 0 : .5; return muted; } };
})();
