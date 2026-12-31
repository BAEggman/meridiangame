#!/usr/bin/env python3
"""쿵덕 사암 — 한 파일로 묶기.
  python3 -I build.py --site  →  index.html       (사이트에 올라가는 것)
  python3 -I build.py         →  dist/index.html  (claude.ai 미리 보기 페이지용 · 저장소에는 안 넣음)
src/index.tpl.html 의 자리에 style.css · 함께 쓰는 틀(games/kit) · 음경 여섯의 혈과 처방(games/kit/saam.json) · 추임새 몇 마디(games/kit/voice) · 규칙 · 소리 · 그림 · 화면을 넣는다."""
import json, os, re, runpy, sys

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, '../games/kit')
rd = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()
kt = lambda p: open(os.path.join(KIT, p), encoding='utf-8').read()
fit_css = runpy.run_path(os.path.join(KIT, 'fit.py'))['fit_css']
BASE, LOW = (1024, 620), (760, 470)
TALL = '\n@media (orientation: portrait) { :root { --u: max(1px, min(100vw / 440, 100vh / 860)); } }\n'
SHORT = {'足臨泣': '임읍', '足三里': '삼리', '足通谷': '통곡'}      # 사용자가 노래와 문장에서 부르는 이름


def saam():
    """음경 여섯만 뽑는다. 혈은 오행 차례(木火土金水 = 井滎兪經合)로 놓인다."""
    d = json.load(open(os.path.join(KIT, 'saam.json'), encoding='utf-8'))
    pts, name = d['pts'], lambda p: dict(han=p['han'], ko=SHORT.get(p['han'], p['ko']))
    ben = lambda m: next(pts[i] for i in m['pts'] if pts[i]['el'] == m['el'])
    yin = [m for m in d['mer'] if not m['yy']]
    row = lambda yy: [dict(name(ben(m)), m=m['id']) for e in range(5) for m in d['mer'] if m['yy'] == yy and m['lend'] and m['el'] == e]
    mer = {m['id']: dict(han=m['han'], ko=m['ko'], el=m['el'], pts=[name(pts[i]) for i in sorted(m['pts'], key=lambda i: pts[i]['el'])]) for m in yin}
    say = {r['m'] + ('+' if r['g'] > 0 else '-'): r['say'] for r in d['rx'] if r['m'] in mer}
    return 'const SAAM = ' + json.dumps(dict(line=row(0), foreign=row(1), mer=mer, say=say), ensure_ascii=False, separators=(',', ':')) + ';'


def cheers():
    """맞고에서 쓰는 추임새 녹음 가운데 이 놀이에 맞는 말만: 얼씨구 · 좋다 · 어이쿠 · 났네 났어."""
    out = {}
    for who in 'BCEL':
        pack = kt('voice/%s1.js' % who)
        for word in ('eol', 'good', 'win2'):
            out[who + word] = re.search(r'"%s":"([^"]+)"' % word, pack).group(1)
    return 'const CHEER = ' + json.dumps(out, separators=(',', ':')) + ';'


def main():
    tpl = rd('src/index.tpl.html')
    parts = {
        '/*{{CSS}}*/': fit_css(rd('src/style.css'), *BASE, low=LOW) + TALL,
        '/*{{KIT}}*/': '\n'.join(kt(f) for f in ['sounds.js', 'grain.js', 'feel.js', 'juice.js', 'pad.js', 'dual.js', 'stats.js']),
        '/*{{CORE}}*/': saam() + '\n' + rd('src/core.js'),
        '/*{{SOUND}}*/': cheers() + '\n' + rd('src/sound.js'),
        '/*{{APP}}*/': rd('src/scene.js') + '\n' + rd('src/app.js'),
    }
    for k, v in parts.items():
        if tpl.count(k) != 1:
            sys.exit('자리 표시가 하나가 아님: ' + k)
        if '</script' in v.lower():
            sys.exit('묶을 수 없는 글자(</script)가 들어 있음: ' + k)
        tpl = tpl.replace(k, v)
    if '--site' in sys.argv:
        for a, b in [('<meta name="claude:search" ', '<meta name="description" ')]:
            if tpl.count(a) != 1:
                sys.exit('사이트용으로 바꿀 자리가 하나가 아님: ' + a[:40])
            tpl = tpl.replace(a, b)
        out = os.path.join(HERE, 'index.html')
    else:
        os.makedirs(os.path.join(HERE, 'dist'), exist_ok=True)
        out = os.path.join(HERE, 'dist', 'index.html')
    open(out, 'w', encoding='utf-8').write(tpl)
    print(out, len(tpl.encode('utf-8')), 'bytes')


if __name__ == '__main__':
    if '--data' in sys.argv:
        print(saam())      # 검사가 읽는다
    else:
        main()
