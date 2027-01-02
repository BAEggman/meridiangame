// 화면 검사가 함께 쓰는 것: 열기 · 빨리 감기 · 가짜 컨트롤러 · 답을 아는 가상 놀이꾼
const { chromium } = require('playwright'), path = require('path'), FILE = 'file://' + path.resolve(__dirname, '../index.html');
exports.errs = []; exports.launch = () => chromium.launch();
const fake = id => { window.__down = []; window.__t = 1000; navigator.getGamepads = () => [{ index: 0, id, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: __down.includes(i), value: +__down.includes(i) })), vibrationActuator: null }]; };
exports.open = async (b, o = {}) => {
  const ctx = await b.newContext(Object.assign({ viewport: { width: 1280, height: 760 } }, o.ctx)), p = await ctx.newPage(); if (o.pad) await p.addInitScript(fake, '가짜 컨트롤러 (STANDARD GAMEPAD)'); if (o.db) await p.addInitScript(d => { if (!localStorage.getItem('sagikkun.v1')) localStorage.setItem('sagikkun.v1', JSON.stringify(d)); }, o.db);
  p.on('pageerror', e => exports.errs.push(String(e.stack || e).slice(0, 400))); p.go = async q => { await p.goto(FILE + '?fast=1&stop=1&rough=1&' + (q || ''), { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.MK_APP && MK_APP.ready, null, { timeout: 60000 }); }; await p.go(o.q);
  p.k = k => p.click(`[data-k="${k}"]`, { timeout: 4000 }); p.skip = s => p.evaluate(s => K.skip(s), s);
  p.st = () => p.evaluate(() => { const { G } = K, S = G.S; return { at: G.at, ov: document.getElementById('ov').hidden ? '' : G.ovId, tut: G.tut, sel: G.sel, grow: G.grow, tab: G.tab, pick: G.pick && G.pick.id, pause: G.pause, speed: G.speed, todo: document.getElementById('todo').textContent, S: S && { t: S.t, started: S.started, over: S.over, count: S.count(), dna: S.dna, gi: S.gi, cure: S.cure, syms: S.syms(), needle: S.needle && { p: S.needle.p, m: S.needle.m }, stat: S.stat, hour: S.hour } }; });
  p.press_ = b => p.evaluate(async b => { __down = [b]; PD.step(__t += 20); __down = []; PD.step(__t += 20); await new Promise(r => setTimeout(r)); }, b); p.at_ = () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k || e.id : ''; });
  p.box = async sel => { const r = await (await p.$(sel)).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  p.drag = async (a, z) => { await p.mouse.move(...await p.box(a)); await p.mouse.down(); const e = await p.box(z); await p.mouse.move(e[0] - 24, e[1] - 9, { steps: 4 }); await p.mouse.move(...e); await p.mouse.up(); };
  // 지금 가장 좋은 수(core.js 의 advise)
  p.advise = () => p.evaluate(() => { const a = K.G.S.advise(); return { do: a.do, m: a.m, a: a.a, b: a.b, id: a.id, s: a.s, tab: a.id && DATA.GROW[a.id] ? DATA.GROW[a.id].tab : 1 }; });
  return p;
};
// 지금 짚은 단추(컨트롤러 .padc · 자판 초점)에서 그 단추로 가려면 어느 쪽부터 눌러 볼까: 1 왼 2 오 3 위 4 아래
exports.way = k => { const t = document.querySelector(`[data-k="${k}"]`), e = document.querySelector('.padon .padc') || document.activeElement; if (!t) return null; if (!e || !e.dataset || !e.dataset.k) return [4, 3, 1, 2]; const a = e.getBoundingClientRect(), b = t.getBoundingClientRect(), dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2; return [[1, -dx], [2, dx], [3, -dy], [4, dy]].sort((x, y) => y[1] - x[1]).map(x => x[0]); };
