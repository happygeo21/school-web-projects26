/* Web Audio 합성 환경음. 음원 파일을 쓰지 않는다.
   AudioContext는 '소리 켜기'를 눌렀을 때 처음 만든다(브라우저 자동재생 정책). */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* 바람 빛깔: [대역 중심 Hz, 공명, 흔들림 Hz, 크기] */
const WIND = {
  manaus: [420, .7, 120, .5], serengeti: [360, .8, 130, .7], sahara: [300, .9, 170, 1],
  santorini: [480, .7, 150, .55], svalbard: [760, 3.2, 330, .95], hwasun: [400, .8, 160, .75]
};
/* 풀벌레: [음높이 Hz, 떨림 Hz] */
const BUGS = { manaus: [4700, 27], serengeti: [4100, 19], santorini: [4300, 22], hwasun: [4400, 24] };

/* 지역·날씨 → 소리별 세기. 화면·시험에서 함께 쓴다 */
export function soundMix (id, wx) {
  const wind = clamp(wx.wind + wx.sand * .2);
  return {
    rain: clamp(wx.rain), thunder: clamp(wx.thunder), wind: wind * WIND[id][3],
    sea: clamp(wx.sea) * (id === 'svalbard' ? .5 : 1), bugs: BUGS[id] ? clamp(wx.bugs) * (1 - clamp(wx.rain) * .9) : 0
  };
}
const NAMES = { sahara: '사막 바람', svalbard: '칼바람', santorini: '바닷바람', hwasun: '산바람', manaus: '숲 바람', serengeti: '초원 바람' };
export function soundNames (id, mix) {
  const out = [];
  if (mix.rain > .08) out.push([mix.rain, id === 'manaus' ? '스콜 빗소리' : '빗소리']);
  if (mix.thunder > .08) out.push([mix.thunder, '먼 천둥']);
  if (mix.sea > .08) out.push([mix.sea, id === 'svalbard' ? '잔물결' : '파도']);
  if (mix.bugs > .08) out.push([mix.bugs, '풀벌레']);
  if (mix.wind > .08) out.push([mix.wind, id === 'svalbard' && mix.wind < .5 ? '찬 바람' : NAMES[id]]);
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
    level () { if (!ctx || ctx.state !== 'running') return 0; meter.getFloatTimeDomainData(bins); let s = 0; for (const x of bins) s += x * x; return Math.sqrt(s / bins.length); },
    pause (hidden) { if (ctx) hidden ? ctx.suspend() : ctx.resume(); }
  };
}
