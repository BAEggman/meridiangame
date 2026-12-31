// 규칙만 불러온다(화면 없이). 여러 검사가 함께 쓴다. 처방 자료는 build.py 와 똑같이 ../games/kit/saam.json 에서 뽑는다
const fs = require('fs'), path = require('path'), vm = require('vm'), at = f => path.join(__dirname, '../src', f);
const J = JSON.parse(fs.readFileSync(path.join(__dirname, '../../games/kit/saam.json'), 'utf8'));
const P = i => [J.pts[i].han, J.pts[i].ko], yin = J.mer.filter(m => !m.yy);
exports.saam = { mer: yin.map(m => ({ id: m.id, han: m.han, ko: m.ko, el: m.el, pts: m.pts.map(P) })), rx: J.rx.filter(r => yin.some(m => m.id === r.m)).map(r => ({ m: r.m, g: r.g, bu: r.bu, xi: r.xi, p: r.p.map(P) })) };
exports.load = () => { const c = { console, Math }; vm.createContext(c); const src = [at('data.js'), at('core.js')].map(f => fs.readFileSync(f, 'utf8')).join('\n').replace('/*{{SAAM}}*/null', JSON.stringify(exports.saam)); vm.runInContext(src + '\nglobalThis.DATA = DATA; globalThis.CORE = CORE;', c); return c; };
