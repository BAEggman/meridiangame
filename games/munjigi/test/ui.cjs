// 문과 문지기 화면 검사(연출을 끈 채: ?fast=1). 책상 크기와 휴대폰 크기를 본다.   node test/ui.cjs
// 두 궁은 2단(난이도를 나누기 전의 규칙)으로, 섞은 판은 1단과 3단으로 끝까지 간다. 난이도를 고르고 오르내리는 것은 level.cjs 가 본다
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const DATA = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data.json'), 'utf8'));
const KEY = 'munjigi.v1', WANT = ['tap', 'page', 'drum', 'clash', 'press', 'coin', 'unmask', 'rim', 'pin', 'unlock', 'door', 'foot', 'slam', 'deny', 'calm', 'race', 'gong', 'lose', 'heart', 'good'];      // WANT: 두 판을 돌면 꼭 나가야 하는 떨림 무늬
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// 보이는 한자마다 바로 밑에 독음이 있는가: 칸 하나에 한 글자 · 독음 한 글자 · 가려지지 않음 · 너무 작거나 흐리지 않음 · 글자 바로 아래
const sweepFn = () => {
  const H = /[\u3400-\u9fff\uf900-\ufaff]/, bad = []; let n = 0, small = 99, dim = 99;
  const lum = c => { const f = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const rgb = s => { const m = (s.match(/[\d.]+/g) || []).map(Number); return m.length < 3 ? null : { c: m.slice(0, 3), a: m.length > 3 ? m[3] : 1 }; };
  const ground = el => { for (let e = el; e; e = e.parentElement) { const b = rgb(getComputedStyle(e).backgroundColor); if (b && b.a > .9) return b.c; } return [10, 13, 28]; };
  const w = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const t = w.currentNode, s = t.nodeValue.trim(), b = t.parentElement; if (!H.test(s) || !b || b.closest('[hidden]')) continue;
    const r = b.getBoundingClientRect(); if (!r.width) continue;
    n++;
    const c = b.parentElement, i = c && c.querySelector(':scope > i'), at = (b.closest('[id]') || {}).id + ' ' + s; let why = '';
    if (b.tagName !== 'B' || !c.classList.contains('c')) why = '독음 칸 밖의 한자';
    else if (Array.from(s).length !== 1) why = '한 칸에 여러 글자';
    else if (!i || !/^[가-힣]$/.test(i.textContent)) why = '독음 없음 「' + (i && i.textContent) + '」';
    else {
      const q = i.getBoundingClientRect(), cs = getComputedStyle(i), px = parseFloat(cs.fontSize); let op = 1;
      for (let e = i; e; e = e.parentElement) { const v = getComputedStyle(e); if (v.display === 'none' || v.visibility === 'hidden') op = 0; if (e.closest('.guard,.tile')) op *= 1; else op *= +v.opacity; }
      if (!q.height || !op) why = '독음이 안 보임'; else if (px < 10) why = '독음이 너무 작음 ' + px;
      else if (!(q.top >= r.top + r.height * .55 && q.top <= r.bottom + r.height * .5)) why = '독음이 글자 밑이 아님';
      else if (Math.abs((q.left + q.right) / 2 - (r.left + r.right) / 2) > Math.max(4, r.width * .3)) why = '독음이 옆으로 벗어남';
      else { const a = lum(rgb(cs.color).c), g = lum(ground(i)), k = (Math.max(a, g) + .05) / (Math.min(a, g) + .05); small = Math.min(small, px); if (!b.closest('.gone,.no,:disabled')) { dim = Math.min(dim, k); if (k < 4) why = '독음이 흐림 ' + k.toFixed(1); } }
    }
    if (why) bad.push(at + ' ' + why);
  }
  return { n, bad, small, dim };
};

