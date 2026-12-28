// 약령시 화투 — 컨트롤러 검사.  node test/pad.cjs
// 진짜 컨트롤러를 꽂을 수 없으니 navigator.getGamepads 를 가짜로 바꿔 끼우고, 단추를 눌렀다 떼며 화면이 어떻게 되는지 본다.
// ?fast=1 에서는 게임이 컨트롤러를 스스로 읽지 않고 검사가 한 걸음씩(padStep) 부른다. 맨 끝의 한 대목만 제 속도(스스로 읽기)로 돈다.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => require('path').resolve(__dirname, p)).find(p => require('fs').existsSync(p));   // 미리 보기용(dist)이 있으면 그것, 없으면 사이트용
require('../src/core.js');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../data.json'), 'utf8'));
const FILE = 'file://' + PAGE;
const FRESH = { v: 1, money: 50, rounds: 0, wins: 0, loans: 0, taste: 0, sound: true, seen: true, seen2: true, seen3: true, seen4: true, it: {} };
const PRO = 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', XBOX = 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', DUAL = 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)';
// 표준 배열의 자리(닌텐도 글자로): 아래 B · 오른쪽 A · 왼쪽 Y · 위 X
const BTN = { B: 0, A: 1, Y: 2, X: 3, L: 4, R: 5, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15 };
let n = 0, T = 1000, taps = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) { fails.push(m); console.log('  ✗ ' + m); } };

async function open(browser, opt, seed, store, six, how) {
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  page.errs = [];
  page.on('console', m => { if (m.type() === 'error') page.errs.push(m.text()); });
  page.on('pageerror', e => page.errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(([seed, store, six, how]) => {
    window.__seed = seed; if (six !== null) window.__six = six;
    if (store && !localStorage.getItem('yakhwatu.v1')) localStorage.setItem('yakhwatu.v1', JSON.stringify(store));
    window.__buzz = [];
    window.__mkpad = (id, index) => ({ id, index: index || 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 18 }, () => ({ pressed: false, touched: false, value: 0 })),
      vibrationActuator: { playEffect: (type, o) => { window.__buzz.push([type, o.duration]); return Promise.resolve('complete'); } } });
    window.__pads = [null, null, null, null];
    if (how === 'none') Object.defineProperty(Navigator.prototype, 'getGamepads', { value: undefined, configurable: true });
    else if (how === 'throw') navigator.getGamepads = () => { throw new DOMException('막힘', 'SecurityError'); };
    else navigator.getGamepads = () => window.__pads;
  }, [seed, store || null, six === undefined ? null : six, how || '']);
  await page.goto(FILE + (how === 'real' ? '' : '?fast=1'));
  return page;
}
const plug = (page, id, slot) => page.evaluate(([id, slot]) => { window.__pads[slot] = window.__mkpad(id, slot); }, [id, slot || 0]);
const step = (page, ms) => page.evaluate(t => window.__yk.padStep(t), T += (ms || 20));
// 눌렀다 뗀다(한 번 읽을 동안 누르고 있다가 뗌)
async function tap(page, name, slot) {
  taps++;
  await page.evaluate(([i, slot, t]) => { const b = window.__pads[slot].buttons[i]; b.pressed = true; b.value = 1; window.__yk.padStep(t); b.pressed = false; b.value = 0; window.__yk.padStep(t + 20); }, [typeof name === 'number' ? name : BTN[name], slot || 0, T += 600]);
  T += 20;
}
const ring = page => page.evaluate(() => { const all = document.querySelectorAll('.padc'), e = all[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { n: all.length, zone: e.parentNode.id, c: e.dataset.c === undefined ? null : +e.dataset.c, act: e.dataset.act || '', id: e.id, taste: e.dataset.taste, mode: e.dataset.mode, room: e.dataset.room, text: e.textContent.trim().slice(0, 24), inView: r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1, key: window.__yk.PAD.key }; });
const st = page => page.evaluate(() => { const { G } = window.__yk, S = G.S; if (!S) return null; return { turn: S.turn, phase: S.phase, hand: S.hands[0].slice(), floor: S.floor.slice(), over: S.over, winner: S.winner, busy: G.busy, flip: S.flip, sel: G.sel, ov: !document.getElementById('ov').hidden, ovId: G.ovId, helps: G.helps, peek: G.peek, goes: S.goes.slice() }; });
const idle = page => page.waitForFunction(() => { const { G } = window.__yk, S = G.S; return !S || !document.getElementById('ov').hidden || (S.turn === 0 && !G.busy && !S.over && S.phase !== 'go'); }, null, { timeout: 5000 });
const best = page => page.evaluate(() => { const { G, YK } = window.__yk, S = G.S, from = S.phase === 'flip' ? [S.flip] : S.hands[0]; let alt = null; for (const c of from) for (const t of S.floor) { const w = YK.link(S, c, t); if (w && w.g) return { c, t }; if (w && !alt) alt = { c, t }; } return alt || { c: from[0], t: null }; });
const where = (page, sel) => page.evaluate(sel => {
  const c = document.querySelector('.padc'), t = document.querySelector(sel); if (!t) return { miss: true };
  const m = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; };
  const o = { same: c === t, c: c ? m(c) : null, t: m(t), wrap: 0 };
  // 같은 줄의 패라면 끝을 넘어가는 쪽이 더 가까운지도 본다
  if (c && c !== t && c.classList.contains('card') && c.parentNode === t.parentNode && Math.abs(o.c.y - o.t.y) < o.c.h * .5) {
    const row = Array.from(c.parentNode.children).filter(e => !e.disabled && Math.abs(m(e).y - o.t.y) < o.c.h * .5).sort((a, b) => m(a).x - m(b).x), i = row.indexOf(c), j = row.indexOf(t), d = Math.abs(i - j);
    if (row.length - d < d) o.wrap = j > i ? -1 : 1;
  }
  return o;
}, sel);
// 사람처럼 짚은 자리를 옮긴다: 줄이 다르면 먼저 위아래로, 같은 줄이면 좌우로. 몇 번 눌렀는지를 돌려준다(못 가면 -1)
async function goTo(page, sel, max) {
  let k = 0;
  for (; k < (max || 18); k++) {
    const w = await where(page, sel);
    if (w.miss) return -1;
    if (w.same) return k;
    if (!w.c) { await tap(page, 'left'); continue; }
    const dx = w.t.x - w.c.x, dy = w.t.y - w.c.y;
    if (Math.abs(dy) > Math.min(w.c.h, w.t.h) * .5) await tap(page, dy < 0 ? 'up' : 'down'); else await tap(page, (w.wrap || dx) < 0 ? 'left' : 'right');
  }
  return (await where(page, sel)).same ? k : -1;
}
// 컨트롤러만으로 한 수
const stat = { moves: 0, presses: 0, most: 0 };
async function padTurn(page) {
  let s = await st(page);
  if (s.ov || s.over) return s;
  const t0 = taps;
  if (s.phase === 'play') {
    const m = await best(page);
    ok(await goTo(page, `#hand .card[data-c="${m.c}"]`) >= 0, '짚은 자리가 손패 ' + m.c + ' 까지 감');
    await tap(page, 'A');
    s = await st(page); ok(s.sel === m.c, 'A 로 손패를 고름');
    if (m.t !== null) {
      const r = await ring(page); ok(r && r.zone === 'floor', '손패를 고르면 짚은 자리가 바닥으로 옮겨 감');
      ok(await goTo(page, `#floor .card[data-c="${m.t}"]`) >= 0, '짚은 자리가 바닥 패 ' + m.t + ' 까지 감');
      await tap(page, 'A');
    } else await tap(page, 'X');
    await idle(page); s = await st(page);
  }
  if (!s.ov && !s.over && s.phase === 'flip' && s.turn === 0) {
    const m = await best(page), r = await ring(page);
    ok(r && (r.zone === 'floor' || r.id === 'btnPut'), '뒤집은 패 차례에는 짚은 자리가 바닥(또는 「짝 없음」)에 있음');
    if (m.t !== null) { ok(await goTo(page, `#floor .card[data-c="${m.t}"]`) >= 0, '뒤집은 패의 짝 ' + m.t + ' 까지 감'); await tap(page, 'A'); } else await tap(page, 'X');
    await idle(page); s = await st(page);
  }
  stat.moves++; stat.presses += taps - t0; stat.most = Math.max(stat.most, taps - t0);
  return s;
}
async function padRound(page, wantGo) {
  let guard = 0, goSeen = 0, s;
  while (guard++ < 60) {
    s = await st(page);
    if (s.over && s.ov) break;
    if (s.ov) {                                   // 고 · 스톱 창
      ok(s.ovId === 'go', '판 도중에 뜨는 창은 고 · 스톱');
      goSeen++;
      ok(await ring(page) === null, '고 · 스톱 창: 미리 짚어 둔 단추가 없음');
      await tap(page, 'A'); ok((await st(page)).ov, '고 · 스톱 창: 고르기 전의 A 는 아무것도 정하지 않음');
      await tap(page, 'B'); ok((await st(page)).ov, '고 · 스톱 창: B 로 닫히지 않음');
      await tap(page, 'left'); let r = await ring(page); ok(r && r.act === 'go', '고 · 스톱 창: ◀ 는 고');
      await tap(page, 'right'); r = await ring(page); ok(r && r.act === 'stop', '고 · 스톱 창: ▶ 는 스톱');
      await tap(page, 'down'); r = await ring(page); ok(r && r.act === 'stop' && (await st(page)).ov, '고 · 스톱 창: ▼ 를 눌러도 짚은 자리가 그대로이고 아무것도 정해지지 않음');
      if (wantGo && goSeen <= wantGo) { await tap(page, 'left'); await tap(page, 'A'); const g = (await st(page)); ok(g.goes[0] >= 1, 'A 로 고를 부름'); }
      else await tap(page, 'A');
      await idle(page); continue;
    }
    await padTurn(page);
  }
  ok(guard < 60, '컨트롤러만으로 판이 끝까지 감');
  return { s: await st(page), goSeen };
}

