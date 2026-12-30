// 첫 화면 검사(브라우저): 한의카드 첫 화면에서 우리 게임과 패를 하나씩 열고 돌아온다.   node test/home.cjs [홈 · 게임 폴더 이름 · 패 이름…]
// 자판 · 컨트롤러 · 나가기의 셈은 브라우저 없이 `node cards/check-home.cjs` 가 본다. 여기서는 진짜 게임 쪽이 그 셈에 맞게 움직이는지 본다.
//  1. 어느 창에서도: 과목 줄 · 게임 카드 · 「플레이 통계」가 창 안에 있고 서로 겹치지 않고 글이 넘치지 않는다. 방향키로 모든 카드와 모든 줄에 닿고,
//     되짚으면 온 자리로 간다. 과목마다 제 게임이 서고, 맨 앞의 「홈」에는 마지막에 한 게임 · 요즘 하는 게임 · 오래 쉰 과목이 선다.
//  2. 게임마다: 제 과목 쪽에서 카드를 누르면 같은 머리줄 아래에서 열리고, 돌아오면 그 쪽의 그 카드다. 게임 제 「다른 게임」 단추는 숨는다. 게임의 처음 화면에서 Esc · B 로 돌아오고,
//     놀이법이 떠 있으면 그 창만 닫힌다. 칸을 연 A 를 누르고 있어도 판이 시작되지 않는다. 가로로 든 휴대폰에서도 처음 화면의 맨 위에 닿는다.
//  3. 게임마다 판 도중의 B: 되돌릴 것(고른 것 · 둔 수 · 뜬 창)이 있으면 그것부터, 없으면 첫 화면으로. 한 것이 있으면 묻고, A 로 나가고 B 로 남는다.
//     길게 누르면 어디서든 묻는다. 답한 단추는 게임이 읽지 않고, 묻는 동안 게임의 시계가 선다.
//  4. 패 여덟의 B: 고른 패부터 놓고, 더 없으면 묻는다. 나가도 그 판은 남는다. 「잠시 멈춤」은 + 로 뜬다.
//  5. 판 도중에 나가면 「그만둠」으로 남는다. 브라우저 「뒤로」도 같다.
//  6. 예전 목록 주소(games/)는 첫 화면으로 온다.
//  7. 처음 들어온 사람에게 연습 판을 바로 여는 게임(sense.cjs 의 SEEN): 놀이법 창 없이 연습이 열리고, 아직 한 것이 없으면 B 로 묻지 않고 돌아오고, 다시 열면 처음 화면이다.
//     다른 검사는 「연습을 이미 했다」는 저장을 넣고 처음 화면에서 시작한다.
//  8. 컨트롤러로 고르기: L · R 로 과목을 넘기고, B 로 「홈」에 가고, 목록 끝의 「플레이 통계」를 열고 닫는다. 한 게임은 「홈」의 맨 앞에 선다.
const { chromium } = require('playwright'), { SEEN } = require('./sense.cjs');
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../../..'), only = process.argv.slice(2);
// 첫 화면에 서는 과목과 게임은 한의카드에 적힌 그대로 읽는다
const card = fs.readFileSync(path.join(ROOT, 'cards/index.html'), 'utf8'), { books, sides, item, subjects, front } = vm.runInNewContext(card.slice(card.indexOf('const books=[\n'), card.indexOf('const get=id=>document.getElementById(id);\n')) + ';({books,sides,item,subjects,front})'), shelf = subjects.flatMap(s => s.games);
const page0 = g => subjects.findIndex(s => s.games.some(i => item(i) === g)) + 1;      // 그 게임의 과목이 목록에서 몇째 줄인가(0 은 「홈」)
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg' };
const A = 1, B = 0, L = 4, R = 5, MINUS = 8, PLUS = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;      // 자리 번호: 오른쪽이 A · 아래가 B

// 가짜 컨트롤러 하나를 첫 화면과 그 안의 게임이 함께 본다
const pad = () => {
  const top = window.top; if (window === top) { top.__down = []; top.__plugged = false; }
  // 입체 게임(콩팥 수비대 · 캘빈 주방): 그림 장치가 없는 기계에서는 한 장에 0.2초씩 걸린다. 여기서는 그림을 보지 않으니 붓질만 뺀다
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) if (window.WebGL2RenderingContext) WebGL2RenderingContext.prototype[k] = () => {};
  navigator.getGamepads = () => top.__plugged ? [{ index: 0, id: '가짜 컨트롤러', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: top.__down.includes(i), touched: false, value: +top.__down.includes(i) })), vibrationActuator: null }] : [];
};