async function run(browser, kind) {
  const phone = kind === 'phone';
  const ctx = await browser.newContext(phone ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage(), errs = [];
  // 떨림: 어떤 무늬가 나갔는지 이름을 모은다(쪽을 다시 열어도 남게 sessionStorage 에)
  await page.addInitScript(() => { window.__feelLog = { push(nm) { const a = JSON.parse(sessionStorage.getItem('fl') || '[]'); if (!a.includes(nm)) { a.push(nm); sessionStorage.setItem('fl', JSON.stringify(a)); } } }; });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  const P = m => `[${kind}] ${m}`;
  // 연출을 끈 채로는 기다림이 없어 중간 화면이 곧바로 지나간다 → 기다림이 시작될 때의 화면을 적어 두고 그것을 본다. 소리는 이름만 모은다
  const open = async q => {
    await page.goto('file://' + PAGE + '?fast=1' + (/lv=/.test(q || '') ? '' : '&lv=2') + (q || ''));
    await page.evaluate(() => {
      const w = JU.wait, p = JU.play, $ = id => document.getElementById(id); window.__snaps = []; window.__snd = window.__snd || {}; window.__none = [];
      JU.wait = function (ms) {
        window.__snaps.push({ ms, tiles: Array.from(document.querySelectorAll('#desk .tile')).map(b => b.className.replace(/\b(tile|padc)\b/g, '').trim() + (b.disabled ? '!' : '')), dis: [$('gL').disabled, $('gR').disabled], aim: [$('gL'), $('gR')].map(g => g.classList.contains('aim')), msg: $('msg').textContent, open: $('gate').classList.contains('open') });
        if (window.__snaps.length > 80) window.__snaps.shift(); return w.apply(this, arguments);
      };
      JU.play = function (nm) { window.__snd[nm] = (window.__snd[nm] || 0) + 1; if (!JU.SFX[nm]) window.__none.push(nm); return p.apply(this, arguments); };
    });
  };
  const snap = ms => page.evaluate(ms => window.__snaps.filter(s => s.ms === ms).pop() || null, ms);
  const T = sel => page.$eval(sel, e => e.textContent);
  const H = sel => page.$eval(sel, e => Array.from(e.querySelectorAll('.c:not(.p) > b')).map(b => b.textContent).join(''));       // 그 자리의 한자만 이어 읽는다
  const hid = sel => page.$eval(sel, e => e.hidden);
  const db = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
  const st = () => page.evaluate(() => {
    const M = window.MUNJIGI, G = M.G, S = G.S, D = M.D, MJ = M.MJ; if (!S) return null; const c = S.cur, han = l => l.c.filter(x => x.length > 1).map(x => x[0]).join(''), w = k => D.who[k.w];
    return { phase: S.phase, gate: S.gate, lives: S.lives, lamps: S.lamps, pulses: S.pulses, lv: S.lv, deep: S.deep, fade: S.L.fade, out: S.out, busy: G.busy, run: G.run, ov: document.getElementById('ov').hidden ? '' : G.ovId, topic: c && c.topic, camp: c && c.camp,
      side: c && c.side, lamp: c && c.lamp, help: c && c.help, ids: c && [c.t.id, c.y.id, c.z.id], names: c && c.names, name: c && M.seats(c.names.length)[c.names.indexOf(c.z.w)], at: c && c.at, slots: c ? c.slots.map(s => ({ at: s.at, right: s.right, picks: s.picks, gone: s.gone, done: !!s.done })) : [],
      t: c && { han: w(c.t).han, ko: w(c.t).ko, line: han(MJ.line(c, 't')), mean: MJ.line(c, 't').mean, tag: c.t.tag }, y: c && { han: w(c.y).han, ko: w(c.y).ko, line: han(MJ.line(c, 'y')), mean: MJ.line(c, 'y').mean, tag: c.y.tag }, z: c && { han: w(c.z).han, ko: w(c.z).ko, line: han(MJ.line(c, 'z')), mean: MJ.line(c, 'z').mean, tag: c.z.tag } };
  });
  const noSide = async m => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), P(m + ': 옆으로 넘치지 않는다'));
  const inView = sel => page.$eval(sel, e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= -1 && r.left >= -1 && r.bottom <= window.innerHeight + 1 && r.right <= window.innerWidth + 1; });
  const key = (k, code) => page.evaluate(([k, code]) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code, bubbles: true })), [k, code]);
  let hanja = 0, small = 99, dim = 99; const swept = [];
  const sweep = async m => { const r = await page.evaluate(sweepFn); hanja += r.n; swept.push(m); small = Math.min(small, r.small); dim = Math.min(dim, r.dim); ok(r.bad.length === 0, P(`${m}: 보이는 한자 ${r.n}자마다 바로 밑에 독음 ${r.bad.slice(0, 4).join(' | ')}`)); return r.n; };
  const real = s => s.side === 'l' ? '#gL' : '#gR', fake = s => s.side === 'l' ? '#gR' : '#gL';
  const lampsOf = () => page.evaluate(() => ({ now: +document.getElementById('lampN').textContent, hud: Array.from(document.querySelectorAll('#hudWay i')).map(i => i.querySelectorAll('u.on').length), three: Array.from(document.querySelectorAll('#three i')).map(i => !i.classList.contains('off')) }));
  const lives = () => page.$$eval('#hudLives .cho:not(.off)', e => e.length);
  const jo = [];                                            // 「○○은 · ○○는」이 이름의 받침에 맞는가
  // 지금 문의 나머지를 바르게 끝낸다
  const finish = async () => {
    let s = await st();
    if (s.phase === 'face') { await page.click(real(s)); s = await st(); }
    if (s.phase === 'mask') { await page.click(`[data-tile="${s.name}"]`); s = await st(); }
    if (s.phase === 'lock') { const f = (s.y.ko.charCodeAt(s.y.ko.length - 1) - 0xAC00) % 28 > 0; jo.push((await T('#desk .jo')) === (f ? '은' : '는') + ' 본디 무어라 했나'); }
    while (s.phase === 'lock') { const q = s.slots[s.at]; await page.click(`[data-tile="${q.picks.indexOf(q.right)}"]`); s = await st(); }
    return s;
  };

  // ---------- 처음 화면 ----------
  await open('&seed=11');
  ok(await page.title() === '문과 문지기', P('제목'));
  ok(same(await page.$$eval('#gung [data-pal]', e => e.map(b => b.dataset.pal)), ['sb', 'sc', 'mm', 'all']) && same(await page.$$eval('#gung .rec', e => e.map(b => b.textContent)), ['문지기 5명', '문지기 10명', '문지기 11명', '문지기 26명']), P('궁 넷과 문지기 수'));
  ok(await hid('#scrGame') && await hid('#ov'), P('처음에는 놀이 화면과 창이 닫혀 있다'));
  await noSide('처음 화면'); ok(await sweep('처음 화면') >= 12, P('처음 화면에도 한자가 있다'));
  if (!phone) ok(await page.$eval('#scrTitle', e => e.scrollHeight <= e.clientHeight + 1), P('처음 화면이 한 창에 든다'));
  ok((await T('#optNote')) === '벗긴 가면 0 / 26', P('벗긴 가면의 수가 적혀 있다'));
  await page.click('#lvRow [data-lv="2"]'); ok((await db()).lvMode === 2 && /^2단 보통/.test(await T('#lvNote')), P('난이도를 누르면 저장된다'));
  await page.click('#btnSound'); ok((await T('#btnSound')) === '소리 끔' && (await db()).sound === false, P('소리 끄기가 저장된다')); await page.click('#btnSound'); ok((await T('#btnSound')) === '소리 켬' && (await db()).sound === true, P('소리 다시 켜기'));
  await page.click('#btnBuzz'); ok((await T('#btnBuzz')) === '진동 끔' && (await db()).buzz === false && await page.evaluate(() => JU.still === true), P('진동 끄기가 저장된다')); await page.click('#btnBuzz'); ok((await T('#btnBuzz')) === '진동 켬' && await page.evaluate(() => JU.still === false), P('진동 다시 켜기'));
  await page.click('[data-act="how"]'); ok(!(await hid('#ov')) && (await page.$$('#ovBody ol li')).length === 6 && /모두 26개/.test(await T('#ovBody')), P('놀이법 창')); await noSide('놀이법');
  ok(await page.$eval('#ovBox', e => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; }), P('창이 화면 안에 든다')); await page.keyboard.press('Escape'); ok(await hid('#ov'), P('Esc 로 창을 닫는다'));
  // 학설첩: 궁마다 사람과 원문이 다 있다
  let ents = 0, ones = 0;
  for (const [id, people] of [['sb', 5], ['sc', 10], ['mm', 11]]) {
    if (id === 'sb') await page.click('[data-bookof="sb"]'); else await page.click(`[data-tab="${id}"]`);
    const e = (await page.$$('#ovBody .ent')).length, o = (await page.$$('#ovBody .ent .one')).length, want = DATA.claims.filter(c => c.t === id).sort((a, b) => (a.camp === 'yes') - (b.camp === 'yes')); ents += e; ones += o;
    ok(e === people && o === want.reduce((a, c) => a + c.lines.length, 0) && !(await page.$('#ovBody .fine.warn')) && await page.$eval(`[data-tab="${id}"]`, b => b.classList.contains('on')), P(`학설첩 ${id}: 사람 ${e} · 원문 ${o}줄 · 처음 화면에서는 거저`));
    ok(same(await page.$$eval('#ovBody .ent .one .ln', e => e.map(l => Array.from(l.querySelectorAll('.c')).map(c => c.querySelector('b').textContent + c.querySelector('i').textContent).join(''))), want.flatMap(c => c.lines.map(l => l.c.map(x => x.join('')).join('')))), P(`학설첩 ${id}: 원문과 독음이 자료와 글자까지 같다`));
    await sweep('학설첩 ' + id); await noSide('학설첩 ' + id);
  }
  ok(ents === 26 && ones === 38, P('학설첩을 다 넘기면 사람 26 · 원문 38줄'));
  await page.mouse.click(3, 3); ok(await hid('#ov'), P('창 밖을 눌러 닫는다'));

  // ---------- 命門 ----------
  await page.click('[data-pal="mm"]'); let s = await st();
  ok(s.ov === 'intro' && s.phase === 'idle' && !s.run && !s.deep && (await page.$$('#ovBody .cast .one')).length === 11, P('궁을 누르면 시작 창 · 문지기 열하나')); await sweep('시작 창'); await noSide('시작 창');
  await page.keyboard.press('Escape'); ok((await st()).ov === 'intro', P('시작 창은 Esc 로 닫히지 않는다'));
  await page.click('#ovBody [data-act="book"]'); ok((await st()).ov === 'book' && !(await page.$('#ovBody .fine.warn')) && (await page.$$('#ovBody .ent')).length === 11, P('시작 전에 보는 학설첩은 거저')); await page.click('#ovBody [data-act="close"]'); ok((await st()).ov === 'intro', P('덮으면 시작 창으로 돌아온다'));
  await page.click('#ovBody [data-act="enter"]'); s = await st();
  ok(s.run && s.phase === 'face' && s.gate === 1 && s.lives === 3 && await lives() === 3 && (await T('#hudGate')) === '첫째 문' && (await H('#plq')) === '命門', P('첫 문'));
  // 첫 문: 이름과 원문이 어긋난 쪽이 가짜. 고르기 전에는 화면 어디에도 표가 안 난다
  const face = async s => {
    ok((await H(real(s) + ' .nm')) === s.t.han && (await H(real(s) + ' .ln')) === s.t.line && (await H(fake(s) + ' .nm')) === s.y.han && (await H(fake(s) + ' .ln')) === s.z.line, P(`${s.gate}째 문: 진짜는 제 이름과 제 원문, 가짜는 빌린 이름과 스승의 원문`));
    const g = await page.evaluate(() => ['gL', 'gR'].map(id => { const e = document.getElementById(id); return { cls: e.className.replace(/\b(l|r|guard|padc)\b/g, '').trim(), st: !!e.querySelector('.st'), say: !!e.querySelector('.sayb'), src: !!e.querySelector('.src'), k: e.querySelectorAll('.k0,.k1,.k2').length, dis: e.disabled, tag: !!e.querySelector('.tag'), mean: !!e.querySelector('.mean'), face: e.querySelector('.fig svg').innerHTML.length, n: e.children.length, aria: e.getAttribute('aria-label') }; }));
    ok(same(Object.assign({}, g[0], { face: 0, aria: 0 }), Object.assign({}, g[1], { face: 0, aria: 0 })) && !g[0].st && !g[0].src && !g[0].k && !g[0].dis && !g.some(x => x.aria.includes(s.z.ko)), P(`${s.gate}째 문: 고르기 전에는 두 문지기의 생김새 · 칸이 똑같아 답이 새지 않는다`));
    const raw = await page.evaluate(() => document.getElementById('scrGame').innerHTML); ok(![s.z.ko, s.ids[2], s.ids[0], s.z.tag === s.y.tag || s.z.tag === s.t.tag ? '\u0000' : s.z.tag].some(x => raw.includes(x)), P(`${s.gate}째 문: 화면의 속글에도 가짜의 정체가 적혀 있지 않다`));
  };
  await face(s); ok((await page.$$('#gate .mean')).length === 2 && (await page.$$('#gate .tag')).length === 2 && (await T(fake(s) + ' .mean')) === s.z.mean && (await T(fake(s) + ' .tag')) === s.y.tag, P('바깥 문: 뜻과 물건이 보인다(뜻은 그 원문의 것, 물건은 빌린 이름의 것)'));
  await sweep('첫 문'); await noSide('첫 문'); if (!phone) ok(await inView('#gL') && await inView('#gR') && await inView('#desk') && await inView('#door'), P('문지기 둘 · 문 · 아래 판이 한 화면에 든다'));
  // ① 바르게
  await page.click(real(s)); let a = await st(), sn = await snap(410);
  ok(sn && same(sn.dis, [true, true]) && same(sn.aim, s.side === 'l' ? [true, false] : [false, true]), P('누르는 순간 창을 겨누고 두 문지기가 잠긴다'));
  ok(a.phase === 'mask' && same(a.lamp, [true, false, false]) && (await lampsOf()).now === 1 && (await lampsOf()).hud[0] === 1 && a.lives === 3 && /맞다. 등불 하나/.test(await T('#msg')), P('진짜를 가려내면 등불 하나'));
  ok((await H(real(s) + ' .st')) === '眞' && (await H(fake(s) + ' .st')) === '假' && !!(await page.$(real(s) + ' .src')) && !(await page.$(fake(s) + ' .src')) && (await H(fake(s) + ' .nm')) === s.y.han, P('도장이 찍힌다. 가짜의 정체와 책 이름은 아직 안 나온다'));
  ok((await page.$$('#desk .dia.names .tile')).length === 4 && same(await page.$$eval('#desk .tile', e => e.map(t => Array.from(t.querySelectorAll('.c > b')).map(b => b.textContent).join(''))), s.names.map(w => DATA.who[w].han)) && (await T('#desk p')).includes(s.y.ko), P('이름 넷이 놓인다')); await sweep('정체'); await noSide('정체');
  if (!phone) ok(await page.$$eval('#desk .tile', e => { const m = e.map(t => { const r = t.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); return m[0][1] < m[1][1] - 20 && m[3][1] > m[1][1] + 20 && m[1][0] < m[0][0] - 20 && m[2][0] > m[0][0] + 20 && Math.abs(m[1][1] - m[2][1]) < 2 && Math.abs(m[0][0] - m[3][0]) < 2; }), P('네 칸은 위 · 왼쪽 · 오른쪽 · 아래 마름모로 놓인다'));
  // ② 틀리게
  const no = (s.name + 1) % 4; await page.click(`[data-tile="${no}"]`); a = await st(); sn = await snap(130);
  ok(sn && sn.tiles.every(t => t.endsWith('!')) && sn.tiles[s.name] === 'yes!' && sn.tiles[no] === 'no!', P('틀리면 고른 이름에 줄이 가고 맞는 이름에 불이 들어온다'));
  ok(a.phase === 'lock' && same(a.lamp, [true, false, false]) && (await lampsOf()).now === 1 && (await T('#msg')).includes(s.z.ko) && (await H(fake(s) + ' .nm')) === s.z.han && !!(await page.$(fake(s) + ' .src')) && !!(await page.$(fake(s) + ' .sayb')), P('탈이 벗겨지고 가짜의 진짜 이름 · 책 · 외우는 문장이 나온다. 등불은 없다'));
  // ③ 빈 글자: 한 번 틀렸다가
  const lineNow = () => page.$$eval('#desk .ln .c:not(.p)', e => e.map(c => c.classList.contains('hole') ? '□' : c.querySelector('b').textContent).join(''));
  const holes = (line, sl) => { const at = DATA.claims.find(c => c.id === s.ids[1]).lines[0].c.map((x, i) => x.length > 1 ? i : -1).filter(i => i >= 0); return Array.from(line).map((ch, j) => sl.some(q => q.at === at[j] && !q.done) ? '□' : ch).join(''); };
  ok((await H('#desk h2')) === s.y.han && (await lineNow()) === holes(s.y.line, a.slots) && a.slots.length === 2 && (await page.$$('#desk .hole.at')).length === 1 && (await page.$$('#pins u')).length === 2, P('이름을 빼앗긴 사람의 원문에 빈 글자 둘')); await sweep('암호'); await noSide('암호');
  let q = a.slots[0], w = q.picks.findIndex(x => x !== q.right); await page.click(`[data-tile="${w}"]`); a = await st();
  ok(a.phase === 'lock' && a.at === 0 && same(a.slots[0].gone, [w]) && await page.$eval(`[data-tile="${w}"]`, b => b.disabled && b.classList.contains('gone')) && /그 글자가 아니다/.test(await T('#msg')) && (await lineNow()) === holes(s.y.line, a.slots), P('틀린 글자는 사라지고 그 자리는 그대로 비어 있다'));
  await page.click(`[data-tile="${q.picks.indexOf(q.right)}"]`); a = await st(); ok(a.at === 1 && (await lineNow()) === holes(s.y.line, a.slots) && (await page.$$('#pins u.on')).length === 1, P('바른 글자가 박히고 다음 빈칸으로'));
  await finish(); a = await st();
  ok(a.phase === 'open' && same(a.lamp, [true, false, false]) && same((await lampsOf()).three, [true, false, false]) && await page.$eval('#gate', g => g.classList.contains('open')) && (await H('#desk .ln')) === s.y.line && (await T('#desk .mean')) === s.y.mean && (await T('#btnGo')).startsWith('들어간다'), P('다 채우면 문이 열리고 원문 전체와 뜻이 나온다')); await sweep('열린 문'); await noSide('열린 문'); ok(await inView('#btnGo'), P('들어간다 단추가 화면에 든다'));
  await page.click('#btnGo'); s = await st(); ok(s.gate === 2 && s.phase === 'face' && s.lamps === 1 && (await T('#hudGate')) === '둘째 문' && !(await page.$eval('#gate', g => g.classList.contains('open'))), P('다음 문으로 들어간다'));

  // 둘째 문: 글쇠로만(한글 자판 상태에서도)
  await face(s); await key(s.side === 'l' ? 'ㄹ' : 'ㅓ', s.side === 'l' ? 'KeyF' : 'KeyJ'); a = await st(); ok(a.phase === 'mask' && a.lamp[0], P('F · J 자리 글쇠로 고른다(한글 자판)'));
  const ARW = ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown']; await page.keyboard.press(ARW[s.name]); a = await st(); ok(a.phase === 'lock' && a.lamp[1], P('화살표가 그 자리의 칸'));
  while ((a = await st()).phase === 'lock') { const q = a.slots[a.at]; await page.keyboard.press(ARW[q.picks.indexOf(q.right)]); }
  ok(a.phase === 'open' && same(a.lamp, [true, true, true]) && (await lampsOf()).now === 4 && /등불 셋을 다 켰다/.test(await T('#msg')), P('셋을 한 번에 맞히면 등불 셋'));
  await page.keyboard.press('Enter'); s = await st(); ok(s.gate === 3 && s.phase === 'face', P('Enter 로 들어간다'));

  // 셋째 문: 맥 짚기
  await page.keyboard.press('d'); a = await st();
  ok(a.phase === 'face' && a.pulses === 2 && a.help[0] && !!(await page.$(fake(s) + ' .pw.race')) && !!(await page.$(real(s) + ' .pw.calm')) && (await T(fake(s) + ' .pwt')) === '맥이 빠르다' && (await T(real(s) + ' .pwt')) === '맥이 느긋하다' && (await page.$$('[data-act="pulse"] .left u.on')).length === 2 && await page.$eval('[data-act="pulse"]', b => b.disabled), P('맥 짚기: 거짓말하는 쪽의 맥이 빠르고, 남은 횟수가 준다'));
  ok(/켜지지 않는다/.test(await T('#cost')), P('도움을 받았다고 적힌다')); await page.keyboard.press('d'); ok((await st()).pulses === 2 && /이미 짚었다/.test(await T('#msg')), P('한 문에서 두 번은 못 짚는다'));
  await page.keyboard.press(s.side === 'l' ? 'ArrowLeft' : 'ArrowRight'); a = await st(); ok(a.phase === 'mask' && !a.lamp[0] && (await lampsOf()).now === 4 && (await T('#msg')) === '맞다', P('맥을 짚고 맞히면 등불이 안 켜진다')); await finish(); a = await st(); ok(same(a.lamp, [false, true, true]), P('나머지 둘은 켜진다')); await page.click('#btnGo');

  // 넷째 문: 뜻이 가려진다. S 로 연다
  s = await st(); await face(s); ok(s.gate === 4 && !(await page.$('#gate .mean')) && (await page.$$('#gate .tag')).length === 2, P('넷째 문부터 뜻이 가려지고 물건은 남는다')); await sweep('넷째 문');
  await page.keyboard.press('s'); a = await st(); ok(a.help[0] && (await page.$$('#gate .mean')).length === 2 && !(await page.$('#desk [data-act="mean"]')), P('S 로 뜻을 열면 단추가 사라진다'));
  await page.click(real(s)); a = await st(); ok(!a.lamp[0] && !(await page.$(fake(s) + ' .mean')), P('뜻을 보고 맞히면 등불이 없고, 다음 일에서는 다시 가려진다'));
  await page.click(`[data-tile="${s.name}"]`); a = await st(); ok(a.lamp[1] && a.slots.length === 3, P('가운데 문은 빈 글자 셋'));
  // 놀이 중 학설첩
  await page.keyboard.press('r'); a = await st(); ok(a.ov === 'book' && a.help[2] && /이번 등불은 켜지지 않는다/.test(await T('#ovBody .fine.warn')) && await page.$eval('[data-tab="mm"]', b => b.classList.contains('on')), P('놀이 중에 학설첩을 펴면 이번 등불이 안 켜진다고 적힌다')); await page.keyboard.press('r'); ok(await hid('#ov'), P('R 로 덮는다'));
  await finish(); a = await st(); ok(same(a.lamp, [false, true, false]), P('학설첩을 보고 채우면 등불이 없다')); await page.click('#btnGo');

  // 다섯째 문: 가짜를 고른다
  s = await st(); const lampN = (await lampsOf()).now; await page.click(fake(s)); a = await st();
  ok(a.phase === 'mask' && a.lives === 2 && await lives() === 2 && !a.lamp[0] && (await lampsOf()).now === lampN && (await T('#msg')).includes(`진짜는 ${s.t.ko}. 초롱이 2개 남았다`) && (await H(real(s) + ' .st')) === '眞', P('가짜를 고르면 초롱이 하나 꺼지고 진짜가 드러난다'));
  await finish(); await page.click('#btnGo'); for (let g = 6; g <= 6; g++) { await finish(); await page.click('#btnGo'); }
  // 일곱째 문: 물건도 가려진다. 원문과 독음은 그대로
  s = await st(); await face(s); ok(s.gate === 7 && !(await page.$('#gate .mean')) && !(await page.$('#gate .tag')) && (await page.$$('#gate .ln .c:not(.p) > i')).length === s.t.line.length + s.z.line.length, P('일곱째 문부터 물건도 가려지고, 원문과 독음은 그대로 있다')); await sweep('일곱째 문'); await noSide('일곱째 문');
  await page.evaluate(() => window.MUNJIGI.beat());
  await page.click(real(s)); ok(!(await page.$('#desk .tile svg')), P('이름 칸에도 물건 그림이 없다')); await page.keyboard.press('s'); a = await st(); ok(a.help[1] && (await page.$$('#desk .tile svg')).length === 4, P('뜻 · 물건 보기를 누르면 이름 칸에 그림이 붙는다'));
  await page.click(`[data-tile="${s.name}"]`); a = await st(); ok(!a.lamp[1] && a.slots.length === Math.min(4, DATA.claims.find(c => c.id === s.ids[1]).lines[0].slots.length) && a.slots.length >= 3, P('안쪽 문은 빈 글자 넷(가릴 글자가 셋뿐인 원문은 셋)')); await sweep('안쪽 암호'); await noSide('안쪽 암호'); await finish(); await page.click('#btnGo');
  await finish(); await page.click('#btnGo'); s = await st(); ok(s.gate === 9, P('아홉째 문')); await finish(); ok((await T('#btnGo')).startsWith('임금 앞으로'), P('마지막 문의 단추')); const all9 = (await lampsOf()).now; await page.click('#btnGo');
  // 임금 앞
  await page.waitForFunction(() => window.MUNJIGI.G.ovId === 'end' && !window.MUNJIGI.G.busy); s = await st();
  const res = await page.evaluate(() => window.MUNJIGI.MJ.result(window.MUNJIGI.G.S));
  ok(s.phase === 'king' && !s.run && res.pass && res.right === 8 && res.named === 8 && res.keyed === 8 && res.lamps === all9 && res.lamps === 20 && (await T('#endN')) === '20', P(`임금 앞: 등불 ${res.lamps} (진짜 ${res.right} · 정체 ${res.named} · 암호 ${res.keyed})`));
  ok((await H('#ovBody .king')) === '心者君主之官也神明出焉' && /임금 앞에 섰다/.test(await T('#ovBody .verdict')) && /다음부터 같은 사람의 둘째 원문/.test(await T('#ovBody')) && (await page.$$('#ovBody .ent')).length >= 2, P('임금의 자리에 원문이 있고, 놓친 학설이 아래에 적힌다')); await sweep('끝 창'); await noSide('끝 창');
  await page.keyboard.press('Escape'); ok((await st()).ov === 'end', P('끝 창은 Esc 로 닫히지 않는다'));
  let d = await db(); ok(d.pal.mm.pass && d.pal.mm.best === 20 && d.pal.mm.runs === 1 && Object.keys(d.mask).length >= 5 && Object.values(d.f).reduce((a, x) => a + x[0], 0) === 27, P('기록이 저장된다: 궁 · 가면 · 주장마다 본 횟수'));
  ok(d.pal.mm.top === 2 && same(d.pal.mm.by, { 2: 20 }), P('궁의 기록은 단마다 따로 남는다'));
  await page.click('[data-act="home"]'); ok(/임금을 뵘 · 등불 20 \/ 27/.test(await T('[data-pal="mm"]')) && new RegExp('벗긴 가면 ' + Object.keys(d.mask).length + ' / 26').test(await T('#optNote')), P('처음 화면에 기록이 보인다')); await sweep('기록이 있는 처음 화면');

  // ---------- 三焦: 문패의 편 · 쫓겨남 ----------
  await open('&seed=21'); await page.click('[data-pal="sc"]'); ok((await page.$$('#ovBody .cast.grp')).length === 2 && !(await st()).deep, P('三焦의 시작 창은 두 편으로 나뉜다 · 다른 궁을 깼다고 둘째 원문이 나오지는 않는다')); await sweep('三焦 시작 창'); await page.click('[data-act="enter"]');
  s = await st(); ok((await H('#plq .sub')) === (s.camp === 'no' ? '無形' : '有形') && (await T('#desk')).includes(s.camp === 'no' ? '꼴이 없다고 한 사람' : '꼴이 있다고 한 사람'), P('문패 밑에 편이 적히고 아래에 풀이가 있다'));
  await page.click('#btnQuit'); ok((await st()).ov === 'quit', P('그만을 누르면 묻는다')); await page.click('#ovBody [data-act="close"]'); ok(await hid('#ov') && (await st()).phase === 'face', P('계속한다'));
  for (let g = 1; g <= 3; g++) {
    s = await st(); await page.click(fake(s)); a = await st(); ok(a.lives === 3 - g && (await T('#msg')).includes(`진짜는 ${s.t.ko}. `), P(`속은 횟수 ${g} · 진짜의 이름을 바르게 알려 준다`));
    if (g < 3) { await finish(); await page.click('#btnGo'); }
  }
  ok(a.phase === 'open' && a.out && (await T('#btnGo')).startsWith('물러난다') && (await H(fake(s) + ' .nm')) === s.z.han && (await H('#desk .ln')) === s.y.line && !(await page.$eval('#gate', g => g.classList.contains('open'))), P('세 번 속으면 답을 다 보여 주고 물러나게 한다. 문은 닫힌 채')); await sweep('쫓겨나는 문');
  await page.click('#btnGo'); await page.waitForFunction(() => window.MUNJIGI.G.ovId === 'end' && !window.MUNJIGI.G.busy); ok(/셋째 문에서 쫓겨났다/.test(await T('#ovBody .verdict')) && (await page.$$('#ovBody .ent')).length >= 3, P('쫓겨난 끝 창')); await sweep('쫓겨난 끝 창');
  d = await db(); ok(!d.pal.sc.pass && d.pal.sc.runs === 1, P('쫓겨난 판도 적히지만 궁을 깬 것은 아니다')); await page.click('[data-act="again"]'); ok((await st()).ov === 'intro', P('한 번 더'));

  // ---------- 둘째 원문 · 섞은 판을 1단(다 보임)과 3단(이름과 원문만)으로 끝까지 ----------
  await open('&seed=5'); await page.click('[data-pal="mm"]'); ok((await st()).deep && /둘째 원문도 나온다/.test(await T('#ovBody')), P('2단에서 궁을 깬 뒤에는 2단에 둘째 원문이 섞인다'));
  for (const lv of [1, 3]) {
    const easy = lv === 1, M = m => P(`${lv}단 섞은 판 ${m}`), topics = {};
    await open(`&lv=${lv}&seed=${easy ? 8 : 6}`); await page.click('[data-pal="all"]'); ok((await st()).lv === lv && (await st()).deep === !easy && !/둘째 원문도 나온다/.test(await T('#ovBody')), M('시작 창')); await sweep(`${lv}단 시작 창`); await noSide(`${lv}단 시작 창`); await page.click('[data-act="enter"]');
    for (let g = 1; g <= 9; g++) {
      s = await st(); topics[s.topic] = 1; if (g === 1 || g === 9) await face(s);
      ok((await page.$$('#gate .mean')).length === (easy ? 2 : 0) && (await page.$$('#gate .tag')).length === (easy ? 2 : 0) && (await page.$$('#gate .sayb.cue')).length === (easy ? 2 : 0), M(`${g}째 문: ${easy ? '뜻 · 물건 · 외우는 문장이 다 있다' : '이름과 원문만 있다'}`));
      await sweep(`${lv}단 섞은 판 ${g}째 문`); await page.click(real(s)); await sweep(`${lv}단 섞은 판 ${g}째 정체`); await noSide(`${lv}단 섞은 판 ${g}째 정체`); await page.click(`[data-tile="${s.name}"]`); await sweep(`${lv}단 섞은 판 ${g}째 암호`); await noSide(`${lv}단 섞은 판 ${g}째 암호`); await finish(); await sweep(`${lv}단 섞은 판 ${g}째 문 열림`); await noSide(`${lv}단 섞은 판 ${g}째 문`); await page.click('#btnGo');
    }
    await page.waitForFunction(() => window.MUNJIGI.G.ovId === 'end' && !window.MUNJIGI.G.busy); ok(Object.keys(topics).length === 3 && (await T('#endN')) === '27' && !(await page.$('#ovBody .ent')), M('세 학설이 다 나오고, 다 맞히면 등불 27 · 놓친 것 없음'));
  }

  // ---------- 떨림 · 소리 · 통계 ----------
  const felt = await page.evaluate(() => JSON.parse(sessionStorage.getItem('fl') || '[]')), miss = WANT.filter(x => !felt.includes(x)); ok(miss.length === 0, P('떨림 무늬가 다 나갔다 ' + miss.join(' ')));
  ok(await page.evaluate(() => window.__none.length === 0 && ['door', 'bolt', 'pin', 'foot', 'kkwaeng', 'chime', 'fan', 'drum'].every(k => window.__snd[k])), P('부른 소리가 모두 있는 악기다 ' + JSON.stringify(await page.evaluate(() => window.__none))));
  await require('../../kit/test/rec.cjs')(page, 'munjigi', (c, m) => ok(c, P(m)), { done: true, right: true, wrong: true, hint: '학설첩', shown: true, quiz: 60 });
  const recs = await page.evaluate(() => ST.all().then(r => r.filter(s => s.side === 'munjigi').sort((a, b) => a.start - b.start).map(s => ({ name: s.name, mode: s.mode, out: s.outcome || '', points: s.points, hint: s.events.filter(e => e.kind === 'quiz' && e.hint).map(e => [e.direct.length, e.help.length, e.errors.length]) }))));
  ok(same(recs.filter(r => ['clear', 'loss'].includes(r.out)).map(r => [r.name, r.out]), [['명문', 'clear'], ['삼초', 'loss'], ['세 궁 섞기', 'clear'], ['세 궁 섞기', 'clear']]) && same(recs.filter(r => ['clear', 'loss'].includes(r.out)).map(r => r.mode), ['2단 보통', '2단 보통', '1단 쉬움', '3단 어려움']), P('통계: 임금을 만난 판은 마침, 쫓겨난 판은 실패 · 판마다 단이 남는다 ' + recs.map(r => r.name + ' ' + r.out).join(', ')));
  // 命門 판에서 도움을 받은 물음: 셋째 문 ① 맥 · 넷째 문 ① 뜻 · 넷째 문 ③ 학설첩(빈 글자 셋) · 일곱째 문 ② 뜻
  ok(same(recs[0].hint, Array(6).fill([0, 1, 0])), P('통계: 도움을 받은 물음 여섯이 도움 받은 것으로 남는다 ' + JSON.stringify(recs[0].hint)));
  ok(jo.length >= 15 && jo.every(Boolean), P(`이름 뒤의 은 · 는이 받침에 맞는다 (${jo.length}번)`));
  const keys = await page.evaluate(() => ST.all().then(r => r.filter(s => s.side === 'munjigi').flatMap(s => s.events.filter(e => e.kind === 'quiz').flatMap(e => e.direct.concat(e.help, e.errors)))));
  ok(keys.length > 60 && keys.every(k => /^mw\/(sb|sc|mm)\/[a-z]+\/\d$|^mk\/(sb|sc|mm)\/[a-z]+\/\d\/\d+$/.test(k)), P('통계 열쇠의 꼴 ' + keys.slice(0, 2).join(' ')));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  console.log(`  ${kind}: 훑은 화면 ${swept.length}개 · 한자 ${hanja}자 · 가장 작은 독음 ${small.toFixed(1)}px · 가장 흐린 독음 ${dim.toFixed(1)}:1`);
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch(), want = process.argv[2];
  await Promise.all(['desktop', 'phone'].filter(k => !want || k === want).map(k => run(browser, k)));
  await browser.close();
  console.log(bad.length ? `ui 실패 ${bad.length}개 / 확인 ${n}개` : `ui ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
