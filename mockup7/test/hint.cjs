// 힌트: node test/hint.cjs      장치마다 · 단마다 끝까지 대신 풀고, 하던 폭탄을 그대로 돌려놓는가. 적은 말의 한자마다 독음이 있는가
const T = require('./page.cjs'); let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
(async () => {
  const b = await T.launch(), p = await T.open(b, { q: 'seed=3', db: { v: 1, done: 6, met: { thread: 1, pin: 1, lever: 1, dial: 1 } } }); let words = 0;
  for (const lv of [1, 2, 3, 4]) for (let i = 0; i < 4; i++) for (const seed of [11, 12, 13]) {
    const r = await p.evaluate(async ([o, i, seed]) => {
      K.start(Object.assign({ seed }, o)); K.focus(i); const B = K.G.B; for (let k = 0; k < (seed - 11) * 2 && !B.mods[i].done; k++) { const x = K.CORE.next(B, i); if (k % 2 && x.a.t === 'press') break; K.act(i, x.a); } if (B.mods[i].done) K.focus((i + 1) % 4); const was = JSON.stringify(K.G.B), db = JSON.stringify(K.db()), foc = K.G.foc; let raw = '';
      K.hint(); const say = document.querySelector('.sh-say'); let seen = '', t = 0; const look = () => { if (say.innerHTML !== seen) { seen = say.innerHTML; const c = say.cloneNode(true); c.querySelectorAll('.c').forEach(e => { if (!e.querySelector('i') || !e.querySelector('i').textContent.trim()) raw += e.textContent; e.remove(); }); const left = c.textContent.match(/[\u3400-\u9fff\uf900-\ufaff]/g); if (left) raw += left.join(''); } }, mo = new MutationObserver(look); mo.observe(say, { childList: true, subtree: true }); while (SH.on && t++ < 4000) await new Promise(r => setTimeout(r)); mo.disconnect();
      return { on: SH.on, same: JSON.stringify(K.G.B) === was, db: JSON.stringify(K.db()) === db, foc: K.G.foc === foc, demo: K.G.demo, raw, log: SH.log, end: /이 장치가 풀렸습니다|모두 풀렸습니다/.test(SH.log.slice(-2).join(' ')), miss: K.G.B.miss };
    }, [T.FOUR(lv), i, seed]); const nm = `${lv}단 ${['실', '침', '스위치', '다이얼'][i]} ${seed}`; words += r.log.length;
    ok(!r.on && r.end, nm + ': 끝까지 풀어 보인다 ' + r.log.slice(-2).join(' / ')); ok(r.same && r.foc && !r.demo, nm + ': 하던 폭탄 그대로'); ok(r.db, nm + ': 기록을 안 건드린다'); ok(!r.raw, nm + ': 독음 없는 한자 ' + r.raw); ok(!r.log.some(t => /undefined|NaN|null|\[object/.test(t)), nm + ': 말이 멀쩡하다'); if (seed === 11 && process.env.LOG) console.log(nm + '\n    ' + r.log.join('\n    '));
  }
  // 하다가 그만두기
  const r = await p.evaluate(async o => { K.start(Object.assign({ seed: 5 }, o)); K.focus(2); const was = JSON.stringify(K.G.B); SH.held = false; K.hint(); await new Promise(r => setTimeout(r, 2)); SH.stop(); for (let t = 0; SH.on && t < 500; t++) await new Promise(r => setTimeout(r)); return !SH.on && JSON.stringify(K.G.B) === was && !K.G.demo; }, T.FOUR(2)); ok(r, '보다가 그만두어도 그대로');
  await b.close(); T.errs.forEach(e => ok(false, '오류 ' + e)); console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지 모두 맞음 (적은 말 ${words}줄)`); process.exit(bad.length ? 1 : 0);
})();
