// 추임새 검사(브라우저).   node test/voice.cjs [1 2 3 4 가운데 볼 것]
//  1. 꾸러미 스물네 개: 쉰두 마디가 다 있고 풀리고, 길이 · 크기 · 앞의 빈 자리가 알맞은가
//  2. 고르기: 내 목소리가 판 안에서는 그대로 · 판마다 바뀜 · 마주 앉은 상대의 목소리가 아님 · 열두 목소리가 고루 나옴
//  3. 두 게임을 끝까지 쳐서: 일어난 일마다 맞는 말을 맞는 사람이 제 목소리로 외치는가
//  4. 진짜 빠르기로: 필요한 꾸러미만 받는가 · 겹쳐 외치지 않는가 · 끄면 조용한가 · 꾸러미가 없어도 게임이 도는가
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const KIT = path.resolve(__dirname, '..'), PAGE = g => 'file://' + path.resolve(KIT, '..', g, 'index.html');
const CAST = { toad: 'E', magpie: 'D', turtle: 'F', fox: 'G', tiger: 'H', nuguri: 'B', yeou: 'G', osori: 'E' };
const IDS = 'again ask bomb bomb2 bust cheong cho chong deal eat eol first four g3 g4 g5 go1 go2 go3 go4 go5 gobak godori good gwangbak hong jappuk jjok lose mission more nagari nogo oops pibak ppuk ppuk1 rob rob2 shake shake2 shakeno ssane ssat stop sweep sweep2 ttadak ttadak2 win win2 yukjin'.split(' ');
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const watch = p => { p.errs = []; p.on('pageerror', e => p.errs.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_TUNNEL|ERR_NAME|ERR_INTERNET|ERR_CONNECTION/.test(m.text() + (m.location().url || ''))) p.errs.push(m.text()); }); };

// ---------- 1 ----------
async function packs(b, part) {
  const p = await b.newPage(); watch(p); await p.goto('about:blank'); await p.evaluate(() => { window.PK = {}; window.VO = { pack: (k, m) => { PK[k] = m; } }; });
  for (const v of part) for (const t of '12') {
    const k = v + t; await p.addScriptTag({ path: path.join(KIT, 'voice', k + '.js') });
    const r = await p.evaluate(async k => {
      const A = new OfflineAudioContext(1, 48000, 48000), out = {};
      await Promise.all(Object.entries(PK[k]).map(async ([id, s]) => {
        const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const d = await A.decodeAudioData(u.buffer).catch(() => null); if (!d) { out[id] = null; return; }
        const x = d.getChannelData(0), w = 480, e = []; let top = 0, i = 0; for (const v of x) top = Math.max(top, Math.abs(v)); while (i < x.length && Math.abs(x[i]) < .02) i++;
        for (let j = 0; j + w <= x.length; j += w) { let s = 0; for (let q = 0; q < w; q++) s += x[j + q] ** 2; e.push(s / w); } const m = Math.max(...e), on = e.filter(v => v > m / 40);
        out[id] = { sec: d.duration, top, lead: i / 48000, db: 10 * Math.log10(on.reduce((a, b) => a + b, 0) / on.length) };
      })); delete PK[k]; return out;
    }, k);
    ok(Object.keys(r).sort().join() === IDS.join(), k + ' 의 말 목록'); const none = IDS.filter(i => !r[i]); ok(!none.length, k + ' 안 풀림: ' + none);
    for (const i of IDS) { const x = r[i]; if (!x) continue; ok(x.sec > .15 && x.sec < 2.4, `${k} ${i} 길이 ${x.sec.toFixed(2)}`); ok(x.top <= 1.06, `${k} ${i} 꼭대기 ${x.top.toFixed(2)}`); ok(x.lead < .2, `${k} ${i} 앞의 빈 자리 ${x.lead.toFixed(2)}`); ok(x.db > -25 && x.db < -8, `${k} ${i} 크기 ${x.db.toFixed(1)}`); }
  }
  ok(!p.errs.length, '꾸러미 오류: ' + p.errs[0]); await p.close();
}

