# 세계 지도 경관 사진 시범 기록 (2026-12)

리뷰 문서 `2026-12-review.md` 3-5의 시범입니다.

## 고른 과정

1. 수업에서 자주 다루는 지형·항만·운하·극지 장소 39곳을 후보로 잡았습니다(사람이 적게 나오는 자연 경관 위주).
2. 사진은 각 장소의 위키데이터 대표 이미지(P18)를 먼저 쓰고, 없거나 맞지 않으면 위키미디어 공용 검색으로 골랐습니다.
3. 교사가 선택판에서 확인하고 34곳을 확정했습니다(2026-12-17). 위성 사진 4곳(갈라파고스·그레이트배리어리프·로테르담·수에즈)과 몽타주 1곳(키루나)은 뺐습니다.

## 구현

- 데이터: `world-city-skyview/world-photos.js` (파일명, 500px 미리보기 주소, 설명 페이지, 작가, 라이선스, 라이선스 주소, 설명).
- 화면: 도시 카드 설명 아래에 120×80 미리보기와 '사진: 작가 · 라이선스 · 위키미디어 공용'. 사진을 누르면 원본 설명 페이지가 새 창으로 열립니다. 사진을 못 불러오면 칸을 숨깁니다. 카드를 접으면 사진도 숨깁니다.
- 도움말 '전체 출처'에 경관 사진과 2014년 위성 영상(PR #122) 항목을 더했습니다(한국 지도에도 위성 영상 항목 추가).
- 검사: `tests/skyview-data/check-data.mjs` 3c(도시 id, 필수 필드, 위키미디어 주소, 라이선스 주소, 중복, 스크립트 포함).

## 사진 목록

설명이 있는 곳은 사진이 도시 자체가 아니라 주변 경관입니다.

| id | 설명 | 라이선스 | 작가 |
|---|---|---|---|
| fuji | 쇼지호에서 본 후지산 | CC BY-SA 3.0 | 名古屋太郎, (edited by Hannes_24) |
| zhangjiajie | — | CC BY-SA 2.5 | Yoo Chung |
| cappadocia | — | CC BY-SA 2.0 | Benh LIEU SONG from Torcy, France |
| grandcanyon | — | CC BY-SA 4.0 | Chensiyuan |
| iguazu | — | CC BY-SA 4.0 | Mariordo (Mario Roberto Durán Ortiz) |
| elcalafate | 페리토 모레노 빙하(엘칼라파테 인근) | CC BY-SA 4.0 | Fernando |
| baikal | 바이칼호와 올혼섬 | CC BY 2.0 | Jason Rogers |
| jungfrau | 알레치 빙하(융프라우 지역) | CC BY-SA 4.0 | Christian David |
| santorini | — | CC BY-SA 4.0 | kallerna |
| machupicchu | — | CC BY-SA 4.0 | Draceane |
| geiranger | — | CC BY-SA 4.0 | W. Bulach |
| halong | — | Public domain | Thierry Boriecolour adjusted by Lycaon |
| uyuni | — | CC BY 3.0 | Pavel Špindler |
| atacamadesert | 달의 계곡(산페드로데아타카마) | CC BY-SA 4.0 | Diego Delso |
| angelfalls | — | CC BY-SA 2.0 | Paulo Capiotti |
| plitvicelakes | — | CC BY 2.0 | Pablo BM from London, England |
| ahaggar | — | CC BY 4.0 | Bernard Gagnon |
| danakil | 다나킬 저지의 달롤 열수 지대 | FAL | A.Savin |
| isalo | — | CC BY-SA 3.0 | Zigomar |
| charyncanyon | — | CC0 | Bgag |
| rotorua | 와이오타푸 지열 지대의 샴페인 풀(로토루아 인근) | CC BY 2.5 | Christian Mehlführer, User:Chmehl |
| queenstown | — | CC BY 2.0 | Lawrence Murray from Perth, Australia |
| vik | — | CC BY 3.0 | Progresschrome |
| longyearbyen | — | Attribution | Svalbard Global Seed Vault/Peter Vermeij |
| giza | 기자 피라미드 | CC BY-SA 4.0 | KennyOMG |
| alula | 코끼리 바위(알울라 인근) | CC BY-SA 4.0 | Uhooep |
| terelj | — | CC BY-SA 4.0 | Chongkian |
| namchebazaar | — | CC BY 2.0 | stevehicks |
| maasaimara | 마사이마라의 마라강 | Public domain | Morris Pügner |
| douz | 그랑 에르그 동부 사막의 모래 언덕(두즈 인근) | CC BY-SA 3.0 | The original uploader was Elcèd77 at French Wikipedia. |
| venice | — | CC BY 3.0 | Pierbou |
| dubrovnik | — | CC BY-SA 4.0 | Zysko serhii |
| balboa | 파나마 운하 가툰 갑문 | CC BY-SA 3.0 | User:Stan Shebs |
| hongkong | 빅토리아 항 | CC BY-SA 4.0 | Bkemaoe HOMA |

작가·라이선스는 위키미디어 공용 API(`prop=imageinfo&iiprop=extmetadata`)에서 받았습니다(2026-12-17).

## 한계

- 이미지는 위키미디어 서버(upload.wikimedia.org)에서 바로 불러옵니다. 학교망에서 이 주소가 막히면 사진 칸이 숨겨집니다. 짧은 시간에 아주 많이 넘기면 위키미디어가 일시적으로 거절(429)할 수 있습니다.
- 파일이 지워지거나 이름이 바뀌는지는 검사 스크립트가 확인하지 않습니다(네트워크 검사 없음). 학기마다 한 번 사람이 확인하는 것을 권합니다.
- 사진 속 사람 여부는 미리보기로 확인했습니다. 원본 크기에서 다시 본 것은 아닙니다.
- 한국 지도에는 아직 사진이 없습니다.

## 검증

- 데이터 검사 오류 0(경고 41은 기존 항목), 공개 파일 빌드 검증 120개 일치(119 → 120).
- 로컬 Playwright: 34곳 모두 카드에 사진 표시(연속 전환 때 7곳은 위키미디어 429로 숨겨졌다가 다시 열면 정상), 사진 없는 도시(파리)는 칸 숨김, 390px 가로 넘침 없음, 페이지 오류 0.
