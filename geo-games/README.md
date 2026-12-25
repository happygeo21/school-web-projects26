# 지리 미니게임 3종

2027 「세계시민과 지리」·「한국지리 탐구」 수업용 게임이다. **교사 검토 전 표본이다.** 교사 결정(2026-12-25)으로 허브에 연결하고 `scripts/public-files.json`에 넣었다. 화면의 「교사 검토 전 표본 자료」 안내는 검수가 끝날 때까지 남긴다.

| 화면 | 내용 | 자료 |
|---|---|---|
| `index.html` | 게임 목록, 이번 반 기록, 두 번 눌러 지우는 「다음 반 초기화」 | 없음 |
| `speed-ox.html` | O/X 10문제. 기본 10초, 교사용 15초·무제한, 단원 고르기 | `data/speed-ox.json` |
| `map-error-10.html` | 지도 10판. 8곳 중 오류 3곳, 판마다 100점, 세 번째를 고르면 바로 근거 | `data/map-error-10.json` |
| `cards-12.html` | 개념과 뜻 12쌍. 6쌍씩 두 묶음, 매번 섞기, 틀리면 다시 고르기 | `data/cards-12.json` |

- 기록은 브라우저 탭(`sessionStorage`)에만 남는다. 이름·반·번호를 받지 않고 어디에도 보내지 않는다.
- 외부 주소, 글꼴, 그림 파일을 쓰지 않는다. 지도는 `assets/map-renderer.js`가 SVG로 그린다. `geo-motion-lab/`의 게임과 코드를 나누지 않는다.
- `index.html`을 두 번 눌러 열어도 된다.

## JSON 교체 방법

1. 검수한 파일을 같은 이름으로 `data/`에 덮어쓴다. 문항 수가 100개여도 코드는 고치지 않는다. O/X는 고른 단원에서 10문제를 뽑는다.
2. 검수가 끝난 파일은 맨 위 `status`를 `"reviewed"`로 바꾼다. 게임 화면의 「교사 검토 전 표본 자료」 안내가 사라진다. 게임 목록(`index.html`) 아래쪽 안내 문구는 세 파일을 모두 검수한 뒤 직접 지운다.
3. 저장소 맨 위 폴더에서 아래 두 명령을 실행한다. 앞의 것은 파일을 두 번 눌러 열 때 쓰는 `data/offline.js`를 새로 만들고, 뒤의 것은 형식을 검사한다.

```bash
node geo-games/tools/build-offline.mjs
```

```bash
node --test geo-games/tests/schema.test.cjs
```

형식이 다르면 게임 화면에도 어느 문항의 무엇이 잘못됐는지 나온다. 항목 이름이 아래와 다른 파일(예: 다른 AI가 만든 `bank100`, `map10`)은 이름을 맞춘 뒤 넣는다.

### 공통

`{ "title", "version", "status", "note", "items": [...] }`. 항목마다 겹치지 않는 `id`, 그리고 `subject`(과목)와 `unit`(단원)을 적는다. `standard`(성취기준)와 `source`(근거)는 선택이다.

숫자가 든 문항에는 `"virtual": true`나 `source`가 있어야 한다. `virtual`이면 화면에 `[가상 자료]`가 붙는다.

### 스피드 O/X

`q`(문장), `answer`(`"O"`·`"X"` 또는 `true`·`false`), `why`(해설). `perRun`은 한 번에 나오는 문제 수다.

### 개념 카드

`term`(개념), `meaning`(뜻), `tip`(맞힌 뒤 나오는 한 줄). `perRun`은 쌍의 수, `perRound`는 한 묶음의 쌍 수다.

### 지도 오류 찾기

모든 판에 `title`, `concept`, `alt`(그림 설명), `spots` 8개, `trap`이 필요하다.

- `spots`: `{ "id", "at": [x, y], "label", "error", "why" }`. `error: true`는 꼭 3개다. 표시끼리는 46 이상 띄운다.
- `trap`: `{ "statement", "answer", "why" }`. 점수에 넣지 않는 덧붙임 O/X다.

지도는 두 가지 가운데 하나로 적는다.

| 종류 | 적는 것 |
|---|---|
| 비율 지도 | `shape`(맨 위 `shapes`의 이름), `mapTitle`, `year`, `stats` |
| 모식도 | `size`와 `scene`(`area`, `line`, `text`, `peak`를 아래에서 위로 쌓는 순서) |

비율 지도는 검사기가 `raw ÷ base × per`를 다시 계산한다. 계산이나 색이 틀린 곳과 `error: true`인 곳이 다르면 막는다.

`trap`에 `"compare": "max"`를 적으면 원수치 1위와 비율 1위를 계산해 답과 맞는지도 본다. M01에는 이 검사를 켜 두었다. B가 두 값 모두 1위가 되면 문장과 답이 모순되므로 통과하지 못한다.

## 검사

화면 검사에는 Playwright와 Chromium이 필요하다.

```bash
node --test geo-games/tests/browser.test.cjs
```

390×844와 1280×720에서 세 게임을 끝까지 풀며 콘솔 오류, 가로 넘침, 외부 요청, 글자 대비(4.5:1 이상), 누르는 자리(44px 이상), 초기화를 잰다.

## 확인하지 못한 것

- `[교사 대조 필요]` 교과서 실물과 용어·표현을 대조하지 않았다.
- `[교사 대조 필요]` 단원과 성취기준 연결은 저장소의 기존 수업 자료를 따른 임시 값이다.
- 실제 휴대전화와 전자칠판, Safari에서 열어 보지 않았다.
