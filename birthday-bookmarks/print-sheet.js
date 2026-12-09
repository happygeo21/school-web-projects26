// A4 sheet composition. Snapshots retain their original physical dimensions and artwork.
const sheet = document.querySelector("#print-sheet");
const printCount = document.querySelector("#print-count");
const printQueue = document.querySelector("#print-queue");
const addToPrint = document.querySelector("#add-to-print");
const printStatus = document.querySelector("#print-status");
const queuedCards = [];

function updatePrintQueue() {
  printQueue.replaceChildren();
  queuedCards.forEach((item, index) => {
    const row = document.createElement("li");
    const name = document.createElement("span");
    const button = document.createElement("button");
    name.textContent = item.label;
    button.type = "button";
    button.textContent = "삭제";
    button.setAttribute("aria-label", item.label + " 빼기");
    button.addEventListener("click", () => {
      queuedCards.splice(index, 1);
      updatePrintQueue();
      addToPrint.focus();
    });
    row.append(name, button);
    printQueue.append(row);
  });
  printStatus.textContent = queuedCards.length
    ? queuedCards.length + "개 대기 중 · 빈 칸은 현재 책갈피로 채워요."
    : "담아 둔 책갈피가 없으면 현재 책갈피를 선택한 수만큼 인쇄해요.";
  render();
}

function captureCard() {
  const format = formats[sizeSelect.value];
  return {
    data: canvas.toDataURL("image/png"),
    width: format.mm[0],
    height: format.mm[1],
    label: monthSelect.value + "월 " + daySelect.value + "일 · " + modeLabels[mode]
  };
}

function composePrintSheet() {
  const count = Number(printCount.value);
  const current = cards.length && !printButton.dataset.loading ? captureCard() : null;
  const entries = queuedCards.slice(0, count);
  while (current && entries.length < count) entries.push(current);
  sheet.style.setProperty("--columns", String(count === 1 ? 1 : Math.min(3, count)));
  sheet.replaceChildren();
  for (const item of entries) {
    const img = new Image();
    img.src = item.data;
    img.alt = item.label;
    img.style.width = item.width + "mm";
    img.style.height = item.height + "mm";
    sheet.append(img);
  }
  return [...sheet.children];
}

printCount.addEventListener("change", updatePrintQueue);
addToPrint.addEventListener("click", () => {
  if (addToPrint.disabled) return;
  queuedCards.push(captureCard());
  updatePrintQueue();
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