// ---------- 2 ----------
async function choice(b) {
  const p = await b.newPage(); watch(p); await p.goto(PAGE('matgo') + '?fast=1');
  const r = await p.evaluate(() => {
    const out = {}, WHAT = ['open', 'ppuk', 'jjok', 'ttadak', 'sweep', 'rob', 'shake', 'bomb', 'win', 'good', 'stop', 'ask', 'lose']; localStorage.removeItem('chuimsae.v1');
    for (const seat of [['toad'], ['magpie'], ['turtle'], ['fox'], ['tiger'], ['nuguri'], ['nuguri', 'yeou', 'osori']]) {
      const rounds = [], who = {}; let mixed = 0;
      for (let k = 0; k < 220; k++) {
        window.__vo = []; VO.round(seat); const me = VO.me; let mine = new Set();
        WHAT.forEach(w => { for (let q = 0; q <= seat.length; q++) VO.say(q, w); }); for (let g = 1; g < 7; g++) VO.say(0, 'go', { n: g });
        __vo.filter(x => x.do === 'say').forEach(x => { if (x.who) (who[x.who] = who[x.who] || {})[x.k] = 1; else mine.add(x.k); }); if (mine.size !== 1 || !mine.has(me)) mixed++; rounds.push(me);
      }
      out[seat.join('+')] = { rounds, who: Object.fromEntries(Object.entries(who).map(([a, o]) => [a, Object.keys(o)])), mixed };
    }
    // 같은 자리의 말은 번갈아, 고는 차례에 맞게
    VO.round(['toad']); window.__vo = []; for (let i = 0; i < 4; i++) VO.say(0, 'ppuk'); out.ppuk = __vo.map(x => x.id);
    out.go = {}; for (let k = 0; k < 300; k++) { VO.round(['toad']); window.__vo = []; for (let g = 1; g < 8; g++) VO.say(1, 'go', { n: g }); __vo.forEach((x, i) => { const a = out.go[i + 1] = out.go[i + 1] || {}; a[x.id] = (a[x.id] || 0) + 1; }); }
    // 상대가 바뀌면 뽑아 둔 목소리도 다시
    out.swap = 0; for (let k = 0; k < 300; k++) { VO.seat(['toad']); VO.seat(['tiger']); VO.round(['tiger']); if (VO.me[0] === 'H') out.swap++; VO.round(['toad']); if (VO.me[0] === 'E') out.swap++; }
    return out;
  });
  for (const s of Object.keys(r).filter(k => r[k] && r[k].rounds)) {
    const { rounds, who, mixed } = r[s], no = s.split('+').map(f => CAST[f]), vs = rounds.map(k => k[0]), cnt = {}; vs.forEach(v => { cnt[v] = (cnt[v] || 0) + 1; }); const free = 12 - new Set(no).size, least = Math.min(...Object.values(cnt)), most = Math.max(...Object.values(cnt));
    ok(!mixed, `${s}: 한 판 안에서 내 목소리가 바뀜 ${mixed}`); ok(!vs.some(v => no.includes(v)), s + ': 내 목소리가 상대와 같음'); ok(!vs.some((v, i) => i && v === vs[i - 1]), s + ': 잇달아 같은 목소리');
    ok(Object.keys(cnt).length === free, `${s}: 나온 목소리 ${Object.keys(cnt).length}/${free}`); ok(most - least <= 3, `${s}: 고르지 않음 ${JSON.stringify(cnt)}`); ok(rounds.some(k => k[1] === '1') && rounds.some(k => k[1] === '2'), s + ': 녹음 두 벌'); ok(vs.slice(0, free).join('') !== vs.slice(free, free * 2).join(''), s + ': 바퀴마다 차례가 같음');
    s.split('+').forEach((f, i) => ok(who[i + 1].join() === CAST[f] + '1', `${f} 의 목소리 ${who[i + 1]}`));
  }
  ok(new Set(r.ppuk).size === 4, '뻑의 말이 되풀이됨 ' + r.ppuk); ok(!r.swap, '상대가 바뀌었는데 같은 목소리 ' + r.swap);
  for (let g = 1; g < 8; g++) { const a = r.go[g], main = g > 5 ? 'nogo' : 'go' + g; ok(Object.keys(a).every(i => i === main || i === 'nogo') && a[main] > 150, g + '고의 말 ' + JSON.stringify(a)); }
  ok(!p.errs.length, '고르기 오류: ' + p.errs[0]); await p.close();
}

