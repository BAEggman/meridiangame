// 규칙만 불러온다(화면 없이)
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
module.exports = (...more) => {
  const c = { console, Math }; vm.createContext(c);
  const src = [execFileSync('python3', ['-I', path.join(__dirname, '../build.py'), '--data'], { encoding: 'utf8' })].concat(['core.js', ...more].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'))).join('\n');
  vm.runInContext(src + '\nglobalThis.SAAM = SAAM; globalThis.CORE = CORE; globalThis.KD = typeof KD === "undefined" ? null : KD;', c); return c;
};
