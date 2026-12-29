// 화면 사진 몇 장.  node test/look.cjs [desktop|viewer|phone|small|side|pad]    → shots/
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));   // 미리 보기용(dist)이 있으면 그것, 없으면 사이트용
const KIND = { desktop: { viewport: { width: 1440, height: 760 } }, viewer: { viewport: { width: 1200, height: 610 } }, phone: { ...devices['iPhone 14'], viewport: { width: 390, height: 664 } }, small: { ...devices['iPhone SE'], viewport: { width: 360, height: 560 } }, side: { ...devices['iPhone 14 landscape'], viewport: { width: 750, height: 340 } }, pad: { viewport: { width: 820, height: 1100 }, hasTouch: true } };
(async () => {
  const kinds = process.argv[2] ? process.argv[2].split(',') : ['desktop'], want = process.argv[3] ? process.argv[3].split(',') : null;
  const browser = await chromium.launch(); fs.mkdirSync(path.resolve(__dirname, '../shots'), { recursive: true });
  await Promise.all(kinds.map(async kind => {
    const ctx = await browser.newContext({ ...KIND[kind], deviceScaleFactor: +process.env.DPR || 1 }), page = await ctx.newPage(), errs = [];
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
    await page.addInitScript(() => { window.__seed = 2024; });
    await page.goto('file://' + PAGE + '?fast=1');
    const shot = async n => { if (want && !want.some(w => n.includes(w))) return; await page.waitForTimeout(300); await page.screenshot({ path: path.resolve(__dirname, `../shots/${kind}-${n}.png`) }); };   // 밝기가 바뀌는 0.2초를 기다렸다 찍는다
    const phase = p => page.waitForFunction(p => window.__ml.G.phase === p, p, { timeout: 5000 });
    const stop = (miss = {}) => page.evaluate(miss => { const { G, ML, D, stopAt } = window.__ml; G.R.Y.q.wheels.forEach(w => { const n = ML.cells(D, w.kind).length; stopAt(w.slot, (w.want + (miss[w.slot] || 0)) % n); }); }, miss);
    const call = how => page.evaluate(how => { const { G } = window.__ml; G.R.Y.q.calls.forEach(c => c.opts.forEach((o, i) => { const on = c.many ? c.want.includes(o.v) : c.want === o.v; if (how === 'right' ? on : c.many ? i === 0 : i === 0) document.querySelector(`[data-pick="${c.id}:${i}"]`).click(); })); }, how);
    const force = id => page.evaluate(id => { const { G, D } = window.__ml; G.R.items[G.R.i + 1] = { yi: D.years.findIndex(y => y.id === id) }; }, id);
    await shot('01-title');
    await page.click('[data-act="start"]'); await shot('02-how');
    await page.click('#ovBody [data-act="go"]'); await page.evaluate(() => window.__ml.hold(true)); await page.waitForTimeout(150); await shot('03-spin');
    await stop(); await phase('call'); await shot('04-call-first'); await call('right'); await page.click('[data-act="shout"]'); await phase('done'); await shot('05-done-first');
    const years = { '乙酉': 'tai', '壬寅': 'trap', '丁卯': 'sh', '癸酉': 'ds', '丁亥': 'tf', '甲辰': 'shdc' }; let k = 6;
    for (const id in years) {
      await force(id); await page.click('[data-act="next"]'); await phase('spin'); await page.evaluate(() => window.__ml.hold(true));
      if (id === '乙酉') await page.evaluate(() => window.__ml.stopAt('C', window.__ml.G.R.Y.q.wheels[1].want)), await shot(`${String(k).padStart(2, '0')}-one`);
      await page.evaluate(() => { const { G, W, ML, D, stopAt } = window.__ml; G.R.Y.q.wheels.forEach(w => { if (W[w.slot].on) stopAt(w.slot, w.want); }); });
      await phase('call'); await call('right'); await shot(`${String(k).padStart(2, '0')}-${years[id]}-call`);
      if (id === '癸酉') await page.evaluate(() => { window.__ml.G.call.sm = ['tf']; });
      await page.click('[data-act="shout"]'); await phase('done'); await shot(`${String(k++).padStart(2, '0')}-${years[id]}-done`);
    }
    await page.click('[data-act="next"]'); await phase('spin'); await stop({ A: 1, B: 2 }); await phase('call'); await shot('12-wrong'); await call('x'); await page.click('[data-act="shout"]'); await phase('done'); await shot('13-wrong-done');
    await page.click('[data-act="table"]'); await shot('14-table'); await page.keyboard.press('Escape');
    for (let i = 0; i < 4; i++) {
      await page.click('[data-act="next"]'); if (await page.evaluate(() => !document.getElementById('ov').hidden)) break;
      await phase('spin'); if (await page.evaluate(() => window.__ml.G.R.Y.cloud)) await shot('15-cloud');
      await stop(); await phase('call'); await call('right'); await page.click('[data-act="shout"]'); await phase('done');
    }
    if (await page.evaluate(() => document.getElementById('ov').hidden)) await page.click('[data-act="next"]');
    await page.waitForTimeout(100); await shot('16-end');
    await page.click('#ovBody [data-act="sixty"]'); await shot('17-sixty'); await page.click('[data-yr="21"]'); await shot('18-sixty-year');
    console.log(kind, 'errors', errs);
    await ctx.close();
  }));
  await browser.close();
})();
