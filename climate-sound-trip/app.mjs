import { REGIONS, ORDER, BASE, GROUPS, ZONES, OFTEN, clock, wrap, now, daily, story, seasonIds, seasonOf, firstSeason, solar, weather, compare, signed, degrees, makeQuiz, zone, position, animalsAt, wildlife, pickAnimal, pause, WHEN } from './core/model.mjs';
import { skyColors, gradient, colorAt, luminance, cloudColors, mix, css, drawBack, drawFront } from './core/sky.mjs';
import { SCENES, scenery } from './core/scenery.mjs';
import { createSound, soundNames } from './core/sound.mjs';
import { chart, minuteAt, worldMap } from './core/chart.mjs';
import { MEDIA } from './data/media.mjs';

const $ = id => document.getElementById(id), body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 900px)');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const icon = id => `<svg><use href="#${id}"/></svg>`;
const sound = createSound();

/* 자판의 숫자 줄 열두 글쇠가 지역 순서와 같다 */
const KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'], CAPS = [...'1234567890-='];

const S = {
  id: 'manaus', minute: 6 * 60 + 20, playing: false, compare: false, present: false, black: false, tab: 'climate', group: '전체', wild: true, often: 'normal',
  seasons: Object.fromEntries(ORDER.map(id => [id, firstSeason(id)])), quiz: null
};
let ref = 'summer', geo = {}, live = {}, flash = 0, flashAt = 0, last = 0, drawn = 0, shownKey = '', wasPlaying = false, wildAt = 0;

const season = (id = S.id) => seasonOf(id, S.seasons[id]);
/* 화면 숫자: 재생 중에는 10분 단위로 바꿔 깜빡이지 않게 한다 */
const shown = () => (S.playing ? Math.floor(S.minute / 10) * 10 : Math.floor(S.minute));

