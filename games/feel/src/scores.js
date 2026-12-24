/* 새 떨림의 악보 — 물건의 결을 그대로 적는다. H 부딪침 · G 알갱이 · U 울림(../../kit/grain.js 가 푼다). 때(ms)는 게임 소리의 박과 같다.
   짤 때 지킨 것:
     ① 물건마다 결이 다르다. 종이는 사락(잔 알갱이가 왼손에서 오른손으로), 엽전은 튀며 잦아드는 네 번, 서랍은 긁히다 턱, 도장은 쾅 뒤에 책상이 울린다.
     ② 틀린 것만 「딱」이 없다. 둔하고 낮은 것만 남아 화면을 안 봐도 가려진다.
     ③ 뜻을 싣는다. 補는 천천히 밀어 넣고 재빨리 빼고, 瀉는 재빨리 넣고 천천히 뺀다(靈樞 九針十二原 徐而疾則實 疾而徐則虛). 緊脈은 왼손과 오른손을 번갈아 튕긴다(左右彈人手). */
const H = GR.hit, G_ = GR.grains, U = GR.hum;
const WAVE = [[0, 0], [.14, 1], [.36, .5], [.44, .58], [1, 0]];            // 맥 한 번: 빨리 오르고, 한 번 걸렸다가, 천천히 내린다
const THUMP = [[0, 0], [.2, 1], [1, 0]];                                     // 뭉툭한 한 번
const coinAt = (t, a, pan = 0) => [H(t, a, { d: 3, lo: 0, snap: .8, pan }), H(t + 62, a * .62, { d: 3, lo: 0, pan }), H(t + 110, a * .38, { d: 2.5, lo: 0, pan }), H(t + 144, a * .22, { d: 2, lo: 0, pan })];
const gongAt = (t, a, len) => [H(t, a, { d: 40, lo: .7, snap: .4 }), U(t + 8, len, { a: a * .62, lo: .75, env: 'down', beat: 3.2, depth: .75 })];
const BU = [U(0, 330, { a: .62, lo: [0, .6], env: 'up' })], XI = [H(0, .58, { d: 7, lo: .3, snap: .6 }), U(14, 440, { a: .5, lo: [.5, 0], env: [[0, 1], [.55, .8], [1, 0]] })];
const FLOW = [G_(0, 800, { n: 34, a: .4, d: 9, lo: .35, wild: .8, jit: 1, env: [[0, 0], [.15, 1], [.7, .8], [1, 0]], pan: 'wander' }), U(0, 810, { a: .24, lo: .3, env: 'bell', beat: 5, depth: .6, rough: .3 })];
const BENT = [H(0, .72, { d: 18, lo: .92 }), U(90, 480, { a: .7, lo: .3, env: 'down', beat: 6.3, depth: 1 })];

