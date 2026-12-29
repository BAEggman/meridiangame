/* 시연판의 차림표 — 무엇을 어떤 이름으로 늘어놓고 한 장면을 어떻게 잇나. 떨림의 악보는 여기에 옮겨 적지 않는다.
     NEW    게임들이 정말 쓰는 떨림. build.py 가 ../kit/feel.js 와 게임마다의 src/feel.js 를 그대로 가져와 묶는다
     SKY    천기 물레의 하늘 여섯 · SHU 열두 물길의 물 다섯 · PHASE 열두 물길의 못 다섯(그 게임들의 feel.js)
     MAEK   맥 스물여덟의 결(../maek/pulses.js) · OLD 예전 떨림(old.js)
   여기에만 있는 악보는 오행의 긴 판 다섯뿐이다(열두 물길은 이것을 짧게 줄여 쓴다). */
const { H, G: G_, U } = GR.bits;

// ---------- 五行 · 六氣 ----------
// h 글자 · k 독음 · q 원문 · qk 원문의 독음 · say 손에 오는 느낌 · snd 소리
const OHENG = [
  { id: 'mok', h: '木', k: '목', q: '木曰曲直', qk: '목왈곡직', say: '굽었다 곧게 밀고 올라와 톡 튼다', dur: 900, score: [U(0, 720, { a: .7, lo: [.75, .1], env: 'up', beat: 5.5, depth: .55 }), H(736, .6, { d: 6, lo: .05, snap: .8 }), H(800, .24, { d: 4, lo: 0 })], snd: [['creak', { g: .3 }], ['pop', { f: 330, g: .3, at: .735 }]] },
  { id: 'hwa', h: '火', k: '화', q: '火曰炎上', qk: '화왈염상', say: '타닥타닥 튀며 치솟는다', dur: 1100, score: [G_(0, 1050, { n: 27, a: .66, d: 3.5, lo: .02, wild: 1, jit: 1, snap: .5, env: [[0, .3], [.55, 1], [1, 0]], pan: 'wander' }), U(0, 1050, { a: .2, lo: .35, env: 'bell', beat: 9, depth: .8, rough: .6 })], tone: 'crackle', snd: [['roar', { g: .16, dur: 1.05 }]] },
  { id: 'to', h: '土', k: '토', q: '土爰稼穡', qk: '토원가색', say: '툭 내려앉고 흙이 스르르 덮인다', dur: 900, score: [H(0, .95, { d: 62, lo: 1 }), G_(130, 640, { n: 13, a: .26, d: 9, lo: .62, wild: .5, jit: .8, pace: 1.3, env: 'down' })], tone: 'soil', snd: [['drum', { f: 62, g: .5, dur: .3 }]] },
  { id: 'geum', h: '金', k: '금', q: '金曰從革', qk: '금왈종혁', say: '쨍 부딪치고 맥놀이로 오래 운다', dur: 1400, score: [H(0, 1, { d: 7, lo: .1, snap: 1 }), U(8, 1350, { a: .56, lo: .1, env: 'down', beat: 7, depth: .85 })], snd: [['steel', { g: .3 }]] },
  { id: 'su', h: '水', k: '수', q: '水曰潤下', qk: '수왈윤하', say: '똑 똑 떨어지다 이어져 아래로 흐른다', dur: 1500, score: [...[0, 250, 440, 580, 680, 755].map((t, i) => H(t, .5 - i * .02, { d: 11, lo: .3 + i * .03, pan: i % 2 ? .4 : -.4 })), U(780, 720, { a: .52, lo: [.35, .95], env: [[0, 0], [.25, 1], [1, 0]], beat: 4, depth: .7 })], snd: [[0, 900], [.25, 860], [.44, 800], [.58, 740], [.68, 690], [.755, 640]].map(([at, f]) => ['drip', { at, f, g: .3 }]).concat([['pour', { g: .24, dur: .75, seed: 12, at: .78 }]]) },
];
// 천기 물레에서 그해의 하늘이 멎을 때 오는 결 그대로
const YUKGI = [
  { id: 'gweol', h: '厥陰', k: '궐음', w: '風', wk: '풍', q: '厥陰之上 風氣主之', qk: '궐음지상 풍기주지' },
  { id: 'soeum', h: '少陰', k: '소음', w: '熱', wk: '열', q: '少陰之上 熱氣主之', qk: '소음지상 열기주지' },
  { id: 'taeeum', h: '太陰', k: '태음', w: '濕', wk: '습', q: '太陰之上 濕氣主之', qk: '태음지상 습기주지' },
  { id: 'soyang', h: '少陽', k: '소양', w: '相火', wk: '상화', q: '少陽之上 相火主之', qk: '소양지상 상화주지' },
  { id: 'yangmyeong', h: '陽明', k: '양명', w: '燥', wk: '조', q: '陽明之上 燥氣主之', qk: '양명지상 조기주지' },
  { id: 'taeyang', h: '太陽', k: '태양', w: '寒', wk: '한', q: '太陽之上 寒氣主之', qk: '태양지상 한기주지' },
].map((e, i) => Object.assign(e, { say: SKY[i].say, score: SKY[i].score, tone: SKY[i].tone, g: SKY[i].g, snd: SKY[i].snd }));

