/* 하늘색 계산과 Canvas 그림: 해·달·별·구름·오로라·비·눈·모래·안개·아지랑이 */
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const css = (c, a = 1) => `rgba(${c.map(v => Math.round(v)).join(',')},${a})`;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* 해의 고도(°)별 하늘색: [고도, 천정, 중간, 지평선] */
const STOPS = [
  [-18, '#040816', '#0a1330', '#141f45'],
  [-12, '#081029', '#121e4a', '#26356d'],
  [-7, '#101d4a', '#2b3777', '#7d5c8f'],
  [-3, '#1d3a78', '#5d5a9c', '#e58a6c'],
  [0, '#2f62a5', '#a58ab0', '#ffb36b'],
  [6, '#3f86c8', '#9cc0dc', '#ffdba0'],
  [16, '#2f86d2', '#7dbbe8', '#d9ecf5'],
  [40, '#1f78cd', '#66b0ea', '#c7e5f7'],
  [90, '#1a6fc6', '#5ba9e8', '#bfe1f7']
].map(([a, ...c]) => [a, ...c.map(hex)]);

/* 지역 공기의 색: [색, 지평선에 섞는 정도] */
const AIR = {
  manaus: ['#dfeee6', .35], serengeti: ['#f6dfb0', .3], sahara: ['#f2cf98', .6],
  santorini: ['#cfeaf8', .15], svalbard: ['#e4eef6', .45], hwasun: ['#dbe9ec', .3],
  london: ['#dfe4e6', .5], ulaanbaatar: ['#f0e2bd', .25], sapporo: ['#e0e9f0', .3], sejong: ['#e3ecf3', .5], sydney: ['#d3ecf7', .15], quito: ['#e3ecee', .25]
};

export function skyColors (id, alt, w) {
  let i = 0;
  while (i < STOPS.length - 2 && STOPS[i + 1][0] < alt) i++;
  const a = STOPS[i], b = STOPS[i + 1], t = clamp((alt - a[0]) / (b[0] - a[0]));
  let [top, mid, low] = [1, 2, 3].map(k => mix(a[k], b[k], t));
  const light = ramp(alt, -8, 14);
  const [air, much] = AIR[id];
  low = mix(low, hex(air), much * light); mid = mix(mid, hex(air), much * .25 * light);
  /* 구름이 끼면 채도가 빠지고, 비가 오면 어두워진다 */
  const gray = mix(hex('#11182c'), hex('#aab7c4'), light), k = clamp(w.cloud) * .72;
  [top, mid, low] = [mix(top, gray, k * .85), mix(mid, gray, k), mix(low, gray, k * .8)];
  const dark = clamp(w.rain * .42 + w.thunder * .16) * light;
  [top, mid, low] = [top, mid, low].map(c => mix(c, hex('#36424f'), dark));
  if (w.sand) { const s = hex('#d9a864'); [top, mid, low] = [mix(top, s, w.sand * .35 * light), mix(mid, s, w.sand * .55 * light), mix(low, s, w.sand * .6 * light)]; }
  if (w.fog) { const f = mix(hex('#2a3448'), hex('#d5dee2'), light); mid = mix(mid, f, w.fog * .4); low = mix(low, f, w.fog * .6); }
  return { top, mid, low, light };
}
export const gradient = (c, dir = '180deg') => `linear-gradient(${dir}, ${css(c.top)}, ${css(c.mid)} 58%, ${css(c.low)})`;

const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
export const luminance = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
/* 화면 높이 비율 y(0~1)에서의 하늘색. y=1이 지평선 */
export const colorAt = (c, y) => (y < .58 ? mix(c.top, c.mid, y / .58) : mix(c.mid, c.low, clamp((y - .58) / .42)));

