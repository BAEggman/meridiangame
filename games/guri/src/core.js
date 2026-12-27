/* 구리 사람 — 규칙(화면 없이 돈다. node 에서 그대로 검사한다)
   구리 사람이 정격 · 승격 스물넷 가운데 처방 하나를 품고 있다. 대롱마다 조건이 몇 개 적혀 있고, 그 가운데 하나만 숨은 조건이다.
     · 아는 처방의 네 혈을 짚어 침을 놓고 대롱을 연다. 그 처방이 숨은 조건에 맞으면 물이 나오고 아니면 마른다
     · 품은 처방은 모든 대롱의 숨은 조건에 맞는다. 모든 숨은 조건에 맞는 처방은 그것 하나뿐이다
     · 한 차례에 처방 하나, 대롱은 시험마다 정해진 수까지. 헛침이 있으면 열 수 있는 대롱이 줄지만 하나는 늘 남는다 */
(function (root) {
  'use strict';
  const GU = root.GU = {};

  // 숫자는 여기 한 곳에만 둔다
  GU.RULE = {
    tries: 2,        // 답을 댈 기회
    long: 8,         // 이만큼 차례가 지나면 시험이 끝난다
  };
  // 시험 넷: side 처방이 나오는 경(0 음경 · 1 양경 · -1 모두), tubes 대롱 수, open 한 차례에 여는 대롱, kinds 대롱의 종류, seat 자리를 묻는 대롱의 최대 수, spare 없어도 되는 대롱의 최대 수, wide 조건의 수(모든 대롱을 더해서 적어도 이만큼. 적으면 한두 차례에 풀려 버린다)
  GU.EXAMS = [
    { id: 'eum', side: 0, tubes: 3, open: 2, spare: 2, wide: 11, seat: 1, kinds: ['base', 'seat'] },
    { id: 'yang', side: 1, tubes: 3, open: 2, spare: 2, wide: 11, seat: 1, kinds: ['base', 'seat'] },
    { id: 'bok', side: -1, tubes: 4, open: 2, spare: 2, wide: 12, seat: 2, kinds: ['base', 'seat'] },
    { id: 'chwi', side: -1, tubes: 5, open: 3, spare: 2, wide: 15, seat: 2, kinds: ['base', 'seat', 'name', 'mix'] },
  ];

  // 상대 셋: less 나보다 덜 여는 대롱 수 · slip 엉뚱한 처방을 고를 확률. 이기면 다음에는 한 급 위가 나오고, 거푸 지면 한 급 아래가 나온다
  GU.FOES = [{ id: 'saeng', less: 1, slip: .3 }, { id: 'gwan', less: 0, slip: .8 }, { id: 'eoui', less: 0, slip: 0 }];

  // 씨앗이 정해진 난수(같은 씨앗이면 같은 문제)
  GU.rng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const mix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  GU.mix = mix;

  // ---------- 자료 ----------
  // F[i] = 처방: m 경, g 1 정격 · -1 승격, yy 1 양경, foot 1 족경, lend 본혈을 빌려주는 경인가, el 제 오행, bo · sa 보 · 사하는 오행, bp · sp 그 자리(井 0 … 合 4), bf · sf 본혈이 발에 있나, p 네 혈, nm 네 혈의 한자
  GU.load = data => {
    const D = GU.D = { el: data.el, elko: data.elko, pos: data.pos, posko: data.posko, pts: data.pts.map((p, i) => Object.assign({ i }, p)), mer: {}, order: data.mer.map(m => m.id), F: [] };
    data.mer.forEach(m => { D.mer[m.id] = m; });
    const foot = i => D.mer[D.pts[i].m].limb === '足' || D.mer[D.pts[i].m].limb === 1 ? 1 : 0;
    // 장부의 표: 음경 여섯(오행 차례), 양경 여섯. 표의 자리 = 처방의 번호
    ['LR', 'HT', 'PC', 'SP', 'LU', 'KI', 'GB', 'SI', 'TE', 'ST', 'LI', 'BL'].forEach(id => [1, -1].forEach(g => {
      const r = data.rx.find(x => x.m === id && x.g === g), m = D.mer[id], P = r.p.map(i => D.pts[i]);
      D.F.push({ i: D.F.length, m: id, g, yy: m.yy ? 1 : 0, foot: foot(m.pts[0]), lend: m.lend ? 1 : 0, el: m.el, bo: P[0].el, sa: P[2].el, bp: P[0].pos, sp: P[2].pos, bf: foot(r.p[0]), sf: foot(r.p[2]), p: r.p, nm: P.map(p => p.han), say: r.say });
    }));
    return D;
  };

  // ---------- 대롱에 적히는 조건 ----------
  // kind: base 처방의 뼈대 · seat 오수혈의 자리와 본혈 · name 혈 이름의 글자 · mix 서로 다른 조건 셋 가운데 하나. side: 0 음경 시험에만 · 1 양경 시험에만 · -1 스물넷이 다 나오는 시험에만
  // 같은 갈래(lump)는 한 문제에 하나만 나온다: 음경만 놓고 보면 보하는 오행과 보하는 자리는 같은 말이라서 둘 다 나오면 하나는 헛것이다
  // 섞인 대롱 말고는 어느 처방이든 조건 하나에만 맞는다. 섞인 대롱은 여럿에 맞을 수도, 하나도 안 맞을 수도 있다
  const has = (f, c) => f.nm.filter(n => n.indexOf(c) >= 0).length;
  const opt = (id, t, f) => ({ id, t, f }), five = (id, key, of) => [0, 1, 2, 3, 4].map(e => opt(id + e, { [key]: e }, f => of(f) === e));
  const SIX = { LU: '太陰', SP: '太陰', HT: '少陰', KI: '少陰', PC: '厥陰', LR: '厥陰', LI: '陽明', ST: '陽明', SI: '太陽', BL: '太陽', TE: '少陽', GB: '少陽' }; GU.SIX = SIX;
  const six = (id, ls) => ls.map(([h, ko], k) => opt(id + k, { h, ko }, f => SIX[f.m] === h)), Y0 = [['太陰', '태음'], ['少陰', '소음'], ['厥陰', '궐음']], Y1 = [['太陽', '태양'], ['少陽', '소양'], ['陽明', '양명']];
  GU.CARDS = [
    { id: 'gyeok', kind: 'base', lump: 'g', t: '격', o: [opt('jeong', { h: '正格', ko: '정격' }, f => f.g > 0), opt('seung', { h: '勝格', ko: '승격' }, f => f.g < 0)] },
    { id: 'eumyang', kind: 'base', lump: 'y', side: [-1], t: '제 경의 음양', o: [opt('eum', { h: '陰經', ko: '음경' }, f => !f.yy), opt('yang', { h: '陽經', ko: '양경' }, f => f.yy)] },
    { id: 'sonbal', kind: 'base', lump: 'l', t: '제 경의 손발', o: [opt('su', { h: '手經', ko: '수경' }, f => !f.foot), opt('jok', { h: '足經', ko: '족경' }, f => f.foot)] },
    { id: 'je', kind: 'base', lump: 'e', t: '제 경의 오행', o: five('je', 'el', f => f.el) },
    { id: 'yuk0', kind: 'base', lump: 'y', side: [0], t: '제 경의 삼음', o: six('yuka', Y0) },
    { id: 'yuk1', kind: 'base', lump: 'y', side: [1], t: '제 경의 삼양', o: six('yukb', Y1) },
    { id: 'yuk', kind: 'base', lump: 'y', side: [-1], t: '제 경의 육경', o: six('yuk', Y0.concat(Y1)) },
    { id: 'bo', kind: 'base', lump: 'b', t: '보하는 오행', o: five('bo', 'el', f => f.bo) },
    { id: 'sa', kind: 'base', lump: 's', t: '사하는 오행', o: five('sa', 'el', f => f.sa) },
    { id: 'bp', kind: 'seat', lump: 'b', t: '보하는 자리', o: five('bp', 'pos', f => f.bp) },
    { id: 'sp', kind: 'seat', lump: 's', t: '사하는 자리', o: five('sp', 'pos', f => f.sp) },
    { id: 'bf', kind: 'seat', lump: 'b', side: [-1], t: '보하는 본혈', o: [opt('bf0', '손에 있다', f => !f.bf), opt('bf1', '발에 있다', f => f.bf)] },
    { id: 'sf', kind: 'seat', lump: 's', side: [-1], t: '사하는 본혈', o: [opt('sf0', '손에 있다', f => !f.sf), opt('sf1', '발에 있다', f => f.sf)] },
    { id: 'tip', kind: 'seat', lump: 't', side: [-1], t: '끝에 가까운 침', o: [opt('tipb', '보하는 침', f => f.bp < f.sp), opt('tips', '사하는 침', f => f.sp < f.bp)] },
    { id: 'gok', kind: 'name', lump: 'n1', t: '이름 속 谷', o: [0, 1, 2].map(k => opt('gok' + k, ['없다', '하나', '둘'][k], f => has(f, '谷') === k)) },
    { id: 'eyn', kind: 'name', lump: 'n2', t: '이름 속 陰 陽', o: [opt('eyn0', '없다', f => !has(f, '陰') && !has(f, '陽')), opt('eyn1', '있다', f => has(f, '陰') || has(f, '陽'))] },
    { id: 'so', kind: 'name', lump: 'n3', t: '이름 속 少', o: [opt('so0', '없다', f => !has(f, '少')), opt('so1', '있다', f => has(f, '少'))] },
    { id: 'gye', kind: 'name', lump: 'n4', t: '이름 속 谿', o: [opt('gye0', '없다', f => !has(f, '谿')), opt('gye1', '있다', f => has(f, '谿'))] },
    { id: 'taedae', kind: 'name', lump: 'n5', t: '이름 속 太 大', o: [opt('td0', '없다', f => !has(f, '太') && !has(f, '大')), opt('td1', '있다', f => has(f, '太') || has(f, '大'))] },
  ];
  const CARD = {}, OPT = {}; GU.CARDS.forEach(c => { CARD[c.id] = c; c.o.forEach(o => { o.card = c.id; OPT[o.id] = o; }); });
  GU.CARD = CARD; GU.OPT = OPT;
  const fits = (id, f) => !!OPT[id].f(f);
  GU.fits = (id, i) => fits(id, GU.D.F[i]);

  // ---------- 문제 하나 ----------
  // P = { exam, seed, pool[처방 번호], secret, tubes[{ card, o[조건 번호], act }] }
  const solve = (pool, laws) => pool.filter(i => laws.every(l => GU.fits(l, i)));
  GU.exam = id => GU.EXAMS.find(x => x.id === id);
  GU.make = (examId, seed, like) => {
    const E = GU.exam(examId), D = GU.D, rnd = GU.rng(seed), pool = D.F.filter(f => E.side < 0 || f.yy === E.side).map(f => f.i);
    const cards = GU.CARDS.filter(c => E.kinds.indexOf(c.kind) >= 0 && (!c.side || c.side.indexOf(E.side) >= 0));
    // 품을 처방을 먼저 정하고 그것이 답이 되는 대롱을 찾는다(대롱부터 정하면 잘 안 갈리는 처방은 거의 답으로 안 나온다). 오래 못 찾으면 다른 처방으로
    for (let t = 0, secret = 0; t < 12000; t++) {
      if (t % 1500 === 0) secret = like && t < 6000 ? like(pool, rnd) : pool[Math.floor(rnd() * pool.length)];
      const pick = [], used = {}; let seats = 0;
      for (const c of mix(cards, rnd)) { if (pick.length === E.tubes) break; if ((E.side >= 0 && used[c.lump]) || (c.kind === 'seat' && seats >= E.seat)) continue; used[c.lump] = 1; if (c.kind === 'seat') seats++; pick.push(c); }
      const tubes = pick.map(c => ({ card: c.id, o: c.o.map(o => o.id) }));
      // 섞인 대롱: 다른 대롱에 없는 대롱에서 조건을 하나씩 셋. 품은 처방에 맞는 것이 적어도 하나
      if (E.kinds.indexOf('mix') >= 0) { const k = Math.floor(rnd() * E.tubes), rest = mix(cards.filter(c => pick.indexOf(c) < 0 && c.o.length < 6), rnd).slice(0, 3); tubes[k] = { card: 'mix', o: rest.map(c => c.o[Math.floor(rnd() * c.o.length)].id) }; }
      tubes.forEach(b => { const yes = b.o.filter(o => GU.fits(o, secret)); b.act = yes.length ? yes[Math.floor(rnd() * yes.length)] : null; });
      if (tubes.some(b => !b.act) || tubes.reduce((a, b) => a + b.o.length, 0) < E.wide) continue;
      const laws = tubes.map(b => b.act); if (solve(pool, laws).length !== 1) continue;
      // 없어도 답이 나오는 대롱은 정해진 수까지만 봐준다(아주 없애면 잘 안 갈리는 처방만 나온다)
      if (tubes.filter((b, k) => solve(pool, laws.filter((_, j) => j !== k)).length === 1).length > E.spare) continue;
      tubes.sort((a, b) => a.o.length - b.o.length);
      return { exam: E.id, seed, pool, secret, tubes };
    }
    return null;
  };
  // 이 처방으로 이 대롱을 열면 물이 나오나
  GU.water = (P, i, k) => GU.fits(P.tubes[k].act, i);

  // ---------- 셈: 지금까지의 물로 무엇이 남았나 ----------
  // log = [{ f 처방, k 대롱, wet }]
  GU.left = (P, log) => P.tubes.map((b, k) => b.o.filter(o => log.every(l => l.k !== k || GU.fits(o, l.f) === l.wet)));
  // 남은 처방. sharp = 「답은 하나뿐」까지 써서 좁힌다
  GU.cands = (P, log, sharp) => {
    const L = GU.left(P, log), weak = P.pool.filter(i => L.every(os => os.some(o => GU.fits(o, i))));
    if (!sharp) return weak;
    return weak.filter(i => { const rec = (k, laws) => { if (k === L.length) return solve(P.pool, laws).length === 1; return L[k].some(o => GU.fits(o, i) && rec(k + 1, laws.concat(o))); }; return rec(0, []); });
  };
  // 이 처방으로 이 대롱을 열면 남은 처방이 어떻게 갈리나: 물이 나올 때 · 마를 때 남는 수. 지금까지 나온 물만 본다(품은 처방도 진짜 조건도 안 본다). 그 물이 나올 수 없으면 0
  GU.split = (P, log, i, k) => { const n = wet => { const lg = log.concat({ f: i, k, wet }); return GU.left(P, lg)[k].length ? GU.cands(P, lg, false).length : 0; }; return { wet: n(true), dry: n(false) }; };
  // 처방마다 지워진 까닭: n 몇 번째 물 때문에(log 의 자리. 처음부터면 -1), k 어느 대롱에서, os 그 처방이 그 대롱에서 맞는 조건들(모두 아닌 것으로 드러났다), law 그때 진짜 조건이 드러났으면 그것
  GU.gone = (P, log) => {
    const out = {};
    for (let n = 0; n <= log.length; n++) {
      const L = GU.left(P, log.slice(0, n));
      P.pool.forEach(i => { if (out[i]) return; const k = L.findIndex(os => !os.some(o => GU.fits(o, i))); if (k >= 0) out[i] = { n: n - 1, k, os: P.tubes[k].o.filter(o => GU.fits(o, i)), law: L[k].length === 1 ? L[k][0] : null }; });
    }
    return out;
  };
  // 물어볼 만한 것: 남은 처방을 가장 고르게 가르는 처방과 대롱들. n = 여는 대롱 수
  GU.best = (P, log, n, rnd, slip) => {
    const C = GU.cands(P, log, false), L = GU.left(P, log); if (C.length < 2) return null;
    const live = P.tubes.map((_, k) => k).filter(k => L[k].length > 1), sets = [];
    const pickK = (from, need, got) => { if (!need) { sets.push(got); return; } for (let j = from; j <= live.length - need; j++) pickK(j + 1, need - 1, got.concat(live[j])); }; pickK(0, Math.min(n, live.length), []);
    let best = null; const pool = rnd && rnd() < slip ? mix(P.pool, rnd).slice(0, 2) : P.pool;
    // 처방마다 · 대롱마다: 남은 처방이 저마다 어떤 물을 낼지. 숨은 조건을 모르므로 남은 조건을 고루 친다
    for (const i of pool) {
      const p = L.map(os => { const y = os.filter(o => GU.fits(o, i)).length; return { y, n: os.length }; });
      for (const ks of sets) {
        let v = 0; const m = ks.length;
        for (let w = 0; w < 1 << m; w++) {
          const LL = L.map((os, k) => { const at = ks.indexOf(k); return at < 0 ? os : os.filter(o => GU.fits(o, i) === !!(w >> at & 1)); }); if (LL.some(os => !os.length)) continue;
          const c = C.filter(j => LL.every(os => os.some(o => GU.fits(o, j)))).length; let pr = 1; ks.forEach((k, at) => { pr *= (w >> at & 1 ? p[k].y : p[k].n - p[k].y) / p[k].n; }); v += pr * c;
        }
        const e = v + (C.indexOf(i) >= 0 ? -.05 : 0); if (!best || e < best.v - 1e-9) best = { v: e, f: i, ks };
      }
    }
    return best;
  };
  // 상대의 하루: 차례마다 남은 처방의 수. 마지막 차례에 답을 댄다
  // same = 물어서 하나가 남으면 그 차례에 바로 답을 낸다(나도 답안을 따로 낼 수 있는 방식). 아니면 다음 차례에 낸다(답도 침을 놓아야 내는 자침 수련)
  GU.rival = (P, foe, same) => {
    const Z = GU.FOES[foe], open = Math.max(1, GU.exam(P.exam).open - Z.less), rnd = GU.rng(P.seed ^ 0x5bd1e995), log = [], out = [];
    for (let t = 0; t < GU.RULE.long; t++) {
      const C = GU.cands(P, log, false); if (C.length === 1) { out.push({ left: 1, say: true }); return out; }
      const b = GU.best(P, log, open, rnd, Z.slip); if (!b || !b.ks.length) { out.push({ left: 1, say: true }); return out; }
      b.ks.forEach(k => log.push({ f: b.f, k, wet: GU.water(P, b.f, k) })); const left = GU.cands(P, log, false).length; out.push({ f: b.f, ks: b.ks, left, say: !!same && left === 1 }); if (same && left === 1) return out;
    }
    return out;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
if (typeof module !== 'undefined') module.exports = globalThis.GU;
