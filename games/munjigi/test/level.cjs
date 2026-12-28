// 문과 문지기 난이도 검사: 처음 화면의 난이도 고르기 · 세 단에서 달라지는 화면 · 맞춤 난이도가 오르내리는 것 · 기록과 통계.   node test/level.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const DATA = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data.json'), 'utf8'));
const KEY = 'munjigi.v1';
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sentence = c => c.lines[0].say.map(x => x[0]).join('') || '외우는 문장은 아직 없다';

async function run(browser, kind) {
  const phone = kind === 'phone', ctx = await browser.newContext(phone ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  const P = m => `[${kind}] ${m}`;
  const open = q => page.goto('file://' + PAGE + '?fast=1' + (q || ''));
  const T = sel => page.$eval(sel, e => e.textContent);
  const cnt = sel => page.$$eval(sel, e => e.length);
  const H = sel => page.$eval(sel, e => Array.from(e.querySelectorAll('.c:not(.p) > b')).map(b => b.textContent).join(''));
  const db = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
  const put = d => page.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify(d)), [KEY, d]);
  const st = () => page.evaluate(() => { const M = window.MUNJIGI, S = M.G.S; if (!S) return null; const c = S.cur; return { lv: S.lv, deep: S.deep, phase: S.phase, gate: S.gate, lives: S.lives, pulses: S.pulses, out: S.out, ov: document.getElementById('ov').hidden ? '' : M.G.ovId, side: c && c.side, ids: c && [c.t.id, c.y.id, c.z.id], names: c && c.names, name: c && M.seats(c.names.length)[c.names.indexOf(c.z.w)], slots: c && c.slots.length, help: c && c.help, lamp: c && c.lamp }; });
  const noSide = async m => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), P(m + ': 옆으로 넘치지 않는다'));
  const pressed = () => page.$$eval('#lvRow [aria-pressed="true"]', e => e.map(x => x.dataset.lv).join());
  const tags = () => page.$$eval('#gung .lvtag', e => e.map(x => x.textContent).join());
  const rec = id => T(`[data-pal="${id}"] .rec`);
  const real = s => s.side === 'l' ? '#gL' : '#gR', fake = s => s.side === 'l' ? '#gR' : '#gL';
  // 지금 문부터 끝 창까지 쪽 안에서 눌러 간다. miss: 문마다 일부러 틀리는 일(p 가려내기 · n 누구의 말 · k 빈 글자)
  const play = async miss => {
    await page.evaluate(async miss => {
      const M = window.MUNJIGI, G = M.G, $ = s => document.querySelector(s), rest = async () => { for (let i = 0; i < 400; i++) { if (!G.busy) return; await new Promise(r => setTimeout(r, 5)); } throw new Error('멈춤'); };
      for (let i = 0; i < 400 && G.ovId !== 'end'; i++) {
        await rest(); const S = G.S, c = S.cur, m = miss[(S.gate - 1) % miss.length] || '';
        if (S.phase === 'face') $((c.side === 'l') !== m.includes('p') ? '#gL' : '#gR').click();
        else if (S.phase === 'mask') { const w = m.includes('n') ? c.names.find(x => x !== c.z.w) : c.z.w; $(`[data-tile="${M.seats(c.names.length)[c.names.indexOf(w)]}"]`).click(); }
        else if (S.phase === 'lock') { const q = c.slots[c.at], j = m.includes('k') && !q.gone.length ? q.picks.findIndex(x => x !== q.right) : q.picks.indexOf(q.right); $(`#desk [data-tile="${j}"]`).click(); }
        else if (S.phase === 'open') $('#btnGo').click();
        await new Promise(r => setTimeout(r));
      }
    }, miss);
    await page.waitForFunction(() => window.MUNJIGI.G.ovId === 'end' && !window.MUNJIGI.G.busy, null, { timeout: 9000 });
    return page.evaluate(() => window.MUNJIGI.MJ.result(window.MUNJIGI.G.S));
  };

  // ---------- 처음 화면: 맞춤이 기본 ----------
  await open('&seed=11');
  ok(await cnt('#lvRow [data-act="lv"]') === 4 && await pressed() === 'auto', P('난이도 단추 넷(맞춤 + 세 단) · 처음에는 맞춤'));
  ok(/^맞춤/.test(await T('#lvNote')) && /1단에서 시작/.test(await T('#lvNote')) && await tags() === Array(4).fill('1단 쉬움').join(), P('맞춤: 궁마다 1단에서 시작한다고 알려 준다'));
  await noSide('처음 화면');

  // ---------- 1단: 외우는 문장이 함께 보인다 ----------
  await page.click('[data-pal="mm"]'); let s = await st(), t = await T('#introLv');
  ok(s.lv === 1 && !s.deep && /1단 쉬움\(맞춤\)/.test(t) && /외우는 문장 · 뜻 · 물건이 늘 보인다/.test(t) && /둘 가운데/.test(t) && /초롱 5개 · 맥 짚기 5번/.test(t) && /5개가 다 꺼지면/.test(await T('#ovBody')), P('1단 시작 창: 무엇이 보이고 몇 번 틀려도 되는지 적혀 있다')); await noSide('1단 시작 창');
  await page.click('[data-act="enter"]'); s = await st(); let [a, y, z] = s.ids.map(id => DATA.claims.find(c => c.id === id));
  ok(await cnt('#hudLives .cho') === 5 && await cnt('[data-act="pulse"] .left u.on') === 5 && /^1단/.test(await T('#hudLv')) && !(await page.$('#desk [data-act="mean"]')) && !!(await page.$('#desk [data-act="book"]')), P('1단 첫 문: 초롱 다섯 · 맥 짚기 다섯 · 위에 단이 적혀 있다 · 가려진 것이 없어 뜻 보기 단추는 없다'));
  ok((await T(real(s) + ' .cue .whose')) === DATA.who[a.w].ko && (await T(real(s) + ' .cue .say, ' + real(s) + ' .cue .none')) === sentence(a) && (await H(real(s) + ' .ln')) === a.lines[0].c.filter(x => x.length > 1).map(x => x[0]).join(''), P('1단 진짜: 제 원문 밑에 제 이름의 외우는 문장'));
  ok((await T(fake(s) + ' .cue .whose')) === DATA.who[y.w].ko && (await T(fake(s) + ' .cue .say, ' + fake(s) + ' .cue .none')) === sentence(y) && (await H(fake(s) + ' .ln')) === z.lines[0].c.filter(x => x.length > 1).map(x => x[0]).join(''), P('1단 가짜: 스승의 원문 밑에 빌린 이름의 외우는 문장(그래서 어긋난다)'));
  ok(await cnt('#gate .cue em') === 0 && /외우는 문장과 맞는 쪽/.test(await T('#desk')), P('문장에 답을 알려 주는 색은 없고, 아래에 무엇을 견주는지 적혀 있다')); await noSide('1단 첫 문');
  await page.click(real(s)); s = await st();
  ok(await cnt('#gate .cue') === 0 && await page.$$eval('#desk .tile', e => e.map(b => b.dataset.tile).join()) === '1,2' && same(await page.$$eval('#desk .tile', e => e.map(b => (b.querySelector('.say, .none') || {}).textContent)), s.names.map(w => sentence(DATA.claims.find(c => c.t === 'mm' && c.w === w)))), P('1단 이름은 왼쪽 · 오른쪽 둘뿐이고 저마다 외우는 문장이 붙는다')); await noSide('1단 이름 두 칸');
  ok(await page.$$eval('#desk .tile', e => { const [a, b] = e.map(x => x.getBoundingClientRect()); return a.right <= b.left + 1 || a.bottom <= b.top + 1; }), P('두 칸이 겹치지 않는다'));
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowDown'); ok((await st()).phase === 'mask', P('칸이 없는 위 · 아래 화살표는 아무것도 고르지 않는다'));
  await page.keyboard.press(s.name === 1 ? 'ArrowRight' : 'ArrowLeft'); s = await st(); ok(s.phase === 'lock' && s.lives === 5 && !s.lamp[1], P('1단: 누구의 말인지 틀려도 초롱은 그대로다'));
  ok(s.slots === 2 && (await T('#desk .dq .say, #desk .dq .none')) === sentence(y) && await cnt('#desk .helps') === 0 && await page.$eval('#btnBook', b => !b.hidden), P('1단 빈 글자 둘: 그 사람의 외우는 문장이 옆에 있다. 학설첩은 위에 있다')); await noSide('1단 빈 글자');
  let r = await play(['']), d = await db();
  ok(r.pass && r.lv === 1 && r.lamps === 26 && same(d.lv, { mm: 2 }) && same(d.pal.mm, { best: 26, runs: 1, pass: true, top: 1, by: { 1: 26 } }), P('1단을 등불 스물 넘게 마치면 맞춤이 2단으로 오르고, 기록은 1단의 것으로 남는다 ' + JSON.stringify(d.pal.mm)));
  ok(/다음 판은 2단 보통으로 오른다/.test(await T('#endLv')) && !/둘째 원문/.test(await T('#ovBody')) && !Object.keys(d.mask).length && !/벗긴 가면/.test(await T('#ovBody')), P('끝 창: 오른 단을 알려 준다 · 1단에서는 가면이 안 쌓인다')); await noSide('1단 끝 창');

  // ---------- 2단: 예전의 규칙. 그대로 있기 · 내려가기 ----------
  await page.click('[data-act="again"]'); s = await st(); ok(s.lv === 2 && !s.deep && s.ov === 'intro' && /2단 보통\(맞춤\)/.test(await T('#introLv')) && /넷째 문부터/.test(await T('#introLv')), P('한 번 더: 2단으로 시작한다')); await page.click('[data-act="enter"]'); s = await st();
  ok(await cnt('#hudLives .cho') === 3 && await cnt('[data-act="pulse"] .left u.on') === 3 && await cnt('#gate .cue') === 0 && await cnt('#gate .mean') === 2, P('2단 첫 문: 초롱 셋 · 맥 짚기 셋 · 외우는 문장은 없고 뜻은 있다')); await page.click(real(s)); ok(await cnt('#desk .tile') === 4 && await cnt('#desk .tile .say') === 0, P('2단: 이름 넷'));
  r = await play(['n']); d = await db();
  ok(r.pass && r.lamps === 18 && r.lives === 3 && d.lv.mm === 2 && /다음 판도 2단 보통/.test(await T('#endLv')) && same(d.pal.mm, { best: 26, runs: 2, pass: true, top: 2, by: { 1: 26, 2: 18 } }), P('2단에서 임금을 만났지만 등불이 스물이 안 되면 그대로 2단 · 기록은 단마다 따로 ' + JSON.stringify(d.pal.mm)));
  ok(/2단에서는 다음부터 같은 사람의 둘째 원문도 나온다/.test(await T('#ovBody')), P('2단에서 처음 임금을 만나면 둘째 원문이 나온다고 알려 준다')); await page.click('[data-act="again"]'); ok((await st()).deep && /둘째 원문도 나온다/.test(await T('#ovBody')), P('다음 2단 판에는 둘째 원문이 섞인다')); await page.click('[data-act="enter"]');
  r = await play(['p']); d = await db();
  ok(r.out && r.gates === 3 && d.lv.mm === 1 && /다음 판은 1단 쉬움으로 내린다/.test(await T('#endLv')) && d.pal.mm.top === 2 && d.pal.mm.by[2] === 18, P('쫓겨나면 1단으로 내린다 · 전에 세운 기록은 그대로'));
  await page.click('[data-act="home"]'); ok(await tags() === '1단 쉬움,1단 쉬움,1단 쉬움,1단 쉬움' && (await rec('mm')) === '임금을 뵘 · 등불 26 / 27' && (await rec('sb')) === '문지기 5명', P('처음 화면: 지금 단의 기록이 보인다'));

  // ---------- 3단: 이름과 원문만. 직접 고른 판은 맞춤을 안 건드린다 ----------
  await page.click('#lvRow [data-lv="3"]'); ok(await pressed() === '3' && (await db()).lvMode === 3 && /^3단 어려움/.test(await T('#lvNote')) && /이름과 원문만/.test(await T('#lvNote')) && await tags() === Array(4).fill('3단 어려움').join() && (await rec('mm')) === '2단에서 임금을 뵘', P('3단을 고르면 저장되고, 설명과 궁의 기록이 바뀐다'));
  await page.click('[data-pal="sb"]'); s = await st(); t = await T('#introLv'); ok(s.lv === 3 && s.deep && /3단 어려움 ·/.test(t) && !/맞춤/.test(t) && /틀려도 초롱이 꺼진다/.test(t) && /도움은 맥 짚기 1번뿐/.test(t), P('3단 시작 창 · 처음부터 둘째 원문이 섞인다')); await page.click('#ovBody [data-act="book"]'); ok((await st()).ov === 'book', P('3단이라도 시작 전에는 학설첩을 볼 수 있다')); await page.click('#ovBody [data-act="close"]'); await page.click('[data-act="enter"]'); s = await st();
  ok(await cnt('#gate .mean') + await cnt('#gate .tag') + await cnt('#gate .cue') === 0 && await cnt('#gate .ln') === 2 && await cnt('#gate .nm') === 2 && await cnt('#desk .help') === 1 && await cnt('[data-act="pulse"] .left u.on') === 1 && !(await page.isVisible('#btnBook')), P('3단 첫 문: 이름과 원문만 · 도움은 맥 짚기 하나 · 학설첩 단추가 없다')); await noSide('3단 첫 문');
  for (const k of ['s', 'r']) { await page.keyboard.press(k); s = await st(); ok(s.ov === '' && !s.help[0] && /다른 도움이 없다/.test(await T('#msg')), P(`3단 ${k.toUpperCase()}: 도움이 없다고 알려 준다`)); }
  await page.click(real(s)); s = await st(); ok(await cnt('#desk .tile') === 4 && await cnt('#desk .help') === 0 && await cnt('#desk .tile svg') === 0 && /틀리면 초롱이 하나 꺼진다/.test(await T('#desk')), P('3단 이름 넷: 도움 단추도 그림도 없고, 틀리면 초롱이 꺼진다고 적혀 있다')); await noSide('3단 이름 네 칸');
  await page.click(`[data-tile="${(s.name + 1) % 4}"]`); s = await st(); ok(s.phase === 'lock' && s.lives === 2 && await cnt('#hudLives .cho:not(.off)') === 2 && /의 말이다\. 초롱이 2개 남았다/.test(await T('#msg')), P('3단: 누구의 말인지 틀리면 초롱이 꺼진다'));
  const Y = DATA.claims.find(c => c.id === s.ids[1]); ok(s.slots === Math.min(4, Y.lines[await page.evaluate(() => window.MUNJIGI.G.S.cur.li.y)].slots.length) && s.slots >= 2 && await cnt('#desk .help') === 0 && await cnt('#desk .mean') === 0, P('3단: 첫 문부터 빈 글자 넷(가릴 글자가 모자란 원문은 있는 만큼)')); await noSide('3단 빈 글자');
  // 마지막 초롱이 ②에서 꺼지면 답을 다 보여 주고 끝난다
  const step = async () => { for (let i = 0; i < 12; i++) { s = await st(); if (s.phase === 'mask' && s.gate > 1) break; await page.evaluate(() => { const M = window.MUNJIGI, S = M.G.S, c = S.cur, q = c.slots[c.at], $ = x => document.querySelector(x); (S.phase === 'face' ? $(c.side === 'l' ? '#gL' : '#gR') : S.phase === 'open' ? $('#btnGo') : $(`#desk [data-tile="${q.picks.indexOf(q.right)}"]`)).click(); }); } await page.click(`[data-tile="${(s.name + 1) % 4}"]`); s = await st(); };
  await step(); ok(s.gate === 2 && s.lives === 1 && s.phase === 'lock', P('둘째 문에서도 틀린다')); await step(); [a, y, z] = s.ids.map(id => DATA.claims.find(c => c.id === id));
  ok(s.gate === 3 && s.out && s.phase === 'open' && s.lives === 0 && /초롱이 다 꺼졌다/.test(await T('#msg')) && (await T('#btnGo')).startsWith('물러난다') && (await H(fake(s) + ' .nm')) === DATA.who[z.w].han && (await H('#desk h2 .rb')) === DATA.who[y.w].han && !(await page.$eval('#gate', g => g.classList.contains('open'))) && await page.evaluate(() => document.activeElement.id) === 'btnGo', P('3단: 마지막 초롱이 누구의 말에서 꺼지면 답을 다 보여 주고 물러나게 한다(Enter 로 물러난다)')); await noSide('쫓겨나는 3단 문');
  r = await play(['']); d = await db(); ok(r.out && r.gates === 3 && /셋째 문에서 쫓겨났다/.test(await T('#ovBody .verdict')) && await cnt('#ovBody .ent') >= 2 && /난이도 3단 어려움\(직접 고름\)/.test(await T('#endLv')) && !('sb' in d.lv) && d.pal.sb.top === 0, P('쫓겨난 끝 창: 놓친 학설이 적히고, 직접 고른 판은 맞춤 단을 안 건드린다'));
  await page.click('[data-act="again"]'); await page.click('[data-act="enter"]'); r = await play(['']); d = await db(); ok(r.pass && r.lamps === 27 && d.pal.sb.top === 3 && d.pal.sb.by[3] === 27 && !('sb' in d.lv) && Object.keys(d.mask).length > 0 && !/둘째 원문도/.test(await T('#ovBody')), P('3단에서 임금을 만나면 3단의 기록으로 남는다')); await page.click('[data-act="home"]'); ok((await rec('sb')) === '임금을 뵘 · 등불 27 / 27', P('궁에 3단의 기록이 보인다'));
  await open('&seed=5'); ok(await pressed() === '3', P('고른 단은 다시 열어도 남아 있다'));
  await page.click('#lvRow [data-lv="auto"]'); ok(await pressed() === 'auto' && (await db()).lvMode === 'auto' && await tags() === '2단 보통,1단 쉬움,1단 쉬움,1단 쉬움', P('맞춤으로 돌아온다: 3단을 넘은 궁은 2단에서, 내려가 있던 궁은 1단 그대로 ' + await tags()));
  await page.click('[data-act="how"]'); ok(/1단 쉬움[^]*2단 보통[^]*3단 어려움/.test(await T('#ovBody')), P('놀이법에 세 단이 적혀 있다')); await page.click('#ovBody [data-act="close"]');

  // ---------- 통계: 1단의 답은 도움을 받은 것 ----------
  const seg = await page.evaluate(() => ST.all().then(x => x.filter(q => q.side === 'munjigi' && ['clear', 'loss'].includes(q.outcome)).sort((p, q) => p.start - q.start).map(q => [q.mode, q.events.filter(e => e.kind === 'quiz').reduce((m, e) => [m[0] + e.direct.length, m[1] + e.help.length], [0, 0])])));
  ok(same(seg.map(x => x[0]), ['1단 쉬움', '2단 보통', '2단 보통', '3단 어려움', '3단 어려움']) && seg[0][1][0] === 0 && seg[0][1][1] > 20 && seg.slice(1).every(x => x[1][0] > 0 && x[1][1] === 0), P('통계: 1단의 답은 도움 받은 것으로, 2단 · 3단의 답은 혼자 맞힌 것으로 남는다 ' + JSON.stringify(seg)));

  // ---------- 예전 기록 · 엉뚱한 값 · 주소의 lv ----------
  await put({ fade: 'bare', sound: false, pal: { mm: { best: 22, runs: 3, pass: true }, sc: { best: 5, runs: 1, pass: false } }, f: { 'mm-jo': [2, 1] }, mask: { 'mm-jo': 1 } }); await open('&seed=3');
  ok(await pressed() === 'auto' && await tags() === '1단 쉬움,1단 쉬움,2단 보통,1단 쉬움' && (await rec('mm')) === '임금을 뵘 · 등불 22 / 27' && (await rec('sc')) === '문지기 10명' && /벗긴 가면 1 \/ 26/.test(await T('#optNote')) && (await T('#btnSound')) === '소리 끔', P('난이도가 생기기 전의 기록: 임금을 만난 궁은 2단에서 이어 하고, 가면과 설정도 남아 있다 ' + await tags()));
  await page.click('[data-pal="mm"]'); ok((await st()).lv === 2 && (await st()).deep, P('예전에 임금을 만난 궁은 둘째 원문도 그대로 나온다')); await page.click('[data-act="enter"]'); r = await play(['n']); d = await db();
  ok(r.lamps === 18 && same(d.pal.mm, { best: 22, runs: 4, pass: true, top: 2, by: { 2: 22 } }) && !('fade' in d), P('이어서 한 판이 예전의 등불 수를 깎지 않는다 ' + JSON.stringify(d.pal.mm)));
  await put({ lvMode: 9, lv: 3 }); await open(); ok(await pressed() === 'auto' && await tags() === Array(4).fill('1단 쉬움').join(), P('엉뚱한 값이 저장돼 있으면 맞춤으로'));
  await put({ lvMode: 'auto', lv: { mm: 99, sb: 'x', sc: 3 } }); await open(); ok(/^(1단 쉬움|2단 보통),3단 어려움,3단 어려움,1단 쉬움$/.test(await tags()), P('벗어난 단은 끝 단으로 ' + await tags()));
  await page.click('[data-pal="sc"]'); await page.click('[data-act="enter"]'); r = await play(['']); ok(r.pass && (await db()).lv.sc === 3 && /다음 판도 3단 어려움$/.test(await T('#endLv')), P('맞춤 3단을 잘 마쳐도 더 오를 데가 없다'));
  await open('&lv=3&go=sb&seed=3'); ok((await st()).lv === 3, P('주소의 lv 가 단을 정한다(검사 · 사진용)'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
// 처음 화면이 굴리지 않고 한 창에 드는가: 단마다 설명의 길이가 다르고, 듀얼센스를 이으면 단추 하나와 글 두 줄이 더 붙는다
async function fits(browser, pad) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  if (pad) await ctx.addInitScript(() => { const p = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })), vibrationActuator: { playEffect: () => Promise.resolve('complete') } }; navigator.getGamepads = () => [p]; });
  const page = await ctx.newPage(); await page.goto('file://' + PAGE + '?fast=1'); if (pad) await page.evaluate(() => { PD.step(0); PD.step(400); window.dispatchEvent(new Event('gamepadconnected')); });
  ok(await page.$eval('#lvRow ~ .row [data-act="dual"]', b => !b.hidden) === pad, `듀얼센스 단추 ${pad ? '있음' : '없음'}`);
  for (const [width, height] of [[1512, 860], [1280, 800], [1280, 720], [1024, 700], [861, 560]]) {
    await page.setViewportSize({ width, height });
    for (const lv of ['auto', '1', '2', '3']) { await page.click(`#lvRow [data-lv="${lv}"]`); const over = await page.$eval('#scrTitle', e => e.scrollHeight - e.clientHeight); ok(over <= 1, `[${width}×${height}${pad ? ' · 듀얼센스' : ''}] 난이도 ${lv}: 처음 화면이 한 창에 든다 (${over}px 넘침)`); }
  }
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch();
  await Promise.all([run(browser, 'desktop'), run(browser, 'phone'), fits(browser, false), fits(browser, true)]);
  await browser.close();
  console.log(bad.length ? `level 실패 ${bad.length}개 / 확인 ${n}개` : `level ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
