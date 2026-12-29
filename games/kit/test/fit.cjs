// 화면 크기 검사: tour.cjs 에 적힌 게임들이 창 크기에 맞춰 통째로 커지는가.   node test/fit.cjs [게임…]
//  1. 묶은 쪽의 스타일에 고정 크기(px)가 남지 않았다(@media 조건과 --u 정의만 px).
//  2. 설계 크기에서 --u 는 1px, 그보다 작은 창 · 휴대폰에서도 1px(예전 그대로), 큰 창에서는 창에 비례한다. LOW 에 적힌 게임은 조금 작은 창에서도 비례해 줄어든다.
//  3. 창이 두 배면 모든 칸의 자리와 크기가 두 배다(하나라도 안 커지는 칸이 있으면 잡힌다).
//  4. 여러 창 크기에서 가장 꽉 차는 화면들이 넘치지 않는다.
//  5. 설계 크기와 휴대폰에서는 px 로 쓴 원본 스타일을 그대로 넣은 쪽과 칸 자리가 같다(바꿔 넣다가 뜻이 달라진 곳이 없다).
const { chromium, devices } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const { TOURS, open, rects, over, file, ROOT } = require('./tour.cjs');
const only = process.argv.slice(2);
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const unit = page => page.evaluate(() => { const p = document.createElement('i'); p.style.cssText = 'position:fixed;left:0;top:0;width:calc(1000 * var(--u));height:0'; document.body.appendChild(p); const w = p.getBoundingClientRect().width; p.remove(); return w / 1000; });
const SMALL = { munjigi: [860, 559, 14] };      // 본문 글자가 15px 가 아닌 좁은 화면: [너비 아래로, 높이 아래로, 글자]
const TEXT = { jinbeop: 14, guri: 14, mulgil: 14, hwalja: 14 };      // 본문 글자(적지 않은 게임은 15px)
const LOW = { munjigi: [861, 560], jinbeop: [861, 560], guri: [861, 560], mulgil: [861, 560], hwalja: [861, 560] };      // 설계 크기보다 작아도 이만큼은 되는 창에서는 통째로 줄어드는 게임(build.py 의 LOW 와 같다)
const SLACK = { hwalja: 6 };      // 두 배 창에서 봐줄 어긋남(px, 적지 않은 게임은 4): 활자판은 칸을 정수로 맞춰 판의 자리가 칸 수의 반쯤 어긋날 수 있다. 「힌트」를 보여 주는 화면(-show)은 8: 판이 0.9배쯤 줄어 글자마다 너비가 정수로 반올림된다
const SIZES = [[1920, 1080], [1512, 860], [1440, 900], [2560, 1080], [1280, 720], [1180, 820]];      // 큰 모니터 · 노트북 창 · 16:10 · 가로로 긴 모니터 · 스위치 · 태블릿 가로

