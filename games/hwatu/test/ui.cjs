// 약령시 화투 — 화면 검사.  node test/ui.cjs   (묶은 페이지를 ?fast=1 로 연다: 기다림 없이 돈다)
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => require('path').resolve(__dirname, p)).find(p => require('fs').existsSync(p));   // 미리 보기용(dist)이 있으면 그것, 없으면 사이트용
require('../src/core.js');
const YK = globalThis.YK, D = JSON.parse(fs.readFileSync(path.join(__dirname, '../data.json'), 'utf8'));
const URL = 'file://' + PAGE + '?fast=1';
const FRESH = { v: 1, money: 50, rounds: 0, wins: 0, loans: 0, taste: 0, sound: false, seen: true, seen2: true, seen3: true, seen4: true, it: {} };
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) { fails.push(m); console.log('  ✗ ' + m); } };

async function open(browser, opt, seed, store, six) {
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  page.errs = [];
  page.on('console', m => { if (m.type() === 'error') page.errs.push(m.text()); });
  page.on('pageerror', e => page.errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(([seed, store, six]) => { window.__seed = seed; if (six !== null) window.__six = six; if (store && !localStorage.getItem('yakhwatu.v1')) localStorage.setItem('yakhwatu.v1', JSON.stringify(store)); }, [seed, store || null, six === undefined ? null : six]);
  await page.goto(URL);
  return page;
}
const st = page => page.evaluate(() => { const { G } = window.__yk, S = G.S; if (!S) return null; return { turn: S.turn, phase: S.phase, hand: S.hands[0].slice(), floor: S.floor.slice(), stock: S.stock.length, over: S.over, winner: S.winner, busy: G.busy, flip: S.flip, sel: G.sel, piles: [S.piles[0].length, S.piles[1].length], ov: !document.getElementById('ov').hidden, gOf: S.gOf, slips: S.slips.length, helps: G.helps, goes: S.goes.slice(), six: S.six }; });
const idle = page => page.waitForFunction(() => { const { G } = window.__yk, S = G.S; return !S || !document.getElementById('ov').hidden || (S.turn === 0 && !G.busy && !S.over && S.phase !== 'go'); }, null, { timeout: 5000 });
// 다 아는 사람의 수: 같은 약군이 먼저, 없으면 띠끼리 · 光끼리, 그것도 없으면 내려놓기
const best = page => page.evaluate(() => { const { G, YK } = window.__yk, S = G.S, from = S.phase === 'flip' ? [S.flip] : S.hands[0]; let alt = null; for (const c of from) for (const t of S.floor) { const w = YK.link(S, c, t); if (w && w.g) return { c, t }; if (w && !alt) alt = { c, t }; } return alt || { c: from[0], t: null }; });
async function move(page, pol) {
  let s = await st(page);
  if (s.ov || s.over) return s;
  if (s.phase === 'play') {
    const m = await best(page);
    if (pol && pol.key) await page.keyboard.press('Digit' + ((s.hand.indexOf(m.c) + 1) % 10)); else await page.click(`#hand .card[data-c="${m.c}"]`);
    if (m.t !== null) await page.click(`#floor .card[data-c="${m.t}"]`); else await page.click('#btnPut');
    await idle(page); s = await st(page);
  }
  if (!s.ov && !s.over && s.phase === 'flip' && s.turn === 0) {
    const m = await best(page);
    if (m.t !== null) await page.click(`#floor .card[data-c="${m.t}"]`); else await page.click('#btnPut');
    await idle(page); s = await st(page);
  }
  return s;
}
async function playRound(page, pol) {
  let s = await st(page), guard = 0, goSeen = 0;
  while (guard++ < 60) {
    s = await st(page);
    if (s.over && s.ov) break;
    if (s.ov) {                                   // 고 · 스톱 창
      const head = await page.textContent('#ovBody h2');
      ok(/고\? 스톱\?/.test(head), '고 · 스톱 창의 제목: ' + head);
      goSeen++;
      if (pol && pol.go && goSeen <= pol.go) { if (pol.key) await page.keyboard.press('KeyG'); else await page.click('#ovBody [data-act="go"]'); }
      else { if (pol && pol.key) await page.keyboard.press('KeyS'); else await page.click('#ovBody [data-act="stop"]'); }
      await idle(page); continue;
    }
    await move(page, pol);
  }
  ok(guard < 60, '판이 끝까지 감');
  return { s: await st(page), goSeen };
}
// 판의 패를 검사에 맞게 옮긴다(손 · 바닥 · 먹은 패) 그리고 다시 그리게 한다
const stage = (page, put) => page.evaluate(put => {
  const { G } = window.__yk, S = G.S;
  const pluck = c => { [S.stock, S.floor, S.hands[0], S.hands[1], S.piles[0], S.piles[1]].forEach(a => { const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); }); };
  (put.hand || []).concat(put.floor || [], put.pile || []).forEach(pluck);
  if (put.clear) { S.stock.unshift(...S.floor); S.floor = []; }                                                 // 바닥에 이 패만 남긴다
  S.hands[0].push(...(put.hand || [])); S.floor.push(...(put.floor || [])); S.piles[0].push(...(put.pile || []));
  S.turn = 0; S.phase = 'play'; S.flip = null; G.sel = null; G.busy = false;
  document.getElementById('btnJok').click(); document.querySelector('#ovBody [data-act="close"]').click();     // 창을 열었다 닫아도 판은 그대로
  G.helps = 3; G.peek = false; const h = document.getElementById('btnHelp'); h.disabled = false; h.click();    // 이름표 보기 = 다시 그리기
}, put);
// 같은 덱을 node 에서 만들어 조건에 맞는 씨앗을 찾는다(화면과 같은 규칙 파일 · 같은 자료)
function findSeed(six, want) {
  for (let seed = 1; seed < 3000; seed++) { const S = YK.newRound(D, seed, { taste: 0, first: 0, stake: 1, need: {}, six }); const got = want(S); if (got) return { seed, got }; }
  return null;
}
const cats = h => (D.herbs[h].p || []).map(m => D.methods[m].c);

