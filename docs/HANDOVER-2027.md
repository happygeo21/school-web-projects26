# 2027 인수인계 안내

- 작성: 2026-12-26, 기준 `main` `213c2c0`
- 읽는 이: 이 저장소를 처음 보는 AI(무료 AI, Antigravity 등)와 저장소 주인인 교사
- 이 문서는 공개 저장소에 있습니다. 비밀번호, 정답, 학생 정보, 내부 권한을 적지 마세요.

## 5분 만에 파악하기

이 저장소는 고등학교 지리 수업 자료를 모은 **정적 웹사이트**입니다. HTML·CSS·JavaScript 파일을 GitHub Pages가 그대로 보여 줍니다. 대부분의 앱은 빌드 도구 없이 파일을 고치면 됩니다.

- 허브(첫 화면): https://happygeo21.github.io/school-web-projects26/
- 보관함: https://happygeo21.github.io/school-web-projects26/archive/

**읽는 순서**

1. **`AGENTS.md`** — 해도 되는 일과 안 되는 일.
2. **이 문서** — 폴더 지도, 배포 규칙, 자주 하는 수정.
3. **`docs/hub/README.md`와 `hub/links.js`** — 허브 카드가 있는 곳. 그다음 고칠 앱 폴더의 `README.md`나 `HANDOFF.md`를 읽습니다.

3월 전에 고칠 것은 [2027년 3월 수업 동선 점검](2027-MARCH-READINESS-AUDIT.md)에 있습니다.

**새 AI에게 처음 줄 말 (복사용)**

```text
이 저장소의 AGENTS.md, docs/HANDOVER-2027.md, docs/hub/README.md를 먼저 읽어 줘.
최신 main에서 새 브랜치를 만들고 Draft PR까지만 해 줘.
main 직접 push, 병합, 배포, 파일·브랜치 삭제는 하지 마.
작업 전에 고칠 파일과 줄을 먼저 보여 줘.
```

---

## 1. 꼭 지킬 규칙

| 규칙 | 이유 |
|---|---|
| `main`에 직접 push하지 않는다 | 병합하는 순간 운영 사이트에 배포됩니다 |
| 교사 승인 없이 병합·배포·삭제·강제 push·권한 변경을 하지 않는다 | `AGENTS.md` |
| 학생·학부모 정보, 비밀번호, 인증키를 넣지 않는다 | 저장소와 사이트를 누구나 볼 수 있습니다 |
| 폴더와 파일 이름을 바꾸지 않는다 | 이미 나눠 준 QR과 링크가 끊깁니다 |
| Firebase 설정·규칙, 공개 주소, 평가 기준을 보존한다 | `AGENTS.md` |
| 새 파일은 공개 목록에 넣어야 사이트에 나온다 | 아래 3절 |

자세한 기준은 `docs/HAPPY_GEO_COMMON_GUIDELINES.md`에 있습니다. 의미 있는 변경을 기록하는 방법은 `docs/operations/notion-sync.md`에 있습니다.

---

## 2. 폴더 지도

**공개**는 운영 사이트에서 열린다는 뜻입니다. **일부**는 폴더 안의 몇 파일만 공개 목록에 있다는 뜻입니다. 비공개라고 적힌 파일도 GitHub 저장소에서는 누구나 볼 수 있습니다.

### 허브와 공통

| 폴더 | 역할 | 주요 파일 | 공개 |
|---|---|---|---|
| (루트) | 허브 첫 화면, 저장소 규칙 | `index.html`, `AGENTS.md`, `README.md` | `index.html`과 `.nojekyll`만 |
| `hub/` | 허브 카드 목록, 앱 안의 "다른 자료" 메뉴 | `links.js`(카드), `menu.js`(메뉴), `hub.css` | 공개 |
| `archive/` | 끝난 자료 보관함 | `index.html` | 공개 |
| `scripts/` | 공개 목록, 빌드와 검사 | `public-files.json`, `build-public-site.mjs`, `check-hub-links.mjs` | 비공개 |
| `tests/` | 자동 검사 | `kosis-egis/`, `skyview-core/`, `skyview-data/`, `classroom/` | 비공개 |
| `docs/` | 문서와 작업 기록 | `hub/README.md`, `HAPPY_GEO_COMMON_GUIDELINES.md` | 비공개 |
| `.github/` | 검사·배포 자동 실행 | `workflows/pages.yml`, `workflows/security-preview.yml` | 비공개 |

