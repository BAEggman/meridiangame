/* 족보 품평회 — 그림. 카드의 눈금 · 도우미 표지 · 교배 도해(16칸 · 4칸 · 막대 · 네모)를 모두 SVG 로 그린다(밖에서 가져온 그림 없음).
   도해는 CORE.GEN 과 같은 규칙(GEN.ONE · GEN.TWO)으로 칸마다 색을 칠한다 — 그림의 칸 수가 곧 족보의 비율이다. */
(function (root) {
  'use strict';
  const K = '#2a2030';
  const C = root.CORE, D = root.DATA, H = D.HANDS;
  const sv = (w, h, body, cls) => `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" class="${cls || ''}" aria-hidden="true" font-family="'Noto Sans KR',sans-serif">${body}</svg>`;
  const T = (s, x, y, size, fill, o) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${(o && o.w) || 700}" text-anchor="${(o && o.a) || 'middle'}" dominant-baseline="central" fill="${fill || K}">${s}</text>`;
  // 위 · 아래 첨자: X^A → X<tspan>A</tspan>
  const sup = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\^(.)/g, '<tspan baseline-shift="super" font-size="72%">$1</tspan>').replace(/_(\d)/g, '<tspan baseline-shift="sub" font-size="72%">$1</tspan>');

  // ── 카드 눈금 색(같은 눈금은 늘 같은 색이라 손패에서 한눈에 찾는다)
  const TONE = { 1: '#efe8d8', 2: '#bfe3d6', 3: '#a6d99c', 4: '#f6d77a', 5: '#f3c79c', 6: '#f4a575', 7: '#e79bcb', 8: '#d7b3e8', 9: '#b4a0ef', 10: '#a9b8f0', 12: '#8fc0ef', 13: '#f08f99', 14: '#9fd8e6', 15: '#7fdcc4' };
  const tone = n => TONE[n] || '#ddd';
  // 눈금 n 개: 다섯 칸씩 줄을 짓는 씨앗
  function dots(n, fill) {
    const per = 5, rows = Math.ceil(n / per), w = 70, h = 42, out = [];
    for (let i = 0; i < n; i++) { const r = Math.floor(i / per), c = i % per, inRow = Math.min(per, n - r * per), x = w / 2 + (c - (inRow - 1) / 2) * 13, y = h / 2 + (r - (rows - 1) / 2) * 13; out.push(`<ellipse cx="${x}" cy="${y}" rx="5.2" ry="4.6" fill="${fill}" stroke="${K}" stroke-width="1.6"/><path d="M${x - 2} ${y - 1.6}a2.4 2 0 0 1 2.6-1.2" stroke="#fff" stroke-width="1.3" fill="none" opacity=".8"/>`); }
    return sv(w, h, out.join(''), 'dots');
  }
  // 꼴 표: 검정교배 AB · 집단 Aa · 성별 ♀ ● / ♂ ○
  const sexMark = (s, p) => `<span class="sx ${s === '♀' ? 'f' : 'm'}">${s}</span><span class="ph ${p ? 'on' : 'off'}">${p ? '●' : '○'}</span>`;
  function tag(c) {
    if (c.g && ['AB', 'Ab', 'aB', 'ab'].includes(c.g)) return `<span class="tag t">✕ ${c.g}</span>`;
    if (c.g) return `<span class="tag p">${c.g}</span>`;
    if (c.s) return `<span class="tag s">${sexMark(c.s, c.p)}</span>`;
    return '';
  }
  const dotFill = c => !c.s && !c.g ? tone(c.n) : c.s ? (c.p ? '#c0392b' : '#fff') : c.g && ['AA', 'Aa', 'aa'].includes(c.g) ? ({ AA: '#6b4bb8', Aa: '#b79be8', aa: '#fff' })[c.g] : c.g ? ({ AB: '#6b4bb8', ab: '#fff', Ab: '#e0a040', aB: '#58a6e8' })[c.g] : '#fffaf0';

  // ── 도우미 표지
  const ICON = {
    small: '<circle cx="32" cy="34" r="8" fill="#fffaf0"/><circle cx="16" cy="40" r="5" fill="#fffaf0"/><circle cx="48" cy="40" r="5" fill="#fffaf0"/>',
    big: '<circle cx="32" cy="32" r="18" fill="#b4a0ef"/><path d="M24 26a9 8 0 0 1 9-5" stroke="#fff" stroke-width="3" fill="none"/>',
    call: '<path d="M14 22h26l10 10-10 10H14z" fill="#f2c04d"/><path d="M20 32h18" stroke="#2a2030" stroke-width="4"/>',
    fresh: '<path d="M32 10l6 14 15 1-12 9 4 15-13-8-13 8 4-15-12-9 15-1z" fill="#f2c04d"/>',
    twice: '<circle cx="24" cy="32" r="12" fill="#7fd0a0"/><circle cx="40" cy="32" r="12" fill="#7fd0a0" opacity=".75"/>',
    lethal: '<ellipse cx="32" cy="38" rx="17" ry="12" fill="#f2c04d"/><circle cx="20" cy="27" r="6" fill="#f2c04d"/><circle cx="25" cy="36" r="2.4" fill="#2a2030"/>',
    last: '<path d="M14 50V14h8v36zM26 32l24-18v36z" fill="#e0564a"/>',
    hand: '<rect x="8" y="20" width="14" height="22" rx="3" fill="#fffaf0"/><rect x="25" y="16" width="14" height="22" rx="3" fill="#fffaf0"/><rect x="42" y="20" width="14" height="22" rx="3" fill="#f2c04d"/>',
    toss: '<path d="M14 24h36l-4 28H18z" fill="#a9afc7"/><path d="M10 22h44" stroke="#2a2030" stroke-width="4"/>',
    coin: '<circle cx="32" cy="32" r="18" fill="#f2c04d"/><rect x="26" y="26" width="12" height="12" fill="#7a5a12"/>',
    sixteen: '<g fill="#b4a0ef">' + [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => `<rect x="${12 + c * 10.5}" y="${12 + r * 10.5}" width="9" height="9" ${r === 3 && c === 3 ? 'fill="#fffaf0"' : ''}/>`).join('')).join('') + '</g>',
    tcbox: '<rect x="12" y="16" width="40" height="32" rx="4" fill="#58a6e8"/><path d="M22 24l20 16M42 24L22 40" stroke="#fff" stroke-width="4"/>',
    shape: '<path d="M14 46l12-26 12 26z" fill="#7fdcc4"/><circle cx="46" cy="38" r="9" fill="#f4a575"/>',
    epi: '<rect x="12" y="14" width="40" height="36" rx="4" fill="#3a3340"/><rect x="18" y="20" width="16" height="24" fill="#f2c04d"/>',
    link: '<rect x="10" y="26" width="44" height="12" rx="6" fill="#58a6e8"/><circle cx="22" cy="32" r="5" fill="#fff"/><circle cx="42" cy="32" r="5" fill="#fff"/>',
    pop: '<circle cx="20" cy="26" r="7" fill="#b79be8"/><circle cx="44" cy="26" r="7" fill="#fff"/><circle cx="32" cy="42" r="7" fill="#6b4bb8"/>',
    male: T('♂', 32, 33, 34, '#58a6e8', { w: 900 }),
  };
  const icon = k => sv(64, 64, `<rect x="2" y="2" width="60" height="60" rx="12" fill="#2b3156"/>${ICON[k] || ''}`, 'ico');

  // ── 도해: 무리 색(족보마다 cls 차례)
  const PAL = {
    tc1: ['#c0392b', '#fffaf0'], dom: ['#c0392b', '#fffaf0'], inc: ['#c0392b', '#f4a3b5', '#fffaf0'], lethal: ['#f2c04d', '#8a6a4a'],
    di: ['#f2c04d', '#7fd0a0', '#f6e9a8', '#bfe3c2'], tc4: ['#f2c04d', '#7fd0a0', '#f6e9a8', '#bfe3c2'], comp: ['#8e5cc7', '#fffaf0'], dup: ['#7fdcc4', '#f4a575'],
    rec: ['#3a3340', '#9a6a3a', '#f2c04d'], domep: ['#fffaf0', '#f2c04d', '#5fae5a'], sup: ['#fffaf0', '#c0392b'], add: ['#f4a575', '#f6d77a', '#9fd8e6'],
    cis: ['#f2c04d', '#f2c04d', '#58a6e8', '#58a6e8'], trans: ['#f2c04d', '#f2c04d', '#58a6e8', '#58a6e8'], hw: ['#6b4bb8', '#b79be8', '#fffaf0'],
    criss: ['#c0392b', '#fffaf0'], morgan: ['#c0392b', '#c0392b', '#fffaf0'], sexinf: ['#8a5a2b', '#f6d7b0', '#8a5a2b', '#f6d7b0'],
  };
  const inkOn = f => ['#3a3340', '#8e5cc7', '#c0392b', '#6b4bb8', '#8a5a2b', '#8a6a4a', '#9a6a3a', '#5fae5a'].includes(f) ? '#fff' : K;
  // 16칸(AaBb × AaBb)
  function grid16(id) {
    const gam = [['AB', 1, 1], ['Ab', 1, 0], ['aB', 0, 1], ['ab', 0, 0]], f = C.GEN.TWO[id], pal = PAL[id], s = 34, x0 = 40, y0 = 30, out = [];
    gam.forEach((g, i) => { out.push(T(g[0], x0 + i * s + s / 2, y0 - 13, 14, '#f4f1ea')); out.push(T(g[0], x0 - 18, y0 + i * s + s / 2, 14, '#f4f1ea')); });
    gam.forEach((p, r) => gam.forEach((q, c) => { const k = f(p[1] + q[1], p[2] + q[2]); out.push(`<rect x="${x0 + c * s + 1}" y="${y0 + r * s + 1}" width="${s - 2}" height="${s - 2}" rx="4" fill="${pal[k]}" stroke="${K}" stroke-width="1.5"/>`); }));
    return sv(x0 + 4 * s + 6, y0 + 4 * s + 6, out.join(''), 'dia');
  }
  // 4칸(Aa × Aa) · 2칸(Aa × aa)
  function grid4(id) {
    const pal = PAL[id], s = 52, x0 = 44, y0 = 30, out = [], test = id === 'tc1', cols = test ? [['a', 0]] : [['A', 1], ['a', 0]], rows = [['A', 1], ['a', 0]], A = id === 'lethal' ? 'A^y' : 'A';
    const f = C.GEN.ONE[id === 'tc1' ? 'tc1' : id];
    cols.forEach((g, i) => out.push(T(sup(g[0] === 'A' ? A : 'a'), x0 + i * s + s / 2, y0 - 13, 15, '#f4f1ea')));
    rows.forEach((g, i) => out.push(T(sup(g[0] === 'A' ? A : 'a'), x0 - 18, y0 + i * s + s / 2, 15, '#f4f1ea')));
    rows.forEach((p, r) => cols.forEach((q, c) => {
      const k = f(p[1] + q[1]), x = x0 + c * s + 1, y = y0 + r * s + 1, gt = (p[1] + q[1] === 2 ? A + A : p[1] + q[1] === 1 ? A + 'a' : 'aa');
      if (k === null) out.push(`<rect x="${x}" y="${y}" width="${s - 2}" height="${s - 2}" rx="5" fill="#555" stroke="${K}" stroke-width="1.5"/><path d="M${x + 8} ${y + 8}l${s - 18} ${s - 18}M${x + s - 10} ${y + 8}l${-(s - 18)} ${s - 18}" stroke="#e0564a" stroke-width="4"/>`);
      else out.push(`<rect x="${x}" y="${y}" width="${s - 2}" height="${s - 2}" rx="5" fill="${pal[k]}" stroke="${K}" stroke-width="1.5"/>` + T(sup(gt), x + s / 2 - 1, y + s / 2 - 1, 15, inkOn(pal[k])));
    }));
    return sv(x0 + cols.length * s + 8, y0 + 2 * s + 6, out.join(''), 'dia');
  }
  // 검정교배 4칸(AaBb × aabb)
  function row4(id) {
    const pal = PAL[id], cells = [['AaBb', 1, 1], ['Aabb', 1, 0], ['aaBb', 0, 1], ['aabb', 0, 0]], f = C.GEN.TWO[id] || C.GEN.TWO.tc4, s = 56, x0 = 8, y0 = 34, out = [T('AaBb 의 배우자 × ab', x0 + 2 * s, 12, 13, '#f4f1ea')];
    cells.forEach((c, i) => { const k = f(c[1], c[2]); out.push(`<rect x="${x0 + i * s + 2}" y="${y0}" width="${s - 4}" height="44" rx="5" fill="${pal[k]}" stroke="${K}" stroke-width="1.5"/>` + T(c[0], x0 + i * s + s / 2, y0 + 22, 14, inkOn(pal[k]))); });
    return sv(x0 * 2 + 4 * s, y0 + 52, out.join(''), 'dia');
  }
  // 연관: 네 무리 막대(부모형 금색 · 재조합형 파랑)
  function bars(cards, j) {
    const max = Math.max(...cards.map(c => c.n)), w = 50, x0 = 14, h = 96, y0 = 18, out = [], s = cards.slice().sort((a, b) => b.n - a.n);
    s.forEach((c, i) => { const bh = Math.max(6, h * c.n / max), par = i < 2, x = x0 + i * (w + 10); out.push(`<rect x="${x}" y="${y0 + h - bh}" width="${w}" height="${bh}" rx="4" fill="${par ? '#f2c04d' : '#58a6e8'}" stroke="${K}" stroke-width="1.5"/>` + T(c.n, x + w / 2, y0 + h - bh - 9, 14, '#f4f1ea') + T(c.g, x + w / 2, y0 + h + 14, 15, '#f4f1ea') + T(par ? '부모형' : '재조합', x + w / 2, y0 + h + 32, 12, par ? '#f2c04d' : '#8fc0ef')); });
    return sv(x0 * 2 + 4 * w + 30, y0 + h + 42, out.join(''), 'dia');
  }
  // 하디-바인베르크: 한 변이 p + q 인 네모를 p² · pq · pq · q² 로 나눈다
  function hwSq(p) {
    const q = 1 - p, S = 140, a = S * p, x0 = 30, y0 = 26, out = [], pal = PAL.hw, f2 = v => (Math.round(v * 100) / 100).toString();
    out.push(T('p = ' + f2(p), x0 + a / 2, y0 - 12, 13, '#f4f1ea'), T('q = ' + f2(q), x0 + a + (S - a) / 2, y0 - 12, 13, '#f4f1ea'));
    const R = (x, y, w, h, fill, lab) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${K}" stroke-width="1.5"/>` + (w > 24 && h > 18 ? T(lab, x + w / 2, y + h / 2, 13, inkOn(fill)) : '');
    out.push(R(x0, y0, a, a, pal[0], 'AA p²'), R(x0 + a, y0, S - a, a, pal[1], 'pq'), R(x0, y0 + a, a, S - a, pal[1], 'pq'), R(x0 + a, y0 + a, S - a, S - a, pal[2], 'q²'));
    return sv(x0 + S + 10, y0 + S + 8, out.join(''), 'dia');
  }
  // X 연관 4칸: 어머니 X 둘 × 아버지 X^A · Y
  function xgrid(id) {
    const mom = id === 'criss' ? ['a', 'a'] : ['A', 'a'], s = 60, x0 = 48, y0 = 30, out = [], pal = PAL[id];
    [['X^A', 'A'], ['Y', 'Y']].forEach((g, i) => out.push(T(sup(g[0]), x0 + i * s + s / 2, y0 - 13, 15, '#f4f1ea')));
    mom.forEach((m, r) => { out.push(T(sup('X^' + m), x0 - 20, y0 + r * s + s / 2, 15, '#f4f1ea')); ['A', 'Y'].forEach((f, c) => {
      const dau = f === 'A', on = dau || m === 'A', fill = on ? pal[0] : '#fffaf0', x = x0 + c * s + 1, y = y0 + r * s + 1;
      out.push(`<rect x="${x}" y="${y}" width="${s - 2}" height="${s - 2}" rx="5" fill="${fill}" stroke="${K}" stroke-width="1.5"/>` + T(dau ? '♀' : '♂', x + s / 2 - 1, y + 18, 16, inkOn(fill)) + T(sup(dau ? 'X^' + m + 'X^A' : 'X^' + m + 'Y'), x + s / 2 - 1, y + 40, 13, inkOn(fill)));
    }); });
    return sv(x0 + 2 * s + 8, y0 + 2 * s + 6, out.join(''), 'dia');
  }
  // 종성: Bb × Bb 4칸을 아들 · 딸로 둘
  function sexGrid() {
    const s = 34, out = [], cells = [2, 1, 1, 0];
    [['아들', g => g >= 1], ['딸', g => g === 2]].forEach(([nm, bald], k) => {
      const x0 = 14 + k * 104, y0 = 34; out.push(T(nm, x0 + s, 14, 14, '#f4f1ea'));
      cells.forEach((g, i) => { const x = x0 + (i % 2) * s, y = y0 + Math.floor(i / 2) * s, on = bald(g), fill = on ? '#8a5a2b' : '#f6d7b0'; out.push(`<rect x="${x}" y="${y}" width="${s - 2}" height="${s - 2}" rx="4" fill="${fill}" stroke="${K}" stroke-width="1.5"/>` + T(['bb', 'Bb', 'BB'][g], x + s / 2 - 1, y + s / 2 - 1, 12, inkOn(fill))); });
    });
    return sv(222, 112, out.join(''), 'dia');
  }
  function diagram(id, cards, j) {
    const h = H[id]; if (!h) return '';
    if (h.model === 'two') return grid16(id);
    if (h.model === 'one' || h.model === 'tc1') return grid4(id);
    if (h.model === 'tc2') return row4(id);
    if (h.model === 'link') return bars(cards, j);
    if (h.model === 'hw') return hwSq(j && j.x ? j.x.p : .5);
    if (h.model === 'xlink') return xgrid(id);
    if (h.model === 'sexinf') return sexGrid();
    return '';
  }
  const swatch = (id, i) => `<i class="sw" style="background:${(PAL[id] || [])[i] || '#ddd'}"></i>`;
  // 판 표지(첫 화면)
  const ANTE = {
    1: '<circle cx="24" cy="34" r="11" fill="#c0392b"/><circle cx="42" cy="34" r="11" fill="#fffaf0"/>',
    2: [0, 1].map(r => [0, 1].map(c => `<rect x="${14 + c * 19}" y="${14 + r * 19}" width="17" height="17" rx="3" fill="${['#f2c04d', '#7fd0a0', '#f6e9a8', '#bfe3c2'][r * 2 + c]}"/>`).join('')).join(''),
    3: '<rect x="12" y="14" width="40" height="36" rx="4" fill="#3a3340"/><rect x="18" y="20" width="12" height="24" fill="#f2c04d"/><rect x="34" y="20" width="12" height="24" fill="#9a6a3a"/>',
    4: '<rect x="10" y="20" width="12" height="30" fill="#f2c04d"/><rect x="26" y="20" width="12" height="30" fill="#f2c04d"/><rect x="42" y="40" width="12" height="10" fill="#58a6e8"/>',
    5: T('♀', 22, 33, 26, '#e0564a', { w: 900 }) + T('♂', 44, 33, 26, '#58a6e8', { w: 900 }),
  };
  const ante = i => sv(64, 64, ANTE[i] || '', 'ico');
  root.ART = { tone, dots, tag, dotFill, icon, diagram, swatch, PAL, sup, ante, sexMark };
})(typeof window !== 'undefined' ? window : globalThis);
