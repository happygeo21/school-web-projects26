export const subjects = {
  ts:'통합사회 (지리)', wc:'세계시민과 지리', hj:'한국지리 탐구', dt:'도시의 미래 탐구', tools:'전체 도구 한눈에'
}

// 통합사회1·2 지리 핵심 수업 슬라이드 v2 (lesson-packs/ts-geo-lesson-slides-v2).
// 차시 제목·단원·성취기준은 각 slides.html 안내와 README, 10통사 코드는 교육부 고시 제2022-33호 [별책 7] 기준입니다.
// 01차시(통합적 관점)와 06차시(세계화와 평화)는 출발판의 9개 성취기준 행에 대응하는 기준이 없습니다.
export const tsSlides = [
  {id:'ts-01',unit:'통합사회1 · 통합적 관점',title:'배는 왜 사막에 있을까?',standards:['10통사1-01-01','10통사1-01-02'],slides:'lesson-packs/ts-geo-lesson-slides-v2/ts-01/slides.html'},
  {id:'ts-02',unit:'통합사회1 · 자연환경과 인간',title:'기후가 집을 지었다고?',standards:['10통사1-03-01'],slides:'lesson-packs/ts-geo-lesson-slides-v2/ts-02/slides.html'},
  {id:'ts-03',unit:'통합사회1 · 자연환경과 인간',title:'강도 사람처럼 권리를 가질까?',standards:['10통사1-03-02'],slides:'lesson-packs/ts-geo-lesson-slides-v2/ts-03/slides.html'},
  {id:'ts-04',unit:'통합사회1 · 문화와 다양성',title:'밥상은 왜 나라마다 다를까?',standards:['10통사1-04-01'],slides:'lesson-packs/ts-geo-lesson-slides-v2/ts-04/slides.html'},
  {id:'ts-05',unit:'통합사회1 · 생활공간과 사회',title:'도시는 우리를 어떻게 바꿨을까?',standards:['10통사1-05-01'],slides:'lesson-packs/ts-geo-lesson-slides-v2/ts-05/slides.html'},
  {id:'ts-06',unit:'통합사회2 · 세계화와 평화',title:'세계적 카페는 왜 한글 간판을 달까?',standards:['10통사2-04-01'],slides:'lesson-packs/ts-geo-lesson-slides-v2/ts-06/slides.html'},
  {id:'ts-07',unit:'통합사회2 · 미래와 지속가능한 삶',title:'사람이 늘어도 걱정, 줄어도 걱정?',standards:['10통사2-05-01'],slides:'lesson-packs/ts-geo-lesson-slides-v2/ts-07/slides.html'},
  {id:'ts-08',unit:'통합사회2 · 미래와 지속가능한 삶',title:'바람이 부는데 발전기를 끈다고?',standards:['10통사2-05-02'],slides:'lesson-packs/ts-geo-lesson-slides-v2/ts-08/slides.html'}
]

