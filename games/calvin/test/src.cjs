/* 검사가 함께 쓰는 것: src 를 그대로 읽어 규칙만 꺼낸다 */
const fs = require('fs'), path = require('path'), S = path.join(__dirname, '..', 'src');
module.exports = new Function(['data.js', 'core.js'].map(f => fs.readFileSync(path.join(S, f), 'utf8')).join('\n') + '\nreturn { DATA, CORE };')();