/* ---------- 풍경 ---------- */
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
function buildScene () {
  $('scene').innerHTML = scenery(S.id, S.seasons[S.id]); layout();
  const stops = [];
  for (let m = 0; m <= 1440; m += 30) {
    const s = season(), c = skyColors(S.id, solar(REGIONS[S.id], s, m).alt, weather(s, m));
    stops.push(`${css(mix(c.mid, c.low, .35))} ${(m / 14.4).toFixed(1)}%`);
  }
  $('band').style.background = `linear-gradient(90deg, ${stops.join(',')})`;
}
function layout () {
  const dock = S.present ? 0 : $('dock').offsetHeight;
  document.documentElement.style.setProperty('--dock', dock + 'px');
  const box = $('scene').getBoundingClientRect(), k = Math.max(box.width / 1600, box.height / 600), y = v => box.bottom - (600 - v) * k, sc = SCENES[S.id];
  const hero = $('hero').getBoundingClientRect(), side = wide.matches, open = body.classList.contains('panel-open') && side && !S.present;
  const horizon = y(sc.hz);
  geo = {
    horizon, dock, north: REGIONS[S.id].lat < -23.5, sea: sc.sea ? y(sc.sea) : 0, ground: sc.ground ? y(sc.ground) : 0,
    ceiling: side ? innerHeight * .15 : Math.min(horizon - 40, Math.max(hero.bottom + 34, horizon * .3)),
    left: side ? Math.max(hero.right, innerWidth * .4) : innerWidth * .06, right: innerWidth - (open ? $('panel').offsetWidth + 60 : innerWidth * .06), heroTop: hero.top, heroBottom: hero.bottom
  };
  if (geo.right - geo.left < 160) geo.left = geo.right - 160;
}
function tint () {
  const r = REGIONS[S.id], s = season();
  live.sun = solar(r, s, S.minute); live.wx = weather(s, S.minute); live.sky = skyColors(S.id, live.sun.alt, live.wx);
  const { sky, wx, sun } = live, lit = sky.light, st = $('stage').style, sc = SCENES[S.id].colors[S.seasons[S.id]];
  const shade = (c, haze) => css(mix(mix(mix(c, [9, 14, 30], .82), c, .1 + .9 * lit * (1 - wx.rain * .3)), sky.low, haze * (.45 + .55 * lit)));
  const moonlit = S.id === 'svalbard' && sun.polar === 'night' ? c => mix(c, [58, 82, 132], .5) : c => c;
  const [far, mid, near, extra] = sc.map(hex).map(moonlit);
  const set = (k, v) => st.setProperty('--' + k, v);
  set('far2', shade(far, .62)); set('far', shade(far, .4)); set('mid', shade(mid, .16)); set('extra', shade(extra, .06)); set('near', shade(near, 0));
  set('white', shade([246, 244, 236], .06)); set('blue', shade([38, 98, 172], .04)); set('cliff', shade([134, 96, 76], .16)); set('cliff2', shade([92, 62, 54], .08));
  set('snow', shade([240, 246, 252], .12)); set('water', shade(mix(sky.mid, [40, 74, 104], .5), .2)); set('stone', shade([128, 126, 118], .04)); set('roof', shade([88, 72, 66], .06));
  set('paddy', shade(mix(extra, [255, 255, 235], .28), .06)); set('lit', (.32 + .68 * lit).toFixed(2));
  set('glow', lit < .45 ? '#ffd27a' : shade([70, 84, 100], .05));
  /* 글자색: 글자 뒤 하늘과 구름에서 명암비 5.5:1이 되려면 얼마나 덧칠해야 하는지 두 색으로 계산해, 덜 칠해도 되는 쪽을 쓴다.
     경계에서 오락가락하지 않도록 지금 색에 여유를 준다 */
  const behind = [geo.heroTop, (geo.heroTop + geo.heroBottom) / 2, geo.heroBottom].map(y => colorAt(sky, Math.min(1, y / geo.horizon)));
  if (wx.cloud > .1) behind.push(...cloudColors(sky, wx).map(c => mix(sky.mid, c, .8)));
  const need = (under, text) => { let a = .1; for (const c of behind) while (a < .9) { const b = luminance(mix(c, under, a)); if ((Math.max(b, text) + .05) / (Math.min(b, text) + .05) >= 5.5) break; a += .04; } return a; };
  const veil = { dark: need([255, 255, 255], luminance([11, 24, 38])), light: need([6, 12, 28], luminance([245, 248, 252])) }, prev = body.dataset.ink, other = prev === 'light' ? 'dark' : 'light';
  if (wx.rain > .45) veil.dark += .2;   /* 비가 쏟아질 때는 어두운 하늘을 살리고 밝은 글자를 쓴다 */
  const ink = !prev ? (veil.dark <= veil.light ? 'dark' : 'light') : veil[other] + .08 < veil[prev] ? other : prev;
  if (prev !== ink) body.dataset.ink = ink;
  $('stage').parentElement.style.setProperty('--scrim', css(ink === 'light' ? [6, 12, 28] : [255, 255, 255], veil[ink].toFixed(2)));
}
function draw (ts) {
  const f = { ...live, id: S.id, minute: S.minute, time: ts / 1000, geo, still: calm.matches, flash };
  drawBack($('back'), f); drawFront($('front'), f);
}