(async () => {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]), file = path.join(ROOT, url.replace(/\/$/, '/index.html'));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(), errs = [];

  async function hub({ kept, ...opt } = {}, seen = true) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...opt }), page = await ctx.newPage(), o = { ctx, page };
    await ctx.addInitScript(pad);
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|favicon/.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
    page.on('dialog', d => { errs.push('브라우저가 묻는다: ' + d.message()); d.accept(); });
    const wait = (f, a) => page.waitForFunction(f, a, { timeout: 5000 }).then(() => true, () => false);
    // 돌아온 첫 화면은 나가게 한 단추를 새로 누른 것으로 치지 않으려고 컨트롤러를 한 번 읽고 나서 받는다
    o.home = async () => await wait(() => !document.getElementById('menu').hidden) && page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
    o.game = () => page.evaluate(() => !!document.getElementById('collectionGame'));
    o.inside = f => page.evaluate(f => new Function('page', 'view', 'return ' + f)(document.getElementById('collectionGame').contentDocument, document.getElementById('collectionGame').contentWindow), f);
    o.first = on => wait(on => document.getElementById('padBackNote').textContent.includes('Esc') === on, on);      // 게임의 처음 화면인 줄 머리줄이 안다
    o.ready = () => wait(() => document.getElementById('collectionGame') && document.getElementById('wait').hidden);
    o.open = () => page.evaluate(() => [...document.querySelectorAll('#subjects button')].findIndex(e => e.getAttribute('aria-selected') === 'true'));
    // 제 과목 쪽을 펴고 그 카드에 선다. 돌아왔을 때는 그 쪽의 그 카드여야 한다(B 로 돌아온 그 B 가 첫 화면에서 또 읽히면 「홈」으로 튄다)
    o.tile = async g => { await page.click('#tab' + page0(g)); await page.focus(tile(g)); };
    o.at = async g => await o.open() === page0(g) && (await page.evaluate(() => document.activeElement.getAttribute('aria-label') || '')).startsWith(g.title + ' ');
    // 시간이 아니라 그림 장수로 누른다: 기계가 바빠 그림이 밀려도 첫 화면과 게임이 둘 다 읽은 뒤에 뗀다
    o.press = (b, ms = 0) => page.evaluate(async ([b, ms]) => { const beats = async n => { while (n--) await new Promise(r => requestAnimationFrame(r)); }; __plugged = true; __down = [b]; await beats(4); await new Promise(r => setTimeout(r, ms)); __down = []; await beats(4); }, [b, ms]);
    // 묻는 창: asks 는 뜨기를 기다리고(뜬 뒤 잠깐은 단추를 안 받으니 그만큼 더), up 은 지금 떠 있는지 본다
    o.up = () => page.evaluate(() => document.getElementById('ask').open);
    o.asks = async () => await wait(() => document.getElementById('ask').open) && (await page.waitForTimeout(320), true);
    o.says = re => page.evaluate(() => document.getElementById('ask').innerText).then(t => re.test(t));
    // 게임에 물어본다
    o.eval = code => page.evaluate(code => document.getElementById('collectionGame').contentWindow.eval(code), code);
    o.till = async (code, on = true, ms = 5000) => { for (const end = Date.now() + ms; Date.now() < end; await page.waitForTimeout(30)) if (await o.game() && !!(await o.eval(code)) === on) return true; return false; };
    o.takes = on => wait(on => { const f = document.getElementById('collectionGame'); return !!f && f.stepBack() === on && f.out === !on; }, on);      // B 로 되돌릴 것이 있다고 게임이 말하고, 첫 화면이 그것을 읽었다
    o.gone = () => wait(() => !document.querySelector('iframe'));
    o.log = () => page.evaluate(() => new Promise(res => { const q = indexedDB.open('hanui.play.v1', 1); q.onsuccess = () => { const g = q.result.transaction('segments').objectStore('segments').getAll(); g.onsuccess = () => res(g.result); }; }));
    page.setDefaultTimeout(8000);
    await page.goto(base + '/games/kit/kit.js');
    if (kept) await page.evaluate(k => { for (const [name, v] of Object.entries(k)) localStorage.setItem(name, JSON.stringify(v)); }, kept);
    await page.goto(base + '/cards/'); await page.waitForSelector('.pick');
    if (seen) await page.evaluate(S => { for (const [k, v] of Object.values(S)) if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(v)); }, SEEN);
    return o;
  }

  const list = Object.values(sides).filter(g => !only.length || only.includes(g.dir)), tile = g => `.pick[aria-label^="${g.title} "]`;

  // ---------- 1. 카드와 줄의 자리 ----------
  // 해 본 때를 넣어 둔다: 마지막 100, 그 앞 1 · 2 · 117 · 103 · 6. 나머지 과목은 오래된 차례로 106(어제) · 104(그제) … 한 번도 안 연 것이 앞이다
  const day = 864e5, past = { 100: 0, 1: 1e3, 2: 2e3, 117: 3e3, 103: 4e3, 6: 5e3, 106: day, 104: 2 * day, 111: 3 * day, 107: 9 * day };
  const kept = () => ({ 'hanui.home.v1': Object.fromEntries(Object.entries(past).map(([i, ms]) => [i, Date.now() - ms])), 'KMedicine.collection.last.1': 100, 'Pungroe.journey.1': { run: { stage: 3 } } });
  const places = async ([w, h], fresh) => {
    const keep = fresh ? {} : kept(), o = await hub({ viewport: { width: w, height: h }, kept: keep }), { page } = o, small = w / h <= 10 / 11 ? 3 : 9, bads = [];      // 세로로 긴 창은 묶음마다 셋까지
    const want = front(fresh ? null : 100, keep['hanui.home.v1'] || {}), home = [want.hero, ...want.now.slice(0, small), ...want.rest.slice(0, small)];
    for (let j = 0; j <= subjects.length; j++) {
      await page.click('#tab' + j);
      const r = await page.evaluate(() => {
        const box = e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, seen = e => e.getClientRects().length > 0, name = e => e.getAttribute('aria-label') || e.textContent, bad = [];
        const cards = [...document.querySelectorAll('.pick')].filter(seen), rows = [...document.querySelectorAll('#subjects button'), document.getElementById('logOpen')], all = [...rows, ...cards], sheet = document.getElementById('page'), list = document.getElementById('subjects');
        // 자리: 창 안 · 겹치지 않음 · 손끝에 넉넉함 · 글이 제 카드 안. 아주 작은 창에서는 쪽이 굴러가니, 굴러가는 몫만큼 아래로 나가도 된다
        const room = sheet.scrollHeight - sheet.clientHeight, b = all.map(box);
        if (list.scrollHeight > list.clientHeight + 1) bad.push('목록이 굴러간다');
        if (room > 1 && innerWidth > 330) bad.push('쪽이 굴러간다 ' + room);
        b.forEach((q, i) => {
          if (q[0] < -.5 || q[1] < -.5 || q[2] > innerWidth + .5 || q[3] > innerHeight + .5 + (i < rows.length ? 0 : room)) bad.push('창 밖 ' + name(all[i]));
          if (q[2] - q[0] < 43 || q[3] - q[1] < 30) bad.push('너무 작다 ' + name(all[i]) + ' ' + (q[2] - q[0]) + '×' + (q[3] - q[1]));
          for (let k = 0; k < i; k++) if (Math.min(q[2], b[k][2]) - Math.max(q[0], b[k][0]) > .5 && Math.min(q[3], b[k][3]) - Math.max(q[1], b[k][1]) > .5) bad.push('겹친다 ' + name(all[k]) + ' / ' + name(all[i]));
          for (const x of [...all[i].querySelectorAll('strong,em,small,b')].filter(seen)) { const z = box(x), img = all[i].querySelector('img'), p = img && box(img); if (z[0] < q[0] - 1 || z[1] < q[1] - 1 || z[2] > q[2] + 1 || z[3] > q[3] + 1) bad.push('글이 카드 밖 ' + x.textContent); if (p && Math.min(z[2], p[2]) - Math.max(z[0], p[0]) > 1 && Math.min(z[3], p[3]) - Math.max(z[1], p[1]) > 1) bad.push('글이 그림 위 ' + x.textContent); }
          const pic = all[i].querySelector('img'); if (i >= rows.length && !(pic && pic.complete && pic.naturalWidth && pic.getBoundingClientRect().height > 25)) bad.push('그림이 없다 ' + name(all[i]));
        });
        // 방향키: 카드에서 카드로 가면 되짚어 온다. 어디서든 모든 카드에 닿고, 맨 왼쪽에서 ◀ 는 목록으로, 목록에서 ▶ 는 첫 카드로
        const key = d => window.dispatchEvent(new KeyboardEvent('keydown', { code: ['', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'][d], cancelable: true })), here = () => document.activeElement;
        const reach = (set, from) => { const got = new Set([from]); for (const e of got) for (let d = 1; d <= 4; d++) { e.focus(); key(d); const to = here(); if (set.includes(to) && to !== e) { got.add(to); key(d % 2 ? d + 1 : d - 1); if (here() !== e) bad.push('되짚어 안 온다 ' + name(e) + ' ' + d + ' ' + name(to)); } } return got.size; };
        const open = rows.findIndex(e => e.getAttribute('aria-selected') === 'true');
        if (reach(cards, cards[0]) !== cards.length) bad.push('방향키로 못 닿는 카드');
        const left = Math.min(...cards.map(e => box(e)[0])); for (const e of cards.filter(e => box(e)[0] < left + 1)) { e.focus(); key(1); if (here() !== rows[open]) bad.push('◀ 로 목록에 안 간다 ' + name(e)); }
        const edge = Math.max(...rows.slice(0, -1).map(e => box(e)[2])); if (box(rows[open])[2] > edge - 1) { rows[open].focus(); key(2); if (here() !== cards[0]) bad.push('▶ 로 첫 카드에 안 간다'); }
        return { bad, open, names: cards.map(e => +e.dataset.game), heads: [...sheet.querySelectorAll('h2')].map(e => e.textContent), wide: document.documentElement.scrollWidth > innerWidth };
      });
      const games = j ? subjects[j - 1].games : home;
      if (r.open !== j || r.names.join() !== games.join() || r.wide || r.bad.length) bads.push(`${j ? subjects[j - 1].name : '홈'}: ` + JSON.stringify(r));
      if (!j && r.heads.join() !== (fresh ? '아직 안 해 본 과목' : '요즘 하는 게임,오래 쉰 과목')) bads.push('홈의 묶음 이름: ' + r.heads);
    }
    // 목록의 줄: 방향키로 모두 닿고, 줄에 서면 그 과목이 펴진다. 숫자 1 ~ 9 · 0 은 그 차례의 과목, Esc 는 「홈」
    const l = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('#subjects button'), document.getElementById('logOpen')], key = code => window.dispatchEvent(new KeyboardEvent('keydown', { code, cancelable: true })), got = new Set([rows[0]]), wrong = [];
      for (const e of got) for (const code of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) { e.focus(); key(code); const to = document.activeElement; if (!rows.includes(to)) continue; got.add(to); if (to !== e && to.id !== 'logOpen' && to.getAttribute('aria-selected') !== 'true') wrong.push(to.textContent); }
      for (let n = 0; n < 10; n++) { key('Digit' + n); if (rows[n || 10].getAttribute('aria-selected') !== 'true' || document.activeElement !== document.querySelector('.pick')) wrong.push('숫자 ' + n); }
      key('Escape'); if (rows[0].getAttribute('aria-selected') !== 'true' || document.activeElement !== document.querySelector('.pick')) wrong.push('Esc'); return { got: got.size, wrong };
    });
    if (l.got !== subjects.length + 2 || l.wrong.length) bads.push('목록: ' + JSON.stringify(l));
    ok(!bads.length, `${w}×${h}${fresh ? ' 처음 온 사람' : ''}: 줄과 카드가 창 안에 · 겹치지 않고 · 방향키로 다 닿고 · 제 게임이 선다\n    ` + bads.join('\n    '));
    await o.ctx.close();
  };

  // ---------- 2. 게임마다 열고 돌아오기 ----------
  const visit = async games => {
    const o = await hub(), { page } = o;
    for (const g of games) {
      const P = m => `[${g.title}] ${m}`;
      if (await o.game()) { await page.click('#back'); await o.home(); }      // 앞 게임에서 못 돌아왔으면 여기서 나온다
      await o.tile(g); await page.click(tile(g));
      ok(await o.ready(), P('카드를 누르면 열린다'));
      ok(await page.textContent('#where') === g.title + ' · ' + g.subject && (await o.inside('view.location.pathname')) === '/games/' + g.dir + '/index.html', P('머리줄에 이름'));
      ok(await o.inside('[...page.querySelectorAll("a[href=\\"../\\"]")].filter(a => a.closest(".plat")).every(a => !a.offsetParent)'), P('제 「다른 게임」 단추는 숨는다'));
      ok(await o.inside('page.documentElement.scrollWidth <= view.innerWidth'), P('옆으로 넘치지 않는다'));
      if (g.free) {
        const again = async () => { await o.press(A); return o.ready(); };
        await page.keyboard.press('Escape'); ok(await o.game(), P('Esc 는 게임의 것'));
        await page.keyboard.press('KeyM'); ok(await o.home() && await o.at(g), P('M 으로 돌아온다'));
        await again(); await o.press(MINUS); ok(await o.home() && await o.at(g), P('− 로 돌아온다'));
        await again(); await o.press(B); ok(await o.home() && await o.at(g), P('맥이 멈춰 있으면 B 로 돌아온다'));
        await again(); await o.press(A); ok(await o.takes(true), P('맥이 뛰는 동안 B 는 정지다'));
        await o.press(B, 900); ok(await o.takes(false) && await o.game() && !(await o.up()), P('그 B 는 길게 눌러도 맥만 멈춘다'));
        await o.press(A); await o.takes(true); await o.eval('phase -= 15000'); await o.till('!active'); await o.press(B); ok(await o.game(), P('저절로 멎은 맥을 멈추려던 B 로는 나가지 않는다')); ok(await o.takes(false), P('조금 뒤의 B 는 다시 나가는 단추다'));
        const f = page.frames().find(f => f.url().includes('/games/maek/')); await f.click('nav [data-tab="quiz"]'); await f.click('#unmask'); await f.click('#play'); await f.click('#opt0'); await f.click('#nextQ');
        await o.press(B); ok(await o.asks() && await o.says(/통계에 남아요/), P('감별 연습을 하던 중이면 B 는 묻는다'));
        await o.press(B); ok(!(await o.up()) && await o.game(), P('B 로 남는다'));
        await page.keyboard.press('KeyM'); ok(await o.home() && await o.at(g), P('M 은 묻지 않는다'));
        continue;
      }
      const help = 'page.getElementById("ov").hidden';
      ok(await o.first(true), P('처음 화면에서 열린다'));
      await o.inside('page.querySelector("#scrTitle [data-act=how]").click()'); ok(await o.first(false) && !(await o.inside(help)), P('놀이법이 뜬다'));
      await page.keyboard.press('Escape'); ok(await o.first(true) && await o.game() && await o.inside(help), P('Esc 는 놀이법만 닫는다'));
      await page.keyboard.press('Escape'); ok(await o.home() && await o.at(g), P('처음 화면에서 Esc 로 제 칸에 돌아온다'));
      await o.press(A, 700); ok(await o.ready() && await o.first(true), P('칸을 연 A 를 누르고 있어도 판이 시작되지 않는다'));
      await o.press(MINUS); ok(await o.first(false) && await o.game(), P('− 는 놀이법'));
      await o.press(B); ok(await o.first(true) && await o.game(), P('B 는 놀이법만 닫는다'));
      await o.press(B); ok(await o.home() && await o.at(g), P('처음 화면에서 B 로 묻지 않고 제 칸에 돌아온다'));
    }
    ok(await o.gone(), '떠난 게임은 남지 않는다');
    await o.ctx.close();
  };
  const sideways = async games => {
    const o = await hub({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    for (const g of games.filter(g => !g.free)) {
      await o.tile(g); await o.page.tap(tile(g)); await o.ready();
      const top = await o.inside('(() => { const t = page.getElementById("scrTitle"); t.scrollTop = 0; view.scrollTo(0, 0); return Math.min(...[...t.querySelectorAll("*")].map(e => [e, e.getBoundingClientRect()]).filter(([e, q]) => q.width > 8 && q.height > 8 && !e.closest("svg")).map(([, q]) => q.top)); })()');
      ok(top > -1.5, `[${g.title}] 가로로 든 휴대폰: 처음 화면의 맨 위에 닿는다 (${Math.round(top)})`);
      await o.page.tap('#back'); await o.home();
    }
    await o.ctx.close();
  };

  // ---------- 3. 판 도중의 B ----------
  // 게임마다 [B 로 되돌릴 것을 만드는 단추, 그것이 있는지 게임에 묻는 말]. 적지 않은 게임은 놀이법 창으로 본다
  const undo = {
    hwatu: [A, '__yk.G.sel !== null'], danro: [A, '__dr.G.sel.length'], geomsu: [A, 'G.S.mark'], simsa: [A, 'G.S.mark'], jinbeop: [A, 'G.aim'], guri: [A, '!!G.cur'], mulgil: [A, 'G.sel >= 0'], hwalja: [RIGHT, 'G.hist.length'],
    gogae: [o => o.eval('document.getElementById("btnMark").click()'), 'G.mark']
  };
  // 시간이 가는 게임: [시계가 가는 자리까지, 시계]
  const clocks = {
    mulle: [async o => { await o.press(RIGHT); }, '__ml.G.t'],
    geomsu: [async () => {}, 'G.S.t'], simsa: [async () => {}, 'G.S.t'],
    jaepan: [async o => { for (let i = 0; i < 12 && !(await o.eval('counting()')); i++) { await o.eval('{ const x = document.querySelector("#btnAck:not([disabled])") || (G.S.phase === "hear" && !G.busy && document.querySelectorAll(".sus")[G.S.cur.x]); if (x) x.click(); }'); await o.till('counting()', true, 900); } }, 'G.S.cur.left']
  };
  // 게임이 판을 닫을 때 부르는 함수. 불러서 끝 창을 띄운다
  const ends = { hwatu: '__yk.G.S.winner = 0, __yk.ovEnd()', gogae: 'endDay()', geomsu: 'endDay()', simsa: 'endDay()', jaepan: 'endDay()', munjigi: 'endRun()', jinbeop: 'finish()', guri: 'finish(true)', mulgil: 'finish({ who: "A", why: "out" })', kongpat: 'finish(true, 3)', calvin: 'finish(2)', mulkko: 'finish(true, 3)', sinho: 'finish(true)', gongbang: 'G.parts = SOL.a1.map((p, i) => ({ ...p, id: 900 + i })), G.sim = GB.run(G.L, SOL.a1), won()', matgo: 'endRound(0)', hwanyak: 'done(false)' };
  // B 가 판 내내 게임의 단추인 게임: 그 단추를 누른 것이 게임에 남는 셈. 나가는 길은 길게 누르기(또는 + 로 멈춘 뒤)다
  const mine = { calvin: 'G.S.chefs[G.S.me].cool > 0' };
  // swap: 게임에서 A · B 를 바꿔 둔 사람(아래가 A)
  const plays = async list => {
    const o = await hub(), { page } = o, still = '!document.getElementById("ov").hidden';
    for (const [g, swap] of list) {
      const P = m => `[${g.title} · 판 도중${swap ? ' · A · B 바꿈' : ''}] ${m}`, [yes, no] = swap ? [B, A] : [A, B], [key, is] = undo[g.dir] || [MINUS, still];
      const grab = async () => { for (let i = 0; i < 30; i++) { typeof key === 'function' ? await key(o) : await o.press(key === A ? yes : key); if (await o.till(is, true, 250)) return o.takes(true); } return false; };
      const enter = async () => { await o.tile(g); await o.press(yes); await o.ready(); await o.first(true); for (let i = 0; i < 6 && !(await o.eval('!!ST.peek() && document.getElementById("ov").hidden')); i++) await o.press(yes); return o.game(); };
      if (swap) await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k) || '{}'), aBelow: true })), g.key);
      // 약령시 화투의 판 시작 문답은 끄고 본다: 답을 짚어야 넘어가는 창이라 A 만 눌러서는 판에 못 들어선다(문답과 컨트롤러는 hwatu/test/pad.cjs 가 본다)
      if (g.dir === 'hwatu') await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k) || '{}'), quiz: false })), g.key);
      // 문과 문지기는 2단으로 본다: 이름 네 칸이 놓여야 B 가 답이 된다(1단은 두 칸이라 B 자리가 비고, 그때는 아래에서 따로 본다)
      if (g.dir === 'munjigi') await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k) || '{}'), lvMode: 2 })), g.key);
      if (swap || await o.game()) { await page.reload(); await page.waitForSelector('.pick'); }
      ok(await enter() && await o.eval('!!ST.peek()'), P('컨트롤러만으로 판에 들어선다'));
      if (mine[g.dir]) {
        const did = mine[g.dir], done = 'ST.ask({ right: [["x", "x"]] })';
        ok(await o.takes(true) && (await page.textContent('#padBackNote')).startsWith('B 길게'), P('B 가 게임의 단추라 머리줄이 「길게」라고 말한다'));
        await o.press(no); ok(await o.till(did, true, 900) && !(await o.up()) && await o.game(), P('B 는 게임이 읽는다'));
        await o.press(no, 900); ok(await o.home() && !(await o.up()) && await o.at(g), P('아직 한 것이 없으면 길게 눌러 묻지 않고 돌아온다'));
        await enter();
        await o.press(MINUS); ok(await o.till(still), P('− 로 책을 편다')); await o.press(no); ok(await o.till(still, false) && !(await o.up()) && await o.game(), P('B 는 그 책만 덮는다'));
        await o.eval('G.tut = false, ' + done); await o.press(no, 900); ok(await o.asks() && await o.says(/그만두고[^]*저장되지 않아요/), P('한 것이 있으면 묻는다'));
        const rest = await o.eval('G.S.left'); await page.waitForTimeout(500); ok(await o.eval('G.S.left') === rest, P('묻는 동안 시계가 선다')); await o.till('!(' + did + ')');
        await o.press(no, 900); ok(!(await o.up()) && await o.game() && !(await o.eval(did)), P('B 로 남는다. 그 B 를 게임이 읽지 않고, 누르고 있어도 다시 묻지 않는다')); ok(await o.till('G.S.left < ' + rest), P('답하면 시계가 다시 간다'));
        await o.press(no, 900); await o.asks(); await o.press(yes); ok(await o.home() && await o.at(g), P('A 로 나간다. 제 칸에 돌아온다'));
        await enter(); await o.eval('void (' + ends[g.dir] + ')'); ok(await o.till(still) && await o.takes(false), P('끝 창이 뜬다')); await o.press(no); ok(await o.home() && !(await o.up()) && await o.at(g), P('끝난 판은 B 로 묻지 않고 돌아온다'));
        continue;
      }
      if (!['geomsu', 'simsa', 'jaepan', 'munjigi'].includes(g.dir)) { await o.takes(false); await o.press(no); ok(await o.home() && !(await o.up()) && await o.at(g), P('아직 한 것이 없으면 B 로 묻지 않고 돌아온다')); await enter(); }
      ok(await grab() && (await page.textContent('#padBackNote')).startsWith('B 길게'), P('되돌릴 것이 있으면 머리줄이 「길게」라고 말한다'));
      await o.press(no); ok(await o.till(is, false) && !(await o.up()), P('B 는 그것부터 되돌린다'));
      await o.takes(false); await o.press(no); ok(await o.asks() && await o.says(/그만두고[^]*저장되지 않아요[^]*계속하기[^]*B[^]*돌아가기[^]*A/), P('더 없으면 묻는다'));
      if (clocks[g.dir] && !swap) {
        const [to, clock] = clocks[g.dir], read = () => o.eval(clock), rest = await read(); await page.waitForTimeout(500); ok(await read() === rest, P('묻는 동안 시계가 선다'));
        await o.press(no); await to(o); const a = await read(); ok(await o.till(clock + ' !== ' + a), P('답하면 다시 간다'));
        await o.press(no, 900); ok(await o.asks(), P('시계가 가는 동안에도 B 로 묻는다')); const b = await read(); await page.waitForTimeout(1700); ok(await read() === b, P('그때도 시계가 선다'));
      }
      await o.press(no, 900); ok(!(await o.up()) && await o.game(), P('B 로 남는다. 누르고 있어도 다시 묻지 않는다'));
      await o.press(no); await o.asks(); await o.press(LEFT); await o.press(yes); ok(!(await o.up()) && await o.game() && !(await o.eval(is)), P('「계속하기」를 짚고 A 를 눌러도 남는다. 그 ◀ 와 A 를 게임이 읽지 않는다'));
      // 길게: 누를 때 게임이 한 걸음 되돌리고, 그대로 누르고 있으면 묻는다
      ok(await grab(), P('다시 되돌릴 것을 만든다')); if (g.dir === 'hwalja') { await o.press(UP); await o.press(DOWN); }
      await o.press(no, 900); ok(await o.asks(), P('길게 누르면 묻는다'));
      if (g.dir === 'hwalja') { const k = await o.eval('G.hist.length'); await o.press(no); ok(k > 0 && await o.eval('G.hist.length') === k, P('남겠다고 누른 B 를 게임이 무르기로 읽지 않는다')); await o.press(no, 900); await o.asks(); }
      await o.press(yes); ok(await o.home() && await o.at(g), P('A 로 나간다. 제 칸에 돌아온다'));
      if (ends[g.dir] && !swap) {
        await enter(); await o.eval('void (' + ends[g.dir] + ')'); ok(await o.till(still) && await o.takes(false), P('끝 창이 뜬다')); await o.press(no); ok(await o.home() && !(await o.up()) && await o.at(g), P('끝난 판은 B 로 묻지 않고 돌아온다'));
      }
      if (g.dir === 'munjigi') {
        // 네 칸이 놓여 있으면 B 는 그 자리의 답이다. 묻는 창에 답한 B 는 답이 아니다
        await enter(); await o.press(L); ok(await o.till('tiles() && !G.busy'), P('네 칸이 놓인다')); const said = () => o.eval('ST.peek().events.length'), k = await said();
        await page.click('#back'); await o.asks(); await o.press(no, 900); ok(await o.eval('tiles()') && await said() === k && !(await o.up()), P('남겠다고 누른 B 를 답으로 읽지 않는다'));
        await o.press(no); ok(await said() === k + 1 && !(await o.up()), P('네 칸이 놓여 있으면 B 는 그 자리의 답이다'));
        await o.press(no, 900); ok(await o.asks(), P('그때도 길게 누르면 묻는다')); await o.press(yes); ok(await o.home() && await o.at(g), P('A 로 나간다'));
        // 1단의 이름은 두 칸(왼쪽 · 오른쪽)이라 B 의 자리는 비어 있다. 그때 B 는 답이 아니라 나가는 단추다(A · B 를 바꾼 것은 munjigi/test/pad.cjs 가 본다)
        await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k) || '{}'), lvMode: 1 })), g.key); await page.reload(); await page.waitForSelector('.pick');
        await enter(); await o.press(L); ok(await o.till('tiles() && !G.busy') && await o.eval('G.S.cur.names.length') === 2 && await o.takes(false), P('1단: 두 칸이 놓인다')); const k1 = await said();
        await o.press(no); ok(await o.asks() && await said() === k1, P('1단에서 B 의 자리에 칸이 없으면 묻는다. 답으로 읽지 않는다'));
      }
      if (g.dir === 'hwalja') {
        // 푼 판은 잃을 것이 없다: 묻지 않고, 「마침」으로 남는다
        await enter(); await page.focus('#collectionGame'); for (const c of await o.eval('G.L.sol')) await page.keyboard.press({ U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' }[c]);
        ok(await o.till('G.ovId === "press"'), P('첫 판을 풀면 통째로 찍기가 뜬다')); await o.press(no); ok(await o.till('G.ovId === "win"') && await o.game() && !(await o.up()), P('찍기에서 B 는 건너뛰기다. 나가지 않는다')); await o.takes(false); await o.press(no); ok(await o.home() && !(await o.up()) && await o.at(g), P('푼 뒤에는 B 로 묻지 않고 돌아온다'));
        await page.waitForTimeout(300); ok((await o.log()).some(r => r.i === 111 && r.outcome === 'clear'), P('푼 판은 「마침」으로 남는다'));
      }
    }
    await o.ctx.close();
  };

  // ---------- 4. 패의 B ----------
  // kept: 저장이 되는가. 안 되면 묻는 말이 달라진다
  const decks = async (list, kept = true) => {
    const o = await hub(), { page } = o;
    await o.ctx.addInitScript(() => { const put = Storage.prototype.setItem; Storage.prototype.setItem = function (...a) { if (window.top.__full) throw Error('full'); return put.apply(this, a); }; });
    const state = () => page.evaluate(() => { const f = document.getElementById('collectionGame'), s = f && f.raidUI ? f.raidUI.state() : {}; return { can: !!s.can, run: !!s.run, sel: s.run && s.run.sel ? s.run.sel.length : -1 }; });
    const when = async (f, ms = 5000) => { for (const end = Date.now() + ms; Date.now() < end; await page.waitForTimeout(30)) if (f(await state())) return true; return false; };
    for (const i of list) {
      const b = books[i], P = m => `[${b.title}${kept ? '' : ' · 저장 안 됨'}] ${m}`, has = shelf.includes(i), open = async () => {
        if (!has || !kept || await o.game()) await page.goto(base + '/cards/' + (has ? '' : '?game=' + (i === 3 ? 'yeongcheon' : 'saam'))); await page.waitForSelector('.pick', { state: 'attached' });
        if (has) { await o.tile(b); await o.press(A); } else if (i === 7) { await o.ready(); await page.click('#nightSwitch'); }
        await o.ready(); await page.focus('#collectionGame'); await page.evaluate(on => { window.__full = on; }, !kept);
      };
      const enter = async () => { for (let k = 0; k < 8 && !(await state()).can; k++) { await o.press(A); await when(s => s.can, 700); } return (await state()).can; };
      await open();
      if (has && kept) { for (let k = 0; k < 6 && await o.game(); k++) { await page.waitForTimeout(200); await o.press(B, 300); } ok(await o.home() && await o.at(b), P('패의 처음 화면에서 B 로 제 카드에 돌아온다. 누르고 있어도 「홈」으로 넘어가지 않는다')); await open(); }
      ok(await enter(), P('컨트롤러만으로 판에 들어선다'));
      if (i !== 7) {
        for (let k = 0; k < 10 && (await state()).sel < 1; k++) { await o.press(A); await when(s => s.sel > 0, 250); }
        ok((await state()).sel === 1, P('패를 하나 고른다')); await o.press(B); ok(await when(s => s.sel === 0) && !(await o.up()), P('B 는 그 패부터 놓는다'));
      }
      await o.press(B); ok(await o.asks() && await o.says(kept ? /돌아갈까요[^]*이어서 할 수 있어요/ : /돌아갈까요[^]*사라져요/) && (await state()).can, P('더 없으면 묻는다. 「잠시 멈춤」은 뜨지 않는다'));
      await o.press(B, 900); ok(!(await o.up()) && await o.game() && (await state()).can, P('B 로 남는다. 누르고 있어도 다시 묻지 않는다'));
      await o.press(PLUS); ok(await when(s => !s.can) && !(await o.up()), P('+ 는 「잠시 멈춤」')); await o.press(B); ok(await when(s => s.can) && !(await o.up()), P('B 는 그 창만 닫는다'));
      await o.press(B); await o.asks(); await o.press(A); ok(await o.home() && (!has || await o.at(b)), P('A 로 나간다. 제 칸에 돌아온다'));
      if (kept) ok(await page.evaluate(k => { const x = JSON.parse(localStorage.getItem(k) || '{}'); return !!(x.run || x.g); }, b.key), P('그 판이 남아 있다'));
    }
    await o.ctx.close();
  };

  // ---------- 5. 판 도중에 나가기 · 뒤로 ----------
  const leaving = async () => {
    const o = await hub(), { page } = o, back = () => page.evaluate(() => { setTimeout(() => history.back(), 0); });
    await page.evaluate(() => localStorage.setItem('mulle.v1', JSON.stringify({ v: 1, runs: 0, wins: 0, best: 0, sound: false, seen: true, seen3: true })));
    await o.tile(sides[102]); await page.keyboard.press('Enter'); await o.ready(); await o.first(true);
    await page.keyboard.press('Enter'); ok(await o.first(false), '물레를 돌리면 머리줄의 「B · 게임 선택」이 사라진다');
    const f = page.frames().find(f => f.url().includes('/games/mulle/'));
    await f.waitForFunction(() => window.__ml.G.phase === 'spin'); for (const k of ['KeyF', 'Space', 'KeyJ']) { await page.keyboard.press(k); await page.waitForTimeout(80); }
    await f.waitForFunction(() => ST.peek() && ST.peek().events.length > 0);
    const no = () => page.evaluate(() => document.getElementById('ask').open === false && !!document.getElementById('collectionGame'));
    await page.click('#back'); ok(await o.asks(), '판 도중에는 「게임 선택」도 묻는다'); await page.click('#askStay'); ok(await no(), '「계속하기」면 이어진다');
    await back(); ok(await o.asks(), '「뒤로」도 묻는다'); await back(); await page.waitForTimeout(150); ok(await no(), '묻는 동안 「뒤로」는 남겠다는 뜻이다');
    await back(); await o.asks(); await page.keyboard.press('Escape'); ok(await no(), 'Esc 도 남겠다는 뜻이다');
    await back(); await o.asks(); await page.keyboard.press('Enter'); ok(await o.home() && await o.at(sides[102]), '「돌아가기」면 제 칸에 돌아온다'); await o.gone();
    const rows = await o.log();
    ok(rows.length === 1 && rows[0].i === 102 && rows[0].outcome === 'quit', '그 판은 「그만둠」으로 남는다');
    await o.ctx.close();
  };

  // ---------- 6. 예전 목록 주소 ----------
  const old = async () => {
    const o = await hub(); await o.page.goto(base + '/games/'); await o.page.waitForURL('**/cards/', { timeout: 5000 }).catch(() => {});
    ok(o.page.url() === base + '/cards/' && await o.home(), 'games/ 는 첫 화면으로 온다: ' + o.page.url());
    await o.ctx.close();
  };

  // ---------- 7. 처음 들어온 사람: 연습 판이 바로 열린다 ----------
  const fresh = async games => {
    for (const g of games.filter(g => SEEN[g.dir])) {
      const o = await hub({}, false), P = m => `[${g.title} · 처음 들어옴] ${m}`;
      await o.tile(g); await o.press(A, 700); await o.ready();
      ok(await o.till('document.getElementById("scrTitle").hidden && document.getElementById("ov").hidden && !!ST.peek()') && await o.first(false), P('놀이법 창 없이 연습 판이 바로 열린다'));
      ok(await o.takes(false), P('칸을 연 A 를 누르고 있어도 연습에서 아무것도 고르지 않는다'));
      await o.press(B); ok(await o.home() && !(await o.up()) && await o.at(g), P('아직 한 것이 없으면 B 로 묻지 않고 돌아온다'));
      await o.press(A); await o.ready(); ok(await o.first(true), P('다시 열면 처음 화면이다'));
      await o.page.keyboard.press('Escape'); ok(await o.home() && await o.at(g), P('거기서 Esc 로 제 칸에 돌아온다'));
      await o.ctx.close();
    }
  };

  // ---------- 8. 컨트롤러로 고르기 ----------
  const picking = async () => {
    const o = await hub({ kept: kept() }), { page } = o, on = () => page.evaluate(() => { const e = document.activeElement; return e.dataset.game ? +e.dataset.game : e.id; }), foot = () => page.evaluate(() => document.getElementById('foot').innerText.replace(/\s+/g, ' ').trim());
    ok(/Enter 열기/.test(await foot()) && await on() !== 100 && await page.evaluate(() => document.querySelector('.on').dataset.game === '100'), '컨트롤러가 없으면 아래에 자판이 적히고, 「이어서 하기」에 테가 있다 ' + await foot());
    await o.press(RIGHT); ok(await on() === 1 && /A 열기/.test(await foot()) && /L ?R 과목 넘기기/.test(await foot()) && !/Enter/.test(await foot()), '컨트롤러를 잡으면 아래에 그 단추가 적힌다. ▶ 로 요즘 하는 게임에 간다 ' + await foot());
    await o.press(R); ok(await o.open() === 1 && await on() === subjects[0].games[0], 'R 은 다음 과목의 첫 게임'); await o.press(L); await o.press(L); ok(await o.open() === subjects.length && await on() === subjects.at(-1).games[0], 'L 은 앞 과목. 맨 앞에서는 맨 끝으로');
    await o.press(R); ok(await o.open() === 0 && await on() === 100, '맨 끝에서 R 은 맨 앞으로');
    await o.press(LEFT); ok(await on() === 'tab0', '◀ 로 목록에 간다'); await o.press(R); await o.press(R); ok(await o.open() === 2 && await on() === 'tab2', '목록에서 L · R 은 줄을 옮긴다'); await o.press(A); ok(await on() === subjects[1].games[0], 'A 로 그 과목의 첫 게임에 간다');
    await o.press(B); ok(await o.open() === 0 && await on() === 100, 'B 는 「홈」');
    await o.press(LEFT); await o.press(DOWN, 900); ok(await o.open() > 2, '누르고 있으면 줄이 이어서 넘어간다'); for (let i = 0; i < 12 && await on() !== 'logOpen'; i++) await o.press(DOWN); ok(await on() === 'logOpen' && await o.open() === subjects.length, '목록 끝은 「플레이 통계」'); await o.press(DOWN); ok(await on() === 'logOpen', '그 아래는 없다');
    await o.press(A); ok(await page.waitForFunction(() => document.getElementById('logView').open).then(() => true, () => false), 'A 로 통계를 연다'); await o.press(B); ok(await page.evaluate(() => !document.getElementById('logView').open) && await on() === 'logOpen' && await o.open() === subjects.length, 'B 는 통계만 닫고 그 줄에 선다');
    // 「홈」에서 연 게임은 「홈」으로 돌아와 맨 앞에 선다. 지나간 게임도 그대로 이어진다
    await o.press(B); await o.press(RIGHT); const second = await on(); await o.press(A); await o.ready(); await page.click('#back'); await o.home();
    const now = await page.evaluate(() => [...document.querySelectorAll('.pick')].map(e => +e.dataset.game)); ok(second === 1 && await o.open() === 0 && await on() === 1 && now.slice(0, 3).join() === '1,100,2', '방금 한 게임이 「이어서 하기」에 선다 ' + now);
    // 손끝: 짚는 테가 사라지고 카드가 다 제 빛이다. 자판을 치면 돌아온다
    ok(await page.evaluate(() => { document.querySelector('.pick').dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true })); return document.getElementById('menu').classList.contains('touch'); }), '손끝으로 만지면 짚는 테가 없다'); await page.keyboard.press('ArrowRight'); ok(await page.evaluate(() => !document.getElementById('menu').classList.contains('touch')), '자판을 치면 짚는 테가 돌아온다');
    await o.ctx.close();
    // 기록만 있고 때를 적은 것이 없는 브라우저(이 화면이 나오기 전부터 하던 사람): 플레이 기록에서 때를 읽어 온다
    const q = await hub(); await q.page.evaluate(ms => new Promise(res => { const r = indexedDB.open('hanui.play.v1', 1); r.onsuccess = () => { const t = r.result.transaction('segments', 'readwrite'), box = t.objectStore('segments'); [[104, 1], [5, 2], [111, 40], [2, 3]].forEach(([i, ago], k) => box.put({ key: 'x' + k, id: 'x' + k, i, start: ms - ago * 36e5, updated: ms - ago * 36e5 + 6e4, events: [], dict: {} })); t.oncomplete = () => { r.result.close(); res(); }; }; }), Date.now());
    await q.page.evaluate(() => { localStorage.removeItem('hanui.home.v1'); localStorage.setItem('KMedicine.collection.last.1', '104'); }); await q.page.reload(); await q.page.waitForSelector('.pick');
    const got = await q.page.waitForFunction(() => { const a = [...document.querySelectorAll('.pick')].map(e => e.dataset.game).slice(0, 4).join(); return a === '104,5,2,111' && a; }, null, { timeout: 5000 }).then(h => h.jsonValue(), () => 0); ok(got && await q.page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('hanui.home.v1'))).join()) === '2,5,104,111', '플레이 기록에서 요즘 한 게임을 읽는다 ' + got + await q.page.evaluate(() => [...document.querySelectorAll('.pick')].map(e => e.dataset.game).join()));
    await q.ctx.close();
  };

  const part = (a, k) => Array.from({ length: k }, (_, j) => a.filter((_, i) => i % k === j)).filter(x => x.length);
  const named = [...shelf.filter(i => books[i]), 3, 7].filter(i => !only.length || only.includes(books[i].title)), all = !only.length, front1 = all || only.includes('홈');
  await Promise.all([...part(list, 3).map(visit), sideways(list), ...front1 ? [(async () => { for (const s of [[1280, 720], [1512, 860], [1920, 1080], [900, 800], [1100, 620], [1180, 820]]) await places(s); await leaving(); await old(); })(), (async () => { for (const s of [[844, 390], [667, 375], [390, 844], [360, 640], [320, 568], [820, 1180]]) await places(s); for (const s of [[1280, 720], [390, 844], [844, 390]]) await places(s, true); await picking(); })()] : []]);
  const mid = list.filter(g => !g.free);
  await Promise.all([...part([...mid.map(g => [g]), ...mid.filter(g => ['hwatu', 'danro'].includes(g.dir)).map(g => [g, true])], 3).map(plays), ...part(named, 2).map(x => decks(x)), fresh(list), decks(named.filter(i => [0, 6, 7].includes(i)), false)]);
  ok(errs.length === 0, '콘솔 오류 없음: ' + errs.slice(0, 3).join(' | '));
  await browser.close(); server.close();
  console.log(bad.length ? `home 실패 ${bad.length}개 / 확인 ${n}개` : `home ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
