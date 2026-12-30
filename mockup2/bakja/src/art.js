/* 활동전위 박자 — 그림(SVG). 그래프 바탕 · 막 띠 · 신경근 접합부 띠 · 차례 띠 · 카드의 작은 도해.
   SVG 글자에서는 위 · 아래 글자(⁺ · ²⁺ · E_K)를 tspan 으로 바꾼다(글꼴에 없는 글자). */
const ART = (() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const up = s => `<tspan class="sup" dy="-0.45em">${s}</tspan><tspan dy="0.45em">\u200b</tspan>`;
  const sx = s => esc(s).replace(/²⁺/g, up('2+')).replace(/⁺/g, up('+')).replace(/⁻/g, up('−')).replace(/E_([A-Za-z]+)/g, (m, a) => `E<tspan class="sub" dy="0.3em">${a}</tspan><tspan dy="-0.3em">\u200b</tspan>`);
  // 그래프의 SVG 크기는 창에 맞춰 바뀐다(size): 글자가 눌리거나 늘어나지 않게 viewBox 를 상자 꼴과 같게 둔다. 띠 그림은 높이 88, 폭 1000(좁은 화면은 420)
  const S = { W: 1000, GH: 300 }, W = 1000, PAD = { t: 16, b: 20, l: 62, r: 8 };
  const size = (w, h) => { S.W = Math.round(w); S.GH = Math.round(h); };
  const AX = {
    mv: { lo: -100, hi: 72, lines: [[60, 'E_Na +60', 'faint'], [30, '+30', ''], [0, '0 mV', 'zero'], [-55, '역치 −55', 'thr'], [-70, '휴지 −70', 'rest'], [-90, 'E_K −90', 'faint']] },
    force: { lo: -8, hi: 108, lines: [[100, '최대', 'faint'], [50, '근육의 힘', ''], [0, '쉼', 'rest']] },
  };
  const Y = (ax, v) => PAD.t + (ax.hi - v) / (ax.hi - ax.lo) * (S.GH - PAD.t - PAD.b);
  // 그래프 바탕: 가로줄과 이름(움직이지 않는 것)
  function axis(kind) {
    const ax = AX[kind];
    return ax.lines.map(([v, t, c]) => `<g class="ax ${c}"><line x1="${PAD.l}" x2="${S.W - PAD.r}" y1="${Y(ax, v).toFixed(1)}" y2="${Y(ax, v).toFixed(1)}"/><text x="${PAD.l - 6}" y="${(Y(ax, v) + 4).toFixed(1)}" text-anchor="end">${sx(t)}</text></g>`).join('');
  }
  // 막 띠: 밖 · 안 · 통로(list 에 든 것만 고르게 놓는다). w = 그림의 폭: 넓으면 1000(이름은 통로 오른쪽), 좁은 화면이면 420(이름은 통로 위 가운데)
  const CH = { na: 'Na⁺ 통로', k: 'K⁺ 통로', pump: 'Na⁺/K⁺ 펌프', cl: 'Cl⁻ 통로' }, POS = {};
  const KEYF = `<style>@keyframes goIn { from { transform: translate(var(--x), 4px); opacity: 1; } to { transform: translate(var(--x), 84px); opacity: 0; } } @keyframes goOut { from { transform: translate(var(--x), 84px); opacity: 1; } to { transform: translate(var(--x), 4px); opacity: 0; } } @keyframes goZero { 0% { transform: translate(var(--x), 10px); opacity: 1; } 50% { transform: translate(var(--x), 30px); } 100% { transform: translate(var(--x), 10px); opacity: 0; } } @keyframes goStop { 0% { transform: translate(var(--x), 4px); opacity: 1; } 60% { transform: translate(var(--x), 22px); } 100% { transform: translate(var(--x), 16px); opacity: 0; } }</style>`;
  function mem(list, w) {
    w = w || W; const nar = w < 700, ks = list || Object.keys(CH), n = ks.length, x0 = nar ? 82 : 170, x1 = nar ? w - 46 : w - 230, l0 = nar ? 34 : 72;
    ks.forEach((k, i) => { POS[k] = Math.round(n > 1 ? x0 + (x1 - x0) * i / (n - 1) : (x0 + x1) / 2); });
    const lip = () => { let s = ''; for (let x = l0; x < w - 4; x += 18) s += `<circle cx="${x}" cy="33" r="5"/><circle cx="${x}" cy="55" r="5"/>`; return s; };
    const side = nar ? `<text x="4" y="38" class="side">밖</text><text x="4" y="60" class="side">안</text>` : `<text x="14" y="16" class="side">밖</text><text x="14" y="84" class="side">안(세포)</text>`;
    return `<svg viewBox="0 0 ${w} 88" class="mem${nar ? ' narrow' : ''}" aria-hidden="true">${KEYF}${side}
<g class="lip">${lip()}</g><rect x="${l0 - 8}" y="38" width="${w - l0 + 4}" height="12" class="tail"/>
${ks.map(k => { const x = POS[k]; return `<g class="ch c-${k}" data-ch="${k}"><rect x="${x - 22}" y="24" width="44" height="40" rx="10"/><rect x="${x - 6}" y="24" width="12" height="40" class="pore"/><text x="${nar ? x : x + 30}" y="16" class="nm"${nar ? ' text-anchor="middle"' : ''}>${sx(CH[k])}</text><g class="flow"></g><text x="${x}" y="50" class="x" text-anchor="middle">✕</text></g>`; }).join('')}</svg>`;
  }
  // 이온 알갱이: dir 'in'(밖 → 안) · 'out'(안 → 밖) · 'zero'(제자리) · 'stop'(막힘)
  function flow(ion, dir) {
    const lab = { na: 'Na⁺', k: 'K⁺', cl: 'Cl⁻' }[ion] || '';
    return [0, 1, 2].map(i => `<g class="ion ${dir} d${i}" style="--x:${POS[ion] !== undefined ? POS[ion] + (i - 1) * 4 : 0}px"><circle cx="0" cy="0" r="8"/><text x="0" y="4" text-anchor="middle">${sx(lab.replace(/[⁺⁻]/, ''))}</text></g>`).join('');
  }
  // 신경근 접합부 띠: ① 분비 ② 수용체 ③ 분해. 좁은 화면(w 420)에서는 세 단계만 크게
  function nmj(w) {
    w = w || W;
    if (w < 700) return `<svg viewBox="0 0 ${w} 88" class="nmj narrow" aria-hidden="true"><path d="M8 2 h${w - 16} v14 h-${w - 16} z" class="term"/>${[0, 1, 2, 3].map(i => `<circle cx="${150 + i * 26}" cy="${10 + (i % 2) * 3}" r="5" class="ves"/>`).join('')}<rect x="8" y="72" width="${w - 16}" height="14" rx="5" class="mus"/>
${[['① 분비', 72], ['② 수용체', 210], ['③ 분해', 348]].map(([t, x], i) => `<g class="step s${i}" data-step="${i}"><rect x="${x - 64}" y="28" width="128" height="32" rx="16"/><text x="${x}" y="50" text-anchor="middle">${t}</text><text x="${x}" y="50" class="who" text-anchor="middle"></text></g>`).join('')}<path d="M137 44 h7 m-4 -4 l4 4 l-4 4 M275 44 h7 m-4 -4 l4 4 l-4 4" class="arr"/></svg>`;
    return `<svg viewBox="0 0 ${w} 88" class="nmj" aria-hidden="true">
<path d="M70 6 h300 q30 0 30 22 v6 h-360 z" class="term"/><text x="90" y="22" class="nm">운동신경 말단</text>
${[0, 1, 2, 3].map(i => `<circle cx="${250 + i * 28}" cy="${20 + (i % 2) * 6}" r="7" class="ves"/>`).join('')}
<rect x="40" y="64" width="${w - 60}" height="22" rx="6" class="mus"/><text x="${w - 30}" y="80" class="nm" text-anchor="end">근육(근섬유막)</text>
${[0, 1, 2, 3, 4].map(i => `<path d="M${470 + i * 26} 64 v-8 m-6 0 h12" class="rec"/>`).join('')}
<g class="aChE"><path d="M760 48 l14 10 m0 -10 l-14 10" /><circle cx="756" cy="46" r="4"/><circle cx="756" cy="60" r="4"/></g>
${[['① 분비', 210], ['② 수용체', 520], ['③ 분해', 790]].map(([t, x], i) => `<g class="step s${i}" data-step="${i}"><rect x="${x - 95}" y="36" width="190" height="24" rx="12"/><text x="${x}" y="53" text-anchor="middle">${t}</text><text x="${x}" y="53" class="who" text-anchor="middle"></text></g>`).join('')}</svg>`;
  }
  // 차례 띠(흥분-수축 연결). 좁은 화면(w 420)에서는 지금 자리 둘레의 셋만 보이고 양쪽에 … 를 둔다
  const lines = t => t.replace('근소포체 ', '근소포체|').replace('근섬유막 ', '근섬유막|').replace(' 수용체', '|수용체').replace('종판 ', '종판|').split('|');
  const box = (t, x, y, bw, bh, cls) => { const ls = lines(t); return `<g class="box${cls}"><rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="10"/>${ls.map((l, k) => `<text x="${x + bw / 2}" y="${y + bh / 2 + (ls.length === 1 ? 5 : k * 18 - 4)}" text-anchor="middle">${sx(l)}</text>`).join('')}</g>`; };
  function chain(items, lit, w) {
    w = w || W;
    if (w < 700) {
      const n = items.length, a = Math.max(0, Math.min(lit - 1, n - 3)), cw = (w - 32) / 3;
      return `<svg viewBox="0 0 ${w} 88" class="chain narrow" aria-hidden="true">${a > 0 ? '<text x="2" y="50" class="more">…</text>' : ''}${[0, 1, 2].map(j => { const i = a + j, x = 16 + j * cw; return box(items[i], x + 4, 14, cw - 20, 60, (i <= lit ? ' on' : '') + (i === lit + 1 ? ' next' : '')) + (j < 2 ? `<path d="M${x + cw - 14} 44 l10 0 m-4 -4 l4 4 l-4 4" class="ar"/>` : ''); }).join('')}${a + 3 < n ? `<text x="${w - 16}" y="50" class="more">…</text>` : ''}</svg>`;
    }
    const cw = (w - 30) / items.length;
    return `<svg viewBox="0 0 ${w} 88" class="chain" aria-hidden="true">${items.map((t, i) => { const x = 15 + i * cw; return box(t, x + 4, 14, cw - 20, 60, (i <= lit ? ' on' : '') + (i === lit + 1 ? ' next' : '')) + (i < items.length - 1 ? `<path d="M${x + cw - 15} 44 l10 0 m-4 -4 l4 4 l-4 4" class="ar"/>` : ''); }).join('')}</svg>`;
  }
  // 카드의 차례 도해: 두 줄(앞 넷 → 뒤 넷, 뒤 줄은 오른쪽에서 왼쪽으로)이라 글자가 작아지지 않는다
  function chainPic(items) {
    const per = Math.ceil(items.length / 2), bw = 104, g = 14, bh = 50, Wp = per * bw + (per - 1) * g + 20, at = i => { const row = i < per ? 0 : 1, col = row ? per - 1 - (i - per) : i; return [10 + col * (bw + g), row ? 82 : 8]; };
    return `<svg viewBox="0 0 ${Wp} 140" class="pic chain" aria-hidden="true">${items.map((t, i) => { const [x, y] = at(i), nx = i < items.length - 1 ? at(i + 1) : null; let ar = ''; if (nx) ar = nx[1] !== y ? `<path d="M${x + bw / 2} ${y + bh + 3} v18 m-4 -5 l4 5 l4 -5" class="ar"/>` : nx[0] > x ? `<path d="M${x + bw + 2} ${y + bh / 2} h${g - 4} m-4 -4 l4 4 l-4 4" class="ar"/>` : `<path d="M${x - 2} ${y + bh / 2} h-${g - 4} m4 -4 l-4 4 l4 4" class="ar"/>`; return box(t, x, y, bw, bh, ' on') + ar; }).join('')}</svg>`;
  }
  // 카드의 작은 그래프 하나
  function mini(segs, v0, w, h, kind, o) {
    const ax = AX[kind], pts = CORE.path(segs, v0, w, h, ax.lo, ax.hi, 90), yy = v => (h - (v - ax.lo) / (ax.hi - ax.lo) * h).toFixed(1);
    return `<g transform="translate(${o.x || 0},${o.y || 0})">${kind === 'mv' ? `<line x1="0" x2="${w}" y1="${yy(-55)}" y2="${yy(-55)}" class="thr"/><line x1="0" x2="${w}" y1="${yy(-70)}" y2="${yy(-70)}" class="rest"/>` : ''}${o.ghost ? `<polyline points="${CORE.path(o.ghost, v0, w, h, ax.lo, ax.hi, 90).join(' ')}" class="gh"/>` : ''}<polyline points="${pts.join(' ')}" class="tr"/>${o.t ? `<text x="${w / 2}" y="${h + 16}" text-anchor="middle" class="cap">${sx(o.t)}</text>` : ''}</g>`;
  }
  const AP = [[.3, null], [.8, -55, 'out'], [1, 30, 'io'], [1, -80, 'io'], [1.2, -70, 'out'], [.3, null]];
  const PIC = {
    ap: () => `<svg viewBox="0 0 420 150" class="pic">${mini(AP, -70, 400, 120, 'mv', { x: 10, y: 6 })}
<text x="150" y="46" class="lab" text-anchor="end">탈분극</text><text x="232" y="40" class="lab">재분극</text><text x="296" y="128" class="lab">과분극</text><text x="18" y="96" class="lab">역치</text>
<text x="132" y="72" class="il in" text-anchor="end">${sx('Na⁺')} ↓ 들어옴</text><text x="262" y="82" class="il out">${sx('K⁺')} ↑ 나감</text></svg>`,
    tox: () => { const N = [[.3, null], [.8, -55, 'out'], [1, 30, 'io'], [1, -80, 'io'], [1, -70, 'out']]; return `<svg viewBox="0 0 450 132" class="pic">${mini(N, -70, 130, 96, 'mv', { x: 8, y: 6, t: '정상' })}${mini([[.3, null], [.8, -55, 'out'], [1.6, -70, 'out'], [1.4, null]], -70, 130, 96, 'mv', { x: 158, y: 6, t: 'TTX · 리도카인', ghost: N })}${mini([[.3, null], [.8, -55, 'out'], [1, 30, 'io'], [2, 0, 'lin'], [.8, -70, 'out']], -70, 130, 96, 'mv', { x: 308, y: 6, t: 'TEA', ghost: N })}</svg>`; },
    nmj: () => `<svg viewBox="0 0 450 120" class="pic"><rect x="10" y="8" width="430" height="26" rx="8" class="term"/><text x="225" y="26" text-anchor="middle" class="cap">운동신경 말단 → 틈 → 근육</text>
${[['① 분비', '보툴리눔 · 파상풍(억제성 뉴런)', 80], ['② 수용체', '쿠라레', 225], ['③ 분해', '사린', 370]].map(([a, b, x]) => `<g><rect x="${x - 68}" y="46" width="136" height="30" rx="15" class="stp"/><text x="${x}" y="66" text-anchor="middle" class="lab">${a}</text><text x="${x}" y="96" text-anchor="middle" class="cap">${sx(b)}</text></g>`).join('')}<text x="80" y="114" text-anchor="middle" class="cap dim">이완 · 강직</text><text x="225" y="114" text-anchor="middle" class="cap dim">이완 마비</text><text x="370" y="114" text-anchor="middle" class="cap dim">떨림 뒤 마비</text></svg>`,
    chain: () => chainPic(DATA.CHAIN),
    nernst: () => { const X = v => 20 + (v + 100) / 230 * 410; return `<svg viewBox="0 0 450 118" class="pic"><line x1="20" x2="430" y1="50" y2="50" class="axl"/>${[[-90, 'E_K'], [-60, 'E_Cl'], [60, 'E_Na'], [120, 'E_Ca']].map(([v, t]) => `<g><line x1="${X(v)}" x2="${X(v)}" y1="40" y2="60" class="tk"/><text x="${X(v)}" y="34" text-anchor="middle" class="lab">${sx(t)}</text><text x="${X(v)}" y="76" text-anchor="middle" class="cap">${v > 0 ? '+' : '−'}${Math.abs(v)}</text></g>`).join('')}
<circle cx="${X(-70)}" cy="50" r="7" class="vm"/><text x="${X(-70)}" y="94" text-anchor="middle" class="cap">막전위 −70</text><path d="M${X(-70) - 10} 50 L${X(-90) + 4} 50" class="arw k"/><path d="M${X(-70) + 10} 50 L${X(60) - 6} 50" class="arw na"/><text x="225" y="113" text-anchor="middle" class="cap">${sx('Na⁺ 은 E_Na 쪽으로(들어옴) · K⁺ 은 E_K 쪽으로(나감)')}</text></svg>`; },
  };
  const pic = k => PIC[k] ? PIC[k]() : '';
  return { S, size, PAD, AX, Y, sx, axis, mem, flow, nmj, chain, pic };
})();