/* ---------- 글자와 숫자 ---------- */
function buildRegions () {
  const chip = id => `<button type="button" data-id="${id}" aria-keyshortcuts="${CAPS[ORDER.indexOf(id)]}"><i></i><span>${REGIONS[id].chip || REGIONS[id].name}</span><b></b></button>`;
  $('regions').innerHTML = GROUPS.map(([name, ids]) => `<div class="group" role="group" aria-label="${name}" data-group="${name}" style="--n:${ids.length}"><span aria-hidden="true">${name}</span>${ids.map(chip).join('')}</div>`).join('');
  $('groups').innerHTML = ['전체', ...GROUPS.map(g => g[0])].map(name => `<button type="button" data-group="${name}">${name}</button>`).join('');
  setGroup(S.group);
}
/* 좁은 화면: 기후대 묶음 하나만 보거나 모두 옆으로 밀어 본다 */
function setGroup (name) {
  S.group = name;
  for (const b of $('groups').children) b.setAttribute('aria-pressed', b.dataset.group === name);
  for (const g of $('regions').children) g.classList.toggle('off', name !== '전체' && g.dataset.group !== name);
  $('regions').scrollLeft = 0;
}
function reveal () {
  const b = $('regions').querySelector(`[data-id="${S.id}"]`), row = $('regions'); if (b.parentElement.classList.contains('off')) setGroup('전체');
  const a = b.getBoundingClientRect(), r = row.getBoundingClientRect();
  if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: row.scrollLeft + a.left - r.left - (r.width - a.width) / 2, behavior: calm.matches ? 'instant' : 'smooth' });
}
function buildSeasons () {
  const ids = seasonIds(S.id);
  $('seasons').innerHTML = ids.length > 1 ? ids.map(k => `<button type="button" data-season="${k}" aria-pressed="${k === S.seasons[S.id]}">${REGIONS[S.id].seasons[k].label}</button>`).join('') : '';
  $('seasons').hidden = ids.length < 2;
}
function update (force = false) {
  const m = shown(), r = REGIONS[S.id], s = season(), v = now(S.id, S.seasons[S.id], m), key = [S.id, S.seasons[S.id], m, S.compare, ref, S.present].join();
  if (!force && key === shownKey) return; shownKey = key;
  $('name').textContent = r.name; $('where').textContent = `${r.where}, ${r.climate}(${r.code})`;
  $('clock').textContent = clock(m); $('clock').dateTime = clock(m); $('temp').textContent = degrees(v.temp) + '°C'; $('hum').textContent = `습도 ${v.hum}%`; $('range').textContent = `일교차 ${daily(s).range}°C`;
  $('story').textContent = story(s, m);
  const d = S.compare && S.id !== BASE ? compare(v, now(BASE, ref, m)) : null;
  $('diff').textContent = d ? `화순(${seasonOf(BASE, ref).label})보다 ${signed(d.temp)}°C, 습도 ${signed(d.hum)}%p` : ''; $('extra').classList.toggle('on', !!d);
  const scrub = $('scrub'); if (+scrub.value !== Math.floor(S.minute)) scrub.value = Math.floor(S.minute); scrub.setAttribute('aria-valuetext', `${clock(m)}, ${degrees(v.temp)}도`);
  for (const b of $('regions').querySelectorAll('button')) {
    const id = b.dataset.id, q = season(id), c = skyColors(id, solar(REGIONS[id], q, m).alt, weather(q, m));
    b.setAttribute('aria-pressed', id === S.id); b.firstChild.style.background = gradient(c); b.lastChild.textContent = degrees(now(id, S.seasons[id], m).temp) + '°';
  }
  if (S.tab === 'data') renderData(); else if (S.tab === 'climate') paintThere();
}

