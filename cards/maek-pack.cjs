// 28맥 패 묶음을 28맥 연습장(games/maek/index.html)의 표에서 뽑는다.
//   node cards/maek-pack.cjs            뽑은 것을 요약해 보여 준다
//   node cards/maek-pack.cjs --json     뽑은 것을 그대로 찍는다
//   node cards/maek-pack.cjs --write    cards/index.html 의 `const MAEK=…;` 한 줄을 바꿔 쓴다
// 글자는 손으로 다시 치지 않는다. 패의 이름 · 主病 · 짝맥 · 풀이는 모두 연습장의 표에서 오고,
// 여기서 정하는 것은 「무엇을 무엇과 잇는가」의 규칙과 물음의 틀, 묶음의 안내 한 줄뿐이다.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const PAGE = path.join(__dirname, '../games/maek/index.html'), HUB = path.join(__dirname, 'index.html');

// 글 속의 `start` 뒤에 오는 첫 배열을 값으로 읽는다
function literal(src, start) {
  const a = src.indexOf(start); if (a < 0) throw new Error(start + ' 을 못 찾음');
  let i = src.indexOf('[', a), d = 0, j = i;
  for (; j < src.length; j++) { if (src[j] === '[') d++; else if (src[j] === ']' && !--d) break; }
  return vm.runInNewContext('(' + src.slice(i, j + 1) + ')', Object.create(null), { timeout: 2000 });
}

// 연습장의 표: 맥 스물여덟 줄, 계열 여섯, 깊이 칸 이름, 五行으로 잇는 다섯 맥
function table(page = fs.readFileSync(PAGE, 'utf8')) {
  const rows = literal(page, 'const data=').map(([han, ko, group, depth, rate, pattern, reach, meaning, cue, clinic, peer, diff]) => ({ han, ko, group, depth, rate, pattern, reach, meaning, cue, clinic, peer, diff }));
  return { rows, family: literal(page, 'const family='), bands: literal(page, ',bands='), five: literal(page, "$('five').innerHTML=") };
}

