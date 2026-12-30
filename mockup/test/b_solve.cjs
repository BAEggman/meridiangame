// 글도깨비의 밤 첫 사건: 학설을 하나도 모르는 이가 화면의 굵은 말끼리만 견주어도 답이 하나로 정해지는가. 글이 자료(원문 · 뜻)와 어긋나지 않는가.   node test/b_solve.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const C = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/b_case.js'), 'utf8') + ';GC'), D = JSON.parse(fs.readFileSync(path.join(__dirname, '../../games/munjigi/data.json'), 'utf8'));
let n = 0, bad = 0; const ok = (t, c, x) => { n++; if (!c) { bad++; console.log('✗', t, x === undefined ? '' : JSON.stringify(x)); } };
const bold = t => (t.match(/\*([^*]+)\*/g) || []).map(x => x.slice(1, -1)), sp = t => t.replace(/[\s.,]/g, ''), LIVE = ['gyu', 'ubak', 'nan', 'jo'], BK = Object.keys(C.books);
// 책을 펴면 보이는 뜻: 자료에서 그대로 온다(여러 줄 가운데 어느 줄인지는 keys.js 의 l)
const KEY = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/keys.js'), 'utf8') + ';KEY');
const page = {}; BK.forEach(b => { page[b] = C.books[b].ids.map(id => { const c = D.claims.find(c => c.id === id); return c ? c.lines[KEY[id].l].mean : ''; }); });
BK.forEach(b => { const txt = page[b].join(' '); ok(`${b}: 자료에서 뜻을 찾음`, !!txt, C.books[b].ids); C.books[b].mark.forEach(m => ok(`${b}: 굵은 말 「${m}」이 자료의 뜻에 있음`, txt.includes(m), txt)); });
// 그림에서 본 것의 굵은 말 ↔ 책의 굵은 말
const meets = (a, b) => a.some(x => b.some(y => sp(x).includes(sp(y)) || sp(y).includes(sp(x)))), books = k => BK.filter(b => meets(bold(C.see[k].see), C.books[b].mark));
['jo', 'ubak', 'gyu'].forEach(k => { const r = books(k); ok(`${k}: 굵은 말이 맞는 책은 제 책 하나`, r.length === 1 && r[0] === k, r); });
// 셋째 문장: 꿀이 쏟아진 쪽을 命門이라 적은 책은 하나, 그 도깨비가 기댄 쪽은 다르다
const gateOf = b => { const t = page[b][0], m = t.match(/(왼쪽|오른쪽)[^,.]*명문/); return m ? m[1] : null; }, side = t => bold(t).find(x => /왼쪽|오른쪽/.test(x));
const honey = side(C.see.bed.see), lean = side(C.see.nan.see), who = BK.filter(b => gateOf(b) === honey), PL = { 왼쪽: 'L', 오른쪽: 'R' };
ok('꿀이 쏟아진 쪽을 命門이라 적은 책이 하나', who.length === 1, who); ok('그 도깨비는 다른 쪽에 기대어 있다', lean && lean !== honey, [lean, honey]); const s3 = C.q[2].slot; ok('셋째 문장의 답 = 그 책 · 그 쪽 · 기댄 쪽', s3[0].name === who[0] && s3[1].place === PL[honey] && s3[2].place === PL[lean], s3);
ok('다른 셋은 제자리에서 잔다(말로 가려낸다)', ['jo', 'ubak', 'gyu'].every(k => books(k)[0] === k && !gateOf(k)), 0); ok('도깨비의 말도 그림과 같은 쪽을 댄다', side(C.see.nan.say) === lean && side(C.see.jo.say) === honey, [C.see.nan.say, C.see.jo.say]);
// 문장의 틀
C.q.forEach((q, i) => { ok(`${i + 1}째 문장: 빈칸 수와 답 수가 같음`, (q.text.match(/\[\d\]/g) || []).length === q.slot.length, q.text); q.slot.forEach(s => { if (s.name) ok('이름은 책 가운데 있음', BK.includes(s.name), s); if (s.place) ok('자리는 고를 것 가운데 있음', !!C.place[s.place], s); if (s.of) ok('얼굴이 문장에 그려짐', q.text.includes(`{${s.of}}`), q.text); }); });
ok('넷 모두 한 번씩 답이 된다', JSON.stringify(C.q.flatMap(q => q.slot.filter(s => s.name).map(s => s.name)).sort()) === JSON.stringify(BK.slice().sort()), 0);
LIVE.forEach(k => bold(C.dark.q[k]).forEach(m => ok(`떠올리기 ${k}: 「${m}」이 책의 굵은 말과 맞음`, meets([m], C.books[k].mark), C.books[k].mark)));
// 아무렇게나 넣어도 셋째 문장의 답은 하나인가(규칙: 꿀 = 제자리 · 제자리 ≠ 기댄 자리)
const PS = Object.keys(C.place), at = { jo: 'M', ubak: 'LR', gyu: 'S', nan: 'L' }, gate = { jo: 'M', ubak: 'LR', gyu: 'S', nan: 'R' }, sols = []; BK.forEach(b => PS.forEach(x => PS.forEach(y => { if (gate[b] === x && at[b] === y && x !== y && x === PL[honey]) sols.push([b, x, y]); }))); ok('셋째 문장에 맞는 답이 하나', sols.length === 1 && sols[0].join() === s3.map(s => s.name || s.place).join(), sols);
console.log(`${n - bad} / ${n} 맞음`); process.exit(bad ? 1 : 0);