// ---------- 3 ----------
const ROB = [0, 0];                                             // 뺏은 일 · 그때 「피 한 장 주시고!」를 한 번(넷에 셋꼴)
async function matgo(b, foe, N) {
  const p = await b.newPage(); watch(p); await p.goto(PAGE('matgo') + '?fast=1');
  const r = await p.evaluate(async ([foe, N]) => {
    const { G, db, MG } = MATGO, one = s => document.querySelector(s), tick = () => new Promise(r => setTimeout(r)), rng = MG.rng(901 + foe), T = { ppuk: 0, jjok: 0, ttadak: 0, sweep: 0, ppukeat: 0, jappuk: 0, four: 0, bomb: 0, godori: 0, stole: 0, go: [0, 0], stop: [0, 0], end: 0, mission: 0, shake: 0, no: 0, again: 0, light: 0 }, out = { bad: [] }, all = []; window.__vo = all;
    const old = MG.settle, ps = [0, 0]; MG.settle = (S, st, s, t) => { const a = MG.score(S, st.p).list.some(l => l.k === 'godori'), g = MG.count(S, st.p, 'gwang'), m = MG.missionOf(S), r = old(S, st, s, t), h = MG.count(S, st.p, 'gwang'); r.ev.forEach(e => T[e]++); if (r.ev[0] === 'ppuk' && ++ps[st.p] > 1) T.again++; if (r.stole.length) T.stole++; if (!a && MG.score(S, st.p).list.some(l => l.k === 'godori')) T.godori++; if (h > g && S.R.light[h]) T.light++; if (m === 'on' && MG.missionOf(S) === 'yes') T.mission++; return r; };
    const go = MG.go; MG.go = (S, q) => { go(S, q); T.go[q]++; }; const sh = MG.shake; MG.shake = (...a) => { const r = sh(...a); if (r.ok && !r.bomb) T.shake++; else if (!r.ok && !r.again) T.no++; return r; };
    db.beat = [1, 1, 1, 1, 1]; db.foe = foe;
    for (let k = 0; k < N; k++) {
      db.lvMode = 1 + (k + foe) % 4; window.__seed = foe * 100 + k + 7; ps[0] = ps[1] = 0; db.foe = foe; db.left[foe] = k % 3 ? MG.FOES[foe].purse : 1; if (!G.S) one('#btnStart').click(); else MATGO.start(foe); const S = G.S; let guard = 0;
      while (G.ovId !== 'end' && guard++ < 700) {
        await tick(); if (G.ovId === 'gostop') { one(rng() < .6 ? '[data-act=go]' : '[data-act=stop]').click(); continue; } if (G.busy || S.over) continue;
        if (G.shk) { const t = MG.triples(S, 0)[0], h = (t ? t.cards : S.hands[0]).filter(c => !G.shk.includes(c)); if (G.shk.length < 3) one(`#aHand [data-c="${h[0]}"]`).click(); else if (t && t.four) one(`#aFloor [data-c="${t.four}"]`).click(); else one('#aShake').click(); continue; }
        if (G.phase === 'hand' && !G.sel) { if ((MG.triples(S, 0)[0] && rng() < .8) || (rng() < .02 && S.hands[0].length > 3)) { one('#aShake').click(); continue; } one('#aHand .hc').click(); continue; }
        const c = G.phase === 'flip' ? G.fl : G.sel, m = MG.mates(S, c); if (m.length) one(`#aFloor [data-c="${m[0]}"]`).click(); else one('#aPut').click();
      }
      if (G.ovId !== 'end') out.bad.push('판이 안 끝남'); T.end++; await tick();
    }
    return Object.assign(out, { T, all });
  }, [foe, N]);
  const T = r.T, id = ['toad', 'magpie', 'turtle', 'fox', 'tiger'][foe], P = s => `맞고(${id}) ${s}`, S = r.all.filter(x => x.do === 'say'), c = (w, q) => S.filter(x => x.what === w && (q === undefined || x.who === q)).length;
  r.bad.forEach(m => ok(false, P(m))); let me = ''; for (const x of r.all) { if (x.do === 'round') { me = x.k; ok(me[0] !== CAST[id], P('내 목소리가 상대와 같음')); } else ok(x.k === (x.who ? CAST[id] + '1' : me), P(`${x.who} 의 ${x.id} 가 ${x.k}`)); }
  for (const [e, w] of [['ppuk', 'ppuk'], ['jjok', 'jjok'], ['ttadak', 'ttadak'], ['sweep', 'sweep'], ['ppukeat', 'eat'], ['jappuk', 'jappuk'], ['four', 'four'], ['bomb', 'bomb'], ['shake', 'shake'], ['no', 'shakeno'], ['mission', 'mission'], ['again', 'again']]) ok(T[e] === c(w), P(`${e} ${T[e]}번에 외침 ${c(w)}번`));
  ok(c('godori') <= T.godori && c('godori') >= T.godori - 1, P(`고도리 ${T.godori} · ${c('godori')}`)); ROB[0] += T.stole; ROB[1] += c('rob'); ok(c('rob') <= T.stole, P(`뺏기 ${T.stole} · ${c('rob')}`)); ok(T.go[0] === c('go', 0) && T.go[1] === c('go', 1), P('고의 수')); const end = c('win') + c('nagari') + S.filter(x => /bak$/.test(x.what)).length; ok(end >= T.end, P(`끝말 ${end}/${T.end}`)); ok(c('lose') + c('bust') + c('nagari') === T.end, P(`진 쪽의 말 ${c('lose')} + ${c('bust')} + ${c('nagari')}/${T.end}`)); ok(c('open') === T.end, P('여는 말'));
  ok(!p.errs.length, P('오류: ' + p.errs[0])); await p.close(); return S.map(x => x.id);
}
async function hwatu(b, mode, N) {
  const p = await b.newPage(); watch(p);
  await p.addInitScript(m => { if (!localStorage.getItem('yakhwatu.v1')) localStorage.setItem('yakhwatu.v1', JSON.stringify({ v: 1, money: 4000, rounds: 0, wins: 0, loans: 0, taste: 0, mode: m, room: 1, sound: true, buzz: false, seen: true, seen2: true, seen3: true, seen4: true, it: {} })); }, mode); await p.goto(PAGE('hwatu') + '?fast=1');
  const r = await p.evaluate(async ([mode, N]) => {
    const { G, YK, db } = __yk, one = s => document.querySelector(s), tick = () => new Promise(r => setTimeout(r)), rng = YK.rng(77 + mode), T = { ppeok: 0, jjok: 0, ttadak: 0, sseul: 0, eat: 0, eatOwn: 0, bomb: 0, shake: 0, chong: 0, no: 0, stole: 0, go: 0, stop: 0, end: 0, quiz: 0, first: 0, chen: 0 }, out = { bad: [] }, all = []; window.__vo = all;
    const cnt = r => { r.ev.forEach(e => T[e.kind]++); if (r.ev.some(e => e.robbed.length)) T.stole++; if ((r.news || []).some(i => i.kind === 'chen' && i.d >= G.S.R.chen)) T.chen++; return r; }, wrap = (k, f) => { const o = YK[k]; YK[k] = (...a) => f(o(...a), a); };
    wrap('play', cnt); wrap('resolve', cnt); wrap('shake', r => { if (r.again) return r; if (!r.ok) T.no++; else { if (r.kind !== 'bomb') T[r.kind]++; if (r.ev) cnt(r); } return r; }); wrap('decide', (r, a) => { T[a[2] ? 'go' : 'stop']++; return r; });
    for (let k = 0; k < N; k++) {
      window.__seed = mode * 1000 + k; window.__quiz = k % 2 === 0; if (k) one('#ovBody [data-act="start"]').click(); else one('#scrTitle [data-act="start"]').click(); let guard = 0;
      while (guard++ < 900) {
        await tick(); const S = G.S; if (G.ovId === 'end') break;
        if (G.ovId === 'quiz') { const a = one('#ovBody [data-quiz="a0"]'), b = one('#ovBody [data-quiz="b0"]:not([disabled])'); if (b) { T.quiz++; b.click(); } else if (a && !a.disabled) { T.first++; a.click(); } continue; }
        if (G.ovId === 'go') { one(rng() < .5 ? '#ovBody [data-act="go"]' : '#ovBody [data-act="stop"]').click(); continue; }
        if (!S || S.over || S.turn !== 0 || G.busy) continue;
        if (S.phase === 'play' && G.shk) { const by = {}; S.hands[0].forEach(c => { (by[S.gOf[c]] = by[S.gOf[c]] || []).push(c); }); const t = Object.values(by).filter(a => a.length > 2 && S.members[S.gOf[a[0]]].length === 4 && !S.shook[0].includes(S.gOf[a[0]]))[0] || S.hands[0].slice(0, 3), left = t.filter(c => !G.shk.has(c)); if (left.length) { one(`#hand .card[data-c="${left[0]}"]`).click(); continue; } const f = S.floor.find(c => S.gOf[c] === S.gOf[t[0]]); if (f !== undefined && t.length === 3) one(`#floor .card[data-c="${f}"]`).click(); else one('#btnShake').click(); continue; }
        if (S.phase === 'play' && G.sel === null) { const by = {}; S.hands[0].forEach(c => { by[S.gOf[c]] = (by[S.gOf[c]] || 0) + 1; }); const tr = Object.keys(by).some(g => by[g] > 2 && S.members[g].length === 4 && !S.shook[0].includes(+g) && !S.shook[0].includes(g)); if (S.hands[0].length > 2 && (tr || rng() < .02)) { one('#btnShake').click(); continue; } one('#hand .card').click(); continue; }
        const c = S.phase === 'flip' ? S.flip : G.sel, t = S.floor.find(x => S.gOf[x] === S.gOf[c]); if (t !== undefined) one(`#floor .card[data-c="${t}"]`).click(); else one('#btnPut').click();
      }
      if (G.ovId !== 'end') { out.bad.push('판이 안 끝남 ' + k); break; } T.end++;
    }
    return Object.assign(out, { T, all });
  }, [mode, N]);
  const T = r.T, F = mode === 4 ? ['nuguri', 'yeou', 'osori'] : ['nuguri'], P = s => `화투(${mode}) ${s}`, S = r.all.filter(x => x.do === 'say'), c = w => S.filter(x => x.what === w).length;
  r.bad.forEach(m => ok(false, P(m))); let me = '', rounds = 0; for (const x of r.all) { if (x.do === 'round') { me = x.k; rounds++; ok(!F.some(f => CAST[f] === me[0]), P('내 목소리가 상대와 같음')); } else ok(x.k === (x.who ? CAST[F[x.who - 1]] + '1' : me), P(`${x.who} 의 ${x.id} 가 ${x.k}`)); }
  ok(rounds === T.end, P(`판 ${T.end} · 목소리 뽑기 ${rounds}`));
  for (const [e, w] of [['ppeok', 'ppuk'], ['jjok', 'jjok'], ['ttadak', 'ttadak'], ['sseul', 'sweep'], ['eat', 'eat'], ['eatOwn', 'jappuk'], ['bomb', 'bomb'], ['shake', 'shake'], ['chong', 'chong'], ['no', 'shakeno'], ['chen', 'yukjin'], ['go', 'go'], ['stop', 'stop'], ['first', 'first']]) ok(T[e] === c(w), P(`${e} ${T[e]}번에 외침 ${c(w)}번`));
  ROB[0] += T.stole; ROB[1] += c('rob'); ok(c('rob') <= T.stole, P(`뺏기 ${T.stole} · ${c('rob')}`)); ok(c('lose') + c('nagari') === T.end, P(`끝말 ${c('lose')} + ${c('nagari')}/${T.end}`)); ok(c('open') + c('deal') === T.end, P('여는 말')); ok(c('mission') <= T.quiz, P('미션'));
  ok(!p.errs.length, P('오류: ' + p.errs[0])); await p.close(); return S.map(x => x.id);
}

