/* 활동전위 박자 — 규칙. 화면을 모른다(node 에서 그대로 돈다). 시계는 바깥에서 준다: tick(S, ms) 로 흘리고 press(S, 자리) 로 누른다.
   그래서 같은 입력이면 늘 같은 결과다(검사 · ?fast=1).
   한 판 = 박(bpm)에 맞춰 흘러가는 그래프 하나. 표(note)가 지금 줄에 닿을 때 바른 단추를 누른다.
   - 표보다 TIME.early 일찍 ~ TIME.late 늦게까지 받는다. 바르면 「딱 · 좋아요 · 괜찮아요」.
   - 틀린 단추: 왜 틀렸는지 한 문장, 틀린 꼴이 잠깐 그려지고 그 칸의 처음(한 박 앞)으로 되감는다.
   - 놓침(늦게까지 안 누름): 잠깐 멈췄다가 되감는다. 박을 놓쳐도 다시 해 볼 수 있다.
   - 같은 표에서 두 번 막히면 바른 단추가 빛난다(귀띔 · 도움 받음).
   - guide 표(연습판의 처음 몇 개)는 표에서 시계가 서서 기다린다. 틀려도 시도로 세지 않고, 기다린 시간도 세지 않는다.
   - 별 셋: 다시 한 것(틀림 + 놓침)이 한 번 이하 · 귀띔(또는 판 중의 도감) 없이 · 제한 시간(곡 길이 × 1.15 + 6초) 안.
   - 따라 풀기(app.js): start(id, { waitAll }) 이면 모든 표에서 시계가 서서 기다리고 틀린 단추도 세지 않는다(첫 바퀴). { noGuide } 이면 연습판의 기다림을 끈다.
   - 읽을 틈: 새 물음이 나온 때(앞 표)부터 그 표가 지금 줄에 닿기까지 적어도 readMs(물음 글자 수 · 바뀐 단추 이름) 를 둔다.
     모자라면 그 칸의 맨 앞에 그래프가 그대로 머무는 박을 반 박 단위로 더한다(물음이 긴 2 ~ 5판). 꼴이 이어져야 하는 칸(lead 가 빈 1판의 꼭대기 · 불응기)과 기다려 주는 표는 그대로. */