const NEW = {
  // ---------- 여러 게임이 함께 쓰는 것 ----------
  kit: {
    tap: [H(0, .26, { d: 5, lo: .05 })],
    press: [H(0, .5, { d: 9, lo: .45, snap: .6 })],
    bell: [H(0, .46, { d: 4, lo: 0, snap: .6, pan: -.6 }), H(90, .4, { d: 4, lo: 0, snap: .5, pan: .6 }), U(96, 280, { a: .28, lo: 0, env: 'down', beat: 12, depth: 1, pan: .4 })],
    page: [U(0, 110, { a: .16, lo: 0, env: 'up', rough: .8, pan: [-.8, 0] }), U(110, 120, { a: .26, lo: .1, env: 'bell', rough: .8, pan: [0, .8] })],
    brush: [U(0, 170, { a: .34, lo: .15, env: 'bell', rough: .8, pan: [-.8, .2] }), U(190, 240, { a: .42, lo: .3, env: 'bell', rough: .8, pan: [.2, .8] })],
    slide: [H(0, .3, { d: 6, lo: .3 }), H(50, .3, { d: 6, lo: .3 }), H(100, .3, { d: 6, lo: .3 }), H(148, .8, { d: 13, lo: .62, snap: .6 })],
    deny: [H(0, .55, { d: 26, lo: 1 }), H(90, .42, { d: 26, lo: 1 })],
    stamp: [H(0, 1, { d: 22, lo: .7, snap: 1 }), U(20, 190, { a: .4, lo: .92, env: 'down' }), H(256, .32, { d: 4, lo: 0, snap: .4 })],
    stampBad: [H(0, 1, { d: 24, lo: 1 }), U(170, 430, { a: .62, lo: 1, env: 'bell' })],
    wrong: [H(0, .95, { d: 22, lo: 1 }), H(136, .82, { d: 22, lo: 1 }), U(250, 380, { a: .6, lo: 1, env: 'down', beat: 8, depth: 1 })],
    coin: coinAt(0, .5),
    tick: [H(0, .15, { d: 3, lo: 0 })],
    rim: [H(0, .2, { d: 4, lo: .2, snap: .8 }), H(78, .44, { d: 5, lo: .4, snap: 1 })],
    drum: [H(0, .86, { d: 36, lo: .95 }), U(14, 400, { a: .48, lo: .96, env: 'down' })],
    gong: gongAt(0, 1, 1900),
    good: [H(0, .42, { d: 7, lo: .3, snap: .5 }), H(70, .5, { d: 7, lo: .15, snap: .6 }), H(140, .64, { d: 11, lo: .05, snap: .8 }), U(146, 190, { a: .24, lo: 0, env: 'down', beat: 18 })],
    fan: [G_(0, 104, { n: 9, a: .46, d: 3, lo: .02, wild: .15, jit: .1, pace: .75, env: 'up', pan: [-.7, .7] }), H(112, .66, { d: 8, lo: .08, snap: .9, pan: .6 })],
    forge: [G_(0, 350, { n: 22, a: .5, d: 4, lo: .1, wild: .9, jit: 1, pace: .7, env: 'up', pan: 'wander' }), U(0, 350, { a: .34, lo: .6, env: 'up', rough: .8 }), H(360, .9, { d: 10, lo: .3, snap: 1 }), U(366, 420, { a: .38, lo: .2, env: 'down', beat: 9, depth: .7 })],
    fizz: [U(0, 165, { a: .4, lo: .1, env: 'down', rough: 1 }), G_(10, 140, { n: 8, a: .28, d: 3, lo: .05, wild: .8, pace: 1.8, env: 'down' }), H(168, .62, { d: 28, lo: 1 })],
    snap: [H(0, 1, { d: 5, lo: 0, snap: 1 }), H(66, .56, { d: 5, lo: .1, snap: .6 }), U(110, 320, { a: .66, lo: [.2, .9], env: 'down', beat: 9, depth: 1 })],
    brake: [H(0, .84, { d: 17, lo: .85, snap: .3 }), G_(56, 270, { n: 5, a: .62, d: 9, lo: .5, wild: 0, jit: 0, pace: 1.5, env: 'down' })],
    lose: [H(0, .68, { d: 60, lo: 1 }), H(270, .46, { d: 74, lo: 1 }), H(590, .3, { d: 100, lo: 1 })],
  },
  // ---------- 문과 문지기 ----------
  munjigi: {
    clash: [H(0, .8, { d: 6, lo: .15, snap: 1, pan: -.6 }), H(14, .6, { d: 6, lo: .1, snap: 1, pan: .6 }), U(20, 430, { a: .46, lo: .04, env: 'down', beat: 11, depth: .9 })],
    heart: [U(0, 120, { a: .46, lo: 1, env: THUMP }), U(230, 84, { a: .3, lo: .85, env: THUMP })],
    calm: [0, 760, 1520].map(t => U(t, 400, { a: .56, lo: .8, env: [[0, 0], [.32, 1], [1, 0]] })),
    race: [0, 340, 680, 1020, 1360, 1700].flatMap(t => [H(t, .66, { d: 18, lo: .5, snap: .2 }), H(t + 94, .24, { d: 13, lo: .6 })]),
    unmask: [G_(0, 122, { n: 8, a: .36, d: 3, lo: .05, wild: .5, pace: .8, env: 'up', pan: [-.8, .4] }), H(130, .8, { d: 16, lo: .4, snap: .7 }), U(140, 150, { a: .3, lo: .2, env: 'down' })],
    pin: [H(0, .62, { d: 6, lo: .55, snap: 1 }), H(40, .2, { d: 3, lo: 0 })],
    unlock: [H(8, .56, { d: 7, lo: .35, snap: .8, pan: -.5 }), H(78, .95, { d: 20, lo: .85, snap: .6, pan: .4 }), H(188, .34, { d: 9, lo: .7 })],
    door: [H(0, .56, { d: 24, lo: .85 }), G_(110, 720, { n: 27, a: .42, d: 6, lo: [.7, .32], wild: .3, jit: .4, pace: .85, env: 'bell' }), U(100, 780, { a: .26, lo: .95, env: 'bell' })],
    slam: [H(0, 1, { d: 30, lo: .95, snap: .5 }), ...[140, 226, 304, 374, 438].map((t, i) => H(t, .62 - i * .11, { d: 7, lo: .25, snap: .3, pan: i % 2 ? .6 : -.6 }))],
    foot: [H(0, .4, { d: 18, lo: .9, pan: -.7 }), H(64, .2, { d: 9, lo: .6, pan: -.7 }), H(300, .4, { d: 18, lo: .9, pan: .7 }), H(364, .2, { d: 9, lo: .6, pan: .7 })],
  },
  // ---------- 사암진법 ----------
  jinbeop: {
    bu: BU, xi: XI, bent: BENT,
    form: [H(0, .95, { d: 20, lo: .75, snap: .8 }), H(74, .4, { d: 6, lo: .3, snap: .5, pan: -.8 }), H(120, .46, { d: 6, lo: .2, snap: .5, pan: -.3 }), H(166, .52, { d: 6, lo: .1, snap: .5, pan: .3 }), H(212, .58, { d: 6, lo: 0, snap: .6, pan: .8 }), U(218, 320, { a: .4, lo: .4, env: 'bell', beat: 6, depth: .5 })],
    push: [U(0, 150, { a: .6, lo: .75, env: 'up', rough: .4 }), H(152, .3, { d: 8, lo: .8 })],
    bump: [H(0, .9, { d: 18, lo: .7, snap: .7, pan: -.8 }), H(170, .95, { d: 24, lo: .9, pan: .7 })],
    heoHit: [U(0, 380, { a: .38, lo: .05, env: 'bell', rough: .6, pan: [-1, 1] })],
    silHit: [H(0, .95, { d: 30, lo: 1 }), G_(170, 380, { n: 5, a: .5, d: 8, lo: .1, wild: .2, jit: .2, pace: 1.2, env: 'down', pan: 'wander' })],
    dark: [H(0, .9, { d: 56, lo: 1 }), H(200, .56, { d: 48, lo: 1 }), H(440, .34, { d: 48, lo: 1 }), H(760, .2, { d: 50, lo: 1 })],
    gauge: [H(0, .2, { d: 6, lo: .5 }), H(66, .32, { d: 6, lo: .42 }), H(132, .46, { d: 8, lo: .34, snap: .4 })],
    dawn: [...gongAt(0, .95, 400), ...gongAt(420, .85, 400), ...gongAt(840, .95, 1500)],
  },
  // ---------- 구리 사람 ----------
  guri: {
    bu: BU, xi: XI, bent: BENT, flow: FLOW,
    valve: [H(0, .26, { d: 5, lo: .6, snap: .3 }), H(64, .3, { d: 5, lo: .55, snap: .3 }), H(128, .42, { d: 6, lo: .5, snap: .7 })],
    dry: [H(0, .85, { d: 12, lo: .8, snap: .5 }), H(150, .55, { d: 12, lo: .75 }), H(292, .33, { d: 14, lo: .7 }), H(426, .18, { d: 14, lo: .65 })],
    scratch: [U(0, 110, { a: .42, lo: .2, env: 'up', rough: 1, pan: [-.6, .6] }), U(140, 120, { a: .5, lo: .2, env: 'up', rough: 1, pan: [-.6, .6] })],
    jets: [H(0, .9, { d: 24, lo: .9 }), ...[-1, -.35, .35, 1].map((pan, i) => G_(70 + i * 120, 230, { n: 10, a: .5, d: 7, lo: .25, wild: .6, jit: 1, env: 'down', pan })), G_(480, 940, { n: 34, a: .36, d: 9, lo: .35, wild: .8, jit: 1, env: 'down', pan: 'wander' }), U(60, 1360, { a: .34, lo: .45, env: [[0, 0], [.2, 1], [1, 0]], beat: 5, depth: .5, rough: .3 })],
    nope: [H(0, 1, { d: 40, lo: 1 }), H(260, .7, { d: 60, lo: 1 })],
  },
  // ---------- 열두 물길 ----------
  mulgil: {
    bu: BU, xi: XI, flow: FLOW,
    lift: [U(0, 84, { a: .22, lo: .05, env: 'up', rough: .8 }), H(86, .3, { d: 3, lo: 0 })],
    set: [H(0, .24, { d: 4, lo: .05, snap: .6 }), H(74, .48, { d: 9, lo: .6, snap: .5 })],
    spread: [-.9, -.3, .3, .9].map((pan, i) => H(i * 54, .32 + i * .05, { d: 5, lo: .2, snap: .5, pan })),
    sea: [G_(0, 620, { n: 24, a: .4, d: 8, lo: [.2, .5], wild: .8, jit: 1, env: 'bell', pan: 'wander' }), U(0, 1560, { a: .74, lo: [.2, .95], env: [[0, 0], [.4, .8], [.55, 1], [1, 0]], beat: 2.4, depth: .75, rough: .3 })],
    dam: [H(0, .92, { d: 26, lo: .95 }), G_(50, 460, { n: 15, a: .55, d: 10, lo: [.85, .3], wild: .9, jit: .8, pace: 1.7, env: 'down', pan: 'wander' })],
    gate: [U(0, 170, { a: .5, lo: [.1, .6], env: 'up' }), U(190, 170, { a: .46, lo: [.6, .1], env: 'down' }), H(380, .8, { d: 18, lo: .8, snap: .4 }), U(390, 460, { a: .62, lo: .8, env: [[0, 0], [.18, 1], [1, 0]], rough: .45 }), G_(420, 420, { n: 16, a: .3, d: 8, lo: .3, wild: .8, jit: 1, env: 'down', pan: 'wander' })],
    take: [G_(0, 60, { n: 3, a: .22, d: 4, lo: .35, wild: .2 }), H(118, .3, { d: 6, lo: .3, snap: .5 })],
  },
  // ---------- 살아 있는 활자 ----------
  hwalja: {
    step: [U(0, 60, { a: .15, lo: .5, env: 'bell' })],
    push: [U(0, 42, { a: .3, lo: .4, env: 'up', rough: .8 }), H(45, .5, { d: 7, lo: .2, snap: .8 })],
    heavy: [G_(0, 118, { n: 6, a: .5, d: 11, lo: .9, wild: .3, jit: .3, env: 'up' }), H(128, .74, { d: 26, lo: 1 })],
    pulse: [U(0, 92, { a: .7, lo: .85, env: THUMP }), U(100, 74, { a: .38, lo: .7, env: THUMP })],
    ripple: [H(0, .28, { d: 7, lo: .25 }), U(14, 190, { a: .24, lo: .3, env: 'down', beat: 16, depth: 1 })],
    gulp: [U(0, 190, { a: .95, lo: [.25, 1], env: [[0, .1], [.55, 1], [1, 0]] }), U(200, 170, { a: .56, lo: [.6, 1], env: [[0, 0], [.4, 1], [1, 0]] })],
    leak: [H(0, .54, { d: 12, lo: .6, snap: .3 }), H(110, .38, { d: 12, lo: .6, snap: .2 }), H(260, .24, { d: 12, lo: .6 }), H(450, .13, { d: 12, lo: .6 })],
    boil: [G_(0, 230, { n: 11, a: .42, d: 9, lo: .4, wild: .9, jit: 1, pace: .8, env: 'up', pan: 'wander' })],
    back: [U(0, 170, { a: .3, lo: [.45, 0], env: 'up', rough: .5, pan: [.8, -.8] })],
    bump: [H(0, .34, { d: 15, lo: .9 })],
    hop: [H(0, .3, { d: 6, lo: .1 }), H(190, .56, { d: 18, lo: .85 }), U(210, 260, { a: .3, lo: .7, env: 'down', beat: 7, depth: 1 })],
    dim: [U(0, 150, { a: .4, lo: .9, env: [[0, 1], [1, 0]] })],
    odd: [H(0, .42, { d: 9, lo: .55, snap: .3, pan: -.8 }), H(108, .36, { d: 9, lo: .55, snap: .3, pan: .8 })],
    dark: [U(0, 900, { a: .7, lo: [.75, 1], env: [[0, 1], [.2, .85], [1, 0]] })],
    fall: [H(0, .6, { d: 20, lo: .5 }), ...[0, 1, 2, 3].map(i => U(120 + i * 170, 130, { a: .56 - i * .12, lo: .6 + i * .12, env: THUMP }))],
    print: [H(0, .82, { d: 18, lo: .8, snap: .6 }), ...[0, 1, 2, 3].map(i => U(120 + i * 90, 86, { a: .36, lo: .25, env: 'bell', rough: .9, pan: i % 2 ? [.7, -.7] : [-.7, .7] })), G_(540, 160, { n: 10, a: .4, d: 3, lo: .05, wild: .4, pace: .7, env: 'up' }), H(704, .34, { d: 4, lo: 0, snap: .6 })],
  },
  // ---------- 약령시 화투 ----------
  hwatu: {
    pick: [H(0, .32, { d: 3, lo: 0, snap: .3 }), U(6, 46, { a: .14, lo: 0, env: 'down', rough: 1 })],
    slap: [H(0, .95, { d: 11, lo: .5, snap: 1 })],
    take: [H(0, 1, { d: 12, lo: .5, snap: 1 }), U(185, 270, { a: .62, lo: .05, env: 'bell', rough: .8, pan: [.8, -.8] })],
    big: [H(0, 1, { d: 16, lo: .6, snap: 1 }), H(100, .8, { d: 12, lo: .5, snap: 1 }), U(236, 124, { a: .42, lo: .1, env: 'bell', rough: 1, pan: [.8, -.8] }), ...coinAt(360, .6, -.4), ...coinAt(440, .54, .1), ...coinAt(520, .5, .5)],
    missed: [H(0, .8, { d: 10, lo: .5, snap: .9 }), U(170, 330, { a: .56, lo: 1, env: 'bell' })],
    wrong: [H(0, .6, { d: 20, lo: 1 }), U(50, 210, { a: .46, lo: [.9, .5], env: 'down', rough: .9, pan: [0, -1] })],
    bad: [H(0, 1, { d: 30, lo: .95, snap: .3 }), U(150, 520, { a: .72, lo: .95, env: 'bell', beat: 9, depth: 1 })],
    flip: [U(0, 112, { a: .18, lo: 0, env: 'up', rough: 1 }), H(120, .48, { d: 7, lo: .3, snap: .7 })],
    ask: [U(0, 120, { a: .66, lo: .95, env: THUMP }), U(230, 110, { a: .5, lo: .95, env: THUMP })],
    go: [H(0, 1, { d: 22, lo: .7, snap: 1 }), ...coinAt(130, .66)],
    oppGo: [H(0, .52, { d: 5, lo: .15, snap: .8 }), H(120, .52, { d: 5, lo: .15, snap: .8 }), H(240, .72, { d: 34, lo: .9 })],
    win: [G_(0, 390, { n: 19, a: .6, d: 3, lo: 0, wild: .7, jit: 1, pace: .8, snap: .6, pan: 'wander' }), H(400, .85, { d: 28, lo: .85 }), ...coinAt(470, .3, .4)],
    lose: [U(0, 170, { a: .7, lo: .85, env: THUMP }), U(230, 200, { a: .5, lo: .92, env: THUMP }), U(490, 300, { a: .34, lo: 1, env: THUMP })],
    deal: [0, 210, 420].map(t => G_(t, 112, { n: 14, a: .36, d: 2.5, lo: 0, wild: .25, jit: .2, env: 'bell', pan: [-.5, .5] })).concat([660, 735, 810, 885].map((t, i) => H(t, .42 + i * .04, { d: 5, lo: .15, snap: .6, pan: i % 2 ? .7 : -.7 }))),
    opp: [H(0, .26, { d: 7, lo: .4 })],
    oppTake: [H(0, .36, { d: 12, lo: .55 }), U(60, 90, { a: .16, lo: .1, env: 'bell', rough: 1, pan: [-.6, .8] })],
  },
};

