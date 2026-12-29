/* 운기 공방 — 주문(판) 스물둘과 해마다 주문. 글의 바탕은 한의학개론 교재의 운기 단원(../mulle 와 같은 범위)이고, 구슬은 모두 QI 가 셈한 것이다(test/core.test.cjs 가 맞대 본다).
   goal: cells 제단 칸 · beads 놓일 구슬 · names 칸의 이름 · links 이어진 짝 · seq 차례로 내는 주문 · times 몇 벌.
   show 가 참이면 제단의 구슬을 처음부터 보여 준다(아니면 「풀이」를 펴야 보인다). max 는 그 부품을 몇 개까지 쓸 수 있나. lock 은 처음부터 놓여 있는 부품. */
(function (root) {
  'use strict';
  const { STEM, STEMK, BR, BRK } = QI, BAR2 = { cells: [[0, 0], [0, 1]], links: [[0, 1]] }, BAR3 = { cells: [[0, 0], [0, 1], [0, 2]], links: [[0, 1], [1, 2]] }, ONE = { cells: [[0, 0]], links: [] };
  const six = b => [0, 1, 2, 3, 4, 5].map(n => 'q' + QI.ke(b, n)), nm = k => QI.name(k).h, step = n => QI.ST6[n][0];
  const fDa = s => ['da/' + STEM[s], `${STEM[s]}年 大運 → ${nm(QI.da(s))}`], fHe = s => ['he/' + STEM[s % 5] + STEM[s % 5 + 5], `${STEM[s % 5]}${STEM[s % 5 + 5]} 合化 ${QI.EL[QI.run(s)]}`], fSi = b => ['si/' + BR[b], `${BR[b]}年 司天 → ${nm('q' + QI.si(b))}`], fZai = b => ['zai/' + BR[b], `${BR[b]}年 在泉 → ${nm('q' + QI.zai(b))}`];
  const fKe = (b, n) => ['ke/' + BR[b] + n, `${BR[b]}年 ${step(n)} 客氣 → ${nm('q' + QI.ke(b, n))}`], fYun = (s, n) => ['yun/' + STEM[s] + n, `${STEM[s]}年 客運 ${n + 1}번째 → ${nm(QI.yun(s, n))}`], fDui = b => ['dui/' + BR[b % 6] + BR[b % 6 + 6], `${BR[b % 6]}${BR[b % 6 + 6]} → ${nm('q' + QI.si(b))}`];
  const CH = [
    { n: '첫 손', sub: '天干과 大運', line: '팔에게 할 일을 적어 구슬을 제단까지 나른다.' },
    { n: '다섯 걸음', sub: '客運 · 太少相生', line: '生 틀을 지날 때마다 運이 한 걸음 간다.' },
    { n: '여섯 걸음', sub: '司天 · 在泉 · 客氣', line: '轉 틀을 지날 때마다 氣가 한 걸음 간다.' },
    { n: '한 해의 패', sub: '歲氣 · 天符 · 客主加臨', line: '司天과 大運과 在泉을 한 줄로 잇는다.' },
    { n: '고른 해', sub: '平氣 · 온 해', line: '누르고 도와서 平氣를 만들고, 한 해를 통째로 짓는다.' },
  ];
  const T1 = ['arm'], LV = [];
  const add = o => { o.i = LV.length; o.goal = Object.assign({ times: o.goal && o.goal.seq ? 1 : 6 }, o.goal); LV.push(o); };

  // 1장
  add({ id: 'a1', ch: 0, n: '첫 구슬', order: '甲年의 大運', show: true, tools: T1, wells: ['u2t'], guide: 'first',
    goal: { ...ONE, beads: ['u2t'], names: ['大運'] }, lock: [{ t: 'well', w: 'u2t', q: -1, r: 1 }, { t: 'goal', q: 1, r: 0 }, { t: 'arm', q: 0, r: 0, rot: 4, len: 1, prog: '' }],
    hint: '집기, 왼쪽 돌기 두 번, 놓기, 오른쪽 돌기 두 번. 마지막에 팔이 처음 자리로 돌아와야 되풀이된다.', why: ['甲은 陽干이라 甲年의 大運은 土太過.'], facts: [fDa(0)] });
  add({ id: 'a2', ch: 0, n: '고르는 눈', order: '己年의 大運', tools: T1, wells: ['u2t', 'u2s', 'u4s'],
    goal: { ...ONE, beads: ['u2s'], names: ['大運'] }, hint: '재료를 다 놓을 필요는 없다. 맞는 것 하나만 놓는다. 己는 陰干이다.', why: ['甲己는 土運. 陽干이면 太過, 陰干이면 不及.', '己는 陰干이므로 土不及.'], facts: [fDa(5)] });
  add({ id: 'a3', ch: 0, n: '짝을 부르다', order: '乙年의 大運', tools: ['arm', 'he'], wells: ['s1', 's3', 's6', 's7'],
    goal: { ...ONE, beads: ['u3s'], names: ['大運'] }, hint: '合 틀의 年 칸에 乙, 짝 칸에 乙과 合하는 天干을 놓는다. 나온 구슬은 둘째 팔이 나르면 편하다.', why: ['乙庚은 合하여 金으로 化한다.', '乙은 陰干이므로 金不及.'], facts: [fDa(1), fHe(1)] });
  add({ id: 'a4', ch: 0, n: '묶어서 내다', short: '木으로 化하는 두 天干', order: '合하여 木으로 化하는 두 天干', tools: ['arm', 'bond'], wells: ['s8', 's2', 's7', 's3'],
    goal: { ...BAR2, beads: ['s8', 's3'], names: ['陽干', '陰干'] }, hint: '結 틀의 두 칸에 하나씩 놓으면 저절로 이어진다. 이어진 덩이는 한쪽만 집어도 함께 움직인다. 제단도 돌려 놓을 수 있다.', why: ['丁壬은 合하여 木으로 化한다.', '壬이 陽干, 丁이 陰干.'], facts: [fHe(3)] });
  // 2장
  add({ id: 'b1', ch: 1, n: '한 걸음', short: '戊年의 二之運', order: '戊年의 二之運 (客運)', tools: ['arm', 'sheng'], wells: ['u1t', 'u1s', 'u2t'],
    goal: { ...ONE, beads: ['u2s'], names: ['二之運'] }, hint: '客運의 初運은 大運이다. 戊年의 大運에서 生 틀을 한 번 지나면 된다.', why: ['戊癸는 火運, 戊는 陽干 → 初運 火太過.', '火生土, 太에서 少로 → 二之運 土不及.'], facts: [fDa(4), fYun(4, 1)] });
  add({ id: 'b2', ch: 1, n: '네 번째 운', short: '壬年의 四之運', order: '壬年의 四之運 (客運)', tools: ['arm', 'arm3', 'sheng'], wells: ['u0t', 'u0s'],
    goal: { ...ONE, beads: ['u3s'], names: ['四之運'] }, hint: '初運에서 세 걸음. 生 틀을 셋 놓아도 되고, 하나를 세 번 드나들어도 된다.', why: ['丁壬은 木運, 壬은 陽干 → 初運 木太過.', '木太 → 火少 → 土太 → 金少.'], facts: [fDa(8), fYun(8, 3)] });
  add({ id: 'b3', ch: 1, n: '세 운을 한 줄로', short: '戊年의 初 · 二 · 三運', order: '戊年의 初運 · 二運 · 三運', tools: ['arm', 'long', 'sheng', 'bond', 'bond3'], wells: ['u1t', 'u1s'],
    goal: { ...BAR3, beads: [0, 1, 2].map(n => QI.yun(4, n)), names: ['初運', '二運', '三運'] }, hint: '늘임 팔은 한 방향으로 길이만 바꿔 세 칸에 놓을 수 있다. 生 틀을 지나는 횟수를 0 · 1 · 2번으로 다르게 한다.', why: ['火太 → 土少 → 金太 (太少相生).'], facts: [fYun(4, 1), fYun(4, 2)] });
  add({ id: 'b4', ch: 1, n: '차례로 다섯', short: '壬年의 客運 다섯', order: '壬年의 客運을 初運부터 차례로', tools: ['arm', 'long', 'sheng'], wells: ['u0t', 'u0s'],
    goal: { ...ONE, seq: [0, 1, 2, 3, 4].map(n => QI.yun(8, n)), names: ['차례'], seqn: ['初運', '二運', '三運', '四運', '五運'] }, hint: '한 바퀴 안에서 다섯 번 나른다. 갈 때마다 生 틀을 한 번씩 더 드나든다.', why: ['木太 → 火少 → 土太 → 金少 → 水太.'], facts: [1, 2, 3, 4].map(n => fYun(8, n)) });
  // 3장
  add({ id: 'c1', ch: 2, n: '마주 보는 짝', order: '寅年의 司天', tools: ['arm', 'dui'], wells: ['b2', 'b8', 'b5', 'b11'],
    goal: { ...ONE, beads: ['q3'], names: ['司天'] }, hint: '對 틀의 위아래 칸에 마주 보는 地支 둘. 길이 두 칸인 팔이면 하나로 두 칸에 다 닿는다.', why: ['寅과 申은 마주 본다.', '寅申은 少陽相火가 司天.'], facts: [fSi(2), fDui(2)] });
  add({ id: 'c2', ch: 2, n: '땅의 기운', order: '子年의 在泉', tools: ['arm', 'long', 'zhuan'], max: { zhuan: 1 }, wells: ['q1', 'q2', 'q5'],
    goal: { ...ONE, beads: ['q4'], names: ['在泉'] }, hint: '司天에서 셋 건너가 在泉이다. 轉 틀은 하나뿐이라 여러 번 드나들어야 한다.', why: ['子午는 少陰君火가 司天.', '少陰 → 太陰 → 少陽 → 陽明. 在泉은 陽明燥金.'], facts: [fSi(0), fZai(0)] });
  add({ id: 'c3', ch: 2, n: '하늘과 땅', short: '丑年의 司天 · 在泉', order: '丑年의 司天과 在泉', tools: ['arm', 'long', 'dui', 'zhuan', 'bond'], wells: ['b1', 'b7', 'b0', 'b6'],
    goal: { ...BAR2, beads: ['q2', 'q5'], names: ['司天', '在泉'] }, hint: '對 틀에서 나온 氣를 한 번은 그대로, 한 번은 轉 틀을 세 번 지나게 한다.', why: ['丑未는 太陰濕土가 司天.', '太陰에서 셋 건너 太陽寒水가 在泉.'], facts: [fSi(1), fZai(1), fDui(1)] });
  add({ id: 'c4', ch: 2, n: '봄에서 여름까지', short: '卯年의 初 · 二 · 三氣', order: '卯年의 初 · 二 · 三之氣 (客氣)', tools: ['arm', 'long', 'zhuan', 'bond'], wells: ['q2', 'q3', 'q5'],
    goal: { cells: [[0, 0], [0, -1], [1, -2]], links: [[0, 1], [1, 2]], beads: six(3).slice(0, 3), names: ['初之氣', '二之氣', '三之氣'] }, hint: '세 칸이 팔 하나를 둘러싼 꼴이다. 구슬을 놓고 한 칸 돌리고, 그 자리에 다음 구슬을 놓으면 줄줄이 이어진다. 三之氣부터.', why: ['卯酉는 陽明燥金이 司天 = 三之氣.', '거꾸로 둘 세면 二 少陽相火, 初 太陰濕土.'], facts: [fSi(3), fKe(3, 0), fKe(3, 1)] });
  add({ id: 'c5', ch: 2, n: '차례로 여섯', short: '辰年의 客氣 여섯', order: '辰年의 客氣를 初之氣부터 차례로', tools: ['arm', 'long', 'zhuan'], wells: ['q3', 'q4', 'q5'],
    goal: { ...ONE, seq: six(4), names: ['차례'], seqn: QI.ST6.map(x => x[0]) }, hint: '初之氣가 무엇인지부터. 司天이 三之氣이니 거꾸로 둘 센다.', why: ['辰戌은 太陽寒水가 司天 = 三之氣.', '初 少陽 → 陽明 → 太陽 → 厥陰 → 少陰 → 終 太陰.'], facts: [0, 1, 3, 4, 5].map(n => fKe(4, n)) });
  // 4장
  const plate = (s, b) => ({ ...BAR3, beads: ['q' + QI.si(b), QI.mid(s, b), 'q' + QI.zai(b)], names: ['司天', '大運', '在泉'] });
  add({ id: 'd1', ch: 3, n: '첫 패', order: '甲子年의 歲氣', tools: ['arm', 'long', 'zhuan', 'bond', 'bond3'], wells: ['q1', 'u2t', 'u2s', 'q2'],
    goal: plate(0, 0), hint: '늘임 팔로 司天은 가장 먼 칸, 大運은 가운데, 在泉은 가까운 칸. 在泉만 轉 틀을 세 번 지난다.', why: ['甲은 土太過. 子는 少陰君火가 司天.', '在泉은 셋 건너 陽明燥金.'], facts: [fDa(0), fSi(0), fZai(0)] });
  add({ id: 'd2', ch: 3, n: '간지에서 짓기', order: '丙寅年의 歲氣', tools: ['arm', 'long', 'he', 'dui', 'zhuan', 'bond', 'bond3'], wells: ['s2', 's7', 's3', 'b2', 'b8', 'b5'],
    goal: plate(2, 2), hint: '合 틀에서 大運, 對 틀에서 司天. 두 틀이 내놓는 구슬을 늘임 팔 하나가 모아 한 줄로 놓는다.', why: ['丙辛은 水運, 丙은 陽干 → 水太過.', '寅申은 少陽相火가 司天, 厥陰風木이 在泉.'], facts: [fDa(2), fHe(2), fSi(2), fZai(2)] });
  add({ id: 'd3', ch: 3, n: '같은 오행', short: '戊寅年의 天符', order: '戊寅年의 天符 (司天과 大運)', tools: ['arm', 'long', 'sheng', 'zhuan', 'bond'], wells: ['u0t', 'u0s', 'q0'],
    goal: { ...BAR2, beads: ['q3', 'u1t'], names: ['司天', '大運'] }, hint: '生 틀은 太와 少를 바꾼다. 戊年은 太過이니 木은 어느 쪽에서 시작해야 할까.', why: ['戊는 火太過, 寅은 少陽相火가 司天. 둘 다 火라서 天符.', '木不及 → 生 → 火太過.'], facts: [fDa(4), fSi(2), ['tf/戊寅', '戊寅年 = 天符']] });
  add({ id: 'd4', ch: 3, n: '땅과 같은 해', short: '壬申年의 同天符', order: '壬申年의 同天符 (大運과 在泉)', tools: ['arm', 'long', 'he', 'dui', 'zhuan', 'bond'], wells: ['s8', 's3', 's4', 'b2', 'b8', 'b11'],
    goal: { ...BAR2, beads: ['u0t', 'q0'], names: ['大運', '在泉'] }, hint: '大運은 合 틀에서 바로 나온다. 在泉은 司天을 만든 다음 셋 건너간다.', why: ['丁壬은 木運, 壬은 陽干 → 木太過.', '申은 少陽이 司天, 厥陰風木이 在泉. 太過인 해에 大運과 在泉이 같으면 同天符.'], facts: [fDa(8), fZai(8), ['tf/壬申', '壬申年 = 同天符']] });
  add({ id: 'd5', ch: 3, n: '손님과 주인', short: '午年 初之氣 加臨', order: '午年 初之氣의 客主加臨', tools: ['arm', 'long', 'zhuan', 'bond'], wells: ['q4', 'q1', 'q3'],
    goal: { ...BAR2, beads: ['q' + QI.ke(6, 0), 'q' + QI.HOST[0]], names: ['客氣', '主氣'] }, hint: '主氣의 初之氣는 해마다 같다. 客氣의 初之氣는 司天에서 거꾸로 둘.', why: ['主氣의 初之氣는 늘 厥陰風木.', '午年은 少陰이 司天 → 二 厥陰 → 初 太陽寒水.'], facts: [fKe(6, 0), ['zhu/0', '主氣 初之氣 → 厥陰風木']] });
  // 5장
  add({ id: 'e1', ch: 4, n: '누르는 하늘', short: '戊辰年의 平氣', order: '戊辰年의 大運 (平氣)', tools: ['arm', 'ping'], wells: ['u1t', 'u1s', 'q5', 'q3'],
    goal: { ...ONE, beads: ['u1p'], names: ['大運'] }, hint: '太過인 運은 그것을 克하는 司天이 누르면 平氣가 된다.', why: ['戊는 火太過. 辰은 太陽寒水가 司天.', '水克火로 눌려서 平氣(太過而被抑).'], facts: [fSi(4), ['pg/戊辰', '戊辰年 = 平氣(太過被抑)']] });
  add({ id: 'e2', ch: 4, n: '돕는 땅', short: '癸巳年의 平氣', order: '癸巳年의 歲氣 (平氣)', tools: ['arm', 'long', 'dui', 'zhuan', 'ping', 'bond', 'bond3'], wells: ['u1s', 'u1t', 'b5', 'b11', 'b3'],
    goal: plate(9, 5), hint: '不及인 運은 같은 오행의 歲支가 도와도 平氣가 된다. 같은 재료를 두 군데 놓아도 된다.', why: ['癸는 火不及. 歲支 巳가 火라서 도움을 받아 平氣(不及而得助).', '巳亥는 厥陰風木이 司天, 少陽相火가 在泉.'], facts: [fDa(9), fSi(5), fZai(5), ['pg/癸巳', '癸巳年 = 平氣(不及得助)']] });
  add({ id: 'e3', ch: 4, n: '하늘의 세 자리', short: '己亥年의 하늘 쪽', order: '己亥年의 大運과 二 · 三 · 四之氣', tools: ['arm', 'long', 'zhuan', 'bond'], wells: ['u2s', 'u2t', 'q5', 'q4'],
    goal: { cells: [[0, 0], [-1, 0], [0, -1], [1, -1]], links: [[0, 1], [0, 2], [0, 3]], beads: ['u2s', ...six(11).slice(1, 4)], names: ['大運', '二之氣', '三之氣', '四之氣'] }, hint: '大運을 집은 채 「구슬 돌리기」로 60°씩 돌리면서, 같은 자리에 氣를 하나씩 붙인다.', why: ['巳亥는 厥陰風木이 司天 = 三之氣.', '二 太陽寒水 · 四 少陰君火. 己는 土不及.'], facts: [fDa(5), fSi(11), fKe(11, 1), fKe(11, 3)] });
  add({ id: 'e4', ch: 4, n: '온 해', short: '戊戌年을 통째로', order: '戊戌年을 통째로 (平氣)', tools: ['arm', 'arm2', 'arm6', 'long', 'zhuan', 'ping', 'bond'], wells: ['u1t', 'u1s', 'q3', 'q5', 'q4'],
    goal: { cells: [[0, 0], [-1, 1], [-1, 0], [0, -1], [1, -1], [1, 0], [0, 1]], links: [1, 2, 3, 4, 5, 6].map(i => [0, i]), beads: [QI.mid(4, 10), ...six(10)], names: ['大運', ...QI.ST6.map(x => x[0])], times: 2 }, hint: '앞 주문의 기계를 여섯 걸음으로 늘린다. 大運은 平氣로 만든 다음 가운데에 놓는다.', why: ['戊는 火太過인데 太陽寒水가 司天이라 눌려서 平氣.', '初 少陽 · 二 陽明 · 三 太陽 · 四 厥陰 · 五 少陰 · 終 太陰.'], facts: [fSi(10), ['pg/戊戌', '戊戌年 = 平氣(太過被抑)'], ...[0, 1, 3, 4, 5].map(n => fKe(10, n))] });

  // 해마다 주문: 歲氣만 보고 그해의 干支를 재료로 고른다. 平氣가 되는 해는 뺀다(기계가 달라진다)
  const YEARS = []; for (let i = 0; i < 60; i++) { const s = i % 10, b = i % 12; if (QI.mid(s, b)[2] !== 'p') YEARS.push([s, b]); }
  const yearLevel = ([s, b]) => ({ id: 'year', year: [s, b], ch: 5, n: '해마다 주문', order: '이 歲氣가 드는 해', show: true, tools: ['arm', 'arm2', 'arm3', 'long', 'he', 'dui', 'zhuan', 'bond', 'bond3'], wells: [...STEM.map((x, i) => 's' + i), ...BR.map((x, i) => 'b' + i)],
    goal: { times: 3, ...plate(s, b) }, hint: '大運의 오행으로 合하는 두 天干을, 太過 · 不及으로 年 칸에 갈 것을 정한다. 司天으로 마주 보는 地支 둘을 정한다.',
    why: [`${QI.EL[QI.run(s)]}運 = ${STEM[s % 5]}${STEM[s % 5 + 5]}. ${s % 2 ? '不及이라 陰干' : '太過라 陽干'} ${STEM[s]}(${STEMK[s]})가 年 칸.`, `${nm('q' + QI.si(b))}이 司天 = ${BR[b % 6]}${BR[b % 6 + 6]}.`, `그런 해는 ${YEARS.filter(y => y[0] === s && y[1] % 6 === b % 6).map(y => STEM[y[0]] + BR[y[1]]).join(' · ')}.`], facts: [fDa(s), fHe(s), fDui(b), fZai(b)] });
  root.LV = LV; root.CH = CH; root.YEARS = YEARS; root.yearLevel = yearLevel;
})(typeof window !== 'undefined' ? window : globalThis);
