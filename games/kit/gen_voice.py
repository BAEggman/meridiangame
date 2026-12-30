#!/usr/bin/env python3
"""추임새 꾸러미 만들기.   python3 -I gen_voice.py <소리_mp3.zip>
zip 안의 <목소리>/<말>_<녹음>.mp3 를 다시 누르지 않고 그대로 글자(base64)로 바꿔 voice/<목소리><녹음>.js 스물네 개로 묶는다.
꾸러미 하나에 쉰두 마디가 다 들어간다. 녹음 2 에 없는 말과 USE1 에 적은 말은 같은 목소리의 녹음 1 을 쓴다. 게임 페이지에는 넣지 않고 voice.js 가 판마다 필요한 것만 받는다."""
import base64, os, re, sys, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'voice')
USE1 = {'Kjjok', 'Fssane'}      # 녹음 2 가 너무 짧거나(0.12초) 너무 늘어진(2.6초) 말
if len(sys.argv) != 2:
    sys.exit(__doc__)
got = {}
with zipfile.ZipFile(sys.argv[1]) as z:
    for n in z.namelist():
        m = re.fullmatch(r'([A-L])/([a-z0-9]+)_([12])\.mp3', n)
        if m:
            got[m.group(1), m.group(3), m.group(2)] = z.read(n)
voices, lines = sorted({k[0] for k in got}), sorted({k[2] for k in got})
os.makedirs(OUT, exist_ok=True)
size = 0
for v in voices:
    for t in '12':
        rows = []
        for i in lines:
            b = (v + i not in USE1 and got.get((v, t, i))) or got.get((v, '1', i))
            if not b:
                sys.exit('없는 소리: %s %s' % (v, i))
            rows.append('"%s":"%s"' % (i, base64.b64encode(b).decode()))
        s = 'VO.pack("%s%s",{\n%s\n});\n' % (v, t, ',\n'.join(rows))
        open(os.path.join(OUT, v + t + '.js'), 'w', encoding='ascii').write(s)
        size += len(s)
print('목소리 %d · 말 %d · 꾸러미 %d · %.1f MB' % (len(voices), len(lines), len(voices) * 2, size / 1e6))
