// 돌려 보기: 화면 여러 장을 찍고 콘솔 오류를 모은다.  node test/look.cjs [desktop|small|phone] [sb|sc|mm|all] [씨앗]      FAST=0 이면 연출을 켠 채로(진짜 시계로 간다)
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || path.resolve(__dirname, '../index.html');
(async () => {
  const kind = process.argv[2] || 'desktop', pal = process.argv[3] || 'sb', seed = +process.argv[4] || 4242, fast = process.env.FAST !== '0', fade = process.env.FADE || '';
  const browser = await chromium.launch();
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'], deviceScaleFactor: 2 } : { viewport: kind === 'small' ? { width: 1024, height: 700 } : { width: 1512, height: 860 }, deviceScaleFactor: 1 });
  if (fade) await ctx.addInitScript(f => { if (!localStorage.getItem('munjigi.v1')) localStorage.setItem('munjigi.v1', JSON.stringify({ fade: f })); }, fade);
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.goto('file://' + PAGE + `?seed=${seed}` + (fast ? '&fast=1' : '') + (process.env.DEEP ? '&deep=1' : ''));
  fs.mkdirSync(path.resolve(__dirname, '../shots'), { recursive: true });
  let k = 0; const shot = n => page.screenshot({ path: path.resolve(__dirname, `../shots/${kind}${fast ? '' : '-live'}-${pal}-${String(++k).padStart(2, '0')}-${n}.png`) });
  const wait = ms => page.waitForTimeout(fast ? 20 : ms);
  const st = () => page.evaluate(() => { const G = window.MUNJIGI.G, S = G.S, c = S && S.cur; return S ? { phase: S.phase, gate: S.gate, side: c && c.side, name: c && c.names.indexOf(c.z.w), key: c && c.slots[c.at] && c.slots[c.at].picks.indexOf(c.slots[c.at].right), at: c && c.at, lives: S.lives, lamps: S.lamps, ov: G.ovId } : null; });
  const idle = () => page.waitForFunction(() => !window.MUNJIGI.G.busy, null, { timeout: 12000 });
  const opp = s => (s.side === 'l' ? '#gR' : '#gL'), mine = s => (s.side === 'l' ? '#gL' : '#gR');
  await shot('title');
  await page.click('[data-act="how"]'); await wait(300); await shot('how'); await page.click('#ovBody [data-act="close"]');
  await page.click(`[data-bookof="${pal}"]`); await wait(300); await shot('book'); await page.click('#ovBody [data-act="close"]');
  await page.click(`[data-pal="${pal}"]`); await wait(400); await shot('intro');
  await page.click('[data-act="enter"]'); await wait(900);
  // 첫 문: 바르게
  let s = await st(); await shot('g1-face');
  if (!fast) { await page.click(mine(s)); await page.waitForTimeout(520); await shot('g1-hit'); } else await page.click(mine(s));
  await idle(); await wait(300); await shot('g1-mask');
  s = await st(); await page.click(`[data-tile="${s.name}"]`); if (!fast) { await page.waitForTimeout(420); await shot('g1-flip'); } await idle(); await wait(300); await shot('g1-lock');
  s = await st(); await page.click(`[data-tile="${(s.key + 1) % 4}"]`); await wait(300); await shot('g1-lock-bad');
  for (let i = 0; i < 6; i++) { s = await st(); if (s.phase !== 'lock') break; await page.click(`[data-tile="${s.key}"]`); await idle(); await wait(120); if (i === 0) await shot('g1-lock-2'); }
  await wait(900); await shot('g1-open');
  await page.click('#btnGo'); if (!fast) { await page.waitForTimeout(330); await shot('zoom'); } await idle(); await wait(700);
  // 둘째 문: 가짜를 고르고 정체도 틀린다
  s = await st(); await page.click('[data-act="pulse"]'); if (!fast) { await page.waitForTimeout(1500); await shot('pulse'); } await idle(); await wait(200); await shot('g2-pulsed');
  await page.click(opp(s)); await idle(); await wait(300); await shot('g2-wrong');
  s = await st(); await page.click(`[data-tile="${(s.name + 1) % 4}"]`); await idle(); await wait(300); await shot('g2-lock');
  const finish = async () => { for (let i = 0; i < 8; i++) { s = await st(); if (s.phase !== 'lock') break; await page.click(`[data-tile="${s.key}"]`); await idle(); await wait(60); } };
  await finish(); await wait(500); await page.click('#btnGo'); await idle(); await wait(700);
  for (let g = 3; g <= 9; g++) {
    s = await st(); if (s.phase !== 'face') break;
    if (g === 4 || g === 7 || g === 9) await shot(`g${g}-face`);
    await page.click(mine(s)); await idle(); await wait(200);
    s = await st(); if (g === 4 || g === 7) await shot(`g${g}-mask`);
    await page.click(`[data-tile="${s.name}"]`); await idle(); await wait(200);
    if (g === 4 || g === 7) await shot(`g${g}-lock`);
    await finish(); await wait(600); if (g === 7 || g === 9) await shot(`g${g}-open`);
    await page.click('#btnGo'); await idle(); await wait(700);
  }
  await page.waitForFunction(() => window.MUNJIGI.G.ovId === 'end'); await idle(); await wait(600); await shot('end');
  await page.click('[data-act="home"]'); await wait(200); await shot('title-after');
  console.log(errs.length ? errs.join('\n') : '오류 없음', JSON.stringify(await page.evaluate(() => { const d = window.MUNJIGI.db(); return { pal: d.pal, mask: Object.keys(d.mask).length }; })));
  await browser.close(); if (errs.length) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
