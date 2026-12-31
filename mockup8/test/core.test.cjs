// 자료와 규칙 검사(화면 없이): node test/core.test.cjs
const { DATA, CORE } = require('./load.cjs')(), { UNITS, ORDER, PAIR, SIX, NEEDLE, GUNS, HOLES, WELLS, FOES, FIGHTS, MAP, OWN } = DATA, { K } = CORE;
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) bad.push(m); }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

// ---------- 자료: 아래 표는 data.js 와 따로 적은 것이다 ----------
const T = `手太陰肺經 多氣少血 大腸 大腸 寅 - 太淵 列缺 孔最 少商 魚際 太淵 經渠 尺澤
手陽明大腸經 多氣多血 肺 胃 卯 津 合谷 偏歷 溫溜 商陽 二間 三間 陽谿 曲池
足陽明胃經 多氣多血 脾 脾 辰 血 衝陽 豊隆 梁丘 厲兌 內庭 陷谷 解谿 足三里
足太陰脾經 多氣少血 胃 心 巳 - 太白 公孫 地機 隱白 大都 太白 商丘 陰陵泉
手少陰心經 多氣少血 小腸 小腸 午 - 神門 通里 陰郄 少衝 少府 神門 靈道 少海
手太陽小腸經 少氣多血 心 膀胱 未 液 腕骨 支正 養老 少澤 前谷 後谿 陽谷 小海
足太陽膀胱經 少氣多血 腎 腎 申 筋 京骨 飛揚 金門 至陰 足通谷 束骨 崑崙 委中
足少陰腎經 多氣少血 膀胱 心包 酉 - 太谿 大鍾 水泉 湧泉 然谷 太谿 復溜 陰谷
手厥陰心包經 少氣多血 三焦 三焦 戌 脈 大陵 內關 郄門 中衝 勞宮 大陵 間使 曲澤
手少陽三焦經 多氣少血 心包 膽 亥 氣 陽池 外關 會宗 關衝 液門 中渚 支溝 天井
足少陽膽經 多氣少血 肝 肝 子 骨 丘墟 光明 外丘 足竅陰 俠谿 足臨泣 陽輔 陽陵泉
足厥陰肝經 少氣多血 膽 肺 丑 - 太衝 蠡溝 中都 大敦 行間 太衝 中封 曲泉`.split('\n').map(l => l.split(' '));      // 이름 · 氣血多少 · 表裏 · 유주 다음 · 때 · 是主 · 原 絡 郄 · 井滎兪經合
eq(ORDER.length, 12, '경락 수'); T.forEach((t, i) => { const u = UNITS[ORDER[i]], x = SIX[u.six]; eq([u.full, `${x[1] > 1 ? '多' : '少'}氣${x[2] > 1 ? '多' : '少'}血`, UNITS[PAIR[u.id]].han, UNITS[u.next].han, u.hour, u.own || '-', u.won.h, u.lak.h, u.geuk.h, ...u.five.map(p => p.h)], t, u.han); ok(UNITS[u.next].prev === u.id, u.han + ' 앞뒤'); ok(u.say.length === 3 && u.say.every(s => s.t && s.h.replace(/ /g, '').length === s.k.replace(/ /g, '').length), u.han + ' 증상 셋 · 한자와 읽기 길이'); });
eq(NEEDLE.map(k => k + GUNS[k].h).join(), '井心下滿,滎身熱,兪體重節痛,經喘咳寒熱,合逆氣而泄', '難經 68難'); eq(Object.entries(HOLES).map(([a, h]) => a + h.of).join(), '章門臟,中脘腑,膻中氣,膈兪血,陽陵泉筋,太淵脈,大杼骨,絶骨髓', '八會穴'); eq(Object.entries(WELLS).map(([a, w]) => a + w.v).join(), '公孫衝脈,內關陰維脈,後谿督脈,申脈陽蹻脈,足臨泣帶脈,外關陽維脈,列缺任脈,照海陰蹻脈', '八脈交會穴');
for (const w in WELLS) ok([...UNITS[WELLS[w].on].five, UNITS[WELLS[w].on].lak, { h: '申脈' }, { h: '照海' }].some(p => p.h === w), w + ' 이 그 경의 혈'); eq(Object.keys(FOES).filter(k => k !== 'boss').map(k => FOES[k].n).sort().join(''), [...'風寒暑濕燥火'].sort().join(''), '六淫'); for (const k in FIGHTS) ok(FIGHTS[k].guns.every(g => GUNS[g]) && FOES[k], k + ' 싸움'); ok(MAP.every(c => c.length && c.every(x => x.k !== 'fight' || FIGHTS[x.foe])), '지도');
// 겹치는 증상이 없다(한 증상은 한 경락만 가리킨다)
{ const all = ORDER.flatMap(id => UNITS[id].say.map(s => s.t)), h = ORDER.flatMap(id => UNITS[id].say.map(s => s.h)); eq(new Set(all).size, 36, '우리말 증상이 서로 다르다'); eq(new Set(h).size, 36, '원문이 서로 다르다'); }

