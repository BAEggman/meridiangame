// 진단 스무고개 「總臨床 한 판」 검사: 자료(傷寒 시렁 일곱 + 溫病 여덟 병 · 衛氣營血) → 규칙 → 화면(책상 · 휴대폰) → 가짜 컨트롤러.   node test/all.cjs [하루 수]
const fs = require('fs'), path = require('path');
const HERE = path.join(__dirname, '..');
require(path.join(HERE, 'src', 'core.js'));
const GG = globalThis.GG, data = JSON.parse(fs.readFileSync(path.join(HERE, 'data.json'), 'utf8'));
const D = GG.load(data), R = GG.RULE, X = D.all, ch = D.chapters.find(c => c.all), six = D.chapters.find(c => c.six && !c.all), CI = ch.i;
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); if (bad.length < 40) console.log('  ✗ ' + msg); } };
const key = a => a.slice().sort().join('|');
const DAYS = +process.argv[2] || 150;
const side = id => GG.shelf(id).side || 'h', warm = c => side(c.shelf) === 'w';

// ---------- 자료 ----------
// 덱 「온병 8종」 표: 병 · 철 · 유형 · 성질 (자료가 덱에서 잘못 뽑히면 여기서 걸린다)
const TABLE = { '風溫': ['봄', '新感', '溫熱'], '春溫': ['봄', '伏邪', '溫熱'], '暑溫': ['여름', '新感', '濕熱'], '濕溫': ['여름·가을', '新感', '濕熱'], '伏暑': ['가을·겨울', '伏邪', '濕熱'], '秋燥': ['가을', '新感', '溫熱'], '大頭溫': ['겨울·봄', '新感', '溫熱'], '爛喉痧': ['겨울·봄', '新感', '溫熱'] };
ok(D.chapters.length === 11 && CI === 10 && ch.six && six.i === 9 && D.chapters.slice(0, 9).every(c => !c.six), '장은 아홉 + 六經 한 판 + 總臨床 한 판(맨 뒤)');
ok(D.six.shelves.length === 7 && D.six.routes.every(r => !r.warm) && !D.six.stages && six.X === D.six && ch.X === X, '六經 한 판의 표는 그대로다(溫病이 안 섞인다)');
ok(X.shelves.length === 15 && X.shelves.slice(0, 7).every((s, i) => s === D.six.shelves[i]) && X.routes.slice(0, D.six.routes.length).every((r, i) => r === D.six.routes[i]) && X.mis === D.six.mis, '總臨床의 표 앞쪽은 六經 한 판의 것 그대로');
const W = X.shelves.slice(7);
ok(W.map(s => s.han).join() === Object.keys(TABLE).join() && W.every(s => s.side === 'w' && !s.gang.length), '溫病 시렁 여덟: 風溫 春溫 暑溫 濕溫 伏暑 秋燥 大頭溫 爛喉痧');
W.forEach(s => { const T = TABLE[s.han]; ok(s.season === T[0] && s.type === T[1] && s.yy === T[2] && s.feat.length && D.ko[s.han] && s.feat.every(f => D.ko[f]), s.han + ': 철 · 유형 · 성질이 덱의 표와 같고 特徵 · 읽기가 있다'); });
ok(W.filter(s => s.type === '伏邪').map(s => s.han).join() === '春溫,伏暑' && W.filter(s => s.yy === '濕熱').map(s => s.han).join() === '暑溫,濕溫,伏暑', '伏邪는 春溫 · 伏暑, 濕熱은 暑溫 · 濕溫 · 伏暑');
ok(ch.cases.length === 93 && ch.cases.slice(0, six.cases.length).every((c, i) => c.main === six.cases[i].main && c.shelf === six.cases[i].shelf && key(c.signs) === key(six.cases[i].signs)), '서랍 93: 앞 마흔셋은 六經 한 판과 같은 차례(길 · 잘못 다스림의 번호가 그대로 맞는다)');
{
  const src = [6, 7, 8].reduce((a, i) => a.concat(D.chapters[i].cases), []), mine = ch.cases.filter(warm);
  ok(mine.length === src.length && mine.every((c, i) => c.main === src[i].main && key(c.signs) === key(src[i].signs) && c.dis.length === 1 && GG.shelf(c.shelf).han === c.dis[0]), '溫病 서랍 쉰: 세 장의 것 그대로 · 제 병의 시렁에 들어 있다');
  ok(new Set(ch.cases.map(c => c.key)).size === ch.cases.length, '기록의 열쇠가 서랍마다 다르다(白虎湯 은 陽明 · 風溫 · 暑溫 에 하나씩)');
}
const WR = X.routes.filter(r => r.warm);
ok(WR.length === 8 && WR.every(r => { const s = GG.shelf(r.to); return !r.from.length && r.way === s.type && r.cause === s.yy && r.season === s.season && X.cause[r.cause] && X.ways.some(w => w.han === r.way) && r.more && r.src && key(r.c.map(String)) === key(ch.cases.filter(c => c.shelf === r.to).map(c => String(c.i))); }), '溫病의 쪽지 여덟: 철 · 유형 · 성질 · 그 병의 서랍 전부');
ch.cases.forEach(c => ok(X.routes.filter(r => r.c.indexOf(c.i) >= 0).length >= 1 && (!warm(c) || X.routes.filter(r => r.c.indexOf(c.i) >= 0).length === 1), c.main + ': 쪽지가 있다'));
ok(X.stages.map(s => s.han + s.rx[0]).join() === '衛分銀翹散,氣分白虎湯,營分淸營湯,血分犀角地黃湯' && X.stages.every((s, i) => key(s.gang) === key(D.chapters[5].cases[i].signs) && s.gang.every(g => D.ko[g]) && s.gang.length >= R.stage), '衛氣營血 네 단계: 증상은 위기영혈 장의 것 그대로 · 대표방');
// 가를 수 있는가: 같은 시렁의 서랍끼리, 그리고 쪽지가 같아질 수 있는 병(같은 철)의 서랍끼리 차트의 어느 칸에서든 갈린다
X.shelves.forEach(s => { const cs = ch.cases.filter(c => c.shelf === s.id); cs.forEach((a, i) => cs.slice(i + 1).forEach(b => ok(GG.diff(ch, a.i, b.i).length > 0, `${s.han}: ${a.main} 과 ${b.main} 이 갈린다`))); });
W.forEach((a, i) => W.slice(i + 1).filter(b => b.season === a.season).forEach(b => ch.cases.filter(c => c.shelf === a.id).forEach(x => ch.cases.filter(c => c.shelf === b.id).forEach(y => ok(GG.diff(ch, x.i, y.i).length > 0, `${a.han} ${x.main} 과 ${b.han} ${y.main} 이 갈린다(철이 같은 병)`)))));

