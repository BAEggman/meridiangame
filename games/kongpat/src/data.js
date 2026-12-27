/* 콩팥 수비대 — 자료. 자리(구간 × 막)와 수송체의 짝, 호르몬과 약의 표적, 판. 짝은 모두 생물 덱 L17a~f · 배설계 카드에 있는 것만 쓴다. */
const DATA = (() => {
  'use strict';
  const MEM = { f: '관강막', b: '기저외측막' };
  // 구간. n 이름 · s 짧은 이름 · hint 어떻게 알아보나(이름표를 가린 판에서 풀이로 나온다)
  const SEG = {
    p1: { n: '근위세뇨관 앞부분', s: '근위 앞부분', hint: '솔가지(솔가장자리)가 달린 첫 구간' },
    p2: { n: '근위세뇨관 뒷부분', s: '근위 뒷부분', hint: '솔가지가 달렸고 헨레고리 바로 앞' },
    dl: { n: '하행각', s: '하행각', hint: '벽에 맨 구멍만 난 얇은 구간' },
    tal: { n: '굵은 상행각', s: '굵은 상행각', hint: '역청을 발라 물이 못 나가는 올라오는 길' },
    dct: { n: '초기 원위세뇨관', s: '초기 원위', hint: '역청을 바른, 꺾인 뒤 첫 구간' },
    pc: { n: '집합관 주세포', s: '주세포', hint: '왕관을 쓴 주인의 방' },
    ia: { n: 'A형(α) 사이세포', s: 'α 사이세포', hint: '알껍질 방' },
    ib: { n: 'B형(β) 사이세포', s: 'β 사이세포', hint: '베옷을 두른 방' },
  };
  // 수송체. home 집(구간: 막) · cost 값 · cyc 한 번 도는 데 걸리는 초(1단) · does 하는 일 한 줄 · where 집을 글로
  const T = {
    sglt2: { n: 'SGLT2', home: { p1: 'f' }, cost: 70, cyc: 1, take: { na: 1, glu: 1 }, does: 'Na⁺ 하나와 포도당 하나를 함께 들인다', where: '근위세뇨관 앞부분 · 관강막' },
    sglt1: { n: 'SGLT1', home: { p2: 'f' }, cost: 70, cyc: 1, take: { na: 2, glu: 1 }, does: 'Na⁺ 둘과 포도당 하나를 함께 들인다', where: '근위세뇨관 뒷부분 · 관강막' },
    nhe3: { n: 'NHE3', home: { p1: 'f', p2: 'f', tal: 'f' }, cost: 70, cyc: .8, take: { na: 1 }, does: 'Na⁺을 들이고 H⁺을 내보내 HCO₃⁻을 되찾는다', where: '근위세뇨관 · 관강막' },
    napi: { n: '인산 공동수송체', s: '인산 수송체', home: { p1: 'f', p2: 'f' }, cost: 60, cyc: 1, take: { na: 1, pi: 1 }, does: '인산을 Na⁺과 함께 들인다', where: '근위세뇨관 · 관강막' },
    aqp1: { n: 'AQP1', home: { p1: 'f', p2: 'f', dl: 'f' }, cost: 50, cyc: .4, take: { h2o: 1 }, does: '늘 열린 물 구멍', where: '근위세뇨관 · 하행각' },
    glut: { n: 'GLUT', home: { p1: 'b', p2: 'b' }, cost: 50, cyc: .7, give: { glu: 1 }, does: '포도당을 핏줄 쪽으로 내보낸다(촉진확산)', where: '근위세뇨관 · 기저외측막' },
    pump: { n: 'Na⁺/K⁺ 펌프', home: { p1: 'b', p2: 'b', tal: 'b', dct: 'b', pc: 'b', ia: 'b', ib: 'b', dl: 'b' }, cost: 60, cyc: 1.35, give: { na: 3 }, does: 'ATP로 Na⁺ 셋을 핏줄로, K⁺ 둘을 안으로', where: '기저외측막 어디나' },
    nkcc2: { n: 'NKCC2', home: { tal: 'f' }, cost: 80, cyc: .9, take: { na: 1, k: 1, cl: 2 }, does: 'Na⁺ 하나 · K⁺ 하나 · Cl⁻ 둘을 함께 들인다', where: '굵은 상행각 · 관강막' },
    romk: { n: 'ROMK', home: { tal: 'f', pc: 'f', dct: 'f' }, cost: 50, cyc: .7, does: 'K⁺을 관강으로 내보낸다', where: '굵은 상행각 · 주세포의 관강막' },
    clc: { n: 'Cl⁻ 통로', home: { tal: 'b', dct: 'b', ia: 'b', ib: 'b' }, cost: 50, cyc: .45, give: { cl: 1 }, does: 'Cl⁻을 핏줄 쪽으로 내보낸다', where: '굵은 상행각 · 기저외측막' },
    ncc: { n: 'NCC', home: { dct: 'f' }, cost: 70, cyc: .8, take: { na: 1, cl: 1 }, does: 'Na⁺ 하나와 Cl⁻ 하나를 함께 들인다', where: '초기 원위세뇨관 · 관강막' },
    enac: { n: 'ENaC', home: { pc: 'f' }, cost: 70, cyc: .75, take: { na: 1 }, does: 'Na⁺이 지나는 통로', where: '집합관 주세포 · 관강막' },
    aqp2: { n: 'AQP2', home: { pc: 'f' }, cost: 60, cyc: .4, take: { h2o: 1 }, does: 'ADH가 와야 열리는 물 창', where: '집합관 주세포 · 관강막' },
    aqp34: { n: 'AQP3 · 4', home: { pc: 'b' }, cost: 50, cyc: .4, give: { h2o: 1 }, does: '물을 핏줄 쪽으로 내보내는 창', where: '집합관 주세포 · 기저외측막' },
    hatp: { n: 'H⁺ 펌프', home: { ia: 'f', ib: 'b' }, cost: 70, cyc: 1, does: 'ATP로 H⁺을 밀어낸다', where: 'α는 관강막 · β는 기저외측막' },
    hkatp: { n: 'H⁺/K⁺ 펌프', home: { ia: 'f' }, cost: 80, cyc: .85, does: 'H⁺을 밀어내고 K⁺을 들인다', where: 'α 사이세포 · 관강막' },
    ae: { n: 'Cl⁻/HCO₃⁻ 교환체', s: '교환체', home: { ia: 'b', ib: 'f' }, cost: 60, cyc: 1, does: 'Cl⁻을 받고 HCO₃⁻을 내보낸다', where: 'α는 기저외측막 · β는 관강막' },
  };
  const fits = (id, seg, side) => T[id].home[seg] === side;
  // 짐. gold 되찾았을 때 받는 값 · hurt 새어 나갔을 때 잃는 체액 · ok 는 오줌으로 나가도 되는 것
  const ITEM = {
    na: { n: 'Na⁺', gold: 4, hurt: 2 }, glu: { n: '포도당', gold: 6, hurt: 3 }, cl: { n: 'Cl⁻', gold: 3, hurt: 1 }, hco3: { n: 'HCO₃⁻', gold: 6, hurt: 3 }, h2o: { n: '물', gold: 3, hurt: 1 },
    pi: { n: '인산', gold: 6, hurt: 2 }, ca: { n: 'Ca²⁺', gold: 6, hurt: 2 }, k: { n: 'K⁺', gold: 6, hurt: 0, ok: 1 }, h: { n: 'H⁺', gold: 6, hurt: 0, ok: 1 },
    urea: { n: '요소', gold: 0, hurt: 0, ok: 1 }, cre: { n: '크레아티닌', gold: 0, hurt: 0, ok: 1 }, inu: { n: '이눌린', gold: 0, hurt: 0, ok: 1 }, drug: { n: '약', gold: 0, hurt: 0, ok: 1 },
  };
  // 호르몬(던지는 것). hit 듣는 구간
  const HORM = {
    ang: { n: '안지오텐신 II', s: '안지오텐신', hit: ['p1', 'p2'], dur: 10, cool: 26, does: '근위세뇨관의 Na⁺ 재흡수를 늘린다', c: '#e8792b' },
    pth: { n: 'PTH', hit: ['dct'], dur: 12, cool: 24, does: '초기 원위세뇨관의 Ca²⁺ 재흡수를 늘린다', c: '#8a94a0' },
    ald: { n: '알도스테론', hit: ['pc'], dur: 12, cool: 26, does: '주세포의 ENaC · 펌프 · K⁺ 분비를 늘린다', c: '#c98a1c' },
    adh: { n: 'ADH', hit: ['pc'], dur: 16, cool: 20, does: '주세포 관강막에 AQP2를 끼운다', c: '#2a8dff' },
  };
  // 약(금빛 자물쇠). hit 막는 수송체
  const DRUG = {
    gliflozin: { n: 'SGLT2 억제제', hit: 'sglt2', tip: 'SGLT2가 막히면 포도당이 오줌으로 나간다' },
    furosemide: { n: '푸로세미드', hit: 'nkcc2', tip: '루프 이뇨제 → NKCC2. 수질의 소금도 옅어져 물까지 샌다' },
    thiazide: { n: '티아지드', hit: 'ncc', tip: '티아지드 → 초기 원위세뇨관의 NCC' },
    amiloride: { n: '아밀로라이드', hit: 'enac', tip: 'ENaC를 막으면 K⁺ 분비도 준다. 그래서 K⁺ 보존성 이뇨제' },
  };
  // 짐 한 묶음(함께 떠내려오는 것)
  const P = { sg: ['na', 'glu'], sg1: ['na', 'na', 'glu'], bi: ['na', 'hco3'], ph: ['na', 'pi'], w: ['h2o'], ww: ['h2o', 'h2o'], n: ['na'], lo: ['na', 'cl', 'cl', 'na', 'cl', 'cl', 'k'], lk: ['na', 'cl', 'cl', 'k'], nc: ['na', 'cl'], ca: ['ca'], in: ['inu'], cr: ['cre'], ur: ['urea'] };
  /* 판. path 물길(꺾이는 점들) · vein 핏줄 · cells [구간, x, z, 물길이 있는 쪽(위 −1 · 아래 1), 앞자리 수, 뒷자리 수]
     waves 는 [묶음, 몇 번, 몇 초마다, 언제부터] 의 모음. v 는 핏줄로 떠오는 것, drug 는 약 */
  const U = (r = 6.9) => [[-12, -3.65], [r, -3.65], [r, 3.65], [-12, 3.65]], UV = (r = 6.9) => [[r - 2, 0], [-12, 0]];      // 가운데 핏줄을 물길이 U 자로 감싼다
  const up = (seg, x, f = 2, b = 2) => [seg, x, -1.86, -1, f, b], dn = (seg, x, f = 2, b = 2) => [seg, x, 1.86, 1, f, b];
  // free: 이 판에서는 흘러가도 되는 것. Na⁺ 은 앞 구간이 놓쳐도 다음 구간이 이어받으므로 마지막 구간(집합관)이 있는 판에서만 지킨다
  const STAGES = [
    { id: 1, n: '근위세뇨관 앞부분', lead: '포도당은 여기서 놓치면 오줌으로 샌다', path: U(), vein: UV(), gold: 200, wait: 0, free: ['na'], bag: ['sglt2', 'glut', 'pump', 'nkcc2', 'ncc', 'enac'], fresh: ['sglt2', 'glut', 'pump'],
      cells: [up('p1', -4.8), up('p1', -1.3), up('p1', 2.2), dn('p1', 2.2), dn('p1', -1.6)],
      waves: [[['sg', 6, 1.7, 0], ['n', 3, 3, 1]], [['sg', 11, 1.1, 0], ['n', 4, 3, 1]], [['sg', 16, .8, 0], ['n', 5, 2.5, 1], ['in', 1, 1, 5]], [['sg', 12, .95, 0], ['sg', 16, .42, 12], ['n', 6, 3, 1]], [['sg', 40, .42, 0], ['n', 8, 2, 1], ['cr', 2, 5, 4]]] },
    { id: 2, n: '근위세뇨관 전체', lead: '포도당 · HCO₃⁻ · 인산 · 물을 모두 되찾는다', path: U(), vein: UV(), gold: 400, wait: 20, free: ['na'], bag: ['sglt2', 'sglt1', 'nhe3', 'napi', 'aqp1', 'glut', 'pump', 'nkcc2'], fresh: ['nhe3', 'aqp1', 'sglt1', 'napi'], horm: ['ang'], drugs: ['gliflozin'],
      cells: [up('p1', -6), up('p1', -2.85), up('p1', .3), up('p1', 3.45), dn('p2', 3.2), dn('p2', -.1), dn('p2', -3.4)],
      waves: [[['bi', 9, 1.5, 0], ['n', 3, 3, 1]], [['bi', 9, 1.5, 0], ['w', 10, 1.2, 2]], [['sg', 10, 1.3, 0], ['bi', 8, 1.5, .7], ['w', 10, 1.1, 2]], [['sg1', 11, 1.2, 0], ['ph', 8, 1.5, 1], ['w', 12, .9, 3], ['n', 5, 2, 1], ['in', 1, 1, 6]], [['sg', 14, 1, 2], ['n', 8, 1.6, 2], ['bi', 9, 1.5, 1], ['w', 14, .9, 3], ['drug:gliflozin', 1, 1, 0]], [['sg', 12, 1, 0], ['sg1', 10, 1.3, .5], ['bi', 13, 1, 1], ['ph', 9, 1.5, 2], ['n', 8, 1.7, 1], ['w', 28, .5, 1]]] },
    { id: 3, n: '헨레고리', lead: '굵은 상행각이 속질을 짜게 만들어야 하행각에서 물이 나간다', path: U(), vein: UV(), gold: 380, wait: 22, salt: 1, free: ['na'], bag: ['aqp1', 'nkcc2', 'romk', 'clc', 'pump', 'aqp2', 'ncc', 'glut'], fresh: ['nkcc2', 'romk', 'clc', 'aqp1'], drugs: ['furosemide'],
      cells: [up('dl', -2.85, 2, 0), up('dl', .3, 2, 0), up('dl', 3.45, 2, 0), dn('tal', 3.3), dn('tal', 0), dn('tal', -3.3)],
      waves: [[['lk', 4, 2.4, 0], ['lo', 2, 4, 9]], [['lo', 5, 3, 0], ['w', 6, 1.6, 9]], [['lo', 7, 2.4, 0], ['w', 14, 1.1, 3], ['ca', 3, 4, 4]], [['lo', 9, 2, 0], ['w', 20, .8, 3], ['ur', 2, 5, 3]], [['lo', 8, 2.1, 2], ['w', 18, .9, 3], ['ca', 3, 4, 5], ['drug:furosemide', 1, 1, 0]], [['lo', 14, 1.45, 0], ['w', 34, .55, 2], ['ca', 5, 3, 3]]] },
    { id: 4, n: '초기 원위세뇨관', lead: 'NKCC2의 방과 NCC의 방을 가른다', path: U(), vein: UV(), gold: 400, wait: 20, free: ['na'], bag: ['nkcc2', 'ncc', 'romk', 'clc', 'pump', 'enac', 'aqp1', 'glut'], fresh: ['ncc'], horm: ['pth'], drugs: ['thiazide'],
      cells: [up('tal', -6), up('tal', -2.85), up('dct', .3, 2, 1), up('dct', 3.45, 2, 1), dn('dct', 3.2, 2, 1), dn('dct', -.1, 2, 1), dn('dct', -3.4, 2, 1)],
      waves: [[['nc', 10, 1.3, 0], ['n', 4, 3, 1]], [['lo', 5, 2.8, 0], ['nc', 8, 1.4, 2], ['n', 5, 2.4, 1]], [['nc', 15, .95, 0], ['lo', 5, 2.8, 1], ['n', 7, 2, 1], ['ca', 4, 2.6, 3]], [['nc', 20, .75, 0], ['lo', 7, 2.3, 1], ['n', 9, 1.7, 1], ['ca', 5, 2.4, 2]], [['nc', 18, .85, 2], ['lo', 6, 2.6, 1], ['n', 8, 1.8, 2], ['drug:thiazide', 1, 1, 0]], [['nc', 32, .52, 0], ['lo', 10, 1.8, 1], ['n', 14, 1.2, 1], ['ca', 7, 2, 2]]] },
    { id: 5, n: '집합관 주세포', lead: '마지막 구간. Na⁺과 물은 되찾고 넘치는 K⁺은 버린다', path: U(), vein: UV(), gold: 420, wait: 22, bag: ['enac', 'romk', 'aqp2', 'aqp34', 'pump', 'ncc', 'nkcc2', 'clc'], fresh: ['enac', 'romk', 'aqp2', 'aqp34'], horm: ['ald', 'adh'], drugs: ['amiloride'],
      cells: [up('pc', -5, 3, 2), up('pc', -1.4, 3, 2), up('pc', 2.2, 3, 2), dn('pc', 2.4, 3, 2), dn('pc', -1.6, 3, 2)],
      waves: [[['n', 10, 1.2, 0]], [['n', 18, .85, 0], ['v:k', 4, 1.8, 0]], [['n', 18, .85, 0], ['w', 12, .9, 2], ['v:k', 5, 1.6, 0]], [['n', 28, .6, 0], ['w', 18, .75, 2], ['v:k', 7, 1.4, 0]], [['n', 26, .7, 1], ['v:k', 6, 1.6, 0], ['w', 12, 1, 3], ['drug:amiloride', 1, 1, 0]], [['n', 54, .36, 0], ['w', 34, .5, 1], ['v:k', 10, 1.2, 0]]] },
    { id: 6, n: '사이세포', lead: '산증은 α가, 알칼리증은 β가 맡는다', path: U(), vein: UV(), gold: 330, wait: 20, bag: ['hatp', 'hkatp', 'ae', 'pump', 'enac', 'romk', 'aqp2', 'aqp34'], fresh: ['hatp', 'hkatp', 'ae'], horm: ['ald', 'adh'],
      cells: [up('ia', -5.2, 2, 1), up('ib', -1.7, 1, 2), up('pc', 1.8, 3, 2), dn('ib', 3, 1, 2), dn('ia', -.5, 2, 1), dn('pc', -4, 3, 2)],
      waves: [[['v:h', 6, 2, 0]], [['v:hco3', 7, 1.8, 0]], [['v:h', 8, 1.7, 0], ['n', 8, 1.5, 2]], [['v:hco3', 8, 1.6, 0], ['v:h', 6, 2.1, 8], ['n', 12, 1.1, 1]], [['v:h', 12, 1.1, 0], ['w', 12, .9, 2], ['n', 10, 1.2, 1]], [['v:h', 11, 1.5, 0], ['v:hco3', 11, 1.5, .7], ['n', 20, .8, 0], ['v:k', 5, 2, 12]]] },
    { id: 7, n: '콩팥 전체', lead: '여섯 구간을 한 물길에서 지킨다', path: U(8), vein: UV(8), wide: 1, gold: 860, wait: 26, salt: 1, bag: null, fresh: [], horm: ['ang', 'pth', 'ald', 'adh'], drugs: ['furosemide', 'thiazide', 'amiloride'],
      cells: [up('p1', -7), up('p1', -4.1), up('p2', -1.2), up('dl', 1.7, 2, 0), up('dl', 4.6, 2, 0), dn('tal', 4.6), dn('tal', 1.7), dn('dct', -1.2, 2, 1), dn('pc', -4.1, 3, 2), dn('ia', -7, 2, 1)],
      waves: [[['sg', 8, 1.4, 0]], [['sg', 7, 1.5, 0], ['lk', 5, 2.6, 1]], [['sg', 8, 1.5, 0], ['bi', 6, 1.6, .6], ['lk', 5, 2.6, 1], ['w', 8, 1.4, 2]], [['drug:furosemide', 1, 1, 0], ['sg', 8, 1.4, 1], ['lk', 7, 2.1, 2], ['w', 12, 1.1, 3], ['n', 6, 2, 2]], [['sg1', 8, 1.4, 0], ['bi', 8, 1.5, .5], ['nc', 9, 1.4, 1], ['v:h', 5, 2.2, 6], ['w', 14, .9, 2]], [['drug:thiazide', 1, 1, 0], ['drug:amiloride', 1, 1, 6], ['sg', 10, 1.2, 1], ['nc', 11, 1.2, 2], ['n', 12, 1.3, 1], ['v:k', 4, 2.4, 22]], [['sg', 14, 1, 0], ['bi', 10, 1.3, .5], ['ph', 5, 2.4, 1], ['lk', 10, 1.6, 1], ['n', 10, 1.5, 1], ['w', 26, .6, 1], ['v:h', 6, 2, 4], ['v:k', 4, 2.6, 22], ['ca', 4, 2.8, 2]]] },
  ];
  return { MEM, SEG, T, ITEM, HORM, DRUG, P, STAGES, fits };
})();
if (typeof module !== 'undefined') module.exports = DATA;
