// 문과 문지기 규칙 · 자료 검사(브라우저 없이).   node test/core.test.cjs
const fs = require('fs'), path = require('path');
require('../src/core.js');
const MJ = globalThis.MJ, data = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data.json'), 'utf8')), D = MJ.load(data), R = MJ.RULE;
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); if (bad.length < 40) console.log('  ✗ ' + msg); } };
const HAN = /[\u3400-\u9fff\uf900-\ufaff]/, KO = /^[가-힣]$/, TOPICS = ['sb', 'sc', 'mm', 'all'];
const han = l => l.c.map(x => x[0]).join('');

ok(JSON.stringify([R.gates, R.stage, R.lives, R.pulses, R.slots, R.names, R.glyphs, R.back]) === '[9,[3,6],3,3,[2,3,4],4,4,2]', '놀이법 · 처음 화면 · README 에 적은 숫자 그대로다(바꾸면 그 글도 고친다)');

// 글꼴: Noto Serif KR 에는 한국 표준(KS X 1001)의 한자만 있다. 그 밖의 글자는 따로 받는 목록에 있어야 다른 글자와 같은 획으로 나온다
{
  const src = f => fs.readFileSync(path.resolve(__dirname, '../src/' + f), 'utf8'), tpl = src('index.tpl.html'), KS = new Set(), dec = new TextDecoder('euc-kr');
  for (let a = 0xca; a <= 0xfd; a++) for (let b = 0xa1; b <= 0xfe; b++) KS.add(dec.decode(new Uint8Array([a, b])));
  const used = new Set((JSON.stringify(data) + src('app.js') + tpl).match(new RegExp(HAN.source, 'g'))), got = decodeURIComponent((tpl.match(/&text=([^"]+)"/) || [])[1] || '');
  const rare = [...used].filter(c => !KS.has(c)); ok(KS.has('命') && used.size > 250 && rare.length > 0 && rare.every(c => got.includes(c)), '드문 한자의 글꼴을 따로 받는다: 빠진 글자 ' + rare.filter(c => !got.includes(c)).join(''));
}

// ---------- 자료 ----------
ok(D.claims.length === 26 && new Set(D.claims.map(c => c.id)).size === 26, '주장 스물여섯(겹치지 않음)');
ok(['sb', 'sc', 'mm'].map(t => D.claims.filter(c => c.t === t).length).join() === '5,10,11', '心包 5 · 三焦 10 · 命門 11');
let lines = 0, blanks = 0;
D.claims.forEach(c => {
  const topic = D.topic[c.t];
  ok(!!topic && !!D.who[c.w] && !!c.ic && !!c.tag, c.id + ': 궁 · 사람 · 그림 · 물건 이름이 있다');
  ok(topic.camps ? topic.camps.some(k => k.id === c.camp) : !c.camp, c.id + ': 三焦만 無形 · 有形 편이 있다');
  ok(!HAN.test(c.tag), c.id + ': 물건 이름에 한자가 없다(독음 없이 보일 자리라서)');
  c.lines.forEach((l, i) => {
    lines++; const at = c.id + ' ' + (i + 1) + '째 줄';
    ok(l.c.every(x => x.length === 2 ? HAN.test(x[0]) && Array.from(x[0]).length === 1 && KO.test(x[1]) : /^[,…]$/.test(x[0])), at + ': 한자마다 독음 한 글자, 나머지는 부호');
    ok(l.c.some(x => x.length === 2), at + ': 원문이 비지 않았다');
    ok(l.mean.length > 5 && !HAN.test(l.mean) && l.say.every(s => !HAN.test(s[0])), at + ': 뜻과 외우는 문장에는 한자가 안 섞인다');
    ok(Array.from(l.book.replace(/ /g, '')).length === Array.from(l.bko.replace(/ /g, '')).length, at + ': 책 이름과 읽기의 글자 수가 같다');
    // 외우는 문장의 낱말과 원문의 글자가 이어진다
    const ks = l.say.filter(s => s.length > 1).map(s => s[1]);
    ok(ks.length === l.link.length && ks.every((k, j) => k === j) && l.link.length <= 3 && l.link.every(a => a.length && a.every(p => l.c[p] && l.c[p].length === 2)), at + ': 낱말마다 이어진 글자가 있다');
    ok(new Set(l.link.flat()).size === l.link.flat().length, at + ': 한 글자가 두 낱말에 걸리지 않는다');
    // 암호로 가리는 글자
    ok(l.slots.length >= 2 && new Set(l.slots.map(s => s.at)).size === l.slots.length, at + ': 가릴 글자가 둘 넘게 있고 겹치지 않는다');
    l.slots.forEach(s => {
      blanks++; const right = l.c[s.at][0], no = Array.from(s.no);
      ok(no.length >= 3 && new Set(no).size === no.length && no.indexOf(right) < 0, `${at} ${right}: 틀린 글자가 셋 넘게 있고 답이 안 섞인다`);
      ok(no.every(x => KO.test(D.read[x] || '')), `${at} ${right}: 틀린 글자에도 독음이 있다`);
      ok(HAN.test(right), `${at} ${right}: 부호가 아니라 글자를 가린다`);
    });
  });
});
ok(lines === 38 && blanks === 118, `원문 ${lines}줄 · 가릴 글자 ${blanks}자`);
D.claims.filter(c => c.t === 'sc' || c.t === 'sb' || c.t === 'mm').forEach(c => ok(c.lines[0].slots.length >= (c.w === 'yuk' ? 2 : 3), c.id + ': 첫 줄에 가릴 글자가 넉넉하다'));
ok(D.claims.filter(c => c.lines[0].say.length).length === 23, '첫 줄에 외우는 문장이 달린 주장 스물셋(써 둔 문장이 없는 셋은 비워 둔다)');
ok(D.claims.filter(c => !c.lines[0].say.length).map(c => c.id).join() === 'sc-hwal,sc-yi,sc-jang', '문장이 없는 셋: ' + D.claims.filter(c => !c.lines[0].say.length).map(c => c.id).join());
data.near.forEach(([a, b]) => ok(D.by[a] && D.by[b] && a !== b && D.by[a].t === D.by[b].t, `닮은 말 ${a} · ${b} 는 같은 궁의 두 주장`));
// 몇 글자는 뜻으로 다시 본다: 편과 원문의 끝이 맞는다
D.claims.filter(c => c.t === 'sc' && c.camp === 'no').forEach(c => ok(/無形/.test(han(c.lines[0])), c.id + ': 無形 쪽 원문에는 無形이 들어 있다'));
D.claims.filter(c => c.t === 'sc' && c.camp === 'yes').forEach(c => ok(!/無形/.test(han(c.lines[0])), c.id + ': 有形 쪽 원문에는 無形이 없다'));

// ---------- 판 하나하나 ----------
const cover = {}, sides = { l: 0, r: 0 };
let gates = 0;
for (const topic of TOPICS) for (let seed = 1; seed <= 400; seed++) {
  const deep = seed % 2 === 0, fade = ['slow', 'keep', 'bare'][seed % 3], S = MJ.run(topic, seed, {}, { deep, fade }), rnd = MJ.rng(seed + 9000), P = m => `[${topic} ${seed} · ${S.gate}째 문] ${m}`;
  const camps = [], ts = []; let lamps = 0, guard = 0;
  while (S.phase !== 'king' && guard++ < 40) {
    ok(S.phase === 'idle', P('문 앞에 설 차례다')); ok(MJ.pick(S, 'l') === null && MJ.name(S, 'jo') === null && MJ.key(S, 0) === null && MJ.go(S) === null, P('차례가 아닌 일은 먹지 않는다'));
    const c = MJ.next(S); gates++;
    ok(c.g === S.gate && c.st === MJ.stage(c.g) && S.phase === 'face', P('문이 섰다')); ok(MJ.next(S) === null, P('문을 지나기 전에는 다음 문이 안 나온다'));
    ok(new Set([c.t.w, c.y.w, c.z.w]).size === 3, P('진짜 · 이름을 빼앗긴 사람 · 가짜의 스승은 모두 다르다'));
    ok(c.t.t === c.topic && c.y.t === c.topic && c.z.t === c.topic && (topic === 'all' || c.topic === topic), P('셋 다 그 문의 학설이다'));
    if (c.topic === 'sc') { ok(c.camp && c.t.camp === c.camp && c.y.camp === c.camp, P('三焦: 두 이름은 문패의 편이다')); if (c.st === 0) ok(c.z.camp !== c.camp, P('三焦 바깥 문: 가짜의 말은 다른 편의 것이다')); camps.push(c.camp); } else ok(!c.camp, P('다른 궁에는 편이 없다'));
    if (c.st === 0) ok(!MJ.near(c.y, c.z), P('바깥 문에서는 닮은 말로 속이지 않는다'));
    ok(c.names.length === R.names && new Set(c.names).size === R.names && c.names.indexOf(c.z.w) >= 0 && c.names.indexOf(c.t.w) < 0 && c.names.indexOf(c.y.w) < 0, P('이름 넷에 답이 있고 앞의 두 이름은 없다'));
    if (c.st === 0) ok(c.names.every(w => w === c.z.w || !D.claims.some(k => k.t === c.topic && k.w === w && MJ.near(k, c.z))), P('바깥 문의 이름 넷에는 닮은 말을 한 사람이 없다'));
    ok(['t', 'y', 'z'].every(r => MJ.line(c, r) && (deep || c.li[r] === 0)), P('처음에는 첫째 원문만 나온다'));
    const Y = MJ.line(c, 'y');
    ok(c.slots.length === Math.min(R.slots[c.st], Y.slots.length) && c.slots.every((s, i) => !i || s.at > c.slots[i - 1].at), P('빈 글자 수가 단계에 맞고 읽는 차례다'));
    c.slots.forEach(s => ok(s.picks.length === R.glyphs && new Set(s.picks).size === R.glyphs && s.picks.indexOf(s.right) >= 0 && Y.c[s.at][0] === s.right, P('글자 넷에 답이 하나 있다')));
    ts.push(c.side); sides[c.side]++;
    [['t', c.t], ['y', c.y], ['z', c.z]].forEach(([r, k]) => { const m = cover[topic] || (cover[topic] = {}); (m[k.id] || (m[k.id] = {}))[r] = 1; });
    ok(MJ.pick(S, 'x') === null, P('없는 쪽은 고를 수 없다'));
    // 한 문은 아무렇게나: 도움 · 틀림이 등불에 맞게 걸리는지
    const h0 = rnd() < .15 && MJ.help(S, 'mean'), right = rnd() < .85 || S.lives <= 1, p = MJ.pick(S, right ? c.side : c.side === 'l' ? 'r' : 'l');
    ok(p.ok === right && p.side === c.side && p.lamp === (right && !h0) && S.phase === 'mask', P('가려내기의 등불은 혼자 바르게 골랐을 때만')); ok(MJ.pick(S, 'l') === null, P('두 번 고르지 못한다'));
    const h1 = rnd() < .15 && MJ.help(S, 'book'), nr = rnd() < .8, w = nr ? c.z.w : c.names.find(x => x !== c.z.w), q = MJ.name(S, w);
    ok(MJ.name(S, 'nobody') === null, P('없는 이름은 댈 수 없다')); ok(q.ok === nr && q.w === c.z.w && q.lamp === (nr && !h1) && S.phase === 'lock', P('정체의 등불'));
    const h2 = rnd() < .15 && MJ.help(S, 'mean'); let miss = 0;
    while (S.phase === 'lock') {
      const s = c.slots[c.at], i = s.picks.indexOf(s.right), k = s.picks.findIndex((x, j) => j !== i && s.gone.indexOf(j) < 0);
      if (rnd() < .2 && k >= 0) { const f = MJ.key(S, k); miss++; ok(!f.ok && f.right === s.right && s.gone.indexOf(k) >= 0 && MJ.key(S, k) === null, P('틀린 글자는 사라지고 다시 못 고른다')); continue; }
      const f = MJ.key(S, i); ok(f.ok && s.done && f.done === (S.phase === 'open'), P('바른 글자는 박힌다'));
    }
    ok(c.lamp[2] === (!miss && !h2), P('암호의 등불은 한 번도 안 틀리고 도움이 없을 때만')); ok(MJ.key(S, 0) === null && !MJ.help(S, 'mean'), P('문이 열린 뒤에는 글자도 도움도 없다'));
    lamps += c.lamp.filter(Boolean).length; const to = MJ.go(S);
    ok(S.lamps === lamps && to === (S.gate >= R.gates ? 'king' : 'idle'), P('등불이 쌓이고 다음으로 간다'));
  }
  ok(S.phase === 'king' && S.log.length === R.gates, P('아홉 문을 지나면 임금 앞이다'));
  ok(!/l{4}|r{4}/.test(ts.join('')), P('진짜가 같은 쪽에 넷 잇달아 서지 않는다')); ok(!/(no){3}|(yes){3}/.test(camps.join('')), P('三焦의 문패가 같은 편으로 셋 잇달아 나오지 않는다'));
  const r = MJ.result(S); ok(r.pass && !r.out && r.lamps === lamps && r.max === 27 && r.right + r.wrong === 9 && r.lives === R.lives - r.wrong, P('끝의 셈이 맞는다'));
  if (topic === 'all') { const t = {}; S.log.forEach(c => { t[c.topic] = (t[c.topic] || 0) + 1; }); ok(['sb', 'sc', 'mm'].every(k => t[k] >= 2), P('섞은 판에는 학설마다 두 문이 넘게 나온다')); }
}
for (const t of TOPICS) { const m = cover[t], cs = t === 'all' ? D.claims : D.claims.filter(c => c.t === t); ok(cs.every(c => m[c.id] && m[c.id].t && m[c.id].y && m[c.id].z), `${t}: 모든 주장이 진짜 · 빼앗긴 이름 · 가짜의 말로 다 나온다`); }
ok(Math.abs(sides.l / gates - .5) < .03, `진짜는 왼쪽 · 오른쪽에 고르게 선다 (${(sides.l / gates * 100).toFixed(1)}%)`);

// ---------- 같은 씨앗이면 같은 판 · 쫓겨나기 · 다시 나오기 ----------
{
  const play = (seed, st) => { const S = MJ.run('mm', seed, st || {}, {}); const out = []; while (S.phase === 'idle') { const c = MJ.next(S); out.push([c.t.id, c.y.id, c.z.id, c.side, c.names.join(), c.slots.map(s => s.picks.join('')).join('|')].join('/')); MJ.pick(S, c.side); MJ.name(S, c.z.w); while (S.phase === 'lock') MJ.key(S, c.slots[c.at].picks.indexOf(c.slots[c.at].right)); MJ.go(S); } return out.join('\n'); };
  ok(play(7) === play(7) && play(7) !== play(8), '같은 씨앗이면 같은 판, 다른 씨앗이면 다른 판');
  const S = MJ.run('mm', 3, {}, {}); let k = 0;
  while (S.phase === 'idle') { const c = MJ.next(S); const p = MJ.pick(S, c.side === 'l' ? 'r' : 'l'); k++; if (p.out) break; MJ.name(S, c.z.w); while (S.phase === 'lock') MJ.key(S, c.slots[c.at].picks.indexOf(c.slots[c.at].right)); MJ.go(S); }
  ok(k === R.lives && S.lives === 0 && S.phase === 'open' && S.out && MJ.name(S, 'jo') === null, '세 번 속으면 그 자리에서 판이 끝난다(답을 다 보여 주는 화면만 남는다)');
  ok(MJ.go(S) === 'out' && S.phase === 'out' && MJ.next(S) === null && MJ.result(S).out && !MJ.result(S).pass, '물러나면 쫓겨난 것으로 끝난다');
  // 맥 짚기는 가려내기에서만 한 문에 한 번, 한 판에 셋
  const Q = MJ.run('mm', 5, {}, {}); let used = 0;
  while (Q.phase === 'idle') { const c = MJ.next(Q); if (MJ.help(Q, 'pulse')) used++; ok(!MJ.help(Q, 'pulse'), '한 문에서 맥은 한 번만 짚는다'); MJ.pick(Q, c.side); ok(!MJ.help(Q, 'pulse'), '가려낸 뒤에는 맥을 못 짚는다'); MJ.name(Q, c.z.w); while (Q.phase === 'lock') MJ.key(Q, c.slots[c.at].picks.indexOf(c.slots[c.at].right)); MJ.go(Q); }
  ok(used === R.pulses && Q.lamps === 27 - used, `맥 짚기 ${used}번, 짚은 문의 첫 등불만 안 켜진다`);
  // 틀린 주장은 두 문 뒤부터 다시 나온다(무게 아홉 배)
  let back = 0, base = 0; const N = 1500;
  for (let seed = 1; seed <= N; seed++) for (const miss of [true, false]) {
    const A = MJ.run('mm', seed, {}, {}); let id = null, hit = false;
    for (let g = 1; g <= 5; g++) { const c = MJ.next(A); if (g === 1) id = c.z.id; else if (g >= 3 && [c.t.id, c.y.id, c.z.id].indexOf(id) >= 0) hit = true; MJ.pick(A, c.side); MJ.name(A, g === 1 && miss ? c.names.find(w => w !== c.z.w) : c.z.w); while (A.phase === 'lock') MJ.key(A, c.slots[c.at].picks.indexOf(c.slots[c.at].right)); MJ.go(A); }
    if (hit) { if (miss) back++; else base++; }
  }
  ok(back / N > .9 && back / N > base / N + .15, `정체를 틀린 주장이 다섯째 문까지 다시 나오는 판 ${(back / N * 100).toFixed(0)}% (맞혔을 때 ${(base / N * 100).toFixed(0)}%)`);
}
// ---------- 가림 ----------
ok([1, 3].every(g => MJ.shows('slow', g).mean && MJ.shows('slow', g).prop) && [4, 6].every(g => !MJ.shows('slow', g).mean && MJ.shows('slow', g).prop) && [7, 9].every(g => !MJ.shows('slow', g).mean && !MJ.shows('slow', g).prop), '점점 가림: 넷째 문부터 뜻, 일곱째 문부터 물건');
ok([1, 5, 9].every(g => MJ.shows('keep', g).mean && MJ.shows('keep', g).prop && !MJ.shows('bare', g).mean && !MJ.shows('bare', g).prop), '늘 보임 · 처음부터 가림');
ok(!('text' in MJ.shows('bare', 9)) && Object.keys(MJ.shows('bare', 9)).join() === 'mean,prop', '원문과 독음을 가리는 값은 아예 없다');
// ---------- 기록 ----------
{
  const db = {}, S = MJ.run('sb', 12, {}, {}); let c = MJ.next(S); MJ.pick(S, c.side); MJ.name(S, c.z.w); while (S.phase === 'lock') MJ.key(S, c.slots[c.at].picks.indexOf(c.slots[c.at].right)); MJ.go(S);
  const a = c; c = MJ.next(S); MJ.help(S, 'mean'); MJ.pick(S, c.side); MJ.help(S, 'book'); MJ.name(S, c.z.w); MJ.note(db, S);
  ok([a.t.id, a.y.id, a.z.id].every(id => db.f[id][0] === 1 && db.f[id][1] === 1) && db.mask[a.z.id] === 1 && Object.keys(db.mask).length === 1, '지나온 문만 기록에 남는다(지금 문은 아직)');
  ok(MJ.weight(db.f, a.t.id) === 1 && MJ.weight({ x: [4, 0] }, 'x') === 3.5 && MJ.weight({}, 'x') === 2, '아는 주장은 덜, 틀린 주장은 더, 처음 보는 주장은 그 사이로 나온다');
}
// ---------- 난이도(가상 손님) ----------
const sim = (topic, o, N = 500) => { let pass = 0, lamps = 0; for (let i = 0; i < N; i++) { const r = MJ.bot(MJ.run(topic, i * 7 + 1, {}, {}), Object.assign({ salt: i * 31 }, o), MJ.rng(i + 5)); if (r.pass) pass++; lamps += r.lamps; } return { pass: pass / N, lamps: lamps / N }; };
const rows = [];
for (const t of TOPICS) {
  const z = sim(t, { p: 0 }), a = sim(t, { p: .3 }), b = sim(t, { p: .7 }), f = sim(t, { p: 1 }), q = sim(t, { p: 0, pulse: true }); rows.push(`${t} 찍기 ${(z.pass * 100).toFixed(0)}% · 셋 가운데 하나 앎 ${(a.pass * 100).toFixed(0)}% · 열에 일곱 앎 ${(b.pass * 100).toFixed(0)}% · 맥만 짚기 ${(q.pass * 100).toFixed(0)}%`);
  ok(z.pass < .16 && z.lamps < 7, `${t}: 찍어서는 임금 앞에 못 간다 (${(z.pass * 100).toFixed(0)}% · 등불 ${z.lamps.toFixed(1)})`);
  ok(a.pass > z.pass + .3 && b.pass > .93 && b.lamps > a.lamps + 4 && b.lamps < 25.5, `${t}: 아는 만큼 멀리 가고 등불이 는다 (${(a.pass * 100).toFixed(0)}% → ${(b.pass * 100).toFixed(0)}% · 등불 ${a.lamps.toFixed(1)} → ${b.lamps.toFixed(1)})`);
  ok(f.pass === 1 && f.lamps === 27, `${t}: 다 알면 등불 스물일곱`); ok(q.pass < .5, `${t}: 맥만 짚어서는 반도 못 간다 (${(q.pass * 100).toFixed(0)}%)`);
}
console.log('  ' + rows.join('\n  '));
console.log(bad.length ? `core 실패 ${bad.length}개 / 확인 ${n}개` : `core ok · 확인 ${n}개 · 문 ${gates}개`);
process.exit(bad.length ? 1 : 0);
