// 28맥 · 듀얼센스의 결(가짜 듀얼센스).   node test/fine.cjs
// 떨림판에 이어졌을 때: 맥마다의 결(pulses.js)이 떨림판으로만 가고, 깊이 · 자리 · 쉼은 표(index.html)를 그대로 따른다. 이어지지 않았으면 표의 값이 그대로 두 모터로 간다.
const { chromium } = require('playwright'), path = require('path'), sense = require('../../kit/test/sense.cjs');
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } }, wait = ms => new Promise(r => setTimeout(r, ms));
const enter = async (ctx, fake = {}) => {
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(9000); page.on('pageerror', e => errs.push(e.stack || String(e)));
  await page.goto('https://games.test/none'); await page.evaluate(f => { for (const [k, v] of Object.entries(f)) localStorage.setItem('fake.' + k, v); }, fake); await page.goto('https://games.test/maek/'); await page.waitForFunction(() => window.DS && document.getElementById('glyph').textContent); return { page, errs };
};
// 맥 스물여덟을 네 깊이에서 한 박씩 짚어 본다. 첫 박은 누르는 그 자리에서 나간다
const round = page => page.evaluate(() => all.flatMap(p => [0, 1, 2, 3].map(d => {
  choose(p.id); changeProbe(d, pos); window.__started.length = window.__sent.length = 0; begin(); const r = { h: p.han, d, want: pulse(p, d, pos).map(([ms, s, w]) => [ms, s, w]), pow: power(p.depth[d]), fine: window.__started.slice(), sent: window.__sent.filter(x => x[0] || x[1]) }; stop(); return r;
})));
const E = r => r.fine.length ? r.fine[0][1] + r.fine[0][2] : 0;

