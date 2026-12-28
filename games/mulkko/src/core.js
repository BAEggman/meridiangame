/* 콩팥 물꼬지기 — 규칙. 화면 없이 돈다(node 에서도). 일어난 일은 G.ev 에 쌓아 두고 화면이 take() 로 가져간다.
   줄마다 여덟 칸. 떠내려오는 것은 s = 0(들어오는 쪽)에서 LEN(나가는 쪽)까지 흐르고, 칸에 세운 수송체가 제 앞을 지나는 것을 하나씩 건진다. */
const CORE = (() => {
  'use strict';
  const { COLS, T, ITEM, NEXT, HORM, DRUG, ASK, fits, whyNot, hormNot } = DATA;
  const rng = seed => { let a = (seed >>> 0) || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const TP = 1.35, HEAD = .9, LEN = HEAD * 2 + COLS * TP, SPEED = .5, REACH = TP / 2 + .1;      // 칸 너비 · 줄 앞뒤 여백 · 줄 길이 · 흐르는 빠르기 · 팔이 닿는 거리
  // trickle 가만히 있어도 차는 기울기(초마다) · lock 약이 잠그는 초 · pry 두드려 푸는 번 · saltUp NKCC2 가 하나 건질 때 속질 소금 · saltDown 초마다 옅어지는 양 · saltMin 물이 끌려 나가는 데 드는 소금
  // pull 근위세뇨관에서 물을 끌 수 있는 용질(쌓이는 한도) · pthEvery PTH 가 Ca²⁺ 하나를 건지는 사이 · early 일찍 부르면 남은 초마다 받는 값 · angX · aldX 호르몬이 줄이는 쉬는 시간 · lone ROMK 없는 NKCC2 가 느려지는 배
  const K = { trickle: .6, lock: 14, pry: 3, saltUp: .07, saltDown: .006, saltHit: .12, saltMin: .12, pull: 3, pthEvery: .9, early: 2, angX: .55, aldX: .5, lone: 1.8, open: 30 };
  const sOf = col => HEAD + (col + .5) * TP, colAt = s => Math.max(0, Math.min(COLS - 1, Math.floor((s - HEAD) / TP)));
  const alive = i => !i.gone;

  function game(stage, o = {}) {
    const R = rng(o.seed || 1), ev = [], W = stage.waves;
    const G = { stage, t: 0, hp: 100, pow: stage.pow, salt: stage.salt || 0, wave: 0, next: stage.id === 1 ? 0 : K.open, state: 'ready', ev, items: [], vitems: [], queue: [], cards: {}, horm: {}, guard: '', guardNext: '', guarded: -1, asked: -1, freeNext: null,
      saved: {}, lost: {}, tried: 0, right: 0, casts: 0, hits: 0, asks: 0, askOk: 0, made: 0, uid: 0 };
    G.lanes = stage.lanes.map((seg, i) => ({ i, seg, tiles: Array(COLS).fill(null), buff: {}, pull: 0, why: '', pthT: 0 }));
    stage.bag.forEach(id => { G.cards[id] = { cool: 0, full: T[id].re }; });
    stage.horm.forEach(h => { G.horm[h] = { cool: 0, full: HORM[h].cool }; });
    const laneOf = seg => G.lanes.find(l => l.seg === seg), emit = e => { ev.push(e); return e; }, over = () => G.state === 'win' || G.state === 'lose';
    G.over = over; G.take = () => ev.splice(0);

    // ---------- 세우기 · 치우기 · 두드려 풀기 ----------
    G.can = id => !!G.cards[id] && G.cards[id].cool <= 0 && G.pow >= T[id].cost;
    G.place = (li, col, id) => {
      const L = G.lanes[li], c = G.cards[id]; if (!L || !c || over() || col < 0 || col >= COLS) return 'no'; if (L.tiles[col]) return 'full'; if (c.cool > 0) return 'cool'; if (G.pow < T[id].cost) return 'poor';
      G.tried++; c.cool = c.full;
      if (!fits(id, L.seg, col)) { const fee = Math.round(T[id].cost / 2); G.pow -= fee; emit({ t: 'bounce', li, col, id, fee, why: whyNot(id, L.seg) }); return 'bounce'; }      // 틀린 줄: 값의 반을 잃는다
      G.right++; G.pow -= T[id].cost; L.tiles[col] = { id, cool: .5, lock: 0, pry: 0, shield: !!G.guard && G.guard === id, t: 0, n: 0 }; emit({ t: 'place', li, col, id }); return 'ok';
    };
    G.dig = (li, col) => { const L = G.lanes[li]; if (!L || !L.tiles[col] || over()) return false; const id = L.tiles[col].id; L.tiles[col] = null; emit({ t: 'dig', li, col, id }); return true; };
    G.pry = (li, col) => { const w = G.lanes[li] && G.lanes[li].tiles[col]; if (!w || w.lock <= 0 || over()) return false; w.pry--; if (w.pry <= 0) w.lock = 0; emit({ t: 'pry', li, col, left: Math.max(0, w.pry) }); return true; };
    // ---------- 호르몬 ----------
    G.cast = (h, li) => {
      const L = G.lanes[li], c = G.horm[h]; if (!L || !c || c.cool > 0 || over()) return null; const hit = HORM[h].hit.includes(L.seg); G.casts++;
      if (hit) { G.hits++; L.buff[h] = HORM[h].dur; c.cool = c.full; } else c.cool = Math.round(c.full / 2);
      emit({ t: 'cast', h, li, hit, why: hit ? '' : hormNot(h, L.seg) }); return hit;
    };

    // ---------- 물결 ----------
    const spawned = () => !G.queue.length;
    G.canCall = () => !over() && G.wave < W.length && spawned();
    G.nextAsk = () => { const w = W[G.wave]; return G.canCall() && w.ask && G.asked < G.wave ? ASK[w.ask] : null; };
    G.nextDrugs = () => { const w = W[G.wave]; return G.canCall() && w.drug ? [w.drug] : []; };
    G.needGuard = () => G.nextDrugs().length > 0 && G.guarded !== G.wave;
    G.answer = pick => {
      const a = G.nextAsk(); if (!a) return null; G.asked = G.wave; G.asks++; const ok = pick === a.a;
      if (ok) { G.askOk++; const fx = a.fx || {}; (fx.ready || []).forEach(h => { if (G.horm[h]) G.horm[h].cool = 0; }); if (fx.free) G.freeNext = fx.free.slice(); }
      return { ok, ask: a };
    };
    G.setGuard = id => { G.guardNext = id || ''; G.guarded = G.wave; };
    G.peek = () => { const w = W[G.wave], n = {}; if (!w) return n; w.flow.forEach(([seg, k, c]) => { if (laneOf(seg)) n[k] = (n[k] || 0) + c; }); if (w.drug) n['drug:' + w.drug] = 1; return n; };
    G.call = () => {
      if (!G.canCall()) return false; const w = W[G.wave], free = G.freeNext || [];
      if (G.wave > 0 && G.next > 1) { const pow = Math.min(30, Math.round(G.next * K.early)); G.pow += pow; emit({ t: 'early', pow }); }
      w.flow.forEach(([seg, k, n, gap, t0]) => { const L = laneOf(seg); if (!L) return; for (let i = 0; i < n; i++) G.queue.push({ at: G.t + (t0 || 0) + (i + (i ? (R() - .5) * .3 : 0)) * gap, li: L.i, k, free: free.includes(k) }); });
      G.guard = '';
      if (w.drug) { const L = laneOf(DRUG[w.drug].seg); if (L) { G.queue.push({ at: G.t + (w.drugAt || 5), li: L.i, k: 'drug', drug: w.drug }); G.guard = G.guarded === G.wave ? G.guardNext : ''; } }
      G.lanes.forEach(l => l.tiles.forEach(x => { if (x) x.shield = !!G.guard && x.id === G.guard; }));
      G.queue.sort((a, b) => a.at - b.at); G.freeNext = null; G.guardNext = ''; G.wave++; G.next = 0; G.state = 'run'; emit({ t: 'wave', i: G.wave, last: G.wave === W.length, say: w.say || '', free }); return true;
    };
    const spawn = q => {
      const it = { id: ++G.uid, k: q.k, li: q.li, s: 0, v: SPEED * (.95 + R() * .1), off: (R() - .5) * .44, bob: R() * 6, free: !!q.free, gone: false };
      if (q.k === 'drug') { it.drug = q.drug; it.done = {}; it.off = 0; G.items.push(it); emit({ t: 'drug', drug: q.drug, li: q.li }); } else if (ITEM[q.k].vein) G.vitems.push(it); else G.items.push(it);
    };

    // ---------- 줄 하나 ----------
    const near = (list, li, col, kinds, reach) => { let best = null; const c = sOf(col); for (const i of list) if (!i.gone && i.li === li && kinds.includes(i.k) && Math.abs(i.s - c) <= reach && (!best || i.s > best.s)) best = i; return best; };
    const save = it => { G.saved[it.k] = (G.saved[it.k] || 0) + 1; };
    function take(L, col, w, it) {
      it.gone = true; w.cool = T[w.id].cyc; w.n++; save(it);
      if (L.seg === 'p') L.pull = it.k === 'h2o' ? Math.max(0, L.pull - 1) : Math.min(K.pull, L.pull + 1);      // 근위세뇨관: 건진 용질이 물을 끈다
      if (w.id === 'nkcc2') G.salt = Math.min(1, G.salt + K.saltUp);
      emit({ t: w.id === 'romk' ? (L.seg === 'pc' ? 'spit' : 'side') : 'grab', li: L.i, col, id: w.id, k: it.k, it: it.id });
    }
    function lane(L, dt) {
      const seg = L.seg, ts = L.tiles; let why = '';
      for (const h in L.buff) if (L.buff[h] > 0) { L.buff[h] -= dt; if (L.buff[h] <= 0) { L.buff[h] = 0; emit({ t: 'fade', h, li: L.i }); } }
      const live = id => ts.some(w => w && w.id === id && w.lock <= 0), pump = live('pump'), ang = L.buff.ang > 0, ald = L.buff.ald > 0, adh = L.buff.adh > 0;
      if (adh) G.salt = Math.min(1, G.salt + .012 * dt);      // ADH: 내수질 집합관의 요소 투과성↑ → 속질이 덜 옅어진다
      for (let col = 0; col < COLS; col++) {
        const w = ts[col]; if (!w) continue;
        if (w.lock > 0) { w.lock -= dt; if (w.lock <= 0) { w.lock = 0; emit({ t: 'free', li: L.i, col }); } continue; }
        const t = T[w.id];
        if (w.id === 'pump') { w.t += dt * (ald ? 2 : 1); if (w.t >= t.every) { w.t -= t.every; G.pow += t.make; G.made += t.make; emit({ t: 'make', li: L.i, col, pow: t.make }); } continue; }
        let x = 1; if (t.na && ang) x /= K.angX; if (ald && (w.id === 'enac' || w.id === 'romk')) x /= K.aldX; if (w.id === 'nkcc2' && !live('romk')) x /= K.lone; if ((w.id === 'aqp1' && seg === 'dl') || w.id === 'aqp2') x *= .45 + G.salt * 1.1; if (w.id === 'napi' && L.buff.pth > 0) x *= .5;
        if (w.cool > 0) w.cool -= dt * x; if (w.cool > 0) continue;
        let it = null, stop = '';
        if (w.id === 'romk') {
          if (seg === 'tal') { it = near(G.items, L.i, col, ['ca'], REACH); if (it && !(pump && live('nkcc2'))) stop = 'nkcc2'; }      // 관강 양전위는 NKCC2 가 돌아야 생긴다
          else { it = near(G.vitems, L.i, col, ['k'], REACH); if (it && !(pump && live('enac'))) stop = 'enac'; }                       // K⁺ 분비는 ENaC 의 Na⁺ 재흡수에 이어져 있다
        } else {
          it = near(G.items, L.i, col, t.takes, t.wide ? REACH + TP : REACH);
          if (it) { if (t.na && !pump) stop = 'pump'; else if (w.id === 'aqp2' && !adh) stop = 'adh'; else if (w.id === 'aqp1' && seg === 'p' && L.pull < 1) stop = 'pull'; else if (((w.id === 'aqp1' && seg === 'dl') || w.id === 'aqp2') && G.salt < K.saltMin) stop = 'salt'; }
        }
        if (!it) continue; if (stop) { why = why || stop; continue; }
        take(L, col, w, it);
      }
      if (seg === 'dct' && L.buff.pth > 0) {      // PTH: 수송체 없이도 Ca²⁺ 을 건진다
        L.pthT -= dt; if (L.pthT <= 0) { let it = null; for (const i of G.items) if (!i.gone && i.li === L.i && i.k === 'ca' && i.s > HEAD * .6 && (!it || i.s > it.s)) it = i; if (it) { L.pthT = K.pthEvery; it.gone = true; save(it); emit({ t: 'grab', li: L.i, col: colAt(it.s), id: 'pth', k: 'ca', it: it.id }); } }
      }
      else if (seg === 'dct' && G.horm.pth && !why && G.items.some(i => !i.gone && i.li === L.i && i.k === 'ca' && i.s > HEAD)) why = 'pth';
      L.why = why;
    }
    // ---------- 흐르기 ----------
    const route = (k, seg) => { let s = seg; while (NEXT[k] && NEXT[k][s]) { s = NEXT[k][s]; const L = laneOf(s); if (L) return L; } return null; };
    const leak = (it, li, v) => { if (it.free) return emit({ t: 'exit', k: it.k, li, free: true }); const hurt = ITEM[it.k].hurt; G.hp -= hurt; G.lost[it.k] = (G.lost[it.k] || 0) + 1; emit({ t: 'leak', k: it.k, li, v: !!v, hurt }); };
    const endDrug = () => { G.guard = ''; G.lanes.forEach(l => l.tiles.forEach(w => { if (w) w.shield = false; })); };
    function move(dt) {
      for (const it of G.items) {
        if (it.gone) continue; it.s += it.v * dt; const L = G.lanes[it.li];
        if (it.k === 'drug') {
          const d = DRUG[it.drug];
          for (let col = 0; col < COLS && !it.gone; col++) {
            const w = L.tiles[col]; if (!w || w.id !== d.hit || it.done[col] || Math.abs(it.s - sOf(col)) > .34) continue; it.done[col] = 1;
            if (w.shield) { it.gone = true; emit({ t: 'block', li: L.i, col, drug: it.drug }); endDrug(); } else if (w.lock <= 0) { w.lock = K.lock; w.pry = K.pry; if (w.id === 'nkcc2') G.salt = Math.max(0, G.salt - K.saltHit); emit({ t: 'lock', li: L.i, col, drug: it.drug }); }      // NKCC2 가 막히면 속질이 싱거워진다
          }
          if (!it.gone && it.s >= LEN) { it.gone = true; endDrug(); emit({ t: 'drugout', li: L.i, drug: it.drug }); }
          continue;
        }
        if (it.s < LEN) continue;
        const to = route(it.k, L.seg); if (to) { emit({ t: 'pass', k: it.k, from: L.i, li: to.i, it: it.id }); it.li = to.i; it.s = 0; } else { it.gone = true; leak(it, L.i); }
      }
      for (const it of G.vitems) { if (it.gone) continue; it.s += it.v * dt; if (it.s >= LEN) { it.gone = true; leak(it, it.li, true); } }
      if (G.items.some(i => i.gone)) G.items = G.items.filter(alive); if (G.vitems.some(i => i.gone)) G.vitems = G.vitems.filter(alive);
    }
    G.step = dt => {
      if (over()) return; G.t += dt; G.pow += K.trickle * dt; G.salt = Math.max(0, G.salt - K.saltDown * dt);
      for (const id in G.cards) { const c = G.cards[id]; if (c.cool > 0) c.cool = Math.max(0, c.cool - dt); }
      for (const h in G.horm) { const c = G.horm[h]; if (c.cool > 0) c.cool = Math.max(0, c.cool - dt); }
      while (G.queue.length && G.queue[0].at <= G.t) { spawn(G.queue.shift()); if (!G.queue.length && G.wave < W.length) G.next = stage.wait; }
      if (G.next > 0 && G.canCall()) { G.next -= dt; if (G.next <= 0) { if (G.nextAsk() || G.needGuard()) G.next = .001; else G.call(); } }      // 물음이 남아 있으면 답할 때까지 기다린다
      for (const L of G.lanes) lane(L, dt);
      move(dt);
      if (G.hp <= 0) { G.hp = 0; G.state = 'lose'; emit({ t: 'lose' }); }
      else if (G.wave === W.length && !G.queue.length && !G.items.length && !G.vitems.length) { G.state = 'win'; emit({ t: 'win', stars: G.hp >= 90 ? 3 : G.hp >= 60 ? 2 : 1 }); }
    };
    return G;
  }
  return { game, rng, K, TP, HEAD, LEN, SPEED, REACH, sOf, colAt };
})();
if (typeof module !== 'undefined') module.exports = CORE;
