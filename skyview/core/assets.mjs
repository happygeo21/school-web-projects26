/* 통합 화면이 읽는 기존 파일(저장소 루트 기준). 원본은 복사하지 않고 함께 읽는다.
   tests/skyview-core 가 이 목록이 scripts/public-files.json 에 모두 있는지 확인한다. */
export const ASSETS = {
  pairs: 'skyview-common/skyview-pairs.js',
  wayback: 'skyview-common/skyview-wayback.js',
  worldData: 'world-city-skyview/world-data.js',
  worldPhotos: 'world-city-skyview/world-photos.js',
  koreaData: 'korea-city-skyview/korea-data.js',
  koreaTransit: 'korea-city-skyview/korea-transit.js',
  koreaStats: 'korea-city-skyview/korea-stats-2026.js',
  koreaPhotos: 'korea-city-skyview/korea-photos.js',
  /* 기존 한국 지도와 같은 주소를 써서 브라우저 저장본을 함께 쓴다 */
  sgg: 'korea-city-skyview/korea-sgg.geojson?v=20261211',
  sido: 'korea-city-skyview/korea-sido.geojson?v=20261211',
  rail: 'korea-city-skyview/korea-rail-lines.geojson?v=20261211'
};
export const assetUrl = key => new URL('../../' + ASSETS[key], import.meta.url).href;