// ---------- 五行 · 六氣 ----------
// h 글자 · k 독음 · q 원문 · qk 원문의 독음 · say 손에 오는 느낌 · snd 소리
const OHENG = [
  { id: 'mok', h: '木', k: '목', q: '木曰曲直', qk: '목왈곡직', say: '굽었다 곧게 밀고 올라와 톡 튼다', dur: 900, score: [U(0, 720, { a: .7, lo: [.75, .1], env: 'up', beat: 5.5, depth: .55 }), H(736, .6, { d: 6, lo: .05, snap: .8 }), H(800, .24, { d: 4, lo: 0 })], snd: [['creak', { g: .3 }], ['pop', { f: 330, g: .3, at: .735 }]] },
  { id: 'hwa', h: '火', k: '화', q: '火曰炎上', qk: '화왈염상', say: '타닥타닥 튀며 치솟는다', dur: 1100, score: [G_(0, 1050, { n: 27, a: .66, d: 3.5, lo: .02, wild: 1, jit: 1, snap: .5, env: [[0, .3], [.55, 1], [1, 0]], pan: 'wander' }), U(0, 1050, { a: .2, lo: .35, env: 'bell', beat: 9, depth: .8, rough: .6 })], tone: 'crackle', snd: [['roar', { g: .16, dur: 1.05 }]] },
  { id: 'to', h: '土', k: '토', q: '土爰稼穡', qk: '토원가색', say: '툭 내려앉고 흙이 스르르 덮인다', dur: 900, score: [H(0, .95, { d: 62, lo: 1 }), G_(130, 640, { n: 13, a: .26, d: 9, lo: .62, wild: .5, jit: .8, pace: 1.3, env: 'down' })], tone: 'soil', snd: [['drum', { f: 62, g: .5, dur: .3 }]] },
  { id: 'geum', h: '金', k: '금', q: '金曰從革', qk: '금왈종혁', say: '쨍 부딪치고 맥놀이로 오래 운다', dur: 1400, score: [H(0, 1, { d: 7, lo: .1, snap: 1 }), U(8, 1350, { a: .56, lo: .1, env: 'down', beat: 7, depth: .85 })], snd: [['steel', { g: .3 }]] },
  { id: 'su', h: '水', k: '수', q: '水曰潤下', qk: '수왈윤하', say: '똑 똑 떨어지다 이어져 아래로 흐른다', dur: 1500, score: [...[0, 250, 440, 580, 680, 755].map((t, i) => H(t, .5 - i * .02, { d: 11, lo: .3 + i * .03, pan: i % 2 ? .4 : -.4 })), U(780, 720, { a: .52, lo: [.35, .95], env: [[0, 0], [.25, 1], [1, 0]], beat: 4, depth: .7 })], snd: [[0, 900], [.25, 860], [.44, 800], [.58, 740], [.68, 690], [.755, 640]].map(([at, f]) => ['drip', { at, f, g: .3 }]).concat([['pour', { g: .24, dur: .75, seed: 12, at: .78 }]]) },
];
const YUKGI = [
  { id: 'gweol', h: '厥陰', k: '궐음', w: '風', wk: '풍', q: '厥陰之上 風氣主之', qk: '궐음지상 풍기주지', say: '바람이 한쪽 손에서 다른 손으로 훅 훅 지나간다', dur: 1500, score: [U(0, 620, { a: .56, lo: .2, env: 'bell', rough: .75, pan: [-1, 1] }), U(560, 860, { a: .82, lo: [.5, .1], env: 'bell', rough: .75, pan: [-1, 1] })], snd: [['whoosh', { g: .3, dur: .6 }], ['whoosh', { g: .44, dur: .85, at: .56, up: true }]] },
  { id: 'soeum', h: '少陰', k: '소음', w: '熱', wk: '열', q: '少陰之上 熱氣主之', qk: '소음지상 열기주지', say: '숯불처럼 소리 없이 달아올랐다 식는다', dur: 1700, score: [U(0, 860, { a: .5, lo: .5, env: 'bell' }), U(800, 900, { a: .7, lo: .5, env: 'bell' })], snd: [['glow', { g: .3 }]] },
  { id: 'taeeum', h: '太陰', k: '태음', w: '濕', wk: '습', q: '太陰之上 濕氣主之', qk: '태음지상 습기주지', say: '우산에 후두둑 비가 듣는다', dur: 1500, score: [G_(0, 1450, { n: 36, a: .5, d: 7, lo: .35, wild: 1, jit: 1, env: [[0, .5], [.4, 1], [.8, .8], [1, .1]], pan: 'wander' })], tone: 'patter', snd: [['roar', { g: .07, dur: 1.5, f: 900 }]] },
  { id: 'soyang', h: '少陽', k: '소양', w: '相火', wk: '상화', q: '少陽之上 相火主之', qk: '소양지상 상화주지', say: '우르르 굴러와 번쩍, 불똥이 튄다', dur: 1300, score: [U(0, 420, { a: .5, lo: .95, env: 'up', rough: .8, beat: 8, depth: .6 }), H(430, 1, { d: 14, lo: .35, snap: 1 }), G_(460, 760, { n: 15, a: .6, d: 3, lo: 0, wild: 1, jit: 1, pace: 1.9, snap: .5, env: 'down', pan: 'wander' })], snd: [['rumble', { g: .5 }], ['snap', { g: .4, at: .43 }]], tone: 'crackle' },
  { id: 'yangmyeong', h: '陽明', k: '양명', w: '燥', wk: '조', q: '陽明之上 燥氣主之', qk: '양명지상 조기주지', say: '마른 잎이 바삭바삭 부서진다', dur: 1300, score: [0, 420, 840].flatMap((t, i) => [G_(t, 250, { n: 17, a: .36 + i * .05, d: 1.8, lo: 0, wild: .7, jit: 1, env: 'bell', pan: i % 2 ? [.6, -.2] : [-.6, .2] })]), tone: 'leaves', snd: [] },
  { id: 'taeyang', h: '太陽', k: '태양', w: '寒', wk: '한', q: '太陽之上 寒氣主之', qk: '태양지상 한기주지', say: '덜덜 떨리다 얼음이 쩍 갈라진다', dur: 1500, score: [U(0, 860, { a: .56, lo: .55, env: [[0, .2], [.7, 1], [1, .7]], beat: 12, depth: 1 }), H(900, 1, { d: 6, lo: .1, snap: 1, pan: -.4 }), H(960, .62, { d: 5, lo: .05, snap: 1, pan: .5 }), G_(980, 330, { n: 6, a: .4, d: 3, lo: 0, wild: .6, pace: 1.8, snap: .6, env: 'down', pan: [.2, 1] })], snd: [['shiver', { g: .3 }], ['ice', { g: .4, at: .9 }]] },
];

