/* 거리·면적 측정 도구 — 지도를 누른 점을 이어 거리(다중 점, km/m)와 면적(다각형, km²)을 잰다.
   계산은 core/measure.mjs, 선·다각형은 MapLibre GeoJSON 레이어로 그린다. */
import { measureResult } from '../core/measure.mjs';

const SRC_LINE = 'measure-line', SRC_AREA = 'measure-area', SRC_PTS = 'measure-pts';
const LAYERS = ['measure-area-fill', 'measure-line-casing', 'measure-line', 'measure-pts'];

export function createMeasureTool ({ bar, modeEl, valueEl, undoBtn, clearBtn, stopBtn, getMap, onChange = () => {}, toast = () => {}, beforeStart = null }) {
  let active = false, shape = null, points = [];
  const empty = { type: 'FeatureCollection', features: [] };
  const map = () => { try { return getMap(); } catch { return null; } };

  function ensureLayers () {
    const m = map(); if (!m || !m.style || !m.isStyleLoaded()) return;
    try {
      if (!m.getSource(SRC_LINE)) m.addSource(SRC_LINE, { type: 'geojson', data: empty });
      if (!m.getSource(SRC_AREA)) m.addSource(SRC_AREA, { type: 'geojson', data: empty });
      if (!m.getSource(SRC_PTS)) m.addSource(SRC_PTS, { type: 'geojson', data: empty });
      if (!m.getLayer('measure-area-fill')) m.addLayer({ id: 'measure-area-fill', type: 'fill', source: SRC_AREA, paint: { 'fill-color': '#43d6a4', 'fill-opacity': 0.22 } });
      if (!m.getLayer('measure-line-casing')) m.addLayer({ id: 'measure-line-casing', type: 'line', source: SRC_LINE, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': 'rgba(4,12,18,.85)', 'line-width': 7, 'line-opacity': 0.85 } });
      if (!m.getLayer('measure-line')) m.addLayer({ id: 'measure-line', type: 'line', source: SRC_LINE, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffd166', 'line-width': 3.2 } });
      if (!m.getLayer('measure-pts')) m.addLayer({ id: 'measure-pts', type: 'circle', source: SRC_PTS, paint: { 'circle-radius': 5.5, 'circle-color': '#ffd166', 'circle-stroke-width': 2, 'circle-stroke-color': '#04121a' } });
    } catch { /* 지도가 없는 기기 */ }
  }
  function raise () {
    const m = map(); if (!m) return;
    ensureLayers();
    for (const id of LAYERS) { try { if (m.getLayer(id)) m.moveLayer(id); } catch { /* 무시 */ } }
  }
  function draw () {
    const m = map(); if (!m) return;
    ensureLayers();
    try {
      if (!m.getSource(SRC_LINE)) return;
      const lineCoords = shape === 'polygon' && points.length >= 3 ? [...points, points[0]] : points;
      const line = lineCoords.length >= 2 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: lineCoords } }] : [];
      const area = shape === 'polygon' && points.length >= 3
        ? [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...points, points[0]]] } }] : [];
      const pts = points.map(p => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: p } }));
      m.getSource(SRC_LINE).setData({ type: 'FeatureCollection', features: line });
      m.getSource(SRC_AREA).setData({ type: 'FeatureCollection', features: area });
      m.getSource(SRC_PTS).setData({ type: 'FeatureCollection', features: pts });
    } catch { /* 무시 */ }
  }
  function result () { return shape && points.length ? measureResult(shape, points) : null; }
  function render () {
    bar.hidden = !active;
    if (!active) return;
    modeEl.textContent = shape === 'polygon' ? '⬟ 면적 측정' : '📏 거리 측정';
    const r = result();
    valueEl.textContent = r && r.text ? r.text : '지도를 눌러 점을 추가하세요.';
    undoBtn.disabled = points.length === 0;
    clearBtn.disabled = points.length === 0;
  }
  function start (kind) {
    /* 측정 전에 화면 쪽이 투영을 평면으로 되돌릴 수 있게 알린다(지구본 자동 해제) */
    if (typeof beforeStart === 'function') { try { beforeStart(); } catch { /* 무시 */ } }
    shape = kind === 'polygon' ? 'polygon' : 'line';
    active = true;
    draw(); render(); onChange();   /* 거리 ↔ 면적을 바꾸면 찍어 둔 점을 새 모양으로 바로 다시 그린다 */
    raise();
  }
  function stop () {
    if (!active) return; active = false; render(); onChange();
    if (points.length) toast('측정을 끝냈어요. 결과는 📸 캡처 카드에 담겨요.');
  }
  function clear () { points = []; shape = shape; draw(); render(); onChange(); }
  function undo () { points.pop(); draw(); render(); onChange(); }
  function click (lngLat) {
    const p = typeof lngLat.wrap === 'function' ? lngLat.wrap() : lngLat;
    points.push([p.lng, p.lat]);
    draw(); render(); onChange();
  }
  undoBtn.addEventListener('click', undo);
  clearBtn.addEventListener('click', clear);
  stopBtn.addEventListener('click', stop);

  render();
  return { start, stop, clear, undo, click, draw, raise, ensureLayers, isActive: () => active, shape: () => shape, points: () => points.slice(), result };
}
