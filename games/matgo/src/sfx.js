/* 학설 맞고의 소리와 떨림. 패 치는 녹음은 약령시 화투의 것(../hwatu/src/sounds.js · Kenney CC0)을 build.py 가 골라 JU_REC 에 넣는다.
   떨림의 악보도 약령시 화투의 feel.js 를 그대로 쓴다. 소리와 떨림은 같은 박이다. */
'use strict';
Object.assign(JU.FEEL, FEEL);
(() => {
  const S = JU.SFX, R = JU.rec, SLAP = ['slap1', 'slap2', 'slap3', 'slap4'], TAP = ['tap1', 'tap2', 'tap3'], FLIP = ['flip1', 'flip2'], SWEEP = ['sweep1', 'sweep2'], THUD = ['thud1', 'thud2'];
  const hit = (A, t, d, g, rate) => R(A, t + d, SLAP, { g: g * .8, rate }) || S.clack(A, t + d, { g: g * .55, f: 900 * (rate || 1) });
  const tap = (A, t, d, g, rate) => R(A, t + d, TAP, { g: g * .75, rate }) || S.clack(A, t + d, { g: g * .3 });
  const sweep = (A, t, d, g, rate) => R(A, t + d, SWEEP, { g: g * .75, rate }) || S.paper(A, t + d, { g: g * .35 });
  const thud = (A, t, d, g, rate) => R(A, t + d, THUD, { g: g * .85, rate }) || S.thud(A, t + d, { g: g * .7 });
  const tone = (A, t, f, d, dur, type, g, to) => JU.osc(A, t + d, { f, f2: to, dur, type, g: g * .8, a: .008 });
  const coin = (A, t, d, g, i) => S.coin(A, t + d, { g: g * .4, i });
  const up = (A, t, d, fs, gap, dur, type, g) => fs.forEach((f, i) => tone(A, t, f, d + i * gap, dur, type, g));
  Object.assign(S, {
    pick: (A, t) => R(A, t, ['pick'], { g: .4 }) || S.clack(A, t, { g: .25 }),                       // 손패 집기
    slap: (A, t, o) => hit(A, t, 0, (o && o.g) || .9, o && o.rate),                                  // 착: 패를 내리친다
    turn: (A, t) => R(A, t, FLIP, { g: .55 }) || S.paper(A, t, { g: .3 }),                           // 더미에서 뒤집는다
    take: (A, t, o) => { sweep(A, t, 0, (o && o.g) || .5); },                                        // 쓸어 간다
    big: (A, t) => { sweep(A, t, 0, .55); coin(A, t, .12, .8, 1); up(A, t, .06, [659, 784, 988, 1319], .08, .22, 'sine', .11); },
    miss: (A, t) => { thud(A, t, 0, .6); tone(A, t, 196, .03, .28, 'triangle', .13, 110); },          // 헛손질
    knock: (A, t) => { tap(A, t, 0, .6); tap(A, t, .17, .5); },                                      // 고? 스톱?
    go: (A, t, o) => { const n = (o && o.n) || 1, k = Math.pow(1.122, Math.min(3, Math.max(0, n - 3)));
      if (n >= 3) { hit(A, t, 0, .7, .9); hit(A, t, .14, .85, .95); hit(A, t, .26, 1, .8); thud(A, t, .26, 1, .6); tone(A, t, 82, .26, .4, 'sine', .3, 44); tone(A, t, 196 * k, .29, .27, 'sawtooth', .07, 784 * k); hit(A, t, .56, 1, 1.15); coin(A, t, .6, 1, 0); coin(A, t, .76, .8, 2); up(A, t, .58, [784, 1047, 1319, 1568].map(f => f * k), .07, .16, 'triangle', .12); return; }
      hit(A, t, 0, 1, .86); coin(A, t, .13, .8, 0); tone(A, t, n > 1 ? 587 : 523, .06, .1, 'triangle', .13); tone(A, t, n > 1 ? 880 : 784, .16, .25, 'triangle', .13); if (n > 1) { hit(A, t, .09, .8, 1); coin(A, t, .3, .8, 2); } },
    win: (A, t) => { coin(A, t, 0, 1.2, 0); sweep(A, t, .08, .35); coin(A, t, .4, 1, 2); coin(A, t, .52, .9, 3); up(A, t, .1, [523, 659, 784, 1047, 1319], .08, .2, 'triangle', .13); },
    lose: (A, t) => { sweep(A, t, 0, .65, .9); coin(A, t, .22, .5, 0); up(A, t, .1, [392, 330, 262], .14, .25, 'triangle', .12); },
    deal: (A, t) => { R(A, t, ['shuf'], { g: .7 }) || S.fan(A, t, { g: .35 }); for (let i = 0; i < 4; i++) tap(A, t, .66 + i * .075, .4 + i * .05); },
    bak: (A, t) => { hit(A, t, 0, 1, .8); hit(A, t, .16, 1, .92); thud(A, t, .16, 1, .6); tone(A, t, 82, .16, .6, 'sine', .34, 40); [0, .26, .48, .68].forEach((d, i) => coin(A, t, .34 + d, 1.2 - i * .1, i)); sweep(A, t, .4, .45); up(A, t, .34, [784, 988, 1175, 1568, 1976], .08, .18, 'sine', .1); },
    bakMe: (A, t) => { thud(A, t, 0, 1, .6); tone(A, t, 110, 0, .7, 'sine', .3, 38); sweep(A, t, .2, .7, .85); coin(A, t, .36, .5, 0); sweep(A, t, .6, .6, .75); up(A, t, .2, [392, 330, 262, 196], .16, .28, 'triangle', .12); },
    jjok: (A, t) => { hit(A, t, 0, 1, 1.22); R(A, t + .07, ['pick'], { g: .7, rate: 1.5 }); tone(A, t, 1245, .07, .07, 'sine', .16, 2490); coin(A, t, .2, .9, 3); },
    ttadak: (A, t) => { hit(A, t, 0, 1, .94); hit(A, t, .075, 1, 1.1); thud(A, t, .11, .7, .7); tone(A, t, 147, .11, .2, 'sine', .2, 73); sweep(A, t, .29, .55); coin(A, t, .5, 1, 1); up(A, t, .08, [784, 1175], .075, .12, 'triangle', .12); },
    sseul: (A, t) => { sweep(A, t, 0, .9, .8); sweep(A, t, .14, .8, 1.05); JU.nz(A, t, { f: 2600, dur: .42, g: .26, q: .8 }); hit(A, t, .34, 1, .9); coin(A, t, .46, 1, 2); },
    ppeok: (A, t) => { thud(A, t, 0, 1, .72); hit(A, t, 0, .9, .7); thud(A, t, .13, .8, .6); tone(A, t, 196, .02, .55, 'triangle', .2, 62); tone(A, t, 98, .02, .5, 'sine', .28, 41); },
    eat: (A, t) => { hit(A, t, 0, .8, .95); hit(A, t, .09, .9, 1.02); hit(A, t, .18, 1, .86); sweep(A, t, .3, .6); coin(A, t, .46, 1.1, 0); coin(A, t, .7, .9, 2); up(A, t, .3, [523, 659, 784, 1047, 1319], .07, .2, 'sine', .1); },
    shake: (A, t) => { R(A, t, ['shuf'], { g: .7, rate: 1.5 }); for (let i = 0; i < 7; i++) tap(A, t, i * .055, .45 + i * .06, 1.1 + i * .03); hit(A, t, .44, 1, .9); tone(A, t, 330, 0, .42, 'triangle', .1, 880); },
    bomb: (A, t) => { hit(A, t, 0, 1, .86); hit(A, t, .06, 1, .94); hit(A, t, .12, 1, 1.02); thud(A, t, .2, 1, .55); tone(A, t, 110, .2, .75, 'sine', .42, 34); tone(A, t, 70, .2, .5, 'triangle', .25, 30); JU.nz(A, t + .2, { f: 260, dur: .5, g: .4, q: .8 }); JU.nz(A, t + .22, { f: 3200, dur: .22, g: .22, q: .8 }); sweep(A, t, .5, .6); coin(A, t, .68, 1, 0); },
    shakeNo: (A, t) => { thud(A, t, 0, .8); thud(A, t, .12, .6, .8); tone(A, t, 175, .03, .35, 'triangle', .14, 98); },
    oppBig: (A, t) => { hit(A, t, 0, .7, .9); hit(A, t, .08, .6, 1.05); sweep(A, t, .22, .4, .9); tone(A, t, 233, .1, .3, 'triangle', .08, 175); },
    oppBomb: (A, t) => { hit(A, t, 0, .7, .86); hit(A, t, .06, .7, .94); hit(A, t, .12, .7, 1.02); thud(A, t, .2, .8, .55); tone(A, t, 110, .2, .6, 'sine', .3, 34); JU.nz(A, t + .2, { f: 260, dur: .4, g: .24, q: .8 }); },
    robbed: (A, t) => { sweep(A, t, 0, .6, 1.3); tone(A, t, 392, .04, .22, 'triangle', .1, 196); },
  });
})();
