// 진단 스무고개 규칙 검사(앞 아홉 장. 六經 한 판은 test/six.cjs) + 가상 의원으로 균형 재기
//   node test/core.test.cjs [하루 수]        규칙 검사
//   node test/core.test.cjs sim [하루 수]    가상 의원 표
const fs = require('fs'), path = require('path');
const HERE = path.join(__dirname, '..');
require(path.join(HERE, 'src', 'core.js'));
const GG = globalThis.GG, data = JSON.parse(fs.readFileSync(path.join(HERE, 'data.json'), 'utf8'));
const D = GG.load(data), R = GG.RULE, NINE = D.chapters.filter(ch => !ch.six);      // 여기서는 앞 아홉 장만 본다
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); if (bad.length < 30) console.log('  ✗ ' + msg); } };
const key = a => a.slice().sort().join('|');

if (process.argv[2] === 'sim') {
  const N = +process.argv[3] || 400;
  const row = (ch, style, p) => {
    let profit = 0, pass = 0, closed = 0, asked = 0, pts = 0, right = 0, out = 0;
    for (let d = 0; d < N; d++) {
      const rnd = GG.rng(9000 + d * 17 + ch.i * 131 + Math.round(p * 100)), know = new Set(ch.cases.filter(() => rnd() < p).map(c => c.i));
      const S = GG.day(ch.i, 1000 + d, null, {});
      while (S.phase !== 'end') { GG.bot(S, know, rnd, style); GG.next(S); }
      const r = GG.result(S); profit += r.profit; pass += r.pass ? 1 : 0; closed += r.closed ? 1 : 0; out += r.beads === 0 ? 1 : 0;
      S.log.forEach(l => { asked += l.asked; pts++; right += l.ok ? 1 : 0; });
    }
    return `${(profit / N).toFixed(1).padStart(6)} ${(pass / N * 100).toFixed(0).padStart(4)}% ${(closed / N * 100).toFixed(0).padStart(4)}% ${(asked / pts).toFixed(1).padStart(5)} ${(right / pts * 100).toFixed(0).padStart(4)}% ${(out / N * 100).toFixed(0).padStart(4)}%`;
  };
  console.log('장            의원              벌이   통과  문닫음  물음  맞힘  구슬 바닥');
  NINE.forEach(ch => {
    [['ask', 1], ['ask', .8], ['ask', .6], ['ask', .4], ['why', 1], ['why', .6], ['all', 1], ['guess', 1]].forEach(([st, p]) => console.log(`${(ch.title + ' '.repeat(12)).slice(0, 10)} ${(st + ' ' + Math.round(p * 100) + '%').padEnd(10)} ${row(ch, st, p)}`));
  });
  process.exit(0);
}

