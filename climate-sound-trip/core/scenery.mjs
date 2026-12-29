/* 기후별 지형 실루엣(SVG). 색은 화면이 시각에 맞춰 --far·--mid·--near·--extra·--glow로 정한다.
   사진을 불러오지 못했을 때의 대체 그림으로도 쓴다. */
const N = v => Math.round(v * 10) / 10;
const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const close = d => `${d}V620H-20Z`;

/* 능선: 여러 주기의 물결을 더한 선 */
function ridge (y, amps, shift = 0, step = 16) {
  let d = '';
  for (let x = -20; x <= 1620; x += step) d += `${d ? 'L' : 'M'}${x} ${N(y - amps.reduce((s, [a, len, p]) => s + a * Math.sin(x / len + p + shift), 0))}`;
  return close(d);
}
/* 산: [가운데, 높이, 너비] 봉우리를 이어 붙인다 */
function peaks (base, list, rough = 0, seed = 5) {
  const r = rng(seed); let d = '';
  for (let x = -20; x <= 1620; x += 10) {
    const y = Math.max(0, ...list.map(([c, h, w]) => h * Math.max(0, 1 - Math.abs(x - c) / w)));
    d += `${d ? 'L' : 'M'}${x} ${N(base - y - (y > 6 ? (r() - .5) * rough : 0))}`;
  }
  return close(d);
}
const domes = (base, list) => { let d = ''; for (let x = -20; x <= 1620; x += 14) d += `${d ? 'L' : 'M'}${x} ${N(base - list.reduce((s, [c, h, w]) => s + h * Math.exp(-(((x - c) / w) ** 2)), 0))}`; return close(d); };
/* 숲: 둥근 나무갓을 이어 붙인 윤곽 */
function canopy (y, size, seed) {
  const r = rng(seed); let d = `M-20 ${y}`, x = -20;
  while (x < 1620) { const w = size * (.6 + r() * .9), k = w * (.42 + r() * .22), dy = (r() - .5) * size * .32; d += `a${N(w / 2)} ${N(k)} 0 0 1 ${N(w)} ${N(dy)}`; x += w; if (r() > .55) d += `v${N(-dy)}`; }
  return close(d);
}
const P = (cls, d, more = '') => `<path class="${cls}" d="${d}"${more}/>`;
const E = (cls, x, y, rx, ry) => `<ellipse class="${cls}" cx="${N(x)}" cy="${N(y)}" rx="${N(rx)}" ry="${N(ry)}"/>`;