### 교과

| 폴더 | 역할 | 주요 파일 | 공개 |
|---|---|---|---|
| `lesson-packs/` | 차시별 수업 슬라이드 54개, 인쇄 활동지, 도식 | `*/slides.html`, `*/*/slides.html` | 일부 |
| `wcgeo-intro/` | 세계시민과 지리 수업 열기 13개 | `app.html`, `js/`, `labs/` | 일부 |
| `hjgeo-intro/` | 한국지리 탐구 수업 열기 15개 | `app.html`, `js/`, `labs/` | 일부 |
| `intro-common/` | 두 수업 열기 앱이 함께 쓰는 코드 | `tests/`는 검사용 | 일부 |
| `exit-quiz/` | 차시별 3분 마무리 퀴즈 | `index.html`, `data.js`(문항) | 공개 |
| `geo-games/` | 지리 미니게임 3종 | `data/`(문항), `tools/`(오프라인판 만들기) | 일부 |
| `geo-motion-lab/` | 수업 영상 6편, 도입 게임 | `videos/`, `game-legend-detective.html` | 일부 |
| `lesson-media-board/` | 수업용 영화·노래·다큐 고르기 | `index.html` 한 개 | 공개 |
| `geo-intro-test/` | 지리적 시선 테스트 | `index.html`, `data/`, `js/` | 공개 |
| `egis-student-guide/` | e-GIS 10차시 안내 | `10-lessons.html`, `index.html`, `result-guide.html` | 일부 |
| `kosis-egis/` | 통계표를 지도용 자료로 바꾸는 화면 | `index.html` | 공개 |
| `kosis-egis-tool/` | 위 화면이 쓰는 변환 엔진 | `README.md` | 일부 |
| `skyview/` | 위성 지도 합본과 비교 화면 | `index.html`, `compare.html`, `app.mjs` | 일부 |
| `world-city-skyview/`, `korea-city-skyview/` | 세계편, 한국편 위성 지도 | `index.html` | 공개 |
| `skyview-common/` | 위성 지도 공통 파일 | — | 공개 |
| `africa-3d-map/` | 아프리카 7개국 일정 지도 | `data/`, `js/app.js`, `vendor/` | 공개 |

### 담임·업무

| 폴더 | 역할 | 주요 파일 | 공개 |
|---|---|---|---|
| `first-week-starter/` | 첫 주 담임용·학생용 화면 | `index.html`(담임), `student.html`(학생) | 공개 |
| `classroom/` | 학급경영실. 입력값은 그 브라우저에만 저장 | `index.html` | 공개 |
| `birthday-bookmark-studio/` | 생일 책갈피 v2. 허브에 연결된 현재 버전 | `README.md` | 공개 |
| `birthday-bookmark/`, `birthday-bookmarks/` | 생일 책갈피 v1 두 개. 나눠 준 QR 때문에 유지 | 각 `README.md` | 일부 |
| `hwasun-school-3d/` | 학교 3D 안내도 | `index.html` | 공개 |
| `image-style-library/` | AI 이미지 스타일 모음 | `index.html`, `README.md` | 일부 |
| `tools/` | 공문 만들기, AI 연결 도우미, 비공개 연결 프로그램 | `kordoc-simple/`, `github-ai-connector/` | 일부 |

### 끝났거나 이동만 하는 것

| 폴더 | 역할 | 공개 |
|---|---|---|
| `jirissam-20261219/`, `happygeo/` | 2026년 12월 수업 나눔 행사 자료 | 공개 |
| `veteransgeo/` | 끝난 행사 웹앱. Firebase 설정이 있으므로 함부로 고치지 않음 | 일부 |
| `budapest-phrasebook/`, `notion-print/` | 예전 주소를 새 주소로 보내는 화면 | 공개 |
| `ai-arena/` | 단독 화면. 허브에 연결되지 않음 | 공개 |

---

## 3. 배포와 공개 경계

```text
브랜치에서 수정 → Draft PR → 자동 검사 → 교사 승인 → 병합 → 자동 배포 → 운영 주소 확인
```

