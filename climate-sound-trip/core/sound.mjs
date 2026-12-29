/* Web Audio 합성 환경음과 동물 소리. 음원 파일을 쓰지 않는다.
   AudioContext는 '소리 켜기'를 눌렀을 때 처음 만든다(브라우저 자동재생 정책). */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* 바람 빛깔: [대역 중심 Hz, 공명, 흔들림 Hz, 크기] */
const WIND = {
  manaus: [420, .7, 120, .5], serengeti: [360, .8, 130, .7], sahara: [300, .9, 170, 1],
  santorini: [480, .7, 150, .55], svalbard: [760, 3.2, 330, .95], hwasun: [400, .8, 160, .75],
  london: [380, .7, 110, .55], ulaanbaatar: [340, .9, 180, .95], sapporo: [560, 1.6, 200, .75], sejong: [700, 2.8, 360, 1], sydney: [470, .7, 150, .55], quito: [520, 1.3, 190, .75]
};
/* 풀벌레: [음높이 Hz, 떨림 Hz] */
const BUGS = { manaus: [4700, 27], serengeti: [4100, 19], santorini: [4300, 22], hwasun: [4400, 24], ulaanbaatar: [4600, 21], sapporo: [4500, 20], sydney: [4200, 26] };

const POLAR = ['svalbard', 'sejong'];
/* 지역·날씨 → 소리별 세기. 화면·시험에서 함께 쓴다 */
export function soundMix (id, wx) {
  const wind = clamp(wx.wind + wx.sand * .2);
  return {
    rain: clamp(wx.rain), thunder: clamp(wx.thunder), wind: wind * WIND[id][3],
    sea: clamp(wx.sea) * (POLAR.includes(id) ? .5 : 1), bugs: BUGS[id] ? clamp(wx.bugs) * (1 - clamp(wx.rain) * .9) : 0
  };
}
const NAMES = { sahara: '사막 바람', svalbard: '칼바람', santorini: '바닷바람', hwasun: '산바람', manaus: '숲 바람', serengeti: '초원 바람', london: '서풍', ulaanbaatar: '초원 바람', sapporo: '찬 바람', sejong: '눈보라', sydney: '바닷바람', quito: '안데스 바람' };
export function soundNames (id, mix) {
  const out = [];
  if (mix.rain > .08) out.push([mix.rain, id === 'manaus' ? '스콜 빗소리' : '빗소리']);
  if (mix.thunder > .08) out.push([mix.thunder, '먼 천둥']);
  if (mix.sea > .08) out.push([mix.sea, POLAR.includes(id) ? '잔물결' : '파도']);
  if (mix.bugs > .08) out.push([mix.bugs, '풀벌레']);
  if (mix.wind > .08) out.push([mix.wind, POLAR.includes(id) && mix.wind < (id === 'sejong' ? .68 : .5) ? '찬 바람' : NAMES[id]]);
  return out.sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
}

function noise (ctx, kind) {
  const len = ctx.sampleRate * 5, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let b = [0, 0, 0, 0, 0, 0], brown = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'brown') { brown = (brown + .02 * w) / 1.02; d[i] = brown * 3.5; continue; }
    b[0] = .99886 * b[0] + w * .0555179; b[1] = .99332 * b[1] + w * .0750759; b[2] = .969 * b[2] + w * .153852;
    b[3] = .8665 * b[3] + w * .3104856; b[4] = .55 * b[4] + w * .5329522; b[5] = -.7616 * b[5] - w * .016898;
    d[i] = (b[0] + b[1] + b[2] + b[3] + b[4] + b[5] + w * .5362) * .11;
  }
  /* 끝과 처음을 겹쳐 반복 지점의 '툭' 소리를 없앤다 */
  const fade = Math.floor(ctx.sampleRate * .25);
  for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * k + d[len - fade + i] * (1 - k); }
  return [buf, (len - fade) / ctx.sampleRate];
}

/* ---- 동물 소리와 얼음 소리: 부를 때마다 조금씩 다르게 만든다 ----
   k는 { ctx, out, noise } 도구 묶음, t는 시작 시각(초). 끝나는 시각을 돌려준다 */
