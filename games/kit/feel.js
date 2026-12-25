/* 떨림의 악보(함께 쓰는 것) — 물건의 결을 그대로 적는다. grain.js 가 풀어 기기마다 낼 수 있는 만큼 잘게 떤다. 때(ms)는 게임 소리의 박과 같다.
     GR.FEEL        여러 게임이 함께 쓰는 떨림. 게임에만 있는 것은 그 게임의 src/feel.js 가 JU.FEEL 에 더한다
     GR.bits        악보를 적을 때 쓰는 획과 자주 쓰는 묶음: H 부딪침 · G 알갱이 · U 울림 · WAVE · THUMP · coinAt · gongAt · BU · XI · FLOW · BENT
     GR.RAINS       비 다섯(진동 시연판의 우산에 듣는 것) · GR.drop(비, 세기, 손, 언제) 방울 하나 · GR.rain(이름, 길이, { g 잦기 · k 세기 · env · seed }) 그 비를 토막으로
   짤 때 지킨 것:
     ① 물건마다 결이 다르다. 종이는 사락(잔 알갱이가 왼손에서 오른손으로), 엽전은 튀며 잦아드는 네 번, 서랍은 긁히다 턱, 도장은 쾅 뒤에 책상이 울린다.
     ② 틀린 것만 「딱」이 없다. 둔하고 낮은 것만 남아 화면을 안 봐도 가려진다.
     ③ 뜻을 싣는다. 補는 천천히 밀어 넣고 재빨리 빼고, 瀉는 재빨리 넣고 천천히 뺀다(靈樞 九針十二原 徐而疾則實 疾而徐則虛). */
