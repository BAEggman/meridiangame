// 처방전 검수대 난이도 검사: 처음 화면의 난이도 고르기 · 단마다 달라지는 화면 · 맞춤 난이도가 오르내리는 것.   node test/level.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const KEY = 'geomsu.v1';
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
  const st = () => page.evaluate(() => { const G = window.GEOMSU.G, S = G.S; if (!S) return null; const d = S.desk; return { phase: S.phase, ov: document.getElementById('ov').hidden ? '' : G.ovId, lv: S.lv, t: S.t, lines: d ? d.lines.map(l => l.vals.length) : [], bad: d && d.bad, fix: d && d.fix, strikes: S.strikes, arrived: S.arrived }; });
  const tick = sec => page.evaluate(s => window.GEOMSU.step(s), sec);
  const idle = () => page.waitForFunction(() => !window.GEOMSU.G.busy, null, { timeout: 8000 });
  const desk = async () => { for (let i = 0; i < 400; i++) { const s = await st(); if (!s || s.phase !== 'idle' || s.ov === 'end') return s; await tick(.2); } return st(); };
  const other = s => { for (let i = 0; i < s.lines.length; i++) for (let j = 0; j < s.lines[i]; j++) if (!s.bad || s.bad.k !== i + '-' + j) return i + '-' + j; };
  const noSide = async m => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), P(m + ': 옆으로 넘치지 않는다'));
  const pressed = () => page.$$eval('#lvRow [aria-pressed="true"]', e => e.map(x => x.dataset.lv));
  // 하루를 끝까지: good 이면 다 맞게, 아니면 다 틀리게 본다
  const day = async good => {
    for (let g = 0; g < 40; g++) {
      const s = await desk(); if (!s || s.ov === 'end' || s.phase === 'end') break;
      if (good) { if (s.bad) { await page.click(`[data-tk="${s.bad.k}"]`); await page.click('#btnReject'); await idle(); if ((await st()).phase === 'fix') await page.click(`[data-fix="${s.fix.indexOf(s.bad.was)}"]`); } else await page.click('#btnPass'); await idle(); }
      else { if (s.bad) await page.click('#btnPass'); else { await page.click(`[data-tk="${other(s)}"]`); await page.click('#btnReject'); } await idle(); await page.click('#btnAck'); await idle(); }
    }
    await page.waitForFunction(() => window.GEOMSU.G.ovId === 'end' && !window.GEOMSU.G.busy, null, { timeout: 15000 });
  };

  // ---------- 처음 화면: 맞춤이 기본 ----------
  await open('&seed=11');
  ok((await page.$$('#lvRow [data-act="lv"]')).length === 6 && (await pressed()).join() === 'auto', P('난이도 단추 여섯(맞춤 + 다섯 단) · 처음에는 맞춤'));
  ok(/1단에서 시작/.test(await T('#lvNote')) && (await page.$$eval('#days .lvtag', e => e.map(x => x.textContent))).join() === Array(6).fill('1단 입문').join(), P('맞춤: 날마다 1단에서 시작한다고 알려 준다'));
  await noSide('처음 화면');

  // ---------- 1단: 틀린 값이 든 장인지 적어 줌 · 두 줄 · 벌점 다섯 · 규정집을 펴면 시계가 선다 ----------
  await page.click('[data-day="0"]');
  ok(/1단 입문/.test(await T('#introLv')) && /시계가 선다/.test(await T('#ovBody')) && /26초에서 20초/.test(await T('#ovBody')), P('시작 창: 단 · 손님 간격 두 배 · 규정집을 펴면 시계가 선다'));
  await page.click('[data-act="open"]');
  let s = await desk();
  ok(s.lv === 1 && s.lines.length === 2 && (await page.$$('#hudStrikes i')).length === 5 && /1단/.test(await T('#hudDay')), P('1단: 처방전 두 줄 · 벌점 다섯 · 위에 단이 적혀 있다'));
  ok((await T('#slip .tell')) === (s.bad ? '틀린 값 하나' : '틀린 값 없음') && (await page.$eval('#slip .tell', e => e.classList.contains('bad'))) === !!s.bad, P('1단: 처방전 머리에 틀린 값이 있는지 적혀 있다'));
  await noSide('1단 놀이 화면');
  const t0 = (await st()).t; await page.click('#btnBook'); await tick(3); const t1 = (await st()).t;
  ok(t1 === t0 && (await st()).ov === 'book', P('1단: 규정집을 펴 놓은 동안 시계가 선다'));
  await page.click('#ovBody [data-act="close"]'); await tick(.5); ok((await st()).t > t1, P('규정집을 덮으면 시계가 다시 간다'));
  await page.click('#btnHow'); ok((await page.$$('#ovBody ol > li')).length === 8 && /5단 명의/.test(await T('#ovBody')), P('놀이법에 난이도 다섯 단이 적혀 있다')); await page.click('#ovBody [data-act="close"]');
  // 통과 → 맞춤이 2단으로 올린다
  await day(true);
  let r = await page.evaluate(() => GS.result(window.GEOMSU.G.S)), d = await db();
  ok(r.pass && r.lv === 1 && /1단 입문 통과/.test(await T('#ldVerdict')) && !/뗐다/.test(await T('#ldVerdict')), P('1단 통과: 「뗐다」가 아니라 단 통과로 적힌다'));
  ok(/2단 초급/.test(await T('#ldLv')) && /오른다/.test(await T('#ldLv')) && Object.values(d.lv).join() === '2', P('맞춤: 통과하면 다음에 2단'));
  const id0 = Object.keys(d.day)[0];
  ok(d.day[id0].top === 1 && d.day[id0].pass === false && d.lv[id0] === 2, P('기록: 통과한 단 · 「뗌」은 아님 · 맞춤 단'));
  await noSide('하루 마감');
  // 한 번 더 = 2단: 세 줄까지 · 벌점 넷 · 머리 표시 있음
  await page.click('[data-act="again"]'); await page.click('[data-act="open"]'); s = await desk();
  ok(s.lv === 2 && s.lines.length <= 3 && (await page.$$('#hudStrikes i')).length === 4 && (await page.$$('#slip .tell')).length === 1, P('2단: 세 줄까지 · 벌점 넷 · 머리 표시'));
  // 다 틀려 문을 닫는다 → 1단으로 내린다
  await day(false);
  r = await page.evaluate(() => GS.result(window.GEOMSU.G.S)); d = await db();
  ok(r.closed && r.miss === 4 && /1단 입문/.test(await T('#ldLv')) && /내린다/.test(await T('#ldLv')) && d.lv[id0] === 1 && d.day[id0].top === 1, P('맞춤: 문을 닫으면 한 단 내린다 · 통과한 단 기록은 그대로'));
  await page.click('[data-act="home"]');
  ok(/1단 입문/.test(await T('#days [data-day="0"]')) && /1단 통과/.test(await T('#days [data-day="0"]')) && !(await page.$eval('#days [data-day="0"]', e => e.classList.contains('done'))), P('날 고르기: 지금 단과 통과한 단이 보이고 「뗌」은 아니다'));

  // ---------- 단을 직접 고른다 ----------
  await page.click('#lvRow [data-lv="5"]');
  ok((await pressed()).join() === '5' && (await db()).lvMode === 5 && /본디 규칙/.test(await T('#lvNote')) && (await page.$$('#days .lvtag')).length === 0, P('5단을 고르면 저장되고 설명이 바뀐다'));
  await page.click('[data-day="0"]');
  ok(/손님은 온다/.test(await T('#ovBody')) && /13초에서 10초/.test(await T('#ovBody')), P('5단 시작 창: 본디 간격 · 규정집을 펴도 손님이 온다'));
  await page.click('[data-act="open"]'); s = await desk();
  ok(s.lv === 5 && (await page.$$('#hudStrikes i')).length === 3 && (await page.$$('#slip .tell')).length === 0, P('5단: 벌점 셋 · 머리 표시 없음(본디 규칙)'));
  const t2 = (await st()).t; await page.click('#btnBook'); await tick(1); ok((await st()).t > t2, P('5단: 규정집을 펴 놓아도 시계가 간다')); await page.click('#ovBody [data-act="close"]');
  await day(true); d = await db();
  ok(/뗐다/.test(await T('#ldVerdict')) && /직접 고름/.test(await T('#ldLv')) && d.day[id0].pass === true && d.day[id0].top === 5 && d.lv[id0] === 1, P('5단 통과 = 그날을 뗌 · 직접 고른 날은 맞춤 단을 안 건드린다'));
  await page.click('[data-act="home"]');
  await page.click('#lvRow [data-lv="3"]'); await open('&seed=5');
  ok((await pressed()).join() === '3', P('고른 단은 다시 열어도 남아 있다'));
  await page.click('#lvRow [data-lv="auto"]');
  ok((await pressed()).join() === 'auto' && (await db()).lvMode === 'auto' && /1단 입문/.test(await T('#days [data-day="0"]')), P('맞춤으로 돌아오면 날마다 잡혀 있던 단이 그대로'));
  // 연습(느긋)은 맞춤을 안 움직인다
  await page.click('#btnPace'); await page.click('#btnPace');      // 보통 → 장날 → 느긋
  if ((await db()).pace !== 'slow') await page.click('#btnPace');
  await page.click('[data-day="1"]'); await page.click('[data-act="open"]'); await day(true); d = await db();
  ok(/연습 날/.test(await T('#ldLv')) && d.lv[Object.keys(d.day).find(k => k !== id0)] === 1, P('연습 날은 맞춤 난이도가 안 움직인다'));

  // ---------- 예전 기록 · 주소의 lv ----------
  await page.evaluate(([k, id]) => localStorage.setItem(k, JSON.stringify({ day: { [id]: { best: 90, days: 3, pass: true } }, f: {} })), [KEY, id0]); await open();
  ok((await pressed()).join() === 'auto' && /3단 중급/.test(await T('#days [data-day="0"]')) && /뗌/.test(await T('#days [data-day="0"]')) && /1단 입문/.test(await T('#days [data-day="1"]')), P('예전 기록: 맞춤으로 열리고, 이미 뗀 날은 3단에서 시작'));
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ lvMode: 9, lv: 3 })), KEY); await open();
  ok((await pressed()).join() === 'auto', P('엉뚱한 값이 저장돼 있으면 맞춤으로'));
  await open('&lv=4&day=0&seed=3');
  ok(await page.evaluate(() => window.GEOMSU.G.S.lv === 4), P('주소의 lv 가 단을 정한다(검사 · 사진용)'));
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
