/* 진천뢰 해체에만 있는 떨림과 소리(악보 적는 법은 ../../games/kit/feel.js). 맞은 것에는 가벼운 「딱」이 있고, 틀린 것은 둔하고 낮다 */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    grab: [H(0, .3, { d: 6, lo: .2, snap: .3 })],
    plug: [H(0, .5, { d: 8, lo: .3, snap: .6 }), H(74, .82, { d: 11, lo: .25, snap: 1 })],
    prick: [U(0, 90, { a: .2, lo: .1, env: 'up' }), H(94, .74, { d: 7, lo: .1, snap: 1 })],
    flip: [H(0, .55, { d: 7, lo: .25, snap: .9 })],
    haul: [G(0, 170, { n: 7, a: .4, d: 5, lo: .4, wild: .2, jit: .2, env: 'up' }), H(182, 1, { d: 20, lo: .6, snap: 1 })],
    notch: [H(0, .36, { d: 4, lo: .1, snap: .8 })],
    solved: [H(0, .5, { d: 8, lo: .3, snap: .6 }), H(90, .6, { d: 8, lo: .2, snap: .7 }), H(180, .9, { d: 14, lo: .2, snap: 1 }), U(188, 300, { a: .3, lo: .1, env: 'down', beat: 14 })],
    vent: [H(0, 1, { d: 24, lo: 1 }), U(40, 460, { a: .55, lo: .8, env: 'down', rough: .9 })],
    boomBig: [H(0, 1, { d: 60, lo: 1 }), U(20, 1300, { a: 1, lo: 1, env: 'down', rough: .8 }), H(210, .8, { d: 50, lo: 1 }), H(470, .6, { d: 60, lo: 1 })],
    heart: [H(0, .5, { d: 26, lo: 1 }), H(150, .34, { d: 24, lo: 1 })],
    ink: [U(0, 220, { a: .3, lo: .2, env: 'bell', rough: .7, pan: [-.7, .7] })],
  });
  const S = JU.SFX, osc = JU.osc, nz = JU.nz;
  // 심지: 지지직
  S.hiss = (A, t, o = {}) => { const g = o.g || .03; nz(A, t, { type: 'highpass', f: 3800, dur: o.dur || .5, g, a: .1, q: .5, off: (o.i || 0) * .137 % 1 }); if (o.crack) nz(A, t + .1, { f: 2400, dur: .014, g: g * 3, q: 1.4, off: .4 }); };
  // 쇠 톱니 한 칸
  S.notch = (A, t, o = {}) => { const g = o.g || .2; nz(A, t, { f: 3200, dur: .012, g, q: 1.6 }); osc(A, t, { f: 1480 * (o.k || 1), dur: .03, g: g * .4, a: .001, type: 'triangle' }); osc(A, t, { f: 300, dur: .03, g: g * .5, a: .001 }); };
  // 묵직한 스위치
  S.flip = (A, t, o = {}) => { const g = o.g || .3; nz(A, t, { f: 1800, dur: .016, g, q: 1.2 }); osc(A, t, { f: o.up ? 520 : 380, dur: .05, g: g * .6, a: .001, type: 'triangle' }); };
  // 김이 샌다
  S.steam = (A, t, o = {}) => { const g = o.g || .3; nz(A, t, { type: 'highpass', f: 1600, f2: 4200, dur: .9, g, q: .6, a: .01 }); osc(A, t, { f: 118, f2: 52, glide: .14, dur: .4, g: g * 1.6, a: .002, drive: 2.4 }); };
  // 펑
  S.blast = (A, t, o = {}) => { const g = o.g || .9; osc(A, t, { f: 150, f2: 26, glide: .5, dur: 1.6, g, a: .002, drive: 4 }); nz(A, t, { type: 'lowpass', f: 2600, f2: 90, dur: 1.5, g: g * .9, q: .4 }); nz(A, t, { type: 'highpass', f: 2200, dur: .2, g: g * .5 }); nz(A, t + .28, { type: 'lowpass', f: 700, f2: 80, dur: 1.4, g: g * .5, q: .4, off: .5 }); };
})();
