// 규칙과 몸만 불러온다(화면 없이). 여러 검사가 함께 쓴다
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = (files = ['data.js', 'core.js', 'body.js']) => { const c = { console, Math }; vm.createContext(c); const src = files.map(f => path.join(__dirname, '../src', f)).filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n'); vm.runInContext(src + '\nglobalThis.DATA = DATA; globalThis.CORE = typeof CORE === "undefined" ? null : CORE; globalThis.BODY = typeof BODY === "undefined" ? null : BODY;', c); return c; };