// ---------- 사건의 이름과 소리 ----------
const N = i => JU.note(i);
// 사건마다 [이름, 소리]
const EV = {
  kit: {
    tap: ['고르기 · 표시하기', [['clack', { g: .2, f: 1150 }]]], press: ['목탁을 쳐 묻는다', [['wood', {}]]], bell: ['방울이 딸랑, 다음 사람', [['bell', { g: .16 }]]], page: ['종이를 넘긴다', [['paper', { g: .3 }]]],
    brush: ['붓이 지나간다', [['brush', { g: .3, dur: .3 }]]], slide: ['서랍이 나오다 턱에 걸린다', [['slide', { g: .34 }]]], deny: ['안 되는 일', [['thud', { g: .34 }]]], stamp: ['도장을 쾅 찍는다', [['stamp', { g: .7 }]]], stampBad: ['틀린 도장, 무겁게 남는다', [['stamp', { g: .7 }], ['thud', { g: .5, at: .06 }]]],
    wrong: ['크게 틀렸다', [['thud', { g: .5 }], ['kkwaeng', { g: .09, at: .02 }]]], coin: ['엽전 한 닢이 떨어진다', [['coin', { g: .24 }]]], tick: ['숫자가 한 칸 오른다', [['tick', { g: .14 }]]], rim: ['북 테를 따닥 친다', [['rim', { g: .14 }], ['rim', { g: .3, at: .062 }]]],
    drum: ['북이 둥 운다', [['drum', { f: 84, g: .6 }]]], gong: ['징이 길게 운다', [['gong', { g: .5 }]]], good: ['맞혔다', [['run', { notes: [5, 7, 9], gap: .07, g: .16 }]]], fan: ['부채를 촤락 편다', [['fan', { g: .32 }]]],
    forge: ['불이 오르고 솥이 땡', [['fire', { g: .34 }], ['pot', { g: .3, at: .36 }], ['run', { notes: [5, 7, 9], at: .46, gap: .075, g: .13 }]]], fizz: ['헛불이 푸식 꺼진다', [['fire', { g: .2, dur: .2, rate: 1.25 }], ['thud', { g: .42, at: .16 }]]],
    snap: ['실이 팅 끊어진다', [['snap', { g: .34 }], ['thud', { g: .3, at: .06 }]]], brake: ['도는 물레를 손으로 세운다', [['thud', { g: .3 }], ['clack', { g: .2, f: 700 }]]], lose: ['졌다, 힘이 빠진다', [['thud', { g: .5 }], ['run', { notes: [7, 5, 3], dark: true, inst: 'pluck', gap: .27, at: 0, g: .17 }]]],
  },
  munjigi: {
    clash: ['창 두 자루가 챙 부딪친다', [['kkwaeng', { g: .1 }], ['clack', { g: .3, f: 900 }]]], heart: ['안쪽 문의 심장 소리', [['heart', { g: .4, gap: .23 }]]], calm: ['느긋한 맥 셋', [0, .76, 1.52].map(at => ['beat', { depth: .7, tight: .1, g: .42, at }])], race: ['거짓말하는 쪽의 빠른 맥', [0, .34, .68, 1.02, 1.36, 1.7].map(at => ['beat', { depth: .35, tight: .6, g: .42, at }])],
    unmask: ['탈이 벗겨진다', [['fan', { g: .32 }], ['wood', { f: 392, g: .3, at: .13 }]]], pin: ['빗장 속 쇠가 찰칵 올라간다', [['pin', { g: .42 }]]], unlock: ['빗장이 덜컥 풀린다', [['bolt', { g: .6 }]]], door: ['무거운 문이 삐걱 열린다', [['door', { g: .6 }]]], slam: ['문이 코앞에서 쾅 닫힌다', [['shut', { g: .7 }], ['thud', { g: .5, at: .03 }]]], foot: ['두 걸음 들어선다', [['foot', { g: .5 }], ['foot', { g: .5, at: .3 }]]],
  },
  jinbeop: {
    bu: ['보: 천천히 넣고 재빨리 뺀다', [['pop', { f: 300, g: .16 }], ['tick', { f: 900, g: .1, at: .24 }]]], xi: ['사: 재빨리 넣고 천천히 뺀다', [['tick', { f: 900, g: .14 }], ['whoosh', { g: .1, dur: .26 }]]], bent: ['헛침, 침이 휘어 부르르', [['thud', { g: .6 }], ['snap', { g: .1 }]]], form: ['네 침이 이어져 진이 선다', [['stamp', { g: .5 }], ['run', { notes: [2, 5, 7, 9], inst: 'pluck', gap: .046, g: .16, at: .074 }]]],
    push: ['사기를 밀어낸다', [['whoosh', { g: .32, dur: .18, up: true }]]], bump: ['사기끼리 들이받는다', [['thud', { g: .55 }], ['clack', { g: .3, f: 700 }]]], heoHit: ['허깨비가 스쳐 지나간다', [['fan', { g: .3 }], ['whoosh', { g: .36, dur: .24 }]]], silHit: ['실뭉치가 들이받는다', [['drum', { f: 92, g: .62, dur: .3 }]]],
    dark: ['원기가 깜빡이다 꺼진다', [['kkwaeng', { g: .16 }], ['thud', { g: .8, at: .02 }], ['whoosh', { g: .2, dur: .4, at: .1 }]]], gauge: ['기운 눈금이 오른다', [['run', { notes: [3, 5], inst: 'pluck', gap: .08, g: .2 }]]], dawn: ['파루, 징이 잇달아 운다', [['gong', { g: .42 }], ['gong', { g: .36, at: .42 }], ['gong', { g: .3, at: .84 }]]],
  },
  guri: {
    bu: ['보: 천천히 넣고 재빨리 뺀다', [['pluck', { f: N(5), g: .28, dur: .7 }], ['ting', { g: .08, at: .24 }]]], xi: ['사: 재빨리 넣고 천천히 뺀다', [['ting', { g: .1 }], ['pluck', { f: N(2), g: .28, dur: .7 }]]], bent: ['헛침, 침이 휘어 부르르', [['hollow', { f: 330, g: .3 }], ['snap', { g: .12 }]]], valve: ['꼭지가 드르륵 돌아간다', [['clack', { g: .16, f: 860 }], ['clack', { g: .2, at: .064, f: 900 }], ['clack', { g: .2, at: .128, f: 1000 }]]],
    flow: ['물이 졸졸 흐른다', [['pour', { g: .34, dur: 1, seed: 40 }], ['gurgle', { g: .2, seed: 9 }]]], dry: ['빈 관이 텅 울린다', [['hollow', { g: .5 }]]], scratch: ['공책에 긋는다', [['brush', { g: .2, dur: .12 }]]], jets: ['네 구멍에서 쏟아진다', [['pour', { g: .42, dur: 1.6, seed: 5 }], ['gong', { g: .3, at: .05 }]]], nope: ['답이 아니다', [['hollow', { f: 150, g: .7 }], ['thud', { g: .6 }]]],
  },
  mulgil: {
    nope: ['그리로는 안 간다', [['hollow', { f: 220, g: .3 }]]],
    bu: ['보: 물이 차오른다', [['pluck', { f: N(5), g: .22, dur: .5 }]]], xi: ['사: 물이 빠진다', [['pluck', { f: N(2), g: .22, dur: .5 }]]], lift: ['자개패를 집는다', [['jagi', { g: .16, f: 1900 }]]], set: ['자개패를 짤깍 놓는다', [['jagi', { g: .26, f: 1400 }], ['clack', { g: .16, at: .03 }]]], spread: ['패 넷을 늘어놓는다', [0, 1, 2, 3].map(i => ['jagi', { g: .16, f: 1500 + i * 160, at: i * .054 }])],
    flow: ['물길에 물이 든다', [['pour', { g: .3, dur: .8, seed: 41 }]]], sea: ['강이 바다까지 이어진다', [['pour', { g: .42, dur: 1.6, seed: 5 }], ['run', { notes: [2, 4, 5, 7, 9, 10, 12], at: .2, gap: .1 }]]], dam: ['둑이 허물어진다', [['crumble', { g: .5 }]]], gate: ['차고 빠지고 수문이 열린다', [['winch', { g: .4 }], ['gong', { g: .3, at: .42 }], ['pour', { g: .3, dur: .9, seed: 5, at: .46 }]]], take: ['더미에서 패를 뜬다', [['slide', { g: .12 }], ['jagi', { g: .22, f: 1300, at: .12 }]]],
  },
  hwalja: {
    step: ['구름이 한 칸 걷는다', [['fluff', { g: .08 }]]], push: ['활자가 밀리다 탁 앉는다', [['type', { f: 640, g: .34 }]]], heavy: ['어혈 덩이가 무겁게 밀린다', [['slide', { g: .3 }], ['thud', { g: .12, at: .12 }]]], pulse: ['피가 한 칸 간다, 쿵 콩', [['beat', { depth: .55, g: .34 }], ['beat', { depth: .85, g: .2, at: .1 }]]], ripple: ['물이 한 칸 간다', [['drip', { f: 560, g: .18 }]]], gulp: ['심장이 피를 꿀꺽 받는다', [['gulp', { g: .5 }]]], leak: ['뚝 뚝 새다 잦아든다', [0, .11, .26, .45].map((at, i) => ['drip', { f: 420 - i * 50, g: .28 - i * .06, at }])], boil: ['솥이 부글부글 끓는다', [['gurgle', { g: .16, seed: 4 }]]],
    back: ['한 수 되돌린다', [['whoosh', { g: .1, dur: .12, up: true }]]], bump: ['벽에 막혔다', [['thud', { g: .12 }]]], hop: ['피에 올라타 출렁인다', [['drip', { f: 430, g: .24 }]]], dim: ['문장이 꺼진다', [['type', { f: 300, g: .2 }], ['thud', { g: .12, at: .04 }]]], odd: ['교재에 없는 문장, 갸웃', [['rim', { g: .26 }], ['rim', { g: .2, at: .108 }]]], dark: ['병이 된 문장이 켜진다', [['gong', { f: 98, g: .3, dur: 1.4 }]]], fall: ['피와 함께 빠져나간다', [['gulp', { g: .3 }], ['run', { notes: [4, 2, 0], dark: true, inst: 'pluck', gap: .13, g: .2 }]]], print: ['찍고, 문지르고, 떼어 낸다', [['rubbing', { g: .34 }]]],
    breath: ['氣가 관을 한 칸 지난다, 숨결', [['air', { f: 640, g: .1 }]]], inhale: ['장부가 氣를 들이쉰다', [['air', { f: 520, g: .2, dur: .3 }], ['chime', { f: N(5), g: .14, dur: .8, at: .08 }]]], lift: ['치밀어 위로 뜬다', [['whoosh', { g: .14, dur: .2, up: true }]]], sink: ['꺼져 가라앉는다', [['whoosh', { g: .14, dur: .2 }]]], thaw: ['얼음이 녹는다', [['melt', { g: .3 }]]], unbar: ['빗장이 풀린다', [['unlock', { g: .3 }]]],
    glide: ['걸리는 데 없이 미끄러지다 톡 멎는다', [['whoosh', { g: .13, dur: .2, up: true }]]], seat: ['문장의 빈자리에 내가 앉는다', [['pluck', { f: N(5), g: .16, dur: .5 }], ['chime', { f: N(10), g: .07, dur: .5, at: .05 }]]], run: ['묽은 활자가 흘러간다', [['type', { f: 640, g: .34 }]]],      // 넓힌 책장의 아홉(2026-12-26: 게임에는 들어왔는데 여기 이름이 없어 이 판의 검사가 멈춰 있었다)
  },
  mulle: { tickA: ['왼쪽 물레 한 칸 구른다', [['clack', { g: .2, f: 900 }]]], tickC: ['가운데 물레 한 칸 구른다', [['clack', { g: .16, f: 1110 }]]], tickB: ['오른쪽 물레 한 칸 구른다', [['clack', { g: .18, f: 1350 }]]] },
  hwatu: {
    pick: ['손패를 집는다', [['hw', { n: ['pick'], v: .45 }]]], slap: ['패를 착 내려친다', [['hw', { n: ['slap1', 'slap2', 'slap3', 'slap4'], v: .8 }]]], take: ['착, 쓸어 온다', [['hw', { n: ['slap1', 'slap2', 'slap3', 'slap4'], v: .9 }], ['hw', { n: ['sweep1', 'sweep2'], v: .45, at: .2 }]]], big: ['따닥, 쓰윽, 엽전 셋', [['hw', { n: ['slap2'], v: 1, r: .9 }], ['hw', { n: ['slap3'], v: .5, r: 1.14, at: .1 }], ['hw', { n: ['sweep1'], v: .45, at: .24 }], ['hw', { n: ['coin2'], v: .55, at: .36 }]]],
    missed: ['착, 놓친 짝이 있다', [['hw', { n: ['slap1', 'slap4'], v: .7 }], ['pluck', { f: 196, g: .14, at: .17, dur: .3 }]]], wrong: ['헛손질', [['hw', { n: ['thud'], v: .6 }]]], bad: ['나쁜 짝을 먹었다', [['hw', { n: ['slap2'], v: .95, r: .86 }], ['hw', { n: ['thud'], v: .7, r: .85, at: .07 }]]], flip: ['더미에서 뒤집혀 놓인다', [['hw', { n: ['flip1', 'flip2'], v: .6, at: .1 }]]], ask: ['고? 스톱? 두근', [['hw', { n: ['tap1', 'tap2', 'tap3'], v: .55 }], ['hw', { n: ['tap2', 'tap3', 'tap1'], v: .45, at: .17 }]]],
    go: ['고! 쾅, 짤랑', [['hw', { n: ['slap2'], v: 1, r: .86 }], ['hw', { n: ['coin2'], v: .6, at: .13 }]]], oppGo: ['상대가 고를 부른다', [['hw', { n: ['tap1'], v: .55 }], ['hw', { n: ['tap2'], v: .55, at: .12 }], ['hw', { n: ['slap1'], v: .9, r: .86, at: .24 }]]], win: ['엽전이 쏟아진다', [['hw', { n: ['coin1'], v: .9 }], ['hw', { n: ['sweep1'], v: .35, at: .08 }], ['hw', { n: ['coin2'], v: .6, at: .4 }]]], lose: ['졌다', [['hw', { n: ['sweep2'], v: .65, r: .9 }]]], deal: ['섞고 돌린다', [['hw', { n: ['shuf'], v: .9 }], ...[0, 1, 2, 3].map(i => ['hw', { n: ['tap1', 'tap2', 'tap3'], v: .35 + i * .05, at: .66 + i * .075 }])]], opp: ['상대가 내려놓는다', [['hw', { n: ['slap3'], v: .4 }]]], oppTake: ['상대가 먹는다', [['hw', { n: ['slap4'], v: .5 }]]],    // 고스톱의 사건(2026-12-27): 여러 벌을 겹쳐 크게. 뻑 · 헛흔들기 · 뺏김에는 「딱」이 없다
    jjok: ['쪽! 착, 쪽, 짤랑', [['hw', { n: ['slap1', 'slap2', 'slap3', 'slap4'], v: 1, r: 1.22 }], ['hw', { n: ['pick'], v: .9, r: 1.5, at: .07 }], ['hw', { n: ['coin2'], v: .6, r: 1.1, at: .2 }]]],
    ttadak: ['따닥! 같은 세기로 두 번, 쿵', [['hw', { n: ['slap1', 'slap2'], v: 1, r: .94 }], ['hw', { n: ['slap3', 'slap4'], v: 1, r: 1.1, at: .075 }], ['hw', { n: ['thud'], v: .7, r: .7, at: .11 }], ['hw', { n: ['sweep1', 'sweep2'], v: .55, at: .29 }], ['hw', { n: ['coin1'], v: .75, at: .5 }]]],
    sseul: ['쓸! 바닥을 길게 쓸고 턱', [['hw', { n: ['sweep1'], v: .9, r: .8 }], ['hw', { n: ['sweep2'], v: .8, r: 1.05, at: .14 }], ['hw', { n: ['slap2'], v: 1, r: .9, at: .34 }], ['hw', { n: ['coin1'], v: .8, at: .46 }]]],
    ppeok: ['뻑, 석 장이 주저앉아 묶인다', [['hw', { n: ['thud'], v: 1, r: .72 }], ['hw', { n: ['slap2'], v: .9, r: .7 }], ['hw', { n: ['thud'], v: .8, r: .6, at: .13 }], ['pluck', { f: 98, g: .2, at: .02, dur: .5 }]]],
    eat: ['뻑을 먹는다: 착 착 쾅, 엽전이 쏟아진다', [['hw', { n: ['slap1'], v: .8, r: .95 }], ['hw', { n: ['slap3'], v: .9, r: 1.02, at: .09 }], ['hw', { n: ['slap2'], v: 1, r: .86, at: .18 }], ['hw', { n: ['sweep1'], v: .6, at: .3 }], ['hw', { n: ['coin1'], v: .85, at: .46 }], ['hw', { n: ['coin2'], v: .6, at: .7 }]]],
    shake: ['흔들기: 손안에서 달그락거리다 탁', [...[0, 1, 2, 3, 4, 5, 6].map(i => ['hw', { n: ['tap1', 'tap2', 'tap3'], v: .4 + i * .06, r: 1.1 + i * .03, at: i * .055 }]), ['hw', { n: ['slap2'], v: 1, r: .9, at: .44 }]]],
    bomb: ['폭탄! 탁 탁 탁 쿠웅', [['hw', { n: ['slap1'], v: 1, r: .86 }], ['hw', { n: ['slap3'], v: 1, r: .94, at: .06 }], ['hw', { n: ['slap4'], v: 1, r: 1.02, at: .12 }], ['hw', { n: ['thud'], v: 1, r: .55, at: .2 }], ['pluck', { f: 70, g: .3, at: .2, dur: .7 }], ['hw', { n: ['sweep1'], v: .6, at: .5 }], ['hw', { n: ['coin1'], v: .8, at: .68 }]]],
    chong: ['총통! 쿠웅, 엽전이 줄줄이', [['hw', { n: ['slap2'], v: 1, r: .86 }], ['hw', { n: ['thud'], v: 1, r: .55, at: .01 }], ['pluck', { f: 70, g: .3, at: .01, dur: .7 }], ['hw', { n: ['coin1'], v: .9, at: .5 }], ['hw', { n: ['coin2'], v: .7, at: .74 }], ['hw', { n: ['coin1'], v: .6, r: 1.1, at: .9 }]]],
    shakeNo: ['헛흔들기, 툭 툭', [['hw', { n: ['thud'], v: .8 }], ['hw', { n: ['thud'], v: .6, r: .8, at: .12 }]]],
    oppBig: ['상대가 크게 먹는다', [['hw', { n: ['slap1'], v: .7, r: .9 }], ['hw', { n: ['slap3'], v: .6, r: 1.05, at: .08 }], ['hw', { n: ['sweep2'], v: .4, r: .9, at: .22 }]]],
    oppPpeok: ['상대가 뻑을 낸다', [['hw', { n: ['thud'], v: .6, r: .72 }]]],
    oppBomb: ['상대의 폭탄', [['hw', { n: ['slap1'], v: .7, r: .86 }], ['hw', { n: ['slap3'], v: .7, r: .94, at: .06 }], ['hw', { n: ['slap4'], v: .7, r: 1.02, at: .12 }], ['hw', { n: ['thud'], v: .8, r: .55, at: .2 }]]],
    robbed: ['내 패를 뺏긴다, 쓱 빠지고 툭', [['hw', { n: ['sweep2'], v: .6, r: 1.3 }], ['pluck', { f: 196, g: .1, at: .04, dur: .22 }]]],
    bak: ['박을 씌운다, 탁 쿠웅 뒤에 엽전이 세 번', [['hw', { n: ['slap2'], v: 1, r: .8 }], ['hw', { n: ['slap3'], at: .16, v: 1, r: .92 }], ['hw', { n: ['thud'], at: .16, v: 1, r: .6 }], ['hw', { n: ['coin1'], at: .34, v: .9 }], ['hw', { n: ['coin2'], at: .6, v: .7 }], ['hw', { n: ['coin1'], at: .82, v: .8, r: 1.1 }]]],
    bakMe: ['박을 쓴다, 내려앉고 두 번 쓸려 나간다', [['hw', { n: ['thud'], v: 1, r: .6 }], ['hw', { n: ['sweep1'], at: .2, v: .7, r: .85 }], ['hw', { n: ['sweep2'], at: .6, v: .6, r: .75 }], ['pluck', { f: 196, g: .12, at: .2, dur: .5 }]]],
    go3: ['세 번째 고(두 배), 탁 탁 쾅, 치솟다 딱', [['hw', { n: ['slap1'], v: .7, r: .9 }], ['hw', { n: ['slap4'], at: .14, v: .85, r: .95 }], ['hw', { n: ['slap2'], at: .26, v: 1, r: .8 }], ['hw', { n: ['thud'], at: .26, v: 1, r: .6 }], ['hw', { n: ['slap3'], at: .56, v: 1, r: 1.15 }], ['hw', { n: ['coin1'], at: .6, v: .8 }]]],
    chen: ['육진 석 장, 묵은 종이 두 번 울리고 쿵', [['pluck', { f: 196, g: .2, dur: .34 }], ['pluck', { f: 262, g: .22, at: .33, dur: .34 }], ['hw', { n: ['slap2'], at: .66, v: 1, r: .8 }], ['hw', { n: ['thud'], at: .66, v: .9, r: .7 }], ['hw', { n: ['coin1'], at: .76, v: .85 }]]],
    quizOk: ['판 시작 문답을 맞힘, 톡 짤랑', [['hw', { n: ['tap2'], v: .8, r: 1.2 }], ['hw', { n: ['coin2'], at: .08, v: .7, r: 1.15 }]]],
  },
};