function tallTree (x, y, s, cls) {
  return `<g transform="translate(${x} ${y}) scale(${s})">` + P(cls, 'M-5 0C-3 -60 -4 -120 -3 -170H4C5 -120 4 -60 8 0Z')
    + P(cls, 'M-74 -160C-78 -186 -44 -196 -36 -204C-20 -226 22 -226 34 -206C54 -202 82 -186 74 -162C52 -148 30 -156 14 -150C-6 -144 -40 -146 -74 -160Z') + '</g>';
}
function palm (x, y, s, cls) {
  const leaf = [[-62, -14, -30, -46], [-50, 24, -34, -22], [-26, 44, -22, -4], [62, -12, 30, -46], [50, 26, 34, -20], [24, 46, 22, -4], [-34, -44, -20, -44], [36, -42, 20, -44]]
    .map(([a, b, c, e]) => `M0 -150Q${c} ${-150 + e} ${a} ${-150 + b}Q${N(c * .55)} ${-150 + e * .3} 0 -150Z`).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})">` + P(cls, 'M-4 0C2 -50 -6 -100 -2 -150H3C1 -100 8 -50 5 0Z') + P(cls, leaf) + '</g>';
}
function acacia (x, y, s, cls) {
  return `<g transform="translate(${x} ${y}) scale(${s})">`
    + P(cls, 'M-6 0C-3 -30 -4 -48 -6 -62C-22 -84 -46 -98 -66 -112L-62 -115C-42 -104 -20 -92 -4 -78C-4 -96 -10 -112 -16 -122L-11 -124C-3 -112 1 -98 2 -80C16 -96 38 -108 60 -118L63 -114C42 -100 20 -86 7 -64C5 -46 6 -28 9 0Z')
    + P(cls, 'M-112 -112C-104 -128 -72 -130 -52 -136C-28 -146 30 -146 52 -136C76 -132 108 -128 114 -112C92 -106 66 -110 40 -108C14 -112 -14 -106 -40 -110C-66 -106 -92 -106 -112 -112Z') + '</g>';
}
function grass (y, seed, cls, n = 120, tall = 30) {
  const r = rng(seed); let d = '';
  for (let i = 0; i < n; i++) { const x = r() * 1640 - 20, h = tall * (.4 + r() * .8), b = (r() - .5) * 16; d += `M${N(x - 2)} ${y + 6}Q${N(x + b * .3)} ${N(y - h * .5)} ${N(x + b)} ${N(y - h)}Q${N(x + b * .3 + 3)} ${N(y - h * .4)} ${N(x + 3)} ${y + 6}Z`; }
  return P(cls, d);
}
function olive (x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})">` + P('near', 'M-8 0C-2 -20 -14 -34 -6 -52L4 -50C2 -36 14 -22 10 0Z')
    + P('extra', 'M-58 -58C-66 -78 -46 -92 -36 -92C-30 -112 -4 -118 8 -108C26 -116 48 -102 46 -86C64 -80 62 -58 48 -52C36 -40 14 -48 2 -46C-14 -40 -44 -42 -58 -58Z') + '</g>';
}
/* 하얀 집과 파란 지붕 */
const house = (x, y, w, h, win = 1) => `<rect class="white" x="${x}" y="${y - h}" width="${w}" height="${h}" rx="3"/>` + (win ? `<rect class="glow" x="${x + w * .36}" y="${y - h * .62}" width="${N(w * .2)}" height="${N(h * .34)}" rx="2"/>` : '');
const dome = (x, y, r) => `<rect class="white" x="${x - r}" y="${y - r * .9}" width="${r * 2}" height="${r}"/><path class="blue" d="M${x - r} ${y - r * .85}a${r} ${r} 0 0 1 ${r * 2} 0Z"/><path class="white" d="M${x - 1.2} ${N(y - r * 1.85 - 11)}h2.4v12h-2.4zM${x - 4} ${N(y - r * 1.85 - 7)}h8v2h-8z"/>`;
/* 기둥 위에 띄운 집 */
const stilt = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="near" d="M-30 0V-12h4V0zM-2 0V-12h4V0zM26 0V-12h4V0z"/><path fill="${c}" class="cabin" d="M-34 -11V-42H34V-11Z"/><path class="roof" d="M-40 -40L0 -66L40 -40Z"/><rect class="glow" x="-20" y="-34" width="12" height="12"/><rect class="glow" x="8" y="-34" width="12" height="12"/></g>`;
const dolmen = (x, y, s) => `<g class="near2" transform="translate(${x} ${y}) scale(${s})"><path d="M-52 0L-46 -34L-24 -36L-20 0ZM22 0L26 -35L48 -33L54 0Z"/><path d="M-84 -34C-80 -56 -46 -66 -8 -66C40 -68 82 -58 88 -40C84 -30 40 -32 4 -31C-30 -30 -74 -26 -84 -34Z"/></g>`;

/* 각 지역: 색(여름/겨울 등), 지평선 y, 물 y, 그림 */
export const SCENES = {
  manaus: {
    hz: 380, colors: { all: ['#4f8a6a', '#2c6a49', '#123f2b', '#1b5237'] },
    draw: () => P('far', canopy(392, 74, 11)) + P('mid', canopy(440, 104, 23)) + tallTree(470, 460, 1.12, 'mid') + tallTree(1130, 470, 1.3, 'mid') + tallTree(780, 446, .78, 'mid')
      + palm(640, 520, 1.1, 'extra') + palm(1000, 530, 1.34, 'extra') + palm(330, 540, 1.3, 'extra') + palm(1330, 540, 1.2, 'extra') + P('near', canopy(516, 140, 37))
  },
  serengeti: {
    hz: 398, colors: { wet: ['#7f9f74', '#6f9a4e', '#33552a', '#4a7434'], dry: ['#b59a6b', '#c9a253', '#6e4f24', '#99742f'] },
    draw: () => P('far', domes(404, [[260, 44, 150], [620, 26, 190], [1180, 58, 170], [1460, 40, 150]])) + P('mid', ridge(418, [[4, 170, 0], [3, 61, 1]]))
      + acacia(540, 428, .42, 'near') + acacia(860, 424, .3, 'near') + acacia(1240, 430, .46, 'near') + acacia(250, 430, .36, 'near')
      + P('extra', ridge(468, [[7, 210, 2], [4, 70, .5]])) + acacia(1000, 500, 1.18, 'near') + acacia(400, 500, .82, 'near') + acacia(1470, 496, .9, 'near')
      + P('near', ridge(520, [[6, 190, 1], [4, 60, 2]])) + grass(522, 17, 'near', 170, 34)
  },
  sahara: {
    hz: 404, colors: { all: ['#dfae6c', '#d3934c', '#9a5b28', '#b87437'] },
    draw: () => P('far', 'M-20 410C120 396 210 356 330 352C420 360 520 398 640 402C780 398 900 340 1040 332C1160 342 1290 396 1420 398C1510 392 1570 378 1620 374V620H-20Z')
      + P('mid', 'M-20 470C100 462 250 420 380 380C500 420 640 470 760 470C900 462 1040 430 1190 384C1330 430 1480 470 1620 462V620H-20Z')
      + P('extra', 'M380 380C440 420 430 470 340 520C500 540 700 520 760 470C640 470 500 420 380 380ZM1190 384C1260 430 1240 480 1140 530C1300 545 1500 520 1620 462C1480 470 1330 430 1190 384Z')
      + P('near', 'M-20 560C160 556 330 500 560 452C760 500 900 552 1100 560C1300 556 1450 530 1620 500V620H-20Z')
      + P('extra', 'M560 452C640 506 600 556 480 620H1180L1100 560C900 552 760 500 560 452Z', ' opacity=".55"')
  },
  santorini: {
    hz: 372, sea: 372, ground: 560, colors: { summer: ['#8193a8', '#2f78a8', '#6d5a3e', '#7f8f5a'], winter: ['#7a8a99', '#3f6d8c', '#4f5a36', '#6b8450'] },
    draw: () => P('far', 'M120 374C180 356 260 350 340 352C420 340 480 356 560 374Z') + '<rect class="mid" x="-20" y="371" width="1660" height="249"/>'
      + P('cliff', 'M1620 252C1520 246 1440 262 1350 262C1240 268 1130 276 1040 296C980 306 930 322 900 342C880 360 868 380 850 402C834 424 800 440 790 470L1620 620Z')
      + P('cliff2', 'M1620 330C1500 336 1390 330 1280 344C1160 350 1050 370 960 384C910 392 870 410 830 446L1620 560Z')
      + house(912, 340, 34, 24) + house(944, 330, 40, 28) + house(986, 318, 34, 26) + house(1016, 312, 46, 32) + house(1064, 300, 38, 28) + house(1104, 294, 44, 34) + house(1150, 286, 40, 30) + house(1192, 282, 48, 36) + house(1244, 276, 40, 28) + house(1288, 272, 46, 34) + house(1338, 268, 40, 28) + house(1384, 268, 46, 32)
      + dome(966, 306, 17) + dome(1088, 272, 21) + dome(1222, 252, 18) + house(930, 366, 30, 22) + house(972, 352, 36, 24) + house(1040, 338, 34, 24) + house(1090, 330, 40, 26) + house(1160, 320, 36, 24)
      + P('near', 'M-20 520C160 486 330 492 500 522C640 548 760 560 900 566C1140 570 1380 540 1620 552V620H-20Z')
      + olive(330, 512, 1.02) + olive(500, 540, .86) + olive(170, 508, .78) + olive(640, 562, 1.08) + olive(1120, 576, .9) + olive(1330, 566, 1.05)
  },
  svalbard: {
    hz: 400, sea: 446, ground: 520, colors: { summer: ['#7d8b98', '#6e6a5e', '#4c5230', '#8c8f7c'], winter: ['#6d82a6', '#7f97bd', '#8ea4c6', '#5f7499'] },
    draw: season => P('far', peaks(410, [[120, 150, 240], [360, 190, 220], [600, 130, 200], [840, 210, 260], [1110, 160, 210], [1330, 220, 240], [1540, 150, 200]], 9, 3))
      + P('snow', season === 'winter'
        ? 'M360 220L240 330L300 312L340 350L392 306L440 340L480 330ZM840 200L700 330L772 300L816 352L870 296L920 340L990 322ZM1330 190L1210 320L1268 296L1320 342L1372 290L1430 330L1450 310Z'
        : 'M360 220L318 262L342 258L362 280L384 254L402 262ZM840 200L792 246L820 240L842 270L864 240L892 250ZM1330 190L1284 240L1312 232L1332 262L1354 232L1380 244Z')
      + P('ice', 'M980 410C1010 350 1040 330 1068 296C1100 322 1160 330 1190 410Z')
      + P('mid', peaks(456, [[60, 116, 300], [430, 70, 260], [1500, 120, 330], [1200, 44, 220]], 6, 9)) + '<rect class="water" x="-20" y="446" width="1660" height="90"/>'
      + P('near', ridge(520, [[9, 240, .4], [4, 77, 1]])) + stilt(610, 524, .82, '#b5533c') + stilt(700, 520, .9, '#d19a3f') + stilt(800, 519, .96, '#3f7f86') + stilt(902, 522, .9, '#b5533c') + stilt(990, 527, .82, '#7a8f4e')
  },
  hwasun: {
    hz: 392, colors: { summer: ['#7fa3a0', '#4c7f66', '#2c5a35', '#5f9a4a'], winter: ['#93a3b0', '#7d8375', '#6b5c42', '#a8946a'] },
    draw: () => P('far2', domes(396, [[180, 96, 230], [560, 128, 260], [980, 168, 300], [1400, 112, 260]])) + P('far', domes(414, [[40, 104, 220], [400, 92, 210], [760, 84, 190], [1180, 120, 240], [1560, 118, 220]]))
      + P('mid', domes(446, [[200, 78, 210], [620, 48, 180], [1040, 62, 200], [1420, 90, 230]])) + P('extra', 'M-20 476C260 462 520 470 800 466C1080 462 1340 470 1620 460V620H-20Z')
      + '<path class="paddy" d="M-20 500C300 486 560 494 860 488C1120 484 1380 490 1620 482M-20 534C300 516 600 526 900 518C1180 512 1400 520 1620 512M260 470L40 620M520 468L420 620M800 466L820 620M1080 465L1230 620M1340 466L1580 620"/>'
      + P('near', 'M-20 572C240 548 420 566 640 566C860 560 1060 548 1240 556C1400 562 1520 548 1620 544V620H-20Z') + dolmen(930, 562, 1.05) + dolmen(640, 572, .62) + dolmen(1240, 560, .7)
  }
};

export const scenery = (id, season) => `<svg viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${SCENES[id].draw(season)}</svg>`;
