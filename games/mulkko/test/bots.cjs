// 가상 놀이꾼. 난이도를 잰다: node test/bots.cjs [판 11 ~ 66 · 99 끝없이 · 장 1 ~ 6 · all] [번 수] [가게 단계]. 검사(core.test.cjs · ui.cjs · pad.cjs)에서도 쓴다.
//   다음 물결에 올 것을 보고, 길이 없는 흐름부터 카드를 세우고, 모자라면 더 세우거나 키운다. 물음에 답하고, 호르몬을 쓰고, 잠긴 것을 두드려 푼다.
//   skill 만큼만 한 번에 맞힌다. 틀리면 다른 줄에 놓았다가 다시 놓는다.
const fs = require('fs'), path = require('path'), rd = p => fs.readFileSync(path.resolve(__dirname, p), 'utf8');
const { DATA, CORE } = new Function(['data', 'core'].map(f => rd(`../src/${f}.js`)).join('\n') + '\nreturn { DATA, CORE };')();
const { STAGES } = DATA;
const WHO = { 잘함: { skill: 1, tick: .45, pry: .7 }, 보통: { skill: .8, tick: .95, pry: .35 }, 서툼: { skill: .55, tick: 1.6, pry: .14 } };

// 손 하나. 규칙(G)에 붙어 tick(초) 마다 할 일을 하나 한다. 화면 검사에서도 이 함수를 글로 옮겨 쓰므로 밖의 것은 모두 인자로 받는다
//   o: skill · tick · pry 잠긴 것을 한 번 두드릴 확률 · idle 아무것도 안 한다 · only 이 카드들만 쓴다 · side 펌프 말고는 이 막의 줄에만 세운다 · grow 키우지 않으려면 false · act 세우는 일을 대신 할 함수(화면 검사: 단추를 누른다)
function bot(G, o, DATA, CORE) {
  const { T, HORM, DRUG, COLS, fits, movers } = DATA, R = CORE.rng((o.seed || 1) * 977 + 5), skill = o.skill === undefined ? 1 : o.skill, every = o.tick || .45, missed = {}, me = { log: [], wait: 0, built: 0, grown: 0 }, log = me.log, SEC = 16;
  const put = (li, col, id) => (o.side && id !== 'pump' && G.lanes[li].side !== o.side ? 'no' : o.act ? o.act(li, col, id) : G.place(li, col, id)), bag = () => (G.belt ? [...new Set(G.belt.map(c => c.id))] : G.stage.bag.filter(id => !o.only || o.only.includes(id)));
  const lane = (bi, side) => G.lanes[bi * 2 + (side === 'f' ? 1 : 0)], lv = (bi, id, side) => { let n = 0; for (const s of side || 'bf') for (const w of lane(bi, s).tiles) if (w && w.id === id) n += w.lv; return n; };
  const count = (list, bi, k) => { let n = 0; for (const i of list) if (!i.gone && i.bi === bi && i.k === k && i.s < CORE.LEN * .75) n += i.n; return n; };
  // 지금과 다음 물결에 올 것 → 구간마다 카드마다 있어야 할 단계의 합
  let seenWave = -1, peek = [], was = [];
  const need = () => {
    if (seenWave !== G.wave) { was = peek; peek = G.peek(); seenWave = G.wave; } const amt = {}, out = {}, all = G.belt ? G.stage.bag : bag();
    for (const [ls, soon] of [[was, 1], [peek, 0]]) ls.forEach(p => { const k = p.bi + (p.v ? 'v' : 'l') + p.k; if (!amt[k] || p.n > amt[k].n) amt[k] = { bi: p.bi, v: p.v, k: p.k, n: p.n, soon: soon || (amt[k] && amt[k].soon) || 0 }; });
    const add = (bi, id, side, rate, soon) => { const e = out[bi + id + side] || (out[bi + id + side] = { bi, id, side, rate: 0, soon: 0 }); e.rate += rate; e.soon = Math.max(e.soon, soon); };
    for (const a of Object.values(amt)) {
      const seg = G.blocks[a.bi].seg, rate = a.n / SEC; if (seg === 'dct' && a.k === 'ca') continue; const m = movers(seg, a.v ? 'v' : 'l', a.k, all)[0]; if (!m) continue;
      if (T[m.id].na || m.id === 'romk') add(a.bi, 'pump', 'b', .1, a.soon + 2); add(a.bi, m.id, m.side, rate * T[m.id].cyc / (m.leg.many || 1), a.soon + 1);
      const born = {}; (m.leg.cell || []).forEach(k => { born[k] = (born[k] || 0) + 1; }); for (const k in born) { const x = movers(seg, 'c', k, all)[0]; if (x) add(a.bi, x.id, x.side, rate * born[k] * T[x.id].cyc / (x.leg.many || 1), a.soon + 1); }
      if (seg === 'tal' && a.k === 'ca') add(a.bi, 'nkcc2', 'f', .2, a.soon);
    }
    return Object.values(out);
  };
  // 놓을 칸: 관강막 줄은 들어오는 쪽부터(숨은 것이 있으면 가운데부터), 기저외측막 줄은 가운데부터, 펌프는 맨 끝부터. 큰 배가 올 구간은 키우기 전에 셋을 벌려 세운다
  const F = [0, 2, 4, 1, 3, 5, 6, 7], D = [4, 3, 5, 2, 6, 0, 1, 7], B = [3, 1, 5, 2, 4, 0, 6, 7], P = [6, 4, 7, 2, 5, 3, 1, 0], ships = bi => (G.stage.ship || '').includes(G.blocks[bi].seg + ':'), hides = bi => G.peek().length && (G.stage.dive || '').includes(G.blocks[bi].seg + ':');
  function build() {
    const can = bag(), ls = need().map(e => { const have = lv(e.bi, e.id, e.side), full = e.rate * 1.35; return Object.assign(e, { have, gap: have ? (full - have) / Math.max(.4, full) : 9 + e.soon }); });
    const pumps = G.lanes.reduce((n, L) => n + L.tiles.reduce((m, w) => m + (w && w.id === 'pump' ? w.lv : 0), 0), 0), aim = G.blocks.length + 1 + G.wave;
    G.blocks.forEach(b => { const k = b.why.startsWith('full:') && b.why.slice(5), x = k && movers(b.seg, 'c', k, can)[0]; if (x) ls.push({ bi: b.i, id: x.id, side: x.side, gap: .6 }); });      // 「세포에 가득」이라는 말풍선을 보면 내보낼 것을 늘린다
    ls.sort((a, b) => b.gap - a.gap);
    if (!G.belt && can.includes('pump') && !(ls[0] && ls[0].gap >= 9) && pumps < Math.min(aim, 11)) { const bis = G.blocks.filter(b => T.pump.home[b.seg]).map(b => b.i).sort((a, b) => lv(a, 'pump') - lv(b, 'pump')); if (bis.length) ls.unshift({ bi: bis[0], id: 'pump', side: 'b', have: lv(bis[0], 'pump'), gap: 1 }); }
    if (G.belt) { for (const e of ls) if (e.gap > 0 && can.includes(e.id) && set(e)) return true; const id = can[0]; if (!id) return false; const home = G.lanes.filter(L => fits(id, L.seg, L.side)); if (G.belt.length >= 6 && home.length) { const L = home[Math.floor(R() * home.length)]; return set({ bi: L.bi, id, side: L.side, have: 1 }); } return false; }
    let e = ls.find(x => x.gap > 0 && can.includes(x.id)); if (!e && G.pow > 200) e = ls.filter(x => can.includes(x.id)).sort((a, b) => b.gap - a.gap)[0]; if (!e) return false;      // 할 일이 없는데 기울기가 남으면 가장 빠듯한 것을 더 키운다
    if (!G.can(e.id)) { const f = ls.find(x => x.gap > .3 && x.id !== e.id && can.includes(x.id) && G.can(x.id) && e.gap < 9); return f ? set(f) : false; } return set(e);
  }
  function set(e) {
    const L = lane(e.bi, e.side), same = L.tiles.map((w, c) => [w, c]).filter(([w]) => w && w.id === e.id && w.lv < CORE.K.top && w.lock <= 0).sort((a, b) => a[0].lv - b[0].lv)[0], order = e.id === 'pump' ? P : e.side === 'b' ? B : hides(e.bi) ? D : F, free = order.find(c => !L.tiles[c]);
    const copies = L.tiles.filter(w => w && w.id === e.id).length; if (o.grow !== false && same && (free === undefined || copies >= (ships(e.bi) ? 3 : 2) || (e.id === 'pump' && copies >= 1))) { if (put(L.i, same[1], e.id) === 'grow') { me.grown++; return true; } }
    if (free === undefined) return false;
    if (R() >= skill && !missed[e.id + e.bi]) { missed[e.id + e.bi] = 1; const wrong = []; G.lanes.forEach(l => { if (!fits(e.id, l.seg, l.side)) for (let c = 0; c < COLS; c++) if (!l.tiles[c]) wrong.push([l.i, c]); }); if (wrong.length) { const [x, y] = wrong[Math.floor(R() * wrong.length)]; put(x, y, e.id); log.push('place:' + e.id); return true; } }      // 틀린 줄(구간이나 막)에 먼저 놓아 본다
    if (put(L.i, free, e.id) === 'ok') { me.built++; return true; } return false;
  }
  const hand = () => {
    if (G.gift) { G.give(o.gift || ['grow', 'pow', 'gate', 'hp'][Math.floor(R() * 4)]); return; }
    // 물음 · 방패
    const a = G.nextAsk(); if (a && (G.wave === 0 || G.next > 0)) { const ok = R() < skill; G.answer(ok ? a.a : a.opts.find(x => x !== a.a)); if (!ok) log.push('ask:' + a.key); }
    if (G.needGuard()) G.setGuard(G.nextDrugs().filter(d => { const ok = R() < skill; if (!ok) log.push('guard:' + d); return ok; }).map(d => DRUG[d].hit));
    if (o.idle) { if (G.wave === 0 && G.canCall() && G.t > 5) G.call(); return; }
    if (G.wave === 0 && G.canCall() && (G.t > 34 || (!G.next && G.t > 14))) G.call();
    // 잠긴 것
    let pried = false; G.lanes.forEach(L => L.tiles.forEach((w, col) => { if (!pried && w && w.lock > 0 && R() < (o.pry === undefined ? .7 : o.pry)) { G.pry(L.i, col); pried = true; } })); if (pried && R() < .5) return;
    // 호르몬
    const pc = G.blocks.findIndex(b => b.seg === 'pc'), busy = b => G.items.filter(i => i.bi === b.i).length, want = { adh: () => pc >= 0 && lv(pc, 'aqp2') && count(G.items, pc, 'h2o') >= 1, ald: () => count(G.vitems, pc, 'k') >= 2 || count(G.items, pc, 'na') >= 4, pth: () => G.items.some(i => !i.gone && i.k === 'ca' && G.blocks[i.bi].seg === 'dct'), ang: () => G.items.filter(i => !i.gone && ['p1', 'p2'].includes(G.blocks[i.bi].seg) && i.k !== 'h2o' && i.k !== 'drug').length >= 4 };
    for (const h in G.horm) if (G.horm[h].cool <= 0 && want[h]()) { const ok = R() < skill || missed['h' + h], hits = G.blocks.filter(b => HORM[h].hit.includes(b.seg)).sort((x, y) => busy(y) - busy(x)), off = G.blocks.find(b => !HORM[h].hit.includes(b.seg)); G.cast(h, ok || !off ? hits[0].i : off.i); if (!ok && off) { missed['h' + h] = 1; log.push('horm:' + h); } return; }
    build();
  };
  me.tick = dt => { me.wait -= dt; if (me.wait <= 0) { me.wait = every; hand(); return true; } return false; }; me.hand = hand;
  return me;
}
const stageOf = (id, seed = 1) => +id === DATA.ENDLESS ? DATA.endless(CORE.rng(seed * 13 + 1)) : STAGES.find(s => s.id === +id);
// 한 판을 끝까지. o: 위에 더해 seed · perk 가게 단계 · pow 덤 · watch 일어난 일을 본다 · till 이 초까지만
function play(id, o = {}) {
  const stage = typeof id === 'object' ? id : stageOf(id, o.seed || 1), G = CORE.game(stage, { seed: o.seed || 1, perk: o.perk, pow: o.pow }), B = bot(G, o, DATA, CORE), max = { items: 0, cell: 0 }, curve = []; let t = 0, low = 1e9, purse = 0, ticks = 0;
  while (!G.over() && t < (o.till || 1500)) {
    G.step(.05); t += .05; if (B.tick(.05)) { max.items = Math.max(max.items, G.items.length + G.vitems.length); max.cell = Math.max(max.cell, G.citems.length); low = Math.min(low, G.pow); purse += G.pow; ticks++; }
    if (o.curve && Math.floor(t / 10) > curve.length) curve.push([Math.round(t), G.wave, Math.round(G.hp), Math.floor(G.pow), B.built + '+' + B.grown, G.blocks.map(b => b.why).join('/')]); for (const e of G.take()) if (o.watch) o.watch(e, G, t);
  }
  return { G, win: G.state === 'win', hp: Math.round(G.hp), stars: G.state === 'win' ? (G.hp >= 90 ? 3 : G.hp >= 60 ? 2 : 1) : 0, t: Math.round(t), built: B.built, grown: B.grown, log: B.log, lost: G.lost, purse: purse / Math.max(1, ticks), max, curve };
}

