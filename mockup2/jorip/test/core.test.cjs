// 규칙과 자료 검사: node test/core.test.cjs  — 서열 · 길이 · 아미노산 수 · 코돈표 64칸을 따로 셈해서 자료와 맞춰 본다
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['data.js', 'core.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), { filename: f });
const DATA = globalThis.DATA, CORE = globalThis.CORE, { STAGES, CARDS, CODE, AA, LAB, TYPES } = DATA;
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const rev = s => [...s].reverse().join(''), RNA = s => s.replace(/T/g, 'U'), PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' };
const step = id => { for (const S of STAGES) for (const O of S.orders) for (const T of O.steps) if (T.id === id) return { S, O, T }; };

// 1) 코돈표 64칸: 교과서의 아미노산별 코돈 목록(따로 적음)과 한 칸씩 맞춘다
const BY = { Phe: 'UUU UUC', Leu: 'UUA UUG CUU CUC CUA CUG', Ile: 'AUU AUC AUA', Met: 'AUG', Val: 'GUU GUC GUA GUG', Ser: 'UCU UCC UCA UCG AGU AGC', Pro: 'CCU CCC CCA CCG', Thr: 'ACU ACC ACA ACG', Ala: 'GCU GCC GCA GCG', Tyr: 'UAU UAC', 종결: 'UAA UAG UGA', His: 'CAU CAC', Gln: 'CAA CAG', Asn: 'AAU AAC', Lys: 'AAA AAG', Asp: 'GAU GAC', Glu: 'GAA GAG', Cys: 'UGU UGC', Trp: 'UGG', Arg: 'CGU CGC CGA CGG AGA AGG', Gly: 'GGU GGC GGA GGG' };
{ const all = Object.entries(BY).flatMap(([a, cs]) => cs.split(' ').map(c => [c, a])); ok(all.length === 64 && new Set(all.map(x => x[0])).size === 64, '교과서 목록이 64칸을 한 번씩 덮음'); ok(Object.keys(CODE).length === 64, '코돈표 64칸');
  for (const [c, a] of all) ok(AA[CODE[c]] && AA[CODE[c]][0] === a, `코돈 ${c}: 표 ${CODE[c] && AA[CODE[c]][0]} · 교과서 ${a}`);
  const deg = {}; Object.values(CODE).forEach(a => { deg[a] = (deg[a] || 0) + 1; }); ok(deg.L === 6 && deg.S === 6 && deg.R === 6 && deg['*'] === 3 && deg.M === 1 && deg.W === 1 && deg.I === 3 && Object.keys(deg).length === 21, '겹침 수: Leu · Ser · Arg 6 · Ile 3 · 종결 3 · Met · Trp 1 · 스물한 가지');
  ok(['UAA', 'UAG', 'UGA'].every(c => CODE[c] === '*') && CODE.AUG === 'M', '종결 셋 · 개시 AUG = Met'); }

// 2) 1판 전사: 주형 = 전사 방향으로 3′→5′ 인 가닥 · mRNA = 비주형 서열에서 T→U · RNA 는 +1 쪽이 5′
for (const O of STAGES[0].orders) {
  const g = O.gene, L = CORE.layout(g), cells = L.cells.filter(c => !c.gap), up = L.up;
  ok(cells.every(c => [...c.top].every((x, i) => PAIR[x] === c.bot[i])), `${O.n}: 두 가닥이 칸마다 짝`);
  ok(L.mrna === RNA(g.coding), `${O.n}: mRNA ${L.mrna} = 비주형 ${g.coding} 의 T→U`);
  ok([...L.read].every((t, i) => PAIR[t] === g.coding[i]), `${O.n}: 읽는 차례의 주형 ${L.read} 이 비주형과 짝`);
  ok(CORE.END[L.tpl][up] === '3′' && CORE.END[L.code][up] === '5′', `${O.n}: 프로모터 쪽에서 주형은 3′ 끝 · 비주형은 5′ 끝`);
  const codeRow = cells.map(c => c[L.code]).join(''), codeRead = g.dir === 'R' ? codeRow : rev(codeRow);      // 비주형 가닥을 5′ 부터 읽는다
  ok(codeRead === DATA.PROM.m35 + DATA.PROM.m10 + g.coding, `${O.n}: 비주형을 5′ 부터 읽으면 TTGACA · TATAAT · +1 ${codeRead}`);
  const lab = O.steps.find(T => T.kind === 'pick'), right = lab.opts.filter(o => o.ok);
  ok(right.length === 1 && right[0].t === `5′-${L.mrna}-3′`, `${O.n}: 꼬리표 정답 ${right[0] && right[0].t}`);
  const trap = { tpl53: `5′-${RNA(rev(L.read))}-3′`, tplShown: `5′-${RNA(g.dir === 'R' ? L.read : rev(L.read))}-3′`, flip: `3′-${L.mrna}-5′`, rnaShown: `5′-${g.dir === 'R' ? L.mrna : rev(L.mrna)}-3′` };
  lab.opts.filter(o => !o.ok).forEach(o => ok(trap[o.trap] === o.t && o.t !== right[0].t && o.why, `${O.n}: 함정 ${o.t} 는 「${o.trap}」(${trap[o.trap]})`));
}
{ const L = CORE.layout(STAGES[0].orders[0].gene); ok(L.mrna === 'AUGCCGUAC' && L.tpl === 'bot', '12-19-bio-01: 5′-AUGCCGUAC-3′ · 주형은 아래 가닥(정답 ①)'); ok(STAGES[0].orders[0].steps[2].opts.some(o => o.t === '5′-GUACGGCAU-3′' && !o.ok), '12-19-bio-01 의 고른 답 ④(GUACGGCAU)가 함정으로 있음');
  const L2 = CORE.layout(STAGES[0].orders[1].gene); ok(L2.tpl === 'top', '왼쪽으로 전사하면 위 가닥이 주형'); }
// 3) 2판 스플라이싱: 인트론 = GU…AG · 성숙 mRNA 300 · GU→AU 면 E2 를 건너뛰어 240 · 60 ÷ 3 = 20 · 인트론이 남으면 그만큼 길어짐
{ const O = STAGES[1].orders[0], seg = O.segs, ex = seg.filter(g => !g.intron), inn = seg.filter(g => g.intron);
  ok(CORE.segsOk(O).join() === seg.map((g, i) => g.intron ? i : -1).filter(i => i >= 0).join(), '인트론 표시 = GU 로 시작해 AG 로 끝나는 조각');
  ok(seg.filter(g => !g.intron).every(g => !(g.a.startsWith('GU') && g.z.endsWith('AG'))) && seg.some(g => !g.intron && g.a.startsWith('GU')) && seg.some(g => !g.intron && g.z.endsWith('AG')), '엑손 가운데 GU 로 시작하거나 AG 로 끝나는 함정이 있음(두 끝을 다 봐야 함)');
  const E = Object.fromEntries(ex.map(g => [g.n, g.len])), I = Object.fromEntries(inn.map(g => [g.n, g.len])), all = ex.reduce((a, g) => a + g.len, 0);
  ok(E.E1 === 100 && E.E2 === 60 && E.E3 === 140 && all === 300, '12-19-bio-03 의 엑손 100 · 60 · 140 = 300 nt');
  const s1 = step('s2b').T, v = Object.fromEntries(s1.opts.map(o => [o.v, o])); ok(v[all - E.E2].ok && v[all].why && v[all - E.E3] && v[all - E.E1] && s1.opts.filter(o => o.ok).length === 1, `GU→AU: E2 를 건너뛰어 ${all - E.E2} nt(보기 300 · 240 · 160 · 200)`);
  ok(E.E2 % 3 === 0 && E.E2 / 3 === 20 && step('s2c').T.opts[0].ok && /20/.test(step('s2c').T.opts[0].t), '60 ÷ 3 = 20 → 틀 유지');
  const g2 = STAGES[1].orders[2], d = step('s2d').T; ok(g2.band === all + I['인트론 1'], `띠 ${g2.band} = 300 + 인트론 1 ${I['인트론 1']}`); ok(/420/.test(d.opts[1].why) && all + I['인트론 2'] === 420 && /240/.test(d.opts[2].why), '다른 보기의 길이 420 · 240'); }
// 4) 3판 번역: 첫 AUG 부터 세 칸씩 · 종결 코돈은 세지 않는다
{ const O = STAGES[2].orders[0], s = O.rna, st = CORE.firstAUG(s), tr = CORE.translate(s, st);
  ok(st === 2 && tr.aa === 'MAKCP' && tr.cods[tr.cods.length - 1].c === 'UGA', `12-16-bio-pm-05: 첫 AUG ${st} · ${tr.aa} · 종결 ${tr.cods[tr.cods.length - 1].c}`);
  ok(step('s3c').T.opts.find(o => o.ok).v === tr.aa.length && tr.aa.length === 5, '아미노산 다섯(정답 ①)');
  const mid = s.indexOf('AUG', st + 1); ok(mid > 0 && (mid - st) % 3 !== 0, `가운데 AUG(${mid})는 틀에 걸쳐 있음`);
  ok(step('s3c').T.opts.find(o => o.v === 6).why && tr.cods.length === 6, '코돈 여섯 · 아미노산 다섯'); }
{ const O = STAGES[2].orders[1], s = O.rna, st = CORE.firstAUG(s), tr = CORE.translate(s, st), off = CORE.offStops(s, st);
  ok(tr.aa === 'MLS' && tr.cods[3].c === 'UAG' && off.length && s.slice(off[0], off[0] + 3) === 'UAA' && off[0] < tr.stop, `㉡: ${tr.aa} · 틀 안 종결 UAG · 칸에 걸친 UAA(${off})`);
  ok(step('s3g').T.opts.find(o => o.ok).v === 3 && CODE.UUA === 'L' && step('s3f').T.opts[0].ok && /AUG UUA AGC/.test(step('s3g').T.opts[0].why) && tr.cods.slice(0, 3).map(c => c.c).join(' ') === 'AUG UUA AGC', '둘째 코돈 UUA = Leu · 아미노산 셋'); }
// 5) 4판 돌연변이: 문항 글의 자리 · 염기가 서열과 맞고, 종류와 길이를 셈으로 가린다
{ const wt = CORE.translate(LAB, 0); ok(wt.aa === 'MAFKQGKWL' && wt.stop === LAB.length - 3 && LAB.length === 30, '실험실 유전자: Met Ala Phe Lys Gln Gly Lys Trp Leu ■(아미노산 9)');
  const want = { s4a: ['missense', 9, 'MAFKQDKWL'], s4b: ['silent', 9, 'MAFKQGKWL'], s4c: ['nonsense', 4, 'MAFK'], s4d: ['frameshift', 6, 'MAFETG'], s4e: ['inframe', 8, 'MAKQGKWL'] };
  for (const [id, [type, len, aa]] of Object.entries(want)) {
    const { T } = step(id), o = CORE.mutInfo(LAB, T.m), q = T.q.match(/(\d+)번째 염기 ([AUGC]) → ([AUGC])/);
    if (q) ok(LAB[+q[1] - 1] === q[2] && T.m.at === +q[1] && T.m.to === q[3], `${id}: 글 「${q[0]}」 = 서열`);
    if (T.m.del) ok(/(\d+) ~ (\d+)번째 염기 셋\((\w+)\)/.test(T.q) && LAB.slice(T.m.del - 1, T.m.del - 1 + T.m.n) === RegExp.$3, `${id}: 빠진 셋 ${RegExp.$3}`);
    ok(o.type === type && o.mt.aa.length === len && o.mt.aa === aa && o.mt.stop >= 0, `${id}: ${o.type} · 아미노산 ${o.mt.aa.length}(${o.mt.aa})`);
    ok(TYPES.filter(t => t[0] === o.type).length === 1, `${id}: 보기에 정답 종류가 하나`);
    TYPES.filter(t => t[0] !== o.type).forEach(t => ok(CORE.mutWhy(o, t[0]).length > 8, `${id}: ${t[1]} 를 고른 까닭 글`));
  }
  const fs1 = CORE.mutInfo(LAB, step('s4d').T.m); ok(fs1.dl === 1 && fs1.dl % 3 !== 0, '끼어든 1 은 3 의 배수가 아님 → 틀이동'); const df = CORE.mutInfo(LAB, step('s4e').T.m); ok(df.dl === -3 && df.lost === 'F', '빠진 3 = 코돈 하나(Phe)');
  // 웨스턴 블롯(12-16-bio-11): 크기 같음 + 활성 × = 과오 · 짧음 = 무의미 · 크기 같음 + 활성 ○ = 침묵 → 정답 ① 과오 – 정지 – 침묵
  const B = STAGES[3].orders[1], wtL = B.lanes[0], kind = l => l.kda < wtL.kda ? '무의미(정지)' : l.act ? '침묵' : '과오';
  ['s4f', 's4g', 's4h'].forEach(id => { const { T } = step(id), l = B.lanes[T.lane]; ok(T.opts.filter(o => o.ok).length === 1 && T.opts.find(o => o.ok).t === kind(l), `${id}: ${l.n} ${l.kda} kDa · 활성 ${l.act ? '○' : '×'} → ${kind(l)}`); });
  ok(3 % 3 === 0 && step('s4i').T.opts[1].ok && /3 ÷ 3 = 1/.test(step('s4i').T.opts[0].why), 'ΔF508: 3 bp = 코돈 하나, 틀 유지'); }
// 6) 5판: 이노신 워블 · 억제 tRNA · 편집 CAA → UAA
{ const O = STAGES[4].orders[0], T = O.steps[0], got = CORE.multiOk(O, T).map(i => T.codons[i]);
  ok(got.join() === 'AUU,AUC,AUA' && !CORE.reads('UAI', 'AUG'), '12-19-bio-06: 3′-UAI-5′ 는 AUU · AUC · AUA, AUG 는 ×(정답 ①)'); ok(got.every(c => CODE[c] === 'I') && CODE.AUG === 'M', '읽는 셋은 모두 Ile');
  ok(CORE.WOB.I === 'UCA' && CORE.WOB.G === 'UC' && CORE.WOB.U === 'AG' && /I: U·C·A · G: U·C · U: A·G/.test(CARDS.c5.rows[0][2]), '워블 규칙(카드 표와 같음)');
  const S = STAGES[4].orders[1], mu = CORE.mutate(LAB, S.mut), cods = CORE.translate(mu, 0); ok(cods.cods[4].c === 'UAG' && cods.aa.length === 4, '억제 tRNA 문항: 다섯째 코돈 UAG · 그대로면 아미노산 넷');
  ok(CORE.reads(S.sup.anti, 'UAG') && !CORE.reads(S.sup.anti, 'UAU') && !CORE.reads(S.sup.anti, 'UAC') && ['UAU', 'UAC'].every(c => CODE[c] === S.sup.aa), '3′-AUC-5′ 는 UAG 만 읽는다(티로신 코돈은 UAU · UAC)');
  const sup = mu.slice(0, 12) + 'UAC' + mu.slice(15); ok(CORE.translate(sup, 0).aa === 'MAFKYGKWL' && CORE.translate(sup, 0).aa.length === CORE.translate(LAB, 0).aa.length, '억제되면 UAG 자리에 Tyr · 길이 9 그대로');
  ok(CODE.CAA === 'Q' && CODE.UAA === '*' && 'CAA'.slice(1) === 'UAA'.slice(1), 'ApoB 편집: CAA(Gln) 의 C 하나가 U → UAA(종결)'); }
// 6b) 완성품 한 줄 · 카드 · 문항 글에 적힌 숫자를 셈과 맞춘다
{ const O2 = STAGES[1].orders, ex = O2[0].segs.filter(g => !g.intron), sum = ex.reduce((a, g) => a + g.len, 0);
  ok(O2[0].done === `E1 + E2 + E3 = ${ex.map(g => g.len).join(' + ')} = ${sum} nt`, '2판 완성품: ' + O2[0].done);
  ok(O2[1].done.startsWith(`E2 를 건너뛴 ${sum - ex[1].len} nt · 코돈 ${ex[1].len / 3}개`), '2판 환자 1: ' + O2[1].done); ok(O2[2].done.startsWith(`${O2[2].band} = ${sum} + ${O2[0].segs[1].len}`), '2판 환자 2: ' + O2[2].done);
  for (const O of STAGES[2].orders) { const tr = CORE.translate(O.rna, CORE.firstAUG(O.rna)); ok(O.done === `${[...tr.aa].map(CORE.aa3).join('-')} · 아미노산 ${tr.aa.length}개`, '3판 완성품: ' + O.done); }
  const S5 = STAGES[4].orders[1], q = S5.steps[0].q.match(/(\d+)번째 염기 ([AUGC]) → ([AUGC])/); ok(q && +q[1] === S5.mut.at && LAB[+q[1] - 1] === q[2] && S5.mut.to === q[3] && /다섯째 코돈이 UAG/.test(S5.steps[0].q) && Math.floor((S5.mut.at - 1) / 3) === 4, '억제 tRNA 문항: 13번째 C → U 는 다섯째 코돈');
  ok(/아미노산 9개/.test(S5.done) && CORE.translate(LAB, 0).aa.length === 9, '억제 tRNA 완성품: 아미노산 9개');
  ok(/60 ÷ 3 = 20/.test(CARDS.c2.rows[2][2]) && /코돈 여섯 = 아미노산 다섯/.test(CARDS.c3.rows[2][2]) && CORE.translate(STAGES[2].orders[0].rna, 2).cods.length === 6, '카드의 숫자(60 ÷ 3 = 20 · 코돈 여섯 = 아미노산 다섯)');
  ok(/60 kDa/.test(CARDS.c4.rows[0][2]) && /22 kDa/.test(CARDS.c4.rows[1][2]) && STAGES[3].orders[1].lanes.map(l => l.kda).join() === '60,60,22,60', '카드의 60 · 22 kDa = 블롯의 띠');
  ok(/UAG 에 Tyr/.test(CARDS.c5.rows[1][2]) && /CAA → UAA/.test(CARDS.c5.rows[2][2]), '카드의 억제 tRNA · 편집'); }
// 7) 핵심직관 카드: 판마다 · 지름길 한 줄은 20~30자 대비형(○ · ×) · 비교표 2~4줄
{ const ids = STAGES.flatMap(S => S.cards); ok(ids.length === Object.keys(CARDS).length && ids.every(id => CARDS[id] && STAGES.find(S => S.id === CARDS[id].stage).cards.includes(id)), `카드 ${ids.length}장이 판에 걸림`);
  for (const [id, c] of Object.entries(CARDS)) { const len = [...c.line].length; ok(len >= 20 && len <= 30 && /○/.test(c.line) && /×/.test(c.line), `${id} 지름길 「${c.line}」 ${len}자`); ok(c.rows.length >= 2 && c.rows.length <= 4 && c.rows.every(r => r.length === 3 && r.every(x => x.length > 1)), `${id}: 비교표 ${c.rows.length}줄`); } }
// 8) 자료 글: 단계마다 귀띔 · 보기마다 정답 하나와 틀린 까닭 · 한자 없음 · 5′ 3′ 은 ′ 로
for (const S of STAGES) for (const O of S.orders) for (const T of O.steps) {
  ok(T.id && T.q && T.hint, `${T.id}: 물음 · 귀띔`);
  if (T.opts) ok(T.opts.filter(o => o.ok).length === 1 && T.opts.every(o => o.ok || (o.why && o.why.length > 8)), `${T.id}: 정답 하나 · 틀린 보기마다 까닭`);
}
{ const all = JSON.stringify(DATA); ok(!/[\u3400-\u9FFF]/.test(all), '한자 없음'); ok(!/[35]'/.test(all), '5′ · 3′ 은 프라임(′)으로'); ok(new Set(STAGES.flatMap(S => S.orders.flatMap(O => O.steps.map(T => T.id)))).size === STAGES.flatMap(S => S.orders.flatMap(O => O.steps)).length, '단계 이름이 겹치지 않음'); }

// 9) 한 판을 규칙만으로: 다 맞히면 별 셋 · 두 번 틀리면 귀띔이 저절로(도움) · 틀린 까닭이 늘 한 문장
const wrongOf = (P) => { const { O, T } = CORE.at(P), w = CORE.want(P);
  if (T.kind === 'strand') return w === 'top' ? 'bot' : 'top';
  if (T.kind === 'build') return ['A', 'U', 'G', 'C', 'T'].find(x => x !== w);
  if (T.kind === 'pick' || T.kind === 'mut') return (w + 1) % (T.opts ? T.opts.length : TYPES.length);
  if (T.kind === 'segs' || T.kind === 'multi') return w.slice(1);
  if (T.kind === 'codon') return T.want === 'start' ? 0 : 0; };
const solve = (P, wrongAt) => { let guard = 0, k = 0; while (!P.done && guard++ < 200) { if (k++ === wrongAt) { const r = CORE.answer(P, wrongOf(P)); ok(!r.ok && r.why && r.why.length > 8, `${P.sid}판 ${r.id}: 틀린 까닭 「${r.why}」`); continue; } const r = CORE.answer(P, CORE.want(P)); if (!r.ok) { ok(false, `${P.sid}판 ${r.id}: 정답이 안 받아짐 ${r.why}`); break; } } return P; };
for (const S of STAGES) {
  const P = solve(CORE.newPlay(S.id)); ok(P.done && P.wrong === 0 && P.help === 0 && CORE.stars(P, 1000).every(Boolean), `${S.id}판: 다 맞히면 끝 · 별 셋`);
  // 단계마다 한 번씩 틀려 본다
  const steps = S.orders.flatMap(O => O.steps); let k = 0; for (let i = 0; i < steps.length; i++) { const Q = CORE.newPlay(S.id); let g = 0; while (CORE.at(Q).T && CORE.at(Q).T.id !== steps[i].id && g++ < 200) CORE.answer(Q, CORE.want(Q)); const r = CORE.answer(Q, wrongOf(Q)); ok(!r.ok && r.why && r.why.length > 8 && !/undefined|NaN/.test(r.why), `${steps[i].id}: 틀린 까닭 「${r.why}」`); k++; }
  const H = CORE.newPlay(S.id); CORE.answer(H, wrongOf(H)); const r2 = CORE.answer(H, wrongOf(H)); ok(r2.hint && H.help === 1 && !CORE.stars(H, 0)[1] && !CORE.stars(H, 0)[0], `${S.id}판: 두 번 틀리면 귀띔 · 별 둘을 잃음`);
  CORE.hint(H); ok(H.help === 1, `${S.id}판: 한 단계의 귀띔은 한 번만 센다`);
  ok(!CORE.stars(P, S.par * 1000 + 1)[2] && CORE.stars(P, S.par * 1000)[2], `${S.id}판: 시간 별(${S.par}초)`);
}
// 한 판이 짧은가: 누를 것의 수(가닥 · 염기 · 보기 · 자르기)
for (const S of STAGES) { const taps = S.orders.reduce((a, O) => a + O.steps.reduce((b, T) => b + (T.kind === 'build' ? CORE.layout(O.gene).mrna.length : T.kind === 'segs' || T.kind === 'multi' ? 3 : 1), 0), 0); ok(taps <= 22, `${S.id}판: 누를 것 ${taps}번(짧은 판)`); }
// 코돈 고르기: 개시 코돈의 가운데 글자를 눌러도 그 AUG 로 친다 · 칸에 걸친 UAA 를 가리키면 그 까닭을 말한다
{ const P = CORE.newPlay(3); ok(CORE.answer(P, 3).ok, 'AUG 의 U 를 눌러도 개시 코돈'); const r = CORE.answer(P, 1); ok(!r.ok && /GCU 는 Ala/.test(r.why), '틀 안의 둘째 칸 GCU 는 Ala: ' + r.why); }
{ const P = CORE.newPlay(3); let g = 0; while (CORE.at(P).T.id !== 's3e' && g++ < 50) CORE.answer(P, CORE.want(P)); const r = CORE.answer(P, 1); ok(!r.ok && /칸에 걸친 UAA/.test(r.why), '㉡ 둘째 칸(UUA)을 누르면 칸에 걸친 UAA 를 말한다: ' + r.why); const r2 = CORE.answer(P, 9); ok(!r2.ok && /이미 끝/.test(r2.why), '종결 뒤를 누르면 이미 끝났다고 한다'); }
console.log(bad ? `✗ ${bad} / ${n}` : `✓ ${n}가지`); process.exit(bad ? 1 : 0);
