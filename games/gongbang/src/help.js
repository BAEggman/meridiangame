/* 운기 공방 — 힌트. 본보기 기계(sols.js)를 사람이 읽는 순서로 풀어 적고(HELP.plan), 지금 판에서 다음에 할 일 하나를 찾는다(HELP.next).
   화면 없이 node 로도 돈다: test/core.test.cjs 가 이 순서만 따라 해서 모든 주문이 풀리는지 본다. */
(function (root) {
  'use strict';
  const { PART, CMD, isArm, prog } = GB, NO = [...'①②③④⑤⑥⑦⑧⑨⑩⑪⑫'];
  const jong = s => { const c = s.charCodeAt(s.length - 1) - 0xac00; return c >= 0 && c % 28 > 0; }, J = (k, a, b) => QI.name(k).h + (jong(QI.name(k).k) ? a : b);
  const PLACE = { he: ['合 틀의 年 칸', '合 틀의 짝 칸'], ping: ['平 틀의 平 칸', '平 틀의 氣 칸'], dui: 0, sheng: 0, zhuan: 0, bond: '잇는 틀', bond3: '셋 잇는 틀', goal: '제단', well: '재료 자리' };
  const rank = p => p.t === 'well' ? 0 : p.t === 'goal' ? 2 : isArm(p.t) ? 3 : 1, name = t => t === 'he' ? '合 틀' : (PART[t].h && !PART[t].n.includes(PART[t].h) && !/bond/.test(t) ? PART[t].h + ' ' : '') + PART[t].n;
  const wide = (t, L) => isArm(t) || (t === 'goal' ? L.goal.cells : PART[t].cells).length > 1, cmdAt = (s, k) => s[k] || '.';

  // 팔의 줄을 「집어서 놓기까지」와 「돌아가기」로 끊고, 한 번 돌려 보아 무엇을 어디로 나르는지 적는다
  function plan(L, ref) {
    const parts = ref.map((p, i) => Object.assign({}, p, { id: i + 1 })).sort((a, b) => rank(a) - rank(b)), S = new GB.Sim(L, parts), P = S.P;
    const arms = S.arms.map((m, i) => { const s = m.prog, segs = [], at = []; let seg = null; const first = s.indexOf('g');
      for (let j = 0; j < P; j++) { const k = (first + j) % P, c = cmdAt(s, k); if (c === 'g') segs.push(seg = { carry: true, from: k, ks: [] }); else if (c !== '.' && !seg.carry && seg.ks.length === 0) seg.from = k; at[k] = seg; seg.ks.push(k); seg.to = k; if (c === 'd') segs.push(seg = { carry: false, from: k + 1, ks: [] }); }
      return { p: m.p, no: NO[i], s, segs: segs.filter(g => g.ks.some(k => cmdAt(s, k) !== '.')), at }; });
    for (let t = 0; t < P * 4 && !S.won && !S.fail; t++) {
      const k = t % P, was = new Map([...S.beads.values()].map(b => [b.id, { ...b }])), before = S.arms.map(m => ({ ...m.hold })); const ev = S.step();
      S.arms.forEach((m, i) => { const A = arms[i], c = cmdAt(A.s, k), g = A.at[k]; if (!g || !g.carry) return;
        if (c === 'g' && !g.bead) { const id = Object.values(m.hold)[0]; if (id) { g.bead = was.get(id).k; g.id = id; g.via = {}; g.spin = 0; } }
        if (g.id && !g.end) { if (c === '(' || c === ')') g.spin++; for (const e of ev) if (e.id === g.id && ['sheng', 'zhuan', 'ping'].includes(e.t)) g.via[e.t] = (g.via[e.t] || 0) + 1; }
        if (c === 'd' && g.id && !g.end) { const id = Object.values(before[i])[0], b = was.get(id); if (b && id === g.id) { g.end = b.k; const o = S.parts.find(p => p.cs.some(x => x[0] === b.q && x[1] === b.r) && !isArm(p.t)); g.place = o ? spot(o, b) : '빈 칸'; } } });
    }
    // 놓을 때 이어져 있었는지는 제단에 놓는 팔이면 주문의 꼴로 안다
    for (const A of arms) for (const g of A.segs) g.say = tell(g, L, A);
    return { parts, arms, groups: groups(L, parts, arms) };
  }
  function spot(p, b) { const i = p.cs.findIndex(c => c[0] === b.q && c[1] === b.r), x = PLACE[p.t]; return Array.isArray(x) ? x[i] || name(p.t) : x || name(p.t); }
  function tell(g, L, A) {
    if (!g.carry) return g === A.segs.filter(x => !x.carry).pop() ? '처음 자리로 돌아옵니다. 그래야 되풀이됩니다' : '다음 구슬을 집으러 돌아갑니다';
    if (!g.bead) return '구슬을 집어 나릅니다'; const via = Object.entries(g.via).map(([t, n]) => `${name(t)}${n > 1 ? `을 ${n}번` : '을'} 지나 ${J(g.end, '이', '가')} 됩니다`).join(', ');
    const lump = g.place === '제단' && L.goal.cells.length > 1; if (g.spin) return `${J(g.bead, '을', '를')} 집은 채 제자리에서 ${g.spin}번 돌려, 옆에 구슬이 하나씩 붙게 합니다. 다 붙으면 제단에 놓습니다`;
    return lump ? '이어진 덩이를 집어 제단에 놓습니다' : `${J(g.bead, '을', '를')} 집어 ${via ? via + '. ' : ''}${g.place || '빈 칸'}에 놓습니다`;
  }
  function groups(L, parts, arms) {
    const ws = parts.filter(p => p.t === 'well'), ts = parts.filter(p => rank(p) === 1), kinds = [...new Set(ts.map(p => p.t))], out = [{ n: '재료 놓기', li: [ws.map(p => QI.name(p.w).h).join(' · ')], has: ws }];
    if (ts.length) out.push({ n: '틀 놓기', li: kinds.map(t => { const n = ts.filter(p => p.t === t).length; return `${name(t)}${n > 1 ? ` ${n}개` : ''}: ${PART[t].say}`; }), has: ts });
    out.push({ n: '제단 놓기', li: ['다 된 구슬을 받을 자리'], has: parts.filter(p => p.t === 'goal') });
    for (const A of arms) out.push({ n: `${A.no} 팔 놓고 할 일 적기`, li: A.segs.filter(g => g.carry).map(g => g.say).filter((s, i, a) => a.indexOf(s) === i), has: [A.p], arm: A });
    return out;
  }
  const same = (a, b) => a.t === b.t && a.q === b.q && a.r === b.r;
  // 틀린 칸이 처음 나오는 자리(없으면 -1)
  const diff = (a, b) => { a = a || ''; b = b || ''; for (let k = 0; k < Math.max(a.length, b.length); k++) if (cmdAt(a, k) !== cmdAt(b, k)) return k; return -1; };
  const okPart = (p, r, L) => (p.w || '') === (r.w || '') && (!wide(r.t, L) || (p.rot || 0) === (r.rot || 0)) && (!isArm(r.t) || (p.len || 1) === (r.len || 1));
  // 지금 판에서 다음에 할 일. ui = { hold, sel, cur }. k 는 누를 단추, s 는 할 말, do 는 「대신 하기」가 할 일
  function next(L, pl, parts, ui) {
    const h = ui.hold, stray = parts.find(p => !pl.parts.some(r => same(p, r))), G = pl.groups, gi = r => G.findIndex(g => g.has.includes(r) || g.arm && g.arm.p.id === r.id);
    if (stray) return h ? { k: 'bun', s: '든 것을 먼저 내려놓으세요', do: { t: 'stray' }, g: -1 } : ui.sel === stray.id ? { k: 'bdrop', s: '이 풀이에 없는 부품입니다. 치우세요', do: { t: 'stray' }, g: -1 } : { k: `h${stray.q},${stray.r}`, s: '이 풀이에 없는 부품입니다. 눌러서 고르세요', do: { t: 'stray' }, g: -1 };
    for (const r of pl.parts) {
      const p = parts.find(x => same(x, r)), nm = r.t === 'well' ? QI.name(r.w).h : name(r.t), g = gi(r), base = { g, r }, set = { t: 'part', r }, obj = r.t === 'well' ? J(r.w, '을', '를') : nm + (jong(nm) ? '을' : '를');
      if (!p) {
        if (!h || h.id || h.t !== r.t || (h.w || '') !== (r.w || '')) return { ...base, k: 'i' + r.t + (r.w || ''), s: `오른쪽에서 ${obj} 고르세요`, do: set };
        if (wide(r.t, L) && (h.rot || 0) !== (r.rot || 0)) return { ...base, k: 'bturn', s: `「돌리기」를 ${GB.mod((r.rot || 0) - (h.rot || 0), 6)}번 눌러 방향을 맞추세요`, do: set };
        if (isArm(r.t) && (h.len || 1) !== (r.len || 1)) return { ...base, k: 'blen', s: `길이를 ${r.len || 1}로 맞추세요`, do: set };
        return { ...base, k: `h${r.q},${r.r}`, s: `빛나는 칸에 ${obj} 놓으세요`, do: set };
      }
      if (!okPart(p, r, L)) {
        const cell = { ...base, k: h ? 'bun' : `h${r.q},${r.r}`, s: h ? '든 것을 먼저 내려놓으세요' : p.t === 'well' ? '재료가 다릅니다. 눌러서 고르세요' : `${nm}의 방향이 다릅니다. 눌러서 고르세요`, do: set }; if (h || ui.sel !== p.id) return cell;
        if ((p.w || '') !== (r.w || '')) return { ...base, k: 'iwell' + r.w, s: `오른쪽에서 ${J(r.w, '을', '를')} 눌러 끼우세요`, do: set, swap: true };
        if ((p.len || 1) !== (r.len || 1)) return { ...base, k: 'blen', s: `길이를 ${r.len || 1}로 맞추세요`, do: set }; return { ...base, k: 'bturn', s: '방향이 맞을 때까지 돌리세요', do: set };
      }
      if (isArm(r.t)) {
        const k = diff(prog(p), prog(r)); if (k < 0) continue; const A = pl.arms.find(a => a.p.id === r.id), c = cmdAt(prog(r), k), seg = A.at[k], act = { t: 'prog', r, seg, k }, why = seg && c !== '.' ? seg.say : '';
        if (ui.cur.arm !== p.id || ui.cur.c !== k) return { g, seg, k: `t${p.id}_${k}`, s: `${A.no} 줄의 ${k + 1}박 칸을 누르세요`, why, do: act, col: k };
        return { g, seg, k: 'c' + c, s: `「${CMD[c].n}」`, why, do: act, col: k };
      }
    }
    return { k: 'play', s: '다 되었습니다. 「돌리기」를 누르세요', do: { t: 'play' }, g: G.length };
  }
  // 「대신 하기」: 부품 하나, 또는 팔의 일 한 토막을 통째로. parts 를 바꾸고 적는 칸을 돌려준다
  function apply(pl, parts, d, uid) {
    if (d.t === 'stray') { for (let i = parts.length; i--;) if (!pl.parts.some(r => same(parts[i], r))) parts.splice(i, 1); return null; }
    if (d.t === 'part') { let p = parts.find(x => same(x, d.r)); const { prog: x, id, cs, ...rest } = d.r; if (p) Object.assign(p, rest); else parts.push(p = Object.assign(rest, { id: uid() }, isArm(d.r.t) ? { prog: '' } : {})); return isArm(p.t) ? { arm: p.id, c: diff(prog(p), prog(d.r)) < 0 ? 0 : diff(prog(p), prog(d.r)) } : null; }
    if (d.t === 'prog') { const p = parts.find(x => same(x, d.r)), want = prog(d.r), a = [...(p.prog || '')]; let k = d.k; for (;;) { while (a.length <= k) a.push('.'); a[k] = cmdAt(want, k); const n = diff(a.join(''), want); if (n < 0 || !d.seg || !d.seg.ks.includes(n) || n < k) break; k = n; } p.prog = prog({ prog: a.join('') }); return { arm: p.id, c: k + 1 }; }
    return null;
  }
  const done = (pl, parts, L) => pl.groups.map(g => g.has.every(r => { const p = parts.find(x => same(x, r)); return p && okPart(p, r, L) && (!isArm(r.t) || diff(prog(p), prog(r)) < 0); }));
  root.HELP = { plan, next, apply, done };
})(typeof window !== 'undefined' ? window : globalThis);
