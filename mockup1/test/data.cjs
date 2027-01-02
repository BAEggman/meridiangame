// 핵심 구절이 원문의 잇단 조각인지 · 독음 글자 수가 맞는지 · 책 이름이 자료와 같은지 본다
const fs = require('fs'), path = require('path'), vm = require('vm');
const D = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../../games') + '/munjigi/data.json', 'utf8'));
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/keys.js'), 'utf8') + ';this.KEY=KEY;this.BOOKROW=BOOKROW;', ctx);
let bad = 0, n = 0; const no = m => { bad++; console.log('✗', m); };
D.claims.forEach(c => {
  const k = ctx.KEY[c.id]; n++; if (!k) return no('없음 ' + c.id);
  const ln = c.lines[k.l], H = ln.c.filter(x => x.length > 1).map(x => x[0]).join(''), R = ln.c.filter(x => x.length > 1).map(x => x[1]);
  const h = k.han.replace(/\//g, ''), r = k.ko.replace(/\//g, ''), at = H.indexOf(h);
  if (at < 0) return no(c.id + ' 원문에 없음 ' + h + ' / ' + H);
  if (Array.from(r).length !== Array.from(h).length) no(c.id + ' 독음 수');
  k.han.split('/').forEach((x, i) => { if (Array.from(x).length !== Array.from(k.ko.split('/')[i]).length) no(c.id + ' 줄 ' + x); });
  const want = R.slice(at, at + Array.from(h).length).join(''); if (want !== r) no(c.id + ' 독음 다름 ' + want + ' ≠ ' + r);
  const b = ln.book; if (b) { const w = ctx.BOOKROW[b]; if (!w && b !== '中藏經') no('책 ' + b); else if (w) { const bh = w[0].replace(/\//g, ''), bk = w[1].replace(/\//g, ''); if (!b.replace(/ /g, '').endsWith(bh)) no('책 글 ' + b); if (!ln.bko.replace(/ /g, '').endsWith(bk)) no('책 독음 ' + ln.bko + ' ' + bk); } }
  console.log(c.id.padEnd(8), h, r, '|', k.m, '|', b || '(책 없음)');
});
console.log(n, '학설 ·', bad, '틀림'); process.exit(bad ? 1 : 0);
