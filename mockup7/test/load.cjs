// 규칙만 불러온다(화면 없이). 여러 검사가 함께 쓴다
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = () => { const c = { console, Math }; vm.createContext(c); const src = ['data.js', 'core.js'].map(f => path.join(__dirname, '../src', f)).filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n'); vm.runInContext(src + '\nglobalThis.DATA = DATA; globalThis.CORE = typeof CORE === "undefined" ? null : CORE;', c); return c; };
