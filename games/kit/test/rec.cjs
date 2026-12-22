// 게임마다의 화면 검사가 함께 쓰는 확인: 방금 한 판이 플레이 통계(kit/stats.js)에 제대로 남았는가.
//   await records(page, 'danro', ok, { done: true, hint: '도감' })      REC_SHOW=1 을 주면 남은 기록을 몇 줄 보여 준다
const DONE = ['clear', 'loss', 'draw'];
module.exports = async function records(page, side, ok, want = {}) {
  const got = await page.evaluate(() => typeof ST === 'undefined' ? null : ST.ready.then(() => ST.on() ? ST.all().then(rows => ({ rows, i: ST.GAMES })) : null));
  ok(!!got, `통계: ${side} 저장 자리가 열림`);
  const rows = got ? got.rows.filter(s => s.side === side) : [], quiz = rows.flatMap(s => s.events.filter(e => e.kind === 'quiz'));
  ok(rows.length >= 1 && rows.every(s => s.i === got.i[side] && s.unit === '판' && s.extra === true && s.version === 1 && s.id && s.gate && s.start > 0), `통계: ${side} 판이 남음 (${rows.length}판)`);
  ok(quiz.length >= (want.quiz || 1), `통계: 맞힘 · 틀림이 남음 (${quiz.length}번)`);
  const keys = e => [...(e.direct || []), ...(e.help || []), ...(e.errors || []), ...(e.exposed || [])];
  const blank = rows.flatMap(s => s.events.flatMap(e => keys(e).filter(k => !(typeof s.dict[k] === 'string' && s.dict[k].trim().length > 1) || /undefined|null|NaN|\[object/.test(s.dict[k] + k))));
  ok(blank.length === 0, '통계: 기록마다 읽을 수 있는 글이 붙음 ' + blank.slice(0, 3).join(' | '));
  ok(quiz.every(e => e.hint ? e.direct.length === 0 : e.help.length === 0) && quiz.every(e => !e.errors.length || e.wrong), '통계: 도움 받은 답은 혼자 맞힌 것으로 세지 않고, 틀린 것이 있으면 틀림으로 남음');
  ok(quiz.every(e => typeof e.question === 'string' && e.question && !/undefined|NaN/.test(e.question + e.answer)), '통계: 물음마다 무엇을 물었는지 남음 ' + (quiz[0] ? quiz[0].question + ' → ' + quiz[0].answer : ''));
  ok(rows.every(s => s.play >= 0 && Number.isFinite(s.play) && s.events.every(e => Number.isFinite(e.at) && Number.isFinite(e.ms))), '통계: 시간이 숫자로 남음');
  if (want.done) ok(rows.some(s => DONE.includes(s.outcome) && s.finish >= s.start), '통계: 끝난 판에 결과가 남음 ' + rows.map(s => s.outcome || '진행 중').join(','));
  if (want.right) ok(quiz.some(e => e.direct.length), '통계: 혼자 맞힌 답이 있음');
  if (want.wrong) ok(quiz.some(e => e.wrong && (want.wrong === true || want.wrong.test(e.question))), '통계: 틀린 답이 틀림으로 남음');
  if (want.hint) ok(rows.some(s => s.events.some(e => e.kind === 'hint' && e.source === want.hint)), `통계: 「${want.hint}」을 본 것이 남음`);
  if (want.shown) ok(rows.some(s => s.events.some(e => (e.exposed || []).length)), '통계: 답을 본 것이 남음');
  if (process.env.REC_SHOW) for (const r of rows.slice(-2)) console.log(`  [${side}] ${r.mode} · ${r.name} · ${r.outcome || '진행 중'} · ${Math.round(r.play)}ms\n` + r.events.slice(0, 7).map(e => `    ${e.kind} ${e.hint ? '도움 ' : ''}${e.wrong ? '틀림 ' : ''}${e.question || e.source || ''}${e.answer ? ' → ' + e.answer : ''} | ${keys(e).map(k => k + ' = ' + r.dict[k]).join(' ; ')}`).join('\n'));
  return rows;
};