const range = (label, v, max, cls = '') => `<span>${label}</span><i class="${cls}" style="width:${(v / max * 100).toFixed(1)}%"></i><b>${v}°C</b>`;
function renderData () {
  const box = $('body'), m = shown(), r = REGIONS[S.id], s = season(), v = now(S.id, S.seasons[S.id], m), base = S.id === BASE, D = daily(s), on = S.compare;
  const other = on && !base ? seasonOf(BASE, ref) : null, max = Math.max(D.range, r.annual, 26), sun = solar(r, s, m);
  let html = `<div class="row"><button type="button" class="act" data-do="compare" aria-pressed="${on}">${base ? '열한 곳과 지금 비교' : '화순과 지금 비교'}</button>`;
  if (other) html += `<span class="pair" role="group" aria-label="비교할 화순의 계절">${seasonIds(BASE).map(k => `<button type="button" data-ref="${k}" aria-pressed="${k === ref}">${REGIONS[BASE].seasons[k].label}</button>`).join('')}</span>`;
  html += '</div>';
  if (on) {
    const rows = base ? ORDER.filter(id => id !== BASE) : [S.id], home = base ? v : now(BASE, ref, m);
    html += `<table id="versus"><thead><tr><th>현지 시각 ${clock(m)}</th><th>기온</th><th>차이</th><th>습도</th><th>차이</th></tr></thead><tbody>`
      + rows.map(id => { const q = now(id, S.seasons[id], m), d = compare(q, home); return `<tr><th>${REGIONS[id].name}</th><td>${degrees(q.temp)}°C</td><td><b>${signed(d.temp)}°C</b></td><td>${q.hum}%</td><td><b>${signed(d.hum)}%p</b></td></tr>`; }).join('')
      + `<tr><th>화순</th><td>${degrees(home.temp)}°C</td><td>기준</td><td>${home.hum}%</td><td>기준</td></tr></tbody></table>`;
  }
  html += `<div class="chart">${chart(s, other, m, [r.name])}</div>`;
  if (other) html += `<p class="legend"><span><i></i>${r.name}</span><span><i class="r"></i>화순 ${other.label}</span></p>`;
  html += `<div class="ranges" id="ranges">${range('일교차', D.range, max)}${range('연교차', r.annual, max, 'y')}</div>`;
  html += `<p class="fine">${sun.polar === 'day' ? '해가 지지 않는 날입니다(백야).' : sun.polar === 'night' ? '해가 뜨지 않는 날입니다(극야).' : `해 뜸 ${clock(sun.rise)}, 해 짐 ${clock(sun.set)}(위도와 날짜로 계산).`} 기온·습도·연교차는 기후 특징을 보여 주려고 만든 교육용 예시값입니다. 비교는 두 곳의 현지 시각을 똑같이 맞춘 것입니다.</p>`;
  const top = box.scrollTop, focus = document.activeElement?.closest?.('#body') ? document.activeElement.dataset : null, sel = focus && (focus.do ? `[data-do="${focus.do}"]` : focus.ref ? `[data-ref="${focus.ref}"]` : '');
  box.innerHTML = html; box.scrollTop = top; if (sel) box.querySelector(sel)?.focus({ preventScroll: true });
}
function renderClimate () {
  const r = REGIONS[S.id], [kind, why] = ZONES[r.code], m = MEDIA[S.id], high = r.code === 'H';
  $('body').innerHTML = `<p class="zone"><b class="code">${r.code}</b><span><b>${kind}</b> <span>(${why})</span></span></p>
<div class="where"><a id="mapLink" href="${m.sky}" ${outside} title="하늘에서 이 곳 보기">${worldMap(r, r.chip || r.name, `세계지도에서 ${r.name}의 위치, ${position(r)}. 누르면 위성 지도가 새 탭에서 열립니다.`)}</a>
<p class="fine" id="mapNote"><i></i>${high ? '저위도 고산 지역과 티베트·안데스 고지대' : r.code + ' 기후'}의 <b>교육용 개략 분포</b>입니다.</p></div>
<p id="spot"><b>${r.name}</b> ${position(r)}</p><p id="there"></p>
<a class="act" id="mapSky" href="${m.sky}" ${outside}><span>하늘에서 이 곳 보기 ↗<small>${m.skyNote}</small></span></a>
<ul>${r.facts.map(f => `<li>${f}</li>`).join('')}</ul><p class="ask">${r.ask}</p>
<section id="fauna" aria-labelledby="faunaTitle"><h3 id="faunaTitle">이 지역에 실제로 사는 동물</h3><p class="fine">${seasonIds(S.id).length > 1 ? season().label + '에 만날 수 있는 동물입니다. ' : ''}소리는 모두 합성음이며, 흉내 내기 어색한 동물은 소리를 넣지 않았습니다.</p>
<ul>${wildlife(S.id, S.seasons[S.id]).map(a => `<li data-key="${a.key}"><i aria-hidden="true">${a.icon}</i><p><b>${a.name}</b> <span class="fine">${a.when === 'any' ? '' : WHEN[a.when] + ', '}${a.silent ? '소리 없음' : '합성음'}${{ farm: ', 가축', nature: ', 자연의 소리' }[a.kind] || ''}</span><br>${a.hint}</p></li>`).join('')}</ul></section>
<p class="fine">${r.note}${r.check ? ` ${r.check === 1 ? '' : r.check + ' '}<b class="check">[교사 대조 필요]</b>` : ''}</p>
<p class="fine">지도 윤곽은 Natural Earth, 분포는 Rubel 외(2016)의 쾨펜 지도를 단순하게 다듬었습니다.${high ? ' 고산(H)은 쾨펜 지도에 없어 서늘한 고지대를 따로 모아 칠했습니다.' : ''}</p>`;
  paintThere();
}
/* 화순과의 시차: 같은 순간의 두 시계 */
function paintThere () {
  const box = $('there'); if (!box) return;
  const z = zone(S.id, S.seasons[S.id]), m = shown(), home = m + z.late * 60, day = home >= 1440 ? '다음 날 ' : home < 0 ? '전날 ' : '';
  box.textContent = (S.id === BASE ? '한국 표준시(UTC+9)를 씁니다.' : `${z.label}${z.dst ? '(서머타임)' : ''}, ${z.gap}.`) + (z.late ? ` 이곳이 ${clock(m)}이면 화순은 ${day}${clock(wrap(home))}입니다.` : '');
}
const outside = 'target="_blank" rel="noopener noreferrer"';
function renderField () {
  const r = REGIONS[S.id], m = MEDIA[S.id], how = x => (x.kind === 'direct' ? `유튜브 영상(${esc(x.channel)})` : `유튜브 검색 결과에서 ${esc(x.channel)} 채널 영상 고르기`);
  const cards = m.photos.map((p, i) => `<figure><div class="shot"><img src="${p.src}" alt="${esc(p.alt)}" width="${p.w}" height="${p.h}" data-photo="${i}" decoding="async"></div>
<figcaption>${p.caption}<span class="fine">사진 ${esc(p.author)}, <a href="${p.licenseUrl}" ${outside}>${p.license}</a>, <a href="${p.source}" ${outside}>원본 보기</a> (크기만 줄임)</span></figcaption></figure>`);
  const links = `<div class="links"><a class="act" id="skyLink" href="${m.sky}" ${outside}><span>하늘에서 이 곳 보기 ↗<small>${m.skyNote}</small></span></a>
<a class="act" id="fieldLink" href="${m.field.url}" ${outside}><span>현장 영상: ${m.field.label} ↗<small>${how(m.field)}</small></span></a>
<a class="act" id="songLink" href="${m.song.url}" ${outside}><span>한 곡의 노래: ${esc(m.song.label)} ↗<small>${how(m.song)}</small></span></a></div><p>${m.song.why}</p>`;
  $('body').innerHTML = [cards[0], links, ...cards.slice(1)].join('');
  /* 사진을 못 불러오면 같은 자리에 지형 실루엣을 그린다 */
  for (const img of $('body').querySelectorAll('img')) {
    const swap = () => { const box = img.parentElement; if (!box) return; box.innerHTML = scenery(S.id, S.seasons[S.id]); box.style.cssText = $('stage').style.cssText; box.classList.add('drawn'); box.insertAdjacentHTML('afterend', '<p class="fine">사진을 불러오지 못해 그림으로 대신합니다.</p>'); };
    if (img.complete && !img.naturalWidth && img.src) swap(); else img.addEventListener('error', swap, { once: true });
  }
}
/* ---------- 퀴즈 ---------- */
const startQuiz = () => { S.quiz = { list: makeQuiz(shown(), S.seasons), at: 0, score: 0, picked: -1 }; };
function renderQuiz () {
  if (!S.quiz) startQuiz();
  const z = S.quiz, box = $('body');
  if (z.at >= z.list.length) {
    box.innerHTML = `<div class="quiz"><p class="ask" id="score">3문항 중 ${z.score}문항을 맞혔습니다.</p></div><p>${z.score === 3 ? '세 곳의 하루를 근거로 설명해 보세요.' : '틀린 문항은 기온·습도 그래프에서 다시 확인해 보세요.'}</p><div class="row"><button type="button" class="act" data-do="again">지금 시각으로 다시 풀기</button><button type="button" class="act" data-do="graph">그래프 보기</button></div>`;
    return;
  }
  const q = z.list[z.at], done = z.picked >= 0, ok = done && q.options[z.picked].ok;
  box.innerHTML = `<div class="quiz"><p class="fine">3문항 중 ${z.at + 1}번째</p><p class="ask">${q.q}</p></div><div class="options">${q.options.map((o, i) => `<button type="button" class="act ${done ? (o.ok ? 'right' : i === z.picked ? 'wrong' : '') : ''}" data-pick="${i}" ${done ? 'disabled' : ''}><span>${o.text}</span>${done && o.ok ? '<b>정답</b>' : done && i === z.picked ? '<b>내 답</b>' : ''}</button>`).join('')}</div>`
    + (done ? `<div role="status"><p class="verdict">${ok ? '맞았습니다.' : '다시 볼까요?'}</p><p>${q.why}</p></div><button type="button" class="act" data-do="next">${z.at === 2 ? '결과 보기' : '다음 문항'}</button>` : '');
}
function render () {
  for (const b of $('tabs').querySelectorAll('[role="tab"]')) { const on = b.dataset.tab === S.tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }
  $('body').setAttribute('aria-labelledby', 'tab-' + S.tab);
  ({ data: renderData, climate: renderClimate, field: renderField, quiz: renderQuiz })[S.tab]();
}