// ---------- 규칙 ----------
const sail = (o = {}, foe = 'pung') => { const S = CORE.run(Object.assign({ seed: 3, full: true }, o)); CORE.begin(S, foe, { hold: true }); return S; }, go = (S, t) => { for (let i = 0; i < t * 20; i++) CORE.step(S, .05); }, evs = (S, t) => S.f.ev.filter(e => e.t === t), hit = (S, id, say = 0) => { CORE.force(S, id, say); go(S, K.fly + .06); };
{ // 經氣는 유주 차례로 돌고, 켠 침을 채운다. 多氣인 방은 둘씩
  const S = sail(); S.pw.脈 = 0; eq(CORE.live(S), ['井', '兪'], '筋 둘이면 침 둘'); go(S, K.hop * 12 + .2); eq(evs(S, 'bead').map(e => e.id).slice(0, 12), [...ORDER.slice(1), ORDER[0]], '유주 차례'); eq(S.f.nd.井.c, K.need, '한 바퀴면 침이 찬다'); eq(S.f.nd.滎.c, 0, '끈 침은 안 찬다');
}
{ // 병든 방에서 막힌다 · 고치면 다시 돈다 · 나은 혈 이름
  const S = sail(); hit(S, 'st'); eq(S.f.cards, ['st'], '카드가 온다'); eq(S.hp, K.hp - K.hit, '맞은 만큼 다친다'); go(S, 9); eq(S.f.bead.stop, 'st', '앓는 방에서 막힌다'); ok(S.f.rooms.st.seen, '막히면 드러난다'); const c = S.f.nd.井.c; go(S, 3); eq(S.f.nd.井.c, c, '막힌 동안 침이 안 찬다'); eq(CORE.eff(S, '血'), 0, '胃가 앓으면 血이 꺼진다'); CORE.act(S, { t: 'go', c: 'lak', to: 'st' }); go(S, 12); ok(!S.f.rooms.st.sick && !S.f.bead.stop, '고치면 다시 돈다'); eq(evs(S, 'fine').length, 0, '고치고 나서 멀쩡하다고 하지 않는다'); eq(evs(S, 'cure')[0].pt.h, '豊隆', '絡 침의가 胃를 고치면 豊隆'); eq(CORE.eff(S, '血'), 1, '血이 돌아온다');
}
{ // 침의 셋: 原 = 五臟 두 배 · 郄 = 막 생긴 병 세 배 · 絡 = 짝도 함께
  const S = sail(), c = id => S.f.crew.find(x => x.id === id); hit(S, 'lu'); hit(S, 'li'); eq([CORE.rate(S, c('won'), 'lu'), CORE.rate(S, c('won'), 'li'), CORE.rate(S, c('geuk'), 'li'), CORE.rate(S, c('lak'), 'lu')], [2, 1, 3, 1], '고치는 빠르기'); S.f.rooms.li.age = K.fresh; eq(CORE.rate(S, c('geuk'), 'li'), 1, '오래된 병은 郄도 보통'); CORE.act(S, { t: 'go', c: 'lak', to: 'lu' }); go(S, 11); ok(!S.f.rooms.lu.sick && !S.f.rooms.li.sick, '絡이 肺를 고치면 大腸도 낫는다');
}
{ // 빗나간 방 · 단서 · 번짐 · 새는 正氣
  const S = sail(); hit(S, 'gb'); CORE.act(S, { t: 'go', c: 'won', to: 'lv' }); go(S, 5); eq(evs(S, 'fine')[0].id, 'lv', '멀쩡한 방이라고 알려 준다'); eq(S.log.miss, 1, '빗나간 것을 센다'); ok(CORE.act(S, { t: 'clue', id: 'gb' }) && S.f.rooms.gb.clue === 1 && !S.f.rooms.gb.seen, '단서 하나'); CORE.act(S, { t: 'clue', id: 'gb' }); ok(S.f.rooms.gb.seen, '단서 둘이면 드러난다'); go(S, K.spread); eq(evs(S, 'spread').map(e => e.to), ['lv'], '오래 두면 表裏 짝으로 번진다'); hit(S, 'ki'); const hp = S.hp; go(S, K.leak + .1); ok(S.hp < hp, '臟이 앓으면 正氣가 샌다');
}
{ // 방패 · 骨 · 침 쏘기 · 難經 68難
  const S = sail(); S.pw.骨 = 0; eq(S.f.lay, 2, '氣 둘이면 방패 두 겹'); S.f.shots.push({ k: '井', g: 0, id: 'ht', t: 0 }); go(S, K.fly + .1); eq([S.f.lay, S.f.cards.length], [1, 0], '방패가 막는다'); go(S, K.guard + .1); eq(S.f.lay, 2, '다시 찬다'); ok(!CORE.act(S, { t: 'fire', n: '滎', g: 0 }), '덜 찬 침은 못 쏜다'); S.f.nd.井.c = K.need; S.f.guns[0].t = 9; S.f.bead.i = 0; ok(CORE.act(S, { t: 'fire', n: '井', g: 0 }), '쏜다'); eq(evs(S, 'dart')[0].pt.h, UNITS[ORDER[S.f.bead.i]].five[0].h, '經氣가 있는 경의 井穴 이름'); go(S, K.dart + .1); eq(S.f.hp, 10, '맞는 침은 둘'); ok(S.f.guns[0].t < 6 && S.f.guns[0].off > 0, '무기가 늦춰진다'); S.f.nd.滎.c = K.need; CORE.act(S, { t: 'fire', n: '滎', g: 0 }); go(S, K.dart + .1); eq(S.f.hp, 9, '안 맞는 침은 하나'); eq([S.log.right, S.log.wrong], [1, 1], '센다');
}
{ // 무기 다섯이 하는 일
  const S = sail({}, 'boss'), land = k => { S.f.lay = 0; S.f.shots.push({ k, g: 0, id: ORDER.find(id => !S.f.rooms[id].sick), t: 0 }); go(S, K.fly + .06); }; land('井'); ok(S.f.fx.chest > 7, '心下滿 = 가슴이 막힌다'); land('滎'); ok(Object.values(S.f.rooms).some(r => r.fire > 0), '身熱 = 불'); const v = CORE.speed(S); land('兪'); eq(CORE.speed(S), v / 2, '體重節痛 = 느린 걸음'); NEEDLE.forEach(k => { S.f.nd[k].c = 9; S.f.nd[k].on = false; }); land('合'); eq(S.f.nd.井.c, 9 - K.sap, '逆氣而泄 = 氣가 빠진다'); S.f.hold = false; S.f.guns.forEach(g => { g.t = g.k === '經' ? g.cd : 0; }); S.f.ev.length = 0; go(S, .06); eq(evs(S, 'shot').filter(e => e.k === '經').length, 2, '喘咳寒熱 = 두 발');
}
{ // 八會穴
  const all = ids => { const S = sail({}, 'boss'); ids.forEach(id => { S.f.rooms[id].sick = 0; hit(S, id); }); S.hp = 20; return S; }, use = (S, id) => CORE.act(S, { t: 'hole', id }); let S = all(['lu', 'st']); use(S, '章門'); eq([S.f.rooms.lu.sick, S.f.rooms.st.sick, S.gold], [0, 1, K.gold - 1], '章門 = 臟만'); use(S, '中脘'); eq(S.f.rooms.st.sick, 0, '中脘 = 腑만'); use(S, '膈兪'); ok(S.hp >= 32, '膈兪 = 正氣'); ok(!use(S, '膻中'), '금침이 없으면 못 쓴다'); S = all(['lu']); use(S, '膻中'); eq(S.f.lay, 2, '膻中 = 방패'); use(S, '陽陵泉'); ok(NEEDLE.every(k => S.f.nd[k].c === K.need), '陽陵泉 = 침이 모두 찬다'); use(S, '絶骨'); ok(S.f.rooms.lu.seen && S.f.rooms.lu.load <= K.work / 2, '絶骨 = 드러나고 절반 낫는다'); S = all([]); use(S, '大杼'); const hp = S.hp; hit(S, 'ki'); ok(S.hp >= hp, '大杼 = 안 다친다'); use(S, '太淵'); go(S, 6); ok(S.f.bead.stop !== 'ki', '太淵 = 막힘없이 돈다');
}
{ // 氣 나누기: 남은 것만큼만 · 침의 수를 정한다
  const S = sail(); S.pool = 8; ok(CORE.act(S, { t: 'pw', k: '筋', n: 3 }), '하나 남으면 넣는다'); eq(CORE.live(S).length, 3, '筋 셋이면 침 셋'); ok(!CORE.act(S, { t: 'pw', k: '氣', n: 3 }), '남은 것이 없으면 못 넣는다'); CORE.act(S, { t: 'pw', k: '筋', n: 1 }); eq(CORE.live(S).length, 1, '빼면 침이 꺼진다'); eq(CORE.spare(S), 2, '뺀 만큼 남는다');
}
{ // 지도 끝까지 · 졌을 때 · 조금씩 열리기
  const S = CORE.run({ seed: 5 }); eq([CORE.opens(S).join(''), CORE.holes(S).length], ['氣筋', 0], '처음에는 둘만'); CORE.act(S, { t: 'next', i: 0 }); S.hp = 0; S.f.ev = []; CORE.step(S, .05); eq(S.f.over, 'lose', '正氣가 다하면 진다'); const cd = S.f.guns[0].cd; CORE.act(S, { t: 'again' }); ok(S.f.guns[0].cd > cd && S.hp >= 28, '다시 하면 적이 느려진다'); const seen = []; let g = 0; while (S.mode !== 'end' && g++ < 30) { if (S.mode === 'fight') { S.f.hp = 0; CORE.step(S, .05); seen.push(CORE.opens(S).length + CORE.holes(S).length); CORE.act(S, { t: 'prize', k: ['pool', 'gold', 'hp'][g % 3] }); } else if (S.mode === 'map') CORE.act(S, { t: 'next', i: 0 }); else if (S.mode === 'well') CORE.act(S, { t: 'well', id: S.wells.length ? '照海' : '公孫' }); else CORE.act(S, { t: 'rest' }); } eq([S.mode, S.fights, S.wells], ['end', 4, ['公孫', '照海']], '끝까지'); eq(seen, [8, 15, 15, 15], '싸움마다 조금씩 열린다'); eq(S.max, K.hp + 10, '公孫 = 正氣 그릇');
}
{ // 같은 씨앗이면 같은 싸움 · 표를 아는 놀이꾼이 보통을 이긴다
  const { sail: play } = require('./bots.cjs'), a = play('know', 7, 'mid'), b = play('know', 7, 'mid'); eq(a.out.map(o => o.t), b.out.map(o => o.t), '같은 씨앗 같은 싸움'); let win = 0; for (let s = 1; s <= 6; s++) win += !play('know', s, 'mid').lost; ok(win >= 5, '표를 알면 보통을 이긴다 ' + win); let lose = 0; for (let s = 1; s <= 4; s++) lose += play('game', s, 'mid').lost; ok(lose >= 8, '경락을 모르면 진다 ' + lose);
}
console.log(bad.length ? '✗ ' + bad.slice(0, 20).join('\n✗ ') + `\n${bad.length} / ${n}` : `✓ ${n}가지 모두 맞음`); process.exit(bad.length ? 1 : 0);
