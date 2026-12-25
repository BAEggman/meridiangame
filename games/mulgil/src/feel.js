// 열두 물길에만 있는 떨림
// 五輸는 물이 솟아(井) 졸졸 흐르고(滎) 쏟아져 들고(輸) 지나가서(經) 바다로 드는(合) 길이다. 강에 놓은 패는 그 자리의 물이 손에 온다. 뒤로 갈수록 크다. 처마 낙숫물 · 이슬비 · 소나기는 진동 시연판에서 고른 비다
// 못에 놓은 패는 그 오행의 결이다. 진동 시연판의 오행 다섯을 짧게 줄였다
const [SHU, PHASE] = (({ H, G, U, THUMP, BU, XI, FLOW }) => {
  Object.assign(JU.FEEL, {
    bu: BU, xi: XI, flow: FLOW,                                          // 보: 차오른다 · 사: 빠진다 · 물이 든다. 사암진법 · 구리 사람과 같은 결
    lift: [U(0, 84, { a: .22, lo: .05, env: 'up', rough: .8 }), H(86, .3, { d: 3, lo: 0 })],                              // 자개패를 집는다
    set: [H(0, .24, { d: 4, lo: .05, snap: .6 }), H(74, .48, { d: 9, lo: .6, snap: .5 })],                                 // 짤깍 놓는다
    spread: [-.9, -.3, .3, .9].map((pan, i) => H(i * 54, .32 + i * .05, { d: 5, lo: .2, snap: .5, pan })),                  // 늘어놓는다: 왼손에서 오른손으로
    nope: [H(0, .42, { d: 24, lo: .9 }), H(96, .24, { d: 24, lo: .95 })],                                                  // 그리로는 안 간다: 둔하게 둘
    sea: [G(0, 620, { n: 24, a: .4, d: 8, lo: [.2, .5], wild: .8, jit: 1, env: 'bell', pan: 'wander' }), U(0, 1560, { a: .74, lo: [.2, .95], env: [[0, 0], [.4, .8], [.55, 1], [1, 0]], beat: 2.4, depth: .75, rough: .3 })],      // 강 하나가 바다까지 이어진다
    dam: [H(0, .92, { d: 26, lo: .95 }), G(50, 460, { n: 15, a: .55, d: 10, lo: [.85, .3], wild: .9, jit: .8, pace: 1.7, env: 'down', pan: 'wander' })],      // 둑이 허물어진다: 틀린 자리
    gate: [U(0, 170, { a: .5, lo: [.1, .6], env: 'up' }), U(190, 170, { a: .46, lo: [.6, .1], env: 'down' }), H(380, .8, { d: 18, lo: .8, snap: .4 }), U(390, 460, { a: .62, lo: .8, env: [[0, 0], [.18, 1], [1, 0]], rough: .45 }), G(420, 420, { n: 16, a: .3, d: 8, lo: .3, wild: .8, jit: 1, env: 'down', pan: 'wander' })],      // 보가 차오르고 사가 빠지고 문이 열린다
    take: [G(0, 60, { n: 3, a: .22, d: 4, lo: .35, wild: .2 }), H(118, .3, { d: 6, lo: .3, snap: .5 })],                      // 더미에서 패를 뜬다
  });
  const eaves = GR.RAINS.find(r => r.id === 'eaves'), drop = (t, x, a) => GR.drop(eaves, a, x, t).concat(H(t + 46, .2, { d: 3, lo: 0, pan: x }));      // 똑 떨어지고 잘게 튄다
  return [[
    { score: [...drop(0, -.5, .5), ...drop(240, .4, .56), ...drop(420, -.1, .64)], snd: [[0, 820], [.24, 900], [.42, 760]].map(([at, f]) => ['drip', { at, f, g: .22 }]) },                                  // 井: 솟아 똑 똑 똑
    { score: GR.rain('drizzle', 640, { g: 3.6, k: 2.1, env: [[0, 1], [.6, .9], [1, .5]], seed: 5 }), tone: 'patter', g: .9, snd: [['pour', { g: .1, dur: .6, seed: 31 }]] },                                                       // 滎: 졸졸
    { score: GR.rain('shower', 720, { g: 1.2, k: 1, env: [[0, .15], [.8, 1], [1, .9]], seed: 9 }), tone: 'patter', g: .55, snd: [['pour', { g: .2, dur: .7, seed: 32 }]] },                                   // 輸: 점점 몰려 쏟아져 든다
    { score: [G(0, 780, { n: 30, a: .5, d: 8, lo: [.75, .05], wild: .5, jit: 1, env: 'bell', pan: [-1, 1] }), U(0, 800, { a: .5, lo: [.85, .1], env: 'bell', rough: .4, pan: [-1, 1] })], snd: [['pour', { g: .26, dur: .8, seed: 33 }], ['whoosh', { g: .1, dur: .7, up: true }]] },      // 經: 왼손에서 오른손으로 지나간다
    { score: [U(0, 500, { a: .66, lo: .7, env: 'bell' }), U(440, 640, { a: 1, lo: [.8, 1], env: 'bell' }), G(60, 900, { n: 12, a: .3, d: 8, lo: .3, wild: .7, jit: 1, env: 'bell', pan: 'wander' })], snd: [['pour', { g: .32, dur: .95, seed: 34 }], ['roar', { g: .09, dur: .9, f: 300 }]] },      // 合: 작은 너울 하나, 큰 너울 하나. 바다로 든다
  ], [
    { score: [U(0, 420, { a: .62, lo: [.9, .1], env: 'up', beat: 7.2, depth: .9 }), H(440, .66, { d: 6, lo: .05, snap: .8 }), H(500, .26, { d: 4, lo: 0 })], snd: [['creak', { g: .16, n: 7 }], ['pop', { f: 330, g: .18, at: .44 }]] },      // 木: 휘었다가 톡 튼다
    { score: [G(0, 460, { n: 14, a: .66, d: 3.5, lo: .02, wild: 1, jit: 1, snap: .5, env: [[0, .4], [.5, 1], [1, .1]], pan: 'wander' })], tone: 'crackle', g: .5, snd: [['roar', { g: .08, dur: .46 }]] },                                 // 火: 타닥타닥
    { score: [U(0, 150, { a: .85, lo: 1, env: THUMP }), U(190, 400, { a: .34, lo: .75, env: 'bell', rough: .7 }), G(190, 400, { n: 10, a: .24, d: 9, lo: .6, wild: .5, jit: .8, env: 'bell' })], tone: 'soil', g: .5, snd: [['drum', { f: 62, g: .26, dur: .26 }]] },                                            // 土: 뭉툭하게 내려앉고 흙이 스르르 덮인다. 틀렸을 때의 둑(dam)은 날카롭게 부딪치고 구른다
    { score: [H(0, .95, { d: 7, lo: .1, snap: 1 }), U(8, 700, { a: .56, lo: .1, env: 'down', beat: 9, depth: .85 })], snd: [['steel', { g: .16, len: .6 }]] },                                                                         // 金: 쨍 하고 맥놀이가 남는다
    { score: [H(0, .5, { d: 11, lo: .3, pan: -.4 }), H(130, .46, { d: 11, lo: .34, pan: .4 }), U(210, 480, { a: .6, lo: [.35, .95], env: [[0, 0], [.35, 1], [1, 0]], beat: 4, depth: .6 })], snd: [['drip', { f: 860, g: .2 }], ['drip', { f: 720, g: .2, at: .13 }], ['pour', { g: .14, dur: .5, seed: 12, at: .2 }]] },      // 水: 똑 똑 아래로 흐른다
  ]];
})(GR.bits);