if (require.main === module) {
  const a = process.argv[2] || 'all', ids = a === 'all' ? STAGES.map(s => s.id) : a.includes('-') ? STAGES.map(s => s.id).filter(i => i >= +a.split('-')[0] && i <= +a.split('-')[1]) : +a < 10 ? STAGES.filter(s => s.ch === +a).map(s => s.id) : [+a], N = +process.argv[3] || 12, p = +process.argv[4] || 0, perk = p ? { start: p, pump: p, cool: p, horm: Math.min(2, p), lock: Math.min(2, p), gate: p > 2 ? 1 : 0 } : {};
  for (const id of ids) {
    const row = []; for (const who in WHO) {
      let win = 0, hp = 0, st = 0, t = 0, built = 0, grown = 0, purse = 0, wave = 0; const lost = {};
      for (let i = 1; i <= N; i++) { const r = play(id, Object.assign({ seed: i * 31 + 7, perk }, WHO[who])); win += r.win; hp += r.hp; st += r.stars; t += r.t; built += r.built; grown += r.grown; purse += r.purse; wave += r.G.wave; for (const k in r.lost) lost[k] = (lost[k] || 0) + r.lost[k]; }
      row.push(id === DATA.ENDLESS ? `${who} ${(wave / N).toFixed(1)}물결 ${Math.round(t / N)}초` : `${who} ${String(Math.round(win / N * 100)).padStart(3)}%(${String(Math.round(hp / N)).padStart(3)}) ★${(st / N).toFixed(1)} ${Math.round(t / N)}초 ${(built / N).toFixed(0)}+${(grown / N).toFixed(0)} 남음${Math.round(purse / N)} [${Object.entries(lost).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, n]) => `${k}${(n / N).toFixed(0)}`).join(' ')}]`);
    }
    if (id === DATA.ENDLESS) { console.log('끝없이', row.join(' | ')); continue; } const idle = play(id, { idle: true, seed: 3 }), pumps = STAGES.find(s => s.id === id).belt ? null : play(id, { seed: 3, only: ['pump'] });
    console.log(id, STAGES.find(s => s.id === id).n, '|', row.join(' | '), '|', idle.win ? '안 해도 이김(!)' : '', pumps && pumps.win ? '펌프만으로 이김(!)' : '');
  }
}
module.exports = { DATA, CORE, play, bot, WHO, stageOf };
