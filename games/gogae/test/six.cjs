// 진단 스무고개 「六經 한 판」 검사: 자료(시렁 · 길 · 잘못 다스림 · 提綱) → 규칙 → 화면(책상 · 휴대폰) → 가짜 컨트롤러.   node test/six.cjs [하루 수]
const fs = require('fs'), path = require('path');
const HERE = path.join(__dirname, '..');
require(path.join(HERE, 'src', 'core.js'));
const GG = globalThis.GG, data = JSON.parse(fs.readFileSync(path.join(HERE, 'data.json'), 'utf8'));
const D = GG.load(data), R = GG.RULE, X = D.six, ch = D.chapters.find(c => c.six), CI = ch.i;
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); if (bad.length < 40) console.log('  ✗ ' + msg); } };
const key = a => a.slice().sort().join('|');
const DAYS = +process.argv[2] || 150;

// ---------- 자료 ----------
const ORDER = ['ty', 'ym', 'sy', 'ti', 'si', 'gy'], PAIR = { ty: 'si', ym: 'ti', sy: 'gy' };      // 六經 차례 · 表裏
ok(X.shelves.map(s => s.id).join() === 'ty,bz,sy,ym,ti,si,gy', '시렁 일곱: 太陽 · 變證 · 少陽 · 陽明 · 太陰 · 少陰 · 厥陰');
ok(X.shelves.filter(s => s.yy === '陽').length === 4 && X.shelves.filter(s => s.yy === '陰').map(s => s.id).join() === 'ti,si,gy', '三陽 쪽 넷(變證 포함) · 三陰 쪽 셋');
ok(ch.cases.length === 43 && ch.cases.length === D.chapters.slice(0, 5).reduce((a, c) => a + c.cases.length, 0), '서랍 43 = 상한 다섯 장의 합');
D.chapters.slice(0, 5).forEach(c5 => c5.cases.forEach(c => ok(ch.cases.filter(x => x.main === c.main && key(x.signs) === key(c.signs)).length === 1, `${c.main}: 옛 장의 서랍이 증상 그대로 한 번 들어 있다`)));
ok(ch.cases.every(c => X.si[c.shelf] !== undefined), '서랍마다 시렁이 있다');
ok(new Set(ch.cases.map(c => c.key)).size === 43 && ch.cases.filter(c => c.main === '吳茱萸湯').map(c => c.shelf).sort().join() === 'gy,ym', '기록 열쇠는 겹치지 않는다(吳茱萸湯 은 陽明 · 厥陰에 하나씩)');
for (let a = 0; a < ch.cases.length; a++) for (let b = a + 1; b < ch.cases.length; b++) if (ch.cases[a].shelf === ch.cases[b].shelf) ok(GG.diff(ch, a, b).length > 0, `${ch.cases[a].main} 과 ${ch.cases[b].main}: 같은 시렁 안에서 갈린다`);
const GANG = { ty: '其脈浮 頭項强痛 而惡寒', bz: '', sy: '口苦 咽乾 目眩', ym: '胃家實', ti: '腹滿而吐 食不下 自利益甚 時腹自痛 若下之 必胸下結硬', si: '脈微細 但欲寐', gy: '消渴 氣上撞心 心中疼熱 飢而不欲食 食則吐蛔 下之利不止' };
X.shelves.forEach(s => { ok(s.gang.join(' ') === GANG[s.id], s.han + ': 提綱 이 개론 179쪽의 구절 · 차례 그대로'); ok(s.gang.every(g => D.ko[g]), s.han + ': 提綱 구절에 한글 읽기가 있다'); });
const WAYS = X.ways.map(w => w.han);
ok(['循經傳', '越經傳', '表裏傳', '傳經', '合病', '倂病', '兩感', '直中', '本經自發'].every(w => WAYS.indexOf(w) >= 0), '길 이름: 循經傳 · 越經傳 · 表裏傳 · 傳經 · 合病 · 倂病 · 兩感 · 直中 · 本經自發 이 다 있다');
const wayOf = (f, t) => PAIR[f] === t ? '表裏傳' : ORDER.indexOf(t) === ORDER.indexOf(f) + 1 ? '循經傳' : ORDER.indexOf(t) > ORDER.indexOf(f) + 1 ? '越經傳' : '';
X.routes.forEach(r => {
  ok(WAYS.indexOf(r.way) >= 0 && X.cause[r.cause] && r.more && r.src && r.c.length, r.id + ': 길 이름 · 까닭 · 속내 · 근거 · 서랍이 있다');
  ok(r.c.every(i => ch.cases[i].shelf === r.to), r.id + ': 서랍이 다 그 시렁의 것이다');
  ok(/총강|개론|傷寒論/.test(r.src), r.id + ': 근거가 교재 쪽이나 傷寒論 조문이다');
  if (r.from.length === 1 && r.from[0] !== r.to && ORDER.indexOf(r.from[0]) >= 0 && ORDER.indexOf(r.to) >= 0 && wayOf(r.from[0], r.to)) ok(r.way === wayOf(r.from[0], r.to), `${r.id}: ${r.from[0]} → ${r.to} 의 이름은 ${wayOf(r.from[0], r.to)}`);
  if (r.way === '直中') ok(!r.from.length && GG.shelf(r.to).yy === '陰', r.id + ': 直中 은 앞선 병 없이 三陰으로');
  if (r.way === '本經自發') ok(!r.from.length && (r.to === 'ym' || r.to === 'sy'), r.id + ': 本經自發 은 앞선 병 없이 陽明 · 少陽으로');
  if (r.way === '合病' || r.way === '倂病' || r.way === '兩感') ok(r.from.length >= 2, r.id + ': 合病 · 倂病 · 兩感 은 두 經 이상');
  if (r.way === '兩感') ok(r.from.some(f => GG.shelf(f).yy === '陽') && r.from.some(f => GG.shelf(f).yy === '陰'), r.id + ': 兩感 은 陽經 + 陰經');
});
ch.cases.forEach(c => ok(X.routes.some(r => r.c.indexOf(c.i) >= 0), c.main + ': 오는 길이 하나는 있다'));
{ // 같은 까닭이라도 갈 곳이 여럿이어야 陰陽으로 가르는 맛이 있다
  const to = k => new Set(X.routes.filter(r => r.cause === k && r.from.join() === 'ty').map(r => r.to));
  ok(to('sweat').has('ym') && to('sweat').has('si') && to('sweat').has('ty'), '太陽病 過汗: 陽明 · 少陰 · 太陽(蓄水)으로 갈린다');
  ok(to('purge').has('bz') && to('purge').has('ti') && to('purge').has('ty'), '太陽病 誤下: 變證(結胸 · 痞) · 太陰 · 太陽(喘)으로 갈린다');
  ok(to('late').has('sy') && to('late').has('ym'), '太陽病 失治: 少陽 · 陽明으로 갈린다');
  const self = new Set(X.routes.filter(r => r.cause === 'self').map(r => GG.shelf(r.to).yy)); ok(self.has('陽') && self.has('陰'), '앞선 병 없이: 本經自發(陽)과 直中(陰)으로 갈린다');
}
X.mis.forEach(m => {
  ok(m.truth.length && m.picked.length && m.to.length === m.way.length && m.cause && m.more && m.src, m.id + ': 빠진 것이 없다');
  ok(m.truth.concat(m.picked).every(i => ch.cases[i].shelf === m.shelf) && !m.truth.some(i => m.picked.indexOf(i) >= 0), m.id + ': 본디 환자와 잘못 연 서랍이 같은 시렁에 있고 겹치지 않는다');
  ok(m.to.every(i => m.truth.indexOf(i) < 0), m.id + ': 옮아간 병은 본디 병과 다르다');
  m.to.forEach((i, k) => { const t = ch.cases[i].shelf, f = m.shelf === 'bz' ? 'ty' : m.shelf; if (t !== f && t !== 'bz' && wayOf(f, t)) ok(m.way[k] === wayOf(f, t), `${m.id}: ${m.shelf} → ${t} 의 이름`); else ok(m.way[k] === '變證', `${m.id}: 같은 經 안이나 變證 시렁으로 가면 變證`); });
});
ok(X.mis.filter((m, i) => X.mis.some((o, j) => j > i && o.shelf === m.shelf && o.truth.some(t => m.truth.indexOf(t) >= 0) && o.picked.some(p => m.picked.indexOf(p) >= 0))).length === 0, '잘못 다스림 표: 같은 (환자, 서랍)에 두 줄이 걸리지 않는다');
ok(JSON.stringify(data).indexOf('sheets') < 0 && JSON.stringify(data).length < 60000, '자료에 교재 쪽 글이 없고 작다');

