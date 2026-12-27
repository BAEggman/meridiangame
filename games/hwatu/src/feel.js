/* 약령시 화투의 떨림(악보 적는 법은 ../../kit/feel.js). 소리와 같은 박이다. 내 수는 또렷하게, 상대 수는 판이 울리는 만큼만.
   맞은 일에는 「딱」이 있고, 헛손질 · 짐에는 없다. 엽전은 한 닢마다 네 번 튀며 잦아든다 */
const FEEL = (({ H, G, U, THUMP, coinAt }) => ({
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
  win: [G(0, 390, { n: 19, a: .6, d: 3, lo: 0, wild: .7, jit: 1, pace: .8, snap: .6, pan: 'wander' }), H(400, .85, { d: 28, lo: .85 }), ...coinAt(470, .3, .4)],
  lose: [U(0, 170, { a: .7, lo: .85, env: THUMP }), U(230, 200, { a: .5, lo: .92, env: THUMP }), U(490, 300, { a: .34, lo: 1, env: THUMP })],
  deal: [0, 210, 420].map(t => G(t, 112, { n: 14, a: .36, d: 2.5, lo: 0, wild: .25, jit: .2, env: 'bell', pan: [-.5, .5] })).concat([660, 735, 810, 885].map((t, i) => H(t, .42 + i * .04, { d: 5, lo: .15, snap: .6, pan: i % 2 ? .7 : -.7 }))),
  opp: [H(0, .26, { d: 7, lo: .4 })],
  oppTake: [H(0, .36, { d: 12, lo: .55 }), U(60, 90, { a: .16, lo: .1, env: 'bell', rough: 1, pan: [-.6, .8] })],
  // 고스톱의 사건. 쪽은 가볍게 두 번 튀고, 따닥은 같은 세기로 두 번 치고 쿵 내려앉고, 쓸은 왼손에서 오른손으로 쓸고 가서 턱, 뻑은 딱 없이 둔하게 두 번 주저앉는다
  jjok: [H(0, .86, { d: 7, lo: .3, snap: 1 }), H(70, 1, { d: 5, lo: .05, snap: 1, pan: .5 }), ...coinAt(200, .5, .5)],
  ttadak: [H(0, 1, { d: 16, lo: .7, snap: 1, pan: -.5 }), H(75, 1, { d: 16, lo: .7, snap: 1, pan: .5 }), U(110, 190, { a: .8, lo: .95, env: 'down' })],
  sseul: [G(0, 330, { n: 28, a: .62, d: 3, lo: .05, wild: .5, jit: .6, env: 'up', pan: [-.9, .9] }), U(0, 330, { a: .3, lo: .2, env: 'up', rough: 1, pan: [-.9, .9] }), H(340, 1, { d: 15, lo: .5, snap: 1 }), ...coinAt(460, .66, -.4), ...coinAt(540, .56, .4)],
  ppeok: [H(0, 1, { d: 36, lo: 1 }), U(30, 250, { a: .82, lo: 1, env: 'down', rough: .6 }), H(130, .8, { d: 34, lo: 1 }), U(300, 460, { a: .5, lo: 1, env: 'down', beat: 7, depth: 1 })],
  eat: [H(0, .8, { d: 10, lo: .4, snap: 1, pan: -.6 }), H(90, .9, { d: 12, lo: .5, snap: 1 }), H(180, 1, { d: 17, lo: .6, snap: 1, pan: .6 }), U(300, 240, { a: .6, lo: .1, env: 'bell', rough: .9, pan: [.8, -.8] }), ...coinAt(460, .7, -.4), ...coinAt(540, .62, .1), ...coinAt(620, .56, .5), ...coinAt(700, .5, -.2)],
  // 흔들기는 손안의 패 석 장이 달그락거리다 탁, 폭탄은 탁 탁 탁 뒤에 판이 통째로 울린다
  shake: [G(0, 420, { n: 30, a: .7, d: 4, lo: .2, wild: .9, jit: 1, pace: 1.2, env: 'bell', pan: 'wander' }), U(0, 420, { a: .3, lo: .5, env: 'bell', beat: 14, depth: 1 }), H(440, .95, { d: 12, lo: .4, snap: 1 })],
  bomb: [H(0, 1, { d: 12, lo: .5, snap: 1, pan: -.6 }), H(60, 1, { d: 12, lo: .5, snap: 1 }), H(120, 1, { d: 14, lo: .6, snap: 1, pan: .6 }), H(200, 1, { d: 46, lo: 1, snap: .5 }), U(210, 660, { a: 1, lo: 1, env: 'down', beat: 11, depth: .8, rough: .6 }), G(260, 520, { n: 24, a: .5, d: 3, lo: .1, wild: 1, jit: 1, env: 'down', pan: 'wander' }), ...coinAt(700, .6, -.3), ...coinAt(790, .5, .3)],
  chong: [H(0, 1, { d: 46, lo: 1, snap: .6 }), U(10, 900, { a: .9, lo: .8, env: 'down', beat: 3.2, depth: .75 }), ...[500, 580, 660, 740, 820, 900].flatMap((t, i) => coinAt(t, .7 - i * .05, i % 2 ? .5 : -.5))],
  shakeNo: [H(0, .7, { d: 24, lo: 1 }), H(120, .55, { d: 24, lo: 1 }), U(150, 240, { a: .4, lo: 1, env: 'down' })],
  // 상대의 사건은 판이 울리는 만큼만(상대의 뻑은 석 장이 툭 툭 툭). 내 패를 뺏기면 오른손에서 쓱 빠져나간다
  oppBig: [H(0, .5, { d: 14, lo: .6 }), H(80, .5, { d: 14, lo: .6 }), U(100, 200, { a: .3, lo: .8, env: 'down' })],
  oppPpeok: [H(0, .3, { d: 30, lo: 1 }), H(150, .3, { d: 30, lo: 1 }), H(300, .44, { d: 34, lo: 1 })],
  oppBomb: [H(0, .55, { d: 10, lo: .5 }), H(60, .55, { d: 10, lo: .5 }), H(120, .55, { d: 10, lo: .5 }), H(200, .8, { d: 40, lo: 1 }), U(210, 500, { a: .6, lo: 1, env: 'down', beat: 11, depth: .8 })],
  robbed: [U(0, 180, { a: .5, lo: 1, env: 'up', rough: .9, pan: [.2, 1] }), H(190, .55, { d: 22, lo: 1, hi: 0, pan: .8 })],
  // 박 · 고 배수 · 六陳 · 문답(2026-12-27). 박을 씌우면 탁, 쿠웅 뒤에 엽전이 세 번 쏟아지고, 박을 쓰면 「딱」 없이 내려앉아 두 번 쓸려 나간다
  bak: [H(0, .9, { d: 18, lo: .6, snap: 1 }), H(160, 1, { d: 44, lo: 1, snap: .6 }), ...coinAt(340, .7, -.5), ...coinAt(600, .62, .5), ...coinAt(820, .56, -.2)],
  bakMe: [H(0, 1, { d: 44, lo: 1 }), U(40, 330, { a: .7, lo: 1, env: 'down', beat: 6, depth: .8 }), U(200, 200, { a: .4, lo: .9, env: 'up', rough: .9, pan: [-.2, -1] }), U(600, 240, { a: .34, lo: .95, env: 'up', rough: .9, pan: [.2, 1] }), H(850, .5, { d: 26, lo: 1 })],
  go3: [H(0, .5, { d: 14, lo: .6, snap: 1 }), H(140, .72, { d: 16, lo: .7, snap: 1 }), H(260, 1, { d: 30, lo: 1, snap: .8 }), U(290, 260, { a: .7, lo: .9, env: 'up', rough: .5 }), H(560, 1, { d: 12, lo: .3, snap: 1 })],      // 탁 탁 쾅, 치솟다가 딱
  chen: [U(0, 300, { a: .55, lo: 1, env: 'bell' }), U(330, 300, { a: .7, lo: 1, env: 'bell' }), H(660, 1, { d: 36, lo: 1, snap: .6 }), ...coinAt(760, .5, 0)],      // 묵은 종이 두 번 느리게 부풀고, 쿵
  quizOk: [H(0, .6, { d: 6, lo: .1, snap: 1 }), ...coinAt(80, .5, .3)],
}))(GR.bits);
