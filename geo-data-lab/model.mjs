export const climates = {
  서울형: [
    [-4, -1, 5, 12, 18, 23, 26, 27, 21, 14, 6, -2],
    [20, 25, 45, 70, 105, 145, 390, 340, 155, 55, 45, 25],
  ],
  제주형: [
    [6, 7, 10, 14, 18, 22, 26, 27, 23, 18, 13, 8],
    [60, 75, 90, 100, 110, 180, 240, 260, 190, 90, 80, 65],
  ],
  화순형: [
    [-1, 1, 6, 13, 18, 22, 26, 26, 21, 14, 7, 1],
    [35, 45, 65, 90, 110, 185, 300, 280, 150, 65, 50, 35],
  ],
  Af: [
    [26, 26, 27, 27, 27, 27, 26, 26, 26, 26, 26, 26],
    [230, 150, 190, 180, 160, 135, 140, 165, 170, 190, 235, 260],
  ],
  Aw: [
    [23, 25, 28, 30, 30, 28, 27, 27, 27, 26, 24, 23],
    [5, 8, 25, 70, 130, 185, 240, 255, 180, 90, 25, 5],
  ],
  BWh: [
    [15, 17, 21, 26, 31, 35, 37, 36, 33, 28, 21, 16],
    [4, 3, 5, 2, 1, 0, 0, 0, 0, 1, 2, 4],
  ],
  BWk: [
    [-12, -8, 0, 9, 17, 22, 25, 23, 16, 7, -2, -10],
    [2, 3, 4, 5, 8, 12, 22, 15, 6, 4, 3, 2],
  ],
  Cfa: [
    [5, 7, 11, 16, 21, 24, 28, 28, 24, 18, 12, 7],
    [65, 70, 95, 115, 125, 190, 210, 160, 160, 100, 85, 65],
  ],
  Cfb: [
    [5, 5, 7, 10, 14, 17, 19, 18, 15, 11, 8, 6],
    [65, 50, 55, 55, 60, 60, 55, 70, 65, 75, 75, 70],
  ],
  Cs: [
    [10, 11, 13, 16, 20, 24, 27, 27, 24, 19, 14, 11],
    [110, 95, 75, 45, 20, 8, 3, 6, 25, 75, 100, 120],
  ],
  Dw: [
    [-18, -13, -4, 6, 14, 19, 23, 21, 15, 6, -5, -15],
    [4, 5, 12, 25, 55, 95, 175, 155, 70, 30, 10, 5],
  ],
  ET: [
    [-25, -24, -20, -13, -4, 3, 7, 6, 1, -7, -16, -22],
    [15, 12, 10, 12, 15, 20, 35, 40, 35, 25, 20, 15],
  ],
};
export const sum = (a) => a.reduce((s, v) => s + v, 0);
export const flip = (rows) => rows.map((a) => a.slice(6).concat(a.slice(0, 6)));
// Köppen–Geiger classroom variant: -3 °C C/D boundary, summer subtype for Cf.
export function climate([t, p], south = false) {
  const low = Math.min(...t),
    high = Math.max(...t),
    mean = sum(t) / 12,
    total = sum(p);
  const summer = p.filter((_, i) => (i >= 3 && i <= 8) !== south),
    winter = p.filter((_, i) => (i >= 3 && i <= 8) === south);
  const [s, w] = [summer, winter].map(sum);
  const threshold =
    20 * mean + (s * 10 >= 7 * total ? 280 : w * 10 >= 7 * total ? 0 : 140);
  const dry = Math.min(...p),
    sd = Math.min(...summer),
    wd = Math.min(...winter),
    sw = Math.max(...summer),
    ww = Math.max(...winter);
  let code =
    high < 10
      ? high < 0
        ? "EF"
        : "ET"
      : total < threshold
        ? (total < threshold / 2 ? "BW" : "BS") + (mean >= 18 ? "h" : "k")
        : low >= 18
          ? dry >= 60
            ? "Af"
            : dry >= 100 - total / 25
              ? "Am"
              : sd < wd
                ? "As"
                : "Aw"
          : (low >= -3 ? "C" : "D") +
            (sd < 40 && sd * 3 < ww ? "s" : wd * 10 < sw ? "w" : "f");
  if (code === "Cf")
    code += high >= 22 ? "a" : t.filter((v) => v >= 10).length >= 4 ? "b" : "c";
  return { low, high, mean, total, threshold, code, s, w, sd, wd, sw, ww, dry };
}
/* 판독 기호를 공용 Equal Earth 쾨펜 개략 분포(12갈래)에 이어 준다. 모델에는 없는 갈래(예: H)는 null */
const ZONE_GROUPS = {
  Af: "Af", Am: "Af", Aw: "Aw", As: "Aw",
  BWh: "BWh", BWk: "BWh", BSh: "BS", BSk: "BS",
  Cs: "Cs", Csa: "Cs", Csb: "Cs", Csc: "Cs",
  Cwa: "Cwa", Cwb: "Cwa", Cwc: "Cwa", Cw: "Cwa",
  Cfa: "Cfa", Cfb: "Cfb", Cfc: "Cfb", Cf: "Cfa",
  Dfb: "Dfb", Df: "Dfb", Dfc: "Dfb", Dw: "Dfb", Ds: "Dfb", Dwa: "Dfb", Dwb: "Dfb", Dwc: "Dfb",
  ET: "ET", EF: "EF", H: "H",
};
export const koppenZone = (code) => ZONE_GROUPS[code] || null;
export const shapes = [
  ["피라미드형", 39, 57, "최근 출생 규모가 커서 아래쪽이 넓어요."],
  ["종형", 19, 74, "청장년층과 유소년층의 폭이 비슷해요."],
  ["항아리형", 7, 84, "출생이 줄면서 중년층보다 밑부분이 좁아요."],
  ["별형", 14, 79, "일자리를 찾아 청장년층이 전입한 모형이에요."],
  ["표주박형", 10, 80, "청장년층이 빠져나가 허리가 잘록해요."],
];
export const series = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export function indices(y, a, o) {
  const pct = (x) => (100 * x) / (y + a + o);
  return [
    pct(y),
    pct(a),
    pct(o),
    (100 * y) / a,
    (100 * o) / a,
    (100 * (y + o)) / a,
    (100 * o) / y,
  ];
}
export function pyramid(k, birth, life) {
  // Illustrative cohort weights, not a forecast. Final group aggregates ages 85+.
  const bars = series(18, (i) =>
    [0, 1].map((sex) => {
      const age = 5 * i + 2.5;
      const migration =
        k === 3
          ? 1 + 1.4 * Math.exp(-(((age - 30) / 10) ** 2))
          : k === 4
            ? 1 - 0.76 * Math.exp(-(((age - 35) / 18) ** 2))
            : 1;
      const base = k === 2 ? 1 + 0.65 * Math.exp(-(((age - 50) / 15) ** 2)) : 1;
      return (
        ((base * migration * (birth / 19) ** (1 - age / 42)) /
          (1 + Math.exp((age - life + 3 - 6 * sex) / 7))) *
        (sex ? 0.98 : 1.02) *
        (i === 17 ? 1.55 : 1)
      );
    }),
  );
  const weights = bars.map(sum),
    total = sum(weights);
  return {
    bars: bars.map((pair) => pair.map((x) => (100 * x) / total)),
    stats: indices(
      sum(weights.slice(0, 3)),
      sum(weights.slice(3, 13)),
      sum(weights.slice(13)),
    ),
  };
}
export const stages = [
  "다산다사 · 전통 농업",
  "다산감사 · 위생 개선",
  "감산소사 · 도시화와 교육 확대",
  "소산소사 · 가족 규모 축소",
  "초저출생 · 고령화",
];
export const rates = [
  [38, 36],
  [40, 39],
  [39, 12],
  [13, 9],
  [10, 10],
  [6, 14],
];
// One model year per sample. Closed population with zero net migration.
export function transition() {
  let population = 100;
  return series(101, (i) => {
    const k = Math.min(4, Math.floor(i / 20)),
      f = i / 20 - k;
    const [b, d] = rates[k].map((v, j) => v + (rates[k + 1][j] - v) * f);
    const point = { b, d, g: b - d, population, k };
    population *= 1 + point.g / 1000;
    return point;
  });
}
export const terrains = [
  "봉우리",
  "쌍봉과 안부",
  "하천과 계곡",
  "능선",
  "단층애",
];
export const interval = 50;
// Coordinates and elevations in metres, 2000 × 800 m.
export function elevation(k, x, y) {
  const u = x - 1000,
    v = y - 400;
  const hill = (a, b) => Math.exp(-(a * a + b * b));
  return (
    50 +
    [
      450 * hill(u / 510, v / 320),
      390 * hill((u + 430) / 360, v / 320) +
        320 * hill((u - 410) / 360, v / 300),
      0.18 * (800 - y) + 0.37 * Math.abs(u - 100 * Math.sin(y / 160)),
      370 * hill(u / 810, (v - 120 * Math.sin(u / 320)) / 140),
      300 / (1 + Math.exp((u + 0.35 * v) / 35)) + 0.05 * (2000 - x) + 0.04 * y,
    ][k]
  );
}
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function section(k, a, b) {
  const length = distance(a, b);
  let previous;
  const points = series(201, (i) => {
    const [x, y] = a.map((v, j) => v + ((b[j] - v) * i) / 200);
    const h = elevation(k, x, y),
      slope = i && length ? ((h - previous) * 20000) / length : 0;
    previous = h;
    return { x, y, h, slope };
  });
  return {
    length,
    points,
    max: Math.max(...points.map((p) => Math.abs(p.slope))),
  };
}
