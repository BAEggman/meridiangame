// 브라우저 없이 도는 화면 검사: node test/smoke.cjs
// 묶은 index.html 의 스크립트를 가짜 DOM(test/dom.cjs)에서 그대로 돌려, 화면의 단추를 눌러 다섯 판을 차례로 푼다(1판을 풀면 2판이 열리는 것까지).
// 틀린 답 · 두 번 틀리면 열리는 귀띔 · 연습판의 화살표 · 작업 완료 · 핵심직관 카드 · 별 · 도감 · 자판 · 가짜 컨트롤러의 A B X Y + − 를 본다.
// 자리 · 크기 · 방향 단추로 옮겨 다니기는 여기서 못 본다(test/ui.cjs 가 playwright 로 본다).
const path = require('path'), { open } = require('./dom.cjs');
const file = process.env.PAGE || path.resolve(__dirname, '../index.html');
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const t = open(file, '?fast=1&lv=2'), J = js => t.run(js);
const state = () => J(`(() => { const G = JR.G, P = G.P; if (!document.querySelector('#ov').hidden) return { ov: G.ovId }; if (!P) return { mode: G.mode }; if (G.fin) return { fin: true, done: P.done }; const a = CORE.at(P); return { id: a.T.id, kind: a.T.kind, want: CORE.want(P), w: a.T.want, sid: P.sid, o: P.o, tut: !!a.O.tut }; })()`);
const sel = s => (s.kind === 'strand' ? `[data-act="strand"][data-v="${s.want}"]` : s.kind === 'codon' ? (s.w === 'start' ? `[data-act="nt"][data-v="${s.want}"]` : `[data-act="cod"][data-v="${s.want}"]`) : `#opts [data-v="${s.want}"]`);
const wrongSel = s => s.kind === 'strand' ? `[data-act="strand"][data-v="${s.want === 'top' ? 'bot' : 'top'}"]` : s.kind === 'build' ? `#opts [data-v="${['A', 'U', 'G', 'C', 'T'].find(x => x !== s.want)}"]` : s.kind === 'codon' ? (s.w === 'start' ? '[data-act="nt"][data-v="0"]' : '[data-act="cod"][data-v="1"]') : s.kind === 'segs' || s.kind === 'multi' ? null : `#opts [data-v="${s.want ? 0 : 1}"]`;
// 보이는 단추마다 이름(data-k 또는 id)이 있고 겹치지 않는가 · 글에 undefined · NaN 이 없는가
const look = where => { const r = J(`(() => { const root = !document.querySelector('#ov').hidden ? document.querySelector('#ovBody') : JR.G.mode === 'title' ? document.querySelector('#scrTitle') : document.querySelector('#scrGame'); const bs = root.querySelectorAll('button').filter(b => b.offsetParent && !b.disabled), ks = bs.map(b => b.id ? '#' + b.id : b.dataset.k); return { n: bs.length, nokey: bs.filter((b, i) => !ks[i]).map(b => b.textContent.slice(0, 12)), dup: ks.filter((k, i) => k && ks.indexOf(k) !== i), junk: /undefined|NaN|\\[object/.test(root.textContent) }; })()`);
  ok(r && r.n > 0 && !r.nokey.length && !r.dup.length && !r.junk, `${where}: 단추 ${r && r.n} · 이름 없는 단추 ${r && r.nokey} · 겹친 이름 ${r && r.dup} · 이상한 글 ${r && r.junk}`); };
const said = () => J(`(() => { const p = document.querySelector('#said p'); return p ? { cls: p.className, text: p.textContent } : { cls: '', text: '' }; })()`);

// 1) 첫 화면
ok(!t.errors.length, '스크립트가 오류 없이 열림 ' + t.errors.slice(0, 2).join(' | ').slice(0, 300));
ok(t.$$('#stages .stage').length === 5 && t.$$('#stages .stage:not(:disabled)').length === 1, '첫 화면: 판 다섯 · 1판만 열림');
look('첫 화면');
t.click('[data-k="stg1"]'); ok(state().ov === 'how', '처음에는 놀이법'); look('놀이법'); t.click('#ovBody [data-act="close"]');
ok(J('JR.G.mode') === 'play' && state().id === 's1a', '닫으면 1판이 열림');