const DAYS = +process.argv[2] || 200;
// ---------- 자료 ----------
ok(D.buckets.length === 12, '칸은 열둘');
ok(NINE.length === 9 && D.chapters.length === 11 && D.chapters[9].six && D.chapters[10].all, '장은 아홉 + 六經 한 판 + 總臨床 한 판(맨 뒤)');
NINE.forEach(ch => {
  ok(ch.cases.length >= 4, ch.title + ': 서랍이 넷 이상');
  ch.cases.forEach(c => {
    ok(c.signs.length >= 1, `${ch.title} ${c.main}: 증상이 있다`);
    ok(c.rx.every(x => D.ko[x]), `${ch.title} ${c.main}: 처방 한글 이름이 있다`);
    ok(c.signs.every(s => D.ko[s] && D.signs[s] && D.signs[s].length), `${ch.title} ${c.main}: 증상마다 한글 이름과 칸이 있다`);
    ok(c.why.concat(c.cure, c.dis).every(x => D.ko[x]), `${ch.title} ${c.main}: 병증 · 치법 · 병 이름에 한글이 있다`);
    const all = new Set(); D.buckets.forEach(b => c.cells[b.id].forEach(s => all.add(s)));
    ok(all.size === c.signs.length && c.signs.every(s => all.has(s)), `${ch.title} ${c.main}: 칸에 든 증상 = 증상 전부`);
    ok(c.why.length + c.cure.length > 0, `${ch.title} ${c.main}: 스승이 알려 줄 것(병증이나 치법)이 있다`);
    if (ch.free) ok(c.dis.length >= 1, `${ch.title} ${c.main}: 병 이름이 있다`);
  });
  for (let a = 0; a < ch.cases.length; a++) for (let b = a + 1; b < ch.cases.length; b++) {
    const A = ch.cases[a], B = ch.cases[b], same = !ch.free || A.dis.some(d => B.dis.indexOf(d) >= 0);
    if (same) ok(GG.diff(ch, a, b).length > 0, `${ch.title}: ${A.main} 과 ${B.main} 은 어느 칸에서든 갈린다`);
    ok(key(GG.diff(ch, a, b).map(x => x.b)) === key(GG.diff(ch, b, a).map(x => x.b)), `${ch.title}: 갈리는 칸은 어느 쪽에서 봐도 같다`);
  }
  ok(new Set(ch.cases.map(c => c.main)).size === ch.cases.length, ch.title + ': 서랍 이름이 겹치지 않는다');
});
Object.keys(D.signs).forEach(s => ok(D.signs[s].every(b => b in D.bi), s + ': 아는 칸에만 든다'));
ok(Object.keys(D.signs).filter(s => /脈/.test(s)).every(s => key(D.signs[s]) === 'maek'), '맥을 말하는 증상은 맥 칸에만');
ok(JSON.stringify(data).indexOf('sheets') < 0 && JSON.stringify(data).length < 60000, '자료에 교재 쪽 글이 없고 작다');

// ---------- 맥 소리 ----------
const P = GG.pulse;
ok(P([]).plain && P(['頭痛']).plain, '맥 증상이 없으면 보통 맥');
ok(P(['脈浮緊']).depth < .2 && P(['脈浮緊']).tight === 1, '浮緊: 얕고 팽팽');
ok(P(['脈浮緩']).depth < .2 && P(['脈浮緩']).tight === 0 && P(['脈浮緩']).bpm < 72, '浮緩: 얕고 느슨하고 느리다');
ok(P(['脈沈遲有力']).depth > .8 && P(['脈沈遲有力']).bpm < 60 && P(['脈沈遲有力']).g > 1, '沈遲有力: 깊고 느리고 세다');
ok(P(['脈洪大']).g > 1.3, '洪大: 크다');
ok(P(['脈微欲絶']).faint && P(['脈微欲絶']).g < .4 && P(['脈細欲絶']).faint, '欲絶: 끊어질 듯');
ok(P(['脈沈細數']).bpm > 100 && P(['脈沈細數']).g < 1 && P(['脈沈細數']).depth > .8, '沈細數: 깊고 가늘고 빠르다');
ok(P(['脈結代']).skip > 0 && P(['脈沈結']).skip > 0 && !P(['脈浮']).skip, '結 代: 거른다');
ok(P(['脈弦']).string && P(['脈浮滑']).roll, '弦 은 줄 · 滑 은 구른다');
Object.keys(D.signs).filter(s => /脈/.test(s)).forEach(s => { const p = P([s]); ok(!p.plain && p.bpm >= 40 && p.bpm <= 120 && p.g > 0 && p.depth >= 0 && p.depth <= 1 && p.tight >= 0 && p.tight <= 1, s + ': 맥 소리 값이 범위 안'); });

