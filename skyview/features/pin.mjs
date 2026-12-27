/* 학생 핀 · 1줄 메모 카드 — 지도에 임시 핀을 찍고 메모·모둠 별명을 남긴다.
   이름 숨기기 중에는 메모가 답을 드러낼 수 있으므로 카드를 비우고 숨긴다. */

function el (tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

export function renderPinCard ({ el: box, pin, pickMode = false, locked = false, onCopy, onEdit, onDelete, onCancel }) {
  if (locked || (!pin && !pickMode)) { box.hidden = true; box.replaceChildren(); return; }
  box.hidden = false;
  box.replaceChildren();
  if (pickMode) {
    const h = el('div', 'pcHead', '📌 핀 찍는 중');
    const p = el('p', 'pcHint', '지도에서 표시할 곳을 눌러 주세요. 1줄 메모는 도구(🧰)에서 미리 적어 둘 수 있어요.');
    const cancel = el('button', '', '취소'); cancel.type = 'button'; cancel.addEventListener('click', onCancel);
    box.append(h, p, cancel);
    return;
  }
  const head = el('div', 'pcHead');
  head.append(el('span', 'pcIcon', '📌'));
  if (pin.tag) head.append(el('span', 'pcTag', pin.tag));
  head.append(el('span', 'pcMemo', pin.memo || ''));
  const meta = el('div', 'pcMeta', `위도 ${pin.lat.toFixed(4)} · 경도 ${pin.lng.toFixed(4)} · 확대 ${Number(pin.zoom).toFixed(1)}`);
  const row = el('div', 'pcBtns');
  const copy = el('button', 'pcCopy', '🔗 링크 복사'); copy.type = 'button'; copy.addEventListener('click', onCopy);
  const edit = el('button', '', '✎ 고치기'); edit.type = 'button'; edit.addEventListener('click', onEdit);
  const del = el('button', '', '🗑 지우기'); del.type = 'button'; del.addEventListener('click', onDelete);
  row.append(copy, edit, del);
  box.append(head, meta, row);
}
