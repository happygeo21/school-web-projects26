// The page: reads the fields, asks for a drawing, checks that it scans, shows it and saves it.

const { fits } = require('../engine/qr.js');
const { writable } = require('../engine/words.js');
const { QUIET, toSVG: doodleSVG } = require('../engine/doodle-svg.js');
const { versionFor, fitMessage } = require('../engine/icon-page.js');
const { FILLS, toSVG: iconSVG } = require('../engine/icon-svg.js');
const { pagesFor, hurry } = require('./crew.js');
const { doodle, start: startSketch, stop: stopSketch } = require('./sketch.js');
const { SIDE, play, method, film } = require('./film.js');
const { canvas, raster, canonical, readable, reads } = require('./scan-check.js');

const $ = (id) => document.getElementById(id);
const toSVG = (art, ink) => (art.style === 'icons' ? iconSVG : doodleSVG)(art, ink);

const INKS = { 검정: '#000000', 파랑: '#1c3aa9', 빨강: '#a81c14', 초록: '#0d5a36', 보라: '#5a2391' };
// The desk under each ink, light enough for that ink to be read on it (5:1 or better).
const DESKS = {
  '#000000': '#ffd22e',
  '#1c3aa9': '#a9d3ff',
  '#a81c14': '#ffc6cd',
  '#0d5a36': '#b4e39a',
  '#5a2391': '#dac6ff',
};
const LOOKS = { doodle: '손그림', icons: '아이콘 격자' };
const MESSAGE_HINT = '손글씨는 영문·숫자만 돼요. 한글은 ‘한글 캡션’에 적어 주세요.';
const PNG_SIZE = 2000; // pixels
const ROUNDS = 3; // searches before giving up on a page that scans
const DRAW_SECONDS = 6; // how long a page takes to draw itself on screen
// How long to look for a page someone is waiting for, and for the one after it. Icons need less searching.
const FIRST_MS = { doodle: 4500, icons: 2200 };
const NEXT_MS = { doodle: 9000, icons: 5000 };
const RUSH_MS = { doodle: 4000, icons: 1500 };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(pointer: coarse)');

let how = null; // how this browser can make a video
const state = { look: 'doodle', ink: INKS['검정'], shown: null, past: [], next: null, job: 0, scene: 0, video: null };

// ---- What the person typed -----------------------------------------------