/* ---------- 조작 ---------- */
function setMinute (m) { S.minute = wrap(m); tint(); update(); mixSound(); if (calm.matches) draw(0); }
function setRegion (id) {
  S.id = id; ref = season().vs; if (id === BASE) ref = S.seasons[BASE];
  buildSeasons(); buildScene(); update(true); layout(); tint(); render(); $('body').scrollTop = 0; mixSound(); draw(performance.now()); reveal(); hushCue();
}
function setSeason (k) { S.seasons[S.id] = k; ref = season().vs; buildSeasons(); buildScene(); update(true); layout(); tint(); render(); mixSound(); draw(performance.now()); hushCue(); }
function nextSeason () {
  const ids = seasonIds(S.id); if (ids.length < 2) return toast(REGIONS[S.id].noSeason);
  setSeason(ids[(ids.indexOf(S.seasons[S.id]) + 1) % ids.length]);
}
function play (on = !S.playing) {
  S.playing = on; $('play').setAttribute('aria-pressed', on); $('play').innerHTML = icon(on ? 'i-pause' : 'i-play') + `<span>${on ? '멈추기' : '하루 재생'}</span>`; update(true);
}
function togglePanel (on = !body.classList.contains('panel-open')) { body.classList.toggle('panel-open', on); $('panelBtn').setAttribute('aria-expanded', on); layout(); tint(); if (calm.matches) draw(0); }
let toastTimer = 0;
function toast (text) { $('toast').textContent = text; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3400); }

