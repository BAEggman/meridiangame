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
    pump: { n: 'Na⁺/K⁺ 펌프', s: '펌프', home: { p1: 'b', p2: 'b', tal: 'b', dct: 'b', pc: 'b', ia: 'b', ib: 'b' }, cost: 50, re: 3, cyc: 1.2, make: 25, every: 15, legs: { b: [{ from: 'c', k: 'na', many: 3 }], pc: [{ from: 'c', k: 'na', many: 3 }, { from: 'v', k: 'k', cell: ['k'], many: 2 }] }, where: '근위 · 굵은 상행각 · 원위 · 집합관의 기저외측막', does: 'ATP로 Na⁺ 셋을 핏줄로, K⁺ 둘을 세포 안으로. 여기서 생긴 Na⁺ 기울기가 2차 능동수송을 돌린다',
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
    glu: { n: '포도당', hurt: 5, cap: 7 }, hco3: { n: 'HCO₃⁻', hurt: 4, stay: 4, cap: 7 }, h2o: { n: '물', hurt: 3, cap: 8 }, na: { n: 'Na⁺', hurt: 4, cap: 14 }, cl: { n: 'Cl⁻', hurt: 0, cap: 12 },
    ca: { n: 'Ca²⁺', hurt: 3, cap: 9 }, k: { n: 'K⁺', hurt: 4, stay: 5, cap: 7 }, h: { n: 'H⁺', hurt: 0, stay: 5, cap: 7 }, pah: { n: 'PAH', hurt: 0, stay: 3, cap: 9 },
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
  /* 판. 여섯 장에 여섯 판씩. id 는 장 × 10 + 번째.
     segs 구간(하나에 줄이 둘) · flow 흐름 · w 물결 수 · lv 세기 · pow 처음 Na⁺ 기울기 · salt 처음 속질 소금(0 ~ 1) · add 이 판에서 새로 받는 카드 · horm 새로 쓰는 호르몬 · lead 그 판의 사실 한 줄(덱 카드에 있는 것)
     흐름 하나 = '구간:무엇@몇 번째 물결부터 x양'. 무엇 앞의 v: 는 핏줄로 오는 것. fast 빠른 배 · dive 물속에 숨어 오는 것 · ship 마지막 물결의 큰 배(열둘을 싣는다)
     drug · ask · say 는 { 물결: 무엇 }. belt 카드가 띠로 저절로 온다 · blind 구간과 막의 이름을 가린다 */
  const CH = [
    { id: 1, n: '근위세뇨관', at: ['p1', 'p2'], tone: 'cortex' }, { id: 2, n: '헨레고리', at: ['dl', 'lo', 'tal'], tone: 'medulla' }, { id: 3, n: '초기 원위세뇨관', at: ['dct'], tone: 'cortex' },
    { id: 4, n: '집합관 주세포', at: ['pc'], tone: 'duct' }, { id: 5, n: '집합관 사이세포', at: ['pc'], tone: 'duct' }, { id: 6, n: '콩팥 전체', at: ['p1', 'p2', 'dl', 'lo', 'tal', 'dct', 'pc'], tone: 'whole' },
  ];
  const RULE = {
    up: { n: '키우기', tx: '세운 것 위에 같은 카드를 한 번 더 놓으면 2단계, 또 놓으면 3단계로 큽니다. 두 배, 세 배로 일합니다' },
    belt: { n: '카드 띠', tx: '카드가 저절로 하나씩 옵니다. 값은 없고, 틀린 줄에 놓으면 그 카드를 잃습니다' },
    blind: { n: '이름표 없음', tx: '구간과 막의 이름을 가렸습니다. 콩팥 단위 그림과 세포의 색을 보고 세우세요' },
    fast: { n: '빠른 배', tx: '돛을 단 배는 두 배쯤 빨리 지나갑니다. 한 줄에 여럿을 세워 두세요' },
    dive: { n: '숨은 것', tx: '대롱만 보이는 것은 물속에 있어 못 잡습니다. 줄의 중간을 지나 떠오른 뒤에 잡으세요' },
    ship: { n: '큰 배', tx: '마지막 물결에 열둘을 실은 큰 배가 천천히 옵니다. 다 내리지 못하면 많이 잃습니다' },
  };
  const RAW = [
    { id: 11, n: '포도당과 물', segs: 'p1 p2 dl', w: 4, lv: 0.95, pow: 325, salt: .8, calm: true, add: ['pump', 'sglt2', 'glut', 'sglt1', 'aqp1'], flow: 'p1:glu p2:glu dl:h2o@2', say: { 4: '식사 뒤' },
      lead: '관강막이 들이고 기저외측막이 내보냅니다. 두 줄이 다 있어야 핏줄로 돌아갑니다' },
    { id: 12, n: 'HCO₃⁻ 되찾기', segs: 'p1 p2 dl', w: 5, lv: 1.05, pow: 375, salt: .8, add: ['nhe3'], rule: ['up'], flow: 'p1:glu p2:hco3 p1:hco3@2 p2:glu@3 dl:h2o@2',
      lead: '내보낸 H⁺이 여과된 HCO₃⁻과 만나고, 탄산무수효소를 거쳐 HCO₃⁻이 핏줄로 돌아갑니다' },
    { id: 13, n: '핏줄에서 버리기', segs: 'p1 p2 dl', w: 5, lv: 1.05, pow: 400, salt: .8, add: ['oat'], flow: 'p1:glu p2:v:pah p2:glu@2 p1:hco3@3 p1:v:pah@3 dl:h2o@2',
      lead: 'PAH는 여과되고 강하게 분비되어 한 번 지나면 거의 사라집니다. 그래서 신혈장유량을 잴 때 씁니다' },
    { id: 14, n: '카드 띠', segs: 'p1 p2 dl', w: 5, lv: 1.3, pow: 0, salt: .8, belt: true, flow: 'p1:glu p2:glu dl:h2o@2 p1:hco3@2 p2:v:pah@3',
      lead: '근위세뇨관은 많은 용질과 물을 등삼투성으로 되찾는 구간입니다' },
    { id: 15, n: '물은 용질을 따라', segs: 'p1 p2 dl', w: 6, lv: 1.1, pow: 425, salt: .8, horm: ['ang'], ask: { 3: 'ang' }, say: { 3: '저혈압' }, flow: 'p1:glu p2:hco3 p1:h2o@2 p2:h2o@3 dl:h2o p1:hco3@4',
      lead: '근위세뇨관의 물은 건져 낸 용질을 따라갑니다. 용질을 먼저 건져야 AQP1이 일합니다' },
    { id: 16, n: '포도당 배', segs: 'p1 p2 dl', w: 6, lv: 1.1, pow: 450, salt: .8, drug: { 3: 'sglt2i', 6: 'sglt2i' }, ship: 'p1:glu', say: { 6: '당뇨병' }, flow: 'p1:glu p2:glu p1:hco3@2 p2:hco3@3 p2:v:pah@4 dl:h2o',
      lead: 'SGLT2는 저친화 · 고용량이라 대부분을, SGLT1은 고친화 · 저용량이라 남은 포도당을 들입니다' },

    { id: 21, n: '소금 건지기', segs: 'p2 dl tal', w: 5, lv: 1.05, pow: 450, salt: .4, add: ['nkcc2', 'clc'], flow: 'tal:na p2:glu dl:h2o@2 p2:hco3@3',
      lead: '굵은 상행각이 소금을 건져 속질을 짜게 만들면, 하행각의 물이 그 소금에 끌려 나갑니다' },
    { id: 22, n: 'Ca²⁺은 세포 사이로', segs: 'p1 dl tal', w: 5, lv: 1.35, pow: 450, salt: .4, add: ['romk'], flow: 'tal:na tal:ca@2 p1:glu dl:h2o@2 p1:hco3@3',
      lead: 'K⁺이 관강으로 되새면 관강이 양전하를 띠고, Ca²⁺이 세포 사이로 밀려 나갑니다' },
    { id: 23, n: '빠른 물살', segs: 'p2 dl tal', w: 6, lv: 1.2, pow: 450, salt: .4, fast: 'tal:na@2 dl:h2o@3 p2:glu@4', flow: 'tal:na dl:h2o p2:glu@2 tal:ca@3',
      lead: '하행각은 물이, 상행각은 소금이 지나갑니다. 이 둘이 역류증폭의 조건입니다' },
    { id: 24, n: '카드 띠', segs: 'p2 dl tal', w: 5, lv: 1.25, pow: 0, salt: .5, belt: true, flow: 'tal:na p2:glu dl:h2o@2 tal:ca@3 p2:hco3@3',
      lead: '굵은 상행각은 소금만 건지고 물은 못 지나가 관강액이 묽어집니다(희석 분절)' },
    { id: 25, n: '푸로세미드', segs: 'p1 dl tal', w: 6, lv: 0.9, pow: 475, salt: .5, drug: { 3: 'loop', 5: 'sglt2i', 6: 'loop' }, flow: 'tal:na p1:glu dl:h2o tal:ca@2 p1:hco3@3',
      lead: 'NKCC2가 막히면 NaCl이 새고 속질도 싱거워져 물까지 못 건집니다' },
    { id: 26, n: '소금 배', segs: 'p2 dl tal', w: 7, lv: 1.1, pow: 475, salt: .5, dive: 'dl:h2o@2 p2:glu@4', ship: 'tal:na', drug: { 4: 'loop' }, flow: 'tal:na dl:h2o p2:glu tal:ca@3 p2:hco3@3 p2:v:pah@5',
      lead: '바사 렉타의 느린 피가 속질의 소금을 지켜 줍니다. 그래서 역류교환기라고 부릅니다' },

    { id: 31, n: '두 번째 희석', segs: 'dl tal dct', w: 5, lv: 1.9, pow: 475, salt: .4, add: ['ncc'], flow: 'tal:na dct:na dl:h2o@2 tal:ca@3',
      lead: '초기 원위세뇨관도 NaCl만 건지고 물은 못 지나가는 희석 분절입니다' },
    { id: 32, n: 'PTH와 Ca²⁺', segs: 'dl tal dct', w: 5, lv: 1.9, pow: 475, salt: .4, horm: ['pth'], ask: { 2: 'pth' }, say: { 2: '저칼슘혈증' }, flow: 'tal:na dct:na tal:ca@2 dct:ca@2 dl:h2o@2',
      lead: 'Ca²⁺은 굵은 상행각에서는 관강 양전위가, 초기 원위세뇨관에서는 PTH가 건지게 합니다' },
    { id: 33, n: '이름표 없는 판', segs: 'p1 tal dct', w: 6, lv: 1.25, pow: 500, salt: .5, blind: true, flow: 'p1:glu tal:na dct:na p1:hco3@2 tal:ca@3 dct:ca@4',
      lead: '굵은 상행각과 초기 원위세뇨관은 둘 다 관강액을 묽게 만듭니다' },
    { id: 34, n: '카드 띠', segs: 'p2 tal dct', w: 5, lv: 1.3, pow: 0, salt: .5, belt: true, flow: 'p2:glu tal:na dct:na@2 p2:hco3@3 tal:ca@3',
      lead: '굵은 상행각에 들어온 Cl⁻은 기저외측막의 Cl⁻ 통로로 확산되어 나갑니다' },
    { id: 35, n: '티아지드', segs: 'dl tal dct', w: 6, lv: 1.1, pow: 500, salt: .5, drug: { 3: 'thz', 5: 'loop', 6: 'thz' }, fast: 'dct:na@3', flow: 'tal:na dct:na dl:h2o tal:ca@3 dct:ca@4',
      lead: 'NCC가 막히면 NaCl 재흡수가 줄어 오줌으로 나가는 소금이 늘어납니다' },
    { id: 36, n: '소금 배 두 척', segs: 'p1 tal dct', w: 7, lv: .85, pow: 525, salt: .5, dive: 'p1:glu@3', ship: 'tal:na dct:na', drug: { 3: 'loop', 5: 'thz' }, ask: { 4: 'pth' }, say: { 4: '저칼슘혈증' }, flow: 'p1:glu tal:na dct:na p1:hco3@2 tal:ca@4 dct:ca@4',
      lead: '이뇨제의 표적은 루프 이뇨제가 NKCC2, 티아지드가 NCC입니다' },

    { id: 41, n: '주세포의 Na⁺ 길', segs: 'tal dct pc', w: 5, lv: 2.2, pow: 500, salt: .5, add: ['enac'], flow: 'pc:na tal:na dct:na@2 tal:ca@3',
      lead: 'Na⁺이 ENaC로 들어오면 관강이 음전하를 띠어 K⁺이 나가기 쉬워집니다' },
    { id: 42, n: 'ADH와 AQP2', segs: 'dl tal pc', w: 5, lv: 1.9, pow: 500, salt: .5, add: ['aqp2', 'aqp34'], horm: ['adh'], ask: { 2: 'adh' }, say: { 2: '탈수' }, flow: 'tal:na pc:na pc:h2o@2 dl:h2o@2 tal:ca@4',
      lead: 'ADH가 와야 AQP2가 관강막에 꽂힙니다. 들어온 물은 기저외측막의 AQP3 · AQP4로 나갑니다' },
    { id: 43, n: 'K⁺ 버리기', segs: 'tal dct pc', w: 6, lv: 1.8, pow: 525, salt: .5, horm: ['ald'], ask: { 2: 'ald', 4: 'adh' }, say: { 2: '고칼륨혈증', 4: '탈수' }, flow: 'pc:na pc:v:k tal:na dct:na@2 pc:h2o@4 tal:ca@5',
      lead: '알도스테론은 ENaC와 펌프를 늘려 Na⁺을 되찾고 K⁺을 버리게 합니다' },
    { id: 44, n: '카드 띠', segs: 'dl tal pc', w: 5, lv: 1.7, pow: 0, salt: .6, belt: true, flow: 'tal:na pc:na dl:h2o@2 pc:v:k@2 pc:h2o@3',
      lead: '오줌이 얼마나 진해지는지는 ADH와 속질의 삼투기울기가 정합니다' },
    { id: 45, n: 'K⁺ 보존성 이뇨제', segs: 'tal dct pc', w: 6, lv: 1.5, pow: 525, salt: .5, drug: { 3: 'ksp', 5: 'thz', 6: ['loop', 'ksp'] }, ask: { 4: 'ald' }, say: { 4: '고칼륨혈증' }, fast: 'pc:na@3', flow: 'pc:na tal:na dct:na pc:v:k@2 pc:h2o@4 dct:ca@5',
      lead: 'ENaC가 막히면 Na⁺ 재흡수와 거기 이어진 K⁺ 분비가 함께 줄어 K⁺이 남습니다' },
    { id: 46, n: '물 배', segs: 'dl tal pc', w: 7, lv: 1.35, pow: 525, salt: .5, dive: 'tal:na@3', ship: 'pc:h2o', drug: { 4: 'loop', 6: 'ksp' }, ask: { 3: 'adh', 5: 'ald' }, say: { 3: '탈수', 5: '고칼륨혈증' }, flow: 'tal:na pc:na dl:h2o pc:h2o@2 pc:v:k@4 tal:ca@5',
      lead: 'ADH가 있어도 속질이 싱거우면 물을 끌어낼 힘이 모자랍니다' },

    { id: 51, n: 'A형 사이세포', segs: 'dct pc ia', w: 5, lv: 2.1, pow: 525, salt: .7, add: ['hatp', 'ae'], ask: { 2: 'acid' }, say: { 2: '산증' }, flow: 'ia:v:h pc:na dct:na@2 pc:v:k@3',
      lead: 'A형 사이세포는 H⁺을 오줌으로 버리고 HCO₃⁻을 핏줄로 돌려보냅니다. 산증에서 바빠집니다' },
    { id: 52, n: 'B형은 거꾸로', segs: 'pc ia ib', w: 5, lv: 1.75, pow: 525, salt: .7, ask: { 2: 'alk', 4: 'acid' }, say: { 2: '알칼리증', 4: '산증' }, flow: 'ib:v:hco3 ia:v:h pc:na@2 pc:v:k@3',
      lead: 'B형 사이세포는 A형과 정반대입니다. HCO₃⁻을 버리고 H⁺을 되찾습니다' },
    { id: 53, n: 'K⁺ 아끼기', segs: 'pc ia ib', w: 6, lv: 1.9, pow: 550, salt: .7, add: ['hkatp'], ask: { 2: 'lowk', 4: 'adh' }, say: { 2: '저칼륨혈증', 4: '탈수' }, flow: 'ia:k pc:na ia:v:h@2 ib:v:hco3@2 pc:h2o@4',
      lead: 'A형 사이세포의 H⁺/K⁺ 펌프는 H⁺을 내보내면서 K⁺을 되찾습니다' },
    { id: 54, n: '카드 띠', segs: 'pc ia ib', w: 5, lv: 2, pow: 0, salt: .7, belt: true, flow: 'ia:v:h ib:v:hco3 pc:na@2 pc:v:k@3 ia:k@3',
      lead: '근위세뇨관은 HCO₃⁻을 대량으로 되찾고, 집합관은 마지막 산 배설을 맡습니다' },
    { id: 55, n: '이름표 없는 판', segs: 'pc ia ib', w: 6, lv: .9, pow: 550, salt: .7, blind: true, fast: 'ia:v:h@4', flow: 'ia:v:h ib:v:hco3 pc:na pc:v:k@2 ia:k@3 pc:h2o@4',
      lead: '주세포는 Na⁺ · K⁺ · 물을, 사이세포는 산과 염기를 맡습니다' },
    { id: 56, n: '산과 염기의 배', segs: 'pc ia ib', w: 7, lv: .9, pow: 550, salt: .7, dive: 'ia:k@4', ship: 'ia:v:h ib:v:hco3', drug: { 5: 'ksp' }, ask: { 2: 'acid', 4: 'alk', 6: 'adh' }, say: { 2: '산증', 4: '알칼리증', 6: '탈수' }, flow: 'ia:v:h ib:v:hco3 pc:na pc:v:k@3 ia:k@3 pc:h2o@5',
      lead: '집합관에서 H⁺ 분비가 늘면 오줌의 pH가 내려갑니다' },

    { id: 61, n: '탈수', segs: 'p1 dl tal pc', w: 6, lv: 1.9, pow: 600, salt: .5, ask: { 2: 'adh' }, say: { 2: '탈수' }, drug: { 4: 'loop' }, flow: 'p1:glu tal:na pc:na@2 pc:h2o@2 dl:h2o@2 p1:hco3@4',
      lead: 'ADH가 늘면 오줌은 양이 줄고 진해집니다' },
    { id: 62, n: '고칼륨혈증', segs: 'p1 tal dct pc', w: 6, lv: 1.8, pow: 600, salt: .5, ask: { 2: 'ald' }, say: { 2: '고칼륨혈증' }, drug: { 4: 'ksp', 6: 'loop' }, fast: 'p1:glu@4', flow: 'pc:na pc:v:k tal:na p1:glu@2 dct:na@3 tal:ca@4',
      lead: '혈중 K⁺이 높으면 알도스테론이 늘어 주세포가 K⁺을 더 버립니다' },
    { id: 63, n: '저칼슘혈증', segs: 'p2 tal dct pc', w: 6, lv: 1.9, pow: 600, salt: .5, ask: { 2: 'pth' }, say: { 2: '저칼슘혈증' }, drug: { 4: 'thz', 6: ['loop', 'thz'] }, dive: 'dct:na@4', flow: 'tal:na dct:na tal:ca@2 dct:ca@2 p2:glu@2 pc:na@3 p2:hco3@4',
      lead: 'PTH는 콩팥에서 Ca²⁺ 재흡수를 늘리고 인산 재흡수를 줄입니다' },
    { id: 64, n: '카드 띠 · 여덟 줄', segs: 'p1 tal dct pc', w: 6, lv: 1.4, pow: 0, salt: .6, belt: true, flow: 'p1:glu tal:na dct:na@2 pc:na@2 pc:v:k@4 p1:hco3@4',
      lead: '물은 근위세뇨관과 하행각에서는 늘, 집합관에서는 ADH가 있을 때만 지나갑니다' },
    { id: 65, n: '이름표 없는 여덟 줄', segs: 'p2 tal pc ia', w: 6, lv: 1.5, pow: 625, salt: .5, blind: true, ask: { 3: 'anp', 5: 'acid' }, say: { 3: '체액 과다', 5: '산증' }, flow: 'p2:glu tal:na pc:na@2 ia:v:h@2 pc:h2o@3 pc:v:k@4',
      lead: '체액이 넘치면 심방의 ANP가 Na⁺ 재흡수와 RAAS를 억제해 Na⁺과 물을 내보냅니다' },
    { id: 66, n: '대량 출혈', segs: 'p1 tal dct pc', w: 8, lv: 1.3, pow: 650, salt: .5, ship: 'p1:glu tal:na pc:na', fast: 'dct:na@5', dive: 'p1:glu@4', ask: { 2: 'ang', 4: 'pth', 6: 'ald', 8: 'bleed' }, say: { 2: '저혈압', 4: '저칼슘혈증', 6: '고칼륨혈증', 8: '대량 출혈' }, drug: { 3: 'sglt2i', 5: ['loop', 'thz'], 7: 'ksp', 8: 'loop' }, flow: 'p1:glu tal:na dct:na@2 pc:na@2 pc:h2o@3 tal:ca@4 dct:ca@4 pc:v:k@5',
      lead: '피를 많이 흘리면 ADH와 RAAS가 함께 켜져 물과 Na⁺을 붙잡습니다' },
  ];
  const TOK = /^(\w+):(v:)?(\w+?)(?:@(\d+))?(?:x([\d.]+))?$/, streams = s => (s || '').split(' ').filter(Boolean).map(q => { const m = TOK.exec(q); if (!m) throw new Error('흐름을 못 읽음: ' + q); return { seg: m[1], v: !!m[2], k: m[3], from: +m[4] || 1, x: +m[5] || 1 }; });
  /* 물결 하나를 짓는다(w 는 1 부터). 나온 지 오래된 흐름일수록 양이 늘고, 셋째 물결부터 뗏목(*3)이 섞인다. 큰 물결(big)은 한 번에 더 온다.
     out: { flow: [[구간, 무엇, 몇, 사이 초, 늦춤 초] …], drug, ask, say, big }. 무엇 뒤의 *3 은 묶인 수 · ! 빠름 · ~ 숨음 */
  const WAVE = { sec: 13, base: 4.5, step: 2, big: 1.2, raft: .9, fast: 2, fstep: 1.1 };
  function waveOf(S, w) {
    const last = !S.more && w === S.w, big = last || (S.more ? w % 5 === 0 : S.w >= 6 && w === Math.ceil(S.w / 2)), sec = WAVE.sec + Math.min(6, w), up = S.more ? 1 + w * .05 : 1, lv = S.lv * up * (big ? WAVE.big : 1), out = [], r1 = v => Math.round(v * 100) / 100;
    const put = (f, mod, amount, late) => { const c = Math.max(1, Math.round(amount)); out.push([f.seg, (f.v ? 'v:' : '') + f.k + mod, c, r1((sec - late * .5) / c), r1(late)]); };
    S.stream.forEach((f, i) => { const age = w - f.from; if (age < 0) return; put(f, '', (WAVE.base + age * WAVE.step) * f.x * lv, (i * 1.3) % 4); if (age >= 2) put(f, '*3', (age - 1) * WAVE.raft * f.x * lv, 3 + (i * .9) % 3); });
    for (const [key, mod] of [['fast', '!'], ['dive', '~']]) streams(S[key]).forEach((f, i) => { const age = w - f.from; if (age >= 0) put(f, mod, (WAVE.fast + age * WAVE.fstep) * f.x * lv, 2 + i * 1.7); });
    if (last) streams(S.ship).forEach((f, i) => out.push([f.seg, (f.v ? 'v:' : '') + f.k + '*12', 1, 1, 6 + i * 3]));
    return { flow: out, drug: S.drug && S.drug[w], ask: S.ask && S.ask[w], say: (S.say && S.say[w]) || '', big };
  }
  // 한 구간에서 k 를 from(l 물길 · v 핏줄 · c 세포 속)에서 집는 카드들
  const legsOf = (id, seg, side) => (fits(id, seg, side) && (T[id].legs[seg] || T[id].legs[side])) || [];
  const movers = (seg, from, k, ids) => { const out = []; for (const id of ids) for (const side of ['b', 'f']) for (const leg of legsOf(id, seg, side)) if (leg.from === from && leg.k === k) out.push({ id, side, leg }); return out; };
  /* 이 카드들로 모자란 것: [{ seg, k, how }]. how: in 건질(붙잡을) 카드가 없다 · out 세포에서 내보낼 카드가 없다 · pump 펌프가 없다. used 에는 쓰이는 카드가 차곡차곡 모인다 */
  function lacks(list, ids, used = new Set()) {
    const out = [], seen = {}, miss = (seg, k, how) => { const key = seg + k + how; if (!seen[key]) { seen[key] = 1; out.push({ seg, k, how }); } };
    for (const f of list) {
      const a = movers(f.seg, f.v ? 'v' : 'l', f.k, ids)[0]; if (!a) { if (!(f.seg === 'dct' && f.k === 'ca')) miss(f.seg, f.k, 'in'); continue; } used.add(a.id);      // 초기 원위세뇨관의 Ca²⁺ 은 카드가 아니라 PTH 가 건진다
      if (T[a.id].na || (a.id === 'romk' && ['tal', 'pc'].includes(f.seg))) { if (ids.includes('pump')) used.add('pump'); else miss(f.seg, 'na', 'pump'); }
      for (const k of new Set(a.leg.cell || [])) { const b = movers(f.seg, 'c', k, ids)[0]; if (b) used.add(b.id); else miss(f.seg, k, 'out'); }
      if (a.id === 'aqp1' && f.seg !== 'dl' && !movers(f.seg, 'l', 'glu', ids).length && !movers(f.seg, 'l', 'hco3', ids).length) miss(f.seg, 'h2o', 'in');
      if (f.seg === 'tal' && f.k === 'ca') for (const id of ['nkcc2', 'clc']) if (ids.includes(id)) used.add(id);
    }
    return out;
  }
  const sorted = ids => Object.keys(T).filter(id => ids.has ? ids.has(id) : ids.includes(id));
  const finishStage = (S, pool, horms) => {
    S.segs = Array.isArray(S.segs) ? S.segs : S.segs.split(' '); S.stream = streams(S.flow); S.wait = S.wait || 12; S.learn = S.add || []; S.newHorm = S.horm || [];
    S.pool = pool; S.horm = horms.filter(h => HORM[h].hit.some(g => S.segs.includes(g))); const used = new Set(['pump']); lacks(S.stream, pool, used); S.need = sorted(used); S.bag = S.need.slice(); return S;
  };
  const STAGES = [], got = { cards: new Set(), horm: [] };
  RAW.forEach(r => { const S = Object.assign({}, r, { ch: Math.floor(r.id / 10), no: r.id % 10 }); (r.add || []).forEach(id => got.cards.add(id)); (r.horm || []).forEach(h => got.horm.push(h)); finishStage(S, sorted(got.cards), got.horm); S.waves = Array.from({ length: S.w }, (_, i) => waveOf(S, i + 1)); STAGES.push(S); });
  /* 끝없이 버티기. 구간 넷을 여덟에서 뽑고(흐르는 차례로 놓는다), 물결은 부를 때마다 하나씩 짓는다 */
  const FLOW = { p1: ['glu', 'hco3@3', 'v:pah@7'], p2: ['glu', 'hco3@2', 'v:pah@5'], dl: ['h2o'], tal: ['na', 'ca@4'], dct: ['na@2', 'ca@5'], pc: ['na', 'v:k@3', 'h2o@5'], ia: ['v:h', 'k@4'], ib: ['v:hco3@2'] };
  const ENDLESS = 99;
  function endless(R) {
    let S, segs, drugs, asks; do {      // 카드가 너무 많이 드는 짝은 다시 뽑는다
      const all = ORDER.slice(); segs = []; while (segs.length < 4) segs.push(all.splice(Math.floor(R() * all.length), 1)[0]); segs.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
      drugs = Object.keys(DRUG).filter(d => segs.includes(DRUG[d].seg)); asks = Object.keys(ASK).filter(a => ({ ang: ['p1', 'p2'], pth: ['dct'], adh: ['pc'], ald: ['pc'], anp: ['pc', 'tal', 'dct', 'dl'], bleed: ['pc'], acid: ['ia'], alk: ['ib'], lowk: ['ia'] }[a]).some(s => segs.includes(s)));
      S = finishStage({ id: ENDLESS, ch: 0, no: 0, n: '끝없이 버티기', segs, w: Infinity, lv: .9, pow: 600, salt: .6, more: true, drug: {}, ask: {}, flow: segs.flatMap(s => FLOW[s].map(f => `${s}:${f}`)).join(' '), lead: '구간 넷이 할 때마다 바뀝니다. 다섯 물결마다 도움을 하나 고릅니다' }, sorted(got.cards), got.horm);
    } while (S.need.length > 11);
    S.waves = []; S.wave = i => { while (S.waves.length <= i) { const w = S.waves.length + 1; if (w > 2 && w % 3 === 0 && drugs.length) S.drug[w] = drugs[Math.floor(R() * drugs.length)]; if (w > 1 && w % 4 === 2 && asks.length) S.ask[w] = asks[Math.floor(R() * asks.length)]; S.waves.push(waveOf(S, w)); } return S.waves[i]; };
    return S;
  }
  /* 가게. ATP 로 산다(사면 모든 판에서 계속 남는다). price 단계마다 값 · tx 그 단계에서 되는 일 */
  const SHOP = [
    { id: 'start', n: '모아 둔 기울기', img: 'pow', price: [40, 80, 140], tx: v => `판을 시작할 때 Na⁺ 기울기 +${v * 50}` },
    { id: 'pump', n: '부지런한 펌프', img: 'pump', price: [60, 120, 200], tx: v => `펌프가 기울기를 ${v * 10}% 더 빨리 냅니다` },
    { id: 'cool', n: '빠른 손', img: 'cards', price: [60, 120, 200], tx: v => `카드가 쉬는 시간 −${v * 15}%` },
    { id: 'slot', n: '카드 자리', img: 'deck', price: [80, 160], tx: v => `가져갈 수 있는 카드 +${v}` },
    { id: 'horm', n: '오래가는 호르몬', img: 'h:adh', price: [60, 120], tx: v => `호르몬이 ${v * 4}초 더 듣습니다` },
    { id: 'lock', n: '자물쇠 따기', img: 'drug', price: [60, 120], tx: v => `약에 잠긴 것이 두드리기 ${3 - v}번에 풀립니다` },
    { id: 'gate', n: '물꼬 하나 더', img: 'gate', price: [240], tx: () => '구간마다 물꼬가 두 번 막아 줍니다' },
  ];
  // 끝없이 버티기에서 다섯 물결마다 고르는 도움
  const GIFT = {
    gate: { n: '물꼬 다시 달기', img: 'gate', tx: '구간마다 물꼬를 하나씩 더 답니다' }, hp: { n: '수액', img: 'i:h2o', tx: '체액 +30' }, pow: { n: '기울기 한 더미', img: 'pow', tx: 'Na⁺ 기울기 +300' },
    grow: { n: '펌프 키우기', img: 'pump', tx: '세운 펌프가 모두 한 단계씩 큽니다' }, horm: { n: '호르몬 모두 준비', img: 'h:ald', tx: '호르몬이 바로 준비되고, 앞으로 4초 더 듣습니다' }, cool: { n: '빠른 손', img: 'cards', tx: '카드가 쉬는 시간 −20%' },
  };
  return { MEM, SEG, ORDER, COLS, T, ITEM, NEXT, HORM, DRUG, ASK, CH, RULE, STAGES, ENDLESS, SHOP, GIFT, endless, waveOf, WAVE, streams, movers, lacks, legsOf, sorted, fits, whyNot, hormNot };
})();
if (typeof module !== 'undefined') module.exports = DATA;