/** "example.com/x" is meant as a link, so give it a scheme phones will open. */
function linkText() {
  const raw = $('link').value.trim();
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#].*)?$/i.test(raw) ? `https://${raw}` : raw;
}
const hostOf = (text) => {
  try {
    return new URL(text).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};
function defaultMessage(text) {
  if (state.look === 'icons') return 'Hi!';
  const host = hostOf(text);
  return host && writable(host) === host && host.length <= 30 ? `hi! visit ${host}` : 'hi! scan me';
}

// ---- Does it scan --------------------------------------------------------

const modulesOf = (art) => art.size + (art.quiet ?? QUIET) * 2;
const scans = async (art, ink, text) =>
  readable(await raster(toSVG(art, ink), modulesOf(art) * 10), modulesOf(art), text);

/** A page is only offered once it scans in every ink, so changing ink never spoils it. */
async function scansInAnyInk(art, text) {
  for (const ink of Object.values(INKS)) if (!(await scans(art, ink, text))) return false;
  return true;
}

// ---- Making one ----------------------------------------------------------

/** The best-looking page that scans, or null. */
async function draw(text, message, look, ms, current) {
  for (let round = 0; round < ROUNDS && current(); round++) {
    for (const art of await pagesFor({ text, message, look, ms, rush: RUSH_MS[look] })) {
      if (!current()) return null;
      if (await scansInAnyInk(art, text)) return art;
    }
  }
  return null;
}

// Names of the little drawings, for the screen reader (and 눈으로 읽는 친구들).
const NAMES = {
  mug: '머그컵',
  envelope: '편지',
  bulb: '전구',
  key: '열쇠',
  heart: '하트',
  star: '별',
  moon: '달',
  umbrella: '우산',
  house: '집',
  cactus: '선인장',
  mushroom: '버섯',
  flag: '깃발',
  bolt: '번개',
  clock: '시계',
  fish: '물고기',
  anchor: '닻',
  icecream: '아이스크림',
  cherry: '체리',
  apple: '사과',
  bell: '종',
  leaf: '나뭇잎',
  raincloud: '비구름',
  crown: '왕관',
  gem: '보석',
  dice: '주사위',
  ghost: '유령',
  plane: '종이비행기',
  sailboat: '돛단배',
  balloon: '풍선',
  cupcake: '컵케이크',
  pencil: '연필',
  headphones: '헤드폰',
  note: '음표',
  sun: '해',
  magnet: '자석',
  melon: '수박',
  smile: '웃는 얼굴',
  cat: '고양이',
  donut: '도넛',
  planet: '행성',
  bubble: '말풍선',
  trophy: '트로피',
  hourglass: '모래시계',
  flask: '플라스크',
  tent: '텐트',
  lollipop: '사탕',
  mitten: '장갑',
  shirt: '옷',
  lock: '자물쇠',
  toast: '토스트',
  chick: '병아리',
  globe: '지구',
  mountain: '산',
  compass: '나침반',
  sparkle: '반짝이',
  little_heart: '작은 하트',
  ring: '동그라미',
  plus: '더하기',
  blossom: '꽃',
  drop: '물방울',
  arrow: '화살표',
  pill: '알약',
  smallmoon: '초승달',
  bicycle: '자전거',
  whale: '고래',
  bus: '버스',
  dachshund: '닥스훈트',
  boat: '배',
  lighthouse: '등대',
  rocket: '로켓',
  sundae: '아이스크림컵',
  pineapple: '파인애플',
  television: '텔레비전',
  camera: '카메라',
  robot: '로봇',
  gift: '선물',
  picture: '액자',
  flower: '꽃',
  bigsun: '해',
  cottage: '오두막',
  snail: '달팽이',
  bag: '가방',
  alarm: '알람시계',
  washer: '세탁기',
  dog: '강아지',
  bunny: '토끼',
  bear: '곰',
  pig: '돼지',
  frog: '개구리',
  duck: '오리',
  bird: '새',
  owl: '부엉이',
  penguin: '펭귄',
  turtle: '거북이',
  ladybug: '무당벌레',
  bee: '벌',
  butterfly: '나비',
  jelly: '해파리',
  hedgehog: '고슴도치',
  sheep: '양',
  tulip: '튤립',
  tree: '나무',
  pine: '소나무',
  strawberry: '딸기',
  carrot: '당근',
  pizza: '피자',
  popsicle: '아이스바',
  cookie: '쿠키',
  cake: '케이크',
  boba: '버블티',
  cloud: '구름',
  rainbow: '무지개',
  snowman: '눈사람',
  ufo: '비행접시',
  airballoon: '열기구',
  kite: '연',
  letter: '편지봉투',
  glasses: '안경',
  smiley: '웃는 얼굴',
  car: '자동차',
  sock: '양말',
  egg: '달걀',
  avocado: '아보카도',
  paw: '발바닥',
};
const SAVES = ['png', 'svg', 'video'];
let savable = false; // true while the code on show may be saved
const allowSaving = (ok) => {
  savable = ok;
  for (const id of SAVES) $(id).disabled = !ok || (id === 'video' && !how);
  if (ok) pack();
  else $('share').disabled = true;
};

function show(entry) {
  state.shown = entry;
  stopScene();
  dropVideo();
  $('art').innerHTML = entry ? toSVG(entry.art, state.ink) : '';
  $('art').setAttribute(
    'aria-label',
    entry
      ? `${entry.art.style === 'icons' ? '아이콘 격자' : '손그림'} QR 코드 — ${[...new Set(entry.art.doodles.map((d) => NAMES[d.name] ?? d.name))].join(', ')}`
      : '아직 만든 QR이 없어요',
  );
  allowSaving(!!entry);
  $('replay').disabled = !entry;
  pile();
}
/** Pages already drawn lie under this one. */
function pile() {
  $('back').disabled = !state.past.length;
  $('sheet').dataset.past = Math.min(2, state.past.length);
}
/** The page on top slides away and shows what is under it. */
function slideOff(side) {
  if (calm.matches || !$('art').firstChild) return;
  const page = $('art').cloneNode(true);
  page.removeAttribute('id');
  page.removeAttribute('role');
  page.setAttribute('aria-hidden', 'true');
  page.querySelector('canvas')?.remove();
  page.querySelector('svg').style.opacity = 1;
  $('sheet').append(page);
  page.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${side * 22}%, 5%) rotate(${side * 7}deg)`, opacity: 0 },
    ],
    { duration: 320, easing: 'cubic-bezier(.4, 0, .8, .6)' },
  ).onfinish = () => page.remove();
}

// ---- What the paper shows besides a code ---------------------------------

const message = () => writable($('message').value.trim()) || defaultMessage(linkText());
let working = false; // true from the first key or tap until a page is ready
let roughed = ''; // the style and words of the pencil rough on show
function setWorking(on) {
  if (on && (!working || roughed !== state.look + message())) {
    roughed = state.look + message();
    startSketch($('sketch'), message(), calm.matches, state.look);
  }
  if (on !== working) {
    if (on) $('oops').hidden = true;
    else stopSketch($('sketch'));
    $('shuffleName').textContent = on ? '그리는 중…' : '다시 그리기';
    $('shuffle').setAttribute('aria-disabled', String(on));
  }
  working = on;
  $('sheet').setAttribute('aria-busy', String(on));
}
/** A note on the empty paper, with a doodle above it. */
function apologise(text, name) {
  $('oops').hidden = !text;
  $('oops').querySelector('svg')?.remove();
  $('sketch').replaceChildren();
  if (text) $('oops').insertAdjacentHTML('afterbegin', doodle(name));
  $('oopsText').textContent = text;
}

// ---- The drawing draws itself --------------------------------------------

const REPLAY =
  'M19.500 8.500C16.500 3 8.500 2.700 5 8c-3.300 5.200-.5 12 6 12.700 4.800.5 8.500-2.200 9.300-6.200M20.500 3.500q-.4 3-.7 5.500-2.700-.3-5.500-.2';
const SKIP = 'M4 5q3.700 3.300 7.300 7Q8 15.300 4.200 19M12.500 5q3.500 3.200 7 7-3.200 3.500-6.800 7';
function nameReplay(playing) {
  $('replayName').textContent = playing ? '멈추기' : '다시 보기';
  $('replayIcon').setAttribute('d', playing ? SKIP : REPLAY);
}
function stopScene() {
  state.scene++;
  $('art').querySelector('canvas')?.remove();
  nameReplay(false);
}
/** Lays a canvas over the finished code and draws it again there, stroke by stroke. */
async function playScene() {
  stopScene();
  const scene = state.scene;
  const side = Math.round($('sheet').clientWidth * Math.min(3, devicePixelRatio || 1));
  const screen = canvas(side);
  const current = () => scene === state.scene;
  screen.setAttribute('aria-hidden', 'true');
  $('art').append(screen);
  nameReplay(true);
  const finished = await raster(toSVG(state.shown.art, state.ink), side);
  if (current()) await play(state.shown.art, finished, screen, DRAW_SECONDS, current);
  if (current()) stopScene();
}

function status(kind, headline, detail = '') {
  $('mark').setAttribute(
    'd',
    { pass: 'M6 18l8 8L29 8', fail: 'M8 8l18 18M26 8L8 26', wait: 'M7 20q5-9 10 0t10-3' }[kind],
  );
  $('headline').textContent = headline;
  $('detail').textContent = detail;
}
const passed = (text) => status('pass', '스캔 잘 돼요', `${/^https?:\/\//i.test(text) ? '여는 곳' : '담긴 내용'}: ${canonical(text)}`);

/** Says when the page does not carry every word that was typed. */
function note() {
  const text = linkText();
  const typed = $('message').value.trim();
  $('message').placeholder = defaultMessage(text);
  const hangul = /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(typed);
  const lost =
    !hangul &&
    typed &&
    writable(typed).replace(/ /g, '').length <
      [...typed.normalize('NFKD').replace(/[\s\u0300-\u036f\ufe0f]/g, '')].length;
  const { kept } = state.look === 'icons' ? fitMessage(message(), versionFor(text) ?? 10) : { kept: message() };
  $('messageNote').textContent = hangul
    ? '한글은 손글씨로 못 써요. 아래 ‘한글 캡션’에 적어 주세요.'
    : kept !== message()
      ? `“${kept.split(' ').pop()}”까지만 들어갔어요.`
      : lost
        ? '손글씨로 못 쓰는 글자는 빠졌어요.'
        : MESSAGE_HINT;
}

async function generate({ keep = false } = {}) {
  const job = ++state.job;
  const current = () => job === state.job;
  const text = linkText();
  const words = message();
  const { look } = state;
  const fitting = look === 'icons' ? versionFor(text) !== null : fits(text, 5);
  note();
  const problem = !text
    ? '링크를 넣으면 QR을 그려 드려요.'
    : fitting
      ? ''
      : look === 'doodle' && versionFor(text)
        ? '링크가 길어서 손그림으로는 안 돼요. 모양을 ‘아이콘 격자’로 바꿔 보세요.'
        : '링크가 길어서 그릴 수 없어요. 더 짧은 링크를 넣어 주세요.';
  $('link').setAttribute('aria-invalid', String(!!problem && !!text));
  $('shuffle').disabled = !!problem;
  // A code for the old link must not be downloadable once the link has changed.
  if (keep && state.shown) state.past.push(state.shown);
  else state.past = [];
  if (problem) {
    setWorking(false);
    show(null);
    status('wait', '아직 QR이 없어요');
    apologise(problem, text ? 'snail' : 'letter');
    return;
  }
  if (keep) slideOff(-1);
  stopScene();
  setWorking(true);
  pile();
  allowSaving(false);
  $('back').disabled = $('replay').disabled = true;
  status('wait', 'QR을 그리는 중…');
  const key = JSON.stringify([text, words, look]);
  const next = state.next;
  state.next = null;
  if (next && next.key !== key) next.live = false;
  if (next?.live) hurry();
  const art = (next?.live && (await next.art)) || (await draw(text, words, look, FIRST_MS[look], current));
  if (!current()) {
    if (keep) state.past = state.past.filter((e) => e !== state.shown);
    return;
  }
  setWorking(false);
  show(art && { art, text });
  // Start on the next one while this one is being looked at.
  if (art) {
    passed(text);
    if (!calm.matches) playScene();
    const ahead = (state.next = { key, live: true });
    ahead.art = draw(text, words, look, NEXT_MS[look], () => ahead.live);
  } else {
    status('fail', '스캔이 잘 안 돼요');
    apologise('이번에는 스캔이 잘되는 QR을 못 찾았어요. ‘다시 그리기’를 누르거나 문구를 더 짧게 해 보세요.', 'ghost');
  }
}

// ---- Controls ------------------------------------------------------------

let timer = 0;
const typing = () => {
  state.job++; // drop whatever is being drawn for the old text
  if (state.next) state.next.live = false;
  clearTimeout(timer);
  allowSaving(false);
  $('back').disabled = $('replay').disabled = true;
  stopScene();
  if (linkText()) {
    setWorking(true);
    status('wait', 'QR을 그리는 중…');
    timer = setTimeout(generate, 350);
  } else generate();
};
for (const id of ['link', 'message']) {
  $(id).addEventListener('input', typing);
  // Done on a phone keyboard: put it away.
  $(id).addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) $(id).blur();
  });
}
for (const button of document.querySelectorAll('[data-clears]'))
  button.addEventListener('click', () => {
    const field = $(button.dataset.clears);
    field.value = '';
    field.focus();
    typing();
  });
