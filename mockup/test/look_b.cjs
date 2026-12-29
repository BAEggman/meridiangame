// 글도깨비의 밤을 한 밤 풀며 화면을 찍는다: node test/look_b.cjs [desktop|phone] [단] [씨앗]
const { chromium, devices } = require('playwright'); const path = require('path');
(async () => {
  const kind = process.argv[2] || 'desktop', tier = +(process.argv[3] || 1), seed = +(process.argv[4] || 7);
  const b = await chromium.launch(); const ctx = await b.newContext(kind === 'phone' ? { ...devices['iPhone 14'], deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage(), errs = []; p.setDefaultTimeout(6000); process.on('unhandledRejection', e => { console.log('멈춤', String(e).slice(0, 300), errs); process.exit(1); }); p.on('pageerror', e => errs.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(s => { window.__seed = s; }, seed); await p.goto('file://' + path.resolve(__dirname, '../index.html') + '?fast=1'); await p.waitForTimeout(600);
  const shot = n => p.screenshot({ path: `/tmp/v/b_${kind}_${tier}_${n}.png` });
  await p.click(`[data-act="play"][data-g="b"][data-tier="${tier}"]`); await p.waitForTimeout(300); await shot('intro'); await p.click('[data-k="go"]'); await shot('s1');
  const cast = await p.evaluate(() => GB.TIER[K.B.G.tier].cast);
  await p.click(`#bReg [data-f="${cast[1]}"]`); await p.waitForTimeout(80); await shot('s1sel');
  await p.click('[data-k="tab2"]'); await p.waitForTimeout(150); await shot('s2'); await p.click('[data-k="tab3"]'); await p.waitForTimeout(150); await shot('s3');
  await p.click('[data-k="pick"]'); await p.waitForTimeout(150); await shot('pick'); await p.click('#ovBody [data-k="x"]');
  if (tier < 4) { await p.click('[data-k="peek"]'); await p.waitForTimeout(80); await shot('peek'); }
  let i = 0; for (const f of cast) {
    await p.click(`#bReg [data-f="${f}"]`); await p.click('[data-k="pick"]'); await p.click(`#ovBody [data-n="${f}"]`); await p.waitForTimeout(60); i++;
    if (i === 2) await shot('two');
    if (await p.evaluate(() => K.ov.id === 'bok')) { if (i === 3) await shot('three'); await p.click('#ovBody [data-k="ok"]'); await p.waitForTimeout(80); }
  }
  await shot('who'); await p.evaluate(() => document.querySelector('#bScene [data-f="nan"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(80); await shot('whono');
  await p.evaluate(() => document.querySelector('#bScene [data-f="son"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(150); await shot('end');
  console.log(await p.evaluate(() => ({ phase: K.B.G.phase, done: Object.keys(K.B.G.done).length, b: K.db.b, k: K.db.k }))); console.log('오류', errs); await b.close();
})();
