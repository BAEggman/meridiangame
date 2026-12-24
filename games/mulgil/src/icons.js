/* 열두 물길의 그림 — 청록산수로 그린 산줄기(첫 화면 · 지도 한가운데), 오행의 꼴, 수문, 상대, 별. 모두 여기서 지은 그림이다. */
'use strict';
// 오행의 꼴(사암진법 · 구리 사람과 같다): 木 곧은 기둥 · 火 세모 · 土 네모 · 金 동그라미 · 水 굽이. 색을 못 가려도 꼴로 안다
const SHAPE = [
  '<rect x="7.5" y="2.5" width="9" height="19" rx="1.2"/>',
  '<path d="M12 2.5l9.5 18h-19z"/>',
  '<rect x="3.5" y="3.5" width="17" height="17" rx="1.2"/>',
  '<circle cx="12" cy="12" r="9"/>',
  '<path d="M2.5 8.5C6 3.5 10 3.5 12 8.5s6 5 9.5 0v8c-3.5 5-7.5 5-9.5 0s-6-5-9.5 0z"/>',
];
const FLAG = (e, cls) => `<svg class="fl f${e}${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${SHAPE[e]}</svg>`;

// ---------- 청록산수의 산 ----------
// 산 하나 = 둥근 봉우리 몇이 겹친 덩이. 위는 석청(파랑), 가운데는 석록(풀빛), 밑은 흙빛이고 금줄로 주름을 넣는다
const n1 = v => +v.toFixed(1);
const lobe = (x, y, w, h, k = 0) => `M${n1(x - w / 2)} ${n1(y)}C${n1(x - w * .52)} ${n1(y - h * .55)} ${n1(x - w * (.3 - k))} ${n1(y - h)} ${n1(x + w * k)} ${n1(y - h)}S${n1(x + w * .52)} ${n1(y - h * .5)} ${n1(x + w / 2)} ${n1(y)}Z`;
const peak = (x, y, w, h, k, tone) => {
  const gold = [.8, .6, .4].map(s => `<path class="gd" d="${lobe(x + w * .02, y, w * s, h * (s + .07), k)}"/>`).join('');
  const pines = Array.from({ length: Math.max(0, Math.round(w / 46)) }, (_, i) => { const px = x - w * .3 + i * w * .6 / Math.max(1, Math.round(w / 46) - 1 || 1), py = y - h * .1; return `<path class="pn" d="M${n1(px)} ${n1(py)}v-6m-4 0c0-4 8-4 8 0zm-1-4c1-4 9-4 10 0z"/>`; }).join('');
  return `<g><path class="mt" fill="url(#${tone})" d="${lobe(x, y, w, h, k)}"/>${gold}${pines}</g>`;
};
const MTDEF = id => `<defs><linearGradient id="${id}a" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1f5f94"/><stop offset=".34" stop-color="#3a8bb0"/><stop offset=".68" stop-color="#5aa886"/><stop offset="1" stop-color="#dcc890"/></linearGradient><linearGradient id="${id}b" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2a7a6b"/><stop offset=".45" stop-color="#4fa283"/><stop offset=".8" stop-color="#9dbd86"/><stop offset="1" stop-color="#e2cf9a"/></linearGradient><linearGradient id="${id}c" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8fb9c4"/><stop offset="1" stop-color="#e6ddc0" stop-opacity=".2"/></linearGradient></defs>`;
// 첫 화면: 산줄기에서 물길 열둘이 갈라져 바다로 내려간다. 해와 달이 양쪽에 뜬다(볕 쪽 · 그늘 쪽)
const HERO = () => {
  const far = [[90, 300, 220, 90], [260, 300, 240, 120], [470, 300, 260, 150], [700, 300, 280, 130], [900, 300, 240, 110], [1080, 300, 220, 90]].map(([x, y, w, h], i) => `<path fill="url(#hrc)" d="${lobe(x, y, w, h, i % 2 ? .04 : -.05)}"/>`).join('');
  const mid = [[60, 344, 190, 104, .02, 'b'], [1140, 344, 190, 110, -.03, 'b'], [215, 350, 210, 150, -.04, 'a'], [985, 350, 210, 156, .04, 'a'], [372, 352, 190, 134, .05, 'b'], [828, 352, 190, 138, -.05, 'b'], [500, 356, 200, 196, -.03, 'a'], [712, 356, 200, 188, .03, 'a'], [606, 360, 190, 236, 0, 'a']];
  const near = [[130, 372, 150, 66, .03, 'b'], [300, 374, 150, 74, -.03, 'a'], [446, 376, 140, 78, .02, 'b'], [574, 378, 130, 92, -.04, 'a'], [664, 378, 130, 84, .04, 'b'], [784, 376, 150, 74, .02, 'a'], [930, 374, 150, 72, -.03, 'b'], [1080, 372, 150, 62, .02, 'a']];
  const rv = Array.from({ length: 12 }, (_, i) => { const L = i < 6, k = L ? i : 11 - i, x0 = L ? 560 - k * 78 : 640 + k * 78, x1 = L ? 470 - k * 112 : 730 + k * 112, s = L ? -1 : 1; return `<path class="rv" style="--i:${k}" d="M${x0} 372C${x0 + s * 14} 388 ${x0 + s * 4} 400 ${n1((x0 + x1) / 2)} 412S${x1 - s * 8} 432 ${x1} 452"/>`; }).join('');
  const wave = Array.from({ length: 7 }, (_, r) => { const y = 474 + r * 34; return `<path class="wv" d="M${-40 + (r % 2) * 30} ${y}${Array.from({ length: 22 }, () => 'q15 -13 30 0t30 0').join('')}"/>`; }).join('');
  return `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${MTDEF('hr')}<rect width="1200" height="700" fill="#f2ead3"/><circle class="sun" cx="628" cy="66" r="25"/><circle class="moon" cx="550" cy="66" r="25"/>${far}<path class="mist" d="M0 306c90-22 190 14 300 0s190-20 300-2 200 12 320-4 180-6 280 6v44H0z"/>${mid.map(([x, y, w, h, k, t]) => peak(x, y, w, h, k, 'hr' + t)).join('')}<path class="mist b" d="M0 366c120-16 210 10 330-2s200-10 290 0 210 12 320-2 170-6 260 4v30H0z"/>${near.map(([x, y, w, h, k, t]) => peak(x, y, w, h, k, 'hr' + t)).join('')}<path class="land" d="M0 372c200-12 420 6 600 2s420-8 600-2v96H0z"/>${rv}<path class="sea" d="M0 450c150-16 300 12 450 0s280-10 400 2 230 4 350-6v254H0z"/><g class="waves">${wave}</g></svg>`;
};
// 지도의 산줄기. 여섯 줄에 봉우리가 하나씩 겹쳐 내려온다. part 0 은 왼쪽 반(음경 쪽에 붙는다) · 1 은 오른쪽 반(양경 쪽) · 없으면 통째로
const RIDGE = part => {
  const W = 80, H = 300, id = 'rg' + (part === undefined ? 'w' : part); let o = '';
  for (let r = 0; r < 7; r++) { const y = 46 + r * 44, x = W / 2 + (r % 2 ? 9 : -9); o += peak(x + (r % 2 ? 13 : -13), y + 6, 46, 44, r % 2 ? -.05 : .05, id + 'b'); o += peak(x, y + 12, 56, 62 - (r % 3) * 5, r % 2 ? .05 : -.05, id + 'a'); }
  return `<svg viewBox="${part === 1 ? 40 : 0} 0 ${part === undefined ? W : 40} ${H}" preserveAspectRatio="none" aria-hidden="true">${MTDEF(id)}${o}</svg>`;
};
// 수문: 두 기둥과 들어 올리는 문
const GATE = '<svg class="gate" viewBox="0 0 60 40" aria-hidden="true"><path class="g0" d="M4 6h8v32H4zM48 6h8v32h-8zM2 2h56v6H2z"/><g class="door"><path class="g1" d="M12 12h36v24H12z"/><path class="g2" d="M18 12v24M24 12v24M30 12v24M36 12v24M42 12v24"/></g></svg>';
const DROP = '<svg class="dr" viewBox="0 0 12 16" aria-hidden="true"><path d="M6 1c3 4 5 6.500 5 9.500a5 5 0 0 1-10 0C1 7.500 3 5 6 1z"/></svg>';
const BOAT = '<svg class="boat" viewBox="0 0 40 26" aria-hidden="true"><path class="b0" d="M2 16h36c-3 6-8 8-18 8S5 22 2 16z"/><path class="b1" d="M19 2v14"/><path class="b2" d="M21 3c8 2 10 7 10 11H21zM17 4C11 6 9 10 8 14h9z"/></svg>';
// 상대: 급마다 다른 모자. 사공 삿갓 · 물길잡이 두건 · 치수관 사모
const FOEF = k => `<svg class="foe" viewBox="0 0 40 40" aria-hidden="true"><path class="rb1" d="M6 40c1-9 7-12 14-12s13 3 14 12z"/><path class="rb2" d="M15 28l5 6 5-6"/><ellipse class="skin" cx="20" cy="19" rx="8.5" ry="10"/><path class="ey" d="M15.5 19h3M21.5 19h3M17.5 24.5c2 1 3 1 5 0"/>${['<path class="straw" d="M20 1L36 15.500c-9-4-23-4-32 0z"/><path class="sl" d="M20 1l-9 13M20 1l9 13M20 1v12"/>', '<path class="hat" d="M10.5 15.500C10 7 14 4 20 4s10 3 9.500 11.500c-6-3-13-3-19 0z"/><path class="hat" d="M28 13l7 6-2 1.500-6-4z"/>', '<path class="hat" d="M11 14.500V9c0-1 1.500-2 3-2V4.500C14 3 26 3 26 4.500V7c1.500 0 3 1 3 2v5.500c-6-2.500-12-2.500-18 0z"/><path class="hat" d="M11 11C5 8 2 9 1.500 11.500S6 14 11 13zM29 11c6-3 9-2 9.500.5S34 14 29 13z"/>'][k]}</svg>`;
const STAR = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l5 11.5 12.5 1.2-9.4 8.3 2.8 12.3L20 29.8 9.1 36.3l2.8-12.300-9.400-8.300L15 14.5z"/></svg>`;
