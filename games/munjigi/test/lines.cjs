// 원문 서른여덟 줄을 놓일 수 있는 자리마다 하나씩 놓아 보고, 넘치거나 잘리는 곳이 없는지 잰다.   node test/lines.cjs
//   자리: 고르기 전 두루마리 · 다 드러난 두루마리(책 이름 · 뜻 · 외우는 문장) · 빈 글자 넷과 도움 단추가 있는 아래 판 · 다 풀린 아래 판
//   1단은 글이 더 붙으므로 따로 본다(첫째 원문만 나온다): 외우는 문장이 붙은 두루마리(제 문장 · 가장 긴 문장) · 문장이 붙은 이름 두 칸 · 문장이 붙은 빈 글자 판. 3단은 이름 네 칸의 물음이 한 마디 길다
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); if (bad.length < 30) console.log('  ✗ ' + msg); } };
(async () => {
  const b = await chromium.launch();
  await Promise.all([['1024×700', { viewport: { width: 1024, height: 700 } }], ['1512×860', { viewport: { width: 1512, height: 860 } }], ['1180×820', { viewport: { width: 1180, height: 820 } }], ['낮은 창 1200×609', { viewport: { width: 1200, height: 609 } }], ['좁은 창 861×900', { viewport: { width: 861, height: 900 } }], ['휴대폰', { ...devices['iPhone 14'] }], ['작은 휴대폰', { ...devices['iPhone SE'] }], ['눕힌 휴대폰', { ...devices['iPhone 14 landscape'] }]].map(async ([label, opt]) => {
    const p = await (await b.newContext(opt)).newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); const phone = /휴대폰/.test(label);
    await p.goto('file://' + PAGE + '?fast=1&seed=5&deep=1&lv=2&go=sb'); await p.click('[data-act="enter"]');
    const rows = await p.evaluate(async () => {
      const { G, D } = window.MUNJIGI, S = G.S, c = S.cur, $ = id => document.getElementById(id), out = [], el = $(c.side === 'l' ? 'gL' : 'gR'), desk = $('desk'), spill = e => Math.max(e.scrollHeight - e.clientHeight, 0), side = e => Math.max(e.scrollWidth - e.clientWidth, 0);
      const inside = (e, box) => { const r = e.getBoundingClientRect(), q = box.getBoundingClientRect(); return Math.round(Math.max(q.top - r.top, r.bottom - q.bottom, q.left - r.left, r.right - q.right, 0)); };      // 상자 밖으로 나간 만큼
      const other = $(c.side === 'l' ? 'gR' : 'gL'), at = (n, o) => { S.L = Object.assign({}, MJ.level(n), o); $('scrGame').dataset.lv = n; }, len = k => k.lines[0].say.map(x => x[0]).join('').length, long = D.claims.reduce((a, b) => len(b) > len(a) ? b : a), names = c.names, z = c.z;
      const scroll = g => [spill(g.querySelector('.scroll')), side(g.querySelector('.scroll')), inside(g.querySelector('.who'), g)], board = sel => [spill(desk), side(desk), Math.max(...Array.from(desk.querySelectorAll(sel)).map(e => e.classList.contains('tile') ? Math.max(inside(e, desk), spill(e), side(e)) : inside(e, desk)))];
      const box = e => e.getBoundingClientRect(), cross = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      // 글쇠 표시가 외우는 문장이나 물건 그림을 덮는가
      const under = g => { const k = Array.from(g.querySelectorAll('.kf')).find(e => e.offsetParent !== null); return !!k && Array.from(g.querySelectorAll('.cue .ic, .cue .whose, .cue .say, .cue .none')).some(e => Array.from(e.getClientRects()).some(r => r.width && cross(r, box(k)))); };
      // 맥을 짚으면 이름 위에 물결과 글이 한 줄 더 선다: 그래도 사람이 제자리에 있고(한지를 덮는 것은 발치 8px 뿐), 이름이 한지에 가리지 않고, 물결이 윗줄을 안 덮는가. 넘친 만큼을 돌려준다
      const felt = g => { g.querySelector('.pwb').innerHTML = `<span class="pw race">${wave(RACE)}</span><span class="pwt race">맥이 느긋하다</span>`; const top = box(g.querySelector('.scroll')).top; return Math.round(Math.max(box(g.querySelector('.fig')).bottom - top - 8 * JU.unit(), box(g.querySelector('.who').lastElementChild).bottom - top, box($('hud')).bottom - box(g.querySelector('.pwb')).top)); };
      for (const k of D.claims) for (let i = 0; i < k.lines.length; i++) {
        const l = k.lines[i], row = { id: k.id + ' ' + (i + 1), more: [] };
        // 1단: 왼쪽 · 오른쪽에 k 의 원문을 놓고, 진짜에는 제 문장 · 가짜에는 가장 긴 문장을 붙인다. 이름 두 칸에는 k 와 가장 긴 문장의 임자(k 가 그 사람이면 다른 사람)를 놓는다
        c.t = c.z = k; c.li.t = c.li.z = i; c.y = long; c.li.y = 0; c.picked = c.named = null; c.at = 0;
        if (!i) {
          at(1); S.phase = 'face'; drawGuards(); drawDesk(); await document.fonts.ready; row.more.push(['1단 고르기 전(제 문장)', scroll(el)], ['1단 고르기 전(가장 긴 문장)', scroll(other)], ['1단 고르기 전 아래 판', board('.dq,.helps,h2,p')]); row.cue = el.querySelectorAll('.cue').length + other.querySelectorAll('.cue').length; row.key = [el, other].some(under);
          S.phase = 'mask'; c.picked = c.side; c.names = [k.w, (k.w === long.w ? D.claims.find(x => x.t === k.t && x.w !== k.w) : long).w]; drawGuards(); drawDesk(); await document.fonts.ready; row.more.push(['1단 이름 두 칸', board('.tile,h2,p')]); row.tiles = desk.querySelectorAll('.dia.two .tile .say,.dia.two .tile .none').length; row.gateN = $('gate').clientHeight;
          c.y = k; S.phase = 'lock'; c.named = k.w; c.slots = l.slots.slice(0, 2).sort((a, b) => a.at - b.at).map(s => ({ at: s.at, right: l.c[s.at][0], picks: [l.c[s.at][0]].concat(Array.from(s.no).slice(0, 3)), gone: [] })); drawDesk(); await document.fonts.ready; row.more.push(['1단 빈 글자', board('.tile,.ln,h2,.mean,.say,.none')]);
          at(3); S.phase = 'mask'; c.names = D.claims.filter(x => x.t === k.t).map(x => x.w).slice(-4); drawDesk(); await document.fonts.ready; row.more.push(['3단 이름 네 칸', board('.tile,h2,p')]);
          c.names = names; c.named = null; c.picked = null;
          at(2, { fade: 'keep' }); S.phase = 'face'; drawGuards(); await document.fonts.ready; row.felt = Math.max(felt(el), felt(other)); c.z = z; c.li.z = 0;
        }
        at(2, { fade: 'keep' });
        // 두루마리
        c.t = k; c.li.t = i; S.phase = 'face'; c.picked = null; c.named = null; drawGuards(); await document.fonts.ready;
        row.face = [spill(el.querySelector('.scroll')), side(el.querySelector('.scroll')), inside(el.querySelector('.who'), el)];
        S.phase = 'mask'; c.picked = c.side; drawGuards(); await document.fonts.ready; row.full = [spill(el.querySelector('.scroll')), side(el.querySelector('.scroll')), inside(el.querySelector('.who'), el)];
        // 아래 판: 빈 글자를 가장 많이 가리고 뜻과 도움 단추를 다 펴 둔다
        c.y = k; c.li.y = i; S.phase = 'lock'; c.at = 0; c.slots = l.slots.slice(0, 4).sort((a, b) => a.at - b.at).map(s => ({ at: s.at, right: l.c[s.at][0], picks: [l.c[s.at][0]].concat(Array.from(s.no).slice(0, 3)), gone: [] }));
        drawDesk(); { const h = desk.querySelector('.helps'); if (h.children.length < 2) h.insertAdjacentHTML('afterbegin', '<button class="help">뜻 · 물건 보기</button>'); } await document.fonts.ready;
        row.lock = [spill(desk), side(desk), Math.max(...Array.from(desk.querySelectorAll('.tile,.helps,.ln,h2')).map(e => inside(e, desk)))]; row.gateL = $('gate').clientHeight; row.rows = Math.round(desk.querySelector('.ln').offsetHeight / desk.querySelector('.ln .c').offsetHeight);
        S.phase = 'open'; c.at = c.slots.length; c.slots.forEach(s => { s.done = true; }); drawDesk(); await document.fonts.ready; row.open = [spill(desk), side(desk), Math.max(...Array.from(desk.querySelectorAll('#btnGo,.say,.mean,.ln,h2')).map(e => inside(e, desk)))]; row.gateO = $('gate').clientHeight;
        row.page = [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]; out.push(row);
      }
      return out;
    });
    ok(rows.length === 38 && rows.filter(r => r.more.length === 6).length === 26, `[${label}] 원문 38줄을 다 놓아 봤다(1단은 첫째 원문 26줄)`);
    for (const r of rows) {
      for (const [k, name] of [['face', '고르기 전 두루마리'], ['full', '다 드러난 두루마리'], ['lock', '빈 글자가 있는 아래 판'], ['open', '다 풀린 아래 판']]) ok(r[k][0] <= 1 && r[k][1] <= 1 && r[k][2] <= 1, `[${label}] ${r.id}: ${name}에서 안 넘친다 (아래로 ${r[k][0]} · 옆으로 ${r[k][1]} · 상자 밖 ${r[k][2]})`);
      for (const [name, v] of r.more) ok(v.every(x => x <= 1), `[${label}] ${r.id}: ${name}에서 안 넘친다 (아래로 ${v[0]} · 옆으로 ${v[1]} · 상자 밖 ${v[2]})`);
      if (r.more.length) ok(r.cue === 2 && r.tiles === 2 && !r.key, `[${label}] ${r.id}: 1단에는 두 두루마리와 두 이름 칸에 문장이 붙고, 글쇠 표시가 문장을 안 덮는다`);
      if (r.more.length && !phone) ok(r.felt <= 1, `[${label}] ${r.id}: 맥을 짚은 뒤에도 사람과 이름이 한지에 안 가린다 (${r.felt}px)`);
      ok(r.page[0] <= 1 && r.page[1] <= 1, `[${label}] ${r.id}: 창 전체가 안 넘친다 (${r.page})`);
      if (phone) ok(Math.min(r.gateL, r.gateO, r.gateN || 999) >= ({ '휴대폰': 250, '눕힌 휴대폰': 65 }[label] || 100), `[${label}] ${r.id}: 아래 판이 길어도 두루마리 볼 자리가 남는다 (${Math.min(r.gateL, r.gateO, r.gateN || 999)}px)`); else ok(r.rows === 1, `[${label}] ${r.id}: 아래 판의 원문이 한 줄에 든다`);
    }
    ok(errs.length === 0, `[${label}] 오류 없음 ` + errs.slice(0, 2).join(' | '));
    if (phone) console.log(`  ${label}: 두루마리 자리 가장 좁을 때 ${Math.min(...rows.map(r => Math.min(r.gateL, r.gateO, r.gateN || 999)))}px`);
    await p.context().close();
  }));
  await b.close();
  console.log(bad.length ? `lines 실패 ${bad.length}개 / 확인 ${n}개` : `lines ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
