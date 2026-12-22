# 자료마다 다른 게임 (`games/`)

한의카드(`cards/`)는 여덟 자료를 한 가지 놀이(카드 잇기)로 다룬다. 여기는 자료의 꼴에 맞춰 놀이를 따로 만든 게임들이다. 글자는 손으로 다시 치지 않고 한의카드의 덱에서 프로그램으로 가져온다. 덱에 없는 내용은 더하지 않는다.

| 폴더 | 게임 | 자료(덱) | 놀이 | 조작 |
|---|---|---|---|---|
| `hwatu/` | 약령시 화투 | 본초(백초패) | 같은 약군끼리 먹는 맞고. 포제 = 띠 · 引經藥 = 光 · 七情 = 짝 | 터치 · 마우스 · 자판 · 컨트롤러 |
| `danro/` | 단로 | 精神氣血津液(영천패) | 재료를 맞는 화로에 넣어 산물을 지어 주문서를 채움 | 터치 · 마우스 · 자판 |
| `mulle/` | 천기 물레 | 운기(천기패) | 도는 물레 둘을 그해의 大運 · 司天에 세우고 同化를 외침 | 터치 · 마우스 · 자판 |
| `gogae/` | 진맥 스무고개 | 상한 · 온병(설한패) | 빈 차트의 칸을 물어 증상을 듣고 약장에서 처방의 서랍을 엶 | 터치 · 마우스 · 자판 · 컨트롤러 |
| `geomsu/` | 처방전 검수대 | 방제 총론(방제패) | 처방전에서 틀린 값 하나를 짚어 退 · 없으면 合 | 터치 · 마우스 · 자판 · 컨트롤러 |
| `jaepan/` | 원님 재판 | 병인병기(풍뢰패) | 고변을 듣고 범인을 지목 · 떠넘겨진 상대와 대질시켜 증언을 가름 | 터치 · 마우스 · 자판 · 컨트롤러 |

- 사이트: `games/`(목록) · `games/hwatu/` · `games/danro/` · `games/mulle/` · `games/gogae/` · `games/geomsu/` · `games/jaepan/`. 게임마다 `index.html` 한 파일이고 설치가 없다.
- 기록은 게임마다 브라우저 `localStorage` 에 따로 남는다(`yakhwatu.v1` · `danro.v1` · `mulle.v1` · `gogae.v1` · `geomsu.v1` · `jaepan.v1`). 한의카드의 기록(`hanui.*`)은 읽지도 쓰지도 않는다.
- 규칙 · 숫자 · 검사 결과는 게임 폴더의 `README.md`.
- 컨트롤러는 어느 패드든 단추를 자리로 읽는다(닌텐도 자리): 오른쪽 A · 아래 B · 위 X · 왼쪽 Y · 어깨 L · R · ZL · ZR · 가운데 − · +. 패드 이름이나 단추에 찍힌 글자는 보지 않는다. 아래쪽 단추로 정하고 싶으면 게임 처음 화면의 「A · B 바꾸기」를 누른다(게임마다 따로 남는다). 목록 화면은 늘 오른쪽 단추가 A 다.

## 짜임

게임 폴더는 모두 같은 꼴이다.

- `gen_data.py` : 덱에서 그 게임이 쓰는 글자만 뽑아 `data.json` 을 만든다.
- `src/core.js` : 규칙(화면 없이 node 로도 돈다) · `src/app.js` · `src/style.css` · `src/index.tpl.html` : 화면.
- `build.py --site` : 위의 것을 줄이지 않고 그대로 `index.html` 한 파일로 묶는다. **`index.html` 을 직접 고치지 말고 `src/` 를 고친 뒤 다시 묶는다.**
- `kit/` : 뒤의 세 게임(`gogae` · `geomsu` · `jaepan`)이 함께 쓰는 틀. `juice.js` = 소리(악기 26가지를 그 자리에서 합성) · 박자 · 멈칫 · 흔들림, `pad.js` = 컨트롤러로 단추 사이를 옮겨 다니기. 이 셋의 `build.py` 가 `../kit/` 을 함께 묶는다. `node kit/test/sound.cjs` 로 소리를 검사한다.
- `test/core.test.cjs` : 규칙 검사와 가상 대국 · `test/ui.cjs` : 화면을 눌러 보는 검사(Playwright) · `test/look*.cjs` : 화면 사진(`shots/` · 저장소에는 안 넣음).

## 다시 만들기

```
python3 -I games/decks.py                 # cards/index.html 에서 덱을 꺼내 games/.decks/ 에 둔다
cd games/hwatu                            # danro · mulle · gogae · geomsu · jaepan 도 같다
python3 -I gen_data.py && python3 -I build.py --site
node test/core.test.cjs && node test/ui.cjs
```

`games/.decks/` 는 저장소에 넣지 않는다(덱에는 교재 쪽 글이 함께 들어 있다). 한의카드의 덱이 바뀌면 위 순서를 다시 돌리면 게임에도 반영된다. `gen_data.py` 는 덱에서 필요한 연결을 못 찾으면 멈춘다.
