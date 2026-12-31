/* 복불복 장독대 — 규칙. 화면을 모른다. 길은 둥근 고리 하나이고 자리는 u(0 木 · 1 火 · 2 土 · 3 金 · 4 水 · 다섯이면 한 바퀴)로만 잰다. 일어난 일은 ev 에 쌓아 화면에 넘긴다. */
const CORE = (() => {
  'use strict';
  const { RX, ORG, STAGE } = DATA;
  // 숫자는 모두 여기. 난이도는 LEVEL 의 hp(사기의 기운)만 다르다
  const K = {
    cap: 30, gap: 17, first: 2.5, start: 30, price: 4, priceUp: 9,
    odds: { all: .008, pair: .035, own: .14 }, pity: 9, want: 2.6, lean: 1.4,
    stick: { price: 9, up: 2, all: .05, pair: .17, own: .42, back: 3 },
    reach: .8, fly: .3, ben: { n: 3.4, rate: .8 }, own: { n: 14, rate: .95 }, hero: { n: 24, rate: 1.1 },
    star: [0, 1, 1.7, 2.5, 3.1, 3.7], fill: .22, wet: .13, wetMax: .42, shock: .7,
    hp0: 8.5, grow: 1.62, growAll: 1.45, boss: 15, shut: .22, cure: .4, brood: 3, bossW: 6,
    kind: { dot: { hp: 1, v: .3, pay: 1 }, run: { hp: .62, v: .47, pay: 1 }, fat: { hp: 2.7, v: .21, pay: 3 }, gold: { hp: 1.7, v: .55, pay: 9 } },
    skill: { LR: { cd: 4.6, n: 62 }, HT: { cd: 5, n: 130 }, PC: { cd: 5, n: 62 }, SP: { cd: 5.5, n: 55 }, LU: { cd: 5.4, n: 48 }, KI: { cd: 6.5, n: 34 } },
  };
  const LEVEL = { easy: { n: '쉬움', hp: .5 }, mid: { n: '보통', hp: 1 }, hard: { n: '어려움', hp: 1.6 } };
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mod5 = u => ((u % 5) + 5) % 5, gapTo = (u, e) => { const d = Math.abs(mod5(u) - e); return Math.min(d, 5 - d); };

  function run(o = {}) {
    const seed = o.seed || 1, R = rng(seed), st = STAGE[o.stage || 'jung'], lv = LEVEL[o.level || 'mid'], script = (o.script || []).slice();
    const S = { seed, stage: o.stage || 'jung', level: o.level || 'mid', st, t: 0, wave: -1, waves: st.waves, left: K.first, coins: K.start, pulls: 0, dry: 0, sticks: 0, ben: [0, 0, 0, 0, 0], own: {}, hero: {}, fill: [0, 0, 0, 0, 0], spill: [0, 0, 0, 0, 0], foes: [], ev: [], over: false, won: false, killed: 0, made: [], hold: !!o.hold, plan: [] };
    let uid = 1, queue = [], shots = [], later = []; const acc = {};
    const say = e => { S.ev.push(e); }, pick = (list, w) => { let sum = 0; const ws = list.map(x => { const q = w ? w(x) : 1; sum += q; return q; }); let r = R() * sum; for (let i = 0; i < list.length; i++) if ((r -= ws[i]) < 0) return list[i]; return list[list.length - 1]; };
    const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    S.take = () => S.ev.splice(0);
    // 큰 도깨비가 오는 차례. 짝수 물결마다 하나. o.weak 는 아직 덜 익은 처방(먼저 나온다)
    { const n = Math.floor(S.waves / 2); let p = shuffle(st.rx); if (o.weak) p = p.map(k => [k, o.weak(k) + R() * .9]).sort((a, b) => a[1] - b[1]).map(x => x[0]); p = shuffle(p.slice(0, n)); if (o.first) p = [o.first, ...p.filter(k => k !== o.first)].slice(0, n); S.plan = p.map((k, i) => ({ k, wave: i * 2 + 1, done: false })); }

    // ---------- 독 ----------
    const ownKey = (org, e) => org + e, hasOwn = (org, e) => S.own[ownKey(org, e)] || 0;
    S.hasOwn = hasOwn; S.price = () => K.price + Math.floor(S.pulls / K.priceUp); S.stickPrice = () => K.stick.price + S.sticks * K.stick.up;
    // 처방 k 의 네 독 가운데 가진 것: [채울 本穴, 채울 제 혈, 쏟을 本穴, 쏟을 제 혈]
    S.have = k => { const r = RX[k]; return [S.ben[r.bu] > 0, hasOwn(r.org, r.bu) > 0, S.ben[r.xi] > 0, hasOwn(r.org, r.xi) > 0]; };
    S.ready = k => S.have(k).every(Boolean); S.star = k => (S.hero[k] || 0); S.power = org => (S.hero[org + '+'] || 0) + (S.hero[org + '-'] || 0);
    // 지금 바라보는 처방: 다음 큰 도깨비의 것 → 아직 안 놓은 것 → 별이 적은 것
    S.goal = () => { const p = S.plan.find(q => !q.done && !S.star(q.k)); if (p) return p.k; const rest = st.rx.filter(k => S.star(k) < 5); if (!rest.length) return null; const m = k => S.star(k) * 10 - S.have(k).filter(Boolean).length; return rest.reduce((a, b) => m(b) < m(a) ? b : a); };
    S.nextBoss = () => S.plan.find(q => !q.done) || null;
    const lack = (org, e) => { const g = S.goal(); if (!g) return false; const r = RX[g]; return r.org === org && (r.bu === e || r.xi === e) && !hasOwn(org, e); };
    const pickOwn = e => pick(st.own.filter(x => e === undefined || x.e === e), x => lack(x.org, x.e) ? K.want : 1);
    const give = (el, org) => { if (org) S.own[ownKey(org, el)] = hasOwn(org, el) + 1; else S.ben[el]++; };
    const pairOf = k => { const r = RX[k], h = S.have(k), side = h[0] && h[1] ? r.xi : h[2] && h[3] ? r.bu : !h[1] ? r.bu : r.xi; return { e: side, org: r.org }; };
    // 나온 것을 준다. what: ben 본혈 하나 · own 제 혈 하나 · pair 온 짝(한 자리의 둘) · all 한 처방의 넷
    function hand(what, from, force) {
      const out = { t: 'gain', from, what, list: [] }, add = (e, org) => { give(e, org); out.list.push({ e, org: org || '' }); }, g = S.goal() || st.rx[0];
      if (what === 'all') { const r = RX[g]; out.k = g; add(r.bu); add(r.bu, r.org); add(r.xi); add(r.xi, r.org); }
      else if (what === 'pair') { const p = pairOf(g); add(p.e); add(p.e, p.org); }
      else if (what === 'own') { const x = force || pickOwn(); add(x.e, x.org); }
      else add(force ? force.e : pick([0, 1, 2, 3, 4], e => { const r = RX[g]; return (r.bu === e || r.xi === e) && (!S.ben[e] || !hasOwn(r.org, e)) ? K.lean : 1; }));
      say(out); return out;
    }
    S.pull = () => {
      if (S.over) return null; const p = S.price(); if (S.coins < p) return null; S.coins -= p; S.pulls++; const f = script.shift();
      if (f !== undefined) return hand('ben', 'pull', { e: f }); const r = R(), o2 = K.odds; let w = r < o2.all ? 'all' : r < o2.all + o2.pair ? 'pair' : r < o2.all + o2.pair + o2.own || S.dry >= K.pity ? 'own' : 'ben'; S.dry = w === 'ben' ? S.dry + 1 : 0; return hand(w, 'pull');
    };
    S.merge = e => { if (S.over || S.ben[e] < 3) return null; S.ben[e] -= 3; return hand('own', 'merge', o.first && S.hold ? { org: RX[o.first].org, e } : pickOwn(e)); };
    S.stick = () => { if (S.over) return null; const p = S.stickPrice(); if (S.coins < p) return null; S.coins -= p; S.sticks++; const r = R(), q = K.stick, w = r < q.all ? 'all' : r < q.all + q.pair ? 'pair' : r < q.all + q.pair + q.own ? 'own' : ''; if (!w) { S.coins += q.back; const e = { t: 'gain', from: 'stick', what: '', list: [] }; say(e); return e; } return hand(w, 'stick'); };

    // ---------- 처방 놓기 ----------
    // star 1 보고 놓음 · 2 자리를 스스로 고름 · 3 이름만 보고 고름. 같은 처방을 또 놓으면 별이 쌓인다(다섯까지)
    S.craft = (k, star = 1) => {
      if (S.over || !S.ready(k)) return false; const r = RX[k]; S.ben[r.bu]--; S.ben[r.xi]--; S.own[ownKey(r.org, r.bu)]--; S.own[ownKey(r.org, r.xi)]--; const was = S.star(k); S.hero[k] = Math.min(5, was + star); S.fill[r.bu]++; S.spill[r.xi]++; S.made.push({ k, star }); say({ t: 'craft', k, star: S.hero[k], was });
      const n = hpAt(Math.max(0, S.wave)) * K.shock * (.7 + star * .3); S.foes.slice().forEach(f => hurt(f, f.boss ? n * 2 : n, 'shock')); S.foes.filter(f => f.boss && f.k === k && f.shut).forEach(f => cure(f)); return true;
    };
    function cure(f) { if (f.dead || !f.shut) return; f.shut = false; say({ t: 'cure', f: f.uid, k: f.k }); hurt(f, f.max * K.cure, 'cure'); }

    // ---------- 사기 ----------
    const hpAt = i => K.hp0 * Math.pow(st.waves > 10 ? K.growAll : K.grow, i) * lv.hp;
    S.hpAt = hpAt;
    const spawn = (kind, x = {}) => { const d = K.kind[kind] || {}, hp = x.hp || hpAt(S.wave) * d.hp, f = Object.assign({ uid: uid++, kind, u: -.5, v: (x.v || d.v) * (.94 + R() * .12), hp, max: hp, pay: d.pay || 0, stun: 0, slow: 0, due: 0, lane: (R() - .5), w: 1 }, x); f.hp = f.max = hp; S.foes.push(f); say({ t: 'spawn', f: f.uid }); return f; };
    function startWave() {
      S.wave++; const i = S.wave, n = Math.round(10 + i * 1.3), list = []; for (let j = 0; j < n; j++) list.push(i > 3 && j % 6 === 3 ? 'fat' : i > 1 && j % 4 === 2 ? 'run' : 'dot'); if (i % 3 === 2) list.splice(Math.floor(n / 2), 0, 'gold'); const span = K.gap * .62; list.forEach((k, j) => queue.push({ t: S.t + j / list.length * span, k }));
      const b = S.plan.find(p => p.wave === i); if (b) queue.unshift({ t: S.t + .2, boss: b }); S.left = K.gap; say({ t: 'wave', i, boss: b ? b.k : '' });
    }
    const weight = () => S.foes.reduce((a, f) => a + f.w, 0); S.count = weight;
    function hurt(f, n, how, by) {
      if (f.dead) return; if (f.shut && how !== 'cure') n *= K.shut; f.hp -= n; say({ t: 'hit', f: f.uid, n, how, by });
      if (f.hp <= 0) { f.dead = true; S.foes.splice(S.foes.indexOf(f), 1); S.killed++; const pay = f.boss ? 12 : f.pay; S.coins += pay; if (f.boss) { const p = S.plan.find(q => q.k === f.k && !q.done); if (p) p.done = true; } say({ t: 'die', f: f.uid, kind: f.kind, boss: !!f.boss, k: f.k, pay, u: f.u, lane: f.lane }); }
    }
    const wet = u => { let k = 0; for (let e = 0; e < 5; e++) if (S.spill[e] && gapTo(u, e) < .5) k = Math.max(k, Math.min(K.wetMax, S.spill[e] * K.wet)); return k; };
    const inArc = (c, r) => S.foes.filter(f => gapTo(f.u, mod5(c)) <= r), shoot = (f, n, e, from, org, d = K.fly) => { f.due += n * (f.shut ? K.shut : 1); shots.push({ t: S.t + d, f, n, e }); say({ t: 'shot', f: f.uid, e, from, org, d }); };
    // 자리 e 의 독들은 제 앞을 지나는 사기만 친다. 곧 쓰러질 놈에게는 겹쳐 던지지 않는다
    const aim = (e, r) => { let best = null; for (const f of S.foes) { if (f.u < -.45 || f.due >= f.hp || gapTo(f.u, e) > r) continue; const s = (f.boss ? 1e6 : 0) + f.hp; if (!best || s < best.s) best = { f, s }; } return best && best.f; };
    const fire = (id, per, dt, f) => { acc[id] = Math.min(1.5, (acc[id] === undefined ? R() * .6 : acc[id]) + per * dt); while (acc[id] >= 1) { if (!f()) break; acc[id] -= 1; } };

    const SKILL = {
      LR: (n, m) => { const f = crowd(.7); if (!f) return false; const c = f.u; say({ t: 'skill', org: 'LR', u: c }); inArc(c, .7).forEach(v => hurt(v, n, 'skill', 'LR')); return true; },
      HT: n => { const f = S.foes.reduce((a, b) => !a || b.hp > a.hp ? b : a, null); if (!f) return false; say({ t: 'skill', org: 'HT', f: f.uid, u: f.u }); later.push({ t: S.t + .3, f: () => { inArc(f.u, .28).forEach(v => { if (v !== f) hurt(v, n * .45, 'skill', 'HT'); }); hurt(f, n, 'skill', 'HT'); } }); return true; },
      PC: n => { const ls = S.foes.slice().sort((a, b) => gapTo(a.u, 1) - gapTo(b.u, 1)).slice(0, 6); if (!ls.length) return false; say({ t: 'skill', org: 'PC', to: ls.map(f => f.uid) }); ls.forEach((f, i) => later.push({ t: S.t + .18 * (i + 1), f: () => hurt(f, n, 'skill', 'PC') })); return true; },
      SP: n => { const ls = shuffle(S.foes).slice(0, 5); if (!ls.length) return false; S.coins += 2; say({ t: 'skill', org: 'SP', to: ls.map(f => f.uid), pay: 2 }); ls.forEach(f => later.push({ t: S.t + .4, f: () => hurt(f, n, 'skill', 'SP') })); return true; },
      LU: n => { const f = crowd(.9); if (!f) return false; const c = f.u; say({ t: 'skill', org: 'LU', u: c }); inArc(c, .9).forEach(v => { hurt(v, n, 'skill', 'LU'); v.u -= v.boss ? .12 : .42; v.slow = 1.6; }); return true; },
      KI: n => { if (!S.foes.length) return false; say({ t: 'skill', org: 'KI' }); S.foes.slice().forEach(v => { hurt(v, n, 'skill', 'KI'); v.stun = Math.max(v.stun, v.boss ? .35 : .9); }); return true; },
    };
    // 가장 몰려 있는 곳의 한 놈
    const crowd = r => { let best = null, m = 0; for (const f of S.foes) { if (f.u < -.3) continue; const n = S.foes.reduce((a, v) => a + (gapTo(v.u, mod5(f.u)) <= r ? (v.boss ? 4 : 1) : 0), 0); if (n > m) { m = n; best = f; } } return best; };

    S.step = dt => {
      if (S.over) return; S.t += dt; const t = S.t;
      for (let i = later.length - 1; i >= 0; i--) if (later[i].t <= t) later.splice(i, 1)[0].f();
      if (!S.hold) { S.left -= dt; if (S.left <= 0 && S.wave < S.waves - 1) startWave(); else if (!queue.length && !S.foes.length && S.wave >= 0 && S.wave < S.waves - 1 && S.left > 1.6) S.left = 1.6; }
      for (let i = 0; i < queue.length; i++) if (queue[i].t <= t) { const q = queue.splice(i--, 1)[0]; if (q.boss) { const f = spawn('boss', { boss: true, k: q.boss.k, hp: hpAt(S.wave) * K.boss, v: .17, shut: true, w: K.bossW, lap: 0 }); say({ t: 'boss', f: f.uid, k: f.k }); if (S.star(f.k)) later.push({ t: t + 1.6, f: () => cure(f) }); } else spawn(q.k); }
      for (const f of S.foes.slice()) {
        if (f.stun > 0) { f.stun -= dt; continue; } if (f.slow > 0) f.slow -= dt; f.u += f.v * dt * (f.slow > 0 ? .6 : 1) * (1 - wet(f.u));
        if (f.boss) { const lap = Math.floor((f.u + .5) / 5); if (lap > f.lap) { f.lap = lap; for (let i = 0; i < K.brood; i++) spawn('dot', { u: f.u - .1 * i }); say({ t: 'brood', f: f.uid }); } }
        else if (f.kind === 'gold' && f.u > 4.6) { f.dead = true; S.foes.splice(S.foes.indexOf(f), 1); say({ t: 'gone', f: f.uid }); }
      }
      for (let e = 0; e < 5; e++) { const up = 1 + S.fill[e] * K.fill; if (S.ben[e]) fire('b' + e, S.ben[e] * K.ben.rate * up, dt, () => { const f = aim(e, K.reach); if (f) shoot(f, K.ben.n, e, 'ben'); return !!f; }); }
      for (const x of st.own) { const n = hasOwn(x.org, x.e); if (n) fire('w' + x.org + x.e, n * K.own.rate * (1 + S.fill[x.e] * K.fill), dt, () => { const f = aim(x.e, K.reach); if (f) shoot(f, K.own.n, x.e, 'own', x.org); return !!f; }); }
      for (const org in SKILL) { const p = S.power(org); if (!p) continue; const m = K.star[Math.min(5, S.star(org + '+'))] + K.star[Math.min(5, S.star(org + '-'))], el = ORG[org].el; fire('h' + org, K.hero.rate, dt, () => { let f = S.foes.find(v => v.boss && !v.shut && v.due < v.hp) || aim(el, 1.3) || aim(el, 3); if (f) shoot(f, K.hero.n * m, el, 'hero', org, .34); return !!f; }); acc['s' + org] = (acc['s' + org] === undefined ? .8 : acc['s' + org]) + dt / K.skill[org].cd; if (acc['s' + org] >= 1 && SKILL[org](K.skill[org].n * m)) acc['s' + org] = 0; }
      for (let i = shots.length - 1; i >= 0; i--) if (shots[i].t <= t) { const s = shots.splice(i, 1)[0]; s.f.due -= s.n * (s.f.shut ? K.shut : 1); if (s.f.due < 0) s.f.due = 0; hurt(s.f, s.n, 'shot', s.e); }
      if (weight() >= K.cap) { S.over = true; say({ t: 'end', win: false }); } else if (S.wave >= S.waves - 1 && !queue.length && !S.foes.length) { S.over = S.won = true; say({ t: 'end', win: true }); }
    };
    // 연습이 끝나면 물결이 온다
    S.go = () => { S.hold = false; S.left = K.first; };
    // 힌트가 두는 한 수(이 표를 아는 사람의 수): brew 처방 놓기 · merge 셋 합치기 · stick 산통 · pull 뽑기
    S.best = () => {
      const g = S.goal(), rs = st.rx.filter(k => S.ready(k) && S.star(k) < 5); if (g && S.ready(g)) return { a: 'brew', k: g }; const spare = rs.find(k => !S.star(k)) || rs[0]; if (spare) return { a: 'brew', k: spare };
      if (g) { const r = RX[g]; for (const e of [r.bu, r.xi]) if (!hasOwn(r.org, e) && S.ben[e] >= 3) return { a: 'merge', e, k: g }; }
      const m = [0, 1, 2, 3, 4].filter(e => S.ben[e] >= 4).sort((a, b) => S.ben[b] - S.ben[a])[0]; if (m !== undefined) return { a: 'merge', e: m };
      if (g && S.have(g).filter(Boolean).length === 3 && S.coins >= S.stickPrice()) return { a: 'stick', k: g }; if (S.coins >= S.price()) return { a: 'pull' }; return null;
    };
    return S;
  }
  return { K, LEVEL, run, gapTo, mod5 };
})();
