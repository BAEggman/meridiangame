// 28맥 연습장의 맥 값과 한의카드 2.7.0(손끝 단서)의 맥 값이 같은지 본다.   node test/values.cjs
// 한의카드의 맥 패는 이 연습장의 값(맥마다 깊이 네 칸의 모양 · 빠르기 · 쉼 무늬 · 모양 표 · 깊이 경계)을 그대로 쓴다.
// 한쪽 값을 손보면 다른 쪽도 함께 고쳐야 한다.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const page = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const hub = fs.readFileSync(path.join(__dirname, '../../../cards/index.html'), 'utf8');
// 글 속의 `start` 뒤에 오는 첫 배열이나 객체를 값으로 읽는다
function literal(src, start, open, close) {
  const a = src.indexOf(start); assert(a >= 0, start + ' 을 못 찾음');
  let i = src.indexOf(open, a), d = 0, j = i;
  for (; j < src.length; j++) { if (src[j] === open) d++; else if (src[j] === close && !--d) break; }
  return vm.runInNewContext('(' + src.slice(i, j + 1) + ')', Object.create(null), { timeout: 2000 });
}
const data = literal(page, 'const data=', '[', ']'), repeat = literal(page, 'const repeat=', '[', ']'), shapes = literal(page, 'const shapes=', '{', '}'), cuts = literal(page, ',cuts=', '[', ']');
const TP = literal(hub, 'const TP=', '{', '}');
const same = (a, b, why) => assert.equal(JSON.stringify(a), JSON.stringify(b), why);
const sorted = o => Object.keys(o).sort().map(k => [k, o[k]]);

assert.equal(data.length, 28, '맥은 스물여덟');
assert.equal(new Set(data.map(r => r[0])).size, 28, '맥 이름이 겹치지 않는다');
for (const r of data) {
  assert.equal(r.length, 13, r[0] + ' 줄의 칸 수');
  assert(data.some(x => x[0] === r[10]), r[0] + ' 의 짝맥 ' + r[10] + ' 이 표에 있다');
  assert.equal(r[3].length, 4, r[0] + ' 깊이 네 칸');
  for (const ch of r[3]) assert(ch === '-' || shapes[ch], r[0] + ' 의 모양 ' + ch + ' 가 모양 표에 있다');
  assert(repeat[r[5]], r[0] + ' 의 쉼 무늬');
}
// 한의카드 쪽 표는 맥 이름 → [깊이 네 칸, 빠르기, 쉼 무늬]
same(sorted(Object.fromEntries(data.map(r => [r[0], [r[3], r[4], r[5]]]))), sorted(TP.table), '맥마다 깊이 · 빠르기 · 쉼 무늬');
same(repeat, TP.repeat, '쉼 무늬');
same(sorted(shapes), sorted(TP.shapes), '모양 표');
same(cuts, TP.cuts, '깊이 경계');
console.log('values ok · 맥 28 · 모양 ' + Object.keys(shapes).length + ' · 한의카드 2.7.0 의 값과 같음');