// ---------- 脈 ----------
// 한 박의 결. 빠르기 · 쉼은 二十八脈 게임의 값을 그대로 쓴다. q 옛 비유(대부분 瀕湖脈學이 모은 것) · qk 독음 · say 손에 오는 느낌
const MAEK = {
  浮: { q: '如水漂木', qk: '여수표목', say: '물에 뜬 나무가 손끝에 먼저 닿는다', b: [U(0, 170, { a: .64, lo: .06, env: WAVE }), U(210, 110, { a: .2, lo: .04, env: 'bell' })] },
  洪: { q: '來盛去衰', qk: '내성거쇠', say: '크게 밀려오고 힘없이 물러난다', b: [U(0, 430, { a: 1, lo: [.45, .95], env: [[0, 0], [.2, 1], [.42, .42], [1, 0]], rough: .12 })] },
  濡: { q: '如帛在水中', qk: '여백재수중', say: '물에 잠긴 비단처럼 가볍고 물렁하다', b: [U(0, 130, { a: .34, lo: .12, env: 'bell' })] },
  散: { q: '如楊花散漫之象', qk: '여양화산만지상', say: '버들솜이 흩어져 뿌리가 없다', b: [G_(0, 300, { n: 12, a: .42, d: 3.5, lo: .08, wild: 1, jit: 1, pace: 1.3, env: 'down', pan: 'wander' })] },
  芤: { q: '中空外實', qk: '중공외실', say: '파 줄기처럼 양쪽 테두리만 닿고 속이 비었다', b: [U(0, 56, { a: .6, lo: .15, env: THUMP, pan: -.8 }), U(190, 56, { a: .6, lo: .15, env: THUMP, pan: .8 })] },
  革: { q: '如按鼓皮', qk: '여안고피', say: '팽팽한 북가죽, 겉은 딱딱하고 속은 비었다', b: [H(0, .9, { d: 9, lo: .35, snap: 1, pan: -.4 }), U(10, 150, { a: .4, lo: .5, env: 'down', beat: 20, depth: .5 }), H(180, .62, { d: 8, lo: .35, snap: .9, pan: .5 })] },
  沈: { q: '如石投水', qk: '여석투수', say: '물에 던진 돌, 밑바닥까지 눌러야 닿는다', b: [U(0, 200, { a: .78, lo: 1, env: WAVE })] },
  伏: { q: '脈行筋下', qk: '맥행근하', say: '힘줄 밑에 숨어 멀리서 웅 하고 만다', b: [U(0, 300, { a: .46, lo: 1, env: 'bell' })] },
  弱: { q: '極軟而沈細', qk: '극연이침세', say: '깊은 데서 가늘고 무르다', b: [U(0, 110, { a: .3, lo: .9, env: 'bell' })] },
  牢: { q: '實大而長', qk: '실대이장', say: '깊이 박힌 말뚝, 크고 길고 꿈쩍도 않는다', b: [H(0, .7, { d: 14, lo: .9, snap: .3 }), U(6, 340, { a: .95, lo: .95, env: [[0, 0], [.08, 1], [.85, .9], [1, 0]] })] },
  遲: { q: '一息三至', qk: '일식삼지', say: '숨 한 번에 세 번, 한참 뒤에 온다', b: [U(0, 210, { a: .62, lo: .5, env: WAVE })] },
  緩: { q: '如微風輕颭柳梢', qk: '여미풍경점유초', say: '버들가지처럼 느긋하고 고르다', b: [U(0, 340, { a: .5, lo: .45, env: 'bell' })] },
  澀: { q: '如輕刀刮竹', qk: '여경도괄죽', say: '작은 칼로 대를 긁듯 걸리고 걸린다', b: [G_(0, 400, { n: 9, a: .62, d: 6, lo: .3, wild: .8, jit: .7, env: 'flat' })] },
  結: { q: '往來緩 時一止復來', qk: '왕래완 시일지부래', say: '느리게 오다 불쑥 한 번 멎는다', b: [U(0, 210, { a: .62, lo: .5, env: WAVE })] },
  數: { q: '一息六至', qk: '일식육지', say: '숨 한 번에 여섯 번, 바삐 온다', b: [U(0, 150, { a: .66, lo: .45, env: WAVE })] },
  疾: { q: '脈流薄疾', qk: '맥류박질', say: '숨 돌릴 틈 없이 몰아친다', b: [U(0, 120, { a: .72, lo: .4, env: WAVE })] },
  促: { q: '如蹶之趣', qk: '여궐지추', say: '달리다 발이 걸려 한 번 멎는다', b: [H(0, .5, { d: 9, lo: .3, snap: .5 }), U(6, 130, { a: .6, lo: .45, env: WAVE })] },
  動: { q: '厥厥動搖', qk: '궐궐동요', say: '콩 한 알이 한자리에서 톡톡 튄다', b: [H(0, .85, { d: 8, lo: .45, snap: .6 }), H(62, .5, { d: 7, lo: .35, snap: .4 }), H(116, .72, { d: 8, lo: .45, snap: .5 }), H(172, .36, { d: 7, lo: .35, snap: .3 })] },
  虛: { q: '豁豁然空', qk: '활활연공', say: '크게 오지만 누르면 푹 꺼진다', b: [U(0, 260, { a: .36, lo: [.2, .5], env: [[0, 0], [.5, 1], [.62, .3], [1, 0]] })] },
  細: { q: '若絲線之應指', qk: '약사선지응지', say: '실 한 올이 가늘지만 또렷하게 지나간다', b: [U(0, 240, { a: .34, lo: 0, env: 'flat', f: 270 })] },
  微: { q: '若有若無', qk: '약유약무', say: '있는 듯 없는 듯 끊어질 듯하다', b: [U(0, 220, { a: .2, lo: .05, env: 'bell', beat: 14, depth: 1 })] },
  代: { q: '動而中止 不能自還', qk: '동이중지 불능자환', say: '세 번 뛰고 길게 쉰다. 쉬는 데가 일정하다', b: [U(0, 200, { a: .62, lo: .55, env: WAVE })] },
  短: { q: '不及本位', qk: '불급본위', say: '가운데만 톡 닿고 양끝에 못 미친다', b: [H(0, .62, { d: 13, lo: .5 })] },
  實: { q: '浮沈皆得', qk: '부침개득', say: '얕게도 깊게도 꽉 차서 받친다', b: [U(0, 290, { a: 1, lo: .5, env: [[0, 0], [.07, 1], [.8, .85], [1, 0]] })] },
  滑: { q: '替替然如珠之應指', qk: '체체연여주지응지', say: '구슬이 또르르 구르며 손가락에 닿는다', b: [G_(0, 270, { n: 12, a: .56, d: 8, lo: [.15, .7], wild: 0, jit: 0, pace: .8, env: 'bell', pan: [-1, 1] })] },
  弦: { q: '如按琴瑟弦', qk: '여안금슬현', say: '거문고 줄처럼 곧고 팽팽하게 이어진다', b: [H(0, .55, { d: 4, lo: 0, snap: .9 }), U(4, 330, { a: .62, lo: .05, env: [[0, 1], [.85, .8], [1, 0]], f: 230 })] },
  緊: { q: '左右彈人手', qk: '좌우탄인수', say: '꼰 밧줄이 왼손 오른손을 번갈아 튕긴다', b: [0, 42, 84, 126, 168, 210].map((t, i) => H(t, .74 - i * .05, { d: 11, lo: .5, snap: .5, pan: i % 2 ? 1 : -1 })) },
  長: { q: '如循長竿末梢', qk: '여순장간말초', say: '긴 장대를 훑듯 한쪽 끝에서 다른 끝까지 간다', b: [U(0, 560, { a: .62, lo: .5, env: 'flat', pan: [-1, 1] })] },
};

