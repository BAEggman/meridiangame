/* 신호탑 — 규칙. 화면 없이 돈다(node 에서 검사 · 가상 손이 그대로 쓴다).
   한 층 = 길 여섯 줄(전투 · 센 적 · 쉼터 · 보물 · 우두머리). 전투는 턴제: 기력 3 · 다섯 장 뽑기 · 적은 다음 할 일을 미리 보여 준다.
   신호 카드는 「줄」에 이어야 한다: 줄에 켜진 카드의 다음 카드(DATA.NODES 의 next)만 이어지고, 이어질 때마다 줄이 길어져 효과가 「× 증폭(줄 길이)」로 세진다.
   안 이어지는 신호 카드를 내면 헛돈다(기력 1 을 잃고 카드는 손에 남는다 · 기력이 없으면 체력 3). 어느 카드가 이어지는지는 화면이 알려 주지 않는다. */
(function (root) {
  'use strict';
  const D = root.DATA || require('./data.js');
  const { NODES, PLAIN, ENEMY, FLOORS, ROWS, RELIC } = D;
  const rng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffle = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pickOne = (a, R) => a[Math.floor(R() * a.length)];
  const TUNE = { heal: .35, wrongHp: 3, elite: 1.3, rowUp: .07, lure: [1, .85, .6, .35] };

  // ---------- 한 층 ----------
  function newRun(floor, seed) {
    const f = FLOORS[floor - 1]; let u = 0;
    return { floor, seed: seed >>> 0, hp: D.HP, max: D.HP, deck: f.deck.map(id => ({ id, u: ++u })), u, relics: [], row: 0, str: 0, won: 0, over: '' };
  }
  const floorOf = run => FLOORS[run.floor - 1];
  const choices = run => ROWS[run.row] || [];
  function foesAt(run, node) {
    const f = floorOf(run), k = (f.k || 1) * (1 + TUNE.rowUp * run.row);
    let ids = node[0] === 'b' ? (ENEMY[f.boss].group || [f.boss]) : f.foes[node[1]], mul = k * (node[0] === 'e' ? TUNE.elite : 1);
    if (node[0] === 'b' && ENEMY[f.boss].group) mul = (f.k || 1) * ENEMY[f.boss].scale;
    if (node[0] === 'b' && !ENEMY[f.boss].group) mul = f.k || 1;
    return ids.map(id => ({ id, mul, atk: f.ka || 1 }));
  }
  function addCard(run, id) { const c = { id, u: ++run.u }; run.deck.push(c); return c; }
  function rewards(run, R) { const pool = floorOf(run).pool.filter(id => !(PLAIN[id].once && run.deck.some(c => c.id === id))); return shuffle(pool.slice(), R).slice(0, 3); }
  function relicPick(run, R) { const left = Object.keys(RELIC).filter(k => !run.relics.includes(k)); return left.length ? pickOne(left, R) : null; }
  function rest(run) { const n = Math.min(run.max - run.hp, Math.round(run.max * TUNE.heal)); run.hp += n; return n; }
  function advance(run) { run.row++; if (run.row >= ROWS.length) run.over = 'clear'; }

  // ---------- 전투 ----------
  function fight(run, foes, seed) {
    const R = rng(seed), has = k => run.relics.includes(k), inDeck = {};
    run.deck.forEach(c => { inDeck[c.id] = true; });
    const F = {
      run, R, turn: 0, energy: 0, hand: [], draw: shuffle(run.deck.map(c => ({ id: c.id, u: c.u })), R), disc: [], gone: [], line: [], ampPlus: 0, hold: false, ward: 0, state: 'play', ev: [], glow: {}, made: 0, wrongs: 0,
      p: { hp: run.hp, max: run.max, blk: has('chip') ? 8 : 0, str: run.str },
      foes: foes.map((f, i) => { const e = ENEMY[f.id], hp = Math.round(e.hp * f.mul); return { i, id: f.id, n: e.n, hp, max: hp, blk: 0, str: 0, weak: 0, vuln: 0, at: 0, atk: f.atk, boss: !!e.boss }; }),
    };
    const say = (t, o) => F.ev.push(Object.assign({ t }, o || {}));
    const alive = () => F.foes.filter(e => e.hp > 0);
    // ── 줄
    const lit = id => F.line.find(L => L.id === id);
    const kids = id => F.line.filter(L => L.from === id);
    function parentFor(id) {
      if (lit(id)) return null;
      for (let i = F.line.length - 1; i >= 0; i--) {
        const L = F.line[i], n = NODES[L.id];
        if (L.stop || !n.next.includes(id)) continue;
        if (n.all || !kids(L.id).length) return L.id;
      }
      return null;
    }
    const isOpen = L => { const n = NODES[L.id]; if (L.stop) return false; const left = n.next.filter(s => inDeck[s] && !lit(s)); return left.length > 0 && (n.all || !kids(L.id).length); };
    const tips = () => F.line.filter(isOpen).map(L => L.id);
    const wants = () => { const w = []; F.line.filter(isOpen).forEach(L => NODES[L.id].next.forEach(s => { if (inDeck[s] && !lit(s) && !w.includes(s)) w.push(s); })); return w; };
    const amp = () => F.line.length + F.ampPlus + (has('horn') && F.line.length >= 3 ? 1 : 0);
    const links = id => { const n = NODES[id]; return !!n && (n.start ? true : !!parentFor(id)); };
    F.lit = lit; F.tips = tips; F.wants = wants; F.amp = amp; F.links = links; F.alive = alive;

    // ── 뽑기. 줄을 이을 카드가 손에 한 장은 오게 한다(둘째 · 셋째는 가끔). 나머지는 더미 차례대로
    function take(u) { for (const pile of [F.draw, F.disc]) { const i = pile.findIndex(c => c.u === u); if (i >= 0) return pile.splice(i, 1)[0]; } return null; }
    function pull() { if (!F.draw.length) { if (!F.disc.length) return null; F.draw = shuffle(F.disc, R); F.disc = []; say('shuffle'); } return F.draw.pop(); }
    function lure() {
      const got = [], sim = F.line.map(L => L.id), away = [...F.draw, ...F.disc];
      const next = () => {
        let ids;
        if (!sim.length) ids = away.filter(c => NODES[c.id] && NODES[c.id].start && !got.includes(c));
        else { const save = F.line; F.line = F.line.concat(got.filter(c => !save.find(L => L.id === c.id)).map(c => ({ id: c.id, from: c.from, stop: c.stop }))); ids = away.filter(c => NODES[c.id] && !NODES[c.id].start && !got.includes(c) && parentFor(c.id)); ids.forEach(c => { c.from = parentFor(c.id); const v = NODES[c.id].via && NODES[c.id].via[c.from]; c.stop = !!(v && v.stop); }); F.line = save; }
        return ids.length ? pickOne(ids, R) : null;
      };
      for (let k = 0; k < TUNE.lure.length; k++) { if (R() > TUNE.lure[k]) break; const c = next(); if (!c) break; got.push(c); sim.push(c.id); }
      got.forEach(c => { delete c.from; delete c.stop; });
      return got;
    }
    function drawN(n, smart) {
      const out = [];
      if (smart) lure().forEach(c => { if (out.length < n && take(c.u)) out.push(c); });
      while (out.length < n) { const c = pull(); if (!c) break; out.push(c); }
      shuffle(out, R); out.forEach(c => F.hand.push(c));
      if (out.length) say('draw', { cards: out.map(c => c.u) });
    }

    // ── 피해
    function hitFoe(e, n, o) {
      if (e.hp <= 0) return;
      let v = Math.max(0, Math.round((n + F.p.str) * (e.vuln ? 1.5 : 1)));
      const stop = o && o.pierce ? 0 : Math.min(e.blk, v); e.blk -= stop; v -= stop; e.hp = Math.max(0, e.hp - v);
      say('hit', { i: e.i, n: v, stop, hp: e.hp }); if (e.hp <= 0) say('die', { i: e.i });
    }
    function hitMe(n, i) { const stop = Math.min(F.p.blk, n); F.p.blk -= stop; const v = n - stop; F.p.hp = Math.max(0, F.p.hp - v); say('hurt', { n: v, stop, hp: F.p.hp, i }); }
    function apply(fx, k, target) {
      if (fx.b) { F.p.blk += fx.b * k; say('blk', { n: fx.b * k, blk: F.p.blk }); }
      if (fx.d) hitFoe(target, fx.d * k);
      if (fx.exec) { if (target.hp > 0 && target.hp <= target.max / 2) { say('exec', { i: target.i }); target.hp = 0; target.blk = 0; say('hit', { i: target.i, n: 0, stop: 0, hp: 0, exec: true }); say('die', { i: target.i }); } else hitFoe(target, fx.exec * k); }
      if (fx.da) alive().forEach(e => hitFoe(e, fx.da * k));
      if (fx.weak) alive().forEach(e => { e.weak += fx.weak; say('mark', { i: e.i, k: 'weak', n: e.weak }); });
      if (fx.vuln) alive().forEach(e => { e.vuln += fx.vuln; say('mark', { i: e.i, k: 'vuln', n: e.vuln }); });
      if (fx.heal) { const n = Math.min(F.p.max - F.p.hp, fx.heal * k); F.p.hp += n; say('heal', { n, hp: F.p.hp }); }
      if (fx.str) { F.p.str += fx.str; run.str += fx.str; say('str', { n: F.p.str }); }
      if (fx.en) { F.energy += fx.en; say('en', { n: fx.en }); }
      if (fx.amp) { F.ampPlus += fx.amp; say('amp', { n: amp() }); }
      if (fx.hold) { F.hold = true; say('hold'); }
      if (fx.ward) { F.ward += fx.ward; say('ward', { n: F.ward }); }
      if (fx.draw) drawN(fx.draw, false);
    }
    const needsAim = id => { const c = D.card(id), fx = c.fx; return !!(fx.d || fx.exec) && alive().length > 1; };
    F.needsAim = needsAim;
    function check() { if (F.state !== 'play') return; if (F.p.hp <= 0) { F.state = 'lose'; say('lose'); } else if (!alive().length) { F.state = 'win'; run.hp = F.p.hp; if (has('grape')) { const n = Math.min(run.max - run.hp, 6); run.hp += n; } say('win'); } }

    // ── 카드 내기. { ok } · 헛돌면 { ok:false, wrong:true } · 못 내면 { ok:false, why }
    F.play = (u, ti, o) => {
      if (F.state !== 'play') return { ok: false, why: 'over' };
      const hi = F.hand.findIndex(c => c.u === u); if (hi < 0) return { ok: false, why: 'gone' };
      const c = F.hand[hi], n = D.card(c.id), target = F.foes[ti === undefined ? (alive()[0] || {}).i : ti] || alive()[0];
      if (!n.sig) {
        if (F.energy < n.cost) return { ok: false, why: 'energy' };
        F.energy -= n.cost; F.hand.splice(hi, 1); (n.once ? F.gone : F.disc).push(c);
        say('play', { u, id: c.id, plain: true }); apply(n.fx, 1, target); check(); return { ok: true };
      }
      const from = n.start ? null : parentFor(c.id);
      if (!n.start && !from) {                       // 헛돎
        const tp = tips(), want = wants();
        if (F.energy >= 1) F.energy -= 1; else hitMe(TUNE.wrongHp, -1);
        F.wrongs++; F.glow = {}; F.hand.forEach(h => { if (h.u !== u && NODES[h.id] && (F.line.length ? !NODES[h.id].start && parentFor(h.id) : NODES[h.id].start)) F.glow[h.u] = true; });
        say('wrong', { u, id: c.id, tips: tp, want, empty: !F.line.length, glow: Object.keys(F.glow).map(Number) }); check();
        return { ok: false, wrong: true, tips: tp, want };
      }
      if (F.energy < n.cost) return { ok: false, why: 'energy' };
      if (n.start && F.line.length && !(o && o.force)) return { ok: false, why: 'drop' };      // 켜진 줄을 버리게 된다: 화면이 한 번 묻는다
      F.energy -= n.cost; F.hand.splice(hi, 1); F.disc.push(c);
      if (n.start && F.line.length) { say('drop', { ids: F.line.map(L => L.id) }); F.line = []; }
      const v = from && n.via && n.via[from], L = { id: c.id, from, stop: !!(v && v.stop) };
      F.line.push(L); F.made++;
      const helped = !!F.glow[u]; delete F.glow[u];
      say('link', { u, id: c.id, from, amp: amp(), helped, note: v && v.note });
      apply(v ? v.fx : n.fx, amp(), target);
      if (F.line.length && !tips().length) { say('done', { ids: F.line.map(x => x.id), n: F.line.length }); F.line = []; if (has('bell')) { F.p.blk += 8; say('blk', { n: 8, blk: F.p.blk }); } drawN(1, true); }
      check(); return { ok: true, from, helped };
    };

    // ── 적의 차례
    const moveOf = e => { const m = ENEMY[e.id].moves; return m[e.at % m.length]; };
    F.intent = e => { const m = moveOf(e), a = m.a ? Math.max(0, Math.round((m.a * e.atk + e.str) * (e.weak ? .75 : 1))) : 0; return { a, x: m.x || 1, b: m.b || 0, cut: m.cut || null, str: m.str || 0, say: m.cut ? ENEMY[e.id].cutSay : '' }; };
    function cut(e, ids) {
      const hit = F.line.filter(L => ids.includes(L.id) && !(F.hold && NODES[L.id].kind === 'g')); if (!hit.length) { say('cut', { i: e.i, ids: [], miss: true, held: F.hold && F.line.some(L => ids.includes(L.id)) }); return; }
      const dead = new Set(); const kill = id => { dead.add(id); kids(id).forEach(k => kill(k.id)); }; hit.forEach(L => kill(L.id));
      const lost = F.line.filter(L => dead.has(L.id)).map(L => L.id); F.line = F.line.filter(L => !dead.has(L.id));
      say('cut', { i: e.i, ids: lost, by: hit.map(L => L.id) });
    }
    function startTurn() {
      F.turn++; F.p.blk = F.turn === 1 ? F.p.blk : 0; if (F.ward) { F.p.blk += F.ward; }
      F.energy = 3 + (F.turn === 1 && has('coin') ? 1 : 0); F.glow = {};
      say('turn', { n: F.turn, blk: F.p.blk }); drawN(5 + (has('plank') ? 1 : 0), true);
    }
    F.endTurn = () => {
      if (F.state !== 'play') return;
      F.disc.push(...F.hand); F.hand = []; say('end');
      for (const e of alive()) {
        if (F.state !== 'play') break;
        const it = F.intent(e); e.blk = 0; say('act', { i: e.i, it });
        if (it.b) { e.blk += it.b; say('fblk', { i: e.i, n: e.blk }); }
        if (it.cut) cut(e, it.cut);
        for (let k = 0; k < it.x && it.a && F.p.hp > 0; k++) hitMe(it.a, e.i);
        if (it.str) { e.str += it.str; say('fstr', { i: e.i, n: e.str }); }
        e.at++; check();
      }
      F.foes.forEach(e => { if (e.weak) e.weak--; if (e.vuln) e.vuln--; });
      if (F.state === 'play') startTurn();
    };
    F.take = () => { const e = F.ev; F.ev = []; return e; };
    startTurn();
    return F;
  }

  const CORE = { rng, shuffle, TUNE, newRun, floorOf, choices, foesAt, addCard, rewards, relicPick, rest, advance, fight };
  root.CORE = CORE;
  if (typeof module !== 'undefined') module.exports = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