// 2) 다섯 판을 차례로: 판마다 첫 단계에서 두 번 틀려 본다(귀띔이 저절로) · 나머지는 화면의 단추로 맞힌다
const STARS = {}, TAPS = {};
for (const sid of [1, 2, 3, 4, 5]) {
  const S = J(`CORE.stage(${sid})`), nCards = S.cards.length; let s = state(), first = true, taps = 0, guard = 0, tuts = 0, tutWant = 0;
  ok(s.sid === sid, `${sid}판이 열림`);
  while (guard++ < 120) {
    s = state();
    if (s.ov) break;
    look(`${sid}판 ${s.fin ? '완성품' : s.id}`);
    if (s.fin) { ok(t.$('#ask .done') && t.$('#ask .done').textContent.length > 4, `${sid}판: 작업 완료 한 줄`); t.click('[data-act="next"]'); taps++; continue; }
    if (s.tut) { tutWant++; if (t.$('.tut')) tuts++; } else ok(!t.$('.tut'), `${s.id}: 연습판 첫 작업 밖에서는 화살표가 없다`);
    if (first) { first = false; const w = wrongSel(s);
      if (w) { t.click(w); const a = said(); ok(a.cls === 'bad' && a.text.length > 10, `${s.id}: 틀리면 까닭 한 줄 「${a.text}」`); t.click(w); const b = said(); ok(/귀띔/.test(b.text) && J('JR.G.P.help') === 1, `${s.id}: 두 번 틀리면 귀띔이 열림`); }
      else { const w2 = s.want.length > 1 ? s.want.slice(1) : [0], pickW = () => { if (s.kind === 'segs') w2.forEach(i => t.click(`[data-act="seg"][data-v="${i}"]`)); else w2.forEach(i => t.click(`#opts [data-act="tog"][data-v="${i}"]`)); t.click('[data-act="go"]'); };
        pickW(); const a = said(); ok(a.cls === 'bad' && a.text.length > 10 && J('JR.G.sel.length') === 0, `${s.id}: 틀리면 까닭 한 줄 · 고른 것은 풀림 「${a.text}」`); pickW(); ok(/귀띔/.test(said().text) && J('JR.G.P.help') === 1, `${s.id}: 두 번 틀리면 귀띔이 열림`); }
    }
    if (s.kind === 'segs' || s.kind === 'multi') { s.want.forEach(i => { t.click(s.kind === 'segs' ? `[data-act="seg"][data-v="${i}"]` : `#opts [data-act="tog"][data-v="${i}"]`); taps++; }); ok(J('JR.G.sel.length') === s.want.length, `${s.id}: 고른 것이 표시됨`); t.click('[data-act="go"]'); taps++; }
    else { const e = t.$(sel(s)); ok(!!e, `${s.id}: 누를 것 ${sel(s)}`); if (!e) break; t.click(e); taps++; }
    const a = said(); ok(a.cls === 'good', `${s.id}: 맞으면 초록 글 「${a.text}」`);
  }
  if (sid === 1) ok(tuts === tutWant && tutWant > 3, `1판 첫 작업: 단계마다 화살표 ${tuts} / ${tutWant}`);
  TAPS[sid] = taps;
  ok(state().ov === 'card' && t.$$('.v-card .kcard').length === nCards && !t.$('.v-card .kcard.lock'), `${sid}판: 핵심직관 카드 ${t.$$('.v-card .kcard').length}장`);
  ok(t.$$('.v-card .kcard').every(k => k.querySelector('.line') && /○/.test(k.querySelector('.line').textContent) && k.querySelectorAll('tbody tr').length >= 2), `${sid}판: 카드에 지름길 한 줄과 비교표`);
  look(`${sid}판 카드`); t.key('Escape'); ok(state().ov === 'card', '카드는 Esc 로 안 닫힌다');
  t.click('[data-act="cardOk"]'); ok(state().ov === 'end', `${sid}판: 끝 창`); look(`${sid}판 끝 창`);
  STARS[sid] = t.$$('.stars i.on').length; ok(STARS[sid] === 1 && t.$$('.crit li').length === 3, `${sid}판: 두 번 틀리고 귀띔이 열렸으니 별은 시간 하나 (${STARS[sid]})`);
  ok(t.$$('.v-end .facts li').length >= 1, `${sid}판: 틀린 자리가 적힘`);
  if (sid < 5) t.click('[data-k="nextS"]'); else t.click('[data-act="home"]');
}
const db = JSON.parse(t.store['jorip.v1'] || '{}');
ok(Object.keys(db.clear || {}).length === 5 && Object.keys(db.cards || {}).length === 6 && Object.keys(db.miss || {}).length >= 5, `저장: 푼 판 ${Object.keys(db.clear || {})} · 카드 ${Object.keys(db.cards || {}).length} · 자주 틀린 것 ${Object.keys(db.miss || {}).length}`);
ok(J('JR.G.mode') === 'title' && t.$$('#stages .stage.done').length === 5 && t.$$('#stages .rec i').every(i => /★/.test(i.textContent)), '첫 화면: 다섯 판 모두 ✓ · 별');
console.log('  누를 것(판마다): ' + Object.entries(TAPS).map(([k, v]) => `${k}판 ${v}`).join(' · '));

// 3) 도감 · 코돈표
t.click('[data-k="book"]'); ok(state().ov === 'book' && t.$$('.v-book .kcard').length === 6 && !t.$('.v-book .kcard.lock') && t.$$('.v-book .facts li').length >= 1, '도감: 카드 여섯 · 자주 틀린 자리'); look('도감'); t.key('Escape'); ok(!state().ov, 'Esc 로 닫힘');
t.click('[data-k="codes"]'); { const cells = t.$$('.v-codes td span'); ok(state().ov === 'codes' && cells.length === 64 && cells.filter(c => c.classList.contains('stop')).length === 3, `코돈표: 64칸 · 종결 셋 (${cells.length})`);
  const want = J('DATA.CODE'), aa = J('DATA.AA'); ok(cells.every(c => { const cd = c.querySelector('b').textContent, k = want[cd]; return c.textContent === cd + (k === '*' ? '종결' : aa[k][0]); }), '코돈표의 칸마다 표준 부호와 같은 글'); }
