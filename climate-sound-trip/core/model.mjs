/* 화면과 무관한 계산: 시각별 값, 해의 고도, 시차, 화순 비교, 동물 소리 고르기, 퀴즈 */
import { REGIONS, ORDER, BASE, GROUPS, ZONES, ANIMALS, WHEN } from '../data/regions.mjs';

const rad = Math.PI / 180;
export const DAY = 1440;
export const wrap = m => ((m % DAY) + DAY) % DAY;
export const clock = m => { const t = Math.floor(wrap(m)); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };

/* 24개 값 사이는 직선으로 잇는다. 정각의 값은 데이터와 똑같다 */
export function sample (list, minute) {
  const h = wrap(minute) / 60, i = Math.floor(h), f = h - i;
  return list[i % 24] * (1 - f) + list[(i + 1) % 24] * f;
}

/* [시각, 세기] 목록. 마지막 값은 자정을 넘어 첫 값으로 이어진다 */
export function level (keys, minute) {
  if (!keys || !keys.length) return 0;
  const h = wrap(minute) / 60;
  let a = keys.length - 1;
  for (let i = 0; i < keys.length; i++) if (keys[i][0] <= h) a = i;
  if (h < keys[0][0]) a = keys.length - 1;
  const b = (a + 1) % keys.length;
  const from = keys[a][0], span = ((keys[b][0] - from + 24) % 24) || 24, gone = (h - from + 24) % 24;
  let f = Math.min(1, gone / span); f = f * f * (3 - 2 * f);
  return keys[a][1] * (1 - f) + keys[b][1] * f;
}

export const seasonIds = id => Object.keys(REGIONS[id].seasons);
/* 처음 보여 줄 계절 */
export const firstSeason = id => REGIONS[id].first || seasonIds(id)[0];
export const seasonOf = (id, season) => REGIONS[id].seasons[season] || REGIONS[id].seasons[firstSeason(id)];

/* 화면에 쓰는 값은 모두 반올림한 정수다. 차이도 반올림한 값끼리 빼서 눈으로 검산할 수 있다 */
export function now (id, season, minute) {
  const s = seasonOf(id, season);
  return { temp: Math.round(sample(s.temp, minute)), hum: Math.round(sample(s.hum, minute)) };
}
export const daily = s => { const max = Math.max(...s.temp), min = Math.min(...s.temp); return { max, min, range: max - min, maxAt: s.temp.indexOf(max), minAt: s.temp.indexOf(min) }; };
export function story (s, minute) {
  const h = wrap(minute) / 60; let out = s.story[s.story.length - 1][1];
  for (const [from, text] of s.story) if (from <= h) out = text;
  return out;
}
export const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
export const degrees = n => (n < 0 ? '−' : '') + Math.abs(n);
export const compare = (a, b) => ({ temp: a.temp - b.temp, hum: a.hum - b.hum });

/* 해의 고도: 날짜·위도·경도·표준시로 계산한다(균시차 포함, 대기 굴절 제외) */
export function solar (region, season, minute) {
  const days = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const n = days[season.month - 1] + season.day;
  const b = 2 * Math.PI * (n - 81) / 364;
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const dec = 23.44 * Math.sin(2 * Math.PI * (284 + n) / 365) * rad;
  const noon = 720 - (4 * (region.lng - 15 * region.utc) + eot) + (season.dst ? 60 : 0);
  const H = (wrap(minute) - noon) / 4 * rad, lat = region.lat * rad;
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H)) / rad;
  const c = (Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec));
  const half = c <= -1 ? DAY / 2 : c >= 1 ? 0 : Math.acos(c) / rad * 4;
  /* 보름달로 가정한다: 해의 반대쪽에 있다 */
  const moon = Math.asin(-Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H + Math.PI)) / rad;
  return { alt, moon, noon: wrap(noon), rise: wrap(noon - half), set: wrap(noon + half), dayLength: half * 2, polar: half === 0 ? 'night' : half === DAY / 2 ? 'day' : '' };
}

/* 표준시와 서머타임, 화순과의 시차(시간) */
export function zone (id, season) {
  const r = REGIONS[id], utc = r.utc + (seasonOf(id, season).dst ? 1 : 0), late = REGIONS[BASE].utc - utc, sign = n => (n < 0 ? '−' : '+') + Math.abs(n);
  return { utc, late, dst: !!seasonOf(id, season).dst, label: 'UTC' + (utc ? sign(utc) : '±0'), gap: late ? `화순보다 ${Math.abs(late)}시간 ${late > 0 ? '늦음' : '빠름'}` : '화순과 같음' };
}
const angle = (v, plus, minus) => `${v < 0 ? minus : plus} ${Math.abs(v).toFixed(1)}°`;
export const position = r => `${angle(r.lat, '북위', '남위')}, ${angle(r.lng, '동경', '서경')}`;

