/* 세포 상성전 — 규칙. 화면을 모른다(node 에서 검사 · 가상 손이 그대로 쓴다).
   한 도장 = 배틀 넷(수련생 · 조교 · 선배 · 사범). 배틀 사이마다 쉼터 · 샘 · 상자 가운데 하나를 고른다.
   내 편 = 그 도장 묶음의 정령들(셋, 마지막 곳은 넷). 정령의 체력 · 기술 횟수 · 회복약은 도장 끝까지 이어진다.
   상대는 관찰 하나를 띤다. 관찰은 결(묶음) 하나에 속하고, 그 결의 정령만 기술이 든다.
   - 맞는 기술 = 정곡(피해 ×2) · 관찰이 깨지고 다음 관찰이 나온다.
   - 같은 결의 틀린 기술 = 헛짚음(피해 ×½) · 관찰은 그대로 · 맞는 기술이 빛나고 그 줄은 곧 다시 나온다.
   - 결이 다른 정령은 기술이 안 든다: 바꿔 내거나(턴을 쓴다 · 상대가 새로 나온 첫 턴은 공짜) 들이받기(약한 피해)를 한다.
   상대가 하는 일은 미리 보인다: 치기 · 세게 치기 · 웅크리기(이번 턴엔 정답도 반만 들고 관찰이 안 깨짐) · 관찰 바꾸기. */
