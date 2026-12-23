#!/usr/bin/env python3
"""문과 문지기 — 이 게임만 쓰는 녹음 여섯 가지(대문 여닫기 · 빗장 · 자물쇠 핀 · 발소리).
  python3 -I gen_sounds.py            →  src/sounds.js
  python3 -I gen_sounds.py --check    →  만들지 않고 잰 값만 보여 준다
바탕 녹음은 ../kit/sounds/kenney/(Kenney · CC0)에 있고, 다듬는 연장은 ../kit/gen_sounds.py 의 것을 그대로 쓴다. 다른 게임에는 들어가지 않는다.
ffmpeg 와 numpy 가 있어야 돈다. build.py 는 src/sounds.js 만 읽으므로 소리를 바꾸지 않으면 돌릴 일이 없다."""
import base64, json, os, runpy, sys

HERE = os.path.dirname(os.path.abspath(__file__))
K = runpy.run_path(os.path.join(HERE, '../kit/gen_sounds.py'), run_name='kit')
SR, load, fx, speed, cut, fade, norm, mix, soft, measure, wav = (K[k] for k in ('SR', 'load', 'fx', 'speed', 'cut', 'fade', 'norm', 'mix', 'soft', 'measure', 'wav'))


def door():
    """대문이 열린다: 문 여는 녹음을 느리게 돌려 큰 문의 무게를 주고, 경첩이 우는 소리를 한 겹 얹는다."""
    a = fx(speed(cut(load('doorOpen_2'), 0.05, 0.95), 0.74), 'lowpass=f=6500,highpass=f=60')
    b = fx(speed(cut(load('creak2'), 0.36, 0.72), 0.62), 'lowpass=f=4200,highpass=f=140')
    n = int(SR * 1.15)
    x = K['np'].zeros(n)
    a = norm(a, 0)[:n]
    x[:len(a)] += a
    b = norm(b, -5)
    s = int(SR * 0.42)
    m = min(len(b), n - s)
    x[s:s + m] += b[:m]
    return norm(fade(soft(x, 1.6), 6, 260))


def shut():
    """대문이 쾅 닫힌다: 문 닫는 녹음에 낮은 몸통을 겹친다."""
    a = fx(speed(cut(load('doorClose_3'), 0.0, 0.6), 0.8), 'lowpass=f=5200,highpass=f=50')
    b = fx(cut(load('impactPunch_heavy_002'), 0.0, 0.3), 'lowpass=f=360')
    x = norm(a, 0)[:int(SR * 0.62)].copy()
    low = norm(b, -6)
    for at in (0.012, 0.215):                 # 두 짝이 잇달아 닿는다
        s = int(SR * at)
        m = min(len(low), len(x) - s)
        x[s:s + m] += low[:m]
    return norm(fade(soft(x, 1.8), 1, 160))


def bolt():
    """빗장이 풀린다: 쇠 걸쇠."""
    return norm(fade(fx(speed(cut(load('metalLatch'), 0.02, 0.24), 0.8), 'highpass=f=250'), 0.3, 90))


def pin(a, b, k):
    """자물쇠 핀 하나가 맞아 들어간다."""
    return norm(fade(mix(0.085, [(fx(speed(cut(load('metalClick'), a, b), k), 'highpass=f=500'), 0.0, 0.0)], at_ms=1.5), 0.2, 40))


def step(name):
    """돌바닥을 딛는 발소리."""
    return norm(fade(fx(cut(load(name), 0.0, 0.22), 'lowpass=f=3600'), 0.5, 80))


def build():
    return {'door': (door(), 22050), 'shut': (shut(), 16000), 'bolt': (bolt(), 32000), 'pin1': (pin(0.06, 0.18, 0.86), 32000), 'pin2': (pin(0.23, 0.36, 0.9), 32000),
            'step1': (step('footstep00'), 12000), 'step2': (step('footstep07'), 12000)}


def main():
    snd = build()
    for k, (x, sr) in snd.items():
        m = measure(x)
        print(f"{k:6s} {m['dur']:5.2f}s {sr:6d} 꼭대기까지 {m['tpk']:6.1f}ms 잦아듦 {m['decay']:5.0f}ms 밝기 {m['cen']:5.0f} <200Hz {m['low'] * 100:3.0f}% >6kHz {m['top'] * 100:3.0f}%")
    if '--check' in sys.argv:
        return
    data = {k: base64.b64encode(wav(x, sr)).decode('ascii') for k, (x, sr) in snd.items()}
    js = ('/* 문과 문지기의 녹음 — gen_sounds.py 가 만든다(손으로 고치지 않는다). 바탕 녹음: Kenney (www.kenney.nl) RPG Audio · Impact Sounds — CC0. ../kit/sounds/kenney/ 에 그대로 있다. */\n'
          'Object.assign(JU_REC.wav, ' + json.dumps(data, separators=(',', ':')) + ');\n')
    open(os.path.join(HERE, 'src', 'sounds.js'), 'w', encoding='utf-8').write(js)
    print(f'src/sounds.js {len(js.encode("utf-8"))} bytes · {len(snd)}개')


main()
