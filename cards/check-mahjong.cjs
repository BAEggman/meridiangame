// Run with node cards/check-mahjong.cjs. Exercise the shipped game without a browser.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const html = require('node:fs').readFileSync(require('node:path').join(__dirname, 'saam-mahjong.html'), 'utf8');
const source = html.match(/<script>([\s\S]*?)<\/script>/);
assert(source, 'Missing mahjong script');
const script = new vm.Script(source[1] + `
  db.sound = false;
  ({ command, get, rec, day, count, due, decode, sortKey, PTS, get game(){ return game }, db,
     drRuleStart, drPairStart, drGrade, drGradePt, drPtR, drReview, parseSave, save, get drill(){return DR} })
`);
const store = new Map([['Saam.rings.1', 'legacy'], ['saam.night.fox.v1', 'night']]);
const localStorage = {getItem: k => store.get(k) ?? null, setItem(k, v) {
  assert.equal(k, 'saam.jade.v1'); // Never write the cards or night-game keys.
  store.set(k, v);
}};
let days = 0, seed = 42;
class Clock extends Date { constructor(){ super(2026, 0, 1 + days, 12) } }
function boot() {
  const sheet = {showModal(){ this.open = true }, close(){ this.open = false }};
  const document = {getElementById: id => id === 'sheet' ? sheet : {}, addEventListener(){}};
  const math = Object.create(Math);
  math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2**32);
  return script.runInNewContext({document, localStorage, window:{scrollTo(){}}, Date:Clock, Math:math});
}

let app = boot();
const act = cmd => app.command(cmd);
const take = tile => act('take:' + tile);
const key = i => app.sortKey(app.get(i).p);
function solve() {
  const g = app.game, p = app.get(g.i).p;
  const pairs = [p[1], p[0], p[3], p[2]]; // Order within each role is immaterial.
  if (g.phase === 'gap') take(p[g.hole]);
  else if (g.phase === 'rev') {
    assert.equal(new Set(g.options.map(key)).size, 4);
    act('rev:' + g.i);
  } else if (g.phase === 'recall') {
    const [a,b,c,d] = pairs, name = app.PTS[b][0];
    g.input = [app.PTS[a][1].toLowerCase(), app.decode(name).length === 1 ? name : b, c, d];
    act('grade');
  } else {
    const wins = g.won?.length;
    for (let n = 0; p.some(t => !g.hand.includes(t)); n++) {
      assert(n < 4, 'Drawing did not converge');
      assert.equal(g.phase, 'draw');
      const needed = g.offers.find(t => p.includes(t) && !g.hand.includes(t));
      assert(needed, 'No useful tile offered for ' + app.get(g.i).n);
      take(needed);
      assert.equal(g.phase, 'discard');
      take(g.hand.find(t => !p.includes(t)));
    }
    if (g.phase === 'draw') act('lay');
    assert.equal(g.phase, 'lay');
    pairs.forEach(take);
    act('judge');
    if (g.duel) return assert.equal(g.won.length, wins + 1);
  }
  assert(g.done && !g.miss, 'Failed ' + g.i + '/' + g.step);
}

assert.equal(app.game.i, 0);
assert.equal(app.get(0).p[app.game.hole], '魚際');
const seen = new Set();
for (let i = 0; i < 240; i++) {
  if (i) act('next');
  seen.add(app.game.i + '/' + app.game.step);
  solve();
}
assert.equal(seen.size, 240);
assert.equal(app.count(r => r.step === 5 && r.ever && r.due === app.day() + 1), 48);
for (const [interval, next] of [[1,3], [3,7], [7,30], [30,30]]) {
  days += interval - 1;
  assert.equal(app.count(app.due), 0);
  days++;
  assert.equal(app.count(app.due), 48);
  for (let i = 0; i < 48; i++) {
    act('next');
    assert(app.game.step === 4 && app.due(app.rec(app.game.i)));
    solve();
  }
  assert.equal(app.count(r => r.due === app.day() + next), 48);
}

