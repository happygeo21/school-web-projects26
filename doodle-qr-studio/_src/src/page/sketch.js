// The site's own hand: labels lettered with the pen that draws the codes, and the pencil roughs shown while a page is being worked out.

const { bounds, mapped, moved, round2 } = require('../engine/common.js');
const { parse } = require('../engine/ink.js');
const { DOODLES } = require('../engine/doodle-art.js');
const { ICONS } = require('../engine/icon-art.js');
const { lettering, QUIET } = require('../engine/doodle-svg.js');
const { fitMessage } = require('../engine/icon-page.js');

const N = 29; // the usual page, in modules
const SPEED = 42; // of the pencil, in modules a second
const LIFT = 0.05; // seconds between strokes
const IDEAS = Object.keys(DOODLES);

/** `word` in the pen's handwriting, `unit` pixels to the module, sitting on the text baseline. */
function hand(word, unit) {
  const box = document.createElement('span');
  box.innerHTML = lettering(word);
  const svg = box.firstChild;
  const [, y, w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
  svg.setAttribute('width', round2(w * unit));
  svg.setAttribute('height', round2(h * unit));
  svg.style.verticalAlign = `${round2(-(h + y) * unit)}px`;
  return svg;
}

const lineOf = ({ pts, closed }) =>
  `M${pts.map(([x, y]) => `${round2(x)} ${round2(y)}`).join('L')}${pts.length === 1 ? 'h.01' : ''}${closed ? 'Z' : ''}`;
const lengthOf = ({ pts }) =>
  pts.reduce((sum, [x, y], i) => sum + (i ? Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]) : 0), 0);
/** Moves and scales strokes to sit in the middle of a box. */
function fit(strokes, [x, y, w, h], most) {
  const b = bounds(strokes);
  const k = Math.min(most, w / b.w, h / b.h);
  const dx = x + (w - b.w * k) / 2 - b.x0 * k;
  const dy = y + (h - b.h * k) / 2 - b.y0 * k;
  return mapped(strokes, ([u, v]) => [u * k + dx, v * k + dy]);
}

/** The strokes of a doodle picked at random, not one of `seen`. */
function idea(seen) {
  const fresh = IDEAS.filter((name) => !seen.includes(name));
  const name = fresh[Math.floor(Math.random() * fresh.length)];
  return { name, strokes: parse(DOODLES[name].looks[0].ink) };
}
/** The two squares of a finder, its top left corner at (x, y). */
const corner = (x, y) =>
  moved(
    ['0,0! 7,.1! 6.9,7! .1,6.9! 0,-.3', '2.1,2! 5,2.1! 4.9,5! 2,4.9! 2.1,1.8'].flatMap((path) => parse(path)),
    x,
    y,
  );
/** Finders for a page of `size` modules. */
const corners = (size) => [corner(0, 0), corner(size - 7, 0), corner(0, size - 7)];

const markup = (strokes) => {
  let clock = 0;
  const paths = strokes.map((s) => {
    const time = Math.max(0.08, lengthOf(s) / SPEED);
    const at = clock;
    clock += time + LIFT;
    return `<path pathLength="1" d="${lineOf(s)}" style="animation-duration:${round2(time)}s;animation-delay:${round2(at)}s"/>`;
  });
  return { html: paths.join(''), seconds: clock };
};

/** Breaks the message into lines that fit the page. */
function wrap(message) {
  const lines = [''];
  for (const word of message.split(' ')) {
    const last = lines[lines.length - 1];
    if (last && last.length + word.length > 13) lines.push(word);
    else lines[lines.length - 1] = `${last} ${word}`.trim();
  }
  return lines.slice(0, 3);
}

const shuffled = (list) =>
  list
    .map((v) => [Math.random(), v])
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);

const wait = (seconds) =>
  new Promise((done) => {
    setTimeout(done, seconds * 1000);
  });

let running = 0;

/** An empty sheet in `host`. Its `current()` turns false when another sketch starts or this one is stopped. */
function blankSheet(host) {
  const run = ++running;
  host.innerHTML = `<svg viewBox="${-QUIET} ${-QUIET} ${N + QUIET * 2} ${N + QUIET * 2}"></svg>`;
  host.classList.remove('done');
  const svg = host.firstChild;
  return {
    current: () => run === running,
    add: (html) => svg.insertAdjacentHTML('beforeend', html),
    pencil(strokes) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const { html, seconds } = markup(strokes);
      g.innerHTML = html;
      svg.append(g);
      return { g, seconds };
    },
    async rub(g) {
      g.classList.add('rubbed');
      await wait(0.2);
      g.remove();
    },
  };
}