// 드문 일은 판을 짜 놓고 본다: 쓸 · 총통 · 六陳 · 네 번째 · 다섯 번째 고
async function rare(b) {
  const p = await b.newPage(); watch(p); await p.goto(PAGE('matgo') + '?fast=1');
  const m = await p.evaluate(async () => {
    const { G, MG } = MATGO, one = s => document.querySelector(s), w = f => new Promise(r => { let k = 0; (function t() { if (f() || k++ > 300) r(k <= 300); else setTimeout(t); })(); }), out = {}; window.__vo = []; window.__seed = 5; one('#btnStart').click(); let S = G.S; await w(() => S.turn === 0 && !G.busy && G.phase === 'hand' && !G.ovId);
    const [a, z] = S.ids, all = Object.keys(S.cards), use = [a + ':pic', a + ':name', z + ':pic', z + ':name'], rest = all.filter(c => !use.includes(c)); S.floor = [use[0], use[2]]; S.hands = [[use[1]].concat(rest.slice(0, 4)), rest.slice(4, 9)]; S.stock = [use[3]].concat(rest.slice(9)); S.piles = [[], []]; S.goes = [0, 0]; S.at = [0, 0]; S.stuck = {}; S.free = [0, 0]; S.over = false; S.turn = 0; G.run++; Object.assign(G, { slot: Array(14).fill(null), fl: null, sel: null, phase: 'hand', busy: false, shk: null }); G.slot[2] = [use[0]]; G.slot[3] = [use[2]]; dispatchEvent(new Event('resize')); __vo.length = 0;
    one(`#aHand [data-c="${use[1]}"]`).click(); one(`#aFloor [data-c="${use[0]}"]`).click(); await w(() => G.phase === 'flip' && !G.busy); one(`#aFloor [data-c="${use[2]}"]`).click(); await w(() => __vo.some(x => x.what === 'sweep')); out.sweep = __vo.map(x => x.who + x.what).join();
    out.go = []; const bt = document.createElement('button'); bt.dataset.act = 'go'; document.body.append(bt); for (let k = 0; k < 24; k++) for (const g of [3, 4]) { MATGO.start(0); S = G.S; G.run++; S.goes[0] = g; G.phase = 'go'; __vo.length = 0; bt.click(); out.go.push(g + 1 + __vo.filter(x => x.what === 'go').map(x => x.id).join()); G.run++; } return out;
  });
  ok(/^0sweep/.test(m.sweep), '맞고 쓸: ' + m.sweep); ok(m.go.every(x => /^(4go4|5go5|4nogo|5nogo)$/.test(x)) && m.go.includes('4go4') && m.go.includes('5go5'), '넷째 · 다섯째 고: ' + [...new Set(m.go)]); const e1 = p.errs[0]; await p.close();
  const q = await b.newPage(); watch(q); await q.addInitScript(() => { window.__seed = 11; window.__six = 0; localStorage.setItem('yakhwatu.v1', JSON.stringify({ v: 1, money: 4000, mode: 2, room: 1, sound: true, quiz: false, seen: true, seen2: true, seen3: true, seen4: true, it: {} })); }); await q.goto(PAGE('hwatu') + '?fast=1');
  const h = await q.evaluate(async () => {
    const { G } = __yk, D = __yk.D, one = s => document.querySelector(s), w = f => new Promise(r => { let k = 0; (function t() { if (f() || k++ > 300) r(k <= 300); else setTimeout(t); })(); }), out = {}; window.__vo = [];
    const lay = f => { if (G.S) document.querySelector('[data-act="quit"]').click(); one('#scrTitle [data-act="start"]').click(); const S = G.S; G.run++; const every = S.sets.flatMap(s => s.cards), plain = c => !S.light[c] && !(D.herbs[c].p || []).length, big = S.sets.filter(s => s.cards.length === 4), o = f(S, every, plain, big), put = o.floor.concat(o.hand, o.top || [], o.pile || []), rest = every.filter(c => !put.includes(c)); S.floor = o.floor; S.hands = [o.hand.concat(rest.splice(0, 3)), rest.splice(0, 6)]; S.piles = [o.pile || [], []]; S.stock = rest.concat(o.top || []); Object.assign(S, { turn: 0, phase: 'play', flip: null, lock: {}, stuck: {}, goes: [0, 0], tm: { took: [] }, solo: 0, over: false, shook: [[], []] }); Object.assign(G, { sel: null, busy: false, shk: null }); one('#btnJok').click(); one('#ovBody [data-act="close"]').click(); G.helps = 3; G.peek = false; one('#btnHelp').disabled = false; one('#btnHelp').click(); __vo.length = 0; return o; }, tap = (s, c) => one(`${s} .card[data-c="${c}"]`).click(), said = () => __vo.filter(x => x.do === 'say').map(x => x.who + x.what).join();
    let o = lay((S, e, plain, big) => ({ floor: [big[0].cards[0], big[1].cards[0]], hand: [big[0].cards[1]], top: [big[1].cards[1]] })); tap('#hand', o.hand[0]); tap('#floor', o.floor[0]); await w(() => G.S.phase === 'flip' && !G.busy); tap('#floor', o.floor[1]); await w(() => /sweep/.test(said())); out.sseul = said();
    o = lay((S, e, plain, big) => ({ floor: [big[1].cards[0]], hand: big[0].cards.slice() })); one('#btnShake').click(); o.hand.forEach(c => tap('#hand', c)); one('#btnShake').click(); await w(() => G.ovId === 'end'); out.chong = said();
    o = lay((S, e, plain, big) => { const s = big.find(s => s.cards.every(plain)) || big[0], pile = e.filter(c => S.gOf[c] !== s.g && plain(c)).slice(0, 2); S.chenOn = true; S.chen = {}; [s.cards[1]].concat(pile).forEach(c => { S.chen[c] = 1; }); return { floor: [s.cards[0], big.find(x => x !== s).cards[0]], hand: [s.cards[1]], pile }; }); tap('#hand', o.hand[0]); tap('#floor', o.floor[0]); await w(() => /yukjin/.test(said())); out.chen = said(); return out;
  });
  ok(/^0sweep/.test(h.sseul), '화투 쓸: ' + h.sseul); ok(/^0chong,0win,1lose$/.test(h.chong), '화투 총통: ' + h.chong); ok(/^0yukjin/.test(h.chen), '화투 六陳: ' + h.chen); ok(!e1 && !q.errs.length, '드문 일의 오류: ' + (e1 || q.errs[0])); await q.close();
}

