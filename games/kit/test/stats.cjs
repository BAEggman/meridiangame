// 플레이 통계 검사(브라우저): 게임 쪽이 진짜 IndexedDB 에 쓴 판을 한의카드 통계 화면이 읽는가.   node test/stats.cjs
// 저장소를 통째로 띄워(같은 사이트) 천기 물레에서 한 해를 치르고, 한의카드를 열어 플레이 통계의 여섯 쪽을 본다.
// 저장 꼴 · 회상률 셈은 브라우저 없이 `node cards/check-games.cjs` 가 본다.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg' };

(async () => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|favicon/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));

  // ---------- 천기 물레: 한 해를 맞게, 다음 해는 표를 보고 틀리게, 그리고 그만둔다 ----------
  await page.addInitScript(() => { if (location.pathname.includes('/games/mulle/') && !localStorage.getItem('mulle.v1')) localStorage.setItem('mulle.v1', JSON.stringify({ v: 1, runs: 0, wins: 0, best: 0, sound: false, seen: true, seen3: true })); });
  await page.goto(base + '/games/mulle/index.html?fast=1');
  ok(await page.evaluate(() => ST.ready.then(() => ST.on())), '게임 쪽에서 저장 자리가 열린다');
  const st = () => page.evaluate(() => { const { G } = window.__ml, Y = G.R.Y; return { phase: G.phase, d: Y.y.d, e: window.__ml.D.branches[Y.y.b].el, u: Y.y.u, yang: Y.y.yang, id: Y.y.id, tf: !!Y.y.tf, sh: !!Y.y.sh, dc: Y.y.co === '同天符', ds: Y.y.co === '同歲會' }; });
  const phase = p => page.waitForFunction(p => window.__ml.G.phase === p, p, { timeout: 8000 });
  const aim = (k, i) => page.evaluate(([k, i]) => { const w = window.__ml.W[k]; w.ease = null; w.th = window.__ml.ML.angleAt(w.th, i, w.n); }, [k, i]);
  await page.click('[data-act="start"]'); await phase('spin'); await page.evaluate(() => window.__ml.hold(true));
  ok(await page.evaluate(() => ST.peek() && ST.peek().events.length === 0) && (await page.evaluate(() => ST.all())).length === 0, '아무것도 하지 않은 판은 아직 저장되지 않는다');
  let s = await st(); const year1 = s.id;
  const turn = async (d, e, u) => { await aim('A', d); await page.keyboard.press('KeyF'); await aim('C', e); await page.keyboard.press('Space'); await aim('B', u); await page.keyboard.press('KeyJ'); };
  await turn(s.d, s.e, s.u); await phase('call');
  await page.keyboard.press(s.yang ? 'Digit1' : 'Digit2');
  for (const [k, key] of [['tf', 'KeyQ'], ['sh', 'KeyW'], ['dc', 'KeyE'], ['ds', 'KeyR']]) if (s[k]) await page.keyboard.press(key);
  await page.keyboard.press('Enter'); await phase('done');
  await page.evaluate(() => window.__ml.hold(false)); await page.keyboard.press('Enter'); await phase('spin'); await page.evaluate(() => window.__ml.hold(true));
  s = await st();
  await page.keyboard.press('KeyH'); await page.keyboard.press('Escape');                   // 표를 봤다
  await turn((s.d + 1) % 5, s.e, s.u);
  await page.waitForFunction(() => ['call', 'done'].includes(window.__ml.G.phase), null, { timeout: 8000 });
  await page.evaluate(() => { window.__ml.hold(false); document.querySelector('[data-act="quit"]').click(); });
  const rows = await page.evaluate(() => ST.all());
  ok(rows.length === 1 && rows[0].side === 'mulle' && rows[0].i === 102 && rows[0].outcome === 'quit', '한 판이 「그만둠」으로 저장된다');
  const ev = rows[0] ? rows[0].events : [], quiz = ev.filter(e => e.kind === 'quiz');
  ok(quiz.length === 3 && quiz[0].direct.length === 3 && quiz[1].direct.length === 2 && !quiz[0].hint, '첫 해: 물레 셋과 외침 둘이 혼자 맞힌 것으로');
  ok(quiz[2] && quiz[2].hint && quiz[2].errors.length === 1 && quiz[2].help.length === 2 && quiz[2].direct.length === 0, '둘째 해: 표를 본 뒤라 도움으로, 틀린 물레는 틀림으로');
  ok(ev.some(e => e.kind === 'hint' && e.source === '표'), '표를 본 것이 남는다');
  ok(rows[0] && Object.keys(rows[0].dict).length >= 5 && Object.values(rows[0].dict).every(v => /→/.test(v)), '기록마다 읽을 수 있는 글이 붙는다: ' + (rows[0] ? Object.values(rows[0].dict).slice(0, 2).join(' / ') : ''));

  // ---------- 한의카드: 플레이 통계 ----------
  await page.goto(base + '/cards/index.html'); await page.waitForSelector('#logOpen', { timeout: 20000 });
  await page.keyboard.press('KeyI');
  await page.waitForFunction(() => document.getElementById('logView').open && !/읽는 중/.test(document.getElementById('logContent').textContent), null, { timeout: 15000 });
  const text = () => page.evaluate(() => document.getElementById('logContent').innerText);
  const tab = async j => { await page.click(`#logTabs [data-page="${j}"]`); return text(); };
  let t = await text();
  ok(/천기 물레/.test(t) && /게임별 플레이/.test(t), '요약의 게임별 플레이에 천기 물레가 나온다');
  ok(await page.evaluate(() => Array.from(document.getElementById('logGame').options).map(o => o.textContent).join('|')).then(x => /성맥패/.test(x) && /약령시 화투/.test(x) && /二十八脈/.test(x)), '게임 고르기에 일곱 게임이 더해졌다');
  t = await tab(1); ok(/다른 게임 · 한 판씩/.test(t) && /천기 물레/.test(t) && /1관/.test(t), '관문 쪽: 다른 게임의 표가 9관 표 위에 나온다');
  t = await tab(2); ok(/運/.test(t) && /천기 물레/.test(t), '연결 쪽: 물레의 사실이 목록에 나온다');
  t = await tab(3); ok(/천기 물레/.test(t) && /그만둠/.test(t), '원정 기록: 그만둔 판이 나온다');
  await page.click('#logContent details[data-run] > summary');
  await page.waitForFunction(() => /물음/.test(document.getElementById('logContent').innerText), null, { timeout: 5000 }).catch(() => {}); t = await text();
  ok(/맞힘/.test(t) && /틀림|도움/.test(t) && t.includes(year1 + '年'), '판을 펴면 수마다 맞힘 · 도움이 나온다');
  t = await tab(4); ok(!/NaN|undefined/.test(t), '재미 분석 쪽이 깨지지 않는다');
  t = await tab(5); ok(/무힌트 회상률/.test(t) && !/NaN|undefined/.test(t), '회상률 쪽이 깨지지 않는다');
  await page.selectOption('#logGame', '102');
  for (let j = 0; j < 6; j++) { t = await tab(j); ok(t.length > 30 && !/NaN|undefined/.test(t), `천기 물레만 골라도 ${j + 1}째 쪽이 나온다`); }
  await page.selectOption('#logGame', '104'); t = await tab(1); ok(/아직 기록한 판이 없어/.test(t), '기록이 없는 게임은 빈 안내가 나온다');
  ok(errs.length === 0, '콘솔 오류 없음: ' + errs.slice(0, 3).join(' | '));
  await browser.close(); server.close();
  console.log(bad.length ? `stats 실패 ${bad.length}개 / 확인 ${n}개` : `stats ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
