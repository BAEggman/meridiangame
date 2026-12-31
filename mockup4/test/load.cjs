// 규칙만 불러온다(화면 없이)
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = () => { const c = { console, Math, Date }; vm.createContext(c); const data = fs.readFileSync(path.join(__dirname, '../../games/kit/saam.json'), 'utf8'); vm.runInContext('const DATA = ' + data + ';\n' + fs.readFileSync(path.join(__dirname, '../src/core.js'), 'utf8') + '\nglobalThis.JB = JB; globalThis.DATA = DATA;', c); return c; };
