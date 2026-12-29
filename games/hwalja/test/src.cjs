// 규칙과 판이 든 파일을 읽는 차례: core · levels · text · levels2 · text2 · … (build.py 가 묶는 차례와 같아야 한다. core.test.cjs 가 견준다)
const fs = require('fs'), path = require('path');
const more = fs.readdirSync(path.resolve(__dirname, '../src')).map(f => (f.match(/^levels(\d+)\.js$/) || [])[1]).filter(Boolean).sort((a, b) => a - b);
module.exports = ['core', 'levels', 'text', ...more.flatMap(n => ['levels' + n, 'text' + n]), 'hard'];
