// 화면 찍기.   node test/look.cjs [넣을 폴더]      창 크기마다 첫 화면 · 첫 주문 · 도는 기계 · 끝 창 · 해마다 주문
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), out = path.resolve(process.argv[2] || '/tmp/gongbang'), url = 'file://' + path.resolve(__dirname, '../index.html') + '?all';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  await Promise.all([[1280, 800], [390, 844], [844, 390]].map(async ([w, h]) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 900, hasTouch: w < 900 })).newPage(), shot = n => p.screenshot({ path: `${out}/${w}_${n}.png` }); p.on('pageerror', e => console.log('오류', w, e.message));
    const ref = id => p.evaluate(id => { GBUI.start(id); GBUI.helpOv(); document.querySelector('[data-act=refgo]').click(); GBUI.play(); }, id);
    await p.goto(url); await p.waitForTimeout(600); await shot('첫화면'); await p.evaluate(() => GBUI.start('a1')); await p.waitForTimeout(300); await shot('첫주문');
    await ref('d2'); await p.waitForTimeout(7000); await shot('간지에서짓기'); await p.evaluate(() => { GBUI.halt(); GBUI.db().speed = 3; }); await ref('e4'); await p.waitForTimeout(1500); await shot('온해'); await p.waitForFunction('GBUI.G.run === "win"'); await p.waitForTimeout(500); await shot('끝'); await p.evaluate(() => { document.getElementById('ov').hidden = true; GBUI.start('year'); }); await p.waitForTimeout(300); await shot('해마다');
    await p.evaluate(() => GBUI.how()); await p.waitForTimeout(300); await shot('놀이법');
  })); await b.close();
})();