function mixSound () {
  live.mix = sound.set(S.id, S.wild ? live.wx : { ...live.wx, bugs: 0 });
  const names = soundNames(S.id, live.mix); if (S.wild) names.push(...animalsAt(S.id, S.seasons[S.id], S.minute).filter(a => !a.silent).map(a => a.name));
  $('hearing').textContent = sound.on && !sound.muted ? '들리는 합성음: ' + ([...new Set(names)].join(', ') || '고요함') : '';
}
/* ---------- 동물: 소리와 함께 말풍선을 띄운다. 소리를 켜지 않았거나 음소거해도 말풍선은 뜬다.
   말풍선을 누르면 한 줄 힌트가 열린다. 소리가 없는 동물은 힌트를 처음부터 보여 준다 ---------- */
const CHIP = { farm: '이 지역에서 기르는 가축', nature: '이 지역 자연의 소리' };
let cueTimer = 0, cueSpot = null;
function hushCue () { clearTimeout(cueTimer); $('cue').hidden = true; cueSpot = null; wildAt = performance.now() + 1800; }
function cue (ts) {
  const a = pickAnimal(animalsAt(S.id, S.seasons[S.id], S.minute)); if (!a) { wildAt = ts + 1200; return; }
  wildAt = ts + pause(S.often); if (!a.silent) sound.call(a.call);
  const box = $('cue');
  box.innerHTML = `<i>${a.icon}</i><b>${a.name}</b><small>${a.silent ? '<em>소리 없음</em>' : ''}<em>${CHIP[a.kind] || '이 지역 실제 서식'}</em></small><p>${a.hint}</p>`;
  box.dataset.key = a.key; box.hidden = false; box.classList.remove('out'); cueSpot = [Math.random(), Math.random()]; openCue(a.silent, true);
}
/* 풍경 위, 글자와 조작 단추를 피한 자리에 놓는다. 힌트를 펼치면 커지므로 다시 놓는다 */
function openCue (open, auto = false) {
  const box = $('cue'), hold = open ? 6500 : 4000; box.classList.toggle('open', open); box.style.left = box.style.top = '0';
  const w = box.offsetWidth, h = box.offsetHeight, floor = innerHeight - (S.present ? 84 : geo.dock + 12) - h, below = geo.heroBottom + 14, low = floor < below;   /* low: 눕힌 휴대전화처럼 글자 아래에 자리가 없다 */
  if (auto && open && low && w > innerWidth * .6) return openCue(false);   /* 아주 작은 화면에서는 접은 채로 띄운다 */
  const roof = low ? floor : Math.max(below, geo.horizon - h * .5), x1 = Math.min(innerWidth - 12, low ? innerWidth : geo.right) - w, x0 = Math.min(x1, low ? x1 : wide.matches && !S.present ? Math.max(12, geo.left) : innerWidth * .05);
  box.style.left = Math.round(x0 + Math.max(0, x1 - x0) * (.12 + .76 * cueSpot[0])) + 'px'; box.style.top = Math.round(Math.min(floor, roof + Math.max(0, floor - roof) * .45 * cueSpot[1])) + 'px';
  wildAt = Math.max(wildAt, performance.now() + hold + 900);
  clearTimeout(cueTimer); cueTimer = setTimeout(() => { box.classList.add('out'); cueTimer = setTimeout(() => { box.hidden = true; }, calm.matches ? 0 : 400); }, hold);
}
function paintWild () {
  $('wild').setAttribute('aria-pressed', S.wild); $('often').disabled = !S.wild;
  $('often').textContent = OFTEN[S.often][0]; $('often').setAttribute('aria-label', `동물 소리 빈도: ${OFTEN[S.often][0]}. 누르면 ${OFTEN[S.often === 'normal' ? 'calm' : 'normal'][0]}으로 바뀝니다`);
  hushCue(); mixSound();
}
const toggleWild = () => { S.wild = !S.wild; paintWild(); if (S.present) toast(S.wild ? '동물 소리를 켰습니다.' : '동물 소리를 껐습니다.'); };
function paintSound () {
  const on = sound.on, off = sound.muted;
  body.classList.toggle('sound-on', on); $('volume').hidden = !on; $('meter').hidden = !on;
  $('sound').innerHTML = icon(off ? 'i-mute' : 'i-sound') + `<span>${!on ? '소리 켜기' : off ? '음소거 풀기' : '음소거'}</span>`;
  $('sound').setAttribute('aria-label', !on ? '소리 켜기' : off ? '음소거 풀기' : '음소거'); if (!on || off) $('meter').dataset.level = 0;
  mixSound(); layout();
}
async function toggleSound () {
  if (!sound.on) { if (!await sound.start()) return toast('이 브라우저에서는 합성음을 만들 수 없습니다.'); } else sound.mute(!sound.muted);
  paintSound();
}
function present (on = !S.present) {
  if (S.present === on) return;
  S.present = on; body.classList.toggle('present', on); $('presentBar').hidden = !on;
  if (on) document.documentElement.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  (on ? $('presentEnd') : $('presentBtn')).focus({ preventScroll: true }); update(true); layout(); tint(); draw(performance.now()); hushCue();
}
function blackout (on = !S.black) {
  if (S.black === on) return;
  S.black = on; $('black').hidden = !on; sound.hush(on); hushCue();
  if (on) { wasPlaying = S.playing; if (S.playing) play(false); } else if (wasPlaying) play(true);
}

