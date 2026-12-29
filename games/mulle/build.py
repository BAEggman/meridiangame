#!/usr/bin/env python3
"""천기 물레 — 한 파일로 묶기.
  python3 -I build.py --site  →  index.html       (사이트에 올라가는 것)
  python3 -I build.py         →  dist/index.html  (claude.ai 미리 보기 페이지용 · 저장소에는 안 넣음)
src/index.tpl.html 의 다섯 자리에 style.css · data.json · ../kit/sounds.js(녹음) + ../kit/grain.js + feel.js(떨림) + juice.js(소리 · 손맛) + pad.js(컨트롤러) + dual.js(듀얼센스 잇기) + stats.js(플레이 통계) + weather.js(하늘의 소리) + src/feel.js(이 놀이에만 있는 떨림) · core.js + yeop.js(엽전 놀이의 규칙) · app.js + room.js(엽전 놀이의 화면) 를 그대로 넣는다(줄이지 않음)."""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()

tpl = rd('src/index.tpl.html')
data = json.dumps(json.loads(rd('data.json')), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
kit = rd('../kit/sounds.js') + '\n' + rd('../kit/grain.js') + '\n' + rd('../kit/feel.js') + '\n' + rd('../kit/juice.js') + '\n' + rd('../kit/pad.js') + '\n' + rd('../kit/dual.js') + '\n' + rd('../kit/stats.js') + '\n' + rd('../kit/weather.js') + '\n' + rd('src/feel.js')
app, ROOM = rd('src/app.js'), '/*{{ROOM}}*/'      # 엽전 놀이의 화면은 app.js 안에 끼운다(같은 함수 안의 것을 함께 쓴다)
if app.count(ROOM) != 1:
    sys.exit('자리 표시가 하나가 아님: ' + ROOM)
parts = {'/*{{CSS}}*/': rd('src/style.css'), '/*{{DATA}}*/': data, '/*{{KIT}}*/': kit, '/*{{CORE}}*/': rd('src/core.js') + '\n' + rd('src/yeop.js'), '/*{{APP}}*/': app.replace(ROOM, rd('src/room.js'))}
for k, v in parts.items():
    if tpl.count(k) != 1:
        sys.exit('자리 표시가 하나가 아님: ' + k)
    if k != '/*{{DATA}}*/' and '</script' in v.lower():
        sys.exit('묶을 수 없는 글자(</script)가 들어 있음: ' + k)
    tpl = tpl.replace(k, v)
if '--site' in sys.argv:      # 사이트용: 미리 보기 페이지에만 있는 것을 바꾼다
    for a, b in [('<meta name="claude:search" ', '<meta name="description" '),
                 ('<div class="row plat"><claude-share></claude-share><claude-comment></claude-comment></div>',
                  '<div class="row plat"><a class="pill" href="../" style="color:inherit;text-decoration:none">다른 게임</a></div>')]:
        if tpl.count(a) != 1:
            sys.exit('사이트용으로 바꿀 자리가 하나가 아님: ' + a[:40])
        tpl = tpl.replace(a, b)
    out = os.path.join(HERE, 'index.html')
else:
    os.makedirs(os.path.join(HERE, 'dist'), exist_ok=True)
    out = os.path.join(HERE, 'dist', 'index.html')
open(out, 'w', encoding='utf-8').write(tpl)
print(out, len(tpl.encode('utf-8')), 'bytes')
