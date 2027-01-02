// 맞고를 한 판 돌리며 화면을 찍는다: node test/look_a.cjs [desktop|phone] [단] [씨앗]
const { chromium, devices } = require('playwright'); const path = require('path');
(async () => {
  const kind = process.argv[2] || 'desktop', tier = +(process.argv[3] || 1), seed = +(process.argv[4] || 7);
  const b = await chromium.launch(); const ctx = await b.newContext(kind === 'phone' ? { ...devices['iPhone 14'], deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage(), errs = []; p.setDefaultTimeout(6000); process.on('unhandledRejection', e => { console.log('멈춤', String(e).slice(0, 300), errs); process.exit(1); }); p.on('pageerror', e => errs.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(s => { window.__seed = s; }, seed); await p.goto('file://' + path.resolve(__dirname, '../index.html') + '?fast=1'); await p.waitForTimeout(700);
  const shot = n => p.screenshot({ path: `/tmp/v/a_${kind}_${tier}_${n}.png` });
  await shot('home'); await p.click(`[data-act="play"][data-g="a"][data-tier="${tier}"]`); await p.waitForTimeout(400); await shot('start');
  let k = 0;
  for (let i = 0; i < 200; i++) {
    const s = await p.evaluate(() => { const g = K.A.G, S = g.S; return { over: S.over, busy: g.busy, phase: g.phase, turn: S.turn, ov: !document.querySelector('#ov').hidden, id: K.ov.id }; });
    if (s.ov) { if (s.id === 'gostop') { await shot('gostop'); await p.click(process.env.GO ? '[data-act="a:go"]' : '[data-act="a:stop"]'); await p.waitForTimeout(300); continue; } break; }
    if (s.busy || s.turn !== 0) { await p.waitForTimeout(60); continue; }
    const mv = await p.evaluate(() => { const g = K.A.G, S = g.S; if (g.phase === 'flip') { const m = MG.mates(S, g.fl); return { f: m[0] || null, flip: true }; } for (const c of S.hands[0]) { const m = MG.mates(S, c); if (m.length) return { c, f: m[0] }; } return { c: S.hands[0][0], f: null }; });
    if (!mv.flip) await p.click(`#aHand [data-c="${mv.c}"]`);
    if (k++ === 1) await shot('sel');
    if (mv.f) await p.click(`#aFloor [data-c="${mv.f}"]`, { position: { x: 8, y: 30 }, force: true }); else await p.click('#aPut');
    await p.waitForTimeout(80); if (k === 4) await shot('mid'); if (k === 6) await shot('late');
  }
  await p.waitForTimeout(300); await shot('end');
  console.log(await p.evaluate(() => ({ win: K.A.G.S.win, over: K.A.G.S.over, stat: K.A.G.S.stat, ov: K.ov.id, a: K.db.a }))); console.log('오류', errs); await b.close();
})();