// 천기 물레의 물레는 도는 내내 손에 온다. 게임에서는 물레가 돈 각도를 따라 딸깍(JU.FEEL)과 구르는 결(ROLL)이 하나씩 울린다. 여기서는 한 칸 치를 이어 놓고 듣는다(첫 해의 빠르기 = 한 칸에 1초)
const CELL = 1000;
for (const k of ['A', 'C', 'B']) { const { n, score } = ROLL[k]; NEW.mulle['tick' + k] = NEW.mulle['tick' + k].concat(...[...Array(n - 1)].map((_, j) => GR.shift(score, (j + 1) * CELL / n, .55 + .45 * (j + 1) / (n - 1)))); }
// 이름표(JU.FEEL)에 없이 자리로 불리는 것: 하늘 여섯 · 물 다섯 · 못 다섯. [이름, 소리, 알갱이의 소리]
const place = (g, id, names, list) => list.forEach((q, i) => { NEW[g][id + i] = q.score; EV[g][id + i] = [names[i], q.snd, { tone: q.tone, g: q.g }]; });
place('mulle', 'sky', ['풍: 바람이 가지를 턴다', '열: 숯불이 달아오른다', '습: 이슬비', '화: 우르르 번쩍', '조: 마른 잎', '한: 덜덜 떨다 우박'], SKY);
place('mulgil', 'shu', ['정: 솟아 똑 똑', '형: 졸졸 이슬비', '수: 소나기로 쏟아진다', '경: 왼손에서 오른손으로', '합: 너울지며 든다'], SHU);
place('mulgil', 'pond', ['목의 못: 휘었다 톡 튼다', '화의 못: 타닥타닥', '토의 못: 툭 내려앉는다', '금의 못: 쨍 운다', '수의 못: 똑 똑 흐른다'], PHASE);