**공개 목록이 문지기입니다.** `scripts/public-files.json`에 적힌 파일만 사이트로 나갑니다. 저장소에 파일이 있어도 목록에 없으면 운영 주소는 404입니다.

| 파일 | 하는 일 |
|---|---|
| `scripts/public-files.json` | 공개할 파일 경로 목록 |
| `scripts/build-public-site.mjs` | 목록의 파일만 `_site/`로 복사. `_site/`가 이미 있으면 멈춤 |
| `scripts/verify-public-site.mjs` | `_site/`가 목록과 같은지, 비밀값·비공개 파일이 섞이지 않았는지 검사 |
| `scripts/public-boundary.test.mjs` | 비공개 화면이 목록에 없는지, 허브 카드의 필수 항목이 있는지 검사 |
| `scripts/check-hub-links.mjs` | 허브 링크와 공개 화면 안의 깨진 주소 검사 |

**자동으로 도는 것**

| 언제 | 무엇이 | 주의 |
|---|---|---|
| PR과 push | gitleaks (비밀값 검사) | 개인정보나 정답은 잡지 못합니다 |
| `scripts/**` 등이 바뀐 PR | `security-preview.yml` | **`hub/links.js`만 바꾼 PR에서는 돌지 않습니다** |
| `main`에 병합 | `pages.yml`: 빌드 → 검사 → 배포 → 운영 확인 | 거의 모든 병합이 배포로 이어집니다. 이 문서만 병합해도 배포가 한 번 돕니다 |

`main`은 PR 없이 바꿀 수 없습니다. 다만 **검사가 실패해도 병합 단추는 눌립니다.** 병합 전에 초록 표시를 직접 확인하세요.

**손으로 검사하기** (Node.js 22, 설치할 패키지 없음)

```bash
node --test scripts/public-boundary.test.mjs
```

```bash
node scripts/check-hub-links.mjs
```

```bash
node scripts/build-public-site.mjs
```

```bash
node scripts/verify-public-site.mjs
```

`_site already exists`가 나오면 이전에 만든 `_site/` 폴더를 지우고 다시 합니다. Git에 올라가지 않는 임시 폴더입니다.

```bash
rm -rf _site
```

Windows PowerShell에서는 다음 명령을 씁니다.

```powershell
Remove-Item -Recurse -Force _site
```

---

## 4. 자주 하는 수정 5가지

모든 수정은 최신 `main`에서 새 브랜치를 만들고 시작합니다.

```bash
git fetch origin main
```

```bash
git switch -c fix/짧은-이름 origin/main
```

### ① 허브에 카드 추가하기

1. `hub/links.js`에서 넣을 묶음을 찾아 `자료` 목록에 추가합니다.

   ```js
   {
     탭: "교과", 묶음: "위성 지도", 그림: "🛰️",
     이름: "자료 이름",
     설명: "무엇을 하는 자료인지 한 문장.",
     주소: "새-폴더/"
   },
   ```

2. 바깥 사이트라면 `주소`를 `https://`로 시작하고 `원작자: "만든 분"`을 더합니다.
3. 앱 안의 "다른 자료" 메뉴에도 보이려면 `메뉴: true`를 더합니다.
4. 저장소 안의 앱이면 ②도 해야 합니다.
5. 확인합니다.

   ```bash
   node scripts/check-hub-links.mjs
   ```

   ```bash
   node --test scripts/public-boundary.test.mjs
   ```

탭 고르는 기준과 묶음 규칙은 `docs/hub/README.md`에 있습니다.

### ② 새 정적 앱을 공개 목록에 올리기

1. 앱을 새 폴더에 넣습니다. 폴더 이름은 영문 소문자와 붙임표로 짓습니다. 예: `climate-quiz/`
2. `scripts/public-files.json`의 `files`에 **실행에 필요한 파일을 하나씩** 적습니다. 폴더 이름만 적으면 안 됩니다.

   ```json
   "climate-quiz/index.html",
   "climate-quiz/data.js",
   ```

3. `README.md`, 테스트, 교사용 정답 파일은 넣지 않습니다.
4. 3절의 검사 4개를 실행합니다.

파일 이름의 대소문자가 다르면 내 컴퓨터에서는 열려도 운영에서 404가 될 수 있습니다. `check-hub-links.mjs`가 이것도 찾습니다.