/* ---- 그리기 ---- */
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const STARS = Array.from({ length: 170 }, () => [rnd(), rnd() ** 1.25, .5 + rnd() * 1.3, rnd() * 6.28]);
const CLOUDS = Array.from({ length: 11 }, (_, i) => ({ x: rnd(), y: .1 + rnd() * .62, s: .6 + rnd() * .9, need: i / 11, puffs: Array.from({ length: 7 }, (_, j) => [(j - 3) * .27 + rnd() * .12, -rnd() * .22 * (1 - Math.abs(j - 3) / 4), .2 + rnd() * .17 * (1 - Math.abs(j - 3) / 5)]) }));
const BITS = Array.from({ length: 420 }, () => [rnd(), rnd(), .5 + rnd() * .5, rnd() * 6.28]);

function fit (canvas) {
  const d = Math.min(1.5, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
  const W = Math.round(w * d), H = Math.round(h * d);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const g = canvas.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, w, h];
}

/* geo: { horizon, ceiling, left, right } — 해와 달이 글자 뒤로 지나가지 않도록 화면이 정해 준다.
   geo.north: 남반구 중·고위도에서는 해가 북쪽 하늘을 지나므로 북쪽을 바라본 화면이다. 해가 오른쪽(동)에서 떠 왼쪽(서)으로 진다 */