/** Line number `i` of the message, no taller than `high`, centred on `middle` and sitting on `baseline`. */
function writing(line, i, high, [middle, baseline]) {
  const box = document.createElement('span');
  box.innerHTML = lettering(line);
  const [x, , w] = box.firstChild.getAttribute('viewBox').split(' ').map(Number);
  const k = Math.min(0.8, (N - 1) / w, high / 5.5);
  // Each stroke is its own path, so the letters come one after another.
  const strokes = box.querySelector('path').getAttribute('d').split(/(?=M)/);
  const paths = strokes.map(
    (d, j) =>
      `<path pathLength="1" d="${d}" style="animation-duration:.1s;animation-delay:${round2(j * 0.07 + i * 0.6)}s"/>`,
  );
  return `<g transform="translate(${round2(middle - (w * k) / 2 - x * k)} ${round2(baseline)}) scale(${round2(k)})" stroke-width="${round2(0.34 / k)}">${paths.join('')}</g>`;
}
const lineHeight = (lines) => Math.min(3.4, 9.5 / lines.length);

// ---- The rough of a Doodle page ------------------------------------------

// Where doodles are tried out: above the words, below them, and in the last corner. [x, y, width, height]
const SPOTS = [
  [9, 0, 11, 8.5],
  [9, 20.5, 10.5, 8.5],
  [21, 20.5, 8, 8.5],
];

async function sketchDoodles({ current, add, pencil, rub }, message, still) {
  const lines = wrap(message);
  const high = lineHeight(lines);
  const words = lines
    .map((line, i) => writing(line, i, high, [N / 2, 14.5 + (i - (lines.length - 1) / 2) * high + 1.2]))
    .join('');
  const seen = [];
  const sketch = (spot) => {
    const { name, strokes } = idea(seen);
    seen.push(name);
    if (seen.length > 12) seen.shift();
    return pencil(fit(strokes, spot, 1.15));
  };

  if (still) {
    corners(N).forEach(pencil);
    add(words);
    SPOTS.forEach(sketch);
    return;
  }
  for (const finder of corners(N)) {
    await wait(pencil(finder).seconds * 0.55);
    if (!current()) return;
  }
  add(words);
  await wait(0.5);
  const drawn = [];
  for (let i = 0; current(); i++) {
    const at = i % SPOTS.length;
    if (drawn[at]) {
      await rub(drawn[at]);
      if (!current()) return;
    }
    const { g, seconds } = sketch(SPOTS[at]);
    drawn[at] = g;
    await wait(seconds + 0.25);
  }
}

// ---- The rough of an Icons page ------------------------------------------

// The same grid of 5 x 5 cells as the real page, on paper N wide. Three cells are under the finders.
const GRID = 57;
const SHRINK = N / GRID;
const CELLS = Array.from({ length: 25 }, (_, i) => i).filter((i) => ![0, 4, 20].includes(i));
const rowOf = (cell) => Math.floor(cell / 5);
const middleOf = (cell) => [(6.5 + 11 * (cell % 5)) * SHRINK, (6.5 + 11 * rowOf(cell)) * SHRINK];

function icon(name, cell) {
  const [x, y] = middleOf(cell);
  const strokes = ICONS[name].split('/').flatMap((path) => parse(path.trim().replace(/^[#*~]/, '')));
  return mapped(strokes, ([u, v]) => [x + u * SHRINK * 0.94, y + v * SHRINK * 0.94]);
}

async function sketchIcons({ current, add, pencil, rub }, message, still) {
  const lines = fitMessage(message, 10).lines.map(({ text }) => text);
  const beside = message.length < 4; // a short greeting goes beside the first corner, a longer one along a row or two
  const words = lines
    .map((line, i) =>
      writing(line, i, lineHeight(lines), [
        beside ? middleOf(1)[0] : N / 2,
        middleOf(beside ? 1 : i ? 15 : 5)[1] + 0.8,
      ]),
    )
    .join('');
  const free = (cell) => (beside ? cell !== 1 : rowOf(cell) !== 1) && (lines.length < 2 || rowOf(cell) !== 3);
  const cells = shuffled(CELLS.filter(free));
  const names = shuffled(Object.keys(ICONS));

  for (const finder of corners(GRID)) pencil(mapped(finder, ([u, v]) => [u * SHRINK, v * SHRINK]));
  add(words);
  if (still) {
    cells.forEach((cell, i) => pencil(icon(names[i], cell)));
    return;
  }
  const drawn = new Map();
  for (let i = 0; current(); i++) {
    const cell = cells[i % cells.length];
    if (drawn.has(cell)) {
      await rub(drawn.get(cell));
      if (!current()) return;
    }
    const { g, seconds } = pencil(icon(names[i % names.length], cell));
    drawn.set(cell, g);
    await wait(Math.min(0.22, seconds));
  }
}

/** Roughs out a page in `host`, trying one drawing after another until stop(). A `still` one is there at once. */
function start(host, message, still, look) {
  return (look === 'icons' ? sketchIcons : sketchDoodles)(blankSheet(host), message, still);
}

/** The pencil lines fade as the marker goes over them. */
function stop(host) {
  running++;
  host.classList.add('done');
}

/** A doodle on its own, for messages. */
function doodle(name) {
  const strokes = fit(parse(DOODLES[name].looks[0].ink), [0, 0, 10, 10], 9);
  return `<svg viewBox="-.5 -.5 11 11" aria-hidden="true">${strokes.map((s) => `<path d="${lineOf(s)}"/>`).join('')}</svg>`;
}

module.exports = { hand, start, stop, doodle };