// 「도시의 미래 탐구」 12차시 초안. 차시 하나에 성취기준 하나입니다(교육부 고시 제2022-33호 [별책 7]).
// lessons.js는 sync.mjs가 다시 쓰는 파일이라 도탐 자료는 여기에 둡니다. 질문·노래는 dt-media-guide/와 같습니다.
// 1~6차시 제목·노래는 lesson-packs/dt-01-06-lesson-slides-v2(PR #337) 기준으로 맞췄습니다.
export const dtGuide = 'dt-media-guide/'
// 슬라이드 PR이 main에 병합되고 scripts/public-files.json에 등록된 뒤에만 true로 바꿉니다.
export const dtSlidePacks = {
  'dt-01-06-lesson-slides-v2':false,
  'dt-07-12-lesson-slides-v2':false
}
export const dtStandards = {
  '12도탐01-01':'도시의 의미와 생활양식',
  '12도탐01-02':'도시의 발달과 유형',
  '12도탐01-03':'살기 좋은 도시',
  '12도탐02-01':'도시 체계와 공간 구조',
  '12도탐02-02':'도시 브랜딩과 건축',
  '12도탐02-03':'서비스업 성장과 소비주의',
  '12도탐02-04':'첨단 산업·모빌리티·스마트 도시',
  '12도탐03-01':'도시 환경 문제와 재난',
  '12도탐03-02':'부동산과 주거 문제',
  '12도탐03-03':'국제 이주와 공존',
  '12도탐04-01':'지속가능성과 회복력',
  '12도탐04-02':'공공성과 도시 정치'
}
export const dtLessons = [
  {id:'dt-01',unit:'Ⅰ. 삶의 공간, 도시',title:'오늘 스친 사람, 몇 명이나 아나요?',standards:['12도탐01-01'],ask:'행정구역이 같으면 생활권도 하나일까?',story:'화순과 서울의 생활권을 지도에서 비교하기',song:'볼빨간사춘기 · Seoul'},
  {id:'dt-02',unit:'Ⅰ. 삶의 공간, 도시',title:'도시도 나이를 먹을까?',standards:['12도탐01-02'],ask:'항구에서 자란 도시는 시간이 지나며 어디로 뻗어 나갈까?',story:'리버풀과 두바이가 뻗어 나간 방향 그려 보기',song:'박보람 · 혜화동 (혹은 쌍문동)'},
  {id:'dt-03',unit:'Ⅰ. 삶의 공간, 도시',title:'100점짜리 도시는 있을까?',standards:['12도탐01-03'],ask:'같은 거리라도 유모차를 밀고 가기 쉬운 길은 어디일까?',story:'코펜하겐과 서울에서 공원까지 걷는 길 비교하기',song:'DAY6 · HAPPY'},
  {id:'dt-04',unit:'Ⅱ. 변화하는 도시',title:'내 휴대폰은 몇 도시를 거쳤을까?',standards:['12도탐02-01'],ask:'중심이 하나인 도시와 여럿인 도시를 어떻게 가려낼까?',story:'파리와 서울에서 중심지 찾아 표시하기',song:'자이언티 · 양화대교'},
  {id:'dt-05',unit:'Ⅱ. 변화하는 도시',title:'건물 하나로 도시가 달라질까?',standards:['12도탐02-02'],ask:'대표 건축물은 누구에게 열려 있을까?',story:'빌바오 미술관과 시드니 공연장 둘레 살펴보기',song:'버스커 버스커 · 여수 밤바다'},
  {id:'dt-06',unit:'Ⅱ. 변화하는 도시',title:'터치 한 번에 거리가 바뀐다고?',standards:['12도탐02-03'],ask:'큰 상점과 골목 상점은 같은 자리를 원할까?',story:'홍콩의 큰 상점과 전주 한옥마을 골목 비교하기',song:'STAYC · ASAP'},
  {id:'dt-07',unit:'Ⅱ. 변화하는 도시',title:'똑똑한 도시는 누구에게 편리할까?',standards:['12도탐02-04'],ask:'새 산업 단지에 도로를 더 놓으면 출퇴근이 편해질까?',story:'성남 판교와 싱가포르의 출퇴근 길 살펴보기',song:'Daft Punk · Technologic'},
  {id:'dt-08',unit:'Ⅲ. 도시 문제와 공간 정의',title:'같은 비가 내려도 왜 피해는 다를까?',standards:['12도탐03-01'],ask:'물이 넘칠 때 먼저 지켜야 할 곳은 어디일까?',story:'방콕과 로테르담의 낮은 땅과 물길 찾아보기',song:'에픽하이 · 우산 (Feat. 윤하)'},
  {id:'dt-09',unit:'Ⅲ. 도시 문제와 공간 정의',title:'집은 살아가는 곳일까, 사고파는 물건일까?',standards:['12도탐03-02'],ask:'집을 많이 지으면 누구나 직장 가까이 살 수 있을까?',story:'홍콩과 서울에서 집과 일터의 거리 비교하기',song:'정밀아 · 서울역에서 출발'},
  {id:'dt-10',unit:'Ⅲ. 도시 문제와 공간 정의',title:'다른 문화가 이웃이 되면 도시는 어떻게 달라질까?',standards:['12도탐03-03'],ask:'이주민이 처음 찾아갈 공공기관은 어디에 있으면 좋을까?',story:'런던과 토론토에서 안내소 자리 골라 보기',song:'HUNTR/X (케이팝 데몬 헌터스) · What It Sounds Like'},
  {id:'dt-11',unit:'Ⅳ. 도시의 미래',title:'재난이 지나간 뒤 도시는 어떻게 다시 일어설까?',standards:['12도탐04-01'],ask:'큰비가 온 뒤에도 길이 끊기지 않으려면 무엇을 남겨야 할까?',story:'암스테르담과 부산에서 길 하나가 끊겼을 때 돌아갈 길 찾기',song:'유아 · 숲의 아이'},
  {id:'dt-12',unit:'Ⅳ. 도시의 미래',title:'도시의 주인은 누구일까?',standards:['12도탐04-02'],ask:'찻길과 철길이 공원이 되면 누가 혜택을 볼까?',story:'뉴욕 하이라인과 서울역 둘레의 걷는 길 비교하기',song:'처진 달팽이 (유재석·이적) · 말하는 대로'}
].map((lesson,i)=>{
  const pack = Object.keys(dtSlidePacks)[i<6 ? 0 : 1]
  return dtSlidePacks[pack] ? {...lesson,slides:'lesson-packs/'+pack+'/'+lesson.id+'/slides.html'} : lesson
})

