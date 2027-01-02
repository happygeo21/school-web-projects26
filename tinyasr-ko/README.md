# 소리노트 · 오프라인 받아쓰기 (`tinyasr-ko/`)

녹음이나 소리·동영상 파일을 **이 기기 안에서** 받아쓰는 웹앱입니다. 음성은 어디로도 보내지 않고, 처음 한 번만 받아쓰기 모델을 Hugging Face에서 내려받아 브라우저(Cache API)에 저장한 뒤에는 인터넷 없이도 받아쓰기가 됩니다.

- 주소(병합 후): https://happygeo21.github.io/school-web-projects26/tinyasr-ko/
- 쓰는 곳: 답사·인터뷰 받아쓰기, 수업 메모, 수업 영상의 `.srt` 자막 만들기
- 엔진: [TinyASR](https://github.com/dkaraush/tinyasr) (© dkaraush, Apache License 2.0)의 WebAssembly(단일 스레드 SIMD) 빌드
- 라이선스 전문과 출처: [`LICENSE-UPSTREAM.txt`](LICENSE-UPSTREAM.txt)

## 쓰는 법

1. 언어를 고릅니다 — **한국어**(기본) / **English** / **자동 감지**.
2. **녹음 시작**을 누르고 말한 뒤 **멈추고 받아쓰기**를 누르거나, **파일로 받아쓰기**로 `mp3 · wav · m4a · webm · ogg · mp4` 파일을 고릅니다.
3. 처음 한 번은 모델을 내려받습니다(진행 막대에 MB가 표시됨). 모델은 `Cache API`에 저장되어 다음부터는 다시 받지 않습니다.
4. 받아쓴 글은 바로 고쳐 쓸 수 있고, 용도 태그(`답사 인터뷰` · `수업 아이디어` · `영상 자막` · `메모`)를 붙여 이 기기에만 자동 저장됩니다.
5. **복사** / **.txt 저장** / **.srt 자막**으로 내보냅니다. `.srt`는 TinyASR이 돌려주는 낱말별 시작·끝 시간(초)으로 문장마다 자막을 만듭니다.
6. 홈 화면에 앱처럼 둘 수 있습니다. 안드로이드 Chrome은 `⋮ › 홈 화면에 추가`, 아이폰 Safari는 `공유 › 홈 화면에 추가`.

## 내려받는 파일 (저장소에는 넣지 않음)

| 파일 | 쓰임 | 크기(gzip) | 주소 |
|---|---|---|---|
| `ko.tzf.gz` | 한국어 모델 | 37,771,646 B (36.0 MiB) | `https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/ko.tzf.gz` |
| `en-ru-uk.tzf.gz` | 영어(러시아어·우크라이나어 포함) 모델 | 33,400,935 B (31.9 MiB) | 같은 창고 `/models/en-ru-uk.tzf.gz` |
| `silero_vad.onnx.gz` | 음성 구간 찾기(Silero VAD, MIT) | 1,936,861 B | 같은 창고 `/models/silero_vad.onnx.gz` |
| `tinypar.tpar.gz` | 긴 글 문단 나누기(선택) | 714,826 B | 같은 창고 `/models/tinypar.tpar.gz` |
| `tinylid.bin.gz` | 자동 언어 감지 | 3,877,996 B | 같은 창고 `/models/tinylid.bin.gz` |

- Hugging Face가 응답하지 않으면 같은 파일의 GitHub 사본 두 곳으로 차례로 시도합니다(`dkaraush.github.io/tinyasr/models/`, `raw.githubusercontent.com/dkaraush/tinyasr/main/models/`). 세 곳 모두 `Access-Control-Allow-Origin: *`로 교차 출처 내려받기가 됩니다(2027-01-02 확인).
- 모델은 gzip 그대로 받아 브라우저의 `DecompressionStream('gzip')`으로 풉니다.

## 폴더 구성

| 파일 | 내용 |
|---|---|
| `index.html` | 화면 뼈대(한국어) |
| `style.css` | 모바일 우선 스타일(밝은/어두운 테마) |
| `app.js` | 녹음·파일 변환, 모델 내려받기와 캐시, 받아쓰기 실행, 태그·최근 목록(localStorage), `.txt`/`.srt` 내보내기 |
| `worker.js` | TinyASR WASM 실행(파일 받아쓰기·언어 감지). 화면을 막지 않도록 작업자(Worker)에서 돌림 |
| `sw.js` | 서비스 워커: 화면 파일(작은 정적 파일)을 저장해 인터넷이 끊긴 곳에서도 앱을 다시 열 수 있게 함(온라인이면 새 파일 우선) |
| `tinyasr.wasm` · `tinyasr-relaxed.wasm` | TinyASR WebAssembly(단일 스레드 SIMD / Relaxed SIMD). Relaxed SIMD를 지원하는 브라우저는 `-relaxed`를, 아니면 `tinyasr.wasm`을 씀 (2027-01-02 upstream main, 885,977 B / 881,201 B) |
| `manifest.json` · `icon.svg` · `icon-*.png` · `apple-touch-icon.png` | 홈 화면 앱(PWA) 설정과 아이콘 |

## 알아 둘 점

- **단일 스레드**로 돕니다. TinyASR 데모의 여러 스레드 빌드는 COOP/COEP 헤더가 필요한데 GitHub Pages는 헤더를 직접 못 보내서(서비스 워커로 흉내 냄) 일부러 쓰지 않았습니다. 대신 Pages에서 그대로 돌아갑니다.
- 받아쓰기는 TinyASR의 **파일 받아쓰기 함수**(`tinyasr_file_*`)만 씁니다. 녹음도 멈춘 뒤 같은 길로 들어가서, 실시간 1차 인식보다 정확하고 낱말별 시간이 그대로 남습니다.
- 자동 감지는 `tinylid_speech`로 말소리만 골라 `tinylid_predict`로 언어를 봅니다. 이 앱이 받아쓰는 모델은 한국어와 영어(러시아어·우크라이나어 포함) 두 가지라, 다른 언어로 들리면 가장 가까운 쪽으로 받아쓰고 그 사실을 화면에 알려 줍니다.
- `.srt` 시간: 받아쓴 글을 고치지 않았으면 낱말 시간 그대로(문장 끝 구두점·0.65초 이상 쉼·두 줄 분량(한글 약 36자)·6.5초에서 끊고 한 줄은 한글 약 21자/영문 42자 안에서 나눔), 글을 고쳤으면 전체 길이를 글자 수대로 나눠 배분합니다.
- 외부 분석·추적·쿠키 없음. 나가는 요청은 모델 파일 내려받기(위 주소)뿐입니다.
- 캐시를 지우고 싶으면 브라우저의 사이트 데이터 삭제(또는 개발자 도구 › Application › Cache Storage › `soorinote-models-v1`)를 쓰면 됩니다. 최근 받아쓰기는 `localStorage`의 `soorinote.history.v1`에 최대 30개까지 저장됩니다.

## 고치는 법

- 앱 파일은 빌드 과정 없이 그대로 올라갑니다(`scripts/public-files.json`에 적힌 파일만 배포).
- WASM을 새로 받으려면(upstream 갱신 시):

  ```sh
  curl -sL -o tinyasr-ko/tinyasr.wasm https://raw.githubusercontent.com/dkaraush/tinyasr/main/web/tinyasr.wasm
  curl -sL -o tinyasr-ko/tinyasr-relaxed.wasm https://raw.githubusercontent.com/dkaraush/tinyasr/main/web/tinyasr-relaxed.wasm
  ```

  upstream 모델 형식(`version`)이 바뀌면 `app.js`의 `PACKS`·`HELPERS`·`LID` 주소와 크기도 함께 맞춰야 합니다.
- 새 파일을 넣거나 이름을 바꾸면 `scripts/public-files.json`와 이 README를 함께 고칩니다.
