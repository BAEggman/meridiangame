// 돌려 보기: 화면 여러 장을 찍고 콘솔 오류를 모은다.  node test/look.cjs [desktop|phone|switch] [장 번호] [씨앗]      FAST=0 이면 연출을 켠 채로
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
(async () => {
  const kind = process.argv[2] || 'desktop', ci = +process.argv[3] || 0, seed = +process.argv[4] || 4242, fast = process.env.FAST !== '0';
  const browser = await chromium.launch();
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : kind === 'switch' ? { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.goto('file://' + PAGE + `?seed=${seed}` + (fast ? '&fast=1' : ''));
  fs.mkdirSync(path.resolve(__dirname, '../shots'), { recursive: true });
  let k = 0; const shot = n => page.screenshot({ path: path.resolve(__dirname, `../shots/${kind}${fast ? '' : '-live'}-${String(++k).padStart(2, '0')}-${n}.png`) });
  const wait = ms => page.waitForTimeout(fast ? 30 : ms);
  const st = () => page.evaluate(() => { const S = window.GOGAE.G.S; return S ? { phase: S.phase, c: S.cur && S.cur.c, n: GG.chapter(S).cases.length, busy: window.GOGAE.G.busy, beads: S.beads, coins: S.coins, rep: S.rep, pos: S.pos, q: S.queue.length } : null; });
  const idle = () => page.waitForFunction(() => !window.GOGAE.G.busy, null, { timeout: 8000 });
  await shot('title');
  await page.click('[data-act="how"]'); await wait(300); await shot('how'); await page.click('#ovBody [data-act="close"]');
  await page.click(`[data-bookch="${ci}"]`); await wait(300); await shot('book'); await page.click('#ovBody [data-act="close"]');
  await page.click(`[data-ch="${ci}"]`); await wait(500); await shot('game');
  await page.click('[data-b="han"]'); await wait(700); await page.click('[data-b="maek"]'); await wait(900); await page.click('[data-b="dusin"]'); await wait(700); await shot('asked');
  await page.click('#btnWhy'); await wait(600); await shot('why');
  await page.click('#btnMark'); let s = await st(); await page.click(`[data-d="${(s.c + 2) % s.n}"]`); await page.click('#btnMark'); await wait(200); await shot('marked');
  await page.click(`[data-d="${(s.c + 1) % s.n}"]`); if (!fast) { await page.waitForTimeout(430); await shot('stamp-wrong-hit'); } await idle(); await wait(500); await shot('wrong');
  await page.click('#btnNext'); await wait(500);
  s = await st(); await page.click('[data-b="hyung"]'); await wait(500);
  await page.click(`[data-d="${s.c}"]`); if (!fast) { await page.waitForTimeout(430); await shot('stamp-right-hit'); } await idle(); await wait(700); await shot('right');
  await page.click('#btnNext'); await wait(400);
  await page.click('#btnBook'); await wait(300); await shot('book-ingame'); await page.click('#ovBody [data-act="close"]');
  for (let g = 0; g < 30; g++) {
    s = await st(); if (!s || s.phase === 'end') break;
    if (s.phase === 'ask') { if (s.beads > 2) await page.click('[data-b="pyeon"]'); await page.click(`[data-d="${s.c}"]`); await idle(); await wait(300); }
    s = await st(); if (s.phase === 'verdict') { await page.click('#btnNext'); await wait(200); }
    if (await page.evaluate(() => window.GOGAE.G.ovId === 'end')) break;
  }
  await idle(); await wait(2500); await shot('end');
  console.log(JSON.stringify(await page.evaluate(() => ({ ov: window.GOGAE.G.ovId, db: JSON.parse(localStorage.getItem('gogae.v1') || '{}').ch }))));
  await page.click('[data-act="home"]'); await wait(200); await shot('title-after');
  console.log(errs.length ? '오류 ' + errs.length + '\n' + errs.join('\n') : `look ok · ${kind}${fast ? '' : ' · 연출 켬'} · ${k}장`);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