// ---------- 하루 짜기 ----------
for (let lv = 1; lv <= 5; lv++) for (let d = 0; d < DAYS; d++) {
  const S = GG.day(CI, 500 + d * 7 + lv, null, { lv }), L = GG.level(lv);
  ok(S.six && S.queue.length === R.day, '하루 환자 일곱');
  S.queue.forEach(q => {
    const t = ch.cases[q.c], r = X.routes[q.note.r];
    ok(r && r.c.indexOf(q.c) >= 0, '쪽지의 길이 그 환자의 길이다');
    ok(q.note.show === (L.note === 'both' ? 'both' : q.note.show) && ['both', 'way', 'cause'].indexOf(q.note.show) >= 0 && (L.note === 'both' || q.note.show !== 'both'), '쪽지에 적히는 것이 단에 맞다');
    ok(q.seats.indexOf(t.shelf) >= 0 && q.seats.length === (L.seat || 7), '六經 판의 자리 수가 단에 맞고 맞는 자리가 들어 있다');
    ok(GG.noteFits(q.note).indexOf(r) >= 0, '쪽지에 맞는 길에 제 길이 들어 있다');
    if (q.seats.length < 7) { const fit = Array.from(new Set(GG.noteFits(q.note).map(o => o.to).filter(s => s !== t.shelf))); ok(fit.filter(s => q.seats.indexOf(s) >= 0).length === Math.min(fit.length, q.seats.length - 1), '자리를 줄일 때 쪽지로 못 가르는 자리를 먼저 남긴다'); }
    const inShelf = ch.cases.filter(c => c.shelf === t.shelf).length;
    ok(q.cand ? q.cand.indexOf(q.c) >= 0 && q.cand.every(i => ch.cases[i].shelf === t.shelf) && q.cand.length === L.cand : !L.cand || L.cand >= inShelf, '약장의 서랍은 그 시렁 안에서 고른다');
  });
}
{ const a = GG.day(CI, 77, null, { lv: 2 }), b = GG.day(CI, 77, null, { lv: 5 }); ok(a.queue.map(q => q.c).join() === b.queue.map(q => q.c).join(), '같은 씨앗이면 어느 단이든 같은 환자가 같은 차례로 온다'); }
{ let w = 0, c = 0; for (let d = 0; d < 400; d++) GG.day(CI, 9 + d, null, { lv: 5 }).queue.forEach(q => { q.note.show === 'way' ? w++ : c++; }); ok(w > 1000 && c > 1000, '윗단: 까닭만 적힌 쪽지와 길 이름만 적힌 쪽지가 반반'); }

