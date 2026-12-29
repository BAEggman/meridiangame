// 진단 스무고개 화면 검사(연출을 끈 채: ?fast=1). 책상 크기와 휴대폰 크기를 본다.   node test/ui.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const KEY = 'gogae.v1', WANT = ['page', 'drum', 'bell', 'press', 'tap', 'brush', 'slide', 'stampBad', 'stamp', 'deny', 'rim', 'gong', 'lose'];      // WANT: 한 판을 돌면 꼭 나가야 하는 떨림 무늬
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };

async function run(browser, kind) {
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage(), errs = [];
  // 떨림: 어떤 무늬가 나갔는지 이름을 모은다(쪽을 다시 열어도 남게 sessionStorage 에)
  await page.addInitScript(() => { window.__feelLog = { push(nm) { const a = JSON.parse(sessionStorage.getItem('fl') || '[]'); if (!a.includes(nm)) { a.push(nm); sessionStorage.setItem('fl', JSON.stringify(a)); } } }; });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  const open = q => page.goto('file://' + PAGE + '?fast=1&lv=5' + (q || ''));
  const T = (sel) => page.$eval(sel, e => e.textContent);
  const st = () => page.evaluate(() => { const S = window.GOGAE.G.S; return S ? { phase: S.phase, c: S.cur && S.cur.c, n: GG.chapter(S).cases.length, beads: S.beads, coins: S.coins, rep: S.rep, pos: S.pos, q: S.queue.length, streak: S.streak, again: S.cur && S.cur.again, asked: S.cur ? Object.keys(S.cur.asked) : [], truth: S.cur ? GG.truth(S) : null, free: S.freeBook } : null; });
  const P = m => `[${kind}] ${m}`;
  const noSide = async m => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), P(m + ': 옆으로 넘치지 않는다'));

  // ---------- 처음 화면 ----------
  await open('&seed=11');
  ok(await page.title() === '진단 스무고개', P('제목'));
  ok((await page.$$('#chapters [data-ch]')).length === 11 && (await page.$$('#chapters [data-bookch]')).length === 11 && await page.$eval('#chapters li:first-child [data-ch]', e => e.dataset.ch) === '9', P('장 아홉 + 六經 한 판(맨 앞) · 의서 단추 열'));
  ok(await page.$eval('#scrGame', e => e.hidden) && await page.$eval('#ov', e => e.hidden), P('처음에는 놀이 화면과 창이 닫혀 있다'));
  await noSide('처음 화면');
  ok(/첫날은 의서가 거저/.test(await T('#chapters')), P('기록이 없으면 첫날 안내'));
  ok((await T('#btnSound')) === '소리 켬', P('소리는 켜진 채로 시작'));
  await page.click('#btnSound'); ok((await T('#btnSound')) === '소리 끔' && await page.evaluate(() => JSON.parse(localStorage.getItem('gogae.v1')).sound === false), P('소리 끄기가 저장된다'));
  await page.click('#btnSound'); ok((await T('#btnSound')) === '소리 켬', P('소리 다시 켜기'));
  await page.evaluate(([k, code]) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code, bubbles: true })), ['ㅡ', 'KeyM']); ok((await T('#btnSound')) === '소리 끔', P('한글 자판 상태에서도 M 자리 글쇠로 소리를 끈다'));
  await page.keyboard.press('m'); ok((await T('#btnSound')) === '소리 켬', P('M 글쇠로 다시 켠다'));
  await page.click('[data-act="how"]');
  ok(!(await page.$eval('#ov', e => e.hidden)) && /구슬 한 알/.test(await T('#ovBody')) && (await page.$$('#ovBody ol > li')).length === 9, P('놀이법 창'));
  ok(await page.$eval('#ovBody [data-act="close"]', e => { const r = e.getBoundingClientRect(); return r.bottom <= window.innerHeight + 1 || document.getElementById('ovBody').scrollHeight > document.getElementById('ovBody').clientHeight; }), P('놀이법 창: 닫기 단추에 닿을 수 있다'));
  ok(await page.$eval('#ovBox', e => e.getBoundingClientRect().bottom <= window.innerHeight && e.getBoundingClientRect().top >= 0), P('창이 화면 안에 든다'));
  await page.keyboard.press('Escape'); ok(await page.$eval('#ov', e => e.hidden), P('Esc 로 창을 닫는다'));
  await page.click('[data-bookch="6"]');
  ok((await page.$$('#ovBody .book tr:not(.grp)')).length === 18 && (await page.$$('#ovBody .book tr.grp')).length === 2 && /거저 읽는다/.test(await T('#ovBody')), P('처음 화면의 의서: 風溫 · 春溫 두 묶음 · 서랍 열여덟'));
  await page.mouse.click(4, 4); ok(await page.$eval('#ov', e => e.hidden), P('창 밖을 눌러 닫는다'));

  // ---------- 첫날: 태양·표증 ----------
  await page.click('[data-ch="0"]');
  let s = await st();
  ok(s && s.phase === 'ask' && s.beads === 20 && s.rep === 3 && s.coins === 0 && s.free && s.q === 7, P('하루 시작: 구슬 스무 알 · 평판 셋 · 환자 일곱 · 첫날은 의서 거저'));
  ok(!(await page.$eval('#scrGame', e => e.hidden)) && await page.$eval('#scrTitle', e => e.hidden), P('놀이 화면으로 바뀐다'));
  ok((await page.$$('#chart .cell')).length === 12 && (await page.$$('#drawers .drawer')).length === s.n && (await page.$$('#beads .bead')).length === 20 && (await page.$$('#beads .bead.gone')).length === 0, P('칸 열둘 · 서랍 · 구슬 스무 알'));
  ok((await T('#beadN')) === '20' && (await T('#coinN')) === '0' && (await page.$$('#hudRep i:not(.lost)')).length === 3 && /환자 1/.test(await T('#whoText')), P('구슬 · 엽전 · 평판 · 환자 번호'));
  ok((await page.$$('#chart .cell .q')).length === 12, P('처음에는 열두 칸이 모두 닫혀 있다'));
  await noSide('놀이 화면');
  ok(await page.$$eval('#chart .cell', cs => cs.every(c => { const l = c.querySelector('.lab').getBoundingClientRect(), r = c.getBoundingClientRect(); return l.right <= r.right + .5 && l.left >= r.left - .5; })), P('칸 이름표가 칸을 넘지 않는다'));
  ok(await page.$eval('#hud', e => e.getBoundingClientRect().height < 60), P('위 줄이 한 줄이다'));
  // 묻기
  const want = b => s.truth.cells[b];
  await page.click('[data-b="han"]'); let s2 = await st();
  ok(s2.beads === 19 && (await T('#beadN')) === '19' && (await page.$$('#beads .bead.gone')).length === 1, P('한 칸 물으면 구슬 한 알'));
  ok(JSON.stringify(await page.$$eval('[data-b="han"] .sg b', e => e.map(x => x.textContent))) === JSON.stringify(want('han')) && (want('han').length > 0 || /별말 없음/.test(await T('[data-b="han"]'))), P('그 칸의 증상이 적힌다(없으면 별말 없음)'));
  await page.click('[data-b="han"]'); ok((await st()).beads === 19, P('물은 칸을 또 눌러도 구슬은 그대로'));
  for (const b of ['hanyeol', 'dusin', 'pyeon', 'gu', 'hyung', 'gu2', 'sin', 'ban', 'seol', 'maek', 'etc']) await page.click(`[data-b="${b}"]`);
  s2 = await st();
  ok(s2.beads === 8 && (await page.$$('#chart .cell.open')).length === 12 && (await page.$$('#chart .cell .q')).length === 0, P('열두 칸을 다 물으면 구슬 여덟 알'));
  ok(JSON.stringify((await page.$$eval('#chart .sg b', e => e.map(x => x.textContent))).filter((x, i, a) => a.indexOf(x) === i).sort()) === JSON.stringify(s.truth.signs.slice().sort()), P('차트에 적힌 증상 = 그 환자의 증상 전부'));
  ok(await page.$$eval('#chart .sg', e => e.every(x => x.querySelector('i').textContent.length > 0)), P('증상마다 한글 읽기가 붙는다'));
  await noSide('다 물은 뒤');
  // 스승
  await page.click('#btnWhy'); s2 = await st();
  ok(s2.beads === 6 && s.truth.why.concat(s.truth.cure).every(async x => (await T('#whyOut')).includes(x)), P('스승께 여쭈면 구슬 두 알'));
  const whyTxt = await T('#whyOut'); ok(s.truth.why.concat(s.truth.cure).every(x => whyTxt.includes(x)) && whyTxt.length > 0, P('병증과 치법이 적힌다'));
  ok(await page.$eval('#btnWhy', e => e.disabled || getComputedStyle(e).display === 'none'), P('스승께는 한 번만'));
  // 의서(첫날은 거저)
  await page.click('#btnBook'); ok((await st()).beads === 6 && /첫날이라 거저/.test(await T('#ovBody')) && (await page.$$('#ovBody .book tr')).length === s.n, P('첫날 의서는 거저'));
  ok(await page.$eval('#ovBody [data-act="close"]', e => !!e), P('의서 덮기 단추'));
  await page.click('#ovBody [data-act="close"]');
  // 제쳐 두기
  const other = (s.c + 2) % s.n, wrong = (s.c + 1) % s.n;
  await page.click('#btnMark'); ok(await page.$eval('#btnMark', e => e.getAttribute('aria-pressed') === 'true') && /제쳐 둘 서랍/.test(await T('#cabNote')), P('제쳐 두기 켜기'));
  await page.click(`[data-d="${other}"]`); ok((await st()).phase === 'ask' && await page.$eval(`[data-d="${other}"]`, e => e.classList.contains('off')), P('제쳐 두기 중에는 서랍이 열리지 않고 표시만 된다'));
  await page.click('#btnMark'); await page.click(`[data-d="${other}"]`, { button: 'right' }); ok(!(await page.$eval(`[data-d="${other}"]`, e => e.classList.contains('off'))) && (await st()).phase === 'ask', P('오른쪽 단추로 표시를 푼다'));
  // 틀린 서랍
  await page.click(`[data-d="${wrong}"]`); await page.waitForFunction(() => !window.GOGAE.G.busy); s2 = await st();
  ok(s2.phase === 'verdict' && s2.rep === 2 && s2.coins === 0 && s2.q === 8, P('틀리면 평판 하나 · 환자가 하루 끝에 다시 온다'));
  ok((await T('#stamp')) === '誤' && await page.$eval('#stamp', e => e.classList.contains('bad') && e.classList.contains('on')), P('틀림 도장'));
  ok((await page.$$('#hudRep i.lost')).length === 1, P('평판 표시가 하나 비었다'));
  ok(!(await page.$eval('#slip', e => e.hidden)) && /틀렸다/.test(await T('#slip')) && (await T('#slip')).includes(s.truth.main), P('풀이 쪽지에 맞는 약이 적힌다'));
  const diffN = await page.evaluate(() => window.GOGAE.G.res.diff.length);
  ok((await page.$$('#slip table tr')).length === Math.min(6, diffN) + 1 && diffN > 0, P('갈리는 칸 표'));
  ok(await page.$$eval('#drawers .drawer', e => e.every(x => x.disabled)) && (await page.$$('#drawers .drawer.right')).length === 1 && (await page.$$('#drawers .drawer.pulled')).length === 1, P('판정 뒤에는 서랍이 잠기고 맞는 서랍이 표시된다'));
  ok(await page.$eval('#btnNext', e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; }) && (await T('#btnNext')).startsWith('다음 환자'), P('다음 환자 단추가 화면 안에 있다'));
  await noSide('틀린 뒤');
  await page.click(`[data-b="han"]`); await page.click('#btnWhy', { force: true }).catch(() => {}); ok((await st()).beads === 6, P('판정 뒤에는 묻지 못한다'));
  await page.click('#btnNext'); s = await st();
  ok(s.phase === 'ask' && s.pos === 1 && await page.$eval('#slip', e => e.hidden) && (await T('#stamp')) === '' && (await page.$$('#chart .cell .q')).length === 12 && /환자 2/.test(await T('#whoText')), P('다음 환자: 차트가 비고 도장 · 쪽지가 걷힌다'));
  // 맞는 서랍
  await page.click(`[data-d="${s.c}"]`); await page.waitForFunction(() => !window.GOGAE.G.busy); s2 = await st();
  ok(s2.phase === 'verdict' && s2.coins === 8 && s2.streak === 1 && (await T('#coinN')) === '8' && (await T('#stamp')) === '效', P('맞히면 약값 8냥 · 도장'));
  ok(/맞혔다/.test(await T('#slip')) && /\+8냥/.test(await T('#slip')) && /연속/.test(await T('#whoText')), P('쪽지에 약값 · 연속 표시'));
  ok((await page.$$('#chart .cell.late')).length === 12 && JSON.stringify((await page.$$eval('#chart .sg b', e => e.map(x => x.textContent))).filter((x, i, a) => a.indexOf(x) === i).sort()) === JSON.stringify(s.truth.signs.slice().sort()), P('안 물은 칸도 판정 뒤에는 흐리게 다 보인다'));
  await page.click('#btnNext');
  // 연속 덤
  s = await st(); await page.click(`[data-d="${s.c}"]`); await page.waitForFunction(() => !window.GOGAE.G.busy); s2 = await st();
  ok(s2.coins === 17 && s2.streak === 2 && /연속 덤/.test(await T('#slip')), P('연달아 맞히면 덤 1냥'));
  await page.click('#btnNext');
  // 구슬이 떨어지면
  s = await st(); for (const b of ['hanyeol', 'han', 'dusin', 'pyeon', 'gu', 'hyung']) await page.click(`[data-b="${b}"]`);
  ok((await st()).beads === 0 && await page.$eval('#rod', e => e.classList.contains('low')), P('구슬을 다 쓴다'));
  await page.click('[data-b="maek"]'); ok((await st()).beads === 0 && /구슬이 떨어졌다/.test(await T('#cabNote')) && (await page.$$('[data-b="maek"] .q')).length === 1, P('구슬이 없으면 묻지 못하고 알려 준다'));
  ok(await page.$eval('#btnWhy', e => e.disabled), P('구슬이 없으면 스승께도 못 여쭙는다'));
  await page.click(`[data-d="${s.c}"]`); await page.waitForFunction(() => !window.GOGAE.G.busy); await page.click('#btnNext');
  // 그만두기 창
  await page.click('#btnQuit'); ok(/그만둘까/.test(await T('#ovBody')), P('그만두기를 한 번 묻는다'));
  await page.click('#ovBody [data-act="close"]'); ok((await st()).phase === 'ask', P('계속 보기'));
  // 끝까지
  let back = false;
  for (let g = 0; g < 12; g++) {
    s = await st(); if (!s || s.phase !== 'ask') break;
    if (s.again) { back = true; ok(/다시 옴/.test(await T('#whoText')) && (await page.$$('#chart .cell.open')).length === 12 && !(await page.$eval('#whyOut', e => e.textContent === '')), P('다시 온 환자: 물어 둔 칸과 스승의 말이 남아 있다')); }
    await page.click(`[data-d="${s.c}"]`); await page.waitForFunction(() => !window.GOGAE.G.busy);
    if (s.again) ok((await st()).coins - s.coins === 4, P('다시 온 환자의 약값은 4냥'));
    const last = s.pos + 1 >= s.q; ok((await T('#btnNext')).startsWith(last ? '하루 마감' : '다음 환자'), P('마지막 환자 뒤에는 하루 마감 단추'));
    await page.click('#btnNext');
  }
  ok(back, P('덧난 환자가 하루 끝에 다시 왔다'));
  await page.waitForFunction(() => window.GOGAE.G.ovId === 'end' && !window.GOGAE.G.busy);
  const r = await page.evaluate(() => GG.result(window.GOGAE.G.S));
  ok((await T('#ldFee')) === String(r.fees) && (await T('#ldBonus')) === String(r.bonus) && (await T('#ldLeft')) === String(r.left) && (await T('#ldSum')) === String(r.profit), P(`장부의 숫자가 셈과 같다 (${r.fees} + ${r.bonus} + ${r.left} = ${r.profit})`));
  ok(r.seen === 8 && r.cured === 7 && r.wrong === 1 && !r.closed && r.left === 0, P('하루 셈: 여덟 번 보고 일곱 번 맞힘'));
  ok(await page.$eval('#ldVerdict', e => e.style.visibility === 'visible') && new RegExp(r.pass ? '뗐다' : '모자란다').test(await T('#ldVerdict')), P('통과 여부를 알려 준다'));
  let dbv = await page.evaluate(() => JSON.parse(localStorage.getItem('gogae.v1')));
  ok(dbv.ch.c0.days === 1 && dbv.ch.c0.best === r.profit && dbv.ch.c0.pass === r.pass && Object.values(dbv.rx).reduce((a, x) => a + x[0], 0) === 7 && Object.values(dbv.rx).reduce((a, x) => a + x[1], 0) === 6, P('기록: 하루 · 최고 벌이 · 처방마다 본 횟수'));
  await page.keyboard.press('Escape'); ok(!(await page.$eval('#ov', e => e.hidden)), P('하루 마감 창은 Esc 로 안 닫힌다'));
  ok(await page.$eval('#ovBody [data-act="again"]', e => { const r = e.getBoundingClientRect(); return r.bottom <= window.innerHeight; }), P('한 번 더 단추가 화면 안에 있다'));
  await noSide('하루 마감');
  // 둘째 날: 의서에 구슬이 든다
  await page.click('#ovBody [data-act="again"]'); s = await st();
  ok(s.phase === 'ask' && s.beads === 20 && s.coins === 0 && !s.free && (await T('#coinN')) === '0' && await page.$eval('#ov', e => e.hidden), P('한 번 더: 새 하루 · 둘째 날부터는 의서가 거저가 아니다'));
  ok(/구슬 4/.test(await T('#btnBook')) || kind === 'phone', P('의서 단추에 값이 적힌다'));
  await page.click('#btnBook'); ok((await st()).beads === 16 && /구슬 4알을 썼다/.test(await T('#ovBody')), P('의서: 구슬 넉 알'));
  await page.click('#ovBody [data-act="close"]'); await page.click('#btnBook'); ok((await st()).beads === 16 && /이미 폈으니 거저/.test(await T('#ovBody')), P('같은 환자에게 다시 펴면 거저'));
  await page.click('#ovBody [data-act="close"]');
  s = await st(); await page.click(`[data-d="${s.c}"]`); await page.waitForFunction(() => !window.GOGAE.G.busy);
  ok((await st()).streak === 0 && /도움을 받아/.test(await T('#slip')), P('의서를 보고 맞히면 연속이 안 오른다'));
  await page.click('#btnNext');
  // 세 번 틀리면 문을 닫는다
  for (let g = 0; g < 3; g++) { s = await st(); await page.click(`[data-d="${(s.c + 1) % s.n}"]`); await page.waitForFunction(() => !window.GOGAE.G.busy); if (g === 2) ok(/문을 닫는다/.test(await T('#slip')) && (await T('#btnNext')).startsWith('하루 마감'), P('평판을 다 잃으면 쪽지가 알려 준다')); await page.click('#btnNext'); }
  await page.waitForFunction(() => window.GOGAE.G.ovId === 'end' && !window.GOGAE.G.busy);
  const r2 = await page.evaluate(() => GG.result(window.GOGAE.G.S));
  ok(r2.closed && r2.left === 0 && (await T('#ldLeft')) === '0' && /문을 닫았다/.test(await T('#ldVerdict')) && (await page.$$('#ovBody [data-act="nextch"]')).length === 0, P('문 닫은 날: 남은 구슬을 못 쳐 준다 · 다음 장 단추가 없다'));
  dbv = await page.evaluate(() => JSON.parse(localStorage.getItem('gogae.v1'))); ok(dbv.ch.c0.days === 2 && dbv.ch.c0.best === r.profit, P('기록: 이틀 · 최고 벌이는 그대로'));
  await page.click('#ovBody [data-act="home"]');
  ok(!(await page.$eval('#scrTitle', e => e.hidden)) && new RegExp(`2일 · 최고 ${r.profit}냥`).test(await T('[data-ch="0"]')) && await page.evaluate(() => window.GOGAE.G.S === null), P('장 고르기로 돌아오면 기록이 보인다'));
  await page.reload(); ok(new RegExp(`2일 · 최고 ${r.profit}냥`).test(await T('[data-ch="0"]')), P('다시 열어도 기록이 남아 있다'));

  // ---------- 온병: 병 이름을 먼저 알려 준다 ----------
  await page.click('[data-ch="6"]'); s = await st();
  ok(s.truth.dis.length === 1 && (await T('#whoText')).includes(s.truth.dis[0]) && (await page.$$('#drawers .drawer')).length === 18, P('온병 장: 병 이름이 보이고 서랍 열여덟'));
  await noSide('온병 장');
  ok(await page.$$eval('#drawers .drawer', e => e.every(x => x.querySelector('b').scrollWidth <= x.clientWidth + 1)), P('서랍 이름이 서랍을 넘지 않는다'));
  const otherDis = await page.evaluate(() => { const S = window.GOGAE.G.S, ch = GG.chapter(S), t = GG.truth(S); return ch.cases.find(c => !c.dis.some(d => t.dis.indexOf(d) >= 0)).i; });
  await page.click(`[data-d="${otherDis}"]`); await page.waitForFunction(() => !window.GOGAE.G.busy);
  ok(/병부터 다르다/.test(await T('#slip')), P('다른 병의 약을 열면 병부터 다르다고 알려 준다'));
  ok(await page.$eval('#btnNext', e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; }), P('온병 장: 다음 환자 단추가 화면 안에 있다'));
  await page.click('#btnNext'); await page.click('#btnQuit'); await page.click('#ovBody [data-act="home"]');
  ok(!(await page.$eval('#scrTitle', e => e.hidden)) && await page.evaluate(() => !JSON.parse(localStorage.getItem('gogae.v1')).ch.w2), P('그만두면 그날은 기록에 안 남는다'));
  // 모든 장이 열리고 한 환자씩 맞힐 수 있다
  for (let ci = 0; ci < 9; ci++) {
    await page.click(`[data-ch="${ci}"]`); s = await st();
    await page.click('[data-b="maek"]'); await page.click(`[data-d="${s.c}"]`); await page.waitForFunction(() => !window.GOGAE.G.busy);
    ok((await st()).coins === 8 && (await T('#stamp')) === '效', P(`장 ${ci}: 열리고 맞힐 수 있다`));
    await noSide(`장 ${ci}`);
    await page.click('#btnNext'); await page.click('#btnQuit'); await page.click('#ovBody [data-act="home"]');
  }
  // ---------- 떨림 ----------
  const felt = await page.evaluate(() => JSON.parse(sessionStorage.getItem('fl') || '[]'));
  if (process.env.FEEL) console.log(kind, felt.join(' '));
  ok(felt.length >= WANT.length && await page.evaluate(a => a.every(nm => !!JU.FEEL[nm]), felt), P('나간 떨림은 모두 표에 있는 무늬: ' + felt.join(' ')));
  for (const nm of WANT) ok(felt.includes(nm), P('떨림 ' + nm + ' 이 나갔다'));
  await open(''); await page.evaluate(() => sessionStorage.removeItem('fl'));
  ok((await page.$eval('#btnBuzz', e => e.textContent)) === '진동 켬' && await page.evaluate(() => JU.still === false), P('진동은 켜진 채로 시작'));
  await page.click('#btnBuzz');
  ok((await page.$eval('#btnBuzz', e => e.textContent)) === '진동 끔' && await page.evaluate(k => JU.still === true && JSON.parse(localStorage.getItem(k)).buzz === false, KEY), P('진동 끄기가 저장된다'));
  ok(await page.evaluate(() => { const got = []; window.__feel = got; JU.fast = false; JU.feel('stamp'); JU.touch(JU.FEEL.gong); JU.fast = true; return got.length; }) === 0, P('진동을 끄면 떨지 않는다'));
  await open(''); ok((await page.$eval('#btnBuzz', e => e.textContent)) === '진동 끔' && await page.evaluate(() => JU.still === true), P('다시 열어도 꺼져 있다'));
  await page.click('#btnBuzz');
  ok(await page.evaluate(() => { const got = []; window.__feel = got; JU.fast = false; JU.muted = true; JU.feel('press'); JU.fast = true; JU.muted = false; return got.length; }) === 1 && (await page.$eval('#btnBuzz', e => e.textContent)) === '진동 켬', P('다시 켜면 소리를 꺼도 떤다'));
  await require('../../kit/test/rec.cjs')(page, 'gogae', (c, m) => ok(c, P(m)), { done: true, right: true, wrong: true, hint: '스승' });
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch();
  await run(browser, 'desktop'); await run(browser, 'phone');
  await browser.close();
  console.log(bad.length ? `ui 실패 ${bad.length}개 / 확인 ${n}개` : `ui ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