// ---------- 사건의 이름과 소리 ----------
const N = i => JU.note(i);
const EV = {
  kit: {
    tap: ['고르기 · 표시하기', [['clack', { g: .2, f: 1150 }]]], press: ['목탁을 쳐 묻는다', [['wood', {}]]], bell: ['방울이 딸랑, 다음 사람', [['bell', { g: .16 }]]], page: ['종이를 넘긴다', [['paper', { g: .3 }]]],
    brush: ['붓이 지나간다', [['brush', { g: .3, dur: .3 }]]], slide: ['서랍이 나오다 턱에 걸린다', [['slide', { g: .34 }]]], deny: ['안 되는 일', [['thud', { g: .34 }]]], stamp: ['도장을 쾅 찍는다', [['stamp', { g: .7 }]]], stampBad: ['틀린 도장, 무겁게 남는다', [['stamp', { g: .7 }], ['thud', { g: .5, at: .06 }]]],
    wrong: ['크게 틀렸다', [['thud', { g: .5 }], ['kkwaeng', { g: .09, at: .02 }]]], coin: ['엽전 한 닢이 떨어진다', [['coin', { g: .24 }]]], tick: ['숫자가 한 칸 오른다', [['tick', { g: .14 }]]], rim: ['북 테를 따닥 친다', [['rim', { g: .14 }], ['rim', { g: .3, at: .062 }]]],
    drum: ['북이 둥 운다', [['drum', { f: 84, g: .6 }]]], gong: ['징이 길게 운다', [['gong', { g: .5 }]]], good: ['맞혔다', [['run', { notes: [5, 7, 9], gap: .07, g: .16 }]]], fan: ['부채를 촤락 편다', [['fan', { g: .32 }]]],
    forge: ['불이 오르고 솥이 땡', [['fire', { g: .34 }], ['pot', { g: .3, at: .36 }], ['run', { notes: [5, 7, 9], at: .46, gap: .075, g: .13 }]]], fizz: ['헛불이 푸식 꺼진다', [['fire', { g: .2, dur: .2, rate: 1.25 }], ['thud', { g: .42, at: .16 }]]],
    snap: ['실이 팅 끊어진다', [['snap', { g: .34 }], ['thud', { g: .3, at: .06 }]]], brake: ['도는 물레를 손으로 세운다', [['thud', { g: .3 }], ['clack', { g: .2, f: 700 }]]], lose: ['졌다, 힘이 빠진다', [['thud', { g: .5 }], ['run', { notes: [7, 5, 3], dark: true, inst: 'pluck', gap: .27, at: 0, g: .17 }]]],
  },
  munjigi: {
    clash: ['창 두 자루가 챙 부딪친다', [['kkwaeng', { g: .1 }], ['clack', { g: .3, f: 900 }]]], heart: ['안쪽 문의 심장 소리', [['heart', { g: .4, gap: .23 }]]], calm: ['느긋한 맥 셋', [0, .76, 1.52].map(at => ['beat', { depth: .7, tight: .1, g: .42, at }])], race: ['거짓말하는 쪽의 빠른 맥', [0, .34, .68, 1.02, 1.36, 1.7].map(at => ['beat', { depth: .35, tight: .6, g: .42, at }])],
    unmask: ['탈이 벗겨진다', [['fan', { g: .32 }], ['wood', { f: 392, g: .3, at: .13 }]]], pin: ['빗장 속 쇠가 찰칵 올라간다', [['pin', { g: .42 }]]], unlock: ['빗장이 덜컥 풀린다', [['bolt', { g: .6 }]]], door: ['무거운 문이 삐걱 열린다', [['door', { g: .6 }]]], slam: ['문이 코앞에서 쾅 닫힌다', [['shut', { g: .7 }], ['thud', { g: .5, at: .03 }]]], foot: ['두 걸음 들어선다', [['foot', { g: .5 }], ['foot', { g: .5, at: .3 }]]],
  },
  jinbeop: {
    bu: ['보: 천천히 넣고 재빨리 뺀다', [['pop', { f: 300, g: .16 }], ['tick', { f: 900, g: .1, at: .24 }]]], xi: ['사: 재빨리 넣고 천천히 뺀다', [['tick', { f: 900, g: .14 }], ['whoosh', { g: .1, dur: .26 }]]], bent: ['헛침, 침이 휘어 부르르', [['thud', { g: .6 }], ['snap', { g: .1 }]]], form: ['네 침이 이어져 진이 선다', [['stamp', { g: .5 }], ['run', { notes: [2, 5, 7, 9], inst: 'pluck', gap: .046, g: .16, at: .074 }]]],
    push: ['사기를 밀어낸다', [['whoosh', { g: .32, dur: .18, up: true }]]], bump: ['사기끼리 들이받는다', [['thud', { g: .55 }], ['clack', { g: .3, f: 700 }]]], heoHit: ['허깨비가 스쳐 지나간다', [['fan', { g: .3 }], ['whoosh', { g: .36, dur: .24 }]]], silHit: ['실뭉치가 들이받는다', [['drum', { f: 92, g: .62, dur: .3 }]]],
    dark: ['원기가 깜빡이다 꺼진다', [['kkwaeng', { g: .16 }], ['thud', { g: .8, at: .02 }], ['whoosh', { g: .2, dur: .4, at: .1 }]]], gauge: ['기운 눈금이 오른다', [['run', { notes: [3, 5], inst: 'pluck', gap: .08, g: .2 }]]], dawn: ['파루, 징이 잇달아 운다', [['gong', { g: .42 }], ['gong', { g: .36, at: .42 }], ['gong', { g: .3, at: .84 }]]],
  },
  guri: {
    bu: ['보: 천천히 넣고 재빨리 뺀다', [['pluck', { f: N(5), g: .28, dur: .7 }], ['ting', { g: .08, at: .24 }]]], xi: ['사: 재빨리 넣고 천천히 뺀다', [['ting', { g: .1 }], ['pluck', { f: N(2), g: .28, dur: .7 }]]], bent: ['헛침, 침이 휘어 부르르', [['hollow', { f: 330, g: .3 }], ['snap', { g: .12 }]]], valve: ['꼭지가 드르륵 돌아간다', [['clack', { g: .16, f: 860 }], ['clack', { g: .2, at: .064, f: 900 }], ['clack', { g: .2, at: .128, f: 1000 }]]],
    flow: ['물이 졸졸 흐른다', [['pour', { g: .34, dur: 1, seed: 40 }], ['gurgle', { g: .2, seed: 9 }]]], dry: ['빈 관이 텅 울린다', [['hollow', { g: .5 }]]], scratch: ['공책에 긋는다', [['brush', { g: .2, dur: .12 }]]], jets: ['네 구멍에서 쏟아진다', [['pour', { g: .42, dur: 1.6, seed: 5 }], ['gong', { g: .3, at: .05 }]]], nope: ['답이 아니다', [['hollow', { f: 150, g: .7 }], ['thud', { g: .6 }]]],
  },
  mulgil: {
    bu: ['보: 물이 차오른다', [['pluck', { f: N(5), g: .22, dur: .5 }]]], xi: ['사: 물이 빠진다', [['pluck', { f: N(2), g: .22, dur: .5 }]]], lift: ['자개패를 집는다', [['jagi', { g: .16, f: 1900 }]]], set: ['자개패를 짤깍 놓는다', [['jagi', { g: .26, f: 1400 }], ['clack', { g: .16, at: .03 }]]], spread: ['패 넷을 늘어놓는다', [0, 1, 2, 3].map(i => ['jagi', { g: .16, f: 1500 + i * 160, at: i * .054 }])],
    flow: ['물길에 물이 든다', [['pour', { g: .3, dur: .8, seed: 41 }]]], sea: ['강이 바다까지 이어진다', [['pour', { g: .42, dur: 1.6, seed: 5 }], ['run', { notes: [2, 4, 5, 7, 9, 10, 12], at: .2, gap: .1 }]]], dam: ['둑이 허물어진다', [['crumble', { g: .5 }]]], gate: ['차고 빠지고 수문이 열린다', [['winch', { g: .4 }], ['gong', { g: .3, at: .42 }], ['pour', { g: .3, dur: .9, seed: 5, at: .46 }]]], take: ['더미에서 패를 뜬다', [['slide', { g: .12 }], ['jagi', { g: .22, f: 1300, at: .12 }]]],
  },
  hwalja: {
    step: ['구름이 한 칸 걷는다', [['fluff', { g: .08 }]]], push: ['활자가 밀리다 탁 앉는다', [['type', { f: 640, g: .34 }]]], heavy: ['어혈 덩이가 무겁게 밀린다', [['slide', { g: .3 }], ['thud', { g: .12, at: .12 }]]], pulse: ['피가 한 칸 간다, 쿵 콩', [['beat', { depth: .55, g: .34 }], ['beat', { depth: .85, g: .2, at: .1 }]]], ripple: ['물이 한 칸 간다', [['drip', { f: 560, g: .18 }]]], gulp: ['심장이 피를 꿀꺽 받는다', [['gulp', { g: .5 }]]], leak: ['뚝 뚝 새다 잦아든다', [0, .11, .26, .45].map((at, i) => ['drip', { f: 420 - i * 50, g: .28 - i * .06, at }])], boil: ['솥이 부글부글 끓는다', [['gurgle', { g: .16, seed: 4 }]]],
    back: ['한 수 되돌린다', [['whoosh', { g: .1, dur: .12, up: true }]]], bump: ['벽에 막혔다', [['thud', { g: .12 }]]], hop: ['피에 올라타 출렁인다', [['drip', { f: 430, g: .24 }]]], dim: ['문장이 꺼진다', [['type', { f: 300, g: .2 }], ['thud', { g: .12, at: .04 }]]], odd: ['교재에 없는 문장, 갸웃', [['rim', { g: .26 }], ['rim', { g: .2, at: .108 }]]], dark: ['병이 된 문장이 켜진다', [['gong', { f: 98, g: .3, dur: 1.4 }]]], fall: ['피와 함께 빠져나간다', [['gulp', { g: .3 }], ['run', { notes: [4, 2, 0], dark: true, inst: 'pluck', gap: .13, g: .2 }]]], print: ['찍고, 문지르고, 떼어 낸다', [['rubbing', { g: .34 }]]],
  },
  hwatu: {
    pick: ['손패를 집는다', [['hw', { n: ['pick'], v: .45 }]]], slap: ['패를 착 내려친다', [['hw', { n: ['slap1', 'slap2', 'slap3', 'slap4'], v: .8 }]]], take: ['착, 쓸어 온다', [['hw', { n: ['slap1', 'slap2', 'slap3', 'slap4'], v: .9 }], ['hw', { n: ['sweep1', 'sweep2'], v: .45, at: .2 }]]], big: ['따닥, 쓰윽, 엽전 셋', [['hw', { n: ['slap2'], v: 1, r: .9 }], ['hw', { n: ['slap3'], v: .5, r: 1.14, at: .1 }], ['hw', { n: ['sweep1'], v: .45, at: .24 }], ['hw', { n: ['coin2'], v: .55, at: .36 }]]],
    missed: ['착, 놓친 짝이 있다', [['hw', { n: ['slap1', 'slap4'], v: .7 }], ['pluck', { f: 196, g: .14, at: .17, dur: .3 }]]], wrong: ['헛손질', [['hw', { n: ['thud'], v: .6 }]]], bad: ['나쁜 짝을 먹었다', [['hw', { n: ['slap2'], v: .95, r: .86 }], ['hw', { n: ['thud'], v: .7, r: .85, at: .07 }]]], flip: ['더미에서 뒤집혀 놓인다', [['hw', { n: ['flip1', 'flip2'], v: .6, at: .1 }]]], ask: ['고? 스톱? 두근', [['hw', { n: ['tap1', 'tap2', 'tap3'], v: .55 }], ['hw', { n: ['tap2', 'tap3', 'tap1'], v: .45, at: .17 }]]],
    go: ['고! 쾅, 짤랑', [['hw', { n: ['slap2'], v: 1, r: .86 }], ['hw', { n: ['coin2'], v: .6, at: .13 }]]], oppGo: ['상대가 고를 부른다', [['hw', { n: ['tap1'], v: .55 }], ['hw', { n: ['tap2'], v: .55, at: .12 }], ['hw', { n: ['slap1'], v: .9, r: .86, at: .24 }]]], win: ['엽전이 쏟아진다', [['hw', { n: ['coin1'], v: .9 }], ['hw', { n: ['sweep1'], v: .35, at: .08 }], ['hw', { n: ['coin2'], v: .6, at: .4 }]]], lose: ['졌다', [['hw', { n: ['sweep2'], v: .65, r: .9 }]]], deal: ['섞고 돌린다', [['hw', { n: ['shuf'], v: .9 }], ...[0, 1, 2, 3].map(i => ['hw', { n: ['tap1', 'tap2', 'tap3'], v: .35 + i * .05, at: .66 + i * .075 }])]], opp: ['상대가 내려놓는다', [['hw', { n: ['slap3'], v: .4 }]]], oppTake: ['상대가 먹는다', [['hw', { n: ['slap4'], v: .5 }]]],
  },
};

