/* 세포막 검문소 — 규칙(화면 없이 돈다. node 에서 그대로 검사한다). 처방전 검수대(../geomsu)의 규칙을 그대로 옮겼다(맨 윗단의 이름만 다르다)
   입국자가 서류를 내민다. 서류 한 장 = 줄 서너 개, 줄 하나 = 「대상 · 항목 · 값」. 값 가운데 많아야 하나가 틀렸다.
   틀린 데가 없으면 통과, 있으면 틀린 값을 짚고 거부. 날마다 규정(바이러스 단원의 한 갈래)이 하나씩 늘어난다. */
(function (root) {
  'use strict';
  const GS = root.GS = {};

  // 숫자는 여기 한 곳에만 둔다
  GS.RULE = {
    day: 12,          // 하루에 오는 손님(처방전)
    fee: 5,           // 바르게 검수한 한 장의 삯(냥)
    combo: 3,         // 연달아 바르게 검수한 덤의 한도(둘째부터 +1, +2, +3)
    fix: 2,           // 돌려보낼 때 바른 값을 골라 적어 주면 받는 덤
    strikes: 3,       // 벌점. 다 차면 그날은 문을 닫는다
    seats: 3,         // 기다리는 자리. 넘치면 가장 오래 기다린 손님이 그냥 간다
    bad: 0.5,         // 하루 처방전 가운데 틀린 값이 있는 것의 몫. 날마다 그 수에서 하나 많거나 적다(열두 장이면 5 ~ 7장)
    lines: [3, 4],    // 여러 대상을 묶은 처방전의 줄 수
    show: 3,          // 한 줄에 보이는 값의 한도
    seedBad: 0.6,     // 틀린 값이 「자주 틀리던 줄」에 놓일 확률
    newShare: 0.6,    // 그날 새로 든 규정에서 나오는 처방전의 몫
    pace: { slow: null, mid: [13, 10], fast: [9, 6.5] },   // 손님 사이 간격(초): 첫 손님 → 마지막 손님. slow 는 시계가 없다
    idle: 0.7,        // 검수대도 자리도 비면 다음 손님이 이만큼 뒤에 온다
    pass: 70,         // 하루 벌이가 이만큼이고 문을 닫지 않았으면 그 규정을 뗀 것(연습은 치지 않는다)
  };

  // 난이도 다섯 단. 다섯째 단이 본디 규칙이고, 아래 단일수록 처방전의 줄이 적고(lines · 0 = 본디 줄 수) 손님이 느리게 오며(gap = 간격에 곱하는 수)
  // 틀린 값이 든 장인지 아닌지를 처방전 머리에 적어 주고(tell) 규정집을 펴 놓은 동안 시계가 서고(pause) 벌점이 넉넉하다(strikes). 손님 수 · 삯 · 통과 기준은 어느 단이나 같다.
  GS.LEVELS = [
    { n: 1, name: '입문', tell: true, lines: 2, gap: 2, pause: true, strikes: 5 },
    { n: 2, name: '초급', tell: true, lines: 3, gap: 1.6, pause: true, strikes: 4 },
    { n: 3, name: '중급', tell: false, lines: 3, gap: 1.3, pause: true, strikes: 4 },
    { n: 4, name: '상급', tell: false, lines: 0, gap: 1.15, pause: true, strikes: 3 },
    { n: 5, name: '검역관', tell: false, lines: 0, gap: 1, pause: false, strikes: 3 },
  ];
  GS.TOP = GS.LEVELS.length;
  GS.level = lv => GS.LEVELS[Math.max(1, Math.min(GS.TOP, Math.round(+lv) || GS.TOP)) - 1];
  // 맞춤 난이도: 하루 장부를 보고 다음 날의 단을 정한다. 통과하면 한 단 위로, 문을 닫았거나 통과 기준의 반도 못 벌었으면 한 단 아래로, 그 사이면 그대로. 연습 날은 안 움직인다
  GS.FIT = { down: .5 };
  GS.adapt = (lv, r) => { const n = GS.level(lv).n; return r.practice ? n : r.pass ? Math.min(GS.TOP, n + 1) : (r.closed || r.profit < GS.RULE.pass * GS.FIT.down) ? Math.max(1, n - 1) : n; };

  // 씨앗이 정해진 난수(같은 씨앗이면 같은 하루)
  GS.rng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const pickW = (rnd, items, w) => {
    const ws = items.map(w), sum = ws.reduce((x, y) => x + y, 0); let r = rnd() * sum;
    for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
    return items[items.length - 1];
  };
  const shuffle = (rnd, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const take = (rnd, items, n, w) => { const pool = items.slice(), out = []; while (out.length < n && pool.length) { const p = pickW(rnd, pool, w); pool.splice(pool.indexOf(p), 1); out.push(p); } return out; };

  // ---------- 자료 ----------
  // subs[대상] = { s, kind, rows }. rows[줄] = { reg 규정, rel 항목, v 맞는 값들, x 틀린 값으로 써도 되는 것들 }
  GS.load = data => {
    const D = GS.D = { regs: data.regs, lab: data.lab, ko: data.ko, tables: data.tables, subs: [], rows: [], home: {} };
    data.subs.forEach((s, si) => {
      const sub = { i: si, s: s.s, kind: s.kind, rows: [] };
      s.rows.forEach(r => {
        const row = { i: D.rows.length, si, s: s.s, kind: s.kind, reg: r.reg, rel: r.rel, v: r.v.slice(), x: r.x.slice(), key: r.reg + '|' + s.s + '|' + r.rel };
        D.rows.push(row); sub.rows.push(row);
        const h = D.home[r.rel] || (D.home[r.rel] = {});
        r.v.forEach(v => { (h[v] || (h[v] = [])).push(s.s); });
      });
      D.subs.push(sub);
    });
    return D;
  };
  // 그 값이 본디 누구의 것인가(틀린 값을 풀이할 때)
  GS.homeOf = (rel, v) => ((GS.D.home[rel] || {})[v] || []).slice();
  // stats[줄] = [본 횟수, 맞힌 횟수]. 틀렸던 줄 · 아직 못 본 줄이 더 자주 나온다
  GS.weight = (stats, row) => { const s = stats && stats[row.key]; if (!s || !s[0]) return 2; return 1 + 2.5 * (1 - s[1] / s[0]); };

  // ---------- 처방전 한 장 ----------
  // act 지금 쓰는 규정들 · newest 오늘 새로 든 규정 · used 오늘 이미 나온 대상
  function makeSlip(D, act, newest, rnd, stats, used, no, wantBad, cap) {
    const R = GS.RULE, top = cap || R.lines[1], inAct = r => act.indexOf(r.reg) >= 0, fresh = r => !used[r.si], w = r => GS.weight(stats, r);
    const wantNew = act.length === 1 || rnd() < R.newShare;
    let cand = D.rows.filter(r => inAct(r) && fresh(r) && (r.reg === newest) === wantNew);
    if (!cand.length) cand = D.rows.filter(r => inAct(r) && fresh(r));
    if (!cand.length) cand = D.rows.filter(inAct);
    const seed = pickW(rnd, cand, w), own = D.subs[seed.si].rows.filter(inAct);
    let rows, one = own.length >= 2;
    if (one) {                                              // 한 대상을 여러 규정 · 여러 항목으로 본다
      rows = own.length <= top ? own.slice() : [seed].concat(take(rnd, own.filter(r => r !== seed), top - 1, w));
      rows.sort((a, b) => a.i - b.i);
    } else {                                                // 같은 항목의 여러 대상을 한 장에 묶는다
      const n = Math.min(top, R.lines[0] + Math.floor(rnd() * (R.lines[1] - R.lines[0] + 1))), got = {};
      rows = [seed]; got[seed.si] = 1;
      // 같은 항목의 아직 안 나온 대상 → 같은 규정의 안 나온 대상 → (규정이 작아 다 나왔으면) 이미 나온 대상. 한 장 안에서는 대상이 겹치지 않는다
      const fill = f => { const pool = D.rows.filter(r => r.reg === seed.reg && !got[r.si] && f(r)); while (rows.length < n && pool.length) { const p = pickW(rnd, pool, w); rows.push(p); got[p.si] = 1; for (let i = pool.length - 1; i >= 0; i--) if (pool[i].si === p.si) pool.splice(i, 1); } };
      fill(r => fresh(r) && r.rel === seed.rel); fill(fresh); fill(r => r.rel === seed.rel); fill(() => true);
      shuffle(rnd, rows);
    }
    rows.forEach(r => { used[r.si] = 1; });
    const lines = rows.map(r => ({ row: r.i, s: r.s, kind: r.kind, reg: r.reg, rel: r.rel, isNew: r.reg === newest && act.length > 1, vals: r.v.length <= R.show ? r.v.slice() : shuffle(rnd, r.v.slice()).slice(0, R.show) }));
    const sl = { no, one, head: one ? { s: seed.s, kind: seed.kind } : { reg: seed.reg, rel: rows.every(r => r.rel === seed.rel) ? seed.rel : '' }, lines, seedLine: rows.indexOf(seed), bad: null, fix: null };
    if (wantBad === undefined ? rnd() < R.bad : wantBad) {
      const li = rnd() < R.seedBad ? sl.seedLine : Math.floor(rnd() * lines.length), ln = lines[li], row = D.rows[ln.row];
      const shown = {}; if (one) { shown[seed.s] = 1; lines.forEach(l => l.vals.forEach(v => { shown[v] = 1; })); } else { shown[ln.s] = 1; ln.vals.forEach(v => { shown[v] = 1; }); }
      const xs = row.x.filter(v => !shown[v]);
      if (xs.length) {
        const ti = Math.floor(rnd() * ln.vals.length), was = ln.vals[ti], now = xs[Math.floor(rnd() * xs.length)];
        ln.vals[ti] = now;
        sl.bad = { k: li + '-' + ti, l: li, t: ti, was, now };
        const rest = shuffle(rnd, xs.filter(v => v !== now)).slice(0, 2);
        if (rest.length) sl.fix = shuffle(rnd, [was].concat(rest));
      }
    }
    return sl;
  }
  GS.makeSlip = makeSlip;

  // ---------- 하루 ----------
  // di 날(0부터). 그날은 규정 0 ~ di 를 쓴다(opt.solo 면 그날 것만). opt.pace 는 slow · mid · fast
  GS.day = (di, seed, stats, opt) => {
    const R = GS.RULE, D = GS.D, rnd = GS.rng(seed), o = opt || {}, L = GS.level(o.lv);
    const act = o.solo ? [di] : Array.from({ length: di + 1 }, (_, i) => i), used = {}, all = [], n = o.n || R.day;
    // 틀린 값이 든 장의 수를 먼저 정하고 차례를 섞는다(운 좋게 틀린 장이 거의 없는 날이 없도록)
    const nb = Math.max(0, Math.min(n, Math.round(n * R.bad) + Math.floor(rnd() * 3) - 1)), plan = shuffle(rnd, Array.from({ length: n }, (_, i) => i < nb));
    for (let k = 0; k < n; k++) all.push(makeSlip(D, act, di, rnd, stats, used, k + 1, plan[k], L.lines));
    return { di, act, solo: !!o.solo, seed, lv: L.n, L, pace: o.pace in R.pace ? o.pace : 'mid', all, n: all.length, arrived: 0, served: 0, lost: 0, wait: [], desk: null, deskAt: 0, mark: null,
      phase: 'idle', t: 0, nextAt: R.idle, coins: 0, fees: 0, bonus: 0, fixes: 0, fixed: 0, strikes: 0, streak: 0, top: 0, closed: false, log: [], res: null };
  };
  GS.gap = S => { const g = GS.RULE.pace[S.pace]; return g ? (g[0] + (g[1] - g[0]) * Math.min(1, S.arrived / Math.max(1, S.n - 1))) * S.L.gap : GS.RULE.idle; };
  // 시계를 dt 초 돌린다. 일어난 일을 차례로 돌려준다: arrive 손님이 옴 · leave 기다리다 감 · desk 검수대에 올라옴 · end 하루 끝
  // 고쳐 적는 동안 · 틀린 것을 되짚는 동안은 시계가 선다
  GS.tick = (S, dt) => {
    const R = GS.RULE, ev = [];
    if (S.phase === 'end') return ev;
    const clock = !!R.pace[S.pace];
    if (S.phase !== 'fix' && S.phase !== 'review') {
      S.t += dt;
      const room = () => clock || S.wait.length < R.seats;        // 시계가 없으면 자리가 날 때만 들어온다(아무도 가지 않는다)
      if (!S.desk && !S.wait.length && S.arrived < S.n && S.nextAt > S.t + R.idle) S.nextAt = S.t + R.idle;
      while (S.arrived < S.n && S.t >= S.nextAt && room()) {
        const sl = S.all[S.arrived++]; sl.at = S.nextAt; S.wait.push(sl); ev.push({ type: 'arrive', slip: sl });
        S.nextAt += GS.gap(S);
        seat(S, ev);
        while (S.wait.length > R.seats) { const out = S.wait.shift(); S.lost++; ev.push({ type: 'leave', slip: out }); }
      }
      if (!clock && S.t >= S.nextAt) S.nextAt = S.t;               // 자리가 없어 못 들어온 동안 밀린 시간은 버린다
    }
    seat(S, ev);
    if (S.phase === 'idle' && !S.desk && !S.wait.length && S.arrived >= S.n) { S.phase = 'end'; ev.push({ type: 'end' }); }
    return ev;
  };
  function seat(S, ev) {
    if (S.desk || !S.wait.length || S.phase !== 'idle') return;
    S.desk = S.wait.shift(); S.mark = null; S.phase = 'check'; S.deskAt = S.t;
    ev.push({ type: 'desk', slip: S.desk });
  }
  // 다음 손님까지 남은 몫(0 ~ 1). 시계가 없으면 0
  GS.due = S => { if (!GS.RULE.pace[S.pace] || S.arrived >= S.n) return 0; const g = GS.gap(S); return Math.max(0, Math.min(1, 1 - (S.nextAt - S.t) / g)); };

  // 값을 짚는다(다시 누르면 뗀다). k = '줄-값'
  GS.mark = (S, k) => {
    if (S.phase !== 'check' || !S.desk) return null;
    const p = String(k).split('-'), ln = S.desk.lines[+p[0]];
    if (!ln || ln.vals[+p[1]] === undefined) return null;
    S.mark = S.mark === k ? null : k;
    return S.mark;
  };
  // 도장: 'pass' 合 · 'reject' 退(짚은 값이 있어야 한다)
  GS.stamp = (S, kind) => {
    if (S.phase !== 'check' || !S.desk || (kind !== 'pass' && kind !== 'reject')) return null;
    if (kind === 'reject' && !S.mark) return null;
    const R = GS.RULE, sl = S.desk, bad = sl.bad;
    const type = kind === 'pass' ? (bad ? 'missed' : 'pass-ok') : !bad ? 'clean-rejected' : S.mark === bad.k ? 'caught' : 'wrongspot';
    const ok = type === 'pass-ok' || type === 'caught';
    const res = { ok, type, kind, mark: kind === 'reject' ? S.mark : null, slip: sl, earn: 0, bonus: 0, fix: null, took: S.t - S.deskAt };
    S.served++;
    if (ok) { S.streak++; S.top = Math.max(S.top, S.streak); res.bonus = Math.min(R.combo, S.streak - 1); res.earn = R.fee + res.bonus; S.coins += res.earn; S.fees += R.fee; S.bonus += res.bonus; }
    else { S.strikes++; S.streak = 0; }
    res.streak = S.streak; res.strikes = S.strikes;
    S.res = res; S.log.push(res);
    S.phase = type === 'caught' && sl.fix ? 'fix' : ok ? 'done' : 'review';
    return res;
  };
  // 잡아낸 값의 바른 값을 고른다(틀려도 벌은 없다)
  GS.fix = (S, i) => {
    if (S.phase !== 'fix') return null;
    const sl = S.desk, pick = sl.fix[i]; if (pick === undefined) return null;
    const ok = pick === sl.bad.was;
    if (ok) { S.coins += GS.RULE.fix; S.fixes += GS.RULE.fix; S.fixed++; }
    S.res.fix = { pick, ok }; S.phase = 'done';
    return { ok, pick, was: sl.bad.was, earn: ok ? GS.RULE.fix : 0 };
  };
  GS.ack = S => { if (S.phase !== 'review') return false; S.phase = 'done'; return true; };
  // 검수대를 비운다. 하루가 끝났으면 'end'
  GS.next = S => {
    if (S.phase !== 'done') return null;
    S.desk = null; S.mark = null;
    if (S.strikes >= S.L.strikes) { S.closed = true; S.phase = 'end'; return 'end'; }
    if (S.served + S.lost >= S.n) { S.phase = 'end'; return 'end'; }
    S.phase = 'idle'; return 'idle';
  };
  // 연습: 시계가 없는 날 · 지난 규정을 빼고 그날 것만 본 날(첫째 날은 뺄 것이 없으니 아니다). 연습은 뗀 것으로 치지 않는다
  GS.result = S => {
    const ok = S.log.filter(r => r.ok).length, practice = !GS.RULE.pace[S.pace] || (S.solo && S.di > 0);
    return { n: S.n, served: S.served, ok, miss: S.served - ok, lost: S.lost, left: S.n - S.served - S.lost, caught: S.log.filter(r => r.type === 'caught').length, fixed: S.fixed,
      fees: S.fees, bonus: S.bonus, fixes: S.fixes, profit: S.coins, top: S.top, closed: S.closed, practice, lv: S.lv, pass: !S.closed && !practice && S.coins >= GS.RULE.pass };
  };
  // 틀린 것을 되짚을 때 보여 줄 것: 어느 값이 틀렸고 바른 값은 무엇이며, 틀린 값은 본디 누구의 것인가
  GS.review = res => {
    const sl = res.slip, D = GS.D, out = { type: res.type, bad: null, mark: null };
    if (sl.bad) { const ln = sl.lines[sl.bad.l], row = D.rows[ln.row]; out.bad = { k: sl.bad.k, s: ln.s, rel: ln.rel, was: sl.bad.was, now: sl.bad.now, all: row.v.slice(), home: GS.homeOf(ln.rel, sl.bad.now) }; }
    if (res.mark && (!sl.bad || res.mark !== sl.bad.k)) { const p = res.mark.split('-'), ln = sl.lines[+p[0]]; out.mark = { k: res.mark, s: ln.s, rel: ln.rel, v: ln.vals[+p[1]] }; }
    return out;
  };
  // 하루의 기록을 통계에 더한다. 맞게 본 장은 모든 줄이 맞은 것으로, 틀리게 본 장은 문제가 된 줄만 틀린 것으로 친다
  GS.note = (stats, S) => {
    const D = GS.D, f = stats.f || (stats.f = {}), add = (row, ok) => { const a = f[row.key] || (f[row.key] = [0, 0]); a[0]++; if (ok) a[1]++; };
    S.log.forEach(r => {
      const sl = r.slip;
      if (r.ok) { sl.lines.forEach(l => add(D.rows[l.row], true)); return; }
      const hit = {}; if (sl.bad) hit[sl.bad.l] = 1; if (r.mark) hit[+r.mark.split('-')[0]] = 1;
      Object.keys(hit).forEach(l => add(D.rows[sl.lines[+l].row], false));
    });
    return stats;
  };

  // ---------- 가상 손님맞이(숫자를 맞추는 데 쓴다) ----------
  // o.p 줄 하나를 아는 확률 · o.q 모르는 줄이 있을 때 괜히 돌려보내는 확률 · o.look 모르는 줄을 규정집에서 찾아보는 확률
  // o.read 값 하나 읽는 데 드는 초 · o.base 한 장마다 드는 초 · o.lookT 한 번 찾아보는 데 드는 초 · o.salt 아는 줄을 정하는 씨앗
  GS.bot = (S, o, rnd) => {
    const D = GS.D, h = s => { let x = 2166136261 ^ (o.salt || 0); for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } x ^= x >>> 13; x = Math.imul(x, 0x5bd1e995); x ^= x >>> 15; return (x >>> 0) / 4294967296; };
    const knows = row => o.p >= 1 || h(row.key) < o.p, step = .25;
    let guard = 0;
    while (S.phase !== 'end' && guard++ < 100000) {
      if (S.phase === 'idle') { GS.tick(S, step); continue; }
      if (S.phase === 'check') {
        const sl = S.desk; let need = (o.base === undefined ? 2 : o.base), mark = null;
        const known = sl.lines.map(l => knows(D.rows[l.row]));
        sl.lines.forEach((l, i) => { need += l.vals.length * (o.read === undefined ? 1.1 : o.read); if (!known[i] && rnd() < (o.look || 0)) { known[i] = true; if (!S.L.pause) need += (o.lookT === undefined ? 9 : o.lookT); } });
        if (sl.bad && known[sl.bad.l]) mark = sl.bad.k;
        else if (S.L.tell) { if (sl.bad) { const unk = known.map((k, i) => k ? -1 : i).filter(i => i >= 0), li = unk[Math.floor(rnd() * unk.length)]; mark = li + '-' + Math.floor(rnd() * sl.lines[li].vals.length); } }   // 틀린 값이 있다고 적힌 장: 모르는 줄에서 찍는다. 없다고 적힌 장은 통과
        else { const unk = known.map((k, i) => k ? -1 : i).filter(i => i >= 0); if (unk.length && rnd() < (o.q || 0)) { const li = unk[Math.floor(rnd() * unk.length)]; mark = li + '-' + Math.floor(rnd() * sl.lines[li].vals.length); } }
        if (R_clock(S)) { let left = need; while (left > 0) { GS.tick(S, Math.min(step, left)); left -= step; } }
        if (mark) { GS.mark(S, mark); GS.stamp(S, 'reject'); } else GS.stamp(S, 'pass');
        continue;
      }
      if (S.phase === 'fix') { const sl = S.desk, i = knows(D.rows[sl.lines[sl.bad.l].row]) ? sl.fix.indexOf(sl.bad.was) : Math.floor(rnd() * sl.fix.length); GS.fix(S, i); continue; }
      if (S.phase === 'review') { GS.ack(S); continue; }
      if (S.phase === 'done') { if (R_clock(S)) GS.tick(S, .5); GS.next(S); continue; }
    }
    return GS.result(S);
  };
  const R_clock = S => !!GS.RULE.pace[S.pace];
})(typeof window !== 'undefined' ? window : globalThis);
