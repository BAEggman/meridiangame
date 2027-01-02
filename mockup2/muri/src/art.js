/* 섬의 무리 — 그림(SVG). 솜뭉이 한 마리 · 무리 · 막대와 선 · 올빼미. 모두 코드로 그리고 밖에서 가져온 그림은 없다. */
const ART = (() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sup = s => esc(s.replace(/<sup>(.*?)<\/sup>/g, '\u0001$1\u0002')).replace(/\u0001(.*?)\u0002/g, '<tspan class="su" dy="-5">$1</tspan><tspan dy="5">\u200b</tspan>');      // X<sup>A</sup> → SVG 의 위 글자
  const r2 = x => Math.round(x * 100) / 100;

  // 솜뭉이 한 마리: 40 × 32 칸. o = { g, sex, gone, genes, x(줄무늬 = X 연관) }
  function animal(x, y, s, o) {
    const striped = o.x && (o.sex === 'm' ? o.g === 'a' : o.g === 'aa'), white = !o.x && o.g === 'aa';
    const al = o.x && o.sex === 'm' ? [o.g] : o.g.split('');
    const dots = !o.genes ? '' : al.length === 1
      ? `<circle class="al ${al[0] === 'A' ? 'A' : 'a'}" cx="17" cy="24.5" r="3.1"/><path class="yy" d="M23 21.5l2 3 2-3M25 24.5v3"/>`
      : al.map((c, i) => `<circle class="al ${c === 'A' ? 'A' : 'a'}" cx="${15 + i * 10}" cy="24.5" r="3.1"/>`).join('');
    return `<g class="an${white ? ' w' : ''}${striped ? ' s' : ''}${o.gone ? ' gone' : ''}" data-g="${o.g}" transform="translate(${r2(x)} ${r2(y)}) scale(${r2(s)})">`
      + '<ellipse class="sh" cx="20" cy="30" rx="13" ry="2.2"/><circle class="fur" cx="9" cy="8" r="4.6"/><circle class="fur" cx="31" cy="8" r="4.6"/><ellipse class="fur" cx="20" cy="18" rx="16" ry="12"/>'
      + (striped ? '<path class="str" d="M10 11c-2 5-2 10 0 14M16 7.5c-2 6-2 14 0 21M24 7.5c2 6 2 14 0 21M30 11c2 5 2 10 0 14"/>' : '')
      + '<circle class="eye" cx="14" cy="15" r="1.8"/><circle class="eye" cx="26" cy="15" r="1.8"/><path class="mo" d="M18 18.5q2 2 4 0"/>' + dots + '</g>';
  }
  // 무리: v = CORE.view(S).herd. 칸(500 × 340)은 판 칸의 가로세로 비에 가깝게 잡아 빈 곳 없이 크게 그린다
  function herd(v) {
    const W = 500, H = 340, cells = v.cells;
    if (v.big) {      // 작은 섬의 몇 마리를 크게
      const s = 2.3, gap = W / (cells.length + 1);
      return `<svg viewBox="0 0 ${W} ${H}" class="herd" font-size="10" role="img" aria-label="${esc(v.cap)}"><ellipse class="isle" cx="250" cy="232" rx="225" ry="68"/><path class="wave" d="M24 52q20-8 40 0t40 0 40 0 40 0M300 70q20-8 40 0t40 0 40 0"/>`
        + cells.map((c, i) => animal(gap * (i + 1) - 20 * s, 150, s, Object.assign({ genes: v.genes }, c))).join('') + `<text class="cap" x="250" y="${H - 8}">${esc(v.cap)}</text></svg>`;
    }
    const blocks = v.split ? [cells.slice(0, 50), cells.slice(50)] : [cells], bh = (H - 26) / blocks.length, lab = v.split ? 62 : 0;
    const padL = v.sq ? 28 : 0, padT = v.sq ? 22 : 0;      // 네모 줄(따라 풀기 · 1판)이 있으면 변 이름 자리를 남긴다
    let out = '';
    blocks.forEach((bl, b) => {
      const cols = v.cols, rows = Math.ceil(bl.length / cols), cw = (W - lab - padL) / cols, ch = (bh - padT) / rows, s = Math.min(cw / 40, ch / 32) * .94;
      if (v.split) out += `<text class="blab" x="4" y="${b * bh + bh / 2 + 5}">${esc(v.split[b])}</text>`;
      bl.forEach((c, i) => { const cx = lab + padL + (i % cols) * cw + (cw - 40 * s) / 2, cy = b * bh + padT + Math.floor(i / cols) * ch + (ch - 32 * s) / 2; out += animal(cx, cy, s, Object.assign({ genes: v.genes, x: v.x }, c)); });
    });
    if (v.sq) {      // 줄 세운 무리 = 네모: 가로세로를 A 쪽 n 칸 | a 쪽 10 − n 칸으로 가른다. mark 는 지금 볼 칸(aa 구석 · Aa 띠 둘)
      const n = v.sq.n, cw = (W - padL) / 10, ch = (bh - padT) / 10, x = r2(padL + n * cw), y = r2(padT + n * ch), m = v.sq.mark;
      if (m === 'aa') out += `<rect class="sqm" x="${x + 2}" y="${y + 2}" width="${r2(W - x - 5)}" height="${r2(bh - y - 4)}" rx="8"/>`;
      if (m === 'Aa') out += `<rect class="sqm" x="${x + 2}" y="${padT + 1}" width="${r2(W - x - 5)}" height="${r2(y - padT - 4)}" rx="8"/><rect class="sqm" x="${padL + 1}" y="${y + 2}" width="${r2(x - padL - 4)}" height="${r2(bh - y - 4)}" rx="8"/>`;
      out += `<path class="sql" d="M${x} ${padT - 2}V${r2(bh)}M${padL - 2} ${y}H${W}"/>`
        + `<text class="sqs" x="${r2(padL + n * cw / 2)}" y="16">A 쪽 ${n}칸</text><text class="sqs" x="${r2(x + (10 - n) * cw / 2)}" y="16">a 쪽 ${10 - n}칸</text>`
        + `<text class="sqs" transform="translate(18 ${r2(padT + n * ch / 2)}) rotate(-90)">A 쪽 ${n}칸</text><text class="sqs" transform="translate(18 ${r2(y + (10 - n) * ch / 2)}) rotate(-90)">a 쪽 ${10 - n}칸</text>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" class="herd" font-size="10" role="img" aria-label="${esc(v.cap)}">${out}<text class="cap" x="250" y="${H - 6}">${esc(v.cap)}</text></svg>`;
  }

  // 값 글: dec 0.36 · pct 14.72%
  const val = (x, fmt) => { if (x === null || x === undefined) return '?'; if (fmt === 'pct') return r2(x * 100) + '%'; let t = x.toFixed(Math.abs(x) >= .1 || x === 0 ? 2 : 4); while (/\.\d\d+0$/.test(t)) t = t.slice(0, -1); return t; };
  const nice = m => [.25, .5, .75, 1].find(s => s >= m - 1e-9) || 1;
  const strip = t => String(t).replace(/<[^>]+>/g, '');
  const wide = (t, px) => [...strip(t)].reduce((a, ch) => a + (/[\u3131-\uD7A3]/.test(ch) ? 1 : .58), 0) * px;      // 글 너비 어림(한글 1em · 그 밖 0.58em)

  // 막대와 선: c = CORE.view(S).chart. 칸 480 × 340 · 글은 12.5 ~ 16(판 칸이 설계 크기일 때 거의 그대로 px)
  function chart(c) {
    const W = 480, H = 340, X0 = 54, X1 = 466; let o = `<text class="ttl" x="8" y="20">${esc(c.title)}</text>`, y = 32;
    if (c.hist) { o += `<text class="hist" x="8" y="44">q: ${c.hist.map(h => `G${h.g} ${h.q === null ? '?' : val(h.q)}`).join(' → ')}</text>`; y = 54; }      // 세대마다 q 는 제목 밑 한 줄
    if (c.drift) return `<svg viewBox="0 0 ${W} ${H}" class="chart" font-size="10" role="img" aria-label="부동 그림">${o}${drift(c.drift, 46, 288)}<text class="note" x="${W / 2}" y="${H - 8}">${esc(c.note)}</text></svg>`;
    if (c.pq) {      // p · q 띠
      const p = c.pq.p, q = c.pq.q, w = X1 - X0;
      if (p === null) o += `<rect class="pqx" x="${X0}" y="${y}" width="${w}" height="20" rx="4"/><text class="pqt" x="${X0 + w / 2}" y="${y + 15}">p = ? · q = ?</text>`;
      else o += `<rect class="pA" x="${X0}" y="${y}" width="${r2(w * p)}" height="20" rx="4"/><rect class="pa" x="${r2(X0 + w * p)}" y="${y}" width="${r2(w * q)}" height="20" rx="4"/><text class="pqt l" x="${X0 + 6}" y="${y + 15}">p = ${val(p)}</text><text class="pqt r" x="${X1 - 6}" y="${y + 15}">q = ${val(q)}</text>`;
      o += `<text class="ax" x="${X0 - 6}" y="${y + 14}">A · a</text>`; y += 26;
    }
    if (c.pheno) {      // 겉모습만 센 띠. 좁은 칸에 글이 안 들어가면 오른쪽 끝에 붙인다
      const n = c.pheno.reduce((a, b) => a + b[1], 0), w = X1 - X0; let x = X0;
      c.pheno.forEach(([lab, k], i) => { const ww = w * k / n, t = `${lab} ${k}`, fit = wide(t, 13) < ww - 6; o += `<rect class="ph${i}" x="${r2(x)}" y="${y}" width="${r2(ww)}" height="18" rx="4"/><text class="pht${fit ? '' : ' r'}" x="${r2(fit ? x + ww / 2 : X1 - 4)}" y="${y + 13.5}">${esc(t)}</text>`; x += ww; });
      o += `<text class="ax" x="${X0 - 6}" y="${y + 13.5}">겉모습</text>`; y += 24;
    }
    const gs = c.groups || [], sx = [...new Set(gs.map(g => g.sex).filter(Boolean))], top = y + 30, base = c.line ? 142 : H - (sx.length ? 98 : 88), ser = c.series || ['기댓값', '실제'];      // 수 · 암 괄호 줄이 있으면 막대를 조금 올린다
    const vals = gs.flatMap(g => [g.exp, g.act]).filter(v => v !== null && v !== undefined), m = nice(Math.max(.01, ...vals)), sc = v => (base - top) * v / m;
    o += `<line class="base" x1="${X0}" y1="${base}" x2="${X1}" y2="${base}"/><text class="ax" x="${X0 - 6}" y="${top + 4}">${val(m, c.fmt)}</text><line class="grid" x1="${X0}" y1="${top}" x2="${X1}" y2="${top}"/>`;
    const gw = (X1 - X0) / Math.max(1, gs.length), bw = ser.length === 1 ? 48 : Math.min(44, gw / 2 - 6);
    gs.forEach((g, i) => {
      const cx = X0 + gw * (i + .5), two = ser.length === 2 ? [['exp', g.exp], ['act', g.act]] : [['act', g.act]];
      const hs = two.map(([, v]) => v === null || v === undefined ? 34 : Math.max(1.5, sc(v))), close = two.length === 2 && Math.abs(hs[0] - hs[1]) < 21;      // 두 글이 같은 높이면 기댓값 글을 한 줄 올린다
      two.forEach(([kind, v], j) => {
        // 두 막대 높이가 비슷하면 기댓값 글을 기댓값 막대(속이 빈 막대) 안 윗부분에 넣고, 안 들어가면 한 줄 올린다
        const x = two.length === 2 ? cx - bw - 2 + j * (bw + 4) : cx - bw / 2, inside = close && j === 0 && v !== null && v !== undefined && hs[0] >= 26 && wide(val(v, c.fmt), 14) <= bw - 2;
        const lift = close && j === 0 && !inside ? 20 : 0, ty = inside ? base - hs[0] + 17 : base - (close ? Math.max(...hs) : hs[j]) - 5 - lift;
        if (v === null || v === undefined) o += `<rect class="bar q ${kind}" x="${r2(x)}" y="${base - 34}" width="${r2(bw)}" height="34" rx="3"/><text class="bv" x="${r2(x + bw / 2)}" y="${r2(ty)}">?</text>`;
        else o += `<rect class="bar ${kind}" data-v="${r2(v)}" x="${r2(x)}" y="${r2(base - hs[j])}" width="${r2(bw)}" height="${r2(hs[j])}" rx="3"/><text class="bv ${kind}" x="${r2(x + bw / 2)}" y="${r2(ty)}">${val(v, c.fmt)}</text>`;
      });
      o += `<text class="gl" x="${r2(cx)}" y="${base + 19}">${sup(g.k)}</text>`;
    });
    // 수 · 암 묶음: 이름 밑에 괄호 줄
    sx.forEach(k => { const ix = gs.map((g, i) => g.sex === k ? i : -1).filter(i => i >= 0), a = X0 + gw * ix[0] + 8, b = X0 + gw * (ix[ix.length - 1] + 1) - 8; o += `<path class="brk" d="M${r2(a)} ${base + 26}v5H${r2(b)}v-5"/><text class="sexl" x="${r2((a + b) / 2)}" y="${base + 47}">${esc(k)}컷</text>`; });
    if (c.line) o += line(c.line, 194, 280);
    const ly = H - 28;      // 범례 견본은 막대가 아니므로 class 를 sw 로 둔다(막대 수를 세는 곳과 섞이지 않게)
    o += ser.length === 2 ? `<rect class="sw exp" x="${X0}" y="${ly - 11}" width="15" height="12" rx="2"/><text class="lg" x="${X0 + 21}" y="${ly}">${esc(ser[0])}</text><rect class="sw act" x="${X0 + 130}" y="${ly - 11}" width="15" height="12" rx="2"/><text class="lg" x="${X0 + 151}" y="${ly}">${esc(ser[1])}</text>` : '';
    o += `<text class="note" x="${W / 2}" y="${H - 7}">${esc(c.note || '')}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" class="chart" font-size="10" role="img" aria-label="${esc(c.title)}">${o}</svg>`;
  }
  // 세대마다 q (올빼미 섬): 기댓값은 실선, 실제는 빈 점, 반씩 준다면은 점선
  function line(L, y0, y1) {
    const X0 = 54, X1 = 446, n = 4, px = g => X0 + (X1 - X0) * g / n, py = v => y1 - (y1 - y0) * v / L.max;
    let o = `<line class="base" x1="${X0}" y1="${y1}" x2="${X1}" y2="${y1}"/><line class="grid" x1="${X0}" y1="${y0}" x2="${X1}" y2="${y0}"/><text class="ax" x="${X0 - 6}" y="${y0 + 4}">${L.max}</text><text class="ax" x="${X0 - 10}" y="${y1 + 4}">0</text><text class="lab" x="${X0}" y="${y0 - 8}">${esc(L.lab)}</text>`;
    for (let g = 0; g <= n; g++) o += `<text class="gx" x="${px(g)}" y="${y1 + 18}">G${g}</text>`;
    if (L.half) o += `<polyline class="half" points="${[0, 1, 2, 3, 4].map(g => `${r2(px(g))},${r2(py(.25 / 2 ** g))}`).join(' ')}"/>`;
    o += `<polyline class="exp" points="${L.pts.map(p => `${r2(px(p.g))},${r2(py(p.exp))}`).join(' ')}"/>`;
    // G0 의 글은 점 오른쪽(위에는 선 이름이 있다) · 나머지는 점 위
    L.pts.forEach(p => { o += `<circle class="dot exp" cx="${r2(px(p.g))}" cy="${r2(py(p.exp))}" r="3.8"/><text class="pv${p.g ? '' : ' s'}" x="${r2(px(p.g) + (p.g ? 0 : 9))}" y="${r2(py(p.exp) - (p.g ? 10 : 5))}">1/q = ${r2(1 / p.exp)}</text>`; if (p.act !== null && p.act !== undefined) o += `<circle class="dot act" cx="${r2(px(p.g))}" cy="${r2(py(p.act))}" r="5.2"/>`; });
    return o;
  }
  // 부동: 작은 섬 넷(붉은 선) · 큰 섬 넷(푸른 선)
  function drift(D, y0, y1) {
    const X0 = 54, X1 = 466, n = D.small[0].length - 1, px = g => X0 + (X1 - X0) * g / n, py = v => y1 - (y1 - y0) * v;
    let o = `<line class="base" x1="${X0}" y1="${y1}" x2="${X1}" y2="${y1}"/><line class="grid" x1="${X0}" y1="${y0}" x2="${X1}" y2="${y0}"/><line class="grid d" x1="${X0}" y1="${py(.25)}" x2="${X1}" y2="${py(.25)}"/>`
      + `<text class="ax" x="${X0 - 6}" y="${y0 + 4}">q = 1</text><text class="ax" x="${X0 - 6}" y="${py(.25) + 4}">0.25</text><text class="ax" x="${X0 - 10}" y="${y1 + 4}">0</text>`;
    for (let g = 0; g <= n; g += 3) o += `<text class="gx" x="${px(g)}" y="${y1 + 18}">G${g}</text>`;
    const pl = (pts, cls, k) => `<polyline class="dl ${cls}" points="${pts.map((v, g) => `${r2(px(g))},${r2(py(v) + (cls === 'sm' ? (k - 1.5) * 1.6 : 0))}`).join(' ')}"/>`;
    D.big.forEach((p, k) => { o += pl(p, 'bg', k); }); D.small.forEach((p, k) => { o += pl(p, 'sm', k); });
    return o;
  }
  // 네모 그림(따라 풀기): 한 변을 A 쪽 | a 쪽으로 나눈 네모. 넓이가 곧 비율이다 — 구석 aa = q × q · 띠 둘 Aa = 2 × p × q
  // o = { q, title, A, a(변 이름), top · left(변이 무엇인지), rows [[색, [굵은 줄, 셈 줄]]], cut(구석을 떼어 감), note }. 작은 q 는 보이게 키워 그린다
  function square(o) {
    const W = 480, H = 340, x0 = 52, y0 = 74, L = 204, f = Math.max(o.q, .14), a = r2(L * f), b = r2(L - a), lx = x0 + L + 20;
    let s = `<text class="ttl" x="8" y="20">${esc(o.title)}</text>`;
    if (o.top) s += `<text class="sqh" x="${x0 + L / 2}" y="${y0 - 27}">${esc(o.top)}</text><text class="sqh" transform="translate(${x0 - 30} ${y0 + L / 2}) rotate(-90)">${esc(o.left)}</text>`;
    s += `<text class="sqs" x="${r2(x0 + b / 2)}" y="${y0 - 8}">${sup(o.A)}</text><text class="sqs${f < .2 ? ' e' : ''}" x="${r2(f < .2 ? x0 + L + 2 : x0 + b + a / 2)}" y="${y0 - 8}">${sup(o.a)}</text>`
      + `<text class="sqs" transform="translate(${x0 - 9} ${r2(y0 + b / 2)}) rotate(-90)">${sup(o.A)}</text><text class="sqs${f < .2 ? ' b' : ''}" transform="translate(${x0 - 9} ${r2(f < .2 ? y0 + L + 2 : y0 + b + a / 2)}) rotate(-90)">${sup(o.a)}</text>`;
    s += `<rect class="sAA" x="${x0}" y="${y0}" width="${b}" height="${b}"/><rect class="sAa" x="${r2(x0 + b)}" y="${y0}" width="${a}" height="${b}"/><rect class="sAa" x="${x0}" y="${r2(y0 + b)}" width="${b}" height="${a}"/><rect class="saa${o.cut ? ' cut' : ''}" x="${r2(x0 + b)}" y="${r2(y0 + b)}" width="${a}" height="${a}"/>`;
    if (o.cut) s += `<path class="sqx" d="M${r2(x0 + b + 4)} ${r2(y0 + b + 4)}l${r2(a - 8)} ${r2(a - 8)}m0 ${r2(8 - a)}l${r2(8 - a)} ${r2(a - 8)}"/>`;
    s += `<rect class="sqo" x="${x0}" y="${y0}" width="${L}" height="${L}"/><path class="sqd" d="M${r2(x0 + b)} ${y0}v${L}M${x0} ${r2(y0 + b)}h${L}"/>`;
    (o.rows || []).forEach(([cls, t], i) => { const y = y0 + 14 + i * 58; s += `<rect class="sw ${cls}" x="${lx}" y="${y - 12}" width="16" height="16" rx="2"/><text class="lgb" x="${lx + 23}" y="${y + 1}">${esc(t[0])}</text><text class="lgt" x="${lx}" y="${y + 21}">${esc(t[1])}</text>`; });
    if (o.q < .14) s += `<text class="sqn" x="${x0 + L / 2}" y="${y0 + L + 34}">a 쪽은 보이게 키워 그렸습니다</text>`;
    s += `<text class="note" x="${W / 2}" y="${H - 7}">${esc(o.note || '')}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" class="chart sq" font-size="10" role="img" aria-label="${esc(o.title)}">${s}</svg>`;
  }
  const owl = '<svg viewBox="0 0 60 50" class="owl" aria-hidden="true"><path class="ow" d="M4 20q12-14 26-4 14-10 26 4-8 0-14 6 2 14-12 20-14-6-12-20-6-6-14-6z"/><circle class="oe" cx="24" cy="22" r="4"/><circle class="oe" cx="36" cy="22" r="4"/><circle class="op" cx="24" cy="22" r="1.6"/><circle class="op" cx="36" cy="22" r="1.6"/><path class="ob" d="M28 27l2 4 2-4z"/></svg>';
  const one = o => `<svg viewBox="0 0 40 32" class="one">${animal(0, 0, 1, o)}</svg>`;
  return { animal, herd, chart, square, owl, one, val, sup };
})();
