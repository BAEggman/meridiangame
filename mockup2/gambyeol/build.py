#!/usr/bin/env python3
"""유전 감별기 — 한 파일로 묶기.
  python3 -I build.py --site  →  index.html       (사이트에 올라가는 것)
  python3 -I build.py         →  dist/index.html  (claude.ai 미리 보기 페이지용 · 저장소에는 안 넣음)
src/index.tpl.html 의 네 자리에 style.css · 소리 · 떨림 · 컨트롤러 · 통계 틀 · 규칙(data.js + core.js) · 화면(art.js + app.js)을 그대로 넣는다."""
import os, runpy, sys

HERE = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()
fit_css = runpy.run_path(os.path.join(HERE, '../../games/kit/fit.py'))['fit_css']      # 창 크기에 맞춰 화면을 통째로 키운다
BASE = (1024, 700)      # 설계 크기: 가장 꽉 찬 화면(가족 그림 넷 · 후보 여섯)이 넘치지 않는 가장 작은 창
LOW = (760, 475)        # 이만큼은 되는 창에서는 통째로 줄인다. 더 좁거나 낮으면(휴대폰) style.css 의 좁은 화면 꼴

tpl = rd('src/index.tpl.html')
kit = '\n'.join(rd('../../games/kit/' + f) for f in ['sounds.js', 'grain.js', 'feel.js', 'juice.js', 'pad.js', 'dual.js', 'stats.js']) + '\n' + rd('src/feel.js')
parts = {'/*{{CSS}}*/': fit_css(rd('src/style.css'), *BASE, low=LOW), '/*{{KIT}}*/': kit, '/*{{CORE}}*/': rd('src/data.js') + '\n' + rd('src/core.js'), '/*{{APP}}*/': rd('src/art.js') + '\n' + rd('src/app.js')}
for k, v in parts.items():
    if tpl.count(k) != 1:
        sys.exit('자리 표시가 하나가 아님: ' + k)
    if '</script' in v.lower():
        sys.exit('묶을 수 없는 글자(</script)가 들어 있음: ' + k)
    tpl = tpl.replace(k, v)
if '--site' in sys.argv:      # 사이트용: 미리 보기 페이지에만 있는 것을 바꾼다
    for a, b in [('<meta name="claude:search" ', '<meta name="description" '),
                 ('<div class="row plat"><claude-share></claude-share><claude-comment></claude-comment></div>',
                  '<div class="row plat"><a class="pill" href="../" style="text-decoration:none">다른 게임</a></div>')]:
        if tpl.count(a) != 1:
            sys.exit('사이트용으로 바꿀 자리가 하나가 아님: ' + a[:40])
        tpl = tpl.replace(a, b)
    out = os.path.join(HERE, 'index.html')
else:
    os.makedirs(os.path.join(HERE, 'dist'), exist_ok=True)
    out = os.path.join(HERE, 'dist', 'index.html')
open(out, 'w', encoding='utf-8').write(tpl)
print(out, len(tpl.encode('utf-8')), 'bytes')