### ③ 슬라이드나 앱의 문구 한 곳 고치기

1. 문구가 있는 파일을 찾습니다.

   ```bash
   git grep -n "고칠 문구"
   ```

2. 그 줄만 고칩니다. 같은 문구가 여러 곳에 나오면 모두 확인합니다.
3. 브라우저에서 파일을 열어 390px(휴대전화)와 1280px(전자칠판) 폭에서 봅니다. 슬라이드는 고친 장의 글자가 잘리지 않는지 봅니다.

**함께 고쳐야 하는 곳**

| 고친 것 | 함께 할 일 |
|---|---|
| 슬라이드 제목 | `hub/links.js`의 차시 이름, `exit-quiz/data.js`의 차시 제목 |
| `wcgeo-intro/`, `hjgeo-intro/`의 JS·CSS | `js/version.js`의 버전과 `index.html`·`app.html`의 `?v=` 값. 안 바꾸면 예전 화면이 남을 수 있습니다 |
| `geo-games/data/` | `node geo-games/tools/build-offline.mjs`와 `node geo-games/tools/build-review.mjs` 실행 |
| `exit-quiz/data.js` | `node --test exit-quiz/data.test.mjs` 실행 |

### ④ Draft PR → 검사 → 승인 → 병합 → 배포 확인

1. 바뀐 파일을 확인합니다. 고치려던 파일만 있어야 합니다.

   ```bash
   git status --short
   ```

2. 파일 이름을 직접 적어 담고 커밋합니다.

   ```bash
   git add hub/links.js
   ```

   ```bash
   git commit -m "fix(hub): 01차시 제목 맞춤"
   ```

3. 올립니다.

   ```bash
   git push -u origin fix/짧은-이름
   ```

4. GitHub 저장소 화면에서 **Compare & pull request**를 누르고, 초록 단추 옆 화살표에서 **Create draft pull request**를 고릅니다.
5. PR 아래쪽 검사가 모두 초록인지 봅니다. 회색 "neutral"은 실패가 아닙니다.
6. 교사가 **Files changed**를 보고 승인하면 **Ready for review** → **Merge pull request**를 누릅니다. AI는 이 단계를 대신하지 않습니다.
7. **Actions** 탭에서 `Deploy static site to GitHub Pages`가 초록인지 확인합니다.
8. 운영 주소를 새로 고쳐 바뀐 내용을 눈으로 봅니다. 예전 화면이면 `Ctrl+F5`를 누릅니다.

### ⑤ 잘못 올렸을 때 되돌리기

병합된 PR 화면 아래의 **Revert** 단추가 가장 쉽습니다. 되돌리는 새 PR이 만들어지고, 그 PR을 병합하면 사이트도 돌아갑니다.

명령으로 할 때는 먼저 되돌릴 커밋을 찾습니다.

```bash
git log --oneline -10 origin/main
```

```bash
git switch -c revert/짧은-이름 origin/main
```

제목이 `Merge pull request`로 시작하는 커밋이면 `-m 1`을 붙입니다.

```bash
git revert -m 1 커밋번호
```

제목 끝에 `(#229)`처럼 번호가 붙은 일반 커밋이면 그대로 씁니다.

```bash
git revert 커밋번호
```

그다음은 ④의 3번부터 같습니다. `git reset --hard` 뒤 강제 push는 하지 않습니다. 비밀번호나 개인정보를 올렸다면 되돌려도 **기록에 남습니다.** 먼저 그 비밀번호를 바꾸고 교사에게 알리세요.

---

## 5. 링크 점검 스크립트

```bash
node scripts/check-hub-links.mjs
```

파일을 바꾸지 않고 인터넷에도 접속하지 않습니다. 허브를 고친 뒤, 병합 전, 학기 시작 전에 실행합니다.

| 결과 | 뜻 | 할 일 |
|---|---|---|
| `결과: 오류 없음`, exit 0 | 안쪽 링크가 모두 열림 | 그대로 진행 |
| `[오류]`, exit 1 | **P0.** 학생이 누르면 404가 되거나 배포가 멈춤 | 병합 전에 고침 |
| `[참고]` | **P2.** 사이트는 정상 | 급하지 않음 |

**P0로 보는 것**

