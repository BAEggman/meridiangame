// 화면 사진 몇 장.  node test/look.cjs [desktop|viewer|phone]
const { chromium, devices } = require('playwright');
const path = require('path');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => require('path').resolve(__dirname, p)).find(p => require('fs').existsSync(p));   // 미리 보기용(dist)이 있으면 그것, 없으면 사이트용
(async () => {
  const kind = process.argv[2] || 'desktop';
  const browser = await chromium.launch();
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : { viewport: kind === 'viewer' ? { width: 1200, height: 610 } : { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => { window.__seed = 2024; });
  await page.goto('file://' + PAGE + '?fast=1');
  const shot = async n => { await page.waitForTimeout(380); await page.screenshot({ path: path.resolve(__dirname, `../shots/${kind}-${n}.png`) }); };   // 밝기가 바뀌는 0.2초를 기다렸다 찍는다
  const phase = p => page.waitForFunction(p => window.__ml.G.phase === p, p, { timeout: 5000 });
  const Y = () => page.evaluate(() => { const y = window.__ml.G.R.Y.y; return { id: y.id, d: y.d, u: y.u, yang: y.yang, tf: y.tf, sh: y.sh, co: y.co, cloud: window.__ml.G.R.Y.cloud }; });
  await shot('01-title');
  await page.click('[data-act="start"]'); await shot('02-how');
  await page.click('#ovBody [data-act="go"]'); await page.evaluate(() => window.__ml.hold(true)); await page.waitForTimeout(150); await shot('03-spin');
  let y = await Y();
  await page.evaluate(d => window.__ml.stopAt('A', d), y.d); await shot('04-one-stopped');
  await page.evaluate(u => window.__ml.stopAt('B', u), y.u); await phase('call'); await shot('05-call');
  await page.click(`[data-tg="${y.yang}"]`); if (y.tf) await page.click('[data-tog="tf"]'); if (y.sh) await page.click('[data-tog="sh"]'); if (y.co === '同天符') await page.click('[data-tog="dc"]'); if (y.co === '同歲會') await page.click('[data-tog="ds"]');
  await shot('06-call-picked'); await page.click('[data-act="shout"]'); await phase('done'); await shot('07-done');
  await page.click('[data-act="next"]'); await phase('spin'); y = await Y();
  await page.evaluate(([d, u]) => { window.__ml.stopAt('A', (d + 1) % 5); window.__ml.stopAt('B', (u + 2) % 6); }, [y.d, y.u]); await phase('call'); await shot('08-wrong-fixed');
  await page.click('[data-tg="1"]'); await page.click('[data-tog="tf"]'); await page.click('[data-tog="sh"]'); await shot('09-taeeul-label'); await page.click('[data-act="shout"]'); await phase('done'); await shot('10-done-wrong');
  await page.click('[data-act="table"]'); await shot('11-table'); await page.keyboard.press('Escape');
  // 구름 낀 해가 나올 때까지 넘긴다
  for (let i = 0; i < 8; i++) {
    await page.click('[data-act="next"]'); if (await page.evaluate(() => !document.getElementById('ov').hidden)) break;
    await phase('spin'); y = await Y(); if (y.cloud) { await page.waitForTimeout(350); await shot('12-cloud'); }
    await page.evaluate(([d, u]) => { window.__ml.stopAt('A', d); window.__ml.stopAt('B', u); }, [y.d, y.u]); await phase('call');
    await page.click(`[data-tg="${y.yang}"]`); await page.click('[data-act="shout"]'); await phase('done');
  }
  if (await page.evaluate(() => document.getElementById('ov').hidden)) await page.click('[data-act="next"]');
  await page.waitForTimeout(100); await shot('13-end');
  console.log(await page.evaluate(() => ({ thread: window.__ml.G.R.thread, lives: window.__ml.G.R.lives, log: window.__ml.G.R.log.length, msg: document.getElementById('msg').textContent })));
  console.log('errors', errs);
  await browser.close();
})();