// ---------- 게임 열두 개 ----------
// use 그 게임이 부르는 함께 쓰는 떨림(제 떨림은 NEW[id] 전부) · play 한 장면 [언제 ms, 이름, 세기 곱]
const GAMES = [
  { id: 'hwatu', name: '약령시 화투', use: [], play: [[0, 'deal'], [1500, 'pick'], [2000, 'slap'], [2700, 'take'], [3500, 'flip'], [4200, 'opp'], [4900, 'big'], [6000, 'ask'], [6700, 'go'], [7700, 'win'], [8700, 'jjok'], [9400, 'ppeok'], [10300, 'eat'], [11500, 'bomb']] },
  { id: 'danro', name: '단로', use: ['tap', 'press', 'bell', 'page', 'deny', 'wrong', 'coin', 'tick', 'rim', 'drum', 'gong', 'forge', 'fizz', 'lose'], play: [[0, 'drum', .7], [160, 'bell', .8], [1000, 'tap'], [1400, 'tap'], [1900, 'forge'], [3300, 'page'], [3900, 'coin'], [3975, 'coin'], [4050, 'coin'], [4900, 'tap'], [5300, 'fizz'], [5700, 'wrong'], [6800, 'gong']] },
  { id: 'mulle', name: '천기 물레', use: ['tap', 'press', 'page', 'deny', 'coin', 'tick', 'drum', 'gong', 'good', 'snap', 'brake', 'lose'], play: [[0, 'drum', .6], [500, 'tickA'], [560, 'tickB'], [1500, 'brake'], [1560, 'tickB'], [2560, 'brake'], [2700, 'tickC'], [3560, 'brake'], [3900, 'sky2'], [5700, 'tap'], [6000, 'good'], [6300, 'coin'], [7200, 'gong']] },
  { id: 'gogae', name: '진단 스무고개', use: ['tap', 'press', 'bell', 'page', 'brush', 'slide', 'deny', 'stamp', 'stampBad', 'coin', 'tick', 'rim', 'drum', 'gong', 'lose'], play: [[0, 'bell'], [800, 'press'], [900, 'tap'], [1050, 'tap'], [1200, 'tap'], [2000, 'press'], [2060, 'brush'], [2900, 'tap'], [3500, 'slide'], [4400, 'stamp'], [5300, 'coin'], [5500, 'coin'], [5700, 'coin'], [6400, 'gong']] },
  { id: 'geomsu', name: '처방전 검수대', use: ['tap', 'press', 'bell', 'page', 'deny', 'stamp', 'wrong', 'coin', 'tick', 'rim', 'drum', 'gong', 'good', 'lose'], play: [[0, 'drum'], [700, 'bell'], [1200, 'page'], [1900, 'tap'], [2400, 'tap'], [3000, 'stamp'], [3800, 'good'], [4700, 'bell'], [5200, 'page'], [6000, 'stamp'], [6300, 'wrong'], [7300, 'coin'], [7500, 'coin']] },
  { id: 'jaepan', name: '원님 재판', use: ['tap', 'press', 'page', 'deny', 'stamp', 'wrong', 'coin', 'tick', 'rim', 'drum', 'gong', 'fan', 'lose'], play: [[0, 'drum'], [900, 'page'], [1600, 'drum', .8], [1760, 'drum', .55], [2700, 'fan'], [3500, 'press'], [4300, 'drum', .8], [4700, 'drum'], [5500, 'stamp'], [6400, 'wrong'], [7400, 'gong']] },
  { id: 'munjigi', name: '문과 문지기', use: ['tap', 'press', 'page', 'deny', 'stamp', 'coin', 'tick', 'rim', 'drum', 'gong', 'good', 'lose'], play: [[0, 'heart'], [700, 'clash'], [1500, 'calm'], [3900, 'race'], [6200, 'unmask'], [7000, 'pin'], [7350, 'pin'], [7700, 'pin'], [8200, 'unlock'], [8600, 'door'], [9700, 'foot']] },
  { id: 'jinbeop', name: '사암진법', use: ['tap', 'press', 'bell', 'page', 'slide', 'stamp', 'tick', 'rim', 'drum', 'fan', 'snap', 'lose'], play: [[0, 'drum', .8], [700, 'bu'], [1300, 'bu'], [1900, 'xi'], [2500, 'xi'], [3100, 'form'], [4000, 'push'], [4500, 'bump'], [5300, 'heoHit'], [5900, 'silHit'], [6600, 'dark'], [7900, 'dawn']] },
  { id: 'guri', name: '구리 사람', use: ['tap', 'press', 'bell', 'page', 'stamp', 'tick', 'fan', 'lose'], play: [[0, 'bell'], [700, 'bu'], [1400, 'xi'], [2200, 'valve'], [2600, 'flow'], [3900, 'scratch'], [4500, 'valve'], [4900, 'dry'], [5500, 'scratch'], [6300, 'bent'], [7200, 'jets']] },
  { id: 'mulgil', name: '열두 물길', use: ['tap', 'press', 'bell', 'page', 'stamp', 'tick', 'lose'], play: [[0, 'take'], [500, 'lift'], [800, 'set'], [930, 'shu0'], [1900, 'lift'], [2200, 'set'], [2330, 'shu1'], [3300, 'lift'], [3600, 'set'], [3730, 'shu2'], [4800, 'lift'], [5100, 'set'], [5230, 'shu3'], [6400, 'lift'], [6700, 'set'], [6830, 'sea'], [8900, 'dam'], [9900, 'gate']] },
  { id: 'hwalja', name: '살아 있는 활자', use: ['tap', 'press', 'bell', 'page', 'wrong', 'tick', 'gong', 'good', 'stamp'], play: [[0, 'step'], [260, 'step'], [520, 'push'], [1000, 'push'], [1600, 'boil'], [2300, 'step'], [2300, 'pulse'], [2800, 'pulse'], [3300, 'hop'], [3900, 'gulp'], [4700, 'odd'], [5400, 'dark'], [6500, 'leak'], [7500, 'print']] },
  { id: 'maek', name: '二十八脈', use: [], pulses: ['浮', '沈', '滑', '弦', '緊', '洪'] },
];