(function (root) {
  'use strict';
  const D = root.DATA || require('./data.js');
  const T = D.TIME;
  const EASE = { lin: x => x, in: x => x * x, out: x => 1 - (1 - x) * (1 - x), io: x => x * x * (3 - 2 * x), '': x => x };
  const stageOf = id => D.STAGES.find(s => s.id === id);
  const beatMs = (st, o) => 60000 / (st.bpm * (o && o.slow ? T.slow : 1));

  // 조각 [박, 값, 꼴, 이름] 들을 시각이 붙은 토막으로 편다
  function lay(segs, t, v, bm, out, labels) {
    for (const s of segs || []) {
      const [b, to, e, lab] = s, d = b * bm, v1 = to === null || to === undefined ? v : to;
      out.push({ t0: t, t1: t + d, v0: v, v1, e: e || 'lin' });
      if (lab && labels) labels.push({ t0: t, t1: t + d, v0: v, v1, text: lab });
      t += d; v = v1;
    }
    return [t, v];
  }
  // 토막들에서 t 때의 값(이분 찾기)
  function at(ps, t, dflt) {
    if (!ps.length) return dflt;
    if (t <= ps[0].t0) return ps[0].v0;
    let lo = 0, hi = ps.length - 1;
    if (t >= ps[hi].t1) return ps[hi].v1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (ps[m].t1 < t) lo = m + 1; else hi = m; }
    const p = ps[lo], d = p.t1 - p.t0, x = d > 0 ? Math.min(1, Math.max(0, (t - p.t0) / d)) : 1;
    return p.v0 + (p.v1 - p.v0) * (EASE[p.e] || EASE.lin)(x);
  }
  // 물음을 읽고 고를 틈(ms): 바탕 + 물음 글자 수 + (단추 이름이 바뀌면) 새 이름의 글자 수
  const readMs = (q, lanes, prev) => T.read[0] + T.read[1] * q.length + (lanes !== prev ? T.read[2] * lanes.reduce((a, l) => a + l[0].length + (l[1] || '').length, 0) : 0);
  // 한 판의 악보: 바른 길로 갔을 때의 그래프 · 표마다의 시각과 값
  function chart(id, o) {
    const st = stageOf(id), bm = beatMs(st, o), tl = [], labels = [], notes = [], ghosts = [], start = -T.count * bm;
    let t = 0, v = st.v0, prevTn = start, prevLanes = null;
    st.steps.forEach((s, i) => {
      const t0 = t, lanes = D.lanesOf(st, s), leadMs = (s.lead || []).reduce((a, x) => a + x[0], 0) * bm;
      if (s.lead && s.lead.length && !s.guide) { const short = readMs(s.q, lanes, prevLanes) - (t + leadMs - prevTn); if (short > 0) [t, v] = lay([[Math.ceil(short / bm * 2) / 2, null]], t, v, bm, tl); }      // 읽을 틈이 모자라면 그래프가 머무는 박을 더한다
      const tl0 = t;
      [t, v] = lay(s.lead, t, v, bm, tl, labels);
      const tn = t, vn = v;
      if (s.ghost) { const g = []; lay(s.ghost, s.ghostAt === 'note' ? tn : tl0, st.v0, bm, g); ghosts.push(g); }
      [t, v] = lay(s.good, t, v, bm, tl, labels);
      notes.push({ i, s, k: s.k, tn, vn, t0, t1: t, ok: s.ok, guide: !!s.guide, lanes });
      prevTn = tn; prevLanes = lanes;
    });
    [t, v] = lay(st.tail, t, v, bm, tl, labels);
    const end = t;
    return { st, bm, tl, labels, notes, ghosts, start, end, par: Math.round((end - start) * 1.15 + 6000) };
  }

  function start(id, o) {
    const C = chart(id, o);
    return { id, C, o: o || {}, t: C.start, i: 0, phase: 'play', fails: {}, helped: {}, guided: {}, hint: -1, res: [], tries: 0, wrong: 0, miss: 0, real: 0, fail: null, failEnd: 0, ev: [], stars: null };
  }
  const cur = S => S.C.notes[S.i] || null;
  const say = (S, t, o) => S.ev.push(Object.assign({ t }, o || {}));
  function finish(S) {
    S.phase = 'done';
    const st = { tries: S.tries <= T.okTries, help: !Object.keys(S.helped).length, time: S.real <= S.C.par };
    st.n = (st.tries ? 1 : 0) + (st.help ? 1 : 0) + (st.time ? 1 : 0); S.stars = st;
    say(S, 'done', { stars: st });
  }
  function fail(S, n, kind, lane) {
    S.tries++; if (kind === 'miss') S.miss++; else S.wrong++;
    S.fails[n.i] = (S.fails[n.i] || 0) + 1;
    const bad = kind === 'wrong' && n.s.bad && n.s.bad[lane], ps = [];
    if (bad && bad.shape) lay(bad.shape, n.tn, n.vn, S.C.bm, ps);
    S.phase = 'fail'; S.fail = { kind, lane, i: n.i, ps };
    S.failEnd = Math.max(S.t, n.tn) + (kind === 'miss' ? T.missHold : T.fail);
    say(S, kind, { i: n.i, lane, k: n.k, why: bad ? bad.why : '' });
    if (S.fails[n.i] >= T.hintAfter && !S.helped[n.i]) { S.helped[n.i] = true; S.hint = n.ok; say(S, 'hint', { i: n.i, lane: n.ok }); }
  }
  function retry(S) {
    const n = cur(S), prev = S.C.notes[n.i - 1]; S.phase = 'play'; S.fail = null;
    S.t = Math.max(prev ? prev.tn + 1 : S.C.start, n.t0 - S.C.bm * T.back);      // 그 칸의 처음보다 조금 앞. 이미 푼 표는 다시 지나지 않는다
    say(S, 'retry', { i: n.i, at: S.t });
  }
  function step(S, dt) {
    if (S.phase === 'done' || S.phase === 'wait') return;      // 연습판이 기다려 주는 동안은 시간 별에 세지 않는다
    S.real += dt; S.t += dt;
    if (S.phase === 'fail') { if (S.t >= S.failEnd) retry(S); return; }
    const n = cur(S);
    if (!n) { if (S.t >= S.C.end) finish(S); return; }
    if (((n.guide && !S.o.noGuide) || S.o.waitAll) && !S.guided[n.i] && S.t >= n.tn) { S.real -= S.t - n.tn; S.t = n.tn; S.phase = 'wait'; say(S, 'wait', { i: n.i }); return; }
    if (S.t > n.tn + T.late) fail(S, n, 'miss', -1);
  }
  // 시계를 ms 만큼 흘린다(큰 값도 잘게 나눠 차례대로)
  function tick(S, ms) { let left = Math.max(0, ms); while (left > 0 && S.phase !== 'done') { const d = Math.min(left, 40); left -= d; step(S, d); } }
  // 지금 표의 시각까지 흘린다(검사 · 빠른 보기)
  function toNote(S, off) { const n = cur(S); if (!n || S.phase === 'done') return; if (S.phase === 'fail') tick(S, S.failEnd - S.t + 1); const m = cur(S); if (m && S.phase === 'play') tick(S, Math.max(0, m.tn + (off || 0) - S.t)); }

  // 누르기. { ok, grade } · 틀리면 { ok:false, why } · 받지 않으면 { ignored }
  function press(S, lane) {
    const n = cur(S);
    if (!n || (S.phase !== 'play' && S.phase !== 'wait')) return { ignored: 'busy' };
    const dt = S.t - n.tn;
    if (S.phase === 'play' && dt < -T.early) return { ignored: 'early' };
    if (lane === n.ok) {
      const a = Math.abs(dt), grade = S.phase === 'wait' ? 'guide' : a <= T.perfect ? 'perfect' : a <= T.good ? 'good' : 'ok';
      const r = { i: n.i, k: n.k, lane, grade, dt: Math.round(dt), help: !!S.helped[n.i], fails: S.fails[n.i] || 0 };
      S.res.push(r);
      if (S.phase === 'wait') { S.guided[n.i] = 1; S.phase = 'play'; }
      S.i++; S.hint = -1; say(S, 'hit', r);
      return { ok: true, grade };
    }
    const bad = n.s.bad && n.s.bad[lane], why = bad ? bad.why : '';
    if (S.phase === 'wait' || S.o.waitAll) { say(S, 'wrong', { i: n.i, lane, k: n.k, why, guide: true }); return { ok: false, guide: true, why }; }      // 기다려 주는 표 · 따라 풀기의 첫 바퀴: 까닭만 말하고 세지 않는다
    fail(S, n, 'wrong', lane);
    return { ok: false, why };
  }

  // 그릴 값: 풀린 곳까지는 바른 그래프, 지금 표를 지나면 기다리는 값(놓침) 또는 틀린 꼴
  function vAt(S, t) {
    const n = cur(S);
    if (n && t > n.tn && S.phase !== 'done') {
      if (S.phase === 'fail' && S.fail.ps.length) return at(S.fail.ps, t, n.vn);
      return n.vn;
    }
    return at(S.C.tl, t, S.C.st.v0);
  }
  // 그림 판에 쓸 점들: 조각을 x 0 ~ w 로 편다(카드의 작은 그래프)
  function path(segs, v0, w, h, lo, hi, n) {
    const ps = []; const [t1] = lay(segs, 0, v0, 1, ps), N = n || 80, pts = [];
    for (let k = 0; k <= N; k++) { const t = t1 * k / N, v = at(ps, t, v0); pts.push([+(w * k / N).toFixed(1), +(h - (v - lo) / (hi - lo) * h).toFixed(1)]); }
    return pts;
  }
  const take = S => { const e = S.ev; S.ev = []; return e; };

  const CORE = { EASE, lay, at, readMs, chart, start, tick, toNote, press, vAt, cur, path, take, beatMs, stageOf };
  root.CORE = CORE;
  if (typeof module !== 'undefined') module.exports = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
