// A4 sheet composition. Snapshots retain their original physical dimensions and artwork.
// 담아 둔 책갈피가 한 장에 넣을 개수보다 많으면 여러 장(A4)에 나눠 인쇄한다.
const sheet = document.querySelector("#print-sheet");
const printCount = document.querySelector("#print-count");
const printQueue = document.querySelector("#print-queue");
const addToPrint = document.querySelector("#add-to-print");
const clearQueue = document.querySelector("#clear-queue");
const printStatus = document.querySelector("#print-status");
const queuedCards = [];
const MAX_QUEUE = 36;

function updatePrintQueue() {
  printQueue.replaceChildren();
  queuedCards.forEach((item, index) => {
    const row = document.createElement("li");
    const name = document.createElement("span");
    const button = document.createElement("button");
    name.textContent = (index + 1) + ". " + item.label;
    button.type = "button";
    button.textContent = "삭제";
    button.setAttribute("aria-label", (index + 1) + "번 " + item.label + " 빼기");
    button.addEventListener("click", () => {
      const [removed] = queuedCards.splice(index, 1);
      if (removed?.url) URL.revokeObjectURL(removed.url);
      updatePrintQueue();
      addToPrint.focus();
    });
    row.append(name, button);
    printQueue.append(row);
  });
  const perSheet = Number(printCount.value);
  const pages = Math.ceil(queuedCards.length / perSheet);
  printStatus.textContent = !queuedCards.length
    ? "담아 둔 책갈피가 없으면 현재 책갈피를 선택한 수만큼 인쇄해요."
    : queuedCards.length < perSheet
      ? queuedCards.length + "개 대기 중 · 빈 칸은 현재 책갈피로 채워요."
      : queuedCards.length + "개 대기 중 · A4 " + pages + "장에 나눠 인쇄해요." +
        (queuedCards.length >= MAX_QUEUE ? " (최대 " + MAX_QUEUE + "개)" : "");
  clearQueue.hidden = !queuedCards.length;
  render();
}

function cardLabel() {
  return monthSelect.value + "월 " + daySelect.value + "일 · " + modeLabels[mode];
}

function captureCard() {
  const format = formats[sizeSelect.value];
  return {
    data: canvas.toDataURL("image/png"),
    width: format.mm[0],
    height: format.mm[1],
    label: cardLabel()
  };
}

// 담아 두는 책갈피는 메모리를 덜 쓰도록 Blob 주소로 보관한다
function captureCardBlob() {
  const format = formats[sizeSelect.value];
  const label = cardLabel();
  return new Promise(resolve => {
    canvas.toBlob(blob => {
      if (!blob) { resolve(captureCard()); return; }
      resolve({ url: URL.createObjectURL(blob), width: format.mm[0], height: format.mm[1], label });
    }, "image/png");
  });
}

function composePrintSheet() {
  const count = Number(printCount.value);
  const current = cards.length && !printButton.dataset.loading ? captureCard() : null;
  const entries = queuedCards.slice(0, MAX_QUEUE);
  while (current && entries.length < count) entries.push(current);
  sheet.style.setProperty("--columns", String(count === 1 ? 1 : Math.min(3, count)));
  sheet.replaceChildren();
  let page = null;
  entries.forEach((item, index) => {
    if (index % count === 0) {
      page = document.createElement("div");
      page.className = "sheet-page";
      sheet.append(page);
    }
    const img = new Image();
    img.src = item.url || item.data;
    img.alt = item.label;
    img.style.width = item.width + "mm";
    img.style.height = item.height + "mm";
    page.append(img);
  });
  return [...sheet.querySelectorAll("img")];
}

printCount.addEventListener("change", updatePrintQueue);
addToPrint.addEventListener("click", async () => {
  if (addToPrint.disabled) return;
  addToPrint.disabled = true;
  queuedCards.push(await captureCardBlob());
  updatePrintQueue();
});
clearQueue.addEventListener("click", () => {
  queuedCards.splice(0).forEach(item => { if (item.url) URL.revokeObjectURL(item.url); });
  updatePrintQueue();
  addToPrint.focus();
});

printButton.addEventListener("click", async () => {
  if (printButton.disabled) return;
  const images = composePrintSheet();
  await Promise.allSettled(images.map(image => image.decode()));
  window.print();
});
window.addEventListener("beforeprint", () => {
  if (!sheet.childElementCount) composePrintSheet();
});
window.addEventListener("afterprint", () => sheet.replaceChildren());