export const WEATHER = ['cloud', 'rain', 'snow', 'sand', 'fog', 'heat', 'wind', 'thunder', 'sea', 'bugs', 'aurora'];
export const weather = (s, minute) => Object.fromEntries(WEATHER.map(k => [k, level(s[k], minute)]));

/* ---- 동물: 지역·계절·시각과 날씨에 맞는 것만 남긴다 ---- */
/* 지금이 어떤 때인지. 아침과 새벽·해 질 녘은 해 뜨고 지는 시각에서 센다(분) */
export function moments (sun, minute) {
  const since = t => ((minute - t + DAY / 2) % DAY + DAY) % DAY - DAY / 2, up = !sun.polar, near = (t, a, b) => up && since(t) >= a && since(t) <= b;
  return { morning: near(sun.rise, -40, 210), twilight: near(sun.rise, -60, 60) || near(sun.set, -90, 30), day: sun.alt > -1, night: sun.alt < -4, any: true };
}
const card = (key, weight, when) => ({ key, weight, when, ...ANIMALS[key], silent: !ANIMALS[key].call });
/* 이 계절에 만날 수 있는 동물 전부(시각과 날씨는 따지지 않는다) */
export const wildlife = (id, season) => seasonOf(id, season).wild.map(([key, when, weight]) => card(key, weight, when));
export function animalsAt (id, season, minute) {
  const s = seasonOf(id, season), wx = weather(s, minute), time = moments(solar(REGIONS[id], s, minute), wrap(minute));
  /* 비바람이 거세면 새와 벌레는 숨는다 */
  const rough = wx.rain > .4 || wx.snow > .55 || wx.wind > .9;
  return wildlife(id, season).filter(a => time[a.when] && (!rough || a.tough));
}
export function pickAnimal (list, random = Math.random) {
  let n = random() * list.reduce((sum, a) => sum + a.weight, 0);
  for (const a of list) if ((n -= a.weight) < 0) return a;
  return list[list.length - 1] || null;
}
/* 다음 소리까지 쉬는 시간(밀리초) */
export const OFTEN = { calm: ['조용함', 13000, 21000], normal: ['보통', 5000, 9000] };
export const pause = (often, random = Math.random) => OFTEN[often][1] + (OFTEN[often][2] - OFTEN[often][1]) * random();

/* ---- 미니 퀴즈 3문항: 정답은 예시 데이터에서 계산한다 ---- */
function pick (rows, count) { return rows.slice(0, count); }
export function shuffle (list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function makeQuiz (minute, seasons, random = Math.random) {
  const label = id => { const s = seasonOf(id, seasons[id]); return REGIONS[id].name + (seasonIds(id).length > 1 ? `(${s.label.replace(/\(.*\)/, '')})` : ''); };
  const at = ORDER.map(id => ({ id, name: label(id), v: now(id, seasons[id], minute).temp })).sort((a, b) => b.v - a.v);
  /* 1위와 기온이 같은 곳은 보기에서 뺀다 */
  const hot = pick([at[0], ...at.slice(1).filter(x => x.v < at[0].v)], 4);
  const range = ORDER.map(id => ({ id, name: label(id), v: daily(seasonOf(id, seasons[id])).range })).sort((a, b) => b.v - a.v);
  const wide = pick([range[0], ...range.slice(1).filter(x => x.v < range[0].v)], 4);
  const m = REGIONS.manaus, mr = daily(m.seasons.all).range;
  return [
    {
      q: `보기 중 지금 이 시각(현지 ${clock(minute)}), 기온이 가장 높은 곳은?`,
      options: shuffle(hot.map(x => ({ text: x.name, ok: x.id === hot[0].id })), random),
      why: hot.map(x => `${x.name} ${degrees(x.v)}°C`).join(', ') + ` 순입니다. 같은 시각이라도 위도, 구름, 계절에 따라 기온이 다릅니다.`
    },
    {
      q: '하루 동안 일교차가 가장 큰 곳은?',
      options: shuffle(wide.map(x => ({ text: x.name, ok: x.id === wide[0].id })), random),
      why: `${wide[0].name}의 일교차는 ${wide[0].v}°C입니다. ` + (wide[0].id === 'sahara' ? '구름과 수증기가 적어 낮에는 빨리 달궈지고 밤에는 열이 빨리 빠져나갑니다.' : '맑고 건조할수록 일교차가 커집니다.')
    },
    {
      q: '열대 우림인 마나우스에서 더 큰 것은?',
      options: shuffle([
        { text: '하루 안의 기온 차(일교차)', ok: mr > m.annual },
        { text: '일 년 동안의 기온 차(연교차)', ok: mr < m.annual },
        { text: '둘 다 20°C 이상으로 비슷하다', ok: false }
      ], random),
      why: `마나우스는 일교차가 ${mr}°C, 연교차가 약 ${m.annual}°C입니다. 적도 가까이는 일 년 내내 햇볕을 고르게 받아 계절 차이가 작습니다.`
    }
  ];
}
export { REGIONS, ORDER, BASE, GROUPS, ZONES, ANIMALS, WHEN };
