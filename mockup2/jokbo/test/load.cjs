// 규칙 · 자료를 node 에서 읽는다(저장소가 "type": "module" 이라 require 대신 vm 으로 돌린다)
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['data.js', 'core.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), { filename: f });
module.exports = { DATA: globalThis.DATA, CORE: globalThis.CORE };
