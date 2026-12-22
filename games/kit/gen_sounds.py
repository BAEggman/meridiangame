#!/usr/bin/env python3
"""손맛 틀 — 녹음 다듬기.
  python3 -I gen_sounds.py            →  sounds.js  (게임에 묶여 들어가는 녹음)
  python3 -I gen_sounds.py --check    →  만들지 않고 잰 값만 보여 준다
sounds/kenney/ 의 녹음(Kenney · CC0)을 자르고 겹쳐, juice.js 의 악기가 쓰는 소리로 다듬는다. ffmpeg 와 numpy 가 있어야 돈다.
게임의 build.py 는 sounds.js 만 읽으므로 소리를 바꾸지 않으면 이 파일을 돌릴 일이 없다.

녹음으로 바꾼 것은 「물건이 내는 소리」다: 목탁 · 죽비 · 북 테 · 도장 · 둑 · 엽전 · 붓 · 종이 · 서랍 · 부채 · 꽹과리 · 솥 · 불 · 실.
가락(종 · 줄 · 삑 · 징 · 북 · 맥)은 높이를 마음대로 바꿔야 해서 합성으로 둔다.
높이를 바꿔 치는 악기(목탁 · 죽비 · 북 테)는 여기서 기준 높이(REF)에 맞춰 두고, 칠 때 빠르기를 바꿔 높이를 옮긴다."""
import base64, json, os, struct, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'sounds', 'kenney')
SR = 48000          # 다듬는 동안의 표본율
REF = {'wood': 830, 'clack': 1250, 'rim': 620}   # juice.js 의 기본 높이와 같아야 한다(검사가 본다)
CHOP = 961          # chop 녹음에서 가장 센 높이(Hz)
HOLLOW = 315        # impactWood_light 녹음의 높이(Hz)


