/* 유전자 조립 공장 — 규칙. 화면을 모른다(node 에서 검사가 그대로 쓴다).
   한 판 = 작업 몇 개, 작업 하나 = 단계 몇 개. 단계마다 답 하나(가닥 · 염기 · 보기 · 조각 · 코돈)를 낸다.
   틀리면 왜 틀렸는지 한 문장을 돌려준다. 한 단계에서 두 번 틀리면 귀띔을 저절로 보여 준다(도움으로 센다).
   방향: RNA 중합효소는 주형 가닥을 3′→5′ 로 읽고 RNA 를 5′→3′ 로 만든다. mRNA 는 비주형(암호) 가닥과 같고 T 만 U 다. */
(function (root) {
  const D = root.DATA;
  const PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' }, TPL2RNA = { A: 'U', T: 'A', G: 'C', C: 'G' }, WC = { A: 'U', U: 'A', G: 'C', C: 'G' };
  // 워블: 안티코돈 5′ 첫 자리 → 짝지을 수 있는 코돈 셋째(3′) 자리
  const WOB = { I: 'UCA', G: 'UC', U: 'AG', C: 'G', A: 'U' };
  const END = { top: ['5′', '3′'], bot: ['3′', '5′'] };      // 화면 왼쪽 끝 · 오른쪽 끝. 위 가닥은 늘 왼쪽이 5′
  const rev = s => s.split('').reverse().join(''), comp = s => s.split('').map(c => PAIR[c]).join(''), toRNA = s => s.replace(/T/g, 'U');
  const aa3 = a => D.AA[a][0], aaKo = a => D.AA[a][1];
  const stage = id => D.STAGES.find(s => s.id === id);

  // 유전자 한 토막: 칸(프로모터 상자 · 사이 · 염기)마다 위 가닥 · 아래 가닥 글자. 비주형 가닥은 5′ → −35 · 17 · −10 · 6 · +1 … 차례
  function layout(g) {
    const P = D.PROM, R = g.dir === 'R';
    const cod = [{ box: P.m35, tag: '−35' }, { gap: P.gap1 }, { box: P.m10, tag: '−10' }, { gap: P.gap2 }].concat(g.coding.split('').map((b, i) => ({ b, pos: i + 1 })));
    const cells = (R ? cod : cod.slice().reverse()).map(c => {
      if (c.gap) return { gap: c.gap };
      const shown = R ? (c.box || c.b) : rev(c.box || c.b);      // 화면에 왼쪽부터 적히는 차례
      return Object.assign({ tag: c.tag, pos: c.pos }, R ? { top: shown, bot: comp(shown) } : { bot: shown, top: comp(shown) });
    });
    const tpl = R ? 'bot' : 'top', code = R ? 'top' : 'bot', bases = cells.filter(c => c.pos).sort((a, b) => a.pos - b.pos);
    return { dir: g.dir, cells, tpl, code, read: bases.map(c => c[tpl]).join(''), mrna: bases.map(c => TPL2RNA[c[tpl]]).join(''), up: R ? 0 : 1 };      // up: 프로모터가 있는 쪽(0 왼쪽 · 1 오른쪽)
  }

  // 번역: start 부터 세 칸씩. 종결 코돈에서 멈춘다
  const firstAUG = s => s.indexOf('AUG');
  function translate(s, start) {
    const cods = [];
    for (let i = start; i + 3 <= s.length; i += 3) { const c = s.slice(i, i + 3), a = D.CODE[c]; cods.push({ i, c, a }); if (a === '*') return { cods, stop: i, aa: cods.slice(0, -1).map(x => x.a).join('') }; }
    return { cods, stop: -1, aa: cods.map(x => x.a).join('') };
  }
  // 틀 밖(칸에 걸친) 종결 코돈 자리
  const offStops = (s, start) => { const out = []; for (let i = start; i + 3 <= s.length; i++) if ((i - start) % 3 && D.CODE[s.slice(i, i + 3)] === '*') out.push(i); return out; };

  // 돌연변이(자리는 1부터): { at, to } 바꿈 · { ins: n, b } n번째 뒤에 끼움 · { del: n, n: 길이 } n번째부터 뺌
  function mutate(s, m) {
    if (m.to) return s.slice(0, m.at - 1) + m.to + s.slice(m.at);
    if (m.ins !== undefined) return s.slice(0, m.ins) + m.b + s.slice(m.ins);
    return s.slice(0, m.del - 1) + s.slice(m.del - 1 + m.n);
  }
  function mutInfo(wt, m) {
    const mu = mutate(wt, m), A = translate(wt, 0), B = translate(mu, 0), dl = mu.length - wt.length, o = { mu, wt: A, mt: B, dl };
    if (dl % 3) o.type = 'frameshift';
    else if (dl) o.type = 'inframe';
    else { const k = Math.floor((m.at - 1) / 3) * 3; o.c0 = wt.slice(k, k + 3); o.c1 = mu.slice(k, k + 3); o.a0 = D.CODE[o.c0]; o.a1 = D.CODE[o.c1]; o.type = o.a1 === '*' ? 'nonsense' : o.a1 === o.a0 ? 'silent' : 'missense'; }
    if (m.del) o.lost = translate(wt, 0).cods[Math.floor((m.del - 1) / 3)].a;
    return o;
  }
  function mutWhy(o, pick) {
    const same = '염기 하나가 바뀌었을 뿐 끼거나 빠진 것이 없습니다.';
    if (o.type === 'silent') return pick === 'missense' ? `${o.c0} 와 ${o.c1} 는 둘 다 ${aa3(o.a0)} 입니다. 아미노산이 그대로면 침묵입니다.` : pick === 'nonsense' ? `${o.c1} 는 종결 코돈이 아니라 ${aa3(o.a1)} 코돈입니다.` : same;
    if (o.type === 'missense') return pick === 'silent' ? `${o.c0}(${aa3(o.a0)}) 가 ${o.c1}(${aa3(o.a1)}) 로 아미노산이 바뀌었습니다.` : pick === 'nonsense' ? `${o.c1} 는 ${aa3(o.a1)} 코돈입니다. 종결 코돈은 UAA · UAG · UGA 입니다.` : same;
    if (o.type === 'nonsense') return pick === 'silent' || pick === 'missense' ? `${o.c1} 는 종결 코돈입니다. 여기서 끝나 아미노산 ${o.mt.aa.length}개로 짧아집니다.` : same;
    if (o.type === 'frameshift') return pick === 'inframe' ? `끼어든 길이 ${Math.abs(o.dl)} 은 3 의 배수가 아닙니다.` : `염기 ${Math.abs(o.dl)}개가 ${o.dl > 0 ? '끼어' : '빠져'} 그 뒤의 세 칸이 모두 밀립니다.`;
    return pick === 'frameshift' ? `${Math.abs(o.dl)} ÷ 3 = ${Math.abs(o.dl) / 3}. 코돈 하나(${aa3(o.lost)})만 빠지고 틀은 그대로입니다.` : `염기 셋(코돈 하나)이 빠져 ${aa3(o.lost)} 하나가 없어집니다. 바꿈이 아니라 결실입니다.`;
  }

  // tRNA 가 코돈을 읽나: 안티코돈은 3′→5′ 로 적는다(코돈 5′→3′ 과 마주 보게). 셋째 자리만 워블
  const reads = (anti35, cod) => WC[anti35[0]] === cod[0] && WC[anti35[1]] === cod[1] && WOB[anti35[2]].includes(cod[2]);

  // ---------- 한 판 ----------
  function newPlay(sid) { return { sid, o: 0, s: 0, sub: { i: 0 }, got: {}, wrong: 0, help: 0, sw: 0, hinted: false, miss: {}, done: false, log: [] }; }
  const at = P => { const S = stage(P.sid), O = S.orders[P.o], T = O && O.steps[P.s]; return { S, O, T }; };
  const segsOk = O => O.segs.map((g, i) => g.a.startsWith('GU') && g.z.endsWith('AG') ? i : -1).filter(i => i >= 0);
  const multiOk = (O, T) => T.codons.map((c, i) => reads(O.anti, c) ? i : -1).filter(i => i >= 0);
  // 지금 단계의 정답(화면이 길잡이 화살표에 쓴다)
  function want(P) {
    const { O, T } = at(P); if (!T) return null;
    if (T.kind === 'strand') return layout(O.gene).tpl;
    if (T.kind === 'build') return layout(O.gene).mrna[P.sub.i];
    if (T.kind === 'pick') return T.opts.findIndex(o => o.ok);
    if (T.kind === 'segs') return segsOk(O);
    if (T.kind === 'multi') return multiOk(O, T);
    if (T.kind === 'mut') return D.TYPES.findIndex(t => t[0] === mutInfo(D.LAB, T.m).type);
    if (T.kind === 'codon') { const st = firstAUG(O.rna); return T.want === 'start' ? st : translate(O.rna, st).cods.length - 1; }
  }
  const same = (a, b) => a.length === b.length && a.slice().sort().join() === b.slice().sort().join();
  // 답 하나. 돌려주는 것: ok · why(틀린 까닭 한 문장) · step / order / stage(끝났나) · hint(두 번 틀려 저절로 편 귀띔)
  function answer(P, v) {
    const { S, O, T } = at(P); if (!T || P.done) return { ok: false, why: '' };
    let ok = false, why = '';
    if (T.kind === 'strand') { const L = layout(O.gene); ok = v === L.tpl; if (!ok) why = `${v === 'top' ? '위' : '아래'} 가닥은 ${L.dir === 'R' ? '→' : '←'} 쪽으로 따라가면 5′→3′ 입니다. 주형은 전사 방향으로 3′→5′ 인 가닥입니다.`; }
    else if (T.kind === 'build') { const L = layout(O.gene), i = P.sub.i, t = L.read[i], r = L.mrna[i]; ok = v === r; if (!ok) why = v === 'T' ? `RNA 에는 T 가 없습니다. 주형 ${t} 의 짝은 ${r} 입니다.` : v === t ? `주형과 같은 염기가 아니라 짝을 붙입니다: 주형 ${t} → ${r}.` : `주형 ${t} 의 짝은 ${r} 입니다(A↔U · G↔C · T→A).`; }
    else if (T.kind === 'pick') { const o = T.opts[v]; ok = !!(o && o.ok); if (!ok) why = o ? o.why : ''; }
    else if (T.kind === 'mut') { const o = mutInfo(D.LAB, T.m), pick = D.TYPES[v] && D.TYPES[v][0]; ok = pick === o.type; if (!ok) why = mutWhy(o, pick); }
    else if (T.kind === 'segs') { const good = segsOk(O); ok = same(v, good); if (!ok) { const bad = v.find(i => !good.includes(i)), miss = good.find(i => !v.includes(i)), g = O.segs[bad !== undefined ? bad : miss]; why = bad !== undefined ? `「${g.a}···${g.z}」 는 ${g.a.startsWith('GU') ? '3′ 끝이 AG 가 아닙니다' : '5′ 끝이 GU 가 아닙니다'}. 엑손입니다.` : `「${g.a}···${g.z}」 도 GU 로 시작해 AG 로 끝나는 인트론입니다.`; } }
    else if (T.kind === 'multi') { const good = multiOk(O, T), c = T.codons, I = O.anti[2]; ok = same(v, good); if (!ok) { const bad = v.find(i => !good.includes(i)), miss = good.find(i => !v.includes(i)); why = bad !== undefined ? `${c[bad]} 의 셋째 ${c[bad][2]} 는 ${I} 와 짝을 못 짓습니다(${I}: ${WOB[I].split('').join(' · ')}).` : `${c[miss]} 의 셋째 ${c[miss][2]} 도 ${I} 와 짝을 짓습니다.`; } }
    else if (T.kind === 'codon') {
      const s = O.rna, st = firstAUG(s);
      if (T.want === 'start') {
        const k = [v, v - 1, v - 2].find(k => k >= 0 && s.slice(k, k + 3) === 'AUG');
        ok = k === st; if (ok) P.got.start = st;
        else why = k !== undefined ? '더 5′ 쪽에 AUG 가 있습니다. 리보솜은 5′ 끝부터 훑어 처음 만나는 AUG 에서 시작합니다.' : `${s.slice(v, v + 3).length === 3 ? s.slice(v, v + 3) : s.slice(v)} 는 AUG 가 아닙니다. 개시 코돈은 AUG 입니다.`;
      } else {
        const tr = translate(s, st), last = tr.cods.length - 1, c = tr.cods[v];
        ok = v === last && tr.stop >= 0; if (ok) P.got.stop = v;
        else if (c) { const off = offStops(s, st).filter(i => i < c.i + 3 && i + 3 > c.i && i < tr.stop); why = `${c.c} 는 ${aa3(c.a)}(${aaKo(c.a)}) 코돈입니다. 종결 코돈은 UAA · UAG · UGA 입니다.` + (off.length ? ` 칸에 걸친 ${s.slice(off[0], off[0] + 3)} 는 읽지 않습니다.` : ''); }
        else why = `그 앞의 ${tr.cods[last].c} 에서 이미 끝납니다.`;
      }
    }
    const r = { ok, why, id: T.id };
    P.log.push({ id: T.id, ok, v });
    if (!ok) { P.wrong++; P.sw++; P.miss[T.id] = (P.miss[T.id] || 0) + 1; if (P.sw >= 2 && !P.hinted) { r.hint = hint(P); } return r; }
    if (T.kind === 'build') { P.sub.i++; r.built = P.sub.i; if (P.sub.i < layout(O.gene).mrna.length) return r; }
    if (T.kind === 'mut' || T.kind === 'pick') P.got[T.id] = v;
    r.step = true; P.s++; P.sw = 0; P.hinted = false; P.sub = { i: 0 };
    if (P.s >= O.steps.length) { r.order = true; P.prev = { o: P.o, got: P.got }; P.o++; P.s = 0; P.got = {}; if (P.o >= S.orders.length) { r.stage = true; P.done = true; } }
    return r;
  }
  // 귀띔: 지금 단계의 한 줄. 한 단계에서 처음 펼 때만 도움으로 센다
  function hint(P) { const { T } = at(P); if (!T) return ''; if (!P.hinted) { P.hinted = true; P.help++; } return T.hint || ''; }
  // 별 셋: 틀림 한 번까지 · 도움 없음 · 정한 시간 안
  function stars(P, ms) { const S = stage(P.sid); return [P.wrong <= 1, P.help === 0, ms <= S.par * 1000]; }

  // ---------- 따라 풀기: 풀어 둔 예에서 빈칸 늘리기 ----------
  // 단계마다 풀이 석 줄(① 어디를 볼까 ② 풀이 ③ 답). 판의 처음에는 석 줄을 다 적어 두고(풀어 둔 예 · 답에 표시) 갈수록 줄을 비운다. 귀띔은 빈 줄을 하나씩 채운다.
  const RUNGS = 3;
  const FADE = { s1a: 3, s1b: 3, s1c: 2, s1d: 2, s1e: 2, s1f: 0, s2a: 3, s2b: 2, s2c: 1, s2d: 0, s3a: 3, s3b: 3, s3c: 2, s3d: 2, s3e: 1, s3f: 1, s3g: 0, s4a: 3, s4b: 2, s4c: 2, s4d: 2, s4e: 1, s4f: 3, s4g: 2, s4h: 1, s4i: 0, s5a: 3, s5b: 2, s5c: 2, s5d: 1, s5e: 1, s5f: 0 };      // 처음에 적어 두는 줄 수
  const ROW = { s4i: ['c4', 3], s5b: ['c5', 1], s5c: ['c5', 2], s5d: ['c6', 0], s5e: ['c6', 2], s5f: ['c6', 2] };      // 셈으로 풀이를 못 내는 물음은 카드의 줄(가르는 기준 · 정답 쪽 신호)
  // 지금 단계(붙이기는 지금 염기)에 처음부터 적어 두는 줄 수. 붙이기는 셋으로 나눠 뒤로 갈수록 한 줄씩 비운다
  function fade(P) { const { O, T } = at(P); if (!T) return 0; const f = FADE[T.id] || 0; if (T.kind !== 'build') return f; return Math.max(0, f - Math.floor(P.sub.i * 3 / layout(O.gene).mrna.length)); }
  // 지금 단계의 풀이 석 줄: look(어디를 볼까 = 귀띔) · key(풀이) · concl(답). 숫자와 서열은 모두 위의 셈에서 나온다
  function worked(P) {
    const { S, O, T } = at(P); if (!T) return null;
    const w = { look: T.hint || '', key: '', concl: '' }, ko = r => r === 'top' ? '위' : '아래';
    if (T.kind === 'strand') {
      const L = layout(O.gene), R = L.dir === 'R', d = r => R ? `${END[r][0]}→${END[r][1]}` : `${END[r][1]}→${END[r][0]}`;
      w.key = `${R ? '→' : '←'} 쪽으로 따라가면 위 가닥은 ${d('top')}, 아래 가닥은 ${d('bot')} 입니다.`;
      w.concl = `전사 방향으로 3′→5′ 인 ${ko(L.tpl)} 가닥이 주형입니다.`;
    } else if (T.kind === 'build') {
      const L = layout(O.gene), t = L.read[P.sub.i], r = L.mrna[P.sub.i];
      w.key = `중합효소 밑의 주형 염기는 ${t} 입니다. 짝은 A→U · T→A · G→C · C→G.`;
      w.concl = `주형 ${t} 의 짝 ${r} 를 붙입니다.`;
    } else if (T.kind === 'segs') {
      w.key = '조각의 두 끝: ' + O.segs.map((g, i) => `${i + 1}번 ${g.a.slice(0, 2)}…${g.z.slice(-2)}`).join(' · ');
      w.concl = `인트론은 GU 로 시작해 AG 로 끝나는 조각 ${segsOk(O).map(i => i + 1).join(' · ')} 입니다.`;
    } else if (T.kind === 'multi') {
      const I = O.anti[2];
      w.key = '코돈의 셋째 글자: ' + T.codons.map(c => `${c} 는 ${c[2]}`).join(' · ');
      w.concl = `셋째가 ${WOB[I].split('').join(' · ')} 인 ${multiOk(O, T).map(i => T.codons[i]).join(' · ')} 를 고릅니다.`;
    } else if (T.kind === 'codon') {
      const s = O.rna, st = firstAUG(s), tr = translate(s, st);
      if (T.want === 'start') {
        const all = []; for (let i = 0; i + 3 <= s.length; i++) if (s.slice(i, i + 3) === 'AUG') all.push(i);
        w.key = `AUG 는 ${all.map(i => `${i + 1}번째`).join(' · ')} 염기에서 시작합니다.`;
        w.concl = `${all.length > 1 ? '더 5′ 쪽인 ' : ''}${st + 1}번째 염기의 AUG 가 개시 코돈입니다.`;
      } else {
        const last = tr.cods.length - 1, off = offStops(s, st).filter(i => i < tr.stop);
        w.key = `세 칸씩 끊으면 ${tr.cods.map(c => c.c).join(' ')}` + (off.length ? ` · 칸에 걸친 ${s.slice(off[0], off[0] + 3)} 는 읽지 않습니다.` : ' 입니다.');
        w.concl = `${last + 1}번째 칸의 ${tr.cods[last].c} 가 틀 안의 종결 코돈입니다.`;
      }
    } else if (T.kind === 'mut') {
      const o = mutInfo(D.LAB, T.m), n = Math.abs(o.dl), name = D.TYPES.find(t => t[0] === o.type)[1];
      if (!o.dl) { w.key = `바뀐 코돈은 ${o.c0} → ${o.c1} 입니다. 코돈표에서 ${o.c0} 는 ${aa3(o.a0)}, ${o.c1} 는 ${o.a1 === '*' ? '종결 코돈입니다' : aa3(o.a1) + ' 입니다'}.`; w.concl = o.type === 'silent' ? `아미노산이 그대로라 ${name}입니다.` : o.type === 'missense' ? `아미노산이 바뀌어 ${name}입니다.` : `종결 코돈이 생겨 일찍 끝납니다. ${name}입니다.`; }
      else { w.key = `${o.dl > 0 ? '끼어든' : '빠진'} 염기는 ${n}개입니다. ${n} ÷ 3 의 나머지는 ${n % 3} 입니다.`; w.concl = o.type === 'frameshift' ? `3 의 배수가 아니라 뒤의 세 칸이 모두 밀립니다. ${name}입니다.` : `3 의 배수라 코돈 ${n / 3}개(${aa3(o.lost)})만 빠집니다. ${name}입니다.`; }
    } else if (T.kind === 'pick') {
      const ok = T.opts.find(o => o.ok);
      if (O.gene) { const L = layout(O.gene); w.key = `비주형(${ko(L.code)}) 가닥을 5′ 끝부터 읽으면 5′-${O.gene.coding}-3′ 입니다.`; w.concl = `T 만 U 로 바꾼 5′-${L.mrna}-3′ 입니다.`; }
      else if (S.id === 2) {
        const segs = S.orders[0].segs, ex = segs.filter(g => !g.intron), tot = ex.reduce((a, g) => a + g.len, 0), e2 = segs[segs.map(g => !!g.intron).lastIndexOf(true) - 1];      // e2: 망가진 공여 자리(인트론 2 의 GU) 바로 앞의 엑손
        if (O.band) { const d = O.band - tot, g = segs.find(x => x.intron && x.len === d); w.key = `${O.band} − ${tot} = ${d} nt 가 더 붙었습니다.`; w.concl = `남은 것은 길이가 ${d} nt 인 ${g.n} 입니다.`; }
        else if (ok.v !== undefined) { w.key = `정상은 ${ex.map(g => g.len).join(' + ')} = ${tot} nt 입니다.`; w.concl = `${e2.n}(${e2.len} nt)를 건너뛰어 ${tot} − ${e2.len} = ${tot - e2.len} nt 입니다.`; }
        else { w.key = `빠진 길이 ${e2.len} ÷ 3 = ${e2.len / 3}, 나머지 ${e2.len % 3} 입니다.`; w.concl = `나머지가 0 이라 틀은 유지됩니다. 코돈 ${e2.len / 3}개만 빠집니다.`; }
      } else if (O.rna) {
        const tr = translate(O.rna, firstAUG(O.rna));
        if (ok.v !== undefined) { w.key = `세 칸씩 끊으면 ${tr.cods.map(c => c.c).join(' ')} — 코돈 ${tr.cods.length}개입니다.`; w.concl = `종결 코돈은 아미노산을 넣지 않으니 ${tr.cods.length} − 1 = ${tr.aa.length}개입니다.`; }
        else { const c = tr.cods[1]; w.key = `코돈표에서 첫째 ${c.c[0]} 줄 · 둘째 ${c.c[1]} 칸을 찾고 그 안에서 셋째 ${c.c[2]} 를 봅니다.`; w.concl = `${c.c} 는 ${aa3(c.a)}(${aaKo(c.a)})입니다.`; }
      } else if (O.lanes) {
        const wt = O.lanes[0], l = O.lanes[T.lane], same = l.kda === wt.kda;
        w.key = `야생형 ${wt.kda} kDa · ${l.n} ${l.kda} kDa 라 크기가 ${same ? '그대로입니다' : '작아졌습니다'}. 활성은 ${l.act ? '있습니다' : '없습니다'}.`;
        w.concl = !same ? '띠가 짧아졌으니 일찍 끝난 무의미(정지)입니다.' : l.act ? '크기도 활성도 그대로면 침묵이 가장 알맞습니다.' : '크기는 그대로인데 활성이 없으니 과오입니다.';
      } else if (ROW[T.id]) { const row = D.CARDS[ROW[T.id][0]].rows[ROW[T.id][1]]; w.key = `가르는 기준: ${row[1]}`; w.concl = row[2]; }
    }
    return w;
  }

  const CORE = { PAIR, WOB, END, rev, comp, toRNA, aa3, aaKo, stage, layout, firstAUG, translate, offStops, mutate, mutInfo, mutWhy, reads, newPlay, at, want, answer, hint, stars, segsOk, multiOk, RUNGS, FADE, ROW, fade, worked };
  root.CORE = CORE;
  if (typeof module !== 'undefined') module.exports = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