$('regions').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setRegion(b.dataset.id); });
$('groups').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setGroup(b.dataset.group); });
$('seasons').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setSeason(b.dataset.season); });
$('scrub').addEventListener('input', e => { if (S.playing) play(false); setMinute(+e.target.value); });
$('play').addEventListener('click', () => play());
$('sound').addEventListener('click', toggleSound);
$('volume').addEventListener('input', e => { sound.setVolume(e.target.value / 100); if (sound.muted) { sound.mute(false); paintSound(); } });
$('wild').addEventListener('click', toggleWild);
$('cue').addEventListener('click', () => { const box = $('cue'); if (cueSpot && !box.classList.contains('out')) openCue(!box.classList.contains('open')); });
$('often').addEventListener('click', () => { S.often = S.often === 'normal' ? 'calm' : 'normal'; paintWild(); });
$('panelBtn').addEventListener('click', () => togglePanel());
$('panelClose').addEventListener('click', () => { togglePanel(false); $('panelBtn').focus(); });
$('presentBtn').addEventListener('click', () => present(true));
$('presentEnd').addEventListener('click', () => present(false));
$('blackBtn').addEventListener('click', () => blackout(true));
$('black').addEventListener('click', () => blackout(false));
$('tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { S.tab = b.dataset.tab; if (S.tab === 'quiz' && (!S.quiz || S.quiz.at > 2 || (S.quiz.at === 0 && S.quiz.picked < 0))) startQuiz(); render(); $('body').scrollTop = 0; } });
$('body').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const z = S.quiz, d = b.dataset;
  if (d.do === 'compare') { S.compare = !S.compare; update(true); layout(); }
  else if (d.ref) { ref = d.ref; update(true); }
  else if (d.pick) { z.picked = +d.pick; if (z.list[z.at].options[z.picked].ok) z.score++; renderQuiz(); $('body').querySelector('[data-do]').focus({ preventScroll: true }); $('body').scrollTop = 9999; }
  else if (d.do === 'next') { z.at++; z.picked = -1; renderQuiz(); $('body').scrollTop = 0; }
  else if (d.do === 'again') { startQuiz(); renderQuiz(); }
  else if (d.do === 'graph') { S.tab = 'data'; render(); }
});
let dragging = false;
const chartTime = e => { const svg = $('body').querySelector('.chart svg'); if (svg) { if (S.playing) play(false); setMinute(minuteAt(svg, e.clientX)); } };
$('body').addEventListener('pointerdown', e => { if (e.target.closest('.chart')) { dragging = true; chartTime(e); } });
addEventListener('pointermove', e => { if (dragging) chartTime(e); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { dragging = false; });

/* 한글 입력 상태에서도 듣도록 글자가 아니라 자판 위치(code)로 읽는다 */
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const el = document.activeElement, volume = el === $('volume'), code = e.code;
  if (S.black) { if (['KeyB', 'Escape', 'Space', 'Enter'].includes(code)) { e.preventDefault(); blackout(false); } return; }
  if (code === 'ArrowLeft' || code === 'ArrowRight') {
    if (volume) return; e.preventDefault(); const dir = code === 'ArrowLeft' ? -1 : 1;
    if (el?.getAttribute('role') === 'tab') { const t = [...$('tabs').querySelectorAll('[role="tab"]')], n = t[(t.indexOf(el) + dir + t.length) % t.length]; n.click(); n.focus(); return; }
    if (S.playing) play(false); return setMinute(Math.floor(S.minute) + dir * 60);
  }
  if (code === 'Space') { /* 자판으로 단추에 머물러 있을 때는 그 단추를 누르는 동작을 살린다 */
    if (el?.matches?.('button, a, summary') && el.matches(':focus-visible')) return; e.preventDefault(); return play();
  }
  const place = KEYS.indexOf(code.replace('Numpad', 'Digit')); if (place >= 0) return setRegion(ORDER[place]);
  if (e.repeat) return;
  if (code === 'KeyM') toggleSound(); else if (code === 'KeyS') nextSeason(); else if (code === 'KeyA') toggleWild(); else if (code === 'KeyB') blackout(true);
  else if (code === 'Escape') { if (S.present) present(false); else if (!wide.matches && body.classList.contains('panel-open')) togglePanel(false); }
});
addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && S.present) present(false); });
document.addEventListener('visibilitychange', () => sound.pause(document.hidden));
addEventListener('resize', () => { layout(); tint(); draw(performance.now()); });
new ResizeObserver(() => { layout(); tint(); if (calm.matches) draw(0); }).observe($('dock'));

