# kit · 게임들이 함께 쓰는 틀

`danro` · `mulle` · `gogae` · `geomsu` · `jaepan` 의 `build.py` 가 `sounds.js` + `juice.js` + `pad.js` + `stats.js` 를 한 파일에 함께 묶는다(`hwatu` 는 소리 · 컨트롤러를 제 것으로 따로 가지고 `stats.js` 만 함께 쓴다).

## 소리
- 물건 소리(목탁 · 딱 · 북 테 · 도장 · 쿵 · 엽전 · 붓 · 종이 · 서랍 · 부채 · 꽹과리 · 솥 · 불 · 실 끊김)는 **녹음**이다. 가락(줄 · 방울 · 징 · 북 · 휙)은 그 자리에서 합성한다.
- 녹음의 출처: Kenney (kenney.nl) 의 「RPG Audio」 · 「Casino Audio」 · 「Impact Sounds」. 셋 다 CC0. 쓴 원본 27개와 라이선스 글은 `sounds/kenney/`.
- `gen_sounds.py`(ffmpeg · numpy) 가 원본을 자르고 겹치고 느리게 돌려 `sounds.js`(23개 · 5.5초 · 한 채널 WAV 를 글자로 · 약 330 KB)를 만든다. `python3 -I gen_sounds.py --check` 는 재기만 한다.
- `juice.js` 의 `rec()` 가 틀 때마다 벌을 번갈아 고르고 빠르기를 ±2.5% 흔든다. 녹음을 못 풀면 예전 합성음으로 난다(`JU.synth = true` 로 억지로 볼 수 있다).
- 소리 세기는 `juice.js` 의 악기마다 `g` 곱, 소리 자체는 `gen_sounds.py` 의 `build()`.

## 떨림 (`JU.FEEL`)
- 이름 붙은 무늬 22가지. 걸음 하나 = `[언제 ms, 길이 ms, 가벼운 결, 묵직한 결]`. 소리와 같은 박에 `JU.feel('이름', { at: 초, k: 세기 곱 })` 으로 부른다.
- 약속: 맞은 일에는 가벼운 결이 들어가고, 틀린 일(`deny` · `wrong` · `stampBad` · `lose`)은 묵직한 결만 쓴다. 눈을 감고도 구별된다.
- 컨트롤러가 있으면 컨트롤러가, 없으면 되는 휴대폰이 떤다(휴대폰은 세기가 없어 길이로 옮김 · 아주 여린 것은 뺌).
- 소리와 따로 켜고 끈다: 게임마다 처음 화면의 「진동 켬」(`db.buzz` → `JU.still`). 소리를 꺼도 떨림은 남는다.
- 세다 · 약하다 싶으면 `JU.FEEL` 표의 숫자만 고치면 된다.

## 컨트롤러 (`pad.js`)
단추 사이를 방향 단추 · 스틱으로 옮겨 다니는 틀. 어느 패드든 자리로 읽는다(오른쪽 A · 아래 B · 위 X · 왼쪽 Y). 게임마다 `PD.init({...})` 로 구역과 단추를 정한다.

## 플레이 통계 (`stats.js`)
일곱 게임이 모두 쓴다(`hwatu` 의 `build.py` 도 이 파일을 묶고, `maek` 은 `<script src="../kit/stats.js">` 로 읽는다). 한의카드와 같은 저장 자리(IndexedDB `hanui.play.v1` · `segments`)에 같은 꼴로 한 판씩 적어서, 한의카드의 통계 화면 · 회상률 · 내보내기가 함께 읽는다. 저장 자리를 못 열면 아무 일도 하지 않는다.

- `ST.begin('danro', { mode, name, n })` 판을 연다(첫 기록이 생길 때 저장된다) · `ST.end('clear' | 'loss' | 'draw' | 'quit', { points })` 닫는다.
- `ST.ask({ right: [[열쇠, 글]], wrong: [[열쇠, 글]], shown: [[열쇠, 글]], hint, miss, q, a })` 정오를 가린 한 수. `hint` 가 참이면 맞힌 것이 「도움」으로 간다. `miss` 는 어느 사실인지 못 짚는 틀림.
- `ST.show([[열쇠, 글]])` 답을 보여 줬다 · `ST.hint('도감')` 도움을 썼다.
- 열쇠는 게임 안에서 그 사실을 늘 같은 글자로 가리켜야 한다(회상률이 열쇠로 묶는다). 글은 통계 화면에 그대로 보인다.
- 시간은 화면이 보이고 마지막 조작에서 90초 안인 동안만 센다(한의카드와 같다).
- 게임 번호(`GAMES` 100 ~ 106)는 `cards/index.html` 의 `sideGames` 와 같아야 한다.

## 검사
`node test/sound.cjs` : 소리 47가지를 브라우저 안에서 파형으로 뽑아 세기 · 길이 · 밝기 · 첫머리를 재고, 녹음이 모두 풀리는지, 떨림 표가 약속을 지키는지 본다.

`node test/stats.cjs` : 저장소를 통째로 띄워 천기 물레에서 두 해를 치른 뒤 한의카드를 열어, 그 판이 플레이 통계 여섯 쪽에 나오는지 본다. `test/rec.cjs` 는 게임마다의 `test/ui.cjs` 가 끝에서 부르는 확인(방금 한 판이 제대로 남았나 · `REC_SHOW=1` 이면 남은 기록을 보여 준다). 저장 꼴과 회상률 셈은 `node cards/check-games.cjs`.

## 못 본 것
귀로 듣기 · 손으로 느끼기. 숫자(세기 · 길이 · 밝기 · 박자)로만 맞췄다.
