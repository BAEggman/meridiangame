/* 콩팥 물꼬지기 — 자료. 줄 하나 = 구간 하나의 막 하나(관강막 · 기저외측막). 수송체마다 제 구간과 제 막이 있다.
   사실은 생물 덱 「44 배설계」 카드에 있는 것을 쓴다. 카드에 없는 것은 둘: AQP1이 양쪽 막에 다 있다는 것 · 초기 원위세뇨관의 Cl⁻도 기저외측 Cl⁻ 통로로 나간다는 것. 숫자(값 · 빠르기)는 놀이를 위해 정한 것이다. */
const DATA = (() => {
  'use strict';
  const MEM = { b: { n: '기저외측막', by: '핏줄 쪽' }, f: { n: '관강막', by: '물길 쪽' } };
  // 구간. 콩팥 단위가 흐르는 차례. water 물이 지나가는가
  const SEG = {
    p1: { n: '근위세뇨관 앞부분', l: ['근위세뇨관', '앞부분'], water: '지나간다' },
    p2: { n: '근위세뇨관 뒷부분', l: ['근위세뇨관', '뒷부분'], water: '지나간다' },
    dl: { n: '헨레고리 하행각', l: ['헨레고리', '하행각'], water: '지나간다' },
    tal: { n: '굵은 상행각', l: ['헨레고리', '굵은 상행각'], water: '' },
    dct: { n: '초기 원위세뇨관', l: ['초기', '원위세뇨관'], water: '' },
    pc: { n: '집합관 주세포', l: ['집합관', '주세포'], water: 'ADH가 있을 때' },
    ia: { n: '집합관 A형 사이세포', l: ['집합관', 'A형(α) 사이세포'], water: '' },
    ib: { n: '집합관 B형 사이세포', l: ['집합관', 'B형(β) 사이세포'], water: '' },
  };
  const ORDER = Object.keys(SEG), COLS = 8;
  /* 수송체(카드). home 집(구간: 막. fb 는 두 막 모두) · cost 값(Na⁺ 기울기) · re 카드를 다시 쓸 때까지 초 · cyc 한 번 나르고 쉬는 초 · na 1 이면 그 구간에 펌프가 있어야 돈다
     legs 나르는 일(막 또는 구간마다). from 어디에서: l 물길 · c 세포 속 · v 핏줄 / k 무엇을 / cell 세포 속에 내려놓는 것 / to 세포를 거쳐 바로 가는 곳(l · v) / many 한 번에 몇까지
     where 집을 글로 · does 하는 일 한 줄 · side 구간은 맞고 막이 틀렸을 때 · bad 구간이 틀렸을 때 그 구간에서 보여 줄 사실 */
  const dilute = { tal: '굵은 상행각은 물이 못 지나가는 희석 분절입니다', dct: '초기 원위세뇨관도 물이 못 지나가는 희석 분절입니다' };
  const T = {
    pump: { n: 'Na⁺/K⁺ 펌프', s: '펌프', home: { p1: 'b', p2: 'b', tal: 'b', dct: 'b', pc: 'b', ia: 'b', ib: 'b' }, cost: 50, re: 3, cyc: 1.2, make: 25, every: 12, legs: { b: [{ from: 'c', k: 'na', many: 3 }], pc: [{ from: 'c', k: 'na', many: 3 }, { from: 'v', k: 'k', cell: ['k'], many: 2 }] }, where: '근위 · 굵은 상행각 · 원위 · 집합관의 기저외측막', does: 'ATP로 Na⁺ 셋을 핏줄로, K⁺ 둘을 세포 안으로. 여기서 생긴 Na⁺ 기울기가 2차 능동수송을 돌린다',
      side: '펌프는 관강막이 아니라 기저외측막에 있습니다. 어느 구간에서나 같습니다', bad: { dl: '하행각은 펌프 없이 삼투로 물만 내보냅니다. NaCl은 거의 못 지나갑니다' } },
    sglt2: { n: 'SGLT2', home: { p1: 'f' }, cost: 75, re: 4, cyc: 1.5, na: 1, legs: { f: [{ from: 'l', k: 'glu', cell: ['glu', 'na'] }] }, where: '근위세뇨관 앞부분 · 관강막', does: 'Na⁺ 1 : 포도당 1. 저친화 · 고용량이라 포도당의 대부분을 여기서 들인다',
      side: '기저외측막에서 포도당을 내보내는 것은 GLUT입니다. SGLT2는 관강막', bad: { p2: '근위세뇨관 뒷부분은 SGLT1입니다. SGLT2는 앞부분' } },
    sglt1: { n: 'SGLT1', home: { p2: 'f' }, cost: 50, re: 4, cyc: 2, na: 1, legs: { f: [{ from: 'l', k: 'glu', cell: ['glu', 'na', 'na'] }] }, where: '근위세뇨관 뒷부분 · 관강막', does: 'Na⁺ 2 : 포도당 1. 고친화 · 저용량이라 앞에서 놓친 포도당을 마저 들인다',
      side: '기저외측막에서 포도당을 내보내는 것은 GLUT입니다. SGLT1은 관강막', bad: { p1: '근위세뇨관 앞부분은 SGLT2입니다. SGLT1은 뒷부분' } },
    nhe3: { n: 'NHE3', home: { p1: 'f', p2: 'f' }, cost: 75, re: 4, cyc: 1.5, na: 1, legs: { f: [{ from: 'l', k: 'hco3', cell: ['na'], to: 'v' }] }, where: '근위세뇨관 · 관강막', does: 'Na⁺을 들이고 H⁺을 내보낸다. 내보낸 H⁺이 HCO₃⁻을 되찾게 한다',
      side: 'H⁺을 관강으로 내보내는 것이라 관강막에 있습니다' },
    aqp1: { n: 'AQP1', home: { p1: 'fb', p2: 'fb', dl: 'fb' }, cost: 50, re: 3, cyc: 1, legs: { f: [{ from: 'l', k: 'h2o', cell: ['h2o'] }], b: [{ from: 'c', k: 'h2o', many: 2 }] }, where: '근위세뇨관 · 헨레고리 하행각 · 양쪽 막 모두', does: '늘 열려 있는 물 통로. 두 막에 다 있어 물이 세포를 뚫고 지나간다',
      bad: Object.assign({ pc: '집합관 주세포는 관강막이 AQP2, 기저외측막이 AQP3 · AQP4입니다' }, dilute) },
    glut: { n: 'GLUT', home: { p1: 'b', p2: 'b' }, cost: 50, re: 3, cyc: .8, legs: { b: [{ from: 'c', k: 'glu' }] }, where: '근위세뇨관 · 기저외측막', does: '세포에 모인 포도당을 핏줄 쪽으로 내보낸다. 촉진확산이라 ATP도 Na⁺도 안 쓴다',
      side: '관강막에서 포도당을 들이는 것은 SGLT입니다. GLUT는 기저외측막', bad: { dl: '하행각은 물만 지나갑니다. GLUT는 근위세뇨관의 기저외측막' } },
    oat: { n: '유기산 수송체', s: '유기산', home: { p1: 'b', p2: 'b' }, cost: 75, re: 5, cyc: 1.1, legs: { b: [{ from: 'v', k: 'pah', to: 'l' }] }, where: '근위세뇨관 · 기저외측막', does: '핏줄에 남은 PAH와 약을 붙잡아 오줌으로 버린다(분비)',
      side: '핏줄에 남은 것을 붙잡아야 하므로 기저외측막에 있습니다', bad: { dl: '유기산 분비는 근위세뇨관의 일입니다' } },
    nkcc2: { n: 'NKCC2', home: { tal: 'f' }, cost: 100, re: 4, cyc: 1.4, na: 1, legs: { f: [{ from: 'l', k: 'na', cell: ['na', 'cl', 'cl'] }] }, where: '굵은 상행각 · 관강막', does: 'Na⁺ 1 · K⁺ 1 · Cl⁻ 2를 함께 들인다. 물은 두고 소금만 건져 속질을 짜게 만든다',
      side: 'NKCC2는 관강막입니다. 기저외측막에서는 펌프가 Na⁺을, Cl⁻ 통로가 Cl⁻을 내보냅니다', bad: { dct: '초기 원위세뇨관은 NCC입니다. NKCC2는 굵은 상행각', dl: '하행각은 NaCl이 거의 못 지나갑니다. NKCC2는 굵은 상행각', pc: '주세포의 Na⁺ 길은 ENaC입니다. NKCC2는 굵은 상행각', p1: '근위세뇨관이 아닙니다. NKCC2는 굵은 상행각의 관강막' } },
    romk: { n: 'ROMK', home: { tal: 'f', pc: 'f' }, cost: 50, re: 4, cyc: 1.1, legs: { tal: [{ from: 'l', k: 'ca', to: 'v', gap: 1 }], pc: [{ from: 'c', k: 'k', to: 'l' }] }, where: '굵은 상행각 · 집합관 주세포의 관강막', does: '둘 다 K⁺을 관강으로 내보낸다. 굵은 상행각에서는 NKCC2가 쓸 K⁺을 되돌리고(되샘), 주세포에서는 K⁺을 버린다(분비)',
      side: 'K⁺을 관강으로 내보내는 통로라 관강막에 있습니다', bad: { dct: '초기 원위세뇨관의 관강막은 NCC입니다. ROMK는 굵은 상행각과 주세포' } },
    clc: { n: 'Cl⁻ 통로', home: { tal: 'b', dct: 'b' }, cost: 50, re: 3, cyc: .7, legs: { b: [{ from: 'c', k: 'cl', many: 2 }] }, where: '굵은 상행각 · 초기 원위세뇨관 · 기저외측막', does: '세포에 들어온 Cl⁻을 핏줄 쪽으로 확산시켜 내보낸다',
      side: '관강막에서 Cl⁻을 들이는 것은 NKCC2와 NCC입니다. Cl⁻ 통로는 기저외측막', bad: { pc: '주세포가 다루는 것은 Na⁺ · K⁺ · 물입니다. Cl⁻ 통로는 굵은 상행각의 기저외측막', p1: '근위세뇨관 기저외측막은 펌프와 GLUT입니다' } },
    ncc: { n: 'NCC', home: { dct: 'f' }, cost: 75, re: 4, cyc: 1.4, na: 1, legs: { f: [{ from: 'l', k: 'na', cell: ['na', 'cl'] }] }, where: '초기 원위세뇨관 · 관강막', does: 'Na⁺ 1 · Cl⁻ 1을 함께 들인다',
      side: 'NCC는 관강막입니다. 기저외측막에서 Na⁺을 내보내는 것은 펌프', bad: { tal: '굵은 상행각은 NKCC2입니다. NCC는 초기 원위세뇨관', pc: '주세포의 Na⁺ 길은 ENaC입니다. NCC는 초기 원위세뇨관', p1: '근위세뇨관이 아닙니다. NCC는 초기 원위세뇨관의 관강막' } },
    enac: { n: 'ENaC', home: { pc: 'f' }, cost: 75, re: 4, cyc: 1.3, na: 1, legs: { f: [{ from: 'l', k: 'na', cell: ['na'] }] }, where: '집합관 주세포 · 관강막', does: 'Na⁺이 지나는 통로. Na⁺이 들어오면 관강이 음전하를 띠어 K⁺ 분비를 돕는다',
      side: 'ENaC는 관강막입니다. 기저외측막에서 Na⁺을 내보내는 것은 펌프', bad: { dct: '초기 원위세뇨관은 NCC입니다. ENaC는 집합관 주세포', tal: '굵은 상행각은 NKCC2입니다. ENaC는 집합관 주세포', ia: '사이세포는 산과 염기를 맡습니다. ENaC는 주세포', ib: '사이세포는 산과 염기를 맡습니다. ENaC는 주세포' } },
    aqp2: { n: 'AQP2', home: { pc: 'f' }, cost: 75, re: 4, cyc: 1, legs: { f: [{ from: 'l', k: 'h2o', cell: ['h2o'] }] }, where: '집합관 주세포 · 관강막', does: 'ADH가 와야 관강막에 꽂히는 물 통로. 속질이 짤수록 물을 잘 건진다',
      side: 'ADH가 AQP2를 꽂는 곳은 관강막입니다. 기저외측막은 AQP3 · AQP4', bad: Object.assign({ p1: '근위세뇨관은 AQP1입니다. AQP2는 집합관 주세포', dl: '하행각은 AQP1입니다. AQP2는 집합관 주세포', ia: '사이세포는 산과 염기를 맡습니다. AQP2는 주세포', ib: '사이세포는 산과 염기를 맡습니다. AQP2는 주세포' }, dilute) },
    aqp34: { n: 'AQP3 · AQP4', s: 'AQP3 · 4', home: { pc: 'b' }, cost: 50, re: 3, cyc: .8, legs: { b: [{ from: 'c', k: 'h2o', many: 2 }] }, where: '집합관 주세포 · 기저외측막', does: '세포에 들어온 물을 핏줄 쪽으로 내보내는 통로',
      side: '관강막에 꽂히는 것은 AQP2입니다. AQP3 · AQP4는 기저외측막', bad: Object.assign({ p1: '근위세뇨관은 AQP1입니다. AQP3 · AQP4는 집합관 주세포', ia: '사이세포는 산과 염기를 맡습니다. AQP3 · AQP4는 주세포', ib: '사이세포는 산과 염기를 맡습니다. AQP3 · AQP4는 주세포' }, dilute) },
    hatp: { n: 'H⁺ 펌프', home: { ia: 'f', ib: 'b' }, cost: 75, re: 4, cyc: 1.1, legs: { ia: [{ from: 'c', k: 'h', to: 'l' }], ib: [{ from: 'v', k: 'hco3', cell: ['hco3'] }] }, where: 'A형 사이세포는 관강막 · B형 사이세포는 기저외측막', does: 'ATP로 H⁺을 밀어낸다. A형은 오줌으로, B형은 핏줄로',
      side: 'H⁺ 펌프의 막은 두 세포가 반대입니다. A형은 관강막, B형은 기저외측막', bad: { pc: '주세포는 Na⁺ · K⁺ · 물을 맡습니다. H⁺ 펌프는 사이세포' } },
    hkatp: { n: 'H⁺/K⁺ 펌프', home: { ia: 'f' }, cost: 75, re: 4, cyc: 1.1, legs: { f: [{ from: 'l', k: 'k', to: 'v' }, { from: 'c', k: 'h', to: 'l' }] }, where: 'A형 사이세포 · 관강막', does: 'H⁺을 관강으로 내보내면서 K⁺을 되찾는다. 저칼륨혈증에서 K⁺을 아낀다',
      side: 'H⁺/K⁺ 펌프는 A형 사이세포의 관강막에 있습니다', bad: { ib: 'H⁺/K⁺ 펌프는 A형 사이세포의 관강막에 있습니다', pc: '주세포가 아니라 A형 사이세포의 관강막입니다' } },
    ae: { n: 'Cl⁻/HCO₃⁻ 교환체', s: '교환체', home: { ia: 'b', ib: 'f' }, cost: 75, re: 4, cyc: 1.1, legs: { ia: [{ from: 'v', k: 'h', cell: ['h'] }], ib: [{ from: 'c', k: 'hco3', to: 'l' }] }, where: 'A형 사이세포는 기저외측막 · B형 사이세포는 관강막', does: 'Cl⁻을 받고 HCO₃⁻을 내보낸다. A형은 핏줄로, B형은 오줌으로',
      side: '교환체의 막은 두 세포가 반대입니다. A형은 기저외측막, B형은 관강막', bad: { pc: '주세포는 Na⁺ · K⁺ · 물을 맡습니다. 교환체는 사이세포' } },
  };
  const fits = (id, seg, side) => (T[id].home[seg] || '').includes(side);
  const whyNot = (id, seg, side) => (T[id].home[seg] ? T[id].side : T[id].bad && T[id].bad[seg]) || `${T[id].n}의 자리는 ${T[id].where}입니다`;
  // 떠내려오는 것. hurt 오줌으로 샜을 때 잃는 체액 · stay 핏줄에 남았을 때 잃는 것 · cap 세포 속에 이만큼 쌓이면 관강막 수송체가 멈춘다
  const ITEM = {
    glu: { n: '포도당', hurt: 5, cap: 4 }, hco3: { n: 'HCO₃⁻', hurt: 4, stay: 4, cap: 4 }, h2o: { n: '물', hurt: 3, cap: 5 }, na: { n: 'Na⁺', hurt: 4, cap: 9 }, cl: { n: 'Cl⁻', hurt: 0, cap: 8 },
    ca: { n: 'Ca²⁺', hurt: 3, cap: 9 }, k: { n: 'K⁺', hurt: 4, stay: 5, cap: 4 }, h: { n: 'H⁺', hurt: 0, stay: 5, cap: 4 }, pah: { n: 'PAH', hurt: 0, stay: 3, cap: 9 },
  };
  // 한 구간을 다 지나면 어느 구간으로 가나(그 구간이 판에 있을 때만). 없으면 오줌
  const NEXT = { glu: { p1: 'p2' }, hco3: { p1: 'p2' }, h2o: { p1: 'p2', p2: 'dl', dl: 'pc' }, na: { tal: 'dct', dct: 'pc' }, ca: { tal: 'dct' }, pah: { p1: 'p2' } };
  // 호르몬. hit 듣는 구간 · dur 듣는 초 · cool 다시 쓸 때까지 초 · when 언제 나오나
  const HORM = {
    ang: { n: '안지오텐신 II', s: 'Ang II', hit: ['p1', 'p2'], dur: 16, cool: 24, c: '#d9903a', does: '근위세뇨관의 Na⁺ 재흡수를 늘린다', when: '혈압이 떨어져 레닌이 나올 때',
      bad: { pc: '집합관 주세포에 듣는 것은 알도스테론과 ADH입니다. 안지오텐신 II는 근위세뇨관' } },
    pth: { n: 'PTH', hit: ['dct'], dur: 16, cool: 24, c: '#8a6ad8', does: '초기 원위세뇨관의 Ca²⁺ 재흡수를 늘린다', when: '혈중 Ca²⁺이 낮을 때',
      bad: { p1: 'PTH는 근위세뇨관에서 인산 재흡수를 줄입니다. Ca²⁺ 재흡수를 늘리는 곳은 초기 원위세뇨관', tal: '굵은 상행각의 Ca²⁺은 관강 양전위에 밀려 세포 사이로 지나갑니다. PTH는 초기 원위세뇨관' } },
    ald: { n: '알도스테론', hit: ['pc'], dur: 18, cool: 26, c: '#c9483a', does: '주세포의 ENaC와 Na⁺/K⁺ 펌프를 늘려 Na⁺ 재흡수와 K⁺ 분비를 늘린다', when: '안지오텐신 II가 늘 때 · 혈중 K⁺이 높을 때',
      bad: { p1: '근위세뇨관의 Na⁺ 재흡수를 늘리는 것은 안지오텐신 II입니다. 알도스테론은 집합관 주세포', ia: '알도스테론은 주세포의 ENaC와 펌프를 늘립니다', ib: '알도스테론은 주세포의 ENaC와 펌프를 늘립니다' } },
    adh: { n: 'ADH', hit: ['pc'], dur: 20, cool: 24, c: '#3a8fd9', does: '주세포 관강막에 AQP2를 꽂아 물을 건진다. 내수질 집합관의 요소 투과성도 높인다', when: '혈장 삼투농도가 높을 때 · 유효순환혈량이 줄 때',
      bad: { dl: '하행각은 ADH 없이도 AQP1으로 물이 나갑니다. ADH는 집합관 주세포', p1: '근위세뇨관은 ADH 없이도 AQP1으로 물이 나갑니다. ADH는 집합관 주세포', ia: 'ADH가 AQP2를 꽂는 곳은 주세포입니다', ib: 'ADH가 AQP2를 꽂는 곳은 주세포입니다' } },
  };
  const hormNot = (h, seg) => (HORM[h].bad && HORM[h].bad[seg]) || `${HORM[h].n}이 듣는 곳은 ${HORM[h].hit.map(s => SEG[s].n).join(' · ')}입니다`;
  // 약(방해꾼). 제 구간의 물길을 따라 떠내려가며 표적을 잠근다
  const DRUG = {
    sglt2i: { n: 'SGLT2 억제제', hit: 'sglt2', seg: 'p1', tip: 'SGLT2가 막히면 포도당이 오줌으로 나갑니다(요당)' },
    loop: { n: '푸로세미드', sub: '루프 이뇨제', hit: 'nkcc2', seg: 'tal', tip: 'NKCC2가 막히면 NaCl이 새고 속질이 싱거워져 물도 못 건집니다' },
    thz: { n: '티아지드', sub: '이뇨제', hit: 'ncc', seg: 'dct', tip: 'NCC가 막히면 NaCl이 오줌으로 나갑니다' },
    ksp: { n: 'K⁺ 보존성 이뇨제', hit: 'enac', seg: 'pc', tip: 'ENaC가 막히면 Na⁺ 재흡수와 거기 이어진 K⁺ 분비가 함께 줄어듭니다' },
  };
  // 몸 상태를 묻는 말. opts 고를 것(h: 호르몬 · 그 밖은 글) · a 답 · why 풀이 · fx 맞히면 받는 것(ready 그 호르몬을 바로 쓸 수 있다 · free 이번 물결에 새도 되는 것 · pow 기울기)
  const ASK = {
    ang: { key: 'q:ang', name: '혈압이 떨어짐 → 안지오텐신 II', q: '혈압이 떨어져 콩팥이 레닌을 냈습니다', line: '근위세뇨관의 Na⁺ 재흡수를 늘리는 것은?', opts: ['h:ang', 'h:adh', 'h:pth', 'h:anp'], a: 'h:ang', why: '레닌 → 안지오텐신 I → (ACE) → 안지오텐신 II. 안지오텐신 II는 근위세뇨관의 Na⁺ 재흡수를 늘리고 알도스테론도 부릅니다', fx: { ready: ['ang'] } },
    pth: { key: 'q:pth', name: '혈중 Ca²⁺↓ → PTH', q: '혈중 Ca²⁺이 낮아졌습니다', line: '어떤 호르몬이 나와 콩팥의 Ca²⁺ 재흡수를 늘릴까요?', opts: ['h:pth', 'h:ald', 'h:adh', '칼시토닌'], a: 'h:pth', why: 'PTH는 초기 원위세뇨관의 Ca²⁺ 재흡수를 늘리고, 근위세뇨관의 인산 재흡수는 줄입니다', fx: { ready: ['pth'] }, bad: { '칼시토닌': '칼시토닌은 혈중 Ca²⁺을 낮추는 쪽입니다' } },
    adh: { key: 'q:adh', name: '혈장 삼투농도↑ → ADH', q: '땀을 많이 흘려 혈장 삼투농도가 높아졌습니다', line: '어떤 호르몬이 나올까요?', opts: ['h:adh', 'h:ald', 'h:pth', 'h:anp'], a: 'h:adh', why: 'ADH 분비의 직접 자극은 혈장 삼투농도 증가와 유효순환혈량 감소입니다. 주세포 관강막에 AQP2를 꽂습니다', fx: { ready: ['adh'] } },
    ald: { key: 'q:ald', name: '혈중 K⁺↑ → 알도스테론', q: '혈중 K⁺이 높아졌습니다(고칼륨혈증)', line: '콩팥이 K⁺을 내보내도록 늘어나는 호르몬은?', opts: ['h:ald', 'h:adh', 'h:pth', 'h:ang'], a: 'h:ald', why: '알도스테론 분비의 자극은 안지오텐신 II 증가와 혈중 K⁺ 증가입니다. 주세포에서 Na⁺ 재흡수와 K⁺ 분비를 늘립니다', fx: { ready: ['ald'] } },
    anp: { key: 'q:anp', name: '체액 과다 → ANP', q: '체액이 넘쳐 심방이 늘어났습니다', line: '심방이 내는 호르몬과 그 일은?', opts: ['ANP · Na⁺과 물 배설을 늘린다', 'ADH · 물 재흡수를 늘린다', '알도스테론 · Na⁺ 재흡수를 늘린다', '안지오텐신 II · 혈관을 조인다'], a: 'ANP · Na⁺과 물 배설을 늘린다', why: 'ANP는 Na⁺ 재흡수와 RAAS를 억제해 Na⁺과 물의 배설을 늘립니다. 이번 물결에는 Na⁺과 물이 새도 체액이 줄지 않습니다', fx: { free: ['na', 'h2o'] } },
    bleed: { key: 'q:bleed', name: '대량 출혈 → ADH + RAAS', q: '피를 많이 흘렸습니다', line: '혈압과 유효순환혈량을 되찾으려고 켜지는 것은?', opts: ['ADH와 RAAS가 함께', 'ADH만', 'ANP', 'PTH'], a: 'ADH와 RAAS가 함께', why: '대량 출혈에서는 ADH와 RAAS(레닌 → 안지오텐신 II → 알도스테론)가 함께 켜져 물과 Na⁺을 붙잡습니다', fx: { ready: ['adh', 'ald', 'ang'] } },
    acid: { key: 'q:acid', name: '산증 → A형 사이세포', q: '피가 산성으로 기울었습니다(산증)', line: '집합관에서 더 바빠지는 세포는?', opts: ['A형 사이세포', 'B형 사이세포', '주세포'], a: 'A형 사이세포', why: 'A형 사이세포는 H⁺을 관강으로 내보내고 HCO₃⁻을 핏줄로 돌려보냅니다', fx: { pow: 75 }, bad: { 'B형 사이세포': 'B형은 거꾸로 HCO₃⁻을 버려 알칼리증에서 일합니다', '주세포': '주세포는 Na⁺ · K⁺ · 물을 맡습니다' } },
    alk: { key: 'q:alk', name: '알칼리증 → B형 사이세포', q: '피가 알칼리성으로 기울었습니다(알칼리증)', line: '집합관에서 더 바빠지는 세포는?', opts: ['A형 사이세포', 'B형 사이세포', '주세포'], a: 'B형 사이세포', why: 'B형 사이세포는 HCO₃⁻을 관강으로 내보내고 H⁺을 핏줄로 돌려보냅니다', fx: { pow: 75 }, bad: { 'A형 사이세포': 'A형은 H⁺을 버려 산증에서 일합니다', '주세포': '주세포는 Na⁺ · K⁺ · 물을 맡습니다' } },
    lowk: { key: 'q:lowk', name: '저칼륨혈증 → H⁺/K⁺ 펌프', q: '혈중 K⁺이 낮아졌습니다(저칼륨혈증)', line: '집합관에서 K⁺을 되찾는 것은?', opts: ['H⁺/K⁺ 펌프', 'ROMK', 'ENaC'], a: 'H⁺/K⁺ 펌프', why: 'A형 사이세포 관강막의 H⁺/K⁺ 펌프가 H⁺을 내보내면서 K⁺을 되찾습니다', fx: { pow: 75 }, bad: { ROMK: 'ROMK는 K⁺을 관강으로 내보내는 쪽입니다', ENaC: 'ENaC는 Na⁺의 길이고, 돌수록 K⁺ 분비가 늘어납니다' } },
  };
  /* 판. segs 구간(하나에 줄이 둘) · bag 카드 · horm 호르몬 · pow 처음 Na⁺ 기울기 · salt 처음 속질 소금(0 ~ 1) · wait 물결 사이 초
     waves[i] = { flow: [[구간, 무엇, 몇, 사이 초, 늦춤 초] …], drug: 약(들), ask: 물음, say: 물결 이름 }. 무엇 앞의 v: 는 핏줄로 오는 것, 뒤의 *3 은 셋이 한데 묶인 뗏목 */
  const STAGES = [
    { id: 1, n: '근위세뇨관 · 하행각', tag: '여섯 줄 · 포도당과 물', segs: ['p1', 'p2', 'dl'], bag: ['pump', 'sglt2', 'glut', 'sglt1', 'aqp1'], horm: [], pow: 325, salt: .8, wait: 11,
      lead: '관강막이 들이고 기저외측막이 내보냅니다. 두 줄이 다 있어야 핏줄로 돌아갑니다',
      learn: ['pump', 'sglt2', 'glut', 'sglt1', 'aqp1'],
      waves: [
        { flow: [['p1', 'glu', 6, 2.3, 0], ['p2', 'glu', 5, 2.7, 2.5]] },
        { flow: [['p1', 'glu', 10, 1.5, 0], ['p2', 'glu', 7, 1.9, 2], ['dl', 'h2o', 10, 1.4, 1]] },
        { flow: [['p1', 'glu', 14, 1.1, 0], ['p1', 'glu*3', 1, 1, 8], ['p2', 'glu', 11, 1.3, 1], ['dl', 'h2o', 16, .95, 1]] },
        { say: '식사 뒤', flow: [['p1', 'glu', 16, 1, 0], ['p1', 'glu*3', 3, 5, 3], ['p2', 'glu', 12, 1.3, 1], ['p2', 'glu*3', 2, 6, 6], ['dl', 'h2o', 16, 1, 1], ['dl', 'h2o*3', 3, 5, 4]] },
      ] },
    { id: 2, n: '근위세뇨관 전체', tag: '여섯 줄 · 되찾고 버리기', segs: ['p1', 'p2', 'dl'], bag: ['pump', 'sglt2', 'sglt1', 'nhe3', 'aqp1', 'glut', 'oat'], horm: ['ang'], pow: 450, salt: .8, wait: 12,
      lead: '근위세뇨관은 HCO₃⁻과 물도 대량으로 되찾고, 핏줄에 남은 유기산은 오줌으로 버립니다',
      learn: ['nhe3', 'aqp1', 'oat'],
      waves: [
        { flow: [['p1', 'glu', 5, 2.6, 0], ['p1', 'hco3', 4, 3, 1.3], ['p2', 'hco3', 5, 2.6, 1]] },
        { flow: [['p1', 'glu', 7, 2, 0], ['p1', 'hco3', 5, 2.6, 1], ['p2', 'glu', 4, 3, 1], ['p2', 'v:pah', 6, 2.1, 0], ['dl', 'h2o', 7, 1.9, 2]] },
        { ask: 'ang', say: '저혈압', flow: [['p1', 'glu', 8, 1.8, 0], ['p1', 'hco3', 7, 2, 1], ['p1', 'v:pah', 4, 3, 3], ['p2', 'hco3', 6, 2.2, 1], ['p2', 'glu', 5, 2.5, 2], ['dl', 'h2o', 9, 1.5, 1]] },
        { drug: 'sglt2i', flow: [['p1', 'glu', 9, 1.6, 0], ['p1', 'hco3', 6, 2.2, 1], ['p2', 'glu', 6, 2.2, 2], ['p2', 'h2o', 5, 2.4, 4], ['p2', 'v:pah', 8, 1.7, 1], ['dl', 'h2o', 11, 1.4, 1]] },
        { say: '식사 뒤', flow: [['p1', 'glu', 11, 1.4, 0], ['p1', 'glu*3', 2, 7, 6], ['p1', 'hco3', 8, 1.8, 1], ['p1', 'h2o', 7, 2, 4], ['p2', 'glu', 7, 2, 2], ['p2', 'hco3', 7, 2, 1], ['p2', 'v:pah', 10, 1.5, 1], ['dl', 'h2o', 14, 1.1, 1]] },
      ] },
    { id: 3, n: '헨레고리 · 원위세뇨관', tag: '여섯 줄 · 속질 소금', segs: ['dl', 'tal', 'dct'], bag: ['pump', 'aqp1', 'nkcc2', 'romk', 'clc', 'ncc'], horm: ['pth'], pow: 450, salt: .4, wait: 12,
      lead: '굵은 상행각이 소금을 건져 속질을 짜게 만들면, 하행각의 물이 그 소금에 끌려 나갑니다',
      learn: ['nkcc2', 'clc', 'romk', 'ncc'],
      waves: [
        { flow: [['tal', 'na', 7, 1.8, 0], ['dct', 'na', 5, 2.4, 2], ['dl', 'h2o', 4, 2.6, 5]] },
        { flow: [['tal', 'na', 11, 1.3, 0], ['dct', 'na', 8, 1.6, 1], ['dl', 'h2o', 11, 1.3, 4]] },
        { ask: 'pth', say: '저칼슘혈증', flow: [['tal', 'na', 12, 1.15, 0], ['tal', 'ca', 8, 1.7, 2], ['dct', 'na', 10, 1.3, 1], ['dct', 'ca', 9, 1.4, 3], ['dl', 'h2o', 14, 1.05, 2]] },
        { drug: 'loop', flow: [['tal', 'na', 14, 1.05, 0], ['tal', 'na*3', 3, 5, 4], ['tal', 'ca', 8, 1.7, 2], ['dct', 'na', 13, 1.15, 1], ['dl', 'h2o', 16, 1, 2]] },
        { drug: 'thz', flow: [['tal', 'na', 16, 1, 0], ['tal', 'na*3', 5, 3.2, 3], ['tal', 'ca', 10, 1.5, 2], ['dct', 'na', 14, 1.1, 1], ['dct', 'na*3', 3, 5, 4], ['dct', 'ca', 10, 1.4, 4], ['dl', 'h2o', 18, .9, 2], ['dl', 'h2o*3', 3, 5, 5]] },
      ] },
    { id: 4, n: '원위세뇨관 · 주세포', tag: '여섯 줄 · 호르몬 셋', segs: ['tal', 'dct', 'pc'], bag: ['pump', 'nkcc2', 'ncc', 'enac', 'romk', 'clc', 'aqp2', 'aqp34'], horm: ['pth', 'ald', 'adh'], pow: 525, salt: .5, wait: 13,
      lead: '주세포는 마지막 손질을 합니다. Na⁺과 물은 되찾고 넘치는 K⁺은 버립니다',
      learn: ['enac', 'romk', 'aqp2', 'aqp34'],
      waves: [
        { flow: [['tal', 'na', 9, 1.5, 0], ['dct', 'na', 5, 2.2, 2], ['pc', 'na', 7, 1.8, 1]] },
        { ask: 'adh', say: '탈수', flow: [['tal', 'na', 10, 1.35, 0], ['dct', 'na', 9, 1.5, 1], ['pc', 'na', 7, 1.7, 0], ['pc', 'h2o', 12, 1.1, 4]] },
        { ask: 'ald', say: '고칼륨혈증', flow: [['tal', 'na', 12, 1.15, 0], ['dct', 'na', 10, 1.35, 1], ['pc', 'na', 12, 1.15, 0], ['pc', 'v:k', 13, 1.1, 2]] },
        { drug: 'ksp', flow: [['tal', 'na', 14, 1.05, 0], ['tal', 'na*3', 2, 6, 5], ['tal', 'ca', 7, 1.8, 2], ['dct', 'na', 12, 1.2, 1], ['dct', 'ca', 8, 1.6, 4], ['pc', 'na', 14, 1.05, 0], ['pc', 'v:k', 10, 1.4, 3], ['pc', 'h2o', 14, 1.05, 6]] },
        { drug: ['loop', 'thz'], flow: [['tal', 'na', 16, 1, 0], ['tal', 'na*3', 4, 4, 3], ['tal', 'ca', 9, 1.5, 2], ['dct', 'na', 14, 1.1, 1], ['dct', 'na*3', 2, 6, 5], ['dct', 'ca', 9, 1.4, 5], ['pc', 'na', 16, 1, 0], ['pc', 'v:k', 15, 1, 3], ['pc', 'h2o', 22, .78, 5]] },
      ] },
    { id: 5, n: '집합관 세 세포', tag: '여섯 줄 · 산과 염기', segs: ['pc', 'ia', 'ib'], bag: ['pump', 'enac', 'romk', 'aqp2', 'aqp34', 'hatp', 'hkatp', 'ae'], horm: ['ald', 'adh'], pow: 525, salt: .8, wait: 13,
      lead: '산증은 A형, 알칼리증은 B형이 맡습니다. H⁺ 펌프와 교환체의 막이 두 세포에서 서로 반대입니다',
      learn: ['hatp', 'ae', 'hkatp'],
      waves: [
        { ask: 'acid', say: '산증', flow: [['ia', 'v:h', 10, 1.4, 0], ['pc', 'na', 8, 1.7, 1]] },
        { ask: 'alk', say: '알칼리증', flow: [['ib', 'v:hco3', 12, 1.25, 0], ['ia', 'v:h', 6, 2, 3], ['pc', 'na', 9, 1.5, 1]] },
        { ask: 'lowk', say: '저칼륨혈증', flow: [['ia', 'k', 12, 1.25, 0], ['ia', 'v:h', 8, 1.7, 2], ['ib', 'v:hco3', 9, 1.5, 1], ['pc', 'na', 10, 1.4, 1]] },
        { drug: 'ksp', flow: [['ia', 'v:h', 15, 1.05, 0], ['ib', 'v:hco3', 13, 1.2, 1], ['pc', 'na', 13, 1.1, 0], ['pc', 'v:k', 9, 1.5, 3], ['pc', 'h2o', 10, 1.35, 5]] },
        { say: '한꺼번에', flow: [['ia', 'v:h', 19, .9, 0], ['ia', 'k', 10, 1.5, 2], ['ib', 'v:hco3', 19, .9, 1], ['pc', 'na', 16, 1, 0], ['pc', 'v:k', 13, 1.15, 3], ['pc', 'h2o', 14, 1.1, 5]] },
      ] },
    { id: 6, n: '콩팥 전체', tag: '여덟 줄 · 몸 상태 다섯', segs: ['p1', 'tal', 'dct', 'pc'], bag: ['pump', 'sglt2', 'glut', 'nkcc2', 'romk', 'clc', 'ncc', 'enac', 'aqp2', 'aqp34'], horm: ['ang', 'pth', 'ald', 'adh'], pow: 600, salt: .5, wait: 14,
      lead: '몸 상태가 바뀔 때마다 나올 호르몬을 맞히고, 그 호르몬이 듣는 구간에 쓰세요',
      learn: [],
      waves: [
        { flow: [['p1', 'glu', 8, 1.7, 0], ['tal', 'na', 8, 1.7, 1], ['dct', 'na', 5, 2.2, 2], ['pc', 'na', 4, 2.6, 3]] },
        { ask: 'adh', say: '탈수', flow: [['p1', 'glu', 10, 1.4, 0], ['tal', 'na', 10, 1.4, 1], ['dct', 'na', 7, 1.8, 2], ['pc', 'na', 7, 1.7, 0], ['pc', 'h2o', 13, 1.05, 4]] },
        { ask: 'ald', say: '고칼륨혈증', drug: 'ksp', flow: [['p1', 'glu', 12, 1.2, 2], ['tal', 'na', 12, 1.2, 1], ['dct', 'na', 10, 1.4, 2], ['pc', 'na', 12, 1.15, 0], ['pc', 'v:k', 15, 1, 3]] },
        { ask: 'pth', say: '저칼슘혈증', drug: 'thz', flow: [['p1', 'glu', 14, 1.05, 2], ['tal', 'na', 13, 1.1, 1], ['tal', 'ca', 10, 1.3, 2], ['dct', 'na', 13, 1.05, 0], ['dct', 'ca', 14, 1, 3], ['pc', 'na', 9, 1.5, 1]] },
        { ask: 'anp', say: '체액 과다', flow: [['p1', 'glu', 15, 1, 1], ['p1', 'glu*3', 3, 5, 4], ['tal', 'na', 15, 1, 1], ['tal', 'na*3', 3, 5, 5], ['dct', 'na', 14, 1.05, 2], ['pc', 'na', 20, .75, 0], ['pc', 'h2o', 20, .75, 2]] },
        { ask: 'bleed', say: '대량 출혈', drug: 'loop', flow: [['p1', 'glu', 18, .95, 1], ['p1', 'glu*3', 5, 3.4, 4], ['tal', 'na', 18, .95, 1], ['tal', 'na*3', 5, 3.4, 4], ['tal', 'ca', 9, 1.5, 3], ['dct', 'na', 16, 1, 2], ['dct', 'na*3', 4, 4, 5], ['pc', 'na', 18, .9, 0], ['pc', 'h2o', 22, .8, 4], ['pc', 'v:k', 16, 1, 4]] },
      ] },
  ];
  return { MEM, SEG, ORDER, COLS, T, ITEM, NEXT, HORM, DRUG, ASK, STAGES, fits, whyNot, hormNot };
})();
if (typeof module !== 'undefined') module.exports = DATA;
