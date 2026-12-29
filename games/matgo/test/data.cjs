// 구절이 원문의 잇단 조각인지 · 독음이 맞는지 · 책 이름이 자료와 같은지 · 같은 편에서 두 학설이 같은 구절을 쓰지 않는지 본다
const fs = require('fs'), path = require('path'), vm = require('vm');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../../munjigi/data.json'), 'utf8')), ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/keys.js'), 'utf8') + ';this.KEY=KEY;this.BOOKROW=BOOKROW;', ctx);
let bad = 0, n = 0; const no = m => { bad++; console.log('✗', m); }, used = {};
D.claims.forEach(c => {
  const ks = ctx.KEY[c.id]; if (!ks || !ks.length) return no('구절 없음 ' + c.id);
  ks.forEach((k, i) => {
    n++; const ln = c.lines[k.l], W = ln.c.filter(x => x.length > 1), H = W.map(x => x[0]).join(''), at0 = c.id + '#' + i, h = k.han.replace(/\//g, ''), r = k.ko.replace(/\//g, ''), at = H.indexOf(h);
    if (at < 0) return no(at0 + ' 원문에 없음 ' + h + ' / ' + H);
    const a = k.han.split('/'), b = k.ko.split('/'); if (a.length > 3 || a.some(x => Array.from(x).length > 3)) no(at0 + ' 패에 안 들어가는 길이 ' + k.han);
    if (a.length !== b.length || a.some((x, j) => Array.from(x).length !== Array.from(b[j]).length)) no(at0 + ' 독음의 줄 ' + k.ko);
    const want = W.slice(at, at + Array.from(h).length).map(x => x[1]).join(''); if (want !== r) no(at0 + ' 독음 다름 ' + want + ' ≠ ' + r);
    const key = c.t + h; if (used[key] && used[key] !== c.id) no('같은 구절 ' + h + ' : ' + used[key] + ' / ' + c.id); used[key] = c.id;
    const bk = ln.book; if (bk) { const w = ctx.BOOKROW[bk]; if (!w && bk !== '中藏經') no('책 ' + bk); else if (w) { if (!bk.replace(/ /g, '').endsWith(w[0].replace(/\//g, ''))) no('책 글 ' + bk); if (!ln.bko.replace(/ /g, '').endsWith(w[1].replace(/\//g, ''))) no('책 독음 ' + ln.bko + ' ' + w[1]); } }
  });
});
if (Object.keys(ctx.KEY).length !== D.claims.length) no('학설 수');
console.log(`학설 ${D.claims.length} · 구절 ${n} · 틀림 ${bad}`); process.exit(bad ? 1 : 0);
