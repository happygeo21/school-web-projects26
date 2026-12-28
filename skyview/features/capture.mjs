/* 캡처 카드 — 화면의 핵심 정보(대상·좌표·모드·배경지도·측정값·학생 핀 메모·출처)를
   1200×675 PNG 카드로 그린다. WebGL 지도 화면을 그대로 복제하지 않는다(보존 버퍼 제약이
   있는 기기에서도 결과가 같도록), 대신 측정선·핀 위치를 작은 위치 도식으로 정직하게 그린다. */
import { formatDistance, formatArea } from '../core/measure.mjs';

function rr (ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y); ctx.arcTo(x + w, y, x + w, y + h, k); ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k); ctx.arcTo(x, y, x + w, y, k); ctx.closePath();
}
const FONT = '"Apple SD Gothic Neo","Pretendard","Noto Sans KR","Malgun Gothic",sans-serif';
function wrapLines (ctx, text, maxWidth) {
  const lines = []; let line = '';
  for (const ch of Array.from(String(text || ''))) {
    if (ch === '\n') { lines.push(line); line = ''; continue; }
    if (ctx.measureText(line + ch).width > maxWidth && line) { lines.push(line); line = ch; }
    else line += ch;
  }
  if (line) lines.push(line);
  return lines;
}
function fitFont (ctx, text, maxWidth, size, weight = 800) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${FONT}`; if (ctx.measureText(text).width <= maxWidth) break; s -= 2; } while (s > 20);
  return s;
}

export function drawCaptureCard (info, canvas) {
  canvas.width = 1200; canvas.height = 675;
  const ctx = canvas.getContext('2d');
  const W = 1200, H = 675;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0d1a24'); grad.addColorStop(1, '#070f15');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#43d6a4'; ctx.fillRect(0, 0, W, 7);

  /* 머리글 */
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#9ce5da'; ctx.font = `700 24px ${FONT}`; ctx.fillText('Happy GEO · SkyView', 52, 52);
  ctx.fillStyle = '#a3b5c3'; ctx.font = `500 17px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText(info.dateText || '', W - 52, 52); ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(52, 70); ctx.lineTo(W - 52, 70); ctx.stroke();

  /* 대상 이름 */
  const title = info.title || '하늘에서 읽는 지리';
  const ts = fitFont(ctx, title, 660, 50, 800);
  ctx.fillStyle = '#eef5fa'; ctx.font = `800 ${ts}px ${FONT}`; ctx.fillText(title, 52, 136);
  if (info.subtitle) {
    ctx.fillStyle = '#a3b5c3'; ctx.font = `500 21px ${FONT}`;
    const sub = wrapLines(ctx, info.subtitle, 660)[0]; ctx.fillText(sub, 52, 172);
  }
  if (info.hidden) { ctx.fillStyle = '#ffc247'; ctx.font = `700 18px ${FONT}`; ctx.fillText('이름 숨기기 진행 중 · 공개 단계 ' + (info.step ?? 0) + '/3', 52, info.subtitle ? 198 : 172); }

  /* 왼쪽 정보 줄 */
  let y = 232;
  const row = (label, value, color = '#e9f0f6') => {
    ctx.fillStyle = '#7fd1ff'; ctx.font = `700 15px ${FONT}`; ctx.fillText(label, 52, y);
    ctx.fillStyle = color; ctx.font = `600 21px ${FONT}`;
    const lines = wrapLines(ctx, value, 660);
    ctx.fillText(lines[0], 138, y);
    y += 36;
  };
  /* 숨기기 중 좌표는 정답과 같다. [위도·경도 확인]도 이때는 잠긴다 */
  if (!info.hidden) row('좌표', `${info.coords.lat.toFixed(4)}°, ${info.coords.lng.toFixed(4)}° · 확대 ${Number(info.zoom).toFixed(1)}`);
  row('모드', `${info.modeLabel} · ${info.baseLabel} · ${info.viewLabel}`);
  if (info.measure && info.measure.count >= 2) {
    const m = info.measure, hasArea = m.mode === 'polygon' && m.count >= 3;
    const v = hasArea
      ? `면적 ${formatArea(m.area)} · 둘레 ${formatDistance(m.perimeter)} · ${m.count}개 지점`
      : m.mode === 'polygon' ? `둘레 ${formatDistance(m.perimeter)} · ${m.count}개 지점 · 면적은 3개 지점부터`
        : `거리 ${formatDistance(m.length)} · ${m.count}개 지점`;
    row(hasArea ? '면적' : m.mode === 'polygon' ? '둘레' : '거리', v, '#ffd166');
  }
  if (info.pin) {
    const tag = info.pin.tag ? `[${info.pin.tag}] ` : '';
    const text = tag + (info.pin.memo || '핀만 찍음');
    ctx.fillStyle = '#7fd1ff'; ctx.font = `700 15px ${FONT}`; ctx.fillText('핀 메모', 52, y);
    ctx.fillStyle = '#8dffd6'; ctx.font = `600 21px ${FONT}`;
    const lines = wrapLines(ctx, text, 660).slice(0, 3);
    lines.forEach((ln, i) => ctx.fillText(ln, 138, y + i * 30));
    y += 30 * lines.length + 6;
  }
  if (info.memoNote) {
    ctx.fillStyle = '#a3b5c3'; ctx.font = `500 16px ${FONT}`;
    wrapLines(ctx, info.memoNote, 660).slice(0, 2).forEach((ln, i) => ctx.fillText(ln, 52, y + i * 24));
  }

  /* 오른쪽 위치 도식 */
  const px = 752, py = 76, pw = 396, ph = 408;
  ctx.fillStyle = 'rgba(255,255,255,.045)'; rr(ctx, px, py, pw, ph, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1.5; rr(ctx, px, py, pw, ph, 20); ctx.stroke();
  ctx.fillStyle = '#a3b5c3'; ctx.font = `600 15px ${FONT}`; ctx.fillText('위치 도식 · 측정선과 핀 (위성 영상 아님)', px + 20, py + 32);
  const mx = px + 22, my = py + 50, mw = pw - 44, mh = ph - 74;
  ctx.fillStyle = '#0a141c'; rr(ctx, mx, my, mw, mh, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(mx + mw * i / 4, my); ctx.lineTo(mx + mw * i / 4, my + mh); ctx.stroke(); ctx.beginPath(); ctx.moveTo(mx, my + mh * i / 4); ctx.lineTo(mx + mw, my + mh * i / 4); ctx.stroke(); }

  const pts = (info.measurePoints || []).slice();
  const anchors = [...pts];
  if (info.pin) anchors.push([info.pin.lng, info.pin.lat]);
  if (info.spot) anchors.push(info.spot);
  if (!anchors.length) anchors.push([info.coords.lng, info.coords.lat]);
  let minLng = Math.min(...anchors.map(p => p[0])), maxLng = Math.max(...anchors.map(p => p[0]));
  let minLat = Math.min(...anchors.map(p => p[1])), maxLat = Math.max(...anchors.map(p => p[1]));
  const cLat = (minLat + maxLat) / 2, cLng = (minLng + maxLng) / 2;
  let spanX = Math.max(maxLng - minLng, 0.004), spanY = Math.max(maxLat - minLat, 0.004);
  const kx = Math.cos(cLat * Math.PI / 180) || 1;
  spanX *= kx;
  const pad = 1.35, scale = Math.min(mw / (spanX * pad), mh / (spanY * pad));
  const sx = (lng) => mx + mw / 2 + (lng - cLng) * kx * scale;
  const sy = (lat) => my + mh / 2 - (lat - cLat) * scale;
  const drawShape = (pts2, closed) => {
    if (!pts2.length) return;
    ctx.beginPath(); pts2.forEach((p, i) => { const X = sx(p[0]), Y = sy(p[1]); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
    if (closed) ctx.closePath();
  };
  if (pts.length >= 3 && info.measure && info.measure.mode === 'polygon') {
    drawShape(pts, true); ctx.fillStyle = 'rgba(67,214,164,.22)'; ctx.fill();
  }
  if (pts.length >= 2) {
    drawShape(pts, false); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  }
  for (const p of pts) { ctx.beginPath(); ctx.arc(sx(p[0]), sy(p[1]), 6, 0, Math.PI * 2); ctx.fillStyle = '#ffd166'; ctx.fill(); ctx.strokeStyle = '#04121a'; ctx.lineWidth = 2; ctx.stroke(); }
  if (info.spot) { const X = sx(info.spot[0]), Y = sy(info.spot[1]); ctx.beginPath(); ctx.arc(X, Y, 8, 0, Math.PI * 2); ctx.strokeStyle = '#8dffd6'; ctx.lineWidth = 3; ctx.stroke(); }
  if (info.pin) {
    const X = sx(info.pin.lng), Y = sy(info.pin.lat);
    ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.arc(X, Y - 6, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X, Y + 2); ctx.lineTo(X, Y + 18); ctx.stroke();
  }
  /* 북쪽 화살표 */
  const nx = mx + mw - 24, ny = my + 30;
  ctx.fillStyle = '#e9f0f6'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('N', nx, ny - 12);
  ctx.beginPath(); ctx.moveTo(nx, ny - 8); ctx.lineTo(nx - 7, ny + 10); ctx.lineTo(nx, ny + 5); ctx.lineTo(nx + 7, ny + 10); ctx.closePath(); ctx.fillStyle = '#e9f0f6'; ctx.fill(); ctx.textAlign = 'left';

  /* 바닥 출처 */
  ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.moveTo(52, 548); ctx.lineTo(W - 52, 548); ctx.stroke();
  ctx.fillStyle = '#8fa3b3'; ctx.font = `500 14px ${FONT}`;
  const creditLines = wrapLines(ctx, '지도 출처 · ' + (info.credit || '© OpenStreetMap contributors · Powered by Esri · MapLibre GL JS'), 1096).slice(0, 2);
  creditLines.forEach((ln, i) => ctx.fillText(ln, 52, 578 + i * 22));
  ctx.fillStyle = '#6f8596'; ctx.font = `500 14px ${FONT}`;
  ctx.fillText('화면 정보를 정리한 요약 카드입니다 · 위성 지도 영상 자체는 포함하지 않습니다 · Happy GEO SkyView', 52, 638);
  return canvas;
}

export function createCapture ({ dialog, img, saveBtn, closeBtn, getInfo, toast = () => {} }) {
  let lastCanvas = null, lastName = 'skyview-card.png';
  function open () {
    const info = getInfo();
    lastCanvas = drawCaptureCard(info, document.createElement('canvas'));
    lastName = `skyview-card-${info.stamp || 'capture'}.png`;
    img.src = lastCanvas.toDataURL('image/png');
    img.alt = '캡처 카드 미리보기';
    if (!dialog.open) dialog.showModal();
    return lastCanvas;
  }
  function save () {
    if (!lastCanvas) return;
    const a = document.createElement('a'); a.href = lastCanvas.toDataURL('image/png'); a.download = lastName;
    document.body.append(a); a.click(); a.remove(); toast('📸 캡처 카드를 PNG로 저장했어요.');
  }
  saveBtn.addEventListener('click', save);
  closeBtn.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  return { open, save, isOpen: () => dialog.open };
}