function build(page) {
  const { rows, family, bands, five } = table(page);
  const cards = [], links = [], at = new Map();
  const card = (han, ko, kind) => { const k = kind + '/' + han; if (!at.has(k)) { at.set(k, cards.length); cards.push([han, ko, kind]); } return at.get(k); };
  const KIND = { organ: 0, ills: 1, family: 2, peer: 3, rate: 4, depth: 5 };
  const link = (a, b, t) => { if (!links.some(l => l[2] === t && (l[0] === a && l[1] === b || t !== KIND.rate && l[0] === b && l[1] === a))) links.push([a, b, t]); };

  // 패 ① 맥 스물여덟. 갈래 글자는 모두 「맥」: 계열을 패의 딱지로 미리 알려 주지 않는다.
  for (const r of rows) r.id = card(r.han + '脈', r.ko + '맥', '맥');
  const pulse = han => { const r = rows.find(x => x.han === han); if (!r) throw new Error('표에 없는 맥: ' + han); return r; };

  // 패 ② 主病. 표의 「表證 표증 · 虛證 허증」 꼴에서 한자와 읽기가 짝지어진 낱말만 패로 삼는다
  // (「평인에서도 가능」처럼 한자로 시작하지 않는 말은 건너뛰고, 「裏實 이실 등과 함께 감별」은 앞의 두 낱말만).
  for (const r of rows) {
    r.ills = [];
    for (const item of r.clinic.split(' · ')) {
      const m = item.match(/^([\u4e00-\u9fff]+) ([가-힣]+)(?: |$)/); if (!m) continue;
      r.ills.push(m[1]); link(r.id, card(m[1], m[2], '주병'), KIND.ills);
    }
    if (!r.ills.length) throw new Error(r.han + ' 의 主病을 못 읽음: ' + r.clinic);
  }

  // 연결: 계열. 여섯 계열의 머리 맥(浮 沈 遲 數 虛 實)과 그 계열의 맥
  const heads = family.map(f => pulse(f[0]));
  for (const r of rows) if (heads[r.group] !== r) link(r.id, heads[r.group].id, KIND.family);
  // 연결: 감별. 표의 짝맥
  for (const r of rows) link(r.id, pulse(r.peer).id, KIND.peer);
  // 연결: 빠르기(차례가 있다: 느린 맥 → 빠른 맥). 遲 · 數 계열에서 박이 고르고(쉼 무늬 0) 세 자리에 다 짚이며
  // 빠르기가 바탕(75)과 다른 맥을 느린 것부터 줄 세운다: 遲 → 緩 → 數 → 疾
  const base = rows.map(r => r.rate).sort((a, b) => rows.filter(x => x.rate === b).length - rows.filter(x => x.rate === a).length)[0];
  const paced = rows.filter(r => (r.group === 2 || r.group === 3) && r.pattern === 0 && r.reach === 0 && r.rate !== base).sort((a, b) => a.rate - b.rate);
  for (let i = 1; i < paced.length; i++) link(paced[i - 1].id, paced[i].id, KIND.rate);
  // 연결: 깊이. 얕은 두 칸에서만 짚이는 맥은 浮(부취), 가장 얕은 칸에서 안 짚이는 맥은 沈(침취)
  const band = i => { const [han, ko] = bands[i].split(' '); return card(han, ko, '깊이'); };
  for (const r of rows) {
    if (r.depth[2] === '-' && r.depth[3] === '-') link(r.id, band(0), KIND.depth);
    else if (r.depth[0] === '-') link(r.id, band(2), KIND.depth);
  }
  // 연결: 오장. 연습장의 「五行으로 이어 보는 다섯 맥」
  for (const [element, organ, han] of five) link(pulse(han).id, card(organ, element, '오장'), KIND.organ);

  const kinds = ['오장', '주병', '계열', '감별', '빠르기', '깊이'];
  const demo = [at.get('주병/' + pulse('浮').ills[0]), pulse('浮').id, pulse('沈').id, at.get('주병/' + pulse('沈').ills[0])];
  const pack = { title: '二十八脈', cards, links, kinds, tip: '맥을 계열의 머리 맥 · 짝맥 · 主病에 이어. 빠르기만 느린 맥부터 차례로 놓아.', demo, scale: 1 };

  // 문항. 주제 셋, 맥마다 하나씩. 보기는 [물음, 답, 오답, 오답]
  const topics = ['二十八脈 · 모습', '二十八脈 · 主病', '二十八脈 · 감별'], bank = [];
  const name = r => r.han + '脈', other = (r, ok) => { const out = []; for (let k = 1; k < rows.length && out.length < 2; k++) { const x = rows[(rows.indexOf(r) + k * 5) % rows.length]; if (x !== r && ok(x) && !out.includes(x)) out.push(x); } if (out.length < 2) throw new Error(r.han + ' 의 오답을 못 고름'); return out; };
  const ask = (topic, q, r, right, wrong, note, src, warn = '') => bank.push([topic, q, right, note, src, warn, '', [q, right, ...wrong]]);
  for (const r of rows) {
    const mate = pulse(r.peer), kin = rows.filter(x => x.group === r.group && x !== r && x !== mate);
    const near = [mate, kin[(rows.indexOf(r)) % Math.max(1, kin.length)] || other(r, x => x !== mate)[0]];
    ask(0, '「' + r.cue + '」로 외우는 맥은?', r, name(r), near.map(name), r.ko + '맥   ' + r.meaning, '28맥 연습장 · 맥상');
  }
  const same = (a, b) => a.ills.length === b.ills.length && a.ills.every(x => b.ills.includes(x));
  for (const r of rows) {
    if (rows.some(x => x !== r && same(x, r))) throw new Error(r.han + ' 의 主病이 다른 맥과 같아 물음이 안 됨');
    const wrong = other(r, x => !x.ills.some(i => r.ills.includes(i)));
    ask(1, '主病이 ' + r.ills.join(' · ') + '인 맥은?', r, name(r), wrong.map(name), r.ko + '맥   ' + r.clinic, '28맥 연습장 · 主病', '主病은 28맥 연습장에 실린 대표 예야.');
  }
  for (const r of rows) {
    const mate = pulse(r.peer), wrong = other(r, x => x !== mate && pulse(x.peer) !== r);
    ask(2, name(r) + '과 짝지어 감별하는 맥은?', r, name(mate), wrong.map(name), r.diff, '28맥 연습장 · 감별');
  }
  return { pack, topics, bank };
}