for (const chip of document.querySelectorAll('#presets .chip'))
  chip.addEventListener('click', () => {
    $('link').value = chip.dataset.link;
    if (chip.dataset.caption) {
      $('captionText').value = chip.dataset.caption;
      drawCaption();
      repack();
    }
    typing();
  });
$('shuffle').addEventListener('click', () => {
  if (!working) generate({ keep: state.shown?.text === linkText() });
});
$('back').addEventListener('click', () => {
  slideOff(1);
  show(state.past.pop());
  useLook(state.shown.art.style ?? 'doodle');
  recolour();
});

// ---- Doodle or Icons -----------------------------------------------------

function useLook(look) {
  state.look = document.documentElement.dataset.look = look;
  document.querySelector(`#looks input[value=${look}]`).checked = true;
  note();
}
const LOOP = 'M84 5C52-1 8 4 4 21 1 38 40 42 70 39 98 36 107 24 101 14 95 5 78 3 62 5';
for (const look of ['doodle', 'icons']) {
  const label = document.createElement('label');
  const input = Object.assign(document.createElement('input'), {
    type: 'radio',
    name: 'look',
    value: look,
    checked: look === state.look,
  });
  const word = document.createElement('span');
  word.className = 'name';
  word.textContent = LOOKS[look];
  label.append(input, word);
  label.insertAdjacentHTML(
    'beforeend',
    `<svg class="ring" viewBox="0 0 106 44" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="${LOOP}"/></svg>`,
  );
  $('looks').append(label);
}
// The page in the other style stays underneath, one tap on Back away.
$('looks').addEventListener('change', (e) => {
  useLook(e.target.value);
  generate({ keep: !working && state.shown?.text === linkText() });
});