// ---------- 하루 짜기 ----------
let nW = 0, nH = 0;
for (let lv = 1; lv <= 5; lv++) for (let d = 0; d < DAYS; d++) {
  const S = GG.day(CI, 500 + d * 7 + lv, null, { lv }), L = GG.level(lv);
  ok(S.six && S.queue.length === R.day, '하루 환자 일곱');
  S.queue.forEach(q => {
    const t = ch.cases[q.c], r = X.routes[q.note.r]; warm(t) ? nW++ : nH++;
    ok(r && r.c.indexOf(q.c) >= 0 && !!r.warm === warm(t), '쪽지가 그 환자의 것이다(溫病 환자에게는 溫病의 쪽지)');
    ok(q.seats.indexOf(t.shelf) >= 0 && q.seats.length === (L.seat || 15), '짚는 판의 자리 수가 단에 맞고 맞는 자리가 들어 있다');
    const fits = GG.noteFits(q.note, X);
    ok(fits.indexOf(r) >= 0 && fits.every(o => !!o.warm === !!r.warm), '쪽지에 맞는 것에 제 것이 들어 있고 傷寒 · 溫病이 안 섞인다');
    if (warm(t)) ok(fits.every(o => o.season === r.season) && (q.note.show !== 'both' || fits.length === (r.season === '겨울·봄' ? 2 : 1)) && (q.note.show !== 'way' || fits.every(o => o.way === r.way)) && (q.note.show !== 'cause' || fits.every(o => o.cause === r.cause)), '溫病 쪽지: 철은 늘 · 둘 다 적히면 병이 하나로 좁혀진다(겨울·봄의 두 병만 빼고)');
    if (q.seats.length < 15) {
      const fit = Array.from(new Set(fits.map(o => o.to).filter(s => s !== t.shelf)));
      ok(fit.filter(s => q.seats.indexOf(s) >= 0).length === Math.min(fit.length, q.seats.length - 1), '자리를 줄일 때 쪽지로 못 가르는 자리를 먼저 남긴다');
      ok(q.seats.every(s => side(s) === side(t.shelf)), '자리를 줄일 때는 같은 쪽(傷寒끼리 · 溫病끼리)의 자리만 남긴다');
    }
    const inShelf = ch.cases.filter(c => c.shelf === t.shelf).length;
    ok(q.cand ? q.cand.indexOf(q.c) >= 0 && q.cand.every(i => ch.cases[i].shelf === t.shelf) && q.cand.length === L.cand : !L.cand || L.cand >= inShelf, '약장의 서랍은 그 시렁 안에서 고른다');
  });
}
ok(nW > nH * .8 && nH > nW * .5, `傷寒 환자와 溫病 환자가 고루 온다 (傷寒 ${nH} · 溫病 ${nW})`);
{ const a = GG.day(CI, 77, null, { lv: 2 }), b = GG.day(CI, 77, null, { lv: 5 }); ok(a.queue.map(q => q.c).join() === b.queue.map(q => q.c).join(), '같은 씨앗이면 어느 단이든 같은 환자가 같은 차례로 온다'); }
{ const a = GG.day(six.i, 77, null, { lv: 3 }), b = GG.day(six.i, 77, null, { lv: 3 }); ok(JSON.stringify(a.queue) === JSON.stringify(b.queue) && a.queue.every(q => q.seats.every(s => side(s) === 'h')), '六經 한 판의 하루에는 溫病 자리가 안 나온다'); }

