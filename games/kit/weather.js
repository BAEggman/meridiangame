/* 하늘과 물건의 결을 내는 소리 — 휘는 나무(creak) · 쇠(steel) · 숯불(glow) · 불길과 빗소리의 바닥(roar) · 우레(rumble) · 덜덜(shiver) · 얼음(ice), 그리고 알갱이(grain). 모두 합성이다. grain.js · juice.js 뒤에 넣으면 JU.play 로 부른다.
     JU.play('grain', { score 떨림의 악보, tone 알갱이의 갈래, seed, g, at })      떨림이 풀린 그대로(때 · 세기) 한 알에 한 번씩 소리를 낸다. 같은 seed 로 떨면 소리와 떨림이 한 알까지 맞는다
   진동 시연판 · 천기 물레 · 열두 물길이 함께 쓴다. */
(function (root) {
  'use strict';
  const JU = root.JU, GR = root.GR;
  Object.assign(JU.SFX, {
    // 나무가 휘며 삐걱
    creak(A, t, o = {}) { const g = o.g || .3, n = o.n || 11; for (let i = 11 - n; i < 11; i++) { const at = t + (i - 11 + n) * .064, f = 150 + i * 19; JU.osc(A, at, { f, f2: f * 1.14, glide: .04, dur: .07, g: g * (.35 + i * .06), a: .006, type: 'triangle', drive: 1.7 }); JU.nz(A, at, { f: 760 + i * 90, dur: .03, g: g * .3, q: 2.4 }); } },
    // 쇠가 쨍 울고 맥놀이가 남는다: 조금 어긋난 두 음을 겹친다
    steel(A, t, o = {}) { const g = o.g || .3, len = o.len || 1; [[1, .5, 1.5], [1.0065, .5, 1.5], [2.76, .28, .8], [2.785, .24, .8], [5.4, .12, .3]].forEach(([m, v, d]) => JU.osc(A, t, { f: 1046 * m, dur: d * len, g: g * v, a: .001 })); JU.nz(A, t, { type: 'highpass', f: 5200, dur: .014, g: g * .9 }); },
    // 숯이 달아오른다: 낮은 숨 두 번
    glow(A, t, o = {}) { const g = o.g || .3; [0, .8].forEach((d, i) => { JU.nz(A, t + d, { type: 'lowpass', f: 240, f2: 420, dur: .85, g: g * (.5 + i * .3), a: .4, q: .6 }); JU.osc(A, t + d, { f: 110, dur: .85, g: g * (.3 + i * .16), a: .4 }); }); },
    // 바닥에 깔린 소리: 불길 · 빗소리
    roar(A, t, o = {}) { JU.nz(A, t, { type: 'lowpass', f: o.f || 460, f2: (o.f || 460) * 1.6, dur: o.dur || 1, g: o.g || .16, a: (o.dur || 1) * .35, q: .5 }); },
    // 먼 데서 우르르
    rumble(A, t, o = {}) { const g = o.g || .5; for (let i = 0; i < 4; i++) JU.osc(A, t + i * .1, { f: 52 + i * 5, f2: 44, dur: .16, g: g * (.3 + i * .2), a: .03, drive: 2.4 }); JU.nz(A, t, { type: 'lowpass', f: 160, f2: 420, dur: .45, g: g * .8, a: .3, q: .5 }); },
    // 덜덜: 초에 열두 번
    shiver(A, t, o = {}) { const g = o.g || .3; for (let i = 0; i < 10; i++) JU.nz(A, t + i / 12, { type: 'bandpass', f: 640, dur: .055, g: g * (.25 + i * .07), a: .014, q: .9 }); },
    // 얼음이 쩍, 잔금이 번진다
    ice(A, t, o = {}) { const g = o.g || .4; JU.nz(A, t, { type: 'highpass', f: 2600, dur: .03, g }); JU.osc(A, t, { f: 2500, f2: 700, glide: .05, dur: .09, g: g * .5, a: .001, type: 'triangle' }); JU.osc(A, t, { f: 210, f2: 120, dur: .12, g: g * .5, a: .001, drive: 2 }); [.06, .1, .15, .22, .31].forEach((d, i) => JU.nz(A, t + d, { type: 'highpass', f: 3600 + i * 500, dur: .012, g: g * (.6 - i * .09) })); },
    grain(A, t, o = {}) { const r = GR.roll(5), f = TONE[o.tone], g = o.g === undefined ? 1 : o.g; GR.expand(o.score, o.seed).hits.forEach(h => f(A, t + h.t / 1000, Math.min(1, h.a) * g, r())); },
  });
  // 알갱이 하나의 소리: 불똥 · 빗방울 · 우박 · 마른 잎 · 흙. a 세기 · x 0~1 아무 값(알마다 조금씩 다르게)
  const TONE = JU.TONE = {
    crackle: (A, t, a, x) => { JU.nz(A, t, { type: 'bandpass', f: 1700 + x * 2800, dur: .009 + a * .016, g: a * .5, q: 1.3, off: x }); if (a > .5) JU.osc(A, t, { f: 720, f2: 240, glide: .02, dur: .05, g: a * .22, a: .001 }); },
    patter: (A, t, a, x) => { JU.nz(A, t, { type: 'bandpass', f: 2300 - a * 1500 + x * 500, f2: 620, dur: .016 + a * .034, g: a * .4, q: 1, off: x }); JU.osc(A, t, { f: 330 - a * 170 + x * 50, f2: 130, glide: .03, dur: .035 + a * .05, g: a * .26, a: .002, drive: 1.4 }); },
    hail: (A, t, a, x) => { JU.nz(A, t, { type: 'bandpass', f: 3400 + x * 1400, dur: .008 + a * .008, g: a * .42, q: 1.2, off: x }); JU.osc(A, t, { f: 900 - a * 260, f2: 420, glide: .01, dur: .03, g: a * .24, a: .001, type: 'triangle' }); },
    leaves: (A, t, a, x) => JU.nz(A, t, { type: 'highpass', f: 3200 + x * 2400, dur: .008 + a * .02, g: a * .42, off: x }),
    soil: (A, t, a, x) => JU.nz(A, t, { type: 'lowpass', f: 520 + x * 200, f2: 190, dur: .06, g: a * 1.1, q: .5, off: x }),
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
