// 시제품 목록을 진짜 브라우저로 본다.   node test/check.cjs [all tour play pad keys fit]      안 적으면 모두(1분 안팎)
//   all   저장소의 시제품이 빠짐없이 목록에 있는가 · 그림 · 옛 주소        tour  칸마다 열고 네 가지 길(위쪽 줄 · Esc · 컨트롤러 B · 브라우저 뒤로)로 돌아온다
//   play  하던 판에서 나갈 때 묻는가 · 통계를 적는 게임은 판을 마무리하는가      pad   컨트롤러      keys  자판 · 주소      fit   창 크기마다 넘침 · 한 화면
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..'), only = process.argv.slice(2), want = k => !only.length || only.includes(k);
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webp': 'image/webp' };
const server = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
let n = 0, URL_ = ''; const bad = [], ok = (c, m, more) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m, more === undefined ? '' : JSON.stringify(more)); } return c; };
// 컨트롤러 하나를 목록과 그 안의 게임이 함께 본다
const fake = () => { const t = window.top; if (!t.__pad) t.__pad = { index: 0, id: 'Pro Controller', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), vibrationActuator: null }; navigator.getGamepads = () => [t.__pad]; };
const A = 1, B = 0, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); URL_ = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch(), jobs = [];
  const open = async (o = {}) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 760 }, ...o.ctx }), p = await c.newPage(); if (o.pad) await p.addInitScript(fake);
    p.on('pageerror', e => ok(false, '오류 ' + String(e.stack || e).slice(0, 300))); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) ok(false, '못 받음 ' + r.url()); });
    await p.goto('about:blank'); await p.goto(URL_ + (o.at || 'mockup/')); await p.waitForFunction(() => window.PD && PD.cfg);
    p.state = () => p.evaluate(() => { const f = [...document.querySelectorAll('iframe')].find(f => !f.hidden); return { open: !document.getElementById('play').hidden, ask: document.getElementById('ask').open, name: document.getElementById('name').textContent, title: document.title, hash: location.hash, src: f ? f.src.replace(location.origin, '') : '', way: document.getElementById('way').textContent, at: document.activeElement && document.activeElement.id }; });
    p.ready = () => p.waitForFunction(() => { const f = [...document.querySelectorAll('iframe')].find(f => !f.hidden); return f && document.getElementById('wait').hidden && f.stepBack; }, null, { timeout: 30000 });
    p.home = () => p.waitForFunction(() => document.getElementById('play').hidden, null, { timeout: 4000 }).then(() => true, () => false);
    // 몇 장면을 기다린다. 입체 게임이 도는 동안에는 한 장면이 길어서, 시간으로 재면 목록이 게임의 형편을 읽기 전일 때가 있다
    p.tick = (k = 4) => p.evaluate(k => new Promise(r => { const f = () => k-- ? requestAnimationFrame(f) : r(); f(); }), k);
    // 단추를 눌렀다 뗀다. 목록과 게임이 모두 읽을 때까지만 누른다(짧으면 놓치고, 길면 방향이 거듭 눌린다)
    p.press_ = (i, ms = 0) => p.evaluate(([i, ms]) => new Promise(r => {
      const saw = (w, on) => { try { return !w.PD || !w.PD.cfg || on === !!(w.PD.dir || Object.keys(w.PD.old).length); } catch (e) { return true; } }, both = on => { const g = [...document.querySelectorAll('iframe')].find(f => !f.hidden); return saw(window, on) && (!g || saw(g.contentWindow, on)); }, set = on => { __pad.buttons[i] = { pressed: on, value: +on }; };
      let on = true, left = 60, t = 0; set(true);
      const f = () => { if (both(on) || !left--) { if (!on) return r(); t = t || performance.now(); if (performance.now() - t >= ms) { set(on = false); left = 60; } } requestAnimationFrame(f); }; requestAnimationFrame(f);
    }), [i, ms]);
    p.lit = () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.id : ''; }); p.in_ = f => p.evaluate(f => [...document.querySelectorAll('iframe')].find(f => !f.hidden).contentWindow.eval(f), f); return p;
  };
  const cards = async p => p.$$eval('.card', es => es.map(e => ({ id: e.id, href: e.getAttribute('href'), name: e.querySelector('b').textContent })));

  if (want('all')) jobs.push((async () => {
    const p = await open(), cs = await cards(p), to = cs.map(c => path.relative(ROOT, path.resolve(__dirname, '..', c.href.split('#')[0]))), dirs = fs.readdirSync(ROOT).filter(d => /^mockup\d+$/.test(d)).flatMap(d => d === 'mockup2' ? fs.readdirSync(path.join(ROOT, d)).filter(x => fs.existsSync(path.join(ROOT, d, x, 'index.html'))).map(x => d + '/' + x) : [d]);
    for (const d of dirs) ok(to.includes(d), '목록에 없는 시제품: ' + d); for (const d of to) ok(fs.existsSync(path.join(ROOT, d, 'index.html')), '없는 게임을 가리킴: ' + d); ok(new Set(cs.map(c => c.id)).size === cs.length, '칸 이름이 겹침');
    await p.waitForFunction(() => [...document.images].every(i => i.complete)); ok((await p.$$eval('.card img', es => es.filter(e => !e.naturalWidth).length)) === 0, '안 열리는 그림'); for (const f of fs.readdirSync(path.join(__dirname, '../img'))) ok(cs.some(c => c.id + '.webp' === f), '안 쓰는 그림 ' + f);
    await p.goto(URL_ + 'mockup2/'); await p.waitForURL('**/mockup/'); ok(!(await p.state()).open, '옛 생물 목록 주소는 이 목록으로'); await p.goto(URL_ + 'mockup2/#jorip'); await p.waitForURL('**/mockup/#jorip'); await p.ready(); ok((await p.state()).name === '유전자 조립 공장', '옛 주소의 #이름도 그 게임으로'); await p.context().close();
  })());

  // 칸을 하나씩 열고 돌아온다. 셋이 나눠 돈다
  if (want('tour')) for (const w of [0, 1, 2]) jobs.push((async () => {
    const p = await open({ pad: true }), cs = [...await cards(p), { id: 'first', name: '처음 시제품' }].map((c, i) => ({ ...c, by: ['줄', 'Esc', 'B', '뒤로'][i % 4] })).filter((c, i) => i % 3 === w);
    for (const c of cs) {
      await p.click('#' + c.id); await p.ready(); await p.tick(); let s = await p.state(); ok(s.open && s.name === c.name && s.title === c.name && s.hash === '#' + c.id, c.name + ': 열린다', s);
      const t = await p.evaluate(() => { const d = [...document.querySelectorAll('iframe')].find(f => !f.hidden).contentDocument, l = d.querySelector('a[href="../"],a[href="../mockup/"]'), t = d.getElementById('scrTitle') || d.getElementById('home'); return { link: !!(l && l.offsetParent), home: !t.hidden, wide: d.documentElement.scrollWidth - d.documentElement.clientWidth }; }); ok(!t.link && t.wide < 2, c.name + ': 제 「다른 게임」 단추는 안 보이고 옆으로 안 넘친다', t);
      if (c.id === 'dokkaebi') { ok(!t.home, '글도깨비는 바로 그 놀이로 열린다'); for (let i = 0; i < 6 && (await p.in_('K.now')) !== 'home'; i++) await p.press_(B); s = await p.state(); ok(s.open && await p.in_('K.now') === 'home', '글도깨비: B 는 먼저 셋을 고르는 화면으로', s); await p.tick(); } else ok(t.home, c.name + ': 첫 화면에서 시작한다');
      if (c.by === '줄') await p.click('#back'); else if (c.by === 'Esc') await p.keyboard.press('Escape'); else if (c.by === 'B') await p.press_(B); else await p.goBack(); ok(await p.home(), `${c.name}: 첫 화면에서 ${c.by} 로 바로 돌아온다`, await p.state()); s = await p.state(); ok(!s.hash && s.title === '시제품 모음' && s.at === c.id, c.name + ': 주소와 제목이 돌아오고 그 칸을 짚는다', s);
    }
    ok(await p.waitForFunction(() => !document.querySelector('iframe'), null, { timeout: 4000 }).then(() => true, () => false), '닫은 게임은 치운다'); await p.context().close();
  })());

  if (want('play')) jobs.push((async () => {
    const p = await open({ pad: true }); await p.click('#jogakbo'); await p.ready(); await p.in_('APP.start(1, true)'); await p.tick(); let s = await p.state(); ok(!s.way, '하던 판에서는 돌아가는 말이 없다', s); await p.keyboard.press('Escape'); await p.tick(); ok((await p.state()).open, '하던 판의 Esc 는 게임의 것');
    await p.click('#back'); ok((await p.state()).ask, '하던 판이면 묻는다'); ok(await p.evaluate(() => document.querySelector('iframe').asking === true), '묻는 동안 게임은 멎어 있다'); await p.waitForTimeout(280); await p.press_(B); s = await p.state(); ok(s.open && !s.ask, 'B 는 계속하기', s); await p.tick(); ok(await p.evaluate(() => document.querySelector('iframe').asking === false), '단추를 놓으면 게임이 다시 듣는다');
    await p.goBack(); await p.tick(); s = await p.state(); ok(s.ask && s.hash === '#jogakbo', '브라우저 뒤로도 묻는다', s); await p.waitForTimeout(280); await p.keyboard.press('ArrowLeft'); ok((await p.state()).at === 'askStay', '화살표로 계속하기'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); ok(await p.home(), '목록으로');
    // 통계를 적는 게임은 판을 마무리하고 나온다
    await p.click('#matgo'); await p.ready(); await p.in_('{ const o = ST.end; ST.end = (...a) => { top.__end = a[0]; return o(...a); }; }'); await p.in_('MATGO.start()'); await p.waitForTimeout(300); await p.click('#back'); await p.waitForTimeout(280); await p.press_(A); ok(await p.home(), '컨트롤러 A 는 목록으로'); ok(await p.evaluate(() => window.__end) === 'quit', '맞고는 그만둔 판으로 적는다', await p.evaluate(() => window.__end)); await p.tick(); ok(!(await p.state()).open, '그 A 가 목록의 칸을 다시 누르지 않는다');
    // 게임 안의 링크로 다른 게임에
    await p.click('#first'); await p.ready(); await p.evaluate(() => document.querySelector('iframe:not([hidden])').contentDocument.querySelector('a[href="../games/hwanyak/"]').click()); await p.waitForTimeout(100); await p.ready(); s = await p.state(); ok(s.name === '환약 단지' && s.hash === '#hwanyak', '처음 시제품에서 정식 게임으로 넘어간다', s); await p.goBack(); ok(await p.home(), '그래도 뒤로 한 번이면 목록'); await p.context().close();
  })());

  if (want('pad')) jobs.push((async () => {
    const p = await open({ pad: true }); await p.waitForFunction(() => PD.on); await p.tick(); ok(await p.lit() === 'jogakbo', '처음에는 첫 칸', await p.lit()); ok(await p.isVisible('.keys .pad') && !await p.isVisible('.keys .key'), '안내가 컨트롤러 것으로 바뀐다');
    // 방향 단추만으로 모든 칸에 닿는다(넓은 창 · 보통 창 · 휴대폰)
    for (const [w, h] of [[1280, 760], [1000, 760], [390, 844]]) { await p.setViewportSize({ width: w, height: h }); await p.tick(); const miss = await p.evaluate(() => { const all = [...document.querySelectorAll('#list [data-pad]')].map(e => '#' + e.id), s0 = PD.key, seen = new Set([s0]), q = [[s0, PD.cx]]; while (q.length) { const [k, x] = q.shift(); for (const d of [1, 2, 3, 4]) { PD.key = k; PD.cx = x; PD.move(d); if (!seen.has(PD.key)) { seen.add(PD.key); q.push([PD.key, PD.cx]); } } } PD.key = s0; PD.sync(); return all.filter(k => !seen.has(k)); }); ok(!miss.length, `${w}×${h}: 못 가는 칸`, miss); }
    await p.setViewportSize({ width: 1280, height: 760 }); await p.evaluate(() => scrollTo(0, 0)); const walk = []; for (const d of [RIGHT, RIGHT, RIGHT, DOWN, DOWN, UP, UP, LEFT, LEFT, LEFT]) { await p.press_(d); walk.push(await p.lit()); } ok(walk.join() === 'dok,kungdeok,janggi,sangseong,jorip,sangseong,janggi,kungdeok,dok,jogakbo', '방향대로 옮겨 간다', walk);
    // 게임 안의 창을 닫은 B 는 게임까지 나가지 않는다
    await p.press_(A); await p.ready(); await p.tick(); let s = await p.state(); ok(s.open && s.name === '사암 조각보' && /^B/.test(s.way), 'A 로 연다', s); await p.in_('document.querySelector(\'[data-k="how"]\').click()'); await p.tick(); ok(!(await p.state()).way, '창이 떠 있으면 나가는 말이 없다'); await p.press_(B); ok((await p.state()).open && await p.in_('document.getElementById("ov").hidden'), 'B 는 창만 닫는다'); await p.press_(B, 300); ok(await p.home(), '한 번 더 누르면 목록'); await p.tick(); ok(!(await p.state()).open && await p.lit() === 'jogakbo', '짚던 칸으로 돌아온다', await p.lit());
    await p.press_(B); ok(!(await p.state()).open && /mockup\/$/.test(p.url()), '목록의 B 는 아무 일도 안 한다');
    // A · B 를 바꿔 둔 게임: 오래 누르고 있어도 연 단추로 나가지 않고, 나온 단추로 다시 열리지 않는다
    await p.click('#jokbo'); await p.ready(); await p.in_('JB.db().aBelow = true'); await p.tick(); await p.press_(A, 250); ok(await p.home(), '바꿔 둔 게임에서는 오른쪽 단추가 B'); await p.tick(); ok(!(await p.state()).open, '나온 단추로 다시 열리지 않는다'); await p.context().close();
  })());

  if (want('keys')) jobs.push((async () => {
    const p = await open(); ok(!await p.isVisible('.keys .pad') && await p.isVisible('.keys .key'), '자판 안내'); const at = []; for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp']) { await p.keyboard.press(k); at.push((await p.state()).at); } ok(at.join() === 'jogakbo,dok,kungdeok,janggi,sangseong,jorip,sangseong,janggi,hub', '화살표로 옮긴다', at);
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.ready(); let s = await p.state(); ok(s.open && s.hash, 'Enter 로 연다', s); const was = s.name; await p.reload(); await p.waitForFunction(() => window.PD && PD.cfg); await p.ready(); s = await p.state(); ok(s.name === was, '다시 불러도 그 게임', s); await p.goBack(); ok(await p.home(), '그 뒤의 뒤로 가기도 목록'); await p.goForward(); await p.ready(); ok((await p.state()).name === was, '앞으로 가면 다시 그 게임'); await p.click('#back'); await p.home();
    await p.goBack(); await p.waitForURL('about:blank', { timeout: 3000 }).then(() => ok(true), () => ok(false, '목록에서 뒤로 한 번이면 이 쪽을 떠난다 ' + p.url())); await p.goto(URL_ + 'mockup/#muri'); await p.ready(); s = await p.state(); ok(s.name === '섬의 무리', '주소로 바로 연다', s); await p.goBack(); ok(await p.home(), '바로 연 뒤의 뒤로 가기도 목록'); ok((await p.state()).hash === '', '주소에서 이름이 빠진다');
    const [q] = await Promise.all([p.context().waitForEvent('page'), p.click('#muri', { modifiers: ['ControlOrMeta'] })]); ok(!(await p.state()).open && /mockup2\/muri\/$/.test(q.url()), '새 탭으로 여는 누름은 브라우저에 맡긴다', q.url()); await p.context().close();
  })());

  if (want('fit')) jobs.push((async () => {
    const p = await open(); for (const [w, h, one] of [[1280, 720, 1], [1366, 768, 1], [1440, 800, 1], [1512, 860, 1], [1728, 1000, 1], [1920, 950, 1], [2560, 1300, 1], [1200, 800], [1199, 800], [1024, 700], [900, 600], [768, 1024], [601, 900], [600, 900], [390, 844], [320, 640], [844, 390]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(40); const r = await p.evaluate(() => { const out = [], R = e => e.getBoundingClientRect(), cs = [...document.querySelectorAll('.card')], d = document.documentElement; if (d.scrollWidth > innerWidth) out.push('옆으로 넘침 ' + d.scrollWidth);
        for (const c of cs) { const q = R(c); for (const e of c.querySelectorAll('b,i,span')) { const r = R(e); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.push(c.id + ' 글 넘침'); if (r.right > q.right + 1 || r.bottom > q.bottom + 1) out.push(c.id + ' 글이 칸 밖'); if (parseFloat(getComputedStyle(e).fontSize) < 12.4) out.push(c.id + ' 글이 작음'); } if (R(c.querySelector('b')).height > 30) out.push(c.id + ' 이름이 두 줄'); if (R(c.querySelector('i')).height > 30) out.push(c.id + ' 갈래가 두 줄'); if (R(c.querySelector('img')).width < 110) out.push(c.id + ' 그림이 작음'); }
        const all = [...document.querySelectorAll('#list [data-pad],h1,h2,.keys')].filter(e => e.offsetParent); for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = R(all[i]), b = R(all[j]); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) out.push('겹침 ' + (all[i].id || all[i].textContent) + '×' + (all[j].id || all[j].textContent)); } return { out: [...new Set(out)], tall: d.scrollHeight }; });
      ok(!r.out.length, `${w}×${h}`, r.out); if (one) ok(r.tall <= h, `${w}×${h}: 굴리지 않고 한 화면에 다 보인다`, r.tall); }
    await p.context().close();
  })());

  const r = await Promise.allSettled(jobs); r.filter(x => x.reason).forEach(x => ok(false, String(x.reason.stack || x.reason).slice(0, 600))); await b.close(); server.close(); console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지 모두 맞음`); process.exit(bad.length ? 1 : 0);
})();
