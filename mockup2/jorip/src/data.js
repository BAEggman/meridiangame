/* 유전자 조립 공장 — 자료. 판 다섯 · 작업 · 단계 · 핵심직관 카드 · 표준 유전 부호.
   숫자(서열 · 길이 · 아미노산 수)는 모두 test/core.test.cjs 가 core.js 의 셈으로 다시 맞춰 본다.
   내용의 바탕: 학생의 오답 묶음 5(핵산 합성 규칙) · 8(실험 장치 판독) · 18(돌연변이 판독).
   옮긴 문항: 12-19-bio-01(주형 가닥) · 12-19-bio-03(공여 자리 GU→AU) · 12-16-bio-pm-05(아미노산 수) · 12-16-bio-11(웨스턴 블롯) ·
             12-19-bio-08(ΔF508) · 12-19-bio-06(이노신 워블) · 12-19-bio-05(ApoB 편집) · 12-18-bio-17(AZT). */
(function (root) {
  // 표준 유전 부호. 첫째 · 둘째 · 셋째 자리를 U C A G 차례로 돈 64칸(* = 종결)
  const BASES = 'UCAG', ONE = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
  const AA = { F: ['Phe', '페닐알라닌'], L: ['Leu', '류신'], S: ['Ser', '세린'], Y: ['Tyr', '티로신'], C: ['Cys', '시스테인'], W: ['Trp', '트립토판'], P: ['Pro', '프롤린'], H: ['His', '히스티딘'], Q: ['Gln', '글루타민'], R: ['Arg', '아르기닌'], I: ['Ile', '아이소류신'], M: ['Met', '메티오닌'], T: ['Thr', '트레오닌'], N: ['Asn', '아스파라긴'], K: ['Lys', '라이신'], V: ['Val', '발린'], A: ['Ala', '알라닌'], D: ['Asp', '아스파르트산'], E: ['Glu', '글루탐산'], G: ['Gly', '글리신'], '*': ['종결', '종결 코돈'] };
  const CODE = {}; { let i = 0; for (const a of BASES) for (const b of BASES) for (const c of BASES) CODE[a + b + c] = ONE[i++]; }

  // 대장균 프로모터(비주형 가닥 5′→3′ 로 적은 합의 서열)와 그 사이 길이
  const PROM = { m35: 'TTGACA', gap1: 17, m10: 'TATAAT', gap2: 6 };

  // 돌연변이 실험실의 작은 유전자(mRNA, 개시 코돈부터 종결 코돈까지): Met Ala Phe Lys Gln Gly Lys Trp Leu ■
  const LAB = 'AUGGCUUUCAAACAGGGUAAGUGGCUGUAA';
  const TYPES = [['silent', '침묵'], ['missense', '과오'], ['nonsense', '무의미(정지)'], ['frameshift', '틀이동'], ['inframe', '틀 유지 결실']];

  const STAGES = [
    { id: 1, n: '전사', tag: '연습판', lead: '주형 가닥을 고르고 mRNA 를 한 염기씩 붙입니다', par: 120, tone: ['#f2c04d', '#5a4a1c'], cards: ['c1'],
      orders: [
        { n: '유전자 ㉠ · 오른쪽으로 전사', gene: { dir: 'R', coding: 'ATGCCGTAC' }, tut: true, from: '12-19-bio-01', done: 'mRNA 5′-AUGCCGUAC-3′ 출하 · 주형은 아래 가닥',
          steps: [
            { id: 's1a', kind: 'strand', q: '어느 가닥이 주형인가요?', guide: '① 전사는 → 쪽으로 갑니다. ② RNA 중합효소는 주형을 3′→5′ 로 읽습니다. ③ → 쪽으로 3′ 에서 5′ 로 가는 가닥을 누르세요.', hint: '→ 쪽으로 따라가며 3′ 에서 5′ 로 가는 가닥이 주형입니다.' },
            { id: 's1b', kind: 'build', q: '중합효소 밑의 주형 염기와 짝인 RNA 염기를 붙이세요', guide: '주형 A → U · T → A · G → C · C → G. 새 염기는 RNA 의 3′ 끝(–\u2060OH)에만 붙어 RNA 가 5′→3′ 로 자랍니다.', hint: 'RNA 에는 T 가 없습니다. 주형 A 의 짝은 U 입니다.' },
            { id: 's1c', kind: 'pick', q: '출하 꼬리표: 이 mRNA 를 바르게 적은 것은?', guide: 'mRNA 는 비주형(위) 가닥과 같은 서열이고 T 만 U 입니다. +1 쪽이 5′ 끝입니다.', hint: '위 가닥(비주형)을 5′ 부터 읽고 T 만 U 로 바꿉니다.',
              opts: [{ t: '5′-AUGCCGUAC-3′', ok: true }, { t: '5′-GUACGGCAU-3′', trap: 'tpl53', why: '주형 가닥을 5′→3′ 로 읽고 T 만 U 로 바꾼 것입니다. mRNA 는 주형의 짝이라 비주형 가닥과 같습니다.' }, { t: '5′-UACGGCAUG-3′', trap: 'tplShown', why: '주형 가닥을 보이는 차례대로 옮기고 T 만 U 로 바꾼 것입니다. 주형을 그대로 옮기면 안 됩니다.' }, { t: '3′-AUGCCGUAC-5′', trap: 'flip', why: '글자는 같지만 방향 표시가 거꾸로입니다. mRNA 는 +1 쪽이 5′ 끝입니다.' }] },
          ] },
        { n: '유전자 ㉡ · 왼쪽으로 전사', gene: { dir: 'L', coding: 'GCATTC' }, done: 'mRNA 5′-GCAUUC-3′ 출하 · 왼쪽으로 자라도 5′→3′',
          steps: [
            { id: 's1d', kind: 'strand', q: '이번에는 ← 쪽으로 전사합니다. 주형은?', guide: '프로모터가 오른쪽에 있어 ← 쪽으로 갑니다. 화살표 없이 해 봅니다.', hint: '← 쪽으로 따라가며 3′ 에서 5′ 로 가는 가닥이 주형입니다. 위 가닥은 오른쪽 끝이 3′ 입니다.' },
            { id: 's1e', kind: 'build', q: '← 쪽으로 RNA 를 붙이세요', guide: 'RNA 는 오른쪽이 5′ 입니다. 왼쪽으로 자라도 5′→3′ 입니다.', hint: '주형 C → G · G → C · T → A · A → U.' },
            { id: 's1f', kind: 'pick', q: '출하 꼬리표: 이 mRNA 를 바르게 적은 것은?', guide: '', hint: '비주형(아래) 가닥을 그 5′ 끝(오른쪽)부터 읽고 T 만 U 로 바꿉니다.',
              opts: [{ t: '5′-CUUACG-3′', trap: 'rnaShown', why: 'RNA 를 화면 왼쪽부터 읽었습니다. 왼쪽이 3′ 끝이라 이것은 3′→5′ 차례입니다.' }, { t: '5′-GCAUUC-3′', ok: true }, { t: '5′-GAAUGC-3′', trap: 'tpl53', why: '주형(위) 가닥을 5′→3′ 로 읽고 T 만 U 로 바꾼 것입니다.' }, { t: '3′-GCAUUC-5′', trap: 'flip', why: '글자는 같지만 방향이 거꾸로입니다. 처음 만든 +1 쪽이 5′ 끝입니다.' }] },
          ] },
      ] },

    { id: 2, n: '스플라이싱', lead: '인트론을 잘라 내고, 망가진 자리를 겔로 읽습니다', par: 90, tone: ['#7fd0a0', '#1d4a36'], cards: ['c2'],
      orders: [
        { n: '인트론 잘라 내기', from: '스플라이싱 규칙', done: 'E1 + E2 + E3 = 100 + 60 + 140 = 300 nt',
          segs: [{ a: 'AUGGCU', z: 'CAG', len: 100, n: 'E1' }, { a: 'GUAAGU', z: 'UUUCAG', len: 90, n: '인트론 1', intron: true }, { a: 'GCAUCC', z: 'AAG', len: 60, n: 'E2' }, { a: 'GUGAGU', z: 'CCCUAG', len: 120, n: '인트론 2', intron: true }, { a: 'GUACCC', z: 'CUGUAA', len: 140, n: 'E3' }],
          steps: [{ id: 's2a', kind: 'segs', q: '인트론 둘을 골라 누르고 「자르기」', hint: '인트론은 5′ 끝이 GU, 3′ 끝이 AG 입니다. 두 끝이 다 맞아야 합니다.' }] },
        { n: '환자 1 · 인트론 2 의 GU → AU', from: '12-19-bio-03', fig: 'splice', done: 'E2 를 건너뛴 240 nt · 코돈 20개만 빠지고 틀 유지',
          steps: [
            { id: 's2b', kind: 'pick', q: 'E1 처음과 E3 끝에 프라이머를 두고 RT-PCR 했습니다. 주 산물은?', hint: '인트론 2 의 5′ 끝 GU 는 E2 를 떼어 내는 공여 자리입니다. 공여 자리가 깨지면 대개 그 엑손을 건너뜁니다.',
              opts: [{ t: '300 nt', v: 300, why: '인트론 끝의 GU 는 스플라이싱 신호라 바뀌면 결과가 달라집니다.' }, { t: '240 nt', v: 240, ok: true }, { t: '160 nt', v: 160, why: '깨진 것은 E2 의 공여 자리입니다. E3 는 그대로 남습니다.' }, { t: '200 nt', v: 200, why: '인트론 1 의 GU(E1 의 공여 자리)는 멀쩡합니다. E1 은 남습니다.' }] },
            { id: 's2c', kind: 'pick', q: 'E2(60 nt)가 빠지면 읽기틀은?', hint: '빠진 길이를 3 으로 나눠 봅니다.',
              opts: [{ t: '유지된다 · 코돈 20개만 빠짐', ok: true }, { t: '밀린다 · 뒤가 모두 바뀜', why: '60 ÷ 3 = 20 으로 나머지가 0 입니다. 코돈 20개만 빠지고 틀은 그대로입니다.' }] },
          ] },
        { n: '환자 2 · 띠가 길어졌다', from: '겔 판독', fig: 'gel2', band: 390, done: '390 = 300 + 90 · 인트론 1 이 남았다',
          steps: [{ id: 's2d', kind: 'pick', q: '같은 RT-PCR 에서 390 nt 띠가 나왔습니다. 무슨 일일까요?', hint: '390 − 300 = 90. 길이가 90 인 조각을 찾습니다.',
            opts: [{ t: '인트론 1(90 nt)이 남았다', ok: true }, { t: '인트론 2(120 nt)가 남았다', why: '그러면 300 + 120 = 420 nt 입니다.' }, { t: 'E2 를 건너뛰었다', why: '그러면 300 − 60 = 240 nt 로 짧아집니다.' }] }] },
      ] },

    { id: 3, n: '번역', lead: '첫 AUG 부터 세 칸씩 읽고 종결 코돈에서 멈춥니다', par: 90, tone: ['#58a6e8', '#1c3352'], cards: ['c3'],
      orders: [
        { n: 'mRNA ㉠', rna: 'CCAUGGCUAAAUGCCCUUGAGCA', from: '12-16-bio-pm-05', done: 'Met-Ala-Lys-Cys-Pro · 아미노산 5개',
          steps: [
            { id: 's3a', kind: 'codon', want: 'start', q: '리보솜이 시작할 개시 코돈을 누르세요', hint: '5′ 끝(왼쪽)부터 처음 나오는 AUG 입니다.' },
            { id: 's3b', kind: 'codon', want: 'stop', q: '세 칸씩 읽다가 멈출 종결 코돈을 누르세요', hint: '나뉜 칸 안에서 UAA · UAG · UGA 를 찾습니다. 칸에 걸친 것은 세지 않습니다.' },
            { id: 's3c', kind: 'pick', q: '만들어지는 폴리펩타이드의 아미노산 수는?', hint: '개시 코돈 AUG 도 Met 를 넣고, 종결 코돈은 아무것도 넣지 않습니다.',
              opts: [{ t: '4개', v: 4, why: '개시 코돈 AUG 도 Met 를 넣습니다. 가운데 칸에 걸친 AUG 부터 센 것도 아닌지 봅니다.' }, { t: '5개', v: 5, ok: true }, { t: '6개', v: 6, why: '종결 코돈 UGA 에는 아미노산이 없습니다. 코돈 여섯에 아미노산 다섯입니다.' }] },
          ] },
        { n: 'mRNA ㉡', rna: 'GAUGUUAAGCUAGC', from: '틀에 걸친 종결 코돈', done: 'Met-Leu-Ser · 아미노산 3개',
          steps: [
            { id: 's3d', kind: 'codon', want: 'start', q: '개시 코돈을 누르세요', hint: '5′ 끝부터 처음 나오는 AUG 입니다.' },
            { id: 's3e', kind: 'codon', want: 'stop', q: '종결 코돈을 누르세요', hint: 'UAA 처럼 보여도 칸에 걸쳐 있으면 읽지 않습니다.' },
            { id: 's3f', kind: 'pick', q: '코돈표로 둘째 코돈 UUA 를 읽으면?', hint: '코돈표(X)를 펴서 첫 글자 U · 둘째 글자 U 칸에서 셋째 A 를 찾습니다.',
              opts: [{ t: 'Leu(류신)', ok: true }, { t: 'Phe(페닐알라닌)', why: 'Phe 는 UUU · UUC 입니다. UUA · UUG 는 Leu 입니다.' }, { t: 'Ile(아이소류신)', why: 'Ile 는 첫 글자가 A 인 AUU · AUC · AUA 입니다.' }] },
            { id: 's3g', kind: 'pick', q: '아미노산 수는?', hint: '개시 코돈부터 종결 코돈 앞까지 셉니다.',
              opts: [{ t: '2개', v: 2, why: '칸에 걸친 UAA 는 읽지 않습니다. 틀 안의 종결은 UAG 이고 그 앞이 AUG UUA AGC 셋입니다.' }, { t: '3개', v: 3, ok: true }, { t: '4개', v: 4, why: '종결 코돈 UAG 는 아미노산을 넣지 않습니다.' }] },
          ] },
      ] },

    { id: 4, n: '돌연변이 실험실', lead: '돌연변이를 넣고 단백질 길이와 겔의 띠를 맞힙니다', par: 150, tone: ['#e0564a', '#4a1f1c'], cards: ['c4'],
      orders: [
        { n: '돌연변이 기계', from: '돌연변이 판독', lab: true, done: '길이 그대로 = 침묵 · 과오 · 짧아짐 = 무의미 · 틀이동 · 하나만 빠짐 = 3의 배수 결실',
          steps: [
            { id: 's4a', kind: 'mut', m: { at: 17, to: 'A' }, q: '17번째 염기 G → A. 무슨 돌연변이인가요?', hint: '코돈표(X)로 바뀐 코돈의 아미노산을 봅니다.' },
            { id: 's4b', kind: 'mut', m: { at: 6, to: 'C' }, q: '6번째 염기 U → C. 무슨 돌연변이인가요?', hint: '코돈의 셋째 자리는 바뀌어도 같은 아미노산인 일이 많습니다.' },
            { id: 's4c', kind: 'mut', m: { at: 13, to: 'U' }, q: '13번째 염기 C → U. 무슨 돌연변이인가요?', hint: '바뀐 코돈이 UAA · UAG · UGA 가운데 하나인지 봅니다.' },
            { id: 's4d', kind: 'mut', m: { ins: 9, b: 'G' }, q: '9번째 염기 뒤에 G 하나가 끼었습니다', hint: '끼어든 길이를 3 으로 나눠 봅니다.' },
            { id: 's4e', kind: 'mut', m: { del: 7, n: 3 }, q: '7 ~ 9번째 염기 셋(UUC)이 빠졌습니다', hint: '빠진 길이가 3 의 배수면 틀은 그대로입니다.' },
          ] },
        { n: '웨스턴 블롯 읽기', from: '12-16-bio-11', fig: 'blot', done: 'A 과오 · B 무의미(정지) · C 침묵',
          lanes: [{ n: '야생형', kda: 60, act: true }, { n: 'A', kda: 60, act: false }, { n: 'B', kda: 22, act: false }, { n: 'C', kda: 60, act: true }],
          steps: [
            { id: 's4f', kind: 'pick', lane: 1, q: 'A: 60 kDa 띠 · 활성 없음', hint: '크기가 그대로면 아미노산 하나가 바뀌었거나 그대로입니다.',
              opts: [{ t: '과오', ok: true }, { t: '틀이동', why: '틀이 밀리면 대개 곧 종결 코돈을 만나 띠가 짧아집니다. 60 kDa 그대로면 과오입니다.' }, { t: '무의미(정지)', why: '일찍 끝나면 띠가 짧아집니다. A 는 60 kDa 그대로입니다.' }, { t: '침묵', why: '침묵이면 활성이 남습니다. A 는 활성이 없습니다.' }] },
            { id: 's4g', kind: 'pick', lane: 2, q: 'B: 22 kDa 띠 · 활성 없음', hint: '띠가 짧아졌습니다.',
              opts: [{ t: '침묵', why: '침묵이면 띠가 60 kDa 그대로입니다.' }, { t: '무의미(정지)', ok: true }, { t: '과오', why: '과오는 아미노산 하나만 바뀌어 띠 크기가 같습니다.' }] },
            { id: 's4h', kind: 'pick', lane: 3, q: 'C: 60 kDa 띠 · 활성 정상', hint: '크기도 활성도 그대로입니다.',
              opts: [{ t: '과오', why: '과오라도 활성이 남을 수는 있지만, 크기와 활성이 모두 그대로면 침묵이 가장 알맞습니다.' }, { t: '무의미(정지)', why: '일찍 끝나면 띠가 짧아집니다.' }, { t: '침묵', ok: true }] },
          ] },
        { n: 'CFTR ΔF508', from: '12-19-bio-08', fig: 'cftr', done: '틀은 그대로 · 잘못 접혀 소포체에서 분해 → 막의 CFTR 이 줄어든다',
          steps: [{ id: 's4i', kind: 'pick', q: '암호화 부위에서 연속된 3 bp 가 빠졌습니다(ΔF508). 환자 세포의 CFTR 은?', hint: '3 bp = 코돈 하나. 틀은 그대로인데 단백질이 제대로 접히는지가 남습니다.',
            opts: [{ t: '틀이 밀려 508번 뒤가 모두 바뀐다', why: '3 ÷ 3 = 1 이라 틀은 그대로입니다. Phe 하나만 빠집니다.' }, { t: 'Phe 하나만 빠지지만 잘못 접혀 소포체에서 분해된다', ok: true }, { t: '막까지는 가서 이온을 거꾸로 나른다', why: '잘못 접힌 CFTR 은 소포체의 품질 관리에 걸려 막까지 가지 못합니다.' }, { t: '조기 종결로 짧은 단백질이 분비된다', why: '3 bp 결실은 종결 코돈을 만들지 않고 틀도 지킵니다.' }] }] },
      ] },

    { id: 5, n: '고급 작업', tag: '선택', lead: '워블 · 억제 tRNA · RNA 편집 · 전사 종결 · 사슬 끝', par: 120, tone: ['#c9a0dc', '#3a2450'], cards: ['c5', 'c6'],
      orders: [
        { n: '이노신 워블', from: '12-19-bio-06', fig: 'wobble', anti: 'UAI', done: 'tRNA 하나가 AUU · AUC · AUA 를 읽는다',
          steps: [{ id: 's5a', kind: 'multi', q: '안티코돈 3′-UAI-5′ 인 tRNA^Ile 하나가 읽는 코돈을 모두 고르세요', hint: '코돈 셋째(3′) 자리가 안티코돈 첫째(5′) 자리 I 와 마주 봅니다. I 는 U · C · A 와 짝을 짓습니다.',
            codons: ['AUU', 'AUC', 'AUA', 'AUG'] }] },
        { n: '억제 tRNA', from: '종결 코돈 읽기', fig: 'supp', mut: { at: 13, to: 'U' }, sup: { anti: 'AUC', aa: 'Y' }, done: 'UAG 자리에 Tyr · 아미노산 9개 그대로',
          steps: [{ id: 's5b', kind: 'pick', q: '13번째 염기 C → U 로 다섯째 코돈이 UAG 가 된 유전자입니다. 안티코돈이 3′-AUC-5′ 로 바뀐 tRNA^Tyr 가 있는 세포에서는?', hint: '안티코돈 3′-AUC-5′ 는 코돈 5′-UAG-3′ 와 짝을 짓습니다.',
            opts: [{ t: '그래도 넷째에서 끝난 짧은 단백질만 생긴다', why: '이 tRNA 는 UAG 와 짝을 지어 Tyr 을 넣으므로 끝까지 이어 만들 수 있습니다.' }, { t: 'UAG 자리에 Tyr 이 들어가 끝까지 만든다', ok: true }, { t: '모든 Tyr 코돈(UAU · UAC)에서 멈춘다', why: '바뀐 tRNA 는 UAG 를 읽을 뿐 다른 코돈을 종결로 바꾸지 않습니다.' }] }] },
        { n: 'RNA 편집 · ApoB', from: '12-19-bio-05', fig: 'edit', done: '편집이 없으면 CAA 그대로 → 소장도 ApoB-100',
          steps: [{ id: 's5c', kind: 'pick', q: '소장에서 APOBEC-1(시티딘 탈아미노화효소)을 없앤 생쥐는?', hint: 'DNA 는 간과 소장이 같습니다. 소장에서 mRNA 의 CAA 를 UAA 로 바꾸는 것이 APOBEC-1 입니다.',
            opts: [{ t: '소장도 ApoB-100 을 만든다', ok: true }, { t: '간이 ApoB-48 을 만든다', why: '간에는 원래 이 편집이 거의 없어 그대로 ApoB-100 입니다.' }, { t: '소장 DNA 가 이미 잘려 있어 ApoB-48 그대로', why: 'DNA 는 간과 같습니다. 짧아지는 것은 mRNA 의 C 하나가 U 로 바뀌기 때문입니다.' }, { t: '스플라이싱이 바뀌어 ApoB-48 크기가 된다', why: '스플라이싱이 아니라 염기 하나의 화학적 변환(C → U)입니다.' }] }] },
        { n: '전사 끝내기', from: '내재적 종결', fig: 'term', done: 'GC 머리핀 + U 연속 → 중합효소가 떨어진다',
          steps: [{ id: 's5d', kind: 'pick', q: '세균의 RNA 중합효소를 로(ρ) 인자 없이 떼어 내는 RNA 3′ 끝은?', hint: 'RNA 가 제 몸으로 머리핀을 세우고, 바로 뒤의 약한 U · A 짝이 풀려야 떨어집니다.',
            opts: [{ t: '가 · GC 머리핀 + U 연속', ok: true }, { t: '나 · GC 머리핀만', why: '머리핀만으로는 잠깐 멈출 뿐 잘 떨어지지 않습니다. 뒤에 U 가 이어져야 합니다.' }, { t: '다 · U 연속만', why: '머리핀이 없으면 멈추지 않고 지나갑니다.' }] }] },
        { n: 'DNA 중합효소 · AZT', from: '12-18-bio-17', fig: 'chain', done: '3′–OH 가 없으면 사슬이 끝난다',
          steps: [
            { id: 's5e', kind: 'pick', q: 'DNA 중합효소가 새 뉴클레오타이드를 붙이는 곳은?', hint: '새 가닥은 5′→3′ 로만 자랍니다. 그래서 프라이머가 필요합니다.',
              opts: [{ t: '프라이머의 3′–OH 끝', ok: true }, { t: '프라이머의 5′ 인산 끝', why: 'DNA 중합효소는 5′ 끝에는 붙이지 못합니다. 새 가닥은 5′→3′ 로만 자랍니다.' }, { t: '프라이머 없이 아무 곳', why: 'DNA 중합효소는 처음 사슬을 열지 못해 3′–OH 를 줄 프라이머가 필요합니다.' }] },
            { id: 's5f', kind: 'pick', q: 'AZT 는 3′ 자리에 –OH 대신 –N₃ 가 있는 티미딘 유사체입니다. HIV 를 막는 원리는?', hint: '사슬에 들어간 뒤 다음 것을 붙일 3′–OH 가 있나요?',
              opts: [{ t: '역전사효소의 활성 자리를 영구히 부순다', why: 'AZT 는 효소를 부수지 않습니다. 사슬에 들어가 3′–OH 가 없어 다음 결합을 못 만듭니다.' }, { t: '사슬에 들어간 뒤 다음 결합을 못 만들어 끝난다', ok: true }, { t: '바이러스 RNA 를 잘라 버린다', why: 'AZT 는 핵산을 자르지 않습니다. 3′–OH 가 없어 사슬이 끝납니다.' }] },
          ] },
      ] },
  ];

  // 핵심직관 카드: 지름길 한 줄(대비형) + 헷갈리는 같은 계열의 비교표(헷갈리는 것 · 가르는 기준 · 정답 쪽 신호)
  const CARDS = {
    c1: { stage: 1, n: '주형과 mRNA', line: '주형을 옮겨 적으면 ×, 비주형에서 T→U 면 ○',
      rows: [['주형 vs 비주형(암호) 가닥', '전사 방향으로 3′→5′ 인가', 'mRNA = 비주형 서열, T 만 U'], ['읽는 방향 vs 만드는 방향', '주형은 3′→5′ 로 읽는다', 'RNA 는 5′→3′ 로 자란다'], ['RNA 중합효소 vs DNA 중합효소', '프라이머가 필요한가', 'RNA 중합효소는 프라이머 없이 시작']] },
    c2: { stage: 2, n: '잘라 잇기와 길이', line: '빠진 길이가 3의 배수면 틀 유지 ○, 아니면 ×',
      rows: [['공여 자리 vs 수용 자리', '인트론의 5′ 끝 GU vs 3′ 끝 AG', '인트론 = 5′-GU…AG-3′'], ['엑손 건너뛰기 vs 인트론 남음', '띠가 짧아지나, 길어지나', '공여 GU 가 깨지면 대개 그 엑손을 건너뜀'], ['틀 유지 vs 틀이동', '빠지거나 더해진 길이 ÷ 3', '60 ÷ 3 = 20 → 틀 유지']] },
    c3: { stage: 3, n: '세 칸씩 읽기', line: '5′ 첫 AUG 부터 세 칸씩 ○, 칸에 걸친 코돈 ×',
      rows: [['개시 AUG vs 가운데 AUG', '5′ 쪽 첫 AUG 인가', '첫 AUG 가 틀을 정한다'], ['틀 안의 종결 vs 칸에 걸친 UAA', '세 칸 틀에 맞나', '틀에 걸친 것은 읽지 않는다'], ['코돈 수 vs 아미노산 수', '종결 코돈도 셌나', '코돈 여섯 = 아미노산 다섯']] },
    c4: { stage: 4, n: '돌연변이 판독', line: '띠가 같으면 과오·침묵 ○, 틀이동 ×',
      rows: [['침묵 vs 과오', '띠 같음 · 활성 ○ vs ×', '60 kDa 에 활성 없음 = 과오'], ['무의미(정지)', '띠가 짧아짐', '22 kDa = 일찍 끝남'], ['틀이동 vs 3의 배수 결실', '빠진 길이 ÷ 3 의 나머지', '3 bp = 아미노산 하나만 빠짐'], ['ΔF508', '틀은 그대로, 접힘이 틀림', '소포체에서 분해 → 막에 없음']] },
    c5: { stage: 5, n: '읽는 법이 바뀌는 셋', line: '이노신은 U·C·A 와 짝 ○, G 와는 ×',
      rows: [['워블', '코돈 셋째 ↔ 안티코돈 5′ 첫째', 'I: U·C·A · G: U·C · U: A·G'], ['억제 tRNA', '안티코돈이 종결 코돈과 짝', '3′-AUC-5′ tRNA^Tyr → UAG 에 Tyr'], ['RNA 편집', 'DNA 같고 mRNA 염기 하나만', 'APOBEC-1: CAA → UAA → ApoB-48']] },
    c6: { stage: 5, n: '끝내는 셋', line: '3′–OH 가 있으면 이어 붙임 ○, AZT 끝이면 ×',
      rows: [['전사 종결(내재적)', 'RNA 의 GC 머리핀 + U 연속', '머리핀 뒤 약한 U·A 짝이 풀림'], ['번역 종결', 'UAA · UAG · UGA 에 맞는 tRNA 없음', '방출 인자가 붙는다'], ['복제 사슬 끝(AZT · ddNTP)', '3′–OH 가 있나', '없으면 다음 결합 ×']] },
  };

  root.DATA = { BASES, ONE, AA, CODE, PROM, LAB, TYPES, STAGES, CARDS };
  if (typeof module !== 'undefined') module.exports = root.DATA;
})(typeof window !== 'undefined' ? window : globalThis);
