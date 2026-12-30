#!/usr/bin/env python3
"""약령시 화투 — 한 파일로 묶기.
  python3 -I build.py --site  →  index.html       (사이트에 올라가는 것)
  python3 -I build.py         →  dist/index.html  (claude.ai 미리 보기 페이지용 · 저장소에는 안 넣음)
src/index.tpl.html 의 다섯 자리에 style.css · data.json · sounds.js · core.js · app.js 를 그대로 넣는다(줄이지 않음).
sounds.js 는 gen_sounds.py 가 만든 것(녹음을 다듬은 소리)이다. 소리 자리에 ../kit/voice.js(추임새 · 녹음은 ../kit/voice/ 에 따로) · grain.js + feel.js(떨림) · dual.js(듀얼센스 잇기) · stats.js(한의카드 플레이 통계에 판을 적는 장치) · src/feel.js(이 놀이에만 있는 떨림)도 함께 넣는다."""
import json, os, runpy, sys

HERE = os.path.dirname(os.path.abspath(__file__))
fit_css = runpy.run_path(os.path.join(HERE, '../kit/fit.py'))['fit_css']      # 창 크기에 맞춰 화면을 통째로 키운다
BASE = (1280, 760)      # 설계 크기
rd = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()

tpl = rd('src/index.tpl.html')
data = json.dumps(json.loads(rd('data.json')), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
parts = {'/*{{CSS}}*/': fit_css(rd('src/style.css'), *BASE), '/*{{DATA}}*/': data, '/*{{SND}}*/': '\n'.join(map(rd, ('src/sounds.js', '../kit/voice.js', '../kit/grain.js', '../kit/feel.js', '../kit/dual.js', '../kit/stats.js', 'src/feel.js'))), '/*{{CORE}}*/': rd('src/core.js'), '/*{{APP}}*/': rd('src/app.js')}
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