(async () => {
  const browser = await chromium.launch();
  const desk = { viewport: { width: 1280, height: 800 } };
  const YANG = D.six.findIndex(s => s.h === '陽明');

  // 1. 처음 화면 → 족보 표 → 놀이법 → 판
  let page = await open(browser, desk, 12345, null, YANG);
  ok(await page.isVisible('#scrTitle h1'), '처음 화면이 보임');
  ok(/밑천 50냥/.test(await page.textContent('#best')), '처음 기록 줄');
  await page.click('[data-act="book"]');
  ok(/족보 표/.test(await page.textContent('#ovBody h2')) && await page.locator('#ovBody .bk > div').count() === 26, '족보 표 · 띠: 제법 스물여섯');
  ok(await page.locator('#ovBody .bk .m:not(.off)').count() === D.methods.reduce((s, m) => s + m.herbs.length, 0), '족보 표 · 띠: 약재 자리 ' + D.methods.reduce((s, m) => s + m.herbs.length, 0));
  await page.click('[data-book="1"]');
  ok(await page.locator('#ovBody .bk > div').count() === 12 && await page.locator('#ovBody .bk .m').count() === 43, '족보 표 · 光: 열두 經 · 마흔세 자리');
  ok((await page.textContent('#ovBody')).includes('대장은 백승을 석권했다'), '족보 표 · 光: 덱의 외우는 말');
  await page.keyboard.press('Digit3');
  ok(await page.locator('#ovBody .bk > div').count() === 7 && await page.locator('#ovBody .rev li').count() === 12, '족보 표 · 짝: 七情 일곱 · 十八反 세 줄 · 十九畏 아홉 짝');
  await page.keyboard.press('Escape');
  ok(await page.isHidden('#ov'), '족보 표가 닫힘');
  await page.click('[data-act="start"]');
  ok(await page.isVisible('#ov') && /놀이법/.test(await page.textContent('#ovBody h2')), '처음에는 놀이법이 먼저 뜸');
  ok(/띠 = 포제/.test(await page.textContent('#ovBody')) && /光 = 引經藥/.test(await page.textContent('#ovBody')) && /짝 = 七情/.test(await page.textContent('#ovBody')), '놀이법에 새 족보 셋');
  await page.keyboard.press('Enter');
  await idle(page);
  let s = await st(page);
  ok(s && s.hand.length === 10 && s.floor.length === 8 && s.stock === 20 && s.turn === 0 && s.six === YANG, '판이 깔림: 손패 10 · 바닥 8 · 더미 20 · 光 陽明');
  ok(await page.locator('#floor .card.show').count() === 8, '이름표 판: 바닥 패에 이름표');
  ok(await page.locator('#hand .card.show').count() === 0 && await page.locator('#hand .rb, #hand .lt').count() === 0, '손패에는 이름표도 띠 · 光도 없음');
  const exp = await page.evaluate(() => { const { G, D } = window.__yk, S = G.S; return { rb: S.floor.filter(c => D.herbs[c].p).length, lt: S.floor.filter(c => S.light[c]).length, hrb: S.hands[0].filter(c => D.herbs[c].p).length, hlt: S.hands[0].filter(c => S.light[c]).length }; });
  ok(await page.locator('#floor .card .rb').count() === exp.rb && await page.locator('#floor .card .lt').count() === exp.lt, `이름표 판: 바닥 패에 띠 ${exp.rb} · 光 ${exp.lt}`);
  ok(/陽明/.test(await page.textContent('#btnJok')) && /陽明/.test(await page.textContent('#msgRes')), '이번 판의 光을 알려 줌: ' + await page.textContent('#msgRes'));
  ok(await page.isDisabled('#btnPut'), '패를 고르기 전에는 「짝 없음」이 눌리지 않음');

  // 2. 이름표 잠깐 보기
  await page.click('#btnHelp');
  ok(await page.locator('#hand .card.show').count() === 10, '이름표 잠깐 보기: 손패 이름표가 보임');
  ok(await page.locator('#hand .card .rb').count() === exp.hrb && await page.locator('#hand .card .lt').count() === exp.hlt, `이름표 잠깐 보기: 손패의 띠 ${exp.hrb} · 光 ${exp.hlt}`);
  ok((await st(page)).helps === 2 && await page.isDisabled('#btnHelp'), '남은 횟수가 줄고 보는 동안은 다시 못 누름');

  // 3. 이번 판 족보 창
  await page.click('[data-act="groups"]');
  const gl = await page.locator('.glist div').count();
  ok(gl >= 12 && gl <= 14, '이번 판 족보 창: 약군 ' + gl + '가지');
  ok(await page.locator('.jok > div').count() === 4 && /陽明 引經藥 4장/.test(await page.textContent('.jok')) && /본초 족보.*같은 제법 3장.*같은 대분류/.test(await page.textContent('.jok')), '이번 판 족보 창: 光 · 띠 · 짝 · 본초 족보 네 칸');
  ok(await page.locator('#ovBody .m').count() === 0, '이번 판 족보 창은 약재 이름을 알려 주지 않음');
  await page.keyboard.press('Escape');
  ok(!(await st(page)).ov, 'Esc 로 닫힘');

  // 4. 헛손질: 약군도 띠도 光도 안 맞는 바닥 패를 짚는다
  const miss = await page.evaluate(() => { const { G, YK } = window.__yk, S = G.S; for (const c of S.hands[0]) { const t = S.floor.find(f => !YK.link(S, c, f)); if (t !== undefined) return { c, t }; } return null; });
  ok(!!miss, '짝이 아닌 바닥 패가 있음');
  let c = miss.c, t = miss.t;
  await page.click(`#hand .card[data-c="${c}"]`);
  ok((await st(page)).sel === c && await page.locator('#hand .card.sel').count() === 1, '손패를 고르면 떠오름');
  ok(/같은 약군 · 같은 빛깔 띠 · 光끼리/.test(await page.textContent('#msgAsk')), '짝이 되는 길 셋을 알려 줌');
  ok(!(await page.isDisabled('#btnPut')), '고른 뒤에는 「짝 없음 · 내려놓기」가 켜짐');
  await page.click(`#floor .card[data-c="${t}"]`);
  await idle(page);
  let s2 = await st(page);
  ok(/헛손질/.test(await page.textContent('#msgRes')), '헛손질 알림: ' + await page.textContent('#msgRes'));
  ok(s2.floor.includes(c) && s2.floor.includes(t) && !s2.hand.includes(c) && s2.piles[0] === 0, '헛손질한 손패는 바닥에 남고 아무것도 못 먹음');
  ok(s2.slips === 1 && s2.phase === 'flip', '헷갈린 것으로 적히고 뒤집기로 넘어감');
  ok(await page.locator(`#floor .card.show[data-c="${c}"]`).count() === 1, '헛손질한 패에는 이름표가 붙음');
  // 5. 뒤집은 패: 짝이 있는데 「짝 없음」을 누르면 알려 줌(짝이 없으면 그냥 내려감)
  const could = await page.evaluate(() => { const { G, YK } = window.__yk, S = G.S; return S.floor.filter(f => YK.link(S, S.flip, f)).length; });
  const res5 = await page.evaluate(() => { document.getElementById('btnPut').click(); return document.getElementById('msgRes').textContent; });   // 너구리가 두기 전에 읽는다
  await idle(page);
  ok(could ? /짝이 있었어|잘 피했어/.test(res5) : /짝이 없었어/.test(res5), '놓친 짝을 알려 줌: ' + res5);

  // 6. 나머지를 끝까지(스톱) → 끝 창
  let r = await playRound(page, {});
  s = r.s;
  ok(s.over && s.ov, '판이 끝나고 끝 창이 뜸');
  const endHead = await page.textContent('#ovBody h2');
  ok(/네가 났어|너구리가 났어|나가리/.test(endHead), '끝 창 제목: ' + endHead);
  ok(await page.locator('#ovBody .board .set').count() === gl, '끝 창에 이번 판 약군이 모두 펼쳐짐');
  ok(await page.locator('#ovBody .board .m').count() === 48, '끝 창에 마흔여덟 장이 모두');
  ok(/이번 판에 헷갈린 것/.test(await page.textContent('#ovBody')), '끝 창에 헷갈린 것이 나옴');
  const rev = await page.evaluate(() => { const { G, YK } = window.__yk, i = YK.roundInfo(G.S); return { dan: i.dan.map(x => x.length), pairs: i.good.length + i.bad.length }; });
  ok(await page.locator('#ovBody .rev').count() === 3, '끝 창에 光 · 띠 · 짝 세 묶음');
  ok(await page.locator('#ovBody .rev').nth(0).locator('li').count() === 2 && (await page.locator('#ovBody .rev').nth(0).textContent()).includes('위는 백승석권하면 갈증이 난다'), '끝 창: 두 經의 光과 외우는 말');
  ok(await page.locator('#ovBody .rev').nth(1).locator('.m').count() === rev.dan.reduce((a, b) => a + b, 0), '끝 창: 이번 판의 띠 ' + rev.dan.join(' · '));
  ok(await page.locator('#ovBody .rev').nth(2).locator('li').count() === rev.pairs, '끝 창: 이번 판의 짝 ' + rev.pairs);
  const db1 = await page.evaluate(() => window.__yk.db());
  ok(db1.rounds === 1 && db1.seen === true && db1.seen2 === true, '판 수가 적힘');
  const pay = await page.evaluate(() => window.__yk.YK.payout(window.__yk.G.S).pts);
  ok(db1.money === 50 + (s.winner === 0 ? pay : s.winner === 1 ? -pay : 0) || (db1.loans === 1 && db1.money === 50), '엽전이 오르내림: ' + db1.money);
  await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-end.png') });
  // 7. 다음 판(Enter) → 새 판, 놀이법은 다시 안 뜸
  await page.keyboard.press('Enter'); await idle(page);
  s = await st(page);
  ok(s && !s.over && s.hand.length >= 9 && !s.ov, '다음 판이 바로 시작됨');
  // 8. 그만 → 처음 화면, 기록 줄 · 저장
  await page.click('[data-act="quit"]');
  ok(await page.isVisible('#scrTitle h1') && /1판/.test(await page.textContent('#best')), '그만 → 처음 화면에 기록: ' + await page.textContent('#best'));
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('yakhwatu.v1')));
  ok(saved && saved.rounds === 1 && saved.money === db1.money && Object.keys(saved.it).length > 0, '브라우저에 저장됨');
  // 9. 덮은 판으로 바꾸기
  await page.click('[data-taste="1"]');
  ok(/이름표가 없어/.test(await page.textContent('#tasteNote')), '덮은 판 설명');
  await page.keyboard.press('Enter'); await idle(page);
  ok(await page.locator('#floor .card.show').count() === 0 && await page.locator('#floor .rb, #floor .lt').count() === 0, '덮은 판: 바닥 패에 이름표도 띠 · 光도 없음');
  ok(!(await st(page)).ov, '두 번째부터는 놀이법 없이 바로 시작');
  ok(page.errs.length === 0, '콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();

  // 9-1. 이전 판(족보가 늘기 전)을 해 본 사람: 놀이법이 「족보가 늘었어」로 한 번 뜨고, 光은 여섯 판에 여섯 六經이 한 번씩
  page = await open(browser, desk, 0, { v: 1, money: 37, rounds: 5, wins: 3, loans: 0, taste: 0, sound: false, seen: true, it: { '麻黃': [0, 2] } });
  ok(/엽전 37냥 · 5판 3승/.test(await page.textContent('#best')), '이전 기록이 그대로: ' + await page.textContent('#best'));
  await page.click('[data-act="start"]');
  ok(/족보가 늘었어/.test(await page.textContent('#ovBody h2')), '이전에 해 본 사람에게는 「족보가 늘었어」: ' + await page.textContent('#ovBody h2'));
  await page.keyboard.press('Enter'); await idle(page);
  const sixes = [(await st(page)).six];
  for (let i = 0; i < 5; i++) { await page.click('[data-act="quit"]'); await page.keyboard.press('Enter'); await idle(page); ok(!(await st(page)).ov, '놀이법은 다시 안 뜸'); sixes.push((await st(page)).six); }
  ok(new Set(sixes).size === 6, '여섯 판에 여섯 六經이 한 번씩: ' + sixes.join(' '));
  ok(page.errs.length === 0, '이전 기록: 콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();

  // 9-2. 독: 나쁜 짝의 한쪽을 먹은 채로 다른 쪽을 먹으면 알림이 뜨고 2점이 깎임
  page = await open(browser, desk, 777, FRESH, YANG);
  await page.keyboard.press('Enter'); await idle(page);
  const set = await page.evaluate(() => {
    const { G, D } = window.__yk, S = G.S;
    for (const pair of D.bad) {
      if (S.gOf[pair.a] === undefined || S.gOf[pair.b] === undefined) continue;
      const mate = S.members[S.gOf[pair.b]].find(c => c !== pair.b && c !== pair.a && !D.bad.some(x => (x.a === c || x.b === c)) && !D.good.some(x => (x.a === c || x.b === c)));
      if (mate !== undefined) return { a: pair.a, b: pair.b, mate, say: pair.say };
    }
    return null;
  });
  ok(!!set, '이 판에 나쁜 짝이 들어 있음');
  if (set) {
    // 독이 드는 짝뿐이면 일부러 안 먹고 내려놓아도 「놓쳤다」고 하지 않는다
    await stage(page, { pile: [set.a], floor: [set.b], hand: [set.mate], clear: true });
    await page.click(`#hand .card[data-c="${set.mate}"]`); await page.click('#btnPut'); await idle(page);
    const resD = await page.textContent('#msgRes');
    ok(/잘 피했어/.test(resD) && (await st(page)).slips === 0, '나쁜 짝을 피한 것은 놓친 것으로 치지 않음: ' + resD);
    await stage(page, { pile: [set.a], floor: [set.b], hand: [set.mate] });
    await page.click(`#hand .card[data-c="${set.mate}"]`);
    await page.click(`#floor .card[data-c="${set.b}"]`); await idle(page);
    const res = await page.textContent('#msgNews');
    ok(/독이 들었어|효능이 깎였어/.test(res), '독 알림: ' + res);
    const sc = await page.evaluate(() => window.__yk.YK.score(window.__yk.G.S, 0));
    ok(sc.bads.length === 1 && sc.items.some(i => i.kind === 'bad' && i.pts === -2), '나쁜 짝마다 2점이 깎임');
    ok(await page.locator('#pile0 .m .pb').count() === 2, '먹은 패에 붉은 꼬리표 두 장');
    await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-poison.png') });
  }
  ok(page.errs.length === 0, '독 검사: 콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();

  // 9-3. 띠끼리 · 光끼리 · 놓친 띠 짝 · 한 經의 光 다 모음
  const f1 = findSeed(YANG, S => { const cs = S.sets.reduce((a, x) => a.concat(x.cards), []), rb = cs.filter(h => D.herbs[h].p && !S.light[h]); for (const a of rb) for (const b of rb) if (a !== b && S.gOf[a] !== S.gOf[b] && cats(a).length === 1 && cats(b).length === 1 && cats(a)[0] === cats(b)[0] && !D.bad.some(y => [a, b].includes(y.a) || [a, b].includes(y.b))) { const third = rb.find(x => x !== a && x !== b && cats(x).includes(cats(a)[0])), d = rb.find(x => x !== a && x !== b && x !== third && S.gOf[x] !== S.gOf[a] && cats(x).includes(cats(a)[0])); if (third !== undefined && d !== undefined) return { a, b, third, d, ct: cats(a)[0] }; } return null; });
  ok(!!f1, '띠 넉 장이 같은 빛깔인 판을 찾음');
  page = await open(browser, desk, f1.seed, FRESH, YANG);
  await page.keyboard.press('Enter'); await idle(page);
  {
    const { a, b, third, d, ct } = f1.got;
    // 놓친 띠 짝: 같은 빛깔 띠가 바닥에 있는데 내려놓음
    await stage(page, { hand: [a], floor: [b], clear: true });
    await page.click(`#hand .card[data-c="${a}"]`); await page.click('#btnPut'); await idle(page);
    const resM = await page.textContent('#msgRes');
    ok(/띠 짝이 있었어/.test(resM) && resM.includes(YK.DAN[ct]) && (await st(page)).slips === 1, '놓친 띠 짝을 알려 줌: ' + resM);
    ok(await page.locator(`#floor .card.show[data-c="${a}"] .rb, #floor .card.show[data-c="${b}"] .rb`).count() === 2, '놓친 띠 짝의 두 패에 띠가 보임');
    await stage(page, { hand: [a, d], floor: [b], pile: [third] });
    await page.click(`#hand .card[data-c="${a}"]`); await page.click(`#floor .card[data-c="${b}"]`); await idle(page);
    const res = await page.textContent('#msgRes'), news = await page.textContent('#msgNews');
    ok(/띠끼리/.test(res) && res.includes(YK.DAN[ct]), '띠끼리 먹음: ' + res);
    ok(news.includes(YK.DAN[ct]) && /\+3/.test(news) && await page.locator(`#msgNews .nw.c${ct}`).count() >= 3, '같은 빛깔 석 장 +3 쪽지: ' + news);
    const sc = await page.evaluate(() => window.__yk.YK.score(window.__yk.G.S, 0));
    ok(sc.dan[ct] === 3 && sc.items.some(i => i.kind === 'dan' && i.pts === 3), '띠 석 장 3점');
    ok(await page.locator(`#pile0 .m i.c${ct}`).count() === 3, '먹은 패에 띠 꼬리표 셋');
    ok(await page.locator(`#myNote .dn.c${ct}`).textContent() === '3', '내 띠 수가 3으로');
    await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-dan.png') });
  }
  {
    const L = ['白芷', '升麻', '石膏', '葛根'].map(h => D.herbs.findIndex(x => x.h === h));
    // 놓친 光 짝
    await stage(page, { hand: [L[0]], floor: [L[1]], clear: true });
    await page.click(`#hand .card[data-c="${L[0]}"]`); await page.click('#btnPut'); await idle(page);
    const resL = await page.textContent('#msgRes');
    ok(/光 짝이 있었어/.test(resL) && /陽明/.test(resL), '놓친 光 짝을 알려 줌: ' + resL);
    await stage(page, { hand: [L[0], L[2]], floor: [L[1]], pile: [] });
    await page.click(`#hand .card[data-c="${L[0]}"]`); await page.click(`#floor .card[data-c="${L[1]}"]`); await idle(page);
    const res = await page.textContent('#msgRes');
    ok(/光끼리/.test(res) && /陽明/.test(res), '光끼리 먹음: ' + res);
    ok(await page.locator('#msgNews .nw.au').count() === 2 && (await page.textContent('#msgNews')).includes('手陽明大腸'), '光 쪽지에 經 이름: ' + await page.textContent('#msgNews'));
    ok(await page.locator('#pile0 .m.j').count() === 2, '먹은 패에 금테 두 장');
    await stage(page, { hand: [L[2]], floor: [L[3]] });
    await page.click(`#hand .card[data-c="${L[2]}"]`); await page.click(`#floor .card[data-c="${L[3]}"]`); await idle(page);
    const news = await page.textContent('#msgNews');
    ok(news.includes('手陽明大腸 光 다 모음') && news.includes('대장은 백승을 석권했다') && news.includes('足陽明胃 光 다 모음'), '한 經의 光을 다 모으면 덤과 외우는 말: ' + news);
    const sc = await page.evaluate(() => window.__yk.YK.score(window.__yk.G.S, 0));
    ok(sc.lights === 4 && sc.items.filter(i => i.kind === 'chan').length === 2, '光 넉 장 · 두 經 다 모음');
    await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-light.png') });
  }
  ok(page.errs.length === 0, '띠 · 光 검사: 콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();

  // 9-4. 좋은 짝: 麻黃을 먹은 채로 桂枝를 먹으면 相須 +2
  const f2 = findSeed(YANG, S => { const g = D.good.find(x => x.kind === '相須'); if (S.gOf[g.a] === undefined || S.gOf[g.b] === undefined) return null; const mate = S.members[S.gOf[g.b]].find(c => c !== g.a && c !== g.b && !S.light[c] && !D.bad.concat(D.good).some(x => x.a === c || x.b === c)); return mate === undefined ? null : { a: g.a, b: g.b, mate }; });
  ok(!!f2, '相須 짝이 든 판을 찾음');
  page = await open(browser, desk, f2.seed, FRESH, YANG);
  await page.keyboard.press('Enter'); await idle(page);
  await stage(page, { pile: [f2.got.a], floor: [f2.got.b], hand: [f2.got.mate] });
  await page.click(`#hand .card[data-c="${f2.got.mate}"]`); await page.click(`#floor .card[data-c="${f2.got.b}"]`); await idle(page);
  {
    const news = await page.textContent('#msgNews');
    ok(/좋은 짝/.test(news) && news.includes('相須') && /\+2/.test(news) && news.includes('효능이 비슷한 두 약'), '좋은 짝 쪽지: ' + news);
    ok(await page.locator('#pile0 .m .pg').count() === 2, '먹은 패에 풀빛 꼬리표 두 장');
    const sc = await page.evaluate(() => window.__yk.YK.score(window.__yk.G.S, 0));
    ok(sc.goods.length === 1 && sc.items.some(i => i.kind === 'good' && i.pts === 2), '좋은 짝 +2');
    await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-good.png') });
  }
  ok(page.errs.length === 0, '좋은 짝 검사: 콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();

  // 10. 여러 판을 자판으로(숫자 · G · S · Enter) 끝까지: 고를 부르는 판도 본다
  let goRounds = 0, ends = { me: 0, op: 0, none: 0 };
  for (let i = 0; i < 12; i++) {
    page = await open(browser, desk, 1000 + i * 7919, { ...FRESH, taste: i % 2 }, i % 6);
    await page.keyboard.press('Enter'); await idle(page);
    r = await playRound(page, { key: true, go: i % 3 === 0 ? 2 : 0 });
    if (r.s.goes[0] > 0) goRounds++;
    ends[r.s.winner === 0 ? 'me' : r.s.winner === 1 ? 'op' : 'none']++;
    const d = await page.evaluate(() => window.__yk.db());
    const p = await page.evaluate(() => window.__yk.YK.payout(window.__yk.G.S));
    ok(d.rounds === 1 && (d.money === 50 + (r.s.winner === 0 ? p.pts : r.s.winner === 1 ? -p.pts : 0) || d.loans === 1), `판 ${i}: 엽전 ${d.money} (${p.lines.join(' · ')})`);
    ok(r.s.piles[0] + r.s.piles[1] <= 48, '먹은 패가 48장을 넘지 않음');
    ok(await page.locator('#ovBody .board .m').count() === 48 && await page.locator('#ovBody .rev').count() === 3, `판 ${i}: 끝 창이 다 그려짐`);
    ok(page.errs.length === 0, `판 ${i}: 콘솔 오류 없음: ` + page.errs.join(' | '));
    if (i === 0) await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-end-key.png') });
    await page.context().close();
  }
  ok(goRounds >= 1, '고를 부른 판이 있음: ' + goRounds);
  console.log('  열두 판(다 아는 사람): 내가 남 ' + ends.me + ' · 너구리가 남 ' + ends.op + ' · 나가리 ' + ends.none + ' · 고 부른 판 ' + goRounds);

  // 11. 휴대폰 화면: 옆으로 넘치지 않고 손패 · 단추가 화면 안에 있음, 한 판 끝까지
  page = await open(browser, { ...devices['iPhone 14'] }, 4242, FRESH, YANG);
  await page.tap('[data-act="book"]');
  for (const tab of [0, 1, 2]) { await page.tap(`[data-book="${tab}"]`); const w = await page.evaluate(() => { const b = document.getElementById('ovBody'); return { sw: b.scrollWidth, cw: b.clientWidth, right: Math.max(...[...b.querySelectorAll('.bk > div, .rev li')].map(e => e.getBoundingClientRect().right)), vw: innerWidth }; }); ok(w.sw <= w.cw && w.right <= w.vw, `휴대폰: 족보 표 ${tab} 가 옆으로 안 넘침 ` + JSON.stringify(w)); }
  await page.tap('#ovBody [data-act="close"]');
  await page.tap('[data-act="start"]'); await idle(page);
  const geo = await page.evaluate(() => { const vw = innerWidth, vh = innerHeight; const r = s => [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect()); const inside = b => b.left >= -0.5 && b.right <= vw + 0.5 && b.top >= -0.5 && b.bottom <= vh + 0.5; return { vw, vh, sw: document.documentElement.scrollWidth, hand: r('#hand .card').every(inside), floor: r('#floor .card').every(inside), acts: r('#acts button').every(inside), hud: r('#hud button').every(inside), who: r('.who .pts, .who .nt').every(inside), cw: r('#hand .card')[0].width }; });
  ok(geo.sw <= geo.vw, '휴대폰: 옆으로 안 넘침 ' + geo.sw + ' ≤ ' + geo.vw);
  ok(geo.hand && geo.floor && geo.acts && geo.hud && geo.who, '휴대폰: 손패 · 바닥 · 단추 · 점수가 화면 안 ' + JSON.stringify(geo));
  ok(geo.cw >= 44, '휴대폰: 패 너비 ' + geo.cw.toFixed(0) + 'px');
  await page.tap('#btnHelp');
  const marks = await page.evaluate(() => { const bad = []; document.querySelectorAll('#hand .card, #floor .card').forEach(card => { const cb = card.getBoundingClientRect(); card.querySelectorAll('.rb u, .lt, em').forEach(e => { const b = e.getBoundingClientRect(); if (b.left < cb.left - 0.5 || b.right > cb.right + 0.5 || e.scrollWidth > e.clientWidth + 1) bad.push(card.textContent + ' ' + e.className); }); }); return bad; });
  ok(marks.length === 0, '휴대폰: 띠 · 光 · 이름표가 패 안에 들어감 ' + marks.join(' | '));
  await page.tap('#btnJok');
  ok(await page.evaluate(() => { const b = document.getElementById('ovBody'); return b.scrollWidth <= b.clientWidth && b.getBoundingClientRect().right <= innerWidth; }), '휴대폰: 이번 판 족보 창이 옆으로 안 넘침');
  await page.tap('#ovBody [data-act="close"]');
  await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-phone-game.png') });
  let worst = 0, chips = 0;
  await page.evaluate(() => { window.__worst = 0; new MutationObserver(() => { const h = document.getElementById('hand').getBoundingClientRect(), a = document.getElementById('acts').getBoundingClientRect(); window.__worst = Math.max(window.__worst, a.bottom - innerHeight, h.bottom - innerHeight); window.__chips = Math.max(window.__chips || 0, document.querySelectorAll('#msgNews .nw').length); }).observe(document.getElementById('msg'), { childList: true, subtree: true }); });
  r = await playRound(page, { go: 1 });
  worst = await page.evaluate(() => window.__worst); chips = await page.evaluate(() => window.__chips);
  ok(worst <= 0.5, `휴대폰: 쪽지가 여럿 떠도(가장 많을 때 ${chips}개) 손패와 단추가 화면 밖으로 안 밀림 (${worst.toFixed(1)}px)`);
  ok(r.s.over && r.s.ov, '휴대폰: 판이 끝까지 감');
  const fits = await page.evaluate(() => { const b = document.getElementById('ovBody').getBoundingClientRect(), body = document.getElementById('ovBody'); return b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight + 0.5 && body.scrollWidth <= body.clientWidth; });
  ok(fits, '휴대폰: 끝 창이 화면 안');
  await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-phone-end.png') });
  await require('../../kit/test/rec.cjs')(page, 'hwatu', ok, { done: true, right: true, shown: true, hint: '이름표 보기' });
  ok(page.errs.length === 0, '휴대폰: 콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();

  // 12. 약군 이름표의 크기: 창 크기마다 글자가 이만큼은 크고, 45 약군 모두 패 안에 들어가며, 약재 이름 · 독음이 띠 · 이름표에 안 가림
  for (const [w, h, em] of [[1920, 1080, 27], [1512, 860, 21], [1280, 640, 16], [1024, 768, 18], [844, 390, 10], [390, 844, 18], [390, 664, 13]]) {
    page = await open(browser, { viewport: { width: w, height: h } }, 4242, FRESH, YANG);
    await page.click('[data-act="start"]'); await idle(page);
    const px = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#floor .card.show em:not(.lg)')).fontSize));
    ok(px >= em, `${w}×${h}: 약군 이름표 ${px.toFixed(1)}px (적어도 ${em})`);
    ok(await page.evaluate(() => { const b = document.getElementById('table').getBoundingClientRect(); return [...document.querySelectorAll('#floor .card')].every(e => { const r = e.getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && r.right <= innerWidth; }) && document.getElementById('acts').getBoundingClientRect().bottom <= innerHeight + .5; }), `${w}×${h}: 바닥 패와 단추가 모두 보임`);
    const bad = await page.evaluate(() => {
      const { G, D, cardHtml } = window.__yk, fl = document.getElementById('floor'), out = [], g0 = G.S.gOf, l0 = G.S.light;
      const box = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
      G.S.gOf = Object.fromEntries(D.herbs.map((x, c) => [c, x.g[0]]));
      fl.innerHTML = D.herbs.map((x, c) => cardHtml(c, { show: true })).join('');
      fl.querySelectorAll('.card').forEach(card => {
        const cb = card.getBoundingClientRect(), em = card.querySelector('em'), eb = em.getBoundingClientRect(), rb = card.querySelector('.rb'), b = card.querySelector('b').getBoundingClientRect(), i = card.querySelector('i').getBoundingClientRect(), fs = parseFloat(getComputedStyle(card.querySelector('b')).fontSize);
        const say = m => out.push(card.textContent + ': ' + m);
        em.querySelectorAll('span').forEach(s => { const r = box(s); if (r.left < cb.left || r.right > cb.right) say('이름표가 옆으로 넘침'); });
        if ([...em.children].reduce((a, s) => a + s.offsetHeight, 0) > em.clientHeight + 1) say('이름표가 위아래로 넘침');
        const nb = box(card.querySelector('b')); if (nb.left < cb.left || nb.right > cb.right) say('약재 이름이 옆으로 넘침');
        if (b.top < (rb ? rb.getBoundingClientRect().bottom : cb.top) - fs * .1) say('약재 이름이 띠에 가림');
        if (i.bottom > eb.top + 1.5) say('독음이 이름표에 가림 ' + (i.bottom - eb.top).toFixed(1));
      });
      G.S.gOf = g0; G.S.light = l0; return { n: fl.children.length, out };
    });
    ok(bad.n === D.herbs.length && bad.out.length === 0, `${w}×${h}: 패 ${bad.n}장의 글자가 서로 안 가림 ${bad.out.length} ` + bad.out.slice(0, 4).join(' | '));
    ok(page.errs.length === 0, `${w}×${h}: 콘솔 오류 없음: ` + page.errs.join(' | '));
    await page.context().close();
  }

  // 13. 넷이: 첫 화면에서 고르기 → 판(손패 5 · 바닥 8 · 더미 20 · 거간 칸 셋) → 한 바퀴 → 끝까지 · 정산
  page = await open(browser, desk, 4242, Object.assign({}, FRESH, { money: 120 }), YANG);
  ok(await page.locator('#modes [data-mode]').count() === 2 && await page.getAttribute('#modes .on', 'data-mode') === '2', '첫 화면: 사람 고르기(둘이가 켜져 있음)');
  await page.click('[data-mode="4"]');
  ok(await page.evaluate(() => window.__yk.db().mode) === 4 && await page.getAttribute('#modes .on', 'data-mode') === '4' && /거간 셋/.test(await page.textContent('#tasteNote')), '넷이를 고름: ' + await page.textContent('#tasteNote'));
  await page.click('[data-act="start"]'); await idle(page);
  const four = () => page.evaluate(() => { const { G } = window.__yk, S = G.S; return { n: S.n, hands: S.hands.map(h => h.length), floor: S.floor.length, stock: S.stock.length, goMin: S.R.goMin, turn: S.turn, turnNo: S.turnNo, over: S.over, ov: !document.getElementById('ov').hidden, room: S.room, unit: S.unit }; });
  let f = await four();
  ok(f.n === 4 && f.hands.join() === '5,5,5,5' && f.floor === 8 && f.stock === 20 && f.goMin === 4 && f.turn === 0, '넷이: 손패 5 × 4 · 바닥 8 · 더미 20 · 4점부터 고 · 스톱');
  ok((await page.locator('#opps .side.op:not([hidden]) .who b').allTextContents()).join() === '너구리 거간,여우 거간,오소리 거간' && await page.evaluate(() => document.body.classList.contains('n4')), '넷이: 거간 칸 셋(너구리 · 여우 · 오소리)');
  ok(await page.locator('#hand .card').count() === 5 && await page.locator('#floor .card.show').count() === 8, '넷이: 손패 다섯 장 · 바닥 여덟 장에 이름표');
  const lay = () => page.evaluate(() => { const b = [...document.querySelectorAll('#opps .side.op:not([hidden])')].map(e => e.getBoundingClientRect()), hud = document.getElementById('hud').getBoundingClientRect(), tb = document.getElementById('table').getBoundingClientRect(); return { row: b.every(x => Math.abs(x.top - b[0].top) < 1 && x.width > 90), apart: b.every((x, i) => !i || x.left >= b[i - 1].right - .5), inside: b.every(x => x.left >= -.5 && x.right <= innerWidth + .5 && x.top >= hud.bottom - 1 && x.bottom <= tb.top + 1), sw: document.documentElement.scrollWidth, vw: innerWidth, acts: document.getElementById('acts').getBoundingClientRect().bottom <= innerHeight + .5, clip: [...document.querySelectorAll('#opps .who .pts')].filter(e => e.offsetParent).every(e => e.getBoundingClientRect().right <= e.closest('.side').getBoundingClientRect().right + .5) }; });
  let g4 = await lay();
  ok(g4.row && g4.apart && g4.inside && g4.sw <= g4.vw && g4.acts && g4.clip, '넷이: 거간 칸 셋이 한 줄에 나란히, 화면 안 ' + JSON.stringify(g4));
  ok(await page.evaluate(() => document.getElementById('mine').classList.contains('turn') && !document.querySelector('#opps .turn')), '넷이: 내 차례에는 내 칸에 테두리');
  await move(page); f = await four();
  if (!f.over && !f.ov) ok(f.turnNo === 4 && f.turn === 0 && f.hands.join() === '4,4,4,4' && f.stock === 16, '넷이: 내가 두면 거간 셋이 차례로 두고 다시 내 차례 ' + JSON.stringify(f));
  await page.click('#btnJok');
  ok(/나 \d+ · 너구리 \d+ · 여우 \d+ · 오소리 \d+/.test(await page.textContent('#ovBody .glist')), '넷이: 이번 판 족보 창에 네 사람의 장 수');
  await page.click('#ovBody [data-act="close"]');
  await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-four.png') });
  r = await playRound(page);
  const head4 = await page.textContent('#ovBody h2');
  ok(/네가 났어|너구리가 났어|여우가 났어|오소리가 났어|나가리/.test(head4), '넷이: 끝 창 제목: ' + head4);
  ok(await page.locator('#ovBody .tally > div').count() === 4 && await page.locator('#ovBody .legend .m').count() === 4 && await page.locator('#ovBody .board .m').count() === 48, '넷이: 끝 창에 네 사람의 점수 · 먹은 사람 빛깔 넷 · 마흔여덟 장');
  const pay4 = await page.evaluate(() => window.__yk.YK.payout(window.__yk.G.S)), dbn = await page.evaluate(() => window.__yk.db());
  ok(pay4.coins.reduce((a, b) => a + b, 0) === 0 && (dbn.money === 120 + pay4.coins[0] || dbn.loans === 1), `넷이: 엽전 120 → ${dbn.money} (${pay4.lines.join(' · ')})`);
  ok(r.s.winner !== 0 || (pay4.coins[0] === pay4.each.reduce((a, b) => a + b, 0) && pay4.each.every((x, i) => i === 0 || x === pay4.base * (pay4.bak[i].light ? 2 : 1) * (pay4.bak[i].pile ? 2 : 1) * (r.s.goes && r.s.goes[i] > 0 ? 2 : 1) || x >= pay4.base) && new RegExp('\\+' + pay4.coins[0] + '냥').test(head4)), '넷이: 내가 나면 셋에게서 받음(박을 쓴 사람은 두 배)');
  const rows4 = await page.evaluate(() => ST.all());
  ok(rows4.some(x => x.side === 'hwatu' && x.mode === '넷이' && x.level === '난전' && x.outcome), '넷이: 플레이 통계에 「넷이 · 난전」 판으로 남음');
  ok(page.errs.length === 0, '넷이: 콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();
  page = await open(browser, { ...devices['iPhone 14'] }, 4242, Object.assign({}, FRESH, { mode: 4 }), YANG);
  const tv = await page.evaluate(() => { const t = document.getElementById('scrTitle'), top = t.querySelector('.deco').getBoundingClientRect().top; return { top, sw: document.documentElement.scrollWidth, vw: innerWidth }; });
  ok(tv.top >= 0 && tv.sw <= tv.vw, '휴대폰 첫 화면: 길어져도 맨 위부터 보이고 옆으로 안 넘침 ' + JSON.stringify(tv));
  await page.tap('[data-act="start"]'); await idle(page);
  g4 = await lay();
  ok(g4.row && g4.apart && g4.inside && g4.sw <= g4.vw && g4.acts && g4.clip, '휴대폰 · 넷이: 거간 칸 셋이 한 줄에, 손패와 단추가 화면 안 ' + JSON.stringify(g4));
  ok(await page.evaluate(() => [...document.querySelectorAll('#hand .card, #floor .card')].every(e => { const b = e.getBoundingClientRect(); return b.left >= -.5 && b.right <= innerWidth + .5 && b.bottom <= innerHeight + .5; })), '휴대폰 · 넷이: 손패 · 바닥 패가 화면 안');
  await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-four-phone.png') });
  r = await playRound(page);
  ok(r.s.over && r.s.ov && await page.evaluate(() => { const b = document.getElementById('ovBody'); return b.scrollWidth <= b.clientWidth && b.getBoundingClientRect().right <= innerWidth; }), '휴대폰 · 넷이: 판이 끝까지 가고 끝 창이 옆으로 안 넘침');
  ok(page.errs.length === 0, '휴대폰 · 넷이: 콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();

  // 14. 자리: 가진 엽전으로 열리고 · 점당 엽전과 거간 솜씨가 달라지고 · 모자라면 내려가고 · 다시 모으면 돌아간다
  page = await open(browser, desk, 4242, Object.assign({}, FRESH, { money: 1730, rounds: 31, wins: 19, room: 2 }), YANG);
  ok(await page.locator('#rooms [data-room]').count() === 5 && (await page.locator('#rooms [data-room]:disabled').evaluateAll(a => a.map(e => e.dataset.room))).join() === '3,4' && await page.getAttribute('#rooms .on', 'data-room') === '2', '자리: 다섯 자리 · 1,730냥이면 객주까지 열리고 도가 · 감영은 닫힘');
  ok(/감영 500냥/.test(await page.textContent('[data-room="4"]')) && /30,000냥부터/.test(await page.textContent('[data-room="4"]')), '자리: 다섯째 자리 감영(점당 500냥 · 30,000냥부터): ' + await page.textContent('[data-room="4"]'));
  ok(await page.evaluate(() => { const r = document.getElementById('rooms'); return r.scrollWidth <= r.clientWidth + 1 && document.documentElement.scrollWidth <= window.innerWidth; }), '자리: 다섯 단추가 옆으로 넘치지 않음');
  ok(/6,000냥부터/.test(await page.textContent('[data-room="3"]')) && /6,000냥/.test(await page.textContent('#roomNote')) && /엽전 1,730냥 · 31판 19승/.test(await page.textContent('#best')), '자리: 다음 자리가 열리는 엽전을 알려 줌: ' + await page.textContent('#roomNote'));
  await page.click('[data-room="1"]');
  ok(await page.evaluate(() => window.__yk.db().room) === 1 && await page.getAttribute('#rooms .on', 'data-room') === '1', '자리: 약전 골목을 고름');
  await page.click('[data-act="start"]'); await idle(page);
  let rm = await page.evaluate(() => { const S = window.__yk.G.S; return { room: S.room, unit: S.unit, skill: S.skill, skill2: S.skill2, wit: S.wit, hud: document.getElementById('hudStake').textContent, money: document.getElementById('hudMoney').textContent }; });
  ok(rm.room === 1 && rm.unit === 5 && Math.abs(rm.skill - .772) < 1e-9 && Math.abs(rm.skill2 - .601) < 1e-9 && rm.wit === .43 && /약전 골목 · 점당 5냥/.test(rm.hud) && /1,730냥/.test(rm.money), '자리: 약전 골목 판(점당 5냥 · 거간 솜씨 .772 / .601 · 꾀 .43) ' + JSON.stringify(rm));
  // 판을 이 결과로 끝낸다: who 가 한 약군을 다 모아 났다
  const finish = (who, money, pick) => page.evaluate(([who, money, pick]) => {
    const { G, YK, db, ovEnd } = window.__yk, S = G.S, set = S.sets.find(x => x.cards.length === 4).cards;
    [S.stock, S.floor].concat(S.hands, S.piles).forEach(a => { for (let i = a.length - 1; i >= 0; i--) if (set.includes(a[i])) a.splice(i, 1); });
    S.piles.forEach(p => { p.length = 0; }); S.piles[who].push(...set);
    ['shakes', 'goes', 'fines', 'mission'].forEach(k => { S[k] = S[k].map(() => 0); });      // 거간이 먼저 두다 흔들었거나 고를 불렀어도 이 결과만 남긴다
    db().money = money; if (pick !== null) db().room = pick;
    YK.end(S, who); G.run++; ovEnd();
    const p = YK.payout(S), o = document.getElementById('ovBody');
    return { coins: p.coins, base: p.base, money: db().money, loans: db().loans, head: o.querySelector('h2').textContent, note: (o.querySelector('.roomup') || {}).textContent || '', up: !!o.querySelector('[data-act="up"]'), text: o.textContent };
  }, [who, money, pick === undefined ? null : pick]);
  const nextRound = async () => { await page.click('#ovBody [data-act="start"]'); await idle(page); return page.evaluate(() => { const S = window.__yk.G.S; return { room: S.room, unit: S.unit, pick: window.__yk.db().room }; }); };
  let e = await finish(1, 303);
  ok(e.base === 3 && e.coins.join() === '-15,15' && e.money === 288 && /너구리가 났어 · −15냥/.test(e.head) && /점당 5냥/.test(e.text), '자리: 약전 골목에서 3점을 지면 15냥을 냄 ' + e.head);
  ok(/300냥 아래/.test(e.note) && /난전/.test(e.note) && !e.up, '자리: 300냥 아래로 내려가면 다음 판은 난전이라고 알림: ' + e.note);
  rm = await nextRound(); ok(rm.room === 0 && rm.unit === 1 && rm.pick === 1, '자리: 다음 판은 난전(점당 1냥) · 골라 둔 자리는 그대로');
  e = await finish(0, 298);
  ok(e.coins.join() === '3,-3' && e.money === 301 && /네가 났어 · \+3냥/.test(e.head) && /다시/.test(e.note) && /약전 골목/.test(e.note) && !e.up, '자리: 다시 300냥을 넘기면 골라 둔 약전 골목으로 돌아간다고 알림: ' + e.note);
  rm = await nextRound(); ok(rm.room === 1 && rm.unit === 5, '자리: 다음 판은 다시 약전 골목');
  e = await finish(0, 1490);
  ok(e.money === 1505 && /객주/.test(e.note) && /열렸어/.test(e.note) && e.up, '자리: 1,500냥을 넘기면 객주가 열렸다고 알리고 옮기기 단추가 뜸: ' + e.note);
  rm = await nextRound(); ok(rm.room === 1 && rm.pick === 1, '자리: 「다음 판」을 누르면 있던 자리에서 계속');
  e = await finish(0, 1600); ok(!e.up && !e.note, '자리: 이미 열린 자리는 다시 알리지 않음');
  rm = await nextRound();
  e = await finish(0, 5990);
  ok(e.money === 6005 && /도가/.test(e.note) && e.up, '자리: 6,000냥을 넘기면 도가가 열림');
  await page.click('#ovBody [data-act="up"]'); await idle(page);
  const seat = () => page.evaluate(() => { const S = window.__yk.G.S; return { room: S.room, unit: S.unit, pick: window.__yk.db().room, skill: S.skill, skill2: S.skill2, wit: S.wit, hud: document.getElementById('hudStake').textContent }; });
  rm = await seat();
  ok(rm.room === 3 && rm.unit === 100 && rm.pick === 3 && Math.abs(rm.skill - .944) < 1e-9 && rm.wit === .86 && /도가 · 점당 100냥/.test(rm.hud), '자리: 옮기기를 누르면 도가(점당 100냥)에서 새 판 ' + JSON.stringify(rm));
  // 다섯째 자리 감영: 30,000냥에 열리고, 거간이 모든 패를 알고 늘 수를 읽는다
  e = await finish(0, 29900);
  ok(e.money === 30200 && /감영/.test(e.note) && /열렸어/.test(e.note) && e.up, '자리: 30,000냥을 넘기면 감영이 열림: ' + e.note);
  await page.click('#ovBody [data-act="up"]'); await idle(page);
  rm = await seat();
  ok(rm.room === 4 && rm.unit === 500 && rm.pick === 4 && rm.skill === 1 && rm.skill2 === 1 && rm.wit === 1 && /감영 · 점당 500냥/.test(rm.hud), '자리: 감영(점당 500냥 · 거간이 모든 패를 앎 · 늘 수를 읽음) ' + JSON.stringify(rm));
  e = await finish(1, 30200);
  ok(e.coins[0] === -1500 && e.money === 28700 && /도가/.test(e.note), '자리: 감영에서 3점을 지면 1,500냥 · 도가로 내려감: ' + e.note);
  rm = await nextRound(); ok(rm.room === 3 && rm.unit === 100 && rm.pick === 4, '자리: 다음 판은 도가 · 골라 둔 자리는 감영 그대로');
  e = await finish(1, 6005);
  ok(e.coins[0] === -300 && e.money === 5705 && /객주/.test(e.note), '자리: 도가에서 3점을 지면 300냥 · 객주로 내려감: ' + e.note);
  rm = await nextRound(); ok(rm.room === 2 && rm.unit === 20, '자리: 다음 판은 객주');
  e = await finish(1, 40);
  ok(e.money === 50 && e.loans === 1 && /꿔 줬어/.test(e.text) && /난전/.test(e.note), '자리: 밑천이 떨어지면 50냥을 꾸고 난전으로');
  await page.click('#ovBody [data-act="title"]');
  ok((await page.locator('#rooms [data-room]:disabled').count()) === 4 && await page.getAttribute('#rooms .on', 'data-room') === '0', '자리: 처음 화면에 난전만 열려 있음');
  // 묶은 파일(index.html) 안에서도 수를 읽는 거간이 돈다: 감영에서 다 아는 가상 플레이어와 서른 판. 한 수를 고르는 데 걸리는 시간도 본다(느려지면 차례가 굼떠 보인다)
  const sim = await page.evaluate(() => {
    const { YK, D } = window.__yk, t0 = performance.now(); let w = 0, l = 0, turns = 0, go = 0;
    for (let i = 0; i < 30; i++) { const S = YK.autoRound(D, 880 + i * 7, { room: 4, know: 1, know2: 1, wit: 1, first: i % 2 }); turns += S.turnNo; go = Math.max(go, S.goes[1]); if (S.winner === 0) w++; else if (S.winner > 0) l++; }
    return { w, l, go, ms: (performance.now() - t0) / turns };
  });
  ok(sim.w + sim.l >= 27 && sim.w >= 7 && sim.l >= 7 && sim.go <= 3 && sim.ms < 25, `감영: 다 아는 사람과 거간이 서른 판을 비슷하게 나눠 가짐(${sim.w} 대 ${sim.l}) · 고는 세 번까지 · 한 차례에 ${sim.ms.toFixed(1)}ms`);
  ok(page.errs.length === 0, '자리: 콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();

  // 15. 약재 장부: 기록 → 첫 화면의 한 줄 · 장부 창 · 다음 판의 패
  const nowMin = Math.floor(Date.now() / 60000), H = i => D.herbs[i].h;
  const book = {}; book[H(0)] = [3, 0, 0, 0, nowMin - 10]; book[H(1)] = [0, 0, 1, 0, 0]; book[H(2)] = [0, 2, 0, 0, 0]; book[H(3)] = [0, 0, 0, 2, 0]; book[H(4)] = [2, 3];
  page = await open(browser, desk, 4242, Object.assign({}, FRESH, { it: book, ledAt: Date.now() }), YANG);
  ok(/약재 387가지 가운데 혼자 이어 본 것 1 · 아직 못 이은 것 2 · 틀린 것이 남은 것 2/.test(await page.textContent('#ledNote')), '장부: 첫 화면의 한 줄: ' + await page.textContent('#ledNote'));
  const nd = await page.evaluate(() => window.__yk.need());
  ok(Math.abs(nd[H(0)] + .75) < .01 && Math.abs(nd[H(1)] - .6) < 1e-9 && nd[H(2)] === 2 && Math.abs(nd[H(3)] - .5) < 1e-9 && nd[H(4)] === 2 && Object.keys(nd).length === 5, '장부: 세 번 혼자 이은 약재는 덜(−.75 = 넷에 한 번꼴) · 못 이은 약재 · 틀린 약재는 더 ' + JSON.stringify(nd));
  await page.click('[data-act="ledger"]');
  ok(/약재 장부/.test(await page.textContent('#ovBody h2')) && /1\/387/.test(await page.textContent('#ovBody h2')), '장부 창 제목: ' + await page.textContent('#ovBody h2'));
  ok(await page.locator('#ovBody .bk.led > div').count() === D.groups.length && await page.locator('#ovBody .bk.led .m').count() === D.groups.reduce((a, g) => a + g.herbs.length, 0), '장부 창: 약군 ' + D.groups.length + ' · 약재 자리 ' + D.groups.reduce((a, g) => a + g.herbs.length, 0));
  const leg = (await page.locator('#ovBody .legend .m').allTextContents()).map(t => +t.replace(/\D+/g, ''));
  ok(leg.length === 5 && leg.join() === '1,1,1,2,382', '장부 창: 다섯 갈래의 수 ' + leg.join(' · '));
  const cls = await page.evaluate(names => names.map(nm => { const e = [...document.querySelectorAll('#ovBody .bk.led .m')].find(x => x.firstChild.textContent === nm); return e ? e.className.replace('m ld-', '') : '-'; }), [0, 1, 2, 3, 4, 5].map(H));
  ok(cls.join() === 'solo,help,slip,open,slip,none', '장부 창: 약재마다의 빛깔 ' + cls.join(' · '));
  ok(await page.evaluate(() => { const b = document.getElementById('ovBody'); return b.scrollWidth <= b.clientWidth; }), '장부 창: 옆으로 안 넘침');
  await page.screenshot({ path: path.resolve(__dirname, '../shots/ui-ledger.png') });
  await page.keyboard.press('Escape'); ok(await page.isHidden('#ov'), '장부 창이 닫힘');
  await page.context().close();
  // 덜 이은 약재가 많으면 판마다 석 장(넷이는 두 장)이 짝과 함께 내 앞에 놓인다
  const many = {}; D.herbs.forEach((h, i) => { if (i % 2) many[h.h] = [0, 0, 0, 2, 0]; });
  for (const mode of [2, 4]) {
    page = await open(browser, desk, 4242, Object.assign({}, FRESH, { it: many, ledAt: Date.now(), mode }), YANG);
    await page.click('[data-act="start"]'); await idle(page);
    const fc = await page.evaluate(() => { const { G, D, need } = window.__yk, S = G.S, nd = need(); return { n: S.focus.length, ok: S.focus.every(c => { const h = S.hands[0].includes(c), across = h ? S.floor : S.hands[0]; return nd[D.herbs[c].h] > 0 && (h || S.floor.includes(c)) && across.some(x => x !== c && S.gOf[x] === S.gOf[c]); }), msg: document.getElementById('msgRes').textContent, hand: S.hands[0].length, floor: S.floor.length, stock: S.stock.length }; });
    ok(fc.n === (mode === 2 ? 3 : 2) && fc.ok && new RegExp('덜 이은 약재 ' + fc.n + '장').test(fc.msg) && fc.hand === (mode === 2 ? 10 : 5) && fc.floor === 8 && fc.stock === 20, `장부 · ${mode}명: 덜 이은 약재 ${fc.n}장이 짝과 마주 놓임: ` + fc.msg);
    ok(page.errs.length === 0, '장부 판: 콘솔 오류 없음: ' + page.errs.join(' | '));
    await page.context().close();
  }
  // 판을 치면 장부에 쌓인다: 혼자 이은 것 · 깔렸는데 못 이은 것 · 처음 이은 약재
  page = await open(browser, desk, 4242, FRESH, YANG);
  ok(await page.textContent('#ledNote') === '', '장부: 기록이 없으면 첫 화면에 줄이 없음');
  await page.click('[data-act="start"]'); await idle(page);
  r = await playRound(page);
  let led = await page.evaluate(() => { const { G, D, db } = window.__yk, S = G.S, it = db().it, mine = new Set(S.piles[0].map(c => D.herbs[c].h)); const ks = Object.keys(it); return { n: ks.length, five: ks.every(k => it[k].length === 5), solo: ks.filter(k => it[k][0] > 0), timed: ks.filter(k => it[k][0] > 0).every(k => it[k][4] > 0), open: ks.filter(k => it[k][3] > 0), openMine: ks.filter(k => it[k][3] > 0 && mine.has(k)).length, firsts: document.querySelectorAll('#ovBody .firsts .m').length, ledAt: db().ledAt, pile: S.piles[0].length }; });
  ok(led.five && led.solo.length >= 2 && led.timed && led.firsts === led.solo.length && led.ledAt > 0, `장부: 혼자 이은 약재 ${led.solo.length}가지가 때와 함께 적히고 끝 창에 「처음 혼자 이은 약재」로 보임`);
  ok(led.open.length >= 1 && led.openMine === 0, `장부: 내 앞에 깔렸는데 못 먹은 약재 ${led.open.length}가지가 적힘(내가 먹은 패는 아님)`);
  await page.click('#ovBody [data-act="title"]');
  ok(new RegExp('혼자 이어 본 것 ' + led.solo.length + ' · 아직 못 이은 것 ' + led.open.length).test(await page.textContent('#ledNote')), '장부: 처음 화면의 한 줄이 판의 기록대로: ' + await page.textContent('#ledNote'));
  // 16. 플레이 통계 읽어 오기: 저장이 지워져도 통계(IndexedDB)에 쌓인 판으로 장부가 되살아난다
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => Object.keys(window.__yk.db().it).length > 0, null, { timeout: 5000 });
  const back = await page.evaluate(() => { const it = window.__yk.db().it; return { solo: Object.keys(it).filter(k => it[k][0] > 0), timed: Object.keys(it).filter(k => it[k][0] > 0).every(k => it[k][4] > 0), note: document.getElementById('ledNote').textContent, ledAt: window.__yk.db().ledAt }; });
  ok(back.solo.length === led.solo.length && led.solo.every(k => back.solo.includes(k)) && back.timed && back.ledAt > 0, `통계 읽기: 혼자 이은 약재 ${back.solo.length}가지가 통계에서 되살아남`);
  ok(new RegExp('혼자 이어 본 것 ' + led.solo.length).test(back.note), '통계 읽기: 처음 화면의 한 줄도 다시 그려짐: ' + back.note);
  // 같은 기록을 두 번 세지 않고, 그 뒤의 기록만 더한다 · 다른 게임의 기록과 없는 약재는 버린다
  const ab = await page.evaluate(([a, b, c]) => {
    const { absorb, db } = window.__yk, t = Date.now(), it = db().it, was = JSON.stringify(it), base = (it[a] || [0])[0];
    const old = absorb([{ side: 'hwatu', events: [{ kind: 'quiz', at: t - 60000, direct: ['g/' + a], help: [], errors: [] }] }]), same = JSON.stringify(it) === was;
    const got = absorb([{ side: 'hwatu', events: [{ kind: 'quiz', at: t + 5000, direct: ['g/' + a, 'g/없는약'], help: ['d/' + b + '/1'], errors: ['l/陽明/' + c] }, { kind: 'show', at: t + 6000, exposed: ['g/' + c] }] }, { side: 'danro', events: [{ kind: 'quiz', at: t + 7000, direct: ['g/' + c] }] }]);
    return { old, same, got, a: it[a][0] - base, at: it[a][4], b: it[b] && it[b][2], c: it[c] && it[c].slice(0, 3).join(), min: Math.floor((t + 5000) / 60000) };
  }, [led.solo[0], H(380), H(381)]);
  ok(ab.old === 0 && ab.same, '통계 읽기: 이미 읽은 때까지의 기록은 다시 세지 않음');
  ok(ab.got === 3 && ab.a === 1 && ab.at === ab.min && ab.b === 1 && ab.c === '0,1,0', '통계 읽기: 그 뒤의 기록만 더함(혼자 이음 · 이름표 보고 이음 · 틀림) ' + JSON.stringify(ab));
  ok(page.errs.length === 0, '장부 · 통계 읽기: 콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();
  // 예전 저장(맞힘 · 틀림만 센 것)과 통계를 처음 맞출 때는 같은 판을 두 번 세지 않는다
  page = await open(browser, desk, 4242, Object.assign({}, FRESH, { it: { [H(7)]: [3, 1], [H(8)]: [1, 0] } }), YANG);
  const first = await page.evaluate(([a, b]) => {
    const { absorb, db } = window.__yk, t = Date.now() - 3 * 86400000, q = (o) => Object.assign({ kind: 'quiz', direct: [], help: [], errors: [] }, o);
    const n = absorb([{ side: 'hwatu', events: [q({ at: t, direct: ['g/' + a] }), q({ at: t + 1000, direct: ['g/' + a] }), q({ at: t + 2000, help: ['g/' + a] }), q({ at: t + 3000, errors: ['g/' + a] }), q({ at: t + 4000, errors: ['g/' + a] })] }]);
    return { n, a: db().it[a], b: db().it[b], min: Math.floor((t + 1000) / 60000) };
  }, [H(7), H(8)]);
  ok(first.n === 5 && first.a.join() === [2, 2, 1, 0, first.min].join() && first.b.slice(0, 2).join() === '1,0', '통계 읽기: 예전 장부와 처음 맞출 때 큰 쪽을 씀 ' + JSON.stringify(first));
  await page.context().close();

  // 기록 칸: 손패 위에 떴던 글이 차례대로 모인다 · 넓은 창은 오른쪽 칸 · 좁은 창은 「기록」 창
  page = await open(browser, desk, 12345, FRESH, YANG);
  await page.click('[data-act="start"]'); await idle(page);
  ok(await page.isVisible('#log') && await page.locator('#logList .lg').count() >= 1 && /1번째 판/.test(await page.textContent('#logList .lg')), '기록 칸: 판을 시작하면 첫 줄이 있음');
  const seen = [];
  for (let i = 0; i < 40; i++) {
    const s = await move(page); const m = await page.evaluate(() => document.getElementById('msgRes').textContent);
    if (m) seen.push(m);
    if (s.ov) { if (s.over) break; await page.click('#ovBody [data-act="stop"]'); await page.waitForFunction(() => window.__yk.G.S.over && !document.getElementById('ov').hidden); break; }
  }
  const lg = await page.evaluate(() => { const { G } = window.__yk, el = document.getElementById('logList'), r = document.getElementById('log').getBoundingClientRect(), h = [...document.querySelectorAll('#hand .card')].map(e => Math.round(e.getBoundingClientRect().top));
    return { n: G.log.length, rows: el.querySelectorAll('.lg').length, txt: el.textContent, who: [...new Set(G.log.map(e => e.who))], kinds: [...new Set(G.log.map(e => e.kind))], bottom: el.scrollTop + el.clientHeight >= el.scrollHeight - 2, fs: parseFloat(getComputedStyle(el).fontSize), w: r.width, right: r.right <= innerWidth, hand: new Set(h).size, src: el.querySelectorAll('.sr').length, sc: el.querySelectorAll('.sc').length, over: document.documentElement.scrollWidth > innerWidth }; });
  ok(lg.n === lg.rows && lg.n >= 10, '기록 칸: 줄 수가 기록과 같음 ' + lg.n);
  ok(lg.who.includes(0) && lg.who.includes(1), '기록 칸: 나와 너구리의 수가 모두 있음');
  ok(/너구리가 먹었어/.test(lg.txt) && /먹었다!/.test(lg.txt) && /너구리 점수 \d+점/.test(lg.txt) && /내 점수 \d+점/.test(lg.txt), '기록 칸: 누가 무엇을 먹었는지와 그 뒤의 점수');
  ok(seen.length >= 2 && seen.every(m => lg.txt.includes(m)), '기록 칸: 손패 위에 떴던 글이 모두 들어 있음 ' + seen.length);
  ok(lg.src >= 8 && lg.sc >= 2, '기록 칸: 손패 · 더미 표시');
  ok(lg.bottom, '기록 칸: 맨 아래(새 줄)가 보임');
  ok(lg.fs >= 15 && lg.w >= 290 && lg.right && !lg.over && lg.hand <= 1, '기록 칸: 글자 15px 넘음 · 화면 안 · 손패 한 줄 ' + JSON.stringify([lg.fs, lg.w, lg.hand]));
  await page.keyboard.press('Enter'); await idle(page);
  ok((await page.evaluate(() => window.__yk.G.log.length)) < 8, '기록 칸: 새 판에서 비워짐');
  // 헛손질 · 놓친 짝 · 나쁜 짝은 붉은 줄로
  const bad = await page.evaluate(() => { const { G, YK } = window.__yk, S = G.S; const c = S.hands[0][0], t = S.floor.find(x => !YK.link(S, c, x)); return t === undefined ? null : { c, t }; });
  if (bad) { await page.click(`#hand .card[data-c="${bad.c}"]`); await page.click(`#floor .card[data-c="${bad.t}"]`); await idle(page);
    ok(await page.locator('#logList .lg.bd').count() >= 1 && /헛손질/.test(await page.textContent('#logList .lg.bd')), '기록 칸: 헛손질이 붉은 줄로 남고 두 패의 약군이 적힘'); }
  await page.click('#btnLog');
  ok(await page.isHidden('#log') && await page.evaluate(() => window.__yk.db().logOff === true), '기록 칸: 「기록」으로 접힘(저장됨)');
  await page.click('#btnLog');
  ok(await page.isVisible('#log') && await page.locator('#logList .lg').count() >= 2, '기록 칸: 다시 펴면 그대로');
  ok(page.errs.length === 0, '기록 칸: 콘솔 오류 없음: ' + page.errs.join(' | '));
  await page.context().close();
  // 넷이 · 좁은 창 · 휴대폰
  page = await open(browser, desk, 777, Object.assign({}, FRESH, { mode: 4 }), YANG);
  await page.click('[data-act="start"]'); await idle(page); for (let i = 0; i < 3; i++) await move(page);
  const l4 = await page.evaluate(() => ({ who: [...new Set(window.__yk.G.log.map(e => e.who))].sort().join(), txt: document.getElementById('logList').textContent, over: document.documentElement.scrollWidth > innerWidth }));
  ok(l4.who === '-1,0,1,2,3' && /여우 거간/.test(l4.txt) && /오소리 거간/.test(l4.txt) && !l4.over, '기록 칸: 넷이 칠 때 거간 셋의 수가 모두 남음 ' + l4.who);
  await page.context().close();
  for (const opt of [{ viewport: { width: 900, height: 700 } }, { ...devices['iPhone 14'] }]) {
    page = await open(browser, opt, 12345, FRESH, YANG);
    await page.click('[data-act="start"]'); await idle(page); await move(page);
    ok(await page.isHidden('#log') && await page.isVisible('#btnLog'), '기록: 좁은 창에서는 칸이 없고 단추가 있음');
    await page.click('#btnLog');
    ok(await page.isVisible('#ov') && /이번 판 기록/.test(await page.textContent('#ovBody h2')) && await page.locator('#ovBody .lg').count() >= 2, '기록: 단추를 누르면 창으로 뜸');
    await page.click('#ovBody [data-act="close"]');
    ok(await page.isHidden('#ov') && page.errs.length === 0, '기록: 창이 닫힘 · 오류 없음');
    await page.context().close();
  }

  // 17. 고스톱의 사건(2026-12-27): 흔들기 · 헛흔들기 · 폭탄 · 뻑 · 자뻑 · 쪽 · 총통 · 거간의 폭탄 · 뒤집기만 하는 차례
  {
    const page = await open(browser, { viewport: { width: 1280, height: 760 } }, 7001, { ...FRESH, seen3: false });
    await page.click('[data-act="start"]');
    ok(await page.isVisible('#ov') && /고스톱 규칙이 들어왔어/.test(await page.textContent('#ovBody h2')) && /뻑\./.test(await page.textContent('#ovBody')) && /흔들기 · 폭탄 · 총통\./.test(await page.textContent('#ovBody')), '사건: 예전에 치던 사람에게 새 규칙을 한 번 알림');
    await page.click('#ovBody [data-act="start"]'); await idle(page);
    ok(await page.evaluate(() => window.__yk.db().seen3 === true), '사건: 알림은 한 번만');
    // 넉 장짜리 약군 하나(a b c d)를 걷어 내고 원하는 자리에 놓는다. who 의 차례로 만든다.
    //   돌고 있던 차례(거간의 수 · 끝 화면)는 멈추고(G.run), 떠 있던 창은 닫고, 거간의 손패에 우연히 든 석 장은 더미로 보낸다. keep: 묶인 패(뻑)를 그대로 둔다
    const rig = (where, who, keep) => page.evaluate(([where, who, keep]) => { const { G, YK, render, closeOv } = window.__yk, S = G.S, st = S.sets.find(x => x.cards.length === 4), cs = st.cards;
      const strip = x => { S.floor = S.floor.filter(y => y !== x); S.hands = S.hands.map(h => h.filter(y => y !== x)); S.stock = S.stock.filter(y => y !== x); S.piles = S.piles.map(h => h.filter(y => y !== x)); };
      G.run++; if (!document.getElementById('ov').hidden) closeOv();
      if (S.flip !== null) { S.stock.unshift(S.flip); S.flip = null; }
      if (keep !== true) { cs.forEach(strip); S.lock = {}; S.stuck = {}; }
      S.shakes = S.shakes.map(() => 0); S.shook = S.shook.map(() => []); S.fines = S.fines.map(() => 0); S.goes = S.goes.map(() => 0); S.goAt = S.goAt.map(() => 99); S.tm = { took: [] }; S.solo = 0; S.skill = 1; S.skill2 = 1;
      for (const x of YK.shakeable(S, 1)) x.cards.slice(2).forEach(c => { strip(c); S.stock.unshift(c); });
      const okc = c => S.gOf[c] !== st.g && !S.lock[c], back = S.piles[0].concat(S.piles[1]).filter(c => okc(c) && !YK.plain(S, c));
      // 더미와 손패가 바닥나지 않게, 먹은 패에서 도로 채운다
      while (S.stock.length < 14 && back.length) { const c = back.pop(); strip(c); S.stock.unshift(c); }
      for (const h of S.hands) while (h.length < 3 && S.stock.length > 8) h.push(S.stock.shift());      // 손패가 떨어지지 않게
      const free = S.piles[1].concat(S.piles[0], S.stock, S.floor).filter(c => okc(c) && YK.plain(S, c)), pl = free.slice(0, 2), mine = free.slice(2, 4);
      pl.forEach(c => { strip(c); S.piles[1].push(c); }); mine.forEach(c => { strip(c); S.piles[0].push(c); });      // 뺏고 뺏길 맨 패를 두 장씩(가장 나중에 먹은 자리에)
      where.split('').forEach((w, i) => { const c = cs[i]; if (w === '-') return; strip(c); if (w === 'h') S.hands[0].push(c); else if (w === 'o') S.hands[1].push(c); else if (w === 'f') S.floor.push(c); else if (w === 't') S.stock.push(c); else S.stock.unshift(c); });
      if (keep === 'only') { const a = cs[0]; S.stock.unshift(...S.hands[1].filter(x => x !== a)); S.hands[1] = [a]; }      // 너구리의 손패를 그 한 장만 남긴다
      S.turn = who || 0; S.phase = 'play'; S.over = false; S.winner = -1; S.chong = -1; G.busy = false; G.sel = null; G.shk = null; G.res = ''; G.news = ''; render();
      return { cs, g: st.g, other: S.hands[0].find(c => S.gOf[c] !== st.g), pl, mine }; }, [where, who || 0, keep || false]);
    const see = () => page.evaluate(() => { const { G } = window.__yk, S = G.S, b = document.getElementById('boom'), sb = document.getElementById('btnShake'); return { shakes: S.shakes.slice(), fines: S.fines.slice(), shk: G.shk ? G.shk.size : -1, shaking: document.body.classList.contains('shaking'), lbl: sb.textContent, dis: sb.disabled, go: sb.classList.contains('go'), no: !document.getElementById('btnShakeNo').hidden, put: document.getElementById('btnPut').disabled, boom: b.textContent, boomCls: b.className, res: document.getElementById('msgRes').textContent, ask: document.getElementById('msgAsk').textContent, my: document.getElementById('myNote').textContent, opp: document.getElementById('oppHand').textContent, sel: document.querySelectorAll('#hand .card.sel').length, hand: S.hands[0].length, turn: S.turn, phase: S.phase, over: S.over, pts: +document.getElementById('pts0').textContent.replace('점', ''), slips: S.slips.length, floorOn: [...document.querySelectorAll('#floor .card')].filter(e => !e.disabled).length, lock: [...document.querySelectorAll('#floor .card.lock')].map(e => +e.dataset.c), lk: [...document.querySelectorAll('#floor .card.lock .lk')].map(e => e.textContent).join(''), pile0: S.piles[0].slice(), pile1: S.piles[1].slice(), log: G.log.map(l => [l.who, l.kind || '', l.html.replace(/<[^>]+>/g, '')]), solo: S.solo, all: S.floor.length + S.stock.length + S.hands.reduce((a, h) => a + h.length, 0) + S.piles.reduce((a, h) => a + h.length, 0) + (S.flip === null ? 0 : 1) }; });
    const hand = c => page.click(`#hand .card[data-c="${c}"]`), floor = c => page.click(`#floor .card[data-c="${c}"]`), lastLog = v => v.log[v.log.length - 1] || [0, '', ''];

    // 흔들기
    let q = await rig('hhhb'), [a, b, c, d] = q.cs, v = await see();
    ok(await page.isVisible('#btnShake') && await page.isVisible('#btnPut') && v.lbl.startsWith('흔들기 · 폭탄') && !v.dis && !v.no && !v.shaking, '흔들기: 단추가 보임');
    await page.click('#btnShake'); v = await see();
    ok(v.shaking && v.shk === 0 && v.no && v.dis && v.put && await page.isHidden('#btnPut') && /흔들기! \(0\/3\)/.test(v.lbl) && /같은 약군 석 장/.test(v.ask) && /틀리면 −1점/.test(v.ask), '흔들기: 고르는 중(안내 · 그만두기 단추 · 내려놓기는 숨음) ' + v.lbl);
    await hand(a); await hand(b); v = await see(); ok(v.shk === 2 && v.sel === 2 && v.dis && v.floorOn === 0, '흔들기: 두 장으로는 못 흔듦');
    await hand(c); v = await see(); ok(v.shk === 3 && v.sel === 3 && !v.dis && v.go && /\(3\/3\)/.test(v.lbl) && v.floorOn > 0, '흔들기: 석 장을 고르면 단추가 켜지고 바닥도 짚을 수 있음(폭탄)');
    const h0 = v.hand, l0 = v.log.length; await page.click('#btnShake'); v = await see();
    ok(v.shakes[0] === 1 && !v.shaking && v.shk === -1 && /흔들었다!/.test(v.res) && /이기면 2배/.test(v.res) && v.hand === h0 && v.turn === 0 && v.phase === 'play', '흔들기: 맞으면 두 배, 패와 차례는 그대로: ' + v.res);
    ok(v.boom === '흔들기' && /on good/.test(v.boomCls) && !/big/.test(v.boomCls) && /흔듦 ×2/.test(v.my), '흔들기: 판에 도장 · 내 칸에 「흔듦 ×2」');
    ok(v.log.length === l0 + 1 && lastLog(v)[1] === 'ev' && /흔들었다!/.test(lastLog(v)[2]) && await page.locator('#logList .lg.ev').count() >= 1, '흔들기: 기록 칸에 남음');
    ok(await page.evaluate(() => getComputedStyle(document.getElementById('boom')).pointerEvents === 'none'), '도장은 누르는 것을 가리지 않음');
    await page.click('#btnShake'); await hand(a); await hand(b); await hand(c); await page.click('#btnShake'); v = await see();
    ok(v.shakes[0] === 1 && v.fines[0] === 0 && /이미 흔들었어/.test(v.res), '흔들기: 같은 약군은 한 번만');
    // 그만두기: 단추 · Esc
    await page.click('#btnShake'); await hand(a); await page.click('#btnShakeNo'); v = await see(); ok(!v.shaking && v.shk === -1 && v.sel === 0, '흔들기: 「그만」으로 물림');
    await page.click('#btnShake'); await hand(a); await page.keyboard.press('Escape'); v = await see(); ok(!v.shaking && v.shk === -1, '흔들기: Esc 로 물림');
    // 헛흔들기
    const p0 = v.pts, s0 = v.slips; await page.click('#btnShake'); await hand(a); await hand(b); await hand(q.other); await page.click('#btnShake'); v = await see();
    ok(v.fines[0] === 1 && v.shakes[0] === 1 && /헛흔들기 −1점/.test(v.res) && /같은 약군이 아니야/.test(v.res) && v.pts === p0 - 1 && v.slips === s0 + 1, '헛흔들기: −1점, 고른 패의 약군을 알려 줌: ' + v.res);
    ok(lastLog(v)[1] === 'bd' && /헛흔들기/.test(lastLog(v)[2]) && v.turn === 0 && v.phase === 'play', '헛흔들기: 기록 칸의 붉은 줄 · 차례는 그대로');

    // 폭탄
    q = await rig('hhhf'); [a, b, c, d] = q.cs;
    await page.click('#btnShake'); await hand(a); await hand(b); await hand(c); const hb = (await see()).hand; await floor(d); await page.waitForFunction(() => window.__yk.G.S.phase === 'flip' && !window.__yk.G.busy, null, { timeout: 3000 }); v = await see();
    ok([a, b, c, d].every(x => v.pile0.includes(x)) && v.hand === hb - 3 && v.shakes[0] === 1 && v.turn === 0, '폭탄: 석 장을 내고 넉 장을 먹음 · 이어서 더미를 뒤집음');
    ok(v.boom === '폭탄' && /on good big/.test(v.boomCls) && /폭탄!/.test(v.res) && /뺏어 왔어/.test(v.res) && /이기면 2배/.test(v.res) && q.pl.some(x => v.pile0.includes(x)), '폭탄: 큰 도장 · 맨 패를 뺏음: ' + v.res);
    ok(v.log.some(l => l[1] === 'ev' && /폭탄!/.test(l[2])) && v.all === 48 && /흔듦 ×2/.test(v.my), '폭탄: 기록 칸 · 패 수 보존 · 「흔듦 ×2」');

    // 뻑: 석 장이 바닥에 묶인다. 너구리가 한 번 둔 뒤에도 그대로다
    q = await rig('hfbt'); [a, b, c, d] = q.cs;
    await hand(a); await floor(b); await page.waitForFunction(g => window.__yk.G.S.stuck[g] !== undefined, q.g, { timeout: 3000 }); await idle(page); v = await see();
    ok(v.lock.length === 3 && [a, b, d].every(x => v.lock.includes(x)) && v.lk === '뻑뻑뻑' && ![a, b].some(x => v.pile0.includes(x)), '뻑: 석 장이 바닥에 묶이고 「뻑」 표가 붙음 ' + JSON.stringify([v.lock, v.lk, [a, b, c, d]]));
    ok(v.log.some(l => l[0] === 0 && l[1] === 'bd' && /뻑!/.test(l[2]) && /석 장이 바닥에 묶였어/.test(l[2])), '뻑: 기록 칸의 붉은 줄');
    ok(v.all === 48 && [a, b, d].every(x => !v.pile1.includes(x)), '뻑: 너구리는 띠 · 光으로 묶인 패를 못 먹음');
    // 자뻑: 넷째 장을 내가 내면 넉 장을 다 가져오고 맨 패 두 장을 뺏는다
    q = await rig('--h-', 0, true); v = await see(); ok(v.lock.length === 3 && v.turn === 0 && v.phase === 'play', '자뻑: 묶음이 아직 바닥에 있음');
    await hand(c); await floor(a); await page.waitForFunction(g => window.__yk.G.S.stuck[g] === undefined, q.g, { timeout: 3000 }); v = await see();
    ok([a, b, c, d].every(x => v.pile0.includes(x)) && v.lock.length === 0 && q.pl.every(x => v.pile0.includes(x)) && v.log.some(l => l[1] === 'ev' && /자뻑!/.test(l[2]) && /뺏어 왔어/.test(l[2])), '자뻑: 넉 장을 다 가져오고 맨 패 두 장을 뺏음');
    ok(v.boom === '자뻑' && /on good big/.test(v.boomCls), '자뻑: 큰 도장');

    // 쪽
    q = await rig('htbb'); [a, b, c, d] = q.cs;
    await hand(a); await page.click('#btnPut'); await page.waitForFunction(() => window.__yk.G.S.phase === 'flip' && !window.__yk.G.busy, null, { timeout: 3000 });
    ok(await page.evaluate(b => window.__yk.G.S.flip === b, b), '쪽: 같은 약군이 뒤집힘'); await floor(a); await page.waitForFunction(b => window.__yk.G.S.piles[0].includes(b), b, { timeout: 3000 }); v = await see();
    ok([a, b].every(x => v.pile0.includes(x)) && v.log.some(l => l[0] === 0 && l[1] === 'ev' && /쪽!/.test(l[2]) && /뺏어 왔어/.test(l[2])), '쪽: 내려놓은 패를 바로 먹고 맨 패를 뺏음 · 기록 칸');

    // 거간의 폭탄: 내 맨 패를 뺏어 간다
    q = await rig('ooof', 1); [a, b, c, d] = q.cs; await page.evaluate(() => window.__yk.advance());
    await page.waitForFunction(() => window.__yk.G.S.shakes[1] === 1, null, { timeout: 3000 }); await idle(page); v = await see();
    ok([a, b, c, d].every(x => v.pile1.includes(x)) && q.mine.some(x => v.pile1.includes(x)) && v.log.some(l => l[0] === 1 && l[1] === 'evo' && /너구리가 폭탄!/.test(l[2]) && /네 .+ 뺏어 갔어/.test(l[2])), '거간의 폭탄: 기록 칸에 누가 무엇을 뺏어 갔는지 ' + JSON.stringify([q.cs, q.mine, q.pl, v.pile1, v.pile0]));
    ok(/흔듦 ×2/.test(v.opp) && v.all === 48, '거간의 폭탄: 너구리 칸에 「흔듦 ×2」');

    // 거간의 뻑: 기록 칸에 남고 묶인 패가 보인다
    q = await rig('ofbt', 1, 'only'); [a, b, c, d] = q.cs; await page.evaluate(() => window.__yk.advance());
    await page.waitForFunction(g => window.__yk.G.S.stuck[g] !== undefined || window.__yk.G.S.turn === 0, q.g, { timeout: 3000 }); await idle(page); v = await see();
    ok(v.lock.length === 3 && v.log.some(l => l[0] === 1 && /너구리가 뻑!/.test(l[2])), '거간의 뻑: 다 아는 너구리가 제 짝을 먹다 뻑을 냄 ' + JSON.stringify(v.log.slice(-2)));

    // 뒤집기만 하는 차례: 내 손패가 먼저 떨어졌을 때
    await rig('bbbb', 1); await page.evaluate(() => { const { G, advance } = window.__yk, S = G.S; S.stock.unshift(...S.hands[0]); S.hands[0] = []; advance(); });
    await page.waitForFunction(() => { const { G } = window.__yk, S = G.S; return S.over || (S.turn === 0 && S.phase === 'flip' && !G.busy); }, null, { timeout: 4000 }); v = await see();
    if (!v.over) { ok(v.solo > 0 && /손패가 없어 뒤집기만 해/.test(v.ask) && v.hand === 0, '뒤집기만: 안내가 뜸'); await page.click('#btnPut'); await page.waitForFunction(() => window.__yk.G.S.turn !== 0 || window.__yk.G.S.over || !window.__yk.G.busy, null, { timeout: 3000 }); ok((await see()).all === 48, '뒤집기만: 패 수 보존'); }

    // 총통
    q = await rig('hhhh'); [a, b, c, d] = q.cs;
    await page.click('#btnShake'); for (const x of [a, b, c, d]) await hand(x); v = await see(); ok(v.shk === 4 && v.lbl.startsWith('총통!') && !v.dis, '총통: 넉 장을 고르면 단추가 「총통!」');
    const m0 = await page.evaluate(() => window.__yk.db().money), want = await page.evaluate(() => { const S = window.__yk.G.S; return S.R.chong * S.stake * S.unit; });
    await page.click('#btnShake'); await page.waitForSelector('#ov:not([hidden])', { timeout: 4000 }); v = await see();
    ok(v.over && v.boom === '총통' && /총통 10점/.test(await page.textContent('#ovBody')) && await page.evaluate(([m, w]) => window.__yk.db().money === m + w, [m0, want]), '총통: 그 자리에서 10점으로 남 · 엽전이 그만큼 늚');
    ok(page.errs.length === 0, '사건: 콘솔 오류 없음: ' + page.errs.join(' | '));
    await page.context().close();
  }
  // 18. 박 · 고 배수 · 본초 족보 · 판 시작 문답(2026-12-27)
  {
    const page = await open(browser, { viewport: { width: 1280, height: 760 } }, 7101, { ...FRESH, seen4: false });
    ok(await page.textContent('#btnQuiz') === '문답 켬', '문답: 처음 화면에 「문답 켬」 단추');
    await page.click('[data-act="start"]');
    let body = await page.textContent('#ovBody');
    ok(await page.isVisible('#ov') && /박과 본초 족보가 들어왔어/.test(await page.textContent('#ovBody h2')) && /光박/.test(body) && /피박/.test(body) && /六陳/.test(body) && /판 시작 문답/.test(body) && /네 번째에 4배/.test(body), '박 · 본초 족보: 예전에 치던 사람에게 새 규칙을 한 번 알림');
    await page.click('#ovBody [data-act="start"]'); await idle(page);
    ok(await page.evaluate(() => window.__yk.db().seen4 === true && !!window.__yk.G.S && document.getElementById('ov').hidden), '검사에서는 켜 달라고 하지 않으면 문답 없이 바로 판이 시작됨');
    await page.evaluate(() => { window.__quiz = 1; window.__booms = []; const b = document.getElementById('boom'); new MutationObserver(() => { window.__booms.push(b.textContent + '|' + b.className); }).observe(b, { childList: true, attributes: true, characterData: true, subtree: true }); });
    const booms = () => page.evaluate(() => window.__booms.slice());      // 도장은 곧 다음 사건에 덮이니, 뜬 것을 모두 적어 둔다
    // 판을 이 결과로 끝낸다: w 가 光을 모두 + 스무 장, 나머지는 光 없는 두 장(光박 · 피박)
    const end = (w, goes) => page.evaluate(([w, goes]) => {
      const { G, YK, db, ovEnd, closeOv } = window.__yk, S = G.S; G.run++; if (!document.getElementById('ov').hidden) closeOv();
      if (S.flip !== null) { S.stock.push(S.flip); S.flip = null; }
      const pool = [].concat(S.hands.flat(), S.floor, S.stock, S.piles.flat()), lights = pool.filter(c => S.light[c]), rest = pool.filter(c => !S.light[c]);
      S.hands = S.hands.map(() => []); S.floor = []; S.stock = rest.slice(22); S.piles = S.piles.map((p, i) => i === w ? lights.concat(rest.slice(0, 20)) : i === (w ? 0 : 1) ? rest.slice(20, 22) : []);
      S.goes = S.goes.map((x, i) => i === w ? goes : 0); S.shakes = S.shakes.map(() => 0); S.fines = S.fines.map(() => 0); S.over = false;
      const m0 = db().money; YK.end(S, w); ovEnd();
      const p = YK.payout(S), o = document.getElementById('ovBody'), st = o.querySelector('.bakst'), log = [...document.querySelectorAll('#logList .lg')].map(e => e.textContent);
      return { lines: p.lines, coins: p.coins, base: p.base, bak: p.bak, m0, money: db().money, loans: db().loans, head: o.querySelector('h2').textContent, text: o.textContent, st: st ? st.textContent : '', stCls: st ? st.className : '', log, sw: o.scrollWidth, cw: o.clientWidth, cn: o.querySelectorAll('.board .cn').length };
    }, [w, goes || 0]);
    // 문답 창을 읽는다: 먼저 나온 책의 자리 · 미션의 정답 자리
    const quiz = () => page.evaluate(() => { const { G, D } = window.__yk, o = document.getElementById('ovBody'), t = e => e.querySelector('b').textContent;
      const A = [...o.querySelectorAll('[data-quiz^="a"]')], Bq = [...o.querySelectorAll('[data-quiz^="b"]')].filter(e => e.dataset.quiz !== 'b-1'), ia = A.map(e => D.books.findIndex(x => x.h === t(e)));
      const qq = [...o.querySelectorAll('.qq')].map(e => e.textContent), opts = Bq.map(t), q = D.quiz.find(x => qq[1] && qq[1].includes(window.__yk.quizText(x.q)) && opts.includes(x.a) && x.x.every(y => opts.includes(y)));
      return { id: G.ovId, open: !document.getElementById('ov').hidden, h2: o.querySelector('h2') ? o.querySelector('h2').textContent : '', nA: A.length, nB: Bq.length, skip: !!o.querySelector('[data-quiz="b-1"]'), early: ia[0] < ia[1] ? 0 : 1, eras: ia.map(i => D.books[i].era), disA: A.every(e => e.disabled), clsA: A.map(e => e.className), right: q ? opts.indexOf(q.a) : -1, res: [...o.querySelectorAll('.qres')].map(e => e.textContent), qq, src: q ? q.src : '' }; });
    const game = () => page.evaluate(() => { const { G, db } = window.__yk, S = G.S; return { first: G.first, optFirst: S.opt.first, mission: S.mission.slice(), tag: [...document.querySelectorAll('.shk.msn')].map(e => e.textContent), res: document.getElementById('msgRes').textContent, log: [...document.querySelectorAll('#logList .lg')].map(e => e.textContent), turn: S.turn, turnNo: S.turnNo, ov: !document.getElementById('ov').hidden, quiz: (ST.peek() ? ST.peek().events : []).filter(e => e.kind === 'quiz'), goes: S.goes.slice(), boom: document.getElementById('boom').textContent, boomCls: document.getElementById('boom').className, news: document.getElementById('msgNews').textContent }; });

    const started = async pg => { await pg.waitForFunction(() => document.getElementById('ov').hidden && !!window.__yk.G.S && !window.__yk.G.S.over, null, { timeout: 5000 }); await idle(pg); };      // 문답 창이 닫히고 판이 시작될 때까지
    ok(await page.evaluate(() => { const { D, quizText } = window.__yk, t = D.quiz.map(q => quizText(q.q)); return new Set(t).size === 80 && t.every(x => /\?$/.test(x) && !/ · .+\?$/.test(x.replace(/《九鍼論》/, ''))) && t.filter(x => /五味所走\(《九鍼論》이 아닌 표\)\?$/.test(x)).length === 5 && quizText('腎 · 苦?') === '腎의 苦?'; }), '문답: 여든 물음이 서로 다르고 「腎의 苦?」 꼴로 읽힘');
    // 내가 光박 · 피박을 씌우고 이김
    let e = await end(0);
    ok(e.bak[1].light && e.bak[1].pile && e.lines.includes('光박 ×2') && e.lines.includes('피박 ×2') && e.coins[0] === e.base * 4 && e.money === e.m0 + e.coins[0], `박: 光박 · 피박이면 네 배(+${e.coins[0]}냥)`);
    ok(e.st === '光박 · 피박' && /good/.test(e.stCls) && /光박 ×2 · 피박 ×2/.test(e.text) && e.log.some(l => /光박 · 피박!.*너구리가 두 배로 물어/.test(l)), '박: 끝 창에 금빛 도장 · 까닭 · 기록 한 줄');
    ok(e.sw <= e.cw, '박: 도장이 끝 창을 옆으로 넘치게 하지 않음');

    // 다음 판: 문답 창. 먼저 나온 책을 맞히면 내가 선, 미션을 맞히면 두 배
    await page.click('#ovBody [data-act="start"]');
    let z = await quiz();
    ok(z.open && z.id === 'quiz' && /선 정하기/.test(z.h2) && z.nA === 2 && z.nB === 0 && z.eras[0] !== z.eras[1] && /어느 책이 먼저/.test(z.qq[0]), '문답: 판 시작에 시대가 다른 책 두 권');
    ok(await page.evaluate(() => !window.__yk.G.S || window.__yk.G.S.over), '문답: 답하기 전에는 판이 시작되지 않음');
    await page.click(`[data-quiz="a${z.early}"]`); z = await quiz();
    ok(z.open && /미션/.test(z.h2) && z.disA && /right/.test(z.clsA[z.early]) && /wrongp/.test(z.clsA[1 - z.early]) && /맞았어, 네가 선/.test(z.res[0]) && /보다 먼저야/.test(z.res[0]), '문답: 먼저 나온 책을 맞히면 내가 선 · 두 책의 시대와 저자를 보여 줌');
    ok(z.nB === 3 && z.skip && z.right >= 0 && /맞히면 이 판을 이길 때 2배/.test(z.qq[1]) && z.src.length > 0, '문답: 이어서 氣味 총론 한 문제(보기 셋 · 건너뛰기)');
    await page.click(`[data-quiz="b${z.right}"]`); await started(page);
    let g = await game();
    ok(!g.ov && g.first === 0 && g.optFirst === 0 && g.turn === 0 && g.mission[0] === 1 && g.mission[1] === 0, '문답: 둘 다 맞히면 내가 선이고 미션이 걸림');
    ok(g.tag.length === 1 && g.tag[0] === '미션 ×2' && /네가 선/.test(g.res) && /이 판을 이기면 2배/.test(g.res) && g.log.some(l => /선 정하기/.test(l)) && g.log.some(l => /^미션|미션 ·/.test(l)), '문답: 「미션 ×2」 꼬리표 · 결과가 말칸과 기록에 남음');
    ok(g.quiz.length === 2 && g.quiz[0].direct.length === 1 && /^h\//.test(g.quiz[0].direct[0]) && /^q\//.test(g.quiz[1].direct[0]) && !g.quiz[0].wrong && !g.quiz[1].wrong, '문답: 플레이 통계에 두 문제로 남음');
    e = await end(0);
    ok(e.lines.includes('미션 ×2') && e.coins[0] === e.base * 4, '미션: 맞힌 판을 이기면 두 배(박과 겹침)');

    // 틀리면 너구리가 선 · 미션은 건너뛸 수 있다
    await page.click('#ovBody [data-act="start"]'); z = await quiz();
    await page.click(`[data-quiz="a${1 - z.early}"]`); z = await quiz();
    ok(/틀렸어, 너구리가 선/.test(z.res[0]) && /right/.test(z.clsA[z.early]) && /wrongp/.test(z.clsA[1 - z.early]), '문답: 틀리면 너구리가 선 · 맞는 책을 알려 줌');
    await page.click('[data-quiz="b-1"]'); await started(page); g = await game();
    ok(!g.ov && g.first === 1 && g.optFirst === 1 && g.mission[0] === 0 && g.tag.length === 0 && g.turnNo >= 1 && /너구리가 선/.test(g.log.join(' ')) && g.quiz.length === 1 && g.quiz[0].wrong, '문답: 너구리가 먼저 둠 · 건너뛰면 미션 없음');

    // 내가 박을 쓴다 · 글쇠로 답하기(1 · 2 · 3 · 0)
    e = await end(1);
    ok(e.bak[0].light && e.bak[0].pile && e.st === '光박 · 피박' && /bad/.test(e.stCls) && e.coins[0] === -e.base * 4 && e.log.some(l => /光박 · 피박!.*내가 두 배로 물어/.test(l)) && (e.money === e.m0 + e.coins[0] || e.loans > 0), `박: 내가 쓰면 붉은 도장(${e.coins[0]}냥)`);
    await page.keyboard.press('Enter'); z = await quiz();
    ok(z.open && z.id === 'quiz', '문답: Enter 로 다음 판을 눌러도 문답부터');
    await page.keyboard.press('Digit' + (z.early + 1)); z = await quiz();
    ok(/네가 선/.test(z.res[0]) && z.nB === 3, '문답: 숫자 글쇠로 책을 고름');
    await page.keyboard.press('Digit' + ((z.right + 1) % 3 + 1)); await started(page); g = await game();
    ok(!g.ov && g.first === 0 && g.mission[0] === 0 && g.tag.length === 0 && /틀렸어/.test(g.res) && g.quiz.length === 2 && g.quiz[1].wrong && g.quiz[1].errors.length === 1, '문답: 미션을 틀리면 두 배는 없음(깎이지도 않음) · 정답을 알려 줌');

    // 고: 두 번째는 「2고」, 세 번째부터는 두 배를 크게 알린다
    const askGo = goes => page.evaluate(goes => { const { G, advance, closeOv } = window.__yk, S = G.S; G.run++; if (!document.getElementById('ov').hidden) closeOv(); S.goes[0] = goes; S.turn = 0; S.phase = 'go'; S.over = false; G.busy = false; advance(); }, goes);
    await askGo(1); await page.waitForSelector('#ovBody [data-act="go"]');
    ok(/세 번째는 2배 · 네 번째는 4배/.test(await page.textContent('#ovBody')), '고: 고 · 스톱 창이 배수를 알려 줌');
    await page.click('#ovBody [data-act="go"]'); g = await game(); let bs = await booms();
    ok(g.goes[0] === 2 && g.log.some(l => /2고!.*한 번 더 부르면 두 배/.test(l)) && bs.some(x => x.startsWith('2고|')) && bs.filter(x => x.startsWith('2고|')).every(x => !/big/.test(x)), '고: 두 번째는 「2고」');
    await idle(page); await askGo(2); await page.waitForSelector('#ovBody [data-act="go"]'); await page.click('#ovBody [data-act="go"]'); g = await game(); bs = await booms();
    ok(g.goes[0] === 3 && g.log.some(l => /3고!.*이기면 2배/.test(l)) && bs.some(x => x.startsWith('3고|') && /big/.test(x) && /good/.test(x)), '고: 세 번째는 「3고 · 이기면 2배」를 크게');
    await idle(page); await askGo(3); await page.waitForSelector('#ovBody [data-act="go"]'); await page.click('#ovBody [data-act="go"]'); g = await game(); bs = await booms();
    ok(g.goes[0] === 4 && g.log.some(l => /4고!.*이기면 4배/.test(l)) && bs.some(x => x.startsWith('4고|') && /big/.test(x)), '고: 네 번째는 4배');
    await idle(page);

    // 본초 족보의 쪽지와 도장: 六陳 석 장 · 같은 제법 석 장
    const take = kind => page.evaluate(kind => { const { G, YK, D, render, closeOv } = window.__yk, S = G.S; G.run++; if (!document.getElementById('ov').hidden) closeOv();
      const strip = x => { S.floor = S.floor.filter(y => y !== x); S.hands = S.hands.map(h => h.filter(y => y !== x)); S.stock = S.stock.filter(y => y !== x); S.piles = S.piles.map(h => h.filter(y => y !== x)); };
      if (S.flip !== null) { S.stock.unshift(S.flip); S.flip = null; }
      S.stock = S.stock.concat(S.piles.flat()); S.piles = S.piles.map(() => []); S.lock = {}; S.stuck = {}; S.goes = S.goes.map(() => 0); S.tm = { took: [] }; S.solo = 0; S.chen = {}; S.chenOn = false;
      const every = [].concat(S.stock, S.floor, S.hands.flat());
      let a, b, pile;
      if (kind === 'chen') { const st = S.sets.find(x => x.cards.length === 4 && x.cards.every(c => !S.light[c] && !(D.herbs[c].p || []).length)); [a, b] = st.cards; pile = every.filter(c => S.gOf[c] !== st.g && !S.light[c] && !(D.herbs[c].p || []).length).slice(0, 2); S.chenOn = true; [b].concat(pile).forEach(c => { S.chen[c] = 1; }); }
      else { let hs = []; const lone = c => S.members[S.gOf[c]].find(x => x !== c && !hs.includes(x) && !S.light[x]); D.methods.some((m, mi) => { hs = every.filter(h => (D.herbs[h].p || []).includes(mi) && !S.light[h]); return hs.length >= 3 && hs.some(lone); }); b = hs.find(lone); a = lone(b); pile = hs.filter(c => c !== b).slice(0, 2); }
      [a, b].concat(pile).forEach(strip); S.hands[0].push(a); S.floor = S.floor.filter(c => S.gOf[c] !== S.gOf[a]); S.floor.push(b); S.piles[0].push(...pile);
      while (S.hands[1].length < 3) S.hands[1].push(S.stock.shift()); while (S.stock.length < 10 && S.hands[0].length > 3) S.stock.unshift(S.hands[0].shift());
      S.turn = 0; S.phase = 'play'; S.over = false; S.winner = -1; G.busy = false; G.sel = null; G.shk = null; G.res = ''; G.news = ''; document.getElementById('boom').textContent = ''; render();
      return { a, b, n: pile.length }; }, kind);
    let t = await take('chen');
    await page.click(`#hand .card[data-c="${t.a}"]`); await page.click(`#floor .card[data-c="${t.b}"]`);
    await page.waitForFunction(() => document.getElementById('boom').textContent === '六陳', null, { timeout: 4000 }); g = await game();
    ok(/六陳 3장 \+5/.test(g.news) && /吳茱萸·陳皮·半夏·枳實·麻黃·狼毒/.test(g.news) && /big/.test(g.boomCls) && /good/.test(g.boomCls), '六陳: 석 장을 모으면 쪽지(+5 · 여섯 약 이름)와 큰 도장');
    ok(await page.evaluate(() => window.__yk.YK.score(window.__yk.G.S, 0).items.some(i => i.kind === 'chen' && i.pts === 5)), '六陳: 점수 5점');
    await idle(page);
    // 같은 제법의 띠가 석 장 든 판을 찾아서(없는 판도 있다) 한다
    const seedM = await page.evaluate(() => { const { G, D, begin, closeOv } = window.__yk, q = window.__quiz; window.__quiz = 0; let hit = 0;
      for (let s = 7200; s < 7300 && !hit; s++) { window.__seed = s; G.run++; if (!document.getElementById('ov').hidden) closeOv(); begin(); const S = G.S, every = [].concat(S.stock, S.floor, S.hands.flat());
        if (D.methods.some((m, mi) => { const hs = every.filter(h => (D.herbs[h].p || []).includes(mi) && !S.light[h]); return hs.length >= 3 && hs.some(c => S.members[S.gOf[c]].some(x => x !== c && !hs.includes(x) && !S.light[x])); })) hit = s; }
      window.__quiz = q; return hit; });
    await idle(page); t = await take('meth');
    ok(seedM > 0 && t.n === 2, '같은 제법: 두 장을 먹어 둠');
    await page.evaluate(() => { window.__booms.length = 0; });
    await page.click(`#hand .card[data-c="${t.a}"]`); await page.click(`#floor .card[data-c="${t.b}"]`);
    await page.waitForFunction(() => window.__booms.some(x => / 석 장\|/.test(x)), null, { timeout: 4000 }); bs = await booms();
    ok(await page.evaluate(() => window.__yk.G.log.some(e => /같은 제법 .+ 3장 \+2/.test(e.news.replace(/<[^>]+>/g, '')))) && bs.some(x => / 석 장\|/.test(x) && /good/.test(x)), '같은 제법: 석 장을 모으면 쪽지(+2)와 도장 ' + bs.find(x => / 석 장\|/.test(x)));
    await idle(page);

    // 문답 끄기: 처음 화면의 단추
    e = await end(0); await page.click('#ovBody [data-act="title"]');
    await page.click('#btnQuiz');
    ok(await page.textContent('#btnQuiz') === '문답 끔' && await page.evaluate(() => window.__yk.db().quiz === false), '문답: 처음 화면에서 끌 수 있음');
    await page.click('[data-act="start"]'); await idle(page);
    ok(await page.evaluate(() => document.getElementById('ov').hidden && !window.__yk.G.S.over && window.__yk.G.S.mission[0] === 0), '문답: 끄면 바로 판이 시작됨');
    ok(page.errs.length === 0, '박 · 문답: 콘솔 오류 없음: ' + page.errs.join(' | '));
    await page.context().close();

    // 휴대폰: 문답 창과 박 도장이 화면 안
    const ph = await open(browser, { ...devices['iPhone 14'] }, 7102, FRESH);
    await ph.evaluate(() => { window.__quiz = 1; });
    await ph.tap('[data-act="start"]');
    const fit = () => ph.evaluate(() => { const o = document.getElementById('ovBody'), r = o.getBoundingClientRect(), bs = [...o.querySelectorAll('button')].map(b => b.getBoundingClientRect()); return o.scrollWidth <= o.clientWidth && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + .5 && bs.every(b => b.left >= r.left - .5 && b.right <= r.right + .5 && b.height >= 36); });
    ok(await ph.evaluate(() => window.__yk.G.ovId === 'quiz') && await fit(), '휴대폰: 문답 창(책 두 권)이 화면 안');
    await ph.tap('[data-quiz="a0"]');
    ok(await ph.locator('[data-quiz^="b"]').count() === 4 && await fit(), '휴대폰: 미션 보기 셋과 건너뛰기가 화면 안');
    await ph.screenshot({ path: path.resolve(__dirname, '../shots/ui-phone-quiz.png') });
    await ph.tap('[data-quiz="b-1"]'); await started(ph);
    ok(await ph.evaluate(() => document.getElementById('ov').hidden && !!window.__yk.G.S && !window.__yk.G.S.over), '휴대폰: 건너뛰면 판이 시작됨');
    ok(ph.errs.length === 0, '휴대폰 · 문답: 콘솔 오류 없음: ' + ph.errs.join(' | '));
    await ph.context().close();
  }


  await browser.close();
  console.log(fails.length ? `ui 실패 ${fails.length} / ${n}` : `ui ok · 확인 ${n}개`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