// ---------- 4 ----------
const SPY = () => { window.__vo = []; window.__src = []; const P = AudioBufferSourceNode.prototype, a = P.start, z = P.stop; P.start = function (w, o, d) { this.__r = { at: w || this.context.currentTime, end: (w || this.context.currentTime) + this.buffer.duration - (o || 0), sec: this.buffer.duration, direct: false }; window.__src.push(this.__r); return a.apply(this, arguments); }; P.stop = function (w) { if (this.__r) this.__r.end = Math.min(this.__r.end, w || this.context.currentTime); return z.apply(this, arguments); }; };
async function live(b, game) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(), got = []; watch(p); p.on('request', q => { const m = q.url().match(/kit\/voice\/(\w\d)\.js/); if (m) got.push(m[1]); }); await p.addInitScript(SPY);
  const P = s => `${game} 진짜 빠르기: ${s}`, key = game === 'matgo' ? 'matgo.v1' : 'yakhwatu.v1', start = game === 'matgo' ? '#btnStart' : '#scrTitle [data-act="start"]', f = game === 'matgo' ? 'E1' : 'B1';
  if (game === 'hwatu') await p.addInitScript(() => { if (!localStorage.getItem('yakhwatu.v1')) localStorage.setItem('yakhwatu.v1', JSON.stringify({ v: 1, money: 50, seen: true, seen2: true, seen3: true, seen4: true, quiz: false, it: {} })); });
  await p.goto(PAGE(game)); await p.waitForTimeout(700); ok(got.length === 2 && got.includes(f), P('처음에 받은 꾸러미 ' + got)); const first = got.find(k => k !== f);
  await p.mouse.click(5, 5); await p.click(start); await p.waitForTimeout(900);
  let v = await p.evaluate(() => ({ me: VO.me, vo: __vo.slice() })); ok(v.me === first, P(`첫 판의 목소리 ${v.me} · 미리 받은 것 ${first}`)); ok(v.vo.some(x => x.do === 'say' && /first|deal/.test(x.id)), P('여는 말이 안 남 ' + JSON.stringify(v.vo)));
  // 한꺼번에 몰려도 한 사람씩
  const t = await p.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), ctx = window.__yk ? __yk.AU.ctx : JU.A.ctx; await w(1500); __vo.length = 0; __src.length = 0; const t0 = ctx.currentTime;
    VO.say(0, 'jjok'); VO.then(0, 'rob'); await w(250); const lag = __vo[0].at - t0; await w(1900); VO.say(1, 'go', { n: 1 }); await w(300); VO.say(0, 'ppuk'); VO.then(1, 'again'); await w(2300); VO.say(0, 'stop'); VO.then(0, 'pibak'); VO.then(1, 'lose'); await w(4300); return { vo: __vo.slice(), src: __src.slice(), lag };
  });
  const say = t.vo.filter(x => x.do === 'say'), seg = say.map(x => t.src.find(s => Math.abs(s.at - x.at) < 1e-6)).filter(Boolean); ok(say.length === 8 && seg.length === 8, P(`외친 말 ${say.map(x => x.who + x.id)}`)); ok(Math.abs(t.lag - .12) < .06, P('패 소리보다 늦는 시간 ' + t.lag.toFixed(3)));
  for (let i = 1; i < seg.length; i++) ok(seg[i].at > seg[i - 1].end - .08, P(`겹침 ${say[i - 1].id} → ${say[i].id} ${(seg[i - 1].end - seg[i].at).toFixed(2)}초`)); ok(say.map(x => x.who).join('') === '00101001', P('차례 ' + say.map(x => x.who + x.id)));
  await p.waitForTimeout(300); ok(got.length === 3 && new Set(got).size === 3, P('다음 판 것까지 ' + got));
  // 끄면: 하던 말도 끊기고, 다시 열어도 받지 않는다
  await p.evaluate(g => { if (g === 'matgo') MATGO.title(); else document.querySelector('[data-act="quit"]').click(); }, game); await p.click('#btnVoice'); ok(await p.textContent('#btnVoice') === '추임새 끔', P('단추 글')); ok(await p.evaluate(k => JSON.parse(localStorage.getItem(k)).voice, key) === false, P('끈 것이 저장됨'));
  got.length = 0; await p.reload(); await p.waitForTimeout(500); await p.click(start); await p.waitForTimeout(900); v = await p.evaluate(() => __vo.filter(x => x.do === 'say').length); ok(!got.length && !v, P(`꺼도 받음 ${got} · 외침 ${v}`));
  // 다시 켜면 다음 판의 목소리로 한마디
  await p.evaluate(g => { if (g === 'matgo') MATGO.title(); else document.querySelector('[data-act="quit"]').click(); }, game); await p.click('#btnVoice'); await p.waitForTimeout(900); v = await p.evaluate(() => __vo.filter(x => x.do === 'say')); ok(v.length === 1 && /good|eol/.test(v[0].id) && got.includes(v[0].k), P('켰을 때 한마디 ' + JSON.stringify(v))); const k = v[0] && v[0].k; await p.click(start); await p.waitForTimeout(200); ok(await p.evaluate(() => VO.me) === k, P('들려준 목소리가 그 판의 목소리'));
  ok(!p.errs.length, P('오류: ' + p.errs[0])); await ctx.close();
}
async function missing(b, game) {
  const ctx = await b.newContext(), p = await ctx.newPage(); watch(p); await p.addInitScript(SPY); await p.route('**/kit/voice/*.js', r => r.abort()); if (game === 'hwatu') await p.addInitScript(() => localStorage.setItem('yakhwatu.v1', JSON.stringify({ v: 1, money: 50, seen: true, seen2: true, seen3: true, seen4: true, quiz: false, it: {} })));
  await p.goto(PAGE(game)); await p.waitForTimeout(300); await p.click(game === 'matgo' ? '#btnStart' : '#scrTitle [data-act="start"]'); await p.waitForTimeout(1300); const r = await p.evaluate(() => { VO.say(0, 'jjok'); VO.then(1, 'rob'); if (window.__yk) __yk.SFX.slap(); else JU.play('slap'); return new Promise(r => setTimeout(() => r({ n: __vo.filter(x => x.do === 'say').length, sfx: __src.length, on: !!(window.__yk ? __yk.G.S : MATGO.G.S) }), 500)); });
  const e = p.errs.filter(m => !/Failed to load resource/.test(m)); ok(!r.n && r.on && r.sfx > 0 && !e.length, `${game} 꾸러미가 없을 때: 외침 ${r.n} · 패 소리 ${r.sfx} · ${e[0] || ''}`); await ctx.close();
}

