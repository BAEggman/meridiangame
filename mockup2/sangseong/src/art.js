/* 세포 상성전 — 그림(SVG). 정령 · 상대 · 핵심직관 카드의 도해. 모두 코드로 그린다. */
const ART = (function () {
  const { SLOT } = DATA;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 내 정령: 묶음 번호로 몸꼴 · 귀를 정하고 결의 색을 입힌다. 배에는 묶음의 표
  function mon(no, slot) {
    const S = SLOT[slot] || SLOT[0], k = no % 5, e = no % 3;
    const body = [
      '<ellipse cx="50" cy="58" rx="34" ry="30"/>',
      '<path d="M50 20 C78 20 86 46 84 64 C82 84 66 90 50 90 C34 90 18 84 16 64 C14 46 22 20 50 20Z"/>',
      '<rect x="17" y="27" width="66" height="62" rx="22"/>',
      '<path d="M50 16 C60 34 88 40 84 66 C80 88 62 90 50 90 C38 90 20 88 16 66 C12 40 40 34 50 16Z"/>',
      '<path d="M50 22 L62 34 L82 36 L80 58 L86 74 L66 88 L50 84 L34 88 L14 74 L20 58 L18 36 L38 34Z" stroke-linejoin="round"/>',
    ][k];
    const ears = [
      '<path d="M26 38 L20 14 L40 30Z"/><path d="M74 38 L80 14 L60 30Z"/>',
      '<path d="M40 26 C36 12 28 8 24 12" fill="none" stroke-width="4"/><circle cx="24" cy="12" r="5"/><path d="M60 26 C64 12 72 8 76 12" fill="none" stroke-width="4"/><circle cx="76" cy="12" r="5"/>',
      '<ellipse cx="22" cy="44" rx="9" ry="14" transform="rotate(-25 22 44)"/><ellipse cx="78" cy="44" rx="9" ry="14" transform="rotate(25 78 44)"/>',
    ][e];
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${S.c}" stroke="${S.d}" stroke-width="3">${ears}${body}</g>`
      + `<ellipse cx="50" cy="68" rx="20" ry="15" fill="#fff8" />`
      + `<g fill="#fff" stroke="#2a2030" stroke-width="2"><ellipse cx="38" cy="50" rx="8" ry="9"/><ellipse cx="62" cy="50" rx="8" ry="9"/></g><g fill="#2a2030"><circle cx="40" cy="51" r="4"/><circle cx="64" cy="51" r="4"/></g><g fill="#fff"><circle cx="41.5" cy="49" r="1.6"/><circle cx="65.5" cy="49" r="1.6"/></g>`
      + `<path d="M44 60 Q50 65 56 60" fill="none" stroke="#2a2030" stroke-width="2.5" stroke-linecap="round"/><g fill="#ff6f7a88"><ellipse cx="28" cy="60" rx="5" ry="3"/><ellipse cx="72" cy="60" rx="5" ry="3"/></g>`
      + `<text x="50" y="80" text-anchor="middle" font-size="15" font-weight="900" fill="${S.d}">${esc(DATA.BUNDLES[no].ic)}</text></svg>`;
  }
  // 상대: 뾰족한 몸 · 찡그린 눈. 지금 띤 관찰의 결 색을 입는다(관찰이 바뀌면 색도 바뀐다)
  function foe(seed, slot, boss) {
    const S = SLOT[slot] || SLOT[0], n = 9 + (seed % 4), pts = [];
    for (let i = 0; i < n * 2; i++) { const a = Math.PI * 2 * i / (n * 2) - Math.PI / 2, r = i % 2 ? 30 : 41 + ((seed * 7 + i * 13) % 5); pts.push((50 + Math.cos(a) * r).toFixed(1) + ',' + (54 + Math.sin(a) * r * .92).toFixed(1)); }
    const crown = boss ? '<path d="M30 16 L36 4 L44 14 L50 2 L56 14 L64 4 L70 16Z" fill="#f2c04d" stroke="#7a5a12" stroke-width="2"/>' : '';
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${crown}<polygon points="${pts.join(' ')}" fill="${S.d}" stroke="#1b1826" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="56" r="24" fill="${S.c}" opacity=".55"/>`
      + `<g fill="#fff" stroke="#1b1826" stroke-width="2"><ellipse cx="39" cy="50" rx="8" ry="7"/><ellipse cx="61" cy="50" rx="8" ry="7"/></g><g fill="#1b1826"><circle cx="38" cy="51" r="3.6"/><circle cx="60" cy="51" r="3.6"/></g>`
      + `<path d="M29 39 L46 45 M71 39 L54 45" stroke="#1b1826" stroke-width="4" stroke-linecap="round"/><path d="M40 66 L45 62 L50 66 L55 62 L60 66" fill="none" stroke="#1b1826" stroke-width="3" stroke-linejoin="round"/></svg>`;
  }
  // 허수아비(수련 상대): 말뚝에 짚 몸통. 가슴의 과녁이 지금 관찰의 결 색을 입는다. 치지 않는다
  function dummy(slot) {
    const S = SLOT[slot] || SLOT[0];
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="46" y="60" width="8" height="37" rx="2" fill="#7a5a32" stroke="#1b1826" stroke-width="2.5"/><rect x="10" y="41" width="80" height="8" rx="4" fill="#7a5a32" stroke="#1b1826" stroke-width="2.5"/>`
      + `<path d="M30 38 L70 38 L75 80 L25 80Z" fill="#e3c27a" stroke="#1b1826" stroke-width="3" stroke-linejoin="round"/><path d="M25 80 l4.2 8 l4.2 -8 l4.2 8 l4.2 -8 l4.2 8 l4.2 -8 l4.2 8 l4.2 -8 l4.2 8 l4.2 -8 l4.2 8 l3.8 -8" fill="#e3c27a" stroke="#1b1826" stroke-width="2.5" stroke-linejoin="round"/>`
      + `<circle cx="50" cy="60" r="14" fill="#fff" stroke="#1b1826" stroke-width="2.5"/><circle cx="50" cy="60" r="9" fill="${S.c}" stroke="${S.d}" stroke-width="2"/><circle cx="50" cy="60" r="3" fill="#1b1826"/>`
      + `<circle cx="50" cy="23" r="15" fill="#f0d79a" stroke="#1b1826" stroke-width="3"/><path d="M34 14 L66 14 L60 2 L40 2Z" fill="#8a6a3a" stroke="#1b1826" stroke-width="2.5" stroke-linejoin="round"/><path d="M27 15 H73" stroke="#1b1826" stroke-width="4" stroke-linecap="round"/>`
      + `<path d="M41 21 l5 5 m0 -5 l-5 5 M54 21 l5 5 m0 -5 l-5 5" stroke="#1b1826" stroke-width="2.4" stroke-linecap="round"/><path d="M43 32 Q50 36 57 32" fill="none" stroke="#1b1826" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  }
  const icon = {
    idle: '<svg viewBox="0 0 24 24"><path d="M4 6 H11 L4 14 H11 M14 11 H20 L14 18 H20" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    hit: '<svg viewBox="0 0 24 24"><path d="M4 20 L14 10 M12 4 L20 12 M15 3 L21 9" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>',
    big: '<svg viewBox="0 0 24 24"><path d="M12 2 L14.5 9 L22 9 L16 13.5 L18.5 21 L12 16.5 L5.5 21 L8 13.5 L2 9 L9.5 9Z" fill="currentColor"/></svg>',
    guard: '<svg viewBox="0 0 24 24"><path d="M12 2 L20 5 V11 C20 16 16 20 12 22 C8 20 4 16 4 11 V5Z" fill="currentColor"/></svg>',
    shift: '<svg viewBox="0 0 24 24"><path d="M4 8 H17 M13 4 L17 8 L13 12 M20 16 H7 M11 12 L7 16 L11 20" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    pot: '<svg viewBox="0 0 24 24"><path d="M9 2 H15 V6 L19 12 V19 C19 21 17 22 15 22 H9 C7 22 5 21 5 19 V12 L9 6Z" fill="#ff8aa6" stroke="#5a1a2a" stroke-width="1.6"/><path d="M8 15 H16" stroke="#fff" stroke-width="2"/><path d="M12 11 V19" stroke="#fff" stroke-width="2"/></svg>',
    rest: '<svg viewBox="0 0 48 48"><path d="M8 40 L24 10 L40 40Z" fill="#7fd0a0" stroke="#1b3a2a" stroke-width="2.5"/><path d="M18 40 L24 28 L30 40" fill="#1b3a2a"/><circle cx="37" cy="12" r="5" fill="#f2c04d"/></svg>',
    well: '<svg viewBox="0 0 48 48"><ellipse cx="24" cy="36" rx="16" ry="6" fill="#2a6fb0" stroke="#0b2440" stroke-width="2.5"/><path d="M24 6 C30 16 32 20 32 24 A8 8 0 0 1 16 24 C16 20 18 16 24 6Z" fill="#62b8ff" stroke="#0b2440" stroke-width="2.5"/></svg>',
    box: '<svg viewBox="0 0 48 48"><rect x="7" y="18" width="34" height="22" rx="3" fill="#c98a3c" stroke="#3a240c" stroke-width="2.5"/><rect x="5" y="12" width="38" height="9" rx="3" fill="#e0a85a" stroke="#3a240c" stroke-width="2.5"/><rect x="21" y="12" width="6" height="28" fill="#f2c04d" stroke="#3a240c" stroke-width="2"/></svg>',
  };

  // ---------- 핵심직관 카드의 도해 ----------
  // 글자는 15 단위 이상(카드 폭 360 에서 1:1). 색: 정답 쪽 금색 · 함정 쪽 회색
  const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.fs || 15}" text-anchor="${o.a || 'middle'}" fill="${o.c || '#f4f1ea'}" font-weight="${o.w || 700}">${esc(s)}</text>`;
  const W = (body, h = 150) => `<svg class="dia" viewBox="0 0 360 ${h}" role="img">${body}</svg>`;
  const curve = (f, x0, x1, y0, y1, X, Y) => { let d = ''; for (let i = 0; i <= 60; i++) { const x = x0 + (x1 - x0) * i / 60, y = f(x); d += (i ? 'L' : 'M') + (X(x)).toFixed(1) + ' ' + (Y(y)).toFixed(1); } return d; };
  const dia = {
    3: () => W(`${[['전구체', 20], ['A', 120], ['B', 230]].map(([s, x], i) => `<rect x="${x}" y="${i === 1 ? 26 : 70}" width="${i === 1 ? 70 : 60}" height="${i === 1 ? 84 : 40}" rx="8" fill="${i === 1 ? '#f2c04d' : '#3a4270'}" stroke="#0b0c16" stroke-width="2"/>${T(x + (i === 1 ? 35 : 30), i === 1 ? 74 : 95, s, { c: i === 1 ? '#3a2a08' : '#f4f1ea' })}`).join('')}
      <path d="M82 90 H116" stroke="#f4f1ea" stroke-width="3"/><path d="M194 90 H226" stroke="#e0564a" stroke-width="3" stroke-dasharray="5 4"/>${T(210, 82, '✕', { c: '#ff8a7a', fs: 20 })}
      ${T(155, 20, '막힌 곳 앞: 쌓임', { c: '#ffe9b0' })}${T(262, 132, '뒤: 빔', { c: '#a9afc7' })}${T(300, 60, '효소 결손', { c: '#ff8a7a', fs: 15 })}`),
    10: () => { const sq = (x, y, on) => `<rect x="${x - 11}" y="${y - 11}" width="22" height="22" fill="${on ? '#f2c04d' : '#f4f1ea'}" stroke="#0b0c16" stroke-width="2"/>`, ci = (x, y, on) => `<circle cx="${x}" cy="${y}" r="11" fill="${on ? '#f2c04d' : '#f4f1ea'}" stroke="#0b0c16" stroke-width="2"/>`;
      const fam = (x, dad, mom, kids, title) => `${T(x + 60, 18, title, { c: '#ffe9b0' })}${sq(x + 30, 44, dad)}${ci(x + 90, 44, mom)}<path d="M${x + 41} 44 H${x + 79} M${x + 60} 44 V70 M${x + 20} 70 H${x + 100}" stroke="#f4f1ea" stroke-width="2" fill="none"/>${kids.map(([s, on], i) => { const cx = x + 20 + i * 40; return `<path d="M${cx} 70 V86" stroke="#f4f1ea" stroke-width="2"/>` + (s ? sq(cx, 98, on) : ci(cx, 98, on)); }).join('')}`;
      return W(fam(10, true, false, [[1, 0], [0, 1], [1, 0]], 'X 우성: 아버지 → 딸만') + fam(190, false, true, [[1, 1], [0, 1], [1, 1]], '미토콘드리아: 어머니 → 모두') + T(180, 138, '□ 남 · ○ 여 · 금색 = 환자', { c: '#a9afc7' })); },
    12: () => { const X = s => 40 + s * 30, Y = v => 118 - v * 96, mm = (Km, Vm) => s => Vm * s / (Km + s), key = (x, c, dash, s, dy = 0) => `<path d="M${x} ${162 + dy} H${x + 26}" stroke="${c}" stroke-width="3" ${dash ? 'stroke-dasharray="7 4"' : ''}/>${T(x + 32, 167 + dy, s, { a: 'start', fs: 15, c })}`;
      return W(`<path d="M40 118 H350 M40 118 V14" stroke="#a9afc7" stroke-width="2"/>${T(345, 138, '[S]', { a: 'end', fs: 14, c: '#a9afc7' })}${T(30, 20, 'v', { fs: 14, c: '#a9afc7' })}
        <path d="${curve(mm(1, 1), 0, 10, 0, 1, X, Y)}" stroke="#f4f1ea" stroke-width="3" fill="none"/><path d="${curve(mm(3, 1), 0, 10, 0, 1, X, Y)}" stroke="#f2c04d" stroke-width="3" fill="none" stroke-dasharray="7 4"/><path d="${curve(mm(1, .55), 0, 10, 0, 1, X, Y)}" stroke="#62b8ff" stroke-width="3" fill="none"/>
        ${key(14, '#f4f1ea', 0, '보통')}${key(120, '#f2c04d', 1, '경쟁: 옆으로(Km↑)')}${key(14, '#62b8ff', 0, '비경쟁: 아래로(Vmax↓)', 22)}`, 202); },
    13: () => W(`<path d="M30 70 H330" stroke="#f4f1ea" stroke-width="6" stroke-linecap="round"/>${[['A', 40], ['B', 170], ['C', 320]].map(([s, x]) => `<circle cx="${x}" cy="70" r="14" fill="#f2c04d" stroke="#0b0c16" stroke-width="2"/>${T(x, 76, s, { c: '#3a2a08', fs: 16 })}`).join('')}
      ${T(105, 56, '10 cM')}${T(245, 56, '12 cM')}<path d="M40 100 H320" stroke="#f2c04d" stroke-width="2"/>${T(180, 120, '양 끝 = 10 + 12 = 22 cM', { c: '#ffe9b0' })}${T(180, 142, '양 끝만 세면 20 (이중교차가 빠짐)', { c: '#a9afc7', fs: 14 })}${T(180, 26, '이중교차형에서 혼자 바뀐 B 가 가운데', { fs: 14 })}`),
    14: () => W(`<rect x="40" y="20" width="200" height="110" fill="#3a4270" stroke="#0b0c16" stroke-width="2"/><rect x="200" y="20" width="40" height="110" fill="#62b8ff"/><rect x="40" y="110" width="200" height="20" fill="#62b8ff"/><rect x="200" y="110" width="40" height="20" fill="#e0564a"/>
      ${T(120, 70, 'p² (정상)')}${T(220, 70, '2pq', { fs: 14, c: '#0b2440' })}${T(220, 126, 'q²', { fs: 13 })}${T(250, 40, '보인자 ≈ 2q', { a: 'start', c: '#9fd0ff' })}${T(250, 126, '환자 = q²', { a: 'start', c: '#ff8a7a' })}${T(250, 84, 'q = √(환자)', { a: 'start', c: '#ffe9b0' })}`),
    17: () => W(`<path d="M20 50 H140 C160 50 165 66 180 66 C195 66 200 50 220 50 H340 M20 110 H140 C160 110 165 94 180 94 C195 94 200 110 220 110 H340" stroke="#f4f1ea" stroke-width="3" fill="none"/><rect x="20" y="52" width="120" height="56" fill="#e0564a55"/><rect x="220" y="52" width="120" height="56" fill="#62b8ff33"/>
      ${T(80, 86, '압력↑')}${T(280, 86, '압력↓')}${T(180, 86, '조임', { fs: 14, c: '#ffe9b0' })}${T(80, 34, '앞(수출세동맥 앞 = 사구체)', { fs: 14, c: '#ffb0a6' })}${T(280, 34, '뒤', { fs: 14, c: '#9fd0ff' })}${T(180, 140, '흐름 →', { c: '#a9afc7', fs: 14 })}`),
    19: () => { const chr = (x, top, bot) => `<rect x="${x}" y="40" width="16" height="70" rx="8" fill="#3a4270" stroke="#0b0c16" stroke-width="2"/><rect x="${x + 28}" y="40" width="16" height="70" rx="8" fill="#3a4270" stroke="#0b0c16" stroke-width="2"/>${T(x + 8, 62, top[0])}${T(x + 8, 98, top[1])}${T(x + 36, 62, bot[0])}${T(x + 36, 98, bot[1])}`;
      return W(`${T(90, 24, '상인 AB/ab', { c: '#ffe9b0' })}${chr(68, 'AB', 'ab')}${T(90, 136, 'ab = (1 − r) ÷ 2', { c: '#f2c04d' })}${T(270, 24, '상반 Ab/aB', { c: '#ffe9b0' })}${chr(248, 'Ab', 'aB')}${T(270, 136, 'ab = r ÷ 2', { c: '#62b8ff' })}`); },
    20: () => { const gam = ['AB', 'Ab', 'aB', 'ab'], lab = ['A_B_', 'A_bb', 'aaB_', 'aabb'], col = ['#f2c04d', '#ff9a62', '#62b8ff', '#e9e4d6'], cells = [];
      gam.forEach((g1, r) => gam.forEach((g2, c) => { const A = g1[0] === 'A' || g2[0] === 'A', B = g1[1] === 'B' || g2[1] === 'B', k = A && B ? 0 : A ? 1 : B ? 2 : 3; cells.push(`<rect x="${20 + c * 26}" y="${18 + r * 26}" width="24" height="24" fill="${col[k]}" stroke="#0b0c16"/>`); }));
      return W(`${cells.join('')}${lab.map((s, i) => `<rect x="140" y="${20 + i * 26}" width="14" height="14" fill="${col[i]}"/>${T(160, 32 + i * 26, `${s} ${[9, 3, 3, 1][i]}칸`, { a: 'start', fs: 14 })}`).join('')}${T(300, 30, '검정교배 4칸', { fs: 14, c: '#ffe9b0' })}${lab.map((s, i) => `<rect x="${262 + (i % 2) * 40}" y="${42 + Math.floor(i / 2) * 40}" width="36" height="36" fill="${col[i]}" stroke="#0b0c16"/>`).join('')}${T(300, 140, '꼴마다 1칸씩', { fs: 14, c: '#a9afc7' })}`); },
    22: () => { const X = v => 180 + v * 1.2; return W(`<path d="M30 80 H340" stroke="#a9afc7" stroke-width="2"/>${[-120, -60, 0, 60, 120].map(v => `<path d="M${X(v)} 74 V86" stroke="#a9afc7" stroke-width="2"/>${T(X(v), 104, (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v), { fs: 14, c: '#a9afc7' })}`).join('')}
      <circle cx="${X(-60)}" cy="80" r="8" fill="#62b8ff"/>${T(X(-60), 60, 'Cl⁻ −60', { c: '#9fd0ff' })}<circle cx="${X(120)}" cy="80" r="8" fill="#f2c04d"/>${T(X(120) - 10, 60, 'Ca²⁺ +120', { c: '#ffe9b0' })}${T(180, 132, 'E = (60 ÷ z) × log(밖 ÷ 안) · 단위 mV', { fs: 14 })}`); },
    23: () => { const X = i => 40 + i * 290; return W(`<path d="M40 30 L330 90" stroke="#ff8a7a" stroke-width="3"/><path d="M40 66 H330" stroke="#62b8ff" stroke-width="3" stroke-dasharray="7 4"/>${T(36, 34, '34', { a: 'end', fs: 14, c: '#ff8a7a' })}${T(336, 96, '15', { a: 'start', fs: 14, c: '#ff8a7a' })}${T(336, 70, '24', { a: 'start', fs: 14, c: '#9fd0ff' })}
      ${T(110, 24, '미는 힘(정수압)', { c: '#ffb0a6', fs: 14 })}${T(260, 58, '당기는 힘(교질삼투압)', { c: '#9fd0ff', fs: 14 })}${T(90, 120, '동맥단 +10 여과', { c: '#ffe9b0' })}${T(280, 120, '정맥단 −9 재흡수', { c: '#9fd0ff' })}${T(185, 145, '모세혈관 →', { fs: 14, c: '#a9afc7' })}`); },
    25: () => { const X = p => 40 + p * 2.8, Y = s => 128 - s * 100, sat = p50 => p => p ** 2.7 / (p ** 2.7 + p50 ** 2.7);
      return W(`<path d="M40 128 H350 M40 128 V18" stroke="#a9afc7" stroke-width="2"/>${T(345, 145, 'PO₂', { a: 'end', fs: 14, c: '#a9afc7' })}
        <path d="${curve(sat(27), 0, 110, 0, 1, X, Y)}" stroke="#f4f1ea" stroke-width="3" fill="none"/><path d="${curve(sat(40), 0, 110, 0, 1, X, Y)}" stroke="#ff8a7a" stroke-width="3" fill="none"/><path d="${curve(sat(16), 0, 110, 0, 1, X, Y)}" stroke="#62b8ff" stroke-width="3" fill="none"/>
        ${T(150, 112, '오른쪽: CO₂ · H⁺ · 열 · 2,3-BPG', { a: 'start', c: '#ffb0a6', fs: 14 })}${T(48, 30, '왼쪽: CO · 태아 헤모글로빈', { a: 'start', c: '#9fd0ff', fs: 14 })}`); },
  };
  return { mon, foe, dummy, icon, dia: no => dia[no] ? dia[no]() : '' , has: no => !!dia[no] };
})();
