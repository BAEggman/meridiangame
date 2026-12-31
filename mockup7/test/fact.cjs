// 내용 대조: 다이얼의 오수혈 예순 · 독음 · 오행이 저장소의 사암 표(games/kit/saam.json)와 같은가, 표끼리 서로 어긋나지 않는가, 화면에 나올 한자마다 독음이 있는가
const path = require('path'), { DATA, CORE } = require('./load.cjs')(), { MER, SU, TK, SET, COND, POST } = DATA, S = require(path.resolve(__dirname, '../../games/kit/saam.json')); let n = 0; const bad = [], eq = (a, b, m) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(`${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); };
const at = h => MER.findIndex(m => m.han === h), of = (t, x) => COND.find(c => c.id === x).set.map(i => MER[i].han).join('');
S.mer.forEach(m => m.pts.forEach((p, k) => { const q = S.pts[p], i = at(m.han); eq(SU[i][k], [q.han, q.ko], '오수혈 ' + m.han); eq(DATA.elOf(i, k)[0], S.el[q.el], '오행 ' + q.han); })); eq(S.mer.length, 12, '열두 경');
// 陰經은 原 = 兪, 郄穴 · 絡穴 · 募穴은 서로 다른 열둘
MER.forEach(m => { if (m.yin) eq(TK[m.i][0], SU[m.i][2], '原 = 兪 ' + m.han); else n++; }); [0, 1, 2, 3].forEach(k => eq(new Set(MER.map(m => TK[m.i][k][0])).size, 12, '겹치는 혈 ' + k));
// 유주: 열둘이 한 바퀴, 짝은 서로 짝, 走向과 끝나는 자리가 맞는다
MER.forEach(m => { eq(MER[m.next].prev, m.i, '앞뒤 ' + m.han); eq(MER[m.pair].pair, m.i, '표리 ' + m.han); eq(MER[m.pair].yin, !m.yin, '표리는 음과 양 ' + m.han); eq(POST[m.i].area, m.col, '끝나는 데 ' + m.han); eq(MER[m.pair].hand, m.hand, '표리는 같은 손발 ' + m.han); }); eq(MER.map(m => m.han).join(''), '肺大腸胃脾心小腸膀胱腎心包三焦膽肝', '유주 차례'); eq(MER.map(m => m.hour).join(''), '寅卯辰巳午未申酉戌亥子丑', '때');
// 팔맥교회혈은 絡穴 넷(公孫 內關 外關 列缺)을, 하합혈은 胃 · 膀胱 · 膽의 合穴을 다시 쓴다
[['公孫', '脾'], ['內關', '心包'], ['外關', '三焦'], ['列缺', '肺']].forEach(([p, m]) => { eq(TK[at(m)][1][0], p, '絡 ' + m); eq(SET.gyo.list.some(r => r[2] === p), true, '교회 ' + p); }); [['胃', '胃'], ['膀胱', '膀胱'], ['膽', '膽']].forEach(([h, m]) => eq(SET.hap.list.find(r => r[0] === h)[2], SU[at(m)][4][0], '하합 ' + h));
eq(SET.hui.list.map(r => r[0] + r[2]).join(' '), '臟章門 腑中脘 氣膻中 血膈兪 筋陽陵泉 脈太淵 骨大杼 髓絶骨', '팔회혈'); eq([of('', 'gb0'), of('', 'gb1'), of('', 'gb2')], ['大腸胃', '小腸膀胱心包肝', '肺脾心腎三焦膽'], '氣血多少');
// 한자마다 독음: READ 에 있고 글자 수가 같다
const read = new Map(DATA.READ.map(([h, k]) => [h.replace(/\s/g, ''), k.replace(/\s/g, '')])); read.forEach((k, h) => { n++; if (Array.from(h).filter(c => c >= '㐀').length !== Array.from(k).filter(c => /[가-힣]/.test(c)).length) bad.push(`독음 글자 수 ${h} ${k}`); }); [...SU.flat(), ...TK.flat(), ...Object.values(SET).flatMap(s => s.list.flatMap(r => [[r[0], r[1]], [r[2], r[3]]]))].forEach(([h, k]) => eq(read.get(h), k, '독음 ' + h)); void CORE;
console.log(bad.length ? '✗ ' + bad.join('\n✗ ') : `✓ 내용 ${n}가지 맞음`); process.exit(bad.length ? 1 : 0);
