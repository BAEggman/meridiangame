// 화면 검사(브라우저): 가상 손님이 단추만 눌러 판을 끝까지 친다.   node test/ui.cjs [판 수(단마다)] [단]
//  손님은 아는 만큼만 맞게 짚는다. 판마다 패의 수가 그대로인지 · 화면의 패와 셈의 패가 같은지 · 끝 창이 뜨는지 · 엽전 셈이 맞는지 본다.
const { chromium } = require('playwright'), path = require('path');
const N = +process.argv[2] || 6, only = +process.argv[3] || 0, FILE = 'file://' + path.resolve(__dirname, '../index.html');
let n = 0;
const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };

// 페이지 안에서 도는 손님
const guest = async ([lv, N]) => {
  const { G, db, MG, K } = MATGO, out = { bad: [], win: 0, lose: 0, draw: 0, ev: {}, acts: 0, tall: 0 }, no = m => out.bad.push(m);
  const tick = () => new Promise(r => setTimeout(r)), one = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  const rng = MG.rng(77 + lv), old = MG.settle;
  MG.settle = (...a) => { const r = old(...a); r.ev.forEach(e => { out.ev[e] = (out.ev[e] || 0) + 1; }); return r; };
  const show = s => all(s).map(e => e.dataset.c).sort().join(), want = a => a.slice().sort().join();
  const same = () => {
    const S = G.S, cs = [].concat(...S.hands, S.floor, S.stock, ...S.piles);
    if (new Set(cs).size !== S.ids.length * 4 || cs.length !== S.ids.length * 4) no('패의 수 ' + cs.length);
    if (show('#aFloor .hc,#aFlip .hc') !== want(S.floor)) no('바닥이 다르다');
    if (show('#aHand .hc') !== want(S.hands[0])) no('손패가 다르다');
    for (const p of [0, 1]) if (show((p ? '#aOpp' : '#aMe') + ' .mn2') !== want(S.piles[p])) no('먹은 패가 다르다');
  };
  const turn = (S, know) => {
    if (G.shk) {
      const t = MG.triples(S, 0)[0];
      if (G.shk.length < 3) { const c = (t ? t.cards : S.hands[0]).find(c => !G.shk.includes(c)); one(`#aHand [data-c="${c}"]`).click(); return; }
      if (t && t.four && t.cards.every(c => G.shk.includes(c))) one(`#aFloor [data-c="${t.four}"]`).click(); else one('#aShake').click();
      return;
    }
    if (G.phase === 'hand' && !G.sel) {
      const t = MG.triples(S, 0)[0];
      if ((t && rng() < .7) || (rng() < .03 && S.hands[0].length > 3)) { one('#aShake').click(); if (t && S.R.tell === 2 && G.shk.length !== 3) no('입문에서 석 장을 못 골라 줌'); return; }
      if (S.free[0] && rng() < .6) { one('#aPass').click(); return; }
      const h = all('#aHand .hc'); h[Math.floor(rng() * h.length)].click(); if (!G.sel) no('손패가 안 골라짐');
      return;
    }
    const c = G.phase === 'flip' ? G.fl : G.sel, m = MG.mates(S, c);
    if (rng() < know) { if (m.length) one(`#aFloor [data-c="${m[0]}"]`).click(); else one('#aPut').click(); return; }
    if (S.R.peek && one('#aPeek') && !one('#aPeek').disabled && rng() < .5) one('#aPeek').click();
    const f = all('#aFloor .hc'); if (f.length && rng() < .7) f[Math.floor(rng() * f.length)].click(); else one('#aPut').click();
  };
  for (let k = 0; k < N; k++) {
    db.lvMode = lv; window.__seed = lv * 1000 + k;
    const coin = db.coin, left = db.left.slice();
    if (!G.S) one('#btnStart').click(); else MATGO.start(k % 5 && db.beat[k % 5 - 1] ? k % 5 : db.foe);
    const S = G.S, know = [1, .8, .5][k % 3]; let guard = 0;
    if (S.tier !== lv) no('단이 다르다');
    while (G.ovId !== 'end' && guard++ < 900) {
      await tick();
      if (G.ovId === 'gostop') { one(rng() < .5 ? '[data-act=stop]' : '[data-act=go]').click(); out.acts++; continue; }
      if (G.busy || S.over) continue;
      same(); out.acts++; out.tall = Math.max(out.tall, one('#aHand').scrollWidth - one('#aHand').clientWidth); turn(S, know);
    }
    if (G.ovId !== 'end') { no(`판이 안 끝남 ${lv}/${k} ${G.phase} 손패 ${S.hands[0].length}`); break; }
    await tick(); out[S.win === 0 ? 'win' : S.win === 1 ? 'lose' : 'draw']++;
    const f = S.win >= 0 ? MG.final(S, S.win) : null, pay = MG.pay(S.win, f ? f.total : 0, S.foe, coin, left[S.foe]);
    if (db.coin !== pay.mine) no('엽전 셈');
    if (pay.bust ? db.left[S.foe] !== MG.FOES[S.foe].purse || !db.beat[S.foe] : db.left[S.foe] !== pay.left) no('주머니 셈');
    if (S.win < 0 && db.stake < 2) no('나가리 뒤 ×2');
    if (JSON.parse(localStorage.getItem('matgo.v1')).coin !== db.coin) no('저장');
    if (document.documentElement.scrollWidth > innerWidth) no('옆으로 넘침');
  }
  const rows = await ST.all();
  out.rows = rows.length; out.asks = rows.reduce((a, r) => a + r.events.filter(e => e.kind === 'quiz').length, 0); out.coin = db.coin; out.know = Object.keys(K.led.k).length; out.lv = db.lv;
  return out;
};

(async () => {
  const browser = await chromium.launch(), errs = [], total = {};
  const run = async lv => {
    const page = await (await browser.newContext({ viewport: { width: 1180, height: 760 } })).newPage();
    page.on('pageerror', e => errs.push(`[${lv}] ` + (e.stack || e)));
    page.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errs.push(m.text()));
    await page.goto(FILE + '?fast=1');
    const r = await page.evaluate(guest, [lv, N]);
    ok(!r.bad.length, `${lv}단: ` + Array.from(new Set(r.bad)).slice(0, 6).join(' / '));
    ok(r.win + r.lose + r.draw === N, `${lv}단: 판 수`);
    ok(r.rows === N && r.asks > N * 3, `${lv}단: 통계 줄 ${r.rows} · 물음 ${r.asks}`);
    ok(r.tall < 3, `${lv}단: 손패가 옆으로 넘친다 ${r.tall}`);
    for (const e in r.ev) total[e] = (total[e] || 0) + r.ev[e];
    console.log(`${lv}단 이김 ${r.win} 짐 ${r.lose} 나가리 ${r.draw} · 누름 ${r.acts} · 물음 ${r.asks} · 엽전 ${r.coin} · 본 학설 ${r.know}`);
    await page.context().close();
  };
  await Promise.all([1, 2, 3, 4].filter(l => !only || l === only).map(run));
  console.log(JSON.stringify(total));
  if (N >= 20 && !only) ok(['ppuk', 'ttadak', 'jjok', 'sweep', 'ppukeat', 'bomb'].every(e => total[e]), '안 나온 사건이 있다');
  ok(!errs.length, '오류: ' + Array.from(new Set(errs)).slice(0, 5).join('\n'));
  await browser.close();
  console.log(`${n}가지 가운데 ${n - bad.length} 통과`);
  process.exit(bad.length ? 1 : 0);
})();