(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), files = fs.readdirSync(path.join(KIT, 'voice')).filter(f => /\.js$/.test(f)); ok(files.length === 24, '꾸러미 수 ' + files.length);
  const only = process.argv.slice(2), sec = k => !only.length || only.includes(k);
  if (sec('3')) { const heard = await Promise.all([...[0, 1, 2, 3, 4].map(f => matgo(b, f, 9)), hwatu(b, 2, 24), hwatu(b, 4, 16)]); ok(ROB[0] > 30 && ROB[1] > ROB[0] * .5 && ROB[1] < ROB[0] * .95, `뺏은 일 ${ROB[0]}번에 달라는 말 ${ROB[1]}번`); const all = new Set(heard.flat()); console.log('  두 게임에서 나온 말 ' + all.size + '/' + IDS.length + ' · 안 나온 말: ' + (IDS.filter(i => !all.has(i)).join(' ') || '없음')); }
  await Promise.all([sec('3') && rare(b), sec('2') && choice(b), ...(sec('4') ? [live(b, 'matgo'), live(b, 'hwatu'), missing(b, 'matgo'), missing(b, 'hwatu')] : [])]);
  if (sec('1')) await Promise.all([packs(b, 'ABCD'), packs(b, 'EFGH'), packs(b, 'IJKL')]); await b.close();
  console.log(bad.length ? `추임새 ✗ ${bad.length}/${n}` : `추임새 ok · 확인 ${n}개`); process.exit(bad.length ? 1 : 0);
})();
