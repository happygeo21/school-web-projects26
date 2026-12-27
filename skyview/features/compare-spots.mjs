/* 과거↔현재 위성 비교 지점 고르기 — 두 갈래를 분명히 나눈다.
   · verified: 2014-02-20 판 Esri Wayback 타일로 실제 비교가 열리는 검증된 지점(기존 3곳 그대로)
   · preset: 무료 보관 영상(2014년 2월 이후만 존재)으로는 변화 전 모습을 볼 수 없는 지점.
     가짜 '과거' 영상을 만들지 않고, 현재 위성에서 관찰할 좌표·탐구 질문·비교 안내만 제공한다.
   좌표 출처: archive는 skyview-wayback.js의 OSM 객체, preset은 Nominatim(OpenStreetMap, ODbL) 확인. */

const ARCHIVE_ORDER = [
  { page: 'world', key: 'singapore' },   // 투아스 항만 매립지(alias tuas)
  { page: 'korea', key: '36110' },       // 세종 행정중심복합도시
  { page: 'korea', key: '28185' }        // 송도국제도시 매립지
];

export const PRESET_SPOTS = [
  {
    id: 'palm-jumeirah', verified: false, page: 'world', key: 'dubai', place: '두바이', title: '팜 주메이라 인공 섬',
    lat: 25.1183026, lng: 55.1338322, zoom: 13.2, src: 'OSM way/874795235 · Palm Jumeirah, Dubai',
    note: '팜 주메이라는 2001~2006년에 조성된 인공 섬이에요. 무료 보관 위성 영상은 2014년 2월 이후만 담고 있어, 바다였던 변화 전 모습은 이 보관본으로 볼 수 없어요. 지금 위성에서 섬·방파제·호텔 단지의 구조를 관찰하고, 옛 지도·공개 사진과 나란히 비교해 보세요.',
    q: '바다를 메워 만든 인공 섬은 관광·주거·교통에 어떤 이익을 주었고, 해양 생태계에는 어떤 부담을 주었을까?'
  },
  {
    id: 'shenzhen', verified: false, page: 'world', key: 'shenzhen', place: '선전', title: '선전 경제특구',
    lat: 22.5445741, lng: 114.0545429, zoom: 11.2, src: 'OSM relation/3464353 · Shenzhen, Guangdong',
    note: '선전은 1980년 경제특구 지정 뒤 1990년대에 이미 크게 성장해, 2014년 2월 이후만 담긴 무료 보관 위성 영상에는 개발 이전 모습이 없어요. 지금 위성에서 항만·공장·고층 건물 지대를 관찰하고, 옛 사진과 비교해 보세요.',
    q: '작은 어촌에서 거대 도시로 바뀐 곳은 어떤 정책·교통 요인이 성장을 이끌었고, 그 대가는 무엇이었을까?'
  },
  {
    id: 'saemangeum', verified: false, page: 'korea', key: '52', place: '전북 부안·김제·군산 앞바다', title: '새만금 방조제와 간척지',
    lat: 35.7742173, lng: 126.5014442, zoom: 12.2, src: 'OSM relation/13076572 · 새만금 방조제',
    note: '새만금은 1991년 방조제 공사가 시작돼 2010년에 방조제가 완공됐어요. 무료 보관 위성 영상(2014년 2월 이후)에는 이미 방조제와 간척지가 들어서 있어, 갯벌이던 이전 모습은 이 보관본으로 볼 수 없어요. 지금 위성에서 방조제·농지·수로 구조를 관찰하고 옛 지도와 비교해 보세요.',
    q: '갯벌을 농지·산업용지로 바꾼 간척은 어떤 이익과 환경·지역 문제를 함께 낳았을까?'
  },
  {
    id: 'dongtan', verified: false, page: 'korea', key: '41590', place: '화성특례시', title: '동탄신도시',
    lat: 37.2051363, lng: 127.0947977, zoom: 13.2, src: 'OSM node/9933632614 · 동탄신도시, 화성시',
    note: '동탄신도시는 2000년대에 조성돼, 2014년 2월 이후만 담긴 무료 보관 위성 영상에는 개발 이전의 논밭 모습이 없어요. 지금 위성에서 격자형 도로·아파트 단지·공원 배치를 관찰하고, 옛 지도·항공사진과 비교해 보세요.',
    q: '계획도시는 도로·주거·공원을 어떤 원칙으로 배치했고, 신도시 개발은 인구와 교통에 어떤 변화를 가져왔을까?'
  }
];

/* wayback: window.SKYVIEW_WAYBACK (sites 배열을 가진 개체). 없으면 preset만 돌려준다 */
export function listChangeSpots (wayback) {
  const sites = wayback && Array.isArray(wayback.sites) ? wayback.sites : [];
  const archive = [];
  for (const o of ARCHIVE_ORDER) {
    const s = sites.find(x => x.page === o.page && x.key === o.key);
    if (!s) continue;
    archive.push({ id: 'archive-' + o.page + '-' + o.key, verified: true, page: s.page, key: s.key, place: s.name,
      title: s.name, lat: s.lat, lng: s.lng, zoom: s.zoom, src: s.src, note: s.note, q: s.q });
  }
  return [...archive, ...PRESET_SPOTS];
}

/* 지점 고르기 목록 DOM. onPick(spot)을 누른다. 문구는 모두 textContent로만 넣는다 */
export function renderCompareList (root, spots, onPick) {
  const groups = [
    { verified: true, title: '✅ 2014년 위성과 비교 가능 (검증된 보관 영상)', hint: '누르면 2014년 판과 현재 위성을 밀대로 비교합니다.' },
    { verified: false, title: '📍 현재 위성에서 관찰할 지점 (과거 판 없음)', hint: '무료 보관 영상은 2014년 2월 이후만 있어 변화 전 모습은 없습니다. 현재 위성·탐구 질문·비교 안내를 드립니다.' }
  ];
  root.replaceChildren();
  for (const g of groups) {
    const items = spots.filter(s => s.verified === g.verified);
    if (!items.length) continue;
    const h = document.createElement('h3'); h.textContent = g.title; root.append(h);
    const p = document.createElement('p'); p.className = 'cmpHint'; p.textContent = g.hint; root.append(p);
    const ul = document.createElement('ul'); ul.className = 'cmpList';
    for (const s of items) {
      const li = document.createElement('li');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cmpSpot'; b.dataset.spot = s.id;
      const t = document.createElement('b'); t.textContent = (s.verified ? '🛰️ ' : '📍 ') + s.title;
      const sub = document.createElement('small'); sub.textContent = s.place + (s.verified ? ' · 2014 ↔ 현재 비교' : ' · 현재 위성 관찰 안내');
      b.append(t, sub);
      b.addEventListener('click', () => onPick(s));
      li.append(b); ul.append(li);
    }
    root.append(ul);
  }
}
