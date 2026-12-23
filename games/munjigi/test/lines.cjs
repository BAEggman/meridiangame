// 원문 서른여덟 줄을 놓일 수 있는 자리마다 하나씩 놓아 보고, 넘치거나 잘리는 곳이 없는지 잰다.   node test/lines.cjs
//   자리: 고르기 전 두루마리 · 다 드러난 두루마리(책 이름 · 뜻 · 외우는 문장) · 빈 글자 넷과 도움 단추가 있는 아래 판 · 다 풀린 아래 판
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); if (bad.length < 30) console.log('  ✗ ' + msg); } };
(async () => {
  const b = await chromium.launch();
  await Promise.all([['1024×700', { viewport: { width: 1024, height: 700 } }], ['1512×860', { viewport: { width: 1512, height: 860 } }], ['1180×820', { viewport: { width: 1180, height: 820 } }], ['낮은 창 1200×609', { viewport: { width: 1200, height: 609 } }], ['좁은 창 861×900', { viewport: { width: 861, height: 900 } }], ['휴대폰', { ...devices['iPhone 14'] }], ['작은 휴대폰', { ...devices['iPhone SE'] }], ['눕힌 휴대폰', { ...devices['iPhone 14 landscape'] }]].map(async ([label, opt]) => {
    const p = await (await b.newContext(opt)).newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); const phone = /휴대폰/.test(label);
    await p.goto('file://' + PAGE + '?fast=1&seed=5&deep=1&go=sb'); await p.click('[data-act="enter"]');
    const rows = await p.evaluate(async () => {
      const { G, D } = window.MUNJIGI, S = G.S, c = S.cur, $ = id => document.getElementById(id), out = [], el = $(c.side === 'l' ? 'gL' : 'gR'), desk = $('desk'), spill = e => Math.max(e.scrollHeight - e.clientHeight, 0), side = e => Math.max(e.scrollWidth - e.clientWidth, 0);
      const inside = (e, box) => { const r = e.getBoundingClientRect(), q = box.getBoundingClientRect(); return Math.round(Math.max(q.top - r.top, r.bottom - q.bottom, q.left - r.left, r.right - q.right, 0)); };      // 상자 밖으로 나간 만큼
      for (const k of D.claims) for (let i = 0; i < k.lines.length; i++) {
        const l = k.lines[i], row = { id: k.id + ' ' + (i + 1) };
        // 두루마리
        c.t = k; c.li.t = i; S.phase = 'face'; c.picked = null; c.named = null; S.fade = 'keep'; drawGuards(); await document.fonts.ready;
        row.face = [spill(el.querySelector('.scroll')), side(el.querySelector('.scroll')), inside(el.querySelector('.who'), el)];
        S.phase = 'mask'; c.picked = c.side; drawGuards(); await document.fonts.ready; row.full = [spill(el.querySelector('.scroll')), side(el.querySelector('.scroll')), inside(el.querySelector('.who'), el)];
        // 아래 판: 빈 글자를 가장 많이 가리고 뜻과 도움 단추를 다 펴 둔다
        c.y = k; c.li.y = i; S.phase = 'lock'; S.fade = 'keep'; c.at = 0; c.slots = l.slots.slice(0, 4).sort((a, b) => a.at - b.at).map(s => ({ at: s.at, right: l.c[s.at][0], picks: [l.c[s.at][0]].concat(Array.from(s.no).slice(0, 3)), gone: [] }));
        drawDesk(); { const h = desk.querySelector('.helps'); if (h.children.length < 2) h.insertAdjacentHTML('afterbegin', '<button class="help">뜻 · 물건 보기</button>'); } await document.fonts.ready;
        row.lock = [spill(desk), side(desk), Math.max(...Array.from(desk.querySelectorAll('.tile,.helps,.ln,h2')).map(e => inside(e, desk)))]; row.gateL = $('gate').clientHeight; row.rows = Math.round(desk.querySelector('.ln').offsetHeight / desk.querySelector('.ln .c').offsetHeight);
        S.phase = 'open'; c.at = c.slots.length; c.slots.forEach(s => { s.done = true; }); drawDesk(); await document.fonts.ready; row.open = [spill(desk), side(desk), Math.max(...Array.from(desk.querySelectorAll('#btnGo,.say,.mean,.ln,h2')).map(e => inside(e, desk)))]; row.gateO = $('gate').clientHeight;
        row.page = [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]; out.push(row);
      }
      return out;
    });
    ok(rows.length === 38, `[${label}] 원문 38줄을 다 놓아 봤다`);
    for (const r of rows) {
      for (const [k, name] of [['face', '고르기 전 두루마리'], ['full', '다 드러난 두루마리'], ['lock', '빈 글자가 있는 아래 판'], ['open', '다 풀린 아래 판']]) ok(r[k][0] <= 1 && r[k][1] <= 1 && r[k][2] <= 1, `[${label}] ${r.id}: ${name}에서 안 넘친다 (아래로 ${r[k][0]} · 옆으로 ${r[k][1]} · 상자 밖 ${r[k][2]})`);
      ok(r.page[0] <= 1 && r.page[1] <= 1, `[${label}] ${r.id}: 창 전체가 안 넘친다 (${r.page})`);
      if (phone) ok(Math.min(r.gateL, r.gateO) >= ({ '휴대폰': 250, '눕힌 휴대폰': 65 }[label] || 100), `[${label}] ${r.id}: 아래 판이 길어도 두루마리 볼 자리가 남는다 (${Math.min(r.gateL, r.gateO)}px)`); else ok(r.rows === 1, `[${label}] ${r.id}: 아래 판의 원문이 한 줄에 든다`);
    }
    ok(errs.length === 0, `[${label}] 오류 없음 ` + errs.slice(0, 2).join(' | '));
    if (phone) console.log(`  ${label}: 두루마리 자리 가장 좁을 때 ${Math.min(...rows.map(r => Math.min(r.gateL, r.gateO)))}px`);
    await p.context().close();
  }));
  await b.close();
  console.log(bad.length ? `lines 실패 ${bad.length}개 / 확인 ${n}개` : `lines ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