// Paths relative to the repository root. The compare page handles #amazing.
export const tools = {
  '세계시민과 지리 도입 앱':'wcgeo-intro/',
  '한국지리 탐구 도입 앱':'hjgeo-intro/',
  '마무리 퀴즈':'exit-quiz/',
  '평가·세특 자료실':'exam-setek-bank/',
  '지리 출제실':'geo-exam-studio/',
  'SkyView':'skyview/',
  'SkyView 지구 탐험':'skyview/compare.html#amazing',
  '기후 감각 여행':'climate-sound-trip/',
  '오늘의 한 장면 토론':'cinema-debate/',
  '지리 데이터 랩':'geo-data-lab/',
  '수업 미디어 보드':'lesson-media-board/',
  '첫 주 수업 준비':'first-week-starter/',
  'EGIS 탐구 길라잡이':'egis-student-guide/',
  '통계 지도 만들기':'kosis-egis/easy.html'
}
export function quickLinks(lesson){
  const dt = lesson.id.startsWith('dt-')
  const intro = lesson.id.startsWith('wc') ? '세계시민과 지리 도입 앱' :
    lesson.id.startsWith('hj') ? '한국지리 탐구 도입 앱' : '첫 주 수업 준비'
  const slideTitle = lesson.id.startsWith('ts-') ? '통합사회 수업 슬라이드' : '수업 슬라이드'
  return {
    ...(lesson.slides && {[slideTitle]:lesson.slides}),
    ...(dt ? {'도시의 미래 탐구 학습실':dtGuide+'#'+lesson.id} : {[intro]:tools[intro]}),
    // 마무리 퀴즈에는 아직 통합사회·도시의 미래 탐구 차시가 없어 ts-, dt-는 퀴즈 첫 화면으로 엽니다.
    '마무리 퀴즈':tools['마무리 퀴즈']+(lesson.slides && !dt && !lesson.id.startsWith('ts-') ? '#'+lesson.id : ''),
    ...Object.fromEntries(['지리 출제실','SkyView','기후 감각 여행','오늘의 한 장면 토론',
      '지리 데이터 랩','수업 미디어 보드','평가·세특 자료실'].map(name=>[name,tools[name]]))
  }
}
