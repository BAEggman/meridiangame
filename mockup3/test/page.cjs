// 화면 검사가 함께 쓰는 것: 열기 · 빨리 감기 · 가짜 컨트롤러 · 표를 아는 가상 놀이꾼
const { chromium } = require('playwright'), path = require('path'), FILE = 'file://' + path.resolve(__dirname, '../index.html');
exports.errs = []; exports.launch = () => chromium.launch();
const fake = id => { window.__down = []; window.__t = 1000; navigator.getGamepads = () => [{ index: 0, id, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: __down.includes(i), value: +__down.includes(i) })), vibrationActuator: null }]; };
exports.open = async (b, o = {}) => {
  const ctx = await b.newContext(Object.assign({ viewport: { width: 1280, height: 760 } }, o.ctx)), p = await ctx.newPage(); if (o.pad) await p.addInitScript(fake, '가짜 컨트롤러 (STANDARD GAMEPAD)'); if (o.db) await p.addInitScript(d => { if (!localStorage.getItem('janggi.v1')) localStorage.setItem('janggi.v1', JSON.stringify(d)); }, o.db);
  p.on('pageerror', e => exports.errs.push(String(e.stack || e).slice(0, 400))); p.go = async q => { await p.goto(FILE + '?fast=1&stop=1&' + (q || ''), { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.K && K.G.W, null, { timeout: 60000 }); }; await p.go(o.q);
  p.k = k => p.click(`[data-k="${k}"]`, { timeout: 4000 }); p.st = () => p.evaluate(() => { const { G } = K, S = G.S; return { at: G.at, ov: document.getElementById('ov').hidden ? '' : G.ovId, tut: G.tut, sel: G.sel, todo: document.getElementById('todo').textContent, S: S && { round: S.round, gold: S.gold, hp: S.hp, size: S.size, price: S.price, over: S.over, won: S.won, fights: S.fights, shop: S.shop.map(x => x && !x.sold ? x.id : ''), units: S.units.map(u => ({ uid: u.uid, id: u.id, star: u.star, at: u.at, slot: u.slot, c: u.c, r: u.r })), links: S.links().length, foes: S.foes().map(f => [f.c, f.r]) } }; });
  p.war = async () => { for (let i = 0; i < 40; i++) { const a = await p.evaluate(() => { if (K.G.at === 'fight') K.skip(3); return K.G.at; }); if (a !== 'fight') return; await p.waitForTimeout(4); } };      // 싸움을 끝까지 빨리 감는다
  p.press_ = b => p.evaluate(async b => { __down = [b]; PD.step(__t += 20); __down = []; PD.step(__t += 20); await new Promise(r => setTimeout(r)); }, b); p.at_ = () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k || e.id : ''; });
  return p;
};
// 다음에 할 일 하나: { buy: i } · { put: uid, to: {c, r} } · { widen } · { roll } · { fight }
const { DATA, CORE } = require('./load.cjs')(), { UNITS } = DATA;
exports.next = (S, memo) => {
  const B = S.units.filter(u => u.at === 'g'), bench = S.units.filter(u => u.at === 'b'), room = S.size - B.length, on = new Set(S.units.map(u => u.id)), free = []; for (let r = 5; r > 2; r--) for (let c = 1; c < 6; c++) if (!B.some(u => u.c === c && u.r === r)) free.push({ c, r });
  if (room > 0 && bench.length) { const u = bench[0], val = p => (UNITS[u.id].hand ? p.r === 5 : p.r === 4) * 2 + B.filter(v => CORE.dist(v, p) === 1 && (UNITS[v.id].next === u.id || UNITS[u.id].next === v.id)).length * 3, to = free.sort((a, b) => val(b) - val(a))[0]; return { put: u, to }; }
  const want = S.shop.map((id, i) => ({ id, i })).filter(x => x.id && UNITS[x.id].cost <= S.gold && (bench.length < 5 || S.units.filter(u => u.id === x.id && u.star === 1).length > 1)); const good = want.find(x => on.has(x.id)) || want.find(x => S.units.some(u => UNITS[u.id].next === x.id || UNITS[x.id].next === u.id)) || (room > 0 ? want[0] : null); if (good) return { buy: good.i };
  if (S.size < 8 && S.gold >= S.price) return { widen: true }; if (S.gold > 12 && !memo.rolled) { memo.rolled = S.round + 1; return { roll: true }; } memo.rolled = 0; return { fight: true };
};