export function drawBack (canvas, f) {
  const [g, w, h] = fit(canvas), { sky, wx, sun, time, geo, still } = f, hz = geo.horizon;
  const bg = g.createLinearGradient(0, 0, 0, hz);
  bg.addColorStop(0, css(sky.top)); bg.addColorStop(.58, css(sky.mid)); bg.addColorStop(1, css(sky.low));
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const clear = 1 - clamp(wx.cloud * 1.05), night = 1 - ramp(sun.alt, -13, -3);
  if (night > .02) {
    g.fillStyle = '#fff';
    for (const [x, y, r, p] of STARS) {
      g.globalAlpha = night * clear * (.55 + (still ? .2 : .3 * Math.sin(time * .9 + p)));
      g.beginPath(); g.arc(x * w, y * hz * .93, r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  if (wx.aurora > .02) aurora(g, w, hz, wx.aurora * night, still ? 4 : time);
  const spot = (alt, turn) => {
    const span = geo.right - geo.left;
    return [geo.left + span * (geo.north ? 1 - turn : turn), hz - (hz - geo.ceiling) * Math.sin(Math.max(-12, alt) * Math.PI / 180) * 1.0];
  };
  /* 뜨는 시각과 지는 시각 사이를 가로지른다. 백야·극야에는 24시간 동안 한 바퀴 돈다 */
  const turn = (m, noon, len) => { const d = ((m - noon + 720 + 1440) % 1440) - 720; return .5 + d / Math.max(len, 1); };
  if (sun.alt > -5) {
    const [x, y] = spot(sun.alt, turn(f.minute, sun.noon, sun.polar === 'day' ? 1440 : sun.dayLength + 40)), R = Math.max(17, Math.min(w, h) * .034);
    const veil = 1 - clamp(wx.cloud * .85 + wx.rain * .3), warm = mix(hex('#ffb057'), hex('#fff8e2'), ramp(sun.alt, 2, 24));
    const halo = g.createRadialGradient(x, y, R * .6, x, y, R * (7 + 5 * (1 - ramp(sun.alt, 0, 25))));
    halo.addColorStop(0, css(warm, .6 * veil)); halo.addColorStop(.25, css(warm, .22 * veil)); halo.addColorStop(1, css(warm, 0));
    g.fillStyle = halo; g.fillRect(0, 0, w, hz + 60);
    g.globalAlpha = .12 + .88 * veil; g.fillStyle = css(warm); g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  if (sun.moon > -4 && night > .12) {
    const len = sun.polar === 'night' ? 1440 : 1440 - sun.dayLength + 40;
    const [x, y] = spot(Math.min(62, sun.moon), turn(f.minute, sun.noon + 720, len)), R = Math.max(12, Math.min(w, h) * .024);
    g.globalAlpha = clamp((night - .1) * 1.2) * (.2 + .8 * clear);
    const halo = g.createRadialGradient(x, y, R, x, y, R * 6);
    halo.addColorStop(0, 'rgba(214,226,255,.28)'); halo.addColorStop(1, 'rgba(214,226,255,0)');
    g.fillStyle = halo; g.fillRect(x - R * 6, y - R * 6, R * 12, R * 12);
    g.fillStyle = '#f3f0e2'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    g.fillStyle = 'rgba(150,156,170,.35)';
    for (const [dx, dy, r] of [[-.3, -.2, .24], [.28, .1, .3], [-.12, .42, .16]]) { g.beginPath(); g.arc(x + dx * R, y + dy * R, r * R, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  clouds(g, w, hz, sky, wx, still ? 0 : time);
}

/* 구름의 위쪽 색과 아래쪽 색. 글자 뒤 밝기를 가늠할 때도 쓴다 */
export function cloudColors (sky, wx) {
  const base = mix(mix(sky.mid, [255, 255, 255], .25 + .5 * sky.light), [92, 104, 118], clamp(wx.rain * .75 + wx.thunder * .2) * (.4 + .6 * sky.light));
  return [base, mix(base, sky.top, .34)];
}
function clouds (g, w, hz, sky, wx, time) {
  const [base, under] = cloudColors(sky, wx), u = Math.min(230, Math.max(110, w * .15));
  for (const c of CLOUDS) {
    const a = clamp((wx.cloud - c.need) * 4); if (a <= 0) continue;
    const s = c.s * u * (1 + wx.cloud * .45), x = ((c.x * (w + 3 * s) + time * (3 + 9 * wx.wind) * c.s) % (w + 3 * s)) - 1.5 * s, y = c.y * hz * .72;
    const paint = g.createLinearGradient(0, y - s * .45, 0, y + s * .26);
    paint.addColorStop(0, css(base)); paint.addColorStop(1, css(under));
    g.globalAlpha = a * .8; g.fillStyle = paint; g.beginPath();
    for (const [dx, dy, r] of c.puffs) { g.moveTo(x + dx * s + r * s, y + dy * s); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); }
    g.fill('nonzero');
  }
  g.globalAlpha = 1;
}

function aurora (g, w, hz, amount, t) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let b = 0; b < 2; b++) {
    const step = Math.max(7, w / 110);
    for (let x = -step; x < w + step; x += step) {
      const n = x / w * 6 + b * 2.1;
      const y = hz * (.52 - b * .13) + Math.sin(n + t * .12) * hz * .08 + Math.sin(n * 2.3 - t * .09) * hz * .035;
      const tall = hz * (.28 + .1 * Math.sin(n * 1.7 + t * .15)), a = amount * (.2 + .13 * Math.sin(n * 3.1 + t * .3)) * (b ? .65 : 1);
      const c = g.createLinearGradient(0, y - tall, 0, y);
      c.addColorStop(0, 'rgba(120,90,220,0)'); c.addColorStop(.45, `rgba(60,200,160,${a * .5})`); c.addColorStop(.9, `rgba(90,255,170,${a})`); c.addColorStop(1, 'rgba(90,255,170,0)');
      g.fillStyle = c; g.fillRect(x, y - tall, step + .6, tall);
    }
  }
  g.restore();
}

/* 지형 앞쪽 캔버스 */
export function drawFront (canvas, f) {
  const [g, w, h] = fit(canvas), { wx, time, sky, still, geo } = f;
  g.clearRect(0, 0, w, h);
  const t = still ? 1.7 : time, many = Math.min(1, w * h / 700000 + .35);
  if (geo.sea) glints(g, w, h, geo, sky, wx, t);
  if (wx.heat > .02) {
    g.lineWidth = 2; g.strokeStyle = `rgba(255,246,222,${.26 * wx.heat})`;
    for (let i = 0; i < 9; i++) {
      const y = geo.horizon + 26 - i * 9 - (t * 7 % 9); g.beginPath();
      for (let x = 0; x <= w; x += 14) g.lineTo(x, y + Math.sin(x * .035 + t * 2 + i * 1.3) * 2.6);
      g.stroke();
    }
  }
  if (wx.fog > .02) {
    for (let i = 0; i < 4; i++) {
      const y = geo.horizon - 34 + i * 38, tall = 74, sway = Math.sin(t * .12 + i * 2) * 60, c = g.createLinearGradient(0, y - tall, 0, y + tall);
      const fog = mix([58, 70, 94], [240, 245, 246], sky.light);
      c.addColorStop(0, css(fog, 0)); c.addColorStop(.5, css(fog, .42 * wx.fog)); c.addColorStop(1, css(fog, 0));
      g.fillStyle = c; g.save(); g.translate(sway, 0); g.fillRect(-120, y - tall, w + 240, tall * 2); g.restore();
    }
  }
  if (wx.sand > .02) {
    g.fillStyle = `rgba(222,176,108,${.17 * wx.sand})`; g.fillRect(0, 0, w, h);
    g.strokeStyle = `rgba(255,224,166,${.55 * wx.sand})`; g.lineWidth = 1.3; g.beginPath();
    for (const [x, y, s, p] of BITS.slice(0, 300 * many * wx.sand)) {
      const X = (x * w + t * 420 * s) % (w + 80) - 40, Y = geo.horizon * .55 + y * (h - geo.horizon * .55) + Math.sin(t * 2 + p) * 7;
      g.moveTo(X, Y); g.lineTo(X - 20 * s, Y + 2);
    }
    g.stroke();
  }
  if (wx.rain > .02) {
    g.strokeStyle = css(mix([150, 172, 205], [236, 243, 250], sky.light), .3 + .25 * wx.rain); g.lineWidth = 1.2; g.beginPath();
    const slant = 5 + wx.wind * 15;
    for (const [x, y, s] of BITS.slice(0, BITS.length * many * wx.rain)) {
      const Y = (y * h + t * 950 * s) % (h + 40) - 20, X = (x * (w + 160) - (Y / h) * slant * 5 + 40) % (w + 40);
      g.moveTo(X, Y); g.lineTo(X - slant * s * .5, Y + 24 * s);
    }
    g.stroke();
  }
  if (wx.snow > .02) {
    g.fillStyle = `rgba(240,246,255,${.55 + .35 * wx.snow})`; g.beginPath();
    for (const [x, y, s, p] of BITS.slice(0, BITS.length * many * wx.snow)) {
      const X = (x * w + t * (60 + 420 * wx.wind) * s) % (w + 20) - 10, Y = (y * h + t * 90 * s + Math.sin(t + p) * 9) % (h + 20) - 10;
      g.moveTo(X + 2 * s, Y); g.arc(X, Y, 2.1 * s, 0, 7);
    }
    g.fill();
  }
  /* 먼 번개: 화면 전체를 번쩍이지 않고, 구름 아래가 천천히 옅게 밝아졌다 사라진다. 움직임 줄이기에서는 그리지 않는다 */
  if (!still && wx.thunder > .1 && f.flash > 0) {
    const c = g.createRadialGradient(w * .68, geo.horizon * .42, 10, w * .68, geo.horizon * .42, w * .45);
    c.addColorStop(0, `rgba(232,238,255,${.12 * f.flash * wx.thunder})`); c.addColorStop(1, 'rgba(232,238,255,0)');
    g.fillStyle = c; g.fillRect(0, 0, w, geo.horizon + 40);
  }
}

function glints (g, w, h, geo, sky, wx, t) {
  const top = geo.sea, tall = Math.max(30, geo.ground - top); if (!top) return;
  g.strokeStyle = css(mix(sky.low, [255, 255, 255], .45), .5); g.lineWidth = 1.6; g.beginPath();
  for (const [x, y, s, p] of BITS.slice(0, 80)) {
    const d = y * y, Y = top + 5 + d * tall, len = (6 + 24 * d) * (.55 + .45 * Math.sin(t * (.9 + wx.sea) + p)) * s;
    if (len < 2) continue;
    const X = x * w + Math.sin(t * .4 + p) * 8; g.moveTo(X - len, Y); g.lineTo(X + len, Y);
  }
  g.stroke();
}