/** Same drawing, other ink: checked again before it can be downloaded. */
async function recolour() {
  const entry = state.shown;
  if (!entry || working) return;
  const job = ++state.job;
  show(entry);
  drawCaption();
  allowSaving(false);
  const ok = await scans(entry.art, state.ink, entry.text);
  if (job !== state.job) return;
  allowSaving(ok);
  if (ok) passed(entry.text);
  else status('fail', '이 잉크로는 안 읽혀요', '다른 잉크를 고르거나 다시 그려 보세요.');
}
const SCRIBBLES = [
  'M13 27Q20 14 24 15T21 32Q30 14 33 16T31 33Q39 18 43 19',
  'M13 18Q23 14 44 17 28 21 14 25 30 23 44 26 30 29 16 33',
  'M14 31Q19 13 23 16T25 32Q30 14 34 16T36 32Q39 24 43 17',
  'M43 17Q30 14 15 19 30 19 42 24 28 24 15 29 30 29 41 32',
  'M13 21Q21 13 23 20T18 32Q32 12 34 20T30 32Q38 24 43 22',
];
const RING = 'M44 8C28-1 5 4 3 22 1 42 26 47 42 41 60 34 57 10 34 5';
Object.entries(INKS).forEach(([name, value], i) => {
  const label = document.createElement('label');
  const input = document.createElement('input');
  Object.assign(input, { type: 'radio', name: 'ink', value, checked: value === state.ink, ariaLabel: name });
  label.title = name;
  label.style.setProperty('--c', value);
  label.append(input);
  label.insertAdjacentHTML(
    'beforeend',
    `<svg viewBox="0 0 58 48" aria-hidden="true"><path class="tint" fill="${FILLS[value]}" d="M9 14Q28 5 49 12 53 24 47 36 28 42 10 35 5 24 9 14Z"/><path class="swatch" d="${SCRIBBLES[i]}"/><path class="ring" pathLength="1" d="${RING}"/></svg>`,
  );
  $('inks').append(label);
});
$('inks').addEventListener('change', (e) => {
  state.ink = e.target.value;
  document.documentElement.style.setProperty('--ink', state.ink);
  document.documentElement.style.setProperty('--desk', DESKS[state.ink]);
  document.querySelector('meta[name=theme-color]').content = DESKS[state.ink];
  recolour();
});