/* ---------- 매 순간 ---------- */
function frame (ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(200, ts - last); if (dt < 30) return; last = ts;   /* 초당 30장이면 충분하다 */
  if (S.playing) { S.minute = wrap(S.minute + dt * 1440 / 60000); if (!calm.matches || Math.floor(S.minute / 10) !== drawn) { drawn = Math.floor(S.minute / 10); tint(); update(); mixSound(); if (calm.matches) draw(0); } }
  if (S.black) return;
  if (live.wx.thunder > .12 && ts > flashAt && (sound.thunder() || !sound.on || sound.muted)) { flashAt = ts + 9000 + Math.random() * 6000; live.flash0 = ts; }
  const age = (ts - (live.flash0 ?? -9999)) / 1000; flash = age < .35 ? age / .35 : Math.max(0, 1 - (age - .35) / 1.3);
  if (S.wild && ts > wildAt) cue(ts);
  if (!calm.matches) draw(ts);
  if (sound.on && !sound.muted && ts - (live.meterAt || 0) > 120) { live.meterAt = ts; $('meter').dataset.level = Math.min(5, Math.ceil(Math.sqrt(sound.level()) * 9 - .3)) || 0; }
}

if (innerWidth >= 1100) body.classList.add('panel-open');
$('panelBtn').setAttribute('aria-expanded', body.classList.contains('panel-open'));
buildRegions(); setRegion(S.id); paintWild(); requestAnimationFrame(frame);
document.fonts?.ready.then(() => { layout(); tint(); reveal(); if (calm.matches) draw(0); });
