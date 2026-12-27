/* 가상 요리사: 사람처럼 걷고 집고 놓는다. 난이도를 재는 데 쓴다.  node test/bots.cjs [판] [번 수]
   skill: 1 = 다음 일을 바로 안다 · .7 = 사이마다 머뭇거리고 가끔 하나 덜 넣는다 · .4 = 많이 머뭇거린다
   host 를 주면 이미 열린 판을 그 판의 frame 으로 민다(ui.cjs 가 진짜 화면에서 쓴다) */
const { DATA, CORE } = require('./src.cjs');
const DT = 1 / 30, SIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function bot(L, skill, seed, spy, host) {
  const G = host ? host.G : CORE.game(L, { seed }), R = CORE.rng(seed * 7 + 3), { wx, wz, W, H } = G, log = {}, me = () => G.chefs[G.me], wait = (1 - skill);
  let miss = 0;
  const cell = ch => [Math.round(ch.x + (W - 1) / 2), Math.round(ch.z + (H - 1) / 2)];
  const tick = i => { if (host) return host.tick(DT, i || { x: 0, z: 0 }); G.step(DT, i || {}); for (const e of G.take()) { log[e.t] = (log[e.t] || 0) + 1; if (e.t === 'oops') { miss++; if (spy) spy(G, e); } } };
  const idle = s => { for (let t = 0; t < s && G.state === 'run'; t += DT) tick(); };
  const mine = s => !L.two || s.type === 'hatch' || (s.x < 0) === (me().x < 0);
  const find = (type, ok) => { const ch = me(); return G.at(type).filter(s => mine(s) && (!ok || ok(s))).sort((a, b) => Math.hypot(a.x - ch.x, a.z - ch.z) - Math.hypot(b.x - ch.x, b.z - ch.z))[0]; };
  // 조리대 앞까지 걷는다. 걸음마다 길을 다시 찾아서 미끄러져도 막히지 않는다
  function go(s) {
    if (!s) return false; const ch = me(), goal = new Map(); for (const [c, r] of s.tiles) for (const [a, b] of SIDE) if (!G.solid(c + a, r + b)) goal.set((c + a) + ',' + (r + b), [c, r]);
    for (let n = 0; n < 400 && G.state === 'run'; n++) {
      if (G.aim(ch) === s && goal.has(cell(ch).join())) break;
      const [c0, r0] = cell(ch), prev = new Map([[c0 + ',' + r0, null]]), q = [[c0, r0]]; let hit = null;
      while (q.length) { const [c, r] = q.shift(); if (goal.has(c + ',' + r)) { hit = [c, r]; break; } for (const [a, b] of SIDE) { const k = (c + a) + ',' + (r + b); if (G.solid(c + a, r + b) || prev.has(k)) continue; prev.set(k, [c, r]); q.push([c + a, r + b]); } }
      if (!hit) return false; const path = []; for (let p = hit; p; p = prev.get(p.join())) path.unshift(p);
      let tx, tz; if (path.length === 1) { const [c, r] = goal.get(path[0].join()); tx = wx(c); tz = wz(r); } else { tx = wx(path[1][0]); tz = wz(path[1][1]); const ax = path[1][0] - c0; if (ax ? Math.abs(ch.z - wz(r0)) > .2 : Math.abs(ch.x - wx(c0)) > .2) { tx = wx(c0); tz = wz(r0); } }
      const dx = tx - ch.x, dz = tz - ch.z, d = Math.hypot(dx, dz) || 1, line = path.length > 4 && [2, 3].every(i => path[i][0] - path[i - 1][0] === path[1][0] - path[0][0] && path[i][1] - path[i - 1][1] === path[1][1] - path[0][1]);
      tick({ x: dx / d, z: dz / d, dash: skill > .9 && line && ch.cool <= 0 && R() < .3 });
    }
    if (G.aim(ch) !== s) return false; if (wait) idle(wait * .5 * (.4 + R())); return true;
  }
  const hit = () => { tick({ a: 1, aHit: 1 }); for (let i = 0; i < 3; i++) tick(); };
  const give = (s, n) => { if (!go(s)) return false; for (let i = 0; i < n && me().hold; i++) { const b = me().hold.n; hit(); if (me().hold && me().hold.n === b) return false; } return true; };
  const take = (s, k, n) => { if (!go(s)) return false; for (let t = 0; t < 60 && G.state === 'run'; t++) { const h = me().hold; if (h && h.n >= n) return h.k === k; const b = h ? h.n : 0; hit(); const g = me().hold; if (g && g.k !== k) return false; if (!g || g.n === b) idle(.3); } return false; };
  const drop = () => { const s = find('shelf', q => !q.put); if (s && go(s)) hit(); return !me().hold; };
  const home = { adp: 'atp', nadp: 'nad' };
  const clear = () => { const h = me().hold; if (!h) return true; const s = home[h.k] && find(home[h.k]); if (s) give(s, 9); return !me().hold || drop(); };
  const slip = n => wait && R() < wait * .1 ? n - 1 : n;
  const work = s => { if (!s || !go(s)) return; const st = s.make.steps[s.step]; tick({ w: 1, wHit: 1 }); if (st.hold) for (let i = 0; i < 90 && s.run && G.state === 'run'; i++) tick({ w: 1 }); };
  const shelf = k => find('shelf', q => q.put && q.put.k === k) || G.at('hatch').find(q => q.put && q.put.k === k && k === 'nadph' && G.me === 1);
  const grab = s => { if (!clear() || !go(s)) return false; hit(); return !!me().hold; };
  // 조리대에 k 를 n 개까지: 든 것 → 선반에 둔 것 → 나오는 곳
  const fill = (s, type, k, n) => { const want = slip(n) - (s.in[k] || 0); if (want <= 0) return true; const h = me().hold; if (!h || h.k !== k) { if (!clear()) return false; const q = shelf(k); if (q) { go(q); hit(); } else { const src = type && find(type); if (!src || !take(src, k, want)) { return false; } } } if (!me().hold || me().hold.k !== k) return false; return give(s, want); };
  const room = i => { if (L.two && G.me !== i) { G.swap(); idle(.12 + wait * .3); } };
  const has = (s, k) => s.out.some(q => q.k === k), can = () => L.two || L.night ? 9 : Math.floor(G.made / 6) - G.sent, need = () => G.tix.length > 0;
  const fixit = () => { if (!G.broken || L.two) return false; const p = G.broken.part; if (!clear()) return true; if (take(find(p), p, 1)) give(find('chain'), 1); return true; };
  // 벼: 캘빈 회로를 손으로
  function rice() {
    const rub = find('rub'), gr = find('grill'), pot = find('pot'), h = me().hold; if (fixit()) return true;
    if (h && h.k === 'g3p') { if (need() && can() > 0) return give(find('serve'), 1); if (!pot.run && !(pot.in.g3p >= 5) && pot.out.length < 1) return give(pot, 5 - (pot.in.g3p || 0)); return drop(); }
    if (pot.in.g3p >= 5 && !pot.run) { if (fill(pot, 'atp', 'atp', 3)) work(pot); return true; }
    const sg = shelf('g3p'); if (sg && ((need() && can() > 0) || (!pot.out.length && !pot.run && !(pot.in.g3p >= 5)))) return grab(sg);
    if (gr.out.length) return grab(gr);
    if (gr.back.length && !gr.run) { grab(gr); return clear(); }
    if (gr.keep.length && !gr.run) { if (fill(gr, 'nad', 'nadph', 6)) work(gr); return true; }
    if (gr.in.pga >= 6 && !gr.run) { if (fill(gr, 'atp', 'atp', 6)) work(gr); return true; }
    if (rub.out.length && !gr.run && !gr.keep.length) { grab(rub); return give(gr, 6); }
    if (pot.back.length && !pot.out.length && !pot.run) { grab(pot); return clear(); }
    if (rub.run) { work(rub); return true; }
    if (!rub.out.length) { const rb = pot.out.length ? pot : shelf('rubp'); if ((rub.in.rubp || 0) < 3) { if (rb) { grab(rb); return give(rub, 3); } } else if ((rub.in.co2 || 0) < 3) { if (shelf('co2') || G.air) return fill(rub, 'air', 'co2', 3); } else { work(rub); return true; } }
    if (!G.auto && G.air && !shelf('co2') && L.air) { if (clear() && take(find('air'), 'co2', 3)) return drop(); }
    return false;
  }
  // 한 솥으로 도는 캘빈 회로(옥수수 · 선인장)
  function oven() {
    const o = find('calvin'), d = find('split'), h = me().hold; if (h && h.k === 'g3p') { if (need()) return give(find('serve'), 1); return drop(); }
    if (has(o, 'g3p')) return grab(o); if (need() && shelf('g3p')) return grab(shelf('g3p'));
    if (o.back.length && !o.run) { const nad = o.back[0].k === 'nadp' && !find('nad'); grab(o); if (nad) { const f = G.at('hatch').find(q => !q.put); if (f && go(f)) hit(); else drop(); return true; } return clear(); }
    if (!o.run && !o.out.length) { if ((o.in.co2 || 0) < 3) { const c = d.out.findIndex(q => q.k === 'co2'); if (h && h.k === 'co2') return give(o, 3); if (c >= 0) { grab(d); if (me().hold && me().hold.k === 'co2') return give(o, 3); return true; } if (shelf('co2')) { grab(shelf('co2')); return give(o, 3); } }
      if ((o.in.atp || 0) < 9 && (o.in.co2 >= 3 || L.two)) return fill(o, 'atp', 'atp', 9); if ((o.in.nadph || 0) < 6 && (find('nad') ? o.in.co2 >= 3 : shelf('nadph'))) return fill(o, 'nad', 'nadph', 6);
      if (o.in.co2 >= 3 && o.in.atp >= 8 && o.in.nadph >= 5) { work(o); return true; } }
    return false;
  }
  function corn() {
    const L0 = G.chefs[0], R1 = G.chefs[1], hat = G.at('hatch'), on = k => hat.find(s => s.put && s.put.k === k), free = () => hat.find(s => !s.put), d = G.at('split')[0], e = G.at('pepc')[0], k = G.at('ppdk')[0], o = G.at('calvin')[0];
    room(1); let h = R1.hold;
    if (h && h.k === 'pyr') { const f = free(); if (f) { go(f); hit(); return true; } return drop(); }
    if (h && h.k === 'mal') { give(d, 3); if (d.in.mal === 3) work(d); return true; }
    if (oven()) return true;
    if (d.out.length && d.out[0].k === 'pyr') return grab(d);
    if (on('mal') && !d.run && !d.in.mal && !d.out.length) return grab(on('mal'));
    room(0); h = L0.hold;
    if (h && h.k === 'nadp') return give(find('nad'), 9); if (h && h.k === 'mal') { const f = free(); if (f) { go(f); hit(); return true; } return drop(); }
    if (on('nadp')) { grab(on('nadp')); return clear(); }
    if (h && h.k === 'pyr') { if (!k.run && !k.out.length) return give(k, 3); return drop(); }
    if (e.out.length && free()) return grab(e); if (e.run) { work(e); return true; }
    if (!(o.in.nadph >= 6) && !on('nadph') && !o.run && free()) { if (!clear()) return true; if (take(find('nad'), 'nadph', 6 - (o.in.nadph || 0))) { const f = free(); if (f) { go(f); hit(); } } return true; }
    if (k.in.pyr >= 3 && !k.run) { if (fill(k, 'atp', 'atp', 3)) work(k); return true; }
    if (k.out.length && !e.in.pep && !e.out.length) { grab(k); return give(e, 3); }
    if (k.back.length && !k.out.length && !k.run) { grab(k); return clear(); }
    if (e.in.pep >= 3 && !e.out.length) { if (fill(e, 'air', 'co2', 3)) work(e); return true; }
    if (on('pyr') && !k.in.pyr && !k.out.length && !k.run) { grab(on('pyr')); return give(k, 3); }
    return false;
  }
  function cactus() {
    const e = find('pepc'), v = find('vac'), d = find('split'), h = me().hold;
    if (h && h.k === 'pyr') return give(find('starch'), 3) || drop();
    if (h && h.k === 'mal') { if (!G.night && !d.run && !d.out.length && !d.in.mal) { give(d, 3); if (d.in.mal === 3) work(d); return true; } if (v.stock <= v.cap - 3) return give(v, 3); return drop(); }
    if (e.out.length) return grab(e); if (e.run) { work(e); return true; }
    if (G.night && v.stock <= v.cap - 3) { if ((e.in.pep || 0) < 3) return fill(e, 'starch', 'pep', 3); if (fill(e, 'air', 'co2', 3)) work(e); return true; }
    if (oven()) return true;
    if (d.out.length && d.out[0].k === 'pyr') return grab(d);
    if (!G.night && v.stock >= 3 && !d.run && !d.in.mal && !d.out.length) return grab(v);
    return false;
  }
  const one = L.two ? corn : L.night ? cactus : rice;
  for (let n = 0; G.state === 'run' && n < 3000; n++) { const t = G.t; if (wait) idle(wait * 1.1 * R()); if (!one()) idle(.25); if (G.t === t) idle(.2); }
  return { score: G.score, stars: G.stars(), done: G.done, late: G.late, made: G.made / 6, miss, log, G };
}
module.exports = { bot };
if (require.main === module) {
  const only = +process.argv[2] || 0, N = +process.argv[3] || 6;
  for (const L of DATA.LEVELS) { if (only && L.id !== only) continue; for (const k of [1, .7, .4]) { const rs = []; for (let i = 1; i <= N; i++) rs.push(bot(L, k, i)); const a = f => rs.map(f).sort((x, y) => x - y), av = f => (rs.reduce((s, r) => s + f(r), 0) / N).toFixed(1); console.log(`${L.id} ${L.n}  실력 ${k}  점수 ${a(r => r.score).join(' ')}  별 ${av(r => r.stars)}  낸 주문 ${av(r => r.done)} 늦음 ${av(r => r.late)} 바퀴 ${av(r => r.made)} 틀림 ${av(r => r.miss)}`); } }
}
