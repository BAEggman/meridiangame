#!/usr/bin/env python3
"""복불복 장독대 — 한 파일로 묶기.
  python3 -I build.py --site  →  index.html       (사이트에 올라가는 것)
  python3 -I build.py         →  dist/index.html  (claude.ai 미리 보기 페이지용 · 저장소에는 안 넣음)
src/index.tpl.html 의 다섯 자리에 style.css · 입체 엔진(three.js · MIT) + 입체 화면 틀(games/kit/s3.js) · 소리 · 떨림 · 컨트롤러 · 힌트 틀 · 규칙(data.js + core.js) · 화면(props.js + world.js + app.js)을 그대로 넣는다.
처방 자료는 여기 적지 않는다: games/kit/saam.json(정본 = sketchy src/saam/table.json)에서 음경 여섯만 뽑아 data.js 의 자리에 넣는다."""
import json, os, runpy, sys

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, '../games/kit')
rd = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()
kt = lambda p: open(os.path.join(KIT, p), encoding='utf-8').read()
fit_css = runpy.run_path(os.path.join(KIT, 'fit.py'))['fit_css']      # 창 크기에 맞춰 화면을 통째로 키운다
BASE = (1024, 620)      # 설계 크기
LOW = (760, 470)        # 이만큼은 되는 창에서는 통째로 줄인다. 더 좁거나 낮으면(휴대폰) style.css 의 좁은 화면 꼴

saam = json.loads(kt('saam.json'))
yin = {m['id'] for m in saam['mer'] if not m['yy']}
name = lambda i: [saam['pts'][i]['han'], saam['pts'][i]['ko']]
SAAM = json.dumps({'mer': [{'id': m['id'], 'han': m['han'], 'ko': m['ko'], 'el': m['el'], 'pts': [name(i) for i in m['pts']]} for m in saam['mer'] if m['id'] in yin],
                   'rx': [{'m': r['m'], 'g': r['g'], 'bu': r['bu'], 'xi': r['xi'], 'p': [name(i) for i in r['p']]} for r in saam['rx'] if r['m'] in yin]}, ensure_ascii=False, separators=(',', ':'))
data_js = rd('src/data.js')
if data_js.count('/*{{SAAM}}*/null') != 1:
    sys.exit('data.js 에 처방 자료 자리가 하나가 아님')
data_js = data_js.replace('/*{{SAAM}}*/null', SAAM)

TALL = '\n@media (orientation: portrait) { :root { --u: max(1px, min(100vw / 440, 100vh / 860)); } }\n'      # 세운 화면은 설계 크기가 휴대폰이다

tpl = rd('src/index.tpl.html')
parts = {
    '/*{{CSS}}*/': kt('show.css') + '\n' + fit_css(rd('src/style.css'), *BASE, low=LOW) + TALL,
    '/*{{THREE}}*/': '/* three.js r188 (필요한 것만 묶음)\n' + kt('three/LICENSE').strip() + '\n*/\n' + kt('three/three.min.js') + '\n' + kt('s3.js'),
    '/*{{KIT}}*/': '\n'.join(kt(f) for f in ['sounds.js', 'grain.js', 'feel.js', 'juice.js', 'water.js', 'pad.js', 'dual.js', 'stats.js', 'show.js']) + '\n' + rd('src/feel.js'),
    '/*{{CORE}}*/': data_js + '\n' + rd('src/core.js'),
    '/*{{APP}}*/': rd('src/props.js') + '\n' + rd('src/world.js') + '\n' + rd('src/app.js'),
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
