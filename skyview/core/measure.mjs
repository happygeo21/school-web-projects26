/* 거리·면적 계산 — 좌표는 [경도, 위도] 순서(GeoJSON과 같음).
   거리는 구면(하버사인) 공식, 면적은 비교적 좁은 범위(수십~수백 km)에서 오차가 작은
   국소 평면 근사(원점 경도·평균 위도 기준)로 계산한다. 수업용 어림값이다. */

export const EARTH_R = 6371008.8;   // 지구 평균 반지름(m)
const rad = d => d * Math.PI / 180;

export function haversine (a, b) {
  const dLat = rad(b[1] - a[1]), dLng = rad(b[0] - a[0]);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_R * Math.asin(Math.min(1, Math.sqrt(s)));
}

export function pathLength (points) {
  let sum = 0;
  for (let i = 1; i < points.length; i++) sum += haversine(points[i - 1], points[i]);
  return sum;
}

export function polygonPerimeter (points) {
  if (points.length < 2) return 0;
  return pathLength(points) + (points.length > 2 ? haversine(points[points.length - 1], points[0]) : 0);
}

/* 국소 평면(등장방형 근사)으로 옮겨 신발끈 공식으로 넓이를 구한다 */
export function polygonArea (points) {
  if (points.length < 3) return 0;
  const lat0 = points.reduce((s, p) => s + p[1], 0) / points.length;
  const lng0 = points[0][0], k = Math.cos(rad(lat0));
  const xy = points.map(([lng, lat]) => [rad(lng - lng0) * EARTH_R * k, rad(lat - lat0) * EARTH_R]);
  let sum = 0;
  for (let i = 0; i < xy.length; i++) {
    const [x1, y1] = xy[i], [x2, y2] = xy[(i + 1) % xy.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

export function formatDistance (m) {
  if (!Number.isFinite(m)) return '0 m';
  if (m < 1000) return Math.round(m).toLocaleString() + ' m';
  const km = m / 1000;
  return (km < 10 ? km.toFixed(2) : km.toFixed(1)) + ' km';
}

export function formatArea (m2) {
  if (!Number.isFinite(m2) || m2 <= 0) return '0 m²';
  if (m2 < 10000) return Math.round(m2).toLocaleString() + ' m²';
  const km2 = m2 / 1e6;
  return (km2 < 10 ? km2.toFixed(2) : km2.toFixed(1)) + ' km²';
}

/* mode: 'line' | 'polygon' | null, points: [[lng,lat], …] */
export function measureResult (mode, points) {
  const n = points.length;
  if (!mode || n === 0) return { mode, count: 0, length: 0, perimeter: 0, area: 0, text: '' };
  if (mode === 'polygon') {
    const area = polygonArea(points), perimeter = polygonPerimeter(points);
    const text = n < 3 ? `점 ${n}개 · 세 곳 이상 눌러야 면적이 나와요` : `면적 ${formatArea(area)} · 둘레 ${formatDistance(perimeter)} · ${n}개 지점`;
    return { mode, count: n, length: perimeter, perimeter, area, text };
  }
  const length = pathLength(points);
  const text = n < 2 ? `점 ${n}개 · 두 곳 이상 누르면 거리가 나와요` : `거리 ${formatDistance(length)} · ${n}개 지점`;
  return { mode, count: n, length, perimeter: 0, area: 0, text };
}
