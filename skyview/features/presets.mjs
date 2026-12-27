/* 통합사회·지리·일반사회·윤리 단원 프리셋 — 누르면 관련 필터·레이어를 켜고
   교사용 1줄 탐구 질문을 띄운다. 값은 각 모드의 기존 필터 값과 같다.
   world 필터: type(cap·met·city·ind·tour) · growth(up·flat·down)
   korea 필터: cat(tour·food·film·ind·transit) · stat(pop·aged·chg) */

export const PRESETS = [
  {
    id: 'nature', icon: '🌿', label: '자연환경', subject: '지리 · 통합사회',
    effect: '세계: 관광·지형을 3D 지형으로 / 한국: 라벨 없는 지형도',
    question: '위성·지형에서 산지·하천·해안의 모양을 찾고, 사람들이 왜 이곳에 모여 사는지 말해 보세요.',
    world: { filters: { type: 'tour' }, view: '3d' },
    korea: { filters: {}, base: 'terrain', stat: 'off' }
  },
  {
    id: 'urban', icon: '🏙️', label: '도시·교통', subject: '지리 · 일반사회',
    effect: '세계: 주요 도시 / 한국: 교통·철도 노선과 역',
    question: '철도·도로가 모이는 곳은 어디인지, 지형이 교통로와 도시의 자리를 어떻게 정했는지 찾아보세요.',
    world: { filters: { type: 'met' } },
    korea: { filters: { cat: 'transit' } }
  },
  {
    id: 'industry', icon: '🏭', label: '산업·항만', subject: '지리 · 통합사회',
    effect: '세계: 공업·항구 도시 / 한국: 산업·항구 현장',
    question: '항만·산업단지가 해안이나 하천 어귀에 자리한 까닭과, 그곳이 지역 경제에 미치는 영향을 말해 보세요.',
    world: { filters: { type: 'ind' } },
    korea: { filters: { cat: 'ind' } }
  },
  {
    id: 'culture', icon: '🧭', label: '문화·여행', subject: '지리 · 통합사회',
    effect: '세계: 관광·지형 / 한국: 관광명소',
    question: '관광지·문화유산이 어떤 경관과 이야기를 품고 있는지, 관광객이 늘면 지역에 어떤 변화가 생기는지 이야기해 보세요.',
    world: { filters: { type: 'tour' }, view: '2d' },
    korea: { filters: { cat: 'tour' } }
  },
  {
    id: 'society', icon: '⚖️', label: '일사·윤리', subject: '일반사회 · 윤리 · 통합사회',
    effect: '세계: UN 인구 감소 전망 도시 / 한국: 인구 증감률 주제도',
    question: '인구가 늘거나 줄어드는 지역의 공통점을 찾고, 지역 격차와 지속가능성을 위해 어떤 선택이 필요한지 토론해 보세요.',
    world: { filters: { growth: 'down' } },
    korea: { filters: {}, stat: 'chg' }
  }
];

export const presetById = id => PRESETS.find(p => p.id === id) || null;
