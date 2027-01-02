#!/usr/bin/env python3
"""정기호 — 한 파일로 묶기.
  python3 -I build.py --site  →  index.html       (사이트에 올라가는 것)
  python3 -I build.py         →  dist/index.html  (claude.ai 미리 보기 페이지용 · 저장소에는 안 넣음)
src/index.tpl.html 의 다섯 자리에 style.css · 입체 엔진(three.js · MIT) + 입체 화면 틀(games/kit/s3.js) · 소리 · 떨림 · 컨트롤러 · 힌트 틀 · 규칙(data.js + core.js) · 화면(props.js + ship.js + hint.js + app.js)을 그대로 넣는다.
경락 열두 인물과 六淫의 입체 모형은 장부 장기의 것(../mockup3/src/props.js)을 그대로 가져다 쓴다."""
import os, runpy, sys

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, '../games/kit')
rd = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()
kt = lambda p: open(os.path.join(KIT, p), encoding='utf-8').read()
fit_css = runpy.run_path(os.path.join(KIT, 'fit.py'))['fit_css']      # 창 크기에 맞춰 화면을 통째로 키운다
BASE = (1180, 700)      # 설계 크기
LOW = (860, 520)        # 이만큼은 되는 창에서는 통째로 줄인다. 더 좁거나 낮으면(휴대폰) style.css 의 좁은 화면 꼴

TALL = '\n@media (orientation: portrait) { :root { --u: max(.8px, min(100vw / 440, 100vh / 940)); } }\n'      # 세운 화면은 설계 크기가 휴대폰이다
SHOW = '\n@media (min-width: 861px) and (min-height: 520px) and (orientation: landscape) { :root.showing { --u: min(100vw / 1180, 89.5vh / 700); } }\n'      # 힌트의 띠가 뜨면 그만큼 줄인다

tpl = rd('src/index.tpl.html')
parts = {
    '/*{{CSS}}*/': fit_css(rd('src/style.css') + '\n' + kt('show.css').replace('100vw / 1024, 89.5vh / 700', '100vw / 1180, 89.5vh / 700'), *BASE, low=LOW) + TALL + SHOW,
    '/*{{THREE}}*/': '/* three.js r188 (필요한 것만 묶음)\n' + kt('three/LICENSE').strip() + '\n*/\n' + kt('three/three.min.js') + '\n' + kt('s3.js'),
    '/*{{KIT}}*/': '\n'.join(kt(f) for f in ['sounds.js', 'grain.js', 'feel.js', 'juice.js', 'pad.js', 'dual.js', 'hanja.js', 'show.js']) + '\n' + rd('src/feel.js'),
    '/*{{CORE}}*/': rd('src/data.js') + '\n' + rd('src/core.js'),
    '/*{{APP}}*/': rd('../mockup3/src/props.js') + '\n' + rd('src/ship.js') + '\n' + rd('src/hint.js') + '\n' + rd('src/app.js'),
}
for k, v in parts.items():
    if tpl.count(k) != 1:
        sys.exit('자리 표시가 하나가 아님: ' + k)
    if '</script' in v.lower():
        sys.exit('묶을 수 없는 글자(</script)가 들어 있음: ' + k)
    tpl = tpl.replace(k, v)
if '--site' in sys.argv:      # 사이트용: 미리 보기 페이지에만 있는 것을 바꾼다
    for a, b in [('<meta name="claude:search" ', '<meta name="description" '),
                 ('<div class="row plat"><claude-share></claude-share><claude-comment></claude-comment></div>',
                  '<div class="row plat"><a class="pill" href="../mockup/" style="text-decoration:none">다른 게임</a></div>')]:
        if tpl.count(a) != 1:
            sys.exit('사이트용으로 바꿀 자리가 하나가 아님: ' + a[:40])
        tpl = tpl.replace(a, b)
    out = os.path.join(HERE, 'index.html')
else:
    os.makedirs(os.path.join(HERE, 'dist'), exist_ok=True)
    out = os.path.join(HERE, 'dist', 'index.html')
open(out, 'w', encoding='utf-8').write(tpl)
print(out, len(tpl.encode('utf-8')), 'bytes')
