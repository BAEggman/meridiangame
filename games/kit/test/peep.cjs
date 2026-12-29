// 게임마다의 화면 검사가 함께 쓰는 것: 「힌트」(kit/show.js)를 열어 대신 두기가 시작되는지 보고 바로 그만둔다. 끝까지 가는지 · 판을 되돌려 놓는지는 show.cjs 가 본다.
//   ok(await peep(page), '힌트')                                  윗줄의 단추로 연다
//   ok(await peep(page, () => page.keyboard.press('e')), 'E')     다른 길로 연다
module.exports = async (page, open = () => page.evaluate(() => document.querySelector('#hud [data-act="hint"]').click())) => {
  await open(); const on = await page.evaluate(() => { const on = SH.on && (window.JINBEOP || window.GURI || window.MULGIL).G.demo === true; SH.stop(); return on; });
  await page.waitForFunction(() => !SH.on); return on;
};