// ---------- 짚기 ----------
const dayWith = f => { for (let seed = 1; seed < 900; seed++) { const S = GG.day(CI, seed, null, { lv: 5 }); if (f(GG.truth(S), S)) return S; } return null; };
{
  const S = dayWith(t => warm(t) && GG.shelf(t.shelf).yy === '溫熱'), t = GG.truth(S);
  ok(GG.cands(S).length === 0 && GG.pick(S, t.i) === null, '溫病 환자도 병을 짚기 전에는 서랍이 없다');
  const cold = GG.seat(S, 'ty'); ok(cold && !cold.ok && !cold.side && !cold.yy && cold.cost === R.seatFar && S.beads === R.beads - R.seatFar, '傷寒 · 溫病부터 틀리면 구슬 둘');
  const damp = GG.seat(S, 'ws'); ok(!damp.ok && damp.side && !damp.yy && damp.cost === R.seatFar, '溫熱 · 濕熱부터 틀리면 구슬 둘');
  const near = W.find(s => s.yy === '溫熱' && s.id !== t.shelf).id, nr = GG.seat(S, near); ok(!nr.ok && nr.side && nr.yy && nr.cost === R.seat, '溫熱 · 濕熱은 맞고 병만 틀리면 구슬 하나');
  ok(GG.seat(S, near) === null && S.rep === S.L.rep, '같은 자리는 다시 못 짚는다 · 구슬이 있으면 평판은 그대로');
  const c0 = S.coins, r = GG.seat(S, t.shelf); ok(r.ok && !r.peek && S.coins === c0 && S.cur.shelf === t.shelf && GG.cands(S).length === ch.cases.filter(c => c.shelf === t.shelf).length, '맞게 짚으면 그 병의 서랍이 열린다(틀린 뒤라 한눈 덤은 없다)');
  ok(GG.pick(S, ch.cases.find(c => c.shelf !== t.shelf).i) === null, '다른 시렁의 서랍은 못 연다');
  const p = GG.pick(S, t.i); ok(p.ok && p.earn === R.fee, '맞는 서랍: 약값');
}
{
  const S = dayWith(t => !warm(t)), t = GG.truth(S), w = GG.seat(S, 'wf');
  ok(!w.ok && !w.side && w.cost === R.seatFar, '傷寒 환자에게 溫病을 짚어도 구슬 둘');
  const S2 = dayWith(t => warm(t)), r = GG.seat(S2, GG.truth(S2).shelf); ok(r.ok && r.peek === R.peek && S2.coins === R.peek, '차트를 안 묻고 한 번에 짚으면 한눈 덤');
}
// 잘못 다스림은 傷寒 쪽에서 그대로 돈다(옮아간 환자의 판에는 열다섯 자리가 다 나온다)
{
  let seen = 0;
  X.mis.forEach(m => { const S = dayWith(t => t.shelf === m.shelf && m.truth.indexOf(t.i) >= 0); if (!S) return; seen++; const t = GG.truth(S), n0 = S.queue.length; GG.seat(S, t.shelf); const p = GG.pick(S, m.picked[0]); const q = S.queue[S.queue.length - 1]; ok(!p.ok && p.turn && S.queue.length === n0 + 1 && q.again && q.note.mis && m.to.indexOf(q.c) >= 0 && q.seats.length === 15, m.id + ': 잘못 다스리면 병이 옮아가 다시 온다'); });
  ok(seen >= 6, '잘못 다스림을 여러 가지 걸어 봤다');
  const S = dayWith(t => warm(t) && ch.cases.filter(c => c.shelf === t.shelf).length > 1), t = GG.truth(S); GG.seat(S, t.shelf); const p = GG.pick(S, ch.cases.find(c => c.shelf === t.shelf && c.i !== t.i).i), q = S.queue[S.queue.length - 1];
  ok(!p.ok && !p.turn && p.back && q.c === t.i && q.again && !q.note.mis, '溫病 환자는 틀리면 그 병 그대로 다시 온다(옮아가지 않는다)');
}

