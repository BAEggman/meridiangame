/* 진천뢰 해체 — 규칙. 화면 없이도 돈다(test/core.cjs). 폭탄 하나(B)는 그대로 베낄 수 있는 자료라서, 힌트가 끝나면 하던 폭탄으로 되돌아간다.
     CORE.bomb({ mods: [[장치, 단]…], time, seed, know })   폭탄을 만든다. time 0 이면 심지에 불이 없다(연습). know 를 주면 지운 칸은 덜 나온다
     CORE.act(B, 몇째 장치, 할 일)                     { ok, why, facts, round, solved, won, boom } · 아무 일도 아니면 null
     CORE.tick(B, 초)                                  심지가 탄다. 다 타면 true
     CORE.next(B, 몇째 장치)                           다음에 할 바른 일과 까닭(힌트 · 길잡이 · 검사가 쓴다)
     CORE.plan(db) · CORE.grade(db, B)                 다음 폭탄에 달 것 · 끝난 폭탄으로 단과 시간을 고친다 */
const CORE = (() => {
  const { MER, POST, FAKE, SET, COND, HALF, KIND, elOf } = DATA;
  const K = {
    miss: 3,                                  // 실수가 이만큼이면 터진다
    hurry: .25,                               // 실수 하나마다 심지가 이만큼 더 빨리 탄다
    peek: 10,                                 // 지운 칸을 긁어 보면 줄어드는 시간(초)
    ink: 2,                                   // 설명서를 안 펴고 이만큼 맞히면 그 칸이 지워진다
    rest: .3,                                 // 지운 칸은 나올 몫이 이만큼으로 준다(1 이면 똑같이 나온다)
    secs: { thread: [60, 80, 105, 125], pin: [55, 75, 95, 105], lever: [65, 80, 90, 100], dial: [80, 95, 100, 110] },      // 장치마다 1 ~ 4단에 주는 시간(초). 여기에 pace 를 곱한다
    pace: { first: 1.5, min: .7, max: 1.9, easy: 1.6, mid: 1.25, hard: 1 },
  };
  const MODE = { fit: '맞춤', easy: '쉬움', mid: '보통', hard: '어려움' }, KEYS = ['thread', 'pin', 'lever', 'dial'];
  const roll = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const tools = R => { const int = n => Math.floor(R() * n), pick = a => a[int(a.length)], mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = int(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; }; const lot = (a, f) => { const w = a.map(f); let r = R() * w.reduce((x, y) => x + y, 0), i = 0; while (i < a.length - 1 && (r -= w[i]) >= 0) i++; return a[i]; }; return { R, int, pick, mix, lot }; };
  // 조사: 한자 이름 뒤에는 읽는 소리로 고른다
  const pp = (ko, a, b) => { const s = String(ko).replace(/[^가-힣]/g, ''), c = s ? (s.charCodeAt(s.length - 1) - 0xac00) % 28 : 0; return a === '으로' ? (c && c !== 8 ? a : b) : c ? a : b; };
  const J = (i, a, b) => MER[i].han + pp(MER[i].ko, a, b), names = set => set.map(i => MER[i].han).join(' · ');

  // ---------- 장치 만들기 ----------
  const GEN = {
    // 실: 1단은 끝만 꽂고, 2단부터 시작과 끝을 모두. 3단은 자리 이름이 없고 가짜 구멍이 있다. 4단은 이름표가 다른 말로 적힌다
    thread(lv, T) {
      const n = [3, 3, 4, 5][lv - 1], ms = [], f = m => T.need('t' + m) + (lv > 1 ? T.need('t' + MER[m].prev) : 0);
      if (lv === 1) T.mix([0, 1, 2, 3]).slice(0, 3).forEach(c => ms.push(T.lot([c, c + 4, c + 8], f))); else while (ms.length < n) ms.push(T.lot(MER.map(m => m.i).filter(m => !ms.includes(m)), f));
      return { cords: ms.map((m, j) => ({ m, a: lv === 1 ? MER[m].prev : null, b: null, tag: lv < 4 ? 'han' : j % 2 ? 'hour' : 'six' })), names: lv < 3, fake: lv > 2 };
    },
    // 침: 차례가 점점 길어진다. 2단부터 구멍 자리가 섞이고, 3단부터 다른 표가 섞인다
    pin(lv, T) {
      const plan = [[['hui', 1], ['hui', 2], ['hui', 3]], [['hui', 2], ['hui', 3], ['hui', 4]], [['hui', 3], ['gyo', 2], ['gyo', 3]], [['hui', 4], ['gyo', 3], ['hap', 3]]][lv - 1], order = {};
      Object.keys(SET).forEach(k => { const a = SET[k].list.map((_, i) => i); order[k] = lv === 1 ? a : T.mix(a); });
      let last = -1; const rounds = plan.map(([set, n]) => { const seq = []; while (seq.length < n) { last = T.lot(SET[set].list.map((_, i) => i).filter(i => i !== last && !seq.includes(i)), i => T.need(set + i)); seq.push(last); } return { set, seq }; });
      return { rounds, order, r: 0, n: 0, keep: lv === 1 };      // keep: 차례가 지워지지 않고 남아 있다
    },
    // 스위치: 1 · 2단은 표 차례 그대로, 3단부터 섞인다. 4단은 조건 둘을 겹친다
    lever(lv, T) {
      const from = t => T.lot(COND.filter(c => t.includes(c.t)), c => T.need(...condFacts(c))), qs = [], used = {}, add = q => { const k = q.id + (q.half || ''); if (used[q.id]) return false; used[q.id] = 1; qs.push(q); return !!k; };
      const kinds = [[['col'], ['six']], [['way'], ['gb', 'row']], [['org'], ['own', 'gb'], ['org']], [['org', 'row'], ['gb'], ['org', 'row']]][lv - 1];
      kinds.forEach((t, i) => { for (let g = 0; g < 60; g++) { const c = from(t); if (lv < 4 || i === 0) { if (add({ id: c.id })) return; continue; } const h = T.pick(HALF), n = c.set.filter(x => h.set.includes(x)).length; if (n && n < c.set.length && add({ id: c.id, half: h.id })) return; } });
      return { order: lv < 3 ? MER.map(m => m.i) : T.mix(MER.map(m => m.i)), qs, q: 0, up: MER.map(() => false) };
    },
    // 다이얼: 1단은 경락 이름을 그대로, 2단부터 폭탄에 새긴 시각으로 경락을 찾는다. 3단은 거기서 한 걸음 더(짝 · 다음), 4단은 바퀴 이름이 五行이나 主治로 적힌다
    dial(lv, T, hour) {
      const ask = lv === 1 ? 'm' : lv === 2 ? 'hour' : T.pick(['pair', 'next']), m = lv === 1 ? T.lot(MER.map(x => x.i), i => T.need(...[0, 1, 2, 3, 4].map(k => `s${i}_${k}`))) : lv === 2 ? hour : MER[hour][ask], kind = lv === 1 ? 'su' : lv === 4 ? 'su' : T.pick(['su', 'tk']), t = KIND[kind].t, n = KIND[kind].slot.length;
      const wheels = (lv === 4 ? T.mix([0, 1, 2, 3, 4]) : t[m].map((_, k) => k)).map(k => {
        const own = t[m].filter((_, j) => j !== k), out = MER.filter(x => x.i !== m).map(x => t[x.i][k]), faces = [t[m][k]], add = a => { if (faces.length < 5 && !faces.some(f => f[0] === a[0])) faces.push(a); };
        if (lv === 1) own.forEach(add); else { if (lv === 2) T.mix(own).slice(0, 2).forEach(add); if (lv > 2) add(T.pick(own)); T.mix(out).forEach(add); }
        const f = T.mix(faces), right = f.indexOf(faces[0]); return { k, faces: f, right, at: (right + 1 + T.int(f.length - 1)) % f.length, ok: false };
      });
      return { m, ask, kind, label: lv === 4 ? T.pick(['el', 'ill']) : 'slot', wheels, n };
    },
  };
  function bomb(o) {
    const T = tools(roll(o.seed || 1)), know = o.know || {}; T.need = (...ids) => ids.reduce((x, id) => x + ((know[id] || 0) >= K.ink ? K.rest : 1), 0) / ids.length; const hour = o.hour === undefined ? T.int(12) : o.hour;
    return { seed: o.seed, hour, time: o.time || 0, left: o.time || 0, free: !o.time, miss: 0, opened: 0, scraped: 0, won: false, boom: false, why: '', wrongs: [], mods: o.mods.map(([k, lv]) => Object.assign({ k, lv, done: false, miss: 0, looked: false, opened: 0 }, GEN[k](lv, T, hour))) };
  }

  // ---------- 하기 ----------
  const condOf = q => { const c = COND.find(x => x.id === q.id), h = q.half && HALF.find(x => x.id === q.half); return h ? { c, h, set: c.set.filter(i => h.set.includes(i)), say: `${c.say} 가운데 ${h.say}` } : { c, h: null, set: c.set, say: c.say }; };
  const condFacts = c => c.t === 'col' || c.t === 'six' ? c.set.map(i => 'm' + i) : ['c' + c.id];
  const wantPost = w => w.a === null ? MER[w.m].prev : w.m;
  const threadWhy = (w, p) => { const m = MER[w.m], fake = FAKE.find(f => f.i === p && (f.of === w.m && w.a !== null || f.of === m.prev && w.a === null)); return fake ? fake.why : w.a === null ? `${J(w.m, '은', '는')} ${POST[m.prev].say}에서 시작합니다. ${J(m.prev, '이', '가')} 넘겨주는 자리입니다` : `${J(w.m, '은', '는')} ${POST[w.m].say}에서 ${J(m.next, '으로', '로')} 넘어갑니다`; };
  const pinWhy = (set, i) => { const s = SET[set], r = s.list[i]; return `${set === 'gyo' ? r[0] + pp(r[1], '과', '와') + ' 통하는 혈' : set === 'hap' ? r[0] + '의 下合穴' : r[0] + pp(r[1], '이', '가') + ' 모이는 혈'}은 ${r[2]}입니다`; };
  const dialWhy = (D, w) => { const s = KIND[D.kind].slot[w.k], f = w.faces[w.right]; return `${MER[D.m].han}의 ${s[0]}${D.kind === 'su' ? '穴' : '穴'}은 ${f[0]}입니다`; };
  const askWhy = (B, D) => { const h = MER[B.hour], m = MER[D.m]; return D.ask === 'hour' ? `${h.hour}時는 ${h.han}의 때입니다` : D.ask === 'pair' ? `${h.hour}時는 ${h.han}의 때이고, ${h.han}의 表裏 짝은 ${m.han}입니다` : D.ask === 'next' ? `${h.hour}時는 ${h.han}의 때이고, ${h.han} 다음 경락은 ${m.han}입니다` : ''; };
  const DO = {
    thread(B, D, a) {
      const w = D.cords[a.c]; if (a.t !== 'plug' || !w || w.b !== null || (a.p > 11 && !D.fake)) return null; const want = wantPost(w), why = threadWhy(w, a.p), f = ['t' + want];
      if (a.p !== want) return { ok: false, why, facts: f };
      const end = w.a === null ? 'a' : 'b'; w[end] = a.p; return { ok: true, why, facts: f, end, step: true, solved: D.cords.every(x => x.b !== null) };
    },
    pin(B, D, a) {
      const r = D.rounds[D.r]; if (a.t !== 'press' || !r || D.order[r.set][a.h] === undefined) return null; const want = r.seq[D.n], why = pinWhy(r.set, want), facts = [r.set + want];
      if (D.order[r.set][a.h] !== want) { D.n = 0; return { ok: false, why, facts }; }
      D.n++; const round = D.n === r.seq.length; if (round) { D.n = 0; D.r++; } return { ok: true, why, facts, step: round, round, solved: D.r === D.rounds.length };
    },
    lever(B, D, a) {
      if (a.t === 'flip') { if (D.up[a.m] === undefined) return null; D.up[a.m] = !D.up[a.m]; return { ok: true, quiet: true, facts: [] }; }
      if (a.t !== 'pull') return null; const q = condOf(D.qs[D.q]), right = D.up.every((u, i) => u === q.set.includes(i)), why = `${q.say}: ${names(q.set)}${q.c.also && !q.h ? ` (${q.c.also})` : ''}`;
      if (!right) return { ok: false, why, facts: condFacts(q.c), bad: MER.map(m => m.i).filter(i => D.up[i] !== q.set.includes(i)) };
      D.q++; D.up = D.up.map(() => false); return { ok: true, why, facts: condFacts(q.c), step: true, round: true, solved: D.q === D.qs.length };
    },
    dial(B, D, a) {
      if (a.t === 'roll') { const w = D.wheels[a.w]; if (!w || w.ok) return null; w.at = (w.at + a.d + w.faces.length) % w.faces.length; return { ok: true, quiet: true, facts: [] }; }
      if (a.t !== 'open') return null; const bad = D.wheels.filter(w => w.at !== w.right), fid = w => (D.kind === 'su' ? 's' : 'u') + D.m + '_' + w.k, wrong = bad.map(fid);
      D.wheels.forEach(w => { if (w.at === w.right) w.ok = true; }); const good = D.wheels.filter(w => w.ok).length;
      // 하나도 안 맞으면 경락부터 잘못 짚은 것이다
      if (bad.length) return { ok: false, why: !good && D.ask !== 'm' ? askWhy(B, D) : dialWhy(D, bad[0]), facts: !good && D.ask !== 'm' ? ['o' + B.hour] : wrong, bad: bad.map(w => D.wheels.indexOf(w)), good };
      return { ok: true, why: `${MER[D.m].han}: ${KIND[D.kind].t[D.m].map(x => x[0]).join(' · ')}`, facts: D.wheels.map(fid).concat(D.ask === 'm' ? [] : ['o' + B.hour]), step: true, solved: true };
    },
  };
  function act(B, i, a) {
    const D = B.mods[i]; if (!D || D.done || B.won || B.boom) return null;
    const r = DO[D.k](B, D, a); if (!r) return null;
    if (r.ok) { r.seen = D.looked; if (r.step) D.looked = false; if (r.solved) { D.done = true; if (B.mods.every(x => x.done)) { B.won = true; r.won = true; } } return r; }
    D.miss++; B.miss++; B.wrongs.push({ k: D.k, why: r.why }); if (!B.free && B.miss >= K.miss) { B.boom = true; B.why = 'miss'; r.boom = true; }
    return r;
  }
  const speed = B => 1 + K.hurry * Math.min(B.miss, K.miss);
  function tick(B, dt) { if (!B.time || B.won || B.boom) return false; B.left -= dt * speed(B); if (B.left > 0) return false; B.left = 0; B.boom = true; B.why = 'time'; return true; }
  function open(B, i) { B.opened++; const D = B.mods[i]; if (D && !D.done) { D.looked = true; D.opened++; } }      // 설명서를 폈다. 그 장치에서 지금 묻는 것은 보고 푼 것으로 친다

  // ---------- 다음에 할 바른 일 ----------
  function next(B, i) {
    const D = B.mods[i]; if (!D || D.done) return null;
    if (D.k === 'thread') { const c = D.cords.findIndex(w => w.b === null), w = D.cords[c]; return { a: { t: 'plug', c, p: wantPost(w) }, why: threadWhy(w), end: w.a === null ? 'a' : 'b', fact: 't' + wantPost(w) }; }
    if (D.k === 'pin') { const r = D.rounds[D.r], x = r.seq[D.n]; return { a: { t: 'press', h: D.order[r.set].indexOf(x) }, why: pinWhy(r.set, x), fact: r.set + x }; }
    if (D.k === 'lever') { const q = condOf(D.qs[D.q]), m = MER.map(x => x.i).find(x => D.up[x] !== q.set.includes(x)); return m === undefined ? { a: { t: 'pull' }, why: `${q.say}: ${names(q.set)}`, q } : { a: { t: 'flip', m }, why: `${q.say}: ${names(q.set)}${q.c.also && !q.h ? ` (${q.c.also})` : ''}`, q }; }
    const j = D.wheels.findIndex(w => w.at !== w.right); if (j < 0) return { a: { t: 'open' }, why: '' };
    const w = D.wheels[j], n = w.faces.length, up = (w.right - w.at + n) % n; return { a: { t: 'roll', w: j, d: up <= n / 2 ? 1 : -1 }, why: dialWhy(D, w), left: Math.min(up, n - up) };
  }

  // ---------- 다음 폭탄 · 단 고치기 ----------
  const lvOf = (db, k) => Math.max(1, Math.min(4, 1 + Math.floor((db.xp[k] || 0) + 1e-6)));
  function plan(db, only) {
    const secs = (ms, pace) => Math.round(ms.reduce((s, [k, lv]) => s + K.secs[k][lv - 1], 0) * pace / 10) * 10;
    if (only) return { mods: [[only, db.mode === 'fit' ? lvOf(db, only) : { easy: 1, mid: 2, hard: 3 }[db.mode]]], time: 0, only };
    if (db.mode !== 'fit') { const lv = { easy: 1, mid: 2, hard: 3 }[db.mode], ms = KEYS.map(k => [k, lv]); return { mods: ms, time: secs(ms, K.pace[db.mode]) }; }
    const n = db.done, ms = KEYS.slice(0, Math.min(4, n + 1)).map(k => [k, lvOf(db, k)]); return { mods: ms, time: n ? secs(ms, db.pace) : 0 };      // 첫 폭탄은 장치 하나에 심지도 없다. 하나 풀 때마다 새 장치가 하나씩 붙는다
  }
  function grade(db, B, only) {
    const was = {}, now = {}; B.mods.forEach(D => { was[D.k] = lvOf(db, D.k); });
    if (db.mode === 'fit') {
      B.mods.forEach(D => { const g = D.done ? D.miss === 0 ? D.opened ? .4 : 1 : D.miss === 1 ? .1 : -.4 : D.miss ? -.5 : 0; db.xp[D.k] = Math.max(0, Math.min(3.9, (db.xp[D.k] || 0) + g)); });
      if (!only && B.time) { const k = B.left / B.time; db.pace = Math.max(K.pace.min, Math.min(K.pace.max, db.pace * (B.won ? k > .45 ? .9 : k > .2 ? .96 : 1 : B.why === 'time' ? 1.18 : 1.06))); }
      if (!only && B.won) db.done++;
    }
    B.mods.forEach(D => { now[D.k] = lvOf(db, D.k); }); return { was, now };
  }
  return { K, MODE, KEYS, bomb, act, tick, open, next, speed, plan, grade, lvOf, condOf, condFacts, wantPost, threadWhy, pinWhy, dialWhy, askWhy, names, pp, J };
})();
