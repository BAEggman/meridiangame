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
}))(GR.bits);
