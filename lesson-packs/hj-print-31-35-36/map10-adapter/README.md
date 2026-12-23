# map10.json → geo-motion-lab 문제 슬롯 어댑터

`map10.json`(지도 범례 탐정, 10문항)을 PR #168 `geo-motion-lab/game-legend-detective.problems.js`의 문제 슬롯 형식으로 바꾸는 순수 함수다. 의존성이 없고 DOM을 쓰지 않는다.

PR #172 `geo-games/` 렌더러와는 다른 게임 형식이며 #172 파일 무수정. 그 형식으로의 변환은 하지 않는다.

## 쓰는 법

```js
const { toLegendProblems } = require('./adapter.js'); // 브라우저: Map10Adapter.toLegendProblems
const { problems, audit } = toLegendProblems(map10, {
  time: '2026년(가상)',                          // 생략하면 이 값
  wrong: { M01: { field: ['오답 1', '오답 2'] } } // 교사가 쓴 오답 보기
});
```

```bash
node --test lesson-packs/hj-print-31-35-36/map10-adapter/adapter.test.cjs
```

## 입력 → 출력

| map10.json | 문제 슬롯 | 규칙 |
|---|---|---|
| `id` | `id` | 소문자로 (`M01` → `m01`) |
| `code` | `standard` | 대괄호 제거 |
| `title` | `title`, `mapTitle`, `term` | 그대로 |
| `title`, `columns` | `concept` | `제목 = 분자 ÷ 분모 × 100` |
| 없음 | `time` | 옵션, 기본 `2026년(가상)` |
| `shown.field`, `shown.unit` | `legend.title`, `legend.unit` | 틀린 값도 고치지 않고 그대로 |
| `shown.bands`, `palette` | `legend.classes[{label,color}]` | 4단계 |
| `shown.A`~`D` | `map` 안 `region-a`~`region-d` | 왼쪽 위 A, 오른쪽 위 B, 왼쪽 아래 C, 오른쪽 아래 D |
| `shown.denominator` | `facts`의 `denominator` | 틀린 값도 그대로 |
| `source` | `facts`의 `data-a`~`data-d` | 분자·분모 원자료 |
| 없음 | `facts`의 `source` | `가상 수치(단순화 모형)` |
| `errors[].where`, `fix` | `errors[].label` | `위치 → 바르게 고치면: 값` |
| `errors[].why` | `errors[].why` | 그대로 |
| `trap.question`, `why` | `trap.statement`, `why` | 그대로 |
| `trap.answer` | `trap.answer` | `"O"` → `true`, `"X"` → `false` |

| `errors[].key` | `type` | `hotspot` |
|---|---|---|
| `field` | `field` | `map-title`, `legend-title` |
| `unit` | `unit` | `legend-unit` |
| `denominator` | `denominator` | `fact-denominator` |
| `bands` | `bands` | `class-0`, `class-1` |
| `A`~`D` | `region` | `region-a`~`region-d` |

지도 SVG의 누르는 곳에는 모두 `data-part="이름"`과 `id="문항id-이름"`이 있다. 문항 id를 앞에 붙여 한 화면에 여러 지도를 놓아도 `id`가 겹치지 않는다.

## audit 읽기

- `needsTeacher`: 오답 보기 원고가 필요한 문항과 오류. `map10.json`에 없는 정보라 지어내지 않고 `[교사 원고 필요] 오답 보기 1·2`로 채운다. **이 목록이 빌 때까지 학생에게 쓰지 않는다.**
- `warnings`: `분자 ÷ 분모 × 100`으로 다시 계산한 단계가 자료와 다른데 오류 목록에 없는 구역.
- `rejected`: 형식이 어긋나 뺀 문항과 까닭. 오류가 3개가 아니거나 O/X가 아닌 경우 등.

## 한계

- 10문항 전체 파일은 저장소에 없다. 표본 2문항(M01·M04)으로만 테스트했다. 원본을 확보하면 `rejected`와 `warnings`부터 확인한다.
- 비율(분자 ÷ 분모 × 100) 문항만 가정한다. 인구 밀도처럼 100을 곱하지 않는 문항은 `concept`와 `warnings`가 맞지 않는다.
- `bands` 오류는 1·2단계 경계 문제로만 연결한다. 다른 경계의 오류라면 `hotspot`을 고쳐야 한다.
- geo-motion-lab 형식 검사(`tests/schema.test.cjs`)는 PR #168 브랜치 파일이라 이 PR에서는 돌리지 않았다. 특히 `type` 이름과 빈 `legend.unit`(M01)을 받아들이는지 미확인이다.