(function (root) {
  'use strict';
  const GR = root.GR, H = GR.hit, G = GR.grains, U = GR.hum, lerp = (a, b, x) => a + (b - a) * x;
  const WAVE = [[0, 0], [.14, 1], [.36, .5], [.44, .58], [1, 0]];            // 맥 한 번: 빨리 오르고, 한 번 걸렸다가, 천천히 내린다
  const THUMP = [[0, 0], [.2, 1], [1, 0]];                                     // 뭉툭한 한 번
  const coinAt = (t, a, pan = 0) => [H(t, a, { d: 3, lo: 0, snap: .8, pan }), H(t + 62, a * .62, { d: 3, lo: 0, pan }), H(t + 110, a * .38, { d: 2.5, lo: 0, pan }), H(t + 144, a * .22, { d: 2, lo: 0, pan })];
  const gongAt = (t, a, len) => [H(t, a, { d: 40, lo: .7, snap: .4 }), U(t + 8, len, { a: a * .62, lo: .75, env: 'down', beat: 3.2, depth: .75 })];
  const BU = [U(0, 330, { a: .62, lo: [0, .6], env: 'up' })], XI = [H(0, .58, { d: 7, lo: .3, snap: .6 }), U(14, 440, { a: .5, lo: [.5, 0], env: [[0, 1], [.55, .8], [1, 0]] })];
  const FLOW = [G(0, 800, { n: 34, a: .4, d: 9, lo: .35, wild: .8, jit: 1, env: [[0, 0], [.15, 1], [.7, .8], [1, 0]], pan: 'wander' }), U(0, 810, { a: .24, lo: .3, env: 'bell', beat: 5, depth: .6, rough: .3 })];
  const BENT = [H(0, .72, { d: 18, lo: .92 }), U(90, 480, { a: .7, lo: .3, env: 'down', beat: 6.3, depth: 1 })];
  GR.bits = { H, G, U, WAVE, THUMP, coinAt, gongAt, BU, XI, FLOW, BENT };

  GR.FEEL = {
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
    fan: [G(0, 104, { n: 9, a: .46, d: 3, lo: .02, wild: .15, jit: .1, pace: .75, env: [[0, .5], [1, 1]], pan: [-.8, .7] }), H(112, .66, { d: 8, lo: .08, snap: .9, pan: .6 })],
    forge: [G(0, 350, { n: 22, a: .5, d: 4, lo: .1, wild: .9, jit: 1, pace: .7, env: 'up', pan: 'wander' }), U(0, 350, { a: .34, lo: .6, env: 'up', rough: .8 }), H(360, .9, { d: 10, lo: .3, snap: 1 }), U(366, 420, { a: .38, lo: .2, env: 'down', beat: 9, depth: .7 })],
    fizz: [U(0, 165, { a: .4, lo: .1, env: 'down', rough: 1 }), G(10, 140, { n: 8, a: .28, d: 3, lo: .05, wild: .8, pace: 1.8, env: 'down' }), H(168, .62, { d: 28, lo: 1 })],
    snap: [H(0, 1, { d: 5, lo: 0, snap: 1 }), H(66, .56, { d: 5, lo: .1, snap: .6 }), U(110, 320, { a: .66, lo: [.2, .9], env: 'down', beat: 9, depth: 1 })],
    brake: [H(0, .84, { d: 17, lo: .85, snap: .3 }), G(56, 270, { n: 5, a: .62, d: 9, lo: .5, wild: 0, jit: 0, pace: 1.5, env: 'down' })],
    lose: [H(0, .68, { d: 60, lo: 1 }), H(270, .46, { d: 74, lo: 1 }), H(590, .3, { d: 100, lo: 1 })],
  };

  // ---------- 비 ----------
  // rate 1초에 몇 방울 · a 방울의 크기 [잔 것, 굵은 것] · spouts 줄지어 떨어지는 자리 [왼손 -1 ~ 오른손 1, 몇 ms 마다] · shake 몇 ms 마다 가지를 터나 · bounce 튀어 오른다
  GR.RAINS = [
    { id: 'drizzle', name: '이슬비', say: '잔 방울이 성글게, 톡 톡', rate: 8, a: [.12, .3], lo: .1, d: 4, wash: 0, tone: 'patter' },
    { id: 'shower', name: '소나기', say: '굵고 가는 방울이 섞여 후두두둑', rate: 34, a: [.14, .85], lo: .34, d: 7, wash: .2, tone: 'patter' },
    { id: 'eaves', name: '처마 낙숫물', say: '줄지어 떨어지는 물, 똑 똑 똑', rate: 3, a: [.1, .24], lo: .1, d: 4, wash: 0, tone: 'patter', spouts: [[-.82, 760], [-.36, 1040], [.12, 640], [.58, 900], [.9, 1280]] },
    { id: 'tree', name: '나무 밑', say: '바람이 가지를 털면 굵은 방울이 와르르', rate: 1.6, a: [.45, 1], lo: .55, d: 13, wash: 0, tone: 'patter', shake: 2600 },
    { id: 'hail', name: '우박', say: '딱딱한 알이 튀어 오른다', rate: 17, a: [.35, 1], lo: .06, d: 3, snap: .9, wash: 0, tone: 'hail', bounce: true },
  ];
  const kindOf = id => GR.RAINS.find(r => r.id === id);
  // 방울 하나. 굵을수록 묵직하고 길다. 우박은 두 번 더 튄다
  GR.drop = (K, a, pan = 0, t = 0) => {
    const out = [H(t, a, { d: K.d * (.7 + a * .8), lo: Math.min(1, K.lo * (.5 + a)), snap: K.snap || (a > .7 ? .3 : 0), pan })];
    if (K.bounce && a > .55) out.push(H(t + 52, a * .42, { d: 3, lo: 0, pan }), H(t + 84, a * .2, { d: 2.5, lo: 0, pan }));
    return out;
  };
  GR.rain = (id, dur, { g = 1, k = 1, env = 'flat', seed = 3 } = {}) => {
    const K = kindOf(id), r = GR.roll(seed), out = [], n = Math.round(K.rate * g * dur / 1000), put = (t, a, pan) => { a = Math.min(1, a * k * GR.env(env, Math.max(.03, Math.min(.97, t / dur)))); if (a > .03) out.push(...GR.drop(K, a, pan, t)); };
    for (let i = 0; i < n; i++) { const v = r(); put((i + r()) / n * dur, lerp(K.a[0], K.a[1], v * v * v), r() * 2 - 1); }      // 잔 것이 많고 굵은 것은 드물다
    for (const [x, per] of K.spouts || []) for (let t = r() * per; t < dur; t += per * (.96 + r() * .08)) { put(t, .6 + r() * .16, x); out.push(H(t + 46, .2 * k, { d: 3, lo: 0, pan: x })); }
    if (K.shake) for (let i = 0; i < 12; i++) put(Math.pow(r(), 1.6) * Math.min(520, dur), lerp(.3, .95, r()), (r() - .5) * 1.7);
    if (K.wash) out.push(U(0, dur, { a: K.wash * (.5 + g * .5) * k, lo: .5, env: [[0, 0], [.2, 1], [.8, 1], [1, 0]], rough: 1 }));
    return out.sort((p, q) => p.t - q.t);
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
