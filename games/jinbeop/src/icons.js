/* 사암진법의 그림 — 다섯 깃발(오행마다 색과 꼴이 다르다) · 두 사기 · 침 · 등불 · 밤하늘 · 첫 화면의 진도(陣圖).
   모두 여기서 지은 그림이다. 색은 style.css 의 변수(--e0 ~ --e4)를 쓴다. */
'use strict';
// 오행의 꼴: 木 곧은 기둥 · 火 세모 · 土 네모 · 金 동그라미 · 水 굽이. 색을 못 가려도 꼴로 안다
const SHAPE = [
  '<rect x="7.500" y="2.500" width="9" height="19" rx="1.200"/>',
  '<path d="M12 2.500l9.500 18h-19z"/>',
  '<rect x="3.500" y="3.500" width="17" height="17" rx="1.200"/>',
  '<circle cx="12" cy="12" r="9"/>',
  '<path d="M2.500 8.500C6 3.500 10 3.500 12 8.500s6 5 9.500 0v8c-3.500 5-7.500 5-9.500 0s-6-5-9.500 0z"/>',
];
const FLAG = (e, cls) => `<svg class="fl f${e}${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${SHAPE[e]}</svg>`;
// 본진 깃발: 깃대에 매단 오행의 꼴
const BANNER = e => `<svg class="bn f${e}" viewBox="0 0 34 48" aria-hidden="true"><path class="pole" d="M5 2v45"/><path class="top" d="M5 1l3 5H2z"/><path class="cloth" d="M6 7h25l-5 11.500L31 30H6z"/><g transform="translate(7 9.500) scale(.75)">${SHAPE[e]}</g></svg>`;

// 허깨비: 속이 빈 놈. 배에 구멍이 나서 뒤가 비친다. 실뭉치: 꽉 뭉친 놈. 실이 엉켜 터질 듯하다
const GHOST = '<path class="g1" d="M30 5C18.500 5 11 13.500 11 25v27l5.200-4.600L21 52l4.600-4.600L30 52l4.400-4.600L39 52l4.800-4.600L49 52V25C49 13.500 41.500 5 30 5z"/><path class="g2" d="M12 30c-4 1-7 4-7 8 3 0 6-1 8-3M48 30c4 1 7 4 7 8-3 0-6-1-8-3"/><ellipse class="g3" cx="22.500" cy="20.500" rx="3.600" ry="5"/><ellipse class="g3" cx="37.500" cy="20.500" rx="3.600" ry="5"/><ellipse class="g3" cx="30" cy="30" rx="3.200" ry="4"/><circle class="g4" cx="30" cy="41.500" r="5"/>';
const YARN = '<circle class="y1" cx="30" cy="30" r="23"/><path class="y2" d="M9 24c9-9 29-13 41-4M7.500 32c11-10 32-14 45-3M10 41c8-11 26-17 41-9M18 49c5-9 18-15 33-12M20 9c-6 11-6 28 2 41M31 7c-8 11-9 31-1 46M41 10c-7 10-8 28-2 40"/><path class="y4" d="M50 42c5 2 8 6 4 9s-9 0-7 5"/><path class="y3" d="M15 20l11 5M45 20l-11 5"/><circle class="y5" cx="22" cy="29" r="4"/><circle class="y5" cx="38" cy="29" r="4"/><circle class="y6" cx="23" cy="29.500" r="1.700"/><circle class="y6" cx="37" cy="29.500" r="1.700"/><path class="y3" d="M23 41c4-3.500 10-3.500 14 0"/>';
const FOE = kind => `<svg class="fo ${kind < 0 ? 'heo' : 'sil'}" viewBox="0 0 60 60" aria-hidden="true">${kind < 0 ? GHOST : YARN}</svg>`;
// 솟을 자리의 금 간 바닥 · 「치고 나서 건너갈 곳」 이름표 앞의 점선 화살
const CRACK = '<svg class="crk" viewBox="0 0 64 26" aria-hidden="true"><path d="M32 15L21 3l-6 1M32 15l13-11 6-2M32 15L8 17l-5-4M32 15l24 3 5 5M32 15L22 25M32 15l12 10M21 3l2-3M45 4l-1 6M8 17l3 6M56 18l-3-6"/></svg>';
const DOTS = '<svg class="da" viewBox="0 0 16 10" aria-hidden="true"><path d="M1 5h9" stroke-dasharray="2 2.500"/><path d="M9.500 1.500L14.500 5l-5 3.500"/></svg>';
// 침: 보하면 끝이 밝고(채움) 사하면 속이 빈 대롱(뺌)
const NEEDLE = bu => `<svg class="nd ${bu ? 'bu' : 'xi'}" viewBox="0 0 16 60" aria-hidden="true"><path class="shaft" d="M8 26v33"/><rect class="grip" x="5" y="5" width="6" height="22" rx="1.500"/><path class="coil" d="M5 9h6M5 13h6M5 17h6M5 21h6"/><circle class="head" cx="8" cy="4" r="3.200"/></svg>`;
// 원기 등불
const LAMP = on => `<svg class="lp${on ? '' : ' off'}" viewBox="0 0 30 40" aria-hidden="true"><path class="fire" d="M15 2c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 2-7 7-13z"/><path class="fire2" d="M15 9c2.500 3 3.600 5 3.600 7a3.600 3.600 0 0 1-7.200 0c0-2 1.100-4 3.600-7z"/><path class="dish" d="M3 22h24c0 6-5 9-12 9S3 28 3 22z"/><path class="foot" d="M11 31h8l2 7H9z"/></svg>`;
const STAR = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l5 11.500 12.500 1.200-9.400 8.300 2.800 12.300L20 29.800 9.100 36.300l2.800-12.300-9.400-8.300L15 14.500z"/></svg>`;

