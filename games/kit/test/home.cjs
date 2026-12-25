// 첫 화면 검사(브라우저): 한의카드 첫 화면에서 열두 게임을 하나씩 열고 돌아온다.   node test/home.cjs [게임…]
// 자판 · 컨트롤러 · 나가기의 셈은 브라우저 없이 `node cards/check-home.cjs` 가 본다. 여기서는 진짜 게임 쪽이 그 셈에 맞게 움직이는지 본다.
//  1. 칸 열여덟과 「플레이 통계」가 어느 창에서도 창 안에 있고 서로 겹치지 않는다.
//  2. 게임마다: 칸을 누르면 같은 머리줄 아래에서 열리고, 게임 제 「다른 게임」 단추는 숨는다. 게임의 처음 화면에서 Esc · B 로 돌아오고,
//     놀이법이 떠 있으면 그 창만 닫힌다. 칸을 연 A 를 누르고 있어도 판이 시작되지 않는다. 가로로 든 휴대폰에서도 처음 화면의 맨 위에 닿는다.
//  3. 판 도중에 나가려 하면 묻고, 그만두면 「그만둠」으로 남는다. 브라우저 「뒤로」도 같다.
//  4. 예전 목록 주소(games/)는 첫 화면으로 온다.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../../..'), only = process.argv.slice(2);
// 첫 화면에 서는 칸들은 한의카드에 적힌 그대로 읽는다
const card = fs.readFileSync(path.join(ROOT, 'cards/index.html'), 'utf8'), { sides, item, rows } = vm.runInNewContext(card.slice(card.indexOf('const books=[\n'), card.indexOf('function artwork(')) + ';({sides,item,rows})');
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg' };
const A = 1, B = 0, MINUS = 8;                 // 자리 번호: 오른쪽이 A · 아래가 B

