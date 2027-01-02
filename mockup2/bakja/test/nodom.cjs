// 브라우저가 없는 기계에서 쓰는 화면 길 검사: node test/nodom.cjs   (test/fakedom.cjs 의 가짜 DOM 에서 묶은 index.html 을 돌린다)
// 첫 판을 끝까지 · 나머지 판 · 도감 · 멈춤 · 자판 · 가짜 컨트롤러를 돌려 실행 중 오류와 상태만 본다. 배치 · 그림 · 방향으로 닿기는 test/ui.cjs(playwright)만 본다.
const boot = require('./fakedom.cjs'), path = require('path'), file = process.argv[2] || path.resolve(__dirname, '..') + '/index.html';
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
(async () => {
  const T = boot(file, '?fast=1&lv=2'), w = T.win, q = T.q;
  ok(!T.errors.length, '스크립트가 돈다 ' + T.errors.join(' / '));
  const SH = w.SH; if (!SH) { console.log('SH 없음'); process.exit(1); }
  const ov = () => q('#ov').hidden ? '' : SH.G.ovId, click = s => { const e = q(s); if (!e) throw new Error('없음 ' + s); e.click(); };
  ok(T.qa('.stage').length === 5 && T.qa('.stage:not([disabled])').length === 1, '첫 화면: 판 다섯 · 첫 판만 열림');
  click('[data-id="1"]'); ok(ov() === 'intro', '판 소개'); click('[data-act="go"]'); ok(ov() === 'how', '처음에는 놀이법'); click('[data-act="close"]');
  ok(SH.G.mode === 'play' && !q('#scrGame').hidden, '판이 열린다');
  ok(/역치/.test(q('#ask').textContent) && /Na/.test(q('.lane[data-lane="0"] b').textContent), '물음과 단추 이름 ' + q('#ask').textContent.slice(0, 30));
  SH.adv(100000); ok(SH.G.S.phase === 'wait' && q('.lane[data-lane="0"]').classList.contains('guide'), '연습: 기다리고 바른 단추에 화살표'); ok(T.qa('#gLab .zap').length === 1 && q('#gFut').getAttribute('points').length > 20, '⚡ 자극 · 따라 갈 노란 점선');
  click('.lane[data-lane="2"]'); ok(q('#said p').className === 'bad' && SH.G.S.tries === 0, '연습에서 틀리면 이유 · 시도로 안 셈: ' + q('#said').textContent.slice(0, 40));
  T.key('1'); ok(SH.G.S.i === 1, '자판 1 로 Na⁺ 통로');
  SH.adv(100000); T.key('ArrowUp'); ok(SH.G.S.i === 2, '자판 ↑ 로 K⁺ 통로');
  SH.toNote(); click('.lane[data-lane="1"]'); ok(SH.G.S.phase === 'fail' && /역치에서는/.test(q('#said').textContent), '틀린 단추: 이유 한 줄 ' + q('#said').textContent.slice(0, 50));
  SH.adv(2000); ok(SH.G.S.phase === 'play', '되감기');
  SH.toNote(); click('.lane[data-lane="0"]'); ok(SH.G.S.i === 3, '다시 맞힌다');
  SH.toNote(); SH.adv(800); ok(SH.G.S.phase === 'fail' && /놓쳤/.test(q('#said').textContent), '놓침');
  SH.adv(1000); SH.toNote(); click('.lane[data-lane="1"]'); ok(SH.G.S.i === 4, '놓친 뒤 다시');
  { const pts = q('#gTrace').getAttribute('points').trim().split(' ').map(p => p.split(',').map(Number)), W = SH.ART.S.W, H = SH.ART.S.GH;
    ok(pts.length > 20 && pts.every(([x, y]) => x >= -1 && x <= W + 1 && y >= 0 && y <= H), `그래프 점 ${pts.length}개가 상자 안 (${W}×${H})`);
    const last = pts[pts.length - 1]; ok(Math.abs(last[0] - Math.round(W * .34)) < 1, '선 끝이 지금 줄에 있다');
    ok(T.qa('#gNotes .note').length >= 2 && T.qa('#gNotes .note.done').length >= 1, '지난 표 ✓ · 다가오는 표가 보인다'); ok(T.qa('#gLab .lab').length >= 1, '탈분극 같은 이름표'); }
  // 멈춤 · 도감
  T.key('Escape'); ok(ov() === 'pause', 'Esc 로 멈춤'); click('[data-act="close"]'); ok(ov() === '' && SH.G.mode === 'play', '이어 하기');
  click('[data-act="book"]'); ok(ov() === 'book' && T.qa('.v-book .card').length === 6 && T.qa('.v-book .card.lock').length === 6, '도감: 카드 여섯(아직 잠김)'); click('[data-act="close"]');
  let g = 0; while (SH.G.mode === 'play' && g++ < 60) { const c = SH.CORE.cur(SH.G.S); SH.toNote(); if (c && SH.CORE.cur(SH.G.S)) click(`.lane[data-lane="${SH.CORE.cur(SH.G.S).ok}"]`); }
  ok(SH.G.mode === 'end' && ov() === 'end', '첫 판을 끝까지');
  ok(T.qa('.v-end .card').length === 1 && /Na/.test(q('.v-end .cut').textContent) && T.qa('.v-end .card tr').length === 5 && !!q('.v-end .card svg'), '핵심직관 카드: 지름길 · 비교표 · 도해');
  ok(SH.db().clear[1] && SH.db().cards.c1, '기록: 푼 판 · 카드');
  ok(/별|★/.test(q('.v-end .stars').textContent), '별');
  click('[data-act="home"]'); ok(T.qa('.stage:not([disabled])').length === 2 && /[★☆]{3}/.test(q('[data-id="1"] .rec').textContent), '첫 화면: 둘째 판이 열리고 별이 보인다');
  // 나머지 판: 귀띔 한 번 · 가짜 컨트롤러로 누르기
  w.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; let tt = 1000;
  const press = i => { for (const on of [true, false]) { const b = w.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; tt += 20; w.PD.step(tt); } };
  press(13); // 처음 잡힘
  for (const id of [2, 3, 4, 5]) {
    SH.start(id); ok(SH.G.mode === 'play' && T.qa('.lane').length === 3, `${id}판 시작`);
    if (id === 2) { SH.toNote(); click('.lane[data-lane="1"]'); SH.adv(2000); SH.toNote(); click('.lane[data-lane="2"]'); ok(q('.lane[data-lane="0"]').classList.contains('hint'), '두 번 막히면 귀띔'); SH.adv(2000); }
    let k = 0; while (SH.G.mode === 'play' && k++ < 80) { SH.toNote(); const c = SH.CORE.cur(SH.G.S); if (c) press({ 0: 2, 1: 3, 2: 1 }[c.ok]); }
    ok(SH.G.mode === 'end', `${id}판 끝 (컨트롤러 Y · X · A)`); ok(T.qa('.v-end .card').length === (id === 5 ? 2 : 1), `${id}판 카드`);
    if (id === 2) ok(!SH.G.S.stars.help, '귀띔을 쓰면 도움 없음 별이 빠진다');
    click('[data-act="home"]');
  }
  click('[data-act="bookAll"]'); ok(T.qa('.v-book .card:not(.lock)').length === 6, '도감에 카드 여섯'); ok(/자주 틀린 것/.test(q('#ovBody').textContent), '도감: 자주 틀린 것'); click('[data-act="close"]');
  // 컨트롤러: B 로 멈춤 · + · −
  SH.start(1); press(0); ok(ov() === 'pause', 'B 로 멈춤'); press(0); ok(ov() === '', 'B 로 이어 하기'); press(8); ok(ov() === 'book', '− 로 도감'); press(0); ok(ov() === '', 'B 로 닫기'); press(9); ok(ov() === 'pause', '+ 로 멈춤');
  click('[data-act="leave"]'); ok(SH.G.mode === 'title', '판 고르기로');
  ok(!T.errors.length, '오류 ' + T.errors.join(' / '));
  console.log(bad ? `✗ ${bad} / ${n}` : `✓ ${n}가지`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('멈춤:', e.stack.split('\n').slice(0, 4).join('\n')); process.exit(1); });
