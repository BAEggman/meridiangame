/* 육종가의 추리 — 그림(SVG). 빛풀 · 구름쥐 · 퍼넷 사각형 · 배우자 비례 사각형 · 염색체 위 유전자 자리.
   숫자는 모두 core 의 셈에서 온다(그림이 따로 셈하지 않는다). */
const ART = (() => {
  const C = CORE, D = DATA;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // SVG 글자의 위 · 아래 첨자(글꼴에 없는 글자를 쓰지 않는다): Xᴬ → X 와 위의 A
  const tx = s => esc(s).replace(/X([ᴬᵃ])/g, (m, a) => `X<tspan baseline-shift="super" font-size="0.7em">${a === 'ᴬ' ? 'A' : 'a'}</tspan>`).replace(/₁/g, '<tspan baseline-shift="sub" font-size="0.7em">1</tspan>').replace(/₂/g, '<tspan baseline-shift="sub" font-size="0.7em">2</tspan>');
  const GLOW = '#ffd84a', DUSK = '#6b6580', LEAF = '#5fae4a';
  const TWOC = { AB: '#f2c04d', Ab: '#e39b3a', aB: '#9a94b8', ab: '#635c7c' };      // 두 유전자 무리의 색(빛남은 노랑 계열 · 뾰족 잎은 진하게)
  const MONOC = { A: '#f2c04d', a: '#6b6580' };
  const SILVER = '#e8f0ff', FUR = '#9b7656', MARK = '#e07a12';      // MARK: 풀이에서 짚는 칸의 굵은 테

  // ---------- 빛풀 ----------
  function herb(a, o = {}) {
    const s = o.size || 64, fl = a.flower ? D.COL[a.flower] : a.glow ? GLOW : DUSK, core = a.flower ? '#f7e27a' : a.glow ? '#fff7c2' : '#3e3a4c';
    const petals = [0, 72, 144, 216, 288].map(d => { const r = d * Math.PI / 180; return `<circle cx="${(32 + 7.5 * Math.sin(r)).toFixed(1)}" cy="${(22 - 7.5 * Math.cos(r)).toFixed(1)}" r="6.2" fill="${fl}" stroke="#0003" stroke-width=".8"/>`; }).join('');
    const leaf = a.leaf === 'sharp' ? '<path d="M32 55 Q20 43 8 49 Q19 59 32 55Z" fill="#4c9a3c"/><path d="M32 47 Q44 35 56 41 Q45 52 32 47Z" fill="#4c9a3c"/>'
      : `<ellipse cx="21" cy="52" rx="11" ry="6.5" transform="rotate(-24 21 52)" fill="${LEAF}"/><ellipse cx="43" cy="45" rx="11" ry="6.5" transform="rotate(24 43 45)" fill="${LEAF}"/>`;
    const halo = a.glow && !a.flower ? '<circle cx="32" cy="22" r="21" fill="#ffe27a" opacity=".22"/><circle cx="32" cy="22" r="15" fill="#ffe27a" opacity=".35"/>' : '';
    const q = o.q ? '<circle cx="53" cy="11" r="9" fill="#1b1826" stroke="#f2c04d" stroke-width="2"/><text x="53" y="15.5" text-anchor="middle" font-size="13" font-weight="900" fill="#f2c04d">?</text>' : '';
    return `<svg viewBox="0 0 64 72" width="${s}" height="${s * 72 / 64}" aria-hidden="true">${halo}<path d="M32 70 C30 58 34 46 32 30" stroke="#3f7a32" stroke-width="3.2" fill="none" stroke-linecap="round"/>${leaf}${petals}<circle cx="32" cy="22" r="4.4" fill="${core}"/>${q}</svg>`;
  }
  // ---------- 구름쥐 ----------
  function mouse(sex, trait, o = {}) {
    const s = o.size || 64, tail = trait ? SILVER : FUR, mark = sex === 'm' ? ['♂', '#58a6e8'] : ['♀', '#f08aa8'];
    return `<svg viewBox="0 0 76 60" width="${s}" height="${s * 60 / 76}" aria-hidden="true">${trait ? '<path d="M14 40 C2 34 2 18 12 12" stroke="#cfe0ff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".35"/>' : ''}<path d="M14 40 C2 34 2 18 12 12" stroke="${tail}" stroke-width="4.5" fill="none" stroke-linecap="round"/><ellipse cx="36" cy="40" rx="22" ry="14" fill="#b9a89a"/><circle cx="56" cy="30" r="11" fill="#c9b8aa"/><circle cx="52" cy="19" r="6" fill="#d9a7a0" stroke="#b9a89a" stroke-width="2"/><circle cx="60" cy="28" r="2" fill="#2a2030"/><circle cx="67" cy="32" r="2.2" fill="#e07a80"/>${trait ? '<path d="M8 10 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2z" fill="#fff"/>' : ''}<text x="70" y="56" style="text-anchor:end" font-size="15" font-weight="900" fill="${mark[1]}">${mark[0]}</text></svg>`;
  }
  const icon = (c, size) => c.sex ? mouse(c.sex, c.t, { size }) : herb(c.art, { size });

  // 풀이 그림은 viewBox 그대로 1.4 배로 펴고 창 크기(--u)를 따라 커진다. 좁은 창에서는 .dg 의 max-width 로 줄어든다
  const dgW = w => `width:calc(${w} * 1.4 * var(--u, 1px))`;

  // ---------- 퍼넷 사각형(칸마다 같은 크기) ----------
  // o.top · o.left: [{ t 배우자, s 밑글 }] · o.cell(i, j) → { t, f 색, k 글 색, mark 굵은 테 } · o.lab 위 · 왼쪽 이름
  function grid(o) {
    const cw = o.cw || 58, ch = o.ch || 38, L = 64, T = 40, W = L + cw * o.top.length + 4, H = T + ch * o.left.length + 4;
    let s = `<svg class="dg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="${dgW(W)}" role="img" aria-label="${esc(o.aria || '퍼넷 사각형')}">`;
    if (o.lab) s += `<text x="${L + cw * o.top.length / 2}" y="15" class="gl">${tx(o.lab[0])}</text><text x="6" y="${T + 6}" class="gl" style="text-anchor:start">${tx(o.lab[1])}</text>`;
    o.top.forEach((g, j) => { s += `<text x="${L + cw * j + cw / 2}" y="${T - (g.s ? 16 : 8)}" class="gh">${tx(g.t)}</text>`; if (g.s) s += `<text x="${L + cw * j + cw / 2}" y="${T - 4}" class="gs">${tx(g.s)}</text>`; });
    o.left.forEach((g, i) => { s += `<text x="${L - 8}" y="${T + ch * i + ch / 2 + (g.s ? -1 : 5)}" class="gh" style="text-anchor:end">${tx(g.t)}</text>`; if (g.s) s += `<text x="${L - 8}" y="${T + ch * i + ch / 2 + 12}" class="gs" style="text-anchor:end">${tx(g.s)}</text>`; });
    o.left.forEach((_, i) => o.top.forEach((_, j) => { const c = o.cell(i, j), x = L + cw * j, y = T + ch * i;
      s += `<rect x="${x + 1}" y="${y + 1}" width="${cw - 2}" height="${ch - 2}" rx="5" fill="${c.f}" stroke="${c.mark ? MARK : '#0005'}" stroke-width="${c.mark ? 3.5 : 1}"${c.dash ? ' stroke-dasharray="4 3"' : ''}/><text x="${x + cw / 2}" y="${y + ch / 2 + (c.t2 ? -2 : 4)}" class="gc" fill="${c.k || '#1b1826'}">${tx(c.t)}</text>${c.t2 ? `<text x="${x + cw / 2}" y="${y + ch / 2 + 11}" class="gs" fill="${c.k || '#1b1826'}">${tx(c.t2)}</text>` : ''}`; }));
    return s + '</svg>';
  }
  // ---------- 배우자 비례 사각형: 칸의 넓이 = 그 짝의 확률 ----------
  function prop(o) {
    const W = o.w || 260, top = o.top, left = o.left, H = o.h || (left.length > 1 ? W : 64), L = 44, T = 34, sx = top.reduce((a, g) => a + g[1], 0), sy = left.reduce((a, g) => a + g[1], 0);
    let s = `<svg class="dg" viewBox="0 0 ${L + W + 4} ${T + H + 4}" width="${L + W + 4}" height="${T + H + 4}" style="${dgW(L + W + 4)}" role="img" aria-label="${esc(o.aria || '배우자 비례 사각형')}">`;
    let x = L; top.forEach(([g, p]) => { const w = W * p / sx; if (w > 11) s += `<text x="${x + w / 2}" y="${T - 18}" class="gh"${w < 22 ? ' style="font-size:10px"' : ''}>${g}</text><text x="${x + w / 2}" y="${T - 5}" class="gs">${w < 30 ? '' : C.pc(p)}</text>`; x += w; });
    let y = T; left.forEach(([g, p], i) => { const h = H * p / sy; if (h > 14 && left.length > 1) s += `<text x="${L - 6}" y="${y + h / 2 + 4}" class="gh" style="text-anchor:end">${g}</text>`; let x2 = L;
      top.forEach(([g2, p2], j) => { const w = W * p2 / sx, c = o.cell(i, j); s += `<rect x="${x2 + .5}" y="${y + .5}" width="${Math.max(0, w - 1)}" height="${Math.max(0, h - 1)}" fill="${c.f}" stroke="${c.mark ? MARK : '#0006'}" stroke-width="${c.mark ? 3.5 : 1}"${c.dash ? ' stroke-dasharray="4 3"' : ''}/>`; if (w > 26 && h > 18) s += `<text x="${x2 + w / 2}" y="${y + h / 2 + 4}" class="gc">${c.t}</text>`; x2 += w; });
      y += h; });
    if (left.length === 1) s += `<text x="${L - 6}" y="${T + H / 2 + 4}" class="gh" style="text-anchor:end">${left[0][0]}</text>`;
    return s + '</svg>';
  }
  // ---------- 염색체 위 유전자 자리(두 상동 염색체) ----------
  function chromo(arr, r, o = {}) {
    const k = 4.2, d = Math.max(16, Math.round(r * 100 * k)), x1 = 34, bar = (y, a, b, sep) => sep
      ? `<rect x="14" y="${y}" width="58" height="16" rx="8" class="ch"/><text x="${x1 + 9}" y="${y + 12.5}" class="gk">${a}</text><rect x="${100}" y="${y}" width="58" height="16" rx="8" class="ch ch2"/><text x="${129}" y="${y + 12.5}" class="gk">${b}</text>`
      : `<rect x="14" y="${y}" width="${x1 + d + 30}" height="16" rx="8" class="ch"/><line x1="${x1 + 9}" y1="${y}" x2="${x1 + 9}" y2="${y + 16}" class="lc"/><line x1="${x1 + 9 + d}" y1="${y}" x2="${x1 + 9 + d}" y2="${y + 16}" class="lc"/><text x="${x1 + 9}" y="${y + 30}" class="gk">${a}</text><text x="${x1 + 9 + d}" y="${y + 30}" class="gk">${b}</text>`;
    const W = arr === 'ind' ? 172 : x1 + d + 60, H = arr === 'ind' ? 64 : 104;
    let s = `<svg class="dg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="${dgW(W)}" role="img" aria-label="${esc(C.ARR[arr])}">`;
    if (arr === 'ind') s += bar(8, 'A', 'B', 1) + bar(36, 'a', 'b', 1) + `<text x="86" y="62" class="gs">다른 염색체</text>`;
    else { const [t1, t2, b1, b2] = arr === 'cis' ? ['A', 'B', 'a', 'b'] : ['A', 'b', 'a', 'B']; s += bar(6, t1, t2) + bar(52, b1, b2) + `<text x="${x1 + 9 + d / 2}" y="${H - 2}" class="gs">${Math.round(r * 100)} cM</text>`; }
    return s + '</svg>';
  }

  // ---------- 판마다의 풀이 그림 ----------
  const phTwo = k => (k.slice(0, 2).includes('A') ? 'A' : 'a') + (k.slice(2).includes('B') ? 'B' : 'b');
  function solve(P) {
    const d = P.def, t = P.truth, out = [];
    if (d.kind === 'mono') {
      const g = t.split('');
      out.push(['검정교배 · ' + t + ' × aa', grid({ top: g.map(x => ({ t: x })), left: [{ t: 'a' }], lab: [t + ' 의 배우자', 'aa'], cell: (i, j) => { const k = [g[j], 'a'].sort().join(''); return { t: k, f: MONOC[k.includes('A') ? 'A' : 'a'], k: k.includes('A') ? '#1b1826' : '#fff' }; } })]);
      if (P.res.self1) out.push(['자가수분 · ' + t + ' × ' + t, grid({ top: g.map(x => ({ t: x })), left: g.map(x => ({ t: x })), cell: (i, j) => { const k = [g[j], g[i]].sort().join(''); return { t: k, f: MONOC[k.includes('A') ? 'A' : 'a'], k: k.includes('A') ? '#1b1826' : '#fff' }; } })]);
      return out;
    }
    if (d.kind === 'two' || d.kind === 'map') {
      const gm = C.gam2(t.arr, t.r), top = ['AB', 'Ab', 'aB', 'ab'].map(k => [k, gm[k]]), rec = t.arr === 'ind' ? [] : C.RECOMB[t.arr];
      out.push(['염색체 위의 A 와 B', chromo(t.arr, t.r)]);
      if (d.kind === 'two' || d.ask === 'dist' || P.res.test2) out.push(['검정교배: 칸의 넓이 = F₁ 배우자의 몫 (점선 = 재조합형)', prop({ top, left: [['ab', 1]], cell: (i, j) => ({ f: TWOC[top[j][0]], t: top[j][0], dash: rec.includes(top[j][0]) }) })]);
      if (d.kind === 'map' && d.ask !== 'dist') out.push(['자가수분: ab × ab 칸 = aabb', prop({ w: 230, top, left: top, cell: (i, j) => { const k = C.mate({ [top[i][0]]: 1 }, { [top[j][0]]: 1 }), g = Object.keys(k)[0], ph = phTwo(g); return { f: TWOC[ph], t: '', mark: i === 3 && j === 3 }; } })]);
      return out;
    }
    if (d.kind === 'epi') {
      const gs = ['AB', 'Ab', 'aB', 'ab'], ph = C.PHEN.epi(t), pure = D.EPI[t].follow.kind === 'pure';
      const f2 = grid({ cw: 46, ch: 32, top: gs.map(x => ({ t: x })), left: gs.map(x => ({ t: x })), lab: ['F₁ 배우자', ''], cell: (i, j) => { const g = Object.keys(C.mate({ [gs[i]]: 1 }, { [gs[j]]: 1 }))[0]; return { t: g, f: D.COL[ph(g)], mark: pure && g.slice(0, 2) === 'AA' }; } });
      const tc = grid({ cw: 50, ch: 32, top: gs.map(x => ({ t: x })), left: [{ t: 'ab' }], cell: (i, j) => { const g = Object.keys(C.mate({ [gs[j]]: 1 }, { ab: 1 }))[0]; return { t: g, f: D.COL[ph(g)] }; } });
      out.push([`F₂ 16칸 · ${D.EPI[t].ratio}${pure ? ' (주황 테 = AA · 흰만 낸다)' : ''}`, f2], ['검정교배 4칸 · F₁ × aabb', tc]);
      return out;
    }
    // 구름쥐: 두 교배의 퍼넷 사각형
    const M = D.SEX[t], gl = (x, sex) => M.link === 'X' ? (x === 'Y' ? 'Y' : 'X' + (x === 'A' ? 'ᴬ' : 'ᵃ')) : M.link === 'mt' ? (x === 'M' ? '은빛 미토' : '보통 미토') : x;
    for (const c of ['ma', 'fe']) {
      const [dad, mom] = C.parents(t, c);
      if (M.link === 'mt') { out.push([D.CROSS[c].n, grid({ cw: 110, top: [{ t: '어머니 ' + gl(mom[0]) }], left: [{ t: '자식' }], cell: () => ({ t: mom[0] === 'M' ? '모두 은빛' : '모두 보통', f: mom[0] === 'M' ? SILVER : FUR, k: mom[0] === 'M' ? '#1b1826' : '#fff' }) })]); continue; }
      const top = mom.map(x => ({ t: gl(x) })), left = dad.map(x => ({ t: gl(x) }));
      out.push([D.CROSS[c].n + ' (위 = 어머니 · 왼쪽 = 아버지)', grid({ cw: M.link === 'X' ? 66 : 96, ch: M.link === 'X' ? 38 : 44, top, left, cell: (i, j) => {
        const y = dad[i], x = mom[j];
        if (M.link === 'X') { const son = y === 'Y', g = son ? [x] : [x, y].sort(), on = M.ph(son ? 'm' : 'f', g); return { t: son ? gl(x) + 'Y' : g.map(v => gl(v)).join(''), t2: (son ? '아들 ' : '딸 ') + (on ? '은빛' : '보통'), f: on ? SILVER : FUR, k: on ? '#1b1826' : '#fff' }; }
        const g = [x, y].sort(), m = M.ph('m', g), f = M.ph('f', g); return { t: g.join(''), t2: `♂ ${m ? '은빛' : '보통'} · ♀ ${f ? '은빛' : '보통'}`, f: m && f ? SILVER : !m && !f ? FUR : '#c9b4e0', k: m || f ? '#1b1826' : '#fff' };
      } })]);
    }
    return out;
  }
  return { herb, mouse, icon, grid, prop, chromo, solve, TWOC, MONOC, SILVER, FUR, esc };
})();