// ---------- 가리기: 傷寒은 提綱 · 溫病은 衛氣營血 ----------
{
  let earned = 0, stageRx = 0, stageAny = 0, gangs = 0;
  for (let d = 0; d < DAYS; d++) {
    const S = GG.day(CI, 800 + d, null, { lv: 5 }), seen = {}; let anyStage = false;
    while (S.phase !== 'end') {
      const t = GG.truth(S), sh = GG.shelf(t.shelf); GG.seat(S, t.shelf); GG.pick(S, t.i);
      const st = warm(t) ? X.stages.find(o => o.rx.indexOf(t.main) >= 0 || t.why.some(w => w.indexOf(o.han) >= 0)) : null;
      const want = !warm(t) ? !!sh.gang.length && !seen[t.shelf] : st ? !seen[st.id] : !anyStage;
      ok(GG.gangDue(S) === want, '가리기가 나올 때: 그날 그 經의 첫 환자 뒤 · 대표방이 답이거나 병증 이름에 단계가 적힌 溫病 환자 뒤(그 단계가 처음일 때) · 그날 溫病 첫 환자 뒤');
      if (want) {
        const g = GG.gangOpen(S), yes = g.items.filter(x => x.yes), no = g.items.filter(x => !x.yes);
        if (!warm(t)) { gangs++; seen[t.shelf] = 1; ok(g.kind === 'gang' && g.shelf === t.shelf && key(yes.map(x => x.t)) === key(sh.gang) && no.filter(x => x.of).every(x => side(x.of) === 'h' && GG.shelf(x.of).gang.indexOf(x.t) >= 0), '傷寒 환자: 그 經의 提綱 가리기'); }
        else {
          const o = X.stages.find(s => s.id === g.shelf); seen[o.id] = 1; anyStage = true; st ? stageRx++ : stageAny++;
          ok(g.kind === 'stage' && (!st || o === st) && g.rx === (st && st.rx.indexOf(t.main) >= 0 ? t.main : '') && (g.why === '' || (!g.rx && t.why.indexOf(g.why) >= 0 && g.why.indexOf(g.han) >= 0)) && (!st || g.rx || g.why) && g.han === o.han && key(g.full) === key(o.gang), '溫病 환자: 衛氣營血 가리기(대표방이 답이거나 병증 이름에 적혔으면 그 단계)');
          ok(yes.length === R.stage && yes.every(x => o.gang.indexOf(x.t) >= 0) && no.length === R.stageFar && no.every(x => o.gang.indexOf(x.t) < 0 && x.of && x.of !== o.id && GG.gangFrom(S, x.of).gang.indexOf(x.t) >= 0 && GG.gangFrom(S, x.of).han.length === 2) && new Set(no.map(x => x.of)).size === 3, '섞인 것: 그 단계의 증상 넷 + 다른 세 단계의 증상 다섯(단계마다 하나는 있다 · 이 환자의 증상이라는 까닭으로 「아닌 것」이 되는 조각은 없다)');
          ok(new Set(g.items.map(x => x.t)).size === g.items.length, '같은 조각이 두 번 나오지 않는다');
        }
        ok(!GG.gangDue(S) && GG.gangOpen(S) === null, '한 환자에 한 번');
        const right = g.items.map((x, i) => x.yes ? i : -1).filter(i => i >= 0), c0 = S.coins;
        const a = GG.gangAnswer(S, d % 3 ? right : right.slice(1).concat(g.items.findIndex(x => !x.yes)));
        ok(a.done && a.ok === !!(d % 3) && S.coins === c0 + (d % 3 ? R.gang : 0), '다 맞혀야 덤');
        earned += a.earn;
      }
      GG.next(S);
    }
  }
  ok(stageRx > 3 && stageAny > DAYS * .5 && gangs > DAYS, `가리기를 고루 해 봤다 (提綱 ${gangs} · 대표방 뒤 ${stageRx} · 그날 첫 溫病 뒤 ${stageAny})`);
  const S = GG.day(CI, 31, null, { lv: 5 }); let e2 = 0;
  while (S.phase !== 'end') { const t = GG.truth(S); GG.seat(S, t.shelf); GG.pick(S, t.i); if (GG.gangDue(S)) { const g = GG.gangOpen(S); e2 += GG.gangAnswer(S, g.items.map((x, i) => x.yes ? i : -1).filter(i => i >= 0)).earn; } GG.next(S); }
  const r = GG.result(S);
  ok(r.gang === e2 && r.peek === R.peek * R.day && r.profit === r.fees + r.bonus + r.left + r.peek + r.gang && r.pass, '장부: 벌이 = 약값 + 연속 덤 + 남은 구슬 + 한눈 덤 + 가리기 덤');
}
// ---------- 가상 의원 ----------
[5, 3, 1].forEach(lv => {
  let pass = 0, miss = 0, wrong = 0;
  for (let d = 0; d < DAYS; d++) {
    const rnd = GG.rng(4000 + d), know = new Set(ch.cases.map(c => c.i)), S = GG.day(CI, 2000 + d, null, { lv }); let g = 0;
    while (S.phase !== 'end' && g++ < 40) { GG.bot(S, know, rnd, 'ask'); miss += Object.keys(S.cur.tried).length; GG.next(S); }
    const r = GG.result(S); pass += r.pass ? 1 : 0; wrong += r.wrong;
  }
  ok(pass === DAYS && miss === 0 && wrong === 0, `${lv}단: 다 아는 의원은 병도 처방도 안 틀리고 늘 통과한다 (통과 ${pass} · 잘못 짚음 ${miss} · 틀림 ${wrong})`);
});
{ let pass = 0; for (let d = 0; d < DAYS; d++) { const rnd = GG.rng(5000 + d), S = GG.day(CI, 3000 + d, null, { lv: 5 }); let g = 0; while (S.phase !== 'end' && g++ < 60) { GG.bot(S, new Set(), rnd, 'guess'); GG.next(S); } pass += GG.result(S).pass ? 1 : 0; } ok(pass < DAYS * .05, '5단: 아무것도 모르고 찍으면 못 넘긴다'); }
console.log(bad.length ? `all 규칙 실패 ${bad.length}개 / 확인 ${n}개` : `all 규칙 ok · 확인 ${n}개`);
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
  const st = () => page.evaluate(() => { const S = window.GOGAE.G.S, t = S && S.cur ? GG.truth(S) : null, sh = t && GG.shelf(t.shelf), v = S && S.cur ? GG.noteView(S) : null; return S ? { phase: S.phase, c: t && t.i, main: t && t.main, shelf: t && t.shelf, han: sh && sh.han, w: !!(sh && sh.side === 'w'), yy: sh && sh.yy, season: v && v.season, way: v && v.way, show: S.cur && S.cur.note.show, open: S.cur && S.cur.shelf, beads: S.beads, coins: S.coins, rep: S.rep, pos: S.pos, q: S.queue.length, inShelf: t ? GG.chapter(S).cases.filter(c => c.shelf === t.shelf).length : 0, gang: GG.gangDue(S) } : null; });
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const gangAll = async right => { const yes = await page.evaluate(() => window.GOGAE.G.S.cur.gang.items.map((x, i) => x.yes ? i : -1).filter(i => i >= 0)); for (const i of right ? yes : yes.slice(1)) await page.click(`#gangChips [data-g="${i}"]`); await page.click('#btnGang'); };
  const shown = s => page.$$eval(s, es => es.filter(e => e.offsetParent !== null).length);

  await page.goto('file://' + PAGE + '?fast=1&lv=5&seed=7');
  ok(await N('#chapters [data-ch]') === 11 && await page.$eval('#chapters li:nth-child(2)', e => e.classList.contains('six') && /總臨床 한 판/.test(e.textContent) && /시렁 15 · 서랍 93/.test(e.textContent)) && /總臨床 한 판/.test(await T('.lead')), P('처음 화면: 六經 한 판 다음에 總臨床 한 판'));
  await page.click('[data-bookch="10"]');
  ok(/新感/.test(await T('#ovBody')) && /伏邪/.test(await T('#ovBody')) && /衛氣營血: 단계마다/.test(await T('#ovBody')) && /風溫 풍온 · 봄\(春季\) · 新感 · 溫熱 · 特徵 邪襲肺衛/.test(await T('#ovBody')) && /提綱 口苦 咽乾 目眩/.test(await T('#ovBody')) && await N('#ovBody .roads li') === await page.evaluate(() => GG.D.six.routes.length), P('의서: 길 이름 + 溫病의 유형 · 衛氣營血 · 傷寒 시렁 · 溫病 시렁'));
  await page.click('#ovBody [data-act="close"]');
  await page.click('[data-ch="10"]');
  ok(!(await page.$eval('#hist', e => e.hidden)) && await N('#seats .seat') === 15 && await page.$eval('#seats', e => e.classList.contains('all')) && await N('#drawers .drawer') === 0 && /經이나 병을 짚는다/.test(await T('#cabNote')), P('病歷 쪽지 · 짚는 판 열다섯 자리 · 서랍은 아직 없다'));
  ok(await fits(), P('옆으로 넘치지 않는다'));
  ok(await page.$$eval('#seats .seat', es => es.every(e => { const r = e.getBoundingClientRect(), b = e.querySelector('b').getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1 && r.width >= 30; })), P('자리의 이름이 제 칸 안에 들어간다'));
  // 하루를 끝까지: 傷寒 환자 하나와 溫病 환자 하나에서는 일부러 먼 자리를 먼저 짚어 본다
  let didW = false, didH = false, stage = false, gangH = false, miss = false;
  for (let g = 0; g < 12; g++) {
    let s = await st(); if (!s || s.phase !== 'ask') break;
    if (s.w) {
      ok((await T('#hist .ft')) === s.season && /앓기 시작/.test(await T('#hist')) && /유형/.test(await T('#hist .wy em')), P('溫病 환자의 쪽지: 철 · 유형'));
      if (!didW) { didW = true;
        await page.click('[data-seat="ty"]'); let s2 = await st();
        ok(s2.beads === s.beads - 2 && /傷寒과 溫病부터 다르다/.test(await T('#cabNote')), P('溫病 환자에게 傷寒을 짚으면 구슬 둘 · 알림'));
        const other = await page.evaluate(() => { const S = window.GOGAE.G.S, sh = GG.shelf(GG.truth(S).shelf); return GG.chapter(S).X.shelves.find(x => x.side === 'w' && x.yy !== sh.yy).id; });
        await page.click(`[data-seat="${other}"]`); ok((await st()).beads === s2.beads - 2 && /溫熱 · 濕熱부터 다르다/.test(await T('#cabNote')) && /봄|여름|가을|겨울/.test(await T('#cabNote')), P('溫熱 · 濕熱부터 틀리면 구슬 둘 · 그 병의 철 · 유형 · 성질을 알려 준다'));
      }
    } else if (!didH) { didH = true;
      ok(/길/.test(await T('#hist .wy em')) && !/앓기 시작/.test(await T('#hist')), P('傷寒 환자의 쪽지는 六經 한 판과 같다'));
      await page.click('[data-seat="wf"]'); ok((await st()).beads === s.beads - 2 && /傷寒과 溫病부터 다르다/.test(await T('#cabNote')), P('傷寒 환자에게 溫病을 짚으면 구슬 둘'));
    }
    await page.click(`[data-seat="${s.shelf}"]`); let s2 = await st();
    ok(s2.open === s.shelf && await N('#drawers .drawer') === s.inShelf && await page.$eval(`[data-seat="${s.shelf}"]`, e => e.classList.contains('on')), P('맞는 자리: 그 시렁의 서랍이 열린다'));
    ok(await shown('#seats .seat') === await page.evaluate(() => { const S = window.GOGAE.G.S, sh = GG.shelf(GG.truth(S).shelf); return GG.chapter(S).X.shelves.filter(x => x.yy === sh.yy).length; }), P('시렁이 열리면 그 갈래의 자리만 남는다'));
    await page.click(`[data-d="${s.c}"]`); await page.waitForSelector('#btnNext');
    if (s.w) ok(new RegExp(s.season).test(await T('#slipBody .road')) && new RegExp(s.han).test(await T('#slipBody .road')) && new RegExp(s.way).test(await T('#slipBody .road')) && /特徵/.test(await T('#slipBody')), P('溫病 판정 쪽지: 철 · 병 · 유형 풀이 · 特徵'));
    s2 = await st();
    if (s2.gang) {
      ok(new RegExp(s.w ? '衛氣營血 가리기' : '提綱 가리기').test(await T('#btnNext')), P('가리기가 있으면 단추에 적힌다'));
      await page.click('#btnNext');
      if (s.w) { stage = true; ok(/衛氣營血 가리기 · [衛氣營血]分/.test(await T('#ovBody h2')) && await N('#gangChips .chip') >= 7, P('衛氣營血 가리기 창')); await page.keyboard.press('Escape'); ok(!(await page.$eval('#ov', e => e.hidden)), P('가리기 창은 제 단추로만 닫힌다')); }
      else gangH = true;
      if (s.w && !miss) { miss = true; await gangAll(false); ok(/다 맞히지는 못했다/.test(await T('#gangOut')) && await N('#gangChips .chip.miss') === 1, P('하나 놓치면 덤이 없고 놓친 것이 표시된다')); }
      else { await gangAll(true); const s3 = await st(); ok(s3.coins === s2.coins + 2 && /다 맞혔다/.test(await T('#gangOut')) && new RegExp(s.w ? '分證' : '之爲病').test(await T('#gangOut')) && await N('#gangChips .chip.miss') === 0, P('다 맞히면 +2냥 · 그 단계(經)의 것 전부를 보여 준다')); }
      await page.click('#btnGang');
    } else await page.click('#btnNext');
    if (!(await page.$eval('#ov', e => e.hidden))) break;
  }
  ok(didW && didH && stage && gangH, P('하루 안에 傷寒 · 溫病 환자와 두 가지 가리기를 다 봤다'));
  ok(await page.evaluate(() => window.GOGAE.G.ovId === 'end') && /提綱 · 衛氣營血 가리기/.test(await T('#ovBody .ledger')) && await N('#ovBody [data-act="nextch"]') === 0, P('하루 마감: 가리기 덤 줄이 있고 다음 장 단추는 없다'));
  const r = await page.evaluate(() => GG.result(window.GOGAE.G.S)), dbv = await page.evaluate(() => JSON.parse(localStorage.getItem('gogae.v1')));
  ok((await T('#ldSum')) === String(r.profit) && dbv.ch.all.days === 1 && dbv.ch.all.best === r.profit && !dbv.ch.six, P('장부의 합 · 기록은 總臨床 한 판의 것으로 따로 남는다'));
  ok(await fits(), P('마감 창도 옆으로 넘치지 않는다'));
  await page.click('#ovBody [data-act="home"]'); ok(/1일 · 최고/.test(await T('#chapters li:nth-child(2)')) && !/1일 · 최고/.test(await T('#chapters li:first-child')), P('처음 화면에 기록이 보인다'));
  // 아랫단: 자리가 줄고 쪽지에 둘 다 적힌다
  await page.goto('file://' + PAGE + '?fast=1&lv=1&seed=7&ch=all');
  ok(await page.evaluate(() => window.GOGAE.G.S && GG.chapter(window.GOGAE.G.S).all) && await N('#seats .seat.out') === 12 && await N('#seats .seat:not([disabled])') === 3 && (await T('#hist .wy b')) !== '?' && await N('#hist .cz') === 1, P('주소 ?ch=all · 1단: 자리 셋만 · 쪽지에 둘 다'));
  // 놀이법 · 옛 판은 그대로
  await page.click('#btnHow'); ok(await N('#ovBody ol > li') === 9 && /總臨床 한 판/.test(await T('#ovBody')), P('놀이법에 總臨床 한 판이 적혀 있다')); await page.click('#ovBody [data-act="close"]');
  await page.goto('file://' + PAGE + '?fast=1&lv=5&seed=41&ch=six');
  ok(await N('#seats .seat') === 7 && !(await page.$eval('#seats', e => e.classList.contains('all'))) && /經을 짚는다/.test(await T('#cabNote')), P('六經 한 판은 그대로 일곱 자리'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 2).join(' / ')));
  await ctx.close();
}
// ---------- 가짜 컨트롤러: 열다섯 자리를 다 짚을 수 있고, 병을 짚고 서랍을 연다 ----------
async function pad(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errs = [], P = m => `[pad] ${m}`;
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; });
  await page.goto('file://' + PAGE + '?fast=1&lv=5&seed=7&ch=all');
  const BTN = { L: 4, R: 5, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0 };
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const press = async k => { await hold(BTN[k], true); await step(20); await hold(BTN[k], false); await step(20); };
  const cur = () => page.evaluate(() => PD.key);
  const go = async want => { for (let row = 0; row < 8; row++) { const seen = new Set(); for (let i = 0; i < 18; i++) { const k = await cur(); if (k === want) return true; if (seen.has(k)) break; seen.add(k); await press('right'); } await press('down'); } return (await cur()) === want; };
  // R 은 약장에서 마지막에 짚던 자리로 돌아온다: 맨 윗줄로 올라간 뒤에 줄을 훑는다
  const top = async () => { for (let i = 0; i < 3; i++) { await press('up'); if (!/^s-/.test(await cur())) { await press('down'); break; } } };
  await page.evaluate(() => { window.__pads = [{ id: 'Pro Controller (STANDARD GAMEPAD)', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
  await step(20); await step(400);
  await press('R'); ok(/^s-/.test(await cur()), P('R: 짚는 판으로'));
  const ids = await page.evaluate(() => GG.chapter(window.GOGAE.G.S).X.shelves.map(s => s.id));
  let reach = 0; for (const id of ids) { await press('L'); await press('R'); await top(); if (await go('s-' + id)) reach++; }
  ok(reach === 15, P(`방향 단추로 열다섯 자리에 다 닿는다 (${reach})`));
  const S0 = await page.evaluate(() => { const S = window.GOGAE.G.S, t = GG.truth(S); return { shelf: t.shelf, c: t.i }; });
  await press('L'); await press('R'); await top(); ok(await go('s-' + S0.shelf), P('맞는 자리까지 간다'));
  await press('A');
  ok(await page.evaluate(() => window.GOGAE.G.S.cur.shelf) === S0.shelf && /^d\d+/.test(await cur()), P('A: 시렁이 열리고 짚은 자리가 서랍으로 옮겨 간다'));
  ok(await go('d' + S0.c), P('방향 단추로 맞는 서랍까지 간다'));
  await press('A'); await page.waitForSelector('#btnNext'); await step(20);
  ok(await page.evaluate(() => window.GOGAE.G.S.phase) === 'verdict' && (await cur()) === '#btnNext', P('A: 서랍을 열면 판정 · 다음 단추를 짚는다'));
  ok(errs.length === 0, P('오류 없음: ' + errs.slice(0, 2).join(' / ')));
  await ctx.close();
}
// ---------- 작은 휴대폰: 넘친 것에 손이 닿는가 ----------
// 클릭 검사는 안 보이는 단추도 프로그램이 굴려서 누르므로, 손가락으로는 못 닿는 단추가 있어도 통과한다. 여기서는 굴리지 않은 채로 자리를 재고, 손가락으로 끌어 본다
async function small(browser) {
  for (const [w, h] of [[390, 664], [375, 548], [360, 640], [344, 720], [320, 568], [750, 340]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), page = await ctx.newPage(), P = m => `[${w}×${h}] ${m}`;
    const cdp = await ctx.newCDPSession(page);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const drag = async (x, y0, y1) => { await touch('touchStart', x, y0); for (let i = 1; i <= 8; i++) { await touch('touchMove', x, y0 + (y1 - y0) * i / 8); await page.waitForTimeout(16); } await touch('touchEnd'); await page.waitForTimeout(80); return page.evaluate(() => ({ top: document.getElementById('desk').scrollTop, tried: Object.keys(window.GOGAE.G.S.cur.tried).length + window.GOGAE.G.S.cur.spent })); };
    for (const c of ['0', 'six', 'all']) {
      await page.goto('file://' + PAGE + '?fast=1&lv=5&seed=7&ch=' + c);
      const see = () => page.evaluate(() => {
        const q = id => document.getElementById(id), d = q('desk'), dr = d.getBoundingClientRect(), more = d.scrollHeight - d.clientHeight - d.scrollTop, r = e => e.getBoundingClientRect();
        const vis = e => e.offsetParent !== null, hit = Array.from(document.querySelectorAll('#seats .seat, #chart .cell, #btnWhy')).filter(vis);
        const nb = q('btnNext'), nr = nb && vis(nb) ? r(nb) : null;
        return { lost: document.documentElement.scrollHeight - innerHeight, lap: r(q('whyRow')).bottom - r(q('cab')).top, squash: q('sheet').scrollHeight - q('sheet').clientHeight, spill: q('cab').scrollHeight - q('cab').clientHeight, more, top: d.scrollTop,
          reach: hit.every(e => r(e).top >= dr.top - d.scrollTop - 1 && r(e).bottom <= dr.bottom + more + 1), last: Math.max(...hit.map(e => r(e).bottom)) <= innerHeight, next: nr ? nr.top >= 0 && nr.bottom <= innerHeight : null, drawer: Array.from(document.querySelectorAll('#drawers .drawer')).some(e => r(e).top >= 0 && r(e).bottom <= innerHeight) };
      });
      const hud = await page.evaluate(() => { const q = id => document.getElementById(id), was = q('coinN').textContent; q('coinN').textContent = '104'; const e = q('hud'), o = { high: Math.round(e.getBoundingClientRect().height), over: Math.max(...Array.from(e.children).map(x => x.getBoundingClientRect().right)) - innerWidth, name: q('hudCh').getBoundingClientRect().height }; q('coinN').textContent = was; return o; });
      ok(hud.high <= (w < 355 ? 80 : 48) && hud.over <= 0 && hud.name <= 40, P(`${c}: 머리줄의 판 이름이 글자마다 꺾이지 않고, 돈이 세 자리여도 단추가 창 안에 있다 ${JSON.stringify(hud)}`));
      let v = await see();
      ok(v.lost <= 1 && v.lap <= 0 && v.squash <= 1 && v.spill <= 1 && v.reach && v.top === 0, P(`${c}: 창 밖으로 나간 것이 없고(굴리면 다 나온다) 차트와 약장이 안 겹친다 ${JSON.stringify(v)}`));
      if (w === 390) ok(v.last, P(`${c}: 흔한 휴대폰에서는 짚는 판까지 굴리지 않고 다 보인다`));
      if (v.more > 20) { const u = await drag(Math.round(w / 2), Math.round(h * .75), Math.round(h * .35)); ok(u.top > 0 && !u.tried, P(`${c}: 손가락으로 끌면 책상이 굴러가고, 끄는 동안 단추가 눌리지 않는다 ${JSON.stringify(u)}`)); }
      if (c !== '0') { await page.evaluate(() => { document.querySelector(`[data-seat="${GG.truth(window.GOGAE.G.S).shelf}"]`).click(); }); v = await see(); ok(v.lost <= 1 && v.lap <= 0 && v.squash <= 1 && v.spill <= 1 && v.reach && v.drawer, P(`${c}: 시렁이 열리면 서랍이 보이는 데로 옮겨 간다 ${JSON.stringify(v)}`)); }
      await page.evaluate(() => { document.querySelector(`[data-d="${window.GOGAE.G.S.cur.c}"]`).click(); }); await page.waitForSelector('#btnNext', { state: 'attached' }); v = await see();
      ok(v.next === true && v.lost <= 1, P(`${c}: 판정 쪽지의 다음 단추가 굴리지 않아도 보인다 ${JSON.stringify(v)}`));
      await page.evaluate(() => { document.getElementById('btnNext').click(); if (window.GOGAE.G.ovId === 'gang') { document.getElementById('btnGang').click(); document.getElementById('btnGang').click(); } }); v = await see();
      ok(v.top === 0 && await page.evaluate(() => window.GOGAE.G.S.pos) === 1, P(`${c}: 다음 환자가 오면 맨 위로 돌아온다`));
    }
    await ctx.close();
  }
}
(async () => {
  const browser = await chromium.launch();
  await run(browser, 'desktop'); await run(browser, 'phone'); await pad(browser); await small(browser);
  await browser.close();
  console.log(bad.length ? `all 실패 ${bad.length}개 / 확인 ${n}개` : `all ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
