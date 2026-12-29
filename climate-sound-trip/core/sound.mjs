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
function filtered (k, bands) {
  const input = k.ctx.createGain();
  for (const [f, q, g] of bands) { const b = k.ctx.createBiquadFilter(), v = k.ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; v.gain.value = g; input.connect(b).connect(v).connect(k.out); }
  return input;
}
const VOICES = {
  /* 작은 새: 짧은 마디를 만들어 두세 번 되풀이하고 떨림으로 끝낸다 */
  songbird (k, t) {
    const base = any(2700, 3500), motif = Array.from({ length: 3 + Math.floor(any(0, 3)) }, () => [any(.06, .15), base * any(.85, 1.5), base * any(.85, 1.5), any(.03, .08)]);
    for (let n = 0; n < 2 + (Math.random() > .5); n++) { for (const [d, a, b, rest] of motif) t = note(k, t, d, [a, (a + b) / 2 * 1.08, b], { peak: .16 }) + rest; t += any(.16, .3); }
    const f = base * any(1.1, 1.4); for (let i = 0; i < 9; i++) t = note(k, t, .036, [f * 1.12, f * .92], { peak: .1 }) + .014;
    return t;
  },
  /* 열대 새: 길고 낮은 휘파람 */
  tropic (k, t) {
    const f = any(1150, 1500);
    for (let n = 0; n < 2; n++) { t = note(k, t, .3, [f, f * 1.5, f * 1.32], { peak: .17, vib: 14, rate: 11 }) + .07; t = note(k, t, .16, [f * 1.9, f * 1.6], { peak: .13 }) + .05; t = note(k, t, .42, [f * 1.55, f * 1.7, f * .95], { peak: .17, vib: 22, rate: 13 }) + any(.35, .6); }
    for (let i = 0; i < 6; i++) t = note(k, t, .05, [f * 2.2, f * 1.8], { peak: .1 }) + .03;
    return t;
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
  /* 매미: 거친 띠 잡음을 빠르게 떨고, 맴맴맴 커졌다가 길게 뺀다 */
  cicada (k, t) {
    const s = k.ctx.createBufferSource(), a = k.ctx.createBiquadFilter(), b = k.ctx.createBiquadFilter(), buzz = k.ctx.createGain(), l = k.ctx.createOscillator(), d = k.ctx.createGain(), g = k.ctx.createGain(), dur = 4.4;
    s.buffer = k.noise; s.loop = true; a.type = b.type = 'bandpass'; a.frequency.value = any(4300, 4900); a.Q.value = 7; b.frequency.value = 6400; b.Q.value = 5; buzz.gain.value = .5; l.type = 'square'; l.frequency.value = any(105, 135); d.gain.value = .45;
    l.connect(d).connect(buzz.gain); s.connect(a).connect(buzz); s.connect(b).connect(buzz); buzz.connect(g).connect(k.out); g.gain.setValueAtTime(0, t);
    for (let i = 0; i < 9; i++) { const at = t + .25 + i * .27, p = .5 + .07 * i; g.gain.linearRampToValueAtTime(p, at); g.gain.linearRampToValueAtTime(p * .35, at + .2); }
    g.gain.linearRampToValueAtTime(1.05, t + 2.9); g.gain.linearRampToValueAtTime(.7, t + 3.5); g.gain.linearRampToValueAtTime(0, t + dur);
    for (const n of [s, l]) { n.start(t); n.stop(t + dur + .05); } return t + dur;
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
const LOUD = { cicada: 3.4, frog: 2, tern: 1.5, gull: 1.25, cricket: 1.4, cuckoo: .75, coo: .7, hooves: .34, ice: .5 };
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
