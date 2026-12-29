export const subjects = {
  ts:'통합사회 (지리)', wc:'세계시민과 지리', hj:'한국지리 탐구', tools:'전체 도구 한눈에'
}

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
  return {
    ...(lesson.slides && {'수업 슬라이드':lesson.slides}),
    [intro]:tools[intro],
    '마무리 퀴즈':tools['마무리 퀴즈']+(lesson.slides ? '#'+lesson.id : ''),
    ...Object.fromEntries(['지리 출제실','SkyView','기후 감각 여행','오늘의 한 장면 토론',
      '지리 데이터 랩','수업 미디어 보드','평가·세특 자료실'].map(name=>[name,tools[name]]))
  }
}
