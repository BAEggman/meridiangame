/* 시연판에만 있는 소리. 게임의 소리는 build.py 가 게임마다의 파일에서 그대로 가져온다. 하늘과 물건의 결(비 · 불 · 바람 …)은 kit/weather.js 에 있다. */
Object.assign(JU.SFX, {
  // 화투의 녹음(build.py 가 hw_ 를 붙여 넣는다)
  hw(A, t, o = {}) { JU.rec(A, t, (o.n || []).map(n => 'hw_' + n), { g: (o.v || .6) * .78, rate: o.r || 1 }); },
});
