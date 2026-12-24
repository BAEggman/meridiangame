// 약령시 화투 — 화면 검사.  node test/ui.cjs   (묶은 페이지를 ?fast=1 로 연다: 기다림 없이 돈다)
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => require('path').resolve(__dirname, p)).find(p => require('fs').existsSync(p));   // 미리 보기용(dist)이 있으면 그것, 없으면 사이트용
require('../src/core.js');
const YK = globalThis.YK, D = JSON.parse(fs.readFileSync(path.join(__dirname, '../data.json'), 'utf8'));
const URL = 'file://' + PAGE + '?fast=1';
const FRESH = { v: 1, money: 50, rounds: 0, wins: 0, loans: 0, taste: 0, sound: false, seen: true, seen2: true, it: {} };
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
  ok(await page.locator('.jok > div').count() === 3 && /陽明 引經藥 4장/.test(await page.textContent('.jok')), '이번 판 족보 창: 光 · 띠 · 짝 세 칸');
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

  await browser.close();
  console.log(fails.length ? `ui 실패 ${fails.length} / ${n}` : `ui ok · 확인 ${n}개`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
