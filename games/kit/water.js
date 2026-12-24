/* 물소리 — 물방울(drip) · 쏟아지는 물(pour) · 관 속의 꾸르륵(gurgle) · 빈 관을 두드린 소리(hollow). 모두 합성이다. juice.js 뒤에 넣으면 JU.play 로 부른다. 구리 사람 · 열두 물길 · 살아 있는 활자가 함께 쓴다.
   물방울 소리는 공기 방울이 떨리며 높아지는 소리다: 짧은 사인파가 빠르게 위로 미끄러진다. 여러 개가 겹치면 흐르는 물이 된다 */
(function (root) {
  'use strict';
  const JU = root.JU;
  const roll = seed => { let a = seed >>> 0 || 1; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
  Object.assign(JU.SFX, {
    drip(A, t, o = {}) { const f = o.f || 900, g = o.g || .3; JU.osc(A, t, { f, f2: f * 1.9, glide: .05, dur: .1, g, a: .002 }); JU.osc(A, t + .05, { f: f * 1.35, f2: f * 2.3, glide: .04, dur: .07, g: g * .35, a: .002 }); },
    pour(A, t, o = {}) {
      const dur = o.dur || .9, g = o.g || .3, r = roll(o.seed || 77), n = Math.round(dur * 34);
      JU.nz(A, t, { type: 'bandpass', f: 520, f2: 1250, dur, g: g * .3, q: .7, a: .08 }); JU.nz(A, t + .05, { type: 'bandpass', f: 2600, f2: 3400, dur: dur * .9, g: g * .07, q: .6, a: .1 });
      for (let i = 0; i < n; i++) { const at = t + .03 + r() * dur * .86, f = 300 + r() * r() * 1300; JU.osc(A, at, { f, f2: f * (1.25 + r() * .5), glide: .04, dur: .05 + r() * .06, g: g * (.16 + r() * .34), a: .003 }); }
    },
    gurgle(A, t, o = {}) { const g = o.g || .24, r = roll(o.seed || 9); for (let i = 0; i < 6; i++) { const f = 120 + r() * 130; JU.osc(A, t + i * .06 + r() * .03, { f, f2: f * 1.5, glide: .06, dur: .1, g: g * (.5 + r() * .5), a: .006, drive: 1.6 }); } },
    // 빈 관 · 빈 둑을 두드린 소리: 어긋난 배음 넷이 짧게 울리고 만다
    hollow(A, t, o = {}) { const g = o.g || .5, f = o.f || 212; [[1, .8, .3], [2.32, .5, .2], [4.25, .28, .12], [6.63, .12, .07]].forEach(([m, v, d]) => JU.osc(A, t, { f: f * m, dur: d, g: g * v, a: .001 })); JU.nz(A, t, { f: 900, dur: .03, g: g * .5, q: .8 }); },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