def ff(args, data=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin'] + args, input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if r.returncode:
        sys.exit('ffmpeg 실패: ' + r.stderr.decode('utf-8', 'replace')[:300])
    return r.stdout


def load(name):
    raw = ff(['-i', os.path.join(SRC, name + '.ogg'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
    return np.frombuffer(raw, dtype='<f4').astype(np.float64)


def fx(x, af, sr_out=SR):
    raw = ff(['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', af, '-ar', str(sr_out), '-ac', '1', '-f', 'f32le', '-'],
             x.astype('<f4').tobytes())
    return np.frombuffer(raw, dtype='<f4').astype(np.float64)


def speed(x, k):
    """k 배 빠르게(1 보다 작으면 느리고 낮게). 테이프를 빨리 · 느리게 돌리는 것과 같다."""
    return x if k == 1 else fx(x, f'asetrate={SR * k:.0f},aresample={SR}')


def cut(x, a, b):
    return x[int(a * SR):int(b * SR)].copy()


def env(x, win=0.001):
    n = max(1, int(SR * win))
    return np.sqrt(np.convolve(x * x, np.ones(n) / n, mode='same'))


def onset(x, frac=0.15):
    e = env(x)
    return int(np.argmax(e > e.max() * frac))


def fade(x, a_ms=0.5, b_ms=12):
    x = x.copy()
    a, b = int(SR * a_ms / 1000), min(len(x), int(SR * b_ms / 1000))
    if a:
        x[:a] *= np.linspace(0, 1, a)
    if b:
        x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x


def norm(x, peak_db=-3.0):
    return x * (10 ** (peak_db / 20) / (np.abs(x).max() + 1e-12))


def mix(length, layers, at_ms=2.0):
    """layers = [(소리, dB, 밀기 ms)]. 저마다 터지는 자리를 at_ms 에 맞춰 겹친다."""
    out = np.zeros(int(SR * length))
    for x, db, shift in layers:
        x = norm(x, 0) * 10 ** (db / 20)
        s = int(SR * (at_ms + shift) / 1000) - onset(x)
        if s < 0:
            x, s = x[-s:], 0
        n = min(len(x), len(out) - s)
        if n > 0:
            out[s:s + n] += x[:n]
    return out


def soft(x, drive=2.0):
    """꼭대기를 둥글게 눌러 겹친 소리를 한 덩어리로 묶는다."""
    x = norm(x, 0)
    return np.tanh(x * drive) / np.tanh(drive)


# ---------- 악기 ----------
def wood(hollow):
    """목탁: 나무를 친 녹음(톡)에 속 빈 울림(한 옥타브 아래)을 겹친다."""
    tok = fx(speed(cut(load('chop'), 0.04, 0.22), REF['wood'] / CHOP), 'highpass=f=250')
    low = speed(cut(load(hollow), 0.0, 0.2), REF['wood'] / 2 / HOLLOW)
    return norm(fade(mix(0.16, [(tok, 0.0, 0.0), (low, -5.0, 0.0)], at_ms=1.5), 0.2, 50))


def clack():
    """죽비 · 서랍 닿는 소리: 마른 나무가 짧게 딱."""
    x = fx(speed(cut(load('chop'), 0.04, 0.16), REF['clack'] / CHOP), 'highpass=f=700')
    return norm(fade(mix(0.075, [(x, 0.0, 0.0)], at_ms=1.5), 0.2, 35))


def rim():
    """북 테: 채가 나무 테를 친다."""
    x = fx(speed(cut(load('chop'), 0.04, 0.2), REF['rim'] / CHOP), 'highpass=f=200')
    low = speed(cut(load('impactWood_light_002'), 0.0, 0.2), REF['rim'] / HOLLOW)
    return norm(fade(mix(0.09, [(x, 0.0, 0.0), (low, -8.0, 0.0)], at_ms=1.5), 0.2, 40))


def stamp(thump, a, b, body):
    """도장: 책상에 내리찍는 녹음(탁) + 주먹만 한 몸통(쿵) + 맨 앞의 딱. 셋의 첫머리를 한 점에 맞춘다."""
    top = fx(cut(load(thump), a, b), 'highpass=f=90')
    low = fx(cut(load(body), 0.0, 0.3), 'lowpass=f=420')
    tick = fx(cut(load('chop'), 0.04, 0.1), 'highpass=f=1500')
    x = soft(mix(0.34, [(top, 0.0, 0.0), (low, -8.0, 0.0), (tick, -9.0, 0.0)], at_ms=3), 2.2)
    return norm(fade(x, 0.3, 90))


def thud(low, top, a, b, skip=0.0):
    """둑: 틀렸을 때. 낮고 막힌 소리에 작은 스피커에서도 남는 가운데 소리를 얹는다."""
    lo = fx(cut(load(low), skip, skip + 0.3), 'highpass=f=60,lowpass=f=1200')
    hi = fx(cut(load(top), a, b), 'highpass=f=150,lowpass=f=1800')
    return norm(fade(mix(0.3, [(lo, 0.0, 0.0), (hi, -1.0, 6.0)], at_ms=4), 0.5, 90))


def coin(name, a, b):
    """엽전 한 닢: 엽전을 만지는 녹음에서 부딪는 순간 하나씩."""
    x = fx(cut(load(name), a, b), 'highpass=f=1500')
    return norm(fade(mix(0.11, [(x, 0.0, 0.0)], at_ms=1.5), 0.2, 45))


def brush(name, a, b):
    """붓: 종이를 쓸고 지나간다(카드가 펠트 위로 미끄러지는 녹음)."""
    x = fx(cut(load(name), a, b), 'highpass=f=400,lowpass=f=9000')
    return norm(fade(x, 18, 90))


def paper(name, a, b):
    """종이 넘기는 소리(책장 넘기는 녹음)."""
    x = fx(cut(load(name), a, b), 'highpass=f=500')
    return norm(fade(x, 4, 60))


def slide():
    """서랍: 나무가 밀려 나오다(낮게 깎은 미끄러지는 소리) 턱에 걸린다(널을 친 소리 + 딱)."""
    rub = fx(speed(cut(load('card-shove-2'), 0.0, 0.085), 0.55), 'lowpass=f=1400,highpass=f=120')
    rub = fade(norm(rub[:int(SR * 0.15)], 0), 25, 30)
    knock = fx(speed(cut(load('impactPlank_medium_000'), 0.0, 0.2), 1.5), 'highpass=f=80')
    tick = fx(speed(cut(load('chop'), 0.04, 0.14), 760 / CHOP), 'highpass=f=300')
    out = np.zeros(int(SR * 0.3))
    out[:len(rub)] += rub * 10 ** (-9 / 20)
    k = mix(0.16, [(knock, -2.0, 0.0), (tick, 0.0, 0.0)], at_ms=2)
    s = int(SR * 0.14)
    out[s:s + len(k)] += k[:len(out) - s]
    return norm(fade(out, 0, 50))


def fan(name, a, b, k):
    """부채: 촤락. 카드를 부채꼴로 펴는 녹음의 끝(스치다가 탁 펴지는 데)을 조금 빠르게 돌린다."""
    x = fx(speed(cut(load(name), a, b), k), 'highpass=f=500')
    return norm(fade(x, 6, 60))


def kkwaeng():
    """꽹과리: 얇은 쇠를 친 녹음 + 맨 앞의 쇠 걸쇠 소리."""
    ring = cut(load('impactMetal_light_003'), 0.0, 0.3)
    hit = fx(cut(load('metalLatch'), 0.03, 0.1), 'highpass=f=2000')
    return norm(fade(mix(0.26, [(ring, 0.0, 0.0), (hit, -9.0, 0.0)], at_ms=1.5), 0.2, 110))


def pot():
    """솥: 쇠솥 뚜껑이 닿는 소리(단로의 화로)."""
    x = fx(cut(load('metalPot1'), 0.085, 0.6), 'highpass=f=150')
    return norm(fade(x, 0.5, 200))


def ignite():
    """불이 붙는 소리: 천이 펄럭이는 녹음을 느리게 돌려 낮춘다(화르륵)."""
    x = fx(speed(cut(load('cloth1'), 0.03, 0.5), 0.72), 'lowpass=f=3200,highpass=f=70')
    return norm(fade(x[:int(SR * 0.6)], 25, 260))


def snap():
    """실이 끊어지는 소리: 날이 스치는 녹음의 첫머리."""
    x = fx(cut(load('knifeSlice2'), 0.012, 0.17), 'highpass=f=1200')
    return norm(fade(x, 0.3, 70))


def build():
    # 이름: (소리, 게임에 넣는 표본율). 높은 소리가 없는 것은 낮은 표본율로 넣어 크기를 줄인다
    return {
        'wood1': (wood('impactWood_light_000'), 24000), 'wood2': (wood('impactWood_light_002'), 24000),
        'clack': (clack(), 32000), 'rim': (rim(), 24000),
        'stamp1': (stamp('bookPlace1', 0.03, 0.26, 'impactPunch_heavy_002'), 16000),
        'stamp2': (stamp('bookPlace3', 0.0, 0.24, 'impactPunch_heavy_003'), 16000),
        'stamp3': (stamp('bookClose', 0.05, 0.23, 'impactSoft_heavy_000'), 16000),
        'thud1': (thud('dropLeather', 'bookClose', 0.05, 0.23, 0.07), 16000),
        'thud2': (thud('impactSoft_heavy_001', 'bookPlace2', 0.02, 0.3), 16000),
        'coin1': (coin('handleCoins', 0.225, 0.34), 32000), 'coin2': (coin('handleCoins2', 0.04, 0.16), 32000),
        'coin3': (coin('handleCoins2', 0.155, 0.3), 32000),
        'brush1': (brush('card-slide-7', 0.25, 0.46), 24000), 'brush2': (brush('card-slide-8', 0.2, 0.4), 24000),
        'paper1': (paper('bookFlip2', 0.02, 0.27), 32000), 'paper2': (paper('bookFlip3', 0.02, 0.2), 32000),
        'slide': (slide(), 16000),
        'fan1': (fan('card-fan-1', 0.36, 0.67, 1.4), 24000), 'fan2': (fan('card-fan-2', 0.9, 1.2, 1.4), 24000),
        'kkwaeng': (kkwaeng(), 32000),
        'pot': (pot(), 24000), 'ignite': (ignite(), 16000), 'snap': (snap(), 32000),
    }


def measure(x):
    e = env(x, 0.001)
    X = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    f = np.fft.rfftfreq(len(x), 1 / SR)
    ip = int(np.argmax(e))
    after = np.flatnonzero(e[ip:] < e[ip] * 0.1)
    return {'dur': len(x) / SR, 'tpk': ip / SR * 1000, 'decay': (after[0] / SR * 1000) if len(after) else -1,
            'cen': float((X * f).sum() / X.sum()), 'low': float(X[f < 200].sum() / X.sum()), 'top': float(X[f >= 6000].sum() / X.sum())}


def wav(x, sr):
    """16비트 · 한 채널 WAV. 줄이는 동안 생기는 넘침을 막으려고 꼭대기를 한 번 더 맞춘다."""
    y = fx(x, 'anull', sr)
    y = y * min(1.0, 10 ** (-3 / 20) / (np.abs(y).max() + 1e-12))
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()
    return struct.pack('<4sI4s4sIHHIIHH4sI', b'RIFF', 36 + len(pcm), b'WAVE', b'fmt ', 16, 1, 1, sr, sr * 2, 2, 16, b'data', len(pcm)) + pcm


def main():
    snd = build()
    print('이름       길이   표본율  꼭대기까지  잦아듦  밝기   <200Hz  >6kHz')
    for k, (x, sr) in snd.items():
        m = measure(x)
        print(f"{k:9s} {m['dur']:5.2f}s {sr:6d} {m['tpk']:7.1f}ms {m['decay']:6.0f}ms {m['cen']:6.0f} {m['low'] * 100:5.0f}% {m['top'] * 100:5.0f}%")
    total = sum(len(x) / SR for x, _ in snd.values())
    if '--check' in sys.argv:
        print(f'모두 {len(snd)}개 · {total:.2f}초')
        return
    data = {k: base64.b64encode(wav(x, sr)).decode('ascii') for k, (x, sr) in snd.items()}
    js = ('/* 손맛 틀의 녹음 — gen_sounds.py 가 만든다(손으로 고치지 않는다).\n'
          '   바탕 녹음: Kenney (www.kenney.nl) Casino Audio · RPG Audio · Impact Sounds — 모두 CC0. sounds/kenney/ 에 그대로 있다.\n'
          '   이름 → 16비트 한 채널 WAV(base64). REF 는 높이를 바꿔 치는 악기의 기준 높이(Hz). */\n'
          'const JU_REC = ' + json.dumps({'ref': REF, 'wav': data}, separators=(',', ':')) + ';\n')
    open(os.path.join(HERE, 'sounds.js'), 'w', encoding='utf-8').write(js)
    print(f'sounds.js {len(js.encode("utf-8"))} bytes · {len(snd)}개 · {total:.2f}초')


if __name__ == '__main__':
    main()
