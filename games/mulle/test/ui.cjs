// 천기 물레 — 화면 검사.  node test/ui.cjs   (묶은 페이지를 ?fast=1 로 연다: 장면 사이의 기다림만 없앤다. 물레는 진짜 시계로 돈다)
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
  await page.addInitScript(([seed, store]) => { window.__seed = seed; if (store && !localStorage.getItem('mulle.v1')) localStorage.setItem('mulle.v1', JSON.stringify(store)); }, [seed, store || null]);
  await page.goto(URL);
  return page;
}
const st = page => page.evaluate(() => {
  const { G, W, ML } = window.__ml, R = G.R, Y = R && R.Y; if (!Y) return null;
  const w = k => ({ on: W[k].on, idx: W[k].idx, top: ML.top(W[k].th, W[k].n), th: W[k].th, w: W[k].w, shown: W[k].shown });
  return { phase: G.phase, n: Y.n, id: Y.y.id, d: Y.y.d, u: Y.y.u, v: Y.y.v, yang: Y.y.yang, tf: !!Y.y.tf, sh: !!Y.y.sh, dc: Y.y.co === '同天符', ds: Y.y.co === '同歲會',
    special: ML.isSpecial(Y.y), cloud: Y.cloud, peek: Y.peek, free: Y.free, dwell: Y.dwell, limit: Y.limit, t: G.t, lives: R.lives, thread: R.thread, combo: R.combo, over: R.over, won: R.won,
    gain: Y.gain, mult: Y.mult, perfect: Y.perfect, A: w('A'), B: w('B'), ov: !document.getElementById('ov').hidden, msg: document.getElementById('msg').textContent, log: R.log.length };
});
const phase = (page, p) => page.waitForFunction(p => window.__ml.G.phase === p, p, { timeout: 8000 });
const hold = (page, v) => page.evaluate(v => window.__ml.hold(v), v);
const aim = (page, k, i) => page.evaluate(([k, i]) => { const w = window.__ml.W[k]; w.ease = null; w.th = window.__ml.ML.angleAt(w.th, i, w.n); }, [k, i]);   // 칸 i 를 바늘 밑에 가져다 둔다(멈춰 둔 동안)
// 한 해를 자판으로: 물레를 맞는(또는 틀린) 칸에 세우고 외친다
async function playYear(page, o) {
  o = o || {};
  await phase(page, 'spin'); await hold(page, true);
  const s = await st(page);
  await aim(page, 'A', o.wrongA ? (s.d + 1) % 5 : s.d); await page.keyboard.press('KeyF');
  await aim(page, 'B', o.wrongB ? (s.u + 2) % 6 : s.u); await page.keyboard.press('KeyJ');
  await page.waitForFunction(() => window.__ml.G.phase === 'call' || window.__ml.G.phase === 'done', null, { timeout: 8000 });
  if ((await st(page)).phase === 'call') {
    await page.keyboard.press(o.wrongTg ? (s.yang ? 'Digit2' : 'Digit1') : (s.yang ? 'Digit1' : 'Digit2'));
    if (!o.noSame) for (const [k, key] of [['tf', 'KeyQ'], ['sh', 'KeyW'], ['dc', 'KeyE'], ['ds', 'KeyR']]) if (s[k]) await page.keyboard.press(key);
    await page.keyboard.press('Enter'); await phase(page, 'done');
  }
  await hold(page, false);
  return s;
}