// ---------- 經 짚기 ----------
{
  const S = GG.day(CI, 31, null, { lv: 5 }), t = GG.truth(S), mine = GG.shelf(t.shelf);
  ok(GG.cands(S).length === 0 && GG.pick(S, S.cur.c) === null && S.phase === 'ask', '經을 짚기 전에는 서랍이 없고 열 수도 없다');
  const near = X.shelves.find(s => s.id !== t.shelf && s.yy === mine.yy), far = X.shelves.find(s => s.yy !== mine.yy);
  let r = GG.seat(S, near.id); ok(r && !r.ok && r.yy && r.cost === R.seat && S.beads === R.beads - R.seat && S.rep === S.L.rep, '陰陽은 맞고 經이 틀리면 구슬 하나');
  ok(GG.seat(S, near.id) === null && S.beads === R.beads - R.seat, '틀린 자리는 다시 못 짚는다');
  r = GG.seat(S, far.id); ok(r && !r.ok && !r.yy && r.cost === R.seatFar && S.beads === R.beads - R.seat - R.seatFar, '陰陽부터 틀리면 구슬 둘');
  r = GG.seat(S, t.shelf); ok(r.ok && !r.peek && S.cur.shelf === t.shelf && S.coins === 0, '맞으면 시렁이 열린다(틀린 뒤라 덤은 없다)');
  ok(key(GG.cands(S).map(c => c.i)) === key(ch.cases.filter(c => c.shelf === t.shelf).map(c => c.i)), '열린 시렁의 서랍만 나온다');
  ok(GG.seat(S, far.id) === null && GG.pick(S, ch.cases.find(c => c.shelf !== t.shelf).i) === null, '열린 뒤에는 다른 자리를 못 짚고 다른 시렁의 서랍도 못 연다');
  const res = GG.pick(S, S.cur.c); ok(res.ok && res.earn === R.fee, '맞히면 약값');
}
{
  const S = GG.day(CI, 32, null, { lv: 5 }); let r = GG.seat(S, GG.truth(S).shelf);
  ok(r.ok && r.peek === R.peek && S.coins === R.peek && S.peek === R.peek, '구슬을 안 쓰고 한 번에 짚으면 덤');
  GG.pick(S, S.cur.c); GG.next(S); GG.ask(S, 'hanyeol'); r = GG.seat(S, GG.truth(S).shelf); ok(r.ok && !r.peek, '칸을 물은 뒤에는 덤이 없다');
  const S2 = GG.day(CI, 32, null, { lv: 5 }); S2.beads = 0; const t = GG.truth(S2), wrong = X.shelves.filter(s => s.id !== t.shelf).map(s => s.id);
  r = GG.seat(S2, wrong[0]); ok(!r.ok && r.cost === 0 && r.lost && S2.rep === S2.L.rep - 1 && !r.closed, '구슬이 없을 때 틀리면 평판을 잃는다');
  GG.seat(S2, wrong[1]); r = GG.seat(S2, wrong[2]); ok(r.closed && S2.rep === 0 && S2.phase === 'verdict' && GG.next(S2) === 'end' && GG.result(S2).closed && !GG.result(S2).pass, '평판을 다 잃으면 문을 닫는다');
}
// ---------- 잘못 다스리면 병이 옮아간다 ----------
X.mis.forEach(m => m.truth.forEach(ti => {
  let S = null;
  for (let seed = 1; seed < 4000 && !S; seed++) { const T = GG.day(CI, seed, null, { lv: 5 }); if (T.queue[0].c === ti) S = T; }
  if (!S) { ok(false, `${m.id}: ${ch.cases[ti].main} 이 첫 환자인 날을 못 찾음`); return; }
  GG.seat(S, m.shelf); const len = S.queue.length, res = GG.pick(S, m.picked[0]), q = S.queue[S.queue.length - 1];
  ok(!res.ok && res.back && res.turn && S.queue.length === len + 1 && q.again && q.note.mis && m.to.indexOf(q.c) >= 0, `${m.id} ${ch.cases[ti].main} ← ${ch.cases[m.picked[0]].main}: 병이 옮아가 다시 온다`);
  ok(Object.keys(q.asked).length === 0 && q.seats.length === 7 && q.note.mis.from.join() === m.shelf && q.note.mis.to === ch.cases[q.c].shelf && q.note.mis.by === ch.cases[m.picked[0]].main, m.id + ': 옮아간 환자는 차트가 비어 있고, 쪽지에 내가 연 서랍과 앞 經이 적힌다');
  while (S.pos < S.queue.length - 1) { GG.seat(S, GG.truth(S).shelf); GG.pick(S, S.cur.c); GG.next(S); }
  if (S.phase === 'verdict') GG.next(S);
  const v = GG.noteView(S); ok(S.cur.again && v.mine && v.show === 'both' && v.way && v.cause === m.cause, m.id + ': 다시 온 환자의 쪽지에 까닭과 길 이름이 다 적힌다');
  let r = GG.seat(S, GG.truth(S).shelf); ok(r.ok && !r.peek, m.id + ': 다시 온 환자는 덤이 없다');
  r = GG.pick(S, S.cur.c); ok(r.ok && r.earn === R.again && r.bonus === 0, m.id + ': 다시 온 환자의 약값');
  const len2 = S.queue.length; ok(len2 === len + 1, m.id + ': 옮아간 환자는 한 번만 온다');
}));
{ // 표에 없는 잘못은 예전처럼 같은 환자가 덧나서 다시 온다
  let S = null, di = -1;
  for (let seed = 1; seed < 500 && !S; seed++) { const T = GG.day(CI, seed, null, { lv: 5 }), t = GG.truth(T); const o = ch.cases.find(c => c.shelf === t.shelf && c.i !== t.i && !X.mis.some(m => m.truth.indexOf(t.i) >= 0 && m.picked.indexOf(c.i) >= 0)); if (o) { S = T; di = o.i; } }
  const c0 = S.cur.c; GG.ask(S, 'han'); GG.seat(S, GG.truth(S).shelf); const res = GG.pick(S, di), q = S.queue[S.queue.length - 1];
  ok(!res.ok && res.back && !res.turn && q.c === c0 && q.again && q.asked.han && !q.note.mis, '표에 없는 잘못: 같은 환자가 덧나서 다시 온다(물은 칸은 남는다)');
}
// ---------- 提綱 가리기 ----------
for (let d = 0; d < DAYS; d++) {
  const S = GG.day(CI, 900 + d, null, { lv: 5 }), seen = {}; let earned = 0;
  while (S.phase !== 'end') {
    const t = GG.truth(S); ok(!GG.gangDue(S), '판정 전에는 提綱 가리기가 없다');
    GG.seat(S, t.shelf); GG.pick(S, S.cur.c);
    const due = GG.gangDue(S); ok(due === (!!GG.shelf(t.shelf).gang.length && !seen[t.shelf]), '그날 그 經의 첫 환자 뒤에만(變證 시렁은 없음)');
    if (due) {
      const g = GG.gangOpen(S), sh = GG.shelf(t.shelf); seen[t.shelf] = 1;
      ok(key(g.items.filter(x => x.yes).map(x => x.t)) === key(sh.gang), '그 經의 提綱 구절이 다 나온다');
      ok(g.items.filter(x => !x.yes).length >= 2 && g.items.filter(x => !x.yes).every(x => sh.gang.indexOf(x.t) < 0 && sh.gang.indexOf(x.t.replace(/饑/g, '飢')) < 0), '提綱 이 아닌 것이 둘 이상 섞이고, 提綱 과 같은 글자인 증상은 안 섞인다');
      ok(g.items.filter(x => !x.yes && x.of).every(x => GG.shelf(x.of).gang.indexOf(x.t) >= 0) && g.items.filter(x => !x.yes && !x.of).every(x => t.signs.indexOf(x.t) >= 0), '섞인 것은 다른 經의 提綱 이거나 이 환자의 증상이다');
      ok(new Set(g.items.map(x => x.t)).size === g.items.length, '같은 구절이 두 번 안 나온다');
      ok(!GG.gangDue(S) && GG.gangOpen(S) === null, '한 환자에 한 번');
      const right = g.items.map((x, i) => x.yes ? i : -1).filter(i => i >= 0), c0 = S.coins;
      const a = GG.gangAnswer(S, d % 3 ? right : right.slice(1).concat(g.items.findIndex(x => !x.yes)));
      ok(a.done && a.ok === !!(d % 3) && S.coins === c0 + (d % 3 ? R.gang : 0) && GG.gangAnswer(S, right) === null, '다 맞혀야 덤 · 답은 한 번');
      earned += a.earn;
    }
    GG.next(S);
  }
  const r = GG.result(S);
  ok(r.gang === earned && r.peek === R.peek * R.day && r.profit === r.fees + r.bonus + r.left + r.peek + r.gang && S.coins === r.fees + r.bonus + r.peek + r.gang, '장부: 벌이 = 약값 + 연속 덤 + 남은 구슬 + 한눈 덤 + 提綱 덤');
}
// ---------- 가상 의원 ----------
[5, 3, 1].forEach(lv => {
  let pass = 0, miss = 0, wrong = 0;
  for (let d = 0; d < DAYS; d++) {
    const rnd = GG.rng(4000 + d), know = new Set(ch.cases.map(c => c.i)), S = GG.day(CI, 2000 + d, null, { lv }); let g = 0;
    while (S.phase !== 'end' && g++ < 40) { GG.bot(S, know, rnd, 'ask'); miss += Object.keys(S.cur.tried).length; GG.next(S); }
    const r = GG.result(S); pass += r.pass ? 1 : 0; wrong += r.wrong;
  }
  ok(pass === DAYS && miss === 0 && wrong === 0, `${lv}단: 다 아는 의원은 經도 처방도 안 틀리고 늘 통과한다`);
});
{ let pass = 0; for (let d = 0; d < DAYS; d++) { const rnd = GG.rng(5000 + d), S = GG.day(CI, 3000 + d, null, { lv: 5 }); let g = 0; while (S.phase !== 'end' && g++ < 60) { GG.bot(S, new Set(), rnd, 'guess'); GG.next(S); } pass += GG.result(S).pass ? 1 : 0; } ok(pass < DAYS * .05, '5단: 아무것도 모르고 찍으면 못 넘긴다'); }
console.log(bad.length ? `six 규칙 실패 ${bad.length}개 / 확인 ${n}개` : `six 규칙 ok · 확인 ${n}개`);
if (process.env.CORE_ONLY) process.exit(bad.length ? 1 : 0);

