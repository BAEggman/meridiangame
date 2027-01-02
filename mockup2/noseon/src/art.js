/* 대사 노선도 — 그림. 노선도(SVG 선 · 이름표 + 그 위의 역 단추), 효소 역 장면과 그래프(미카엘리스-멘텐 · 라인위버-버크 · 용량-반응), 보기의 작은 그래프. */
const ART = (() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tw = (s, fs) => [...String(s)].reduce((w, ch) => w + (/[\u3131-\uD7A3]/.test(ch) ? 1 : /[\s·]/.test(ch) ? .38 : .62) * fs, 0);      // 글자 폭 어림
  const d = pts => 'M' + pts.map(p => p.join(' ')).join(' L');
  const LV = { up: '↑', down: '↓', norm: '=' };
  function labelAt(M, ln) {
    const [, pts, o = {}] = ln;
    if (o.lab) return o.lab;
    if (o.in && M.ctr) { const [a, b] = pts, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = M.ctr[0] - mx, dy = M.ctr[1] - my, L = Math.hypot(dx, dy); return [mx + dx / L * o.in, my + dy / L * o.in + 6, 'middle']; }
    let best = 0, at = null;
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len > best) { best = len; at = [a, b]; } }
    const [a, b] = at; return a[1] === b[1] ? [(a[0] + b[0]) / 2, a[1] - 16, 'middle'] : [a[0] + 16, (a[1] + b[1]) / 2 + 6, 'start'];
  }
  const pillAt = ln => { const [, pts, o] = ln; return o.pill === 'a' ? pts[0] : pts[pts.length - 1]; };
  function badge(x, y, lv, note) {
    const c = lv === 'up' ? 'up' : lv === 'down' ? 'down' : 'norm';
    return `<g class="bdg ${c}"><circle cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y + 7}" font-size="20">${LV[lv] || '?'}</text>${note ? `<text class="nt" x="${x + 20}" y="${y + 6}" font-size="14">${esc(note)}</text>` : ''}</g>`;
  }
  // 노선도 하나. s = { lv 대사물마다 ↑↓ · cut 닫힌 역/전원 · show 보일 우회로 · alt 우회로 이름 · mk 검사표 · tk 역마다 표 · can 누를 수 있는 것 · picked 맞힌 것 · guide 화살표 · bad 방금 틀린 것 · peek 해 보는 중인 것(따라 풀기) }
  function board(M, s) {
    s = s || {}; const H = M.h, lv = s.lv || {}, cut = s.cut || new Set(), can = s.can || new Set(), picked = s.picked || new Set(), mk = s.mk || {};
    const lines = M.ln.concat(...(s.show || []).map(k => (M.alt || {})[k] || []));
    let svg = '', top = '';
    for (const pk in M.p || {}) { const P = M.p[pk], off = cut.has(pk); for (const e of P.to) { const E = M.e[e]; svg += `<path class="pw${off ? ' off' : ''}" d="${d([P.at, E.at])}"/>`; } }
    for (const ln of lines) {
      const [m, pts, o = {}] = ln, l = lv[m] || 'norm', cls = `ln lv-${l}${o.spill ? ' spill' : ''}${o.dash ? ' dash' : ''}`;
      svg += `<path class="${cls}" d="${d(pts)}" style="--c:${M.c}"/>`;
      if (l !== 'down' && !(o.spill && l !== 'up')) svg += `<path class="fl lv-${l}${o.spill ? ' spill' : ''}" d="${d(pts)}"/>`;
    }
    for (const ln of lines) {
      const [m, , o = {}] = ln, name = m === 'bpg23' && s.alt ? s.alt : M.m[m].n, mark = mk[m], l = lv[m];
      if (o.pill) { const [x, y] = pillAt(ln), w = tw(name, 19) + 22; top += `<g class="pill${o.spill ? ' spill' : ''} lv-${l || 'norm'}"><rect x="${x - w / 2}" y="${y - 17}" width="${w}" height="34" rx="17"/><text x="${x}" y="${y + 7}" font-size="19">${esc(name)}</text></g>`; if (mark || (s.lv && l && l !== 'norm')) top += badge(x + w / 2 + 6, y - 18, mark ? mark[0] : l, mark && mark[1]); continue; }
      const [x, y, an] = labelAt(M, ln), w = tw(name, 18);
      top += `<text class="lab lv-${l || 'norm'}" x="${x}" y="${y}" text-anchor="${an}" font-size="18">${esc(name)}</text>`;
      if (mark || (s.lv && l && l !== 'norm')) { const bx = an === 'middle' ? x + w * .54 + 16 : an === 'start' ? x + w * 1.08 + 20 : x - w * 1.08 - 20; top += badge(bx, y - 7, mark ? mark[0] : l, mark && mark[1]); }
    }
    const pos = at => `left:${at[0] / 10}%;top:${at[1] / H * 100}%`;
    let btns = '';
    for (const e of Object.keys(M.e).filter(k => !M.e[k].auto)) {
      const E = M.e[e], on = can.has(e), dead = cut.has(e) || Object.keys(M.p || {}).some(p => cut.has(p) && M.p[p].to.includes(e)), cls = `st lab-${E.lab || 's'}${dead ? ' cut' : ''}${picked.has(e) ? ' got' : ''}${s.guide === e ? ' guide' : ''}${s.bad === e ? ' bad' : ''}${s.peek === e ? ' peek' : ''}`;
      const inner = `<i></i><b>${esc(E.n)}${s.tk && s.tk[e] ? `<span class="tk">${s.tk[e]}</span>` : ''}</b>`;      // 표는 이름표 아래에 붙인다(선 위의 글과 겹치지 않게)
      btns += on ? `<button class="${cls}" data-act="st" data-id="${e}" data-k="st-${e}" style="${pos(E.at)}" aria-label="${esc(E.f || E.n)}">${inner}</button>` : `<span class="${cls} still" style="${pos(E.at)}">${inner}</span>`;
    }
    for (const pk in M.p || {}) {
      const P = M.p[pk], on = can.has(pk), cls = `pwr lab-${P.lab || 'e'}${cut.has(pk) ? ' cut' : ''}${picked.has(pk) ? ' got' : ''}${s.guide === pk ? ' guide' : ''}${s.bad === pk ? ' bad' : ''}${s.peek === pk ? ' peek' : ''}`, inner = `<i></i><b>${esc(P.n)}</b>`;
      btns += on ? `<button class="${cls}" data-act="st" data-id="${pk}" data-k="st-${pk}" style="${pos(P.at)}" aria-label="${esc(P.f || P.n)}">${inner}</button>` : `<span class="${cls} still" style="${pos(P.at)}">${inner}</span>`;
    }
    return `<div class="board" style="--ar:1000/${H};--c:${M.c}"><svg viewBox="0 0 1000 ${H}" aria-hidden="true">${svg}${top}</svg>${btns}</div>`;
  }

  // ---------- 그래프 ----------
  // 한 칸: [x0, y0, w, h] 안에 xr · yr 범위로 선들을 그린다
  function plot(box, xr, yr, curves, o) {
    const [X, Y, W, Hh] = box, sx = x => X + (x - xr[0]) / (xr[1] - xr[0]) * W, sy = y => Y + Hh - (y - yr[0]) / (yr[1] - yr[0]) * Hh, ox = o && o.left ? X : sx(Math.max(xr[0], Math.min(xr[1], 0))), oy = sy(Math.max(yr[0], Math.min(yr[1], 0)));
    let g = `<rect class="gbox" x="${X}" y="${Y}" width="${W}" height="${Hh}" rx="8"/><path class="ax" d="M${X} ${oy} H${X + W} M${ox} ${Y} V${Y + Hh}"/>`;
    for (const c of curves) { const pts = c.pts.filter(([x, y]) => y >= yr[0] - 1e-9 && y <= yr[1] + 1e-9 && x >= xr[0] - 1e-9 && x <= xr[1] + 1e-9); if (pts.length > 1) g += `<path class="cv ${c.cls}" d="M${pts.map(([x, y]) => sx(x).toFixed(1) + ' ' + sy(y).toFixed(1)).join(' L')}"/>`; (c.dots || []).forEach(([x, y]) => { g += `<circle class="dot ${c.cls}" cx="${sx(x)}" cy="${sy(y)}" r="${o && o.small ? 7 : 9}"/>`; }); }
    if (o && o.xl) g += `<text class="axl" x="${X + W - 6}" y="${oy - 8}" text-anchor="end" font-size="${o.small ? 20 : 17}">${o.xl}</text>`;
    if (o && o.yl) g += `<text class="axl" x="${ox + 8}" y="${Y + 22}" font-size="${o.small ? 20 : 17}">${o.yl}</text>`;
    if (o && o.t) g += `<text class="gt" x="${X + 10}" y="${Y - 10}" font-size="17">${o.t}</text>`;
    return g;
  }
  const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  const lbLine = (k, xr) => { const L = CORE.lb(k), x0 = Math.max(xr[0], L.x); return range(x0, xr[1], 40).map(x => [x, L.slope * x + L.y]); };      // 1/v ≥ 0 인 데까지(x 절편에서 시작)
  const mmLine = (k, xr) => range(xr[0], xr[1], 60).map(S => [S, CORE.mm(S, k.Vmax, k.Km)]);
  const drLine = (tau, KA, shift) => range(-2.5, 1.5, 60).map(l => [l, CORE.resp(Math.pow(10, l - (shift || 0)), tau, KA)]);
  const CTL = { Vmax: 1, Km: 1 };
  // 효소 역 장면 + 그래프 둘. solved 면 숨긴 선도 보인다
  function kin(r, solved) {
    const t = r.inh, hide = !solved && r.graph, K = t === 'comp' || t === 'non' || t === 'unc' ? CORE.inhib(t, 1) : CTL;
    let g = scene(t);
    const R = [530, 40, 440, 210], L = [530, 310, 440, 220];
    if (t === 'two') {
      const A = { Vmax: 100, Km: 1 }, B = { Vmax: 1000, Km: 50 }, xs = [0, .05];
      g += plot(R, xs, [0, 5.5], [{ pts: mmLine(A, xs), cls: 'c1' }].concat(hide ? [] : [{ pts: mmLine(B, xs), cls: 'c2' }]).concat(solved ? [{ pts: [], dots: [[.01, CORE.mm(.01, 100, 1)], [.01, CORE.mm(.01, 1000, 50)]], cls: 'c3' }] : []), { xl: '[S] mM', yl: 'v', t: '낮은 [S] 에서 A(파랑) · B(보라)' });
      g += plot(L, [0, 60], [0, 1100], [{ pts: mmLine(A, [0, 60]), cls: 'c1' }, { pts: mmLine(B, [0, 60]), cls: 'c2' }], { xl: '[S] mM', yl: 'v', t: '높은 [S] 까지: B 의 꼭대기(kcat)가 높다' });
    } else if (t === 'spare') {
      const tau = 30, KA = 1, base = CORE.agon(tau, KA).EC50, sh = -Math.log10(base), cur = l => drLine(l, KA, sh);
      g += plot([530, 60, 440, 400], [-2.5, 1.5], [0, 1.05], [{ pts: cur(tau), cls: 'c0' }].concat(hide ? [] : [{ pts: cur(tau / 2), cls: 'c1' }]), { xl: 'log[작용제]', yl: '반응', t: '용량-반응: 회색 처음 · 파랑 절반 없앤 뒤', left: 1 });
    } else {
      const xs = [0, 10], xl = [-1.3, 3];
      const vm = [{ pts: [[0, 1], [10, 1]], cls: 'c0 thin' }].concat(hide === 'mm' || K.Vmax === 1 ? [] : [{ pts: [[0, K.Vmax], [10, K.Vmax]], cls: 'c1 thin' }]);
      g += plot(R, xs, [0, 1.08], vm.concat([{ pts: mmLine(CTL, xs), cls: 'c0' }]).concat(hide === 'mm' ? [] : [{ pts: mmLine(K, xs), cls: 'c1' }]).concat(r.calc && solved ? [{ pts: [], dots: [[1, CORE.mm(1, 1, 1)], [1, CORE.mm(1, 1, 2)]], cls: 'c3' }] : []), { xl: '[S]', yl: 'v', t: '미카엘리스-멘텐 · 회색 저해 전 · 가는 선 Vmax' });
      g += plot(L, xl, [0, 6.5], [{ pts: lbLine(CTL, xl), cls: 'c0' }].concat(hide === 'lb' ? [] : [{ pts: lbLine(K, xl), cls: 'c1' }]), { xl: '1/[S]', yl: '1/v', t: '라인위버-버크' });
    }
    return `<div class="board kin" style="--ar:1000/560"><svg viewBox="0 0 1000 560" aria-hidden="true">${g}</svg></div>`;
  }
  // 역 하나: 왼쪽에서 기질 승객이 줄을 서고, 개찰구(활성 자리) 넷을 지나 생성물(초록)이 나간다
  function scene(t) {
    const gy = [120, 210, 300, 390], gx = 250; let g = `<rect class="hall" x="20" y="40" width="460" height="470" rx="22"/><text class="gt" x="36" y="30" font-size="17">${{ comp: '경쟁적: 가짜 승객이 빈 개찰구를 다툰다', non: '비경쟁적: 개찰구 일부가 고장', unc: '반경쟁적: 손님이 든 개찰구를 잠근다', two: '두 기질 A · B 가 한 효소를 나눠 쓴다', spare: '여분 수용체: 개찰구가 넉넉하다' }[t] || ''}</text>`;
    const n = t === 'spare' ? 8 : 4, ys = t === 'spare' ? range(95, 445, 7) : gy;
    for (let i = 0; i < n; i++) {
      const y = ys[i], gone = t === 'spare' && i % 2 === 1, broke = t === 'non' && i < 2, fake = t === 'comp' && i % 2 === 0, lock = t === 'unc' && i < 2;
      g += `<g class="gate${gone ? ' gone' : ''}${broke ? ' broke' : ''}"><rect class="box" x="${gx - 26}" y="${y - (t === 'spare' ? 15 : 26)}" width="52" height="${t === 'spare' ? 30 : 52}" rx="10"/>${broke || gone ? `<path class="x" d="M${gx - 14} ${y - 12} L${gx + 14} ${y + 12} M${gx + 14} ${y - 12} L${gx - 14} ${y + 12}"/>` : ''}${fake ? `<rect class="inh" x="${gx - 12}" y="${y - 12}" width="24" height="24" rx="4"/>` : ''}${lock ? `<circle class="sub" cx="${gx - 4}" cy="${y}" r="11"/><rect class="inh" x="${gx + 4}" y="${y - 10}" width="18" height="20" rx="4"/>` : ''}</g>`;
    }
    const q = t === 'two' ? 9 : 8;
    for (let i = 0; i < q; i++) { const cls = t === 'two' ? (i % 3 === 2 ? 'sub b' : 'sub') : 'sub'; g += `<circle class="${cls} walk" style="--i:${i}" cx="${60 + i * 19}" cy="${250 + (i % 2 ? 14 : -14)}" r="11"/>`; }
    if (t === 'comp') for (let i = 0; i < 3; i++) g += `<rect class="inh walk" style="--i:${i * 2 + 1}" x="${80 + i * 38}" y="${300 + (i % 2) * 18}" width="20" height="20" rx="4"/>`;
    for (let i = 0; i < 4; i++) g += `<circle class="prod run" style="--i:${i}" cx="${330 + i * 36}" cy="${170 + i * 60}" r="10"/>`;
    return g;
  }
  // 보기 속 작은 그래프
  function thumb(kind, g) {
    let s = '';
    if (kind === 'lb') { const xl = [-1.3, 3]; s = plot([20, 14, 260, 150], xl, [0, 6.5], [{ pts: lbLine(CTL, xl), cls: 'c0' }, { pts: lbLine(CORE.inhib(g, 1), xl), cls: 'c1' }], { small: 1, xl: '1/[S]', yl: '1/v' }); }
    else { const sh = { right: .6, left: -.6, down: 0 }[g], top = g === 'down' ? .5 : 1, cur = drLine(30, 1, 1.49).map(([x, y]) => [x, y]), alt = drLine(30, 1, 1.49 + sh).map(([x, y]) => [x, y * top]); s = plot([20, 14, 260, 150], [-2.5, 1.5], [0, 1.05], [{ pts: cur, cls: 'c0' }, { pts: alt, cls: 'c1' }], { small: 1, xl: 'log[A]', yl: '반응', left: 1 }); }
    return `<svg class="th" viewBox="0 0 300 180" aria-hidden="true">${s}</svg>`;
  }
  // 별 · 표 그림
  const star = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.5l1.3-6.6L2.5 9.3l6.6-.8z"/></svg>`;
  return { board, kin, thumb, star, tw, esc };
})();
