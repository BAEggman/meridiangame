#!/usr/bin/env python3
"""명문 · 심포 · 삼초 시제품 셋 — 한 파일로 묶기.
  python3 -I build.py --site  →  index.html       (사이트에 올라가는 것: /mockup/)
  python3 -I build.py         →  dist/index.html  (claude.ai 미리 보기 페이지용 · 저장소에는 안 넣음)
소리 · 떨림 · 독음 · 컨트롤러 틀(../games/kit)과 학설 자료 · 물건 그림(../games/munjigi)은 이 저장소의 것을 그대로 가져온다."""
import json, os, runpy, sys
HERE = os.path.dirname(os.path.abspath(__file__))
GAMES = os.path.join(HERE, '../games')
rd = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()
kitf = lambda p: open(os.path.join(GAMES, p), encoding='utf-8').read()
fit_css = runpy.run_path(os.path.join(GAMES, 'kit/fit.py'))['fit_css']      # 창 크기에 맞춰 화면을 통째로 키운다
BASE, LOW = (1180, 760), (900, 580)      # 설계 크기 · 이만큼은 되는 창에서는 통째로 줄인다

tpl = rd('src/index.tpl.html')
data = json.dumps(json.loads(kitf('munjigi/data.json')), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
kit = '\n'.join(kitf('kit/' + f) for f in ['sounds.js', 'grain.js', 'feel.js', 'juice.js', 'hanja.js', 'pad.js', 'dual.js'])
css = [fit_css(rd('src/' + f), *BASE, low=LOW) for f in ['common.css', 'a.css', 'b.css', 'c.css']]
css = '\n'.join([css[0]] + [c.split('\n', 3)[3] for c in css[1:]])      # 크기를 재는 머리 석 줄은 한 번만 둔다
parts = {'/*{{CSS}}*/': css, '/*{{KIT}}*/': kit, '/*{{DATA}}*/': data,
         '/*{{LIB}}*/': kitf('munjigi/src/icons.js').replace("'use strict';", '', 1) + '\n' + rd('src/keys.js') + '\n' + rd('src/common.js'),
         '/*{{GAMES}}*/': '\n'.join(rd('src/' + f) for f in ['a_core.js', 'a_app.js', 'b_core.js', 'b_story.js', 'b_art.js', 'b_app.js', 'c_core.js', 'c_app.js', 'home.js'])}
for k, v in parts.items():
    if tpl.count(k) != 1:
        sys.exit('자리 표시가 하나가 아님: ' + k)
    if k != '/*{{DATA}}*/' and '</script' in v.lower():
        sys.exit('묶을 수 없는 글자(</script)가 들어 있음: ' + k)
    tpl = tpl.replace(k, v)
if '--site' in sys.argv:      # 사이트용: 미리 보기 페이지에만 있는 것을 바꾼다
    a = '<meta name="claude:search" '
    if tpl.count(a) != 1:
        sys.exit('사이트용으로 바꿀 자리가 하나가 아님: ' + a)
    tpl = tpl.replace(a, '<meta name="description" ')
    out = os.path.join(HERE, 'index.html')
else:
    os.makedirs(os.path.join(HERE, 'dist'), exist_ok=True)
    out = os.path.join(HERE, 'dist/index.html')
open(out, 'w', encoding='utf-8').write(tpl)
print(os.path.relpath(out, HERE), len(tpl.encode('utf-8')), 'bytes')
