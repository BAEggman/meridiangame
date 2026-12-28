/* 문과 문지기 — 규칙(화면 없이 돈다. node 에서 그대로 검사한다)
   임금(心)의 방까지 문이 아홉. 문마다 문지기가 둘 서 있고 하나는 남의 이름을 빌린 가짜다.
     ① 가려내기: 이름과 원문이 맞는 쪽이 진짜다. 가짜는 이름의 임자가 아니라 제 스승의 원문을 말한다. 틀리면 초롱이 하나 꺼진다(다 꺼지면 쫓겨난다)
     ② 정체 대기: 가짜가 한 말은 누구의 말인가. 넷(1단은 둘) 가운데 고른다
     ③ 암호 풀기: 이름을 빼앗긴 사람은 본디 무어라 했나. 그 원문의 빈 글자를 채우면 문이 열린다
   셋을 저마다 한 번에 도움 없이 맞히면 등불이 하나씩, 문 하나에 셋까지 켜진다.
   그래서 문 하나를 지날 때마다 주장 셋을 만난다: 진짜의 말(t) · 가짜가 한 말(z) · 이름을 빼앗긴 사람의 말(y). */
(function (root) {
  'use strict';
  const MJ = root.MJ = {};

  // 숫자는 여기 한 곳에만 둔다
  MJ.RULE = {
    gates: 9,             // 문의 수(구중궁궐)
    stage: [3, 6],        // 셋째 문까지 바깥 · 여섯째 문까지 가운데 · 그 뒤는 안쪽
    slots: [2, 3, 4],     // 암호에서 가리는 글자 수(속임의 세기 0 · 1 · 2)
    glyphs: 4,            // 암호의 빈칸 하나에 놓이는 글자 수
    back: 2,              // 틀린 주장은 이만큼 뒤의 문부터 다시 나온다
    run: 3,               // 진짜가 같은 쪽에 잇달아 서는 한도
  };
  // 난이도 세 단. 단마다 다른 것은 이 표에만 둔다. 2단이 난이도를 나누기 전의 규칙 그대로다
  //   lives  초롱 · pulses 한 판에 맥을 짚을 수 있는 횟수
  //   rule   바깥 · 가운데 · 안쪽 문에서 속임의 세기: 0 닮은 말을 안 씀 · 1 이름의 임자와 닮은 말만 안 씀 · 2 닮은 말을 즐겨 씀. 가리는 글자 수도 이것을 따른다
  //   fade   뜻과 물건: keep 늘 보임 · slow 넷째 문부터 뜻, 일곱째 문부터 물건을 가림 · bare 처음부터 가림. 원문과 독음은 언제나 보인다
  //   say    외우는 문장을 함께 보여 준다
  //   names  정체에서 놓이는 이름의 수 · hurt 정체를 틀려도 초롱이 꺼진다
  //   deep   둘째 · 셋째 원문: no 안 나옴 · met 그 궁의 임금을 이 단에서 한 번 만난 뒤에 · all 처음부터
  //   open   놀이 중에 뜻 · 물건 보기와 학설첩을 쓸 수 있다
  MJ.LEVELS = [
    { n: 1, name: '쉬움', lives: 5, pulses: 5, rule: [0, 0, 0], fade: 'keep', say: true, names: 2, hurt: false, deep: 'no', open: true },
    { n: 2, name: '보통', lives: 3, pulses: 3, rule: [0, 1, 2], fade: 'slow', say: false, names: 4, hurt: false, deep: 'met', open: true },
    { n: 3, name: '어려움', lives: 3, pulses: 1, rule: [2, 2, 2], fade: 'bare', say: false, names: 4, hurt: true, deep: 'all', open: false },
  ];
  MJ.TOP = MJ.LEVELS.length;
  MJ.level = lv => MJ.LEVELS[Math.max(1, Math.min(MJ.TOP, Math.round(+lv) || 2)) - 1];
  // 맞춤 난이도: 판의 끝을 보고 그 궁의 다음 단을 정한다. 등불을 up 개 이상 켜고 임금을 만나면 한 단 위로, 쫓겨나거나 등불이 down 개가 안 되면 한 단 아래로, 그 사이면 그대로
  MJ.FIT = { up: 20, down: 9 };
  MJ.adapt = (lv, r) => { const n = MJ.level(lv).n; return r.out || r.lamps < MJ.FIT.down ? Math.max(1, n - 1) : r.lamps >= MJ.FIT.up ? Math.min(MJ.TOP, n + 1) : n; };

  // 씨앗이 정해진 난수(같은 씨앗이면 같은 판)
  MJ.rng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const pickW = (rnd, items, w) => {
    const ws = items.map(w), sum = ws.reduce((x, y) => x + y, 0); let r = rnd() * sum;
    for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
    return items[items.length - 1];
  };
  const shuffle = (rnd, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

  // ---------- 자료 ----------
  // claims[i] = { id, t 주제, w 사람, ic 그림, tag 물건 이름, camp 편, lines[{ book, c [[글자, 독음] …], mean, slots[{ at, no }], say, link, note }] }
  MJ.load = data => {
    const D = MJ.D = { topics: data.topics, who: data.who, claims: data.claims.map((c, i) => Object.assign({ i }, c)), read: data.read, near: {} };
    data.near.forEach(([a, b]) => { (D.near[a] = D.near[a] || {})[b] = 1; (D.near[b] = D.near[b] || {})[a] = 1; });
    D.by = {}; D.claims.forEach(c => { D.by[c.id] = c; });
    D.topic = {}; D.topics.forEach(t => { D.topic[t.id] = t; });
    return D;
  };
  MJ.near = (a, b) => !!(MJ.D.near[a.id] && MJ.D.near[a.id][b.id]);
  MJ.stage = g => g <= MJ.RULE.stage[0] ? 0 : g <= MJ.RULE.stage[1] ? 1 : 2;
  // 무엇이 보이는가. 뜻 · 물건(그림과 이름). 원문과 독음은 언제나 보인다
  MJ.shows = (fade, g) => { const s = fade === 'keep' ? 0 : fade === 'bare' ? 2 : MJ.stage(g); return { mean: s === 0, prop: s < 2 }; };
  // stats[주장] = [본 횟수, 깨끗이 맞힌 횟수]. 틀렸던 주장 · 아직 못 본 주장이 더 자주 나온다
  MJ.weight = (stats, id) => { const s = stats && stats[id]; if (!s || !s[0]) return 2; return 1 + 2.5 * (1 - s[1] / s[0]); };

  // ---------- 한 판 ----------
  // topic: 'sb' · 'sc' · 'mm' · 'all'(섞어서). opt.lv 는 단(없으면 2). opt.deep 은 그 궁의 임금을 이 단에서 만난 적이 있는가: 그러면 사람마다 둘째 · 셋째 원문도 나온다
  MJ.run = (topic, seed, stats, opt) => {
    const o = opt || {}, L = MJ.level(o.lv), rnd = MJ.rng(seed), n = MJ.RULE.gates, D = MJ.D;
    // 섞은 판은 주장 수에 맞춰 주제를 나누되, 주제마다 두 번은 나온다
    let plan = Array(n).fill(topic);
    if (topic === 'all') {
      const cnt = D.topics.map(t => D.claims.filter(c => c.t === t.id).length), sum = cnt.reduce((a, b) => a + b, 0);
      plan = []; D.topics.forEach((t, i) => { for (let k = 0; k < Math.max(2, Math.round(n * cnt[i] / sum)); k++) plan.push(t.id); });
      while (plan.length > n) plan.pop(); while (plan.length < n) plan.push(D.topics[D.topics.length - 1].id);
      shuffle(rnd, plan);
    }
    return { topic, seed, rnd, stats: stats || {}, L, lv: L.n, deep: L.deep === 'all' || (L.deep === 'met' && !!o.deep),
      n, plan, camps: {}, gate: 0, lives: L.lives, pulses: L.pulses, lamps: 0, streak: 0, top: 0, phase: 'idle', cur: null, last: [], seen: {}, lined: {}, back: [], sides: [], out: false, log: [] };
  };

  // 편이 있는 주제(三焦)의 문패: 두 편이 번갈아, 같은 편이 셋 잇달아 나오지 않게
  function campOf(S, topic) {
    const cs = MJ.D.topic[topic].camps; if (!cs) return null;
    const h = S.camps[topic] || (S.camps[topic] = []), k = h.length;
    const c = k >= 2 && h[k - 1] === h[k - 2] ? cs.find(x => x.id !== h[k - 1]) : cs[Math.floor(S.rnd() * cs.length)];
    h.push(c.id); return c.id;
  }
  function lineOf(S, c) {
    let i = 0;
    if (S.deep && c.lines.length > 1) { const k = S.lined[c.id] || 0; i = (k + Math.floor(S.rnd() * (k ? 1 : c.lines.length))) % c.lines.length; }      // 처음에는 아무 줄, 그다음부터는 차례로
    S.lined[c.id] = i + 1; return i;
  }

  // 다음 문 앞에 선다
  MJ.next = S => {
    if (S.phase !== 'idle' || S.gate >= S.n) return null;
    const R = MJ.RULE, D = MJ.D, rnd = S.rnd, g = ++S.gate, st = MJ.stage(g), rs = S.L.rule[st], topic = S.plan[g - 1], camp = campOf(S, topic);
    const pool = D.claims.filter(c => c.t === topic), mine = camp ? pool.filter(c => c.camp === camp) : pool;
    const due = {}; S.back.forEach(b => { if (b.at <= g) due[b.id] = 1; });
    const w = c => MJ.weight(S.stats, c.id) * (due[c.id] ? 9 : 1) / Math.pow(1 + 2 * (S.seen[c.id] || 0), 2) * (S.last.indexOf(c.id) >= 0 ? .3 : 1);
    const t = pickW(rnd, mine, w);
    const y = pickW(rnd, mine.filter(c => c.w !== t.w), w);
    // 가짜의 말: 세기 0 은 닮은 말을 피하고(三焦는 다른 편의 말), 세기 2 는 닮은 말 · 같은 편의 말을 즐겨 쓴다
    const free = pool.filter(c => c.w !== t.w && c.w !== y.w);
    const tries = rs === 0 ? [c => !MJ.near(c, y) && (!camp || c.camp !== camp), c => !MJ.near(c, y), () => true] : rs === 1 ? [c => !MJ.near(c, y), () => true] : [() => true];
    let zs = []; for (const f of tries) { zs = free.filter(f); if (zs.length) break; }
    const z = pickW(rnd, zs, c => w(c) * (rs === 2 && (MJ.near(c, y) || (camp && c.camp === camp)) ? 3 : 1));
    // 이름표: 가짜의 정체 + 다른 셋(1단은 하나). 이름을 빼앗긴 사람과 옆의 진짜는 빼고, 세기가 0 · 1 이면 닮은 말을 한 사람도 뺀다
    const people = [], nz = c => MJ.near(c, z), alike = pool.filter(nz).map(c => c.w);
    const add = c => { if (c.w !== t.w && c.w !== y.w && c.w !== z.w && people.indexOf(c.w) < 0 && (rs === 2 || alike.indexOf(c.w) < 0)) people.push(c.w); };
    const others = shuffle(rnd, pool.slice());
    if (rs === 2) others.filter(nz).slice(0, 2).forEach(add);
    others.filter(c => !nz(c)).forEach(add);
    if (rs === 2) others.forEach(add);
    if (people.length < S.L.names - 1) shuffle(rnd, D.claims.filter(c => c.t !== topic)).forEach(add);
    const names = shuffle(rnd, [z.w].concat(people.slice(0, S.L.names - 1)));
    const k = S.sides.length, same = k >= R.run && S.sides.slice(-R.run).every(v => v === S.sides[k - 1]);
    const side = same ? (S.sides[k - 1] === 'l' ? 'r' : 'l') : (rnd() < .5 ? 'l' : 'r'); S.sides.push(side);
    const li = { t: lineOf(S, t), y: lineOf(S, y), z: lineOf(S, z) };
    // 암호: 이름을 빼앗긴 사람의 원문에서 앞에 적힌 글자부터 가리고, 읽는 차례대로 묻는다
    const Y = y.lines[li.y], n = R.slots[rs];
    const slots = Y.slots.slice(0, n).sort((a, b) => a.at - b.at).map(s => {
      const right = Y.c[s.at][0], no = shuffle(rnd, Array.from(s.no)).slice(0, R.glyphs - 1);
      return { at: s.at, right, picks: shuffle(rnd, [right].concat(no)), gone: [] };
    });
    [t, y, z].forEach(c => { S.seen[c.id] = (S.seen[c.id] || 0) + 1; });
    S.back = S.back.filter(b => !(b.at <= g && (b.id === t.id || b.id === y.id || b.id === z.id)));
    S.last = [t.id, y.id, z.id];
    S.phase = 'face';
    S.cur = { g, st, rs, topic, camp, t, y, z, li, side, names, slots, at: 0, picked: null, ok: null, named: null, nameOk: null, bad: 0, help: [false, false, false], pulse: false, lamp: [false, false, false] };
    return S.cur;
  };
  MJ.line = (c, role) => c[role].lines[c.li[role]];

  const again = (S, id) => { if (!S.back.some(b => b.id === id)) S.back.push({ id, at: S.gate + MJ.RULE.back }); };
  // ① 진짜를 고른다. side = 'l' · 'r'
  MJ.pick = (S, side) => {
    if (S.phase !== 'face' || (side !== 'l' && side !== 'r')) return null;
    const c = S.cur; c.picked = side; c.ok = side === c.side;
    if (c.ok) c.lamp[0] = !c.help[0]; else { S.lives--; again(S, c.t.id); again(S, c.y.id); }
    if (S.lives <= 0) { S.phase = 'open'; S.out = true; } else S.phase = 'mask';
    return { ok: c.ok, side: c.side, lamp: c.lamp[0], lives: S.lives, out: S.out };
  };
  // ② 가짜의 정체를 댄다. w = 사람. 3단에서는 여기서 틀려도 초롱이 꺼진다
  MJ.name = (S, w) => {
    if (S.phase !== 'mask' || S.cur.names.indexOf(w) < 0) return null;
    const c = S.cur; c.named = w; c.nameOk = w === c.z.w;
    if (c.nameOk) c.lamp[1] = !c.help[1]; else { again(S, c.z.id); if (S.L.hurt) S.lives--; }
    if (S.lives <= 0) { S.phase = 'open'; S.out = true; } else S.phase = 'lock';
    return { ok: c.nameOk, w: c.z.w, lamp: c.lamp[1], lives: S.lives, out: S.out };
  };
  // ③ 암호의 빈 글자를 채운다. i = 놓인 글자 넷 가운데 몇째
  MJ.key = (S, i) => {
    if (S.phase !== 'lock') return null;
    const c = S.cur, s = c.slots[c.at], ch = s.picks[i];
    if (ch === undefined || s.gone.indexOf(i) >= 0) return null;
    if (ch !== s.right) { s.gone.push(i); c.bad++; again(S, c.y.id); return { ok: false, ch, right: s.right, slot: c.at }; }
    s.done = true; c.at++;
    const done = c.at >= c.slots.length;
    if (done) { c.lamp[2] = !c.bad && !c.help[2]; S.phase = 'open'; }
    return { ok: true, ch, slot: c.at - 1, done, clean: !s.gone.length, lamp: c.lamp[2] };
  };
  // 도움: 'mean' 뜻과 물건 보기 · 'book' 학설첩(둘은 3단에 없다) · 'pulse' 맥 짚기(가려내기에서만 · 판마다 정해진 횟수). 지금 하는 일의 등불이 안 켜진다
  MJ.step = S => S.phase === 'face' ? 0 : S.phase === 'mask' ? 1 : S.phase === 'lock' ? 2 : -1;
  MJ.help = (S, kind) => {
    const k = MJ.step(S); if (k < 0 || (kind !== 'pulse' && !S.L.open)) return false;
    if (kind === 'pulse') { if (k !== 0 || S.cur.pulse || S.pulses <= 0) return false; S.pulses--; S.cur.pulse = true; }
    S.cur.help[k] = true; return true;
  };
  // 문으로 들어간다. 돌려주는 것: 'idle'(다음 문) · 'king'(임금 앞) · 'out'(쫓겨남)
  MJ.go = S => {
    if (S.phase !== 'open') return null;
    const c = S.cur, lit = c.lamp.filter(Boolean).length;
    S.lamps += lit; if (lit === 3) { S.streak++; S.top = Math.max(S.top, S.streak); } else S.streak = 0;
    S.log.push(c);
    S.phase = S.out ? 'out' : S.gate >= S.n ? 'king' : 'idle';
    return S.phase;
  };

  MJ.result = S => {
    const L = S.log, cnt = f => L.filter(f).length;
    return { lv: S.lv, gates: L.length, n: S.n, max: S.n * 3, lamps: S.lamps, pass: S.phase === 'king', out: S.out, right: cnt(c => c.ok), wrong: cnt(c => c.ok === false), named: cnt(c => c.nameOk), keyed: cnt(c => c.slots.length && c.at >= c.slots.length && !c.bad),
      full: cnt(c => c.lamp.every(Boolean)), top: S.top, helped: cnt(c => c.help.some(Boolean)), lives: S.lives };
  };
  // 판의 기록을 더한다. 주장마다 [본 횟수, 도움 없이 맞힌 횟수] · 벗긴 가면(정체를 도움 없이 맞힌 사람의 주장. 외우는 문장을 보고 둘 가운데 고르는 1단에서는 안 쌓인다)
  MJ.note = (db, S) => {
    const f = db.f || (db.f = {}), m = db.mask || (db.mask = {});
    const put = (id, ok) => { const a = f[id] || (f[id] = [0, 0]); a[0]++; if (ok) a[1]++; };
    S.log.forEach(c => {
      put(c.t.id, c.ok && !c.help[0]);
      if (c.named) put(c.z.id, c.nameOk && !c.help[1]);
      if (c.slots.length && c.at >= c.slots.length) put(c.y.id, !c.bad && !c.help[2]);
      if (c.nameOk && !c.help[1] && !S.L.say) m[c.z.id] = (m[c.z.id] || 0) + 1;
    });
    return db;
  };

  // ---------- 가상 손님(숫자를 맞추는 데 쓴다) ----------
  // o.p 주장 하나를 아는 확률 · o.pulse 모르면 맥을 짚는다(맥은 늘 맞게 읽는다) · o.read 모르는 주장이라도 함께 적힌 외우는 문장을 읽고 알아맞히는 확률(1단) · o.salt 아는 주장을 정하는 씨앗
  MJ.bot = (S, o, rnd) => {
    const h = s => { let x = 2166136261 ^ (o.salt || 0); for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } x ^= x >>> 13; x = Math.imul(x, 0x5bd1e995); x ^= x >>> 15; return (x >>> 0) / 4294967296; };
    const knows = c => o.p >= 1 || h(c.id) < o.p, reads = c => S.L.say && !!c.lines[0].say.length && rnd() < (o.read || 0);
    let guard = 0;
    while (S.phase !== 'king' && S.phase !== 'out' && guard++ < 2000) {
      const c = S.cur;
      if (S.phase === 'idle') { MJ.next(S); continue; }
      if (S.phase === 'face') {
        let know = knows(c.t) || knows(c.y) || knows(c.z) || reads(c.t) || reads(c.y);      // 셋 가운데 하나만 알아도 가려진다
        if (!know && o.pulse && MJ.help(S, 'pulse')) know = true;
        MJ.pick(S, know ? c.side : (rnd() < .5 ? 'l' : 'r')); continue;
      }
      if (S.phase === 'mask') { MJ.name(S, knows(c.z) || reads(c.z) ? c.z.w : c.names[Math.floor(rnd() * c.names.length)]); continue; }
      if (S.phase === 'lock') {
        const s = c.slots[c.at], left = s.picks.map((_, i) => i).filter(i => s.gone.indexOf(i) < 0);
        MJ.key(S, knows(c.y) || reads(c.y) ? s.picks.indexOf(s.right) : left[Math.floor(rnd() * left.length)]); continue;
      }
      if (S.phase === 'open') MJ.go(S);
    }
    return MJ.result(S);
  };
})(typeof window !== 'undefined' ? window : globalThis);