// ---- 한글 캡션: PNG 저장 그림 아래에 얹는 제목·안내 문구 --------------------

const CAPTION_FONT = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "맑은 고딕", sans-serif';
const CAPTION_ROOM = PNG_SIZE - 200; // 좌우로 100px씩 숨 쉴 자리
const CAPTION_GAP = 90; // QR 그림(흰 여백 포함) 아래로 띄우는 숨
const CAPTION_FOOT = 130; // 캡션 아래로 남기는 숨
const captionOn = () => $('captionOn').checked;
const captionText = () => $('captionText').value.trim();
const captionLines = (text) => [...text.replace(/\s+/g, ' ').trim()];

/** 캡션을 글자 하나씩 줄 바꿈해 본다. */
function wrapCaption(ctx, text, maxW) {
  const lines = [];
  let line = '';
  for (const ch of captionLines(text)) {
    const next = line + ch;
    if (line && ctx.measureText(next).width > maxW) {
      lines.push(line.trimEnd());
      line = ch === ' ' ? '' : ch;
    } else line = next;
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}

/** 두 줄 안에 들어오는 가장 큰 글자 크기와 줄 나눔. */
function captionLayout(ctx, text) {
  for (const size of [150, 136, 122, 110, 98, 88, 78, 70, 62]) {
    ctx.font = `800 ${size}px ${CAPTION_FONT}`;
    const lines = wrapCaption(ctx, text, CAPTION_ROOM);
    if (lines.length <= 2) return { size, lines, lineHeight: Math.round(size * 1.3) };
  }
  return { size: 62, lines: [text.slice(0, 30)], lineHeight: 80 };
}

/** QR 그림(흰 여백 포함)은 그대로 두고, 그 아래 흰 종이에 캡션을 얹은 카드를 만든다. */
function captionCard(qr, text, ink) {
  const measure = canvas(8).getContext('2d');
  const { size, lines, lineHeight } = captionLayout(measure, text);
  const height = qr.height + CAPTION_GAP + lines.length * lineHeight + CAPTION_FOOT;
  const card = canvas(PNG_SIZE);
  card.height = height;
  const ctx = card.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, PNG_SIZE, height);
  ctx.drawImage(qr, 0, 0);
  ctx.fillStyle = ink;
  ctx.font = `800 ${size}px ${CAPTION_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, PNG_SIZE / 2, qr.height + CAPTION_GAP + lineHeight * (i + 0.5)));
  return card;
}

/** 화면 아래 ‘저장될 모습’ 미리보기. */
function drawCaption() {
  const text = captionText();
  $('captionPreview').hidden = !(captionOn() && text);
  $('captionPreviewText').textContent = text;
  $('captionPreviewText').style.color = state.ink;
}

/** Hands a file over: the share sheet on a phone, where it can go to Photos or straight into a post, a download elsewhere. */
async function save(blob, ext) {
  const name = `qr-${(hostOf(state.shown.text) || 'card').replace(/[^a-z0-9.-]/gi, '')}${captionOn() && captionText() ? '-card' : ''}.${ext}`;
  const file = new File([blob], name, { type: blob.type });
  if (touch.matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  download(file);
}
function download(file) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
$('svg').addEventListener('click', () =>
  save(new Blob([toSVG(state.shown.art, state.ink)], { type: 'image/svg+xml' }), 'svg'),
);
const picture = async () => {
  const qr = await raster(toSVG(state.shown.art, state.ink), PNG_SIZE);
  const caption = captionOn() ? captionText() : '';
  const card = caption ? captionCard(qr, caption, state.ink) : qr;
  return new Promise((done) => {
    card.toBlob(done, 'image/png');
  });
};
$('png').addEventListener('click', async () => save(await picture(), 'png'));
$('replay').addEventListener('click', () => {
  if ($('art').querySelector('canvas')) stopScene();
  else playScene();
});
$('captionOn').addEventListener('change', () => {
  drawCaption();
  repack();
});
$('captionText').addEventListener('input', () => {
  if (captionText() && !captionOn()) $('captionOn').checked = true;
  drawCaption();
  repack();
});
$('captionText').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) $('captionText').blur();
});

// ---- Share ---------------------------------------------------------------

// The picture of the code on show, made ahead because a share sheet only opens straight from a tap.
let parcel = null;
const repack = () => {
  if (savable && state.shown) pack();
};
async function pack() {
  const { shown, ink } = state;
  const caption = captionOn() ? captionText() : '';
  if (!parcel || parcel.art !== shown.art || parcel.ink !== ink || parcel.caption !== caption) {
    const mine = (parcel = { art: shown.art, ink, caption });
    $('share').disabled = true;
    const blob = await picture().catch(() => null);
    if (parcel !== mine) return;
    if (!blob) {
      parcel = null;
      return;
    }
    mine.file = new File([blob], 'qr-card.png', { type: 'image/png' });
  }
  $('share').disabled = !parcel.file || $('png').disabled;
}
$('share').addEventListener('click', async () => {
  const file = parcel?.file;
  if (!file) return;
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  download(file);
  $('saveNote').textContent = '그림을 저장했어요.';
});

// ---- Video ---------------------------------------------------------------

const videoLabel = (name = how?.ext === 'webm' ? 'WebM' : 'MP4', sub = '그려지는 영상') => {
  $('videoName').textContent = name;
  $('videoSub').textContent = sub;
};
function dropVideo() {
  if (state.video) state.video.live = false;
  state.video = null;
  $('video').style.setProperty('--done', 0);
  $('saveNote').textContent = '';
  delete $('video').dataset.ready;
  videoLabel();
}
const megabytes = (blob) => `${(blob.size / 1e6).toFixed(1)} MB`;

$('video').addEventListener('click', async () => {
  if (state.video?.blob) {
    save(state.video.blob, how.ext);
    return;
  }
  if (state.video) return;
  const job = (state.video = { live: true });
  const { art, text } = state.shown;
  const wanted = () => job.live;
  stopScene();
  videoLabel(undefined, '그리는 중 0%');
  await new Promise((painted) => {
    setTimeout(painted, 30);
  });
  try {
    const finished = await raster(toSVG(art, state.ink), SIDE);
    if (!reads(finished, modulesOf(art), text)) throw new Error('the last frame does not scan');
    const blob = await film(
      how,
      art,
      finished,
      (done) => {
        if (job.live) {
          $('video').style.setProperty('--done', done);
          $('videoSub').textContent = `그리는 중 ${Math.floor(done * 100)}%`;
        }
      },
      wanted,
    );
    if (!job.live || !blob) return;
    job.blob = blob;
    $('video').style.setProperty('--done', 0);
    // A share sheet only opens from a tap, and by now the first one is too long ago.
    const asks =
      touch.matches && navigator.canShare?.({ files: [new File([blob], `video.${how.ext}`, { type: blob.type })] });
    videoLabel(undefined, asks ? '눌러서 저장' : '그려지는 영상');
    $('video').toggleAttribute('data-ready', !!asks);
    $('saveNote').textContent =
      `${asks ? '준비됐어요' : '저장했어요'}: ${SIDE} × ${SIDE}, ${megabytes(blob)}.${how.ext === 'mp4' ? '' : ' WebM은 일부 아이폰·X에서 안 열릴 수 있어요.'}`;
    if (!asks) save(blob, how.ext);
  } catch (e) {
    if (!job.live) return;
    console.error(e);
    dropVideo();
    $('saveNote').textContent = '이 브라우저에서는 영상을 만들 수 없어요. 그림(PNG·SVG) 저장은 그대로 돼요.';
  }
});
method().then((found) => {
  how = found;
  videoLabel();
  $('video').hidden = !how;
  if (state.shown && !working) allowSaving(true);
});

useLook('doodle');
drawCaption();
generate();
