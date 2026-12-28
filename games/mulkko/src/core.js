/* 콩팥 물꼬지기 — 규칙. 화면 없이 돈다(node 에서도). 일어난 일은 G.ev 에 쌓아 두고 화면이 take() 로 가져간다.
   판은 구간(block)이 위에서 아래로 쌓인 것이고, 구간마다 줄이 둘이다: 뒤쪽이 기저외측막 줄(b), 앞쪽이 관강막 줄(f). 줄마다 여덟 칸.
   물길(l)로 떠내려온 것을 관강막 줄의 수송체가 세포 속(c)에 들이고, 기저외측막 줄의 수송체가 핏줄(v)로 내보낸다. 분비는 거꾸로 간다.
   물길과 핏줄의 것은 s = 0(들어오는 쪽)에서 LEN(나가는 쪽)까지 흐르고, 세포 속의 것은 저를 내보낼 수송체를 찾아간다. 길이 없으면 끝에 쌓이고, 다 차면 관강막 줄이 멈춘다. */
const CORE = (() => {
  'use strict';
  const { COLS, T, ITEM, NEXT, HORM, DRUG, ASK, fits, whyNot, hormNot, legsOf, movers } = DATA;
  const rng = seed => { let a = (seed >>> 0) || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const TP = 1.35, HEAD = .6, LEN = HEAD * 2 + COLS * TP, SPEED = .5, REACH = TP / 2 + .1;      // 칸 너비 · 줄 앞뒤 여백 · 줄 길이 · 흐르는 빠르기 · 팔이 닿는 거리
  // trickle 가만히 있어도 차는 기울기(초마다) · lock 약이 잠그는 초 · pry 두드려 푸는 번 · saltUp NKCC2 가 하나 건질 때 속질 소금 · saltDown 초마다 옅어지는 양 · saltMin 물이 끌려 나가는 데 드는 소금
  // pull 근위세뇨관에서 물을 끌 수 있는 용질(쌓이는 한도) · pthEvery PTH 가 Ca²⁺ 하나를 건지는 사이 · early 일찍 부르면 남은 초마다 받는 값 · angX · aldX 호르몬이 줄이는 쉬는 시간 · lone ROMK 없는 NKCC2 가 느려지는 배
  // cellV 세포 속을 건너는 빠르기 · hop 막을 지나는 초 · top 가장 높은 단계 · more 키우는 값이 오르는 폭 · steep 펌프 단계가 그 구간의 Na⁺ 타는 수송체를 돌리는 배(기울기가 가팔라진다) · fast · ship 빠른 배와 큰 배의 빠르기 · dive 숨은 것이 떠오르는 곳(칸)
  // belt 띠에 카드가 오는 사이 초(구간 셋일 때. 넷이면 그만큼 잦다) · beltFirst 처음 여섯 장의 사이 · beltMax 띠에 놓이는 수 · gift 도움을 고르는 물결 사이
  const K = { trickle: .8, lock: 14, pry: 3, saltUp: .07, saltDown: .006, saltHit: .12, saltMin: .12, pull: 3, pthEvery: .9, early: 2, angX: .55, aldX: .5, lone: 1.8, open: 40, cellV: 2.2, hop: .22,
    top: 3, more: 25, steep: [1, 1, 1.25, 1.5], fast: 1.8, ship: .6, dive: 3, belt: 3.4, beltFirst: 1.1, beltMax: 8, gift: 5 };
  const sOf = col => HEAD + (col + .5) * TP, colAt = s => Math.max(0, Math.min(COLS - 1, Math.floor((s - HEAD) / TP)));
  const alive = i => !i.gone;
  // 무엇: 앞의 v: 핏줄 · 뒤의 *3 묶인 수 · ! 빠른 배 · ~ 숨은 것
  const parse = k => { const m = /^(v:)?(\w+?)(?:\*(\d+))?([!~]?)$/.exec(k); return { v: !!m[1], k: m[2], n: +m[3] || 1, fast: m[4] === '!', dive: m[4] === '~' }; };

  /* 판 하나. o: seed · perk 가게에서 산 것({ start, pump, cool, horm, lock, gate } 단계) · pow 덤으로 받는 기울기(다시 도전할 때) */
  function game(stage, o = {}) {
    const R = rng(o.seed || 1), ev = [], perk = o.perk || {}, lv = k => perk[k] || 0, more = !!stage.wave, count = stage.w || stage.waves.length, waveAt = i => more ? stage.wave(i) : stage.waves[i];
    const G = { stage, t: 0, hp: 100, pow: stage.belt ? 0 : stage.pow + lv('start') * 50 + (o.pow || 0), salt: stage.salt || 0, wave: 0, next: stage.calm ? 0 : K.open, state: 'ready', ev, items: [], vitems: [], citems: [], queue: [], cards: {}, horm: {}, guard: '', guardNext: '', guarded: -1, asked: -1, freeNext: null,
      belt: stage.belt ? [] : null, beltT: .4, dealt: 0, gift: false, coolX: 1 - lv('cool') * .15, hormMore: lv('horm') * 4, saved: {}, lost: {}, tried: 0, right: 0, casts: 0, hits: 0, asks: 0, askOk: 0, made: 0, grown: 0, uid: 0 };
    const every = T.pump.every / (1 + lv('pump') * .1), pries = K.pry - lv('lock');
    G.blocks = stage.segs.map((seg, i) => ({ i, seg, buff: {}, pull: 0, why: '', pthT: 0, gate: 1 + lv('gate') }));
    G.lanes = G.blocks.flatMap(B => ['b', 'f'].map((side, j) => ({ i: B.i * 2 + j, bi: B.i, seg: B.seg, side, tiles: Array(COLS).fill(null) })));
    stage.bag.forEach(id => { G.cards[id] = { cool: 0, full: T[id].re * G.coolX }; });
    stage.horm.forEach(h => { G.horm[h] = { cool: 0, full: HORM[h].cool }; });
    const blockOf = seg => G.blocks.find(b => b.seg === seg), emit = e => { ev.push(e); return e; }, over = () => G.state === 'win' || G.state === 'lose', two = bi => [G.lanes[bi * 2], G.lanes[bi * 2 + 1]];
    const salting = G.salting = !!blockOf('tal');      // 속질 소금은 굵은 상행각이 판에 있을 때만 오르내린다. 없는 판에서는 처음 그대로
    G.over = over; G.take = () => ev.splice(0); G.laneOf = (seg, side) => G.lanes.find(l => l.seg === seg && l.side === side);
    const drugsOf = w => w && w.drug ? [].concat(w.drug).filter(d => blockOf(DRUG[d].seg)) : [];

    // ---------- 세우기 · 치우기 · 두드려 풀기 ----------
    const held = (id, uid) => G.belt.findIndex(c => c.id === id && (!uid || c.uid === uid));
    G.can = id => !!G.cards[id] && (G.belt ? held(id) >= 0 : G.cards[id].cool <= 0 && G.pow >= T[id].cost);
    G.cost = (id, lv = 0) => G.belt ? 0 : T[id].cost + K.more * lv;      // lv 지금 단계(0 은 새로 세우기). 한 단계 키울 때마다 값이 K.more 씩 오른다
    // 세운다. 같은 것 위에 또 놓으면 한 단계 큰다. 띠에서 온 카드는 값이 없고 한 번 쓰면 없어진다(uid 는 띠에 놓인 카드의 번호)
    G.place = (li, col, id, uid) => {
      const L = G.lanes[li], c = G.cards[id]; if (!L || !c || over() || col < 0 || col >= COLS) return 'no'; const w = L.tiles[col], grow = !!w && w.id === id;
      if (w && !grow) return 'full'; if (grow && w.lock > 0) return 'locked'; if (grow && w.lv >= K.top) return 'top'; if (G.belt ? held(id, uid) < 0 : c.cool > 0) return 'cool'; const cost = G.cost(id, grow ? w.lv : 0); if (G.pow < cost) return 'poor';
      if (G.belt) G.belt.splice(held(id, uid), 1); else c.cool = c.full;
      if (grow) { w.lv++; G.grown++; G.pow -= cost; emit({ t: 'grow', li, col, id, lv: w.lv }); return 'grow'; }
      G.tried++; if (!fits(id, L.seg, L.side)) { const fee = Math.round(cost / 2); G.pow -= fee; emit({ t: 'bounce', li, col, id, fee, why: whyNot(id, L.seg, L.side), mem: !!T[id].home[L.seg] }); return 'bounce'; }      // 틀린 줄: 값의 반(띠에서는 그 카드)을 잃는다. mem 구간은 맞고 막만 틀림
      G.right++; G.pow -= cost; L.tiles[col] = { id, lv: 1, cool: .4, lock: 0, pry: 0, shield: G.guard.includes(id), t: 0, n: 0 }; emit({ t: 'place', li, col, id }); return 'ok';
    };
    /* 카드 띠: 처음에는 먼저 올 흐름에 쓸 것부터(펌프 → 들일 것 → 내보낼 것) 서너 장씩 섞어서, 그다음은 그 판에 쓰이는 것 가운데 아무거나. 그래서 늘 이길 수 있다 */
    const deck = []; if (G.belt) {
      const first = [], had = {}; const want = (seg, id, side) => { const k = seg + id + side; if (!had[k]) { had[k] = 1; first.push(id); } };
      stage.stream.slice().sort((a, b) => a.from - b.from).forEach(f => { const a = movers(f.seg, f.v ? 'v' : 'l', f.k, stage.bag)[0]; if (!a) return; if (T[a.id].na || a.id === 'romk') want(f.seg, 'pump', 'b'); want(f.seg, a.id, a.side); new Set(a.leg.cell || []).forEach(k => { const b = movers(f.seg, 'c', k, stage.bag)[0]; if (b) want(f.seg, b.id, b.side); }); });
      G.beltPool = first.slice(); while (first.length) { const part = first.splice(0, 3); while (part.length) deck.push(part.splice(Math.floor(R() * part.length), 1)[0]); }
    }
    function deal(dt) {
      G.beltT -= dt; if (G.beltT > 0 || G.belt.length >= K.beltMax) return; const id = deck.length ? deck.shift() : G.beltPool[Math.floor(R() * G.beltPool.length)]; G.dealt++; G.beltT = G.dealt < 6 ? K.beltFirst : K.belt * 3 / G.blocks.length; const c = { id, uid: ++G.uid }; G.belt.push(c); emit({ t: 'deal', id, uid: c.uid });
    }
    G.dig = (li, col) => { const L = G.lanes[li]; if (!L || !L.tiles[col] || over()) return false; const id = L.tiles[col].id; L.tiles[col] = null; emit({ t: 'dig', li, col, id }); return true; };
    G.pry = (li, col) => { const w = G.lanes[li] && G.lanes[li].tiles[col]; if (!w || w.lock <= 0 || over()) return false; w.pry--; if (w.pry <= 0) w.lock = 0; emit({ t: 'pry', li, col, left: Math.max(0, w.pry) }); return true; };
    // ---------- 호르몬: 구간 하나에 쓴다 ----------
    G.cast = (h, bi) => {
      const B = G.blocks[bi], c = G.horm[h]; if (!B || !c || c.cool > 0 || over()) return null; const hit = HORM[h].hit.includes(B.seg); G.casts++;
      if (hit) { G.hits++; B.buff[h] = HORM[h].dur + G.hormMore; c.cool = c.full; } else c.cool = Math.round(c.full / 2);
      emit({ t: 'cast', h, bi, hit, why: hit ? '' : hormNot(h, B.seg) }); return hit;
    };

    // ---------- 물결 ----------
    G.canCall = () => !over() && G.wave < count && !G.queue.length && !G.gift;
    G.nextAsk = () => { const w = G.canCall() && waveAt(G.wave); return w && w.ask && G.asked < G.wave ? ASK[w.ask] : null; };
    G.nextDrugs = () => G.canCall() ? drugsOf(waveAt(G.wave)) : [];
    G.needGuard = () => G.nextDrugs().length > 0 && G.guarded !== G.wave;
    G.answer = pick => {
      const a = G.nextAsk(); if (!a) return null; G.asked = G.wave; G.asks++; const ok = pick === a.a;
      if (ok) { G.askOk++; const fx = a.fx || {}; (fx.ready || []).forEach(h => { if (G.horm[h]) G.horm[h].cool = 0; }); if (fx.free) G.freeNext = fx.free.slice(); if (fx.pow && !G.belt) G.pow += fx.pow; }
      return { ok, ask: a };
    };
    G.setGuard = ids => { G.guardNext = ids ? [].concat(ids) : []; G.guarded = G.wave; };
    // 다음 물결에 어느 구간의 어디로 무엇이 몇 개 오나
    G.peek = () => { const w = G.wave < count && waveAt(G.wave), m = {}; if (!w) return []; w.flow.forEach(([seg, kk, c]) => { const B = blockOf(seg), q = parse(kk); if (!B) return; const key = B.i + (q.v ? 'v' : 'l') + q.k; (m[key] = m[key] || { bi: B.i, v: q.v, k: q.k, n: 0 }).n += c * q.n; }); return Object.values(m); };
    G.call = () => {
      if (!G.canCall()) return false; const w = waveAt(G.wave), free = G.freeNext || [], drugs = drugsOf(w);
      if (G.wave > 0 && G.next > 1 && !G.belt) { const pow = Math.min(30, Math.round(G.next * K.early)); G.pow += pow; emit({ t: 'early', pow }); }
      w.flow.forEach(([seg, kk, n, gap, t0]) => { const B = blockOf(seg), q = parse(kk); if (!B) return; for (let i = 0; i < n; i++) G.queue.push({ at: G.t + (t0 || 0) + (i + (i ? (R() - .5) * .3 : 0)) * gap, bi: B.i, k: q.k, v: q.v, n: q.n, fast: q.fast, dive: q.dive, free: free.includes(q.k) }); });
      drugs.forEach((d, i) => G.queue.push({ at: G.t + 5 + i * 4, bi: blockOf(DRUG[d].seg).i, k: 'drug', drug: d }));
      G.guard = drugs.length && G.guarded === G.wave ? G.guardNext || [] : [];
      G.lanes.forEach(l => l.tiles.forEach(x => { if (x) x.shield = G.guard.includes(x.id); }));
      G.queue.sort((a, b) => a.at - b.at); G.freeNext = null; G.guardNext = []; G.wave++; G.next = 0; G.state = 'run'; emit({ t: 'wave', i: G.wave, last: G.wave === count, big: !!w.big, say: w.say || '', free }); return true;
    };
    G.guard = []; G.guardNext = [];
    const spawn = q => {
      const ship = q.n >= 7, it = { id: ++G.uid, k: q.k, bi: q.bi, s: 0, v: SPEED * (.95 + R() * .1) * (q.fast ? K.fast : ship ? K.ship : 1), off: (R() - .5) * (ship ? 0 : .44), bob: R() * 6, n: q.n || 1, full: q.n || 1, fast: !!q.fast, dive: q.dive ? HEAD + K.dive * TP : 0, free: !!q.free, gone: false };
      if (ship) emit({ t: 'ship', k: q.k, bi: q.bi, v: !!q.v });
      if (q.k === 'drug') { it.drug = q.drug; it.done = {}; it.off = 0; G.items.push(it); emit({ t: 'drug', drug: q.drug, bi: q.bi }); } else if (q.v) G.vitems.push(it); else G.items.push(it);
    };

    // ---------- 나르기 ----------
    const STRIP = { l: () => G.items, v: () => G.vitems, c: () => G.citems };
    const near = (from, bi, col, k, reach) => { let best = null; const c = sOf(col); for (const i of STRIP[from]()) if (!i.gone && i.bi === bi && i.k === k && !(i.hold > 0) && !(i.dive > i.s) && Math.abs(i.s - c) <= reach && (!best || i.s > best.s)) best = i; return best; };
    const piled = (bi, k) => { let n = 0; for (const i of G.citems) if (!i.gone && i.bi === bi && i.k === k) n++; return n; };
    const save = (k, n = 1) => { G.saved[k] = (G.saved[k] || 0) + n; };
    G.piled = piled;
    function carry(B, L, col, w, leg, it) {
      const t = T[w.id], born = [], pt = B.seg === 'p1' || B.seg === 'p2'; let n = 0, one = it;
      while (one && n < (leg.many || 1)) {
        n++; if (one.n > 1) { one.n--; } else one.gone = true;
        const to = leg.to || (leg.cell ? 'c' : 'v'), e = { t: 'carry', bi: B.i, li: L.i, col, id: w.id, k: leg.k, it: one.id, from: leg.from, to, gap: leg.gap || 0, born: [], more: n > 1 }; if (leg.from !== 'c') save(leg.k);      // 물길에서 건진 것 · 핏줄에서 붙잡아 버리는 것
        for (const k of leg.cell || []) { const c = { id: ++G.uid, k, bi: B.i, s: sOf(col) + (R() - .5) * .5, off: (R() - .5) * .5, bob: R() * 6, n: 1, hold: K.hop + born.length * .03, gone: false }; G.citems.push(c); born.push(c); e.born.push([c.id, k]); }
        emit(e); one = n < (leg.many || 1) ? near(leg.from, B.i, col, leg.k, leg.from === 'c' ? .62 : REACH) : null;
      }
      w.cool = t.cyc; w.n += n;
      if (pt && leg.from === 'l') B.pull = leg.k === 'h2o' ? Math.max(0, B.pull - 1) : Math.min(K.pull, B.pull + 1);      // 근위세뇨관: 건진 용질이 물을 끈다
      if (w.id === 'nkcc2') G.salt = Math.min(1, G.salt + K.saltUp);
    }
    function block(B, dt) {
      const seg = B.seg, pair = two(B.i); let why = '';
      for (const h in B.buff) if (B.buff[h] > 0) { B.buff[h] -= dt; if (B.buff[h] <= 0) { B.buff[h] = 0; emit({ t: 'fade', h, bi: B.i }); } }
      const best = id => { let n = 0; for (const L of pair) for (const w of L.tiles) if (w && w.id === id && w.lock <= 0 && w.lv > n) n = w.lv; return n; }, live = id => best(id) > 0, pump = best('pump'), ang = B.buff.ang > 0, ald = B.buff.ald > 0, adh = B.buff.adh > 0, pt = seg === 'p1' || seg === 'p2';
      if (adh) G.salt = Math.min(1, G.salt + .012 * dt);      // ADH: 내수질 집합관의 요소 투과성↑ → 속질이 덜 옅어진다
      const salty = id => (id === 'aqp1' && seg === 'dl') || id === 'aqp2';      // 속질의 소금이 물을 끄는 곳
      const stopOf = (id, leg) => {
        if (T[id].na && !pump) return 'pump'; if (id === 'aqp2' && !adh) return 'adh';
        if (id === 'aqp1' && pt && leg.from === 'l' && B.pull < 1) return 'pull'; if (salty(id) && leg.from === 'l' && G.salt < K.saltMin) return 'salt';
        if (id === 'romk' && seg === 'tal' && !(pump && live('nkcc2'))) return 'nkcc2';      // 관강 양전위는 NKCC2 가 돌아야 생긴다
        if (id === 'romk' && seg === 'pc' && !(pump && live('enac'))) return 'enac';        // K⁺ 분비는 ENaC 의 Na⁺ 재흡수에 이어져 있다
        for (const k of leg.cell || []) if (piled(B.i, k) >= ITEM[k].cap) return 'full:' + k; return '';
      };
      for (const L of [pair[1], pair[0]]) for (let col = 0; col < COLS; col++) {
        const w = L.tiles[col]; if (!w) continue;
        if (w.lock > 0) { w.lock -= dt; if (w.lock <= 0) { w.lock = 0; emit({ t: 'free', li: L.i, col }); } continue; }
        const t = T[w.id];
        if (t.make && !G.belt) { w.t += dt * (ald ? 2 : 1); if (w.t >= every) { const n = t.make * w.lv; w.t -= every; G.pow += n; G.made += n; emit({ t: 'make', li: L.i, col, pow: n, lv: w.lv }); } }
        let x = w.lv * (t.na ? K.steep[pump] : 1); if (t.na && ang) x /= K.angX; if (ald && ['enac', 'romk', 'pump'].includes(w.id)) x /= K.aldX; if (w.id === 'nkcc2' && !live('romk')) x /= K.lone; if (salty(w.id) && L.side === 'f') x *= .45 + G.salt * 1.1;
        if (w.cool > 0) w.cool -= dt * x; if (w.cool > 0) continue;
        for (const leg of legsOf(w.id, seg, L.side)) {
          const it = near(leg.from, B.i, col, leg.k, leg.from === 'c' ? .62 : REACH); if (!it) continue;
          const stop = stopOf(w.id, leg); if (stop) { why = why || stop; continue; }
          carry(B, L, col, w, leg, it); break;
        }
      }
      if (seg === 'dct' && B.buff.pth > 0) {      // PTH: 수송체 없이도 Ca²⁺ 을 건진다
        B.pthT -= dt; if (B.pthT <= 0) { let it = null; for (const i of G.items) if (!i.gone && i.bi === B.i && i.k === 'ca' && i.s > HEAD * .6 && (!it || i.s > it.s)) it = i; if (it) { B.pthT = K.pthEvery; it.gone = true; save('ca'); emit({ t: 'carry', bi: B.i, li: B.i * 2 + 1, col: colAt(it.s), id: 'pth', k: 'ca', it: it.id, from: 'l', to: 'v', born: [] }); } }
      }
      else if (seg === 'dct' && G.horm.pth && !why && G.items.some(i => !i.gone && i.bi === B.i && i.k === 'ca' && i.s > HEAD)) why = 'pth';
      B.why = why;
    }
    // ---------- 흐르기 ----------
    const route = (k, seg) => { let s = seg; while (NEXT[k] && NEXT[k][s]) { s = NEXT[k][s]; const B = blockOf(s); if (B) return B; } return null; };
    const leak = (it, v) => { if (it.free) return emit({ t: 'exit', k: it.k, bi: it.bi, free: true }); const hurt = (v ? ITEM[it.k].stay : ITEM[it.k].hurt) * it.n; G.hp -= hurt; G.lost[it.k] = (G.lost[it.k] || 0) + it.n; emit({ t: 'leak', k: it.k, bi: it.bi, v: !!v, hurt, n: it.n }); };
    const endDrug = id => { G.guard = G.guard.filter(g => g !== id); G.lanes.forEach(l => l.tiles.forEach(w => { if (w && w.id === id) w.shield = false; })); };
    function move(dt) {
      for (const it of G.items) {
        if (it.gone) continue; const under = it.dive > it.s; it.s += it.v * dt; const B = G.blocks[it.bi]; if (under && it.dive <= it.s) emit({ t: 'rise', k: it.k, bi: it.bi, it: it.id });
        if (it.k === 'drug') {
          const d = DRUG[it.drug], L = G.lanes[B.i * 2 + 1];
          for (let col = 0; col < COLS && !it.gone; col++) {
            const w = L.tiles[col]; if (!w || w.id !== d.hit || it.done[col] || Math.abs(it.s - sOf(col)) > .34) continue; it.done[col] = 1;
            if (w.shield) { it.gone = true; emit({ t: 'block', li: L.i, col, drug: it.drug }); endDrug(d.hit); } else if (w.lock <= 0) { w.lock = K.lock; w.pry = pries; if (w.id === 'nkcc2') G.salt = Math.max(0, G.salt - K.saltHit); emit({ t: 'lock', li: L.i, col, drug: it.drug }); }      // NKCC2 가 막히면 속질이 싱거워진다
          }
          if (!it.gone && it.s >= LEN) { it.gone = true; endDrug(d.hit); emit({ t: 'drugout', bi: B.i, drug: it.drug }); }
          continue;
        }
        if (it.s < LEN) continue;
        const to = route(it.k, B.seg); if (to) { emit({ t: 'pass', k: it.k, from: B.i, bi: to.i, it: it.id }); it.bi = to.i; it.s = it.dive = 0; continue; }
        if (!it.free && B.gate > 0) {      // 구간마다 한 번(가게에서 사면 두 번): 새기 직전에 물꼬가 닫혀 그 물길에 있던 것을 모두 돌려보낸다
          B.gate--; const all = G.items.filter(i => !i.gone && i.bi === B.i && i.k !== 'drug'); all.forEach(i => { i.gone = true; save(i.k, i.n); }); emit({ t: 'gate', bi: B.i, left: B.gate, its: all.map(i => [i.id, i.k]) }); continue;
        }
        it.gone = true; leak(it);
      }
      for (const it of G.vitems) { if (it.gone) continue; it.s += it.v * dt; if (it.s < LEN) continue; const to = route(it.k, G.blocks[it.bi].seg); if (to && it.k === 'pah') { it.bi = to.i; it.s = 0; continue; } it.gone = true; leak(it, true); }
      // 세포 속: 저를 내보낼 수송체 앞으로 간다. 없으면 나가는 쪽 끝에 차곡차곡 쌓인다
      const heap = {}, busy = {};
      for (const it of G.citems) {
        if (it.gone) continue; if (it.hold > 0) { it.hold -= dt; continue; } let goal = null, far = 1e9;
        for (const L of two(it.bi)) for (let col = 0; col < COLS; col++) { const w = L.tiles[col]; if (!w || w.lock > 0 || !legsOf(w.id, L.seg, L.side).some(g => g.from === 'c' && g.k === it.k)) continue; const q = L.i * 10 + col, d = Math.abs(sOf(col) - it.s) + (busy[q] || 0) * .8; if (d < far) { far = d; goal = { s: sOf(col), q }; } }
        if (goal) busy[goal.q] = (busy[goal.q] || 0) + 1; const h = heap[it.bi] || 0; if (!goal) heap[it.bi] = h + 1; it.stuck = !goal;
        const to = goal ? goal.s + it.off * .5 : LEN - HEAD * .5 - Math.floor(h / 2) * .34, d = to - it.s, st = K.cellV * dt; it.s = Math.abs(d) <= st ? to : it.s + Math.sign(d) * st;
      }
      if (G.items.some(i => i.gone)) G.items = G.items.filter(alive); if (G.vitems.some(i => i.gone)) G.vitems = G.vitems.filter(alive); if (G.citems.some(i => i.gone)) G.citems = G.citems.filter(alive);
    }
    G.step = dt => {
      if (over() || G.gift) return; G.t += dt; if (G.belt) deal(dt); else G.pow += K.trickle * dt; if (salting) G.salt = Math.max(0, G.salt - K.saltDown * dt);
      for (const id in G.cards) { const c = G.cards[id]; if (c.cool > 0) c.cool = Math.max(0, c.cool - dt); }
      for (const h in G.horm) { const c = G.horm[h]; if (c.cool > 0) c.cool = Math.max(0, c.cool - dt); }
      while (G.queue.length && G.queue[0].at <= G.t) { spawn(G.queue.shift()); if (!G.queue.length && G.wave < count) { G.next = stage.wait; if (more && G.wave % K.gift === 0) { G.gift = true; emit({ t: 'gift', i: G.wave }); return; } } }
      if (G.next > 0 && G.canCall()) { G.next -= dt; if (G.next <= 0) { if (G.nextAsk() || G.needGuard()) G.next = .001; else G.call(); } }      // 물음이 남아 있으면 답할 때까지 기다린다
      for (const B of G.blocks) block(B, dt);
      move(dt);
      if (G.hp <= 0) { G.hp = 0; G.state = 'lose'; emit({ t: 'lose' }); }
      else if (G.wave === count && !G.queue.length && !G.items.length && !G.vitems.length) { G.state = 'win'; emit({ t: 'win', stars: G.hp >= 90 ? 3 : G.hp >= 60 ? 2 : 1 }); }
    };
    // 끝없이 버티기: 다섯 물결마다 하나 고른다. 고를 때까지 시간이 서 있다
    G.give = id => {
      if (!G.gift) return false; G.gift = false;
      if (id === 'gate') G.blocks.forEach(B => { B.gate++; emit({ t: 'regate', bi: B.i, left: B.gate }); }); else if (id === 'hp') G.hp = Math.min(100, G.hp + 30); else if (id === 'pow') G.pow += 300;
      else if (id === 'grow') G.lanes.forEach(L => L.tiles.forEach((w, col) => { if (w && w.id === 'pump' && w.lv < K.top) { w.lv++; emit({ t: 'grow', li: L.i, col, id: 'pump', lv: w.lv, gift: true }); } }));
      else if (id === 'horm') { G.hormMore += 4; for (const h in G.horm) G.horm[h].cool = 0; } else if (id === 'cool') { G.coolX *= .8; for (const c in G.cards) G.cards[c].full = T[c].re * G.coolX; }
      return true;
    };
    return G;
  }
  return { game, rng, K, TP, HEAD, LEN, SPEED, REACH, sOf, colAt, legsOf, parse };
})();
if (typeof module !== 'undefined') module.exports = CORE;
