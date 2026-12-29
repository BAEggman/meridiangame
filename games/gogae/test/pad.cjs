// 진단 스무고개 컨트롤러 검사: 가짜 컨트롤러로 하루를 끝까지 본다(연출 끔).   node test/pad.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const DIRS = ['', 'left', 'right', 'up', 'down'];

async function run(browser, kind, id) {
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; });
  // 어느 패드든 자리로 읽는다(닌텐도 자리). 엑스박스 이름의 패드로 도는 판은 예전 판이 남긴 기록으로 시작한다:
  // 패드 이름을 보고 뒤집어 읽던 때의 padSwap 은 버려지고, 오른쪽 단추가 그대로 A 여야 한다.
  const xbox = /xbox/i.test(id);
  if (xbox) await page.addInitScript(() => { if (!localStorage.getItem('gogae.v1')) localStorage.setItem('gogae.v1', JSON.stringify({ padSwap: true })); });
  await page.goto('file://' + PAGE + '?fast=1&lv=5&seed=29');
  const P = m => `[${kind}] ${m}`;
  // 단추 이름 → 표준 배열 번호(자리): 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y
  const BTN = Object.assign({ L: 4, R: 5, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15 }, { A: 1, B: 0, X: 3, Y: 2 });
  let presses = 0;
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const plug = name => page.evaluate(name => { window.__pads = [{ id: name, connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; }, name);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const raw = async i => { await hold(i, true); await step(20); await hold(i, false); await step(20); };
  const press = async k => { presses++; await raw(BTN[k]); };
  const cur = () => page.evaluate(() => PD.key);
  const st = () => page.evaluate(() => { const S = window.GOGAE.G.S; return S ? { phase: S.phase, c: S.cur && S.cur.c, n: GG.chapter(S).cases.length, beads: S.beads, coins: S.coins, rep: S.rep, pos: S.pos, q: S.queue.length } : null; });
  const ovId = () => page.evaluate(() => document.getElementById('ov').hidden ? '' : window.GOGAE.G.ovId);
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
  ok(await page.$eval('body', e => e.classList.contains('padon')) && await cur() === 'ch9' && await page.evaluate(() => window.GOGAE.G.S === null), P('처음 잡힐 때 눌려 있던 A 는 누른 것으로 안 친다 · 맨 앞의 六經 한 판을 짚는다'));
  await hold(BTN.A, false); await step(20);
  ok(/A<\/b> 묻기/.test(await page.$eval('#padNote', e => e.innerHTML)) && (await page.$$('.padc')).length === 1, P('안내가 바뀌고 짚은 자리가 하나 보인다'));
  ok(/지금은 오른쪽 단추가 A, 아래쪽이 B/.test(await page.$eval('#padNote', e => e.textContent)), P('어느 단추가 A 인지 알려 준다: 패드 이름과 상관없이 오른쪽'));
  // 처음 화면에서 옮기기
  await reach('처음 화면');
  await press('right'); ok(await cur() === 'bk9', P('오른쪽: 그 장의 의서 단추'));
  await press('left'); await press('down'); ok(await cur() === 'ch10', P('아래: 六經 한 판 바로 아래의 總臨床 한 판'));
  await press('down'); ok(await cur() === (kind === 'phone' ? 'ch0' : 'ch1'), P('아래: 總臨床 한 판 바로 아래의 장(책상 크기에서는 넓은 단추의 가운데 아래)'));
  const under = kind === 'phone' ? 'ch1' : 'ch4';      // 책상 크기에서는 장이 세 줄로 놓인다
  await press('down'); ok(await cur() === under, P('아래: 바로 아래 장'));
  await press('L'); await press('R'); ok(await cur() === under && await page.evaluate(() => window.GOGAE.G.S === null), P('처음 화면에서 L · R 은 아무 일도 없다'));
  await press('minus'); ok(await ovId() === 'how' && await cur() === 'close', P('− 로 놀이법 · 닫기 단추를 짚는다'));
  await reach('놀이법 창');
  const top0 = await page.$eval('#ovBody', e => e.scrollTop);
  await press('down'); await press('down'); ok(await ovId() === 'how' && (await page.$eval('#ovBody', e => e.scrollTop > 0 || e.scrollHeight <= e.clientHeight)) && top0 === 0, P('창 안에서 아래를 누르면 창은 그대로고 글이 굴러간다'));
  await press('B'); ok(await ovId() === '' && await cur() === under, P('B 로 창을 닫으면 짚던 장으로 돌아온다'));
  ok(await go('bk0') > 0, P('첫 장의 의서 단추까지 간다')); await press('A'); ok(await ovId() === 'book', P('A 로 의서를 편다')); await reach('의서 창'); await press('B');
  ok(await ovId() === '' && await cur() === 'bk0', P('B 로 의서를 덮으면 짚던 자리 그대로'));
  // 물리기 단추(B · 아래)로는 시작되지 않는다. 어느 패드든 오른쪽 단추가 A
  await go('ch0');
  await press('B'); ok(await page.evaluate(() => window.GOGAE.G.S === null), P(xbox ? '엑스박스 이름의 패드도 자리로 읽는다: 아래 단추는 A 가 아니다' : '아래 단추는 A 가 아니다'));
  await press('A');
  let s = await st();
  ok(s && s.phase === 'ask' && await cur() === 'c-hanyeol', P('A 로 하루를 시작 · 첫 칸을 짚는다'));
  if (!s) throw new Error(P('하루가 시작되지 않았다'));
  const R0 = await reach('차트 화면');
  // ---------- 차트에서 ----------
  await press('right'); ok(await cur() === 'c-han', P('오른쪽: 汗 칸'));
  await press('A'); ok((await st()).beads === 19 && await cur() === 'c-han' && (await page.$$('[data-b="han"].open')).length === 1, P('A 로 묻는다 · 짚은 자리는 그대로'));
  await press('A'); ok((await st()).beads === 19, P('물은 칸에서 A 를 또 눌러도 구슬은 그대로'));
  await press('left'); await press('left'); ok(await cur() === 'c-pyeon', P('칸 줄은 왼쪽 끝에서 오른쪽 끝으로 넘어간다'));
  await press('right'); const side = await cur();
  ok(kind === 'phone' ? side === 'c-hanyeol' : /^d\d+$/.test(side), P(kind === 'phone' ? '휴대폰: 오른쪽 끝에서 왼쪽 끝으로 넘어간다' : `책상: 차트 오른쪽 끝에서 더 가면 옆의 약장 서랍 (${side})`));
  if (kind !== 'phone') { await press('left'); ok(await cur() === 'c-pyeon', P('책상: 약장 왼쪽 끝에서 더 가면 옆의 차트 칸')); } else { await press('left'); }
  await press('down'); ok(await cur() === 'c-sin', P('아래: 같은 세로줄'));
  await press('down'); await press('down'); ok(await cur() === '#btnWhy', P('차트 맨 아래는 스승 단추'));
  await press('up'); ok(await cur() === 'c-etc', P('위로 돌아오면 있던 세로줄'));
  // L · R 로 차트와 약장 사이를 건너뛴다
  await press('R'); ok(await cur() === (kind === 'phone' ? 'd0' : side), P('R: 약장으로(가 본 적 있으면 그 서랍, 없으면 첫 서랍)'));
  await press('right'); const dr = await cur();
  await press('L'); ok(await cur() === 'c-etc', P('L: 차트의 있던 칸으로'));
  await press('R'); ok(await cur() === dr && /^d\d+$/.test(dr), P('R: 약장의 있던 서랍으로'));
  await press('L');
  // Y 스승 · + 의서 · − 놀이법
  await press('Y'); ok((await st()).beads === 17 && !(await page.$eval('#whyOut', e => e.textContent === '')), P('Y 로 스승께 여쭙는다'));
  await press('Y'); ok((await st()).beads === 17, P('Y 를 또 눌러도 구슬은 그대로'));
  await press('plus'); ok(await ovId() === 'book' && (await st()).beads === 17, P('+ 로 의서(첫날은 거저)'));
  await press('plus'); ok(await ovId() === '' && await cur() === 'c-etc', P('+ 를 다시 누르면 덮고 짚던 칸으로 돌아온다'));
  await press('minus'); ok(await ovId() === 'how', P('놀이 중에도 − 로 놀이법')); await press('B');
  ok(await go('#btnQuit') > 0, P('그만 단추까지 간다')); await press('A'); ok(await ovId() === 'quit', P('A 로 그만둘지 묻는 창')); await reach('그만 창'); await press('B'); ok(await ovId() === '' && (await st()).phase === 'ask', P('B 로 돌아온다'));
  // 서랍: X 로 제쳐 두기, A 로 열기
  s = await st(); const other = (s.c + 1) % s.n;
  ok(await go('d' + other) >= 0 && await cur() === 'd' + other, P('방향 단추로 서랍까지 간다'));
  await press('X'); ok(await page.$eval(`[data-d="${other}"]`, e => e.classList.contains('off')) && (await st()).phase === 'ask' && await cur() === 'd' + other, P('X 로 서랍을 제쳐 둔다 · 짚은 자리는 그대로'));
  await press('X'); ok(!(await page.$eval(`[data-d="${other}"]`, e => e.classList.contains('off'))), P('X 를 또 누르면 푼다'));
  await go('d' + s.c); await press('A'); await page.waitForFunction(() => !window.GOGAE.G.busy); await step(20);
  ok((await st()).phase === 'verdict' && (await st()).coins === 8 && await cur() === '#btnNext', P('A 로 서랍을 연다 · 판정 뒤에는 다음 환자 단추를 짚는다'));
  await reach('판정 화면');
  await press('L'); await press('R'); ok(await cur() === '#btnNext', P('판정 뒤 L 로 차트를 보다가 R 로 다음 환자 단추에 돌아온다'));
  await press('A'); ok((await st()).pos === 1 && (await st()).phase === 'ask' && await cur() === 'c-hanyeol', P('A 로 다음 환자 · 다시 첫 칸'));
  // 누른 채로 있으면 이어서 옮겨 간다
  await hold(BTN.right, true); await step(20); const k1 = await cur(); await step(200); const k2 = await cur(); await step(200); const k3 = await cur(); await step(180); const k4 = await cur(); await hold(BTN.right, false); await step(20);
  ok(k1 === 'c-han' && k2 === 'c-han' && k3 === 'c-dusin' && k4 === 'c-pyeon', P(`누르고 있으면 잠깐 뒤부터 이어서 옮긴다 (${k1} ${k2} ${k3} ${k4})`));
  // 스틱으로도 옮긴다
  await page.evaluate(() => { window.__pads[0].axes[1] = .9; }); await step(20); await page.evaluate(() => { window.__pads[0].axes[1] = 0; }); await step(20);
  ok(await cur() === 'c-sin', P('스틱 아래'));
  // ---------- 하루를 컨트롤러만으로 ----------
  const p0 = presses; let pts = 0;
  for (let g = 0; g < 14; g++) {
    s = await st(); if (!s || s.phase !== 'ask') break;
    if (s.beads > 0) { await go('c-maek'); await press('A'); }
    ok(await go('d' + s.c) >= 0, P('맞는 서랍까지 갈 수 있다')); await press('A'); await page.waitForFunction(() => !window.GOGAE.G.busy); await step(20);
    ok(await cur() === '#btnNext', P('판정 뒤 다음 단추')); await press('A'); pts++;
    if (await ovId() === 'end') break;
  }
  await page.waitForFunction(() => window.GOGAE.G.ovId === 'end' && !window.GOGAE.G.busy); await step(20);
  ok(await cur() === 'again', P('하루 마감: 한 번 더 단추를 짚는다'));
  await reach('하루 마감 창');
  console.log(`  ${kind}: 환자 ${pts}명 · 한 명에 평균 ${((presses - p0) / pts).toFixed(1)}번 누름 · 차트 화면에서 가장 먼 단추까지 ${Math.max(...Object.values(R0.seen).map(p => p.length))}번`);
  await press('B'); ok(await ovId() === 'end', P('B 로는 하루 마감 창이 안 닫힌다'));
  ok(await go('home') >= 0, P('장 고르기 단추까지 간다')); await press('A');
  ok(await page.evaluate(() => window.GOGAE.G.S === null) && !(await page.$eval('#scrTitle', e => e.hidden)) && /^ch/.test(await cur()), P('A 로 처음 화면 · 장을 짚는다'));
  // A · B 바꾸기
  ok(await go('swap') >= 0, P('A · B 바꾸기 단추까지 간다')); await press('A');
  ok(await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('gogae.v1')); return r.aBelow === true && !('padSwap' in r); }) && /지금은 아래쪽 단추가 A, 오른쪽이 B/.test(await page.$eval('#padNote', e => e.textContent)), P('A · B 를 뒤집으면 저장되고 안내가 바뀐다 · 예전 기록의 padSwap 은 남지 않는다'));
  await press('A'); ok(await page.evaluate(() => JSON.parse(localStorage.getItem('gogae.v1')).aBelow === true), P('뒤집은 뒤에는 오른쪽 단추가 A 가 아니다'));
  await press('B'); ok(await page.evaluate(() => JSON.parse(localStorage.getItem('gogae.v1')).aBelow === false) && /지금은 오른쪽 단추가 A, 아래쪽이 B/.test(await page.$eval('#padNote', e => e.textContent)), P('뒤집은 뒤에는 아래쪽 단추가 A: 다시 누르면 닌텐도 자리로 돌아온다'));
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
