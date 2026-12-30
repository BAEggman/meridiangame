/* 대사 노선도 — 규칙. 화면 없이 돈다(node 에서 검사가 그대로 쓴다).
   flow : 역을 닫았을 때 오래 두면 어떻게 되나. 밖에서 들어오는 대사물(src)부터 열린 역을 따라 승객이 닿는 곳을 찾는다.
          닿지 않으면 ↓(빔), 닿는데 바로 다음 역이 닫혔으면 ↑(쌓임), 쌓인 것이 옆 노선(spill)으로 넘치면 그 끝도 ↑.
   now  : 닫은 직후. 만드는 역은 도는데 쓰는 역이 멈추면 ↑, 만드는 역이 모두 멈추고 쓰는 역은 돌면 ↓ (캘빈 회로처럼 도는 노선).
   ledger : 출발 승객 1명 기준으로 역마다 지나는 승객 수를 세고, 표(ATP · NADH …)를 곱해 더한다. skip 은 건너뛴 역의 몫(0 ~ 1).
   그 밖에 효소 속도식(미카엘리스-멘텐 · 라인위버-버크) · 작용제 용량-반응(operational model) · 판정 · 별. */
(function (root) {
  'use strict';
  const D = root.DATA || require('./data.js');
  const { RATE, STAGES } = D;
  const map = id => typeof id === 'string' ? D.map(id) : id;
  const stations = M => Object.keys(M.e).filter(id => !M.e[id].auto);
  const powersOf = (M, eid) => Object.keys(M.p || {}).filter(p => M.p[p].to.includes(eid));
  const works = (M, eid, cut) => !cut.has(eid) && powersOf(M, eid).every(p => !cut.has(p));
  const asSet = c => c instanceof Set ? c : new Set(c || []);

  function flow(id, cut) {
    const M = map(id), C = asSet(cut), on = e => works(M, e, C), sup = {};
    for (const m in M.m) if (M.m[m].src) sup[m] = true;
    for (let more = true; more;) { more = false; for (const e in M.e) { const E = M.e[e]; if (on(e) && E.in.every(m => sup[m])) E.out.forEach(m => { if (!sup[m]) { sup[m] = true; more = true; } }); } }
    const lv = {};
    for (const m in M.m) lv[m] = !sup[m] ? 'down' : Object.keys(M.e).some(e => !M.e[e].spill && M.e[e].in.includes(m) && !on(e)) ? 'up' : 'norm';
    for (const e in M.e) if (M.e[e].spill && M.e[e].in.some(m => lv[m] === 'up')) M.e[e].out.forEach(m => { lv[m] = 'up'; });
    return lv;
  }
  function now(id, cut) {
    const M = map(id), C = asSet(cut), on = e => works(M, e, C), lv = {};
    for (const m in M.m) {
      const make = Object.keys(M.e).filter(e => M.e[e].out.includes(m)), use = Object.keys(M.e).filter(e => M.e[e].in.includes(m));
      lv[m] = use.some(e => !on(e)) && (M.m[m].src || make.some(on)) ? 'up' : make.length && make.every(e => !on(e)) && use.some(on) ? 'down' : 'norm';
    }
    return lv;
  }
  // 출발 승객(from) 1명이 지나는 수. 역의 첫 번째 들어감(in[0])으로 센다(옥살아세트산처럼 돌아오는 짝은 세지 않는다)
  function ledger(id, o) {
    const M = map(id), opt = o || {}, skip = opt.skip || {}, from = opt.from || Object.keys(M.m).find(m => M.m[m].src);
    const es = stations(M), n = {};
    for (let k = 0; k < 30; k++) { const c = { [from]: 1 }; es.forEach(e => { const E = M.e[e], v = n[E.in[0]] || 0; if (v) E.out.forEach(m => { c[m] = (c[m] || 0) + v; }); }); Object.assign(n, c); }
    const tot = { atp: 0, nadh: 0, fadh: 0, gtp: 0, co2: 0 }, by = {}, inv = { atp: 0 }, gain = { atp: 0 };
    es.forEach(e => { const E = M.e[e], v = n[E.in[0]] || 0, tk = E.tk || {}; if (!v) return; const k = 1 - (skip[e] || 0); by[e] = { n: v, tk, k };
      for (const t in tk) { tot[t] += tk[t] * v * k; if (t === 'atp') (tk[t] < 0 ? inv : gain).atp += tk[t] * v * k; } });
    return { tot, by, n, inv: inv.atp, gain: gain.atp, net: tot.atp };
  }
  const atpOf = (t, r) => { r = r || RATE; return t.atp + t.gtp + t.nadh * r.nadh + t.fadh * r.fadh; };
  // 포도당 1분자를 끝까지: 해당(세포질 NADH 는 셔틀로) + 피루브산마다 PDH · TCA 한 바퀴
  function glucose(o) {
    o = o || {}; const g = ledger('gly'), p = ledger('tca', { from: 'pyr' }), k = g.n.pyr;
    const old = o.old, r = old ? { nadh: 3, fadh: 2 } : RATE, cyto = old ? 3 : RATE[o.shuttle || 'cyto'];
    const mito = { atp: 0, gtp: p.tot.gtp * k, nadh: p.tot.nadh * k, fadh: p.tot.fadh * k, co2: p.tot.co2 * k };
    const atp = g.net + mito.gtp + mito.nadh * r.nadh + mito.fadh * r.fadh + g.tot.nadh * cyto;
    return { atp, gly: g.tot, mito, co2: mito.co2, cytoNadh: g.tot.nadh, pyr: k, rows: [['해당 (세포질)', { atp: g.net, nadh: g.tot.nadh }], ['PDH ×' + k, { nadh: ledger('tca', { from: 'pyr' }).by.pdh.tk.nadh * k, co2: k }], ['TCA ×' + k + ' 바퀴', { nadh: (p.tot.nadh - 1) * k, fadh: p.tot.fadh * k, gtp: p.tot.gtp * k, co2: (p.tot.co2 - 1) * k }]] };
  }

  // ---------- 효소 속도 ----------
  const mm = (S, Vmax, Km) => Vmax * S / (Km + S);
  function inhib(type, a, Vmax, Km) {      // a = [I] ÷ Ki. 순수한 세 가지
    Vmax = Vmax || 1; Km = Km || 1; const f = 1 + a;
    return type === 'comp' ? { Vmax, Km: Km * f } : type === 'non' ? { Vmax: Vmax / f, Km } : type === 'unc' ? { Vmax: Vmax / f, Km: Km / f } : { Vmax, Km };
  }
  const lb = k => ({ slope: k.Km / k.Vmax, y: 1 / k.Vmax, x: -1 / k.Km });       // 1/v = (Km/Vmax)(1/[S]) + 1/Vmax
  // 작용제(operational model, n = 1): 반응 ÷ 조직 최대 = τ[A] ÷ (KA + (1 + τ)[A]). 비가역 길항제가 수용체를 q 만큼 없애면 τ 가 (1 − q) 배
  const resp = (A, tau, KA) => tau * A / (KA + (1 + tau) * A);
  const agon = (tau, KA) => ({ Emax: tau / (1 + tau), EC50: KA / (1 + tau) });

  // ---------- 물음 ----------
  const cands = r => { const M = map(r.map); return r.can || stations(M).concat(Object.keys(M.p || {})); };
  // 검사표(mk)와 닫힌 곳(cut)의 예측이 어긋나는 것: [[대사물, 예측, 검사표]]
  const misfit = (r, cut) => { const lv = flow(r.map, cut); return (r.mk || []).filter(([m, want]) => lv[m] !== want).map(([m, want]) => [m, lv[m], want]); };
  function tkFits(r, e) { const tk = (map(r.map).e[e] || {}).tk || {}; return r.tk === 'atp-' ? tk.atp < 0 : r.tk === 'atp+' ? tk.atp > 0 : r.tk ? tk[r.tk] > 0 : false; }
  // 역 고르기. picked = 이미 맞힌 역들. { ok, done } · 틀리면 { ok: false, miss }
  function pick(r, id, picked) {
    picked = picked || [];
    if (!cands(r).includes(id)) return { ok: false, none: true };
    if (picked.includes(id)) return { ok: true, again: true, done: r.ans.every(a => picked.includes(a)) };
    if (r.ans.includes(id)) { const got = picked.concat(id); return { ok: true, done: r.ans.every(a => got.includes(a)) }; }
    return { ok: false, miss: r.mk ? misfit(r, [id]) : null };
  }
  const choose = (r, i) => i === r.ans ? { ok: true, done: true } : { ok: false, why: (r.ch[i] || {}).why || '' };
  const after = r => r.now ? now(r.map, r.cut) : r.cut ? flow(r.map, r.cut) : r.mk ? flow(r.map, r.ans) : null;    // 풀린 뒤에 노선도에 보일 모습
  // 별 셋: 적은 시도(틀림 1번까지) · 도움 없음 · 시간(기준 안)
  function stars(st, t) { const a = t.wrong <= 1, b = !t.help, c = t.ms <= st.par * 1000; return { n: 1 * a + 1 * b + 1 * c, few: a, alone: b, fast: c }; }
  const stage = id => STAGES[id - 1];

  const CORE = { flow, now, ledger, atpOf, glucose, mm, inhib, lb, resp, agon, cands, misfit, tkFits, pick, choose, after, stars, stage, works, stations, map };
  root.CORE = CORE;
  if (typeof module !== 'undefined') module.exports = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