(async () => {
  const browser = await chromium.launch();
  for (const g of Object.keys(TOURS)) {
    if (only.length && !only.includes(g)) continue;
    const P = m => `[${g}] ${m}`;
    // ---------- 1. 묶은 스타일 ----------
    const html = fs.readFileSync(file(g), 'utf8'), css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
    const def = css.match(/--u: max\(1px, min\(100vw \/ (\d+), 100vh \/ (\d+)\)\);/);
    ok(!!def, P('스타일이 --u 를 정한다')); if (!def) continue;
    const BW = +def[1], BH = +def[2];
    const rest = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{/g, '').replace(def[0], '').match(/-?[\d.]*[1-9][\d.]*px/g) || [];
    ok(rest.length === 0, P('고정 크기(px)가 남지 않았다: ' + rest.slice(0, 5).join(' ')));
    ok((css.match(/calc\([-\d.]+ \* var\(--u\)\)/g) || []).length > 300, P('크기들이 --u 로 바뀌어 들어갔다'));
    const back = css.replace(/calc\((-?[\d.]+) \* var\(--u\)\)/g, '$1px'), src = fs.readFileSync(path.join(ROOT, g, 'src/style.css'), 'utf8'), show = /#showBar/.test(css) ? fs.readFileSync(path.join(ROOT, 'kit/show.css'), 'utf8') : '';      // 「힌트」를 쓰는 게임은 kit/show.css 도 함께 묶는다
    ok(back.includes(src) && back.includes(show), P('바꿔 넣은 것을 되돌리면 원본 스타일과 글자까지 같다(숫자 · 부호가 그대로)'));
    const media = css.match(/@media[^{]*\{/g) || [];
    ok(media.some(m => /\(max-width: \d+px\)/.test(m)) && media.every(m => !m.includes('var(')), P('@media 조건은 진짜 창 크기(px)를 그대로 본다: ' + media.join(' ').slice(0, 120)));

    // ---------- 2. --u ----------
    const low = (w, h) => LOW[g] && w >= LOW[g][0] && h >= LOW[g][1] ? Math.min(w / BW, h / BH) : 1;
    for (const [w, h, want] of [[BW, BH, 1], [BW - 40, BH + 200, low(BW - 40, BH + 200)], [BW + 300, BH - 30, low(BW + 300, BH - 30)], [BW + 300, 540, 1], [800, 600, 1], [2 * BW, 2 * BH, 2], [1920, 1080, Math.min(1920 / BW, 1080 / BH)], [3840, 2160, Math.min(3840 / BW, 2160 / BH)]]) {
      const page = await open(browser, g, { viewport: { width: w, height: h } }), u = await unit(page), fs0 = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
      const ju = await page.evaluate(() => JU.unit()), ju2 = await page.evaluate(async ([w2, h2]) => { window.dispatchEvent(new Event('resize')); return JU.unit(); }, [w, h]);
      ok(Math.abs(ju - want) < .01 && ju2 === ju, P(`${w}×${h}: 흔들림 · 튀는 조각도 같은 배율을 쓴다 (${ju.toFixed(3)})`));
      const px = SMALL[g] && (w <= SMALL[g][0] || h <= SMALL[g][1]) ? SMALL[g][2] : TEXT[g] || 15;
      ok(Math.abs(u - want) < .002 && Math.abs(fs0 - px * want) < .05, P(`${w}×${h}: 배율 ${u.toFixed(3)} (바라는 값 ${want.toFixed(3)}) · 본문 글자 ${fs0.toFixed(1)}px`));
      await page.context().close();
    }
    { const page = await open(browser, g, { ...devices['iPhone 14'] }), u = await unit(page); ok(Math.abs(u - 1) < .002, P('휴대폰: 배율 1 그대로 (' + u.toFixed(3) + ')')); await page.context().close(); }

    // ---------- 3. 두 배 창 = 두 배 화면 ----------
    {
      const a = await open(browser, g, { viewport: { width: BW, height: BH } }), b = await open(browser, g, { viewport: { width: 2 * BW, height: 2 * BH } });
      const ta = TOURS[g](a), tb = TOURS[g](b); let states = 0, boxes = 0;
      for (;;) {
        const x = await ta.next(), y = await tb.next(); if (x.done || y.done) { ok(x.done && y.done, P('두 창이 같은 차례로 끝난다')); break; }
        ok(x.value === y.value, P('같은 화면: ' + x.value + ' / ' + y.value));
        const ra = await rects(a), rb = await rects(b); states++;
        ok(ra.length === rb.length && ra.length > 8, P(`${x.value}: 칸 수가 같다 (${ra.length} / ${rb.length})`));
        const off = [];
        for (let i = 0; i < Math.min(ra.length, rb.length); i++) {
          const p = ra[i], q = rb[i]; boxes++;
          if (p[0] !== q[0]) { off.push('다른 칸 ' + p[0].split('>').pop() + ' / ' + q[0].split('>').pop()); continue; }
          for (let k = 1; k <= 4; k++) if (Math.abs(q[k] - 2 * p[k]) > Math.max(/-show$/.test(x.value) ? 8 : SLACK[g] || 4, .03 * Math.abs(q[k]))) { off.push(`${p[0].split('>').pop()} ${'xywh'[k - 1]} ${p[k]} → ${q[k]}`); break; }      // 글줄 높이는 글꼴마다 반올림이 달라 3%까지 봐준다(안 커진 칸은 50%쯤 어긋난다)
        }
        ok(off.length === 0, P(`${x.value}: 칸마다 자리 · 크기가 두 배 (어긋난 칸 ${off.length}개: ${off.slice(0, 4).join(' | ')})`));
      }
      ok(states >= 6 && boxes > 300, P(`견준 화면 ${states}개 · 칸 ${boxes}개`));
      ok(a.errs.length + b.errs.length === 0, P('콘솔 오류 없음: ' + a.errs.concat(b.errs).slice(0, 2).join(' | ')));
      await a.context().close(); await b.context().close();
    }

    // ---------- 4. 여러 창 크기에서 넘치지 않는다 ----------
    for (const [w, h] of SIZES.concat(LOW[g] ? [LOW[g], [LOW[g][0], 900], [1200, 609], [1440, 640]] : [])) {
      const page = await open(browser, g, { viewport: { width: w, height: h } }), u = await unit(page), spill = [];
      for await (const name of TOURS[g](page)) {
        const o = await over(page); if (Object.keys(o).length) spill.push(name + ' ' + JSON.stringify(o));
        if (['c0-asked', 'd0-slip', 'd0-hear', 'mm-g1-face'].includes(name)) {      // 놀이 화면이 창을 채운다
          const m = await page.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(), gate = document.querySelector('#gate'), a = (!gate && document.querySelector('#desk') || document.querySelector('#court')).getBoundingClientRect(), main = gate ? q('#gate') : document.querySelector('#sheet') ? q('#sheet') : document.querySelector('#slip') ? q('#slip') : q('#plaint'); return { desk: a.width / innerWidth, main: main.width, btn: Math.min(...[...document.querySelectorAll('#hud button')].map(b => b.getBoundingClientRect().height)) }; });
          ok(m.desk > .97 && m.main >= .5 * BW * u, P(`${w}×${h}: 놀이 화면이 창 너비를 쓰고 가운데 종이가 배율만큼 넓다 (판 ${(m.desk * 100).toFixed(0)}% · 종이 ${m.main.toFixed(0)}px)`));
          ok(m.btn >= 24 * u - 1, P(`${w}×${h}: 단추가 배율만큼 크다 (${m.btn.toFixed(0)}px · 배율 ${u.toFixed(2)})`));
        }
      }
      ok(spill.length === 0, P(`${w}×${h} (배율 ${u.toFixed(2)}): 넘친 화면 없음 ${spill.slice(0, 3).join(' | ')}`));
      ok(page.errs.length === 0, P(`${w}×${h}: 콘솔 오류 없음 ${page.errs.slice(0, 2).join(' | ')}`));
      if (w === 1920) { await page.setViewportSize({ width: BW, height: BH }); await page.waitForFunction(() => innerWidth && Math.abs(JU.unit() - 1) < .01, null, { timeout: 4000 }).catch(() => {}); ok(Math.abs(await unit(page) - 1) < .002 && Math.abs(await page.evaluate(() => JU.unit()) - 1) < .01, P('창을 줄이면 그 자리에서 배율이 1 로 돌아온다')); }
      await page.context().close();
    }

    // ---------- 5. 설계 크기 · 휴대폰에서는 px 원본과 같은 화면 ----------
    const raw = path.join(os.tmpdir(), `fit-raw-${g}-${process.pid}.html`);
    fs.writeFileSync(raw, html.replace(css, () => '<style>\n' + src + '\n' + show));
    for (const [label, opt] of [[`${BW}×${BH}`, { viewport: { width: BW, height: BH } }], ['휴대폰', { ...devices['iPhone 14'] }]]) {
      const a = await open(browser, g, opt, raw), b = await open(browser, g, opt), ta = TOURS[g](a), tb = TOURS[g](b), off = []; let states = 0;
      for (;;) {
        const x = await ta.next(), y = await tb.next(); if (x.done || y.done) break; states++; if (/-show$/.test(x.value)) continue;      // 보여 주는 동안에는 판이 띠만큼 줄어든다(px 원본에는 그 배율이 없다)
        const ra = await rects(a), rb = await rects(b);
        if (ra.length !== rb.length) { off.push(`${x.value} 칸 수 ${ra.length} / ${rb.length}`); continue; }
        for (let i = 0; i < ra.length; i++) if (ra[i][0] !== rb[i][0] || [1, 2, 3, 4].some(k => Math.abs(ra[i][k] - rb[i][k]) > 1)) { off.push(`${x.value} ${ra[i][0].split('>').pop()} ${ra[i].slice(1).join(',')} → ${rb[i].slice(1).join(',')}`); break; }
      }
      ok(states >= 6 && off.length === 0, P(`${label}: px 원본과 칸 자리가 같다 (화면 ${states}개 · 다른 곳 ${off.length}: ${off.slice(0, 3).join(' | ')})`));
      await a.context().close(); await b.context().close();
    }
    fs.unlinkSync(raw);
  }
  await browser.close();
  console.log(bad.length ? `fit 실패 ${bad.length}개 / 확인 ${n}개` : `fit ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
