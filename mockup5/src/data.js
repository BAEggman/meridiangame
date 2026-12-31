/* 복불복 장독대 — 자료. 처방을 하나하나 적지 않는다. 자료는 build.py 가 ../games/kit/saam.json(정본 = sketchy src/saam/table.json)에서 음경 여섯만 뽑아 아래 RAW 자리에 넣는다.

   장독대는 덱 mer-11 의 마당 그대로다: 둥근 돌담 안에 다섯 자리가 시계 방향으로 木 火 土 金 水.
     내 자리에서  한 칸 뒤 = 母(어미) · 두 칸 뒤 = 官(벼슬) · 한 칸 앞 = 子(자식)
     正格(虛할 때)  한 칸 뒤를 채우고(補) 두 칸 뒤를 쏟는다(瀉)
     勝格(實할 때)  두 칸 뒤를 채우고(補) 한 칸 앞을 쏟는다(瀉)
   한 자리에서 쓰는 독은 늘 둘: 그 자리의 本穴(어느 장부나 빌려 쓴다) + 제 경의 그 오행 혈.
   그래서 외울 것은 처방 열둘이 아니라 本穴 다섯과 모양 둘, 그리고 제 경의 혈이다. */
const DATA = (() => {
  'use strict';
  const RAW = /*{{SAAM}}*/null;
  const EL = [
    { han: '木', ko: '목', hue: '#3f9a4b', lt: false, seat: '나무 그루터기', by: '나무 그루터기를' },
    { han: '火', ko: '화', hue: '#e2402f', lt: false, seat: '화로', by: '화로를' },
    { han: '土', ko: '토', hue: '#f2bf2e', lt: true, seat: '흙 둔덕', by: '흙 둔덕을' },
    { han: '金', ko: '금', hue: '#f4f1ea', lt: true, seat: '쇠판', by: '쇠판을' },
    { han: '水', ko: '수', hue: '#36405a', lt: false, seat: '물웅덩이', by: '물웅덩이를' },
  ];
  // 本穴의 소품은 덱 mer-11 의 것
  const PROP = ['큰 돈다발', '작은 관청', '눈 덮인 태백산', '뛰는 아이', '그늘 골짜기'];
  // 장부의 인물은 덱 mer-02 · mer-03, 하는 일은 그 인물의 것
  const WHO = {
    LR: { who: '초록 갑옷 장군', skill: '돌격', does: '한 줄로 달려들어 벱니다' },
    HT: { who: '금관 쓴 임금', skill: '어명', does: '가장 센 놈에게 도장을 찍습니다' },
    PC: { who: '방패 든 호위무사', skill: '방패', does: '방패를 던져 여럿을 튕깁니다' },
    SP: { who: '밀짚모자 농부', skill: '고봉밥', does: '밥을 던지고 엽전을 벌어 옵니다' },
    LU: { who: '흰 수염 재상', skill: '긴 숨', does: '숨을 불어 뒤로 밀어냅니다' },
    KI: { who: '대머리 장사', skill: '땅 구르기', does: '땅을 굴러 모두 멎게 합니다' },
  };
  const ORDER = ['LR', 'HT', 'PC', 'SP', 'LU', 'KI'], ORG = {}, RX = {}, BEN = [];
  for (const id of ORDER) { const m = RAW.mer.find(x => x.id === id); ORG[id] = Object.assign({ id, han: m.han, ko: m.ko, el: m.el, pts: m.pts.map(p => ({ han: p[0], ko: p[1] })) }, WHO[id]); }
  // 그 오행의 本經(빌려 주는 경)에서 같은 오행 혈
  ['LR', 'HT', 'SP', 'LU', 'KI'].forEach((id, e) => { BEN[e] = Object.assign({ of: id, el: e, prop: PROP[e] }, ORG[id].pts[e]); });
  for (const r of RAW.rx) { const k = r.m + (r.g > 0 ? '+' : '-'), P = p => ({ han: p[0], ko: p[1] }); RX[k] = { k, org: r.m, g: r.g, ge: r.g > 0 ? '正格' : '勝格', gek: r.g > 0 ? '정격' : '승격', ill: r.g > 0 ? '虛' : '實', illk: r.g > 0 ? '허' : '실', bu: r.bu, xi: r.xi, ben: [P(r.p[0]), P(r.p[2])], own: [P(r.p[1]), P(r.p[3])] }; }
  // 내 자리 el 에서 본 자리 e
  const REL = [
    { n: '제자리', han: '我', ko: '나' }, { n: '한 칸 앞', han: '子', ko: '자식' }, { n: '두 칸 앞', han: '財', ko: '내가 이기는 것' }, { n: '두 칸 뒤', han: '官', ko: '벼슬' }, { n: '한 칸 뒤', han: '母', ko: '어미' },
  ];
  const rel = (el, e) => REL[(e - el + 5) % 5];
  const five = ['LR', 'HT', 'SP', 'LU', 'KI'], STAGE = {
    jung: { n: '正格 다섯', k: '정격 다섯', say: '허한 도깨비 다섯. 모양 하나로 다섯 처방', rx: five.map(o => o + '+'), waves: 10 },
    seung: { n: '勝格 다섯', k: '승격 다섯', say: '실한 도깨비 다섯. 반은 正格에서 쏟던 혈', rx: five.map(o => o + '-'), waves: 10 },
    all: { n: '열두 처방', k: '열두 처방', say: '正格과 勝格을 섞고 心包까지', rx: ORDER.flatMap(o => [o + '+', o + '-']), waves: 12 },
  };
  // 그 판에 나오는 제 혈: [{ org, e }]
  for (const s of Object.values(STAGE)) { const seen = new Set(); s.own = []; for (const k of s.rx) for (const e of [RX[k].bu, RX[k].xi]) { const id = RX[k].org + e; if (!seen.has(id)) { seen.add(id); s.own.push({ org: RX[k].org, e }); } } }
  // 노래(덱의 舍岩 가사)와 같은 한 줄: 「폐 정격, 태백 태연 보, 소부 어제 사」
  // 心經의 少海는 노래에서 「심소해」라고 부른다(小腸經의 小海와 소리가 같아서)
  const sing = p => p.han === '少海' ? '심소해' : p.ko, line = k => { const r = RX[k]; return `${ORG[r.org].ko} ${r.gek}, ${r.ben[0].ko} ${sing(r.own[0])} 보, ${r.ben[1].ko} ${sing(r.own[1])} 사`; };
  return { line, EL, ORG, ORDER, BEN, RX, REL, rel, STAGE };
})();
