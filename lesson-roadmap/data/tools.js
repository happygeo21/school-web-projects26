export const subjects = {
  ts:'통합사회 (지리)', wc:'세계시민과 지리', hj:'한국지리 탐구', tools:'전체 도구 한눈에'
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
  const intro = lesson.id.startsWith('wc') ? '세계시민과 지리 도입 앱' :
    lesson.id.startsWith('hj') ? '한국지리 탐구 도입 앱' : '첫 주 수업 준비'
  const slideTitle = lesson.id.startsWith('ts-') ? '통합사회 수업 슬라이드' : '수업 슬라이드'
  return {
    ...(lesson.slides && {[slideTitle]:lesson.slides}),
    [intro]:tools[intro],
    // 마무리 퀴즈에는 아직 통합사회 차시가 없어 ts-는 퀴즈 첫 화면으로 엽니다.
    '마무리 퀴즈':tools['마무리 퀴즈']+(lesson.slides && !lesson.id.startsWith('ts-') ? '#'+lesson.id : ''),
    ...Object.fromEntries(['지리 출제실','SkyView','기후 감각 여행','오늘의 한 장면 토론',
      '지리 데이터 랩','수업 미디어 보드','평가·세특 자료실'].map(name=>[name,tools[name]]))
  }
}
