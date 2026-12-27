/* 콩팥 수비대 — 환자 여섯 · 끝없이 버티기 · 별로 키우기의 자료. data.js 다음에 읽는다.
   근거: 배설계 카드(산증 → α · 알칼리증 → β · ADH · 알도스테론 · ANP와 안지오텐신 II · 이뇨제의 표적)와 L17a ~ f · L49a ~ c.
   카드에 없는 것은 둘이다: 설사하면 산증, 토하면 알칼리증이 된다는 것(일반 교과서). */
Object.assign(DATA, (() => {
  'use strict';
  const { STAGES, HORM, DRUG, T, SEG } = DATA, U = (r = 6.9) => [[-12, -3.65], [r, -3.65], [r, 3.65], [-12, 3.65]], UV = (r = 6.9) => [[r - 2, 0], [-12, 0]], up = (seg, x, f = 2, b = 2) => [seg, x, -1.86, -1, f, b], dn = (seg, x, f = 2, b = 2) => [seg, x, 1.86, 1, f, b];

  // ---------- 처방: 늘릴까 줄일까 ----------
  // img 그림 열쇠 · verb 두 단추의 글(없으면 늘린다 · 줄인다)
  const CARE = {
    ia: { n: 'α 사이세포', img: 'c:ia' }, ib: { n: 'β 사이세포', img: 'c:ib' }, nhe3: { n: 'NHE3', img: 'nhe3' }, nh3: { n: '암모니아 생성', img: 'c:nh3' }, nkcc2: { n: 'NKCC2', img: 'nkcc2' }, urea: { n: '요소 재순환', img: 'i:urea' },
    adh: { n: 'ADH', img: 'h:adh' }, ald: { n: '알도스테론', img: 'h:ald' }, ang: { n: '안지오텐신 II', img: 'h:ang' }, anp: { n: 'ANP', img: 'h:anp' }, renin: { n: '레닌', img: 'c:renin' }, insulin: { n: '인슐린', img: 'c:insulin' }, glucagon: { n: '글루카곤', img: 'c:glucagon' }, sool: { n: '술', img: 'c:sool', verb: ['더 마신다', '끊는다'] },
  };
  for (const d in DRUG) CARE[d] = { n: DRUG[d].n, img: 'drug', verb: ['쓴다', '쓰지 않는다'] };
  /* 처방 한 장. id 무엇 · a 답(1 늘린다 · 쓴다 / −1 줄인다) · line 물음 앞의 한 줄 · why 까닭
     fx 맞히면(틀려도 까닭을 읽은 뒤) 일어나는 일: spell 던질 것이 생김 · boost [무엇, 몇 배] · rest 쉬게 함 · drift 바늘이 저절로 가는 힘 · salt 속질이 짜짐 · quick 더 자주 던짐 */
  const rx = (id, a, line, why, fx) => ({ id, a, line, why, fx: fx || {}, key: 'c:' + id + (a > 0 ? '+' : '-') });

  /* ---------- 환자 ----------
     vital 바늘: from 처음 · lo ~ hi 정상 · by 무엇이 일어나면 얼마나 움직이나
       s:짐 핏줄로 되찾음 · x:짐 오줌으로 나감 · v:짐 핏줄에 남음 · fizz NHE3가 HCO₃⁻을 되찾음 · ia · ib 사이세포가 한 번 돎
     drain 바늘이 정상을 벗어난 만큼 1초에 주는 기력 · pre 환자가 본디 갖고 있던 수송체 · pay 오줌으로 나가면 받는 코인 · poor 되찾아도 코인이 없는 것 */
  const PATIENTS = [
    { id: 'c1', n: '설사하는 환자', who: 'c1', state: '산증', say: '사흘째 설사를 해요.', lead: '설사로 HCO₃⁻을 잃어 피가 산성이 되었습니다', ends: '산증 → α 사이세포가 H⁺을 버리고, NHE3가 HCO₃⁻을 되찾습니다.',
      vital: { n: '혈액 pH', from: 7.17, lo: 7.35, hi: 7.45, min: 7, max: 7.8, fix: 2, by: { ia: .0062, fizz: .003, 'x:hco3': -.006, 'v:h': -.02, ib: -.006 } }, drain: .6, acid: 'ib',
      path: U(), vein: UV(), gold: 260, wait: 17, free: ['na'], bag: ['nhe3', 'hatp', 'hkatp', 'ae', 'pump', 'enac', 'clc', 'glut'],
      cells: [up('p1', -5.6), up('p1', -2.3), up('p2', 1), dn('ib', 3.2, 1, 2), dn('ia', -.1, 2, 1), dn('ia', -3.4, 2, 1)], pre: '0f:nhe3 0b:pump 3f:ae 3b:hatp',
      asks: [rx('ia', 1, '피가 산성입니다. 넘치는 H⁺을 버려야 합니다.', '산증에서는 α 사이세포가 H⁺을 오줌으로 버리고 HCO₃⁻을 핏줄로 돌려보냅니다', { boost: ['ia', 1.5] }), rx('ib', -1, 'β 사이세포도 함께 일하고 있습니다.', 'β 사이세포는 HCO₃⁻을 오줌으로 버립니다. 산증에서 일하면 더 나빠집니다', { rest: 'ib' }), rx('nhe3', 1, '걸러진 HCO₃⁻이 물길에 떠내려갑니다.', '근위세뇨관의 NHE3가 H⁺을 내보내며 HCO₃⁻을 되찾습니다', { boost: ['nhe3', 1.6] }), rx('nh3', 1, 'H⁺을 실어 나를 것이 더 있어야 합니다.', '근위세뇨관이 암모니아를 더 만들면 H⁺을 실어 버리고, 새 HCO₃⁻도 생깁니다', { drift: .0016 })],
      waves: [[['v:h', 7, 1.9, 0], ['bi', 8, 1.6, 0]], [['v:h', 9, 1.6, 0], ['bi', 11, 1.3, 0], ['n', 4, 3, 1]], [['v:h', 11, 1.4, 0], ['bi', 16, .95, 0], ['n', 5, 2.6, 1]], [['v:h', 17, 1, 0], ['bi', 21, .8, 0], ['n', 6, 2.4, 1]]] },
    { id: 'c2', n: '토하는 환자', who: 'c2', state: '알칼리증', say: '어젯밤부터 계속 토했어요.', lead: '위산(H⁺)을 토해 내 피가 염기성이 되었습니다', ends: '알칼리증 → β 사이세포가 HCO₃⁻을 버립니다. 물도 잃었으니 ADH가 나옵니다.',
      vital: { n: '혈액 pH', from: 7.6, lo: 7.35, hi: 7.45, min: 7, max: 7.8, fix: 2, by: { ib: -.0066, 'v:hco3': .026, ia: .006 } }, drain: .65, acid: 'ia',
      path: U(), vein: UV(), gold: 280, wait: 17, free: ['na', 'hco3'], bag: ['hatp', 'hkatp', 'ae', 'aqp2', 'aqp34', 'pump', 'enac', 'aqp1'],
      cells: [up('ib', -5.6, 1, 2), up('ib', -2.3, 1, 2), up('ia', 1, 2, 1), dn('pc', 3.2, 3, 2), dn('ib', -.3, 1, 2), dn('pc', -3.8, 3, 2)], pre: '2f:hatp 2b:ae',
      asks: [rx('ib', 1, '피가 염기성입니다. 넘치는 HCO₃⁻을 버려야 합니다.', '알칼리증에서는 β 사이세포가 HCO₃⁻을 오줌으로 버립니다', { boost: ['ib', 1.5] }), rx('ia', -1, 'α 사이세포도 함께 일하고 있습니다.', 'α 사이세포는 H⁺을 버리고 HCO₃⁻을 되돌립니다. 알칼리증에서 일하면 더 나빠집니다', { rest: 'ia' }), rx('adh', 1, '토하면서 물도 많이 잃었습니다.', '유효순환혈량이 줄면 ADH가 나와 주세포에서 물을 붙잡습니다', { spell: 'adh' }), rx('anp', -1, '심장이 ANP를 내려고 합니다.', 'ANP는 Na⁺과 물을 버리게 합니다. 물을 잃은 몸에는 반대입니다', { gold: 40 })],
      waves: [[['v:hco3', 7, 1.9, 0]], [['v:hco3', 10, 1.5, 0], ['n', 5, 2.4, 1]], [['v:hco3', 13, 1.25, 0], ['w', 12, 1.2, 2]], [['v:hco3', 19, .95, 0], ['w', 24, .75, 1], ['n', 6, 2.4, 1]]] },
    { id: 'c3', n: '오줌이 맹물 같은 환자', who: 'c3', state: '묽은 오줌', say: '물을 마셔도 마셔도 목이 말라요.', lead: '아주 묽은 오줌이 쏟아져 혈장이 진해졌습니다', ends: '요붕증 → ADH가 없어 AQP2가 끼워지지 않습니다. 속질의 소금 기울기는 남아 있습니다.',
      vital: { n: '혈장 농도', unit: 'mOsm', from: 316, lo: 280, hi: 295, min: 262, max: 330, fix: 0, by: { 's:h2o': -.55, 'x:h2o': .22 } }, drain: .6, salt: 1, dry: 1,
      path: U(), vein: UV(), gold: 300, wait: 17, free: ['na', 'cl', 'h2o'], bag: ['aqp1', 'aqp2', 'aqp34', 'nkcc2', 'romk', 'clc', 'pump', 'ncc'],
      cells: [up('tal', -4.4), up('tal', -.6), dn('pc', 3.2, 3, 2), dn('pc', -.4, 3, 2), dn('pc', -4, 3, 2)], pre: '0f:nkcc2 0b:pump',
      asks: [rx('adh', 1, '집합관의 물 창이 모두 닫혀 있습니다.', 'ADH가 와야 주세포 관강막에 AQP2가 끼워집니다. ADH가 모자란 이 병이 요붕증입니다', { spell: 'adh' }), rx('sool', -1, '환자가 술을 좋아합니다.', '술은 ADH 분비를 억누릅니다. 오줌이 더 묽고 많아집니다', { quick: ['adh', .7] }), rx('nkcc2', 1, '창이 열려도 속질이 싱거우면 물이 덜 나갑니다.', '굵은 상행각이 NaCl을 퍼내야 속질이 짜져 집합관에서 물이 빠져나갑니다', { boost: ['nkcc2', 1.6] }), rx('urea', 1, '속질을 더 짜게 할 것이 하나 더 있습니다.', '요소 재순환이 속질을 더 진하게 만들어 오줌을 끝까지 농축합니다', { salt: .25 })],
      waves: [[['lk', 5, 2.4, 0], ['w', 8, 1.5, 0]], [['lk', 6, 2.3, 0], ['w', 16, .9, 0]], [['lk', 8, 1.9, 0], ['w', 24, .7, 0], ['ur', 2, 6, 3]], [['lk', 11, 1.6, 0], ['w', 44, .44, 0], ['ur', 3, 5, 3]]] },
    { id: 'c4', n: '피를 많이 흘린 환자', who: 'c4', state: '대량 출혈', say: '피를 많이 흘렸어요. 어지러워요.', lead: '혈압이 뚝 떨어졌습니다. Na⁺과 물을 붙잡아야 합니다', ends: '대량 출혈 → RAAS와 ADH가 함께 켜져 혈압과 유효순환혈량을 되돌립니다. ANP는 그 반대입니다.',
      vital: { n: '혈압', unit: 'mmHg', from: 72, lo: 100, hi: 130, min: 40, max: 200, fix: 0, by: { 's:na': .38, 's:h2o': .28, 'x:na': -.2, 'x:h2o': -.1 }, ill: -.08 }, drain: .4,
      path: U(), vein: UV(), gold: 340, wait: 17, free: ['na', 'h2o'], bag: ['nhe3', 'aqp1', 'enac', 'aqp2', 'aqp34', 'pump', 'romk', 'ncc'],
      cells: [up('p1', -5.6), up('p1', -2.3), up('p2', 1), dn('pc', 3.2, 3, 2), dn('pc', -.4, 3, 2), dn('pc', -4, 3, 2)], pre: '0b:pump 3f:enac 3b:pump',
      asks: [rx('renin', 1, '콩팥으로 오는 피가 줄었습니다.', '과립세포가 레닌을 내야 안지오텐신 I이 잘려 나오고, ACE가 이것을 II로 바꿉니다', { gold: 40 }), rx('ang', 1, '레닌이 나와 RAAS가 켜집니다.', '안지오텐신 II는 근위세뇨관의 Na⁺ 재흡수를 늘리고 세동맥을 조여 혈압을 올립니다', { spell: 'ang' }), rx('anp', -1, '심방에서 나오는 호르몬입니다.', 'ANP는 안지오텐신 II의 반대입니다. Na⁺ 재흡수와 RAAS를 억눌러 혈압을 낮춥니다', { gold: 40 }), rx('ald', 1, '안지오텐신 II가 부신을 자극했습니다.', '알도스테론이 주세포의 ENaC와 펌프를 늘려 Na⁺을 더 되찾습니다', { spell: 'ald' }), rx('adh', 1, 'Na⁺만으로는 모자랍니다. 물도 붙잡아야 합니다.', '유효순환혈량이 줄면 ADH가 나와 집합관에서 물을 붙잡습니다', { spell: 'adh' })],
      waves: [[['bi', 9, 1.5, 0], ['w', 5, 2.4, 1]], [['bi', 12, 1.2, 0], ['n', 6, 2, 1], ['w', 8, 1.8, 1]], [['bi', 14, 1.05, 0], ['n', 10, 1.4, 1], ['w', 11, 1.3, 1]], [['bi', 16, .95, 0], ['n', 16, 1, 1], ['w', 14, 1.1, 1]], [['bi', 18, .9, 0], ['n', 20, .85, 1], ['w', 26, .65, 1]]] },
    { id: 'c5', n: '몸이 부은 환자', who: 'c5', state: '체액 과다', say: '몸이 붓고 머리가 띵해요.', lead: '체액이 넘쳐 혈압이 높습니다. Na⁺과 물은 버리고 포도당은 지키세요', ends: '체액 과다 → ANP가 Na⁺과 물을 버립니다. 루프 이뇨제는 K⁺도 잃게 하고, 아밀로라이드는 K⁺을 지킵니다.',
      vital: { n: '혈압', unit: 'mmHg', from: 174, lo: 100, hi: 130, min: 40, max: 200, fix: 0, by: { 's:na': .2, 's:h2o': .1, 'x:na': -2, 'x:h2o': -1 } }, drain: .42,
      path: U(), vein: UV(), gold: 230, wait: 17, free: ['na', 'h2o', 'cl'], poor: ['na', 'h2o', 'cl', 'k', 'hco3'], pay: { na: 3, h2o: 2 }, bag: ['sglt2', 'glut', 'pump', 'nkcc2', 'enac', 'sglt1', 'ncc', 'clc'],
      cells: [up('p1', -5.6), up('p1', -2.3), up('p2', 1), dn('tal', 3.2), dn('pc', -.2, 3, 2), dn('pc', -3.8, 3, 2)], pre: '0f:nhe3+1 0b:pump+2 1f:nhe3+1 1b:pump+1 2f:nhe3 2b:pump+1 3f:nkcc2+1 3f:romk+1 3b:pump+1 3b:clc+1 4f:enac+1 4f:romk 4b:pump+1 5f:enac+1 5b:pump+1',
      asks: [rx('anp', 1, '피가 늘어 심방이 늘어났습니다.', '심방에서 나온 ANP가 Na⁺ 재흡수와 RAAS를 억눌러 Na⁺과 물을 버립니다', { spell: 'anp' }), rx('ang', -1, 'RAAS가 아직 켜져 있습니다.', '안지오텐신 II는 ANP의 반대입니다. 근위세뇨관의 Na⁺ 재흡수를 늘려 혈압을 올립니다', { boost: ['nhe3', .55] }), rx('furosemide', 1, '굵은 상행각이 Na⁺을 너무 많이 되찾습니다.', '푸로세미드가 NKCC2를 막습니다. 속질도 싱거워져 물까지 나갑니다', { spell: 'furosemide' }), rx('ald', -1, '주세포도 Na⁺을 되찾고 있습니다.', '알도스테론은 주세포의 ENaC와 펌프를 늘려 Na⁺을 붙잡습니다', { boost: ['enac', .6] }), rx('amiloride', 1, '푸로세미드를 쓰는 동안 K⁺을 많이 잃었습니다.', '아밀로라이드는 ENaC를 막아 Na⁺ 재흡수와 K⁺ 분비를 함께 줄입니다. K⁺ 보존성 이뇨제입니다', { spell: 'amiloride' })],
      waves: [[['sg', 5, 2.6, 0], ['n', 12, 1.1, 1], ['w', 5, 2.4, 2]], [['sg', 7, 1.9, 0], ['bi', 6, 2, 1], ['n', 10, 1.3, 1], ['w', 6, 2, 2]], [['sg', 9, 1.5, 0], ['bi', 7, 1.7, 1], ['lk', 7, 2, 1], ['w', 6, 2, 2]], [['sg', 11, 1.3, 0], ['lk', 9, 1.7, 1], ['n', 10, 1.4, 1], ['w', 8, 1.7, 2]], [['sg', 14, 1.1, 0], ['bi', 8, 1.8, 1], ['lk', 10, 1.6, 1], ['n', 16, 1, 1], ['w', 10, 1.4, 2]]] },
    { id: 'c6', n: '혈당이 높은 환자', who: 'c6', state: '당뇨', say: '목이 마르고 오줌이 잦아요.', lead: '혈당이 높아 걸러진 포도당이 넘칩니다. 오줌으로 내보내 혈당을 낮추세요', ends: '당뇨 → SGLT2를 막으면 포도당이 오줌으로 나가 혈당이 내려갑니다. 케톤산이 쌓이면 α 사이세포가 H⁺을 버립니다.',
      vital: { n: '혈당', unit: 'mg/dL', from: 360, lo: 70, hi: 180, min: 40, max: 420, fix: 0, by: { 's:glu': .8, 'x:glu': -4.2 } }, drain: .62,
      path: U(), vein: UV(), gold: 300, wait: 17, free: ['na', 'glu'], poor: ['glu'], pay: { glu: 4 }, bag: ['hatp', 'ae', 'aqp2', 'aqp34', 'pump', 'sglt2', 'glut', 'hkatp'],
      cells: [up('p1', -5.6), up('p1', -2.3), up('p2', 1, 1, 2), dn('ia', 3.3, 2, 1), dn('pc', -.2, 3, 2), dn('ia', -3.7, 2, 1)], pre: '0f:sglt2+2 0b:glut+1 0b:pump+1 1f:sglt2+2 1b:glut+1 1b:pump+1 2f:sglt1 2b:glut 2b:pump',
      asks: [rx('gliflozin', 1, '근위세뇨관이 포도당을 열심히 되찾고 있습니다.', 'SGLT2를 막으면 되찾지 못한 포도당이 오줌으로 나가 혈당이 내려갑니다', { spell: 'gliflozin' }), rx('insulin', 1, '이자의 β세포가 약해져 있습니다.', '인슐린은 혈당을 내리는 대표 호르몬입니다. 간이 포도당을 글리코젠으로 저장합니다', { drift: -1.1 }), rx('ia', 1, '지방을 태우며 생긴 케톤산이 쌓였습니다.', '피가 산성으로 기울면 α 사이세포가 H⁺을 오줌으로 버립니다', { boost: ['ia', 1.5] }), rx('glucagon', -1, '간이 포도당을 내보내고 있습니다.', '글루카곤은 간의 글리코젠을 헐어 혈당을 올립니다', { drift: -.8 }), rx('adh', 1, '오줌이 잦아 물도 많이 잃었습니다.', '혈장이 진해지면 ADH가 나와 집합관에서 물을 붙잡습니다', { spell: 'adh' })],
      waves: [[['sg', 10, 1.3, 0]], [['sg', 14, 1.05, 0], ['sg1', 3, 4, 1]], [['sg', 17, .9, 0], ['v:h', 7, 2, 1]], [['sg', 20, .8, 0], ['v:h', 11, 1.5, 0], ['w', 6, 2, 3]], [['sg', 24, .72, 0], ['v:h', 13, 1.3, 0], ['w', 22, .75, 2]]] },
  ];

  // ---------- 별로 키우기 ---------- 세 단까지 · 값은 별 1 · 2 · 3
  const PERK = {
    brush: { n: '솔가장자리', img: 'sglt2', does: ['관강막 수송체가 닿는 거리', ['+8%', '+16%', '+25%']], tip: '미세융모가 빽빽해지면 재흡수할 넓이가 늘어납니다', v: [1, 1.08, 1.16, 1.25] },
    mito: { n: '미토콘드리아', img: 'pump', does: ['펌프 빠르기', ['+12%', '+24%', '+38%']], tip: 'Na⁺/K⁺ 펌프와 H⁺ 펌프는 ATP로 돕니다', v: [1, 1.12, 1.24, 1.38] },
    purse: { n: '코인 주머니', img: 'coin', does: ['시작할 때 코인', ['+30', '+65', '+110']], tip: '첫 물결 전에 하나 더 세웁니다', v: [0, 30, 65, 110] },
    gland: { n: '부신과 뇌하수체', img: 'h:ald', does: ['호르몬이 다시 차는 시간', ['−12%', '−24%', '−36%']], tip: '알도스테론은 부신, ADH는 뇌하수체 뒤엽에서 나옵니다', v: [1, .88, .76, .64] },
    armor: { n: '방패 공방', img: 'shield', base: '5번', does: ['잠긴 자물쇠를 푸는 두드림', ['4번', '3번', '2번']], tip: '이뇨제에 잠긴 수송체를 빨리 풉니다', v: [5, 4, 3, 2] },
    fluid: { n: '두둑한 체액', img: 'i:h2o', does: ['새어 나갔을 때 잃는 체액', ['−10%', '−20%', '−30%']], tip: '몸에 물이 넉넉하면 조금 새도 버팁니다', v: [1, .9, .8, .7] },
  };
  const COST = [1, 2, 3];

  /* ---------- 끝없이 버티기 ----------
     콩팥 전체를 지킨다. 물결은 끝없이 세지고, 게임에서 틀린 짝(weak: { 수송체 · h:호르몬 · d:약 · c:처방 → 틀린 정도 })의 구간이 더 자주 나온다.
     넷째 물결부터는 막을 때마다 수송체 몇이 낡아 빠진다(값은 모두 돌려받는다). 빈자리에 다시 맞는 것을 세워야 한다 */
  const segOf = id => Object.keys(T[id].home), GROUP = {      // 구간마다 떠내려올 것. [묶음, 첫 물결의 수, 사이]
    p1: [['sg', 7, 1.4]], p2: [['sg1', 5, 1.8], ['bi', 5, 1.8]], dl: [['w', 10, 1.1]], tal: [['lk', 5, 2.4]], dct: [['nc', 8, 1.4]], pc: [['n', 9, 1.3], ['v:k', 3, 3]], ia: [['v:h', 5, 2.2]], ib: [['v:hco3', 5, 2.2]],
  };
  const POOL = () => [...PATIENTS.flatMap(p => p.asks.map(a => Object.assign({}, a, { fx: { gold: 60, hp: 8 }, state: p.state }))), ...STAGES[7].asks.map(a => Object.assign({}, a, { fx: { gold: 60, hp: 8 } }))];
  const heavy = (list, w, R) => { let sum = 0; const ws = list.map(x => { const v = w(x); sum += v; return v; }); let r = R() * sum; for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return list[i]; } return list[list.length - 1]; };
  function endless(weak = {}, R = Math.random) {
    const bad = {}; for (const s in SEG) bad[s] = 0; for (const id in T) segOf(id).forEach(s => { bad[s] += (weak[id] || 0) / segOf(id).length; }); for (const h in HORM) HORM[h].hit.length < 4 && HORM[h].hit.forEach(s => { bad[s] += (weak['h:' + h] || 0) / 2; });
    const hard = s => 1 + Math.min(3, bad[s]);
    // 방 열: 여덟 구간이 하나씩은 있고, 남는 둘은 자주 틀린 구간
    const must = ['p1', 'p2', 'dl', 'tal', 'dct', 'pc', 'ia', 'ib'], more = [heavy(['p1', 'tal', 'pc'], hard, R), heavy(['p2', 'dct', 'pc', 'ia'], hard, R)], line = [...must, ...more].sort((a, b) => must.indexOf(a) - must.indexOf(b));
    const size = s => s === 'dl' ? [2, 0] : s === 'dct' || s === 'ia' ? [2, 1] : s === 'pc' ? [3, 2] : s === 'ib' ? [1, 2] : [2, 2], xs = [-7, -4.1, -1.2, 1.7, 4.6], cells = line.map((s, i) => i < 5 ? up(s, xs[i], ...size(s)) : dn(s, xs[9 - i], ...size(s)));
    const cards = POOL(), last = {}, order = [], pool = Object.keys(GROUP); while (pool.length) { const s = heavy(pool, x => hard(x) ** 2 * (order.length < 2 && 'dl ia ib'.includes(x) ? .1 : 1), R); pool.splice(pool.indexOf(s), 1); order.push(s); }
    return { id: 'x', n: '끝없이 버티기', lead: '물결이 끝없이 세집니다. 몇 물결까지 버틸까요?', endless: 1, path: U(8), vein: UV(8), wide: 1, salt: 1, gold: 560, wait: 24, bag: null, fresh: [], horm: ['ang', 'pth', 'ald', 'adh'], cells, waves: [],
      // i 번째(0부터) 물결을 짓는다
      gen(i) {
        // 물결마다 구간이 하나씩 열리고(먼저 열릴수록 자주 틀린 것), 다 열리면 섞여 온다
        const L = 1 + i * .11 + Math.max(0, i - 9) * .06, n = Math.min(5, 1 + Math.floor(i / 2.5)), left = order.slice(0, i + 1), out = [];
        for (let k = 0; k < n && left.length; k++) { const s = !k && i < order.length ? order[i] : heavy(left, x => hard(x) * (last[x] === i - 1 ? .35 : 1), R); left.splice(left.indexOf(s), 1); last[s] = i; GROUP[s].forEach(([what, c, gap]) => out.push([what, Math.round(c * L / Math.sqrt(k + 1) + .3), Math.max(.34, gap / Math.pow(L, .82) * (k ? 1.25 : 1)), k * 1.1])); if (s === 'dl') out.push(['lk', Math.round(3 * L), 2.4, .5]); }
        if (i % 5 === 4) { const s = heavy(['sg', 'lk', 'nc', 'n'], w => hard({ sg: 'p1', lk: 'tal', nc: 'dct', n: 'pc' }[w]), R); out.push([`big:${s}*${Math.round({ sg: 5, lk: 3, nc: 5, n: 8 }[s] + i * .8)}`, 1, 1, 6]); }
        if (i >= 3 && i % 3 === 0) out.unshift(['drug:' + heavy(['gliflozin', 'furosemide', 'thiazide', 'amiloride'], d => 1 + Math.min(4, weak['d:' + d] || 0), R), 1, 1, 0]);
        return out;
      },
      // 셋째 물결부터 세 물결에 한 번 처방 하나. 자주 틀린 것이 먼저, 한 번 나온 것은 뒤로
      askFor(i) { if (i < 2 || i % 3 !== 2 || !cards.length) return null; const a = heavy(cards, c => 1 + Math.min(5, (weak[c.key] || 0) * 2), R); cards.splice(cards.indexOf(a), 1); return a; },
      worn: i => i < 4 ? 0 : Math.min(4, 1 + Math.floor((i - 4) / 4)), weigh: id => 1 + Math.min(4, (weak[id] || 0) * 1.5),
    };
  }
  const stageOf = (id, weak, R) => id === 'x' ? endless(weak, R) : typeof id === 'string' && id[0] === 'c' ? PATIENTS.find(p => p.id === id) : STAGES[id - 1];
  return { CARE, PATIENTS, PERK, COST, endless, stageOf };
})());
