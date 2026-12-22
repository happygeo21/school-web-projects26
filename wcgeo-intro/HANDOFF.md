# wcgeo-intro 인수인계

「세계시민과 지리」 수업 도입(5~8분) 앱의 공통 엔진과 1차 5앱. 다음 작업자는 **JSON을 추가해 앱을 늘린다.** 화면 코드는 고치지 않는 것을 원칙으로 한다.

> 공개 저장소다. 문항의 답, 채점 기준, 교사용 설명은 JSON·코드·문서·캡처·PR 본문 어디에도 적지 않는다.

## 1차 5앱

| 코드 | 제목 | 위젯 | 배지 | 자료 | 그림 |
|---|---|---|---|---|---|
| 01-03 | 쉼터를 어디에 지을까 | B 지도 중첩 | 가상 | `data/01-03.json` | `assets/01-03-map.svg` |
| 02-01 | 이 집은 왜 떠 있을까 | A 사례 공개 | 단순화 모형 | `data/02-01.json` | `assets/02-01-{house,cold,wet}.svg` |
| 03-01 | 청년 20명이 이사 왔다 | D 기준 전환 | 가상 | `data/03-01.json` | 없음 |
| 03-02 | 어느 식탁이 흔들릴까 | D 분해 | 가상 | `data/03-02.json` | 없음 |
| 04-01 | 섬의 저녁 7시 | C 시간 변화 | 가상 | `data/04-01.json` | 없음 |

## 새 앱 추가

1. 위젯이 같은 기존 JSON을 복사해 `data/<code>.json`을 만든다. `code`는 파일명과 같아야 한다.
2. `js/apps.js` 배열에 코드 한 개를 더한다. 목록 화면은 자동으로 늘어난다.
3. 그림이 필요하면 `assets/`에 직접 그린 SVG를 넣는다. 여러 번 복제되므로 SVG 안에 `id`를 쓰지 않는다.
4. 아래 검사를 모두 돌린다. 브라우저 검사는 목록에 있는 모든 앱을 자동으로 돈다.

파일을 고쳐 다시 배포할 때는 `js/version.js`와 두 HTML의 `?v=` 값을 함께 올린다. 테스트가 일치 여부를 확인한다.

## 스키마 v1 (동결)

기준은 `js/validate.js`다. **목록에 없는 키는 이름과 관계없이 거부**한다.

| 위치 | 키 |
|---|---|
| 최상위 | `schema`(1) `code` `title` `hook` `twist` `concept` `transfer` `source` |
| `hook` | `question` `given` `choices[{id,label}]` 2~3개(B는 5개까지) |
| `twist` | `line` `cause` `widget` |
| `concept` | `terms` 1~3개, `text` |
| `transfer` | `today` `item{data,prompt,choices}` 3~4개. `data`의 ` / `는 줄바꿈으로 표시 |
| `source` | `status`(실측·가상·모형) `org` `year` `note`. 실측이면 `org`·`year` 필수 |

위젯 자료는 `twist.widget` 안에만 둔다. 첫 화면 그림도 위젯이 이 자료로 그린다. `caption`은 모든 위젯에서 선택 키다.

| 위젯 | 키 | 다음으로 넘어가는 조건 |
|---|---|---|
| A | `hookFigure{src,alt}` `data[{name,figure,facts[{label,value}]}]` 2~3장 | 카드를 모두 엶 |
| B | `base{src,alt}` `layers[{key,label,unit}]` 2~3개, `data[{id,name,x,y,<층 key>}]` | 두 번째 층을 켬 |
| C | `axisMax` `data[{name,bars[{label,parts[{label,value}]}]}]` 2~4시점, 선택 `hookMode:"sum"` `compare{over,under}` | 모든 시점을 엶(3개 이상이면 마지막 2개만 가려짐) |
| D split | `mode` `unit` `labels{whole,part,rest,result,action}` `data[{name,import,topShare,exposure}]` | 막대를 나눔 |
| D regroup | `mode` `labels{before,after,count}` `groups` `measures[{key,label,formula,unit,over,under}]` 2개, `data{unit,before,after}` | 두 번째 지표로 바꿈 |

B의 좌표는 340×296 기준이고 `data.id`는 `hook.choices.id`와 같아야 한다. D의 비율은 검사기가 다시 계산해 맞춰 본다.

## 화면 규칙

- 첫 선택 전에는 ②③④를 DOM에 만들지 않는다. `source.note`에도 뒤 내용이 담길 수 있어 배지만 먼저 보이고 문구는 ②부터 나온다.
- 하단 버튼은 하나다. ①~③은 `다음`, ④는 `이전`이며, 지나온 단계는 상단 진행 칸으로도 돌아간다.
- 인쇄는 브라우저 인쇄 기능을 쓴다. 인쇄하는 동안에만 4박자를 한 장으로 만들고 끝나면 지운다.
- 저장 키는 `wcgeo.intro.v1.<code>`, 저장값은 `pick` `item` `step` `reach` 네 개다.

## 실행과 검사

저장소 루트에서 실행한다. `file://`로 열면 자료를 읽지 못하므로 서버가 필요하다.

```bash
python3 -m http.server 8000
```

`http://localhost:8000/wcgeo-intro/`를 연다.

```bash
node --test wcgeo-intro/tests/schema.test.cjs
```

브라우저 검사는 저장소에 이미 고정된 Playwright를 빌려 쓴다.

```bash
npm --prefix tests/kosis-egis ci --ignore-scripts
```

```bash
(cd tests/kosis-egis && npx playwright install chromium)
```

```bash
NODE_PATH=tests/kosis-egis/node_modules node wcgeo-intro/tests/browser.test.cjs
```

`SHOTS=<폴더>`를 앞에 붙이면 화면을 저장한다.

## 화면 캡처

`docs/screenshots/`에 있다. 앱마다 왼쪽부터 ①첫 선택 전 ②자료 공개 ③개념 ④전이(고르기 전)다.

- `01-03.png` `02-01.png` `03-01.png` `03-02.png` `04-01.png`
- `print-1.png`(01-03·02-01·03-01), `print-2.png`(03-02·04-01·목록 화면)

## 미해결

- **아직 공개 주소에서 열리지 않는다.** Pages는 `scripts/public-files.json`에 적힌 파일만 배포한다. 이번 작업 범위에서 제외돼 있어, 병합 뒤 학생에게 열려면 별도 승인으로 파일을 목록에 넣어야 한다. `tests/` `docs/` `HANDOFF.md`는 넣지 않는다.
- 이 폴더의 검사는 CI에서 자동으로 돌지 않는다. 워크플로 수정이 범위 밖이라 직접 실행해야 한다.
- 실제 휴대전화·태블릿과 Safari, 실제 프린터에서는 확인하지 않았다.
- ④의 선택지 문구는 구현하면서 새로 썼다. 수업 전에 교사가 검토해야 한다.
- 나머지 8앱의 자료는 받지 않아 스키마로 모두 표현되는지 확인하지 못했다. 특히 B에서 경로를 고르는 앱은 경로를 `base` SVG에 그리고 표지점으로 고르게 해야 한다. 맞지 않으면 앱별 예외 코드를 넣지 말고 스키마 변경을 먼저 협의한다.
- 02-01의 집 그림은 단순화한 SVG다. 실물 사진은 출처와 이용 허락을 확인한 뒤 바꾼다.
