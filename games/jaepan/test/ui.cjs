// 원님 재판 화면 검사(연출을 끈 채: ?fast=1 · 북 박은 검사가 직접 준다). 책상 크기와 휴대폰 크기를 본다.   node test/ui.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const KEY = 'jaepan.v1', WANT = ['tap', 'page', 'drum', 'fan', 'stamp', 'press', 'deny', 'wrong', 'tick', 'rim', 'lose', 'gong'];      // WANT: 한 판을 돌면 꼭 나가야 하는 떨림 무늬
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function run(browser, kind) {
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage(), errs = [];
  // 떨림: 어떤 무늬가 나갔는지 이름을 모은다(쪽을 다시 열어도 남게 sessionStorage 에)
  await page.addInitScript(() => { window.__feelLog = { push(nm) { const a = JSON.parse(sessionStorage.getItem('fl') || '[]'); if (!a.includes(nm)) { a.push(nm); sessionStorage.setItem('fl', JSON.stringify(a)); } } }; });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  // 연출을 끈 채로는 기다림이 없어 중간 화면이 곧바로 지나간다 → 기다림이 시작될 때의 화면을 적어 두고 그것을 본다
  const open = async q => {
    await page.goto('file://' + PAGE + '?fast=1' + (q || ''));
    await page.evaluate(() => {
      const w = JU.wait, $ = id => document.getElementById(id); window.__snaps = [];
      JU.wait = function (ms) {
        window.__snaps.push({ ms, yard: Array.from(document.querySelectorAll('#yard .sus')).map(b => b.className.replace(/\b(sus|l3|l5|padc)\b/g, '').trim()), cry: $('cry').textContent, ans: $('ans') ? $('ans').textContent : '', ansCls: $('ans') ? $('ans').className : '', msg: $('msg').textContent, seals: Array.from(document.querySelectorAll('#duel .seal')).map(s => s.textContent + ':' + s.parentNode.id), plaint: $('plaint').hidden, clues: Array.from(document.querySelectorAll('#clues .clue')).map(c => c.className) });
        if (window.__snaps.length > 60) window.__snaps.shift(); return w.apply(this, arguments);
      };
    });
  };
  const snap = ms => page.evaluate(ms => window.__snaps.filter(s => s.ms === ms).pop() || null, ms);
  const T = sel => page.$eval(sel, e => e.textContent);
  const P = m => `[${kind}] ${m}`;
  const st = () => page.evaluate(() => {
    const W = window.WONNIM, G = W.G, S = G.S, R = W.R; if (!S) return null; const c = S.cur, day = W.D.days[S.di];
    return { phase: S.phase, busy: G.busy, run: G.run, ov: document.getElementById('ov').hidden ? '' : G.ovId, di: S.di, pace: S.pace, pos: S.pos, n: S.n, coins: S.coins, shownCoins: G.shown, anger: S.anger, streak: S.streak, lv: G.lv, cd: G.cd, names: day.yard.map(y => y.s), kind: day.kind,
      x: c && c.x, xs: c && day.yard[c.x].s, rival: c && c.rival, rs: c && day.yard[c.rival].s, flip: c && c.flip, clues: c ? c.clues.map(s => s.t) : [], shown: c && c.shown, duel: c ? c.duel.map(s => ({ t: s.t, own: s.own })) : [], at: c && c.at, left: c && c.left, helped: c && c.helped, hits: c && c.hits };
  });
  const beat = () => page.evaluate(() => { const r = window.WONNIM.beat(); return r ? { left: r.left, ok: r.ok, timeout: r.timeout } : null; });
  const noSide = async m => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), P(m + ': 옆으로 넘치지 않는다'));
  const inView = sel => page.$eval(sel, e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= -1 && r.left >= -1 && r.bottom <= window.innerHeight + 1 && r.right <= window.innerWidth + 1; });
  const hid = sel => page.$eval(sel, e => e.hidden);
  const db = () => page.evaluate(() => JSON.parse(localStorage.getItem('jaepan.v1') || '{}'));
  const sideOf = (s, own) => (own === 'x') !== s.flip ? 'L' : 'R';            // 그 임자가 선 쪽
  const key = (k, code) => page.evaluate(([k, code]) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code, bubbles: true })), [k, code]);
  // 지금 사건을 바르게 끝낸다(more: 둘째 마디까지 듣는다). 돌려주는 것: 번 돈
  const solve = async more => {
    let s = await st(); const c0 = s.coins;
    if (more && s.shown < s.clues.length) await page.click('#btnMore');
    await page.click(`[data-s="${s.x}"]`);
    for (let g = 0; g < 4; g++) { s = await st(); if (s.phase !== 'duel') break; await page.click('#btn' + sideOf(s, s.duel[s.at].own)); }
    return (await st()).coins - c0;
  };

  // ---------- 처음 화면 ----------
  await open('&seed=11');
  ok(await page.title() === '원님 재판', P('제목'));
  ok((await page.$$('#days [data-day]')).length === 8 && (await page.$$('#days [data-bookday]')).length === 8, P('날 여덟 · 족보 단추 여덟'));
  ok(await hid('#scrGame') && await hid('#ov'), P('처음에는 놀이 화면과 창이 닫혀 있다'));
  await noSide('처음 화면');
  ok(/六淫/.test(await T('[data-day="0"]')) && /피고 6/.test(await T('[data-day="0"]')) && /病機十九條/.test(await T('[data-day="7"]')) && /피고 13/.test(await T('[data-day="7"]')), P('날마다 이름과 피고 수'));
  ok((await T('#btnPace')) === '빠르기 보통' && /북 8박/.test(await T('#optNote')), P('처음 빠르기는 보통(북 8박)'));
  await page.click('#btnPace'); ok((await T('#btnPace')) === '빠르기 불호령' && /북 5박/.test(await T('#optNote')) && (await db()).pace === 'fast', P('빠르기 불호령이 저장된다'));
  await page.click('#btnPace'); ok((await T('#btnPace')) === '빠르기 느긋' && /세지 않는다/.test(await T('#optNote')), P('빠르기 느긋은 북을 세지 않는다'));
  await page.click('#btnPace'); ok((await T('#btnPace')) === '빠르기 보통' && (await db()).pace === 'mid', P('다시 보통'));
  ok((await T('#btnSound')) === '소리 켬', P('소리는 켜진 채로 시작'));
  await page.click('#btnSound'); ok((await T('#btnSound')) === '소리 끔' && (await db()).sound === false, P('소리 끄기가 저장된다'));
  await page.click('#btnSound'); ok((await T('#btnSound')) === '소리 켬', P('소리 다시 켜기'));
  await page.click('[data-act="how"]');
  ok(!(await hid('#ov')) && /대질/.test(await T('#ovBody')) && (await page.$$('#ovBody ol li')).length === 8, P('놀이법 창'));
  ok(await page.$eval('#ovBox', e => e.getBoundingClientRect().bottom <= window.innerHeight && e.getBoundingClientRect().top >= 0), P('창이 화면 안에 든다'));
  await page.keyboard.press('Escape'); ok(await hid('#ov'), P('Esc 로 창을 닫는다'));
  // 족보: 날의 갈래마다 표가 다르다
  await page.click('[data-bookday="0"]');
  ok((await page.$$('#ovBody table.book tr')).length === 7 && (await page.$$('#ovBody .pairl')).length === 18 && !(await page.$('#ovBody .fine.warn')), P('六淫 족보: 여섯 줄 · 성질과 발현 열여덟 쌍 · 처음 화면에서는 거저'));
  await noSide('족보');
  await page.mouse.click(4, 4); ok(await hid('#ov'), P('창 밖을 눌러 닫는다'));
  await page.click('[data-bookday="1"]'); ok((await page.$$('#ovBody table.book tr')).length === 8 && (await page.$$('#ovBody table.book tr:first-child th')).length === 5, P('七情 족보: 일곱 줄 · 네 칸')); await page.keyboard.press('Escape');
  await page.click('[data-bookday="2"]'); ok((await page.$$('#ovBody table.book tr')).length === 13 && /虛實錯雜 · 邪正相持.*짝지었다/.test(await T('#ovBody')), P('邪正盛衰 족보: 열두 줄 · 덱에 짝이 없는 둘을 밝힌다')); await page.keyboard.press('Escape');
  await page.click('[data-bookday="4"]'); ok((await page.$$('#ovBody table.book tr')).length === 17 && !/짝지었다/.test(await T('#ovBody')), P('氣血失常 족보: 열여섯 줄')); await page.keyboard.press('Escape');
  await page.click('[data-bookday="7"]'); ok((await page.$$('#ovBody table.book tr')).length === 1 + 13 + 4 && (await page.$$('#ovBody .jol')).length === 20 && same(await page.$$eval('#ovBody tr.gh', e => e.map(x => x.textContent)), ['五臟', '上下', '六氣', '補入']), P('病機十九條 족보: 귀속 열셋 · 갈래 넷 · 조문 스무 줄')); await noSide('조문 족보'); await page.keyboard.press('Escape');

  // ---------- 셋째 날(邪正盛衰) ----------
  await page.click('[data-day="2"]');
  let s = await st(), coins = 0;
  ok(s.ov === 'intro' && s.phase === 'idle' && !s.run && s.di === 2 && s.n === 8, P('날을 누르면 시작 창이 뜬다'));
  ok(/邪正盛衰/.test(await T('#ovBody h2')) && /12명/.test(await T('#ovBody')) && /북 8박/.test(await T('#ovBody')), P('시작 창: 날 이름 · 피고 수 · 빠르기'));
  await page.keyboard.press('Escape'); ok((await st()).ov === 'intro', P('시작 창은 Esc 로 닫히지 않는다'));
  await page.click('#ovBody [data-act="book"]'); ok((await st()).ov === 'book' && !(await page.$('#ovBody .fine.warn')), P('시작 전에 보는 족보는 거저'));
  await page.click('#ovBody [data-act="close"]'); ok((await st()).ov === 'intro', P('족보를 덮으면 시작 창으로 돌아온다'));
  await page.click('#ovBody [data-act="open"]');
  s = await st();
  ok(s.run && s.phase === 'hear' && s.ov === '' && s.pos === 0 && (await T('#hudCase')) === '사건 1 / 8', P('재판을 열면 첫 사건이 온다'));
  ok(same(await page.$$eval('#yard .sus b', e => e.map(x => x.textContent)), s.names) && s.names.length === 12, P('마당에 피고 열둘이 덱의 차례로 앉는다'));
  ok(await page.$$eval('#yard .sus', e => e.every(b => !b.disabled && b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().height > 30)), P('호패가 다 눌리고 이름이 넘치지 않는다'));
  let cl = await page.$$eval('#clues .clue', e => e.map(x => ({ veil: x.classList.contains('veil'), t: x.querySelector('b').textContent })));
  ok(same(cl, [{ veil: false, t: s.clues[0] }, { veil: true, t: '？？？？' }]) && !(await T('#scrGame')).includes(s.clues[1]), P('첫 마디만 적혀 있고 둘째 마디는 화면 어디에도 없다'));
  ok((await T('#ans b')) === '？' && (await T('#ans .lb')) === '犯人' && /第一件/.test(await T('#plNo')), P('범인 칸은 비어 있다'));
  ok(!(await page.$eval('#btnMore', e => e.disabled)) && /^더 듣는다/.test(await T('#btnMore')) && /범인을 지목한다. 확신이 없으면/.test(await T('#msg')), P('더 듣는다 단추와 안내'));
  ok(await hid('#duel') && !(await hid('#yard')) && !(await hid('#plaint')) && !(await page.$eval('#btnBook', e => e.disabled)), P('마당이 보이고 대질 판은 닫혀 있다'));
  await noSide('고변');
  if (kind === 'desktop') ok(await inView('#yard') && await inView('#plaint') && await inView('#msg'), P('고변 · 마당 · 안내가 한 화면에 든다'));
  // 더 듣는다
  await page.click('#btnMore'); s = await st();
  cl = await page.$$eval('#clues .clue', e => e.map(x => ({ veil: x.classList.contains('veil'), t: x.querySelector('b').textContent })));
  ok(s.shown === 2 && same(cl, s.clues.map(t => ({ veil: false, t }))) && await page.$eval('#btnMore', e => e.disabled) && /^다 들었다/.test(await T('#btnMore')) && /덤 2냥은 없다/.test(await T('#msg')), P('더 들으면 둘째 마디가 적히고 단추가 닫힌다'));
  // 사건 1: 바르게 지목(둘째 마디까지 들었으니 덤 없음) → 떠넘기기 → 대질
  await page.click(`[data-s="${s.x}"]`); let a = await st(); coins += 3;
  let sn = await snap(420);
  ok(sn && sn.yard[s.x] === 'hit' && sn.yard.every((c, i) => i === s.x || c === 'dim') && sn.ans.includes(s.xs) && /got/.test(sn.ansCls) && sn.msg === '잡았다. 3냥' && sn.clues.every(c => !/late/.test(c)), P('맞히면 그 호패에 捕, 나머지는 어두워지고 범인 칸이 찬다'));
  sn = await snap(780);
  ok(sn && sn.yard[s.rival] === 'blamed' && sn.cry.includes('억울하오') && sn.cry.includes(s.rs) && sn.msg.includes(s.rs), P('피고가 닮은 상대에게 죄를 떠넘긴다'));
  ok(a.phase === 'duel' && a.coins === coins && a.duel.length === 3 && a.at === 0 && a.left === 8 && a.cd && !a.busy, P('대질이 시작된다(증언 셋 · 북 8박)'));
  ok(await hid('#yard') && await hid('#plaint') && !(await hid('#duel')) && await page.$eval('#btnBook', e => e.disabled), P('대질 동안 마당과 고변은 치우고 족보는 잠긴다'));
  const sideTxt = async id => ({ cls: await page.$eval(id, e => e.className), who: await T(id + ' .who'), name: await T(id + ' > b') });
  ok(same(await sideTxt('#btnL'), a.flip ? { cls: 'side riv', who: '떠넘겨진 상대', name: a.rs } : { cls: 'side acc', who: '지목한 피고', name: a.xs }) && same(await sideTxt('#btnR'), a.flip ? { cls: 'side acc', who: '지목한 피고', name: a.xs } : { cls: 'side riv', who: '떠넘겨진 상대', name: a.rs }), P('두 피고가 양쪽에 선다'));
  ok((await T('#stmt .card b')) === a.duel[0].t && /1 \/ 3/.test(await T('#stmt .lb')) && (await page.$$('#beats i.on')).length === 8 && /누구의 것인가/.test(await T('#msg')), P('첫 증언과 북 여덟 박'));
  await noSide('대질');
  ok(await inView('#btnL') && await inView('#btnR') && await inView('#stmt .card'), P('대질 판이 한 화면에 든다'));
  await page.keyboard.press('r'); ok(await hid('#ov') && /대질 중에는 족보를 못 편다/.test(await T('#msg')), P('대질 중에는 족보가 안 펴진다'));
  // 증언 셋을 바르게: 누르기 · 글쇠 · 화살표
  await page.click('#btn' + sideOf(a, a.duel[0].own)); let b = await st(); coins += 1;
  ok(b.phase === 'duel' && b.at === 1 && b.coins === coins && b.left === 8 && (await page.$$eval(`#btn${sideOf(a, a.duel[0].own)} .pin b`, e => e.map(x => x.textContent))).join() === a.duel[0].t && (await T('#stmt .card b')) === a.duel[1].t && (await page.$$('#beats i.on')).length === 8, P('바르게 가르면 1냥 · 증언이 그 피고 아래에 붙고 다음 증언이 온다'));
  await page.keyboard.press(sideOf(a, a.duel[1].own) === 'L' ? 'f' : 'j'); b = await st(); coins += 1;
  ok(b.at === 2 && b.coins === coins && (await T('#stmt .card b')) === a.duel[2].t, P('F · J 로 가른다'));
  await page.keyboard.press(sideOf(a, a.duel[2].own) === 'L' ? 'ArrowLeft' : 'ArrowRight'); b = await st(); coins += 1 + 2;
  sn = await snap(820);
  ok(sn && same(sn.seals, ['罪:btn' + sideOf(a, 'x')]) && sn.cry === '죽을죄를 지었소!' && /대질에서 이겼다. 덤 2냥$/.test(sn.msg), P('셋을 다 가르면 지목한 피고에게 罪 도장 · 덤 2냥'));
  ok(b.phase === 'hear' && b.pos === 1 && b.coins === coins && b.shownCoins === coins && (await T('#coinN')) === String(coins) && b.streak === 1 && (await T('#hudCase')) === '사건 2 / 8', P('다음 사건으로 넘어간다 · 연승 1'));
  ok(await hid('#duel') && !(await hid('#yard')) && !(await hid('#plaint')) && await page.$$eval('#yard .sus', e => e.every(x => !x.disabled && !/hit|dim|blamed|miss|real|aim/.test(x.className))) && (await T('#ans b')) === '？', P('마당과 고변이 새 사건으로 돌아온다'));

  // 사건 2: 첫 마디에 지목(덤 2냥) → 대질에서 헛짚는다
  s = b; await page.click(`[data-s="${s.x}"]`); a = await st(); coins += 5;
  ok((await snap(420)).msg === '첫 마디에 잡았다. 3냥에 덤 2냥' && a.coins === coins && a.phase === 'duel', P('첫 마디만 듣고 맞히면 덤 2냥'));
  await page.click('#btn' + (sideOf(a, a.duel[0].own) === 'L' ? 'R' : 'L')); b = await st();
  const own0 = a.duel[0].own === 'x' ? a.xs : a.rs;
  ok(b.phase === 'review' && b.coins === coins && b.streak === 0 && !b.busy && !b.cd, P('헛짚으면 대질에서 진다(돈은 그대로 · 연승 0)'));
  ok(/헛짚었다/.test(await T('#say .rev')) && !(await page.$('#say .rev.bad')) && (await T('#say .rev p')).includes(`「${a.duel[0].t}」`) && (await T('#say .rev p b:nth-of-type(2)')) === own0, P('되짚기: 그 증언이 누구의 것인지 적힌다'));
  ok(same(await page.$$eval('#say .col h4 b', e => e.map(x => x.textContent)), a.flip ? [a.rs, a.xs] : [a.xs, a.rs]) && same(await page.$$eval('#say .col li.hl b', e => e.map(x => x.textContent)), [a.duel[0].t]) && (await page.$eval('#say .col li.hl', e => e.closest('.col').querySelector('h4 b').textContent)) === own0, P('두 피고의 증언이 선 자리대로 나란히 놓이고 놓친 증언에 표시가 붙는다'));
  ok(same(await page.$$eval('#duel .seal', e => e.map(x => x.textContent + ':' + x.parentNode.id)), ['放:btn' + sideOf(a, 'x')]) && (await page.$$('#beats i.on')).length === 0 && await page.$eval('#stmt .card', e => e.classList.contains('nope')), P('지목한 피고에게 放 도장'));
  ok(await inView('#btnAck'), P('알겠다 단추가 화면에 든다')); await noSide('대질 되짚기');
  await page.click('#btn' + sideOf(a, a.duel[0].own)); ok((await st()).phase === 'review' && (await st()).coins === coins, P('되짚는 동안에는 더 가를 수 없다'));
  await page.click('#btnAck'); b = await st();
  ok(b.phase === 'hear' && b.pos === 2 && (await T('#say')) === '', P('알겠다를 누르면 다음 사건'));

  // 사건 3: 오판
  s = b; const wrong = (s.x + 1) % s.names.length;
  await page.click(`[data-s="${wrong}"]`); b = await st();
  ok(b.phase === 'review' && b.anger === 1 && b.coins === coins && b.streak === 0 && (await page.$$('#hudAnger i.on')).length === 1, P('죄 없는 피고를 지목하면 원성 하나'));
  ok(/오판이다/.test(await T('#say .rev.bad')) && same(await page.$$eval('#say .col h4', e => e.map(x => x.querySelector('b').textContent + '/' + x.querySelector('em').textContent)), [s.xs + '/범인', s.names[wrong] + '/지목한 피고']) && same(await page.$$eval('#say .col.acc li.hl b', e => e.map(x => x.textContent)), s.clues) && /원성 1 \/ 3/.test(await T('#say .pen')), P('되짚기: 범인과 지목한 피고의 증언이 나란히'));
  const yc = await page.$$eval('#yard .sus', e => e.map(x => x.className));
  ok(/miss/.test(yc[wrong]) && /real/.test(yc[s.x]) && yc.every((c, i) => i === wrong || i === s.x || /dim/.test(c)) && await page.$$eval('#yard .sus', e => e.every(x => x.disabled)), P('마당: 잘못 잡은 피고와 진짜 범인'));
  ok((await T('#ans b')) === s.xs && /lost/.test(await page.$eval('#ans', e => e.className)) && same(await page.$$eval('#clues .clue b', e => e.map(x => x.textContent)), s.clues) && !(await page.$('#clues .veil')), P('고변: 범인 이름과 안 들은 마디까지 다 보인다'));
  ok(await inView('#btnAck'), P('알겠다 단추가 화면에 든다')); await noSide('오판 되짚기');
  await page.click(`[data-s="${s.x}"]`, { force: true }).catch(() => {}); ok((await st()).phase === 'review' && (await st()).anger === 1, P('되짚는 동안에는 다시 지목할 수 없다'));
  await page.click('#btnAck'); b = await st(); ok(b.phase === 'hear' && b.pos === 3, P('다음 사건'));

  // 사건 4: 족보를 편다 → 덤과 연승이 없다
  s = b; await page.click('#btnBook'); b = await st();
  ok(b.ov === 'book' && b.helped && /이 사건에는 첫 마디 덤과 연승이 붙지 않는다/.test(await T('#ovBody .fine.warn')) && (await page.$$('#ovBody table.book tr')).length === 13, P('재판 중에 족보를 펴면 그 사건에 표시가 남는다'));
  await page.keyboard.press('r'); ok(await hid('#ov') && await page.$eval('#plaint', e => e.classList.contains('helped')), P('R 로 족보를 덮는다 · 고변에 족보 봄 표시'));
  ok(await solve(false) === 3 + 3 + 2, P('족보를 본 사건: 첫 마디에 맞혀도 덤이 없다')); coins += 8;
  b = await st(); ok(b.streak === 0 && b.pos === 4 && b.coins === coins && !(await page.$eval('#plaint', e => e.classList.contains('helped'))), P('족보를 본 사건은 연승에 안 든다 · 다음 사건은 표시가 없다'));

  // 사건 5: 북이 다 울린다
  s = b; await page.click(`[data-s="${s.x}"]`); a = await st(); coins += 5;
  let r = await beat(); ok(r && r.left === 7 && (await page.$$('#beats i.on')).length === 7 && !(await page.$eval('#beats', e => e.classList.contains('hurry'))), P('북 한 박에 점 하나가 꺼진다'));
  for (let i = 0; i < 4; i++) r = await beat();
  ok(r.left === 3 && (await page.$$('#beats i.on')).length === 3 && await page.$eval('#beats', e => e.classList.contains('hurry')), P('세 박 남으면 점이 붉어진다'));
  await page.click('#btnHow'); ok((await beat()) === null && (await st()).left === 3, P('놀이법 창이 떠 있는 동안에는 북이 세지 않는다')); await page.keyboard.press('Escape');
  r = await beat(); r = await beat(); ok(r.left === 1 && (await st()).phase === 'duel', P('마지막 박 전까지는 기다린다'));
  r = await beat(); b = await st();
  ok(r.left === 0 && r.timeout && b.phase === 'review' && b.coins === coins && /북이 다 울렸다/.test(await T('#say .rev')) && same(await page.$$eval('#say .col li.hl b', e => e.map(x => x.textContent)), [a.duel[0].t]) && (await page.$$eval('#duel .seal', e => e.map(x => x.textContent))).join() === '放', P('북이 다 울리면 못 가른 것으로 친다'));
  ok((await beat()) === null, P('되짚는 동안에는 북이 세지 않는다'));
  await page.click('#btnAck'); b = await st(); ok(b.phase === 'hear' && b.pos === 5, P('다음 사건'));

  // 사건 6: 글쇠로만. 화살표로 피고를 옮기고 Enter 로 지목, 한글 자판 상태의 글쇠도 먹는다
  s = b;
  await page.keyboard.press('ArrowRight'); ok(await page.evaluate(() => document.activeElement.dataset.s) === '0', P('화살표를 처음 누르면 첫 피고에 선다'));
  await page.keyboard.press('ArrowRight'); ok(await page.evaluate(() => document.activeElement.dataset.s) === '1', P('오른쪽 화살표'));
  const pos0 = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return [r.left, r.top]; });
  await page.keyboard.press('ArrowDown'); const pos1 = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return [r.left, r.top, document.activeElement.dataset.s]; });
  ok(Math.abs(pos1[0] - pos0[0]) < 2 && pos1[1] > pos0[1] + 20, P('아래 화살표는 바로 아랫줄 같은 칸으로'));
  await page.keyboard.press('ArrowUp'); ok(await page.evaluate(() => document.activeElement.dataset.s) === '1', P('위 화살표로 돌아온다'));
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); ok(await page.evaluate(() => document.activeElement.dataset.s) === String(s.names.length - 1), P('왼쪽 끝에서 더 가면 맨 끝 피고로'));
  ok((await st()).phase === 'hear' && (await st()).anger === 1, P('옮기는 것만으로는 지목되지 않는다'));
  await key('ㅇ', 'KeyD'); ok((await st()).shown === 2, P('한글 자판 상태에서도 D 자리 글쇠로 더 듣는다'));
  await page.focus(`[data-s="${s.x}"]`); await page.keyboard.press('Enter'); a = await st(); coins += 3;
  ok(a.phase === 'duel' && a.coins === coins, P('Enter 로 지목한다'));
  await key(sideOf(a, a.duel[0].own) === 'L' ? 'ㄹ' : 'ㅓ', sideOf(a, a.duel[0].own) === 'L' ? 'KeyF' : 'KeyJ'); ok((await st()).at === 1, P('한글 자판 상태에서도 F · J 자리 글쇠로 가른다'));
  await page.keyboard.press(sideOf(a, a.duel[1].own) === 'L' ? 'f' : 'j'); await page.keyboard.press(sideOf(a, a.duel[2].own) === 'L' ? 'f' : 'j'); coins += 3 + 2;
  b = await st(); ok(b.pos === 6 && b.coins === coins && b.streak === 1, P('글쇠만으로 사건 하나를 끝낸다'));
  // 사건 7 · 8: 첫 마디에 바르게. 연승 덤 +1, +2
  ok(await solve(false) === 5 + 3 + 2 + 1, P('연승 둘째: 덤 1냥')); coins += 11;
  ok((await st()).lv === 1 && (await page.$$('#hudRun .pips i.on')).length === 1, P('연승 둘이면 가락 한 겹'));
  ok(await solve(false) === 5 + 3 + 2 + 2, P('연승 셋째: 덤 2냥')); coins += 12;

  // ---------- 하루 마감 ----------
  b = await st();
  const res = await page.evaluate(() => JP.result(window.WONNIM.G.S));
  ok(b.ov === 'end' && b.phase === 'end' && !b.run && !b.busy && coins === 57 && res.profit === 57, P('사건 여덟을 다 보면 마감 창이 뜬다'));
  ok(same([await T('#ldFee'), await T('#ldDuel'), await T('#ldBonus'), await T('#ldSum')], [String(res.fees), String(res.duels), String(res.bonus), '57']) && res.fees + res.duels + res.bonus === 57 && same([res.right, res.wrong, res.won, res.lostDuel, res.helped, res.early, res.top], [7, 1, 5, 2, 1, 4, 3]), P('장부 네 줄이 규칙의 셈과 같다'));
  ok(/60냥에 3냥 모자란다/.test(await T('#ldVerdict')) && await page.$eval('#ldVerdict', e => e.style.visibility === 'visible') && /범인을 7번/.test(await T('#ovBody')) && /오판 1번/.test(await T('#ovBody')) && /족보를 편 사건 1건/.test(await T('#ovBody')), P('마감 창의 글'));
  ok((await page.$$('#ovBody table.missed tr')).length === 3 && same(await page.$$eval('#ovBody table.missed td:nth-child(2)', e => e.map(x => x.textContent)), ['대질', '오판', '대질']), P('오늘 놓친 것 세 줄'));
  let d = await db();
  ok(same(d.day.d3, { best: 57, days: 1, pass: false }) && Object.keys(d.f).length === 8 && Object.keys(d.f).every(k => /^d3\|/.test(k)) && Object.values(d.f).filter(v => v[1] === 1).length === 4, P('기록이 저장된다(깨끗이 끝낸 사건 넷)'));
  await page.keyboard.press('Escape'); ok((await st()).ov === 'end', P('마감 창은 Esc 로 닫히지 않는다'));
  ok(await inView('#ovBody [data-act="again"]') || kind === 'phone', P('한 번 더 단추')); await noSide('마감');
  ok(/陰陽失調/.test(await T('#ovBody [data-act="nextday"]')), P('다음 날 단추'));
  await page.click('#ovBody [data-act="again"]'); b = await st();
  ok(b.ov === 'intro' && b.di === 2 && b.coins === 0 && b.pos === -1 && (await T('#coinN')) === '0', P('한 번 더: 같은 날을 새로'));
  await page.click('#ovBody [data-act="home"]');
  ok(await hid('#scrGame') && !(await hid('#scrTitle')) && /1일 · 최고 57냥/.test(await T('[data-day="2"]')) && !(await page.$eval('[data-day="2"]', e => e.classList.contains('done'))), P('처음 화면에 기록이 적힌다'));

  // ---------- 다 맞힌 하루(첫째 날): 98냥 · 뗌 ----------
  await page.click('[data-day="0"]'); await page.click('#ovBody [data-act="open"]');
  let sum = 0; for (let i = 0; i < 8; i++) sum += await solve(false);
  b = await st();
  ok(b.ov === 'end' && sum === 98 && (await T('#ldSum')) === '98' && /60냥을 넘겼다. 六淫의 날을 뗐다. 새 기록/.test(await T('#ldVerdict')) && await page.$eval('#ldVerdict', e => e.classList.contains('pass')) && !(await page.$('#ovBody table.missed')) && b.lv === 4, P('다 맞히면 98냥 · 뗌'));
  d = await db(); ok(same(d.day.d1, { best: 98, days: 1, pass: true }), P('뗀 기록'));
  await page.click('#ovBody [data-act="nextday"]'); b = await st(); ok(b.ov === 'intro' && b.di === 1 && /七情/.test(await T('#ovBody h2')), P('다음 날로 간다'));
  // 파직: 오판 셋
  await page.click('#ovBody [data-act="open"]');
  for (let i = 0; i < 3; i++) { s = await st(); await page.click(`[data-s="${(s.x + 1) % s.names.length}"]`); if (i === 2) ok(/원성 3 \/ 3 · 파직이다/.test(await T('#say .pen')), P('셋째 오판: 파직을 알린다')); await page.click('#btnAck'); }
  b = await st(); const res2 = await page.evaluate(() => JP.result(window.WONNIM.G.S));
  ok(b.ov === 'end' && res2.closed && res2.left === 5 && !res2.pass && /원성이 다 차서 파직되었다/.test(await T('#ldVerdict')) && /파직되어 못 본 사건 5건/.test(await T('#ovBody')) && (await page.$$('#ovBody table.missed tr')).length === 3, P('오판 셋이면 그날로 파직'));
  await page.click('#ovBody [data-act="home"]');
  ok(await page.$eval('[data-day="0"]', e => e.classList.contains('done')) && /뗌/.test(await T('[data-day="0"]')) && /1일 · 최고 0냥/.test(await T('[data-day="1"]')), P('뗀 날에 표시가 붙는다'));

  // ---------- 빠르기 ----------
  await page.click('#btnPace'); await page.click('[data-day="3"]'); await page.click('#ovBody [data-act="open"]');
  s = await st(); await page.click(`[data-s="${s.x}"]`); a = await st();
  ok(a.pace === 'fast' && a.left === 5 && (await page.$$('#beats i')).length === 5 && /불호령/.test(await T('#hudDay')), P('불호령: 북 5박'));
  for (let i = 0; i < 4; i++) r = await beat(); ok(r.left === 1, P('불호령: 넷째 박까지는 기다린다')); r = await beat(); ok(r.timeout && (await st()).phase === 'review', P('불호령: 다섯째 박에 끝난다'));
  await page.click('#btnAck'); await page.click('#btnQuit'); ok((await st()).ov === 'quit', P('그만 창')); await page.click('#ovBody [data-act="close"]'); ok((await st()).run && (await st()).phase === 'hear', P('계속 본다'));
  await page.click('#btnQuit'); await page.click('#ovBody [data-act="home"]'); ok((await st()) === null && !(await db()).day.d4, P('그만두면 기록에 남지 않는다'));
  await page.click('#btnPace'); await page.click('[data-day="3"]'); await page.click('#ovBody [data-act="open"]');
  s = await st(); await page.click(`[data-s="${s.x}"]`); a = await st();
  ok(a.pace === 'slow' && !a.cd && (await page.$$('#beats i')).length === 0 && /북이 박을 세지 않는다/.test(await T('#beats')) && (await beat()) === null && (await st()).phase === 'duel', P('느긋: 북이 세지 않는다'));
  await page.click('#btnQuit'); await page.click('#ovBody [data-act="home"]'); await page.click('#btnPace'); ok((await db()).pace === 'mid', P('빠르기를 보통으로 되돌린다'));

  // ---------- 여덟 날 모두: 마당이 덱의 차례로 놓이고, 사건 하나가 끝까지 간다 ----------
  for (let di = 0; di < 8; di++) {
    await open(`&seed=${5 + di}&day=${di}`);
    await page.click('#ovBody [data-act="open"]'); s = await st();
    const m = `날 ${di + 1}`;
    ok(same(await page.$$eval('#yard .sus b', e => e.map(x => x.textContent)), s.names) && same(await page.$$eval('#yard .sus', e => e.map(x => x.dataset.s)), s.names.map((_, i) => String(i))), P(`${m}: 마당의 차례`));
    ok(await page.$$eval('#yard .sus', e => e.every(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().width > 40)), P(`${m}: 이름이 호패를 넘치지 않는다`));
    ok(await page.$eval('#court', e => e.scrollWidth <= e.clientWidth + 1), P(`${m}: 마당이 옆으로 넘치지 않는다`)); await noSide(m);
    if (kind === 'desktop') ok(await inView('#yard') && await inView('#plaint'), P(`${m}: 고변과 마당이 한 화면에 든다`));
    ok((await T('#ans .lb')) === (di === 7 ? '皆屬於' : '犯人') && (await page.$$('#clues .clue')).length === s.clues.length && (s.clues.length > 1 || (await page.$eval('#btnMore', e => e.disabled) && /더 들을 말이 없다/.test(await T('#btnMore')))), P(`${m}: 고변의 꼴`));
    if (di === 7) ok(await page.$eval('#yard', e => e.classList.contains('grouped')) && same(await page.$$eval('#yard .gl', e => e.map(x => x.textContent)), ['五臟', '上下', '六氣', '補入']) && same(await page.$$eval('#yard .grp', e => e.map(x => x.querySelectorAll('.sus').length)), [5, 2, 5, 1]), P('여덟째 날: 갈래끼리 묶여 앉는다'));
    else ok(!(await page.$eval('#yard', e => e.classList.contains('grouped'))), P(`${m}: 한 판에 앉는다`));
    const early = s.clues.length > 1, got = await solve(false); b = await st();
    ok(got === 3 + (early ? 2 : 0) + 3 + 2 && b.pos === 1 && b.phase === 'hear' && b.streak === 1, P(`${m}: 사건 하나를 끝까지`));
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
  await require('../../kit/test/rec.cjs')(page, 'jaepan', (c, m) => ok(c, P(m)), { done: true, right: true, wrong: true, hint: '족보' });
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  for (const kind of ['desktop', 'phone']) await run(browser, kind);
  await browser.close();
  console.log(bad.length ? `ui 실패 ${bad.length} / ${n}` : `ui ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
