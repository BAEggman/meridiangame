/* 사암진법에만 있는 떨림(악보 적는 법은 ../../kit/feel.js). 보는 차오르고 사는 빠진다. 허깨비는 이 손에서 저 손으로 가볍게 스치고 실뭉치는 묵직하게 친다. 눈을 감아도 갈린다 */
(function () {
  const { H, G, U, gongAt, BU, XI, BENT } = GR.bits;
  Object.assign(JU.FEEL, {
    bu: BU, xi: XI, bent: BENT,
    form: [H(0, .95, { d: 20, lo: .75, snap: .8 }), H(74, .4, { d: 6, lo: .3, snap: .5, pan: -.8 }), H(120, .46, { d: 6, lo: .2, snap: .5, pan: -.3 }), H(166, .52, { d: 6, lo: .1, snap: .5, pan: .3 }), H(212, .58, { d: 6, lo: 0, snap: .6, pan: .8 }), U(218, 320, { a: .4, lo: .4, env: 'bell', beat: 6, depth: .5 })],
    push: [U(0, 150, { a: .6, lo: .75, env: 'up', rough: .4 }), H(152, .3, { d: 8, lo: .8 })],
    bump: [H(0, .9, { d: 18, lo: .7, snap: .7, pan: -.8 }), H(170, .95, { d: 24, lo: .9, pan: .7 })],
    heoHit: [U(0, 380, { a: .38, lo: .05, env: 'bell', rough: .6, pan: [-1, 1] })],
    silHit: [H(0, .95, { d: 30, lo: 1 }), G(170, 380, { n: 5, a: .5, d: 8, lo: .1, wild: .2, jit: .2, pace: 1.2, env: 'down', pan: 'wander' })],
    dark: [H(0, .9, { d: 56, lo: 1 }), H(200, .56, { d: 48, lo: 1 }), H(440, .34, { d: 48, lo: 1 }), H(760, .2, { d: 50, lo: 1 })],
    gauge: [H(0, .2, { d: 6, lo: .5 }), H(66, .32, { d: 6, lo: .42 }), H(132, .46, { d: 8, lo: .34, snap: .4 })],
    dawn: [...gongAt(0, .95, 400), ...gongAt(420, .85, 400), ...gongAt(840, .95, 1500)],
  });
})();
