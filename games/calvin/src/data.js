/* 캘빈 주방 — 자료. 재료 · 조리대 · 주문 · 판. 수(셋 · 여섯 · 여섯 · 하나와 다섯 · 셋)는 생물 덱 광합성 카드에 있는 그대로다. */
const DATA = (() => {
  'use strict';
  // 재료. c 탄소 수(구슬 수) · from 어디서 오나(풀이에 쓴다)
  const ITEM = {
    co2: { n: 'CO₂', c: 1 }, o2: { n: 'O₂', c: 0 }, rubp: { n: 'RuBP', c: 5 }, pga: { n: '3-PGA', c: 3 }, bpg: { n: '1,3-BPG', c: 3 }, g3p: { n: 'G3P', c: 3 },
    atp: { n: 'ATP', c: 0 }, adp: { n: 'ADP', c: 0, empty: 1 }, nadph: { n: 'NADPH', c: 0 }, nadp: { n: 'NADP⁺', c: 0, empty: 1 },
    pep: { n: 'PEP', c: 3 }, mal: { n: '말산', c: 4 }, pyr: { n: '피루브산', c: 3 },
    pq: { n: 'PQ', c: 0, part: 1 }, pc: { n: 'PC', c: 0, part: 1 }, fd: { n: 'Fd', c: 0, part: 1 },
  };
  /* 조리대. steps 는 차례로 한다: need 를 꼭 맞게 넣고 X 를 누르면 t 초 뒤 out 이 나온다
     hold 붙어서 누르고 있어야 하는가 · back 쓰고 남은 빈 것 · keep 다음 차례까지 조리대에 남는 것 · key 통계 이름 · say 맞는 말 */
  const MAKE = {
    rub: { n: '루비스코', steps: [{ need: { co2: 3, rubp: 3 }, out: [['pga', 6]], t: 1.3, hold: 1, key: 'fix', say: 'CO₂ 3 + RuBP 3 → 3-PGA 6' }] },
    grill: { n: '환원 그릴', steps: [
      { need: { pga: 6, atp: 6 }, keep: [['bpg', 6]], back: [['adp', 6]], t: 2.4, key: 'red1', say: '3-PGA 6 + ATP 6 → 1,3-BPG 6' },
      { need: { nadph: 6 }, out: [['g3p', 6]], back: [['nadp', 6]], t: 2.4, key: 'red2', say: '1,3-BPG 6 + NADPH 6 → G3P 6' }] },
    pot: { n: '재생 솥', steps: [{ need: { g3p: 5, atp: 3 }, out: [['rubp', 3]], back: [['adp', 3]], t: 3.5, key: 'regen', say: 'G3P 5 + ATP 3 → RuBP 3' }] },
    pepc: { n: 'PEP 카르복실화효소', s: 'PEPC', steps: [{ need: { co2: 3, pep: 3 }, out: [['mal', 3]], t: .9, hold: 1, key: 'pepc', say: 'CO₂ + PEP → 옥살아세트산(C₄) → 말산' }] },
    split: { n: '말산 도마', steps: [{ need: { mal: 3 }, out: [['co2', 3], ['pyr', 3]], t: 1, key: 'split', say: '말산 → CO₂ + 피루브산' }] },
    calvin: { n: '캘빈 회로', steps: [{ need: { co2: 3, atp: 9, nadph: 6 }, out: [['g3p', 1]], back: [['adp', 9], ['nadp', 6]], t: 4, key: 'sum', say: 'CO₂ 3 + ATP 9 + NADPH 6 → G3P 1' }] },
    ppdk: { n: 'PEP 재생', steps: [{ need: { pyr: 3, atp: 3 }, out: [['pep', 3]], t: 1.3, key: 'ppdk', say: '피루브산 + ATP → PEP' }] },
  };
  // 전자전달 사슬: 빠진 자리와 그 앞뒤
  const CHAIN = { pq: { a: 'PSII', b: '시토크롬 b₆f', say: 'PSII → PQ → 시토크롬 b₆f' }, pc: { a: '시토크롬 b₆f', b: 'PSI', say: '시토크롬 b₆f → PC → PSI' }, fd: { a: 'PSI', b: 'NADP⁺ 환원효소', say: 'PSI → Fd → NADP⁺ 환원효소' } };
  // 주문. need G3P 몇
  const ORDER = { g3p: { n: 'G3P', need: 1, pay: 20, tip: 12 }, glc: { n: '포도당', need: 2, pay: 45, tip: 20 } };
  const NAME = { air: '기공', atp: 'ATP 합성효소', nad: 'NADP⁺ 환원효소', serve: '내보내는 창', chain: '전자전달 사슬', vac: '액포', starch: '녹말 항아리', pq: 'PQ', pc: 'PC', fd: 'Fd' };
  /* 부엌 지도. # 선반 · . 바닥 · 글자 하나가 조리대(같은 글자가 붙어 있으면 한 대)
     W 기공 · R 루비스코 · G 환원 그릴 · P 재생 솥 · T ATP · N NADPH · S 내보내는 창 · C 사슬 · 1 2 3 부품(PQ PC Fd) · E PEPC · D 말산 가르기 · K PEP 재생 · V 액포 · Q 녹말 · = 두 방 사이 들창 · | 벽 · A B 요리사 */
  const KIND = { '#': 'shelf', W: 'air', R: 'rub', G: 'grill', P: 'pot', T: 'atp', N: 'nad', S: 'serve', C: 'chain', 1: 'pq', 2: 'pc', 3: 'fd', E: 'pepc', D: 'split', O: 'calvin', K: 'ppdk', V: 'vac', Q: 'starch', '=': 'hatch', '|': 'wall' };
  // 조리대가 하는 일(판을 시작하기 전 · 레시피에 보인다)
  const INFO = {
    rub: { n: '루비스코', d: 'CO₂를 RuBP에 붙인다. CO₂ 3 + RuBP 3 → 3-PGA 6' },
    grill: { n: '환원 그릴', d: '3-PGA 6 + ATP 6 → 1,3-BPG 6. 그다음 NADPH 6 → G3P 6' },
    pot: { n: '재생 솥', d: 'G3P 다섯과 ATP 셋을 끓이면 RuBP 셋이 돌아온다' },
    atp: { n: 'ATP 합성효소', d: 'H⁺가 루멘에서 스트로마로 지나며 돌린다. ADP를 돌려놓으면 ATP로 채운다' },
    nad: { n: 'NADP⁺ 환원효소', d: '사슬 끝에서 온 전자로 NADP⁺를 NADPH로 채운다' },
    chain: { n: '전자전달 사슬', d: '끊긴 자리에 맞는 운반체를 끼운다. PSII → PQ → b₆f → PC → PSI → Fd' },
    air: { n: '기공', d: '닫히면 잎 안에 CO₂가 줄고 O₂가 는다. 열려 있을 때 CO₂를 모아 둔다' },
    pepc: { n: 'PEP 카르복실화효소', d: 'O₂와는 반응하지 않는다. CO₂ 3 + PEP 3 → 옥살아세트산(4탄소) → 말산' },
    split: { n: '말산 도마', d: '말산에서 CO₂를 떼어 낸다. 남는 것은 피루브산' },
    ppdk: { n: 'PEP 재생', d: '피루브산이 엽육세포로 돌아와 ATP를 써서 PEP가 된다' },
    calvin: { n: '캘빈 회로', d: '이제 한 솥으로 돈다. CO₂ 3 + ATP 9 + NADPH 6 → G3P 1' },
    vac: { n: '액포', d: '밤에 만든 말산을 넣어 두고 낮에 꺼낸다' },
  };
  // 제대로 한 일마다 받는 품삯
  const WAGE = { fix: 3, red1: 3, red2: 3, regen: 3, pepc: 3, split: 2, ppdk: 3, sum: 6 };
  const LEVELS = [
    { id: 1, n: '첫 장사', place: '벼', lead: 'CO₂ 셋이면 G3P 여섯. 나가는 것은 하나뿐이다', time: 170, lesson: 1, auto: 1, sets: 2, orders: ['g3p'], gap: 21, wait: 75, look: 'rice', star: [80, 180, 290],
      map: ['####TT#NN##', '#.........#', 'W.........S', 'W.RR.#.GG.S', '#.........#', '#....A....#', '###PP######'], fresh: ['rub', 'grill', 'pot'] },
    { id: 2, n: '저녁 장사', place: '벼', lead: '쓰고 난 ADP와 NADP⁺를 돌려놓아야 다시 채워진다', time: 190, sets: 2, orders: ['g3p', 'glc', 'g3p'], gap: 24, wait: 85, look: 'dusk', star: [70, 140, 210], breaks: [['pq', 40], ['fd', 95], ['pc', 145]],
      map: ['#CC#TT#NN##', '#.........#', 'W.........S', 'W.RR.#.GG.S', '#.........#', '#....A....#', '###PP#123##'], fresh: ['atp', 'nad', 'chain'] },
    { id: 3, n: '한낮', place: '벼', lead: '덥고 마르면 기공이 닫힌다. 루비스코는 O₂도 붙인다', time: 200, sets: 2, orders: ['g3p', 'g3p', 'glc'], gap: 24, wait: 85, look: 'noon', star: [70, 140, 210], air: { open: 16, shut: 12, first: 22 }, breaks: [['pc', 70], ['pq', 140]],
      map: ['##NN#TT#CC#', '#.........#', 'S....#....W', 'S.GG...RR.W', '#....#....#', '#....A....#', '#321##PP###'], fresh: ['air'] },
    { id: 4, n: '옥수수 식당', place: '옥수수', lead: '엽육세포에서 붙이고, 유관속초세포에서 캘빈 회로를 돌린다', time: 220, lesson: 1, orders: ['g3p', 'g3p', 'glc'], gap: 27, wait: 95, look: 'corn', star: [60, 130, 215], two: 1, start: { pep: 3 },
      map: ['#TT#NN|#TT##', '#.....=....#', 'W.....|.OO.S', 'W.EE..=.OO.S', '#..A..|....#', '#.....=.B..#', '##KK##|#DD##'], rooms: ['엽육세포', '유관속초세포'], note: '실제 잎에서는 NADPH가 그대로 건너가지 않고 말산과 3-PGA가 환원력을 나릅니다. 여기서는 NADPH로 줄였습니다.', fresh: ['pepc', 'split', 'ppdk'] },
    { id: 5, n: '선인장 식당', place: '선인장', lead: '밤에 CO₂를 말산으로 모아 두고, 낮에 꺼내 쓴다', time: 230, lesson: 1, orders: ['g3p', 'g3p', 'glc'], gap: 25, wait: 95, look: 'desert', star: [60, 120, 180], night: { night: 28, day: 42, first: 'night' },
      map: ['##TT#NN#VV#', '#.........#', 'W.........S', 'W.EE.OO.D.S', '#....OO.D.#', '#..A......#', '#QQ########'], fresh: ['vac', 'calvin'] },
  ];
  return { ITEM, MAKE, CHAIN, ORDER, NAME, KIND, WAGE, INFO, LEVELS };
})();
if (typeof module !== 'undefined') module.exports = DATA;