- 허브 링크가 가리키는 파일이 없음
- 파일은 있지만 `scripts/public-files.json`에 없음
- 공개 목록에 적힌 파일이 없거나 같은 줄이 두 번 있음
- 공개 화면 안의 링크·그림·스크립트 주소가 깨졌거나 비공개 파일을 가리킴

**찾지 못하는 것**: 바깥 사이트가 열리는지, JavaScript가 실행 중에 만드는 주소, 글자 크기, 내용의 정확성.

오류가 있어도 exit 0으로 끝내려면 `--warn-only`를 붙입니다. 2026-12-26 기준 결과는 오류 0건, 참고 11건입니다. 참고 11건은 모두 허브에서 연결되지 않은 공개 화면입니다.

스크립트를 고쳤다면 다음 검사를 실행합니다.

```bash
node --test scripts/check-hub-links.test.mjs
```

---

## 6. 알려진 위험

| 위험 | 지킬 것 |
|---|---|
| **퀴즈 정답이 공개됨** — `exit-quiz/data.js`와 `geo-games/data/`에 정답·해설이 있고 운영 주소에서도 열립니다 | 학생에게 파일로 주지 않습니다. 평가에 쓰지 않습니다. 정답을 숨겨야 하는 문항은 이 저장소에 넣지 않습니다 |
| **교사용 활동지 정답** — `lesson-packs/hj-print-31-35-36/`은 사이트에는 없지만 저장소에서 보입니다 | 공개 목록에 넣지 않습니다. 수행평가 문항으로 다시 쓰지 않습니다 |
| **「빅쇼트」** — `lesson-media-board/`에서 교사 참고 전용입니다 | 학생에게 보여 주는 목록으로 옮기지 않습니다 |
| **퀴즈 내용은 초안** — `exit-quiz/`, `geo-games/`는 교사 검토 전입니다 | 수업 전에 해당 차시를 확인합니다. 33~36차시에는 "교사 확인 필요" 표시가 있습니다 |
| **claude.ai에 있는 자료 2개** — 허브의 「수업 영화관」 「수업 플레이리스트」 | 2027-01-08 전에 HTML을 백업합니다. 구독이 끝난 뒤에도 열리는지는 미확인입니다 |
| **위성 지도의 바깥 서버** — SkyView는 unpkg나 jsDelivr와 위성 사진 서버가 필요합니다 | 학교망에서 미리 열어 봅니다. 안 되면 목록·설명으로 수업합니다 |
| **학급경영실** — `classroom/`은 이름을 그 브라우저에 저장합니다 | 예시에 실제 학생 이름을 넣지 않습니다. 공용 PC에서는 공용 PC 모드를 씁니다 |
| **끝난 행사 앱** — `veteransgeo/`는 Firebase를 씁니다 | 설정 파일과 데이터 규칙을 건드리지 않습니다 |
| **자동 실행** — `teacher-telegram-notifications.yml`은 평일마다 정해진 시각에 실행됩니다 | 코드 작업 중에 켜거나 끄지 않습니다. 바꾸려면 교사에게 묻습니다 |
| **공개하면 안 되는 개인 페이지** — `scripts/public-boundary.test.mjs`가 막고 있습니다 | 이 검사를 지우거나 느슨하게 고치지 않습니다 |

---

## 7. 정리 후보 (목록만, 아무것도 지우지 않았음)

### 폴더와 화면

