// 진단 스무고개 난이도 검사: 처음 화면의 난이도 고르기 · 단마다 달라지는 화면 · 맞춤 난이도가 오르내리는 것.   node test/level.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const KEY = 'gogae.v1';
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };

async function run(browser, kind) {
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  const open = q => page.goto('file://' + PAGE + '?fast=1' + (q || ''));
  const T = sel => page.$eval(sel, e => e.textContent);
  const P = m => `[${kind}] ${m}`;
  const db = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
  const idle = () => page.waitForFunction(() => !window.GOGAE.G.busy);
  const noSide = async m => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), P(m + ': 옆으로 넘치지 않는다'));
  const pressed = () => page.$$eval('#lvRow [aria-pressed="true"]', e => e.map(x => x.dataset.lv));
  // 하루를 끝까지: good 이면 맞는 서랍, 아니면 틀린 서랍만 연다
  const day = async good => {
    for (let g = 0; g < 30; g++) {
      const c = await page.evaluate(() => { const S = window.GOGAE.G.S; return S && S.phase === 'ask' ? S.cur.c : -1; });
      if (c < 0) break;
      await page.click(good ? `#drawers [data-d="${c}"]` : `#drawers .drawer:not([data-d="${c}"])`); await idle();
      await page.click('#btnNext');
      if (await page.evaluate(() => window.GOGAE.G.ovId === 'end')) break;
    }
    await page.waitForFunction(() => window.GOGAE.G.ovId === 'end' && !window.GOGAE.G.busy);
  };

  // ---------- 처음 화면: 맞춤이 기본 ----------
  await open('&seed=11');
  ok((await page.$$('#lvRow [data-act="lv"]')).length === 6 && (await pressed()).join() === 'auto', P('난이도 단추 여섯(맞춤 + 다섯 단) · 처음에는 맞춤'));
  ok(/1단에서 시작/.test(await T('#lvNote')) && (await page.$$eval('#chapters .lvtag', e => e.map(x => x.textContent))).join() === Array(11).fill('1단 입문').join(), P('맞춤: 장마다 1단에서 시작한다고 알려 준다'));
  await noSide('처음 화면');

  // ---------- 1단: 서랍 셋 · 칸 둘이 열려 있음 · 스승 거저 · 평판 다섯 ----------
  await page.click('[data-ch="0"]');
  let s = await page.evaluate(() => { const S = window.GOGAE.G.S; return { lv: S.lv, cand: S.cur.cand, c: S.cur.c, beads: S.beads }; });
  ok(s.lv === 1 && (await page.$$('#drawers .drawer')).length === 3 && s.cand.includes(s.c) && (await page.$$(`#drawers [data-d="${s.c}"]`)).length === 1, P('1단: 약장에 서랍 셋 · 맞는 서랍이 있다'));
  ok((await page.$$('#chart .cell.open')).length === 2 && s.beads === 20 && (await page.$$('#beads .bead.gone')).length === 0, P('1단: 칸 둘이 거저 열려 있고 구슬은 그대로'));
  ok((await page.$$('#hudRep i')).length === 5 && /거저/.test(await T('#btnWhy')) && /1단 입문/.test(await T('#hudCh')), P('1단: 평판 다섯 · 스승 거저 · 위에 단이 적혀 있다'));
  await page.click('#btnWhy'); ok(await page.evaluate(() => window.GOGAE.G.S.beads === 20 && window.GOGAE.G.S.cur.why), P('1단: 스승께 여쭤도 구슬이 안 든다'));
  await noSide('1단 놀이 화면');
  await page.click('#btnHow'); ok((await page.$$('#ovBody ol > li')).length === 9 && /5단 명의/.test(await T('#ovBody')), P('놀이법에 난이도 다섯 단이 적혀 있다')); await page.click('#ovBody [data-act="close"]');
  // 통과 → 맞춤이 2단으로 올린다
  await day(true);
  let r = await page.evaluate(() => GG.result(window.GOGAE.G.S)), d = await db();
  ok(r.pass && r.lv === 1 && /1단 입문 통과/.test(await T('#ldVerdict')) && !/뗐다/.test(await T('#ldVerdict')), P('1단 통과: 「뗐다」가 아니라 단 통과로 적힌다'));
  ok(/2단 초급/.test(await T('#ldLv')) && /오른다/.test(await T('#ldLv')) && d.lv.c0 === 2 && d.ch.c0.top === 1 && d.ch.c0.pass === false, P('맞춤: 통과하면 다음 날 2단 · 기록에 남는다'));
  await noSide('하루 마감');
  // 한 번 더 = 2단: 서랍 다섯 · 칸 하나 · 평판 넷 · 스승 한 알
  await page.click('[data-act="again"]');
  ok(await page.evaluate(() => window.GOGAE.G.S.lv === 2) && (await page.$$('#drawers .drawer')).length === 5 && (await page.$$('#chart .cell.open')).length === 1 && (await page.$$('#hudRep i')).length === 4 && /구슬 1/.test(await T('#btnWhy')), P('2단: 서랍 다섯 · 칸 하나 · 평판 넷 · 스승 한 알'));
  // 다 틀려 문을 닫는다 → 1단으로 내린다
  await day(false);
  r = await page.evaluate(() => GG.result(window.GOGAE.G.S)); d = await db();
  ok(r.closed && r.wrong === 4 && /1단 입문/.test(await T('#ldLv')) && /내린다/.test(await T('#ldLv')) && d.lv.c0 === 1 && d.ch.c0.top === 1, P('맞춤: 문을 닫으면 다음 날 한 단 내린다 · 통과한 단 기록은 그대로'));
  await page.click('[data-act="home"]');
  ok(/1단 입문/.test(await T('#chapters [data-ch="0"]')) && /1단 통과/.test(await T('#chapters [data-ch="0"]')) && !(await page.$eval('#chapters [data-ch="0"]', e => e.classList.contains('done'))), P('장 고르기: 지금 단과 통과한 단이 보이고 「뗌」은 아니다'));

  // ---------- 단을 직접 고른다 ----------
  await page.click('#lvRow [data-lv="5"]');
  ok((await pressed()).join() === '5' && (await db()).lvMode === 5 && /본디 규칙/.test(await T('#lvNote')) && (await page.$$('#chapters .lvtag')).length === 0, P('5단을 고르면 저장되고 설명이 바뀐다'));
  await page.click('[data-ch="0"]');
  ok(await page.evaluate(() => window.GOGAE.G.S.lv === 5 && !window.GOGAE.G.S.cur.cand) && (await page.$$('#drawers .drawer')).length === 9 && (await page.$$('#chart .cell.open')).length === 0 && (await page.$$('#hudRep i')).length === 3 && /구슬 2/.test(await T('#btnWhy')), P('5단: 서랍 전부 · 빈 차트 · 평판 셋 · 스승 두 알(본디 규칙)'));
  await day(true); d = await db();
  ok(/뗐다/.test(await T('#ldVerdict')) && /직접 고름/.test(await T('#ldLv')) && d.ch.c0.pass === true && d.ch.c0.top === 5 && d.lv.c0 === 1, P('5단 통과 = 그 장을 뗌 · 직접 고른 날은 맞춤 단을 안 건드린다'));
  await page.click('[data-act="home"]');
  ok(await page.$eval('#chapters [data-ch="0"]', e => e.classList.contains('done')) && /뗌/.test(await T('#chapters [data-ch="0"]')), P('뗀 장 표시'));
  await page.click('#lvRow [data-lv="3"]'); await open('&seed=5');
  ok((await pressed()).join() === '3', P('고른 단은 다시 열어도 남아 있다'));
  await page.click('[data-ch="6"]');
  ok(await page.evaluate(() => window.GOGAE.G.S.lv === 3) && (await page.$$('#drawers .drawer')).length === 8 && (await page.$$('#chart .cell.open')).length === 1, P('3단 온병 장: 서랍 여덟 · 칸 하나'));
  await noSide('3단 놀이 화면');
  await page.click('#btnQuit'); await page.click('#ovBody [data-act="home"]');
  await page.click('#lvRow [data-lv="auto"]');
  ok((await pressed()).join() === 'auto' && (await db()).lvMode === 'auto' && /1단 입문/.test(await T('#chapters [data-ch="0"]')), P('맞춤으로 돌아오면 장마다 잡혀 있던 단이 그대로'));

  // ---------- 예전 기록 · 주소의 lv ----------
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ ch: { c1: { best: 70, days: 3, pass: true } }, rx: {} })), KEY); await open();
  ok((await pressed()).join() === 'auto' && /3단 중급/.test(await T('#chapters [data-ch="1"]')) && /뗌/.test(await T('#chapters [data-ch="1"]')) && /1단 입문/.test(await T('#chapters [data-ch="2"]')), P('예전 기록: 맞춤으로 열리고, 이미 뗀 장은 3단에서 시작'));
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ lvMode: 9, lv: 3 })), KEY); await open();
  ok((await pressed()).join() === 'auto', P('엉뚱한 값이 저장돼 있으면 맞춤으로'));
  await open('&lv=4&ch=0&seed=3');
  ok(await page.evaluate(() => window.GOGAE.G.S.lv === 4) && (await page.$$('#drawers .drawer')).length === 9 && (await page.$$('#chart .cell.open')).length === 1, P('주소의 lv 가 단을 정한다(검사 · 사진용)'));
  ok(!errs.length, P('오류 없음: ' + errs.slice(0, 3).join(' / ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch();
  for (const k of ['desktop', 'phone']) await run(browser, k);
  await browser.close();
  console.log(bad.length ? `level 실패 ${bad.length}개 / 확인 ${n}개` : `level ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})();