async function linked(browser) {
  const ctx = await sense.room(browser), { page, errs } = await enter(ctx, { heard: 1 }); await page.waitForFunction(() => DS.st === 'on'); await wait(120);
  ok(/잔 떨림 연결/.test(await page.textContent('#padstate')) && /켬/.test(await page.textContent('[data-act="dual"]')) && /떨림판에 이어졌어요/.test(await page.textContent('#news')), '이어지면 화면이 알린다');
  const rs = await round(page), wrong = rs.filter(r => r.want.length ? !(r.fine.length === 1 && r.fine[0][0] === 'd5' && E(r) > .05) : r.fine.length).map(r => r.h + r.d);
  ok(rs.length === 112 && !wrong.length, '맥마다 닿는 깊이에서만 한 박에 한 번씩 떨림판으로 ' + wrong); ok(rs.every(r => !r.sent.length), '두 모터로는 아무것도 안 보낸다'); ok(rs.some(r => !r.want.length), '안 닿는 깊이가 있는 맥도 있다');
  // 깊이에 따른 세기의 차례가 표와 같다
  const off = []; for (let i = 0; i < 28; i++) { const l = rs.slice(i * 4, i * 4 + 4).filter(r => r.want.length).sort((a, b) => a.pow - b.pow); l.forEach((r, k) => { if (k && r.pow > l[k - 1].pow * 1.05 && !(E(r) > E(l[k - 1]) * 1.02)) off.push(`${r.h} ${l[k - 1].d}<${r.d} ${E(l[k - 1])} ${E(r)}`); }); }
  ok(!off.length, '표에서 센 깊이가 손에도 세다 ' + off.slice(0, 4));
  const best = h => rs.filter(r => r.h === h).sort((a, b) => b.pow - a.pow)[0].fine[0], [, , , l1, r1, l3, r3] = best('滑'); ok(l1 > r1 * 1.3 && r3 > l3 * 1.3, '滑 은 왼손에서 오른손으로 구른다 ' + best('滑')); { const [, , , a, b, c, d] = best('長'); ok(a > b * 1.3 && d > c * 1.3, '長 은 한쪽 끝에서 다른 끝까지 ' + best('長')); }
  ok(await page.evaluate(() => { const b = MAEK['緊'].b.map(s => Math.sign(s.pan)); return b.length >= 4 && b.every((v, i) => v && (!i || v !== b[i - 1])); }), '緊 은 두 손을 번갈아 튕긴다');
  // 맥이 이어 뛴다: 數 은 遲 보다 같은 동안 두 배쯤
  const run = async h => { await page.evaluate(h => { choose(find(h).id); window.__started.length = 0; begin(); }, h); await wait(2300); return page.evaluate(() => { const k = window.__started.length; stop(); return k; }); }, a = await run('遲'), b = await run('數'); ok(a >= 2 && b >= a * 1.6, `빠르기는 표대로 遲 ${a} 數 ${b}`);
  // 설명 줄 · 악보 · 세기 · 시험 · 끄기
  await page.evaluate(() => choose(find('滑').id)); const say = await page.textContent('#fineSay'); ok(!(await page.$eval('#fineSay', e => e.hidden)) && /替替然/.test(say) && /체체연/.test(say), '맥의 결을 글로도 알려 준다 ' + say);
  { const ev = await page.evaluate(() => { const p = find('滑'), l = events(p, depth, pos), t0 = l.filter(e => e.t < 900); return { n: t0.length, ms: new Set(t0.map(e => e.ms)).size, max: Math.max(...l.map(e => Math.max(e.s, e.w))) }; }); ok(ev.n > 12 && ev.ms === 1 && ev.max <= 1, '악보도 손에 가는 결로 그린다 ' + JSON.stringify(ev)); }
  { const k = await page.evaluate(() => { const play = GR.play, out = []; GR.play = (s, o) => { out.push(+o.k.toFixed(2)); return play(s, o); }; for (const v of [30, 75, 100]) { $('gain').value = v; $('gain').oninput(); begin(); stop(); } GR.play = play; $('gain').value = 75; $('gain').oninput(); return out; }); ok(k.join() === '0.4,1,1.33', '출력 손잡이가 결의 세기도 바꾼다 ' + k); }
  await page.evaluate(() => { window.__started.length = window.__sent.length = 0; }); await page.click('#buzz'); ok(await page.evaluate(() => window.__started.length === 1 && !window.__sent.some(x => x[0] || x[1])), '진동 시험도 떨림판으로');
  await page.click('#haptic').catch(() => page.evaluate(() => document.getElementById('haptic').click())); const none = await page.evaluate(() => { window.__started.length = window.__sent.length = 0; begin(); const r = [window.__started.length, window.__sent.filter(x => x[0] || x[1]).length, document.getElementById('haptic').checked]; stop(); return r; }); ok(none.join() === '0,0,false', '진동을 끄면 아무 데로도 안 보낸다 ' + none); await page.evaluate(() => { if (!document.getElementById('haptic').checked) document.getElementById('haptic').click(); });
  // 감별 연습: 답이 되는 글은 가린다. 짚은 것으로 친다
  await page.click('nav [data-tab="quiz"]'); await wait(80); ok(await page.evaluate(() => { const t = document.getElementById('fineSay'); return hidden() && (t.hidden || !t.textContent); }), '감별 연습에서는 결의 설명을 가린다'); const q = await page.evaluate(() => { window.__started.length = window.__sent.length = 0; for (const d of [0, 2, 3, 1]) { stop(); depth = d; begin(); if (question.contact) break; } const r = { tried: question.tried, contact: question.contact, motor: question.motor, visual: !!question.visual, fine: window.__started.length, sent: window.__sent.filter(x => x[0] || x[1]).length }; stop(); return r; }); ok(q.tried && q.contact && q.motor && !q.visual && q.fine > 0 && !q.sent, '감별 연습도 손으로 짚은 것으로 친다 ' + JSON.stringify(q)); ok(!/체체연|替替然/.test(await page.evaluate(() => document.body.innerText)), '답이 새지 않는다');
  // 케이블을 뽑으면 표의 값이 두 모터로 간다
  await page.click('nav [data-tab="learn"]'); await page.evaluate(() => { localStorage.setItem('fake.out', 1); navigator.mediaDevices.dispatchEvent(new Event('devicechange')); }); await page.waitForFunction(() => DS.st === 'off'); const u = await round(page), miss = u.filter(r => r.want.length ? !(r.sent.length && Math.abs(r.sent[0][0] - r.want[0][2] * .75) < 1e-6 && Math.abs(r.sent[0][1] - r.want[0][1] * .75) < 1e-6) : r.sent.length).map(r => r.h + r.d); ok(!miss.length && u.every(r => !r.fine.length), '뽑으면 표의 값 그대로 두 모터로 ' + miss.slice(0, 5)); ok(await page.$eval('#fineSay', e => e.hidden), '뽑으면 결의 설명도 사라진다');
  ok(!errs.length, '오류 ' + errs); await ctx.close();
}
// 보통 컨트롤러: 사용자가 정한 표의 값(이 쪽의 shapes)이 그대로 간다
async function plain(browser) {
  const ctx = await sense.room(browser), { page, errs } = await enter(ctx, { heard: 1, other: 1, out: 1 }); await wait(260); ok(await page.$eval('[data-act="dual"]', e => e.hidden) && await page.$eval('#dualNote', e => e.hidden) && await page.$eval('#fineSay', e => e.hidden), '[보통] 듀얼센스 단추와 줄이 안 보인다');
  const rs = await round(page), miss = rs.filter(r => r.want.length ? !(r.sent.length && Math.abs(r.sent[0][0] - r.want[0][2] * .75) < 1e-6 && Math.abs(r.sent[0][1] - r.want[0][1] * .75) < 1e-6) : r.sent.length).map(r => r.h + r.d); ok(!miss.length && rs.every(r => !r.fine.length), '[보통] 표의 값 그대로 두 모터로 ' + miss.slice(0, 5)); ok(!errs.length, '[보통] 오류 ' + errs); await ctx.close();
}
// 창을 누르기를 기다리는 동안에는 두 모터로 안 보낸다(보내면 떨림판이 멎는 일이 있다)
async function waiting(browser) {
  const ctx = await sense.room(browser), { page } = await enter(ctx, { heard: 1, cold: 1 }); await page.waitForFunction(() => DS.st === 'wait'); const r = await page.evaluate(() => { window.__sent.length = 0; begin(); const k = window.__sent.filter(x => x[0] || x[1]).length; stop(); return k; }); ok(r === 0 && /마우스로 한 번 누르면/.test(await page.textContent('#news')), '[기다림] 두 모터로 안 보내고 할 일을 알린다 ' + r); await page.mouse.click(6, 6); await page.waitForFunction(() => DS.st === 'on'); ok(true, '[기다림] 누르면 이어진다'); await ctx.close();
}
// 틀 파일이 없어도(이 폴더만 떼어 열었을 때) 예전처럼 돈다
async function alone(browser) {
  const ctx = await sense.room(browser); await ctx.route(/\/(kit|maek)\/[a-z]+\.js$/, r => r.abort()); const page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(String(e))); await page.goto('https://games.test/maek/'); await wait(300); const r = await page.evaluate(() => { window.__sent.length = 0; choose(0); begin(); const k = window.__sent.filter(x => x[0] || x[1]).length; stop(); return [k, typeof DS]; }); ok(r[0] > 0 && r[1] === 'undefined' && !errs.length, '[홀로] 틀이 없어도 두 모터로 떤다 ' + r + errs); await ctx.close();
}
// 케이블로 꽂힌 듀얼센스를 꺼 두었으면 표의 값이 두 모터로 간다. 그 떨림을 받은 떨림판은 쉬므로, 받았다고 적어 둔다(../kit/dual.js 의 stale · 다음에 켤 때 깨운다)
const shut = async browser => {
  const ctx = await sense.room(browser), page = await ctx.newPage(); page.setDefaultTimeout(9000);
  await page.goto('https://games.test/none'); await page.evaluate(() => { localStorage.setItem('fake.heard', 1); localStorage.setItem('feel.ds', JSON.stringify({ off: true, route: false, two: false, v: 2 })); });
  await page.goto('https://games.test/maek/'); await page.waitForFunction(() => window.DS && document.getElementById('glyph').textContent); await wait(200);
  const rs = await round(page); await wait(80); const m = await page.evaluate(() => [DS.st, JSON.parse(localStorage.getItem('feel.ds')).stale]);
  ok(rs.some(r => r.sent.length) && rs.every(r => !r.fine.length) && m[0] === 'off' && m[1] === true, '[끔] 꺼 둔 듀얼센스가 두 모터로 떨면 적어 둔다 ' + m); await ctx.close();
};
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), t0 = Date.now();
  await Promise.all([linked, plain, waiting, alone, shut].map(f => f(browser).catch(e => ok(false, f.name + ' 멈춤: ' + String(e.stack || e).split('\n').slice(0, 3).join(' ')))));
  await browser.close(); console.log(bad.length ? `fine 실패 ${bad.length}개 / 확인 ${n}개` : `fine ok · 확인 ${n}개 · ${((Date.now() - t0) / 1000).toFixed(0)}초`); process.exit(bad.length ? 1 : 0);
})();
