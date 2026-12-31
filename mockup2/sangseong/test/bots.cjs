// 가상 손: 도장 하나를 끝까지 치른다. node test/bots.cjs [도장] [판 수] 로 솜씨별 이긴 비율을 본다.
//   know: 줄을 알 확률(1 = 다 앎). 모르는 줄은 띄운 넷 가운데 아무거나 누른다. follow: 틀린 뒤 빛나는 기술을 따라 누르나.
//   wise: 전략(바꿔 내기 · 웅크림 틈 · 회복약 · 쉼터/샘)을 쓰나. 아니면 결만 맞춰 아무 기술이나.
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['data.js', 'core.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), { filename: f });      // 저장소가 type: module 이라 require 대신 그대로 돌린다
const DATA = globalThis.DATA, CORE = globalThis.CORE;
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

function decide(B, o) {
  const run = B.run, me = B.me(), l = B.obs(), it = B.intent(), team = run.team;
  const slot = l ? DATA.line(l.id).b : null, match = team.findIndex(m => m.b === slot && m.hp > 0);
  if (B.need === 'swap') { const i = match >= 0 ? match : team.map((m, i) => i).filter(i => team[i].hp > 0).sort((a, b) => team[b].hp - team[a].hp)[0]; return { t: 'swap', i }; }
  const P = B.panel();
  const know = o.know >= 1 || hash(o.seed + ':' + l.id) < o.know, glow = B.glow && B.glow.line === l.id;
  const pick = () => { if ((know || (glow && o.follow)) && B.pp(l.a) > 0) return l.a; const ok = P.keys.filter(m => B.pp(m) > 0); return ok.length ? ok[Math.floor(B.R() * ok.length)] : null; };
  if (!o.wise) {
    if (!P.on) return match >= 0 ? { t: 'swap', i: match } : { t: 'basic' };
    const m = pick(); return m ? { t: 'move', m } : { t: 'basic' };
  }
  const hurt = it.n, f = B.foe, kills = P.on && it.k !== 'guard' && f.hp <= CORE.TUNE.layer && (know || glow) && B.pp(l.a) > 0;
  if (!P.on) {      // 결이 다름: 맞는 정령이 버틸 만하면 바꿔 내고(새 상대 첫 턴이면 공짜), 아니면 들이받기
    if (match >= 0 && (B.free || it.k === 'guard' || it.k === 'shift' || team[match].hp > hurt)) return { t: 'swap', i: match };
    if (run.pots > 0 && me.hp <= hurt && me.hp + CORE.TUNE.potion > hurt) return { t: 'pot' };
    return match >= 0 ? { t: 'swap', i: match } : { t: 'basic' };
  }
  if (it.k === 'guard') { if (run.pots > 0 && me.max - me.hp >= CORE.TUNE.potion) return { t: 'pot' }; return { t: 'basic' }; }      // 웅크린 턴: 약을 먹거나 들이받기
  if (me.hp <= hurt && !kills && run.pots > 0 && me.hp + CORE.TUNE.potion > hurt) return { t: 'pot' };      // 이번 턴에 쓰러질 판이고 못 끝내면 약
  const m = pick(); return m ? { t: 'move', m } : { t: 'basic' };
}
function fork(run, o) {
  if (!o.wise) return 'rest';
  const t = run.team, hp = t.reduce((s, m) => s + m.hp, 0) / t.reduce((s, m) => s + m.max, 0);
  if (t.some(m => m.hp <= 0) || hp < .6) return 'rest';
  const lowPP = Object.values(run.pp).filter(v => v <= 1).length;
  return lowPP >= 3 ? 'well' : hp < .85 ? 'rest' : 'box';
}
// 한 판. { win, wrong, turns, hp }
function climb(gym, seed, o) {
  o = Object.assign({ know: 1, follow: true, wise: true, seed }, o || {});
  const run = CORE.newRun(gym, seed, o.mem); let turns = 0;
  while (!run.over) {
    const B = CORE.battle(run, seed * 7 + run.step);
    for (let g = 0; g < 400 && B.state === 'play'; g++) { const a = decide(B, o), r = B.act(a); if (!r.ok) B.act({ t: 'basic' }); turns++; }
    if (B.state === 'lose' || B.state === 'play') return { win: false, wrong: run.wrong, turns, step: run.step };
    CORE.advance(run); if (!run.over) CORE.choose(run, fork(run, o));
  }
  return { win: run.over === 'clear', wrong: run.wrong, turns, hp: run.team.reduce((s, m) => s + m.hp, 0), step: run.step };
}
module.exports = { DATA, CORE, climb, decide };
if (require.main === module) {
  const gs = process.argv[2] ? [+process.argv[2]] : DATA.GYMS.map(g => g.id), N = +process.argv[3] || 200;
  for (const g of gs) {
    const row = [['다 앎', { know: 1 }], ['일곱 할', { know: .7 }], ['다섯 할', { know: .5 }], ['모름·따라 함', { know: 0 }], ['모름·안 따라 함', { know: 0, follow: false }], ['다 앎·전략 없음', { know: 1, wise: false }]].map(([n, o]) => { let w = 0, t = 0; for (let s = 1; s <= N; s++) { const r = climb(g, s, o); w += r.win; t += r.turns; } return `${n} ${Math.round(100 * w / N)}%(${Math.round(t / N)}수)`; });
    console.log(`${g} ${DATA.GYMS[g - 1].n}: ${row.join(' · ')}`);
  }
}