(async () => {
  const browser = await chromium.launch();
  const desk = { viewport: { width: 1200, height: 610 } };

  // 1. 처음 화면 → 놀이법 → 첫 해
  let page = await open(browser, desk, 2024);
  ok(await page.isVisible('#scrTitle h1') && /천기 물레/.test(await page.textContent('h1')), '처음 화면이 보임');
  ok(await page.locator('#wheelA .sec').count() === 5 && await page.locator('#wheelB .sec').count() === 6, '물레 칸: 五運 다섯 · 六氣 여섯');
  await page.click('[data-act="start"]');
  ok(/놀이법/.test(await page.textContent('#ovBody h2')), '처음에는 놀이법이 먼저 뜸');
  await page.keyboard.press('Enter');
  await phase(page, 'spin');
  let s = await st(page);
  ok(s.n === 0 && s.lives === 3 && s.thread === 0 && s.A.on && s.B.on && s.free, '첫 해: 가닥 셋 · 물레 둘이 돎');
  ok((await page.textContent('#plate .gz')).replace(/[가-힣\s]/g, '').startsWith(s.id), '해 이름이 판에 뜸: ' + s.id);
  ok(Math.abs(s.dwell - 1) < 1e-9 && Math.abs(s.limit - 16) < 1e-9, '첫 해: 한 칸 1초 · 16초');
  ok(/1\s*\/\s*10해/.test(await page.textContent('#hudYear')) && /실\s*0\s*자/.test(await page.textContent('#hudThread')), '위쪽 줄: 1 / 10해 · 실 0자');
  // 물레는 진짜 시계로, 0 → 1 → 2 차례로 돈다
  const a0 = s.A.top, b0 = s.B.top, th0 = s.A.th;
  await page.waitForTimeout(1250);
  s = await st(page);
  const da = (s.A.top - a0 + 5) % 5, dbb = (s.B.top - b0 + 6) % 6;
  ok(s.A.th < th0 && (da === 1 || da === 2) && (dbb === 1 || dbb === 2), `1.25초 뒤 한두 칸 앞으로 (${da} · ${dbb})`);
  ok(s.t > 1 && s.t < 2 && parseFloat(await page.evaluate(() => document.getElementById('barFill').style.width)) < 95, '시간 띠가 줄어듦');
  ok(await page.evaluate(() => { const w = window.__ml.W.B, back = (-w.th).toFixed(2); return w.labs.every(L => L.g.getAttribute('transform').endsWith(`rotate(${back})`)); }), '칸 글자는 늘 바로 서 있음');
  // 2. 진짜 박자로 세우기: 맞는 칸이 바늘 밑에 오기를 기다렸다가 누른다
  await page.waitForFunction(d => window.__ml.top('A') === d, s.d, { timeout: 8000 }); await page.keyboard.press('KeyF');
  s = await st(page);
  ok(!s.A.on && s.A.idx === s.d && s.B.on && s.phase === 'spin' && /남은 물레/.test(s.msg), '五運 물레를 제때 세움(F)');
  ok(await page.evaluate(() => document.querySelector('#wheelA').classList.contains('stopped') && document.querySelectorAll('#wheelA .sec.at').length === 1), '선 칸만 밝게');
  await page.click('#wheelA'); s = await st(page); ok(!s.A.on && s.phase === 'spin', '선 물레를 다시 눌러도 그대로');
  await page.waitForFunction(u => window.__ml.top('B') === u, s.u, { timeout: 8000 });
  { const b = await page.locator('#wheelB').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); }
  ok(!(await st(page)).B.on, '물레는 손을 떼기 전, 누르는 순간에 섬'); await page.mouse.up();
  await phase(page, 'call'); s = await st(page);
  ok(s.A.idx === s.d && s.B.idx === s.u && s.lives === 3 && /둘 다 맞게/.test(s.msg), '六氣 물레를 눌러 세움 → 둘 다 맞음');
  ok(await page.evaluate(() => document.getElementById('boxA').classList.contains('ok') && document.getElementById('boxB').classList.contains('ok')), '맞은 물레에 초록 테');
  ok(await page.evaluate(v => { const w = window.__ml.W.B; return w.secs[v].classList.contains('at2') && document.querySelectorAll('#wheelB .sec.at, #wheelB .sec.at2').length === 2; }, s.v), '在泉 칸도 밝게');
  ok((await page.textContent('#capB')).includes('司天') && (await page.textContent('#capB')).includes('在泉'), '물레 밑에 司天 · 在泉 이름');
  // 3. 외침
  ok(await page.locator('#panel .opt').count() === 6, '외침 단추 여섯');
  await page.keyboard.press('Enter'); s = await st(page);
  ok(s.phase === 'call' && /먼저 골라/.test(s.msg), '太過 · 不及을 안 고르면 못 외침');
  await page.click('[data-tog="tf"]'); ok(await page.locator('[data-tog="tf"].on').count() === 1, '이름 고르기');
  await page.click('[data-tog="sh"]'); ok(/太乙天符/.test(await page.textContent('#panel')), '天符 + 歲會 = 太乙天符 안내');
  await page.keyboard.press('KeyQ'); await page.keyboard.press('KeyW'); ok(await page.locator('#panel .opt.on').count() === 0, '다시 누르면 풀림(Q · W)');
  await page.click(`[data-tg="${s.yang}"]`); ok(await page.locator(`[data-tg="${s.yang}"].on`).count() === 1, '太過 · 不及 고르기');
  for (const k of ['tf', 'sh', 'dc', 'ds']) if (s[k]) await page.click(`[data-tog="${k}"]`);
  await page.click('[data-act="shout"]'); await phase(page, 'done'); s = await st(page);
  const base1 = 2 + 3 + 1 + (s.special ? 5 : 2);
  ok(s.perfect && s.mult === 1 && s.gain >= base1 && s.gain <= base1 + 2 && s.thread === s.gain && s.combo === 1, `첫 해를 다 맞힘: 실 +${s.gain}자`);
  ok(await page.locator('#panel .r.ok').count() === 4 && await page.locator('#panel .r.no').count() === 0 && await page.locator('#panel .why li').count() >= 3, '결과 네 줄 · 풀이 줄');
  ok(/다 맞았어/.test(s.msg) && /이음/.test(await page.textContent('#hudCombo')), '다 맞았다는 말 · 이음 표시');
  // 4. 다음 해: 더 빨라짐 · 틀리게 세우면 가닥이 끊어지고 제자리로 돌려 보여 줌
  const w1 = s.A.w;
  await page.keyboard.press('Enter'); await phase(page, 'spin'); await hold(page, true); s = await st(page);
  ok(s.n === 1 && s.A.on && s.B.on && s.A.w > w1 && s.dwell < 1 && !s.free, '둘째 해: 물레가 빨라짐');
  ok(await page.evaluate(() => !document.querySelector('#wheelA').classList.contains('stopped') && !document.getElementById('boxA').classList.contains('ok')), '새 해에는 표시가 지워짐');
  await aim(page, 'A', (s.d + 1) % 5); await page.keyboard.press('Space');
  let t = await st(page); ok(!t.A.on && t.B.on, 'Space 는 왼쪽 물레부터');
  await aim(page, 'B', s.u); await page.keyboard.press('Space');
  await phase(page, 'call'); await hold(page, false); t = await st(page);
  ok(t.lives === 2 && /끊어졌어/.test(t.msg) && t.A.top === s.d && t.A.shown === s.d && t.B.top === s.u, '五運 물레를 틀리게 세움: 가닥 하나 · 맞는 칸으로 돌려 보여 줌');
  ok(await page.evaluate(() => document.getElementById('boxA').classList.contains('no') && document.getElementById('boxB').classList.contains('ok')), '틀린 물레에 붉은 테');
  ok(/가닥/.test(await page.textContent('#hudLives')) && await page.locator('#hudLives .lv i.off').count() === 1, '위쪽 줄의 가닥이 하나 꺼짐');
  await page.keyboard.press(s.yang ? 'Digit2' : 'Digit1'); await page.keyboard.press('Enter'); await phase(page, 'done'); t = await st(page);
  ok(!t.perfect && t.mult === 1 && t.combo === 0 && t.gain === 3 + (s.special ? 0 : 2), `틀린 해: 실 +${t.gain}자 · 이음 끊김`);
  ok(await page.locator('#panel .r.no').count() === (s.special ? 3 : 2) && /세움/.test(await page.textContent('#panel .res')), '틀린 줄에 무엇을 했는지 적힘');
  // 5. 시간이 다 되면 돌던 물레가 그 자리에 선다
  await page.keyboard.press('Space'); ok((await st(page)).phase === 'done', 'Space 로는 다음 해로 안 넘어감(세우기에만 씀)');
  await page.keyboard.press('Enter'); await phase(page, 'spin'); await hold(page, true); s = await st(page);
  await aim(page, 'A', (s.d + 2) % 5); await aim(page, 'B', (s.u + 3) % 6);
  await page.evaluate(() => { window.__ml.G.t = window.__ml.G.R.Y.limit - 0.03; window.__ml.hold(false); });
  await page.waitForFunction(() => window.__ml.G.phase !== 'spin', null, { timeout: 8000 });
  await page.waitForFunction(() => window.__ml.G.phase === 'call', null, { timeout: 8000 }); t = await st(page);
  ok(t.lives === 1 && /시간이 다 됐어/.test(t.msg) && !t.A.on && !t.B.on && t.A.top === s.d && t.B.top === s.u, '시간 끝: 가닥 하나 · 두 물레 다 바로잡아 보여 줌');
  await page.keyboard.press('Digit1'); await page.keyboard.press('Enter'); await phase(page, 'done');
  // 6. 가닥이 다 끊어지면 외침 없이 끝 → 결과 창 → 기록
  await page.keyboard.press('Enter'); s = await playYear(page, { wrongB: true }); t = await st(page);
  ok(t.lives === 0 && t.over && !t.won && t.phase === 'done' && /가닥이 다 끊어졌어/.test(t.msg), '가닥이 다 끊어짐: 외침 없이 해가 닫힘');
  ok(await page.locator('#panel .r').count() === 2 && /결과 보기/.test(await page.textContent('#panel .big')), '물레 두 줄만 · 결과 보기');
  await page.keyboard.press('Enter');
  ok(/가닥이 다 끊어졌어/.test(await page.textContent('#ovBody h2')) && /4번째 해/.test(await page.textContent('#ovBody h2')), '결과 창: 네 번째 해에서 멈춤');
  ok(await page.locator('#ovBody .slips li').count() >= 4, '이번에 틀린 대목이 줄줄이');
  let dbv = await page.evaluate(() => JSON.parse(localStorage.getItem('mulle.v1')));
  ok(dbv.runs === 1 && dbv.wins === 0 && dbv.best === t.thread && dbv.seen === true, '기록이 남음');
  await page.click('[data-act="title"]');
  ok(await page.isVisible('#scrTitle') && /1판 해서 0판/.test(await page.textContent('#best')), '처음 화면에 기록');
  ok(page.errs.length === 0, '오류 없음(1) ' + page.errs.join(' | '));
  await page.context().close();

  // 7. 표 보기: 첫 해는 거저 · 그 뒤로는 덤이 없음 · 보는 동안 물레와 시간이 멈춤
  page = await open(browser, desk, 77, SEEN);
  await page.click('[data-act="start"]'); await phase(page, 'spin');
  ok(!(await st(page)).ov, '놀이법을 본 적이 있으면 바로 시작');
  await page.waitForTimeout(200); await page.keyboard.press('KeyH');
  s = await st(page); ok(s.ov && !s.peek && /첫 해라 거저/.test(await page.textContent('#ovBody h2')), '첫 해의 표는 거저');
  ok(await page.locator('#ovBody table').count() === 3 && /甲 · 己/.test(await page.textContent('#ovBody')) && /子 · 午/.test(await page.textContent('#ovBody')) && /대운 = 사천/.test(await page.textContent('#ovBody')), '표 셋: 天干 · 地支 · 同化');
  const before = await st(page); await page.waitForTimeout(400); const after = await st(page);
  ok(before.A.th === after.A.th && before.B.th === after.B.th && before.t === after.t, '표를 보는 동안 물레와 시간이 멈춤');
  await page.click('#wheelA', { force: true }).catch(() => {}); ok((await st(page)).A.on, '표가 떠 있을 때는 물레가 안 섬');
  await page.keyboard.press('Escape'); await page.waitForTimeout(250); t = await st(page);
  ok(!t.ov && t.A.th < after.A.th && t.t > after.t, '닫으면 다시 돎');
  s = await playYear(page); t = await st(page); ok(t.perfect && t.combo === 1, '첫 해는 표를 보고도 다 맞힌 해');
  await page.keyboard.press('Enter'); await phase(page, 'spin'); await page.click('[data-act="table"]');
  t = await st(page); ok(t.ov && t.peek && /덤/.test(await page.textContent('#ovBody h2')), '둘째 해의 표: 덤이 없다고 알림');
  await page.keyboard.press('Enter'); s = await playYear(page); t = await st(page);
  ok(!t.perfect && t.mult === 1 && t.combo === 0 && t.gain === 2 + 3 + 1 + (s.special ? 5 : 2) && /표를 봐서/.test(await page.textContent('#panel .gain')), '표를 본 해: 빠르기 덤 · 곱 · 이음 없음');
  await page.keyboard.press('KeyH'); ok(/운기 한눈에/.test(await page.textContent('#ovBody h2')), '해가 닫힌 뒤의 표는 그냥 봄'); await page.keyboard.press('KeyH');
  ok(!(await st(page)).ov, 'H 로 닫음');
  await page.click('[data-act="quit"]'); ok(await page.isVisible('#scrTitle') && await page.evaluate(() => window.__ml.G.R === null), '그만 → 처음 화면');
  ok(page.errs.length === 0, '오류 없음(2) ' + page.errs.join(' | '));
  await page.context().close();

  // 8. 자판만으로 열 해를 다 맞히는 판 세 번(구름 낀 해 포함)
  let clouds = 0;
  for (const seed of [11, 12, 13]) {
    page = await open(browser, desk, seed, SEEN);
    await page.keyboard.press('Enter'); await phase(page, 'spin');
    let want = 0, combo = 0;
    for (let y = 0; y < 10; y++) {
      await phase(page, 'spin'); s = await st(page);
      if (s.cloud) {
        clouds++;
        ok(await page.evaluate(() => document.getElementById('boxB').classList.contains('cloudy') && getComputedStyle(document.querySelector('#wheelB .cloud')).display !== 'none'), `seed ${seed}: 구름 낀 해에 六氣 물레 위쪽이 가려짐`);
        ok(/구름/.test(s.msg) && /구름/.test(await page.textContent('#hudYear')) && s.n >= 4, '구름 낀 해 안내 · 다섯째 해부터');
      } else ok(await page.evaluate(() => getComputedStyle(document.querySelector('#wheelB .cloud')).display === 'none'), '맑은 해에는 구름이 없음');
      await playYear(page); t = await st(page);
      const mult = [1, 1.5, 2, 2.5, 3][Math.min(combo, 4)], g = Math.round((2 + 3 + 2 + 1 + (s.special ? 5 : 2)) * mult);
      ok(t.perfect && t.mult === mult && t.gain === g, `seed ${seed} ${s.id}: 실 +${t.gain}자 (곱 ${mult})`);
      ok(await page.evaluate(() => !document.getElementById('boxB').classList.contains('cloudy')), '세운 뒤에는 구름이 걷힘');
      want += g; combo++;
      if (y < 9) await page.keyboard.press('Enter');
    }
    t = await st(page); ok(t.over && t.won && t.thread === want && t.lives === 3, `seed ${seed}: 열 해를 다 맞힘 · 실 ${t.thread}자`);
    await page.keyboard.press('Enter');
    ok(/열 해를 다 자았어/.test(await page.textContent('#ovBody h2')) && /틀린 대목이 없어/.test(await page.textContent('#ovBody')), '결과 창: 다 자았어');
    dbv = await page.evaluate(() => JSON.parse(localStorage.getItem('mulle.v1')));
    ok(dbv.runs === 1 && dbv.wins === 1 && dbv.best === want, '기록');
    await page.keyboard.press('Enter'); await phase(page, 'spin'); t = await st(page);
    ok(t.n === 0 && t.thread === 0 && t.lives === 3 && !t.ov, 'Enter 로 다시 열 해');
    ok(page.errs.length === 0, `오류 없음(seed ${seed}) ` + page.errs.join(' | '));
    await page.context().close();
  }
  ok(clouds >= 1, `세 판에 구름 낀 해가 나옴 (${clouds})`);

  // 9. 화면 크기: 컴퓨터(보는 창 크기)
  page = await open(browser, desk, 5, SEEN);
  await page.click('[data-act="start"]'); await phase(page, 'spin'); await hold(page, true);
  let box = await page.evaluate(() => { const r = id => { const b = document.getElementById(id).getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; }; return { A: r('wheelA'), B: r('wheelB'), plate: r('plate'), panel: r('panel'), msg: r('msg'), W: innerWidth, H: innerHeight, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, rim: document.querySelector('#wheelA .rim').getBoundingClientRect().width }; });
  ok(box.sw <= box.W && box.sh <= box.H, '컴퓨터: 화면 밖으로 넘치지 않음');
  ok(box.A.r <= box.plate.l + 1 && box.plate.r <= box.B.l + 1 && box.A.b <= box.msg.t + 1 && box.B.b <= box.msg.t + 1 && box.panel.b <= box.msg.t + 1, '컴퓨터: 물레 · 해 이름 · 물레가 나란히');
  ok(box.rim >= 270, `컴퓨터: 물레 지름 ${Math.round(box.rim)}px`);
  ok(page.errs.length === 0, '오류 없음(3) ' + page.errs.join(' | '));
  await page.context().close();

  // 10. 휴대폰: 눌러서 한 해
  page = await open(browser, { ...devices['iPhone 14'] }, 21, SEEN);
  await page.tap('[data-act="start"]'); await phase(page, 'spin'); await hold(page, true);
  box = await page.evaluate(() => { const r = id => { const b = document.getElementById(id).getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; }; return { A: r('wheelA'), B: r('wheelB'), plate: r('plate'), panel: r('panel'), msg: r('msg'), W: innerWidth, H: innerHeight, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, rim: document.querySelector('#wheelA .rim').getBoundingClientRect().width }; });
  ok(box.sw <= box.W && box.sh <= box.H, '휴대폰: 화면 밖으로 넘치지 않음');
  ok(box.plate.b <= box.A.t + 1 && box.A.r <= box.B.l + 1 && box.A.b <= box.panel.t + 1 && box.panel.b <= box.msg.t + 1 && box.msg.b <= box.H + 1, '휴대폰: 해 이름 · 물레 둘 · 외침 칸 차례');
  ok(box.rim >= 120 && box.panel.h >= 170, `휴대폰: 물레 지름 ${Math.round(box.rim)}px · 외침 칸 높이 ${Math.round(box.panel.h)}px`);
  s = await st(page);
  await aim(page, 'A', s.d); await page.tap('#wheelA'); await aim(page, 'B', s.u); await page.tap('#wheelB');
  await phase(page, 'call'); await hold(page, false);
  await page.tap(`[data-tg="${s.yang}"]`); for (const k of ['tf', 'sh', 'dc', 'ds']) if (s[k]) await page.tap(`[data-tog="${k}"]`);
  const fits = await page.evaluate(() => { const p = document.getElementById('panel'), b = p.querySelector('.big').getBoundingClientRect(), pr = p.getBoundingClientRect(); return b.bottom <= pr.bottom + 1 && p.scrollHeight <= p.clientHeight + 1; });
  ok(fits, '휴대폰: 외침 칸이 스크롤 없이 다 보임');
  await page.tap('[data-act="shout"]'); await phase(page, 'done'); t = await st(page);
  ok(t.perfect && t.thread === t.gain, '휴대폰: 눌러서 한 해를 다 맞힘');
  await page.tap('[data-act="next"]'); await phase(page, 'spin'); ok((await st(page)).n === 1, '휴대폰: 다음 해');
  await page.tap('[data-act="table"]'); ok(await page.evaluate(() => { const b = document.getElementById('ovBody').getBoundingClientRect(); return b.width <= innerWidth && b.bottom <= innerHeight + 1; }), '휴대폰: 표가 화면 안에');
  ok(page.errs.length === 0, '오류 없음(4) ' + page.errs.join(' | '));
  await page.context().close();

  // 11. 소리 단추 · 다시 열어도 기록이 남음
  page = await open(browser, desk, 31, Object.assign({}, SEEN, { runs: 3, wins: 2, best: 150, sound: true }));
  ok(/3판 해서 2판/.test(await page.textContent('#best')) && /150자/.test(await page.textContent('#best')) && /소리 켬/.test(await page.textContent('#btnSound')), '기록 · 소리 상태가 다시 보임');
  await page.click('#btnSound'); ok(/소리 끔/.test(await page.textContent('#btnSound')) && (await page.evaluate(() => JSON.parse(localStorage.getItem('mulle.v1')).sound)) === false, '소리 끔이 저장됨');
  await page.click('[data-act="how"]'); ok(/놀이법/.test(await page.textContent('#ovBody h2')), '놀이법 다시 보기'); await page.keyboard.press('Escape'); ok(await page.isVisible('#scrTitle') && !(await page.isVisible('#ov')), '닫으면 처음 화면');
  ok(page.errs.length === 0, '오류 없음(5) ' + page.errs.join(' | '));
  await page.context().close();

  // 12. 기다림을 없애지 않은 진짜 빠르기로 두 해(맞게 한 번 · 틀리게 한 번)
  {
    const ctx = await browser.newContext(desk); page = await ctx.newPage(); page.errs = [];
    page.on('console', m => { if (m.type() === 'error') page.errs.push(m.text()); });
    page.on('pageerror', e => page.errs.push('uncaught: ' + (e.stack || e)));
    await page.addInitScript(store => { if (!localStorage.getItem('mulle.v1')) localStorage.setItem('mulle.v1', JSON.stringify(store)); }, SEEN);
    await page.goto(URL.replace('?fast=1', ''));
    await page.keyboard.press('Enter'); await phase(page, 'spin'); s = await st(page);
    await page.waitForFunction(d => window.__ml.top('A') === d, s.d, { timeout: 9000 }); await page.keyboard.press('Space');
    await page.waitForFunction(u => window.__ml.top('B') === u, s.u, { timeout: 9000 }); await page.keyboard.press('Space');
    t = await st(page); ok(t.phase === 'judge' && t.A.idx === s.d && t.B.idx === s.u, '진짜 빠르기: Space 두 번으로 둘 다 세움 → 채점 중');
    await phase(page, 'call'); await page.waitForTimeout(300); t = await st(page);
    ok(t.lives === 3 && Math.abs(t.A.th - Math.round(t.A.th / 72) * 72) < 0.01 && Math.abs(t.B.th - Math.round(t.B.th / 60) * 60) < 0.01, '선 물레는 칸 한가운데에 딱 맞춰 섬');
    await page.keyboard.press(s.yang ? 'Digit1' : 'Digit2'); for (const [k, key] of [['tf', 'KeyQ'], ['sh', 'KeyW'], ['dc', 'KeyE'], ['ds', 'KeyR']]) if (s[k]) await page.keyboard.press(key);
    await page.keyboard.press('Enter'); await phase(page, 'done'); t = await st(page); ok(t.perfect && t.gain >= 8, `진짜 빠르기: 첫 해를 다 맞힘 (실 +${t.gain}자)`);
    await page.keyboard.press('Enter'); await phase(page, 'spin'); s = await st(page);
    await page.waitForFunction(d => window.__ml.top('A') === (d + 1) % 5, s.d, { timeout: 9000 }); await page.keyboard.press('KeyF');
    await page.waitForFunction(u => window.__ml.top('B') === u, s.u, { timeout: 9000 }); await page.keyboard.press('KeyJ');
    await phase(page, 'call'); await page.waitForTimeout(900); t = await st(page);
    ok(t.lives === 2 && t.A.top === s.d && t.A.th % 72 === 0 && t.A.shown === s.d, '진짜 빠르기: 틀린 물레가 맞는 칸까지 돌아가서 섬');
    await require('../../kit/test/rec.cjs')(page, 'mulle', ok, { right: true, wrong: true, quiz: 3 });
    ok(page.errs.length === 0, '오류 없음(6) ' + page.errs.join(' | '));
    await ctx.close();
  }

  await browser.close();
  console.log(fails.length ? `ui FAIL ${fails.length}/${n}` : `ui ok · 확인 ${n}개`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