// 가짜 컨트롤러 하나를 첫 화면과 그 안의 게임이 함께 본다
const pad = () => {
  const top = window.top; if (window === top) { top.__down = []; top.__plugged = false; }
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

  async function hub(opt = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...opt }), page = await ctx.newPage(), o = { ctx, page, asked: 0, answer: true };
    await ctx.addInitScript(pad);
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|favicon/.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
    page.on('dialog', d => { o.asked++; o.answer ? d.accept() : d.dismiss(); });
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
    o.asks = async k => { for (let i = 0; i < 100 && o.asked < k; i++) await page.waitForTimeout(50); await page.waitForTimeout(50); return o.asked === k; };
    o.gone = () => wait(() => !document.querySelector('iframe'));
    page.setDefaultTimeout(8000);
    await page.goto(base + '/cards/'); await page.waitForSelector('.pick');
    return o;
  }

  const list = Object.values(sides).filter(g => !only.length || only.includes(g.dir)), tile = g => `.pick[aria-label^="${g.title} "]`;

  // ---------- 1. 칸의 자리 ----------
  const places = async ([w, h]) => {
    const o = await hub({ viewport: { width: w, height: h } });
    const r = await o.page.evaluate(() => {
      const box = e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, els = [...document.querySelectorAll('.pick'), document.getElementById('logOpen')], b = els.map(box), out = [], hit = [];
      b.forEach((q, i) => { if (q[0] < -.5 || q[1] < -.5 || q[2] > innerWidth + .5 || q[3] > innerHeight + .5 || q[2] - q[0] < 30) out.push(i); for (let j = 0; j < i; j++) if (Math.min(q[2], b[j][2]) - Math.max(q[0], b[j][0]) > .5 && Math.min(q[3], b[j][3]) - Math.max(q[1], b[j][1]) > .5) hit.push([j, i]); });
      const read = b.slice(0, -1).every((q, i, a) => !i || q[1] > a[i - 1][1] + 5 || Math.abs(q[1] - a[i - 1][1]) < 5 && q[0] > a[i - 1][0]);
      return { names: els.slice(0, -1).map(e => e.getAttribute('aria-label')), out, hit, read };
    });
    ok(r.names.join() === rows[h > w * 1.09 ? 'tall' : 'wide'].map(i => item(i).title + ' ' + item(i).subject).join() && !r.out.length && !r.hit.length && r.read, `${w}×${h}: 칸이 창 안에 · 겹치지 않고 · Tab 차례가 읽는 차례 ` + JSON.stringify(r));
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
        await page.keyboard.press('Escape'); await o.press(B); ok(await o.game(), P('Esc · B 는 게임의 것'));
        await page.keyboard.press('KeyM'); ok(await o.home() && await o.at(g), P('M 으로 돌아온다'));
        await o.press(A); await o.ready(); await o.press(MINUS); ok(await o.home() && await o.at(g), P('− 로 돌아온다'));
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
      await o.press(B); ok(await o.home() && await o.at(g), P('처음 화면에서 B 로 제 칸에 돌아온다'));
    }
    ok(o.asked === 0, '아무것도 하지 않았으면 묻지 않는다: ' + o.asked);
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

  // ---------- 3. 판 도중에 나가기 · 뒤로 ----------
  const leaving = async () => {
    const o = await hub(), { page } = o, back = () => page.evaluate(() => { setTimeout(() => history.back(), 0); });
    await page.evaluate(() => localStorage.setItem('mulle.v1', JSON.stringify({ v: 1, runs: 0, wins: 0, best: 0, sound: false, seen: true })));
    await o.tile(sides[102]); await page.keyboard.press('Enter'); await o.ready(); await o.first(true);
    await page.keyboard.press('Enter'); ok(await o.first(false), '물레를 돌리면 머리줄의 「B · 게임 선택」이 사라진다');
    const f = page.frames().find(f => f.url().includes('/games/mulle/'));
    await f.waitForFunction(() => window.__ml.G.phase === 'spin'); await page.keyboard.press('KeyF'); await page.waitForTimeout(80); await page.keyboard.press('KeyJ');
    await f.waitForFunction(() => ST.peek() && ST.peek().events.length > 0);
    o.answer = false;
    await page.click('#back'); ok(await o.asks(1) && await o.game(), '판 도중에는 묻고, 아니라고 하면 이어진다');
    await back(); ok(await o.asks(2) && await o.game(), '「뒤로」도 묻는다');
    o.answer = true;
    await back(); ok(await o.home() && o.asked === 3 && await o.at(sides[102]), '그만두면 「뒤로」로 제 칸에 돌아온다'); await o.gone();
    const rows = await page.evaluate(() => new Promise(res => { const q = indexedDB.open('hanui.play.v1', 1); q.onsuccess = () => { const g = q.result.transaction('segments').objectStore('segments').getAll(); g.onsuccess = () => res(g.result); }; }));
    ok(rows.length === 1 && rows[0].i === 102 && rows[0].outcome === 'quit', '그 판은 「그만둠」으로 남는다');
    await o.ctx.close();
  };

  // ---------- 4. 예전 목록 주소 ----------
  const old = async () => {
    const o = await hub(); await o.page.goto(base + '/games/'); await o.page.waitForURL('**/cards/', { timeout: 5000 }).catch(() => {});
    ok(o.page.url() === base + '/cards/' && await o.home(), 'games/ 는 첫 화면으로 온다: ' + o.page.url());
    await o.ctx.close();
  };

  const part = (a, k) => Array.from({ length: k }, (_, j) => a.filter((_, i) => i % k === j)).filter(x => x.length);
  await Promise.all([...part(list, 3).map(visit), sideways(list), (async () => { for (const s of [[1512, 860], [1920, 1080], [844, 390], [390, 844], [360, 640], [820, 1180]]) await places(s); await leaving(); await old(); })()]);
  ok(errs.length === 0, '콘솔 오류 없음: ' + errs.slice(0, 3).join(' | '));
  await browser.close(); server.close();
  console.log(bad.length ? `home 실패 ${bad.length}개 / 확인 ${n}개` : `home ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
