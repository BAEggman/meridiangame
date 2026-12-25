// 듀얼센스가 게임마다 저절로 이어지나(가짜 소리 장치 · 가짜 컨트롤러).   node kit/test/dual.cjs [게임 …]
// 진짜 크롬에서 확인한 것을 흉내 낸다: 소리 장치의 이름은 마이크를 허락한 뒤에만 보이고(허락은 사이트에 남는다), 소리 틀은 창을 마우스로 누른 뒤에만 열린다. 진짜 듀얼센스로는 아직 못 해 봤다.
const { chromium } = require('playwright'), sense = require('./sense.cjs'), { ALL } = sense, IDS = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
let n = 0; const bad = []; const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } }, wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), t0 = Date.now();
  const room = () => sense.room(browser);
  const enter = async (ctx, id, fake = {}) => { const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(9000); page.on('pageerror', e => errs.push(e.stack || String(e))); await page.goto('https://games.test/none'); await page.evaluate(f => { for (const [k, v] of Object.entries(f)) if (v === null) localStorage.removeItem('fake.' + k); else localStorage.setItem('fake.' + k, v); }, fake); await page.goto(`https://games.test/${id}/`); await page.waitForFunction(() => window.DS && DS.st && document.querySelector('[data-act="dual"]')); await wait(160); return { page, errs }; };
  const see = page => page.evaluate(() => { const b = document.querySelector('[data-act="dual"]'), p = document.getElementById('dualNote'); return { st: DS.st, out: GR.out, hold: GR.hold, hid: b.hidden, say: b.textContent, note: p.hidden ? '' : p.textContent, asked: window.__asked, mem: JSON.parse(localStorage.getItem('feel.ds') || '{}') }; });
  const buzz = page => page.evaluate(async () => { window.__sent.length = window.__started.length = 0; GR.play([GR.hit(0, .9, { pan: -1 })]); await new Promise(r => setTimeout(r, 90)); return { sent: window.__sent.filter(x => x[0] || x[1]).length, fine: window.__started.slice() }; });
  const press = page => page.evaluate(() => document.querySelector('[data-act="dual"]').scrollIntoView()).then(() => page.click('[data-act="dual"]'));
  await Promise.all(IDS.map(async id => {
    const P = m => `[${id}] ${m}`;
    try {
      // 보통 컨트롤러: 듀얼센스 단추가 안 보이고 두 모터로 떤다
      { const ctx = await room(), { page, errs } = await enter(ctx, id, { other: 1 }), s = await see(page); ok(s.hid && !s.note && s.out !== 'usb', P('보통 컨트롤러에는 단추가 없다 ' + JSON.stringify(s))); const b = await buzz(page); ok(b.sent > 0 && !b.fine.length, P('보통 컨트롤러는 두 모터로 떤다 ' + JSON.stringify(b))); ok(!errs.length, P('오류 ' + errs)); await ctx.close(); }
      const ctx = await room();
      // 처음: 허락한 적이 없으니 묻지 않는다. 단추가 보이고, 마우스로 누르면 켜진다
      { const { page, errs } = await enter(ctx, id), a = await see(page); ok(!a.hid && /끔/.test(a.say) && /마우스로 눌러 켠다/.test(a.note) && !a.asked && a.st === 'off', P('처음에는 묻지 않고 단추만 보인다 ' + JSON.stringify(a))); const b0 = await buzz(page); ok(b0.sent > 0, P('켜기 전에는 듀얼센스도 두 모터로 떤다'));
        await press(page); await page.waitForFunction(() => DS.st === 'on'); const b = await see(page); ok(b.asked === 1 && b.out === 'usb' && /켬/.test(b.say) && b.mem.off === false && b.mem.route === false, P('누르면 마이크를 한 번 묻고 켜진다 ' + JSON.stringify(b)));
        ok(await page.evaluate(() => window.__started.length > 0), P('켜지면 왼손 · 오른손이 두 번씩 떤다')); const c = await buzz(page); ok(!c.sent && c.fine.length === 1 && c.fine[0][0] === 'd5' && c.fine[0][1] > .5 && c.fine[0][2] === 0, P('켠 뒤에는 떨림판으로만 간다(왼손만) ' + JSON.stringify(c))); ok(!errs.length, P('오류 ' + errs)); await page.close(); }
      // 다른 게임으로 옮겨 가도 저절로 이어진다
      { const next = IDS[(IDS.indexOf(id) + 1) % IDS.length], { page, errs } = await enter(ctx, next), a = await see(page); ok(a.st === 'on' && a.out === 'usb' && !a.asked, P(`${next} 로 옮겨 가면 저절로 켜진다 ` + JSON.stringify(a))); ok(!(await buzz(page)).sent, P('두 모터로는 안 보낸다'));
        // 케이블을 뽑으면 보통 진동으로, 꽂으면 다시
        await page.evaluate(() => { localStorage.setItem('fake.out', 1); navigator.mediaDevices.dispatchEvent(new Event('devicechange')); }); await page.waitForFunction(() => DS.st === 'off'); const u = await buzz(page); ok(u.sent > 0 && !u.fine.length, P('뽑으면 두 모터로 돌아온다 ' + JSON.stringify(u))); await page.evaluate(() => { localStorage.removeItem('fake.out'); navigator.mediaDevices.dispatchEvent(new Event('devicechange')); }); await page.waitForFunction(() => DS.st === 'on'); ok(!(await page.evaluate(() => window.__asked)), P('다시 꽂으면 묻지 않고 켜진다')); ok(!errs.length, P('오류 ' + errs)); await page.close(); }
      // 창을 아직 안 눌렀으면 기다린다. 그동안 두 모터로 보내지 않는다(보내면 떨림판이 멎는 일이 있다)
      { const { page } = await enter(ctx, id, { cold: 1 }); await page.waitForFunction(() => DS.st === 'wait', null, { timeout: 4000 }); const a = await see(page); ok(a.hold && /마우스로 한 번 누르면/.test(a.note) && /끔/.test(a.say), P('창을 누르기를 기다린다 ' + JSON.stringify(a))); ok(!(await buzz(page)).sent, P('기다리는 동안 두 모터로 안 보낸다')); await page.evaluate(() => { const b = document.createElement('button'); document.body.appendChild(b); b.click(); }); await wait(60); ok((await see(page)).st === 'wait', P('코드가 누른 것은 안 친다')); await page.mouse.click(4, 4); await page.waitForFunction(() => DS.st === 'on'); ok(!(await page.evaluate(() => window.__asked)), P('한 번 누르면 켜진다')); await page.close(); }
      // 끄면 다른 게임에서도 꺼져 있다
      { const { page } = await enter(ctx, id, { cold: null }); await page.waitForFunction(() => DS.st === 'on'); await press(page); const a = await see(page); ok(a.st === 'off' && a.out === 'pad' && a.mem.off === true, P('끈다 ' + JSON.stringify(a))); ok((await buzz(page)).sent > 0, P('끄면 두 모터로 떤다')); await page.reload(); await page.waitForFunction(() => window.DS && document.querySelector('[data-act="dual"]')); await wait(260); ok((await see(page)).st === 'off', P('꺼 두면 스스로 켜지 않는다')); await press(page); await page.waitForFunction(() => DS.st === 'on'); ok(true, P('다시 켠다')); await page.close(); }
      // 크롬이 두 채널로만 볼 때, 허락하지 않을 때, 없을 때
      { const { page } = await enter(ctx, id, { two: 1 }), a = await see(page); ok(a.st === 'off' && a.mem.two === false && /두 채널로만/.test(a.note), P('네 채널로 잇던 것이 두 채널이면 켜지 않고 까닭을 말한다 ' + JSON.stringify(a))); await press(page); await page.waitForFunction(() => DS.st === 'on'); const b = await see(page); ok(b.mem.two === true && /두 채널로만/.test(b.note), P('눌러서 켜면 켜되 말해 준다 ' + JSON.stringify(b))); await page.reload(); await page.waitForFunction(() => window.DS && DS.st === 'on'); ok(true, P('두 채널로 켠 것도 저절로 이어진다')); await page.close(); }
      { const c2 = await room(), { page } = await enter(c2, id, { deny: 1 }); await press(page); await page.waitForFunction(() => DS.why === 'denied'); ok(/마이크를 허용/.test((await see(page)).note), P('허락하지 않으면 할 일을 말한다')); await c2.close(); const c3 = await room(), q = await enter(c3, id, { out: 1 }); await press(q.page); await q.page.waitForFunction(() => DS.why === 'none'); ok(/못 찾았다/.test((await see(q.page)).note), P('없으면 못 찾았다고 말한다')); await c3.close(); }
      await ctx.close();
    } catch (e) { ok(false, P('멈춤: ' + String(e.stack || e).split('\n').slice(0, 3).join(' '))); }
  }));
  await browser.close(); console.log(`${n - bad.length}/${n} 통과 · ${((Date.now() - t0) / 1000).toFixed(0)}초`); process.exit(bad.length ? 1 : 0);
})();
