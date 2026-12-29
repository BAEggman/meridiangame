// 환약 단지를 가상 손님이 해 보며 화면을 찍는다: node test/look_c.cjs [desktop|phone] [단] [씨앗] [아는 정도]
const { chromium, devices } = require('playwright'); const path = require('path');
(async () => {
  const kind = process.argv[2] || 'desktop', tier = +(process.argv[3] || 1), seed = +(process.argv[4] || 7), know = +(process.argv[5] || .6);
  const b = await chromium.launch(); const ctx = await b.newContext(kind === 'phone' ? { ...devices['iPhone 14'], deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage(), errs = []; p.setDefaultTimeout(6000); process.on('unhandledRejection', e => { console.log('멈춤', String(e).slice(0, 300), errs); process.exit(1); }); p.on('pageerror', e => errs.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(s => { window.__seed = s; }, seed); await p.goto('file://' + path.resolve(__dirname, '../index.html') + '?fast=1'); await p.waitForTimeout(600);
  const shot = n => p.screenshot({ path: `/tmp/v/c_${kind}_${tier}_${n}.png` });
  await p.click(`[data-act="play"][data-g="c"][data-tier="${tier}"]`); await p.waitForTimeout(300); await shot('how'); await p.click('#ovBody [data-k="ok"]'); await p.waitForTimeout(400); await shot('start');
  // 놀이의 시계를 손으로 돌려 빨리 해 본다
  const go = n => p.evaluate(([n, know]) => { const C = K.C, G = C.G; let k = 0; for (let i = 0; i < n && !G.S.over && !G.S.clear; i++) { const S = G.S, m = CP.mates(S, S.cur.id); if (m.length && Math.random() < know) G.x = m.sort((a, b) => a.y - b.y)[0].x; else G.x = 45 + Math.random() * (S.W - 90); G.cool = 0; C.drop(); k++; for (let j = 0; j < 45; j++) C.tick(1 / 60); } return { balls: G.S.balls.length, done: G.S.done.length, over: G.S.over, clear: G.S.clear, score: G.S.score }; }, [n, know]);
  console.log(await go(9)); await p.waitForTimeout(120); await shot('mid'); console.log(await go(16)); await p.waitForTimeout(120); await shot('late'); if (tier === 3) { await p.keyboard.press('h'); await p.waitForTimeout(100); await shot('hint'); }
  const r = await go(300); console.log(r); await p.waitForTimeout(500); await shot('end'); console.log(await p.evaluate(() => ({ ov: K.ov.id, c: K.db.c }))); console.log('오류', errs); await b.close();
})();