// ---------- 화면 ----------
const { chromium, devices } = require('playwright');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
async function run(browser, kind) {
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage(), errs = [], P = m => `[${kind}] ${m}`;
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  const T = s => page.$eval(s, e => e.textContent), N = async s => (await page.$$(s)).length;
  const st = () => page.evaluate(() => { const S = window.GOGAE.G.S, t = S && S.cur ? GG.truth(S) : null; return S ? { phase: S.phase, c: t && t.i, shelf: t && t.shelf, yy: t && GG.shelf(t.shelf).yy, open: S.cur && S.cur.shelf, beads: S.beads, coins: S.coins, rep: S.rep, pos: S.pos, q: S.queue.length, show: S.cur && S.cur.note.show, way: S.cur && GG.noteView(S).way, n: t ? GG.cands(S).length : 0, inShelf: t ? GG.chapter(S).cases.filter(c => c.shelf === t.shelf).length : 0, gang: GG.gangDue(S) } : null; });
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const gangAll = async right => { const yes = await page.evaluate(() => window.GOGAE.G.S.cur.gang.items.map((x, i) => x.yes ? i : -1).filter(i => i >= 0)); for (const i of right ? yes : yes.slice(1)) await page.click(`#gangChips [data-g="${i}"]`); await page.click('#btnGang'); };

  await page.goto('file://' + PAGE + '?fast=1&lv=5&seed=41');
  ok(await page.$eval('#chapters li:first-child', e => e.classList.contains('six') && /六經 한 판/.test(e.textContent) && /시렁 7 · 서랍 43/.test(e.textContent)), P('처음 화면 맨 앞에 六經 한 판'));
  await page.click('[data-bookch="9"]');
  ok(await N('#ovBody .book.ways tr') >= 9 && /表裏傳/.test(await T('#ovBody')) && /提綱 口苦 咽乾 目眩/.test(await T('#ovBody')) && await N('#ovBody .roads li') === await page.evaluate(() => GG.D.six.routes.length), P('의서: 길 이름 풀이 · 시렁마다 提綱 · 오는 길'));
  await page.click('#ovBody [data-act="close"]');
  await page.click('[data-ch="9"]'); let s = await st();
  ok(!(await page.$eval('#hist', e => e.hidden)) && await N('#seats .seat') === 7 && await N('#drawers .drawer') === 0 && /經을 짚는다/.test(await T('#cabNote')), P('病歷 쪽지 · 六經 판 일곱 자리 · 서랍은 아직 없다'));
  ok(s.show === 'way' ? /\?/.test(await T('#hist .now')) && !(await N('#hist .cz')) && (await T('#hist .wy b')) === s.way : (await T('#hist .wy b')) === '?' && await N('#hist .cz') === 1, P('쪽지에는 까닭과 길 이름 가운데 하나만 적힌다(윗단)'));
  ok(await fits(), P('옆으로 넘치지 않는다'));
  const far = await page.evaluate(() => { const S = window.GOGAE.G.S, y = GG.shelf(GG.truth(S).shelf).yy; return GG.D.six.shelves.find(x => x.yy !== y).id; });
  await page.click(`[data-seat="${far}"]`); let s2 = await st();
  ok(s2.beads === s.beads - 2 && !s2.open && /陰陽부터 다르다/.test(await T('#cabNote')) && await page.$eval(`[data-seat="${far}"]`, e => e.disabled && e.classList.contains('x')) && (await T('#beadN')) === String(s2.beads), P('陰陽부터 틀린 자리: 구슬 둘 · 가위표 · 알림'));
  await page.click(`[data-seat="${s.shelf}"]`); s2 = await st();
  ok(s2.open === s.shelf && await N('#drawers .drawer') === s.inShelf && await page.$eval(`[data-seat="${s.shelf}"]`, e => e.classList.contains('on')) && (await T('#hist .wy b')) === s.way && await N('#hist .cz') === 1 && !/\?/.test(await T('#hist .now')), P('맞는 자리: 그 시렁의 서랍이 열리고 쪽지의 가려진 것이 마저 적힌다'));
  await page.click('[data-b="maek"]'); ok((await st()).beads === s2.beads - 1, P('시렁이 열린 뒤에도 칸을 물을 수 있다'));
  await page.click(`[data-d="${s.c}"]`); await page.waitForSelector('#btnNext');
  ok(/온 길/.test(await T('#slipBody')) && /속내/.test(await T('#slipBody')) && new RegExp(s.way).test(await T('#slipBody .road')) && /총강|개론|傷寒論/.test(await T('#slipBody .src')), P('판정 쪽지에 온 길 · 길 이름 풀이 · 속내 · 근거'));
  s2 = await st();
  if (s2.gang) {
    ok(/提綱 가리기/.test(await T('#btnNext')), P('提綱 가리기가 있으면 단추에 적힌다'));
    await page.click('#btnNext'); ok(await N('#gangChips .chip') >= 3 && !(await page.$eval('#ov', e => e.hidden)), P('提綱 가리기 창'));
    await page.keyboard.press('Escape'); ok(!(await page.$eval('#ov', e => e.hidden)), P('提綱 가리기 창은 제 단추로만 닫힌다'));
    await gangAll(true); const s3 = await st();
    ok(s3.coins === s2.coins + 2 && /다 맞혔다/.test(await T('#gangOut')) && /之爲病/.test(await T('#gangOut')) && await N('#gangChips .chip.yes[aria-pressed="true"]') === await N('#gangChips .chip.yes') && await N('#gangChips .chip.miss') === 0 && (await T('#coinN')) === String(s3.coins), P('다 맞히면 +2냥 · 提綱 원문'));
    await page.click('#btnGang'); ok((await st()).pos === 1 && await page.$eval('#ov', e => e.hidden), P('다음 환자로'));
  } else await page.click('#btnNext');
  // 잘못 다스려 본다: 표에 걸리는 환자가 나올 때까지 맞히다가, 걸리면 일부러 그 서랍을 연다
  let turned = false, missed = false;
  for (let g = 0; g < 14; g++) {
    s = await st(); if (!s || s.phase !== 'ask') break;
    const m = await page.evaluate(() => { const S = window.GOGAE.G.S, t = GG.truth(S), mm = !S.cur.again && GG.D.six.mis.find(m => m.shelf === t.shelf && m.truth.indexOf(t.i) >= 0); return mm ? mm.picked.filter(i => !S.cur.cand || S.cur.cand.indexOf(i) >= 0)[0] : -1; });
    const again = await page.evaluate(() => !!window.GOGAE.G.S.cur.note.mis);
    if (again) ok(/병이 옮아가 다시 옴/.test(await T('#whoText')) && /내가 연/.test(await T('#hist .cz')) && (await T('#hist .wy b')) !== '?', P('옮아간 환자: 꼬리표 · 쪽지에 내가 연 서랍과 길 이름'));
    await page.click(`[data-seat="${s.shelf}"]`);
    const bad1 = !turned && m >= 0;
    await page.click(`[data-d="${bad1 ? m : s.c}"]`); await page.waitForSelector('#btnNext');
    if (bad1) { turned = true; ok(/잘못 다스림/.test(await T('#slipBody')) && /병이 옮아갔다/.test(await T('#slipFoot')) && (await st()).q === s.q + 1, P('잘못 다스리면: 무슨 잘못인지 · 병이 옮아갔다 · 환자가 하나 는다')); }
    if ((await st()).gang) { await page.click('#btnNext'); if (!missed) { missed = true; await gangAll(false); ok(/다 맞히지는 못했다/.test(await T('#gangOut')) && await N('#gangChips .chip.miss') === 1, P('提綱 을 하나 놓치면 덤이 없고 놓친 것이 표시된다')); } else await gangAll(true); await page.click('#btnGang'); }
    else await page.click('#btnNext');
    if (!(await page.$eval('#ov', e => e.hidden))) break;
  }
  ok(turned && missed, P('하루 안에 잘못 다스림과 提綱 놓침을 한 번씩 해 봤다'));
  ok(await page.evaluate(() => window.GOGAE.G.ovId === 'end') && await N('#ldSix') === 1 && await N('#ovBody [data-act="nextch"]') === 0, P('하루 마감: 한눈 덤 · 提綱 덤 줄이 있고 다음 장 단추는 없다'));
  const r = await page.evaluate(() => GG.result(window.GOGAE.G.S)), dbv = await page.evaluate(() => JSON.parse(localStorage.getItem('gogae.v1')));
  ok((await T('#ldSum')) === String(r.profit) && (await T('#ldSix')) === String(r.peek + r.gang) && dbv.ch.six.days === 1 && dbv.ch.six.best === r.profit, P('장부의 합 · 기록'));
  ok(await fits(), P('마감 창도 옆으로 넘치지 않는다'));
  await page.click('#ovBody [data-act="home"]'); ok(/1일 · 최고/.test(await T('#chapters li.six')), P('처음 화면에 기록이 보인다'));
  // 아랫단: 자리가 줄고 쪽지에 둘 다 적힌다
  await page.goto('file://' + PAGE + '?fast=1&lv=1&seed=41&ch=six');
  ok(await N('#seats .seat.out') === 4 && await N('#seats .seat:not([disabled])') === 3 && (await T('#hist .wy b')) !== '?' && await N('#hist .cz') === 1, P('1단: 자리 셋만 · 쪽지에 까닭과 길 이름 둘 다'));
  s = await st(); await page.click(`[data-seat="${s.shelf}"]`); ok(await N('#drawers .drawer') === Math.min(3, s.inShelf), P('1단: 서랍 셋'));
  // 구슬이 없을 때 틀리면 평판이 깎이고, 다 잃으면 문을 닫는다
  await page.goto('file://' + PAGE + '?fast=1&lv=5&seed=43&ch=six');
  await page.evaluate(() => { window.GOGAE.G.S.beads = 0; }); s = await st();
  const wrongs = await page.evaluate(() => { const t = GG.truth(window.GOGAE.G.S).shelf; return GG.D.six.shelves.map(x => x.id).filter(x => x !== t); });
  await page.click(`[data-seat="${wrongs[0]}"]`); ok((await st()).rep === s.rep - 1 && /평판 −1/.test(await T('#cabNote')), P('구슬이 없으면 평판이 깎인다'));
  await page.click(`[data-seat="${wrongs[1]}"]`); await page.click(`[data-seat="${wrongs[2]}"]`);
  ok((await st()).phase === 'verdict' && /문을 닫는다/.test(await T('#slipFoot')) && /하루 마감/.test(await T('#btnNext')), P('평판을 다 잃으면 문을 닫는다'));
  await page.click('#btnNext'); ok(/문을 닫았다/.test(await T('#ldVerdict')), P('문 닫은 날의 마감'));
  // 옛 장은 그대로다: 六經 판도 쪽지도 없다
  await page.goto('file://' + PAGE + '?fast=1&lv=5&seed=41&ch=0');
  ok(await page.$eval('#seats', e => e.hidden) && await page.$eval('#hist', e => e.hidden) && await N('#drawers .drawer') === 9, P('옛 장에는 六經 판과 쪽지가 없다'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 2).join(' / ')));
  await ctx.close();
}
// ---------- 가짜 컨트롤러: 經을 짚고 서랍을 열고 提綱 가리기까지 ----------
async function pad(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errs = [], P = m => `[pad] ${m}`;
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; });
  await page.goto('file://' + PAGE + '?fast=1&lv=5&seed=41&ch=six');
  const BTN = { L: 4, R: 5, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0 };
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const press = async k => { await hold(BTN[k], true); await step(20); await hold(BTN[k], false); await step(20); };
  const cur = () => page.evaluate(() => PD.key);
  // 한 줄씩 훑어 want 자리를 찾아간다(줄 끝에서 더 가면 줄 처음으로 돌아온다)
  const go = async want => { for (let row = 0; row < 8; row++) { const seen = new Set(); for (let i = 0; i < 14; i++) { const k = await cur(); if (k === want) return true; if (seen.has(k)) break; seen.add(k); await press('right'); } await press('down'); } return (await cur()) === want; };
  await page.evaluate(() => { window.__pads = [{ id: 'Pro Controller (STANDARD GAMEPAD)', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
  await step(20); await step(400);
  ok(/^c-/.test(await cur()), P('처음에는 차트의 칸을 짚는다'));
  await press('R'); ok(/^s-/.test(await cur()), P('R: 六經 판으로'));
  const S0 = await page.evaluate(() => { const S = window.GOGAE.G.S, t = GG.truth(S); return { shelf: t.shelf, c: t.i }; });
  ok(await go('s-' + S0.shelf), P('방향 단추로 맞는 자리까지 간다'));
  await press('A');
  ok(await page.evaluate(() => window.GOGAE.G.S.cur.shelf) === S0.shelf && /^d\d+/.test(await cur()), P('A: 시렁이 열리고 짚은 자리가 서랍으로 옮겨 간다'));
  ok(await go('d' + S0.c), P('방향 단추로 맞는 서랍까지 간다'));
  await press('A'); await page.waitForSelector('#btnNext'); await step(20);
  ok(await page.evaluate(() => window.GOGAE.G.S.phase) === 'verdict' && (await cur()) === '#btnNext', P('A: 서랍을 열면 판정 · 다음 단추를 짚는다'));
  await press('A'); await step(20);
  if (await page.evaluate(() => window.GOGAE.G.ovId === 'gang')) {
    ok((await cur()) === '#btnGang', P('提綱 가리기 창: 「다 골랐다」를 짚는다'));
    await press('B'); ok(await page.evaluate(() => window.GOGAE.G.ovId === 'gang'), P('B 로는 안 닫힌다'));
    const first = await page.evaluate(() => 'g' + window.GOGAE.G.S.cur.gang.items.findIndex(x => x.yes));
    await press('up'); let found = false; for (let row = 0; row < 5 && !found; row++) { const seen = new Set(); for (let i = 0; i < 14; i++) { const k = await cur(); if (k === first) { found = true; break; } if (seen.has(k)) break; seen.add(k); await press('right'); } if (!found) await press('up'); }
    ok(found, P('방향 단추로 구절에 닿는다'));
    await press('A'); ok(await page.$eval(`#gangChips [data-k="${first}"]`, e => e.getAttribute('aria-pressed') === 'true'), P('A: 구절을 고른다'));
    for (let i = 0; i < 6 && (await cur()) !== '#btnGang'; i++) await press('down');
    await press('A'); await step(20); ok(await page.evaluate(() => window.GOGAE.G.S.cur.gang.done) && (await cur()) === '#btnGang', P('A: 답을 내면 다음 단추를 짚는다'));
    await press('A'); await step(20);
  }
  ok(await page.evaluate(() => window.GOGAE.G.S.pos) === 1 && await page.$eval('#ov', e => e.hidden), P('다음 환자'));
  ok(errs.length === 0, P('오류 없음: ' + errs.slice(0, 2).join(' / ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch();
  await run(browser, 'desktop'); await run(browser, 'phone'); await pad(browser);
  await browser.close();
  console.log(bad.length ? `six 실패 ${bad.length}개 / 확인 ${n}개` : `six ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