const any = (a, b) => a + Math.random() * (b - a);
/* 음 하나: freqs를 고르게 지나며 미끄러진다 */
function note (k, t, dur, freqs, { type = 'sine', peak = .2, attack = .012, vib = 0, rate = 28, to = k.out } = {}) {
  const o = k.ctx.createOscillator(), g = k.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freqs[0], t);
  freqs.slice(1).forEach((f, i) => o.frequency.exponentialRampToValueAtTime(f, t + dur * (i + 1) / (freqs.length - 1)));
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + Math.min(attack, dur * .4)); g.gain.setValueAtTime(peak * .85, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur);
  if (vib) { const l = k.ctx.createOscillator(), d = k.ctx.createGain(); l.frequency.value = rate; d.gain.value = vib; l.connect(d).connect(o.frequency); l.start(t); l.stop(t + dur); }
  o.connect(g).connect(to); o.start(t); o.stop(t + dur + .02); return t + dur;
}
/* 짧은 잡음: 띠 거르개를 지난 뒤 빠르게 사라진다 */
function burst (k, t, dur, type, freq, q, peak, to = k.out) {
  const s = k.ctx.createBufferSource(), f = k.ctx.createBiquadFilter(), g = k.ctx.createGain(); s.buffer = k.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(to); s.start(t, Math.random() * 3, dur + .02); return t + dur;
}
/* 울림통: 배음이 많은 소리에 [중심 Hz, 공명, 세기] 띠를 입힌다. floor보다 낮은 음은 덜어 낸다 */
function filtered (k, bands, floor = 0) {
  let input = k.ctx.createGain(); const first = input;
  if (floor) { const h = k.ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = floor; h.Q.value = .8; input.connect(h); input = h; }
  for (const [f, q, g] of bands) { const b = k.ctx.createBiquadFilter(), v = k.ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; v.gain.value = g; input.connect(b).connect(v).connect(k.out); }
  return first;
}
/* 매미 무리의 바탕: 두 띠의 잡음을 am(Hz)으로 잘게 떨고 [시각, 세기] 목록대로 키우고 줄인다 */
function buzz (k, t, dur, [f1, q1, f2, q2], am, env) {
  const s = k.ctx.createBufferSource(), a = k.ctx.createBiquadFilter(), b = k.ctx.createBiquadFilter(), body = k.ctx.createGain(), l = k.ctx.createOscillator(), d = k.ctx.createGain(), g = k.ctx.createGain();
  s.buffer = k.noise; s.loop = true; a.type = b.type = 'bandpass'; a.frequency.value = f1; a.Q.value = q1; b.frequency.value = f2; b.Q.value = q2; body.gain.value = .5; l.type = 'square'; l.frequency.value = am; d.gain.value = .45;
  l.connect(d).connect(body.gain); s.connect(a).connect(body); s.connect(b).connect(body); body.connect(g).connect(k.out); g.gain.setValueAtTime(0, t);
  for (const [at, v] of env) g.gain.linearRampToValueAtTime(v, t + at); g.gain.linearRampToValueAtTime(0, t + dur);
  for (const n of [s, l]) { n.start(t); n.stop(t + dur + .05); } return t + dur;
}
const VOICES = {
  /* 큰부리새: 목청으로 내는 긴 '키욕' 뒤에 짧은 소리가 잇따른다 */
  toucan (k, t) {
    const to = filtered(k, [[1350, 1.2, 1], [2700, 2, .3]]), f = any(960, 1080);
    for (let n = 0; n < 2; n++) { t = note(k, t, .42, [f * .9, f * 1.38, f * 1.3, f * .86], { type: 'triangle', peak: .34, attack: .03, vib: 12, rate: 30, to }) + .13; for (let i = 0; i < 3; i++) t = note(k, t, .15, [f, f * 1.28, f * .9], { type: 'triangle', peak: .27, to }) + .12; t += any(.35, .55); }
    return t;
  },
  /* 나무개구리: 나무를 두드리는 듯 짧게 끊는 소리. 두 마리가 주고받는다 */
  treefrog (k, t) {
    for (let n = 0; n < 4; n++) { const f = n % 2 ? any(1480, 1560) : any(1180, 1260); for (let i = 0; i < 5 + n % 2; i++) { note(k, t, .055, [f * 1.12, f, f * .9], { peak: .34, attack: .003 }); note(k, t, .04, [f * 2.1, f * 1.95], { peak: .08, attack: .003 }); t += .098; } t += any(.22, .34); }
    return t;
  },
  /* 매미: 거친 띠 잡음을 맴맴맴 키웠다가 길게 뺀다(참매미) */
  cicada (k, t) {
    const env = []; for (let i = 0; i < 9; i++) { const at = .25 + i * .27, p = .5 + .07 * i; env.push([at, p], [at + .2, p * .35]); }
    return buzz(k, t, 4.4, [any(4300, 4900), 7, 6400, 5], any(105, 135), [...env, [2.9, 1.05], [3.5, .7]]);
  },
  /* 매미: 고르게 이어지며 커졌다 작아지는 소리(열대·호주·홋카이도) */
  drone (k, t) { const f = any(4200, 5000); return buzz(k, t, 4.6, [f, 9, f * 1.35, 6], any(170, 215), [[.9, .5], [1.9, .95], [2.4, .75], [3.1, 1], [3.8, .55]]); },
  /* 매미: 짧게 끊어 1초에 대여섯 번 되풀이하는 소리(지중해) */
  rasp (k, t) {
    const env = [], step = any(.165, .185); for (let i = 0; i < 24; i++) { const at = i * step, p = Math.min(1, .35 + i * .09); env.push([at + .012, p], [at + .075, p * .8], [at + .095, .02], [at + step, .02]); }
    return buzz(k, t, 24 * step + .02, [any(4400, 5000), 4, 7200, 4], 240, env);
  },
  /* 초원 직박구리: 물방울 구르듯 빠르고 둥근 소리 */
  bulbul (k, t) {
    const f = any(1450, 1650);
    for (let n = 0; n < 3; n++) { for (const [d, a, b, c] of [[.1, 1, 1.35, 1.2], [.07, 1.5, 1.25, 1.1], [.13, 1.05, 1.6, 1.45], [.08, 1.3, 1.05, .95], [.16, 1.2, 1.55, 1.02]].slice(0, n === 1 ? 3 : 5)) t = note(k, t, d, [f * a, f * b, f * c], { peak: .22, attack: .015 }) + any(.025, .05); t += any(.32, .5); }
    return t;
  },
  /* 사막종달새: 가늘고 성긴 휘파람 몇 마디 */
  desertlark (k, t) {
    for (let n = 0; n < 3; n++) { const f = any(2700, 3000); t = note(k, t, .13, [f * 1.2, f], { peak: .15 }) + .07; t = note(k, t, .24, [f * .95, f * 1.34, f * 1.12], { peak: .19, attack: .03 }) + .06; t = note(k, t, .15, [f * 1.28, f * .98], { peak: .13 }) + any(.45, .7); }
    return t;
  },
  /* 종달새: 쉬지 않고 이어 부르는 빠른 노래. 짧은 마디를 몇 번씩 되풀이하며 바꾼다 */
  lark (k, t) {
    const end = t + 4.2;
    while (t < end) { const f = any(2500, 4100), motif = Array.from({ length: 1 + Math.floor(any(0, 3)) }, () => [any(.03, .07), f * any(.85, 1.3), f * any(.85, 1.3)]), times = 2 + Math.floor(any(0, 5)); for (let i = 0; i < times; i++) for (const [d, a, b] of motif) t = note(k, t, d, [a, b], { peak: .16, attack: .006 }) + any(.012, .028); t += any(.02, .06); }
    return t;
  },
  /* 칼새: 떼로 날며 지르는 높고 날카로운 소리 */
  swift (k, t) {
    let end = t;
    for (let i = 0; i < 4; i++) { const at = t + i * .62 + any(0, .2), f = any(4300, 4900); end = note(k, at, any(.6, .85), [f, f * 1.28, f * 1.22, f * .98], { peak: .13, attack: .12, vib: 420, rate: any(88, 104) }); }
    return end;
  },
  /* 유럽울새: 높고 가는 음으로 시작해 은구슬 구르듯 흘러내린다 */
  robin (k, t) {
    for (let n = 0; n < 3; n++) { const top = any(5000, 6000); for (let i = 0; i < 2; i++) t = note(k, t, any(.1, .17), [top, top * any(.86, 1.12)], { peak: .11 }) + .04; const steps = 9 + Math.floor(any(0, 5)); for (let i = 0; i < steps; i++) { const f = top * (1 - i / steps * .52) * any(.86, 1.16); t = note(k, t, any(.035, .085), [f * any(.88, 1.15), f], { peak: .15, attack: .008 }) + any(.01, .035); } t += any(.4, .65); }
    return t;
  },
  /* 검은지빠귀: 느긋하고 둥근 피리 소리 뒤에 작은 지저귐 */
  blackbird (k, t) {
    for (let n = 0; n < 2; n++) { let f = any(1700, 2100); for (let i = 0; i < 5; i++) { const g = Math.min(2700, Math.max(1550, f * any(.78, 1.3))); t = note(k, t, any(.13, .3), [f, (f + g) / 2 * 1.03, g], { peak: .23, attack: .03, vib: 14, rate: 9 }) + any(.02, .08); f = g; } for (let i = 0; i < 5; i++) { const h = any(3600, 5200); t = note(k, t, .045, [h, h * any(.8, 1.2)], { peak: .06 }) + .02; } t += any(.55, .8); }
    return t;
  },
  /* 오리: 코맹맹이 소리로 꽥꽥. 첫 소리가 가장 길고 뒤로 갈수록 작아진다 */
  duck (k, t) {
    const to = filtered(k, [[1650, 2.4, 2.2], [2450, 3, 1]], 1150), f = any(138, 158), count = 5 + Math.floor(any(0, 3));
    for (let i = 0; i < count; i++) t = note(k, t, i ? any(.07, .1) : .19, [f * 1.05, f * 1.12, f * .92], { type: 'sawtooth', peak: .9 * (1 - i * .1), attack: .01, to }) + (i ? any(.08, .13) : .13);
    return t;
  },
  /* 숲비둘기: 짧게, 길게, 짧게, 짧게, 짧게 다섯 마디 */
  woodcoo (k, t) {
    for (let n = 0; n < 2; n++) { for (const [d, a, b, c, rest] of [[.2, 420, 540, 560, .09], [.46, 540, 610, 575, .13], [.31, 590, 560, 390, .27], [.24, 540, 520, 420, .06], [.34, 490, 470, 360, .3]]) { note(k, t, d, [a * 2, b * 2, c * 2], { peak: .02, attack: .04 }); t = note(k, t, d, [a, b, c], { peak: .24, attack: .04, vib: 5, rate: 22 }) + rest; } }
    return t - .3;
  },
  /* 솔개: 길게 뽑는 휘파람 '삐이' 뒤에 '요로로로' 떨며 내려온다 */
  kite (k, t) {
    const f = any(2500, 2750); t = note(k, t, .75, [f * .82, f * 1.12, f * 1.16, f * 1.08], { peak: .2, attack: .09 }) + .03;
    for (let i = 0; i < 9; i++) { const g = f * (1.06 - i * .032); t = note(k, t, .085, [g * .93, g * 1.05, g * .94], { peak: .17 * (1 - i * .05), attack: .02 }) + .022; }
    return t;
  },
  /* 쿠카부라: 낮게 키득거리다 큰 웃음으로 번지고 다시 잦아든다 */
  kookaburra (k, t) {
    const low = filtered(k, [[400, 1.6, .7], [760, 2.2, 1.5], [1500, 2, .5], [2900, 2, .25]]), wide = filtered(k, [[1250, 1.3, 1.6], [2000, 1.6, 1], [3200, 1.4, .8]], 750), f = any(355, 385);
    for (let i = 0; i < 11; i++) { note(k, t, .062, [f * .94, f * 1.03, f * .95], { type: 'sawtooth', peak: .16 + i * .012, attack: .012, to: low }); t += .088; }
    for (let i = 0; i < 6; i++) { note(k, t, .055, [f * 1.55, f * 1.68], { type: 'sawtooth', peak: .24 + i * .02, attack: .008, to: wide }); t += .066; }
    for (let i = 0; i < 11; i++) { const p = 1 - Math.abs(i - 3) * .07, d = any(.075, .115), h = any(1.4, 1.75); note(k, t, d, [f * h, f * h * 1.17, f * h * .9], { type: 'sawtooth', peak: .4 * p, attack: .01, vib: 40, rate: 60, to: wide }); burst(k, t, d, 'bandpass', any(1900, 2700), .7, .3 * p); t += d + any(.03, .06); }
    for (let i = 0; i < 7; i++) { note(k, t, .07, [f * (1.05 - i * .02), f * (.98 - i * .02)], { type: 'sawtooth', peak: .2 * (1 - i * .11), attack: .012, to: low }); t += .1; }
    return t;
  },
  /* 호주까치: 두 목소리가 겹치는 맑은 피리 소리 */
  warble (k, t) {
    for (let n = 0; n < 2; n++) { let f = any(900, 1150); for (let i = 0; i < 7; i++) { const g = Math.min(1900, Math.max(700, f * any(.68, 1.5))), d = any(.12, .3); note(k, t + .02, d, [f * 1.5, g * 1.5], { peak: .07, attack: .03 }); t = note(k, t, d, [f, (f + g) / 2 * 1.08, g], { peak: .22, attack: .025, vib: 16, rate: 26 }) + any(.01, .04); f = g; } t += any(.3, .5); }
    return t;
  },
  /* 까치: 빠르게 이어지는 거친 '깍깍깍' */
  magpie (k, t) {
    const to = filtered(k, [[1700, 1.6, .8], [2900, 1.8, 1]]), f = any(820, 900);
    for (let n = 0; n < 2; n++) { const count = 6 + Math.floor(any(0, 4)); for (let i = 0; i < count; i++) { note(k, t, .062, [f * 1.15, f * 1.05, f * .85], { type: 'sawtooth', peak: .3, attack: .006, vib: 120, rate: 95, to }); burst(k, t, .065, 'bandpass', any(2500, 3100), 1.1, .42); t += .112; } t += any(.35, .6); }
    return t;
  },
  /* 참새: 박자가 고르지 않은 '짹 짹' */
  sparrow (k, t) {
    for (let i = 0; i < 9; i++) { const f = any(3000, 3700), up = Math.random() > .4; note(k, t, .075, up ? [f, f * 1.38, f * 1.05] : [f * 1.4, f * 1.1, f * .95], { peak: .2, attack: .006 }); note(k, t, .06, [f * 2, f * 2.3], { peak: .03, attack: .006 }); t += any(.17, .42); }
    return t;
  },
  /* 박새: '쯔쯔삐, 쯔쯔삐' */
  tit (k, t) {
    const f = any(3700, 4000);
    for (let i = 0; i < 6; i++) { for (let j = 0; j < 2; j++) t = note(k, t, .055, [f * 1.55, f * 1.38], { peak: .13, attack: .006 }) + .03; t = note(k, t, .17, [f * 1.03, f, f * .99], { peak: .19, attack: .012 }) + .12; }
    return t;
  },
  /* 큰부리까마귀: 맑고 굵은 '까아' */
  crow (k, t) {
    const to = filtered(k, [[1150, 1.6, 1.2], [1900, 2.2, .8], [3000, 2, .3]]), f = any(470, 530);
    for (let i = 0; i < 3; i++) t = note(k, t, any(.34, .42), [f * .88, f * 1.1, f * 1.06, f * .8], { type: 'sawtooth', peak: .34, attack: .03, vib: 26, rate: 44, to }) + any(.28, .42);
    return t;
  },
  /* 긴점박이올빼미: 낮게 두 번, 쉬었다가 빠르게 이어 부른다 */
  owl (k, t) {
    const f = any(330, 370), hoot = (at, d, m, p) => { note(k, at, d, [f * m * 2, f * m * 2], { peak: p * .1, attack: .05 }); return note(k, at, d, [f * m * .93, f * m, f * m * .95], { peak: p, attack: .05 }); };
    hoot(t, .22, .97, .2); t = hoot(t + .3, .42, 1.04, .3) + 1.3; for (const [d, m, p] of [[.2, 1, .22], [.17, 1.06, .26], [.17, 1.02, .28], [.17, 1.07, .28], [.36, .98, .24]]) t = hoot(t, d, m, p) + .075;
    return t;
  },
  /* 도둑갈매기: 갈매기보다 낮고 거친 소리를 잇달아 낸다 */
  skua (k, t) {
    const to = filtered(k, [[1050, 1.5, 1.3], [2050, 2, .7]]), f = any(430, 490);
    for (let i = 0; i < 6; i++) t = note(k, t, .2, [f * 1.05, f * 1.3, f * .88], { type: 'sawtooth', peak: .34 * (1 - i * .08), attack: .02, vib: 46, rate: 52, to }) + .1;
    return t;
  },
  /* 벌새: 날갯짓이 다가왔다 멀어지는 '부웅'과 짧고 높은 소리 */
  hum (k, t) {
    const to = filtered(k, [[140, .7, 1.2], [320, 1, .9], [640, 1.2, .4]]);
    for (const [at, d, p] of [[0, 1.2, .5], [1.45, 1.5, .62]]) { const w = any(68, 76); note(k, t + at, d, [w * 1.06, w * 1.1, w, w * .92], { type: 'sawtooth', peak: p, attack: .45, vib: 3, rate: 7, to }); }
    for (const at of [1.18, 1.3, 2.9, 3.02, 3.14]) { const c = any(5200, 6000); note(k, t + at, .04, [c * 1.15, c * .85], { peak: .1, attack: .004 }); }
    return t + 3.25;
  },
  /* 목둘레참새: 맑은 휘파람 두 번과 떨리는 끝 */
  andes (k, t) {
    for (let n = 0; n < 2; n++) { const f = any(3500, 3900); t = note(k, t, .3, [f * 1.08, f * .94], { peak: .17, attack: .04 }) + .06; t = note(k, t, .36, [f * 1.28, f * 1.34, f], { peak: .19, attack: .04 }) + .06; for (let i = 0; i < 7; i++) t = note(k, t, .045, [f * 1.3, f * .98], { peak: .13, attack: .005 }) + .03; t += .8; }
    return t - .8;
  },
  /* 모래: 마른 알갱이가 언덕을 스치는 '스스스' */
  sand (k, t) {
    const s = k.ctx.createBufferSource(), f = k.ctx.createBiquadFilter(), h = k.ctx.createBiquadFilter(), g = k.ctx.createGain(), dur = 4; s.buffer = k.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = .8; h.type = 'highpass'; h.frequency.value = 1800;
    f.frequency.setValueAtTime(3000, t); g.gain.setValueAtTime(0, t); for (const [at, hz, p] of [[.8, 4800, .7], [1.4, 3600, .3], [2.3, 5600, 1], [3, 3900, .35]]) { f.frequency.linearRampToValueAtTime(hz, t + at); g.gain.linearRampToValueAtTime(p, t + at); } g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(f).connect(h).connect(g).connect(k.out); s.start(t, Math.random() * 2); s.stop(t + dur + .05); return t + dur;
  },
  /* 뻐꾸기: 단3도쯤 내려가는 두 음 */
  cuckoo (k, t) {
    for (let n = 0; n < 4; n++) { for (const [at, d, f] of [[0, .2, 690], [.34, .3, 572]]) { note(k, t + at, d, [f * .985, f, f * .99], { peak: .24, attack: .035 }); note(k, t + at, d, [f * 2, f * 2], { peak: .022, attack: .035 }); } t += 1.28; }
    return t - .6;
  },
  /* 비둘기 */
  coo (k, t) {
    const f = any(415, 470);
    for (let n = 0; n < 2; n++) { for (const [d, m, p] of [[.22, 1, .16], [.52, 1.12, .24], [.36, .98, .18]]) t = note(k, t, d, [f * m * .94, f * m, f * m * .95], { peak: p, attack: .06, vib: 9, rate: 24 }) + .09; t += .45; }
    return t;
  },
  /* 갈매기: 배음이 많은 소리가 올라갔다 내려온다 */
  gull (k, t) {
    const to = filtered(k, [[1700, 1.1, 1], [3100, 2.2, .5]]), f = any(720, 860), count = 4 + Math.floor(any(0, 3));
    for (let i = 0; i < count; i++) { const d = i ? any(.2, .3) : .62; t = note(k, t, d, [f, f * any(1.42, 1.58), f * 1.3, f * .92], { type: 'sawtooth', peak: .2 * (1 - i * .09), attack: .03, vib: 16, rate: 38, to }) + any(.07, .15); }
    return t;
  },
  /* 북극의 바닷새: 더 높고 짧고 거친 소리 */
  tern (k, t) {
    const to = filtered(k, [[2900, 1.6, 1], [4600, 2.5, .5]]), f = any(1250, 1450);
    for (let i = 0; i < 5; i++) { t = note(k, t, .07, [f * 1.1, f * 1.35], { type: 'sawtooth', peak: .15, to }) + .02; t = note(k, t, any(.18, .26), [f * 1.5, f * 1.28, f * .95], { type: 'sawtooth', peak: .18, vib: 70, rate: 72, to }) + any(.16, .34); }
    return t;
  },
  /* 개구리: 낮은 떨림에 두 개의 울림을 입힌다. 두 마리가 번갈아 운다 */
  frog (k, t) {
    const low = filtered(k, [[820, 5, 1.5], [2100, 6, .8]]), high = filtered(k, [[1050, 5, 1.4], [2600, 6, .8]]); let end = t;
    for (let i = 0; i < 6; i++) end = note(k, t + i * .36 + any(0, .04), i % 2 ? .2 : .25, i % 2 ? [58, 66, 60] : [44, 52, 46], { type: 'sawtooth', peak: .55, attack: .03, to: i % 2 ? high : low });
    return end;
  },
  /* 귀뚜라미·풀벌레: 아주 짧은 순음 네 번이 한 묶음 */
  cricket (k, t) {
    const f = any(4200, 4800);
    for (let i = 0; i < 7; i++) { for (let j = 0; j < 4; j++) note(k, t + j * .042, .026, [f * 1.01, f], { peak: .1 + j * .012, attack: .006 }); t += .4; }
    return t - .2;
  },
  /* 말발굽: 세 박자로 땅을 울리며 다가왔다 멀어진다 */
  hooves (k, t) {
    const beats = 7;
    for (let i = 0; i < beats; i++) { const near = Math.sin((i + .7) / (beats + .4) * Math.PI); for (const at of [0, .12, .235]) { const p = near * any(.75, 1.1); note(k, t + at, .1, [105 * any(.92, 1.08), 52], { peak: .6 * p, attack: .004 }); burst(k, t + at, .07, 'bandpass', any(420, 620), 1.4, .5 * p); } t += .46; }
    return t;
  },
  /* 얼음: 갈라지는 잔금 여러 개와 낮은 울림 */
  ice (k, t) {
    for (let i = 0, at = t; i < 7; i++) { burst(k, at, any(.03, .09), 'highpass', any(1600, 3200), .8, any(.25, .6)); at += any(.02, .19); }
    note(k, t + .02, .32, [any(1500, 2100), 420, 190], { peak: .13, attack: .004 }); note(k, t + .5, .26, [1300, 380, 210], { peak: .07, attack: .004 });
    return burst(k, t + .04, 1.9, 'lowpass', 150, .8, 2.2);
  }
};

