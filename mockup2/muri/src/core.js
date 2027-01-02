/* 섬의 무리 — 규칙. 화면을 모른다(node 에서 검사가 그대로 쓴다).
   한 판 = 물음 넷. 바른 보기를 고르면 섬에서 일이 일어나고(교배 · 올빼미 · 여러 세대) 다음 물음으로 간다.
   틀리면 그 보기가 꺼지고 왜 틀렸는지 한 문장. 한 번 틀리면 귀띔을 열 수 있고, 두 번 틀리면 귀띔이 저절로 열린다.
   우연은 모두 씨앗을 받는 난수(mulberry32)로 낸다: 같은 판은 언제 해도 같은 섬이 나온다(?seed= 로 바꿀 수 있다).
   view(S) 는 지금 화면에 보여도 되는 것만 낸다(아직 묻는 값은 「?」로 가린다). */
(function (root) {
  'use strict';
  const D = root.DATA || require('./data.js');
  const { STAGES, HERD, DRIFT, INBREED, KIDS } = D;

  // ---------- 셈 ----------
  const rng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffle = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const hw = q => ({ AA: (1 - q) * (1 - q), Aa: 2 * (1 - q) * q, aa: q * q });                    // 하디-바인베르크 기댓값
  const lethal = q => q / (1 + q);                                                                  // aa 가 번식 전에 모두 죽은 뒤의 q
  const inbred = (q, F) => { const p = 1 - q; return { AA: p * p + F * p * q, Aa: 2 * p * q * (1 - F), aa: q * q + F * p * q }; };
  const xl = q => ({ male: q, fAff: q * q, fCar: 2 * (1 - q) * q, all: (q + q * q) / 2 });          // X 연관 열성
  const binom = (n, p, R) => { let k = 0; for (let i = 0; i < n; i++) if (R() < p) k++; return k; };
  const wf = (N, q0, gens, R) => { const n2 = 2 * N; let c = Math.round(n2 * q0); const out = [c / n2]; for (let g = 0; g < gens; g++) { c = binom(n2, c / n2, R); out.push(c / n2); } return out; };     // 라이트-피셔 부동: 세대마다 대립유전자 2N 개를 다시 뽑는다
  const herdOf = (counts, R, sex) => shuffle(Object.entries(counts).flatMap(([g, n]) => Array.from({ length: n }, () => (sex ? { g, sex } : { g }))), R);
  const live = h => h.filter(x => !x.gone);
  const count = h => { const t = { AA: 0, Aa: 0, aa: 0 }; live(h).forEach(x => { t[x.g]++; }); return t; };
  const share = h => { const t = count(h), n = t.AA + t.Aa + t.aa || 1; return { AA: t.AA / n, Aa: t.Aa / n, aa: t.aa / n }; };
  const qOf = h => { const l = live(h); let a = 0; l.forEach(x => { a += x.g.split('').filter(c => c === 'a').length; }); return l.length ? a / (2 * l.length) : 0; };
  // 무작위 교배: 새끼마다 어미 둘(서로 다른 개체)을 뽑고 각자에게서 대립유전자 하나씩
  const mate = (h, n, R) => { const l = live(h), kids = []; for (let i = 0; i < n; i++) { const m = Math.floor(R() * l.length); let f = Math.floor(R() * (l.length - 1)); if (f >= m) f++; const g = [l[m].g[R() < .5 ? 0 : 1], l[f].g[R() < .5 ? 0 : 1]].sort().join(''); kids.push({ g }); } return kids; };
  const eat = h => { let n = 0; h.forEach(x => { if (x.g === 'aa' && !x.gone) { x.gone = true; n++; } }); return n; };
  const round = (x, d) => Math.round(x * 10 ** d) / 10 ** d;

  // ---------- 판 ----------
  const SETUP = {
    1: S => { S.herd = herdOf(HERD[1], S.R); },
    2: S => { S.herd = herdOf(HERD[2], S.R); S.genes = true; S.hist.push(gen(S, 0, .4)); },
    3: S => { S.herd = herdOf(HERD[3], S.R); S.hist.push(gen(S, 0, .25)); S.eaten = eat(S.herd); S.hist[0].qs = qOf(S.herd); },
    4: S => { S.herd = herdOf(HERD[4], S.R); S.genes = true; S.drift = { small: [], big: [] }; for (let i = 0; i < DRIFT.n; i++) S.drift.small.push(wf(DRIFT.small, DRIFT.q0, DRIFT.gens, S.R)); for (let i = 0; i < DRIFT.n; i++) S.drift.big.push(wf(DRIFT.big, DRIFT.q0, DRIFT.gens, S.R)); },
    5: S => { const H = HERD[5]; S.herd = herdOf({ A: H.male.A, a: H.male.a }, S.R, 'm').concat(herdOf(H.female, S.R, 'f')); S.x = true; },
  };
  // 한 세대의 기록: 새끼의 기댓값(어미 대립유전자 빈도 q0 의 HW)과 실제
  function gen(S, g, q0) { return { g, q0, exp: hw(q0), act: share(S.herd), q: qOf(S.herd), n: live(S.herd).length }; }
  const FX = {
    reveal: S => { S.genes = true; },
    mate: S => { const q0 = qOf(S.herd); S.herd = mate(S.herd, KIDS, S.R); S.g++; S.hist.push(gen(S, S.g, q0)); },
    eat: S => { S.eaten = eat(S.herd); S.hist[S.hist.length - 1].qs = qOf(S.herd); },
    run: S => { while (S.g < 4) { FX.mate(S); FX.eat(S); } },
    inbreed: S => { S.herd = herdOf(HERD.inbred, S.R); S.inbred = true; },
  };

  function newStage(id, seed, o) {      // o.noGuide = 연습판 화살표 없이(따라 풀기 · 따라 풀어 본 사람의 혼자 풀기)
    const st = STAGES[id - 1]; if (!st) return null; o = o || {};
    const S = { id, st, seed: seed || st.seed, R: rng(seed || st.seed), step: 0, wrong: 0, hints: 0, stepWrong: 0, stepHint: false, off: [], done: false, g: 0, hist: [], herd: [], genes: false, eaten: 0, log: [] };
    SETUP[id](S);
    S.cur = () => st.steps[S.step] || null;
    S.guided = () => !S.done && !o.noGuide && (st.guide || []).includes(S.step);
    S.canHint = () => !S.done && !S.guided() && S.stepWrong >= 1 && !S.stepHint;
    S.hint = () => { const sp = S.cur(); if (!sp) return ''; if (!S.stepHint) { S.stepHint = true; S.hints++; } return sp.hint; };
    S.answer = i => {
      const sp = S.cur(); if (!sp) return { ok: false, why: '' };
      const c = sp.ch[i]; if (!c || S.off.includes(i)) return { ok: false, off: true };
      if (i !== sp.a) {
        S.wrong++; S.stepWrong++; S.off.push(i);
        const auto = S.stepWrong >= 2 && !S.stepHint && !S.guided(); if (auto) S.hint();
        const left = sp.ch.map((_, j) => j).filter(j => !S.off.includes(j));
        S.log.push({ step: S.step, i, ok: false });
        return { ok: false, wrong: true, why: c.why, auto, hint: auto ? sp.hint : '', shown: left.length === 1 };
      }
      const helped = S.guided() || S.stepHint || sp.ch.length - S.off.length === 1 && S.off.length > 0;
      S.log.push({ step: S.step, i, ok: true, helped });
      (sp.fx || []).forEach(f => FX[f](S));
      S.step++; S.stepWrong = 0; S.stepHint = false; S.off = [];
      if (S.step >= st.steps.length) S.done = true;
      return { ok: true, helped, done: sp.done, fx: sp.fx || [], end: S.done };
    };
    S.stars = sec => [S.wrong <= 1, S.hints === 0, sec <= st.par];
    return S;
  }

  // ---------- 보이는 것 ----------
  // 무리: 그릴 개체들 · 유전자 아이콘을 보일지 · 한 줄 설명
  function herdView(S) {
    const id = S.id, k = S.step;
    if (id === 4 && !S.inbred) return { cells: S.herd, cols: 4, genes: true, big: true, cap: '작은 섬에 닿은 4마리 · 큰 섬은 q = 0.1' };
    if (id === 4) return { cells: S.herd, cols: 10, genes: true, cap: '사촌끼리 짝지은 작은 섬 20마리 · AA 13 · Aa 6 · aa 1' };
    if (id === 5) return { cells: S.herd, cols: 10, genes: S.genes, x: true, split: ['수컷 50', '암컷 50'], cap: S.genes ? '수컷은 점 하나(X) · 암컷은 점 둘 · ○ 가 a' : '줄무늬 = a 를 가진 X 만 있음' };
    const t = count(S.herd), n = live(S.herd).length;
    const cap = id === 1 ? (S.genes ? `AA ${t.AA} · Aa ${t.Aa} · aa ${t.aa}` : `갈색 ${t.AA + t.Aa} · 흰 털 ${t.aa} · 모두 ${n}마리`)
      : id === 2 ? `G${S.g}(${S.g ? S.g + '번째 새끼' : '처음 무리'}) · AA ${t.AA} · Aa ${t.Aa} · aa ${t.aa}`
      : `G${S.g} 새끼 ${S.herd.length}마리 · 올빼미가 흰 털 ${S.eaten}마리를 잡아먹음`;
    return { cells: S.herd, cols: 10, genes: S.genes, cap };
  }
  // 막대 · 선. null 인 값은 「?」로 그린다
  function chartView(S) {
    const id = S.id, k = S.step, done = S.done;
    const groups = (e, a) => ['AA', 'Aa', 'aa'].map(g => ({ k: g, exp: e ? e[g] : null, act: a ? a[g] : null }));
    if (id === 1) {
      const t = share(S.herd), c = count(S.herd);
      return { title: '이 섬 · 100마리', pq: k >= 2 ? { p: .6, q: .4 } : { p: null, q: null }, series: ['기댓값', '실제'],
        groups: [{ k: 'AA', exp: k >= 3 ? .36 : null, act: k >= 3 ? t.AA : null }, { k: 'Aa', exp: k >= 3 ? .48 : null, act: k >= 3 ? t.Aa : null }, { k: 'aa', exp: k >= 2 ? .16 : null, act: k >= 1 ? t.aa : null }],
        pheno: k < 3 ? [['갈색', c.AA + c.Aa], ['흰 털', c.aa]] : null, note: k >= 3 ? '기댓값 = p² · 2pq · q²' : '갈색은 AA 인지 Aa 인지 아직 모릅니다' };
    }
    if (id === 2) {
      const h = S.hist[S.hist.length - 1], g = S.g, known = g === 0 ? k >= 1 : done;      // 지금 세대의 q 는 다음 물음을 풀 때까지 가린다
      return { title: g ? `G${g} · 무작위 교배로 난 새끼 100마리` : 'G0 · 건너온 무리 100마리', pq: known ? { p: 1 - h.q, q: h.q } : { p: null, q: null }, series: ['기댓값', '실제'],
        groups: groups(g === 0 && k < 1 ? null : h.exp, h.act), note: g ? `기댓값은 어미 무리의 q(${round(h.q0, 2)})로 셈: p² · 2pq · q²` : (k >= 1 ? 'q = 0.4 일 때의 기댓값과 견주세요' : 'q 를 셀 때까지 기댓값은 가립니다'),
        hist: S.hist.map((x, i) => ({ g: x.g, q: i < S.hist.length - 1 || known ? x.q : null })) };
    }
    if (id === 3) {
      const h = S.hist[S.hist.length - 1], line = [{ g: 0, exp: .25, act: S.hist[0].q }];
      // 선: 세대마다 새끼의 q. 살아남은 무리의 q 는 다음 세대 새끼의 기댓값이 된다
      let q = .25; for (let g = 1; g <= 4; g++) { q = lethal(q); const seen = g === 1 ? k >= 1 : g === 2 ? k >= 3 : done; if (!seen) break; const hh = S.hist[g - 1]; line.push({ g, exp: q, act: hh && hh.qs !== undefined ? hh.qs : null }); }
      return { title: `G${S.g} · 새끼 ${S.herd.length}마리`, pq: { p: 1 - h.q, q: h.q }, series: ['기댓값', '실제'], groups: groups(h.exp, h.act), fmt: 'pct',
        line: { pts: line, half: done, max: .3, lab: '세대마다 새끼의 q' }, note: done ? '점선 = 반씩 준다면(틀린 생각)' : '올빼미는 새끼가 자라 번식하기 전에 옵니다' };
    }
    if (id === 4) {
      if (S.inbred || k >= 3) { const r = hw(INBREED.q), f = inbred(INBREED.q, INBREED.F); return { title: 'q = 0.2 · 짝짓는 방식만 다를 때', series: ['무작위 교배', '사촌끼리'], groups: ['AA', 'Aa', 'aa'].map(g => ({ k: g, exp: r[g], act: S.inbred ? f[g] : null })), pq: { p: .8, q: .2 }, note: S.inbred ? '동형접합이 늘고 이형접합이 준다 · q 는 그대로' : '사촌끼리 짝지으면 어떻게 될까요?' }; }
      if (k >= 1) return { title: '12세대 동안의 q', drift: S.drift, note: '붉은 선 = 4마리 섬 · 푸른 선 = 200마리 섬' };
      return { title: '섬마다 q', series: ['q'], groups: [{ k: '큰 섬', exp: null, act: .1 }, { k: '작은 섬', exp: null, act: k >= 1 ? .25 : null }], note: '4마리의 대립유전자는 8개' };
    }
    const X = xl(.08), f = S.herd.filter(x => x.sex === 'f'), fn = f.length, fc = { AA: 0, Aa: 0, aa: 0 }; f.forEach(x => { fc[x.g]++; });
    return { title: '수컷 50 · 암컷 50', series: ['기댓값', '실제'], fmt: 'pct',
      groups: [{ k: 'X<sup>A</sup>Y', exp: .92, act: .92, sex: '수' }, { k: 'X<sup>a</sup>Y', exp: X.male, act: .08, sex: '수' },
        { k: 'X<sup>A</sup>X<sup>A</sup>', exp: k >= 3 ? (1 - .08) ** 2 : null, act: S.genes ? fc.AA / fn : null, sex: '암' }, { k: 'X<sup>A</sup>X<sup>a</sup>', exp: k >= 3 ? X.fCar : null, act: S.genes ? fc.Aa / fn : null, sex: '암' }, { k: 'X<sup>a</sup>X<sup>a</sup>', exp: k >= 2 ? X.fAff : null, act: S.genes ? fc.aa / fn : null, sex: '암' }],
      pq: k >= 1 ? { p: .92, q: .08 } : { p: null, q: null }, note: S.genes ? '실제는 이 50마리 · 0.64% 는 156마리에 1마리꼴' : '암컷의 유전자는 아직 가렸습니다' };
  }
  const view = S => ({ herd: herdView(S), chart: chartView(S) });

  const CORE = { rng, shuffle, hw, lethal, inbred, xl, binom, wf, herdOf, count, share, qOf, mate, eat, newStage, view, round, FX };
  root.CORE = CORE;
  if (typeof module !== 'undefined') module.exports = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
