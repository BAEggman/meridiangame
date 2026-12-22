// 단로 — 화면 검사.  node test/ui.cjs   (묶은 페이지를 ?fast=1 로 연다: 기다림 없이 돈다)
const { chromium, devices } = require('playwright');
const path = require('path');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => require('path').resolve(__dirname, p)).find(p => require('fs').existsSync(p));   // 미리 보기용(dist)이 있으면 그것, 없으면 사이트용
const URL = 'file://' + PAGE + '?fast=1';
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) { fails.push(m); console.log('  ✗ ' + m); } };
const SEEN = { v: 1, runs: 0, wins: 0, best: 0, sound: false, seen: true };

async function open(browser, opt, seed, store) {
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  page.errs = [];
  page.on('console', m => { if (m.type() === 'error') page.errs.push(m.text()); });
  page.on('pageerror', e => page.errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(([seed, store]) => { window.__seed = seed; if (store && !localStorage.getItem('danro.v1')) localStorage.setItem('danro.v1', JSON.stringify(store)); }, [seed, store || null]);
  await page.goto(URL);
  return page;
}
const st = page => page.evaluate(() => { const { G, D } = window.__dr, R = G.R, T = R && R.T; if (!T) return null; return { d: T.d, free: T.free, fuel: T.fuel, fuel0: T.fuel0, min: T.min, stag: T.stag, hearts: R.hearts, coins: R.coins, over: R.over, won: R.won, ended: T.ended, sel: G.sel.slice(), orders: T.orders.map(o => ({ id: o.id, want: o.want, h: D.items[o.want].h, done: o.done, clue: !!o.clue, shown: !!o.shown, pay: o.pay })), stock: Object.assign({}, T.stock), base: Object.keys(T.base).map(Number), ov: !document.getElementById('ov').hidden, slips: T.slips.length }; });
const ovOpen = page => page.waitForFunction(() => !document.getElementById('ov').hidden, null, { timeout: 5000 });
const idx = (page, h) => page.evaluate(h => window.__dr.D.items.findIndex(x => x.h === h), h);
const fidx = (page, h) => page.evaluate(h => window.__dr.D.fur.findIndex(x => x.h === h), h);
// 주문 하나를 아는 대로 지어서 낸다(화면을 눌러서 · key 면 자판으로)
async function fulfil(page, oid, key) {
  const plan = await page.evaluate(oid => { const { G, D, DR } = window.__dr, T = G.R.T, o = T.orders.find(x => x.id === oid); return { want: o.want, pos: T.orders.indexOf(o), steps: DR.steps(D, o.want, { base: Object.assign({}, T.base), stock: Object.assign({}, T.stock) }).map(r => ({ ins: r.ins, at: r.at })) }; }, oid);
  const mat = async i => { if (key) { const pos = await page.evaluate(i => window.__dr.D.items.map((x, k) => k).filter(k => window.__dr.DR.have(window.__dr.G.R, k) > 0).indexOf(i), i); await page.keyboard.press('Digit' + ((pos + 1) % 10)); } else await page.click(`#mats [data-m="${i}"]`); };
  for (const r of plan.steps) {
    for (const i of r.ins) await mat(i);
    if (key) await page.keyboard.press('Key' + (await page.evaluate(f => document.querySelector(`#furs [data-f="${f}"] kbd`).textContent, r.at))); else await page.click(`#furs [data-f="${r.at}"]`);
  }
  await mat(plan.want);
  if (key) await page.keyboard.press('Key' + 'FGHJ'[plan.pos]); else await page.click(`#orderList [data-o="${oid}"]`);
}
async function playDay(page, key) { const s = await st(page); for (const o of s.orders) if (!o.done) await fulfil(page, o.id, key); await ovOpen(page); return st(page); }

(async () => {
  const browser = await chromium.launch();
  const desk = { viewport: { width: 1200, height: 610 } };

  // 1. 처음 화면 → 놀이법 → 첫날
  let page = await open(browser, desk, 2024);
  ok(await page.isVisible('#scrTitle h1'), '처음 화면이 보임');
  await page.click('[data-act="start"]');
  ok(/놀이법/.test(await page.textContent('#ovBody h2')), '처음에는 놀이법이 먼저 뜸');
  await page.keyboard.press('Enter');
  let s = await st(page);
  ok(s && s.d === 0 && s.free && s.orders.length === 3 && s.fuel === s.min + 5 && s.hearts === 3, '첫날: 주문 셋 · 장작 = 필요한 불 + 5 · 신용 3');
  ok(await page.locator('#furs .fur').count() === 8 && await page.locator('#mats .mat').count() === 3, '화로 여덟 · 선반에는 날것 셋');
  ok(/도감/.test(await page.textContent('#msgRes')), '첫날 안내');
  // 2. 도감(첫날은 모두 펴짐)
  await page.keyboard.press('KeyB');
  ok(await page.locator('.entry').count() === 12 && await page.locator('.entry.shut').count() === 0, '도감 열두 쪽이 모두 펴져 있음');
  ok(/胸中/.test(await page.textContent('.book')), '도감에 조합식이 보임');
  await page.keyboard.press('Escape'); ok(!(await st(page)).ov, 'Esc 로 닫힘');
  // 3. 재료 고르기: 둘까지
  const [a, b, c] = [await idx(page, '父母'), await idx(page, '飮食物'), await idx(page, '天陽之氣')];
  await page.click(`#mats [data-m="${a}"]`); await page.click(`#mats [data-m="${b}"]`); await page.click(`#mats [data-m="${c}"]`);
  s = await st(page); ok(s.sel.length === 2 && s.sel.join() === [b, c].join() && await page.locator('#mats .mat.sel').count() === 2, '재료는 둘까지(먼저 고른 것이 빠짐)');
  await page.click(`#mats [data-m="${c}"]`); ok((await st(page)).sel.join() === '' + b, '다시 누르면 빠짐');
  // 4. 헛불
  const f0 = (await st(page)).fuel;
  await page.click(`#furs [data-f="${await fidx(page, '肺')}"]`);
  s = await st(page); ok(s.fuel === f0 - 1 && s.stag === 1 && /헛불/.test(await page.textContent('#msgRes')) && /자리가 달라/.test(await page.textContent('#msgRes')), '헛불: 장작 하나 · 氣滯 1 · 까닭 한 마디: ' + await page.textContent('#msgRes'));
  // 5. 밑재료 짓기
  await page.click(`#mats [data-m="${b}"]`); await page.click(`#furs [data-f="${await fidx(page, '脾胃')}"]`);
  const su = await idx(page, '水穀精氣');
  ok((await st(page)).base.includes(su) && /밑/.test(await page.textContent(`#mats [data-m="${su}"]`)) && /됐다/.test(await page.textContent('#msgRes')), '飮食物 → 脾胃 → 水穀精氣(밑재료)');
  // 6. 재료 없이 화로 · 산물 없이 주문서
  await page.click(`#furs [data-f="0"]`); ok(/먼저 선반에서/.test(await page.textContent('#msgRes')), '재료 없이 화로를 누르면 알림');
  await page.click('#orderList [data-o="0"]'); ok(/산물 하나를/.test(await page.textContent('#msgRes')), '산물 없이 주문서를 누르면 알림');
  // 7. 퇴짜
  s = await st(page);
  const o0 = s.orders[0], o1 = s.orders[1];
  const plan0 = await page.evaluate(id => { const { G, D, DR } = window.__dr, T = G.R.T; return DR.steps(D, T.orders[id].want, { base: Object.assign({}, T.base), stock: {} }).map(r => ({ ins: r.ins, at: r.at })); }, 0);
  for (const r of plan0) { for (const i of r.ins) await page.click(`#mats [data-m="${i}"]`); await page.click(`#furs [data-f="${r.at}"]`); }
  await page.click(`#mats [data-m="${o0.want}"]`);
  ok(await page.locator('#orderList .order.can').count() === 3, '산물을 고르면 주문서가 눌릴 수 있게 표시됨');
  await page.click(`#orderList [data-o="${o1.id}"]`);
  ok(/퇴짜/.test(await page.textContent('#msgRes')) && (await st(page)).stock[o0.want] === 1, '다른 주문서에 내면 퇴짜(산물은 그대로)');
  await page.click(`#mats [data-m="${o0.want}"]`); await page.click(`#orderList [data-o="${o0.id}"]`);
  s = await st(page); ok(s.orders[0].done && s.coins === o0.pay && /내줬다/.test(await page.textContent('#msgRes')), '맞게 내면 엽전을 받음');
  ok(await page.locator('#orderList .order.done').count() === 1, '낸 주문서에 도장');
  // 8. 나머지를 내면 하루가 닫힘
  s = await playDay(page);
  ok(s.ov && s.ended && /주문을 다 냈어/.test(await page.textContent('#ovBody h2')), '주문을 다 내면 하루 끝 창: ' + await page.textContent('#ovBody h2'));
  ok(await page.locator('#ovBody .flist .f').count() >= 4 && /오늘 틀린 것/.test(await page.textContent('#ovBody')), '끝 창에 틀린 것과 오늘의 조합식');
  await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-dayend.png') });
  // 9. 둘째 날: 도감이 덮임 · 펴 보면 장작 하나
  await page.keyboard.press('Enter'); s = await st(page);
  ok(s.d === 1 && !s.free && !s.ov && s.fuel === s.min + 4 && s.orders.some(o => o.h === '血'), '둘째 날: 血 주문이 낌 · 장작 = 필요한 불 + 4');
  await page.click('[data-act="book"]');
  ok(await page.locator('.entry.shut').count() === 12, '둘째 날 도감은 모두 덮여 있음');
  const f1 = (await st(page)).fuel; await page.click('.entry [data-peek]');
  ok((await st(page)).fuel === f1 - 1 && await page.locator('.entry.shut').count() === 11, '펴 보면 장작 하나 · 그 쪽만 열림');
  await page.keyboard.press('Enter');
  ok(/장작 \d+/.test(await page.textContent('#hudFuel')) && +(await page.textContent('#hudFuel')).match(/장작 (\d+)/)[1] === f1 - 1, '닫으면 장작 수가 화면에 반영됨');
  // 10. 오늘 끝내기: 두 번 눌러야 · 못 낸 주문만큼 신용이 깎임
  await page.click('#btnEnd'); ok(/정말/.test(await page.textContent('#btnEnd')) && !(await st(page)).ended, '오늘 끝내기는 한 번 더 물어봄');
  await page.click('#btnEnd'); await ovOpen(page); s = await st(page);
  ok(s.ended && s.hearts === 0 && s.over && !s.won && /불이 꺼졌다/.test(await page.textContent('#ovBody h2')), '주문 셋을 못 내면 신용이 바닥나 끝남');
  let d = await page.evaluate(() => window.__dr.db()); ok(d.runs === 1 && d.wins === 0, '기록에 적힘');
  await page.click('#ovBody [data-act="title"]'); ok(/1번 해서 0번/.test(await page.textContent('#best')), '처음 화면에 기록: ' + await page.textContent('#best'));
  ok(page.errs.length === 0, '콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();

  // 11. 닷새를 자판으로 끝까지(다 아는 사람) — 세 번
  for (let k = 0; k < 3; k++) {
    page = await open(browser, { viewport: { width: 1280, height: 800 } }, 500 + k * 7919, SEEN);
    await page.keyboard.press('Enter');
    let clueSeen = 0;
    for (let day = 0; day < 5; day++) {
      s = await st(page); ok(s.d === day && !s.ov, `밤 ${k}: ${day + 1}일째 시작`);
      const cl = s.orders.find(o => o.clue);
      if (cl && !clueSeen && day >= 3) {                           // 단서 주문서: 이름이 없고, 보기를 누르면 장작 하나로 이름이 뜸
        clueSeen++;
        const card = page.locator(`#orderList .order:has([data-o="${cl.id}"])`);
        ok(!(await card.textContent()).includes(cl.h) || cl.h.length === 1, `단서 주문서에는 이름이 없음: ${await card.textContent()}`);
        const f = s.fuel; await page.click(`#orderList [data-who="${cl.id}"]`);
        ok((await st(page)).fuel === f - 1 && (await card.textContent()).includes(cl.h), '무엇인지 보기: 장작 하나로 이름이 뜸');
      }
      s = await playDay(page, k !== 1);
      ok(s.ended && s.orders.every(o => o.done), `밤 ${k}: ${day + 1}일째 주문을 다 냄`);
      if (day === 2 && k === 0) await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-day3-end.png') });
      if (day < 4) await page.keyboard.press('Enter');
    }
    s = await st(page);
    ok(s.over && s.won && s.hearts === 3 && /단로를 물려받았다/.test(await page.textContent('#ovBody h2')), `밤 ${k}: 닷새를 버팀`);
    d = await page.evaluate(() => window.__dr.db()); ok(d.runs === 1 && d.wins === 1 && d.best === s.coins && s.coins > 40, `밤 ${k}: 기록 ${d.best}냥`);
    if (k === 0) await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-win.png') });
    await page.keyboard.press('Enter'); s = await st(page); ok(s.d === 0 && !s.over && s.coins === 0, '다시 닷새가 바로 시작됨');
    ok(page.errs.length === 0, `밤 ${k}: 콘솔 오류 없음: ` + page.errs.join(' | '));
    await page.context().close();
  }

  // 12. 휴대폰 화면
  page = await open(browser, { ...devices['iPhone 14'] }, 4242, SEEN);
  await page.tap('[data-act="start"]');
  const geo = await page.evaluate(() => { const vw = innerWidth, vh = innerHeight; const r = s => [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect()); const inside = b => b.left >= -0.5 && b.right <= vw + 0.5 && b.top >= -0.5 && b.bottom <= vh + 0.5; return { vw, vh, sw: document.documentElement.scrollWidth, furs: r('#furs .fur').every(inside), mats: r('#mats .mat').every(inside), hud: r('#hud button').every(inside), fw: r('#furs .fur')[0].width, fh: r('#furs .fur')[0].height }; });
  ok(geo.sw <= geo.vw && geo.furs && geo.mats && geo.hud, '휴대폰: 화로 · 선반 · 단추가 화면 안 ' + JSON.stringify(geo));
  ok(geo.fw >= 60 && geo.fh >= 44, '휴대폰: 화로 단추 크기');
  s = await playDay(page);
  ok(s.ended && s.orders.every(o => o.done), '휴대폰: 하루를 끝까지');
  const fits = await page.evaluate(() => { const b = document.getElementById('ovBody').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight + 0.5; });
  ok(fits, '휴대폰: 끝 창이 화면 안');
  await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-phone-dayend.png') });
  await page.tap('#ovBody [data-act="next"]'); await page.tap('[data-act="book"]');
  await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-phone-book.png') });
  await require('../../kit/test/rec.cjs')(page, 'danro', ok, { right: true, hint: '도감' });
  ok(page.errs.length === 0, '휴대폰: 콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();

  await browser.close();
  console.log(fails.length ? `ui 실패 ${fails.length} / ${n}` : `ui ok · 확인 ${n}개`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
