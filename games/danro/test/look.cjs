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
  const shot = n => page.screenshot({ path: path.resolve(__dirname, `../shots/${kind}-${n}.png`) });
  await shot('01-title');
  await page.click('[data-act="start"]'); await shot('02-how');
  await page.click('#ovBody [data-act="go"]'); await page.waitForTimeout(100); await shot('03-day1');
  const sel = async h => { const i = await page.evaluate(h => window.__dr.D.items.findIndex(x => x.h === h), h); await page.click(`#mats [data-m="${i}"]`); };
  const fire = async h => { const i = await page.evaluate(h => window.__dr.D.fur.findIndex(x => x.h === h), h); await page.click(`#furs [data-f="${i}"]`); };
  await sel('飮食物'); await shot('04-selected'); await fire('脾胃'); await shot('05-made-base');
  await sel('水穀精氣'); await fire('肺'); await shot('06-wrong');
  await sel('水穀精氣'); await fire('中焦'); await sel('營氣'); await shot('07-made');
  await page.click('[data-act="book"]'); await shot('08-book'); await page.keyboard.press('Escape');
  console.log(await page.evaluate(() => { const T = window.__dr.G.R.T; return { fuel: T.fuel, orders: T.orders.map(o => window.__dr.D.items[o.want].h + (o.done ? '✓' : '')), msg: document.getElementById('msg').textContent }; }));
  console.log('errors', errs);
  await browser.close();
})();
