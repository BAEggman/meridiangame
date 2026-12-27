/* 콩팥 수비대 — 규칙. 그림도 소리도 모른다. 화면은 G.ev 에 쌓이는 일을 보고 움직인다.
   짐은 물길을 따라 떠내려온다 → 앞자리(관강막) 수송체가 제 짝이 모였을 때만 건져 세포에 쌓는다 → 뒷자리(기저외측막) 수송체가 핏줄로 보내면 코인.
   끝까지 흘러가면 체액이 준다. */
const CORE = (() => {
  'use strict';
  const D = typeof DATA !== 'undefined' ? DATA : require('./data.js');
  const { T, SEG, ITEM, HORM, DRUG, P } = D;
  const CAP = { na: 6, glu: 4, cl: 8, k: 5, h2o: 6 }, HALF = 1.75, SPEED = 1.5, LV = [1, 1.55, 2.4], RANGE = [1, 1.12, 1.25];
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  // 꺾인 점들을 둥글게 이어 0.1 간격의 길로. at(s) 는 그 거리의 자리와 나아가는 쪽
  function track(pts, r = 2) {
    const raw = [];
    pts.forEach((p, i) => {
      const a = pts[i - 1], b = pts[i + 1]; if (!a || !b) return raw.push(p);
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), d = Math.min(r, la / 2, lb / 2), A = [p[0] + (a[0] - p[0]) / la * d, p[1] + (a[1] - p[1]) / la * d], B = [p[0] + (b[0] - p[0]) / lb * d, p[1] + (b[1] - p[1]) / lb * d];
      for (let k = 0; k <= 12; k++) { const t = k / 12, u = 1 - t, w = .4477; const c1 = [A[0] + (p[0] - A[0]) * (1 - w), A[1] + (p[1] - A[1]) * (1 - w)], c2 = [B[0] + (p[0] - B[0]) * (1 - w), B[1] + (p[1] - B[1]) * (1 - w)]; raw.push([0, 1].map(j => u * u * u * A[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * B[j])); }
    });
    const out = []; let s = 0, left = 0;
    for (let i = 0; i < raw.length - 1; i++) { const a = raw[i], b = raw[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue; const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; let q = left; while (q <= L) { out.push({ x: a[0] + tx * q, z: a[1] + tz * q, tx, tz }); q += .1; } left = q - L; s += L; }
    const n = out.length;
    return { len: (n - 1) * .1, pts: out, at(d) { const f = Math.max(0, Math.min(n - 1.001, d * 10)), i = f | 0, k = f - i, a = out[i], b = out[i + 1]; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, tx: a.tx + (b.tx - a.tx) * k, tz: a.tz + (b.tz - a.tz) * k }; }, near(x, z) { let bi = 0, bd = 1e9; out.forEach((p, i) => { const e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < bd) { bd = e; bi = i; } }); return bi * .1; } };
  }

  // 판 7 처럼 고를 것이 많은 판에서는 그 자리에 맞는 것과 헷갈리는 것을 여덟으로 추린다(자리마다 늘 같은 차례)
  const LIKE = { f: ['sglt2', 'sglt1', 'nhe3', 'aqp1', 'nkcc2', 'ncc', 'enac', 'romk', 'aqp2', 'hatp', 'ae', 'napi'], b: ['pump', 'glut', 'clc', 'aqp34', 'ae', 'hatp', 'nkcc2', 'sglt2'] };
  function bagOf(stage, seg, side) {
    if (stage.bag) return stage.bag;
    const all = LIKE[side], ok = all.filter(id => D.fits(id, seg, side)), no = all.filter(id => !D.fits(id, seg, side)); let k = Object.keys(SEG).indexOf(seg);
    while (ok.length < 8 && no.length) ok.push(no.splice((k++ * 3) % no.length, 1)[0]);
    return all.filter(id => ok.slice(0, 8).includes(id));
  }

  function game(stage, o = {}) {
    const R = rng(o.seed === undefined ? 7 : o.seed), path = track(stage.path, 2.4), vein = track(stage.vein, 2);
    const G = { stage, path, vein, t: 0, gold: stage.gold, hp: 100, wave: 0, state: 'ready', items: [], vitems: [], cells: [], ev: [], grad: stage.salt ? .08 : 1, horm: {}, next: 0, spawn: [], kills: 0, leaks: {}, saved: {}, wrong: [], right: 0, tried: 0, guard: null, combo: 0, nid: 1 };
    G.cells = stage.cells.map((c, i) => ({ i, seg: c[0], x: c[1], z: c[2], dir: c[3], s: path.near(c[1], c[2] + c[3] * 2), vs: vein.near(c[1], c[2] - c[3] * 1.7), stock: { na: 0, glu: 0, cl: 0, k: 0, h2o: 0 }, osm: 0, neg: 0, buff: {}, why: null, f: Array(c[4]).fill(null), b: Array(c[5]).fill(null) }));
    (stage.horm || []).forEach(h => { G.horm[h] = { cool: 0 }; });
    const say = (t, d) => { G.ev.push(Object.assign({ t }, d)); };
    G.must = k => ITEM[k].hurt > 0 && !(stage.free || []).includes(k);      // 놓치면 안 되는 짐인가
    G.take = () => { const e = G.ev; G.ev = []; return e; };
    const sock = (ci, side, si) => G.cells[ci][side][si];

    // ---------- 하는 일 ----------
    G.bag = (ci, side) => bagOf(stage, G.cells[ci].seg, side);
    G.place = (ci, side, si, id) => {
      const c = G.cells[ci], t = T[id]; if (!c || c[side][si] || G.gold < t.cost) return { ok: false, why: 'gold' };
      G.tried++;
      if (!D.fits(id, c.seg, side)) { const back = Math.floor(t.cost * .6); G.gold -= t.cost - back; G.wrong.push({ id, seg: c.seg, side }); say('bounce', { ci, side, si, id, lost: t.cost - back }); return { ok: false, why: 'home', lost: t.cost - back }; }
      G.gold -= t.cost; G.right++; c[side][si] = { id, lv: 0, cd: .25, spent: t.cost, lock: 0, shield: 0, n: 0 }; say('place', { ci, side, si, id }); return { ok: true };
    };
    G.upCost = w => w.lv >= 2 ? 0 : Math.round(T[w.id].cost * [.8, 1.3][w.lv] / 5) * 5;
    G.upgrade = (ci, side, si) => { const w = sock(ci, side, si); if (!w || w.lv >= 2) return false; const c = G.upCost(w); if (G.gold < c) return false; G.gold -= c; w.spent += c; w.lv++; say('up', { ci, side, si, lv: w.lv }); return true; };
    G.sellFor = w => Math.floor(w.spent * .6);
    G.sell = (ci, side, si) => { const w = sock(ci, side, si); if (!w) return false; G.gold += G.sellFor(w); G.cells[ci][side][si] = null; say('sell', { ci, side, si, id: w.id }); return true; };
    // 다음 물결. 일찍 부르면 남은 초만큼 코인
    G.last = () => G.wave >= stage.waves.length;
    G.canCall = () => (G.state === 'ready' || G.state === 'run') && !G.last() && !G.spawn.length;
    G.call = () => {
      if (!G.canCall()) return false; const early = G.wave && G.next > 0 ? Math.floor(G.next) : 0; if (early) { G.gold += early; say('early', { gold: early }); }
      const w = stage.waves[G.wave++]; G.state = 'run'; G.next = 0; G.waveT = 0;
      w.forEach(([what, n, gap, from]) => { for (let i = 0; i < n; i++) G.spawn.push({ at: G.t + from + i * gap, what }); }); G.spawn.sort((a, b) => a.at - b.at); G.cleared = false;
      G.cells.forEach(c => ['f', 'b'].forEach(s => c[s].forEach(x => { if (x) x.shield = 0; }))); if (G.guard) { G.cells.forEach(c => ['f', 'b'].forEach(s => c[s].forEach(x => { if (x && x.id === G.guard) x.shield = 1; }))); say('guard', { id: G.guard }); }
      say('wave', { i: G.wave, drug: drugIn(w) }); return true;
    };
    const drugIn = w => w ? w.filter(g => g[0].startsWith('drug:')).map(g => g[0].slice(5)) : [];
    G.nextDrugs = () => drugIn(stage.waves[G.wave]);
    G.setGuard = id => { G.guard = id; };
    // 다음 물결에 무엇이 몇 개 오나
    G.peek = i => { const w = stage.waves[i === undefined ? G.wave : i], n = {}; if (!w) return n; w.forEach(([what, c]) => { const v = what.startsWith('v:'), k = what.startsWith('drug:') ? [what] : v ? [what] : P[what]; k.forEach(q => { n[q] = (n[q] || 0) + c; }); }); return n; };
    G.cast = (h, ci) => {
      const H = HORM[h], x = G.horm[h]; if (!x || x.cool > 0) return { ok: false }; const c = G.cells[ci], hit = H.hit.includes(c.seg);
      x.cool = hit ? H.cool : H.cool / 2; if (hit) G.cells.forEach(k => { if (H.hit.includes(k.seg)) k.buff[h] = H.dur; }); else G.wrong.push({ horm: h, seg: c.seg });
      say('cast', { h, ci, hit }); return { ok: true, hit };
    };
    // 자물쇠는 두드려 푼다
    G.pry = (ci, side, si) => { const w = sock(ci, side, si); if (!w || !w.lock) return false; w.lock--; say('pry', { ci, side, si, left: w.lock }); return true; };

    // ---------- 흐름 ----------
    const bless = (c, k) => { const v = ITEM[k].gold; G.gold += v; G.saved[k] = (G.saved[k] || 0) + 1; return v; };
    const float = (k, s, x = {}) => { const it = Object.assign({ id: G.nid++, k, s, off: (R() - .5) * .86, v: SPEED * (.94 + R() * .12), bob: R() * 6.28 }, x); G.items.push(it); return it; };
    const spawn = what => {
      if (what.startsWith('v:')) { const it = { id: G.nid++, k: what.slice(2), s: 0, off: (R() - .5) * .5, v: SPEED * .8, bob: R() * 6.28 }; G.vitems.push(it); return say('vspawn', { id: it.id }); }
      if (what.startsWith('drug:')) { const it = float('drug', 0, { drug: what.slice(5), off: 0, v: SPEED * .8, seen: {} }); return say('drug', { id: it.id, drug: it.drug }); }
      P[what].forEach((k, i) => { const it = float(k, 0); it.s = -.45 * i - R() * .25; say('spawn', { id: it.id }); });
    };
    const near = (list, k, s, h) => { const a = list.filter(i => i.k === k && !i.gone && Math.abs(i.s - s) <= h); a.sort((p, q) => q.s - p.s); return a; };
    const speed = (c, w) => { const t = T[w.id]; let v = LV[w.lv]; if (c.buff.ang > 0 && (t.take && t.take.na || w.id === 'pump')) v *= 1.7; if (c.buff.ald > 0 && ['enac', 'pump', 'romk'].includes(w.id)) v *= 1.9; return v; };
    const room = (c, take) => { for (const k in take) if (k in CAP && c.stock[k] + take[k] > CAP[k]) return k; return null; };

    // 앞자리(관강막) 하나가 한 번 일할 수 있으면 한다. 못 하면 까닭을 남긴다
    function front(c, w, si) {
      const h = HALF * RANGE[w.lv], id = w.id, out = (ids, more) => { w.n++; say('grab', Object.assign({ ci: c.i, side: 'f', si, id, ids }, more)); };
      const pull = list => { list.forEach(i => { i.gone = 1; }); return list.map(i => ({ id: i.id, k: i.k })); };
      if (id === 'romk') {
        if (c.stock.k < 1) return false; if (c.seg === 'pc' && c.neg < 1) { c.why = 'neg'; return false; }
        c.stock.k--; if (c.seg === 'pc') { c.neg--; const g = bless(c, 'k'); say('dump', { ci: c.i, si, id, k: 'k', gold: g, it: float('k', c.s, { free: 1 }).id }); }
        else { const back = float('k', c.s - h * .85, { ring: 1 }); say('dump', { ci: c.i, si, id, k: 'k', it: back.id }); const ca = near(G.items, 'ca', c.s, h * 1.3)[0]; if (ca && c.seg === 'tal') { ca.gone = 1; say('side', { ci: c.i, ids: [{ id: ca.id, k: 'ca' }], gold: bless(c, 'ca') }); } }
        w.n++; return true;
      }
      if (id === 'hatp' || id === 'hkatp') return acid(c, w, si, 'h', 'ae', 'b');
      if (id === 'ae') return acid(c, w, si, 'hco3', 'hatp', 'b');
      if (id === 'aqp1') {
        const it = near(G.items, 'h2o', c.s, h)[0]; if (!it) return false;
        if (c.seg === 'dl') { if (G.grad < .1) { c.why = 'salt'; return false; } } else if (c.osm < 1) { c.why = 'osm'; return false; } else c.osm--;
        out(pull([it]), { thru: 1, gold: bless(c, 'h2o') }); return true;
      }
      if (id === 'aqp2' && !(c.buff.adh > 0)) { if (near(G.items, 'h2o', c.s, h).length) c.why = 'adh'; return false; }
      const take = T[id].take, got = [];
      if (id === 'nhe3') {
        const na = near(G.items, 'na', c.s, h), bi = near(G.items, 'hco3', c.s, h); if (!na.length || !bi.length) return false;      // 되찾을 HCO₃⁻ 이 있을 때만 돈다(다른 수송체가 쓸 Na⁺ 을 남긴다)
        if (room(c, take)) { c.why = 'na'; return false; }
        c.stock.na++; c.osm = Math.min(8, c.osm + 2); out(pull([na[0]]));
        bi[0].gone = 1; say('fizz', { ci: c.i, si, ids: [{ id: bi[0].id, k: 'hco3' }], gold: bless(c, 'hco3') }); return true;
      }
      for (const k in take) { const a = near(G.items, k, c.s, h); if (a.length < take[k]) { if (id === 'nkcc2' && k === 'k' && near(G.items, 'na', c.s, h).length && near(G.items, 'cl', c.s, h).length > 1) c.why = 'k'; return false; } got.push(...a.slice(0, take[k])); }
      const full = room(c, take); if (full) { c.why = full; return false; }
      for (const k in take) if (k in CAP) c.stock[k] += take[k]; c.osm = Math.min(8, c.osm + got.length);
      let gold = 0; if (take.pi) gold += bless(c, 'pi'); if (take.cl && c.seg === 'dct') { c.stock.cl -= take.cl; gold += bless(c, 'cl'); }
      if (id === 'enac') c.neg = Math.min(5, c.neg + 1);
      out(pull(got), { gold }); return true;
    }
    // 사이세포: 앞 · 뒤 둘 다 있어야 돈다. α 는 H⁺ 을 오줌으로, HCO₃⁻ 을 핏줄로 · β 는 거꾸로
    function acid(c, w, si, kind, mate, side) {
      const bad = c.seg === 'ia' ? 'h' : 'hco3', it = near(G.vitems, bad, c.vs, HALF * RANGE[w.lv] * 1.25)[0]; if (!it) return false;
      const m = c[side].find(x => x && x.id === mate && !x.lock && x.cd <= 0); if (!m) { if (!c[side].some(x => x && x.id === mate)) c.why = c.seg === 'ia' ? 'ae' : 'hb'; return false; }
      m.cd = T[m.id].cyc / LV[m.lv]; m.n++; w.n++; it.gone = 1; const g = bless(c, bad);
      say('acid', { ci: c.i, si, bi: c[side].indexOf(m), seg: c.seg, ids: [{ id: it.id, k: bad }], gold: g, it: float(kind, c.s, { free: 1 }).id }); return true;
    }
    function back(c, w, si) {
      const id = w.id, t = T[id]; if (id === 'ae' || id === 'hatp') return false;
      const give = t.give; if (!give) return false; for (const k in give) if (c.stock[k] < give[k]) return false;
      if (id === 'pump' && c.seg === 'pc' && c.stock.na < 5 && !near(G.vitems, 'k', c.vs, HALF * 1.6).length) return false;      // 핏줄에 K⁺ 이 올 때를 위해 Na⁺ 을 조금 남겨 둔다
      let gold = 0; const ks = []; for (const k in give) { c.stock[k] -= give[k]; for (let i = 0; i < give[k]; i++) { gold += bless(c, k); ks.push(k); } }
      if (c.seg === 'tal' && stage.salt) G.grad = Math.min(1, G.grad + ks.length * .02);
      let kin = []; if (id === 'pump' && c.seg === 'pc') { const v = near(G.vitems, 'k', c.vs, HALF * RANGE[w.lv] * 1.3).slice(0, Math.min(2, CAP.k - c.stock.k)); v.forEach(i => { i.gone = 1; c.stock.k++; }); kin = v.map(i => i.id); }
      w.n++; say('out', { ci: c.i, side: 'b', si, id, ks, gold, kin }); return true;
    }
    const hurt = (k, n, v) => { G.hp = Math.max(0, G.hp - n); G.leaks[k] = (G.leaks[k] || 0) + 1; say('leak', { k, n, v }); if (G.hp <= 0 && G.state !== 'lose') { G.state = 'lose'; say('lose', {}); } };

    G.step = dt => {
      if (G.state === 'win' || G.state === 'lose') return; G.t += dt;
      for (const h in G.horm) if (G.horm[h].cool > 0) G.horm[h].cool = Math.max(0, G.horm[h].cool - dt);
      if (G.state === 'run') {
        while (G.spawn.length && G.spawn[0].at <= G.t) spawn(G.spawn.shift().what);
        if (!G.spawn.length && !G.last() && !G.next && stage.wait) { G.next = stage.wait; say('soon', { s: stage.wait }); }
        else if (G.next > 0) { G.next -= dt; if (G.next <= 0) { G.next = 0; G.call(); } }
      }
      if (stage.salt) G.grad = Math.max(.04, G.grad - dt * .006 * (.2 + G.grad));
      for (const i of G.items) {
        if (i.gone) continue; i.s += i.v * dt;
        if (i.k === 'drug') G.cells.forEach(c => { if (i.seen[c.i] || i.s < c.s - .4) return; i.seen[c.i] = 1; ['f', 'b'].forEach(sd => c[sd].forEach((w, si) => { if (!w || w.id !== DRUG[i.drug].hit) return; if (w.shield) { w.shield = 0; G.gold += 15; say('block', { ci: c.i, side: sd, si, id: i.id, drug: i.drug, gold: 15 }); } else { w.lock = 5; w.lockT = 16; say('lock', { ci: c.i, side: sd, si, id: i.id, drug: i.drug }); } })); });
        if (i.s >= path.len) { i.gone = 1; if (G.must(i.k) && !i.free) hurt(i.k, ITEM[i.k].hurt); else say('exit', { k: i.k, drug: i.drug }); }
      }
      for (const i of G.vitems) { if (i.gone) continue; i.s += i.v * dt; if (i.s >= vein.len) { i.gone = 1; hurt(i.k, 4, 1); } }
      for (const c of G.cells) {
        c.why = null; for (const h in c.buff) if (c.buff[h] > 0) c.buff[h] -= dt;
        if (c.buff.pth > 0 && c.seg === 'dct') { c.caT = (c.caT || 0) - dt; if (c.caT <= 0) { const ca = near(G.items, 'ca', c.s, HALF * 1.2)[0]; if (ca) { ca.gone = 1; c.caT = .5; say('side', { ci: c.i, ids: [{ id: ca.id, k: 'ca' }], gold: bless(c, 'ca'), pth: 1 }); } } }
        ['f', 'b'].forEach(sd => c[sd].forEach((w, si) => {
          if (!w) return; if (w.lock) { w.lockT -= dt; if (w.lockT <= 0) w.lock = 0; if (w.lock) { c.why = c.why || 'lock'; return; } say('free', { ci: c.i, side: sd, si }); }
          const v = speed(c, w); if (w.cd > 0) { w.cd -= dt * v * (w.id === 'aqp1' && c.seg === 'dl' ? .25 + G.grad * 1.1 : 1); if (w.cd > 0) return; }
          if ((sd === 'f' ? front : back)(c, w, si)) w.cd = T[w.id].cyc; else w.cd = 0;
        }));
        // 뒷문이 없어 쌓이기만 하는 것
        if (!c.why) for (const k of ['na', 'glu', 'cl', 'h2o', 'k']) if (c.stock[k] >= CAP[k]) { c.why = k; break; }
      }
      if (G.items.some(i => i.gone)) G.items = G.items.filter(i => !i.gone); if (G.vitems.some(i => i.gone)) G.vitems = G.vitems.filter(i => !i.gone);
      if (G.state === 'run' && !G.spawn.length) {
        const busy = G.vitems.length || G.items.some(i => G.must(i.k) && !i.free);
        if (!busy && !G.cleared) { G.cleared = true; const b = 45 + G.wave * 15; G.gold += b; say('clear', { i: G.wave, gold: b }); if (G.last()) { G.state = 'win'; say('win', { stars: G.stars() }); } }
      }
    };
    G.stars = () => G.hp >= 90 ? 3 : G.hp >= 60 ? 2 : G.hp > 0 ? 1 : 0;
    return G;
  }

  return { game, track, bagOf, CAP, HALF, SPEED, LV, RANGE, rng };
})();
if (typeof module !== 'undefined') module.exports = CORE;
