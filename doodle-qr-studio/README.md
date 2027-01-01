# 우리 반 QR 스튜디오 (`doodle-qr-studio`)

주소: https://happygeo21.github.io/school-web-projects26/doodle-qr-studio/

링크를 넣으면 **손그림(마커 손글씨)** 또는 **아이콘 격자**로 그린 QR 코드를 만들어 주는 한 장짜리 웹앱입니다.
그림이 곧 QR 코드라서, 일반 스마트폰 카메라로 스캔됩니다. 링크와 문구는 **브라우저 안에서만** 처리하고 밖으로 보내지 않습니다(외부 서버 전송 0건).

## 무엇을 할 수 있나요

- **링크 입력** + **손글씨 문구**(선택): QR 안에 크게 적히는 문구. 영문·숫자·기본 기호만 손글씨로 들어갑니다.
- **빠른 예시**: `학교 허브`, `담임 OT`, `추억 도감`, `생일 책갈피` — 공개된 우리 반 자료 주소를 한 번에 넣습니다.
- **모양 2종**: `손그림` / `아이콘 격자`. **잉크 5색**: 검정·파랑·빨강·초록·보라(바탕 색도 함께 바뀝니다).
- **지리·학급 아이콘**: 아이콘 격자 모양에는 지구·산·나침반이 한 자리씩 들어가고, 하트·별·종이비행기 같은 아이콘도 함께 나옵니다.
- **한글 캡션 카드**: `한글 캡션 넣기`를 켜고 제목·안내 문구(예: `우리 반 추억 도감`, 40자까지)를 적으면, PNG로 저장할 때 QR **아래 흰 종이**에 한글이 얹혀 인쇄·안내장·책갈피에 바로 쓸 수 있습니다. QR 본체와 흰 여백(Quiet Zone)은 건드리지 않습니다.
- **저장**: `PNG`(그림 파일, 2000px) · `SVG`(벡터) · `MP4`(그려지는 영상). 한글 캡션은 PNG에만 들어갑니다.
- 스스로 jsQR로 다시 읽어 **스캔되는지 확인한 그림만** 보여 주고, 잉크를 바꿀 때도 다시 확인합니다.

## 인쇄할 때 꼭 지킬 것

- 인쇄하기 전에 **실제 스마트폰 카메라로 꼭 한 번 스캔**해 보세요. 앱 안의 확인은 한 가지 디코더와 흉내 낸 흐린 그림으로 하는 것이라, 실제 카메라·종이·조명은 직접 확인해야 합니다.
- 일반 QR보다 **조금 크게** 인쇄하고, **흰 여백**을 꼭 지켜 주세요. 특히 아이콘 격자는 칸이 촘촘해 작게 인쇄하면 잘 안 읽힙니다.
- 어둡거나 무늬 있는 종이·배경 위에는 놓지 마세요.
- 링크가 길면(대략 70자 이상) 손그림 모양에 그릴 자리가 줄어듭니다. 너무 길면 아이콘 격자 모양을 쓰거나 더 짧은 링크를 쓰세요.

## 고치려면

- 공개되는 파일은 `index.html` 한 개(모두 들어 있는 한 장짜리 파일)와 이 라이선스 파일뿐입니다.
- 원본 소스는 `_src/` 에 있습니다. 고친 뒤 아래를 실행하면 `index.html`이 다시 만들어집니다. (Node 22.19 이상, 설치할 패키지 없음)

  ```sh
  node doodle-qr-studio/_src/scripts/build.js
  ```

- `index.html`에는 스크립트·스타일·글꼴·아이콘이 모두 들어 있어서, 고칠 때는 `_src/`를 고치고 다시 빌드하는 쪽을 권합니다.
- `scripts/public-files.json`에 `doodle-qr-studio/index.html`과 `doodle-qr-studio/LICENSE-UPSTREAM.txt`가 들어 있어야 배포됩니다. `_src/`는 배포 목록에 넣지 않습니다.

## 바꾼 점 (원본 대비)

원본은 [iarmankhan/doodle-qr](https://github.com/iarmankhan/doodle-qr) (MIT, [qr.arman.wtf](https://qr.arman.wtf))입니다. QR 해법·그림 엔진(`src/engine`)은 그대로 쓰고, 화면과 몇 가지를 더했습니다.

| 파일 | 바꾼 내용 |
|---|---|
| `_src/src/page/index.html` | 한국어 화면, 빠른 예시, 한글 캡션 입력·미리보기, 인쇄 안내, 브라우저 안 처리 안내, 출처 표기 |
| `_src/src/page/style.css` | 한국어 UI 레이아웃(휴대폰 한 칸 / 컴퓨터 좌우 2칸), 버튼·칸 모양 |
| `_src/src/page/app.js` | 한국어 문구, 빠른 예시, 한글 캡션 PNG 합성(`captionCard`), 잉크·공유 이름 |
| `_src/src/engine/icon-art.js` | 우리 교실 아이콘 `globe`(지구)·`mountain`(산)·`compass`(나침반) 추가 |
| `_src/src/engine/icon-page.js` | 아이콘 격자 한 장에 지구·산·나침반이 먼저 한 자리씩 들어가도록 배치 |
| `_src/scripts/build.js` | 빌드 결과를 `doodle-qr-studio/index.html`로 바로 쓰도록 출력 경로만 변경 |

## 출처와 라이선스

- 원본: **doodle-qr** © 2026 Arman Khan — MIT License ([github.com/iarmankhan/doodle-qr](https://github.com/iarmankhan/doodle-qr), [@codingwitharman](https://x.com/codingwitharman))
- 아이디어: QArt Codes (Russ Cox), rebane2001의 doodled QR 코드
- 스캔 확인: **jsQR** — Apache License 2.0
- 영상 저장: **mp4-muxer** — MIT License
- 글꼴: **Andika** — SIL Open Font License 1.1
- 자세한 전문은 [`LICENSE-UPSTREAM.txt`](LICENSE-UPSTREAM.txt)에 있습니다.