/* 소리마다 다른 크기를 비슷하게 맞춘다 */
const LOUD = {
  cicada: 3.4, drone: 4, rasp: 3, frog: 2, treefrog: .8, cricket: 1.4, tern: 1.5, gull: 1.25, skua: .95, toucan: .75, bulbul: .85, desertlark: 1.1, robin: 1.35, blackbird: .85, duck: .55, kite: .9, kookaburra: .7,
  magpie: 1.5, sparrow: .9, owl: .75, crow: .95, cuckoo: .75, coo: .9, woodcoo: .75, hum: .42, hooves: .34, ice: .5, sand: 1.5
};
export const VOICE_NAMES = Object.keys(VOICES);

export function createSound () {
  let ctx = null, out, master, meter, bins, v = {}, id = '', mix = null, muted = false, hush = false, volume = .6, nextBoom = 0;
  const glide = (param, value, time = .5) => param.setTargetAtTime(value, ctx.currentTime, time);

  function build () {
    const [pink, pinkEnd] = noise(ctx, 'pink'), [brown, brownEnd] = noise(ctx, 'brown');
    const loop = (buf, end, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = end; s.playbackRate.value = rate; s.start(0, Math.random() * end); return s; };
    const filter = (type, f, q = .7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
    const gain = (g = 0) => { const n = ctx.createGain(); n.gain.value = g; return n; };
    const lfo = (f, depth, target) => { const o = ctx.createOscillator(), g = gain(depth); o.frequency.value = f; o.connect(g).connect(target); o.start(); return { o, g }; };
    const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[n.length - 1]; };

    master = gain(0); out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5;
    meter = ctx.createAnalyser(); meter.fftSize = 512; bins = new Float32Array(meter.fftSize);
    chain(master, out, meter, ctx.destination);

    /* 비: 고르게 깔리는 쏴 소리 + 굵은 빗방울 층 */
    v.rain = gain(); chain(loop(pink, pinkEnd), filter('highpass', 700), filter('lowpass', 7800), gain(.85), v.rain);
    const drops = gain(.4); chain(loop(pink, pinkEnd, .62), filter('bandpass', 1500, .9), drops, v.rain); lfo(.37, .14, drops.gain); lfo(5.3, .1, drops.gain);
    v.rain.connect(master);
    /* 바람: 띠 거르개의 중심과 세기를 느린 LFO 두 개로 흔든다 */
    v.wind = gain(); v.band = filter('bandpass', 400, .8); const gust = gain(.75);
    chain(loop(brown, brownEnd), v.band, gust, v.wind, master); chain(loop(pink, pinkEnd, .8), v.band);
    v.sway = lfo(.11, 120, v.band.frequency); v.sway2 = lfo(.043, 80, v.band.frequency); lfo(.083, .3, gust.gain); lfo(.21, .16, gust.gain);
    /* 파도: 주기가 다른 두 겹 */
    v.sea = gain(); v.sea.connect(master);
    for (const [f, cut, g] of [[.09, 520, .7], [.067, 1500, .28]]) { const swell = gain(g * .55); chain(loop(pink, pinkEnd, .7), filter('lowpass', cut), swell, v.sea); lfo(f, g * .45, swell.gain); }
    /* 풀벌레: 높은 순음 두 개를 빠르게 떨고, 느리게 쉬어 가게 한다 */
    v.bugs = gain(); const rest = gain(.6), trill = gain(.5); v.tones = [0, 1].map(i => { const o = ctx.createOscillator(), g = gain(i ? .035 : .055); o.type = 'sine'; o.frequency.value = 4400 + i * 310; chain(o, g, trill); o.start(); return o; });
    chain(trill, rest, v.bugs, master); v.trill = lfo(24, .5, trill.gain); lfo(.31, .38, rest.gain);
    /* 천둥은 필요할 때 한 번씩 만든다 */
    v.boom = gain(); v.boom.connect(master); v.brown = brown; v.boomFilter = filter('lowpass', 130, .5); v.boomFilter.connect(v.boom);
    /* 동물 소리: 바깥에서 들리는 듯한 옅은 울림을 함께 보낸다 */
    v.wild = gain(1); v.wild.connect(master); v.pink = pink;
    const room = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.3), ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += ((Math.random() * 2 - 1) - low) * .35; d[i] = low * (1 - i / d.length) ** 4; } }
    v.room = ctx.createConvolver(); v.room.buffer = room; chain(v.room, gain(.35), v.wild);
  }

  function apply (fast) {
    if (!ctx || !mix) return;
    const t = fast ? .12 : .55, w = WIND[id], b = BUGS[id];
    glide(v.rain.gain, mix.rain * .75, t); glide(v.wind.gain, mix.wind * 1.5, t); glide(v.sea.gain, mix.sea * 1.5, t); glide(v.bugs.gain, mix.bugs * .8, t); glide(v.boom.gain, mix.thunder, t);
    glide(v.band.frequency, w[0], t); glide(v.band.Q, w[1], t); glide(v.sway.g.gain, w[2] * .6, t); glide(v.sway2.g.gain, w[2] * .4, t);
    if (b) { v.tones.forEach((o, i) => glide(o.frequency, b[0] + i * 310, .1)); glide(v.trill.o.frequency, b[1], .1); }
  }
  const applyVolume = () => { if (ctx) glide(master.gain, muted || hush ? 0 : volume * volume * 1.5, .08); };

  return {
    get on () { return !!ctx; }, get muted () { return muted; }, get volume () { return volume; }, get state () { return ctx ? ctx.state : 'none'; },
    async start () {
      if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ctx = new A(); build(); }
      await ctx.resume(); applyVolume(); apply(true); nextBoom = ctx.currentTime + 1.5; return true;
    },
    mute (value) { muted = value; applyVolume(); },
    hush (value) { hush = value; applyVolume(); },
    setVolume (value) { volume = clamp(value); applyVolume(); },
    set (place, wx) { const moved = id !== place; id = place; mix = soundMix(place, wx); apply(moved); return mix; },
    /* 먼 천둥. 울릴 때 true를 돌려주어 화면의 옅은 빛과 맞춘다 */
    thunder () {
      if (!ctx || ctx.state !== 'running' || !mix || mix.thunder < .12 || ctx.currentTime < nextBoom) return false;
      const t = ctx.currentTime + .9, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = v.brown; s.playbackRate.value = .55 + Math.random() * .3;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(2.6, t + .25); g.gain.linearRampToValueAtTime(1.1, t + .9); g.gain.linearRampToValueAtTime(1.7, t + 1.4); g.gain.exponentialRampToValueAtTime(.001, t + 5);
      s.connect(g).connect(v.boomFilter); s.start(t, Math.random() * 2, 5.2); s.onended = () => { s.disconnect(); g.disconnect(); };
      nextBoom = ctx.currentTime + 8 + Math.random() * 7; return true;
    },
    /* 동물 소리 한 번. 실제로 소리를 냈으면 true */
    call (kind) {
      if (!ctx || ctx.state !== 'running' || muted || hush || !VOICES[kind]) return false;
      const out = ctx.createGain(), side = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (side.pan) side.pan.value = any(-.7, .7);
      out.gain.value = any(.75, 1) * (LOUD[kind] || 1); out.connect(side); side.connect(v.wild); side.connect(v.room);
      const end = VOICES[kind]({ ctx, out, noise: v.pink }, ctx.currentTime + .05); setTimeout(() => { out.disconnect(); side.disconnect(); }, (end - ctx.currentTime + 1) * 1000); return true;
    },
    level () { if (!ctx || ctx.state !== 'running') return 0; meter.getFloatTimeDomainData(bins); let s = 0; for (const x of bins) s += x * x; return Math.sqrt(s / bins.length); },
    pause (hidden) { if (ctx) hidden ? ctx.suspend() : ctx.resume(); }
  };
}
