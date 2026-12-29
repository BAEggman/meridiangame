/* 글도깨비의 밤 — 사건의 뼈대: 누가 있었나 · 무엇이 보이나 · 단서 · 답이 하나인지 푸는 틀. 화면 없이 돈다(test/b_solve.cjs 가 그대로 쓴다).
   도깨비 하나 = 명문 학설 하나(id). 이름표(name)를 어느 도깨비에게 붙이느냐가 문제다.
   때 · 책 · 성은 이름에 딸린 것이고, 차림 · 한 말 · 뛰어간 곳 · 탄 책은 도깨비에게서 보이는 것이다. 단서는 그 둘을 잇는다. */
'use strict';
(function (root) {
const GB = root.GB = {};
// 이름마다: 성 · 때 · 차림. 책은 자료(data.json)의 것
GB.NAME = {
  nan: { sur: '', era: '지은이 모름', hat: 'mask' }, jung: { sur: '', era: '지은이 모름', hat: 'mask' },
  wan: { sur: '劉', era: '금', hat: 'du' }, go: { sur: '李', era: '금 · 원', hat: 'du' }, hwal: { sur: '滑', era: '원 · 명', hat: 'du' },
  ubak: { sur: '虞', era: '명', hat: 'bang' }, yi: { sur: '李', era: '명', hat: 'bang' }, son: { sur: '孫', era: '명', hat: 'bang' }, jo: { sur: '趙', era: '명', hat: 'bang' }, jang: { sur: '張', era: '명', hat: 'bang' },
  seo: { sur: '徐', era: '청', hat: 'qing' }, yu: { sur: '喩', era: '명 · 청', hat: 'qing' }, dang: { sur: '唐', era: '청', hat: 'qing' }, sanr: { sur: '張', era: '청 · 민국', hat: 'qing' },
  gyu: { sur: '李', era: '조선', hat: 'gat' },
};
GB.BOOK = { nan: '難經', jung: '中藏經', wan: '素問玄機原病式', go: '蘭室秘藏', hwal: '難經本義', ubak: '醫學正傳', yi: '醫學入門', son: '醫旨緖餘', jo: '醫貫', jang: '類經附翼', seo: '醫學源流論', yu: '醫門法律', dang: '血證論', sanr: '難經滙注箋正', gyu: '素問大要' };
GB.BKO = { nan: '난경', jung: '중장경', wan: '소문현기원병식', go: '난실비장', hwal: '난경본의', ubak: '의학정전', yi: '의학입문', son: '의지서여', jo: '의관', jang: '유경부익', seo: '의학원류론', yu: '의문법률', dang: '혈증론', sanr: '난경회주전정', gyu: '소문대요' };
GB.HAT = { mask: { n: '종이탈', s: '누가 썼는지 모르는 책' }, du: { n: '두건', s: '금나라 · 원나라 사람' }, bang: { n: '네모난 방건', s: '명나라 사람' }, qing: { n: '붉은 술 모자', s: '청나라 사람' }, gat: { n: '갓', s: '조선 사람' } };
// 불이 났을 때 뛰어간 곳 = 그 학설이 명문이라 한 자리
GB.PLACE = {
  nan: ['R', '오른쪽 항아리 앞에 웅크렸습니다.'], wan: ['R', '오른쪽 항아리에 매달려 불이 붙은 쪽을 들여다봅니다.'], yi: ['R', '오른쪽 항아리에 올라선 채, 위쪽 비단막까지 줄을 이어 잡았습니다.'],
  ubak: ['LR', '두 팔을 벌려 양쪽 항아리를 한꺼번에 끌어안았습니다.'], hwal: ['LR', '양쪽 항아리에 널을 걸쳐 놓고 그 위를 미끄러져 오갑니다.'],
  jo: ['M', '두 항아리 사이, 일곱째 마디 곁의 틈에 숨었습니다.'], son: ['M', '두 항아리 사이에서 문지도리를 붙잡고 돌립니다.'],
  jang: ['D', '맨 밑으로 내려가 문을 지키고 섰습니다.'], go: ['D', '맨 밑의 포(胞) 앞으로 내려갔습니다.'],
  gyu: ['U', '혼자 위로 올라가 심장 등롱을 싼 비단막에 매달렸습니다.'],
  seo: ['S', '아무 데로도 뛰지 않고, 두루마리 셋을 펴 놓고 견주어 봅니다.'],
};
// 단마다: cast 온 도깨비 · names 명부에 남은 이름 · obj 물건이 보이나 · say 이름마다 외우는 문장이 보이나 · mean 원문 밑에 뜻이 붙나 · burnt 탄 책 · turn 「이 선생」에 돌아보나
const C1 = ['nan', 'hwal', 'ubak', 'son', 'gyu', 'go'], C2 = C1.concat('jo', 'jang', 'wan'), C4 = C2.concat('yi', 'seo');
GB.TIER = {
  1: { cast: C1, names: C1, obj: true, say: true, mean: true, burnt: {}, turn: false },
  2: { cast: C2, names: C2, obj: true, say: false, mean: true, burnt: {}, turn: false },
  3: { cast: C2, names: C2.concat('yi', 'seo', 'sanr'), obj: false, say: false, mean: true, burnt: { jo: '醫□' }, turn: true },
  4: { cast: C4, names: C4.concat('jung', 'dang', 'sanr', 'yu'), obj: false, say: false, mean: false, burnt: { jo: '□貫', jang: '類□附□', wan: '素問□□□□□', seo: '□學源□□' }, turn: true },
};
const at = f => GB.PLACE[f][0];
// 단서의 뜻. t: 글(한자 밑에 독음이 붙는다) · by: 말한 도깨비 · is(F, N): F 이름 → 도깨비, N 도깨비 → 이름. 이 배정이 단서에 맞는가
GB.LINES = {
  1: [
    { by: 'hwal', t: '탈을 쓴 이가 難經이오. 누가 썼는지 모르는 책이라 늘 탈을 쓰고 다니지.', is: F => F.nan === 'nan' },
    { by: 'nan', t: '滑壽는 내 책을 풀이한 사람인데도 오른쪽으로 오지 않았소. 양쪽에 널을 걸치고 「둘이라지만 실은 하나」라 합디다.', is: F => F.hwal === 'hwal' },
    { by: 'gyu', t: '虞搏은 왼쪽 오른쪽을 가리지 않소. 둘을 한데 묶어 명문이라 부르며 한꺼번에 끌어안더군.', is: F => F.ubak === 'ubak' },
    { by: 'go', t: '孫一奎는 두 항아리 사이에 있었소. 거기서 움직이는 기운은 물도 아니고 불도 아니라면서.', is: F => F.son === 'son' },
    { by: 'ubak', t: '李杲는 맨 밑으로 내려갔지. 아기를 배는 胞를 두고 명문이라 하는 사람이니까.', is: F => F.go === 'go' },
    { by: 'son', t: '갓을 쓴 李圭晙은 혼자 위로 올라갔소. 명문이 곧 심포락이라고 하더이다.', is: F => F.gyu === 'gyu' },
  ],
  2: [
    { by: 'ubak', t: '難經과 劉完素는 같은 쪽으로 뛰었네. 명문은 오른쪽이라고 입을 모으는 둘이지.', is: F => at(F.nan) === 'R' && at(F.wan) === 'R' },
    { by: 'gyu', t: '張介賓과 李杲는 맨 밑에서 이마를 부딪쳤소. 하나는 문을 지키고, 하나는 胞를 찾다가.', is: F => at(F.jang) === 'D' && at(F.go) === 'D' },
    { by: 'nan', t: '趙獻可와 孫一奎는 두 항아리 사이에 끼어 있었소. 趙獻可는 거기 작은 마음이 있다 하고, 孫一奎는 물도 불도 아닌 기운이라 하고.', is: F => F.jo === 'jo' && F.son === 'son' },
    { by: 'jang', t: '虞搏과 滑壽는 끝까지 양쪽을 놓지 않았소. 하나는 둘을 묶어 부르고, 하나는 둘이 실은 하나라 하고.', is: F => F.ubak === 'ubak' && F.hwal === 'hwal' },
    { by: 'jo', t: '위로 올라간 것은 李圭晙 하나뿐이었지.', is: F => at(F.gyu) === 'U' },
  ],
  3: [
    { by: null, t: '누가 「李 선생!」 하고 부르자 둘이 한꺼번에 돌아보았습니다.', is: () => true, turn: true },
    { by: 'ubak', t: '張 선생과 李 선생이 맨 밑에서 이마를 부딪쳤다지.', is: (F, N) => { const s = ['jang', 'go'].map(f => GB.NAME[N[f]].sur).sort().join(''); return s === ['張', '李'].sort().join(''); } },
    { by: 'son', t: '劉 선생은 難經과 나란히 오른쪽에 있었소.', is: F => F.wan && at(F.wan) === 'R' && F.nan && at(F.nan) === 'R' },
    { by: 'gyu', t: '趙 선생과 孫 선생은 같은 틈에서 기어 나왔지.', is: F => F.jo && F.son && at(F.jo) === 'M' && at(F.son) === 'M' },
    { by: 'wan', t: '難經을 풀이한 책을 쓴 사람이 그러더군. 신이 둘이라지만 실은 하나라고.', is: (F, N) => ['hwal', 'sanr'].includes(N.hwal) },
  ],
  4: [
    { by: null, t: '누가 「李 선생!」 하고 부르자 셋이 한꺼번에 돌아보았습니다.', is: () => true, turn: true },
    { by: 'seo', t: '虞 선생과 滑 선생은 끝까지 양쪽을 놓지 않았소.', is: F => F.ubak && F.hwal && at(F.ubak) === 'LR' && at(F.hwal) === 'LR' },
    { by: 'jang', t: '지은이를 모르는 책이 둘인데, 中藏經은 오늘 안 왔소. 온 것은 물음과 대답으로만 말하는 쪽이오.', is: F => F.jung === undefined && F.nan !== undefined },
  ],
};
// 탄 책 이름: 글자 수가 같고 안 탄 글자가 같아야 한다
GB.fit = (pat, name) => { const a = Array.from(pat), b = Array.from(GB.BOOK[name]); return a.length === b.length && a.every((x, i) => x === '□' || x === b[i]); };
// N: 도깨비 → 이름. 이 배정이 그 단의 모든 단서에 맞는가
GB.ok = function (tier, N, skip) {
  const T = GB.TIER[tier], F = {}; T.cast.forEach(f => { F[N[f]] = f; });
  for (const f of T.cast) {
    if (GB.NAME[f].hat !== GB.NAME[N[f]].hat) return false;                                   // 차림
    if (T.turn && (GB.NAME[f].sur === '李') !== (GB.NAME[N[f]].sur === '李')) return false;    // 돌아본 이가 李
    if (T.burnt[f] && !GB.fit(T.burnt[f], N[f])) return false;                                // 탄 책
  }
  return GB.LINES[tier].every((l, i) => skip === i || l.is(F, N));
};
// 단서에 맞는 배정을 모두 센다(max 개까지)
GB.solve = function (tier, max, skip) {
  const T = GB.TIER[tier], out = [], N = {}, used = new Set();
  const cand = {}; T.cast.forEach(f => { cand[f] = T.names.filter(n => GB.NAME[n].hat === GB.NAME[f].hat && (!T.turn || (GB.NAME[f].sur === '李') === (GB.NAME[n].sur === '李')) && (!T.burnt[f] || GB.fit(T.burnt[f], n))); });
  const go = i => { if (out.length >= max) return; if (i === T.cast.length) { if (GB.ok(tier, N, skip)) out.push(Object.assign({}, N)); return; } const f = T.cast[i]; for (const n of cand[f]) if (!used.has(n)) { used.add(n); N[f] = n; go(i + 1); used.delete(n); delete N[f]; } };
  go(0); return out;
};
})(typeof globalThis !== 'undefined' ? globalThis : this);
