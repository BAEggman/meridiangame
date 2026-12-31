// 화면 검사가 함께 쓰는 것: 열기 · 빨리 감기 · 가짜 컨트롤러 · 표를 아는 가상 놀이꾼(무엇을 할지는 CORE.think, 누르는 것은 화면으로)
const { chromium } = require('playwright'), path = require('path'), FILE = 'file://' + path.resolve(__dirname, '../index.html');
exports.errs = []; exports.launch = () => chromium.launch();
const fake = id => { window.__down = []; window.__t = 1000; navigator.getGamepads = () => [{ index: 0, id, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: __down.includes(i), value: +__down.includes(i) })), vibrationActuator: null }]; };
exports.open = async (b, o = {}) => {
  const ctx = await b.newContext(Object.assign({ viewport: { width: 1280, height: 760 } }, o.ctx)), p = await ctx.newPage(); if (o.pad) await p.addInitScript(fake, '가짜 컨트롤러 (STANDARD GAMEPAD)'); if (o.db) await p.addInitScript(d => { if (!localStorage.getItem('jeonggi.v1')) localStorage.setItem('jeonggi.v1', JSON.stringify(d)); }, o.db);
  p.on('pageerror', e => exports.errs.push(String(e.stack || e).slice(0, 500))); p.go = async q => { await p.goto(FILE + '?fast=1&stop=1&' + (q || ''), { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.K && K.G.W, null, { timeout: 60000 }); }; await p.go(o.q);
  p.k = k => p.click(`[data-k="${k}"]`, { timeout: 4000 }); p.skip = s => p.evaluate(s => K.skip(s), s);
  p.st = () => p.evaluate(() => { const { G } = K, S = G.S, f = S && S.f; return { ov: document.getElementById('ov').hidden ? '' : G.ovId, tut: G.tut, crew: G.crew, aim: G.aim, pause: G.pause, demo: G.demo, title: !document.getElementById('scrTitle').hidden, todo: document.getElementById('todo').hidden ? '' : document.getElementById('todo').textContent, S: S && { mode: S.mode, hp: S.hp, gold: S.gold, pool: S.pool, pw: S.pw, col: S.col, fights: S.fights, lost: S.lost || 0 }, f: f && { over: f.over, hp: f.hp, cards: f.cards, crew: f.crew.map(c => ({ id: c.id, at: c.at, to: c.to, go: c.path.length })), t: f.t } }; });
  p.next = () => p.evaluate(() => { const S = K.G.S; return S && S.f && !S.f.over ? CORE.think(S) : null; });      // 다음에 할 일 하나
  p.press_ = b => p.evaluate(async b => { __down = [b]; PD.step(__t += 20); __down = []; PD.step(__t += 20); await new Promise(r => setTimeout(r)); }, b); p.at_ = () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k || e.id : ''; });
  return p;
};
// 할 일 하나를 화면의 단추 이름들로 바꾼다
exports.keys = (a, s) => a.t === 'go' ? ['k_' + a.c, 'r_' + a.to] : a.t === 'load' ? ['n_' + a.n] : a.t === 'fire' ? ['n_' + a.n, 'g_' + a.g] : a.t === 'pw' ? [(a.n > s.S.pw[a.k] ? 'p_' : 'm_') + a.k] : ['h_' + a.id];
