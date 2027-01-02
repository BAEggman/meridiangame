#!/usr/bin/env python3
"""사암 조각보 — 한 파일로 묶기.
  python3 -I build.py --site  →  index.html       (사이트에 올라가는 것)
  python3 -I build.py         →  dist/index.html  (claude.ai 미리 보기 페이지용 · 저장소에는 안 넣음)
src/index.tpl.html 의 다섯 자리에 style.css + 힌트 띠(games/kit/show.css) · 사암 표(games/kit/saam.json) · 소리 · 떨림 · 컨트롤러 · 힌트 틀 · 규칙(core.js) · 화면(cloth.js + hint.js + app.js)을 그대로 넣는다.
style.css 의 px 는 games/kit/fit.py 가 창 크기에 비례하는 길이로 바꿔 넣는다."""
import json, os, runpy, sys

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, '../games/kit')
rd = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()
kt = lambda p: open(os.path.join(KIT, p), encoding='utf-8').read()
fit_css = runpy.run_path(os.path.join(KIT, 'fit.py'))['fit_css']
BASE = (1024, 700)      # 설계 크기(힌트 띠 show.css 의 셈과 같아야 한다)
LOW = (861, 560)        # 이만큼은 되는 창에서는 통째로 줄인다. 더 좁거나 낮으면(휴대폰) style.css 의 좁은 화면 꼴

tpl = rd('src/index.tpl.html')
parts = {
    '/*{{CSS}}*/': fit_css(rd('src/style.css') + '\n' + kt('show.css'), *BASE, low=LOW),
    '/*{{DATA}}*/': json.dumps(json.loads(kt('saam.json')), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c'),
    '/*{{KIT}}*/': '\n'.join(kt(k + '.js') for k in ['sounds', 'grain', 'feel', 'juice', 'pad', 'dual', 'stats', 'hanja', 'show']) + '\n' + rd('src/feel.js') + '\n' + rd('src/sfx.js'),
    '/*{{CORE}}*/': rd('src/core.js'),
    '/*{{APP}}*/': '\n'.join(rd('src/' + k) for k in ['cloth.js', 'hint.js', 'app.js']),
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
