/* 콩팥 물꼬지기 — 이 게임에만 있는 모형. 수송체 · 짐 · 호르몬 · 자물쇠는 콩팥 수비대의 PROPS 를 쓴다. */
const MK = (() => {
  'use strict';
  const mk = S3.make, PI = Math.PI;
  // Na⁺ 기울기: 물빛 비탈 위에 흰 소금 알이 굴러 내려온다(동전은 덱 그림에서 ATP 라서 쓰지 않는다)
  const slope = (() => { const M = mk(); M.slab([[-.3, 0], [.3, 0], [.3, .08], [-.3, .4]], .3, '#4fb4f5', { r: .35 }).slab([[-.3, .4], [.3, .08], [.3, .12], [-.3, .44]], .32, '#c9ecff', { r: .3 }).ball(.1, '#ffffff', { x: -.16, y: .49, n: 12, r: .3 }).ball(.07, '#ffffff', { x: .08, y: .32, n: 10, r: .3 }); return M.done(); })();
  // 삽: 세운 것을 치운다
  const spade = (() => { const M = mk(); M.cyl(.035, .035, .62, '#b9773c', { y: .52, rz: .5, x: -.1, n: 8 }).box(.2, .05, .06, '#8f5628', { x: -.27, y: .8, rz: .5 }).slab([[-.15, 0], [.15, 0], [.13, -.26], [0, -.36], [-.13, -.26]], .04, '#aeb8c4', { x: .09, y: .27, rz: .5, r: .3, m: .6 }); return M.done(); })();
  // 물길 끝의 물꼬(수문). 새기 직전에 한 번 닫힌다. 위에서 내려다보므로 돌림바퀴가 위를 본다
  const gate = (() => { const M = mk(); for (const k of [-1, 1]) M.box(.16, .62, .14, '#8f5628', { z: k * .36, y: .31, round: .03 }); M.box(.2, .12, .92, '#b9773c', { y: .64, round: .04 }).box(.06, .4, .6, '#d79a58', { y: .4, round: .01 }).cyl(.05, .05, .16, '#6d7680', { y: .76, n: 10, r: .4, m: .6 }).ring(.24, .055, '#e2402f', { y: .84, rx: PI / 2, n: 22, k: 8, r: .35 }); for (let i = 0; i < 3; i++) M.box(.44, .04, .055, '#e2402f', { y: .84, ry: i * PI / 3, round: .01, r: .35 }); return M.ball(.08, '#ffd84a', { y: .87, n: 10, r: .3, m: .5 }).done(); })();
  // 키운 단계: 앞에 놓는 금빛 별 둘 · 셋
  const star = (M, x, s) => { const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 - PI / 2, r = i % 2 ? .055 : .12; pts.push([Math.cos(a) * r * s, -Math.sin(a) * r * s]); } return M.slab(pts, .05, '#ffd12e', { x, y: .1, rx: -PI / 2 + .35, r: .25, m: .5, e: .25, bevel: .01 }); };
  const rank = [null, null, 2, 3].map(n => { if (!n) return null; const M = mk(); M.box(n * .25 + .1, .07, .26, n === 3 ? '#8f2f1c' : '#5a3a2c', { y: .04, round: .03 }); for (let i = 0; i < n; i++) star(M, (i - (n - 1) / 2) * .25, 1); return M.done(); });
  // 빠른 배의 돛 · 숨은 것의 대롱 · 열둘을 싣는 큰 배
  const sail = (() => { const M = mk(); M.cyl(.02, .02, .7, '#8f5628', { y: .5, n: 6 }).slab([[0, 0], [.44, .04], [0, .52]], .02, '#ffffff', { x: .02, y: .28, r: .6 }).slab([[-.03, .06], [-.24, .06], [-.03, .42]], .02, '#ff6a4d', { y: .28, r: .6 }); return M.done(); })();
  const pipe = (() => { const M = mk(); M.ring(.2, .045, '#ffffff', { y: .05, rx: PI / 2, n: 18, k: 6, r: .3 }).cyl(.05, .05, .42, '#ffb52e', { y: .22, n: 10, r: .4 }).cyl(.05, .05, .2, '#ffb52e', { x: .08, y: .42, rz: PI / 2, n: 10, r: .4 }).cyl(.062, .062, .05, '#e2402f', { x: .18, y: .42, rz: PI / 2, n: 10, r: .4 }); return M.done(); })();
  const ship = (() => { const M = mk(), L = 1.5, w = .33; M.slab([[-L, -w], [L - .35, -w], [L, 0], [L - .35, w], [-L, w]], .16, '#8f5628', { rx: PI / 2, y: .06, r: .7 }).slab([[-L + .08, -w + .06], [L - .4, -w + .06], [L - .12, 0], [L - .4, w - .06], [-L + .08, w - .06]], .06, '#d79a58', { rx: PI / 2, y: .15, r: .8 }); M.box(.1, .3, w * 2, '#e2402f', { x: -L + .06, y: .22, round: .03 }); for (const k of [-1, 1]) for (let i = 0; i < 5; i++) M.ball(.05, '#ffd84a', { x: -1.1 + i * .5, y: .14, z: k * (w + .01), n: 8, r: .3, m: .6 }); return M.done(); })();
  // ATP 동전(가게의 돈) · 카드 뭉치 · 바람 붙은 카드
  const atp = (() => { const M = mk(); M.cyl(.36, .36, .1, '#ffc531', { y: .4, rx: PI / 2, n: 30, r: .25, m: .6, e: .1 }).cyl(.28, .28, .12, '#ffe08a', { y: .4, rx: PI / 2, n: 26, r: .3, m: .5, e: .1 }); [-.13, 0, .13].forEach((x, i) => M.ball(.075, ['#e2402f', '#ff8a2b', '#e2402f'][i], { x, y: .4 + (i === 1 ? .05 : -.03), z: .07, n: 12, r: .3 })); return M.done(); })();
  const leaf = (M, x, rz, c) => M.box(.42, .58, .04, '#fffdf6', { x, y: .4, z: x * .2, rz, round: .04 }).box(.28, .24, .05, c, { x, y: .46, z: x * .2 + .004, rz, round: .03 });
  const deck = (() => { const M = mk(); leaf(M, -.18, .28, '#3d7bd9'); leaf(M, 0, 0, '#e2402f'); leaf(M, .18, -.28, '#2fae62'); return M.done(); })();
  const quick = (() => { const M = mk(); leaf(M, .1, -.16, '#ffb52e'); for (let i = 0; i < 3; i++) M.box(.3 - i * .05, .05, .04, '#4fb4f5', { x: -.33, y: .24 + i * .16, round: .02 }); return M.done(); })();
  return { slope, spade, gate, rank, sail, pipe, ship, atp, deck, quick };
})();
