// 첫 화면의 머리줄과 듀얼센스(브라우저 · 가짜 듀얼센스 sense.cjs).   node kit/test/bar.cjs
// 게임의 처음 화면에만 있던 「듀얼센스 켬 · 끔」이 꺼진 채, 또는 마우스를 기다리는 채 하루 동안 눈에 안 띄었다(2026-12-26). 그래서:
//  1. 게임이 열려 있는 동안 머리줄에 같은 단추가 선다. 보통 컨트롤러에는 안 선다. 누르면 게임의 것이 켜지고 꺼진다.
//  2. 컨트롤러로만 게임을 열면 크롬이 소리 틀을 안 열어 준다. 머리줄을 포함해 화면 어디든 마우스로 한 번 누르면 켜진다.
//  3. 패(천기패 등)는 모터 떨림을 보낸다. 듀얼센스가 그것을 받으면 떨림판이 쉬므로, 받았다고 적어 두고 다음 게임은 깨울 때까지 보통 진동으로 떤다.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), vm = require('vm'), sense = require('./sense.cjs');
const ROOT = path.resolve(__dirname, '../../..'), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg' };
const card = fs.readFileSync(path.join(ROOT, 'cards/index.html'), 'utf8'), subjects = vm.runInNewContext(card.slice(card.indexOf('const books=[\n'), card.indexOf('const get=id=>document.getElementById(id);\n')) + ';subjects');
let n = 0; const bad = []; const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } }, wait = ms => new Promise(r => setTimeout(r, ms));
// 카드는 제 과목 쪽에 선다: [과목 줄, 카드]
const spot = i => ['#tab' + (subjects.findIndex(s => s.games.includes(i)) + 1), `.pick[data-game="${i}"]`], tile = spot(102), deck = spot(0), ON = { off: false, route: false, two: false, v: 2 };
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), t0 = Date.now(), errs = [];
  const room = async (fake, ds) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 } }); await ctx.addInitScript(sense.FAKE);
    await ctx.route('https://games.test/**', r => { const url = decodeURIComponent(new URL(r.request().url()).pathname), file = path.join(ROOT, url.replace(/\/$/, '/index.html')); return file.startsWith(ROOT) && fs.existsSync(file) && !fs.statSync(file).isDirectory() ? r.fulfill({ contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) }) : r.fulfill({ contentType: 'text/html', body: '<p>빈 쪽</p>' }); });
    await ctx.route(/fonts\.g/, r => r.abort());
    const page = await ctx.newPage(); page.setDefaultTimeout(9000); page.on('pageerror', e => errs.push(String(e.stack || e).split('\n')[0]));
    await page.goto('https://games.test/none'); await page.evaluate(([f, ds]) => { for (const [k, v] of Object.entries(f)) localStorage.setItem('fake.' + k, v); if (ds) localStorage.setItem('feel.ds', JSON.stringify(ds)); }, [fake, ds || null]);
    await page.goto('https://games.test/cards/'); await page.waitForSelector('.pick');
    return { ctx, page };
  };
  // 컨트롤러로 연 것과 같다: 코드가 누른 것은 크롬이 누른 것으로 안 친다
  const open = async (page, sel = tile) => { await page.evaluate(s => s.forEach(s => document.querySelector(s).click()), sel); await page.waitForFunction(() => document.querySelector('#dock iframe')); const f = page.frames().find(f => f.parentFrame() === page.mainFrame()); await f.waitForFunction(() => document.readyState === 'complete'); return f; };
  const game = async page => { const f = await open(page); await f.waitForFunction(() => window.DS && DS.st && document.querySelector('[data-act="dual"]')); await wait(200); return f; };
  const chip = page => page.evaluate(() => { const c = document.getElementById('dualChip'); return { hid: c.hidden || !c.offsetParent, text: c.textContent, ask: c.classList.contains('ask'), tip: c.title }; });
  const see = f => f.evaluate(() => ({ st: DS.st, why: DS.why, out: GR.out, hold: GR.hold, hidAsked: window.__hidAsked, woke: window.__woke.length, mem: JSON.parse(localStorage.getItem('feel.ds') || '{}') }));
  const buzz = f => f.evaluate(async () => { window.__sent.length = window.__started.length = 0; GR.play([GR.hit(0, .9, { pan: -1 })]); await new Promise(r => setTimeout(r, 90)); return { sent: window.__sent.filter(x => x[0] || x[1]).length, fine: window.__started.slice() }; });
  const home = async page => { await page.click('#back'); await page.waitForFunction(() => !document.getElementById('menu').hidden && !document.querySelector('#dock iframe:not([hidden])')); await wait(450); };
  try {
    // 보통 컨트롤러: 머리줄에 단추가 없다
    { const { ctx, page } = await room({ other: 1 }), f = await game(page), c = await chip(page); ok(c.hid, '보통 컨트롤러에는 머리줄 단추가 없다 ' + JSON.stringify(c)); ok((await buzz(f)).sent > 0, '보통 컨트롤러는 두 모터로 떤다');
      // 보통 컨트롤러가 패에서 떤 것은 적어 두지 않는다(적어 두면 나중에 꽂은 듀얼센스를 쉬는 것으로 본다)
      await home(page); const d = await open(page, deck); await page.waitForFunction(() => document.getElementById('wait').hidden);
      await d.evaluate(() => navigator.getGamepads()[0].vibrationActuator.playEffect('dual-rumble', { duration: 60, startDelay: 0, weakMagnitude: .5, strongMagnitude: .6 })); await wait(40);
      ok(await page.evaluate(() => window.__sent.length + [...document.querySelectorAll('iframe')].reduce((a, f) => a + ((f.contentWindow.__sent || []).length), 0) > 0 && !(JSON.parse(localStorage.getItem('feel.ds') || '{}')).stale), '보통 컨트롤러가 패에서 떤 것은 적어 두지 않는다'); await ctx.close(); }
    // 컨트롤러로만 열면 기다린다. 머리줄을 마우스로 한 번 누르면 켜진다
    { const { ctx, page } = await room({ heard: 1, cold: 1 }, ON), f = await game(page); await f.waitForFunction(() => DS.st === 'wait'); await wait(80); const a = await chip(page);
      ok(!a.hid && a.ask && a.text === '듀얼센스 · 화면을 한 번 누르기' && /마우스로 한 번 누르면/.test(a.tip), '기다리는 동안 머리줄이 알려 준다 ' + JSON.stringify(a)); ok(!(await buzz(f)).sent, '기다리는 동안 두 모터로 안 보낸다');
      await page.click('#where'); await f.waitForFunction(() => DS.st === 'on'); await wait(80); const b = await chip(page), z = await buzz(f); ok(!b.hid && !b.ask && b.text === '듀얼센스 켬', '머리줄을 누르면 켜진다 ' + JSON.stringify(b)); ok(!z.sent && z.fine.length === 1 && z.fine[0][7] === false, '켜진 뒤에는 떨림판으로 간다 ' + JSON.stringify(z));
      // 머리줄 단추로 끄고 켠다. 손으로 끈 것은 조용히 둔다. 누른 뒤에도 게임이 자판을 받는다
      await page.click('#dualChip'); await f.waitForFunction(() => DS.st === 'off'); await wait(80); const c = await chip(page), s = await see(f); ok(s.mem.off === true && !c.ask && c.text === '듀얼센스 끔 · 눌러 켜기', '머리줄 단추로 끈다 ' + JSON.stringify([c, s])); ok(await page.evaluate(() => document.activeElement && document.activeElement.tagName === 'IFRAME'), '누른 뒤에도 게임이 자판을 받는다');
      await page.click('#dualChip'); await f.waitForFunction(() => DS.st === 'on'); await wait(80); ok((await chip(page)).text === '듀얼센스 켬' && (await see(f)).mem.off === false, '머리줄 단추로 다시 켠다');
      // 게임 안의 단추를 컨트롤러로 누른 것으로는 안 꺼진다
      await wait(800); await f.evaluate(() => document.querySelector('[data-act="dual"]').click()); await wait(80); const d = await chip(page); ok((await see(f)).st === 'on' && d.text === '듀얼센스 켬 · 끄기는 마우스로', '컨트롤러로 누른 것으로는 안 꺼진다 ' + JSON.stringify(d));
      // 첫 화면으로 돌아오면 단추가 사라진다
      await home(page); ok(await page.evaluate(() => document.getElementById('dualChip').hidden), '첫 화면에서는 단추가 없다');
      // 게임을 하고 나서 연 패에도 없다(머리줄은 패에서도 보이므로, 숨기지 않으면 엉뚱한 단추가 남는다)
      await open(page, deck); await page.waitForFunction(() => document.getElementById('wait').hidden); await wait(120); const k = await chip(page); ok(k.hid && await page.evaluate(() => document.getElementById('dualChip').hidden && !!document.querySelector('header').offsetParent), '게임을 하고 나서 연 패에도 단추가 없다 ' + JSON.stringify(k)); await ctx.close(); }
    // 한 번 누른 뒤에는 컨트롤러로 열어도 저절로 켜진다
    { const { ctx, page } = await room({ heard: 1, cold: 1 }, ON); await page.mouse.click(3, 300); const f = await game(page); await f.waitForFunction(() => DS.st === 'on'); ok((await chip(page)).text === '듀얼센스 켬', '첫 화면을 한 번 누른 뒤에는 컨트롤러로 열어도 켜진다'); await ctx.close(); }
    // 패가 보낸 모터 떨림: 적어 두고, 다음 게임은 깨울 때까지 보통 진동으로 떤다(아무 떨림도 없는 일은 없다)
    { const { ctx, page } = await room({ heard: 1 }, ON); ok(await page.evaluate(() => GamepadHapticActuator.prototype.playEffect.watched === true), '첫 화면이 모터 떨림을 지켜본다');
      const d = await open(page, deck); await page.waitForFunction(() => document.getElementById('wait').hidden); ok(await d.evaluate(() => GamepadHapticActuator.prototype.playEffect.watched === true), '패의 창에서도 지켜본다'); ok((await chip(page)).hid, '패에는 머리줄 단추가 없다');
      await d.evaluate(() => navigator.getGamepads()[0].vibrationActuator.playEffect('dual-rumble', { duration: 60, startDelay: 0, weakMagnitude: .5, strongMagnitude: .6 })); ok(await page.evaluate(() => JSON.parse(localStorage.getItem('feel.ds')).stale === true && !!localStorage.getItem('fake.flipped')), '패가 듀얼센스를 떨면 적어 둔다');
      await home(page); const f = await game(page); await f.waitForFunction(() => DS.why === 'stale'); await wait(80); const a = await chip(page), b = await buzz(f); ok(!f.url().includes('/cards/') && !a.hid && a.ask && a.text === '듀얼센스 · 눌러서 깨우기', '패를 한 뒤의 게임: 깨워야 한다고 머리줄이 말한다 ' + JSON.stringify(a)); ok(b.sent > 0 && !b.fine.length, '그동안은 보통 진동으로 떤다 ' + JSON.stringify(b)); ok(!(await f.evaluate(() => GamepadHapticActuator.prototype.playEffect.watched)), '게임의 창은 제 손으로 적는다');
      await page.click('#dualChip'); await f.waitForFunction(() => DS.st === 'on'); await wait(80); const s = await see(f), z = await buzz(f); const w = await chip(page); ok(s.hidAsked === 1 && s.woke > 0 && s.mem.stale === false && !z.sent && z.fine.length === 1 && z.fine[0][7] === false && w.text === '듀얼센스 켬 · 안 떨리면 뺐다 꽂기' && !w.ask, '머리줄 단추를 누르면 깨우고 켠다 ' + JSON.stringify([s, z, w]));
      // 한 번 골라 둔 뒤로는: 패를 하고 와도 묻지 않고 깨워 켠다
      await home(page); const d2 = await open(page, deck); await page.waitForFunction(() => document.getElementById('wait').hidden); await wait(3100); await d2.evaluate(() => navigator.getGamepads()[0].vibrationActuator.playEffect('dual-rumble', { duration: 60, startDelay: 0, weakMagnitude: .5, strongMagnitude: .6 })); ok(await page.evaluate(() => JSON.parse(localStorage.getItem('feel.ds')).stale === true), '다시 패가 떨면 다시 적는다');
      await home(page); const g = await game(page); await g.waitForFunction(() => DS.st === 'on'); const s2 = await see(g), z2 = await buzz(g); ok(s2.hidAsked === 0 && s2.mem.stale === false && z2.fine.length === 1 && z2.fine[0][7] === false, '골라 둔 뒤로는 패를 하고 와도 저절로 켜진다 ' + JSON.stringify([s2, z2])); await ctx.close(); }
    // 예전 판이 「끔」으로 적어 둔 브라우저 · 블루투스
    { const { ctx, page } = await room({ heard: 1, flipped: 1 }, { off: true, route: false, two: false }), f = await game(page); await f.waitForFunction(() => DS.why === 'stale'); await wait(80); const a = await chip(page), s = await see(f); ok(s.mem.off === false && s.mem.v === 2 && a.text === '듀얼센스 · 눌러서 깨우기' && a.ask, '예전에 꺼져 있던 브라우저: 끔을 지우고 깨우라고 말한다 ' + JSON.stringify([a, s.mem])); await ctx.close(); }
    { const { ctx, page } = await room({ heard: 1, out: 1 }, ON), f = await game(page); await f.waitForFunction(() => DS.why === 'cable'); await wait(80); const a = await chip(page); ok(a.text === '듀얼센스 · 케이블로 꽂기' && a.ask && /케이블로 꽂혀 있지 않다/.test(a.tip), '블루투스면 케이블로 꽂으라고 말한다 ' + JSON.stringify(a)); await ctx.close(); }
    ok(!errs.length, '오류 없음: ' + errs.slice(0, 3).join(' | '));
  } catch (e) { ok(false, '멈춤: ' + String(e.stack || e).split('\n').slice(0, 4).join(' ')); }
  await browser.close(); console.log(`${n - bad.length}/${n} 통과 · ${((Date.now() - t0) / 1000).toFixed(0)}초`); process.exit(bad.length ? 1 : 0);
})();
