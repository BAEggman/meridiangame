/* 콩팥 수비대 — 환자 여섯의 얼굴 · 처방 그림 · 큰 뗏목 · 사구체. props.js 다음에 읽는다. 모두 코드로 빚은 것이고 본뜬 사람은 없다. */
Object.assign(PROPS, (() => {
  'use strict';
  const mk = S3.make, PI = Math.PI, { C, make } = PROPS, black = C.black;

  // ---------- 환자 ---------- ok 면 나은 얼굴
  const FACE = {
    c1: { skin: '#e9dba0', well: '#ffd2ab', gown: '#ffd35e', hair: '#5a3320', cut: 'bowl' }, c2: { skin: '#bcd98f', well: '#ffcfa6', gown: '#8fd9c2', hair: '#2c2622', cut: 'spike' }, c3: { skin: '#f3c9a2', well: '#ffd2ab', gown: '#7fbcf2', hair: '#8a4a1e', cut: 'tail' },
    c4: { skin: '#f4e6dc', well: '#ffcfa6', gown: '#ffffff', hair: '#3b2a20', cut: 'short' }, c5: { skin: '#ff9f86', well: '#ffcfa6', gown: '#c3a6ec', hair: '#b9b4ad', cut: 'side', wide: 1.22 }, c6: { skin: '#f2c59a', well: '#ffd2ab', gown: '#ff9fc0', hair: '#4a2c1a', cut: 'bun' },
  };
  const mouth = (M, y, z, up, w = .1) => M.ring(w, .02, '#8c2f2a', { y: y + (up ? w * .55 : -w * .55), z, arc: PI, rz: up ? PI : 0, n: 14, k: 6, sy: .75 });
  function patient(id, ok) {
    const F = FACE[id], M = mk(), s = ok ? F.well : F.skin, W = F.wide && !ok ? F.wide : 1, hy = .98;
    M.spin([[0, 0], [.33, 0], [.36, .08], [.31, .34], [.2, .52], [.1, .58], [0, .58]].map(p => [p[0] * W, p[1]]), F.gown, { n: 24, r: .95 }); M.ring(.115 * W, .03, '#fff', { y: .56, rx: PI / 2, n: 18, k: 6 }); for (const y of [.16, .32]) M.ball(.022, '#fff', { y, z: (.36 - y * .13) * W, n: 8 });
    M.ball(.4, s, { y: hy, sx: W, sy: .94, n: 26, r: .75 }); for (const k of [-1, 1]) M.ball(.085, s, { x: k * .39 * W, y: hy - .03, n: 10, r: .75 });
    const ez = .352, ex = .14 * W;
    if (ok) for (const k of [-1, 1]) M.ring(.05, .019, black, { x: k * ex, y: hy + .03, z: ez + .012, arc: PI, n: 12, k: 6 }).ball(.055, '#ff9d92', { x: k * .235 * W, y: hy - .1, z: ez - .07, sz: .4, n: 10 });
    else if (id === 'c2') for (const k of [-1, 1]) M.box(.1, .022, .02, black, { x: k * ex, y: hy + .05, z: ez + .02, rz: k * .35, round: .006 }).box(.1, .022, .02, black, { x: k * ex, y: hy + .015, z: ez + .022, rz: k * -.35, round: .006 });
    else if (id === 'c4') for (const k of [-1, 1]) M.ball(.045, black, { x: k * ex, y: hy + .02, z: ez, sz: .5, n: 10, r: .3 }).box(.13, .03, .02, s, { x: k * ex, y: hy + .052, z: ez + .03, rz: k * -.25, round: .006 });
    else for (const k of [-1, 1]) M.ball(.045, black, { x: k * ex, y: hy + .02, z: ez, sz: .5, n: 10, r: .3 }).ball(.014, '#fff', { x: k * ex + .014, y: hy + .036, z: ez + .026, n: 6 }).box(.12, .022, .02, F.hair, { x: k * ex, y: hy + .125, z: ez - .012, rz: k * -.32, round: .006 });
    if (ok) mouth(M, hy - .13, ez + .01, true); else if (id === 'c2') M.ball(.06, '#8c2f2a', { y: hy - .17, z: ez - .02, sz: .4, n: 12 }).ball(.1, s, { x: -.21, y: hy - .12, z: ez - .06, n: 12, r: .75 }).ball(.1, s, { x: .21, y: hy - .12, z: ez - .06, n: 12, r: .75 }); else if (id === 'c3') M.ball(.065, '#8c2f2a', { y: hy - .16, z: ez - .025, sz: .4, n: 12 }).ball(.045, '#ff8f8f', { y: hy - .2, z: ez + .005, sz: .5, n: 10 }); else mouth(M, hy - .15, ez + .005, false, .085);
    // 머리카락
    const H = (r, x, y, z, o) => M.ball(r, F.hair, Object.assign({ x, y, z, n: 12, r: .9 }, o));
    if (F.cut !== 'side') M.ball(.415, F.hair, { y: hy + .07, z: -.075, sx: 1.03 * W, sy: .93, n: 24, r: .9 });
    if (F.cut === 'bowl') for (let i = 0; i < 7; i++) H(.1, (i - 3) * .1, hy + .28 - Math.abs(i - 3) * .025, .27 - Math.abs(i - 3) * .045); if (F.cut === 'spike') for (let i = 0; i < 7; i++) M.cone(.1, .26, F.hair, { x: (i - 3) * .115, y: hy + .4 - Math.abs(i - 3) * .045, z: .06, rz: (i - 3) * -.24, rx: .2, n: 8, r: .9 });
    if (F.cut === 'tail') { for (let i = 0; i < 5; i++) H(.105, (i - 2) * .13, hy + .27 - Math.abs(i - 2) * .03, .25 - Math.abs(i - 2) * .05); H(.15, .36, hy + .3, -.12); H(.12, .47, hy + .14, -.12); H(.08, .5, hy - .02, -.12); } if (F.cut === 'short') for (let i = 0; i < 5; i++) H(.1, (i - 2) * .14, hy + .33 - Math.abs(i - 2) * .05, .2);
    if (F.cut === 'side') for (const k of [-1, 1]) { H(.13, k * .36 * W, hy + .13, -.02); H(.1, k * .39 * W, hy + .02, -.08); } if (F.cut === 'bun') { H(.16, 0, hy + .45, -.04); for (let i = 0; i < 5; i++) H(.1, (i - 2) * .14, hy + .29 - Math.abs(i - 2) * .035, .235 - Math.abs(i - 2) * .045); }
    // 앓는 티와 손에 든 것
    const hand = (x, y, z) => M.ball(.085, s, { x, y, z, n: 10, r: .75 }), sweat = (x, y) => M.ball(.045, '#6cc7ff', { x, y, z: .33, sy: 1.45, n: 8, r: .1 });
    if (id === 'c1') { hand(-.13, ok ? .42 : .24, .36); hand(.13, ok ? .42 : .24, .36); if (!ok) { sweat(-.27, hy + .13); sweat(.29, hy + .05); } }
    if (id === 'c2') { M.cyl(.26, .2, .26, '#5aa9e6', { y: .2, z: .44, n: 20, r: .4 }).ring(.26, .025, '#2f6fae', { y: .33, z: .44, rx: PI / 2, n: 22, k: 6 }); hand(-.27, .3, .44); hand(.27, .3, .44); }
    if (id === 'c3') { M.cyl(.13, .13, .4, '#bfe8ff', { x: .3, y: .42, z: .3, rz: -.2, n: 16, r: .1 }).cyl(.05, .11, .1, '#bfe8ff', { x: .35, y: .66, z: .3, rz: -.2, n: 12, r: .1 }).cyl(.06, .06, .07, '#1f86e0', { x: .366, y: .73, z: .3, rz: -.2, n: 12 }).cyl(.134, .134, .12, '#1f86e0', { x: .3, y: .42, z: .3, rz: -.2, n: 16 }); hand(.2, .34, .42); }
    if (id === 'c4') { M.ring(.372, .05, '#fffdf6', { y: hy + .19, rx: PI / 2 + .13, rz: .12, sx: 1.03, n: 28, k: 8, r: .95 }).ball(.05, ok ? '#fffdf6' : '#d8402f', { x: .17, y: hy + .2, z: .36, sz: .35, n: 10 }).cyl(.075, .075, .2, '#fffdf6', { x: -.27, y: .33, z: .25, rz: .5, n: 12, r: .95 }); hand(-.2, .24, .33); }
    if (id === 'c5') { hand(-.36 * W, .28, .2); hand(.36 * W, .28, .2); if (!ok) for (const k of [-1, 1]) M.ball(.09, '#ffffff', { x: k * .5, y: hy + .42, z: 0, n: 10, r: 1 }).ball(.065, '#ffffff', { x: k * .6, y: hy + .52, z: 0, n: 10, r: 1 }).ball(.045, '#ffffff', { x: k * .43, y: hy + .32, z: .05, n: 8, r: 1 }); }
    if (id === 'c6') { for (const k of [-1, 1]) M.ring(.095, .015, '#6b3fc9', { x: k * ex, y: hy + .025, z: ez + .035, n: 20, k: 6 }); M.box(.09, .015, .015, '#6b3fc9', { y: hy + .035, z: ez + .05, round: .004 }); make.crate(M, { x: 0, y: .14, z: .4, s: .74 }); hand(-.22, .24, .4); hand(.22, .24, .4); if (!ok) sweat(.31, hy + .11); }
    return M.done({ shade: .12, h: .4 });
  }

  // ---------- 처방 그림 ---------- 생물 덱의 물건: 알껍질 방 = α · 베옷 = β · 낫 = 레닌 · 주사기 = 인슐린 · 곤봉 = 글루카곤 · 레몬이 김을 만나 병에 갇힘 = NH₄⁺
  const cards = {
    ia: (() => { const M = mk(); M.spin([[0, 0], [.2, .02], [.34, .2], [.36, .38], [.33, .47], [.3, .47], [.32, .38], [.3, .2], [0, .06]], '#fff8e6', { n: 9, r: .6 }).spin([[0, .5], [.17, .46], [.3, .3], [.34, .14], [.31, .14], [.27, .28], [.15, .42], [0, .46]], '#fff8e6', { x: -.42, y: .12, rz: 1.1, n: 9, r: .6 }); return make.lemon(M, { y: .28, s: 1.15 }).done(); })(),
    ib: (() => { const M = mk(); M.spin([[0, 0], [.3, .02], [.36, .16], [.34, .36], [.26, .48], [.23, .48], [.3, .34], [0, .1]], '#c9ab78', { n: 16, r: 1 }).ring(.25, .035, '#a07c4d', { y: .47, rx: PI / 2, n: 18, k: 6, r: 1 }); for (let i = 0; i < 6; i++) M.box(.02, .3, .012, '#b3925d', { x: Math.sin(i / 6 * PI * 2) * .355, y: .22, z: Math.cos(i / 6 * PI * 2) * .355, ry: i / 6 * PI * 2, round: .003 }); return make.chalk(M, { y: .4 }).done(); })(),
    nh3: (() => { const M = mk(); M.cyl(.27, .27, .5, '#cfeefb', { y: .26, n: 20, r: .08 }).cyl(.13, .25, .12, '#cfeefb', { y: .57, n: 18, r: .08 }).cyl(.12, .12, .13, '#a8703c', { y: .69, n: 12 }).ball(.1, '#ffffff', { x: -.1, y: .92, n: 10, r: 1 }).ball(.13, '#ffffff', { x: .08, y: .98, n: 10, r: 1 }).ball(.08, '#ffffff', { x: .22, y: .86, n: 10, r: 1 }); return make.lemon(M, { y: .06, z: .16, s: .95 }).done(); })(),
    renin: (() => { const M = mk(), pts = []; for (let i = 0; i <= 14; i++) { const a = -.5 + i / 14 * 2.9; pts.push([Math.cos(a) * .42, Math.sin(a) * .42]); } for (let i = 14; i >= 0; i--) { const a = -.5 + i / 14 * 2.9; pts.push([Math.cos(a) * (.3 + i / 14 * .1), Math.sin(a) * (.3 + i / 14 * .1)]); } return M.slab(pts, .05, C.steel, { x: -.02, y: .62, r: .2, m: .8 }).cyl(.055, .065, .44, '#8f5628', { x: .3, y: .2, rz: .22, n: 12 }).ring(.06, .02, C.gold, { x: .345, y: .4, rx: PI / 2, n: 12, k: 6, m: .6 }).done(); })(),
    insulin: mk().cyl(.13, .13, .5, '#e8f7ff', { y: .5, rz: 0, n: 18, r: .08 }).cyl(.11, .11, .26, '#7fd4ff', { y: .4, n: 16, r: .1 }).cyl(.17, .17, .05, '#1f86e0', { y: .76, n: 18 }).cyl(.035, .035, .26, '#8a929c', { y: .9, n: 8, m: .5 }).cyl(.12, .12, .05, '#1f86e0', { y: 1.03, n: 16 }).cyl(.06, .05, .08, '#1f86e0', { y: .22, n: 12 }).cyl(.014, .008, .26, '#c9d2dc', { y: .06, n: 6, m: .8, r: .2 }).done(),
    glucagon: mk().spin([[0, 0], [.07, 0], [.075, .06], [.05, .12], [.07, .34], [.15, .62], [.17, .78], [.13, .9], [0, .94]], '#c98a4a', { rz: -.35, n: 18 }).ring(.115, .02, '#e2402f', { x: .19, y: .47, rx: PI / 2, ry: 0, rz: 0, n: 16, k: 6 }).ring(.155, .02, '#e2402f', { x: .26, y: .66, rx: PI / 2, n: 16, k: 6 }).done(),
    sool: mk().spin([[0, 0], [.15, 0], [.16, .04], [.16, .42], [.13, .54], [.06, .64], [.055, .84], [0, .84]], '#3f9d5c', { x: -.13, n: 20, r: .12 }).cyl(.062, .062, .06, '#d9dde2', { x: -.13, y: .86, n: 12, m: .6 }).cyl(.163, .163, .18, '#fff6e2', { x: -.13, y: .24, n: 20 }).spin([[0, 0], [.08, 0], [.1, .2], [.085, .2], [.07, .03], [0, .03]], '#e8f7ff', { x: .24, z: .1, n: 16, r: .08 }).cyl(.082, .072, .12, '#ffe9a8', { x: .24, y: .1, z: .1, n: 14, r: .1 }).done(),
  };
  const knot = (M, x, y, z, s = 1) => { for (let i = 0; i < 9; i++) M.ring((.3 + (i % 3) * .12) * s, .13 * s, i % 2 ? '#d63a34' : '#c22c2a', { x: x + Math.cos(i * 2.4) * .34 * s, y: y + (i % 3) * .2 * s, z: z + Math.sin(i * 2.4) * .34 * s, rx: i * 1.1, ry: i * .8, n: 18, r: .35 }); return M; };
  // 굵게 들어와 가늘게 나간다. 밧줄로 조인 쪽이 가늘다
  const vessel = side => { const M = mk(); knot(M, 0, .2, 0, .8); const a = side === 'aff', pipe = (k, r, tight) => { M.cyl(r, r, .2, '#e2554c', { x: k * .72, y: .32, rz: PI / 2, n: 18, r: .35 }).cyl(r, r, .16, '#e2554c', { x: k * 1.2, y: .32, rz: PI / 2, n: 18, r: .35 }); if (tight) { M.cyl(r * .4, r * .4, .36, '#a3201c', { x: k * .97, y: .32, rz: PI / 2, n: 12, r: .35 }); for (const d of [-.09, 0, .09]) M.ring(r * .55, .06, '#f2c45a', { x: k * .97 + d, y: .32, ry: PI / 2, n: 16, k: 8 }); M.box(.07, .34, .07, '#f2c45a', { x: k * .97, y: .32 + r * .9, rz: .5, round: .03 }).box(.07, .34, .07, '#f2c45a', { x: k * .97, y: .32 + r * .9, rz: -.5, round: .03 }); } else M.cyl(r, r, .3, '#e2554c', { x: k * .97, y: .32, rz: PI / 2, n: 18, r: .35 }); }; pipe(-1, .29, a); pipe(1, .22, !a); return M.cone(.17, .24, '#fff', { x: -1.5, y: .32, rz: -PI / 2, n: 12 }).cone(.17, .24, '#fff', { x: 1.46, y: .32, rz: -PI / 2, n: 12 }).done(); };
  cards.aff = vessel('aff'); cards.eff = vessel('eff'); cards.coin = PROPS.coin(PROPS.coin(PROPS.coin(mk(), { y: .05, s: 2.4 }), { y: .13, x: .05, s: 2.4 }), { y: .21, x: -.03, s: 2.4 }).done();

  // ---------- 큰 뗏목 ---------- 짐을 실은 채 느리게 온다. 앞(+x)이 나아가는 쪽
  const barge = (() => { const M = mk(); for (let i = 0; i < 7; i++) M.cyl(.12, .12, 2.1 - (i % 2) * .16, i % 2 ? '#a86f3a' : '#bb8046', { z: (i - 3) * .215, y: .1, rz: PI / 2, n: 10 }).cyl(.08, .08, 2.11 - (i % 2) * .16, '#e5b77c', { z: (i - 3) * .215, y: .1, rz: PI / 2, n: 10 }); for (const x of [-.72, .72]) M.box(.09, .07, 1.5, '#7c4f27', { x, y: .23, round: .02 }); for (const [x, z] of [[-.86, -.6], [-.86, .6], [.86, -.6], [.86, .6]]) M.cyl(.05, .06, .5, '#7c4f27', { x, y: .4, z, n: 8 }).ball(.075, C.gold, { x, y: .67, z, n: 10, r: .3, m: .6 }); for (const z of [-.6, .6]) M.cyl(.02, .02, 1.7, C.rope, { y: .52, z, rz: PI / 2, n: 6 }); return M.done({ shade: .2, h: .3 }); })();
  const flag = (() => { const M = mk(); M.cyl(.03, .035, 1.5, '#7c4f27', { x: -.92, y: .95, n: 8 }).ball(.06, C.gold, { x: -.92, y: 1.72, n: 8, r: .3, m: .6 }).slab([[0, 0], [.62, .17], [0, .4]], .03, '#e2402f', { x: -.9, y: 1.22 }); return M.done(); })();
  // 사구체: 보먼주머니(나무 그릇) 속의 붉은 실뭉치
  const bowl = mk().spin([[0, 0], [.9, .02], [1.18, .3], [1.24, .7], [1.1, .74], [1.02, .36], [.8, .14], [0, .1]], '#d79a58', { n: 26, r: .8 }).done({ shade: .18, h: .4 }), tuft = knot(mk(), 0, .42, 0, .92).done();
  // 알부민: 음전하 표를 단 노란 덩이
  const albumin = mk().ball(.17, '#ffe08a', { y: .17, sx: 1.25, n: 14, r: .5 }).ball(.11, '#ffd04a', { x: .15, y: .24, n: 10, r: .5 }).box(.14, .035, .03, black, { y: .18, z: .165, round: .006 }).done();
  return { patient, FACE, cards, barge, flag, bowl, tuft, albumin };
})());
