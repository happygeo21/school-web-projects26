# 생일 책갈피 (birthday-bookmark-web)

> 버전: **v1** (Pickle · 지리지 제작)

생일(월·일)을 고르면 그날의 문장과 탄생화로 **54 × 86 mm 책갈피**를 만들어 주는 공개 정적 웹 도구입니다.
서버·DB·외부 API 없이 브라우저에서 100% 동작하고, `school-web-projects26` GitHub Pages에 폴더째 올리면 바로 배포됩니다.
인쇄 접수(운영자 접수함) 기능은 넣지 않았습니다.

## 두 가지 버전

| 버전 | 내용 |
| --- | --- |
| 📖 원조 · 생일 문장 | 그날의 고전·문학·지리 문장 3편 → 선택 → **컬러 삽화 / 투명(문장만)** 2종 |
| 🌸 맞춤형 · 탄생화 | 그날의 **탄생화(이름·꽃말)** + **우주 배경 24종** + 오늘의 한 문장 조합 3편 → **우주 엽서 / 탄생화 수채화 / 투명 책갈피** 3종 |
| 공통 | 문구 직접 다듬기와 원래 문장으로 되돌리기, 이름(선택), 해시태그 2개(선택) 입력, 1080 × 1720 PNG 저장, 휴대폰 저장·공유, A4 실제 크기(54 × 86 mm, 자르는 선) 1·3·9개 인쇄, 크게 보기, 내장 QR로 휴대폰 열기 |

## 폴더 구조

```
index.html            화면
css/style.css         스타일 (모바일 우선, 390 / 1440 검증)
js/app.js             화면 상태·URL·모달·저장
js/draw.js            canvas 책갈피 렌더러(1080 × 1720)
js/qr.js              외부 라이브러리 없는 QR 생성기(Byte, ECC L, v1~9)
data/catalog.json     366일 데이터 (원조 3편 + 맞춤형 3조합 + 탄생화)
assets/*.webp         삽화 6종 + 우주 배경 24종 + 탄생화 1종 + 배경 미리보기 1장
scripts/space-scenes.c  우주 배경 21종을 그리는 C 코드 (외부 사진 없음)
scripts/build_catalog.py     카탈로그 생성
scripts/validate_catalog.py  366일 전수 검증
verify/               헤드리스 브라우저 검증 스크립트·스크린샷
```

## 로컬에서 보기

`fetch`로 `data/catalog.json`을 읽으므로 파일을 더블클릭(file://)하면 동작하지 않습니다. 간단한 HTTP 서버로 열어 주세요.

```bash
cd birthday-bookmark-web
python3 -m http.server 8765
# 브라우저에서 http://127.0.0.1:8765/
```

## 데이터 다시 만들기 · 검증

```bash
python3 scripts/build_catalog.py      # data/catalog.json 재생성
python3 scripts/validate_catalog.py   # 366일 누락 0일 · 후보 2편 이상 · 빈 값/중복 0건
```

문장 풀은 `scripts/build_catalog.py`의 `PD`(퍼블릭 도메인 고전·시·번역), `GEO`(지리 문장), `ORIG`(계절 창작),
`SPECIAL`(기념일), `WARM`(맞춤형 한 문장)에 있습니다. 문장을 추가·교체한 뒤 두 스크립트를 다시 실행하면 됩니다.
탄생화는 `FLOWER_TABLE`(366줄)에서 관리합니다.

## 검증 결과 (2026-12-09)

`verify/run.sh verify/verify.py` — Playwright(Chromium)로 실제 클릭하며 확인했습니다.

- 콘솔 에러 0건 · 네트워크 4xx/5xx 0건
- 데스크톱 1440×900 / 모바일 390×844 모두 가로 스크롤 0 (scrollWidth == clientWidth)
- 문장 선택 → 미리보기 변경, 컬러↔투명 전환, 크게 보기 모달, QR 모달, PNG 다운로드(1080×1720) 동작
- QR: 화면의 QR을 OpenCV로 디코드해 현재 URL과 일치 확인
- 스크린샷: `verify/mobile-original.png`, `verify/mobile-custom.png`, `verify/desktop-compare.png`
- 2026-12-11 PR #103: 공개 파일 검증 통과, 원격 브라우저 500·1366px에서 링크 이름 제외·되돌리기 확인. 실제 A4 인쇄 미리보기와 휴대폰 공유 시트는 기기 확인 전입니다.

## 우주 배경 24종 (2026-12-24)

- 기존 3종에 은하·성운·행성·일식·블랙홀 등 21종을 더했습니다. 새 배경은 `scripts/space-scenes.c`로 직접 그린 **삽화**이며 실제 허블 사진이 아닙니다.
- `data/catalog.json`에서 같은 날 문장 3편은 서로 다른 배경을 쓰고, 366일 전체에서 배경마다 45~46번씩 고르게 나옵니다.
- 화면의 ‘우주 배경’에서 직접 고를 수 있고, 고른 값은 링크의 `b`에만 담깁니다(개인정보 아님).
- 날짜·꽃 이름·꽃말·문장 글자를 키우고 뒤를 어둡게 해 밝은 배경에서도 읽히게 했습니다.
- 문장이 길 때 출처와 이름이 겹치던 문제, 마지막 줄에 한 단어만 남던 줄바꿈, 「가시리」의 빠진 글자(6곳)를 고쳤습니다.
- `scripts/build_catalog.py`는 이 저장소에 없습니다. 카탈로그를 다시 만들면 배경 배정과 「가시리」 수정이 사라지므로 함께 반영해야 합니다.
- 탄생화 값은 바꾸지 않았습니다. 교사 기준표(어썸의 탄생화)와 다른 상태입니다.
- 새 배경 만들기: `gcc -O3 -march=native -ffast-math -o space space-scenes.c -lm && ./space black-hole` → `black-hole.ppm`

## 배포 (GitHub Pages)

```bash
# school-web-projects26 저장소 안에 사이트 파일만 복사 (검증용 verify/ 는 제외)
rsync -a --exclude verify --exclude scripts --exclude README.md \
  birthday-bookmark-web/ school-web-projects26/birthday-bookmark/
# 커밋·푸시 후 Settings → Pages (main / root 또는 해당 폴더) 활성화
```

`.nojekyll` 파일이 있어 Jekyll 처리 없이 그대로 올라갑니다. 외부 CDN·폰트·API를 쓰지 않아 오프라인에서도 뜹니다.

## 저작권 · 개인정보

- 문장: 퍼블릭 도메인 고전·시(윤동주·김소월·한용운·이육사 등, 저자 사망 70년 경과)와 이 페이지를 위해 새로 쓴 창작 문장.
  외국 작품은 직접 옮겨 적었고 `kind: 번역`으로 표시했습니다.
- 삽화·우주 이미지: 이 프로젝트를 위해 새로 생성한 이미지(WebP). 외부 사진·일러스트를 가져오지 않았습니다.
- 이메일·전화번호·주소 등 개인정보는 넣지 않았습니다. 이름 입력값은 브라우저 안에서만 쓰이고 서버로 전송되지 않습니다.
- 주소창·QR·복사 링크에는 이름·해시태그·고친 문구를 넣지 않습니다. 예전 링크로 열면 값은 화면에만 채우고 주소에서 지웁니다(2026-12-11, PR #103).
