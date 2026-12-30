/* 유전 감별기 — 그림(SVG). 가계도는 교과서 꼴: 네모 = 남자 · 동그라미 = 여자 · 마름모 = 성별 모름 · 칠함 = 환자 · 가운데 점 = 보인자.
   모두 viewBox 로 그려 칸 크기에 맞춰 늘고 준다. */
const ART = (() => {
  const INK = '#2a2030', PAPER = '#fffdf6', RED = '#d9483b', GOLD = '#c98a12', BLUE = '#2f6fb0', GREEN = '#2f8a5a';
  const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svg = (w, h, body, cls) => `<svg class="${cls || 'fig'}" viewBox="0 0 ${w} ${h}" role="img" aria-hidden="true">${body}</svg>`;
  const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" font-size="${o.fs || 12}" font-weight="${o.fw || 700}" fill="${o.c || INK}"${o.cls ? ` class="${o.cls}"` : ''}>${e(s)}</text>`;
  const L = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.c || INK}" stroke-width="${o.w || 2}"${o.dash ? ' stroke-dasharray="4 3"' : ''}/>`;
  // 사람 하나. s: m 남 · f 여 · u 모름 / f: 0 정상 · 1 환자 · c 보인자 · ? 모름 · x 없음
  function P(x, y, s, f, o = {}) {
    const r = 13, fill = f === 1 ? INK : PAPER, dash = f === 'x' ? ' stroke-dasharray="4 3"' : '', st = `fill="${fill}" stroke="${f === 'x' ? '#8a8494' : INK}" stroke-width="2"${dash}`;
    let g = s === 'm' ? `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" ${st}/>` : s === 'f' ? `<circle cx="${x}" cy="${y}" r="${r}" ${st}/>` : `<path d="M${x} ${y - r - 2}L${x + r + 2} ${y}L${x} ${y + r + 2}L${x - r - 2} ${y}Z" ${st}/>`;
    if (f === 'c') g += `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
    if (f === '?') g += T(x, y + 5, '?', { fs: 15 });
    if (f === 'x') g += L(x - 8, y - 8, x + 8, y + 8, { c: '#8a8494' }) + L(x + 8, y - 8, x - 8, y + 8, { c: '#8a8494' });
    if (o.hi) g = `<circle cx="${x}" cy="${y}" r="${r + 7}" fill="none" stroke="${GOLD}" stroke-width="3" stroke-dasharray="5 3"/>` + g;
    if (o.t) g += T(x, y + r + 14, o.t, { fs: 11, fw: 500 });
    if (o.b) { const w = Math.max(26, String(o.b).length * 7.5 + 10), cx = o.bp === 'r' ? x + r + 6 + w / 2 : o.bp === 'l' ? x - r - 6 - w / 2 : o.bp === 'ur' ? x + 8 + w / 2 : x, cy = o.bp === 'r' || o.bp === 'l' ? y : y - r - 15; g += `<rect x="${cx - w / 2}" y="${cy - 9}" width="${w}" height="18" rx="9" fill="${GOLD}"/>` + T(cx, cy + 4, o.b, { fs: 11.5, c: '#fff' }); }
    return g;
  }
  const mate = (x1, x2, y, dbl) => dbl ? L(x1 + 13, y - 3, x2 - 13, y - 3) + L(x1 + 13, y + 3, x2 - 13, y + 3) : L(x1 + 13, y, x2 - 13, y);
  // 부부(x1, x2 · y)에서 아이들(xs · ky)로
  const kids = (x1, x2, y, xs, ky) => { const mx = (x1 + x2) / 2, sy = (y + ky) / 2; return L(mx, y, mx, sy) + L(Math.min(mx, ...xs), sy, Math.max(mx, ...xs), sy) + xs.map(x => L(x, sy, x, ky - 13)).join(''); };

  // 1 · 5판의 가족 기계: 부모와 아들 둘 · 딸 둘. key 가 없으면 아이는 「?」
  function fam(M, key) {
    const fa = M.fam.fa, mo = M.fam.mo, only = M.fam.only, W = 240, H = 150;
    const none = key === 'nomom' || key === 'none';
    const sick = M.fam.word || '환자';
    let b = P(90, 28, 'm', fa ? 1 : 0, { t: fa ? sick : '정상' }) + (none ? P(150, 28, 'f', 'x', { t: '없음' }) : P(150, 28, 'f', mo ? 1 : 0, { t: mo ? sick : '정상' })) + mate(90, 150, 28);
    if (none) return svg(W, H, b + T(120, 112, M.fam.mo ? '그런 여자가 없다' : '', { fs: 13 }));
    const sons = only === 'd' ? [] : [40, 85], daus = only === 's' ? [] : [155, 200];
    if (only === 's') { sons[0] = 95; sons[1] = 145; } if (only === 'd') { daus[0] = 95; daus[1] = 145; }
    const all = sons.concat(daus);
    b += kids(90, 150, 28, all, 108);
    const two = k => k === '1' ? [1, 1] : k === '1/2' ? [1, 0] : [0, 0];
    let sf = ['?', '?'], df = ['?', '?'], sl = '', dl = '';
    if (key) {
      if (M.id === 'nn') { sf = [key === 'none' ? 0 : 1, 0]; df = [key === 'both' ? 1 : 0, 0]; sl = key === 'none' ? '없음' : '나올 수 있음'; dl = key === 'both' ? '나올 수 있음' : '없음'; }
      else if (key.includes(',')) { const [s, d] = key.split(','); sf = two(s); df = two(d); sl = { 1: '모두', '1/2': '절반', 0: '0' }[s]; dl = { 1: '모두', '1/2': '절반', 0: '0' }[d]; }
      else if (only === 's') { sf = two(key); sl = { 1: '모두', '1/2': '절반', 0: '0' }[key]; }
      else if (only === 'd') { df = two(key); dl = { 1: '모두', '1/2': '절반', 0: '0' }[key]; }
    }
    sons.forEach((x, i) => { b += P(x, 108, 'm', sf[i]); }); daus.forEach((x, i) => { b += P(x, 108, 'f', df[i]); });
    if (sons.length) b += T((sons[0] + sons[1]) / 2, 140, '아들 ' + (sl || '?'), { fs: 12 });
    if (daus.length) b += T((daus[0] + daus[1]) / 2, 140, '딸 ' + (dl || '?'), { fs: 12 });
    return svg(W, H, b);
  }
  // 성비 막대
  function sex(key) {
    const H = { eq: [.6, .6], f2: [.4, .8], m: [.9, .08], mo: [.9, 0], rare: [.9, .1], no: [.9, 0] }[key] || [0, 0];
    const bar = (x, v, c, s) => `<rect x="${x}" y="${110 - 90 * v}" width="46" height="${Math.max(1, 90 * v)}" rx="4" fill="${c}"/>` + T(x + 23, 128, s, { fs: 13 });
    return svg(240, 150, L(40, 110, 200, 110) + bar(62, H[0], BLUE, '남자') + bar(132, H[1], RED, '여자') + (key ? '' : T(120, 70, '?', { fs: 30 })));
  }
  // 혈액 · 유전자 검사 결과(5판)
  function tube(M, key) {
    const tb = (x, lab, on) => `<rect x="${x}" y="22" width="26" height="76" rx="12" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><rect x="${x + 3}" y="56" width="20" height="39" rx="9" fill="#e8a6a0"/>` + (on === null ? T(x + 13, 50, '?', { fs: 15 }) : on ? `<rect x="${x + 3}" y="44" width="20" height="8" fill="${RED}"/>` : '') + T(x + 13, 118, lab, { fs: 11.5 });
    if (M.id === 'blood') { const v = key ? { none: [0, 0], one: [1, 0], two: [1, 1] }[key] : [null, null]; return svg(240, 140, tb(70, '아버지', v[0]) + tb(144, '어머니', v[1]) + T(120, 136, key ? '붉은 띠 = 변이' : '', { fs: 10.5, fw: 500 })); }
    if (M.id === 'kids') {
      const dna = (x, lab) => { const k = key; const marks = !k ? '' : k === 'two' ? `<rect x="${x + 8}" y="40" width="8" height="10" fill="${RED}"/><rect x="${x + 8}" y="70" width="8" height="10" fill="${RED}"/>` : k === 'same1' ? `<rect x="${x + 8}" y="40" width="8" height="10" fill="${RED}"/>` : `<rect x="${x + 8}" y="40" width="8" height="10" fill="${lab === '첫째' ? RED : BLUE}"/>`;
        return `<rect x="${x}" y="30" width="24" height="24" rx="4" fill="none" stroke="${INK}" stroke-width="2"/><rect x="${x}" y="62" width="24" height="24" rx="4" fill="none" stroke="${INK}" stroke-width="2"/>` + marks + (k ? '' : T(x + 12, 61, '?', { fs: 14 })) + T(x + 12, 106, lab, { fs: 11.5 }); };
      return svg(240, 130, dna(78, '첫째') + dna(138, '둘째') + T(120, 124, key ? (key === 'diff' ? '빨강 · 파랑 = 서로 다른 염기 변화' : '칸 둘 = 대립유전자 두 벌') : '', { fs: 10.5, fw: 500 }));
    }
    return svg(240, 130, key ? P(95, 60, 'm', 1, { t: '아들' }) + P(145, 60, 'f', 1, { t: '딸' }) : T(120, 70, '?', { fs: 28 }));
  }

  // 지도: order 세 유전자 · d 두 구간의 글(없으면 ?) · 위에 덧붙일 글
  function map(o) {
    const ord = o.order || ['?', '?', '?'], xs = [50, o.wide ? 175 : 150, 300];
    let b = L(30, 60, 320, 60, { w: 5, c: '#b9b0c6' }) + ord.map((g, i) => `<line x1="${xs[i]}" y1="46" x2="${xs[i]}" y2="74" stroke="${INK}" stroke-width="3"/>` + T(xs[i], 40, g, { fs: 16 })).join('');
    const seg = (a, c, s, y) => s ? L(xs[a] + 4, y, xs[c] - 4, y, { c: BLUE, w: 2 }) + T((xs[a] + xs[c]) / 2, y + 16, s, { fs: 12.5, c: BLUE }) : '';
    b += seg(0, 1, o.d1, 86) + seg(1, 2, o.d2, 86) + seg(0, 2, o.all, 114);
    return svg(350, o.all ? 140 : 112, b);
  }

  // 4판 그림
  function cousin(bd, done) {
    const h = (x, y, a) => done ? T(x, y, '1/2', { fs: 11.5, c: RED, a }) : '';      // a 가 내려가는 길마다 1/2
    const b = P(150, 30, 'm', 'c') + T(132, 35, '할아버지 Aa', { a: 'end', fs: 11, fw: 500 }) + P(210, 30, 'f', 0) + T(228, 35, '할머니 AA', { a: 'start', fs: 11, fw: 500 }) + mate(150, 210, 30)
      + kids(150, 210, 30, [100, 260], 96) + h(94, 79, 'end') + h(266, 79, 'start')
      + P(40, 96, 'f', 0, { t: 'AA' }) + P(100, 96, 'm', 0, { t: '아들', b: bd.p1, bp: 'r' }) + mate(40, 100, 96)
      + P(260, 96, 'f', 0, { t: '딸' }) + P(320, 96, 'm', 0, { t: 'AA' }) + mate(260, 320, 96)
      + L(70, 96, 70, 132) + L(70, 132, 150, 132) + L(150, 132, 150, 155) + L(290, 96, 290, 132) + L(290, 132, 210, 132) + L(210, 132, 210, 155)
      + h(144, 148, 'end') + h(216, 148, 'start')
      + P(150, 168, 'f', 0, { t: '사촌', b: bd.c1, bp: 'l' }) + P(210, 168, 'm', 0, { t: '사촌' }) + mate(150, 210, 168, true)
      + L(180, 168, 180, 213) + (done ? T(174, 211, '1/2 × 1/2', { fs: 11.5, c: RED, a: 'end' }) : '') + P(180, 228, 'u', '?', { t: '아이' });
    return svg(360, 264, b);
  }
  function sib(bd, done) {
    const b = P(150, 30, 'm', done ? 'c' : 0, { t: '정상' }) + P(210, 30, 'f', done ? 'c' : 0, { t: '정상' }) + mate(150, 210, 30)
      + kids(150, 210, 30, [120, 200], 100)
      + P(120, 100, 'm', 1, { t: '오빠 aa' }) + P(200, 100, 'f', 0, { t: '나 · 정상', b: bd.x || (done ? 'Aa 2/3' : ''), bp: 'ur', hi: true }) + P(300, 100, 'm', 'c', { t: '배우자 Aa', b: bd.y || (done ? '줌 1/2' : '') }) + mate(200, 300, 100)
      + L(250, 100, 250, 165) + (done ? T(256, 154, '2/3 × 1/2 × 1/2', { fs: 11.5, c: RED, a: 'start' }) : '') + P(250, 180, 'u', '?', { t: '아이' });
    return svg(350, 214, b);
  }
  // P(열성) × Q(우성) 넓이 그림
  function area(bd, done) {
    const X = 70, Y = 34, Wd = 220, Hd = 160, rP = .25, cQ = .75, x1 = X + Wd * cQ, y1 = Y + Hd * rP;
    const cell = (x, y, w, h, on, s) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${on ? '#f6d27a' : PAPER}" stroke="${INK}" stroke-width="1.5"/>` + (!s ? '' : w > 90 ? T(x + w / 2, y + h / 2 + 4, s, { fs: 12 }) : s.split(' ').map((t, i) => T(x + w / 2, y + h / 2 - 3 + i * 14, t, { fs: 11.5 })).join(''));
    let b = cell(X, Y, x1 - X, y1 - Y, false, done ? '둘 다 3/16' : '') + cell(x1, Y, X + Wd - x1, y1 - Y, done, done ? 'P만 1/16' : '')
      + cell(X, y1, x1 - X, Y + Hd - y1, done, done ? 'Q만 9/16' : '') + cell(x1, y1, X + Wd - x1, Y + Hd - y1, false, done ? '없음 3/16' : '');
    const showP = done || bd.P, showQ = done || bd.Q;
    b += T(X - 8, (Y + y1) / 2 + 4, showP ? 'aa 1/4' : 'P ?', { a: 'end', fs: 12, c: RED }) + T(X - 8, (y1 + Y + Hd) / 2 + 4, showP ? 'A_ 3/4' : '', { a: 'end', fs: 12 })
      + T((X + x1) / 2, Y - 10, showQ ? 'B_ 3/4' : 'Q ?', { fs: 12, c: RED }) + T((x1 + X + Wd) / 2, Y - 10, showQ ? 'bb 1/4' : '', { fs: 12 })
      + T(X - 40, Y + Hd + 22, 'P 환자 = aa · Q 환자 = B_', { a: 'start', fs: 11, fw: 500 });
    return svg(320, 220, b);
  }
  function four(bd, done) {
    let b = ['A', 'B', 'C', 'D'].map((g, i) => { const x = 30 + i * 74; return `<rect x="${x}" y="30" width="60" height="16" fill="${GREEN}"/><rect x="${x + 45}" y="30" width="15" height="16" fill="#c7c0d4"/>` + T(x + 30, 22, g + g.toLowerCase() + ' × ' + g + g.toLowerCase(), { fs: 11.5 }) + T(x + 30, 62, '우성 3/4', { fs: 11, fw: 500 }); }).join('');
    if (done) b += T(160, 96, '둘을 고르는 방법 6 가지: AB · AC · AD · BC · BD · CD', { fs: 12 }) + T(160, 118, '한 가지마다 (3/4)² × (1/4)² = 9/256', { fs: 12 });
    else if (bd.ways) b += T(160, 100, '둘을 고르는 방법: ' + bd.ways + ' 가지', { fs: 12 });
    return svg(320, 132, b);
  }
  function bald(bd, done) {
    const cols = [['BB', '1/4'], ['Bb', '1/2'], ['bb', '1/4']], X = 80, cw = 70;
    let b = cols.map(([g, p], i) => T(X + cw * i + cw / 2, 26, g + ' ' + p, { fs: 12.5 })).join('');
    [['아들', [1, 1, 0], bd.son], ['딸', [1, 0, 0], bd.dau]].forEach(([who, on, v], r) => {
      const y = 36 + r * 50; b += T(X - 10, y + 28, who, { a: 'end', fs: 13 });
      on.forEach((o, i) => { const lit = (done || v) && o; b += `<rect x="${X + cw * i + 4}" y="${y}" width="${cw - 8}" height="40" rx="6" fill="${lit ? INK : PAPER}" stroke="${INK}" stroke-width="1.5"/>` + (lit ? T(X + cw * i + cw / 2, y + 25, '대머리', { fs: 11, c: '#fff' }) : ''); });
      if (done || v) b += T(X + cw * 3 + 12, y + 26, (r ? '1/4' : '3/4'), { a: 'start', fs: 13, c: RED });
    });
    return svg(340, 140, b);
  }
  function pen(bd, done) {
    let b = `<rect x="30" y="40" width="280" height="26" fill="#c7c0d4"/><rect x="30" y="40" width="140" height="26" fill="${GREEN}"/>` + T(100, 58, bd.get || done ? 'Aa 받음 1/2' : 'Aa ?', { fs: 12, c: '#fff' }) + T(240, 58, 'aa 1/2', { fs: 12 });
    if (done) b += `<rect x="30" y="80" width="112" height="22" fill="${INK}"/><rect x="142" y="80" width="28" height="22" fill="${PAPER}" stroke="${INK}"/>` + T(86, 96, '드러남 0.8', { fs: 11.5, c: '#fff' }) + T(156, 120, '0.2', { fs: 11 }) + T(250, 96, '= 1/2 × 0.8 = 0.4', { fs: 12.5, c: RED });
    return svg(340, 130, b);
  }
  const figs = { cousin, sib, area, four, bald, pen };
  const calc = (name, bd, done, def) => name === 'map' ? map({ order: ['A', 'B', 'C'], d1: def.map.d1 + ' cM', d2: def.map.d2 + ' cM', all: done ? '양 끝만: 26 %' : '' }) : figs[name](bd || {}, done);
  return { fam, sex, tube, map, calc, P, svg, T, L };
})();