| 후보 | 근거 | 지우기 전 확인할 것 |
|---|---|---|
| `ai-arena/` | 허브·보관함에서 닿지 않음 | 다른 곳에 주소를 나눠 준 적이 있는지 |
| `birthday-bookmarks/farewell.html` | 허브에서 카드를 내림(PR #221) | 학생에게 준 링크가 있는지 |
| `veteransgeo/memory-steps/`, `veteransgeo/teacher.html` | 끝난 행사, 허브에서 닿지 않음 | Firebase 사용 여부, 인쇄물 QR |
| `budapest-phrasebook/`, `notion-print/` | 새 주소로 보내기만 함 | 예전 링크를 아직 쓰는지. 작으므로 두어도 무방 |
| `kosis-egis-tool/index.html` | `kosis-egis/`와 겹치는 시작 화면 | 폴더의 엔진은 **지우면 안 됨**. `kosis-egis/`가 사용 |
| `birthday-bookmark/`, `birthday-bookmarks/` | v2가 있고 배경 그림 10개가 중복 | 나눠 준 QR. 현재 결정은 **유지**(`README.md`) |
| `lesson-packs/hj-print-31-35-36/` | 허브·슬라이드에서 연결되지 않음 | 아직 인쇄해서 쓰는지 |
| `lesson-packs/svg-core-pilot-6/` | 시범 제작 도식, 연결 없음 | 슬라이드에 넣을 계획이 있는지 |
| `docs/daily/`, `docs/integrations/`, `docs/skyview/*-log.md` | 지난 작업 기록 | 결정 근거로 다시 볼 일이 있는지 |

### 브랜치

2026-12-26 원격 기준으로 `main`을 뺀 82개입니다. 다음 명령으로 최신 목록을 봅니다.

```bash
git fetch --prune origin
```

```bash
git branch -r
```

**공통으로 확인할 것**

1. GitHub의 PR 화면에서 병합 여부와 마지막 커밋을 봅니다. 여러 커밋을 하나로 합쳐 병합한 PR이 많아 `git branch --merged`에는 대부분 나오지 않습니다.
2. 열린 PR이 쓰는 브랜치인지 봅니다.
3. 다른 AI나 사람이 이어서 작업 중인지 봅니다.

#### 가. PR이 병합된 브랜치 55개 — 지워도 될 가능성이 가장 높음

근거: 브랜치의 마지막 커밋이 병합된 PR의 마지막 커밋과 같습니다.

<details>
<summary>목록 펼치기</summary>

| PR | 브랜치 |
|---|---|
| #168 | `feat/geo-motion-lab-2026-12` |
| #172 | `feat/geo-games-pilot-2026-12` |
| #173 | `feat/hj-print-31-35-36-svg6-2026-12` |
| #174 | `feat/wc-01-lesson-slide-v2-2026-12` |
| #176 | `feat/wc-02-07-lesson-slides-v2-2026-12` |
| #177 | `feat/wc-08-13-lesson-slides-v2-2026-12` |
| #178 | `feat/wc-14-19-lesson-slides-v2-2026-12` |
| #179 | `feat/wc-20-25-lesson-slides-v2-2026-12` |
| #180 | `codex/pin-actions-20261224` |
| #182 | `feat/wc-26-31-lesson-slides-v2-2026-12` |
| #183 | `feat/wc-32-36-lesson-slides-v2-2026-12` |
| #184 | `claude/egis-final-review-2026-12` |
| #185 | `feat/hj-01-06-lesson-slides-v2-2026-12` |
| #186 | `claude/egis-presentation-practice-2026-12` |
| #187 | `chore/publish-wc-lesson-slides-v2-2026-12` |
| #188 | `claude/wc-slides-korean-songs-2026-12` |
| #189 | `claude/happygeo-hub-2026-12` |
| #190 | `feat/hj-31-36-lesson-slides-v2-2026-12` |
| #191 | `claude/hub-add-notion-picks-2026-12` |
| #192 | `feature/birthday-bookmark-space-24` |
| #193 | `feat/hj-07-09-28-30-lesson-slides-v2-2026-12` |
| #194 | `feat/birthday-bookmark-studio-2026-12` |
| #197 | `chore/hj-lesson-slides-public-allowlist-2026-12` |
| #198 | `claude/hj-songs-20261224` |
| #199 | `claude/wc-review-20261224` |
| #200 | `claude/map-font-order-20261224` |
| #201 | `claude/hub-birthday-v2-20261225` |
| #202 | `claude/hangeo-slides-leftover-review-fixes` |
| #203 | `claude/geo-motion-lab-polish-1798165677` |
| #204 | `claude/great-ramanujan-ox86c5` |
| #205 | `claude/blissful-mendel-w9jqcw` |
| #206 | `claude/quirky-hypatia-88mvax` |
| #207 | `claude/geo-motion-lab-publish-1798166525` |
| #208 | `feat/classroom-editor` |
| #209 | `claude/hangeo-slides-textbook-check` |
| #210 | `claude/wc36-menu-semester-wording` |
| #211 | `claude/awesome-fermi-tf2did` |
| #212 | `claude/hj-slides-leftover-179816666524513` |
| #213 | `claude/hub-geo-motion-lab-1798167242` |
| #214 | `claude/hj-slides-unit-179816732016725` |
| #215 | `claude/classroom-guideline-exception-20261225` |
| #216 | `claude/happy-curie-6dj2kb` |
| #217 | `claude/cool-volta-t41bv9` |
| #218 | `claude/hj-stat-sources-179816863731213` |
| #220 | `claude/skyview-hint-mask-17981687585172` |
| #221 | `claude/hub-remove-farewell-card` |
| #222 | `claude/geo-games-fix-flagged` |
| #223 | `claude/geo-games-textbook-check-1798207692` |
| #224 | `codex/skyview-compare-40` |
| #225 | `codex/skyview-diagrams-40` |
| #226 | `fix/egis-audit-20261226` |
| #227 | `claude/cool-goldberg-4eu32m` |
| #228 | `feat/hub-abc-20261226` |
| #229 | `fix/egis-table-export-261226` |
| #230 | `feat/hub-exit-quiz-link-20261226` |

</details>

#### 나. PR이 병합 없이 닫힌 브랜치 22개 — 내용 확인 필요

근거: `main`에 없는 커밋이 있습니다. 지우면 그 작업을 되찾기 어려울 수 있습니다. 같은 내용이 다른 PR로 들어갔는지 먼저 봅니다. ※는 PR이 닫힌 뒤 커밋이 더해졌거나 바뀐 브랜치입니다.

<details>
<summary>목록 펼치기</summary>

| PR | 브랜치 | 마지막 커밋 | `main`에 없는 커밋 |
|---|---|---|---|
| #1 | `docs/k-skill-integration-20261019` | 2026-10-19 | 6 |
| #6 | `codex/cloud-continuity-20261023` | 2026-10-23 | 4 |
| #7 | `codex/veteransgeo-upgrade` | 2026-11-02 | 60 |
| #22 ※ | `audit/geoteacher-zero-smoke-20261104` | 2026-11-04 | 2 |
| #25 | `diag/geoteacher-tail-one-of-two-safe-evidence` | 2026-11-13 | 6 |
| #27 | `feat/happygeo-climograph-pilot-20261106` | 2026-11-16 | 8 |
| #29 | `codex/kosis-region-crosswalk-20261126` | 2026-11-26 | 10 |
| #30 | `docs/ai-studio-antigravity-20261130` | 2026-11-30 | 1 |
| #32 | `docs/deployment-principles-20261202` | 2026-12-02 | 1 |
| #34 | `ui/egis-preview-20261202` | 2026-12-02 | 11 |
| #37 | `security/pages-guard-20261202` | 2026-12-02 | 1 |
| #40 ※ | `docs/egis-10-lessons-roadmap` | 2026-12-02 | 2 |
| #57 ※ | `ux/egis-student-path-20261204` | 2026-12-04 | 6 |
| #61 ※ | `ux/egis-subject-filter-20261204` | 2026-12-04 | 2 |
| #80 | `ui/egis-preview-20261209` | 2026-12-09 | 1 |
| #81 | `docs/ai-studio-antigravity-20261209` | 2026-12-09 | 1 |
| #82 | `docs/deployment-principles-20261209` | 2026-12-09 | 1 |
| #133 | `test/skyview-mobile-v3-2-20261217` | 2026-12-17 | 8 |
| #169 | `feat/wc-01-lesson-pack-pilot-2026-12` | 2026-12-23 | 5 |
| #171 | `feat/hj-01-lesson-pack-pilot-2026-12` | 2026-12-23 | 1 |
| #181 | `codex/geography-v5-20261224` | 2026-12-24 | 2 |
| #219 | `claude/geo-games-bank100-179816809011978` | 2026-12-25 | 6 |

</details>

#### 다. PR이 없는 브랜치 5개 — 만든 이유부터 확인

| 브랜치 | 마지막 커밋 | `main`에 없는 커밋 |
|---|---|---|
| `codex/initial-test` | 2026-10-14 | 2 |
| `codex/veteransgeo-live-v2` | 2026-11-05 | 86 |
| `deploy/happygeo-holding-20261130` | 2026-11-30 | 2 |
| `test/ai-arena-pr47-browser-20261203` | 2026-12-03 | 4 |
| `test/egis-pr66-live-20261207` | 2026-12-07 | 1 |
