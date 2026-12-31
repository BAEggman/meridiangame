// 가상 놀이꾼으로 난이도를 잰다: node test/bots.cjs [판 수] [easy|mid|hard] [full]
//   아무나   아무 방에나 침의를 보내고 아무 침이나 아무 데나 쏜다
//   장르만   이런 놀이는 할 줄 알지만 경락은 모른다(방을 찍는다 · 침과 무기의 짝을 모른다 · 八會穴을 모른다)
//   단서만   장르만과 같은데 카드의 단서를 눌러 방을 찾는다(침과 무기의 짝은 여전히 모른다)
//   표를 앎   증상 · 是主 · 68難 · 八會穴을 안다
const { DATA, CORE } = require('./load.cjs')(), { ORDER, UNITS, NEEDLE, MAP, WELLS } = DATA;
if (process.env.SET) Object.assign(CORE.K, JSON.parse(process.env.SET));      // 숫자를 바꿔 가며 잴 때: SET='{"guard":10}' · 손 빠르기(초)는 PACE=1.6
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, of = (R, a) => a[Math.floor(R() * a.length)];
function mind(who, R) {      // 아는 것
  if (who === 'know') return CORE.KNOW; const tried = {}, map = {};
  return { hole: false, fit: k => map[k] || (map[k] = of(R, NEEDLE)), room: who === 'clue' ? id => id : (id, f) => { const c = tried[id] || (tried[id] = { n: f.n, at: null, no: [] }); if (!f.cards.includes(id)) return null; if (c.at && f.rooms[c.at] && f.crew.some(x => x.at === c.at && !x.path.length && x.look < 0)) { c.no.push(c.at); c.at = null; } const in_ = x => !f.rooms[id].clue || UNITS[x].col === UNITS[id].col; if (!c.at) c.at = of(R, ORDER.filter(x => in_(x) && !c.no.includes(x))) || of(R, ORDER); return c.at; }, tried };
}
function fight(S, who, R, pace) {
  let kn = mind(who, R), next = 0, stop = 0, sick = 0, lay = 0, n = 0, seen = new Set();
  while (!S.f.over && S.f.t < 400) {
    CORE.step(S, .05); n++; if (S.f.bead.stop) stop++; sick += S.f.cards.length; S.f.ev.length = 0; for (const id of Object.keys(kn.tried || {})) if (!S.f.cards.includes(id)) delete kn.tried[id];
    if (S.f.t < next) continue; next = S.f.t + pace; let a;
    if (who === 'any') { const q = R(); if (q < .5) a = { t: 'go', c: of(R, S.f.crew).id, to: of(R, ORDER) }; else if (q < .8) { const k = NEEDLE.find(x => S.f.nd[x].c >= CORE.K.need); if (k) a = { t: 'fire', n: k, g: of(R, S.f.guns).i }; } else if (q < .86) a = { t: 'load', n: of(R, NEEDLE) }; else if (q < .9) a = { t: 'pw', k: of(R, CORE.opens(S)), n: Math.floor(R() * 4) }; else if (q > .995 && CORE.holes(S).length) a = { t: 'hole', id: of(R, CORE.holes(S)) }; }
    else { a = CORE.think(S, kn); if (who === 'game' && !a && S.gold > 0 && S.f.cards.length > 2 && CORE.holes(S).length && R() < .1) a = { t: 'hole', id: of(R, CORE.holes(S)) }; }
    if (a) CORE.act(S, a);
  }
  return { t: S.f.t, win: S.f.over === 'win', hp: S.hp, sick: S.f.n, stop: stop / n, load: sick / n };
}
function sail(who, seed, level, full) {
  const R = rng(seed * 31 + 7), S = CORE.run({ seed, level, full }), out = []; let lost = 0;
  while (S.mode !== 'end' && lost < 12) {
    if (S.mode === 'map') CORE.act(S, { t: 'next', i: Math.floor(R() * MAP[S.col].length) });
    else if (S.mode === 'fight') { const kind = S.f.kind, r = fight(S, who, R, +process.env.PACE || .8); out.push(Object.assign({ kind, col: S.col }, r)); if (r.win) CORE.act(S, { t: 'prize', k: S.hp < S.max * .5 ? 'hp' : S.pool < 10 ? 'pool' : 'gold' }); else { lost++; S.f.over = 'lose'; CORE.act(S, { t: 'again' }); } }
    else if (S.mode === 'well') CORE.act(S, { t: 'well', id: of(R, Object.keys(WELLS).filter(w => !S.wells.includes(w))) }); else CORE.act(S, { t: 'rest' });
  }
  return { S, out, lost };
}
module.exports = { sail, fight, mind, rng };
if (require.main === module) {
  const N = +process.argv[2] || 60, level = process.argv[3] || 'mid', full = process.argv[4] === 'full';
  for (const who of (process.env.WHO || 'any,game,clue,know').split(',')) {
    const all = []; for (let s = 1; s <= N; s++) all.push(sail(who, s, level, full)); const kinds = {}; all.forEach(a => a.out.forEach((o, i) => { const k = kinds[o.kind] || (kinds[o.kind] = { n: 0, win: 0, t: 0, hp: 0, sick: 0, stop: 0, load: 0 }); k.n++; k.win += o.win; k.t += o.t; k.hp += o.hp; k.sick += o.sick; k.stop += o.stop; k.load += o.load; }));
    console.log(`\n${{ any: '아무나', game: '장르만', clue: '단서만', know: '표를 앎' }[who]} · ${CORE.LEVEL[level].n}${full ? ' · 모두 연 채' : ''} · 한 번도 안 지고 끝까지 ${Math.round(all.filter(a => !a.lost && a.S.mode === 'end').length / N * 100)}% · 진 싸움 ${(all.reduce((a, x) => a + x.lost, 0) / N).toFixed(1)} · 모두 ${(all.reduce((a, x) => a + x.out.reduce((p, o) => p + o.t, 0), 0) / N / 60).toFixed(1)}분`);
    for (const [k, v] of Object.entries(kinds)) console.log(`  ${DATA.FOES[k].n.padEnd(3)} 이김 ${String(Math.round(v.win / v.n * 100)).padStart(3)}%  ${(v.t / v.n).toFixed(0).padStart(3)}초  남은 正氣 ${(v.hp / v.n).toFixed(1).padStart(4)}  앓은 방 ${(v.sick / v.n).toFixed(1).padStart(4)}  한때 ${(v.load / v.n).toFixed(1)}  經氣 멎음 ${Math.round(v.stop / v.n * 100)}%`);
  }
}
