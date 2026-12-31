// 혈이 경락의 어디쯤인가(0 = 起穴 · 1 = 止穴)를 body.js 의 길에서 재어 data.js 의 AT 에 적는다: node test/where.cjs --write
const fs = require('fs'), path = require('path'), { DATA, BODY } = require('./load.cjs')(), f = path.join(__dirname, '../src/data.js');
const at = Object.values(DATA.P).map(p => `${p.n}: ${+BODY.lines[p.m].at[p.n].toFixed(3)}`), src = fs.readFileSync(f, 'utf8'), out = src.replace(/const AT = .*?;\n/s, `const AT = { ${at.join(', ')} };\n`);
if (process.argv.includes('--write')) { fs.writeFileSync(f, out); console.log('적음', at.length); } else { const same = out === src; console.log(same ? '맞음' : '어긋남: --write 로 다시 적으세요'); process.exit(same ? 0 : 1); }
