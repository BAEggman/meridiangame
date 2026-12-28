/* 콩팥 물꼬지기 — 자료. 줄(구간)과 수송체의 짝 · 호르몬과 약의 표적 · 여섯 판의 물결.
   사실은 모두 생물 덱 「44 배설계」 카드(와 내분비 · 수송 단원의 호르몬 카드)에 있는 것만 쓴다. 숫자(값 · 빠르기)는 놀이를 위해 정한 것이다. */
const DATA = (() => {
  'use strict';
  // 줄. 콩팥 단위가 흐르는 차례. water 물이 지나가는가 · pump 펌프를 세울 수 있는가
  const SEG = {
    p: { n: '근위세뇨관', s: '근위', water: 1, pump: 1, hint: '앞부분 · 뒷부분' },
    dl: { n: '헨레고리 하행각', s: '하행각', water: 1, pump: 0, hint: '물만 지나간다' },
    tal: { n: '굵은 상행각', s: '상행각', water: 0, pump: 1, hint: '물이 못 지나간다' },
    dct: { n: '초기 원위세뇨관', s: '원위', water: 0, pump: 1, hint: '물이 못 지나간다' },
    pc: { n: '집합관 주세포', s: '집합관', water: 1, pump: 1, hint: '호르몬이 듣는 곳' },
  };
  const ORDER = ['p', 'dl', 'tal', 'dct', 'pc'], COLS = 8, HALF = COLS / 2;
  // 수송체(카드). home 세울 수 있는 줄 · zone 근위세뇨관의 앞(a) · 뒤(b) · cost 값(Na⁺ 기울기) · re 다시 쓸 때까지 초 · cyc 하나 건지고 쉬는 초 · takes 건지는 것
  //   mem 막 · where 집을 글로 · does 하는 일 한 줄 · bad 틀린 줄에 놓았을 때 그 줄에서 보여 줄 사실
  const dilute = { tal: '굵은 상행각은 물이 못 지나가는 희석 분절입니다', dct: '초기 원위세뇨관도 물이 못 지나가는 희석 분절입니다' };
  const T = {
    pump: { n: 'Na⁺/K⁺ 펌프', s: '펌프', home: ['p', 'tal', 'dct', 'pc'], cost: 50, re: 4, make: 25, every: 12, mem: '기저외측막', where: '근위세뇨관 · 굵은 상행각 · 초기 원위세뇨관 · 집합관 주세포의 기저외측막', does: '세포 안 Na⁺을 낮게 지켜 Na⁺ 기울기를 만든다. 이 기울기가 2차 능동수송을 돌린다',
      bad: { dl: '하행각은 펌프 없이 삼투로 물만 내보냅니다. NaCl은 못 지나갑니다' } },
    sglt2: { n: 'SGLT2', home: ['p'], zone: 'a', cost: 75, re: 5, cyc: 1.7, takes: ['glu'], na: 1, mem: '관강막', where: '근위세뇨관 앞부분 · 관강막', does: 'Na⁺ 1 : 포도당 1. 저친화 · 고용량이라 포도당의 대부분을 여기서 건진다',
      bad: { p: 'SGLT2는 근위세뇨관 앞부분입니다. 뒷부분은 SGLT1' } },
    sglt1: { n: 'SGLT1', home: ['p'], zone: 'b', cost: 50, re: 5, cyc: 2.4, wide: 1, takes: ['glu'], na: 1, mem: '관강막', where: '근위세뇨관 뒷부분 · 관강막', does: 'Na⁺ 2 : 포도당 1. 고친화 · 저용량이라 앞에서 놓친 포도당을 마저 건진다',
      bad: { p: 'SGLT1은 근위세뇨관 뒷부분입니다. 앞부분은 SGLT2' } },
    nhe3: { n: 'NHE3', home: ['p'], cost: 75, re: 5, cyc: 1.7, takes: ['hco3'], na: 1, mem: '관강막', where: '근위세뇨관 · 관강막', does: 'Na⁺을 들이고 H⁺을 내보낸다. 내보낸 H⁺이 HCO₃⁻을 되찾게 한다' },
    napi: { n: 'Na⁺-인산 공동수송체', s: '인산 수송체', home: ['p'], cost: 50, re: 5, cyc: 1.9, takes: ['pi'], na: 1, mem: '관강막', where: '근위세뇨관 · 관강막', does: '인산을 Na⁺과 함께 들인다. PTH가 오면 줄어든다' },
    aqp1: { n: 'AQP1', home: ['p', 'dl'], cost: 50, re: 4, cyc: 1.2, takes: ['h2o'], mem: '관강막', where: '근위세뇨관 · 헨레고리 하행각', does: '늘 열려 있는 물 통로. 근위세뇨관에서는 건진 용질을 따라, 하행각에서는 속질의 소금에 끌려 물이 나간다',
      bad: Object.assign({ pc: '집합관의 물 통로는 ADH가 꽂아 주는 AQP2입니다. AQP1은 근위세뇨관과 하행각' }, dilute) },
    nkcc2: { n: 'NKCC2', home: ['tal'], cost: 100, re: 6, cyc: 1.5, takes: ['na'], na: 1, mem: '관강막', where: '굵은 상행각 · 관강막', does: 'Na⁺ 1 · K⁺ 1 · Cl⁻ 2를 함께 들인다. 물은 두고 소금만 건져 속질을 짜게 만든다',
      bad: { dct: '초기 원위세뇨관은 NCC(Na⁺ · Cl⁻)입니다. NKCC2는 굵은 상행각', dl: '하행각은 NaCl이 못 지나갑니다. NKCC2는 굵은 상행각', pc: '집합관 주세포의 Na⁺ 길은 ENaC입니다. NKCC2는 굵은 상행각' } },
    romk: { n: 'ROMK', home: ['tal', 'pc'], cost: 50, re: 5, cyc: 1.5, takes: [], mem: '관강막', where: '굵은 상행각 · 집합관 주세포의 관강막', does: 'K⁺을 관강으로 내보낸다. 굵은 상행각에서는 NKCC2가 쓸 K⁺을 되돌려 주고, 주세포에서는 K⁺을 분비한다' },
    ncc: { n: 'NCC', home: ['dct'], cost: 75, re: 5, cyc: 1.5, takes: ['na'], na: 1, mem: '관강막', where: '초기 원위세뇨관 · 관강막', does: 'Na⁺ 1 · Cl⁻ 1을 함께 들인다',
      bad: { tal: '굵은 상행각은 NKCC2(Na⁺ · K⁺ · 2Cl⁻)입니다. NCC는 초기 원위세뇨관', pc: '집합관 주세포의 Na⁺ 길은 ENaC입니다. NCC는 초기 원위세뇨관' } },
    enac: { n: 'ENaC', home: ['pc'], cost: 75, re: 5, cyc: 1.5, takes: ['na'], na: 1, mem: '관강막', where: '집합관 주세포 · 관강막', does: 'Na⁺이 지나는 통로. Na⁺이 들어오면 관강이 음전하를 띠어 K⁺ 분비를 돕는다',
      bad: { dct: '초기 원위세뇨관은 NCC입니다. ENaC는 집합관 주세포', tal: '굵은 상행각은 NKCC2입니다. ENaC는 집합관 주세포' } },
    aqp2: { n: 'AQP2', home: ['pc'], cost: 75, re: 5, cyc: 1.1, takes: ['h2o'], mem: '관강막', where: '집합관 주세포 · 관강막', does: 'ADH가 와야 관강막에 꽂히는 물 통로. 속질이 짤수록 물을 잘 건진다',
      bad: Object.assign({ p: 'AQP2는 ADH가 집합관 주세포에 꽂는 통로입니다. 근위세뇨관은 AQP1', dl: 'AQP2는 ADH가 집합관 주세포에 꽂는 통로입니다. 하행각은 AQP1' }, dilute) },
  };
  // 그 줄(과 칸)이 이 수송체의 집인가. 근위세뇨관은 들어오는 쪽 네 칸이 앞부분
  const fits = (id, seg, col) => T[id].home.includes(seg) && (!T[id].zone || seg !== 'p' || (T[id].zone === 'a') === (col < HALF));
  const whyNot = (id, seg) => (T[id].bad && T[id].bad[seg]) || `${T[id].n}의 자리는 ${T[id].where}입니다`;
  // 떠내려오는 것. hurt 오줌으로 샜을 때(K⁺은 핏줄에 남았을 때) 잃는 체액
  const ITEM = {
    glu: { n: '포도당', hurt: 5 }, hco3: { n: 'HCO₃⁻', hurt: 4 }, pi: { n: '인산', hurt: 3 }, h2o: { n: '물', hurt: 3 },
    na: { n: 'Na⁺', hurt: 4 }, ca: { n: 'Ca²⁺', hurt: 3 }, k: { n: 'K⁺', hurt: 5, vein: 1 },
  };
  // 한 줄을 다 지나면 어디로 가나(그 줄이 판에 있을 때만). 없으면 오줌
  const NEXT = { h2o: { p: 'dl', dl: 'pc' }, na: { tal: 'dct', dct: 'pc' }, ca: { tal: 'dct' } };
  // 호르몬. hit 듣는 줄 · dur 듣는 초 · cool 다시 쓸 때까지 초 · when 언제 나오나
  const HORM = {
    ang: { n: '안지오텐신 II', s: 'Ang II', hit: ['p'], dur: 14, cool: 26, c: '#d9903a', does: '근위세뇨관의 Na⁺ 재흡수를 늘린다', when: '혈압이 떨어져 레닌이 나올 때',
      bad: { pc: '집합관 주세포에 듣는 것은 알도스테론과 ADH입니다. 안지오텐신 II는 근위세뇨관' } },
    pth: { n: 'PTH', hit: ['dct'], dur: 14, cool: 24, c: '#8a6ad8', does: '초기 원위세뇨관의 Ca²⁺ 재흡수를 늘린다. 근위세뇨관에서는 인산 재흡수를 줄인다', when: '혈중 Ca²⁺이 낮을 때',
      bad: { p: 'PTH는 근위세뇨관에서 인산 재흡수를 줄입니다. Ca²⁺ 재흡수를 늘리는 곳은 초기 원위세뇨관', tal: '굵은 상행각의 Ca²⁺은 관강 양전위에 밀려 세포 사이로 지나갑니다. PTH는 초기 원위세뇨관' } },
    ald: { n: '알도스테론', hit: ['pc'], dur: 16, cool: 28, c: '#c9483a', does: '주세포의 ENaC와 Na⁺/K⁺ 펌프를 늘려 Na⁺ 재흡수와 K⁺ 분비를 늘린다', when: '안지오텐신 II가 늘 때 · 혈중 K⁺이 높을 때',
      bad: { p: '근위세뇨관의 Na⁺ 재흡수를 늘리는 것은 안지오텐신 II입니다. 알도스테론은 집합관 주세포' } },
    adh: { n: 'ADH', hit: ['pc'], dur: 16, cool: 26, c: '#3a8fd9', does: '주세포 관강막에 AQP2를 꽂아 물을 건진다. 내수질 집합관의 요소 투과성도 높인다', when: '혈장 삼투농도가 높을 때 · 유효순환혈량이 줄 때',
      bad: { dl: '하행각은 ADH 없이도 AQP1으로 물이 나갑니다. ADH는 집합관 주세포', p: '근위세뇨관은 ADH 없이도 AQP1으로 물이 나갑니다. ADH는 집합관 주세포' } },
  };
  const hormNot = (h, seg) => (HORM[h].bad && HORM[h].bad[seg]) || `${HORM[h].n}이 듣는 곳은 ${HORM[h].hit.map(s => SEG[s].n).join(' · ')}입니다`;
  // 약(방해꾼). 제 줄을 따라 떠내려가며 표적을 잠근다
  const DRUG = {
    sglt2i: { n: 'SGLT2 억제제', hit: 'sglt2', seg: 'p', tip: 'SGLT2가 막히면 포도당이 오줌으로 나갑니다(요당)' },
    loop: { n: '푸로세미드', sub: '루프 이뇨제', hit: 'nkcc2', seg: 'tal', tip: 'NKCC2가 막히면 NaCl이 새고 속질이 싱거워져 물도 못 건집니다' },
    thz: { n: '티아지드', sub: '이뇨제', hit: 'ncc', seg: 'dct', tip: 'NCC가 막히면 NaCl이 오줌으로 나갑니다' },
    ksp: { n: 'K⁺ 보존성 이뇨제', hit: 'enac', seg: 'pc', tip: 'ENaC가 막히면 Na⁺ 재흡수와 거기 이어진 K⁺ 분비가 함께 줄어듭니다' },
  };
  // 몸 상태를 묻는 말. opts 고를 것(h: 호르몬 · 그 밖은 글) · a 답 · why 풀이 · fx 맞히면 받는 것(ready 그 호르몬을 바로 쓸 수 있다 · free 이번 물결에 새도 되는 것)
  const ASK = {
    ang: { key: 'q:ang', name: '혈압이 떨어짐 → 안지오텐신 II', q: '혈압이 떨어져 콩팥이 레닌을 냈습니다', line: '근위세뇨관의 Na⁺ 재흡수를 늘리는 것은?', opts: ['h:ang', 'h:adh', 'h:pth', 'h:anp'], a: 'h:ang', why: '레닌 → 안지오텐신 I → (ACE) → 안지오텐신 II. 안지오텐신 II는 근위세뇨관의 Na⁺ 재흡수를 늘리고 알도스테론도 부릅니다', fx: { ready: ['ang'] } },
    pth: { key: 'q:pth', name: '혈중 Ca²⁺↓ → PTH', q: '혈중 Ca²⁺이 낮아졌습니다', line: '어떤 호르몬이 나와 콩팥의 Ca²⁺ 재흡수를 늘릴까요?', opts: ['h:pth', 'h:ald', 'h:adh', '칼시토닌'], a: 'h:pth', why: 'PTH는 초기 원위세뇨관의 Ca²⁺ 재흡수를 늘리고, 근위세뇨관의 인산 재흡수는 줄입니다', fx: { ready: ['pth'] }, bad: { '칼시토닌': '칼시토닌은 혈중 Ca²⁺을 낮추는 쪽입니다' } },
    adh: { key: 'q:adh', name: '혈장 삼투농도↑ → ADH', q: '땀을 많이 흘려 혈장 삼투농도가 높아졌습니다', line: '어떤 호르몬이 나올까요?', opts: ['h:adh', 'h:ald', 'h:pth', 'h:anp'], a: 'h:adh', why: 'ADH 분비의 직접 자극은 혈장 삼투농도 증가와 유효순환혈량 감소입니다. 주세포 관강막에 AQP2를 꽂습니다', fx: { ready: ['adh'] } },
    ald: { key: 'q:ald', name: '혈중 K⁺↑ → 알도스테론', q: '혈중 K⁺이 높아졌습니다(고칼륨혈증)', line: '콩팥이 K⁺을 내보내도록 늘어나는 호르몬은?', opts: ['h:ald', 'h:adh', 'h:pth', 'h:ang'], a: 'h:ald', why: '알도스테론 분비의 자극은 안지오텐신 II 증가와 혈중 K⁺ 증가입니다. 주세포에서 Na⁺ 재흡수와 K⁺ 분비를 늘립니다', fx: { ready: ['ald'] } },
    anp: { key: 'q:anp', name: '체액 과다 → ANP', q: '체액이 넘쳐 심방이 늘어났습니다', line: '심방이 내는 호르몬과 그 일은?', opts: ['ANP · Na⁺과 물 배설을 늘린다', 'ADH · 물 재흡수를 늘린다', '알도스테론 · Na⁺ 재흡수를 늘린다', '안지오텐신 II · 혈관을 조인다'], a: 'ANP · Na⁺과 물 배설을 늘린다', why: 'ANP는 Na⁺ 재흡수와 RAAS를 억제해 Na⁺과 물의 배설을 늘립니다. 이번 물결에는 Na⁺과 물이 새도 체액이 줄지 않습니다', fx: { free: ['na', 'h2o'] } },
    bleed: { key: 'q:bleed', name: '대량 출혈 → ADH + RAAS', q: '피를 많이 흘렸습니다', line: '혈압과 유효순환혈량을 되찾으려고 켜지는 것은?', opts: ['ADH와 RAAS가 함께', 'ADH만', 'ANP', 'PTH'], a: 'ADH와 RAAS가 함께', why: '대량 출혈에서는 ADH와 RAAS(레닌 → 안지오텐신 II → 알도스테론)가 함께 켜져 물과 Na⁺을 붙잡습니다', fx: { ready: ['adh', 'ald', 'ang'] } },
  };
  // 판. lanes 줄 · bag 카드 · horm 호르몬 · pow 처음 Na⁺ 기울기 · salt 처음 속질 소금(0 ~ 1) · wait 물결 사이 초
  //   waves[i] = { flow: [[줄, 무엇, 몇, 사이 초, 늦춤 초] …], drug: 약, ask: 물음, say: 물결 이름 }
  const STAGES = [
    { id: 1, n: '근위세뇨관 앞뒤', tag: '한 줄 · 포도당', lanes: ['p'], bag: ['pump', 'sglt2', 'sglt1'], horm: [], pow: 125, wait: 12,
      lead: '포도당은 근위세뇨관에서 거의 다 되찾습니다. 놓치면 오줌으로 나갑니다',
      learn: ['pump', 'sglt2', 'sglt1'],
      waves: [{ flow: [['p', 'glu', 5, 2.7, 0]] }, { flow: [['p', 'glu', 8, 1.8, 0]] }, { flow: [['p', 'glu', 12, 1.25, 0]] }, { flow: [['p', 'glu', 18, .85, 0]] }] },
    { id: 2, n: '근위세뇨관 전체', tag: '한 줄 · 수송체 여섯', lanes: ['p'], bag: ['pump', 'sglt2', 'sglt1', 'nhe3', 'napi', 'aqp1'], horm: ['ang'], pow: 200, wait: 12,
      lead: '근위세뇨관은 용질과 물을 가장 많이 되찾는 곳입니다. 물은 건진 용질을 따라옵니다',
      learn: ['nhe3', 'napi', 'aqp1'],
      waves: [
        { flow: [['p', 'glu', 4, 2.8, 0], ['p', 'hco3', 4, 2.8, 1.4]] },
        { flow: [['p', 'glu', 5, 2.4, 0], ['p', 'hco3', 5, 2.4, 1.2], ['p', 'h2o', 5, 2.4, 4]] },
        { ask: 'ang', flow: [['p', 'glu', 6, 2.1, 0], ['p', 'hco3', 5, 2.5, 1], ['p', 'pi', 4, 3, 2], ['p', 'h2o', 6, 2.2, 4]] },
        { drug: 'sglt2i', flow: [['p', 'glu', 9, 1.5, 0], ['p', 'hco3', 6, 2.1, 1], ['p', 'pi', 5, 2.6, 2], ['p', 'h2o', 8, 1.7, 4]] },
        { flow: [['p', 'glu', 12, 1.15, 0], ['p', 'hco3', 9, 1.5, 1], ['p', 'pi', 7, 1.9, 2], ['p', 'h2o', 12, 1.2, 4]] },
      ] },
    { id: 3, n: '헨레고리', tag: '세 줄 · 속질 소금', lanes: ['p', 'dl', 'tal'], bag: ['pump', 'sglt2', 'aqp1', 'nkcc2', 'romk'], horm: [], pow: 250, salt: .4, wait: 13,
      lead: '굵은 상행각이 소금을 건져 속질을 짜게 만들면, 하행각의 물이 그 소금에 끌려 나갑니다',
      learn: ['nkcc2', 'romk', 'aqp1'],
      waves: [
        { flow: [['tal', 'na', 5, 2.6, 0]] },
        { flow: [['tal', 'na', 6, 2.2, 0], ['dl', 'h2o', 5, 2.6, 3]] },
        { flow: [['tal', 'na', 7, 2, 0], ['tal', 'ca', 4, 3.2, 2], ['dl', 'h2o', 6, 2.3, 3], ['p', 'glu', 4, 3, 1]] },
        { drug: 'loop', flow: [['tal', 'na', 8, 1.8, 0], ['tal', 'ca', 4, 3, 2], ['dl', 'h2o', 7, 2.1, 3], ['p', 'glu', 5, 2.6, 1], ['p', 'h2o', 4, 3, 4]] },
        { flow: [['tal', 'na', 11, 1.35, 0], ['tal', 'ca', 6, 2.3, 2], ['dl', 'h2o', 9, 1.7, 3], ['p', 'glu', 6, 2.3, 1], ['p', 'h2o', 5, 2.6, 4]] },
      ] },
    { id: 4, n: '초기 원위세뇨관', tag: '네 줄 · PTH', lanes: ['p', 'dl', 'tal', 'dct'], bag: ['pump', 'sglt2', 'aqp1', 'nkcc2', 'romk', 'ncc'], horm: ['pth'], pow: 300, salt: .4, wait: 13,
      lead: '초기 원위세뇨관은 NCC로 NaCl을 건지고, PTH가 오면 Ca²⁺을 건집니다. 여기도 물은 못 지나갑니다',
      learn: ['ncc'],
      waves: [
        { flow: [['dct', 'na', 5, 2.6, 0]] },
        { ask: 'pth', flow: [['dct', 'na', 5, 2.4, 0], ['dct', 'ca', 5, 2.2, 3], ['tal', 'na', 4, 3, 1]] },
        { flow: [['dct', 'na', 8, 1.7, 0], ['dct', 'ca', 5, 2.2, 6], ['tal', 'na', 6, 2.2, 1], ['tal', 'ca', 3, 3.6, 2], ['dl', 'h2o', 5, 2.6, 3]] },
        { drug: 'thz', flow: [['dct', 'na', 10, 1.45, 0], ['dct', 'ca', 5, 2.2, 6], ['tal', 'na', 7, 2, 1], ['dl', 'h2o', 6, 2.3, 3], ['p', 'glu', 4, 3, 2]] },
        { flow: [['dct', 'na', 13, 1.15, 0], ['dct', 'ca', 7, 1.7, 5], ['tal', 'na', 9, 1.6, 1], ['tal', 'ca', 4, 3, 2], ['dl', 'h2o', 7, 2, 3], ['p', 'glu', 6, 2.2, 2], ['p', 'h2o', 4, 2.8, 4]] },
      ] },
    { id: 5, n: '집합관 주세포', tag: '다섯 줄 · ADH · 알도스테론', lanes: ['p', 'dl', 'tal', 'dct', 'pc'], bag: ['pump', 'sglt2', 'aqp1', 'nkcc2', 'romk', 'ncc', 'enac', 'aqp2'], horm: ['pth', 'ald', 'adh'], pow: 325, salt: .5, wait: 14,
      lead: '집합관 주세포는 마지막 손질을 하는 곳입니다. ENaC가 Na⁺을, ROMK가 K⁺ 분비를, ADH가 꽂는 AQP2가 물을 맡습니다',
      learn: ['enac', 'aqp2', 'romk'],
      waves: [
        { flow: [['pc', 'na', 5, 2.6, 0]] },
        { ask: 'adh', flow: [['pc', 'na', 4, 3, 0], ['pc', 'h2o', 6, 2, 4], ['tal', 'na', 4, 3, 1]] },
        { ask: 'ald', flow: [['pc', 'na', 6, 2.2, 0], ['pc', 'k', 6, 2.2, 3], ['tal', 'na', 5, 2.6, 1], ['dct', 'na', 4, 3, 2]] },
        { drug: 'ksp', flow: [['pc', 'na', 7, 2, 0], ['pc', 'k', 5, 2.6, 4], ['pc', 'h2o', 5, 2.4, 6], ['tal', 'na', 5, 2.6, 1], ['dl', 'h2o', 4, 3, 3], ['dct', 'na', 4, 3, 2], ['dct', 'ca', 3, 3, 5]] },
        { flow: [['pc', 'na', 9, 1.6, 0], ['pc', 'k', 7, 2, 3], ['pc', 'h2o', 8, 1.7, 6], ['tal', 'na', 7, 2, 1], ['tal', 'ca', 3, 3.4, 2], ['dl', 'h2o', 6, 2.3, 3], ['dct', 'na', 5, 2.6, 2], ['dct', 'ca', 4, 2.6, 6], ['p', 'glu', 5, 2.6, 2]] },
      ] },
    { id: 6, n: '몸이 흔들릴 때', tag: '다섯 줄 · 몸 상태 다섯', lanes: ['p', 'dl', 'tal', 'dct', 'pc'], bag: ['pump', 'sglt2', 'sglt1', 'nhe3', 'aqp1', 'nkcc2', 'romk', 'ncc', 'enac', 'aqp2'], horm: ['ang', 'pth', 'ald', 'adh'], pow: 400, salt: .5, wait: 14,
      lead: '몸 상태가 바뀔 때마다 어떤 호르몬이 나오는지 맞히고, 그 호르몬이 듣는 줄에 쓰세요',
      learn: [],
      waves: [
        { flow: [['p', 'glu', 4, 2.8, 0], ['p', 'hco3', 3, 3.2, 1], ['tal', 'na', 4, 3, 1]] },
        { ask: 'adh', say: '탈수', flow: [['pc', 'h2o', 7, 1.8, 5], ['dl', 'h2o', 5, 2.4, 2], ['p', 'glu', 3, 3.2, 0], ['tal', 'na', 4, 3, 1]] },
        { ask: 'ald', say: '고칼륨혈증', drug: 'ksp', flow: [['pc', 'k', 6, 2.2, 3], ['pc', 'na', 5, 2.4, 0], ['tal', 'na', 4, 3, 1], ['p', 'glu', 3, 3.2, 2]] },
        { ask: 'pth', say: '저칼슘혈증', drug: 'thz', flow: [['dct', 'ca', 6, 2, 3], ['dct', 'na', 5, 2.4, 0], ['tal', 'ca', 4, 2.8, 2], ['tal', 'na', 4, 3, 1], ['p', 'hco3', 3, 3.2, 2]] },
        { ask: 'anp', say: '체액 과다', flow: [['pc', 'na', 8, 1.7, 0], ['pc', 'h2o', 8, 1.7, 2], ['tal', 'na', 5, 2.6, 1], ['dl', 'h2o', 4, 3, 3], ['p', 'glu', 4, 2.8, 1]] },
        { ask: 'bleed', say: '대량 출혈', drug: 'loop', flow: [['pc', 'na', 7, 1.9, 0], ['pc', 'h2o', 7, 1.9, 5], ['pc', 'k', 4, 3, 6], ['tal', 'na', 7, 1.9, 1], ['dl', 'h2o', 5, 2.5, 3], ['dct', 'na', 5, 2.6, 2], ['p', 'glu', 5, 2.5, 1], ['p', 'h2o', 3, 3.2, 4]] },
      ] },
  ];
  return { SEG, ORDER, COLS, HALF, T, ITEM, NEXT, HORM, DRUG, ASK, STAGES, fits, whyNot, hormNot };
})();
if (typeof module !== 'undefined') module.exports = DATA;