t.click('#ovBody [data-act="close"]');

// 4) 자판: 숫자로 보기 · Esc 로 고른 것 거두기 · H 귀띔 · K 코돈표 · Esc 로 그만
t.click('[data-k="stg2"]'); ok(state().id === 's2a', '2판 다시');
t.key('2', { }); t.key('4'); ok(J('JR.G.sel.join()') === '1,3', '숫자 2 · 4 로 조각을 고른다'); t.key('Escape'); ok(J('JR.G.sel.length') === 0, 'Esc 로 고른 것을 거둔다');
t.key('2'); t.key('4'); t.click('[data-act="go"]'); ok(state().fin, '자르기 → 작업 완료'); t.click('[data-act="next"]');
t.key('2'); ok(state().id === 's2c' && said().cls === 'good', '숫자 2 로 둘째 보기(240 nt)');
t.key('h'); ok(/귀띔/.test(said().text) && J('JR.G.P.help') === 1, 'H 로 귀띔(도움으로 센다)'); t.key('h'); ok(J('JR.G.P.help') === 1, '같은 단계의 귀띔은 한 번만 센다');
t.key('k'); ok(state().ov === 'codes', 'K 로 코돈표'); t.key('Escape'); ok(!state().ov, 'Esc 로 닫힘');
t.click('[data-k="hbook"]'); ok(state().ov === 'book' && J('JR.G.P.help') === 2, '판 도중의 도감은 도움으로 센다'); t.key('Escape');
t.key('Escape'); ok(J('JR.G.mode') === 'title' || state().ov === 'quit', 'Esc 로 그만(또는 묻기)'); if (state().ov === 'quit') t.click('[data-act="quitOk"]');
// 1판 염기: 글쇠 a u g c t
t.click('[data-k="stg1"]'); t.click('[data-act="strand"][data-v="bot"]'); t.key('a'); ok(state().id === 's1b' && J('JR.G.P.sub.i') === 1, '글쇠 a 로 염기 A'); t.key('t'); ok(said().cls === 'bad' && /T 가 없/.test(said().text), '글쇠 t: RNA 에는 T 가 없다');
t.key('Escape'); if (state().ov === 'quit') t.click('[data-act="quitOk"]');

// 5) 가짜 컨트롤러: A 누르기 · B 닫기 · X 코돈표 · Y 귀띔 · + 도감 · − 놀이법
const BTN = { A: 1, B: 0, X: 3, Y: 2, minus: 8, plus: 9 };
J(`window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; window.__t = 1000; PD.step(window.__t);`);
const press = k => J(`(() => { const b = window.__pads[0].buttons[${BTN[k]}]; for (const on of [true, false]) { b.pressed = on; b.value = on ? 1 : 0; window.__t += 30; PD.step(window.__t); } })()`);
ok(J('PD.on') && t.doc.body.classList.contains('padon'), '컨트롤러가 잡힘'); look('첫 화면(컨트롤러)');
ok(J(`document.querySelector('.padc') && document.querySelector('.padc').dataset.k`) === 'stg1', '첫 화면에서 다음 판(1판)에 선다: ' + J(`document.querySelector('.padc') && document.querySelector('.padc').dataset.k`));
press('minus'); ok(state().ov === 'how', '− 로 놀이법'); press('B'); ok(!state().ov, 'B 로 닫힘');
press('A'); ok(J('JR.G.mode') === 'play', 'A 로 판을 연다');
ok(J(`document.querySelector('.padc') && document.querySelector('.padc').dataset.k`) === 'st-top' || /^st-|^op|^b/.test(J(`document.querySelector('.padc') && document.querySelector('.padc').dataset.k`) || ''), '판에서 누를 것에 선다: ' + J(`document.querySelector('.padc') && document.querySelector('.padc').dataset.k`));
press('A'); ok(J('JR.G.P.log.length') === 1, 'A 로 답을 낸다');
press('Y'); ok(/귀띔/.test(said().text), 'Y 로 귀띔'); press('X'); ok(state().ov === 'codes', 'X 로 코돈표'); press('B'); ok(!state().ov, 'B 로 닫힘'); press('plus'); ok(state().ov === 'book', '+ 로 도감'); press('B'); ok(!state().ov, 'B 로 닫힘');
J(`JR.G.sel = [1]`); ok(J('PD.cfg.back()') !== null, '고른 것이 있으면 B 가 거둔다'); J(`JR.G.sel = []`); ok(J('PD.cfg.back()') === null, '거둘 것이 없으면 B 는 첫 화면이 읽는다');
J(`JR.test.finish()`); ok(state().ov === 'card' && J('PD.cfg.back() === PD.wait'), '카드 창에서는 B 가 아무것도 안 한다');
ok(!t.errors.length, '오류 ' + t.errors.slice(0, 3).join(' | ').slice(0, 400));
t.close();
console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
