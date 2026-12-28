// 처방전 검수대 화면 검사(연출을 끈 채: ?fast=1 · 시계는 검사가 직접 돌린다). 책상 크기와 휴대폰 크기를 본다.   node test/ui.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const KEY = 'simsa.v1', WANT = ['tap', 'page', 'drum', 'bell', 'deny', 'tick', 'stamp', 'wrong', 'good', 'rim', 'gong', 'lose'];      // WANT: 한 판을 돌면 꼭 나가야 하는 떨림 무늬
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
  // 연출을 끈 채로는 기다림이 없어 중간 화면이 곧바로 지워진다 → 기다림이 시작될 때의 화면을 적어 두고 그것을 본다
  const open = async q => { await page.goto('file://' + PAGE + '?fast=1&lv=5' + (q || '')); await page.evaluate(() => { const w = JU.wait; window.__snaps = []; JU.wait = function (ms) { window.__snaps.push({ ms, say: document.getElementById('say').innerHTML, slip: document.getElementById('slip').innerHTML, mid: document.getElementById('padMid').textContent }); if (window.__snaps.length > 40) window.__snaps.shift(); return w.apply(this, arguments); }; }); };
  const snap = ms => page.evaluate(ms => { const x = window.__snaps.filter(s => s.ms === ms).pop(); if (!x) return null; const d = document.createElement('div'); d.innerHTML = x.say; const e = document.createElement('div'); e.innerHTML = x.slip; return { chips: Array.from(d.querySelectorAll('.chip')).map(c => ({ cls: c.className, dis: c.disabled })), truth: (e.querySelector('.truth b') || {}).textContent || '', mid: x.mid }; }, ms);
  const T = sel => page.$eval(sel, e => e.textContent);
  const P = m => `[${kind}] ${m}`;
  const st = () => page.evaluate(() => { const G = window.SIMSA.G, S = G.S, R = window.SIMSA.R; if (!S) return null; const d = S.desk; return { phase: S.phase, busy: G.busy, run: G.run, ov: document.getElementById('ov').hidden ? '' : G.ovId, t: S.t, di: S.di, act: S.act, pace: S.pace, no: d && d.no, one: d && d.one, head: d && d.head, lines: d ? d.lines.map(l => ({ s: l.s, rel: l.rel, reg: l.reg, isNew: l.isNew, vals: l.vals.slice() })) : [], bad: d && d.bad, fix: d && d.fix, wait: S.wait.map(x => x.no), arrived: S.arrived, served: S.served, lost: S.lost, coins: S.coins, shown: G.shown, strikes: S.strikes, streak: S.streak, mark: S.mark, lv: G.lv, n: S.n, fee: R.fee, fixBonus: R.fix, combo: R.combo, seats: R.seats, pass: R.pass, maxStrikes: R.strikes, gap: R.pace[S.pace] }; });
  const tick = sec => page.evaluate(s => window.SIMSA.step(s), sec);
  const desk = async () => { for (let i = 0; i < 300; i++) { const s = await st(); if (!s || s.phase !== 'idle' || s.ov === 'end') return s; await tick(.1); } return st(); };
  const other = s => { for (let i = 0; i < s.lines.length; i++) for (let j = 0; j < s.lines[i].vals.length; j++) if (!s.bad || s.bad.k !== i + '-' + j) return i + '-' + j; return null; };
  const noSide = async m => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), P(m + ': 옆으로 넘치지 않는다'));
  const inView = sel => page.$eval(sel, e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= -1 && r.left >= -1 && r.bottom <= window.innerHeight + 1 && r.right <= window.innerWidth + 1; });
  const db = () => page.evaluate(() => JSON.parse(localStorage.getItem('simsa.v1') || '{}'));
  // 맞게 본다(고쳐 적기까지). 돌려주는 것: 그 장의 결과 종류
  const right = async (s, fixRight) => {
    if (s.bad) { await page.click(`[data-tk="${s.bad.k}"]`); await page.click('#btnReject'); const a = await st(); if (a.phase === 'fix') { const i = fixRight === false ? s.fix.findIndex(v => v !== s.bad.was) : s.fix.indexOf(s.bad.was); await page.click(`[data-fix="${i}"]`); } return 'caught'; }
    await page.click('#btnPass'); return 'pass-ok';
  };

  // ---------- 처음 화면 ----------
  await open('&seed=11');
  ok(await page.title() === '세포막 검문소', P('제목'));
  ok((await page.$$('#days [data-day]')).length === 6 && (await page.$$('#days [data-bookday]')).length === 6, P('날 여섯 · 규정집 단추 여섯'));
  ok(await page.$eval('#scrGame', e => e.hidden) && await page.$eval('#ov', e => e.hidden), P('처음에는 놀이 화면과 창이 닫혀 있다'));
  await noSide('처음 화면');
  ok(/규정 1장/.test(await T('[data-day="0"]')) && /규정 6장/.test(await T('[data-day="5"]')) && /볼티모어 여섯 군/.test(await T('[data-day="0"]')) && /병과 유행/.test(await T('[data-day="5"]')), P('날마다 규정 이름과 장 수'));
  ok((await T('#btnPace')) === '빠르기 보통' && /13초에서 10초/.test(await T('#optNote')) && (await T('#btnSolo')) === '지난 규정 섞음', P('처음 빠르기는 보통 · 지난 규정 섞음'));
  await page.click('#btnPace'); ok((await T('#btnPace')) === '빠르기 유행철' && /9초에서 6.5초/.test(await T('#optNote')) && (await db()).pace === 'fast', P('빠르기 장날이 저장된다'));
  await page.click('#btnPace'); ok((await T('#btnPace')) === '빠르기 느긋' && /연습/.test(await T('#optNote')), P('빠르기 느긋은 연습'));
  await page.click('#btnPace'); ok((await T('#btnPace')) === '빠르기 보통' && (await db()).pace === 'mid', P('다시 보통'));
  await page.click('#btnSolo'); ok((await T('#btnSolo')) === '그날 규정만' && (await db()).solo === true && /그날 규정만/.test(await T('#optNote')), P('그날 규정만이 저장된다'));
  await page.click('#btnSolo'); ok((await T('#btnSolo')) === '지난 규정 섞음' && (await db()).solo === false, P('다시 섞음'));
  ok((await T('#btnSound')) === '소리 켬', P('소리는 켜진 채로 시작'));
  await page.click('#btnSound'); ok((await T('#btnSound')) === '소리 끔' && (await db()).sound === false, P('소리 끄기가 저장된다'));
  await page.click('#btnSound'); ok((await T('#btnSound')) === '소리 켬', P('소리 다시 켜기'));
  await page.click('[data-act="how"]');
  ok(!(await page.$eval('#ov', e => e.hidden)) && /딱 하나/.test(await T('#ovBody')) && (await page.$$('#ovBody ol > li')).length === 9, P('놀이법 창'));
  ok(await page.$eval('#ovBox', e => e.getBoundingClientRect().bottom <= window.innerHeight && e.getBoundingClientRect().top >= 0), P('창이 화면 안에 든다'));
  await page.keyboard.press('Escape'); ok(await page.$eval('#ov', e => e.hidden), P('Esc 로 창을 닫는다'));
  await page.click('[data-bookday="3"]');
  ok((await page.$$('#ovBody .tabb')).length === 1 && /HIV/.test(await T('#ovBody .tabb.on')) && (await page.$$('#ovBody table.book')).length === 5 && (await page.$$('#ovBody table.book tr')).length === 3 + 3 + 4 + 2 + 1 + 5, P('처음 화면의 규정집: 그날 규정 한 장 · 표 둘(갈래 넷 · 갈래마다 열여덟)'));
  ok(await page.$$eval('#ovBody .tv', e => e.length > 20 && e.every(x => x.querySelector('b').textContent.length > 0)), P('규정집의 값들'));
  await noSide('규정집');
  await page.mouse.click(4, 4); ok(await page.$eval('#ov', e => e.hidden), P('창 밖을 눌러 닫는다'));

  // ---------- 첫째 날 ----------
  await page.click('[data-day="0"]');
  let s = await st();
  ok(s && s.ov === 'intro' && !s.run && s.phase === 'idle' && same(s.act, [0]) && s.pace === 'mid' && s.n === 12, P('하루를 고르면 안내 창이 뜨고 아직 문은 안 열렸다'));
  ok(/첫째 날/.test(await T('#ovBody h2')) && /볼티모어/.test(await T('#ovBody h2')) && /13초에서 10초/.test(await T('#ovBody')), P('안내 창: 날 · 규정 · 빠르기'));
  await tick(30); s = await st(); ok(s.t === 0 && s.arrived === 0, P('문을 열기 전에는 시계가 안 간다'));
  await page.keyboard.press('Escape'); ok((await st()).ov === 'intro', P('안내 창은 Esc 로 안 닫힌다'));
  await page.click('#ovBody [data-act="book"]'); ok((await st()).ov === 'book' && /볼티모어/.test(await T('#ovBody .tabb.on')), P('안내 창에서 규정집 먼저 보기'));
  await page.click('#ovBody [data-act="close"]'); ok((await st()).ov === 'intro', P('규정집을 덮으면 안내 창으로 돌아온다'));
  await page.click('#ovBody [data-act="open"]'); s = await st();
  ok(s.ov === '' && s.run && !(await page.$eval('#scrGame', e => e.hidden)) && await page.$eval('#scrTitle', e => e.hidden), P('문을 연다'));
  ok(/첫째 날/.test(await T('#hudDay')) && /보통/.test(await T('#hudDay')) && (await T('#coinN')) === '0' && (await page.$$('#hudStrikes i')).length === 3 && (await page.$$('#hudStrikes i.on')).length === 0 && (await page.$$('#seats .seat')).length === 3, P('위 줄: 날 · 빠르기 · 엽전 0 · 벌점 칸 셋 · 자리 셋'));
  ok((await page.$$('#regs .regb')).length === 1, P('오늘의 규정 한 장'));
  s = await desk();
  ok(s.phase === 'check' && s.no === 1 && s.arrived === 1 && s.wait.length === 0, P('첫 손님이 검수대에 온다'));
  await noSide('놀이 화면');
  ok(await inView('#btnPass') && await inView('#btnReject') && await inView('#slip'), P('처방전과 도장 둘이 화면 안에 있다'));
  ok(await page.$eval('#hud', e => e.getBoundingClientRect().height < (window.innerWidth < 861 ? 84 : 60)), P('위 줄이 넘치지 않는다'));
  // 처방전이 규칙의 것과 같다
  const checkSlip = async (s, m) => {
    const dom = await page.evaluate(() => ({ lines: Array.from(document.querySelectorAll('#slip .ln')).map(l => ({ left: l.querySelector('.lcell b').textContent, toks: Array.from(l.querySelectorAll('.tok')).map(t => ({ k: t.dataset.tk, v: t.querySelector('b').textContent, ko: (t.querySelector('i') || {}).textContent || '', cls: t.className, attrs: t.getAttributeNames().sort().join(','), dis: t.disabled })) })), head: document.querySelector('#slip .subj b').textContent, no: document.querySelector('#slip .no').textContent, html: document.getElementById('slip').innerHTML }));
    ok(dom.lines.length === s.lines.length && same(dom.lines.map(l => l.toks.map(t => t.v)), s.lines.map(l => l.vals)), P(`${m}: 줄과 값이 규칙의 것과 같다`));
    ok(dom.no.replace(/\s/g, '') === `${s.no}번`, P(`${m}: 번호`));
    if (s.one) ok(dom.head === s.head.s && s.lines.every(l => l.s === s.head.s), P(`${m}: 한 대상 처방전의 머리`)); else ok(same(dom.lines.map(l => l.left), s.lines.map(l => l.s)), P(`${m}: 묶음 처방전은 줄마다 대상`));
    ok(dom.lines.every((l, i) => l.toks.every((t, j) => t.k === i + '-' + j)), P(`${m}: 값의 자리 이름`));
    // 틀린 값이 화면에 티 나지 않는다: 값들의 class · 속성이 모두 같고, 바른 값은 어디에도 적혀 있지 않다
    const flat = dom.lines.reduce((a, l) => a.concat(l.toks), []);
    ok(new Set(flat.map(t => t.cls)).size === 1 && new Set(flat.map(t => t.attrs)).size === 1 && flat.every(t => !t.dis), P(`${m}: 값들이 겉으로 똑같다(틀린 값에 표가 없다)`));
    if (s.bad && !s.lines.some(l => l.vals.indexOf(s.bad.was) >= 0)) ok(dom.html.indexOf(s.bad.was) < 0, P(`${m}: 바른 값이 미리 적혀 있지 않다`));
    ok(s.one || !/class="mug"/.test(dom.html), P(`${m}: 명단에는 사진이 없다`));
    return dom;
  };
  await checkSlip(s, '첫 장');
  ok(/짚고 거부/.test(await T('#padMid')), P('할 일 안내'));
  // 짚지 않고 退
  await page.click('#btnReject'); let s2 = await st();
  ok(s2.phase === 'check' && s2.served === 0 && /먼저 짚고/.test(await T('#padMid')) && await page.$eval('#padMid', e => e.classList.contains('warn')) && !(await page.$eval('#btnReject', e => e.classList.contains('armed'))), P('짚지 않고 退를 누르면 안 찍히고 알려 준다'));
  // 짚기
  const k0 = other(s) || '0-0';
  await page.click(`[data-tk="${k0}"]`); s2 = await st();
  ok(s2.mark === k0 && (await page.$$('#slip .tok.marked')).length === 1 && await page.$eval(`[data-tk="${k0}"]`, e => e.classList.contains('marked')) && await page.$eval('#btnReject', e => e.classList.contains('armed')) && /짚었다/.test(await T('#padMid')), P('값을 누르면 짚인다 · 退가 켜진다'));
  const all = s.lines.reduce((a, l, i) => a.concat(l.vals.map((_, j) => i + '-' + j)), []), k1 = all.find(k => k !== k0);
  if (k1) { await page.click(`[data-tk="${k1}"]`); ok((await st()).mark === k1 && (await page.$$('#slip .tok.marked')).length === 1, P('다른 값을 누르면 그쪽으로 옮겨 짚인다')); await page.click(`[data-tk="${k1}"]`); }
  else await page.click(`[data-tk="${k0}"]`);
  ok((await st()).mark === null && (await page.$$('#slip .tok.marked')).length === 0 && !(await page.$eval('#btnReject', e => e.classList.contains('armed'))), P('다시 누르면 뗀다'));
  // 글쇠: 화살표로 옮기고 Enter 로 짚는다
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('ArrowRight'); ok(await page.evaluate(() => document.activeElement && document.activeElement.dataset.tk) === '0-0', P('화살표를 누르면 첫 값에 온다'));
  if (s.lines.length > 1) { await page.keyboard.press('ArrowDown'); ok(await page.evaluate(() => document.activeElement.dataset.tk) === '1-0', P('아래 화살표: 다음 줄')); await page.keyboard.press('ArrowUp'); }
  await page.keyboard.press('Enter'); ok((await st()).mark === '0-0', P('Enter 로 짚는다')); await page.keyboard.press('Enter'); ok((await st()).mark === null, P('Enter 로 뗀다'));

  // 하루를 돈다: 처음 두 번은 일부러 틀린다(놓침 · 괜히 돌려보냄), 나머지는 맞게. 고쳐 적기는 한 번 틀리게
  const seen = {}; let coins = 0, streak = 0, strikes = 0, fixWrongDone = false, guard = 0;
  while (guard++ < 40) {
    s = await desk(); if (!s || s.phase !== 'check') break;
    await checkSlip(s, `${s.no}번`);
    const want = s.bad && !seen.missed ? 'missed' : !s.bad && !seen['clean-rejected'] ? 'clean-rejected' : s.bad ? 'caught' : 'pass-ok';
    if (want === 'missed') {
      await page.keyboard.press('j'); s2 = await st(); strikes++; streak = 0;
      ok(s2.phase === 'review' && s2.strikes === strikes && s2.streak === 0 && s2.coins === coins, P('틀린 장에 合(J 글쇠): 벌점 · 연속 끊김'));
      ok(/틀린 값을 놓쳤다/.test(await T('#say')) && (await T('#say')).indexOf(s.bad.was) >= 0 && (await T('#say')).indexOf(s.bad.now) >= 0 && new RegExp(`벌점 ${strikes} / 3`).test(await T('#say')), P('되짚기: 무엇이 틀렸고 바른 값이 무엇인지'));
      ok(await page.$eval(`[data-tk="${s.bad.k}"]`, e => e.classList.contains('wrong') && e.disabled) && (await page.$$('#slip .tok.wrong')).length === 1 && (await T('#slip .truth b')) === s.bad.was, P('되짚기: 틀린 값에 줄이 그어지고 바른 값이 옆에 적힌다'));
      ok(await page.$eval('#ink', e => e.classList.contains('on') && e.classList.contains('hap') && e.textContent === '통과'), P('合 도장 자국'));
      ok((await page.$$('#hudStrikes i.on')).length === strikes, P('위 줄의 벌점'));
      const t0 = s2.t, a0 = s2.arrived; await tick(40); s2 = await st(); ok(s2.t === t0 && s2.arrived === a0, P('되짚는 동안은 시계가 선다'));
      await page.click('#btnPass'); await page.keyboard.press('f'); ok((await st()).phase === 'review' && (await st()).served === s.served + 1, P('되짚는 동안 도장은 안 먹는다'));
      ok(await inView('#btnAck'), P('알겠다 단추가 화면 안에 있다')); await noSide('되짚기');
      await page.click('#btnAck'); seen.missed = 1;
    } else if (want === 'clean-rejected') {
      await page.click('[data-tk="0-0"]'); await page.keyboard.press('f'); s2 = await st(); strikes++; streak = 0;
      ok(s2.phase === 'review' && s2.strikes === strikes && s2.coins === coins, P('맞는 장에 退(F 글쇠): 벌점'));
      ok(/틀린 데가 없는 서류이었다|틀린 데가 없는 서류였다/.test(await T('#say')) && (await T('#say')).indexOf(s.lines[0].vals[0]) >= 0 && /맞는 값이다/.test(await T('#say')), P('되짚기: 틀린 데가 없었다'));
      ok(await page.$eval('[data-tk="0-0"]', e => e.classList.contains('okv')) && (await page.$$('#slip .tok.wrong')).length === 0 && (await page.$$('#slip .truth')).length === 0, P('되짚기: 짚은 값에 「맞는 값」 표'));
      ok(await page.$eval('#ink', e => e.classList.contains('toe') && e.textContent === '거부'), P('退 도장 자국'));
      await page.keyboard.press('Enter'); seen['clean-rejected'] = 1;      // 알겠다 단추가 잡혀 있어 Enter 로 넘어간다
    } else if (want === 'caught') {
      await page.click(`[data-tk="${s.bad.k}"]`); await page.click('#btnReject'); s2 = await st(); streak++;
      const bonus = Math.min(s.combo, streak - 1); coins += s.fee + bonus;
      ok(s2.streak === streak && s2.coins === coins && s2.strikes === strikes, P(`틀린 값을 짚어 退: 삯 ${s.fee} + 덤 ${bonus}`));
      if (s.fix) {
        ok(s2.phase === 'fix' && same(await page.$$eval('#say .chip b', e => e.map(x => x.textContent)), s.fix) && /잡았다/.test(await T('#say')) && (await T('#say')).indexOf(s.lines[s.bad.l].s) >= 0, P('고쳐 적기: 후보가 규칙의 것과 같다'));
        ok(await page.$eval(`[data-tk="${s.bad.k}"]`, e => e.classList.contains('caught') && e.disabled) && (await page.$$('#slip .truth')).length === 0, P('고쳐 적기 전에는 바른 값이 처방전에 안 적힌다'));
        ok(await page.$$eval('#say .chip', e => e.every(c => { const r = c.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1; })), P('후보가 모두 화면 안에 있다'));
        const t0 = s2.t; await tick(40); ok((await st()).t === t0, P('고쳐 적는 동안은 시계가 선다'));
        const good = s.fix.indexOf(s.bad.was), wrongI = s.fix.findIndex(v => v !== s.bad.was);
        if (!fixWrongDone) {
          await page.click(`[data-fix="${wrongI}"]`); fixWrongDone = true;
          const sn = await snap(1100);
          ok(sn && /nope/.test(sn.chips[wrongI].cls) && /right/.test(sn.chips[good].cls) && sn.chips.every(c => c.dis) && sn.truth === s.bad.was && /붉게/.test(sn.mid), P('틀리게 고르면 바른 후보가 붉게 · 처방전에 바른 값이 적힌다'));
          s2 = await st(); ok(s2.coins === coins && s2.strikes === strikes && s2.streak === streak, P('틀리게 고쳐도 벌은 없다'));
        } else {
          await page.keyboard.press(String(good + 1)); coins += s.fixBonus;
          const sn = await snap(480);
          s2 = await st(); ok(s2.coins === coins && sn && /right/.test(sn.chips[good].cls) && sn.chips.filter(c => /nope/.test(c.cls)).length === 0 && sn.truth === s.bad.was && /바르게 고쳤다/.test(sn.mid), P(`숫자 글쇠로 바르게 고친다: 덤 ${s.fixBonus}`));
        }
        seen.fix = 1;
      }
      seen.caught = 1;
    } else {
      await page.click('#btnPass'); s2 = await st(); streak++;
      const bonus = Math.min(s.combo, streak - 1); coins += s.fee + bonus;
      ok(s2.streak === streak && s2.coins === coins && s2.strikes === strikes, P(`맞는 장에 合: 삯 ${s.fee} + 덤 ${bonus}`));
      seen['pass-ok'] = 1;
    }
    s2 = await st(); ok(s2.ov === 'end' || (s2.phase === 'idle' && (await page.$eval('#slip', e => e.innerHTML)) === '' && (await T('#coinN')) === String(coins)), P(`${s.no}번을 보내면 검수대가 비고 엽전이 맞는다`));
    if (s2.ov === 'end') break;
  }
  ok(seen.missed && seen['clean-rejected'] && seen.caught && seen['pass-ok'] && seen.fix, P('네 가지 결과와 고쳐 적기를 다 봤다 ' + JSON.stringify(seen)));
  // 하루 마감
  s = await st(); const res = await page.evaluate(() => GS.result(window.SIMSA.G.S));
  ok(s.ov === 'end' && res.served === 12 && res.miss === 2 && res.profit === coins, P('열두 손님을 보면 하루 마감'));
  ok((await T('#ldFee')) === String(res.fees) && (await T('#ldBonus')) === String(res.bonus) && (await T('#ldFix')) === String(res.fixes) && (await T('#ldSum')) === String(res.profit), P('장부의 숫자'));
  ok((await page.$$('#ovBody .missed tr')).length === 2 && /오늘 잘못 본 것/.test(await T('#ovBody')), P('오늘 잘못 본 것 두 줄'));
  ok(new RegExp(res.pass ? '뗐다' : '모자란다').test(await T('#ldVerdict')) && await page.$eval('#ldVerdict', e => e.style.visibility === 'visible'), P('마감 판정'));
  let d = await db(); ok(d.day.r1 && d.day.r1.days === 1 && d.day.r1.best === res.profit && d.day.r1.pass === res.pass && Object.keys(d.f).length > 10, P('기록 · 통계가 저장된다'));
  await page.keyboard.press('Escape'); ok((await st()).ov === 'end', P('마감 창은 Esc 로 안 닫힌다'));
  await noSide('하루 마감');
  await page.click('#ovBody [data-act="home"]');
  ok(!(await page.$eval('#scrTitle', e => e.hidden)) && new RegExp(`1일 · 최고 ${res.profit} ATP`).test(await T('[data-day="0"]')) && (await page.$eval('[data-day="0"]', e => e.classList.contains('done'))) === res.pass, P('처음 화면에 기록이 적힌다'));

  // ---------- 손님 줄 · 규정집 · 문 닫음(셋째 날) ----------
  await open('&seed=31'); await page.click('[data-day="2"]');
  ok(/지난 규정/.test(await T('#ovBody')) && /볼티모어 여섯 군/.test(await T('#ovBody')) && /입자와 파지/.test(await T('#ovBody h2')), P('셋째 날 안내: 지난 규정도 섞인다'));
  await page.click('#ovBody [data-act="open"]'); s = await desk();
  ok(same(s.act, [0, 1, 2]) && (await page.$$('#regs .regb')).length === 3 && (await page.$$('#regs .regb.new')).length === 1 && /입자와 파지/.test(await T('#regs .regb.new')), P('오늘의 규정 셋 · 새 규정에 표'));
  ok((await page.$$('#slip .lcell u')).length === s.lines.length && same(await page.$$eval('#slip .ln', e => e.map(x => x.classList.contains('new'))), s.lines.map(l => l.isNew)), P('줄마다 규정 표 · 새 규정의 줄은 붉게'));
  // 아무것도 안 하면 자리가 찬다
  const g = s.gap; await tick(g[0] + .2); ok((await page.$$('#seats .tag')).length === 1 && same((await st()).wait, [2]), P('둘째 손님은 자리에 앉는다'));
  const due = await page.$eval('#due i', e => e.style.transform); ok(/scaleX\(0?\.\d+\)|scaleX\(0\)/.test(due), P('다음 손님까지 막대 ' + due));
  await tick(g[0] * 2); s2 = await st();
  ok(same(s2.wait, [2, 3, 4]) && (await page.$$('#seats .tag')).length === 3 && await page.$eval('#queue', e => e.classList.contains('full')) && s2.lost === 0, P('자리 셋이 찬다 · 가득 찼다는 표'));
  ok(/자리가 찼다/.test(await T('#padMid')), P('자리가 찼다고 알려 준다'));
  await tick(g[0]); s2 = await st();
  ok(s2.lost === 1 && same(s2.wait, [3, 4, 5]) && s2.no === 1 && /그냥 갔다/.test(await T('#padMid')) && same(await page.$$eval('#seats .tag b', e => e.map(x => x.textContent)), ['3번', '4번', '5번']), P('넘치면 맨 앞 손님이 간다 · 검수대의 장은 그대로'));
  // 규정집: 짚은 줄의 규정으로 펴진다 · 펴 놓아도 시계는 간다
  const li = s.lines.length - 1; await page.click(`[data-tk="${li}-0"]`); await page.keyboard.press('r');
  s2 = await st(); ok(s2.ov === 'book' && (await page.$$('#ovBody .tabb')).length === 3 && (await T('#ovBody .tabb.on')) === await page.evaluate(r => window.SIMSA.D.regs[r].han, s.lines[li].reg), P('규정집(R 글쇠): 짚은 줄의 규정으로 펴진다'));
  ok(/기다리는 입국자 3 \/ 3/.test(await T('#bookQ')), P('규정집 머리에 기다리는 손님 수'));
  const t1 = s2.t; await tick(1); ok((await st()).t > t1, P('규정집을 펴 놓아도 시계는 간다'));
  await page.click('#ovBody [data-tab="0"]'); ok(/볼티모어/.test(await T('#ovBody .tabb.on')) && (await page.$$('#ovBody table.book tr')).length === 7, P('장을 넘긴다'));
  await page.keyboard.press('ArrowRight'); ok(/이름과 군/.test(await T('#ovBody .tabb.on')), P('화살표로 장을 넘긴다'));
  await page.keyboard.press('f'); await page.keyboard.press('j'); ok((await st()).served === 0 && (await st()).ov === 'book', P('규정집을 편 채로는 도장이 안 찍힌다'));
  await page.click('#ovBody [data-act="close"]'); ok((await st()).ov === '' && (await st()).mark === `${li}-0`, P('덮으면 짚은 것이 그대로'));
  // 한글 자판 상태: 글쇠 값은 한글 낱자로 오지만 자리(code)로 읽는다
  await page.evaluate(([k, code]) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code, bubbles: true })), ['ㄱ', 'KeyR']); ok((await st()).ov === 'book', P('한글 자판 상태에서도 R 자리 글쇠로 규정집을 편다'));
  await page.evaluate(([k, code]) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code, bubbles: true })), ['ㄱ', 'KeyR']); ok((await st()).ov === '' && (await st()).mark === `${li}-0`, P('한글 자판 상태에서도 R 자리 글쇠로 덮는다'));
  if (kind !== 'phone') { await page.click('#regs [data-reg="1"]'); ok((await st()).ov === 'book' && /이름과 군/.test(await T('#ovBody .tabb.on')), P('오늘의 규정을 누르면 그 장으로 펴진다')); await page.keyboard.press('Escape'); }
  else ok(await page.$eval('#regs', e => getComputedStyle(e).display === 'none'), P('좁은 화면에는 규정 목록 대신 규정집 단추'));
  // 놀이법 · 그만 창은 시계를 세운다
  await page.click('#btnHow'); const t2 = (await st()).t; await tick(20); ok((await st()).t === t2 && (await st()).ov === 'how', P('놀이법을 보는 동안은 시계가 선다')); await page.keyboard.press('Escape');
  await page.click('#btnQuit'); ok((await st()).ov === 'quit', P('그만 창')); await tick(20); ok((await st()).t === t2, P('그만 창에서도 시계가 선다')); await page.click('#ovBody [data-act="close"]'); ok((await st()).ov === '' && (await st()).run, P('계속 본다'));
  await page.click(`[data-tk="${li}-0"]`);      // 짚은 것을 뗀다
  // 틀린 곳이 아닌 값을 짚어 退 → 그 뒤 두 번 더 틀려서 문을 닫는다
  let closedAt = 0, spot = false; guard = 0;
  while (guard++ < 30) {
    s = await desk(); if (!s || s.phase !== 'check') break;
    if (s.bad && other(s) && !spot) {
      const k = other(s); await page.click(`[data-tk="${k}"]`); await page.click('#btnReject'); spot = true;
      ok((await st()).phase === 'review' && /틀린 곳은 거기가 아니었다/.test(await T('#say')) && await page.$eval(`[data-tk="${s.bad.k}"]`, e => e.classList.contains('wrong')) && await page.$eval(`[data-tk="${k}"]`, e => e.classList.contains('okv')) && (await T('#slip .truth b')) === s.bad.was, P('틀린 곳이 아닌 값을 짚어 退: 진짜 틀린 값과 짚은 값을 함께 보여 준다'));
    } else if (s.bad) await page.click('#btnPass'); else { await page.click('[data-tk="0-0"]'); await page.click('#btnReject'); }
    s2 = await st(); closedAt = s2.strikes;
    if (s2.strikes >= 3) ok(/문을 닫는다/.test(await T('#say')), P('셋째 벌점: 문을 닫는다고 알려 준다'));
    await page.click('#btnAck');
    if ((await st()).ov === 'end') break;
  }
  const r2 = await page.evaluate(() => GS.result(window.SIMSA.G.S));
  ok(spot && closedAt === 3 && r2.closed && !r2.pass && r2.left > 0 && /문을 닫았다/.test(await T('#ldVerdict')) && /못 본 입국자/.test(await T('#ovBody')) && /기다리다 간 입국자 1명/.test(await T('#ovBody')), P('벌점 셋이면 문을 닫는다 · 마감 창에 적힌다'));
  ok((await page.$$('#ovBody .missed tr')).length === 3, P('잘못 본 것 세 줄'));
  await page.click('#ovBody [data-act="again"]'); s = await st(); ok(s.ov === 'intro' && s.di === 2 && s.strikes === 0 && s.served === 0 && !s.run, P('한 번 더: 같은 날의 안내 창'));
  await page.click('#ovBody [data-act="home"]'); ok(!(await page.$eval('#scrTitle', e => e.hidden)) && await page.evaluate(() => window.SIMSA.G.S === null), P('돌아가기'));

  // ---------- 연습(느긋 · 그날 규정만) ----------
  await page.click('#btnPace'); await page.click('#btnPace'); await page.click('#btnSolo');
  ok((await T('#btnPace')) === '빠르기 느긋' && (await T('#btnSolo')) === '그날 규정만', P('느긋 · 그날 규정만'));
  await page.click('[data-day="4"]'); ok(/시계가 없는 연습/.test(await T('#ovBody')), P('안내 창: 연습'));
  await page.click('#ovBody [data-act="open"]'); s = await desk();
  ok(same(s.act, [4]) && s.pace === 'slow' && await page.$eval('#queue', e => e.classList.contains('noclock')) && /이 규정만/.test(await T('#hudDay')) && (await page.$$('#regs .regb')).length === 1, P('그날 규정만 · 시계 없음'));
  await tick(200); s2 = await st(); ok(s2.lost === 0 && s2.wait.length === 3 && s2.no === 1, P('느긋: 아무리 기다려도 아무도 안 간다'));
  let lineOK = true; guard = 0;
  while (guard++ < 30) { s = await desk(); if (!s || s.phase !== 'check') break; if (!s.lines.every(l => l.reg === 4)) lineOK = false; await right(s); if ((await st()).ov === 'end') break; }
  const r3 = await page.evaluate(() => GS.result(window.SIMSA.G.S));
  ok(lineOK && r3.ok === 12 && r3.practice && !r3.pass && r3.profit >= 70 && /연습이라 뗀 것으로 치지는 않는다/.test(await T('#ldVerdict')), P('연습은 다 맞혀도 뗀 것으로 안 친다'));
  d = await db(); ok(d.day.r5 && d.day.r5.days === 1 && d.day.r5.pass === false && d.day.r5.best === r3.profit, P('연습도 날 수와 최고 벌이는 남는다'));
  ok((await page.$$('#ovBody .missed')).length === 0 && (await page.$$('#ovBody [data-act="nextday"]')).length === 1, P('다 맞힌 날은 잘못 본 것이 없다 · 다음 날 단추'));
  await page.click('#ovBody [data-act="nextday"]'); ok((await st()).di === 5 && (await st()).ov === 'intro', P('다음 날로'));
  await page.click('#ovBody [data-act="home"]'); await page.click('#btnPace'); await page.click('#btnSolo');

  // ---------- 다 맞히면 뗀다(여섯째 날 · 보통) · 가락의 겹 ----------
  await page.click('[data-day="5"]'); await page.click('#ovBody [data-act="open"]');
  const lvs = []; guard = 0;
  while (guard++ < 30) { s = await desk(); if (!s || s.phase !== 'check') break; await checkSlip(s, `여섯째 날 ${s.no}번`); await right(s); lvs.push((await st()).lv); if ((await st()).ov === 'end') break; }
  const r4 = await page.evaluate(() => GS.result(window.SIMSA.G.S));
  ok(r4.ok === 12 && r4.pass && !r4.practice && /뗐다/.test(await T('#ldVerdict')) && /새 기록/.test(await T('#ldVerdict')), P('다 맞히면 뗀다'));
  ok(same(lvs, [0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 4]), P('연속이 길수록 가락이 한 겹씩 는다 ' + lvs.join('')));
  ok((await page.$$('#ovBody [data-act="nextday"]')).length === 0, P('마지막 날에는 다음 날 단추가 없다'));
  await page.click('#ovBody [data-act="home"]'); ok(await page.$eval('[data-day="5"]', e => e.classList.contains('done')) && /뗌/.test(await T('[data-day="5"]')), P('뗀 날에 표가 붙는다'));

  // ---------- 다시 열어도 기록이 남는다 · 주소의 날 ----------
  await open('&day=1&seed=5'); s = await st();
  ok(s && s.di === 1 && s.ov === 'intro', P('주소에 날을 적으면 그날의 안내 창부터'));
  ok((await db()).day.r6.pass === true, P('다시 열어도 기록이 남아 있다'));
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
  await require('../../kit/test/rec.cjs')(page, 'simsa', (c, m) => ok(c, P(m)), { done: true, right: true, wrong: /서류$/, hint: '규정집' });
  ok(errs.length === 0, P('콘솔 오류 없음 ' + errs.join(' | ')));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  for (const kind of ['desktop', 'phone']) await run(browser, kind);
  await browser.close();
  console.log(bad.length ? `ui 실패 ${bad.length} / ${n}` : `ui ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
