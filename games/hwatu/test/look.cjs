// 돌려 보기: 화면 여러 장을 찍고 콘솔 오류를 모은다.  node test/look.cjs [desktop|phone] [씨앗] [六經 번호]
const { chromium, devices } = require('playwright');
const path = require('path');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => require('path').resolve(__dirname, p)).find(p => require('fs').existsSync(p));   // 미리 보기용(dist)이 있으면 그것, 없으면 사이트용
(async () => {
  const kind = process.argv[2] || 'desktop', seed = +process.argv[3] || 12345, six = process.argv[4] === undefined ? 4 : +process.argv[4];
  const browser = await chromium.launch();
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  const url = 'file://' + PAGE + (process.env.FAST === '0' ? '' : '?fast=1');
  await page.addInitScript(([seed, six]) => { window.__seed = seed; window.__six = six; }, [seed, six]);
  await page.goto(url);
  let k = 0; const shot = n => page.screenshot({ path: path.resolve(__dirname, `../shots/${kind}-${String(++k).padStart(2, '0')}-${n}.png`) });
  await shot('title');
  await page.click('[data-act="book"]'); await shot('book-dan');
  await page.click('[data-book="1"]'); await shot('book-light');
  await page.click('[data-book="2"]'); await shot('book-pair');
  await page.evaluate(() => { document.getElementById('ovBody').scrollTop = 600; }); await shot('book-pair-2');
  await page.click('#ovBody [data-act="close"]');
  await page.click('[data-act="start"]'); await shot('how');
  await page.click('#ovBody [data-act="start"]');
  await page.waitForTimeout(200); await shot('game');
  await page.click('#btnHelp'); await shot('peek');
  await page.click('[data-act="groups"]'); await shot('round-jokbo');
  await page.keyboard.press('Escape');
  const st = () => page.evaluate(() => { const { G } = window.__yk, S = G.S; return { turn: S.turn, phase: S.phase, over: S.over, busy: G.busy, ov: !document.getElementById('ov').hidden, msg: document.getElementById('msg').textContent }; });
  const idle = () => page.waitForFunction(() => { const { G } = window.__yk, S = G.S; return !S || !document.getElementById('ov').hidden || (S.turn === 0 && !G.busy && !S.over && S.phase !== 'go'); }, null, { timeout: process.env.FAST === '0' ? 20000 : 5000 });
  // 다 아는 사람처럼: 짝(약군 · 띠 · 光)이 있으면 먹고, 없으면 내려놓는다
  const pick = () => page.evaluate(() => { const { G, YK } = window.__yk, S = G.S; const from = S.phase === 'flip' ? [S.flip] : S.hands[0]; for (const c of from) { const t = S.floor.find(x => YK.link(S, c, x)); if (t !== undefined) return { c, t }; } return { c: from[0], t: null }; });
  let shots = 0;
  for (let guard = 0; guard < 80; guard++) {
    const s = await st();
    if (s.over && s.ov) break;
    if (s.ov) { await page.click('#ovBody [data-act="stop"]'); await idle(); continue; }
    const mv = await pick();
    if (s.phase === 'play') { await page.click(`#hand .card[data-c="${mv.c}"]`); if (guard === 0) await shot('selected'); }
    if (mv.t !== null) await page.click(`#floor .card[data-c="${mv.t}"]`); else await page.click('#btnPut');
    await page.waitForTimeout(30);
    if (shots < 4 && (await page.locator('#msgNews .nw').count()) > 0) { shots++; await shot('news-' + shots); }
    await idle();
    if (guard === 6) await shot('mid');
  }
  await shot('end');
  for (const y of [500, 1000, 1500]) { await page.evaluate(y => { document.getElementById('ovBody').scrollTop = y; }, y); await shot('end-' + y); }
  console.log(await st());
  console.log('errors', errs);
  await browser.close();
})();
