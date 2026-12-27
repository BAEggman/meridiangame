// 처방전 검수대 컨트롤러 검사: 가짜 컨트롤러로 하루를 끝까지 본다(연출 끔 · 시계는 검사가 돌린다).   node test/pad.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const DIRS = ['', 'left', 'right', 'up', 'down'];

async function run(browser, kind, id) {
  const phone = kind === 'phone';
  const ctx = await browser.newContext(phone ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; });
  // 어느 패드든 자리로 읽는다(닌텐도 자리). 엑스박스 이름의 패드로 도는 판은 예전 판이 남긴 기록으로 시작한다:
  // 패드 이름을 보고 뒤집어 읽던 때의 padSwap 은 버려지고, 오른쪽 단추가 그대로 A 여야 한다.
  const xbox = /xbox/i.test(id);
  if (xbox) await page.addInitScript(() => { if (!localStorage.getItem('geomsu.v1')) localStorage.setItem('geomsu.v1', JSON.stringify({ padSwap: true })); });
  await page.goto('file://' + PAGE + '?fast=1&lv=5&seed=53');
  const P = m => `[${kind}] ${m}`;
  // 단추 이름 → 표준 배열 번호(자리): 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y
  const BTN = Object.assign({ L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15 }, { A: 1, B: 0, X: 3, Y: 2 });
  let presses = 0;
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const plug = name => page.evaluate(name => { window.__pads = [{ id: name, connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; }, name);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const raw = async i => { await hold(i, true); await step(20); await hold(i, false); await step(20); };
  const press = async k => { presses++; await raw(BTN[k]); };
  const cur = () => page.evaluate(() => PD.key);
  const st = () => page.evaluate(() => { const G = window.GEOMSU.G, S = G.S; if (!S) return null; const d = S.desk; return { phase: S.phase, run: G.run, busy: G.busy, no: d && d.no, lines: d ? d.lines.map(l => ({ reg: l.reg, n: l.vals.length })) : [], bad: d && d.bad, fix: d && d.fix, mark: S.mark, served: S.served, coins: S.coins, strikes: S.strikes, streak: S.streak, t: S.t, act: S.act, di: S.di, tab: G.tab, tabs: G.tabs }; });
  const none = () => page.evaluate(() => window.GEOMSU.G.S === null);
  const ovId = () => page.evaluate(() => document.getElementById('ov').hidden ? '' : window.GEOMSU.G.ovId);
  const tick = sec => page.evaluate(s => window.GEOMSU.step(s), sec);
  const desk = async () => { for (let i = 0; i < 300; i++) { const s = await st(); if (!s || s.phase !== 'idle' || (await ovId()) === 'end') return s; await tick(.1); } return st(); };
  const idle = async () => { await page.waitForFunction(() => !window.GEOMSU.G.busy); await step(20); };
  const reg = i => page.evaluate(i => window.GEOMSU.D.regs[i].han, i);
  const tabOn = () => page.$eval('#ovBody .tabb.on', e => e.textContent);
  // 지금 자리에서 방향 단추만으로 갈 수 있는 자리마다 가장 짧은 길(방향 번호들)
  const paths = () => page.evaluate(() => {
    const start = PD.key, cx = PD.cx, pt = PD.pt, last = Object.assign({}, PD.last), tops = [];
    document.querySelectorAll('*').forEach(e => { if (e.scrollTop || e.scrollLeft) tops.push([e, e.scrollTop, e.scrollLeft]); });
    const seen = { [start]: [] }, q = [start];
    while (q.length) {
      const k = q.shift();
      for (const d of [1, 2, 3, 4]) {
        PD.key = k; const el = PD.cur(); if (!el) continue; PD.set(el);
        if (!PD.move(d)) continue;
        if (!(PD.key in seen)) { seen[PD.key] = seen[k].concat(d); q.push(PD.key); }
      }
    }
    PD.key = start; const el = PD.cur(); if (el) PD.set(el); PD.cx = cx; PD.pt = pt; PD.last = last;
    document.querySelectorAll('*').forEach(e => { if (e.scrollTop || e.scrollLeft) { e.scrollTop = 0; e.scrollLeft = 0; } }); tops.forEach(([e, t, l]) => { e.scrollTop = t; e.scrollLeft = l; });
    const all = Array.from(PD.cfg.root().querySelectorAll('button,[data-pad]')).filter(b => !b.disabled && b.offsetParent !== null).map(b => b.id ? '#' + b.id : b.dataset.k || '').filter(Boolean);
    return { seen, all };
  });
  // 짚은 자리를 key 로 옮긴다. 한 번 누를 때마다 길을 다시 잰다(위아래로 갈 때 세로줄을 기억하기 때문). 누른 횟수를 돌려준다
  const go = async key => {
    for (let k = 0; k < 30; k++) {
      if (await cur() === key) return k;
      const p = (await paths()).seen[key]; if (!p || !p.length) return -1;
      await press(DIRS[p[0]]);
    }
    return -1;
  };
  const reach = async msg => { const r = await paths(); const lost = r.all.filter(k => !(k in r.seen)); ok(r.all.length > 0 && lost.length === 0, P(`${msg}: 보이는 단추 ${r.all.length}개에 모두 갈 수 있다${lost.length ? ' · 못 감 ' + lost.join(' ') : ''}`)); return r; };

  // ---------- 연결 ----------
  ok(/연결한 뒤/.test(await page.$eval('#padNote', e => e.textContent)) && !(await page.$eval('body', e => e.classList.contains('padon'))), P('컨트롤러가 없을 때의 안내'));
  await plug(id); await hold(BTN.A, true); await step(20); await step(20); await step(20);      // 누른 채로 몇 번 더 읽어도 시작되지 않아야 한다
  ok(await page.$eval('body', e => e.classList.contains('padon')) && await cur() === 'day0' && await none(), P('처음 잡힐 때 눌려 있던 A 는 누른 것으로 안 친다 · 첫째 날을 짚는다'));
  await hold(BTN.A, false); await step(20);
  ok(/A<\/b> 짚기/.test(await page.$eval('#padNote', e => e.innerHTML)) && /ZL/.test(await page.$eval('#padNote', e => e.textContent)) && (await page.$$('.padc')).length === 1, P('안내가 바뀌고 짚은 자리가 하나 보인다'));
  ok(/지금은 오른쪽 단추가 A, 아래쪽이 B/.test(await page.$eval('#padNote', e => e.textContent)), P('어느 단추가 A 인지 알려 준다: 패드 이름과 상관없이 오른쪽'));

  // ---------- 처음 화면 ----------
  await reach('처음 화면');
  await press('right'); ok(await cur() === 'bk0', P('오른쪽: 그 날의 규정집 단추'));
  const under = phone ? 'day1' : 'day3';      // 책상 크기에서는 날이 세 줄로 놓인다
  await press('left'); await press('down'); ok(await cur() === under, P('아래: 바로 아래 날'));
  for (const k of ['L', 'R', 'ZL', 'ZR', 'plus']) await press(k);
  ok(await cur() === under && await none() && await ovId() === '', P('처음 화면에서 L · R · ZL · ZR · + 는 아무 일도 없다'));
  // 누른 채로 있으면 이어서 옮겨 간다
  await go('day0');
  const hd = phone ? 'down' : 'right', want = phone ? ['day1', 'day1', 'day2', 'day3'] : ['bk0', 'bk0', 'day1', 'bk1'];
  await hold(BTN[hd], true); await step(20); const k1 = await cur(); await step(200); const k2 = await cur(); await step(200); const k3 = await cur(); await step(180); const k4 = await cur(); await hold(BTN[hd], false); await step(20);
  ok(k1 === want[0] && k2 === want[1] && k3 === want[2] && k4 === want[3], P(`누르고 있으면 잠깐 뒤부터 이어서 옮긴다 (${k1} ${k2} ${k3} ${k4})`));
  // 스틱으로도 옮긴다
  await go('day0');
  await page.evaluate(() => { window.__pads[0].axes[1] = .9; }); await step(20); await page.evaluate(() => { window.__pads[0].axes[1] = 0; }); await step(20);
  ok(await cur() === under, P('스틱 아래'));
  // 놀이법
  await press('minus'); ok(await ovId() === 'how' && await cur() === 'close', P('− 로 놀이법 · 알겠다 단추를 짚는다'));
  await reach('놀이법 창');
  ok(await page.$eval('#ovBody .padonly', e => getComputedStyle(e).display !== 'none'), P('컨트롤러가 잡히면 놀이법에 컨트롤러 줄이 보인다'));
  const top0 = await page.$eval('#ovBody', e => e.scrollTop);
  await press('down'); await press('down'); ok(await ovId() === 'how' && (await page.$eval('#ovBody', e => e.scrollTop > 0 || e.scrollHeight <= e.clientHeight)) && top0 === 0, P('창 안에서 아래를 누르면 창은 그대로고 글이 굴러간다'));
  await press('B'); ok(await ovId() === '' && await cur() === under, P('B 로 창을 닫으면 짚던 날로 돌아온다'));
  await press('minus'); await press('minus'); ok(await ovId() === '' && await cur() === under, P('− 를 다시 누르면 놀이법이 닫힌다'));
  // 처음 화면의 규정집
  ok(await go('bk3') > 0, P('넷째 날의 규정집 단추까지 간다')); await press('A');
  ok(await ovId() === 'book' && (await page.$$('#ovBody .tabb')).length === 1 && await tabOn() === await reg(3), P('A 로 그 날의 규정집을 편다'));
  await reach('규정집 창');
  await press('L'); await press('R'); ok(await ovId() === 'book' && await tabOn() === await reg(3), P('장이 하나면 L · R 은 아무 일도 없다'));
  const bt0 = await page.$eval('#ovBody', e => e.scrollTop);
  await press('up'); await press('up'); await press('up');
  ok(bt0 === 0 && await ovId() === 'book', P('규정집 안에서 방향 단추를 눌러도 창은 그대로'));
  await press('B'); ok(await ovId() === '' && await cur() === 'bk3', P('B 로 덮으면 짚던 자리 그대로'));

  // ---------- 하루 시작 ----------
  await go('day2');
  await press('B'); ok(await none(), P(xbox ? '엑스박스 이름의 패드도 자리로 읽는다: 아래 단추는 A 가 아니다' : '아래 단추는 A 가 아니다'));
  await press('A');
  ok(await ovId() === 'intro' && await cur() === 'open' && !(await st()).run, P('A 로 날을 고르면 안내 창 · 「문을 연다」를 짚는다'));
  await reach('안내 창');
  await press('B'); ok(await ovId() === '' && await st() === null && await cur() === 'day2', P('B 로 돌아가면 처음 화면의 짚던 자리로')); await press('A'); ok(await ovId() === 'intro' && await cur() === 'open', P('다시 고르면 안내 창'));
  await press('plus'); ok(await ovId() === 'book' && (await page.$$('#ovBody .tabb')).length === 3 && await tabOn() === await reg(2), P('+ 로 규정집 먼저 보기: 장 셋 · 오늘 새 규정이 펴진다'));
  await reach('규정집 창(장 셋)');
  await press('R'); ok(await tabOn() === await reg(0), P('R: 다음 장(끝에서 처음으로)'));
  await press('L'); ok(await tabOn() === await reg(2), P('L: 앞 장'));
  await press('ZL'); ok(await tabOn() === await reg(1), P('ZL 도 앞 장'));
  await press('ZR'); ok(await tabOn() === await reg(2), P('ZR 도 다음 장'));
  ok(await go('tab0') >= 0, P('방향 단추로 장 이름표까지 간다')); await press('A'); ok(await tabOn() === await reg(0) && await ovId() === 'book', P('A 로 장을 고른다'));
  await press('plus'); ok(await ovId() === 'intro' && await cur() === 'open', P('+ 를 다시 누르면 덮고 안내 창으로 · 「문을 연다」를 짚는다'));
  await press('A');
  let s = await st();
  ok(s && s.run && await ovId() === '', P('A 로 문을 연다'));
  s = await desk();
  ok(s.phase === 'check' && s.no === 1 && await cur() === 't0-0', P('첫 손님이 오면 첫 값을 짚는다'));
  const R0 = await reach('놀이 화면');

  // ---------- 검수대에서 ----------
  await press('A'); ok((await st()).mark === '0-0' && await page.$eval('#btnReject', e => e.classList.contains('armed')) && await cur() === 't0-0', P('A 로 짚는다 · 짚은 자리는 그대로'));
  await press('B'); ok((await st()).mark === null && !(await page.$eval('#btnReject', e => e.classList.contains('armed'))), P('B 로 짚은 것을 뗀다'));
  await press('A'); await press('A'); ok((await st()).mark === null, P('A 를 또 눌러도 뗀다'));
  await press('L'); ok((await st()).served === 0 && (await st()).phase === 'check' && await page.$eval('#padMid', e => e.classList.contains('warn')), P('짚지 않고 L(退)을 누르면 안 찍힌다'));
  if (s.lines.length > 1) { await press('down'); ok(await cur() === 't1-0', P('아래: 다음 줄의 값')); await press('up'); ok(await cur() === 't0-0', P('위: 돌아온다')); }
  const many = s.lines.findIndex(l => l.n > 1);
  if (many >= 0) { await go(`t${many}-0`); await press('right'); ok(await cur() === `t${many}-1`, P('오른쪽: 같은 줄의 다음 값')); await press('left'); ok(await cur() === `t${many}-0`, P('왼쪽: 돌아온다')); await go('t0-0'); }
  // + 규정집: 짚고 있는 줄의 규정이 펴진다. 펴 놓고 L · R 로 장을 넘긴다(도장은 안 찍힌다)
  const last = s.lines.length - 1; await go(`t${last}-0`);
  await press('plus'); ok(await ovId() === 'book' && await tabOn() === await reg(s.lines[last].reg), P('+ 로 규정집: 짚고 있는 줄의 규정이 펴진다'));
  const t0 = (await st()).tab; await press('R'); await press('ZR');
  ok((await st()).tab === (t0 + 2) % 3 && (await st()).served === 0 && (await st()).phase === 'check', P('규정집을 펴 놓고 R · ZR 은 장 넘기기(도장은 안 찍힌다)'));
  await press('plus'); ok(await ovId() === '' && await cur() === `t${last}-0`, P('+ 를 다시 누르면 덮고 짚던 값으로 돌아온다'));
  await press('minus'); ok(await ovId() === 'how', P('놀이 중에도 − 로 놀이법')); await press('B'); ok(await ovId() === '' && await cur() === `t${last}-0`, P('B 로 닫으면 짚던 값'));
  ok(await go('#btnQuit') > 0, P('그만 단추까지 간다')); await press('A'); ok(await ovId() === 'quit' && await cur() === 'close', P('A 로 그만둘지 묻는 창 · 「계속 본다」를 짚는다')); await reach('그만 창');
  await press('B'); ok(await ovId() === '' && (await st()).phase === 'check' && await cur() === '#btnQuit', P('B 로 돌아온다'));
  ok(await go('#btnBook') >= 0, P('규정집 단추까지 간다')); await press('A'); ok(await ovId() === 'book', P('A 로 규정집 단추')); await press('B');
  if (!phone) { ok(await go('reg0') >= 0, P('책상: 오른쪽의 오늘의 규정까지 간다')); await press('A'); ok(await ovId() === 'book' && await tabOn() === await reg(0), P('책상: A 로 그 규정의 장을 편다')); await press('B'); ok(await cur() === 'reg0', P('덮으면 짚던 자리')); }
  ok(await go('t0-0') >= 0, P('다시 처방전의 첫 값으로'));

  // ---------- 하루를 컨트롤러만으로 ----------
  const p0 = presses; let pts = 0, wrongDone = false, padDone = false, wrapDone = false, fixes = 0, misses = 0;
  for (let g = 0; g < 16; g++) {
    s = await desk(); if (!s || s.phase !== 'check') break;
    ok(await cur() === 't0-0', P(`${s.no}번 손님: 새 처방전의 첫 값을 짚는다`));
    const served = s.served;
    if (s.bad) {
      ok(await go('t' + s.bad.k) >= 0, P('틀린 값까지 갈 수 있다')); await press('A'); ok((await st()).mark === s.bad.k, P('틀린 값을 짚는다'));
      await press(g % 2 ? 'ZL' : 'L'); await idle();
      let s2 = await st();
      if (s.fix) {
        ok(s2.phase === 'fix' && await cur() === 'fx0', P(`${g % 2 ? 'ZL' : 'L'} 로 退 · 고쳐 적기의 첫 후보를 짚는다`));
        if (!wrapDone) {
          await reach('고쳐 적기');
          await press('left'); ok(await cur() === 'fx' + (s.fix.length - 1), P('후보 줄은 왼쪽 끝에서 오른쪽 끝으로 넘어간다')); await press('right'); ok(await cur() === 'fx0', P('오른쪽 끝에서 왼쪽 끝으로'));
          await press('L'); await press('R'); ok((await st()).phase === 'fix' && (await st()).served === served + 1, P('고쳐 적는 동안 L · R 은 아무 일도 없다')); wrapDone = true;
        }
        const good = s.fix.indexOf(s.bad.was), c0 = s2.coins;
        ok(await go('fx' + good) >= 0, P('바른 후보까지 간다')); await press('A'); await idle();
        ok((await st()).coins === c0 + 2, P('A 로 바르게 고친다: 덤 2냥')); fixes++;
      } else ok(s2.served === served + 1, P('退가 찍혔다'));
    } else if (!wrongDone) {
      // 맞는 장을 일부러 돌려보낸다 → 되짚기 → A 로 넘어간다
      await press('A'); await press('L'); await idle(); wrongDone = true; misses++;
      ok((await st()).phase === 'review' && (await st()).strikes === 1 && await cur() === '#btnAck', P('잘못 찍으면 되짚기 · 「알겠다」를 짚는다'));
      await reach('되짚기');
      await press('L'); await press('R'); await press('B'); ok((await st()).phase === 'review', P('되짚는 동안 L · R · B 는 아무 일도 없다'));
      await press('A'); await idle();
    } else if (!padDone) {
      ok(await go('#btnPass') > 0, P('合 도장 단추까지 간다')); await press('A'); await idle(); padDone = true;
      ok((await st()).served === served + 1, P('도장 단추를 짚고 A 를 눌러도 찍힌다'));
    } else {
      await press(g % 2 ? 'ZR' : 'R'); await idle();
      ok((await st()).served === served + 1 && (await st()).strikes === misses, P(`${g % 2 ? 'ZR' : 'R'} 로 合`));
    }
    pts++;
    if (await ovId() === 'end') break;
  }
  await page.waitForFunction(() => window.GEOMSU.G.ovId === 'end' && !window.GEOMSU.G.busy); await step(20);
  const res = await page.evaluate(() => GS.result(window.GEOMSU.G.S));
  ok(res.served === 12 && res.miss === 1 && res.fixed === fixes && wrongDone && padDone && wrapDone && fixes > 0, P(`하루를 컨트롤러만으로 봤다 (손님 ${res.served} · 잘못 ${res.miss} · 고쳐 적기 ${res.fixed})`));
  ok(await cur() === 'again', P('하루 마감: 한 번 더 단추를 짚는다'));
  await reach('하루 마감 창');
  console.log(`  ${kind}: 손님 ${pts}명 · 한 명에 평균 ${((presses - p0) / pts).toFixed(1)}번 누름 · 놀이 화면에서 가장 먼 단추까지 ${Math.max(...Object.values(R0.seen).map(p => p.length))}번`);
  await press('B'); ok(await ovId() === 'end', P('B 로는 하루 마감 창이 안 닫힌다'));
  await press('L'); await press('R'); await press('plus'); ok(await ovId() === 'end', P('하루 마감 창에서 L · R · + 는 아무 일도 없다'));
  ok(await go('home') >= 0, P('날 고르기 단추까지 간다')); await press('A');
  ok(await none() && !(await page.$eval('#scrTitle', e => e.hidden)) && /^day/.test(await cur()), P('A 로 처음 화면 · 날을 짚는다'));
  // A · B 바꾸기
  ok(await go('swap') >= 0, P('A · B 바꾸기 단추까지 간다')); await press('A');
  ok(await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('geomsu.v1')); return r.aBelow === true && !('padSwap' in r); }) && /지금은 아래쪽 단추가 A, 오른쪽이 B/.test(await page.$eval('#padNote', e => e.textContent)), P('A · B 를 뒤집으면 저장되고 안내가 바뀐다 · 예전 기록의 padSwap 은 남지 않는다'));
  await press('A'); ok(await page.evaluate(() => JSON.parse(localStorage.getItem('geomsu.v1')).aBelow === true), P('뒤집은 뒤에는 오른쪽 단추가 A 가 아니다'));
  await press('B'); ok(await page.evaluate(() => JSON.parse(localStorage.getItem('geomsu.v1')).aBelow === false) && /지금은 오른쪽 단추가 A, 아래쪽이 B/.test(await page.$eval('#padNote', e => e.textContent)), P('뒤집은 뒤에는 아래쪽 단추가 A: 다시 누르면 닌텐도 자리로 돌아온다'));
  // 뽑으면 표시가 사라진다
  await page.evaluate(() => { window.__pads = []; }); await step(20);
  ok(!(await page.$eval('body', e => e.classList.contains('padon'))) && (await page.$$('.padc')).length === 0, P('컨트롤러를 뽑으면 짚은 자리 표시가 사라진다'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch();
  await run(browser, 'desktop', 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)');
  await run(browser, 'phone', 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)');
  await run(browser, 'xbox', 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)');
  await browser.close();
  console.log(bad.length ? `pad 실패 ${bad.length}개 / 확인 ${n}개` : `pad ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
