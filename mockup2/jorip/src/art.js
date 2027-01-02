/* 유전자 조립 공장 — 작업대의 도해. HTML 칸과 작은 SVG 만 그린다(맞고 틀림은 core.js 가 가린다).
   ART.fig(작업, 단계, c) — c: { got: 이 작업에서 이미 낸 답, i: 붙인 염기 수, sel: 고른 조각 · 코돈, tut: 길잡이 화살표, fin: 완성품 보기, tight: 따라 풀기(그림을 조금 낮게) } */
const ART = (() => {
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const tx = s => esc(s).replace(/\^(\w+)/g, '<sup>$1</sup>').replace(/₃/g, '<sub>3</sub>').replace(/⁻/g, '<sup>−</sup>');
  const tile = (x, cls) => `<span class="cx b b-${x}${cls ? ' ' + cls : ''}">${x}</span>`;
  const aa3 = a => DATA.AA[a][0];
  const S2 = () => DATA.STAGES[1].orders[0].segs;
  const sz = (W, H) => `viewBox="0 0 ${W} ${H}" style="width:calc(${W} * var(--u, 1px));height:calc(${H} * var(--u, 1px))"`;      // 그림도 창 크기를 따라 커진다(--u: kit/fit.py)

  // ---------- 1판: 두 가닥과 자라는 mRNA ----------
  function dna(O, T, c) {
    const L = CORE.layout(O.gene), R = L.dir === 'R', kind = T ? T.kind : 'done', n = L.mrna.length, built = kind === 'build' ? c.i : kind === 'strand' ? -1 : n;
    const cell = (x, r) => x.gap ? `<span class="cx gap"><i>${x.gap}</i></span>` : x.tag ? `<span class="cx box">${r === 'top' ? `<i>${x.tag}</i>` : ''}${x[r]}</span>` : `<span class="cx b b-${x[r]}${r === L.tpl && kind === 'build' && x.pos === built + 1 ? ' cur' : ''}">${x[r]}${x.pos === 1 && r === 'top' ? '<em>+1</em>' : ''}</span>`;
    const inner = r => `<span class="end">${CORE.END[r][0]}</span>${L.cells.map(x => cell(x, r)).join('')}<span class="end">${CORE.END[r][1]}</span>`;
    const row = r => {
      const name = r === 'top' ? '위 가닥' : '아래 가닥';
      if (kind === 'strand') return `<button class="strand s-${r}${c.tut && r === L.tpl ? ' tut' : ''}" data-act="strand" data-v="${r}" data-k="st-${r}" data-opt="${r === 'top' ? 1 : 2}"><b class="sname">${name}<kbd class="keyonly">${r === 'top' ? 1 : 2}</kbd></b>${inner(r)}</button>`;
      return `<div class="strand s-${r} ${r === L.tpl ? 'tpl' : 'code'}"><b class="sname">${r === L.tpl ? '주형' : '비주형'}<em>${name}</em></b>${inner(r)}</div>`;
    };
    const rna = () => {
      const cs = L.cells.map(x => {
        if (!x.pos) return `<span class="cx ${x.gap ? 'gap' : 'box'} ghost"></span>`;
        const k = x.pos - 1;
        if (k < built) return tile(L.mrna[k], 'rna' + (k === built - 1 && built < n ? ' tip' : ''));
        if (k === built && kind === 'build') return `<span class="cx b pol" title="RNA 중합효소">${R ? '▶' : '◀'}</span>`;
        return '<span class="cx b ghost"></span>';
      }).join('');
      const five = '<span class="end r5">5′</span>', three = `<span class="end r3">${built >= n ? '3′' : ''}</span>`;
      return `<div class="strand rnarow"><b class="sname">mRNA<em>${built >= n ? '다 됨' : '자라는 중'}</em></b>${R ? five + cs + three : three + cs + five}</div>`;
    };
    const tag = `<div class="dtag ${R ? 'go-r' : 'go-l'}">${R ? '프로모터 <b>→</b> 전사 방향 <b>→</b>' : '<b>←</b> 전사 방향 <b>←</b> 프로모터'}</div>`;
    return `<div class="dna">${tag}${L.tpl === 'top' && built >= 0 ? rna() : ''}${row('top')}${row('bot')}${L.tpl === 'bot' && built >= 0 ? rna() : ''}</div>`;
  }

  // ---------- 2판: 조각 고르기 · 유전자 그림 · 겔 ----------
  function segs(O, T, c) {
    if (!T) { const ex = O.segs.filter(g => !g.intron); return `<div class="pre done"><span class="end">5′</span>${ex.map(g => `<span class="seg ex"><b>${g.n}</b><em>${g.len} nt</em></span>`).join('<i class="join">+</i>')}<span class="end">3′</span></div><p class="sum">인트론 둘이 빠지고 엑손이 이어졌습니다 · 성숙 mRNA ${ex.reduce((a, g) => a + g.len, 0)} nt</p>`; }
    return `<div class="pre"><span class="end">5′</span>${O.segs.map((g, i) => { const on = c.sel.includes(i); return `<button class="seg${on ? ' on' : ''}" data-act="seg" data-v="${i}" data-k="sg${i}" data-opt="${i + 1}"><span class="no">조각 ${i + 1}<kbd class="keyonly">${i + 1}</kbd></span><span class="ends"><b>${g.a}</b><i>···</i><b>${g.z}</b></span><em>${g.len} nt</em>${on ? '<u>✂ 자를 것</u>' : ''}</button>`; }).join('')}<span class="end">3′</span></div><p class="fine">조각마다 5′ 끝(왼쪽)과 3′ 끝(오른쪽)의 글자입니다</p>`;
  }
  // 엑손 · 인트론 그림(길이 비례). bad: 망가진 공여 자리 하나
  function gene(bad) {
    const g = S2(), k = 1.02, H = 92, y = 40; let x = 14, out = '';
    g.forEach((s, i) => {
      const w = s.len * k;
      if (s.intron) {
        const mid = x + w / 2, broken = bad === i;
        out += `<path d="M${x} ${y + 14} L${mid} ${y - 6} L${x + w} ${y + 14}" class="intr"/><text x="${x + 4}" y="${y + 34}" class="gu${broken ? ' bad' : ''}">${broken ? 'AU ✗' : 'GU'}</text><text x="${x + w - 4}" y="${y + 34}" class="gu" text-anchor="end">AG</text><text x="${mid}" y="${y - 12}" class="lab" text-anchor="middle">${s.n} · ${s.len}</text>`;
      } else out += `<rect x="${x}" y="${y}" width="${w}" height="28" rx="5" class="exon e${i}"/><text x="${x + w / 2}" y="${y + 19}" class="ex" text-anchor="middle">${s.n} ${s.len}</text>`;
      x += w;
    });
    const end = x;
    out += `<path d="M14 ${y + 48} h34" class="prm"/><path d="M48 ${y + 43} l8 5 l-8 5z" class="prmh"/><path d="M${end} ${y + 48} h-34" class="prm"/><path d="M${end - 34} ${y + 43} l-8 5 l8 5z" class="prmh"/><text x="14" y="${y + 66}" class="lab">프라이머</text><text x="${end}" y="${y + 66}" class="lab" text-anchor="end">프라이머</text>`;
    return `<svg class="gene" ${sz(end + 14, H + 22)} role="img" aria-label="엑손과 인트론">${out}</svg>`;
  }
  // 겔: lanes [{ n, b: 띠 크기, q: 물음표, hi: 지금 보는 줄, lab: 아래 표 }] · ladder 크기들 · unit
  function gel(o) {
    const lanes = o.lanes, W = 64 + lanes.length * 70, H = o.h || 210, top = 30, bot = H - 44, lg = Math.log, y = v => top + (lg(o.max) - lg(v)) / (lg(o.max) - lg(o.min)) * (bot - top);
    let s = `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="10" class="slab"/>`;
    o.ladder.forEach(v => { s += `<rect x="40" y="${y(v) - 2}" width="26" height="4" class="lad"/><text x="34" y="${y(v) + 4}" class="tick" text-anchor="end">${v}</text>`; });
    s += `<text x="53" y="20" class="lab" text-anchor="middle">${o.unit}</text>`;
    lanes.forEach((l, i) => {
      const x = 84 + i * 70;
      if (l.hi) s += `<rect x="${x - 8}" y="8" width="58" height="${H - 16}" rx="8" class="hi"/>`;
      s += `<rect x="${x}" y="${top - 12}" width="42" height="7" rx="2" class="well"/>`;
      if (l.b) s += `<rect x="${x}" y="${y(l.b) - 4}" width="42" height="8" rx="3" class="band${l.new ? ' new' : ''}"/><text x="${x + 21}" y="${y(l.b) - 8}" class="bl" text-anchor="middle">${l.b}</text>`;
      if (l.q) s += `<text x="${x + 21}" y="${(top + bot) / 2}" class="q" text-anchor="middle">?</text>`;
      s += `<text x="${x + 21}" y="${H - 26}" class="ln" text-anchor="middle">${esc(l.n)}</text>`;
      if (l.lab) s += `<text x="${x + 21}" y="${H - 10}" class="ll${l.labCls ? ' ' + l.labCls : ''}" text-anchor="middle">${esc(l.lab)}</text>`;
    });
    return `<svg class="gel" ${sz(W, H)} role="img" aria-label="겔">${s}</svg>`;
  }
  function splice(O, T, c) {
    const done = !T || c.got.s2b !== undefined;
    return `<div class="pair">${gene(3)}${gel({ unit: 'nt', max: 520, min: 90, ladder: [100, 200, 300, 400, 500], lanes: [{ n: '정상', b: 300 }, { n: '환자 1', b: done ? 240 : 0, q: !done, new: done }] })}</div>`;
  }
  const gel2 = (O, T, c) => `<div class="pair">${gene(-1)}${gel({ unit: 'nt', max: 520, min: 90, ladder: [100, 200, 300, 400, 500], lanes: [{ n: '정상', b: 300 }, { n: '환자 2', b: O.band, new: true }] })}</div>`;

  // ---------- 3판: mRNA 띠 ----------
  function strip(O, T, c) {
    const s = O.rna, st = CORE.firstAUG(s), tr = CORE.translate(s, st), start = T && T.kind === 'codon' && T.want === 'start';
    if (start) return `<div class="mrna"><span class="end">5′</span>${[...s].map((x, i) => `<button class="cx b b-${x} nt" data-act="nt" data-v="${i}" data-k="nt${i}">${x}</button>`).join('')}<span class="end">3′</span></div><p class="fine">리보솜이 5′ 끝에서 출발합니다 ▶</p>`;
    const pick = T && T.kind === 'codon' && T.want === 'stop', found = c.got.stop !== undefined || !T, last = tr.cods.length - 1;
    const groups = []; for (let i = st; i + 3 <= s.length; i += 3) groups.push(i);
    const tail = st + groups.length * 3;
    const lab = k => { const cd = tr.cods[k], q = '<em class="hid">?</em>'; if (!cd || k > last) return found ? '' : q; if (cd.a === '*') return found ? '<em class="stop">종결</em>' : q; if (!T) return `<em>${aa3(cd.a)}</em>`; if (k === 0) return '<em>Met</em>'; if (k === 1 && c.got.s3f !== undefined) return `<em>${aa3(cd.a)}</em>`; return '<em class="hid">?</em>'; };
    const grp = (i, k) => { const cls = `cod${k === 0 ? ' go' : ''}${found && k === last ? ' stopc' : ''}${found && k > last ? ' dim' : ''}`, inner = [...s.slice(i, i + 3)].map(x => tile(x)).join(''); return pick ? `<button class="${cls}" data-act="cod" data-v="${k}" data-k="cd${k}">${inner}${lab(k)}</button>` : `<span class="${cls}">${inner}${lab(k)}</span>`; };
    return `<div class="mrna"><span class="end">5′</span>${[...s.slice(0, st)].map(x => tile(x, 'utr')).join('')}${groups.map(grp).join('')}${[...s.slice(tail)].map(x => tile(x, 'utr')).join('')}<span class="end">3′</span></div>${!T ? `<p class="sum">${tr.cods.slice(0, -1).map(x => aa3(x.a)).join(' – ')} · 아미노산 ${tr.aa.length}개</p>` : '<p class="fine">AUG 에서부터 세 칸씩 끊었습니다</p>'}`;
  }

  // ---------- 4판: 돌연변이 기계 · 블롯 · CFTR ----------
  const MUTS = () => DATA.STAGES[3].orders[0].steps;
  const mname = m => m.to ? `${DATA.LAB[m.at - 1]}→${m.to}` : m.ins !== undefined ? `+${m.b}` : `−${DATA.LAB.slice(m.del - 1, m.del - 1 + m.n)}`;      // 겔 줄 이름(짧게)
  function codons(seq, mark, aaRow, hide) {
    const out = []; for (let i = 0; i < seq.length; i += 3) out.push(i);
    const tr = CORE.translate(seq, 0), end = tr.stop < 0 ? seq.length : tr.stop + 3;
    return out.map((i, k) => { const cd = seq.slice(i, i + 3), a = DATA.CODE[cd], past = i >= end; return `<span class="cod${past ? ' dim' : ''}${a === '*' && !past ? ' stopc' : ''}">${[...cd].map((x, j) => tile(x, mark.includes(i + j) ? 'hot' : '')).join('')}${aaRow ? `<em class="${hide && !past ? 'hid' : a === '*' ? 'stop' : ''}">${past || cd.length < 3 ? '' : hide ? '?' : a === '*' ? '종결' : aa3(a)}</em>` : ''}</span>`; }).join('');
  }
  function mut(O, T, c) {
    const wt = DATA.LAB, list = MUTS(), done = list.filter(s => c.got[s.id] !== undefined || !T);
    const lanes = [{ n: '정상', b: 9 }].concat(done.map(s => { const o = CORE.mutInfo(wt, s.m); return { n: mname(s.m), b: o.mt.aa.length, lab: DATA.TYPES.find(t => t[0] === o.type)[1] }; }));
    const g = gel({ unit: '아미노산', max: 11, min: 3, ladder: [4, 6, 9], lanes: lanes.map((l, i) => Object.assign(l, { new: i === lanes.length - 1 && i > 0 })), h: c.tight ? 140 : 176 });      // tight: 따라 풀기는 풀이 석 줄의 자리를 내느라 겔을 조금 낮춘다
    if (!T) return `<div class="lab">${g}</div>`;
    const o = CORE.mutInfo(wt, T.m), mark = T.m.to ? [T.m.at - 1] : T.m.ins !== undefined ? [T.m.ins] : [];
    const del = T.m.del ? `<span class="delmark">✂ ${wt.slice(T.m.del - 1, T.m.del - 1 + T.m.n)} 빠짐</span>` : '';
    return `<div class="lab"><div class="rows"><div class="mrow"><b class="sname">정상</b><span class="end">5′</span>${codons(wt, [], true, false)}</div><div class="mrow"><b class="sname">돌연변이</b><span class="end">5′</span>${codons(o.mu, mark, true, true)}${del}</div><p class="fine">AUG 부터 세 칸씩 · 붉은 칸이 바뀐 염기 · 아미노산은 맞히면 보입니다</p></div>${g}</div>`;
  }
  function blot(O, T, c) {
    const ids = ['s4f', 's4g', 's4h'], cur = T ? T.lane : -1;
    const lanes = O.lanes.map((l, i) => { const id = ids[i - 1], st = id && DATA.STAGES[3].orders[1].steps.find(s => s.id === id), got = id && (c.got[id] !== undefined || !T); return { n: l.n, b: l.kda, hi: i === cur, lab: i === 0 ? '활성 ○' : got ? st.opts.find(x => x.ok).t.replace(/\(.*\)/, '') : `활성 ${l.act ? '○' : '×'}`, labCls: got ? 'ans' : '' }; });
    return `<div class="pair">${gel({ unit: 'kDa', max: 90, min: 12, ladder: [15, 25, 50, 75], lanes, h: 230 })}<ul class="facts"><li>야생형: 60 kDa · 활성 ○</li>${O.lanes.slice(1).map(l => `<li class="${cur >= 0 && O.lanes[cur] === l ? 'now' : ''}">${l.n}: ${l.kda} kDa · 활성 ${l.act ? '○' : '×'}</li>`).join('')}</ul></div>`;
  }
  function cftr(O, T, c) {
    const fin = !T;
    return `<div class="cell"><span class="org">핵<em>DNA → mRNA</em></span><i>→</i><span class="org${fin ? ' bad' : ''}">소포체<em>${fin ? '잘못 접힘 → 분해' : '번역 · 접힘'}</em></span><i>→</i><span class="org${fin ? ' off' : ''}">골지체<em>다듬기</em></span><i>→</i><span class="org${fin ? ' off' : ''}">세포막<em>CFTR(Cl⁻ 통로)${fin ? ' 적음' : ''}</em></span></div><p class="fine">ΔF508: 508번 Phe(페닐알라닌) 하나가 빠진 CFTR</p>`.replace(/Cl⁻/g, 'Cl<sup>−</sup>');
  }

  // ---------- 5판 ----------
  function wobble(O, T, c) {
    const a = O.anti;      // 3′→5′
    return `<div class="pairs"><div class="prow"><b class="sname">코돈</b><span class="end">5′</span>${tile('A')}${tile('U')}<span class="cx b wob">${!T ? '<small>U·C·A</small>' : '?'}</span><span class="end">3′</span></div><div class="prow bars"><b class="sname"></b><span class="end"></span><i>┃</i><i>┃</i><i class="w">┆</i><span class="end"></span></div><div class="prow"><b class="sname">안티코돈</b><span class="end">3′</span>${[...a].map((x, i) => tile(x, i === 2 ? 'ino' : '')).join('')}<span class="end">5′</span></div><p class="fine">셋째 자리(코돈 3′ ↔ 안티코돈 5′)가 워블 자리 · I = 이노신</p></div>`;
  }
  function supp(O, T, c) {
    const mu = CORE.mutate(DATA.LAB, O.mut), fin = !T, cods = []; for (let i = 0; i < mu.length; i += 3) cods.push(mu.slice(i, i + 3));
    return `<div class="pairs"><div class="prow"><b class="sname">mRNA</b><span class="end">5′</span>${cods.map((cd, k) => `<span class="cod${k === 4 ? ' stopc' : ''}">${[...cd].map(x => tile(x)).join('')}<em class="${k === 4 && !fin ? 'stop' : ''}">${k === 4 ? (fin ? 'Tyr' : '종결') : DATA.CODE[cd] === '*' ? '종결' : aa3(DATA.CODE[cd])}</em></span>`).join('')}<span class="end">3′</span></div><div class="trna"><span class="aa">Tyr</span><span class="stem"></span><span class="anti"><i>3′</i>${[...O.sup.anti].map(x => tile(x)).join('')}<i>5′</i></span><em>바뀐 tRNA<sup>Tyr</sup></em></div></div>`;
  }
  function edit(O, T, c) {
    const fin = !T;
    const row = (n, cd, ko, len, note) => `<div class="erow"><b class="sname">${n}</b><span class="seqbox">APOB 유전자</span><i>→</i><span class="seqbox mono">mRNA …${[...cd].map(x => tile(x)).join('')}…</span><i>→</i><span class="bar" style="--p:${len}"><b>${len === 100 ? 'ApoB-100' : len === 48 ? 'ApoB-48' : '?'}</b></span>${note ? `<em>${note}</em>` : ''}</div>`;
    return `<div class="edit">${row('간', 'CAA', 0, 100, '')}${row('소장(정상)', 'UAA', 0, 48, 'APOBEC-1: C → U')}${row('소장(효소 없음)', 'CAA', 1, fin ? 100 : 0, fin ? '편집 없음' : 'APOBEC-1 ✗')}</div><p class="fine">CAA = Gln(글루타민) · UAA = 종결 · DNA 는 세 줄 모두 같습니다</p>`;
  }
  // 머리핀 하나: stem 은 아래에서 위로 쌓인 짝들(왼쪽 = 5′ 쪽 가닥) · tail 은 3′ 꼬리. stem 이 없으면 곧은 RNA 한 줄
  function hp(x, stem, tail, lab) {
    const n = stem.length, h = 18, base = 36 + n * h; let s = `<text x="${x + 32}" y="14" class="lab" text-anchor="middle">${lab}</text>`;
    if (!n) return s + `<text x="${x}" y="96" class="tail">5′··${tail}</text>`;
    stem.forEach((p, i) => { const y = 36 + (n - 1 - i) * h; s += `<text x="${x + 16}" y="${y}" class="nt" text-anchor="middle">${p[0]}</text><text x="${x + 48}" y="${y}" class="nt" text-anchor="middle">${p[1]}</text><line x1="${x + 24}" y1="${y - 5}" x2="${x + 40}" y2="${y - 5}" class="hb"/>`; });
    return s + `<path d="M${x + 16} 22 Q${x + 32} 2 ${x + 48} 22" class="loop"/><text x="${x + 20}" y="${base + 4}" class="tail" text-anchor="end">5′··</text><text x="${x + 44}" y="${base + 4}" class="tail">${tail}</text>`;
  }
  function term(O, T, c) {
    const GC = [['G', 'C'], ['C', 'G'], ['G', 'C'], ['G', 'C'], ['C', 'G']];
    return `<svg class="term" ${sz(680, 150)} role="img" aria-label="RNA 의 3′ 끝 셋">${hp(40, GC, '··UUUUUUUU-3′', '가')}${hp(270, GC, '··ACAGCAGC-3′', '나')}${hp(480, [], 'ACUAGCAUCUUUUUUUU-3′', '다')}</svg>`;
  }
  function chain(O, T, c) {
    const azt = T ? T.id === 's5f' : true, tpl = 'TACGGATCCA', made = 'ATGCC', end = azt ? 'T' : '';
    return `<div class="pairs"><div class="prow"><b class="sname">주형</b><span class="end">3′</span>${[...tpl].map(x => tile(x)).join('')}<span class="end">5′</span></div><div class="prow"><b class="sname">새 가닥</b><span class="end">5′</span>${[...made].map((x, i) => tile(x, i < 3 ? 'pr' : '')).join('')}${end ? tile(end, 'azt') : ''}<span class="cx b ghost tipq">${azt ? '✗' : '?'}</span><span class="tag3">${azt ? '3′–N₃ (AZT) · –OH 없음' : '3′–OH'}</span></div><p class="fine">회색 칸 = 프라이머 · 새 가닥은 → 쪽(5′→3′)으로만 자랍니다</p></div>`.replace(/N₃/g, 'N<sub>3</sub>');
  }

  const FIG = { splice, gel2, blot, cftr, wobble, supp, edit, term, chain };
  function fig(O, T, c) {
    if (O.gene) return dna(O, T, c);
    if (O.segs) return segs(O, T, c);
    if (O.rna) return strip(O, T, c);
    if (O.lab) return mut(O, T, c);
    return FIG[O.fig] ? FIG[O.fig](O, T, c) : '';
  }
  // 코돈표(4 × 4 칸, 칸마다 셋째 자리 넷)
  function codes() {
    const B = DATA.BASES;
    return `<table class="codes"><thead><tr><th>첫째</th>${[...B].map(b => `<th>둘째 ${b}</th>`).join('')}</tr></thead><tbody>${[...B].map(a => `<tr><th>${a}</th>${[...B].map(b => `<td>${[...B].map(x => { const cd = a + b + x, k = DATA.CODE[cd]; return `<span class="${k === '*' ? 'stop' : k === 'M' ? 'met' : ''}"><b>${cd}</b>${k === '*' ? '종결' : aa3(k)}</span>`; }).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  return { fig, codes, gel, esc, tx, tile };
})();
