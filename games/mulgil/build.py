#!/usr/bin/env python3
"""열두 물길 — 한 파일로 묶기.
  python3 -I build.py --site  →  index.html       (사이트에 올라가는 것)
  python3 -I build.py         →  dist/index.html  (claude.ai 미리 보기 페이지용 · 저장소에는 안 넣음)
src/index.tpl.html 의 다섯 자리에 style.css + ../kit/show.css · ../kit/saam.json(사암 자료) · ../kit/sounds.js(녹음) + ../kit/grain.js + feel.js(떨림) + juice.js(소리 · 손맛) + pad.js(컨트롤러) + dual.js(듀얼센스 잇기) + stats.js(플레이 통계) + show.js(힌트: 대신 두어 보이기) + weather.js(하늘의 소리) + src/feel.js(이 놀이에만 있는 떨림) + ../kit/hanja.js(독음) · core.js · icons.js + hint.js + app.js 를 그대로 넣는다(줄이지 않음).
style.css 의 px 는 ../kit/fit.py 가 창 크기에 비례하는 길이로 바꿔 넣는다(설계 크기 BASE 보다 큰 창에서 화면이 통째로 커진다)."""
import json, os, runpy, sys

HERE = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()
fit_css = runpy.run_path(os.path.join(HERE, '../kit/fit.py'))['fit_css']      # 창 크기에 맞춰 화면을 통째로 키운다
BASE = (1024, 700)      # 설계 크기: 가장 꽉 찬 화면(열두 강 · 못 다섯 · 패 스무 장 남짓)이 넘치지 않는 가장 작은 창
LOW = (861, 560)        # 설계 크기보다 작아도 이만큼은 되는 창에서는 통째로 줄인다. 더 좁거나 낮으면(휴대폰 · 눕힌 휴대폰) style.css 의 좁은 화면 꼴

tpl = rd('src/index.tpl.html')
data = json.dumps(json.loads(rd('../kit/saam.json')), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
kit = rd('../kit/sounds.js') + '\n' + rd('../kit/grain.js') + '\n' + rd('../kit/feel.js') + '\n' + rd('../kit/juice.js') + '\n' + rd('../kit/pad.js') + '\n' + rd('../kit/dual.js') + '\n' + rd('../kit/stats.js') + '\n' + rd('../kit/show.js') + '\n' + rd('../kit/hanja.js') + '\n' + rd('../kit/water.js') + '\n' + rd('../kit/weather.js') + '\n' + rd('src/feel.js')
parts = {'/*{{CSS}}*/': fit_css(rd('src/style.css') + '\n' + rd('../kit/show.css'), *BASE, low=LOW), '/*{{DATA}}*/': data, '/*{{KIT}}*/': kit, '/*{{CORE}}*/': rd('src/core.js'), '/*{{APP}}*/': rd('src/icons.js') + '\n' + rd('src/hint.js') + '\n' + rd('src/app.js')}
for k, v in parts.items():
    if tpl.count(k) != 1:
        sys.exit('자리 표시가 하나가 아님: ' + k)
    if k != '/*{{DATA}}*/' and '</script' in v.lower():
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
