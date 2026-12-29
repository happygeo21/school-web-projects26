/* 24시간 기온·습도 그래프(SVG). 단위가 달라 두 그래프로 나누고 시간축만 함께 쓴다 */
import { sample, degrees } from './model.mjs';
/* 미니 세계지도(Equal Earth 도법·쾨펜 분포)는 여러 도구가 함께 쓰는 공용 모듈에 있다 */
export { project, PARALLELS, worldMap } from '../../shared/equal-earth/equal-earth.mjs';
const W = 340, L = 30, R = 8, X = m => L + (W - L - R) * m / 1440;
const line = (list, Y) => { let d = ''; for (let h = 0; h <= 24; h++) d += `${h ? 'L' : 'M'}${X(h * 60).toFixed(1)} ${Y(list[h % 24]).toFixed(1)}`; return d; };

export function chart (s, ref, minute, names) {
  const all = ref ? s.temp.concat(ref.temp) : s.temp;
  const lo = Math.floor((Math.min(...all) - 1) / 5) * 5, hi = Math.ceil((Math.max(...all) + 1) / 5) * 5;
  const T = v => 18 + (112 - 18) * (hi - v) / (hi - lo), H = v => 152 + (212 - 152) * (100 - v) / 100;
  const step = hi - lo > 30 ? 20 : hi - lo > 12 ? 10 : 5, ticks = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
  const max = Math.max(...s.temp), min = Math.min(...s.temp), xm = s.temp.indexOf(max), xn = s.temp.indexOf(min);
  const t = sample(s.temp, minute), u = sample(s.hum, minute), x = X(minute);
  const grid = (y, label) => `<path class="grid" d="M${L} ${y.toFixed(1)}H${W - R}"/><text x="${L - 5}" y="${(y + 3.6).toFixed(1)}" text-anchor="end">${label}</text>`;
  const side = h => (h < 3 ? 'start' : h > 21 ? 'end' : 'middle');
  return `<svg viewBox="0 0 ${W} 234" role="img" aria-label="${names[0]} 24시간 기온은 최저 ${degrees(min)}도, 최고 ${degrees(max)}도, 습도는 ${Math.min(...s.hum)}~${Math.max(...s.hum)}%">
<text class="cap" x="${L}" y="9">기온 °C</text>${ticks.map(v => grid(T(v), degrees(v))).join('')}
<text class="cap" x="${L}" y="142">상대습도 %</text>${[0, 50, 100].map(v => grid(H(v), v)).join('')}
<path class="wash" d="${line(s.hum, H)}L${X(1440)} ${H(0)}L${L} ${H(0)}Z"/>
${ref ? `<path class="ref" d="${line(ref.temp, T)}"/><path class="ref" d="${line(ref.hum, H)}"/>` : ''}
<path class="temp" d="${line(s.temp, T)}"/><path class="hum" d="${line(s.hum, H)}"/>
<path class="cursor" d="M${x.toFixed(1)} 14V212"/><circle class="dot temp-dot" cx="${x.toFixed(1)}" cy="${T(t).toFixed(1)}" r="5"/><circle class="dot hum-dot" cx="${x.toFixed(1)}" cy="${H(u).toFixed(1)}" r="5"/>
<g class="ends"><circle cx="${X(xm * 60)}" cy="${T(max)}" r="3.2"/><text x="${X(xm * 60)}" y="${T(max) - 8}" text-anchor="${side(xm)}">최고 ${degrees(max)}</text>
<circle cx="${X(xn * 60)}" cy="${T(min)}" r="3.2"/><text x="${X(xn * 60)}" y="${T(min) + 16}" text-anchor="${side(xn)}">최저 ${degrees(min)}</text></g>
${[0, 6, 12, 18, 24].map(h => `<text x="${X(h * 60)}" y="227" text-anchor="${h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}">${h}시</text>`).join('')}</svg>`;
}
/* 그래프를 눌러 시각을 고를 때 쓴다 */
export const minuteAt = (svg, clientX) => { const b = svg.getBoundingClientRect(), x = (clientX - b.left) / b.width * W; return Math.round(Math.min(1439, Math.max(0, (x - L) / (W - L - R) * 1440)) / 10) * 10 % 1440; };
