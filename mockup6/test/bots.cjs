// 가상으로 쳐 보는 사람 넷. node test/bots.cjs [판 수] — 통과(70%)가 아는 만큼 갈리는지 본다
const { CORE } = require('./load.cjs')(), N = +process.argv[2] || 40, { Game, RX, role, rnd } = CORE;
// 손이 고르지 않은 정도(초)는 모두 같게 두고 아는 것만 다르게 한다
const WHO = {
  '아무 때나 아무 손': (q, r) => r() < .5 ? (r() < .5 ? 'L' : 'R') : '',
  '색만 봄': (q, r) => q.kind === 'B' ? 'B' : q.bar.type === 'rx' ? (q.bar.lv === 0 ? q.kind : r() < .5 ? (r() < .5 ? 'L' : 'R') : '') : q.kind === 'A' || (q.kind === '-' && q.bar.type === 'line') ? 'A' : q.kind,
  '장단만 앎': (q, r) => q.kind === 'B' ? 'B' : q.bar.type === 'rx' ? (q.bar.lv < 3 ? q.kind : r() < .5 ? (r() < .5 ? 'L' : 'R') : '') : q.bar.type === 'line' ? 'A' : q.kind,
  '이름까지 앎': (q, r) => r() < .03 ? (q.kind === 'L' ? 'R' : 'L') : q.kind,
};
const play = (id, f, seed, mem) => { const G = Game(id, { seed, mem }), r = rnd(seed * 7 + 1), g = () => (r() + r() + r() - 1.5) * .05, act = []; for (const q of G.notes) { const h = f(q, r); if (h && h !== '-') for (const k of h === 'B' ? ['L', 'R'] : [h === 'A' ? 'L' : h]) act.push([q.t + g(), k]); } act.sort((a, b) => a[0] - b[0]); for (const [t, h] of act) { G.tick(t); G.hit(h, t); G.take(); } G.tick(G.len + 1); G.take(); return G; };
const rows = []; for (const [name, f] of Object.entries(WHO)) { const o = [name]; for (const s of CORE.STAGES) { let pass = 0, sum = 0; for (let i = 0; i < N; i++) { const G = play(s.id, f, i + 1, {}); pass += G.stars() > 0; sum += Math.max(0, G.rate()); } o.push(`${Math.round(sum / N * 100)}% (${Math.round(pass / N * 100)})`); } rows.push(o); }
console.log(['', ...CORE.STAGES.map(s => s.name)].join(' | ')); rows.forEach(r => console.log(r.join(' | ')));
// 되풀이해서 치면 같은 판이 어려워진다: 장단만 아는 사람과 이름까지 아는 사람의 정격 다섯 번
for (const name of ['장단만 앎', '이름까지 앎']) { let line = []; const sums = [0, 0, 0, 0, 0]; for (let i = 0; i < N; i++) { let mem = {}; for (let k = 0; k < 5; k++) { const G = play('jg', WHO[name], i * 9 + k + 1, mem); mem = Object.assign({}, G.mem); sums[k] += G.rate(); } } console.log(`정격을 다섯 번 이어서 · ${name}: ` + sums.map(x => Math.round(x / N * 100) + '%').join(' → ')); }