(async () => {
  const browser = await chromium.launch();
  const desk = { viewport: { width: 1280, height: 800 } };
  let page, r, s;

  // 1. 컨트롤러가 없을 때: 아무것도 달라지지 않는다
  page = await open(browser, desk, 12345, FRESH, 1);
  await step(page);
  ok(!(await page.evaluate(() => document.body.classList.contains('padon'))), '컨트롤러가 없으면 컨트롤러 표시가 없음');
  ok(/연결한 뒤 아무 단추나/.test(await page.textContent('#padNote')), '처음 화면에 컨트롤러 안내 한 줄: ' + await page.textContent('#padNote'));
  ok(await page.isHidden('[data-act="swap"]') && await page.isVisible('[data-act="start"] kbd.keyonly') && await page.isHidden('[data-act="start"] kbd.padonly'), '컨트롤러가 없으면 글쇠 이름(Enter)이 보이고 A 는 안 보임');
  ok(await ring(page) === null, '짚은 자리 표시가 없음');

  // 2. 처음 잡힐 때 눌려 있던 단추는 누른 것으로 치지 않는다
  await plug(page, PRO);
  await page.evaluate(() => { const b = window.__pads[0].buttons[1]; b.pressed = true; b.value = 1; });
  await step(page);
  ok(await page.evaluate(() => document.body.classList.contains('padon')), '단추를 누르면 컨트롤러가 잡힘');
  ok(await page.isHidden('#ov') && (await st(page)) === null, '잡힐 때 눌려 있던 A 로는 판이 시작되지 않음');
  r = await ring(page); ok(r && r.act === 'start' && r.n === 1, '짚은 자리가 「한 판 치기」에 생김');
  ok(/Pro Controller/.test(await page.textContent('#padNote')) && /오른쪽<\/b> 단추가 A/.test(await page.innerHTML('#padNote')), '처음 화면에 컨트롤러 이름과 쓰는 법: ' + (await page.textContent('#padNote')).slice(0, 60));
  ok(!/STANDARD|Vendor/.test(await page.textContent('#padNote')), '컨트롤러 이름에서 군더더기를 뗌');
  ok(await page.isVisible('[data-act="swap"]') && await page.isVisible('[data-act="start"] kbd.padonly') && await page.isHidden('[data-act="start"] kbd.keyonly'), '컨트롤러가 잡히면 A 가 보이고 Enter 는 숨음');
  await page.evaluate(() => { const b = window.__pads[0].buttons[1]; b.pressed = false; b.value = 0; });
  await step(page);

  // 3. 처음 화면에서 옮겨 다니기
  await tap(page, 'down'); r = await ring(page); ok(r && r.mode === '2', '▼ 사람 고르기 줄로 감: ' + (r && r.text));
  await tap(page, 'right'); r = await ring(page); ok(r && r.mode === '4', '▶ 넷이');
  await tap(page, 'A'); ok(await page.evaluate(() => window.__yk.db().mode) === 4, 'A 로 넷이를 고름');
  r = await ring(page); ok(r && r.mode === '4' && r.n === 1, '고른 뒤에도 짚은 자리가 그대로(넷이)');
  await tap(page, 'left'); await tap(page, 'A'); ok(await page.evaluate(() => window.__yk.db().mode) === 2, '다시 둘이');
  await tap(page, 'down'); r = await ring(page); ok(r && r.taste !== undefined, '▼ 판 고르기 줄로 감: ' + (r && r.text));
  await tap(page, 'right'); r = await ring(page); ok(r && r.taste === '1', '▶ 덮은 판');
  await tap(page, 'A'); ok(await page.evaluate(() => window.__yk.db().taste) === 1, 'A 로 덮은 판을 고름');
  r = await ring(page); ok(r && r.taste === '1' && r.n === 1, '고른 뒤에도 짚은 자리가 그대로');
  await tap(page, 'left'); await tap(page, 'A'); ok(await page.evaluate(() => window.__yk.db().taste) === 0, '다시 이름표 판');
  await tap(page, 'down'); r = await ring(page); ok(r && r.room === '0', '▼ 자리 고르기 줄로 감(밑천으로는 난전만 짚임): ' + (r && r.text));
  await tap(page, 'right'); r = await ring(page); ok(r && r.room === '0', '닫힌 자리로는 안 넘어감');
  await tap(page, 'down'); r = await ring(page); ok(r && ['how', 'book', 'ledger', 'quiz', 'sound', 'buzz', 'swap'].includes(r.act), '▼ 아랫줄 단추로 감: ' + (r && r.text));
  ok(await goTo(page, '[data-act="how"]') >= 0, '놀이법 단추까지 감');
  await tap(page, 'A'); ok(await page.isVisible('#ov') && /놀이법/.test(await page.textContent('#ovBody h2')), 'A 로 놀이법을 엶');
  ok(/컨트롤러로도 칠 수 있어/.test(await page.textContent('#ovBody')), '놀이법에 컨트롤러 쓰는 법');
  r = await ring(page); ok(r && r.act === 'close', '창이 뜨면 짚은 자리가 「알았어」');
  await tap(page, 'B'); ok(await page.isHidden('#ov'), 'B 로 창을 닫음');
  r = await ring(page); ok(r && r.act === 'start', '창을 닫으면 짚은 자리가 처음 화면으로 돌아옴');
  await tap(page, 'minus'); ok(await page.isVisible('#ov') && /놀이법/.test(await page.textContent('#ovBody h2')), '− 로 놀이법');
  await tap(page, 'A'); ok(await page.isHidden('#ov'), 'A(알았어)로 닫음');

  // 4. 족보 표: 쪽 넘기기 · 글 넘기기
  await tap(page, 'plus'); ok(await page.isVisible('#ov') && /족보 표/.test(await page.textContent('#ovBody h2')), '+ 로 족보 표');
  const tabOn = () => page.evaluate(() => Array.from(document.querySelectorAll('#ovBody [data-book]')).findIndex(b => b.classList.contains('on')));
  ok(await tabOn() === 0, '첫 쪽은 띠');
  await tap(page, 'R'); ok(await tabOn() === 1, 'R 로 光 쪽');
  await tap(page, 'right'); ok(await tabOn() === 2, '▶ 로 짝 쪽');
  await tap(page, 'right'); ok(await tabOn() === 0, '끝에서 ▶ 는 첫 쪽');
  await tap(page, 'L'); ok(await tabOn() === 2, 'L 로 앞쪽(끝 쪽)');
  await tap(page, 'left'); ok(await tabOn() === 1, '◀ 로 앞쪽');
  r = await ring(page); ok(r && r.act === 'close', '쪽을 넘겨도 짚은 자리는 「닫기」');
  const top = () => page.evaluate(() => document.getElementById('ovBody').scrollTop);
  await tap(page, 'down'); const y1 = await top(); ok(y1 > 30, '▼ 로 글이 내려감: ' + y1);
  await page.evaluate(() => { const b = window.__pads[0].buttons[13]; b.pressed = true; b.value = 1; });
  for (let i = 0; i < 10; i++) await step(page, 30);
  const y2 = await top(); ok(y2 > y1 + 150, '▼ 를 누르고 있으면 계속 내려감: ' + y2);
  await page.evaluate(() => { const b = window.__pads[0].buttons[13]; b.pressed = false; b.value = 0; }); await step(page);
  await tap(page, 'up'); ok(await top() < y2, '▲ 로 올라감');
  await page.evaluate(() => { window.__pads[0].axes[3] = 1; }); for (let i = 0; i < 5; i++) await step(page, 30);
  ok(await top() > y2 - 40, '오른쪽 스틱으로도 글이 넘어감'); await page.evaluate(() => { window.__pads[0].axes[3] = 0; }); await step(page);
  await tap(page, 'plus'); ok(await page.isHidden('#ov'), '+ 를 다시 누르면 족보 표가 닫힘');

  // 5. 판 시작 → 손패 고르기 → 물리기 → 바닥 짚기
  ok(await goTo(page, '[data-act="start"]') >= 0, '「한 판 치기」까지 감');
  await tap(page, 'A'); await idle(page);
  s = await st(page); ok(s && s.hand.length === 10 && s.turn === 0, 'A 로 판이 시작됨');
  r = await ring(page); ok(r && r.zone === 'hand' && r.c === s.hand[0] && r.inView, '짚은 자리가 손패 첫 장');
  ok(await page.isVisible('#btnHelp kbd.padonly') && await page.isVisible('#btnJok kbd.padonly'), '단추에 컨트롤러 단추 이름이 보임');
  await tap(page, 'right'); await tap(page, 'right'); await tap(page, 'right'); r = await ring(page); ok(r.c === s.hand[3], '▶ 세 번 = 넷째 손패');
  await tap(page, 'left'); r = await ring(page); ok(r.c === s.hand[2], '◀ = 셋째 손패');
  for (let i = 0; i < 7; i++) await tap(page, 'right'); r = await ring(page); ok(r.c === s.hand[9], '▶ 로 마지막 손패까지');
  await tap(page, 'right'); r = await ring(page); ok(r.c === s.hand[0], '마지막 손패에서 ▶ 는 첫 손패로 넘어감');
  await tap(page, 'left'); r = await ring(page); ok(r.c === s.hand[9], '첫 손패에서 ◀ 는 마지막 손패로 넘어감');
  await tap(page, 'right'); await tap(page, 'right'); await tap(page, 'right');
  await tap(page, 'A'); s = await st(page); ok(s.sel === s.hand[2], 'A 로 셋째 손패를 고름');
  r = await ring(page); ok(r && r.zone === 'floor' && r.inView, '고르자마자 짚은 자리가 바닥 패로 감');
  await tap(page, 'B'); s = await st(page); ok(s.sel === null, 'B 로 고른 손패를 물림');
  r = await ring(page); ok(r && r.zone === 'hand' && r.c === s.hand[2], '물리면 짚은 자리가 그 손패로 돌아옴');
  await tap(page, 'X'); s = await st(page); ok(s.sel === null && s.hand.length === 10, '손패를 고르기 전의 X 는 아무 일도 안 함');
  // 손패에서 ▲ 는 가까운 단추 줄로(바닥 패는 아직 못 짚음)
  await tap(page, 'up'); r = await ring(page); ok(r && r.zone !== 'floor', '손패를 고르기 전에는 바닥 패를 짚을 수 없음: ' + (r && (r.id || r.act)));
  await tap(page, 'down'); r = await ring(page); ok(r && r.zone === 'hand' && r.c === s.hand[2], '▼ 로 있던 손패로 돌아옴');

  // 6. Y 이름표 보기 · + 이번 판 족보 · − 놀이법
  await tap(page, 'Y'); s = await st(page); ok(s.helps === 2 && s.peek, 'Y 로 이름표 잠깐 보기');
  await tap(page, 'plus'); ok(await page.isVisible('#ov') && /이번 판 족보/.test(await page.textContent('#ovBody h2')), '+ 로 이번 판 족보');
  await tap(page, 'plus'); ok(await page.isHidden('#ov'), '+ 로 닫음');
  r = await ring(page); ok(r && r.zone === 'hand', '창을 닫으면 짚은 자리가 손패로');
  await tap(page, 'minus'); ok(/놀이법/.test(await page.textContent('#ovBody h2')), '판 도중 − 로 놀이법'); await tap(page, 'B');
  ok(await page.isHidden('#ov') && (await st(page)).hand.length === 10, '창을 여닫아도 판은 그대로');

  // 7. 한 수: 손패 → 바닥 패(A) / 짝 없음(X) → 뒤집은 패
  const b4 = await st(page);
  await padTurn(page);
  s = await st(page); ok(s.hand.length === 9 || s.ov, '컨트롤러로 한 수를 둠');
  ok(await page.evaluate(() => window.__buzz.length) >= 0, '떨림 기록을 읽음');

  // 8. 판을 끝까지(고도 한 번 불러 봄) → 끝 화면 → 다음 판
  let res = await padRound(page, 1), goSeen = res.goSeen;
  ok(res.s.over && res.s.ov && res.s.ovId === 'end', '끝 화면이 뜸');
  r = await ring(page); ok(r && r.act === 'start' && /다음 판/.test(r.text), '끝 화면: 짚은 자리가 「다음 판」');
  const e0 = await top(); await tap(page, 'down'); await tap(page, 'down'); ok(await top() > e0, '끝 화면: ▼ 로 복기를 넘겨 봄');
  await tap(page, 'left'); r = await ring(page); ok(r && r.act === 'title', '끝 화면: ◀ 「처음으로」'); await tap(page, 'right');
  await tap(page, 'A'); await idle(page);
  s = await st(page); ok(s && !s.over && s.hand.length === 10 && !s.ov, '끝 화면에서 A 로 다음 판');
  r = await ring(page); ok(r && r.zone === 'hand' && r.c === s.hand[0], '새 판: 짚은 자리가 손패 첫 장');
  for (let i = 0; i < 3; i++) { res = await padRound(page, 0); goSeen += res.goSeen; await tap(page, 'A'); await idle(page); }
  ok(goSeen >= 1, '네 판 가운데 고 · 스톱 창이 한 번은 뜸: ' + goSeen);
  ok(await page.evaluate(() => window.__buzz.length) > 5, '패를 먹으면 컨트롤러가 떪: ' + await page.evaluate(() => window.__buzz.length));
  // 진동은 소리와 따로 켜고 끈다: 소리를 꺼도 떨고, 진동을 끄면 안 떤다
  await page.evaluate(() => { window.__yk.db().sound = false; window.__buzz.length = 0; });
  await padTurn(page); await padTurn(page);
  ok(await page.evaluate(() => window.__buzz.length) > 0, '소리를 꺼도 떪');
  // 이미 걸어 둔 떨림이 지나가기를 기다린다: 가장 긴 떨림(총통 1.05초)보다 길게.
  //   0.7초만 기다리던 때에는 바로 앞 수가 긴 떨림(뻑 먹기 · 폭탄 · 패 돌리기 0.85 ~ 1.05초)이면 그 끝이 걸려 가끔 실패했다(2026-12-27).
  //   게임의 「진동 끔」 단추는 울리던 것도 멈춘다(GR.stop). 여기서는 단추가 아니라 값을 바로 바꾸므로 기다려야 한다
  const longest = await page.evaluate(() => Math.max(...Object.values(window.__yk.FEEL).map(sc => Math.max(...sc.map(x => (x.t || 0) + (x.d || x.ms || 0))))));
  await page.evaluate(() => { window.__yk.db().buzz = false; }); await page.waitForTimeout(longest + 300);
  await page.evaluate(() => { window.__buzz.length = 0; });
  await padTurn(page); await padTurn(page); await page.waitForTimeout(700);
  ok(await page.evaluate(() => window.__buzz.length) === 0, '진동을 끄면 떨지 않음');
  await page.evaluate(() => { window.__yk.db().buzz = true; });
  // 9. 「그만」까지 가서 처음 화면으로
  s = await st(page);
  if (!s.ov) {
    ok(await goTo(page, '[data-act="quit"]') >= 0, '「그만」 단추까지 감'); await tap(page, 'A');
    ok(await page.isVisible('#scrTitle') && (await st(page)) === null, 'A 로 판을 그만둠');
    r = await ring(page); ok(r && r.act === 'start', '처음 화면: 짚은 자리가 「한 판 치기」');
  }
  ok(page.errs.length === 0, '오류 없음(책상 크기): ' + page.errs.join(' | '));
  await page.context().close();

  // 10. 스틱 · 누르고 있기
  page = await open(browser, desk, 777, FRESH, 2);
  await plug(page, PRO); await step(page); await tap(page, 'A'); await idle(page);
  s = await st(page); r = await ring(page); ok(r && r.c === s.hand[0], '스틱 검사: 손패 첫 장에서 시작');
  const ax = (x, y) => page.evaluate(([x, y]) => { window.__pads[0].axes[0] = x; window.__pads[0].axes[1] = y; }, [x, y]);
  await ax(.3, .2); await step(page, 50); r = await ring(page); ok(r.c === s.hand[0], '스틱을 조금만 기울이면 안 움직임');
  await ax(.9, .1); await step(page, 50); r = await ring(page); ok(r.c === s.hand[1], '스틱을 오른쪽으로 기울이면 한 칸');
  await step(page, 100); await step(page, 100); r = await ring(page); ok(r.c === s.hand[1], '기울인 채 0.2초: 아직 그대로');
  await step(page, 200); r = await ring(page); ok(r.c === s.hand[2], '0.4초쯤 지나면 한 칸 더');
  await step(page, 180); r = await ring(page); ok(r.c === s.hand[3], '그 뒤로는 0.17초마다 한 칸');
  await step(page, 100); r = await ring(page); ok(r.c === s.hand[3], '0.1초 만에는 안 움직임');
  await ax(0, 0); await step(page, 50); await step(page, 500); r = await ring(page); ok(r.c === s.hand[3], '스틱을 놓으면 멈춤');
  await ax(-.9, 0); await step(page, 50); r = await ring(page); ok(r.c === s.hand[2], '왼쪽으로 기울이면 한 칸 왼쪽'); await ax(0, 0); await step(page, 50);
  // 위아래로 다녀와도 같은 세로줄로 돌아온다
  await tap(page, 'A'); await tap(page, 'down'); r = await ring(page); ok(r && r.zone === 'hand', '바닥에서 ▼ 는 손패로');
  await tap(page, 'B');
  ok(page.errs.length === 0, '오류 없음(스틱): ' + page.errs.join(' | '));
  await page.context().close();

  // 11. A · B 바꾸기 · 엑스박스 이름의 패드 · 두 대. 어느 패드든 자리로 읽는다(닌텐도 자리)
  //     예전 판이 남긴 padSwap(패드 이름을 보고 뒤집어 읽던 때의 값)으로 시작한다: 그 값은 버려져야 한다
  page = await open(browser, desk, 555, { ...FRESH, padSwap: true }, 3);
  await plug(page, PRO); await step(page);
  ok(await page.evaluate(() => window.__yk.db().aBelow === false && !('padSwap' in window.__yk.db())) && /오른쪽<\/b> 단추가 A/.test(await page.innerHTML('#padNote')), '예전 기록의 padSwap 은 버려지고 오른쪽 단추가 A');
  ok(await goTo(page, '[data-act="swap"]') >= 0, '「A · B 바꾸기」까지 감'); await tap(page, 'A');
  ok(await page.evaluate(() => window.__yk.db().aBelow) === true, 'A 로 「A · B 바꾸기」를 누름');
  await step(page); ok(/아래쪽<\/b> 단추가 A/.test(await page.innerHTML('#padNote')), '바꾼 뒤 안내가 달라짐');
  ok(await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('yakhwatu.v1')); return r.aBelow === true && !('padSwap' in r); }), '바꾼 것이 저장됨 · 예전 값은 남지 않음');
  await tap(page, 1); ok(await page.evaluate(() => window.__yk.db().aBelow) === true, '바꾼 뒤: 오른쪽 단추는 더는 정하기가 아님');
  await tap(page, 0); ok(await page.evaluate(() => window.__yk.db().aBelow) === false, '바꾼 뒤: 아래쪽 단추가 정하기(다시 눌러 되돌림)');
  await step(page); ok(/오른쪽<\/b> 단추가 A/.test(await page.innerHTML('#padNote')), '되돌리면 안내도 돌아옴');
  await page.evaluate(() => { window.__pads[0] = null; }); await step(page);
  ok(!(await page.evaluate(() => document.body.classList.contains('padon'))) && await ring(page) === null, '컨트롤러가 끊기면 표시가 사라짐');
  ok(/연결한 뒤 아무 단추나/.test(await page.textContent('#padNote')), '끊기면 안내도 처음으로');
  await plug(page, XBOX); await step(page);
  ok(/Xbox Wireless Controller/.test(await page.textContent('#padNote')) && /오른쪽<\/b> 단추가 A/.test(await page.innerHTML('#padNote')) && await page.evaluate(() => window.__yk.PAD.flip) === false, '엑스박스 이름의 패드도 자리로 읽는다: 오른쪽이 A');
  r = await ring(page); ok(r && r.act === 'start', '다시 잡히면 짚은 자리가 생김');
  await tap(page, 0); ok((await st(page)) === null, '엑스박스 이름의 패드: 아래쪽(B)으로는 시작되지 않음');
  await tap(page, 1); await idle(page); s = await st(page); ok(s && s.hand.length === 10, '엑스박스 이름의 패드: 오른쪽(A)으로 시작');
  await tap(page, 1); s = await st(page); ok(s.sel === s.hand[0], '엑스박스 이름의 패드: A 로 손패를 고름');
  await tap(page, 2); s = await st(page); ok(s.sel === s.hand[0], '엑스박스 이름의 패드: 왼쪽(Y)은 짝 없음이 아님(이름표 보기)'); ok(s.helps === 2, '엑스박스 이름의 패드: Y = 이름표 보기');
  await tap(page, 3); await idle(page); s = await st(page); ok(s.hand.length === 9, '엑스박스 이름의 패드: 위쪽(X) = 짝 없음 · 내려놓기');
  // 플레이스테이션 꼴로 잡히는 패드(스위치 2 조이콘을 이어 주는 도우미 앱이 이렇게 보임)도 오른쪽이 정하기
  await page.evaluate(() => { window.__pads[0] = null; }); await step(page); await plug(page, DUAL, 1); await step(page);
  ok(/DualSense/.test(await page.evaluate(() => window.__yk.PAD.name)) && await page.evaluate(() => window.__yk.PAD.flip) === false, '듀얼센스 꼴 패드: 오른쪽이 A');
  // 두 대가 함께 있으면 어느 쪽으로 눌러도 된다
  await plug(page, PRO, 0); await step(page);
  await idle(page); s = await st(page);
  if (s && !s.ov && s.turn === 0 && s.phase === 'flip') { await tap(page, 3, 0); await idle(page); }
  s = await st(page);
  if (s && !s.ov && s.turn === 0 && s.phase === 'play') { await tap(page, 1, 1); ok((await st(page)).sel !== null, '둘째 패드의 A 로도 고름'); await tap(page, 0, 0); ok((await st(page)).sel === null, '첫째 패드의 B 로 물림'); }
  ok(page.errs.length === 0, '오류 없음(바꾸기 · 여러 패드): ' + page.errs.join(' | '));
  await page.context().close();

  // 12. 컨트롤러를 못 읽는 곳에서도 게임은 그대로 된다
  for (const how of ['throw', 'none']) {
    page = await open(browser, desk, 31, FRESH, 0, how);
    if (how === 'throw') await step(page);
    ok(/읽을 수 없어/.test(await page.textContent('#padNote')), `컨트롤러를 못 읽는 곳(${how}): 안내가 뜸`);
    await page.click('[data-act="start"]'); await idle(page);
    s = await st(page); ok(s && s.hand.length === 10, `컨트롤러를 못 읽는 곳(${how}): 마우스로는 그대로 됨`);
    ok(page.errs.length === 0, `오류 없음(${how}): ` + page.errs.join(' | '));
    await page.context().close();
  }

  // 12-2. 처음 온 사람 · 족보가 늘어난 뒤 처음 온 사람: 놀이법이 먼저 뜨고, 거기서 A 를 누르면 판이 시작된다
  for (const [name, store, head] of [['처음', null, /놀이법/], ['족보가 늘어난 뒤 처음', { ...FRESH, seen2: false }, /족보가 늘었어/]]) {
    page = await open(browser, desk, 99, store, 0);
    await plug(page, PRO); await step(page);
    await tap(page, 'A');
    ok(await page.isVisible('#ov') && head.test(await page.textContent('#ovBody h2')), `${name}: A 를 누르면 놀이법이 먼저 뜸`);
    r = await ring(page); ok(r && r.act === 'start' && r.zone === '' && /알았어/.test(r.text), `${name}: 짚은 자리가 「알았어」`);
    await tap(page, 'A'); await idle(page);
    s = await st(page); ok(s && s.hand.length === 10 && !s.ov, `${name}: 「알았어」에서 A 를 누르면 판이 시작됨`);
    ok(page.errs.length === 0, `오류 없음(${name}): ` + page.errs.join(' | '));
    await page.context().close();
  }

  // 13. 휴대폰 크기(손패 두 줄 · 바닥 다섯 칸)에서도 끝까지
  page = await open(browser, { ...devices['iPhone 14'] }, 4242, FRESH, 1);
  await plug(page, PRO); await step(page); await tap(page, 'A'); await idle(page);
  s = await st(page); r = await ring(page); ok(r && r.zone === 'hand' && r.inView, '휴대폰 크기: 짚은 자리가 손패에 보임');
  await tap(page, 'down'); r = await ring(page); ok(r && r.zone === 'hand' && r.c === s.hand[5], '휴대폰 크기: ▼ 는 손패 둘째 줄');
  await tap(page, 'up'); r = await ring(page); ok(r && r.c === s.hand[0], '휴대폰 크기: ▲ 로 첫 줄');
  const p0 = { moves: stat.moves, presses: stat.presses };
  res = await padRound(page, 0);
  ok(res.s.over && res.s.ovId === 'end', '휴대폰 크기: 컨트롤러만으로 판이 끝남');
  ok(await page.evaluate(() => { const b = document.querySelector('#ovBody .next').getBoundingClientRect(); return b.bottom <= innerHeight + 1; }), '휴대폰 크기: 끝 화면의 단추 줄이 보임');
  ok(page.errs.length === 0, '오류 없음(휴대폰 크기): ' + page.errs.join(' | '));
  const phone = { moves: stat.moves - p0.moves, presses: stat.presses - p0.presses };
  await page.context().close();

  // 14. 제 속도: 게임이 스스로 컨트롤러를 읽는다(검사가 한 걸음씩 부르지 않음)
  page = await open(browser, desk, 2024, { ...FRESH, quiz: false }, 1, 'real');      // 판 시작 문답은 끄고(문답은 맨 끝 대목에서 따로 본다)
  const hold = async (i, ms) => { await page.evaluate(i => { const b = window.__pads[0].buttons[i]; b.pressed = true; b.value = 1; }, i); await page.waitForTimeout(ms); await page.evaluate(i => { const b = window.__pads[0].buttons[i]; b.pressed = false; b.value = 0; }, i); await page.waitForTimeout(80); };
  await page.waitForTimeout(150);
  // 꽂기와 누름을 한꺼번에: 진짜 브라우저는 누른 순간에야 컨트롤러를 알려 준다(따로 하면 그 사이에 한 프레임이 끼어 결과가 오락가락했다)
  await page.evaluate(id => { const p = window.__mkpad(id, 0); p.buttons[1].pressed = true; p.buttons[1].value = 1; window.__pads[0] = p; }, PRO); await hold(1, 120);
  ok(await page.evaluate(() => document.body.classList.contains('padon')) && (await st(page)) === null, '제 속도: 단추를 누르면 잡히고, 그 누름으로는 시작되지 않음');
  await hold(1, 80); await page.waitForFunction(() => window.__yk.G.S && !window.__yk.G.busy, null, { timeout: 5000 });
  s = await st(page); ok(s && s.hand.length === 10, '제 속도: A 로 판이 시작됨');
  await hold(15, 60); r = await ring(page); ok(r && r.c === s.hand[1], '제 속도: ▶ 한 번 = 한 칸');
  await hold(15, 1000); r = await ring(page); const at = s.hand.indexOf(r.c); ok(at >= 4 && at <= 7, '제 속도: ▶ 를 1초 누르고 있으면 서너 칸 더 감: ' + at);
  await hold(1, 80); s = await st(page); ok(s.sel === r.c, '제 속도: A 로 손패를 고름');
  r = await ring(page); ok(r && r.zone === 'floor', '제 속도: 짚은 자리가 바닥으로');
  await hold(3, 80); await page.waitForFunction(() => { const { G } = window.__yk; return G.S.turn === 0 && !G.busy; }, null, { timeout: 15000 });
  s = await st(page); ok(s.hand.length === 9, '제 속도: X 로 내려놓음 → 너구리 차례가 지나고 다시 내 차례');
  ok(page.errs.length === 0, '오류 없음(제 속도): ' + page.errs.join(' | '));
  await page.context().close();

  // 15. 넷이 치는 판: 컨트롤러만으로 끝까지 · 끝 화면에서 새로 열린 자리로 옮기기
  page = await open(browser, desk, 4242, Object.assign({}, FRESH, { mode: 4, money: 290 }), 1);
  await plug(page, PRO); await step(page);
  r = await ring(page); ok(r && r.act === 'start', '넷이: 처음 화면의 짚은 자리가 「한 판 치기」');
  ok(await goTo(page, '[data-room="0"]') >= 0 && await goTo(page, '[data-room="1"]', 6) === -1 && await page.isDisabled('[data-room="1"]'), '넷이: 290냥으로는 약전 골목이 안 짚임');
  ok(await goTo(page, '[data-act="start"]') >= 0, '다시 「한 판 치기」로'); await tap(page, 'A'); await idle(page);
  s = await st(page); ok(s && s.hand.length === 5 && s.floor.length === 8, '넷이: A 로 판이 시작됨(손패 5 · 바닥 8)');
  ok(await page.locator('#opps .side.op:not([hidden])').count() === 3, '넷이: 거간 칸 셋');
  r = await ring(page); ok(r && r.zone === 'hand' && r.c === s.hand[0], '넷이: 짚은 자리가 손패 첫 장');
  const m0 = await page.evaluate(() => window.__yk.db().money);
  res = await padRound(page, 0);
  ok(res.s.over && res.s.ov && res.s.ovId === 'end', '넷이: 컨트롤러만으로 끝 창까지');
  const m1 = await page.evaluate(() => window.__yk.db().money), upBtn = await page.locator('#ovBody [data-act="up"]').count();
  ok(res.s.winner !== 0 || m1 > m0, '넷이: 내가 나면 엽전이 늚 ' + m0 + ' → ' + m1);
  ok(upBtn === (m1 >= 300 ? 1 : 0), '넷이: 300냥을 넘겼으면 「약전 골목으로 옮기기」가 보임: ' + m1 + '냥');
  if (upBtn) {
    ok(await goTo(page, '#ovBody [data-act="up"]') >= 0, '넷이: 옮기기 단추까지 감'); await tap(page, 'A'); await idle(page);
    s = await page.evaluate(() => { const { G, db } = window.__yk; return { room: G.S.room, unit: G.S.unit, pick: db().room, n: G.S.n, hand: G.S.hands[0].length }; });
    ok(s.room === 1 && s.unit === 5 && s.pick === 1 && s.n === 4 && s.hand === 5, '넷이: A 로 약전 골목(점당 5냥)에서 새 판');
  }
  ok(page.errs.length === 0, '오류 없음(넷이): ' + page.errs.join(' | '));
  await page.context().close();

  // 판 시작 문답(2026-12-27): 미리 짚어 두지 않고(잘못 눌러 답하지 않게), 방향 단추로 책 · 보기를 짚고 A 로 고른다
  page = await open(browser, desk, 8181, FRESH, 0);
  await plug(page, 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'); await step(page);
  // 「진동 끔」 단추: 울리던 긴 떨림(총통 1.05초)도 그 자리에서 멈춘다
  await page.evaluate(() => { window.__buzz.length = 0; GR.play(window.__yk.FEEL.chong, { at: 0, seed: 1 }); }); await page.waitForTimeout(150);
  const rang = await page.evaluate(() => window.__buzz.length);
  await page.click('#btnBuzz'); await page.waitForTimeout(60); await page.evaluate(() => { window.__buzz.length = 0; }); await page.waitForTimeout(1100);
  ok(rang > 0 && await page.evaluate(() => window.__yk.db().buzz === false && window.__buzz.length === 0) && await page.textContent('#btnBuzz') === '진동 끔', '「진동 끔」 단추를 누르면 울리던 떨림도 바로 멈춤(울리던 것 ' + rang + '번)');
  await page.click('#btnBuzz'); ok(await page.evaluate(() => window.__yk.db().buzz === true), '다시 누르면 켜짐');
  await page.evaluate(() => { window.__quiz = 1; });
  ok(await goTo(page, '[data-act="start"]') >= 0, '문답: 시작 단추를 짚음'); await tap(page, 'A');
  let qz = await page.evaluate(() => ({ id: window.__yk.G.ovId, ring: document.querySelectorAll('#ovBody .padc').length, n: document.querySelectorAll('[data-quiz^="a"]').length }));
  ok(qz.id === 'quiz' && qz.n === 2 && qz.ring === 0, '문답: 창이 뜨고, 답은 미리 짚여 있지 않음 ' + JSON.stringify(qz));
  await tap(page, 'A');
  ok(await page.evaluate(() => document.querySelectorAll('[data-quiz^="b"]').length === 0 && window.__yk.G.ovId === 'quiz'), '문답: 짚지 않고 A 를 눌러서는 답이 정해지지 않음');
  const qring = () => page.evaluate(() => { const all = document.querySelectorAll('#ovBody .padc'), e = all[0], ob = document.getElementById('ovBody').getBoundingClientRect(), r = e && e.getBoundingClientRect(); return e ? (all.length > 1 ? 'many ' : '') + e.dataset.quiz + (r.top >= ob.top - 1 && r.bottom <= ob.bottom + 1 ? '' : ' (가려짐)') : ''; });
  const qhint = () => page.evaluate(() => [...document.querySelectorAll('#ovBody [data-quiz]:not([disabled])')].map(e => e.dataset.quiz + ':' + [...e.querySelectorAll('kbd.padonly')].map(k => k.textContent).join('')).join(' '));
  await tap(page, 'down'); ok(await qring() === 'a0', '문답: 짚은 데가 없을 때 ▼ 를 눌러도 첫 책이 짚임: ' + await qring());
  ok(await goTo(page, '[data-quiz="a1"]') >= 0, '문답: 방향 단추로 둘째 책을 짚음'); await tap(page, 'A');
  qz = await page.evaluate(() => ({ b: document.querySelectorAll('[data-quiz^="b"]').length, dis: [...document.querySelectorAll('[data-quiz^="a"]')].every(e => e.disabled), ring: document.querySelectorAll('#ovBody .padc').length }));
  ok(qz.b === 4 && qz.dis && qz.ring === 0, '문답: A 로 책을 고르면 미션이 나오고, 보기는 미리 짚여 있지 않음 ' + JSON.stringify(qz));
  ok(await qhint() === 'b0:◀ b1: b2:▶ b-1:B', '문답: 미션의 단추 표시는 맨 왼쪽 ◀ · 맨 오른쪽 ▶ · 건너뛰기 B: ' + await qhint());
  // 2026-12-28 사용자: 「책 고르기는 잘 선택이 되는데 그 밑에 나오는 문답형 질문은 선택이 안되거나 되거나 해」 — ▼ 는 창만 굴렸고 ▶ 는 「건너뛰기」로 튀었다
  await tap(page, 'down'); ok(await qring() === 'b0', '문답: 미션이 아래에 나온 뒤 ▼ 를 누르면 첫 보기가 짚임: ' + await qring());
  await tap(page, 'down'); ok(await qring() === 'b-1', '문답: ▼ 를 한 번 더 누르면 아랫줄의 건너뛰기: ' + await qring());
  await tap(page, 'down'); ok(await qring() === 'b-1', '문답: 맨 아랫줄에서 ▼ 는 그대로: ' + await qring());
  await tap(page, 'up'); ok(await qring() === 'b0', '문답: ▲ 로 보기 줄에 돌아옴(처음 있던 세로줄): ' + await qring());
  await tap(page, 'right'); await tap(page, 'down'); await tap(page, 'up'); ok(await qring() === 'b1', '문답: 가운데 보기에서 ▼ ▲ 를 하면 가운데로 돌아옴: ' + await qring());
  await tap(page, 'up'); ok(await qring() === 'b1' && await page.evaluate(() => document.querySelectorAll('[data-quiz^="b"]:not([disabled])').length === 4), '문답: 맨 윗줄에서 ▲ 는 그대로이고 답이 정해지지 않음: ' + await qring());
  ok(await goTo(page, '[data-quiz="b2"]') >= 0, '문답: 셋째 보기를 짚음');
  await tap(page, 'right'); r = await ring(page); ok(await page.evaluate(() => { const e = document.querySelector('#ovBody .padc'); return !!e && e.dataset.quiz === 'b-1'; }), '문답: 줄 끝에서 ▶ 를 한 번 더 누르면 아랫줄의 건너뛰기로 넘어감');
  await tap(page, 'left'); ok(await page.evaluate(() => { const e = document.querySelector('#ovBody .padc'); return !!e && e.dataset.quiz === 'b2'; }), '문답: ◀ 로 윗줄 끝 보기에 돌아옴'); await tap(page, 'right'); await tap(page, 'A');
  await page.waitForFunction(() => document.getElementById('ov').hidden && !!window.__yk.G.S && !window.__yk.G.S.over, null, { timeout: 5000 }); await idle(page);
  ok(await page.evaluate(() => window.__yk.G.S.mission[0] === 0 && !window.__yk.G.S.over), '문답: 건너뛰면 미션 없이 판이 시작됨');
  for (const [first, want] of [['right', 'b2'], ['up', 'b0'], ['left', 'b0']]) {      // 짚은 데가 없을 때의 첫 누름(둘째 물음)
    await page.evaluate(() => { const y = window.__yk; y.G.run++; y.closeOv(); y.begin(); });
    ok(await qring() === '', '문답(다시): 새로 뜬 창에는 짚은 데가 없음: ' + await qring());
    await tap(page, 'right'); ok(await qring() === 'a1', '문답(다시): ▶ 는 오른쪽 책: ' + await qring()); await tap(page, 'A');
    ok(await qring() === '' && await page.evaluate(() => document.querySelectorAll('[data-quiz^="b"]:not([disabled])').length === 4), '문답(다시): 미션이 나오고 짚은 데가 없음');
    await tap(page, first); ok(await qring() === want, `문답(다시): 짚은 데 없이 ${first} 를 누르면 ${want}(건너뛰기가 아님): ` + await qring());
    await tap(page, first === 'right' ? 'B' : 'A');
    await page.waitForFunction(() => document.getElementById('ov').hidden && !!window.__yk.G.S, null, { timeout: 5000 });
    const said = await page.evaluate(() => window.__yk.G.log.filter(e => e.who === -1 && e.html.includes('<b>미션</b>')).length);      // 미션에 답했으면 기록에 한 줄이 남는다
    if (first === 'right') ok(said === 0 && await page.evaluate(() => window.__yk.G.S.mission[0] === 0), '문답(다시): 보기를 짚은 채 B 를 누르면 건너뜀(미션 없음)');
    else ok(said === 1, '문답(다시): A 로 짚은 보기가 답으로 정해지고 판이 시작됨: ' + said);
    await idle(page);
  }
  ok(page.errs.length === 0, '오류 없음(문답): ' + page.errs.join(' | '));
  await page.context().close();

  await browser.close();
  console.log(`  한 수에 누른 횟수: 평균 ${(stat.presses / stat.moves).toFixed(1)}번 · 가장 많이 ${stat.most}번 (수 ${stat.moves}개) / 휴대폰 크기 평균 ${(phone.presses / Math.max(1, phone.moves)).toFixed(1)}번`);
  console.log(fails.length ? `pad 실패 ${fails.length}개 / 확인 ${n}개` : `pad ok · 확인 ${n}개`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
