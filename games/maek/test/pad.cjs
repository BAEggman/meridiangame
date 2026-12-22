// 28맥 연습장 컨트롤러 검사: 가짜 컨트롤러를 끼우고 단추를 눌러 화면과 진동 명령을 본다.   node test/pad.cjs
// 단추는 어느 패드든 자리로 읽는다(닌텐도 자리): 오른쪽 A 짚기 · 확정 / 아래 B 정지 / 왼쪽 Y 짝맥 / L · R 자리 / ZL 깊이.
// 페이지가 스스로 컨트롤러를 읽으므로(화면 한 장마다) 누른 뒤에는 화면이 바뀔 때까지 기다린다.
const { chromium, devices } = require('playwright');
const path = require('path');
const PAGE = 'file://' + (process.env.PAGE || path.resolve(__dirname, '../index.html'));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const BTN = { B: 0, A: 1, Y: 2, X: 3, L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15 };

async function run(browser, kind, id) {
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => {
    window.__buzz = []; window.__pads = [];
    window.__mkpad = id => ({ id, index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
      vibrationActuator: { playEffect: (type, o) => { window.__buzz.push([type, o.duration, o.strongMagnitude, o.weakMagnitude]); return Promise.resolve('complete'); }, reset: () => Promise.resolve('complete') } });
    navigator.getGamepads = () => window.__pads;
  });
  await page.goto(PAGE);
  const P = m => `[${kind}] ${m}`;
  const st = () => page.evaluate(() => ({ screen, selected, depth, pos, active, held, physical, pair: pair.slice(), lastPick, q: question && { target: question.target, options: question.options.slice(), done: question.done, tried: question.tried }, logged: log.length,
    glyph: document.getElementById('glyph').textContent, play: document.getElementById('play').textContent, state: document.getElementById('playstate').textContent, news: document.getElementById('news').textContent, buzz: window.__buzz.length }));
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 4000 }).then(() => true, () => false);
  const frames = k => page.evaluate(k => new Promise(r => { let i = 0; const f = () => ++i >= k ? r() : requestAnimationFrame(f); requestAnimationFrame(f); }), k || 3);
  const set = (i, v) => page.evaluate(([i, v]) => { const b = window.__pads[0].buttons[i]; b.value = v; b.pressed = v > .5; b.touched = v > 0; }, [i, v]);
  const tap = async k => { await set(BTN[k], 1); await frames(3); await set(BTN[k], 0); await frames(3); };
  // 감별 문제의 맥을 신호가 닿을 때까지 짚는다: 맥에 따라 어떤 깊이에서는 아무것도 안 닿으므로 깊이를 바꿔 가며 본다
  const feel = async () => {
    await page.click('#play');
    for (const d of [0, 2, 3, 1]) { if (await page.waitForFunction(() => question.tried && question.contact, null, { timeout: 1500 }).then(() => true, () => false)) return true; await page.keyboard.press('Digit' + (d + 1)); }
    return until(() => question.tried && question.contact);
  };

  // ---------- 화면의 글 ----------
  const words = await page.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('section[hidden]')].map(e => e.textContent).join(' '));
  ok(!/(^|[^A-Za-z])(LT|LB|RB)([^A-Za-z]|$)/.test(words), P('화면 글에 LT · LB · RB 가 없다'));
  ok(/ZL/.test(words) && /오른쪽이 A, 아래쪽이 B, 왼쪽이 Y/.test(words) && /A로 답을 확정/.test(words), P('닌텐도 이름과 자리로 적혀 있다'));
  ok(await page.$eval('footer a', a => a.getAttribute('href')) === '../', P('다른 게임으로 가는 링크'));
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), P('가로로 넘치지 않는다'));

  // ---------- 패드가 잡힌다 ----------
  await page.evaluate(id => { window.__pads = [window.__mkpad(id)]; }, id);
  ok(await until(() => /패드를 찾았어요/.test(document.getElementById('news').textContent)), P('패드가 잡히면 알린다'));
  ok(/진동 연결/.test(await page.textContent('#padstate')), P('진동이 되는 패드로 보인다'));
  await frames(3);
  let s = await st(); ok(s.screen === 'learn' && s.selected === 0 && !s.active, P('처음에는 첫 맥 · 멈춤'));

  // ---------- A · B · Y · L · R · 방향 ----------
  await tap('B'); s = await st(); ok(!s.active, P('아래쪽 단추(B)로는 짚기가 시작되지 않는다'));
  await tap('A'); ok(await until(() => active), P('오른쪽 단추(A)로 짚기 시작')); s = await st();
  ok(/멈추기/.test(s.play) && /재생 중/.test(s.state), P('짚는 중으로 보인다'));
  ok(await until(() => window.__buzz.length > 0), P('진동 명령이 나간다')); ok((await page.evaluate(() => window.__buzz[0][0])) === 'dual-rumble', P('두 모터 진동'));
  await tap('B'); s = await st(); ok(!s.active && /맥 짚기/.test(s.play) && s.state === '정지', P('아래쪽 단추(B)로 정지'));
  await tap('A'); await until(() => active); await tap('A'); s = await st(); ok(!s.active, P('짚는 중에 A 를 다시 누르면 멈춘다'));
  const g0 = s.glyph, pair0 = s.pair;
  await tap('Y'); s = await st(); ok(s.selected === pair0.find(i => i !== 0) && s.glyph !== g0, P('왼쪽 단추(Y)로 짝맥'));
  await tap('X'); ok((await st()).selected === s.selected, P('위쪽 단추(X)는 아무 일도 없다'));
  await tap('Y'); s = await st(); ok(s.selected === 0, P('Y 를 다시 누르면 돌아온다'));
  await tap('R'); s = await st(); ok(s.pos === 3 && await page.$eval('.places [data-pos="3"]', b => b.getAttribute('aria-pressed')) === 'true', P('R 로 자리를 尺 쪽으로')); 
  await tap('B'); await tap('L'); await tap('L'); s = await st(); ok(s.pos === 1, P('L 로 자리를 寸 쪽으로'));
  await tap('B'); await tap('down'); s = await st(); ok(s.depth === 1, P('방향 아래: 한 칸 깊게'));
  await tap('B'); await tap('up'); s = await st(); ok(s.depth === 0, P('방향 위: 한 칸 얕게'));
  await tap('B'); await tap('right'); s = await st(); ok(s.selected === 1, P('방향 오른쪽: 다음 맥'));
  await tap('left'); s = await st(); ok(s.selected === 0, P('방향 왼쪽: 이전 맥'));

  // ---------- ZL 깊이 ----------
  await tap('B'); await page.evaluate(() => { window.__buzz.length = 0; });
  await set(BTN.ZL, .25); ok(await until(() => active && held && physical && depth === 0), P('ZL 을 살짝 당기면 浮 에서 짚는다'));
  ok(/ZL 25%/.test(await page.textContent('#dlabel')) && /ZL로 짚는 중/.test(await page.textContent('#playstate')), P('깊이 줄과 상태가 ZL 로 적힌다'));
  await set(BTN.ZL, .5); ok(await until(() => depth === 1), P('더 당기면 中'));
  await set(BTN.ZL, .8); ok(await until(() => depth === 2), P('더 당기면 沈'));
  await set(BTN.ZL, 1); ok(await until(() => depth === 3), P('끝까지 당기면 가장 깊게'));
  await set(BTN.ZL, 0); ok(await until(() => !active), P('놓으면 멈춘다')); ok(/ZL을 놓았습니다/.test(await page.textContent('#playstate')), P('놓았다고 알린다'));

  // ---------- 감별 연습 ----------
  await page.click('nav [data-tab="quiz"]'); await frames(4);
  s = await st(); ok(s.screen === 'quiz' && s.q && !s.q.done && s.glyph === '？', P('감별 연습: 이름이 가려진다'));
  ok((await page.$$eval('#opt0 small, #opt1 small', e => e.map(x => x.textContent))).join('') === '◀▶', P('보기에 ◀ ▶ 가 붙는다(패드의 A · B 와 헷갈리지 않게)'));
  await tap('right'); s = await st(); ok(s.lastPick === 1 && !s.q.done, P('방향 오른쪽: 오른쪽 보기를 짚는다'));
  await tap('A'); s = await st(); ok(!s.q.done && s.logged === 0, P('짚어 보기 전에는 A 로 답이 정해지지 않는다'));
  ok(await feel(), P('맥을 짚는다(신호가 닿는 깊이를 찾는다)'));
  await tap('B'); s = await st(); ok(!s.active && !s.q.done && s.logged === 0, P('B 는 정지일 뿐 답을 고르지 않는다'));
  await tap('left'); s = await st(); ok(s.lastPick === 0, P('방향 왼쪽: 왼쪽 보기를 짚는다'));
  await tap('A'); s = await st(); ok(s.q.done && s.logged === 1 && (await page.textContent('#verdict')).length > 10, P('A 로 답을 확정한다'));
  const t0 = s.q.target; await tap('A'); ok(await until(() => !question.done), P('채점 뒤 A 는 다음 문제')); s = await st(); ok(s.logged === 1 && s.lastPick === -1, P('다음 문제에서는 짚은 보기가 없다'));
  // 자판: ← → 로 고르고 Enter 로 확정
  ok(await feel(), P('다음 문제의 맥도 짚는다')); await page.keyboard.press('Escape');
  await page.keyboard.press('ArrowRight'); s = await st(); ok(s.lastPick === 1, P('자판 →: 오른쪽 보기'));
  await page.keyboard.press('Enter'); s = await st(); ok(s.q.done && s.logged === 2, P('자판 Enter 로 확정'));
  await page.keyboard.press('Enter'); ok(await until(() => !question.done), P('채점 뒤 Enter 는 다음 문제'));
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), P('감별 화면도 가로로 넘치지 않는다'));

  // ---------- 뽑으면 멈춘다 ----------
  await page.click('nav [data-tab="learn"]'); await frames(3); await tap('A'); await until(() => active);
  await page.evaluate(() => { window.__pads = []; });
  ok(await until(() => !active && /패드가 분리/.test(document.getElementById('news').textContent)), P('패드를 뽑으면 멈추고 알린다'));
  // ---------- 단추를 누른 채 들어와도 저절로 시작되지 않는다(게임 목록에서 A 를 누른 채 넘어올 때) ----------
  await page.evaluate(id => { const p = window.__mkpad(id); for (const [i, v] of [[1, 1], [6, .5]]) { p.buttons[i].value = v; p.buttons[i].pressed = v > .5 || i === 6; } window.__pads = [p]; }, id);
  await until(() => /패드를 찾았어요/.test(document.getElementById('news').textContent)); await frames(12);
  s = await st(); ok(!s.active && !s.physical, P('A 와 ZL 을 누른 채 패드가 잡혀도 짚기가 시작되지 않는다'));
  await set(BTN.A, 0); await set(BTN.ZL, 0); await frames(4); s = await st(); ok(!s.active, P('떼어도 그대로 멈춰 있다'));
  await tap('A'); ok(await until(() => active), P('뗀 뒤에 A 를 누르면 짚는다')); await tap('B');
  await require('../../kit/test/rec.cjs')(page, 'maek', (c, m) => ok(c, P(m)), { quiz: 1 });
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch();
  await run(browser, 'xinput', 'Xbox 360 Controller (XInput STANDARD GAMEPAD)');
  await run(browser, 'pro', 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)');
  await run(browser, 'dual', 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)');
  await run(browser, 'phone', 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)');
  await browser.close();
  console.log(bad.length ? `pad 실패 ${bad.length}개 / 확인 ${n}개` : `pad ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