// ---------- 하루 ----------
NINE.forEach(ch => {
  for (let d = 0; d < DAYS; d++) {
    const seed = 77 + d * 13 + ch.i * 1009, rnd = GG.rng(seed ^ 0x5bd1), free = d % 5 === 0, S = GG.day(ch.i, seed, null, { freeBook: free });
    const S2 = GG.day(ch.i, seed, null, { freeBook: free });
    ok(JSON.stringify(S.queue) === JSON.stringify(S2.queue), '같은 씨앗이면 같은 하루');
    const len0 = S.queue.length;
    ok(len0 === Math.min(R.day, Math.max(4, ch.cases.length + 2)), '하루 환자 수');
    ok(S.queue.every((q, i) => ch.cases[q.c] && !q.again && (!i || S.queue[i - 1].c !== q.c)), '줄: 있는 서랍 · 같은 환자가 연달아 안 옴');
    if (ch.cases.length >= len0) ok(new Set(S.queue.map(q => q.c)).size === len0, '서랍이 넉넉하면 하루에 같은 환자가 두 번 안 옴');
    ok(S.beads === R.beads && S.coins === 0 && S.rep === R.rep && S.phase === 'ask', '시작: 구슬 스무 알 · 평판');
    let guard = 0, backs = 0;
    while (S.phase !== 'end' && guard++ < 40) {
      const t = GG.truth(S), cur = S.cur, v0 = GG.chart(S);
      ok(D.buckets.every(b => v0[b.id].open === !!cur.asked[b.id] && (v0[b.id].open ? key(v0[b.id].signs) === key(t.cells[b.id]) : !v0[b.id].signs.length)), '차트: 물은 칸만 보인다');
      // 묻기
      const order = D.buckets.map(b => b.id).sort(() => rnd() - .5), k = Math.floor(rnd() * 5);
      for (let i = 0; i < k; i++) {
        const b = order[i], can = GG.canAsk(S, b), before = S.beads, r = GG.ask(S, b);
        ok(can === (r !== null), '물을 수 있는가 = 물어진다');
        if (r) { ok(r.cost === R.ask && S.beads === before - R.ask && key(r.signs) === key(t.cells[b]), '묻기: 구슬 하나 · 그 칸의 증상 전부'); ok(GG.ask(S, b) === null && S.beads === before - R.ask, '같은 칸은 두 번 못 묻는다'); }
        else ok(S.beads === before && (!!cur.asked[b] || before < R.ask), '못 묻는 때: 이미 물었거나 구슬이 없다');
      }
      if (rnd() < .25) { const can = GG.canWhy(S), before = S.beads, r = GG.why(S); if (can) { ok(r.cost === R.why && S.beads === before - R.why && key(r.why) === key(t.why) && key(r.cure) === key(t.cure) && cur.helped, '스승: 구슬 셋 · 병증과 치법'); ok(GG.why(S) === null && S.beads === before - R.why, '스승께는 한 번만'); } else ok(r === null && S.beads === before && (cur.why || before < R.why), '스승께 못 여쭙는 때'); }
      if (rnd() < .25) { const cost = GG.bookCost(S), can = GG.canBook(S), before = S.beads, was = cur.book, r = GG.book(S); ok(cost === (free || was ? 0 : R.book), '의서 값: 첫날과 이미 편 뒤는 거저'); if (can) { ok(r.cost === cost && S.beads === before - cost && cur.helped, '의서: 구슬이 준다'); ok(GG.bookCost(S) === 0, '한 번 편 의서는 그 환자 동안 거저'); } else ok(r === null && before < cost, '의서를 못 펴는 때'); }
      ok(S.beads >= 0, '구슬은 0 아래로 안 간다');
      // 처방
      const right = rnd() < .7, di = right ? cur.c : (cur.c + 1 + Math.floor(rnd() * (ch.cases.length - 1))) % ch.cases.length;
      const before = S.coins, st0 = S.streak, rep0 = S.rep, helped = cur.helped, again = cur.again, qlen = S.queue.length, beads = S.beads;
      const res = GG.pick(S, di);
      ok(res && res.ok === (di === cur.c) && S.phase === 'verdict' && GG.pick(S, di) === null && S.beads === beads, '처방은 한 번 · 구슬은 안 든다');
      ok(GG.ask(S, order[11]) === null && GG.why(S) === null && GG.book(S) === null, '판정 뒤에는 묻지 못한다');
      if (res.ok) {
        ok(S.streak === st0 + (helped ? 0 : 1), '혼자 맞혀야 연속이 오른다');
        ok(res.bonus === (helped ? 0 : Math.min(R.combo, Math.max(0, S.streak - 1))), '연속 덤');
        ok(res.earn === (again ? R.again : R.fee) + res.bonus && S.coins === before + res.earn && S.rep === rep0 && !res.back && !res.diff.length, '맞힘: 약값 + 덤');
      } else {
        ok(S.streak === 0 && S.rep === rep0 - 1 && S.coins === before && res.earn === 0, '틀림: 평판 하나 · 연속 끊김 · 벌이 없음');
        ok(res.diff.length > 0 || (ch.free && !res.truth.dis.some(x => res.picked.dis.indexOf(x) >= 0)), '틀리면 갈리는 칸을 알려 준다');
        ok(res.back === (!again && S.rep > 0) && S.queue.length === qlen + (res.back ? 1 : 0), '덧난 환자는 한 번만 다시 온다');
        if (res.back) { backs++; const q = S.queue[S.queue.length - 1]; ok(q.again && q.c === cur.c && key(Object.keys(q.asked)) === key(Object.keys(cur.asked)) && q.why === cur.why, '다시 온 환자: 기록이 남아 있다'); }
      }
      ok(res.over === (S.rep <= 0 || S.pos + 1 >= S.queue.length), '끝 알림');
      const ph = GG.next(S);
      ok(ph === (res.over ? 'end' : 'ask'), '다음 환자 또는 끝');
      if (ph === 'ask') { ok(S.cur.again === S.queue[S.pos].again && S.cur.helped === S.cur.again && S.cur.picked === -1, '새 환자: 다시 온 환자는 도움 받은 것으로 친다'); if (S.cur.again) ok(key(Object.keys(S.cur.asked)) === key(Object.keys(S.queue[S.pos].asked)), '다시 온 환자: 물어 둔 칸이 열려 있다'); else ok(!Object.keys(S.cur.asked).length && !S.cur.why, '처음 온 환자: 차트가 비어 있다'); }
    }
    ok(S.phase === 'end' && guard < 40 && GG.next(S) === 'end', '하루가 끝난다');
    const r = GG.result(S);
    ok(S.queue.length === len0 + backs && r.seen === S.log.length && r.seen <= S.queue.length, '본 환자 수');
    ok(r.beads === R.beads - r.used && r.used === S.log.reduce((a, l) => a + l.spent, 0), '구슬 = 스무 알 − 쓴 것');
    ok(S.coins === r.fees + r.bonus && r.left === (r.closed ? 0 : r.beads * R.left) && r.profit === r.fees + r.bonus + r.left, '벌이 = 약값 + 덤 + 남은 구슬(문 닫은 날은 구슬을 안 쳐 준다)');
    ok(r.cured + r.wrong === r.seen && r.closed === (S.rep <= 0) && r.wrong === R.rep - S.rep, '셈이 맞는다');
    ok(r.pass === (!r.closed && r.profit >= R.pass), '통과 기준');
    const st = GG.note({}, S); ok(Object.values(st.rx).reduce((a, s) => a + s[0], 0) === r.first && Object.values(st.rx).reduce((a, s) => a + s[1], 0) === r.firstOk, '기록: 처음 온 환자만 센다');
  }
  // 다 아는 의원은 싸게 물어서 언제나 맞힌다(= 물음으로 늘 가려낼 수 있다) · 구슬이 모자라지 않는다
  for (let d = 0; d < Math.min(DAYS, 60); d++) {
    const S = GG.day(ch.i, 5000 + d, null, {}), rnd = GG.rng(d + 3), know = new Set(ch.cases.map(c => c.i));
    while (S.phase !== 'end') { const res = GG.bot(S, know, rnd, 'ask'); ok(res.ok, `${ch.title}: 다 아는 의원이 ${res.truth.main} 을 맞힌다`); GG.next(S); }
    const r = GG.result(S); ok(!r.closed && r.wrong === 0 && r.pass, `${ch.title}: 다 아는 의원은 통과한다 (${r.profit}냥)`);
  }
});
// 틀렸던 처방이 더 자주 온다
{
  const ch = D.chapters[1], miss = ch.cases[3].main, cnt = [0, 0];
  for (let d = 0; d < 400; d++) { const a = GG.day(1, d + 1, null, {}), b = GG.day(1, d + 1, { rx: Object.fromEntries(ch.cases.map(c => [ch.id + '/' + c.main, c.main === miss ? [4, 0] : [4, 4]])) }, {}); cnt[0] += a.queue.filter(q => q.c === 3).length; cnt[1] += b.queue.filter(q => q.c === 3).length; }
  ok(cnt[1] > cnt[0] * 1.2, `틀렸던 처방이 더 자주 온다 (${cnt[0]} → ${cnt[1]})`);
}
// ---------- 난이도 다섯 단 · 맞춤 난이도 ----------
{
  const B = D.buckets.map(b => b.id);
  ok(GG.LEVELS.length === 5 && GG.TOP === 5 && GG.LEVELS.every((L, i) => L.n === i + 1), '난이도는 다섯 단');
  { const T = GG.level(5); ok(!T.cand && !T.free && T.why === R.why && T.book === R.book && T.rep === R.rep, '맨 윗단은 본디 규칙'); }
  ok(GG.level(undefined).n === 5 && GG.level(0).n === 5 && GG.level(9).n === 5 && GG.level('2').n === 2 && GG.level(-3).n === 1, '단을 안 주면 맨 윗단 · 범위 밖은 끝 단으로');
  for (let i = 1; i < 5; i++) { const a = GG.LEVELS[i - 1], b = GG.LEVELS[i]; ok((a.cand || 99) <= (b.cand || 99) && a.free >= b.free && a.why <= b.why && a.book <= b.book && a.rep >= b.rep, `${a.n}단은 ${b.n}단보다 어렵지 않다`); }
  NINE.forEach(ch => {
    for (let lv = 1; lv <= 5; lv++) for (let d = 0; d < Math.min(DAYS, 40); d++) {
      const seed = 31 + d * 7 + ch.i * 501, L = GG.level(lv), S = GG.day(ch.i, seed, null, { lv }), T5 = GG.day(ch.i, seed, null, {});
      ok(S.lv === lv && S.rep === L.rep && S.beads === R.beads, `${lv}단: 평판 · 구슬`);
      ok(key(S.queue.map(q => String(q.c))) === key(T5.queue.map(q => String(q.c))) && S.queue.every((q, i) => q.c === T5.queue[i].c), '어느 단이든 같은 씨앗이면 같은 환자가 같은 차례로 온다');
      const want = L.cand ? Math.min(L.cand, ch.cases.length) : ch.cases.length;
      S.queue.forEach(q => {
        const t = ch.cases[q.c], cand = q.cand || ch.cases.map(c => c.i);
        ok(cand.length === want && cand.indexOf(q.c) >= 0 && new Set(cand).size === cand.length && cand.every((x, i) => !i || cand[i - 1] < x), `${lv}단: 약장에 서랍 ${want}개 · 맞는 서랍이 들어 있다 · 덱 차례`);
        const free = Object.keys(q.asked);
        ok(free.length === Math.min(L.free, B.filter(b => t.cells[b].length).length) && free.every(b => t.cells[b].length > 0), `${lv}단: 거저 열린 칸 ${L.free} · 증상이 있는 칸만`);
        if (q.cand && q.cand.length < ch.cases.length) { const near = Math.min(...ch.cases.filter(c => c.i !== q.c).map(c => GG.diff(ch, q.c, c.i).length)); ok(q.cand.some(i => i !== q.c && GG.diff(ch, q.c, i).length === near), '가장 닮은 서랍 하나는 늘 나온다'); }
      });
      // 한 환자: 거저 열린 칸은 구슬이 안 들고 다시 못 묻는다 · 스승과 의서 값 · 약장에 없는 서랍은 못 연다
      const b0 = S.beads, fr = Object.keys(S.cur.asked);
      ok(fr.every(b => GG.chart(S)[b].open && !GG.canAsk(S, b) && GG.ask(S, b) === null) && S.beads === b0, '거저 열린 칸');
      const w = GG.why(S); ok(w && w.cost === L.why && S.beads === b0 - L.why && GG.whyCost(S) === L.why, `${lv}단: 스승 값 ${L.why}`);
      ok(GG.bookCost(S) === L.book, `${lv}단: 의서 값 ${L.book}`); GG.book(S); ok(S.beads === b0 - L.why - L.book && GG.bookCost(S) === 0, '의서를 한 번 내면 다시는 거저');
      const out = ch.cases.find(c => GG.cands(S).indexOf(c) < 0);
      if (out) ok(GG.pick(S, out.i) === null && S.phase === 'ask', '약장에 없는 서랍은 못 연다');
      // 틀리면 다시 올 때도 같은 서랍이 나온다
      const wrong = GG.cands(S).find(c => c.i !== S.cur.c), c0 = S.cur.cand, res = GG.pick(S, wrong.i);
      ok(!res.ok && S.rep === L.rep - 1 && (!res.back || S.queue[S.queue.length - 1].cand === c0), '틀림: 평판 하나 · 다시 올 때 같은 서랍');
      // 장부에 단이 남는다(남은 환자는 맞는 서랍을 바로 연다)
      GG.next(S); while (S.phase !== 'end') { GG.pick(S, S.cur.c); GG.next(S); }
      const r = GG.result(S); ok(r.lv === lv && r.wrong === 1 && r.wrong === L.rep - S.rep, '장부에 단이 남는다');
      // 다 아는 의원은 어느 단에서나 다 맞히고 통과한다
      const S2 = GG.day(ch.i, seed, null, { lv }), rnd = GG.rng(d + 5), know = new Set(ch.cases.map(c => c.i));
      while (S2.phase !== 'end') { const r2 = GG.bot(S2, know, rnd, 'ask'); ok(r2.ok, `${lv}단 ${ch.title}: 다 아는 의원이 맞힌다`); GG.next(S2); }
      ok(GG.result(S2).pass, `${lv}단 ${ch.title}: 다 아는 의원은 통과한다`);
    }
  });
  // 맞춤: 통과하면 한 단 위 · 문을 닫거나 통과 기준의 반을 못 벌면 한 단 아래 · 그 사이면 그대로 · 끝 단에서 멈춘다
  const half = R.pass * GG.FIT.down;
  ok(GG.adapt(1, { pass: true, closed: false, profit: 70 }) === 2 && GG.adapt(4, { pass: true, profit: 60 }) === 5 && GG.adapt(5, { pass: true, profit: 99 }) === 5, '맞춤: 통과하면 한 단 오른다(맨 윗단에서 멈춤)');
  ok(GG.adapt(3, { pass: false, closed: true, profit: 55 }) === 2 && GG.adapt(3, { pass: false, closed: false, profit: half - 1 }) === 2 && GG.adapt(1, { pass: false, closed: true, profit: 0 }) === 1, '맞춤: 문을 닫거나 반을 못 벌면 한 단 내린다(1단에서 멈춤)');
  ok(GG.adapt(3, { pass: false, closed: false, profit: half }) === 3 && GG.adapt(3, { pass: false, closed: false, profit: R.pass - 1 }) === 3, '맞춤: 그 사이면 그대로');
  // 쉬운 단일수록 덜 아는 의원이 더 번다(가상 의원 60% · 장마다 평균)
  NINE.forEach(ch => {
    const avg = lv => { let p = 0; const N = 120; for (let d = 0; d < N; d++) { const rnd = GG.rng(400 + d * 3 + ch.i), know = new Set(ch.cases.filter(() => rnd() < .6).map(c => c.i)), S = GG.day(ch.i, 2000 + d, null, { lv }); while (S.phase !== 'end') { GG.bot(S, know, rnd, 'ask'); GG.next(S); } p += GG.result(S).profit; } return p / N; };
    const a = [1, 2, 3, 4, 5].map(avg);
    ok(a[0] > a[1] && a[1] >= a[2] - 1 && a[2] >= a[3] - 1 && a[3] >= a[4] - 1 && a[0] > a[4] + 10, `${ch.title}: 아랫단일수록 벌이가 는다 (${a.map(x => x.toFixed(0)).join(' · ')})`);
  });
}
console.log(bad.length ? `core 실패 ${bad.length}개 / 확인 ${n}개` : `core ok · 확인 ${n}개`);
process.exit(bad.length ? 1 : 0);