(function (root) {
  'use strict';
  const D = root.DATA || require('./data.js');
  const { BUNDLES, GYMS, fights, line } = D;
  const rng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffle = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 수치. 관찰 하나 = 체력 20 = 맞는 기술 한 방
  const TUNE = { pow: 10, sup: 2, weak: .5, basic: 5, guard: .5, layer: 20, hp: 30, pp: 3, ppFirst: 4, pots: 1, potsFirst: 2, potion: 15, rest: .5, big: 3, atk: [2, 3, 3, 3, 4, 4, 4, 4], bossAtk: 1 };

  const gymOf = id => GYMS[id - 1];
  const moveKey = (b, m) => b + ':' + m;
  // ---------- 도장 하나 ----------
  // mem: 앞선 판들의 기록 { miss: {줄: 틀린 정도}, seen: {줄: 1} } — 틀린 줄과 처음 보는 줄을 먼저 낸다
  function newRun(id, seed, mem) {
    const g = gymOf(id), first = id === 1;
    const team = g.b.map(b => ({ b, hp: TUNE.hp, max: TUNE.hp }));
    const pp = {}; g.b.forEach(b => Object.keys(BUNDLES[b].mv).forEach(m => { pp[moveKey(b, m)] = first ? TUNE.ppFirst : TUNE.pp; }));
    return { gym: id, seed: seed >>> 0, team, pp, ppMax: first ? TUNE.ppFirst : TUNE.pp, pots: first ? TUNE.potsFirst : TUNE.pots, step: 0, active: 0, wrong: 0, right: 0, helped: 0, again: [], used: {}, seen: {}, picks: [], over: '', mem: { miss: Object.assign({}, mem && mem.miss), seen: Object.assign({}, mem && mem.seen) } };
  }
  const alive = run => run.team.map((m, i) => i).filter(i => run.team[i].hp > 0);
  // 배틀 사이의 고르기
  const CHOICE = {
    rest: { n: '쉼터', say: '모두의 체력을 절반만큼 되찾고, 쓰러진 정령도 일으킵니다' },
    well: { n: '샘', say: '모든 기술의 횟수를 가득 채웁니다' },
    box: { n: '상자', say: '회복약 하나를 얻습니다' },
  };
  function choose(run, k) {
    const out = { k };
    if (k === 'rest') out.n = run.team.reduce((s, m) => { const add = Math.min(m.max - m.hp, Math.round(m.max * TUNE.rest)); m.hp += add; return s + add; }, 0);
    else if (k === 'well') { out.n = 0; for (const key in run.pp) { out.n += run.ppMax - run.pp[key]; run.pp[key] = run.ppMax; } }
    else if (k === 'box') { run.pots++; out.n = 1; }
    run.picks.push(k); return out;
  }
  // 관찰 줄 고르기: 이번 판에 틀린 줄 → 예전에 틀린 줄 → 처음 보는 줄 → 덜 나온 줄
  function pickLine(run, b, R, avoid) {
    let best = null, bs = 1e9;
    BUNDLES[b].ln.forEach((l, i) => {
      let s = R() * 3 + i * .01;
      if (run.again.includes(l.id)) s -= 100;
      s -= Math.min(6, run.mem.miss[l.id] || 0) * 10;
      if (!run.mem.seen[l.id] && !run.seen[l.id]) s -= 5;
      s += (run.used[l.id] || 0) * 30;
      if (avoid.includes(l.id)) s += 1000;
      if (s < bs) { bs = s; best = l.id; }
    });
    return best;
  }

  // ---------- 배틀 ----------
  function battle(run, seed) {
    const R = rng(seed), g = gymOf(run.gym), FT = fights(g)[run.step], boss = !!FT.boss;
    const atk = TUNE.atk[run.gym - 1] + (boss ? TUNE.bossAtk : 0);
    const B = { run, R, ft: FT, fo: -1, foe: null, state: 'play', ev: [], glow: null, free: false, turn: 0, tries: {}, need: '', practice: run.gym === 1 && run.step === 0 };
    const say = (t, o) => B.ev.push(Object.assign({ t }, o || {}));
    const me = () => run.team[run.active];
    const slotOf = id => g.b.indexOf(line(id).b);
    B.slotOf = slotOf; B.me = me;
    function enter() {
      B.fo++;
      if (B.fo >= FT.foes.length) { B.foe = null; B.state = 'win'; say('win'); return; }
      const f = FT.foes[B.fo], obs = [];
      for (let j = 0; j < f.k; j++) {
        const b = g.b[f.t[j % f.t.length]];
        const id = B.practice ? BUNDLES[b].ln[0].id : pickLine(run, b, R, obs);
        obs.push(id); run.used[id] = (run.used[id] || 0) + 1;
        const ai = run.again.indexOf(id); if (ai >= 0) run.again.splice(ai, 1);
      }
      B.foe = { i: B.fo, n: (boss && B.fo === FT.foes.length - 1 ? '사범의 ' : '') + g.foes[(run.step * 2 + B.fo) % g.foes.length], boss: boss && B.fo === FT.foes.length - 1, obs, oi: 0, hp: f.k * TUNE.layer, max: f.k * TUNE.layer, at: 0, p: D.P[f.p], atk, panel: {} };
      B.free = true; seen(); say('enter', { i: B.fo, n: B.foe.n });
    }
    function seen() { const l = B.obs(); if (l) { run.seen[l.id] = 1; } }
    B.obs = () => B.foe ? line(B.foe.obs[B.foe.oi]) || null : null;
    B.next = () => B.foe ? line(B.foe.obs[B.foe.oi + 1]) || null : null;
    B.intent = () => {
      const f = B.foe; if (!f) return null;
      let k = f.p[f.at % f.p.length]; if (k === 'shift' && !B.next()) k = 'hit';
      return { k, n: k === 'hit' ? f.atk : k === 'big' ? f.atk * TUNE.big : 0 };
    };
    // 지금 관찰에 띄울 기술 넷(같은 관찰이면 늘 같은 넷). 결이 다르면 내 정령의 앞 넷을 띄우고 모두 막는다
    B.panel = () => {
      const l = B.obs(), m = me(); if (!l) return { keys: [], on: false };
      const order = Object.keys(BUNDLES[m.b].mv);
      if (l.b !== m.b) return { keys: order.slice(0, 4), on: false, b: m.b };
      const memo = B.foe.panel[B.foe.oi + ':' + l.id];
      if (memo) return memo;
      const pick = [l.a, ...l.f.filter(x => x !== l.a)].slice(0, 4), rest = shuffle(order.filter(x => !pick.includes(x)), R);
      while (pick.length < 4 && rest.length) pick.push(rest.pop());
      const out = { keys: order.filter(x => pick.includes(x)), on: true, b: m.b };
      B.foe.panel[B.foe.oi + ':' + l.id] = out; return out;
    };
    B.pp = m => run.pp[moveKey(me().b, m)];
    // 할 수 있는가: 못 하면 까닭(글)을 돌려준다
    B.why = a => {
      if (B.state !== 'play') return 'over';
      if (B.need === 'swap' && a.t !== 'swap') return 'need';
      if (a.t === 'move') { const p = B.panel(); if (!p.on) return 'type'; if (!p.keys.includes(a.m)) return 'gone'; if (!(B.pp(a.m) > 0)) return 'pp'; return ''; }
      if (a.t === 'swap') { const t = run.team[a.i]; if (!t || a.i === run.active || t.hp <= 0) return 'swap'; return ''; }
      if (a.t === 'pot') { if (run.pots <= 0) return 'nopot'; if (me().hp >= me().max) return 'full'; return ''; }
      if (a.t === 'basic') return '';
      return 'bad';
    };
    function hitFoe(n) { const f = B.foe; f.hp = Math.max(0, f.hp - n); return f.hp <= 0; }
    function foeTurn() {
      const f = B.foe, it = B.intent(); say('act', { k: it.k, n: it.n, i: f.i });
      if (it.k === 'shift') { const id = f.obs.splice(f.oi, 1)[0]; f.obs.push(id); seen(); say('shift', { from: id, to: B.obs().id }); }
      else if (it.n) {
        const m = me(); m.hp = Math.max(0, m.hp - it.n); say('hurt', { who: run.active, n: it.n, hp: m.hp, big: it.k === 'big' });
        if (m.hp <= 0) { say('faint', { who: run.active }); if (!alive(run).length) { B.state = 'lose'; run.over = 'lose'; say('lose'); } else B.need = 'swap'; }
      }
      f.at++;
    }
    // 한 수. { ok, ... } 또는 { ok: false, why }
    B.act = a => {
      const w = B.why(a); if (w) return { ok: false, why: w };
      const it = B.intent(), guard = it.k === 'guard', wasFree = B.free; B.free = false; B.turn++;
      let used = true, res = { ok: true };
      if (a.t === 'swap') {
        const from = run.active; run.active = a.i;
        const free = wasFree || B.need === 'swap'; B.need = ''; used = !free;
        say('swap', { from, to: a.i, free }); res.free = free;
      } else if (a.t === 'pot') {
        const m = me(), n = Math.min(TUNE.potion, m.max - m.hp); m.hp += n; run.pots--; say('pot', { who: run.active, n, hp: m.hp });
      } else if (a.t === 'basic') {
        const n = Math.round(TUNE.basic * (guard ? TUNE.guard : 1)); say('basic', { n, guard });
        if (hitFoe(n)) return down(res);
      } else if (a.t === 'move') {
        const l = B.obs(), m = me(), right = a.m === l.a, key = moveKey(m.b, a.m);
        run.pp[key]--;
        if (right) {
          const n = Math.round(TUNE.pow * TUNE.sup * (guard ? TUNE.guard : 1)), helped = !!(B.glow && B.glow.line === l.id) || (B.tries[l.id] || 0) > 0;
          B.glow = null; if (helped) run.helped++; else run.right++;
          res.right = true; res.helped = helped;
          say('super', { m: a.m, line: l.id, n, guard, helped });
          const dead = hitFoe(n);
          if (!guard) { B.foe.oi++; const nx = B.obs(); if (nx) { seen(); say('break', { line: l.id, next: nx.id }); } else { say('break', { line: l.id, next: null }); B.foe.hp = 0; return down(res); } }
          if (dead) return down(res);
        } else {
          const n = Math.round(TUNE.pow * TUNE.weak * (guard ? TUNE.guard : 1));
          B.tries[l.id] = (B.tries[l.id] || 0) + 1; run.wrong++; B.glow = { line: l.id, m: l.a };
          if (!run.again.includes(l.id)) run.again.push(l.id);
          res.right = false; res.want = l.a;
          say('weak', { m: a.m, line: l.id, n, guard, want: l.a });
          if (hitFoe(n)) return down(res);
        }
      }
      if (used && B.foe) foeTurn();
      return res;
    };
    function down(res) { say('down', { i: B.foe.i, n: B.foe.n }); B.glow = null; enter(); return res; }
    B.take = () => { const e = B.ev; B.ev = []; return e; };
    // 시작: 쓰러진 정령이 나와 있으면 산 정령으로
    if (me().hp <= 0) run.active = alive(run)[0];
    enter();
    return B;
  }
  // ---------- 허수아비 수련(따라 풀기) ----------
  // 수련의 차례. part = 0 … (결의 수 − 1): 그 결의 줄을 「배우기 → 두세 수 뒤 다시」 로 엮는다(배1 배2 다1 배3 다2 … 배n 다n−1 다n).
  // part = 결의 수: 「섞어서」 — 그 도장의 모든 줄을 한 번씩, 결마다 두세 줄씩 돌아가며 낸다(바꿔 내기를 해 보게). 배우기는 없다
  function drillPlan(id, part, seed) {
    const g = gymOf(id), R = rng(seed), out = [];
    if (part < g.b.length) {
      const ls = BUNDLES[g.b[part]].ln.map(l => l.id);
      ls.forEach((x, i) => { out.push({ id: x, teach: true }); if (i) out.push({ id: ls[i - 1], teach: false }); });
      out.push({ id: ls[ls.length - 1], teach: false });
      return out;
    }
    const qs = g.b.map(b => shuffle(BUNDLES[b].ln.map(l => l.id), R));
    while (qs.some(q => q.length)) qs.forEach(q => { q.splice(0, q.length > 4 ? 3 : q.length > 3 ? 2 : q.length).forEach(x => out.push({ id: x, teach: false })); });
    return out;
  }
  // 허수아비와의 수련 한 판. battle 과 같은 꼴(obs · next · intent · panel · why · act · take)이라 화면이 그대로 쓴다.
  // 허수아비는 치지 않고(intent = idle), 기술 횟수도 줄지 않고, 바꿔 내기는 늘 턴을 쓰지 않는다.
  // - 배우기: 맞는 기술이 처음부터 빛난다(도움 받은 답으로 적힌다).
  // - 다시 · 섞어서: 빛 없이 고른다. 틀리면 맞는 기술이 빛나고, 그 줄은 두 줄 뒤에 다시 끼어든다(clean = 빛 없이 한 번에 맞힌 줄 · total = 다시 나온 줄).
  function drill(run, items, o) {
    o = o || {}; const R = rng(o.seed || 1), g = gymOf(run.gym);
    const f = { i: 0, n: '허수아비', boss: false, dummy: true, obs: items.map(x => x.id), teach: items.map(x => !!x.teach), oi: 0, hp: 0, max: 0, at: 0, p: ['idle'], atk: 0, panel: {}, miss: false };
    const B = { run, drill: true, mix: !!o.mix, ft: { n: o.n || '허수아비 수련', foes: [0] }, fo: 0, foe: f, state: 'play', ev: [], glow: null, free: true, turn: 0, tries: {}, need: '', practice: false, clean: 0, total: 0, redo: 0, wrong: 0 };
    const say = (t, x) => B.ev.push(Object.assign({ t }, x || {}));
    const me = () => run.team[run.active];
    B.me = me; B.slotOf = id => g.b.indexOf(line(id).b);
    B.obs = () => line(f.obs[f.oi]) || null;
    B.next = () => line(f.obs[f.oi + 1]) || null;
    B.teach = () => !!f.teach[f.oi];
    B.intent = () => ({ k: 'idle', n: 0 });
    const sync = () => { f.max = f.obs.length * TUNE.layer; f.hp = (f.obs.length - f.oi) * TUNE.layer; };
    const arm = () => { const l = B.obs(); B.glow = l && f.teach[f.oi] ? { line: l.id, m: l.a, teach: true } : null; if (l) run.seen[l.id] = 1; };
    B.panel = () => {
      const l = B.obs(), m = me(); if (!l) return { keys: [], on: false };
      const order = Object.keys(BUNDLES[m.b].mv);
      if (l.b !== m.b) return { keys: order.slice(0, 4), on: false, b: m.b };
      if (f.panel[l.id]) return f.panel[l.id];      // 같은 줄이면 이 수련 내내 같은 넷
      const pick = [l.a, ...l.f.filter(x => x !== l.a)].slice(0, 4), rest = shuffle(order.filter(x => !pick.includes(x)), R);
      while (pick.length < 4 && rest.length) pick.push(rest.pop());
      return (f.panel[l.id] = { keys: order.filter(x => pick.includes(x)), on: true, b: m.b });
    };
    B.pp = () => run.ppMax;
    B.why = a => {
      if (B.state !== 'play') return 'over';
      if (a.t === 'move') { const p = B.panel(); if (!p.on) return 'type'; if (!p.keys.includes(a.m)) return 'gone'; return ''; }
      if (a.t === 'swap') { const t = run.team[a.i]; if (!t || a.i === run.active) return 'swap'; return ''; }
      return 'drill';
    };
    B.act = a => {
      const w = B.why(a); if (w) return { ok: false, why: w };
      B.turn++;
      if (a.t === 'swap') { const from = run.active; run.active = a.i; say('swap', { from, to: a.i, free: true }); return { ok: true, free: true }; }
      const l = B.obs();
      if (a.m !== l.a) {
        B.tries[l.id] = (B.tries[l.id] || 0) + 1; B.wrong++; f.miss = true; B.glow = { line: l.id, m: l.a };
        say('weak', { m: a.m, line: l.id, n: 0, guard: false, want: l.a, drill: true });
        return { ok: true, right: false, want: l.a };
      }
      const teach = f.teach[f.oi], helped = teach || f.miss;
      if (!teach) { B.total++; if (!f.miss) B.clean++; }
      if (f.miss) { const at = Math.min(f.obs.length, f.oi + 3); f.obs.splice(at, 0, l.id); f.teach.splice(at, 0, false); B.redo++; }      // 틀린 줄은 두 줄 뒤에 다시
      say('super', { m: a.m, line: l.id, n: TUNE.layer, guard: false, helped, teach, drill: true });
      f.oi++; f.miss = false; sync();
      const nx = B.obs();
      if (nx) { arm(); say('break', { line: l.id, next: nx.id }); }
      else { B.glow = null; say('break', { line: l.id, next: null }); B.foe = null; B.state = 'win'; say('win'); }      // battle 처럼 다 끝나면 상대가 없다
      return { ok: true, right: true, helped };
    };
    B.take = () => { const e = B.ev; B.ev = []; return e; };
    const first = B.obs(); if (first) run.active = B.slotOf(first.id);      // 첫 줄의 결을 아는 정령이 나와 있다
    sync(); arm();
    return B;
  }
  // 배틀을 이긴 뒤: 다음 배틀로(사범을 이기면 도장을 깼다)
  function advance(run) { run.step++; if (run.step >= 4) run.over = 'clear'; }
  // 별 셋: 틀림 두 번 이하 · 도감 안 봄 · 정해진 시간 안
  const PAR = [7, 7, 7, 7, 8, 8, 8, 9];      // 분
  function stars(run, o) { return { few: run.wrong <= 2, solo: !o.help, fast: o.ms <= PAR[run.gym - 1] * 60000 }; }

  const CORE = { rng, shuffle, TUNE, PAR, CHOICE, gymOf, moveKey, newRun, alive, choose, pickLine, battle, advance, stars, drillPlan, drill };
  root.CORE = CORE;
  if (typeof module !== 'undefined') module.exports = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