assert.equal(app.decode('소해').length, 2);
for (const [a, b] of [[1,2], [18,30], [22,26]]) {
  act('practice:' + a + ':3');
  assert.equal(key(a), key(b));
  act('rev:' + b);
  assert(app.game.done && !app.game.miss);
}
act('edition:1');
assert.deepEqual([app.rec(9).step, app.get(9).p[3]], [0, '商陽']);
act('edition:0');
assert.deepEqual([app.rec(9).step, app.get(9).p[3]], [5, '商丘']);

// A role reversal or hint triggers easier work after two intervening games.
for (const failure of ['wrong', 'hint']) {
  days += 30;
  act('next');
  const i = app.game.i, p = app.get(i).p;
  if (failure === 'wrong') {
    app.game.input = [...p.slice(2), ...p.slice(0, 2)];
    act('grade');
    assert(!app.game.done && app.game.miss === 1);
    app.game.input = [...p];
    act('grade');
  } else { act('hint'); solve() }
  assert(app.game.done && app.rec(i).repair);
  for (const step of [4, 4, 1, 4, 4]) {
    act('next'); assert.equal(app.game.step, step); solve();
  }
  assert.equal(app.game.i, i);
  assert.equal(app.rec(i).due, app.day() + 1);
}

act('practice:0:2');
take(app.game.offers[0]);
const saved = JSON.stringify(app.game), progress = JSON.stringify(app.db.log);
app = boot();
assert.equal(JSON.stringify(app.game), saved);
act('duel');
assert.equal(new Set(app.game.targets.map(key)).size, 3);
act('target:' + app.game.targets[1]);
solve();
assert(!app.game.done && app.game.hand.length === 7);
solve();
assert(app.game.done && app.db.duels === 1);
act('resume');
assert.equal(JSON.stringify(app.game), saved);
assert.equal(JSON.stringify(app.db.log), progress);
assert.equal(boot().db.duels, 1);
console.log('사암마작 OK · 48 × 5, spaced recall, twins, editions, recovery, duel, independent saves');

// Use the actual drill builders, grading and completion callbacks, with a cold start each day.
for(const kind of ['rk','pr']){
 store.delete('saam.jade.v1');days=0;
 const key=kind==='rk'?'0':'0-0';
 for(const [advance,miss,gap] of [[0,true,1],[1,true,1],[1,true,1],[1,false,1],[1,false,3],[3,false,7],[7,false,30],[30,true,1],[1,false,1]]){
  days+=advance;app=boot();
  if(kind==='rk')app.drRuleStart();else app.drPairStart();
  const d=app.drill;assert(d.res[key],'expected lung drill');
  for(const [i,q] of d.list.entries())if(q.grade)app.drGrade(q,!(miss&&i===0));
  d.finish();app.save();
  const row=app.db.drill[kind][key];
  assert.equal(row.d-app.day(),gap,kind+' scheduled interval');
  assert.equal(row.b,miss?0:[1,3,7,30].indexOf(gap)+1);
  const early=app.drReview(row,0,app.day());
  assert.equal(early.b,row.b);assert.equal(early.d,row.d);
  const backup=app.parseSave(JSON.stringify(app.db));
  assert.equal(backup.drill[kind][key].d,row.d);
  assert.equal(backup.drill[kind][key].b,row.b)
 }
}
assert.equal(app.drReview({c:29,d:0},0,10).d,11,'legacy attempt count must not promote');
app.drGradePt('足通谷',true,true);app.drGradePt('足通谷',true,true);
assert.equal(app.drPtR('足通谷').b,1);
app.drGradePt('足通谷',false,true);app.drGradePt('足通谷',true,false);
assert.equal(app.drPtR('足通谷').b,0);assert.equal(app.drPtR('足通谷').d,app.day()+1);
const legacy=JSON.parse(JSON.stringify(app.db));delete legacy.drill.pr['0-0'].b;
assert.equal(app.parseSave(JSON.stringify(legacy)).drill.pr['0-0'].b,0);
assert.equal(app.parseSave(JSON.stringify(legacy)).drill.pt['足通谷'].d,app.day()+1);
console.log('Rule and pair drills OK · three misses → 1, 3, 7, 30 days, reset, extra practice and backup restore');