// ---------- 게임 열두 개 ----------
// use 그 게임이 부르는 함께 쓰는 떨림(제 떨림은 NEW[id] 전부) · play 한 장면 [언제 ms, 이름, 세기 곱]
const GAMES = [
  { id: 'hwatu', name: '약령시 화투', use: [], play: [[0, 'deal'], [1500, 'pick'], [2000, 'slap'], [2700, 'take'], [3500, 'flip'], [4200, 'opp'], [4900, 'big'], [6000, 'ask'], [6700, 'go'], [7700, 'win']] },
  { id: 'danro', name: '단로', use: ['tap', 'press', 'bell', 'page', 'deny', 'wrong', 'coin', 'tick', 'rim', 'drum', 'gong', 'forge', 'fizz', 'lose'], play: [[0, 'drum', .7], [160, 'bell', .8], [1000, 'tap'], [1400, 'tap'], [1900, 'forge'], [3300, 'page'], [3900, 'coin'], [3975, 'coin'], [4050, 'coin'], [4900, 'tap'], [5300, 'fizz'], [5700, 'wrong'], [6800, 'gong']] },
  { id: 'mulle', name: '천기 물레', use: ['tap', 'press', 'page', 'deny', 'coin', 'tick', 'drum', 'gong', 'good', 'snap', 'brake', 'lose'], play: [[0, 'drum', .6], [900, 'brake'], [1900, 'brake'], [2050, 'good', .8], [3100, 'tap'], [3500, 'tap'], [4000, 'good'], [4300, 'coin'], [5200, 'brake'], [5350, 'snap'], [6400, 'gong']] },
  { id: 'gogae', name: '진맥 스무고개', use: ['tap', 'press', 'bell', 'page', 'brush', 'slide', 'deny', 'stamp', 'stampBad', 'coin', 'tick', 'rim', 'drum', 'gong', 'lose'], play: [[0, 'bell'], [800, 'press'], [900, 'tap'], [1050, 'tap'], [1200, 'tap'], [2000, 'press'], [2060, 'brush'], [2900, 'tap'], [3500, 'slide'], [4400, 'stamp'], [5300, 'coin'], [5500, 'coin'], [5700, 'coin'], [6400, 'gong']] },
  { id: 'geomsu', name: '처방전 검수대', use: ['tap', 'press', 'bell', 'page', 'deny', 'stamp', 'wrong', 'coin', 'tick', 'rim', 'drum', 'gong', 'good', 'lose'], play: [[0, 'drum'], [700, 'bell'], [1200, 'page'], [1900, 'tap'], [2400, 'tap'], [3000, 'stamp'], [3800, 'good'], [4700, 'bell'], [5200, 'page'], [6000, 'stamp'], [6300, 'wrong'], [7300, 'coin'], [7500, 'coin']] },
  { id: 'jaepan', name: '원님 재판', use: ['tap', 'press', 'page', 'deny', 'stamp', 'wrong', 'coin', 'tick', 'rim', 'drum', 'gong', 'fan', 'lose'], play: [[0, 'drum'], [900, 'page'], [1600, 'drum', .8], [1760, 'drum', .55], [2700, 'fan'], [3500, 'press'], [4300, 'drum', .8], [4700, 'drum'], [5500, 'stamp'], [6400, 'wrong'], [7400, 'gong']] },
  { id: 'munjigi', name: '문과 문지기', use: ['tap', 'press', 'page', 'deny', 'stamp', 'coin', 'tick', 'rim', 'drum', 'gong', 'good', 'lose'], play: [[0, 'heart'], [700, 'clash'], [1500, 'calm'], [3900, 'race'], [6200, 'unmask'], [7000, 'pin'], [7350, 'pin'], [7700, 'pin'], [8200, 'unlock'], [8600, 'door'], [9700, 'foot']] },
  { id: 'jinbeop', name: '사암진법', use: ['tap', 'press', 'bell', 'page', 'slide', 'stamp', 'tick', 'rim', 'drum', 'fan', 'snap', 'lose'], play: [[0, 'drum', .8], [700, 'bu'], [1300, 'bu'], [1900, 'xi'], [2500, 'xi'], [3100, 'form'], [4000, 'push'], [4500, 'bump'], [5300, 'heoHit'], [5900, 'silHit'], [6600, 'dark'], [7900, 'dawn']] },
  { id: 'guri', name: '구리 사람', use: ['tap', 'press', 'bell', 'page', 'stamp', 'tick', 'fan', 'lose'], play: [[0, 'bell'], [700, 'bu'], [1400, 'xi'], [2200, 'valve'], [2600, 'flow'], [3900, 'scratch'], [4500, 'valve'], [4900, 'dry'], [5500, 'scratch'], [6300, 'bent'], [7200, 'jets']] },
  { id: 'mulgil', name: '열두 물길', use: ['tap', 'press', 'bell', 'page', 'stamp', 'tick', 'lose'], play: [[0, 'take'], [600, 'lift'], [1000, 'set'], [1500, 'lift'], [1900, 'set'], [2500, 'spread'], [3200, 'flow'], [4500, 'dam'], [5500, 'gate'], [6900, 'sea']] },
  { id: 'hwalja', name: '살아 있는 활자', use: ['tap', 'press', 'bell', 'page', 'wrong', 'tick', 'gong', 'good'], play: [[0, 'step'], [260, 'step'], [520, 'push'], [1000, 'push'], [1600, 'boil'], [2300, 'step'], [2300, 'pulse'], [2800, 'pulse'], [3300, 'hop'], [3900, 'gulp'], [4700, 'odd'], [5400, 'dark'], [6500, 'leak'], [7500, 'print']] },
  { id: 'maek', name: '二十八脈', use: [], pulses: ['浮', '沈', '滑', '弦', '緊', '洪'] },
];
if (typeof module !== 'undefined') module.exports = { NEW, OHENG, YUKGI, MAEK, EV, GAMES };
