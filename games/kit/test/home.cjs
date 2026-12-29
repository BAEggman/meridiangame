// 첫 화면 검사(브라우저): 한의카드 첫 화면에서 우리 게임과 패를 하나씩 열고 돌아온다.   node test/home.cjs [게임 폴더 이름 · 패 이름…]
// 자판 · 컨트롤러 · 나가기의 셈은 브라우저 없이 `node cards/check-home.cjs` 가 본다. 여기서는 진짜 게임 쪽이 그 셈에 맞게 움직이는지 본다.
//  1. 칸들과 「플레이 통계」가 어느 창에서도 창 안에 있고 서로 겹치지 않는다.
//  2. 게임마다: 칸을 누르면 같은 머리줄 아래에서 열리고, 게임 제 「다른 게임」 단추는 숨는다. 게임의 처음 화면에서 Esc · B 로 돌아오고,
//     놀이법이 떠 있으면 그 창만 닫힌다. 칸을 연 A 를 누르고 있어도 판이 시작되지 않는다. 가로로 든 휴대폰에서도 처음 화면의 맨 위에 닿는다.
//  3. 게임마다 판 도중의 B: 되돌릴 것(고른 것 · 둔 수 · 뜬 창)이 있으면 그것부터, 없으면 첫 화면으로. 한 것이 있으면 묻고, A 로 나가고 B 로 남는다.
//     길게 누르면 어디서든 묻는다. 답한 단추는 게임이 읽지 않고, 묻는 동안 게임의 시계가 선다.
//  4. 패 여덟의 B: 고른 패부터 놓고, 더 없으면 묻는다. 나가도 그 판은 남는다. 「잠시 멈춤」은 + 로 뜬다.
//  5. 판 도중에 나가면 「그만둠」으로 남는다. 브라우저 「뒤로」도 같다.
//  6. 예전 목록 주소(games/)는 첫 화면으로 온다.
//  7. 처음 들어온 사람에게 연습 판을 바로 여는 게임(sense.cjs 의 SEEN): 놀이법 창 없이 연습이 열리고, 아직 한 것이 없으면 B 로 묻지 않고 돌아오고, 다시 열면 처음 화면이다.
//     다른 검사는 「연습을 이미 했다」는 저장을 넣고 처음 화면에서 시작한다.
const { chromium } = require('playwright'), { SEEN } = require('./sense.cjs');
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../../..'), only = process.argv.slice(2);
// 첫 화면에 서는 칸들은 한의카드에 적힌 그대로 읽는다
const card = fs.readFileSync(path.join(ROOT, 'cards/index.html'), 'utf8'), { books, sides, item, rows } = vm.runInNewContext(card.slice(card.indexOf('const books=[\n'), card.indexOf('function artwork(')) + ';({books,sides,item,rows})');
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg' };
const A = 1, B = 0, L = 4, MINUS = 8, PLUS = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;      // 자리 번호: 오른쪽이 A · 아래가 B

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

  async function hub(opt = {}, seen = true) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...opt }), page = await ctx.newPage(), o = { ctx, page };
    await ctx.addInitScript(pad);
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|favicon/.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
    page.on('dialog', d => { errs.push('브라우저가 묻는다: ' + d.message()); d.accept(); });
    const wait = (f, a) => page.waitForFunction(f, a, { timeout: 5000 }).then(() => true, () => false);
    o.home = () => wait(() => !document.getElementById('menu').hidden);
    o.game = () => page.evaluate(() => !!document.getElementById('collectionGame'));
    o.inside = f => page.evaluate(f => new Function('page', 'view', 'return ' + f)(document.getElementById('collectionGame').contentDocument, document.getElementById('collectionGame').contentWindow), f);
    o.first = on => wait(on => document.getElementById('padBackNote').textContent.includes('Esc') === on, on);      // 게임의 처음 화면인 줄 머리줄이 안다
    o.ready = () => wait(() => document.getElementById('collectionGame') && document.getElementById('wait').hidden);
    o.tile = g => page.focus(tile(g));
    o.at = async g => (await page.evaluate(() => document.activeElement.getAttribute('aria-label') || '')).startsWith(g.title + ' ');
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
    await page.goto(base + '/cards/'); await page.waitForSelector('.pick');
    if (seen) await page.evaluate(S => { for (const [k, v] of Object.values(S)) if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(v)); }, SEEN);
    return o;
  }

  const list = Object.values(sides).filter(g => !only.length || only.includes(g.dir)), tile = g => `.pick[aria-label^="${g.title} "]`;

  // ---------- 1. 칸의 자리 ----------
  const places = async ([w, h]) => {
    const o = await hub({ viewport: { width: w, height: h } }), order = rows[h > w * 1.09 ? 'tall' : 'wide'];
    // life = 생물학 칸이 시작하는 차례. 거기까지가 한 묶음, 거기부터가 한 묶음이고 두 묶음은 옆이나 아래로 떨어져 있다
    const r = await o.page.evaluate(life => {
      const box = e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, els = [...document.querySelectorAll('.pick'), document.getElementById('logOpen')], b = els.map(box), out = [], hit = [];
      b.forEach((q, i) => { if (q[0] < -.5 || q[1] < -.5 || q[2] > innerWidth + .5 || q[3] > innerHeight + .5 || q[2] - q[0] < 30) out.push(i); for (let j = 0; j < i; j++) if (Math.min(q[2], b[j][2]) - Math.max(q[0], b[j][0]) > .5 && Math.min(q[3], b[j][3]) - Math.max(q[1], b[j][1]) > .5) hit.push([j, i]); });
      const read = b.slice(0, -1).every((q, i, a) => !i || (i === life ? a.slice(0, i).every(p => p[2] + 6 < q[0]) || a.slice(0, i).every(p => p[3] + 6 < q[1]) : q[1] > a[i - 1][1] + 5 || Math.abs(q[1] - a[i - 1][1]) < 5 && q[0] > a[i - 1][0]));
      return { names: els.slice(0, -1).map(e => e.getAttribute('aria-label')), out, hit, read };
    }, order.findIndex(i => item(i).life));
    ok(r.names.join() === order.map(i => item(i).title + ' ' + item(i).subject).join() && !r.out.length && !r.hit.length && r.read, `${w}×${h}: 칸이 창 안에 · 겹치지 않고 · Tab 차례가 읽는 차례 · 생물학 칸은 따로 ` + JSON.stringify(r));
    await o.ctx.close();
  };

  // ---------- 2. 게임마다 열고 돌아오기 ----------
  const visit = async games => {
    const o = await hub(), { page } = o;
    for (const g of games) {
      const P = m => `[${g.title}] ${m}`;
      if (await o.game()) { await page.click('#back'); await o.home(); }      // 앞 게임에서 못 돌아왔으면 여기서 나온다
      await page.click(tile(g));
      ok(await o.ready(), P('칸을 누르면 열린다'));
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
      await o.page.tap(tile(g)); await o.ready();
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
  const ends = { hwatu: '__yk.G.S.winner = 0, __yk.ovEnd()', gogae: 'endDay()', geomsu: 'endDay()', simsa: 'endDay()', jaepan: 'endDay()', munjigi: 'endRun()', jinbeop: 'finish()', guri: 'finish(true)', mulgil: 'finish({ who: "A", why: "out" })', kongpat: 'finish(true, 3)', calvin: 'finish(2)', mulkko: 'finish(true, 3)', sinho: 'finish(true)', gongbang: 'G.parts = SOL.a1.map((p, i) => ({ ...p, id: 900 + i })), G.sim = GB.run(G.L, SOL.a1), won()' };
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
      const b = books[i], P = m => `[${b.title}${kept ? '' : ' · 저장 안 됨'}] ${m}`, shelf = rows.wide.includes(i), open = async () => {
        if (!shelf || !kept || await o.game()) await page.goto(base + '/cards/' + (shelf ? '' : '?game=' + (i === 3 ? 'yeongcheon' : 'saam'))); await page.waitForSelector('.pick', { state: 'attached' });
        if (shelf) { await o.tile(b); await o.press(A); } else if (i === 7) { await o.ready(); await page.click('#nightSwitch'); }
        await o.ready(); await page.focus('#collectionGame'); await page.evaluate(on => { window.__full = on; }, !kept);
      };
      const enter = async () => { for (let k = 0; k < 8 && !(await state()).can; k++) { await o.press(A); await when(s => s.can, 700); } return (await state()).can; };
      await open(); ok(await enter(), P('컨트롤러만으로 판에 들어선다'));
      if (i !== 7) {
        for (let k = 0; k < 10 && (await state()).sel < 1; k++) { await o.press(A); await when(s => s.sel > 0, 250); }
        ok((await state()).sel === 1, P('패를 하나 고른다')); await o.press(B); ok(await when(s => s.sel === 0) && !(await o.up()), P('B 는 그 패부터 놓는다'));
      }
      await o.press(B); ok(await o.asks() && await o.says(kept ? /돌아갈까요[^]*이어서 할 수 있어요/ : /돌아갈까요[^]*사라져요/) && (await state()).can, P('더 없으면 묻는다. 「잠시 멈춤」은 뜨지 않는다'));
      await o.press(B, 900); ok(!(await o.up()) && await o.game() && (await state()).can, P('B 로 남는다. 누르고 있어도 다시 묻지 않는다'));
      await o.press(PLUS); ok(await when(s => !s.can) && !(await o.up()), P('+ 는 「잠시 멈춤」')); await o.press(B); ok(await when(s => s.can) && !(await o.up()), P('B 는 그 창만 닫는다'));
      await o.press(B); await o.asks(); await o.press(A); ok(await o.home() && (!shelf || await o.at(b)), P('A 로 나간다. 제 칸에 돌아온다'));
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

  const part = (a, k) => Array.from({ length: k }, (_, j) => a.filter((_, i) => i % k === j)).filter(x => x.length);
  const named = [...rows.wide.filter(i => books[i]), 3, 7].filter(i => !only.length || only.includes(books[i].title)), all = !only.length;
  await Promise.all([...part(list, 3).map(visit), sideways(list), ...all ? [(async () => { for (const s of [[1512, 860], [1920, 1080], [844, 390], [390, 844], [360, 640], [820, 1180]]) await places(s); await leaving(); await old(); })()] : []]);
  const mid = list.filter(g => !g.free);
  await Promise.all([...part([...mid.map(g => [g]), ...mid.filter(g => ['hwatu', 'danro'].includes(g.dir)).map(g => [g, true])], 3).map(plays), ...part(named, 2).map(x => decks(x)), fresh(list), ...all ? [decks([0, 6, 7], false)] : []]);
  ok(errs.length === 0, '콘솔 오류 없음: ' + errs.slice(0, 3).join(' | '));
  await browser.close(); server.close();
  console.log(bad.length ? `home 실패 ${bad.length}개 / 확인 ${n}개` : `home ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