// 뽑은 것이 규칙대로인지 본다. 종류마다 무엇과 무엇을 잇는지는 표(sheet)에 대어 본다
function check(m, sheet = table()) {
  const { cards, links, kinds, demo } = m.pack, bad = [];
  const say = (ok, why) => { if (!ok) bad.push(why); };
  const of = t => links.filter(l => l[2] === t), kind = i => cards[i][2], both = (t, a, b) => of(t).every(l => kind(l[0]) === a && kind(l[1]) === b);
  const pulses = sheet.rows.map(r => cards.findIndex(c => c[0] === r.han + '脈' && c[2] === '맥')), rate = i => sheet.rows[pulses.indexOf(i)].rate;
  say(cards.filter(c => c[2] === '맥').length === 28 && pulses.every(i => i >= 0), '맥 패가 표의 스물여덟과 다름');
  say(new Set(cards.map(c => c[0] + '/' + c[2])).size === cards.length, '같은 패가 두 번 나옴');
  say(kinds.length === 6, '연결 종류가 여섯이 아님');
  for (const [a, b, t] of links) say(cards[a] && cards[b] && a !== b && t >= 0 && t < 6, '잘못된 연결 ' + [a, b, t]);
  for (let t = 0; t < 6; t++) say(links.some(l => l[2] === t), kinds[t] + ' 연결이 하나도 없음');
  for (let i = 0; i < cards.length; i++) say(links.some(l => l[0] === i || l[1] === i), cards[i][0] + ' 패가 아무 데도 안 이어짐');
  say(kinds[0] === '오장' && both(0, '맥', '오장') && of(0).length === sheet.five.length, '오장: 다섯 맥과 다섯 장');
  say(kinds[1] === '주병' && both(1, '맥', '주병') && pulses.every(i => of(1).some(l => l[0] === i)), '주병: 맥마다 하나 이상');
  say(kinds[2] === '계열' && both(2, '맥', '맥') && of(2).length === 28 - sheet.family.length, '계열: 머리 맥이 아닌 맥마다 하나');
  say(kinds[3] === '감별' && both(3, '맥', '맥') && pulses.every(i => of(3).some(l => l[0] === i || l[1] === i)), '감별: 맥마다 짝');
  // 차례가 있는 종류는 게임에서 넷째 자리(4)다. 한 줄로 이어지고 느린 맥에서 빠른 맥으로 간다
  say(kinds[4] === '빠르기' && both(4, '맥', '맥') && of(4).length >= 2 && of(4).every(([a, b], n, all) => rate(a) < rate(b) && (!n || all[n - 1][1] === a)), '빠르기: 느린 맥부터 한 줄');
  say(kinds[5] === '깊이' && both(5, '맥', '깊이'), '깊이: 맥과 깊이 칸');
  for (let i = 1; i < demo.length; i++) say(links.some(l => l[0] === demo[i - 1] && l[1] === demo[i] || l[2] !== 4 && l[0] === demo[i] && l[1] === demo[i - 1]), '예시 패가 안 이어짐');
  say(demo.length >= 3 && demo.length <= 5, '예시 패는 셋에서 다섯 장');
  say(m.topics.length === 3 && m.topics.every((t, k) => m.bank.filter(q => q[0] === k).length === 28), '문항은 주제마다 맥 하나씩');
  for (const q of m.bank) say(q.length === 8 && q[7].length === 4 && new Set(q[7].slice(1)).size === 3 && q[7][1] === q[2] && m.topics[q[0]], '잘못된 문항 ' + q[1]);
  if (bad.length) throw new Error('28맥 패 묶음이 이상함:\n ' + bad.join('\n '));
  return m;
}

const line = m => 'const MAEK=' + JSON.stringify(m) + ';';
module.exports = { table, build, check, line, PAGE, HUB };

if (require.main === module) {
  const m = check(build()), how = process.argv[2];
  if (how === '--json') console.log(JSON.stringify(m, null, 1));
  else if (how === '--write') {
    const hub = fs.readFileSync(HUB, 'utf8'), old = hub.match(/^const MAEK=.*;$/m);
    if (!old) throw new Error('cards/index.html 에 `const MAEK=…;` 줄이 없음');
    if (old[0] === line(m)) console.log('그대로임');
    else { fs.writeFileSync(HUB, hub.replace(old[0], () => line(m))); console.log('cards/index.html 의 MAEK 줄을 바꿔 씀'); }
  } else {
    const { cards, links, kinds } = m.pack, n = k => cards.filter(c => c[2] === k).length;
    console.log('패 ' + cards.length + ' (맥 ' + n('맥') + ' · 주병 ' + n('주병') + ' · 오장 ' + n('오장') + ' · 깊이 ' + n('깊이') + ')');
    console.log('연결 ' + links.length + ' (' + kinds.map((k, t) => k + ' ' + links.filter(l => l[2] === t).length).join(' · ') + ')');
    console.log('문항 ' + m.bank.length + ' (' + m.topics.map((t, i) => t + ' ' + m.bank.filter(q => q[0] === i).length).join(' / ') + ')');
    for (let t = 0; t < 6; t++) console.log(' ' + kinds[t] + ': ' + links.filter(l => l[2] === t).map(([a, b]) => cards[a][0] + (t === 4 ? '→' : '·') + cards[b][0]).join('  '));
  }
}