// 처방의 모양 하나. 내 줄(가운데)과 네 자리만 남긴 그림이라, 정격은 어느 경이나 같고 승격도 어느 경이나 같다.
// 정격: 어미 줄(바로 위)과 관 줄(두 줄 위). 승격: 관 줄(두 줄 위)과 자식 줄(바로 아래). lab = [본혈 보, 제 혈 보, 본혈 사, 제 혈 사] 에 적을 글
const FORM = (g, lab) => {
  const X = g > 0 ? [176, 176, 128, 128] : [120, 120, 216, 216], Y = g > 0 ? [50, 86, 14, 86] : [14, 66, 102, 66], left = g > 0 ? [0, 0, 1, 1] : [0, 1, 0, 0];
  const own = g > 0 ? 86 : 66, line = `M${X[0]} ${Y[0]}L${X[1]} ${Y[1]}L${X[3]} ${Y[3]}L${X[2]} ${Y[2]}`;
  return `<svg class="form" viewBox="0 0 320 116" aria-hidden="true"><path class="own" d="M20 ${own}h280"/><path class="ln" d="${line}"/>${X.map((x, k) => `<g class="${k < 2 ? 'bu' : 'xi'}" transform="translate(${x} ${Y[k]})"><circle r="11.500"/><text y="4.500" text-anchor="middle">${k < 2 ? '보' : '사'}</text>${lab && lab[k] ? `<text class="lab" x="${left[k] ? -16 : 16}" y="4.500" text-anchor="${left[k] ? 'end' : 'start'}">${lab[k]}</text>` : ''}</g>`).join('')}</svg>`;
};

// 첫 화면의 진도: 멀어지는 표 위에 본진 깃발 다섯과 폐 정격의 네 침
const HEROMAP = () => {
  const n = 5, y0 = 78, W = r => 47 + r * 8.5, yy = r => y0 + r * 21 + r * r * 1.900, xx = (r, c) => 210 + (c - 2.5) * W(r);
  const mid = (r, c) => { const t = .55; return [(xx(r, c) + xx(r, c + 1)) / 2 * (1 - t) + (xx(r + 1, c) + xx(r + 1, c + 1)) / 2 * t, yy(r) * (1 - t) + yy(r + 1) * t]; };
  const cell = (r, c) => `<path class="hc f${c}${r === c ? ' own' : ''}" d="M${xx(r, c).toFixed(1)} ${yy(r).toFixed(1)}L${xx(r, c + 1).toFixed(1)} ${yy(r).toFixed(1)}L${xx(r + 1, c + 1).toFixed(1)} ${yy(r + 1).toFixed(1)}L${xx(r + 1, c).toFixed(1)} ${yy(r + 1).toFixed(1)}z"/>`;
  const at = (r, c, k, w, h, body, vb) => { const [x, y] = mid(r, c), z = (.72 + r * .1) * k; return `<svg x="${(x - w * z / 2).toFixed(1)}" y="${(y - h * z).toFixed(1)}" width="${(w * z).toFixed(1)}" height="${(h * z).toFixed(1)}" viewBox="${vb}" overflow="visible">${body}</svg>`; };
  const inner = s => s.replace(/^<svg[^>]*>|<\/svg>$/g, '');
  const four = [[2, 2], [3, 2], [3, 1], [1, 1]], path = four.map((p, i) => (i ? 'L' : 'M') + mid(p[0], p[1]).map(v => v.toFixed(1)).join(' ')).join('');
  let cells = '', stand = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) cells += cell(r, c);
  [0, 1, 2, 3, 4].forEach(r => stand.push([r, `<g class="bn f${r}">${at(r, r, .82, 34, 48, inner(BANNER(r)), '0 0 34 48')}</g>`]));
  [[0, 2, -1], [2, 0, 1], [1, 4, 1], [4, 1, -1], [3, 3, 1]].forEach(([r, c, k]) => { if (r !== c) stand.push([r, `<g class="fo ${k < 0 ? 'heo' : 'sil'}">${at(r, c, .72, 60, 60, k < 0 ? GHOST : YARN, '0 0 60 60')}</g>`]); });
  four.forEach(([r, c], i) => stand.push([r + .5, `<g class="nd ${i < 2 ? 'bu' : 'xi'}">${at(r, c, .95, 16, 60, inner(NEEDLE(i < 2)), '0 0 16 60')}</g>`]));
  stand.sort((a, b) => a[0] - b[0]);
  return `<svg class="hero" viewBox="0 0 420 270"><circle class="moon" cx="338" cy="44" r="25"/><circle class="shade" cx="348" cy="38" r="22"/><path class="hill" d="M0 92c40-30 70-34 104-14 26-34 60-44 98-14 30-30 66-30 98-4 36-22 76-20 120 14v30H0z"/>${cells}<path class="hln" d="${path}"/>${stand.map(s => s[1]).join('')}</svg>`;
};
