/* 육종가의 추리 — 자료. 판 다섯 · 수수께끼 · 유전 방식 · 핵심직관 카드.
   생물은 새로 지은 것이다: 빛풀(가상의 약초. 한 꽃에 암술과 수술이 함께 있어 자가수분이 된다)과 구름쥐(가상의 작은 짐승. 사람처럼 암컷 XX · 수컷 XY).
   교과서 사실만 쓴다. 비 · 확률 · 거리는 여기에 적지 않고 core.js 가 유전자형을 하나하나 짝지어 셈한다(test/core.test.cjs 가 검산한다).
   여기에 적은 답(덤 문제의 답 · 카드의 표)은 검사가 core 의 셈과 맞대 본다. */
(function (root) {
  'use strict';

  // 빛풀의 두 유전자: A 빛남 > a 어두움 · B 둥근 잎 > b 뾰족 잎(둘 다 완전 우성)
  const TWO = {
    AB: { n: '빛남 · 둥근 잎', art: { glow: 1, leaf: 'round' } },
    Ab: { n: '빛남 · 뾰족 잎', art: { glow: 1, leaf: 'sharp' } },
    aB: { n: '어두움 · 둥근 잎', art: { glow: 0, leaf: 'round' } },
    ab: { n: '어두움 · 뾰족 잎', art: { glow: 0, leaf: 'sharp' } },
  };
  const MONO = { A: { n: '빛남', art: { glow: 1, leaf: 'round' } }, a: { n: '어두움', art: { glow: 0, leaf: 'round' } } };

  // 두 유전자가 빛풀의 꽃 색을 함께 정하는 여섯 방식. rule(A_ 인가, B_ 인가) → 꽃 색. 두 유전자는 서로 다른 염색체에 있다(독립).
  // 여섯 방식 모두 꽃 색을 보라 · 분홍 · 흰 가운데서 고른다(색 이름만 보고 방식을 알 수 없게). 없는 색은 0 으로 보인다.
  // F₁ 은 순계 둘(pg 의 유전자형)의 자손이라 늘 AaBb. ratio 는 이름표일 뿐이고, 진짜 비는 core 가 rule 로 16칸을 세어 낸다.
  const COL = { pur: '#9b6ce0', pnk: '#f49ac1', wht: '#f4f0e4' };
  const FLOWER = [['pur', '보라 꽃'], ['pnk', '분홍 꽃'], ['wht', '흰 꽃']];
  const EPI = {
    dup: { pg: ['AABB', 'aabb'], n: '중복', ratio: '15 : 1', say: 'A 와 B 가운데 하나만 우성이어도 보라', rule: (A, B) => A || B ? 'pur' : 'wht',
      follow: { kind: 'tc', order: ['pur', 'wht'], q: 'F₁ 을 aabb 와 검정교배하면 보라 : 흰 은?', opts: ['1 : 1', '3 : 1', '1 : 3', '9 : 7'], ans: '3 : 1' } },
    cum: { pg: ['AABB', 'aabb'], n: '누적', ratio: '9 : 6 : 1', say: '효과가 쌓인다: A_B_ 보라 · 하나만 우성이면 분홍 · aabb 흰', rule: (A, B) => A && B ? 'pur' : A || B ? 'pnk' : 'wht',
      follow: { kind: 'tc', order: ['pur', 'pnk', 'wht'], q: 'F₁ 을 aabb 와 검정교배하면 보라 : 분홍 : 흰 은?', opts: ['1 : 2 : 1', '2 : 1 : 1', '1 : 1 : 2', '9 : 6 : 1'], ans: '1 : 2 : 1' } },
    sup: { pg: ['AAbb', 'aaBB'], n: '억제', ratio: '13 : 3', say: 'A 는 색을 내고 B 는 색을 막는다: A_bb 만 보라', rule: (A, B) => A && !B ? 'pur' : 'wht',
      follow: { kind: 'tc', order: ['pur', 'wht'], q: 'F₁ 을 aabb 와 검정교배하면 보라 : 흰 은?', opts: ['1 : 1', '3 : 1', '1 : 3', '1 : 2 : 1'], ans: '1 : 3' } },
    comp: { pg: ['AAbb', 'aaBB'], n: '보족', ratio: '9 : 7', say: 'A 와 B 가 둘 다 우성이어야 보라', rule: (A, B) => A && B ? 'pur' : 'wht',
      follow: { kind: 'tc', order: ['pur', 'wht'], q: 'F₁ 을 aabb 와 검정교배하면 보라 : 흰 은?', opts: ['1 : 1', '3 : 1', '1 : 3', '9 : 7'], ans: '1 : 3' } },
    dom: { pg: ['AABB', 'aabb'], n: '우성 상위', ratio: '12 : 3 : 1', say: 'A_ 이면 B 와 상관없이 흰 · aaB_ 보라 · aabb 분홍', rule: (A, B) => A ? 'wht' : B ? 'pur' : 'pnk',
      follow: { kind: 'pure', of: 'wht', q: 'F₂ 의 흰 꽃 가운데, 자가수분해도 자손이 모두 흰 꽃인 것의 비율은?', opts: ['1/12', '1/4', '1/3', '1/2'], ans: '1/3' } },
    rec: { pg: ['AABB', 'aabb'], n: '열성 상위', ratio: '9 : 3 : 4', say: 'bb 이면 A 와 상관없이 흰 · A_B_ 보라 · aaB_ 분홍', rule: (A, B) => !B ? 'wht' : A ? 'pur' : 'pnk',
      follow: { kind: 'tc', order: ['pur', 'pnk', 'wht'], q: 'F₁ 을 aabb 와 검정교배하면 보라 : 분홍 : 흰 은?', opts: ['1 : 2 : 1', '2 : 1 : 1', '1 : 1 : 2', '9 : 3 : 4'], ans: '1 : 1 : 2' } },
  };
  const EPI_ORDER = ['dup', 'cum', 'sup', 'comp', 'dom', 'rec'];

  // 구름쥐의 은빛 꼬리. 은빛 계통과 보통 계통은 모두 순계. trait · norm = 그 계통 수컷(m) · 암컷(f)의 유전자형.
  // link: X(수컷은 X 하나와 Y) · auto(상염색체) · mt(미토콘드리아: 자식은 어머니의 것만 받는다). ph(성, 유전자형) → 은빛인가
  const SEX = {
    xr: { n: 'X 연관 열성', short: 'X 열성', link: 'X', trait: { m: ['a', 'Y'], f: ['a', 'a'] }, norm: { m: ['A', 'Y'], f: ['A', 'A'] }, ph: (s, g) => s === 'm' ? g[0] === 'a' : g[0] === 'a' && g[1] === 'a',
      follow: { q: '은빛 ♀ × 보통 ♂ 에서 난 딸(보인자)이 보통 ♂ 와 낳은 아들 가운데 은빛의 비율은?', dad: ['A', 'Y'], mom: ['A', 'a'], of: 'm', opts: ['0', '1/4', '1/2', '1'], ans: '1/2' } },
    xd: { n: 'X 연관 우성', short: 'X 우성', link: 'X', trait: { m: ['A', 'Y'], f: ['A', 'A'] }, norm: { m: ['a', 'Y'], f: ['a', 'a'] }, ph: (s, g) => g.includes('A'),
      follow: { q: '은빛 ♂ × 보통 ♀ 에서 난 딸(은빛)이 보통 ♂ 와 낳은 자식 가운데 은빛의 비율은? (아들 : 딸 = 1 : 1)', dad: ['a', 'Y'], mom: ['A', 'a'], of: 'all', opts: ['1/4', '1/2', '3/4', '1'], ans: '1/2' } },
    si: { n: '종성 유전', short: '종성', more: '상염색체 · 수컷에서 우성', link: 'auto', trait: { m: ['B', 'B'], f: ['B', 'B'] }, norm: { m: ['b', 'b'], f: ['b', 'b'] }, ph: (s, g) => s === 'm' ? g.includes('B') : g[0] === 'B' && g[1] === 'B',
      follow: { q: '은빛 ♂ × 보통 ♀ 의 자식(Bb)끼리 교배하면 자손 가운데 은빛의 비율은? (아들 : 딸 = 1 : 1)', dad: ['B', 'b'], mom: ['B', 'b'], of: 'all', opts: ['1/4', '3/8', '1/2', '3/4'], ans: '1/2' } },
    mt: { n: '미토콘드리아 유전', short: '미토콘드리아', link: 'mt', trait: { m: ['M'], f: ['M'] }, norm: { m: ['m'], f: ['m'] }, ph: (s, g) => g[0] === 'M',
      follow: { q: '은빛 ♀ 의 아들(은빛)이 보통 ♀ 와 낳은 자식 가운데 은빛의 비율은?', dad: ['M'], mom: ['m'], of: 'all', opts: ['0', '1/4', '1/2', '1'], ans: '0' } },
    ad: { n: '상염색체 우성', short: '상염색체 우성', link: 'auto', trait: { m: ['A', 'A'], f: ['A', 'A'] }, norm: { m: ['a', 'a'], f: ['a', 'a'] }, ph: (s, g) => g.includes('A') },
    ar: { n: '상염색체 열성', short: '상염색체 열성', link: 'auto', trait: { m: ['a', 'a'], f: ['a', 'a'] }, norm: { m: ['A', 'A'], f: ['A', 'A'] }, ph: (s, g) => g[0] === 'a' && g[1] === 'a' },
  };

  // 교배. who 는 무엇과 무엇을, art 는 단추의 작은 그림. epi 처럼 수수께끼 갈래 이름이 붙은 것은 그 판에서만 바꿔 보이는 글 · 그림
  const CROSS = {
    test1: { n: '검정교배', who: '× 어두운 빛풀(aa)', art: { glow: 0, leaf: 'round' } },
    self1: { n: '자가수분', who: '제 꽃가루로', art: { glow: 1, leaf: 'round' } },
    test2: { n: '검정교배', who: '× 어둡고 뾰족한 빛풀(aabb)', art: { glow: 0, leaf: 'sharp' }, epi: { who: '× aabb 빛풀(열성 동형접합)', art: { flower: 'wht' } } },
    self2: { n: '자가수분', who: 'F₁ 끼리 · F₂ 를 본다', art: { glow: 1, leaf: 'round' }, epi: { art: { flower: 'pur' } } },
    ma: { n: '은빛 ♂ × 보통 ♀', who: '아버지가 은빛', sex: ['m', 1] },
    fe: { n: '은빛 ♀ × 보통 ♂', who: '어머니가 은빛', sex: ['f', 1] },
  };

  // 판 다섯. 수수께끼마다 pool 의 첫 것이 처음 하는 판의 답이고, 다시 하면 pool 에서 씨로 고른다.
  // par: 이 수수께끼를 푸는 데 드는 계절(교배 수) · first: 처음 자손 수 · more: 「더 키우기」로 느는 수 · max: 더 키우는 횟수
  const STAGES = [
    { id: 1, n: '검정교배', lead: '빛나는 빛풀은 AA 일까 Aa 일까', tone: ['#f2c04d', '#3a4a22'], guide: true, card: 1,
      puzzles: [
        { kind: 'mono', pool: ['Aa', 'AA'], crosses: ['test1', 'self1'], par: 1, first: 8, more: 16, max: 2,
          intro: '빛나는 빛풀 한 그루. 빛남(A)은 어두움(a)에 완전 우성입니다. AA 일까요, Aa 일까요?' },
        { kind: 'mono', pool: ['AA', 'Aa'], crosses: ['test1', 'self1'], par: 1, first: 8, more: 16, max: 2,
          intro: '이웃 육종가가 준 빛나는 빛풀입니다. 이번에도 AA 와 Aa 가운데 하나입니다.' },
      ] },
    { id: 2, n: '상인 · 상반', lead: '두 유전자는 함께 다닐까, 따로 다닐까', tone: ['#8fd0a8', '#1f3a33'], card: 2,
      puzzles: [
        { kind: 'two', pool: [{ arr: 'trans', r: .14 }, { arr: 'cis', r: .14 }, { arr: 'ind', r: .5 }], crosses: ['test2', 'self2'], par: 1, first: 24, more: 48, max: 2,
          intro: '두 유전자 모두 이형접합(AaBb)인 빛풀. 부모 계통은 모릅니다. A 빛남 > a 어두움 · B 둥근 잎 > b 뾰족 잎.' },
        { kind: 'two', pool: [{ arr: 'ind', r: .5 }, { arr: 'cis', r: .1 }, { arr: 'trans', r: .18 }], crosses: ['test2', 'self2'], par: 1, first: 24, more: 48, max: 2,
          intro: '다른 집에서 온 AaBb 빛풀. 두 유전자가 한 염색체에 있는지도 모릅니다.' },
        { kind: 'two', pool: [{ arr: 'cis', r: .2 }, { arr: 'trans', r: .2 }, { arr: 'ind', r: .5 }], crosses: ['test2', 'self2'], par: 1, first: 24, more: 48, max: 2,
          intro: '씨앗 가게에서 산 AaBb 빛풀. 이번에는 어떻게 놓였을까요?' },
      ] },
    { id: 3, n: '지도 거리', lead: '재조합 빈도로 거리를 재고 aabb 를 셈한다', tone: ['#58a6e8', '#1e2a44'], card: 3,
      puzzles: [
        { kind: 'map', ask: 'dist', pool: [{ arr: 'trans', r: .14 }, { arr: 'cis', r: .18 }, { arr: 'trans', r: .1 }, { arr: 'cis', r: .12 }], crosses: ['test2'], par: 1, first: 50, more: 100, max: 2,
          intro: arr => `${arr === 'trans' ? 'Ab/Ab × aB/aB' : 'AB/AB × ab/ab'} 에서 얻은 F₁(AaBb). 두 유전자는 한 염색체에 있습니다. 거리를 cM(센티모건 · 재조합 빈도 1 % = 1 cM)으로 잽니다.` },
        { kind: 'map', ask: 'aabb', pool: [{ arr: 'trans', r: .2 }, { arr: 'trans', r: .1 }, { arr: 'cis', r: .2 }, { arr: 'trans', r: .4 }], crosses: ['self2'], par: 0, first: 100, more: 200, max: 2,
          intro: (arr, r) => `A–B 가 ${Math.round(r * 100)} cM(재조합 빈도 r = ${r}) 떨어진 ${arr === 'trans' ? '상반(Ab/aB)' : '상인(AB/ab)'} F₁. 어둡고 뾰족한(aabb) 빛풀을 얻고 싶습니다. 자가수분하기 전에 셈해 보세요.` },
        { kind: 'map', ask: 'arr', pool: [{ arr: 'trans', r: .2 }, { arr: 'cis', r: .2 }, { arr: 'cis', r: .1 }, { arr: 'trans', r: .3 }], crosses: ['self2'], par: 1, first: 60, more: 120, max: 2,
          intro: (arr, r) => `A–B 가 ${Math.round(r * 100)} cM(재조합 빈도 r = ${r}) 떨어진 F₁(AaBb). 배치를 모르고, aabb 빛풀이 없어 검정교배를 못 합니다.` },
      ] },
    { id: 4, n: '유전자 상호작용', lead: 'F₂ 변형비로 두 유전자가 어떻게 일하는지', tone: ['#c9a0dc', '#33223f'], card: 4,
      puzzles: [
        { kind: 'epi', pool: ['dup', 'cum'], crosses: ['self2', 'test2'], par: 1, first: 64, more: 128, max: 2, follow: true },
        { kind: 'epi', pool: ['sup', 'comp'], crosses: ['self2', 'test2'], par: 1, first: 64, more: 128, max: 2, follow: true },
        { kind: 'epi', pool: ['dom', 'rec'], crosses: ['self2', 'test2'], par: 1, first: 64, more: 128, max: 2, follow: true },
      ] },
    { id: 5, n: '반성 · 종성', lead: '아들과 딸을 따로 센다', tone: ['#f29b6b', '#3a241c'], card: 5,
      puzzles: [
        { kind: 'sex', pool: ['si', 'xr'], opts: ['xr', 'xd', 'si'], crosses: ['ma', 'fe'], par: 1, first: 16, more: 32, max: 2, follow: true,
          intro: '구름쥐의 은빛 꼬리는 수컷에게 훨씬 많습니다. 은빛 계통과 보통 계통은 모두 순계입니다.' },
        { kind: 'sex', pool: ['mt', 'xd'], opts: ['xd', 'mt', 'ad'], crosses: ['ma', 'fe'], par: 1, first: 16, more: 32, max: 2, follow: true,
          intro: '이번 집안의 은빛 꼬리는 암컷에게도 수컷에게도 나옵니다. 두 계통 모두 순계입니다.' },
        { kind: 'sex', pool: ['xr', 'si', 'xd', 'mt'], opts: ['xr', 'xd', 'si', 'mt', 'ar'], crosses: ['ma', 'fe'], par: 2, first: 16, more: 32, max: 2,
          intro: '마지막 집안. 두 교배를 다 해 봐야 할 수도 있습니다. 두 계통 모두 순계입니다.' },
      ] },
  ];

  // 핵심직관 카드: 지름길 한 줄(20~30자) · 헷갈리는 같은 계열의 비교표(2~4줄). 판을 풀면 열리고 도감에 모인다.
  // 표의 칸은 검사가 core 의 셈과 맞대 본다(1 · 3 · 4 · 5).
  const CARDS = [
    { id: 1, key: 'mono', n: 'AA 인가 Aa 인가', short: 'aa 자손 하나면 Aa, 모두 우성이면 더 키워 AA',
      head: ['교배', 'AA 이면', 'Aa 이면'],
      rows: [['검정교배 × aa', '모두 우성', '우성 : 열성 = 1 : 1'], ['자가수분', '모두 우성', '우성 : 열성 = 3 : 1'], ['8 마리가 모두 우성일 확률', '1', '검정 1/256 · 자가 약 0.10']],
      note: '모두 우성이어도 Aa 일 수 있다. 검정교배가 더 빨리 가린다.' },
    { id: 2, key: 'two', n: '상인 · 상반 · 독립', short: '많은 두 무리 AB·ab면 상인, Ab·aB면 상반',
      head: ['F₁ 배치', '검정교배 자손', '부모형(많은 둘)'],
      rows: [['독립', '1 : 1 : 1 : 1', '없음 — 넷이 같다'], ['상인 AB/ab', 'AB · ab 많고 Ab · aB 적다', 'AB · ab'], ['상반 Ab/aB', 'Ab · aB 많고 AB · ab 적다', 'Ab · aB']],
      note: '이름이 아니라 개수로 부모형을 정한다. AB · ab 를 습관대로 부모형에 두지 않는다.' },
    { id: 3, key: 'map', n: '지도 거리와 aabb', short: '상인이면 ab=(1−r)/2, 상반이면 ab=r/2',
      head: ['', '상인 AB/ab', '상반 Ab/aB', '독립'],
      rows: [['ab 배우자', '(1 − r)/2', 'r/2', '1/4'], ['자가교배 aabb', '((1 − r)/2)²', '(r/2)²', '1/16'], ['r = 0.2 일 때 aabb', '16 %', '1 %', '6.25 %']],
      note: 'r = 재조합 빈도. 거리(cM, 센티모건) = 재조합형 두 무리 ÷ 전체 × 100. 재조합 빈도는 50 % 를 넘지 않는다.' },
    { id: 4, key: 'epi', n: 'F₂ 변형비 → 검정교배', short: '15:1이면 검정교배 3:1, 13:3이면 1:3',
      head: ['F₂', '무엇', '검정교배'],
      rows: [['15 : 1 중복', '우성 하나만 있어도 형질', '3 : 1'], ['13 : 3 억제', 'A_bb 만 유색(B 가 막는다)', '유색 : 흰 = 1 : 3'], ['9 : 7 보족', 'A_B_ 만 유색', '유색 : 흰 = 1 : 3'], ['12 : 3 : 1 우성 상위', 'A_ 이면 B 와 상관없이 같은 색', 'A_ : aaB_ : aabb = 2 : 1 : 1']],
      note: '9 : 3 : 4 → 1 : 1 : 2 · 9 : 6 : 1 → 1 : 2 : 1. 12 : 3 : 1 의 흰 가운데 흰만 내는 것 = AA 4칸 ÷ 흰 12칸 = 1/3.' },
    { id: 5, key: 'sex', n: '반성 · 종성 · 미토콘드리아', short: '아버지→아들 전달이면 X 연관 ×, 종성 ○',
      head: ['유전 방식', '형질 ♂ × 정상 ♀', '형질 ♀ × 정상 ♂'],
      rows: [['X 연관 열성', '모두 정상', '아들만 형질'], ['X 연관 우성', '딸만 형질', '모두 형질'], ['종성(♂ 에서 우성)', '아들만 형질', '아들만 형질'], ['미토콘드리아', '모두 정상', '모두 형질']],
      rowKeys: ['xr', 'xd', 'si', 'mt'],
      note: '두 계통이 순계일 때. 종성 Bb × Bb 의 자식: 아들 3/4 · 딸 1/4 → 평균 1/2.' },
  ];

  root.DATA = { TWO, MONO, EPI, EPI_ORDER, COL, FLOWER, SEX, CROSS, STAGES, CARDS };
  if (typeof module !== 'undefined') module.exports = root.DATA;
})(typeof window !== 'undefined' ? window : globalThis);
